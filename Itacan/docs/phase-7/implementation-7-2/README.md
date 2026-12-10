# Phase 7.2 · Desk and editor

**Product approved Phase 7.2**, including the final drag-collapse and reopening implementation and verification at `bb616fb6a58b7fb77e3853d33de4782e0bcdd55f`. The measurements, manual adjustments and verification qualifications below remain the reference. [Measured refinement](#final-rail-gesture) · [Adjustment guide](../../ui.md#adjust-the-document-desk)

Product approved Phase 7.1 and the independent coexistence of both physical Resource folders in `ca0ff17a4219f05b1542ccf467370d6b8c8c3d1e`. The original desk adoption evidence covers renderer tree `376ab24f079606d4f499397064b6c0efe93f3bd8` on `implementation/phase-7-2-desk`. The production renderer, including its loaded desk module, matched the build in the ordinary checkout. [Phase 7.1 approval and qualifications](../implementation-7-1/refinements/README.md) · [Original served hashes and geometry](results.json)

## Final rail gesture

The desk previews the pointer position through the existing captured divider. Last File and Presets continue to read the committed layout. The divider stays at the leading edge while closed, so the same pointer can reverse direction or a new drag can start there. A pointer close moves focus from a hidden rail control to the visible toggle. Escape or cancellation restores the original rail control if focus was moved there by the collapse.

| Production check | Result |
| --- | --- |
| Continuous resizing and reversal | The rail followed the pointer to 320 px. At 141 px it still displayed the 170 px minimum. It closed at 140, stayed closed while the pointer traversed 145, 159 and 153, and reopened at 160. A second reversal in the same capture ended open at 287 px. A fresh closed-edge drag continued to 320 px. |
| Cancellation and focus | Escape, a delivered pointer-cancel event and loss of capture restored an open 287 px rail and its focused search field. Starting closed, Escape and pointer cancellation after reopening to 241 px each restored the closed state. Explicit reopen recovered 287 px. Cancelling from the responsive default retained the absence of a custom width. |
| Narrow viewport and keyboard | At 680 px the 480 px preference displayed at 408 px. Dragging against the ceiling, collapsing, reopening and widening recovered 480 px. At 1440 px, Left stepped from 564 to 282 and then closed onto the toggle. Right at the closed edge recovered 282. End recovered the responsive 564. |
| Last File and Presets | After a pointer collapse, a cold Last File restored closed with the 287 px preference. Open and closed Presets independently restored their corresponding states at 287 px. A second cold Last File restored open at 287 px. |
| Adjustment and scope | Temporary floor/collapse/reopen settings of 185/120/150 px produced the corresponding transitions. The dashboard Files surface exposed no draggable divider. A document split restored its 50% share on Escape, then accepted 54% on release with the rail still at 287 px. |

The focused replay passed in Windows Electron 45.4.1 against the production build in a disposable standalone library. It checked the loaded desk bundle against the built bytes and recorded zero renderer exceptions. Pointer cancellation was delivered to a real captured divider through a synthetic cancel event. Physical touch input and spoken Narrator output retain the qualifications below. [Pointer traces, saved layouts and build hashes](rail-refinement/results.json) · [Closed desk and Presets](rail-refinement/desk-rail-closed.png) · [Gesture checks](rail-gesture.mjs)

## Desk presentation

| Production capture | Observed geometry in CSS pixels |
| --- | --- |
| [Classic Light](desk-light.png) · [Classic Dark](desk-dark.png) | At 1440 × 900 the default rail was 564 px and the document pane 856 px. The active document, mode choices, save status and Save shared a 38 px toolbar. |
| [Two document views](desk-split-edit.png) | Two 425.5 px panes displayed the same note in Live Preview and Edit. Each toolbar occupied 57.8 px with the path on its own line. The views retained different scroll positions. |
| [Classic Light, enlarged text](desk-constrained.png) · [Classic Dark, enlarged text and Compact density](desk-constrained-dark.png) | At 740 × 740 and 680 × 660 the user-adjusted rail was 204 px. The document panes were 516 and 456 px wide, respectively. Their toolbars used 65.33 px. All captured toolbars and viewports had zero horizontal overflow. |
| [Closed rail with Presets](desk-rail-closed.png) | The visible toggle opens the existing Presets menu through right-click or Shift+F10. A closed rail can be saved and restored from this surface. |

The rail heading opens its workspace root. File rows, folder disclosure and the filter retain their original navigation behavior. The compact New folder command sits beside the filter. The active file has a tinted row and leading marker. Tasks uses the established icon, Add command and task rows with the current document as the creation context. Its separator is local to the 7:3 rail. Tabs group each activation target and close button in one face. The active pane adds the accent outline to its current tab. Keyboard focus can reveal the full filename and path. The document owns its wrapping toolbar and the three separate Markdown mode controls. [Shared tree](../../../renderer/workspace/tree.js) · [Desk](../../../renderer/workspace/desk.js) · [Tasks](../../../renderer/tasks/tasks.js) · [Document tools](../../../renderer/document/document.js)

## Routing and commands

- The rail’s **Open workspace** folder command carries its logical Project. Previously, using that command on an attached folder could open the physical Resource dashboard. The renderer opened Research / Field records from the rail and returned to the River transects dashboard with that physical folder selected.
- Each opened tab can store `views[file].workspace` next to its existing pane-local positions. A Project view and a Research view of the same file survived a Preset round trip with their respective rail identities. Both editors still shared one physical buffer and undo history. Older layouts retain their fallback resolution. The existing path rewrite and Research migration include this optional field. The authoritative Oath layout check covers the stored tab contexts.
- Files and the rail use the same eligibility check and existing Plan command for openable files. A second request for an existing member was disabled. The contextual task editor continues to open for a new task at the active attachment and for edits to a selected task. The current task and file operations still pass through their domain checks.
- Saving a Preset uses the logical workspace’s explorer. The explicit toggle preserves the preferred rail width. The rail and split dividers expose their values, and keyboard closing the rail places focus on the surviving toggle. [Layout and scope](../../../contracts/oath-layout.cjs) · [Desk persistence](../../../renderer/workspace/presets.js) · [Shared open and Plan actions](../../../renderer/workspace/tree.js)

## Rail comparison

The original comparison at `975f20c` drove the then-current standalone divider, then mounted the Hub controller on the same production desk. The temporary comparison driver is preserved in that revision at `Itacan/docs/phase-7/implementation-7-2/rail-comparison.mjs`. Its measurements and captures are retained below. [Hub source](../../../../.obsidian/plugins/hub-project-menu/lib/ui/note-rail.js) · [Historical pointer traces](results.json)

| Operation | Standalone production | Hub controller on the desk |
| --- | --- | --- |
| Continuous inward drag and reversal | Followed the pointer to 170 px. At requested widths of 141, 140, 159 and 160 px the rail stayed open at 170. Reversal continued smoothly to 287 px. | At 141 px it still showed 170. At 140 it closed. On the way back it stayed closed through 159 and showed 170 at 160, on the same captured drag. A fresh drag from the closed edge also reopened it. [Closed trial](rail-trial-closed.png) · [Reopened trial](rail-trial-reopened.png) |
| Previous open width | The toggle reopened at 287 px. Home placed focus on the toggle and Enter reopened at the saved width. | The toggle restored 287 px after explicit close. A drag passing through 170 before collapse retained **170** as the preferred width. |
| Narrow window | At 680 px, a 480 px preference displayed at 408 px and returned to 480 when widened. Deliberately dragging outward against that ceiling saved 408. | The same ceiling displayed 408. Dragging outward past it retained the 480 px preference for a wider window. |
| Cancellation | Escape and a delivered pointer-cancel event each restored the original 287 px. | Pointer cancellation committed 219 px. Escape during a later drag allowed release at 247 px. |
| Keyboard and focus | At 1440 px, Left moved from 564 to 282, then closed. Right or End restored full width. The toggle retained focus on keyboard reopen. | The closed edge retained focus after Home. Right reopened to half width and End restored full width. With the rail filter focused before a pointer close, Chromium returned focus to the document body in this host. |
| Last File and Presets | Open and closed Presets each retained a 287 px preference. A cold Last File restored the closed state. | The measured closed/170 and open/271 values round-tripped through the ordinary layout store and Preset commands. A cold Last File restored the closed trial values with the experiment removed. |

The original recommendation favored the standalone floor and explicit close. Product selected the Hub gesture with preferred-width retention, reversible cancellation and a surviving focus target. [Final implementation](#final-rail-gesture)

## Verification and qualifications

The production build, all 77 domain/foundation tests and the focused Electron workflows passed. In the desk fixture the two scroll offsets measured 0 and 7704 px after editing and undoing the same text across panes. The separate 897,196-byte manuscript passed its cross-pane undo and independent-scroll assertions. The offline desktop workflow covered manual saves, a real disk conflict and recovery copy, link navigation, split/tab operations, reading-position and draft restoration. PDF page two, the PDF text layer and decoded-image zoom were exercised through the desk. The deterministic Preset failure/retry and read-only recovery workflows passed. [Command results](verification.txt) · [Renderer replay](review.mjs)

A one-minute Regular Oath permitted the Project’s attached Research file, denied the private Resource note and withheld a mixed-context Preset. The same checks passed after fulfillment while the Oath continued. The pledged task’s Delete and duplicate Plan command stayed disabled. The existing Files/Oath replay and commitments workflow passed alongside this desk proof. The Research interruption test’s child now uses the same fixed clock as its parent. The earlier run exposed an unrelated Plan rollover in the fixture when it inherited the host date. [Permission results](results.json) · [Migration regression](../../../test/research-migration.test.mjs)

The captures and pointer/keyboard measurements used Windows Electron 45.4.1 with disposable libraries and profiles. The host focus result applies to the mounted comparison. Physical touch cancellation, native tooltip timing, spoken Narrator output, other platforms and physical multi-device synchronization retain their existing qualifications. Navigation-position, scoped-search, navigation-close and intermittent Project reordering remain in their originating records. The prototype artwork requires clearance or replacement before public distribution. [Phase 7.1 qualifications](../implementation-7-1/refinements/README.md#verification) · [Phase 6 historical record](../../phase-6/README.md#source-acceptance-and-retained-qualifications)

From the ordinary Itacan checkout, run `npm.cmd run build`, then `node docs/phase-7/implementation-7-2/review.mjs --rail` for the focused final checks. The replay writes its results under `rail-refinement/` and uses a disposable standalone library. The earlier desk, manuscript, recovery, permission and prototype comparison evidence remains attached to its original build.
