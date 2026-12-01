/* ============================================================
   grimoire: app principal
   - carrega docs/manifest.json e todos os .md
   - rotas por hash:  #/            -> início
                      #/grupo/pagina -> página
                      #/grupo/pagina/ancora -> seção
   - busca (Ctrl+K ou /), favoritos, recentes, notas por página
   ============================================================ */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = MD.esc;
  const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

  /* ---------- armazenamento local ---------- */
  const PREFIX = 'grimoire:';
  // migra notas/favoritos salvos com o nome antigo (devdocs:)
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith('devdocs:')) {
        const nk = PREFIX + k.slice(8);
        if (localStorage.getItem(nk) == null) localStorage.setItem(nk, localStorage.getItem(k));
      }
    }
  } catch { /* sem storage */ }
  const LS = {
    get(k, d) { try { const v = localStorage.getItem(PREFIX + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem(PREFIX + k, JSON.stringify(v)); } catch { /* sem storage */ } },
  };

  const ACCENTS = {
    roxo: ['#a78bfa', '167, 139, 250'],
    verde: ['#4ade80', '74, 222, 128'],
    ciano: ['#22d3ee', '34, 211, 238'],
    rosa: ['#f472b6', '244, 114, 182'],
    ambar: ['#fbbf24', '251, 191, 36'],
  };

  const state = { manifest: null, docs: {}, order: [], index: [], filter: 'todos' };

  /* ---------- utilidades ---------- */
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => t.classList.remove('show'), 1600);
  }
  const favs = () => LS.get('favs', []);
  const isFav = (id) => favs().includes(id);
  function toggleFav(id) {
    const f = favs();
    const i = f.indexOf(id);
    if (i >= 0) f.splice(i, 1); else f.unshift(id);
    LS.set('favs', f);
    toast(i >= 0 ? 'removido dos favoritos' : '★ adicionado aos favoritos');
    renderSidebar();
    route();
  }
  function pushRecent(id) {
    const r = LS.get('recent', []).filter((x) => x !== id);
    r.unshift(id);
    LS.set('recent', r.slice(0, 8));
  }
  const notesKey = (id) => 'note:' + id;

  /* ---------- cor de destaque ---------- */
  function applyAccent(name) {
    const a = ACCENTS[name] || ACCENTS.roxo;
    document.documentElement.style.setProperty('--acc', a[0]);
    document.documentElement.style.setProperty('--acc-rgb', a[1]);
    LS.set('accent', name);
    $$('.accent-dot').forEach((d) => d.classList.toggle('on', d.dataset.name === name));
  }
  function renderAccentPicker() {
    $('#accentPicker').innerHTML = Object.entries(ACCENTS).map(([n, [c]]) =>
      `<button class="accent-dot" data-name="${n}" title="${n}" style="background:${c}"></button>`).join('');
    $$('.accent-dot').forEach((d) => d.addEventListener('click', () => applyAccent(d.dataset.name)));
  }

  /* ---------- carregamento ---------- */
  async function boot() {
    renderAccentPicker();
    applyAccent(LS.get('accent', 'roxo'));

    if (location.protocol === 'file:') {
      $('#main').innerHTML = `<div class="doc"><h1>Abra pelo servidor local</h1>
        <p>O navegador bloqueia a leitura dos arquivos <code>.md</code> quando a página é aberta direto do disco.</p>
        <p>Dê dois cliques em <code>iniciar.bat</code> (Windows) ou rode na pasta do projeto:</p>
        ${MD.parse('```bash\npython -m http.server 8000\n```').html}
        <p>e acesse <a href="http://localhost:8000">http://localhost:8000</a>. No VS Code, a extensão <b>Live Server</b> também funciona.</p></div>`;
      return;
    }

    try {
      state.manifest = await fetch('docs/manifest.json', { cache: 'no-cache' }).then((r) => r.json());
    } catch (e) {
      $('#main').innerHTML = `<div class="doc"><h1>Erro no manifest</h1><p>Não consegui ler <code>docs/manifest.json</code>. Confira se o JSON está válido.</p><pre>${esc(String(e))}</pre></div>`;
      return;
    }

    const jobs = [];
    for (const g of state.manifest.groups) {
      for (const p of g.pages) {
        const id = `${g.id}/${p.id}`;
        state.order.push(id);
        jobs.push(fetch(`docs/${id}.md`, { cache: 'no-cache' })
          .then((r) => (r.ok ? r.text() : Promise.reject(r.status)))
          .catch(() => `# ${p.title}\n\n> [!erro] Arquivo \`docs/${id}.md\` não encontrado.`)
          .then((md) => { state.docs[id] = { id, group: g, page: p, md, ...MD.parse(md) }; }));
      }
    }
    await Promise.all(jobs);

    buildIndex();
    renderSidebar();
    bindGlobal();
    window.addEventListener('hashchange', route);
    route();
  }

  /* ---------- índice de busca ---------- */
  function plain(md) {
    return md.replace(/```\w*/g, ' ').replace(/[#>*`|]/g, ' ').replace(/\[!(\w+)\]/g, ' ')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\s+/g, ' ').trim();
  }
  function buildIndex() {
    const idx = [];
    for (const id of state.order) {
      const d = state.docs[id];
      const lines = d.md.split('\n');
      let cur = { type: 'page', title: d.page.title, anchor: null, buf: [] };
      const sections = [cur];
      let tocPos = 0;
      let inCode = false;
      for (const l of lines) {
        if (/^```/.test(l)) inCode = !inCode;
        const h = !inCode && l.match(/^(#{2,4})\s+(.*)$/);
        if (h) {
          const t = d.toc[tocPos++];
          cur = { type: 'section', title: h[2].trim().replace(/`/g, ''), anchor: t ? t.id : null, buf: [] };
          sections.push(cur);
        } else if (!/^#\s/.test(l)) cur.buf.push(l);
      }
      for (const s of sections) {
        const body = plain(s.buf.join('\n'));
        idx.push({
          id, type: s.type, title: s.title, anchor: s.anchor, body,
          group: d.group.title, groupId: d.group.id, page: d.page.title,
          ntitle: norm(s.title), nbody: norm(body), nextra: norm(d.page.tags || ''),
        });
      }
    }
    state.index = idx;
  }

  function fuzzy(hay, needle) {
    let j = 0;
    for (let i = 0; i < hay.length && j < needle.length; i++) if (hay[i] === needle[j]) j++;
    return j === needle.length;
  }

  function search(q) {
    const terms = norm(q).trim().split(/\s+/).filter(Boolean);
    if (!terms.length) return [];
    const res = [];
    for (const e of state.index) {
      let score = 0;
      let ok = true;
      for (const t of terms) {
        const inT = e.ntitle.indexOf(t);
        const inB = e.nbody.indexOf(t);
        const inX = e.nextra.indexOf(t);
        const inG = norm(e.group).indexOf(t);
        if (inT === 0) score += 100;
        else if (inT > 0) score += 60;
        else if (inX >= 0) score += 40;
        else if (inG >= 0) score += 15;
        else if (t.length > 2 && fuzzy(e.ntitle, t)) score += 20;
        else if (inB < 0) { ok = false; break; }
        if (inB >= 0) score += 8 + Math.min(10, e.nbody.split(t).length - 1);
      }
      if (!ok) continue;
      if (e.type === 'page') score += 6;
      res.push({ e, score });
    }
    return res.sort((a, b) => b.score - a.score).slice(0, 30).map((r) => r.e);
  }

  function mark(text, terms) {
    let html = esc(text);
    for (const t of terms) {
      if (t.length < 2) continue;
      const nt = norm(html);
      const at = nt.indexOf(t);
      if (at >= 0) html = html.slice(0, at) + '<mark>' + html.slice(at, at + t.length) + '</mark>' + html.slice(at + t.length);
    }
    return html;
  }
  function snippet(body, terms) {
    const nb = norm(body);
    let at = -1;
    for (const t of terms) { at = nb.indexOf(t); if (at >= 0) break; }
    if (at < 0) return body.slice(0, 110);
    const start = Math.max(0, at - 40);
    return (start > 0 ? '…' : '') + body.slice(start, start + 130);
  }

  /* ---------- paleta de busca ---------- */
  let palSel = 0;
  let palRes = [];
  function openPalette(prefill = '') {
    const p = $('#palette');
    p.hidden = false;
    const inp = $('#paletteInput');
    inp.value = prefill;
    inp.focus();
    renderPalette();
  }
  function closePalette() { $('#palette').hidden = true; }
  function hrefFor(e) { return `#/${e.id}${e.anchor ? '/' + e.anchor : ''}`; }
  function renderPalette() {
    const q = $('#paletteInput').value;
    const ul = $('#paletteResults');
    const terms = norm(q).trim().split(/\s+/).filter(Boolean);
    if (!terms.length) {
      const recent = LS.get('recent', []).filter((id) => state.docs[id]);
      palRes = (recent.length ? recent : state.order.slice(0, 6)).map((id) => state.index.find((e) => e.id === id && e.type === 'page'));
      ul.innerHTML = `<li class="palette-empty" style="cursor:default">${recent.length ? 'abertos recentemente' : 'digite para buscar em todas as páginas e seções'}</li>` +
        palRes.map((e, i) => resItem(e, i, [])).join('');
    } else {
      palRes = search(q);
      ul.innerHTML = palRes.length ? palRes.map((e, i) => resItem(e, i, terms)).join('')
        : `<li class="palette-empty" style="cursor:default">nada encontrado para “${esc(q)}”</li>`;
    }
    palSel = 0;
    highlightSel();
    $$('li[data-i]', ul).forEach((li) => {
      li.addEventListener('mousemove', () => { palSel = +li.dataset.i; highlightSel(false); });
      li.addEventListener('click', () => goRes(+li.dataset.i));
    });
  }
  function resItem(e, i, terms) {
    const badge = `<span class="badge ${esc(e.groupId)}">${esc(e.groupId === 'python' ? 'py' : e.groupId === 'pandas' ? 'pd' : e.groupId)}</span>`;
    const path = e.type === 'page' ? `${e.group} › página` : `${e.group} › ${e.page}`;
    return `<li data-i="${i}"><div class="res-top">${badge}<span>${mark(e.title, terms)}</span><span class="res-path">${esc(path)}</span></div>` +
      `<div class="res-snip">${mark(snippet(e.body, terms), terms)}</div></li>`;
  }
  function highlightSel(scroll = true) {
    $$('#paletteResults li[data-i]').forEach((li) => {
      const on = +li.dataset.i === palSel;
      li.classList.toggle('sel', on);
      if (on && scroll) li.scrollIntoView({ block: 'nearest' });
    });
  }
  function goRes(i) {
    const e = palRes[i];
    if (!e) return;
    closePalette();
    location.hash = hrefFor(e);
  }

  /* ---------- sidebar ---------- */
  function renderSidebar() {
    const closed = LS.get('closed', []);
    const cur = currentId();
    const f = favs().filter((id) => state.docs[id]);
    let html = '';
    if (f.length) {
      html += `<div class="side-group" data-g="__favs"><button class="side-title"><span class="caret">▾</span><span style="color:var(--warn)">★</span> favoritos<span class="side-count">${f.length}</span></button>
        <ul class="side-list">${f.map((id) => `<li><a href="#/${id}" data-id="${id}">${esc(state.docs[id].page.title)}</a></li>`).join('')}</ul></div>`;
    }
    for (const g of state.manifest.groups) {
      html += `<div class="side-group ${closed.includes(g.id) ? 'closed' : ''}" data-g="${g.id}">
        <button class="side-title"><span class="caret">▾</span><span class="badge ${g.id}">${esc(g.badge || g.id)}</span> ${esc(g.title)}/<span class="side-count">${g.pages.length}</span></button>
        <ul class="side-list">${g.pages.map((p) => `<li><a href="#/${g.id}/${p.id}" data-id="${g.id}/${p.id}">${esc(p.id)}.md</a></li>`).join('')}</ul></div>`;
    }
    html += `<div class="side-foot">
      <button id="exportBtn">⇣ exportar notas e favoritos</button>
      <button id="importBtn">⇡ importar backup</button>
      <input type="file" id="importFile" accept="application/json" hidden>
    </div>`;
    const sb = $('#sidebar');
    sb.innerHTML = html;
    $$('.side-list a', sb).forEach((a) => a.classList.toggle('active', a.dataset.id === cur));
    $$('.side-title', sb).forEach((b) => b.addEventListener('click', () => {
      const grp = b.parentElement;
      grp.classList.toggle('closed');
      const c = LS.get('closed', []).filter((x) => x !== grp.dataset.g);
      if (grp.classList.contains('closed')) c.push(grp.dataset.g);
      LS.set('closed', c);
    }));
    $('#exportBtn').addEventListener('click', exportBackup);
    $('#importBtn').addEventListener('click', () => $('#importFile').click());
    $('#importFile').addEventListener('change', importBackup);
  }

  function exportBackup() {
    const data = { versao: 1, exportado: new Date().toISOString(), favs: favs(), notas: {} };
    for (const id of state.order) {
      const n = LS.get(notesKey(id), '');
      if (n) data.notas[id] = n;
    }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `grimoire-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    toast('backup baixado');
  }
  function importBackup(ev) {
    const file = ev.target.files[0];
    if (!file) return;
    file.text().then((txt) => {
      const data = JSON.parse(txt);
      if (Array.isArray(data.favs)) LS.set('favs', data.favs);
      for (const [id, n] of Object.entries(data.notas || {})) LS.set(notesKey(id), n);
      toast('backup importado');
      renderSidebar();
      route();
    }).catch(() => toast('arquivo inválido'));
  }

  /* ---------- rotas ---------- */
  function parseHash() {
    const h = decodeURIComponent(location.hash.replace(/^#\/?/, ''));
    return h.split('/').filter(Boolean);
  }
  function currentId() {
    const p = parseHash();
    return p.length >= 2 ? `${p[0]}/${p[1]}` : null;
  }
  function route() {
    const parts = parseHash();
    $('#sidebar').classList.remove('open');
    $$('.side-list a').forEach((a) => a.classList.toggle('active', a.dataset.id === currentId()));
    if (parts.length < 2) return renderHome();
    const id = `${parts[0]}/${parts[1]}`;
    const doc = state.docs[id];
    if (!doc) return render404(id);
    renderDoc(doc, parts[2]);
  }

  /* ---------- home (catálogo) ---------- */
  const BANNER = String.raw`
  ██████╗ ██████╗ ██╗███╗   ███╗ ██████╗ ██╗██████╗ ███████╗
 ██╔════╝ ██╔══██╗██║████╗ ████║██╔═══██╗██║██╔══██╗██╔════╝
 ██║  ███╗██████╔╝██║██╔████╔██║██║   ██║██║██████╔╝█████╗  
 ██║   ██║██╔══██╗██║██║╚██╔╝██║██║   ██║██║██╔══██╗██╔══╝  
 ╚██████╔╝██║  ██║██║██║ ╚═╝ ██║╚██████╔╝██║██║  ██║███████╗
  ╚═════╝ ╚═╝  ╚═╝╚═╝╚═╝     ╚═╝ ╚═════╝ ╚═╝╚═╝  ╚═╝╚══════╝`.slice(1);

  function renderHome() {
    document.title = 'grimoire';
    $('.layout').classList.add('home');
    $('#toc').innerHTML = '';
    const m = state.manifest;
    const nSections = state.index.filter((e) => e.type === 'section').length;
    const nNotes = state.order.filter((id) => LS.get(notesKey(id), '')).length;
    const f = favs().filter((id) => state.docs[id]);
    const recent = LS.get('recent', []).filter((id) => state.docs[id]);

    const chips = [['todos', 'todos', state.order.length]]
      .concat(m.groups.map((g) => [g.id, g.title, g.pages.length]))
      .concat([['favs', '★ favoritos', f.length]]);

    const filtered = state.order.filter((id) => {
      if (state.filter === 'todos') return true;
      if (state.filter === 'favs') return f.includes(id);
      return id.startsWith(state.filter + '/');
    });

    const card = (id) => {
      const d = state.docs[id];
      const n = d.toc.filter((t) => t.level === 2).length;
      return `<a class="card" href="#/${id}">
        <div class="card-head"><span class="badge ${d.group.id}">${esc(d.group.badge || d.group.id)}</span>
          <span class="dim" style="font-size:11.5px">${esc(d.group.id)}/${esc(d.page.id)}</span>
          ${isFav(id) ? '<span class="card-star">★</span>' : ''}</div>
        <h3>${esc(d.page.title)}</h3>
        <p>${esc(d.page.desc || '')}</p>
        <div class="card-foot"><span>${n} seções${LS.get(notesKey(id), '') ? ' · ✎ nota' : ''}</span><span class="go">abrir →</span></div>
      </a>`;
    };

    const link = (id) => `<li><a href="#/${id}">${esc(state.docs[id].page.title)}</a> <span class="dim">${esc(state.docs[id].group.title)}</span></li>`;

    $('#main').innerHTML = `
      <section class="hero">
        <pre class="ascii">${BANNER}</pre>
        <p class="hero-sub">${esc(m.subtitle || 'my book of code spells')}</p>
        <div class="hero-cmd"><span class="acc">breno@grimoire</span><span class="dim">:~$</span> cat ./spells<span class="cursor">█</span></div>
        <div class="stats">
          <div class="stat"><b>${state.order.length}</b><span>páginas</span></div>
          <div class="stat"><b>${nSections}</b><span>seções</span></div>
          <div class="stat"><b>${m.groups.length}</b><span>coleções</span></div>
          <div class="stat"><b>${nNotes}</b><span>notas suas</span></div>
        </div>
      </section>
      <div class="big-search" id="bigSearch"><span class="acc">❯</span><span>buscar: groupby, f-string, merge, Decimal…</span><kbd>/</kbd></div>
      <div class="chips">${chips.map(([k, label, n]) => `<button class="chip ${state.filter === k ? 'on' : ''}" data-f="${k}">${esc(label)} <span class="n">${n}</span></button>`).join('')}</div>
      <div class="grid">${filtered.length ? filtered.map(card).join('') : '<p class="empty">nenhuma página aqui ainda. Abra uma página e aperte <kbd>s</kbd> para favoritar.</p>'}</div>
      <div class="home-row">
        <div class="panel"><h4><b>$</b> history <span class="dim">(recentes)</span></h4>
          ${recent.length ? `<ul>${recent.slice(0, 6).map(link).join('')}</ul>` : '<p class="empty">nada aberto ainda.</p>'}</div>
        <div class="panel"><h4><b>$</b> man atalhos</h4>
          <table class="keys">
            <tr><td><kbd>/</kbd> <kbd>Ctrl</kbd><kbd>K</kbd></td><td class="dim">buscar</td></tr>
            <tr><td><kbd>[</kbd> <kbd>]</kbd></td><td class="dim">página anterior / próxima</td></tr>
            <tr><td><kbd>s</kbd></td><td class="dim">favoritar a página</td></tr>
            <tr><td><kbd>n</kbd></td><td class="dim">escrever nas suas notas</td></tr>
            <tr><td><kbd>h</kbd></td><td class="dim">voltar ao início</td></tr>
            <tr><td><kbd>t</kbd></td><td class="dim">trocar a cor de destaque</td></tr>
          </table></div>
      </div>`;
    $('#bigSearch').addEventListener('click', () => openPalette());
    $$('.chip').forEach((c) => c.addEventListener('click', () => { state.filter = c.dataset.f; renderHome(); }));
    window.scrollTo(0, 0);
  }

  function render404(id) {
    $('.layout').classList.add('home');
    $('#main').innerHTML = `<div class="doc"><h1>404</h1><p><span class="acc">bash:</span> ${esc(id)}: arquivo ou diretório não encontrado</p><p><a href="#/">← voltar ao início</a></p></div>`;
  }

  /* ---------- página de doc ---------- */
  let spy = null;
  function renderDoc(d, anchor) {
    $('.layout').classList.remove('home');
    document.title = `${d.page.title} · ${d.group.title} · grimoire`;
    pushRecent(d.id);
    const pos = state.order.indexOf(d.id);
    const prev = state.docs[state.order[pos - 1]];
    const next = state.docs[state.order[pos + 1]];
    const fav = isFav(d.id);
    const note = LS.get(notesKey(d.id), '');

    $('#main').innerHTML = `
      <div class="crumb"><span class="acc">~/${esc(d.group.id)}</span><span class="dim">$ cat ${esc(d.page.id)}.md</span>
        <button class="star-btn ${fav ? 'on' : ''}" id="starBtn">${fav ? '★ favorito' : '☆ favoritar'} <kbd>s</kbd></button></div>
      <article class="doc">${d.html}</article>
      <section class="notes">
        <div class="notes-head"><span><span class="acc">//</span> minhas notas sobre esta página <kbd>n</kbd></span><span class="saved" id="savedTag">salvo ✓</span></div>
        <textarea id="noteArea" placeholder="anote aqui o que você aprendeu, um exemplo do trabalho, um link… (fica salvo neste navegador)">${esc(note)}</textarea>
      </section>
      <div class="pager">
        ${prev ? `<a class="prev" href="#/${prev.id}"><small>← [ anterior</small>${esc(prev.page.title)}</a>` : '<span></span>'}
        ${next ? `<a class="next" href="#/${next.id}"><small>próxima ] →</small>${esc(next.page.title)}</a>` : ''}
      </div>`;

    $('#starBtn').addEventListener('click', () => toggleFav(d.id));

    const ta = $('#noteArea');
    let tm;
    ta.addEventListener('input', () => {
      clearTimeout(tm);
      tm = setTimeout(() => {
        LS.set(notesKey(d.id), ta.value);
        const s = $('#savedTag');
        s.classList.add('show');
        setTimeout(() => s.classList.remove('show'), 1200);
      }, 400);
    });

    // âncoras dos títulos
    $$('.anchor', $('#main')).forEach((a) => a.addEventListener('click', (ev) => {
      ev.preventDefault();
      const url = `${location.origin}${location.pathname}#/${d.id}/${a.dataset.anchor}`;
      history.replaceState(null, '', `#/${d.id}/${a.dataset.anchor}`);
      navigator.clipboard?.writeText(url).then(() => toast('link da seção copiado'), () => {});
      document.getElementById(a.dataset.anchor)?.scrollIntoView({ behavior: 'smooth' });
    }));

    // botões copiar
    $$('.copy-btn', $('#main')).forEach((b) => b.addEventListener('click', () => {
      const code = b.closest('.code').querySelector('pre').innerText;
      navigator.clipboard?.writeText(code).then(() => { b.textContent = 'copiado ✓'; setTimeout(() => (b.textContent = 'copiar'), 1300); },
        () => toast('não consegui copiar'));
    }));

    // sumário (toc)
    const toc = d.toc.filter((t) => t.level <= 3);
    $('#toc').innerHTML = toc.length ? `<div class="toc-title">nesta página</div>` +
      toc.map((t) => `<a href="#/${d.id}/${t.id}" class="l${t.level}" data-t="${t.id}">${esc(t.text.replace(/`/g, ''))}</a>`).join('') : '';
    $$('#toc a').forEach((a) => a.addEventListener('click', (ev) => {
      ev.preventDefault();
      history.replaceState(null, '', a.getAttribute('href'));
      document.getElementById(a.dataset.t)?.scrollIntoView({ behavior: 'smooth' });
    }));

    if (spy) spy.disconnect();
    spy = new IntersectionObserver((entries) => {
      for (const en of entries) {
        if (en.isIntersecting) {
          $$('#toc a').forEach((a) => a.classList.toggle('on', a.dataset.t === en.target.id));
        }
      }
    }, { rootMargin: '-60px 0px -70% 0px' });
    $$('.doc h2, .doc h3').forEach((h) => spy.observe(h));

    if (anchor) {
      requestAnimationFrame(() => {
        const el = document.getElementById(anchor);
        if (el) { el.scrollIntoView(); el.style.transition = 'color .6s'; el.style.color = 'var(--acc)'; setTimeout(() => (el.style.color = ''), 900); }
      });
    } else window.scrollTo(0, 0);
  }

  /* ---------- teclado e eventos globais ---------- */
  function bindGlobal() {
    $('#searchTrigger').addEventListener('click', () => openPalette());
    $('#menuBtn').addEventListener('click', () => $('#sidebar').classList.toggle('open'));
    $('#palette').addEventListener('mousedown', (ev) => { if (ev.target.id === 'palette') closePalette(); });
    $('#paletteInput').addEventListener('input', renderPalette);
    $('#paletteInput').addEventListener('keydown', (ev) => {
      const items = $$('#paletteResults li[data-i]').length;
      if (ev.key === 'ArrowDown') { ev.preventDefault(); palSel = Math.min(items - 1, palSel + 1); highlightSel(); }
      else if (ev.key === 'ArrowUp') { ev.preventDefault(); palSel = Math.max(0, palSel - 1); highlightSel(); }
      else if (ev.key === 'Enter') { ev.preventDefault(); goRes(palSel); }
      else if (ev.key === 'Escape') { closePalette(); }
    });

    document.addEventListener('keydown', (ev) => {
      const typing = /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName);
      if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'k') { ev.preventDefault(); openPalette(); return; }
      if (ev.key === 'Escape') {
        if (!$('#palette').hidden) closePalette();
        else if (typing) document.activeElement.blur();
        return;
      }
      if (typing || ev.ctrlKey || ev.metaKey || ev.altKey) return;
      const id = currentId();
      const pos = id ? state.order.indexOf(id) : -1;
      switch (ev.key) {
        case '/': ev.preventDefault(); openPalette(); break;
        case '[': if (pos > 0) location.hash = '#/' + state.order[pos - 1]; break;
        case ']': if (pos >= 0 && pos < state.order.length - 1) location.hash = '#/' + state.order[pos + 1]; else if (pos < 0) location.hash = '#/' + state.order[0]; break;
        case 's': if (id) toggleFav(id); break;
        case 'n': if (id) { ev.preventDefault(); const ta = $('#noteArea'); ta.focus(); ta.scrollIntoView({ block: 'center', behavior: 'smooth' }); } break;
        case 'h': location.hash = '#/'; break;
        case 't': {
          const names = Object.keys(ACCENTS);
          const curA = LS.get('accent', 'roxo');
          const nxt = names[(names.indexOf(curA) + 1) % names.length];
          applyAccent(nxt);
          toast('destaque: ' + nxt);
          break;
        }
        default:
      }
    });
  }

  boot();
})();
