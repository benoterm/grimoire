# Erros e logging

## try / except / else / finally

```python
try:
    preco = float(texto)
except ValueError:
    preco = None
    print(f"valor inválido: {texto!r}")
else:
    print("convertido")        # só roda se NÃO deu erro
finally:
    print("sempre roda")        # bom para fechar conexão
```

Capture **o erro específico**. `except Exception` só no nível mais alto do programa, e sempre registrando o erro.

```python
try:
    conn = pyodbc.connect(conn_str)
except pyodbc.Error as e:
    print("falha ao conectar:", e)
    raise                       # relança o mesmo erro depois de registrar
```

## Erros que mais aparecem

| erro | causa comum |
|---|---|
| `KeyError` | chave inexistente no dict ou coluna inexistente no DataFrame |
| `IndexError` | posição fora da lista |
| `ValueError` | conversão inválida (`int("abc")`) |
| `TypeError` | operação com tipo errado (`"a" + 1`) ou `None` onde esperava valor |
| `AttributeError` | `'NoneType' object has no attribute ...`: alguma função devolveu `None` |
| `ZeroDivisionError` | divisão por zero (custo zerado!) |
| `FileNotFoundError` | caminho errado; confira a pasta de onde você rodou |
| `ModuleNotFoundError` | pacote não instalado **no venv ativo** |

> [!dica] Lendo o traceback
> Leia **de baixo para cima**: a última linha diz o erro, a linha acima dela mostra onde ele aconteceu no *seu* arquivo.

## Lançar erros

```python
def margem(preco, custo):
    if preco <= 0:
        raise ValueError(f"preço precisa ser positivo, veio {preco}")
    return (preco - custo) / preco
```

## Exceção própria

```python
class PrecoInvalido(Exception):
    """Preço calculado fora da faixa permitida."""

raise PrecoInvalido("SKU A001 ficou abaixo do custo")
```

## logging no lugar de print

```python
import logging

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s %(message)s",
    handlers=[logging.FileHandler("precificacao.log", encoding="utf-8"), logging.StreamHandler()],
)
log = logging.getLogger(__name__)

log.info("iniciando cálculo de %d produtos", len(df))
log.warning("SKU %s sem custo", sku)
try:
    ...
except Exception:
    log.exception("falhou")   # registra o traceback completo
```

## assert para checagens de desenvolvimento

```python
assert df["preco"].notna().all(), "tem preço vazio"
```

> [!cuidado] assert pode ser desligado
> Rodando `python -O`, os `assert` são ignorados. Para validação de verdade, use `if ...: raise`.
