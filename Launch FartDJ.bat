@echo off
title FartDJ Studio
cd /d "%~dp0"
echo Starting FartDJ Studio on http://localhost:3040/ ...
start "" http://localhost:3040/
node server.js
pause
