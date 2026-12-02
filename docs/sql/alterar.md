# INSERT, UPDATE, DELETE e transações

> [!erro] Banco de produção não perdoa
> `UPDATE` e `DELETE` sem `WHERE` alteram **a tabela inteira**, e não existe Ctrl+Z. Antes de mexer em dados reais: confirme se você tem permissão, teste num banco de homologação e use transação (abaixo). Na dúvida, pergunte ao responsável pelo banco.

## O ritual seguro

1. Escreva primeiro o **SELECT** com o mesmo `FROM`/`WHERE` e confira as linhas e a quantidade.
2. Abra uma **transação**.
3. Rode o `UPDATE`/`DELETE` e confira quantas linhas foram afetadas.
4. Se bateu, `COMMIT`. Se não bateu, `ROLLBACK`.

```sql
-- 1. conferir
SELECT sku, preco FROM produtos WHERE categoria = 'Cabos' AND ativo = 1;   -- 42 linhas

-- 2 a 4.
BEGIN TRAN;

UPDATE produtos
SET preco = ROUND(preco * 1.05, 2)
WHERE categoria = 'Cabos' AND ativo = 1;

SELECT @@ROWCOUNT AS linhas_afetadas;   -- tem que dar 42

-- ROLLBACK;   -- desfaz
-- COMMIT;     -- confirma
```

> [!cuidado] Não esqueça a transação aberta
> Enquanto você não der `COMMIT` ou `ROLLBACK`, as linhas ficam **bloqueadas** para outras pessoas e sistemas. Confira com `SELECT @@TRANCOUNT;` (se der maior que 0, tem transação aberta).

## INSERT

```sql
INSERT INTO produtos (sku, descricao, categoria, custo, preco, ativo)
VALUES ('A010', 'Cabo USB-C 1m', 'Cabos', 8.50, 19.90, 1);

-- várias linhas
INSERT INTO produtos (sku, descricao, custo, preco)
VALUES ('A011', 'Cabo USB-C 2m', 10.00, 24.90),
       ('A012', 'Cabo USB-C 3m', 12.00, 29.90);

-- a partir de um SELECT
INSERT INTO historico_precos (sku, preco, data_alteracao)
SELECT sku, preco, GETDATE()
FROM produtos
WHERE ativo = 1;
```

Sempre liste as colunas no `INSERT`. Sem a lista, o comando quebra quando a tabela ganha uma coluna nova.

## UPDATE

```sql
UPDATE produtos
SET preco = 21.90,
    data_alteracao = GETDATE()
WHERE sku = 'A010';
```

### UPDATE com JOIN (atualizar a partir de outra tabela)

Caso típico: subir uma planilha de preços novos numa tabela auxiliar e aplicar.

```sql
-- conferir antes
SELECT p.sku, p.preco AS atual, n.preco AS novo
FROM produtos p
JOIN precos_novos n ON n.sku = p.sku
WHERE p.preco <> n.preco;

BEGIN TRAN;

UPDATE p
SET p.preco = n.preco
FROM produtos AS p
JOIN precos_novos AS n ON n.sku = p.sku
WHERE p.preco <> n.preco;

SELECT @@ROWCOUNT;
-- COMMIT / ROLLBACK
```

## DELETE

```sql
DELETE FROM carrinho WHERE data_criacao < DATEADD(day, -30, GETDATE());
```

Apagar duplicados, mantendo o mais recente de cada SKU:

```sql
WITH d AS (
    SELECT *,
           ROW_NUMBER() OVER (PARTITION BY sku ORDER BY data_alteracao DESC) AS rn
    FROM historico_precos
)
DELETE FROM d WHERE rn > 1;
```

Em tabela grande, apague em lotes para não travar o banco:

```sql
WHILE 1 = 1
BEGIN
    DELETE TOP (5000) FROM log_integracao WHERE data_log < '20260101';
    IF @@ROWCOUNT = 0 BREAK;
END
```

| comando | apaga | volta atrás? |
|---|---|---|
| `DELETE` | linhas filtradas | sim, dentro de transação |
| `TRUNCATE TABLE` | todas as linhas, muito rápido | só dentro de transação; zera o contador de ID |
| `DROP TABLE` | a tabela inteira (estrutura + dados) | não |

## OUTPUT: ver o que mudou

```sql
UPDATE produtos
SET preco = preco * 1.05
OUTPUT inserted.sku, deleted.preco AS antes, inserted.preco AS depois
WHERE categoria = 'Cabos';
```

`deleted` = valor antigo, `inserted` = valor novo. Também funciona com `INSERT` e `DELETE`.

## Backup rápido antes de mexer

```sql
SELECT * INTO produtos_backup_20261202 FROM produtos;   -- cópia da tabela
```

Depois de conferir que está tudo certo, apague o backup (`DROP TABLE produtos_backup_20261202;`) para não acumular lixo.

## Tratamento de erro: TRY / CATCH

```sql
BEGIN TRY
    BEGIN TRAN;
    UPDATE estoque SET qtd = qtd - 1 WHERE sku = 'A010';
    INSERT INTO movimentacoes (sku, qtd, tipo) VALUES ('A010', -1, 'venda');
    COMMIT;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK;
    SELECT ERROR_NUMBER() AS numero, ERROR_MESSAGE() AS mensagem;
END CATCH;
```

Se qualquer comando falhar, nada é gravado: as duas alterações entram juntas ou nenhuma entra.

## MERGE: evite no começo

O `MERGE` faz insert, update e delete num comando só, mas tem pegadinhas conhecidas de concorrência. Para sincronizar tabelas, um `UPDATE` com JOIN seguido de um `INSERT ... WHERE NOT EXISTS` é mais simples e previsível:

```sql
UPDATE p SET p.preco = n.preco
FROM produtos p JOIN precos_novos n ON n.sku = p.sku;

INSERT INTO produtos (sku, preco)
SELECT n.sku, n.preco
FROM precos_novos n
WHERE NOT EXISTS (SELECT 1 FROM produtos p WHERE p.sku = n.sku);
```
