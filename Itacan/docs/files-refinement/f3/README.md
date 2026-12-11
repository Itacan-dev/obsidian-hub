# F3 · Plan relevance and return from the document desk

**Product approved the F3 implementation, visual presentation and reported verification at `4d9f76a39a80de93c35d0c5cc33daaa88c0669a5`.** F3 closes the Files refinement. Implementation `54ac918d442430bd3152e92f7fa356faf3e1c638` applies the one-third compact tree reference to Project and Resource and implements decisions 27C and 28B. The manual icon, typography, spacing and Progress adjustments present during capture were committed separately at consolidation. [Decision register](../decisions.md) · [F2 approval and matched width trial](../f2/README.md) · [Adjustment guide](../../ui.md#adjust-dashboard-files)

Product retained the reference dimensions and trailing placement. The direct icon had about 4 px clearance from Created in the Standard sample. Its proximity to the timestamp and the constrained filename budget remain non-blocking observations.

## What the indicators mean

| What the user sees | When it appears |
| --- | --- |
| Accent Plan icon | An active Plan entry directly names this file or workspace root. In this checkout the existing semantic `panelPlan` assignment draws the official Lucide clipboard-list. The production card and explorer rendered the same SVG drawing. |
| Accent dot | A file contains an unfinished task explicitly in the active Plan. A folder leads to relevant work. The workspace root can also own an unfinished planned task without a file. Completing the task removes its contribution, and reopening it restores that contribution. |
| Ordinary row | The item has no relevant work. A directly included workspace gives no mark to its files by inheritance. A completed task, missing entry, unavailable location, uncommitted draft, scheduled Plan or historical occurrence supplies no file marker. |

Direct membership wins when several reasons apply. `Resources/Research/Papers/Reference notes.md` appears directly planned through both Research and its Forest survey attachment. A Project task at `Papers/Field protocol.md` marks that physical file through either valid doorway. The identically named `Resources/Research/Methods/Papers` stays unmarked until its own document becomes relevant. Detaching a folder ends the Project route and invalidates a Project task's location there. A separate direct Plan entry remains visible through the physical Resource. [Live membership and identity results](changes.json)

The prototype resolves current Plan entries, gives direct membership precedence and projects unfinished work onto its file and ancestors. Its workspace counters can also credit a file's stored intended Project. Standalone's Plan file uses its canonical physical path. Its existing Home card ranking continues to use the physical file owner or the unfinished task owner. Each Files explorer projects that work onto its own current, permitted doorways. The prototype creates an empty marker element in every explorer row. Standalone adds a supplementary element only to relevant rows and appends the reason to the existing accessible description. [Prototype projection](../../../../.obsidian/plugins/hub-project-menu/lib/domain/plan-relevance.js) · [Prototype row rendering](../../../../.obsidian/plugins/hub-project-menu/lib/ui/workspace-explorer.js) · [Standalone ownership](../../design-system.md#dashboard-files-explorer)

## Returning to Files

The desk supplies the active pane's document and logical workspace. Workspace returns to the compact dashboard, opens the saved folder with its existing disclosure, and checks the physical candidate against the fresh listing, permission and read access. A matching file becomes the existing list's selection and range anchor. The list reveals the row. Keyboard focus stays on Workspace.

The 35th transect was selected and revealed at a 755 px vertical offset. Both open branches survived the round trip, and subsequent Plan edits preserved that offset, selection and focus. Last File followed a managed rename. A restored Preset reopened the correct Project doorway and its 234 px rail. A document from the other Papers folder, an externally moved file and an exclusively locked file all gave empty selection. A detached doorway and a missing current directory fell back to their logical workspace roots. During Oath handoff the restricted desk was dismissed and its former selection did not appear in the successor workspace. [Return results](returns.json) · [Permission and handoff results](handoff.json)

## Renderer gallery

Each pair is a capture of the ordinary checkout's production build running in Electron 45.4.1 with a disposable library. Ordinary captures use a 1440 × 1440 viewport at Standard text and Comfortable density. Constrained captures use 460 × 1400, Extra large text and Compact density. The crops show the actual Files panel or document desk.

| View | Classic Light | Classic Dark |
| --- | --- | --- |
| Compact Project, directly included root and four-level branch | [Light](light-project-compact.png) | [Dark](dark-project-compact.png) |
| Expanded Project, direct note, task note and unrelated siblings | [Light](light-project-expanded.png) | [Dark](dark-project-expanded.png) |
| Compact Resource with the same physical attached files | [Light](light-resource-compact.png) | [Dark](dark-resource-compact.png) |
| Expanded Resource, indirect root and file markers | [Light](light-resource-expanded.png) | [Dark](dark-resource-expanded.png) |
| Hovered and marked root folder with its reorder handle | [Light](light-hover-reorder.png) | [Dark](dark-hover-reorder.png) |
| Keyboard focus and full long Markdown filename | [Light](light-focused-file.png) | [Dark](dark-focused-file.png) |
| Two Papers doorways, selected task file and preview | [Light](light-attachment.png) | [Dark](dark-attachment.png) |
| Desk root and rail, active document and planned sibling | [Light](light-desk.png) | [Dark](dark-desk.png) |
| Compact dashboard after returning from that document | [Light](light-returned.png) | [Dark](dark-returned.png) |
| Constrained stack, focused long filename | [Light](light-constrained.png) | [Dark](dark-constrained.png) |
| Same stack, right edge of the horizontally scrolled table | [Light](light-constrained-markers.png) | [Dark](dark-constrained-markers.png) |

## Measurements and adjustment paths

| Measurement | Result on the production renderer |
| --- | --- |
| Compact tree / contents | 291.09 / 582.23 px in an 873.33 px explorer on both dashboards. `--files-compact-tree-share` is one third. |
| Expanded tree / contents / preview | 332.75 / 572.34 / 425.91 px in a 1331 px explorer on both dashboards. The separate `--files-tree-share` and `--files-preview-share` retain the approved 25% and 32%. |
| Marker dimensions and placement | In `renderer/workspace/workspace.css`, `.folder-browser,.desk-rail` own `--files-plan-icon-size` (16 px), `--files-plan-dot-size` (7 px), `--files-plan-gap` (4 px) and `--files-plan-end-inset` (0 px). Tree marks sit before the outer reorder grip. The contents mark sits at the end of the Created cell. Unrelated rows allocate no marker. |
| Ordinary rows | Tree 32 px. Direct, indirect and unrelated contents rows each measured 37.30 px. Modified and Created stayed 120 px each. The glyph and dot use different shapes and the existing theme accents. Chromium exposed the physical path, timestamps and direct or indirect reason on both measured options. |
| Reversible trial | Changing the four marker values to 20 / 9 / 8 / 4 px reached the mounted renderer. The same 291.09 px tree, 32 px tree rows and 120 px date tracks persisted. At that trial size the full timestamp wrapped on marked rows, bringing them to 50.59 px. Removing the overrides restored the reference glyph. |
| Constrained width | All three panes were 383 px wide. The table had 66 px of horizontal travel. The trailing marks remained reachable with zero horizontal overflow on the dashboard itself. Full timestamps use considerable filename space here. Product retained the existing presentation for this batch and recorded a possible later 22B adjustment. |

[Per-capture bounds, colours, accessibility descriptions, reversible values and bundle hashes](visual.json) · [Manual edit points](../../ui.md#adjust-dashboard-files)

## Verification

| Check | Result |
| --- | --- |
| Production build and domain | `npm run build` passed. The focused Plan projection, dated Plan and workspace settings files passed 23 tests. Coverage includes active-only membership, direct precedence, task completion, inaccessible destinations, scope and a single lookup per distinct relevant source. [Projection tests](../../../test/plan-relevance.test.mjs) |
| Live Plan and file operations | Passed addition and removal of files, tasks and workspaces, task completion and reopening, finish, scheduling, activation, replacement and deletion. Keyboard reorder restored the initial root order. Managed file rename, move and delete and a managed rename and move above the attachment updated the correct paths. Mounted desk and dashboard rows retained focus through membership edits. [Results](changes.json) |
| Oath | Both active and fulfilled-but-continuing restrictions denied the unrelated Resource while allowing the Project's attached note. Continue kept the current Plan. Update installed the due successor, retained the original pledge and removed the inaccessible desk. [Results](handoff.json) |
| Return and read availability | Passed current-folder and disclosure restoration, off-screen reveal, same-name and detached paths, managed and external rename, deletion of the active note, and disappearance of the active PDF's directory. Last File and Preset restored the logical doorway. A Windows exclusive read lock suppressed both selection and the marker. Releasing it restored the direct marker on refresh. [Results](returns.json) |
| Retained production workflows | The existing Phase 7.1 Files and preview checks passed, as did deterministic Preset save and retry. The two-pane manuscript fixture exercised 897,196 bytes, cross-pane undo and independent scrolling. Live Preview opened in 440 ms and input reached both mounted panes in 27 ms on this run. [Files and preview](../../phase-7/implementation-7-1/review.mjs) · [Preset](../../../test/preset-save.desktop.mjs) · [Manuscript](../../../test/manuscript.desktop.mjs) |

The four F3 runs reported zero renderer page errors and compared the served app.js, app.css and index.html with the ordinary checkout's production build. To reproduce, build from `Itacan`, then run `node docs/files-refinement/f3/review.mjs` separately with `visual`, `changes`, `returns` and `handoff`. The latter three exercise real commands and route changes. The schedule and Oath fixtures advance the application clock through its normal wake notification. [Renderer driver](review.mjs) · [Interaction checks](interactions.mjs) · [Disposable fixture](fixture.mjs)

**Qualifications.** Keyboard and Chromium accessibility descriptions were verified in the English locale. Narrator spoken wording, hardware assistive technology and other locale-specific timestamp widths remain unverified. Historical navigation position, scoped search, navigation close, intermittent Project-card reordering and compact Plan completion retain their earlier qualifications. F1 and F2 retain the evidence for unaffected interactions and the earlier layout. [F1 record](../f1/README.md) · [F2 record](../f2/README.md) · [Historical qualifications](../../phase-7/closure.md)
