# Compact Progress · Centered monthly group

The hidden Electron check used the built application, a disposable library and the 20th of each month. Home used Classic Light, Standard text and Comfortable density. All measurements are CSS pixels. The two screenshot columns link to the same months at the two reference panel sizes.

| Month | 445.66 × 424 panel | 558.67 × 424 panel | Square | Space above / below group |
| --- | --- | --- | --- | --- |
| February 2027 | [4 weeks](1440-4-weeks.png) | [4 weeks](1920-4-weeks.png) | 44.0625 × 44.0625 | 52.078125 / 52.078125 |
| December 2026 | [5 weeks](1440-5-weeks.png) | [5 weeks](1920-5-weeks.png) | 44.0625 × 44.0625 | 26.046875 / 26.046875 |
| May 2027 | [6 weeks](1440-6-weeks.png) | [6 weeks](1920-6-weeks.png) | 44.0625 × 44.0625 | 0.015625 / 0.015625 |

![Four weeks](1920-4-weeks.png)
![Five weeks](1920-5-weeks.png)
![Six weeks](1920-6-weeks.png)

The body beneath the header measured 358 px high. The day grid was 356.4375 px wide at both widths. Left and right panel margins stayed at 44.609375 px each on the ordinary dashboard. The wide dashboard measured 101.109375 and 101.125 px, a difference of one 64th of a CSS pixel from layout rounding.

Both square gaps and the weekday clearance measured 8 px. The report count line started 12 px below the last row in every month. All weekday centers tracked their columns. The test compared all Home panel positions relative to the dashboard so scrolling for a screenshot could not affect the result. No panel moved or overflowed.

## Other checks

- Project and Resource matched the four-week Home geometry at the ordinary width. Large text at a 1080 px viewport gave 35.84375 px squares. [Extra large text at 380 px](constrained-dark.png) gave 36.421875 px squares. The annual view retained horizontal scrolling at this width and collapsed back to the month.
- Setting the square gap to 11 px, weekday clearance to 14 px and report clearance to 20 px produced those exact distances and 39.21875 px squares. Changing the two fonts independently to section and body roles produced 43.125 px squares. A 31 px cap and start alignment placed the whole group at the start. Each trial restored the default geometry and day styling.

Run `npm run build` followed by `node test/progress.desktop.mjs --layout --evidence` in standalone Itacan to refresh these files. [Measurements](measurements.json) · [Adjustment guide](../../ui.md#adjust-the-progress-heatmap) · [Layout test](../../../test/progress.desktop.mjs) · [Earlier layout and reporting evidence](../README.md)
