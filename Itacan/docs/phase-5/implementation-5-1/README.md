# Phase 5.1 · Dashboard allocation and shell

**Subsequent Product decision.** Product approved the Phase 5.1 implementation and retained the shell composition and bottom-bar appearance. Dashboard track dimensions remain provisional through evaluation of the reconstructed panel contents. The original measurements and review below are retained. [Phase 5.2 follow-up](../implementation-5-2/README.md)

**Ready for Product review, 4 December 2026.** Home, full Project and full Resource now take their panel sizes from one CSS grid. Settings → Files & Data switches libraries, and a Project card’s context menu manages its Resource folder attachments. The large-screen calibration is 376 px above 460 px. Pixel values, card artwork fit and the idle bar’s optical balance are provisional. [Approved strategy](../reconciliation/implementation-plan.md) · [Manual adjustment guide](../../ui.md#adjust-the-phase-51-dashboard)

## Actual renderer screenshots

These are captures from the ordinary checkout’s offline Electron production build, in Classic Light at 100% zoom with a disposable populated library. The 1440 px set uses a 1400 px viewport height so both full dashboard tracks are visible. The 960 × 840 set shows what a user sees before scrolling.

| Renderer viewport | Home | Full Project | Full Resource |
| --- | --- | --- | --- |
| 1440 × 1400 | [Home](1440-home.png) | [Canopy survey](1440-project.png) | [Literature](1440-resource.png) |
| 960 × 840 | [Home](960-home.png) | [Canopy survey](960-project.png) | [Literature](960-resource.png) |

| Real Home collection trial | Reference | After the single edit |
| --- | --- | --- |
| Resources shown, 1920 px | [Normal Resource height](visible-reference.png) | [Resource height +12 px](visible-resource-plus-12.png) |
| Resources hidden, 1920 px | [Two Project rows](hidden-reference.png) | [Project height +12 px](hidden-project-plus-12.png) |
| 600 px, Compact, Extra large | [Wrapped header, complete labels and scrollable Resource strip](constrained-collection.png) | The file records the ordinary calibration at this viewport. |

## What changed in the shell

- The cover begins at the top of the dashboard canvas. Four independently operable, equal-width navigation peers align to its right edge. The current dashboard route has an accent fill, supports focus and keeps the current view on activation. Presets returns keyboard focus when dismissed. Missing destinations are disabled.
- The entire row below identity is one panel-surfaced native search input. Home searches the current library. Full workspaces supply their owner plus attached roots to the existing search and intersect the existing Oath restriction. Workspace names, tasks, folder/file names, streamed Markdown matches, dirty document buffers, cancellation and keyboard result activation retain their existing owners. Broader search providers have a separate commission.
- The five left-hand idle commands are The Oath, Quick Add, Inbox, Log progress and Settings. Their native titles and accessible names identify each action. Existing live Oath states still open the working Oath dialog. Daily Plan remains on Home. Workspace Roadmap and Today’s plan have retired from the dashboard. Saved milestones and Plans retain their storage semantics. Saved website and application shortcuts can be opened from their existing settings, and the enabled local player can be opened under Settings → Music.
- A Project card offers attachment and named detachment through its keyboard or pointer context menu. The existing attached-folder command still works in Files. Both use the workspace association service, including its task protections. Category-level folder configuration belongs to Project category management when that feature is commissioned.
- Welcome retains both folder choice and sample onboarding. Recovery retains its own chooser. The ordinary switch runs the existing Oath and unsaved-document guards. Native cancellation keeps the current library and Settings draft. Successful switching closes the old Settings form. The desk’s Library utility opens Files & Data while preserving the rail arrangement. [Router](../../../renderer/app.js) · [Search](../../../renderer/ui/context-search.js) · [Home](../../../renderer/home/home.js) · [Settings](../../../renderer/settings/settings.js)

## Geometry and calibration

The Home builder and both workspace builders use the same parent rows. The workspace summary inherits them with CSS `subgrid`. At three columns Files spans both rows. At two columns it spans all four tracks beside two double-height summary panels. In the single-column arrangement Files occupies the first two upper tracks, Tasks the third, and Progress the two lower tracks. The 1000 and 700 px cutoffs measure the dashboard container. The desk uses its own rail width, panes, divider and saved layout. [Shared grid](../../../renderer/ui/shared.css) · [Workspace spans](../../../renderer/workspace/workspace.css) · [Independent desk](../../../renderer/workspace/desk.css)

The lower track starts with the Project and Resource heights plus **204 px** for headers, strips, protected clearances and remaining interior room. A positive Project height adjustment is counted a second time for the two-row design. The upper track is 84 px shorter. At a dashboard width of 36 em or less, both tracks gain one header minimum plus a spacing step, currently 52 px. This depends on the design dimensions and available width. Runtime content and disclosure do not participate in sizing. [Source controls](../../../renderer/ui/shared.css) · [Home strips and artwork](../../../renderer/home/home.css)

**How the allowance was calibrated.** In Comfortable/Standard at 1920 px, the visible collection measures 7 px to the header, 36 px for the header, 8 px to the Project strip, 138 px for the Project row, 16 px of strip clearance, 12 px to the 24 px Resources heading, 8 px to the Resource strip, 118 px for its cards and 16 px of strip clearance. That consumes 383 px. The two-row hidden layout consumes 395 px, including the 16 px inter-card gap and retained Resources disclosure. Of the 460 px lower track, the existing bottom inset and frame consume 15 px, leaving 62 px visible or 50 px hidden. The forthcoming header/subheader design can be tried against that room. One further 36 px heading, 8 px clearance and 1 px separator would consume 45 px. Its actual mounted cost is a Phase 5.2 measurement.

An initial 436 px lower-track trial at 600 px with Extra large text required 17 px of panel scrolling with Resources shown and 29 px with them hidden in Comfortable. The wrapped header measured 90.09 px. With the final 512 px lower track the same visible/hidden cases retain 73.58/61.58 px at the bottom, including the protected inset. All twelve final density, width and text combinations fit both states without vertical collection overflow. Horizontal strip scrolling remains available. [Measurements by case](results.json)

| Comfortable, ordinary three-column layout | Upper | Lower | Panel gap | Full Project and Resource Files |
| --- | ---: | ---: | ---: | ---: |
| Reconciliation baseline | 320 | 404 | 12 | 736 |
| Phase 5.1 starting dimensions | 376 | 460 | 12 | 848 |
| Resource 118 → 130 px | 388 | 472 | 12 | 872 |
| Project 138 → 150 px | 400 | 484 | 12 | 896 |
| After removing each edit | 376 | 460 | 12 | 848 |

Compact uses a 9 px panel gap and measures 845, 869 and 893 px for the same three Files states. At 960 px, Comfortable Files is 1708 px across its four tracks. The Resource and Project trials increase it to 1756 and 1804 px. At 600 px with Extra large text, the underlying tracks are 428/512 px and Comfortable Files is 868 px across two upper tracks. The same edits produce 892 and 916 px. In every case the actual Home, Project and Resource renderers received the same change per underlying track.

**Artwork and content.** The wide reference square measured 90 × 90 px with 14 px on the top, bottom and leading edges. Raising its card to 130 px gave 20 px on all three sides. Changing only the preferred square to 74 px gave 22 px insets and preserved track heights. At 600 px, each square reached 48 px before the strip scrolled. Labels stayed on one line and centered in the remaining space. Hiding Resources produced two column-major Project rows. Switching to an empty status, creating a seventh Project and disclosing real task steps preserved the measured outer rectangles. Removing each temporary input override restored the original sizes. [Paired captures](hidden-project-plus-12.png) · [Raw trials](results.json)

**Navigation, footer and desk.** At 1440 px the four navigation targets each rounded to 91 px. The widest label with its native button padding and frame measured 90.72 px. Search uses the same left and right edges as the panel grid and has a visible keyboard outline. Its background matched an actual panel in Classic Light and Classic Dark. The idle footer measured 45 px with five 36 px targets, 24 px glyphs and 8 px gaps. Changing glyph size, gap, minimum height and navigation alignment independently affected their intended owners. A 150 px target stress edit forced two lines at 520 × 740. The actual footer occupied 317 px and the view received the other 423 px. The original desk rail, internal rail panels and pane rectangles matched the before build at 1440, 960 and 740 px. A manually narrowed 260 px rail retained its geometry through both card edits and a hide/show cycle. [Before bounds](before.json) · [After bounds and served asset hashes](results.json)

## Verification and scope

The baseline was built and measured at reconciliation commit `5b03997a30ae6bc7e84c5be019cafb8d7d04fd84`. The current runner launches Electron 45.4.1 on `build/app` and compares the served HTML, CSS and JavaScript byte-for-byte with that directory. The fixture uses an offline profile and disposable libraries. Viewport measurements use CSS pixels. The two track trials ran with Resources already hidden and also with Resources shown, in Comfortable and Compact, Standard and Extra large text, at 1920, 960 and 600 px. The separate screen and desk comparison used 1440, 960 and 740 px. The evidence package contains the actual PNGs and JSON from the final run.

| Check | Result |
| --- | --- |
| Production build and domain/foundation suite | Production build succeeded. All 34 tests passed with the canonical Windows temporary path. The historical short-path interrupted-rename fixture timed out on the first run. |
| Search, menu, global operations | Keyboard and pointer attachment, named detach, preserved physical file, same-named results across a scope boundary, explicit scoped miss, global matches and keyboard opening passed. All five idle commands opened their real destinations. Presets returned focus and remained a menu. |
| Library integrity | Dirty-document cancellation preserved the draft and on-disk bytes. Cancelling native library choice preserved a Settings edit. Switching libraries left the destination’s preferences intact. A damaged disposable work file stayed byte-identical through recovery and return. Keeping an active Oath cancelled switching and retained the commitment. |
| Bundled onboarding | Welcome opened the guide and created a numbered Field Library beside an occupied destination. Bundled and copied library/work JSON parsed. Copied Markdown and image bytes matched the bundle, and the note opened in the desk. |
| Desktop regression fixtures | Deterministic Preset-save and retry, shared image/PDF task sources and Oath outcomes, read-only recovery with 1,000-note search, and the long-manuscript fixture passed. The design lab passed all 120 appearance combinations. The broad desktop workflow completed on the preceding shell build, including Plan, Progress, Statistics, split editing, capture, search and restart. |
| Broad scoped-search limitation | After the final caption-width adjustment, both broad desktop runs timed out after 8 seconds waiting for the `Session.md` result containing “Undo after remount”. This is the previously documented intermittent broad search case. The separate Phase 5.1 fixture checks real global, workspace, attached, unrelated and dirty-buffer hits. The final broad runs did not reach their post-search assertions. |
| Navigation fixture limitation | The navigation fixture exercised saved preferences, local audio, attached folders, scoped tasks and Presets, then timed out after 6 seconds at its first native window-close wait. Its later relocation and onboarding assertions did not run in that invocation. Onboarding and library switching passed independently in the Phase 5.1 fixture. |

From the ordinary checkout, run `npm.cmd run build` and then `node docs/phase-5/implementation-5-1/review.mjs` to regenerate the current captures and measurements. The `--before` mode is for the original baseline build. [Fixture and production identity](review.mjs) · [Assertions and reversible overrides](experiments.mjs)

**Product review.** Review the 84 px track difference, room below the existing collection pending the next header, artwork fit at constrained widths, and the footer glyphs and spacing. Project artwork and captions, the current panel titles/bodies, the physical Literature/Research compatibility path and the existing Oath state machine still come from their established owners. Category workflows, expanded panels and the new active Oath countdown/Fulfilled action belong to later authorized work. The release evidence measures Electron’s renderer and keyboard behavior. Native tooltip timing and Narrator’s spoken wording remain unverified.

The current Project face gives wrapped captions space by shrinking its top photograph and scaling the strip’s minimum column with text size. Its full name is available on the button. The diagonal card reconstruction and new reorder behavior retain their separate scope. Home keeps Resources disclosure on the mounted screen. Historical navigation positioning, intermittent Project reordering, scoped-search and navigation-close qualifications remain in the [verification record](../../verification.md). The focused Phase 5.1 passes establish the behavior of the exercised cases.
