# Phase 4G input implementation review

**Product visually approved and closed INPUT-01 through INPUT-09 and decisions A–F on 3 December 2026** after reviewing the report, verification evidence and all sixteen requested screenshots. Approval covers the field and Name migration, ordinary and specialized textarea geometry and resize behavior, native select/date/time/number widgets, bounded checkbox focus and intrinsic glyph sizing, the single connected-search seam with independent focus, and intrinsic Roadmap allocation. The approved review candidate is `4c018c6d45e5d4a805b811d222b75f7081de5f52`. The sheets below compare the approved Phase 4F renderer with the implemented renderer on the same Windows host.

[Classic Light comparison](classic-light.png) · [Classic Dark comparison](classic-dark.png) · [Convention registry](../../ui-conventions.md#phase-4g-input-conventions) · [Maintainer’s adjustment guide](../../ui.md#adjusting-inputs)

## Changes measured in production

Measurements are CSS pixels at 100% zoom. Both Classic schemes produced these dimensions. The comparison sheets use device-scale-one crops. A fractional box origin can add one raster row or column to a crop.

| Consumer | Before | Implementation |
| --- | --- | --- |
| Task description | 58.59 px rendered, 36 px effective minimum | 78 px rendered and minimum, vertically resizable. The additional height activates the modal scrollbar in this fixture and reduces the available width from 502 to 487 px. |
| Task checkbox | 13 × 13 native input within a 24 × 24 label. The keyboard outline painted on the glyph. | Same glyph and target. The target paints the 2 px outline with −2 px offset. The native checkbox receives Tab, Space and click. |
| Roadmap “Milestone achieved” | Input box 381 × 13, with focus across the stretched box | Input 13 × 13 inside a 24 × 24 focus target. Its surrounding text label remains clickable. |
| Project and Resource search | Two adjoining 1 px edges, with rounded inner corners | One 1 px edge on the search input. Inner corners are square, outer corners 6 px. Both controls keep 1 px/−1 px focus. |
| Roadmap milestone date | 126.22 px | 40.30 px intrinsic at Standard text. |
| Roadmap phase start date | 106.92 px with task disclosure closed, 43.06 px with it open | 40.30 px in both states. End date in the expanded form remains 40.30 px. |
| Quick Add / Progress Report / Plan notes | 90 / 60 / 56 px | 90 / 60 / 56 px. Quick Add has fixed height. Report retains its 60 px minimum and vertical resize. Plan notes open at 56 px and retain the existing 48–180 px drag range. |

The initial comparison viewport was 1440 × 900. At 380 × 650 with Compact density and Extra large text, Task’s scrollable body showed 395 of 464 px, with the footer bottom at 584.25 px. In both Roadmap edit forms the date grew to 45.70 px and Save and Cancel measured 83.22 px wide, ending at y=585. The expanded phase body scrolled 1,159 px of content inside 398 px. [Paired geometry](geometry.csv) · [Light workflow](after/light/workflow.json) · [Dark workflow](after/dark/workflow.json)

## Decisions and migration

| Approved decision | Production owner and outcome |
| --- | --- |
| A · Native field anatomy, INPUT-01–04 | `field()` constructs the labeled native element. `askName()` reuses it and retains requiredness, 180-character maximum, initial value/selection, trimming and dialog submission. New Project rejected an empty name, created the trimmed name on Enter and discarded the cancelled draft. Preset rename selected the original name and saved the trimmed replacement. The label uses Control, the entered value Body, with an 8 px gap, 36 px minimum, 8 × 12 px padding, 1 px frame and 6 px exposed radius. The direct Task title keeps 2 × 6 px padding. |
| B · Textarea minimum, INPUT-04 | Ordinary text fields and labeled textareas share paint. The single-line minimum now excludes textareas. The existing `.field textarea` supplies 78 px and its native resize handle. Dragging, long multiline editing, scrolling, saving and reloading were exercised. |
| C · Native select, date, time, number and range, INPUT-05/08 | Browser controls retain their native values, popup/keyboard behaviors, constraints and dependent availability. Task owns its labeled date/time pair and 12 px gap. The tests opened both pickers, saved and reloaded a date and time, exercised 1–366 recurrence bounds, and advanced the native number stepper by arrow key and by clicking its upper half. Media range and document editing retain their own paths. |
| D · Checkboxes, INPUT-06 | The existing `checkTarget()` moved from Tasks into the shared field module. A standalone target is a label. Inside an existing text label it is a span. Only the native input enters the tab sequence. Task edit/row, step edit/row, Oath selection/status and Roadmap milestone/phase consume it. The field width/padding/surface rule excludes checkboxes. A wider associated label can still toggle the control. |
| E · Connected search, INPUT-07 | Workspace CSS removes the select’s trailing frame, squares the two inside faces and keeps the input’s leading frame. Each control retains its own focus. Group height stayed 44 px at both measured widths. Scope selection moved focus to search, ArrowDown selected the live option and the result list began exactly at the group bottom. Resource Enter opened the selected sample document. Home and rail retain their independent frames. |
| F · Roadmap allocation, INPUT-02/04/09 | Only the milestone and phase edit body adds `roadmap-fields`. Local grid rows size intrinsically and align at the start. Field order, milestone achieved state, phase task assignment, body scrolling and footer space were checked. Working and historical Plan use their original grid. |

The shared editable selector binds the field surface, ink and frame to the existing semantic roles. Placeholder opacity is 1. Keyboard text focus is 1 px at −1 px. Native controls supply caret, selection, disabled and read-only state. Settings links the read-only recorder to its visible instructions with `aria-describedby`. Native required checks, shortcut collision and retry, shared form alerts, busy/inert behavior and safe button defaults keep their existing feature/dialog owners. The deterministic Preset-save test covers failed writes, retry and duplicate prevention. [Architecture](../../design-system.md#input-construction-and-geometry) · [Name and field owners](../../../renderer/ui/field.js) · [Dialog lifecycle](../../../renderer/ui/dialog.js) · [Shared CSS](../../../renderer/ui/shared.css)

The migration removed the hand-built Name label and control, the Task-local target helper, the blanket direct-checkbox-label minimum, the overbroad ordinary-field styling of checkboxes and the single-line minimum competing with the textarea rule. The Roadmap and search exceptions live in their existing feature stylesheets. The original construction, prototype and standalone inventories remain available in the investigation. [Investigation](../README.md) · [Construction sites](../construction-sites.csv) · [Workspace edges](../../../renderer/workspace/workspace.css) · [Plan layout](../../../renderer/plan/plan.css)

## Reversible adjustments

The probes edit the authoritative declaration in the loaded production stylesheet, measure the mounted controls, and restore its complete original declaration in `finally`. Each Classic run recorded 50 trials across ten adjustments. Every restored snapshot matched its starting snapshot. The JSON stores the full starting measurements, changed measurements and equality result. Supplementary focused-Save trials cover the button with an actual keyboard outline. [Light trials](after/light/review.json) · [Dark trials](after/dark/review.json) · [Trial code](trials.mjs)

| Trial | Temporary edit | Observed response and comparisons |
| --- | --- | --- |
| A · Surface | Shared field background from `--field` to `--tint` | Name, Task title, Settings select and direct search changed. Compared mounted buttons, panels and document editor. |
| B · Frame | Shared field border colour from `--control-line` to `--ink` | Name, Task title and Settings select changed. The labeled native range also shares this outer CSS frame. The test recorded its geometry independently. |
| C · Placeholder | `::placeholder` from `--muted` to `--ink` | Empty Home search and Task title changed. Entered ink, caret, supporting text and field metrics stayed fixed. |
| D · Field focus | Editable outline colour from `--focus-ring` to `--ink` | Focused Title, Start date, Name and native select changed. The 1 px/−1 px geometry stayed fixed. The focused Save and checkbox use separate selectors. |
| E · Textarea | Labeled textarea minimum from 78 to 88 px | The description grew by 10 px, moving its label/body allocation. Single-line fields, the range and the three specialized textareas retained their sizes and resize policies. |
| F · Accent | Bounded native input from `--accent-fill` to `--accent-indicator` | The checked native Task and Roadmap pixels changed. Their original pixels were recovered byte for byte. Principal commands, selected modes, domain paint and text kept their mappings. |
| G · Checkbox focus | Target outline colour from `--focus-ring` to `--ink` | Only the target changed on checked and unchecked Task and form controls. Glyph and associated-label geometry stayed fixed. Save retained its own keyboard stroke. |
| H · Seam | Select inline-end width from zero to one control-frame width | The seam returned temporarily to 2 px. Resource and Project controls reallocated their adjoining edge. Dashboard group, Home, document rail, list anchor and unrelated radii were stable. |
| I · Error | `.form-error` from `--error` to `--ink` | A real Settings shortcut collision changed only the alert’s paint. Fixing the conflict allowed the same form to save. |
| J · Roadmap | `grid-template-rows: none` and start alignment temporarily returned to `auto minmax(72px,1fr) auto` and normal alignment | Milestone and phase stretched again. Working/historical Plan, Task date pair, other modals and footers retained their allocations. |

For K, paint trials compare border and content boxes, minima, padding, local and parent gaps, type, frame, radius, focus offset, target bounds, resize policy and grid tracks at each visited route. Geometry trials also record surrounding controls. Both checkedness states and disabled availability were exercised separately. [Native Task pixels before](after/light/accent-task-before.png) · [During](after/light/accent-task-during.png) · [Restored](after/light/accent-task-after.png)

## Contrast, accessibility and platform coverage

The pixel samples distinguish the native mark from its fill, the meaningful edge from adjacent surfaces, and the inset target outline from the surrounding panel or dialog. The Windows renderer drew 13 px native glyphs at all tested density/text-size combinations. That observation does not set a platform-wide glyph dimension. Across 778 sampled field relationships and 84 native-pixel comparisons, all applicable active text met 4.5:1 and all sampled meaningful graphics met 3:1. [Field relationships](field-contrast.csv) · [Rendered native pixels](native-pixels.csv) · [Verification result](verification/input-results.txt) · [Verification script](verify.py)

| Relationship, measured as a ratio to one | Classic Light | Classic Dark |
| --- | ---: | ---: |
| Entered ink / field | 15.91 | 12.91 |
| Placeholder / field | 5.74 | 6.52 |
| Frame / field, minimum frame / exterior | 3.55, 3.28 | 3.92, 3.39 |
| Field focus / field | 6.74 | 7.78 |
| Task target focus / panel, checked and unchecked | 6.23 | 6.73 |
| Roadmap target focus / dialog, checked and unchecked | 6.74 | 6.73 |
| Lowest checked-fill or unchecked-edge / panel across offered accents | 4.20 | 3.08 |
| Lowest native mark or edge / glyph interior | 4.54 | 3.04 |
| Date and time indicator cores / closed field | 21.00 | 17.04 |
| Select arrow / field | 15.91 | 12.91 |
| Number hover arrow / native track | 3.32 | 5.28 |
| Settings error / dialog | 7.18 | 8.35 |

The actual Chromium accessibility tree exposed the Name textbox’s value and required flag, Task and step names and checkedness, the disabled scheduled Oath task, dependent time, the Settings recorder’s read-only state, and the selected option and active descendant in search. Real keyboard input selected all 285 characters of the long Task title. A label-edge click and Space produced exactly two changes. Saving and reopening preserved task and step state, their order, multiline text, scheduling values, milestone achieved state and phase task links. [Light observations](after/light/observations.json) · [Dark observations](after/dark/observations.json) · [Persistence tests](verification/persistence-final.txt)

Windows Narrator ran with the real production window in the foreground. With focus on “Task complete”, a physical-key Space event changed the native checkbox from Off to On. Windows UI Automation observed the same focused name and native CheckBox role before and after. The test obtained no matching utterance from Speech Recap, so spoken wording remains unverified. Forced-colour emulation in the Windows Chromium renderer yielded a 21:1 checkbox target outline against the system backing. A disabled control was captured separately. System-wide high-contrast settings, other operating systems and other screen readers were outside this pass. [Narrator results](verification/narrator.json) · [Forced-colour focus](after/dark/focus-active-Theme%20default-true.png) · [Disabled control](after/dark/disabled-forced.png) · [Microsoft Narrator keyboard reference](https://support.microsoft.com/en-us/accessibility/windows/narrator/appendix-b-narrator-keyboard-commands-and-touch-gestures)

Theme default, Blue, Plum, Forest and Amber were checked on actual native pixels. The two Classic schemes crossed both densities, all three text sizes and default/Blue for representative controls. A second 48-state pass focused the actual native checkbox by keyboard and measured its target stroke in both checkedness states at every combination. Native popup painting and segmented formatting follow Chromium and the OS. A long translated scope label clips when closed at 380 px, but the complete option remained available and keyboard-selectable. The number spin part measured 15 × 20 px. Hovering the control center did not expose a distinct arrow in the crop on this host. Hovering the native spin part exposed it, and clicking it advanced the value. The release captures used en-US. Lab controls use the host locale. Forest theme candidates remain lab-only. [Light spinner](after/light/number-stepper.png) · [Dark spinner](after/dark/number-stepper.png)

## Visual review index

Open the PNGs at native size for the focus and seam comparisons. The before/after sheets use matching Field station content, fixed local time, 100% zoom and device scale one. Smaller focused crops accompany the full production views.

| Subject | Classic Light | Classic Dark |
| --- | --- | --- |
| Matched before and after | [Light](classic-light.png) | [Dark](classic-dark.png) |
| Home | [Light](after/light/Home%20full.png) | [Dark](after/dark/Home%20full.png) |
| Project / Resource connected search | [Project](after/light/Resting%20project%20workspace.png) · [Resource](after/light/Resource%20workspace.png) | [Project](after/dark/Resting%20project%20workspace.png) · [Resource](after/dark/Resource%20workspace.png) |
| Migrated Name prompt | [Light](after/light/Name%20modal.png) | [Dark](after/dark/Name%20modal.png) |
| Task description / date and time | [Description](after/light/Description%20full.png) · [Pair](after/light/Start%20pair%20full.png) | [Description](after/dark/Description%20full.png) · [Pair](after/dark/Start%20pair%20full.png) |
| Task / form checkbox keyboard focus | [Task](after/light/task-focused-true.png) · [Form](after/light/form-focused-false.png) | [Task](after/dark/task-focused-false.png) · [Form](after/dark/form-focused-true.png) |
| Roadmap milestone / phase | [Milestone](after/light/Roadmap%20milestone%20full.png) · [Phase](after/light/Roadmap%20phase%20full.png) | [Milestone](after/dark/Roadmap%20milestone%20full.png) · [Phase](after/dark/Roadmap%20phase%20full.png) |
| Quick Add / Progress Report / Plan | [Crops](specialized-light.png) · [Quick Add](after/light/Quick%20Add%20full.png) · [Report](after/light/Log%20progress%20full.png) · [Plan](after/light/Edit%20plan%20full.png) | [Crops](specialized-dark.png) · [Quick Add](after/dark/Quick%20Add%20full.png) · [Report](after/dark/Log%20progress%20full.png) · [Plan](after/dark/Edit%20plan%20full.png) |
| Extra large at 380 × 650 | [Light](after/light/Constrained%20full.png) | [Dark](after/dark/Constrained%20full.png) |
| Lab, Components → Fields | [Light](fields-light.png) | [Dark](fields-dark.png) |

## Regression results and remaining limitations

| Check | Result |
| --- | --- |
| Production build, domain and foundation tests | Passed. 34/34 tests. [Build](verification/production-build.txt) · [Domain](verification/domain.txt) |
| Appearance and developer lab | Passed 120 preference combinations, shared controls, keyboard, validation and constrained layouts. The production appearance test also reopened saved preferences in a fresh profile. [Matrix](verification/lab.txt) · [Production preferences](verification/appearance.txt) |
| Typography, spacing, boundaries and iconography | Passed on the final runs. The typography check caught an actual early wrapped-title alignment regression. Correcting the target alignment preserved the 24 px box beside long titles. The boundary test now checks the square inner and rounded outer search corners independently. An icon run reported a transient Statistics-close position mismatch. The same strict check passed on retry. The lab test scrolls font specimens into view and waits for the intended font paint after two initial Forest glyph checks failed. [Typography](verification/typography.txt) · [Spacing](verification/spacing.txt) · [Boundaries](verification/boundaries.txt) · [Icons](verification/icons.txt) |
| Phase 4F commands and modal footers | Passed. All 24 measured Task footer samples per scheme, bottom-bar wrapping, contrast, thresholds and focus defaults matched the approved 4F observations. [Run](verification/buttons.txt) · [Comparison](verification/button-comparison.json) |
| Preset save, commitments, recovery, manuscript | Passed separately, including failed writes/retry, Oath selection and fulfilment, Roadmap persistence, and native editing. [Preset](verification/preset.txt) · [Commitments](verification/commitments.txt) · [Recovery](verification/recovery.txt) · [Manuscript](verification/manuscript.txt) |
| Input-specific production runs | Passed in both schemes. The two runtimes each collected 43 mounted views per scheme, plus focused crops and independent interaction checks. Early probe failures included ambiguous date/option selectors, an already-active Home command and an unsettled narrow-scope measurement. A separate persistence probe was corrected to observe the document’s actual reading view after Enter. [Baseline attempts](verification/before-inputs.txt) · [Candidate attempts](verification/after-inputs.txt) · [Workflow attempts](verification/persistence.txt) · [Completed workflow](verification/persistence-final.txt) |
| Complete `npm run test:desktop` | Stops at `test/desktop.mjs:139`. Navigation position measured y=303 where the test expected y=0. The untouched shared main reproduced the same rectangle and assertion. The chained command’s later suites did not execute in that invocation. [Candidate](verification/desktop.txt) · [Untouched main](verification/baseline-desktop.txt) |
| Independent navigation suite | Timed out waiting for “Scope check shared source” at `navigation-desktop.mjs:103`. The historical scoped-search, navigation-close and intermittent Project-card reordering issues remain open. [Navigation transcript](verification/navigation.txt) |

## Source and launcher provenance

| Item | Verified identity |
| --- | --- |
| Shared main and pre-change renderer | `083a9f3b99cfa74d834dec3ad4e55f928cb1c9d5`, renderer `bba6d4e208f13a75046a0ef234395c808c1664d2` |
| Starting investigation | `c79c595951231974bc8315cbea1e271fdedb3752`. All 84 changed paths relative to shared main were inside the investigation directory. |
| Production implementation commit | `f25fee488542f499d4d5fd5f5315dee112f0d3bb` on `investigation/phase-4g-inputs`. The subsequent review commit adds documentation and evidence. |
| Standalone / renderer Git trees at implementation | `1183e0ed4a595d726f13686a46d17a324cb34f73` / `a6383a3e615cb2708dece2e2ff2172cffebd6e85` |
| Candidate checkout | `C:\Users\El_Baraka 2025\source\itacan-4g-investigation\Itacan` |
| Normal launcher and runtime | `Open Itacan.cmd` in that checkout, with Electron 45.4.1 at `node_modules\electron\dist\electron.exe`. The launcher process reports the checkout as its application source and serves its built public files. The release probes launch that checkout’s `build\app`. |
| Release build | `build\app`, 326 files including 292 public assets. Byte-manifest SHA-256 `69c99453467bdcf7b30513890ffcd72b41f6e01d54c94928e4652fbd55c619a5`. |

Three fresh Electron processes exercised first-run sample onboarding, choosing a copied library and reopening it after restart. Each process, executable, source, profile, library and served entrypoint was checked. The launcher exercised New Project’s native required Name field and matching footer controls. All 326 files matched the independent production build byte for byte, and all four bundled JSON files parsed and passed conflict-marker checks. Each release probe checked its build path, URL, zoom and the launcher’s JS, CSS and HTML digests. The baseline comparisons used the ordinary main checkout’s build, which matched the pre-edit worktree launcher on those assets. The earlier investigation documents two cross-checkout CRLF-only differences in bundled sample files. The candidate-to-candidate launcher comparison required raw byte equality. [Source objects and digests](provenance.json) · [Candidate sessions](launcher.json) · [Pre-edit sessions](baseline-launcher.json) · [Historical line-ending comparison](../build-correspondence.json)

## Reproduction

From the candidate’s `Itacan` directory, run the following against disposable data. The before replay expects a separate built `Itacan` directory at the listed shared-main revision. The normal launcher verifier compares the independent build to the launcher’s rebuild. Running the collectors replaces the generated evidence at the named destinations.

```powershell
npm.cmd run build
python docs/phase-4g/implementation-review/launcher.py
$env:ITACAN_INPUT_BASELINE = 'C:\path\to\separate-phase-4f-checkout\Itacan'
python docs/phase-4g/implementation-review/collect.py --before
python docs/phase-4g/implementation-review/collect.py
python docs/phase-4g/implementation-review/collect.py --persistence
python docs/phase-4g/implementation-review/verify.py
python docs/phase-4g/implementation-review/sheets.py
python docs/phase-4g/implementation-review/regressions.py domain lab appearance typography spacing boundaries icons buttons preset commitments recovery manuscript navigation desktop
```

Run `collect.py --narrator` separately in an interactive Windows session, with Narrator initially closed. The helper starts its own reader and verifies the test window owns system focus before operating it. Image analysis and sheets use Pillow. The feature captures are available from the Fields specimen in `npm run design-lab`.
