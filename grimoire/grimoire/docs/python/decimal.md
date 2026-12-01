# Dinheiro com Decimal

## Por que float erra

```python
0.1 + 0.2              # 0.30000000000000004
round(2.675, 2)        # 2.67  (esperava 2.68!)
round(0.5), round(2.5) # 0, 2  (arredonda para o PAR: "banker's rounding")
```

O `float` guarda números em binário, e a maioria dos valores com centavos não tem representação exata. Para cálculo de preço, use `Decimal`.

## O básico

```python
from decimal import Decimal, ROUND_HALF_UP

custo = Decimal("37.45")      # SEMPRE a partir de string
Decimal(37.45)                # ERRADO: herda o erro do float
Decimal(str(37.45))           # ok se o valor já veio como float

preco = custo * Decimal("1.35")
preco                          # Decimal('50.5575')
```

## Arredondar para centavos

```python
CENT = Decimal("0.01")

def centavos(v: Decimal) -> Decimal:
    return v.quantize(CENT, rounding=ROUND_HALF_UP)   # 0,5 sobe (o arredondamento "de escola")

centavos(Decimal("50.5575"))   # Decimal('50.56')
centavos(Decimal("2.675"))     # Decimal('2.68')
```

| modo | 2,675 → | uso |
|---|---|---|
| `ROUND_HALF_UP` | 2,68 | padrão comercial |
| `ROUND_HALF_EVEN` | 2,68 (2,665 → 2,66) | padrão do Decimal e de bancos |
| `ROUND_UP` | 2,68 | sempre para cima (nunca vender abaixo) |
| `ROUND_DOWN` | 2,67 | trunca |

## Preço terminado em ,90

```python
from decimal import ROUND_CEILING

def final_90(v: Decimal) -> Decimal:
    inteiro = v.to_integral_value(rounding=ROUND_CEILING)   # sobe para o próximo inteiro
    candidato = inteiro - Decimal("0.10")
    return candidato if candidato >= v else candidato + 1

final_90(Decimal("47.32"))   # Decimal('47.90')
final_90(Decimal("47.95"))   # Decimal('48.90')
```

## Decimal e pandas

O pandas trabalha bem com `float64` e mal com `Decimal` (vira coluna `object`, que é lenta). Um meio-termo prático:

- faça as contas no pandas com float;
- **arredonde só no final**, com `round(2)`;
- se o centavo é crítico, use Decimal na etapa final ou trabalhe em **centavos inteiros** (`int`).

```python
df["preco_cent"] = (df["preco"] * 100).round().astype("int64")
```

Veja também: [receitas de precificação](#/pandas/precificacao).
