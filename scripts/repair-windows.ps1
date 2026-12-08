#requires -Version 5.1
[CmdletBinding()]
param(
    [string]$InstallDir = (Join-Path $env:LOCALAPPDATA 'Programs\Obsicraft'),
    [string]$Ref = 'arena/b5c44da3-obsicraft'
)
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
$InstallDir = [System.IO.Path]::GetFullPath($InstallDir)
$manifestPath = Join-Path $InstallDir 'installation.json'
if (-not (Test-Path -LiteralPath $manifestPath)) { throw 'installation.json is missing. Not a recognized installation.' }
$manifest = Get-Content -LiteralPath $manifestPath -Raw | ConvertFrom-Json
if ($manifest.App -ne 'Obsicraft' -or [System.IO.Path]::GetFullPath($manifest.InstallDir) -ne $InstallDir) { throw 'Installation manifest does not match this folder.' }
$temp = Join-Path ([System.IO.Path]::GetTempPath()) ('obsicraft-repair-' + [guid]::NewGuid().ToString('N') + '.ps1')
try {
    $encodedRef = ($Ref.Split('/') | ForEach-Object { [uri]::EscapeDataString($_) }) -join '/'
    Invoke-WebRequest -UseBasicParsing -Uri "https://raw.githubusercontent.com/sanamax/obsicraft/$encodedRef/scripts/uninstall-windows.ps1" -OutFile $temp
    $tokens = $null; $errors = $null
    [void][System.Management.Automation.Language.Parser]::ParseFile($temp, [ref]$tokens, [ref]$errors)
    if ($errors.Count -gt 0) { throw 'Downloaded uninstaller is invalid.' }
    Copy-Item -LiteralPath $temp -Destination (Join-Path $InstallDir 'Uninstall.ps1') -Force
    $launcher = @'
@echo off
setlocal DisableDelayedExpansion
if defined OBSICRAFT_UNINSTALL goto run
set "OBSICRAFT_UNINSTALL=%~dp0Uninstall.ps1"
set "OBSICRAFT_WORKER=%TEMP%\obsicraft-uninstall-%RANDOM%-%RANDOM%.cmd"
copy /y "%~f0" "%OBSICRAFT_WORKER%" >nul
if errorlevel 1 exit /b 1
cd /d "%TEMP%"
rem No CALL: transfer execution to a copy outside the folder being deleted.
"%OBSICRAFT_WORKER%" %*
exit /b 1
:run
cd /d "%TEMP%"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%OBSICRAFT_UNINSTALL%" %*
if errorlevel 1 (
  echo Uninstall failed. Close Obsicraft and any terminals in its folder, then retry.
  pause
  exit /b 1
)
exit /b 0
'@
    Set-Content -LiteralPath (Join-Path $InstallDir 'Uninstall.cmd') -Value $launcher -Encoding ASCII
    $programs = [Environment]::GetFolderPath('Programs')
    if (-not $programs) { throw 'Cannot locate current user Start Menu.' }
    [System.IO.Directory]::CreateDirectory($programs) | Out-Null
    $path = Join-Path $programs 'Uninstall Obsicraft.lnk'
    $shell = New-Object -ComObject WScript.Shell
    if (Test-Path -LiteralPath $path) {
        $existing = $shell.CreateShortcut($path)
        if ($existing.TargetPath -ne (Join-Path $InstallDir 'Uninstall.cmd') -and -not $existing.Arguments.Contains($InstallDir)) { throw 'Existing uninstall shortcut belongs to another installation.' }
    }
    $link = $shell.CreateShortcut($path)
    $link.TargetPath = Join-Path $InstallDir 'Uninstall.cmd'
    $link.Arguments = ''
    $link.WorkingDirectory = [System.IO.Path]::GetTempPath()
    $link.Description = 'Uninstall Obsicraft (keeps browser data and Obsidian vault)'
    $link.Save()
    $manifest.Shortcuts = @(@($manifest.Shortcuts) + $path | Select-Object -Unique)
    $manifest | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath $manifestPath -Encoding UTF8
    Write-Host 'Uninstaller repaired. Start Menu: Uninstall Obsicraft. Your notes were not changed.' -ForegroundColor Green
} finally {
    if (Test-Path -LiteralPath $temp) { Remove-Item -LiteralPath $temp -Force }
}
