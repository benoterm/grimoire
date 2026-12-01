# Ler e salvar dados

## CSV brasileiro

O CSV que vem do Excel ou de sistema nacional costuma usar `;` como separador, `,` como decimal e `latin-1` como encoding.

```python
df = pd.read_csv(
    "precos.csv",
    sep=";",
    decimal=",",
    thousands=".",
    encoding="latin-1",          # ou "utf-8-sig"
    dtype={"sku": str, "ean": str},   # não deixa virar número (perde zeros à esquerda!)
)
```

| parâmetro | para que serve |
|---|---|
| `usecols=["sku", "preco"]` | lê só essas colunas |
| `nrows=1000` | lê só as primeiras linhas (bom para testar) |
| `skiprows=2` | pula linhas de cabeçalho bagunçado |
| `parse_dates=["data"]` | já converte para data |
| `na_values=["-", "N/D"]` | trata esses textos como vazio |

> [!cuidado] EAN, CEP, CPF e SKU numérico
> Sempre leia como `str`. Como número, `0789...` vira `789...` e códigos grandes viram notação científica.

## Excel

Precisa do `openpyxl` instalado (`pip install openpyxl`).

```python
df = pd.read_excel("tabela.xlsx", sheet_name="Preços", dtype={"sku": str})
abas = pd.read_excel("tabela.xlsx", sheet_name=None)   # dict {nome_aba: DataFrame}
df = pd.read_excel("tabela.xlsx", header=2)             # cabeçalho na 3ª linha
```

## SQL Server com pyodbc

```python
import pyodbc

conn_str = (
    "DRIVER={ODBC Driver 17 for SQL Server};"
    "SERVER=servidor;DATABASE=banco;"
    "Trusted_Connection=yes;"          # ou UID=...;PWD=...;
)

with pyodbc.connect(conn_str) as conn:
    df = pd.read_sql("SELECT codigo, descricao, custo FROM produtos WHERE ativo = 1", conn)
```

Com parâmetros (**nunca** monte SQL concatenando texto):

```python
sql = "SELECT * FROM vendas WHERE data >= ? AND loja = ?"
df = pd.read_sql(sql, conn, params=["2026-11-01", 3])
```

> [!nota] Aviso do pandas com pyodbc
> O pandas avisa (`UserWarning`) que só testa oficialmente conexões SQLAlchemy. Funciona mesmo assim. Para tirar o aviso, use um engine SQLAlchemy:

```python
from sqlalchemy import create_engine, text
from urllib.parse import quote_plus

engine = create_engine("mssql+pyodbc:///?odbc_connect=" + quote_plus(conn_str))
df = pd.read_sql(text("SELECT * FROM vendas WHERE loja = :loja"), engine, params={"loja": 3})
```

> [!dica] Qual driver eu tenho?
> `pyodbc.drivers()` lista os drivers ODBC instalados na máquina.

## Salvar

```python
df.to_csv("saida.csv", index=False, sep=";", decimal=",", encoding="utf-8-sig")
df.to_excel("saida.xlsx", index=False, sheet_name="Preços")
```

Várias abas no mesmo arquivo:

```python
with pd.ExcelWriter("relatorio.xlsx") as w:
    resumo.to_excel(w, sheet_name="Resumo", index=False)
    detalhe.to_excel(w, sheet_name="Detalhe", index=False)
```

> [!dica] index=False
> Sem ele, o pandas grava o índice como uma coluna extra sem nome no começo.

## Outros formatos úteis

```python
pd.read_json("dados.json")
pd.json_normalize(resposta_api["items"])   # JSON aninhado -> tabela
df.to_parquet("base.parquet")              # rápido e leve (pip install pyarrow)
pd.read_clipboard()                         # cola o que você copiou do Excel!
```
