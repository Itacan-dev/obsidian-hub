# Implementation and rendering audit

## What the reference actually draws

Two new runs used installed **Obsidian 1.15.1**, the existing offscreen Electron 39.8.3 test host, Hub 1.1.0 and Dataview 0.5.68. Both had their own synthetic vault, profile, 1440 × 940 viewport, 16 px preferred text and zoom 1. The host verified the vault path and compared the production bundle, styles, manifest, Dataview and both dashboard source pairs against the originals. No theme overrides were injected. [Light measurements](hub-light/observations.json) · [Dark measurements](hub-dark/observations.json) · [Host identities](hub-dark/host-native.json)

| Owner | What it supplies |
|---|---|
| Installed Obsidian `app.css`, checkbox rules in `obsidian-1.15.1.asar` | Native semantics with `appearance:none`. Body size follows preferred text. Dialog default uses the UI font size. The face is 16 × 16 here, 4 px radius, 1 px solid edge, no inner padding. Base end margin 6 px. Open centre transparent. Checked fill and border match. A full-size `::after` at −1 px on both axes paints the marker using an SVG mask at 65%, positioned at 52% on each axis. |
| Hub plugin `lib/ui/task-card.js` 11–24, 152–177, `task-live-form.js` 93–94, `styles.css` 766–906, 1190–1205 | Real task inputs or decorative placeholders as appropriate. Step labels contain real inputs with 50% radius. Hub sets the rows, margins, line heights, guide and disclosure. The live form copies the body size. A separate 18 px compact form rule is not the measured editor. |
| Hub palettes, plugin `styles.css` 49–108, 172–176 and `lib/ui/color-system.js`, `color-palettes.js` | Host variables connect to accent and marker colours. Dark aliases include the dark marker. Curated palettes can supply their own marker. The reference hues are evidence, not replacements for the approved Classic palette. |
| Other Hub owners | `plan-list.js` 24–36 and `styles.css` 5116–19, 5239, 5594 separate live, disabled snapshot and decorative picker use. Oath selection and acknowledgment, Oath preferences and milestone achievement have their own meanings. Oath disabled overrides are local at 3197–3214. Some Atlas checks even request browser paint at 4819. Host Markdown preview and editor use list-specific offsets. These are poor global spacing defaults. |

| Captured state | Light | Dark |
|---|---|---|
| Panel / open edge | #f6f6f6 / #ababab | #282828 / #666666 |
| Open hover, held and keyboard-focus edge | #5c5c5c | #b3b3b3 |
| Keyboard focus shadow, 2 px outside | #bdbdbd | #555555 |
| Checked face / tick | #9873f7 / #ffffff | #8a5cf5 / #1c1c1c |
| Checked step hover | #a68af9 | #a68af9 |

The parent stayed transparent under press. The host changes the checked hover fill and has no separate checked press fill. Its shadow transition is 150 ms. Host `[disabled=true]` suppresses pointer events, with feature-specific disabling, opacity and guards elsewhere. Hub’s task operation can temporarily disable real checks. No global mixed task behaviour follows from the host’s optional indeterminate dash. Current runs observed hover, held open, keyboard focus and checked states. Disabled and mixed rules here come from source.

**Keep the shapes and clear interior contrast.** The reference idle edge is only about 2.12:1 / 2.57:1 against its panel and its shadow about 1.74:1 / 1.98:1. The tick gives about 3.43:1 / 4.00:1. Copying these values would weaken Itacan’s role-based contrast goals.

## Geometry and causes

Positions below use CSS pixels from the relevant row’s left edge. They describe the visible face or SVG viewport separately from the clickable target. The text coordinate is the track start. A button or textarea can add inset.

| Row | Parent left / title | Step left / text | What sets the position |
|---|---|---|---|
| Hub compact and live editor | 12 / 40 | 32 / 56 | 16 px face, 12 px after parent, 8 px after child. Parent centre, 28 px disclosure and 1 px guide at x20. Child centre at x40. |
| Hub expanded | 11 / 35 | 55 / 79 | Step list nests inside the copy. The full card overrides parent top margin at `styles.css` 4380. |
| Standalone dashboard, rail, expanded and live Plan | 12 / 40 | 32 / 60 | 8 px initial inset, 24 px target and 8 px column gap. Title text range starts at x41 due to the transparent button edge. Step target starts at x28. Lucide ink is inset further. |
| Standalone Add/Edit | 12 / about 41 | 60 / about 89 | Step starts with a reserved 24 px reorder command and 4 px gap. The text field begins at x84 and adds border and padding. Parent textarea starts at x36 with a negative outer inset to align its text. Removal has its own end slot. |

A regular Hub parent on a row with a location starts 16 px from the row top. Its title starts at 8 and has an 18.156 px line. The box centre sits **6.92 px below** the first line centre. The more specific Hub grid wins over older 2 px declarations in Home and Project CSS. Without a location the subgrid can centre the parent, as in the retained [Resource measurement](../../tasks-refinement/prototype/light/observations.json). Expanded uses a 3 px offset and 17.47 px leading, giving about +2.27 px. The step’s 2 px margin puts it about +1.27 px below the first line centre even when wrapped. The [19 px Hub run](../../tasks-refinement/prototype/light-large/observations.json) shows a 19 px parent in a fixed track. Its gap shrinks. Neither the baseline drift nor that scaling should be copied by accident.

**Standalone measurements.** Positive values put the face below the text. Ordinary DOM figures compare the face centre with the first text Range rectangle, a proxy for glyph layout. Textarea figures use border + padding + half computed line height. A Range and a line box are different measures. Fractional values explain the cause, not a demand for fractional optical perfection.

| Sample | Current delta | Isolated trial | Interpretation |
|---|---:|---:|---|
| Single-line task, Standard | +0.66 | +0.66 | The approved parent track works here. |
| Executing step, Standard | +1.50 | +0.94 | Fixed 2 px support padding versus a 24 px target. Balance the first line without adding row padding. |
| Two-line draft step, Standard / Large / Extra large | +9.42 / +10.68 / +11.94 | within 0.02 of zero at all three | The grid centres the control over the entire auto-growing textarea. Every extra line adds half a line of drift. |
| Wrapped parent in a 300 px desk rail, Standard / Large / Extra large | +1.50 / +0.50 / −1.50 | +1.50 / +1.00 / +0.34 | 235 px row. Title wraps while the 24 px control stays fixed. Scale the offset with actual leading. |
| Settings with one description line | +11.06 | +0.66 | A centred grid item follows the height of the entire copy block. Align to the title in two-column layout. |
| All day | +0.59 | +0.59 | Short reverse-flex label works at this size. |
| Live Preview checked / open | +1.56 / +0.41 | +0.41 / +0.41 | A font tick changes the inline-flex baseline. A common inline box and inset vector remove the difference. |

Draft card heights stayed 235.56 / 249.05 / 264.25 px across the three pairs. The Standard narrow row changed by 0.016 CSS px from subpixel rounding. The controls remained 24 × 24. A 170 px minimum rail in Extra large left a 105 px row. Its title deliberately stacks, so a centre comparison there would be misleading. The minimum-width capture includes the viewport clipping of this tall scrolling row.

## Standalone control inventory

The [scan index](sources.json) fingerprints 148 authored JS, CSS and HTML files across renderer, main, contracts, scripts and the design lab. It records candidate lines in 39 files. Search included literal and dynamic inputs, factory calls, task rows, checked properties, glyphs, roles, pressed states, synthetic markers and CSS. The table follows the callers beyond those hits. Paths below are relative to `Itacan/renderer` unless stated. Generated bundles and test fixtures are not new product surfaces.

### Native controls

| Surface and purpose | Owner, presentation and alignment | States and interaction |
|---|---|---|
| All native targets | [ui/field.js](../../../renderer/ui/field.js) 4–22, [ui/shared.css](../../../renderer/ui/shared.css) 7–9, 77–79, 214–221, 453. `checkTarget` returns a label or a span inside a label. Centred inline grid, 24 px, zero input margin. Native accent uses `--accent-fill`. | Browser draws default, hover, press, disabled and tick. Native Tab and Space. Focus transfers visually to a 2 px target outline at −2 px. Common dialog submission can make the form inert. |
| Home Tasks, full Project and Resource Tasks, grouped, scheduled, completed and expanded | `home/home.js:276`, `workspace/workspace.js:369–375`, [tasks/tasks.js](../../../renderer/tasks/tasks.js) 11–60, 121–240. Same row and collection. Expanded maximum 880 px. 6/4 px vertical list padding by density. | Completion and reopening write immediately. A pending action sets busy on the row, ARIA-disabled on inputs and prevents repeat clicks across copies. Error restores actual state. Regrouping and replacement must retain logical focus. |
| Document Desk Tasks, normal and vertically expanded | `workspace/desk.js:170–176`, `workspace/rail-panels.js:32–80`, `workspace/desk.css:138–142`. Same compact controls. Local panel switching hides the other panel. | Same completion and step semantics. Preserve filter, selected workspace, switch strip, browsing position, widths and scroll. Dates move below 20rem and title below 10rem of local content. |
| Parent completion | [tasks/task-face.js](../../../renderer/tasks/task-face.js) 38–42, 131–135 and [tasks/tasks.css](../../../renderer/tasks/tasks.css) 1–69. A 16 px native square in a 24 px label beside a separate title button. Top-aligned flex or responsive grid. | Named Complete/Reopen checkbox. Completed title becomes muted and struck. The title still edits. Metadata and date may grow independently. There is no automatic parent completion, cascade or mixed state. |
| Executing steps | Same face 137–164 and task CSS 95–124. A full-target transparent native input, two decorative SVG siblings, enclosing text label. Support type 13/18.85 at Standard. | Checked swaps `taskStepOpen` for `taskStepDone`. Open is muted. Hover and checked use accent text. No distinct authored pressed fill. Strike follows the individual step. Forced colours currently change strokes. Label activates once. |
| Add/Edit task and indirect launches | `tasks/task-editor.js:115–195`, task CSS 145–173. Same parent and step visuals. Four-track step grid. Native textareas with content sizing. Handles and removal retain space on fine pointers. | Checkboxes edit the draft only. Adjacent fields edit text. Save/Add commits, Cancel discards. Preserve reordering, validation, protections and capture resolution. Entry routes include Calendar, Inbox, search, Settings history, Progress evidence, Plan and Planner. |
| Active Plan and older undated edit path | `plan/plan.js:26–51,170–201,244–268`. Eligible live tasks call the shared row. Compact Plan suppresses steps, dates and description. Expanded supports full steps. One collection rail. | Immediate execution and the same pending guard as Tasks. Missing, restricted, historical or non-executing entries fall through to passive identities or text. |
| Earlier active Oath task list | `oath/oath.js:138–172,288–295`, `oath/oath.css:10–11`. Intrinsic square in a shared 24 px target. Baseline flex, 8 px gap, whole label. | Missing and scheduled tasks disabled. Disable during write, restore after failure. The current plan-time Oath uses a different dialog. See `main/work-format.cjs:73–81`, `main/work.cjs:316–323`. Earlier path audited from source. |
| Calendar Add/Edit event | `calendar/event-editor.js:71–113,150–162`, `event-editor.css:5–8`. All day is a shared field with 13 px native face here. Reverse flex places the target before text, centred, 8 px gap. | Draft choice switches timed and civil-date fields. Save, Cancel and eligibility remain local. Read-only event detail omits it. |
| Settings → Files & Data | `settings/settings.js:126–185,302–306`, `settings.css:31–55`. Show preview in expanded Files is the only boolean rendered as a checkbox. 13 px here. Associated label, described help, trailing target, 12/8 px grid gap. At ≤25em the control stacks below. | Queued immediate preference save, retry, reset and latest-value reconciliation. The local music choice is a select. Leave adjacent controls and the stacked order intact. |
| Dormant Roadmap and workspace Plan | `plan/project.js:15–32,36–83`, `plan/plan.css:22`. Phase membership and Milestone achieved use ordinary native targets in stacked field labels with 8 px gap. Linked tasks use the shared executing row. | Membership mutates a draft set. Achievement is submitted on Save. No current production importer of these exports was found. Do not reconnect them during visual work. |
| Developer-only examples | `test/design-lab/lab.js:257–258` Fields, `choices.js:21–27` width constraint, `boundaries.js:18–20` manually built target, `icons.js:8–10` bare overlay option. | Ordinary demo values, width and overlay toggles. Align reference examples with production if approved. Keep the testing controls out of the product inventory. |

### Passive representations and other selection mechanisms

| Surface | Findings and boundary |
|---|---|
| Plan and Oath task identity | [plan/plan-card.js](../../../renderer/plan/plan-card.js) 70–132 and `plan/plan.css:64–72` build an aria-hidden 1em span, 1 px current-colour border, 2 px corners, .2em top offset, 8 px gap. A literal ✓ indicates done. Unknown and open share an empty outline. Captured 14 px in cards and picker. Completed state can be a snapshot. |
| Planner creation, editing and review, history, Add to Plan, Oath setup and review | `plan/planner.js:205–218`, `plan/picker.js:77–104,127–131`, `plan/plan.js:40–52,238`, `oath/oath.js:38,85`. A row button opens a source or changes selection via `aria-pressed`. Selected rows use tint and an inset accent edge. Already included choices can be disabled. Add filters completed tasks. Review may be plain content. Inspect accessible descriptions when an explicit button label could hide descendant status. Current timed Oath detail has no task checkbox. |
| Live Preview | [document/live-preview.js](../../../renderer/document/live-preview.js) 143–155, `live-widgets.js:15–26,93–102`, `document.css:106–119`. Only a leading parsed task marker becomes a span. Checked x or X produces ✓ on panel fill. .92em, 1.5 px declared muted edge, 3 px corners, −.08em vertical alignment, semibold ink. Spacing comes from source whitespace, indentation and CodeMirror. An ordered number remains. Mouse down places the caret or extends selection. No checkbox role or independent tab stop. |
| Edit, selected Live Preview source and Read | `document/document.js:12–16,97–113,146–162`, `editor.js:10–33`, `preview.js:6–8,35–50`. Edit and active source expose literal syntax. Read uses markdown-it with raw HTML disabled and no checklist renderer. The list retains literal brackets. No native input to restyle. |
| Stored attachments, expanded Files, Progress and media | `capture/presentation.js:53` and `progress/report.js:204–231` reuse rendered Markdown for stored notes and saved reflections. Expanded Files preview uses a preformatted excerpt. Imported files are copied. PDF uses canvas and text layers. No checkbox-bearing form layer or CodeMirror checkbox panel was identified in the shipped configuration. |
| Progress reporting and history | `progress/report.js:85–99` uses score commands with an unset path. `report-card.js:73–86` uses a task evidence symbol and may open Edit. Heatmap dates and review state are not completion inputs. |
| Other checks and toggles | `ui/menu.js:151–155` emits menuitemradio for document mode, sort, Inbox filters and workspace choices. `ui/choice.js:4–38` uses pressed buttons. Checkmarks for configured task properties, Plan finished and Oath ending describe state. Tabs, track choices, file selection, destination options, Inbox selection, dates, disclosure chevrons, importance stripes and relevance dots retain their own meanings. The tree’s `checkTarget` validates a drop target. No extra production ARIA checkbox, native radio, switch or mixed-state implementation was found. |

The most consequential duplication is the combination of native painting, the task-specific Lucide swap, the Plan text tick and the editor text tick. A global `input[type=checkbox]` rule misses both inert representations and the visible step. Changing `.icon` globally would change many unrelated symbols.
