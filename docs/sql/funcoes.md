# Funções de texto, número e NULL

## Texto

```sql
LEN('  abc  ')                  -- 5 (ignora espaços no FIM, conta os do começo)
UPPER(descricao), LOWER(descricao)
LEFT(sku, 3)                    -- 'ESC'
RIGHT(sku, 5)                   -- '00042'
SUBSTRING(sku, 5, 4)            -- a partir da posição 5, 4 caracteres (começa em 1!)
CHARINDEX('-', sku)             -- posição do '-', 0 se não achar
REPLACE(descricao, 'HDMI', 'Hdmi')
LTRIM(RTRIM(descricao))         -- tira espaços das pontas
TRIM(descricao)                 -- idem (2017+)
REPLICATE('0', 3)               -- '000'
RIGHT(REPLICATE('0', 13) + ean, 13)   -- EAN com zeros à esquerda
REVERSE(sku)
```

Pegar o que vem depois do traço:

```sql
SUBSTRING(sku, CHARINDEX('-', sku) + 1, LEN(sku))
```

## Juntar texto

```sql
'SKU ' + sku                          -- se sku for NULL, o resultado inteiro vira NULL
CONCAT('SKU ', sku, ' - ', descricao) -- trata NULL como texto vazio
CONCAT_WS(' | ', sku, descricao, categoria)   -- com separador (2017+)
```

> [!cuidado] + com número
> `'Preço: ' + preco` dá erro se `preco` for numérico (tenta converter o texto em número). Use `CONCAT('Preço: ', preco)`.

### Juntar várias linhas em uma (2017+)

```sql
SELECT pedido_id,
       STRING_AGG(sku, ', ') WITHIN GROUP (ORDER BY sku) AS skus
FROM itens_pedido
GROUP BY pedido_id;
```

### Separar texto em linhas (2016+)

```sql
SELECT value AS sku
FROM STRING_SPLIT('A001,A002,A003', ',');
```

Ótimo para filtrar por uma lista colada do Excel: `WHERE sku IN (SELECT value FROM STRING_SPLIT(@lista, ','))`.

## Números

```sql
ABS(-5)              -- 5
ROUND(19.456, 2)     -- 19.460
CEILING(19.01)       -- 20
FLOOR(19.99)         -- 19
POWER(1.05, 12)      -- juros compostos
SQRT(16)
19 % 4               -- 3 (resto)
GREATEST(preco_a, preco_b, preco_c)   -- maior dos valores (2022+)
LEAST(preco_a, preco_b)               -- menor (2022+)
```

## NULL: ISNULL, COALESCE e NULLIF

```sql
ISNULL(estoque, 0)                         -- se NULL, usa 0
COALESCE(preco_promo, preco, 0)            -- primeiro valor não NULL da lista
NULLIF(estoque, 0)                         -- devolve NULL se estoque = 0
```

**Evitar divisão por zero** com `NULLIF`:

```sql
SELECT sku, (preco - custo) / NULLIF(preco, 0) AS margem
FROM produtos;
-- se preco = 0, a margem vira NULL em vez de "Divide by zero error"
```

## CASE: o SE do SQL

```sql
SELECT sku,
    CASE
        WHEN estoque IS NULL THEN 'sem cadastro'
        WHEN estoque = 0     THEN 'esgotado'
        WHEN estoque < 5     THEN 'baixo'
        ELSE 'ok'
    END AS situacao_estoque
FROM produtos;
```

Forma curta, comparando uma coluna:

```sql
CASE canal WHEN 'ml' THEN 'Mercado Livre' WHEN 'amz' THEN 'Amazon' ELSE canal END
```

`IIF` para condição simples:

```sql
IIF(estoque > 0, 'disponível', 'esgotado')
```

> [!dica] CASE dentro de agregação
> `SUM(CASE WHEN canal = 'ml' THEN valor ELSE 0 END)` soma só um canal, como um `SOMASE`. Veja [agrupar](#/sql/agrupar).

## Outras úteis

```sql
NEWID()                     -- GUID aleatório (ORDER BY NEWID() = ordem aleatória)
CHOOSE(2, 'a', 'b', 'c')    -- 'b'
FORMAT(preco, 'N2', 'pt-BR')   -- '1.234,56' (texto; é lento, use só no resultado final)
```
