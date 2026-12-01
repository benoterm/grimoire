# Tabela dinâmica e reshape

## pivot_table: a tabela dinâmica do Excel

```python
tabela = pd.pivot_table(
    df,
    index="categoria",        # linhas
    columns="canal",          # colunas
    values="vendas",          # valores
    aggfunc="sum",
    fill_value=0,
    margins=True,             # linha/coluna de Total
    margins_name="Total",
)
```

Várias métricas:

```python
pd.pivot_table(df, index="categoria", values=["vendas", "qtd"],
               aggfunc={"vendas": "sum", "qtd": "sum"})
```

Para exportar com o índice virando coluna: `tabela.reset_index().to_excel(...)`.

> [!nota] pivot x pivot_table
> `pivot` só reorganiza e **dá erro se houver duplicados**. `pivot_table` agrega (soma, média…) e aceita duplicados. Na dúvida, use `pivot_table`.

## melt: de largo para longo

Planilha com um mês por coluna, transformada em uma linha por mês (formato bom para análise):

```python
# colunas: sku | jan | fev | mar
longo = df.melt(id_vars="sku", var_name="mes", value_name="vendas")
# colunas: sku | mes | vendas
```

## De longo para largo de novo

```python
largo = longo.pivot_table(index="sku", columns="mes", values="vendas", aggfunc="sum").reset_index()
largo.columns.name = None   # tira o nome "mes" que sobra em cima das colunas
```

## crosstab: contagem cruzada

```python
pd.crosstab(df["categoria"], df["status"])
pd.crosstab(df["categoria"], df["status"], normalize="index")   # % por linha
```

## stack / unstack

```python
s = df.groupby(["categoria", "canal"])["vendas"].sum()
s.unstack()          # canal vira coluna
s.unstack(fill_value=0)
```

## Achatar colunas de vários níveis

Depois de alguns `agg`/`pivot`, as colunas ficam em dois níveis. Para achatar:

```python
tabela.columns = ["_".join(map(str, c)).strip("_") for c in tabela.columns]
```
