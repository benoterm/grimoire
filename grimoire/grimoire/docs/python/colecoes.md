# Listas, dicts e sets

| estrutura | sintaxe | ordenada | mutável | duplicados | uso típico |
|---|---|---|---|---|---|
| `list` | `[1, 2]` | sim | sim | sim | sequência de itens |
| `tuple` | `(1, 2)` | sim | não | sim | registro fixo, chave de dict |
| `dict` | `{"a": 1}` | sim (ordem de inserção) | sim | chaves únicas | buscar por chave |
| `set` | `{1, 2}` | não | sim | não | remover duplicados, "está dentro?" |

## list

```python
precos = [10.0, 25.5, 7.9]
precos.append(12.0)        # adiciona no fim
precos.extend([1.0, 2.0])  # adiciona vários
precos.insert(0, 99.0)     # na posição 0
precos.remove(7.9)         # remove o primeiro igual
ultimo = precos.pop()      # tira e devolve o último
precos.sort()              # ordena NA PRÓPRIA lista (retorna None!)
novos = sorted(precos, reverse=True)  # devolve nova lista
len(precos), sum(precos), min(precos), max(precos)
```

Ordenar por um critério:

```python
produtos = [{"sku": "A", "preco": 30}, {"sku": "B", "preco": 10}]
sorted(produtos, key=lambda p: p["preco"])
```

## dict

```python
estoque = {"A001": 10, "A002": 0}
estoque["A003"] = 5                 # cria/atualiza
estoque.get("X999", 0)              # 0 se não existir (não dá KeyError)
"A001" in estoque                   # True (procura nas chaves)
del estoque["A002"]

for sku, qtd in estoque.items():
    print(sku, qtd)

estoque.keys(), estoque.values()
estoque.update({"A001": 12, "A004": 1})
juntos = {**dict1, **dict2}         # junta (dict2 ganha nos conflitos)
juntos = dict1 | dict2              # mesmo efeito (Python 3.9+)
```

Contar e agrupar sem esforço:

```python
from collections import Counter, defaultdict

Counter(["a", "b", "a"])            # Counter({'a': 2, 'b': 1})

por_categoria = defaultdict(list)
for p in produtos:
    por_categoria[p["categoria"]].append(p)
```

## set

```python
skus_loja = {"A", "B", "C"}
skus_ml = {"B", "C", "D"}

skus_loja & skus_ml   # {'B', 'C'}  nos dois
skus_loja - skus_ml   # {'A'}       só na loja
skus_loja | skus_ml   # todos
list(set(lista))      # remove duplicados (perde a ordem)
list(dict.fromkeys(lista))  # remove duplicados mantendo a ordem
```

## Comprehensions

```python
quadrados = [x * x for x in range(5)]
caros = [p for p in produtos if p["preco"] > 20]
por_sku = {p["sku"]: p["preco"] for p in produtos}
categorias = {p["categoria"] for p in produtos}
total = sum(p["preco"] for p in produtos)   # generator: não cria lista
```

> [!dica] Regra de bolso
> Se a comprehension não cabe numa linha legível, vire um `for` normal.

## Cópia x referência

```python
a = [1, 2, 3]
b = a          # MESMA lista
b.append(4)    # a também muda!
c = a.copy()   # cópia rasa
import copy
d = copy.deepcopy(lista_de_dicts)   # cópia completa
```
