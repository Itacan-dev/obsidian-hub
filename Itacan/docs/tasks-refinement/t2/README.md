# Tasks T2 · Collections, executing Plan and passive selection

**Product approved · 12 December 2026.** After reviewing nine screenshots Product approved the implementation, visuals and verification at `d0176cd`. [Final calibration](../decisions.md) adopts the 880 px maximum. The mixed Plan title offset remains a non-blocking observation. Original trials and recommendation follow.

**Product review · 12 December 2026.** [T1 approval](../decisions.md) at `4490fd7` records the reviewed candidate `faf8cf3`. T2 implementation `0d3947f37781e70a6b221101d4d2ac1281cd2666` has renderer tree `a7df9a5275736ac0f30024ee535bde9f9c78c69a`. [Convention registry](../../ui-conventions.md) · [Architecture](../../design-system.md#phase-61-collections-and-task-rows) · [Manual adjustment guide](../../ui.md#adjust-the-tasks-list)

**Recommendation.** Keep the provisional **880 px** expanded maximum. It preserves one line for the long sample title at Standard and Large while keeping the deadline appreciably closer than the wider trial. The approved 6/4 spacing and T1 anatomy are retained. The remaining review concerns the maximum and the rendered collection and selection treatments.

| Compact Home · Classic Light | Compact Home · Classic Dark |
|---|---|
| ![Home Tasks Light](light-host-home.png) | ![Home Tasks Dark](dark-host-home.png) |
| ![In Plan with Oath Light](light-oath-group.png) | ![In Plan with Oath Dark](dark-oath-group.png) |
| ![Mixed Plan Light](light-plan-compact.png) | ![Mixed Plan Dark](dark-plan-compact.png) |

## Expanded width

At 1680 × 960 the same 1,556 px scroll channel, text preference, scroll origin, open checklist and task fixture were used for each comparison. The gap below measures from the right edge of the long title's last line to the left edge of its deadline. At 720 the final word wraps below the deadline.

| Maximum | Each margin | Title lines | Row height | Horizontal gap | Light | Dark |
|---|---:|---:|---:|---:|---|---|
| 720 px | 418 | 2 | 79.59 | 539.17 on second line | [720](light-width-720.png) | [720](dark-width-720.png) |
| **880 px** | 338 | 1 | 61 | 122.98 | [880](light-width-880.png) | [880](dark-width-880.png) |
| 1040 px | 258 | 1 | 61 | 282.98 | [1040](light-width-1040.png) | [1040](dark-width-1040.png) |

The trial changed `--task-expanded-width` on the live list. Removing it restored the initial measurements exactly. A 200 px override in compact Tasks left compact measurements unchanged. Header and scrollbar retain the shell width. The measured available width excludes the stable scrollbar gutter.

| View | Classic Light | Classic Dark |
|---|---|---|
| 1920 × 950 · Standard · 880 in 1655 | [Light](light-desktop-1920.png) | [Dark](dark-desktop-1920.png) |
| 1280 × 950 · Large · 880 in 1156 | [Light](light-desktop-1280.png) | [Dark](dark-desktop-1280.png) |
| 880 × 950 · Extra large · 776 in 776 | [Light](light-desktop-880.png) | [Dark](dark-desktop-880.png) |

## Tasks and density

22A, 23B, 25A and 14B retain the existing header and body insets. At 1440 × 940, Comfortable Home measured 401 px inside the list. Compact density measured 403 px. Each expanded host measured 880 px inside 1316 px. The real rows keep their identities and order. The first open checklist row measured 177.69 px in Comfortable and 173.69 in Compact. All four density captures matched their [approved T1 trials](../t1/README.md) byte for byte with the same scroll and disclosure state, including Completed open below the fold.

| View | Classic Light | Classic Dark |
|---|---|---|
| Comfortable · 6 px + 1 px | [Light](light-comfortable-1px.png) | [Dark](dark-comfortable-1px.png) |
| Compact · 4 px + 1 px | [Light](light-compact-1px.png) | [Dark](dark-compact-1px.png) |
| Home · Compact with inline description | [Light](light-host-home-compact.png) | [Dark](dark-host-home-compact.png) |
| Home expanded · Comfortable | [Light](light-host-home-expanded.png) | [Dark](dark-host-home-expanded.png) |
| Project · Compact | [Light](light-host-project.png) | [Dark](dark-host-project.png) |
| Project expanded | [Light](light-host-project-expanded.png) | [Dark](dark-host-project-expanded.png) |
| Resource · Compact | [Light](light-host-resource.png) | [Dark](dark-host-resource.png) |
| Resource expanded | [Light](light-host-resource-expanded.png) | [Dark](dark-host-resource-expanded.png) |
| Document rail · 170 px, Standard | [Light](light-host-desk-170.png) | [Dark](dark-host-desk-170.png) |
| Document rail · 170 px, Extra large | [Light](light-host-desk-170-xl.png) | [Dark](dark-host-desk-170-xl.png) |
| Document rail · 564 px, Standard | [Light](light-host-desk-564.png) | [Dark](dark-host-desk-564.png) |
| Attached document · indirect Files relevance | [Light](light-host-files.png) | [Dark](dark-host-files.png) |

Each dashboard check measured the full row width, block padding and top and bottom borders of visible rows, steps and partitions. Home and Project each had seven visible sibling rules, Research one. No step, first or terminal sibling line. Each subsequent partition has a single independent 1 px top rule.

The desk kept its independent geometry. At 170 px the row had 97 px of content. The title got all 97 px below the controls. Both schemes had zero horizontal list overflow and no measured control overlap in the 18 cases per scheme. The table gives rail widths straddling each local threshold. The 564 px rail gave 491 px of content.

| Text and density | 10rem content | Rail below / at | 20rem content | Rail below / at |
|---|---:|---:|---:|---:|
| Standard · Comfortable | 150 | 222 / 223 | 300 | 372 / 373 |
| Large · Compact | 170 | 242 / 243 | 340 | 412 / 413 |
| Extra large · Comfortable | 190 | 262 / 263 | 380 | 452 / 453 |

## Grouping and commitment

| View | Classic Light | Classic Dark |
|---|---|---|
| Workspace · repeated owner omitted | [Light](light-workspace.png) | [Dark](dark-workspace.png) |
| Due date · retained dates and time | [Light](light-due.png) | [Dark](dark-due.png) |
| Mixed importance entering In Plan | [Light](light-in-plan.png) | [Dark](dark-in-plan.png) |
| Description and checklist open | [Light](light-in-plan-open.png) | [Dark](dark-in-plan-open.png) |
| Temporary 5 px width and 1 px radius | [Light](light-in-plan-trial.png) | [Dark](dark-in-plan-trial.png) |
| Must task removed from Plan | [Light](light-left-plan.png) | [Dark](dark-left-plan.png) |
| Future and Completed open | [Light](light-disclosures.png) | [Dark](dark-disclosures.png) |
| All completed | [Light](light-completed-only.png) | [Dark](dark-completed-only.png) |
| Empty collection | [Light](light-empty.png) | [Dark](dark-empty.png) |

- **24D.** The In Plan indicator occupied x = 0–3 inside the existing leading inset. The target started at 8, the title at 40 and the 1 px guide centered at 20. The indicator followed all three rows from 202.80 to 303.09 px as the description and steps opened, crossing both rules. Heading and indicator use `--accent-text` and `--accent-indicator`. Changing the shared width to 5 changed the ordinary stripe, collection and Plan rail together. The 40 px origin stayed fixed. Removing the overrides restored 3 px and a 2 px radius. Leaving Plan restored Must, with unchanged task data.
- **26B.** The records compare ordered IDs for ungrouped Open, both workspace groups, all five due groups and the Plan transitions. The three planned entries followed Plan order. Completing the last two ordinary Resource tasks removed the Workspace headings and restored the visible Project owner. Reopening one reversed this. The task at the workspace root had no blank control and retained the full owner on its title. Both shortened routes opened the correct physical Markdown document in Forest survey. The Research origin stayed visible on the attachment. Completing and reopening its task removed and restored the Files marker with the same Plan.
- **Dates.** The existing timer moved a task from Today to Overdue as the fixture clock crossed 16:30. It retained “10 Dec, 16:30” and changed the accessible description to “Due (overdue) 2026-12-10 16:30”. Returning the clock and density restored the original grouped IDs. Tests also cover missing origins, the precise millisecond boundary and both retained endpoints. Future dates and Completed metadata remain independent.
- **27B / 49D.** Space and Enter operated counted, native summaries matching the full collection width. Each showed exactly one Lucide chevron. Open summaries survived a presentation change. An explicitly open Completed returned open after its last task was reopened and completed again. A closed Completed remained closed on last-task completion, with focus on its summary. Only a genuinely empty list showed “No tasks to do.”

## Plan, selectors and access

| View | Classic Light | Classic Dark |
|---|---|---|
| Executing Plan · Must, PDF, Project, Should | [Light](light-plan-expanded.png) | [Dark](dark-plan-expanded.png) |
| Executing task detail | [Light](light-plan-task.png) | [Dark](dark-plan-task.png) |
| Edit task · importance still editable | [Light](light-edit-planned.png) | [Dark](dark-edit-planned.png) |
| Planner management | [Light](light-planner.png) | [Dark](dark-planner.png) |
| Add to Plan · selected and already included | [Light](light-add-to-plan.png) | [Dark](dark-add-to-plan.png) |
| Add to Plan · keyboard focus on attached source | [Light](light-add-to-plan-attached.png) | [Dark](dark-add-to-plan-attached.png) |
| Make an Oath selection | [Light](light-oath-select.png) | [Dark](dark-oath-select.png) |
| Compact execution during Oath | [Light](light-oath-compact.png) | [Dark](dark-oath-compact.png) |
| Expanded execution during Oath | [Light](light-oath-expanded.png) | [Dark](dark-oath-expanded.png) |
| Captured occurrence and scheduled Plan | [Light](light-plan-history-scheduled.png) | [Dark](dark-plan-history-scheduled.png) |

**45A, 45.1B and 46B.** The active mixed card retained its 8 px Comfortable row padding, 8 px rail inset and single 3 px border with zero task sibling rules. The rail measured 214.19 px in compact, 242.19 expanded and 342.48 with both disclosures open. The active task kept its check, title and location. Compact omitted dates, description and steps. Neither card repeated importance or In Plan. Expanded execution verified hover preview, inline description, checklist, step and parent completion and reopening, and independent disclosure state across visits. The same task kept its mark in Edit. The Add draft also showed the selected importance. Cancelling preserved the originals.

**47B and 48A.** Six current Add to Plan candidates had matching marks or no mark according to their live values. Titles measured 14 px and routes 12 px at Standard. Chromium's accessibility tree exposed full routes with applicable importance and existing status. Each option was one selection button. Space selected, ArrowDown moved focus and the selected item was added and removed in Planner. Existing Plan entries were disabled in the picker. Planner opened the permitted source and had no inline completion. Make retained selection without task bars or live controls.

**Commitment and evidence.** The Oath label remained in the group and on both executing cards. During active and fulfilled-but-continuing states, deletion of the pledged task and creation outside the Oath scope were rejected. After ending the Oath, scheduling and finishing a Plan, a live title and completion edit left the historical occurrence's original title and Open status intact. Both scheduled and historical cards were nonexecuting. Advancing the clock activated the scheduled ID with its two original references and preserved the snapshot.

## Continuity and recovery

- **28B and 21A.** On a fresh first expansion the same anchor moved from −30.31 to −30 px. Subsequent visits restored independent offsets of 208 and 385 px. Escape returned focus to Expand Tasks. The 220 ms frame and 110 ms fades were reversed at 50 and 165 ms using the actual controls. Each reversal restored compact focus and scroll, retained the open checklist and both sections, and left no motion copy or slot. System Reduced motion selected the expanded state immediately with its stored offset.
- **33B and 44A.** The writer and completion handlers were unchanged. Because regrouping can add or remove a route before a checklist, the [T1 pending checks](../t1/pending.mjs) ran again in Classic Light against the T2 build. [Pending step](light-pending-step.png) · [Results](light-pending.json). Repeated and conflicting activations, simultaneous unrelated completion, failed parent and step writes, immediate feedback, rollback, restored focus, retry and reopening passed. Failure left disk records and activity unchanged.
- The first development launch exposed a missing checklist summary binding after sharing the chevron construction. Restoring the returned summary fixed startup. The first-visit check now starts on a fresh panel because revisiting an expanded collection intentionally restores its own offset. The reversal check uses a second keyboard event after the expansion command returns. Neither check required a motion change.

## Verification and replay

The production build passed. **87 of 87** domain tests passed, including the [grouped label test](../../../test/work.test.mjs). Thirteen focused runs in Electron 45.4.1 produced 81 panel, control and dialog captures. Each used a fresh disposable profile and library, local time initially 10 December 2026 at 10:00, zoom 1, scale factor 1 and offline rendering. The [identity check](../../phase-4h/implementation-review/measure.mjs) verified the ordinary checkout's `build/app` and compared the served JS, CSS and HTML with the build byte for byte. All runs report the same three SHA-256 values.

| Check | Classic Light | Classic Dark |
|---|---|---|
| [Dashboard, desk and Files](hosts.mjs) | [Light](light-hosts.json) | [Dark](dark-hosts.json) |
| [Grouping, clock and navigation](groups.mjs) | [Light](light-groups.json) | [Dark](dark-groups.json) |
| [Final completion and empty state](empty.mjs) | [Light](light-empty.json) | [Dark](dark-empty.json) |
| [Width, density and disclosures](widths.mjs) | [Light](light-widths.json) | [Dark](dark-widths.json) |
| [Focus, scroll and reversal](motion.mjs) | [Light](light-motion.json) | [Dark](dark-motion.json) |
| [Plan, candidates, Oath and history](plan.mjs) | [Light](light-plan.json) | [Dark](dark-plan.json) |

Run in the ordinary Itacan directory. [Driver](review.mjs) · [Shared disposable fixture](../standalone/fixture.mjs)

```powershell
$env:TEMP = node -p "require('node:fs').realpathSync.native(require('node:os').tmpdir())"
$env:TMP = $env:TEMP
npm.cmd run build
npm.cmd test
foreach ($scheme in 'light','dark') {
  foreach ($mode in 'hosts','plan','groups','empty','widths','motion') {
    node docs/tasks-refinement/t2/review.mjs $mode $scheme
    if ($LASTEXITCODE -ne 0) { throw "Renderer check failed for $mode $scheme" }
  }
}
node docs/tasks-refinement/t2/review.mjs pending light
```

### Qualifications and stop

These checks use controlled clocks, disposable libraries and Windows Electron. They do not establish spoken Narrator output, physical touch, real high contrast, other platforms or other scale factors. The 170 px rail retains the vertical cost of wrapping. Compact mixed Plan content can still require scrolling. Previously documented navigation-position, scoped-search, navigation-close, intermittent Project reorder and compact Plan completion issues remain open. [Earlier qualifications](../../post-phase-7/README.md#observations-and-qualifications), [T0](../t0/README.md) and [T1](../t1/README.md) continue to apply. The full desktop regression suite, launcher and appearance laboratory were not repeated.

The task writer, persistence, transactions, eligibility, editor workflow, dependency and icon catalogue remain unchanged. No Obsidian edits, compatibility work or changes to the existing `light-location.png` modification. This branch stops for Product review with main at `48abb3f`. T3, consolidation, publication and Phase 8 remain outside this batch.
