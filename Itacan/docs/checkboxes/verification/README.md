# Global checkbox implementation review

[Approved decisions and baseline](../approval.md) · [Original comparison](../investigation/Review.html) · [Manual guide](../../ui.md#adjust-checkboxes)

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
