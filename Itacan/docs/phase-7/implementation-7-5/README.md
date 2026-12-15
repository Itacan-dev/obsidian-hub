# Phase 7.5 · Progress reports

The [monthly Progress amendment](../../monthly-progress/README.md) supersedes the original compact range and manual entry rules. The evidence below retains the Phase 7.5 results.

## Final Product approval

Product approved the report editor, viewer, offer behavior and reference dimensions. The final refinement promotes the right-aligned date and keeps the reflection editable at zero. In both Classic themes the date measured 16 px at weight 700 and ended flush with its title region. A reversible local trial reached 21 px. All five ratings toggled to unset with the reflection intact. Cancel preserved the saved row. Explicit Save persisted zero, an unrated reflection and finally removal of the emptied row. Historical evidence matched throughout the edit and the date chooser opened the requested day. [Light viewer](refinement/light-viewer.png) · [Dark viewer](refinement/dark-viewer.png) · [Light zero rating](refinement/light-zero.png) · [Dark zero rating](refinement/dark-zero.png) · [Measurements](refinement/results.json) · [Focused driver](refinement/review.mjs)

The following implementation record, sixteen original screenshots and original workflow driver describe commit `3f5f896`. The final four captures and focused driver above describe `c342d84`.

**Ready for Product review.** Creating, editing and reading a Progress Report now share the workspace identity, rating and recorded-work presentation. Editing an earlier day changes the authored rating or reflection while preserving its saved evidence. The Phase 7.4 final approval is recorded separately at `f9f6e2b`. [D3 specification](../../phase-5/reconciliation/product-specification.md#d3-progress-report-creationeditview) · [Consumer audit](../consumer-audit.md#progress-report-creation-editing-and-viewing) · [Convention registry](../../ui-conventions.md#phase-75--progress-reports)

## Production screenshots

Each pair comes from the same ordinary production build and disposable library. Ordinary views use 1200 × 850, Comfortable density and Standard text. Constrained views use 540 × 610, Compact density and Extra large text.

| Presentation | Classic Light | Classic Dark |
| --- | --- | --- |
| New report with two eligible workspaces and a local draft | [Light creation](light-creation.png) | [Dark creation](dark-creation.png) |
| Editing a saved report with independent workspace disclosures | [Light editor](light-editing.png) | [Dark editor](dark-editing.png) |
| Whole-day viewer with explicit zero, unrated reflections and an evidence-free saved row | [Light viewer](light-viewer.png) | [Dark viewer](dark-viewer.png) |
| Expanded Task progress and File and workspace activity | [Light recorded work](light-recorded-work.png) | [Dark recorded work](dark-recorded-work.png) |
| Conditional close offer after reading a PDF | [Light empty offer](light-empty-offer.png) | [Dark empty offer](dark-empty-offer.png) |
| Archived Marsh survey with a live replacement at the same path | [Light archive](light-archive.png) | [Dark archive](dark-archive.png) |
| Constrained editor with substantial expanded evidence | [Light constrained editor](light-constrained-editor.png) | [Dark constrained editor](dark-constrained-editor.png) |
| Constrained viewer with substantial expanded evidence | [Light constrained viewer](light-constrained-viewer.png) | [Dark constrained viewer](dark-constrained-viewer.png) |

## Interaction and ownership

The Hub editor opens its first workspace, allows several cards to stay open, toggles the active rating back to unset and retains the reflection at zero. Its viewer uses a full local date, square workspace artwork, a rating at the trailing edge, Markdown reflection and **View work done**. Standalone now uses that composition in both windows. The date chooser remains available from the Progress plus and Log progress. Tabs, Space and Enter operate the native disclosures and choices. Cancelling leaves the saved report intact. A date change with pending edits requires the existing discard decision. [Hub editor](../../../../.obsidian/plugins/hub-project-menu/lib/ui/progress-editor.js) · [Hub identity](../../../../.obsidian/plugins/hub-project-menu/lib/ui/report-workspace-header.js) · [Hub viewer and evidence](../../../../.obsidian/plugins/hub-project-menu/lib/ui/daily-report.js) · [Standalone report editor and viewer](../../../renderer/progress/report.js)

The card resolves live names, Project categories and Resource art through the existing library owners. The writer retains the category ID and label when a managed removal archives a Project report. An archived card can use that category’s available art and its captured label. The fixture’s former Marsh survey shows **Field studies**. Its same-path replacement shows **Conservation**. Older archives without category metadata use the generic Project identity. Archived Markdown keeps its text and web links. Workspace-relative links and embedded images require a live workspace so they cannot silently open replacement content. Research and a coexisting physical Literature folder produce separate cards. [Shared report card](../../../renderer/progress/report-card.js) · [Workspace artwork](../../../renderer/workspace/artwork.js)

A library session tracks visits for the conditional close and explicit Finish Plan offers. New automatic rows require a recorded task, step, document or workspace operation on the selected day. Existing live reports stay eligible even with an empty snapshot. The editor prioritizes the current workspace when it qualifies. A workspace heatmap opens the scoped day, Home opens the whole day, and an annual list row opens its own live editor or archived viewer. The close offer retains its pending-workspace scope and its Keep working and Close without reporting choices. The report-only workspace picker and embedded Plan have been retired. [Activity eligibility](../../../contracts/report-evidence.cjs) · [Report projection](../../../renderer/progress/report-projection.js) · [Progress entry points](../../../renderer/progress/panel.js)

## Historical integrity and integration checks

- **Saved evidence.** The fixture saved a task, a step and the creation of `Gauge notebook.md`. The task was subsequently reopened and the file moved to `Resources/Research/Water-level archive.md`. Editing the historical rating from zero to three and changing its reflection preserved the complete evidence array and creation timestamp. The viewer retained the original title and opened the moved document through its current route. The before/after arrays and their matching SHA-256 digests are retained in the receipt. An independent writer test also reassigns the task to another workspace and checks a legacy report whose evidence field is absent. [Renderer receipt](results.json) · [Writer regressions](../../../test/work.test.mjs)
- **Today and backfill.** Saving two workspaces took the rolling Home count from 12 to 14. A later real document creation took the Project’s evidence count from three to four. Editing its rating moved the day’s intensity from level 2 to 4 and its count stayed at 14. Backfill used the recorded completion and creation of a chart that was later moved. Saving zero produced a selectable level-0 square and a fifteenth report. Toggling zero off, saving a reflection, then clearing it removed the row and returned the count to 14. The check covered the Home and Research grids and annual lists. [Workflow assertions](workflows.mjs)
- **Guarded writes.** Choosing Keep my draft after a competing saved revision required a second Save. With the disposable work file temporarily unavailable, Save displayed its recovery message and kept the editable draft. Restoring the file allowed retry. The transaction continues to enforce access, one entry per workspace, expected revisions and all-or-nothing multi-workspace saves. [Report writer](../../../main/progress.cjs) · [Transaction tests](../../../test/work.test.mjs)
- **Offers and permissions.** Reading two PDF pages made the close offer appropriate with zero eligible rows. Keep working returned to the library. Closing without reporting completed the close. A Plan alone produced no offer. An explicit Finish from the dashboard after a visit opened the editor. Finishing in Planner after a visit alone opened the empty report. Both active and fulfilled-but-continuing Oaths restricted cards and writes to the pledged Project. Edits there succeeded, out-of-scope writes were rejected, and the moved file’s evidence stayed readable without an out-of-scope navigation command. [Fixture operations](fixture.mjs) · [Offer and Oath checks](workflows.mjs)

## Geometry and manual adjustment

| Arrangement | Window, CSS px | Visible body height, CSS px | Body behavior |
| --- | ---: | ---: | --- |
| Empty close offer | 720 × 263.2 | 66.8 | Fits its message |
| New report, two open cards | 720 × 674.7 | 478.3 | Fits both drafts |
| Three-card viewer | 720 × 674.2 | 477.8 | Fits all three reflections |
| Viewer with recorded work open | 720 × 722.5 | 526.2 | Scrolls through 650 px |
| Constrained editor / viewer | 508 × 518.5 | 324.8 | Scrolls through 6,007 / 6,313 px |

Both themes produced the same dimensions. The long day contained seven workspaces, 32 task completions, 32 step completions and seven file events. Opening the long collection allowed the body to reach its last row while the header and footer retained their rectangles. Measured horizontal overflow was zero throughout. The driver found no nested vertical evidence scroller. The reflection retains its native editing scroll and vertical resize. [Complete rectangles, scroll extents and ratings](results.json)

The reversible trial changed the report width from 720 to 656 px, artwork from 36 to 46 px, inset from 16 to 11 px, inter-card gap from 12 to 17 px, section gap from 10 to 13 px and event padding from 5 to 8 px. The five 130.4 × 32.2 px choices became five 116.6 × 42 px choices. The reflection grew from 60 to 82 px. Removing the overrides restored the original measurement. These are local adjustment paths and implementation reference values for review. [Manual guide](../../ui.md#adjust-progress-reports) · [Report CSS](../../../renderer/progress/progress.css)

## Verification and qualifications

The production build and all 81 domain and foundation tests passed. The focused offline Electron 45.4.1 run checked the served HTML, CSS and JavaScript against the ordinary build, captured all sixteen screens and recorded zero renderer exceptions. Reproduce the report proof with `npm.cmd run build` followed by `node docs/phase-7/implementation-7-5/review.mjs`. Its profiles, libraries, clock changes and file-failure injection are disposable. [Driver](review.mjs) · [Build hashes and results](results.json)

The existing offline desktop workflow also passed against the final build, including reports, Statistics, Plans, split editing, Presets, files, capture and restart. It measured 29 ms to open Progress. One intermediate run timed out following a Markdown link after restoring a reading-position Preset. The check now waits for the restored single pane and its saved scroll position before following the link. The final run reached the destination heading. The document preview implementation matches the Phase 7.4 revision. [Desktop workflow](../../../test/desktop.mjs)

Older activity can lack a reopening date, original route, stable task ID or evidence snapshot. An undated legacy reopening cannot establish a prior day’s completion for a new backfill. The viewer identifies an absent snapshot and keeps captured text readable. A source command needs a stable task identity or an unambiguous corresponding live activity record and an allowed route. The library cannot establish the identity of an externally replaced file solely from its pathname.

The prior compact Plan completion timeout and horizontal-scroll observation, historical navigation position, scoped search, navigation close and intermittent Project reordering qualifications carry forward. Physical touch, other operating systems and spoken Narrator output retain their prior verification limits. Constrained Extra large action-tile label wrapping remains recorded for TYPO-08. Prototype artwork redistribution still requires clearance or replacement before public distribution. Product review of the report presentation is the remaining batch decision. [Phase 7.4 qualifications](../implementation-7-4/refinement/README.md) · [Phase 6 release qualifications](../../phase-6/README.md#source-acceptance-and-retained-qualifications)
