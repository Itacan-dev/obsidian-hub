# CAL-4 verification

**Reviewed build** `bfd42456d7955963fa9981fd447eab2060226e12` on `implementation/calendar-refinement`. Windows, Node 24.22.1 and Electron 45.4.1. The ordinary checkout retained the existing unrelated image change. Local main and origin/main remained at `4f49aea80b7631f36617f9e250b6f41262750147`.

[Review and measurements](README.md) · [Offline gallery](gallery.html) · [Renderer receipt](renderer.json) · [Launcher receipt](launcher.json)

## Results

| Check | Result |
| --- | --- |
| Production build | Passed. The compiled renderer, the review sessions and the ordinary launcher agreed on the SHA-256 values of app.js, app.css and index.html. |
| Complete domain suite | **105 passed**, zero failed, skipped or cancelled. [Civil checks](../../../test/agenda.test.mjs) cover four, five and six weeks, leap February, short months, December and January, clock-change dates and the civil range limits. |
| Appearance laboratory | **120 combinations passed**, including theme stability, keyboard operation, validation, focus, narrow layouts and reversible shared dimensions. |
| [Month navigator](../../../test/calendar-month.desktop.mjs) | All **11 grouped checks** passed across six scenarios with zero renderer errors. [Receipt](renderer.json) includes the names, 12 setting combinations, measurements at wide, threshold, stacked closed and stacked open sizes, two dense defaults, motion observation, trial results and all 18 PNG hashes. |
| [CAL-3 Agenda](../../../test/calendar-agenda.desktop.mjs) | All **13 grouped checks** passed again, including empty and dense defaults, one-commitment fallback, creation, event failure and retry, provisional Plans, optional Due, row routing, same-ID history, original assignment zones, clock refresh, motion, panel switching, Oath actions and release. The prior gallery is unchanged. |
| [Library bridge](../../../test/calendar.desktop.mjs) and [CAL-2 editor](../../../test/calendar-editor.desktop.mjs) | Passed. Covered persistent identity, switching, stale session rejection, restricted reads and denied writes, native fields, repeated and missing hours, mode changes, retry and lost acknowledgments, deletion, focus, geometry, permission withdrawal and restart. The dedicated editor regression uses its existing controlled entry. The review images use the ordinary Home route. |
| [Open Itacan.cmd](launcher.ps1) | Passed in a fresh profile and temporary example library on the actual clock. Verified offline reload, one Calendar, creation menu order, persisted event, occupied Today, independent next month, Back to today, five destinations and collapse. No HTTP(S) requests observed in the monitored interval. Sixteen build files retained matching hashes and the Lucide license was present. |
| [Gallery packer](gallery.mjs) and [independent offline reader](../cal-3/check-gallery.mjs) | Passed both in the output directory and against the review copy. The reader loads the HTML alone in a separate temporary directory, goes offline and reloads. All **18** embedded PNGs decoded. File names, dimensions and SHA-256 values matched. Enlargement, next, previous, download file names and Escape passed. |

## Focused renderer coverage

1. **Chronology.** The same Agenda jumped before the earliest entry, into an occupied day, to an empty date between records, over New Year, to the final entry and beyond it into an empty four-week month. The checks counted at most one supplement, replaced it, scrolled away, promoted it with an authoritative insert, verified the unchanged work revision after navigation and checked a new event's Today default.
2. **Continuity.** Independent month browsing survived refresh, resizing and earlier insertion. Both wheel movement and a date jump resumed following. Expansion, collapse, destination switching, Home reset, reduced motion and a normal-motion reversal passed. The dense test measured the second upcoming row's bottom at 780.61 of 781 px wide and 535.61 of 536 px stacked. Selecting Today reached the heading. Back to today restored the calculated offset.
3. **Occupancy.** The fixture exercised empty Today, Start only, provisional abandonment, uncommitted drafts, Task completion and reopening, Due removal, overnight and multi-day events, exclusive midnight, edit and deletion. It distinguished the history key from the live key after rescheduling the same Plan. Device midnight and a renderer-zone change between Stockholm and New York changed the appropriate dates. The list and grid recovered after an injected failed read. A new library showed only its own marker and rejected the old session.
4. **Permissions.** Before the Oath, the fixture marked December 9, 10, 13, 14 and 17. Active and fulfilled-but-continuing scope left 10, 14 and 17. The last of these held a timing-only appointment. Continue deferred the first handoff. Update changed the permitted set to 10, 13 and 17. Explicit release restored all five. Assertions cover the panel DOM, accessibility snapshot, date labels, absence of date tooltips and focus. See capture 13.
5. **Fit and input.** Both Classic themes, three text sizes and two densities passed. Each row of the matrix checks the first fitting width and the pixel below it, header actions, date targets, weekday fit, title space, statuses, horizontal overflow, disclosure continuity and restoration. Independent keyboard checks covered focus across months, week edges, leap-day clamping, Tab entry, activation, disclosure, hidden controls and a short scrollable grid. The two saved visual trials ran with temporary local CSS overrides and restored the measured baseline exactly.

## Conditions and qualifications

- The [shared test driver](../../../test/calendar-driver.mjs) uses the [existing controlled desktop setup](../../phase-7/implementation-7-5/refinement/desktop.mjs). Each scenario starts with disposable real library data, a separate profile and the ordinary compiled Home renderer offline. Initial time is 10:00 on 10 December 2026 in Stockholm. Main and renderer clocks can be advanced together. Travel uses the Chromium renderer override. Scope and record changes use real commands. The failed-read case injects one file read error only into the disposable session.
- The narrow matrix measures a 400 × 800 window. Captures 14–16 use the same width with a taller window to show the full panel clear of the dashboard's sticky controls. A separate local height constraint tests the half-height safety limit. Captures 17 and 18 are the only visual overrides. Measurements are specific to this environment, English labels and 100% zoom. Accessibility checks use keyboard operation, DOM and browser accessibility snapshots. No separate assistive-technology or multilingual review was performed.
- During development, the unavailable message initially appeared outside the Agenda. A density change could also move an aligned date into the preceding group, and header wrapping during independent browsing could move a dense list by 40 px. The final implementation keeps the message in the list, preserves aligned headings and ignores that automatic reflow as a navigation command. The focused and Agenda reruns passed.
- The [CAL-3 qualifications](../cal-3/verification.md) carry forward. The earlier full desktop run encountered an intermittent document-tab reordering timeout. An earlier Progress restart check needed a fixture save to settle before another write. Later passes do not establish permanent resolution. The unrelated broad desktop and Plan/Oath suites use their existing CAL-3 evidence. The Calendar-specific Oath cases were rerun here. The bridge emitted the existing Node module-type warning and Windows Git reported line-ending normalization warnings.
- CAL-2 Product visual approval remains limited to the supplied Light Edit event capture and the reported verification. CAL-3 approval covers all 28 reviewed captures and the accepted timing-only routing limit. Historical evidence retains its original scope. CAL-4 awaits Product review. These results confer no closure or publication approval.

## Reproduce from Itacan

Use the Stockholm device zone for the fixture. The launcher check extends the existing isolated [launcher harness](../../icon-refinement/launcher.mjs) in memory. Keep the receipt and captures from a single run together.

```powershell
$env:TEMP = node -p "require('node:fs').realpathSync.native(require('node:os').tmpdir())"
$env:TMP = $env:TEMP
$out = Join-Path $env:TEMP ('Itacan-CAL4-' + [guid]::NewGuid())
New-Item -ItemType Directory -Path $out
npm.cmd run build
npm.cmd test
npm.cmd run test:design-lab
node test/calendar.desktop.mjs
node test/calendar-editor.desktop.mjs
node test/calendar-agenda.desktop.mjs
node test/calendar-month.desktop.mjs $out
& .\docs\calendar-refinement\cal-4\launcher.ps1 -OutDirectory $out
node docs/calendar-refinement/cal-4/gallery.mjs $out
node docs/calendar-refinement/cal-3/check-gallery.mjs $out
node docs/calendar-refinement/cal-3/check-gallery.mjs docs/calendar-refinement/cal-4
```
