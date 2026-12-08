#requires -Version 5.1
<#
.SYNOPSIS
Installs Obsicraft on Windows for the current user, without WSL or elevation.
.EXAMPLE
.\install.ps1
.EXAMPLE
.\install.ps1 -Ref arena/b5c44da3-obsicraft -NoShortcuts
#>
[CmdletBinding()]
param(
    [string]$InstallDir = (Join-Path $env:LOCALAPPDATA 'Programs\Obsicraft'),
    [string]$Repository = 'https://github.com/sanamax/obsicraft.git',
    [string]$Ref = 'main',
    [switch]$NoShortcuts
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
$workDir = $null
$createdInstall = $false
$createdShortcuts = New-Object 'System.Collections.Generic.List[string]'
$success = $false

function Invoke-Checked {
    param([string]$Program, [string[]]$Arguments)
    & $Program @Arguments
    if ($LASTEXITCODE -ne 0) { throw "$Program exited with code $LASTEXITCODE." }
}

try {
    if ($env:OS -ne 'Windows_NT') { throw 'This installer requires Windows. Use install.sh on Linux/macOS.' }
    $node = Get-Command node.exe -ErrorAction SilentlyContinue
    $npm = Get-Command npm.cmd -ErrorAction SilentlyContinue
    $git = Get-Command git.exe -ErrorAction SilentlyContinue
    if (-not $node -or -not $npm -or -not $git) {
        throw @'
Install Node.js LTS (with npm) and Git, then open a NEW PowerShell window.
With Windows Package Manager (winget):
  winget install --id OpenJS.NodeJS.LTS -e
  winget install --id Git.Git -e
Or use the official Node.js and Git for Windows installers.
'@
    }
    Invoke-Checked -Program $node.Source -Arguments @('-e', 'const [a,b]=process.versions.node.split(String.fromCharCode(46)).map(Number); process.exit((a===20&&b>=19)||(a===22&&b>=12)||a>22?0:1)')
    if (-not [System.IO.Path]::IsPathRooted($InstallDir)) { throw 'InstallDir must be an absolute local path.' }
    $InstallDir = [System.IO.Path]::GetFullPath($InstallDir).TrimEnd('\')
    if ($InstallDir -eq [System.IO.Path]::GetPathRoot($InstallDir).TrimEnd('\')) { throw 'Cannot install in a drive root.' }
    if (Test-Path -LiteralPath $InstallDir) { throw "Already exists: $InstallDir. Nothing will be overwritten." }

    $shortcutPlans = @()
    if (-not $NoShortcuts) {
        $desktop = [Environment]::GetFolderPath('Desktop')
        $programs = [Environment]::GetFolderPath('Programs')
        if ($desktop) { $shortcutPlans += @{ Path = (Join-Path $desktop 'Obsicraft.lnk'); Uninstall = $false } }
        if ($programs) {
            $shortcutPlans += @{ Path = (Join-Path $programs 'Obsicraft.lnk'); Uninstall = $false }
            $shortcutPlans += @{ Path = (Join-Path $programs 'Uninstall Obsicraft.lnk'); Uninstall = $true }
        }
        foreach ($plan in $shortcutPlans) {
            if (Test-Path -LiteralPath $plan.Path) { throw "Shortcut already exists: $($plan.Path). Nothing will be overwritten." }
        }
    }

    $workDir = Join-Path ([System.IO.Path]::GetTempPath()) ('obsicraft-install-' + [guid]::NewGuid().ToString('N'))
    New-Item -ItemType Directory -Path $workDir | Out-Null
    $source = Join-Path $workDir 'source'
    Write-Host "Downloading Obsicraft ($Ref)..." -ForegroundColor Cyan
    Invoke-Checked -Program $git.Source -Arguments @('-c', 'core.hooksPath=NUL', 'clone', '--depth', '1', '--branch', $Ref, '--', $Repository, $source)
    foreach ($file in @('package-lock.json', 'scripts\serve.mjs', 'scripts\uninstall-windows.ps1')) {
        if (-not (Test-Path -LiteralPath (Join-Path $source $file))) { throw "Missing $file. Select a ref with Windows installer support." }
    }
    Push-Location -LiteralPath $source
    try {
        Write-Host 'Installing locked dependencies and building...' -ForegroundColor Cyan
        Invoke-Checked -Program $npm.Source -Arguments @('ci', '--no-audit', '--no-fund')
        Invoke-Checked -Program $npm.Source -Arguments @('run', 'build')
    } finally { Pop-Location }
    if (-not (Test-Path -LiteralPath (Join-Path $source 'dist\index.html'))) { throw 'Build output is missing.' }

    # New-Item without -Force refuses to overwrite an existing installation.
    $parent = Split-Path -Parent $InstallDir
    [System.IO.Directory]::CreateDirectory($parent) | Out-Null
    New-Item -ItemType Directory -Path $InstallDir | Out-Null
    $createdInstall = $true
    Copy-Item -LiteralPath (Join-Path $source 'dist') -Destination $InstallDir -Recurse
    Copy-Item -LiteralPath (Join-Path $source 'scripts\serve.mjs') -Destination (Join-Path $InstallDir 'server.mjs')
    Copy-Item -LiteralPath (Join-Path $source 'scripts\uninstall-windows.ps1') -Destination (Join-Path $InstallDir 'Uninstall.ps1')
    Copy-Item -LiteralPath (Join-Path $source 'LICENSE') -Destination $InstallDir
    $revision = (& $git.Source -C $source rev-parse HEAD)
    if ($LASTEXITCODE -ne 0) { throw 'Cannot read source revision.' }
    Set-Content -LiteralPath (Join-Path $InstallDir 'REVISION') -Value $revision -Encoding ASCII

    $launcher = @'
@echo off
setlocal DisableDelayedExpansion
where node.exe >nul 2>nul
if errorlevel 1 (
  echo Node.js is required. Install Node.js LTS and reopen your terminal.
  pause
  exit /b 1
)
node.exe "%~dp0server.mjs" %*
if errorlevel 1 (
  echo Obsicraft failed to start. Read the error above.
  pause
  exit /b 1
)
'@
    Set-Content -LiteralPath (Join-Path $InstallDir 'Obsicraft.cmd') -Value $launcher -Encoding ASCII
    $uninstallLauncher = @'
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
    Set-Content -LiteralPath (Join-Path $InstallDir 'Uninstall.cmd') -Value $uninstallLauncher -Encoding ASCII

    if (-not $NoShortcuts) {
        $shell = New-Object -ComObject WScript.Shell
        foreach ($plan in $shortcutPlans) {
            # Record before Save so a partially-created shortcut is also rolled back.
            [System.IO.Directory]::CreateDirectory((Split-Path -Parent $plan.Path)) | Out-Null
            $createdShortcuts.Add($plan.Path)
            $shortcut = $shell.CreateShortcut($plan.Path)
            $shortcut.WorkingDirectory = $InstallDir
            if ($plan.Uninstall) {
                $shortcut.TargetPath = Join-Path $InstallDir 'Uninstall.cmd'
                $shortcut.Arguments = ''
                $shortcut.WorkingDirectory = [System.IO.Path]::GetTempPath()
                $shortcut.Description = 'Uninstall Obsicraft (keeps browser data and Obsidian vault)'
            } else {
                $shortcut.TargetPath = Join-Path $InstallDir 'Obsicraft.cmd'
                $shortcut.Arguments = ''
                $shortcut.WindowStyle = 1
                $shortcut.Description = 'Obsicraft - open http://localhost:4173 after launch'
            }
            $shortcut.Save()
        }
    }
    $manifest = @{ App = 'Obsicraft'; InstallDir = $InstallDir; Revision = "$revision"; Shortcuts = @($createdShortcuts.ToArray()) }
    $manifest | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath (Join-Path $InstallDir 'installation.json') -Encoding UTF8
    $success = $true
    Write-Host "`nObsicraft installed: $InstallDir" -ForegroundColor Green
    Write-Host 'Launch the Obsicraft shortcut or run:'
    Write-Host ('  & "' + (Join-Path $InstallDir 'Obsicraft.cmd') + '"')
    Write-Host 'Open http://localhost:4173 in your browser. Stop with Ctrl+C.'
    Write-Host 'Change port: Obsicraft.cmd --port 4180. No background service was installed.'
    Write-Host 'Uninstall: run Uninstall.cmd. Your vault and browser data will remain.'
} catch {
    Write-Host ("Installation failed: " + $_.Exception.Message) -ForegroundColor Red
    throw
} finally {
    if (-not $success) {
        foreach ($shortcutPath in $createdShortcuts) { Remove-Item -LiteralPath $shortcutPath -Force -ErrorAction SilentlyContinue }
        if ($createdInstall) { Remove-Item -LiteralPath $InstallDir -Recurse -Force -ErrorAction SilentlyContinue }
    }
    if ($workDir -and (Test-Path -LiteralPath $workDir)) { Remove-Item -LiteralPath $workDir -Recurse -Force -ErrorAction SilentlyContinue }
}
