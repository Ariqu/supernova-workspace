@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
 echo Zainstaluj Node.js 22 lub 24 LTS z https://nodejs.org/ i ponow uruchomienie.
 pause
 exit /b 1
)
node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 20 ? 0 : 1)"
if errorlevel 1 (
 echo Zaktualizuj Node.js do wersji 22 lub 24 LTS.
 pause
 exit /b 1
)
echo Supernova - pozostaw to okno otwarte. Aby zatrzymac, nacisnij Ctrl+C.
node launch.mjs
if errorlevel 1 pause
