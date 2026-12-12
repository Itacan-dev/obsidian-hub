# Native Calendar closure · 12 December 2026

**Product approved CAL-1 through CAL-4 and closed [all 30 decisions](../decisions.md).** Approval commit `66a3b016b718e40900a51ab931a925f6740e3412` records CAL-4 at `6d4ebc4ed3f4e672235583b6e1c4f774a4665195`, including all [18 captures](../cal-4/gallery.html), implementation, presentation, keyboard interaction, adjustments and verification. The [investigation](../investigation/Calendar.md) and review reports retain their original scope.

## Approved behavior and ownership

| Batch | Final implementation |
| --- | --- |
| [CAL-1](../cal-1/README.md) · `b9bf464` | [LibraryWork](../../../main/work.cjs) commits native [events](../../../main/events.cjs) in the existing library transaction. Timed intervals retain absolute instants and entry zone. All-day ranges use civil days. Tasks own Due and completion. Plans retain assigned starts, actual activation and distinct captured occurrences, including immediate starts. Calendar persists no copies of either. |
| [CAL-2](../cal-2/README.md) · `ce97a49` | The [event editor](../../../renderer/calendar/event-editor.js) owns creation, editing, confirmed deletion and full read-only inspection throughout active and continuing Oaths. Events and Tasks reuse [native date and time controls](../../../renderer/ui/field.js). Product's separate visual inspection covered Light Edit event. |
| [CAL-3](../cal-3/README.md) · `bc2d02b` | One [Calendar](../../../renderer/home/calendar.js) replaces the old Task weeks and external Agenda. Both sizes share one [Agenda](../../../renderer/home/event-agenda.js), device-local ordering, occupied days plus Today and the minimum-movement return. The plus menu opens New event, New Plan or New task through the existing owners. Only permitted unfinished deadlines appear. Start remains in Tasks. Product reviewed all 28 captures. |
| [CAL-4](../cal-4/README.md) · `bfd4245` | The expanded [navigator](../../../renderer/home/month-navigator.js) reads the same [authorized groups](../../../renderer/home/calendar-projection.js) for its dots. Local month browsing, date jumps, one transient empty group and disclosure preserve the continuous list. The Agenda owns presentation refresh. Main retains Plan and Oath transitions. Compact remains Agenda-only. |

The audit found no competing Calendar, provider infrastructure, new lifecycle timer or material implementation defect. Existing Files, Tasks, Progress and Lucide conventions remain in force. [Event window adjustments](../../ui.md#adjust-the-native-event-window) and [Agenda and month adjustments](../../ui.md#adjust-calendar-and-progress) locate the actual feature and shared owners. Row heights derive from line height, padding and command minima. Month width follows seven targets and six gaps. Stacking measures the month, divider, clearances, scrollbar and 22 body em. The 720 px maximum belongs to the Agenda. The [approved measurements](../decisions.md#cal-4--product-approval) remain derived.

## Final identity and focused verification

The last production change was `bfd42456d7955963fa9981fd447eab2060226e12`. The evidence, approval and closure changes since then are documentation only. The renderer Git tree is `a5a8420b382ab31d597e1029b67c2d660bc4ef9c`. Built main and contracts files matched their sources. The fresh [launcher receipt](../cal-4/launcher.json) matched the retained file byte for byte, SHA-256 `1ac5e5eff10686de5336db6c63dc7108aa2d13f6d8a85c15e154642e6d4a34bc`. The served chunks and three entry assets matched the build. The [approved renderer receipt](../cal-4/renderer.json) also matched all three entry assets.

| Built asset | SHA-256 |
| --- | --- |
| app.js | `1356e89a502c70c92e2aef7099e28b1df954dbac207b1c0eae903ea0a48ff2ed` |
| app.css | `7278be92c1bd68f78be1e3ff2cc734cd2ed8c6188c35774e9af5283e9e848b3d` |
| index.html | `d5876568b475f538d613a92bc12900973b5aed8310280ec9b20cd9d09c8fe522` |

Windows, Node 24.22.1, Electron 45.4.1. From Itacan with disposable libraries and profiles. The [existing evidence](../cal-4/verification.md) supplies visual comparisons. No replacement captures were generated.

| Command | Closure result |
| --- | --- |
| `npm.cmd run build` | Production build passed. |
| `npm.cmd test` | 105 passed, zero skipped or failed. |
| `npm.cmd run test:design-lab` | 120 appearance combinations passed. |
| `node test/calendar.desktop.mjs` | Bridge, persisted events, stale sessions, permissions and library return passed. |
| `node test/calendar-editor.desktop.mjs` | Creation, editing, inspection, deletion, retry, native fields, temporal boundaries and restart passed. |
| `node test/calendar-agenda.desktop.mjs` | 13 grouped checks passed across mixed chronology, compact and expanded placement, creation and routing, Plan scheduling, activation, history, Oath handoff and release. |
| `node test/calendar-month.desktop.mjs` | 11 grouped checks passed across independent browsing, occupied and empty jumps, calculated return, deadline changes, completion, reopening, scoped occupancy, keyboard, resizing, disclosure, continuity and library switching. |
| `& .\docs\calendar-refinement\cal-4\launcher.ps1 -OutDirectory $out` | With a fresh temporary directory, ordinary Open Itacan.cmd passed offline reload, persisted event, expansion, month navigation, return and collapse. All 16 checked build files matched. No HTTP(S) requests were observed during monitoring. |

## Qualifications and publication

- **Accepted behavior.** Timing-only appointments cannot expose restricted Planner content. Pending and deferred handoffs use the Oath interface. The expanded destination strip can show a prominent horizontal scrollbar at extreme widths. Native clock formatting can differ from Itacan summaries.
- **Open regressions and evidence limits.** The intermittent document-tab reordering timeout remains open. The earlier Progress restart fixture needed its save to settle. Successful reruns do not establish permanent resolution. [Tasks](../../tasks-refinement/closure/README.md#accepted-observations-and-limits) and [post-Phase 7](../../post-phase-7/README.md#observations-and-qualifications) qualifications continue, including navigation position and close, scoped search, intermittent Project reordering and compact Plan completion. The existing Node module-type and Windows line-ending warnings remain. The preserved investigation retains its original Markdown whitespace.
- **Release limits.** No comprehensive multilingual, other-platform, OS scaling, high-contrast, physical touch, hardware IME, spoken assistive-technology or physical synchronization assessment. [Phase 7 qualifications](../../phase-7/closure.md#evidence-and-outstanding-qualifications) still apply, including repository-wide dependency alert assessment and distribution artwork clearance. This focused closure makes no release-readiness claim.
- **Deferred.** Recurrence, reminders, invitations, other Calendar views, Google Calendar, external integration and synchronization remain outside scope. Phase 8 has not started.

The commit introducing this report is the Calendar publication revision on [main](https://github.com/Itacan-dev/obsidian-hub/commits/main/Itacan/docs/calendar-refinement/closure/README.md), fast-forward from `4f49aea80b7631f36617f9e250b6f41262750147`. The pre-existing `light-location.png` modification stays local. Only standalone Itacan paths are included.
