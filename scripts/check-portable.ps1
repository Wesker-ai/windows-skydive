# Exercise the actual ZIP on a fresh hosted Windows desktop. No global
# keystrokes, clipboard changes or clicks at hard-coded coordinates.
using namespace System.Windows.Automation

$ErrorActionPreference = 'Stop'
if ($env:GITHUB_ACTIONS -ne 'true' -or $env:SKYDESK_RUNNER -ne 'github-hosted') {
    throw 'Run this test on a disposable GitHub-hosted Windows runner.'
}
Add-Type -AssemblyName UIAutomationClient
Add-Type -AssemblyName UIAutomationTypes
Add-Type -AssemblyName System.IO.Compression.FileSystem

function Get-SkyDeskControl([string]$Name, [ControlType]$Kind) {
    $processFilter = [PropertyCondition]::new([AutomationElement]::ProcessIdProperty, $client.Id)
    $controlFilter = [AndCondition]::new(
        [PropertyCondition]::new([AutomationElement]::NameProperty, $Name),
        [PropertyCondition]::new([AutomationElement]::ControlTypeProperty, $Kind)
    )
    $deadline = [DateTime]::UtcNow.AddSeconds(25)
    do {
        if ($client.HasExited) { throw "SkyDesk exited before showing $Name" }
        $windows = [AutomationElement]::RootElement.FindAll([TreeScope]::Children, $processFilter)
        foreach ($window in $windows) {
            try {
                $control = $window.FindFirst([TreeScope]::Descendants, $controlFilter)
                if ($control -and $control.Current.IsEnabled) { return $control }
            } catch [ElementNotAvailableException] {
                # The onboarding window can be replaced during startup.
                continue
            }
        }
        Start-Sleep -Milliseconds 250
    } while ([DateTime]::UtcNow -lt $deadline)
    throw "SkyDesk did not expose the expected $Name control"
}

$packages = @(Get-ChildItem -Path "$PSScriptRoot/../dist/SkyDesk-*-win-x64.zip")
if ($packages.Count -ne 1) { throw 'Expected one portable package' }
$folder = Join-Path $env:RUNNER_TEMP ([Guid]::NewGuid().ToString())
[IO.Compression.ZipFile]::ExtractToDirectory($packages[0].FullName, $folder)
$exe = Join-Path $folder 'SkyDesk.exe'
if (!(Test-Path -LiteralPath $exe)) { throw 'SkyDesk.exe is missing' }
$before = @(Get-Process -Name notepad -ErrorAction SilentlyContinue | ForEach-Object Id)
$client = Start-Process -FilePath $exe -WorkingDirectory $folder -ArgumentList @(
    '--force-renderer-accessibility', '--lang=en-US', "--user-data-dir=`"$folder\test-profile`""
) -PassThru
$note = $null
try {
    $skip = Get-SkyDeskControl 'Skip for now' ([ControlType]::Button)
    $skip.GetCurrentPattern([InvokePattern]::Pattern).Invoke()
    Write-Host 'PASS - The extracted portable app opened its first-run UI.'
    $prompt = Get-SkyDeskControl 'Command' ([ControlType]::Edit)
    $value = $prompt.GetCurrentPattern([ValuePattern]::Pattern)
    $value.SetValue('打开记事本')
    $run = Get-SkyDeskControl 'Run command' ([ControlType]::Button)
    if ($value.Current.Value -cne '打开记事本') { throw 'Incorrect command text' }
    $run.GetCurrentPattern([InvokePattern]::Pattern).Invoke()
    for ($i = 0; $i -lt 60; $i++) {
        $note = Get-Process -Name notepad -ErrorAction SilentlyContinue |
            Where-Object { $_.Id -notin $before -and $_.MainWindowHandle -ne 0 } |
            Select-Object -First 1
        if ($note) { break }
        Start-Sleep -Milliseconds 200
    }
    if (!$note) { throw 'Expected a new Notepad window after the Chinese command' }
    Write-Host 'PASS - Chinese local command opened a real Notepad window without a model key.'
} finally {
    if ($note -and !$note.HasExited) { [void]$note.CloseMainWindow() }
    if (!$client.HasExited) { Stop-Process -Id $client.Id -Force }
}
