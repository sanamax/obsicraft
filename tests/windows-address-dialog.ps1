# Run in Windows PowerShell STA: verifies the same dialog code used in setup.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName UIAutomationClient
Add-Type -AssemblyName UIAutomationTypes
Add-Type -AssemblyName System.Windows.Forms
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
    $edits = $dialog.FindAll([System.Windows.Automation.TreeScope]::Descendants, (New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::ControlTypeProperty, [System.Windows.Automation.ControlType]::Edit)))
    $address = $null
    foreach ($edit in $edits) {
        $pattern = $edit.GetCurrentPattern([System.Windows.Automation.ValuePattern]::Pattern)
        if ($pattern.Current.Value -eq 'http://localhost:4173') { $address = $edit }
    }
    if (-not $address) {
        $children = $dialog.FindAll([System.Windows.Automation.TreeScope]::Descendants, [System.Windows.Automation.Condition]::TrueCondition)
        $details = @($children | ForEach-Object { $_.Current.ControlType.ProgrammaticName + ': ' + $_.Current.Name }) -join ' | '
        throw "Selectable address field missing. Controls: $details"
    }
    $copy = $dialog.FindFirst([System.Windows.Automation.TreeScope]::Descendants, (New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::NameProperty, 'Copy address')))
    if (-not $copy) { throw 'Copy address button missing' }
    [System.Windows.Forms.Clipboard]::SetText('old clipboard text')
    $copy.GetCurrentPattern([System.Windows.Automation.InvokePattern]::Pattern).Invoke()
    $copied = $false
    for ($i=0; $i -lt 30; $i++) {
        if ([System.Windows.Forms.Clipboard]::GetText() -eq 'http://localhost:4173') { $copied = $true; break }
        Start-Sleep -Milliseconds 100
    }
    if (-not $copied) { throw 'Copy button did not put the exact URL in the clipboard' }
    $ok = $dialog.FindFirst([System.Windows.Automation.TreeScope]::Descendants, (New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::NameProperty, 'OK')))
    $ok.GetCurrentPattern([System.Windows.Automation.InvokePattern]::Pattern).Invoke()
    Write-Host 'PASS: selectable URL field and Copy address button copy exactly http://localhost:4173'
} catch {
    Write-Output ("::error title=Address dialog test::" + ($_.Exception.Message -replace '[\r\n]+', ' '))
    throw
} finally {
    if (-not $process.HasExited) { Stop-Process -Id $process.Id -ErrorAction SilentlyContinue }
}
