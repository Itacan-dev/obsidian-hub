# Global checkbox implementation review

[Approved decisions and baseline](../approval.md) · [Original comparison](../investigation/Review.html) · [Manual guide](../../ui.md#adjust-checkboxes)

**14 December 2026 · [Open the offline implementation review](Review.html).** Local candidate on `implementation/global-checkboxes`. Final acceptance and publication are pending. The 139 pre-existing Workspaces paths were checked separately from these changes. The implementation uses the approved exceptions only. No dormant route, new preference or storage change was introduced.

## Batch 5 · Integrated review

The [gallery check](verify.mjs) opens all 11 views at 390 and 1440 px, checks both theme choices and navigation, decodes the rendered images, validates 84 local links and verifies the 12 retained reports. Run `node docs/checkboxes/verification/verify.mjs` to inspect the saved evidence without changing display settings or starting Narrator.

| Area | Result |
|---|---|
| [Colour and adjustment matrix](matrix/matrix.json) | 60 combinations of the two Classic themes, five accent choices, three text sizes and two densities. Ordinary and reduced motion were represented. Lowest tick contrast was 4.589 to 1 at rest or on hover. The lowest neutral, checked perimeter or focus contrast was 3.027 to 1 across paper, panel, card, field, floating, tint and hovered row. Measured CSS values separately from solid interior and tick pixels in real captures. |
| Code adjustments | Changed and restored size, tick viewport and stroke, corner radius and focus width. The circle retained its shape. The two real themes expose default, Forest, Blue, Plum and Amber. The near-black, midtone and near-white tests supplied contrasting role pairs and a local edge directly in the fixture. They exercise future theme inputs only. |
| [Input and preferences](interaction/interaction.json) | Touch emulation tapped both targets 2 px from their corners. Enter inserted a newline. Cancel left task data unchanged. The preference stacked at 25em and sat adjacent at 25em + 1 px. A rejected write [rolled back](interaction/settings-rollback.png). Retry, restore defaults, a separate Files override and restart passed. |
| Reorder | The original [dragged source](interaction/drag-before.png) applied .55 opacity to the row. The [corrected capture](interaction/drag.png) measures 1 on the row and face and .55 on the handle and text. The check uses the real dragstart listener, with pointer drop and keyboard reorder separately exercised in Batch 3. |
| [Windows display](windows/display.json) | The actual display scale was 100%. Electron zoom at [100%](windows/zoom-100.png), [125%](windows/zoom-125.png), [150%](windows/zoom-150.png) and [200%](windows/zoom-200.png) retained the 24 CSS px targets and both marks. The first locator crop missed the zoomed target. Native window captures use zoom-adjusted coordinates. |
| [Windows forced colours](windows/contrast.json) | Real Windows High Contrast was active in Electron and the renderer. Removed Playwright’s default override. Windows supplied cyan Highlight and dark HighlightText, a white open edge and a GrayText disabled perimeter. Both shapes passed pixel checks. [Keyboard focus](windows/system-focus.png) and [disabled step and guarded task](windows/system-disabled.png) retained their ticks. The disabled and pending attributes in this comparison were induced. The earlier Oath and real pending operation are covered separately. |
| [Screen reader](windows/narrator.json) | In a foreground session with Windows Narrator running, native Space produced one change on Task complete. Windows UI Automation reported the same named CheckBox, Off then On. [After activation](windows/narrator-focus.png). The renderer accessibility tree separately exposed all three draft step descriptions, disabled checked state and forward and reverse keyboard focus. [Oath snapshots](passive/passive.json) distinguish the pressed open row and disabled completed row. |

**Remaining accessibility check.** The [Narrator Speech Recap](https://support.microsoft.com/en-us/accessibility/windows/narrator/complete-guide-to-narrator) probe returned no matching transcript. The Windows audio helper failed at sandbox startup. The exact spoken wording, including step descriptions, disabled and pressed announcements, is unconfirmed. Keep this explicit in final acceptance. The native role, state, keyboard and focus results above are direct observations.

**Native test conditions.** One early Narrator run lost foreground focus and the guard stopped input. The retained run observed the Off and On transitions in the intended window. The temporary contrast helper initially exited after Windows switched modes. High contrast was switched off again and the blank scheme value restored. A separate cleanup process then verified the original flags (126), scheme value and system colour palette on the successful run. No system-setting utility is included in the product or test suite. The native checks preceded the final drag-only CSS correction. Neither native fixture contained a dragged row.

### Reproduction

Use the ordinary checkout, an offline build and disposable profiles. On Windows set TMP and TEMP to the canonical long temp path for the interrupted-writer fixtures. Run `npm run build` then `node test/checkboxes.desktop.mjs <phase>` for each of `fields`, `earlier`, `tasks`, `pending`, `hosts`, `passive`, `markdown`, `matrix`, `interaction` and `display`. An optional fresh directory after the phase retains captures. The display check uses the actual Windows scale.

Run `node test/checkboxes.desktop.mjs contrast` with a Windows contrast theme already active. The test only reads the system setting and requires both OS and media detection. Separately run `node test/checkboxes.desktop.mjs narrator` on an interactive Windows desktop with Narrator initially closed. The existing guarded review opens its own reader session, verifies foreground ownership before keyboard input and closes the reader it started. Confirm spoken name, role and state on Task complete, Step complete, an unavailable task and a selected Oath row.

### Regression results

The final integrated source included the existing Workspaces changes. The production renderer hashes were `bb2f11aa…` for JavaScript and `ee863667…` for CSS. `npm test` passed 149 of 149 tests. `npm run test:desktop` passed preset saving, desktop flows, commitments, Plan and Oath, navigation, recovery and a long manuscript. An earlier run timed out during a move and reopen of Methods.md. Navigation passed independently and the full suite passed on rerun without a navigation change.

The other desktop checks used `node test/<name>.desktop.mjs` with `design-lab`, `design-appearance`, `calendar-agenda`, `calendar`, `calendar-editor`, `workspaces`, `desk-live`, `live-editing`, `live-access` and `desk-sidebar`. This includes the 120-case appearance lab, actual saved settings, Workspaces layout and reorder, attachment permissions, document conflict and history paths, and split and narrow layouts.

All ten focused desktop suites passed. In one sidebar run a divider drag stayed at 300 px throughout the collapse and reopen sequence. A separate rerun timed out while dragging a file. The divider uses pointer capture and the file button contains no checkbox. Neither receives the new checkbox drag styling. The unchanged sidebar suite then passed twice consecutively with all 26 observations each time. The intermittent pointer failures have no confirmed cause.

## Batch 4 · Passive tasks and document markers

[Planner](passive/Light-planner.png) · [Oath](passive/Dark-oath.png) · [Open-only picker](passive/Light-picker.png). Task identity, membership and selection remain independent. Mixed lists show explicit states. The first review exposed compounded dimming on ineligible Oath rows. The title and object stay dimmed while the caption stays legible. The test also renders missing historical sources with open, completed and unknown snapshots and forbids a live lookup.

[Light](markdown/Light-live.png) · [Dark](markdown/Dark-live.png) · [Source reveal](markdown/revealed.png) · [Read](markdown/read.png) · [Edit](markdown/edit.png) · [Measurements](markdown/markdown.json). Inactive markers have identical top offsets on adjacent lines. The test checks six markers, selection by click, saved bytes and unchanged task data.

Run `node test/checkboxes.desktop.mjs passive` and `node test/checkboxes.desktop.mjs markdown` after rebuilding. Plan and Oath, commitments, desk-live (73 observations), live-editing (129), live-access and desk-sidebar also passed with disposable profiles.

## Batch 3 · Task execution and drafts

The [task probe](tasks/tasks.json) measured parent/step centres at x20/x40 and executing text at x56. Two-line draft deltas were within 0.03 px of the first line at all three text sizes. First text fragments in the measured lists were within 1 px. The [standard list](tasks/Light-Standard-list.png), [draft](tasks/Light-Standard-draft.png), [Dark Amber draft](tasks/Dark-Extra-large-draft.png) and [expanded Plan](tasks/expanded-plan.png) use one drawing.

The [pending probe](tasks/pending.json) checked focus, conflicting activation, rejection, rollback, concurrent identities and reopening. Both [pending parent](tasks/pending-task.png) and [step](tasks/pending-step.png) retain opaque checks. The [host probe](tasks/hosts.json) covers expanded and compact Home, Project and Resource, attachments and desk thresholds. The draft test checks text and label isolation, keyboard and drag reorder, Cancel, multiline Save, reopen and remove. Run `node test/checkboxes.desktop.mjs` with each of `tasks`, `pending` and `hosts` after rebuilding.

## Batch 2 · Shared drawing and native fields

Before adoption, the production check failed on the 13 px native input and measured the preference centre 11.06 px below its label. After adoption it measured a 24 px input and target, 16 px face, 14 px mark and +0.66 px label delta in both Classic themes. [Measurements](fields/fields.json) · [Light event](fields/Light-event.png) · [Dark event](fields/Dark-event.png) · [Light preference](fields/Light-preference.png) · [Dark preference](fields/Dark-preference.png)

The check exercised the associated preference label, Space, a click 1 px inside the All day target, disabled paint, keyboard focus and Cancel. Disabled All day was induced for comparison. [Disabled Light](fields/Light-disabled.png) · [Disabled Dark](fields/Dark-disabled.png). A [scheduled earlier Oath](fields/scheduled-oath.png) used genuinely disabled open and completed tasks. Both dormant Roadmap helper patterns were exercised in a test-only fixture with no product route.

After a build, run `node test/checkboxes.desktop.mjs fields` and `node test/checkboxes.desktop.mjs earlier`. Add a fresh output directory to retain captures. The design lab passed 120 appearance combinations, geometry, keyboard, validation and narrow layouts. Calendar editor passed native picker, temporal validation and conversion, save/retry, cancellation, permissions, focus, layout and restart checks. Task rows retained the old bare target until the coordinated task batch.
