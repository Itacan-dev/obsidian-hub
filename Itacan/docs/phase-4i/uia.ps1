param([int]$FixtureProcess)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName UIAutomationClient,UIAutomationTypes
$root=[Windows.Automation.AutomationElement]::RootElement
$window=$root.FindFirst([Windows.Automation.TreeScope]::Children,[Windows.Automation.PropertyCondition]::new([Windows.Automation.AutomationElement]::ProcessIdProperty,$FixtureProcess))
if(!$window){throw 'Fixture window unavailable'}
$rows=$window.FindAll([Windows.Automation.TreeScope]::Descendants,[Windows.Automation.PropertyCondition]::new([Windows.Automation.AutomationElement]::ControlTypeProperty,[Windows.Automation.ControlType]::MenuItem))
@($rows | ForEach-Object { [pscustomobject]@{name=$_.Current.Name;enabled=$_.Current.IsEnabled;focus=$_.Current.HasKeyboardFocus;role=$_.Current.ControlType.ProgrammaticName} }) | ConvertTo-Json -Compress
