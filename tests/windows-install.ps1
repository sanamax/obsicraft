#requires -Version 5.1
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$project = Split-Path -Parent $PSScriptRoot
$temp = Join-Path ([System.IO.Path]::GetTempPath()) ('obsicraft-win-test-' + [guid]::NewGuid().ToString('N'))
$source = Join-Path $temp 'source'
$install = Join-Path $temp "User's space & knowledge\Obsicraft"
$installer = Join-Path $project 'install.ps1'
$server = $null
function Assert-True($Condition, $Message) { if (-not $Condition) { throw $Message } }
function Git-Checked([string[]]$Arguments) {
    & git.exe @Arguments
    if ($LASTEXITCODE -ne 0) { throw "git failed: $Arguments" }
}
try {
    New-Item -ItemType Directory -Path $source -Force | Out-Null
    foreach ($name in @('src', 'scripts', 'package.json', 'package-lock.json', 'index.html', 'vite.config.js', 'LICENSE')) {
        Copy-Item -LiteralPath (Join-Path $project $name) -Destination $source -Recurse
    }
    Git-Checked @('init', '--initial-branch=main', $source)
    Git-Checked @('-C', $source, 'add', '.')
    Git-Checked @('-C', $source, '-c', 'user.name=Installer Test', '-c', 'user.email=test@localhost', 'commit', '-m', 'Fixture')
    # Parse both scripts with Windows PowerShell 5.1 before execution.
    foreach ($script in @($installer, (Join-Path $project 'scripts\uninstall-windows.ps1'))) {
        $tokens = $null; $errors = $null
        [void][System.Management.Automation.Language.Parser]::ParseFile($script, [ref]$tokens, [ref]$errors)
        Assert-True ($errors.Count -eq 0) "Parse errors in $script : $errors"
    }
    # Regression: HTTP response bytes must be saved as a file, not parsed as
    # a string containing U+FEFF via ScriptBlock.Create (PowerShell 5.1).
    $downloadedInstaller = Join-Path $temp 'downloaded-install.ps1'
    [System.IO.File]::WriteAllBytes($downloadedInstaller, [System.IO.File]::ReadAllBytes($installer))
    $tokens = $null; $errors = $null
    [void][System.Management.Automation.Language.Parser]::ParseFile($downloadedInstaller, [ref]$tokens, [ref]$errors)
    Assert-True ($errors.Count -eq 0) 'Downloaded BOM-encoded installer must parse as a file'
    $installer = $downloadedInstaller
    $failed = $false
    try { & $installer -Repository $source -Ref 'missing-ref' -InstallDir $install -NoShortcuts } catch { $failed = $true }
    Assert-True $failed 'Missing ref should fail'
    Assert-True (-not (Test-Path -LiteralPath $install)) 'Failed install left files behind'
    & $installer -Repository $source -Ref main -InstallDir $install -NoShortcuts
    Assert-True (Test-Path -LiteralPath (Join-Path $install 'dist\index.html')) 'Build missing'
    Assert-True (-not (Test-Path -LiteralPath (Join-Path $install 'node_modules'))) 'Should not ship node_modules'
    $help = & node.exe (Join-Path $install 'server.mjs') --help
    Assert-True ($LASTEXITCODE -eq 0) 'Server help failed'
    Assert-True (($help -join "`n").Contains('4173')) 'Server help missing port'
    # Check the cmd launcher itself, including paths with spaces and ampersands.
    $help = & (Join-Path $install 'Obsicraft.cmd') --help
    Assert-True ($LASTEXITCODE -eq 0) 'CMD launcher failed'
    Set-Content -LiteralPath (Join-Path $install 'keep.txt') -Value 'keep'
    $failed = $false
    try { & $installer -Repository $source -Ref main -InstallDir $install -NoShortcuts } catch { $failed = $true }
    Assert-True $failed 'Existing installation should not be overwritten'
    Assert-True ((Get-Content -LiteralPath (Join-Path $install 'keep.txt')) -eq 'keep') 'Existing file changed'
    # Start the installed production server on a free localhost port.
    $listener = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Loopback, 0)
    $listener.Start(); $port = $listener.LocalEndpoint.Port; $listener.Stop()
    $serverPath = Join-Path $install 'server.mjs'
    $serverLog = Join-Path $temp 'server.stdout.log'
    $serverError = Join-Path $temp 'server.stderr.log'
    $server = Start-Process -RedirectStandardOutput $serverLog -RedirectStandardError $serverError -FilePath (Get-Command node.exe).Source -ArgumentList @(('"' + $serverPath + '"'), '--port', "$port") -PassThru -NoNewWindow
    $ready = $false
    for ($i = 0; $i -lt 30; $i++) {
        try {
            $response = Invoke-WebRequest -UseBasicParsing -Uri "http://127.0.0.1:$port" -TimeoutSec 1
            if ($response.StatusCode -eq 200) { $ready = $true; break }
        } catch { Start-Sleep -Milliseconds 100 }
    }
    if (-not $ready) { throw ('Installed server did not respond. stdout: ' + (Get-Content -LiteralPath $serverLog -Raw) + ' stderr: ' + (Get-Content -LiteralPath $serverError -Raw)) }
    Assert-True ($response.Content -match 'Obsicraft') 'Wrong page served'
    Stop-Process -Id $server.Id; $server.WaitForExit(); $server = $null
    # Exercise the actual CMD entry point with its working directory in the app.
    $uninstallCmd = Join-Path $install 'Uninstall.cmd'
    $uninstallLog = Join-Path $temp 'uninstall.log'
    $uninstallError = Join-Path $temp 'uninstall-error.log'
    $process = Start-Process -RedirectStandardOutput $uninstallLog -RedirectStandardError $uninstallError -FilePath $env:ComSpec -WorkingDirectory $install -ArgumentList @('/d', '/c', ('""' + $uninstallCmd + '" -Yes"')) -Wait -PassThru -NoNewWindow
    if ($process.ExitCode -ne 0) { throw ('Uninstall.cmd failed: ' + (Get-Content -LiteralPath $uninstallLog -Raw) + ' | ' + (Get-Content -LiteralPath $uninstallError -Raw)) }
    Assert-True (-not (Test-Path -LiteralPath $install)) 'Uninstall left application files'
    # A fresh install exercises shortcut creation and cleanup on the CI user profile.
    & $installer -Repository $source -Ref main -InstallDir $install
    $manifest = Get-Content -LiteralPath (Join-Path $install 'installation.json') -Raw | ConvertFrom-Json
    Assert-True ($manifest.Shortcuts.Count -gt 0) 'No shortcuts were created'
    $uninstallLink = Join-Path ([Environment]::GetFolderPath('Programs')) 'Uninstall Obsicraft.lnk'
    Assert-True (Test-Path -LiteralPath $uninstallLink) 'Start Menu uninstall shortcut missing'
    $shell = New-Object -ComObject WScript.Shell
    $link = $shell.CreateShortcut($uninstallLink)
    Assert-True ($link.TargetPath -eq (Join-Path $install 'Uninstall.cmd')) 'Wrong uninstall shortcut target'
    Assert-True ($link.WorkingDirectory -ne $install) 'Uninstaller must not start inside app folder'
    foreach ($path in $manifest.Shortcuts) { Assert-True (Test-Path -LiteralPath $path) 'Shortcut missing' }
    $shell = New-Object -ComObject WScript.Shell
    foreach ($path in $manifest.Shortcuts) {
        if ([System.IO.Path]::GetFileName($path) -eq 'Obsicraft.lnk') {
            $link = $shell.CreateShortcut($path)
            Assert-True ($link.TargetPath -eq (Join-Path $install 'Obsicraft.cmd')) 'Launch shortcut must target Obsicraft.cmd'
            Assert-True ($link.WorkingDirectory -eq $install) 'Shortcut working directory must be the application folder'
            Assert-True ([string]::IsNullOrEmpty($link.Arguments)) 'CMD launcher requires no shortcut arguments'
        }
    }
    & (Join-Path $install 'Uninstall.ps1') -Yes
    foreach ($path in $manifest.Shortcuts) { Assert-True (-not (Test-Path -LiteralPath $path)) 'Shortcut not removed' }
    Write-Host 'PASS: native Windows install, rollback, CMD launcher, non-overwrite, HTTP server, shortcuts and uninstall' -ForegroundColor Green
} catch {
    $detail = ($_.Exception.Message + ' | ' + $_.ScriptStackTrace) -replace '[\r\n]+', ' '
    Write-Output "::error title=Windows installation test::$detail"
    throw
} finally {
    if ($server -and -not $server.HasExited) { Stop-Process -Id $server.Id -ErrorAction SilentlyContinue }
    if (Test-Path -LiteralPath $temp) { Remove-Item -LiteralPath $temp -Recurse -Force }
}
