# Dashboard panels

[SCROLL-01](../ui-conventions.md) covers the native scroll owners below. The [investigation inventory](investigation/Dashboards.md) records the existing layout and interaction contracts. The [shared stylesheet](../../renderer/ui/scrollbar.css) owns the parameters and paint. The [shared controller](../../renderer/ui/scrollbar.js) owns automatic visibility, preference changes, measurement and fallback. Feature code identifies the real scroller and supplies its available inset.

## Placement

The CSS variable `--scrollbar-extra` is the measured difference between the styled and system gutters. A stable list extends to the edge of its containing panel. Its new end padding equals the previous inset minus that difference. An auto list only needs this adjustment during actual overflow. At 100% in the test build a 14 px inset and 15 px gutter give 13 px clearance and a 16 px lane. Fractional scale compensation uses the measured difference.

| Surface | Implementation and retained layout |
| --- | --- |
| [Agenda](../../renderer/home/event-agenda.js) | The same vertical list serves compact and expanded Calendar. The effective cost includes the borrowed margin and padding, rounded for the existing integer width comparison. This preserves the 720 px reading measure and the 22 body em minimum beside the month. |
| [Month](../../renderer/home/month-navigator.js) | The [fixed and stacked widths](../../renderer/home/month-navigator.css) include borrowed space only when the month needs a vertical lane. Its outer flex width, sticky commands, independent browsing and date reveal stay local. The month and Agenda have separate ownership. |
| [Compact Plan](../../renderer/plan/compact-panel.js) | One existing resize observer now covers each state. Only the overflowing active state reserves both gutters. [Both clipping parents](../../renderer/plan/plan.css) admit the expanded list while keeping the footer and nonoverflowing content at the original inset. |
| [Expanded Plan](../../renderer/plan/plan-browser.js) | Earlier, selected date and Later own separate vertical auto lists with contained overscroll. Each can borrow its 8 px column inset. The full summary card counts as a target. |
| [Plan picker](../../renderer/plan/picker.js), [daily collection](../../renderer/plan/plan.js) and [Statistics](../../renderer/progress/statistics.js) | The stable lists and conditional selected-items review borrow only enough from the surrounding dialog to leave the shared clearance before the lane. The [dialog body](../../renderer/ui/shared.css) keeps room for the nested owner. Dated Planner, Task and Event editors, report dialogs and Full location use the [shared dialog](../../renderer/ui/dialog.js). |
| [Tasks](../../renderer/tasks/tasks.js) | Compact and expanded dashboard lists in Home, Project and Resource use the existing stable gutter. The expanded 880 px reading limit still centers the rows. [Document Desk](desk.md) supplies its own rail spacing. |
| [Progress reports](../../renderer/progress/panel.js) and [annual plot](../../renderer/progress/heatmap.js) | The report list uses the panel inset. The annual plot alone can have a bottom lane. [Plot CSS](../../renderer/progress/heatmap.css) compensates its measured extra height with a negative end margin during horizontal overflow. The last row keeps its 4 px padding, the configured grid gap stays 16 px, and the report list stays put. At 100% the extra 1 px of transparent lane leaves 15 px between the lane and list. The rolling grid has no lane. |

## Retained exceptions

| Surface | Retained behavior and reconsideration condition |
| --- | --- |
| [Workspaces](../workspaces-refinement/investigation/Decisions.md) | Compact Projects and both Resource strips keep hidden horizontal bars, edge shading and the existing [pan and wheel handling](../../renderer/home/collection-scroll.js). Expanded Projects keep a stable thin native gutter. Exceptional panel and Resource overflow remain thin. Retain the approved column, focus, reorder and scroll transfer behavior until those decisions change. |
| Status choices, switchers and [Plan navigation strips](../../renderer/plan/plan.css) | Keep the existing hidden choice bars with local keyboard reveal, and native overflow on the narrow path and command strips. Revisit when their layouts allow the lane and target clearance without taking space from commands. |
| [Task location preview](../../renderer/tasks/location-detail.js) | This transient preview retains native overflow. Reconsider after pointer dismissal allows dragging and there is room for the lane. Full location remains the accessible inspection route. The clipped description preview has no scroll interaction. |
| [Roadmap](../phase-7/closure.md) | The dormant Project Plan module is outside mounted routes. Reassess its owners if it returns. |

## Integrated renderer checks

Run `node test/scrollbar-panels.desktop.mjs` after the development build. An optional scale argument accepts `1`, `1.25`, `1.5` or `2`. The [test](../../test/scrollbar-panels.desktop.mjs) opens a hidden Electron window with a disposable profile, synthetic library, fixed date and reduced motion. It exercises the real renderer through controlled policy messages. [Platform qualification](platform.md) covers the separate preference source.

At 100% the following samples compare the native and enhanced states in the same live controls. Ranges are scrollable distances in CSS pixels. Gaps are measured from the nearest sampled target or metadata rectangle to the lane, including the full Plan summary and Statistics card bounds.

| Sample | Range | Gap |
| --- | ---: | ---: |
| Expanded Agenda | 2437 | 13 |
| Stacked month and Agenda at 400 × 800 with 420 px Calendar height | 107 / 2990 | 13 / 13 |
| Event and Task editors at 664 × 415 | 281 / 57 | 15 / 27 |
| Selected date and Later | 585 / 413 | 20 / 7 |
| Stacked selected date at 664 × 540 | 869 | 20 |
| Planner, picker and selected-items review | 856 / 2478 / 199 | 28 / 4 / 4 |
| Statistics | 434 | 4 |
| Home, Project and Resource compact Tasks | 2251 / 1005 / 970 | 13 |
| Same expanded Tasks at 1440 × 980 | 1815 / 569 / 534 | 231 |
| Same expanded Progress reports | 1916 / 691 / 691 | 13 |
| All three annual plots at 496 × 780 | 141 horizontal | 4 |

The 24 comparisons passed at 100%, 125%, 150% and 200% in the Windows development build. All lanes measured 16 CSS px. Scroll ranges matched on both axes with zero horizontal travel in the vertical samples. Sampled content, control, metadata and host bounds matched exactly at integer scales. Fractional scale differences stayed below 0.026 CSS px with a test tolerance of 0.05 CSS px. The 4 px gap assertion allows 0.001 CSS px of rectangle rounding.

Native and enhanced states produced the same layout on either side of each boundary.

| Layout | Widths in CSS px | Result |
| --- | --- | --- |
| Dashboard viewport | 752 / 753 and 1068 / 1069 | One to two and two to three columns |
| Calendar content | 647 / 648 | Stacked to side by side |
| Expanded Plan content | 615 / 616 | Two to three columns |
| Statistics viewport | 786 / 787 at integer scales, 785 / 786 at fractional scales | One to two columns at the same 720 px content query. Dialog border rounding accounts for the viewport difference. |

In automatic mode the test checks a quiet start and exactly one visible owner after each pointer move between month and Agenda, selected and Later columns, picker and review, and annual plot and reports on all three dashboards. It verifies last-day focus reveal, retained Plan containment, separate compact and expanded Plan offsets, compact Task restoration and both annual plot and report-list offsets after reopening. Workspaces assertions cover hidden strip bars and the stable thin expanded grid. Its [existing interaction evidence](../workspaces-refinement/implementation/README.md) remains applicable. This panel run does not exercise physical touch, momentum or mixed-monitor transitions.
