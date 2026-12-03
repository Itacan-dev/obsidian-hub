# Phase 4E · Iconography investigation

**Historical investigation, 2 December 2026.** Product approved the implemented treatment on 3 December and closed ICON-01 through ICON-06 and all nine decisions. Consult the [final dispositions and evidence](implementation-review/README.md#final-product-disposition) for the approved result.

**Original recommendation.** Keep the standalone SVG factory and its local drawings. The strongest case for shared ownership is the relationship between the drawing, its assigned size and its containing control. Hub supplies a useful reference for line weight, disclosure and object identity. It also draws icons for many actions that standalone already communicates with text. Changing those actions’ presentation requires a separate product decision.

**Phase 4D is closed.** Product reviewed the twelve production captures, the measured geometry and the reversible edits, and approved BORDER-01 through BORDER-07. The values, owners and scoped exceptions are recorded in the [registry](../ui-conventions.md#approved-boundary-geometry) and [implementation review](../phase-4d/implementation-review/README.md).

## Decisions for review

1. Keep the 24-unit local path catalogue. Give ambiguous uses, particularly append-to-note, rail visibility and sort, explicit semantic identities. The file tree already has a working note/file distinction.
2. Trial **16 px command, 14 px compact command, 17 px file/object and 14 px disclosure**. Evaluate **2 drawing units** as the candidate ordinary stroke. Each number is a proposal. A separate control retains its pointer and keyboard target.
3. Review the lighter existing stroke and the proposed stroke on real controls, particularly the 14 px close and chevron. Correct tab-close centering through its layout owner. Keep its 24 px target.
4. Choose the specific replacements and their order from the [semantic decisions](proposals.md#actions-and-objects). No ICON convention has product approval.

![Unscaled crops of dark Hub and standalone controls](native-scale-comparison.png)

Each strip is cropped directly from a 1440 × 900 capture. The task-property crop shows the leading part of each row. The standalone sort command has its hover paint. These selections show the actual fill, internal whitespace and line weight at 1×. [Full source images and conditions](#evidence)

## What the measurements establish

| Corresponding use | Hub glyph / target | Standalone glyph / target | Consequence |
| --- | --- | --- | --- |
| Add task | 16 / 28 × 26 | 17 / 102.89 × 36 | The standalone command includes a label and an 8 px gap. |
| File sort | 16 / 28 × 26 | 17 / 41 × 36 | Hub uses opposing arrows. Standalone uses three decreasing lines. |
| Task importance | 16 / 488 × 32 | 17 / 526 × 36 | Effective flag strokes are 1.33 and 1.17 CSS px. Both flag viewports are vertically centered. |
| Dialog close | 16 / 24 × 24 | 17 / 28 × 28 | The same standalone cross also renders at 14 in a tab. |
| Rail toggle | 14 × 16 / 24 × 24 | 17 / 26 × 26 | Hub depicts the panel. Standalone rotates its control when the rail closes. |
| Tab close | 16 / host wrapper | 14 / 24 × 24 | Standalone’s center is 2.09 px high. The Hub probe did not identify a separate tab-close hit target. |
| Complete task | native 16 / input 16 × 16 | native 13 / label 24 × 24 | Native checkmark ink is platform-owned. |

All figures are CSS pixels. Other paired uses, text ranges and stroke-excluded path bounds are in [paired measurements](paired-measurements.csv). The [findings](findings.md) trace source ownership, state, alignment, coverage and limitations. The [proposal](proposals.md) specifies six candidate conventions, the edit paths, lab specimens, acceptance checks and migration order.

## Evidence

| Index | How to use it |
| --- | --- |
| [Standalone inventory](standalone-inventory.csv) | Search by action, path key, component, view, theme or state. Includes the 16 declared paths, Unicode controls and native widgets. |
| [Prototype inventory](prototype-inventory.csv) | Search by Hub/Lucide identifier, visible feature, menu action, parent CSS class or host widget. Source-only rows have empty rendered measurements. |
| [Source call sites](source-sites.csv) and [style owners](style-owners.csv) | Locate exact source paths, line numbers, code context, selectors and declarations. Host paths are relative to the vault root. Standalone paths are relative to Itacan. |
| [Host definition attributes](host-definitions.json) | Attributes returned by the installed host registry for relevant canonical identifiers. Fallbacks and custom drawings have separate source owners. |
| [Hub views](prototype.json) and [isolated Hub windows](prototype-windows.json) | Rectangles, SVG and text geometry, target, state, paint, widget context, Home and window accessibility-tree observations. |
| [Classic Light](standalone-light.json) and [Classic Dark](standalone-dark.json) | 39 samples each. Includes empty and populated Home, working windows, scoped workspaces, desk, menu, six density/text combinations, Blue override, focus and narrow conditions. |
| Hub production view captures | [Home](hub-home.png) · [Project](hub-project.png) · [Task editing in the window fixture](hub-task.png) |
| Standalone production view captures | Classic Dark [Home](dark-home.png) · [Project](dark-project.png) · [Task editing](dark-task.png). Classic Light [Home](light-home.png) · [Project](light-project.png) · [Task editing](light-task.png). |

**Reading a row.** The SVG viewport is the element’s CSS box. Path bounds enclose the transformed geometry before stroke expansion. The effective stroke column multiplies the first drawn element’s computed user-space stroke by its screen-transform scale, accounting for nested registration transforms. A compound or filled drawing may require inspection of its remaining shapes. Text rectangles come from DOM ranges and include font metrics. They are distinct from rasterized glyph ink and from the CSS line-height. A target records the nearest identified interactive owner. Empty fields denote unavailable or inapplicable observations. Native checkbox label size and input size are recorded separately. HTML title is the native tooltip attribute. For shared Hub icon actions, setHubTooltip removes the native title and stores the label in aria-label with data-tooltip-position. The inventory flags this source-backed treatment. A DOM name hint is distinct from a confirmed platform accessibility-tree entry.

**Conditions.** Production Electron 45.4.1, standalone 0.4.0-internal.1, and Obsidian 1.15.1 with Hub Project Menu 1.1.0. Comparisons use 100% zoom, DPR 1 and a 1440 × 900 content viewport. The matched captures use dark appearance and the applications’ normal density and text settings. Standalone Standard has a 15 px root, Hub’s fixture base is 16 px. Narrow standalone uses 752 × 800, Compact and Extra large. Both libraries are synthetic. Home/Project/Resource/Desk and file menu are mounted in the actual apps. The Hub working-window fixture mounts production windows inside the real host with a separate synthetic context. Its Planner, Task and Quick Add data differ from the main dashboard fixture. Desktop shell chrome, localization and inner content widths differ.

**Reproduction.** From Itacan with the existing Windows dependencies, run the following commands. The launchers build or mount in disposable paths. The original source reports and screenshots stay in their respective phase directories.

```powershell
npm.cmd run build
python docs/phase-4e/collect.py standalone
python docs/phase-4e/collect.py native
python docs/phase-4e/collect.py windows
python docs/phase-4e/inventory.py
python docs/phase-4e/comparison.py
```

The [adapter](collect.py) reuses the Phase 4C/4D launchers and the baseline library seed. The [DOM observer](observe.js) and [standalone route script](standalone-probe.mjs.txt) contain the measurement definitions. [Inventory extraction](inventory.py) separates mounted evidence from literal candidates. [Crop extraction](comparison.py) preserves source pixels. The scoped build and all three capture runs completed. The Hub dashboard launcher emitted focus-queue and service-disposal diagnostics and did not open three shell windows in that fixture. All eight named windows mounted in the separate window fixture. This investigation leaves historical functional test results with their original phase.
