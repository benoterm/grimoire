# SELECT: o básico

Os exemplos desta coleção usam tabelas fictícias de e-commerce: `produtos` (sku, descricao, categoria, custo, preco, estoque, ativo), `pedidos` (id, data_pedido, canal, cliente_id) e `itens_pedido` (pedido_id, sku, qtd, preco_unit).

## Estrutura de uma consulta

```sql
SELECT sku, descricao, preco
FROM produtos
WHERE ativo = 1
ORDER BY preco DESC;
```

Pode escrever as palavras-chave em maiúsculas ou minúsculas, o SQL Server não diferencia. O padrão em maiúsculas só facilita a leitura.

## Ordem em que o SQL Server processa

Você **escreve** a consulta numa ordem, mas o banco **executa** em outra. Isso explica vários erros.

| ordem | cláusula |
|---|---|
| 1 | `FROM` / `JOIN` |
| 2 | `WHERE` |
| 3 | `GROUP BY` |
| 4 | `HAVING` |
| 5 | `SELECT` (os apelidos nascem aqui) |
| 6 | `DISTINCT` |
| 7 | `ORDER BY` |
| 8 | `TOP` / `OFFSET` |

> [!erro] Invalid column name no WHERE
> Um apelido criado no `SELECT` não existe no `WHERE`, porque o `WHERE` roda antes. No `ORDER BY` ele funciona, porque o `ORDER BY` roda depois.

```sql
-- ERRADO
SELECT sku, preco - custo AS lucro FROM produtos WHERE lucro > 10;

-- CERTO: repita a conta (ou use uma CTE, veja Subqueries e CTE)
SELECT sku, preco - custo AS lucro FROM produtos WHERE preco - custo > 10;
```

## Colunas e apelidos

```sql
SELECT
    p.sku,
    p.descricao AS produto,
    p.preco - p.custo AS lucro_unit,
    [Preço de venda] = p.preco          -- nome com espaço/acento: colchetes
FROM produtos AS p;                     -- apelido da tabela
```

> [!dica] Evite SELECT *
> Em consultas que vão para código ou relatório, liste as colunas. É mais rápido, não quebra quando alguém adiciona uma coluna e deixa claro o que você usa. `SELECT TOP 10 *` serve só para dar uma espiada na tabela.

## TOP e DISTINCT

```sql
SELECT TOP 10 sku, preco FROM produtos ORDER BY preco DESC;   -- 10 mais caros
SELECT TOP 5 PERCENT * FROM produtos ORDER BY preco DESC;
SELECT TOP 3 WITH TIES sku, preco FROM produtos ORDER BY preco DESC;  -- inclui empates

SELECT DISTINCT categoria FROM produtos;
SELECT DISTINCT categoria, canal FROM vendas;   -- combinações distintas
```

> [!cuidado] TOP sem ORDER BY
> Sem `ORDER BY`, o `TOP` devolve linhas em ordem **imprevisível**. Pode mudar de uma execução para outra.

## Ordenar

```sql
ORDER BY categoria ASC, preco DESC
ORDER BY CASE WHEN estoque = 0 THEN 1 ELSE 0 END, descricao   -- sem estoque por último
```

## Paginação: OFFSET / FETCH

```sql
SELECT sku, descricao
FROM produtos
ORDER BY sku
OFFSET 50 ROWS FETCH NEXT 50 ROWS ONLY;   -- página 2, de 50 em 50
```

## Comentários e variáveis

```sql
-- comentário de uma linha
/* comentário
   de várias linhas */

DECLARE @categoria varchar(50) = 'Informática';
DECLARE @inicio date = '20261101';

SELECT sku, preco FROM produtos WHERE categoria = @categoria;
```

## Atalhos do SSMS que salvam tempo

| atalho | faz |
|---|---|
| `F5` ou `Ctrl+E` | executa. Com um trecho **selecionado**, executa só o trecho |
| `Ctrl+R` | mostra/esconde o painel de resultados |
| `Ctrl+K` `Ctrl+C` / `Ctrl+K` `Ctrl+U` | comenta / descomenta as linhas selecionadas |
| `Alt+F1` com o nome da tabela selecionado | mostra colunas e tipos da tabela |
| `Ctrl+M` | liga o plano de execução real (veja [performance](#/sql/performance)) |
| `Ctrl+Shift+U` / `Ctrl+Shift+L` | maiúsculas / minúsculas na seleção |

> [!dica] Descobrir colunas sem abrir a tabela
> `SELECT TOP 0 * FROM produtos;` mostra só o cabeçalho. Ou consulte o catálogo:

```sql
SELECT COLUMN_NAME, DATA_TYPE, CHARACTER_MAXIMUM_LENGTH
FROM INFORMATION_SCHEMA.COLUMNS
WHERE TABLE_NAME = 'produtos';
```

## Qual versão do SQL Server eu tenho?

```sql
SELECT @@VERSION;
```

Algumas funções desta coleção só existem a partir de certas versões (marcadas como **2017+**, **2022+** etc.).

Para levar o resultado ao Python, veja [ler dados do SQL Server com pandas](#/pandas/leitura).
