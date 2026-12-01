# Selecionar e filtrar

## Colunas

```python
df["preco"]                  # uma coluna -> Series
df[["sku", "preco"]]         # várias -> DataFrame (repare nos colchetes duplos)
df.filter(like="preco")      # colunas cujo nome contém "preco"
df.select_dtypes("number")   # só numéricas
```

## loc x iloc

| | usa | fim do intervalo |
|---|---|---|
| `loc` | **rótulos** (nome do índice e da coluna) e filtros booleanos | **inclui** o fim |
| `iloc` | **posições** (0, 1, 2…) | não inclui o fim (igual lista) |

```python
df.loc[0, "preco"]                 # linha de índice 0, coluna preco
df.loc[:, ["sku", "preco"]]
df.loc[df["preco"] > 50, "sku"]    # filtro + coluna
df.iloc[0]                         # primeira linha
df.iloc[:10, :3]                   # 10 linhas, 3 colunas
df.iloc[-1]                        # última linha
```

## Filtros booleanos

```python
df[df["preco"] > 100]
df[(df["preco"] > 100) & (df["estoque"] > 0)]   # E
df[(df["canal"] == "ml") | (df["canal"] == "amazon")]   # OU
df[~df["ativo"]]                                  # NÃO
```

> [!erro] Parênteses obrigatórios
> Use `&`, `|` e `~` (não `and`/`or`/`not`) e **coloque cada condição entre parênteses**. Sem eles, a precedência quebra e aparece `ValueError: The truth value of a Series is ambiguous`.

## Atalhos de filtro

```python
df[df["canal"].isin(["ml", "amazon", "shopee"])]
df[~df["sku"].isin(skus_bloqueados)]
df[df["preco"].between(10, 50)]                 # inclui as pontas
df[df["descricao"].str.contains("hdmi", case=False, na=False)]
df[df["sku"].str.startswith("ESC")]
df[df["custo"].isna()]
df[df["custo"].notna()]
```

## query: filtro em texto

```python
df.query("preco > 100 and estoque > 0")
limite = 50
df.query("preco < @limite")                    # @ usa variável Python
df.query("canal in ['ml', 'amazon']")
df.query("`preco venda` > 10")                 # coluna com espaço: crase
```

## Atualizar valores filtrados

```python
df.loc[df["estoque"] == 0, "status"] = "sem estoque"
df.loc[df["preco"] < df["custo"], ["alerta", "revisar"]] = ["abaixo do custo", True]
```

> [!cuidado] Sempre com loc
> `df[df["estoque"] == 0]["status"] = "..."` **não altera o df** (é atribuição encadeada). Veja [armadilhas](#/pandas/armadilhas).

## Primeiras/últimas por grupo e duplicados

```python
df.drop_duplicates("sku", keep="last")
df.sort_values("data").groupby("sku").tail(1)    # último registro de cada SKU
df[df.duplicated("sku", keep=False)]             # mostra TODOS os repetidos
```
