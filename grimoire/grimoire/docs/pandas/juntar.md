# merge e concat

## merge: o PROCV do pandas

```python
resultado = produtos.merge(custos, on="sku", how="left")
```

| `how` | mantém | equivalente |
|---|---|---|
| `left` | todas as linhas da esquerda | PROCV clássico |
| `inner` | só as que casam nos dois | interseção |
| `right` | todas da direita | |
| `outer` | tudo dos dois lados | união completa |

Chaves com nomes diferentes ou várias chaves:

```python
a.merge(b, left_on="codigo", right_on="sku", how="left")
a.merge(b, on=["sku", "canal"], how="left")
```

Colunas com o mesmo nome dos dois lados ganham sufixo:

```python
a.merge(b, on="sku", suffixes=("_loja", "_ml"))
```

## Conferir o merge (sempre!)

### indicator: de onde veio cada linha

```python
m = produtos.merge(custos, on="sku", how="outer", indicator=True)
m["_merge"].value_counts()
# both        -> casou
# left_only   -> produto sem custo
# right_only  -> custo de produto que não está na lista

sem_custo = m[m["_merge"] == "left_only"]
```

### validate: trava duplicados que multiplicam linhas

```python
produtos.merge(custos, on="sku", how="left", validate="many_to_one")
```

Se `custos` tiver o mesmo SKU duas vezes, dá erro em vez de duplicar suas linhas em silêncio.

| validate | significa |
|---|---|
| `"one_to_one"` / `"1:1"` | chave única dos dois lados |
| `"many_to_one"` / `"m:1"` | a direita tem chave única (o caso do PROCV) |
| `"one_to_many"` / `"1:m"` | a esquerda tem chave única |

> [!cuidado] Linhas a mais depois do merge?
> Quase sempre é chave duplicada na tabela da direita. Confira com `custos["sku"].duplicated().sum()` e compare `len(antes)` com `len(depois)`.

### Chaves que "deviam" casar e não casam

```python
for d in (produtos, custos):
    d["sku"] = d["sku"].astype(str).str.strip().str.upper()
```

Tipos diferentes (`int` de um lado, `str` do outro) **não casam**, e espaço no fim também não.

## join: merge pelo índice

```python
a.set_index("sku").join(b.set_index("sku"), how="left")
```

## concat: empilhar tabelas

```python
todos = pd.concat([vendas_jan, vendas_fev, vendas_mar], ignore_index=True)

# juntar todos os arquivos de uma pasta
from pathlib import Path
arquivos = Path("vendas").glob("*.xlsx")
todos = pd.concat(
    (pd.read_excel(a).assign(origem=a.name) for a in arquivos),
    ignore_index=True,
)
```

Lado a lado (pelo índice): `pd.concat([a, b], axis=1)`.

## Anti-join: o que está em A e não em B

```python
faltando = a[~a["sku"].isin(b["sku"])]
```
