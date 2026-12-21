@echo off
rem Kanban.exe'yi derler. Gerekli paketleri (pywebview, PyInstaller) kurar,
rem sonucu proje klasorune Kanban.exe olarak kopyalar.
setlocal
cd /d "%~dp0"

echo [1/3] Gerekli paketler kuruluyor...
python -m pip install --disable-pip-version-check -q pywebview pyinstaller
if errorlevel 1 goto :fail

echo [2/3] Kanban.exe derleniyor (1-2 dakika surebilir)...
python -m PyInstaller --noconfirm --clean --log-level WARN ^
  --onefile --windowed --name Kanban ^
  --icon "%~dp0assets\kanban.ico" ^
  --add-data "%~dp0web;web" ^
  --distpath "%~dp0build\dist" --workpath "%~dp0build\work" --specpath "%~dp0build" ^
  "%~dp0kanban_app.py"
if errorlevel 1 goto :fail

echo [3/3] Kopyalaniyor...
copy /y "%~dp0build\dist\Kanban.exe" "%~dp0Kanban.exe" >nul
if errorlevel 1 goto :fail
rem Ara dosyalar OneDrive'da yer kaplamasin diye silinir.
rmdir /s /q "%~dp0build"

echo.
echo Hazir: %~dp0Kanban.exe
goto :end

:fail
echo.
echo Derleme basarisiz oldu. Yukaridaki hata mesajina bakin.
pause
exit /b 1

:end
endlocal
