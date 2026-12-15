# Expanded Progress heatmap

Home, Project and Resource use the same annual heatmap. The default `--annual-square-max: none` lets the available panel width determine the square size. Setting it to a length caps the cells and leaves the labeled grid centered. The existing 9 px minimum, 1 px gap and safe centering remain in place. The report list begins 16 px below the plot box and receives the rest of the panel’s height. [Manual adjustment paths](../ui.md#adjust-calendar-and-progress)

## Production measurements

Measured with the existing manual presentation adjustments in the ordinary checkout. Each row below was measured on all three dashboards with the same result. Dimensions are CSS pixels. The list displacement is relative to the pre-refinement renderer at the same viewport and preferences. List height is the height of its own scroll region within the panel.

| Viewport | Theme / text | Available width | Square | Plot height | List moved down | List height | Horizontal scroll range |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1440 × 940 | Classic Light / Standard | 1331 | 23.55 | 194.83 | 28.83 | 569.67 | 0 |
| 2100 × 1080 | Classic Light / Standard | 1670 | 29.94 | 239.56 | 73.56 | 524.94 | 0 |
| 480 × 720 | Classic Light / Standard | 403 | 9 | 108 | 4 | 732.31 | 157 |
| 1440 × 940 | Classic Dark / Extra large | 1331 | 23.44 | 197.27 | 28.06 | 561.25 | 0 |
| 2100 × 1080 | Classic Dark / Extra large | 1670 | 29.83 | 242 | 72.80 | 516.52 | 0 |
| 480 × 720 | Classic Dark / Extra large | 403 | 9 | 111.20 | 4 | 718.28 | 163 |

The 2026 grid had 53 columns and seven rows. Every day cell measured square. The month tracks aligned with the day tracks, and both gap dimensions measured 1 px. At desktop widths the largest residual margin on either side of the complete grid was 0.35 px. At the constrained width the weekday lane started at the scroll origin and the final week was reachable at maximum scroll.

In a reversible wide Home trial, a 20 px cap yielded left and right margins of 263.67 and 263.69 px. Removing it increased the report-list offset from 186 to 255.56 px. The 69.56 px change equals the growth of seven rows, with the label geometry, gaps and 16 px list clearance held constant.

## Screenshots

Production Electron panel captures use disposable Project and Resource reports. Scrollable regions are shown at their starting positions.

| Dashboard and viewport | Classic Light / Standard | Classic Dark / Extra large |
| --- | --- | --- |
| Home, ordinary | [Home](home-light-ordinary.png) | [Home](home-dark-ordinary.png) |
| Project, wide | [Forest survey](project-light-wide.png) | [Forest survey](project-dark-wide.png) |
| Resource, constrained | [Research](resource-light-constrained.png) | [Research](resource-dark-constrained.png) |

## Verification

These measurements describe the annual refinement at the time of review. For the current compact comparison and the new empty-day action on both grids, see [monthly Progress](../monthly-progress/README.md).

The production build passed. Across 18 combinations, compact Progress matched the pre-change renderer in square dimensions, row tracks, cell count, gap and report summary. Each layout expanded and collapsed through its production control. The annual list retained its vertical position and the heatmap retained its horizontal position on re-expansion. The constrained heatmap could scroll to the final column independently of the list.

In each refined layout, the right arrow moved from 9 to 16 January, Enter opened the recorded day, Escape closed it, and the year controls navigated back and forward. Project and Resource lists contained only their scoped reports. The focused run recorded no uncaught renderer errors. [Baseline measurements](before.json) · [Refined measurements](after.json) · [Renderer check](review.mjs)
