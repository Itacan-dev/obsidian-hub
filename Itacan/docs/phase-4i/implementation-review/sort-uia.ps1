param([int]$FixturePid)
$ErrorActionPreference='Stop'
[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false)
Add-Type -AssemblyName UIAutomationClient,UIAutomationTypes
$ui=[Windows.Automation.AutomationElement]
$window=$ui::RootElement.FindFirst([Windows.Automation.TreeScope]::Children,[Windows.Automation.PropertyCondition]::new($ui::ProcessIdProperty,$FixturePid))
if(!$window){throw 'Missing fixture window'}
$menu=$window.FindFirst([Windows.Automation.TreeScope]::Descendants,[Windows.Automation.PropertyCondition]::new($ui::NameProperty,'Files sort order'))
if(!$menu){throw 'Missing named sort menu'}
$rows=$menu.FindAll([Windows.Automation.TreeScope]::Descendants,[Windows.Automation.Automation]::ControlViewCondition)
@($rows | Where-Object {$_.Current.Name -match ' · '} | ForEach-Object {
    $selected=$null
    $pattern=$null
    if($_.TryGetCurrentPattern([Windows.Automation.SelectionItemPattern]::Pattern,[ref]$pattern)){$selected=$pattern.Current.IsSelected}
    if($_.TryGetCurrentPattern([Windows.Automation.TogglePattern]::Pattern,[ref]$pattern)){$selected=$pattern.Current.ToggleState.ToString()}
    [pscustomobject]@{name=$_.Current.Name;role=$_.Current.ControlType.ProgrammaticName;selected=$selected;focused=$_.Current.HasKeyboardFocus;enabled=$_.Current.IsEnabled}
}) | ConvertTo-Json -Compress
