# Workspaces · layout investigation

**13 December 2026 · Standalone Itacan · Investigation only**  
[Product decisions](Decisions.md) · [Measured geometry](evidence/geometry.json) · [Input and state traces](evidence/interaction.json) · [Boundary checks](evidence/supplement.json)

**The limiting case is two rows with Resources closed.** At 1440 × 1000 the open layout finishes with 38 px below its Resource faces. Closing it asks for 462 px inside a 460 px frame. Windows then allocates a 15 px scrollbar for just 2 px of travel, narrows every Project by 5 px and shifts the status group left. The two horizontal lanes also reserve space when empty. Reclaim those allowances before sizing the cards. Shrinking the panel in isolation would increase overflow.

![Home in the populated Classic Dark library. Workspaces and Progress align on the bottom row.](evidence/home-row.png)

The refinement brief approves a quieter, smaller, fully centered rectangular Active / Future / Shelved group with counts and **8 px visible distances** between neighboring faces on both axes, between Resources and from the last Project row to the divider in either disclosure state. Those requirements supersede the corresponding local gaps. A specific panel height, revised convention scope, overflow treatment and precise control appearance remain open. No application or convention changes are part of this investigation.

## 1 · What owns the rectangle

[Home composition](../../../renderer/home/home.js) appends Calendar, Plan, Tasks, Workspaces and Progress in that order. [Shared layout](../../../renderer/ui/shared.css) owns the canvas and both tracks. [Home CSS](../../../renderer/home/home.css) spans Workspaces across two columns above the single-column breakpoint. [Full workspaces](../../../renderer/workspace/workspace.css) place Files, Tasks and Progress in the same tracks. [Expansion CSS](../../../renderer/ui/panel-expansion.css) sizes **every** expanded dashboard destination from the same pair.

- [Window creation](../../../main/app.cjs) requests 1160 × 800 before saved geometry, minimum 680 × 480 **outer**. The renderer can be smaller. The page scrolls in `#view` above the bottom bar (45 px in the ordinary run, grows if wrapped). A stable 15 px page gutter was present on this Windows display.
- At ordinary zoom, available dashboard width **D** is capped at 1700 after subtracting that gutter and twice `clamp(16px, 2.5vw, 32px)`. The 275 px minimum cover, navigation, greeting and context, search and panel margins precede the grid. The search-to-grid and both grid gaps share **g = 12** Comfortable or **9** Compact. Screen height determines the visible portion. It does not divide the remaining window height among panels.
- Above 1000 px of **D**, Workspaces width is `(2D − g)/3`. Progress has `(D − 2g)/3`. At 701–1000 (strictly above 700), Workspaces takes the full width, with Progress in the first column below it. Tasks has a vacant peer slot above. At ≤700 all five stack. No independent Workspaces width clamp exists.
- **Lower L** = Project height (138 + growth) + Resource height (118) + 204 + positive Project growth again + wrapped-header allowance. **Upper U** = L − 84. The allowance is normally zero and rises by 52 at dashboard width ≤36em. Default **376 / 460**. Increasing Project growth by 12 adds **24 to both**, even with Resources open. Increasing Resource height by 12 adds **12 to both**, even with it closed. The 204 is a shared allowance, not a measured sum of current internals.
- Compact grid heights are U + L + g, 2U + 2L + 3g and 3U + 2L + 4g respectively (848, 1708, 2096). Expansion always uses **U + L + g** (848 or 845), even when compact panels stack. The expanded item is positioned over the grid. A shorter shared track therefore also affects other expanded destinations.

**Verified neighbors.** At 1440 both a full Project and a full Resource had 903.33 × 848 Files, 445.66 × 376 Tasks and 445.66 × 460 Progress. Files spans the combined height at ordinary width. See the [direct measurements](evidence/supplement.json) and narrower span rules in [workspace CSS](../../../renderer/workspace/workspace.css). The document desk uses independent rail and pane sizing.

[Rolling Progress](../../../renderer/progress/panel.js) uses the [plot's smaller constraint](../../../renderer/progress/heatmap.css) after its heading, 12 px summary clearance and scalable summary. Six columns, five rows and 8 px gaps give a square side of `max(1, min(68, (width−40)/6, (height−32)/5))`. The 415.66 × 364.20 plot at 1440 yields 62.61 px cells. **Modeled**, a 26 px shorter lower row gives 61.24 px here, 66.44 → 61.24 at 1920 and no change from 47.39 at 1160. Annual Progress instead loses room for its report list. Holding the top row constant would preserve compact Calendar, Plan and Tasks heights. Keeping the current 84 px difference would shrink all three.

## 2 · Actual spacing ledger

Origin is the panel's outer top left. CSS pixels, 1440 × 1000, Standard text, Comfortable, 100%, resting faces. [Active](evidence/active.png) and [Future](evidence/future.png) have identical vertical positions. The latter has a real horizontal scrollbar.

| Visible region | Coordinates or distance | Composition |
| --- | ---: | --- |
| Exterior | 903.33 × 460 | 1 px edge, 14 px sides and bottom, 6 px top. Grid border boxes start at x 15, first faces at 18. Right clearance is also 18 when filled. |
| Header | y 7–52 | 36 px first row, 4 above a 1 px rule at y 47, 4 below. Rule inset 15 from outside. Title 18/22.5, 18 px glyph, 8 px identity gap. Trailing 36 px commands touch, ending 7 from the outside. |
| Projects row | y 52–88 | 36 px selector, 14/18.9 semibold subtitle centered vertically. Two 16 px column gutters. h3 line box ends at 79.44. |
| Projects grid | y 96–256 | 8 px margin then 3 px padding around the faces. 160 = 3 + 138 + 3 + 16 reserved. First face y 99–237. Subtitle line box → face **19.56**, group → face **11**. |
| Internal divider | y 256–257 | **19** from Project face = 3 + 16. One physical line spans the 873.33 px inner width. No added margin above it. |
| Resources row | y 269–293 | 12 below line (8 Compact), 24 high, trailing 32 × 24 quiet disclosure. Shared flex gap 16 is a minimum between peers. Subtitle ends at 290.44. |
| Resources grid | y 301–441 | 8 top margin + 3 inset. Face y 304–422. Subtitle line box → face **13.56**. Grid height 140 = 118 + 6 + 16. |
| Bottom | **38** | 3 + 16 below face inside grid, 4 spare, 14 inset, 1 edge. Compact density increases this to 42 by reducing the clearance below the rule. |

A screen-pixel check of [the original crop](evidence/active.png) found subtitle ink on rows 65–77 and 276–285 (green channel >65 in x 14–89). That leaves roughly **21 and 18 clear pixel rows** before the card tops. Font ink, line boxes and heading containers have different edges. For the cards we measured the actual `.card-face` border boxes, excluding shadow. The declared 16 px gaps really do render as **16 horizontally and vertically**, including Resources. The 3 px pad is at grid edges only. It protects the 2 px external focus outline at +1.

**Closed arithmetic.** [Four Projects](evidence/future-closed.png) use y 99–237 and 253–391. The full grid is 314 = 2 × 138 + 16 + 6 + 16. The divider sits at 410. Required height is 52 + 36 + 8 + 314 + 1 + 12 + 24 + 14 + 1 = **462**. The [single Project](evidence/single-closed.png) ends at 237, leaving **173**, since the empty row is still allocated. Even [zero Projects](evidence/shelved.png) uses the same slot budget. Compact density saves 4, preventing the ordinary 2 px overflow. Extra large raises the group to 37.05 and the Comfortable excess to 3. Merely deleting bottom padding would damage the protected frame.

![Closed Resources. A scrollbar for two pixels of travel consumes the entire right edge.](evidence/future-closed.png)

## 3 · Cards, order and capacity

[Rendering and state](../../../renderer/home/home.js) distinguish **status** (the three filters) from **category** (caption, artwork and optional sort). Active starts selected. Filtering resets Project offsets in both modes. Within a status, saved Custom order is the starting order. Recently accessed, Alphabetical and Category may reorder it. Direct Plan membership, indirect membership and the remainder then take priority in that order. Custom reordering is restricted to the same status and Plan tier. Resource order is Knowledge, Research, Explorations, Inspiration. Preserve Plan indicators, Oath restrictions, enabled actions, full names, disclosure state and focus return.

| Presentation | Placement in reading order | Result at 1440 |
| --- | --- | --- |
| Compact, open | 1 2 3 → 4 … | [3 Active](evidence/active.png) fit. [4 Future](evidence/future.png) add 295 px travel. 26 add 6772. |
| Compact, closed | Top 1 3 5 … / bottom 2 4 6 … | 4 fit in two columns. 26 add 2895 px travel. A single item never fills the unused second row. |
| Expanded, open | 1 2 3 4 / 5 6 7 8 … | [3 items](evidence/expanded.png) keep their slots. [26](evidence/many-expanded.png) make seven rows, 516 px vertical travel. |
| Expanded, closed | Same order, more vertical space | 699.5 px Project viewport instead of 551.5. Travel drops to 368. |
| Empty | One dashed, card-radius message spanning available columns | [Shelved (0)](evidence/shelved.png) uses 867.33 × 138 with 24 px padding, two-row span when closed. [Shelved with a Project](evidence/shelved-image.png) uses grayscale art. |

Let **W** be the strip's usable width after both 3 px pads, the panel insets and any occupied vertical gutters. Compact width = `max(14.5rem, (W − 32)/3)`. One and two items stay at 278.44 × 138 just like three. The approved gaps give `(W − 16)/3` before the minimum, **283.78** or +5.33 here, and +10.33 against the closed state if its outer scrollbar is eliminated. A full single-card fill here would be 867.33 × 138 (6.29∶1). The current width-to-height range at Standard is roughly 1.58–2.56 in compact mode. No fixed aspect ratio.

Expanded uses `auto-fill` with a column floor of the smaller of W and `max(14.5rem, (W − 48)/4)`. Empty tracks remain. With 15 px reserved vertically, W = 1310 at 1440. Each card is 315.5 × 138, increasing to 321.5 with 8 px gaps alone. Narrower widths can fit three, two or one. Replacing just the CSS gap leaves the old subtractions in compact track sizing, expanded column selection and Resource art sizing.

**Project face.** [Card](../../../renderer/home/project-card.js), [art source](../../../renderer/workspace/artwork.js) and [category editor](../../../renderer/home/categories.js) share the face, including a noninteractive preview capped at 19rem. The clipped 1 px, 8 px-radius surface uses 56% of the interior for right-side center-cover art, cut 30% across the image's top. Managed images fall back to the category placeholder. Uncategorized uses a different image. At 1440 the actual art is 154.8 × 136 and the caption 121.63 wide. Its 16/4 inline and 11/11 block padding leave 101.63 text width. Title is bold 16/20.8, then a 4 gap and 12/15 muted single-line category with ellipsis. Available height controls whole-line clamping. The button exposes its full name through `aria-label` and `title`. Visible keyboard disclosure of a truncated title was not established.

At ≤15rem **card width**, the artwork drops to 33.6%. At viewport 1195 → 1196 the card grew 224.94 → 225.14 while the caption fell **148.02 → 98.17**. Thus recovering width can cost readable lines. The threshold scales to 255/285 with text. In [long-name tests](evidence/many-expanded-narrow.png), the 59-character token and 72-character sentence used 83 of 104/125 px at Standard (four lines), 79 of 184/211 at narrow Extra large (three). Narrow artwork, wrapping, badges and the preview require joint inspection.

**Resource face.** Four equal 1fr tracks above minimum content, 118 high. A ResizeObserver measures the widest actual name after fonts or text-size changes. All labels reserve that width plus 8 px per side. One square, centered vertically, uses equal leading, top and bottom insets of (height − side)/2. A 90 px preference yields to the name down to 48 before scrolling. Standard Explorations is about 93.86 wide. Minimum track = (118+48)/2 + 1 + 93.86 + 16 = **193.86**. The strip needs roughly 829.44 including 48 in gaps and 6 padding, or **805.44** with the approved gaps. At 1440, width grows 204.83 → 210.83 and the square can grow 69.94 → 81.94. At 1366 the 5 px overflow should disappear. At 1160 about 114 px should remain. These changes are arithmetic projections.

## 4 · Overflow and input

| Scroll owner | Actual trigger and cost | Consequence |
| --- | --- | --- |
| Page | Stable vertical gutter, long dashboard | Keep page access in short windows. It is separate from local bars. |
| Compact outer panel | `overflow:auto`, 2–3 px excess when closed at Comfortable. [Extra folders](evidence/other.png) at 1160 add 16 px travel with their summary and 89 with details open. | Avoid the former. Preserve access for notices and extra folders. The latter also reduces Project width enough to create 15 px horizontal travel. |
| Compact Projects | Native x auto, y hidden. Required columns × minimum or normal width exceed usable lane. | Scrollbar takes 15 of the **already budgeted 16**, client height 160 → 145. Card height stays fixed. |
| Resources in both views | Independent x auto at protected minimum | Client height 140 → 125. Disappears with disclosure. A permanent 16 px allocation survives even without overflow. |
| Expanded Projects | Outer panel clipped. Only Project area flexes. y auto, x hidden, stable gutter | 15 px width reserved even for one card. [Partial rows](evidence/many-expanded.png) remain visible. At [the end](evidence/many-expanded-end.png) last face → rule measured 2.5 px after fractional scroll rounding, versus 410.5 for three sparse items. Open extra-folder details can make the Resource section itself scroll at a 50% cap. |
| Status group | Intrinsic labels exceed middle track | Horizontal bar adds local height. A separate [focus probe](evidence/supplement.json) revealed the last choice then returned to the first. |

**Input observed in Electron.** [Trace](evidence/interaction.json) at 1160. Vertical wheel −108 over Projects moved page y 518 → 410. Horizontal +120 and Shift+wheel +120 each moved Projects to x 120 from zero. Resources accepted +110 independently. Tab through Future brought card four into view at x 233. Left Arrow scrolled to 193 with focus still on that card. Shift+F10 opened its menu, Escape returned focus. Status change reset only Projects. Native horizontal deltas model trackpad input. Physical inertia, gesture routing and assistive hardware were not tested.

[Expansion](../../../renderer/ui/panel-expansion.js) preserves live cards, clips travel, uses Resources as a pinned endpoint and restores mode-specific offsets. A first expansion with no saved offset maps the first intersecting card. With 26 items, compact x 1460 became expanded y 157, vertical wheel +155 reached 312, then collapse and reopen restored 1460 and 312. Reflow must also preserve disclosure, local context, focus, interruption and Reduced behavior.

**Alternatives.** An inert Chromium scroller measured 15 px ordinary, **10 thin**, zero hidden. Even thin cannot fit inside an 8 px Project-to-rule band without overlap. Thinning suits a real vertical scroller or the independent Resource lane. Removing the paint alone leaves the 16 px reservation, loses a mouse handle and gives no direction cue when the last visible column fits exactly. See the [decision register](Decisions.md) for alternatives that preserve reachability.

## 5 · Edge-hover scrolling

**Finding.** The prototype is a close match for compact Projects in both disclosure states. It already separates browsing, drag and vertical scrolling. Reuse its interaction idea subject to approval. A direct transplant would also carry over an invisible activation area, optional fading and conflicts with keyboard focus.

### Source and replay

[Prototype Home JS](../../../../System/Dashboards/Home/view.js) lines 784–820, 849–856, 1018–1026, 1141–1229, 1582–1604 and 3761. [Prototype CSS](../../../../System/Dashboards/Home/view.css) lines 267–366, 415–429 and 461–498. The [fixture trace](evidence/prototype.json) pins both source hashes. These are design references. Standalone must remain independent of the prototype and its host APIs.

- The rail wraps a real horizontal scroller with hidden native bar. Mouse pointer movement (or missing pointer type) inside either edge sets signed speed, without dwell. With overflow and a stationary pointer the loop continues. No ordinary vertical hover, no expanded browsing by hover, no touch/pen initiation. Drag can drive either axis. Resources have a thin native bar and no such handler. Expanded Projects use thin native scrolling, containment and a row cap that conflicts with standalone C2.
- Zone Z = smaller of 96 CSS px and 22% of the measured grid length **per edge**. At distance d inside it, nominal speed = `16 × (1 − d/Z)²` px per 16.67 ms, up to ~960 px/s. Each animation frame uses elapsed time capped at 32 ms. Center movement sets speed to zero. Leave stops ordinary scrolling. The loop stops near either limit, on stale frame, inertness or placement editing. Disclosure, project rendering, layout and disposal cancel it. A moving drag recalculates insertion after scrolling.
- Left/right chevrons are decorative siblings, hidden from accessibility APIs and transparent to pointer events. A 42 px gradient on each available side, inset 3 top/8 bottom, carries a muted 15 px glyph with 5 px inline padding. Opacity transitions to .72 over 140 ms. Scroll, resize and renders update direction with a 1 px tolerance. A right-only cue means more ahead. Both appear mid-strip. The **96 px hot area is wider than the 42 px cue** and covers 22% of an 873 px strip in total, 31% of a 620 px strip. A click through a chevron can hit a card.
- Isolated replay used the original JS lines 1150–1229 and CSS 267–366 in a visible sandboxed Electron page. Eighteen inert-content buttons at measured standalone dimensions, an Obsidian class-toggle shim and a disposable lifecycle signal supplied the environment. Synthetic pointer events drove the actual handler. No live Obsidian session, prototype data or new standalone feature. A hidden-window run throttled frames and was discarded.

| Pointer condition | Observed movement over ~382 ms unless noted |
| --- | ---: |
| 100 / 72 / 48 / 12 px from right | 0 / +1 / +110 / +275 px |
| Stationary for another interval / move to center | +275 / 0 |
| 12 from left / leave / touch / pen | −282 / 0 / 0 / 0 |
| Two rows / last 70 px to end / resized to fit | +287 / stopped with left cue only / neither cue |
| Mouse move with button down, outside a recognized drag | +287 |
| Focus first card during continued movement | First card offscreen again after 604 ms |
| OS reduction emulated / abort | +262 over 350 ms / no more movement |

About 55 frames occurred per interval. At d = 72 the predicted 60 px/s is ~0.42 px/frame. Repeatedly reading back a quantized offset likely explains the near stall. The source checks the end but has no general no-progress stop inside the range. Verify fractional accumulation and idle frames on multiple refresh rates before choosing a speed. The focus experiment used programmatic focus. The isolated handler has no keyboard arbitration. Other host listeners could alter the full prototype outcome.

### Standalone fit

[Standalone reorder](../../../renderer/home/project-reorder.js) already handles **drag only**. Custom sort, mouse primary button, another eligible card and 7 px displacement precede capture. Its zone is min(48 px, 22%), quadratic up to 16 px **per frame**, with changed scroll feeding measured center crossings. Escape, invalid drop, loss of capture, blur and resize cancel. Alt+Left/Right and Alt+Home/End reorder within a tier. [Reduced-mode check](evidence/standalone-edge.json) at 12 px from the right yielded zero ordinary movement in either compact layout, then 533 px during ~405 ms of drag. Escape removed the proxy and restored order. Do not silently recalibrate drag speed or turn ordinary browsing into a Custom-only feature.

A future hover path should have one scroll writer at a time. Stop browsing immediately on pointer down, keyboard intent, wheel, menu, loss of focus, visibility or ownership, drag pickup, layout change, status/disclosure change, expansion, replacement and teardown. Require fresh intentional entry to resume. Never displace a pending click target, steal focus, mutate order, scroll a hidden panel or let a stale frame fight restored offsets. Preserve native trackpad/wheel and keyboard reveal. Check disabled Oath cards, focused end rings, badges and the first/last card with a stationary pointer. Measure interruption at a fractional limit and when the disclosure removes overflow.

[Approved motion](../../ui-conventions.md#approved-motion-conventions) protects immediate direct tracking and drag scrolling. It does not settle autonomous movement from a hovering mouse. A dwell would be an intentional gesture threshold requiring clarification. A decorative fade would need an exception to MOTION-02. A static cue can use semantic ink, panel surface and an existing Lucide glyph under ICON-01–06. A clickable cue must instead meet BUTTON naming, target and keyboard rules. The brief expresses a preference for this mechanism. Its scope, access, tuning and reduction policy remain unapproved.

## 6 · Window, density and content matrix

Selected [measurements](evidence/geometry.json) at 100%, Comfortable, Standard, three Active Projects, Resources open. X travel is scroll width minus client width. All dimensions in CSS px.

| Renderer width | D / columns | Workspaces width | Project width | Resource width / square | X travel Projects / Resources |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 1920 | 1700 / 3 | 1129.33 | 353.77 | 261.33 / 90 | 0 / 0 |
| 1440 | 1361 / 3 | 903.33 | 278.44 | 204.83 / 69.94 | 0 / 0 |
| 1366 | 1287 / 3 | 854 | 262 | 193.86 / 48 | 0 / 5 |
| 1280 | 1201 / 3 | 796.66 | 242.88 | 193.86 / 48 | 0 / 62 |
| 1160 | 1087 / 3 | 720.66 | 217.55 | 193.86 / 48 | 0 / 138 |
| 1069 | 1000.56 / 3 | 663.03 | 217.50 | 193.86 / 48 | 58 / 196 |
| 1068 | 999.63 / 2 | 999.63 | 310.53 | 228.91 / 90 | 0 / 0 |
| 754 / 752 | 701.31 / 2 → 699.41 / 1 | 701.31 / 699.41 | 217.50 | 193.86 / 48 | 20 / 158 → 22 / 160 |
| 700 | 650 / 1 | 650 | 217.50 | 193.86 / 48 | 71 / 209 |
| 680 | 631 / 1 | 631 | 217.50 | 193.86 / 48 | 90 / 228 |

![Two separate horizontal scrollbars at 700 px.](evidence/width-700.png)

- **Text and density.** At 1160 the 15/17/19 px roots give Project minima 217.5/246.5/275.5, Resource widths 193.86/206.36/218.84, Project travel 0/87/174 and Resource travel 138/188/238. Compact reduces gaps around panels, never between cards today. [700 Extra large](evidence/narrow-xl.png) has 245/309 px travel. Expanded at that width fits two 291.5 px cards. No label shortening is needed for fixed Resources.
- **Zoom and scaling.** The app exposes text size and density. Its View menu exposes fullscreen. [Earlier verification](../../phase-4c/implementation/README.md) includes Electron 125%. We tested 100 and 125%, with 150 and 175% pressure probes, without assuming these are offered zoom presets. A 1440 × 1000 content request at 125% became 1152 × 800 CSS px with 3/140 travel. At 150% it became 960 × 667, **two** columns and no strip overflow. At 680 × 500, 125% and Extra large, D = 500 triggered 428/512 tracks, leaving **89.96** below Resources. The allowance is shared even if this particular header fits.
- **Device scaling alone.** Electron forced 1.25 and 1.5 device scale at nominal 1440 × 800 and 100% zoom. Actual content 1440 × 802 and 1440 × 800. The horizontal face gaps stayed 16. At 1.5 closed, a vertical gutter still occupied about 15 px despite an integer scroll range of zero. Device snapping affects actual 1 px strokes. Verify gutter width and painted edges as well as integer ranges.
- **Short windows.** 680 × 460 content kept 460 px Workspaces allocation, with page scrolling. Additional content needs a reachable overflow route. The 36em reserve and stacked grid behavior belong to the dashboard. Removing that reserve globally to solve local whitespace would expose other wrapping headers.

## 7 · Selector and convention assessment

[Choice factory](../../../renderer/ui/choice.js) creates one named native-button group. Stable IDs preserve nodes. Home supplies counted labels and committed `aria-pressed` state. Tab moves focus, Space/Enter or click selects. A pointer hold on Future left Active selected until release. Leaving or blurring retains selection. Keyboard focus scrolls only the obscured distance inside the group.

**Centering.** [Current B3 owner](../../../renderer/home/home.css) uses three grid tracks, a Projects-sized minimum on the first, intrinsic shrinking center and zero-minimum balancing end, with 16 px gutters. The group has no leading margin and a zero minimum inline size. It centers on the **whole inner row** while the flanks are equal, within 0.01 px in ordinary samples. The practical threshold is group width + twice (subtitle intrinsic width + 16). After collision the first track wins. At 680 requested width, 150% zoom, Extra large, it shifts **31.91 px right** and scrolls 304 px of content in 286.19. Tab reached the last button at x offset 17.33, then the first at zero. This fallback conflicts with unconditional centering. A full-width second row would be a scoped B3 change following the [main-header collision precedent](../../../renderer/ui/panel-header.js).

**Geometry.** `flex:1 0 auto` shares spare width by equal increments. Segments are intrinsic, unequal **81.77 / 83.70 / 91.61**. Group 257.08 × 36, then 280.92 × 36 and 304.75 × 37.05 with larger text. Two-digit Active count increased the Standard group to 264.33. [Shared controls](../../../renderer/ui/shared.css) use 600 system sans, 13/18.2 at Standard, a 36 minimum, 6 × 12 padding, 1 px frames and 6 px exposed radii. The first two segments lose their end stroke and add 1 px end padding. The following start side paints the single square seam and honors either selected neighbor. Applying Compact padding alone can leave a stale 13 px compensation.

| State | [Classic Dark default](evidence/active.png) | Classic Light default role mapping |
| --- | --- | --- |
| Ordinary | button #303030, ink #e0e0e0, line #353535 | #fff, #222, #e2e2e2 |
| Ordinary hover / held | tint #302c38, accent text #c3a7ff | #efebfa, #6540bd |
| Selected rest | accent fill #8254e8, white, indicator #ad88ff | #8254e8, white, #7850cb |
| Selected hover / held | #8657eb, white, indicator retained | #7546d7, white, indicator retained |
| Keyboard focus | 2 px inset at −2, #bba0ff ordinary, white selected | #6843bc ordinary, white selected |

[Measured Dark states and ten role combinations](evidence/interaction.json) · [Light with Blue override](evidence/light-blue.png) · [Theme mappings](../../../renderer/ui/themes.css). Selected hover and held have separate owners but currently identical paint. On tint across both released themes and five accent settings, accent text gave 5.94–8.74∶1, indicator 4.71–7.79, focus 5.75–6.21. Tint against adjacent button is only 1.03 Dark and 1.17 Light. A quiet fill alone is weak, especially next to ordinary hover. Preserve a decisive boundary and independent keyboard outline. These are token calculations, not a rendered candidate contrast sign-off.

### What carries authority

[ARCH-01–07](../../design-system.md#governing-rules) assign the owner, approval and exception process. The [registry](../../ui-conventions.md) records approval. The [adjustment guide](../../ui.md) identifies source paths. An existing selector or a prototype value alone carries no approval.

| Record and scope | Current implementation and consequence |
| --- | --- |
| [SPACE-01–07](../../ui-conventions.md#approved-spacing-and-sizing-conventions), [A1 and E2.2](../../phase-5/reconciliation/product-specification.md#e22-coordinated-dashboard-sizing-and-protected-spacing), [Phase 6 closure](../../phase-6/implementation-6-3c/README.md#dashboard-calibration) · approved full dashboards | [Foundation](../../../renderer/ui/foundations.css) includes fixed 8 px. Local use follows it without changing s4 or the 12/8 related-item mapping. One coordinated pair and the 376/460 defaults are approved. Reducing either requires calibration approval. Decoupling or a Home-only size changes scope. |
| [B1–B3](../../ui-conventions.md#phase-52-dashboard-panel-headers), [owner calibration](../../ui-conventions.md#post-phase-7-reference-values), BORDER-01–07 · approved panel construction | Preserve the protected 1 + 14 inset, 6 top, main rule, typography, action locations and 8 px panels/cards. B3 supersedes trailing placement. Secondary row alignment and extra grid padding are local. Reducing subtitle distances need not change the main header or modal separators. Card focus is an observed outward override to the general inset rule. |
| [E1–E4](../../phase-6/implementation-6-1b/README.md), [E01–03](../../phase-5/decisions.md), [C2](../../phase-5/reconciliation/product-specification.md#c2-workspaces) · approved collection treatment | Later Phase 6.1b protects dimensions, 56/30 geometry and editor reuse. Recalibrate height explicitly. Keep 90/48 square behavior, order, partial rows and reordering. A sparse last row cannot both touch a bottom-pinned section at 8 and remain top-aligned at fixed size. |
| [TYPO-01–08](../../ui-conventions.md#approved-typography-conventions), [COL-01–10](../../ui-conventions.md#approved-colour-conventions) · approved shared roles | Panel, section, card, control and metadata scale independently. Keep intact labels and counts, preserve full names. Use panel/card separation and semantic interactive roles in both Classics. Forest themes are lab-only. Accent Forest is a separate supported override. |
| [SEL-01–09](../../ui-conventions.md#phase-4h-selection-controls), [Phase 4H](../../phase-4h/implementation-review/README.md), [BUTTON-01–08](../../ui-conventions.md#approved-buttons) · approved group construction, paint and activation | A quiet persistent fill can preserve SEL-01 intent but changes SEL-03 and selected focus under SEL-05. Width is feature-owned under SEL-07/09. A compact target may borrow SPACE-03, with its adoption here explicit. Retain the family owner and seam logic. The guide's older flex description is superseded by Home grid. |
| [MOTION-01–05](../../ui-conventions.md#approved-motion-conventions), [Phase 5.4](../../phase-5/implementation-5-4/README.md), ICON-01–06 · approved | Workspaces stays mounted through 220 ms clipped travel, header halves 110 ms. E3 allows local hover and drag. Measured hover changed 278.44 × 138 to 282.61 × 140.07, neighbor gap 16 → 13.91 and divider 19 → 17.96. Reduced restored resting geometry. Resource hover translates up 2. Continuous ordinary hover scrolling is a new interaction. |
| Scroll mechanics · shared patterns and local choices | Stable gutters recur on the page and bounded lists. [Desk tabs](../../../renderer/workspace/desk.css) use thin native scrolling. No universal approval found for a specific scrollbar width, 16 px strip allowance, 3 px pad or hiding all bars. Preserve local reveal and predictable neighboring regions. |

**Scope of a family edit.** Current factory callers besides Home are [Plan item type](../../../renderer/plan/picker.js), [History category](../../../renderer/settings/history.js), [Statistics range](../../../renderer/progress/statistics.js), [Oath duration](../../../renderer/oath/oath.js), [task importance](../../../renderer/tasks/task-editor.js) and [report ratings](../../../renderer/progress/report.js). A default selected-paint edit reaches all six. Oath has equal-width allocation and ratings allow clearing and have a 32 px floor. Older inventories are incomplete for these current callers. General button, accent or spacing edits would additionally risk primary commands, routes and other controls. Checked Markdown menus, tabs and object stripes have separate owners. A scoped group option leaves them alone.

## 8 · Evidence and verification boundary

- Checkout `547a55e366f188731a3b09968d634e2eaeacd15c`, Windows, Node 24.22.1, Electron 45.4.1, Playwright Core 1.65.1. Compared all 82 in-memory esbuild outputs byte-for-byte against the existing development build and checked main and contract files. Used the [desktop test](../../../test/desktop.mjs) launch pattern with unique temporary profiles. No rebuild or live profile writes.
- Copied the configured North Quay 2026-12-13 demo (3 Active, 4 Future, 0 Shelved) to temporary storage. Additional fixtures supplied 1/2, 26 Active, a populated Shelved status and eight extra Resource folders. Probed appearance through disposable renderer attributes. Waited for fonts, resize, hover exit and mode transitions. The original library file inventory and contents plus development settings matched their starting digest after the runs.
- [57 observations](evidence/geometry.json). `viewport` is CSS width, height, effective pixel ratio. `layout` gives dashboard width, computed columns, rows, host height and expanded flag. Boxes are x/y relative to the panel, width, height. Scroll tuples give client width/height, x/y travel, estimated vertical/horizontal gutter. Fractional border rounding can give subpixel residuals. `positions` lists Project x/y, Resource x and panel y. Negative distances refer to content outside the scrollport. Hidden siblings during expansion are not active comparisons.
- [Inputs](evidence/interaction.json) include control states, scroll, continuity, hover bounds, text and role readings. [Supplement](evidence/supplement.json) records glyph rows, the isolated scrollbar probe, threshold tuples (window, face, art, caption, Resource travel), zoom focus, other dashboards and populated Shelved. [Prototype](evidence/prototype.json) and [standalone](evidence/standalone-edge.json) separate synthetic handler replay from native renderer pointer testing. PNGs are direct renderer captures. The first gallery image includes all Home panels for context.
- **Limits.** Windows only. Emulation does not cover physical mixed-DPI displays, macOS overlay preferences, high contrast, actual trackpad inertia or assistive technology. No complete Obsidian host replay. No production styling trial or implementation. Proposed numbers describe geometry, not usability proof.
- **After approval.** Verify painted distances at both ends and after keyboard reveal, count changes, empty and sparse states, 225 px artwork transition, 700/1000 boundaries, both densities, text and accent matrix, shelf art, Oath and Plan overlays, extras, drag reversals, nested wheel behavior, reduced motion and uninterrupted expansion. Include the [unchanged Resource bounds check](../../../test/desktop.mjs), [prior card geometry](../../phase-6/implementation-6-1b/geometry.mjs), [drag proof](../../phase-6/implementation-6-1/README.md), [contrast harness](../../../test/design-lab/contrast.mjs) and real dashboard comparisons. Any accepted shared change or scoped exception needs the owner, rationale, consumers, acceptance check and review condition recorded in its later implementation phase.
