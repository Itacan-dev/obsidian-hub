# Native Calendar · approved Product specification

All 30 Product decisions are **approved, implemented and closed** across [CAL-1 through CAL-4](README.md). The approved interpretations and calibrations below govern the final application. The [original investigation](investigation/Calendar.md) and review reports retain their original scope.

## Responsibilities

| ID | Approved decision |
| --- | --- |
| **A1A** | One native Calendar on Home, with an expanded interface. |
| **A2A** | Allow overlapping commitments and equal times across entity types. Preserve existing Plan assignment restrictions. No new conflict-validation mechanism. |

## Native events

| ID | Approved decision |
| --- | --- |
| **E1A** | Independent library-level events with stable identity, required title, required temporal range, optional Location and Description. No required or optional workspace association in this initiative. |
| **E2A** | Timed events represent positive absolute intervals, retaining entry-zone information. All-day events represent civil date ranges. Support overnight and multi-day events. |
| **E3A** | Retain elapsed events. Allow ordinary creation, editing and confirmed deletion, including past events. No event completion state, cancellation archive or automatic Progress evidence. |
| **E4A** | Individual events only. Defer recurrence, reminders, invitations, attendees, multiple calendars, availability management and conferencing integrations. |

## Tasks

| ID | Approved decision |
| --- | --- |
| **T1A** | Calendar projects Due deadlines only. Start remains a task eligibility property. |
| **T2A** | Show all permitted unfinished deadlines on their actual dates, independently of workspace status. Overdue deadlines remain on their assigned dates. Completion removes the deadline. Reopening restores it. |

## Plans

| ID | Approved decision |
| --- | --- |
| **P1C** | Retain past, active and future Plan appointments at their assigned starts. Actual activation and recorded outcomes remain distinct. A captured occurrence has its own identity even when a live appointment retains the same Plan ID. |
| **P1.1A** | Include legitimately recorded immediately started Plans and advance schedules. Omit uncommitted drafts and provisional Plans. |
| **P2A** | Use the first meaningful line of the Plan note, with Scheduled Plan as the fallback when no usable note exists. Do not introduce a dedicated Plan title. |

## Oaths

| ID | Approved decision |
| --- | --- |
| **O1C** | Native events remain fully identifiable and inspectable during an Oath but cannot be created, edited or deleted. Apply the same restrictions after fulfillment while the user remains Oathbound. |
| **O2A** | Preserve existing Task and Plan access rules. Calendar must not bypass or independently redefine their permissions. |

## Chronology

| ID | Approved decision |
| --- | --- |
| **G1A** | Device-local chronology. Absolute timed events and Plan appointments are projected into the current device time zone. All-day dates and task dates retain their civil semantics. |
| **G2A** | Known times sort together chronologically, followed by date-only entries and continuations. A timed span shows its actual starting time on its first occupied day and a continuation on subsequent occupied days. Use alphabetical titles and stable identity for remaining ties. |
| **G3A** | Occupied days plus Today, with the single temporary X3A exception. Preserve established relative date-heading conventions and browsing in both directions. |
| **G4A** | Start from Today and move only as much as necessary to expose the next two upcoming commitments, falling back to one when necessary. Preserve the existing Agenda continuity and return-position principles. |

## Compact Calendar

| ID | Approved decision |
| --- | --- |
| **C1B** | Use the existing semantic Lucide entity icons, neutral at rest, with exceptional status wording where necessary. Retain the quiet single-line Agenda presentation. |
| **C2A** | One row action opens the permitted owner workflow. Timing-only appointments withhold Planner details. Applicable pending and deferred appointments use the Oath interface. No inline task completion, independent Plan execution or drag rescheduling. |

## Creation and editing

| ID | Approved decision |
| --- | --- |
| **W1A** | The plus menu offers New event, New Plan and New task in that order. Creation defaults to Today independently of browsing position, with ordinary Task defaults retained. |
| **W2A** | Reuse existing Task and Plan creation workflows. Open the existing Add task window with Due expanded initially but not required or automatically assigned. |
| **W3A** | Dedicated shared Add/Edit event interface, using the existing working-window architecture, temporary draft, native date/time fields and one authoritative submission. Read-only inspection during Oaths. |
| **W3.1A** | New events initially have both dates set to Today, timed mode selected and both times empty. |

## Expanded Calendar

| ID | Approved decision |
| --- | --- |
| **X1B** | Continuous expanded Agenda with a month navigator. |
| **X2A** | Selecting a date jumps within the continuous Agenda. Earlier and later groups stay available and creation defaults stay unchanged. |
| **X3A** | Explicit selection of an empty date temporarily reveals that date with No entries. No stored placeholder record. |
| **X4A** | The navigator follows Agenda scrolling, while month arrows allow independent browsing until date selection or renewed Agenda navigation. |
| **X5A** | One neutral occupancy dot per date containing authorized Calendar entries. |
| **X6A** | Side-by-side navigator and Agenda when space permits, with a collapsible navigator above the Agenda at narrow widths. Compact Calendar remains Agenda-only. |

## Future compatibility

| ID | Approved decision |
| --- | --- |
| **F1A** | Independent native Calendar with clean future integration boundaries. Google Calendar integration, external synchronization and provider-specific functionality remain outside this initiative. |

## CAL-1 · Product approval

Product approved [CAL-1](cal-1/README.md) at review candidate `7f6379c`, including implementation `b9bf464537d44039b5106e0bbbe51cc7e0a0d3e3`, architecture, temporal semantics and reported verification. The following interpretations are part of the approved register.

- **O2A and P2A.** During an Oath, a live Plan containing a missing, filtered or restricted work reference receives a neutral Scheduled Plan representation. A note-only Plan remains identifiable under the existing Plan permission model.
- **T2A, G2A and G4A.** An unfinished date-only deadline remains eligible as an upcoming commitment throughout its due day, positioned below known times.

## CAL-2 · Product approval

Product approved [CAL-2](cal-2/README.md) at review candidate `dbd730f`, including implementation `ce97a497db6466ad02e9aed567f093b7f9dff5aa`, reported verification and all three calibrations. Product accepted the supplied [Light Edit event capture](cal-2/captures/light-edit.png). The remaining gallery captures are supporting evidence without separate Product visual inspection.

- Retain the 560 px content-height event window, 44 px Calendar identity, 16 px ordinary property spacing and directly visible properties.
- Retain the three-row Description and shared native 41D date and time controls. Keep one scrolling body with stationary header and footer.
- Use **Delete** in the editor and **Delete event?** in the confirmation.
- Preserve both displayed dates on an All day toggle. A timed end at midnight excludes that day. Switching to All day includes the displayed end date. Retain clock values temporarily for a reversible toggle in the same draft.
- Retain full read-only Event details during active and fulfilled-but-continuing Oaths and the [documented adjustment paths](../ui.md#adjust-the-native-event-window).

## CAL-3 · Product approval

The native Agenda now uses A1A, T1A–T2A, P1C–P2A, G1A–G4A, C1B–C2A and W1A–W2A in ordinary Home. O1C and O2A continue through fulfillment. New event opens the approved CAL-2 window. The shared menu retains the Planner and task workflows. Calendar is the first of five expanded Home destinations. CAL-3 established the continuous expanded list. CAL-4 adds the month navigator to that same list.

Product approved [CAL-3](cal-3/README.md) at `27b688b`, including implementation `bc2d02bda435aca8d1991d36374c67fb43e6d191`, reported verification and all proposed calibrations after reviewing [all 28 embedded captures](cal-3/gallery.html).

- Retain the derived Standard row measurements of 36.30 px Comfortable and 28.30 px Compact, 14 px title and 13 px status. Keep the existing day headings and separators, 17 px semantic Lucide icons, 6ch time lane and 8 px gaps reducing to 4 px under constraint.
- The centered 720 px expanded maximum applies to the Agenda alone. The month navigator has its own space. Keep the [manual adjustment paths](../ui.md#adjust-calendar-and-progress).
- Retain muted elapsed events and historical Plans, accent Active status and semantic overdue treatment. Keep All day, the dash for untimed deadlines and timed continuations, Continued and actual recorded Plan outcomes.
- Accept timing-only inspection without access to unauthorized Planner details. Applicable pending and deferred rows enter the existing Oath interface.
- Carry forward the [verification qualifications](cal-3/verification.md), including the intermittent document-tab reordering timeout. Successful reruns do not establish permanent resolution.

## CAL-4 · Product approval

Product approved X1B–X6A at review candidate `6d4ebc4ed3f4e672235583b6e1c4f774a4665195`, including implementation `bfd42456d7955963fa9981fd447eab2060226e12`, visual presentation, [keyboard contract](cal-4/README.md#keyboard-contract) and [reported verification](cal-4/verification.md), after reviewing [all 18 captures](cal-4/gallery.html).

- **Presentation.** Center the navigator, divider and Agenda together. Use 24 px on each side of the 1 px divider. Keep the approved 720 px Agenda cap and the shared header independent. Start weeks on Monday, format month and weekday names locally, leave adjacent dates blank and reserve six week rows.
- **Targets.** At Standard use 14 px for the month heading, 12 px for weekdays and 36 px for dates. Date targets grow with text. Keep 36 px month commands, 4 px gaps and one neutral 4 px dot for a nonempty authorized group. Outline Today. Fill the viewed date, including when both coincide. Keep the inset keyboard ring.
- **Navigation.** Follow the leading Agenda day. Retain an independently browsed month through restoration and refresh until date activation, a new Agenda scroll or Back to today. Offer the latter during expanded independent browsing even at the calculated default. Keep focus separate from activation. Retain the one temporary empty day until its anchor changes, it acquires a record, a new jump replaces it or Calendar resets.
- **Fit.** Reserve 22 body em of usable Agenda width plus the actual gutter. Stack below the measured combined width. Start the stacked navigator closed, remember its disclosure for the Home visit and limit its open height to half the content.

The [manual adjustment paths](../ui.md#adjust-calendar-and-progress) and [temporary day and browsing rules](cal-4/README.md#navigation-and-continuity) are approved. Month dimensions and the observed 648, 705 and 778 px content thresholds derive from the active typography, layout and scrollbar. Keep them as measurements. The two reversible trials remain comparison evidence.

## Authority and prior decisions

- **B2, C5 and CAL-01–03.** A1A, W1A, W3A and F1A replace the external-only scope and the rule excluding a Calendar plus. Calendar owns its library events and combines authorized projections from independent owners. No external connection is necessary.
- **CAL-08–15.** C1B and C2A replace passive rows with one owner-directed action. G2A restores the actual clock on the first day of a timed span. Retain the single-line hierarchy, aligned time lane, separators, elapsed styling, sticky headings and keyboard access to full titles.
- **49D and 41D.** T1A ends the ordinary Calendar Start projection at CAL-3. Start and Due stay in Tasks with existing eligibility, native controls and completion behavior. W2A expands the Due property for Calendar creation. W3A adopts the shared pair in the event window. No Task or Plan record is copied into Calendar.
- **P1C, P1.1A and O1C.** Keep recorded Plan appointments after activation. Preserve the difference between assignment, activation and captured history. During an active or continuing Oath retain full event inspection and enforce read-only access. These replace the investigation’s scheduled-only and Busy proposals. R1–R5, D4 and D5 still govern Plan and Oath transitions, access and recovery.
- **C0, C5 and MOTION-04.** X1B–X6A replace Agenda-only expansion with a month navigator beside the same continuous Agenda. Keep the approved panel budget, header collision handling, return and browsing anchors, shared expansion host, focus, interruption and reduced motion. The month is a navigator. No Week or Month mode switch is approved.

Earlier records retain their historical scope. See the [reconciled specification](../phase-5/reconciliation/product-specification.md), [6.2 approval](../phase-6/implementation-6-2/README.md), [6.3 lifecycle](../phase-6/plan-oath-lifecycle.md), [Tasks closure](../tasks-refinement/closure/README.md) and [UI conventions](../ui-conventions.md).
