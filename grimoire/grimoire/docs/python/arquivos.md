# Arquivos, pathlib, CSV e JSON

## pathlib: caminhos sem sofrimento

```python
from pathlib import Path

pasta = Path("dados")
arq = pasta / "precos.csv"          # junta caminhos com /
arq.exists(), arq.is_file()
arq.name, arq.stem, arq.suffix      # 'precos.csv', 'precos', '.csv'
arq.parent                          # Path('dados')
pasta.mkdir(parents=True, exist_ok=True)

for p in pasta.glob("*.xlsx"):      # todos os Excel da pasta
    print(p)
for p in pasta.rglob("*.csv"):      # incluindo subpastas
    print(p)

Path.home()                         # C:\Users\breno
Path(__file__).parent               # pasta do script atual
```

> [!dica] Caminho relativo ao script
> `Path(__file__).parent / "config.json"` funciona não importa de qual pasta você rodou o `python`.

## Ler e escrever texto

```python
texto = arq.read_text(encoding="utf-8")
arq.write_text("conteúdo", encoding="utf-8")

with open(arq, encoding="utf-8") as f:    # fecha sozinho no fim do bloco
    for linha in f:
        print(linha.rstrip("\n"))

with open("saida.txt", "a", encoding="utf-8") as f:   # "a" = append
    f.write("nova linha\n")
```

| modo | significado |
|---|---|
| `"r"` | ler (padrão) |
| `"w"` | escrever (apaga o que tinha!) |
| `"a"` | adicionar no fim |
| `"x"` | criar, erro se já existir |
| `"rb"` / `"wb"` | binário |

## Encoding: o clássico do Windows

> [!cuidado] UnicodeDecodeError
> Arquivos salvos pelo Excel em português geralmente vêm em `latin-1` (cp1252). Se `utf-8` der erro, tente `encoding="latin-1"`. Para gerar CSV que o Excel abre com acento certo, use `encoding="utf-8-sig"`.

## CSV com o módulo padrão

```python
import csv

with open("precos.csv", encoding="utf-8-sig", newline="") as f:
    for linha in csv.DictReader(f, delimiter=";"):
        print(linha["sku"], linha["preco"])

with open("saida.csv", "w", encoding="utf-8-sig", newline="") as f:
    w = csv.DictWriter(f, fieldnames=["sku", "preco"], delimiter=";")
    w.writeheader()
    w.writerows(produtos)
```

Para qualquer coisa além disso, use [pandas](#/pandas/leitura).

## JSON

```python
import json

dados = json.loads(texto_json)              # str -> dict/list
texto = json.dumps(dados, ensure_ascii=False, indent=2)

config = json.loads(Path("config.json").read_text(encoding="utf-8"))
Path("saida.json").write_text(json.dumps(dados, ensure_ascii=False, indent=2), encoding="utf-8")
```

`ensure_ascii=False` mantém "ç" e "ã" legíveis no arquivo.
