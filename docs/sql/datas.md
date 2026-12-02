# Datas e horas

## Agora

```sql
GETDATE()                 -- datetime do servidor (data e hora)
SYSDATETIME()             -- datetime2, mais preciso
CAST(GETDATE() AS date)   -- só hoje, sem hora
GETUTCDATE()              -- em UTC
```

## Partes da data

```sql
YEAR(data_pedido), MONTH(data_pedido), DAY(data_pedido)
DATEPART(weekday, data_pedido)     -- dia da semana (depende de SET DATEFIRST)
DATEPART(quarter, data_pedido)     -- trimestre
DATENAME(month, data_pedido)       -- nome do mês (no idioma da sessão)
```

## Somar e subtrair: DATEADD

```sql
DATEADD(day, 30, data_pedido)       -- +30 dias
DATEADD(month, -1, GETDATE())       -- um mês atrás
DATEADD(hour, -3, data_utc)         -- UTC -> horário de Brasília
```

## Diferença: DATEDIFF

```sql
DATEDIFF(day, data_pedido, data_entrega)        -- dias para entregar
DATEDIFF(day, data_entrada, GETDATE())          -- idade do estoque
```

> [!cuidado] DATEDIFF conta "viradas", não tempo decorrido
> `DATEDIFF(month, '20260131', '20260201')` dá **1**, mesmo com um dia de diferença. E `DATEDIFF(year, '20251231', '20260101')` também dá 1. Para idade ou meses "cheios", calcule em dias ou ajuste a conta.

## Início e fim de período

```sql
DATEFROMPARTS(2026, 12, 1)                              -- monta uma data
DATEFROMPARTS(YEAR(GETDATE()), MONTH(GETDATE()), 1)     -- 1º dia do mês atual
EOMONTH(GETDATE())                                      -- último dia do mês atual
EOMONTH(GETDATE(), -1)                                  -- último dia do mês passado
DATEADD(day, 1, EOMONTH(GETDATE(), -1))                 -- 1º dia do mês atual (outro jeito)
DATETRUNC(month, data_pedido)                           -- 1º dia do mês da data (2022+)
```

## Filtrar por período do jeito certo

```sql
-- mês de novembro inteiro, funciona com ou sem hora
WHERE data_pedido >= '20261101'
  AND data_pedido <  '20261201'

-- últimos 7 dias
WHERE data_pedido >= DATEADD(day, -7, CAST(GETDATE() AS date))

-- mês atual
DECLARE @ini date = DATEFROMPARTS(YEAR(GETDATE()), MONTH(GETDATE()), 1);
WHERE data_pedido >= @ini AND data_pedido < DATEADD(month, 1, @ini)
```

> [!erro] Evite função na coluna dentro do WHERE
> `WHERE YEAR(data_pedido) = 2026 AND MONTH(data_pedido) = 11` funciona, mas impede o uso do índice da coluna e fica lento em tabela grande. O filtro por intervalo acima faz o mesmo e usa o índice. Veja [performance](#/sql/performance).

## Agrupar por dia, mês, ano

```sql
-- por dia
SELECT CAST(data_pedido AS date) AS dia, COUNT(*) AS pedidos
FROM pedidos
GROUP BY CAST(data_pedido AS date)
ORDER BY dia;

-- por mês
SELECT YEAR(data_pedido) AS ano, MONTH(data_pedido) AS mes, SUM(valor) AS total
FROM pedidos
GROUP BY YEAR(data_pedido), MONTH(data_pedido)
ORDER BY ano, mes;

-- por mês, com uma data só (2022+)
SELECT DATETRUNC(month, data_pedido) AS mes, SUM(valor) AS total
FROM pedidos
GROUP BY DATETRUNC(month, data_pedido);
```

## Formatar data para exibir

| código no CONVERT | resultado |
|---|---|
| `103` | `01/12/2026` |
| `104` | `01.12.2026` |
| `23` | `2026-12-01` |
| `108` | `14:30:00` |
| `120` | `2026-12-01 14:30:00` |

```sql
CONVERT(varchar(10), data_pedido, 103)               -- '01/12/2026'
CONVERT(varchar(19), data_pedido, 120)
FORMAT(data_pedido, 'dd/MM/yyyy HH:mm')              -- flexível, mas lento
FORMAT(data_pedido, 'MMMM yyyy', 'pt-BR')            -- 'dezembro 2026'
```

> [!dica] Formatação é o último passo
> Formate só no `SELECT` final, para mostrar. Para filtrar, ordenar e agrupar, mantenha como `date`/`datetime`. Texto `'01/12/2026'` ordena errado.

## Ler texto como data

```sql
CONVERT(date, '01/12/2026', 103)         -- dd/mm/aaaa
TRY_CONVERT(date, coluna_texto, 103)     -- NULL se inválido
CAST('20261201' AS date)
```
