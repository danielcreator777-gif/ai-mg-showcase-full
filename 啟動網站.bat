@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo 正在啟動 GOODTV 節目動態設計展示…
start "" http://127.0.0.1:8765/intro.html
node tools\serve.mjs 8765
pause
