# Phase 7.1 final refinements

Product approved the initial Phase 7.1 implementation and verification subject to the Files heading and canonical Research identity. The refined implementation is `8bad0975ef8a947f9dcec7b0c2685d6359056566`, with renderer tree `de382edc33a49c687248cc87c3df6ed0b290c8fe`. This batch is ready for final Product review. [Original approval evidence](../README.md)

## Files heading

The selected filename now occupies the preview heading, including when a file type has no preview. Empty selection shows **Preview**. The reader retains its accessible region name, and a long filename retains its full heading text and native title. The compact preview window also uses the filename as its title and returns keyboard focus to the requesting row. The prototype preview reader provided the visual reference. [Prototype](../../../../../.obsidian/plugins/hub-project-menu/lib/ui/file-preview.js) · [Standalone heading](../../../../renderer/workspace/file-preview.js)

| Renderer viewport | Observed geometry | Screenshot |
| --- | --- | --- |
| 1440 px, selected | Tree, breadcrumb and filename started at y = 511.03 px and measured 44 px high. The tree, list and preview measured 339.75 / 584.38 / 434.88 px wide. | [Selected filename](preview-filename.png) |
| 1440 px, empty | The fallback occupied the same row at the same width. | [Empty selection](preview-empty.png) |
| 620 px | Preview moved below the tree and list. The long name ellipsized within the preview. | [Preview below](preview-below.png) |
| 460 px | All three panes stacked. The full filename remained the accessible heading. | [Stacked panes](preview-stacked.png) |

All four measurements recorded zero outer horizontal overflow. Product retained the 25% tree and 32% preview shares and the 12 / 19 / 13 em minima. [Manual adjustment paths](../../../ui.md#adjust-dashboard-files) · [Measured boxes and served asset hashes](renderer.json)

## Research migration

New libraries initialize `Resources/Research`. The shipped catalogue, artwork file and key, portable sample paths and sample Markdown link already used Research. The Home resolver had still preferred the former physical folder. Cards, workspace titles, attached-folder breadcrumbs, Task and Plan locations and destination selectors now use physical names. The report chooser, History and Statistics can distinguish both physical folders. The bundled Field Library opened without migration and both of its saved Research documents resolved. [Storage architecture](../../../architecture.md#research-workspace-identity)

| Library on opening | Outcome |
| --- | --- |
| Only the former directory exists | After pending recovery and clock reconciliation, the work queue prepares the standard move journal for that directory identity and the exact work revision. Renaming the directory preserves file bytes. Recovery commits the rewritten paths and the portable migration receipt together. A subsequent open performs no additional rename or migration write. |
| The library has an outstanding Oath or a recovery draft at either root | The working folder remains accessible at its existing path, subject to the Oath. Home reports the deferral. Reopening retries after the commitment or draft is resolved. An already claimed destination in stored routes, conflicting spellings or a reintroduced former folder after a recorded migration also require review. |
| Both directories exist | The fixed Research card opens `Resources/Research`. **Other folders in Resources** opens the distinct Literature directory. Home explains the collision. Both documents with the same relative filename opened their own bytes, and an Oath on one preserved the access restriction on the other. [Collision in Home](collision-folders.png) |

**Recommended collision policy for Product.** Keep both workspaces independently accessible. If consolidation is requested later, show an inventory of files and referring records, require an explicit destination for each conflicting item and review the resulting routes before any move. The present migration performs no consolidation.

Tasks keep their UUIDs and Project ownership. Attachments, category defaults, active and scheduled Plan entries, navigable history references, report owners, activity paths, cover paths, playlist entries and desk locations follow the physical rename. Presets keep their names, split geometry, empty panes, tabs and per-file view state. Authored Markdown bytes, report evidence, removed-workspace records and pledged Oath terms keep their recorded values. History and Statistics use separate current workspace routes for a historical Oath. An overdue Plan archives its original terms before the rename. [Historical pledge under the current Research filter](history-pledge.png) · [Migration regression cases](../../../../test/research-migration.test.mjs)

Two compatibility paths use the migration receipt. Itacan resolves authored former-root document links and embedded images against Research while the former directory is absent. On another device, the draft reader can recover the original draft at its new document key. Conflicting drafts remain available for review. External Markdown viewers apply their own path resolution. [Migration owner](../../../../main/research-resource.cjs) · [Device drafts](../../../../main/drafts.cjs)

## Verification

The production build and all **77 domain and foundation tests** passed, including ten migration cases. A writer process exited immediately after the physical rename. Reopening completed the journal once. Divergent metadata, a competing directory and a displaced destination each preserved the journal for recovery. A refused rename retried cleanly. The tests also exercised a library with no work file and a version-one scheduled Oath with its original metadata backup. [Build and test receipt](verification.txt)

Seven focused production-renderer groups passed in Electron 45.4.1 with zero page errors. Served HTML, JavaScript and CSS matched the production build. Built main-process and contract files and bundled Research artwork matched the checkout. A full application restart retained the migrated work bytes. The earlier preview and Oath regressions and the read-only recovery workflow also passed. Run `npm.cmd run build` and `node docs/phase-7/implementation-7-1/refinements/review.mjs` from the ordinary checkout to reproduce the gallery with disposable libraries and profiles. [Renderer replay](review.mjs) · [Results](renderer.json)

Verification used Windows and the supported single-writer library model. The second-device draft case used separate device profiles. Physical multi-device synchronization, other operating systems and spoken Narrator output were outside this run. Earlier regression, accessibility and artwork distribution qualifications remain recorded with their original evidence. [Retained qualifications](../README.md#reproduction-and-limits)
