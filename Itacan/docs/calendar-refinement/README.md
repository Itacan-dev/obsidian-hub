# Native Calendar · approved implementation strategy

**CAL-4 is ready for Product review.** [Expanded month navigator](cal-4/README.md) · [Self-contained renderer gallery](cal-4/gallery.html) · [Verification](cal-4/verification.md) · [Calibration proposals](decisions.md#cal-4--awaiting-product-review)

**CAL-3 received Product approval at `27b688b`, including all 28 captures.** [Approved implementation](cal-3/README.md) · [Portable renderer gallery](cal-3/gallery.html) · [Measured verification](cal-3/renderer.json)

**CAL-2 received Product approval at `dbd730f`.** [Open the renderer gallery](cal-2/gallery.html) · [Implementation and recommendations](cal-2/README.md) · [Verification evidence](cal-2/verification.json)

[Final Product register](decisions.md) · [Original standalone investigation and alternatives](investigation/Calendar.md)

**CAL-1 received Product approval** at `7f6379c`, including [both interpretations](decisions.md#cal-1--product-approval). See the [implementation report](cal-1/README.md), [recorded examples](cal-1/examples.json) and [verification results](cal-1/verification.json).

The investigation used published main `4f49aea80b7631f36617f9e250b6f41262750147`. Its recommendations document the discussion. The final register governs implementation.

| Sequence | Scope | Review boundary |
| --- | --- | --- |
| CAL-1 | Native events and temporal foundations | Library operations, civil and absolute time, permissions and a read-only unified projection. Retain both existing Calendar presentations. Stop for Product review. |
| CAL-2 | Native event editor | Shared Add/Edit and inspection, temporal controls, offset choices and confirmed deletion. Separate Product review. |
| CAL-3 | Unified Calendar and production cutover | Chronological Agenda, owner routing, refresh, plus menu and continuous expansion. Retire Calendar Start rows. Separate Product review. |
| CAL-4 | Expanded month navigator | Jump and browsing rules, temporary empty dates, authorized occupancy and responsive layout. Separate Product review. |
| After the four batches | Consolidation and publication | Await separate authorization after review. |

Stop at CAL-4. Closure, consolidation and publication require separate Product authorization. External integration, synchronization and Phase 8 remain outside this work.

## Preserved baseline

The original Markdown references 18 standalone application captures. Verification records cover [ordinary task Calendar](investigation/captures/ordinary-checks.json), [controlled Agenda](investigation/captures/agenda-checks.json) and [Oath handoff](investigation/captures/oath-checks.json). The original clocks, disposable profile paths and build identities describe those runs. The embedded HTML duplicate and unreferenced full-window captures were omitted. These are pre-implementation observations.
