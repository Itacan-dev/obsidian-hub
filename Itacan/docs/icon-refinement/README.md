# Official Lucide catalogue review

The post-Phase 7 refinement replaces the local stroke drawings with the complete vanilla `lucide@1.90.0` catalogue. It starts at the published Phase 7 closure, `422b9de263e3a0a9898e23c488028f3944e72f1d`. Product review of the refinement is pending.

## Choosing an icon

Edit the quoted Lucide name beside one intent in [icon-names.mjs](../../renderer/ui/icon-names.mjs), then quit and reopen Itacan. The [manual guide](../ui.md#adjust-iconography) covers browsing the installed catalogue, rebuilding, size and spacing. The [index](intents.md) lists all 76 intents and their consumers. Features still request the same intents. The [factory](../../renderer/ui/elements.js) passes the original node array to Lucide’s DOM constructor, decorates the SVG for accessibility and assigns the established size role. The package and lockfile pin the same version. The build includes the package’s complete ISC and Feather MIT notices in `build/app/THIRD-PARTY-NOTICES.txt`.

The six panel assignments retain calendar-days, goal, list-todo, folder-kanban, rocket and folder-tree. The idle bar retains the shield with user, lightning, inbox tray, clipboard with pen and gear. Working windows retain their established subjects. Each bar, panel, window and command can be adjusted independently even when their drawings coincide.

**For Product review.** The previous PDF attachment emblem drew a stylized PDF mark inside a page. The installed catalogue has no dedicated PDF emblem. The proposed `capturedPdf` mapping uses `file-type`, a page with a typographic mark. The filename, accessible control and PDF operations still identify the attachment. For the other locally composed variants, `file-pen` represents the page with pencil, `text-align-start` represents the uneven description lines, `file-plus` represents creating a note and `chart-no-axes-column` represents the three free-standing Statistics bars. These choices preserve the earlier meanings. The official drawings can differ optically at the same viewport size.

## Renderer evidence

Each pair uses the same production surface and disposable Field Library. The final row uses the developer lab with the production factory and CSS. The window images show the actual working dialogs. [Capture script](review.mjs) · [Measured controls and observed intents](screens.json)

| Surface | Classic Light | Classic Dark |
| --- | --- | --- |
| Home | [Home](light-home.png) | [Home](dark-home.png) |
| Forest survey workspace | [Workspace](light-workspace.png) | [Workspace](dark-workspace.png) |
| Document desk | [Desk](light-desk.png) | [Desk](dark-desk.png) |
| Idle bar | [Five actions](light-bottom-bar.png) | [Five actions](dark-bottom-bar.png) |
| Quick Add | [Quick Add](light-quick-add.png) | [Quick Add](dark-quick-add.png) |
| Settings | [Settings](light-settings.png) | [Settings](dark-settings.png) |
| Components → Iconography | [Specimen](light-lab.png) | [Specimen](dark-lab.png) |

## Focused verification

- Compared all 2,181 canonical names in the installed ESM icons directory with their exported definitions. Mounted all 76 mapped intents in a renderer DOM and compared SVG child tags and attributes with the package. Every size role matched the Phase 7 closure. Live controls on the photographed surfaces also matched. The lab now measures the bounding box of the entire drawing.
- Changed only three mapping values and rebuilt the production renderer. The Home Calendar showed `person-cycling`, Plan showed `atom`, and the Quick Add bar command showed `bird`. Its window retained `zap`. Target and glyph rectangles, accessible labels, roles, alignment, colour and stroke matched across the edits. Rebuilt and remeasured after restoring the original file. The build rejected the mistyped name `maximize2` before replacing its previous output. An unavailable name in the factory produced a diagnostic identifying the attempted name, intent and file. [Trial results](trials.json) · [Reversible experiment](../../test/icon-source-trials.mjs)
- In both Classic themes the ordinary Add specimen remained centered with an 8 px gap, a 16 px viewport and a 2-unit currentColor stroke. Keyboard focus, hover, pressed and disabled controls were exercised. The accessibility snapshot exposed the button name once. A reversible local size and stroke adjustment retained the target height. Renderer sessions ran offline and reported no uncaught renderer errors. [Measurements](screens.json)
- Ran the ordinary Windows **Open Itacan.cmd** with a fresh profile and verified its development flag. Reloaded Home offline with zero HTTP(S) requests. Served HTML, CSS, entry JavaScript and loaded chunks matched the verified production build by SHA-256. All 16 compared build files matched after the launcher rebuilt them. The full installed Lucide license text was present in the generated notices. [Launcher receipt](launcher.json) · [Launcher check](launcher.mjs)

## Size and startup

Raw file bytes from the ordinary production build. Renderer JavaScript includes the entry and all renderer chunks. The complete application column includes assets, dependencies bundled into the app, notices and the separate PDF worker. It excludes the external Electron runtime.

| Build | Renderer JavaScript | Renderer CSS | Notices | Complete application | Home ready, three launches | Median |
| --- | ---: | ---: | ---: | ---: | --- | ---: |
| Phase 7 closure | 1,884,803 B | 115,807 B | 52,552 B | 9,397,181 B | 293, 293, 289 ms | 293 ms |
| Official catalogue | 2,466,322 B | 115,807 B | 55,782 B | 9,981,930 B | 357, 307, 287 ms | 307 ms |
| Difference | +581,519 B | 0 B | +3,230 B | +584,749 B | | +14 ms |

Timing starts immediately before the Electron desktop helper launches and ends when the Forest survey Home card is visible. Each run uses a fresh profile, a separate local sample library and the same production harness. These six local observations describe representative startup. Cache state and host scheduling were uncontrolled, and the 287–357 ms range illustrates the variation. Catalogue pruning can be considered for future distribution provided the one-entry edit and rebuild workflow survives. [Method](measure.mjs) · [Baseline samples](before.json) · [Refinement samples](after.json)

## Retained exceptions and scope

Native checkboxes, select/date/time indicators, summary triangles, OS window chrome and file pickers retain platform rendering. CodeMirror, Markdown, mathematics, media/PDF content, artwork, chart marks, heat cells and importance stripes belong to their respective content or data owners. The shared reorder handle uses ↕, and Music uses ↑ and ↓ for ordering. Media zoom uses + and −, the management menu uses a textual ellipsis, and historical or read-only Plan task rows use a decorative completion check beside their status text. These are existing text, control or data presentations. The semantic SVG factory has no locally redrawn Lucide paths. [Phase 4E exception record](../phase-4e/implementation-review/README.md)

Verification covers the icon change and its real consumers. The [Phase 7 closure](../phase-7/closure.md) retains the earlier application-wide regression, accessibility and distribution qualifications.
