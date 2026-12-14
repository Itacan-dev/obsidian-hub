# Global checkbox implementation review

[Approved decisions and baseline](../approval.md) · [Original comparison](../investigation/Review.html) · [Manual guide](../../ui.md#adjust-checkboxes)

## Batch 2 · Shared drawing and native fields

Before adoption, the production check failed on the 13 px native input and measured the preference centre 11.06 px below its label. After adoption it measured a 24 px input and target, 16 px face, 14 px mark and +0.66 px label delta in both Classic themes. [Measurements](fields/fields.json) · [Light event](fields/Light-event.png) · [Dark event](fields/Dark-event.png) · [Light preference](fields/Light-preference.png) · [Dark preference](fields/Dark-preference.png)

The check exercised the associated preference label, Space, a click 1 px inside the All day target, disabled paint, keyboard focus and Cancel. Disabled All day was induced for comparison. [Disabled Light](fields/Light-disabled.png) · [Disabled Dark](fields/Dark-disabled.png). A [scheduled earlier Oath](fields/scheduled-oath.png) used genuinely disabled open and completed tasks. Both dormant Roadmap helper patterns were exercised in a test-only fixture with no product route.

After a build, run `node test/checkboxes.desktop.mjs fields` and `node test/checkboxes.desktop.mjs earlier`. Add a fresh output directory to retain captures. The design lab passed 120 appearance combinations, geometry, keyboard, validation and narrow layouts. Calendar editor passed native picker, temporal validation and conversion, save/retry, cancellation, permissions, focus, layout and restart checks. Task rows retained the old bare target until the coordinated task batch.
