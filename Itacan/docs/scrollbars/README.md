# Scrollbars in standalone Itacan

**Implemented locally · 15 December 2026** · [Product approval](approval.md) · [SCROLL-01](../ui-conventions.md#scrollbars) · [Adjustment guide](../ui.md#adjust-scrollbars)

The [investigation](investigation/README.md) is the original baseline. The decisions above supersede the prospective language in its [proposal](investigation/Plan.md). All six choices are settled. The current implementation uses Chromium parts on eligible regions and preserves the original scrollbar on unqualified ones.

## Production captures

[Compare both themes and all five states offline](implementation/Review.html). Keep the adjacent PNG files in place. The comparison opens the original captures without starting Itacan.

These are crops of the compiled application with synthetic data. Look at the right edge of Tasks in each Home image. Calendar and the overflowing active Plan keep their content positions. The three small examples are the bottom lane of the annual Progress plot.

| State | Classic Light | Classic Dark |
| --- | --- | --- |
| Automatic at rest | [Light](implementation/light-rest.png) | [Dark](implementation/dark-rest.png) |
| Pointer inside | [Light](implementation/light-visible.png) | [Dark](implementation/dark-visible.png) |
| Direct thumb hover | [Light](implementation/light-hover.png) | [Dark](implementation/dark-hover.png) |
| Pressed | [Light](implementation/light-held.png) | [Dark](implementation/dark-held.png) |
| Drag beyond panel | [Light](implementation/light-drag.png) | [Dark](implementation/dark-drag.png) |

[Persistent policy](implementation/dark-always.png) · [Horizontal](implementation/horizontal-visible.png) · [Horizontal hover](implementation/horizontal-hover.png) · [Horizontal press](implementation/horizontal-held.png) · [Files](implementation/desk-files.png) · [Desk](implementation/desk-reading.png)

## Shared architecture

- [Platform policy](platform.md) starts in main. Only the current value and an unsubscribe function cross the [preload boundary](../../main/preload.cjs). A verified hiding preference permits automatic behavior. A verified persistent preference reveals every eligible overflowing viewport. Missing information, incompatible accessibility modes and unsupported allocations leave native treatment intact. There is no new setting.
- [Shared paint](../../renderer/ui/scrollbar.css) is imported once from shared CSS. It applies only to actual marked scrollports. The native lane never changes size on reveal, hover or hold. A transparent mask clips the centered ordinary face. The wider face grows inward. Horizontal geometry transposes the mask and radii. Chromium 156 requires direct selectors for reliable native part state updates. These selectors supply only private CSS variables consumed by the gated paint rules.
- [One controller](../../renderer/ui/scrollbar.js) per renderer arbitrates pointer, keyboard, active-descendant and actual scroll ownership. It honors native scroll boundaries even when they retain system paint. Only a recent relevant input or engaged scroll chain can start movement feedback. Passive listeners leave defaults intact. One resettable timer covers the reading interval. Direct native press controls the held face. [Search](../../renderer/ui/context-search.js) locally prevents the mouse focus transfer that would dismiss results during a native track click. The input keeps focus, and the engine still scrolls the results.
- The controller checks actual native and styled allocations on activation and scale changes. An eligible layout uses the difference, `--scrollbar-extra`, independently of visibility. The narrowest qualified allocations allow up to 2 CSS px of difference on matching axes. With an overlay, incompatible thickness or asymmetric allocation, keep the platform treatment. Measurement never selects an OS preference.
- A shared resize observer watches only conditional or guarded owners. A mutation observer handles dynamic registration, removal and invalidation. Reads are batched. During a policy or local eligibility switch Chromium can remove an auto gutter without installing its replacement. The controller refreshes only such missing gutters synchronously. It never writes scroll positions. Native-only mode disconnects the observers. Page teardown cancels timers, scheduled work, listeners and the preference subscription.
- [The component laboratory](../../test/design-lab/lab.js) uses the same controller with a local automatic policy, short and long examples and a horizontal list nested inside a two-axis viewport. Laboratory navigation and unrelated examples keep their own native behavior.

## Application inventory

The following index and the linked detailed registers account for the original [dashboard](investigation/Dashboards.md), [shared surface](investigation/Shared.md) and [Desk](investigation/Desk.md) inventories. Y and X mean vertical and horizontal scrolling. An eligible host can still fall back under EX-SB-04 or EX-SB-05.

| Surface | Current owner and disposition |
| --- | --- |
| Welcome, Home, Project, Resource and recovery page | The [route host](../../renderer/app.js) opts the stable `#view` into shared Y for width-constrained pages. Its side inset and maximum width compensate together. Desk owns its own panes. The stationary bar, notice, sticky headers, clipped labels, hidden pages and expansion copies have no separate indicator. |
| Calendar, Plan, Tasks and Progress | [Panel register and breakpoints](panels.md). Shared Y for Agenda, stacked month, compact and expanded Plan, dated columns, dashboard Tasks, Progress reports and Statistics. Annual plots use shared X. Monthly Progress has no lane. Shared list bodies use the actual feature viewport. |
| Related windows | [Dialog body](../../renderer/ui/dialog.js) supplies shared Y for ordinary forms, confirmations with content, Library guide, management, categories, Music, shortcut bindings, covers, websites, task and event editing, reports, Oath, dated Planner and full location. Stable Task and Planner bodies keep their allocation. Legacy daily collection, historical bodies, Plan picker and selection review retain independent ownership. Head descriptions and direct form alerts have their own guarded ranges. Headers, cards and fixed actions do not acquire a second scrollbar. |
| Menus and search | [Action popover](../../renderer/ui/menu.js) covers command, context, sort, workspace and Preset menus. [Context search](../../renderer/ui/context-search.js) covers all three dashboards. Both retain intrinsic placement, local keyboard reveal and automatic gutters. Short lists have no paint. |
| Folders and destinations | [Resource folder list](../../renderer/workspace/shared-folders.js) borrows from the window inset. [Destination lists](../../renderer/ui/forms.js) use the stable lane and preserve the gap outside the button by adjusting its trailing padding. Selection marks, labels and chevrons retain their alignment. Breadcrumbs stay native. |
| Settings and History | [Navigation and page](../../renderer/settings/settings.css) use separate Y owners. The page reaches through the outside window inset to fund safe clearance beyond aligned fields. Grid columns and the 25em container query still use the original content measure. History paging uses the page owner. |
| Quick Add, Inbox and stored copies | [Capture](../../renderer/capture/capture.css) covers the active editor or staged files and the independent list and detail panes. Files and Inbox rows move the clickable trailing boundary into existing padding for clearance. In the 15 px native case the row ends 5 px earlier, with the text and dates stationary. Destination rows give up 1 px of end padding. Plain copies use the working window, Markdown uses its stable reader and media uses its own viewport. |
| Oath | [Earlier task list and floating due choices](../../renderer/oath/oath.css) use shared Y when constrained. In-window choices flow with their dialog. Selection controls and native field interiors remain independent. |
| Files, editor, split layouts, media and recovery | [Desk register and evidence](desk.md). Shared Y for Contents, safe previews, eligible rail lists, Read and the public CodeMirror scrollport in Edit and Live Preview. Shared XY for fixed zoom media. The protected strips, constrained layouts, Fit and recovery exceptions appear below. |

## Exception register

These are retained behaviors. Recheck the named conditions when changing a layout or updating Chromium. [Panel details](panels.md#retained-exceptions) and [Desk details](desk.md#adoption-and-exception-register) give the individual owners and checks.

| ID and affected surface | Reason and retained behavior | Review condition |
| --- | --- | --- |
| EX-SB-01 · Workspaces and Project status | WS-03–08A and R1–R3 protect wheel splitting, pan, shading, focus, reorder and anchors. Keep hidden X in compact Projects and both Resource strips, thin stable expanded Projects and thin exceptional travel. Keep the hidden secondary status strip and local reveal. | Changed product contract or demonstrated access problem. |
| EX-SB-02 · Document Desk tabs | DD-2B owns the thin native X strip, connected geometry, selection, Close, drag and restored positions. | A change to tabs, their hit areas or split allocation. |
| EX-SB-03 · Fields and native UI | Textareas including Quick Add, Inbox, events, descriptions, daily notes, Planner and reflections keep native caret, selection, composition and resize controls. Autosizing and single-line fields keep their own reveal. Select, date and time popups, file and device dialogs, external windows and tooltips remain provider-owned. | A provider changes or exposes a safe application viewport. |
| EX-SB-03 · Embedded content | Preserve CodeMirror internals, local widgets, KaTeX, rendered media, PDF canvas and text layers. Local code, equations and live tables keep their native overflow or edit boundary. | A documented viewport or provider hit contract changes. |
| EX-SB-04 · Narrow horizontal commands | Destination and Files breadcrumbs, joined choices including History, Statistics, Plan, Oath, importance and scores, expanded-panel switches, Plan navigation, document commands and Files' outer heading/table keep their current native or hidden strip. A new bottom lane would change target height, placement or keyboard reveal. | There is room for a dedicated lane without changing the existing row, commands or list height. |
| EX-SB-04 · Transient or guarded surfaces | Task location preview keeps native overflow and dismissal. A clipped description has no user range. Measured owners keep native paint for a minimum thumb with one pixel of travel or less, a local geometry veto or an unexpected unsafe cross-axis range. | A revised preview or a longer, isolated viewport permits direct dragging and full target clearance. |
| EX-SB-04 · Files, Desk and recovery | The dashboard tree has no safe trailing gap beside the reorder grip. Preserve native outer rail and split host, narrow tree, surfaces adjacent to an overflowing host or vertical divider, and emergency reader contents. Fit remains native because its render loop depends on client width. | Requalify the affected rail, divider, tree, emergency layout or Fit sizing calculation against [the detailed register](desk.md). |
| EX-SB-05 · Platform or accessibility veto | Unresolved, unavailable, forced-colors, high-contrast, inverted or incompatible scrollbar allocations retain platform rendering. There is no overlay emulation. | Verify the actual signal and live changes in a supported build and prove the available geometry before enabling enhancement. |

Dormant Roadmap and workspace Plan code have no mounted route. Reassess on activation. Developer fixtures outside the dedicated specimen, inert motion copies, fixed chrome and non-scrollable wrappers are outside the production inventory.

## Verification

The [production test](../../test/scrollbars.desktop.mjs) uses a disposable profile and library, fixed date, real renderer and nonfocusable transparent Electron window. No personal data, system preference, prototype or release channel was changed. The [machine-readable results](implementation/results.json) record the actual sampled channels, controls and ranges.

| Check | Observation |
| --- | --- |
| Native paint at 100% | Both Classic themes measured 0 / 4 / 7 / 7 CSS px at rest, ordinary, direct hover and press. The face stayed 7 px while dragging outside the list. The outer six pixels stayed clear. The measured long-list minimum was 24 px. The horizontal annual plot measured 4 / 7 / 7 px and moved with native dragging. |
| Timing and input | Configured 100 ms in and 150 ms out, zero with reduced motion. The recorded 650 ms timer released at 652 ms. Native outside drag moved 383 px, a track click moved 272 px and Page Down retained keyboard feedback beyond the reading interval. Programmatic positioning stayed quiet. Forced colors restored the native 15 px allocation. |
| [Home comparison](investigation/evidence/home.json) | Five original configurations at 1440, 1440, 1070, 752 and 664 px. Maximum measured content, metadata, panel, action, footer or scroll-range delta was 0 px. The original columns matched. At 1× the 14 px inset and 15 px gutter became 13 px and 16 px. The active Plan's recorded 32 px is two balanced 16 px allocations. Only the trailing one is interactive. |
| [Panels](panels.md) | 24 comparisons at each of 1×, 1.25×, 1.5× and 2×. Maximum fractional difference below 0.026 CSS px. Ranges matched. Six handoffs, restoration, Workspaces and both sides of the dashboard, Calendar, Plan and Statistics boundaries passed. |
| [Files and Desk](desk.md) | All four scale runs passed within 0.1 CSS px. Verified responsive stacking, date alignment, rail, split protection, range selection, Read, Edit, Live Preview, large-table fallback, PDF Fit and fixed-zoom XY pan. [Measured rectangles](implementation/desk.json) |
| Search and menus | First Up Arrow revealed the last result without scrolling the page. A native track click and 193 px drag retained input focus. Filtering down to no matches removed the indicator. A constrained real sort menu kept internal navigation, End, Escape and focus return. |
| Other windows | Twelve comparisons including Settings at three sizes, search, task destination, Quick Add, Inbox and menu. Maximum sampled geometry and range delta was 0 px. Full targets had at least 4 px clearance. Destination filtering clamped to the top. Inbox preserved list 72, detail 47, textarea 32 and selection 10–25 through native and automatic switches. |
| Lab | Both axes and a nested horizontal list transferred visibility. At 23, 24 and 25 px the measured viewport kept native sizing. At 48 px it used shared sizing. Returning to the normal height and a single observation removed overflow. All 480 scrollbar contrast pairs passed in the existing theme and accent matrix. The lowest Classic ordinary ratios were 3.027 in Light and 3.032 in Dark. |
| [System policy](platform.md) | Real Windows automatic preference reached both development and temporary packaged startup. Missing helper yielded native. Four isolated policy tests cover changes, accessibility precedence, cleanup and races. Always-visible and policy switches in the renderer were controlled test inputs. |

### Reproduction

Run from the standalone directory. The desktop checks use the generated development build. Pass `--evidence` to the Home or Desk check only when refreshing its checked-in measurements and captures.

```powershell
node scripts/build.mjs
node --test test/scrollbar-policy.test.mjs
node test/scrollbar-policy.desktop.mjs
node test/scrollbars.desktop.mjs
node test/scrollbar-panels.desktop.mjs
node test/scrollbar-desk.desktop.mjs
```

The package check requires Windows. To exercise a fractional factor, pass e.g. `1.25` to the panel check and `--force-device-scale-factor=1.25` to the Desk check. The compact pixel comparison targets the original 1× Windows configuration.

### Scope of evidence

The [earlier native experiments](investigation/Findings.md) remain the reference for engine capabilities, native caps and alternatives. Existing [Workspaces](../workspaces-refinement/implementation/README.md), [tab](../document-desk-refinement/dd-2b/README.md), [field](../phase-7/implementation-7-4/refinement/README.md) and [menu](../phase-4i/implementation-review/README.md) evidence retains its original scope. The focused checks cover changed owners and representative paths. They do not replay every legacy Oath state, management dialog, attachment type or provider interaction.

Pending physical qualification includes toggling the actual Windows setting in both directions, sleep and resume, high contrast, assistive technology, touch, pen, precision momentum and moving between different monitor scales. macOS preference handling has simulated coverage only. Linux and unresolved platforms retain native behavior. A signed installer and external distribution were outside this task. No outstanding product decision remains.
