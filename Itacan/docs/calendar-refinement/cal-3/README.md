# CAL-3 · Unified Calendar

**Product approved at `27b688b` after reviewing all 28 embedded captures.** Implementation `bc2d02bda435aca8d1991d36374c67fb43e6d191` follows the CAL-2 approval record `50aec28` on `implementation/calendar-refinement`. The [Product register](../decisions.md) records the approved scope and calibrations.

[Open the portable gallery](gallery.html) · [Measured renderer results and PNG hashes](renderer.json) · [Ordinary launcher](launcher.json) · [Verification and reproduction](verification.md) · [Manual adjustment guide](../../ui.md#adjust-calendar-and-progress)

The gallery contains 28 original PNGs embedded in one offline file. Select an image to enlarge it, step through with the arrow keys or save its PNG. These are captures of the compiled app with disposable library data and controlled clocks. Capture 10 changes only the expanded width for comparison. No illustration or alternative implementation is used.

## Product review

| Review item | Recommendation | Captures |
| --- | --- | --- |
| Row rhythm and identities | Keep a single quiet button. Use the existing Calendar, Plan and Tasks Lucide identities at 17 px, with an 8 px gap and 6ch time lane. The lane fits both tabular HH:mm and All day. Keep a dash for a date-only task or timed continuation. | 01–03, 11–14 |
| Status | Keep titles primary. Use muted text for elapsed events and recorded history. Show the recorded Plan reason, including Never activated. Use the existing accent for Active and overdue ink for the deadline and Overdue label. Use Continued for spans and Due or Deferred for unresolved handoffs. An ongoing event retains its ordinary title and actual start. | 01–05, 08–09, 23–28 |
| Expanded width | Keep 720 px centered for day groups. The full 1,196 px trial fits more of a long title but separates short titles from their statuses. The narrower group keeps the time, identity and status easier to scan together. Both versions use the full panel header and one scroller. | 08–10 |
| Restricted routing | Keep a neutral Scheduled Plan with its assigned time. If timing is the only permitted information and no handoff applies, expose the reason the row is unavailable and keep it out of Planner. Due and deferred rows enter the existing Oath window. | 23–28 |

The last point is the routing limit for review. A timing-only future or active row can receive focus, with `aria-disabled` and an explanation. It cannot safely open a normal editable Plan. A deferred row identifies its time and explains the pending release in The Oath. **Continue current Plan** consumes that choice. Calendar offers no second decision on the same deferred appointment. Another eligible appointment can offer **Update Plan** under the existing rules. Only the Oath owner changes scope or releases the Oath.

## What changed

- **One native view.** The [Home registration](../../../renderer/home/home.js) always places Calendar first. Both sizes share one [Agenda](../../../renderer/home/event-agenda.js), its scroll position, sticky relative day headings and contextual Back to today action. The switch order is Calendar, Plan, Tasks, Workspaces, Progress. Project and Resource keep Files, Tasks, Progress.
- **One chronological input.** The [CAL-1 projection](../../../renderer/home/calendar-projection.js) reads committed library events, unfinished authorized Due deadlines, live assignments and exact historical Plan occurrences. It supplies Today and occupied dates, the display order, status, upcoming eligibility and next presentation boundary. A timed span shows its actual first start and a continuation on later occupied dates. Midnight ends stay exclusive. All-day dates and task dates stay civil. Overdue tasks stay on their original date. No stored mirror, synthetic duration or new history is involved.
- **Creation.** The [Calendar owner](../../../renderer/home/calendar.js) supplies New event, New Plan and New task to the shared menu. Creation starts from Today regardless of scroll position. The approved [event editor](../../../renderer/calendar/event-editor.js) starts timed with empty clocks. [Planner](../../../renderer/plan/planner.js) retains provisional and scheduled draft behavior. The [task editor](../../../renderer/tasks/task-editor.js) opens Due without assigning or requiring it. Undated tasks remain in Tasks.
- **Inspection.** An activation reloads the session and resolves the permitted occurrence. Event dates lead back to the same event. A deadline opens Edit task. The live Plan and its rescheduled history can share a logical ID. The historical route uses its occurrence key. The selected card opens on its recorded assigned day and retains the original-zone time display. The fixture shows 17:20 in Stockholm and 01:20 the following day in Tokyo.
- **Permissions.** Active and fulfilled-but-continuing Oaths keep full event inspection, disable New event and deny writes in main. Task and historical restrictions remain in force. Changes invalidate menus and stale inspection text. Planner suppresses restricted sibling details and the [Oath owner](../../../renderer/oath/oath.js) uses neutral names on restricted choices. Note-only Plans retain their labels. The existing active Plan execution surface remains with Plan.
- **Freshness.** Home passes every accepted snapshot to Calendar, including layout, ownership, attachment and file changes. A Plan or Oath identity change also refreshes sibling panels. The main process still reconciles time and publishes work updates. One Agenda timeout follows the projection boundary with a minute ceiling, supplemented by focus and visibility checks. Equal projected contents keep their DOM. Failed or incomplete reads withdraw rows and show Calendar unavailable. A subsequent successful read restores them. Only a confirmed empty day says No entries.
- **Continuity.** Actual row and sticky heading bounds determine the least movement for the next two eligible starts or deadlines. One is enough when two cannot fit. A resize at the default recalculates it. Browsing follows a surviving identity and offset, then an adjacent row or nearby day. Ordinary mutations keep the browsing position. Returning Home resets it. The shared motion host retains reversal, interruption and reduced motion. The header grid allows the strip to scroll before actions leave the panel.

## Measured geometry

The ordinary 1,320 × 960 window used Standard text, Comfortable density, 100% zoom and scale factor 1. Values are CSS pixels. A reserved scrollbar and protected dashboard insets remain in place.

| Measurement | Compact | Expanded | Full-width trial |
| --- | ---: | ---: | ---: |
| Panel | 405.66 × 376 | 1,241 × 848 | 1,241 × 848 |
| Agenda viewport height | 309 | 781 | 781 |
| Day content width | 360.66 | 720 | 1,196 |
| Heading / row height | 42.89 / 36.30 | 42.89 / 36.30 | 42.89 / 36.30 |
| Time / icon / gap | 45.28 / 17 / 8 | 45.28 / 17 / 8 | 45.28 / 17 / 8 |
| Title / status type | 14 / 13 | 14 / 13 | 14 / 13 |

In the dense fixture a single upcoming reading needed 133 px of scroll. Two needed 169 px. The larger viewport could show both from Today. At 400 px window width the day track measured 308 px. The local gap fell to 4 px. All 24 constrained configurations had zero horizontal list overflow and the same title origin within each list. The narrowest measured title lane was 129.88 px. The switch strip can scroll independently. Capture 12 uses a taller window to show the whole expanded panel.

| Text | Comfortable row | Compact row | Time lane |
| --- | ---: | ---: | ---: |
| Standard | 36.30 | 28.30 | 45.28 |
| Large | 38.98 | 30.98 | 51.30 |
| Extra large | 41.70 | 33.70 | 57.34 |

## Gallery index

| Captures | Contents |
| --- | --- |
| [01–07](gallery.html#section-0) | Both compact themes, outcomes, earlier dates, dense positioning, sparse and empty states |
| [08–14](gallery.html#section-7) | Both expanded themes, full-width comparison, constrained sizes, density and keyboard inspection |
| [15–18](gallery.html#section-14) | Ordinary plus menu, Add event, Planner draft and optional Due |
| [19–22](gallery.html#section-18) | Event continuation, historical occurrence, original-zone Plan and Edit task |
| [23–28](gallery.html#section-22) | Active Oath, disabled event action, Event details, handoff, deferral and changed scope |

Product accepted the restricted routing limitation and the [manual adjustment paths](../../ui.md#adjust-calendar-and-progress). The 720 px cap applies to the Agenda alone. Keep the [test qualifications](verification.md), including the intermittent tab-reordering timeout, open across later batches. The next commissioned work is CAL-4 only.
