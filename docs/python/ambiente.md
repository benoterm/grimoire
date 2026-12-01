# venv, pip e projeto

## Ambiente virtual (venv)

Cada projeto com seus próprios pacotes, sem bagunçar o Python do sistema.

```powershell
# Windows (PowerShell), na pasta do projeto
python -m venv .venv
.venv\Scripts\Activate.ps1
```

```bash
# Linux / Mac
python3 -m venv .venv
source .venv/bin/activate
```

Quando está ativo, o terminal mostra `(.venv)` no começo da linha. Para sair: `deactivate`.

> [!dica] PowerShell bloqueou o Activate.ps1?
> Rode uma vez: `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`.

> [!dica] VS Code
> `Ctrl+Shift+P` → **Python: Select Interpreter** → escolha o `.venv`. Assim o terminal integrado e o "Run" já usam o ambiente certo.

## pip

```bash
pip install pandas openpyxl pyodbc
pip install "pandas>=2.2"
pip install -U pandas          # atualizar
pip uninstall pacote
pip list
pip show pandas                # versão e onde está instalado
```

## requirements.txt

```bash
pip freeze > requirements.txt      # salva as versões exatas
pip install -r requirements.txt    # reinstala em outra máquina
```

## Estrutura de projeto simples

```text
precificacao/
├── .venv/              (não vai para o Git)
├── .gitignore
├── requirements.txt
├── README.md
├── config.json
├── src/
│   ├── __init__.py
│   ├── banco.py        conexão e consultas
│   ├── regras.py       cálculo de preço
│   └── main.py
└── tests/
    └── test_regras.py
```

`.gitignore` mínimo:

```text
.venv/
__pycache__/
*.pyc
.env
*.log
```

## if __name__ == "__main__"

```python
def main():
    ...

if __name__ == "__main__":
    main()      # só roda quando o arquivo é executado direto, não quando é importado
```

## Segredos fora do código

Senha de banco **nunca** no código que vai para o GitHub. Use variável de ambiente:

```python
import os
senha = os.environ["DB_SENHA"]           # erro claro se não existir
servidor = os.getenv("DB_SERVIDOR", "localhost")
```

Com `python-dotenv` (`pip install python-dotenv`) você guarda tudo num arquivo `.env` (que está no `.gitignore`) e carrega com `load_dotenv()`.
