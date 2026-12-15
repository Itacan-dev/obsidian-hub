# Itacan — Phase 5 consolidated product and structural specification

**Decision date:** 4 December 2026  
**Status:** Product-design consolidation for reconciliation and implementation planning. **Not authorization to implement the entire redesign.**  
**Target:** Standalone Itacan. Obsidian Hub is the product reference, not the implementation architecture to copy wholesale.

## 0. Authority and use of this specification

This document consolidates the completed product discussion in the order A → B → E → C → D. It records intended standalone behavior and structure, including changes to the previously approved prototype design. The two detailed panel specifications supplied by Product are reproduced in full in Appendices A and B. Use them together with the later clarifications in this document.

Read the current `AGENTS.md`, architecture, design system, convention registry, manual adjustment guide and verification record before proposing changes. Reconcile this specification against `Itacan/docs/phase-5/`, especially the original `decisions.md`, `findings.md`, `briefs.md`, `windows-and-collections.md`, `screens-and-panels.md`, `roadmap.md` and `provenance.md`. Some of those records contain directions that were correct before this discussion but are now deliberately superseded. Do not interpret a historical requirement as the latest decision merely because it was implemented or appears in the repository.

Authority order:

1. Explicit latest Product corrections and approvals recorded here.
2. The supplied Calendar and Progress specifications, with the later clarifications here taking precedence over their open questions.
3. Previously approved Phase 4 visual/interaction conventions and earlier Product requirements, where not explicitly superseded.
4. Actual prototype behavior as a reference where Product asked to preserve it. Investigate source and real rendering; do not assume the prototype is correct in every edge case.
5. Technical recommendations, illustrative values and unresolved questions. These are not new Product approvals.

A section labeled **Preserve** carries forward a previously accepted relationship. A section labeled **Open / investigate** is a question, not license to make unrelated product changes. Proposed refinements identified as such are not mandatory final choices. Where a choice is required, bring the concrete alternatives and implications back to Product. Treat the UI sketches from the discussion as illustrations of composition, not pixel-exact references. Prefer actual prototype screenshots and source for approved prototype-faithful surfaces.

### Baseline and evidence qualifications

The original Phase 5 investigation identified the approved standalone baseline as main `5063120cb5740080d058a9c97479fb35ee144a4f` and renderer tree `bc7749b5e3fd064b06819eb8e4a4942970702e8d`. Its investigation is documented at `868ba6bfb8cbe36140afe8ff2865d271a7b67227` on the local investigation branch, subject to checking the actual current checkout. These are historical identities, not a fresh verification of local or remote state. The investigation was documentation/evidence work. The product discussion did not itself change application code.

The original fixture comparison used different synthetic datasets and host chrome. The fresh Hub fixture did not visibly mount Planner; Product subsequently supplied real Planner screenshots and deliberately revised its design. Do not equate synthetic fixture limitations, screenshot differences or assistant sketches with demonstrated production regressions. Real Product-provided screenshots establish the intended appearance of prototype cards, Files, Plan, report windows, Oath, capture, Inbox, task editing and Settings. They do not prove source-level behavior or animation timing. Recover those from the actual implementation.

## 1. Cross-cutting principles and scope

### 1.1 Product and architecture

- Itacan should be calm and straightforward. Expose useful functionality, avoid permanent controls that have no present purpose, and keep frequent operations readily available. Simplify where Product identified unnecessary complexity; do not silently simplify established behavior away.
- The standalone Phase 4 design system is the visual authority. Reuse its native controls, appearance families, typography, semantic colors, density, boundaries, focus, selection, menu and motion conventions. A prototype-faithful composition is not a request to copy its legacy CSS or host-specific implementation.
- Establish shared structure at the appropriate owner. A dashboard shell owns common spatial relationships; a panel header owns lanes and separators; a feature owns its data and state; a collection owns ordering and scroll; a working window owns the relevant body composition while the existing dialog owns common lifecycle. Reuse real shared object presentations where the same meaning recurs. Do not impose one generic card, row, window or state machine on semantically different operations.
- Make meaningful design parameters centrally discoverable and manually adjustable. Dependent geometry must be derived where relationships need to remain invariant. A design parameter is not automatically an end-user preference. Do not create a Settings option for every CSS value, a parallel token hierarchy, speculative extension API, or extra dependency merely to demonstrate flexibility.
- Preserve keyboard accessibility, readable/truncatable authored content, distinct focus and selection, valid native controls, asynchronous error/retry behavior, and meaningful reduced-motion behavior. No cosmetic effect may delay a domain commit or hide a usable operation. Reconcile any scoped visual exception explicitly in the convention registry and manual adjustment guide.
- Test real consumers using actual renderer paths. Laboratory demonstrations can help calibrate appearance but are not substitutes for the production renderer. Avoid duplicate temporary implementations and wholesale migrations before shared structure is proven with actual consumers.

### 1.2 Current target and deferred functionality

The intended Home has Calendar, Plan, Tasks, Workspaces and Progress. Full Project and Resource dashboards have Files, Tasks and Progress. Scheduled Plans are in intended standalone scope; the new Plan lifecycle supersedes the older draft architecture. The Oath is immediate-only for the current scope. History and Statistics are not to be crowded into Progress.

Explicitly defer / exclude from the current standalone reconstruction:

- Independent workspace Schedule and Project Roadmap, including their dashboard navigation affordances. Reconsider later as intentional product features. This overrides earlier instructions to retain workspace Schedule in standalone. Do not delete the prototype's functionality or data.
- Atlas, Music, app shortcuts and scheduled Oaths. Do not expose empty pages/controls or build speculative infrastructure for them. The future app-shortcut entry region is centered in the bottom bar, not the search row; no unused allocation now. Daily Brief is intended to appear automatically at an appropriate time in a future implementation, with possible revisit access from Settings, not a permanent bar command for this scope.
- Calendar Week and Month presentations and their view-choice preference, event creation/editing, task or Plan integration. The standalone Google Calendar provider is a deferred technical/integration question; it is not a blocker to defining the Agenda design or other structural work.
- General web/AI search and commands within search are longer-term ambitions, not current search implementation requirements. Do not expand search scope into unrelated features now.
- Additional productivity metrics, manual undetected-work report entry, and any other feature not explicitly commissioned. Deferred means no current requirement to reconstruct it, not authority to delete underlying data or features from Hub.

Strict Oath is an existing separately qualified prototype/platform feature; the latest discussion did not settle its standalone technical implementation. The Regular Oath workflow and the general Oath product decisions here are the target. Preserve the existing safety/recovery qualifications; do not claim Strict parity or implement new enforcement solely because the configuration surface has been specified. Determine scope separately before undertaking platform-dependent work.

### 1.3 Repository and verification constraints

Use the single ordinary checkout described in `AGENTS.md` (repository root `C:\Users\El_Baraka 2025\OneDrive\Obsidian Notes\Work`, application in `Itacan`). Verify its current branch and uncommitted changes first. Continue the appropriate investigation branch in that checkout, preserving unrelated work. Do not create permanent worktrees, clones or backup checkouts; disposable test fixtures/build artifacts are allowed. Do not rewrite or destroy Git history. Do not delete any existing Obsidian vault content. Standalone development test data can be reset when necessary, but distinguish test data from user/vault data and preserve the intended data contract. Keep production changes out of this reconciliation stage.

Use proportionate regression checks for actual changes. Retain the prior navigation-position, scoped-search, navigation-close and intermittent Project-reorder observations and native-platform/accessibility limitations with their original qualifications. Do not treat them as new regressions without evidence, nor silently declare them fixed. A later actual closure with unchanged source should use the existing lightweight closure process instead of rerunning unrelated suites. Avoid foreground-stealing test windows where the established automation supports that without compromising native tests.

---

# A — Application shell and dashboard arrangement

## A1. Shared dashboard shell and search

**Approved:** Home, full Project and full Resource share the established banner/cover, four navigation destinations, identity/metadata (including applicable date/week), search row and dashboard region arrangement. Remove the unwanted strip above the cover where applicable. Keep the established outer edge and vertical alignment contract (SPACE-07), independent scrolling and responsive reflow. The document desk is an independent composition, not another full dashboard.

The entire row beneath the dashboard identity is search only. There are no Work/Schedule/Roadmap controls, scope selector, Today's plan shortcut, App shortcuts, extra labels or unrelated commands in that row. Removing the Today's plan shortcut does not remove the Plan feature. No placeholder lane, empty reserved divider or blank space for future contextual controls. Keep the shell straightforward to extend with genuine contextual controls later if the product calls for them.

Search should visually read as a dashboard surface, consistent with the prototype Home search and surrounding panels, rather than a different-looking small form element. Reuse the theme's panel surface and an appropriate dashboard search boundary; keep a real accessible input with a clear focus treatment. Do not globally restyle all fields. The existing search height/edge alignment and inter-panel gap relationship remain the starting contract, subject to calibrated design changes explicitly recorded in Phase 5.

- Home search covers the entire Itacan library.
- Project and Resource search cover the current workspace, including its legitimate scoped items according to the existing association rules. No hidden global fallback or scope-switcher control.
- Intended search domain includes Projects, Resources, tasks, steps, reports, Plans (including Plan notes/text), files, folders, content within the relevant files/folders and presets. Exact coverage, indexing, ranking and result interaction require investigation when search is commissioned. Do not silently drop previously supported search results or mislabel unimplemented categories as available.
- Suggested placeholder labels are `Search Itacan…`, `Search this project…`, `Search this resource…`; exact wording is a proposed calibration, not an independently approved requirement.

**Supersedes:** Original A02/B05 command-rich toolbar, connected scope selector in the dashboard application of INPUT-07, standalone workspace Schedule retention, and existing dashboard command placements. The general INPUT-07 connected-input convention is unaffected for legitimate other consumers.

## A2. Navigation group

Retain the four independent navigation peers: **Home, Workspace, Last File, Presets**. No library-name label and no extra containing visual strip. Equal widths determined by the widest peer, not arbitrary individually fixed widths. Right-aligned for now; one clear adjustment point must permit a later deliberate change in alignment without restructuring the shell. Preserve existing context, route and Presets semantics.

The current navigation destination uses a filled accent appearance rather than the previous disabled-looking current state. Genuinely unavailable destinations remain disabled. Presets opens its menu; it is not a persistent selected route simply because the menu is open. Retain keyboard/focus and accessible state semantics, adaptive layout and the approved menu behavior. Do not force this navigation into a generic selection component if its semantics differ.

**Scoped supersession:** Phase 4H's retained navigation appearance. The general ordinary/primary/quiet button architecture and choice-group semantics remain authoritative.

## A3. Bottom bar

Use the prototype-like quiet bottom bar with the existing standalone 45 px height as starting point. The left group contains, in order, the Oath, Quick Add, Inbox, Log progress and Settings. Each uses an enlarged identifying icon, consistent hit area and spacing, no permanent visible text and no individual button border. Provide accessible names and useful native hover information. The actual bar height, glyph size, target and gap must be independently discoverable/adjustable within this scoped component. The containing layout responds to the bar's actual height; preserve responsive wrapping/reflow and avoid overlapping content.

Exact icon sizes, hit targets, gaps and any notification indicator remain calibration or open product matters. Illustrative sizes in the discussion were not approved numeric rules. Preserve the wider Phase 4E icon size roles elsewhere. No ordinary permanently allocated task ratio, Inbox count, Statistics, Music, Daily Brief or shortcuts command. The only approved active-state exception is the Oath status control specified in D5.

**Supersedes:** Phase 4F's retention of text-button bottom-bar composition, and earlier app-shortcut placement. Future app shortcuts may occupy a centered group, limited in number with possible overflow; details deferred.

## A4. Document desk and coordinated dimensions

Preserve the desk's independent navigation/rail, Last File and Preset state, document tools and existing open/close semantics. The original A03 rail drag-collapse/reopen difference (approximately 140/160 px thresholds, 170 px minimum open width in its previous contract) remains for a focused desk review; this discussion does not authorize applying dashboard layout changes to it or settle that interaction discrepancy.

Use shared dashboard row allocations, not independent heights for individual panels. Increase the coordinated allocations to accommodate the new header/subheader anatomy. E2.2 specifies the dependency between intentional card geometry changes and dashboard geometry. Keep the established arrangement and common outer boundaries, including full-height Files spanning the corresponding workspace rows. Do not equate a previous reference height (320/404 px) with a new approved final height.

---

# B — Panel identity, headers and controls

## B1. Shared header architecture

One live compact identity or expanded switching strip on the left; optional labeled controls centered relative to the whole header; quiet icon actions anchored on the right. All main panel identities have a leading panel icon and title. Exact glyph mapping should be recovered/established centrally in the existing icon catalogue, with the same semantic panel identity reusable throughout Itacan. The sketches did not establish exact glyphs for every panel. Retain the approved title/slot alignment and hit-area conventions. At actual width/content collision, keep the identity/navigation and trailing icon actions on the first row and move the center group intact to a centered second row as previously approved. Do not reserve an unused center region or distort widths to make empty slots match.

## B2. Trailing actions

The **only** main panel header icon buttons are quiet Lucide `plus` (creation, where supported) and `maximize-2` / `minimize-2` (expand/collapse). In that order. Use the existing local icon architecture; no new icon dependency. A single creation operation invokes it directly; Files plus opens the existing-style note/folder creation menu. No plus for Calendar. Use meaningful accessible names and native titles (e.g. New project, Add task, Log progress, Expand Files), not ambiguous glyph-only semantics.

| Panel | Main center region | Main right region |
|---|---|---|
| Calendar | Contextual **Back to today** only when away from calculated default | Expand/collapse |
| Plan | **Planner** on expansion only under [CP-01 B / CP-02 A](../../compact-plan-implementation/decisions.md) | Plus; expand/collapse |
| Tasks | None | Plus; expand/collapse |
| Workspaces | None | Plus (Project creation only); expand/collapse |
| Progress | None for compact; year-navigation placement in expanded to be calibrated | Plus (report creation); expand/collapse |
| Files | None | Plus (note/folder menu); expand/collapse |

The exact expanded Progress year-control placement is open; it must fit the established optional labeled-control architecture, not add unrelated header icons. The Calendar center exception comes from its latest detailed specification; it replaces the earlier provisional 'no center control' suggestion.

- Move Tasks grouping and Project sort preference to Settings; preserve their underlying semantics. No header layers/sort icons for these panels.
- Files sorting remains accessible through the Name / Modified / Created column headings. Remove the redundant main-header sort menu. General Inbox menu/sort conventions remain intact.
- Files preview is accessed through file context menu, including keyboard invocation. Remove the permanent header eye. Expanded Files is open by default according to a Settings preference (see C1 for remaining visibility state questions).
- The Workspaces main plus creates a Project, not a Resource. Projects and Resources subheaders remain text-only. Preserve the Resources expand/hide disclosure at its subheader; that independent control is not a violation of the main-header icon rule.

**Supersedes:** Nov 27 B02 visibility/grouping/sorting/creation/expansion icon lane, dashboard labeled creation buttons retained in Phase 4F, Files-header sort/eye application of prior menu/preview decisions. Retain general button, menu, focus, and selection architecture.

## B2.1. Main panel separator

Every compact and expanded main dashboard panel has a horizontal separator immediately beneath its header. Share the owner, with clear independent adjustment of thickness, horizontal inset/length, clearance above and clearance below. Start from the existing 1 px separator primitive; calibrate actual values and reconcile the prior header/body clearance without silently doubling space. This owner is distinct from outer panel boundary, internal content/section boundaries and working-window separators. Preserve density and cross-view alignment.

## B3. Workspaces subheader

The panel title is **Workspaces**, with its globally meaningful identity icon. Projects and Resources are separate text-only section headings. Move Active / Future / Shelved (with counts) to the right of the Projects subheader because they filter Projects, not Resources. Preserve existing single-selection fill and choice semantics. Retain the Resources disclosure at the right of its own heading. Introduce the necessary vertical room through coordinated dashboard sizing, not a taller isolated Workspaces panel. The optional center holds Planner only while Plan is expanded. Compact Home keeps the title, plus and Expand.

---

# E — Cards, lists and repeated content

## E1. Project cards

Product explicitly prefers the actual prototype Project cards over the standalone's top artwork/bottom caption/navigation-arrow design. Preserve diagonal artwork on the right, title and category on the left, context indicators for Plan and Oath, clipping, flat surface/boundary, hover and drag presentation. Remove the standalone bottom caption and navigation arrow. Use the actual populated prototype screenshots and source to recover the geometry and effects. The previously approved 138 px card height in compact and expanded is a starting point, not a constraint against later adjustment.

One shared Project-card presentation serves compact/expanded collections and an appropriate noninteractive preview. Expose separate meaningful adjustment paths for height, artwork coverage/horizontal position of diagonal, diagonal slope, image crop and title/category layout. These control the artwork/text partition coherently: changing it must leave the text in a readable region and not permit the image to obscure text. Derive dependent dimensions and clipping from that geometry. Do not freeze illustrative sketch values or substitute a new card design.

Project names wrap naturally within the available region, not an arbitrary two-line maximum. Keep the category visible where feasible and preserve context indicators. Exceptionally long names require accessible truncation rather than increasing one card's height, causing overlap or clipping crucial controls. Resolve the narrowest workable artwork/text/indicator geometry through actual content tests; TYPO-08 remains applicable.

## E2. Resource cards

Preserve the actual prototype's horizontally composed Resource cards: square inset artwork at the left, label centered in the remaining region, no navigation arrow. Fixed order: Knowledge, Research, Explorations, Inspiration. The previous Literature naming is replaced by Research in this target, but investigate identity/storage mapping rather than renaming or moving folders blindly. Resource cards and Project cards have independent structural owners. Ordinary square artwork starts from the approved 90 × 90 px reference. Complete fixed names remain single-line (TYPO-08). Responsive image reduction, to the previous minimum reference of 48 px before strip scrolling, remains the starting constraint; verify fit with actual geometry and text scale.

### E2.1. Derived uniform artwork inset

Product wants the top, bottom and left distance between the square image and card edge to be identical. Image size and card height are adjustable, but the equal inset is derived, not three separate adjustable values. Geometric outer-edge relationship: inset = (card height − actual square side) / 2. Account consistently for border box versus content box, so the visible measured distances agree. Preserve the square, vertically center it, anchor it at the derived left inset and center the label in the remaining area. Responsive resizing must honor this invariant as well as readable labels; the actual adjusted square side may differ from its preferred value when constrained. Avoid non-square shrinkage, uneven margins or a fixed-height card that no longer accommodates its artwork. The old independently adjustable inset proposal is superseded.

### E2.2. Coordinated dashboard sizing and protected spacing

**Product clarification:** Manually adjusting Project or Resource card heights should affect the entire dashboard's design allocation, not make Workspaces stick out. The dependencies must preserve intentional spaces between objects, including card gaps, heading-to-card spacing, separator clearance, section spacing and outer panel padding. Do not compress/stretch these relationships merely because a card dimension changed.

The card families own their dimensions, collection/section layout owns spacing, and the dashboard owns shared row allocations derived from the coordinated design. Keep Home's neighboring panels aligned; preserve corresponding Home/full Project/full Resource outer alignment and let full-height Files span the combined rows. Respect the earlier preference for uniform increase of panels while retaining their arrangement and relative size hierarchy. Establish one clear adjustment path and document how a card height change propagates. The actual formula and reference values must be proposed/calibrated using the actual dashboard, rather than treating the discussion's illustrative equal-pixel deltas as final arithmetic.

Distinguish design changes from ordinary content changes. Creating more Projects, expanding a task, changing status, collapsing Resources or receiving calendar events must not continually resize the dashboard; handle ordinary overflow through the existing intended scroll/collection behavior. Outer dashboard scrolling remains appropriate when the composed dashboard cannot fit. Do not resize individual cards to fill leftover space.

## E3. Project hover and dragging

Preserve prototype hover and drag effects for the cards, with one explicit correction: during a drag, update the visible order **as soon as the dragged card's center crosses the neighboring card's center**, not after pointer release or an arbitrary pointer offset threshold. In wrapped grids, use the actual measured layout/ordering to produce the equivalent stable row-major insertion behavior; demonstrate reversal and no jitter. Final persistence occurs once on accepted drop; cancellation restores the pre-drag order. No mutation of noneligible ordering tiers.

Retain Project sorting modes Custom / Recently accessed / Alphabetical / Category within each status and Plan relevance tier: direct → indirect → ordinary. Drag only in Custom, only where the existing tier restrictions allow. Preserve underlying custom order between sort modes and expansion states. Resources have fixed independent order. Investigate existing reorder defects and state owners as part of affected functionality, without assuming the previous intermittent defect has been resolved.

Recover hover transform, outline, drag proxy, movement and timing from prototype source; screenshots alone do not measure them. Treat prototype-faithful hover/neighbor animation as a narrowly scoped motion allowance, not a new global hover policy. Direct manipulation remains immediate; optional interpolation/decoration is suppressed under Reduced motion; persistence is not gated by animation. Update the scoped motion record and verify against MOTION-01–05.

## E4. Collection arrangement (preserve)

When Resources are visible, compact Workspaces has one horizontally scrolling Project row and the fixed Resource strip below. When Resources are hidden, retain the previous two-row column-major horizontal Project arrangement and underlying order. In expanded Workspaces, use four Project columns at ordinary width, row-major ordering, bounded vertically scrolling grid and fixed-order bottom Resource row. Preserve disclosure state across expansion, and let Projects use the released space when Resources are hidden. The narrowed-width fallback is determined by the actual readable card minima; do not force four columns or truncate fixed Resource names to meet an artificial count. C2 approves partial rows rather than quantizing the visible space to whole rows.

## E5–E7. Tasks and steps

Preserve the prototype's task row anatomy. Task title is primary; task location is a secondary line beneath it; due-date metadata is separately right-aligned alongside the title, as in Product's actual screenshot. The checkbox aligns with the title's first line. Preserve importance indicators, description indicator, completion presentation, step-count/disclosure and Plan/Oath relevance. Location presentation adapts to Home/workspace context: recover the already implemented prototype location and formatting rules, rather than inventing new breadcrumb/truncation rules. Recover date formatting, conditional metadata and full accessible labels from source. At narrow widths accommodate title wrapping and metadata without overlap; precise fallback is a real layout question, not authority to remove date information.

Task-row separators must be easy to test both visible and absent. Keep a task-row-specific adjustment path independent of vertical row spacing, panel-header separator, task-group boundaries, Files rows and window separators. The final default is deliberately **not yet chosen**; compare actual reconstructed rows with real content. Preserve visible meaningful grouping even when individual row lines are removed.

Steps appear naturally beneath the parent when disclosed. They are collapsed by default in both compact and expanded Tasks and preserve individual disclosure state when switching. Revealing them increases row height, not dashboard height. Retain actionable task and step completion and title interactions, nested indent/spacing, and count semantics. Task steps in the prototype editor have a circular identifying/completion presentation; preserve intended visual distinction where compatible with approved native accessibility/checkbox behavior. Investigate the existing scoped appearance rather than changing global checkbox styling. E6 applies to the Tasks list; do not impose its default on every editing context. Plan's concise execution entries remain appropriate and do not have to show all task details.

**Preserve Tasks semantics:** one list, default no grouping; grouping by due date or workspace where appropriate (workspace choice only meaningful on Home with multiple eligible workspaces). Grouping is a Settings preference, not a header menu. Keep the established Suggested order within groups, active Plan tasks pinned ahead of ordinary tasks, collapsible Future and Completed partitions, each eligible task appearing once. Preserve deferred-task eligibility, Home exclusion of Future/Shelved Projects where previously specified, scope and Plan/Oath markers. Check the original register's discrepancy between workspace grouping order (intended Home order versus observed alphabetical labels); do not inadvertently preserve the wrong ordering because fixtures happen to coincide. Scope and persistence of grouping/sort preferences remain an investigation item. No new task sort controls.

## E8. Repeated presentation boundaries

Use shared task presentation in list and task editor, common Plan-card anatomy in Planner and Make an Oath, shared location/destination selection where semantics agree, shared capture actions/attachment rows in Quick Add and Inbox. Preserve feature-owned operation semantics. In Add to Plan and Make an Oath, a task's checkbox is a noninteractive identity/completion representation, NOT the selection control; row selection cannot complete tasks. File selection, opening and preview, pending Plan selection and existing Plan membership, Inbox bulk selection, live task completion and historical snapshots are different states. Reuse appropriate appearance without merging operations, persistence or domain state.

---

# C — Expanded panels

## C0. Shared expansion host and motion

Expand within the dashboard area beneath search. Cover/identity/navigation/search and bottom bar remain outside the enlarged working surface. Home switch order: Calendar, Plan, Tasks, Workspaces, Progress; full Project and Resource: Files, Tasks, Progress. Fixed-order left icon strip, only active icon carries title; first fixed slot stays anchored regardless of which is active. Muted destinations remain discoverable by keyboard/pointer. Switch directly between expanded panels, with a coherent focus and scroll restoration path. Apply B's optional center and trailing controls. No extra Schedule or Roadmap registration. Do not apply a dashboard host to the document desk.

Preserve the approved Phase 4J MOTION-04 contract: panel-local translated/clipped 220 ms transition, zero initial delay, cubic-bezier(.2,.75,.25,1), derived 110 ms linear outgoing/incoming halves for header replacement and Plan/Tasks body replacement. Files explorer stays continuous, prepared preview enters with its local 110 ms ease-out; applicable reverse behavior on collapse. Workspaces cards continuous. Calendar retains existing events and reveals additional days after layout settles. Progress continuity must be reconciled with its new distinct rolling/annual heatmaps: preserve the report data and meaningful context, but do not attempt to keep obsolete History categories mounted or claim the two grids are identical. Investigate the appropriate compact-to-expanded replacement/continuity behavior and bring any material departure from MOTION-04 for approval. The prototype's extra 190 ms neighboring fade is not a required standalone effect. No scaling/squashing text, transient scrollbar artifacts, duplicate live headers, focus loss or delayed state commits. Latest request wins on interruption; cleanup and reduced-motion immediate final state must work on reversal, resize, navigation and remount. Test actual continuous and replacement consumers; the older MOTION-04 record is a future contract, not prior standalone implementation evidence.

## C1. Files

Preserve the prototype's three-region expanded composition: folder tree, file list, read-only preview. Full-height vertical separators, independently scrolling regions, breadcrumb and preview heading on a shared row. Proportional default widths and minimum widths are centrally adjustable, with **no user-draggable separators**. The separators are visual only. Keep the tree width when preview hides/shows where room permits; released space belongs to the file list. Narrow layouts use the established side-by-side/stacked fallback where feasible, selected from actual pane minima rather than a fixed screenshot width. The earlier approximately 740 px reference is not a final breakpoint.

### Root and breadcrumb refinement

The previously empty top-left region above the tree now contains a folder icon and workspace title, aligned with the breadcrumb and preview heading. Remove the redundant workspace root node from the tree; immediate child folders start at the first tree level. Breadcrumb is relative to that workspace root (e.g. Courses › Complex Analysis, not Knowledge › Courses › Complex Analysis). Preserve actual filesystem paths, associated Resource folder handling, permissions and workspace boundaries. The heading can provide a direct root-navigation action (proposed in discussion, retain equivalent root access in any case; verify exact click/focus treatment). The same relationship applies in compact Files where tree/breadcrumb are present. Do not generalize it into a global removal of workspace context from unrelated paths.

### Preview and interactions

Single click selects; double click opens regardless of preview state, with existing keyboard equivalent. Preserve the existing selected/open distinction, multi/range selection where supported, context actions, note/folder creation, document navigation and read-only preview. Preview is context-menu-only as an explicit action. Expanded Files has the preview open by default; Settings exposes the default. Prior explicit choice per workspace/session is the starting inherited behavior; investigate how to show/hide/reopen via context menu and how temporary choices coexist with the preference. Exact session/reset precedence and empty/unsupported preview treatment need clarification from actual behavior. Do not add a permanent eye, new header controls or drag splitters. Files Name / Modified / Created sort headings remain the sort controls. Preserve the independent document desk/rail.

## C2. Workspaces

Use B/E's same card anatomy, Projects status subheader and Resources disclosure. Preserve four columns at ordinary expanded widths, row-major grid, independent Project scroll and fixed bottom Resource row. **Use all available vertical space, including partially visible Project rows.** Do not stretch cards, quantize the scroll region to complete rows or add artificial whitespace for that purpose. Keep coordinated geometry, spacing, sorting and disclosure behavior.

## C3. Tasks

Expanded Tasks uses the full available panel width (no arbitrary max-width centered list). Reuse compact row anatomy, contextual metadata, step disclosure and unified list, including grouping/partitions, selection/focus and independent scrolling. More width does not imply a different task metadata structure. This deliberately accepts the possibility of distant right-aligned dates on unusually wide monitors; do not introduce a separate condensed body without approval.

## C4. Plan

Preserve the actual prototype's expanded three-column composition: **Earlier | selected/current date | Later**. Central region substantially wider than the two equal-width side regions; clear adjustable proportions, minima and spacing, independent scrolling. Earlier and Later show compact existing Plan entries; central region displays selected/current Plan card(s) according to the established chronological browser. Ordinary expansion retains the current compact object centrally. Earlier/Later navigation and historical/scheduled snapshot semantics belong to the Plan feature, not the host. Recover prototype anatomy/status/actions; reconcile with D4's revised lifecycle. Do not replace it with a vertical Earlier/Current/Upcoming stack or resurrect Days mode. The expanded header retains Planner and plus. [Compact Home decisions](../../compact-plan-implementation/decisions.md) govern execution, the finished preview and today’s remaining starts. Plus follows the ordinary new-Plan rules for today rather than implicitly changing the date based on a browsed historical card; Planner's footer date has its own explicit creation context.

## C5. Calendar — Appendix A governs

Agenda only in both presentations, using one underlying presentation/data behavior. External Google Calendar events only; no task-based fallback presented as the desired Calendar, no Week/Month, no period controls, no new calendar-management features. Retain exact relative-date formatting, sticky day headings, day-group separators, time/title alignment, single-line ellipsis, elapsed styling, all-day/multi-day rows, empty/disconnected/error states, continuous chronological scrolling, default scroll rule and return/reset semantics from Appendix A. **Back to today** is contextual in the header center; there is no plus.

Later product clarifications approved after the supplied specification:

- For the two next upcoming commitments, ongoing events do not count as upcoming. They remain unmuted until ended. All-day/multi-day commitments are counted once on their starting day, not repeatedly on each displayed date. Resolve integration-specific start/end semantics and the precise classification of current-day all-day events explicitly; do not let an arbitrary fake start time silently determine the result.
- If physical viewport space cannot show both upcoming rows completely, prioritize showing the next upcoming event fully. Account for sticky headings and separators.
- Expansion/collapse from the calculated default position recalculates the appropriate default for the new viewport. While browsing another date, preserve the visible chronological anchor as closely as possible.
- Synchronization and time-dependent updates preserve browsing context; do not auto-scroll each time an event ends. Recompute the target used by Back to today and returning to Home. Provide keyboard access to full truncated titles without making ordinary non-actionable event rows look like buttons.

The Google Calendar integration limitation is **explicitly deferred** to later technical/feature work. Investigate existing provider assumptions and establish an actual standalone provider scope before implementing that dependency. Structural work may use honest controlled fixture data to verify rendering/scroll, not imply live calendar connectivity. Do not invent a permanent fake calendar or retain native tasks in the target design merely because the external provider has not been commissioned. The transition strategy from current standalone's task-based Calendar remains a planning question. The Appendix A requirement to investigate the existing provider is retained for when integration is in scope, not a Phase 5 blocker.

## C6. Progress — Appendix B governs

Use the dedicated name **Progress**, not the earlier broad Activity/History panel. Compact has precisely 30 consecutive days including today, 5 rows × 6 columns, top-to-bottom then left-to-right, today bottom-right, yesterday directly above. No labels/numbers/dots/arrows/permanent legend. Underneath, centered `N reports in the last 30 days`, with correct singular/plural and actual report count, not count of populated days. Preserve semantic heatmap fills independently of accent, with today's accent-colored border not changing dimensions/fill. Use Phase 4A's approved Classic Light/Dark semantic scales and the appropriate theme-aware accent indicator. Zero-score recorded reports are distinct from absence of reports; report existence determines clickability. Hover/focus information and existing report-window access must use correct date and data. Maintain rolling update across midnight, suspension and calendar transitions. Compact heatmap adapts to shared panel allocation; square size, gaps, corner radius, alignment, summary clearance and today border geometry have clear adjustment paths, without overriding dashboard sizing.

Expanded has annual calendar-aligned heatmap, then chronological report list. Later approved C6.1 decisions:

| Topic | Resolution |
|---|---|
| Initial year and navigation | Current year; allow browsing previous years. |
| Future dates | Subdued and non-interactive; distinguish from real zero-progress dates. |
| Report-list scope | Reports belonging to displayed year. |
| Order | Most recent first. |
| Populated day | Open existing report window; do not filter the report list as an extra action. |
| Empty day | No click operation. |
| Scrolling | Annual heatmap stationary; independently scrolling report list. |
| Extra Reports heading | Unnecessary. |

Home represents library-wide reports; workspace Progress represents associated workspace progress and uses the same existing scoring/association semantics. Investigate exact aggregation and count behavior for a report that covers several workspaces; do not invent extra counts, synthetic records or a new scoring model. Use same report data across compact and expanded. Preserve reporting functionality, editing/deletion/creation and keyboard-accessible date identification; use actual semantic colors. No decorative daily shifting animation. Exact year-navigation control placement, heatmap dimensions/label positioning, response at constrained viewport and multi-report window behavior remain calibration/investigation matters.

History categories for completed Tasks, historical Plans, Oaths, general activity and additional statistics are not in either Progress presentation. Keep underlying data and legitimate access (D9), and reconcile actual destination scope rather than deleting historical functionality. This supersedes B06's five-category History in Progress and the earlier sleeping-panel exploration. The sleeping-panel concept is not an approved addition to this design.

---

# D — Working windows

## D1. Common anatomy and sizing

Reuse the existing dialog lifecycle and common control architecture. Standard header (meaningful title, identifying icon where applicable, optional contextual subtitle/control, close action), full inset content-width header/body separator, content region, full inset content-width footer separator when a footer exists, footer actions. Never shorten separator to footer button width. Respect independent internal section/row boundaries. Keep Phase 4D 12 px modal radius and existing density-based separator clearance as authority unless a scoped recalibration is required. Existing Phase 4F peer allocator: equal width determined by widest peer when it fits; intrinsic if one row otherwise fits; wrap appropriately; independent leading actions stay independent. A single action is intrinsic. Preserve principal/destructive/cancel semantics, keyboard focus, nested dialogs, pending guards, errors/retry, validation, accessible dismissal and return of focus.

Two sizing behaviors, explicitly approved:

- **Content-driven:** short prompts, confirmations, Project creation, task/report forms as appropriate; grow with content up to a viewport-aware maximum, then scroll relevant body while keeping essential header/footer reachable.
- **Allocated working space:** Planner, item picker, location browser, Inbox, Settings and other substantial interfaces where stable working space matters. Per-window or coherent family dimensions may differ; centrally discoverable adjustment paths, viewport-aware maxima, meaningful independent body/region scrolling as appropriate. Do not force all windows to one width/height or one scrolling mode. Assign other windows from their actual content and existing approved behavior, not a speculative universal component.

Statistics retains its applicable filter and no-action-footer exception. Name prompt remains intrinsic. Existing unreviewed windows preserve legitimate functionality and are not redesigned implicitly. If an inconsistency is discovered, identify it with the specific consumer before changing its behavior.

## D2. Project creation and category management

### D2.1. Project creation

Replace the fragmented prototype category-first/window chain with one content-driven **Create project** form: Project name and required category selection, Cancel / Create project. Every Project must belong to a valid category (A approved). Category supplies existing defaults/inheritance (recover actual semantics). The additional entry point **New category** can open the same consolidated category editor used by Settings. Returning from successful category creation preserves the entered Project name and selects the new category. Cancellation preserves the parent form's draft appropriately; handle failed writes/validation using shared dialog semantics. Do not create placeholder Projects or orphan files on failed/cancelled creation.

### D2.2. Category editor and access

Centralize existing category management in Settings, under Workspaces/Project categories. From Project creation one may select an existing category or create a new one; existing category edit/delete are Settings-only (A approved). Replace per-category management menus in the creation interface with a focused creation flow. Consolidate category name, image/placeholder and optional associated Resource folders in one reusable category editor for new/edit. The prior suggested card preview should reuse real Project-card anatomy if included; detailed editor arrangement and folder chooser presentation remain to be calibrated, not copy the sketch verbatim. Existing artwork/association operations are preserved, app-shortcut configuration is deferred. Do not silently revise inheritance or associations on existing Projects; investigate actual semantics and safe update behavior.

### D2.3. Deletion

A category is deletable only when no Project belongs to it, across Active/Future/Shelved alike (A approved). Disabled entry and understandable explanation when in use. No cascade deletion of Projects or files and no mandatory bulk reassignment workflow. Retain individual Project category reassignment so users can clear usage. Validate at the authoritative data layer as well as the UI; do not rely on a stale count. Recover any legacy missing-category data handling separately.

## D3. Progress report creation/edit/view

Preserve the prototype's report composition. Report identity/icon/title and right-aligned date, workspace cards with square artwork, name, category and rating; 0–4 equal-size rating options in editing, reflection field, View work done disclosure, task-progress and file/workspace-activity evidence. Read-only and edit/create reuse appropriate report and workspace-card anatomy, without conflating interactions. Main Save/Cancel and read-only actions retain their correct context. Use the same date format in the presentations and avoid redundant editing-date text (suggested refinement; calibrate exact text, e.g. 29 September 2026); consistent typography roles for evidence headings. Preserve actual report-window semantics as requested, not unrelated additions.

**Approved structural improvement:** single scrollable window body. Window grows with content until viewport-aware maximum. Header/footer remain stationary. Workspace cards and expanded evidence lists grow within the body; remove competing nested vertical evidence scroll areas. Use disclosures to manage lengthy evidence. Keep card/heading/row spacing, image geometry, rating dimensions and reflection height centrally adjustable with coherent relationships. Verify very long task evidence and many workspaces do not obscure footer or trap scrolling.

**Preserve earlier reporting rules:** zero rating distinct from unset; existing scoring/semantic heatmap colors; reflection and recorded evidence; automatic rows for recorded work only, retain saved evidence-free rows; no obsolete Focus/current-Plan section or manual Add workspace. Detected PDF reading may make report offering appropriate but is not fabricated evidence or automatically an evidence-free row. Keep conditional close-report prompting and correct report history, creation/edit/delete behavior. Reconcile standalone's known differences with the intended report scope when actual feature reconstruction is commissioned.

## D4. Planner, Plan lifecycle and Add to Plan

### D4.1. Planner composition

Retain allocated stable working space, stationary header/footer, single scrollable Plan body. Remove **Focused / Full day** modes. Independently expandable Plan cards replace them; multiple cards may remain expanded. Preserve recognizable chronological Plan card anatomy, notes, item representations, timestamps, state indicators and management actions. Use one chronological collection for the selected date, no separate Drafts section. Keep centered date picker/previous/next navigation in the footer and New Plan on the right. The date governs both viewing Plans and creation context, not merely filtering. Preserve correct selected-day navigation and any compatible draft edits/scroll/focus through nested operations. The exact visual prominence of selected versus active card and default disclosure/focus behavior should be established from actual use, with the new card opened for editing as in prior creation flow.

### D4.2. Replacement lifecycle: no undated drafts

This is a deliberate functional change to prior D01–D03. Every new Plan appearing in the Planner has an assigned starting date/time. The default is the current clock time on the selected date. Position Plans chronologically by starting time and reposition when that time changes. There is no separate persistent undated Draft Plan domain state and no Drafts collection. A temporary creation/editing state may be necessary to avoid committing destructive side effects before user confirmation; it must not resurrect undated drafts under a different label.

| Creation context | Approved behavior |
|---|---|
| Today, no active Plan | New Plan starts immediately; note/items editable as previously intended. |
| Today, active Plan exists | New card appears with current start time prefilled. Confirm the new starting time before a committed immediate replacement. Do not terminate the active Plan merely by opening creation. User can change start time to later. |
| Future date selected | Prefill selected date + current clock time; create a future scheduled Plan when valid/committed, never activate it today. |
| Past date selected | New Plan disabled. |

Cancellation of provisional creation leaves existing active Plan intact. Retain safeguard that date/time-only empty provisional entries cannot displace existing Plans; note or assigned item counts as content under prior rules. Preserve empty provisional editing/retry safety where compatible, without adding persistent undated drafts. Exact confirmation affordance, when a nonempty future Plan is committed, treatment of unfilled date/time fields and cleanup of empty newly active or scheduled cards require explicit reconciliation of the old lifecycle with the new one. Do not silently infer that confirming a field means permission for a replacement in all cases. Existing persisted undated drafts (if any) need an explicit migration/disposition plan, not unapproved loss. Standalone currently lacks much of the prototype future-Plan lifecycle; this is real feature work, not a visual-only refactor.

### D4.3. Starting-time editing and preservation of domain rules

An active Plan can be moved to a future starting time, converting it to scheduled and leaving no active Plan. No active-Plan rescheduling during an ongoing Oath. Rescheduling must not undo recorded work, reactivate archived Plans or modify historical snapshots. Historical Plans retain their starting times. Reject duplicate starting instants. Keep the user's Plan intent rather than silently filling a newly empty active slot with an unrelated previous Plan.

Preserve previously approved scheduling/lifecycle rules not superseded by this redesign:

- At most one global active Plan; scheduled activation occurs at its local starting instant. A committed new immediate Plan may replace the active Plan after the required confirmation, and an automatic due Plan preempts an unfinished active one under the existing Time ran out history contract.
- Finishing a Plan is distinct from deleting it. Early Finish leaves the active slot empty until a later scheduled activation (or valid new immediate creation). Preserve historical status, note/item snapshots and recorded task states. Midnight expiry and handling of missed/never-started Plans retain the previous rules unless a concrete conflict is surfaced.
- Preserve task/Plan relevance changes, automatic scheduler on restart/day change, collision prevention and restrictions while an Oath is underway. After fulfillment in continued Oathbound mode, preserve prior Update Plan / Continue current Plan prompt and subsequent handoff/history semantics for due Plans. The new immediate-only Oath scope does not remove scheduled Plan activation.
- Keep Plan edits/additions subject to existing active Oath protections: cannot delete or empty the active Plan while required by an ongoing commitment; validate Oath subset and applicable item restrictions. Recover actual semantics rather than infer new guards from the UI sketches.

**Open / investigate:** precisely how editable active start times interact with historical timestamps and preemption records, now/future confirmation and empty provisional cleanup, simultaneous/overdue activations, midnight and restart, existing data representation, exact rule for any selected-day change when editing a card, and safe handling of changes during Oathbound fulfillment versus pre-fulfillment. Product approved the broad new lifecycle and rescheduling; technical design must not make unreviewed domain changes to fill gaps.

### D4.4. Add to Plan

Preserve existing Tasks / Files / Workspaces selection modes, equal-width segmented controls, search, workspace filtering, file browsing, breadcrumb and result region, stable allocated window, stationary Cancel / Add selected (N) footer. Selection persists across mode changes, filtering and browsing where consistent with existing picker semantics. Recover task eligibility, context, duplicate prevention, already-in-Plan behavior, actual selection persistence and file navigation from prototype. Align root/breadcrumb treatment with the shared location/browser relationship where appropriate without losing root access. Existing folder rows navigate unless the actual authorized feature supports a distinct eligible item operation; do not introduce folder selection as a new item type.

**Correction:** the checkbox displayed on a task is not a selection checkbox. It identifies task/completion state. Clicking it or anywhere in the row for this picker must not complete the task. Select the row using the existing pending-selection treatment (distinct from already-in-Plan indication), preserve file icons and workspace artwork. Do not add explicit selection checkboxes to every item type. Ensure accessible selectable row state, appropriate keyboard actions and accurate total selection count. Preserve existing Plan item types and their underlying data. Reuse shared row presentation only to the extent that operation semantics agree.

## D5. The Oath

### D5.1. Scope and setup

Immediate Oaths only in current standalone. Scheduled Oaths are desired eventually but deferred because the future-Plan association and invalidation cases are not worth resolving now. Remove the entire When will your Oath begin? / Now / date-time selector section. Do not schedule commitments, create a hidden scheduling service or silently transfer scheduled commitments between Plans. Scheduled **Plans** remain in scope.

Make an Oath requires an active Plan and a nonempty subset of eligible task/file/workspace items from it, including multiple workspaces when applicable. Workspace selection does not imply all descendant items. Preserve appropriate Plan/Oath eligibility and guards. Do not preserve standalone's alternative until-ended/selected-task fulfillment criteria as the target Oath design: **time alone determines fulfillment**, not completion ratios or whether all selected tasks are finished.

The work-selection section presents the actual **Active Plan** card, like the Planner. Reuse common Plan-card anatomy (title, start time, note, ordered item representations and relevant context). This is a read-only selective mode: no Add to Plan, Delete Plan, editable time/note or ordinary task completion in that card. Row selection follows the same mechanism as Add to Plan: task checkbox remains a noninteractive identity/completion representation, workspace/file retain icons, selection indicated by row styling and accessible state. Selecting items does not modify the Plan. Preserve the Plan's note when present and don't create redundant standalone list of items detached from its Plan identity.

### D5.2. Duration

The Oath is primarily for getting started, not the entire work session. Maximum commitment length **60 minutes**. Presets: 25 minutes, 50 minutes, 60 minutes, Custom. Custom uses minutes only, positive valid duration up to 60; exact minimum/increment and validation text to calibrate. Reveal custom input beneath the equal-sized options rather than nesting an interactive form control in the selection button (proposed treatment carried in the agreed final setup sketch). No hours selector or 90-minute option. Preserve the additional existing restriction that an immediate Oath cannot run beyond the next scheduled Plan's starting time. Review/commit only valid commitments; revalidate if the Plan or schedule changed before taking the Oath. No automatic shortening or silent substitution of selected items.

### D5.3. Review, active and completion

Retain the distinct Make an Oath → Review your Oath workflow and the prototype's review composition: selected terms/items and duration, accurate during/ending information, distinctive declaration at bottom. Remove start-time selection redundancy where appropriate to immediate-only scope; review content must accurately describe actual mode/restrictions, not a promise unsupported by enforcement. Preserve explicit Take the Oath and Back actions, scoped declaration appearance consistent with the approved visual system, normal body scrolling and stationary actions. The actual completion UI was not reviewed via screenshot; preserve established time-only and continued fullscreen/Oathbound behavior, with final details investigated later.

Preserve prototype Oathbound indicators on applicable Workspaces/tasks and muted/locked unavailable cards, with actual eligibility/accessibility and existing restrictions. Regular early exit uses the approved Break your Oath confirmation and acknowledgement. Keep Oath principal/safe initial focus, Break Oath framed destructive entry in its established placement. Strict behavior, if later commissioned, must respect its existing separate platform/safety/recovery contract; no new in-app early-exit promise and no removal of OS/recovery controls as part of visual work.

### D5.4. Bottom-bar status exception

Idle bar has the ordinary icon-only Oath control. While Oathbound before fulfillment, the control expands into a highlighted **Oath icon + remaining time** (e.g. `25m`), no task-count completion ratio. Upon fulfillment replace the time with **Fulfilled**. It remains highlighted while the user continues Oathbound and returns to ordinary icon when leaving that mode. Remaining bar controls retain their height/appearance; scope the exception to the active Oath status, allowing the natural width change without disrupting the rest of the shell. Use existing theme-aware accent roles, readable status, keyboard access and actual timing service. Exact countdown rounding/display at sub-minute values is an open detail; no artificial progress metric. Fulfillment does not force the user to stop working. The 60-minute cap applies to the commitment, not post-fulfillment continuation.

**Supersedes:** scheduled-Oath setup, older duration guidance, 90-minute preset/hours input, visible task completion ratio, prior standalone alternative fulfillment options as target. Does not change scheduled Plan handoff guards or erase historical Oath records.

## D6. Quick Add and destination selection

Preserve the prototype's compact capture workflow rather than force all operations into a single large form. Main Quick Add has header, text capture area (Phase 4G 90 px starting contract), three equal-width action tiles **Create task… / Create note… / Add to note…**, full-width **Choose files**, footer Clear and Send to Inbox. In file-capture presentation preserve staged attachment thumbnails/names/sizes, individual X removal, Choose more files, Add files to… and Send to Inbox. Keep actual draft/cancel/validation/persistence behavior and explicit operation semantics. Quick Add X removes the staged attachment; it is not a file delete. Reuse ordinary task creation editor with captured text prefilled. No new title field in Quick Add Note location; preserve existing generated-name behavior and naming collision handling according to source.

The Note location / Text location / File location / Task location windows share one coherent destination-selection architecture: workspace selection (existing artwork/name/type row), location breadcrumb and scrollable eligible child list. Use folder destinations for create note/add files, an existing eligible note for append, valid task locations for task placement. Preserve underlying eligibility, permissions, workspace associations, current draft, cancellation/return and success behavior. Root-relative breadcrumb/navigation is the proposed shared extension of C1.2 (leading folder/root action rather than duplicating selected workspace name); verify actual appropriate root affordance in these windows. Do not lose the ability to navigate to a workspace root. Location windows retain stable allocated working space with reachable confirmation/cancellation.

**Approved header treatment B:** icon, title, appropriate contextual subtitle and close only; remove right-aligned quoted/truncated captured text/file name. A contextual subtitle may use singular/plural for one/multiple files. Reuse shared picker rather than copying markup per operation; different operation semantics remain feature-owned.

## D7. Inbox

Retain the two-column architecture of the actual prototype: framed captured-item list left, framed processing interface right. Both rectangles have aligned upper/lower boundaries and clear adjustable proportions and minimum widths. No isolated flat/unframed columns. No need for user-draggable dividers (centrally adjustable layout is the accepted direction). Keep the window's allocated working space. Header followed by shared browsing toolbar across both columns with search, visible labeled **All / Texts / Files** filters and counts, and a sort icon opening the existing sort menu. This is intentionally not the dashboard search-only convention. Preserve meaningful selection and search/filter/ordering data semantics. Search should operate on relevant captured text and file names according to agreed Inbox scope; exact query matching, counts under filters, handling of hidden selected items, current edit/draft state and multi-item search interaction remain to be investigated. Do not silently discard unsaved capture/selection on filtering.

Retain existing row selection styling, icons, capture metadata, text content editing and file Open action; reuse Quick Add processing tiles and attachment rows where appropriate. Single text uses the horizontal three action tiles where room permits. Multiple text and file actions, existing Clear selection and bulk eligibility follow the prototype; X in multi-file selection removes only that entry from selection, not from Inbox (unlike staged Quick Add). Preserve distinct delete/processing semantics and asynchronous success/failure, item removal only after the actual operation succeeds where appropriate. Use D6 destination picker and D8 task editor. Preserve existing Delete and Close placements (not approved for relocation/removal). Full-width separator below both framed regions and existing outer footer with Close; retain applicable right-region internal action separator. Native menu and destructive-action conventions remain applicable.

**Open:** narrow responsive composition. The original choice between stacked list/detail and replacing list with detail plus Back was not approved; investigate both with real 620 × 710 (reference) and other constrained states, keyboard, editing and multi-selection. Do not treat the earlier recommendation of stacked layout as a settled Product decision. Present any consequential choice for approval. Keep the actual chosen fallback accessible, preserving list/selection/draft/scroll/focus as appropriate.

## D8. Add and Edit task

Retain the prototype's fundamental shared task editor. The top rectangle is an **editable live representation of the task that will be created/saved**, not just a generic fields container or separate static preview. Use shared task anatomy consistent with E5–E7, with appropriate editable capabilities: title, actual completion control, location, nested steps and counts, importance stripe, right-aligned date metadata, description indicator and completed styling. Preserve full readable context and the ability to add/manage steps. Use D6 task location picker, including valid workspace/file/folder selection. Real task completion inside the editor is distinct from noninteractive task symbols in the Plan/Oath pickers.

Below the live task are expandable start date, due date, importance and description sections. Preserve prototype's configured-property checkmark and Add/Change/Edit wording; do not redundantly repeat property values alongside lower controls when the task itself already shows its state. Keep appropriate native input semantics and prior importance choices/validation.

**Approved interaction change:** remove individual Clear / Done / Apply (and local Cancel) buttons within each property specification. Valid changes update the temporary task state and live representation immediately. The sole persisted edit/create commit is the window's main Save / Add task. Cancelling discards unsaved edits. Retain a way to remove optional values through the corresponding input/selection (not an extra footer for each property), e.g. clearing date/time or description and deselecting importance as appropriate; determine accessible concrete mechanics from native control behavior and validation. Handle partial/invalid dates and unfinished steps explicitly without silently persisting invalid state. Preserve existing deletion protection, Save/Cancel/Create principal action, native checkbox semantics, task scheduling and description behavior. Window is content-driven up to bounded height with appropriate body scrolling. Do not use prototype local commit widgets simply because they exist in old source.

## D9. Settings and relocated functionality

Retain actual prototype Settings structure: stable allocated window, persistent left text-only navigation with highlighted current destination, adjustable width, vertical separator; independently scrolling right content; page title/optional description, section titles and separators, label/description on left, control on right. No ordinary global Save footer required. Ordinary preferences apply immediately (as established by their actual standalone behavior); category editing and other transactional operations retain explicit Save/Cancel. Preserve existing semantic controls and accessible navigation.

**Approved: only destinations with implemented functionality are visible.** Do not show placeholder Atlas, Music or empty pages. The sidebar is extensible without creating fake options. Do not copy the prototype Appearance page's nonfunctional visual placeholders. The already implemented standalone Phase 4 preferences are authoritative, including its actual theme/accent, font/text-size, density and System/Reduced motion architecture. Do not reintroduce coordinated-colors switch, arbitrary corner-style option, theme-mode or extra density choices just because pictured in the prototype. Preserve legitimate existing functional settings. Design-level geometry adjustment remains in the code/manual guide, not in Settings unless explicitly requested.

Intended destination responsibilities (exact sidebar taxonomy and section naming are subject to implemented scope):

| Responsibility | Natural placement |
|---|---|
| Project sort preference and Project category creation/edit/deletion | Workspaces |
| Task grouping preference | Tasks |
| Expanded Files default preview visibility | Files & Data (or coherent actual Files preference section) |
| Applicable Oath settings | The Oath |
| Access to historical Tasks, Plans, Oaths and general activity removed from Progress | History |
| Existing Statistics, including legitimate scope/range/metrics | Statistics, accessed from Settings rather than Progress |

History and Statistics are accepted relocation directions, not authorization to create a new general analytics product or assume all five old categories already have standalone parity. Preserve access to existing records while transitioning. Exact History interface/navigation and when missing categories are reconstructed belong to later scoped work. Do not surface a History placeholder without functionality or remove existing access before a valid replacement is available. Preserve existing Statistics filter behavior and no-footer layout where appropriate; avoid moving unrelated metrics into Progress. Actual grouping/sort preference scope, defaults, persistence and Settings placement should be proposed against real state owners. Atlas, Music and other deferred options remain absent until their feature is implemented.

---

# 2. Supersession index for the original Phase 5 register

Use this table to amend the earlier registry without erasing its provenance. Retain unaffected portions of each record.

| Earlier record / convention | Latest disposition |
|---|---|
| A01 | Preserve shared shell/registrations/desk distinction; coordinate new heights. |
| A02, dashboard INPUT-07, Phase 4F bar | Search-only scoped row; remove contextual commands/scope selector; independent right-aligned navigation peers with active accent; icon-only bottom bar plus Oath exception. |
| A03 | Preserve independent desk; drag hysteresis discrepancy remains open for later scoped desk work. |
| B01/B02, Phase 4F dashboard labels | Shared identity icons, main right plus/maximize/minimize only, separator, center Planner/contextual Calendar, Projects status in subheader. Preserve narrow fallback. |
| B03 / MENU-03 Files application | Remove main eye/sort; context-menu preview, default expanded open setting, heading sort; root title + relative breadcrumb, non-draggable regions. Preserve selection/open and responsive preview. |
| B04 | Keep task semantics; grouping preference Settings rather than header, prototype location/date anatomy, test optional row separators, step defaults. |
| B05 | Appendix A supersedes all Calendar modes/navigation; Agenda Google events only; workspace Schedule excluded for current standalone; provider deferred. |
| B06 | Appendix B supersedes broad Progress/History categories; dedicated heatmaps/reports; relocate History/Statistics access, preserve data. |
| C01/C02 / MOTION-04 | Preserve host, switching, timing and continuity; reconcile new Progress and Calendar bodies explicitly; scoped card-motion allowance not global motion rewrite. |
| E01 | Workspaces panel title (not Projects), text-only Projects/Resources, status subheader, bottom strip and scroll; partial rows approved. |
| E02 | Keep relevance tiers and sort semantics, move preference to Settings; center-crossing drag correction. |
| E03 / TYPO-08 | Prototype diagonal and inset artwork, natural wrapping, fixed Resource labels; derived equal image inset, coordinated dashboard geometry. Numerical dimensions are starting references. |
| E04 | Shared presentation with semantic separation; no universal row/card or selection checkbox. |
| D01–D03 | Preserve expanded three-column browser, centered Planner, single active Plan/scheduler/snapshots/Oath guards; replace undated drafts and Focused/Full day, editable assigned starting times and safe confirmation/rescheduling. |
| D04 | Preserve revised report semantics, prototype card/view/editor; single body scroll. |
| D05–D06 | Common separators, footer allocator, content-driven vs allocated sizing; scope new task live editing, category editor, Settings. |
| D07 | Preserve capture/processing, shared location selector without quoted title; Inbox shared toolbar/search and both framed columns/footer. |
| D08 | Immediate active-Plan subset Oath; 60 min max/time-only; prototype review, read-only Plan selection, highlighted countdown/Fulfilled; scheduled Oath deferred, Strict separately scoped. |
| Earlier sleeping/resting panel exploration | Reference only. No sleeping panel system introduced. |

# 3. Remaining planning questions (not a new general design review)

Most visible relationships have been settled. Do not re-ask choices already approved. Investigate concrete technical and responsive edge cases, give proportionate recommendations and request Product judgment only for meaningful remaining choices.

| Area | Remaining work / decision |
|---|---|
| A/B/E geometry | Exact shared dashboard allocation formula and reference dimensions; header separator/inset/clearance, panel icon mappings, bar icon/target/gap, actual card artwork geometry and responsive text fit. Prototype actual values first where compatible; calibrated visuals, not assistant sketch measurements. |
| Search | Actual scope/index/result semantics and deferred capability coverage; preserve library/workspace boundaries and truthful feature exposure. |
| Desk | Prior drag collapse/reopen gap, preservation of rail state, preset and Last File behavior if touched. |
| Collections | Task row separators default; grouping/sort preference scope; narrow card/strip fit and center-crossing reorder in multiple rows. |
| Expanded host | Actual interruption/focus/scroll restoration and Progress transition compatibility; preview menu hide/reopen, default vs session override, responsive region minima; clickable root-heading detail. |
| Calendar | Appendix A remaining integration/date/range questions with deferred standalone provider; exact all-day/multi-day classification and default anchor behavior under edge cases. |
| Progress | Year-control placement, grid calibration/accessibility, future/padding cells, zero-score versus no-data click/tooltip, workspace association/count and multiple-report semantics. |
| Category management | Existing inheritance/associations, default art, selector/editor detailed arrangement, preview reuse, validation/deletion integrity and legacy identity. |
| Planner | Confirm/commit/cleanup and scheduling details described in D4; migration of old draft data; active rescheduling and Oath collision safety, default disclosure and correct selected-date creation. |
| Oath | Completion window details, precise countdown, maximum and next-Plan collision validation, actual Regular/Strict implementation boundaries and safe enforcement/recovery. |
| Quick Add / Inbox | Picker root affordance, actual destination eligibility, search/selection/draft persistence, constrained Inbox layout decision. |
| Task editor | Live unsaved invalid/clearing behavior, nested editor/step interactions, native completion semantics. |
| Settings | Actual functional destinations, preference scope/persistence, appropriate History access and Statistics transition. |

Where actual source inspection or a prototype reproduction can resolve a fact, do that rather than ask Product to guess. Where the source conflicts with a settled latest requirement, record the conflict and propose a scoped change. Report all assumptions, blockers and limitations. Explicitly identify any newly proposed visual or functional decision, rather than claiming the whole specification is an approval of its implementation details.

# 4. Next stage: reconciliation and implementation planning

## 4.1 Authorized next activity

This specification is for a **documentation and codebase investigation pass first**. Verify current checkout/branch/base and relevant governing documents. Compare the latest product requirements against both standalone and Hub source/actual evidence. Update the original Phase 5 records with explicit supersessions and remaining dependencies; do not destroy older dated records. Produce a concise proposal with:

- A traceable requirement-to-owner map (current source, target structure, approved/partial/missing, scope, dependency, relevant convention, actual adjustment point).
- A clear distinction between existing shared infrastructure, specific structural changes, actual Home/interface reconstruction, domain/feature reconstruction and deferred work. Identify where actual consumers should be used to validate an abstraction rather than making an empty framework or rebuilding the same UI twice.
- Concrete architecture alternatives only where needed, reuse of the approved Phase 4 owners, no speculative dependency or generalized framework. Explain code-level adjustability and dependent geometry ownership; demonstrate how one adjustment flows through appropriate consumers.
- Proposed implementation order with dependencies and acceptance checks, small enough to verify meaningful coherent work. Surface consequential product questions and known limitations before implementation.

## 4.2 Phase boundary guidance

The established roadmap distinguishes Phase 5 structural foundations, Phase 6 actual Home reconstruction, Phase 7 application-wide adoption and explicitly scoped remaining functionality, Phase 8 verification/cleanup and alpha readiness. These are not blanket permission to implement all missing Hub features. A host/card/row/window abstraction cannot deliver scheduler, calendar provider, report evidence or Oath enforcement parity by itself. Plan actual feature dependencies alongside real consumers so structural work is useful, not throwaway. If an approved visual target depends on missing domain capability, state that explicitly, sequence it appropriately or propose an honestly limited verified consumer; do not imply feature completion from a mock screen. Do not schedule a complete redesign in a single unreviewed implementation step merely because the product discussion is complete.

The next deliverable should recommend the concrete Phase 5 boundaries and batches and identify what belongs later. Product reviews that implementation plan before production changes. This consolidation does not choose exact file splits, CSS token names, APIs, new dependencies or numeric dimensions beyond the existing reference conventions.

## 4.3 Acceptance themes for the later implementation plan

- Real Home/Project/Resource edges, coordinated heights, protected spacing, narrow layouts, supported density/text scales and both Classic themes. Reversible card size changes preserve image inset and dashboard alignment and do not alter normal runtime content sizing.
- Header identity/center/right controls, correct icon mapping, separators, no duplicate live controls, keyboard discoverability and all intended command routes. Scoped search and active navigation retain semantics. No placeholder affordances.
- Prototype-faithful artwork/cards/rows, long and narrow content, hover/drag center-crossing/reversal/persistence, relevance tiers and fixed Resource names. Test task separators without global border changes.
- Shared expansion host tested with actual continuous/replacement consumers, reduced motion and interruption. Selection/scroll/focus preserved, Files preview rules, expanded full-width Tasks, partial Project rows, three-region Plan.
- Calendar and Progress acceptance criteria in the appendices plus approved clarifications, without claiming external integration before it exists. Real date boundary, scoring/count/scope, update and scroll-anchor checks.
- Dialog sizes, separators, equal footer peers, close/cancel/error/retry/focus, real form/picker interactions and narrow behavior. Category constraints, live task preview with commit/cancel separation, report evidence without nested scroll, distinct pending selection/actual completion, Inbox processing and shared picker semantics.
- Plan lifecycle scenarios, Oath safety and timing are domain tests as well as UI tests. Include no active vs existing active, immediate replacement confirmation and cancel, future date, empty provisional entries, duplicate start, reschedule, automatic handoff, restart/midnight, historical immutability, Oath overlap and post-fulfillment handoff. No false fulfillment on task completion. Validate no scheduled Oath affordance, 60-minute max, and icon/time/Fulfilled status.
- Preserve underlying data and access to existing useful functionality; verify intended exclusions do not destroy Hub content. Historical test qualifications remain accurately reported. Do not rerun unrelated full suites simply to close a documentation change.

## 5. Source record and appendices

- Product discussion, 4 December 2026, following the original Phase 5 structural investigation. Latest explicit user choices and accepted refinements above, including the subsequent actual prototype screenshots.
- Original investigation files supplied in the conversation: `decisions.md`, `README(2).md`, `briefs.md`, `findings.md`, `provenance.md`, `windows-and-collections.md`, and evidence sheets. Refer to the repository's original Phase 5 directory for canonical names and linked source.
- Appendix A reproduces the Product-supplied `Calendar_Panel_Redesign_prompt(1).txt` in full. Appendix B reproduces `Progress_Panel_Redesign_prompt(1).txt` in full. Their original text remains intact, including questions that were subsequently answered or deferred. Sections C5 and C6 here record the later resolutions. Earlier appendix references to potential features or implementation stages must be read with those qualifications. This avoids silently rewriting the original user specifications.


---

# Appendix A — Original Calendar panel redesign specification

# Itacan — Calendar Panel Redesign

## 1. Objective

Redesign the Calendar panel to reduce visual complexity while maintaining convenient access to past, current and upcoming calendar events.

The Calendar panel should answer a fundamental question: **What commitments do I have coming up?**

It should prioritize temporal relevance, readability and simplicity without unnecessarily hiding historical events.

The redesign establishes a single Calendar presentation — Agenda — shared between the compact and expanded panel.

The expanded panel should simply provide more space for the same interface rather than introduce additional functionality.

## 2. Calendar presentation and scope

### CAL-01 — Agenda as the sole presentation

Agenda is the only available Calendar presentation in both the compact and expanded panel.

Remove the following controls:

- Agenda/Week/Month view selectors.
- Previous and next period navigation arrows.
- Separate period or date headings in the panel header.

The Agenda instead provides continuous chronological scrolling through available calendar events.

Week and Month views should not be accessible through the Calendar panel.

In the future, users may be offered the ability to select their preferred Calendar presentation through Settings, with Agenda remaining the default. However, no such settings should be introduced as part of this redesign.

Whether the existing Week and Month implementations should be retained internally or removed must be determined through codebase investigation.

### CAL-02 — Calendar integration scope

The Calendar remains a presentation of external Google Calendar events through the supported calendar integration.

Do not introduce:

- Itacan task integration.
- Plan integration.
- Internal event creation.
- External event creation or editing.
- Additional calendar-management functionality.

Preserve the existing calendar integration and synchronization mechanisms wherever appropriate.

## 3. Panel header

### CAL-03 — Header structure

Retain the panel name **Calendar** and its existing identifying icon.

Follow the established Itacan panel-header conventions:

- Calendar icon and title on the left.
- Contextual Back to today control in the center.
- Expansion or collapse control on the right.

The Back to today control should only be visible when the Agenda is away from its calculated default scroll position.

There should be no permanently visible date heading, date range, view selector or period-navigation control in the panel header.

## 4. Agenda structure

### CAL-04 — Chronological day groups

Calendar events are grouped according to the calendar day to which they belong.

Each day group consists of:

1. A left-aligned date heading.
2. A chronological list of events belonging to that day.
3. A horizontal separator between the current group and the following group.

Do not include right-aligned numerical dates or supplementary date information.

Individual events should not be enclosed in separate cards or containers with decorative boundaries.

The intended structure is illustrated below:

```text
Today

08:00   Study session
13:00   Lecture
17:00   Meeting
23:30   English lesson
────────────────────────────

Tomorrow

09:00   Complex Analysis
13:00   Symmetries in Physics
16:00   Meeting
────────────────────────────

Friday

10:00   Study session
────────────────────────────

Wednesday, 9 Dec

13:00   Lecture
```

The example illustrates the information hierarchy and chronological structure, not exact dimensions or spacing.

### CAL-05 — Date-heading appearance

All date headings must use the same typography, font weight and color.

Today should not receive accent coloring or additional visual emphasis. Its semantic distinction through the word “Today” is sufficient.

Date headings should follow the established Itacan typography system.

### CAL-06 — Progressive future-date formatting

The amount of date information displayed should depend on how far away the represented day is.

The guiding principle is to display only as much information as is necessary to identify the day unambiguously.

Use the following rules:

| Temporal distance | Format | Example |
|---|---|---|
| Current day | Today | Today |
| One day ahead | Tomorrow | Tomorrow |
| Two to six days ahead | Full weekday name | Friday |
| Seven or more days ahead, within the current calendar year | Weekday, day and abbreviated month | Wednesday, 9 Dec |
| Seven or more days ahead, in another calendar year | Weekday, day, abbreviated month and year | Monday, 4 Jan 2027 |

Today and Tomorrow must not include numerical dates.

The current date is already displayed elsewhere on Home, making such information redundant.

The relative-date rules take precedence for nearby days, including across month and year boundaries.

### CAL-07 — Past-date formatting

Previous days must be accessible by scrolling upwards.

Past dates use a slightly different formatting convention because the user is browsing historical events.

| Temporal distance | Format | Example |
|---|---|---|
| One day ago | Yesterday | Yesterday |
| Two or more days ago, within the current calendar year | Weekday, day and abbreviated month | Monday, 30 Nov |
| Previous calendar year | Weekday, day, abbreviated month and year | Tuesday, 30 Dec 2025 |

Unlike nearby future dates, past dates must not use weekday-only headings.

This avoids ambiguity between past and upcoming instances of the same weekday.

## 5. Event presentation

### CAL-08 — Event information

Each ordinary timed event displays exactly two pieces of information:

- Starting time.
- Event title.

The starting time appears in a consistently aligned column on the left. The event title appears to its right.

Do not display:

- Ending times.
- Event duration.
- Location.
- Description.
- Calendar name.
- Attendee information.
- Additional metadata.

These exclusions apply equally to the compact and expanded panel.

### CAL-09 — Event colors

Do not reproduce Google Calendar event colors or calendar-specific colors.

Events must not have:

- Colored dots.
- Colored stripes.
- Colored backgrounds.
- Calendar-specific text colors.

The Agenda should use the existing Itacan semantic text colors.

The only relevant visual distinction between ordinary events is whether they have elapsed.

### CAL-10 — Elapsed events

Elapsed events must remain visible and accessible.

An event is considered elapsed when its ending time has passed, rather than when its starting time has passed.

Both the starting time and event title of an elapsed event should use muted text styling.

Elapsed events must not be:

- Automatically removed.
- Hidden from today's group.
- Moved into a separate history section.
- Crossed out.

This is important because users may have missed an event and should still be able to see that it was scheduled.

### CAL-11 — Ongoing events

Do not introduce special visual styling or indicators for events currently taking place.

An ongoing event retains the ordinary, non-elapsed event appearance.

Do not introduce:

- Now labels.
- Current-event badges.
- Accent-colored timestamps.
- Progress indicators.
- Current-time separator lines.
- Special event backgrounds.

Once the event ends, it becomes muted according to CAL-10.

### CAL-12 — All-day and multi-day events

All-day and multi-day events appear at the bottom of their respective day groups, beneath ordinary timed events.

Replace the time with a dash, aligned within the same time column.

For example:

```text
Today

09:00   Study session
13:00   Lecture
17:00   Meeting
–       Conference
–       Assignment deadline
```

Multiple all-day or multi-day events within the same group should be ordered alphabetically by title.

Multi-day events should appear in every date group that they span.

The precise treatment of elapsed multi-day events, exclusive end dates and integration-specific date semantics must be investigated against the existing calendar data model.

### CAL-13 — Long event titles

Event titles must occupy a single line.

If an event title exceeds the available horizontal space, truncate it with an ellipsis.

Do not wrap event titles onto additional lines.

The full event title should be accessible through hover information when truncated.

The expanded Calendar follows the same convention, although its greater width naturally allows longer titles to be displayed without truncation.

### CAL-14 — Event ordering

Within each day group:

1. Ordinary timed events are ordered by starting time, from earliest to latest.
2. Events with identical starting times are ordered alphabetically by title.
3. All-day and multi-day events appear beneath timed events, ordered alphabetically by title.

Simultaneous and overlapping events are displayed as ordinary consecutive rows.

Do not introduce special overlap indicators or conflict warnings.

Where events have identical starting times and titles, implementation should use a deterministic secondary ordering mechanism.

### CAL-15 — Event interaction

Clicking an event should have no functionality for now.

Do not introduce:

- Event-details windows.
- Event-editing windows.
- Links opening Google Calendar.
- Event-selection functionality.
- Context menus containing event-management actions.

Avoid presenting events as clickable controls when no click functionality is available.

Hover information for truncated titles is permitted.

## 6. Empty days and Calendar states

### CAL-16 — Days without events

Today must always be represented in the Agenda when the calendar contains events elsewhere in the available history or future.

If there are no events scheduled for today, display:

```text
Today

No events
```

The “No events” text should use muted styling.

All other empty days must be omitted, including Tomorrow.

For example:

```text
Today

No events
────────────────────────────

Friday

13:00   Lecture
────────────────────────────

Monday

10:00   Meeting
```

Do not create empty date groups for days without events merely to preserve a continuous sequence of calendar dates.

### CAL-17 — Empty, disconnected and unavailable Calendar

The Calendar must distinguish between the following states.

**Calendar connected, with events in the past or future but none today**

Retain the ordinary scrollable Agenda, including the Today heading and its muted “No events” message.

**Calendar connected, with historical events but no upcoming events**

Retain the ordinary Agenda and historical events. Today remains present, showing its events or “No events” as appropriate.

Do not replace the Agenda with a “No upcoming events” message.

**Calendar connected, with no events anywhere in the available calendar data**

Display a centered, muted message:

**No events**

A separate Today heading is unnecessary in this completely empty state.

**Calendar not connected**

Display:

**Connect calendar**

Reuse the existing connection mechanism where appropriate.

**Calendar unavailable because of a loading or synchronization error**

Display:

**Unable to load events**

The exact handling of loading, synchronization, cached data and connection errors should be investigated against the existing integration.

An unloaded event range must not be incorrectly treated as proof that no events exist.

## 7. Scrolling and navigation

### CAL-18 — Continuous chronological scrolling

The Agenda provides continuous vertical scrolling.

Scrolling down reveals future events.

Scrolling up reveals past events.

There should be no arbitrary presentation-level restriction on how far into the past or future the user can browse.

The Agenda should provide access to all calendar events available through the supported integration.

The underlying implementation may use incremental loading, pagination, caching or virtualization where necessary.

These mechanisms should not introduce user-facing period navigation or unnecessary loading interruptions.

### CAL-19 — Default scroll position

The guiding principle is:

**Show as much of today's schedule as possible while ensuring that the next two upcoming events are visible.**

The default position is determined using the following rules:

1. Initially position the Agenda at the beginning of today's group.
2. Determine whether the next two upcoming events are fully visible within the available viewport.
3. If both events are fully visible, retain the beginning of today's group.
4. Otherwise, scroll down by the minimum amount necessary to make both events fully visible.
5. If only one upcoming event exists, ensure that event is fully visible.
6. If no upcoming events exist, retain the beginning of today's group.

The two upcoming events do not need to belong to the same calendar day.

For example, the next event may take place this evening, while the subsequent event takes place tomorrow.

If more than two upcoming events naturally fit within the available viewport, do not artificially hide them.

The intention is to prioritize the next two events without unnecessarily sacrificing visibility of today's earlier commitments.

When the viewport is physically too small to display two complete events simultaneously, the implementation must provide a sensible fallback rather than introduce layout breakage.

Sticky date headings and separators must be accounted for when calculating whether events are fully visible.

The precise treatment of ongoing, all-day and multi-day events when identifying the next two upcoming events remains an implementation-planning question that should be resolved explicitly.

### CAL-20 — Back to today

Provide a contextual text control labeled:

**Back to today**

The control appears in the center of the Calendar panel header when the Agenda has moved away from its calculated default scroll position.

Activating it returns the Agenda to the position determined by CAL-19.

It must not simply scroll to the beginning of today's group, since the default positioning rule may intentionally prioritize later events.

The control disappears when the Agenda returns to its calculated default position.

The exact styling should follow established Itacan header-action conventions.

### CAL-21 — Scroll-position reset

The Calendar must not preserve an arbitrary historical browsing position when the user leaves Home and subsequently returns.

Instead, recalculate and restore the default scroll position according to CAL-19.

The same default positioning rule applies when:

- Opening Home.
- Returning to Home from another view.
- Restarting Itacan.
- Activating Back to today.

Expansion and collapse are distinct from navigating away from Home and should follow the expansion-continuity convention described below.

### CAL-22 — Sticky date headings

Date headings must remain visible while the user scrolls through events belonging to their corresponding day.

Implement sticky section-heading behavior.

Specifically:

- The Calendar panel header remains stationary.
- Date headings participate in the ordinary chronological content flow.
- When a date heading reaches the top of the scrollable Agenda content area, it remains fixed there.
- When the following date heading reaches it, the following heading progressively pushes the current heading out of view and takes its place.
- The behavior applies equally when scrolling forwards and backwards in time.

For example, while the user scrolls through today's events, Today remains visible at the top of the Agenda. As tomorrow's events enter the viewport, Tomorrow eventually replaces Today as the sticky heading.

The sticky heading must retain the same:

- Typography.
- Font weight.
- Text color.
- Background appearance.

Do not introduce additional shadows, accent colors or decorative styling specifically for sticky headings.

The sticky heading must not obscure event text.

Its background must prevent scrolling content from visually bleeding through it.

The objective is to ensure that users never lose the temporal context of the events they are viewing.

This is particularly important when the default scroll position is adjusted according to CAL-19. Even if earlier events have scrolled out of view, the user must retain the corresponding date heading.

## 8. Automatic updates

### CAL-23 — Time-dependent updates

The Calendar must respond automatically to the passage of time.

When an event ends, update its appearance to the muted elapsed-event state.

When the current date changes:

- Recalculate relative date headings.
- Update the Today and Tomorrow groups.
- Update past and future date formatting.
- Update the elapsed state of affected events.
- Recalculate the position associated with Back to today.

These updates should not require restarting Itacan.

### CAL-24 — Calendar synchronization

Newly synchronized events, modified events and deleted events should be reflected automatically in the Agenda.

Preserve the existing calendar synchronization mechanisms where appropriate.

Automatic updates must not unnecessarily disrupt the user's current browsing position.

In particular, the Agenda should not automatically scroll whenever an event ends.

Returning to Home or activating Back to today should recalculate the default position using the latest available events and current time.

The handling of automatic updates should preserve the user's chronological context as closely as possible.

## 9. Expanded Calendar

### CAL-25 — Expansion as enlargement

The expanded Calendar is simply a larger presentation of the compact Agenda.

It must not introduce additional calendar views, information categories, event metadata or calendar-management functionality.

Both presentations follow the same conventions for:

- Date headings and formatting.
- Event information.
- Event ordering.
- Elapsed-event styling.
- All-day and multi-day events.
- Empty days and empty states.
- Continuous scrolling.
- Sticky date headings.
- Back to today.
- Event-title truncation.
- Automatic updates.

The expanded panel naturally provides:

- More vertical space for displaying events.
- More horizontal space for displaying event titles.
- A broader chronological overview through the larger viewport.

These benefits should arise from the available space rather than additional interface complexity.

The expanded Calendar retains Agenda as its only available presentation.

### CAL-26 — Expansion continuity

The intended behavior is to preserve the user's chronological browsing position as closely as possible when expanding or collapsing Calendar.

Expanding the Calendar should not unnecessarily return the user to today when they are browsing a different date.

Similarly, collapsing the Calendar should not unexpectedly discard the temporal context the user was viewing.

Both presentations should preferably reuse the same underlying Agenda component, data model and interaction logic.

The exact mechanism for preserving the visible date and event position must be investigated against the shared panel-expansion architecture.

## 10. Compact and expanded comparison

| Property | Compact | Expanded |
|---|---|---|
| Panel title | Calendar | Calendar |
| Presentation | Agenda | Agenda |
| View selectors | None | None |
| Period-navigation arrows | None | None |
| Date headings | Progressive relative formatting | Identical |
| Date-heading alignment | Left-aligned | Identical |
| Date-group separation | Horizontal separators | Identical |
| Event information | Starting time and title | Identical |
| Event colors | None | None |
| Elapsed events | Muted | Identical |
| Ongoing-event indicators | None | None |
| All-day and multi-day events | Dash in time column | Identical |
| Continuous scrolling | Yes | Yes |
| Sticky date headings | Yes | Yes |
| Back to today | Contextual | Contextual |
| Default positioning rule | CAL-19 | CAL-19 |
| Event-title wrapping | None | None |
| Event click functionality | None | None |
| Additional calendar functionality | None | None |
| Available content area | Compact | Expanded |

## 11. Design-system consistency

The redesign must respect the established Itacan design system.

Investigate the appropriate existing conventions for:

- Panel titles and header alignment.
- Text and icon-button actions.
- Date-heading typography.
- Event-title typography.
- Time-column typography.
- Supporting and muted text colors.
- Row spacing.
- Date-group spacing.
- Horizontal separators.
- Panel content insets.
- Scrollable panel content.
- Sticky content surfaces.
- Comfortable and Compact density modes.
- Responsive layout behavior.

Do not introduce Calendar-specific design tokens or isolated visual conventions where existing shared conventions are sufficient.

The Calendar should be visually calm without becoming unnecessarily sparse.

## 12. Remaining implementation decisions and investigation requirements

The product design and overall behavioral architecture of the Calendar are established.

Before preparing implementation prompts, investigate the existing codebase and identify the necessary changes, reusable components and potential conflicts.

### Existing Calendar architecture

Investigate:

- The current compact and expanded Calendar implementations.
- The existing Agenda, Week and Month presentations.
- How their selected views and navigation state are currently stored.
- Whether Agenda can become the sole exposed presentation without unnecessary code duplication.
- Whether retaining dormant Week and Month implementations would be beneficial or introduce avoidable maintenance complexity.
- How Calendar integrates with the shared panel-header and expansion architecture.

### Calendar integration and event data

Investigate:

- The existing Google Calendar integration.
- Available event identifiers and metadata.
- Event start and end time semantics.
- Calendar and application time zones.
- All-day event representation.
- Multi-day event representation.
- Recurring events and individual recurring occurrences.
- Event synchronization behavior.
- Historical and future event retrieval limits.
- Incremental loading and caching.
- Loading, connection and error states.

The redesign should not silently assume that the current integration supports unlimited historical and future retrieval. Any limitations should be documented and addressed explicitly during planning.

### Agenda rendering

Investigate:

- How the existing Agenda groups events by date.
- How to include Today when empty while omitting other empty days.
- How to implement the progressive date-formatting rules.
- How to apply elapsed-event styling consistently.
- How to establish deterministic event ordering.
- How to handle all-day and multi-day events.
- How to implement single-line truncation and full-title hover information.
- Whether the compact and expanded Agenda can use one shared renderer.

### Scroll behavior

Investigate:

- The existing scroll container and scroll-position management.
- How to calculate the default position after layout has been established.
- How to determine whether the next two upcoming events are fully visible.
- How to account for sticky headings and separators in that calculation.
- How ongoing, all-day and multi-day events should participate in default positioning.
- How to handle viewports too small to accommodate the desired number of events.
- How to implement sticky date headings across continuously loaded date groups.
- How to detect when Back to today should appear.
- How to load additional historical events without shifting the visible content.
- How to preserve browsing context during expansion, collapse and synchronization.

### Automatic updates

Investigate:

- How event elapsed states are currently updated.
- How the application detects changes in the current calendar day.
- Behavior across midnight, daylight-saving transitions and time-zone changes.
- Behavior after application suspension or system sleep.
- How synchronized event changes propagate through the renderer.
- How automatic updates can preserve the user's chronological browsing position.

### Visual implementation

Determine the appropriate values and existing tokens for:

- Event-row height.
- Time-column width.
- Event-title and time typography.
- Date-heading typography.
- Muted-event text color.
- Spacing between events.
- Spacing around date headings.
- Separator placement and spacing.
- Sticky-heading background and stacking behavior.
- Agenda content insets.
- Scrollbar treatment.
- Back to today styling.

These visual details should be established through investigation of the existing design system and application rather than through arbitrary new styling.

Any ambiguity or conflict with established Itacan conventions should be identified before implementation.

## 13. Acceptance criteria

The redesign is successful when all of the following conditions are satisfied.

### Calendar presentation

- Agenda is the only accessible Calendar presentation.
- Agenda/Week/Month selectors are absent.
- Previous and next period-navigation arrows are absent.
- No new Calendar view-selection settings have been introduced.
- The Calendar remains dedicated to external calendar events.

### Date groups

- Events are grouped chronologically by date.
- Date headings are left-aligned.
- All date headings use identical typography and color.
- Today and Tomorrow contain no supplementary numerical dates.
- Future dates two to six days away display only their weekday.
- More distant future dates include the appropriate absolute date.
- Historical dates follow the established past-date formatting rules.
- Consecutive date groups are separated by horizontal separators.
- Today remains present when empty, unless the Calendar is completely empty.
- All other empty date groups are omitted.

### Event presentation

- Ordinary events display only their starting time and title.
- No external calendar or event colors are displayed.
- Elapsed events remain visible with muted styling.
- Ongoing events receive no special visual treatment.
- All-day and multi-day events appear beneath ordinary timed events.
- A dash replaces the time for all-day and multi-day events.
- Event titles never wrap.
- Long titles are truncated with an ellipsis.
- Simultaneous events are ordered alphabetically by title.
- Clicking an event introduces no new functionality.

### Navigation

- The Agenda supports continuous scrolling into available historical and future events.
- The default scroll position prioritizes the next two upcoming events while preserving as much of today's schedule as possible.
- The default position is not unnecessarily adjusted when the required events are already visible.
- Sticky date headings preserve temporal context during scrolling.
- Each date heading is replaced by the following heading as the user advances through the Agenda.
- Back to today appears only when the user is away from the calculated default position.
- Back to today restores the position determined by the default positioning rule.
- Returning to Home resets the Agenda to its recalculated default position.

### States and updates

- A completely empty Calendar displays “No events”.
- A disconnected Calendar displays “Connect calendar”.
- A Calendar that cannot load its events displays “Unable to load events”.
- Historical events remain accessible even when there are no upcoming events.
- Event elapsed states and relative date headings update automatically.
- Synchronized calendar changes propagate into the Agenda.
- Automatic updates do not unnecessarily disrupt chronological browsing.

### Expansion

- Expanding Calendar reveals a larger version of the same Agenda.
- Expanded Calendar introduces no additional views, event metadata or functionality.
- Compact and expanded Calendar follow the same visual and behavioral conventions.
- Expansion and collapse preserve the user's chronological context as closely as possible.

### Overall quality

- The Calendar is visually simpler than its previous presentation.
- The redesign does not introduce unnecessary interaction requirements.
- The existing calendar integration remains functional.
- The implementation respects the established Itacan design system.
- The compact and expanded presentations remain consistent across supported window sizes and density modes.

## 14. Instructions for subsequent planning

Treat this document as the product-design specification for the Calendar panel redesign.

The next stage is to formulate investigative prompts that examine the actual codebase, identify existing mechanisms and determine how the established requirements can be implemented safely and consistently.

Distinguish between:

- Established product requirements that must be respected.
- Technical decisions that should be resolved through investigation.
- Unresolved edge cases that require explicit product clarification.

Do not treat unresolved implementation details as permission to introduce unrelated functionality or alter established design decisions.

Implementation prompts should be formulated only after the relevant architecture, dependencies, integration limitations and potential regressions have been sufficiently investigated.

---

# Appendix B — Original Progress panel redesign specification

# Itacan — Progress Panel Redesign

## 1. Objective

Redesign the Progress panel to reduce the visual and cognitive load of the dashboard while retaining straightforward access to progress reports.

The panel should have a single, coherent purpose: **visualizing recorded progress and providing access to the underlying progress reports.**

The compact panel should provide an immediately accessible overview of recent progress, while the expanded panel should support longer-term historical exploration.

The redesign should preserve the existing progress-report functionality, data model, scoring system and semantic heatmap colors unless a specific change is required.

## 2. Compact Progress panel

### 2.1. Panel structure

The compact panel consists of three elements:

- The standard panel header.
- A rolling 30-day progress heatmap.
- A single supporting text line beneath the heatmap.

The heatmap should occupy the majority of the available panel content area.

The chronological list of progress reports and history category selectors should not appear in the compact panel.

### 2.2. Panel header

Retain the name **Progress** and its existing identifying icon.

Follow the established Itacan panel-header conventions:

- Panel icon and title on the left.
- Progress-report creation button (`+`) on the right.
- Expansion button on the right.

The plus button continues to open the existing progress-report creation interface.

### 2.3. Heatmap time range

The heatmap represents the **last 30 calendar days, including today**.

It must not represent the current calendar month.

For example, on 2 December, the heatmap represents 3 November through 2 December, inclusive.

The displayed period advances automatically as the current date changes. It must not depend on the user restarting the application.

There are no period navigation controls in the compact panel.

### 2.4. Heatmap arrangement and chronological ordering

The heatmap consists of exactly **30 equally sized squares, arranged in five rows and six columns**.

The compact heatmap must follow the same chronological reading direction as the expanded annual heatmap: **top to bottom within each column, followed by left to right across columns.**

Specifically:

- Each column represents five consecutive calendar days.
- Time progresses vertically from the top of a column to its bottom.
- After the bottom square of a column, the chronological sequence continues at the top of the next column to the right.
- The oldest day occupies the top-left square.
- Today always occupies the bottom-right square.
- Yesterday always occupies the square immediately above today's square.

The following table illustrates the chronological ordering, where 1 represents the oldest day and 30 represents today:

| Column 1 | Column 2 | Column 3 | Column 4 | Column 5 | Column 6 |
|---|---|---|---|---|---|
| 1 | 6 | 11 | 16 | 21 | 26 |
| 2 | 7 | 12 | 17 | 22 | 27 |
| 3 | 8 | 13 | 18 | 23 | 28 |
| 4 | 9 | 14 | 19 | 24 | 29 |
| 5 | 10 | 15 | 20 | 25 | 30 |

These numbers are illustrative only and must not appear in the actual interface.

The arrangement does not follow calendar weeks. Mondays, Tuesdays and other weekdays do not need to occupy consistent rows or columns.

As time advances, the represented daily values shift through the grid in chronological order, while the position representing today remains fixed.

When a new day begins:

- The previously oldest day leaves the displayed period.
- Each remaining date moves one position earlier in the chronological sequence.
- The previous day's value moves to the square immediately above today's square.
- The new current date occupies the bottom-right square.

The rectangular arrangement must remain consistent regardless of the current date, weekday, month or year.

### 2.5. Heatmap appearance

The compact heatmap should be visually restrained.

Each square communicates recorded progress through its fill color, using the existing semantic progress heatmap scale.

The following elements should not appear:

- Day numbers inside squares.
- Dots inside squares.
- Weekday labels.
- Month labels.
- Date labels.
- Directional arrows.
- Permanent explanatory text surrounding individual squares.
- A permanently visible color legend.

The intention is to create a clean, unified visual representation rather than a miniature calendar.

The existing semantic heatmap colors remain independent of the user's chosen accent color.

### 2.6. Today indicator

Today's square, always positioned at the bottom right, should have an **accent-colored border**.

This border provides the only permanent visual indication of chronological orientation.

The border must:

- Use the currently selected accent color.
- Remain visible regardless of whether today has any progress reports.
- Preserve the underlying semantic heatmap fill.
- Not change the dimensions or alignment of the square.
- Update appropriately when the accent color changes.

No additional “Today” label is required.

It is acceptable that a first-time user may not immediately understand the complete chronological ordering of the heatmap. The stable position of today, hover information, consistency with the expanded annual heatmap and the gradual progression of the heatmap will establish familiarity through ordinary use.

### 2.7. Supporting text

Display one centered, visually subordinate line beneath the heatmap:

**N reports in the last 30 days**

Here, `N` is the actual number of progress reports recorded within the displayed period, not the number of days containing reports.

For example:

- 0 reports in the last 30 days
- 1 report in the last 30 days
- 12 reports in the last 30 days

This line serves three purposes:

1. Establishes that the heatmap represents progress reports.
2. Communicates the time range.
3. Provides a meaningful quantitative summary.

No additional summary statistics or permanent explanatory text are needed.

### 2.8. Heatmap interaction

The heatmap is both a visualization and an interface for accessing progress reports.

Hovering over a square should provide:

- Subtle visual interaction feedback.
- The date represented by the square.
- Information about progress reports recorded on that date.

The exact hover styling should follow the established Itacan interaction conventions.

Clicking a square containing progress reports should open the corresponding progress-report window using the existing interaction mechanism.

The redesign should reuse the existing report-window functionality rather than introduce a new report popover or separate report interface.

Permanent indicators of clickability are unnecessary. Interactivity should become apparent through ordinary hover feedback.

### 2.9. Empty state

When no progress reports exist within the last 30 days, retain the complete 5 × 6 heatmap.

All squares should use the existing neutral, zero-progress appearance, with today's square retaining its accent-colored border.

The supporting text should display:

**0 reports in the last 30 days**

An empty heatmap should remain a meaningful and recognizable representation of the user's recent progress rather than being replaced by a separate empty-state illustration.

## 3. Expanded Progress panel

### 3.1. Purpose

The expanded panel provides a longer-term overview of progress and direct access to chronological progress-report history.

It should remain dedicated to progress reports.

### 3.2. Panel structure

The expanded panel consists of:

1. The standard Progress panel header.
2. A full-year progress heatmap.
3. A chronological list of progress reports beneath the heatmap.

The expanded interface should retain the same panel identity as the compact interface.

### 3.3. Annual heatmap

The expanded Progress panel displays an entire calendar year of progress.

Unlike the compact heatmap, the annual heatmap may retain the conventional calendar-based arrangement, including weekday alignment and month labels.

Both heatmaps must follow the same chronological reading direction: **top to bottom within columns, then left to right across columns.**

Their difference lies in the number of days represented by each column and their calendar alignment:

- The compact heatmap uses five-day columns without weekday alignment.
- The expanded annual heatmap uses seven-day columns with conventional weekday alignment.

This distinction is intentional:

- The compact heatmap prioritizes visual simplicity and recent progress.
- The expanded heatmap prioritizes historical overview and temporal orientation.

The expanded heatmap should reuse the existing annual heatmap functionality and semantic color conventions wherever appropriate.

Today's square should use the accent-colored border when the displayed year includes the current date.

Hovering and clicking individual days should provide access to date information and the corresponding progress reports through the existing interaction mechanisms.

### 3.4. Progress-report history

Below the annual heatmap, display the chronological list of progress reports.

The existing progress-report list should be reused where appropriate, including its established report metadata, visual conventions and interactions.

Individual reports should remain directly accessible from the list.

There is no need for history category selectors because the panel is dedicated exclusively to progress reports.

### 3.5. Panel actions

The expanded panel retains:

- The plus button for creating a progress report.
- The standard collapse control for returning to the compact dashboard presentation.

These controls should follow the shared panel-header architecture.

## 4. Compact and expanded comparison

| Property | Compact | Expanded |
|---|---|---|
| Panel title | Progress | Progress |
| Primary purpose | Recent progress overview | Historical progress exploration |
| Time range | Rolling last 30 days | Entire calendar year |
| Heatmap arrangement | Five rows × six columns | Annual calendar-aligned heatmap |
| Chronological direction | Top to bottom, then left to right | Top to bottom, then left to right |
| Days per column | Five | Seven |
| Weekday alignment | None | Conventional calendar alignment |
| Weekday and month labels | None | Retained where appropriate |
| Numbers or dots inside squares | None | Follow established annual heatmap conventions |
| Today's indicator | Accent-colored border | Accent-colored border |
| Report count summary | N reports in the last 30 days | Not required |
| Chronological report list | No | Yes |
| Access reports through heatmap | Yes | Yes |
| Create progress report | Plus button | Plus button |
| History category selectors | No | No |
| Additional statistics | No | No |

## 5. Data and behavioral consistency

Both panel presentations must represent the same underlying progress-report data.

The redesign should preserve the existing semantics governing:

- Progress-report scores.
- Heatmap intensity calculations.
- Multiple reports recorded on the same day.
- Workspace associations.
- Report creation, editing and deletion.
- Existing report-window interactions.

Changes to progress reports should be reflected in the appropriate heatmaps and report count without requiring manual refreshing.

The compact heatmap and expanded annual heatmap must agree on the progress represented by the same date.

Both heatmaps must maintain a consistent chronological reading direction despite their different grid structures.

The mapping between dates, grid positions, displayed values, hover information and report-window interactions must remain consistent.

The implementation should also respect the established design-system conventions for colors, typography, spacing, icon buttons, panel headers and responsive behavior.

## 6. Scope exclusions

The Progress panel should not contain additional statistics or historical categories unrelated to progress reports.

The following are outside the scope of this redesign:

- Completed-task and step statistics.
- Historical Plans.
- Historical Oaths.
- General activity logs.
- Oathbound time statistics.
- Cross-workspace statistics.
- Additional productivity metrics.

Their future presentation and location can be determined separately.

This scope exclusion does not imply deleting the underlying data or functionality.

## 7. Remaining decisions and investigation requirements

The overall architecture of the Progress panel is established. The following details remain to be resolved through investigation, visual comparison or implementation planning.

### Compact heatmap

- Exact square dimensions and corner radius.
- Exact spacing between squares.
- Heatmap sizing relative to the available panel dimensions.
- Horizontal and vertical alignment within the panel.
- Thickness and visual treatment of today's accent-colored border.
- Hover feedback and its interaction with today's border.
- Exact tooltip content and formatting.
- Behavior when clicking a square without progress reports.
- Keyboard navigation and accessible identification of otherwise unlabeled squares.
- Responsive behavior at smaller window dimensions.
- Precise handling of date changes, time zones and application suspension.

The five-row, six-column arrangement and vertical chronological ordering are established requirements, not open design decisions.

### Expanded panel

- Whether the annual heatmap initially displays the current year exclusively or supports navigation between years.
- Placement and styling of year navigation, if retained.
- Appearance of future dates within the current year.
- Exact annual heatmap dimensions and labeling.
- Whether the chronological report list displays all historical reports or only reports from the selected year.
- Whether clicking a heatmap square also filters or scrolls the chronological report list.
- Whether the report list is independently scrollable.
- Whether the annual heatmap remains stationary while scrolling through reports.
- Whether a separate Reports section heading is necessary beneath the heatmap.

### Existing implementation

Before implementation, investigate:

- The current compact and expanded Progress panel architectures.
- The existing annual heatmap renderer and whether it can be reused or generalized for the rolling 30-day grid.
- How the existing annual heatmap maps dates to grid positions.
- How to implement the five-day column structure without introducing calendar-week alignment into the compact heatmap.
- How to ensure that both heatmaps maintain the same chronological reading direction.
- The existing progress-report aggregation and intensity calculations.
- The mechanism for accessing one or multiple reports associated with a particular day.
- Existing report-count semantics.
- How report changes currently propagate through the renderer.
- The dependencies between Progress, historical categories and Statistics.
- How the existing panel expansion system and shared header components should accommodate the redesign.

Any ambiguity or conflict with established Itacan conventions should be identified during investigation rather than resolved through unapproved product changes.

## 8. Acceptance criteria

The redesign is successful when:

- The compact Progress panel is visually dominated by a clean 5 × 6 heatmap.
- Exactly 30 consecutive calendar days are represented.
- The compact heatmap contains five rows and six columns, with each column representing five consecutive days.
- Chronological ordering progresses from top to bottom within each column, then from left to right across columns.
- The oldest date always occupies the top-left square.
- Today always occupies the bottom-right square and has an accent-colored border.
- Yesterday always occupies the square immediately above today's square.
- Consecutive dates transition correctly from the bottom of one column to the top of the next column.
- The chronological arrangement remains correct across month boundaries, year boundaries and leap days.
- The rolling period updates correctly when the current date changes.
- Hover information and report-window interactions correspond to the correct date in every square.
- The compact heatmap contains no numbers, dots, weekday labels or date labels.
- The supporting text accurately communicates the number of reports within the displayed period.
- Users can access existing progress reports directly through the heatmap.
- The existing progress-report creation functionality remains accessible through the plus button.
- Expanding Progress reveals the annual heatmap and chronological progress-report history.
- The compact and expanded heatmaps follow the same chronological reading direction.
- No unrelated statistics or historical categories clutter either presentation.
- Both presentations remain synchronized with the underlying progress-report data.
- The redesign reduces visual complexity without introducing additional interaction requirements for accessing reports.
