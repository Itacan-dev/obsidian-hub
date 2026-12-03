# Itacan standalone baseline verification

**28 November 2026 · Windows · 0.4.0-internal.1 · Phase 1**

The standalone dashboard grid and document rail reproduce the principal 0.3.1 measurements. Header alignment, dark-mode contrast, and task availability text have specific discrepancies worth carrying into design review. The shipped desktop verification command also has an intermittent search failure. Treat the screenshots as references to the observed build, including its defects.

The baseline contains **41 standalone screenshots and four current native Obsidian screenshots**. Both standalone themes cover every requested interface. The renderer reported zero uncaught page errors during the capture sequence. [Screenshot inventory](#screenshot-inventory) · [Measurements and screenshot metadata](screens/measurements.json) · [Test logs](logs/)

## Test results

The standalone suites ran against fresh temporary profiles and libraries. Each desktop script ran individually so a failure in one could not skip later suites. I also ran the package’s aggregate command. The renderer interaction tests live in these Electron scripts. The package declares no separate renderer unit-test command.

| Suite | First run | Follow-up and interpretation |
|---|---|---|
| [Build](logs/build.txt) | Passed | Rebuilt from current standalone source with installed dependencies. |
| [Domain and filesystem](logs/domain.txt) | 30/31 passed | The managed-rename writer-interruption test timed out waiting for its child’s signal at 10s. It [failed again alone](logs/domain-retry.txt) with the inherited short Windows TEMP path. The [full suite passed 31/31](logs/domain-canonical-temp.txt) using the long path to the same directory. The test compares the rename target to a literal path, while the library canonicalizes its root. This explains why the injection can miss. The short-path run gives no evidence of data loss. |
| [Main desktop workflows](logs/desktop.txt) | Failed at `test/desktop.mjs:468` | The current-folder search did not expose the expected Session.md option containing “Undo after remount” within 8s. [Unchanged retry passed](logs/desktop-retry.txt), including the later checks. Also passed in the aggregate run. |
| [Commitments desktop](logs/commitments.desktop.txt) | Passed | Covered shared image/PDF source, relinking, Roadmap, Regular Oath fulfilment, deliberate Break, and history. Passed again in the aggregate run. |
| [Navigation desktop](logs/navigation-desktop.txt) | Failed at `test/navigation-desktop.mjs:103` | The project search did not expose “Scope check shared source” as a result within 6s. The task was visible in the Tasks panel. [Individual retry passed](logs/navigation-retry.txt), including focus, settings, covers, and real-window resize. The same search failed again in the aggregate run. Cause remains unresolved. |
| [Recovery desktop](logs/recovery.desktop.txt) | Passed | Read-only recovery and offline search across 1,000 notes. |
| [Manuscript desktop](logs/manuscript.desktop.txt) | Passed | Two-pane editing, cross-pane undo, and independent scrolling on a 3,000-section document. |
| [Packaged test command](logs/desktop-aggregate.txt) | **Failed** | `npm run test:desktop` rebuilt, passed desktop and commitments, then stopped at the navigation search timeout. Recovery and manuscript results above are independent executions. |

All five desktop scripts passed at least once. There was **no all-green aggregate run**. Keep both search traces when evaluating later changes. A successful capture of the search field or a retry alone would hide this baseline condition.

## Geometry and responsive behavior

Values below are CSS pixels from Chromium layout after fonts and images settled. Standalone screenshots use content viewports, with the native window frame excluded. Breakpoint decisions use fractional **container width**. The actual Electron window-resize test separately confirmed a reduction from three columns to one. [Raw bounds and scroll probes](screens/measurements.json) · [Native-window resize result](logs/navigation-retry.txt)

| View and condition | Measured result |
|---|---|
| Home at 2560 × 1440 and 1920 × 1280 | 1700 × 275 cover. Calendar, Plan, and Tasks each about 558.7 × 320. Collections 1129.3 × 404 and Progress 558.7 × 404. Gaps 12. Empty and populated Home at 1920 × 1280 had identical panel bounds. |
| Home upper breakpoint at 800px height | Viewport widths 1069 and 1068 produced canvases 1000.563 and 999.625, with three and two columns respectively. |
| Home lower breakpoint at 800px height | Viewport widths 754, 753, and 752 produced canvases 701.313, 700.375, and 699.406, with two, two, and one columns. The middle case rounds to 700 through `clientWidth` but still renders two columns. Use fractional bounds for comparisons. |
| Project and Resource at 1920 × 1280 | Files 1129.3 × 736, Tasks 558.7 × 320, Progress 558.7 × 404. The Project result repeated at 2560 × 1440. |
| Project at 1040 × 740 and 960 × 740 | Two columns on 973px and 897px canvases. At 960, Files was 442.5 × 577, Tasks 442.5 × 245 and Progress 442.5 × 320. |
| Project at 740 × 530 | One 688px column, with Files 460px high, then Tasks 245px and Progress 320px. Outer scrolling reaches the lower sections. No measured dashboard viewport had document-level horizontal overflow. |
| Document desk at 1440 × 900 | Rail 564px wide. Files region about 540 × 504, Tasks about 540 × 216, tab strip 40px high, toolbar 38px high, reading heading 700px wide. These match the archived working proportions. |
| Dialogs at 1440 × 900 | Plan 680 × 554, picker 680 × 680, Quick Add 560 × 427, Inbox 980 × 700. Task creation 560 × 480 and editing 560 × 514 in this fixture. Settings 660 × 620. Populated Progress Report 720 × 508 and Statistics 980 × 765. |

**Scroll ownership.** The probe moved each candidate scroll region and restored its position while recording the outer view’s displacement. On populated Home, Calendar scrolled within a 247px body and Tasks within a 255px body. Neither moved the outer view. On Project, 988px of file rows scrolled inside 611px, and Tasks scrolled inside 235px. The desk tree and rail Tasks scrolled independently. The short report history in the capture did not overflow, so this run establishes its layout but cannot by itself prove long-history scrolling. Collections permits scrolling of the whole panel and had one pixel of vertical overflow even at the wide size.

**Header alignment.** The three upper Home headings began at the same y position, approximately 511. The two lower panel tops both began at 827.9, but the Projects heading began at 853.0 and Progress at 843.0. Their padding was 24px and 14px. In Project workspace, Files and Tasks both started at y=471, but their headings started at 480.2 and 496.2. The aligned panel edges and displaced text are visible in both themes. [Home](screens/light/home.png) · [Project](screens/light/project.png)

## Verified defects and qualifications

| Finding | Evidence and boundary |
|---|---|
| **Dark active Oath contrast** | The resting control renders white text over `color(srgb 0.717255 0.776275 0.752941)`, approximately **1.77:1**. Light renders white over `rgb(49,92,75)`. This verifies the earlier source calculation for Forest. Other accents were outside this capture. [Dark active control](screens/dark/oath-workspace.png) |
| **Task count has two meanings** | At the fixed noon clock, Home said “You have 16 tasks to do.” The open list showed 15 tasks and the remaining task appeared under “Future (1)” because it starts at 19:00. This reproduced in both themes. Whether the greeting should count all of today or only currently available work remains a product question. [Home](screens/light/home.png) |
| **Equivalent headers have different insets** | Home Collections/Progress and Workspace Files/Tasks show the 10px and 16px offsets above. This confirms the earlier cascade finding as visible output. The upper Home headings already align. |
| **Search verification is intermittent** | Two result waits failed in the initial scripts. Workspace search failed again in the aggregate command. Their successful retries establish that the underlying flows can work. The evidence does not isolate focus, timing, indexing, or search delivery as the cause. |
| **Historical parity has limits** | At 2560 × 1440 this build places the first Home grid row about 480px below the cover top, compared with 471px recorded for standalone 0.3.1. Workspace still measured 455px. The current Add task window was 480px tall versus the historical 412px. Statistics reached 765px versus 734px. Content and implementation differ between runs, so preserve these as current observations rather than fixed regression thresholds. [Archived comparison](../../comparisons/0.3.1/README.md) |

## Current Obsidian verification and product differences

The existing native Planner fixture built the working plugin into a new synthetic vault and loaded it alongside Dataview in an isolated profile with the installed **Obsidian 1.15.1** archive. Its assertions passed. The log also recorded activity/workspace-save conflicts during the fixture. Those warnings remain part of the record. The browser fixtures and the installed-host check have different outcomes. [Native run](logs/hub-native-planner.txt)

| Current prototype evidence | Standalone difference and classification |
|---|---|
| Native fixture checked compact Home header icon/toggle centerlines within 0.6px, 15px side insets, equal-width segmented options, and the expanded header’s persistence while switching panels. | Standalone reflows its dashboard and opens working editors in dialogs. It has no corresponding dashboard-wide expansion switch. **Interaction difference.** [Expanded Plan](hub/expanded-plan.png) · [Standalone Plan](screens/light/plan.png) |
| Current native Project cards measured 138px high in both compact arrangements. The native fixture measured 15px and 14px separator gaps with Resources open and collapsed. This supersedes the earlier source-only 132px figure as an effective height for this fixture. | Standalone uses a horizontal Project rail, side-image Resource tiles, and status/order controls. Hub’s Resource collapse, card artwork placement, and additional sorting choices are distinct capabilities. **Feature divergence.** [Native compact cards](hub/compact-projects.png) · [Native expanded cards](hub/expanded-projects.png) |
| The current native Planner opened and the fixture exercised switching expanded Plan, Tasks, Calendar, and workspace panels. | Standalone’s Plan and picker are functional. Its Calendar uses local task dates. Hub’s provider/month-view behavior and native workspace leaves are separate product and host choices. The live comparison did not exercise an external calendar provider. [Native Planner](hub/planner.png) · [Standalone picker](screens/light/plan-picker.png) |

Three additional current Hub browser fixtures **did not pass**. Full-view layout remained at RUNNING until the runner ended. Modal regions reported "ProjectAdvancementModal is not defined" while loading its fixture. Card placement reported missing menu/color helpers. These fixtures do not establish current pixel parity or a defect in a personal vault. The native checks and archived measurements are labeled separately throughout. [Layout log](logs/hub-full-view-layout.txt) · [Modal log](logs/hub-modal-regions.txt) · [Card log](logs/hub-card-placement.txt)

## Screenshot inventory

Each file is the full Electron content viewport. Each theme used the same synthetic content, state and Forest accent. The empty library still has the four built-in Resources. The populated library contains two Projects, 25 Project notes, a Literature reference, 16 tasks, a Plan, two Inbox captures, and a progress reflection. The empty and populated report captures show the editor before and after a workspace has report data.

| Interface or state | Light | Dark |
|---|---|---|
| Home, populated | [Light](screens/light/home.png) | [Dark](screens/dark/home.png) |
| Fresh library, empty Projects and Tasks | [Light](screens/light/home-empty.png) | [Dark](screens/dark/home-empty.png) |
| Project workspace with notes and tasks | [Light](screens/light/project.png) | [Dark](screens/dark/project.png) |
| Literature workspace with a reference note | [Light](screens/light/resource.png) | [Dark](screens/dark/resource.png) |
| Document desk, open Files/Tasks rail | [Light](screens/light/desk.png) | [Dark](screens/dark/desk.png) |
| New project | [Light](screens/light/project-create.png) | [Dark](screens/dark/project-create.png) |
| Add task | [Light](screens/light/task-create.png) | [Dark](screens/dark/task-create.png) |
| Edit an existing dated task | [Light](screens/light/task-edit.png) | [Dark](screens/dark/task-edit.png) |
| Active Plan with a note | [Light](screens/light/plan.png) | [Dark](screens/dark/plan.png) |
| Add to Plan picker | [Light](screens/light/plan-picker.png) | [Dark](screens/dark/plan-picker.png) |
| Quick Add, ready for input | [Light](screens/light/quick-add.png) | [Dark](screens/dark/quick-add.png) |
| Progress Report, no entries | [Light](screens/light/report-empty.png) | [Dark](screens/dark/report-empty.png) |
| Progress Report with rating and reflection | [Light](screens/light/report.png) | [Dark](screens/dark/report.png) |
| Statistics with recorded progress | [Light](screens/light/statistics.png) | [Dark](screens/dark/statistics.png) |
| Empty Inbox | [Light](screens/light/inbox-empty.png) | [Dark](screens/dark/inbox-empty.png) |
| Inbox with two synthetic captures | [Light](screens/light/inbox.png) | [Dark](screens/dark/inbox.png) |
| Settings, Appearance | [Light](screens/light/settings.png) | [Dark](screens/dark/settings.png) |
| Regular Oath setup | [Light](screens/light/oath-setup.png) | [Dark](screens/dark/oath-setup.png) |
| Workspace with active Oath control | [Light](screens/light/oath-workspace.png) | [Dark](screens/dark/oath-workspace.png) |
| Active Oath window | [Light](screens/light/oath-active.png) | [Dark](screens/dark/oath-active.png) |

Additional capture: [single-column Home at 752 × 800](screens/light/home-narrow.png). The four current Obsidian PNGs are linked in the comparison table above. Viewport and dialog dimensions for individual standalone PNGs are in [the manifest](screens/measurements.json).

## Reproduction

Run from `Itacan/` with the existing lockfile dependencies. The captured environment was Windows 11 Enterprise x64 build 26200, Node 24.22.1, Electron 45.4.1, Playwright Core 1.65.1 and esbuild 0.28.2. The renderer capture uses en-US, a device scale factor of 1, offline networking, and an application clock fixed to noon in Stockholm on 28 November 2026. The checked-in desktop suites use their own clocks, sizes and temporary fixtures.

```powershell
npm.cmd run build
npm.cmd test
npm.cmd run test:desktop
node docs/baselines/0.4.0-internal.1/capture.mjs
```

The [capture driver](capture.mjs) reuses the desktop tests’ Electron launch, temporary profile, synthetic library, dialog selection, and Playwright screenshot approach. It seeds records through the application’s library/work modules and operates real renderer controls. With no output argument it uses a new temporary output directory. To retain a comparison, pass a fresh directory as the last argument. The artificial application clock does not freeze OS filesystem creation timestamps. Fonts, rasterization, native controls, and file dates can vary on another machine. Compare measured bounds and workflows alongside pixels.

For the recovery test’s path-sensitive check, run the following in a fresh PowerShell session from `Itacan/`. This was the exact environment adjustment for the all-green domain run.

```powershell
$baselineTemp = node -p "require('fs').realpathSync.native(require('os').tmpdir())"
$env:TEMP = $baselineTemp
$env:TMP = $baselineTemp
npm.cmd test
```

For native Hub verification, from the **vault root**, run `node .obsidian/plugins/hub-project-menu/lib/tests/run-workspace-explorer-obsidian-test.cjs --planner`. It needs the installed Obsidian archive and the prototype’s existing native-test Electron installation. It prints the disposable output directory containing the four PNGs. The three supplemental fixtures use `node .obsidian/plugins/hub-project-menu/lib/tests/run-browser-test.js <fixture>` with `full-view-layout`, `modal-regions`, or `card-placement`.

**Provenance.** Repository HEAD was `38746122468b6d87995b1e213dc5127a5d7fb3aa`. The standalone renderer, main process, contracts, build script, and tests matched HEAD. The prototype already had local edits, which the native check included. The standalone example library also contained pre-existing edits. The capture driver created its own libraries from scratch. Existing desktop suites that use the example operated on temporary copies. [Working-source and image fingerprints](fingerprints.json)

**Boundary for Phase 2.** The measured grid and desk sizes can serve as regression references. Search reliability and the recovery test’s path dependence belong in future test-result interpretation. Header alignment, the Oath foreground, and the meaning of the Home count now have concrete review cases. The captures document observed behavior; approval of design conventions remains a separate decision.

