# Phase 4A · Classic theme visual review

**29 November 2026.** Classic Light and Classic Dark are available in production Settings. Each starts with a purple accent. Choosing Forest, Blue, Plum or Amber changes interactive colours. Forest Light and Forest Dark are available in the developer laboratory for comparison. The product decision approves COL-01 through COL-10. The exact colours in this review set await inspection and approval. [Convention registry](../../ui-conventions.md#approved-colour-conventions)

## Review set

All production images use disposable libraries and the Phase 1 synthetic fixture. The application clock is fixed to the original comparison date. Review Home at its original resolution to see the difference between canvas, panels, nested cards and selected controls.

| View | Classic Light | Classic Dark |
|---|---|---|
| Populated Home, theme default | [Home](production/light/home.png) | [Home](production/dark/home.png) |
| Same Home, Blue accent | [Blue override](production/light/home-blue.png) | [Blue override](production/dark/home-blue.png) |
| Project workspace | [Project](production/light/project.png) | [Project](production/dark/project.png) |
| Resource workspace | [Resource](production/light/resource.png) | [Resource](production/dark/resource.png) |
| Document desk and rail | [Desk](production/light/desk.png) | [Desk](production/dark/desk.png) |
| Settings | [Appearance fields](production/light/settings.png) | [Appearance fields](production/dark/settings.png) |
| Task editor | [Task](production/light/task-edit.png) | [Task](production/dark/task-edit.png) |
| Progress and statistical surfaces | [Statistics](production/light/statistics.png) | [Statistics](production/dark/statistics.png) |
| Active Oath control | [Workspace](production/light/oath-workspace.png) | [Workspace](production/dark/oath-workspace.png) |
| Lab foundations and contrast | [Foundations](lab/light-foundations.png) | [Foundations](lab/dark-foundations.png) |
| Lab controls | [Components](lab/light-components.png) | [Components](lab/dark-components.png) |

The [production manifest](production/measurements.json) inventories 43 captures, including empty states, Plan, Quick Add and Inbox. A [compact submenu](lab/dark-compact-menu.png) and a [dialog validation error](lab/light-dialog-error.png) exercise working states. The earlier [Phase 1](../../baselines/0.4.0-internal.1/README.md) and [Phase 3](../../phase-3/README.md) captures are retained.

## Prototype evidence and candidate palette

The current vault appearance configuration selected the default Obsidian theme, with no custom CSS theme. In an isolated browser fixture we loaded the actual stylesheet from the installed Obsidian 1.15.1 archive and the current Hub plugin and Home styles. We switched the host theme class and sampled computed colours. This measures the cascade on representative elements. The probe applied the host, plugin and Home stylesheets in that order, set `body.theme-light` or `body.theme-dark`, and sampled `.home-panel`, `.home-project-surface` and the resolved host variables. The vault and prototype supplied read-only configuration and source files.

Hub's Home panel uses the host secondary surface. Its project card returns to the primary surface. The measured canvas/panel/card sequence was **#FFFFFF / #F6F6F6 / #FFFFFF** in light and **#1C1C1C / #282828 / #1C1C1C** in dark. The host supplied secondary text #5C5C5C and #B3B3B3, subtle borders #E4E4E4 and #333333, and purple action fills #9873F7 and #8A5CF5. Classic retains the measured surface relationship and chooses text, borders and paired action colours for the standalone review. [Resolved prototype values](prototype.json)

| Semantic role | Classic Light | Classic Dark |
|---|---|---|
| Canvas / dashboard panel / nested card | #FFFFFF / #F6F6F6 / #FFFFFF | #1C1C1C / #282828 / #1C1C1C |
| Field / ordinary button | #FFFFFF / #FFFFFF | #1C1C1C / #303030 |
| Floating window / menu | #FFFFFF / #FFFFFF | #282828 / #282828 |
| Subtle separator / field boundary | #E2E2E2 / #808080 | #353535 / #858585 |
| Primary / supporting text | #222222 / #666666 | #E0E0E0 / #A0A0A0 |
| Interactive text / indicator | #62419D / #7553A9 | #C5A6FB / #B89CEC |
| Default action / hover / on-action | #7047B2 / #58358F / #FFFFFF | #B293EE / #C6AAF8 / #231334 |
| Selection surface / focus ring | #EAE7F0 / #503E75 | #35323B / #C5B4E8 |
| Error / warning / success text | #9E2F3B / #805006 / #276441 | #FFADB5 / #F3C17C / #91D7AA |
| Destructive fill / hover / text | #9B3140 / #7E2534 / #FFFFFF | #FFADB5 / #FFC3C8 / #321016 |
| Should do / Must do | #775207 / #9F303B | #EEC080 / #FFADB5 |
| Heat from zero to highest | #E8E8E8, #718B7C, #526F5F, #355642, #183C2A | #343434, #568A6D, #72A88A, #97C9AC, #BCE6CD |
| Statistical series | #172E43 / #99734F | #4E8493 / #FFE1AA |

The accent foreground serves links and selected text. The fill and on-fill colour are paired for solid actions, including the active Oath. Field outlines have their own higher-contrast role so panel edges can remain subtle. Feedback and chart colours stay fixed when a user changes the accent. An explicit destructive flag colours destructive confirmation actions and Break Oath. Finish plan keeps its ordinary action. Task metadata colours only the existing importance text. The document save indicator uses the existing saved, recovery and error states. The cover retains its artwork and positioning, with a neutral overlay in Classic. [Theme source](../../../renderer/ui/themes.css)

## Forest candidates

Forest keeps separate light and dark definitions, the original page/panel/text colours, default green action identity, selected-surface family and artwork overlay. Their canvases are #F7F6F0 and #19221F, panels #FFFEFA and #232E2A, and default action fills #315C4B and #B7C6C0. Typography, radii and geometry still inherit the existing foundations. [Forest Light](lab/forest-light-foundations.png) · [Forest Dark](lab/forest-dark-foundations.png)

The earlier Forest heat ramp (#E2E7DE, #BBD5AA, #87B489, #518762, #315C4B) was shared by both schemes. Its dark zero level was conspicuous. The earlier secondary series was #89A8B9, with the user accent supplying the first series. The original Forest, Blue, Plum and Amber action/hover inputs were #315C4B/#214635, #315C86/#23496E, #784F76/#5B385A and #846027/#674A1E. Dark filled actions mixed the action colour 35% with white and hover 22% with white. Phase 4A retains the earlier appearance in the historical evidence and updates the candidate field boundaries, semantic data ramps and action foregrounds to meet the approved relationships. Production availability of the two Forest themes remains a product decision. [Phase 3 computed values](../../phase-3/computed-before.json)

## Ownership and migration

| Owner | Responsibility |
|---|---|
| [Preference contract](../../../contracts/preferences.cjs) | Concrete identities, intrinsic scheme, candidate status, supported accent names, defaults and legacy migration. The [typed command contract](../../../contracts/work-commands.d.ts) describes the production-selectable values. |
| [Library transaction](../../../main/work.cjs) and [Electron entry](../../../main/app.cjs) | Apply a pending migration under the normal serialized write and revision checks. Electron supplies the current OS preference only for an ambiguous legacy mode. |
| [Appearance binding](../../../renderer/ui/appearance.js) | Sets identity, derived scheme, accent and separate usability attributes. The browser uses the intrinsic scheme for native controls. Settings retains artwork, device operations and persistence orchestration. |
| [Foundations](../../../renderer/ui/foundations.css) and [themes](../../../renderer/ui/themes.css) | Common defaults load before theme selectors. Each identity can override font-family, radius, border or shadow properties directly. This phase keeps existing type and dimensions. The accent layer owns only interactive text, fill, hover, on-fill and indicator. |
| [Shared controls](../../../renderer/ui/shared.css) and feature styles | Consume semantic roles in the existing component implementation. PDF paper and PDF text selection remain fixed document-content surfaces. CodeMirror gutters and the active line use theme surfaces. |
| [Laboratory](../../../test/design-lab/lab.js) | Imports production components, appearance binding and styles. Measures the active CSS and exposes candidates for review without a library or privileged preload. |

| Stored input | Result |
|---|---|
| Fresh library or no stored settings object | Classic Light with Theme default. Missing settings cannot identify an earlier user choice. |
| Stored light / dark | Classic Light / Classic Dark, independently of current OS appearance. |
| Stored system, or an existing settings object with no theme | Read the native OS scheme during migration and persist the corresponding Classic identity. A later OS change or library move leaves that choice intact. |
| Missing accent | Theme default. |
| Stored Forest, Blue, Plum or Amber | Preserve that named override. Earlier Settings could serialize Forest without an explicit interaction. The stored record cannot distinguish this from a deliberate choice, so both retain Forest. |
| Existing concrete theme and usability values | No migration write. Density, text size, reading width, motion and other library data retain their values. |

The domain fixture covered 25 combinations of old mode, OS resolution and stored/absent accent. It checked the persisted bytes after reopening and asserted that a concrete theme triggers no additional OS lookup. The Electron persistence check opened a legacy System library under a dark native theme and reopened it under a light native theme with the same migrated identity and Forest override. [Domain test](../../../test/workspace-settings.test.mjs) · [Electron test](../../../test/design-appearance.desktop.mjs)

## Contrast, geometry and functional verification

Each of four identities and five accent selections went through 112 role-pair checks in Electron, **2,240 comparisons**. Each also ran at both densities and all three text sizes. The lab reads the loaded CSS, converts opaque colours to linear-light relative luminance and tests unrounded ratios. Ordinary text uses 4.5:1. Required field outlines, state indicators, chart series and nonzero heat levels use 3:1. Large headings use the same text pair as body copy and clear the stricter text threshold. Decorative separators and disabled controls have different applicability. [Text contrast criterion](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) · [Non-text contrast criterion](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)

| Observation | Result |
|---|---|
| Lowest ordinary-text pair | 4.62:1, Forest Light supporting text on the selection surface. |
| Lowest required non-text pair | 3.23:1, Classic Light field outline against the selection surface. |
| Active Oath, Classic default | 6.50:1 light and 6.84:1 dark. Production captures checked the actual control against the shared fill and foreground. The old Forest dark defect was 1.77:1. Forest Dark now measures 9.41:1 on its default action pair. |
| Heat intensity relative to panel | Classic Light 1.13 → 3.42 → 5.12 → 7.59 → 11.31. Classic Dark 1.18 → 3.69 → 5.39 → 7.91 → 10.77. Both Forest candidates also increase at every step. |
| Layout, scrolling and type | All original 41 capture records match in viewport, dialog dimensions and scheme. Among the 24 Phase 1 measurement records, the only changed properties are the intended Oath colours. Dashboard breakpoints, header offsets, panel bounds and scroll probes match. Across 10 production appearance samples, all 300 comparisons of family, size, radius, padding and minimum height match the corresponding Phase 3 observations. |
| Accent isolation | Compared theme-owned paint, data roles, typography, radius, border width, shadows and artwork treatment across overrides. Directly exercised the default and hovered destructive button. Compared real lab action/field paint and geometry with ten production snapshots. |

[Regression comparison](comparison.json) · [Full contrast matrix](lab/contrast.json) · [Current production computed styles](computed.json) · [Original dashboard measurements](../../baselines/0.4.0-internal.1/screens/measurements.json) · [Current measurements](production/measurements.json)

### Test runs and existing failures

| Run | Outcome |
|---|---|
| Build and isolation | Production build passed. The Node dependency checks traced the app and lab entries, verified shared production imports and excluded test inputs from the application graph. The offline lab opened with no application preload or library. [Build](logs/build-review.txt) · [Lab run](logs/lab-verified.txt) |
| Node tests, first run | 32/33 passed. The interrupted-rename recovery fixture timed out with the Windows short temporary path, as in Phase 1 and Phase 3. [First output](logs/node-first.txt) |
| Node tests, canonical path | After adding the migration test, the full suite passed **34/34** with canonical TEMP and TMP. [Full run](logs/node-canonical.txt) · [Final source check](logs/node-final.txt) |
| Desktop aggregate, first and second runs | Main workflows and commitments passed. Each aggregate stopped at the known scoped-task result wait in `navigation-desktop.mjs:103`. [First run](logs/desktop-first.txt) · [Retry](logs/desktop-retry.txt) |
| Further aggregate | The main workflow stopped at the other previously documented search wait, `desktop.mjs:468`. The final individual main-workflow retry stopped at that same wait. **No all-green aggregate run.** [Aggregate](logs/desktop-verified.txt) · [Individual retry](logs/desktop-individual.txt) |
| Individual desktop workflows | Navigation passed on individual retry, including theme persistence, covers and native window reflow. Recovery passed with a 1,000-note library. Manuscript passed independent scrolling and cross-pane undo. The commitments test passed Oath fulfilment, deliberate Break and document-source workflows. [Navigation](logs/navigation-desktop.txt) · [Recovery](logs/recovery.desktop.txt) · [Manuscript](logs/manuscript.desktop.txt) · [Commitments](logs/commitments-final.txt) |
| Production appearance and lab | Passed concrete selection, OS migration, fresh-profile restart, every reading-width preference, 120 theme/accent/density/text-size combinations, keyboard/focus/cancellation, validation, narrow layout, destructive hover paint and cross-surface control comparisons. [Appearance](logs/appearance-verified.txt) · [Lab](logs/lab-verified.txt) · [Capture log](logs/capture-review.txt) |

## Reproduction

Run from `Itacan/` with existing dependencies. Use a fresh output path to retain your own captures.

```powershell
npm.cmd run design-lab
npm.cmd run build
npm.cmd test
npm.cmd run test:desktop
$review = Join-Path ([IO.Path]::GetTempPath()) ("itacan-theme-review-" + [guid]::NewGuid())
New-Item -ItemType Directory -Path $review | Out-Null
node test/design-appearance.desktop.mjs (Join-Path $review 'computed.json')
npm.cmd run test:design-lab -- (Join-Path $review 'lab') (Join-Path $review 'computed.json')
node docs/baselines/0.4.0-internal.1/capture.mjs (Join-Path $review 'production') --accent-comparison
```

## Review decisions and exceptions

Review the Classic accent strength, filled controls, field boundaries, alternating surfaces and heat ramp at actual size. Decide which exact values to approve and whether either Forest candidate belongs in Settings. The raw values are adjustable at their named owners. The existing panel-heading offsets and task-count discrepancy remain independent findings. Artwork, embedded PDF content, native OS UI, third-party syntax colours and arbitrary user-authored content fall outside the measured semantic colour pairs. These measurements establish coverage of the specified pairs and controls. A whole-application accessibility assessment would include additional behavior and content. [Manual adjustment guide](../../ui.md#adjust-a-theme-or-accent)
