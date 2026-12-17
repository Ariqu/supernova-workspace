@echo off
setlocal
cd /d "%~dp0"
if not defined MONGO_URL set "MONGO_URL=mongodb://127.0.0.1:27017/orbit_local"
if not exist "node_modules\mongodb\package.json" (
 call npm.cmd ci --omit=dev --no-audit --no-fund
 if errorlevel 1 (
 echo Instalacja nie powiodla sie. Aby uruchomic wersje lokalna, wybierz START.cmd
 pause
 exit /b 1
 )
)
echo Wymagany uruchomiony serwer MongoDB. Tryb bez MongoDB: START.cmd
call START.cmd
