# CAL-1 · Native events and temporal foundations

**Product approved at `7f6379c`** · Implementation `b9bf464537d44039b5106e0bbbe51cc7e0a0d3e3` · [Approved decisions and interpretations](../decisions.md#cal-1--product-approval) · [Sequence and baseline](../README.md)

The open library now owns native events. One read-only query combines their occupied dates with permitted Task deadlines and recorded Plan appointments. It works offline. The ordinary Home Calendar still uses its existing paths, including Start rows. There is no new event window, menu, row interaction, month navigator or production cutover in this batch.

[Stored records and projection results](examples.json) · [Build and test receipt](verification.json)

## What the library returned

A disposable library used the production command path with a controlled clock in Europe/Stockholm. These are the six rows returned at 09:00 on 24 March 2026. A dash means the row has no clock value.

| Local date | Time | Record | Why it appears |
| --- | --- | --- | --- |
| 24 Mar | 08:15 | Plan · Map the route | Historical occurrence captured as Rescheduled |
| 24 Mar | 14:00 | Task · Check station access | Due at 14:00. Start at 11:00 contributes no row and does not hide it at 09:00. |
| 24 Mar | 14:00 | Plan · Visit the station | Future assignment of the same logical Plan as the 08:15 occurrence. Both 14:00 records survive the tie. |
| 24 Mar | 23:30 | Event · Overnight field survey | Actual start in the device zone |
| 25 Mar | — | Event · Equipment return | Single all-day event |
| 25 Mar | — | Event · Overnight field survey | Continuation of the same event until 01:15. No second start. |

The archive and future Plan have the same ID beginning `c976bd44`. Only the archive has occurrence ID `665c5732-a432-4344-b154-186ed64424f4`. Its title stayed **Map the route** after the scheduled note changed. The two event records in `itacan-work.json` were as follows.

```json
[
  {
    "id": "fa85924b-05a1-485f-9606-df62f4876464",
    "revision": 0,
    "title": "Overnight field survey",
    "allDay": false,
    "start": "2026-03-24T22:30:00.000Z",
    "end": "2026-03-25T00:15:00.000Z",
    "timeZone": "Europe/Stockholm",
    "location": "West hide",
    "description": "Record calls after dark."
  },
  {
    "id": "a4f5474a-609d-4229-9038-c28733785305",
    "revision": 0,
    "title": "Equipment return",
    "allDay": true,
    "start": "2026-03-25",
    "end": "2026-03-26"
  }
]
```

### The same appointment through an Oath

An Oath on **Review samples** restricted the work referenced by the 14:00 Plan. The appointment kept the same key throughout the following reads.

| Local clock | Authoritative change | Calendar result at 14:00 |
| --- | --- | --- |
| 14:00 | Oath fulfilled, still active | **Scheduled Plan**, due, timing only. The restricted Task and historical Plan disappear. Both events remain readable. |
| 14:05 | Continue current Plan | **Scheduled Plan**, deferred, timing only. Event writes remain blocked. |
| 14:12 | Explicit release and Plan reconciliation | **Visit the station**, active. The stored `assignedAt` is 13:00 UTC and `started` is 13:12 UTC. The appointment stays at 14:00 local. |

The [example data](examples.json) includes the original snapshots, every projected day at 09:00 and 14:00, and the affected appointment after Continue and release. It is functional evidence. All [baseline captures](../investigation/Calendar.md) predate CAL-1.

## Native records and commands

| Owner | Responsibility |
| --- | --- |
| [Event commands](../../../main/events.cjs) | Allocate a UUID, validate the complete submission, edit the same record or delete it across all dates. Require a trimmed nonempty title. Omit blank optional Location and Description. Location is plain text even when it matches a managed path. |
| [Library work](../../../main/work.cjs) and [format validation](../../../main/work-format.cjs) | Keep one `events` array in the existing version 2 work file. An absent collection initializes empty in memory. Loading it needs no conversion write. Reject invalid stored ranges, zones, revisions and duplicate event IDs before proceeding. |
| [Command types](../../../contracts/work-commands.d.ts), [preload](../../../main/preload.cjs) and [main IPC](../../../main/app.cjs) | Route `event` actions through the existing window, frame and current-library session checks. The ordinary scoped work read returns the event records. Switching libraries invalidates the previous session even on return. |
| [Renderer operations](../../../renderer/work-operations.js) | Read the current snapshot with `ctx.events.list()`, `find(id)` and `canChange()`. Route `create`, `edit` and `remove` to the named create, edit and delete commands. Query `ctx.calendar.project(now)` independently of the visible Calendar. |

Every submission supplies an `operationId`. Edit and delete also require the original `id` and `expectedRevision`. An event starts at revision zero. An edit increments it even when switching between timed and all-day. A stale target or missing record rejects a new operation.

`LibraryWork.transaction` serializes commands, loads the current state and reconciles elapsed lifecycle boundaries. It checks Oath access before `runOnce`. The existing operation receipt and payload digest commit with the event. An exact authorized retry after a lost acknowledgement has no second effect. Different terms require a fresh operation ID. The existing pre-replacement comparison detects intervening file changes. Publication follows atomic persistence.

Past and future records use identical operations. Elapsed state is computed on read. Event operations add no Task activity, Plan history, Oath commitment, completion evidence or Progress record. There is no event workspace, attachment, cancellation archive, provider identity or conflict check.

## Date and time contract

- **Timed.** Each endpoint supplies `day` and `time` at minute precision. A new timed event uses the device zone. Editing a timed event retains its entry zone after travel. A supplied zone must match. [Plan time utilities](../../../contracts/plan-time.cjs) enumerate possible instants for each local endpoint. A gap fails. A repeated hour requires an explicit matching `instant` on each ambiguous endpoint. The end must be strictly later in absolute time, including when two different offsets show the same clock reading. Only the two canonical UTC instants and entry zone are needed for the range.
- **All-day.** Submit inclusive `startDay` and `endDay`. Store the first date and the exclusive next civil date without a zone. [Calendar time utilities](../../../contracts/calendar-time.cjs) validate four-digit-year dates and step through calendar components. The exclusive boundary must itself be representable. `eventRangeInput` recovers the inclusive final day or the original timed endpoints with exact offset choices.
- **Occupied days.** A timed range visits device-local day boundaries while strictly before its end. Midnight contributes no row on the following day. Local days can be shorter, longer or skipped entirely. Civil ranges keep their dates through travel. Each later occupied date contributes one continuation with the same event ID. Only the first timed row carries a start clock.

## One chronology with separate owners

[Calendar projection](../../../renderer/home/calendar-projection.js) reads one committed snapshot and a clock. It returns `today`, ordered `days` pairs of civil date and rows, and `nextChange` in epoch milliseconds. Only occupied days and Today are materialized. Each row has a permitted title, kind, source ID, local day, stable key and upcoming eligibility. Known times have an absolute ordering value and a local clock. Events add range flags, Tasks add overdue state and Plans carry lifecycle status.

Times sort across kinds by instant, then untimed rows and continuations follow. Remaining ties use the displayed title with the existing locale-aware numeric ordering, then kind and stable identity. Primary keys use kind and ID. Archive keys add the occurrence identity and continuation keys add the day. An event always reopens by its one source ID. A historical Plan needs the captured occurrence key. The query creates no stored copies of work and has no transition authority.

### Tasks

[Tasks](../../../main/tasks.cjs) retains eligibility, deadlines, completion and reopening. The query takes each allowed unfinished Task with a valid Due, including Future and Shelved workspaces. It ignores Start and the Home Active filter. The existing [Task time calculation](../../../renderer/tasks/task-presentation.js) interprets a timed deadline in local civil time and an untimed deadline through 23:59:59.999 on its due day. Overdue begins strictly after that boundary. The original day is retained. Completing, deleting or removing Due removes the row. Reopening publishes the current retained Due again. No change was required to the Task writer.

### Plans and history

[Plan and Planner](../../../main/plan.cjs) still own assignment constraints, activation and snapshots. Read `plan`, `scheduledPlans` and `history` at each record’s own `assignedAt`, converted to device time. A permitted title uses the first nonblank trimmed note line, falling back to **Scheduled Plan**. Empty provisional Plans, drafts and records without an assigned instant contribute no appointment. No duration is inferred.

| Authoritative operation | Effect on appointments |
| --- | --- |
| Immediate start or ordinary activation | A committed immediate Plan has its own assignment. Scheduled to active preserves the live key. A late activation leaves the point at the assigned time. |
| Correct an active start | Move the appointment to the corrected assignment. Actual activation remains recorded separately. |
| Reschedule | Moving an active Plan into the future retains a Rescheduled snapshot and a new live assignment with the same logical ID. Moving a scheduled appointment updates the live point. |
| Cancel a scheduled Plan or delete a live Plan | Remove that live point. Retain any earlier real snapshots. Create no additional history. |
| Finish, replace, reach midnight or wake late | Use the captured note and actual reason, including Finished, Replaced, Day ended, Time ran out and Never activated. On ordinary late reconciliation the latest due Plan activates. Earlier missed assignments can be archived without starting. |
| Oath handoff | A pending assignment can be due or deferred. Continue marks that assignment. Update Plan changes the effective Plan and scope while preserving the original pledge. Explicit release lets the owner reconcile pending work. |

Planner and Calendar share [the same occurrence key](../../../contracts/plan-time.cjs) through [Plan card](../../../renderer/plan/plan-card.js). Archived information stays independent of later edits to the live Plan.

### Oath enforcement and two approved interpretations

[Oath scope](../../../contracts/oath-scope.cjs) governs both the main command guard and renderer access checks. An active Oath, including a fulfilled Oath still in effect, permits inspection of all event fields and blocks all three writes. Explicit release restores writes. The event rule changes no other permissions.

Main’s `visibleWork` removes restricted Tasks and Plan history during an active Oath. The projection also checks logical Task ownership and attached Resource scope, hides history while the user is Oathbound and checks live Plan references before deriving titles. It never outputs Plan members or source notes as auxiliary metadata. A restricted Task cannot create an occupied date. An allowed timing-only appointment can occupy its own date.

1. **Plan notes during an Oath.** Existing scope checks address work references. There is no separate note permission. One missing, filtered or restricted reference makes the entire live appointment timing-only, even for mixed membership. It exposes **Scheduled Plan**, timing, routing identity and status. A note-only live Plan has no restricted reference and keeps its first meaningful line. This interpretation follows existing Planner access. CAL-3 must recheck access on opening and keep timing-only rows free of restricted details, including accessible names.
2. **Upcoming eligibility.** An unfinished date-only deadline remains eligible through its due day, below known times. A timed commitment qualifies before its start or deadline. Only a future event’s first day qualifies. Today’s all-day event is underway. Continuations, active or historical Plans, due or deferred handoffs and overdue Tasks do not count as new upcoming commitments. CAL-3 owns the minimum movement needed to expose two, or one if necessary.

## Updates and remaining dependencies

1. **Writes and reads.** [Renderer dispatch](../../../renderer/app.js) sends the current session to the named command. It ignores superseded sessions and older revisions. For ordinary commands `ctx.install` installs the returned state, calls `screen.refresh(group, action, id)` and emits `itacan-work-updated`. Layout-only dispatch has a direct state assignment. [Home](../../../renderer/home/home.js) currently refreshes Calendar on general, Task, Oath and selected workspace updates. Direct event and Plan refresh still belongs to CAL-3.
2. **Authoritative time.** Main’s `refreshClock` uses `nextPlanBoundary` and Oath boundaries. Focus, resume and timer expiry invoke `wake`, which reconciles through the library transaction and sends session-specific `work-changed`. The current renderer’s `onWorkChanged` calls `ctx.reloadWork` and installs the scoped read. The query neither fulfills an Oath nor activates a Plan.
3. **CAL-2.** Bind the temporary draft to its originating session and revision. Reuse [native date/time fields](../../../renderer/ui/field.js) and the working window. Default both dates to Today, timed with empty times. Resolve each repeated endpoint, retain retry terms, confirm deletion and support full read-only inspection while bound. No user-facing editor exists yet.
4. **CAL-3.** Reproject from committed state on installation and library change. Include event edits, Task state, Plan changes, Oath transitions, workspace attachments and file moves. Lifecycle reconciliation can accompany another command. Account for the layout shortcut and avoid rendering stale labels, actions or counts after scope changes. Use `nextChange` only for presentation. It gives the earliest upcoming visible event boundary, timed deadline expiry, pending assignment or local midnight. Recheck the device zone, date and clock on focus, visibility, resume and periodic checks, even if the date has stayed the same. Reuse [Agenda headings](../../../renderer/home/agenda-dates.js) and [browsing and return behavior](../../../renderer/home/event-agenda.js). Retire ordinary Start rows at cutover. No additional Plan or Oath timer is needed.
5. **CAL-4.** Derive occupancy only from nonempty authorized groups. An empty Today and a temporarily selected empty date supply no dot or persistent record. No month grid or indexing layer is included.

## Verification

The [receipt](verification.json) identifies the implementation, renderer tree, build hashes, environment and results. The [domain tests](../../../test/calendar.test.mjs) exercise real disposable library commands, controlled clocks, changed device zones, stale records, injected write failures, retry, permissions and recalculation. The [desktop check](../../../test/calendar.desktop.mjs) launches the built Electron app with a disposable profile and two libraries. It substitutes the folder chooser and runs with the renderer offline.

| Command from `Itacan/` | Result |
| --- | --- |
| `npm.cmd run build` | Production build passed |
| `npm.cmd test` | 102 passed, zero failed or skipped |
| `node --test --test-reporter=spec test/calendar.test.mjs` | All 15 focused tests passed again. These are included in the 102. |
| `node test/calendar.desktop.mjs` | Passed built bridge CRUD, stale and previous-session rejection, scoped reads, continuing Oath restrictions, release, persistence and ordinary Home checks. Zero renderer errors. |

On Windows the runs used the resolved temporary directory for both `TEMP` and `TMP` to avoid short-path aliases. The following PowerShell lines set those values for the test process.

```powershell
$env:TEMP = node -p "require('node:fs').realpathSync.native(require('node:os').tmpdir())"
$env:TMP = $env:TEMP
```

Node reported a non-fatal module-type warning when loading renderer JavaScript in the test process. No application module settings changed.

This review covers the native data path and chronology. The current launcher still displays the earlier Calendar. No external service, later batch, consolidation, publication or Phase 8 work is included.
