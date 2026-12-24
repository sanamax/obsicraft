"""Runs on a real arm64 macOS runner, without system Node on the launch path."""
import json
import os
import pathlib
import platform
import signal
import socket
import subprocess
import tempfile
import time
import urllib.request

assert platform.system() == 'Darwin' and platform.machine() == 'arm64'
version = json.loads(pathlib.Path('package.json').read_text())['version']
archive = pathlib.Path(f'release/Obsicraft-{version}-macos-arm64.zip').resolve()
dmg = pathlib.Path(f'release/Obsicraft-{version}-macos-arm64.dmg').resolve()

def request():
    with urllib.request.urlopen('http://127.0.0.1:4173', timeout=1) as result:
        assert result.status == 200
        assert b'Obsicraft' in result.read()

with tempfile.TemporaryDirectory(prefix='Obsicraft Mac test ') as directory:
    root = pathlib.Path(directory)
    subprocess.run(['ditto', '-x', '-k', str(archive), str(root)], check=True)
    app = root / 'Obsicraft.app'
    subprocess.run(['codesign', '--verify', '--deep', '--strict', str(app)], check=True)
    node = app / 'Contents/Resources/runtime/node'
    assert subprocess.check_output([str(node), '-p', 'process.arch'], text=True).strip() == 'arm64'
    assert subprocess.check_output([str(node), '-p', 'process.platform'], text=True).strip() == 'darwin'
    subprocess.run([str(node), str(app / 'Contents/Resources/server.mjs'), '--help'], check=True)
    # Real Cocoa launcher starts its own bundled Node, then exposes readiness.
    ready = root / 'ready'
    env = dict(os.environ, PATH='/usr/bin:/bin', OBSICRAFT_SMOKE_TEST='1', OBSICRAFT_TEST_READY_FILE=str(ready))
    process = subprocess.Popen([str(app / 'Contents/MacOS/Obsicraft')], env=env)
    try:
        for _ in range(160):
            if ready.exists():
                break
            if process.poll() is not None:
                raise AssertionError(f'Launcher exited before readiness: {process.returncode}')
            time.sleep(.25)
        else:
            raise AssertionError('App did not start the server')
        request()
        process.send_signal(signal.SIGTERM)
        process.wait(timeout=20)
        time.sleep(.3)
        with socket.socket() as probe:
            assert probe.connect_ex(('127.0.0.1', 4173)) != 0, 'App quit must stop its server'
    finally:
        if process.poll() is None:
            process.terminate()
            process.wait(timeout=20)
    mount = root / 'Mounted DMG'
    subprocess.run(['hdiutil', 'attach', '-nobrowse', '-readonly', '-mountpoint', str(mount), str(dmg)], check=True)
    try:
        assert (mount / 'Obsicraft.app/Contents/MacOS/Obsicraft').is_file()
        assert (mount / 'Applications').is_symlink()
        subprocess.run(['codesign', '--verify', '--deep', '--strict', str(mount / 'Obsicraft.app')], check=True)
    finally:
        subprocess.run(['hdiutil', 'detach', str(mount)], check=True)
print('PASS: native arm64 app, bundled runtime, real app startup/HTTP/quit cleanup, ZIP integrity, signed bundle and mounted DMG')
