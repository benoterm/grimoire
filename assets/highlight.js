/* ============================================================
   Realce de sintaxe simples: python, sql, bash.
   Para adicionar uma linguagem: crie uma entrada em LANGS
   com regras [classe, regex-sticky] e um conjunto de palavras.
   ============================================================ */
const HL = (() => {
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const set = (s) => new Set(s.split(/\s+/).filter(Boolean));

  const PY = {
    rules: [
      ['cm', /#[^\n]*/y],
      ['st', /(?:[rRbBfFuU]{1,2})?(?:"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')/y],
      ['dc', /@[A-Za-z_][\w.]*/y],
      ['nu', /\b(?:0[xXbBoO][\da-fA-F_]+|\d[\d_]*(?:\.\d*)?(?:[eE][+-]?\d+)?j?)\b/y],
      ['id', /[A-Za-z_]\w*/y],
      ['op', /[+\-*/%=<>!&|^~:]+/y],
    ],
    kw: set('and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield match case'),
    co: set('True False None self cls'),
    bi: set('print len range enumerate zip map filter sorted reversed sum min max abs round int float str bool list dict set tuple type isinstance open input any all super getattr setattr hasattr repr id iter next format frozenset bytes object Exception ValueError TypeError KeyError IndexError ZeroDivisionError FileNotFoundError'),
  };

  const SQL = {
    rules: [
      ['cm', /--[^\n]*/y],
      ['cm', /\/\*[\s\S]*?\*\//y],
      ['st', /N?'(?:''|[^'])*'/y],
      ['nu', /\b\d+(?:\.\d+)?\b/y],
      ['id', /[A-Za-z_@#][\w@#$]*/y],
      ['op', /[+\-*/%=<>!]+/y],
    ],
    kw: set('select from where and or not in is null as join inner left right full outer cross apply on group by order having top percent ties distinct insert into values update set delete truncate drop alter create table view index procedure with case when then else end between like exists union all except intersect asc desc offset fetch next rows row only over partition range unbounded preceding following current declare begin tran transaction commit rollback try catch if while break return exec output pivot unpivot for within nolock rollup cube grouping sets option maxrecursion collate go use print'),
    co: set(''),
    bi: set('count count_big sum avg min max cast convert try_cast try_convert coalesce isnull nullif iif choose getdate sysdatetime getutcdate dateadd datediff datepart datename datefromparts datetrunc eomonth year month day format round ceiling floor abs power sqrt len upper lower trim ltrim rtrim left right substring charindex replace replicate reverse concat concat_ws string_agg string_split row_number rank dense_rank ntile lag lead first_value last_value greatest least newid error_number error_message sp_helpindex'),
    ci: true,
  };

  const SH = {
    rules: [
      ['cm', /#[^\n]*/y],
      ['st', /"(?:\\.|[^"\\])*"|'[^']*'/y],
      ['at', /(?<=\s)--?[A-Za-z][\w-]*/y],
      ['id', /[A-Za-z_][\w.-]*/y],
      ['op', /[|&;<>]+/y],
    ],
    kw: set('cd ls mkdir rm cp mv echo set export source activate deactivate'),
    co: set(''),
    bi: set('python py pip git code npx npm'),
  };

  const LANGS = { python: PY, py: PY, sql: SQL, tsql: SQL, bash: SH, sh: SH, shell: SH, powershell: SH, cmd: SH };

  function classify(L, word, prev, nextCh) {
    const w = L.ci ? word.toLowerCase() : word;
    if (L.kw.has(w)) return 'kw';
    if (L.co.has(w)) return 'co';
    if (prev === 'def' || prev === 'class') return 'fn';
    if (L.bi.has(w)) return 'bi';
    if (nextCh === '(') return 'fn';
    return null;
  }

  function highlight(code, lang) {
    const L = LANGS[(lang || '').toLowerCase()];
    if (!L) return esc(code);
    let i = 0, out = '', prev = '';
    outer:
    while (i < code.length) {
      for (const [t, re] of L.rules) {
        re.lastIndex = i;
        const m = re.exec(code);
        if (m && m[0].length) {
          const s = m[0];
          let cls = t;
          if (t === 'id') { cls = classify(L, s, prev, code[i + s.length]); prev = s; }
          else prev = '';
          out += cls ? `<span class="t-${cls}">${esc(s)}</span>` : esc(s);
          i += s.length;
          continue outer;
        }
      }
      const ch = code[i];
      if (!/\s/.test(ch)) prev = '';
      out += esc(ch);
      i++;
    }
    return out;
  }

  return { highlight };
})();
