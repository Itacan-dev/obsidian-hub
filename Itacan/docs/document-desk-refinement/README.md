# Document Desk refinement

**[Published and formally closed](closure/publication.md)** · 13 December 2026 · Phase 8 deferred and unstarted

[Final Product acceptance](closure/acceptance.md) · [Reviewed closure report](closure/README.md) · [Continuing qualifications](closure/README.md#qualifications-and-publication-boundary)

Fourteen decisions implemented within their approved boundaries. All seven implementation batches have Product approval. Live Preview is the initial default for new Markdown views without a saved choice. [Promotion evidence](closure/promotion.json) · [Integrated session](closure/session.json) · [Final gallery](closure/Gallery.html) · [Verification](closure/verification.json) · [Earlier attempts](closure/attempts.json) · [Build and launcher](closure/launcher.json) · [Offline verifier](closure/verify.cjs) · [Adjustment guide](../ui.md#adjust-the-document-desk)

**[Note View sidebar follow-up](sidebar-selector/README.md) · Awaiting Product review.** The B4A clarification keeps both Files and Tasks reachable in a locally expanded header. [Renderer evidence](sidebar-selector/README.md#compiled-renderer-sequence) · [Verification](sidebar-selector/verification.json)

## Decision and implementation index

The [decision register](decisions.md) retains the original scope and acceptance wording. The [approved strategy](strategy.md) identifies each review boundary. The D1B promotion followed DD-4 approval in a separate commit.

| Approved decision | Implementation | Delivered behavior |
|---|---|---|
| A1B — Saving and persistence correctness | [DD-0A](dd-0a/README.md) · [DD-0B](dd-0b/README.md) | Shared write reconciliation, draft protection and managed moves |
| A2C — Contextual saving controls | [DD-3](dd-3/README.md) | Menu Save, direct Manual Save and exceptional feedback |
| B1A — Workspace identity | [DD-1](dd-1/README.md) | Project or Resource identity |
| B2A — Independent file filter | [DD-1](dd-1/README.md) | Independent filtering within the Desk |
| B3A — Shared panel identities and creation | [DD-1](dd-1/README.md) | Files and Tasks actions using shared controls |
| B3.1A — Consistent root eligibility | [DD-1](dd-1/README.md) | Consistent eligible root destinations |
| B4A — Local vertical expansion | [DD-1](dd-1/README.md) | Local Files or Tasks expansion and restoration |
| B5A — Constrained sidebar layout | [DD-1](dd-1/README.md) | Responsive rail and bounded scrolling |
| C1A — Integrated document tabs | [DD-2A](dd-2a/README.md) · [DD-2B](dd-2b/README.md) | Current tab reachability, status allowance and integrated strip |
| C2A — Continuous document surfaces | [DD-2A](dd-2a/README.md) · [DD-2B](dd-2b/README.md) | Flat document surface and effective divider targets |
| C3A — Quiet document location and actions | [DD-2B](dd-2b/README.md) | Physical path, logical reveal and contextual commands |
| C4A — Media viewers | [DD-2A](dd-2a/README.md) · [DD-2B](dd-2b/README.md) | PDF and image controls, zoom and position per view |
| D1B — Bounded Live Preview fidelity | [DD-4](dd-4/README.md) | Eleven bounded requirements and initial-default gate |
| D2A — Mode precedence and access | [DD-3](dd-3/README.md) | Existing modes, splits, restoration and explicit route intent |

## Approved batches and evidence

**[DD-4 · Product approved](dd-4/approval.md) · [Report](dd-4/README.md)** · D1B Live Preview · Production `2821531` and correction `8297acc` · [60 original PNGs in 39 comparisons](dd-4/Gallery.html) · [Inventory](dd-4/index.json) · [Visual measurements](dd-4/visual.json) · [Editing and bytes](dd-4/editing.json) · [Authorization and images](dd-4/access.json) · [Trials](dd-4/trials.json) · [Verification](dd-4/verification.json) · [Manual guide](../ui.md#adjust-live-preview). Approved at `ed560cb`.

**[DD-3 · Product approved](dd-3/approval.md) · [Report](dd-3/README.md)** · A2C and D2A · Production `62380b7` and `de11875` · [41 original PNGs in 25 comparisons](dd-3/Gallery.html) · [Inventory](dd-3/index.json) · [Modes and controls](dd-3/commands.json) · [Saving and authorization](dd-3/saving.json) · [Failures and recovery](dd-3/failures.json) · [Verification](dd-3/verification.json) · [Native dragging](dd-3/drag.json) · [Manual guide](../ui.md#adjust-document-continuity). Approved at `1cfb4c9`.

**[DD-2B · Product approved](dd-2b/approval.md)** at `72bfbbd` · [Report](dd-2b/README.md) · C1A–C4A presentation · Production `d7399bb` · [48 original PNGs in 31 comparisons](dd-2b/Gallery.html) · [Capture inventory](dd-2b/index.json) · [Presentation](dd-2b/presentation.json) · [Controls](dd-2b/controls.json) · [Tabs](dd-2b/tabs.json) · [Media](dd-2b/media.json) · [Native dragging](dd-2b/drag.json) · [Verification](dd-2b/verification.json) · [Windows launcher](dd-2b/launcher.json) · [Manual guide](../ui.md#adjust-document-continuity). Product accepted all five recommended treatments. Approval recorded in `15cd930`.

**[DD-2A · Product approved](dd-2a/approval.md)** at `ab944dc` · [Continuity report](dd-2a/README.md) · Production `7db3575` · [Offline comparisons](dd-2a/Gallery.html) · [Original scenarios](dd-2a/replay.json) · [Controls](dd-2a/controls.json) · [Tabs](dd-2a/tabs.json) · [Media](dd-2a/media.json) · [Native drag trials](dd-2a/drag.json) · [Verification](dd-2a/verification.json) · [Manual guide](../ui.md#adjust-document-continuity). The historical drag-start failures remain unexplained. Approval recorded in `cd6f2d6`.

**[DD-1 · Product approved](dd-1/approval.md)** at `b773c31` · [Sidebar implementation](dd-1/README.md) · Production `77f2ee4` · [Offline comparison gallery](dd-1/Gallery.html) · [Measured layouts and routes](dd-1/observations.json) · [Build and checks](dd-1/verification.json) · [Windows launcher](dd-1/launcher.json) · [Adjustment guide](../ui.md#adjust-the-document-desk-sidebar).

**[DD-0B · Product approved](dd-0b/approval.md)** at `e71d668`. [File-operation integrity](dd-0b/README.md) · Production `8a87419`. [Windows trials](dd-0b/identity/after.json) · [Interruption decisions](dd-0b/recovery/README.md) · [Draft protection](dd-0b/drafts/README.md) · [Compiled relocation](dd-0b/renderer/README.md) · [Oath boundaries](dd-0b/scope/README.md) · [Verification](dd-0b/verification.json). A1B is approved in full. Approval recorded in `41e0ad4`.

**[DD-0A · Product approved](dd-0a/approval.md)** at `af66809`. [Document saving correctness](dd-0a/README.md) · [Pending and interrupted writes](dd-0a/pending/README.md) · [Failures and exact verification](dd-0a/failures/README.md) · [Authorization and close](dd-0a/authorization/README.md). Production `9869543`.

## Original investigation and archive replay

The investigation and approvals are historical records. The [reviewed report](closure/README.md) records the corrected production identities and the pre-publication assessment. The [publication receipt](closure/publication.md) records formal closure.

- [Approved decisions](decisions.md) · [Approved sequence and boundaries](strategy.md)
- [Historical investigation and integrity checks](investigation/README.md) · [Offline original investigation](investigation/Investigation.html) · [103 original captures](investigation/Gallery.html)
- [Persistence investigation](investigation/evidence/persistence/persistence.md) · [Navigation and Presets](investigation/evidence/navigation/navigation.md) · [Hub and Obsidian](investigation/evidence/prototype/prototype.md)

The original 13 questions preceded approval. Separating B3.1A root eligibility brought the decision count to 14. Replay the historical packages from Itacan using Node and the linked scripts. Archive counts include reused images across packages.

- [INVESTIGATION verifier](investigation/verify.cjs) · 103 PNG entries
- [DD-1 verifier](dd-1/verify.cjs) · 26 PNG entries
- [DD-2A verifier](dd-2a/verify.cjs) · 28 PNG entries
- [DD-2B verifier](dd-2b/verify.cjs) · 48 PNG entries
- [DD-3 verifier](dd-3/verify.cjs) · 41 PNG entries
- [DD-4 verifier](dd-4/verify.cjs) · 60 PNG entries
