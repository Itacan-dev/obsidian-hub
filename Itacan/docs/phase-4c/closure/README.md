# Phase 4C closure · 1 December 2026

**SPACE-01 through SPACE-07 are visually approved and closed.** The final evidence uses the production Electron renderer, a disposable Field station library, a 1440 × 1000 viewport, 100% zoom, Classic Light and Extra large text. The baseline driver supplied additional synthetic daily reports to make Progress history scroll on all three dashboards. [Approved dimensions and six-way dashboard comparison](../implementation/README.md) · [Convention registry](../../ui-conventions.md#approved-spacing-and-sizing-conventions)

## Reversible adjustments

The check edited the matching declaration in the mounted production stylesheet, measured the consumers, then restored that declaration in a `finally` block. All 18 before/after snapshots matched exactly. The source values needed no correction. [Before, during and after measurements](adjustments.json) · [Executable checks](../../../test/spacing-closure.mjs)

| Measurement in CSS pixels | Before | During | After |
|---|---:|---:|---:|
| Full dashboard header inset, both sides, inside the border | 14 | 20 | 14 |
| Document rail Tasks header inset during the same edit | 12 | 12 | 12 |
| Repeatable row padding, each block edge, Comfortable | 8 | 13 | 8 |
| Repeatable row padding, each block edge, Compact | 4 | 13 | 4 |
| Home task row height, Comfortable | 139.39 | 149.39 | 139.39 |
| Home task row height, Compact | 131.39 | 149.39 | 131.39 |
| Home history row height, Comfortable | 81.98 | 91.98 | 81.98 |
| Home history row height, Compact | 73.98 | 91.98 | 73.98 |

**Panel inset.** The shared root declaration `--panel-inset` drives dashboard panel padding and the Files header margins above its full-width explorer. The 6 px change reached Calendar, Plan, Tasks, Projects and Progress on Home, plus Files, Tasks and Progress in both workspaces. Measured from the outside of the 1 px border, their header edges moved from 15 to 21 px. The desk rail has a scoped 12 px interior. [Shared owner](../../../renderer/ui/shared.css) · [Rail exception](../../../renderer/workspace/desk.css)

**Row padding.** The root declaration `--list-row-padding: var(--s2)` resolves to 8 px. The Compact declaration maps the same role to `--s1`, or 4 px. Editing each active mapping changed the real Task and Progress rows on all three dashboards, the desk Task row, workspace file rows, the Home Plan entry and Inbox capture rows. The control dimensions, search-field padding, sampled title and task fonts, panel gaps and outer allocations matched before, during and after. Header insets stayed at their approved values during the row edit. Overflowing Task and Progress lists scrolled independently of the outer view. [Manual edit paths](../../ui.md#adjust-spacing-and-sizing)

## Desk and laboratory evidence

The desk task occupied two lines with intact words. The checkbox extended from y = 769.61 to 782.61 within the first line’s y = 763.61–786.61, to its left. The rail was 564 px wide, the divider 5 px and the document pane 856 px. Both edits preserved those allocations. [Full production capture](desk-multiline.png)

The spacing specimen now reports actual edge-to-edge gaps between production buttons, native fields and form groups. It uses the same action, field-list and Settings group styles as the application. The two densities measured **8 / 12 / 16 px** and **6 / 8 / 12 px** respectively. The primitive bars and control-size examples remain in the specimen. [Light Comfortable](light-spacing-Comfortable.png) · [Light Compact](light-spacing-Compact.png) · [Dark Comfortable](dark-spacing-Comfortable.png) · [Dark Compact](dark-spacing-Compact.png)

## Verification and disposition

| Check | Result |
|---|---|
| Production build | Passed with the existing dependencies. |
| Foundation tests | 2/2 passed, covering shared ownership, imports and laboratory isolation. |
| Laboratory desktop suite | All 120 appearance combinations passed. The spacing readout matched all three expected gaps in both densities at all three text sizes across the four laboratory themes. |
| Production closure fixture | 18 source-rule edits and restorations passed. One new production screenshot was captured. |

The separate investigation traced the pre-existing Preset defect to the dialog closing before the saved revision reached the renderer. The corrected modal waits for the save, preserves the name on failure and permits retry. Its deterministic desktop regression and original workflow assertions are preserved. Project-card reordering remains unresolved and non-blocking. The matched trials demonstrated no regression attributable to Phase 4C. The recorded navigation and search failures remain open. [Regression investigation](../regression-investigation/README.md) · [Preset correction and verification](../regression-investigation/correction/README.md) · [Historical run record](../implementation/test-results.txt)

Shared panel construction, other component anatomy and the Phase 4H selection treatment remain deferred. This closure changed the laboratory and development verification only.

### Repeat the focused review

Run from the standalone directory. Choose fresh output locations to retain the original evidence.

```powershell
$reviewDir = Join-Path $env:TEMP ('itacan-4c-closure-' + [guid]::NewGuid())
npm.cmd run build
node --test test/design-foundation.test.mjs
node docs/baselines/0.4.0-internal.1/capture.mjs $reviewDir --spacing-closure
node test/design-lab.desktop.mjs (Join-Path $reviewDir 'lab')
```
