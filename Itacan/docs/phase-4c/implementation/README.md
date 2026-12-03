# Phase 4C · Spacing, sizing and cross-view alignment

**Closed following visual approval on 1 December 2026.** The final review verified reversible dashboard-inset and repeatable-row edits, the document rail exception and the measured laboratory density relationships. The earlier test outcomes below describe the implementation build. The separate investigation subsequently verified the Preset correction and retained Project-card reordering as a non-blocking open observation. [Closing measurements, desk capture and verification](../closure/README.md)

SPACE-01 through SPACE-07 are implemented. Home, full Project and full Resource now use the same dashboard tracks and the same title, search and panel allocations. At 1920 × 1280 with Standard text the three views had identical outer region coordinates in each density. Across the six text/density combinations and all tested widths, the largest measured difference was **0.032 CSS px**, within the 1 px target. The original [investigation](../README.md) and its prototype measurements remain available.

## Comparable production captures

Each original below is a full 1920 × 1280 Electron renderer capture at 100% zoom, Standard text and Classic Light, from the same disposable Field station library. The [annotated comparison](alignment.png) marks the title, search, panel top and panel bottom on all six images.

| Density | Home | Project | Resource |
|---|---|---|---|
| Comfortable | [Home](light/home-comfortable.png) | [Canopy survey](light/project-comfortable.png) | [Literature](light/resource-comfortable.png) |
| Compact | [Home](light/home-compact.png) | [Canopy survey](light/project-compact.png) | [Literature](light/resource-compact.png) |

| Additional production and lab evidence | Classic Light | Classic Dark |
|---|---|---|
| Wide dashboard, Comfortable | See table above | [Home](dark/home-comfortable.png) · [Project](dark/project-comfortable.png) · [Resource](dark/resource-comfortable.png) |
| Working windows, 1440 × 900 | [Edit task](light/task.png) · [Settings](light/settings.png) · [New project](light/new-project.png) | [Edit task](dark/task.png) · [Settings](dark/settings.png) · [New project](dark/new-project.png) |
| Document desk | [Desk and rail](light/desk.png) | [Desk and rail](dark/desk.png) |
| Production-backed spacing specimen | [Comfortable](lab/light-spacing-Comfortable.png) · [Compact](lab/light-spacing-Compact.png) | [Comfortable](lab/dark-spacing-Comfortable.png) · [Compact](lab/dark-spacing-Compact.png) |

## Rendered dashboard coordinates

Coordinates are CSS pixels from the viewport origin with the outer scroll position at zero. Ranges give actual border-box edges. The outer canvas spans x = 70.50–1834.50. Cover, navigation, title region, contextual-control region and panel region span x = **102.50–1802.50**. The scoped input itself is narrower where the scope selector or workspace actions share the row.

| View and density | Cover y | Navigation y | Title region y | Title / subtitle top | Date / week block y | Search y | Overall panels y | Search→panels / horizontal / vertical |
|---|---|---|---|---|---|---|---|---|
| Home · Comfortable | 16–291 | 303–337 | 351–405.03 | 351 / 386.19 | 361.22–394.81 | 419.03–463.03 | 475.03–1211.03 | 12 / 12 / 12 |
| Project · Comfortable | 16–291 | 303–337 | 351–405.03 | 351 / 386.19 | 361.22–394.81 | 419.03–463.03 | 475.03–1211.03 | 12 / 12 / 12 |
| Resource · Comfortable | 16–291 | 303–337 | 351–405.03 | 351 / 386.19 | 361.22–394.81 | 419.03–463.03 | 475.03–1211.03 | 12 / 12 / 12 |
| Home · Compact | 16–291 | 303–337 | 351–405.03 | 351 / 386.19 | 361.22–394.81 | 419.03–463.03 | 472.03–1205.03 | 9 / 9 / 9 |
| Project · Compact | 16–291 | 303–337 | 351–405.03 | 351 / 386.19 | 361.22–394.81 | 419.03–463.03 | 472.03–1205.03 | 9 / 9 / 9 |
| Resource · Compact | 16–291 | 303–337 | 351–405.03 | 351 / 386.19 | 361.22–394.81 | 419.03–463.03 | 472.03–1205.03 | 9 / 9 / 9 |

The four density-independent edge distances measured **12, 14, 4 and 14 px** for cover→navigation, navigation→title, title→subtitle and title region→search. The Standard title box ends at y = 382.19. Home's supporting line ends at 405.03 and the workspace classification at 402.98. Their original typography roles use different leading. A shared supporting-line allocation aligns the following search row. The region grows for wrapped text. [Light raw measurements](light/geometry.json) · [Dark raw measurements](dark/geometry.json)

## Ownership changes

| Relationship | Before | Phase 4C |
|---|---|---|
| Foundations and density | Compact redefined the 12, 16 and 24 px primitives as 9, 12 and 18. Reading padding, button padding, captions and notice offsets inherited the same change. | Seven invariant primitives. Explicit Compact mappings for actions, related items, form groups, list rows, separators and panel intervals. Reading insets, card artwork, fixed hit targets, window limits and notice offsets retain their own dimensions. |
| Dashboard title and controls | A generic vertical gap combined with Home's title margins and a negative workspace margin. Home's nested input missed the 44 px search rule. Workspace controls used baseline alignment. | Each adjacent region applies one spacing value. Shared title minimum 54 px with a supporting-line track, and a 44 px minimum search row and input. Date/week align through the same header. |
| Outer panel region | Home built its height from 320/404 px rows. Workspaces flexed between an independent minimum and maximum according to remaining viewport height. | Shared responsive grid. The three views get identical outer tracks. Workspace Files spans rows, while Tasks and Progress divide the summary. At shorter heights the outer view scrolls to the rest of the dashboard. |
| Full panel headers | The cascade gave Collections and workspace Tasks 24 px insets, while other panels used 14. Files had a separate header band. | Across the wide dashboards each header began 15 px inside the outer inline edge and 7 px below the panel top, including its 1 px border. Each title began 15 px down at Standard. The row measured 36 px with 8 px clear below it. Wrapped headers can grow within their own panel. |
| Working windows | Parent gaps and feature padding independently contributed to separator clearance. | The shared divided-body and footer rules own the two sides. Each measured 16 px in Comfortable and 12 px in Compact. Inline inset and footer action inline padding measured 16 px in both. The task editor retains its dense interior. |
| Clickable content and commands | Body-text actions inherited command dimensions. Compact also changed input and button padding through primitives. | Commands have two minima. Task titles, agenda entries, result items and filenames retain content-driven dimensions. Row density changes the surrounding space. Single-line file and Inbox rows retain a click floor derived from the body line and their earlier padding. The native checkbox and adjacent task-title action remain separate targets. |

Full source ownership, edit paths and scoped exceptions are recorded in the [convention registry](../../ui-conventions.md#approved-spacing-and-sizing-conventions) and [manual guide](../../ui.md#adjust-spacing-and-sizing). The [pre-migration declaration inventory](../density-consumers.csv) records the affected density consumers. Shared defaults apply to Classic and to both laboratory-only Forest candidates.

## Responsive behaviour, content and manual edits

- **Production matrix.** Light covered 1920, 1440, 1069, 1068, 754 and 752 px at both densities and all three text sizes on all three dashboards (108 observations). Dark repeated the wide matrix (18). The four boundary probes retained 3, 2, 2 and 1 columns. At Comfortable/Standard the panel region was 736 px high at three columns, 1484 px at two and 1816 px at one. Home's two-column arrangement keeps its vacant slot beside Tasks. Files and the summary use the same outer allocation. A separate 125% Electron zoom probe passed on each view in both themes.
- **Sticky navigation and route entry.** With the outer view scrolled 360 px at 1068 × 800, the sticky navigation measured y = 0 on all three dashboards. Their region bounds matched at that scroll position in both Classic themes. Opening another dashboard resets its outer scroll to zero and brings the cover back into view. A transition from a scrolled page can therefore visibly move navigation. [Route owner](../../../renderer/app.js)
- **Scrolling.** At 1920 px, Home Calendar scrolled 1436 px of content in a 254 px viewport, Home Tasks 836 in 254, Project Files 932 in 611, and Resource Files 1529 in 611. Moving overflowing panels left the outer scroll position unchanged. The short report history did not overflow at this width. Its row padding was measured directly.
- **Empty and exceptional content.** The fixture opened an empty library, empty Soil archive Project, and empty and populated Literature workspaces. Their outer regions matched the populated equivalents. A separate reversible DOM probe removed the Resource cards and supporting line, shortened the heading, then substituted long wrapping title and context strings. Removing content preserved the ordinary allocation. Long text increased the region height and moved search and panels down. Exceptionally long Home supporting text and workspace metadata can occupy different numbers of lines.
- **One panel-gap owner.** Editing `--panel-gap` to 20 px in the mounted renderer produced **20 / 20 / 20** for search→panels, horizontal and vertical gaps in Home, Project and Resource. Editing only `--title-subtitle-gap` to 10 px produced **12 / 12 / 12** panel gaps at Comfortable. Restoring each property recovered the original bounds. At a single column there are no horizontal peers to measure. [Edits and restoration](light/geometry.json)
- **Independent semantic edits.** In Settings, a 19 px action gap moved the actions alone. Editing related fields to 17 px, form groups to 21 px or the caption gap from 8 to 13 px moved only the corresponding measured interval. The lab repeated the action-gap edit on production components in every density/text combination and all four themes.
- **Document desk.** At 1440 × 900 the default rail measured 564 px and retained its 12 px task-panel inset. Keyboard resizing produced a saved 282 px rail and approximately 0.519 split share. The adjusted panes measured 588 and 545 px through all six combinations. The production typography review also checked keyboard access to full long names.

## Controls and modal measurements

| Production measurement | Standard | Large | Extra large |
|---|---:|---:|---:|
| Ordinary command height | 36 | 36 | 37.05 |
| Compact year command height | 24.19 | 26.63 | 29.05 |
| Clickable task title, single line | 36.30 | 38.98 | 41.70 |
| Checkbox target (native glyph 13 × 13) | 24 × 24 | 24 × 24 | 24 × 24 |

Both densities produced the same heights. Ordinary commands measured 6 × 12 padding with an 8 px internal gap. Compact commands measured 2 × 8 with a 4 px internal gap. Task and history row block padding measured 8/4. Clicking the space inside the checkbox label but outside its native glyph completed the task. Space on the focused native checkbox reopened it. [Control measurements](light/geometry.json)

The modal check measured from the preceding region's rendered bottom to the separator's top edge, then from its bottom edge to the first footer control. For Task's upper divider it used the visible title and first content card. Settings uses the edge of its scrolling field list. At 752 × 530 with Compact/Extra large, Task and Settings reached the 450.5 px viewport cap, with reachable footer actions. New project remained content-sized at 212.80 px. The dialog close target measured 28 × 28 throughout. [36 Light observations](light/geometry.json) · [36 Dark observations](dark/geometry.json)

## Regression verification

| Check | Result |
|---|---|
| Offline production build and domain/foundation tests | Build passed. All 34 tests passed using the canonical Windows temporary path. |
| Design laboratory and appearance | 120 appearance combinations passed, including both Forest candidates. Ten saved production appearances matched laboratory control paint and dimensions, including the specialized dialog footer. Fresh-profile preference persistence, native colour-scheme independence and production/lab dependency isolation passed. |
| Phase 4A colour and Phase 4B type | All 20 theme/accent palettes, heat levels and 2,140 contrast-pair records matched the approved colour evidence. All 192 production type samples matched the recorded font family, actual face, size, weight, tracking and leading. The Light refinement suite also exercised wrapping, checkbox association, short labels, local scrolling and keyboard disclosure. [Comparison counts](regression.json) |
| Main desktop workflow | First run reproduced the documented `Session.md / Undo after remount` search timeout at line 468. A separate run alongside other desktop suites timed out on the Project-card reorder at line 358. One isolated retry passed the entire suite. Later isolated runs stopped on the newly saved Field desk preset at line 199 and the previously recorded sticky-navigation comparison at line 139 (y = 0 before navigation, 303 after route entry). At the time of this run, the causes of the reorder and preset timeouts were undetermined. See the closure disposition above. [Prior navigation assertion](../../phase-4a/2026-11-29-refinement/logs/desktop-control.txt) |
| Navigation desktop | Repeated the previously documented `Scope check shared source` timeout at line 103, including an isolated retry. The later assertions in that suite were not reached. [Original search records](../../baselines/0.4.0-internal.1/README.md#test-results) |
| Commitments, recovery, manuscript | Passed in separate suites, including the Oath and roadmap flows, offline 1,000-note search, two-pane editing, undo and independent scrolling of a 3,000-section manuscript. |

The [test-run record](test-results.txt) retains the successful run and the failing attempts. The geometry evidence comes from Windows Electron, synthetic libraries and a fixed fixture date. Density and text were changed on the mounted production appearance attributes for the dimensional matrix. The separate appearance test saved preferences through Settings and reopened a fresh profile. Phase 4C introduces no stored dimensions or preference migrations. Phase 4H selection styling remains deferred.

### Reproduce

From the standalone directory, choose a fresh review directory to preserve the checked-in evidence. The baseline driver creates and removes temporary libraries and Electron profiles. The lab builds independently and has no library service.

```powershell
$env:TEMP = Join-Path $env:LOCALAPPDATA 'Temp'
$env:TMP = $env:TEMP
$reviewDir = Join-Path $env:TEMP ('itacan-4c-' + [guid]::NewGuid())
New-Item -ItemType Directory -Path $reviewDir | Out-Null
npm.cmd run build
npm.cmd test
node docs/baselines/0.4.0-internal.1/capture.mjs $reviewDir --spacing
node docs/baselines/0.4.0-internal.1/capture.mjs (Join-Path $reviewDir 'type') --typography
node test/design-appearance.desktop.mjs (Join-Path $reviewDir 'appearance.json')
node test/design-lab.desktop.mjs (Join-Path $reviewDir 'lab') (Join-Path $reviewDir 'appearance.json')
```

Run the desktop suites individually to obtain a result for each if one stops early. The dimensional assertions and data definitions are in [spacing-review.mjs](../../../test/spacing-review.mjs).
