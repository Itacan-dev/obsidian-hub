# Source, build and evidence record

## Verified baseline

| Item | Observed identity |
| --- | --- |
| Shared checkout | `C:\Users\El_Baraka 2025\OneDrive\Obsidian Notes\Work`, clean on `main` when work began |
| Remote | `https://github.com/Itacan-dev/obsidian-hub.git`. Local HEAD, local main, tracking origin/main and live `git ls-remote origin refs/heads/main` agreed on `5e34df60b0356fd066e7d0d449264a041632ba23`. |
| Standalone source | `5e34df60b0356fd066e7d0d449264a041632ba23:Itacan` and `462b3921b891283d9bbc0e64226b3ae448887e62:Itacan` both resolve to `c6b5d26a3d8ca1076b591889ce297127f870a0fd`. Renderer tree `daaebc78007b2c5ad654adcd691b6205d99ce217`. |
| Prototype source | The same monorepo commit, `5e34df60b0356fd066e7d0d449264a041632ba23`. Hub Project Menu tree `506ca252262b053fc83236d5b3f7a43cbee2e2f5`, Dashboards tree `f294bab83c5b647e2d0488e66f34d69b443da481`. The shared vault enables hub-project-menu and Dataview. |
| Investigation | `investigation/phase-4f-clean` in `C:\Users\El_Baraka 2025\source\itacan-4f-investigation`, branched directly from the shared revision above. The commit containing this package can be obtained with `git log -1 --format=%H -- Itacan/docs/phase-4f/README.md` from the repository root. |
| Measured standalone | `C:\Users\El_Baraka 2025\source\itacan-4f-investigation\Itacan\build\app`, Itacan 0.4.0-internal.1, Electron 45.4.1. Playwright launched this absolute application path with a fresh profile for each scheme. The main process reported its executable, application path, PID, profile and zoom before capture. |
| Host | Installed Obsidian 1.15.1 ASAR, native fixture Electron 39.8.3, Hub Project Menu 1.1.0, Dataview 0.5.68. The host runner uses a hidden real BrowserWindow and an isolated vault. Its shell locale includes Spanish labels. |

**Normal Windows entry point.** The shared checkout’s `Itacan\Open Itacan.cmd` starts its local Electron executable with `.` and `--itacan-dev`. After acquiring the instance lock, `main/app.cjs` builds from its own app path and serves its `build/app/public` at `itacan://app/index.html`. The check ran that actual CMD with a new profile and a disposable copy of Field Library. It attached through the debug endpoint written inside that profile. The served HTML, JS and CSS matched both the launcher output and the independent investigation build. Add task resolved to Classic Dark, system UI, a 36 px minimum, 6 × 12 px padding, 8 px gap, 1 px frame, 6 px radius and the 16 px semantic add glyph with a 2-unit stroke. [Launcher manifest](launcher.json) · [Launcher check](launcher.mjs)

A complete build-directory comparison counted **326 files on each side**. All 292 public files, including lazy chunks, fonts and other assets, matched byte for byte. All runtime code matched. Two bundled example-data files use LF in the shared checkout and CRLF in the separate checkout. Normalizing line endings gives identical content for both. The measured production run seeded separate libraries from source. [Full-build identity](build-identity.json)

**Hub provenance before observation.** A clean build into a disposable directory matched the installed shared-vault `main.js` exactly, SHA-256 `efb29afe87a8dcad96fb245a44a0e5585f3e12e2dce15654790db9f89677a2bf`. Each running host had to report the vault created for its own process. The gate compared the rebuilt bundle prefix, plugin styles and manifest, Dataview runtime, and both Home and Project dashboard JS/CSS to the reference. The recorded suffix exposes the Obsidian API or existing window constructors to the fixture. The app supplies their DOM and CSS. [Dark dashboard](raw/host-native.json) · [Dark windows](raw/host-windows.json) · [Light dashboard](raw/light-host-native.json) · [Light windows](raw/light-host-windows.json)

## Active record and Phase 4E closure

A case-insensitive search of the tracked standalone baseline for Phase 4F and numbered BUTTON entries returned no matches. The registry, migration table, manual guide, architecture, development instructions, verification index and phase directories contained no prior 4F investigation, accepted decision, migration or completion entry. Existing unnumbered button observations and approved SPACE-03 belong to earlier phases. Cleanup required zero deletions. The only edits to earlier records update the 4E final-review status in the registry, migration table and implementation review.

Product reviewed and approved **all thirteen Phase 4E visual-review screenshots**. This closes **ICON-01 through ICON-06 and all nine associated product decisions**. The approved implementation fixes the four roles at 16/14/17/14 px for ordinary command, compact command, object and disclosure. The 24-unit drawings share a 2-unit stroke. The mappings, reversible size/stroke/mapping/drawing trials, centered tab close, task-property alignment, rail, period and file interactions, native/editor exceptions and deferred text-only operations remain documented with their production captures. This approval concerns the implemented Phase 4E treatment. [Thirteen reviewed captures and implemented decisions](../phase-4e/implementation-review/README.md#visual-review) · [Closed registry entries](../ui-conventions.md#approved-iconography)

## How to read the observations

- **Mounted production** covers the release renderer launched from this worktree and the running Hub dashboard, Project, Resource and document desk. The standalone driver uses the baseline library seeder, blob `2584db95240cb2ec09754f1811679377147a1c3e`. Each scheme gets a new Empty library and Field station with Canopy survey, Observations, Literature, tasks, Inbox entries, Plan and report. The synthetic standalone workday is 28 November 2026, Europe/Stockholm. The reference calendar uses host time. Calendar ranges, counts, filenames and filesystem timestamps can differ.
- **Isolated host windows** use Obsidian’s real Modal machinery and Hub’s existing task-editor, settings, confirmation, planner, wizard, capture, Oath and report constructors. The task-location fixture has its own synthetic data and mocked service context. These samples establish layout, styles and exposed names in that context. The dashboard host did not mount Quick Add, Oath setup or Log progress via its shell methods. Planner was also captured via the isolated constructor. The Oath fixture showed its Open Plans prerequisite. The host emitted focus-queue, initialization or disposal diagnostics during some runs. Named samples are included only after mounting their expected production selector. [Dark windows](raw/prototype-windows.json) · [Light windows](raw/light-prototype-windows.json)
- The native explorer seed is blob `86216b454f1c32214a179329c5e4a806b12f1846`. The separate window seed is `9cef503b7ae334a78da406c3c8b4ced0b6a8a419`. The earlier adapters substitute synthetic names and seed cover paths. Each host manifest records the concrete vault, profile, process, zoom and content hashes. The shared checkout supplied the verified plugin code and host dependencies. All measured library content was disposable.
- **Source only** covers inactive or absent routes explicitly identified in the findings, including PDF tools, native control indicators and some status-dependent operations. The source index is a literal construction search, including action descriptors. A hit does not demonstrate a mounted control, uniqueness or prevalence. The inventory includes button-like host elements to show their boundaries. Authored content can share a button tag.
- Primary comparisons use 1440 × 900 CSS px, zoom 1, DPR 1 and matching light/dark schemes. Standalone starts at Comfortable, Standard (15 px root) and Theme default, with separate 3 × 2 × 2 text/density/accent sweeps per scheme. The saved Settings route also applied Compact, Extra large and Blue. Most sweep cells directly set the production preference attributes. Hub uses the standard Obsidian theme, no custom CSS theme, 16 px fixture base setting, reduced-motion emulation in the dashboard fixture, and its own control metrics. The isolated Settings windows showed Default — Purple, Default text, Default density and Full motion selected in both schemes. Hub Light/Dark are reference appearances, distinct from the standalone Classic themes.
- A row’s `target` is the DOM interaction rectangle, in CSS px. `center_hit` reports a single center point in the current viewport. A scrolled-away item can have a rectangle and a false center hit. `icons` gives the SVG viewport separately. `before` in raw data describes a painted pseudo-element. `ax_name` comes from Chromium’s accessibility tree joined to the exact backend DOM node. `title`, DOM label and tooltip-position metadata are separate fields. A generic host wrapper can have no AX name. Matched repeated content is represented by the first row and an equivalents count.
- Raw standalone files contain `samples`, `keyboard`, `preferenceChecks` and `widthTrials`. Forced-state arrays give foreground, element background, effective backing, outline colour, width, offset and pseudo-element background. Real pointer-down and keyboard samples are separately named. Width trials temporarily assign the widest measured sibling width to the same mounted footer, then restore each inline value. These tests describe English labels on Windows Chromium. Screen-reader speech, touch usability, localization, other platforms and all native dialogs were outside this investigation.

## Reproduce

From the investigation worktree’s `Itacan` directory, use the locked Windows dependencies, Python with Pillow and the existing Hub native-test dependencies in the shared vault. The launcher test connects only to its own disposable profile. The collectors write full captures under `raw`; the two published sheets preserve original pixels.

```powershell
$env:HUB_REFERENCE = 'C:\Users\El_Baraka 2025\OneDrive\Obsidian Notes\Work'
npm.cmd ci
node -e "require('electron')"
npm.cmd run build
node docs/phase-4f/launcher.mjs (Join-Path $env:HUB_REFERENCE 'Itacan')
python docs/phase-4f/build-identity.py
python docs/phase-4f/collect.py standalone
python docs/phase-4f/collect.py native
python docs/phase-4f/collect.py windows
python docs/phase-4f/collect.py native --light
python docs/phase-4f/collect.py windows --light
python docs/phase-4f/inventory.py
python docs/phase-4f/compare.py
node test/preset-save.desktop.mjs
npm.cmd run test:design-lab
```

For a post-commit scope check, run this from the repository root. The first command lists the investigation and 4E closure documentation. The second exits successfully only if everything outside those paths is identical to the shared baseline.

```powershell
git diff --name-status 5e34df60b0356fd066e7d0d449264a041632ba23 HEAD
git diff --exit-code 5e34df60b0356fd066e7d0d449264a041632ba23 HEAD -- . ':(exclude)Itacan/docs/phase-4f/**' ':(exclude)Itacan/docs/design-system.md' ':(exclude)Itacan/docs/ui-conventions.md' ':(exclude)Itacan/docs/phase-4e/implementation-review/README.md'
```

All five collectors completed on the reference machine. The scoped Preset-save regression passed (one test). The existing laboratory passed 120 appearance combinations, keyboard interaction, validation, focus return and narrow-layout checks. [Preset result](raw/preset-regression.txt) · [Laboratory result](raw/lab-verification.txt)
