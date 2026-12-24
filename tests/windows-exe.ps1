$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
$exe = (Get-Item release/*.exe).FullName
$root = Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) ('Temp\Obsicraft EXE test ' + [guid]::NewGuid().ToString('N'))
$server = $null
try {
    $process = Start-Process -FilePath $exe -ArgumentList @('/VERYSILENT', '/SUPPRESSMSGBOXES', '/NORESTART', '/TASKS=desktopicon', ('/DIR="' + $root + '"')) -Wait -PassThru
    if ($process.ExitCode -ne 0) { throw "Installer failed: $($process.ExitCode)" }
    foreach ($file in @('runtime\node.exe', 'runtime\NODE-LICENSE.txt', 'server.mjs', 'dist\index.html', 'Obsicraft.cmd', 'unins000.exe', 'REVISION')) {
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
    $listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, 0)
    $listener.Start(); $port = $listener.LocalEndpoint.Port; $listener.Stop()
    $server = Start-Process -FilePath (Join-Path $root 'runtime\node.exe') -ArgumentList @(('"' + (Join-Path $root 'server.mjs') + '"'), '--port', "$port") -PassThru
    $ready = $false
    for ($i = 0; $i -lt 40; $i++) {
        try {
            $response = Invoke-WebRequest "http://127.0.0.1:$port" -TimeoutSec 1
            if ($response.StatusCode -eq 200 -and $response.Content -match 'Obsicraft') { $ready = $true; break }
        } catch { Start-Sleep -Milliseconds 150 }
    }
    if (-not $ready) { throw 'Installed server did not respond' }
    Stop-Process -Id $server.Id; $server.WaitForExit(); $server = $null
    # Reinstall in place exercises the upgrade path.
    $process = Start-Process -FilePath $exe -ArgumentList @('/VERYSILENT', '/SUPPRESSMSGBOXES', '/NORESTART', ('/DIR="' + $root + '"')) -Wait -PassThru
    if ($process.ExitCode -ne 0) { throw 'Reinstallation failed' }
    $process = Start-Process -FilePath (Join-Path $root 'unins000.exe') -WorkingDirectory $env:TEMP -ArgumentList @('/VERYSILENT', '/SUPPRESSMSGBOXES', '/NORESTART') -Wait -PassThru
    if ($process.ExitCode -ne 0) { throw 'Uninstall failed' }
    # Inno uninstaller finishes from a temporary process; allow cleanup.
    for ($i = 0; $i -lt 50 -and (Test-Path $root); $i++) { Start-Sleep -Milliseconds 200 }
    if (Test-Path $root) { throw 'Uninstall left application files' }
    Write-Host 'PASS: EXE install, bundled Node.js, shortcuts, HTTP, reinstall and removal'
} catch {
    $detail = ($_.Exception.Message + ' | ' + $_.ScriptStackTrace) -replace '[\r\n]+', ' '
    Write-Output "::error title=EXE installer test::$detail"
    throw
} finally {
    if ($server -and -not $server.HasExited) { Stop-Process -Id $server.Id -ErrorAction SilentlyContinue }
    if (Test-Path $root) { Remove-Item $root -Force -Recurse -ErrorAction SilentlyContinue }
}
