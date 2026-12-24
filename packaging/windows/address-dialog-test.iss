[Setup]
AppName=Obsicraft URL dialog test
AppVersion=1.0
DefaultDirName={tmp}\ObsicraftDialogTest
PrivilegesRequired=lowest
CreateAppDir=no
Uninstallable=no
OutputDir=..\..\release-tests
OutputBaseFilename=AddressDialogTest
[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"
[CustomMessages]
LegacyBackup=The previous installation was backed up to:
LegacyKeepBackup=Keep this backup until you have checked your data. Open the same browser profile.
BrowserAddress=Browser address (Ctrl+C):
CopyAddress=Copy address
AddressCopied=Address copied
[Code]
#include "address-dialog.iss"
function InitializeSetup(): Boolean;
begin
  ShowBackupAddressDialog('C:\Users\test\Obsicraft.backup-test');
  Result := False;
end;
