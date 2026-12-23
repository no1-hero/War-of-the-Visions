@echo off
setlocal
set "NODE=%WORKSHOP_NODE%"
if defined NODE goto runtime
node.exe -e "process.exit(Number(process.versions.node.split('.')[0])>=22?0:1)" >nul 2>&1
if not errorlevel 1 (
  set "NODE=node.exe"
  goto runtime
)
set "NODE=%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe"
:runtime
"%NODE%" -e "process.exit(Number(process.versions.node.split('.')[0])>=22?0:1)" >nul 2>&1
if errorlevel 1 (
  echo Install Node.js 22 or newer, or set WORKSHOP_NODE to your node.exe.
  pause
  exit /b 1
)
"%NODE%" "%~dp0offline-console-4200.mjs" --port 4200 %*
set "CODE=%ERRORLEVEL%"
if not "%CODE%"=="0" if "%~1"=="" pause
exit /b %CODE%