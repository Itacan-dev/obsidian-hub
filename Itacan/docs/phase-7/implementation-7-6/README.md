# Phase 7.6 · Settings, History and Statistics

**Product approved the implementation on 11 December 2026.** Settings now saves ordinary preferences as they change. Covers, websites, keyboard bindings and Project categories have their own transactions. History uses the same Settings page anatomy. Statistics opens as a dedicated footerless window and states the scope of each metric. The Phase 7.5 report refinements were approved and committed separately at `c342d84`. [D9 specification](../../phase-5/reconciliation/product-specification.md#d9-settings-and-relocated-functionality) · [Prototype Settings](../../../../.obsidian/plugins/hub-project-menu/lib/ui/settings.js) · [Convention registry](../../ui-conventions.md#phase-76--settings-history-and-statistics) · [Phase 7 handoff](../README.md#handoff-for-product-review)

## Production gallery

The paired captures use the same disposable library, actual production Electron renderer and local fonts. Ordinary captures use 1200 × 850, Standard text and Comfortable density. Constrained captures use 480 × 620, Extra large text and Compact density. The fixture includes a finished Plan, an ended time Oath, a legacy Oath, a replacement Project and both physical Research and Literature folders.

| Page or record | Classic Light | Classic Dark |
| --- | --- | --- |
| Appearance | [Light](light-appearance.png) | [Dark](dark-appearance.png) |
| Editing | [Light](light-editing.png) | [Dark](dark-editing.png) |
| Workspaces and Project categories | [Light](light-workspaces.png) | [Dark](dark-workspaces.png) |
| Tasks | [Light](light-tasks.png) | [Dark](dark-tasks.png) |
| Files & Data | [Light](light-files.png) | [Dark](dark-files.png) |
| Shortcuts | [Light](light-shortcuts.png) | [Dark](dark-shortcuts.png) |
| Existing Music controls | [Light](light-music.png) | [Dark](dark-music.png) |
| Device overrides and local applications | [Light](light-device.png) | [Dark](dark-device.png) |
| History · Tasks | [Light](light-history-tasks.png) | [Dark](dark-history-tasks.png) |
| History · Plans | [Light](light-history-plans.png) | [Dark](dark-history-plans.png) |
| History · Oaths, opened record | [Light](light-history-oaths.png) | [Dark](dark-history-oaths.png) |
| History · Activity | [Light](light-history-activity.png) | [Dark](dark-history-activity.png) |
| Statistics · workspace, period and charts | [Light](light-statistics.png) | [Dark](dark-statistics.png) |
| Statistics · inventory and library-wide comparison | [Light](light-statistics-inventory.png) | [Dark](dark-statistics-inventory.png) |
| Constrained Appearance | [Light](light-constrained-appearance.png) | [Dark](dark-constrained-appearance.png) |
| Constrained History | [Light](light-constrained-history.png) | [Dark](dark-constrained-history.png) |
| Constrained Statistics | [Light](light-constrained-statistics.png) | [Dark](dark-constrained-statistics.png) |
| Approved Progress Report date | [Light](../implementation-7-5/refinement/light-viewer.png) | [Dark](../implementation-7-5/refinement/dark-viewer.png) |
| Approved zero rating and editable reflection | [Light](../implementation-7-5/refinement/light-zero.png) | [Dark](../implementation-7-5/refinement/dark-zero.png) |

## Measurements

| Consumer and viewport | Window | Sidebar | Scrollable page or grid |
| --- | --- | --- | --- |
| Settings at 1200 × 850 | 980 × 722.5 px | 190 px | 756 × 595.2 px |
| Settings at 480 × 620 | 448 × 527 px | 132.5 px | 281.5 × 395.3 px |
| Statistics at 1200 × 850 | 980 × 680 px | — | 946 × 475.5 px |
| Statistics at 480 × 620 | 448 × 527 px | — | 414 × 244.3 px |

Settings adopts the prototype’s 980 × 780 px request and 190 px sidebar under the shared standalone viewport ceiling. A page at or below 25 em moves the control below its description. Both themes kept the sidebar and page within their horizontal bounds. The constrained History choice group can scroll locally to reveal its trailing choice. The sidebar can scroll vertically when enlarged text needs the space. The native select measured 174 × 39 px at Standard and 220.4 × 43 px at Extra large.

The reversible trial produced an 840 × 620 px Settings window, 150 px sidebar, 16 px page inset, 25 px section clearance, 11 px row padding and 18 px row gap. Removing the overrides restored the original measurements. Scrolling the page left the header and sidebar stationary. Editing Motion while scrolled retained both the scroll offset and field focus. The sidebar supports Tab, arrows, Home, End and native button activation. [Adjustment guide](../../ui.md#adjust-settings-history-and-statistics) · [Geometry and served asset hashes](results.json)

## Preferences and transactions

- A rapid Forest → Amber → Blue sequence left Blue on screen and on disk. Temporarily moving the disposable work file caused the next write to fail. The field and theme kept Blue, showed the filesystem error and saved Plum on Retry. The same field retained focus.
- The thirteen ordinary preferences in the receipt survived dismissal and a full process restart. A second Electron profile read the same library appearance, editor mode, saving mode, reading width, Project sort, task groups, preview preference and Music setting. The portable Quick Add binding worked on both profiles. The first profile alone used its Open settings override and installed application binding.
- A per-workspace Files override survived an ordinary default change and navigation. Another workspace used the saved library default. Restart cleared the session override.
- All eight settings pages with ordinary or keyboard defaults were reset through their scoped confirmation. The checks retained categories, custom cover configuration, websites and device launcher registrations when resetting adjacent preferences.
- A cancelled new category left the store intact. Creation, editing, cancelled deletion and protected in-use deletion were exercised. An invalid cover position and incomplete or invalid website address kept their management dialog open. Corrected drafts saved successfully. Library and device binding conflicts kept the prior assignment usable.
- The local player and volume control opened through Music. A configured website and chosen application reached the correct OS dispatch target. The focused fixture intercepted external dispatch at the OS boundary. The separate navigation workflow selected an actual library cover, opened a local WAV file, exercised playback and volume, and saved portable and device bindings before reaching its historical close timeout.
- An unsaved document and each continuing Oath state independently intercepted library switching. Cancelling preserved the buffer or commitment. An unrestricted switch to a second library and back used the ordinary router and applied each library’s own preferences.

[Preference checks and restart](preferences.mjs) · [Library and device settings writers](../../../main/settings.cjs) · [Management dialogs](../../../renderer/settings/management.js)

## History and Statistics

History paged from 50 to 68 task and step rows. Opening a task and the original Plan occurrence returned focus to their invoking controls. The 2025 legacy Oath kept its captured Literature identity while its current workspace link opened Research. A physically present Literature remained separately selectable. The removed Project’s archived activity provided no source command, while its same-path replacement retained its own working row. Opening the recorded Gauge notebook reached its moved physical document. The previously committed Settings change required no discard prompt. [History checks](records.mjs) · [Fixture provenance](fixture.mjs)

| Statistics card | Meaning of the existing calculation |
| --- | --- |
| Work distribution | Sum of report ratings within the selected workspace and period, with percentages of positive points. Zero and unrated reports contribute no points. |
| Activity over time, Tasks & steps completed | Recorded file creation/editing and task/step completion events in scope. Reopened completions are excluded as before. |
| Notes | Creation events during the period. Edited count uses distinct surviving notes in scope. Current physical inventory is independent of period. |
| Oaths | Matching historical sessions and their recorded committed time. A multi-workspace session contributes its full recorded duration when it qualifies. Legacy records without a duration contribute no minutes to the sum. |
| Projects | Current whole-library Project inventory, status and last qualifying recorded activity across all time. |
| Projects vs Resources | Whole-library report rating totals for the selected period, across every workspace. |

All five ranges were checked against stored reports. The two library-wide cards retained their values when the selected workspace changed. Inventory contained 16 distinct physical notes. The extra Watershed Resource contributed two, and a Research document attached to a Project appeared once. The empty Resource and empty library produced their own empty states. During an active and a fulfilled-but-continuing Oath, History stayed scoped, historical Plans and Statistics were unavailable, and a permitted attached document remained accessible. A real inventory read begun before signing was also refused when it completed after signing. [Results](results.json) · [Metric implementation](../../../renderer/progress/statistics.js)

## Verification and review boundary

Run `npm.cmd run build` and `node docs/phase-7/implementation-7-6/review.mjs` from the ordinary checkout. The driver creates disposable libraries and profiles and compares the served HTML, CSS and JavaScript with the build. The focused review produced 34 screenshots with zero renderer exceptions on Windows Electron 45.4.1. The copied main-process application file also matched its source. The four final report images and the report-only rating, deletion, historical-evidence and date checks are retained at their own verified revision. [Renderer driver](review.mjs) · [Report refinement receipt](../implementation-7-5/refinement/results.json)

The build, 81 domain and foundation tests, 120 laboratory appearance combinations, ten production appearance combinations and the ordinary offline desktop workflow passed. The dedicated commitments and dated Plan/Oath workflows also passed, including scoped History, interruption, fulfillment, continuation and deliberate Break. The desktop workflow opened Statistics in 57 ms on its measured run. The separate navigation driver reached its documented six-second close timeout after the Settings and local audio operations. Its subsequent relocation and reopen assertions were not reached in that run. The focused Settings proof independently restarted the application and checked portability in a second profile. [Appearance](../../../test/design-appearance.desktop.mjs) · [Commitments](../../../test/commitments.desktop.mjs) · [Plan/Oath](../../../test/plan-oath.desktop.mjs) · [Desktop](../../../test/desktop.mjs) · [Navigation](../../../test/navigation-desktop.mjs)

Product retained the Settings and Statistics presentation at all supported widths and approved the requested dimensions. [Final observations](../closure.md) The calculations retain their existing meanings. The wider Phase 7 qualifications and separately commissioned features are recorded in the handoff. [Phase 7 handoff](../README.md#handoff-for-product-review)
