$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
$exe = (Get-Item release/*.exe).FullName
$root = Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) ('Temp\Obsicraft EXE test ' + [guid]::NewGuid().ToString('N'))
$server = $null
$automaticServer = $null
try {
    # Regression: migrate an existing PowerShell installation in place.
    # Preserve every file, including an accidental vault inside the old folder.
    New-Item -ItemType Directory -Path (Join-Path $root 'vault') -Force | Out-Null
    Set-Content -LiteralPath (Join-Path $root 'server.mjs') -Value '// old server'
    Set-Content -LiteralPath (Join-Path $root 'Obsicraft.cmd') -Value '@echo legacy'
    Set-Content -LiteralPath (Join-Path $root 'installation.json') -Value (@{App='Obsicraft';InstallDir=$root;Shortcuts=@()} | ConvertTo-Json)
    Set-Content -LiteralPath (Join-Path $root 'vault\precious.md') -Value '# Keep my notes'
    $original = Get-FileHash (Join-Path $root 'vault\precious.md')
    # Exercise the same [Run] action as interactive setup, opted in for CI.
    # WaitForExit waits for Setup itself, not its deliberately long-lived server.
    $process = Start-Process -FilePath $exe -ArgumentList @('/VERYSILENT', '/SUPPRESSMSGBOXES', '/NORESTART', '/LANG=english', '/STARTSERVER=1', '/TASKS=desktopicon', ('/DIR="' + $root + '"')) -PassThru
    if (-not $process.WaitForExit(90000)) { throw 'Installer failed to finish while the server remained running' }
    $process.Refresh()
    if ($process.ExitCode -ne 0) { throw "Installer failed: $($process.ExitCode)" }
    $ready = $false
    for ($i=0; $i -lt 40; $i++) {
        $automaticServer = Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object { $_.ExecutablePath -eq (Join-Path $root 'runtime\node.exe') } | Select-Object -First 1
        if ($automaticServer) {
            try {
                $response = Invoke-WebRequest 'http://127.0.0.1:4173' -TimeoutSec 1
                if ($response.StatusCode -eq 200 -and $response.Content -match 'Obsicraft') { $ready=$true; break }
            } catch {}
        }
        Start-Sleep -Milliseconds 200
    }
    if (-not $ready) { throw 'Setup did not automatically start its bundled server on port 4173' }
    Stop-Process -Id $automaticServer.ProcessId -Force
    $automaticServer = $null
    $backups = @(Get-ChildItem -LiteralPath (Split-Path $root -Parent) -Directory | Where-Object { $_.FullName.StartsWith($root + '.backup-') })
    if ($backups.Count -ne 1) { throw 'Expected exactly one complete legacy backup' }
    $backup = $backups[0].FullName
    if ((Get-FileHash (Join-Path $backup 'vault\precious.md')).Hash -ne $original.Hash) { throw 'Legacy user file was changed' }
    if (-not (Test-Path (Join-Path $backup 'installation.json'))) { throw 'Legacy metadata missing in backup' }
    if (Test-Path (Join-Path $root 'installation.json')) { throw 'Legacy metadata must not coexist with EXE installation' }

    foreach ($file in @('runtime\node.exe', 'runtime\NODE-LICENSE.txt', 'server.mjs', 'dist\index.html', 'Obsicraft.cmd', 'Obsicraft.url', 'unins000.exe', 'REVISION')) {
        if (-not (Test-Path -LiteralPath (Join-Path $root $file))) { throw "Missing installed file: $file" }
    }
    & (Join-Path $root 'runtime\node.exe') (Join-Path $root 'server.mjs') --help
    if ($LASTEXITCODE -ne 0) { throw 'Bundled runtime failed' }
    $shell = New-Object -ComObject WScript.Shell
    foreach ($path in @((Join-Path ([Environment]::GetFolderPath('Desktop')) 'Obsicraft.lnk'), (Join-Path ([Environment]::GetFolderPath('Programs')) 'Obsicraft.lnk'))) {
        if (-not (Test-Path $path)) { throw 'Shortcut missing' }
        $shortcut = $shell.CreateShortcut($path)
        $launcher = Join-Path $root 'Obsicraft.cmd'
        # Inno wraps batch files in cmd.exe /C; both direct and wrapped links
        # must resolve to this installation's launcher.
        $direct = $shortcut.TargetPath -eq $launcher
        $wrapped = ([System.IO.Path]::GetFileName($shortcut.TargetPath) -eq 'cmd.exe') -and $shortcut.Arguments.Contains($launcher)
        if (-not ($direct -or $wrapped)) { throw "Wrong shortcut target: $($shortcut.TargetPath) args: $($shortcut.Arguments), expected: $launcher" }
    }
    $urlFile = Join-Path $root 'Obsicraft.url'
    if ((Get-Content -LiteralPath $urlFile -Raw) -notmatch 'URL=http://localhost:4173') { throw 'Browser URL file has wrong address' }
    foreach ($folder in @([Environment]::GetFolderPath('Desktop'), [Environment]::GetFolderPath('Programs'))) {
        $browserLink = Join-Path $folder 'Obsicraft - Browser.lnk'
        if (-not (Test-Path -LiteralPath $browserLink)) { throw 'Separate browser shortcut missing' }
        $link = $shell.CreateShortcut($browserLink)
        if ($link.TargetPath -ne $urlFile) { throw "Wrong browser shortcut target: $($link.TargetPath)" }
    }
    $listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, 0)
    $listener.Start(); $port = $listener.LocalEndpoint.Port; $listener.Stop()
    $serverLog = Join-Path $env:TEMP ('obsicraft-startup-' + [guid]::NewGuid().ToString('N') + '.log')
    $server = Start-Process -RedirectStandardOutput $serverLog -FilePath (Join-Path $root 'runtime\node.exe') -ArgumentList @(('"' + (Join-Path $root 'server.mjs') + '"'), '--port', "$port") -PassThru
    $ready = $false
    for ($i = 0; $i -lt 40; $i++) {
        try {
            $response = Invoke-WebRequest "http://127.0.0.1:$port" -TimeoutSec 1
            if ($response.StatusCode -eq 200 -and $response.Content -match 'Obsicraft') { $ready = $true; break }
        } catch { Start-Sleep -Milliseconds 150 }
    }
    if (-not $ready) { throw 'Installed server did not respond' }
    $startup = Get-Content -LiteralPath $serverLog -Raw -Encoding UTF8
    if ($startup -notmatch 'Ctrl\+C' -or $startup -notmatch 'Не закрывайте это окно' -or $startup -notmatch 'просто сверните') { throw 'Startup must show both Ctrl+C and the keep-window-open warning' }
    Stop-Process -Id $server.Id; $server.WaitForExit(); $server = $null
    # Reinstall in place exercises the upgrade path.
    $process = Start-Process -FilePath $exe -ArgumentList @('/VERYSILENT', '/SUPPRESSMSGBOXES', '/NORESTART', ('/DIR="' + $root + '"')) -Wait -PassThru
    if ($process.ExitCode -ne 0) { throw 'Reinstallation failed' }
    $process = Start-Process -FilePath (Join-Path $root 'unins000.exe') -WorkingDirectory $env:TEMP -ArgumentList @('/VERYSILENT', '/SUPPRESSMSGBOXES', '/NORESTART') -Wait -PassThru
    if ($process.ExitCode -ne 0) { throw 'Uninstall failed' }
    # Inno uninstaller finishes from a temporary process; allow cleanup.
    for ($i = 0; $i -lt 50 -and (Test-Path $root); $i++) { Start-Sleep -Milliseconds 200 }
    if (Test-Path $root) { throw 'Uninstall left application files' }
    if (-not (Test-Path (Join-Path $backup 'vault\precious.md'))) { throw 'EXE uninstall deleted the legacy backup' }
    if ((Get-FileHash (Join-Path $backup 'vault\precious.md')).Hash -ne $original.Hash) { throw 'Backup changed during reinstall/uninstall' }
    Write-Host 'PASS: automatic setup server launch on 4173, separate server/browser shortcuts, migration, backup integrity, HTTP, reinstall and uninstall'
} catch {
    $detail = ($_.Exception.Message + ' | ' + $_.ScriptStackTrace) -replace '[\r\n]+', ' '
    Write-Output "::error title=EXE installer test::$detail"
    throw
} finally {
    if ($automaticServer) { Stop-Process -Id $automaticServer.ProcessId -Force -ErrorAction SilentlyContinue }
    if ($server -and -not $server.HasExited) { Stop-Process -Id $server.Id -ErrorAction SilentlyContinue }
    if (Test-Path $root) { Remove-Item $root -Force -Recurse -ErrorAction SilentlyContinue }
    Get-ChildItem -LiteralPath (Split-Path $root -Parent) -Directory | Where-Object { $_.FullName.StartsWith($root + '.backup-') } | Remove-Item -Recurse -Force -ErrorAction SilentlyContinue
}
