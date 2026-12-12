# CAL-3 verification

**Scope.** Focused verification of `bc2d02bda435aca8d1991d36374c67fb43e6d191` in the ordinary Windows checkout. Node 24.22.1, npm 11.19.1, Electron 45.4.1. Published main and origin/main were checked locally at `4f49aea80b7631f36617f9e250b6f41262750147`. No release-readiness claim follows from these checks.

## Results

| Check | Result and boundary |
| --- | --- |
| Production build | Passed with `npm.cmd run build`. The built renderer contains one native Calendar. The production owner no longer reads a supplied Calendar source. |
| Domain | `npm.cmd test` passed **103/103**, zero skipped. Includes [CAL-1](../../../test/calendar.test.mjs), permissions, moves, attachments, date boundaries and the [updated Agenda cases](../../../test/agenda.test.mjs). An incomplete work read cannot assert emptiness. |
| Appearance laboratory | `npm.cmd run test:design-lab` passed **120 combinations**, keyboard, shared controls, dialog validation, focus, narrow layouts and reversible geometry controls. The dedicated Calendar matrix is separate. |
| Ordinary launcher | [Open Itacan.cmd result](launcher.json) passed with an isolated profile, temporary example library and real system clock. Offline reload, one Calendar, menu order, persisted event after reload, expansion and five destinations passed. No HTTP(S) requests were observed in the monitored run. Sixteen build files retained matching hashes. The launcher and gallery runs served the same app.js, app.css and index.html. |
| Native renderer | [Ordinary Agenda driver](../../../test/calendar-agenda.desktop.mjs) passed all 13 grouped checks with zero renderer errors. [Results](renderer.json) include the 28 capture records, 12 theme, text and density combinations in **both** sizes, geometry, positions and served hashes. Normal motion was observed, interrupted and reversed. Reduced motion settled directly. |
| Event bridge and editor | [Built bridge](../../../test/calendar.desktop.mjs) passed library switching, stale session rejection, cold return, restricted writes and persistence. [CAL-2 controlled entry](../../../test/calendar-editor.desktop.mjs) passed its separate draft, retry, DST, deletion, permission, editor geometry and restart cases. Its in-memory invocation is confined to that regression check. All gallery entries use the ordinary compiled route. |
| Task and Plan regression | [Desktop smoke](../../../test/desktop.mjs) passed through Tasks, Plan, Progress, Statistics, editing, presets, files, capture and restart. [Plan/Oath regression](../../../test/plan-oath.desktop.mjs) passed unreadable work, interruption, fulfillment recovery, Continue across restart, Update to a note-only Plan, rescheduling, same-ID activation, missing sole source and confirmed Break. |
| Portable evidence | [Gallery packer](gallery.mjs) matched every PNG hash to the receipt. [Offline check](check-gallery.mjs) copied only the HTML into a new temporary directory, decoded all 28 images, compared SHA-256, dimensions and file names and verified enlargement, previous, next and Escape. |

## What was exercised

1. **Position and continuity.** Empty, sparse, past-only and dense fixtures. A distant second start separated by nine already-underway all-day records produces the one-commitment fallback. A second nearby reading moves the default by one row. Expansion fits both and collapse restores the measured position. The test rechecks an offset after insertion, keyboard focus after deletion, Back to today, Home return, direct switching, interrupted travel and reversal. Changes to density and text also recalculate the default. The dashboard dimensions stay with their existing owner.
2. **Chronology and selection.** Simultaneous identical titles across all three kinds, date-only and timed deadlines, overdue at the original date, exclusive midnight, overnight and multi-day rows, every occupied event date, edited active, live and historical appointments, never-activated history, original-zone selection and long-title inspection. A row’s full accessible name comes from its permitted representation. A timing-only future appointment does not open Planner.
3. **Owners.** Calendar creation away from Today, empty event clocks, cancel, failed replacement before commit and retry, edit and confirmed delete. Immediate and scheduled Plans, abandoned provisional and uncommitted draft, optional Due, undated and timed tasks, Edit task, completion, reopening and stale deletion. The ordinary task plus keeps Due closed. The ordinary Plan plus retains provisional cleanup.
4. **Updates and access.** Main-process resume with delayed activation, a reverse clock correction, midnight, event expiry, actual renderer deadline timer without an install, Stockholm to New York rendering and back, and a Home preset rename that reconciles activation. Calendar and the Plan panel both showed the new appointment. Menu invalidation on entering an Oath, neutral sibling cards, accessibility snapshots, restricted writes, full event details before and after fulfillment, Continue, deferral, Update and explicit exit. A simulated failed work read removed the list. A successful resume restored it. Existing CAL-1 domain tests cover owner paths, attachments and moves. The renderer matrix does not enumerate every possible filesystem mutation.
5. **Appearance.** Classic Light and Classic Dark at Standard, Large and Extra large with Comfortable and Compact density. The 400 × 800 window exposed a header overflow during development. The shared switcher track can now shrink, leaving the actions visible. The test checks those bounds separately from list overflow and title alignment. Capture 12 extends only the height to 1,500 px for a clean panel capture. Capture 10 temporarily sets the local expanded width cap to `none` and restores it.

## Evidence conditions and test reconciliation

- The [clock fixture](../../phase-7/implementation-7-5/refinement/desktop.mjs) starts the built main process at 10:00 on 10 December 2026 in Stockholm. Renderer time is controlled independently. Resume uses Electron's power event. Renderer travel uses a Chromium time-zone override. Seed records use the real library owners. Selected mutations use the normal preload bridge to isolate refresh behavior. The error cases inject one failed read or replacement into a disposable library. No production renderer source, mock Calendar source or persisted user data is injected into the captures.
- [Phase 6.2](../../phase-6/implementation-6-2/README.md) and the [original investigation](../investigation/Calendar.md) remain historical evidence. Their externally supplied occurrences, disconnected copy, passive rows and prior grouping of timed spans describe those revisions. The old consecutive week reveal and Start rows also belong to earlier revisions. Current tests retain the civil-heading, exclusive-end, elapsed, tie, once-only eligibility and geometry checks against native records. The CAL-1 and CAL-2 drivers now expect native visibility on ordinary Home. The general desktop check exercises Calendar expansion in place of the old week reveal. The typography review points its Calendar numeric check at the time lane. Unrelated historical review scripts were left in their original context.
- An early desktop run timed out looking for the saved reflection after restart. A second fixture store was allowed to write before the edit dialog had closed. The smoke check now waits for that save before creating previous-day activity. Another attempt timed out reordering document tabs. The subsequent complete runs passed, including the final build. No Progress or tab production code changed. Node issued its existing module-type warning while importing renderer JavaScript in the bridge check. Windows Git also reported line-ending normalization warnings.
- CAL-2 approval at `50aec28` covers the supplied Light Edit event capture and the reported verification. The remaining CAL-2 gallery images have no separate Product visual sign-off. The current [CAL-3 choices](README.md#product-review) await review.

## Reproduce from Itacan

Use an isolated temporary output folder. The ordinary renderer check expects the Stockholm fixture zone. The launcher script extends the existing isolated [launcher check](../../icon-refinement/launcher.mjs) in memory and redirects its receipt into that folder. Each run creates fresh identifiers, so the PNG and JSON files from different runs should be kept together.

```powershell
$env:TEMP = node -p "require('node:fs').realpathSync.native(require('node:os').tmpdir())"
$env:TMP = $env:TEMP
$out = Join-Path $env:TEMP ('Itacan-CAL3-' + [guid]::NewGuid())
New-Item -ItemType Directory -Path $out
npm.cmd run build
npm.cmd test
npm.cmd run test:design-lab
node test/calendar.desktop.mjs
node test/calendar-editor.desktop.mjs
node test/calendar-agenda.desktop.mjs $out
node test/plan-oath.desktop.mjs
node test/desktop.mjs
& .\docs\calendar-refinement\cal-3\launcher.ps1 -OutDirectory $out
node docs/calendar-refinement/cal-3/gallery.mjs $out
node docs/calendar-refinement/cal-3/check-gallery.mjs $out
```

With no argument, `check-gallery.mjs` verifies the committed gallery and receipt.
