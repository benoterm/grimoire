# Datas no pandas

## Converter

```python
df["data"] = pd.to_datetime(df["data"], dayfirst=True)            # 01/12/2026
df["data"] = pd.to_datetime(df["data"], format="%d/%m/%Y")         # mais rápido e sem ambiguidade
df["data"] = pd.to_datetime(df["data"], errors="coerce")           # inválido vira NaT
```

> [!cuidado] dayfirst
> Sem `dayfirst=True` ou `format=`, `03/04/2026` pode virar 4 de março. Sempre informe o formato em dados brasileiros.

Data serial do Excel (o número `46000` em vez de data):

```python
df["data"] = pd.to_datetime(df["data_serial"], unit="D", origin="1899-12-30")
```

## Acessor .dt

```python
d = df["data"]
d.dt.year, d.dt.month, d.dt.day
d.dt.day_name()           # 'Monday'... (em inglês)
d.dt.weekday              # 0 = segunda
d.dt.to_period("M")       # 2026-12 (bom para agrupar por mês)
d.dt.date                 # tira a hora
d.dt.normalize()          # zera a hora mantendo datetime
d.dt.strftime("%d/%m/%Y") # vira texto formatado
```

## Filtrar por período

```python
df[df["data"] >= "2026-11-01"]
df[df["data"].between("2026-11-01", "2026-11-30")]
df[df["data"].dt.month == 11]
```

## Agrupar por mês, semana…

```python
df.groupby(df["data"].dt.to_period("M"))["vendas"].sum()

# resample: precisa da data no índice (ou use on=)
df.resample("ME", on="data")["vendas"].sum()     # por mês
df.resample("W", on="data")["vendas"].sum()      # por semana
df.resample("D", on="data")["vendas"].sum()      # por dia
```

| alias | período |
|---|---|
| `D` | dia |
| `W` | semana (termina no domingo) |
| `ME` | fim do mês (no pandas antigo era `M`) |
| `MS` | início do mês |
| `QE` | trimestre |
| `YE` | ano |

## Diferença entre datas

```python
df["dias_para_entrega"] = (df["entrega"] - df["pedido"]).dt.days
df["idade_estoque"] = (pd.Timestamp.today().normalize() - df["entrada"]).dt.days
```

## Somar períodos

```python
df["vencimento"] = df["data"] + pd.Timedelta(days=30)
df["mes_seguinte"] = df["data"] + pd.DateOffset(months=1)   # respeita fim de mês
```

## Intervalo de datas

```python
pd.date_range("2026-12-01", "2026-12-31", freq="D")
pd.date_range("2026-01-01", periods=12, freq="MS")
```
