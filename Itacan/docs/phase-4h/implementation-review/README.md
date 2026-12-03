# Phase 4H selection controls implementation

**Visually approved and closed on 3 December 2026.** Product reviewed candidate `61740849addf37383d5289fed01b4a213cacd72a`, the verification evidence and all eighteen requested screenshots. Product granted final visual approval and closed SEL-01–09 and all seven decisions A–G.

| Revision | Git object |
|---|---|
| Shared Phase 4G main baseline | `bf7e6f9950c55b002c4ff9d86a36daad4a92d1dc` |
| Approved investigation | `7bae97a13fbffc00881eddc9e360fb34563dd1a3` |
| Phase 4G renderer at both starting revisions | `a6383a3e615cb2708dece2e2ff2172cffebd6e85` |
| Phase 4H production implementation | `27dbdac88f028d8fcec5aa6ffd674e044eb2c381` |
| Standalone `Itacan` tree at the implementation commit, including documentation and tests | `599692c74e3d78d011eb41390270a83da9c7414c` |
| Phase 4H renderer tree | `43f9add6ad5d01155ea7464077e943041766fa27` |

## Visual review

The native-scale sheets pair actual Phase 4G and Phase 4H pixels. They cover rest, inactive and active hover, active hold, independent inactive and active keyboard focus, and first, middle and last selected positions. The object sheets show two selected rows alongside independent focus, and a long pending pick with its status. The fixtures use the same synthetic library, fixed application clock, Classic preferences, 100% zoom and device scale 1. Ordinary app captures use a 1440 × 900 viewport, with dedicated 380 × 650 overflow captures. The gallery links to the relevant crop or view at its original resolution.

| Comparison | Classic Light | Classic Dark |
|---|---|---|
| Joined states and seams | [Light choices](selection-light.png) | [Dark choices](selection-dark.png) |
| Row selection and framed picks | [Light objects](objects-light.png) | [Dark objects](objects-dark.png) |

| # | Production view | # | Production view |
|---|---|---|---|
| 1 | [Classic Dark Home](after/dark/01-home.png) | 2 | [Classic Light Home](after/light/01-home.png) |
| 3 | [History category](after/dark/03-history.png) | 4 | [Statistics range](after/light/04-statistics.png) |
| 5 | [Plan item type](after/dark/05-plan-type.png) | 6 | [New picks and In plan member](after/light/06-plan-picks.png) |
| 7 | [Focused multiline Plan pick](after/dark/07-long-pick.png) | 8 | [Counted Inbox filter](after/light/08-inbox-filter.png) |
| 9 | [Two selected Inbox rows and second-row focus](after/dark/09-inbox-multi.png) | 10 | [Workspace file multiselection](after/light/10-file-selection.png) |
| 11 | [Search input with its active result](after/dark/11-search.png) | 12 | [Read mode](after/light/12-doc-read.png) |
| 13 | [Edit mode with unsaved changes](after/dark/13-doc-edit.png) | 14 | [Settings navigation](after/light/14-settings.png) |
| 15 | [Constrained Home before final Tab](after/light/15-before-reveal.png) | 16 | [Same Home group after Tab](after/light/16-after-reveal.png) |
| 17 | [Components specimen in Classic Light](after/light/17-components.png) | 18 | [Components specimen in Classic Dark](after/dark/18-components.png) |

## Decisions and migration

| Approved decision | Implementation and boundary |
|---|---|
| A · Shared construction | `renderer/ui/choice.js` composes the production button factory. Each update takes the feature's current accepted value, unique IDs, visible labels and availability. Surviving controls retain identity during updates and reordering. The helper owns group naming, native pressed state and local focus reveal. |
| B · Mode paint | `.mode-choices` supplies family-scoped mappings for fill, ink, hover, hold and focus. Initial mappings use accent-fill, on-accent, accent-hover, accent-hover and on-accent respectively. The frame uses accent-indicator. Inactive buttons use ordinary command paint. |
| C · Connected geometry | The previous face removes its inline-end border and compensates with padding. The following face owns the 1 px inline-start seam. Either selected neighbor supplies its indicator colour. Exposed corners are 6 px, internal corners square. |
| D · Contextual objects | A shared 2 px inset leading stripe serves workspace rows, search results and Inbox rows. Each feature keeps its selection model. New Plan picks gain 1 px inset inside the existing frame. The New or In plan status and supporting path form the accessible description. Content-sized rows accommodate the multiline title. |
| E · Views | Progress History retains its joined category filter. Read, Live Preview and Edit share active paint on separate compact faces. Settings keeps navigation paint and the desk retains independent document tabs. The historical plain-text/underline convention applies to a future subordinate in-panel view strip if Product commissions one. |
| F · Keyboard | Each enabled choice is a native Tab stop. Space, Enter and pointer activation go through the feature callback. Moving focus preserves selection. Only a clipped focused choice moves its local horizontal scroller, by the measured missing distance. |
| G · Verification and migration | The production-backed Components specimen, paired release views, source-owner trials, preference matrix, AX, Windows UI Automation and launcher checks are recorded here. The original inventories and investigation trials remain in the [investigation package](../README.md). |

The five migrated groups formerly constructed their own buttons or updated selected paint in feature-local loops. The shared helper now presents the feature's value. Residual pressed-button paint is explicitly scoped to object pickers, score choices, desk tabs, Settings and independent toggles such as music tracks. Native inputs, route and current-location markers, drag destinations, completion, Oaths, heatmaps and statistics keep their independent meanings and appearance.

| Group | Feature-owned behavior | Baseline and final ordinary group width |
|---|---|---|
| Project status | Counts, active category, project ordering, grid scroll reset, focus after moving a project | 256.81 px |
| Statistics range | Current period, scope and calculated results | 347.19 px |
| Item type | Async file results, generation checks, disabled relink categories, pending picks and commit | 646 px |
| Filter items | Complete visible names/counts, pending draft flush, busy guard, same-kind bulk selection and detail pane | 207.28 px |
| History category | Session category, owner scope, event filter, history limit and region scroll | 259.22 px |
| Document display modes | Read/Live Preview/Edit, current document, editor state, dirty flag and saving | 186.59 px across separate faces and gaps |

The constituent border boxes matched their Phase 4G counterparts in both Classic schemes. At Standard/Comfortable the joined buttons were 36 px high and the separate document buttons 28 px. The Home widths were 81.77, 83.44 and 91.61 px. At 380 × 650 with Extra large text and Compact density, the Home choices occupied 304 px inside 288 px. Tab revealed Shelved with exactly 16 px of local scrolling, preserving Active, page position and the independently scrolled dashboard panels. The five-line Plan item grew from a 35 px clipped target to 151.08 px, containing its workspace and New status. The selected focus outline was 2 px with −2 px offset. [Group measurements](after/light/consumers.json) · [Local scroll and Plan measurements](after/light/observations.json).

## Contrast and preference verification

The production matrix crossed both Classic themes, five offered accents including Forest, two densities, three text sizes and ordinary or constrained widths. It compared each Home target to its investigation measurement, drove hover, hold and keyboard focus, checked movement in both directions, and tested both edges with first, middle and last active choices. Both Forest theme candidates remain laboratory-only. Ratios below are the minima across the relevant Classic samples.

| Effective relationship | Minimum |
|---|---:|
| Active text, or active focus, against resting fill | 4.79:1 |
| Active text or active focus against hover, and active text against held fill | 4.59:1 |
| Inactive text against its surface | 10.00:1 |
| Selected seam against resting neighbor | 4.87:1 |
| Selected seam against hovered neighbor | 4.71:1 |
| Inactive focus against its surface | 6.02:1 |
| Pending Plan text and supporting information against tint | 5.94:1 |
| Plan inset or selected contextual stripe against its effective surface | 4.71:1 |
| Focused selected Inbox row against its surface | 5.75:1 |

Text was checked against 4.5:1 and meaningful graphical boundaries against 3:1. Native disabled members retain reduced emphasis. The result and file checks used the actual resolved backing surface. [Light matrix](after/light/matrix.json) · [Dark matrix](after/dark/matrix.json) · [Contextual row measurements](after/light/flows.json).

## Independent adjustment trials

The driver changed one declaration on its actual rule in the loaded production stylesheet, sampled real controls and restored the full original declaration in a finally block. Each scene retains a full before snapshot, exact source and old value, during-state differences, and an equality check for every restored control. The snapshots include border-box size, label bounds, font, padding, icon viewport and stroke where present, edges, radii, focus, scroll and selection. Paint-only trials checked geometry during the edit. Each Classic scheme covered 27 scenes and 237 restored trials. The width and seam trials used stationary targets. A separate stripe-only trial compared the current workspace location, scored heatmap cell, current file in the document tree and active document tab. [Marker measurements](after/dark/markers.json).

| Trial | Authoritative change | Independent checks |
|---|---|---|
| A · Resting fill | Family fill from accent-fill to accent-hover | Resting joined choices and separate Read changed. Principal Create/Save, ordinary and destructive commands, and object indicators retained their paint. |
| B · Foreground | Family ink from on-accent to a 99% on-accent mix | Active labels and counts changed without target or font changes. Inactive and command ink, object text and supporting labels retained their roles. |
| C · Hover | Selected hover from accent-hover to accent-fill | Pointer over an active face changed hover paint. Rest, held, inactive hover, ordinary hover and contextual objects retained their own rules. |
| D · Hold | Selected held fill from accent-hover to accent-fill | Actual mouse down and native Space exercised the held relationship. Release outside preserved selection. Ordinary command hold retained its own paint. |
| E · Focus | Selected ring from on-accent to a 94% on-accent mix | Focus on a filled option changed outline colour. Other choices, focused Save/Create, field, checkbox target and objects retained their rules and focus geometry. |
| F · Row stripe | Shared stripe colour from accent-indicator to focus-ring | Selected files, the active result and both selected Inbox rows changed. Mode paint, Plan inset, navigation and command guards retained their appearance. |
| G · Framed pick | Plan inset from 1 to 2 px | The long pending pick gained one inward pixel. Its outer box, supporting information, disabled member and principal Add selected retained their geometry and state. |
| H · Seam | Following inline-start edge from 1 to 2 px | Both touching edges were measured in all selected positions. Independent fields, search, separate modes and footer targets retained their owners. |
| I · Allocation | Home header flex from its intrinsic basis to 152 px | A constrained replay required 152 px of scroll instead of 16 px. After restoring allocation the same Tab required 16 px again. The selected value and dashboard region positions were preserved. Other features kept their allocations. |

For a trial's complete before/during/after evidence, use the scene name in the release record and open its corresponding observations, flows or consumers file. The laboratory uses the same helper and CSS and includes real captures of feature-specific compositions. Its contract fixture verifies a focus-preserving reorder, count and availability updates, removal of obsolete options and explicit caller acceptance. [Manual adjustment guide](../../ui.md#selection-controls) · [Trial driver](adjustments.mjs) · [Release record](verification/release.json) · [Laboratory results](verification/components.json).

## Behavior and accessibility

- All five production groups exposed a named group and one pressed native button. AX names included the visible counts. In Inbox, deleting one of two texts changed the same connected button to “Texts (1)” and kept it pressed. The Plan AX descriptions included the project and either “New” or “In plan”, including the disabled existing member. [Group accessibility trees](after/light/consumers.json) · [Plan, Inbox and search trees](after/dark/observations.json).
- Real input exercised Home pointer, Tab, Space and Enter, focus movement without activation, History category restoration, Statistics filtering, Plan add/commit, and a missing-file relink in which selecting a second candidate replaced the first. The relink disabled Tasks and Workspaces. Inbox draft flushing, same-kind Ctrl-selection, Escape and focus return passed. [Focused workflows](after/dark/flows.json) · [Desktop transcript](verification/desktop.txt).
- Workspace Ctrl and Shift selection, keyboard movement, clearing and opening passed. Search kept input focus and its active descendant, then opened the selected result with Enter. Read, Live Preview and Edit preserved unsaved text, and manual Save wrote the edited Markdown before returning to Read. The general desktop suite also exercised file management, split editing, capture, restart and Oath flows.
- Windows UI Automation exposed “Future (0)” as a Button and its TogglePattern changed from Off to On through the actual provider. The renderer reported the same committed value. In a separate guarded Narrator attempt, Windows focus reached the choice in its Off state, but native Space did not activate it. A later attempt stopped at the foreground-process guard. The fixture shut down the reader it started. Spoken announcements remain unverified. Native control pixels and assistive-technology results are specific to this Windows/Electron environment. [UI Automation](verification/uia.json) · [Narrator result](verification/narrator.json).

## Build, launcher and regressions

The ordinary main checkout supplied the Phase 4G reference. The implementation and its independently built release are in `C:/Users/El_Baraka 2025/source/itacan-4h-investigation/Itacan` and its `build/app` directory. The normal branch launcher is `Open Itacan.cmd` in that checkout. Its Electron 45.4.1 executable came from that checkout's `node_modules/electron/dist`. The launcher starts the source application in development-launch mode. The comparison fixture starts the built application directly. Both served identical HTML, JS and CSS over the application protocol. Three fresh launcher processes used a disposable profile for sample onboarding, choosing an existing library and reopening after restart.

All 326 launcher build files matched the independent implementation build, including 292 public files. The baseline-to-implementation comparison distinguishes rebuilt renderer bundles and their content-addressed chunks from the two line-ending-only sample differences, `examples/Field Library/Resources/Research/Papers/Hello.md` and `examples/Field Library/itacan-library.json`. All bundled JSON parsed and passed conflict-marker checks. The release manifest records source-tree identities and the exact changed paths. [Baseline launcher](verification/before-launcher.json) · [Branch launcher](verification/after-launcher.json) · [Source and build comparison](verification/release.json).

| Verification | Recorded result |
|---|---|
| Build, domain and foundation | Production build passed. All 34 domain/foundation tests passed. [Transcript](verification/domain.txt). |
| Developer laboratory | 120 appearance combinations passed, separately from the 120-case production choice matrix. Both Components screenshots and the option-set contract passed. An initial run missed destructive hover paint. The same assertion passed on the isolated rerun. [All lab attempts](verification/lab.txt). |
| Earlier visual conventions | Production Classic appearance, platform typography, dashboard spacing and alignment, boundary and semantic icon checks passed. All 24 Phase 4F footer allocation samples per theme, bottom-bar wrapping and focus defaults matched the approved evidence. [Appearance](verification/appearance.txt) · [Typography](verification/typography.txt) · [Spacing](verification/spacing.txt) · [Boundaries](verification/boundaries.txt) · [Icons](verification/icons.txt) · [Buttons](verification/button-comparison.json). |
| Phase 4G inputs | Both Classic schemes passed the retained production input workflow, including 24 checkbox states per scheme, 13 px native glyphs in 24 px targets, focus, Space, Task save/reload, Roadmap persistence and scoped-search activation. [Light](after/light/input-regression.json) · [Dark](after/dark/input-regression.json). |
| Desktop and focused regressions | Preset-save, main offline workflows and commitments passed. The full command and direct navigation command stopped at the historical scoped-search result timeout. Recovery and the two-pane manuscript test passed separately. The first manuscript copy encountered an unavailable PDF cmap file and passed on retry. [Desktop](verification/desktop.txt) · [Navigation](verification/navigation.txt) · [Preset](verification/preset.txt) · [Commitments](verification/commitments.txt) · [Recovery](verification/recovery.txt) · [Manuscript](verification/manuscript.txt). |

During evidence collection, the first Markdown draft fixture appended text to the end of a table, which did not yield the intended reading-view assertion. The corrected fixture inserts a separate paragraph and checks on-disk manual-save state and the rendered result. A laboratory contract probe initially attempted inline script injection. The successful probe loads the test-only bundle from the existing permitted local source. A held-state replay lost hover during screenshot collection. Trials now measure the actual interaction before taking that capture. The first combined width-and-hover replay also moved the hit target while sampling hover. The successful replay checked pointer paint on stationary targets and exercised allocation separately. The retained checks use the shipped application and existing security policy.

Historical navigation-position, scoped-search, navigation-close and intermittent Project-card reordering issues remain open and non-blocking for Phase 4H. The original [investigation measurements, source inventory and limitations](../verification.md) remain available. Any future subordinate navigation design remains a separate Product decision.
