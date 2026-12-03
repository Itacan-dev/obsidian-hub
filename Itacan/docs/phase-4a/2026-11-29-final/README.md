# Phase 4A closing decision · 29 November 2026

All refined Classic colours and treatments are approved with the prototype’s shared heatmap stops of **10%, 30%, 60% and 100%**. The only production edits were the three intermediate weights in [themes.css](../../../renderer/ui/themes.css). Full activity still uses the theme colour directly. Forest Light and Forest Dark remain laboratory-only. SEL-01 remains scheduled for Phase 4H. [Prior visual review, screenshots and failure records](../2026-11-29-refinement/README.md) · [Updated conventions](../../ui-conventions.md#approved-colour-conventions)

## Final heatmaps

[Classic Light screenshot](light-heatmap.png) · [Classic Dark screenshot](dark-heatmap.png)

Each cell below gives the effective sRGB fill and its contrast ratio against the panel. Levels 1–4 increase strictly in all four themes. Zero is an independently painted neutral. In Classic Dark and Forest Light its luminance contrast slightly exceeds level 1. Hue distinguishes the first active level from zero, so the boundary can be subtle in grayscale or with reduced colour discrimination.

| Theme | Zero | 10% | 30% | 60% | 100% |
|---|---|---|---|---|---|
| Classic Light | #E8E8E8 · 1.134 | #DDE9E2 · 1.155 | #ACCFB9 · 1.570 | #62A77C · 2.648 | #00732A · 5.575 |
| Classic Dark | #343434 · 1.184 | #25382C · 1.180 | #205834 · 1.760 | #18893F · 3.292 | #0DC94F · 6.659 |
| Forest Light | #E2E7DE · 1.245 | #EAEEE9 · 1.162 | #C1CDC6 · 1.624 | #839D91 · 2.891 | #315C4B · 7.531 |
| Forest Dark | #313D36 · 1.238 | #33403A · 1.294 | #53645A · 2.232 | #829A8A · 4.639 | #C2E2CA · 10.046 |

## Verification and accessibility

The build and both foundation checks passed. The offline production-backed lab passed 120 appearance combinations, checked distinct active intensities and accent independence, and verified that temporary changes to the base colour, a single weight and the neutral zero affected exactly the intended cells. All edits were restored. COL-10 retains its original thresholds for text, controls, focus and unrelated graphics. The heatmap fill ratios are descriptive. [Lab log](lab.txt) · [Measured ratios](contrast.json) · [Adjustment results](heat-adjustments.json)

Across all four themes, the lab exercised all five levels, checked the day’s accessible name for its date and workspace rating or empty state, verified the keyboard focus outline and opened the day with Enter. Right Arrow moved one week. In both production Classic themes an offline seeded day opened by keyboard displayed the correct workspace, exact 3/4 rating and saved reflection. Escape returned focus to that date. Empty days without reports open the progress editor. [Production inspection](inspection.txt) · [Year grid](../../../renderer/progress/heatmap.js) · [Daily report](../../../renderer/progress/report.js)

The labels and report expose individual recorded ratings without colour. On multi-workspace days the label lists the underlying workspace scores but does not announce the derived aggregate intensity. A user can inspect a day by keyboard, while comparing patterns across many days still depends largely on vision. Verification covered accessible names, focus and keyboard inspection; it did not include a screen-reader user session or a general accessibility audit.

This small adjustment used targeted checks. The broader desktop failures and previous retries remain recorded in the preceding review.
