# Itacan verification

## Project Roadmap · 16 December 2026

[Runbook and outcomes](roadmap/README.md) · [Renderer gallery and disclosure replay](roadmap/Review.html) · [Panel measurements](roadmap/evidence/measurements.json)

Build the development renderer once before running the standalone suites. `test/project-roadmap.test.mjs` reproduces Quay and the permission and persistence cases. `test/roadmap-access.desktop.mjs` inspects actual IPC and revocation. `test/roadmap.desktop.mjs` covers the dashboard, recovery and restart. `test/roadmap-timeline.desktop.mjs` exercises precise navigation, gestures and cancellation. The Project paths in `test/progress.desktop.mjs` and `test/scrollbar-panels.desktop.mjs` now reach the calendar through Roadmap. Historical three-panel Progress images remain evidence of their dated revisions.

## Monthly Progress and manual reports · 15 December 2026

The [focused Electron check](../test/progress.desktop.mjs) supersedes the earlier rolling-grid and activity-required checks. Run with `--layout` for the [centered monthly group](monthly-progress/grouped/README.md). It checks four, five and six weeks at two panel widths, the last-row gap, weekday alignment, dashboard stability, both workspace types and restoration of the styling controls. The [reporting checks](monthly-progress/README.md#reporting-checks) cover both orientations, manual saves, existing reports, scope, Oaths, historical edits and revision retry. [Summary tests](../test/progress-view.test.mjs) · [Writer tests](../test/work.test.mjs)

## Scrollbars · 15 December 2026

[SCROLL-01 implementation and evidence](scrollbars/README.md) records the approved scope, real Home comparisons against the [investigation baseline](scrollbars/investigation/Evidence.md), thresholds, scaled rendering, native input, shared windows and retained exceptions. The [Windows proof](scrollbars/platform.md) separates actual development and temporary packaged startup from simulated live changes and physical-device qualification. Run the focused commands in the implementation guide after rebuilding.

## Standalone publication checks for 15 December 2026

The clean candidate `12cf7ff` descends from `c19a50c`. The publication request supersedes earlier instructions to hold the local work for review. Dated reviews retain their original scope and approval status. The [Planner focus issue](compact-plan-implementation/README.md#known-issue) remains open for technical evaluation.

The Desk selector and checkbox commits were replayed with a no-reply address. Two checkbox host records omit machine-specific paths and process IDs. Older investigation references correspond to the following revisions in this history.

| Work | Original | Publication |
|---|---|---|
| Desk selector and verification | `9f2a1a0`, `547a55e` | `d0f50b5`, `816274d` |
| Checkbox decisions and shared control | `c7720ba`, `2d664ad` | `35703e0`, `0425240` |
| Task checks, passive markers and verification | `8f13295`, `7322e14`, `8ddb710` | `9ec377b`, `b8c0eaa`, `688239e` |

Workspaces (`d9783df`) supplies the Home baseline for adaptive task associations (`7e58bcd`). The [comparison helper](task-association-routes/implementation/baseline.mjs) reproduced the investigation JavaScript and CSS hashes after compact Plan integration (`1c71308`). Shared guidance follows in `12cf7ff`.

With unrelated local files set aside and a clean Git status, the production build matched all three [recorded bundle hashes](compact-plan-implementation/evidence/regressions.json). All 171 Node tests passed. The 27 desktop runs listed in that record, the 18-group compact Plan suite and the preset save, navigation and manuscript suites passed. The [offline checkbox verifier](checkboxes/verification/verify.mjs) checked 12 reports, 11 views at two widths with both themes and 84 local links.

## Feature verification

**Compact Home Plan · 15 December 2026.** [Production review](compact-plan-implementation/README.md) · [Actual-size gallery](compact-plan-implementation/Review.html) · [CP-01 B and CP-02 A](compact-plan-implementation/decisions.md). Run `node scripts/build.mjs`, `node --test test/*.test.mjs` and `node test/compact-plan.desktop.mjs` from Itacan. Append `--evidence` to the last command to regenerate the captures and measurements in the implementation folder. Check both day outcomes with and without tomorrow, stale triggers, protected access, handoff, keyboard return, body overflow and header transitions. The [earlier investigation](compact-plan-investigation/Review.md) remains dated evidence.

**Adaptive task associations · 15 December 2026.** [Production comparisons](task-association-routes/implementation/Review.html) · [Decision coverage, timings and limitations](task-association-routes/implementation/README.md) · [Regression results](task-association-routes/implementation/evidence/regressions.json). From `Itacan` build with `node scripts/build.mjs`. Run `node docs/task-association-routes/implementation/regression.mjs` for the domain suite, desktop regressions and two-theme captures. Run `node test/task-association-performance.mjs docs/task-association-routes/implementation/evidence/performance.json` separately, then the [assembly and verification steps](task-association-routes/implementation/README.md#reproduction). Preserve the earlier investigation and its fixed source manifest.

**Global checkboxes · local candidate.** [Implementation gallery](checkboxes/verification/Review.html) · [Batch evidence, reproduction and limits](checkboxes/verification/README.md) · [Approved scope](checkboxes/approval.md). Run `node docs/checkboxes/verification/verify.mjs` to validate the retained results. Native Windows high contrast and focused activation with Narrator passed. Spoken wording and final owner acceptance remain open.

**[Unequal-row visual trial](workspaces-refinement/row-trial/README.md).** Run the focused Workspaces test after rebuilding. It changes each row independently and checks the card and expansion calculations. The earlier review below records equal rows.

**Workspaces refinement · local candidate.** [Batch checks](workspaces-refinement/implementation-plan.md) · [Evidence and qualifications](workspaces-refinement/implementation/README.md). Run `npm test` and `npm run test:desktop`, then `node test/workspaces.desktop.mjs`, `node test/calendar.desktop.mjs`, `node test/design-appearance.desktop.mjs` and `node test/design-lab.desktop.mjs`. The focused test uses a disposable library for geometry, modifier latching, cancellation, one persistence revision and partial wheel transfer. On Windows use the canonical long temp path for TMP and TEMP if interrupted-writer fixtures time out matching paths. Recheck the [manual dimensions](ui.md#adjust-the-phase-51-dashboard), both themes, all three dashboards and independent desk before acceptance.

**[Document Desk closure](document-desk-refinement/closure/README.md) · publication pending.** [Final series and fingerprints](document-desk-refinement/closure/verification.json) · [Initial preference](document-desk-refinement/closure/promotion.json) · [Working session](document-desk-refinement/closure/session.json) · [Final gallery](document-desk-refinement/closure/Gallery.html). After rebuilding run `node test/desk-default.desktop.mjs`, `node test/desk-session.desktop.mjs` and `node docs/document-desk-refinement/closure/verify.cjs`. The promotion fixture launches the ordinary development command on Windows. Run it separately from tests that require an uninterrupted build directory.

**Document Desk · [DD-4 approved](document-desk-refinement/dd-4/approval.md).** First production `2821531`, corrected production `8297acc`. [Windows checks and hashes](document-desk-refinement/dd-4/verification.json) · [Earlier attempts](document-desk-refinement/dd-4/trials.json) · [60 original PNGs](document-desk-refinement/dd-4/Gallery.html). After rebuilding, run `node test/desk-live.desktop.mjs`, `node test/live-editing.desktop.mjs` and `node test/live-access.desktop.mjs` with separate optional `--evidence` folders. Replay the portable gallery with `node docs/document-desk-refinement/dd-4/verify.cjs`. Compare active and inactive constructs, undo and restart hashes, revocation after delayed image replies and the constrained two-theme matrix. Keep the historical intermittent failures open. Read was the initial default on the DD-4 review build.

**Document Desk · [DD-3 approved](document-desk-refinement/dd-3/approval.md).** Production `de11875` includes `62380b7`. [Windows checks and earlier attempts](document-desk-refinement/dd-3/verification.json) · [Before and after](document-desk-refinement/dd-3/commands.json) · [Disk and authorization](document-desk-refinement/dd-3/saving.json) · [Recovery](document-desk-refinement/dd-3/failures.json) · [Launcher](document-desk-refinement/dd-3/launcher.json) · [41 original PNGs](document-desk-refinement/dd-3/Gallery.html) · [Offline verifier](document-desk-refinement/dd-3/verify.cjs). The repeated Files activation now preserves the selected mode. [Replay and limits](document-desk-refinement/dd-3/README.md#verification-and-replay) include the failed intermediate edge split, the workspace folder-drag timeout and earlier native drag qualifications.

**Document Desk · [DD-2B approved](document-desk-refinement/dd-2b/approval.md).** Production `d7399bb` passed the [Windows regression series](document-desk-refinement/dd-2b/verification.json) and [ordinary launcher](document-desk-refinement/dd-2b/launcher.json). [48 unedited PNGs](document-desk-refinement/dd-2b/Gallery.html) cover the recommended presentation, approved and historical references and five temporary alternatives. [Replay and limits](document-desk-refinement/dd-2b/README.md#verification-and-replay) · [Native input and four split edges](document-desk-refinement/dd-2b/drag.json) · [Offline verifier](document-desk-refinement/dd-2b/verify.cjs). The original drag-start failures remain unresolved.

**Document Desk · [DD-2A approved](document-desk-refinement/dd-2a/approval.md).** Production `7db3575` passed the [recorded suites](document-desk-refinement/dd-2a/verification.json) and [ordinary Windows launch](document-desk-refinement/dd-2a/launcher.json). [Replay](document-desk-refinement/dd-2a/README.md#verification-and-replay) distinguishes the 149 existing tests from renderer observations, controlled delays and original-input trials. [Offline comparisons](document-desk-refinement/dd-2a/Gallery.html) cover controls, selection and media. Both historical drag failures remain open.

**Document Desk · [DD-1 approved](document-desk-refinement/dd-1/approval.md).** [Offline gallery](document-desk-refinement/dd-1/Gallery.html) · [Geometry and routes](document-desk-refinement/dd-1/observations.json) · [Build, digests and commands](document-desk-refinement/dd-1/verification.json) · [Launcher](document-desk-refinement/dd-1/launcher.json). Production `77f2ee4` passed 149 domain and foundation tests, 120 appearance combinations, focused sidebar and Oath runs, the saving and managed-move suites and desktop regressions. [Replay and limits](document-desk-refinement/dd-1/README.md#verification-and-replay) include the offline verifier, historical qualifications and the short-height trade-off.

**Document Desk · [DD-0B approved](document-desk-refinement/dd-0b/approval.md).** [File-operation integrity](document-desk-refinement/dd-0b/README.md) · [Production identity and commands](document-desk-refinement/dd-0b/verification.json) · [Interrupted moves](document-desk-refinement/dd-0b/recovery/README.md) · [Device drafts](document-desk-refinement/dd-0b/drafts/README.md) · [Compiled operations](document-desk-refinement/dd-0b/renderer/README.md) · [Authorization](document-desk-refinement/dd-0b/scope/README.md). The corrected build passed 11 Windows trials, 144 domain and foundation tests and 120 appearance combinations. Earlier qualifications remain in force.

**Document Desk · [DD-0A approved](document-desk-refinement/dd-0a/approval.md).** [Scope and approved decisions](document-desk-refinement/README.md) · [Saving correctness and replay instructions](document-desk-refinement/dd-0a/README.md) · [Production identity and verification results](document-desk-refinement/dd-0a/verification.json).

**Native Calendar · CAL-1 through CAL-4 closed.** [Closure results and production identity](calendar-refinement/closure/README.md) cover the ordinary Windows launcher, production build, 105 domain tests, 120 appearance combinations, Calendar bridge, event editor, Agenda and month navigator. [All 30 decisions](calendar-refinement/decisions.md) are approved. Older Calendar checks below describe their original builds. The [standing qualifications](calendar-refinement/closure/README.md#qualifications-and-publication) remain open.

**Tasks · T0–T3 closed.** [Final production identity and focused verification](tasks-refinement/closure/README.md) cover the ordinary Windows launcher, production build, 87 domain and foundation tests, 120 laboratory combinations and five renderer checks. The [approved register](tasks-refinement/decisions.md) governs all 49 original decisions and 45.1. The individual records below describe their own revisions.

**Tasks T3 · Approved at `bc764d4`.** [Task editor, native field and persistence results](tasks-refinement/t3/README.md) cover `41ecf24`, 87 domain tests, 120 laboratory appearance combinations and 19 final Electron runs. [Capture index](tasks-refinement/t3/gallery.md) separates 147 final-build captures including trials from two T2 references. Product retained the local 32 px property minimum. Native popup activation and keyboard selection were exercised. Narrator, physical touch, other locales and the earlier regression qualifications remain open.

**Tasks T2 · Approved.** [Collection, Plan and passive selection evidence](tasks-refinement/t2/README.md) covers the production build at `0d3947f`, 87 domain tests, 13 disposable Electron runs and 81 captures. All four 6/4 spacing comparisons matched the approved T1 trials byte for byte. Product approved `d0176cd`, including the 880 px maximum. Product approved [T1](tasks-refinement/t1/README.md) at `faf8cf3` and [T0](tasks-refinement/t0/README.md) at `54d05af`. Earlier qualifications remain in force.

**Tasks T0 · 49D.** [Audit, verification and eight renderer captures](tasks-refinement/t0/README.md) cover the four retained editor commands, Calendar projections, independent occurrences, evidence and commitments. Original recurrence tests, editor measurements and successor observations below refer to their historical builds. Earlier regression qualifications remain open.

**Post-Phase 7 consolidation.** The combined production revision is `833cdffee9f88e98544a0a47d2961482abb42afa`. It includes the official offline catalogue, manual calibration, annual Progress and the three approved Files batches. The closure records the new integration checks, matching F3 receipts and retained historical qualifications. [Combined verification](post-phase-7/README.md)

**Phase 7 is formally closed.** The accepted production revision is `941fa10701a6496a365b839e9ee59d34d4c03d26`. The documentation-only closure reuses the recorded batch checks and preserves the incomplete navigation result. [Closure and qualifications](phase-7/closure.md)

**Phase 6 is formally closed.** Product accepted the final presentation revision `e2843fea5e85050982c206a4c0ec7e9b652834ee`. The closure record indexes the batch-specific production checks, screenshots and normal-launcher comparisons and distinguishes the controlled Agenda proof from everyday functionality. [Phase 6 evidence, source correspondence and qualifications](phase-6/README.md)

## Phase 7.6 Settings, History and Statistics

The offline production review exercised all ordinary preference families, scoped defaults, transactional management, a failed write and retry, process restart, a fresh device profile, archived and moved History sources and all five Statistics ranges. Both active and fulfilled-but-continuing Oaths blocked Statistics, including an inventory read crossing the signing boundary. Thirty-four screenshots and the reversible trial cover both Classic themes. The historical navigation-close timeout recurred after the local configuration operations. [Settings gallery, measurements and qualifications](phase-7/implementation-7-6/README.md)

## Phase 7.5 Progress reports

Product approved the final presentation and reference dimensions. The report-specific date role and independent zero/unset/reflection behavior passed the focused two-theme review at `c342d84`. [Final verification](phase-7/implementation-7-5/README.md#final-product-approval)

The production editor, viewer, conditional offers, historical snapshots, archived occurrences, count and intensity updates, and active and continuing Oath scopes passed the focused offline renderer review. The evidence includes sixteen matched screenshots and a reversible geometry trial. The production build, all 81 domain and foundation tests and the existing offline desktop workflow passed. [Report review and qualifications](phase-7/implementation-7-5/README.md)

## Phase 7.4 Quick Add and Inbox

The production Electron review covers both Classic themes, full-row timestamp containment, ID-based search and selection, staged versus stored attachment operations, partial filing and retry, dirty-buffer append, and both continuing Oath states. The narrow comparison uses the same production list, processing controls and local edit for both arrangements. [Review and measurements](phase-7/implementation-7-4/README.md)

Product approved the final presentation, constrained navigation and reference dimensions at `1f1214b`. Extra large action-tile label wrapping at constrained widths carries forward to TYPO-08. [Final measurements and qualifications](phase-7/implementation-7-4/refinement/README.md)

## Phase 7.3 Destinations and task editing

Product approved the final presentation, the 680 × 680 px destination reference and the 560 px task editor. The original task, destination, recovery and permission results and their accessibility qualifications continue to apply. The earlier compact Plan horizontal scrollbar was rechecked with the [compact implementation](compact-plan-implementation/README.md). [Final Phase 7.3 approval and evidence](phase-7/implementation-7-3/refinement/README.md)

## Phase 7.2 Desk and editor

The built Electron desk was exercised with attached Research documents, shared editing and undo, independent scrolling, both media viewers and both active Oath states. The rail comparison used the actual prototype controller on the mounted desk and restored the production controls. The record includes saved layouts, Classic Light and Dark captures at ordinary and constrained widths, focused regressions and retained qualifications. [Desk review and renderer evidence](phase-7/implementation-7-2/README.md)

## Phase 7.1 Project, Resource and Files

The final refinement record includes the built-renderer heading measurements, Resource identity across production consumers, an actual process interruption during migration and collision/retry checks. It also distinguishes current navigable paths from captured evidence. [Migration report and six screenshots](phase-7/implementation-7-1/refinements/README.md)

The Phase 7.1 record covers the ordinary production renderer, disposable Project and Resource libraries, workspace authorization, preview reads, dashboard dimensions and transition behavior. [Review, gallery and qualifications](phase-7/implementation-7-1/README.md)

## Phase 6.3c Home Plan and visual refinement

The final presentation check exercises compact task completion and Oath state, ordinary Tasks, Planner and Make, keyboard browsing of dated occurrences, editable and read-only times, guarded deletion and constrained independent scrolling. Both Classic themes use the approved reference tracks. [Focused review and screenshots](phase-6/implementation-6-3c/final-presentation/README.md)

Classic Light and Classic Dark captures cover the compact Home, expanded date browser, Planner, cross-mode picker, Make, Review, early exit, fulfilled handoff and narrow layouts. Matched renderer trials measure the provisional tracks, card anatomy, column proportions and 220 / 110 ms transition. The release-renderer lifecycle replay checks permissions, recovery, failed-save retry and both due choices. The ordinary Windows launcher opens the bundled sample and exercises the four functional destinations. The controlled external-event run exercises all five. [Implementation review and captures](phase-6/implementation-6-3c/README.md) · [Measurements](phase-6/implementation-6-3c/results.json) · [Launcher and asset hashes](phase-6/implementation-6-3c/launcher.json)

## Phase 6.3b dated Plans, Planner and Regular Oath

The [implementation and verification record](phase-6/implementation-6-3b/README.md) includes eight production renderer captures, deterministic timing and persistence checks, forced-process recovery, normal early quit with a failed save and retry, scoped file access and launcher asset correspondence. The [measured transitions](phase-6/implementation-6-3b/results.json) distinguish the original pledge from the effective Plan after a handoff. The [Windows launcher receipt](phase-6/implementation-6-3b/launcher.json) lists the three served asset hashes for independent comparison.

## Phase 6.2 · Calendar and Progress · 5 December 2026

The same built renderer opened the everyday task Calendar and the controlled external-event Agenda. The latter preserved a browsed date through synchronization, leap-day midnight and expansion. Genuine saved reports exercised the rolling count, zero-intensity access, two workspace scopes, historical backfill and annual navigation. Both Classic themes, working Settings destinations, live motion reduction, interrupted panel switches, provisional tracks and independent adjustment trials are recorded in the [Phase 6.2 review](phase-6/implementation-6-2/README.md). [Renderer measurements](phase-6/implementation-6-2/results.json) · [Everyday launcher](phase-6/implementation-6-2/launcher.json)

## Phase 6.1b · Project categories, portable preferences and card refinement · 5 December 2026

The release replay measured identical artwork squares on all four Resource cards, equal three-way insets, minimum-size scrolling, the Project coverage comparison, independent Task rules, and retained Project drag and expansion behavior. The category and Settings checks covered first creation, guard behavior, artwork and folder edits, retries, restart and switching libraries. Interrupted writers recovered the intended Project and category artwork on reopen. The production build and 42 domain and foundation tests passed. The everyday launcher served the verified renderer. [Review and screenshots](phase-6/implementation-6-1b/README.md) · [Release measurements](phase-6/implementation-6-1b/results.json) · [Launcher receipt](phase-6/implementation-6-1b/launcher.json)

## Phase 6.1 Workspaces and Tasks reconstruction · 5 December 2026

The production replay used 25 Projects, four fixed Resources, a separate physical Research folder and 26 Tasks. It verified the card designs in Classic Light and Classic Dark, shared track calibration on all three dashboards, fixed Resource insets, moving grid-to-strip frames, off-center drag and reversal, cancellation, rollback and retry after a failed write, persisted order, Task grouping, steps and Plan/Oath overlap. The matched Tasks captures show both separator treatments. The ordinary Windows launcher served the same three entry assets as the verified production build. [Review and screenshots](phase-6/implementation-6-1/README.md) · [Measured results](phase-6/implementation-6-1/results.json) · [Launcher identity](phase-6/implementation-6-1/launcher.json)

The build, 34 domain and foundation tests, 120 laboratory appearance combinations, Preset and commitments checks passed. The wider desktop workflow reached the previously recorded scoped-search timeout after its reorder checks. The review identifies the remaining preference, category and visual decisions. [Scope and limitations](phase-6/implementation-6-1/README.md#verification-and-provenance)

## Phase 5.4 dashboard expansion · 5 December 2026

Product accepted the implementation and retained its verification qualifications at formal Phase 5 closure. [Source correspondence and outstanding transition proofs](phase-5/implementation-5-4/README.md#phase-5-closure)

The Home release replay covers continuous Workspaces and the replacing Tasks body. It verifies the 220 ms travel, both 110 ms header halves, Task body fades, stable shell, early and late reversal, in-flight switches and repeated requests, resize, native cancellation, navigation, focus and scroll restoration, retained disclosures and live Reduced. The corrected Resource row remained visible at all sampled positions in both directions. The review includes ordinary, enlarged and interrupted renderer captures. [Phase 5.4 review](phase-5/implementation-5-4/README.md) · [Measured frames](phase-5/implementation-5-4/results.json)

The ordinary Windows launcher served the same entry assets as the verified production build and completed the Workspaces → Tasks → compact keyboard sequence. All 34 domain and foundation tests, 120 laboratory appearance combinations, deterministic Preset saving and the commitments replay passed. [Launcher identity](phase-5/implementation-5-4/launcher.json)

The matched Phase 5.2 and 5.3 Inbox releases each clipped the timestamp by 8 px. The D7 reconstruction gives both lines intrinsic height and verifies the timestamp text range in both densities at all three text sizes. [Bounded baseline comparison](phase-5/implementation-5-4/inbox.md) · [D7 measurements](phase-7/implementation-7-4/results.json)

## Phase 5.3 working-window chrome · 5 December 2026

The production renderer exercised intrinsic Name, allocated Inbox and footerless Statistics in Classic Light, both densities and Standard and Extra large text. At the native Windows minimum (680 × 480), Inbox fit the 664 × 415 client area with its footer visible. Additional renderer stress cases reached 390 × 480. Six independent separator trials restored their original geometry. A live filename collision verified preserved inputs, stationary actions and retry. The nested Inbox focus correction covers the direct detail action, row context menu, destructive cancellation and surviving selection after filing. The ordinary Windows launcher opened all three representative windows and matched the release renderer's served HTML, CSS and JavaScript. All 34 domain and foundation tests, all 120 laboratory appearance combinations, deterministic Preset saving and the existing commitment regression passed. [Eight screenshots and measurements](phase-5/implementation-5-3/README.md) · [Renderer results](phase-5/implementation-5-3/results.json) · [Launcher identity](phase-5/implementation-5-3/launcher.json)

The existing navigation-position, scoped-search, navigation-close and intermittent Project-card reordering qualifications remain open. Native tooltip timing and Narrator spoken wording retain their documented limits. [Previous verification and scope](phase-5/implementation-5-2/README.md#verification-and-limits)

## Phase 5.2 panel construction · 4 December 2026

The [production review](phase-5/implementation-5-2/README.md) includes seven actual screenshots, matched Phase 5.1 geometry, true-center and fallback measurements, independent rule adjustments against a live Task window, and real creation, retry and sort checks. It records the constrained Files focus correction and passing keyboard checks at 820 and 960 px. The ordinary Windows launcher served the same renderer bytes. All 34 domain and foundation tests and all 120 laboratory appearance combinations passed. The broad desktop run again reached the recorded scoped-search timeout. [Renderer evidence](phase-5/implementation-5-2/results.json) · [Launcher identity](phase-5/implementation-5-2/launcher.json)

## Phase 5.1 dashboard shell · 4 December 2026

The [implementation review](phase-5/implementation-5-1/README.md) records the ordinary production build, baseline comparison, visible and hidden Resource trials, independent desk geometry, screenshots, workflow results and limitations. Product approved the shell and bottom-bar appearance. Track dimensions await evaluation with reconstructed panel contents. The [measured cases](phase-5/implementation-5-1/results.json) cover the three dashboard layouts, both densities and enlarged text.

## Phase 4J motion policy

The production preference matrix, live effect settlement, direct manipulation, Preset persistence, fixed-clock outcomes and ordinary Windows launcher evidence are in the [implementation review](phase-4j/implementation-review/README.md). CodeMirror owns its caret effects. The OS signal was emulated live in Chromium. Product gave final approval on 3 December 2026. Phase 5.4 supplied the first two D4 acceptance cases. Phase 6.2 added controlled Calendar and Progress. Phase 6.3c exercises Plan. Phase 7.1 supplies the workspace Files consumer. [Plan transition evidence](phase-6/implementation-6-3c/README.md#motion-and-launcher)

## Phase 4I menus and tooltips · 3 December 2026

The [implementation review](phase-4i/implementation-review/README.md) records the approved conventions, 16 numbered evidence views, both Classic schemes, the 120-case production preference matrix, 48 reversible records, trusted pointer and keyboard checks, and release-to-launcher identity. Product reviewed all fourteen requested screenshots and gave final visual approval. The broad desktop run retained the historical scoped-search timeout. Windows UI Automation verified selection and focus. Narrator keyboard operation, speech and native tooltip timing remain unverified.

## Phase 4F buttons · 3 December 2026

The [implementation review](phase-4f/implementation-review/README.md) records production rendering, the launcher and installed bundle, component and native accessibility checks, reversible trials and the desktop-suite exceptions. Product visually approved the implementation and closed Phase 4F. The historical scoped-search and navigation-close failures remain open and non-blocking.

## 0.4.0-internal.1 on Windows x64 · 27 November 2026

The internal build runs from the standalone Electron checkout. The Windows checks use disposable libraries and profiles, with network access disabled in the desktop workflows and test-supplied native picker results.

| Workflow | Observed result |
| --- | --- |
| One portable workday | Created a Project task from capture, attached it to a Literature note, used Should and Must, finished a daily Plan, fulfilled a task-based Regular Oath, broke a timed Oath and recorded a rated reflection. Renaming the note through Itacan repaired its live routes. After moving the closed library to another parent, a new session recovered the task UUID and owner, Plan snapshots, Oath history, report evidence, mixed preset, preferences and original Markdown, PDF and image bytes. |
| Writing and finding work | Two Live Preview panes shared edits and undo while keeping independent scroll positions. Native checks covered PDF text selection, image and PDF view restoration, dirty search matches, opening a result at its line, a missing-file relink and recovery of an unsaved manual-mode draft after relaunch. |
| File integrity | Terminated a separate writer process after a managed rename reached the filesystem and before the metadata commit. Reopening recovered the original task reference at its new path. Filing tests covered interrupted writes, collisions and externally changed bytes. With damaged metadata the desktop could still browse and read Markdown while preserving the damaged file. A version 1 upgrade retained the original marker and work file in its backup. |
| Navigation and preferences | Opened a bundled Field Library copy from first use, verified keyboard focus returned to the Library guide, and exercised one-column and three-column Home layouts. A moved library restored its attached Resource context, preset, Last File, Home cover and library shortcut in a fresh profile. Returning to the original profile restored its device binding, audio volume and window bounds. A local WAV played after closing the player dialog. |

All 31 filesystem and domain tests and all five offline Electron workflows passed. Run `npm test` and `npm run test:desktop` from `Itacan/` to repeat them.

In the integrated run, a 1,000-note Project showed the unique body match in 858 ms and a filename match in 213 ms, including input and debounce. Repeating the queries took 323 ms and 206 ms respectively. The 897,196-byte manuscript with 3,000 sections and 75 display equations opened through Live Preview in 418 ms. One edit appeared in both mounted panes in 19 ms. Undo from the second pane reverted both views, and scrolling it to the end left the first pane at the top. These are observations from one Windows machine with uncontrolled filesystem caching.

Physical input-method composition, screen-reader use, sleep/wake and multi-display behavior still require device testing. A designer's review and sustained daily use are pending. The Windows Strict Oath reference passed 51 simulated checks. Standalone Strict remains unavailable pending independent physical recovery verification. macOS, Linux and signed installer upgrades have separate release gates. [Strict Oath verification](strict-oath-verification.md)

## Restored 0.3.2 development checkout · 27 November 2026

The restored source passed all 12 filesystem and domain tests and the native desktop workflow. All 98 runtime files matched the previously verified 0.3.2 application after accounting for text line endings and JSON formatting. The renderer bundles matched byte for byte. The entries below record historical release checks. Current development uses the source launchers.

## 0.3.2 on Windows x64

Verification used the installed Obsidian with an isolated synthetic Hub vault, plus standalone Electron with disposable libraries and profiles. In the running Hub, dragging reversed the order of two Project cards and two document tabs. Dropping a note tab at a pane edge produced two document groups. Dropping the Reviews tree row on Papers changed the actual vault path to Papers/Reviews. Hub also contains a separate ordering handler for root descriptors. Standalone exposes that distinction with a reorder handle beside each top-level folder and a folder-name drag for physical moves. Hub's project menu, task editor, Quick Add and Inbox supplied the other interaction references.

| Interaction | Standalone result |
| --- | --- |
| Window and focus | Native maximized startup, restore, minimize and F11 toggle worked. The search input had a 1 px inset indicator and keyboard tabbing to a button showed a 2 px indicator. Focusing the input preserved its dimensions. Pressing Enter while a new search was pending left the previous match closed. |
| Documents | Verified tab insertion, transfer, rail-to-edge splits, bottom-to-left rearrangement and cancelling a tab drag. Moving an unsaved editor preserved its draft. Cancelling a divider drag returned its pane to 682 × 365.25 CSS px. A note scrolled to 350 px stayed at 350 px when moved into a new split. The suite also restores named layouts and checks shared-buffer edits and save/discard/cancel. |
| Ordering and files | Reordered Home Project cards and workspace tree folders. Dropping a folder name into another created the corresponding nested directory. Dragged two selected notes into a folder and checked their source and destination paths and contents. Verified a browser File drop and two Chromium drag inputs carrying a disk-backed Windows path. The latter produced Incoming.md and Incoming (2).md with identical bytes and preserved the original. Domain tests cover exclusive copies, numbered collisions and rollback. |
| Tasks, capture and plans | Reordered task steps and cancelled the edit. Quick Add retained a draft through Escape and shortcut reopening. Pointer and keyboard reordered named presets. The desktop suite also exercises compatible Inbox selection and filing, task properties, Plan ordering and history. |
| Calendar and Progress | Scrolling to the end appended seven days without changing the panel bounds. Today returned to the current date. After saving a report from the heatmap, focus returned to the original day. The desktop suite checks reports, Statistics, and results after restart. |

All 12 domain and filesystem tests passed. The native workflow passed from source and twice from a fresh extraction of the Windows ZIP. Both packaged runs completed with zero renderer exceptions and zero HTTP requests.

| Packaged workflow, milliseconds | First run | Second run |
| --- | ---: | ---: |
| Launch to Home's library chooser | 376 | 166 |
| Open workspace | 65 | 60 |
| Open and render the sample note | 86 | 69 |
| Switch tabs | 61 | 62 |
| Open Quick Add | 29 | 17 |
| Restore two panes | 60 | 50 |

Each figure measures a Playwright action through its visible result on this machine. Each launch used a new profile. The second run followed the first on the same installation. Windows x64 ZIP SHA-256 `a16be5f6a8b6f98387828d0db06661eecf6d180c6671fa350a81635f0a2f402a`.

File pickers in the repeatable suite receive disposable paths. External drop checks exercised the Chromium file-drop boundary. A physical mouse drag from Explorer was outside the test. Dragging out to Explorer, detaching panes into separate windows and macOS behavior were outside this Windows verification. The standalone agenda continues to use local task dates.

## 0.3.1 on Windows x64

All 11 domain and filesystem tests passed. The native desktop workflow passed from source and twice from the extracted ZIP with disposable offline profiles and libraries. The two packaged runs reached Home in 401 and 166 ms, opened the sample document in 87 and 86 ms, and switched tabs in 48 and 63 ms. Tests exercised the native F11 menu shortcut in both directions. See the [measured Hub comparisons and screenshots](comparisons/0.3.1/README.md).

Windows x64 archive SHA-256 `293d65e9ab54aca809137d664d49d68546d995cf8cc02ccb75ce469b8d8543ec`.

## 0.3.0 on Windows x64 · 25 November 2026

All 11 filesystem/domain tests passed. The native Electron workflow passed from source and twice from a fresh extraction of the Windows ZIP. Each packaged run used a new profile and disposable libraries, with native picker results supplied by the test. Both runs finished with zero renderer exceptions and zero HTTP requests.

| Workflow | Observed result |
| --- | --- |
| Daily Plan | Selected a task, a nested file by path search, and a project in one picker. Reordered by keyboard, edited the note, completed the task from Home, relinked a missing file, finished the plan, opened it from a daily report and reopened its history after restart. A separate timed Windows check advanced an open editor across its stored boundary and read the preserved note from both the historical view and JSON. |
| Progress | Rated a Project, wrote a reflection, opened it from the heatmap, edited it and verified it after restart. Added and edited a Resource report on an earlier day. Checked Reports, Activity and Tasks history, filtered Statistics and the report prompt after a reading visit. Domain tests distinguish an explicit zero from an unrated reflection, reject stale or duplicate writes, preserve saved evidence and handle reopening and recompleting work. |
| Document desk | Edited one note from two panes, saved from either view, resized the divider, split only the right pane vertically, moved a tab between panes and closed the nested pane. Restoring a named preset retained a shared unsaved draft and the resized width. A second preset restored the reading offset after scrolling away. Managed rename and restart kept documents addressable. |
| Reference | Compared the Hub Plan presentation, picker and lifecycle, dashboard composition, daily report, progress editor and Statistics calculations against the local implementation. Hub’s synthetic Plan domain test and workspace-explorer browser fixture passed. Its historical daily-report browser fixture stopped on an activity-count assertion. Its Statistics fixture encountered a missing test dependency and a modal helper error. Comparisons for those two used the current Hub source and separate standalone runtime checks. |
| Layout | At 1140 × 740, empty and 120-report Home states both placed Progress at (571, 582) with size 498 × 385 CSS pixels. The Plan/Tasks region stayed at (57, 336), 1011 × 222. History scrolled 3,698 pixels of content within 138 pixels. At 740 × 530 the Statistics footer stayed at y=450, within the window, and its cards scrolled within 278 pixels. |

### Representative interaction times

Elapsed milliseconds from the Windows test, including automated input and waiting for the visible result. Startup ends at the first Home control in a fresh profile. The document measurement ends at rendered math in the sample note.

| Interaction | 0.3.0 first packaged run | 0.3.0 repeat | Previous 0.2.0 alignment build |
| --- | ---: | ---: | ---: |
| Launch to Home | 419 | 178 | 431 first, 163–166 repeat |
| Open workspace | 51 | 54 | 35–41 |
| Open sample document | 72 | 71 | 55–56 |
| Switch tabs | 47 | 31 | 30–47 |
| Open Plan | 65 | 66 | — |
| Complete task from Home Plan | 43 | 38 | — |
| Restore resized two-pane preset | 43 | 44 | — |
| Open progress editor | 42 | 44 | — |
| Open Statistics with notes counted | 50 | 46 | — |

These small-library observations show similar startup and tab-switch times. Opening the sample workspace and document took longer. They do not characterize a large research library, cold filesystem caches or cloud hydration. Statistics reads note metadata on opening its window.

### Delivery and boundaries

The unsigned Windows archive is `release/Itacan-0.3.0-win32-x64.zip` (SHA-256 `2ef298e80487c52f3273390f5f311590657aaa831351e802a489cd37414e41dd`). Mac packaging and runtime verification for 0.3.0 remain outstanding. The Mac results below apply to 0.2.0.

The standalone desk holds Markdown views in a single window. Supported images and PDFs use the OS viewer. Progress records work observed by Itacan. Statistics can count externally created notes from current filesystem metadata, but external edits and operations on the contents of a bulk-copied folder have no individual activity records. Historical Hub Focus records, Oath time and third-party views are outside this release.

## Earlier 0.2.0 checks

## Interface alignment on Windows x64 · 25 November 2026

The rebuilt development launcher reached Home from an unrelated working directory. The nine domain and filesystem tests passed. The desktop workflow passed from source and three times from the final extracted ZIP. Each run used an empty profile, disposable libraries, offline renderer networking and checks for renderer exceptions and HTTP requests.

| Reference interaction | Checked in standalone |
| --- | --- |
| Home and workspace navigation | Cover followed by navigation, Plan alongside Tasks, project status selectors and Resources in the same section. Moving a project between Active and Future changed the counts. Searching note content opened its document. Home and Last File retained an unsaved edit. |
| Explorer, documents and presets | A root allows folder creation. Creating a nested note selects its name inline. Single click selects, double-click opens in place, and contextual New tab and Right split preserve other views. Checked Ctrl-selection, keyboard copy/paste, rename, move, deletion, shared edits, conflict copies, preset naming and restoration after a rename. |
| Tasks | The same task card opens from workspace and capture. Checked location, steps, a date popover, importance and recurrence. Completing from Plan updated the task and left its successor available. |
| Quick Add and Inbox | Checked keyboard submission, child-dialog cancellation, draft restoration, and separate text/file states. Native-picked and dropped attachments retained their bytes. Checked editable Inbox details, type filters, sort, compatible range selection, bulk insertion into a note and insertion at the start of a note. |
| Plan | Selected a task, document and workspace across picker tabs, reviewed the combined selection, reordered entries and relinked an externally removed file. Finishing produced a read-only Home preview and history that survived restart. |

The Hub explorer, presets and Quick Add/Inbox browser fixtures ran against their own synthetic content. The Plan editor and picker ran with the installed Obsidian Modal extracted from the application archive. Two additional Hub fixtures had stale test dependencies. The Hub task-form fixture requested the absent `services/task-service-host` module, and its navigation fixture encountered an unbound `require`. Task and navigation comparisons also used the reference source, the functioning capture and explorer fixtures, and the standalone desktop suite.

| Final packaged interaction (ms) | First launch after extraction | Repeat 1 | Repeat 2 |
| --- | ---: | ---: | ---: |
| Launch to visible Home | 431 | 163 | 166 |
| Open workspace | 41 | 38 | 35 |
| Open sample note to rendered math | 56 | 55 | 55 |
| Switch between open tabs | 47 | 30 | 44 |
| Open Quick Add | 12 | 16 | 16 |

These are elapsed times including automated input and waiting for the visible result. Each repeat started a new process and profile. They describe a small local library. The Windows build is unsigned. Document splits live in one application window. PDFs and supported images use the system viewer. Shared Resource-folder mounts, project phases and the Calendar, Schedule, Roadmap and Progress surfaces remain outside this build.

## Earlier Windows baseline · 25 November 2026

Verified on Windows build 26300 with Node 24.19.0 and Electron 45.4.1. The source checkout was in OneDrive. All test libraries and profiles were disposable and on local disk.

| Check | Result |
| --- | --- |
| Installation and launcher | Installed the locked dependencies and Windows Electron runtime, built the renderer and launched via **Open Itacan.cmd** from a different working directory. Confirmed the rebuild, single-window reuse and reconnection to the selected library after quitting and relaunching. |
| Native folder picker and deletion | Windows UI Automation opened the real picker, cancelled it, reopened it and selected an empty folder. Itacan initialized the library. A separate deletion through the workspace UI placed the test note in the Windows Recycle Bin, confirmed through the Windows shell. |
| Automated workflows | All nine filesystem and domain tests passed. The Electron desktop suite passed against the development build and the extracted x64 release. It exercised file creation, reads, saves, conflicts, moves and deletion, tabs and splits, Quick Add focus and Escape, task steps, Inbox, Plan and closing with a draft. Packaged runs observed zero HTTP requests after the window opened and zero renderer exceptions. |
| Document identity | Restored an older two-pane layout with duplicate spellings. Opened another note from the tree and followed a mixed-case link back to the unsaved draft. Confirmed a single tab for that document in each pane, closed one pane, saved with Ctrl+S and checked the file contents on disk. |

**Packaged timings in milliseconds.** Each run used the same extracted executable and a fresh profile. Startup ends at the first visible Home control. Document opening measures the file-row click through visible rendered math in the sample note. The sample workspace contained two notes and a local image. The tab measurement switches between two already-open documents in a separate test workspace. Measurements include Playwright input and waiting for the visible result.

| Interaction | First run | Repeat 1 | Repeat 2 |
| --- | ---: | ---: | ---: |
| Launch to Home | 415 | 183 | 168 |
| Open existing document | 116 | 116 | 115 |
| Switch tabs | 47 | 46 | 48 |

Temporary counters on the main-process layout command and work-file replacement showed one transaction and one replacement for each document open, tab switch and active-pane change measured. Selecting Edit again on an already-editing pane previously issued one transaction and zero replacements. After the change it issued neither. Changes that affect Home Resume still persist immediately.

The Windows release is an unsigned personal build. These results cover a small, locally available library. Large libraries and OneDrive Files On-Demand behavior remain unmeasured.

## macOS · 24 November 2026

Verified with Node 24.22.3, Electron 45.4.1 and macOS 26.5.2 on Apple silicon.

| Check | Result |
| --- | --- |
| Filesystem and domain tests | All eight passed. These cover library initialization, nested creation, UTF-8 and line endings, path boundaries, overlapping and external edits, cleanup of an interrupted first write, recurrence, reference updates, Inbox filing failures, finished history and saving a Plan across midnight. |
| Documents and folders | Created and saved a note, retained a draft across Home and Resume, saved a conflict copy and preserved the external edit. Switched tabs, edited one document from both panes, saved from the second pane and restored a named layout after renaming its document. Moved and deleted a note through the workspace controls. |
| Tasks, capture and Plan | Created a workspace task with a step and a note reference. Completed it from Home and observed its completion in Plan. Converted Inbox text into a task and a note, appended to a moved note, and filed a captured PDF while preserving the original. Reordered a Plan with task, note and workspace entries. Reopened the renamed note from Plan and verified finished notes in history after restart. |
| Offline desktop | Exercised disposable profiles with the renderer offline after each window opened. Rendered local math and an image, followed Markdown and wiki links, cancelled a close with a draft, then saved during close. The final packaged run observed zero HTTP requests or renderer exceptions. Native picker results were supplied by the test. |
| macOS development and package | The one-click development launcher and the extracted release app both completed the workflow. The extracted release passed deep, strict code-signature verification. |
| Windows package built on macOS | The archive extracted successfully and contained a Windows x64 GUI executable. Its application payload matched the Mac package tested on this date byte for byte. |

### Observed timings on macOS

Milliseconds on the same Mac with a small temporary library and a fresh profile per run. These wall-clock measurements include Playwright input and its wait for the visible result. The two packaged runs used the same extracted binary.

| Interaction | First packaged run | Repeat packaged run | Development launcher |
| --- | ---: | ---: | ---: |
| Launch to first Home control | 3,771 | 641 | 924 |
| Open a workspace | 313 | 33 | 33 |
| Switch document tabs | 57 | 51 | 62 |
| Open Quick Add | 28 | 27 | 27 |
| Complete a task and refresh its Home row | 58 | 56 | 55 |

The sample size and library size limit these figures to a responsiveness check. The [README](../README.md) contains reproduction commands and the [source map](architecture.md) identifies the implementation behind each workflow.

## Phase 4G input verification

Product reviewed the implementation evidence and all sixteen requested screenshots on 3 December 2026. INPUT-01–09 and decisions A–F have final visual approval. Navigation-position, scoped-search, navigation-close and intermittent Project-card reordering remain open and non-blocking. The native pixel measurements apply to the tested Windows renderer. Narrator keyboard operation was verified and its spoken wording remains unverified.

The Windows input review replays the same disposable library against the pre-change release and the candidate. It checks loaded-asset correspondence with the normal launcher, actual native and accessible states, focus on each search constituent, checkbox contrast and restoration after local stylesheet edits. The complete desktop command and independent affected workflows have separate transcripts.

[Review package, commands and limitations](phase-4g/implementation-review/README.md)

### Shared-main integration, 3 December 2026

The ordinary Windows checkout fast-forwarded from `083a9f3b99cfa74d834dec3ad4e55f928cb1c9d5` through the approved candidate and product closure. The production entries match implementation `f25fee488542f499d4d5fd5f5315dee112f0d3bb`, including renderer tree `a6383a3e615cb2708dece2e2ff2172cffebd6e85`. The original investigation, trial data and review captures remain the evidence for product approval. [Production source objects](phase-4g/implementation-review/provenance.json)

| Verification on integrated main | Result |
| --- | --- |
| Build and normal Windows launcher | The independent main build and launcher rebuild matched byte for byte across 326 files. Against the approved implementation build, 324 files matched byte for byte, including all 292 public assets. Only the sample’s `Hello.md` and `itacan-library.json` differed in CRLF/LF encoding. The integrated byte-manifest SHA-256 was `0cf163ba5b023a4edda799b119b811bd52255e682b3c69696237a9a80d92ed35`. |
| Startup and sample library | All four bundled JSON files parsed and passed conflict-marker checks. Three separate Electron 45.4.1 processes verified fresh onboarding, choosing a copied library and reopening after restart. Each served the approved JavaScript, CSS and HTML. After closing an older worktree window, the ordinary checkout’s unmodified, no-argument `Open Itacan.cmd` opened Field Library Home using its own Electron executable and default profile. |
| Domain and foundation | 34/34 passed. The first run exposed an outdated exact dependency list in the foundation test. It now includes the approved Fields specimen’s production Task stylesheet and still checks the exact graph and the application-service boundary. |
| Inputs and persistence | Both Classic schemes passed the release replay and persistence workflows. All 778 field contrast relationships and 84 native-pixel samples met their applicable thresholds. The first historical Plan replay timed out. The successful replay waited for the working Plan field before advancing the synthetic clock. |
| Earlier conventions | The 120-combination lab matrix, production appearance, typography, spacing, boundaries, icons and deterministic Preset-save checks passed. All 24 Phase 4F footer samples in each Classic scheme, bottom-bar wrapping and focus defaults matched the approved observations. |

The historical issues and accessibility qualifications above remain open under their original scope.

## Phase 4H selection implementation

The release replay covers Home, Statistics, Plan type, Inbox filtering, History, separate Markdown modes and contextual objects. The 120-case production matrix measures surfaces, selected joins, focus and target geometry in Classic Light and Classic Dark. The developer laboratory runs its own 120-combination appearance matrix. The [implementation report](phase-4h/implementation-review/README.md) links the matched images, independent adjustment trials, baseline comparison and exact launcher provenance.

The full desktop command reached the historical scoped-search timeout after Preset, the main offline workflows and commitments had passed. Recovery and manuscript passed separately. The navigation-position, scoped-search, navigation-close and intermittent Project-card reordering issues retain their previous non-blocking disposition. Windows UI Automation read and toggled the real Home choice. The guarded Narrator attempt focused that choice but did not activate it with Space. Spoken wording remains unverified. Product reviewed the implementation evidence and all eighteen requested screenshots on 3 December 2026 and closed SEL-01–09 and decisions A–G.
