# DD-3 · Mode and saving controls

**13 December 2026 · Awaiting Product review** on `implementation/document-desk-refinement`. [41 original PNGs in 25 comparisons](Gallery.html) · [Capture inventory](index.json) · [Mode and command observations](commands.json) · [Saving and authorization](saving.json) · [Failure and recovery checkpoints](failures.json) · [Verification and identities](verification.json) · [Manual adjustment guide](../../ui.md#adjust-document-continuity)

The Files reset is corrected. The ellipsis beside the document name now gives direct access to Read, Live Preview, Edit and Save. Ordinary Automatic saving leaves the location row clear. Manual keeps direct Save. Each view reflects its own mode and the shared document's saving state. A selected problem keeps its explanation and applicable remedies in the header.

The [approved register](../decisions.md) assigns A2C and D2A to [this batch](../strategy.md). **Read remains the initial default.** No Live Preview fidelity, parser, mathematics, new editing features or D1B work is included.

## Revisions and scope

| Boundary | Local record |
| --- | --- |
| Starting candidate | `72bfbbd6685db6afc660df242d16f3d99ac55f2a` with DD-2B production `d7399bb03e740edba88e19d6dc4f25b61eb2eb2e` and DD-2A approval `cd6f2d6` |
| [DD-2B Product approval](../dd-2b/approval.md) | `15cd9309705a2bf5e30b6807d22faec69e4d4627` records the accepted calibrations and all five comparisons separately |
| DD-3 production | `62380b71751e534ce5c8421c3ce47911c7b6f179`, then `de1187597708073b028765be2ce931993b3b1132` for the additional Files edge case. The latter is the production identity for this review. A follow-up production commit preserves the first attempt and its failed observation. Verification and documentation have their own boundary. |
| Production trees | renderer `7cddd049d21a439b1864e68c80b31c108c14519e`, main `049b5248b9b7ab0f4b11a9cbb0cded4b2545e6dd`, contracts `d0655f24450cc78d706f61bbfecca5111ec8e248` |
| Published baseline | Local `main` and `origin/main` retained `62d2c63627e53040ea492696ad6f7e91fd237659`. One ordinary checkout. No publication or remote modification. |

The initial check covered all 14 approved decisions, the four preceding approvals, the approved production trees and matching DD-2B build. The investigation's 68 inventoried files and 103 embedded PNGs passed independent verification, as did [DD-1](../dd-1/Gallery.html) (26), [DD-2A](../dd-2a/Gallery.html) (28) and [DD-2B](../dd-2b/Gallery.html) (48). Their reports and captures remain historical records. The unrelated pre-existing `docs/phase-7/implementation-7-3/light-location.png` change retained SHA-256 `8d7899b2e9c813d20c21a5798587f6cd2229aedbf20aa66772a62c606651578d`.

## D2A · Reproducing the Files reset

The [investigation](../investigation/Investigation.html) showed a chosen mode being lost through Files and a failed save disappearing when a different document took focus. The [historical decisions](../investigation/Decisions.md) and [DD-2B presentation](../dd-2b/README.md) establish the starting UI. The baseline had the ellipsis, three permanent mode buttons, Save and routine status. DD-2B had already reserved each tab's status slot.

The same compiled Windows scenario used a disposable Forest survey Project, `Companion.md`, the Read default and Automatic saving. The test read the rendered source/preview, the selected file and the actual `itacan-work.json` after transitions. [Original and repeated steps](commands.json) include the failed reproduction. The baseline Read frame after Files is byte-identical to the initial frame.

| Operation | Approved DD-2B | DD-3 |
| --- | --- | --- |
| Choose Live Preview and select its tab again | Live Preview, both mode fields `"live"` | Same |
| Activate Companion again through Files | Read, `pane.edit=false`, stored file view still `"live"` | Live Preview, both fields `"live"` |
| Verify the note | Original bytes | Original bytes, no save requests during the mode sequence |

**Cause.** In [app.js](../../../renderer/app.js), `navigate` supplied the default for every implicit note route before [desk.js](../../../renderer/workspace/desk.js) could tell whether it was selecting a tab. `addTab` assigned it to the pane even for an existing file. The default could disagree with the per-file view. The fix passes route intent and the new-view preference separately. `viewMode` takes the selected pane's `edit`, otherwise `views[file].editing`. A missing mode in existing layout state has the established safe Read fallback. Explicit `false` is a meaningful Read choice. `saveView` preserves the newly resolved mode when a snapshot happens before the new presentation paints.

### Precedence and route inventory

| Entry | Resolution and evidence |
| --- | --- |
| New view or genuinely closed and reopened view | `ctx.newDocumentMode` maps Settings `read`, `live` and `source` to `false`, `"live"` and `true`. Each preference passed a fresh open and a close/reopen with a different previous mode. The buffer cache carries no global presentation preference. |
| Existing tab, current or background file through Files | Preserve the activated view in that pane. Repeated Files and tab activation passed across all three defaults, ordinary Project and Resource ownership and the same attached note through the Project. Changing the default while Edit and Read were open kept both. |
| Ordinary navigation | Workspace and sidebar Files, name search, ordinary Plan targets, History, Progress document visits, plain inter-document links and opening a saved copy use ordinary destination resolution. [report-card.js](../../../renderer/progress/report-card.js) and [preview.js](../../../renderer/document/preview.js) drop unnecessary Read intent. A new copy no longer forces Edit. Existing context and authorization checks still apply. |
| New split | The selected file inherits its source mode. A tab's Split right/below supplies that tab's mode explicitly so it works for an inactive source too. Files opening the current Read into another pane under a Live Preview default kept Read. An unrelated file used Live Preview. |
| Native Files edge split | In `62380b7`, `moveTab` created the empty target before reading its source. Dragging Companion onto its own right edge produced Edit / Read. [Pair 4](Gallery.html) preserves this failure. `de11875` takes the matching target or current view before creating the pane. The rerun produced Edit / Edit, and dropping Riverbank instead produced Edit / Read. Drag initiation, transfer, insertion and split hit testing are unchanged. |
| Moving a tab | Snapshot its view, carry it when absent and activate the existing destination when already present. The observed moved view retained Edit. A destination already holding Read kept Read without another copy. |
| Explicit Preset and return | The existing restoration path owns whole layouts. A named Edit / Read pair was changed to Live Preview / Edit. Home → Last File returned the latter. Restoring the older Preset returned Edit / Read. Workspace → Last File and a new process → Last File kept that recorded pair. Startup still follows the application's ordinary entry flow. |
| Explicit content navigation | [context-search.js](../../../renderer/ui/context-search.js) supplies Edit and a line for source matches. The test selected the actual line containing “survey markers”. Filename search retained Live Preview. A link to a different file with a heading fragment requests Read to scroll the rendered heading. Same-file fragments stay in the rendered document. Progress's preview callback forwards this link intent. |
| Explicit mode choice | [documentView](../../../renderer/document/document.js) calls the established `mode` path. It records the pane choice, updates or creates the editor as appropriate, retains selection and scroll state and remembers the layout. No document write is needed for the choice. |

**Ownership.** The text, undo history, saving and draft queue remain in one session buffer per physical note. The binary split layout and its existing pane identifiers, selected files and positions remain authoritative for views. A shared Manual draft appeared in Edit and Read at once. Changing the other view to Live Preview and back retained the first editor's contents and both dirty markers. Closing one copy did not prompt. Closing the final dirty Read view did. Cancelling preserved the draft and contextual Save persisted it.

### Commands and permissions

[header.js](../../../renderer/document/header.js) composes the existing document trigger. The Markdown provider supplies Read, Live Preview, Edit, then Save. A second rule precedes Reveal in Workspace and Copy path. [menu.js](../../../renderer/ui/menu.js) and [shared.css](../../../renderer/ui/shared.css) add optional separators and shortcut metadata. The existing `menuitemradio` check uses the `currentSort` icon role. Focus remains independent. Media supplies no Markdown provider.

`documentCommand` checks the current pane, selected path, original mounted root or trigger, layout, document collection, session, permissions and workspace relationship. Attached actions refresh work and check again. Location actions keep their earlier physical-path preflight. Existing pointer and focus behavior activates the originating pane. A keyboard invocation from the noncurrent pane changed that pane alone. The tests also exercised arrows, Home/End, wrapping, Enter, Escape, return focus and viewport placement. Replacing the tab removed its open menu. A held attached-file mode command was rejected after Preset replacement. Detachment before dispatch also rejected Edit without a write.

A voluntary Read view can save the shared draft when authorized. A checked mode grants no permission. Main still enforces the active Library, recovery state, Oath and actual file operation. Unavailable views are withdrawn or rejected. A filesystem write refusal still takes the existing failure path. The restricted Plan route remains intentional. No permission preference or migration was added.

## A2C · Saving and recovery

[Buffer and Documents](../../../renderer/document/buffers.js) remain authoritative for acknowledged contents, intent, pending writes, explicit saves, reconciliation, draft backup, recovery and close. `saveFeedback(buffer)` in [header.js](../../../renderer/document/header.js) projects those fields once for both `documentView.update` and the unchanged [watchTab](../../../renderer/workspace/tab-labels.js). The presentation takes a failure first, then recovery, draft or activity warnings, then pending/dirty, then clean. The accessible description includes the physical path and applicable detail. Simultaneous warnings are retained in the text.

### Command and state matrix

The following applies to authorized Read, Live Preview and Edit views. The direct button and contextual command have the same eligibility, `buffer.dirty || !!buffer.draftError`. The configured shortcut invokes that same guarded action. When eligibility changes with the menu open, `syncSave` updates the menu button and moves focus to the checked mode if the focused Save becomes disabled. Copy path and Reveal remain distinct from Save a copy and Reload.

| Buffer and tab | Automatic header | Manual header | Explicit Save and recovery |
| --- | --- | --- | --- |
| Clean, empty reserved slot | Name, ellipsis | Name, ellipsis and disabled Save | Menu Save disabled. No routine Saved label or toast under either policy. |
| Dirty, dot, “Unsaved changes” | Ordinary row | Enabled Save | Menu and shortcut can save. Existing Automatic eligibility still governs the timer. |
| Pending, dot, “Saving…” | Ordinary row | Direct Save follows eligibility | During writing, the write itself counts as dirty. Another explicit request waits on the pending promise. Once acknowledged, any remaining draft cleanup uses actual eligibility. No second parallel replacement. |
| Known rejection, exclamation | Persistent Save failed, direct retry when eligible | Same explanation and ordinary Save | Save retries through the existing revision check. Save a copy and Reload from disk remain direct. |
| Uncertain write, exclamation | Persistent Save unconfirmed | Same | Preserve the intended draft. Retry verifies the earlier intended bytes before any further write. Copy and Reload available. |
| External revision, exclamation | Disk conflict and actions | Same | Normal Save cannot bypass the expected revision. Save a copy preserves the local version. Reload requires confirmation when dirty. |
| Original unavailable after a protected copy, exclamation | Explanation and applicable actions | Same, with Save governed by eligibility | A verified copy can discharge the close guard without claiming that the original was updated. |
| Recovered draft, diamond | Recovered draft and direct Save when eligible | Same | No silent overwrite on recovery. Use explicit Save or existing close/discard choices. A divergent version takes the conflict route. |
| Recovery draft update or removal failed, diamond | Persistent precise warning and eligible Save | Same | With unchanged clean disk contents Save retries draft cleanup alone. A successful note write can coexist with a draft warning. |
| Missed activity update or possible gap after exact verification, diamond | Persistent activity message | Same and the ordinary Save button | The acknowledged note can be clean. No artificial dirty flag or retry of acknowledged content. A later real edit remains saveable. |
| Oath, unavailable Library or recovery restriction | Existing restriction or withdrawn view | Same | No menu or shortcut opens an alternative write path. Main remains authoritative even if a command was available before the restriction. |
| PDF and image | Existing direct viewer controls | Same | Reveal in Workspace and Copy path only. No Markdown mode or saving commands. |

Copy and Reload stay unavailable while the buffer has a pending write. They appear for `buffer.failed`, including conflicts and uncertain outcomes. Cancelling either operation leaves the local contents protected. Confirmed Reload rechecks availability, pending state and intervening edits. The ordinary Save button retains its label when it is the retry action.

**Activity warning ownership.** A transient Library notice previously identified no persistent tab. [main/app.cjs](../../../main/app.cjs) now returns the revision and the result of the existing activity callback in one successful `save-note` response. `Buffer.write` associates the notice with the correct note. A known metadata fault says “Activity record could not be updated”. Exact-byte recovery after a rejected reply says “Activity record may be incomplete”. Both preserve the real document revision. The warning belongs to that buffer until the next accepted baseline or reload. It survives tab and mode changes. Closing the buffer or process can end the warning's lifetime. No preload, shared contract files, filesystem operation or on-disk schema changed.

**Settings.** [settings.js](../../../renderer/settings/settings.js) clarifies “Applies to new Markdown views. Open views keep their selected mode.” Existing explicit defaults, reading width and saving policy remain intact. `shortcutLabel` uses the same Library binding as keyboard dispatch, honors device overrides and renders the platform modifier. The checked Windows cases were Ctrl+S, reassigned Ctrl+Shift+S, device Alt+S and omission when a different device command shadows Ctrl+S. The existing model has no separate disabled value for a Library binding. An unavailable shortcut gets no invented label.

**Persistence checks.** The one-second Automatic debounce, serialization, expected revision, byte verification, draft model and normal-exit guard remain those of [DD-0A](../dd-0a/README.md). Policy changes now notify mounted listeners after the existing timer decision. Switching to Manual cancelled a waiting timer and preserved the recovery draft. An already-issued write settled without saving a newer Manual edit. Switching back to Automatic scheduled the dirty contents and retained the mounted editor. A held Automatic reply, newer input, mode changes, a tab change and repeated menu and keyboard Save produced two writes in order, `Automatic explicit` then `Later intention`. Manual undo during another held reply left the earlier intent unsaved until the reassigned shortcut persisted it. [Saving traces](saving.json) and [fault checkpoints](failures.json) include actual disk, revision and device draft observations, including BOM and line-ending changes, retries, missing paths, copy, restart and reload.

**Background behavior.** With the strip deliberately scrolled 1,042 px away from Companion, a refused Automatic write left that offset alone. Returning showed the failure and direct actions. The marker survived activation of another Markdown tab, PDF and image, restoration of a dirty buffer, two panes with different modes and a move. Retry from the destination verified the new bytes and cleared the draft. A completely offscreen tab can still conceal its marker until the user returns. A closed view has no tab. There is no global error dashboard, forced reveal or new tab-list menu. Existing draft protection and close confirmation remain essential.

## Recommended calibration

Retain the approved identity-adjacent 36 × 36 px ellipsis. Use three direct radio commands, two light separators, applicable shortcut metadata and no group headings. Keep direct Manual Save at the trailing edge. Omit routine success text for both policies. The disabled clean button and the reserved tab marker communicate ordinary Manual availability and pending work, with exact state in the description. Keep the existing warning and error roles and let exceptional actions consume additional rows. No further DD-2B comparison or new global convention is proposed.

| Compiled observation | Result in CSS pixels |
| --- | --- |
| 1360 × 900, Standard Comfortable | The 808 px pane kept its 45 px header. DD-2B had five visible buttons. Automatic now has one and Manual has two. Manual Save measured 45.27 × 28. Name and menu retained their positions. |
| Clean, dirty, pending and refused | In the measured strip the tab occupied 130 × 36 including its 24 × 24 Close. In the failure trial the activation face stayed 102 × 36 with Close at x 643 before and after the refusal. The status slot remains 10 px. |
| Nested 1060 × 742 | Across both Classic themes, three text sizes and two densities the roughly 382 and 367 px panes had 45 px Comfortable or 41 px Compact Automatic headers with zero measured overflow. A selected failure at 401.5 px pane width used 77 px. |
| Menu | Standard measured 170.45 × 265.78. Extra large at 664 × 415 measured 204.16 × 298.22 within the viewport. The check and focus ring remain separate. |
| Extra large Compact, 664 × 415 | The roughly 180 and 173 px panes retained a 41 px Automatic row. Manual used 76.05 px on the left and 74.5 px visible on the right, with 1 px of local overflow. A short failed header had 96 px of local vertical scroll range. |
| Long paths, hidden and resized sidebar | [Control measurements](controls.json) include disclosure, stacked and nested splits, minimum size and hidden, half and full rail states. Keyboard traversal checked visibility and center-point hit testing. In the constrained conflict case it reached Save a copy, Reload from disk and Save at toolbar offsets 25, 81 and 95 px. |

[document.css](../../../renderer/document/document.css) lets the ordinary name share a row with Save with a 7 em flex basis. Focused disclosure and problems retain wrapping. Existing pane minima, local overflow, 36 and 22 em transitions, viewer composition, dividers, selection and title suppression remain intact.

## Verification and replay

[Exact commands, completion codes, timings, hashes and earlier attempts](verification.json) · [Windows launcher](launcher.json) · [Offline verifier](verify.cjs)

Run from `Itacan` with the repository's existing dependencies. Use disposable profiles and Libraries. The test-specific main entry wraps IPC in the temporary fixture for reply delays and controlled refusals. It does not ship in production. The ordinary desktop and launcher checks run separately. The Windows series uses `npm.cmd run build`, `npm.cmd test` and `npm.cmd run test:design-lab`. For a focused replay, set `$capture` to a fresh temporary directory and run the following PowerShell commands.

```powershell
node test/desk-commands.desktop.mjs --evidence "$capture/commands"
node test/document-saving.desktop.mjs
node test/document-failures.desktop.mjs "$capture/failure.jsonl" --evidence "$capture/faults"
node test/document-authorization.desktop.mjs
node docs/document-desk-refinement/dd-3/verify.cjs
```

The historical `--before` option of [desk-commands.desktop.mjs](../../../test/desk-commands.desktop.mjs) expects the compiled DD-2B renderer with permanent selectors. The archived [before trace](commands.json) and original frames allow review without rebuilding it. [document-ui.mjs](../../../test/document-ui.mjs) drives the real menu in existing desktop workflows and checks the hidden, empty clean status. The permanent controls were removed after proving access through the new commands. The full command list in the verification record includes the applicable flags and the optional capture destinations. Substitute a temporary path for `<evidence>`.

| Coverage on the review build | Results and evidence |
| --- | --- |
| Build and appearance | 149 domain and foundation tests passed. 120 appearance combinations passed, including component, keyboard, validation, focus and narrow-layout checks. |
| [Modes and controls](commands.json) | 102 recorded observations and 26 captures. These include repeated measurements, keyboard and pointer checks, seven menu checks, interrupted recovery and 14 disk-and-draft confirmations. They are not 102 separate tests. |
| [Saving](saving.json) and [failures](failures.json) | 11 saving tests and 50 failure/recovery checkpoints. The latter exercise the actual note bytes, intended revision, verified outcomes, copy and reload paths, draft errors and metadata faults. |
| [Authorization and navigation](saving.json) | 25 checkpoints. Ordinary close, cancellation, exit during pending writes, stale session, active and fulfilled continuing Oath, handoff, attached Resource, explicit release, scope contraction while prompting or verifying, failed recovery transfer and restored protection. A newly restricted unprotected edit still vetoed ordinary exit. |
| Managed file operations | Six compiled relocation tests. Reveal after the move selected `Projects/Laboratory/Filed/Alpha.md`. 13 move-scope checkpoints and 11 Windows rename-back trials passed, including reopen. |
| [DD-1](../dd-1/README.md) | All 25 ordinary sidebar records matched the approved trace. Two additional Oath records passed. Includes root, contextual creation, attached ownership, expansion, scroll anchors and responsive allocation. |
| [Controls](controls.json), [tabs](tabs.json), [media](media.json) | 37, 30 and 15 observations respectively. Whole tab and Close reachability, deliberate browsing, held Manual reply, independent viewer positions, mounted or restored views, Preset precedence, Last File and restart. Delayed actions rejected Library replacement and Oath detachment. A new detached media request returned 403. |
| [DD-2B presentation](presentation.json) | 60 observations. Eleven bounded heading cases retained their bytes, including four suppressions. Checks included filename qualification, tab geometry, resize hit regions, Copy path, logical Reveal, missing or detached targets and both themes. The PDF/image pair matched the previous gallery's original PNG digest. No accepted alternative was reopened. |
| [Native dragging](drag.json) | Six of six original-input trials passed. Two traced three-gesture runs, a four-gesture overflow run and a nine-gesture extension passed. The latter includes both insertion sides, selected and unselected sources, four split edges and cross-pane placement. The separate Files split mode checks are in the command trace. |
| Other compiled workflows | Ordinary Home and full workspaces, navigation, Preset save/retry, Commitments, Plan/Oath, Calendar, read-only Library recovery, manuscript editing, cross-pane undo and independent scroll passed. The launcher used a fresh profile and verified offline Home, the five switches, creation menus, month navigation, a persisted event and the license. |

**Build identity.** Windows Electron 45.4.1 and Node 24.22.1. All 28 main files and nine contract files matched their compiled copies. An independent in-memory esbuild pass matched all 82 outputs. Thirteen selected hashes include the lazy Desk bundle and unchanged persistence owners. The [launcher receipt](launcher.json) records nine matching served hashes and no external requests. The [verification record](verification.json) identifies the first and final production trees.

**Gallery integrity.** Open [Gallery.html](Gallery.html) on its own. Choose either side independently, swap or use single view, then activate the capture for scrollable native pixels. The [inventory](index.json) records the source, full SHA-256, revision, build identity, dimensions, conditions and duplicate relationships. The 41 distinct original PNGs include the first failed Files activation and the intermediate edge split. The verifier decoded every frame, checked every pair and both selectors, metadata, native sizing, swap, single view and Escape in a network-disabled window with only the HTML copied to an empty directory. Only the local page request was observed. Passing the original temporary capture root also compared every embedded byte and duplicate source. The offline check requires no original capture directory.

### Unsuccessful observations

- The first shortcut presentation doubled the plus sign in Ctrl+S. The formatter and actual displayed shortcuts were checked again. An initial middle-click probe on the tree did not create the intended split. The documented Files context command and the separate native edge drops provide the evidence. A filename-search probe initially stopped on the workspace. The final test focuses the scoped field and selects the file option by its path before checking the saved mode.
- The initial move-scope fixture expected the old IPC return type. It received the correct revision inside the new reply. The updated assertion checks the digest and `activityWarning:false`. The 13 checkpoints passed on replay.
- The full-workspace desktop run on `62380b7` timed out at `test/desktop.mjs:406` after dragging Drafts onto Papers in Interaction lab. The eight-second wait for the original tree root to disappear expired. An unchanged replay passed. This is separate from the historical Desk tab initiation failures. The cause remains unknown.
- On `de11875` the first desktop run reached the compact Plan checkbox “Complete Review results” but timed out after the click at `test/desktop.mjs:293`. An unchanged standalone replay passed. This remains a qualified observation, consistent with the earlier compact Plan report. The verification record retains the unsuccessful attempt separately.
- The additional Files edge split failed on `62380b7` and passed after the mode correction described above. No native drag listener, gesture or insertion algorithm changed. The Calendar workflow also emitted the existing Node module-type warning. No package changes were made.

## Qualifications and Product review

The requested A2C and D2A behavior is implemented. No consequential Product deviation is known. The implementation uses two isolated production commits because the additional edge case surfaced after the first commit. The remaining review is whether to accept the menu grouping, effective shortcut, quiet Manual status, direct Save placement, exception layout and measured responsive behavior. Offscreen discoverability, the lifetime of a metadata warning and the short-pane scroll cost are the principal trade-offs. No further functional decision is required to exercise this candidate.

- The original Desk drag-initiation failures in trials 2 and 6 remain unexplained. Later successful runs cannot establish a fix. Earlier attachment, navigation and interactive-close timeouts and scoped-search qualifications remain open. The [DD-0A Windows replacement refusal during polling](../dd-0a/authorization/README.md) remains separate. [Synthetic redo](../dd-0b/renderer/README.md) differed for Ctrl+Shift+lowercase-z versus Ctrl+Y or Ctrl+Shift+uppercase-Z. Discard before a subsequently cancelled Library picker remains consequential.
- [Project ordering, compact Plan completion and Progress restart timing](../../phase-7/closure.md), temporal-formatting differences and prior [Tasks](../../tasks-refinement/closure/README.md) and [Calendar](../../calendar-refinement/closure/README.md) limits remain. Preserve [DD-1's extreme sidebar limits](../dd-1/README.md), deep filename and qualifier truncation, temporary path overlap and short-height toolbar scrolling. Only the reproduced Files mode-reset qualification is closed here.
- These are Windows observations with the tested fonts, scale and inputs. Touch, assistive technology, other languages, hardware and platforms remain unverified. Repository-wide dependency review, artwork clearance and previously blocked temporary-profile and runtime cleanup remain outstanding.
- [DD-0A](../dd-0a/README.md) and [DD-0B](../dd-0b/README.md) retain one-writer and completed-write assumptions. Concurrent external changes, incomplete recovery evidence, forced termination with edits only in memory and physical power loss remain limits. No comprehensive durability, accessibility compliance, platform equivalence or release-readiness claim follows.

**Stop at DD-3 for Product review.** DD-4, D1B, Phase 8, consolidation and publication have not begun.
