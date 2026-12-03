# Phase 4I · Menus and tooltips implementation review

**Phase 4I is closed.** On 3 December 2026, Product gave final visual approval after reviewing the implementation report, verification evidence and all fourteen requested screenshots. MENU-01 through MENU-07, TIP-01 through TIP-02 and decisions A–G are closed. MENU-01–07, TIP-01–02 and decisions A–G are implemented on `investigation/phase-4i-menus`. The ordinary Home menu retains its 36.30 px single-line entry. Files and Inbox identify the committed sort, and the corrected edge fixture displays its entire menu with 4 px clearance. Product’s approval of the implementation specification is recorded in the [convention registry](../../ui-conventions.md#approved-menus-and-supplementary-information).

[Matched Classic state sheet](classic-states.png) · [Investigation and retained baseline](../README.md) · [Manual adjustment guide](../../ui.md#adjust-menus-and-supplementary-information) · [Architecture](../../design-system.md#phase-4i-menu-ownership)

## Rendered implementation

| Decision | Implemented behavior | Evidence |
| --- | --- | --- |
| A · Classic appearance | The named native auto popover retains the 8 px radius, 1 px frame, 8 px inset, 4 px gap and theme shadow at 0/6/20 px. Quiet native rows retain Body, 6 px radius, 35 px minimum, 7 × 12 px padding and an independent 2 px inset focus outline. Delete retains its feature’s confirmation. | [Home and state comparison](classic-states.png) |
| B · Exclusive sort | Files supplies its key and direction. Inbox supplies its committed order. Each option has explicit menuitemradio checkedness and reserves the same trailing 16 px currentColor check and 8 px gap. Arrow movement leaves commitment alone. Space activated one Inbox command. Reopening and the saved library recorded Oldest and Files Name descending. | [Files and Inbox interaction record](standalone-light/flows.json) |
| C · Size and placement | Native max-content width is capped by 30rem and viewport width less two clearances. Maximum height remains 75vh. Final border-box bounds decide leading/below, above or clamped placement. The helper accepts pointer zero, remeasures on resize, dismisses on anchor-moving ancestor scroll and preserves internal scrolling. | [Trusted corner inputs](standalone-light/pointer.json) · [Corrected stress capture](standalone-light/stress-corrected.png) |
| D · Dismissal and focus | Explicit triggers expose haspopup and synchronized expanded state. Objects keep their primary identity. Escape returns to a usable invoker, equivalent remounted object or feature fallback. Tab/Shift+Tab continue a single native step from the invoker. Outside click preserves its destination. Name prompts and working windows take their own focus. | [Light transitions](standalone-light/flows.json) · [Dark transitions](standalone-dark/flows.json) |
| E · Replacement and Presets | File Open in… accepts Enter, Space and Right. Left/Escape restore the invoking parent control. A saved Preset keeps its visible name and separate ellipsis. Restore and Manage are distinct named menuitems. Opening Manage directly returns to Manage, and primary context shortcuts return to Restore. Rename focuses Name. | [Returned Manage focus](standalone-light/preset-return.png) · [Deterministic save and retry](verification/candidate-preset.txt) |
| F · Native information | Features retain independent command names, native supplementary titles, heat-cell metadata and keyboard access to full document names. The root restriction on New note is available from the enabled New folder control. A progress rating carries its scale meaning as an accessible description as well as a native title. | [Name, description and tab disclosure samples](standalone-light/hints.json) |
| G · Existing owners | `renderer/ui/menu.js` owns the current popover session and cleanup. The button factory retains native activation, duplicate-click suppression and async error reporting. Inbox resolves its current row after selection, then proxies the actual backing buttons and their availability. Presets keeps persistence, reorder, retry and confirmation. Components → Menus uses the same helpers. | [Lab specimen](lab-light.png) · [Independent adjustment trials](standalone-light/trials.json) |

Shared CSS now keeps the formerly separate width, height and overflow declarations together on `.action-menu`. The same menu-local clearance controls CSS bounds and placement. Row paint, compound allocation and the reserved sort mark each have scoped selectors. The former one-shot logical-or coordinate fallback and duplicated Inbox context-key dispatcher have been removed. The icon catalogue adds one semantic drawing mapping. Search, native fields, dialogs, notices, joined modes and editor overlays retain their owners.

## Product screenshot index

The [native-scale sheet](classic-states.png) pairs ordinary, resting, hovered, held, keyboard-focused, disabled, checked, checked-and-focused, and compound Preset treatments. It uses original production pixels. The evidence runs used matching synthetic content, device scale 1, zoom 1, Classic Light/Dark, default accent and Comfortable density. Standard text applies except where the row or fixture specifies Extra large. Capture records include measured boxes and effective preferences.

| Requested production view | Classic Light | Classic Dark |
| --- | --- | --- |
| 1 · Home Project context | [Light](standalone-light/home-context.png) | [Dark](standalone-dark/home-context.png) |
| 2 · Workspace Files context | [Light](standalone-light/files-context.png) | [Dark](standalone-dark/files-context.png) |
| 3 · Files sort with committed check | [Light](standalone-light/files-sort-rest.png) | [Dark](standalone-dark/files-sort-rest.png) |
| 4 · Inbox sort with committed check | [Light](standalone-light/inbox-sort.png) | [Dark](standalone-dark/inbox-sort.png) |
| 5 · Presets root | [Light](standalone-light/preset-root.png) | [Dark](standalone-dark/preset-root.png) |
| 6 · Management replacement | [Light](standalone-light/preset-management.png) | [Dark](standalone-dark/preset-management.png) |
| 7 · Invoking control focused after return | [Light](standalone-light/preset-return.png) | [Dark](standalone-dark/preset-return.png) |
| 8 · File placement replacement | [Light](standalone-light/file-placement.png) | [Dark](standalone-dark/file-placement.png) |
| 9 · Before correction, retained 752 × 800 baseline | [Light](../standalone-light/edge-before.png) | [Dark](../standalone-dark/edge-before.png) |
| 10 · Corrected 752 × 800 stress fixture | [Light](standalone-light/stress-corrected.png) | [Dark](standalone-dark/stress-corrected.png) |
| 11 · Long Preset at 380 × 650, Extra large | [Light](standalone-light/long-preset.png) | [Dark](standalone-dark/long-preset.png) |
| 12 · Internally scrolled to Copy path | [Light](standalone-light/last-visible.png) | [Dark](standalone-dark/last-visible.png) |
| 13 · Menu at the bottom-right viewport boundary | [Light](standalone-light/corner.png) | [Dark](standalone-dark/corner.png) |
| 14 · Menu within the working Inbox dialog | [Light](standalone-light/inbox-dialog.png) | [Dark](standalone-dark/inbox-dialog.png) |
| 15–16 · Components → Menus | [Light specimen](lab-light.png) | [Dark specimen](lab-dark.png) |

## Geometry, input and accessibility

- At 1440 × 900 the ordinary Project menu measured 147.77 × 255.78 px. Its first entry measured 129.77 × 36.30 px with a 14 px/20.3 px Body font. Ordinary commands acquire no sort gutter.
- In the 752 × 800 Extra large repeated-command fixture the original 89 × 1,556 px entry client box became **550 × 143 px**. The corrected menu was 570 × 573.84 px at (178, 222.16), ending at (748, 796). The 160-character unbroken label used 117 client px vertically, with no horizontal overflow.
- At 380 × 650 the original 372 px-wide Preset composition was preserved. Restore measured 310.61 × 93.11 px and Manage 39.39 × 93.11 px. The implementation capture shows keyboard focus on Manage. At 380 × 420, End revealed the last Files action inside the menu, Home restored the first and the document scroll position stayed fixed.
- The ordinary Files anchor demonstrated the above-placement branch and the toolbar demonstrated below placement. In a separate device-input check the disposable real file row was temporarily positioned under each viewport corner. Chromium reported four trusted right-button events per scheme. At (0, 0) the menu opened at (4, 4). A coordinate-less keyboard-style event and the Context Menu key used the object anchor. The row’s original style was restored. [Light device input](standalone-light/pointer.json) · [Dark device input](standalone-dark/pointer.json)
- The focus record covers disabled skipping, all-disabled Presets, both Tab directions, native light dismissal, modal containment, resize and moving-ancestor scroll. A remounted file regained focus, a removed file fell back to Files sort, and disabled sort fell back to New folder. Eight repeated root/child cycles ended with zero menu nodes. Chromium’s document/window keydown, resize and scroll listener counts returned to their initial values. [Flow evidence](standalone-light/flows.json)
- Chromium AX exposed named menus, expanded triggers, plain menuitems, menuitemradio checkedness, separate Restore/Manage names and disabled Move up/down. Windows UI Automation independently exposed six Home MenuItem controls and the six Files RadioButton controls. Name · Ascending was selected and focused. Forced-colour emulation retained the 2 px inset ring and distinguishable mark. [AX and UI Automation](standalone-light/flows.json) · [Forced colours](standalone-light/matrix.json)
- The long real document tab exposed the complete filename and path, wrapped on keyboard focus, and retained its full AX name. The progress rating “3” carried “A few substantive advances”. Changing an icon's title altered its AX description while preserving its name, its sibling’s description, the active sort menu and focus in the separate dialog trial. Native balloon pixels, clipping, timing and Narrator speech remain unverified. [Disclosure evidence](standalone-dark/hints.json) · [Title trial](standalone-dark/trials.json)

### Effective contrast

Both densities, all three text sizes and all five Classic accents were exercised at 1440 × 900 and 380 × 650 in both schemes. The 120 combinations all met COL-10 on the effective surface. Row height ranged from 36.30 to 41.70 px, the glyph remained 16 × 16 px, and the focused row stayed visible. The table gives the lowest observed ratio in each scheme. Disabled controls and decorative boundaries retain their existing qualifications. [Complete contrast table](contrast.csv)

| Scheme | Rest text/check | Hover text/check | Held text | Focus vs menu | Focus vs hovered row |
| --- | ---: | ---: | ---: | ---: | ---: |
| Classic Light | 15.91 | 5.94 | 5.94 | 6.74 | 5.75 |
| Classic Dark | 11.17 | 6.67 | 6.67 | 6.73 | 6.21 |

### Reversible adjustment evidence

Each scheme has 24 before/during/restored records across A–J. The probes temporarily edit the authoritative loaded CSS declaration or one live title, restore it in a finally block and compare the restored measurements. Hover, held and keyboard focus use actual input. The [light records](standalone-light/trials.json) and [dark records](standalone-dark/trials.json) include original and temporary values and independent controls.

| Trial | Target and observable difference | Independent comparison |
| --- | --- | --- |
| A · Surface/foreground | Menu surface and entry ink changed | Dialog, result list, frame, shadow and geometry |
| B · Container inset | Adding 4 px increased the outer-to-row inset by 4 px | Row padding, font, ordinary command and dashboard panel |
| C · Entry spacing | Grid gap increased from 4 to 8 px | Ordinary commands, search and picker rows, dashboard panel |
| D · Hover and held | Changing each enabled menu state changed only that state | Ordinary and mode hover, native search field and contextual file selection |
| E · Focus | Checked row’s outline paint changed while retaining its 2 px/−2 px geometry and checkedness | Ordinary button, selected mode, native field and checkbox |
| F · Width/overflow | Narrower cap increased stress wrapping and internal overflow. The long Preset’s primary shrank while its management target kept its width | Dashboard, ordinary controls, dialog allocation and result bounds |
| G · Clearance | Opening the same menu at the origin moved both coordinates by exactly 10 px with a 4→14 px clearance adjustment | Row geometry, font, adjacent icon and panel |
| H · Indicator | An 8 px gap increase widened the sort menu by 8 px while every trailing slot stayed aligned | Other command icon, native checkbox, selected mode and committed sort |
| I · Compound allocation | An 8 px gap increase reduced the real long primary’s width by 8 px | Management target, accessible names, ordinary entry and Presets trigger |
| J · Supplementary title | AX description followed the temporary title, then restored exactly | Explicit name, sibling description, menu state and dialog focus |

## Source, build and verification

Work started clean in the ordinary checkout at investigation commit `a76ccc23ce82acf5bffa28419f0bbc44a8de2615`. Its only difference from shared main `a0c65aa9c2d3a63eff98d00728cf972d79214e44` was the investigation package. The starting renderer tree was `43f9add6ad5d01155ea7464077e943041766fa27`.

**Production implementation** `c88ab99d7d028f52cda39302014840ff9902196c`. **Renderer tree** `966a98bc4990b77aa4d1f9d800493f2983b938ad`. Production changes are confined to the renderer. The same commit updates the existing lab, affected test locators, the registry, architecture and manual guide. See the [release manifest](verification/release.json) for the exact changed production paths and asset hashes.

The release fixtures ran Electron 45.4.1 from the ordinary project’s node_modules against its build/app. The everyday launcher was `C:\Users\El_Baraka 2025\OneDrive\Obsidian Notes\Work\Itacan\Open Itacan.cmd`. Three distinct launcher PIDs exercised sample onboarding, choosing an existing disposable library and reopening it. Each opened Inbox sort and exposed the committed check, accurate expanded state and Escape focus return. Each also exercised an equal-width modal footer. The launcher verified the ordinary executable, checkout and isolated profile. Its served JS/CSS/HTML hashes and all 326 build files matched the independent production build. [Launcher sessions and JSON checks](verification/launcher.json)

| Verification | Result |
| --- | --- |
| Production build and domain/foundation | Build passed. All 34 tests passed using the canonical Windows temp path. [Build](verification/build.txt) · [Domain/foundation](verification/candidate-domain.txt) |
| Laboratory appearance and Menus specimen | All 120 existing lab combinations passed. Both production-backed Menus specimens passed keyboard entry, child return, disabled skip, sequential dismissal, committed sort, internal scroll and resize. [Lab matrix](verification/candidate-lab.txt) · [Specimen](verification/lab-specimen.json) |
| Production menu, focus, contrast and ownership | Both Classic schemes passed the flow, pointer, matrix, reversible and hints scenarios. All five saved scenario identities and launcher sessions match the release asset hashes. [Release manifest](verification/release.json) |
| Typography, spacing, boundaries, icons and buttons | Passed the existing targeted production checks. The measured footer, bottom-bar, contrast and confirmation relationships agreed with Phase 4F in both schemes. [Typography](verification/typography.txt) · [Spacing](verification/spacing.txt) · [Boundaries](verification/boundaries.txt) · [Icons](verification/icons.txt) · [Buttons](verification/button-comparison.json) |
| Appearance, inputs and selection | Persisted appearance and document width passed. Native checkbox, native field, connected-search result, pressed mode, file-selection and dialog comparisons passed in the reversible checks. [Appearance](verification/appearance.txt) · [Independent comparisons](standalone-light/trials.json) |
| Presets and desktop workflows | The deterministic save, duplicate-submission, failed-write retry and reopening regression passed. The desktop suite exercised Files, Inbox, Presets, dialogs and document operations before reaching the known scoped-search timeout. Commitment, recovery/search and two-pane manuscript tests passed separately. [Preset regression](verification/candidate-preset.txt) · [Desktop result](verification/candidate-desktop.txt) · [Commitments](verification/commitments.txt) · [Recovery](verification/recovery.txt) · [Manuscript](verification/manuscript.txt) |

### First attempts and remaining limitations

The first resize flow exposed a real interaction between viewport reflow and a browser-generated ancestor scroll. The helper now remeasures during that reflow. The passing production flow still confirms that an ordinary owning-panel scroll dismisses the menu. The desktop test’s initial saved-Preset selectors used the former names. They now exercise the approved Restore names and radio roles. The full run still stops waiting for the historical scoped-search result containing “Undo after remount”. Historical navigation-position, scoped-search, navigation-close and intermittent Project-card reordering issues retain their previous non-blocking status.

The domain suite’s injected-writer fixture timed out using Windows’ short temp-path spelling and passed with the canonical path. The earlier icon-hover and button-hold runs each missed a pointer state and passed on isolated reruns with the same assertions. Other retained attempts cover asynchronous Inbox persistence, the release identity probe during a concurrent launcher rebuild, comparing trials with different input modalities, supplying an actual pointer button in the clearance fixture, and a Windows UIA query correction. The passing release runs use the committed source and preserve the original requirements. [Verification transcripts](verification/)

Guarded Windows Narrator attempts started the reader. The first foreground guard and subsequent expected-focus guard prevented sending input to an unintended target. Reader-driven navigation and spoken wording remain unverified. The first cleanup attempt encountered the reader’s protected-process permissions. A separate process check confirmed that both fixture reader PIDs had exited. [Guard record](verification/reader.json) · [Cleanup confirmation](verification/reader-cleanup.json)

### Reproducing the focused checks

From the ordinary Itacan project directory, run `npm run build`, then `python docs/phase-4i/implementation-review/review.py SCENARIO` for flows, corners, matrix, trials and hints. Run the reader scenario separately on an interactive Windows desktop. `node docs/phase-4i/implementation-review/lab.mjs` exercises the lab specimen. Run `python docs/phase-4i/implementation-review/launcher.py` separately so its ordinary rebuild cannot overlap release capture. `python docs/phase-4i/implementation-review/summarize.py` verifies saved identities and measurements and assembles the matched state sheet. The earlier investigation, baseline measurements and captures remain available in the [investigation directory](../README.md).
