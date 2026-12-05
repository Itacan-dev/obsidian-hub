# Phase 6.3c · Home Plan, Planner and Regular Oath

**Product decision following this review.** Product approved the implementation and verification recorded below, the 376 / 460 px reference defaults, the existing card and artwork geometry, and the Planner, Add to Plan and Oath windows. The following report and its measurements document the submitted build. Product subsequently approved the final compact-task and side-entry changes and formally closed Phase 6. [Closure record](../README.md) [Final presentation and six matched captures](final-presentation/README.md)

**Original implementation submission.** Home now shows an executable compact Plan and a three-column date browser. Planner, Home and Make an Oath use the same Plan-card construction. Review your Oath displays the complete selected work, the actual workspace scope and the original declaration. At this submission the 376 / 460 px tracks were provisional. Product later approved them as the reference defaults. Product approved the preceding functional implementation and its verification. [6.3b approval and retained evidence](../implementation-6-3b/README.md) · [Dated lifecycle and scope rules](../plan-oath-lifecycle.md) · [Adjustment guide](../../ui.md#adjust-planner-and-the-regular-oath)

## Product review captures

All captures come from the built offline Electron renderer at 100% zoom. Both themes used separate disposable libraries populated through the application’s work commands. The opening Home and Plan captures use the ordinary task Calendar. In the Light run the controlled Agenda was enabled later for the five-panel test and remains visible behind the fulfilled notice. Dark shows the ordinary Home at handoff. Dialog images preserve their native viewport constraints. [Fixture](fixture.mjs) · [Capture and workflow driver](review.mjs) · [Renderer identity and measurements](results.json)

| Surface | Classic Light | Classic Dark |
| --- | --- | --- |
| Complete compact Home, 1440 × 1400 | [Full Home](home-light.png) | [Full Home](home-dark.png) |
| Compact Home at the top of a 1280 × 850 window | [Laptop viewport](home-laptop-light.png) | [Laptop viewport](home-laptop-dark.png) |
| Expanded Plan with earlier dates, a finished interval, active Plan, scheduled Plans and later dates | [Date browser](expanded-plan-light.png) | [Date browser](expanded-plan-dark.png) |
| Expanded Plan, 700 × 650, enlarged text and Compact density | [Actual viewport](expanded-constrained-light.png) | [Actual viewport](expanded-constrained-dark.png) |
| Same narrow arrangement with the entire panel visible at 700 × 1060 | [Date above the side lists](expanded-narrow-columns-light.png) | [Date above the side lists](expanded-narrow-columns-dark.png) |
| Planner with independently disclosed cards | [Historical and active cards](planner-light.png) | [Historical and active cards](planner-dark.png) |
| Planner note, ordered rows, Add and Finish | [Editable card](planner-details-light.png) | [Editable card](planner-details-dark.png) |
| Planner at 700 × 580 | [Constrained Planner](planner-constrained-light.png) | [Constrained Planner](planner-constrained-dark.png) |
| Add to Plan in a nested folder with selections from all three modes | [Picker and review](add-to-plan-light.png) | [Picker and review](add-to-plan-dark.png) |
| Make an Oath with a task, file, workspace and custom duration | [Make](make-oath-light.png) | [Make](make-oath-dark.png) |
| Review your Oath, including conditions and declaration | [Review](review-oath-light.png) | [Review](review-oath-dark.png) |
| Review scrolled to the declaration at 700 × 580 | [Constrained Review](review-constrained-light.png) | [Constrained Review](review-constrained-dark.png) |
| Early exit with Keep Oath initially focused | [Break confirmation](break-oath-light.png) | [Break confirmation](break-oath-dark.png) |
| Fulfilled bottom bar with a due Plan and both handoff choices | [Fulfilled handoff](fulfilled-handoff-light.png) | [Fulfilled handoff](fulfilled-handoff-dark.png) |

## Plan and Oath construction

The prototype places management commands opposite the Plan title, draws a 3 px accent line beside planned items, uses compact handles, gives Add the full width and sets Finish apart. Its expanded browser gives the center 2.3 shares and both sides one each. Its Review window uses an accent-tinted declaration, scroll emblem and internal divider. The standalone implementation applies the established Classic type and color roles to these relationships. It keeps D4’s editable starting times, same-day assignments and separate historical occurrences. [Prototype Plan rows](../../../../.obsidian/plugins/hub-project-menu/lib/ui/plan-list.js) · [Prototype Home Plan](../../../../.obsidian/plugins/hub-project-menu/lib/ui/plan-home.js) · [Prototype Oath](../../../../.obsidian/plugins/hub-project-menu/lib/ui/oath.js) · [Prototype styles](../../../../.obsidian/plugins/hub-project-menu/styles.css)

| Context | Verified behavior |
| --- | --- |
| Compact Home | An active task retains execution, steps and source context. Notes and workspaces open through the existing navigation and permission owners. The time opens Planner directly at the selected time input. Finish is separate. The active trash prompt preserved the Plan on Cancel and removed it on confirmation. During a bound Oath the time was read-only, trash was absent and Finish was disabled. |
| Expanded Home | The selected date shows all associated records. Earlier and Later group other dates, nearest first. Activating a side record selects its date, brings that occurrence into view and focuses the date heading. The centered Planner follows the browsed date. The header plus opens creation for today. A fresh expansion brings the compact object back into view. |
| Planner | Historical, active and scheduled cards can stay open together. The header time is the rescheduling command wherever permitted. Trash prompts for the specific dated record and revision. The note retained a 120 px manual resize through disclosure and restored the 78 px ordinary minimum. Alt+Down moved a row and kept focus on its grip. Pointer drag restored and persisted the original order. |
| Add to Plan | The list-plus window glyph and semantic chevrons identify the picker and its current folder. Keyboard selection persisted across Tasks, Workspaces, Files, filtering and ancestor navigation. Existing membership stayed disabled. Review selected showed one entry from each mode. Commit added all three to the intended Plan and returned focus to Add. Removing the three items restored the original order. The picker retires old filter results before awaiting a new directory read. |
| Make and Review | Make supplies one selection command per eligible item. The task mark is descriptive. Review showed all three selections in Plan order, the note, one-minute duration and ending time, allowed workspaces and the Project’s attached folder. Its copy identifies the pause on links launched from Itacan and the continued availability of external websites and system notifications. Back preserved the picks. The scroll emblem, divider and italic Baskervville declaration appear in both themes. |
| Early exit and due handoff | Break Oath is the left framed destructive action. Keep Oath is the right principal action and received initial keyboard focus. Keep preserved the saved commitment. At 10:25 the renderer observed the 10:01 fulfillment and displayed the due Plan, its starting time and the consequences of each choice. Continue kept the current Plan. A separate recovery replay took Update and observed the successor’s effective scope. |

The ordinary Planner title resolved to weight 700. The trailing tools ended flush with the header's content edge. Add occupied the full 685 px available width and Finish measured 86.84 px. The first two-line item measured 47.09 px high, with a 28 px removal target. Increasing the item rail from 3 to 5 px and removing the override restored 3 px in both themes. [Card construction](../../../renderer/plan/plan-card.js) · [Plan browser](../../../renderer/plan/plan-browser.js) · [Working-window checks](review.mjs) · [Recorded values](results.json)

## Dashboard calibration

| Measurement in CSS pixels | 1440 × 1400 | 1280 × 850 | 700 × 650 |
| --- | ---: | ---: | ---: |
| Upper / lower panel height | 376 / 460 | 376 / 460 | 376 / 460, stacked |
| Compact Plan list, available / content | 268 / 268 | 268 / 268 | 268 / 268 |
| Ordinary Calendar body height | 309 | 309 | 309 |
| First visible Project card, width × height | 276 × 138 | 241 × 138 | 216 × 138 |
| Project artwork coverage | 56.09% | 55.96% | 33.52% |
| Each Resource square, side | 69.94 | 48 | 48 |
| Equal leading, top and bottom Resource inset | 24.03 | 35 | 35 |
| Progress square, side | 62.61 | 53.72 | 66.44 |

The compact Plan's task, note and workspace fit its list at every measured width. All 30 Progress cells and the summary fit their panel. At laptop height Home scrolls to the lower track below its artwork and upper panels. At 700 px the dashboard stacks and retains its internal panel allocations. The established narrow-card artwork crop accounts for the change in Project coverage. The shell's content width matched its visible width at the constrained size. [Complete Home](home-light.png) · [Laptop viewport](home-laptop-light.png) · [Measurement driver](dashboard.mjs)

- On the ordinary expanded Home, Earlier / selected date / Later measured **303.95 / 699.08 / 303.95 px** with 12 px gaps. Changing only the center share from 2.3 to 1.65 yielded 358.08 / 590.83 / 358.08 px. Removing it restored the original widths. The three 736 px lists contained 1180 / 836 / 1133 px of content. Scrolling the center left the two side offsets intact. Switching to Tasks and back restored all three offsets at 28 / 56 / 84 px. [Expanded Plan](expanded-plan-light.png) · [Measurements](results.json)
- At enlarged text and Compact density, the 700 px window gave the selected date 620 px above two 304 px side regions. All three lists retained working scroll regions. The view and panel had full horizontal containment. [Short viewport](expanded-constrained-light.png) · [Complete narrow panel](expanded-narrow-columns-light.png)
- Project and Resource dashboards resolved the same 376 / 460 px tracks as Home. A temporary 12 px increase in Project card height raised both tracks by 24 px to 400 / 484 px on Home, Project and Resource. Removing it restored the reference. The desk remained 1425 × 1355 with 564 / 5 / 856 px columns through the same change. The reference composition fits the exercised content. The taller treatment remains available for comparison. [Reference](home-light.png) · [Reversible taller trial](height-trial-light.png) · [Manual adjustment paths](../../ui.md#adjust-project-and-resource-cards)

## Motion and launcher

Plan registers one replacement body with the existing Home expansion owner. The live frame translates and clips at unit scale for 220 ms. The outgoing header and body fade over the first 110 ms. The incoming pair fade over the second 110 ms. A natural run first observed settlement at 239 ms over 16 frame samples, including frame scheduling. Seeking the real effects at 0, 55, 110, 165 and 219 ms confirmed their declared timing and opacity. The 55 and 165 ms captures each show the relevant presentation at half opacity. [Outgoing frame](plan-motion-55-light.png) · [Incoming frame](plan-motion-165-light.png) · [Interrupted reversal](plan-reversal-light.png) · [Effect readings](results.json)

The motion driver switched among Calendar, Plan, Tasks, Workspaces and Progress with controlled external-event data. It reversed a collapse, repeated a request during motion, resized mid-transition, changed Reduced live, navigated away mid-flight and returned. It checked the inert outgoing copies, one interactive switching strip during expansion, 90 px of retained outgoing scroll, retained task disclosure, focus return and cleanup. The scope covers the replacing Plan body and its interactions with existing continuous and replacing neighbors. [Motion and geometry driver](dashboard.mjs) · [Existing host](../../../renderer/ui/panel-expansion.js)

The everyday Windows launcher opened the bundled Field Library in a fresh profile from the ordinary checkout. It exposed Plan, Tasks, Workspaces and Progress. Keyboard navigation reached the three-column Plan from annual Progress, restored the compact Plan focus after a reversed collapse, entered Plan again and finished on the compact Tasks control. The HTML, CSS and JavaScript served by this process matched the independently verified build and the lifecycle replay byte for byte by SHA-256. [Launcher receipt](launcher.json) · [Renderer identity](results.json) · [Regression receipt](regressions.json)

## Verification and qualifications

The production build and all 64 domain and foundation tests passed. The release-renderer runs passed creation, cancelled and confirmed replacement, scheduling, editing the displayed start, cancelling and confirming deletion, selection, fulfillment and the two due choices. Forced termination before and after the deadline, an unreadable work file, an observed missing sole source, failed-save retry during Break and restoration of the original pledge all used the existing library commands. The commitment, offline desktop, Calendar/Progress and deterministic Preset-save replays passed. The focused run recorded zero renderer page errors. [Command results and recovery record](regressions.json) · [Focused review](review.mjs) · [Preserved 6.3b evidence](../implementation-6-3b/README.md)

To reproduce from the ordinary Itacan checkout, build with `npm.cmd run build` and run `npm.cmd test`. Use the full local Windows Temp path for TEMP and TMP. Run the focused renderer driver, then the ordinary launcher driver against its output in the same checkout.

```powershell
node docs/phase-6/implementation-6-3c/review.mjs
node docs/phase-5/implementation-5-4/launcher.mjs docs/phase-6/implementation-6-3c
```

The subsequent final presentation record closes the card and Oath treatments, constrained Plan arrangement and dashboard heights. The ordinary task Calendar remains in service. The five-panel proof uses controlled external events. Live Google Calendar, production Agenda cutover, scheduled Oaths and Strict Oath enforcement remain deferred.

Recovery evidence uses controlled instants and real process termination. Physical sleep, travel, OS preference switching, native tooltip timing, spoken Narrator wording and prototype artwork redistribution retain their prior qualifications. A same-path external replacement between observations can be indistinguishable from the original source. Recorded Plan and Oath intervals measure elapsed time. The previously documented navigation-position, scoped-search, navigation-close, intermittent Project-card reordering and Inbox timestamp-clipping issues retain their prior status. [Lifecycle qualifications](../implementation-6-3b/README.md) · [Earlier review](../implementation-6-2/README.md)
