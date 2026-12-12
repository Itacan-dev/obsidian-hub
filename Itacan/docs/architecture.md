# Product and source map

Home and the category editor use the same Project card. The Home collections retain their Project-specific reorder owner and dashboard expansion host. Tasks owns the shared row and the projection of eligible Tasks into groups. Library settings supply the sort mode and both task grouping choices. Workspace visits maintain the recent Project list. [Design-system source map](design-system.md#phase-61-collections-and-task-rows) · [Phase 6.1b review](phase-6/implementation-6-1b/README.md)

For shared renderer ownership, consult the [design-system architecture](design-system.md), [convention registry](ui-conventions.md), and [manual adjustment guide](ui.md).

Phase 4B routes UI text through the active theme’s nine typography roles. The document renderer owns the separate prose, heading and source mappings. [Typography ownership and review](phase-4b/implementation/README.md)

Phase 4D assigns frames, corners, separators and elevation to their semantic owners. The full-dashboard frame protects the 15 px outer header inset. The rail owns its corner value independently. [Boundary geometry](ui.md#adjust-boundary-geometry)

Phase 4C gives the three full dashboards a common canvas, heading and search allocations, responsive grid tracks and one panel-gap owner. Home and the workspaces place their panels inside that grid. The document desk owns its rail and splits. [Dimensional owners](ui.md#adjust-spacing-and-sizing)

Itacan opens on Home. Workspaces own folders and notes. The document desk shows tabs and resizable nested splits. Quick Add and Inbox open over the current view. Home presents the daily Plan and opens its editor.

| Location | Responsibility |
| --- | --- |
| `renderer/app.js` and `index.html` | Library session, navigation, document desk, app bar and quit guard. After a task or capture write, only the current feature panels refresh. |
| `renderer/workspace/` | Folder management, contextual tree, tabs, split views and layout controls. The tree reads one expanded directory at a time. Tab switches preserve the other pane's editor. |
| `renderer/document/` | Markdown source, Live Preview and Read share one text buffer and undo history per open path. Selections and scroll offsets belong to the pane. Local PDF and image tabs use the same desk and store page, zoom or pan in the layout. |
| `renderer/home/` | Home composition, Project and Resource cards and [native Calendar](../renderer/home/calendar.js). The [projection](../renderer/home/calendar-projection.js) supplies one continuous [Agenda](../renderer/home/event-agenda.js) at both sizes. Expansion exposes its [month navigator](../renderer/home/month-navigator.js). Home registers Calendar first in the [dashboard-local host](../renderer/ui/panel-expansion.js) and disposes it on navigation. |
| `renderer/tasks/`, `renderer/capture/`, `renderer/plan/` | Tasks shares its face and checklist between the editor draft and execution rows. Capture supplies operation-specific destinations to the shared picker. Plan retains its own ordered entries, selection and history. [Editor and destination ownership](design-system.md#destination-selection-and-live-task-editing-in-phase-73) |
| `renderer/progress/panel.js`, `report-projection.js` | Project the existing library records by civil day and optional workspace. Home uses the rolling summary and year-specific report list. A workspace retains its scoped annual view. Presence, count and intensity are separate properties of the same records. |
| `renderer/progress/heatmap.js`, `heatmap.css` | Both grids share cells, level calculation and keyboard movement. The rolling grid fits its allocated plot. The year grid keeps seven weekday rows and scrolls horizontally when needed. Theme CSS owns the Classic fills and weights. |
| `renderer/settings/settings.js`, `management.js` | Settings serializes portable preference patches through the existing library writer. Nested editors own cover, website and shortcut transactions. Device shortcuts and installed application targets use the Electron profile. The router still guards library switching. |
| `renderer/settings/history.js`, `renderer/progress/statistics.js` | History uses stored activity, Plan occurrences and Oath snapshots with the current permitted source routes. Statistics combines the recorded metrics with an on-demand physical note inventory. The main process rechecks session and Oath access before returning the inventory. |
| `renderer/progress/report.js`, `report-card.js`, `statistics.js` | Report sessions separate close and Finish Plan offers from automatic workspace rows. Editor and viewer share workspace cards and evidence. Statistics reads current note metadata on opening and applies filters to that snapshot. |
| `renderer/workspace/desk.js`, `splits.js`, `divider.js`, `presets.js` | Tab placement and transfer, a tree of horizontal/vertical split proportions, keyboard and pointer resizing, and preset commands. The desk snapshots view positions from the document component. |
| `renderer/ui/` | Buttons, icons, fields, filters, hierarchical destination picker, native dialogs, feedback and shared CSS. `dialog.js` constructs working-window chrome. `shared.css` lists the content-driven and allocated window dimensions. [Adjustment guide](ui.md#adjust-working-windows) |
| `main/preload.cjs`, `main/app.cjs` | Named IPC operations, session checks, native file picker, OS Trash and app lifecycle. |
| `main/library.cjs`, `main/files.cjs` | Validated paths, UTF-8 Markdown, atomic saves, ordinary folder operations, move reference updates, staged captures and filing. |
| `main/tasks.cjs`, `main/plan.cjs` | Task identity, source, steps, Start, Due and completion. Plan entry validation, scheduling, ordering and history snapshots remain with the Plan. |
| `main/events.cjs`, `contracts/calendar-time.cjs` | [CAL-1](calendar-refinement/README.md) native event ranges, stable IDs and guarded mutations in the library work file. Oath enforcement uses the existing workspace and commitment authority. Event Location is plain text. |
| `renderer/calendar/event-editor.js` | [CAL-2 visit](../renderer/calendar/event-editor.js) resolves a stable event ID or opens a creation draft. It owns contextual fields, separate offset choices, read-only inspection, retry terms and withdrawal on scope change. Existing `ctx.events` operations and library transactions own persistence. [Adjustment guide](ui.md#adjust-the-native-event-window) |
| `renderer/home/calendar-projection.js` | `ctx.calendar.project()` reads authorized event days, Task deadlines and assigned Plan occurrences from the current work revision. This query has no clock or persistence effects. The Agenda passes the same result to the month control. Only a group containing authorized entries can produce a dot. |
| `main/progress.cjs`, `contracts/report-evidence.cjs` | File and task operations record activity. Editor and writer share eligibility for new reports. The writer validates workspace access and expected revisions inside the existing library transaction. Historical edits update the authored fields while preserving the original evidence field. |
| `renderer/work-operations.js`, `contracts/work-commands.d.ts` | Named feature operations and their input contracts. The renderer calls the relevant domain when changing events, tasks, Plans, Oaths, workspaces, presets, progress or settings. |
| `main/work.cjs`, `main/work-format.cjs` | Validate persisted records and serialize changes for one library. A task completion, Oath outcome and progress evidence can share one commit. Each replacement checks for intervening changes. |
| `main/workspaces.cjs`, `main/presets.cjs`, `main/capture-state.cjs` | Workspace context and Resource attachments, mixed layouts and Last File, and the Quick Add and Inbox lifecycle. |
| `main/capture-attachment.cjs`, `renderer/capture/presentation.js` | Resolve a library-private staged or stored attachment by current session and capture ID. Read its metadata, thumbnail or supported content under the current Oath. The same row receives distinct discard, deselect and read-only Open operations from its consumer. [Capture architecture](design-system.md#capture-and-inbox-in-phase-74) |
| `main/project-categories.cjs`, `main/category-artwork.cjs` | Stable category IDs, membership, folder defaults, guarded deletion and journaled Project creation. The library stores imported image bytes by content hash. |
| `main/oath.cjs`, `main/project-planning.cjs` | Regular Oath scheduling, rest, terminal outcomes, scope and history, plus Project phases and milestones. |
| `main/recovery.cjs`, `main/library-format.cjs`, `main/drafts.cjs` | Recover interrupted moves and filing, protect old metadata during an upgrade, and store unsaved drafts in the device profile. |
| `main/search.cjs`, `renderer/ui/context-search.js` | Search filenames and Markdown within the selected scope, stream matching lines from bounded reads, overlay dirty buffers, and cancel superseded queries. |
| `main/settings.cjs`, `main/music.cjs` | Portable preferences and playlist order, device-specific shortcuts and window bounds, and local audio paths. |
| `scripts/`, `test/` | Source bundling, filesystem tests and the offline desktop workflow. |

## Dependencies

Electron supplies the shell, native dialogs, local protocol and sandboxed preload. CodeMirror 6 and its Markdown language package provide the editor. Markdown-it, markdown-it-texmath and KaTeX render previews. The build bundles PDF.js, its worker and fonts for offline papers. Fontsource supplies local interface fonts. esbuild bundles the renderer, Playwright drives the desktop tests and Node's test runner exercises the filesystem and domain operations. Dashboard and dialog sizing use CSS Grid, Flexbox and container queries.

**Native Calendar · CAL-1 through CAL-4 closed.**

[Final ownership and verification](calendar-refinement/closure/README.md) · [Approved decisions](calendar-refinement/decisions.md)

[LibraryWork](../main/work.cjs) publishes one committed session snapshot. Events belong to the library. Tasks own Due and completion. Plans own assignment, activation, captured occurrences and outcomes. Only main reconciles Plans and Oaths. A successful command can also reconcile unrelated time boundaries, so Home updates Calendar on every accepted snapshot, including layout writes and moves. Failed reads withdraw the Agenda until the next authoritative success. The existing recovery screen handles an unreadable initial library.

[Calendar](../renderer/home/calendar.js) validates each route against current permissions and record identity. A continuation uses the source event. History resolves by occurrence key. Planner opens on the recorded assignment day in the original zone. The Oath owner handles due and deferred responses. The renderer uses the projection’s next boundary to refresh presentation, with a minute ceiling and focus and visibility checks for clock and zone changes. No Calendar history, provider source, persisted schedule copies or additional lifecycle scheduler. [Approved scope](calendar-refinement/decisions.md) · [Compiled renderer checks](../test/calendar-agenda.desktop.mjs)

[Month navigation](calendar-refinement/cal-4/README.md) belongs to this Calendar instance. The existing leading-day anchor drives the grid unless a month is being inspected independently. Activation positions the live list using its measured viewport and tail. A selected empty day is a single disposable group in the list. It never enters the projection. Failed reads clear the grid as well as the list. Home disposal and library switching discard local month state. [Compiled navigator checks](../test/calendar-month.desktop.mjs)

## Appearance and the developer laboratory

Both renderers import `renderer/ui/shared.css`. Its first two imports load [foundations](../renderer/ui/foundations.css) and [theme roles](../renderer/ui/themes.css) before component paint. The normal renderer adds feature styles. The laboratory mounts production controls and imports the feature styles its specimens need, including the Task date/time layout. Its layout and captured examples live in the development bundle. [appearance.js](../renderer/ui/appearance.js) applies concrete identity, intrinsic color scheme and preference attributes in both renderers. The [catalog](../contracts/preferences.cjs) supplies scheme metadata and production availability. [LibraryWork](../main/work.cjs) migrates a stored legacy appearance during a normal serialized transaction. Electron supplies OS lightness solely when migration needs it. [Settings](../renderer/settings/settings.js) owns library cover resolution, placement, persistence orchestration and device operations.

The [laboratory entry](../test/design-lab/lab.js) runs under a [separate Electron host](../test/design-lab/host.cjs) without a preload. The [launcher](../test/design-lab/launch.mjs) builds and opens it in a disposable directory. The production app retains its ordinary entry, navigation, preload and IPC sender checks. See the [Phase 3 evidence](phase-3/README.md) for bundle boundaries and verification.

Within a theme, CSS owns aesthetic values. A theme selector can override foundation defaults such as font families, radii and border width. Phase 4A varies colours and shadows. Density, text size, reading width and motion remain separate usability attributes. Components own structure, interaction and geometry. See the [colour ownership and migration record](phase-4a/2026-11-29/README.md).

## Storage decisions

### Research workspace identity

`Resources/Research` is the canonical physical root. The library enumerates fixed cards by their real directory names and exposes every other Resource directory separately. The renderer derives workspace labels from physical paths. The bundled art key is `research` and the asset is `assets/research.jpg`. Report cards, Statistics and destination selectors resolve both fixed and additional Resources from this catalogue. [Library catalogue](../main/library.cjs) · [Card art](../renderer/workspace/artwork.js)

On the first validated work read, the library queue recovers pending operations and reconciles elapsed Plan and Oath boundaries. For a safe legacy-only library, it applies the existing path rewrite to the next work state, validates it and journals the directory identity, original work digest and proposed metadata. One directory rename and the usual move recovery commit the new routes and the portable `researchFolderMigrated` receipt. An interrupted or divergent operation uses the same recovery checks as other managed moves. An outstanding Oath, unresolved device draft or conflicting destination record keeps its physical routes until a safe reopen. [Migration](../main/research-resource.cjs) · [Work transaction](../main/work.cjs) · [Journal](../main/recovery.cjs)

Plan history keeps captured labels and routes alongside the current navigable reference. Report evidence and immutable Oath terms keep their recorded values. Timed Oath history can store `workspaceRoutes` for current filtering and permission checks separately from the original pledged workspaces. A migrated library can resolve a former-root link or inline image in authored Markdown and recover a device draft under its previous key. A physical legacy directory takes precedence over that link compatibility. [Domain checks and collision policy](phase-7/implementation-7-1/refinements/README.md)

### Document and work records

Documents keep their file identity. Structured records use library-relative paths for file and workspace references, and UUIDs for tasks, captures and Plan entries. A managed move updates these references together. An active Plan looks up the current task when displayed. Manual finish snapshots titles, routes and completion state. A day-end snapshot records the Plan’s original midnight and leaves an unobserved task outcome unknown. Managed moves update the live navigation target while preserving the captured route.

**Tasks refinement complete.** The [decision register](tasks-refinement/decisions.md) and [closure audit](tasks-refinement/closure/README.md) govern the current implementation. The feature owns task semantics, the shared controls own interaction and each host chooses its presentation.

**Tasks after 49D.** [The task writer](../main/tasks.cjs) accepts a title, logical workspace and optional physical location, completion, ordered steps, Start and Due with optional times, importance and description. It checks valid dates, clock dependencies and Start ≤ Due. Completion changes only the addressed task. [The work transaction](../main/work.cjs) coordinates activity, Oath advancement and capture resolution. Plan references still resolve by task ID. A saved Plan owns its own appointment.

**T1 execution.** The [shared task face and host controls](design-system.md#phase-61-collections-and-task-rows) coordinate live completion across Tasks and executing Plan. Parent and step requests include the existing optional expected-task snapshot in [the contract](../contracts/work-commands.d.ts). The pending state lasts only for the request. Library format, domain transitions and editor submission stay unchanged.

**T2 presentation.** The [group owner](../renderer/tasks/tasks.js) supplies display context to the same face. Group headings can shorten visible metadata without changing route resolution, ordering or refresh deadlines. [Plan cards](../renderer/plan/plan.js) choose their execution mode and retain historical occurrence identity. [Passive selection](../renderer/plan/plan-card.js) borrows task presentation only. The existing work services remain the sole write path.

**T3 editing.** Direct Add/Edit, Calendar, executing Plan, the desk and single-text capture conversions retain [one task editor](../renderer/tasks/task-editor.js). Its clone holds the local task and stable step identities. Native controls keep unfinished segments mounted. The [shared field](../renderer/ui/field.js) reports changes and explicit removal, while the property pair alone owns date and time dependency. A partial entry blocks submission and retains the last valid summary. Emptying a date also empties its clock. A cleared time leaves its date. The existing dialog, session guard, expected-task comparison, Oath checks and task command still own submission and retry. The logical workspace and physical attachment remain distinct. This change adds no record types or migrations.

Standalone records are development data. Product allows disposable data to be reset and requires no support for obsolete formats. A new task contains only supported fields. Editing merges those fields into the stored record after the existing snapshot check. Unrecognized keys can remain incidentally. They have no scheduling, validation, grouping, Calendar or completion semantics. Each occurrence remains independently addressable, even when titles or step IDs coincide. Recorded activity, report evidence and signed terms retain their own identities. T0 adds no conversion, migration, adapter or version branch. [T0 audit and checks](tasks-refinement/t0/README.md)

Project display order is saved per status in `projectOrder`. Each workspace can save its top-level folder order in `explorers[path].order`. Both use library-relative paths and share the existing managed move updates. The file listing keeps its own sort order.

The library work file uses ordinary JSON and the same atomic replacement helper as note saves. Managed moves and Inbox filing record the pending change before touching the destination. On reopening, matching file identity or content allows the operation to finish. Divergent copies remain available for recovery. If a note save succeeds but activity logging fails, the note stays saved and the editor reports the logging issue. One active writer per library is the intended operating model. The [library guide](../README.md) describes the on-disk layout.

New libraries have a version 2 marker. Before the first structured change to a version 1 library, Itacan saves its original marker and work file together under `.itacan-recovery/`. The work file retains its version 1 record format and gains optional domain fields. A separate device profile keeps recovery drafts, window geometry, local application bindings and audio volume. A closed library can move independently of that profile.


## Fields introduced in 0.3.0

| Field in `itacan-work.json` | Meaning |
| --- | --- |
| `reports[]` | One authored rating and/or reflection per live workspace and civil day. Removed occurrences retain their own creation time and evidence. An explicit zero counts. Saving an unset score and blank reflection removes the live record. Today’s save captures eligible activity. Editing an earlier day preserves its saved snapshot, including an empty or historically absent field. |
| `activity[]` | Note and Project operations and task/step completions carry their time, owning workspace and current route. A managed move retains the first known route in `recordedPath`. Note edits within ten minutes coalesce as before. Reopening a task or step records its local `reopenedOn` date so a later backfill can distinguish a subsequent day’s reopening from a same-day reversal. |
| `tasks[].steps[].id` | Stable step identity for recording completion even after editing its text or moving it in a list. |
| `plan.endsAt`, `timeZone` and historical entry routes | The intended local day boundary and readable historical references. Task entries in an active plan still refer to the live task by ID. |
| `lastLayout` and `presets[].layout` | Each pane has an ID, ordered physical file paths and per-file view state. The optional `views[file].workspace` identifies the logical workspace through which that tab opened. Older tabs use the layout context or the physical workspace. Rename, Research migration and Oath layout checks cover the new route. Internal split nodes hold direction, children and share. Rail visibility and preferred width travel with the layout. Document buffers continue to use physical identity. [Desk adoption](phase-7/implementation-7-2/README.md) |

Visits and reading interactions keep one timestamp per workspace in memory for the close prompt. Statistics requests a metadata listing on demand.
