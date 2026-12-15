# Workspaces · product decision register

[Local implementation and verification](../implementation/README.md) · Final visual and functional approval pending.

**13 December 2026 · Product approved · B0–B5 authorized**

All 20 decisions and R1–R3 are approved for local implementation. Final visual and functional acceptance is separate. Hold publication and push for Product review.

[Geometry and input evidence](../geometry.md) · [Convention amendments](../convention-amendments.md) · [Implementation and verification plan](../implementation-plan.md) · [Original investigation](README.md) · [Original discussion and alternatives](Decisions.pre-discussion.md)

## Reading the record

The final direction replaces earlier recommendations wherever they differ. Earlier citations to this file can be read against the archived discussion. Its option letters describe proposals at that time. The 434 px model, separate compact heights, accent-framed selector sketches, automatic edge travel and directional controls are retired. The baseline screenshots remain evidence of the original implementation.

**Approved** means the product requirement is settled. **Trial** means a starting value or a calculation to verify. Preserve all unrelated commands, sorting, library state, Plan and Oath semantics, native activation and view continuity.

## 1 · Common dashboard and card geometry

### WS-01 · Coordinated dashboard tracks — revised and approved

Use a single ordinary **376 px** reference for upper and lower tracks on Home and full Project and Resource dashboards. The upper height stays. Lower falls from 460. Retire the 84 px difference and the former card-driven growth of both rows. Preserve necessary responsive allowances and existing spans, gaps and breakpoints. Expanded surfaces keep the combined allocation. This deliberately reduces Progress, full-height Files and expanded capacity while protecting ordinary Calendar, Plan and Tasks. No component redesign. **Governs** WS-13, WS-14 and WS-16–20.

### WS-16 · Reference size and adjustment direction — revised and approved

WS-01 replaces all three original height candidates. The hierarchy now runs from dashboard allocation to common heading height to maximum shared Project size to residual Resource height. Changing a card no longer drives dashboard height. Ordinary combined height is 764 Comfortable or 761 Compact including the gap. These are consequences of the approved inputs. **Depends on** WS-01.

### WS-09B · Resting gaps and transients — approved with clarification

Measure 8 px horizontally and vertically between Project face borders, 8 between Resources and 8 from the allocated Project boundary to the separator. At the end of real vertical overflow measure from the last face. Sparse slots count as occupied space for layout. Keep Project hover enlargement, Resource lift, keyboard outline, Plan/Oath overlays and drag feedback. Temporary deviations during hover are permitted. Recovered space belongs to the collection. **Governs** WS-13–20.

### WS-13 · Shared subsection height — replacement approved

One code-level manual control, **30 px initially**, sets both heading rows. It is local to these two Workspaces subsections. Keep the main panel header intact. Center subtitles vertically with the controls. Target **4 px from each heading row edge to the card face** including focus clearance. Centering means glyph ink generally ends earlier. Closed Resources occupies one heading row below its separator plus the outer frame. Remove the old extra 12/8 above and 15 below in this scoped case. No independent strip-bar reservations.

Changing the one value must update both headings and all dependent dimensions. Lower settings enlarge Projects until a real text/target floor applies. Document the parameter in the existing manual guide at implementation. No user preference or extra configuration. Stack only on real collision under WS-12. **Depends on** WS-01, WS-09, WS-11 and WS-12.

### WS-14 · Maximum common width — revised and approved

At fixed window and design inputs use one Project width across compact and expanded, all counts and statuses, either disclosure, ordinary overflow and updates. Preserve three target columns at ordinary compact width, the text-responsive minimum and 8 px gaps. Use maximum fitting slots in expanded Workspaces at that same width. Retire the independent four-column width calculation and all sparse growth. Whole leftover capacity may remain. **Depends on** WS-01, WS-08, WS-09. See R3 for a narrow gutter choice.

### WS-17 · Maximum common height — revised and approved

Use the largest equal height that fits **two Project rows in the compact, Resources-closed budget**. Reuse it for one-row compact and expanded layouts. Open Resources gets the remaining height. No count, status, disclosure, expansion, scroll extent or add/remove may change Project dimensions. Window and governing design changes can. Keep the responsive allowances separate from ordinary content measurement.

**Trial result.** At ordinary 1× the illustrative 121.5 omitted the bottom frame. The tested result is **121 px Project / 108 px Resource** with a 30 px heading and 18 px open face-to-outer-edge distance. Neither card height is a fixed design constant. **Depends on** WS-09, WS-13, WS-16.

### WS-18 · Expanded view and editor — revised and approved

Expanded Workspaces uses the very same Project width, height and face. Keep the cards mounted, allow additional columns and rows, and preserve partial rows. The category editor shares height, typography, artwork and clipping within its existing width constraints. Do not widen its dialog to match Home. **Depends on** WS-14, WS-15 and WS-17.

### WS-15A · Progressive artwork — approved direction, trial lane

Preserve 56% ordinary artwork and the 30% diagonal cut. Reduce coverage continuously toward 33.6% where needed. Start with **6.5rem usable title width** after insets. Keep cover crop, natural wrapping and whole-line clamping, single-line category ellipsis, complete names, badges and Shelved grayscale. Use the same rule in the editor. The original hard 15rem transition could lose about 50 px of caption room as width increased. **Depends on** WS-14 and WS-17.

### WS-19D · Compact sparse and empty states — new alternative approved

Unoccupied slots are legitimate capacity. Preserve one horizontal row with Resources open and two column-major rows when closed. Keep stable Resources placement **within each disclosure state** as counts change. Never stretch a solitary card or move the divider up to follow it. Keep the existing named dashed empty treatment and remove overflow cues when there is no travel. Supersedes WS-19A–C. **Depends on** WS-09, WS-14 and WS-17.

### WS-20B · Expanded anchor — approved with clarification

Top-align Projects in row order. Keep Resources bottom-anchored and independent from vertical Project scrolling. Preserve partial rows, spare capacity and the allocated 8 px boundary. At maximum scroll with genuine overflow, the last real row must finish 8 px above the rule. A sparse last face can be farther away. This resolves the original conflict with C2. **Depends on** WS-08, WS-09, WS-18 and WS-19.

## 2 · Project status

### WS-02 · Shared family, local use — approved

Extend the shared segmented choice family with one secondary appearance. Initially only Project status in both Workspaces presentations opts in. Keep the other joined groups and accent-selected primary navigation unchanged. The secondary filter must not compete with navigation. **Governs** WS-10–12.

### WS-10 · Neutral persistent selection — replacement approved

Use a contrasting neutral selected surface, neutral labels with stronger selected emphasis, a rectangular outer container and subtly rounded inner segments. **No resting accent fill, text or edge**, including a neighbor's seam. Use theme roles, retain distinguishable hover and momentary press, and preserve accessible keyboard focus. Selection persists after blur. Neither old accent-framed option is current. Exact role mapping and inner radius are visual calibration work. **Depends on** WS-02.

### WS-11 · Equal segments and targets — revised and approved

Retain Active / Future / Shelved and their counts. Use equal widths based on the widest complete label, allowing for stronger text and frame geometry. Keep native buttons, the shared group and the existing Tab, Space and Enter behavior. Size within WS-13's row with a shared accessible floor. No separate selector height setting. **Depends on** WS-02 and WS-10.

### WS-12 · Genuine centering under pressure — approved

Center on the entire section independently of Projects. When that fails, move the intact selector to its own centered line **above** the Projects subtitle. Keep the subtitle adjacent to its cards. Preserve focus and reveal a choice locally if even a full line is insufficient. No premature clipping or side shift. **Depends on** WS-11. WS-13 consumes the resulting line count.

## 3 · Browsing, reordering and vertical reach

WS-03–07 are replacement decisions. The prototype study remains historical evidence. Do not add edge-hover browsing, hover dwell, a hover speed curve, continued travel after release or permanent arrows.

### WS-03 · Direct horizontal browsing — replacement approved

Ordinary primary drag pans an overflowing horizontal collection by the pointer displacement. Release stops immediately. A normal click opens the workspace. This applies to compact Projects in either disclosure, and Resources wherever shown. Expanded Projects scroll vertically as before. No vertical grab scrolling or new mode. Ordinary gestures never reorder. **Governs** WS-04–07.

### WS-04 · Wheel routing — replacement approved, including R1

Ordinary wheel input over horizontal overflow scrolls that collection horizontally. Preserve native horizontal trackpad input, Shift+wheel, keyboard access and ordinary vertical scrolling outside these strips. Keep zoom and unrelated shortcuts intact. Transfer only unconsumed vertical distance through scrollable ancestors. **Depends on** WS-03 and WS-08.

### WS-05 · Reduced motion and gesture ownership — replacement approved

Direct drag remains available under effective Reduced Motion. Preserve immediate pointer tracking, capture cancellation, focus and native activation. Never depend on decorative motion for scrolling, ordering or saving. No inertia, autonomous browsing or conversion from browsing to reorder mid-gesture. **Depends on** WS-03.

### WS-06 · Directional shading — replacement approved

Hide horizontal bars and reclaim their reservations. Subtle stationary edge shading indicates only directions with more content. It must not intercept input or obscure focus, names, icons or contextual indicators. No permanent directional buttons or drag handles. **Depends on** WS-03–05.

### WS-07 · Resource parity and Project reorder — revised scope approved

Resources share horizontal browsing in both presentations, always in their fixed order. Only Projects can reorder. Preserve Custom-only eligibility, status and Plan-tier constraints, keyboard reorder, menu access, cancellation and once-only persistence. The pointer gesture is **Alt/Option + primary drag** in compact and expanded Projects. Explain it through an existing instruction or menu. No dedicated reorder mode. Modifier details are in R2. **Depends on** WS-03 and WS-05.

### WS-08A · Genuine vertical scrolling — approved

Eliminate incidental outer overflow in ordinary compact Workspaces. Keep thin native vertical scrolling with stable expanded Project gutter, and thin local access to genuine exceptions including notices and extra folders. Preserve page access. No global scrollbar change. **Constrains** WS-04, WS-14 and WS-20.

## 4 · Final approvals

- **R1 · Approved.** Route only unconsumed vertical input to actual scrollable ancestors, nearest first. Preserve native horizontal and shifted input. Never apply the same input twice. See the 120 → 30 + 20 + 70 check in B4.
- **R2 · Approved.** Latch Alt on Windows or Option on macOS at primary pointer-down. Modified clicks and unsuccessful modified drags never open a Project. Retain all eligibility checks and keyboard access. Report platform conflicts to Product before considering another chord.
- **R3 · Approved scoped exception.** Only in expanded Workspaces, borrow available trailing padding for the measured scrollbar when it restores at least one full column while preserving card dimensions, alignment, focus clearance and outer frame. Otherwise keep ordinary placement.

The initial displacement threshold, exact shade strength, neutral paint and fractional snapping remain verification and calibration tasks within this direction. Re-escalate only if a measured constraint requires a change in behavior, accessibility or approved geometry. See the [batch acceptance checks](../implementation-plan.md).
