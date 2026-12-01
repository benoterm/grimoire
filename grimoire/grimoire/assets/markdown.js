/* ============================================================
   Mini parser de Markdown (sem dependências).
   Suporta: # títulos, parágrafos, **negrito**, *itálico*, `código`,
   [links](url), listas (- / 1.) com 1 nível de aninhamento,
   ```blocos de código```, tabelas | a | b |, > citações,
   callouts  > [!dica] / [!nota] / [!cuidado] / [!erro], e ---.
   ============================================================ */
const MD = (() => {
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const slugify = (s) => s
    .toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/`/g, '')
    .replace(/[^a-z0-9\s_-]/g, '')
    .trim()
    .replace(/[\s_]+/g, '-');

  const CALLOUTS = { dica: '💡 dica', nota: 'ℹ nota', cuidado: '⚠ cuidado', erro: '✖ erro' };

  function inline(text) {
    const codes = [];
    text = text.replace(/`([^`]+)`/g, (_, c) => { codes.push(c); return `\u0000${codes.length - 1}\u0000`; });
    text = esc(text);
    text = text
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|[^*\w])\*([^*\s][^*]*?)\*(?!\w)/g, '$1<em>$2</em>')
      .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, u) =>
        `<a href="${u}"${/^https?:/.test(u) ? ' target="_blank" rel="noopener"' : ''}>${t}</a>`);
    return text.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${esc(codes[+i])}</code>`);
  }

  function codeBlock(code, lang) {
    const body = (typeof HL !== 'undefined') ? HL.highlight(code, lang) : esc(code);
    return `<div class="code"><div class="code-head"><span class="dots"><i></i><i></i><i></i></span>` +
      `<span>${esc(lang || 'texto')}</span><button class="copy-btn" type="button">copiar</button></div>` +
      `<pre><code>${body}</code></pre></div>`;
  }

  const splitRow = (l) => l.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
  const isBlockStart = (l) => /^(```|#{1,4}\s|>|\|)/.test(l) || /^\s*([-*]|\d+\.)\s+/.test(l) || /^(-{3,}|\*{3,})\s*$/.test(l);

  function parse(src, ctx) {
    ctx = ctx || { used: {}, toc: [] };
    const lines = src.replace(/\r\n?/g, '\n').split('\n');
    const out = [];
    let title = '';
    let i = 0;

    const mkId = (t) => {
      let id = slugify(t) || 'secao';
      if (ctx.used[id] != null) { ctx.used[id]++; id += '-' + ctx.used[id]; } else ctx.used[id] = 0;
      return id;
    };

    while (i < lines.length) {
      const line = lines[i];

      // bloco de código
      if (/^```/.test(line)) {
        const lang = line.slice(3).trim();
        const buf = [];
        i++;
        while (i < lines.length && !/^```/.test(lines[i])) { buf.push(lines[i]); i++; }
        i++;
        out.push(codeBlock(buf.join('\n'), lang));
        continue;
      }

      // títulos
      const h = line.match(/^(#{1,4})\s+(.*)$/);
      if (h) {
        const lvl = h[1].length;
        const txt = h[2].trim();
        if (lvl === 1) { title = txt; out.push(`<h1>${inline(txt)}</h1>`); }
        else {
          const id = mkId(txt);
          ctx.toc.push({ level: lvl, text: txt, id });
          out.push(`<h${lvl} id="${id}"><a class="anchor" href="#" data-anchor="${id}">#</a>${inline(txt)}</h${lvl}>`);
        }
        i++;
        continue;
      }

      if (/^\s*$/.test(line)) { i++; continue; }

      if (/^(-{3,}|\*{3,})\s*$/.test(line)) { out.push('<hr>'); i++; continue; }

      // citação / callout
      if (/^>/.test(line)) {
        const buf = [];
        while (i < lines.length && /^>/.test(lines[i])) { buf.push(lines[i].replace(/^>\s?/, '')); i++; }
        const m = buf[0].match(/^\[!(\w+)\]\s*(.*)$/);
        const kind = m && CALLOUTS[m[1].toLowerCase()] ? m[1].toLowerCase() : null;
        if (kind) buf[0] = m[2];
        const inner = parse(buf.join('\n'), ctx).html;
        out.push(kind
          ? `<div class="callout callout-${kind}"><span class="callout-tag">${CALLOUTS[kind]}</span>${inner}</div>`
          : `<blockquote>${inner}</blockquote>`);
        continue;
      }

      // tabela
      if (/^\|/.test(line) && i + 1 < lines.length && /^\|?\s*:?-{2,}/.test(lines[i + 1])) {
        const head = splitRow(line);
        i += 2;
        const rows = [];
        while (i < lines.length && /^\|/.test(lines[i])) { rows.push(splitRow(lines[i])); i++; }
        out.push('<table><thead><tr>' + head.map((c) => `<th>${inline(c)}</th>`).join('') + '</tr></thead><tbody>' +
          rows.map((r) => '<tr>' + r.map((c) => `<td>${inline(c)}</td>`).join('') + '</tr>').join('') +
          '</tbody></table>');
        continue;
      }

      // listas
      if (/^\s*([-*]|\d+\.)\s+/.test(line)) {
        const ordered = /^\s*\d+\./.test(line);
        const items = [];
        while (i < lines.length) {
          const m = lines[i].match(/^(\s*)([-*]|\d+\.)\s+(.*)$/);
          if (m) {
            if (m[1].length >= 2 && items.length) items[items.length - 1].sub.push(lines[i].replace(/^\s{2,4}/, ''));
            else items.push({ text: m[3], sub: [] });
            i++;
          } else if (/^\s{2,}\S/.test(lines[i]) && items.length) {
            items[items.length - 1].text += ' ' + lines[i].trim();
            i++;
          } else break;
        }
        const tag = ordered ? 'ol' : 'ul';
        out.push(`<${tag}>` + items.map((it) =>
          `<li>${inline(it.text)}${it.sub.length ? parse(it.sub.join('\n'), ctx).html : ''}</li>`).join('') + `</${tag}>`);
        continue;
      }

      // parágrafo
      const buf = [line];
      i++;
      while (i < lines.length && !/^\s*$/.test(lines[i]) && !isBlockStart(lines[i])) { buf.push(lines[i]); i++; }
      out.push(`<p>${inline(buf.join(' '))}</p>`);
    }

    return { html: out.join('\n'), toc: ctx.toc, title };
  }

  return { parse: (src) => parse(src), slugify, esc };
})();
