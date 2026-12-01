# Agrupar e agregar

O `groupby` segue a lógica **dividir → aplicar → combinar**: separa as linhas por grupo, calcula algo em cada grupo e junta os resultados numa tabela.

```python
df.groupby("categoria")["vendas"].sum()
df.groupby(["canal", "categoria"])["vendas"].sum()
```

> [!dica] Resultado como tabela normal
> Use `as_index=False` ou `.reset_index()` para o grupo voltar a ser coluna (melhor para exportar e fazer merge).

```python
df.groupby("categoria", as_index=False)["vendas"].sum()
```

## agg com nomes (o jeito mais limpo)

```python
resumo = df.groupby("categoria", as_index=False).agg(
    qtd_skus=("sku", "nunique"),
    vendas=("valor", "sum"),
    ticket_medio=("valor", "mean"),
    preco_min=("preco", "min"),
    preco_max=("preco", "max"),
    margem_media=("margem", "mean"),
)
```

Funções prontas: `sum`, `mean`, `median`, `min`, `max`, `count` (não conta vazios), `size` (conta linhas), `nunique`, `first`, `last`, `std`.

Função própria:

```python
df.groupby("categoria").agg(amplitude=("preco", lambda s: s.max() - s.min()))
```

## Média ponderada por grupo

```python
g = df.assign(peso=df["preco"] * df["qtd"]).groupby("categoria")
preco_medio_pond = g["peso"].sum() / g["qtd"].sum()
```

## transform: devolve o valor do grupo em cada linha

Ótimo para comparar a linha com o grupo dela, sem merge:

```python
df["media_categoria"] = df.groupby("categoria")["preco"].transform("mean")
df["acima_da_media"] = df["preco"] > df["media_categoria"]
df["pct_da_categoria"] = df["vendas"] / df.groupby("categoria")["vendas"].transform("sum")
df["rank_na_categoria"] = df.groupby("categoria")["vendas"].rank(ascending=False)
```

## Filtrar grupos inteiros

```python
# só categorias com pelo menos 10 produtos
df.groupby("categoria").filter(lambda g: len(g) >= 10)
```

## value_counts: o CONT.SE do pandas

```python
df["canal"].value_counts()
df["canal"].value_counts(normalize=True)    # em proporção
df["canal"].value_counts(dropna=False)      # inclui vazios
df[["canal", "status"]].value_counts()
```

## Top N por grupo

```python
(df.sort_values("vendas", ascending=False)
   .groupby("categoria")
   .head(3))
```

## Iterar sobre grupos (quando precisa)

```python
for categoria, grupo in df.groupby("categoria"):
    grupo.to_excel(f"saida/{categoria}.xlsx", index=False)
```

> [!cuidado] Vazios na chave somem
> Por padrão, linhas com chave `NaN` são descartadas no `groupby`. Use `dropna=False` para mantê-las.
