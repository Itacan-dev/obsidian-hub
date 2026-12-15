# Task locations in standalone Itacan

**15 December 2026 · Local implementation · R0–R4 complete**

[Illustrated renderer review](Review.html) · [Approved decisions](../Decisions.md) · [Regression log](evidence/regressions.json) · [Raw timings](evidence/performance.json)

On Home, a pair of tasks using one file now both say **Canopy.md**. Two separate drawings called Structure show **East › … › Structure** and **West › … › Structure**. Hovering over the first reveals Forest survey. Inside that Project the preview uses the same space for Drawings. Open **Show full location** from the row menu for every name in the path.

The changes repair two stale controls as well. After a managed rename, the existing workspace now shows and opens the new file. After a Resource detachment, Home immediately offers Relink for the affected Project task. The Resource task still opens its source.

## Decisions

| Approval | Implemented behaviour and evidence |
| --- | --- |
| AR-01 | Show the primary name at rest. For an unambiguous workspace root already established by the host or heading, retain the complete description on the task title and omit the repeated line. [Home](evidence/light-home.png) |
| AR-02 · D1B | Compare distinct exact logical owner and physical source tuples, including missing fields. Count a repeated association once. Ownership can distinguish two tasks on one physical Methods.md. [Expanded Home](evidence/light-home-wide.png) |
| AR-03 | Compare the permitted rows of one actual Tasks collection, including rows below the fold. Plan copies, other panels, current document and transition snapshots supply no competitors. [Panel tests](../../../test/task-association.desktop.mjs) |
| AR-04 | Closed Future and Completed supply no competitors. Opening either adds its rows and updates the existing peers. Closing it reverses the change. [Future](evidence/dark-future.png) · [Completed](evidence/dark-completed.png) |
| AR-05 · D2A | Distinct real workspace headings remain context when scrolled away. Identical headings, Due groups, Oath and unheaded occurrences get no owner credit. Repeated associations consider every conflicting occurrence. [Grouped Home](evidence/light-grouped.png) |
| AR-06 · R-A | After required ownership distinctions, try the actual immediate parent, then the fewest useful ordered ancestors against all relevant peers. Alpha/Beta and Beta/Alpha need just Beta and Alpha. A gap means one or more internal names were omitted. [Eight maps and reversed parents](evidence/light-exceptional.png) |
| D3B | Compare names using NFKC, locale-independent lowercasing and trimmed, collapsed whitespace. Preserve original Unicode, punctuation, accents, case and extensions. A literal chevron gets quotation marks if it would otherwise impersonate a separator. [Selector tests](../../../test/task-association.test.mjs) |
| D4B | Keep Location unavailable and separate Relink. Only use permitted remembered context. Distinguish missing owner, missing source and both in the complete description. A surviving live destination retains its action. [Outer and Inner](evidence/dark-exceptions.png) |
| Modified D5B | Wrap essential context. All eight Map.md associations need four persistent names. Only a remaining collision of complete typed locations gets a locally ordered numerical cue, separate from the destination. Ordinary and full-width Minutes.md demonstrate that case. No number follows from the preview cap. [Before](evidence/before-light-exceptional.png) · [After](evidence/light-exceptional.png) |
| AR-07 · D6B · R-B | Reserve the primary and distinguishing names, then add an unestablished owner, attached Resource and nearest useful ancestors in that order. Restore route order, cap at three names and omit redundant previews. Mouse and keyboard use the same anchored surface. [Home mouse](evidence/light-preview.png) · [Home keyboard](evidence/light-keyboard.png) · [Project](evidence/light-workspace-preview.png) |
| AR-08 · D6B | Keep the single destination action, note semantics, complete accessible description, permission checks and existing repair. No competing native title. Shift+F10 or right-click offers a selectable, wrapping, read-only dialog. Coarse pointers also get an in-panel command. [Detail](evidence/light-detail.png) · [Touch](evidence/dark-touch.png) |
| AR-09 | Refresh after committed changes to records, time, grouping, permissions and membership. Update a retained route without replacing its source button. Preserve native disclosures, description, steps, pending state, focus and scroll anchors. [Committed update tests](../../../test/task-association-repair.desktop.mjs) |
| AR-10 | Home, Project and Resource opt in for compact and expanded collections. Desk retains compact presentation in ordinary and vertically expanded rails. Home excludes In Plan. Workspace priority remains. Executing Plan, Planner, Add to Plan, Oath, Add/Edit, capture, Calendar, search and historical projections keep their existing treatment. [Consumer inventory](../Architecture.md) |

## Implementation

- **R0.** Reconciled all 81 [investigation input fingerprints](../evidence/sources.json) before implementation. The starting point included working edits on `implementation/global-checkboxes` at `8ddb710`. The [approval register](../Decisions.md) supersedes the earlier numerical fallback example. [association.js](../../../renderer/tasks/association.js) is pure. Comparison strings are never used as navigation paths, IDs or permission keys.
- **R1.** The [workspace](../../../renderer/workspace/workspace.js) refreshes bound records when a committed file operation reuses its tree. [Home](../../../renderer/home/home.js) responds to attachment and relink changes. Checks exercise the still-mounted screen and the actual destination. Attaching again does not silently repair a missing record.
- **R2.** [taskPanel](../../../renderer/tasks/tasks.js) uses the existing [eligibility and partition logic](../../../renderer/tasks/task-presentation.js) and native open state. It reconciles by task ID and checks the captured record and face inputs before retaining controls. It handles multiple rewritten records in one refresh. An unchanged peer keeps its source and action. The [Desk](../../../renderer/workspace/desk.js) supplies the logical workspace. [Work installation](../../../renderer/app.js) observes effective commitment transitions, including an Oath status change with the same ID.
- **R3.** [The shared face](../../../renderer/tasks/task-face.js) accepts explicitly selected route tokens. [Task CSS](../../../renderer/tasks/tasks.css) keeps metadata type, existing chevrons, theme paint and insets. [Panel inspection](../../../renderer/tasks/location-detail.js) manages mouse dwell, focus-visible disclosure, pointer crossing, Escape, scrolling, dismissal, session validity and permission loss. The dialog uses the shared read-only convention. No shared tooltip provider, domain record, file lookup during rendering, persistence or background service was added.
- **R4.** Updated the [Tasks register](../../tasks-refinement/decisions.md), [architecture](../../architecture.md), [design system](../../design-system.md), [UI registry](../../ui-conventions.md), [adjustment guide](../../ui.md#adjust-the-tasks-list) and [verification references](../../verification.md). The live [host check](../../tasks-refinement/t2/hosts.mjs) now checks complete accessible text without relying on the retired title. The original visual trials remain historical.

## Verification

**163 of 163 domain and foundation tests passed, including 14 association tests. All 27 desktop invocations passed.** The [run record](evidence/regressions.json) lists commands, exit codes, reported check groups and production build hashes. The totals count executable runs separately from individual unit assertions and screenshot comparisons.

| Runs | Coverage |
| --- | --- |
| 7 standard desktop | Preset saves, full desktop workflows, commitments, Plan/Oath, navigation, recovery and manuscript. |
| 5 shared checkbox | Pending work across copies, hosts, execution and draft editing, passive selection and history, keyboard and touch interactions. |
| 3 document and scope | Move scope, relocation and document authorization. |
| 4 Desk | Sidebar ordinary and under Oath, presentation and session. |
| 4 neighbouring workflows | Workspaces, Calendar, design appearance and laboratory. |
| 4 focused | [Repairs](../../../test/task-association-repair.desktop.mjs), [interaction and host matrix](../../../test/task-association.desktop.mjs) and [exceptional cases](../../../test/task-association-cases.desktop.mjs) on both the recovered baseline and the implementation. Each invocation covers Classic Light and Classic Dark. |

**State and actions.** The repair suite renamed a file used by two tasks and moved the repaired file with three records. It checked the committed locations and opened the new note. It also exercised detach, Relink, reattachment, creation, deletion, cancellation, trash, status and retained sibling identity. A held step write survived a new competitor and rolled back on rejection with the same focused input, open checklist and description. The active Plan copy retained its independent route. An active Oath excluded competitors and a permission change on resume withdrew an open full-location dialog. Interaction and disclosure left task records unchanged.

**Fit and access.** In [Classic Light](evidence/light.json) and [Classic Dark](evidence/dark.json), 170 and 300 px rails yielded 105 and 235 px content widths. Both densities and all three supported text sizes passed all 24 combinations with zero horizontal overflow or detected segment clipping. At 170 px, Standard and Comfortable, list height changed from 1,081 to 1,127 px. The original six clipped routes became zero. The first visible row’s disclosure offset changed by 0 px in both themes. The [long-name case](evidence/light-long.png) includes right-to-left text and a long unbroken destination.

The [exceptional routes](evidence/light-cases.json) also passed the full width, size, density and [dark theme](evidence/dark-cases.json) matrix. Across the two fixtures this gives 48 measurements at 24 distinct configurations, including the long filename, right-to-left script, four-name routes and numerical cues.

The renderer measured 357 ms from pointer entry to preview opening in both runs and 3 ms and 10 ms from keyboard focus. Every compared row and location rectangle stayed unchanged during preview disclosure. The tests checked hover crossing, cancelled dwell, Escape, scroll dismissal, focus return, a 125% zoom fit, emulated forced colours and touch input. Chromium exposed the location command with its full typed path in the accessibility tree.

**Images.** The [offline reader](Review.html) pairs original and production screenshots and also compares interaction states. It includes 22 views per theme. The original fieldwork captures retain their investigation digests. For additional exceptional cases the [baseline driver](baseline.mjs) reconstructs the original inputs in memory, verifies their hashes and checks the original JavaScript and CSS digests after a temporary build. The current images use the rebuilt application. The comparison reader uses no hand-edited route trials.

## Performance

**Mixed collections benefited most when several records changed.** At 1,000 tasks the median time for a batch affecting 100 records fell from 121.7 to 28.5 ms. At 10,000 rows it fell from 2,111.3 to 359.8 ms. An isolated change in a collection full of identical filenames cost more. At 10,000 rows that update took 360.2 ms against 339.0 ms previously. Opening Future in the same stress case took 246.7 ms against 194.2 ms.

All cells are milliseconds, in **baseline median / implemented median / implemented maximum** order. The maximum is the slowest of three runs. [All 36 samples](evidence/performance.json) include separate script and layout times, a queued callback and actual replacement counts.

| Distribution and task count | Select names only | Mount | Change one peer | Open Future | Rewrite 10% |
| --- | --- | --- | --- | --- | --- |
| Mixed · 100 | 0.1 / 0.2 / 0.9 | 10.6 / 8.2 / 9.7 | 3.6 / 3.9 / 4.0 | 2.1 / 2.2 / 2.4 | 12.5 / 3.2 / 3.3 |
| Mixed · 1,000 | 0.4 / 1.6 / 1.9 | 94.9 / 65.1 / 86.7 | 28.6 / 24.0 / 24.3 | 15.6 / 14.7 / 16.8 | 121.7 / 28.5 / 30.8 |
| Mixed · 10,000 | 4.0 / 19.5 / 22.9 | 1197.0 / 861.9 / 864.3 | 313.0 / 239.0 / 256.8 | 181.0 / 159.4 / 163.4 | 2111.3 / 359.8 / 367.6 |
| Shared name · 100 | 0.1 / 0.5 / 0.6 | 10.8 / 10.5 / 10.7 | 3.6 / 4.0 / 4.4 | 2.1 / 3.1 / 3.4 | 13.4 / 4.5 / 4.5 |
| Shared name · 1,000 | 0.6 / 5.2 / 6.7 | 99.1 / 93.9 / 177.9 | 32.2 / 37.2 / 46.3 | 17.6 / 24.7 / 25.5 | 140.1 / 39.4 / 39.8 |
| Shared name · 10,000 | 5.0 / 48.4 / 49.5 | 1348.7 / 1343.7 / 1434.2 | 339.0 / 360.2 / 378.7 | 194.2 / 246.7 / 249.7 | 2003.1 / 554.0 / 752.5 |

The [harness](../../../test/task-association-performance.mjs) bundled each revision’s real Tasks panel and loaded its stylesheet into an isolated Electron window on a Windows x64 Core i5-13600KF. The 446 × 376 px panel used in-memory task data. Mixed inputs combine unique names with repeated paths. In the stress case nearly every row has its own site above Survey / Log.md. One task changes to compete with First.md, Future opens 20% of the list and 10% of records then receive new paths. The old renderer was explicitly refreshed for the multi-record case. The real stale rename could otherwise appear fast by missing the update entirely.

The selector column times a warm call across all records. Other columns include synchronous component work through a forced layout, excluding IPC, filesystem, paint and human input. At 10,000 rows the median layout portion of a peer edit was 194.9 ms mixed and 288.6 ms with a shared name. A zero-delay callback queued just before that edit ran after 254.5 and 385.3 ms respectively. This estimates event-loop delay. Large lists can still pause visibly, especially with a common filename. Three samples describe these runs only.

**Control lifetime.** A peer edit replaced just its changed row and left the already mounted competing button intact. Disclosure rebuilt zero rows. The batch replaced only the 10% with new records. In six mount and disposal cycles, the probes found zero remaining window, document or coarse-pointer listeners after teardown, no mounted task nodes and ten total document nodes after collection. Chromium’s aggregate listener counter settled at 13 across the last five cycles.

## Qualifications

- The projection operates on the permitted work already installed in the renderer. A file removed externally is still checked by the existing activation and recovery path. No watcher or new disk scan was introduced.
- General ancestor search is bounded to prevent combinatorial growth. Above the candidate budget the selector keeps the complete meaningful route and validates it. An extremely deep collision can therefore show more context than an exhaustive search would find. A number still requires a genuine residual collision. Normalization cannot predict every similar glyph across fonts and scripts.
- The integrations ran offline on Windows with Electron 45.4.1 and Node 24.22.1. Chromium accessibility-tree assertions and emulated touch and forced colours cover software behaviour. Human screen-reader speech, physical touchscreen use, native high-contrast settings and other operating systems were not exercised in this change.

### Separate Settings discrepancy

[Settings](../../../renderer/settings/settings.js) asks [hasTaskWorkspaceGroups](../../../renderer/tasks/task-presentation.js) with ordinary Plan priorities. A planned Project task and an ordinary Resource task can produce two eligible Home workspace headings while the choice is unavailable in Settings unless already saved. This pre-existing difference remains outside AR-10. The selector consumes the actual panel groups. See the [original reproduction](../Architecture.md).

**Product judgement.** No new decision blocks these routes. The Settings question can be considered separately if that control is revisited. No push, merge, publication or release was performed.

## Reproduction

From the existing `Itacan` checkout with its installed dependencies, run the following in sequence. The regression and performance commands refresh evidence in place. The regression runner resolves the Windows temporary directory to its canonical path for interrupted-writer fixtures. The historical comparison requires the recorded Git inputs and matching original working edits.

```text
node scripts/build.mjs
node docs/task-association-routes/implementation/regression.mjs
node test/task-association-performance.mjs docs/task-association-routes/implementation/evidence/performance.json
node docs/task-association-routes/implementation/assemble.mjs
node docs/task-association-routes/implementation/verify.mjs
```

[Regression driver](regression.mjs) · [Performance harness](../../../test/task-association-performance.mjs) · [Assembly](assemble.mjs) · [Evidence manifest](evidence/manifest.json) · [Reader verification](verify.mjs)
