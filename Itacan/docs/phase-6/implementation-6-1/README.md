# Phase 6.1 · Workspaces and Tasks reconstruction

**Product disposition, 5 December 2026.** Product accepted this reconstruction direction and its verification subject to the 6.1b refinements and functional dependencies. The original measurements below remain the baseline for comparison. [Phase 6.1b implementation and evidence](../implementation-6-1b/README.md)

**Ready for Product review.** Home uses the reconstructed cards in its compact strip and expanded grid. Home, full workspaces and the document rail share the Task row. The main decisions for this slice are the default Task row separator, the provisional card geometry, durable preference scope and the category-creation cutover. [Product specification, E1–E7](../../phase-5/reconciliation/product-specification.md#e--cards-lists-and-repeated-content) · [Decision details](dependencies.md)

## Actual production captures

| Review subject | Classic Light | Classic Dark |
| --- | --- | --- |
| Overall composition and expanded collection | [Compact Home](home-light.png) · [Expanded Workspaces](workspaces-expanded-light.png) | [Expanded Workspaces](workspaces-expanded-dark.png) |
| Project artwork, drag and responsive allocation | [Hover](project-hover.png) · [Live drag and placeholder](project-drag.png) | [Two columns, Compact density and Extra large text](workspaces-narrow-dark.png) · [One Future Project](workspaces-sparse-dark.png) |
| Task row separators visible, 1 px | [Expanded Tasks](tasks-expanded-light-lines.png) | [Expanded Tasks](tasks-expanded-dark-lines.png) |
| Task row separators removed, 0 px | [Same Tasks and scroll position](tasks-expanded-light-no-lines.png) | [Same Tasks and scroll position](tasks-expanded-dark-no-lines.png) |
| Task details and context | [Compact Home Tasks](tasks-compact-light.png) · [Scoped Project task simultaneously in Plan and Oath](tasks-workspace-plan-oath.png) | [Constrained Tasks with enlarged text](tasks-constrained-dark.png) |

The ordinary release fixture used 25 Projects, four fixed Resources, one separate physical Research folder and 26 Tasks at 100% zoom. Ordinary captures used a 1440 × 1400 renderer. The narrow Workspaces capture used 700 × 780, and the constrained Tasks dashboard used 1050 × 850. The focused panel images are crops from the actual mounted renderer. Two 55 ms frames show the moving collection in each direction. [Opening](grid-opening-055.png) · [Returning to the compact strip](grid-return-055.png) · [Raw measurements](results.json)

## Card geometry and motion

The Project face follows the prototype's clipped right-hand artwork and title/category area. Direct Plan membership has the explicit marker and edge. Indirect relevance comes from a current file or an unfinished planned task. Standalone Plan file entries preserve the physical path but do not record a separate intended Project for an attached file. The card uses the recorded owner. The active Oath normally routes away from Home. Applicable card status follows existing Oath state. [Prototype cards](../../../../.obsidian/plugins/hub-project-menu/lib/ui/workspace-cards.js) · [Prototype relevance](../../../../.obsidian/plugins/hub-project-menu/lib/domain/plan-relevance.js) · [Standalone Home](../../../renderer/home/home.js)

| Reversible trial | Observed geometry in CSS pixels |
| --- | --- |
| Project image coverage, diagonal, crop and text inset | The 273.44 × 138 compact card's art widened from 152 to 173.72 when coverage changed from 56% to 64%. The top cut moved from 30% to 45% of that width. The image accepted a 30% / 65% crop. The text inset moved 5 px and the text region stayed clear of the art. The long title occupied four whole lines with its category status visible and full accessible name intact. |
| Resource art and label | At 118 px card height, a 90 px square produced 14 px top, bottom and leading insets. A 72 px square produced three 23 px insets. At 700 px with enlarged text each square measured 48 px with three 35 px insets. Each fixed name remained whole and centered to within 1 px in its label area. |
| Shared dashboard budget | Increasing Project height by 10 px and Resource height by 8 px changed the upper/lower tracks from 376/460 to 404/488 on Home, Project and Resource. Hiding Resources kept the same outer budget and exposed two column-major Project rows. Removing the overrides recovered the original measurements. |
| Grid-to-strip transition | Expanded Workspaces had four columns at ordinary width and two at 700 px. During 220 ms collapse, the sampled visible Project counts were 16, 8, 6 and 6 at 0, 55, 165 and 216 ms. The compact strip settled with three visible. All four Resource cards intersected the visible region at every sample in both directions. |

The window and panel separator owners and the independent document desk retain their Phase 5 adjustment paths. Project dimensions, the text/art split and the shared dashboard track calibrations remain available for Product judgment against the reconstructed content. [Manual adjustment guide](../../ui.md#adjust-project-and-resource-cards) · [Geometry proof](cards.mjs)

## Reorder and preferences

An off-center pointer pickup stayed 23 px left of the card center. Moving the **card center** to 2 px before the next center kept the original order. At 2 px past it, the displayed order changed before release. At 3 px it stayed stable. Crossing back restored the original order. The real pointer ran in all three arrangements, including a scrolled expanded row boundary and a two-row compact strip. [Drag driver](drag.mjs) · [Prototype Home owner](../../../../System/Dashboards/Home/view.js)

- Accepted drop wrote exactly one library revision, restored keyboard focus and preserved the full saved order, including a temporarily unavailable Project. The saved order survived a fresh Electron process.
- Escape, a protected-tier drop and a same-order drop left the stored revision intact. Holding the pointer at the edge scrolled the rail more than 150 px. Resizing during drag canceled it and cleared the remaining effects. Keyboard reordering also wrote once.
- A deliberately failed atomic replacement of the disposable work file restored the original order and focus. Repeating the same drop succeeded once. The historical intermittent reorder report now has direct regression coverage for these cases. Other devices, native touch drag and every possible ordering sequence were outside this Windows mouse/keyboard replay.
- Ordinary Project hover scaled the face to 1.015 over 140 ms. Resource hover lifted the face 2 px. The neighbor and release movements used 180 and 150 ms respectively. Live Reduced cleared optional motion while the pointer continued reordering. [Prototype gallery style](../../../../.obsidian/plugins/hub-project-menu/styles.css) · [Implementation](../../../renderer/home/project-reorder.js)

**Settings → Workspaces** supplies Custom, Recently accessed and Alphabetical within each status and Plan tier. **Settings → Tasks** supplies No grouping, Due date and, on Home with multiple eligible workspaces, Workspace. The release checked actual visits and revisits, group order against the displayed Home card order, distinct dashboard choices, canceled and failed switches, a fresh library and restart. Changing the display selectors alone left the library work file intact. Category sorting requires actual membership. [Sorting screenshot](settings-project-sorting.png) · [Grouping screenshot](settings-task-grouping.png) · [Preference checks](settings.mjs)

## Tasks

The checkbox aligns with the title's first line. A second line gives the context-relative location. The complete route and absolute date are accessible. Due or overdue text aligns to the row's right edge. Importance, description, Plan and Oath state follow the underlying Task. Future, Window ended and Completed retain disclosures. An unfinished task simultaneously in the active Plan and Oath appeared once, fulfilled the existing Oath on completion and reappeared in Plan when reopened. A completed step survived both panel mode changes. The test also exercised title editing, description disclosure, Suggested order, workspace scope and the omission of a redundant own-root location. [Task proof](tasks.mjs) · [Prototype row](../../../../.obsidian/plugins/hub-project-menu/lib/ui/task-card.js) · [Prototype route rules](../../../../.obsidian/plugins/hub-project-menu/lib/domain/native-task-location.js)

In each Classic scheme the expanded row and list were both 1,316 px wide. Turning the row stroke from 1 px to 0 px kept the 8 px vertical padding, 1 px group boundary, 1 px panel rule and 848 px panel height. The enlarged Compact example had 4 px padding, a two-line title and zero horizontal overflow. **The current 1 px default is provisional.** Product can compare the matched screenshots at the top of this report or set `--task-row-separator-width` directly for a live comparison. [Manual controls](../../ui.md#adjust-the-tasks-list)

## Product decisions and functional boundaries

1. **Task separators and card calibration.** Choose the 1 px or absent Task-row line. Review the four-column Project presentation, the long title at enlarged text and the return to three visible compact cards before fixing numerical defaults.
2. **Durable preferences.** Decide whether sort and grouping travel with a library, whether workspaces share a default or keep overrides, and whether visit history persists. Current session-only choices keep the saved per-status Custom order independent.
3. **Project categories.** Existing Projects display **No category** and generic artwork. The original New project command still works. Confirm the treatment and wording for unassigned existing Projects, the initial category catalogue and the fallback image. The enabling slice needs a guarded category catalogue, membership, library-managed artwork, atomic category-aware creation and explicit reassignment. Existing Project attachments stay individually controlled. [Detailed transaction, migration and decision record](dependencies.md)

New libraries initialize a physical Research folder. When a physical Literature folder exists it remains the fixed card's destination. In a dual-folder library the separate Research directory remains reachable by its actual path. Tests opened both directories and checked legacy attachment, Task and Plan references through reopen. The category-aware creation cutover, dated Plan lifecycle, new Oath workflows and remaining expansion families retain their separate scopes. [Resource path regression](../../../test/workspace-settings.test.mjs)

## Verification and provenance

Phase 5 closure was published at `cf1ee36b1a365ea996664ff9b6e9e04098ef76a4`. Its production source, dependencies and build configuration match `3060f575c4d96f8f048c73209c6ce3e097c14fc9`, including renderer tree `b9b0e4523d90710cd2876df1f7024f5ac8275103`. Phase 6.1 production commit `8d2e74479232b76592c73318d69d1cf152e2bd57` has renderer tree `dbd18972f3b163ce1c472b3e615e54baafcbfe75`. [Phase 5 closure](../../phase-5/implementation-5-4/README.md#phase-5-closure)

The release build passed. Electron 45.4.1 served the compiled HTML, JavaScript and CSS and the Phase 6.1 replay recorded zero uncaught renderer errors. The ordinary Windows launcher opened a disposable bundled Field Library, expanded Workspaces, switched to Tasks and restored compact keyboard focus. Its three served entry assets matched the independently verified build by SHA-256. All 34 domain and foundation tests, all 120 lab appearance combinations, deterministic Preset save/retry and the commitments replay passed. [Release driver](review.mjs) · [Release measurements](results.json) · [Launcher identity](launcher.json)

On the initial integrated 6.1 build the broader desktop workflow passed its Project reorder and subsequent folder and document operations, then stopped at its historical scoped-search assertion waiting for the dirty `Session.md` buffer match. The final targeted reorder replay includes the additional write-failure and resize cases. Navigation-position, navigation-close, the Inbox timestamp, native tooltip and assistive-technology qualifications retain their previous dispositions. Physical OS setting changes and Narrator speech were outside this replay. [Historical record](../../verification.md)

From the ordinary Itacan directory, use `npm.cmd run build`, then `node docs/phase-6/implementation-6-1/review.mjs`. For the ordinary Windows launcher comparison run `node docs/phase-5/implementation-5-4/launcher.mjs docs/phase-6/implementation-6-1`. The two drivers use their own disposable profiles and libraries.
