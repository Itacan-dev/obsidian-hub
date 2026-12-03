# Candidate Classic button specification

**For product approval.** Keep three levels of prominence: ordinary, primary and quiet. Express destructive purpose separately at an actual removal or deletion action. Two existing consumers justify distinct mappings: the entry that opens a warning and the final command that commits it. The same native button, geometry roles and icon factory serve both Classic themes. [Measured examples](native-scale.png) · [Construction and style map](ownership.csv)

## Appearance at rest and during interaction

| Treatment and consumers | Hub reference and standalone baseline | Proposed resting surface / foreground / boundary | Hover and momentary press | Keyboard focus and verification |
| --- | --- | --- | --- | --- |
| Ordinary. Cancel, routine creation, Choose files | Both use neutral surfaced buttons. Hub puts several header triggers on a transparent surface. Standalone Add task is surfaced. | `--button` / `--ink` / `--line` | `--tint` / `--accent-text` on hover and press. Existing keyboard-only press uses `--ink`. Matching the two foregrounds needs approval. | `--focus-ring`. Compare Add task and Cancel at rest, hover, pointer-down and Space-down. |
| Primary. Save, Create, Send to Inbox, Take Oath | Hub uses `mod-cta`. Standalone uses `.primary`. Both make the final Save visually distinct. | `--accent-fill` / `--on-accent` / `--accent-fill` | `--accent-hover` / `--on-accent` for both. Retain the resting fill role for the border as production does. | `--on-accent` inset ring. Verify enabled and disabled Send, Save with focus, and Blue with enlarged text. |
| Quiet. Supporting shortcut trigger and dialog dismiss | Hub uses transparent header tools with a smaller inner hover surface. Standalone uses `.quiet` and `.icon-button` on different compositions. | Transparent / `--ink` / transparent frame | `--tint` / `--accent-text` over the existing target. Retain target bounds and accent-independent glyph dimensions. | `--focus-ring`. Check a labeled shortcut and icon-only dismiss against their effective backgrounds, including hover plus focus. |
| Destructive entry. Delete task or selected Inbox record | Hub task Delete has red text on the ordinary surface. In standalone it shares Cancel’s paint. | Ordinary surface / `--error` / `--line`. **Proposed new semantic use** of the existing error foreground for a warning command. | `--tint` / `--error` for both. The new relationship requires explicit approval. | `--focus-ring`. Check the task editor and Inbox at default and Blue accents. Keep routine Plan detachment ordinary. |
| Destructive confirmation. Final Delete or Remove | Hub uses filled `mod-warning`. Standalone uses `data-destructive` on the dialog’s principal action. | `--danger` / `--on-danger` / `--danger` | `--danger-hover` / `--on-danger` for both. Retain the resting danger border. | `--on-danger`. Check focus on Cancel at opening, then Tab to the destructive action and measure its inset ring. |

**Shared geometry and availability.** Use the approved 1 px control frame and 6 px radius on standard commands. Quiet controls keep an unpainted frame of the same width. Use the existing 2 px inset focus outline at −2 px. Disabled native actions use the current 0.5 opacity, default cursor and suppressed enabled-state feedback. The pending Preset form retains its inert state, retry and focus lifecycle. An inactive state has a separate contrast qualification. [Registered geometry](../ui-conventions.md) · [Current state rules](../../renderer/ui/shared.css)

**Applicable composition.** Ordinary supports ordinary and compact text, icon or combined controls, including labelled creation, File tools and compact year controls. Quiet supports text or icon-only actions, and leading/trailing content in the task-property composition. Primary and destructive currently need ordinary labeled commits. The document toolbar uses its existing local 28 px target for Save. Full-width Choose files and stacked capture destinations inherit ordinary appearance and get their dimensions from capture. Add a combination to the specimen only when a consumer needs it. [Searchable consumers](standalone-inventory.csv)

### Resolved paint

| Semantic role | Classic Light | Classic Dark |
| --- | --- | --- |
| `--button` / `--ink` | #ffffff / #222222 | #303030 / #e0e0e0 |
| `--line` / `--tint` | #e2e2e2 / #efebfa | #353535 / #302c38 |
| `--accent-text` / `--focus-ring` | #6540bd / #6843bc | #c3a7ff / #bba0ff |
| `--accent-fill` / `--accent-hover` / `--on-accent` | #8254e8 / #7546d7 / #ffffff | #8254e8 / #8657eb / #ffffff |
| `--error` | #9e2f3b | #ffadb5 |
| `--danger` / `--danger-hover` / `--on-danger` | #9b3140 / #7e2534 / #ffffff | #ffadb5 / #ffc3c8 / #321016 |

The authoritative numerical values stay in the theme. A component selector chooses a role for each state. A Blue override changes the interactive accent roles. Destructive colors and the neutral surface remain theme-owned. Forest Light and Forest Dark remain laboratory-only. [Classic themes and accent overrides](../../renderer/ui/themes.css) · [Contrast requirements](../../test/design-lab/contrast.mjs)

## Proposed BUTTON conventions

| ID and scope | Authoritative owner and adjustable choice | Consumers and exceptions | Acceptance |
| --- | --- | --- | --- |
| BUTTON-01 · Construction | Existing native button factory owns markup, optional decorative SVG, callback and repeat guard. Feature chooses label, operation and state. | Ordinary commands in dashboards, tools and working windows. Native host/editor controls, content rows and data cells retain their owners. | Same operation, name and keyboard activation through every migrated entry point. Production bundle remains independent of the lab. |
| BUTTON-02 · Semantic appearance | Shared component CSS maps ordinary, primary, quiet and destructive purpose to approved theme roles. Change a single role assignment at the applicable selector. | Cancel, Save, shortcut, Delete entry and final confirmation. Oath domain state and selected modes have separate meanings. | Two Classic themes share markup. Editing quiet paint in isolation leaves ordinary, primary and domain paint stable. |
| BUTTON-03 · Prominence | Feature or dialog chooses the principal commit per decision group. Keep presentation independent of native submit/default action. | Task Save, project Create, capture Send, report Save and Oath review. Staged Apply and immediate Plan changes retain their transaction boundaries. | Inspect each group with its neighbors. Confirm the chosen principal, Enter behavior and safe opening focus. |
| BUTTON-04 · Size and content | Shared CSS owns the SPACE-03 floor, padding and internal gaps. Typography and icon size come from TYPO and ICON. Feature composes actual text, count and icon slots. | Ordinary and compact commands, icon-only and text. Footer padding, 41 px file tools, 28 px dismiss, 26 px rail, 24 px tab close, 44/66 px capture, dashboard route and document toolbar are scoped separately. | Measure target and SVG independently. Enlarged text grows. A quiet paint edit leaves target and gaps stable. |
| BUTTON-05 · State | Shared CSS owns enabled hover, transient press, focus and disabled paint. Feature supplies actual disabled, expanded and pressed state. Dialog owns pending and submission. | Native commands and final confirmations. Selected modes and connected seams retain their existing owners. | Real pointer and Space sequences, focus combinations, disabled bounds, selected-plus-hover and Preset failure/retry pass. |
| BUTTON-06 · Width and alignment | The containing group sets available width, track equality, wrapping and peer gap. Default footer buttons use intrinsic widths. | Equal destination tiles, existing route groups, full-width file access and fixed tool strips. Content-list columns keep their own layout. | Compare siblings, short labels, wrapping, and reachability in the narrow fixture. Width adjustment affects only that group. |
| BUTTON-07 · Accessibility and preferences | Interactive element owns the name and current state. Shared focus geometry, theme contrast, density and text-size owners supply preference behavior. | All application commands, including compact icons and dynamic labels. Disabled controls receive separate qualifications. | Inspect AX names/states and real activation. Apply COL-10 to effective surfaces and test both Classic themes, default/Blue, all densities/text sizes. |
| BUTTON-08 · Adjustment and boundaries | Document adjustments at the component, foundation or feature that owns the relationship. Laboratory imports production components and renders real captures for feature layouts. | Shared commands across themes. Native/editor widgets, feature-owned object selection, menus, tooltips and structural anatomy have their own phases. | Verify an isolated reversible paint change and an independent group-width change. Record exceptions and remove superseded selectors after approval. |

## Manual adjustment paths

| Desired adjustment after approval | Edit point and effect | Protected examples |
| --- | --- | --- |
| Ordinary / primary / quiet resting or state paint | In shared CSS, edit the role assignment on the corresponding button selector or its enabled-state selector. Keep numerical paint and accent mappings in the existing theme. | A primary-hover edit should affect Save and Create. Links, progress fills, focus and other accent uses retain their existing roles. |
| Destructive entry or confirmation | Feature declares the operation and its stage. Shared CSS maps the approved entry or confirmation relationship. Dialog retains its default-action and focus policy. | An association Remove, Cancel and disabled Save retain their semantics. |
| Ordinary / compact geometry | Follow SPACE-03 in shared CSS. Use the existing 36/24 floors, 6 × 12 / 2 × 8 padding, 8/4 internal gaps and the footer’s 16 px inline inset. | Typography and the 16/14/17/14 px icon role values have independent owners. |
| Group width and gaps | Capture CSS owns the three destination tracks. The dialog owns footer flow and the shared density relationship supplies peer gaps. Desk/Files own local tool targets. | A destination grid edit leaves document modes, dialog footer widths and base command paint unchanged. |

[Authoritative manual guide](../ui.md) · [Shared button rules](../../renderer/ui/shared.css) · [Capture allocation](../../renderer/capture/capture.css) · [Neutral foundations](../../renderer/ui/foundations.css)
