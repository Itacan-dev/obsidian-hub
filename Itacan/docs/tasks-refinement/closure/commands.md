# Tasks closure · Verification commands

Run in Windows PowerShell from the ordinary Itacan directory at the closure revision. This regenerates only the closure receipts. The [launcher check](../../icon-refinement/launcher.mjs) and [renderer driver](../t3/review.mjs) normally write into historical evidence directories. Here the in-memory scripts redirect output, skip image capture and reuse the [completion checks](../t2/pending.mjs). No source files or historical screenshots are rewritten. The two renderer invocations are shown together.

```powershell
$env:TEMP = node -p "require('node:fs').realpathSync.native(require('node:os').tmpdir())"
$env:TMP = $env:TEMP
npm.cmd run build
if ($LASTEXITCODE) {throw 'Build failed'}
npm.cmd test
if ($LASTEXITCODE) {throw 'Tests failed'}
npm.cmd run test:design-lab
if ($LASTEXITCODE) {throw 'Laboratory failed'}

$launcher = Get-Content -Raw -Encoding utf8 docs/icon-refinement/launcher.mjs
$launcher.Replace("new URL('launcher.json',import.meta.url)", "'docs/tasks-refinement/closure/launcher.json'") | node --input-type=module -
if ($LASTEXITCODE) {throw 'Launcher failed'}
Get-Content docs/tasks-refinement/closure/launcher.json

Push-Location
try {
  Set-Location -LiteralPath docs/tasks-refinement/t3
  $OutputEncoding = [System.Text.UTF8Encoding]::new($false)
  $driver = Get-Content -Raw -Encoding utf8 review.mjs
  $driver = $driver.Replace('out=import.meta.dirname;', "out=path.resolve('docs/tasks-refinement/closure');")
  $driver = $driver.Substring(0,$driver.IndexOf('  async function shot(')) + "  async function shot(){await page.mouse.move(1,1);await stable();}" + $driver.Substring($driver.IndexOf('  const editor=page.locator'))
  $driver = $driver.Replace("import('./'+mode+'.mjs')","import((mode==='pending'?'../t2/':'./')+mode+'.mjs')")
  if (!$driver.Contains("out=path.resolve('docs/tasks-refinement/closure');")){ throw 'Receipt path not set' }
  foreach ($mode in 'hosts','plan','draft','pending','dates'){
    "process.chdir('../../..');" + $driver | node --input-type=module - $mode light
    if ($LASTEXITCODE) {throw "Failed $mode"}
  }
} finally {
  Pop-Location
}
```

The desktop helper resolves `build/app` relative to the process working directory. An initial run from the T3 evidence directory timed out before creating a window. The explicit working directory correction above keeps module imports relative to the driver while resolving the ordinary production build. All five checks then passed.

From Itacan, compare the non-documentation tree with the approved implementation and inspect the historical baseline separately.

```powershell
git diff --exit-code 41ecf24 HEAD -- .. ':(exclude,top)Itacan/docs/**' ':(exclude,top)Itacan/README.md'
git rev-parse HEAD:Itacan/renderer 41ecf24:Itacan/renderer
git log --reverse --oneline 48abb3f..bc764d4
```

Compare `served` in the five JSON results with the same keys in [launcher.json](launcher.json) and all 19 T3 build records. The separate [T2 capability probe](../t3/light-probe.json) predates the implementation.
