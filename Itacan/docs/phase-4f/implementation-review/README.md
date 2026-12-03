# Phase 4F button implementation review

**Product visual review is pending.** Product approved BUTTON-01 through BUTTON-08 and the eight decisions on 3 December 2026. Decision 5 supersedes the original intrinsic-footer recommendation. Modal footer peers now take the largest intrinsic width in their own group. Task and Inbox deletion entries use warning ink. Final confirmation retains the Classic danger pair. The baseline is the isolated investigation build at `f16b40f`. [Final registry](../../ui-conventions.md#approved-buttons) · [Manual adjustment guide](../../ui.md#adjust-buttons) · [Architecture](../../design-system.md#button-ownership) · [Historical recommendations](../decisions-and-migration.md)

![Native scale comparison of the original Task footer and the equal-width implementation](footer-comparison.png)

## Product decisions

| Decision | Implemented disposition |
| --- | --- |
| 1 · Appearance and purpose | Ordinary, quiet and primary are the three prominence levels. Destructive entry and final destructive confirmation cover the two evidenced stages. All five use the native button family. |
| 2 · Destructive entry | Delete task and Inbox Delete inherit the ordinary surface and edge, with `--destructive-entry-foreground` mapped to `--error`. Hover and hold preserve the warning foreground on tint. |
| 3 · Momentary press | Ordinary and quiet commands use tint/accent-text on native activation. Primary and final danger use their existing hover fills when held. Persistent selection has a separate selector. |
| 4 · Footer hierarchy | Save, Create and Send are principal in their respective decisions. Cancel and the embedded property Apply are ordinary. The final destructive commit is filled. Safe focus opens on Cancel. |
| 5 · Width, revised | Each modal footer peer group takes the width of its largest intrinsic action. One action fits its content. Quick Add keeps a separate leading Clear, its independently equal destination tiles and its full-width file command. |
| 6 · Header paint | Dashboard Add task, New project, New note, New folder and file sort keep their existing surfaces. |
| 7 · Header composition | Dashboard creation retains labels. The three separately named Files tools retain their icon-only composition and individual operations. |
| 8 · Specialized dimensions | Ordinary and compact commands retain 36/24 px floors. Dashboard routes use a 33 px floor, document tools 28 px, dialog close 28×28, tab close 24×24, rail toggle 26×26 and file tools 41×36. The capture file action and tiles retain 44/66 px floors. |

## Construction and migration

The native factory owns element construction, optional decorative SVG and activation. Features choose the operation, accessible name, appearance and size. The dialog maps action intent, holds the form inert during an asynchronous commit and focuses the safe choice on destructive confirmation. A nested confirmation could previously leave focus on the document body when the originating form was inert. If the dialog stays open and focus has fallen to the body, it now restores the initiating control once the form becomes available. The retained Preset regression checks persistence, renderer installation, duplicate submission, failure and retry. [Factory](../../../renderer/ui/elements.js) · [Dialog](../../../renderer/ui/dialog.js) · [Preset test](../../../test/preset-save.desktop.mjs)

Shared rules own ordinary ink/surface/edge, transparent quiet paint, the accent-fill/on-accent primary pair, the local entry-ink mapping and the danger/on-danger confirmation pair. The old combined quiet/icon paint rule, combined hover/pressed-selection selector and dialog-specific danger paint/focus rules have been replaced. Rail and dialog dismiss explicitly combine quiet appearance with icon geometry. The Inbox keyboard handler keeps its existing Delete marker. Active Oath has a domain-specific mapping to its established colours. [Shared rules](../../../renderer/ui/shared.css) · [Oath](../../../renderer/oath/oath.css) · [Inbox](../../../renderer/capture/inbox.js)

## Footer geometry

Widths below are CSS pixels at 1440×900, Comfortable, Standard, theme-default accent. Each peer was also measured with its own max-content inline size to identify the intrinsic requirement independently. At normal dimensions all sampled peers matched the largest requirement within 1 px in both Classic themes, both densities, all three text sizes and both accent settings. [Classic Light measurements](implemented/light/measurements.json) · [Classic Dark measurements](implemented/dark/measurements.json)

| Window and action order | Investigation widths | Implemented widths |
| --- | --- | --- |
| Task · Delete task / Cancel / Save | 99.55 / 72.88 / 61.27 | 99.55 each |
| New project · Cancel / Create | 72.88 / 72.00 | 72.88 each |
| Task confirmation · Cancel / Delete | 72.88 / 72.06 | 72.88 each |
| Settings · Restore defaults / Cancel / Save settings | 129.13 / 72.88 / 111.17 | 129.13 each |
| Progress Report · Cancel / Save progress | 72.88 / 115.78 | 115.78 each |
| Plan picker · Cancel / Add selected (0) | 72.88 / 129.69 | 129.69 each |
| Roadmap phase and Preset · Cancel / Save | 72.88 / 61.27 | 72.88 each |
| Plan · Done | 65.59 | 65.59 |
| Quick Add with files · Clear / Add files to… / Send to Inbox | 63.98 / 112.30 / 116.22 | 63.98 leading, 116.22 each trailing |

The Task peer width grows from 99.55 to 108.28 to 117.00 px across Standard, Large and Extra large. Temporarily changing Save to “Save edited task” gave all three peers 129.83 px at Standard. The group aligns at the trailing edge with 16 px inline button padding, an 8/6 px Comfortable/Compact peer gap and the existing separator clearance. At 340×620 with Extra large text the three 117 px actions stack in order, and all their centres are hit-testable. The body had 140 px of independent scroll range and the footer stayed in place. The underlying dashboard has its own existing viewport scrollbars at this stress size. [Narrow example](implemented/dark/task-narrow.png) · [Old measurements](before/dark/measurements.json)

The max-content grid shares equal fractional tracks, capped by its container. Labels can wrap as space contracts. The group switches to rows at 18em for three or more controls and at 12em for any group. Quick Add Clear sits in its existing leading position. Its trailing group can contain either Send alone or both Add files and Send. The destination tiles measured 166.66–166.67×66 px and the full-width file action 516×44 px. Route, strip, header and clickable object allocations keep their feature owners. [Quick Add](../../../renderer/capture/capture.js) · [Destination layout](../../../renderer/capture/capture.css)

## Matched visual evidence

Captures use the same synthetic Field station library, fixed clock, 1× device scale, offline renderer and desktop viewport on both builds. Extra large and narrow captures use the same preference and viewport on each side. Laboratory captures show the actual Components specimen. Native-scale details are crops of the referenced renders. [Footer comparison](footer-comparison.png) · [Interaction comparison](interaction-comparison.png) · [Production details used by the lab](button-consumers.png)

| View | Investigation build | Implemented |
| --- | --- | --- |
| Classic Dark Home | [Before](before/dark/home.png) | [After](implemented/dark/home.png) |
| Classic Light Home | [Before](before/light/home.png) | [After](implemented/light/home.png) |
| Project workspace and Files tools | [Before](before/dark/project.png) | [After](implemented/dark/project.png) |
| Task editor | [Before](before/light/task.png) | [After](implemented/light/task.png) |
| Expanded Task property and local Apply | [Before](before/dark/task-property.png) | [After](implemented/dark/task-property.png) |
| New project | [Before](before/light/creation.png) | [After](implemented/light/creation.png) |
| Classic Dark destructive confirmation | [Before](before/dark/confirmation.png) | [After](implemented/dark/confirmation.png) |
| Classic Light destructive confirmation | [Before](before/light/confirmation.png) | [After](implemented/light/confirmation.png) |
| Quick Add | [Before](before/dark/quick-add.png) | [After](implemented/dark/quick-add.png) |
| Settings | [Before](before/light/settings.png) | [After](implemented/light/settings.png) |
| Extra large Task | [Before](before/light/task-extra-large.png) | [After](implemented/light/task-extra-large.png) |
| Narrow Task | [Before](before/dark/task-narrow.png) | [After](implemented/dark/task-narrow.png) |
| Classic Light laboratory | [Before](before/light/laboratory.png) | [After](implemented/light/laboratory.png) |
| Classic Dark laboratory | [Before](before/dark/laboratory.png) | [After](implemented/dark/laboratory.png) |

## Reversible adjustments

The production driver edits one authoritative declaration in the loaded production stylesheet, measures actual elements, and restores the original declaration in a `finally` block. Each record includes selector, owner, original and temporary mapping, named comparison controls, before/during/after computed values and restoration. All 24 trials per theme restored their initial measurements. A–H use shared.css, I uses capture.css, and J is measured throughout. [Trial implementation](../../../test/button-trials.mjs) · [Production driver](../../../test/button-review.mjs) · [Light records](implemented/light/measurements.json) · [Dark records](implemented/dark/measurements.json)

| Trial | Edit | Rendered result |
| --- | --- | --- |
| A · Ordinary | Ordinary background from button to tint | Both Cancels and the inherited Delete task surface changed. Quiet dismiss, Save and final Delete kept their paint. |
| B · Quiet | Transparent background to button surface | Dismiss and a quiet task-title command changed. The 41×36 file tool, Add task and Save kept their paint and dimensions. |
| C · Primary | Primary resting fill to danger, then independently its hover mapping to danger-hover | Task Save, project Create and preset Save responded. The document link, selected object and active Oath retained their paint. |
| D · Destructive entry | Local error-ink mapping to accent-text | Delete task and Inbox Delete responded. Entry contrast before/during/after was 7.18 / 6.95 / 7.18 in Light and 7.48 / 6.47 / 7.48 in Dark. Cancel, final deletion, ordinary Plan Remove and a displayed Preset validation error kept their paint. |
| E · Final confirmation | Final danger fill to danger-hover | Task and Inbox final confirmations responded while ordinary, primary and entry paint stayed stable. Cancelling preserved the synthetic task. Committing Inbox Remove by keyboard removed one synthetic row. |
| F · Momentary activation | Held surface from tint to button | Both pointer and Space holds on Add task responded. The selected Home control retained its paint and pressed state. Native release and Enter opened a single editor. |
| G · Disabled | Shared opacity from 0.5 to 0.72 | Disabled Next year, Send and the destination command changed opacity. Enabled controls retained their paint. Disabled Send could not submit. |
| H · Footer group | Equal fractional columns to max-content | Task and confirmation short commands returned to intrinsic widths. The widest peer, other sampled buttons and Quick Add tiles kept their dimensions. |
| I · Destination grid | Three equal columns to 2fr / 1fr / 1fr | The tiles measured 250 / 125 / 125 px. Heights, glyphs, footer actions and the 516 px file button stayed stable. |
| J · Geometry | Measured for every edit | Recorded target, command height, font, padding, icon-label and peer gaps, border, radius, focus geometry, SVG viewport and stroke. Paint trials preserved geometry. Width trials changed only the intended widths. |

## Contrast, semantics and regression results

Ratios use measured effective backgrounds, including the floating surface behind a transparent dismiss button. The ordinary icon-label command and dismiss glyph inherit currentColor. The focus indicator measured 2 px with a −2 px offset when visible. The table reports representative production checks under COL-10. Disabled opacity and decorative edges have separate contracts. [Rendered states and accessibility trees](implemented/light/measurements.json) · [Dark states](implemented/dark/measurements.json) · [Full theme contrast matrix](results/contrast.json)

| Rendered relationship | Classic Light | Classic Dark |
| --- | ---: | ---: |
| Ordinary resting ink | 15.91 | 10.00 |
| Quiet dismiss glyph at rest | 15.91 | 11.17 |
| Ordinary hover/hold ink | 5.94 | 6.67 |
| Focus ring on ordinary hover/hold | 5.75 | 6.21 |
| Destructive entry resting | 7.18 | 7.48 |
| Destructive entry hovering/held | 6.13 | 7.71 |
| Primary focus ink/ring at rest | 4.79 | 4.79 |
| Primary focus ink/ring on hover/hold | 5.81 | 4.59 |
| Final confirmation focus ink/ring at rest | 7.22 | 9.74 |
| Final confirmation focus ink/ring on hover/hold | 9.54 | 11.37 |

The production probe verified native pointer, Space and Enter activation, focus plus hover/hold, safe Cancel focus, focus return, disabled controls, persistent selection and actual accessible button names/states. Blue-accent entry checks also passed. The laboratory calls the production dialog for deletion and for unequal-length footer labels. The Save observations example uses the existing pending guard. Forest schemes remain lab-only. [Laboratory interactions](results/lab-buttons-delivery.txt) · [Deterministic Preset regression](results/preset-save-final.txt)

| Verification | Result |
| --- | --- |
| Production build and domain/foundation | Production bundle built. All 34 tests passed, including bundle isolation. [Build](results/build-final.txt) · [Domain/foundation](results/domain-foundation-final.txt) |
| Laboratory appearance and contrast | 120 appearance combinations passed. The lab compared 10 freshly measured production snapshots. The ten snapshots and all 20 theme/accent contrast records matched the Phase 4E references exactly. [Matrix run](results/lab-matrix-delivery.txt) · [Production snapshots](results/production-appearance.json) |
| Typography, spacing and sizes | Both typography reports matched Phase 4E exactly. Dashboard and modal geometry matched apart from generated split-pane identifiers. [Spacing](results/spacing-final.txt) · [Typography](results/typography-light-type.json) · [Field-level comparison](results/regression-comparison.json) |
| Boundaries, focus and icons | Boundary differences were confined to authorized footer widths, horizontal positions and the semantic class of the final confirmation. Reversible boundary adjustments matched exactly. Icon verification passed 28 production observations and 12 preference combinations per theme plus 28 reversible checks in Dark. [Boundaries](results/final-boundaries-dark-keyboard.json) · [Icon run](results/icons-final.txt) |
| Production button assertions | 125 implemented footer observations per theme, 24 trials and 19 state/focus records per theme. The historical build ran through the same screen sequence. [Implemented](results/buttons-delivery.txt) · [Historical build](results/buttons-before-delivery.txt) |
| Desktop workflows | Main offline workflows, restart, Project roadmap and Oath passed. The deterministic Preset persistence, duplicate-submission and failure/retry test passed. [Desktop](results/desktop-final.txt) · [Commitments](results/commitments.txt) · [Preset](results/preset-save-final.txt) |

The Windows PowerShell execution policy blocked the npm.ps1 launcher on one rebuild. The npm.cmd launcher completed the same build. The first new trial-runner pass requested the CSSOM longhand for a variable-backed background shorthand. The browser exposed the authored shorthand. The verifier now edits that declaration directly and measures the resulting paint. A separate appearance-persistence run recorded 600 px on the first read after selecting Wide (expected 900 px). The unchanged suite passed on repetition and on the investigation renderer. The cause of the one-off result is unconfirmed. [Trial first run](results/buttons-1.txt) · [Appearance first run](results/production-appearance.txt) · [Unchanged rerun](results/production-appearance-repeat.txt) · [Investigation renderer](results/appearance-original-renderer.txt)

The isolated laboratory host rejected a verifier-requested page reload. The capture driver now launches a fresh temporary profile per theme, which also gives both matched specimens the same initial status. [Rejected reload](results/lab-buttons-final.txt) · [Final specimen check](results/lab-buttons-delivery.txt)

## Reproduction and limits

Run from `Itacan/` with the repository’s installed dependencies. Build with `npm run build`, then run `node docs/baselines/0.4.0-internal.1/capture.mjs docs/phase-4f/implementation-review --buttons`. For before captures, set `ITACAN_BUTTON_APP` to an isolated build of `f16b40f`. Run `python docs/phase-4f/implementation-review/sheets.py` to crop the native-scale sheets. The sheet generator uses Pillow. Run `node test/button-lab-review.mjs` for current lab captures. Its `--before` mode expects a lab bundle built from the same investigation revision at `build/phase-4f-lab-before`.

Visual acceptance belongs to product. Accessibility evidence covers the measured controls, states, themes and platform. Historical prototype group widths, filled selection, inputs, connected search, menus, tooltips, navigation and panel/header anatomy retain their existing decisions and future phase ownership. The change is confined to the isolated Phase 4F branch.
