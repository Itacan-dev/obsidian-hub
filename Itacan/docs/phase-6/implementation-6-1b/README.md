# Phase 6.1b · Project categories, durable preferences and visual refinement

Product approved Phase 6.1 on 5 December 2026, including Project categories, portable preferences and the visual refinements reviewed at `0d954fd9fdfc90efeda0fbeb33a020bb4d7cd00d`. Retain the 56% Project artwork coverage, 30% diagonal cut, existing card dimensions and manual adjustment paths. The verification qualifications below continue to apply, including unresolved public redistribution rights for the prototype placeholder. Production commit `c79e5633b34b99ce2742cdd0f9cedd55409bba1b` has renderer tree `88b47fb6203ae57a605cb34e44c3a1cd0bb599dc`. [Earlier review](../implementation-6-1/README.md) · [Approved D2](../../phase-5/reconciliation/product-specification.md#d2-project-creation-and-category-management)

## Production screenshots

All captures use the packaged desktop renderer at 100% zoom with a disposable library. Both Classic schemes use the same mounted components. The final row below shows the reusable nested editor with the prospective Project name and the prototype placeholder.

| Surface | Classic Light | Classic Dark |
| --- | --- | --- |
| Compact Home | [Home](home-light.png) | [Home](home-dark.png) |
| Expanded Workspaces | [Workspaces](workspaces-light.png) | [Workspaces](workspaces-dark.png) |
| Expanded Tasks | [Tasks](tasks-light.png) | [Tasks](tasks-dark.png) |
| Settings → Workspaces and Project categories | [Workspaces settings](settings-workspaces-light.png) | [Workspaces settings](settings-workspaces-dark.png) |
| Settings → Tasks | [Task preferences](settings-tasks-light.png) | [Task preferences](settings-tasks-dark.png) |
| Create project | [Project form](create-project-light.png) | [Project form](create-project-dark.png) |
| New category | [Category editor](category-editor-light.png) | [Category editor](category-editor-dark.png) |

Other captures show [imported artwork and a folder default](category-artwork-preview.png), [the last Resource after horizontal scrolling](constrained-last-resource.png) and [a live Project reorder](project-drag.png).

## Geometry and title readability

At 1440 × 1400, **Explorations** was the widest label at 93.86 px. One measurement of the actual label widths feeds the strip. Its common square uses the strip’s available width before fractional grid-column rounding. A 118 px card gives equal top, bottom and leading insets of (118 − square side) / 2. The independent panel and section rules each measured 1 px. [Layout](../../../renderer/home/home.css) · [Geometry assertions](geometry.mjs)

| Mounted presentation | Each of the four squares | Each of the three insets | Collection behavior |
| --- | ---: | ---: | --- |
| Compact Home, standard text | 69.94 px | 24.03 px | All names fit within the 873 px strip |
| Expanded Workspaces, standard text | 90 px | 14 px | All four reach the preferred size |
| Reversible 54 px preference | 54 px | 32 px | Dashboard tracks stay at 376 / 460 px |
| 700 × 820, Compact density, Extra large text | 48 px | 35 px | 929 px of content scrolls within 620 px. The last card and its whole name are reachable. |

The approved 56% Project artwork coverage gives the long first title 101.63 px of width in a 278.44 px card. It uses four visible lines and clips the remainder. At an illustrative 40%, the title gets 145.86 px and fits in four lines. Both use a 30% diagonal cut and the same dashboard tracks. The renderer restored the source settings after the trial. The current dashboard allocation remains provisional through Calendar, Progress and Plan. [Current coverage](project-coverage-current.png) · [Reduced coverage](project-coverage-reduced.png) · [Manual adjustment paths](../../ui.md#adjust-project-and-resource-cards)

Adjacent Tasks now default to a 0 px row stroke. A live 2 px override restored the row line while the group and panel rules stayed at 1 px. The same test restored 0 px in both Classic schemes. [Task stroke owner](../../../renderer/tasks/tasks.css) · [Measurements](results.json)

## Categories and existing work

The Workspaces header plus opens one content-driven Project form. Category creation there and in Settings shares the same editor and Project face. A personal library starts empty. Existing Projects keep their directories, notes, attachments and optional **No category** state. The individual card menu changes membership. Settings edits names, artwork and folder defaults, and explains disabled deletion. Category sorting respects status and direct, indirect and ordinary Plan tiers. Within a tier it sorts by category, then Project name, with unassigned Projects last. [Project form and editor](../../../renderer/home/categories.js) · [Gallery](../../../renderer/home/home.js)

The replay created **Estuary survey** with **Resources/Research/Papers**, then changed the category’s name, artwork and default folder. Two referencing cards acquired the new label and decoded the same replacement image. Estuary retained Papers. **Lagoon archive**, created after the edit, received **Resources/Knowledge/Maps** and retained it through two reassignments. Assigning a legacy Project kept its existing Maps attachment and original Markdown. Removing the source photograph left the library-managed image readable. Nested cancellation preserved the entered Project name. Duplicate names, an undecodable image and induced metadata write failures left the user able to correct or retry the form. [Renderer workflow](categories.mjs) · [Library checks](../../../test/project-categories.test.mjs)

The existing work-file transaction coordinates portable category IDs, membership and folder defaults. Creation stages an empty directory and journals its move into Projects. First-time artwork installation uses the filing journal. Two regressions stopped the writer process after installing the directory or the image and reopened the library to verify the committed outcome. Failed metadata writes, concurrent duplicate creation, unavailable folders, all three status-based deletion guards and a subsequent retry were also exercised. A referenced category remains protected if a Project directory goes missing externally. [Domain operations](../../../main/project-categories.cjs) · [Recovery](../../../main/recovery.cjs)

The placeholder bundled in this private application is the prototype's 2290 × 1526 JPEG. Its SHA-256 matches `Assets/ProjectCards/wip.jpg` byte for byte (`56569e6c520c7e0a16afb9a6c7de2b9fea5101167d372a62895fcbdd49d11d21`). The prototype records designate this asset for the placeholder. A separate public redistribution licence was not found. Existing unassigned cards keep their earlier generic artwork. [Standalone asset](../../../assets/project-placeholder.jpg) · [Prototype asset](../../../../Assets/ProjectCards/wip.jpg)

## Portable preferences

Settings saves Project sorting, Home task grouping and workspace task grouping in the existing library work file. Recently accessed uses successful full Project visits. Managed rename updates the stored path and deletion removes it. Choosing an automatic sort preserves each status’s Custom order. Home can group eligible tasks by Workspace. Full Project and Resource dashboards share No grouping or Due date. The document desk retains its own presentation. [Preferences](../../../contracts/preferences.cjs) · [Workspace visits](../../../main/workspaces.cjs)

The renderer set Recently accessed, Home Workspace and workspace Due date, visited two Projects and restarted Electron. It recovered the three choices and their visit order. A second library opened with defaults, applied a Resource grouping and exercised rename, deletion and reset. Switching back recovered the first library’s choices and Custom order. A failed atomic replacement restored the previous selector value and library bytes. Retry succeeded. The relocation test moved the complete library to a different path and reopened the same workday there. [Renderer checks](preferences.mjs) · [Relocation](../../../test/portable-workday.test.mjs)

## Verification and limits

The production build and all 42 domain and foundation tests passed. The packaged Electron 45.4.1 replay recorded zero uncaught renderer errors. Mouse drag across columns and wrapped rows, keyboard reorder, hidden Resources, live Reduced motion, cancellation, rollback and focus return passed on the refined geometry. The normal Windows launcher opened a disposable Field Library from the ordinary checkout, switched between expanded Workspaces and Tasks and restored compact keyboard focus. Its served HTML, CSS and JavaScript matched the packaged release by SHA-256. All 120 laboratory appearance combinations, Preset save/retry and the existing commitments desktop workflow passed. [Packaged results](results.json) · [Launcher receipt](launcher.json) · [Reused reorder checks](../implementation-6-1/drag.mjs)

The current Oath can still fulfil on task completion. Product’s future model uses time-only fulfilment. Historical scoped-search, navigation-position, navigation-close, intermittent reorder, Inbox timestamp, native tooltip and assistive-technology qualifications retain their previous scope. This review exercised Windows mouse and keyboard interaction and offline library relocation. Narrator spoken wording remains unverified. [Prior verification record](../../verification.md)

To reproduce the release evidence in the ordinary Itacan checkout, run `npm.cmd run build`, then `node docs/phase-6/implementation-6-1b/review.mjs`. For the ordinary launcher comparison, run `node docs/phase-5/implementation-5-4/launcher.mjs docs/phase-6/implementation-6-1b`. Both drivers create their own disposable profiles and libraries.
