# Note View · Files and Tasks while expanded

**13 December 2026 · Awaiting Product review.** This follow-up clarifies [DD-1 B4A](../decisions.md#b--sidebar-composition) after [publication](../closure/publication.md). Hiding a sibling applies to its panel body and ordinary header. Its icon remains available in the active header. The original decisions and closure evidence are preserved.

## Compiled renderer sequence

The same Fieldwork note stays open in Read with `transect` in the independent filter. These are original Windows Electron screenshots from a disposable Library, Classic Light, Standard text and Comfortable density at 1360 × 900. Open a capture for native size.

| Action | Result |
|---|---|
| 1. Expand Files vertically | [Files icon and label, then the Tasks icon](selector-files.png) |
| 2. Click Tasks | [Files icon, then the Tasks icon and label](selector-tasks.png) |
| 3. Click Files | [Files selected again](selector-files.png). The return capture matches the first byte for byte. Both capture names and hashes are in the [receipt](verification.json). |
| 4. Click Restore both panels | [Ordinary sidebar with both bodies](selector-restored.png) |

![Files expanded with Tasks available](selector-files.png)

![Switched directly to Tasks in the same sidebar](selector-tasks.png)

![Both ordinary panels restored](selector-restored.png)

## Ownership and behavior

Full Workspace registers Files, Tasks and Progress with [panelExpansion](../../../renderer/ui/panel-expansion.js). Its existing selector is now [panelSwitcher](../../../renderer/ui/panel-header.js), shared by the dashboard host and [railPanels](../../../renderer/workspace/rail-panels.js). They use the same commands, current label, `aria-current`, left/right wrapping, Home and End handling, and [switch strip styles](../../../renderer/ui/panel-expansion.css). The sidebar supplies only Files and Tasks, in that order. [The file tree](../../../renderer/workspace/tree.js) exposes its panel header separately from the workspace name.

The local vertical button keeps focus on initial expansion. A direct switch moves the same selector to the destination header and focuses its active button. Enter or Space activates the focused command. Escape on the selector restores both panels and returns focus to the local expansion button. Each panel keeps its existing plus and ordinary list. The filter keeps its DD-1 trusted-change behavior. No dashboard animation, document-area expansion, workspace navigation or persisted expansion flag is involved.

## Fit and verification

An initial capture at 170 px showed horizontal clipping. With Extra large text the Tasks switcher needed 145 px in a 116 px track. Below 12 em of panel-region width, [the rail](../../../renderer/workspace/desk.css) now uses the header insets for the two targets and reduces spacing. The label, 36 px minimum targets, plus and restore fit in the tested short window with the stack scrollbar. [Manual adjustment paths](../../ui.md#adjust-the-document-desk-sidebar)

![170 px sidebar at 900 × 510 with Classic Dark, Extra large text and Compact density](compact.png)

The [compiled sidebar fixture](../../../test/desk-sidebar.desktop.mjs) checked the continuous expanded state during both switches, reuse of the selector, keyboard traversal, both plus operations, preserved selection, disclosure, filter, document bounds, layout and independent scroll positions. Reverse Tab from the plus now visits Tasks and Files before the filter. The ordinary geometry matched DD-1 at four widths for all twelve tested combinations. The selector fit checks compare client and scroll widths. Existing tests also covered restricted and replaced Libraries, tab and editor continuity, hide/show, Preset and restart. Full Workspace retained its three destinations and Home retained its five.

The [verification record](verification.json) contains commands, observations, original image sizes and SHA-256 values, and build fingerprints. Run the listed commands from Itacan with fresh evidence folders. The 149 domain tests passed. Renderer observations are separate. An independent build matched all 82 outputs, including the lazy Desk bundle. This is focused Windows verification. The [existing qualifications](../closure/README.md#qualifications-and-publication-boundary) continue to apply.

Published baseline `c19a50c0272a647d98d3ca0eb4d96a907bbcd28b` · Renderer implementation `9f2a1a04ad572935b3e8373bcbaef0e1e99ba5ef` · Branch `implementation/document-desk-sidebar-selector`. The commit adding this review contains tests, documentation and evidence only. Publication awaits separate approval.
