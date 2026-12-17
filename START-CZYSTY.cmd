@echo off
setlocal
cd /d "%~dp0"
set "ORBIT_EMPTY=1"
set "ORBIT_FILE=orbit-firma.json"
set "MONGO_URL="
set "ORBIT_PORT=4175"
call START.cmd
