param([ValidateSet("read","toggle")]$Action,[int]$ExpectedProcess)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName UIAutomationClient,UIAutomationTypes
$root=[Windows.Automation.AutomationElement]::RootElement
$owner=[Windows.Automation.PropertyCondition]::new([Windows.Automation.AutomationElement]::ProcessIdProperty,$ExpectedProcess)
$window=$root.FindFirst([Windows.Automation.TreeScope]::Children,$owner)
if(!$window){throw 'Missing fixture window'}
$condition=[Windows.Automation.PropertyCondition]::new([Windows.Automation.AutomationElement]::NameProperty,'Future (0)')
$control=$window.FindFirst([Windows.Automation.TreeScope]::Descendants,$condition)
if(!$control -or $control.Current.ProcessId -ne $ExpectedProcess){throw 'Missing fixture choice'}
$toggle=$control.GetCurrentPattern([Windows.Automation.TogglePattern]::Pattern)
if($Action -eq 'toggle'){$toggle.Toggle()}
[pscustomobject]@{name=$control.Current.Name;role=$control.Current.ControlType.ProgrammaticName;state=$toggle.Current.ToggleState.ToString()} | ConvertTo-Json -Compress
