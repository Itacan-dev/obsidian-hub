# Phase 4E · Implemented iconography

**2–3 December 2026 · Implementation complete. Product granted final visual approval on 3 December 2026.** Standalone uses one local catalogue, 21 semantic intents, four independent viewport sizes and one proportional stroke. The change covers the existing icon-bearing commands, task properties, object pickers, tree, document rail and Quick Add. Product’s implementation decisions supersede the candidates in the [investigation](../README.md).

![Before and after at native scale in Classic Dark and Classic Light](drawing-comparison.png)

Before is the pre-migration standalone renderer. Dark and Light are the implemented Classic themes. The cells show the actual SVG viewport, or the old button when the glyph was a font character. The enabled Create note example comes from Quick Add. Native-scale inspection shows distinct openings in the note-plus, folder-plus, page-and-pen and repeat drawings. The small cross and chevrons retain clear directional or diagonal strokes. All local drawings use the approved weight. Product accepted the rendered drawings after reviewing the reversible evidence and thirteen review images.

## Final product disposition

Product closed ICON-01 through ICON-06 and the nine action and object decisions below on 3 December 2026. The approval includes the implemented interaction corrections, reversible trials and documented exceptions. The [visual review](#visual-review) indexes all thirteen reviewed images, including the laboratory views and production-detail sheet.

| Decision family | Final disposition |
| --- | --- |
| Add and create | Keep the generic plus for task, project and attachment actions, including Quick Add task. Use note-plus and folder-plus for the corresponding object creation. |
| Append to note | Keep the page-and-pen drawing and existing action label. |
| Remove, delete, dismiss and close | Keep Cancel, remove and delete textual at their existing sites. Preserve the minus/trash distinction for a future authorized consumer. Dialog dismiss and tab close share the cross at their own roles and targets. |
| Rail, panel and disclosure | Keep separate show/hide rail outlines and directional disclosure chevrons. Reserve expand/minimize for authorized panel glyphs. Native summary stays platform-owned. |
| Sort, group and reorder | Keep the opposing sort arrows. Layers remain reserved for an authorized grouping consumer. Plan reorder and music arrows retain their typographic owners. |
| Open, preview and navigate | Keep the open-item arrow and compact period chevrons. Retain the current preview/search compositions, keyboard behavior and accessible period labels. |
| Edit, rename, schedule and priority | Retain existing edit/rename labels and shared calendar, flag, description and recurrence mappings where used. |
| Attach, select, confirm and feedback | Keep existing explicit labels, the attachment action’s plus, native selection and domain feedback. |
| File and folder identity | Keep folder, note and general file drawings. Disclosure conveys expansion independently. |

[Original decision families](../proposals.md#actions-and-objects) · [Implemented mappings](#drawing-and-mapping-owners) · [Reversible proofs](#reversible-proofs)

## Drawing and mapping owners

[Semantic mapping and original local path geometry](../../../renderer/ui/elements.js) · [Four independent sizes and weight](../../../renderer/ui/foundations.css) · [Shared glyph CSS](../../../renderer/ui/shared.css) · [Manual adjustment guide](../../ui.md#adjust-iconography) · [ICON-01–06 registry](../../ui-conventions.md#approved-iconography)

| Role | Intent → drawing | Existing consumers |
| --- | --- | --- |
| Ordinary, 16 px | `add → plus` | Add task, New project, Quick Add task and attach-resource action |
| Ordinary, 16 px | `createNote → notePlus`, `createFolder → folderPlus`, `appendToNote → pagePen` | File creation toolbar and corresponding Quick Add destinations |
| Ordinary, 16 px | `sortFiles → sortArrows` | File sort chooser |
| Ordinary, 16 px | `setDate → calendar`, `importance → flag`, `description → lines`, `recurrence → repeat` | Leading task-property symbols |
| Ordinary, 16 px | `openItem → arrow`, `dismissWindow → close` | Supporting card action and shared dialog close |
| Ordinary, 16 px | `showRail → panelOpen`, `hideRail → panelClose` | Available workspace-rail action, paired with its accessible name |
| Compact, 14 px | `closeDocument → close`, `previousPeriod → left`, `nextPeriod → chevron` | Tab close and year navigation |
| Object, 17 px | `folder → folder`, `note → note`, `file → file` | Tree, document rail, workspace and location pickers. Attachment picker rows use the actual file kind. |
| Disclosure, 14 px | `discloseClosed → chevron`, `discloseOpen → down` | Task properties and custom folder toggles |

ICON-01 and ICON-02 assign size by meaning. Next period and closed disclosure use the same path with independent size owners. Dismiss window and close document share the cross. The validated factory gives an actionable error for an unknown intent or missing drawing. The renderer emits an aria-hidden 24-unit SVG with round caps and joins, currentColor stroke, no fill and proportional scaling. At 2 units the effective measured strokes are 1.333 px at 16, 1.167 px at 14 and 1.417 px at 17.

**Migration.** The old literal 17 px box, 1.65 stroke, tab-specific SVG size, rotated rail button, indexed toolbar mapping, Unicode tree triangles and font-based period arrows have been superseded. The dormant library path, decreasing-line sort and back drawing were removed. The property grid uses intrinsic leading/trailing columns. The tab owner centers the cross. The file toolbar owns its 41 px minimum width. The tree button and period control own their targets independently of the glyph. The period control retains a line-height-based minimum so text enlargement still increases the hit area. Folder objects keep the same drawing when expanded. Each new path is locally authored.

**Scoped exceptions and deferred decisions.** Native checkboxes, select/date/time indicators, summary markers, OS chrome and file pickers retain platform rendering. Editor, PDF, math, artwork, chart and heatmap graphics stay with their respective owners. Reorder ↕ and music ↑/↓ remain typography-owned with existing keyboard actions. Cancel, remove and delete remain independent textual operations. The approved minus/trash distinction, layers for grouping and expand/minimize for panel expansion apply when an authorized icon-bearing consumer exists. Current text-only controls keep their composition. There are no local stroke exceptions or new icon preferences. Both Forest themes remain laboratory candidates. Further button and selection treatments remain deferred.

## Alignment and interaction

Measurements use CSS pixels, 1440 × 900, zoom 100%, DPR 1, Comfortable/Standard and seeded Canopy survey content unless indicated.

| Actual control | Before | Implemented |
| --- | --- | --- |
| Document-tab close | 14 px, center offset (0, −2.09) in 24 × 24 | 14 px, **(0, 0)** in 24 × 24 |
| Dialog close | 17 px in 28 × 28 | 16 px, centered in 28 × 28 |
| Rail toggle | Rotating back, 17 px in 26 × 26 | Distinct panel outlines, 16 px, centered in 26 × 26 |
| Create note/folder and sort | 17 px in 41 × 36 | 16 px in 41 × 36 |
| Task-property row | 17 px leading, 9 px leading gap | 16 px leading, **8 px gap**, 14 px trailing, same 526 × 36 row |
| Ordinary Add task | 102.89 × 36 | 101.89 × 36, 8 px gap. At Extra large the label grows and target reaches 115.69 × 37.05. |
| Year controls | Font glyph in 24 × 24.19 at Standard | Centered 14 px SVG in 24 × 24.19. Target grows to 24 × 29.03 at Extra large. |
| Tree disclosure and capture tile | Typography-based disclosure in 36 × 36, capture target approximately 167 × 66 | Centered 14 px disclosure in 36 × 36, new 16 px capture drawing in 166.67 × 66 |
| Native checkbox and functional divider | 24 × 24 label and 5 px resize region | Retained under their existing owners |

The production run activated period navigation with keyboard and pointer and checked the upper-bound disabled state. It exercised both rail states, expanded and collapsed folders, selected descending and ascending order via the toolbar and verified the first listed folder in each state, created a folder and note, closed a document tab by keyboard, and appended text to an existing note through Quick Add. The probe checked the saved file contents. It opened task properties by pointer and keyboard, checked automatic collapse when another property opened, changed the task’s location to Samples, saved and reopened the editor. The location identity survived both the label change and reload. The file-specific tab close, rail, period and file-tool names are recorded through Chromium’s accessibility tree. [Before measurements](before/dark/measurements.json) · [Implemented dark measurements](approved/dark/measurements.json) · [Light measurements](approved/light/measurements.json)

## Reversible proofs

CSS trials changed the neutral role on the disposable production root and removed the override in a finally block. The ordinary commands retained approved padding and 8 px label gaps. Intrinsically sized labeled commands can change width by the drawing delta. Protected icon-only controls retain their full target. Source trials rebuilt an isolated copy with a one-entry edit, exercised the real actions, discarded the copy and rendered the restored production bundle.

| Owner | Temporary edit and observed scope | Independence and restoration |
| --- | --- | --- |
| Command size | 16 → 14 on Home add, sort, leading property and dialog close | Other mounted roles retained their viewports. Protected sizes and labels persisted. Restored to 16. |
| Compact size | 14 → 12 on tab close and year navigation | Target and tab centering persisted. The lab separately measured disclosure at 14 during this edit. Restored to 14. |
| Object size | 17 → 15 on task location, picker, folder, note and general file | Command/disclosure viewports stayed stable. Shared row hit behavior and text metrics persisted. Restored to 17. |
| Disclosure size | 14 → 12 on property and tree controls | Compact and object sizes persisted. The tree hit target remained 36 × 36. Restored to 14. |
| Shared stroke | 2 → 1.65 at all four roles | Viewport, target, font, gap, focus width and captured native/data/resize styles stayed stable. Stroke followed the actual transform. Restored to 2. |
| Intent mapping | `discloseClosed` temporarily used the left chevron | Both closed task/tree cases changed. Next period kept its right chevron. Names, keyboard operation and target sizes survived. [Comparison](mapping/comparison.json) |
| Drawing | Both arms of the cross temporarily extended by one grid unit at each end | Dismiss window and close document both changed. Unrelated paths and original viewports persisted. [Comparison](drawing/comparison.json) · [Restored render](restored/dark/measurements.json) |

The [dark production record](approved/dark/measurements.json) includes before/during/restored values, unrelated consumers and native-widget, divider and chart observations for 28 CSS trials. The mapping and drawing trials compare all 28 observed uses. [Final source trial log](reversible-reviewed.log)

## Visual review

| Production surface | Capture |
| --- | --- |
| Populated Home | [Classic Dark](approved/dark/home.png) · [Classic Light](approved/light/home.png) |
| File tools and document desk | [Project workspace](approved/dark/project.png) · [Desk](approved/dark/desk.png) · [Expanded and collapsed tree folders](approved/dark/tree.png) |
| Task editing | [Closed properties](approved/dark/task.png) · [Expanded date property](approved/dark/expanded.png) |
| Capture and navigation | [Quick Add](approved/dark/quick-add.png) · [Compact year controls](approved/dark/period.png) · [Narrow Extra large keyboard focus](approved/dark/narrow-focus.png) |
| Laboratory | [Classic Light](lab-light.png) · [Classic Dark](lab-dark.png) · [Real composite consumers](production-details.png) |

The Components → Iconography specimen uses the production button and SVG factory. It reports viewport, transformed path size, authored and effective stroke, target and applicable label gap. Its optional overlay distinguishes the SVG, content slot and target. The destructive-confirmation action opens the actual dialog. The expandable production captures show structures whose full composition remains feature-owned. Instrumentation stays in the development bundle.

## Verification and limitations

- Production build passed. Domain/foundation tests passed **34/34** and the final foundation/isolation rerun passed **2/2**. The deterministic Preset-save regression passed. [Domain](domain.log) · [Foundation](foundation-final.log) · [Preset](preset.log)
- The full laboratory passed **120 appearance combinations** and compared control paint and sizing against ten real production snapshots. Both Classic themes exercised all six density/text combinations with default and Blue accent in production. The hovered Add task path matched the component’s accent foreground in each of the 24 samples. Focus, disabled, pressed, primary, supporting and ordinary treatments use existing semantic roles. [Lab results](lab-final.log) · [Production appearance](appearance.json) · [Contrast matrix](regression/contrast.json)
- Production typography measured 138 light and 54 dark role samples. Compared with Phase 4D, all computed font metrics matched. The six period-button font-face observations became empty because those controls now render SVG. The year text still scales. [Light typography](regression/typography-light-type.json) · [Dark typography](regression/typography-dark-type.json)
- Spacing verification passed 108 light and 18 dark dashboard measurements, plus 36 modal measurements per theme. The boundary workflow passed for both Classic themes, covering keyboard focus, separators, resize behavior and restored boundary adjustments. [Spacing log](spacing.log) · [Light geometry](regression/spacing-light-geometry.json) · [Dark boundary adjustments](regression/final-boundaries-dark-adjustments.json) · [Keyboard evidence](regression/final-boundaries-light-keyboard.json)
- The existing desktop suite stopped at the previously recorded scoped-search timeout waiting for the Session.md result containing “Undo after remount”. Later steps in that suite were unverified by this run. The independent icon workflow passed its affected operations. [Current failure](desktop.log) · [Prior baseline](../../baselines/0.4.0-internal.1/README.md) · [Production assertions](interaction-final.log)
- The first reversible tree trial found an unintended 38 → 36 px width change. The tree owner now holds its baseline 36 px target during that edit and centers the smaller drawing. Subsequent production trials passed. The pre-change renderer ran from a separate build copy, with a canonical Windows path for the final matched run. [First failure](approved-1.log) · [Baseline run](baseline-final.log) · [Final production run](production-final.log)

These checks cover representative Windows Electron rendering and Chromium accessibility-tree semantics. Platform-native ink, assistive-technology speech and other operating systems were outside this visual review.

## Repeat the implementation checks

From the repository root, run `npm run build`, then `node docs/baselines/0.4.0-internal.1/capture.mjs docs/phase-4e/implementation-review --icons` and `node test/icon-source-trials.mjs`. The latter runs isolated temporary builds. The retained before measurements and native-scale source crops come from the pre-change renderer using the same fixture. To repeat that side with a saved old bundle, set `ITACAN_ICON_APP` to its canonical absolute directory and `ITACAN_ICON_TRIAL` to `before` for the capture invocation. Rebuild the comparison and consumer crops with `python docs/phase-4e/implementation-review/sheets.py`. Run `npm run test:design-lab` for the appearance matrix. Setting `ITACAN_ICON_EVIDENCE` to the review directory also records the two laboratory screenshots.
