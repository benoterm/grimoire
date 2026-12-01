# Controle de fluxo

## if / elif / else

```python
if margem < 0:
    status = "prejuízo"
elif margem < 0.15:
    status = "baixa"
else:
    status = "ok"

# ternário
rotulo = "caro" if preco > 100 else "barato"
```

## for

```python
for sku in skus:
    print(sku)

for i in range(3):          # 0, 1, 2
    ...

for i, sku in enumerate(skus, start=1):   # índice + valor
    print(i, sku)

for sku, preco in zip(skus, precos):      # anda em duas listas juntas
    print(sku, preco)
```

> [!cuidado] zip para no menor
> Se as listas têm tamanhos diferentes, o `zip` para na menor sem avisar. No Python 3.10+, `zip(a, b, strict=True)` dá erro se os tamanhos forem diferentes.

## while

```python
tentativas = 0
while tentativas < 3:
    tentativas += 1
    if conectar():
        break
else:
    print("não conectou")   # roda se o loop terminou SEM break
```

## break, continue, pass

```python
for p in produtos:
    if p["preco"] is None:
        continue        # pula este
    if p["sku"] == "FIM":
        break           # sai do loop
    processar(p)

def ainda_nao_fiz():
    pass                # placeholder
```

## match / case (Python 3.10+)

```python
match canal:
    case "ml" | "mercadolivre":
        taxa = 0.16
    case "amazon":
        taxa = 0.15
    case _:
        taxa = 0.0
```

## any e all

```python
any(p["preco"] <= 0 for p in produtos)   # existe algum inválido?
all(p["sku"] for p in produtos)          # todos têm SKU?
```
