# Funções de janela (OVER)

Funções de janela calculam algo sobre um **grupo de linhas relacionadas** sem juntar as linhas num resultado só, como o `GROUP BY` faria. Cada linha continua aparecendo, com o cálculo do grupo ao lado.

```sql
funcao() OVER (
    PARTITION BY coluna_do_grupo     -- opcional: "por grupo"
    ORDER BY coluna_de_ordem         -- opcional: ordem dentro do grupo
)
```

## Total do grupo ao lado de cada linha

```sql
SELECT sku, categoria, preco,
       AVG(preco) OVER (PARTITION BY categoria)  AS media_categoria,
       preco - AVG(preco) OVER (PARTITION BY categoria) AS dif_da_media,
       SUM(estoque) OVER ()                      AS estoque_total
FROM produtos;
```

`OVER ()` vazio significa "a tabela inteira".

## Numerar e ranquear

| função | empate em 2º lugar | sequência |
|---|---|---|
| `ROW_NUMBER()` | um vira 2, o outro 3 | 1, 2, 3, 4 |
| `RANK()` | os dois ficam 2 | 1, 2, 2, 4 |
| `DENSE_RANK()` | os dois ficam 2 | 1, 2, 2, 3 |
| `NTILE(4)` | divide em 4 grupos iguais | quartis |

```sql
-- ranking de vendas dentro de cada categoria
SELECT categoria, sku, faturamento,
       RANK() OVER (PARTITION BY categoria ORDER BY faturamento DESC) AS posicao
FROM vendas_por_sku;
```

## Top N por grupo

```sql
WITH r AS (
    SELECT categoria, sku, faturamento,
           ROW_NUMBER() OVER (PARTITION BY categoria ORDER BY faturamento DESC) AS rn
    FROM vendas_por_sku
)
SELECT * FROM r WHERE rn <= 3;    -- 3 mais vendidos de cada categoria
```

> [!nota] Por que precisa da CTE?
> Funções de janela não podem ir no `WHERE`, porque são calculadas na etapa do `SELECT`. Calcule numa CTE e filtre fora dela.

## Último registro de cada SKU (e remover duplicados)

```sql
-- preço atual = alteração mais recente de cada SKU
WITH r AS (
    SELECT sku, preco, data_alteracao,
           ROW_NUMBER() OVER (PARTITION BY sku ORDER BY data_alteracao DESC) AS rn
    FROM historico_precos
)
SELECT sku, preco, data_alteracao
FROM r
WHERE rn = 1;
```

O mesmo padrão serve para **apagar duplicados**, mantendo um de cada (veja [alterar dados](#/sql/alterar)).

## Comparar com a linha anterior: LAG e LEAD

```sql
SELECT sku, data_alteracao, preco,
       LAG(preco) OVER (PARTITION BY sku ORDER BY data_alteracao) AS preco_anterior,
       preco / NULLIF(LAG(preco) OVER (PARTITION BY sku ORDER BY data_alteracao), 0) - 1 AS variacao
FROM historico_precos;
```

`LAG(coluna, 2)` olha duas linhas para trás, e `LEAD` olha para frente. Um terceiro parâmetro define o valor padrão: `LAG(preco, 1, 0)`.

## Acumulado e média móvel

```sql
SELECT dia, faturamento,
       SUM(faturamento) OVER (ORDER BY dia
                              ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS acumulado,
       AVG(faturamento) OVER (ORDER BY dia
                              ROWS BETWEEN 6 PRECEDING AND CURRENT ROW)         AS media_7_dias
FROM vendas_dia;

-- acumulado que recomeça a cada mês
SUM(faturamento) OVER (PARTITION BY YEAR(dia), MONTH(dia) ORDER BY dia
                       ROWS UNBOUNDED PRECEDING)
```

> [!cuidado] Escreva o ROWS
> Com `ORDER BY` e sem `ROWS`, o padrão é `RANGE`, que trata datas repetidas como uma só (soma todas de uma vez) e é mais lento. Para acumulado, escreva sempre `ROWS UNBOUNDED PRECEDING`.

## Percentual e participação

```sql
SELECT categoria, sku, faturamento,
       faturamento * 100.0 / SUM(faturamento) OVER (PARTITION BY categoria) AS pct_na_categoria,
       faturamento * 100.0 / SUM(faturamento) OVER ()                       AS pct_no_total
FROM vendas_por_sku;
```

## Curva ABC

```sql
WITH v AS (
    SELECT sku, faturamento,
           SUM(faturamento) OVER (ORDER BY faturamento DESC ROWS UNBOUNDED PRECEDING) * 1.0
             / SUM(faturamento) OVER () AS pct_acumulado
    FROM vendas_por_sku
)
SELECT sku, faturamento, pct_acumulado,
       CASE WHEN pct_acumulado <= 0.80 THEN 'A'
            WHEN pct_acumulado <= 0.95 THEN 'B'
            ELSE 'C' END AS curva
FROM v
ORDER BY faturamento DESC;
```

## Primeiro e último valor do grupo

```sql
FIRST_VALUE(preco) OVER (PARTITION BY sku ORDER BY data_alteracao)  -- primeiro preço
LAST_VALUE(preco)  OVER (PARTITION BY sku ORDER BY data_alteracao
                         ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING)  -- último
```

> [!erro] LAST_VALUE sem o ROWS completo
> Sem `UNBOUNDED FOLLOWING`, a janela termina na linha atual, e o `LAST_VALUE` devolve a própria linha. É um erro clássico.
