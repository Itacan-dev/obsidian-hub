# Run this file with PowerShell from the standalone Itacan directory.
$ErrorActionPreference = 'Stop'
$source = (Resolve-Path .).Path
if (!(Test-Path -LiteralPath (Join-Path $source 'renderer/home/home.js'))) { throw 'Run from Itacan.' }
$evidence = Join-Path $PSScriptRoot 'evidence'
$review = Join-Path (Join-Path $env:LOCALAPPDATA 'Temp') ('itacan-4c-review-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $review | Out-Null
foreach ($version in 'current','pre','concurrent-build') {
    $dest = Join-Path $review $version
    New-Item -ItemType Directory -Path $dest | Out-Null
    foreach ($part in 'assets','contracts','examples','main','renderer','scripts','test','package.json','package-lock.json') {
        Copy-Item -LiteralPath (Join-Path $source $part) -Destination $dest -Recurse
    }
    if ($version -ne 'current') {
        Expand-Archive -LiteralPath (Join-Path $evidence ($version+'-sources.zip')) -DestinationPath $dest -Force
    }
    New-Item -ItemType Junction -Path (Join-Path $dest 'node_modules') -Target (Join-Path $source 'node_modules') | Out-Null
    Push-Location $dest
    try {
        node scripts/build.mjs
        if ($LASTEXITCODE) { throw ('Build failed in '+$dest) }
    } finally { Pop-Location }
}
Write-Output $review
