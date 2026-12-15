# Proposed shared scrollbar convention

**Review draft** · [Product decisions](Decisions.md) · [Feasibility](Findings.md) · [Rollout and exceptions](Plan.md)

## Ownership

Follow [ARCH-01–07](../../design-system.md#governing-rules), [UI-LAYOUT and SPACE-04](../../ui-conventions.md#L373), the [theme system](../../../renderer/ui/themes.css), [motion rules](../../ui-conventions.md#L472) and the [manual adjustment path](../../ui.md). These are proposed edit points for a later implementation.

1. Give the scrollbar family one CSS owner, proposed `renderer/ui/scrollbar.css` imported once by [shared.css](../../../renderer/ui/shared.css#L1), like the existing checkbox family. Keep family dimensions, timings and mapped semantic colours there. Reuse foundations, existing theme roles and effective motion. No second colour table or theme-specific geometry.
2. Give the same family a small renderer helper, proposed `renderer/ui/scrollbar.js`, installed once per window. It manages which existing region may reveal, the current reason and the expiry of feedback. Keep native thumbs, tracks, scrolling, hit testing, selection and accessibility. Avoid another wrapper, thumb element, drag engine or accessibility tree. No listener on every list row.
3. Identify real owners explicitly through a shared class or data marker placed by their existing builders. A shared factory such as [showDialog](../../../renderer/ui/dialog.js#L72) marks only eligible content. A feature selects the actual scrolling node, available edge and any existing local layout allowance. Maintain an allowlist by family during rollout. Exclude an entire surface if one unsafe axis would also be affected. A legacy part selector can change both axes. No global `*` suppression, heuristic scan of the document or generic rewrite of `overflow`.
4. The page, Agenda, Compact Plan, [Files](../../../renderer/workspace/workspace.js#L64), [Workspaces](../../../renderer/home/home.js#L25), Desk and document views retain their existing content allocation, disclosure, focus and position logic. No state in library files. Any platform signal arrives via a narrowly typed main-to-preload notification through the [existing boundary](../../../main/preload.cjs#L12). The renderer only sees the resolved policy. Do not expose OS queries or another preference system.
5. On approval, record the parent convention and exceptions in [the registry](../../ui-conventions.md#L188), an ownership paragraph in [design-system.md](../../design-system.md), the following table in [ui.md](../../ui.md#manual-adjustments) and actual consumer evidence in [verification.md](../../verification.md). The developer lab should import production owners at that point. This investigation changes none of those authorities.

## Proposed manual adjustment guide

| Family setting in the proposed CSS owner | Initial value | What to recheck after adjustment |
| --- | --- | --- |
| `--scrollbar-thumb` | 4 px | Ordinary visibility at each scale. |
| `--scrollbar-thumb-over` | 7 px, shared with active | Outer edge stationary. Keep hover and press distinct by colour. |
| `--scrollbar-target` | 16 px | Fixed native slot, neighbour spacing, both axes, browser scaling and short windows. |
| `--scrollbar-min-length` | 24 px | Vertical minimum height and horizontal minimum width. Check remaining track travel. |
| `--scrollbar-inset` | 6 px | From the local inner edge. Mirror for a bottom rail. Check both masks at maximum width. |
| `--scrollbar-radius` | Half the current visible width | Derive the fully rounded cap, 2 or 3.5 px. Derive the mask's outside radii as described below. |
| `--scrollbar-ink` | `var(--control-line)` | Opaque neutral on the actual backing. |
| `--scrollbar-over-ink` | `var(--muted)` | Compare ordinary and direct hover at a common offset. |
| `--scrollbar-held-ink` | 50% each of `--muted` and `--ink` in sRGB | Distinct further emphasis, including outside the original viewport. |
| `--scrollbar-in` and `--scrollbar-out` | 100 ms and 150 ms, linear | Reverse from the current colour. No layout or input delay. |
| Width change | Immediate, 0 ms | Both widths live at one CSS owner. The measured native parts cannot reliably interpolate. Document the fixed behavior there. Do not expose a duration variable with no effect. If a future engine supports it, put the one timing here and repeat the edge tests. |
| `--scrollbar-hold-ms` | 650, unitless milliseconds | Read this numeric CSS property once at setup or configuration refresh, following the [panel motion precedent](../../ui.md#L575). One cancellable deadline after movement. No repeated JS literal. |

These names are illustrative. Reuse a semantic owner if one is introduced before implementation. Keep the 1 px dashboard frame, 14 px inset, document rail shares, measured working-window sizes, list caps and container thresholds at their current owners. Compute clearance from the feature's allocation. Avoid assigning the thumb dimensions again in feature CSS.

### Geometry and paint

On eligible vertical lists keep the native strip width fixed. With target W, outer inset I and visible face F, the clear inner mask is W − I − F. It is 6 px ordinarily and 3 px under direct interaction. Require W ≥ I + maximum F. At the right edge, measure inward from 0. Ordinary paint occupies [6,10), interactive paint [6,13), native hit area [0,16). The hover target spans the thumb's length and the full lane width. The rest of the track never grows a thumb merely because it is hovered.

Use a transparent track, corner, outer box and clipping mask with no visible border, arrows or shadow. Let the rounded background clip to the padding box. For a vertical face of radius r add the left and right mask widths to r for the corresponding horizontal outer radii. Use r for vertical radii. This yields 8 and 8 over 2 normally and 6.5 and 9.5 over 3.5 when wide. The [pixel probe](evidence/native.json) verifies the caps. For the horizontal equivalent, place the 16 px strip at the **bottom**, keep the last 6 px clear, grow upwards, transpose those radii and use a 24 px minimum width. Preserve platform scroll direction and native offsets. Do not mirror document content or reinterpret wheel delta.

Avoid extrapolating a stable side gutter to the bottom. Measure horizontal height separately. A short strip can gain height only because actual content overflow changes under its existing rule. Never attach a 16 px invisible overlay on top of tabs or day cells. A two-axis region reveals both available directions as one owner. Only the directly manipulated thumb intensifies. Leave the corner to native intersection geometry, keep it clear and verify the last row, last column and any resize affordance. A resizable native field keeps its own grip.

Use native proportional length and position. For a design sanity check on long content, a track of length L and viewport-to-content ratio V/C suggests a thumb near max(24, L × V/C), bounded by the track. That formula is no substitute for engine hit testing. For a pathologically short port where the minimum leaves no useful motion, keep native sizing. Test explicitly at 23, 24, 25 and 48 px, with one pixel of overflow as well as very long content. A tiny real scroll range can still matter. Do not solve rounding with an arbitrary two-pixel overflow cutoff.

### Theme values

| State | Classic Light | On panel / paper | Classic Dark | On panel / paper |
| --- | --- | --- | --- | --- |
| Visible | `#888888` | 3.28 / 3.54 | `#797979` | 3.39 / 3.92 |
| Direct hover | `#666666` | 5.31 / 5.74 | `#a0a0a0` | 5.64 / 6.52 |
| Held | `#444444` | 9.01 / 9.74 | `#c0c0c0` | 8.10 / 9.37 |

Ratios are approximate. [Raw role checks](evidence/verification.json) use the actual theme stylesheet and the [lab's luminance method](../../../test/design-lab/contrast.mjs). None of these roles varies with the five accent selections. The lowest endpoint across eight surfaces is 3.027 in Light and 3.032 in Dark. Do not further lower ordinary opacity. Use transparent only as the hidden state and during fades. Keep foreground against a solid known gutter backing. Check high contrast separately. Forest themes remain laboratory-only. Recheck neutrality before qualifying a new theme.

## Visibility and interaction contract

The native region always owns content movement. The helper owns transient visibility only. Decide the applicable policy before applying any enhanced styles. A fallback has its normal UA behavior. A verified always-visible region maintains at least its ordinary visible colour while it overflows. Motion never delays an action.

| Event or condition | Owner, response and release |
| --- | --- |
| No rendered range, inactive, detached or inert | No indicator or interactive track. Keep previously approved stable allocations. Clear stale state and timers, then recompute on remount. Ignore hidden axis dimensions on clipped wrappers and the expansion host's inert copies. |
| Pointer enters scrollable content | The deepest eligible overflowing region on the event path reveals over 100 ms. Its list padding and native scrollbar belong to it. A sibling header or footer outside that scrollport does not reveal the list. A sticky heading inside it does. Empty space in a nonoverflowing child belongs to a genuinely scrollable parent if no modal, specialist or active native child blocks that path. |
| Pointer stays or moves between descendants | Keep the same owner without restarting the transition. Do not use blanket ancestor `:hover` or `:focus-within`. Direct thumb hover is immediate, 7 px, with hover ink. Hovering the track alone leaves the ordinary face. There is no hover-driven movement. |
| Press and drag | Chromium owns press, drag, capture behavior, movement outside the region, release and cancellation. Its thumb `:active` rule independently forces wide held paint, including during any fading state. Never run a competing drag or request pointer capture on content. Freeze hover transfer during the pressed gesture. After release re-evaluate the live location. Clear temporary state on cancel, loss, blur, hide or destruction. Never rely on receiving the final pointerup. |
| Track press, wheel, precision pad, pen or touch | Keep ordinary native hit handling, modifiers, long press, repeat, track clicks, momentum, selection and chaining. Do not synthesize wheel, page jumps, inverse deltas or smooth scrolling. No preventDefault in this helper. Hover-capable pen follows hover. Touch and nonhover pen reveal through actual scroll and release without sticky simulated hover. Do not override zoom or touch-action. |
| Native position changes | Reveal the node that moved. Follow the actual scroll event, including keyboard, momentum and ancestor handoff. A wheel event with no movement does not start a timer. Retain while scrolling, then keep a 650 ms reading interval from the final change. Use `scrollend` where delivered, with a resettable quiet-time fallback. Avoid adding two delays. A new motion cancels the previous expiry. |
| Pointer exit | Without keyboard engagement, active movement, a live reading interval or a press, fade over 150 ms with no extra exit pause. Returning reverses the current transition. The 650 ms choice bridges short wheel bursts without adding a full second of clutter. It is a trial value, not a measured human preference. Compare 350 and 1,000 in the viewer. |
| Keyboard | While keyboard focus is engaged, keep the nearest region visible through stationary reading and repeated keypresses, including a focused scrollport itself. When focus stays in a search input, its active result list owns keyboard reveal. Preserve native Tab, Shift+Tab, arrows, Space, Page Up/Down, Home/End and feature shortcuts. A mouse click leaving focus on a row must not pin the bar. Release on modality transfer or focus leaving the owner. Never steal focus to show a bar. |
| Nested or rapidly changing owners | Treat a modal, popover and covered background as separate contexts. Active thumb press wins, then the region actually moving, then keyboard navigation or deliberate pointer entry. A new deliberate target supersedes stale timeouts. Keep a paused pointer from reopening a child during an ancestor handoff. At most one transient owner per input interaction. A brief outgoing fade and independently required persistent indicators are expected. Suppress stale sibling re-entry on drag, focus restoration or inert copies. |
| Text selection, reorder, divider or drag-and-drop | Content gestures remain entirely with the feature. Preserve drag images, range selection, edge assist, links, cancellation and drop hit testing. Ignore incidental crossings while pressed. If native autoscroll moves a list, show its position. Do not claim the gesture or announce an extra focus stop. |
| Route, refresh, initial position or resize | Begin quiet. Existing data owners restore their own scroll and focus. Bracket known restore transactions through the last applied offset or host settlement. Record expected offsets, suppress only matching restoration scrolls, and release on contrary user intent. A scroll event alone cannot reliably identify its origin. Avoid a fixed startup blackout. An explicit Today, date jump, search reveal or keyboard navigation is intentional and should give feedback. |
| Expansion or collapse | Use the [existing motion lifecycle](../../../renderer/ui/panel-expansion.js#L117). Quiesce outgoing or inert registrations, preserve captures, then evaluate the surviving or replacement node after the host settles. No new direct host children. Honor cancellation, switch, reversal and instant reduction. Preserve first-visible anchors, disclosure and per-mode scroll. |
| Content appears, shrinks or loads late | Let auto overflow and native painting determine whether a thumb exists. Re-evaluate the active owner on size changes, data commits, image or font completion, disclosure and list rebuilds. Clear instantly when overflow vanishes. New overflow under a stationary pointer reveals only there. Retain existing clamps and resets. Avoid unexplained scroll writes. |

### Lifecycle and cost

Use capture-phase observation of local scroll events and delegated pointer and focus transitions per renderer window. Keep references only to active candidates, clear them on disposal and scope listeners to the existing lifetime with abortable cleanup. Verify the event path still belongs to the topmost active dialog or menu. Respect intentionally barless scrollers as boundaries even when they are ineligible for painting. Use real overflow axes and scroll extent on candidate transitions. Never infer ownership from a selector alone.

Prefer existing resize and content callbacks. A ResizeObserver on a fixed viewport cannot see all changes to scroll height. Where needed, also observe the active content owner or handle explicit replacement. Only add narrowly scoped mutation observation if an actual unreported case remains. Batch dirty reads before writes, coalesce to a frame, cache only while valid and avoid forced layout on every pointer movement. The helper should make no scroll-position writes. Pause optional animation under explicit Reduced and live System reduction via [foundations](../../../renderer/ui/foundations.css#L50). The reading interval is visibility feedback, independent of the transition. Preserve the editor boundary.

Default to a visible native control before setup. Apply a direct opt-in marker only once the owner and policy are known. Withdrawing it must restore the prior local CSS and all native functionality. Do not transition the marker, `overflow`, native slot dimensions, padding, margins or gutters during ordinary interactions. Test interruptions during a live system preference change, including the first repaint after switching to forced colours.
