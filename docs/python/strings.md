# Strings e f-strings

Strings são **imutáveis**: todo método devolve uma string nova.

## Métodos que mais uso

```python
s = "  Mouse Sem Fio USB  "

s.strip()          # "Mouse Sem Fio USB"   (tira espaços das pontas)
s.lower()          # minúsculas
s.upper()          # maiúsculas
s.title()          # "  Mouse Sem Fio Usb  "
s.replace("USB", "Bluetooth")
s.split()          # ['Mouse', 'Sem', 'Fio', 'USB']
"a;b;c".split(";") # ['a', 'b', 'c']
"-".join(["a", "b", "c"])   # "a-b-c"

"mouse" in s.lower()        # True
s.strip().startswith("Mouse")
s.strip().endswith("USB")
s.find("Fio")      # posição, ou -1 se não achar
s.count("o")
"123".isdigit()    # True
"SKU-001".zfill(10)  # completa com zeros à esquerda
```

## Fatiamento

`texto[inicio:fim:passo]`: o `fim` **não entra**.

```python
sku = "ESC-2026-00042"
sku[:3]     # "ESC"
sku[-5:]    # "00042"
sku[4:8]    # "2026"
sku[::-1]   # invertido
```

## f-strings

```python
nome, preco, qtd = "Teclado", 149.9, 3
f"{nome}: {qtd} x R$ {preco:.2f}"   # 'Teclado: 3 x R$ 149.90'
f"{preco * qtd = }"                  # 'preco * qtd = 449.70000000000005' (debug)
```

### Mini-linguagem de formatação

| formato | resultado | uso |
|---|---|---|
| `{x:.2f}` | `3.14` | 2 casas decimais |
| `{x:,.2f}` | `1,234.57` | separador de milhar (padrão EUA) |
| `{x:.1%}` | `12.5%` | porcentagem (multiplica por 100) |
| `{x:>10}` | alinha à direita em 10 colunas | tabelas no terminal |
| `{x:<10}` / `{x:^10}` | esquerda / centro | |
| `{n:05d}` | `00042` | zeros à esquerda |

## Formatar em reais (R$ 1.234,56)

O `:,.2f` usa o padrão americano. O jeito mais simples e confiável é trocar os separadores:

```python
def brl(valor: float) -> str:
    s = f"{valor:,.2f}"                       # '1,234.56'
    s = s.replace(",", "X").replace(".", ",").replace("X", ".")
    return f"R$ {s}"

brl(1234.5)   # 'R$ 1.234,50'
```

> [!dica] E o módulo locale?
> `locale.setlocale(locale.LC_ALL, "pt_BR.UTF-8")` funciona no Linux, mas no Windows o nome do locale muda e às vezes nem existe. A função acima funciona em qualquer máquina.

## Ler número no formato brasileiro

```python
def para_float(txt: str) -> float:
    # "1.234,56" -> 1234.56
    return float(txt.strip().replace("R$", "").replace(".", "").replace(",", "."))
```

## Strings de várias linhas e raw strings

```python
sql = """
SELECT codigo, descricao
FROM produtos
WHERE ativo = 1
"""

caminho = r"C:\Users\breno\docs"   # r = raw, a barra invertida não vira escape
```
