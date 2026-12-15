# Product review

## Approved for implementation · 15 December 2026

**AR-01–10, D1B, D2A, D3B, D4B, modified D5B, D6B, R-A and R-B are approved.** This section governs over the historical choices and the embedded investigation. [Delivery and production evidence](implementation/README.md)

- Use exact logical owner and physical source, including root and missing states. Deduplicate identical associations. Compare display names with NFKC, lowercasing and whitespace normalization. Preserve original spelling and extensions. Credit genuine, distinct workspace headings independently of scroll. Use only permitted, reliable remembered context beside the unavailable warning and retain repair.
- **R-A** tests the immediate parent first. Alpha/Beta/Notes.md and Beta/Alpha/Notes.md need only Beta and Alpha respectively. Compare each candidate against all relevant peers and keep omissions explicit.
- **Modified D5B** permits necessary wrapping and persistent routes of more than three names. Reserve numerical cues solely for unresolved collisions even after complete meaningful context and semantic roles. An overlong route or preview alone never warrants a number. This supersedes the eight-way ordinal example below.
- **R-B** keeps the primary and required distinctions, then the unestablished logical workspace, attached origin and nearest useful ancestors in that order. Restore route order. A maximum of three names applies to the preview. Keep the underlying label visible and skip an unhelpful preview. The Home example previews Forest survey › East › … › Structure. Within Forest survey it can show East › … › Drawings › Structure.
- **D6B** uses a local anchored preview on mouse dwell and keyboard focus, complete accessible text, Show full location in the existing row menu and an in-panel touch equivalent. No ordinary desktop inspection button, no editor changes.
- Only Home, Project, Resource and Desk Tasks opt in. Preserve Home's exclusion of In Plan and workspace priority. Settings grouping eligibility is a separate issue. The remaining consumers keep their existing presentation.

## Original investigation · superseded where specified above

[Illustrated comparisons](Review.html) · [Why the labels differ](Algorithm.md) · [Source trace](Architecture.md) · [Implementation sequence](Strategy.md)

**AR-01–10 are settled.** The six choices below cover cases where more than one implementation could meet an ordinary example, or where a prior promise cannot survive unchanged. The letters identify proposals only.

| Choice | Recommendation | What the reader would see |
| --- | --- | --- |
| D1 | **B** · distinguish ownership | Two references to the same attached file can have different owners. |
| D2 | **A** · credit trustworthy context | Two clearly labelled workspace groups can both say “Methods.md”. |
| D3 | **B** · compare visually similar spelling conservatively | “Notes.md” and “NOTES.md” get useful parents when needed. |
| D4 | **B** · distinguish unavailable references | Keep the warning. Add the least remembered context when several sources are missing. |
| D5 | **B** · allow longer persistent exceptions | Preserve essential names even at narrow widths. A capped preview retains a distinct reference when names alone cannot work. |
| D6 | **B** · pair a short overlay with explicit full inspection | Pointer and keyboard get the same three-name preview. The full route is always available. |

## D1 · What is the object when a file is shared?

**A** groups by physical destination. Both tasks say Methods.md. This works for finding the file, but conceals which work will remain under Research after detachment. **B** uses the exact owner and physical path together. Repeated tasks with that pair remain quiet. On ungrouped Home, show “Forest survey › … › Methods.md” and “Research › … › Methods.md”. When owner names coincide, add the actual kind, such as “Project Research” and “Resource Research”.

**Recommend B.** The [scope probe](evidence/probe.json) verifies different membership even where both commands open in the same context. A sole attachment still defaults to its primary. Move the physical origin to the full description and prefer it in spare preview space. This qualifies the existing T2 visible-origin rule. [Compare the two Methods rows](evidence/light-workspace-wide-trial.png).

## D2 · How much may a heading explain?

**A** credits distinct, correctly labelled owner headings even when the heading has scrolled out of view. Suppress the matching root line when unambiguous and keep its description on the title. Require visible disambiguation across identical headings, within a single workspace, and against unheaded sections. **B** credits only a persistent host identity and repeats the distinguishing owner whenever group headings can scroll away. This gives more information on a scrolled fragment at the cost of more repeated names.

**Recommend A.** The heading is established context under 26B. Scrolling does not change the answer. The current folder and active document cannot explain other rows in the workspace. A genuine root homonym restores a passive identity cue. [Compare grouped Home](evidence/light-grouped-trial.png) with [ungrouped Home](evidence/light-home-wide-trial.png).

## D3 · Which spelling differences warrant context?

**A** compares exact strings, minimizing extra labels but leaving visually similar names exposed. **B** matches compatibility-normalized, case-lowered, whitespace-collapsed text for display comparison, retaining exact originals for identity, user-visible spelling and navigation. **C** also collapses accents and lookalike scripts, which can collapse meaningful distinctions across languages.

**Recommend B.** It extends the [Desk's case-insensitive precedent](../document-desk-refinement/dd-2b/approval.md#L9). Keep extensions. A conservative match can add a parent, never merge destinations. Use D5 if all displayed context still compares alike. No visual-equivalence guarantee for every font or script.

## D4 · How should several unavailable sources differ?

**A** keeps every label at “Location unavailable”, with full detail on inspection. **B** keeps that warning and Relink, adding remembered context only where needed. For two lost files use “Location unavailable · East › Log.md” and “Location unavailable · West › Log.md”. If no reliable, permitted detail exists, retain the warning alone. The accessible description identifies former information explicitly.

**Recommend B.** A lost owner with a surviving live path still follows the current activation contract. A task missing both has no invented destination. A single missing source should never force qualification of a live primary merely because it used to have that name. A live item literally called “Location unavailable” needs a distinct typed cue.

## D5 · What if the only useful difference does not fit?

The [narrow trial](evidence/light-desk-narrow-trial.png) still clips four meaningful labels. The [wrap trial](evidence/light-desk-wrap-trial.png) eliminates detected segment clipping and adds 79 px of total list height. Separately, eight combinations of East/West, Red/Blue and Draft/Final above Map.md require **four** names for an explanation. The cap applies to the preview.

**A** keeps every label compact and uses a small distinguishing number whenever names exceed the cap, leaving meaning to full inspection. **B** allows persistent text to wrap at rest when essential context would disappear. For the rare unresolved set, retain the necessary longer route, up to the exact full route if required. Give each still-conflicting association a locally distinct cue such as “Location 2 of 8” on the persistent route and short preview, with the same cue in explicit inspection. **C** uses longer persistent names and keeps the preview alongside them without a cue. That risks losing the distinction when the trigger is clipped or partly offscreen.

**Recommend B**, with the cue only for an unresolved set. Use exact structured key order independent of sorting, count distinct associations and recompute on membership changes. A number is local to this list and may change. It is never a stored ID or navigation key. For exact spellings that normalize alike, keep the exact typed full text and cue. An ordinal cannot convey the omitted meaning on its own. Preserve the underlying route, distinguish the preview, and make full inspection one explicit action. Neither hover nor keyboard focus changes row geometry.

## D6 · Where should the complete path live?

**A** uses a short native title and a separate keyboard presentation. Native timing, wrapping and dismissal remain platform-controlled. Existing focus CSS would display only that title and may move the row. **B** uses a task-local anchored preview on hover and keyboard focus, a permanent complete accessible description, and **Show full location** in the existing task context menu. The command opens a read-only, wrapping, scrollable detail through the shared dialog. Expose a visible equivalent beside location in Edit for touch-only users if native context invocation is unavailable. This narrow addition to Edit would require separate authorization under 39A and lies outside AR-10. An alternative within AR-10 is a compact **Show full location** sibling on coarse-pointer or exceptional rows, with its own outside-the-route hit target. **C** keeps full keyboard text inline and a three-name hover. It gives keyboard readers more detail immediately, at the cost of unequal presentation and the measured focus jump.

**Recommend B with the in-panel fallback.** Preserve one whole-route action. Provide a discoverable detail affordance on coarse-pointer devices when context access is unreliable, without changing what tapping the route does. Use the existing row menu for desktop. This choice adds a read-only command and a scoped TIP exception. It needs approval before a new action is shipped. [Mouse trial](evidence/dark-preview-trial.png) · [Keyboard trial](evidence/dark-keyboard-trial.png) · [Current keyboard disclosure](evidence/light-desk-focus.png).

## Approved direction and prior decisions

The [Tasks closure](../tasks-refinement/closure/README.md), [final Tasks register](../tasks-refinement/decisions.md#L10) and [approval summary](../tasks-refinement/decisions.md#L26) govern over early alternatives. The [current registry](../ui-conventions.md#L46), [architecture](../design-system.md#L145) and [adjustment guide](../ui.md#L201) still describe the existing implementation. This investigation changes none of them.

| Prior decision | Retain | Extend or supersede inside AR-10 |
| --- | --- | --- |
| [13B](../tasks-refinement/decisions.md#L67) | Destination priority, missing state and access to every name. | **AR-01, 06, 07** supersede fixed origin-plus-tail compression and full native hover. Never shrink away the only distinction. D5/D6 settle fit and the replacement for inline full focus. |
| [26B](../tasks-refinement/decisions.md#L94) | Actual group context, real dates and times, missing indication and full accessible route. | **AR-02–06, 09** extend owner suppression to list-wide reasoning. Primary-only display supersedes always showing physical origin when unnecessary. Keep logical and physical origin in complete information. D1/D2 define the exceptions. No new date suppression. |
| [32A](../tasks-refinement/decisions.md#L106) | **AR-08 retains** one route destination, one activation and separate repair. Passive roots remain passive. | D6 concerns inspection only. No ancestor links or redirection. Preserve missing-owner and live-location combinations. |
| [39A](../tasks-refinement/decisions.md#L120) | **Retained** folder, full draft destination, picker, change cue, root fallback and keyboard access. | **AR-10** leaves Edit outside list policy. Do not silently change its focus CSS or transaction. |
| [44A](../tasks-refinement/decisions.md#L132) | **Retained** shared face anatomy, title, check, route vocabulary, importance and checklist primitives. | **AR-10** supplies an explicit host policy. The same task may need different labels in two collections. Keep 45.1B's executing Plan rail. |
| [47B](../tasks-refinement/decisions.md#L135) and 48A | **Retained** single selection target, live passive caption, importance and status, managerial Planner. | The final T2 calibration limits the richer candidate to Add to Plan. **AR-10** leaves selection, Oath and stored evidence independent. |
| 8A, 9A, 11B, 14B, 23B–25A, 27B–31B, 33B–34B, 45A–46B and 49D | Completed identity, type, local fitting, separators, spacing, grouping, descriptions, title editing, pending operations, two counted partitions and existing date semantics. | **AR-03, 04, 09** add disclosure-driven recomputation and retained-peer updates. The 880 px expanded maximum, rail sizes, date logic, Plan priority policy and checkbox treatment are unchanged. |

**Shared conventions.** [TIP-01/02 and MENU-01–07](../ui-conventions.md#L451) retain explicit names, keyboard disclosure, feature-owned meaningful descriptions and the menu lifecycle. A custom short preview would replace the native title **only** on opted-in locations. [Phase 4I](../phase-4i/implementation-review/README.md#L16) records the current provider. [CHECK-01–05](../ui-conventions.md#L7), BUTTON, INPUT, TYPO, COL, ICON, SPACE and BORDER retain native actions, 24 px targets, first-line checks, metadata type, existing chevrons, theme roles, insets and focus paint. [MOTION-01–05](../ui-conventions.md#L469) retain immediate feedback, existing expansion ownership and independent commits. Follow [ARCH-01–07](../design-system.md#L17) by documenting the exact consumer, owner, verification and review condition with any later approved exception. No general tooltip, menu, tab or theme change follows from this study.
