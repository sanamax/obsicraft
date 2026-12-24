# Run in Windows PowerShell STA: verifies the same dialog code used in setup.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName UIAutomationClient
Add-Type -AssemblyName UIAutomationTypes
Add-Type -AssemblyName System.Windows.Forms
Add-Type @'
using System;
using System.Runtime.InteropServices;
public static class DialogButtons {
    [DllImport("user32.dll", CharSet = CharSet.Unicode)]
    public static extern IntPtr SendMessage(IntPtr hwnd, uint message, IntPtr wparam, IntPtr lparam);
}
'@
$process = Start-Process (Join-Path $PSScriptRoot '..\release-tests\AddressDialogTest.exe') -PassThru
try {
    $root = [System.Windows.Automation.AutomationElement]::RootElement
    $condition = New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::NameProperty, 'Obsicraft')
    $dialog = $null
    for ($i=0; $i -lt 100; $i++) {
        $dialog = $root.FindFirst([System.Windows.Automation.TreeScope]::Children, $condition)
        if ($dialog) { break }
        Start-Sleep -Milliseconds 100
    }
    if (-not $dialog) { throw 'Address dialog did not open' }
    # Delphi VCL controls are exposed as Pane on some Windows UIA providers.
    # Locate by their accessible text, not a provider-specific ControlType.
    $address = $dialog.FindFirst([System.Windows.Automation.TreeScope]::Descendants, (New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::NameProperty, 'http://localhost:4173')))
    if (-not $address) { throw 'Selectable address field missing' }
    if ($address.Current.NativeWindowHandle -eq 0) { throw 'Address control has no native edit handle' }
    $copy = $dialog.FindFirst([System.Windows.Automation.TreeScope]::Descendants, (New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::NameProperty, 'Copy address')))
    if (-not $copy) { throw 'Copy address button missing' }
    [System.Windows.Forms.Clipboard]::SetText('old clipboard text')
    # BM_CLICK invokes the real VCL button handler (which uses WM_COPY).
    [void][DialogButtons]::SendMessage([IntPtr]$copy.Current.NativeWindowHandle, 0x00F5, [IntPtr]::Zero, [IntPtr]::Zero)
    $copied = $false
    for ($i=0; $i -lt 30; $i++) {
        if ([System.Windows.Forms.Clipboard]::GetText() -eq 'http://localhost:4173') { $copied = $true; break }
        Start-Sleep -Milliseconds 100
    }
    if (-not $copied) { throw 'Copy button did not put the exact URL in the clipboard' }
    $ok = $dialog.FindFirst([System.Windows.Automation.TreeScope]::Descendants, (New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::NameProperty, 'OK')))
    [void][DialogButtons]::SendMessage([IntPtr]$ok.Current.NativeWindowHandle, 0x00F5, [IntPtr]::Zero, [IntPtr]::Zero)
    Write-Host 'PASS: selectable URL field and Copy address button copy exactly http://localhost:4173'
} catch {
    Write-Output ("::error title=Address dialog test::" + ($_.Exception.Message -replace '[\r\n]+', ' '))
    throw
} finally {
    if (-not $process.HasExited) { Stop-Process -Id $process.Id -ErrorAction SilentlyContinue }
}
