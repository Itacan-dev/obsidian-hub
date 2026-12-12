# CAL-4 · Expanded month navigator

**Ready for Product review.** [Open the offline gallery](gallery.html) · [Decision register](../decisions.md#cal-4--awaiting-product-review) · [Verification](verification.md) · [Measurements and PNG hashes](renderer.json) · [Manual adjustment guide](../../ui.md#adjust-calendar-and-progress)

Implementation `bfd42456d7955963fa9981fd447eab2060226e12` follows the CAL-3 approval record `16682ed` on `implementation/calendar-refinement`. The [six expanded Calendar decisions](../decisions.md#expanded-calendar) govern scope. The choices below await review. Closure needs separate authorization.

The gallery holds **18 original PNGs** from the compiled offline app. Select an image to enlarge it, use the arrows to compare, or save the original. The last two images change one presentation setting at a time. Compare both against image 01.

## Decisions for review

| Topic | Recommendation and reasoning | Captures |
| --- | --- | --- |
| Composition | Center the combined month, divider and Agenda. Keep 24 px on either side of the rule. The trial aligned to the left leaves all 151 spare pixels at one edge. The approved 720 px maximum still belongs to the Agenda alone. | 01–03, 18 |
| Grid | Use Monday first, as in annual Progress. Format the Gregorian month, year and short weekday names with the renderer locale. Leave adjacent dates blank. Reserve six rows so a change of month never shifts the list below it. A four-week February leaves two rows of breathing room. | 01, 05, 10, 12 |
| Targets and states | Use 36 px dates at Standard and enlarge them with text. Keep 4 px gaps, a single 4 px dot and 36 px month commands. Outline Today, fill the viewed date and use the fill alone when they coincide. An inset keyboard ring remains distinct. The 44 px trial costs 56 px of width and 48 px of height at Standard. | 01–02, 04, 11, 13, 17 |
| Browsing | Offer Back to today whenever the expanded month is independently browsed, including when the Agenda is already at its calculated default. This gives an explicit way to return without finding the original month. Keep one temporary empty group until the user leaves that day or a real group takes its place. | 04–10 |
| Narrow arrangement | Start collapsed on first entering the stacked layout. Remember disclosure state for this Home visit. Reserve at least 22 body em of readable Agenda space alongside the month. When the pair cannot fit, put the disclosure above the Agenda and allow the open month at most half the available height. | 14–16 |

## Measured fit

CSS pixels at 100% zoom on the review renderer. Both Classic themes and both densities gave the same width transitions. Read the **content width** column as the first width that fits the pair. Each preceding pixel stacked. Whole-window measurements include the dashboard insets of this run and are for reproduction only.

| Text | Date side | Month width × height | Heading / weekday | Content width | Agenda at transition | Observed window |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Standard | 36 | 276 × 316.80 | 14 / 12 | **648** | 308 | 729 |
| Large | 38.25 | 291.75 × 332.53 | 15.87 / 13.60 | **705** | 349 | 789 |
| Extra large | 42.75 | 323.25 × 361.78 | 17.73 / 15.20 | **778** | 390 | 866 |

The fit test adds the measured month, two column gaps, divider, 22 times the actual body font size and the actual scrollbar allowance. At Standard the components were 276 + 48 + 1 + 308 + 15 = 648. The 1320 px window provided **1211 px** of content. With the 720 px list and 15 px scrollbar the centered pair used 1060 px, leaving **75.5 px per side**. The larger-cell trial left 47.5 px per side. Clearing each trial restored the full baseline measurement.

At a 400 px window, the 323 px content track left 308 px for Agenda rows. Extra large dates fitted at about 42.72 px wide. The shortest measured title lane in the fixture was 130 px. Across all twelve combinations, the list had 757–769 px of internal height closed and 439–496 px open. The dashboard retains its existing panel budget, so a short window can also require scrolling the Home page. An additional 420 px content-height trial forced the month to scroll within 210 px. Its sticky controls stayed above the focused date. The ordinary Agenda has one scroll region throughout.

## Navigation and continuity

- **One authority.** The [Agenda](../../../renderer/home/event-agenda.js) passes the same [authorized projection](../../../renderer/home/calendar-projection.js) to the [navigator](../../../renderer/home/month-navigator.js). The leading day at the sticky edge supplies the viewed date. A displayed-month override and a keyboard stop belong to this instance. There is no new query, clock, index, stored selection or integration. The [civil helpers](../../../renderer/home/agenda-dates.js) reuse CAL-1 day shifts and UTC calendar components for weekday and month arithmetic.
- **Browse and follow.** The month commands and keyboard movement across a month boundary change only the displayed month. The override survives record reads, focus, layout restoration, hiding and showing the navigator, and returning through the month arrows. When its month excludes the leading day, no date in that grid is filled. A jump, an actual new Agenda scroll or Back to today ends the override. Changes to the header height, motion clamps and restoration of the last written scroll offset do not count as deliberate scrolling.
- **Jump.** Activation aligns the target heading with the viewport top. The list retains earlier and later groups. A measured trailing spacer supplies only the space needed to reach a late target. Heading alignment survives type and density changes. Within a group, the surviving occurrence and its offset remain the browsing anchor, with the existing neighbor fallback. The plus menu still uses each owner's normal creation defaults. The selected date is never passed to a creation command.
- **Empty days.** Occupied dates and Today stay in chronological order. A jump to a different unoccupied day adds one local section with **No entries**. Selecting another date first removes the old section. Independent month browsing leaves it in place. Scrolling far enough to change the leading day removes it after saving the surviving anchor. Redrawing the list reinserts it only if still empty. A newly occupied date or a date that becomes Today uses its ordinary group. The supplement has no dot or record identity.
- **Return and reset.** Collapse and switching expanded Home panels preserve a temporary anchor. Back to today discards it and recomputes the original two-upcoming default or its fallback. In the dense check the return offsets were 206 px wide and 451 px stacked, while selecting Today's heading went to zero. Leaving Home, switching libraries or losing the authoritative read clears the transient state. A failed read shows **Calendar unavailable**, removes all dates and dots, and never claims the missing records are empty. A successful read rebuilds the authorized grid.
- **Scope.** A dot means that at least one entry is in that projected day. This includes event continuations up to the exclusive end, live and permitted historical Plan occurrences, timing-only appointments and permitted unfinished Task deadlines. One entry and many look the same. The label adds only **Has entries**. The grid receives no record titles or counts in names or tooltips. Main retains Plan and Oath transitions. Timing-only appointments cannot open restricted Planner content. Applicable pending and deferred rows still use the Oath interface.

## Keyboard contract

| Input | Result |
| --- | --- |
| Tab through the month | Reach the month commands and one date in the grid. In stacked mode the month heading is also the disclosure. When closed it is the only month control in the tab order. Compact Calendar exposes none. |
| Left / Right, Up / Down | Move by one civil day or one week, crossing months as needed. Home / End move to Monday / Sunday of the focused week. |
| Page Up / Page Down | Previous / next month. Shift changes the step to a year. Clamp the date to the last valid day of a shorter month. |
| Enter or Space on a date | Jump and keep focus on that date. Focus movement or hover alone never jumps. Tab enters the Agenda scroller. The next Tab reaches the first available row at or below the sticky edge, falling back to the nearest preceding row beyond the last entry. |
| Focus during changes | A retained date keeps focus through updates. If following replaces the focused month, focus moves to its new viewed day. Stacking with the grid closed moves hidden focus to the disclosure. Widening can return it to the grid. Collapsing Calendar restores the shared Expand Calendar command. |

Dates expose the full civil date, Today, viewed status and permitted occupancy as applicable. The grid also marks the viewed cell as selected and Today as current. Weekday headers expose full names. The [adjustment guide](../../ui.md#adjust-calendar-and-progress) identifies the local geometry, typography, focus, indicator, divider, sizing and disclosure owners.
