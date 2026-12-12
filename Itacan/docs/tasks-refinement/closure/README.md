# Tasks refinement closure · 12 December 2026

**Product approved T0–T3.** All [49 original decisions and 45.1](../decisions.md) are closed. Product reviewed the ten requested T3 captures and approved implementation, presentation and reported verification. Approval commit `14ec5f3` records final calibration. The [original investigation](../README.md#original-investigation) and each implementation review retain the alternatives and results from their own revision.

## Approved implementation

| Batch | Implementation | Evidence and final outcome |
| --- | --- | --- |
| T0 | `b43eb5e` | [49D](../t0/README.md) permanently removed Until, Planned, Window ended and task recurrence. Start and Due retain optional times. Independent occurrences, evidence, dedicated Plans and Oaths retain their identities. Standalone data is development data under [AGENTS.md](../../../AGENTS.md). No obsolete-format migration or adapter is required. |
| T1 | `b271a8b` | [Shared task anatomy](../t1/README.md) keeps native parent squares, native step semantics with official Lucide circle and circle-check, stronger task-only importance tones, aligned disclosure and guide, destination priority and responsive row layout. Completion guards coordinate mounted copies per task and library session. |
| T2 | `0d3947f` | [Collections](../t2/README.md) use 6/4 px padding, 1 px sibling rules and a centered 880 px expanded maximum. Grouping omits redundant metadata. In Plan and executing Plan use a continuous 3 px accent instead of individual bars. Ordinary tasks, editable cards and current Add to Plan candidates retain importance. Selectors stay passive. |
| T3 | `41ecf24` | [Editor](../t3/README.md) keeps the 560 px window, 44 px identity, contextual step controls, literal saved lines and one scrolling body with stationary chrome. The four property commands have a local 32 px minimum. Native field height is 36 px with 16 px leading and 14 px trailing glyphs, 24 px targets and responsive stacking. |

The approved production commit is `41ecf24b6726365afe38e25fee192ed1d45ef8e6`. Its renderer tree `4f55e520de37980660d3886607ba96077bd24162` is identical at review candidate `bc764d42083b0282251f156174ea59c7962fbbaf` and closure. Only documentation and evidence changed after implementation. The Files, Progress and Lucide work, launchers, dependencies, configuration and manual calibration remain intact.

## Ownership and adjustment audit

- [Tasks list and checklist](../../ui.md#adjust-the-tasks-list). Home, Project, Resource and desk use `taskPanel`. [Execution](../../../renderer/tasks/tasks.js) and [shared face](../../../renderer/tasks/task-face.js) separate guarded writes from draft editing. [Task CSS](../../../renderer/tasks/tasks.css) owns the row, disclosure, sibling rule, 20rem/10rem container fallbacks and expanded width. The 40 px title track puts the first character at 41 px including its frame. List density stays local. [Plan](../../../renderer/plan/plan.css) reuses `--task-indicator-width` with its own item spacing.
- [Editor](../../ui.md#adjust-destination-windows-and-the-live-task-editor). Only `.task-form` sets `--task-property-min`. [Native fields](../../ui.md#adjust-native-date-and-time-fields) share `dateTimeField` and one pair of icon roles across date and time. Only [task Start and Due](../../../renderer/tasks/task-editor.js) call it. The editor owns dependencies and the single draft. Global field and command minima remain unchanged. No material implementation defect surfaced.

## Final focused verification

[Commands and working-directory correction](commands.md). `npm.cmd run build` passed, `npm.cmd test` passed all 87 tests and `npm.cmd run test:design-lab` passed 120 appearance combinations plus its shared control checks.

[Open Itacan.cmd](launcher.json) opened a fresh profile and disposable Field Library. Offline Home made no external requests. All 16 compared build files matched after the launcher rebuild. The served entry HTML, CSS, JavaScript and five loaded chunks matched disk. The three entry hashes also matched all 19 approved T3 production records and the five new Classic Light checks below. Retain the [earlier multi-theme evidence](../t3/gallery.md) and [T2 comparisons](../t2/README.md) without regenerating screenshots.

| Passed on the closure build | Evidence |
| --- | --- |
| Compact and expanded Home, Project and Resource Tasks, 170 px desk and attached Files | [Hosts](light-hosts.json) |
| Compact and expanded executing Plan, Add to Plan, Planner, Make an Oath and denied writes during active and fulfilled-but-continuing commitments | [Plan and Oath](light-plan.json) |
| Add/Edit, attached destination, validation, failed write, retry, repeated submission, Calendar and eligibility | [Draft](light-draft.json) |
| Start and Due configuration, native picking and editing, removal, invalid order and cancellation | [Fields](light-dates.json) |
| Parent and step completion and reopening, conflicts, rollback, restored focus and retained Plan | [Completion](light-pending.json) |

## Accepted observations and limits

Mixed Plan task titles start slightly farther inward than file and workspace titles. Narrow rails require more vertical wrapping. A summary such as 16:30 can appear as 04:30 PM in a native field. Wider field adoption and a temporal formatting review remain separate future decisions.

Navigation position, scoped search, navigation close, intermittent Project reordering and the intermittent compact Plan completion timeout remain open. No comprehensive desktop or release-readiness verdict follows from this smoke run. Physical touch, spoken Narrator output, hardware IME, high contrast, native tooltips, other locales, scale factors, platforms and physical synchronization retain their limits. [Post-Phase 7 observations](../../post-phase-7/README.md#observations-and-qualifications) and [Phase 7 qualifications](../../phase-7/closure.md#evidence-and-outstanding-qualifications) carry forward, including responsive observations, dependency assessment and artwork clearance before public distribution.

## Publication

The commit introducing this report is the Tasks closure revision for [shared main](https://github.com/Itacan-dev/obsidian-hub/commits/main/), fast-forward from `48abb3f32ac229158da4da659c4d7a6897dfe672`. Its [file history](https://github.com/Itacan-dev/obsidian-hub/commits/main/Itacan/docs/tasks-refinement/closure/README.md) identifies the publication commit. The pre-existing `light-location.png` edit stays local and outside the publication. No prototype content changed.
