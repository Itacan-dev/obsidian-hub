# Phase 7.1 · Project, Resource and Files

**Product approved the initial implementation subject to two refinements.** The [final refinement review](refinements/README.md) covers the filename heading and canonical Research identity. Project and Resource now share a dashboard-local Files, Tasks, Progress switcher. Files occupies the two reference tracks in the ordinary arrangement. The workspace banner, fixed search scope, navigation, bottom bar and card-driven track allocation continue to use their existing owners. Product approved the six-batch roadmap and preview preference policy before implementation. [Approved scope](../README.md) · [Source audit](../consumer-audit.md)

## Production renderer gallery

The verified implementation commit is `3b614fc262fd0f95074388a7852f1eeb16085695`, with renderer tree `800d94f5138f54b91c48145b612206d75cc71ba9`. Electron 45.4.1 served the compiled HTML, JavaScript and CSS from the ordinary checkout's production build. All three served asset hashes matched the files on disk. Seven focused renderer groups passed with zero page errors. [Production hashes, 18 captures and recorded checks](results.json)

| Surface | Classic Light | Classic Dark |
| --- | --- | --- |
| Compact Project | [Project](project-compact-light.png) | [Project](project-compact-dark.png) |
| Expanded Project with selected Markdown source | [Preview visible](project-expanded-light.png) | [Preview visible](project-expanded-dark.png) |
| Expanded Files with preview hidden | [Tree and list](files-preview-hidden-light.png) | [Tree and list](files-preview-hidden-dark.png) |
| Compact Resource | [Research](resource-compact-light.png) | [Research](resource-compact-dark.png) |
| Expanded Resource | [Files](resource-expanded-light.png) | [Files](resource-expanded-dark.png) |
| Expanded workspace Progress | [Resource reports](resource-progress-light.png) | [Resource reports](resource-progress-dark.png) |
| Constrained Files with Extra large text and Compact density | [Preview below the list](files-constrained-light.png) | [Preview below the list](files-constrained-dark.png) |

Additional captures show Project task disclosure, scoped Project reports, a reversal during the Files transition and the portable preference. [Project Tasks](project-tasks-light.png) · [Project Progress](project-progress-light.png) · [Interrupted Files](files-interrupted.png) · [Settings → Files & Data](files-preference-light.png)

## Behavior and ownership

- **Explorer.** The folder/title heading opens the logical workspace. Relative breadcrumbs lead back through that workspace even when the file lives under an attached Resource. Each menu operation still receives the physical path. Name, Modified and Created sort in both directions. Single selection, range selection, accessible context commands, inline creation and ordinary Open use the existing explorer. Compact Files offers an explicit preview window. Expanded Files offers show/hide from the row or list background, reachable with Shift+F10 on the focusable list even when empty. [Explorer](../../../renderer/workspace/workspace.js) · [Folder tree](../../../renderer/workspace/tree.js)
- **Preview.** A named read-only region displays inert UTF-8 Markdown or plain text and supported raster images. Local bounds start at 512 KiB for text and 24 MiB for images. Empty selection, unavailable file, invalid text/image, unsupported format, oversized content and denied access have distinct feedback. PDF and media Open continue through the desk. The main process validates the library and Oath before and after the read. The renderer invalidates outstanding results and releases image URLs on replacement or disposal. [Main reader](../../../main/file-preview.cjs) · [Renderer and session overrides](../../../renderer/workspace/file-preview.js)
- **Preference.** Settings → Files & Data saves the expanded preview default immediately in the library. It defaults on. An explicit menu choice belongs to the logical workspace for the rest of that open library session. A default change takes effect immediately on a workspace without an override. Library switch and application restart reset overrides. [Settings](../../../renderer/settings/settings.js) · [Portable defaults](../../../contracts/preferences.cjs)
- **Tasks and Progress.** Workspace Tasks retains its configured grouping, Plan/Oath indicators, completion and step disclosure in the full-width expanded list. The file and task menus account for current Plan membership, protected work and permitted scope. The existing report projection supplies the rolling 30-day count, annual heatmap and year-filtered workspace list. Existing records on a removed workspace remain historical when a new workspace uses the same path. Backfill, creation, viewing and editing retain their established entry points. [Tasks](../../../renderer/tasks/tasks.js) · [Progress](../../../renderer/progress/panel.js) · [Scoped projections](../../../renderer/progress/report-projection.js)

## Geometry, motion and adjustment

The ordinary reference tracks are **376 / 460 px**. The first-pass tree and preview shares are **25% and 32%**. The list takes the balance. Initial minima are **12 em for the tree, 19 em for the list and 13 em for preview**. Each workspace uses the measured explorer width and active font size. At intermediate widths preview moves below the other regions. At narrower widths all three stack. Long folder labels stay on one line with an ellipsis and retain their full names. Product subsequently retained these Files proportions and minima. [Manual controls and reversible adjustment](../../ui.md#adjust-dashboard-files) · [Grid and separators](../../../renderer/workspace/workspace.css)

The shared host clips and translates the outer panel over 220 ms. Its replacement header uses two 110 ms halves. Files keeps the tree, list and selection mounted. The visible preview has its own 110 ms ease-out and a local exit on continuous collapse. A hidden preview contributes no preview transition. Tasks and Progress use their existing replacement bodies. [Host](../../../renderer/ui/panel-expansion.js) · [Motion sampling and geometry driver](geometry.mjs)

At a 1440 × 1360 viewport the ordinary compact Files panel measured 903.33 × 848 px, including the 12 px gap between reference tracks. Expanded Files occupied the full 1361 px dashboard width. All three region headings started at the same vertical coordinate. The measurements below are from the same Project selection. [Recorded boxes, tracks and animation frames](results.json)

| Expanded condition | Tree width | List width | Preview width |
| --- | ---: | ---: | ---: |
| Visible | 339.75 px | 584.38 px | 434.88 px |
| Hidden | 339.75 px | 1019.25 px | 0 px |

Increasing the tree share from 25% to 30% moved the tree to 407.69 px. Removing that one override restored 339.75 px with the same outer width. With Extra large text and Compact density, the 620 px viewport placed preview below the two browsing regions. At 460 px all three stacked. Both layouts had zero horizontal overflow in the dashboard viewport. All three sort headings remained keyboard-operable. The desk's separate keyboard adjustment changed its rail from 564 to 282 px.

## Verification results

| Boundary | Observed result |
| --- | --- |
| Build and domain | Production build succeeded. All 67 domain/foundation tests passed, including the portable preference, bounded reads and late scope revocation. The first run used Windows' abbreviated Temp path and three child-writer probes timed out. The documented full Temp path produced a clean run. |
| Explorer and desk | A Project with its own Field records and an attached Research / Field records kept its logical Project identity. The attached physical folder was under Resources/Literature. Root restrictions, inline creation, range selection, six sort orders, scoped search, keyboard note Open and double-click PDF Open passed. |
| Workspace consumers | Task disclosure survived expansion and switching. Resource Tasks filled the expanded panel. The sample Project displayed two current-year reports including a real zero and one preceding-year report. The Resource showed its own report. The removed workspace with the reused path stayed separate. |
| Scope and persistence | The library default persisted. A workspace override survived navigation and cleared on switch/restart. Active and fulfilled-but-continuing Oaths allowed the Project's attached reference file, denied the private Resource file and retained the scoped task-location route. A superseded read returned no content to the old selection. |
| Motion | Frame samples retained the explorer nodes and selected path. The file-list offset returned to 62 px. The frame used translation and clip at natural scale. The observer saw settlement at 253 ms on expansion and 246 ms on collapse, including frame sampling and cleanup around the configured 220 ms effect. Reversal, consecutive requests, direct switching, resize, navigation cleanup, focus return and live reduction passed. |
| Keyboard ownership | In preview, Ctrl+A selected text and Ctrl+C delivered the selected Markdown to the browser copy event. The check suppressed that native clipboard write. Pasting into a folder still used the previously copied file, and Escape returned to compact Files. The desktop regression separately exercised file copy/paste. |
| Prior working flows | The normal offline desktop regression passed across split editing, file operations, clipboard, presets, task capture, Plan, report, Statistics and restart. [Desktop receipt](desktop.txt) |

## Reproduction and limits

From the ordinary Itacan checkout, build with `npm.cmd run build` and run `node docs/phase-7/implementation-7-1/review.mjs`. The driver uses the built Electron application and a disposable library and profile. Fixture names deliberately overlap between the Project and its attached Resource. The original capture used the former Research display alias. The current replay fixture uses canonical Research. The [migration replay](refinements/review.mjs) exercises both older physical arrangements. The run controls civil time for reproducible reports and Oath fulfillment, and pauses one file read to test stale results. Measurements are CSS pixels. The motion run samples actual renderer animations and uses Chromium's live reduction signal. [Fixture](fixture.mjs) · [Renderer verification](review.mjs) · [Permission checks](permissions.mjs)

The historical navigation-position, scoped-search, navigation-close and intermittent Project reorder qualifications remain in their originating records. The review covers keyboard operation and accessible names. Spoken Narrator wording, native tooltip timings, physical OS preference switching and native touch drag retain their previous qualifications. The existing prototype placeholder artwork still needs clearance or replacement before public distribution. [Phase 6 evidence and limitations](../../phase-6/README.md#source-acceptance-and-retained-qualifications)
