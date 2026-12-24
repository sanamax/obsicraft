@echo off
setlocal DisableDelayedExpansion
cd /d "%~dp0"
if not exist "%~dp0runtime\node.exe" (
  echo Bundled Node.js is missing. Reinstall Obsicraft using the EXE installer.
  pause
  exit /b 1
)
echo Open http://localhost:4173 after the server starts. Stop with Ctrl+C.
"%~dp0runtime\node.exe" "%~dp0server.mjs" %*
if errorlevel 1 (
  echo Obsicraft could not start. Read the error above; another instance may already use port 4173.
  pause
  exit /b 1
)
