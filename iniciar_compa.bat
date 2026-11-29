@echo off
REM Abre la API y la web de Compa en dos ventanas.
REM La API lee la ruta de los datos desde el archivo .env.
cd /d "%~dp0"
start "Compa API (puerto 8010)" /d "%~dp0" cmd /k python -m uvicorn src.api.servidor:app --port 8010
start "Compa web" /d "%~dp0web" cmd /k npm run dev
echo Abre http://localhost:5173 en tu navegador en unos segundos.
