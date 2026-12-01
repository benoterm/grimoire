# Básico da linguagem

Python é dinâmico: a variável não tem tipo, o **valor** tem. Use `type(x)` para descobrir o tipo de um valor.

## Tipos principais

| tipo | exemplo | observação |
|---|---|---|
| `int` | `42`, `1_000_000` | inteiro sem limite de tamanho; `_` só ajuda a ler |
| `float` | `3.14`, `1e-3` | ponto flutuante, **não use para dinheiro** (veja [Decimal](#/python/decimal)) |
| `bool` | `True`, `False` | é subclasse de `int` (`True + True == 2`) |
| `str` | `"texto"`, `'texto'` | imutável |
| `NoneType` | `None` | "sem valor" |

```python
preco = 19.9
qtd = 3
nome = "Mouse sem fio"
ativo = True
desconto = None

print(type(preco))      # <class 'float'>
print(isinstance(qtd, int))  # True
```

## Operadores

```python
7 / 2    # 3.5   divisão normal (sempre float)
7 // 2   # 3     divisão inteira
7 % 2    # 1     resto
2 ** 10  # 1024  potência

x = 10
x += 5   # x = x + 5
```

Comparações podem ser encadeadas:

```python
idade = 25
18 <= idade < 60   # True
```

## Verdadeiro e falso (truthiness)

Em um `if`, estes valores contam como **falso**: `False`, `None`, `0`, `0.0`, `""`, `[]`, `{}`, `set()`.
Todo o resto é verdadeiro.

```python
itens = []
if not itens:
    print("lista vazia")
```

> [!cuidado] Teste `None` com `is`
> Use `if x is None:` e não `if x == None:`. E cuidado: `if not x` também é verdadeiro quando `x == 0`. Um preço zero viraria "sem preço".

## and, or e valor padrão

`or` devolve o primeiro valor verdadeiro, então dá para usar como "valor padrão":

```python
nome = entrada or "sem nome"
```

## Conversões

```python
int("42")        # 42
float("19.90")   # 19.9
str(10)          # "10"
int(3.99)        # 3  (corta, não arredonda)
bool("")         # False
float("19,90")   # ValueError! troque a vírgula antes
float("19,90".replace(",", "."))  # 19.9
```

## Atribuição múltipla

```python
a, b = 1, 2
a, b = b, a          # troca valores
primeiro, *resto = [10, 20, 30]   # primeiro=10, resto=[20, 30]
```

## Ver ajuda sem sair do terminal

```python
help(str.split)
dir(str)    # lista métodos
```
