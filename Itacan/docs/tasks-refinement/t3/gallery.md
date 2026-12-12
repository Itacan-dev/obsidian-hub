# T3 · Renderer captures and records

[Review and measurements](README.md) · [Manual adjustment guide](../../ui.md#adjust-destination-windows-and-the-live-task-editor)

Every image comes from a built Electron renderer. The final section uses T2. Rows marked trial, comparison, emulation or diagnostic show controlled variations. The record links give build identity and results for each run.

## Edit and step management

[Driver](steps.mjs) · [Light record](light-steps.json) · [Dark record](dark-steps.json)

| Presentation | Classic Light | Classic Dark |
| --- | --- | --- |
| Populated Edit, controls at rest | [Light](light-edit.png) | [Dark](dark-edit.png) |
| Pointer over the second step | [Light](light-step-hover.png) | [Dark](dark-step-hover.png) |
| Keyboard focus inside the second step | [Light](light-step-key.png) | [Dark](dark-step-key.png) |
| Emulated touch | [Light](light-step-touch.png) | [Dark](dark-step-touch.png) |
| Drag reorder | [Light](light-step-drag.png) | [Dark](dark-step-drag.png) |
| After keyboard reorder and removal | [Light](light-step-remove.png) | [Dark](dark-step-remove.png) |
| New completed multiline step | [Light](light-step-new.png) | [Dark](dark-step-new.png) |
| Saved in Home Tasks | [Light](light-read-home.png) | [Dark](dark-read-home.png) |
| Saved in desk Tasks | [Light](light-read-desk.png) | [Dark](dark-read-desk.png) |
| Saved in expanded Plan | [Light](light-read-plan.png) | [Dark](dark-read-plan.png) |
| Active Plan item in Edit | [Light](light-edit-in-plan.png) | [Dark](dark-edit-in-plan.png) |

## Card, commands and scrolling

[Driver](layout.mjs) · [Light record](light-layout.json) · [Dark record](dark-layout.json)

| Presentation | Classic Light | Classic Dark |
| --- | --- | --- |
| 36 px comparison on T3 | [Light](light-trial-36.png) | [Dark](dark-trial-36.png) |
| Resting title | [Light](light-rest.png) | [Dark](dark-rest.png) |
| Wrapped title after composition and insertion | [Light](light-title.png) | [Dark](dark-title.png) |
| Card, title and step spacing trial | [Light](light-trial-card.png) | [Dark](dark-trial-card.png) |
| Nested deletion confirmation | [Light](light-confirm.png) | [Dark](dark-confirm.png) |
| Lower properties | [Light](light-long-dates.png) | [Dark](dark-long-dates.png) |
| Upper card | [Light](light-long-top.png) | [Dark](dark-long-top.png) |
| Middle of twelve steps | [Light](light-long-middle.png) | [Dark](dark-long-middle.png) |
| Invalid step revealed | [Light](light-long-invalid.png) | [Dark](dark-long-invalid.png) |

## Native fields and sizes

[Driver](fields.mjs) · [Light record](light-fields.json) · [Dark record](dark-fields.json)

| Presentation | Classic Light | Classic Dark |
| --- | --- | --- |
| Blank Add, 32 px commands | [Light](light-add.png) | [Dark](dark-add.png) |
| Empty Start and disabled clock | [Light](light-empty-start.png) | [Dark](dark-empty-start.png) |
| Date only | [Light](light-date-only.png) | [Dark](dark-date-only.png) |
| Date and time | [Light](light-start.png) | [Dark](dark-start.png) |
| Removal on hover | [Light](light-remove-hover.png) | [Dark](dark-remove-hover.png) |
| Removal in keyboard focus | [Light](light-remove-key.png) | [Dark](dark-remove-key.png) |
| Larger height, insets, glyphs and targets | [Light](light-trial-fields.png) | [Dark](dark-trial-fields.png) |
| Standard, 441 px | [Light](light-pair-Standard-441.png) | [Dark](dark-pair-Standard-441.png) |
| Large, 441 px | [Light](light-pair-Large-441.png) | [Dark](dark-pair-Large-441.png) |
| Extra large, 700 px | [Light](light-pair-Extra-700.png) | [Dark](dark-pair-Extra-700.png) |
| Extra large, 441 px | [Light](light-pair-Extra-441.png) | [Dark](dark-pair-Extra-441.png) |
| Extra large, 440 px | [Light](light-pair-Extra-440.png) | [Dark](dark-pair-Extra-440.png) |

## Picking, incomplete segments and removal

[Driver](dates.mjs) · [Light record](light-dates.json) · [Dark record](dark-dates.json)

| Presentation | Classic Light | Classic Dark |
| --- | --- | --- |
| Incomplete date, validation reveal | [Light](light-incomplete-date.png) | [Dark](dark-incomplete-date.png) |
| After native date selection and keyboard edit | [Light](light-picked-date.png) | [Dark](dark-picked-date.png) |
| After native time selection and keyboard edit | [Light](light-picked-time.png) | [Dark](dark-picked-time.png) |
| Incomplete time, validation reveal | [Light](light-incomplete-time.png) | [Dark](dark-incomplete-time.png) |
| Time removed | [Light](light-time-removed.png) | [Dark](dark-time-removed.png) |
| Date and clock removed | [Light](light-date-removed.png) | [Dark](dark-date-removed.png) |
| Empty Due | [Light](light-empty-due.png) | [Dark](dark-empty-due.png) |
| Reversed same-day times | [Light](light-reversed.png) | [Dark](dark-reversed.png) |
| Configured Due | [Light](light-due-configured.png) | [Dark](dark-due-configured.png) |

## Segment deletion by keyboard

[Driver](native.mjs) · [Light record](light-native.json) · [Dark record](dark-native.json)

| Presentation | Classic Light | Classic Dark |
| --- | --- | --- |
| Last time segment cleared | [Light](light-keyboard-clear-time.png) | [Dark](dark-keyboard-clear-time.png) |
| Last date segment cleared | [Light](light-keyboard-clear-date.png) | [Dark](dark-keyboard-clear-date.png) |

## Draft and submission

[Driver](draft.mjs) · [Light record](light-draft.json) · [Dark record](dark-draft.json)

| Presentation | Classic Light | Classic Dark |
| --- | --- | --- |
| Project root | [Light](light-root.png) | [Dark](dark-root.png) |
| Attached destination picker | [Light](light-picker.png) | [Dark](dark-picker.png) |
| Project and Research file | [Light](light-attached.png) | [Dark](dark-attached.png) |
| None | [Light](light-importance-none.png) | [Dark](dark-importance-none.png) |
| Should do | [Light](light-importance-should.png) | [Dark](dark-importance-should.png) |
| Must do | [Light](light-importance-must.png) | [Dark](dark-importance-must.png) |
| Editing and reading the description | [Light](light-description.png) | [Dark](dark-description.png) |
| Description emptied | [Light](light-description-empty.png) | [Dark](dark-description-empty.png) |
| All properties before title | [Light](light-before-title.png) | [Dark](dark-before-title.png) |
| Retained draft after write failure | [Light](light-retry.png) | [Dark](dark-retry.png) |
| Calendar after retry | [Light](light-calendar.png) | [Dark](dark-calendar.png) |

## Conversion

[Driver](entry.mjs) · [Light record](light-entry.json) · [Dark record](dark-entry.json)

| Presentation | Classic Light | Classic Dark |
| --- | --- | --- |
| Quick Add source | [Light](light-quick-source.png) | [Dark](dark-quick-source.png) |
| Quick Add task | [Light](light-quick-task.png) | [Dark](dark-quick-task.png) |
| Inbox task over processing window | [Light](light-inbox-task.png) | [Dark](dark-inbox-task.png) |

## Destinations

[Driver](location.mjs) · [Light record](light-location.json)

| Presentation | Classic Light |
| --- | --- |
| Long destination on hover | [Light](light-route-hover.png) |
| Full route on keyboard focus | [Light](light-route-key.png) |
| Unavailable after detaching the folder | [Light](light-missing.png) |

## Session and roots

[Driver](session.mjs) · [Light record](light-session.json)

| Presentation | Classic Light |
| --- | --- |
| Resource root | [Light](light-resource-root.png) |
| Old editor after library change | [Light](light-session.png) |

## Extra large at 441 px

[Driver](inspect.mjs) · [Light record](light-inspect.json)

| Presentation | Classic Light |
| --- | --- |
| Forced two columns, empty, diagnostic only | [Light](light-inspect-empty.png) |
| Restored stack, empty | [Light](light-inspect-rem.png) |
| Forced two columns, filled, diagnostic only | [Light](light-inspect-base.png) |
| Restored stack, filled | [Light](light-inspect-tight.png) |

## Host controls

[Driver](hosts.mjs) · [Light record](light-hosts.json)

| Presentation | Classic Light |
| --- | --- |
| Home | [Light](light-host-home.png) |
| Home expanded | [Light](light-host-home-expanded.png) |
| Home Compact | [Light](light-host-home-compact.png) |
| Project | [Light](light-host-project.png) |
| Project expanded | [Light](light-host-project-expanded.png) |
| Resource | [Light](light-host-resource.png) |
| Resource expanded | [Light](light-host-resource-expanded.png) |
| Desk at 170 px | [Light](light-host-desk-170.png) |
| Desk at 564 px | [Light](light-host-desk-564.png) |
| Desk at 170 px with Extra large text | [Light](light-host-desk-170-xl.png) |
| Attached Files | [Light](light-host-files.png) |

## Plan and permission controls

[Driver](plan.mjs) · [Light record](light-plan.json)

| Presentation | Classic Light |
| --- | --- |
| Compact Plan | [Light](light-plan-compact.png) |
| Expanded Plan | [Light](light-plan-expanded.png) |
| Executing item | [Light](light-plan-task.png) |
| Importance in Edit | [Light](light-edit-planned.png) |
| Planner | [Light](light-planner.png) |
| Add to Plan | [Light](light-add-to-plan.png) |
| Attached candidate | [Light](light-add-to-plan-attached.png) |
| Oath selection | [Light](light-oath-select.png) |
| Protected group | [Light](light-oath-group.png) |
| Protected task in Edit | [Light](light-oath-editor.png) |
| Oath compact | [Light](light-oath-compact.png) |
| Oath expanded | [Light](light-oath-expanded.png) |
| History and scheduled cards | [Light](light-plan-history-scheduled.png) |

## T2 baseline before implementation

[Driver](probe.mjs) · [Light record](light-probe.json)

| Presentation | Classic Light |
| --- | --- |
| T2 at 36 px | [Light](light-prior-36.png) |
| T2 native picker on the right | [Light](light-prior-pair.png) |
