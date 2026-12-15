# Scrollbars in standalone Itacan

**15 December 2026 · Investigation only · Awaiting product review**

[Open the interactive review](Review.html) · [Three decisions](Decisions.md) · [Engineering findings](Findings.md) · [Proposed specification](Specification.md) · [Implementation plan](Plan.md) · [Run record](Evidence.md)

## Executive summary

**Keep Chromium in charge of scrolling.** Use one shared treatment for its native scrollbar parts and a small shared helper that decides which region should be visible. This meets the visual direction on the measured Home layout without building a custom draggable control. Native track clicks, dragging beyond the panel and independent horizontal scrolling worked in the installed Electron runtime. No scrollbar dependency is justified.

The most important finding is spatial. **Home already has room on this Windows setup.** Calendar, overflowing active Plan and Tasks have 14 px of panel padding plus 15 px of native scrollbar allowance. Rearranging those 29 px as 13 px of clear space and a 16 px interactive lane puts the thumb 6 px inside the frame. The sampled task deadline, Plan enclosure, Calendar row, actions and footer stayed in place across five configurations. Merely making the old bar wider made one Plan scroll 51 px farther. Hiding every native bar changed a 752 px dashboard from one to two columns.

Keep the bar hidden at rest unless accessibility requires it. Show a neutral 4 px thumb on entry, scrolling or keyboard navigation. Direct hover and drag grow inward to 7 px, with stronger ink on press. Use 100 ms in, 150 ms out and a proposed 650 ms after movement. Change width immediately. The native thumb did not reliably tween, while a colour fade did work. The transparent lane still occupies layout space in classic mode. Applying the same dimensions blindly on systems with overlay scrollbars would take space away from content.

**Three decisions remain.** [SB-01 A](Decisions.md#sb-01--where-should-the-thumb-sit-on-home) uses the panel's inner edge on Home. **SB-02 A** preserves native controls where the hit area or geometry is unsafe. **SB-03 A** follows verified system preferences with a platform fallback and no new setting. The Windows preference needs a small separately verified integration. The Mac and Linux cases remain untested. None of these decisions authorizes implementation.

### Compare in context

[Current Home](evidence/home-light-current.png) · [At rest](evidence/home-light-edge-rest.png) · [Visible](evidence/home-light-edge.png) · [Direct hover](evidence/home-light-edge-hover.png) · [Held](evidence/home-light-edge-held.png) · [Dark](evidence/home-dark-edge.png)

![Working Home with synthetic data, all three trial indicators temporarily visible for comparison](evidence/home-light-edge.png)

In [Review.html](Review.html), move across the three sample lists, switch themes, drag a thumb, try keyboard navigation and compare the two placements. Choose **Show two rows** to remove overflow. The lower examples cover a nested list and a two-axis table. The capture selector shows real Home with matching trial states. Open locally in Chromium with the evidence folder alongside. The review does not open a library or save preferences.

## Inventory

The [source record](evidence/sources.json) indexes all 103 authored renderer JS, MJS, CSS and HTML files in this checkout, including 19 stylesheets. Follow each family below for current paint, owner, direction, layout dependencies, interactions, applicability and retained verification. Source lines name the working version. Each scrollport is counted by function, including shared, nested and dynamically mounted roles.

| Area | Inventory and disposition |
| --- | --- |
| [Home and dashboards](Dashboards.md) | Compact and expanded Calendar, Plan, Tasks, Workspaces and Progress. Includes month, picker, Planner, conditional history, deferred Roadmap, task details, report flows, shared expansion and specialist wheel and reorder behavior. Start with the compact upper row. |
| [Files, Project, Resource and Desk](Desk.md) | Shared explorer and tables, tree, preview, rail, split panes, tabs, document controls, Read, Edit, Live Preview, PDF, images, recovery and attachments. Separate native providers from application scrollports. |
| [Shared surfaces and windows](Shared.md) | Main viewport, dialog body, header and validation channels, popovers, menus, search, selectors, Settings, History, Statistics, Quick Add, Inbox, Music, Oath, native fields, OS windows and laboratory. |

**Candidate** means a practical trial. **Guarded** means native until the named constraint passes. **Retain** preserves a special treatment or provider control. **Excluded** has no live independent app-owned bar. The [exception register](Plan.md#exception-register) records why and when to review these boundaries.

## Evidence and limits

The [native probe](evidence/native.json) used Electron 45.4.1 and Chromium 156.0.8078.100 on Windows. The [Home comparison](evidence/home.json) used a temporary bundle of the working source with synthetic records. The [viewer checks](evidence/verification.json) exercise the review only. The [analysis](Findings.md) distinguishes measurements, platform documentation, predictions and open tests. No production files, canonical conventions, user records or Obsidian prototype were changed. No branch switch, stage, commit, publication or merge.
