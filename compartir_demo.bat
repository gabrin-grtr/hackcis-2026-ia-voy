@echo off
REM Levanta Compa con DATOS DE DEMOSTRACION y abre un enlace publico de Cloudflare para compartirlo.
REM La API se inicia sin la ruta del Bloque 1 ni el entregable real: nunca se exponen datos de clientes.
REM Para trabajar con los datos reales en tu computadora usa iniciar_compa.bat (sin tunel).
cd /d "%~dp0"

where cloudflared >nul 2>nul
if errorlevel 1 (
  echo Falta cloudflared. Instalalo con este comando y vuelve a abrir este archivo:
  echo    winget install --id Cloudflare.cloudflared
  pause
  exit /b 1
)

REM Cierra lo que este usando los puertos de la API y la web.
C:\Windows\System32\WindowsPowerShell\v1.0\powershell.exe -NoProfile -Command "Get-NetTCPConnection -LocalPort 8010,5173 -State Listen -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }"

start "Compa API - DEMOSTRACION (8010)" /d "%~dp0" cmd /k "set BLOQUE1_SALIDA=sin-datos-reales&& set ENTREGABLE_RUTA=sin-datos-reales&& set COMPA_IA_CON_DATOS_REALES=no&& set COMPA_VOZ_CON_DATOS_REALES=no&& python -m uvicorn src.api.servidor:app --port 8010"
start "Compa web (5173)" /d "%~dp0web" cmd /k npm run dev

echo Esperando a que la web arranque...
timeout /t 8 /nobreak >nul

start "Enlace publico de Compa" cmd /k cloudflared tunnel --url http://localhost:5173
echo.
echo En la ventana "Enlace publico de Compa" aparece una direccion https://....trycloudflare.com
echo Esa es la que le pasas a tus amigos. Al cerrar esa ventana, el enlace deja de funcionar.
pause
