# Series e DataFrame

```python
import pandas as pd
import numpy as np
```

- **Series**: uma coluna (valores + índice).
- **DataFrame**: uma tabela (várias Series que compartilham o mesmo índice).

## Criar

```python
s = pd.Series([10.0, 25.5, 7.9], name="preco")

df = pd.DataFrame({
    "sku": ["A001", "A002", "A003"],
    "descricao": ["Mouse", "Teclado", "Cabo HDMI"],
    "custo": [20.0, 55.0, 8.5],
    "preco": [39.9, 99.9, 19.9],
})

# a partir de uma lista de dicts (ex.: resultado de API)
df = pd.DataFrame(lista_de_dicts)
```

## Inspecionar

```python
df.head()          # 5 primeiras linhas (df.head(10) para 10)
df.tail()
df.sample(5)       # 5 linhas aleatórias
df.shape           # (linhas, colunas)
df.columns         # nomes das colunas
df.dtypes          # tipo de cada coluna
df.info()          # tipos + quantos não-nulos + memória
df.describe()      # estatísticas das colunas numéricas
df["preco"].describe()
df["sku"].nunique()          # quantos valores distintos
df["categoria"].unique()
```

> [!dica] Primeira coisa ao abrir uma base nova
> `df.info()` e `df.head()`. O `info()` mostra na hora se uma coluna que devia ser número veio como `object` (texto).

## Tipos (dtypes)

| dtype | o que é |
|---|---|
| `int64` | inteiro |
| `float64` | decimal (e qualquer coluna numérica com vazio) |
| `object` | texto ou mistura de tipos |
| `bool` | verdadeiro/falso |
| `datetime64[ns]` | data e hora |
| `category` | texto repetitivo (economiza memória) |
| `string`, `Int64`, `Float64` | tipos "nulláveis" do pandas (aceitam `pd.NA`) |

## Índice

```python
df = df.set_index("sku")     # sku vira o índice
df.loc["A002"]               # busca pela chave
df = df.reset_index()        # índice volta a ser coluna
```

## Operações vetorizadas

No pandas você opera a **coluna inteira de uma vez**, sem `for`:

```python
df["margem"] = (df["preco"] - df["custo"]) / df["preco"]
df["preco"] * 1.1
df["preco"].sum(), df["preco"].mean(), df["preco"].median()
df["preco"].round(2)
```

## Ordenar

```python
df.sort_values("preco", ascending=False)
df.sort_values(["categoria", "preco"], ascending=[True, False])
df.nlargest(10, "margem")    # top 10
```

## Mostrar mais colunas/linhas no terminal

```python
pd.set_option("display.max_columns", None)
pd.set_option("display.width", 200)
pd.set_option("display.float_format", "{:.2f}".format)
```
