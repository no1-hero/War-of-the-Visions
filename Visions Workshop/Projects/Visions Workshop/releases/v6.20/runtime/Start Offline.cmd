@echo off
setlocal
cd /d "%~dp0"
set "WORKSHOP_NODE=%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe"
if not exist "%WORKSHOP_NODE%" set "WORKSHOP_NODE=node"
"%WORKSHOP_NODE%" "%~dp0offline.mjs" %*
if errorlevel 1 pause
