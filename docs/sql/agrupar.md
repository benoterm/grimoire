# GROUP BY e agregações

## Funções de agregação

| função | faz | NULL |
|---|---|---|
| `COUNT(*)` | conta linhas | conta todas |
| `COUNT(coluna)` | conta valores preenchidos | ignora NULL |
| `COUNT(DISTINCT coluna)` | conta valores distintos | ignora NULL |
| `SUM(coluna)` | soma | ignora NULL |
| `AVG(coluna)` | média | ignora NULL (não conta como zero!) |
| `MIN` / `MAX` | menor / maior | ignora NULL |

```sql
SELECT
    COUNT(*)              AS linhas,
    COUNT(custo)          AS com_custo,
    COUNT(DISTINCT sku)   AS skus,
    SUM(qtd * preco_unit) AS faturamento,
    AVG(preco_unit * 1.0) AS preco_medio
FROM itens_pedido;
```

## GROUP BY

Toda coluna do `SELECT` que **não** está dentro de uma agregação precisa estar no `GROUP BY`.

```sql
SELECT p.categoria,
       COUNT(DISTINCT i.pedido_id) AS pedidos,
       SUM(i.qtd)                  AS unidades,
       SUM(i.qtd * i.preco_unit)   AS faturamento
FROM itens_pedido i
JOIN produtos p ON p.sku = i.sku
GROUP BY p.categoria
ORDER BY faturamento DESC;
```

> [!erro] is invalid in the select list…
> A mensagem *"Column 'x' is invalid in the select list because it is not contained in either an aggregate function or the GROUP BY clause"* quer dizer exatamente isso: coloque a coluna no `GROUP BY` ou dentro de uma agregação.

## HAVING: filtro depois de agrupar

`WHERE` filtra **linhas** antes de agrupar. `HAVING` filtra **grupos** depois.

```sql
-- categorias com mais de R$ 10 mil em novembro
SELECT p.categoria, SUM(i.qtd * i.preco_unit) AS faturamento
FROM itens_pedido i
JOIN pedidos pe ON pe.id = i.pedido_id
JOIN produtos p ON p.sku = i.sku
WHERE pe.data_pedido >= '20261101' AND pe.data_pedido < '20261201'
GROUP BY p.categoria
HAVING SUM(i.qtd * i.preco_unit) > 10000;
```

Achar duplicados:

```sql
SELECT ean, COUNT(*) AS vezes
FROM produtos
GROUP BY ean
HAVING COUNT(*) > 1;
```

## Agregação condicional (o SOMASE / CONT.SE do SQL)

Uma coluna por canal, numa consulta só:

```sql
SELECT
    p.categoria,
    SUM(CASE WHEN pe.canal = 'ml'     THEN i.qtd * i.preco_unit ELSE 0 END) AS ml,
    SUM(CASE WHEN pe.canal = 'amazon' THEN i.qtd * i.preco_unit ELSE 0 END) AS amazon,
    SUM(CASE WHEN pe.canal = 'shopee' THEN i.qtd * i.preco_unit ELSE 0 END) AS shopee,
    COUNT(CASE WHEN i.qtd >= 10 THEN 1 END) AS itens_atacado
FROM itens_pedido i
JOIN pedidos pe ON pe.id = i.pedido_id
JOIN produtos p ON p.sku = i.sku
GROUP BY p.categoria;
```

`COUNT(CASE WHEN ... THEN 1 END)` funciona porque, sem `ELSE`, o CASE devolve NULL, e o COUNT ignora NULL.

## Percentual do total

```sql
SELECT canal,
       SUM(valor) AS total,
       SUM(valor) * 100.0 / SUM(SUM(valor)) OVER () AS pct
FROM pedidos
GROUP BY canal;
```

O `SUM(SUM(valor)) OVER ()` é uma [função de janela](#/sql/janela) aplicada sobre o resultado agrupado: o total geral.

## Subtotais: ROLLUP

```sql
SELECT ISNULL(categoria, 'TOTAL') AS categoria,
       SUM(estoque * custo) AS valor_estoque
FROM produtos
GROUP BY ROLLUP (categoria);
```

Com duas colunas, `ROLLUP (categoria, marca)` gera subtotal por categoria e o total geral. Para todas as combinações de subtotais, use `CUBE`.

## PIVOT (tabela dinâmica)

A agregação condicional acima é mais simples e flexível. Mas, para referência:

```sql
SELECT *
FROM (
    SELECT p.categoria, pe.canal, i.qtd * i.preco_unit AS valor
    FROM itens_pedido i
    JOIN pedidos pe ON pe.id = i.pedido_id
    JOIN produtos p ON p.sku = i.sku
) AS base
PIVOT (SUM(valor) FOR canal IN ([ml], [amazon], [shopee])) AS pvt;
```

> [!nota] Colunas fixas
> No `PIVOT`, os valores que viram coluna precisam ser escritos na consulta. Para colunas dinâmicas, é mais prático trazer os dados agrupados e pivotar no [pandas](#/pandas/pivot) ou no Excel.
