# Performance e boas práticas

## Como o banco acha as linhas: índices

Um índice funciona como o índice remissivo de um livro: em vez de ler todas as páginas (**scan**), o banco pula direto para onde está o que você procura (**seek**). As colunas usadas com frequência em `WHERE`, `JOIN` e `ORDER BY` são as candidatas a índice.

```sql
-- ver os índices de uma tabela
EXEC sp_helpindex 'produtos';
```

> [!nota] Criar índice é decisão de quem cuida do banco
> Índice acelera leitura, mas deixa `INSERT`/`UPDATE` mais lentos e ocupa espaço. Em banco de produção, sugira ao responsável em vez de criar por conta própria.

## Escreva consultas que usam o índice (SARGable)

A regra: **não aplique função nem conta na coluna do filtro**. Mexa no valor do outro lado.

| lento (scan) | rápido (seek) |
|---|---|
| `WHERE YEAR(data_pedido) = 2026` | `WHERE data_pedido >= '20260101' AND data_pedido < '20270101'` |
| `WHERE CAST(data_pedido AS date) = '20261201'` | `WHERE data_pedido >= '20261201' AND data_pedido < '20261202'` |
| `WHERE LEFT(sku, 3) = 'ESC'` | `WHERE sku LIKE 'ESC%'` |
| `WHERE preco * 1.1 > 100` | `WHERE preco > 100 / 1.1` |
| `WHERE ISNULL(estoque, 0) = 0` | `WHERE (estoque = 0 OR estoque IS NULL)` |
| `WHERE descricao LIKE '%cabo%'` | sem solução simples: filtre outras colunas antes |
| `WHERE sku = 123` (sku é varchar) | `WHERE sku = '123'` (mesmo tipo da coluna) |

## Medir em vez de achar

```sql
SET STATISTICS IO ON;     -- mostra quantas páginas foram lidas (aba Messages)
SET STATISTICS TIME ON;   -- mostra o tempo de CPU e o tempo total

SELECT ... ;              -- sua consulta

SET STATISTICS IO OFF;
SET STATISTICS TIME OFF;
```

Compare as **logical reads** antes e depois de uma mudança: menos leituras = consulta mais leve.

### Plano de execução

No SSMS, aperte `Ctrl+M` (**Include Actual Execution Plan**) e execute. Aparece uma aba **Execution plan**. O que procurar:

- **Table Scan / Clustered Index Scan** numa tabela grande: está lendo tudo.
- **Index Seek**: ótimo, foi direto ao ponto.
- **Seta grossa**: muitas linhas passando entre as etapas.
- **Aviso amarelo (⚠)**: conversão implícita, estatística faltando etc. Passe o mouse para ler.
- **Missing Index** em verde no topo: sugestão de índice (é uma sugestão, não uma ordem).

## Hábitos que fazem diferença

- **Traga só o necessário.** Liste as colunas no lugar de `SELECT *` e filtre por data sempre que possível.
- **Teste com `TOP`.** Use `SELECT TOP 100` enquanto monta a consulta, e tire no final.
- **`EXISTS` no lugar de `COUNT(*) > 0`.** O `EXISTS` para na primeira linha encontrada.
- **`UNION ALL` no lugar de `UNION`.** Quando não há repetidos possíveis, o `UNION ALL` evita uma ordenação desnecessária.
- **Divida consultas monstruosas.** Uma CTE gigante com dez JOINs pode ficar bem mais rápida em etapas com [tabelas temporárias](#/sql/subqueries-cte).
- **Agregue antes de juntar.** Faça o `GROUP BY` da tabela grande numa CTE e só depois o JOIN com as tabelas de cadastro.

## WITH (NOLOCK): entenda antes de usar

```sql
SELECT * FROM pedidos WITH (NOLOCK);
```

O `NOLOCK` lê sem esperar outras transações terminarem. Fica mais rápido em banco muito movimentado, mas pode:

- ler dados que ainda **não foram confirmados** (e talvez nunca sejam);
- **pular ou repetir** linhas que estão sendo movidas naquele momento.

> [!cuidado] Relatório financeiro com NOLOCK
> Para uma espiada rápida, tudo bem. Para números que vão virar decisão (faturamento, estoque, preço), evite, ou siga o padrão que o time do banco já usa.

## Não trave o banco dos outros

- Consultas pesadas em horário de pico deixam o sistema lento para todo mundo. Rode relatórios grandes fora do horário de pico quando der.
- Transação aberta e esquecida trava linhas. Confira com `SELECT @@TRANCOUNT;` antes de fechar a aba.
- Para cancelar uma consulta que está demorando demais, use o botão vermelho **Cancel Executing Query** (`Alt+Break`).

## Checklist antes de colocar uma consulta num sistema

1. Filtra por data ou chave, e não varre a tabela inteira?
2. Os filtros são SARGable (sem função na coluna)?
3. Os tipos batem (varchar com varchar, sem `N''` em coluna varchar)?
4. Os JOINs não multiplicam linhas (chave única do lado de lá)?
5. Usa parâmetros (`@variavel`, `?` no Python) em vez de concatenar texto? Isso evita **SQL injection** e ajuda o banco a reaproveitar o plano.
