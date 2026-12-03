# Phase 4D implementation review

**BORDER-01 through BORDER-07 are closed. Product gave final visual approval on 2 December 2026 after reviewing the implementation, reversible adjustments and twelve production screenshots.** Full-dashboard panels, content cards and framed document-rail panels now each have an independently adjustable 8 px corner. The full-dashboard frame still participates in layout at 1 px, preserving its **14 px interior and 15 px border-inclusive header inset**. [Registry](../../ui-conventions.md#approved-boundary-geometry) · [Manual adjustment paths](../../ui.md#adjust-boundary-geometry) · [Architecture](../../design-system.md)

![Native-scale matched Phase 4C and 4D corner crops for commands, dashboard panels, cards, dialogs, menus, covers and rail panels](corner-comparison.png)

## Production review images

Both captures use the same synthetic library fixture, theme, zoom, device scale and viewport. The full-size pairs below use 1440 × 900 CSS px at 100%, Comfortable density and Standard text, except for the explicitly labelled focus sample. Images come from the production Electron renderer. The specimen uses the isolated developer laboratory, imports the production components and includes an expandable native-scale comparison from the production captures.

| Surface | Phase 4C baseline | Phase 4D |
|---|---|---|
| Classic Light Home | [Before](before/light/home.png) | [After](after/light/home.png) |
| Classic Dark Home | [Before](before/dark/home.png) | [After](after/dark/home.png) |
| Classic Dark Project | [Before](before/dark/project.png) | [After](after/dark/project.png) |
| Classic Dark Resource | [Before](before/dark/resource.png) | [After](after/dark/resource.png) |
| Document desk, rail Tasks and document pane | [Before](before/dark/desk.png) | [After](after/dark/desk.png) |
| Task editor | [Before](before/dark/task.png) | [After](after/dark/task.png) |
| Settings | [Before](before/dark/settings.png) | [After](after/dark/settings.png) |
| Destructive confirmation | [Before](before/dark/confirmation.png) | [After](after/dark/confirmation.png) |
| File action menu | [Before](before/dark/menu.png) | [After](after/dark/menu.png) |
| Search results | [Before](before/dark/results.png) | [After](after/dark/results.png) |
| Project and Resource card corners | [Project](before/dark/project-card.png) · [Resource](before/dark/resource-card.png) | [Project](after/dark/project-card.png) · [Resource](after/dark/resource-card.png) |
| Keyboard focus, 752 × 800, Compact / Extra large | [Before](before/dark/focus.png) | [After](after/dark/focus.png) · [Focused control](after/dark/focused-segment.png) |
| Production-backed boundary specimen | — | [Classic Light](light-lab.png) · [Classic Dark](dark-lab.png) |

## Geometry and migration

| Family | Previous → implemented radius | Implementation and retained scope |
|---|---|---|
| Command and framed field | 7 → **6 px** | Shared control radius reaches ordinary, compact and icon commands, inputs, selects, textareas and the workspace scope selector. Exposed connected ends follow it. Interior joins remain square. |
| Full-dashboard panels | 13 → **8 px** | The shared dashboard selector covers Calendar, Plan, Tasks, combined Projects/Resources, Progress and workspace panels. The Resources gallery keeps its existing open grid. The protected 1 px border is declared at this same selector. |
| Content cards | 13 → **8 px** | Collection tiles and dashed empty tiles use the card role. Task preview, report/statistics cards and nested roadmap entries carry the explicit content-card class. Generic panel fill, hover, padding and dimensions remain with their current owners. |
| Working windows and confirmations | 13 → **12 px** | Local shared dialog-shell rule. Applies across window sizes. The dialog body scrolls and the footer stays reachable. |
| Floating action/context menus and search results | 7 / 13 → **8 px** | Both consume the menu-radius role and floating frame. Results keep their scrollport, menu paint and shadowless treatment. |
| Dashboard covers | 13 → **10 px** | One common cover rule across all full dashboards. Height is still 275 px at the ordinary test width. |
| Rail tree and rail Tasks | 13 → **8 px** | The rail sets its own radius for its framed children. Task interior remains 12 px. The embedded workspace tree has a square borderless reset and the outer rail remains square. This implements the product decision that superseded the investigation's rail recommendation. |

The broad panel radius and control radius no longer determine exceptions. Document and media panes explicitly retain 13 px. A generic 13 px frame remains for unclassified surfaces such as Welcome and recovery. The notification, Settings cover group, location picker list and inline reader illustrations retain local 7 px values. Heat cells retain 1 px and statistics rings retain their circle. SVG stroke geometry and the native task checkbox keep their existing drawing owners. The CSSOM measurement for a native checkbox describes its CSS box; the platform supplies its actual edge. [Current measured states](after/dark/geometry.json) · [Original declaration inventory](../migration.csv) · [Implemented disposition for all 106 declarations](implemented-declarations.csv)

**Stroke ownership.** The stable 1 px foundation unit supplies the independent surface-frame, control-frame, separator, floating-frame and drawn divider widths. Decorative lines retain their approved paint, including dashed empty tiles and transparent quiet/icon command frames. Fields retain meaningful control-line paint. Existing file, Inbox, task, progress, Plan, agenda, browser, document-toolbar and app-bar rules keep their placement. The file/Inbox minimum-height formulas now consume the actual separator width. Table grids, chart axes and tree guides keep local ownership. [Foundation](../../../renderer/ui/foundations.css) · [Shared CSS](../../../renderer/ui/shared.css) · [File rows](../../../renderer/workspace/workspace.css) · [Inbox rows](../../../renderer/capture/capture.css)

**Clipping and elevation.** Each gallery tile supplies its border, curved perimeter and overflow clip. The Project image and caption have square CSS corners. The Resource image remains flush with the containing side. Hover preserves each tile's box and shared clip. Full panels keep their existing scroll owners. Document paper clips its own region, while the reading body scrolls. Dialog, menu and notice retain x/y/blur/spread of **0/18/70/0**, **0/6/20/0** and **0/3/18/0** respectively, with their original theme paint. The backdrop, flat cards and shadowless results retain their existing owners. [Gallery](../../../renderer/home/home.css) · [Document](../../../renderer/document/document.css) · [Themes](../../../renderer/ui/themes.css)

## Reversible adjustments

The production probe changed **13 mounted declarations across 26 application states**, including off-family checks on views where the adjusted family was absent. All **338 edits restored the complete sampled geometry and state**. The raw record identifies the rule and property, original declaration, temporary value, number of compared nodes and before/during/after measurements for each affected consumer. Each check restores the rule in a `finally` block. [Raw edit results](after/dark/adjustments.json) · [Assertion code](../../../test/boundary-adjustments.mjs)

| Temporary edit | Observed result |
|---|---|
| Dashboard 8→15, card 8→4, rail 8→14 | Full Home/Project/Resource panels followed the dashboard rule. Populated and empty gallery cards and nested cards followed the card rule. Only framed rail children followed the rail rule. The document pane and outer box sizes stayed stable. |
| Control 6→9, menu 8→11 | Commands, native framed fields and scope selector followed the control rule. Action menu and results followed the menu rule. Notification, cover, document illustration and card corners retained their values. |
| Dialog 12→18, cover 10→17 | The dialogs, including confirmation, and all three dashboard covers followed their respective owners. Sampled outer bounds were identical before, during and after each radius edit. |
| Surface, control and floating frame 1→3 individually | A 215 px gallery tile's inner width changed from 213 to 209 px. All full-dashboard frames stayed 1 px with the header 15 px in from the outer edge. At Extra large the compact year command legitimately grew from 29.05 to 33.05 px high. The original measurements returned on restoration. |
| Separator 1→2 | File and Inbox row minima changed from 37.2969 to 38.2969 px. Comfortable Task and Settings footers retained 16 px clear on each side, while Compact Settings retained 12 px. The combined clearance and line measured 33→34→33 px and 25→26→25 px respectively. |
| Divider paint 1→3 | Both the vertical and horizontal interaction tracks remained 5 px. Sampled pane sizes and split shares stayed fixed. Pointer dragging changed the stacked split and Escape restored its prior shares. |
| Dialog shadow 0/18/70/0→0/8/26/0 | The dialog shadow alone changed. Menu/notice shadows, ordinary surfaces, focused outlines and selected-row stripes retained their sampled values. |

## Verification

- **Production geometry.** Comparing the same 237 sampled elements across 19 matched states in Classic Dark gave **0 CSS px difference in width and height**. Across 279 paired light/dark elements, all four corners, per-edge widths and styles, shadow geometry, outline offsets and overflow matched. The phase-specific probe also opened a nested location picker, Settings covers, a populated roadmap, illustrated note and media viewer. [Before](before/dark/geometry.json) · [After](after/dark/geometry.json) · [Classic Light](after/light/geometry.json)
- **SPACE-01–07.** The spacing suite passed 108 light and 18 dark dashboard measurements and 36 modal measurements per theme. The largest cross-view difference for corresponding cover, navigation, title region, search and panel-region edges was **0.032 CSS px**. The six preference combinations kept the 12/9 px shared gaps, the 1000/700 px container transitions, empty/populated allocations and independent list scrolling. Existing command floors measured 24/36 px, the close control 28 × 28, and the checkbox label 24 × 24. The 18 Phase 4C closure edits also passed. [Light matrix](light-spacing.json) · [Dark matrix](dark-spacing.json) · [Closure run](spacing-closure.log)
- **Keyboard and interaction.** Field focus measured 1 px at −1 px. Primary, destructive and connected controls used 2 px at −2 px. The selected file took keyboard focus with its inset selection stripe. The lab confirmed modal focus return. In a separate stress check at 752 px with Extra large text, a temporary 180 px scrollport held 304 px of production segments. Tabbing to the last segment scrolled 124 px and exposed its entire focused box. On mounted production targets the folder and pane drop outlines both measured 2 px inset, and the insertion mark measured 2 px. The review includes saved split geometry and paint-only divider edits. These checks cover representative keyboard paths on Windows. [Light keyboard results](after/light/keyboard.json) · [Dark keyboard results](after/dark/keyboard.json)
- **Paint and typography.** The existing matrix passed all 120 combinations, covering four lab themes, five accent choices, two densities and three text sizes. It checked the radius and stroke roles across preferences and every applicable semantic contrast pair. Both Forest candidates remain isolated from production Settings. Ten saved production appearance combinations matched the lab for the existing reference checks. Typography and enlarged-content probes passed in both themes. [Final lab run](lab-delivery.log) · [Semantic contrast pairs](lab-contrast.json) · [Production appearance](appearance.json) · [Light typography](light-typography.json) · [Dark typography](dark-typography.json)
- **Build and regression.** Production build passed. The domain suite, including both foundation tests, passed **34/34** with the canonical Windows temporary path. The deterministic Preset-save regression passed. The production boundary workflow opened the affected real surfaces with disposable data; its success does not close the historical navigation, scoped-search or intermittent Project-card reordering records. [Build](build-final.log) · [Domain](domain-final.log) · [Final foundation and isolation check](foundation-final.log) · [Preset](preset.log) · [Prior regression disposition](../../phase-4c/closure/README.md)

### First runs and qualifications

The initial domain run passed 33/34. The interrupted-rename test and its isolated retry both timed out waiting for the writer's IPC message. Its interception compares path strings: the fixture root used the Windows short TEMP path, while the library uses its canonical path. Running the same assertions with TEMP/TMP resolved to the existing long path passed all 34. No storage logic changed. [First run](domain.log) · [Isolated retry](recovery-retry.log) · [Canonical-path run](domain-canonical-temp.log)

The first production boundary workflow passed. Two later, stricter probe attempts exposed fixture assumptions. Narrowing the app alone did not guarantee overflow in the connected group. An immediate read after a pointer move could precede delivery of the move. The final probe explicitly constrains and restores the group's available width, waits for the split share to change, and still asserts full focused visibility, real drag movement and exact cancellation. [Initial run](production-1.log) · [Scroll precondition](production-2.log) · [Pointer timing](production-3.log) · [Corrected run](production-final.log) · [Final production assertions](production-acceptance.log)

**Deferred.** The two adjacent strokes and rounded facing corners on scoped search remain for Phase 4G or structural review. Segmented controls retain their existing seam construction, square interior ends and current pressed paint. The filled-mode treatment belongs to Phase 4H. Native tooltips remain platform-owned. The original investigation and Phase 4C evidence remain separate.

## Repeat the review

From the standalone directory, build first and choose a fresh output folder. The baseline and review use the same launcher, synthetic library, screenshots and measurement code. The optional `--boundary-baseline` argument skips checks that require the implemented Phase 4D roles and is intended for a Phase 4C build. The comparison script reads the retained `before/dark` and `after/dark` directories.

```powershell
$review = Join-Path $env:TEMP ('itacan-boundary-review-' + [guid]::NewGuid())
npm.cmd run build
node docs/baselines/0.4.0-internal.1/capture.mjs $review --boundaries
node test/design-appearance.desktop.mjs (Join-Path $review 'appearance.json')
node test/design-lab.desktop.mjs (Join-Path $review 'lab') (Join-Path $review 'appearance.json')
node docs/baselines/0.4.0-internal.1/capture.mjs (Join-Path $review 'spacing') --spacing
node docs/baselines/0.4.0-internal.1/capture.mjs (Join-Path $review 'typography') --typography
node test/preset-save.desktop.mjs
```
