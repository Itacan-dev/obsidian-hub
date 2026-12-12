# CAL-2 · Native event editor

**Product approved at `dbd730f`** · Implementation `ce97a497db6466ad02e9aed567f093b7f9dff5aa` · [Approved scope](../decisions.md#cal-2--product-approval) · [Sequence](../README.md)

[Open the 14-image renderer gallery](gallery.html) · [Measured behavior and stored examples](captures/renderer.json) · [Verification record](verification.json) · [Manual adjustment paths](../../ui.md#adjust-the-native-event-window)

One window handles creation, editing and read-only inspection. The editor uses the existing Calendar commands and library file. Home still shows the existing Calendar, including Task Start rows. The new interface has no ordinary entry point in this batch.

## Approved calibrations

1. **Keep the 560 px content-height window.** Show Title, All day, both endpoints, Location and Description directly. Retain the 44 px Calendar identity, shared separators, one scrolling body and stationary actions. The [Light](captures/light-edit.png) and [Dark](captures/dark-edit.png) captures use the same event.
2. **Keep the displayed dates when toggling All day.** The final date becomes inclusive, including when a timed event previously ended at midnight. The editor displays “The end date is included.” This choice can change which dates the event occupies. The example below shows the consequence.
3. **Use Delete in the editor and Delete event? in the confirmation.** At 400 px with Extra large text, [Delete](captures/constrained.png) kept all three peers at 83.22 px. The [longer caption trial](captures/constrained-label-trial.png) triggered the shared allocator’s intrinsic fallback at 127.98, 83.22 and 68.53 px. The shorter caption preserves equal widths with the existing allocator. The [confirmation](captures/delete.png) names the event and states that deletion applies to every date.

Product accepted the supplied Light Edit event capture and the reported verification. Other gallery images remain supporting evidence without separate Product visual inspection.

## Editing contract

[The editor](../../../renderer/calendar/event-editor.js) accepts the current renderer context and an optional event ID. Opening reloads scoped library work, checks the originating session, then resolves the current record by ID. A missing target fails. Each visit uses a local draft.

| Mode | Behavior |
| --- | --- |
| [Add event](captures/light-add.png) | Title has focus. Both dates are Today in the device zone. Timed mode is selected, both clocks are empty and both optional text fields are blank. No implied duration. |
| [Edit event](captures/overnight.png) | [eventRangeInput](../../../contracts/calendar-time.cjs) recovers inclusive civil dates or entry-zone clock values with the selected instants. Save edits the same ID with the opening revision. Delete targets the entire original ID and revision. |
| [Event details](captures/details.png) | While bound, including after fulfillment, expose a selectable definition list with full Title, all-day status, both endpoints and any Location and multiline Description. Timed values include the original zone and individual offsets. The body is keyboard-scrollable. Close is the only footer command. |

Title is required and whitespace alone fails. Location is ordinary optional text. Enter in Title or Location submits through the form. Enter in Description inserts a line break. Cancel, the header close and Escape discard the draft. An open native picker receives Escape first. Delete opens on Cancel and a cancelled confirmation returns focus to Delete.

### Date, time and conversion

Each Start and End pair uses [dateTimeField](../../../renderer/ui/field.js). Incomplete native segments block submission. Removing a clock preserves its date. Removing a date clears and disables only its clock. Neither endpoint moves the other.

Switching to All day hides and disables both clocks. Existing clock text survives reversing the switch in the same draft, including a literal 00:00. Hidden values do not enter a civil submission. Reopening a saved all-day event and switching to timed gives two empty clocks. A changed endpoint or mode invalidates its offset choice. An unchanged stored repeated-hour endpoint retains its exact instant through ordinary edits.

**Recorded conversion in Europe/Stockholm** · The same ID occurs at each revision in [the renderer receipt](captures/renderer.json) under `conversions`.

| Revision | Displayed input | Stored range | Occupied dates |
| --- | --- | --- | --- |
| 1 · Timed | 11 Dec 2026 23:30 to 12 Dec 01:15 | 11 Dec 22:30 UTC to 12 Dec 00:15 UTC | 11 and 12 Dec |
| 2 · Timed | 11 Dec 23:30 to 12 Dec 00:00 | 11 Dec 22:30 UTC to 11 Dec 23:00 UTC | 11 Dec only |
| 3 · All day | 11 Dec through 12 Dec | `[2026-12-11, 2026-12-13)` with no zone | 11 and 12 Dec |

The extra date in revision 3 follows from retaining both displayed dates. To cover only 11 December in All day mode, set both dates to 11 December. There is no automatic subtraction of a day or adjustment of duration.

- **Travel.** Existing timed events keep their entry zone. A [visible hint](captures/entry-zone.png) distinguishes Stockholm from a New York device. The test edited 06:30–09:00 Stockholm while in New York and verified 05:30–08:00 UTC on disk. A separate all-day record converted to timed in New York took that device zone. A new timed draft whose device zone changes before submission requires review.
- **Clock changes.** Both endpoints reject nonexistent times. The editor and Planner share [offsetOptions](../../../renderer/ui/field.js) and the existing [instant enumeration](../../../contracts/plan-time.cjs). Planner keeps its own inputs and lifecycle. In the [repeated hour](captures/repeated-hour.png) on 25 October 2026, 02:30 at GMT+02:00 and 02:30 at GMT+01:00 saved as 00:30 and 01:30 UTC. Equal instants and reversed ranges failed. [Invalid range](captures/invalid-range.png)

## Writes, retries and permissions

The [dialog](../../../renderer/ui/dialog.js) makes the form inert during submission. The editor rechecks the library session and current permission before invoking the [named operations](../../../renderer/work-operations.js). Each distinct action and payload gets its own operation ID within the visit. Exact retries reuse it. Expected revision stays fixed, so changed terms cannot overwrite a newer record. The [CAL-1 transaction and receipt](../../../main/work.cjs) remain authoritative.

A failed write leaves the draft and inline error available. Tests interrupted the final rename both before replacement and after a successful replacement with a lost acknowledgement. Exact retries produced one creation, one edit revision or one deletion. Repeated clicks, Enter and Escape during a held write could neither submit again nor close early. Stale and deleted targets and a superseded main-process session were rejected.

An `itacan-work-updated` scope change invalidates a write visit when its library changes or event writes become restricted. The shared optional abort signal closes that visit and any pending confirmation. A draft withdrawn this way is discarded. No write resumes automatically. The main process independently rejected create, edit and delete during each bound state. Explicit release allowed a fresh edit. Event commands produced no activity or Progress evidence.

## Measurements and adjustment owners

| Measurement | Result and owner |
| --- | --- |
| Ordinary Edit event | 560 × 652 px at Standard and Comfortable with a 1200 × 900 viewport. Full-width inner rules measured 526 px each. [Shared window envelope and rules](../../../renderer/ui/shared.css) |
| Identity and spacing | 44 px official Lucide calendar, 16 px property gap and 79 px three-row Description. [Icon intent](../../icon-refinement/intents.md) and [event body](../../../renderer/calendar/event-editor.css) |
| Native inputs | 36 px high at Standard. Leading and removal glyphs measured 16 and 14 px. Both targets measured 24 px. Extra large allowed intrinsic height to grow to 38 px. [41D controls](../../ui.md#adjust-native-date-and-time-fields) |
| Narrow layout | 368 × 646 px in the 400 × 760 trial with Extra large text. Zero horizontal overflow and 224 px of vertical body travel. Header and footer coordinates stayed fixed. |
| Reversible trial | Width 560 → 600 px, identity 44 → 48 px, property gap 16 → 12 px, field height 36 → 40 px and Description three → five rows (79 → 119 px). Both rules grew by 40 px. Restoring the controls reproduced every original measurement. |

The [layout check](../../../test/calendar-editor-layout.mjs) inspected Chromium’s internal segment wrapper and available editor width. At a 380 px viewport, using the Task track minimum without its Task-specific stacking rule left 77.5 px for an empty date needing 84.67 px. Event tracks now reserve 6.25 em of text plus the actual shared padding and border at both edges. At that width the pair stacked and left 233 px for the segments.

All 312 native fields fit across 78 cases covering 13 widths from 360 to 620 px, empty and populated values, three text sizes and both densities. The smallest measured spare width was 2.83 px. [Task comparison](captures/task.png) retained the 560 px window, native geometry, date dependency and 440 px stacking rule. At 441 px Task Start stayed side by side at Standard and stacked at Extra large.

## Verification and limits

The [controlled check](../../../test/calendar-editor.desktop.mjs) first verifies the ordinary served build. For one disposable process it compiles the renderer entry in memory with the production editor and two test calls for opening and reloading. The existing renderer context, work dispatch, preload, main commands and persistence are exercised. CSS and static assets match the production build. A cold ordinary launch with a fresh profile reopened the same records, matched the original asset hashes and exposed no test entry. No test hooks ship in Home.

The [gallery](gallery.html) shows actual Electron windows with controlled data. The longer Delete caption is a reversible renderer trial. No schematic screens are included. The fixture starts on 10 December 2026 at 10:00 local. The clock and device zones are controlled in the disposable processes. Real picker targets and Alt+Down opened Chromium’s popups. Keyboard selection changed 11 to 12 December and 14:20 to 15:20. The separate native popups are outside the window captures.

From `Itacan/` on Windows, the runs resolved the temporary directory first.

```powershell
$env:TEMP = node -p "require('node:fs').realpathSync.native(require('node:os').tmpdir())"
$env:TMP = $env:TEMP
$env:TZ = 'Europe/Stockholm'
```

| Command | Result |
| --- | --- |
| `npm.cmd run build` | Production build passed |
| `npm.cmd test` | All 102 domain tests passed, zero skipped |
| `npm.cmd run test:design-lab` | All 120 appearance combinations passed, including shared control, keyboard, validation, focus and narrow-layout checks |
| `node test/calendar.desktop.mjs` | CAL-1 bridge, permissions, session isolation and ordinary Home passed |
| `node test/calendar-editor.desktop.mjs docs/calendar-refinement/cal-2/captures` | All ten focused groups passed with zero renderer errors. Omit the output directory to run without replacing review evidence. |

The CAL-1 desktop check still reports Node’s non-fatal module-type warning. This is focused verification on Windows, Electron 45.4.1, en-US, 100% scale. Very narrow sizes use emulated viewports below the ordinary desktop minimum. Other locale segment orders, OS scaling, touch, physical IME and screen-reader output remain unverified. The gallery was checked at 1240 and 390 px with all images loaded and no horizontal overflow.

CAL-2 stops here for Product review. Creation commands in Home, Agenda routing, production cutover and month navigation remain outside this batch. The checks do not establish release readiness.
