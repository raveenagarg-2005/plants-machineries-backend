@echo off
echo Starting Backend Server...
start cmd /k "cd /d C:\Users\lenovo\Documents\GitHub\Plants_Machineries_Backend && npm run dev"

timeout /t 5 > nul

echo Starting ngrok tunnel on port 8000...
start cmd /k "C:\Users\lenovo\Downloads\ngrok-v3-stable-windows-amd64\ngrok.exe http 8000"

timeout /t 5 > nul

echo Starting Admin Web Server...
start cmd /k "cd /d C:\Users\lenovo\Documents\GitHub\Plants_Machineries_Admin && npm run dev"



