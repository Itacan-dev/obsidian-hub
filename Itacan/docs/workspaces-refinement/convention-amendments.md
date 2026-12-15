# Workspaces · convention amendments

[Local implementation and verification](implementation/README.md) · Final visual and functional approval pending.

**Approved scope · local implementation · 13 December 2026**  
[Binding Product decisions](investigation/Decisions.md) · [Measured constraints](geometry.md) · [Batch plan](implementation-plan.md)

R1–R3 are approved. Apply these amendments with the corresponding owners in the [registry](../ui-conventions.md), [design system](../design-system.md), [manual adjustment guide](../ui.md) and [verification guide](../verification.md). Historical phase evidence retains its original measurements.

## A · Dashboard allocation

**Replace the current reference and dependency language** under Phase 5.1, Phase 5.2, Phase 5.4, Phase 6.1–6.3, the Phase 6 closure reference and the A1/A4/E2.2 application of SPACE-04/07 wherever it claims 376/460 or a card-driven dashboard. Preserve historical measurements.

> Home and full Project and Resource dashboards share a single ordinary row reference of 376 CSS px. Both upper and lower tracks use it. Necessary shared responsive header allowances apply to the tracks. The current gap owner continues to govern search-to-panel and inter-panel distances. Full-height panels use their assigned grid tracks. Dashboard expansion uses one upper track, one gap and one lower track, including on stacked layouts. Workspaces derives its card allocation from the compact reference. Changing Workspaces heading or artwork parameters must not resize neighboring panels.

**Owner.** [Shared layout](../../renderer/ui/shared.css), [expansion host](../../renderer/ui/panel-expansion.css), [full workspace spans](../../renderer/workspace/workspace.css). One `--dashboard-row-reference` replaces the 204 px collection allowance, the 84 px offset and the doubled growth path. Retain the semantic upper and lower consumers as derived values where useful. Leave the 36em narrow allowance, panel gaps and 1000/700 placement rules with their current owner. Do not edit global height through a gallery variable.

**Consumers and proof.** All three dashboards necessarily change. Check compact rolling Progress, spanning Files, every Home expansion plus Files, Tasks and Progress in each full workspace. Calendar, Plan and Tasks ordinary upper heights stay fixed. Annual report capacity, narrow tree/list fallback, panel transitions and scroll restoration need verification. The document desk, dialogs and reader geometry have independent owners. See [measurements](geometry.md#4--consequences-for-unrelated-dashboard-consumers).

## B · Workspaces row and boundary variation

**Extend SPACE-01/02/03/04/05, B3, B2.1 and BORDER-01/04/05 in the Workspaces body only.**

> The main Workspaces header keeps its approved dashboard construction. The Projects subtitle row and Resources disclosure row use the same adjustable 30 px reference and the same effective accessible minimum. Center each subtitle vertically with its controls. Account for all frames, line height, hit area and necessary internal clearance inside that row. A collision adds a distinct centered selector line above Projects. Count it explicitly in the responsive budget.
>
> At rest leave 4 px from the bottom of the corresponding heading row to the first face wherever cards are shown. Leave 8 px between cards in either direction and from the allocated Project region to the start of the Resource separator. Include any focus or paint clearance once. The Resources heading starts immediately after the separator. When collapsed, that single row and the outer frame finish the ordinary panel. No additional related-item clearance or ordinary bottom inset applies there. When open retain the protected outer inset below the Resource gallery.

**Scope and reason.** Replaces the internal 12/8 related-item spacing and closed 14 px bottom padding only here. Does not remap `--related-gap`, `--s2`, `--s4`, `--panel-inset` or header rule tokens. Preserve the 1 px outer layout edge, 15 px header alignment, 6 px top, 36 px main minimum, main rule, disclosure access and the card's external 2 px outline with 1 px offset. The 4 px distance is a row-to-face requirement. Glyph ink varies with fonts.

**Owner.** [Home CSS](../../renderer/home/home.css) owns the subsection parameter and clearances. Reuse typography, button and geometry primitives from [foundations](../../renderer/ui/foundations.css) and shared CSS. A common sizing expression for Home and editor must be available above both consumers. The main panel header factory stays unchanged.

**Proof.** Sweep 26, 28, 30, 32, 36 in both densities and three text sizes. A 24 px target plus two outer edges is already 26. Grow both rows together if metrics require more. Confirm that only genuine exceptions scroll. Revisit this scoped geometry if the header, outline, choice target or frame family changes.

## C · Secondary joined selection

**Add a scoped variant to SEL-01/03/05/06/07/09, BUTTON-04/05/07, COL-04/06/07/10, BORDER-02/03 and B3. Keep SEL-02/08 and TYPO-04/05/08.**

> The default joined choice continues to use the established accent-selected state, compensated single seams and exposed control corners. A secondary neutral variant is available in the shared choice family. Initially only Home Project status in compact and expanded Workspaces uses it. Its selected face contrasts with a rectangular enclosing surface. Give the inner segments subtle rounding. The selected label has stronger neutral emphasis. Neither the resting selection nor either of its neighboring edges receives an accent fill, accent text or accent stroke. Primary dashboard routes retain strong accent selection.
>
> Keep the committed state distinct from hover, momentary press and keyboard focus. Preserve visible focus on selected and unselected segments, independent disabled state and selection after blur. Each group uses named native buttons with complete counted labels, stable identities, aria-pressed, Tab traversal and explicit activation. Equal-width Project choices fit the widest full label in its strongest state. Center the whole group on the section. On actual collision move the intact group to a centered line above Projects. Use local keyboard reveal only for residual overflow on that full line.

**Owners and calibration.** [Choice factory](../../renderer/ui/choice.js) exposes one opt-in appearance. [Shared control CSS](../../renderer/ui/shared.css) owns outer/inner geometry, seam exclusions, state paint, focus and target rules. [Theme roles](../../renderer/ui/themes.css) supply neutral surfaces and text. [Home](../../renderer/home/home.js) owns labels, committed value and placement. Keep muted versus strong text, surface contrast and a neutral selected edge independently adjustable at the shared owner. Check the existing selected-predecessor selector specifically. Reset the old 13 px compensation only for this variant if the join construction changes.

A review specimen may start with a theme neutral rail, contrasting neutral surface, neutral control-line indicator, muted unselected ink, stronger selected ink and the existing theme focus ring. A neutral mix may be necessary if existing surfaces are too similar. Paint, weight and radii are calibration proposals. A faint surface difference alone is insufficient. Verify against the actual surrounding colors with [COL-10 tests](../../test/design-lab/contrast.mjs), including 4.5∶1 text and 3∶1 meaningful control/focus relationships. Keep any selected outline inside the measured target. Recheck pressed and focused combinations. Do not make the entire application monochrome.

**Scope proof.** Test Classic Light and Dark with Theme default, Forest, Blue, Plum and Amber accent choices. Forest themes remain lab-only. Compare the six continuing default consumers, [Plan item type](../../renderer/plan/picker.js), [History](../../renderer/settings/history.js), [Statistics](../../renderer/progress/statistics.js), [Oath duration](../../renderer/oath/oath.js), [task importance](../../renderer/tasks/task-editor.js) and [report ratings](../../renderer/progress/report.js). Preserve local widths, rating clearing, keyboard behavior and current route selection. Any second adoption needs explicit review of purpose and hierarchy.

## D · Card sizing, artwork and spare capacity

**Replace the independent E1/E2/E2.2/E4 heights and expanded column rule. Clarify C2, TYPO-08, SPACE-04/07 and BORDER-03.**

> There is one Project reference size per current window and design configuration. Derive maximum equal height from the ordinary closed compact two-row allocation, including the actual main header, both section rows, one heading gap, one inter-row gap, separator clearance, separator and outer frame. Use the remaining open allocation for Resource height. Derive width from the virtual compact Workspaces allocation for three columns with an 8 px gap and the protected responsive minimum. Keep the computed dimensions across disclosure, status, count, additions/removals, overflow, sorting and both Workspaces modes.
>
> Compact Projects fill one horizontal row with Resources open and two rows down each column with Resources closed. Expanded Projects fill as many fixed reference columns as fit, in row order. Keep the top origin, partial rows, independently scrolling grid and bottom-anchored Resources. Unused slots are legitimate. Preserve the dashed empty message and the ordinary Resource position regardless of count. Measure the 8 px separator distance from the allocated boundary when sparse and the last actual row at the end of genuine vertical scrolling.
>
> Preserve 56% normal image coverage and the 30% diagonal cut. Reduce coverage continuously toward 33.6% as necessary to protect the usable caption lane, initially trialed at 6.5rem. Keep inset-aware wrapping, whole-line clamps, category ellipsis, complete names, crop, grayscale and status overlays. The editor preview uses the same height and face within its current width cap. Resource order, single-line names, widest-label measurement, equal square insets and 90/48 artwork behavior continue.

**Owner and proof.** [Home layout](../../renderer/home/home.css), [Project face](../../renderer/home/project-card.js), [category editor](../../renderer/home/categories.js), [artwork](../../renderer/workspace/artwork.js) and Home's label observer. Share one sizing owner above the modes and preview. Compute against the real dashboard container, never the transient animation box. Validate live content changes, the 1195/1196 caption case, all text sizes, both dashboard breakpoints, the category editor's two entry points and continuous expansion. Do not export new dimensions into unrelated report, task, file or document cards.

## E · Collection browsing

**New convention scoped to horizontal Home Project and Resource collections. Extend SPACE-04, MOTION-01–03/05, TYPO-08, COL-10 and TIP-01.**

> On a genuinely overflowing horizontal collection, ordinary primary mouse drag directly pans the collection. Keep normal click-to-open, native horizontal scrolling, Shift+wheel, keyboard access and local focus reveal. Route ordinary vertical wheel intent into the strip while it can travel. A browse gesture has no inertia or motion after release, never persists order, and remains available under effective Reduced Motion. Do not initiate scrolling from pointer presence. Do not introduce vertical drag browsing.
>
> Remove horizontal tracks and reservations for these collections. Use subtle, immediate, noninteractive edge shading only toward available content. Preserve focus, labels, badges, click targets and truthful direction at each end. No permanent arrow commands. Resource order is fixed. Expanded Projects retain their independent vertical scroll behavior.

**R1 approved addition.** When a routed event crosses an end, pass its unused vertical distance through actually scrollable vertical ancestors to the page. A strip with no travel in that direction should leave native vertical scrolling available. Leave native horizontal gestures and zoom alone. Do not intercept noncancelable events or forward input to sibling panels.

**Owner.** One local horizontal behavior owner for both lanes, composed by Home, with passive geometry observation and only the necessary local cancelable wheel listener. Keep the existing menu lifecycle and feature-level operations. No global document wheel handler or editor override. Confirm with mouse, shifted input, trackpad, keyboard and screen-reader access. Stop and dispose on layout change and navigation. Reconsider shared extraction only for a later approved consumer.

## F · Reorder separation

**Revise E3 and E02 in the Project collection, clarify MOTION-03/05 and MENU/TIP discovery.**

> Ordinary drag is reserved for browsing. Only an explicit modified primary Project drag can start pointer reordering. Both compact and expanded Projects keep Custom-only sorting, status and Plan-tier constraints, center crossing, direct feedback, eligible keyboard reorder, cancellation, rollback and one accepted write. Direct manipulation remains immediate under Reduced Motion. Only active reorder may use the existing drag-boundary assistance. Hover alone never starts travel. Resources cannot reorder. Keep native context access and explain the modified gesture through existing instructions.

**R2 approved addition.** Use Alt at press on Windows and Option on macOS, latched until the gesture ends. A failed or subthreshold modified reorder does not open a workspace. Reject conflicting chords. Report platform conflicts without substituting a modifier. Retain Alt+Left/Right and Alt+Home/End within the eligible tier. Do not add a global shortcut.

**Owner and proof.** [Project reorder](../../renderer/home/project-reorder.js) retains movement and persistence. Home arbitrates pointer ownership before either path can capture. Use the existing [Project sorting instruction](../../renderer/settings/settings.js), with the wording in the [input study](geometry.md#modifier-and-discovery). Keep [menu behavior](../../renderer/ui/menu.js), other reorder helpers, tabs, files and task drag untouched. Recheck right-click, Shift+F10, keyboard after drag, user remaps, macOS modifier delivery, cancellation at every boundary, lost capture, failed save and zero writes while browsing.

## G · Vertical overflow and motion continuity

**Clarify SPACE-04/05, C2 and MOTION-04.**

> Ordinary compact Workspaces fits without vertical travel or a vertical gutter. Genuine expanded Project overflow uses thin native vertical scrolling with a stable gutter. Exceptional notices, additional folders and genuine accessibility overflow retain reachable local scrolling, thin where applicable. Keep the shared page scroller and other features unchanged. Preserve the continuous card surface, expansion host timing, Reduced path, disclosure, first-visible anchor and distinct per-mode scroll positions.

**R3 approved exception.** Only where it recovers a full fixed-width column, the expanded Project scrollbar may occupy part of the existing trailing inset. Use measured gutter thickness within safe available space. The outer frame, header, rule and card edge stay aligned, with room for the complete outline. If it cannot fit, use fewer columns. Revisit on any global gutter, frame, density or focus change.

**Owner and proof.** [Home](../../renderer/home/home.js) and [expansion host](../../renderer/ui/panel-expansion.js). Check ordinary fit, extra folders, partial rows, endpoint distance, compact ↔ expanded reversal, switching to every other panel, resizing mid-transition, OS overlay scrollbars and effective reduction. Avoid a change to the shared timing or switcher behavior.

## Manual adjustment summary

| Design adjustment | Single edit point and expected effect |
| --- | --- |
| Ordinary full-dashboard row | In shared layout, change the common row reference (`--dashboard-row-reference`, 376px). Both tracks follow. A +4 trial adds 8 to a two-row expansion and 2 to each ordinary Project height. Keep the responsive allowance and panel gap separate. |
| Workspaces subsection row | In the named Workspaces sizing block (`--workspaces-section-row`, 30px), adjust one value. At default scale 30 → 32 gives 121 → 119 Projects and 108 → 106 Resources. Both headings grow together. The protected text and target floor can limit decreases. No Settings entry. |
| Horizontal size and image relationship | Use the compact column reference and minimum, the single 8 px gallery relationship and the trial title-lane input. Inspect both presentations, real labels and the capped editor preview. Never assign an expanded-only Project width or height. |
| Removed adjustments | Retire guidance to tune `--project-card-growth`, a separate fixed Resource height, the 204 px allowance, 84 px difference, gallery s4, 16 px strip space and independent four-column widths. Preserve the preferred square and crop controls. |
| Selection and gestures | Adjust the shared variant at its owner, placement in Home, and collection thresholds locally. Verify default consumers, terminal shading, wheel transfer, keyboard and Reduced behavior. Never edit accent tokens to quiet a single group. |

Follow [ARCH-01–07](../design-system.md#governing-rules). Keep the registry and verification references together with their owners.
