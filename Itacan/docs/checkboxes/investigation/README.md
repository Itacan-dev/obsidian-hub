# Evidence and reproduction

**14 December 2026 · Standalone Itacan · Investigation only**

[Open the illustrated review](Review.html) · [Eight decisions](Decisions.md) · [Control inventory](Audit.md) · [Proposed adjustment guide and verification plan](Plan.md)

The prototype’s rounded parent and filled circular step can be reproduced without changing the native action. The strongest correction is the multiline draft step. Preserve the existing 24 px target, centre the 16 px face on the first line and use the theme’s on-accent colour for the tick. Applying these choices to production requires the decisions above.

## Scope of the evidence

- The ordinary Work checkout was on `implementation/workspaces-refinement` at `547a55e366f188731a3b09968d634e2eaeacd15c` with pre-existing tracked and untracked Workspaces changes, including shared CSS, Settings, tests and the three UI guides. The investigation used that working source. It did not switch or clean the occupied branch, stage files, create another checkout or overwrite the shared guides. All review material lives under `Itacan/docs/checkboxes/investigation/`. The [source inventory](sources.json) records the exact authored file hashes and search hits.
- The [Hub observer](observer.cjs.txt) ran against the installed Obsidian archive in separate temporary vaults. [Light host](hub-light/host-native.json) · [Dark host](hub-dark/host-native.json). Both runs passed their host check. Dark logged a TaskCore service exit during renderer disposal after capture. No persistence conclusion depends on that teardown. The older [Hub Task study](../../tasks-refinement/prototype/README.md) supplies the enlarged and Resource examples. The earlier [DD-4 gallery](../../document-desk-refinement/dd-4/Gallery.html) contains matched Markdown examples under Boundary conditions.
- Standalone used Electron 45.4.1 and the current build recipe redirected to temporary output. The seeded library, application profile and test clock were independent of the development profile. The Tasks fixture sets 10 December 2026 at 10:00 local. Hub uses relative dates on the run day. The two apps share task wording and viewport, with different fonts, surrounding layouts and group memberships. [Light run](standalone-light/observations.json) · [Dark run](standalone-dark/observations.json). Both recorded zero page errors.
- Each theme has eight new Hub captures, 23 current standalone captures and 16 standalone trials. The 94 PNGs include all intermediate sizes. Hub coordinates are viewport-relative. Standalone rectangles use the captured component’s origin. Arrays contain x, y, width and height in CSS pixels. Samples include mounted content outside scrollers. Consult the screenshots to establish visibility. The minimum-width tall row extends beyond the visible scroll region.
- Files beginning with `trial-` are reversible visual explorations in the disposable renderer. The [capture script](capture.mjs) temporarily adds decorative markup and [study CSS](trial.css), then removes them. The 1B illustration isolates only the step drawing. The compact trial keeps the existing step text position except in `trial-tight`. The control sampler is a separate example. It does not measure product interaction or show a production preference for arbitrary colours.
- Ratios use linearised sRGB luminance and the lab’s role targets. The row backing is a model of 4% ink over the surface. The data are role-level values, not an assertion that every antialiased pixel passes. The [ten pairs](contrast.json) also include white-only and reduced-opacity counterexamples. These runs do not establish native high-contrast fidelity, screen-reader output, other platforms, full workflow regressions or acceptance of any visual trial.

## Reproduction from Itacan

The offline viewer check passed 36 comparison views, all 94 embedded PNG hashes, 148 authored source hashes, local links, image magnification, Space activation, both theme menus and the custom-colour calculation. Layout checks covered 390, 720, 1024 and 1440 px windows. These checks exercise the review itself. They do not approve a change to Itacan.

Use the repository dependencies and existing native test host on Windows. The commands below regenerate this package’s captures in place. Direct a later investigation to a fresh evidence destination if these records must be retained.

```text
python docs/checkboxes/investigation/hub.py light
python docs/checkboxes/investigation/hub.py dark
node docs/checkboxes/investigation/capture.mjs light
node docs/checkboxes/investigation/capture.mjs dark
node docs/checkboxes/investigation/measure.mjs
node docs/checkboxes/investigation/assemble.mjs
node docs/checkboxes/investigation/verify.mjs
```

[Hub launcher](hub.py) · [Contrast, inventory and geometry checks](measure.mjs) · [Review assembly](assemble.mjs) · [Viewer checks](verify.mjs)

The HTML embeds the screenshots and measurements used by the viewer. Source links and raw evidence open relative to this folder. The original source, prototype content and production documentation remain the authority for currently approved behaviour.
