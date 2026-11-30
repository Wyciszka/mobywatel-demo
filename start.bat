@echo off
rem Uruchamia prototyp mObywatel na http://127.0.0.1:8790/aplikacja
rem Klucze API (opcjonalne) wpisz do pliku .env (wzór: .env.example). Bez kluczy działa tryb skryptowy.
cd /d "%~dp0"
if exist .env (
  for /f "usebackq eol=# tokens=1,* delims==" %%a in (".env") do if not "%%b"=="" set "%%a=%%b"
)
set "PORT_APP=%1"
if "%PORT_APP%"=="" set "PORT_APP=8790"
start "" "http://127.0.0.1:%PORT_APP%/aplikacja"
python serwer\server.py %PORT_APP%
pause
