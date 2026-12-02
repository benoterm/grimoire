# WHERE e filtros

## Comparações

```sql
WHERE preco > 100
WHERE estoque = 0
WHERE canal <> 'loja'          -- diferente (também aceita !=)
WHERE ativo = 1                -- coluna bit
```

## AND, OR e parênteses

O `AND` tem prioridade sobre o `OR`. Use parênteses sempre que misturar os dois.

```sql
-- ERRADO: pega TODO produto do ML, mesmo sem estoque
WHERE canal = 'ml' OR canal = 'amazon' AND estoque > 0

-- CERTO
WHERE (canal = 'ml' OR canal = 'amazon') AND estoque > 0
```

## IN e NOT IN

```sql
WHERE canal IN ('ml', 'amazon', 'shopee')
WHERE sku NOT IN ('A001', 'A002')
WHERE sku IN (SELECT sku FROM promocoes)
```

> [!erro] NOT IN com NULL não devolve nada
> Se a subconsulta do `NOT IN` tiver **um único NULL**, o resultado vem **vazio**. Prefira `NOT EXISTS`:

```sql
-- arriscado
SELECT * FROM produtos WHERE sku NOT IN (SELECT sku FROM vendas);

-- seguro
SELECT * FROM produtos p
WHERE NOT EXISTS (SELECT 1 FROM vendas v WHERE v.sku = p.sku);
```

## BETWEEN

Inclui as duas pontas.

```sql
WHERE preco BETWEEN 50 AND 100
```

> [!cuidado] BETWEEN com data e hora
> `BETWEEN '20261101' AND '20261130'` para numa coluna `datetime` em **30/11 às 00:00** e perde o resto do dia 30. Para datas, use sempre `>=` início e `<` dia seguinte:

```sql
WHERE data_pedido >= '20261101'
  AND data_pedido <  '20261201'
```

## LIKE: busca por texto

| padrão | significa | exemplo |
|---|---|---|
| `%` | qualquer sequência (inclusive vazia) | `'%hdmi%'` contém "hdmi" |
| `_` | exatamente um caractere | `'A0_1'` |
| `[abc]` | um dos caracteres | `'[AB]%'` começa com A ou B |
| `[^0-9]` | qualquer um que **não** seja dígito | |

```sql
WHERE descricao LIKE '%hdmi%'
WHERE sku LIKE 'ESC-%'
WHERE sku NOT LIKE '%[^0-9]%'     -- só dígitos
WHERE descricao LIKE '%100[%]%'   -- procura o próprio caractere %
```

> [!nota] Maiúsculas e acentos
> Se a comparação diferencia maiúsculas e acentos depende da **collation** do banco. A maioria dos bancos em português usa `Latin1_General_CI_AI` (sem diferenciar). Para forçar: `WHERE descricao COLLATE Latin1_General_CI_AI LIKE '%cafe%'`.

> [!dica] LIKE '%texto%' é lento
> Com `%` no começo, o índice não ajuda e o banco varre a tabela inteira. Em tabelas grandes, filtre outras colunas antes (data, categoria).

## NULL

`NULL` quer dizer "desconhecido". Nenhuma comparação com ele dá verdadeiro, nem `NULL = NULL`.

```sql
WHERE custo IS NULL          -- certo
WHERE custo = NULL           -- ERRADO: nunca encontra nada
WHERE custo IS NOT NULL
WHERE ISNULL(estoque, 0) = 0 -- trata NULL como zero (mas atrapalha índice)
WHERE (estoque = 0 OR estoque IS NULL)   -- mesmo efeito, melhor para índice
```

## EXISTS

Verifica se existe **pelo menos uma** linha relacionada. Costuma ser mais rápido que `IN` com subconsulta grande.

```sql
-- produtos que venderam em novembro
SELECT p.sku, p.descricao
FROM produtos p
WHERE EXISTS (
    SELECT 1
    FROM itens_pedido i
    JOIN pedidos pe ON pe.id = i.pedido_id
    WHERE i.sku = p.sku
      AND pe.data_pedido >= '20261101' AND pe.data_pedido < '20261201'
);
```

## Filtro com parâmetro opcional

```sql
DECLARE @canal varchar(20) = NULL;   -- NULL = todos

SELECT * FROM pedidos
WHERE (@canal IS NULL OR canal = @canal);
```
