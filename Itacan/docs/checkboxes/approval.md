# Global checkboxes · Product approval and starting point

14 December 2026 · Approved for implementation · Final product acceptance and publication pending

The product owner approved [1A–8A](investigation/Decisions.md) and the [shared architecture and five batches](investigation/Plan.md), with the qualifications below. This record supersedes the pending status of the preserved investigation. The original measurements, trial images and alternatives remain historical evidence.

| Decision | Binding instruction and previous scope |
|---|---|
| 1A | A 16 px rounded square with 4 px corners for tasks and a 16 px circle for steps. One official Lucide Check at 14 px with 3-unit stroke in a 24 px target. Replaces native square paint and T1 / 18C’s separate circle icons. Preserve the native checkbox, label, focus owner and activation rules of INPUT-06. |
| 2A | Executing step labels start at x56 with 8 visible pixels after the face. Keep the x20 parent, guide and disclosure axis, 20 px child indent, x40 title track, and T3’s reserved command slots. |
| 3A | Use the same rounded square for ordinary form booleans. Keep the position and intent of Calendar, Settings, earlier Oath and existing dormant fields. Do not mount dormant views. |
| 4A | Use the list-todo task object in passive Plan and Oath identities. Where open and completed work can coexist, show explicit status including unknown when necessary, and expose it to assistive technology. Use recorded state for history. Distinguish selection, membership and completion. Preserve 45.1B, 47B, 48A and the single action of each row. |
| 5A | Live Preview uses the shared paint in its .92em inline marker with 3 px corners. DD-4 source reveal, literal other modes and inert semantics stand. |
| 6A | Align with the first line everywhere adjacent. Keep the existing below-10rem stacked task controls and ≤25em stacked Settings layout. Keep the earlier date wrap. No feature-specific vertical centring over multiline content. |
| 7A | Neutral transparent open face and solid accent checked face with paired contrasting tick. Use the local indicator edge on the Classic Dark default. Pending and disabled checked controls keep full fill and tick. Disabled must be recognisably unavailable. Protect focus, guards, recovery and existing operations. |
| 8A | In forced colours use system Highlight and HighlightText, a neutral system edge and independent focus. Verify on Windows with a native contrast theme and a screen reader. Emulation is supplementary. |

Shared adjustments belong in the established code-level UI guide at the semantic component owner. No new preference or functionality. Other conventions and workflows remain in force. Any additional product ambiguity goes to the product owner.

## Batch 1 · Baseline

The single checkout moved from `implementation/workspaces-refinement` to `implementation/global-checkboxes` at the same HEAD `547a55e366f188731a3b09968d634e2eaeacd15c`. Local main was `c19a50c`. There were 139 unrelated changed or untracked paths, including Workspaces changes to shared CSS, Settings, tests and guides. They stay outside checkbox commits. Use the working source for integration and compare the unrelated diff after each batch.

The [investigation viewer verifier](investigation/verify.mjs) passed on this working source before changes. It verified all 148 recorded source hashes, 94 PNGs, 36 comparison views and links. The [inventory](investigation/Audit.md), [Light measurements](investigation/standalone-light/observations.json) and [Dark measurements](investigation/standalone-dark/observations.json) therefore describe the actual starting code. Two-line draft deltas were 9.42 / 10.68 / 11.94 px. The preference was 11.06 px below its label. Original inert Markdown baselines differed by 1.16 px. Open parent and step centred at x20 and x40, with executing step text at x60.

Use local checkpoints for shared fields, task completion and editing, passive identities and Markdown, then integrated and Windows verification. Do not merge or publish to main without the owner’s final acceptance.
