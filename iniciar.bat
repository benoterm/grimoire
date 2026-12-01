@echo off
title grimoire
cd /d "%~dp0"
echo.
echo   ^>_ grimoire rodando em http://localhost:8000
echo   (feche esta janela para parar)
echo.
start "" "http://localhost:8000"
python -m http.server 8000
if errorlevel 1 (
  echo.
  echo   Nao consegui iniciar. O Python esta instalado e no PATH?
  pause
)
