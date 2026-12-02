# Tipos de dados e conversão

## Tipos que mais aparecem

| tipo | guarda | observação |
|---|---|---|
| `int` / `bigint` | inteiros | `bigint` para IDs muito grandes |
| `decimal(p, s)` | número exato | `decimal(18,2)`: 18 dígitos, 2 depois da vírgula. **O certo para dinheiro** |
| `money` | dinheiro com 4 casas | funciona, mas perde precisão em divisões. Prefira `decimal` |
| `float` / `real` | aproximado | para medidas científicas, **não para preço** |
| `bit` | 0, 1 ou NULL | verdadeiro/falso |
| `varchar(n)` | texto | um byte por caractere, sem emoji/caracteres especiais |
| `nvarchar(n)` | texto Unicode | aceita qualquer caractere; literal com `N'...'` |
| `date` | só data | |
| `datetime` | data e hora | precisão de ~3 ms, o mais comum em sistemas antigos |
| `datetime2` | data e hora | mais preciso, recomendado em tabelas novas |

## Divisão inteira: a pegadinha número 1

```sql
SELECT 7 / 2;          -- 3   (int / int = int, corta a parte decimal!)
SELECT 7 / 2.0;        -- 3.500000
SELECT 7 * 1.0 / 2;    -- 3.500000

-- margem com colunas int: multiplique por 1.0 antes de dividir
SELECT vendidos * 1.0 / estoque_inicial AS giro FROM ...
```

> [!erro] AVG de coluna inteira também corta
> `AVG(qtd)` numa coluna `int` devolve um inteiro: média 2,7 vira 2. Use `AVG(qtd * 1.0)` ou `AVG(CAST(qtd AS decimal(10,2)))`.

## CAST e CONVERT

```sql
CAST('19.90' AS decimal(10,2))
CAST(preco AS int)                       -- corta, não arredonda
CAST(data_pedido AS date)                -- tira a hora
CONVERT(varchar(10), data_pedido, 103)   -- '01/12/2026' (texto)
CONVERT(date, '01/12/2026', 103)         -- texto dd/mm/aaaa -> data
```

## TRY_CONVERT e TRY_CAST: sem erro

Se a conversão falhar, devolvem `NULL` em vez de derrubar a consulta inteira. Perfeito para colunas de texto "sujas".

```sql
SELECT TRY_CONVERT(decimal(10,2), preco_texto) FROM importacao;

-- achar as linhas com lixo
SELECT * FROM importacao
WHERE preco_texto IS NOT NULL
  AND TRY_CONVERT(decimal(10,2), preco_texto) IS NULL;
```

Número no formato brasileiro (`'1.234,56'`):

```sql
TRY_CONVERT(decimal(12,2), REPLACE(REPLACE(preco_texto, '.', ''), ',', '.'))
```

## Datas em texto: use 'AAAAMMDD'

> [!cuidado] '2026-12-01' pode virar 12 de janeiro
> Com `datetime` e o idioma do servidor em português (formato dmy), o texto `'2026-12-01'` pode ser lido como **ano-dia-mês**. O formato `'20261201'` (sem traços) é interpretado do mesmo jeito em qualquer configuração.

```sql
WHERE data_pedido >= '20261201'          -- sempre seguro
```

## Conversão implícita

Quando você compara tipos diferentes, o SQL Server converte um deles sozinho. Às vezes isso **mata o índice**:

```sql
-- sku é varchar: o N'' (nvarchar) faz o banco converter a coluna, o que pode atrapalhar o índice
WHERE sku = N'A001'

-- certo: mesmo tipo da coluna
WHERE sku = 'A001'
```

O mesmo vale para comparar uma coluna `varchar` com um número: `WHERE ean = 789123` converte cada linha. Use `WHERE ean = '789123'`.

## Arredondar

```sql
ROUND(19.456, 2)        -- 19.460  (arredonda; mantém o tipo e as casas)
ROUND(19.456, 2, 1)     -- 19.450  (terceiro parâmetro 1 = trunca)
CEILING(19.01)          -- 20
FLOOR(19.99)            -- 19
CAST(ROUND(preco * 1.1, 2) AS decimal(10,2))
```

Com `decimal`, o `ROUND` arredonda 0,5 para cima (2,675 vira 2,68). Com `float`, pode dar resultado diferente pela imprecisão binária. Mais um motivo para usar `decimal` em dinheiro.
