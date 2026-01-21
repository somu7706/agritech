@echo off
echo ===================================================
echo   AgriAssist Chatbot Launcher
echo ===================================================

echo [1/2] Installing Dependencies...
pip install -r chatbot_requirements.txt

echo.
echo [2/2] Starting Chatbot Backend...
echo.
echo Backend will be available at: http://localhost:8000
echo API Documentation: http://localhost:8000/docs
echo.

python chatbot_backend.py

pause
