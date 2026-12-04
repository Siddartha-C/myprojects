@echo off
setlocal
start "RIDDLEOTP API" cmd /k "cd /d %~dp0server && if not exist .env copy .env.example .env && npm install && npm run dev"
timeout /t 3 /nobreak >nul
start "RIDDLEOTP WEB" cmd /k "cd /d %~dp0client && npm install && npm run dev"
echo RIDDLEOTP AI is starting. Open http://localhost:5173 after dependencies install.
