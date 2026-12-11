# F1 · Shared folder tree

**Product approved F1 at `32548dc51a0df326d8c66cc653d9cb4b22cc8fea`.** Approval covers the shared dashboard and desk tree, its hierarchy, disclosure, keyboard behavior and verification. Retain the 32 px row, 16 / 12 px indentation, 24 px disclosure target, 14 px disclosure glyph, 17 px object glyph, 6 px icon-to-name gap, guides, rounded corners and state treatments. The measurements and qualifications below remain the F1 record.

The Project and Resource Files panels and the document desk now use the reconstructed production tree. The dashboard navigates folders. The desk also identifies documents, opens supported files in their logical workspace and keeps unsupported files available for Copy path and Show in system explorer. The attachment name comes first and its Resource origin follows. Where two attachments share a name and a Resource, the qualifier includes their distinguishing ancestry. [Product register](../decisions.md) · [Architecture](../../design-system.md#dashboard-and-desk-folder-tree) · [Adjustment guide](../../ui.md#adjust-the-shared-folder-tree)

## Renderer comparison

The paired crops preserve the original pixels from the Obsidian investigation and the new Electron renderer. Both show the four-level Project hierarchy at a 1440 × 940 viewport. The prototype and standalone allocate different widths to the tree. The marker on the prototype root belongs to the later F3 work. [Light comparison](hierarchy-comparison-light.png) · [Dark comparison](hierarchy-comparison-dark.png) · [Prototype provenance](../prototype/README.md)

| Production surface | Classic Light | Classic Dark |
| --- | --- | --- |
| Compact Project, ordinary root | [Light](light-project-root.png) | [Dark](dark-project-root.png) |
| Hovered ancestor and current fourth-level folder | [Light](light-project-deep.png) | [Dark](dark-project-deep.png) |
| Expanded Project with same-name attached folders | [Light](light-project-expanded-attachments.png) | [Dark](dark-project-expanded-attachments.png) |
| Empty folder and aligned inert slot | [Light](light-empty.png) | [Dark](dark-empty.png) |
| Compact Research dashboard | [Light](light-resource.png) | [Dark](dark-resource.png) |
| Constrained expanded Files, Compact density and Extra large text | [Tree](light-constrained-focus.png) · [Viewport](light-constrained-viewport.png) | [Tree](dark-constrained-focus.png) · [Viewport](dark-constrained-viewport.png) |
| Document desk, file types and collision handling | [Desk](light-desk.png) · [Focused long filename](light-desk-focused-name.png) | [Desk](dark-desk.png) · [Focused long filename](dark-desk-focused-name.png) |

## Space available for names

| Case | Measured result |
| --- | --- |
| Compact Files at 1440 × 940 | The 901.33 px explorer allocated 225.33 px to the tree. The stable scrollbar gutter left a 210.33 px row. A root label had 151.33 px at rest. Each additional level used 12 px at this actual tree width. |
| Expanded Files at 1440 × 940 | The 339.75 px tree gave the row 324.75 px and a root label 265.75 px. Each level used the ordinary 16 px increment. |
| Constrained Files at 620 × 760 | With Extra large text and Compact density, the tree measured 212.80 px and the row 197.80 px. The focused long folder grew to 102.81 px with a visible 2 px outline. |
| Desk and attachments | A focused long filename grew to 40.59 px in the 522 px desk tree. Both compact Project attachment rows displayed the full 40.86 px primary name “Papers” before their different muted qualifiers. |
| Row anatomy | Both Classic themes measured a 32 px ordinary row, a 24 px disclosure lane, 14 px chevron, 17 px object glyph and 6 px icon-to-name gap. Descendant and ancestor backgrounds had the same horizontal bounds. The measured guide centre coincided with the parent chevron centre. |
| Reversible trial | Temporarily setting the row to 40 px, target to 30 px, compact indentation to 19 px, guide to 3 px and gap to 10 px moved the actual elements together. The guide remained centred. Insets, corner radius and both state paints responded independently. Removing the temporary declarations restored the 32 px row. |

At rest, a root label has the row width less 59 px. A fourth-level label loses another three indentation steps. The grip takes 24 px only while revealed. The long root name in this fixture measures 298.59 px at Standard text. On the measured explorer, one third would yield a tree of approximately 300 px and a root name budget of approximately 226 px, before any F2 inset. That is a projection for the approved comparison. Both candidate widths still need keyboard full-name access. The compact proportion remains the outstanding visual choice for F2. [Measured geometry and calibration](visual.json)

## Interaction checks

Ordinary rendering inspects the direct entries of visible folders to establish child eligibility. Open branches reuse those listings. Explicit desk search can visit closed branches. Name collisions are grouped once per directory. In a separate label-only timing trial with 2,500 synthetic Markdown entries, grouping took about 4 ms versus about 1,036 ms for looking through all siblings for each name. These numbers exclude filesystem reads and DOM construction.

| Area | Result |
| --- | --- |
| Navigation and focus | Verified a single Tab entry, reverse Tab, arrow traversal, Home/End, explicit activation, Shift+F10, and focus after dismissing a nested destructive confirmation. List and breadcrumb navigation revealed the necessary ancestors. Deliberately collapsing an ancestor retained the current route. Other branches retained disclosure through navigation and dashboard expansion. [Navigation results](navigation.json) |
| Inventory and mutations | A note-only folder was a dashboard leaf and a desk branch. Creating, moving and deleting a subfolder updated the respective parents. Dragging a folder label moved the physical folder. Detaching one same-name Resource doorway preserved the other doorway and the physical contents. [Operation results](operations.json) |
| Display order | Verified the native trailing-grip drag, Escape cancellation, drop, keyboard reorder, focus and persistence after returning. An injected filesystem write failure left the on-disk revision and visible order intact. Retry succeeded. [Reorder results](reorder.json) |
| Files and identity | Real desk rows produced the official Lucide geometries for all five file families. A folder and Markdown file with the same stem remained distinguishable. The physical filename and path were available through accessible descriptions and titles. Rename showed the full filename and selected its stem. The uppercase Markdown suffix and file bytes survived the rename. [Visual results](visual.json) · [Rename and refresh checks](refresh.mjs) |
| Live refresh and accessibility | After physical creation and deletion, the mounted tree updated through the window-focus handler. When a focused child disappeared, focus returned to its parent. A disconnected attachment exposed an unavailable message and became a known leaf after reconnection. Independent Research and Literature doorways resolved to their own contents. The existing attachment operation rejected overlapping physical roots. The Chromium accessibility tree exposed the named tree, expanded parent, parent-owned group, and level-two leaf without an expanded state. [Replay](refresh.mjs) |
| Desk and permissions | Cold Last File and changed-state Preset restoration recovered the same attached document, logical Project, expanded doorway and 234 px preferred rail width. The active and fulfilled-but-continuing Oath both allowed the attached document, denied the private listing and private document, excluded the private tab and Preset, and retained access to the allowed Preset. [Continuity results](continuity.json) |

The production build and focused Electron checks used disposable libraries and profiles in the ordinary checkout's development environment. The screenshots include the owner's working-tree presentation settings. The evidence covers native keyboard events and Chromium accessibility semantics. Spoken Narrator wording and manual use of hardware assistive technology remain unverified. Historical application-wide regression qualifications remain in their originating reviews. [Phase 7 closure](../../phase-7/closure.md)

To reproduce, build with `npm run build` from Itacan. Run `node docs/files-refinement/f1/verify.mjs` once for each argument `visual`, `navigation`, `operations` and `reorder`, then run `node docs/files-refinement/f1/refresh.mjs` and `node docs/files-refinement/f1/continuity.mjs`. The two comparison sheets can be regenerated with `python docs/files-refinement/f1/crops.py`. [Visual and interaction fixture](verify.mjs) · [Continuity fixture](continuity.mjs)
