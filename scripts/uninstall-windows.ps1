#requires -Version 5.1
[CmdletBinding()]
param([switch]$Yes)
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$manifestPath = Join-Path $root 'installation.json'
if (-not (Test-Path -LiteralPath $manifestPath)) { throw 'Not an Obsicraft installation: installation.json is missing.' }
$manifest = Get-Content -LiteralPath $manifestPath -Raw | ConvertFrom-Json
if ($manifest.App -ne 'Obsicraft' -or [System.IO.Path]::GetFullPath($manifest.InstallDir) -ne [System.IO.Path]::GetFullPath($root)) {
    throw 'Installation path does not match the manifest. Refusing to delete files.'
}
if (-not $Yes) {
    Write-Host "Close Obsicraft first. This removes only the application: $root"
    Write-Host 'Browser data and Obsidian vault will NOT be deleted.'
    if ((Read-Host 'Type YES to uninstall') -cne 'YES') { Write-Host 'Cancelled.'; return }
}
# Both PowerShell's location and the native process CWD must leave the app folder.
Set-Location -LiteralPath ([System.IO.Path]::GetTempPath())
[Environment]::CurrentDirectory = [System.IO.Path]::GetTempPath()
$shell = New-Object -ComObject WScript.Shell
$knownShortcuts = @(
    (Join-Path ([Environment]::GetFolderPath('Desktop')) 'Obsicraft.lnk'),
    (Join-Path ([Environment]::GetFolderPath('Programs')) 'Obsicraft.lnk'),
    (Join-Path ([Environment]::GetFolderPath('Programs')) 'Uninstall Obsicraft.lnk')
)
foreach ($path in (@($manifest.Shortcuts) + $knownShortcuts | Select-Object -Unique)) {
    # Only remove known shortcuts in the current user's Desktop / Start Menu.
    $allowed = @(
        (Join-Path ([Environment]::GetFolderPath('Desktop')) 'Obsicraft.lnk'),
        (Join-Path ([Environment]::GetFolderPath('Programs')) 'Obsicraft.lnk'),
        (Join-Path ([Environment]::GetFolderPath('Programs')) 'Uninstall Obsicraft.lnk')
    )
    if ($path -in $allowed -and (Test-Path -LiteralPath $path)) {
        $shortcut = $shell.CreateShortcut($path)
        if ($shortcut.TargetPath -eq (Join-Path $root 'Obsicraft.cmd') -or $shortcut.TargetPath -eq (Join-Path $root 'Uninstall.cmd') -or $shortcut.Arguments.Contains($root)) { Remove-Item -LiteralPath $path -Force }
    }
}
try {
    Remove-Item -LiteralPath $root -Recurse -Force
} catch {
    throw "Could not completely remove $root. Close the Obsicraft server, Explorer windows and terminals using this folder, then retry. Details: $($_.Exception.Message)"
}
if (Test-Path -LiteralPath $root) { throw "Application folder still exists: $root" }
Write-Host 'Obsicraft uninstalled. Browser data and vault were kept.' -ForegroundColor Green
