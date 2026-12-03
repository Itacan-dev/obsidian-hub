param([ValidateSet("start","stop","space","recap","read","inspect","activate","focused")]$Action,[int]$ExpectedProcess)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName UIAutomationClient,UIAutomationTypes
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
[StructLayout(LayoutKind.Sequential)] public struct ReviewPoint {public int X,Y;}
public static class InputReviewWindows {
 [DllImport("user32.dll")] public static extern IntPtr WindowFromPoint(ReviewPoint point);
 [DllImport("user32.dll")] public static extern bool SetCursorPos(int x,int y);
 [DllImport("user32.dll")] public static extern bool GetCursorPos(out ReviewPoint point);
 [DllImport("user32.dll")] public static extern void mouse_event(uint flags,int dx,int dy,uint data,UIntPtr extra);
 [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
 [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr handle);
 [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr handle,out uint process);
 [DllImport("user32.dll")] public static extern void keybd_event(byte key, byte scan, uint flags, UIntPtr extra);
}
"@
function Stroke([byte[]]$keys) {
    foreach ($k in $keys) { [InputReviewWindows]::keybd_event($k,0,([int]($k -eq 45)),[UIntPtr]::Zero) }
    [Array]::Reverse($keys)
    foreach ($k in $keys) { [InputReviewWindows]::keybd_event($k,0,(2+[int]($k -eq 45)),[UIntPtr]::Zero) }
}
if($Action -eq 'start'){
    if(Get-Process Narrator -ErrorAction SilentlyContinue){throw 'Narrator was already in use'}
    Start-Process -FilePath "$env:WINDIR/System32/Narrator.exe" -WindowStyle Hidden
    Start-Sleep -Seconds 3
    (Get-Process Narrator | Select-Object -First 1).Id
    return
}
if($Action -eq 'stop'){
    $reader=Get-Process -Id $ExpectedProcess -ErrorAction SilentlyContinue
    if($reader -and $reader.ProcessName -eq 'Narrator'){
        $root=[Windows.Automation.AutomationElement]::RootElement
        $windows=$root.FindAll([Windows.Automation.TreeScope]::Children,[Windows.Automation.Condition]::TrueCondition)
        foreach($w in $windows){
            if($w.Current.Name -notin @('Narrador','Narrator')){continue}
            foreach($item in $w.FindAll([Windows.Automation.TreeScope]::Descendants,[Windows.Automation.Condition]::TrueCondition)){
                if($item.Current.Name -in @('Salir de Narrador','Exit Narrator')){
                    $item.GetCurrentPattern([Windows.Automation.InvokePattern]::Pattern).Invoke()
                    if($reader.WaitForExit(5000)){return}
                }
            }
        }
        if(!$reader.HasExited){Stroke @(45,27); [void]$reader.WaitForExit(3000)}
        if(!$reader.HasExited){throw 'Narrator is still running'}
    }
    return
}
if($Action -eq 'inspect'){
    $root=[Windows.Automation.AutomationElement]::RootElement
    $trees=$root.FindAll([Windows.Automation.TreeScope]::Children,[Windows.Automation.Condition]::TrueCondition)
    $found=@()
    foreach($window in $trees){
        if($window.Current.ProcessId -ne $ExpectedProcess -and $window.Current.Name -notmatch '^(Speech recap|Resumen de voz|Resumen del discurso|Transcripci.n de voz)$'){continue}
        foreach($element in $window.FindAll([Windows.Automation.TreeScope]::Descendants,[Windows.Automation.Condition]::TrueCondition)){
            $name=$element.Current.Name
            if($name -and $name -match 'Task complete'){ $found+=($name -split "[\r\n]+" | Where-Object {$_ -match 'Task complete'} | ForEach-Object {$_.Substring(0,[Math]::Min(150,$_.Length))}) }
            $pattern=$null
            if($element.TryGetCurrentPattern([Windows.Automation.TextPattern]::Pattern,[ref]$pattern)){
                $lines=$pattern.DocumentRange.GetText(-1) -split "[\r\n]+"
                $found+=($lines | Where-Object {$_ -match 'Task complete'} | ForEach-Object {$_.Substring(0,[Math]::Min(150,$_.Length))})
            }
        }
    }
    ConvertTo-Json -Compress -InputObject @($found | Select-Object -Unique)
    return
}
if($Action -eq 'activate'){
    $app=New-Object -ComObject WScript.Shell
    [void]$app.AppActivate($ExpectedProcess)
    $p=Get-Process -Id $ExpectedProcess
    [void][InputReviewWindows]::SetForegroundWindow($p.MainWindowHandle)
    $procCondition=[Windows.Automation.PropertyCondition]::new([Windows.Automation.AutomationElement]::ProcessIdProperty,$ExpectedProcess)
    $root=[Windows.Automation.AutomationElement]::RootElement
    $w=$root.FindFirst([Windows.Automation.TreeScope]::Children,$procCondition)
    if($w){
        $title=$w.FindFirst([Windows.Automation.TreeScope]::Descendants,[Windows.Automation.PropertyCondition]::new([Windows.Automation.AutomationElement]::NameProperty,'Title'))
        if($title){
            $r=$title.Current.BoundingRectangle
            $point=[ReviewPoint]::new();$point.X=[int]($r.X+$r.Width/2);$point.Y=[int]($r.Y+$r.Height/2)
            [uint32]$owner=0
            [void][InputReviewWindows]::GetWindowThreadProcessId([InputReviewWindows]::WindowFromPoint($point),[ref]$owner)
            if($owner -eq $ExpectedProcess){
                $old=[ReviewPoint]::new();[void][InputReviewWindows]::GetCursorPos([ref]$old)
                try{
                    [void][InputReviewWindows]::SetCursorPos($point.X,$point.Y)
                    [InputReviewWindows]::mouse_event(2,0,0,0,[UIntPtr]::Zero);[InputReviewWindows]::mouse_event(4,0,0,0,[UIntPtr]::Zero)
                }finally{[void][InputReviewWindows]::SetCursorPos($old.X,$old.Y)}
            }
        }
        $cond=[Windows.Automation.PropertyCondition]::new([Windows.Automation.AutomationElement]::NameProperty,'Task complete')
        $c=$w.FindFirst([Windows.Automation.TreeScope]::Descendants,$cond)
        if($c){$c.SetFocus()}
    }
    Start-Sleep -Milliseconds 250
    return
}
[uint32]$foreground=0
[void][InputReviewWindows]::GetWindowThreadProcessId([InputReviewWindows]::GetForegroundWindow(),[ref]$foreground)
if($foreground -ne $ExpectedProcess){throw "Test process $ExpectedProcess does not own system focus (foreground $((Get-Process -Id $foreground -ErrorAction SilentlyContinue).ProcessName))"}
if($Action -eq 'focused'){
    $current=[Windows.Automation.AutomationElement]::FocusedElement
    if($current.Current.ProcessId -ne $ExpectedProcess -or $current.Current.Name -ne 'Task complete'){throw 'Windows focus is outside the test checkbox'}
    $toggle=$current.GetCurrentPattern([Windows.Automation.TogglePattern]::Pattern)
    [pscustomobject]@{name=$current.Current.Name;role=$current.Current.ControlType.ProgrammaticName;state=$toggle.Current.ToggleState.ToString()} | ConvertTo-Json -Compress
    return
}
if($Action -eq 'space'){Stroke @(32)}
if($Action -eq 'read'){Stroke @(45,9)}
if($Action -eq 'recap'){Stroke @(45,18,88)}
