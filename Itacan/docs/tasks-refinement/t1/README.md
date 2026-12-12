# Tasks T1 · Shared task and checklist review

**Approved by Product · 12 December 2026.** Product reviewed the screenshots and approved the implementation and verification at `faf8cf3`. The [final calibration](../decisions.md) retains the T1 controls, geometry, colours, responsive thresholds and 1 px sibling rule. The 6/4 Tasks-list comparison becomes the reference in T2. The original review and trial measurements follow.

**Ready for Product review · 12 December 2026.** [T0](../t0/README.md) was approved at `54d05af`. The approval and clarified 18C are recorded at `c1cfbda`. T1 implementation `b271a8bdfa408b873c3f482508ebef5d5bb44c4f` has renderer tree `71dbe08d9972e2617b550590c82ab4ff538a9563`. [Product register](../decisions.md) · [Adjustment guide](../../ui.md#adjust-the-tasks-list) · [Architecture](../../design-system.md#phase-61-collections-and-task-rows)

**Review choices.** I recommend the 1 px sibling rule, the 20 px checklist indent with 8 px text gap, and the scoped stronger importance colours below. The line helps distinguish a following task from another step. The 170 and 204 px rails spend a separate band on controls to preserve readable text. This costs height on short tasks. These choices and the two local fit thresholds remain provisional. Production row padding is still 8/4. The 6/4 images below are reversible comparisons only.

## Shared face

| Classic Light | Classic Dark |
|---|---|
| ![Light task anatomy](light-anatomy.png) | ![Dark task anatomy](dark-anatomy.png) |
| ![Light description preview](light-preview.png) | ![Dark description preview](dark-preview.png) |
| ![Light completed task](light-completed.png) | ![Dark completed task](dark-completed.png) |

[Hub Light](../prototype/light/home-steps.png) · [Hub Dark](../prototype/dark/home-steps.png) · [Earlier matched investigation](../README.md). The reference uses the same canopy task and step wording. The actual Hub task-card implementation and plugin stylesheet informed the shallow guide, disclosure, short indicator and quiet hover. Hub has a different host, calendar day and Plan membership. Its step paint and tooltip behavior do not govern T1.

| Measured relationship, Standard | T1 result |
|---|---|
| Parent | Native appearance, 16 × 16 px element and painted footprint inside a 24 × 24 target in both schemes. Painted bounds were measured from channel differences against the corner of the captured target. The target starts 8 px in. Its centre stays 12 px below the top of the first band as the list opens. |
| Title | 40 px origin at ordinary widths, including unmarked tasks. The body role measures 14 px at weight 400. Date, route and summary measure 12 px. Step text measures 13 px. No global type or checkbox changes. |
| Trailing controls | The sample 400.66 px Home row allocated 242 px to the title. The optional description command occupies 24 px after an 8 px gap, ending flush with the row. The edit action fills unused title width. |
| Importance | The first indicator is 3 × 32 px with 2 px corners, including on the 181.69 px open row. The available content height caps it. Completed work keeps its stripe, date and route with muted struck title and no overdue urgency. |
| Disclosure | One visible official chevron on a native summary, no native marker. The reference summary measured 392.66 × 28 px. Its centre and the 1 px guide share the parent axis at x = 20. The native count wording remains in the summary. |
| Child | Target starts at x = 28, text at x = 60, down from approximately 97. Hub's text was near 56. The retained 24 px target and 8 px gap explain the difference. Icons measure 16 × 16 SVG boxes. Lucide owns the ink inside the viewBox. Draft steps keep their existing management controls. |

### Importance and spacing comparisons

Same production layout, same tasks. The earlier palette is a temporary substitution of the original priority values. The new roles leave the overdue text unchanged.

| Colour | Earlier | T1 |
|---|---|---|
| Light | ![Earlier light colours](light-previous.png) | ![T1 light colours](light-indicators.png) |
| Dark | ![Earlier dark colours](dark-previous.png) | ![T1 dark colours](dark-indicators.png) |

| Scheme | Should do | Must do | Choice contrast against adjacent surface, Should / Must |
|---|---|---|---|
| Light | `#b07d00` | `#e93147` | Resting 3.63 / 4.20. Selected 3.36 / 3.89. |
| Dark | `#ffd24a` | `#fb464c` | Resting 9.16 / 3.82. Selected 10.23 / 4.27. |

Selected swatches share the task colours. A 2 px panel-coloured surround separates them from the accent. Without that surround the Light red measured 1.14 against the selected button. Measurements use computed RGB and relative luminance, with the default accent. They address adjacent contrast, not individual colour perception.

| Reversible trial | 0 px | 1 px |
|---|---|---|
| Light · Comfortable 6 px | ![Light six without rule](light-comfortable-0px.png) | ![Light six with rule](light-comfortable-1px.png) |
| Dark · Comfortable 6 px | ![Dark six without rule](dark-comfortable-0px.png) | ![Dark six with rule](dark-comfortable-1px.png) |
| Light · Compact 4 px | ![Light four without rule](light-compact-0px.png) | ![Light four with rule](light-compact-1px.png) |
| Dark · Compact 4 px | ![Dark four without rule](dark-compact-0px.png) | ![Dark four with rule](dark-compact-1px.png) |

The trial changed list-local padding and sibling thickness only. Checks compared every sibling and child label, the first row in each group and the separate group rule. No terminal border is drawn. The original measurements returned after override removal. Panel and window separators keep their existing owners.

In the independent [Light](light-adjust.png) and [Dark](dark-adjust.png) trials, an 18 px parent and 14 px steps kept 24 px targets. An inset and column gap of 10 each moved the title to 44. A 24 px indent and 6 px child gap put step text at 64. A 2 px guide and 32 px disclosure stayed on the new 22 px axis. The bar changed to 5 × 25 and the date gap to 4. Separately, a 28 px target moved the guide and chevron to 22 while both glyphs stayed 16. The restored measurements exactly matched the starting sample.

## Desk repair

| Approved T0 at 170 | T1 Standard at 170 | T1 Extra large at 170 | T1 at 204 | T1 at 282 |
|---|---|---|---|---|
| ![T0 defect](light-before-170.png) | ![T1 minimum](light-desk-170.png) | ![Enlarged minimum](light-desk-xl-170.png) | ![204 rail](light-desk-204.png) | ![282 rail](light-desk-282.png) |

[Baseline trace](light-before.json) · [Light matrix](light-matrix.json) · [Dark matrix](dark-matrix.json). T0 reproduced a 2 px title box and 10.84375 px info/date overlap at the supported minimum within a 1440 × 940 desktop. The matrix exercised ten rows with open disclosures, including several-step, long-title, long-path, no-priority, future and completed cases.

| Rail | Available list | Canopy title Standard | Large | Extra large |
|---:|---:|---:|---:|---:|
| 170 | 105 | 97 | 97 | 97 |
| 204 | 139 | 131 | 131 | 131 |
| 282 | 217 | 145 | 145 | 145 |
| 408 | 343 | 184.34 | 271 | 271 |
| 564 | 499 | 340.34 | 329.86 | 319.38 |

Widths are CSS pixels. Both Classic themes, both densities and three text preferences gave **60 rail combinations**, plus a 620 × 710, Extra large, Compact check in each theme. No measured control collisions, horizontal list overflow or escaped controls. At 170 the narrowest step retained 52 px. Very long text naturally needs vertical scrolling. Keyboard focus reveals the full route, which can exceed the height of the rail.

- A row has a 32 px check lane, up to 45% date allocation and a possible 32 px trailing lane. At 300 px of content these leave roughly 93 px for a title with a maximal date and both gaps. Below 20rem the date takes its own line. At 408 the larger text preferences therefore give the title more width.
- Below 10rem, the same control lanes would leave under 86 px at Standard. The two controls get their own first band and title, date and route use the full inner width. Indentation drops to half a target plus guide width. The rail itself still owns 170/140/160 px, preferred width and persistence.
- The final destination gets space before intermediate ancestors. One command opens the location. Keyboard focus and the supplementary title carry the full path, including attached Research context. The existing relink command remains separate for missing sources.

## Behavior and verification

- **Production identity.** Windows Electron 45.4.1, disposable profiles and libraries, fixed local 10 December 2026, 10:00. Every run compared the application path and served script, CSS and HTML bytes to the built output. All eleven T1 receipts match that build. The separate pre-change receipt matches the T0 renderer. Production build, all 86 domain/foundation tests and the laboratory's 120 appearance combinations passed.
- **Interaction.** Pointer entry shows a bounded noninteractive preview. Leaving, Escape, scrolling, work refresh and opening Settings cleared it. Click, Space and Enter use inline disclosure. A click 6 px from the unused title edge opened the right task and Escape returned focus. Whole-route keyboard navigation opened ordinary and attached notes in the Project context. A one-step task read “0 of 1 step”. Zero-step tasks had no summary.
- **18C.** `taskStepOpen` and `taskStepDone` use official `circle` and `circle-check` respectively. The real input owns checked state. The label and input each fired one change. Editing text left the check untouched. We verified keyboard focus, disabled controls, pending feedback, simulated forced colours, Extra large text and 125% zoom. Both Add and Edit kept changes local through cancellation.
- **Pending writes.** Before T1 a second Space reversed the step during a held write. The parent had only a local guard. T1 mirrors requested completion in Tasks and compact Plan. Repeats and opposing same-task checks stayed blocked under an injected rename delay. Failed parent and step writes restored checks, focus and disclosures with tasks and events unchanged on disk. A second task could complete concurrently. Retry and reopening retained one completion per operation, with recorded reopening.
- **Host behavior.** Home, Project and Resource expansion preserved task order and open disclosures. Compact Plan omitted dates, description and checklist. Expanded executing Plan retained its own disclosures. Duplicate step labels and changing parent labels restored the exact checkbox. Completing and reopening an attached task changed its Files marker from indirect to absent and back. Planner and Oath selection remained passive. Active and fulfilled-but-continuing Oaths denied deletion and out-of-scope creation. Both [T0 scheduling and evidence checks](../t0/README.md) and the existing domain owners remain applicable.

### Captures and receipts

| Surface | Classic Light | Classic Dark |
|---|---|---|
| Home Tasks | [Compact](light-host-home.png) · [Expanded](light-host-home-expanded.png) | [Compact](dark-host-home.png) · [Expanded](dark-host-home-expanded.png) |
| Project Tasks | [Compact](light-host-project.png) · [Expanded](light-host-project-expanded.png) | [Compact](dark-host-project.png) · [Expanded](dark-host-project-expanded.png) |
| Resource Tasks | [Compact](light-host-resource.png) · [Expanded](light-host-resource-expanded.png) | [Compact](dark-host-resource.png) · [Expanded](dark-host-resource-expanded.png) |
| Plan | [Compact](light-plan.png) · [Expanded](light-plan-expanded.png) · [Detail](light-plan-task.png) | [Compact](dark-plan.png) · [Expanded](dark-plan-expanded.png) · [Detail](dark-plan-task.png) |
| Draft | [Add](light-add-draft.png) · [Edit Must](light-edit-must.png) · [Edit Should](light-edit-should.png) | [Add](dark-add-draft.png) · [Edit Must](dark-edit-must.png) · [Edit Should](dark-edit-should.png) |
| Checklist | [Hover](light-step-hover.png) · [Focus](light-step-key.png) · [Disabled](light-step-disabled.png) · [Pending](light-pending-step.png) | [Hover](dark-step-hover.png) · [Focus](dark-step-key.png) · [Disabled](dark-step-disabled.png) · [Pending](dark-pending-step.png) |
| Enlargement | [125%](light-zoom.png) · [Forced colours](light-forced.png) · [Date range](light-range.png) | [125%](dark-zoom.png) · [Forced colours](dark-forced.png) · [Date range](dark-range.png) |
| Desk | [170](light-desk-170.png) · [204](light-desk-204.png) · [282](light-desk-282.png) · [408](light-desk-408.png) · [564](light-desk-564.png) | [170](dark-desk-170.png) · [204](dark-desk-204.png) · [282](dark-desk-282.png) · [408](dark-desk-408.png) · [564](dark-desk-564.png) |
| Desk stress | [Minimum XL](light-desk-xl-170.png) · [Keyboard route](light-desk-route.png) · [Long 170](light-desk-170-long.png) · [Long 282](light-desk-282-long.png) · [Long 408](light-desk-408-long.png) | [Minimum XL](dark-desk-xl-170.png) · [Keyboard route](dark-desk-route.png) · [Long 170](dark-desk-170-long.png) · [Long 282](dark-desk-282-long.png) · [Long 408](dark-desk-408-long.png) |
| Desk ranges | [170](light-desk-170-range.png) · [282](light-desk-282-range.png) · [408](light-desk-408-range.png) | [170](dark-desk-170-range.png) · [282](dark-desk-282-range.png) · [408](dark-desk-408-range.png) |
| Records | [Hosts](light-hosts.json) · [Pending](light-pending.json) · [Interactions](light-actions.json) · [Rails](light-matrix.json) · [Geometry](light-visual.json) | [Hosts](dark-hosts.json) · [Pending](dark-pending.json) · [Interactions](dark-actions.json) · [Rails](dark-matrix.json) · [Geometry](dark-visual.json) |

[Additional Plan focus and Files record](light-links.json) · [Pre-change delay and overlap record](light-before.json)

### Replay

In the ordinary Itacan checkout, build with `npm.cmd run build`. The [driver](review.mjs) reuses the [investigation fixture](../standalone/fixture.mjs), desktop harness and served-byte check. It uses separate disposable profiles and replaces the corresponding review files. The [before](before.mjs) mode was run on the T0 build before editing and is excluded from T1 replay.

```powershell
foreach ($theme in 'light','dark') {
  foreach ($mode in 'visual','matrix','hosts','actions','pending') {
    node docs/tasks-refinement/t1/review.mjs $mode $theme
    if ($LASTEXITCODE -ne 0) { throw "T1 verification failed for $mode $theme" }
  }
}
node docs/tasks-refinement/t1/review.mjs links light
```

[Geometry and adjustments](visual.mjs) · [Desk](matrix.mjs) · [Hosts](hosts.mjs) · [Pointer and keyboard](actions.mjs) · [Completions](pending.mjs) · [Plan and Files](links.mjs). The domain run used [the T0 process-local full temporary path](../t0/README.md#replay-from-the-ordinary-itacan-directory) and `npm.cmd test`. The lab command was `npm.cmd run test:design-lab`.

### Qualifications and boundary

Measurements are specific to this Windows renderer. Narrator wording, physical touch, real high-contrast configurations and other platforms were not verified. The added focused cases do not close historical navigation-position, scoped-search, navigation-close, intermittent Project reorder or compact Plan completion records. [Earlier limitations](../../post-phase-7/README.md#observations-and-qualifications) still apply. The normal launcher and complete desktop regression suite were outside this focused check.

No persistence changes, migration support or prototype edits. The current Plan importance stripes, membership text, group metadata, expanded list width and selectors await T2. Editor-specific management and date controls await T3. Main remains at `48abb3f`. No Phase 8 work.
