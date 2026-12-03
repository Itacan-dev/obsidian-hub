# Phase 4F · Button system investigation

Product subsequently approved the eight decisions, with Decision 5 revised to equal-width modal footer peers. The findings and recommendations below describe the investigation build at `f16b40f`. [Implemented conventions and visual review](implementation-review/README.md)

**3 December 2026 · Product review requested.** Retain the native button factory. The strongest case for shared work is to separate appearance from icon-only geometry, give destructive entry and confirmation distinct meanings, and make momentary feedback independently adjustable. The containing feature already has the information needed to allocate width and choose its principal action. [Classic specification](classic-buttons.md) · [Eight product decisions](decisions-and-migration.md)

Phase 4E has final visual approval. ICON-01 through ICON-06 and all nine associated decisions are closed. The Phase 4F proposals are open. [Phase 4E closeout and thirteen reviewed images](../phase-4e/implementation-review/README.md#final-product-disposition)

![Five native-scale comparisons of Hub and standalone controls in dark appearance](native-scale.png)

The Hub task editor gives Delete task warning text on an ordinary surface and Save an accent fill. Standalone gives Delete task and Cancel the same paint. At the final confirmation, Hub’s white Remove label measured 3.453:1 on red. Standalone’s dark-theme Delete measured 9.741:1 using the approved danger pair. In Quick Add, the two products already agree on three equal-width destination tiles and a full-width file action. These findings support separate decisions for paint, composition and width. [Measurements](paired-measurements.csv) · [Contrast evidence](verification.json)

## Investigation package

| Requested deliverable | Where to review it |
| --- | --- |
| 1. Prototype inventory | [Hub consumers, host controls and source-only families](prototype-inventory.csv) |
| 2. Standalone inventory | [Standalone consumers in Classic Dark and Light](standalone-inventory.csv) |
| 3. Representative paired production measurements | [23 operation pairs, with evidence class and state on each side](paired-measurements.csv) · [Native-scale comparison](native-scale.png) |
| 4. Construction and style ownership | [59 families and source owners](ownership.csv) · [981 source call-site and style candidates](source-sites.csv) |
| 5. Duplication and inconsistency | [Construction and ownership findings](findings.md#construction-and-ownership) |
| 6. Semantic appearance taxonomy | [Three prominence levels and destructive purpose](classic-buttons.md#appearance-at-rest-and-during-interaction) |
| 7. Candidate Classic specification | [State treatments and numerical role values](classic-buttons.md#resolved-paint) |
| 8. Action hierarchy | [Working-surface comparison and recommendation](findings.md#prominence-by-working-surface) |
| 9. Size and content composition | [Actual targets, glyph roles and text growth](findings.md#dimensions-content-and-group-allocation) |
| 10. Group width and alignment | [Measured peer widths and historical Hub convention](findings.md#dimensions-content-and-group-allocation) · [Width decision](decisions-and-migration.md) |
| 11. Interaction states | [Pointer, keyboard, selection and pending findings](findings.md#interaction-accessibility-and-preferences) |
| 12. Accessibility and preference behavior | [Representative checks](verification.json) · [Effective foreground and focus ratios](contrast.csv) |
| 13. Proposed BUTTON conventions | [BUTTON-01 through BUTTON-08, owners and acceptance checks](classic-buttons.md#proposed-button-conventions) |
| 14. Authoritative manual adjustment paths | [Component, foundation and group edit points](classic-buttons.md#manual-adjustment-paths) |
| 15. Laboratory specimens and reversible checks | [Production-backed specimen and four isolated trials](decisions-and-migration.md#developer-laboratory-proposal) |
| 16. Bounded migration and verification | [Order, superseded declarations and acceptance](decisions-and-migration.md#bounded-migration-and-acceptance) |
| 17. Product approvals | [Eight open decisions and recommended dispositions](decisions-and-migration.md) |
| 18. Deferred decisions and limitations | [Later owners](decisions-and-migration.md#deferred-ownership) · [Coverage and limitations](#coverage-and-limitations) |

## Reading the evidence

- The inventories contain 147 Hub rows and 262 standalone rows. A row is a representative consumer, theme, source-only observation or absence. Search by semantic family, operation, feature, construction owner or style owner. Shared factory and theme ownership is described in the findings. The source index includes literal and dynamic construction and CSS candidates. The reviewed family map relates actual operations across the products.
- The paired table joins by reviewed operation. Seventeen pairs have mounted production evidence on both sides. Six use a production Hub window mounted in the separate host-window fixture. Task and confirmation captures in the comparison sheet use that window fixture. The Hub Quick Add image also comes from the window fixture. The paired CSV uses its production-route measurement. A comparable role can carry different data or label, such as final Remove/Delete.
- Rectangles are CSS pixels. A mounted target can lie outside its current scroll viewport. The raw records retain coordinates, ancestry, group bounds, SVGs, text ranges, computed paint, state, and effective settings. The narrow footer check separately hit-tested the center of the focused Save button. Accessibility-tree role/name matches are distinguished from DOM hints. Native title and Hub’s tooltip-position binding have separate fields.
- Full captures are available for [Hub Home](hub-home.png), [Project](hub-project.png), [Planner](hub-planner.png), [Task](hub-task.png), [Quick Add](hub-quick-add.png), and [confirmation](hub-confirm.png). Standalone includes [Dark Home](dark-home.png), [Project](dark-project.png), [Task](dark-task.png), [Quick Add](dark-quick-add.png), [confirmation](dark-confirm.png), [Light Home](light-home.png), [Project](light-project.png), [Task](light-task.png), [Quick Add](light-quick-add.png), and [confirmation](light-confirm.png).

## Coverage and limitations

Both implementations came from repository revision `462b3921b891283d9bbc0e64226b3ae448887e62`. Collection used the disposable Canopy survey library, temporary Obsidian vaults and fresh profiles on Windows, with standalone Electron 45.4.1 and Obsidian 1.15.1. The primary comparisons used 1440 × 900, 100% zoom and DPR 1 in dark appearance. Hub’s normal font root was 16 px. Standalone Standard was 15 px. Keep these effective defaults when interpreting widths. The dashboard and working-window fixtures seed different data. [Hub production](prototype.json) · [Hub windows](prototype-windows.json) · [Classic Dark](standalone-dark.json) · [Classic Light](standalone-light.json)

The final Hub production capture reached Home, a calendar week away from today, Project, Resource, the file menu, desk, Planner, Quick Add, Oath and Log progress. An earlier dashboard run did not open three of those windows. The separate window fixture consistently mounted all eight requested windows used by that fixture. The final desk exposed breadcrumbs and disclosure. The Hub rail’s New folder is indexed from source. Hub emitted focus-queue and service-disposal diagnostics during the synthetic runs. Each final launcher exited successfully. These diagnostics and earlier functional regression records retain their original scope.

Each Classic theme supplied 48 observations, including twelve preference combinations and real activation, focus, selection, enabled/disabled capture, editing and narrow-window cases. Preference sampling applied production preference attributes on the mounted renderer. The matrix tests rendering, and the Preset test separately verifies its persistence flow. Hub preference coverage here is the matched dark reference. The candidate warning foreground, allocation policy and lab trials require subsequent product approval and implementation. The investigation did not exercise every host widget, physical display scale or assistive technology.

## Reproduce the evidence

Use an isolated checkout of the pinned baseline with its existing lockfile dependencies. The standalone build and capture run from `Itacan/`. The Hub launcher also requires the installed Obsidian archive, the native test dependencies under the plugin’s `lib/atlas/tests/native/`, and Dataview’s installed `main.js`, `manifest.json` and `styles.css` beside the plugin. This worktree reused the installed standalone dependencies and Dataview package files and restored the existing native test lockfile. The Python image step uses the existing Pillow installation.

```powershell
npm.cmd run build
python docs/phase-4f/collect.py standalone
python docs/phase-4f/collect.py native
python docs/phase-4f/collect.py windows
python docs/phase-4f/index.py
python docs/phase-4f/verify.py
node --test --test-reporter=tap --test-reporter-destination=docs/phase-4f/preset-save.tap test/preset-save.desktop.mjs
```

The collection adapter reuses the Phase 4E launchers and Phase 1 seed. The three modes write phase-local evidence. The index validates owner paths and resolves the curated family and pair definitions against the captures. The verification script checks the matrix, target floors, icon sizes, state combinations, focus geometry and relevant contrast, then crops native source pixels. The standalone build passed. The existing Preset-save test reported one pass, zero failures, including retry and restart. [Collection adapter](collect.py) · [Browser observer](observe.js) · [Standalone interactions](standalone-probe.mjs.txt) · [Reviewed families](families.tsv) · [Index generator](index.py) · [Evidence checks](verify.py) · [Preset-save TAP report](preset-save.tap)
