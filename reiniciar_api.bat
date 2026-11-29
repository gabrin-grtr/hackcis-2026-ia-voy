@echo off
REM Cierra la API de Compa que este usando el puerto 8010 y la vuelve a iniciar en esta ventana.
cd /d "%~dp0"
C:\Windows\System32\WindowsPowerShell\v1.0\powershell.exe -NoProfile -Command "Get-NetTCPConnection -LocalPort 8010 -State Listen -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }"
C:\Windows\System32\timeout.exe /t 1 /nobreak >nul
python -m uvicorn src.api.servidor:app --port 8010
