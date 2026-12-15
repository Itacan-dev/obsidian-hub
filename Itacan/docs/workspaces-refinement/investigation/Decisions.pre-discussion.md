> **Historical discussion only · 13 December 2026.** The options, approvals requested, sketches and recommendations below have been superseded. Use the [current register](Decisions.md). The original text follows unchanged.

# Workspaces · product decision register

**13 December 2026 · Open for Product review · 20 pending decisions**  
[Investigation and source map](README.md) · [Home baseline](evidence/home-row.png) · [Prototype replay](evidence/prototype.json) · [Standalone input](evidence/interaction.json)

Use this file to record approval. Each question is independently decidable. Option A is recommended for each question. Record the chosen letter or replacement wording, date and conditions under that ID. A recommendation, illustration or calculation grants no implementation authority. If a parent choice changes, revisit the dependent numbers before treating them as approved.

## Fixed by the brief

- **A1** Retain Active / Future / Shelved, visible counts, rectangular joined containment and centering across the full section independently of Projects. Make it smaller and quieter with a subtler persistent selection. Specific dimensions and state paint are open.
- **A2** Actual neighboring Project face boundaries must be **8 px** apart on both axes. Resource faces also **8 px** apart. Last Project row to the top of the Resource separator **8 px** with Resources open or closed. Reinvest recovered card space in the cards. A declared gap alone is insufficient.
- **Direction** Shorter panel, larger usable Projects, closer subtitles, accessible overflow. Product prefers **edge-hover over a visible horizontal Project scrollbar**. The mechanism and safeguards below are pending. Vertical scrolling is independent.

**Existing protections.** Unless a choice expressly changes them, retain the dashboard frame and main header, fixed Resource order and complete names, status counts, sorting, Plan/Oath meaning, Custom-only tier reorder, native activation and focus, disclosure continuity and live expansion. Keep ordinary layout stable across filters. No redesign of Progress, the document desk, menus or global themes.

**Reading the options.** “Follows” uses an approved rule. “Extends” needs approval for additional scope or meaning. “Exception” departs only in the named consumer. “Changes” replaces an approved rule in the stated scope. “New” establishes behavior without an existing mandate. The [registry](../../ui-conventions.md) governs shared families, [E1–E4 and C2](../../phase-5/reconciliation/product-specification.md) govern collections and [Phase 6.1b](../../phase-6/implementation-6-1b/README.md) protects the later dimensions. All sizes below are CSS px. Values marked as estimates are design arithmetic, without production styling trials.

| Discussion order | Decisions |
| --- | --- |
| Scope | WS-01 dashboard allocation · WS-02 selector family |
| Browsing | WS-03 Projects · WS-04 activation · WS-05 reduction · WS-06 cues · WS-07 Resources · WS-08 vertical |
| Visual detail | WS-09 moving faces · WS-10 selected paint · WS-11 control size · WS-12 collision · WS-13 headings |
| Card allocation | WS-14 columns · WS-15 artwork threshold · WS-16 height · WS-17 division · WS-18 expanded and preview |
| Sparse content | WS-19 compact · WS-20 expanded |

## I · Scope before dimensions

### WS-01 · Which panels become shorter?

**Pending approval · Independent.** Workspaces and Progress share the 460 lower track. All three full dashboards share it and a 376 upper track, currently 84 shorter. Expanded height is their sum plus a 12/9 gap. SPACE-04/07 and E2.2 require coordination. Phase 6.3c approved these reference heights and earlier direction favored equal adjustments.

| If lower becomes 434 | Consequence at ordinary Comfortable width |
| --- | --- |
| **A · Change the shared lower track only** | 376 / 434. Keeps upper capacity and cross-dashboard alignment. Changes the 84 difference and earlier equal-delta policy. Progress, spanning Files and all expanded dashboard surfaces lose 26 px. |
| B · Recalibrate both equally | 350 / 434. Follows the coordinated delta and changes both reference heights. Also costs 26 in Calendar, Plan and Tasks, and 52 in Files and expansion. |
| C · Home exception | 376 / 434 on Home alone. Protects full Project/Resource geometry. Breaks matching outer bounds and still reduces Home Progress and every Home expansion. |

**Recommend A.** The shortfall comes from collection spacing. Preserve working space above and matching dashboards. A 1440-wide rolling Progress cell would fall from 62.61 to about 61.24. At 1920 it would fall from 66.44 to 61.24. The desk is independent. A shorter Workspaces box alone would leave a hole next to Progress.

### WS-02 · Is quiet selection a shared change?

**Pending approval · Independent.** SEL-01/03/05 currently mark modes by saturated fill, on-accent ink and on-accent focus. ARCH-01/05/06 and SEL-09 require an explicit owner. This is a persistent status filter beside a subtitle. A generic quiet command does not express its selected state.

- **A · Scoped variation.** Extend the shared choice family with a restrained appearance requested only by Project status in both presentations. Retain the single factory, keyboard behavior and joined geometry. Isolates risk and leaves two approved treatments to maintain.
- **B · General refinement.** Change default selection for all seven actual joined groups. Gives uniform emphasis, but also quiets Plan item type, History, Statistics range, Oath duration, task importance and clearable report ratings. Each needs validation. Routes, primary actions, menu checks, object stripes and tabs have separate owners.
- **C · Local exception.** Approve a Home-only mapping of the shared state roles. Smallest scope, but risks drifting seams, held paint and focus. Revisit at the next equivalent consumer.

**Recommend A.** The supporting filter has a specific hierarchy problem. There is no equivalent evidence against the other six. Do not edit global accent values. WS-10 and WS-11 cover paint and size separately.

## II · Horizontal browsing and vertical scrolling

### WS-03 · Should compact Projects scroll on edge-hover?

**Pending approval · Independent.** Four Future cards produce 295 px travel at 1440. Three Active already overflow by 71 at 700. Windows measured 15 px normal and 10 thin, both larger than A2's 8 px above the rule. [Prototype](README.md#5--edge-hover-scrolling) ordinary hover is horizontal and mouse-only. Standalone currently scrolls on edge contact only while dragging.

- **A · Edge-hover with independent access.** New Home browsing behavior in one- and two-row compact Projects, all sorts and statuses, only on true overflow. Hide the horizontal bar and remove its 16 px reservation. Keep native horizontal deltas, Shift+wheel, Tab reveal and WS-06 cues. Gains height and follows Product preference, with unintended activation risk.
- **B · Explicit stepping only.** New previous/next commands plus native input, same reclaimed height. Predictable targets and no automatic travel, but repeated actions for long lists and less continuity with the prototype.
- **C · Retain a visible handle elsewhere.** New local slim scrubber in the Projects heading area, separate from the gap. Direct long jumps and familiar drag, at the cost of competing with the centered selector and possibly another row. Ordinary thin below the cards cannot meet A2.

**Recommend A.** Do not map ordinary vertical-wheel input to horizontal travel. It moved the page by 108 in testing. No effect on vertical Projects, other carousels or Resources unless WS-07 opts in.

### WS-04 · How deliberate and fast should hover be?

**Pending approval · Depends on WS-03A.** Prototype speed rises quadratically toward the edge. The 96 px region extends well beyond the visible 42 px cue. At 620 wide, both edges cover 31% of the rail. In replay, 12 px from the edge moved 275 px in 382 ms and another 275 without pointer movement. At 72 px from the edge the same interval produced just 1 px in 382 ms at high refresh.

| Choice | Edge region per side · engagement · maximum | Effect and convention impact |
| --- | --- | --- |
| **A · Deliberate** | Lesser of 48 or 22% · 200 ms continuous dwell · 600 px/s | New gesture threshold, explicit MOTION-02/03 clarification. About one 292 px pitch in 0.49 s at peak after dwell. Less drift while aiming, slower long traversal. |
| B · Prototype | Lesser of 96 or 22% · immediate · ~960 px/s | New browsing rule with immediate response. About 0.30 s per pitch. Easy to find, may move a card while reaching for its menu. |
| C · Narrow and immediate | Lesser of 32 or 15% · immediate · 480 px/s | New local mapping following immediate feedback. Reduced exposure, harder to aim, about 0.61 s per pitch. |

**Recommend A.** Retain proportional acceleration, immediate stop and no coasting. Start on real mouse entry or movement only. Reversing sides requires a new engagement. A dwell would gate the gesture, never delay a click. Keep current drag behavior separate, including its 7 px pickup, 48 px maximum zone and center-crossing order. No change to other draggable collections.

### WS-05 · What happens under Reduced motion?

**Pending approval · Depends on WS-03A. Coordinate the alternative access in WS-06.** The isolated prototype handler still moved 262 px in 350 ms with reduction requested. MOTION-01 suppresses optional motion, MOTION-03 protects direct drag. Stationary-pointer browsing has no explicit standalone classification.

- **A · Suppress automatic hover travel under effective reduction.** Extend MOTION-01 locally. Stop an active loop immediately on a live change. Keep immediate one-step commands, Tab reveal, native scrolling and drag. More predictable, but a different browsing gesture is needed.
- **B · Treat sustained hover as direct manipulation.** Explicitly extend MOTION-03 to continue the chosen speed without fades or inertia. Same mouse workflow in both preferences, but reading can still be interrupted without a held button.

**Recommend A.** Effective reduction includes System with OS reduction and explicit Reduced. Re-enabling must wait for fresh input. Neither choice should change native wheel behavior or the global preference.

### WS-06 · What shows that more cards are available?

**Pending approval · Depends on WS-03.** Three full columns can conceal a fourth without any clipped card. The prototype's muted gradient chevrons are pointer-transparent and hidden from assistive technology. They look clickable but can open the underlying card. ICON and BUTTON require actual commands to have independent names, targets and keyboard access.

- **A · Named controls in the trailing heading space.** New local pair of quiet previous/next controls only on overflow, 24 px minimum targets with 14 px semantic chevrons. Move one column including both rows, clamp at each end, show unavailable directions disabled. Keep focus stable and Tab to individual cards. Add a restrained static edge fade on available sides, clear of badges and focus. Discoverable without sacrificing width. Costs heading room and Tab stops.
- **B · Prototype-like passive cues.** Extend Home with a static 42 px edge gradient and directional glyph, pointer-transparent. Fewer controls, more room, weaker click affordance. Requires separate direct access under reduction or no hover, e.g. show A's buttons in those cases. A 140 ms fade would need an extra motion exception and is excluded here.
- **C · Interactive edge buttons.** New quiet 24 px side targets that step one column. Action and direction coincide. Overlay risks blocking clicks, focus or drag. Reserving external side lanes instead costs up to 48 px, about 16 per Project column.

**Recommend A.** Follows existing target and icon roles. Keep left-only, right-only, both and neither states truthful. Stop hover on intent to click or use keys. No new application-wide strip convention. If new icon intents are needed, only their catalogue entries need adding.

### WS-07 · How do Resources overflow horizontally?

**Pending approval · Depends on WS-06 and informs WS-16.** Four permanent destinations must keep their full single-line names and equal square artwork. The 8 px gaps should eliminate a 5 px overflow at 1366 but leave roughly 114 at 1160. The prototype uses thin scrolling here, without hover.

- **A · Explicit step commands with native scrolling.** Extend WS-06's quiet pattern to the Resources heading before the disclosure only when needed. Step one Resource. Reclaim the fixed 16 px, avoid automatic motion, maintain mouse and keyboard access in both modes. Adds small controls near the disclosure.
- **B · Thin native scrollbar.** Follows the local desk precedent and prototype. Direct scrub with no added heading controls, but still visible. Keeping a stable 10 px lane on this machine adds 10 px to the open budget or subtracts 10 from a card. Actual platform thickness may vary.
- **C · Match Project hover and fallback.** Extend the new interaction to this horizontal strip even in expanded Workspaces. Consistent browsing, but the four fixed items rarely need continuous motion and accidental activation area doubles.

**Recommend A.** Keep disclosure trailing, expose the last card without reducing names, and never steer expanded vertical Projects from the Resource lane. No changes to Resource dashboards or their library identities.

### WS-08 · Which vertical bars should remain?

**Pending approval · Independent of horizontal mechanism.** The closed Comfortable panel needs 462 in 460. Correct this budget in every option. Expanded 26-project content genuinely needs 516 px travel. Extra-folder content produced 16–89 px compact travel. The page has a separate owner. Stable gutters and local keyboard reveal follow SPACE-04/05.

- **A · Thin native, stable expanded width.** Scoped use of the desk precedent on genuine expanded overflow and exceptional local content. Keep a stable expanded gutter even for sparse content. About 5 px narrower on this machine, little reflow, smaller drag target. No ordinary outer bar.
- **B · System width.** Follows current expanded behavior. Easiest handle to grab, still prominent. Removing the accidental outer bar alone recovers 15 px in compact closed mode.
- **C · Thin, on-demand gutter.** Scoped exception to expanded stability. Reclaims around 10 px while sparse, then moves columns or crosses an artwork breakpoint when content starts overflowing.

**Recommend A.** Keep reachable fallback scrolling for extra folders and notices and retain the expanded details cap. Do not hide vertical scrolling or change page, Files, Tasks or Progress bars. Validate overlay and high-contrast settings separately.

## III · Visible edges, selector and headings

### WS-09 · Should hover move a card boundary?

**Pending approval · Independent.** A2 fixes the real face gap. E3 approved a Project hover exception. A measured 1.015× hover changed a 16 px gap to 13.91 and brought the lower edge 1.04 closer to the rule. Applied unchanged to a 284 px card with 8 px spacing, the adjacent gap falls to about 5.87. Resources lift by 2. A moving edge may also compete with edge-hover.

- **A · Fixed faces through hover and focus.** Change the scoped hover allowance. Preserve the indicator border, remove scale, lift and exterior shadow, keep the focus outline legible. Exact geometry while pointing, weaker physical pickup signal. The drag proxy and transition frames may move, with resting slots still 8 apart.
- **B · Measure A2 at rest only.** Explicitly clarify a transient exception and keep E3. Stronger familiar hover, uneven distances during browsing, potential clipping at edges. Reduced already suppresses transforms.

**Recommend A.** Preserve Custom drag feedback, keyboard focus and Plan/Oath status. This choice affects neither ordinary buttons nor other card families. Verify hover remains perceptible on an already accent-framed Plan card.

### WS-10 · Which quiet selection treatment?

**Pending approval · Depends on WS-02.** SEL-03/05 currently use solid accent and white focus. Across both Classic themes and five accent settings, accent text on tint measured 5.94–8.74∶1, indicator against tint 4.71–7.79, focus 5.75–6.21. Tint versus ordinary surface is only 1.03–1.17. A tint alone would be hard to distinguish from an adjacent hover.

![Schematic comparison of current filled and proposed framed selections in both Classic themes](evidence/choices.svg)

| Resting selected face | Hover and hold | Consequence |
| --- | --- | --- |
| **A · Tint + accent text + single indicator frame** | Retain tint and frame, use normal strong ink for selected hover and held. Other hovered segments keep their ordinary tint and accent text without the full frame. | Extends SEL-01's filled identity, changes SEL-03/05 mapping. Selected remains bounded while another segment is hovered. The tint is subtle in Dark. |
| B · Neutral button + accent text + indicator frame | Add tint for selected hover and hold, frame remains | Quieter still. Exception to the filled distinction as well as paint. Higher reliance on the 1 px outline. |

**Recommend A.** In both options keep independent hover/held roles, immediate response, selected state through blur, and a distinct 2 px inset focus ring in the theme focus color instead of white on pale fills. Maintain one physical seam, square joins, 6 px outer corners and native semantics. Recheck neighboring hover, selected focus and contrast in each accent. Only WS-02B would apply these choices to other groups.

### WS-11 · How large should the selector be?

**Pending approval · Depends on WS-02.** Current 257.08 × 36 uses 600 13/18.2 at Standard, scalable control type, 6 × 12 padding, natural widths 81.77/83.70/91.61 and 1 px seams. Extra large reaches 304.75 × 37.05. Keep typography and counts. Estimates assume the 3/4/0 labels and preserved seam compensation.

- **A · 30 minimum, 2 × 8 padding, intrinsic widths.** ~233 × 30 Standard and ~281 × 30 Extra large. Extends SPACE-03 with an intermediate local floor. Saves 6 px high and 24 wide, preserves target height and natural ordering. Different from ordinary and compact floors.
- **B · Existing compact target.** 24 minimum, 2 × 8, intrinsic. Follows the compact recipe, extends its use to joined choices. ~233 × 24.2 rising to 29.05. Greatest saving, tighter pointer targets and more variation with text.
- **C · Equal segments at 30 minimum.** Same padding as A, about 3 × 83.61 = 250.83 wide. Local allocation follows the Oath precedent. Balanced widths, less horizontal saving and earlier collision with counts.

**Recommend A.** Preserve growth when labels require more room. Feature allocation remains local even if paint changes globally. Do not shrink command text, button family defaults or the main header.

### WS-12 · How should true centering survive a collision?

**Pending approval · Depends on WS-06 and WS-11.** Current B3 protects Projects first. At 680 requested content width and 150% Electron zoom with Extra large text, the group moved 31.91 px right and needed 17.33 px local reveal. The two sides must each accommodate the wider of the title or any end controls, plus clearance.

- **A · Centered second line at actual collision.** Extend the B1 stacked-header precedent to B3. Put the entire group on its own centered line **above** the Projects subtitle and any end buttons. Keep the subtitle nearest its cards. If even full width fails, scroll only that group with immediate focus reveal. Costs one row at constrained sizes.
- **B · Symmetric clipped center.** Clarify B3 by reserving equal flanks even when only part of the group fits. Keeps one line and exact center of the viewport, but obscures counts sooner and can add a third horizontal scroll region. Needs local keyboard reveal.

**Recommend A.** Use the existing 52 px narrow allowance where available, verify actual fit even outside 36em and account for any genuine extra height in the coordinated budget. No global heading change. Do not recenter on leftover space or let status counts shift neighboring panels.

### WS-13 · How close should the subtitles sit?

**Pending approval · Depends on WS-11/12.** Projects and Resources line boxes currently finish 19.56 and 13.56 above their faces. Raw margins are only 8. SPACE-02 protects the main 1 + 14 frame. The internal rule has 12/8 below it today. A2 only fixes the other side of that line.

- **A · Shared 8 px optical layout target.** Bottom-align each subtitle line box with its control row, then leave 8 to the first face, including any focus clearance. Leave 8 below the internal rule before the Resources row in both densities. Keep 18 from outer frame to side faces and bottom Resource face (15 + 3), 15 below the closed disclosure. Extends a specific section rhythm using SPACE-01. Removes the density difference locally and places text a little lower than adjacent controls.
- **B · Center on the controls.** Keep vertical centering, 4 from row bottom to face and existing 12/8 below the rule. Follows the existing heading relation with tighter local spacing. With 30/24 rows and 18.9 text, actual gaps are 9.55 and 6.55. Easier alignment with commands, less even spacing and less focus clearance.

**Recommend A.** Measure the text line boundary and include the actual gallery inset once. Leave the protected main rule and other section headings unchanged. Ink edges will vary with font. Check both densities and large text.

## IV · Card capacity and height

### WS-14 · Should spare columns enlarge sparse cards?

**Pending approval · Independent.** At 1440 the usable compact face area is 867.33 wide. Three current Projects are 278.44 each. The 8 px rule permits 283.78. One full-width 138-high face would be 6.29 times as wide as tall. E4 keeps one row open, two down each column when closed, and up to four across in expanded row order.

- **A · Stable slots.** Follow E4, fixed three-column target compact and four expanded at ordinary widths, 14.5rem minimum, fewer expanded columns as required. Always divide all recovered space among the target slots. Keep one or two Projects start-aligned at the same width as three. Predictable art and positions. Empty columns remain visible.
- **B · Capped sparse growth.** Extend E4. Grow only occupied compact columns to at most 1.25 × normal width, about 355 here. More usable area for sparse lists, with crop and title reflow each time a category fills or empties. Expanded remains stable.
- **C · Two larger compact columns.** Change the local baseline. About 430 × 159 each at 1440, with earlier scrolling for three Active Projects and potentially very wide art at the cap. More prominence at the expense of scanning.

**Recommend A.** No new gaps. The three compact slots each recover 5.33 px, four Resources each recover 6, four expanded Projects each recover 6 before gutter changes. At text-dependent floors the gain instead reveals more of the next card or removes overflow. No change to preview width or other dashboards.

### WS-15 · What protects captions as cards get wider?

**Pending approval · Depends on WS-14.** At 1195 → 1196 viewport width, a 0.20 px wider Project switched from 33.6% to 56% art and lost about 50 px of caption. New gaps shift that switch. E1 and Phase 6.1b approve 56% coverage, 30% cut and the common preview. TYPO-08 requires access to full names.

- **A · Protect a text lane.** Extend the narrow-card exception. Keep 56% at ordinary widths and 30% cut, but reduce art progressively toward 33.6% when needed to preserve **6.5rem of usable title width** after padding (97.5 at Standard). At 225 with 2 px frames combined and 20 px inline padding, art would be about 47.3%. Avoids a sudden loss, changes cropping around the threshold. Approve the lane as a trial value.
- **B · Keep the approved switch.** Follow the existing 15rem breakpoint and exact image balance. Stronger art at some widths and minimal change, but visible line-count jumps remain.
- **C · Smaller fixed normal artwork.** Recalibrate E1 generally, e.g. 50% instead of 56%. Adds roughly 17 px text at a 284 px face but changes the established composition everywhere and keeps a discontinuity if the narrow rule survives.

**Recommend A.** Preserve centered cover crop, natural word wrapping, whole-line clamps, category ellipsis, complete accessible names, markers and Shelved grayscale. Use the same rule in expanded Workspaces and the category editor. No Resource art changes.

### WS-16 · How short should the ordinary lower row be?

**Pending approval · Depends on WS-01, WS-03, WS-07, WS-11 and WS-13.** The following model uses their A options. Existing 52 to the main header end, 30 group, 8 before Projects, 8 to divider, 1 rule, 8 below, 24 Resources row. Add 8 before Resource faces and 18 bottom when open, or 8 between Project rows and 15 bottom when closed. No reserved horizontal scrollbar. Thus **open = 157 + P + R** and **closed = 154 + 2P**. This assumes a populated, unstacked layout.

| Choice | Lower height | Open Project with R = 118 | Each closed Project | Estimated rolling cell at 1440 / 1920 | Comfortable combined height if WS-01A |
| --- | ---: | ---: | ---: | ---: | ---: |
| Current measured | 460 | 138 | 138 with 2 px overflow | 62.61 / 66.44 | 848 |
| **A · Balanced** | **434** | **159** | **140** | **61.24 / 61.24** | **822** |
| B · More card height | 442 | 167 | 144 | 62.61 / 62.84 | 830 |
| C · Stronger reduction | 422 | 147 | 134 | 58.84 / 58.84 | 810 |

**Recommend A.** Each option recalibrates the approved 376/460 pair in WS-01's chosen scope. A saves 26 without reducing either Project height, B preserves more Progress and a taller open image at the cost of 8 px, C shrinks closed Projects despite widening them. At 434 with 283.78 px width the open ratio is 1.78 and closed 2.03. At the 217.5 floor it becomes 1.37 and 1.55. Keep density, additional folders and collision fallbacks separate from this reference. A thin Resource lane would deduct its actual height from the open figures or require a taller row.

### WS-17 · Which cards receive the open-state surplus?

**Pending approval · Depends on WS-16.** At 434, two closed Projects can each be 140 high. With Resources open, 277 px remain for both card types together. Equal Project heights across disclosure would push Resources to 137. E2 keeps square artwork and equal insets.

- **A · Give Projects the surplus.** 159/118 open, 140 closed. Scoped change to the single Project height. Largest useful Project and no increase to Resource scroll thresholds. Artwork and visible title lines may change on disclosure.
- **B · One Project height.** 140/137 open, 140 closed. Retains consistent Projects but changes the approved Resource height. Adds about 38 px to minimum four-card width through equal insets, exceeding the 24 px recovered horizontally.
- **C · Split the surplus.** 150/127 open, 140 closed. Recalibrates both families. Less dramatic reflow, but adds about 18 px to the minimum strip width and gives up 9 px of open Project height.

**Recommend A.** Stable within a given state, independent of status counts. Use actual height for title clamping. Changing the shared height directly would also enlarge dashboard tracks and the editor preview. Preserve the chosen track budget.

### WS-18 · What should expansion and category preview match?

**Pending approval · Depends on WS-15–17.** E1 and MOTION-04 require the same live face. C2 allows partially visible rows. The category editor has a 19rem preview cap. These requirements do not determine which newly proposed height should represent that face.

- **A · Match the denser height.** At the recommended budget use 140 for all expanded rows and the preview. Extend the shared face with a stable representative height. Preserves more rows and previews the tighter caption constraint. Open compact cards change height on expansion.
- **B · Match each disclosure.** 159 expanded open and 140 closed, preview 159 as the default. Preserves vertical continuity on expansion but changes row pitch on disclosure, risking scroll jumps and a more optimistic preview.
- **C · Retain 138 outside compact.** Explicit local variation. Protects existing expanded and editor calibration, but creates a third dimension and inconsistent clamp thresholds.

**Recommend A.** Recheck first-visible-card anchoring, separate offsets, drag centers, continuous close, title clamping and both entry points to category editing. No changes to the Settings window frame or category data.

## V · Where the last row actually ends

### WS-19 · What happens to one or zero compact Projects?

**Pending approval · Depends on WS-14 and WS-17.** With Resources closed a [single Project](evidence/single-closed.png) ends **173** above the divider. The second row is empty. With two or more, the last occupied row is the second. Stable neighboring panels are required. The 8 px rule refers to the actual last row.

- **A · Move the closed divider and disclosure up.** Use the ordinary open-state Project height for a solitary card, followed by 8 px and the rule. Keep the outside frame stable. The example ends at y 249 with the rule at 257. Blank space is below the collapsed section. A local single-card exception to two-row allocation, with a moving disclosure when counts change.
- **B · Enlarge a solitary card vertically.** Extend E4 to span both rows. At 434 the card becomes 288 high by about 284 wide. The rule remains in its normal closed position, but the near-square crop and large text area diverge sharply from peers.
- **C · Keep normal closed height and move the divider.** One 140-high card and rule at y 238. Less resizing versus a two-card closed list, more unused room below and a shorter card on collapse. Local variation.

**Recommend A.** For zero Projects retain one named dashed empty block in the allocated region, including the full two-row allocation when closed. No fictional card edge exists. No arrows or hover. The ordinary open Resource position remains stable across zero, one and many. No other panel moves.

### WS-20 · Which edge governs sparse expanded content?

**Pending approval · Depends on WS-18 and WS-19.** In [expanded Workspaces](evidence/expanded.png), three Projects end 410.5 above the fixed rule. With 26, the viewport may cut a row and the [scrolled end](evidence/many-expanded-end.png) leaves 2.5. Fixed-height cards aligned to the top, permanent bottom pinning and exactly 8 after the last actual row cannot all hold on a sparse grid. This is a concrete conflict between A2 and C2/E4.

- **A · Follow the last actual row while sparse.** Change C2 only when content fits. Move the entire Resources section (or closed heading) up to 8 after the last row. Keep spare space below the section. With overflow, keep Resources fixed and provide 8 at the end of scrolling. Preserves A2, gives up a constant Resource location across filters.
- **B · Preserve the expanded bottom anchor.** Keep C2. Make an explicit exception to A2 for sparse expanded sets only. Maintain 8 after the last actual row at scroll end when overflowing. Stable target, but the large sparse void remains. This needs explicit permission to narrow A2.
- **C · Bottom-align sparse Projects.** Preserve pinning and A2 by moving the cards down. Breaks proximity to Projects, makes first-card location count-dependent and wastes space above. Exception to the existing start alignment.

**Recommend A.** Preserve partial rows, no forced stretching and independent scroll. When the last row is offscreen, it has no visible edge to measure. Keep an 8 px clear band between the clipped viewport and rule, then measure from the last real face once at the end, without double padding. Keep the empty message as the content reference when there are no cards. Verify the pinned-end transition calculation and status changes. No change to other expansion destinations.

## Review closeout

Approval should state any departures from the recommended letters, especially the scope of dashboard sizing, hover and selection changes. The example numbers form one internally consistent package under the A choices. Rebalance the two height equations if a different control, clearance or scrollbar is selected. If WS-03B/C is chosen, WS-04 and WS-05 can be marked inapplicable to Projects. Revisit them if WS-07C is selected.

For the later implementation, verify visible edges, directional access, restored positions, no reorder during browsing, no click under a drifting pointer, effective motion reduction, both Classic themes, typography, display scaling and all affected dashboard and group consumers. Record any approved convention amendment at its owner in that later phase. This register authorizes no changes by itself.
