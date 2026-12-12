# Tasks T0 · Simplified task model

**Product approved · 12 December 2026.** Approval covers the implementation and verification at `54d05afdfdf68e144aa5438d7b2a804dfb45b875`. [Decision 49D](../decisions.md) permanently removes Until and Planned, their times, Window ended and task recurrence. The only task date pairs are Start and Due. Completion and reopening apply to one task. Dedicated Plans still schedule work and Oaths still govern access. The rest of this record describes the verified T0 build. [Subsequent T1 review](../t1/README.md)

The ordinary checkout started at published `48abb3f32ac229158da4da659c4d7a6897dfe672`. The [original comparison](../README.md) was preserved separately at `d49d518`. [Product choices](../decisions.md) and [sequence](../strategy.md) are recorded at `e004c57`. The implementation is `b43eb5e53359b4248840a3341310095a0f3b559e` with renderer tree `44dbf2b4b3772aaa3abe287e9b054b27a6005701`. The development-data clarification and final domain checks at `578c7bf` leave production unchanged.

## Renderer review

These are element captures from the built application, at 1440 × 940, Standard text, Comfortable density, 100% zoom and Windows scale factor 1. The fixture clock starts at 10:00 local on 10 December 2026. The requested T0 scope leaves the current individual importance stripe in In Plan and the native editor fields visible. Collection indicators and the new date/time control await their own batches.

| Surface | Classic Light | Classic Dark |
|---|---|---|
| Add task · 560 × 442 capture | ![Blank Add task, light](light-add.png) | ![Blank Add task, dark](dark-add.png) |
| Edit task · 560 × 500 | ![Configured Edit task, light](light-edit.png) | ![Configured Edit task, dark](dark-edit.png) |
| Tasks · 446 × 377 | ![In Plan, overdue and open tasks, light](light-tasks.png) | ![In Plan, overdue and open tasks, dark](dark-tasks.png) |
| Calendar · 446 × 377 | ![Start and Due entries, light](light-calendar.png) | ![Start and Due entries, dark](dark-calendar.png) |

Dimensions are PNG bounds. Calendar opens at today. The preceding Start on 8 December and overdue Due on 9 December remain reachable by scrolling. The [Light records](light-records.json) and [Dark records](dark-records.json) include all five projected buttons, even those outside the visible crop, along with group membership, before and after records, edits, completion events, permissions, history, restarts and served asset hashes.

## What changed

| Owner | Disposition |
|---|---|
| [Command contract](../../../contracts/work-commands.d.ts) and [task writer](../../../main/tasks.cjs) | Accept title, owner and optional location, completion, ordered steps, Start and Due with optional times, importance and description. Keep identity, missing-source markers, snapshot checks and step identity. Remove extra dates, rule validation, frequency, interval, date shifting, successor construction and linking. Save, desired completion and toggle converge on one task. |
| [Stored work](../../../main/work-format.cjs), [transaction](../../../main/work.cjs) and [sample](../../../examples/Field%20Library/itacan-work.json) | Existing shape checks accept additional properties. New tasks are built from supported inputs. Edits use the existing field assignment. Only seven empty/default obsolete keys left the bundled task. No format change, migration, adapter, version condition or cleanup pass. |
| [Editor](../../../renderer/tasks/task-editor.js), [task face](../../../renderer/tasks/task-face.js) and [icons](../../../renderer/ui/icon-names.mjs) | Four property commands in both windows. Add start date, Add due date, Set importance and Add description become Change start date, Change due date, Change importance and Edit description. Retain the single draft, explicit submission and native controls. Remove the repeat command and its exclusive intent. All 82 other assignments and the pinned offline catalogue are unchanged. |
| [Presentation](../../../renderer/tasks/task-presentation.js) and [lists and context menu](../../../renderer/tasks/tasks.js) | Remove extra date lines, full-label fragments, the Until clock boundary and its exclusive partition. Workspace, active status and Oath filters remain. A completed task stays Completed. Otherwise active Plan and Oath membership precede a future Start. Other tasks are Open. The existing due-time and importance ordering, workspace and due subdivisions and Future and Completed disclosures remain. The Settings grouping check uses the same Open population. Context commands still offer permitted Plan membership, relinking, editing and deletion. |
| [Calendar](../../../renderer/home/calendar.js) | The ordinary task calendar emits only retained Start and Due entries for permitted unfinished work. Keep time sorting, local days, focus return and editor routing. External Agenda, Oath durations and Plan appointments are independent. |
| [Search](../../../renderer/ui/context-search.js), [capture entry](../../../renderer/capture/actions.js) and [multi-item filing](../../../main/capture-state.cjs) | Search matches title or description in scope. Quick Add and single Inbox conversion open the same editor. Batch filing goes through the same writer. No separate temporal or repeat command was found. |
| [Planner](../../../renderer/plan/planner.js), [candidates](../../../renderer/plan/picker.js), [Plan cards](../../../renderer/plan/plan-card.js), [Files relevance](../../../contracts/plan-relevance.cjs) and [Oath scope](../../../contracts/oath-scope.cjs) | Live items resolve by task ID. Detailed live dates come from the shared presenter. Active unfinished work supplies file relevance. The scheduled appointment belongs to its Plan. No conversion of a task date into a Plan. Preserve activation, assignment, filtering, routing and continuing restrictions. |
| [Activity](../../../main/progress.cjs), [report links](../../../renderer/progress/report-card.js), [History](../../../renderer/settings/history.js) and [Statistics](../../../renderer/progress/statistics.js) | Activity records actual completion transitions and annotates reopening. Historical reports and pledges use captured evidence. Live navigation follows identity and permissions. Statistics consumes recorded events. These owners had no need for a task recurrence rule or removed date. |

### Development data and retained evidence

Product confirmed that standalone Itacan has no production users. Disposable standalone data can be reset. Older formats have no compatibility guarantee. The existing load and edit operations can leave unrecognized `until`, `untilTime`, `planned`, `plannedTime`, `repeat`, `interval` and `successor` values on development records. No active task rule interprets those values. The ordinary stale-edit check still compares the opening snapshot. There is no T0 compatibility-only production path.

The fixture includes separate task IDs with the same title, a copied step ID and an old successor reference. None of those similarities causes a merge or another occurrence. The stored snapshots in this review document what happened in this build. They create no future requirement to keep obsolete fields. No real library or Obsidian data was needed.

## Verification

| Check | Result and boundary |
|---|---|
| Production build | Passed. Electron 45.4.1 loaded `build/app`. Each launch compared served JavaScript, CSS and HTML against the build. Both themes have identical hashes. The 27 main files, 8 contracts, 8 sample files and 7 assets matched their build copies byte for byte. The bundled work JSON validated and matched the baseline after removing the seven obsolete keys. No dependency, CSS, launcher or build configuration change. |
| [Domain and foundation tests](../../../test/work.test.mjs) and [command checks](../../../test/commitments.test.mjs) | Final run **86 passed, 0 failed, 0 skipped** on Node 24.22.1. Includes add and edit with discarded inputs, reversed endpoints, orphan times, stale saves, task and step reopening by ID, duplicate desired completion, active priority, sorting, full date labels, next refresh, capture consumption, immutable report and finished Plan evidence. |
| Developer laboratory | Passed 120 appearance combinations and existing shared-control checks. The native number specimen now uses the actual Custom minutes limits of 1–60. No changes to the Oath itself. |
| Initial load and Calendar | Both themes opened six tasks. The formerly expired gauge task appeared in Open and its previous occurrence in Completed. The active Plan task appeared in In Plan. The scheduled visit appeared in Future because of its Start. The overdue row retained its due warning. The five Calendar buttons comprised two Starts and three Dues. No Until or Planned button appeared. Keyboard activation opened the correct overdue task. |
| Ordinary task and draft | Entered a title, step, both dates and times, Must do and description. The face updated before submission. A forced work-file replacement failure left the parsed work record unchanged and the dialog ready to retry. One retry saved exactly one task. Editing cleared both dates and clocks, removed both Calendar entries and moved the task from Future to Open. Space completed and reopened the step and the task. |
| Previously generated work | Edited the existing occurrence, completed, reopened and recompleted it. Task count stayed **7 → 7 → 7** and order stayed fixed. Two completion events remained, the earlier one marked reopened. Its predecessor, original activity and saved Progress evidence remained intact. |
| Other entry points | Quick Add and Inbox each created one task from text using the same four commands. Both consumed their source once. The three newly created records had no discontinued keys. All nine task records, activity, report, history and both Plans compared equal after each of two full process restarts per theme. |
| Attached Resource, Files and Plans | The task opened `Resources/Research/Papers/Methods.md` in the `Projects/Forest survey` desk. In Project Files the indirect marker was present, absent on completion and present again on reopening. Both Plan entries stayed intact. After the Oath ended, advancing across the next assignment archived the original Plan and activated the scheduled Plan with its original entry ID and task reference. |
| Active and fulfilled Oath | A one-minute Regular Oath suppressed Delete in Edit and rejected both deletion of the pledged task and an out-of-scope completion in main. Both denials held after fulfillment while the Oath continued. Explicit End preserved the original pledge in history. |

**Windows test environment.** The default temporary path used an 8.3 alias. Three interrupted-writer tests timed out on the first run (83/86) and reproduced separately. A diagnostic traced a short-path fixture compared with the same full-path rename destination. The normal completion of the child bypassed the requested interruption. Resolving the process-local temp directory through the native filesystem API let those checks interrupt the writer as intended. No test timeout, production behavior or machine setting changed.

### Replay from the ordinary Itacan directory

```powershell
$env:TEMP = node -p "require('node:fs').realpathSync.native(require('node:os').tmpdir())"
$env:TMP = $env:TEMP
npm.cmd run build
npm.cmd test
npm.cmd run test:design-lab
node docs/tasks-refinement/t0/verify.mjs light
node docs/tasks-refinement/t0/verify.mjs dark
```

[Fixture](fixture.mjs) · [Verification driver](verify.mjs) · [Production identity check](../../phase-4h/implementation-review/measure.mjs) · [Manual adjustment paths](../../ui.md#adjust-destination-windows-and-the-live-task-editor). The driver creates a private profile and disposable library, controls civil time, injects one failed write and removes its own temporary directory. Replays replace the review files and generate new IDs. Earlier comparison drivers and historical phase reports describe their original builds. Use the pre-T0 revision for their discontinued commands and observations.

## Limits and next decision

The source audit covered search, context menus, multi-item capture, History and Statistics. This focused run exercised single-item capture, recorded events and snapshots. It did not repeat all those interfaces, the full desktop suite, the everyday launcher, native assistive speech or a platform matrix. [Outstanding post-Phase 7 qualifications](../../post-phase-7/README.md#observations-and-qualifications) carry forward, including navigation position, scoped search, navigation close, intermittent Project reordering and compact Plan completion, prior responsive and accessibility limits, environment and synchronization limits, dependency review and artwork clearance for distribution.

The [document rail fit issue](../comparisons/minimum.png) remains for T1. T2 owns collection treatments including 24D and 45.1B. T3 owns editor refinement and 41D. The [decision register](../decisions.md) identifies obsolete and narrowed options. This branch stops at T0 for Product review. Main and Phase 8 remain untouched.
