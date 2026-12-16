# Release recommendation

[Open the review](Review.html) · [Source map](Sources.md) · [History and worked example](History.md#example) · [Progress capability map](Capabilities.md#project-controls)

**Start with the record of work.** Show every authorized, attributable completion, finished Plan and report that has a defensible day. Let users name any inclusive span, including the past, without assigning a single task. A phase edit changes a query. It never schedules a task, moves a milestone or rewrites evidence. Keep unplanned time in All history.

Do not expose Roadmap until the main process restricts the dormant map to authorized projects. An active Oath currently hides Plan history but can still deliver every roadmap through the state spread. Suppress unauthorized rows before deriving labels, counts or glyphs. An older Plan with uncertain ownership or an uncertain local day cannot be silently placed. Leave a route to permitted Plan history. [Access and refresh](Capabilities.md#access-and-refresh) · [Evidence rules](History.md#storage-and-refresh)

## Inspected baseline

Ordinary Work checkout, branch `main` tracking `origin/main`, HEAD `f4448c11181a752ae0aa00a1902dfd6b440d0b8a`. Inspected the working tree on 16 December 2026. [Itacan instructions](../../AGENTS.md) govern the standalone work. The separate Projects/Itacan/Meta instruction file contains only TODO. No other checkout, migrations, production edits, git writes or live library tests.

Already modified under Itacan were both `docs/compact-plan-investigation/evidence/reference-{current,trial}.png`, `docs/{design-system,ui-conventions,ui,verification}.md`, `docs/monthly-progress/README.md`, `renderer/progress/{heatmap,progress}.css` and `test/progress.desktop.mjs`. Untracked `docs/monthly-progress/grouped/` and `sizing-review/` also predated the review. The grouped calendar, six-week sizing and reduced gaps are part of the observed baseline. Do not revert them.

| Evidence | What it establishes |
| --- | --- |
| Supplied Project, Home and Centered images | Same right-hand slot below Tasks. Connected starters, common text and plus axes and a centered explanation. The standalone grid owns the final dimensions. |
| Local Roadmap.html, offline Chromium at 1360 × 960 | All four cases visited. Work only and Roadmap and work opened and closed inside 496 × 376 with a 155 px preview. Reversal at 80 ms settled closed. Added an open phase in each, then expanded. The reference grows to fit its contents and hides All history when a structured drawer closes. Keep the native fixed host and retain All history beside either toggle here. |
| Supplied Prototype and [Hub behavior](Sources.md#obsidian-hub) | Broad horizontal axis, stacked labels, diamonds and individual rows. Its navigation strip and hand-linked phase tasks stay out of standalone. |
| Hidden Electron, existing dev build, temporary River transects library | The 1440 × 1460 viewport yielded 1361 × 812 for the Comfortable working grid and 445.656 × 424 for Progress. Compact yielded 1361 × 809 and 447.656 × 424. Matched in Classic Dark and Light. Expansion reached the Comfortable grid bounds. Escape returned focus to Expand Progress. A 380 × 920 window produced 333 × 964 for the stacked panel. |
| This review | The four Project context captures are native pixels. The replacement, projected history, dates, source previews, menu, switcher and edits are simulations. The surrounding Files and Tasks are static. The two datasets are independent. Reset example discards edits. No new code ran in the production renderer. The native calendar and report checks are [retained evidence](Capabilities.md#evidence). |

## Compact and expanded

Use the full Project dashboard only. [workspaceView](../../renderer/workspace/workspace.js#L374) already resolves `isProject`. Retain the third child and lifecycle calls at lines 451, 462–463 and 495. Use the same [panelHeader](../../renderer/ui/panel-header.js), [panelExpansion](../../renderer/ui/panel-expansion.js) and third switcher entry. Files and Tasks remain mounted. Preserve cover, search, project proportions, note view, the document rail and the existing return target. No Home, Resource or global reporting change. In both sizes keep the icon, title, + menu and expansion controls. Expanded navigation stays below the switcher.

**Compact.** In an empty panel keep the exact two descriptions and automatic-history line. A first work record replaces the explanation with the drawer. One milestone or one phase switches to the timeline, even when there is no work. Prefer two past points, latest active, next pending milestone and next phase when available. Collapse secondary entries around the active phase and next milestone on opening. If several phases are active, disclose their number, show a second when space permits and keep the full set in expansion. With only past or only future items use the nearest useful points. Avoid an empty disclosure. Show long labels in full on opening. The stacked allocation can retain descriptions while open.

**Scale.** Fit includes Today, recorded work, all targets and both ends of bounded phases. An open end fades at the right edge, never supplying a fictional due date. A short project retains breathing room around Today. Use daily cells for close views, then weeks and months. Count distinct days per interval and identify report presence separately. For a multi-year span condense axis labels before shrinking targets. Drill through the interval to the exact day and retain scale and scroll on Back. Example in Timeline → 3 years → December 2026 → 15 Dec. Use a five-week focus window when the selected month is longer than four weeks. Limit milestone stacks to three lanes, group collisions into a list, preserve every full name and show each overlapping phase on its own row. Never assign the same meaning to phase colors and report greens.

**Gesture contract.** Click or Enter opens a precise editor. The name opens dated work. Reserve the empty phase lane for drawing and the milestone lane for direct placement. After 5 CSS px of movement, grip beats body, body beats empty rail. Snap to whole days, show both inclusive dates, preview only until pointer up and suppress the trailing click. Escape, lost capture, blur and cancellation discard the preview. Keep wheel scrolling native, use the horizontal scrollbar or Earlier and Later for panning. A tiny bar still has a named keyboard editor. Undo the last accepted change against its expected revision. Never reverse a subsequent independent edit. The review uses one in-memory undo snapshot.

| Walkthrough | Shortest path and extra choices |
| --- | --- |
| Start now | Click Start a phase, type the name, Enter. Today and a blank end need no choices. Open its name → Finish today, or Start next phase → name → Enter. A visible checkbox offers the previous day as the old end, or the same day for a one-day handoff. Uncheck for overlap. |
| Plan ahead | Expand → draw beside + Phase → name → Enter. Click the milestone lane → name → Enter. Drag a bar, either edge or a diamond to update. For keyboard access use + and the date fields. Open the target to record an actual reached day. |
| Organize the past | Recent work → a row → Start a phase here → name → Enter. The start is the selected day. Or All history → From and Through → Create phase → name → Enter. Existing records appear immediately. |
| Review and revise | Phase name → dated record → Open or View → Return. Edit phase → change a date → Save. Remove → confirm. The last phase can disappear with every dated record still available. See the [five-record overlap](History.md#example). |

## Conflicts to resolve

1. The approved [monthly Project placement](../ui-conventions.md#L276) and earlier deferral require a Project-only amendment. The earlier heatmap and count lose glance visibility. Logging via + costs one extra choice. Retain the global shortcut, All history, Month and Year and quiet-day manual entry. No extra button in the centered empty group.
2. [MOTION-02 and MOTION-04](../ui-conventions.md#approved-motion-conventions) keep ordinary interactions immediate and expansion at 220 ms. Treat the requested disclosure as a scoped spatial exception, 190 ms with the host curve and 120 ms fade, no delay. Never time a write to an animation. Leave the existing expansion contract alone.
3. The required starter message promises automatic history. Some older Plans cannot support it. Keep the wording and add a short coverage note in history. Do not backfill from flags, filesystem dates, report evidence or current ownership. Reopened records require an explicit choice because report eligibility and Settings History disagree.

## Proposed sequence

| Stage and dependency | Change after approval | Risk and acceptance gate |
| --- | --- | --- |
| 1 · Trusted evidence, RM-08/09 | Close the Oath read gap and check every write. Add finish-day and scoped attribution at manual Plan finish. Derive a single per-owner day index from allowed work. | No map, mixed label, tooltip or count leaks on restriction, release, owner reuse or restart. Compare task toggles, task saves, step edits, reversed entries and a Stockholm midnight against the [probes](History.md#checks). |
| 2 · Structure, RM-03/04 | Extend existing validated roadmap items with optional ends and optional reached day. Preserve inert links on old items. Use item conflict checks, one reversible change and the current atomic library queue. | Existing projects with no map open empty. Same-day, open, concurrent and overlapping phases work. Stale edits and stale undo refuse safely. Removing structure leaves the source records byte-for-byte unchanged. |
| 3 · Project access, RM-01/02/10, after 1 and 2 | Mount the compact Project branch, connect both report routes, establish focus and refresh paths. | Compare Files, Tasks, search, panel edges and keyboard return against the baseline. Verify every [Progress destination](Capabilities.md#project-controls), 0 and unrated, quiet dates, edit failure and historical evidence. Recheck Home, Resource, desk and exit offers. |
| 4 · Timeline, RM-05/06/07, after 3 | Add the horizontal editor, History row, scoped views, collision handling, precise fields, drag feedback, undo and restoration. | Exercise all four flows, long names, sparse decades, touch cancellation, keyboard and reduced motion. Benchmark a long real-shaped synthetic history before caching. Confirm no adjacent panel or horizontal-axis drift on reverse. |

Ship these four stages together once accepted. Defer file-edit counts, persistent custom zoom, user-defined palettes, import tooling and a new activity ledger. Keep dependencies, manual percentages and mandatory task classification out of the product. [Review choices](Review.html) are pending. Nothing here records approval.

## Manual adjustment points

Use [architecture](../architecture.md), the [governing rules](../design-system.md#governing-rules), [registry](../ui-conventions.md), [adjustment guide](../ui.md) and [Phase 5.4 proof](../phase-5/implementation-5-4/README.md). These are proposed edit points for a future implementation.

| Concern | Owner and check |
| --- | --- |
| Grid, identity, collapse | [shared.css](../../renderer/ui/shared.css#L334) and [workspace.css](../../renderer/workspace/workspace.css#L164) own tracks and spans. Preserve 376 / 424, 12 / 9 gap and wrapped allowance. Use the protected frame, header, 18 px identity, 36 px commands and switch strip. Register panelRoadmap once in icon-names.mjs and elements.js. |
| Type and controls | Reuse Classic theme panel, card, section, support and meta roles. Use menu.js, dialog.js, field.js, choice.js and existing date and button commands. [Scrollbars](../../renderer/ui/scrollbar.css) and scrollbar.js own measured internal scrolling. The trial imports native CSS and Lucide glyphs and uses browser controls for the interaction mock. |
| Center and connector | One future Roadmap CSS owner. In the trial tune #panel --group, .starters and .start for width and row height. .sign owns the axis and gap beside the symbol. --stem supplies both halves. Check marker, text and plus x coordinates with and without work. |
| Rows and drawer | --step, --recent, .middle, .node and .reveal control row minima, list budget, centering and folding. Allocate to content first and scroll only the interior. Bind --motion and --fade locally. Share the [host curve](../../renderer/ui/panel-expansion.css) and [effective reduction](../../renderer/ui/foundations.css). Inert hidden rows must leave the tab order. |
| Bars and labels | .sheet --lane, --rail, .strip, shade() and labels() centralize row spacing, label tracks, status contrast and collision budget. Keep a stable color per ID, avoid adjacent collisions and use text plus shape. Reuse heatLevel and --heat-0 through --heat-4 only for report data. Review both themes and densities before promoting any local palette. |

## Verification

The native and reference measurements above are separate from the isolated review checks. Launch the review directly from disk. No server, dependency installation or network connection is needed. The files alongside it support source inspection and reproduction. Source hyperlinks require this checkout.

**Review checks passed on 16 December.** Offline headless Chrome opened the assembled file on Windows. The 48 combinations were four compact states × focused, captured context and narrow layouts × two Classic themes × two densities. The check covered the fixed height, interior fit and horizontal page overflow. The first two layouts used 1440 px, the narrow one 380 px. The desktop width for the contextual experiment is scaled to fit the review. The stored capture keeps its original resolution.

| Focused check | Observed outcome |
| --- | --- |
| Work only, Comfortable, desktop | The 445.656 × 424 panel stayed fixed. The first marker, label and trailing plus kept x coordinates 817.39, 848.89 and 1139.89 CSS px. Mid-opening reversal returned the list from a partially open height to 0. Opening again reached 152 px. System reduction produced 0 s. The separate Reduced control was enabled for the layout matrix. |
| Populated timeline | Five points became two available controls while open and returned to five on closing. Tested the crowded-label chooser, the alternate bar treatment, moving a bar, resizing both ends, dragging a milestone with live feedback, drawing a phase, adding a separate milestone, Escape during drag, Undo and switching panels. The underlying work array was unchanged by drags. |
| Reporting and review | Created a single milestone with the keyboard, logged the first quiet-day report and verified the drawer appeared. A 7–12 Dec range in River transects showed six entries. Moving the start to the 10th showed three. Removing the phase left all 16 records. Source preview returned focus to its row. The annual view exposed 365 dates for 2026. Month and year arrow navigation passed. |
| Date coverage | From three years, drilling into September produced a keyboard entry point. December included days 1–31. Reached 15 Dec and returned at the same scale. In History, **Trace a phase edit** explains the separate five-record Quay example, including which row must be withheld today. |
| Review integrity | Decision selections survived section changes. The copy handler produced the chosen letter and preserved unanswered items using a test clipboard. All decision evidence links reached the intended section and the relative file targets existed. No page errors were reported. |

**Limits.** The review uses simplified editors and in-memory undo. Captured context does not update its Tasks pane when examples change. The native switcher transition, real write conflicts, actual clipboard permission, screen readers, touch devices and long-library throughput still need confirmation in their appropriate environments. No performance number or production integration is inferred from this review.

**Reproduction.** From Itacan, use Node 24, the installed dependencies and the existing development build. Run `node docs/roadmap-investigation/reference.mjs "<path to Roadmap.html>"` for the supplied example. Run `node docs/roadmap-investigation/capture.mjs` to print a fresh temporary folder with the synthetic context. The assembly script takes that folder and the supplied references folder as arguments. Run `node docs/roadmap-investigation/verify.mjs` for the offline UI checks. Temporary profiles and test pictures stay outside the checkout. The embedded Lucide notice is available in the footer.
