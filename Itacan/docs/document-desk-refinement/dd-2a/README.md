# DD-2A · Document continuity

**12 December 2026 · Awaiting Product review** · [Open the offline gallery](Gallery.html) · [Adjustment guide](../../ui.md#adjust-document-continuity) · [Verification](verification.json)

Long Markdown paths no longer push Save outside the pane. Each restored strip reveals its selected tab and Close. PDF and image tabs return to the position of that particular view. The two historical reorder failures remain unexplained. I recommend carrying them into presentation review as an open qualification. No native drag or insertion change is supported by the evidence.

| Review | Renderer evidence | Measurements and events |
| --- | --- | --- |
| C2A · reachability | Gallery 1–6 | [Controls, keyboard and recovery](controls.json) · [Original scenarios](replay.json) |
| C1A · selection | Gallery 7–10 | [Per-pane selection and focus](tabs.json) · [Original overflow](replay.json) |
| C4A · return position | Gallery 11–14 | [Departures, snapshots, returns and invalidation](media.json) |
| Native drag initiation | [Historical report](../investigation/evidence/navigation/navigation.md) | [Failed and successful input sequences](drag.json) |
| DD-1 continuity | Gallery 15 | [Approved geometry](../dd-1/observations.json) · [New run](verification.json) |

## Starting point and boundaries

The sole ordinary checkout was on `implementation/document-desk-refinement` at `b773c31478a06a8ab455f20fdc8a6fbca59ea72c`. It contained DD-0B approval `41e0ad4` and DD-1 production `77f2ee438c84fd3a3258e664c5978500aedc41f1`. The [DD-0A](../dd-0a/approval.md) and [DD-0B](../dd-0b/approval.md) approval records, [14 decisions](../decisions.md), [investigation](../investigation/README.md) and [DD-1 review](../dd-1/README.md) remain intact. [DD-1 approval and all calibrations](../dd-1/approval.md) were recorded separately in `739f3f6`. The earlier recommendations and provisional findings remain as written.

The starting build matched the approved production evidence. Both gallery checks passed before work and at handoff, covering 68 investigation files and 103 embedded PNGs, then 26 DD-1 PNGs in 16 comparisons. Local `main` and `origin/main` stayed at `62d2c63627e53040ea492696ad6f7e91fd237659`. The pre-existing change to `docs/phase-7/implementation-7-3/light-location.png` stayed outside the commits with SHA-256 `8d7899b2e9c813d20c21a5798587f6cd2229aedbf20aa66772a62c606651578d`.

**Production** `7db35759681a332c0aff469225757d4094056b7c` changes six renderer files. The [build record](verification.json) includes the three production tree IDs and digests, including the lazy desk bundle. No new layout fields, parallel state store, viewer capabilities, authorization rules or saving policy were introduced. There was no consequential departure from the [approved sequence](../strategy.md).

## Ownership and precedence

| Event | Authoritative value and action |
| --- | --- |
| Select or restore a document | [desk.js](../../../renderer/workspace/desk.js) keeps the ordered `pane.tabs` and its selected `pane.file`. Only `layout.active` chooses the current command pane. Each mounted strip measures and reveals its own selected wrapper. Horizontal browsing is local to the strip. |
| Capture a layout or leave a retained tab | A mounted viewer is authoritative for that view. The desk merges its snapshot into `pane.views[path]` and removes entries for closed tabs. [app.js](../../../renderer/app.js) captures the departing desk before remembering the changed open selection. The layout records the workspace doorway separately from the path. |
| Return to an open view | Mount from that pane's snapshot. Markdown keeps the existing live editor position cache, shared buffer and undo history. Only media stopped consulting that cache. |
| Split, move or close | [splits.js](../../../renderer/workspace/splits.js) retains the binary tree, pane IDs and shares. A new split view starts with defaults. A move into an empty slot carries the view. A destination that already has the file keeps its own state. Closing and genuinely reopening starts fresh. |
| Choose a Preset or Last File | [Preset commands](../../../renderer/workspace/presets.js) supply the selected stored arrangement, including its own per-view values. Last File, including after normal restart, uses the remembered layout. Transient changes to a different arrangement do not supersede a named Preset. Neither route replaces an existing legitimate dirty buffer with disk text. |
| Lose access or replace the session | Current Library, path, workspace and Oath checks still control admission. Navigation rechecks the layout and permission after asynchronous work. Obsolete or disposed viewers cannot commit a late load. Saved positions confer no access. |

## Direct controls in constrained panes

The [preserved driver](../investigation/evidence/navigation/evidence/run.mjs) and [check scenario](../investigation/evidence/navigation/evidence/check.js) reproduced the fault on DD-1. The implicit grid column of `.document-pane` took its intrinsic minimum from the content. The path could widen the entire column, including the body. The outer pane hid the excess. Existing flex wrapping then operated at the wrong width. Keyboard focus on the path could temporarily change that geometry.

[document.css](../../../renderer/document/document.css) gives the pane one `minmax(0,1fr)` column. [document.js](../../../renderer/document/document.js) distinguishes the earlier path from the leaf within the same heading. Earlier segments give way first. The full string remains available by title and on keyboard focus. The existing 36 em query and direct action groups still wrap. Status text can break inside the pane.

**Measured CSS pixels.** The first four comparisons use Classic Light, Standard and Comfortable. The last uses Classic Dark, Extra large and Compact. [Full boxes](controls.json) are x, y, width, height. Coordinates below are horizontal edges unless stated otherwise.

| Viewport and document | DD-1 | DD-2A |
| --- | --- | --- |
| 1060 × 742 · Study 10, pane x 480.59–1045 | Header and body 672.33 wide, Save x 1100.66–1145.92 | Both 562.41 wide, Save x 990.73–1036. Full location on focus takes 74.59 px of height. |
| 850 × 620 · dirty Edit, pane x 413–835 | Unsaved x 936.78–1029.06, Save x 1033.06–1078.33 | Unsaved x 684.45–776.73, Save x 780.73–826. Header width 420. |
| 664 × 415 · long and short notes, 236 px pane | Long header 672.33 wide, short 234 | Both 234 wide and 89.8 high |
| 1320 × 768 · PDF, image and note in nested split | Note header 672.33 in 463.69 px | Note header 461.69. PDF and image headers retained widths 542.31 and 461.69. |
| 664 × 415 · nested 170 × 142.5 document region below tabs | Long header 847.36 wide | Header 168 wide. Toolbar and body each retain 70.25 height inside the border. |

**Short-height limit.** Wrapped commands scroll within their own header. The body floor is the smaller of half the available height and two minimum command heights. An earlier one-command floor left too little PDF paper visible. The final measured local vertical ranges at the narrowest nested setting were 100 px for the note, 219 for failure or conflict, and 101 for the PDF at 195%. Users can need to scroll or Tab to later rows. Very long names still truncate at rest. All actions remain in their normal groups. No secondary-control menu or smaller commands were necessary.

The [controls fixture](../../../test/desk-controls.desktop.mjs) checked all three Markdown modes and locations in a Project, a Resource and the same Resource through its Project. It exercised the hidden, intermediate and full rail, stacked and side-by-side panes, and all 12 Classic Light/Dark × Standard/Large/Extra large × Comfortable/Compact combinations at 900 × 620 with 233.5 px side-by-side regions. It checked non-overlap, bounds, visible keyboard focus and the element under each focused enabled target in the short cases. It used Previous, Next, page entry and count, both zoom directions and Fit on the applicable viewers.

A controlled one-time rejection **before** note replacement exposed failed-save recovery. Enter on Save retried successfully and the disk contained the intended edit. A separate actual external edit produced a disk conflict. The fixture opened and cancelled Save a copy, then confirmed Reload from disk. These tests cover operability of the current controls. Saving policy and final presentation remain separate.

## Selected tabs and browsing

The [original overflow sequence](../investigation/evidence/navigation/evidence/overflow.js) selected Study 10 among twelve tabs, moved it earlier, saved the arrangement and returned through Presets and Last File. In both cases the selected identity was correct. The desk initially built the strip while detached. The connected-only scroll path was skipped and mounting only restored the document. No horizontal offset is stored in the layout. Even on connected activation, scrolling the title button alone could leave Close beyond the right edge. With a native scrollbar the old fixed 40 px strip could also expose only 25 px of a 31 px tab.

[desk.js](../../../renderer/workspace/desk.js) now measures the wrapper after connection and split arrangement. It adjusts only that strip's `scrollLeft` by the overflowing distance rounded outward, accounting for padding and the closed rail toggle. It does not focus a button. It handles changed selections, explicit reopening, moves, real width changes and text-size changes. Width observation skips active native tab drags and ignores height-only changes. Ordinary editing and refreshes leave deliberate browsing alone. [desk.css](../../../renderer/workspace/desk.css) retains the 40 px minimum, makes space for the actual scrollbar and limits the row for wrapping on keyboard focus. The existing maximum of the smaller of 18 em and 85% still fits the tested strips. A very long focused label may require local vertical scrolling.

| Case · 1060 × 742 | DD-1 | DD-2A |
| --- | --- | --- |
| Original open or backward cycle at the end, strip right 1045 | Wrapper right 1055.23 | Wrapper right 1042.23 |
| Preset and Home → Last File, strip x 480.59–1045 | Scroll 0, selected wrapper x 2923.23–3175.23, Close x 3150.23–3174.23 | Scroll 2133, wrapper x 790.23–1042.23, Close x 1017.23–1041.23 |
| Native scrollbar on restore | Client height 25, wrapper y 2–33 | Client height 35, wrapper y 2–33, Close y 5.5–29.5. Outer strip height 50. |
| Two restored strips | Both selections beyond their own right edges | Left wrapper ends at 757.67 of 760.30, right at 1042.38 of 1045. Only the right pane is current. |

The [tab fixture](../../../test/desk-tabs.desktop.mjs) also exercised startup Last File, pointer selection, Ctrl+Tab in both directions, Files activation and reactivation, a new tab, close, nested splitting, moves, resizing and rail visibility. It checked Close hit testing, retained editor identity and focus through resize, and unchanged application, tree, prose and editor scroll coordinates during ordinary editing. Browsing the left strip to zero survived editing, Files expansion and cycling the right strip.

Enlarging text can move a selection even when the viewport width is constant. An intermediate build let the right edge reach 1066.5 against 1045. The final code checks the changed text setting. One fixture assertion compared the pre-scale scroll of 2241 with 2265 after changing size back. Both positions revealed the full tab. The browsing check now compares against the actual post-scale offset immediately before the unrelated update.

## PDF and image return positions

The [mixed document](../investigation/evidence/navigation/evidence/mixed.js) and image cases reproduced on the approved build. The live viewer changed page, zoom and offsets in its closure. Its snapshot in `pane.views[path]` was correct after leaving. But the desk preferred a second, older object from the pane's Markdown position map on remount. A later capture could then record the reset viewer. [Direct readings](media.json) distinguish the rendered view from the saved fields.

| Existing view | Before leaving and in the snapshot on both builds | Return on DD-1 | Return on DD-2A |
| --- | --- | --- | --- |
| Sampling.pdf · 1320 × 768 | Page 2, zoom 1.953125, displayed 195%, x 0, y 0. Paper 586 × 410 with no scroll range. | Page 1 in Fit, also after setting it again and using Home → Last File | Page 2 at 195% by both routes |
| canopy.jpg · 1060 × 742 | Zoom 3.0517578125, displayed 305%, x 126, y 118. Image 2197 × 1230. | Fit, x 0, y 0 | 305%, x 126, y 118, identical extent |

[desk.js](../../../renderer/workspace/desk.js) passes the saved per-view media fields directly. [media.js](../../../renderer/document/media.js) holds offsets while the surface is loading. PDF placement needs the actual page dimensions. Image placement needs the loaded image with its scaled width. Both require a nonzero viewport. A resize observation can complete placement if the viewport was still empty. Once ready, the live area supplies offsets. Later canvas paint or text-layer completion cannot pull the reader back. There is no restoration timer.

An intermediate split test found another loss. Moving a retained host under a new split disconnected its DOM and changed the live image from (237, 261) to (0, 0). The desk now avoids a provisional append, saves live strip and viewer offsets around the existing split mount and places them against the resulting geometry. This keeps the same viewer and leaves ordinary updates alone.

The [media fixture](../../../test/desk-media.desktop.mjs) checked the following final rendered results.

- Two JPEG views retained 381% at (237, 261) and 156% at (39, 7) after splitting and resizing. A newly split view began in Fit. A moved PDF and a second view of that PDF restored independently from a nested Preset, both on page 2, at 381% (183, 139) and 125% (0, 0).
- Explicitly choosing the older Canopy Preset returned to 305% (126, 118) after 381% (237, 261). Closing a pending image and opening a fresh tab started in Fit. A subsequent normal restart and Last File restored 244% (133, 89).
- Hiding the sidebar widened the PDF viewport. The horizontal maximum fell from 617 to 136, so x 447 clamped to 136 while y 159, page 2 and 381% survived. The next return retained that valid position. Exact offsets are possible only within the new scroll range.
- **Controlled delivery.** The fixture held genuine successful PDF GET and image HEAD responses in the disposable renderer. Current views resumed, while a different selection, close, Home or replacement Library did not acquire the abandoned surface. Snapshots while loading still contained the requested offsets. Generation checks and disposal invalidate obsolete requests and rendering work.
- **Access change.** The Project Review could open a PDF through an attached Resource. Under an active Oath the fixture detached that Resource, waited for the desk to leave and released the held response. Neither a stale tab, name nor PDF appeared. Path resolution rejected access and a new media request returned 403. The old session test separately replaced the Library. Continued restrictions after fulfillment, scope contraction, handoff, release and recovery are covered by the existing authorization, sidebar, move and Plan/Oath workflows. Restricted Plan routing is unchanged.

## Native drag initiation

**Open qualification.** In the [original traces](../investigation/evidence/navigation/evidence/prefix.jsonl), trials 2 and 6 timed out after eight seconds. After selecting Results.md the second pointerdown targeted that title at about (777, 17.5). The original tracer next saw a click on a DIV near (598, 13). It recorded no dragstart, dragover or drop. Order stayed Results copy.md then Results.md. The tracer did not capture held movement, exact hit testing or native data at the failure. A press reached the title, but the evidence cannot establish whether the remaining input was valid for native initiation. There is no demonstrated insertion error or successful drop missed by the fixture.

| Comparable input | Original investigation | Approved DD-1 | DD-2A |
| --- | --- | --- | --- |
| Original prefix, unchanged selection and drag, fresh process and Library per trial | 4/6 | 6/6 | 6/6 |
| Same input with extra event and geometry logging | — | 2/2 | 2/2 |
| Separate ten-tab exercise, four gestures per completed run | — | 1/1 | 1/1 |

The historical settled and ten-step variants each passed six times. Neither substituted for the original driver here. The first strict DD-1 overflow assertion stopped **before dragging** at x 1054.73 against 1045. That failed observation is in [drag.json](drag.json) under `before.initialOverflowCheck`. A separately labelled baseline run measured the overhang and exercised the gestures. The candidate kept the strict fit assertion.

In the first instrumented candidate run at 2560 × 1343 and scale 1, selection briefly made the application inert. The desktop regained interactivity at 16.7 ms. The second press at 26.7 ms hit the trusted draggable title at (777.17, 17.5) inside (737.16, 3, 80.03, 29). Held pointer and mouse movement reached Results copy.md at (598, 13). Native dragstart fired at 47.9 ms. The handler set `application/x-itacan-tab` with the Results.md path and move effect. Pointer cancellation, dragover, drop at 50.3 ms and dragend followed. The original assertion observed Results.md ahead of the copy. The instrumented fixture also read saved layouts and compared the live and committed arrangements in the overflow sequence.

The [driver](../../../test/desk-drag.desktop.mjs) uses Playwright pointer input and Chromium's native drag path. It dispatches no synthetic drag events. It retains the original timeout. The extra observations cover focus, inert state, held movement, target, payload, strip offsets and geometry. No instrumented source or target shifted horizontally from the press through drop. The crowded sequence covered leading and trailing reorders after browsing, edge splitting, cross-pane movement, subsequent selection and closure. The selected wrapper ended at 1042.73 against 1045 on opening, 758.80 against 760.30 in the left split, then 1042.11 against 1045 after collapse.

[desk.js](../../../renderer/workspace/desk.js) still binds the native source and applies moves. [pane-drop.js](../../../renderer/workspace/pane-drop.js) still computes the destination and insertion index. Neither the initiation sequence nor the insertion algorithm was changed. The new reveal runs after a committed move. Because both builds passed the same input trials, the evidence cannot show an improvement in initiation reliability. I would keep this open without blocking DD-2B review. If the failure recurs, capture held movement, hit testing, inert transitions and native data on the failed attempt before changing the gesture.

## Saving, workspace and recovery checks

- The tab fixture edited one Manual buffer through two views, observed the update in Read, resized, moved and closed tabs, and restored a Preset without losing the dirty contents. It delayed a successful save reply **after** the real disk write, edited again and cycled tabs. The first bytes remained on disk, the newer edit remained unsaved in both views and only a second explicit save wrote it. The media fixture separately checked recovery draft and disk contents across media and an older Preset.
- The existing suites exercise Automatic reconciliation, shared editing and undo, serialization, recovery drafts, exact-byte verification, external conflicts, managed moves and draft relocation, dirty close and restricted exit. DD-2A changes no main process, preload, filesystem transaction or shared contract. Recovery and replacement checks use disposable Libraries.
- All 25 DD-1 sidebar observations matched the approved trace by deep comparison. These include Home, full workspace, identity, filter and Root, return folder, active-parent creation, attachments, Files and Tasks expansion, keyboard operation, local scroll anchors, serialization and restart. The 532 px ordinary rail retained panel heights 469.48 and 201.22. Drag inputs 141, 140, 159 and 160 still produced widths 170, 0, 0 and 170. Expansion remains transient. The ordinary comparison PNGs are byte-identical.
- Existing fixtures include a generated external file transfer, controlled Oath clock and picker responses. These differ from the native tab drag trials. No production test hooks were added.

## Verification and replay

Windows, Node 24.22.1 and Electron 45.4.1. The production build passed. A byte comparison verified all 28 main files, nine contract files, the renderer entry HTML and 82 in-memory esbuild outputs against the compiled app. The [Windows launcher](launcher.json) checked 17 build files and served nine matching hashes, including app JS and CSS. Open Itacan.cmd opened a fresh profile offline, exercised Home navigation and persisted a Calendar event without external requests. The [verification record](verification.json) retains the commands, exit codes, timings, sample geometry and individual rename results. All 20 commands in the final series exited zero. Build, drag, historical replays, launcher and offline verification are separate.

| Suite | Result |
| --- | --- |
| Domain and foundation | 149 passed, no skips. The four new desktop fixtures are separate. |
| Appearance laboratory | 120 combinations plus existing component and keyboard checks |
| Saving | 11 tests |
| Failure and recovery | 50 reported checkpoints |
| Authorization and navigation | 25 checkpoints |
| Managed relocation | Six compiled tests, 13 move-scope checkpoints, 11 Windows rename-back trials with successful reopen |
| Sidebar | 25 ordinary records, two separate Oath and replacement records |
| Continuity | Controls 9 baseline and 37 candidate observations. Tabs 6 and 29. Media 3 and 13. Counts include readings within a workflow. Drag trials are reported separately above. |
| Other compiled workflows | Ordinary desktop, navigation, Preset saving and retry, Commitments, Plan/Oath, Calendar, read-only recovery and offline 1,000-note search passed. |

From Itacan, use the long Windows temporary path with fresh disposable data. Run input-driven checks serially. The launcher script uses the ordinary Windows entry point.

```powershell
$env:TEMP = Join-Path $env:LOCALAPPDATA 'Temp'
$env:TMP = $env:TEMP
$run = New-Item -ItemType Directory -Path (Join-Path $env:TEMP ([guid]::NewGuid().ToString()))
$out = $run.FullName
npm.cmd run build
npm.cmd test
npm.cmd run test:design-lab
node test/desk-controls.desktop.mjs --evidence "$out/controls/after"
node test/desk-tabs.desktop.mjs --evidence "$out/tabs/after"
node test/desk-media.desktop.mjs --evidence "$out/media/after"
node test/desk-drag.desktop.mjs prefix 6 "$out/drag/after"
node test/desk-drag.desktop.mjs observe 2 "$out/drag/after-events"
node test/desk-drag.desktop.mjs overflow 1 "$out/drag/after-overflow"
node test/desk-sidebar.desktop.mjs --evidence "$out/sidebar"
node test/desk-sidebar.desktop.mjs --oath --evidence "$out/oath"
node test/document-saving.desktop.mjs
node test/document-failures.desktop.mjs
node test/document-authorization.desktop.mjs
node test/document-relocation.desktop.mjs
node test/rename-back.mjs --long
node test/move-scope.desktop.mjs
node test/desktop.mjs
node test/navigation-desktop.mjs
node test/preset-save.desktop.mjs
node test/commitments.desktop.mjs
node test/plan-oath.desktop.mjs
node test/calendar.desktop.mjs
node test/recovery.desktop.mjs
& .\docs\calendar-refinement\cal-4\launcher.ps1 -OutDirectory $out
node docs/document-desk-refinement/investigation/verify.cjs
node docs/document-desk-refinement/dd-1/verify.cjs
node docs/document-desk-refinement/dd-2a/verify.cjs
```

For the starting comparison, the three continuity fixtures ran with `--before` against compiled DD-1, with separate destinations. Drag prefix and observe used the same counts, and the crowded baseline used `--before` to retain the observed overhang. For the [historical replay](replay.json) the harness redirected the preserved navigation driver's output directory to temporary storage and ran `check` and `overflow` against both builds. The scenarios themselves were unchanged. The earlier media run recorded the JS digest only. The original DD-1 launcher, baseline controls and drag records independently agree on both JS and CSS. During fixture development a close wait encountered the optional Progress question. The restart check now handles Close without reporting when offered and waits for normal exit.

## Evidence integrity

[Gallery.html](Gallery.html) works as a standalone offline file. It embeds 28 original PNGs in 15 comparisons. The [inventory](index.json) gives source, revision, dimensions, SHA-256 and exact duplicates. The historical N06 reference comes from the original investigation. Other baseline images come from the approved build or, for the ordinary sidebar, its DD-1 gallery. Controlled cases are labelled. The Preset and Last File captures matched byte for byte within each build. Both PDF departure captures also matched. Each identical pair of source files shares one entry in these cases.

[verify.cjs](verify.cjs) checked every embedded PNG signature, size, hash and source byte sequence, including duplicate sources, with the original capture root as its optional argument. A second run without that argument checked the committed evidence independently. The offline test copies just the gallery to an empty folder, disables networking, decodes every image, exercises all comparisons, selectors, swap, single view, native size and Escape, and requires zero additional requests and zero page errors. Both runs passed. The verifier also checks the baseline launcher identity, selection geometry, media returns, keyboard and drag observations and recorded exits.

## Qualifications and Product review

- **Review requested** for the three continuity corrections, the localized scrolling trade-off in short panes and carrying forward the two historical native initiation failures. No additional product direction was needed to keep the controls direct. The measurements describe this build and machine. They are not new design breakpoints.
- [DD-1 qualifications](../dd-1/README.md#qualifications-and-stop) remain, including historical attachment/navigation and interactive-close timeouts, and the accepted extra scrolling and deeply nested filename limits in extreme sidebar dimensions. Earlier scoped-search qualifications remain despite successful offline search here.
- The [separate Windows replacement refusal during polling](../dd-0a/authorization/README.md) still has an unknown lock holder. The [synthetic redo observation](../dd-0b/renderer/README.md) remains open. Ctrl+Shift+lowercase-z undid another group in that harness. Ctrl+Y and Ctrl+Shift+uppercase-Z restored the intended edit. Discard before a subsequently cancelled Library picker remains consequential.
- The [earlier investigation](../investigation/Strategy.md), [Phase 7](../../phase-7/closure.md), [Tasks](../../tasks-refinement/closure/README.md) and [Calendar](../../calendar-refinement/closure/README.md) qualifications still apply. They include Project reordering, compact Plan completion, Progress restart timing and temporal-formatting differences. The existing Files activation mode-precedence discrepancy stays with DD-3.
- Coverage is limited to the tested Windows renderer, fonts, scale, inputs and fixture dimensions. Physical mouse and keyboard variants, touch, assistive technologies, other languages and platforms need further assessment. Repository-wide dependency review, artwork clearance and previously blocked temporary-profile and runtime cleanup remain outstanding. No broad cleanup was attempted.
- [Saving](../dd-0a/README.md) and [managed relocation](../dd-0b/README.md#limits-and-stop) retain one-writer and completed-write assumptions. Concurrent external changes, incomplete recovery evidence, forced exit with edits only in memory and physical power loss remain limits. No comprehensive durability, accessibility compliance, platform equivalence or release-readiness claim follows from these checks.

**Stop at DD-2A.** DD-2B presentation, DD-3 saving and mode policy, DD-4 fidelity and Phase 8 remain unstarted. Read remains the initial default. Consolidation and publication require separate authorization.
