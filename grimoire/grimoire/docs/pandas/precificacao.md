# Receitas de precificação

Fórmulas e trechos prontos para o dia a dia de e-commerce. Os exemplos usam um `df` com as colunas `sku`, `custo`, `preco` e `canal`.

## Margem x markup

| conceito | fórmula | exemplo (custo 60, preço 100) |
|---|---|---|
| **margem** (sobre o preço) | `(preco - custo) / preco` | 40% |
| **markup** (multiplicador) | `preco / custo` | 1,67 |
| **markup %** | `(preco - custo) / custo` | 66,7% |

> [!cuidado] Não confunda
> 40% de margem **não** é "custo + 40%". Custo 60 + 40% = 84, e isso dá só 28,6% de margem.

```python
df["margem"] = (df["preco"] - df["custo"]) / df["preco"]
df["markup"] = df["preco"] / df["custo"]
```

## Preço a partir da margem desejada

```text
preco = custo / (1 - margem)
```

```python
df["preco_alvo"] = df["custo"] / (1 - 0.30)    # 30% de margem
```

## Preço para marketplace (comissão + taxa fixa)

Se o marketplace cobra uma **comissão %** sobre o preço e uma **taxa fixa** por venda, e você quer uma **margem líquida** sobre o preço:

```text
preco = (custo + taxa_fixa + frete) / (1 - comissao - imposto - margem)
```

```python
regras = pd.DataFrame({
    "canal":     ["ml",  "amazon", "shopee"],
    "comissao":  [0.16,  0.15,     0.20],     # valores de exemplo: confira a tabela atual de cada canal
    "taxa_fixa": [6.00,  0.00,     4.00],
})

df = df.merge(regras, on="canal", how="left", validate="many_to_one")

imposto = 0.06
margem = 0.15
df["preco_canal"] = (df["custo"] + df["taxa_fixa"]) / (1 - df["comissao"] - imposto - margem)
```

> [!erro] Denominador ≤ 0
> Se comissão + imposto + margem passar de 100%, a fórmula explode (preço negativo ou divisão por zero). Valide antes:

```python
den = 1 - df["comissao"] - imposto - margem
assert (den > 0).all(), "taxas + margem passam de 100%"
```

## Conferir a margem real depois das taxas

```python
df["receita_liquida"] = df["preco"] * (1 - df["comissao"] - imposto) - df["taxa_fixa"]
df["lucro"] = df["receita_liquida"] - df["custo"]
df["margem_real"] = df["lucro"] / df["preco"]
df[df["margem_real"] < 0.05]          # produtos para revisar
```

## Arredondar para terminar em ,90

```python
import numpy as np

def final_90(preco: pd.Series) -> pd.Series:
    base = np.ceil(preco) - 0.10                    # 47,32 -> 47,90
    return np.where(base >= preco, base, base + 1).round(2)

df["preco_vitrine"] = final_90(df["preco_canal"])
```

Outras terminações: troque `0.10` por `0.01` (,99) ou `0.03` (,97).

## Piso e teto

```python
df["preco_final"] = df["preco_vitrine"].clip(
    lower=df["custo"] * 1.10,        # nunca menos que custo + 10%
    upper=df["preco_maximo"],        # ex.: preço sugerido pelo fabricante
)
```

## Comparar com concorrente

```python
comp = df.merge(concorrencia[["sku", "preco_concorrente"]], on="sku", how="left")
comp["dif_pct"] = comp["preco_final"] / comp["preco_concorrente"] - 1
comp["posicao"] = np.select(
    [comp["dif_pct"] < -0.02, comp["dif_pct"] > 0.02],
    ["mais barato", "mais caro"],
    default="empatado",
)
```

## Variação de preço (antes x depois)

```python
mud = antes.merge(depois, on="sku", suffixes=("_antes", "_depois"))
mud["var_pct"] = mud["preco_depois"] / mud["preco_antes"] - 1
mud[mud["var_pct"].abs() > 0.15]     # mudanças grandes para revisar antes de subir
```

> [!dica] Antes de subir preço em massa
> Gere um Excel com `sku`, preço antigo, preço novo, variação e margem real, e revise as maiores variações. Um erro de vírgula vira prejuízo em segundos.

Veja também: [Decimal para centavos exatos](#/python/decimal).
