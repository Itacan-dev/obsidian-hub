param([ValidateSet("start","stop","down","space")]$Action,[int]$FixturePid)
$ErrorActionPreference='Stop'
if($Action -eq 'start'){
    if(Get-Process Narrator -ErrorAction SilentlyContinue){throw 'Narrator already in use'}
    Start-Process -FilePath "$env:WINDIR/System32/Narrator.exe" -WindowStyle Hidden
    Start-Sleep -Seconds 3
    (Get-Process Narrator | Select-Object -First 1).Id
    return
}
if($Action -eq 'stop'){
    $reader=Get-Process -Id $FixturePid -ErrorAction SilentlyContinue
    if($reader -and $reader.ProcessName -eq 'Narrator' -and $reader.SessionId -eq (Get-Process -Id $PID).SessionId){
        # Narrator is a protected UIAccess process. Use its Windows toggle to end our session.
        Add-Type -TypeDefinition 'using System; using System.Runtime.InteropServices; public class ReaderShortcut { [DllImport("user32.dll")] public static extern void keybd_event(byte k,byte s,uint f,UIntPtr e); }'
        foreach($k in @(91,17,13)){[ReaderShortcut]::keybd_event($k,0,0,[UIntPtr]::Zero)}
        foreach($k in @(13,17,91)){[ReaderShortcut]::keybd_event($k,0,2,[UIntPtr]::Zero)}
        for($i=0;$i -lt 20 -and (Get-Process -Id $FixturePid -ErrorAction SilentlyContinue);$i++){Start-Sleep -Milliseconds 500}
        if(Get-Process -Id $FixturePid -ErrorAction SilentlyContinue){throw 'Narrator did not exit'}
    }
    return
}
Add-Type -AssemblyName UIAutomationClient,UIAutomationTypes
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public static class MenuReaderWindow {
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr handle,out uint pid);
}
"@
[uint32]$owner=0
[void][MenuReaderWindow]::GetWindowThreadProcessId([MenuReaderWindow]::GetForegroundWindow(),[ref]$owner)
if($owner -ne $FixturePid){throw 'Foreground window belongs to a different process'}
$focused=[Windows.Automation.AutomationElement]::FocusedElement
$expected=if($Action -eq 'down'){'Name · Ascending'}else{'Name · Descending'}
if($focused.Current.ProcessId -ne $FixturePid -or $focused.Current.Name -ne $expected){throw 'Windows focus is outside the expected sort entry'}
[pscustomobject]@{name=$focused.Current.Name;role=$focused.Current.ControlType.ProgrammaticName} | ConvertTo-Json -Compress
$key=if($Action -eq 'down'){'{DOWN}'}else{' '}
(New-Object -ComObject WScript.Shell).SendKeys($key)
