# Monthly Progress and manual reports

The 15 December 2026 amendment replaces the compact rolling grid and the recorded-work requirement for deliberate report creation. Home, Project and Resource use the same [panel](../../renderer/progress/panel.js), [day controls](../../renderer/progress/heatmap.js) and [report projection](../../renderer/progress/report-projection.js).

## Current compact layout

The [centered group measurements and screenshots](grouped/README.md) cover the approved arrangement. The report count follows the final week. The [adaptive sizing investigation](sizing-review/Review.html) remains a historical comparison. The production grid retains six-week sizing.

## Earlier measurements with a separate footer

The hidden Windows Electron run used the built application, an offline temporary library, a 1440 × 1000 CSS px viewport, Classic Light, Standard text and Comfortable density. Each panel measured 445.65625 × 424 CSS px. The plot after the footer measured 415.65625 × 329.203125 CSS px. The selected local day was the 20th of each month in Europe/Stockholm.

| Month | Weeks | Day buttons | Size of every square in CSS px | Center offset in CSS px |
| --- | ---: | ---: | --- | --- |
| [February 2027](4-weeks.png) | 4 | 28 | 44.0625 × 44.0625 | 0 horizontal, 0 vertical |
| [March 2027](5-weeks.png) | 5 | 31 | 44.0625 × 44.0625 | 0 horizontal, 0 vertical |
| [May 2027](6-weeks.png) | 6 | 31 | 44.0625 × 44.0625 | 0 horizontal, 0 vertical |

The test checks every day against its weekday heading, every square against the first, and the complete block against the plot center. Each month measured the same before and after saving 13 reports. Blank positions are inert. Moving from 1 to 2 January and crossing the spring clock change left existing dates in place. The run also covered New Year, leap day and the transition to March.

[Constrained Classic Dark with Extra large text](constrained-dark.png) used a 380 px viewport and Compact density. Squares measured 36.421875 px. Classic Light at 1080 px with Large text measured 35.84375 px. Neither plot scrolled.

## Adjustment trials

[Source controls and defaults](../ui.md#adjust-the-progress-heatmap) · [Measured values](measurements.json)

The trials changed properties on the live production panel. Each trial removed its temporary values and verified the complete original geometry and day-state measurements.

- Increasing the square gap to 11 px, weekday clearance to 14 px and summary clearance to 20 px reduced the side to 39.234375 px. Panel height remained 424 px.
- Using section type for headings and body type for the summary changed the side to 43.125 px.
- A 31 px cap gave 31 × 31 px squares. The trial also moved the block to the start, set 9 px corners and a 4 px today stroke, and reduced the future mix to 25%.

## Reporting checks

[Choose a workspace](workspace.png) · [Manual report with empty evidence](manual-report.png)

On a date without activity, Home offers one native selector. Switching workspaces replaces its card and protects changed drafts. The test cancelled a draft, saved a manual report after a temporary work-file failure, edited it to an unrated reflection, and verified that the activity log stayed unchanged. Recorded work on a different day retained its true task evidence. Zero ratings, reflection-only reports and archived occurrences opened the daily viewer. Home Edit exposed additional eligible cards. Project and Resource stayed scoped.

The annual check exercised directional keys, a manual save, a competing revision, retry, clearing the saved report, immediate list updates, year navigation and the retained day on re-expansion. The header accepted 29 February 896. The date field and main process rejected future reports. Active and fulfilled-but-continuing Oaths restricted selection and writing. Visit-only Finish Plan and exit offers retained their behavior.

## Reproduce

From the standalone directory, run `npm run build` then `node test/progress.desktop.mjs`. Pass `--evidence` to write current captures and measurements under `grouped/`. Use `--layout` or `--reports` for one portion. The [driver](../../test/progress.desktop.mjs) uses the existing hidden launch helper and a disposable clock, profile and library. [Projection tests](../../test/progress-view.test.mjs) and [writer tests](../../test/work.test.mjs) cover counts, record identity, dates, validation, evidence and persistence. The [design laboratory](../../test/design-lab.desktop.mjs) checks the shared heat scale and accessible keyboard controls.
