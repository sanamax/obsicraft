{ Shared by the production installer and the Windows UI test harness. }
var
  BrowserAddressEdit: TNewEdit;
  BrowserCopyButton: TNewButton;

procedure CopyBrowserAddress(Sender: TObject);
begin
  BrowserAddressEdit.SelectAll;
  { WM_COPY copies only the selected URL, not the surrounding message. }
  SendMessage(BrowserAddressEdit.Handle, $0301, 0, 0);
  BrowserCopyButton.Caption := CustomMessage('AddressCopied');
end;

procedure AddressDialogShown(Sender: TObject);
begin
  TSetupForm(Sender).ActiveControl := BrowserAddressEdit;
  BrowserAddressEdit.SelectAll;
end;

procedure ShowBackupAddressDialog(const BackupPath: String);
var
  Dialog: TSetupForm;
  Header, Instructions, AddressLabel: TNewStaticText;
  BackupEdit: TNewEdit;
  CloseButton: TNewButton;
begin
  Dialog := CreateCustomForm(ScaleX(600), ScaleY(318), False, False);
  try
    Dialog.Caption := 'Obsicraft';
    Dialog.ClientWidth := ScaleX(600);
    Dialog.ClientHeight := ScaleY(318);
    Dialog.BorderStyle := bsDialog;
    Dialog.Position := poScreenCenter;

    Header := TNewStaticText.Create(Dialog);
    Header.Parent := Dialog;
    Header.SetBounds(ScaleX(20), ScaleY(16), ScaleX(560), ScaleY(24));
    Header.Caption := CustomMessage('LegacyBackup');

    BackupEdit := TNewEdit.Create(Dialog);
    BackupEdit.Parent := Dialog;
    BackupEdit.SetBounds(ScaleX(20), ScaleY(44), ScaleX(560), ScaleY(26));
    BackupEdit.ReadOnly := True;
    BackupEdit.Text := BackupPath;

    Instructions := TNewStaticText.Create(Dialog);
    Instructions.Parent := Dialog;
    Instructions.AutoSize := False;
    Instructions.WordWrap := True;
    Instructions.SetBounds(ScaleX(20), ScaleY(84), ScaleX(560), ScaleY(76));
    Instructions.Caption := CustomMessage('LegacyKeepBackup');

    AddressLabel := TNewStaticText.Create(Dialog);
    AddressLabel.Parent := Dialog;
    AddressLabel.SetBounds(ScaleX(20), ScaleY(164), ScaleX(560), ScaleY(20));
    AddressLabel.Caption := CustomMessage('BrowserAddress');

    BrowserAddressEdit := TNewEdit.Create(Dialog);
    BrowserAddressEdit.Parent := Dialog;
    BrowserAddressEdit.SetBounds(ScaleX(20), ScaleY(188), ScaleX(560), ScaleY(28));
    BrowserAddressEdit.ReadOnly := True;
    BrowserAddressEdit.Text := 'http://localhost:4173';
    BrowserAddressEdit.TabOrder := 0;

    BrowserCopyButton := TNewButton.Create(Dialog);
    BrowserCopyButton.Parent := Dialog;
    BrowserCopyButton.SetBounds(ScaleX(20), ScaleY(230), ScaleX(220), ScaleY(32));
    BrowserCopyButton.Caption := CustomMessage('CopyAddress');
    BrowserCopyButton.OnClick := @CopyBrowserAddress;
    BrowserCopyButton.TabOrder := 1;

    CloseButton := TNewButton.Create(Dialog);
    CloseButton.Parent := Dialog;
    CloseButton.SetBounds(ScaleX(460), ScaleY(270), ScaleX(120), ScaleY(32));
    CloseButton.Caption := 'OK';
    CloseButton.ModalResult := mrOk;
    CloseButton.Default := True;
    CloseButton.Cancel := True;
    CloseButton.TabOrder := 2;
    Dialog.OnShow := @AddressDialogShown;
    Dialog.ShowModal;
  finally
    Dialog.Free;
  end;
end;
