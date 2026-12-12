# Tasks · investigation and refinement

[Final Tasks closure](closure/README.md) · [T3 editor review and measurements](t3/README.md) · [T3 screenshot index](t3/gallery.md) · [T2 review, expanded widths and evidence](t2/README.md) · [T1 approval and comparisons](t1/README.md) · [T0 implementation and approval](t0/README.md) · [T0 Classic Light](t0/light-records.json) · [T0 Classic Dark](t0/dark-records.json)

**Product discussion complete.** The [approved decisions](decisions.md) and [four-batch strategy](strategy.md) supersede earlier recommendations. Product approved T0, T1 and T2, including the 880 px expanded maximum at `d0176cd`. Product approved T3 implementation `41ecf24` and its verification at `bc764d4`. The investigation below, including its drivers, records, screenshots and source line references, describes the published pre-T0 baseline. Use that revision when reproducing those historical observations.

## Original investigation

## Findings that should shape the review

1. **The main visual difference is the hierarchy inside the row.** The two applications already agree on a 3 × 32 capped importance bar, a restrained live card, a primary title and secondary route. Hub uses a larger visible check, tighter secondary type and a much shallower checklist. In Itacan the parent title starts 4 px farther in but **step text starts 41 px farther in**. Trial the control and indentation together before changing the typography scale.
2. **There is a real desk layout defect.** At the supported 170 px rail width the title receives 2 px, and the info button overlaps the date by 10.84 px. This happens at Standard text on a 1440 × 940 desktop and with Extra large text at 620 × 710. [Review the actual failure](comparisons/minimum.png). A local fit rule is the priority, even if the wide presentation is retained. Decisions 11 and 34 address it without changing rail thresholds.
3. **A missing committed importance stripe was not reproduced in ordinary Tasks.** An unsaved choice changes only the live card. Save, reload, completion and reopening all retained the standalone mark. A confirmed Hub save also restored the same colour in the card and list. A separate Hub timed-date clear failed twice and left the earlier row unchanged. The two apps also suppress different metadata in nonordinary contexts. [Diagnostic and receipts](behavior.md#the-reported-importance-discrepancy)
4. **Most of the taller Edit window is explained by working features.** With three steps open the difference was 128.36 px. The command stacks account for 116 px. Keep Until, Planned and Repeat, direct draft changes, real route access and the single final transaction. A denser task-specific command row can be compared without changing every window.
5. **The approved separator choice is worth reopening explicitly.** Hub's 1 px rule separates adjacent siblings, particularly after steps. Standalone has a deliberate 0 px default since 6.1b. It already has the adjustment needed for a reversible 1 px comparison. Decision 14 concerns Tasks only. Preserve the separate group, panel, window, Files and Plan boundaries.

![Home Tasks in both themes with the same first three identities. Obsidian at left and Itacan at right.](comparisons/panels.png)

## Review material

| Where to look | What it answers |
|---|---|
| [49 Product decisions](decisions.md) | 1–14 row anatomy, 15–21 steps, 22–28 panel, 29–34 interaction, 35–43 editor, 44–49 propagation. Alternatives, recommended choices, scope, convention impact and effort. |
| [Comparative measurements](measurements.md) | Paint, dimensions, type, indentation, row heights, sidebar limits and which differences are attributable to fixtures. |
| [Actions and information](behavior.md) | What was actually exercised, what code supports, temporal fields, committed-data comparison and working access. |
| [Prototype trace](prototype-source.md) · [Standalone trace](standalone-owners.md) | The actual owners of display, selection, editing, evidence, completion, permissions and scrolling. Includes historical and source-only paths. |
| [Proposed sequence and adjustment map](strategy.md) | Shared row and narrow fit, panel and projections, then editor. Suggested release boundaries and focused verification. |
| [Obsidian evidence](prototype/README.md) · [Standalone evidence](standalone/README.md) | Raw captures, box/paint measurements, events, drivers, host provenance and qualifications. |

## Matched renderer gallery

The paired sheets are actual crops at **one captured pixel per image pixel**. Open the PNG at original size to judge detail. The only enlargement is the separately labelled 5× checkbox loupe. The [sheet script](compare.py) crops retained frames and adds labels around them. There are no redesign mockups.

| Product view | Direct comparison | Additional evidence |
|---|---|---|
| Ordinary, importance and completion | [Home](comparisons/panels.png) · [Check states](comparisons/checks.png) | [Hub completed, future and long](prototype/light/home-checked.png) · [Itacan completed](standalone/light-only-completed.png) · [Hover](standalone/dark-pointer-title.png) |
| Hierarchy | [Checklist](comparisons/steps.png) · [Grouped](comparisons/groups.png) | [Inline description](standalone/light-home-steps.png) · [Hub tooltip](prototype/light-actions/description.png) · [Compact density](standalone/light-compact-density.png) |
| Scoped collections | [Project and Research](comparisons/workspaces.png) · [Desk](comparisons/desk.png) | [Hub long route](prototype/dark/home-long.png) · [Itacan long route](standalone/dark-long-row.png) · [Attached note](standalone/light-attached.png) |
| Constrained | [Enlarged Home](comparisons/enlarged.png) · [Desk collision](comparisons/minimum.png) | [Hub expanded](prototype/dark-large/home-expanded-narrow.png) · [Itacan expanded](standalone/dark-constrained-expanded.png) |
| Execution and selection | [Compact Plan](comparisons/plan.png) | [Itacan picker](standalone/dark-add-to-plan.png) · [Make](standalone/light-make-oath.png) · [Review](standalone/dark-review-oath.png) · [Executing during Oath](standalone/dark-oath-plan.png) |
| Task window | [Add](comparisons/add.png) · [Edit](comparisons/edit.png) | [Hub location](prototype/light-actions/location.png) · [Itacan location](standalone/light-location.png) · [Dated draft](standalone/light-add-draft.png) |
| Properties | [Importance](comparisons/importance.png) · [Due](comparisons/dates.png) · [Constrained Due](comparisons/editor-small.png) | [Hub Start](prototype/light/edit-start.png) · [Hub description](prototype/dark/edit-description.png) · [Itacan description](standalone/dark-description.png) · [Repeat](standalone/light-configured-repeat.png) |

| Expanded or working surface | Hub Light / Dark | Itacan Classic Light / Dark |
|---|---|---|
| Home Tasks | [Light](prototype/light/home-expanded.png) · [Dark](prototype/dark/home-expanded.png) | [Light](standalone/light-home-expanded.png) · [Dark](standalone/dark-home-expanded.png) |
| Project Tasks | [Light](prototype/light/project-expanded.png) · [Dark](prototype/dark/project-expanded.png) | [Light](standalone/light-project-expanded.png) · [Dark](standalone/dark-project-expanded.png) |
| Resource Tasks | [Light](prototype/light/resource-expanded.png) · [Dark](prototype/dark/resource-expanded.png) | [Light](standalone/light-resource-expanded.png) · [Dark](standalone/dark-resource-expanded.png) |
| Lower groups | [Light](prototype/light/home-expanded-all.png) · [Dark](prototype/dark/home-expanded-all.png) | [Light](standalone/light-home-tail.png) · [Dark](standalone/dark-home-tail.png) |
| Plan | [Light](prototype/light/plan-expanded.png) · [Dark](prototype/dark/plan-expanded.png) | [Light](standalone/light-plan-expanded.png) · [Dark](standalone/dark-plan-expanded.png) |
| Planner | [Light](prototype/light/planner.png) · [Dark](prototype/dark/planner.png) | [Light](standalone/light-planner.png) · [Dark](standalone/dark-planner.png) |

## What should remain common

| Identity or capability | Working boundary |
|---|---|
| Live task | Keep a common first-line check axis, title, importance, route structure, date vocabulary and checklist. Theme/density changes must not require a separate dashboard component. |
| Host geometry | Task lists own adjacent rules and partition spacing. Plan owns its collection accent and concise execution mode. The draft owns property commands and reorder controls. Desk owns its split, resizing, header and narrower space. |
| Interaction | A live task executes on its own check. A draft checkbox edits a clone. A picker selects a reference. A historical marker expresses captured state. A surviving permitted source can still open without rewriting the evidence. |
| Scope | The same physical Research note can be reached through different logical workspaces. Keep both identities, active and continuing Oath checks, date/window eligibility and one recording of actual work. The proposed visual changes do not authorize any lifecycle change. |

## Baseline and comparison limits

The ordinary checkout was inspected on 11 December 2026 at published `main` **48abb3f32ac229158da4da659c4d7a6897dfe672**, renderer tree `0bddc4cd0aa01c8edea2cff1283df2d2e1a01482`. The sole existing tracked modification was `docs/phase-7/implementation-7-3/light-location.png`, retained with SHA-256 `8D7899B2E9C813D20C21A5798587F6CD2229AEDBF20AA66772A62C606651578D`. The similarly named new capture under `standalone/` is from this investigation. The build used the working sources with the [post-7 calibrations, official Lucide, expanded Progress and Files F1–F3](../post-phase-7/README.md).

- The ordinary production build succeeded. Standalone ran in Electron 45.4.1 with separate disposable profiles and libraries. Its 14 probe records contain served-byte checks and 162 captures. Hub was the installed Obsidian 1.15.1 application in the isolated Files harness with real Dataview, plugin, task service and disposable vault data. Seven runs supplied 113 viewport captures. No real library or prototype content was used as test data.
- The common anchor was **Compare canopy readings**, with Must, description, overdue date, Forest survey / Fieldwork / Canopy.md, and one completed step among three. The first three tasks, Research context and long-title stressor are comparable. The entire collections differ deliberately to exercise Until, Planned, attachments and recurrence. Use [In Plan](standalone/light-in-plan.png) for the corresponding Hub heading. Other standalone runs isolate ordinary grouping without an active Plan. The Plan fixtures also contain different mixtures of items.
- Both used 100% zoom with ordinary 1440 × 940 and constrained 620 × 710 viewports. Raw Hub images include Obsidian chrome. Standalone captures are scoped to production elements and can include clipped regions. The Hub local day was 11 December, the deterministic standalone day 10 December. Relative states match more often than literal dates or times. Host Light/Dark and Classic Light/Dark differ in typography and accent. The dedicated Hub 19 px startup profiles provide enlarged evidence. A live preference request in the first run left computed text at 16. Use the dedicated `pointer` records for Itacan hover because an earlier locator screenshot could dismiss the state.
- The prototype's timed due-date clear and its post-capture `SERVICE_EXITED` warning are separate qualifications. Some actions, legacy branches and permission paths are explicitly source-traced. These focused observations do not recertify process recovery, physical touch, native tooltip timing, cross-platform font painting or spoken Narrator output. Existing navigation, scoped-search, intermittent Project reorder and compact Plan completion qualifications remain open. No Phase 8 verification or cleanup was performed.

## Decision history used

[Files investigation](../files-refinement/README.md) and [register](../files-refinement/decisions.md) supply the comparison method. The controlling standalone references are [conventions](../ui-conventions.md), [design system](../design-system.md), [manual controls](../ui.md), [Product E5–E8](../phase-5/reconciliation/product-specification.md#L179) and [D8](../phase-5/reconciliation/product-specification.md#L378). See [6.1 trials](../phase-6/implementation-6-1/README.md#tasks), [6.1b approval](../phase-6/implementation-6-1b/README.md#L34), [dated lifecycle](../phase-6/plan-oath-lifecycle.md), [6.3b](../phase-6/implementation-6-3b/README.md), [6.3c](../phase-6/implementation-6-3c/README.md), [compact Plan final choice](../phase-6/implementation-6-3c/final-presentation/README.md), [7.3 editor](../phase-7/implementation-7-3/README.md) and [its final review](../phase-7/implementation-7-3/refinement/README.md). Later approved standalone decisions supersede conflicting prototype and earlier-phase examples. The suggestions here await Product review.
