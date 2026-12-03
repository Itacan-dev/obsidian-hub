# Phase 3 verification · 28–29 November 2026

The standalone app and developer laboratory now share the same foundations, semantic theme, appearance binding and existing UI factories. On the repeated production capture, **all 41 PNGs and the complete measurement file matched Phase 1 byte for byte**. The aggregate desktop runs reproduced the known scoped-search timeouts. Each of the five desktop scripts completed successfully at least once across the recorded runs.

The standalone app supplies the technical regression reference. Hub supplies primary visual and interaction design knowledge. A lab specimen becomes the standalone visual reference for a convention when the product owner approves the treatment and scope in the [registry](../ui-conventions.md). These captures record observed appearance.

## Running the laboratory

From `Itacan/` with the project dependencies installed, run:

```sh
npm run design-lab
```

The launcher builds into a fresh temporary directory and opens an isolated Electron window. Closing the window removes its build and profile. Appearance controls affect only this session. The launch check observed the window, closed it normally, checked exit code 0 and verified cleanup. [Launcher log](logs/launcher.txt)

Use **Foundations** to inspect semantic color pairs, progress colors, type, spacing and radii. Use **Components** for buttons, icons, inputs, a select, menus, ordinary and wide working dialogs, and a destructive confirmation. Tab to reveal keyboard focus. The menu includes a disabled entry, a contextual action and a long nested choice. In the dialog, try an empty name for native validation or “Field notes” for a duplicate-name error. Component factories, styles and keyboard behavior come directly from the renderer. [Adding a component](../design-system.md#laboratory-development)

## Implemented ownership

| Owner | Responsibility and consumers |
|---|---|
| [Foundations](../../renderer/ui/foundations.css) | Bundled faces, font families, root type size, existing spacing steps and compact overrides, control/panel radii, ordinary shared border width and the explicit Reduced motion rule. Feature dimensions, structural dividers and focus strokes keep their independent rules. |
| [Themes](../../renderer/ui/themes.css) | Page and component surfaces, text and supporting text, borders, action and hover fills/foreground, focus/drag indicators, tint for selection and hover, warning/error text and overlay colors. Forest is the default accent input. Blue, Plum and Amber have static mappings. Dark mode uses the same blend as the previous Settings code. The progress ramp, secondary series, PDF paper/selection and active Oath foreground have distinct roles. |
| [Appearance binding](../../renderer/ui/appearance.js) | Applies the existing [stored preferences](../../contracts/preferences.cjs) to a renderer root and follows live OS color-scheme changes in system mode. Production [Settings](../../renderer/settings/settings.js) retains save orchestration, device operations, artwork resolution, placement and the period timer. Document CSS owns all three reading width values and the prose/editor consumers. |
| [Common style entry](../../renderer/ui/shared.css) | Imports foundations, then themes, before component rules. App and lab import this entry. Button height, dialog geometry and dashboard layout continue to have their existing owners. |
| [Field factory](../../renderer/ui/field.js) | Moved the existing native control builder and its callers out of the module that imports workspace context. Moved the existing confirmation helper beside [showDialog](../../renderer/ui/dialog.js) so the lab can exercise its real primary action and initial Cancel focus. The application [path picker](../../renderer/ui/forms.js) also imports the field. The lab uses it alongside the existing button, menu and dialog factories. |
| [Lab](../../test/design-lab/lab.js) | Uses synthetic data, imported factories and the shared preference contract. Its local stylesheet arranges specimens. The [host](../../test/design-lab/host.cjs) uses sandboxing, context isolation, local-only content policy and no preload. Production still enters through its normal main process and renderer. |

The foundation checks traced both esbuild dependency graphs. The production graph contained no test inputs. The lab graph included the actual shared UI and fonts, with no feature module, main process or application IPC dependency. Inspection of the normal built files also found no lab entry, navigation or specimen strings. [Foundation checks](../../test/design-foundation.test.mjs) · [Build owner](../../scripts/build.mjs)

## Laboratory screenshots

| Section or state | Light | Dark |
|---|---|---|
| Foundations, Forest, Comfortable | [Light foundations](screens/light-foundations.png) | [Dark foundations](screens/dark-foundations.png) |
| Components, Forest, Comfortable | [Light components](screens/light-components.png) | [Dark components](screens/dark-components.png) |
| Working states | [Dialog with duplicate-name error and overflowing field](screens/light-dialog-error.png) | [Keyboard-focused submenu, Plum, Compact](screens/dark-compact-menu.png) |

## Visual and layout verification

- **Production pixels.** The original [Phase 1 driver](../baselines/0.4.0-internal.1/capture.mjs) ran in four fresh synthetic fixtures. The first capture matched 40/41 images. Eight pixels in the light active Oath dialog image differed by at most one RGB level. Its repeat matched 41/41. After moving the confirmation helper, the final build matched 40/41 on its first capture, with eight pixels differing by one red-channel level in light Settings. The final repeat matched all 41 original PNG files byte for byte. The four captures produced identical dashboard and dialog measurements. [Per-image comparison](comparison.json) / [Initial capture](logs/production-capture.txt) / [First repeat](logs/production-repeat.txt) / [Final build](logs/production-final.txt) / [Final repeat](logs/production-final-repeat.txt) / [Production screenshot inventory](../baselines/0.4.0-internal.1/README.md#screenshot-inventory)
- **Computed styles.** Before editing the renderer, the appearance driver sampled Home and the New project dialog in eight saved combinations spanning light/dark, all four accents, both densities and all three text sizes. It sampled the root, calendar panel, dialog shell, primary action, focused input and heat cell. All **480 values** matched after extraction, including fonts, colors, corners, padding and shadow. The two JSON files share SHA-256 `55c94d4f473199ef5a891d745bdd769fadbef5fa6bc11c923ae6cbcbc4a566cd`. The lab also matched the production primary action and field on its sampled paint and size properties in all eight corresponding cases. [Before](computed-before.json) · [After](computed-after.json) · [Lab comparisons](logs/lab-verified.txt)
- **Geometry and scrolling.** All four runs reproduced the [measurement file](../baselines/0.4.0-internal.1/screens/measurements.json), including 24 observation records. Wide Home retained three 320px-high upper panels, a 404px lower row and 12px gaps. Home reflowed at the same 1000px and 700px container boundaries, including the fractional widths on either side. Wide Workspace retained the 1129px Files column and 559px summary column. Calendar, tasks, file rows and the desk rail scrolled independently in the overflowing fixtures. The existing desktop workflow also exercised stable Calendar, Resource grid, Files, navigation and dialog-footer bounds during interaction. The short report-history fixture still does not exercise long-history scrolling. [Phase 1 dimensions and qualifications](../baselines/0.4.0-internal.1/README.md#geometry-and-responsive-behavior) · [Desktop workflow](../../test/desktop.mjs)
- **Preferences and interaction.** The lab exercised the 48 combinations of two explicit themes, four accents, two densities and three text sizes, plus live system-theme changes, Reduced motion, hover/press states, keyboard activation and visible focus, selection, disabled controls, menu navigation, both cancellation paths, focus return, validation, overflow and a 400px layout. The production test saved the settings, reopened the same library in a new process and profile, followed OS color-scheme changes and verified 600/900/700px reading maxima on a real document. [Lab interaction results](logs/lab-verified.txt) · [Production persistence](logs/appearance-final.txt)

### Reversible manual adjustments

The lab test edited the loaded base CSS rule in memory, measured the real production controls and restored each declaration. The saved source retains the original values.

| Declaration | Consumers | Before → trial → restored |
|---|---|---|
| `--control-radius` | New folder button and Note title input border radius | Both 7px → 19px → 7px |
| `--s2` | New folder icon/label gap and Note title label/input gap | Both 8px → 13px → 8px. The button width changed 116.83 → 121.83 → 116.83px. The field input's offset within its label changed 27.5 → 32.5 → 27.5px. |

[Manual adjustment guide](../ui.md#try-two-shared-adjustments) · [Before, trial and restored readings](logs/lab-verified.txt)

## Functional test results

| Run | Result |
|---|---|
| Node domain, renderer and foundation tests | First run **32/33**. The Windows short temporary path reproduced the known interrupted-rename fixture timeout. Repeating the full suite with canonical TEMP and TMP passed **33/33**, including both new architecture tests. The [final canonical run](logs/domain-final.txt) also passed 33/33. [First](logs/domain-first.txt) · [Canonical path](logs/domain-long-temp.txt) |
| First aggregate desktop run | Build, desktop workflows and commitments passed. Navigation stopped at `navigation-desktop.mjs:103` waiting for the workspace-scoped task result. [First aggregate](logs/desktop-first.txt) |
| Navigation retries | First individual retry reproduced the same timeout. The second individual retry passed, including settings, covers, focus, and actual Electron window reflow from one to three columns. [First retry](logs/navigation-retry.txt) · [Second retry](logs/navigation-second-retry.txt) |
| Recovery and manuscript | Both passed independently after the first aggregate stopped. Recovery exercised offline search over 1,000 notes. Manuscript verified cross-pane undo and independent scrolling on a 3,000-section document. [Recovery](logs/recovery.txt) · [Manuscript](logs/manuscript.txt) |
| Aggregate desktop retries | Build passed. The main workflow stopped at `desktop.mjs:468` waiting for the scoped Markdown result. Both scoped waits are recorded in Phase 1. A third aggregate on the final sources reproduced the same main-workflow timeout. **No aggregate completed successfully.** [Final aggregate](logs/desktop-final.txt). [Second aggregate](logs/desktop-retry.txt) · [Phase 1 results](../baselines/0.4.0-internal.1/README.md#test-results) |
| Individual scripts on the final sources | [Main desktop](logs/final-desktop.txt) and [navigation](logs/final-navigation-desktop.txt) reproduced the same two scoped-search waits. [Commitments](logs/final-commitments.desktop.txt), [recovery](logs/final-recovery.desktop.txt) and [manuscript](logs/final-manuscript.desktop.txt) passed. The earlier main and navigation passes are recorded above. |
| Lab and production appearance checks | Passed. The optional cross-surface comparison used the pre-extraction snapshot. Launch smoke verified cleanup, and production reload verified portable saved preferences. [First lab run](logs/lab-first.txt) · [Final interaction and adjustment run](logs/lab-verified.txt) · [Production](logs/appearance-final.txt) |

## Remaining exceptions and decisions before Phase 4

- The **10px** Home Collections/Progress and **16px** Workspace Files/Tasks heading offsets remain visible. A future panel convention needs an approved header inset and a body-scroll contract for both dashboard and compact contexts.
- The active Forest Oath control still renders white on a pale fill at about **1.77:1** in dark mode. Its own foreground role preserves that observed treatment for review. Destructive confirmations currently use the normal primary action and focus Cancel initially. Error and notice text use `--warning`. Decide destructive intent and accessible state pairs before introducing an action variant.
- Text-size changes the root. Fixed-size controls, headings and editor text retain their local sizes. Compact adjusts selected spaces and the dashboard gap. Explicit Reduced motion shortens durations, while System has no application-wide OS reduced-motion rule. Decide intended coverage before changing these behaviors.
- The heat ramp and secondary series retain their existing colors across both themes. PDF paper and text selection retain their fixed content roles. The image-cover gradient remains feature-owned, and the native window startup background belongs to the host. A paired PDF visual review is still needed before changing the PDF treatment.
- Dialog separators, panel shells, segmented choices, button sizes and Settings-only CSS extraction remain pending under M2–M4. Select the first family, the Hub treatments to retain, and the light/dark, keyboard and compact cases that would establish approval. The task-count discrepancy, search reliability and broader prototype gaps remain separate product or functional issues. [Migration record](../design-system.md#migration-tracking) · [Convention and defect registry](../ui-conventions.md)

## Reproduction

Verified on Windows with Node 24.22.1, Electron 45.4.1, esbuild 0.28.2 and Playwright Core 1.65.1. The Phase 1 reference and pre-extraction production sources correspond to commit `38746122468b6d87995b1e213dc5127a5d7fb3aa`. Use fresh destinations for comparison output. The capture driver fixes the application clock and locale. The lab uses deterministic content and local fonts.

```powershell
npm.cmd run build
npm.cmd test
npm.cmd run test:desktop
$comparisonDir = Join-Path ([IO.Path]::GetTempPath()) ("itacan-comparison-" + [guid]::NewGuid())
New-Item -ItemType Directory -Path $comparisonDir | Out-Null
node test/design-appearance.desktop.mjs (Join-Path $comparisonDir 'computed.json')
npm.cmd run test:design-lab -- (Join-Path $comparisonDir 'lab') docs/phase-3/computed-before.json
node docs/baselines/0.4.0-internal.1/capture.mjs (Join-Path $comparisonDir 'production')
```

The Phase 1 report gives the [canonical temporary-path command](../baselines/0.4.0-internal.1/README.md#reproduction) for the domain retry. The architecture checks run inside `npm test`. A lab run without arguments runs interaction checks without writing screenshots. Compare the generated files with the recorded snapshots when evaluating this extraction. Product-approved future changes need a dated decision record.
