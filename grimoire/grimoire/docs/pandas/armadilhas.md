# Armadilhas comuns

## SettingWithCopyWarning e atribuição encadeada

```python
# ERRADO: dois colchetes seguidos -> pode alterar uma cópia temporária
df[df["estoque"] == 0]["status"] = "esgotado"

# CERTO
df.loc[df["estoque"] == 0, "status"] = "esgotado"
```

Quando você filtra e depois quer mexer no resultado, deixe claro que é uma **tabela nova**:

```python
ativos = df[df["ativo"]].copy()
ativos["preco"] = ativos["preco"] * 1.05     # sem aviso, e o df original não muda
```

> [!nota] pandas 3
> No pandas 3 o *Copy-on-Write* é o comportamento padrão: o aviso deixa de existir e a atribuição encadeada simplesmente **nunca** altera o original. A regra continua a mesma: use `.loc` e `.copy()`.

## inplace=True

Não ajuda em desempenho e atrapalha o encadeamento. Prefira reatribuir:

```python
df = df.dropna(subset=["custo"])          # sim
df.dropna(subset=["custo"], inplace=True) # evite
```

## Métodos que não alteram o df

```python
df.sort_values("preco")     # não faz nada se você não guardar
df = df.sort_values("preco")
```

## float e dinheiro

```python
(df["preco"] * 3).sum()   # pode dar 449.70000000000005
```

Arredonde **só na hora de mostrar ou gravar** (`round(2)`) e compare valores com tolerância:

```python
np.isclose(a, b)                     # em vez de a == b
(df["total"] - df["soma"]).abs() < 0.005
```

Detalhes em [Dinheiro com Decimal](#/python/decimal).

## Inteiro vira float quando aparece um vazio

Uma coluna `int` com um único `NaN` vira `float64` (`10` → `10.0`). Use `astype("Int64")` (com I maiúsculo) para inteiros que aceitam vazio.

## Código com zero à esquerda some

Leia como texto: `dtype={"ean": str}` no `read_csv`/`read_excel`.

## and / or em filtros

`df[df.a > 1 and df.b < 2]` dá erro. Use `&` e `|`, com parênteses em cada condição. Veja [filtros](#/pandas/selecao).

## NaN não é igual a nada

```python
np.nan == np.nan          # False!
df[df["custo"] == np.nan] # sempre vazio. Use df["custo"].isna()
```

## Merge que multiplica linhas

Chave duplicada na tabela da direita. Use `validate="many_to_one"` e confira `len()` antes e depois. Veja [merge](#/pandas/juntar).

## Performance

| lento | rápido |
|---|---|
| `for i, row in df.iterrows():` | operação vetorizada na coluna |
| `df.apply(f, axis=1)` | `np.where`, `np.select`, `.map`, `.str` |
| `df = pd.concat([df, nova_linha])` dentro de loop | montar uma lista de dicts e criar o DataFrame **uma vez** no final |
| ler o mesmo Excel grande toda vez | salvar em `.parquet` e ler dele |
| texto repetido (canal, categoria) | `astype("category")` |

```python
# montar linhas num loop: do jeito certo
linhas = []
for item in resposta_api:
    linhas.append({"sku": item["id"], "preco": item["price"]})
df = pd.DataFrame(linhas)
```

## Depurar uma cadeia longa

```python
(df
 .query("ativo")
 .pipe(lambda d: print(d.shape) or d)     # espia o tamanho no meio do caminho
 .groupby("categoria", as_index=False)["vendas"].sum())
```
