# Phase 5 · Structural investigation and Product design review

## Current review · architecture and implementation strategy

**Product approved the completed structural architecture and Phases 5.1–5.4.** Dashboard track dimensions and the identified individual window calibrations remain provisional. Phase 5.4 gives Home a local expansion owner with real Workspaces and Tasks destinations. [Consolidated specification and appendices](reconciliation/product-specification.md)

**Recommendation.** Establish the shared dashboard allocation and shell on Home, Project and Resource first. Prove the header on two different real panels and the dialog changes on a short and an allocated window. Introduce a dashboard-local expansion owner alongside the first continuous and replacing bodies. Keep the dated Plan scheduler, Regular Oath transitions, report eligibility and external Calendar provider in their own functional scopes. [Architecture and manual adjustment paths](reconciliation/architecture.md) · [Batches, dependencies, verification and approval gates](reconciliation/implementation-plan.md)

The [shell review](implementation-5-1/README.md) records allocation and access. The [panel review](implementation-5-2/README.md) records the six identities, commands and measured body cost. The [working-window review](implementation-5-3/README.md) covers native dialogs. The [expansion review](implementation-5-4/README.md) covers continuous Workspaces and replacing Tasks, interruption and Reduced motion. Product authorized Phase 6.1 Workspaces and Tasks reconstruction after closure. [Final scope and outstanding proofs](implementation-5-4/README.md#phase-5-closure)

| Review record | Use |
| --- | --- |
| [Phase 6.1 production review](../phase-6/implementation-6-1/README.md) | First reconstruction using the approved structural architecture, with actual Workspaces and Tasks, reversible measurements and outstanding category decisions. |
| [Updated decision register](decisions.md) | Disposition of all 23 original IDs with the historical register preserved below. |
| [Dashboard and object reconciliation](reconciliation/dashboard-and-objects.md) | Actual shell, navigation, headers, Files, Workspaces, task presentations, drag/selection and D4 obligations. |
| [Calendar and Progress](reconciliation/calendar-progress.md) | Appendix requirements, subsequent resolutions, prototype provider limits, report identity, aggregation and date/scroll behavior. |
| [Working windows and workflows](reconciliation/workflows.md) | D1–D9, category data, Plan/Oath transitions, destination browsers, staged writes, historical access and compatibility. |
| [Findings disposition](findings.md) · [Baseline catalogue](catalogue.md) · [Provenance](provenance.md) | Reclassifies old gaps and preserves mounted comparisons, limits, identities and the hash of the supplied document. |

Three implementation constraints affect the sequence. A designer’s change to a card must propagate to neighboring and corresponding dashboard tracks while adding runtime records must not resize them. The Calendar target needs external events unavailable to the current standalone. The new Oath depends on a dated global Plan model and on permissions being enforced beyond the renderer. The plan gives each a distinct acceptance gate.

<details>
<summary>Original investigation and opening discussion brief, before consolidation</summary>


The first design discussion should settle how Home and a full workspace allocate the space between navigation and the first working panel. Both products have a recognizable dashboard anatomy. The desk deliberately uses a different one. Project also has commands that Resource does not need. These differences determine how much room remains for panel identities, contextual actions and expanded content.

The investigation used the approved Phase 4J baseline, mounted both products and traced their owners. Prior Product decisions recover much of the intended Home and expanded-panel design. This package leaves structural conventions, implementation subdivisions and architecture open for Product discussion.

## First discussion · A · Shell and screen anatomy

Open the two Home images together, then the two Project images. They are full, ordinary 1440 × 900 captures at 100% zoom with the native chrome of each host. The Hub fixture uses a synthetic Project titled **Hub** inside **Canopy survey**. Its Project note has no populated cover image. Compare the order and allocation of regions independently of artwork and fixture population.

| View | Obsidian Hub | Standalone Itacan | What to look at |
| --- | --- | --- | --- |
| Home | [Home](hub-light/home.png) | [Home](standalone-light/home.png) | Follow the cover, four navigation destinations, identity and date, search and shortcuts down to the three compact panel headers. Then locate global capture. |
| Full Project | [Project](hub-light/project.png) | [Project](standalone-light/project.png) | Locate Work / Schedule / Roadmap in Hub. In Itacan, locate scope, Roadmap, Today’s plan and App shortcuts. Follow Files and the supporting Tasks/Progress column. |

**Already settled.** Home, full Project and full Resource share approved dashboard alignments. Search, navigation and the bottom bar stay outside the expanded grid. The four navigation peers and their semantics have a history. The desk has its own rail allocation. Preserve Phase 4 appearance, icon geometry, input and button behavior while judging these larger compositions. [Decision register](decisions.md) · [Approved alignment measurements](../phase-4c/implementation/README.md)

**Two decisions for Product.**

1. In the Project pair, keep Work, the independent Workspace Schedule and Roadmap accessible. Should Today’s plan sit beside scoped search as in Itacan, or with the workspace planning commands? Where should App shortcuts sit in that arrangement? This determines what remains directly reachable while browsing Files and when the command row wraps. Hub exposes Work and Schedule in both Project and Resource. Roadmap is Project-only. Standalone also places Today’s plan in the full Project toolbar.
2. The constrained pair shows the current command grouping. If the controls can no longer fit together, which belongs on the first line of the toolbar below the workspace identity, and which belongs on the next line? In particular, should search keep a usable field on its own row before a user needs to scroll down to Files? Take the ordinary composition first, then compare the same Project at 740 × 740. [Hub constrained](hub-light/project-constrained.png) · [Itacan constrained](standalone-light/project-constrained.png)

Record the intended placement for Home, Project and the simpler Resource as concrete screen requirements. The Phase 4 shared edges and the desk’s separately persisted split can already be preserved. The shell decision does not require designing a panel API. [Resource and desk comparisons](catalogue.md#family-a--shell)

## What changes the roadmap

- **Expanded Files demonstrates two different owners.** Navigation, search and global capture stay available. The switch strip replaces the compact Files title, the explorer survives and preview obtains its own space. The same host must also support Plan and Tasks replacing presentations and History retaining a live scroller. A generic show/hide animation would leave focus, interruption and preservation unspecified. [Expansion inventory](screens-and-panels.md) · [D4 motion and outstanding cases](../phase-4j/panels.md)
- **Reconstruction has feature work of its own.** Standalone can edit a daily Plan. Hub also has a dated Planner and automatic future Plan activation. A compatible frame cannot supply that scheduling behavior. The five-category History decision and the Statistics destination likewise reach beyond header placement. [Findings and gaps](findings.md)
- **Working windows already share behavior.** A compact Name prompt, Quick Add and the two-pane Inbox make different demands on the body. The existing dialog owns validation, focus, errors, asynchronous completion and responsive footer peers. The review should resolve which boundaries appear in individual windows before changing that shared owner. [Window and collection inventory](windows-and-collections.md)

## Discussion order and records

Discuss **A shell → B compact panels and headers → E repeated content → C expanded panels → D working windows**. E establishes what stays selected, mounted or independently scrollable inside C. Revisit the overlapping picker, Report and Inbox rows when D addresses nesting and available body space. The five families are discussion groupings. [Five design briefs](briefs.md) · [Dependencies, alternatives and phase boundaries](roadmap.md)

| Record | Purpose |
| --- | --- |
| [Visual catalogue](catalogue.md) | Paired actual screens, constrained and alternate states, labeled detail crops and host differences, organized by family. |
| [Product decision register](decisions.md) | Dated authorities, supersessions, present implementation, uncertainty and matters still open. |
| [Screen, panel and expansion inventory](screens-and-panels.md) | Hub and standalone construction, registration, geometry, scope and ownership for A–C. |
| [Working-window and collection inventory](windows-and-collections.md) | Shared lifecycle, actual consumers, row semantics and scoped differences for D–E. |
| [Classified findings](findings.md) | Structural duplication and differences, approved parity gaps, open decisions and existing limitations. |
| [Investigation provenance and limits](provenance.md) | Source and running identity, captured states, measurements, reproducibility and qualifications. |

</details>
