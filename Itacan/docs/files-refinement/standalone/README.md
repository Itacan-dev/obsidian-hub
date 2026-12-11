# Standalone Files renderer

The ordinary checkout was rebuilt with its current manual edits and the annual Progress refinement present. Production Electron ran offline against a synthetic local library. Its Project and Resource contain equivalent four-level folder hierarchies, empty folders, long names, Markdown, JPEG, CSV and PDF. The Project has a real attachment to Research/Papers. File dates are local fixture filesystem timestamps. Capture settings were Comfortable density, Standard text and 100% scale. Each PNG contains the rendered panel or rail; a tall panel can extend below the window. [Capture script](capture.mjs) · [Measured bounds, computed styles, selection and navigation traces](observations.json)

## Capture index

For a direct preview comparison, the additional matched fixture has the prototype’s five deep-folder filenames, selected long Markdown filename and identical two-line preview source. Both scroll bodies begin at the top. Run `node docs/files-refinement/standalone/capture.mjs --matched` after building the renderer to reproduce these two captures separately. [Matched Light](matched-project-light-expanded-preview.png) · [Matched Dark](matched-project-dark-expanded-preview.png) · [Matched geometry](matched-observations.json)

| State | Forest survey | Research |
| --- | --- | --- |
| Root, Fieldwork hovered, 1440 × 940 | [Light](project-light-compact-root.png) · [Dark](project-dark-compact-root.png) | [Light](resource-light-compact-root.png) · [Dark](resource-dark-compact-root.png) |
| Leaf selected, empty list | [Light](project-light-empty.png) · [Dark](project-dark-empty.png) | [Light](resource-light-empty.png) · [Dark](resource-dark-empty.png) |
| Compact deep folder | [Light](project-light-compact-deep.png) · [Dark](project-dark-compact-deep.png) | [Light](resource-light-compact-deep.png) · [Dark](resource-dark-compact-deep.png) |
| Compact at 620 × 760 | [Light](project-light-compact-constrained.png) · [Dark](project-dark-compact-constrained.png) | [Light](resource-light-compact-constrained.png) · [Dark](resource-dark-compact-constrained.png) |
| Expanded, selected Markdown | [Light](project-light-expanded-preview.png) · [Dark](project-dark-expanded-preview.png) | [Light](resource-light-expanded-preview.png) · [Dark](resource-dark-expanded-preview.png) |
| Expanded, long filename | [Light](project-light-long-file.png) · [Dark](project-dark-long-file.png) | [Light](resource-light-long-file.png) · [Dark](resource-dark-long-file.png) |
| Expanded, preview closed | [Light](project-light-expanded-no-preview.png) · [Dark](project-dark-expanded-no-preview.png) | [Light](resource-light-expanded-no-preview.png) · [Dark](resource-dark-expanded-no-preview.png) |
| Long route and preview at 620 × 760 | [Light](project-light-constrained.png) · [Dark](project-dark-constrained.png) | [Light](resource-light-constrained.png) · [Dark](resource-dark-constrained.png) |
| Attached folder in Project | [Light](project-light-attached.png) · [Dark](project-dark-attached.png) | |
| Attached note opened in Project desk | [Light](project-light-desk.png) · [Dark](project-dark-desk.png) | |

At 420 × 720, the three pane groups stack vertically. The tab sequence reaches the selected long filename and the final crumb of an overflowing route. [Stacked layout](project-light-stacked.png) · [Keyboard focus on file](project-light-keyboard-long-file.png) · [Keyboard focus on route](project-light-keyboard-long-path.png)

## Geometry

| Viewport and presentation | Body width | Tree | List | Preview |
| --- | ---: | ---: | ---: | ---: |
| 1440 × 940 compact | 901.33 | 225.33 | 676 | hidden |
| 1440 × 940 expanded | 1359 | 339.75 | 584.38 | 434.88 |
| 1440 × 940 expanded, preview closed | 1359 | 339.75 | 1019.25 | hidden |
| 620 × 760 compact | 571 | 168 | 403 | hidden |
| 620 × 760 expanded | 571 | 168 | 403 | 571 below |
| 420 × 720 expanded | 371 | 371 | 371 below tree | 371 below list |

The expanded panel body starts 1 px inside the panel edge. The horizontal header rule begins another 14 px inwards and ends 4 px above the body. The tree/list and list/preview boundaries start at the pane headings and continue through the scroll bodies. At 1440 px, tree heading, nested route and preview heading share a 44 px first row. The compact root heading with Contents is 36 px. The overflowing route raises the shared heading row to 59 px at 620 px. Independent stable scrollbar gutters measured 15 px. One nested list had 516 px of vertical scroll.

Folder tree and list rows both measured 37.30 px. Each tree level adds 9 px (8 px padding and 1 px guide). A disclosure target was 36 × 36 px. A folder button was 35 px tall with a 17 px folder icon, 8 px gap and 14 px text. Date text was 12 px. The active tree row had a 2 px square-edged leading stripe over a tinted band; the rounded folder button fills only part of that band. The file heading measured 13 px/600, the ordinary filename 14 px/400, and the preview title 16 px/700. The 1 px vertical borders and the tree/list-row bottom rules are distinct visual boundaries.

## Interaction observations

The selected list row in both Classic themes computed to a transparent background, accent-colored text and a 2 px inset stripe. The corresponding selected tree row computed to the actual tinted background. The shared selected-file declaration and the later ordinary `.file-row {background:transparent}` declaration have equal specificity. The computed result matters when assessing a visual change to this convention. [Shared selection paint](../../../renderer/ui/shared.css) · [File row paint](../../../renderer/workspace/workspace.css)

- A name click in the dashboard tree navigates. A chevron changes disclosure without changing the route, including on an empty leaf. Double-clicking an empty folder name kept it current. In the list, a single folder click selects and a double-click or Enter navigates. Entering Seasons through the list with Fieldwork undisclosed left zero visible tree controls for the current folder. The route still identified Seasons.
- From the nested route, Enter on the root-folder icon returned to Contents and focused Forest survey. On the 620 px window, the longest route had 816 px of content inside 402 px; keyboard traversal to the current crumb scrolled 388 px horizontally. Selection cleared on folder changes. Collapsing and re-expanding Files retained the path and selected file.
- The selected filename became the expanded preview heading. Markdown showed literal source; a JPEG produced an image; CSV and PDF produced the unsupported-inline state. The file menu offered preview visibility, Add selected files to plan, Open, Open in…, Show in system explorer, Rename, Move, Delete, Cut, Copy and Copy path. Attached root commands included Detach from Project. Attached files opened from the Project under Forest survey while using the physical Research/Papers path. Returning from the desk restored the attached route and disclosures; the dashboard was compact with no selected list row.
- The creation menu created a folder and a note in Fieldwork through inline naming. At the workspace root New note was disabled. Ctrl-click selected two rows, Escape cleared both, Home selected the first folder, and the Modified heading updated its announced sort direction. Alt+Down moved Empty one position in the root folder order. An actual pointer drag moved the new note from Fieldwork into Empty; the source no longer existed and the destination was a physical file.
- The run recorded 39 renderer captures and 53 trace entries with zero uncaught renderer errors. Host file drops, every OS shell command and screen-reader speech were outside these focused interactions.
