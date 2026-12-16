# Project Roadmap

**16 December 2026 · Standalone development build · Local visual review**

[Open the renderer gallery](Review.html) · [Scrub the disclosure](Review.html#motion) · [Read the measurements](evidence/measurements.json) · [Tune the design](../ui.md#adjust-project-roadmap)

Open an ordinary Project. Roadmap is below Tasks. Completed tasks and steps, explicitly finished Plans and saved reports appear without any setup. Use **+** to add a phase, a milestone or a progress report. Expand to see the whole Project. Select a phase name or bar for its work, or **All history** to include the gaps. **Reports** opens the monthly calendar. Select the month heading for the year.

The [investigation](../roadmap-investigation/Findings.md) remains a record of the earlier design. The approved implementation uses RM-09 B and option A for the other nine choices. The subsequent instructions govern the quiet history layout, independent transitions, phase navigation and range selector. Both supplied interactive references were exercised outside this checkout. Only production renderer captures appear in this gallery.

## What changed

| Area | Behavior and source |
|---|---|
| History and access | [Main filtering](../../main/visible-work.cjs) checks live Project roots, strips legacy links and withholds Plan history and lifecycle receipts throughout an active Oath, including fulfillment. [IPC](../../main/app.cjs) rechecks changes of scope during asynchronous replies. [Project history](../../contracts/project-history.cjs) uses recorded civil days, evidence rules, exact occurrence keys and the latest live report for each day. [Work operations](../../renderer/work-operations.js) reuse the current snapshot’s index. Source revisions, fresh reads and scope changes invalidate it. |
| Storage and recovery | [Finish](../../main/plan.cjs) captures the local day and provable owner of each entry. [Roadmap writes](../../main/project-planning.cjs) validate owner, expected items, dates and type within the [library transaction](../../main/work.cjs). One handoff can update two phases atomically. Undo submits just the inverse against those expected items. It preserves independent writes. The superseded editor has been removed. |
| Project dashboard | [Workspace](../../renderer/workspace/workspace.js) selects the third panel. [Panel state](../../renderer/roadmap/panel.js) holds the disclosure, viewport, filter and source return for the visit. [Compact](../../renderer/roadmap/compact.js) chooses five points and up to four recent entries. The collapsed preview and hidden points are inert. Home and Resources retain Progress. |
| History and reports | [History](../../renderer/roadmap/history.js) uses the [native report flow](../../renderer/progress/report.js), exact task and step IDs, and a Project-only view of the selected Plan occurrence. Reports retain the evidence viewer, 0–4 scale, optional reflection, clearing, revision conflict handling and quiet-day creation. [Reporting inventory](../roadmap-investigation/Capabilities.md) |
| Timeline and management | [Timeline](../../renderer/roadmap/timeline.js) uses [civil-day geometry](../../renderer/roadmap/timeline-geometry.js) for the rail, dates, diamonds, bars and day bins. [Editors](../../renderer/roadmap/editors.js) support exact dates, optional ends, finish, handoff and independent achievement. Use a phase menu or milestone detail for a keyboard alternative to dragging. |

**Review choices.** The most recent structure change has a 12-second Undo action, extended while hovered or focused. The structure lives in the library. Undo and disclosure state end with the visit. Eight muted phase colours are shared between the chart and history. The palette resolves collisions in stored order before date sorting and repeats after eight. History initially renders 50 entries. The [adjustment reference](../ui.md#adjust-project-roadmap) locates the controls for geometry, motion, colour, density, collisions and paging.

## Verification

Run from `Itacan` with the installed development dependencies. Use disposable profiles and libraries. On Windows, resolve the long temporary path for the interrupted-writer tests. The settings below affect only this shell.

```powershell
$env:TEMP = node -p "require('fs').realpathSync.native(require('os').tmpdir())"
$env:TMP = $env:TEMP
node scripts/build.mjs
node --test --test-reporter=spec test/*.test.mjs
node test/roadmap-access.desktop.mjs --evidence
node test/roadmap.desktop.mjs --evidence
node test/roadmap-timeline.desktop.mjs --evidence
node test/progress.desktop.mjs
node test/scrollbar-panels.desktop.mjs 1
node --import ./test/hidden-desktop.mjs test/commitments.desktop.mjs
node --import ./test/hidden-desktop.mjs test/calendar-agenda.desktop.mjs
node --import ./test/hidden-desktop.mjs test/desk-sidebar.desktop.mjs
$env:ITACAN_TEST_NATIVE = '1'
node --import ./test/hidden-desktop.mjs test/desktop.mjs
Remove-Item Env:ITACAN_TEST_NATIVE
```

Omit `--evidence` to leave the existing gallery unchanged. The access test uses a transparent nonfocusable surface for the optional capture and hides it again. The last smoke test requires native F11 events and uses the existing transparent-window option.

| Check | Result on Windows |
|---|---|
| Development build and Node suite | Passed. **189 tests**, zero failed or skipped, including [seven history and writer cases](../../test/project-roadmap.test.mjs) and [six geometry and palette cases](../../test/roadmap-timeline.test.mjs). |
| [Quay](../roadmap-investigation/History.md) | Steps on 7 and 8 December, task on 9, report for 10 filed on 16, quiet 11, mixed Plan finished on 12. Fieldwork and Analysis returned **3 and 1**, then **5 and 1** after extending Fieldwork through 12. The union stayed at **5**. Deleting both phases and reopening preserved all five and left tasks, activity, report evidence and Plans unchanged. The unattributable legacy variant returned **4**. A Stockholm completion at 00:15 on 7 December retained day 7 despite a 6 December UTC instant. |
| [Access](../../test/roadmap-access.desktop.mjs) | Passed before, during, after fulfillment and after release. Checked real read, mutation and file responses, stale writes and inverses, modal withdrawal, mixed-Plan subset, restored [Date unknown](evidence/unknown.png) and private legacy IDs. Domain tests cover reassignment, detach, deletion, rename, path reuse, reversal, duplicate records and repeat-hour ordering. |
| [Dashboard and recovery](../../test/roadmap.desktop.mjs) | Passed. Task checks in the mounted Tasks panel populated Recent work immediately. Verified both handoffs, Finish today, independent milestone dates, reopen, confirmed deletion, stale form, unavailable file, retained draft, retry, duplicate submission, Undo and saved data in a new Electron process. Project search, switching, both logging routes and note return restored the selected scope and source. |
| [Layout and motion](Review.html#compact) | At a 1440 px window, Files measured 903.33 × 812 px and the right column 445.66 px wide. Tasks and Roadmap remained 376 and 424 px tall. Eleven samples preserved the starter, label and plus axes and centered the group within 1 px. The real reversal retained the same drawer height across the direction change. Reduced motion gave a zero-second transition. |
| [Dates and gestures](../../test/roadmap-timeline.desktop.mjs) | Passed at 1440 and 380 px. Track edges agreed within 1 px. Range and navigation were level, with 8.50 and 8.17 px clear of the month labels and zero horizontal overflow. Verified a [35-year fit](evidence/long.png), 29 February 1992, October 29–31, [seven colliding targets](evidence/chooser.png), keyboard return, reverse drawing, both grips, bar and target drag, one revision per gesture, Escape, blur, lost capture and Undo. |
| Long history | The domain test indexed 20,002 occurrences across 5,001 days and checked 1,000 intervals. A restarted Electron Project with 20,000 extra recorded tasks opened 50 rows in 36 ms and added the next 50 in 38 ms in the [captured run](evidence/measurements.json). These are local automation observations including activation and locator waits. |
| Progress and scrollbars | Passed the full [reporting and layout suite](../../test/progress.desktop.mjs) including quiet and mixed days, step focus, historical editing, current month, annual keys, Oaths, DST, Plan finish and exit offers, Classic Light and Dark, both densities, Home and Resources. [Scrollbar checks](../../test/scrollbar-panels.desktop.mjs) passed at scale 1, including the stacked Project layout and offset restoration. |
| Other desktop paths | Commitments, Calendar Agenda, desk sidebar and the general offline smoke test passed. The smoke test includes Plan, Progress, Statistics, split editing, presets, task capture and restart. |

## Corrections and limits

- Corrected a desk return that lost the initiating Plan row, a failed-save refresh that discarded the draft, and the handoff checkbox alignment. Retested each. Updated the desk assertion for the existing zero-thickness shared header rule. The interrupted-writer test needed the canonical Windows path. The default hidden wrapper suppresses F11, so the general smoke test used the native option. All listed checks passed after these adjustments.
- [Date unknown](Review.html#history) starts collapsed and belongs only to unfiltered All work. A legacy task route cannot prove ownership. Plans without reliable attribution remain in ordinary permitted Plan history. A previously reached milestone may have no known actual day. Missing sources retain their recorded labels. Indistinguishable completions yield a lower bound.
- Evidence comes from the development renderer with controlled dates and disposable data. Physical touch, screen reader narration, other OS platforms, a complete locale and display-scale matrix and packaged builds were outside this pass. The replay uses sampled frames. The live reversal is measured separately.
- No material product departures identified. The Obsidian prototype and personal libraries were left untouched. No release, publication or push was performed.
