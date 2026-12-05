# Phase 5.3 · Working-window chrome

**Product approved the implementation on 5 December 2026**, including the architecture, 32 px identity icons, 12 px icon gap and both separator clearances. The previously provisional window dimensions retain that status. The clipped timestamp in the ordinary Inbox capture also appears in the preceding approved renderer. [Paired measurement and disposition](../implementation-5-4/inbox.md)

**Ready for Product review, 5 December 2026.** Name sizes to its fields, Inbox keeps a working area as items and selection change, and Statistics retains its header filters with no action footer. All three use the existing native dialog. Product's Phase 5.2 approval covers its panel appearance, semantic mappings, separator dimensions and responsive behavior. Dashboard track dimensions remain provisional. [D1 specification](../reconciliation/product-specification.md#d1-common-anatomy-and-sizing) · [Adjustment guide](../../ui.md#adjust-working-windows)

The production commit is `2dfbcf3348aaaf2a61c72d73df28166bfe77fbf5` on `investigation/phase-5-structure`. Its renderer tree is `2a1c4fa5ee77ba0de1b969553faf4817bc75adb1`. The before run matched the three served assets from the approved Phase 5.2 package at `ea1e83d4944d3ac80606df48c97c31a70cc9479f`. Both runs used the ordinary checkout, Electron 45.4.1 on Windows, Classic Light, 100% zoom and disposable standalone data. [Before](before.json) · [After](results.json) · [Windows launcher](launcher.json)

## Production screenshots

| Actual renderer capture | Viewport and visible behavior |
| --- | --- |
| [Name prompt](name-content.png) | 1440 × 1000, Comfortable and Standard. The existing New project command opens the required Name field, a short header and two equal action buttons. |
| [Allocated Inbox](inbox-allocated.png) | 1440 × 1000, Comfortable and Standard. The list and details share the 980 × 700 window. The lower rule spans the content even with a single short Close command. |
| [Inbox at the actual Windows minimum](inbox-windows-minimum.png) | 680 × 480 native frame, 664 × 415 client area, Compact and Extra large. Electron captured the rendered client area. The window measured 632 × 352.75 and kept its footer visible. |
| [Constrained Inbox](inbox-constrained.png) | 600 × 520, Compact and Extra large. Both panes scroll in the existing stacked layout. Header and Close stay reachable. |
| [Footerless Statistics](statistics-footerless.png) | 720 × 580, Compact and Extra large. The workspace and range filters stay with the header while the chart region scrolls. |
| [Filing error inside Inbox](nested-filing-error.png) | 960 × 740, Comfortable and Standard. The nested location browser shows an actual filename collision alongside the intact draft and retry action. |
| [Report with title-line date](report-metadata.png) | 600 × 520, Compact and Extra large. The date sits on the title line. Existing workspace cards scroll between the header and footer. |
| [Quick Add with staged file](quick-add-leading.png) | 1440 × 1000, Comfortable and Standard. Clear keeps its own width at the leading edge. Add files to… and Send to Inbox form a trailing peer group. |

Inbox and the nested filing error show the full application viewport. The other PNGs crop the rendered windows to whole image pixels. The Windows-minimum capture used a physical window resize before any viewport emulation. The 600 and 390 px widths are additional renderer stress cases below the native frame minimum. The fixture used one Project, its Measurements folder, four Resources, a Task and 33 Inbox texts. All library writes, including the intentional collision, used the disposable fixture. [Renderer driver](review.mjs) · [Interaction and geometry checks](checks.mjs)

## Dimensions and scrolling

Each cell gives the window's border-box width × height in CSS pixels. The ordinary comparison uses the same content and viewport on both builds.

| Window | Phase 5.2 at 1440 × 1000 | Phase 5.3 at 1440 × 1000 | Phase 5.3 at 600 × 520, Compact and Extra large |
| --- | ---: | ---: | ---: |
| New project / Name | 415 × 231.48 | 415 × 248.48 | 415 × 225.80 |
| Inbox | 980 × 700 | 980 × 700 | 568 × 442 |
| Nested location picker | 560 × 553.75 | 560 × 554 | 560 × 442 |
| Statistics, with loaded charts | 980 × 789.97 | 980 × 806.97 | 568 × 442 |
| Quick Add | 560 × 427 | 560 × 427 | 560 × 427 |
| Settings, Appearance page | 660 × 627.23 | 660 × 640 | 568 × 442 |

Name gained 17 px in Comfortable and 13 px in Compact from the new upper edge and its second clearance. The field body retained its previous height in both cases. In Inbox and Quick Add, the upper 1 px stroke and its inner clearance previously belonged to the body box. Moving them to the shared header rule retained the existing ordinary outer allocation and usable body space. The picker now stays at one height across folders. Settings keeps one height across Appearance, Editing and Files & Data. [Before](before.json) · [After](results.json)

Inbox retained its frame across an empty filter and the populated list. Its ordinary list scrolled 1,295 px of rows through a 456 px viewport. At the constrained size it scrolled 1,473 px through 55 px, making roughly one row visible at once. The existing report grew from 720 × 595.72 to its 720 × 850 cap across five workspaces. Its body then scrolled 1,407 px through 654 px. Statistics scrolled 950 px through 293 px with stationary filters. At 390 × 480 with Extra large text, Name measured 358 × 241.80 in Comfortable and Statistics measured 358 × 408 in Compact, with 211.14 px of body height. [Scrolling measurements](results.json)

## Adjustment trials

The window inset is 16 px inside the frame. The upper and lower lines measured 381 px wide in Name and 946 px in ordinary Inbox. Each stroke starts at 1 px with 16 px above and below in Comfortable or 12 px in Compact. A bodyless removal confirmation mounts only the footer edge. Statistics mounts only the header edge. The window radius remains 12 px. [CSS owners](../../../renderer/ui/shared.css) · [Header and footer construction](../../../renderer/ui/dialog.js)

| Live edit, then restoration | Measured result |
| --- | --- |
| Header stroke 1 → 4, clearance above 16 → 27, clearance below 16 → 22 | Each edit moved only the selected measurement among the six edge values. The allocated frame stayed fixed. |
| Footer stroke 1 → 3, clearance above 16 → 25, clearance below 16 → 29 | Each edit reached its own edge and preserved the other five values. All six trials restored to baseline. |
| Window inset 16 → 28 | Both rule ends moved 12 px inward. The shared span fell from 946 to 922 px. |
| Inbox 980 × 700 → 828 × 570 → original | The real window took each size. The restored frame matched its original position and dimensions. |
| Identity glyph 32 → 40 → 32 | The actual window glyph resized. The dashboard panel glyph measured 16 px and the bar glyph 24 px throughout. |

The reference Home tracks measured 376 and 460 px, the idle bar 45 px and the dashboard panel rule 1 px with 14 px inset and 4 px clearance on each side. These matched Phase 5.2. Window edge edits also preserved the 1 px Task row, Inbox row and Inbox detail boundaries. [Window trials](results.json) · [Approved panel evidence](../implementation-5-2/results.json)

## Interaction and verification

| Check | Result |
| --- | --- |
| Name and keyboard | Initial focus and required-field validation passed. Shift+Tab reached header close. Tab visited Name, Cancel and Create in order. Escape restored the dashboard opener. Reopening gave a fresh field. Enter in a valid field created the disposable Project. |
| Header and nested focus | Inbox's name and description references resolve to the visible text. The identity glyph is decorative and header close is named. On the Phase 5.2 baseline, cancelling a filing picker returned focus to the document body at both sizes. Inbox now resolves the rebuilt detail command or row after releasing its busy state. Direct filing returned to Create note…, row-context filing returned to Field notes, and cancelling a destructive confirmation returned to Delete. That confirmation opened on Cancel. At the native Windows minimum, focusing Create note… scrolled the detail pane 135 px into view. The footer stayed stationary and Escape restored the command. |
| Failed filing and retry | An occupied destination kept the nested picker open with the entered name and folder. The original file remained byte-identical. The 20.30 px error and its spacing reduced the body from 370 to 333.70 px. The footer stayed at the same rectangle. Retry filed the edited text once under the new name and focused the surviving Inbox selection. |
| Footer allocation | At Settings widths 446, 400 and 351 px the actual three commands used equal peers (129.13 px each), intrinsic peers (129.13 / 72.88 / 111.17 px), and two equal-width rows (2 + 1). Quick Add measured 63.98 px for Clear and 116.22 px for each trailing peer. Inbox Close remained intrinsic. |
| Report and Statistics | Edit and read-only reports exposed the same ISO date right-aligned on the title line. Saving, opening the saved day from the heatmap and reopening for edit preserved the reflection. Both Statistics filters worked and header close returned focus to its opener. |
| Build and normal launcher | The production build passed. The release renderer's served HTML, CSS and JavaScript matched the files in the build. `Open Itacan.cmd` rebuilt the ordinary source, opened a fresh identified profile on a disposable copy of the bundled library and matched all three SHA-256 digests. Name, Inbox and Statistics were opened and dismissed from their ordinary entry points in that process. [Launcher fixture](launcher.mjs) · [Digests](launcher.json) |
| Existing checks | All 34 domain and foundation tests and all 120 laboratory appearance combinations passed. The deterministic Preset-save regression passed pending submission, failed save, retry and durable acknowledgement. The commitment fixture passed desk image/PDF Task sources, relinking, retained Roadmap data, Oath fulfilment and deliberate Break. |

After `npm.cmd run build`, run `node docs/phase-5/implementation-5-3/review.mjs`, then `node docs/phase-5/implementation-5-3/launcher.mjs` from the ordinary Windows checkout. The saved before record supplies the baseline. The separate existing checks are `npm.cmd test`, `node test/design-lab.desktop.mjs`, `node test/preset-save.desktop.mjs` and `node test/commitments.desktop.mjs`.

## Visual review and limitations

Review the 32 px window identity, 12 px icon gap and 4 px subtitle gap across both sizing behaviors. The 554 px picker and 640 px Settings heights are provisional calibrations. The constrained Inbox capture shows the practical cost of its existing stacked panes. The report retains its existing ISO date format in edit and read-only views. Feature-specific body designs, new Project/category and Planner workflows, and final report composition belong to their reconstruction stages. [Manual controls](../../ui.md#adjust-working-windows) · [Reconciled workflow boundaries](../reconciliation/workflows.md)

Navigation-position, scoped-search (the historical `Session.md` result), navigation-close and intermittent Project-card reordering retain their open qualifications. The focused run exercised actual keyboard behavior. Native tooltip timing and Narrator spoken wording retain their earlier verification limits. [Historical verification](../../verification.md) · [Previous review](../implementation-5-2/README.md#verification-and-limits)
