# Limpeza de dados

## Valores faltantes

```python
df.isna().sum()                  # quantos vazios por coluna
df.dropna()                      # tira linhas com QUALQUER vazio
df.dropna(subset=["custo"])      # só olhando essa coluna
df["estoque"] = df["estoque"].fillna(0)
df["categoria"] = df["categoria"].fillna("sem categoria")
df["custo"] = df["custo"].ffill()    # repete o valor de cima
```

> [!nota] fillna(method=...) foi descontinuado
> Use `.ffill()` e `.bfill()` no lugar de `fillna(method="ffill")`.

## Converter tipos

```python
df["sku"] = df["sku"].astype(str)
df["estoque"] = df["estoque"].astype("int64")      # erro se tiver vazio
df["estoque"] = df["estoque"].astype("Int64")      # inteiro que aceita vazio (I maiúsculo)
df["preco"] = pd.to_numeric(df["preco"], errors="coerce")   # o que não converte vira NaN
df["data"] = pd.to_datetime(df["data"], dayfirst=True, errors="coerce")
df["canal"] = df["canal"].astype("category")
```

Número em texto brasileiro (`"1.234,56"`):

```python
df["preco"] = pd.to_numeric(
    df["preco"].astype(str).str.replace("R$", "", regex=False)
                .str.replace(".", "", regex=False)
                .str.replace(",", ".", regex=False)
                .str.strip(),
    errors="coerce",
)
```

> [!dica] Achar o que não converteu
> `df[pd.to_numeric(df["preco"], errors="coerce").isna() & df["preco"].notna()]` mostra as linhas com lixo.

## Texto: acessor .str

```python
s = df["descricao"]
s.str.strip()
s.str.upper() / s.str.lower() / s.str.title()
s.str.replace(r"\s+", " ", regex=True)      # espaços repetidos
s.str.split("-", expand=True)               # vira várias colunas
s.str.extract(r"(\d+)GB")                   # pega um pedaço com regex
s.str.len()
s.str.zfill(13)                             # EAN com zeros à esquerda
s.str.slice(0, 3)
```

Remover acentos:

```python
df["busca"] = (df["descricao"].str.normalize("NFKD")
               .str.encode("ascii", errors="ignore").str.decode("ascii")
               .str.lower())
```

## Renomear e remover colunas

```python
df = df.rename(columns={"PRECO_VENDA": "preco", "COD": "sku"})
df.columns = df.columns.str.strip().str.lower().str.replace(" ", "_")   # padroniza todas
df = df.drop(columns=["coluna_inutil", "outra"])
df = df[["sku", "descricao", "preco"]]      # reordena / escolhe
```

## Duplicados

```python
df.duplicated().sum()
df = df.drop_duplicates()
df = df.drop_duplicates(subset=["sku"], keep="first")
```

## Substituir valores

```python
df["canal"] = df["canal"].replace({"MercadoLivre": "ml", "Mercado Livre": "ml"})
df["ativo"] = df["ativo"].map({"S": True, "N": False})
```

## Checklist rápido de limpeza

1. `df.info()`: os tipos estão certos?
2. `df.isna().sum()`: onde tem vazio e por quê?
3. Padronizar nomes de colunas.
4. Converter números e datas com `errors="coerce"` e **investigar** os `NaN` que surgirem.
5. `strip()` em textos-chave antes de fazer [merge](#/pandas/juntar).
6. Remover duplicados da chave.
