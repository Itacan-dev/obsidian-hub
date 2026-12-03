# Phase 4F button implementation review

**Visually approved and closed · 3 December 2026.** The Task editor now distinguishes Delete task, Cancel and Save by purpose and prominence. At ordinary dimensions those commands share the width required by Delete task. In the Break Oath decision, Keep Oath is the sole accent-filled action and receives initial focus. Break Oath retains its existing position and commits the break with a framed destructive treatment.

[Classic Light appearance sheet](appearance-light.png) · [Classic Dark appearance sheet](appearance-dark.png) · [Production command groups at native scale](production-details.png) · [BUTTON-01 through BUTTON-08](../../ui-conventions.md#approved-buttons) · [Maintainer edit paths](../../ui.md#adjust-buttons)

## Product decisions and migration

| Approved decision | Implementation |
| --- | --- |
| A · Five appearances | Ordinary, principal and quiet express prominence. Framed destructive communicates destructive purpose on the ordinary surface. Filled destructive identifies the usual final destructive commit. Both Classic themes use the same component rules. |
| B · Destructive entry | Delete task, Inbox Delete and persisted Roadmap milestone/phase Delete use the button-owned destructive foreground. The Inbox retains its deletion hook for keyboard and context-menu dispatch. |
| C · Oath trial | Keep Oath remains the primary submit and safe initial target. Break Oath directly commits and records the outcome. Its framed treatment is the approved exception for this competing decision. Product visually approved this contextual exception. |
| D · Temporary states | Rest, hover, native active, keyboard focus and disabled have identifiable owners. Hover and hold initially use the same semantic colours through separate selectors. The feature still sets pressed, expanded, current and pending state. |
| E · Responsive footer | Each dialog measures its own visible peers. At sufficient width all equal the widest peer. They revert to intrinsic sizes if this preserves one row. Otherwise the footer wraps equal peers with a maximum of its usable width. |
| F · Presentation | Labeled Add task and New project, the separate named creation tools, sort icon, rail, document tools, geometry and action order retain their existing owners. |
| G · Short labels | The bottom bar now takes at most the viewport width and wraps whole commands. At 380 CSS px and Extra large text, The Oath, Log progress and Quick Add each changed from two text lines to one. The bar occupies two rows. |

The migration removed the rule that made every `.icon-button` quiet, the early partial active override, the combined hover/selection rule, the coupled hover/active fill selectors, the dialog-only filled destructive paint and Quick Add's first-child positioning rule. The native factory now takes a separate appearance option. Existing class-string geometry still composes with semantic symbols. Dialog availability lookups use `data-submit-action`, so changing the visual prominence cannot redirect validation or commit. The status rule in `renderer/oath/oath.css` consumes the existing active Oath colours independently. Its rest, hover, hold and focus samples matched the baseline in both themes. [Production source](../../../renderer/ui/shared.css) · [Factory](../../../renderer/ui/elements.js) · [Dialog](../../../renderer/ui/dialog.js)

## Paint and action hierarchy

| Appearance | Resting text / surface / boundary | Hover and hold | Keyboard ring |
| --- | --- | --- | --- |
| Ordinary | Inherited ink / button / line | Accent text / tint | Focus ring |
| Principal | On-accent / accent fill / accent fill | On-accent / accent hover | On-accent |
| Quiet | Inherited ink / transparent / transparent | Accent text / tint | Focus ring |
| Framed destructive | Button destructive ink mapped to danger / button / line | Same destructive ink / tint | Focus ring |
| Filled destructive confirmation | On-danger / danger / danger | On-danger / danger hover | On-danger |

Hover and hold retain each resting boundary. Disabled controls retain the existing opacity, dimensions and native activation contract. The existing focus geometry is 2 px with a −2 px offset. Features choose the principal operation for each decision. Task Save, project Create and Send to Inbox commit their respective decisions. Task-property Apply changes a draft within the editor and stays ordinary. Management and navigation groups can consist entirely of supporting actions. A visible pressed choice, a currently expanded property and an active Oath each carry persistent meaning outside native momentary activation.

| Destructive consumer reviewed | Disposition |
| --- | --- |
| Persisted task and Roadmap phase/milestone | Framed editor action opens the existing confirmation. The final Delete is filled. The Task editor's Delete initiator bypasses Save validation exactly as before. |
| Inbox capture | Framed Delete invokes the original Remove captures confirmation. Filled Remove runs the existing removal or attachment handling. The native Delete-key path still targets `.inbox-delete`. |
| Workspace, file selection, preset and task context menus | The menu item retains menu presentation. Existing final Delete confirmations consume the shared filled treatment. |
| Reload from disk | Reload replaces a dirty draft. The document tool retains its existing treatment and the existing destructive confirmation uses the filled treatment. |
| Break Oath | The status window opens the decision. Inside that decision Keep Oath is principal and Break Oath is framed. Regular Oath fulfilment and history ran through the desktop workflow. The domain suite retains the existing rejection of unsupported Strict mode. |
| Plan Remove, picker Remove and folder detach | Remove an entry or an association through the existing feature operation. The underlying task, document or folder has its own lifecycle. |
| Checklist Remove, Clear selection, capture Clear and staged attachment Remove | Operate on draft content, selection or staging. Keep their ordinary feature treatment and current persistence behavior. |
| Cancel, close, scheduled Oath cancellation and finish-plan decision | Keep the prior safe/default or domain-specific decision. No additional confirmation step was introduced. |

## Responsive allocation

The local allocator measures actual border boxes at max-content width after the modal opens. It reserves the leading action and column gap, then compares the remaining space with the widest and the sum of participating intrinsic widths. CSS flex wrapping owns rows, right alignment, maximum width and long-label growth. The allocator observes the footer size, text/visibility mutations, relevant appearance attributes and font loading. It disconnects when the dialog closes. A visible single action stays intrinsic. Modal body scrolling and the native button order remain intact.

**Task editor, Comfortable, Extra large.** CSS-pixel measurements in both themes were identical. Each row describes Delete task / Cancel / Save. Available space is the footer box with the dialog insets already excluded.

| Viewport width | Before available / button widths | Implemented available / button widths | Result |
| ---: | --- | --- | --- |
| 1440 | 526 / 117, 83.22, 68.53 | 526 / 117, 117, 117 | Equal, one row |
| 380 | 289.53 / 117, 83.22, 68.53 | 304.53 / 117, 83.22, 68.53 | Intrinsic, one row |
| 320 | 229.53 / 117, 83.22, 68.53 | 244.53 / 117, 117, 117 | Two peers then Save on a second row |

At Standard text the same live Task footer fit equality at **314.64 px**. At 313.64 px it used intrinsic widths. The intrinsic row still fit at **249.69 px** and wrapped at 248.69 px. Enlarging the group restored equality. Changing Cancel to “Cancel changes” recomputed all peer widths and restoring the label recomputed them again. The checks exercised both densities and all three text sizes and hit-tested each center. [Dark measurements](after/dark/observations.json) · [Light measurements](after/light/observations.json) · [Measured before reference](before/dark/observations.json)

At ordinary dimensions the New Project pair measured 72.88 px each and the three Settings peers measured 129.12 px each. With a file staged in Quick Add, Clear stayed at 63.98 px and the two trailing commands measured 116.22 px each. With text entered, the sole visible trailing command kept its own width. Plan, Planner, Progress, Preset and confirmation windows use the same existing dialog owner. Action strips, Quick Add destination columns and full-width file selection remain feature-owned.

**Bottom bar.** Before the correction its box measured 465 px at a 380 px viewport. It now measures 380 px, including its scrollable width. The same five visible commands stay in their original order with their labels intact. Whole-command wrapping increases the space used by the bar. The narrow checks use Chromium content viewports, including sizes below the native desktop window's 680 px minimum. Other dashboard regions retain their existing responsive behavior. [Before](before/dark/bottom-380.png) · [After](after/dark/bottom-380.png)

## Scoped dimensions and content

| Family | Floor or target | Owner |
| --- | --- | --- |
| Ordinary / compact command | 36 / 24 px; internal gap 8 / 4 px | Shared `.button` and `.compact-command`; shared semantic type and icon roles |
| Dashboard route / document tools | 33 / 28 px | Shared dashboard app bar; `document/document.css` |
| Dialog close / tab close / rail toggle | 28 × 28 / 24 × 24 / 26 × 26 px | Dialog header in shared CSS; `workspace/desk.css` |
| File-toolbar tools | 41 × 36 px at ordinary settings | `workspace/workspace.css`, `.explorer-tools .icon-command` |
| Quick Add file choice / destination tiles | 44 / 66 px | `capture/capture.css` |
| Footer inner padding / peer gaps | 16 px inline; 8 / 6 px peer gap by density | Shared footer selector and existing action-gap mapping |

The ordinary radius is 6 px, the control frame is 1 px, and the 16/14 px ordinary/compact SVGs retain their 2-unit proportional stroke. Object and disclosure icons retain their own roles. The static library chooser uses a native button, file rows and task titles retain content typography, and Project, Resource and Inbox items retain their individual activation, selection and layout contracts. Native inputs, checkboxes and external editor controls remain under their existing owners.

## Reversible adjustments

The test edited declarations in the stylesheet loaded by production Electron, recorded computed paint and geometry, then restored the original declaration block in a `finally` clause. Each of the 26 per-theme trials compared its before/after observations and checked its named comparison controls. A separate bottom-bar alignment trial restored positions and dimensions. [Light trial records](after/light/observations.json) · [Dark trial records](after/dark/observations.json) · [Assertions and temporary mappings](../../../test/button-checks.mjs)

| Trial | Temporary edit and observed scope |
| --- | --- |
| A · Ordinary | Button surface → tint. Cancel and the framed entry followed the change. The nested filled confirmation, quiet close and principal Save kept their paint. |
| B · Principal | Accent fill → accent hover at rest. Save and Keep Oath changed. The document link, active Oath status, ordinary action, quiet close and both destructive treatments served as comparisons. |
| C · Quiet | Transparent → tint. Dialog close, the rail toggle and App shortcuts changed. The framed file tool and primary Save kept their paint. |
| D · Framed foreground | Danger → accent text on the button-owned mapping. Task, Inbox, Roadmap and Break Oath followed the edit and met text contrast. Cancel, the error element and the filled confirmation kept their treatment. |
| E · Filled confirmation | Danger → danger hover at rest. The actual task Delete and Inbox Remove changed. Their ordinary cancellation and the parent entry/commit kept their paint. |
| F · Hover | Replaced the ordinary hover tint with the resting surface and principal hover with its resting fill. The held control and a selected route/filter retained their existing values. |
| G · Held | Held tint → ordinary button surface during actual pointer-down and Space-down. Geometry, selection and the focused keyboard target remained stable. |
| H · Disabled | Opacity .5 → .75 on genuinely disabled Choose files. Clear and Send remained enabled and retained their geometry and paint. |
| I · Footer | Temporarily forced max-content allocation in Task and confirmation footers, including the constrained Task case. Only the affected peer widths or rows changed. Restoration recovered the original measurements. |
| J · Feature group | Quick Add columns changed from equal fractions to 2:1:1. Footer and file-choice controls retained their metrics. Changing bottom-bar alignment independently moved the commands without resizing them. |
| K · Geometry | Recorded border-box targets, height floors, font shorthand, padding, internal/peer gaps, border width, radius, icon viewport/stroke and focus metrics. Appearance trials asserted identical geometry. Allocation trials checked the preserved height and internal metrics. |

## Interaction and contrast

The Windows Electron checks used real hover, pointer-down/release, Tab, Space and Enter. Space exposed native active paint while held and activated on release. Enter activated the focused Keep Oath button on keydown. Escape returned to the status dialog, and a deliberate pointer confirmation broke the Oath. The safe initial action stayed Keep Oath. Chromium's accessibility tree exposed both named Oath actions, enabled and disabled commands, persistent pressed state, and the expanded task property with its control relationship. The meaningful file-tool glyph retained its named button target and exceeded 3:1. [Production interactions and tree, Dark](after/dark/observations.json) · [Light](after/light/observations.json)

In the baseline, cancelling a nested task deletion left focus on the document body while the editor stayed open. The parent form is inert while its action awaits the confirmation. The dialog now restores the triggering control when it releases that guard and finds focus outside the still-open parent. Both themes returned focus to Delete task after cancellation. Normal validation, safe confirmation focus, retry and asynchronous submission remain at their existing owner.

| Rendered framed destructive relationship | Classic Light | Classic Dark |
| --- | ---: | ---: |
| Danger text on resting button, including focused rest | 7.22:1 | 7.48:1 |
| Danger text on tint during hover, pointer hold or focused Space hold | 6.17:1 | 7.71:1 |
| Focus ring on the tinted surface | 5.75:1 | 6.21:1 |

Theme default and Blue gave the same results for these relationships. Those accent overrides preserve danger, button, tint and focus-ring roles. Across the five treatments in the native-scale specimen, the lowest measured active text contrast was 4.59:1. The lowest measured keyboard-ring contrast was 4.79:1. The disabled opacity and decorative border retain their COL-10 qualifications. These are representative Windows Chromium measurements. Assistive speech, localization and other platforms were outside the check. [Light native states](after/light/lab-states.json) · [Dark native states](after/dark/lab-states.json)

## Visual review

The before and after runs used the Field station seed, the synthetic 28 November workday, en-US, 100% zoom and device scale 1. Ordinary captures use a 1440 × 900 viewport, Comfortable, Standard and the theme default. The narrow and enlarged captures use the preferences named below. Dialog and footer crops retain the rendered pixel size. The appearance sheets use live pointer or keyboard states in the production-backed laboratory.

| Review scene | Evidence |
| --- | --- |
| Home, both Classic themes | [Dark](after/dark/home.png) · [Light](after/light/home.png) |
| Project workspace with header and separate file tools | [Workspace](after/dark/project.png) · [File tools](after/dark/file-tools.png) |
| Task editor and local Apply | [Editor](after/dark/task.png) · [Expanded property](after/dark/task-apply.png) |
| New Project and Settings | [Creation window](after/dark/new-project.png) · [Settings footer](after/dark/settings.png) |
| Final destructive confirmation | [Dark](after/dark/confirm.png) · [Light](after/light/confirm.png) |
| Break Oath hierarchy trial | [Dark before](before/dark/break-oath.png) · [Dark after](after/dark/break-oath.png) · [Light before](before/light/break-oath.png) · [Light after](after/light/break-oath.png) |
| Quick Add tiles and independent Clear | [Text and tiles](after/dark/quick-add.png) · [Staged-file footer](after/dark/quick-add-mixed.png) |
| Extra large Task footer, equal | [Before](before/dark/footer-wide.png) · [After](after/dark/footer-wide.png) |
| Extra large Task footer, intrinsic fallback at 380 px | [Before](before/dark/footer-380.png) · [After](after/dark/footer-380.png) |
| Extra large Task footer, wrapped fallback at 320 px | [Before](before/dark/footer-320.png) · [After](after/dark/footer-320.png) |
| Narrow bottom bar | [Before](before/dark/bottom-380.png) · [After](after/dark/bottom-380.png) |
| Components → Buttons | [Classic Light](after/light/lab.png) · [Classic Dark](after/dark/lab.png) |
| Five appearances at rest, hover, hold and keyboard focus | [Light](appearance-light.png) · [Dark](appearance-dark.png) |

## Verification and provenance

| Check | Result |
| --- | --- |
| Production build and normal Windows launcher | Passed. The fresh source launcher created the bundled sample through onboarding, reopened it, opened an existing test library through the library chooser and reopened that library on another restart. Three distinct PIDs used the same disposable profile. Only the native folder picker result was supplied by the test. [Launcher manifest](launcher.json) · [Runner](verify-launcher.mjs) |
| Bundle correspondence | The launcher-built output matched the independent worktree build byte-for-byte across all 326 files, including all 292 public assets. Served HTML, JS and CSS matched their on-disk hashes. All four bundled JSON files parsed and passed conflict-marker checks. The example data required no change. |
| Domain and foundation | First run 33/34 with the shortened Windows temp path. The recovery writer timed out. Both canonical-temp runs passed 34/34 with the same assertions, including foundation isolation. [Domain runs](verification/domain.txt) |
| Appearance laboratory | 120 appearance combinations passed, including validation, focus, native interactions, the contrast matrix and both themes' three-state footer exercises. Both Forest candidates remain lab-only. [Laboratory runs](verification/laboratory.txt) |
| Typography, spacing, boundaries, focus and icons | All four existing production drivers passed in Light and Dark. The icon suite recorded 28 production observations and 12 preference combinations in each theme, plus 28 reversible Dark checks. [Foundation runs](verification/foundations.txt) |
| Button-specific production checks | Matched before and implemented builds passed. Four early review-driver runs found an incorrect selected-control locator, a renamed locator used during fixture restoration, a test label crossing the intrinsic threshold, and an ambiguous New folder locator. The runner now exercises the measured threshold and targets the actual toolbar. The original outputs and successful runs are preserved. [Run history](verification/production-checks.txt) |
| Complete desktop command | The deterministic Preset-save regression passed, including waiting for installation, duplicate prevention, failure and retry. The longer command stopped in scoped search waiting for Session.md containing “Undo after remount”. Phase 4E recorded the same failure. [Desktop transcript](verification/desktop.txt) · [Earlier review](../../phase-4e/implementation-review/README.md) |
| Remaining desktop workflows | Run separately after that stop. Commitments, Roadmap, fulfilment, deliberate break/history, recovery/search and manuscript passed. The independent navigation command timed out waiting for Electron close. Later assertions in the interrupted commands remain unverified. Historical Project-card reordering remains open. [Individual results](verification/desktop.txt) · [Historical disposition](../../phase-4c/closure/README.md) |

The worktree began clean on `investigation/phase-4f-clean` at `b3ec312c980ca1034f1f106781d516490b3a49f8`. Local main, tracking main and live remote main were `5e34df60b0356fd066e7d0d449264a041632ba23`. The branch had no remote ref. The pre-edit production sources matched Phase 4E `462b3921b891283d9bbc0e64226b3ae448887e62`. The renderer tree changed from `daaebc78007b2c5ad654adcd691b6205d99ce217` to `bba6d4e208f13a75046a0ef234395c808c1664d2`. The investigation package and its earlier evidence are preserved. [Pre-edit worktree launcher](baseline-launcher.json)

The standalone directory was `C:\Users\El_Baraka 2025\source\itacan-4f-investigation\Itacan`. Its normal entry point was `Open Itacan.cmd`, its executable was `node_modules\electron\dist\electron.exe` (Electron 45.4.1), and its production build was `build\app`. The normal launcher ran from source and served that worktree's built public assets. The matched production capture runs launched the built app directly. The runtime paths, profile, zoom, hashes and source of each are in the manifests. [Launcher runs](launcher.json) · [Built app run](after/dark/observations.json)

The commit that first adds this review is the implementation commit. These commands recover its full identifier and standalone tree from the immutable Git record, even after later work on the branch. Run from the repository root.

```powershell
$revision = git log -1 --diff-filter=A --format=%H -- Itacan/docs/phase-4f/implementation-review/README.md
git rev-parse $revision "${revision}:Itacan" "${revision}:Itacan/renderer"
```

To repeat the implemented checks, run the following from the standalone directory. The capture driver uses a fresh library and profile on each run. To repeat a before comparison, point `ITACAN_BUTTON_BASELINE` at a separate clean build of the starting investigation commit. The driver validates its bundle hashes against the saved pre-edit launcher.

```powershell
npm.cmd run build
node docs/baselines/0.4.0-internal.1/capture.mjs docs/phase-4f/implementation-review --buttons
node docs/phase-4f/implementation-review/verify-launcher.mjs
$env:ITACAN_BUTTON_EVIDENCE = Join-Path $env:TEMP 'itacan-button-lab'
npm.cmd run test:design-lab
python docs/phase-4f/implementation-review/sheets.py $env:ITACAN_BUTTON_EVIDENCE
npm.cmd test
npm.cmd run test:desktop
```

Product reviewed the implementation report, verification evidence and supplied production screenshots for commit `9007033fa2fd8a132729b4abdcbfb69ef62e7056` and closed BUTTON-01 through BUTTON-08 and decisions A–G. Final approval includes Keep Oath as the principal action and Break Oath as the framed destructive exception, equal-width modal footers with intrinsic-width and wrapping fallbacks, and whole-command wrapping in the bottom bar. The historical scoped-search and navigation-close failures remain open and non-blocking. Persistent-selection appearance belongs to Phase 4H.
