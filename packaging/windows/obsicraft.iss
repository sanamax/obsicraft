#ifndef AppVersion
  #define AppVersion "1.0.4"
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

[INI]
Filename: "{app}\Obsicraft.url"; Section: "InternetShortcut"; Key: "URL"; String: "http://localhost:4173"

[UninstallDelete]
Type: files; Name: "{app}\Obsicraft.url"

[Run]
Filename: "{cmd}"; Parameters: "/D /C """"{app}\Obsicraft.cmd"""""; WorkingDir: "{app}"; Flags: nowait runasoriginaluser; Check: ShouldStartServer

[Icons]
Name: "{userprograms}\Obsicraft"; Filename: "{app}\Obsicraft.cmd"; WorkingDir: "{app}"
Name: "{userprograms}\Uninstall Obsicraft"; Filename: "{uninstallexe}"; WorkingDir: "{tmp}"
Name: "{userdesktop}\Obsicraft"; Filename: "{app}\Obsicraft.cmd"; WorkingDir: "{app}"; Tasks: desktopicon; Comment: "{cm:ServerShortcut}"
Name: "{userdesktop}\{cm:BrowserShortcut}"; Filename: "{app}\Obsicraft.url"; WorkingDir: "{app}"; Tasks: desktopicon; Comment: "http://localhost:4173"
Name: "{userprograms}\{cm:BrowserShortcut}"; Filename: "{app}\Obsicraft.url"; WorkingDir: "{app}"

[CustomMessages]
english.ServerShortcut=Start the Obsicraft server. Keep its window open.
russian.ServerShortcut=Запустить сервер Obsicraft. Оставьте его окно открытым.
english.BrowserShortcut=Obsicraft - Browser
russian.BrowserShortcut=Obsicraft - Браузер
english.LegacyPrompt=A previous PowerShell installation was found. Close Obsicraft before continuing.%n%nSetup will MOVE the ENTIRE old application folder to a backup folder next to it and install the EXE version in its place. Browser data and external Obsidian vault are not changed. Keep the backup until you have checked your notes.%n%nContinue?
russian.LegacyPrompt=Найдена предыдущая PowerShell-версия. Закройте сервер Obsicraft перед продолжением.%n%nУстановщик ПЕРЕМЕСТИТ ВСЮ старую папку в резервную копию рядом с ней, затем установит EXE-версию на прежнее место. Данные браузера и внешняя папка Obsidian не изменяются. Сохраните копию до проверки заметок.%n%nПродолжить?
english.LegacyCancelled=Migration cancelled. The previous installation has not been changed.
russian.LegacyCancelled=Переход отменён. Прежняя установка не изменена.
english.LegacyInvalid=The selected folder contains installation.json but does not look like an Obsicraft installation. Choose a different folder. No files were moved.
russian.LegacyInvalid=В выбранной папке есть installation.json, но не найдены файлы Obsicraft. Выберите другую папку. Файлы не перемещались.
english.LegacyMoveFailed=Could not move the old folder to a backup. Close Obsicraft and all terminals using its folder, then retry. No new files were installed. Backup path:
russian.LegacyMoveFailed=Не удалось переместить старую папку в резервную копию. Закройте Obsicraft и терминалы в этой папке и повторите. Новые файлы не установлены. Путь копии:
english.LegacyBackup=The previous installation was backed up to:
russian.LegacyBackup=Предыдущая установка сохранена в:
english.LegacyKeepBackup=Keep this backup until you have checked your data. Open the SAME browser profile and http://localhost:4173. If installation failed, the backup is still available; do not delete it.
russian.LegacyKeepBackup=Не удаляйте копию до проверки данных. Откройте ПРЕЖНИЙ профиль браузера и http://localhost:4173. Если установка не завершилась, копия остаётся доступной.

english.BrowserAddress=Browser address (select and press Ctrl+C, or use the button):
russian.BrowserAddress=Адрес для браузера (выделите и нажмите Ctrl+C или кнопку):
english.CopyAddress=Copy address
russian.CopyAddress=Скопировать адрес
english.AddressCopied=Address copied
russian.AddressCopied=Адрес скопирован

[Code]
#include "address-dialog.iss"
var
  LegacyBackup: String;

function ShouldStartServer(): Boolean;
begin
  { Interactive installs start the server automatically. Unattended installs
    can opt in explicitly without forcing background processes on CI/users. }
  Result := (not WizardSilent) or (ExpandConstant('{param:STARTSERVER|0}') = '1');
end;

function PrepareToInstall(var NeedsRestart: Boolean): String;
var
  AppDir, BackupBase: String;
  Suffix: Integer;
begin
  Result := '';
  AppDir := ExpandConstant('{app}');
  if not FileExists(AppDir + '\installation.json') then
    Exit;
  if (not FileExists(AppDir + '\server.mjs')) or
     (not FileExists(AppDir + '\Obsicraft.cmd')) then
  begin
    Result := CustomMessage('LegacyInvalid');
    Exit;
  end;
  if not WizardSilent then
    if MsgBox(CustomMessage('LegacyPrompt'), mbConfirmation, MB_YESNO or MB_DEFBUTTON2) <> IDYES then
    begin
      Result := CustomMessage('LegacyCancelled');
      Exit;
    end;
  BackupBase := AppDir + '.backup-' + GetDateTimeString('yyyymmdd-hhnnss', '-', ':');
  LegacyBackup := BackupBase;
  Suffix := 0;
  while DirExists(LegacyBackup) or FileExists(LegacyBackup) do
  begin
    Suffix := Suffix + 1;
    LegacyBackup := BackupBase + '-' + IntToStr(Suffix);
  end;
  if not RenameFile(AppDir, LegacyBackup) then
  begin
    Result := CustomMessage('LegacyMoveFailed') + ' ' + LegacyBackup;
    LegacyBackup := '';
    Exit;
  end;
  Log('Legacy installation preserved at: ' + LegacyBackup);
end;

procedure DeinitializeSetup();
begin
  if LegacyBackup <> '' then
  begin
    Log('Retain legacy backup: ' + LegacyBackup);
    if not WizardSilent then
      ShowBackupAddressDialog(LegacyBackup);
  end;
end;
