@echo off
setlocal
cd /d "%~dp0"
title Yerel Kanban

where python >nul 2>nul
if %errorlevel%==0 (
  python server.py %*
  goto :end
)
where py >nul 2>nul
if %errorlevel%==0 (
  py -3 server.py %*
  goto :end
)
echo Python bulunamadi. https://www.python.org/downloads/ adresinden Python 3 kurun.
pause
exit /b 1

:end
if errorlevel 1 pause
