# Subqueries, CTE e tabelas temporárias

## Subquery: uma consulta dentro da outra

```sql
-- no WHERE: produtos acima do preço médio
SELECT sku, preco
FROM produtos
WHERE preco > (SELECT AVG(preco) FROM produtos);

-- no FROM: precisa de apelido
SELECT categoria, AVG(margem) AS margem_media
FROM (
    SELECT categoria, (preco - custo) / NULLIF(preco, 0) AS margem
    FROM produtos
) AS t
GROUP BY categoria;

-- no SELECT (correlacionada: roda para cada linha)
SELECT p.sku,
       (SELECT MAX(pe.data_pedido)
        FROM itens_pedido i JOIN pedidos pe ON pe.id = i.pedido_id
        WHERE i.sku = p.sku) AS ultima_venda
FROM produtos p;
```

## CTE: subquery com nome (WITH)

Deixa a consulta legível, de cima para baixo, em etapas.

```sql
WITH vendas_sku AS (
    SELECT i.sku,
           SUM(i.qtd)                AS unidades,
           SUM(i.qtd * i.preco_unit) AS faturamento
    FROM itens_pedido i
    JOIN pedidos pe ON pe.id = i.pedido_id
    WHERE pe.data_pedido >= '20261101' AND pe.data_pedido < '20261201'
    GROUP BY i.sku
)
SELECT p.sku, p.descricao, p.estoque,
       ISNULL(v.unidades, 0) AS vendidos_nov,
       p.estoque / NULLIF(v.unidades * 1.0, 0) AS meses_de_estoque
FROM produtos p
LEFT JOIN vendas_sku v ON v.sku = p.sku
ORDER BY meses_de_estoque DESC;
```

Várias CTEs em sequência, separadas por vírgula:

```sql
WITH base AS (
    SELECT sku, preco, custo, preco - custo AS lucro FROM produtos
),
classificado AS (
    SELECT *, CASE WHEN lucro <= 0 THEN 'prejuízo' ELSE 'ok' END AS status
    FROM base
)
SELECT * FROM classificado WHERE status = 'prejuízo';
```

> [!cuidado] Ponto e vírgula antes do WITH
> Se houver outro comando antes na mesma execução, termine-o com `;`. Senão aparece *"Incorrect syntax near the keyword 'with'"*. Muita gente escreve `;WITH` por garantia.

> [!nota] A CTE vale para um comando só
> Ela existe apenas no `SELECT`/`UPDATE` logo abaixo. Para reutilizar o resultado em vários comandos, use uma tabela temporária.

## Tabela temporária (#)

Guarda um resultado intermediário durante a sessão. Ótimo para consultas pesadas em etapas.

```sql
DROP TABLE IF EXISTS #vendas;          -- 2016+

SELECT i.sku, SUM(i.qtd) AS unidades
INTO #vendas                           -- cria a tabela a partir do SELECT
FROM itens_pedido i
JOIN pedidos pe ON pe.id = i.pedido_id
WHERE pe.data_pedido >= '20261101'
GROUP BY i.sku;

SELECT * FROM #vendas WHERE unidades > 100;
SELECT COUNT(*) FROM #vendas;
```

| | `#temp` | `##temp` | `@tabela` (variável) |
|---|---|---|---|
| visível para | só a sua sessão | todas as sessões | só o lote atual |
| some quando | a sessão fecha | a sessão que criou fecha e ninguém mais está usando | o lote termina |
| índices e estatísticas | sim | sim | limitados |
| bom para | resultados intermediários médios/grandes | raramente | poucas linhas |

```sql
DECLARE @skus TABLE (sku varchar(20) PRIMARY KEY);
INSERT INTO @skus VALUES ('A001'), ('A002');
SELECT p.* FROM produtos p JOIN @skus s ON s.sku = p.sku;
```

## Lista "colada do Excel" como tabela

```sql
SELECT p.sku, p.preco
FROM produtos p
JOIN (VALUES ('A001'), ('A002'), ('A003')) AS lista(sku) ON lista.sku = p.sku;
```

## Calendário com CTE recursiva

Gera uma linha por dia (útil para mostrar dias sem venda):

```sql
WITH dias AS (
    SELECT CAST('20261101' AS date) AS dia
    UNION ALL
    SELECT DATEADD(day, 1, dia) FROM dias WHERE dia < '20261130'
)
SELECT d.dia, COUNT(pe.id) AS pedidos
FROM dias d
LEFT JOIN pedidos pe ON CAST(pe.data_pedido AS date) = d.dia
GROUP BY d.dia
ORDER BY d.dia
OPTION (MAXRECURSION 400);   -- o padrão é 100 níveis
```

## UNION e UNION ALL

```sql
SELECT sku FROM produtos_loja
UNION ALL          -- junta tudo, mantém repetidos (mais rápido)
SELECT sku FROM produtos_ml;

SELECT sku FROM produtos_loja
UNION              -- remove repetidos
SELECT sku FROM produtos_ml;

SELECT sku FROM produtos_loja
EXCEPT             -- está na loja e não no ML
SELECT sku FROM produtos_ml;

SELECT sku FROM produtos_loja
INTERSECT          -- está nos dois
SELECT sku FROM produtos_ml;
```

As consultas precisam ter o mesmo número de colunas, com tipos compatíveis.
