@echo off
start cmd /k "cd server && npm install && npm run dev"
timeout /t 3 >nul
start cmd /k "cd client && npm install && npm run dev"
