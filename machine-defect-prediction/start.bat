@echo off
if not exist "%~dp0backend\venv\Scripts\python.exe" (echo Run setup.bat first. & pause & exit /b 1)
if not exist "%~dp0frontend\node_modules" (echo Run setup.bat first. & pause & exit /b 1)
start "Backend" /d "%~dp0backend" cmd /k venv\Scripts\python.exe app.py
start "Frontend" /d "%~dp0frontend" cmd /k npm run dev -- --open
