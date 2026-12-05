# Phase 5.4 · Dashboard expansion

**Product approved Home Workspaces and Tasks and closed Phase 5.** Expand either panel below search, switch using the two icons at the left of the header, then use Collapse or Escape to return. The active panel owns its ordinary commands. Tasks opens its existing editor through Add task. New project remains in the Projects subheader until the approved category-aware form exists. [Product specification, C0–C3](../reconciliation/product-specification.md#c--expanded-panels) · [Adjustment guide](../../ui.md#adjust-dashboard-expansion)

## Phase 5 closure

On 5 December 2026 Product approved 5.1 dashboard allocation, 5.2 shared panel headers, 5.3 working-window chrome and 5.4 expansion. The approved production commit is `3060f575c4d96f8f048c73209c6ce3e097c14fc9`, the verified review candidate is `ce7b5b6e0e62c7cdcc75748bc2fa2d6da4d82386` and the renderer tree is `b9b0e4523d90710cd2876df1f7024f5ac8275103`. Closure preserves all production files, dependencies and build configuration. The recorded implementation checks supply verification for the documentation-only fast-forward.

The [family table](#coverage-and-limits) carries the remaining Files preview, Calendar Agenda, Plan columns and Progress heatmap proofs into their reconstruction scopes. The independent panel and window adjustments retain their approved owners. Dashboard track sizes and the identified individual window calibrations remain provisional. The inherited Inbox timestamp, navigation-position, scoped-search, navigation-close, intermittent Project-card reordering, native tooltip and assistive-technology qualifications retain their existing dispositions. Phase 6.1 will exercise card reordering and the Workspaces grid-to-strip transition with their reconstructed contents.

## Renderer captures

| What to inspect | Actual production images |
| --- | --- |
| Home shell and both settled presentations at 1440 × 1400 | [Compact Home](compact-home.png) · [Expanded Workspaces](expanded-workspaces.png) · [Expanded Tasks](expanded-tasks.png) |
| Continuous Workspaces collection during expansion | [55 ms](workspaces-expansion-055.png) · [165 ms](workspaces-expansion-165.png) |
| Continuous Workspaces collection during collapse | [55 ms](workspaces-collapse-055.png) · [165 ms](workspaces-collapse-165.png) |
| Replacing Tasks body during expansion | [Outgoing at 55 ms](task-expansion-055.png) · [Incoming at 165 ms](task-expansion-165.png) |
| Interruption and responsive layout | [Reversal from a displayed intermediate frame](interrupted-reversal.png) · [Settled after resize to 980 × 850](resized-tasks.png) |
| Enlarged text in the stacked dashboard | [Expanded Workspaces at 640 × 700, Compact density and Extra large text](narrow-workspaces.png) |

The fixture opened the production Electron renderer offline in Classic Light at 100% zoom with 32 Projects, four Resources and 48 Tasks. The settled images show the whole viewport. Sequence images crop the panel region and pause the actual Web Animations at the stated times. Separate runs sampled uninterrupted movement with animation frames. The renderer driver compares the served HTML, CSS and JavaScript with the compiled files. [Driver](review.mjs) · [Checks](transitions.mjs) · [Sampling code](probe.mjs) · [Raw results](results.json)

## Construction and scope

Home gives its grid two registrations, in the fixed relative order **Tasks, Workspaces**. The host tracks one logical destination and owns travel, cancellation, modal-safe Escape, keyboard return and listener cleanup. The header reuses the actual creation and expand/collapse buttons. A named navigation strip replaces the compact title. Only its active destination shows a text label. Keyboard users can Tab through commands, move between destinations with arrows or Home/End, and activate with Enter or Space. A direct switch at the settled expanded rectangle has no spatial travel. [Host](../../../renderer/ui/panel-expansion.js) · [Header](../../../renderer/ui/panel-header.js) · [Home registrations](../../../renderer/home/home.js)

The bounded reconstruction consists of two reusable body presentations. **Workspaces** lays out the same live cards in a scrollable, row-major region above Resources. **Tasks** mounts the full-width list presentation, carrying over the live row controls, step disclosure and partition state. Its feature still supplies eligibility, ordering, completion and editing. Both consumers save their compact and expanded scroll positions. The two registrations add no settings, storage schema or new workflow. Project card restyling, drag reconstruction, task row styling, grouping preferences and general adoption remain in their planned batches. [Workspaces layout](../../../renderer/home/home.css) · [Tasks projection](../../../renderer/tasks/tasks.js) · [Approved implementation sequence](../reconciliation/implementation-plan.md)

## Geometry, motion and interruption

The shared spatial duration is 220 ms at zero delay with `cubic-bezier(.2,.75,.25,1)`. The outgoing header fades linearly from 0–110 ms and the incoming header from 110–220 ms. Tasks uses those halves for its outgoing and incoming bodies. Workspaces keeps the live collection visible. CSS supplies the duration, easing and the footprint from the existing dashboard tracks. Text and icons retain their natural proportions. [Scoped CSS](../../../renderer/ui/panel-expansion.css)

| Measured relationship | Production result |
| --- | --- |
| Workspaces at ordinary width | Four Project columns with 138 px row height. The 559 px viewport held 1,216 px of content and showed partial rows. Scrolling Projects left the Resource strip in place. |
| Task working width | Task rows used the full 1,316 px list viewport in a 1,361 px panel. An open step disclosure survived mode changes and direct switching. |
| Scroll and focus | Workspaces restored 196 px horizontally in compact mode and 111 px vertically in expanded mode. Tasks restored offsets of 140 and 193 px. The first switch icon stayed at x = 57 px on direct switch. Collapse returned focus to the current panel's compact Expand action. |
| Reversible adjustment | Setting `--panel-motion-ms` to 300 yielded 150 ms fades with the incoming fade starting at 150 ms. Removing the override restored the 220 ms treatment. |
| Interruption | Early and late reversals started from the visible bounds. A second destination could take over during travel. A repeated request for the active destination kept the running effects. Native cancellation, resize and navigation released transition state. Returning to Home produced a fresh compact dashboard. |
| Reduced | Chromium's emulated OS signal changed at 60 ms. The explicit preference changed through the production root binding at 154 ms. Each settled the active transition immediately. Subsequent requests under reduction had zero local effects. Returning to ordinary motion kept the settled state. Settings persistence has its separate Phase 4J evidence. |

The frame sequence caught a lost compact Project scroll offset, a 5 px shift of the first switch icon and a disappearing Resource row. The corrected host measures the Resource section's trailing space at both endpoints. All four Resource cards remained visible at 0, 55, 165 and 216 ms in each direction. During collapse their top moved from 1158.03 px through 1145.76 and 1141.25 px to 1141.04 px, settling at 1141.03 px. The Project grid progressively exposed fewer cards, then returned to its compact horizontal strip and restored its 196 px scroll offset. [Paired frames and measured card intersections](results.json)

At narrow stacked widths the expanded working area uses the upper track, inter-panel gap and lower track. Collapse reveals the return control in the actual view scrollport. At 640 × 700 with enlarged text, switching from Workspaces to Tasks and collapsing placed keyboard focus on Expand Tasks at y = 34.39 px. On the ordinary fixture, the cover, heading, search, navigation, 1,361 × 848 px grid footprint and bottom bar stayed stationary during sampled travel. Outgoing visuals were inert and hidden from accessibility. [Per-frame geometry, effects, focus and scroll](results.json)

The four uninterrupted runs observed the first settled animation-frame sample at 247 ms for opening Workspaces, 235 ms for closing it, 239 ms for opening Tasks and 242 ms for closing it. These wall-clock intervals include event handling, layout, sampling and callback scheduling. The Web Animations timing records themselves specify 220 ms for travel and 110 ms for each fade. At 55 and 165 ms the applicable outgoing and incoming regions respectively measured 0.50 opacity. An in-flight repeat retained all five original Task effects. Canceling the spatial effect at 78 ms released the remaining effects and left the selected Tasks panel usable. [Effect timings and interruption data](results.json)

## Coverage and limits

The compact Project strip scrolls horizontally. Expanded Projects reflow into rows and scroll vertically. The same cards stay mounted, with eight at least partly visible near the end of the recorded collapse and five visible after compact layout resumes. The screenshots let Product review this change of arrangement alongside the provisional dashboard track sizes. [Near-compact moving frame](workspaces-collapse-165.png) · [Settled compact frame](compact-home.png)

| Family | Status |
| --- | --- |
| Home Workspaces | Continuous collection verified on the live Project and Resource nodes. Sparse status and hidden Resources also exercised. |
| Home Tasks | Replacing body verified with real tasks, disclosures, scroll, direct switching and the existing Add task window. |
| Files | Awaiting the continuous explorer and separately timed, prepared preview, with both preview-visibility states. |
| Calendar | Awaiting continuous external-event Agenda and loading additional days after settlement. |
| Plan | Awaiting compact-to-three-column replacement and its date/plan lifecycle. Future-dated activation retains its existing feature-parity qualification. |
| Progress | Awaiting the rolling/annual heatmaps, retained date context and Product review of their transition. |

Project and Resource dashboards await their real registrations. The desk retains its independent geometry. The screenshot and timing evidence covers sampled renderer frames. OS reduction was exercised through Chromium's live media signal. Physical OS preference switching, native tooltip timing and Narrator spoken wording retain their qualifications. The historical navigation-position, scoped-search, navigation-close and intermittent Project-card reordering issues remain open. The separately matched Inbox timestamp clipping belongs to D7 reconstruction. [Inbox comparison](inbox.md) · [Historical verification](../../verification.md)

## Verification and provenance

Production commit `3060f575c4d96f8f048c73209c6ce3e097c14fc9` has renderer tree `b9b0e4523d90710cd2876df1f7024f5ac8275103`. The Phase 5.3 approval and matched Inbox comparison were recorded separately in `35f8831dc3b204b86418a6c13dbb5e7d28b28032`. The production changes are confined to the Home registrations and collection layout, Tasks list presentation, shared panel header, expansion owner and its stylesheet entry.

| Check in the ordinary Windows checkout | Result |
| --- | --- |
| Production build and renderer | The packaged-source build passed. Electron 45.4.1 loaded the built entry HTML, CSS and JavaScript. The release driver ran offline with disposable data and observed zero uncaught renderer errors. [Production results](results.json) |
| Everyday source launcher | `Open Itacan.cmd` opened a fresh development process with a disposable copy of the bundled Field Library. Enter expanded Workspaces, Right Arrow focused Tasks, Space selected it and Enter collapsed it. Focus returned to Expand Tasks. All three served entry assets matched the independently verified build by SHA-256. [Launcher record](launcher.json) · [Driver](launcher.mjs) |
| Domain and foundation | 34 of 34 tests passed. |
| Laboratory | All 120 appearance combinations passed, including shared controls, keyboard, dialog validation, focus return and narrow layouts. |
| Existing targeted regressions | Deterministic Preset saving and retry passed. The commitments replay passed for Task sources and relinking, Roadmap data, Oath fulfilment, deliberate Break and History. |

Run the following sequentially from the standalone application directory. On Windows, use the canonical local temporary directory for the domain test fixtures if the shell supplies its short-name alias.

```powershell
npm.cmd run build
node docs/phase-5/implementation-5-4/review.mjs
node docs/phase-5/implementation-5-4/launcher.mjs
$env:TEMP = [IO.Path]::Combine($env:LOCALAPPDATA, 'Temp')
$env:TMP = $env:TEMP
npm.cmd test
node test/design-lab.desktop.mjs
node test/preset-save.desktop.mjs
node test/commitments.desktop.mjs
```
