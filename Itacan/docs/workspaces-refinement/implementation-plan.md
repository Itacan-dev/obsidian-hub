# Workspaces · implementation and verification plan

[Local implementation and verification](implementation/README.md) · Final visual and functional approval pending.

**13 December 2026 · Approved sequence · Local implementation**  
[Current decisions](investigation/Decisions.md) · [Geometry and input report](geometry.md) · [Convention amendments](convention-amendments.md)

Product approved R1–R3 and authorized B0–B5. Publication and push require final visual and functional approval. Use the existing standalone checkout, a checked baseline, disposable profiles and verified copies of the populated library. Leave unrelated modifications alone. No new settings, migration, dashboard redesign or Obsidian dependency.

## Review and sequencing

| Review item | Approved decision | Work that depends on it |
| --- | --- | --- |
| R1 | Return only unconsumed vertical intent through actual scroll ancestors | Final wheel behavior in B4 |
| R2 | Latch Alt/Option at primary down. Prevent modified opens, retain keyboard and eligibility, report platform conflicts | Final input dispatch and discovery text in B3 |
| R3 | Allow measured trailing-gutter placement only when it restores a column within the inset | Expanded column fit in B2 |

**Order.** B0 establishes evidence. B1 supplies the shared choice geometry without changing default consumers. B2 lands the complete dashboard and card allocation together and opts Home into B1. B3 separates manual browsing from reordering. B4 completes horizontal access before removing the visible mouse handle in a releasable build. B5 proves integration and records Product review. B3's input tests can start after B0. The order below keeps each review understandable.

**Integration constraint.** Neither smaller tracks with the old strips nor hidden scrollbars with no replacement mouse access is a usable release. B1 can be reviewed in the lab. B2–B4 form a single user-visible integration. Keep intermediate geometry experiments isolated until the mouse and keyboard paths work. A separate production feature flag or compatibility layer is unnecessary. The same change that adopts a convention should update its registry, adjustment guide and verification references.

## B0 · Baseline and test fixtures

**Scope and decisions.** All WS IDs, especially stable size WS-14/17/18, sparse WS-19D/20B and input WS-03–08. No dependencies beyond authorization to implement. Owners are the [desktop harness](../../test/desktop.mjs), [design lab](../../test/design-lab.desktop.mjs), [existing geometry evidence](sizing-evidence/trials.json) and [approval history](investigation/Decisions.pre-discussion.md).

**Work.** Record the exact Git revision and unrelated changes. Verify the source build and use the repository launch pattern with unique temporary profile and copied library. Record actual content width, dashboard container width, scale, zoom, density, font, motion and scrollbar behavior. Capture the current count distribution instead of assuming historical counts. Add deterministic disposable cases for 0, 1, 2, 3, 4, 6, 7 and 24+, two- and three-digit counts, status transitions, one overlong token and one long sentence, managed/placeholder/missing artwork, extra Resource folders, notices, Plan tiers and active/rest Oath restrictions.

**Risk and proof.** A stale app build, altered live data, animated measurements, a synthetic-only check or a copy with wrong preferences can mask regressions. Use stable fonts and settled body frames, measure actual borders and scroll ranges, and capture hover/motion separately. Keep live settings, content and unrelated work out of writes and test evidence. Verify original digests after testing.

**Accept when** the old 376/460 pair and ordinary geometry reproduce or any environmental difference is explained. Record baselines for other dashboard destinations and selector consumers. Confirm no writes to the original library.

## B1 · Shared neutral choice and collision measurements

**Scope.** WS-02/10/11/12 and WS-13 target inputs. Depends on B0. Owners are [choice.js](../../renderer/ui/choice.js), [shared CSS](../../renderer/ui/shared.css), [themes](../../renderer/ui/themes.css), [Home composition](../../renderer/home/home.js), [lab](../../test/design-lab/lab.js) and amendment C.

**Work.**

1. Add an opt-in appearance at the existing named native choice group. Preserve ID-keyed nodes, caller-owned selection, focus reveal, disabled and clearable semantics. Leave the default appearance untouched. Exercise the variant in a lab specimen before Home adoption.
2. Use semantic neutral surfaces and text, a visible neutral selected boundary or equivalent meaningful contrast, stronger selected emphasis, rectangular outer frame and subtly rounded interiors. Isolate global hover, held, selected-predecessor border and first/last compensation rules. Keep independent focus visible against all states.
3. Size equal segments by the widest complete counted label at the strongest weight. Account for frame, insets and all three targets. Measure actual available row width against both flanks, using the existing [panel header collision technique](../../renderer/ui/panel-header.js) as precedent. Keep the selector centered, move the same nodes intact above the subtitle only on collision, and retain local reveal for extreme residual overflow.
4. Expose measured minimum requirements to B2. Ensure observer updates settle after font, label or text changes. A selected-weight change must not oscillate between one and two lines.

**Risks and verification.** Accent leakage at seams, selected and hovered states becoming indistinguishable, use of ordinary 36 px button minima, clipping on count growth and changing the six default groups. Test both Classic themes, five accent choices, three text sizes and both densities. Measure effective text, edge and focus contrast, and inspect accessible names and pressed states. Test first/middle/last, hover, hold, release outside, independent focus, blur, disabled, Tab sequence, keyboard activation and repeated updates on a focused option.

**Accept when** every segment has equal width within layout rounding, the group midpoint matches the entire row, counts fit until genuine collision, and focus survives reflow. Resting selection has no accent paint on any edge. Primary routes and Plan picker, History, Statistics, Oath duration, task importance and ratings retain their previous appearances and behaviors. Verify clearing a rating and Oath width allocation. Home alone opts in during B2.

## B2 · Coordinated tracks, common cards and anchored collections

**Scope.** WS-01/08/09/11–20. Depends on B0/B1 and R3 for the scoped gutter exception. Owners are [shared dashboard tracks](../../renderer/ui/shared.css), [Home layout](../../renderer/home/home.css), [Home lifecycle](../../renderer/home/home.js), [card face](../../renderer/home/project-card.js), [editor](../../renderer/home/categories.js), [full workspace layout](../../renderer/workspace/workspace.css), [expansion host](../../renderer/ui/panel-expansion.js) and amendments A, B, D and G.

**Work.**

1. Set one ordinary row reference. Derive both tracks from it and existing responsive space. Eliminate the inverse dependency on card growth, 204 px allowance and 84 px difference. Retain the grid, gaps, layout breakpoints, expansion sum and Files spans. Do not edit Progress cell, Calendar, Plan or Tasks metrics to compensate.
2. Put the adjustable section reference in a clearly named sizing block. Derive one effective height for both rows. Reuse actual main-header construction, frame widths, spacing and text minima. Keep closed Resources to one row below the rule. Budget focus clearance **inside** the 4 and 8 distances. Reserve no hidden horizontal track. Keep access for notices and extra folders.
3. Compute a single reference from the ordinary compact allocation, independent of status and mode. Prefer a shared CSS expression using the existing dashboard width container and named dimensions. If actual font/geometry measurement is required, use one feature-owned observation of the stable dashboard and intrinsic controls. Publish a common reference without reading the resized card as its own input. Account for nested container-query units. Do not read the active enlarged panel's width as the compact reference. Derive the preview's height from the same sizing rules outside the gallery.
4. Use fixed card tracks and the [complete ledger](geometry.md). Compact fills down one or two rows. Expanded fills across as many whole columns as fit. Keep genuine partial rows and anchor Resources at the bottom. Verify expanded end alignment against actual device snapping. A +0.5 px alignment adjustment worked at Standard 1×. Do not hardcode it. Test thin stable gutters and R3 at 1068. Reserve scrollable access for exceptional content without shrinking Project faces.
5. Update all width consumers, including the Resource square calculation, whenever the inter-card step changes. Derive Resource height from remaining open space. Retain widest-label observation and the common 48–90 square behavior. Derive art partition continuously from the usable lane and current insets. Keep title clamp tied to actual common height. Apply it in the editor and to the drag proxy. Preserve every overlay and hover effect under the existing motion policy.
6. Recheck `pinnedEnd`, `data-continuous-closing`, transient slot measurements and offset restoration in both directions. Preserve first-visible anchors on first expansion and independent offsets subsequently. Keep live cards during switching. A shared-host change needs proof on every other continuous and replacing destination.

**Risks and verification.** A direct row-only edit left 80 px ordinary overflow. A single CSS gap edit leaves stale sizing arithmetic. Narrow gutters can cost a column, native rounding can clip the end outline, and content-sensitive observer loops can shift cards on filter. Test the matrix below, including live add/remove, all four sorts, disclosure, refresh, long text and the two category editor routes. Inspect disabled cards, full-value disclosure, label ellipsis, artwork loading/error paths and markers. Keep stable Home Resource bounds on ordinary count changes.

**Accept when** no ordinary outer travel or stray gutter exists, card dimensions stay identical at fixed configuration across all transitions, and gaps meet WS-09 at rest. At ordinary 1440 × 980 the 30 px case should reproduce approximately 283.77 × 121 Projects, 108-high Resources, 215/344 divider origins and 764 expanded height. Show all five manual adjustments and restore 30. Confirm the full matrix of unrelated dashboard checks below. The geometry is releasable only with B3/B4 input access.

## B3 · Exclusive pointer browsing and modified reorder

**Scope.** WS-03/05/07/09, R2. Depends on B0 and final geometry for integration. Owners are Home, [project-reorder.js](../../renderer/home/project-reorder.js), [sorting instructions](../../renderer/settings/settings.js), [menu helper](../../renderer/ui/menu.js) and amendments E/F. Keep unrelated list reorder and workspace operations unchanged.

**Work.** Follow the [input study](geometry.md#5--input-feasibility-and-arbitration). Share one horizontal drag path between both strips. Arbitrate intent once, before capture. The unmodified path can never call order persistence. The modified Project path must meet Custom, same-status, tier and peer checks. No modifier reclassification after down. Use a 7 px displacement trial, horizontal intent for browsing and two-dimensional pickup for reorder. Retain native button activation below threshold and preserve normal keyboard commands. Capture the stable grid only after commitment. Track the full pointer displacement without easing, inertia or autonomous hover movement. Keep drag-only reorder assistance scoped to an active proxy.

Coordinate cursor feedback, disabled regions, image dragging and text selection. Consume only the matching trailing pointer click, even after capture loss. Clean up on all cancellation and invalidation paths. Include the confirmed platform wording in the existing Project sorting description. No pseudo-command, new mode, handle, global accelerator or permanent navigation control.

**Risks and verification.** Test 0/5/7 px, diagonal and vertical departures, out-and-back, outside release, starts in gaps or on images, unscrollable lanes, disabled cards and the last column. Test Alt before/after down, release before pointer-up, conflicting modifiers, native menu focus, context keys, keyboard activation immediately after a drag, pointer cancellation, Escape, blur, resize, switching and remount. Test both disclosure states and expanded Projects. Verify insertion and reversal against actual row/column centers, cross-tier refusal, Custom and three automatic sorts, one eligible item, rejected save and cancellation. Compare pre/post order and work revision. Check real Windows Alt and macOS Option.

**Accept when** ordinary clicks open exactly once, direct pans stop on release and never open or write, and ordinary expanded Project dragging never reorders or pans vertically. Only eligible modified Project drags and supported keyboard moves can reorder. No Resource reorder. One accepted change persists once. Canceled or ineligible gestures leave no order changes, proxy, capture or blocked next click. Reduced preserves direct control.

## B4 · Wheel handoff, edge shading and overflow accessibility

**Scope.** WS-03–08, R1. Depends on B2/B3 and the reviewed wheel behavior. Owners are Home's two strip bindings, Home CSS, choice and card focus handling, amendments E/G. No global wheel or scrollbar edits.

**Work.** Hide horizontal tracks and remove their reservations together with the verified input paths. Keep the expanded vertical scrollbar thin and stable. Scope non-passive interception to actual overflowing horizontal lanes. Normalize delta units, preserve fractional motion and leave horizontal, Shift, zoom, modified and noncancelable events to their owners. Under R1, use only the residual distance through eligible ancestors. Avoid default plus scripted double travel and stop at modal boundaries. Directional shading follows the real offsets and extent after scroll, fonts, resize, count, image load, drag, restoration, disclosure and switch. It is decorative, immediate and pointer-transparent. Ensure disabled cards or an all-disabled lane do not make meaningful hidden content unreachable by keyboard.

**Risks and verification.** Test the [recorded inputs](sizing-evidence/input.json), opposite direction, repeated events, native shift, non-pixel modes, trackpad bursts and diagonal input. Include a short page, genuinely overflowing extra folders, an expanded Resource lane over a scrolling dashboard and no overflow on either axis. Confirm that Resource input never pans a sibling vertically. Test end rounding and both directions with keyboard reveal. Inspect focus after opening a menu while a strip moves.

**Accept when** the first, middle, last and fitting states show right-only, both, left-only and neither shade. At rest an unmoved pointer causes no travel. No track occupies horizontal card space. Native shifted and horizontal input work without doubling. Verify the 120 → 30 + 20 + 70 nested transfer under R1. Confirm the page remains reachable and primary clicks, reorder, menus and vertical expanded browsing still work.

## B5 · Integration proof and Product review

**Scope.** All reconciled decisions and resolved review items. Depends on B1–B4. Owners are the real dashboard consumers, shared components, existing test harness and development documentation. Use the existing [verification guide](../verification.md) and [architecture rules](../design-system.md#governing-rules). Migrate current references with their owners. Keep original screenshots and phase records historical.

**Verification matrix.**

| Area | Required comparisons and acceptance |
| --- | --- |
| Dimensions | Renderer widths 1920, 1440, 1366, 1280, 1195/1196, 1160, 1069/1068, 754/752, 700 and near the 680 × 480 outer minimum. Record actual viewport, DPI and D. Cross Standard/Large/Extra large with Comfortable/Compact at 1160 and high-risk widths. Repeat representative 100/125% zoom and 1/1.25/1.5 device scales separately. Additional pressure at 150/175% is diagnostic. |
| Transitions | Cross open/closed and compact/expanded for 0, 1, 2, 3 and overflow. Measure first and last faces, neighbor gaps, rule, stable gutter, grid travel and center after fresh load, status change, creation, removal, sort, disclosure, expansion, resize while expanded and return. Distinguish CSS boundary errors from subpixel device quantization. No systematic shortfall. |
| Header and cards | Test each 26/28/30/32/36 input with restored defaults. Include two- and three-digit counts, focus at both ends, narrow stacked layout, neutral selection after blur and another segment hovered, pressed or focused. Inspect active drag proxy, hover, direct/indirect Plan relevance, restricted/rest Oath, Shelf, category preview and long labels. |
| Motion | Normal and explicit Reduced, System with OS reduction on and off, live changes. Expand, reverse, switch directly, resize during transition and navigate away with nested scroll. Preserve header, pinning, focus and offsets. Optional paint never gates a functional operation. |
| Ordinary dashboards | At 1440 confirm 376/376 and 764/761 combined. Calendar, Plan and Tasks upper allocations stay fixed. Rolling Progress cells about 49.64 at Comfortable Standard, 47.39 at 1160. Verify all 30 days, today, summaries, accessible day action and report access. Test empty and populated cases. |
| Full Project and Resource | At 1440, Files spans 764. Check reachable tree/list and independent scroll, sort, folder selection, keyboard access, preview and saved splits. Confirm upper Tasks stays 376. At 1068 verify four-track span and stacked panes. At 700 verify first-two-track Files, single Tasks and two-track Progress. Confirm the desk rail and reader did not inherit dashboard sizing. |
| Every expansion | Home Calendar, Plan, Tasks, Workspaces, Progress. Full Project and Resource Files, Tasks, Progress separately. Test the complete switch cycle and return focus. Check short Agenda, all three Plan panes, Tasks partitions, clipped cards, annual heatmap panning and last report, Files preview and final row. Compare [paired baseline](sizing-evidence/neighbors.json) with final measurements. |
| Regression suite | From the ordinary source launcher/build, run unit and desktop suites using the project scripts. Include the existing design-lab matrix, [appearance](../../test/design-appearance.desktop.mjs), [calendar](../../test/calendar.desktop.mjs), [navigation](../../test/navigation-desktop.mjs), [desktop](../../test/desktop.mjs) and focused Workspaces checks. Extend current tests for the changed contract. Use older [geometry](../phase-6/implementation-6-1b/geometry.mjs) and [drag evidence](../phase-6/implementation-6-1/README.md) as references. Never change historical evidence to make a test pass. |

**Runtime presentation for review.** Capture settled production-renderer PNGs using the populated standalone copy. Pair baseline and candidate at the same viewport, theme, density, text size and scroll location. Record the current counts and any seeded exceptions. Keep raw images separate from annotations. Put the evidence index, traces and manifest with the later batch. No fixture or personal library in Git.

| Sheet | Views and review question |
| --- | --- |
| 01 · Dashboard context | Full Home at 1440 and 1920, Classic Dark and Light. Include primary routes, all five panels and Progress. Show 1160 plus the 1069/1068 transition. Can the lower row shrink without losing legibility? |
| 02 · Reference faces | Matched compact open/closed and expanded open/closed with the same named Project outlined in a separate annotation. Pair a single, empty and overflowing category. Show the common width and height, actual 8 px edges, 4 px row clearances and remaining capacity. |
| 03 · Selector | Both themes and a strong accent override. Show each selection, hover, hold, focus, stacked line, largest count and narrowest viable view. Compare the default family and primary route alongside. |
| 04 · Browsing | Both strips at start, middle, end and fit, plus disabled and keyboard-focused end cards. Show the exceptional folder scrollbar and final expanded row. Pair stills with timestamped offset and order traces for drag, wheel handoff, cancellation, Reduced and modified reorder. |
| 05 · Readability | 700 Extra large, the former art breakpoint, long category and title, grayscale, placeholders and managed images. Include both editor entry points and 26/30/36 heading comparisons with a measured five-value table. |
| 06 · Neighbors | Full Project and Resource at ordinary and stacked widths. Show Files, rolling and annual Progress, and each Home expansion. Capture narrow preview fallback and a mid-transition frame in both directions. |

**Release criteria for local review.** Present the actual candidate, measured deltas, unresolved platform qualifications and every relevant scoped exception for review. Verify source, docs, screenshots and links agree. Check original content integrity and unrelated diffs. State any unrun checks explicitly. Product review of the implementation and visual calibration remains separate from this plan.
