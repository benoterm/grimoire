# CLAUDE.md: grimoire

Site pessoal de documentação (estilo DevDocs) em HTML/CSS/JS puro. **Sem build, sem npm, sem frameworks.** Manter assim.

## Como rodar
`python -m http.server 8000` na raiz e abrir http://localhost:8000 (file:// não funciona por causa do fetch dos .md).

## Arquitetura
- `docs/manifest.json`: fonte da verdade da navegação (grupos → páginas: id, title, desc, tags). Toda página nova precisa estar aqui.
- `docs/<grupo>/<id>.md`: conteúdo. Primeira linha `# Título`. Seções com `##`/`###` viram sumário e entradas de busca.
- `assets/markdown.js`: parser próprio (`MD.parse(md)` → `{html, toc, title}`). Suporta callouts `> [!dica|nota|cuidado|erro]`.
- `assets/highlight.js`: realce por regex (`HL.highlight(code, lang)`); linguagens em `LANGS`.
- `assets/app.js`: IIFE com rotas por hash (`#/grupo/pagina/ancora`), índice e busca, favoritos, recentes, notas em localStorage (prefixo `grimoire:`; chaves antigas `devdocs:` são migradas no boot).
- `assets/style.css`: tema terminal escuro; cores em `:root`. `--acc`/`--acc-rgb` = destaque (padrão roxo `#a78bfa`).

## Convenções de conteúdo
- Português do Brasil, direto, com exemplos práticos do trabalho (e-commerce, precificação, SQL Server, Excel).
- Todo exemplo de código deve funcionar de verdade. Teste com Python/pandas antes de escrever.
- Usar callouts para pegadinhas (`[!cuidado]`), erros comuns (`[!erro]`) e atalhos (`[!dica]`).
- Não usar `|` dentro de células de tabela (o parser não escapa).
- Links internos: `[texto](#/grupo/pagina)` ou `[texto](#/grupo/pagina/ancora)`. A âncora é o título em minúsculas, sem acento, com hífens.

## Ao mudar o código
- Testar: home, uma página, busca (Ctrl+K), `[`/`]`, favoritar e notas.
- Não adicionar dependências externas (CDN, fontes remotas). O site precisa funcionar offline.
