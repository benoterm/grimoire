# Funções

```python
def preco_final(custo: float, margem: float = 0.3) -> float:
    """Calcula o preço a partir do custo e da margem desejada."""
    return custo / (1 - margem)

preco_final(100)              # margem padrão 0.3
preco_final(100, margem=0.2)  # argumento nomeado (mais legível)
```

## Tipos de parâmetro

```python
def f(a, b=2, *args, c, d=4, **kwargs):
    ...
```

| parte | significado |
|---|---|
| `a` | posicional obrigatório |
| `b=2` | com valor padrão |
| `*args` | extras posicionais viram uma **tupla** |
| `c` (depois de `*`) | só pode ser passado por nome |
| `**kwargs` | extras nomeados viram um **dict** |

```python
def log(msg, *valores, nivel="INFO"):
    print(f"[{nivel}] {msg}", *valores)

log("preços:", 10, 20, nivel="DEBUG")

opcoes = {"sep": ";", "decimal": ","}
pd.read_csv("arq.csv", **opcoes)   # desempacota o dict como argumentos
```

## A armadilha do padrão mutável

> [!erro] Nunca use lista ou dict como valor padrão
> O valor padrão é criado **uma vez só** e reaproveitado entre chamadas.

```python
# ERRADO
def adiciona(item, lista=[]):
    lista.append(item)
    return lista

# CERTO
def adiciona(item, lista=None):
    if lista is None:
        lista = []
    lista.append(item)
    return lista
```

## Retornar vários valores

```python
def min_max(valores):
    return min(valores), max(valores)   # devolve uma tupla

menor, maior = min_max([3, 9, 1])
```

## lambda

Função anônima de uma linha, boa para `key=` e `map`:

```python
sorted(produtos, key=lambda p: (p["categoria"], -p["preco"]))
```

## Type hints

Não mudam a execução, mas ajudam o VS Code e o Claude Code a entender seu código.

```python
from typing import Optional

def buscar(sku: str, tabela: dict[str, float]) -> Optional[float]:
    return tabela.get(sku)

# Python 3.10+: float | None no lugar de Optional[float]
```

## Escopo

Variáveis criadas dentro da função são locais. Evite `global`: prefira receber por parâmetro e devolver com `return`.
