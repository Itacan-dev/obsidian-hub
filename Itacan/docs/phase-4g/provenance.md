# Provenance and reproduction

## Sources and builds

The ordinary Windows development checkout and live GitHub `refs/heads/main` both resolved to `083a9f3b99cfa74d834dec3ad4e55f928cb1c9d5`. The ordinary working tree was clean. The local worktree `C:\Users\El_Baraka 2025\source\itacan-4g-investigation` was created at that commit on `investigation/phase-4g-inputs`. Hub and standalone are tracked in the same repository at this revision. The following tree IDs identify the pre-investigation inputs. [Machine-readable comparison](build-correspondence.json)

| Approved source | Git tree |
| --- | --- |
| Standalone `Itacan`, including existing documentation | `9605c09b6c3aad380be67b340db99e50074ce791` |
| Standalone `Itacan/renderer` | `bba6d4e208f13a75046a0ef234395c808c1664d2` |
| Standalone `Itacan/main` | `20508daa58f7c77d0735fcd53e0f26e746a5553f` |
| Prototype `.obsidian/plugins/hub-project-menu` | `506ca252262b053fc83236d5b3f7a43cbee2e2f5` |
| Prototype `System/Dashboards` | `f294bab83c5b647e2d0488e66f34d69b443da481` |

The ordinary launcher was `C:\Users\El_Baraka 2025\OneDrive\Obsidian Notes\Work\Itacan\Open Itacan.cmd`. It launched its own `node_modules\electron\dist\electron.exe`, Electron 45.4.1, from the ordinary Itacan source and served that checkout's `build\app\public`. The Phase 4F verifier exercised fresh sample onboarding, choosing a copied existing sample and reopening it in three distinct processes under an isolated profile. It checked the source path, executable, sample JSON, loaded JS/CSS/HTML and all 326 prebuilt versus launcher-built files. The IDs, exact file paths and served SHA-256 digests are recorded in the report. [Launcher report](launcher.json) · [Approved verifier](../phase-4f/implementation-review/verify-launcher.mjs)

Standalone measurements launched a separate release build at `C:\Users\El_Baraka 2025\source\itacan-4g-investigation\Itacan\build\app` using that worktree's pinned Electron executable. The collector checked `app.getAppPath()`, `itacan://app/index.html`, zoom and all three primary asset digests against the actual ordinary launcher. A separate tree comparison found identical names and identical bytes for 324 of 326 files. Only bundled `Hello.md` and `itacan-library.json` differed between checkouts; both matched after CRLF normalization. Main/renderer code and all served assets matched byte for byte. [Per-file exceptions](build-correspondence.json) · [Standalone runtime and seed](raw/standalone/light/observations.json)

The intended live reference was the ordinary Obsidian vault at `C:\Users\El_Baraka 2025\OneDrive\Obsidian Notes\Work`, with Hub and Dataview enabled. The installed archive was `obsidian-1.15.1.asar`. Production Hub 1.1.0 and Dataview 0.5.68 ran in the existing native fixture's Electron 39.8.3, with temporary vaults and profiles. The host gate verified the actual vault path, the entire shared Hub bundle as a byte-identical prefix (SHA-256 `efb29afe87a8dcad96fb245a44a0e5585f3e12e2dce15654790db9f89677a2bf`), its manifest/CSS, the Dataview bundle, and Home/Project view JS/CSS. Only test constructor exports followed the original bytes. Each report records the suffix, executable, PID, profile, vault and loaded versions. The investigation seeded and edited temporary fixture content. [Dashboard host](raw/native-light/host-native.json) · [Window host](raw/windows-dark/host-windows.json)

## Measurement conditions and limits

- Standalone used the existing synthetic Field station library, Projects/Canopy survey, Calibrate the light meter and Observations.md. The renderer clock was fixed at 2026-11-28 12:00 +01:00. Mounted observations cover both Classic schemes at 1,440 × 900, zoom 1, device scale 1, and targeted 380 × 650 states. Baseline was Comfortable/Standard/default accent. The checkbox crossed both densities, all text sizes and default/Blue in each theme. Settings select and title were observed at all six density/text combinations per theme. The preference trials exercised the production stylesheet through root preference attributes. The native Settings keyboard trial also changed a real selection.
- Dashboard Hub observations used the existing native workspace-explorer/Planner synthetic seed. Isolated window observations used the task-location fixture and installed Obsidian constructors, including a real wizard category transition and production milestone editor over a disposable project identity, with test-side access to those production windows. Viewport was 1,440 × 900, zoom 1, scale 1, host base font 16. A 380 × 650 Project probe exercised the same host renderer. Hub used Moonstone/Obsidian light/dark. The Classic density/text/accent matrix is specific to standalone. Hub locale was es-419 and standalone en-US.
- Standalone `observations.json` contains 44 sampled states per scheme. Hub has seven dashboard states and eighteen window states per scheme, including windows with zero inputs. Subtrees sometimes contain repeated task rows. DOM samples cap duplicate role/class/name/checked combinations at two. AX names and states come from CDP nodes matched to the actual DOM node. Observing an element with layout is distinct from its presence in the active accessibility subtree. Broad coverage and conditional/absent controls are documented in the crosswalk. [Coverage](coverage.md)
- Content boxes subtract resolved padding from integer client dimensions. Border boxes are fractional CSS pixels. A control's computed line-height can be `normal` in a native widget. `backing` and `outerBacking` use the nearest nontransparent computed surface. The contrast index uses opaque RGB pairs and excludes disabled controls, range/checkbox native pixels and external editing surfaces. Its threshold column gives the comparison criterion for a meaningful indicator, not an automatic verdict for every decorative edge. Colour contrast uses WCAG relative luminance. Separate pixel tables use real 1× crops for native checkbox artwork and native date/time/select indicators.
- Native shell entry calls for Quick Add, Oath and Log progress did not mount those dialogs in the dashboard fixture. The isolated production constructors supplied the window evidence instead. The Hub fixture emitted focus diagnostics during navigation and a database-service disposal diagnostic during shutdown after measurements passed. The findings identify source-only portions, untested OS popup pixels, unmeasured input states and the historical regressions. [Dashboard observations and unavailable routes](raw/native-dark/prototype.json) · [Window measurements](raw/windows-light/prototype-windows.json)

## Verification results

Production build, ordinary launcher smoke, both standalone preference runs, both Hub dashboard runs, both isolated Hub window runs and the Preset-save retry test passed. The domain/foundation suite passed 34/34 with the canonical Windows temporary directory. Two runs using the shortened temp path returned 33/34 when the interrupted-rename fixture timed out awaiting its writer. This matches the earlier recorded path-sensitive test behavior. The final run resolved TEMP and TMP to the same directory's long path and used the original assertions. [Earlier environment finding](../phase-4f/implementation-review/README.md)

## Reproduction on Windows

Use Node 24+, the pinned npm dependencies, local Electron, the existing Hub native fixture dependencies, the installed Obsidian archive, and Python with Pillow for derived image data. Set `$env:HUB_REFERENCE` to an ordinary reference checkout at the approved revision. The commands below assume PowerShell starts in the investigation worktree's `Itacan` directory. The launcher smoke uses the approved verifier verbatim apart from redirecting its report to this package.

```powershell
$env:HUB_REFERENCE = 'C:\Users\El_Baraka 2025\OneDrive\Obsidian Notes\Work'
$package = (Resolve-Path 'docs/phase-4g').Path
npm.cmd ci
npm.cmd run build

Push-Location (Join-Path $env:HUB_REFERENCE 'Itacan')
try {
    npm.cmd run build
    $verifier = Get-Content -Raw -Encoding utf8 'docs/phase-4f/implementation-review/verify-launcher.mjs'
    $reportPath = (Join-Path $package 'launcher.json').Replace('\','/')
    $verifier.Replace('docs/phase-4f/implementation-review/launcher.json',$reportPath) | node --input-type=module -
    if ($LASTEXITCODE -ne 0) { throw 'Launcher verification failed' }
} finally { Pop-Location }

python docs/phase-4g/build-correspondence.py
python docs/phase-4g/collect.py standalone
python docs/phase-4g/collect.py native --light
python docs/phase-4g/collect.py native
python docs/phase-4g/collect.py windows --light
python docs/phase-4g/collect.py windows
python docs/phase-4g/inventory.py
python docs/phase-4g/native-paint.py
python docs/phase-4g/visuals.py
node test/preset-save.desktop.mjs
$resolvedTemp = node -e "process.stdout.write(require('node:fs').realpathSync.native(require('node:os').tmpdir()))"
$env:TEMP = $resolvedTemp
$env:TMP = $resolvedTemp
npm.cmd test
```

All retained measurement code and evidence are in this directory. The collector composes the prior disposable fixture adapters in memory and loads the production application. Process IDs, temporary paths and asynchronous row counts can vary on a rerun. [Collector](collect.py) · [Observer](observe.js) · [Standalone actions](standalone-probe.mjs.txt) · [Hub task actions](task-host.cjs.txt)
