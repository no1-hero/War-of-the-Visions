@echo off
setlocal
if not exist "%~dp0offline-console-4200.mjs" (
  echo Keep this launcher beside offline-console-4200.mjs and .sites-checkout.
  exit /b 1
)
set "NODE_EXE=%WORKSHOP_NODE%"
if defined NODE_EXE goto selected
node.exe -e "process.exit(Number(process.versions.node.split('.')[0])>=22?0:1)" >nul 2>&1
if not errorlevel 1 (
  set "NODE_EXE=node.exe"
  goto selected
)
set "NODE_EXE=%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe"
if not exist "%NODE_EXE%" (
  echo Install Node.js 22 or later or set WORKSHOP_NODE to its executable path.
  if "%~1"=="" pause
  exit /b 1
)
:selected
"%NODE_EXE%" "%~dp0offline-console-4200.mjs" --port 4200 --watch-source %*
set "WORKSHOP_EXIT=%ERRORLEVEL%"
if not "%WORKSHOP_EXIT%"=="0" if "%~1"=="" pause
exit /b %WORKSHOP_EXIT%
