# >_ grimoire

*my book of code spells.* Minha documentação de bolso no estilo DevDocs, com visual de terminal e acento roxo. As páginas são escritas em Markdown, e o site não depende de nada além de um navegador e do Python.

![tema terminal roxo](docs/preview.png)

## Rodar

**Windows:** dois cliques em `iniciar.bat`.

**Qualquer sistema**, na pasta do projeto:

```bash
python -m http.server 8000
```

e abra <http://localhost:8000>.

> Abrir o `index.html` direto (file://) não funciona: o navegador bloqueia a leitura dos `.md`.
> No VS Code, a extensão **Live Server** também resolve (botão "Go Live").

## Atalhos

| tecla | ação |
|---|---|
| `/` ou `Ctrl+K` | buscar em todas as páginas e seções |
| `[` `]` | página anterior / próxima |
| `s` | favoritar a página |
| `n` | escrever nas minhas notas da página |
| `h` | início |
| `t` | trocar a cor de destaque (roxo, verde, ciano, rosa, âmbar) |

Notas e favoritos ficam salvos no navegador (localStorage). Use **exportar notas e favoritos** na barra lateral para fazer backup em JSON.

## Adicionar uma página

1. Crie `docs/<grupo>/<pagina>.md` começando com `# Título`.
2. Registre a página em `docs/manifest.json`:

```json
{ "id": "pagina", "title": "Título", "desc": "Frase curta do card.", "tags": "palavras extras para a busca" }
```

## Adicionar uma coleção nova (ex.: SQL Server)

1. Crie a pasta `docs/sql/`.
2. Em `manifest.json`, adicione um grupo `{ "id": "sql", "title": "SQL Server", "badge": "sql", "pages": [...] }`.
3. Em `assets/style.css`, crie a cor do selo: `.badge.sql { color: #34d399; background: rgba(52, 211, 153, .08); }`.

## Markdown suportado

- `#`, `##`, `###`, `####` (os `##` e `###` entram no sumário e na busca)
- **negrito**, *itálico*, `código`, [links](#/pandas/juntar), incluindo links internos `#/grupo/pagina` ou `#/grupo/pagina/ancora`
- listas, tabelas, `---`, citações
- blocos de código com realce para `python`, `sql`, `bash`
- callouts:

```markdown
> [!dica] Título opcional
> texto

> [!nota] ...
> [!cuidado] ...
> [!erro] ...
```

## Estrutura

```text
index.html            esqueleto da página
assets/style.css      tema (cores no topo, em :root)
assets/markdown.js    parser de Markdown
assets/highlight.js   realce de sintaxe
assets/app.js         rotas, busca, favoritos, notas
docs/manifest.json    lista de coleções e páginas
docs/<grupo>/*.md     conteúdo
```
