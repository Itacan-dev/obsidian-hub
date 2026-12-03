# Phase 4J · Motion implementation review

**Phase 4J is closed.** On 3 December 2026, Product gave final approval after reviewing the implementation report, temporal measurements, verification evidence and both laboratory screenshots. MOTION-01 through MOTION-05 and decisions A through F are closed.

System follows the live reduced-motion media query. Explicit Reduced applies with either OS signal. All production changes are in [foundations.css](../../../renderer/ui/foundations.css). The stored choices, Settings binding and defaults remain compatible. The Components lab uses the actual binding and production choices/menu. Its disposable CSS and guarded Web Animation probes live in development tooling.

## Product records

| Convention | Implemented or retained relationship |
| --- | --- |
| MOTION-01 / A | Effective reduction disables optional CSS keyframes, repetition and delay, sets transition property to none and transition duration/delay to zero, and sets CSS scrolling to auto. The rules include the root, application descendants and generated content. The scoped boundary preserves CodeMirror’s independently authored caret animation. |
| MOTION-02 / B | Retained immediate control paint, focus, selection, menu entry/return, dialogs, notices, navigation and responsive layout. Native checkboxes retain keyboard operation. Functional pending states end when the operation resolves. |
| MOTION-03 / C | Retained direct pointer movement, keyboard commits, cancellation, local choice reveal, native drag handling and measurement frames. Scripted optional reveal needs an explicit instant API choice under reduction. |
| MOTION-04 / D | Approved future panel specification, with the six body relationships and acceptance requirements below. |
| MOTION-05 / E | An accepted operation has zero decorative commit delay. Async completion, rejection, retry, clocks and scheduled work keep their existing owners. |
| Scope / F | The production implementation changes one stylesheet. The developer lab contains the measurement controls. Existing consumers require no shared JavaScript motion service or duration vocabulary. |

[Convention registry](../../ui-conventions.md#approved-motion-conventions) · [Manual adjustment guide](../../ui.md#adjust-motion) · [Architecture](../../design-system.md#motion-ownership)

## Effective preference and live settlement

Each row ran on the production release in Classic Light and Classic Dark. The isolated control requested a 200 ms transition with 70 ms delay, a 180 ms keyframe with 90 ms delay and three iterations, and smooth scrolling.

| Stored | OS media | CSS transition / delay | CSS animation / delay / iterations | CSS scroll |
| --- | --- | --- | --- | --- |
| System | Ordinary | 200 / 70 ms | 180 / 90 ms / 3 | smooth |
| System | Reduced | 0 / 0 ms | none / 0 ms / default 1, no effect | auto |
| Reduced | Ordinary | 0 / 0 ms | none / 0 ms / default 1, no effect | auto |
| Reduced | Reduced | 0 / 0 ms | none / 0 ms / default 1, no effect | auto |

The real Settings dialog changed and persisted the stored preference. A renderer reload and two new Electron processes recovered Reduced. Chromium emulated the live OS media signal. In each scheme, activating reduction at timeline positions 25 and 160 ms settled a delayed opacity transition from 0.5 and 0.725 to 1. At 145 and 335 ms of the repeating keyframe the observed translations were 8.33 and 7.67 px. Both settled to the base transform of none. All eight interruption cases had zero remaining effects. The test seeks the CSS timeline for deterministic sampling. The disposable owner retires its one-shot trigger on settlement; returning to ordinary preserved the settled state and permitted subsequent probes.

The unguarded 240 ms Web Animation kept its 35 ms delay under reduction. A separate live Settings save also left an unguarded active Web Animation running. Explicit JavaScript smooth scroll reached the 200 px target with intermediate positions even when CSS scrolling computed to auto. The lab’s guarded probe skips creation under reduction, cancels and removes its own active sample when reduction becomes effective, and stays settled when ordinary returns. A future JS owner must check effective preference at entry, observe changes while active, finalize its latest accepted state and dispose listeners and effects. The production renderer never enumerates animations to cancel them.

The reversible stylesheet trial checked root, root pseudo, application control and control pseudo. A disposable editor-scope witness retained its independent 200/70 ms transition. The rail button’s box, SVG geometry, ink, font, expanded state, focus and outer scroll matched before, during and after the edit. The negative control uses an editor boundary fixture. Native and vendor animation internals remain platform-owned. [Light release data](standalone-light.json) · [Dark release data](standalone-dark.json)

## Interactions, commits and deadlines

- Both themed release fixtures exercised actual menu entry and Escape, nested menu return, checked Files sort, Settings, navigation, document open, rail reversal, notice dismissal and calendar reveal. They also toggled a native task checkbox by keyboard, committed a mode with Space and observed local scroll in a constrained choice group. Light used 1440 × 900, Comfortable and Standard. Dark used 752 × 800, Compact and Extra large.
- Four pointer steps moved the rail directly. Escape restored its width and produced **zero** layout commands. The accepted 32 px drag moved Light from 564 to 532 px and Dark from 408 to 376 px. Pointer release and keyboard restoration each issued exactly one remember command. Two accepted folder reorders produced exactly two explorer commands and restored the original order in each scheme. The release traces and command counts are in the themed data above.
- The deterministic Preset fixture ran normally and under both OS signals with System stored. The first held command kept the form pending. Canceling a fixture-owned visual effect left the attempt count at one. Failure left the draft intact and the retry made exactly one saved Preset after two total attempts. The original duplicate-input and restart checks passed. [Ordinary run](verification/preset-ordinary-runs.txt) · [Reduced run](verification/preset-reduced-runs.txt) · [Original regression](verification/preset-standard.txt)
- Fixed-clock domain comparisons used both stored preferences. A scheduled Oath activated at its start and fulfilled exactly once at 08:04 UTC. The daily Plan archived once at its recorded endpoint and the next start created a new day. Standalone exposes daily expiry and explicit Plan start. It has no future-dated Plan activation command, so that distinct scenario remains unverified. [Deadline comparison](verification/deadlines.json)

## Laboratory and future structural acceptance

The lab displays stored, OS and effective policy, current focus, selected mode and settled state. Use its links to the existing selection and menu specimens to exercise local reveal, keyboard entry and replacement return. Both schemes passed guarded activation, interruption and return checks. [Classic Light specimen](motion-light.png) · [Classic Dark specimen](motion-dark.png) · [Lab results](verification/lab-specimen.json)

For future expanded panels, use a panel-local **220 ms** translated/clipped spatial transition with zero initial delay and **cubic-bezier(.2,.75,.25,1)**. Derive both linear halves from total/2. Outgoing headers occupy the first half, incoming headers the second. Reverse the applicable sequence on collapse. Plan and Tasks replace their bodies in those halves; Tasks keeps its continuous expanded list. Files keeps the explorer continuous, honors the preview choice and reveals the prepared preview with a local **110 ms ease-out** entrance. A reverse preview fade is optional. Progress keeps its selected History category and scroll. Projects keeps cards visible. Calendar retains existing events and loads additional days after settlement when necessary.

Validate these initial values against the actual structural compositions. Include sparse and overflowing panels, dense Project rows, Calendar requiring more days, selected Progress categories and Files with preview enabled and explicitly closed. Sample both halves, early and late reversal from current bounds, live reduction, resize, navigation and remount. Check final geometry, focus and scroll, stable chrome and anchors, text/icon proportions, intermediate overflow and scrollbars, and complete cleanup of inaccessible/inert outgoing copies. Effective reduction must reach the same final state immediately. The prototype’s neighbor fade, pulses, hover transforms and reorder delay remain reference observations. [November 22 decision and temporal reference](../panels.md)

## Provenance and verification

The clean ordinary branch began at investigation commit `15ec2247672cebe1053aff7b26fdefede47e8d5a`. Its diff from shared main `36393a95a71f28d74fa26aa547e0938a5785e4b5` contained investigation files only. The original renderer was `966a98bc4990b77aa4d1f9d800493f2983b938ad`. Final implementation commit **`9e0a69f12cedba20b8b0e60f02a47116df542838`** has renderer tree **`bc7749b5e3fd064b06819eb8e4a4942970702e8d`**. The review commit is its immediate documentation/evidence child on `investigation/phase-4j-motion`.

The production build passed. Electron 45.4.1 served the approved Phase 4I HTML and JS byte-for-byte, with new CSS SHA-256 `f65fc6a351c119d47969747ee1c626429b40119e9ea0401a6f857c254c0922e5`. Three fresh/choose/reopen sessions through the everyday Windows launcher matched the ordinary source, executable, disposable profiles and all 326 independently built files. JSON parsing, sample onboarding, dialog and equal footer checks passed. The domain/foundation suite passed all 34 tests. [Launcher identity](verification/launcher.json) · [Domain tests](verification/domain-runs.txt)

**First-run evidence.** The initial duration-and-delay-only rule left a paused in-flight transition at opacity 0.5. Disabling transition-property settled it. A later scope probe found root generated content escaped the implicit pseudo selectors. Explicit root pseudo selectors corrected it. The initial storage recovery test timed out using a short Windows temp path and passed with the canonical path. A console encoding error affected the regression wrapper after it had recorded passing exit codes. A concurrent launcher/regression attempt produced a missing build digest and two Preset menu timeouts. Sequential checks after an independent build passed the original assertions. [Initial domain run](verification/domain.txt) · [Launcher attempts](verification/launcher-runs.txt)

For focused reproduction from Itacan, build first, then run `python docs/phase-4j/implementation-review/collect.py`, `node docs/phase-4j/implementation-review/deadlines.mjs`, and the adjacent `regressions.py` with one of `domain`, `lab`, `preset-ordinary`, `preset-reduced` or `launcher`. Run the launcher after a completed build with exclusive access to its output. The original investigation remains available in the parent directory.

Physical Windows preference switching, native tooltip timing and assistive-technology speech were outside these checks. Navigation-position, scoped-search, navigation-close and intermittent Project-card reordering retain their historical non-blocking status.
