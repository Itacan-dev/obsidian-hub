# Native Calendar

**Standalone Itacan · Product discussion · 12 December 2026**  
Published main `4f49aea80b7631f36617f9e250b6f41262750147`

**Recommended starting point.** Keep one chronological Agenda in both Home sizes. Let Calendar own native events and the way the three kinds of commitment appear together. The Tasks feature owns deadlines. Planner owns appointments and activation. Each row opens the record that can actually change it.

The direction already calls for offline operation, separate identities, a unified chronology and a plus menu offering **New event**, **New Plan** and **New task**. All detailed choices in the [decision register](#5-product-decision-register) remain open. Every screenshot shows an existing interface.

> **A concrete decision.** In the captured library, “Prepare the survey map” starts at 10:30, belongs to a Plan scheduled for 13:15 and is due at 15:45. Ordinary Calendar shows 10:30 and 15:45. Planner shows 13:15. Under the recommended rule Calendar would show the 13:15 Plan and 15:45 deadline. Moving the Plan would leave the deadline alone. Completing the task would leave the appointment alone.

## 1. What opens today

### Ordinary Home

Windows **Open Itacan.cmd**, the Mac launcher and **npm start** select the development app. It builds from source at startup. The ordinary preload supplies no Calendar source. When Home mounts, `calendarPanel` chooses the task list unless `window.itacanCalendar` is supplied. The two paths are mutually exclusive for that mount. Neither contains a native event editor or displays scheduled Plan appointments.

![Ordinary Home Calendar at its return position](captures/ordinary-tasks.png)
![The same panel scrolled back to Monday](captures/ordinary-browsing.png)

*Ordinary Calendar at 10:00 on Thursday 10 December, then scrolled to Monday. The dates and tasks are synthetic. At 1440 × 940 the upper track measured 376 px and the scrolling body 309 px.*

- Calendar occupies the first Home panel. There is **no plus and no expansion command**. The ordinary expanded strip is Plan → Tasks → Workspaces → Progress. Full Project and Resource dashboards have their own Files, Tasks and Progress strip.
- It initially shows 14 local days, starting on Monday of the current week and ending on Sunday of the next. Each section shows an ISO week number and date range. Each day gets a localized heading, including empty days with “No scheduled tasks”. Today is accented. Scroll within 72 px of the bottom or use **Next week** to add seven days. There is no earlier-week loader.
- It indexes each permitted unfinished task by each present Start and Due. Same-day endpoints yield two buttons even at equal times. Missing clock sorts first, then clock text, with insertion order for ties. Buttons wrap, carry the endpoint, optional clock and title, and reopen the same task editor. A task without either date contributes nothing.
- Home entry and a change of day return to today’s heading. Scrolling away reveals **Back to today** in the header center. Returning hides it and restores agenda focus. Same-day refresh preserves a pixel offset and tries to recover the task/endpoint focus. Older unfinished deadlines before Monday remain available in Tasks.

### Controlled external Agenda

A supplied source provides a snapshot and change subscription. The review driver supplies external **occurrences** to the normal compiled renderer. The Agenda entirely replaces the task view, including when the supplied source is disconnected. There is no live Google provider, account setup, installed feed, sync, event persistence or external write path.

![Controlled Agenda in its compact view](captures/calendar-compact-light.png)
![Browsing earlier commitments in the controlled Agenda](captures/calendar-browsing-dark.png)

![Expanded controlled Agenda with Calendar first in the switch strip](captures/calendar-expanded-light.png)

*Captured with controlled occurrences at 10:00 on 5 December. One live list expands within Home. The compact view scrolled just enough to expose both 10:30 starts. The larger view returned to the beginning of Today. These captures demonstrate the current renderer with test input.*

| Concern | Existing controlled behavior |
| --- | --- |
| Controls and scrolling | Calendar comes first in the five-panel strip. Expand/collapse, contextual quiet Back to today and internal scrolling are available. No plus, view selector, period arrows, event buttons or edit route. Both directions cover the supplied snapshot. No provider paging is implemented. |
| Days | Sticky headings with separators. Yesterday, Today, Tomorrow, then full weekday through +6. Before yesterday or from +7, add day and abbreviated month, plus year when different. Omit empty days except Today when other data exists. |
| Identity and time | Deduplicate by account, calendar and occurrence ID. A timed occurrence has offset-bearing instants projected into device days. A civil all-day range excludes its end date. Midnight end does not occupy the next day. A span repeats once per occupied day. |
| Rows | Same-day timed rows use a 24-hour start in a 5ch lane, ordered by instant, title and stable key. All-day and multi-day rows, including timed spans, use a dash and sort by title then key below timed rows. Title ellipsis supports pointer and keyboard inspection. Ended rows mute at the end. Ongoing rows stay normal. |
| Return target | Start at Today. Shift the minimum distance to fully expose the next two starts below the sticky heading, or just the first if needed. With none, stay at Today. Count each span once at its real start. Exclude ongoing events and today’s all-day starts. On future dates timed starts outrank date-only starts. |
| Continuity | Recalculate the default on expansion or collapse when already at default. While browsing, preserve day, occurrence and offset, with neighboring rows as fallback. Updates recompute the return target without chasing the clock. Leaving and returning to Home resets to default. |
| Availability | Only confirmed ready, complete emptiness gives a global “No events”. Today can be empty in an otherwise populated list. Loading, incomplete, partial, unavailable and disconnected states differ. Available rows can remain during an error. “Connect calendar” is informational. |

## 2. Which decisions carry weight

| Record | Status for this discussion |
| --- | --- |
| Phase 5, B1/B2/B2.1, C0/C5 and CAL-01–26 | The reconciled specification superseded earlier multi-view and period controls, provisional header ideas and a permanent return action. It specified external-only, read-only Agenda in both sizes, no Calendar plus and no native creation or Task/Plan integration. **This brief reopens those scope and interaction decisions.** |
| Phase 6.2, approved 5 December | Product approved appearance, dimensions, continuous expansion, return positioning and span priority with controlled data. The ordinary task view stayed available. Provider integration and switching the ordinary launcher were expressly deferred. The approved visual work is reusable. The launcher still has no provider. |
| Phase 6.3b/c and Phase 7 closure | Approved dated Plans, Planner, Regular Oaths and the final four/five destination order supersede earlier daily-only and three/four destination records. Reference dashboard tracks remain 376 / 460 px. The 400 / 484 trial is historical. Workspace Schedule, Week/Month, new shortcuts, Strict and new scheduled Oaths have no current Calendar approval. |
| Post-7 and Tasks T0–T3, closed 12 December | Calendar uses the Lucide calendar glyph. **49D** preserves Start and Due, drops Until, Planned, Window ended and task recurrence, and keeps independent occurrences. **41D** approves the reusable native date/time control in Add/Edit task. Wider adoption and common temporal formatting are open. |
| Laboratory and proposals | The design lab demonstrates controls and appearance. The Agenda is actual application code reached with controlled input. Neither lab examples nor prior proposals establish a native event lifecycle, an expanded grid, or a decision to merge records. For new Oaths, the approved time-only R1–R5 lifecycle and current commands take precedence over the README’s older manual and task-based choices. |

## 3. What each record means

### Tasks, completion and evidence

Start and Due are independently optional local civil dates, each with its own optional minute. A clock requires its date. The save command rejects Start later than Due and permits equality. There is no stored appointment zone or reserved interval. Untimed Start becomes eligible at local midnight. Untimed Due remains valid through 23:59:59.999. A timed Due becomes overdue immediately after the specified instant. The Calendar buttons themselves have no overdue styling.

The Tasks collection partitions by Completed, active Plan membership, selected Oath work, future Start, then Open. A scheduled membership alone does not promote a task. Home Tasks normally scopes by Active workspace status with a selection exception. Ordinary Calendar tests completion and permission independently of that status, so even Future or Shelved Project deadlines can surface.

![Add task with the time disabled until a date is present](captures/new-task.png)
![Edit task reached through Calendar with a populated Due pair](captures/edit-task-due.png)

A parent completion changes that task ID only. Both Calendar endpoints disappear. Reopening from Completed restores applicable dates wherever they fall. Step completion changes its own state. The live Plan reference survives. Deleting a permitted task instead marks references missing in current and scheduled Plans and advances their revisions. An effectively pledged task cannot be deleted.

Completion records activity for the task or step. Reopening marks the matching activity reopened and records the day. Settings History omits reopened activity. Report eligibility preserves a completion reopened on a later day while excluding a same-day reversal. Saved report evidence and historical Plan snapshots retain their own identities. The current Calendar supplies no completion archive.

### Plans, appointments and actual work

The library has one active Plan, a collection of scheduled Plans and separate historical intervals. The **assigned** start expresses an appointment. **Started** records actual activation, which can be later. A scheduled Plan has no booked finish or inferred duration. Membership is a reference to a task, note, file or workspace. A Plan can have only a note, or have items and no note.

![Existing New Plan draft while another Plan is active](captures/new-plan.png)
![Changing a scheduled Plan’s starting time in Planner](captures/planned-start.png)

| Moment | Authority and visible effect |
| --- | --- |
| New Plan | Home’s Plan plus reloads work and asks Planner to create for today. With a free slot, today’s flow starts a provisional active record immediately. An untouched empty record is abandoned on close or recovery. With an active Plan or a future date, creation is a local draft. Schedule requires content and a future time. Start now can explicitly replace a reviewed predecessor. No creation on past dates. |
| Appointment | Planner validates the civil day, local clock, entry zone and exact instant. A spring gap is rejected and a repeated hour requires choosing an offset. An instant already assigned to another live or historical Plan is reserved. Travel preserves the instant. Planner shows the entry-zone time with a zone indication when different. |
| Normal activation | The latest due appointment activates once at observation time. Earlier missed ones are archived as Never activated. An ordinary predecessor ends at the earlier of its activation-local midnight or first due start. Midnight wins ties as Day ended, otherwise Time ran out. An untouched provisional record can be dropped. Actual activation sets a new local day, zone and next midnight. |
| Moving the start | A scheduled edit moves the assignment under the same ID. Correcting an active assignment earlier today leaves actual activation intact. Moving an active Plan into the future requires confirmation, archives the actual interval as Rescheduled and frees the active slot. The future appointment retains the logical ID. |
| Finish, replace or delete | Finish snapshots the active Plan, allows a finished preview and can offer reporting. Open tasks stay open. Replacement archives the predecessor. Deleting an active Plan or cancelling an appointment removes the live record without manufacturing a Finished interval. Earlier snapshots survive. |
| History | Snapshots have separate occurrence identities, reason, effective end and observation time. Missed boundaries can leave completion unknown. Historical cards can be found on assigned and actual days when those differ. Compact Plan shows execution or a finished preview and can expose earlier records. Expanded Plan and Planner browse dated records. History never reactivates them. |

### Oath boundaries

A new Regular Oath starts immediately from eligible entries in the active Plan for 1–60 whole minutes. It must end by the next scheduled Plan, with equality allowed. Scheduling or moving a Plan before an unfulfilled deadline is blocked. Completion of work cannot fulfill this time commitment. The bound Plan can receive compatible edits, but cannot be replaced, finished, deleted, moved or stripped of its last remaining entry while bound.

The main process limits tasks, reports, activity, presets and history. It suppresses Plan history under active restrictions. Current and scheduled Plan structures still reach the renderer for planning and handoff. Their presence does not authorize exposing every referenced source. Task visibility follows effective workspace scope, including qualifying Resource attachments. A Project-owned task stays with its Project. A separate permission to open a file does not grant access to all tasks in its Resource.

![Existing choice at a coincident Oath deadline and scheduled Plan start](captures/fulfilled-choice.png)

**Fulfilled remains Oathbound.** The active Plan stays protected across midnight. A due assignment can wait. **Update Plan** activates the selected due Plan, supersedes earlier pending assignments through that start, recomputes effective scope and preserves the original pledge. **Continue current Plan** defers that choice for this Oath. Explicit End releases restrictions and reconciles due work. Early exit requires confirmed Break. Unexpected restart restores the binding and recognizes fulfillment at the promised deadline. Outstanding legacy commitments follow their existing rules until resolved.

![Calendar during the Project Oath](captures/restricted-tasks.png)
![Calendar after Update Plan switched the effective scope](captures/updated-tasks.png)

*The attached Resource task “Read local notes” was visible in both scopes. “Check references” appeared only after switching to Research during the Oath. The same-day pixel offset after the change also explains the visible return command. Ending the Oath restored all nine initial rows.*

## 4. Owners and constraints

Source paths are relative to `Itacan/` at the named revision. These are existing responsibilities and reuse opportunities. The native event owner and its persistence contract remain undecided.

| Responsibility | Existing owners and implications |
| --- | --- |
| Mount, layout and continuity | `renderer/app.js` and `renderer/home/home.js` select and mount Calendar. `renderer/home/calendar.js` returns no expansion registration for the ordinary task path. `renderer/home/event-agenda.js`, `agenda-dates.js` and `event-agenda.css` own source updates, grouping, layout and inspection. The Agenda expects bounded occurrences. Passing task dates or Plan starts through its event parser would fabricate ends, lose semantics or drop rows. |
| Header and commands | `renderer/ui/panel-header.js`, `panel-expansion.js`, `menu.js`, `dialog.js` and `icon-names.mjs` own shared behavior. B1/B2 keep a centered control that drops intact to a second row at collision. A quiet named plus precedes expand. Files already combines panelCreate, menuTrigger and menu in `renderer/workspace/workspace.js`. MENU-01–07 and TIP-01–02 cover enabled focus, arrow keys, Escape, dismissal, return and full names. |
| Expansion | C0 and MOTION-04 keep the panel below search, one live switching strip, a continuous Calendar body and header replacement. Travel is 220 ms with 110 ms halves. Preserve immediate functional state, interruption, reduced motion, anchor, focus and disposal. A grid replacing the Agenda would require a new continuity decision. |
| Native fields | `renderer/ui/field.js` supplies dateTimeField. Chromium owns editable segments and picker, with a leading 16 px calendar or clock, quiet 14 px × for full or partial input, 24 px targets and 36 px reference height. `renderer/tasks/task-editor.js` owns the dependency, partial validation, single draft and Add/Save. Removing time keeps the date. Removing date clears and disables time. The task pair stacks at 440 px or earlier for larger text. Planner still uses ordinary native fields and offset selection. |
| Task and Plan access | Reuse taskEditor, the existing owner and location picker, `renderer/tasks/task-presentation.js` and guarded execution in `tasks.js`. Use openPlanner, selected live Plan, planKey, planDays and the existing picker in `renderer/plan/`. `main/tasks.cjs`, `main/plan.cjs` and `contracts/plan-time.cjs` own validation and transitions. Use the existing editor’s stale-record and session checks. |
| Library and permissions | `renderer/work-operations.js`, `contracts/work-commands.d.ts`, `main/preload.cjs`, `main/app.cjs`, `main/work.cjs` and `main/work-format.cjs` carry named commands, session checks, validation, serialized compare-before-replace and atomic publication. Task edits compare the original. Plan transitions use revisions and retry receipts. No native event command or supported event collection exists. Preserve one portable library and one authority per record. |
| Scope and history | `main/oath.cjs`, `contracts/oath-scope.cjs`, `contracts/workspace.cjs` and `renderer/oath/oath.js` govern scope and handoff. `main/progress.cjs`, `contracts/report-evidence.cjs` and `renderer/settings/history.js` own evidence. Plan time, an Oath duration and elapsed events do not establish productive work. |

### When time or data changes

- **Library clock.** Main reconciles the next Plan start, active midnight and Oath deadline on open, relevant transactions, timer wake, resume and focus. It rechecks the wall clock at most a minute apart while a boundary is pending. A failed wake retries after five seconds. The queued transaction can preserve an elapsed boundary even if the following edit fails. A matching buffered Plan note may flush before archiving.
- **Renderer clock.** Session-scoped work changes reload state. The app checks day turnover at midnight, focus and dialog close. Tasks independently wakes at Start, just after Due and at midnight. Ordinary Calendar refreshes on broad reloads, task, Oath and relevant workspace changes. A Plan command by itself does **not** refresh this Calendar. The Tasks timer only updates Tasks.
- **Agenda clock.** The controlled list watches its source, next event start/end, local midnight, backward clock, offset, visibility and focus with a one-minute backstop. Its exposed refresh checks the clock. It does not subscribe to native record changes.
- **Consequence.** A unified display needs authorized updates from all three owners, including moves, scope changes, reopened tasks and appointment transitions. Recompute the visible chronology and return target while preserving a surviving row and focus. Calendar must never run a second Plan or Oath transition clock.


## 5. Product decision register

**All recommendations below are proposals.** The most consequential choices are **T1** on Start, **P1** on activation, **O1** on event access and **X1** on the purpose of expansion. The other decisions can be tested against those answers.

### A · Calendar responsibilities and boundaries

| ID and question | Recommended choice | Alternative and consequence |
| --- | --- | --- |
| A1 · What belongs here? | Keep Calendar on Home. Show native events, scheduled Plan appointments and permitted unfinished Task deadlines in one chronology. Calendar owns event actions and navigation to the other two editors. | A separate destination or workspace calendars could offer more space or narrower scope. They add navigation, ownership and permission choices. |
| A2 · What does a collision mean? | Allow overlapping commitments and equal times across kinds. Preserve the existing prohibition on duplicate Plan assignments. Show separate rows even if titles match. | Advisory warnings could help with double booking. Blocking conflicts requires durations and availability rules that deadlines and Plan starts do not supply. |

### E · Native events

| ID and question | Recommended choice | Alternative and consequence |
| --- | --- | --- |
| E1 · Which properties? | One library-level event with its own stable identity, required title, timed or all-day range, optional place and notes. No task, Plan or workspace required. | Workspace-owned events allow inherited scope. They also require assignment, attachment, move, missing-source and deletion rules for personal appointments. |
| E2 · What does time mean? | Require a positive timed interval, initially in the device zone. Retain the chosen instant and entry zone, handle gaps and repeated hours explicitly. Support overnight spans. For all-day events show inclusive dates to people and treat the day after the last as the exclusive boundary. | A start alone is faster but has no reliable elapsed state. Floating timed events preserve the wall clock on travel at the cost of moving the appointment. |
| E3 · How does an event end? | Allow creation and correction in the past or future. A saved occurrence remains browsable and becomes muted at its end. Edit in place. Confirm deletion of the whole event from any displayed day. No checkbox, Finish action or work credit. | A retained Cancelled state offers an audit trail but needs filtering and a distinction between cancellation and deletion. |
| E4 · How much scheduling? | Start with individual events. Leave repetition, reminders, invitations, calendars within a library, availability and meeting services for separate decisions. | Recurrence immediately adds per-occurrence changes, exceptions and series deletion. Reminders add delivery, sleep and notification policies. |

### T and P · Tasks and Plans

| ID and question | Recommended choice | Alternative and consequence |
| --- | --- | --- |
| T1 · Does Start appear? | Show Due once per permitted unfinished task, even before its Start. Start continues to govern eligibility and stays editable in Tasks. Removing Due removes the Calendar row. This deliberately removes today’s Start-only discovery from Calendar. | Keep Start and Due as named points to retain existing visibility, at the cost of repeated tasks. Showing Start only when Due is absent saves space but still mixes availability with commitments. |
| T2 · Which deadlines survive? | Keep the ordinary permission rule across Project statuses. Leave overdue items on their due day with a clear overdue label. Completion removes the deadline, reopening restores its actual date. Keep the Tasks overdue group as the backlog. | Matching the Home Tasks status filter hides some legitimate deadlines. Carrying overdue tasks into Today makes them easier to see but can obscure the original date or duplicate rows. |
| P1 · What stays after activation? | Show each scheduled appointment once at its assigned start. Keep a due appointment visibly pending or deferred while an Oath holds it. On activation it leaves Calendar for the active Plan panel. Moving it updates the same appointment. Cancellation removes it. | Keep an Active marker at the assignment until closure for more context. Showing finished or missed intervals too introduces an additional historical view and distinct occurrence selection. |
| P2 · What identifies a Plan? | Use a Plan label and first usable note line, with “Scheduled Plan” when blank. Open the selected live record in Planner. A referenced task with its own Due still has its own row. Never derive appointments from entries. | A required Plan title or member summary improves recognition but changes the Plan model or risks disclosing restricted content. |

### G · Chronology and grouping

| ID and question | Recommended choice | Alternative and consequence |
| --- | --- | --- |
| G1 · Which day wins during travel? | Group absolute events and appointments by device-local day and time. Keep all-day dates and task dates civil. Where a Plan displays differently, disclose its original date, time and zone and open Planner on its assigned date. | Using each item’s entry-zone day matches its editor but can put simultaneous commitments on different days. |
| G2 · How do mixed rows sort? | Sort known times together, then title and stable kind/identity for ties. For a timed span, show the real start on day one and a continuation on later days. Put continuations, all-day events and date-only deadlines after timed rows, ordered by title and stable identity with explicit labels. | Keeping all spans in the old dash section preserves the reviewed appearance but hides an overnight event’s actual starting time. Grouping by type would fragment the chronology. |
| G3 · Which dates and history? | Browse occupied days in both directions plus Today, using the established relative headings. Keep past events and outstanding past deadlines reachable. Distinguish an empty Today from an empty authorized agenda. | A seven-day scaffold makes gaps and empty dates explicit but consumes most compact space when work is sparse. A full activity log would duplicate separate historical records. |
| G4 · Where should it open? | Keep the minimum movement for two upcoming commitments, falling back to one. Count each event start once, future Plan starts and future timed deadlines. Date-only deadlines remain eligible through their day and rank after known times on that date. Keep the approved all-day event rule. Keep overdue tasks, ongoing events and pending Plans whose start has passed visible without counting them as upcoming. | Always starting at Today is predictable and keeps early items visible, but can bury the next appointment after many elapsed rows. Counting events alone can miss the next real deadline. |

### C · Compact Calendar

| ID and question | Recommended choice | Alternative and consequence |
| --- | --- | --- |
| C1 · How much information? | Keep the accepted panel budget, sticky headings, separators, aligned time and one-line title. Use short visible Event, Plan and Due cues, plus All day, Continues or Overdue where necessary. Supply an accessible name including full title, date, time or range and status. Retain keyboard access to clipped text. | Two-line rows can always show duration, place or workspace but reduce the number of visible commitments. Color alone cannot communicate identity reliably. |
| C2 · What can a row do? | One keyboard-operable target opens its owner. No inline completion, Plan execution, drag rescheduling or nested menus. Preserve the browsing anchor through refresh. Restore focus to the same row, its neighbor or the agenda. | Inline actions save a visit but duplicate guarded writes and competing targets in a narrow row. Opening records revises the old passive external-row rule. |

### W · Creation and editing

| ID and question | Recommended choice | Alternative and consequence |
| --- | --- | --- |
| W1 · What does plus target? | A single named menu in both sizes, ordered **New event**, **New Plan**, **New task**. Use today as the event and Plan context, keep the ordinary task defaults and make dates editable. Browsing alone selects no date. | Prefilling from the first visible day is convenient but ambiguous with sticky headings, past dates and multiple days visible. Explicit date selection would remove that ambiguity. |
| W2 · Which creation path? | Reuse the existing task editor with optional Due. An undated save belongs in Tasks. Reuse today’s Planner creation flow including its provisional active slot and explicit scheduling rules. Only scheduled results appear here. Explain where unscheduled saves went. | Require Due and a future appointment from Calendar so every successful creation remains visible. This requires new entry-specific validation and a schedule-first Planner flow. |
| W3 · How are edits committed? | One native event dialog with the shared date/time controls, a local draft, one Add or Save, Cancel, guarded Delete and retry. Explicitly approve this second consumer of 41D. Keep Planner’s offset controls and Tasks’ own rules. Reload and resolve the exact target at opening and save. | An inline editor would need its own handling of partially entered fields, resizing and lost anchors. Replacing Planner fields at the same time broadens the decision beyond Calendar. |

### X · Expanded Calendar

| ID and question | Recommended choice | Alternative and consequence |
| --- | --- | --- |
| X1 · What should extra space buy? | **Larger continuous Agenda.** Make Calendar the first expanded destination. Reveal more days and title width with the same commands, keyboard behavior and browsing anchor. This preserves C0, C5 continuity and the tested host. | **Agenda plus a date navigator** makes distant jumps easier but adds selected-day and responsive rules. **Week time grid** makes overlaps visible but requires separate lanes for deadlines, point starts and all-day spans, plus overlap, DST and keyboard behavior. Either reopens the prior Agenda-only decision. |

### O · Permissions and Oaths

| ID and question | Recommended choice | Alternative and consequence |
| --- | --- | --- |
| O1 · What is visible while Oathbound? | For library-wide events, show time and a neutral “Busy” label, with event creation and editing unavailable until release. This preserves awareness and conceals details. Explicitly decide whether even timing is allowed. Apply the same rule after fulfillment. | Hiding events entirely protects timing but can hide commitments. Allowing full personal events through an Oath keeps them useful but introduces a broad exception for free text. |
| O2 · Who enforces access? | Apply main-process visibility and write checks, then renderer checks. Keep allowed task and Planner routes. Use a neutral scheduled Plan label where details are restricted. Route due choices to The Oath. On scope change recheck open editors, menus, hidden labels and focus. | A stricter read-only Calendar during an Oath simplifies controls but removes work that Tasks and Planner already permit. Unfiltered renderer data is insufficient proof of access. |

### F · Future external compatibility

| ID and question | Recommended choice | Alternative and consequence |
| --- | --- | --- |
| F1 · What should remain possible? | Keep event identity distinct from future source, account, calendar and occurrence identity. Preserve instant/zone and civil-range semantics. A future optional source could add authorized occurrences alongside local records with its own availability and edit rights. Leave mapping, conflict handling and Google integration undecided. | Treating a provider as the primary model now would couple local creation and failure handling to services. Reserving provider-specific fields or implementing synchronization now would exceed this initiative. |

## 6. Evidence and limits

**Verification.** HEAD, main and the local origin/main reference matched the supplied commit. The renderer tree matched the approved Tasks build. Main and contract files matched the built app. In all three offline runs, the served HTML, CSS and JavaScript hashes matched the published Tasks closure launcher receipt. I used that build directly to avoid rebuilding the ordinary checkout. Windows Electron 45.4.1 at 100% zoom, isolated profiles, synthetic data and controlled local clocks. The Mac launch path was inspected in source only.

- The ordinary run verified 14 → 21 days, no expansion registration, both task projections, opening the existing editor, completion, reopening, the unchanged scheduled Plan identity and the four ordinary destinations.
- The controlled Agenda replay verified the same mounted list, two themes, clipping, focus, constrained placement, an earlier insertion, deletion fallback and a leap-day rollover. The 309 px compact viewport exposed the second start to 308.69 px. The expanded viewport measured 781 px. The original 6.2 driver first failed on obsolete Progress setup and then on a retired Settings save button. The Calendar-only run passed after skipping that setup and using Escape to close autosaving Settings in memory. Calendar assertions were unchanged.
- The Oath run verified active and fulfilled visibility, a real Update Plan handoff and release. An initial assumption about a Resource task proved incorrect because its folder was attached. A second, unattached task verified the distinction.
- **25 of 25 focused tests passed** across `test/agenda.test.mjs`, `test/dated-plan.test.mjs`, `test/oath-lifecycle.test.mjs` and `test/commitments.test.mjs`. No provider, production change, new storage, release verification or Phase 8 work was undertaken.

### Primary standalone records

| Reference | Where to verify |
| --- | --- |
| Ordinary launch, selection and refresh | `Open Itacan.cmd`, `main/app.cjs` lines 26–27, 115–146 and 149–202, `renderer/app.js` lines 42–60 and 388–406, `renderer/home/home.js` lines 233–297, `renderer/home/calendar.js` lines 6–118. |
| Decisions and controlled behavior | `docs/phase-5/reconciliation/product-specification.md` B2, C0 and C5, `docs/phase-5/reconciliation/calendar-progress.md` CAL-01–26, `docs/phase-6/implementation-6-2/README.md` lines 3 and 29–37, `docs/phase-7/closure.md` line 28. |
| Current UI and approvals | `docs/ui-conventions.md` lines 12–23, 154–156 and 188–214, `docs/design-system.md` lines 145–167, `docs/ui.md` lines 49–61, `docs/tasks-refinement/decisions.md` 41D and 49D, `docs/tasks-refinement/closure/README.md` and `launcher.json`. |
| Existing behavior | `docs/phase-6/plan-oath-lifecycle.md` R1–R5, `main/plan.cjs` lines 112–289, `renderer/plan/planner.js` lines 71–195, `main/oath.cjs` lines 70–103 and 140–212, `main/tasks.cjs` lines 18–107, `main/work.cjs` lines 193–269. |

### Additional captures

![Ordinary Home with the task Calendar and no active Plan](captures/ordinary-home.png)

![Expanded Plan with the appointment for the same task](captures/plan-browser.png)

![Constrained controlled Agenda in Classic Dark with Extra large text](captures/calendar-constrained-dark.png)

![A confirmed empty controlled calendar](captures/calendar-empty-light.png)
![An unavailable external source](captures/calendar-unavailable-light.png)
![A disconnected external source](captures/calendar-disconnected-light.png)

*These last three states belong to the controlled external source. A native offline Calendar has no connection prerequisite.*

