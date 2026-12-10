# Phase 7.4 · Quick Add and Inbox

**Product approved the functional implementation and verification at `5927749` and selected B.** Product approved the final presentation and constrained Inbox navigation at `1f1214b`. [Refinement report and screenshots](refinement/README.md)

**Initial implementation evidence.** The ordinary Inbox has a single toolbar above two aligned, framed regions. Quick Add and Inbox use the same text action tiles and attachment rows. Their X buttons have different effects. Quick Add discards one staged copy. Inbox deselects one stored file. This initial review measured a provisional stack and a Back trial. [Phase 7 roadmap](../README.md#74--quick-add-and-inbox) · [D6 and D7 specification](../../phase-5/reconciliation/product-specification.md#d6-quick-add-and-destination-selection) · [Convention registry](../../ui-conventions.md#phase-74--quick-add-and-inbox)

Product approved the completed Phase 7.3 presentation at `5bdbc31`, including the 680 × 680 px destination reference, 560 px task-editor width and documented adjustments. Approval and the compact Plan scrollbar observation were recorded separately in `888cc3a`. The outstanding screenshot edit belongs to the ordinary checkout’s previous work. [Phase 7.3 approval, evidence and qualifications](../implementation-7-3/refinement/README.md)

## Original constrained Inbox comparison

**Recommend B, list-to-detail navigation with an explicit Back action, at the existing constrained breakpoint.** At 620 × 710 the stack lets a user watch the selection change alongside its details. It also leaves only 115 px for browsing. B gives the list 309 px and puts the three text-filing actions in view with the editor. Its cost is an extra navigation step to return to the list or change a bulk selection. At 480 × 620 with Extra large text, moving the editor into the full region increases its initially visible area from 39 to 128 px. These differences favor B for sustained editing and browsing. The ordinary two-column composition is settled. [Production stack](light-stack.png) · [Trial list](light-back-list.png) · [Trial detail](light-back-detail.png)

| Viewport and text | A · stack, list / detail | B · list or detail | Complete rows at the matched list offset | Visible editor height, A / B |
| --- | --- | --- | --- | --- |
| 620 × 710, Standard | 115.4 / 177.5 px | 308.9 px | 1 / 4 | 101 / 102 px |
| 480 × 620, Extra large | 77.4 / 119.1 px | 212.5 px | 1 / 3 | 39 / 128 px |

Both trials used the same mounted Inbox, selected capture ID and 375-character draft. Shift+Arrow selected the same two IDs in each layout. B supported Enter from a row, View selection and Back to items. Back restored the invoking row and list offsets of 960 and 1,152 px. Re-entering detail restored its 15 px scroll, the textarea’s 25 px scroll and the caret at character 270. A keeps both regions in keyboard order, with independent scrolling. The trial changes region visibility and supplies navigation controls exclusively in the review driver. The historical adapter is available in Git at `5927749`. [Exact measurements and selected IDs](results.json)

## Capture, search and filing

- **Quick Add.** The 560 × 427 px reference window has a 518 × 90 px starting textarea, three 167 × 66 px tiles and a 518 × 44 px file command at the ordinary viewport. Choosing, pasting or dropping files shows the stored name, byte size and thumbnail or semantic type icon. Choose more files, Add files to… and Send to Inbox operate on the staged copies. Clear, checkpoint, reopen and send were exercised. An original external file survived individual removal.
- **Inbox.** The 980 × 700 px window gave the list 437.1 px and processing 492.9 px, separated by 16 px. Both started at y = 283.6 and measured 405.4 px high. The ratio and minimum widths can be changed independently. Close retains the full-width window separator. Delete sits behind its own processing-region separator and opens the destructive confirmation. [Manual adjustment paths](../../ui.md#adjust-quick-add-and-inbox)
- **Search and selection.** Full captured text, including pending edits, and complete filenames use case-insensitive substring matching. All, Texts and Files count the query matches before type filtering. Hidden selections keep their IDs. One visible text out of two selected offered singular actions. Hiding both removed processing actions. Clearing selection removed both IDs. Ctrl/Shift keyboard and pointer selection respected the same-type rule. Sort survived closing and reopening. A blank draft disabled its filing actions and was excluded from a mixed selection’s filing count. An invalid hidden draft surfaced on Close and remained editable after validation.
- **Stored-file access.** The main process resolves collection, current library session and capture ID against the live records. The test moved all original source files before opening the stored JPEG, PDF, Markdown and plain text. The PDF text layer and page number, decoded image, formatted Markdown and text contents were checked. Read-only Markdown presents link text without opening external links or resolving workspace-relative media. Existing copies without a recorded size obtain it from the stored file. Unsupported CSV remained available for filing. A missing copy reported its state, disabled filing and could be rechecked after restoration. With one available and one missing file selected, the action counted one eligible file. [Attachment reader](../../../main/capture-attachment.cjs) · [Shared presentation](../../../renderer/capture/presentation.js)
- **Filing and recovery.** Two Quick Add notes generated in the same minute received distinct names and retained both texts. An explicit name collision preserved the original bytes and the editable capture. A two-note batch and a two-file batch each committed the first item, reported partial completion, then retried only the remaining item in a different folder. A hidden capture stayed available throughout a visible member’s filing. Two captures filed as tasks retained the logical River transects Project and physical `Resources/Research/Field records` location. Existing recovery tests cover an interruption after writing and divergent destination bytes. [Filing verification](operations.mjs) · [Retained recovery cases](../../../test/storage-recovery.test.mjs)
- **Open-buffer append and Oath.** An external edit to the target note rejected the append. The original captured text and the divergent disk bytes both survived. After resolving the conflict, appending used the unsaved editor buffer and produced matching editor and disk text. In both active and fulfilled-but-continuing Oaths, the private attachment reader denied Open, thumbnails were absent, and the Research root was outside scope. Filing remained possible through the Project’s permitted attached folder. Its final committed file was checked on disk. [Operation checks](operations.mjs)

## Timestamp correction

The 5.2 and 5.3 baseline clipped 8 px of actual timestamp text. D7 gives the title and time separate intrinsic lines and allows the time to wrap. A DOM text range measured the rendered timestamp inside each of 23 rows. Both Classic themes agreed at Standard. The smallest measured bottom clearance was 5.8 px in Compact. The 1440 × 1000 Standard / Comfortable run also matches the baseline viewport and preferences. [Historical comparison](../../phase-5/implementation-5-4/inbox.md) · [Current range measurements](results.json)

| Text size | Comfortable row height / bottom clearance | Compact row height / bottom clearance |
| --- | --- | --- |
| Standard | 58.1 / 9.8 px | 50.1 / 5.8 px |
| Large | 63.0 / 10.0 px | 55.0 / 6.0 px |
| Extra large | 68.0 / 10.3 px | 60.0 / 6.3 px |

## Renderer screenshots

Each image is a screenshot of the built Electron application. The two Classic suites use the same library and capture identities. The ordinary viewport was 1200 × 850. The matched constrained pair used 620 × 710. The additional geometry captures used 480 × 620. [Renderer driver and fixture](review.mjs)

| State | Classic Light | Classic Dark |
| --- | --- | --- |
| Quick Add, text | [Light](light-quick-text.png) | [Dark](dark-quick-text.png) |
| Quick Add, staged files | [Light](light-quick-files.png) | [Dark](dark-quick-files.png) |
| Inbox, selected text | [Light](light-inbox-text.png) | [Dark](dark-inbox-text.png) |
| Inbox, selected file | [Light](light-inbox-file.png) | [Dark](dark-inbox-file.png) |
| Multiple texts | [Light](light-inbox-texts.png) | [Dark](dark-inbox-texts.png) |
| Multiple files | [Light](light-inbox-files.png) | [Dark](dark-inbox-files.png) |
| Search, counted menu and one hidden selection | [Light](light-inbox-search.png) | [Dark](dark-inbox-search.png) |
| Filter hiding both selected items | [Light](light-inbox-hidden.png) | [Dark](dark-inbox-hidden.png) |
| A · stacked list and detail | [Light](light-stack.png) | [Dark](dark-stack.png) |
| B · list | [Light](light-back-list.png) | [Dark](dark-back-list.png) |
| B · detail with Back | [Light](light-back-detail.png) | [Dark](dark-back-detail.png) |

[Large text, stack](large-stack.png) · [Extra large text, stack](extra-large-stack.png) · [Extra large text, B list](extra-large-back-list.png) · [Extra large text, B detail](extra-large-back-detail.png)

## Verification and qualifications

The production build ran offline in Electron 45.4.1 on Windows with a disposable library and profile. Served HTML, CSS and JavaScript matched the bytes in the ordinary checkout’s build. The focused run recorded zero renderer exceptions. The driver supplies deterministic file selections to Electron’s native picker and dispatches browser paste/drop events with real file data. The Oath fulfillment check advances the clock and sends the production resume event. Read-only text uses the existing 512 KiB preview limit. Thumbnails use the existing 24 MiB image-preview limit. A supported media file can still open in its full read-only viewer.

All 80 domain and foundation tests, the offline desktop workflow and the long-manuscript split-editor regression passed. One intermediate desktop replay timed out after Chromium clicked the compact Plan completion checkbox. An isolated repeat passed that step and the complete workflow. The previously observed compact Plan horizontal scrollbar remains recorded for a later responsive review. Historical navigation position, scoped search, navigation close and intermittent Project reordering retain their original qualifications. Physical touch, other operating systems and spoken Narrator output await their respective verification. The prototype artwork still requires redistribution clearance or replacement before public distribution. [Previous qualifications](../../phase-6/README.md#source-acceptance-and-retained-qualifications)

These commands describe the original verification at `5927749`. The current renderer driver writes the focused final presentation results into `refinement/`.

```powershell
npm.cmd run build
$env:TEMP = Join-Path $env:LOCALAPPDATA 'Temp'
$env:TMP = $env:TEMP
node --test --test-reporter=spec test/*.test.mjs
node docs/phase-7/implementation-7-4/review.mjs
node test/desktop.mjs
node test/manuscript.desktop.mjs
```
