# Phase 4B · Typography implementation review

The Classic interface now uses the platform UI sans face for all nine roles. Titles reflect the scope of the thing they name, and a task, file or calendar entry uses body text even when its underlying element is a button. Reading and Live Preview share a separately adjustable document base. The rendered candidates are ready for visual review. [Convention registry](../../ui-conventions.md) · [Manual adjustment guide](../../ui.md#adjust-typography) · [Investigation and historical measurements](../README.md)

## Final wrapping refinement

The approved typography values are preserved. TYPO-08 specifies how text fits its component. The four captures below use the same synthetic task, library, density and device scale as the implementation review. The later sections retain the original implementation measurements and test history.

| Production view | Refined capture |
|---|---|
| Populated Home, Standard, 1920 × 1280 | [Projects, Resources, Progress and Tasks](refinement/home-standard.png) |
| Home, Extra large, 1069 × 800 | [Three-column boundary and multiline task](refinement/home-extra-large.png) |
| Project, Standard, 1920 × 1280 | [Workspace Tasks and Progress](refinement/project-standard.png) |
| Document desk, Extra large, 1440 × 900 | [Compact Tasks rail beside the open document](refinement/desk-extra-large.png) |

| Observed defect | Cause and correction |
|---|---|
| Reports and Activity split inside words. Shelved separated from its count. | The shared button allowed arbitrary emergency breaks. Segmented children had zero minimum width and equal flex bases, so longer labels could receive less than their text width. Commands now use ordinary word boundaries. Segments reserve the intrinsic one-line label width, including the count. At tight widths the header can wrap the group and the group can scroll locally. The same shared one-line rule covers navigation and standalone count labels. [Shared CSS](../../../renderer/ui/shared.css) |
| Explorations lost its final letter to a second line. | Four tracks could shrink to 120 px while the image claimed 40% and the caption also had to fit padding, an arrow and its gap. The fixed Resource caption now reserves its full single-line width. The image can give up space down to 48 px, its former width at the minimum track size. At narrower widths the existing Resource strip scrolls. Authored Project captions retain word wrapping and the emergency break for unbroken names. [Home CSS](../../../renderer/home/home.css) |
| Long tasks left their checkbox on the preceding row. | The checkbox and natural-width title were independent children of a wrapping flex row. The shared task row now groups them in a two-column grid with a shrinkable title column and first-line baseline alignment. Metadata, actions and details retain their existing outer row and tab order. [Task markup](../../../renderer/tasks/tasks.js) · [Task styles](../../../renderer/tasks/tasks.css) |

The Electron probe exercised Standard, Large and Extra large at Home widths of 1920, 1069, 1068, 754 and 752 px, in the 1920 px Project workspace and in the 1440 px desk. In all **21 configurations**, the checkbox overlapped the first text line vertically, the task's ordinary words stayed whole, a 160-character unbroken string fit by wrapping, the task panel scrolled independently and outer horizontal overflow was zero. Reports, Activity, Shelved (0), the fixed Resource names and navigation labels stayed on one line wherever those controls appeared. At the four boundary widths the dashboard retained 3, 2, 2 and 1 columns. Keyboard disclosure of truncated document names and the existing menu stress check passed. [Measurements](refinement/measurements.json) · [Reproducible production check](../../../test/typography-review.mjs)

All 192 measured production font records matched the earlier implementation, including the Reading, Live Preview and Source samples. All 10 production appearance snapshots matched. The Phase 4A comparison matched the semantic colours, heat levels and 2,140 contrast pairs across all 20 theme/accent combinations. The build, 34 Node tests and 120 laboratory combinations passed. The earlier intermittent desktop search failures remain recorded below. [Node results](refinement/node.txt) · [Laboratory results](refinement/lab.txt) · [Appearance results](refinement/appearance.txt)

**Document-editor observation.** Live Preview shows underlined headings and can expose Markdown markers on the active line. Reading presents the rendered heading, and Source displays the literal Markdown. These presentation differences are recorded for future editor work. [Previously reviewed Live Preview](production/light/live.png) · [Reading](production/light/read.png) · [Source](production/light/source.png)

## Mapping and migration

All sizes below are CSS pixels at Standard. Leading is a unitless multiplier. Classic tracking is normal. Classic Light and Classic Dark use `system-ui, "Segoe UI", sans-serif`. In this Windows Electron run the actual faces were Segoe UI Regular, Semibold and Bold. The platform chooses the available face on other systems. [Electron glyph and computed-style measurements](production/light/type.json)

| Purpose | Size | Weight | Leading | Migrated consumers |
|---|---:|---:|---:|---|
| Page title | 26 | 700 | 1.20 | Home greeting, Project and Resource headings |
| Window title | 22 | 700 | 1.25 | Shared dialog title, including New project, Settings and task editing |
| Panel title | 16 | 700 | 1.25 | Calendar, Plan, Tasks, Projects, nested Resources, Progress, workspace Files and desk Tasks |
| Card title | 16 | 700 | 1.25 | Project and Resource card captions, report cards |
| Section heading | 14 | 600 | 1.35 | History, agenda date groups and form subsections |
| Body | 14 | 400 | 1.45 | Tasks, events, file names, Plan entries, history items, menus, picker results and entered values |
| Control label | 13 | 600 | 1.40 | Command buttons, compact year actions, field captions and mode switches |
| Supporting text | 13 | 400 | 1.45 | Empty states, greeting summaries and dialog descriptions |
| Metadata | 12 | 400 | 1.40 | Timestamps, paths, contextual dates, secondary task details and save status |

The migration removed the generic fixed-size UI heading hierarchy, dashboard title clamp, rail heading override, fixed button/caption fonts, obsolete cover-date styling and CodeMirror's fixed editor size. Dates that name agenda sections use the section role. Contextual dates use metadata. The calendar, year navigation and file timestamps use tabular numerals. Native button activation and heading levels are preserved.

| Convention | Authoritative edit point | Verification |
|---|---|---|
| TYPO-01 · Foundations | [foundations.css](../../../renderer/ui/foundations.css) owns the four family stacks, offline font-face imports, three weights and six primitive sizes. | Classic produced three distinct platform faces. Forest titles used bundled Baskervville Regular, cards and controls used Instrument Sans SemiBold, and body used Instrument Sans Regular in the offline lab. [Face records](lab/type-samples.json) |
| TYPO-02 · Roles | [themes.css](../../../renderer/ui/themes.css) owns the nine `--type-*` font shorthands and shared tracking. Forest overrides the family and weight aliases in one selector for its two candidate themes. | All 54 Home readings matched between the Classic schemes, including the observable glyph faces. The lab checked typography identity across accents and the production theme chooser still offers the two Classic identities. [Comparison](verification.json) |
| TYPO-03 · Heading hierarchy | [shared.css](../../../renderer/ui/shared.css) maps semantic consumers to those shorthands. Each dashboard panel heading explicitly uses `.type-panel`. Panel and card both start at 16/700 and have separate declarations. | In both Classic production windows and all four lab themes, changing only the panel role produced 23 px on the panel. Changing only the card role produced 21 px on the card. Each edit restored the original pair. [Manual adjustment probe](../../../test/typography-metrics.mjs) · [Before, during and after](lab/type-samples.json) |
| TYPO-04 · Content and commands | [shared.css](../../../renderer/ui/shared.css) owns commands, content buttons, separate field captions/values and metadata. Features select the appropriate role and own wrapping. | Production reads distinguish a 14/400 task, event and history entry from a 13/600 year control. Settings field captions and values also differ. [Light measurements](production/light/type.json) |
| TYPO-05 · Preference scaling | [foundations.css](../../../renderer/ui/foundations.css) owns the 15, 17 and 19 px root values. The six UI primitives resolve to 12, 13, 14, 16, 22 and 26 px at Standard. Each scales by 1, 17/15 or 19/15. | All three sizes measured on Home, workspaces, dialogs, the rail, document modes and in the lab. A Standard 14 px body becomes 15.8667 and 17.7333 px. Leading follows the same factor. [Production measurements and overflow results](production/light/type.json) |
| TYPO-06 · Documents | [document.css](../../../renderer/document/document.css) owns the independent 16 px base, heading hierarchy, prose and Source. [Live decorations](../../../renderer/document/live-preview.js) identify Markdown heading levels and code. | Read, Live and Source were measured with the same note at all three sizes. The glyph at an ordinary Live line was Segoe UI and its Source counterpart was Consolas. [Document evidence](production/light/type.json) |
| TYPO-07 · Shared implementation | The [laboratory](../../../test/design-lab/lab.js) consumes the production styles, field, compact action and standard button. The actual document desk supplies the document specimens. | The bundle-graph check, offline lab, production comparison and reversible role changes passed. [Foundation tests](../../../test/design-foundation.test.mjs) · [Lab run](logs/lab-release.txt) |

## Documents

| Document text | Standard size | Weight | Leading | Classic face |
|---|---:|---:|---:|---|
| Document title and Markdown H1 | 26 | 700 | 1.25 | Platform sans |
| Markdown H2 | 22 | 700 | 1.30 | Platform sans |
| Markdown H3 | 18 | 600 | 1.35 | Platform sans |
| Markdown H4–H6 | 16 | 600 | 1.40 | Platform sans |
| Reading and ordinary Live Preview | 16 | 400 | 1.60 | Platform sans |
| Markdown Source | 16 | 400 | 1.60 | System monospace |

Edit `--doc-base` to resize the document independently in source. The heading sizes derive from that base. Edit `--prose-family` in a theme to change its prose face. Code blocks and inline code use the monospace stack. The toolbar filename and save indicator use UI metadata. Reading widths remain 600, 700 and 900 px. The app stores the existing text-size and width preferences independently. [Document mappings](../../../renderer/document/document.css) · [Persistence and width run](logs/appearance-release.txt)

The synthetic passage includes a list, inline code, fenced code, an equation and a long wrapped paragraph. At Extra large, placing the caret at the end of Source, inserting and selecting a word, undoing, redoing, undoing and reopening Reading returned the original text. The manuscript suite also exercised edits in two panes, cross-pane undo and independent scrolling. [Production checks](../../../test/typography-review.mjs) · [Manuscript results](logs/release-manuscript.desktop.txt)

## Scaling and overflow

On populated Home at Extra large, the long task wraps within its panel. The diagnostic moved the panel's scroll position and checked the outer view's scroll position independently. The thresholds and dashboard allocations remain under their existing layout owners.

| Viewport width | Columns | Panel body width | Task client / scroll width | Task height | Outer horizontal overflow |
|---:|---:|---:|---:|---:|---:|
| 1069 | 3 | 281 | 279 / 279 | 117 | 0 |
| 1068 | 2 | 449 | 447 / 447 | 65 | 0 |
| 754 | 2 | 300 | 298 / 298 | 117 | 0 |
| 752 | 1 | 654 | 652 / 652 | 65 | 0 |

All measurements are CSS pixels. The task panel scrolled independently at all four widths. The Extra large task dialog kept Save on screen, and End moved the caret and scrolled the single-line title input to the final character. File rows wrapped the long name. Keyboard focus exposed the full name in the compact document tab and toolbar. Settings retained visible keyboard focus. Standard and compact command minima remain owned by their components. [Measurements](production/light/type.json) · [Narrow Home](production/light/home-extra-large.png) · [Long-title dialog](production/light/task-long.png)

The menu stress probe substituted a repeated command into a real menu opened near the screen edge. At Extra large its text wrapped within the 89 px available, with 89 px scroll width. The unusually long entry grew vertically to 1,556 px inside the menu's existing scroll region. This is a stress case for the existing popover placement. [Menu probe and fixture](../../../test/typography-review.mjs)

## Visual review

The production captures use the baseline driver's synthetic Field station library, fixed date, Comfortable density, default accent and 1× device scale. The three laboratory images crop the same specimen at the same width. Home and Project use 1920 × 1280, the boundary case uses 1069 × 800, and dialogs and documents use 1440 × 900. The new note and long-title task are confined to the disposable fixture.

| View | Current images | Earlier comparison |
|---|---|---|
| Typography laboratory | [Standard](lab/type-Standard.png) · [Large](lab/type-Large.png) · [Extra large](lab/type-Extra-large.png) | [Investigation scale measurements](../standalone.json) |
| Populated Home, Standard | [Classic Light](production/light/home.png) · [Classic Dark](production/dark/home.png) | [Earlier Light](../../phase-4a/2026-11-29-refinement/production/light/home.png) · [Earlier Dark](../../phase-4a/2026-11-29-refinement/production/dark/home.png) |
| Home at the three-column boundary | [Extra large](production/light/home-extra-large.png) | [Earlier long-label measurements](../long-labels.jsonl) |
| Project workspace | [Standard](production/light/project.png) | [Earlier Project](../../phase-4a/2026-11-29/production/light/project.png) |
| Task editing | [Standard](production/light/task.png) · [Extra large with long title](production/light/task-long.png) | [Earlier Standard](../../phase-4a/2026-11-29-refinement/production/light/task-edit.png) |
| Identical Markdown passage | [Reading](production/light/read.png) · [Live Preview](production/light/live.png) · [Source](production/light/source.png) | [Investigation comparison](../comparison.md) |

## Exceptions and verification

- **Native select.** Chromium reports `normal` for the closed Settings select's computed line height on Windows. Its declared body mapping, measured size, weight and family, and keyboard behaviour were verified. Other sampled text matched its specified leading. Platform-native select metrics and the rendered appearance are the remaining visual-review qualifications. [Settings measurements](production/light/type.json)
- **Heatmap annotations.** The weekday labels use metadata with unit leading to fit the existing heat grid. The heatmap owns that exception. Its dimensions, derived colours and keyboard interaction continue to have Phase 4A coverage. [Heatmap CSS](../../../renderer/progress/heatmap.css) · [Lab verification](logs/lab-release.txt)
- **Document rendering and state emphasis.** PDF.js text positioning and transforms, KaTeX fonts, syntax decorations and embedded media retain their own metrics. Markdown source syntax may emphasize individual tokens. Ordinary Live headings use their semantic weight even inside CodeMirror's heading span. Active tree entries retain semibold state emphasis. [Document styles](../../../renderer/document/document.css) · [Workspace styles](../../../renderer/workspace/workspace.css) · [PDF and image workflows](logs/commitments.desktop.txt)
- **Colour and geometry.** All 32 sampled semantic colours, all five heat levels and 2,140 contrast-pair records across 20 theme/accent combinations match the approved Phase 4A results. Ten production samples matched the prior paint, radii, padding and minimum heights of the sampled controls and surfaces. The permission to wrap or grow applies to local text and control boxes. [Comparison results](verification.json) · [Production samples](computed.json) · [Phase 4A reference](../../phase-4a/2026-11-29-final/contrast.json)

| Verification | Outcome and retained attempts |
|---|---|
| Build and Node | Build passed. The first Node run passed 33/34 and reproduced the documented Windows short-temp-path interrupted-rename timeout. The canonical temp-path retry and the final run both passed 34/34, including the production/lab import checks. [Build](logs/build-final.txt) · [First Node run](logs/node-first.txt) · [Canonical retry](logs/node-canonical.txt) · [Final Node run](logs/node-release.txt) |
| Production typography | Final run passed 138 light and 54 dark style measurements. The first attempt detected the native select qualification. A subsequent text-node check found that the inner Live H3 span still painted at 700. The scoped correction now yields 18 px/600 at Standard. [First attempt](logs/typography-first.txt) · [Select retry](logs/typography-retry.txt) · [H3 finding](logs/production-verification.txt) · [Final measurements](production/light/type.json) · [Final run](logs/production-final-numerals.txt) |
| Production appearance and laboratory | The appearance runs passed, including all three reading widths, saved theme/accent after reopening and legacy migration. The lab passed 120 appearance combinations, 10 production comparisons, keyboard and narrow-layout tests, plus four identities × three text sizes with reversible role edits and rendered-face checks. [First appearance](logs/appearance-first.txt) · [Final appearance](logs/appearance-release.txt) · [First lab](logs/lab-first.txt) · [Final lab](logs/lab-release.txt) |
| Aggregate desktop | The first aggregate completed all five suites. Later runs reproduced both previously tracked search timeouts. One stopped waiting for the remounted Session.md result at `desktop.mjs:468`. Two later aggregates reached the scoped-task search at `navigation-desktop.mjs:103` and timed out. **The final aggregate stopped at the Session.md search timeout.** [Initial pass](logs/desktop-first.txt) · [Session search](logs/desktop-final.txt) · [Scoped search retry](logs/desktop-retry.txt) · [Second scoped search stop](logs/desktop-release.txt) · [Final aggregate](logs/desktop-verified.txt) |
| Individual desktop suites | Navigation passed on an earlier isolated run and reproduced the scoped-search timeout on the final isolated run. Main workflows and commitments passed during the preceding aggregate. Final isolated recovery, offline 1,000-note search and the 3,000-section manuscript passed. The previously recorded navigation-position and reading-width timing failures did not recur here. [Navigation pass](logs/navigation-desktop.txt) · [Final navigation](logs/release-navigation-desktop.txt) · [Recovery](logs/release-recovery.desktop.txt) · [Manuscript](logs/release-manuscript.desktop.txt) · [Historical search defect](../../ui-conventions.md) |

### Reproducing the review

Run from the standalone repository with the existing dependencies and Electron runtime. Choose a fresh output directory. The appearance check and lab run share the production computed-style reference. On Windows, the canonical `TEMP` and `TMP` are the full user-profile path under `AppData\Local\Temp`. The inherited short path can reproduce the storage recovery test sensitivity.

```powershell
$reviewDir = Join-Path $env:TEMP ('itacan-type-review-' + [guid]::NewGuid())
New-Item -ItemType Directory -Path $reviewDir | Out-Null
npm.cmd run build
npm.cmd test
node test/design-appearance.desktop.mjs (Join-Path $reviewDir 'computed.json')
node test/design-lab.desktop.mjs (Join-Path $reviewDir 'lab') (Join-Path $reviewDir 'computed.json')
node docs/baselines/0.4.0-internal.1/capture.mjs (Join-Path $reviewDir 'production') --typography
npm.cmd run test:desktop
```
