# Workspaces · supplementary geometry and input trials

**13 December 2026 · Planning evidence for the [reconciled register](investigation/Decisions.md)**  
[Proposed amendments](convention-amendments.md) · [Verification plan](implementation-plan.md) · [Original measurements](investigation/README.md)

**At 1440 × 980, 100% and Comfortable density, the common Project face measured 283.77 × 121 px.** The 376 px compact panel fits two such rows exactly. With Resources open it fits one row and a 108 px Resource strip. Expansion fits four of the same Projects across. These results depend on the design inputs and frame geometry. Do not copy the resulting dimensions into fixed CSS.

## What was measured

Windows, Node 24.22.1, Electron 45.4.1, Playwright Core 1.65.1, checkout `547a55e366f188731a3b09968d634e2eaeacd15c`. In-memory bundle comparison matched 82 renderer outputs and the existing main and contract files. The installed development build ran with isolated profiles and copies of the configured North Quay library. Its current counts were **1 Active / 4 Future / 2 Shelved**. The first investigation had 3/4/0. Additional copies provided 24 Active including long names, no Projects, and eight extra Resource folders. The original contents and development settings matched their starting digest after the trials.

Temporary renderer-only sizing overrides exercised the mounted controls, imagery, font metrics and grid. The probe measured the compact reference before changing modes, carried the exact size into expansion, and recalculated at each tested width. It did not implement a production resize owner, final neutral paint, browsing feature, or persistence. In particular, switching appearance or resizing while already expanded is an implementation test. Measured CSS px below are independent of storage pixels.

| Evidence | Contents |
| --- | --- |
| [100 geometry observations](sizing-evidence/trials.json) | Five row settings, window widths, scale, disclosure, modes, status and text/density crosses. `F`, `outer`, `pg`, `rh` and `resource` give x/y/width/height relative to the panel. `F` can be the empty message. `slots` counts computed columns including offscreen implicit ones. |
| [19 follow-up geometries and paint bounds](sizing-evidence/extra-geometry.json) | Empty, snapped expanded origin, additional folders, focus, hover, reduction and constrained preview specimens. |
| [21 paired dashboard checks](sizing-evidence/neighbors.json) | Original and trial track values with otherwise unchanged components. The old Workspaces internals overflow here by design. Only use this comparison for neighboring consumers. |
| [Wheel and modifier observations](sizing-evidence/input.json) · [Pointer and label fixture](sizing-evidence/pointer.json) | Mouse input on disposable renderer strips and a separate native-button capture fixture. No permanent listeners or data changes. |

The geometry `gaps` tuple records Projects heading → face, Project x/y, Resources heading → face and Resource x. `grid`, `panel` and `res` record client width/height and x/y travel. `lastClear` uses the lowest real face after end scroll, so it includes vacant capacity on sparse rows. The posture of a card is measured at rest unless labeled hover.

## 1 · Height budget and visible edges

Use **L** for the ordinary compact allocation, **M** for its header end from the outside, **S** for the common effective subsection row, **T** for heading-to-face clearance, **G** for row gap, **K** for allocated grid-to-rule clearance, **B** for separator stroke, **E** for outer bottom frame. The first 52 includes the top edge, 6 top inset, 36 header line, 4 above, 1 rule, 4 below. Count the lower edge once.

`P = (L − M − 2S − T − G − K − B − E) / 2`  
`P = (376 − 52 − 60 − 4 − 8 − 8 − 1 − 1) / 2 = 121`

The illustrative 121.5 would put 243 px of Projects into a **242 px** space. Omitting the last edge would repeat the small vertical-overflow defect. The closed Resources row uses its full 30 including centered subtitle and disclosure. The ordinary 14 bottom inset is explicitly removed here only. There is no 12 px upper padding or extra 15 px footer.

When open, keep the existing outer inset and the 3 px face protection at the bottom, **F = 1 + 14 + 3 = 18**. This assumption preserves side/bottom symmetry. The heading and rule do not consume separate `related-gap` space.

`R = L − M − 2S − 2T − P − K − B − F = 108`

### Compact ledger · y from top, end exclusive

| Allocation | Resources open | Resources closed |
| --- | ---: | ---: |
| Main header including outer top and main rule | 0–52 | 0–52 |
| Projects heading | 52–82 | 52–82 |
| Clearance to first face | 82–86 | 82–86 |
| First Project face | 86–207 | 86–207 |
| Row gap and second allocated face | — | 207–215 and 215–336 |
| Clearance to separator | 207–215 | 336–344 |
| Separator | 215–216 | 344–345 |
| Resources heading | 216–246 | 345–375 |
| Heading gap and Resource face | 246–250 and 250–358 | — |
| Outer finish | 358–376 including 3 + 14 + 1 | 375–376 frame only |

Actual Project scrollport y is 83–210 or 83–339. The first 4 px includes 1 outside and 3 inside. The final 8 includes 3 inside and 5 outside. Resource scrollport y is 247–361. Focus does not justify adding another 6 to either equation. A line box 18.9 high centered in 30 leaves **9.55** to the face, even though row-to-face is exactly 4. Extra large at 23.94 leaves **7.03**. A fixed 4 from glyph ink would contradict vertical centering.

### Manual sweep · ordinary 1× Standard, 1440

| S requested | Project height | First top → bottom | Closed rule y | Open rule y | Resource top / height | Resource square |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 26 | 125 | 82 → 207 | 348 | 215 | 246 / 112 | 87.94 |
| 28 | 123 | 84 → 207 | 346 | 215 | 248 / 110 | 89.94 |
| **30** | **121** | **86 → 207** | **344** | **215** | **250 / 108** | **90** |
| 32 | 119 | 88 → 207 | 342 | 215 | 252 / 106 | 90 |
| 36 | 115 | 92 → 207 | 338 | 215 | 256 / 102 | 90 |

For ordinary 1 px edges the simplified relationships are `P = 151 − S` and `R = 138 − S`. Each added pixel consumes two heading pixels, one from each Project in the closed case or one from each card type in the open case. Use the full equation in design ownership. The 151 and 138 are derived, not additional inputs.

**Targets.** The size fixture used a 1 px outer frame, 1 px inner frames, 8 px inline padding, no extra vertical padding, a 24 px minimum inner target and the existing scalable 13/1.4 control role. Its minimum is two outer edges plus max(24, text line + two inner edges). A 26 row just fits Standard and Large. Extra large needs about 27.05, rounded to 28 in the trial. A requested 26 therefore yielded 28/123/110 in the Extra large run. A 28 row leaves little tolerance. The approved 30 allows a 28 target. Adding another 2 px vertical padding per side or treating the old 36 command as a minimum invalidates this fit. 32 and 36 fit but reclaim less card area. Apply the same effective floor to **both** headings, even with disclosure closed.

### Expanded ledger · 1440, Standard and Comfortable

The host height is 376 + 12 + 376 = **764**. Compact density gives 761. Preserve the active switcher's actual height. Its Standard main header ends at **52.5**, Large 55.5 and Extra large 58.5. At 1× an unsnapped first face at 86.5 left **7.5** from the last face to the rule at maximum scroll. A separate trial aligned just the following row's start to the next whole pixel. This kept the header intact and delivered 8 in all 12 density × text × disclosure checks. This is a proposed fractional-alignment technique, separate from the 30 px row. Use actual measured edges at fractional device scales.

| Allocation after alignment | Open | Closed |
| --- | ---: | ---: |
| Header and explicit pixel alignment | 0–52.5 + 0.5 | same |
| Projects heading / clearance | 53–83 / 83–87 | same |
| Project scrollport including 3 px protection each end | 84–598 (514) | 84–727 (643) |
| Face capacity between protected edges | 87–595 (508) | 87–724 (637) |
| End band and rule | 595–603 / 603–604 | 724–732 / 732–733 |
| Resources row | 604–634 | 733–763 |
| Gap, Resource, outer finish | 634–638 / 638–746 / 746–764 | 763–764 |

Four rows of 121 + three gaps consume 508. Five rows plus four gaps consume 637. A 24-card, four-column set has six rows. Its end travel was **258 / 129**. Compact density or a taller switcher reveals a partial row. Never quantize the viewport to whole rows. Moving the rule to follow sparse Projects would break the approved bottom anchor.

## 2 · Horizontal ledger and stable references

Obtain inner dashboard width **D** after the actual page gutter and outer gutters, capped at 1700. Use the existing dashboard container as the width reference throughout expansion. Let **g** be the 12/9 panel gap. The virtual compact Workspaces border box **W** is `(2D − g)/3` above 1000 and D otherwise. Preserve existing layout rounding. No dependence on active grid children or the animation frame's transformed bounds.

- Usable **A** = W − 2 × (1 edge + 14 inset + 3 protection) = W − 36 at 1×. **C** = max(14.5rem, (A − 16)/3). At 1440, D = 1361, W = 903.33, A = 867.33, C ≈ 283.78. Actual faces start at x 18, 309.77, 601.53. A fourth goes offscreen. Two closed rows fill down first. Native x bar and dedicated 16 px reservation both disappear.
- Expanded capacity = floor((D − 36 − effective gutter cost + 8)/(C + 8)), at least one whenever a card fits. Use the same C with fixed tracks, row-major, start-aligned. At 1440 a 10 px stable gutter leaves 1315, four tracks use about 1159.06 and leave about 155.94. Do not stretch, center individual sparse rows or distribute this through the gaps. A fifth needs about 1450.8. The same three target slots with 8 px gaps are ~5.33 wider than the old compact 16 px treatment.
- Resource target = (current usable full strip − 24)/4, with a content floor per track of (R + 48)/2 + 1 frame + widest label + 16 padding. Keep the existing observer for actual fonts. Four Standard named cards need about **785.44** across the padded grid at R = 108. A common square shrinks from 90 to 48 before scrolling. At 1440 compact the four faces are 210.83 × 108 with 90 squares and 9 equal insets. Expanded they are 325.25 × 108. Resource width may change between presentations.

| Content width | D | Compact Project width | Full columns compact → expanded | Compact Resource width / square | Resource x travel |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 1920 | 1700 | 359.11 | 3 → 4 | 267.33 / 90 | 0 |
| 1440 | 1361 | 283.77 | 3 → 4 | 210.83 / 90 | 0 |
| 1366 | 1287 | 267.33 | 3 → 4 | 198.50 / 67.28 | 0 |
| 1280 | 1201 | 248.22 | 3 → 4 | 188.86 / 48 | 18 |
| 1160 | 1087 | 222.88 | 3 → 4 | 188.86 / 48 | 94 |
| 1069 | 1000.56 | 217.50 | 2 → 4 | 188.86 / 48 | 152 |
| 1068 | 999.63 | 315.88 | 3 → 2 or 3 under R3 | 234.91 / 90 | 0 |
| 754 / 752 | 701.31 / 699.41 | 217.50 | 2 → 2 | 188.86 / 48 | 114 / 116 |
| 700 / 680 | 650 / 631 | 217.50 | 2 → 2 | 188.86 / 48 | 165 / 184 |

**R3.** When compact already occupies the whole dashboard, expanded width may be *less* after the stable gutter. At 1068, three tracks plus two gaps consume the full 963.625 available compact width. The measured 10 px expanded gutter leaves 953.625. Extending only the scrollport into 10 of the 14 trailing inset pixels restored three columns in the trial. Header, separator and card edges stay put. Require a safe focus lane and a measured fit, including overlay systems. Leave the protected outer stroke untouched. A blind −10 adjustment is unsafe. At narrow minimum-width limits the extra pixels may not recover a column. If even one minimum card cannot fit at an extreme scale, cap both modes to the same usable single-card width before exposing inaccessible horizontal clipping.

## 3 · State, accessibility and readability

| Test | Result and constraint |
| --- | --- |
| 1 Active, 4 Future, 2 Shelved at 1440 | Across 12 category × disclosure × mode cases the first face stayed **283.766 × 121**. Rule y 215/344 compact, 603/732 expanded. Closed solitary face left 137 px, including the unoccupied row and its gap. The **allocated** boundary is still 8 from the rule. |
| Empty | Empty box 867.33 × 121 or × 250 compact. Expanded empty box spanned four fixed tracks, 1159.06 × 121. Preserve the empty message and dashed treatment, with no synthetic item or shade. Consider the full available empty span if necessary to match the existing empty treatment. |
| Large collections | 24 Active retained the same dimensions across real horizontal and vertical travel. At 1160, all 24 text × density × disclosure × presentation cases kept 121 height. Standard width 222.88 Comfortable or 223.22 Compact, Large 246.5, Extra large 275.5. Adding/removing live records remains a later workflow test. |
| Long names and imagery | At 1440, measured art 157.78 of the 281.77 inner width, title lane 103.97. At 1195 → 1196 the trial kept 97.5 usable and changed art 110.77 → 110.98 smoothly. At 1160 the respective lanes were 97.5, 110.5 and 123.5. Full labels remained present. |
| Clamping | The 59-character unbroken test fit 3 / 3 / 2 visible lines at Standard / Large / Extra large. At 1160 the title boxes measured 62.39 / 70.73 / 52.69, versus 125 / 142 / 158 untruncated. The category remained on its own line. Relative to the older 138 px card, Standard and Extra large each lose a line. Inspect actual words, ellipsis, 72-character sentence, full keyboard disclosure and badges in review. |
| Resource names | At 700 Extra large, all four names fit their individual 213.84 px faces, 48 px square, 265 horizontal travel. The strip must expose the final name and focus ring. A clipped viewport is not a license to shorten the label. |
| Preview | A constrained specimen of the shared face measured 285, 240 and 190 wide × 121. Usable title room was 104.52, 97.5 and 97.5. Preserve the editor's 19rem cap and available width. Below the point where even 33.6% art cannot leave 6.5rem, allow wrapping and clamping. Check the real dialog after implementation. |
| Focus and hover | First keyboard target left 3 px on the left, above and below for the 2 px outline at +1. Tab to the fourth card revealed it. Hover face grew to 288.02 × 122.81 inside the fixed 283.77 × 121 slot. Resource lift left 1 px to the grid edge. Both transforms disappeared with Reduced. Check outlines at scroll ends after native reveal and with shading. |
| Exceptional content | At 1160 the extra-folder summary and open details required 20 and 93 px local travel. A thin vertical bar consumed 10 px but the Project stayed 222.875 × 121. Expanded details reduced the Project viewport to 457.91. Check the existing 50% cap and notices in combination. |

**Artwork reference.** For inner width I, usable title lane U = 6.5rem and 20 px of inline text insets, the tested art width was `clamp(0.336I, I − U − 20, 0.56I)`. Take the real insets and frame widths from their owners. Use the resulting partition for both art and caption. Retain the 30% cut on that image, center-cover crop, full accessible names and mode-specific grayscale. No abrupt 15rem jump.

**Selector fit.** The dimensional specimen used equal tracks with 600 control type. Widths at 1160 were 252.83, 279.03 and 305.23. A separate [measurement of all labels at 700 weight](sizing-evidence/pointer.json) showed why the strongest possible label should be reserved in every state. With 8 px inline padding, two 1 px inner edges per segment and two outer edges, one-digit counts need about 261.55 / 288.88 / 316.25. For the Extra large three-digit sample, allow 373.02. These are calibration examples. The inner row must accommodate the full group plus two equal flanks each at least the wider side's intrinsic width and the current 16 px gap. At Extra large the measured subtitle width 63.80 brings the one-digit threshold to ~475.85. Changes in emphasis must not move the group. Re-evaluate on count, font, width and text changes.

**Scaling and stacking.** Device-scale trials of 1.25/1.5 at nominal 1440 gave equal compact/expanded heights within each trial (121.388 and 121.656) because CSS borders snapped to fractions. Expanded end distances were 7.975 and 8.063 before dedicated alignment. Target exactly 8 CSS px and inspect the resulting physical pixels. Never systematically under-budget because integer `scrollHeight` rounds. At 680 requested width, 125% zoom and Extra large, the 544 CSS-px window retained the 52 px shared allowance. At 150% and 175% stress zoom the 453 and 388 windows used the centered second line, **two 30 px lines**, no panel travel and one expanded column. The stronger-label trial may stack earlier.

**Responsive handling proposed.** Compute the ordinary Project reference from 376 at the same text size and scale even where a shared 52 px reserve exists. Keep both subsection rows equal. Charge a stacked selector to the responsive allowance separately, never to the card formula. In the 428 px diagnostic, 30 of the 52 extra pixels paid for stacking, leaving 22 unused (52 if unstacked). The trial deliberately exposes this slack. Do not copy it as an extra closed footer. Keep the compact heading immediately under the divider, identify unused space as shared responsive reserve, and test whether the governing header actually needs it. Altering the 36em/52 rule across dashboards would require separate evidence and approval. For a real collision beyond the reserve, recover the full selector line and use exceptional local accessibility overflow before clipping or resizing Projects. Verify worst counts at both sides of the threshold.

## 4 · Consequences for unrelated dashboard consumers

[Paired measurements](sizing-evidence/neighbors.json) changed only the dashboard tracks. No retuning of other components was attempted. At 1440, unchanged Workspaces internals would overflow the shorter row by 80 px. The common track and matching Workspaces budget must therefore land together.

| Consumer | Measured consequence at 1440 unless noted |
| --- | --- |
| Ordinary Home | Calendar Agenda and Tasks bodies stay 309. Plan stays 268. Progress frame 460 → 376. Its 6 × 5 rolling cells fall 62.61 → 49.64. At 1920, 66.44 → 49.64. At 1160 width limits them to 47.39 in both. Keep summary and day access. |
| Expanded Home | Agenda 780.5 → 696.5, month navigator still 316.8. Each Plan column list 735.61 → 651.61. Tasks 780.5 → 696.5. Workspaces receives the ledger above. |
| Annual Progress | At the same width annual cells stay 23.55. Report viewport 569.67 → 485.67 on Home, Project and Resource. A previously fitting Project list needed 19 px travel. Check paging and restoration. |
| Full Project and Resource | Ordinary spanning Files 848 → 764. Tree 736 → 652, list 700 → 616. Upper Tasks stays 376. Rolling Progress shares the new allocation. |
| Expanded Files and Tasks | Files tree and preview 735.5 → 651.5, file list 699.5 → 615.5. Expanded Tasks 780.5 → 696.5. Preserve saved shares, fallback stacking and local access. |
| Responsive spans | At 1068, four tracks plus three gaps fall 1708 → 1540. Full Files spans all, adjacent Tasks stays 764 and Progress 932 → 764. At 700, five tracks plus four gaps fall 2096 → 1928. Files spans the unchanged first two (764), Tasks stays 376 and Progress 932 → 764. Expanded host always uses one pair. |

The desk, dialogs and bottom bar retain separate allocations. These measurements establish impact. Full switching, saves, focus, reduction, dragging and visual review are still required.

## 5 · Input feasibility and arbitration

### Pointer observations

The existing [Project reorder](../../renderer/home/project-reorder.js) arms on primary mouse press in Custom with an eligible peer, currently without requiring Alt. The [live renderer trace](sizing-evidence/input.json) observed Alt on pointer down under Windows, no proxy at 5 px, pickup and capture at 7, and Escape cleanup. Shift+F10 opened one menu and focus returned. This verifies event delivery and existing machinery, not a finished modifier gate.

In the separate [native-button fixture](sizing-evidence/pointer.json), movements of 0 and 5 delivered a button click. A captured 7, 95 or 190 px pull moved the test strip by that amount and stopped at release. Even after lost capture the renderer emitted a **click on the grid**. Enter and Space produced detail-zero button activations. Capture does not itself cancel click. The [Pointer Events dispatch rules](https://www.w3.org/TR/pointerevents3/) and [capture API](https://developer.mozilla.org/en-US/docs/Web/API/Element/setPointerCapture) explain the distinction.

**Proposed interaction contract to test.**

1. One owner per primary mouse pointer. Ignore secondary buttons, menus, control targets, touch, pen and unsupported modifiers. Preserve platform context gestures. On press record pointer ID, original card, start x/y, initial offset and eligibility. No capture, reordering or cancellation of the normal click yet. Use early window listeners to detect crossing outside the tile.
2. Latch plain browsing versus eligible Alt reorder on down. For browsing, require real x travel and horizontal intent (start with |dx| ≥ 7 CSS px and |dx| > |dy|). At a decisive vertical gesture disarm activation without introducing vertical panning. A long non-browsable drag must not open or reorder accidentally. Reorder retains its 7 px two-dimensional test, since rows can change. Never upgrade browsing if Alt is pressed later.
3. At threshold capture on the stable grid. Use the original offset minus the full displacement, clamped to range. No inertia, smoothing, autonomous edge hover or continued movement at rest. Direct capture supports leaving the strip. Prevent native image/text dragging during an owned gesture. Keep pointer cursor for plain clickable cards, grab for available horizontal travel, grabbing only after capture. Use existing proxy/placeholder feedback for reorder. Never show a grab cursor for a plain vertical-only Project grid.
4. Pointer-up concludes the active path once. Consume only its trailing pointer click in capture phase, scoped to the gesture and cleared before a fresh press. Preserve keyboard and assistive activation. Test returning to origin, blocked-end drags, cross-card release, lost capture before click and disabled Oath cards. Do not bypass disabled commands or let unavailable cards prevent access to other items.
5. On cancellation, lost capture, blur, Escape, disclosure, status, resize, expansion/switch, menu or unmount, release listeners/capture and cancel pending work. Keep the reached browse offset. Roll back uncommitted order. No save on browsing. Reuse drag-only edge assistance for an actively captured reorder where needed, stopping on release. This is separate from the retired browsing loop. If the owner loses eligibility mid-gesture, cancel rather than convert it.

### Modifier and discovery

The [main menu](../../main/app.cjs), [default bindings](../../contracts/preferences.cjs), [key matching](../../renderer/settings/settings.js), [context helper](../../renderer/ui/menu.js) and card handler show no default Alt + primary pointer assignment. Alt+Left/Right and Alt+Home/End remain tier-scoped keyboard moves. Do not bind a global accelerator. Check user remaps, Windows menu focus after Alt release, Escape, AltGr and right-click. [Electron modifier mapping](https://www.electronjs.org/docs/latest/tutorial/keyboard-shortcuts/) maps Alt to Option on macOS. [Apple's desktop guidance](https://support.apple.com/en-gb/102650) associates Option-drag with copying in Finder, so label this as a reorder explicitly. Some window managers may intercept the chord before delivery, as noted in [MDN's Alt event reference](https://developer.mozilla.org/en-US/docs/Web/API/MouseEvent/altKey). No macOS hardware or Linux window manager was exercised. The keyboard route remains available.

Use the existing **Settings → Workspaces → Project sorting** description. Suggested wording for Custom follows.

> Drag to browse overflowing cards. Hold Alt while dragging a Project to reorder it within its status and Plan tier. With a Project focused, use Alt+Left/Right or Alt+Home/End.

Use “Option” on macOS. Keep card menus available by right-click or Shift+F10. Do not manufacture a disabled menu command or assign shortcut metadata to an unrelated action.

### Wheel boundary test

An isolated non-passive diagnostic on the actual scroll owners routed cancelable pixel-mode vertical input. It left Shift and horizontal events to Chromium. All ten recorded wheel inputs were trusted renderer events from Playwright. [Raw trace](sizing-evidence/input.json)

| Input | Result |
| --- | --- |
| +120 at x 30 | x 150, page unchanged |
| −120 at x 30 | strip −30, page −90 |
| +120 with 25 remaining | strip +25, page +95 |
| ± input already blocked | native page −100 at left, +98 at right where the page itself ended |
| Resource +100 with 40 remaining | Resource +40, page +60 |
| Resource with extra folders, +120 | Resource +30, compact local y +20, page +70 |
| Horizontal +105 / Shift+105 / diagonal 65,20 | native x +105 / +105 / +65 |

**R1 is feasible for tested input.** When no horizontal range remains in the requested direction, pass through. When partly consumed, cancel once, apply the horizontal portion and route only the remainder by measured available ranges from the nearest scrollable vertical **ancestor** outward. Never redirect Resource input to a sibling Project grid. A deliberate vertical owner may be the expanded extra-folder section, the exceptional compact panel or `#view`. Stop at view/modal boundaries. No new vertical mapping for a non-overflowing collection. Do not redispatch wheel events.

The [wheel event](https://developer.mozilla.org/en-US/docs/Web/API/Element/wheel_event) may not be cancelable throughout a sequence. Leave noncancelable events native to avoid double movement. Read [delta units](https://developer.mozilla.org/en-US/docs/Web/API/WheelEvent) before scaling lines by a measured line and pages by a viewport. Keep fractional remainders for high-resolution input without mistaking rounding for a boundary. Preserve Shift, horizontal, zoom and system modifiers. Pure vertical events lack reliable hardware identity. Treat vertical-only deltas alike and prefer native handling when horizontal intent is present. Verify diagonal bursts, device momentum and direction changes physically. No inertia should be added by Itacan.
