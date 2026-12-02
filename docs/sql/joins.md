# JOINs

## Os tipos

| join | devolve | analogia |
|---|---|---|
| `INNER JOIN` | só linhas que casam nos dois lados | interseção |
| `LEFT JOIN` | tudo da esquerda + o que casar da direita (o resto vem NULL) | PROCV |
| `RIGHT JOIN` | o contrário do LEFT | quase nunca usado: inverta as tabelas e use LEFT |
| `FULL JOIN` | tudo dos dois lados | conferência de duas listas |
| `CROSS JOIN` | todas as combinações | gerar grade (produto x mês) |

```sql
-- itens com a descrição do produto
SELECT i.pedido_id, i.sku, p.descricao, i.qtd, i.preco_unit
FROM itens_pedido AS i
INNER JOIN produtos AS p ON p.sku = i.sku;

-- todos os produtos, com vendas se houver
SELECT p.sku, p.descricao, i.pedido_id
FROM produtos AS p
LEFT JOIN itens_pedido AS i ON i.sku = p.sku;
```

## Várias tabelas

```sql
SELECT pe.id, pe.data_pedido, pe.canal, i.sku, p.descricao, i.qtd
FROM pedidos AS pe
JOIN itens_pedido AS i ON i.pedido_id = pe.id
JOIN produtos AS p     ON p.sku = i.sku
WHERE pe.data_pedido >= '20261101';
```

`JOIN` sozinho é o mesmo que `INNER JOIN`.

## O que está em A e não em B (anti-join)

```sql
-- produtos que nunca venderam
SELECT p.sku, p.descricao
FROM produtos AS p
LEFT JOIN itens_pedido AS i ON i.sku = p.sku
WHERE i.sku IS NULL;

-- mesmo resultado, normalmente mais claro
SELECT p.sku, p.descricao
FROM produtos AS p
WHERE NOT EXISTS (SELECT 1 FROM itens_pedido i WHERE i.sku = p.sku);
```

## LEFT JOIN: filtro no ON ou no WHERE?

> [!erro] Filtro no WHERE transforma o LEFT em INNER
> Condição sobre a tabela da **direita** no `WHERE` elimina as linhas que vieram com NULL.

```sql
-- ERRADO: some quem não vendeu no ML (o "todos os produtos" se perdeu)
SELECT p.sku, pe.id
FROM produtos p
LEFT JOIN itens_pedido i ON i.sku = p.sku
LEFT JOIN pedidos pe     ON pe.id = i.pedido_id
WHERE pe.canal = 'ml';

-- CERTO: a condição vai no ON
SELECT p.sku, pe.id
FROM produtos p
LEFT JOIN itens_pedido i ON i.sku = p.sku
LEFT JOIN pedidos pe     ON pe.id = i.pedido_id AND pe.canal = 'ml';
```

Regra: filtro da tabela **principal** (esquerda) vai no `WHERE`, e filtro da tabela **opcional** (direita) vai no `ON`.

## JOIN que multiplica linhas

Se a tabela da direita tem a chave repetida, cada linha da esquerda aparece várias vezes, e as **somas ficam infladas**.

```sql
-- conferir se a chave é única antes de juntar
SELECT sku, COUNT(*) AS vezes
FROM tabela_precos
GROUP BY sku
HAVING COUNT(*) > 1;
```

> [!dica] Somou e deu mais que o esperado?
> Quase sempre é isso. Compare `COUNT(*)` antes e depois do JOIN, ou agregue a tabela da direita numa CTE antes de juntar (veja [CTE](#/sql/subqueries-cte)).

## Juntar pelo valor mais recente

Preço atual de cada SKU numa tabela de histórico:

```sql
SELECT p.sku, h.preco, h.data_alteracao
FROM produtos p
CROSS APPLY (
    SELECT TOP 1 preco, data_alteracao
    FROM historico_precos hp
    WHERE hp.sku = p.sku
    ORDER BY hp.data_alteracao DESC
) AS h;
```

`OUTER APPLY` faz o mesmo, mas mantém os produtos sem histórico (como um LEFT JOIN). Outra forma é com `ROW_NUMBER`, em [funções de janela](#/sql/janela).

## CROSS JOIN: gerar combinações

```sql
-- toda combinação de canal x categoria, mesmo sem venda
SELECT c.canal, cat.categoria
FROM (VALUES ('ml'), ('amazon'), ('shopee')) AS c(canal)
CROSS JOIN (SELECT DISTINCT categoria FROM produtos) AS cat;
```

## Self join: tabela com ela mesma

```sql
-- produtos da mesma categoria mais baratos que o A001
SELECT b.sku, b.preco
FROM produtos a
JOIN produtos b ON b.categoria = a.categoria AND b.preco < a.preco
WHERE a.sku = 'A001';
```
