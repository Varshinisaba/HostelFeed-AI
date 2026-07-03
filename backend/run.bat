@echo off
echo Installing dependencies...
pip install flask flask-cors

echo.
echo Starting HostelFeed server...
python app.py
pause
