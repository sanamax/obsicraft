#ifndef AppVersion
  #define AppVersion "1.0.0"
#endif
[Setup]
AppId={{29E8CDE0-1774-4EB4-A92D-A4F70C52C8B1}
AppName=Obsicraft
AppVersion={#AppVersion}
AppPublisher=Obsicraft
AppPublisherURL=https://github.com/sanamax/obsicraft
DefaultDirName={localappdata}\Programs\Obsicraft
DefaultGroupName=Obsicraft
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
MinVersion=10.0
OutputDir=..\..\release
OutputBaseFilename=Obsicraft-Setup-{#AppVersion}-windows-x64
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
UninstallDisplayName=Obsicraft
CloseApplications=yes
RestartApplications=no
LicenseFile=..\..\LICENSE
DisableProgramGroupPage=yes
SetupLogging=yes

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"
Name: "russian"; MessagesFile: "compiler:Languages\Russian.isl"

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"

[Files]
Source: "..\..\dist\*"; DestDir: "{app}\dist"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "..\..\scripts\serve.mjs"; DestDir: "{app}"; DestName: "server.mjs"; Flags: ignoreversion
Source: "..\..\scripts\start-windows-exe.cmd"; DestDir: "{app}"; DestName: "Obsicraft.cmd"; Flags: ignoreversion
Source: "..\..\release-stage\node.exe"; DestDir: "{app}\runtime"; Flags: ignoreversion
Source: "..\..\release-stage\NODE-LICENSE.txt"; DestDir: "{app}\runtime"; Flags: ignoreversion
Source: "..\..\release-stage\REVISION"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\..\LICENSE"; DestDir: "{app}"; Flags: ignoreversion

[Icons]
Name: "{userprograms}\Obsicraft"; Filename: "{app}\Obsicraft.cmd"; WorkingDir: "{app}"
Name: "{userprograms}\Uninstall Obsicraft"; Filename: "{uninstallexe}"; WorkingDir: "{tmp}"
Name: "{userdesktop}\Obsicraft"; Filename: "{app}\Obsicraft.cmd"; WorkingDir: "{app}"; Tasks: desktopicon

[Code]
function InitializeSetup(): Boolean;
var
  LegacyDir: String;
begin
  Result := True;
  LegacyDir := ExpandConstant('{localappdata}\Programs\Obsicraft');
  if FileExists(LegacyDir + '\installation.json') then
  begin
    MsgBox('A PowerShell installation already exists. Back up your data, close Obsicraft and run its Uninstall.cmd before installing the EXE version. Your browser data and external vault must be kept.', mbError, MB_OK);
    Result := False;
  end;
end;

function PrepareToInstall(var NeedsRestart: Boolean): String;
begin
  Result := '';
  if FileExists(ExpandConstant('{app}\installation.json')) then
    Result := 'Remove the previous PowerShell installation using Uninstall.cmd first. Do not mix installer types.';
end;
