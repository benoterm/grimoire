# Criar e transformar colunas

## Coluna nova

```python
df["margem"] = (df["preco"] - df["custo"]) / df["preco"]
df["lucro_total"] = (df["preco"] - df["custo"]) * df["qtd"]
df["canal"] = "loja"                 # valor fixo para todas as linhas
```

## assign: várias de uma vez (e encadeável)

```python
df = df.assign(
    margem=lambda d: (d["preco"] - d["custo"]) / d["preco"],
    markup=lambda d: d["preco"] / d["custo"],
)
```

## Condição: np.where e np.select

```python
df["status"] = np.where(df["estoque"] > 0, "disponível", "esgotado")
```

Várias condições (como um `SE` aninhado do Excel):

```python
condicoes = [
    df["margem"] < 0,
    df["margem"] < 0.15,
    df["margem"] < 0.30,
]
rotulos = ["prejuízo", "baixa", "ok"]
df["faixa_margem"] = np.select(condicoes, rotulos, default="alta")
```

## Faixas numéricas: cut

```python
df["faixa_preco"] = pd.cut(
    df["preco"],
    bins=[0, 50, 100, 500, np.inf],
    labels=["até 50", "50–100", "100–500", "500+"],
)
pd.qcut(df["preco"], 4, labels=["Q1", "Q2", "Q3", "Q4"])   # quartis
```

## map: trocar por dicionário (PROCV rápido)

```python
taxa_canal = {"ml": 0.16, "amazon": 0.15, "shopee": 0.20}
df["taxa"] = df["canal"].map(taxa_canal)          # chave ausente vira NaN
df["taxa"] = df["canal"].map(taxa_canal).fillna(0)
```

## apply: só quando não tem jeito

`apply` roda uma função Python linha por linha. É **muito mais lento** que operações vetorizadas.

```python
# por coluna (Series): ok para lógica de texto complexa
df["sku_limpo"] = df["sku"].apply(limpar_sku)

# por linha (axis=1): use só se a lógica realmente precisa de várias colunas e não dá para vetorizar
df["preco_sugerido"] = df.apply(lambda r: regra_especial(r["custo"], r["canal"]), axis=1)
```

> [!dica] Antes de usar apply, pergunte
> Dá para fazer com `+ - * /`, `np.where`, `np.select`, `.map`, `.str` ou `.clip`? Quase sempre dá, e fica de 10 a 100 vezes mais rápido.

## Limitar valores: clip

```python
df["desconto"] = df["desconto"].clip(lower=0, upper=0.5)   # entre 0% e 50%
df["preco"] = df["preco"].clip(lower=df["custo"] * 1.05)   # nunca abaixo de custo + 5%
```

## Arredondar

```python
df["preco"] = df["preco"].round(2)
df["preco_inteiro"] = np.ceil(df["preco"])      # sempre para cima
```

## Acumulados e ranking

```python
df["acumulado"] = df["vendas"].cumsum()
df["pct_total"] = df["vendas"] / df["vendas"].sum()
df["rank"] = df["vendas"].rank(ascending=False, method="dense")
df["var_pct"] = df["preco"].pct_change()       # variação em relação à linha anterior
```
