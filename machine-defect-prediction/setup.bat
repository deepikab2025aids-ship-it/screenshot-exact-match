@echo off
cd /d "%~dp0backend"
if not exist venv\Scripts\python.exe python -m venv venv || goto :fail
venv\Scripts\python.exe -m pip install --upgrade pip || goto :fail
venv\Scripts\python.exe -m pip install -r requirements.txt || goto :fail
venv\Scripts\python.exe train_model.py || goto :fail
cd /d "%~dp0frontend"
call npm ci || goto :fail
echo.
echo Setup complete. Now run start.bat
pause
exit /b 0
:fail
echo.
echo Setup failed. Read the error above. Python and Node.js must be installed and on PATH.
pause
exit /b 1
