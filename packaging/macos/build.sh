#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/../.."
[[ "$(uname -s)" == Darwin && "$(uname -m)" == arm64 ]] || { echo 'Build requires an Apple Silicon Mac.' >&2; exit 1; }
version="$(node -p 'require("./package.json").version')"
app="$PWD/release-stage/macos/Obsicraft.app"
[[ ! -e "$app" ]] || { echo 'Build folder already exists; use a clean workspace.' >&2; exit 1; }
mkdir -p "$app/Contents/MacOS" "$app/Contents/Resources/runtime" release
cp -R dist "$app/Contents/Resources/dist"
cp scripts/serve.mjs "$app/Contents/Resources/server.mjs"
cp "$(command -v node)" "$app/Contents/Resources/runtime/node"
chmod 755 "$app/Contents/Resources/runtime/node"
nodeversion="$(node --version)"
curl -fsSL "https://raw.githubusercontent.com/nodejs/node/$nodeversion/LICENSE" -o "$app/Contents/Resources/runtime/NODE-LICENSE.txt"
cp LICENSE "$app/Contents/Resources/LICENSE"
git rev-parse HEAD > "$app/Contents/Resources/REVISION"
cat > "$app/Contents/Info.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>CFBundleIdentifier</key><string>io.github.sanamax.obsicraft</string>
<key>CFBundleName</key><string>Obsicraft</string>
<key>CFBundleDisplayName</key><string>Obsicraft</string>
<key>CFBundleExecutable</key><string>Obsicraft</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>CFBundleShortVersionString</key><string>$version</string>
<key>CFBundleVersion</key><string>$version</string>
<key>LSMinimumSystemVersion</key><string>13.5</string>
<key>NSHighResolutionCapable</key><true/>
<key>NSAppTransportSecurity</key><dict><key>NSAllowsLocalNetworking</key><true/></dict>
</dict></plist>
PLIST
# This release targets macOS 13.5+ on Apple Silicon.
swiftc -target arm64-apple-macos13.5 -O -framework AppKit packaging/macos/Launcher.swift -o "$app/Contents/MacOS/Obsicraft"
codesign --force --sign - --preserve-metadata=entitlements "$app/Contents/Resources/runtime/node"
codesign --force --sign - "$app"
codesign --verify --deep --strict "$app"
plutil -lint "$app/Contents/Info.plist"
file "$app/Contents/MacOS/Obsicraft" "$app/Contents/Resources/runtime/node"
mkdir -p release-stage/dmg
cp -R "$app" release-stage/dmg/Obsicraft.app
ln -s /Applications release-stage/dmg/Applications
cat > release-stage/dmg/README.txt <<'HELP'
Obsicraft - Apple Silicon (M1 and newer), macOS 13.5+
Drag Obsicraft.app to Applications, then open it.
The app starts the local server and opens http://localhost:4173.
Quit Obsicraft (Cmd+Q) to stop its server. Do not run two copies at once.
This build is ad-hoc signed, NOT Apple Developer ID signed or notarized.
macOS may block it. Only if you trust the download, use System Settings > Privacy & Security > Open Anyway.
Do not disable Gatekeeper globally. No sudo or Terminal commands are needed.
User data lives in the browser profile; keep the same browser, profile and address when updating.
HELP
hdiutil create -volname Obsicraft -srcfolder release-stage/dmg -ov -format UDZO "release/Obsicraft-$version-macos-arm64.dmg"
ditto -c -k --sequesterRsrc --keepParent "$app" "release/Obsicraft-$version-macos-arm64.zip"
