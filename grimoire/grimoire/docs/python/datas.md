# Datas e horas

```python
from datetime import date, datetime, timedelta

hoje = date.today()
agora = datetime.now()
d = date(2026, 12, 1)
dt = datetime(2026, 12, 1, 14, 30)
```

## Formatar (data -> texto): strftime

```python
agora.strftime("%d/%m/%Y")         # '01/12/2026'
agora.strftime("%d/%m/%Y %H:%M")   # '01/12/2026 14:30'
agora.strftime("%Y-%m-%d")         # '2026-12-01'  (ISO, bom para nome de arquivo)
f"{agora:%d/%m/%Y}"                # direto na f-string
```

| código | significado | exemplo |
|---|---|---|
| `%d` | dia | `01` |
| `%m` | mês | `12` |
| `%Y` / `%y` | ano | `2026` / `26` |
| `%H` `%M` `%S` | hora, minuto, segundo | `14` `30` `05` |
| `%A` / `%B` | dia da semana / mês por extenso | depende do locale (em inglês por padrão) |

## Ler (texto -> data): strptime

```python
datetime.strptime("01/12/2026", "%d/%m/%Y")
date.fromisoformat("2026-12-01")
```

## Somar e subtrair

```python
hoje + timedelta(days=30)
agora - timedelta(hours=3)
(date(2026, 12, 31) - hoje).days     # dias até o fim do ano
```

Para "mais um mês" de verdade (fim de mês muda), use o pandas (`pd.DateOffset(months=1)`) ou `dateutil.relativedelta`.

## Fuso horário

```python
from zoneinfo import ZoneInfo

agora_sp = datetime.now(ZoneInfo("America/Sao_Paulo"))
agora_utc = datetime.now(ZoneInfo("UTC"))
agora_sp.astimezone(ZoneInfo("UTC"))
```

> [!cuidado] Windows
> No Windows, o `zoneinfo` precisa do pacote `tzdata`: `pip install tzdata`.

## Cronometrar código

```python
import time

ini = time.perf_counter()
processar()
print(f"levou {time.perf_counter() - ini:.2f}s")
```
