@echo off
REM Abre la API y la web de Compa en dos ventanas, cerrando antes las que esten usando sus puertos.
REM La API lee la ruta de los datos desde el archivo .env.
cd /d "%~dp0"
C:\Windows\System32\WindowsPowerShell\v1.0\powershell.exe -NoProfile -Command "Get-NetTCPConnection -LocalPort 8010,5173 -State Listen -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }"
start "Compa API (puerto 8010)" /d "%~dp0" cmd /k python -m uvicorn src.api.servidor:app --port 8010
start "Compa web" /d "%~dp0web" cmd /k npm run dev
echo Abre http://localhost:5173 en tu navegador en unos segundos.
