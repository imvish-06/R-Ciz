@echo off
echo Starting R-CIZ Web Application...
echo.

echo Installing Python dependencies...
cd backend
pip install -r requirements.txt

echo.
echo Starting Flask server...
echo The website will be available at: http://localhost:5001
echo.
echo Press Ctrl+C to stop the server
echo.

python app.py

pause
