# Phase 4F · Classic button investigation

**3 December 2026 · Awaiting product decisions.** Keep the standalone button factory. The strongest case for a change is the first step of a destructive operation. In Hub’s task editor, Delete task has a red label, Cancel has an ordinary label and Save has an accent fill. In standalone, Delete task and Cancel share the same paint. Standalone already has a distinct filled destructive confirmation. Product can change that first step independently of target size, iconography, keyboard defaults and confirmation behavior.

![Native-size comparison of Add task and the task editor footer in Dark](comparison-dark.png)

**Keep intrinsic footer widths as the default.** Hub’s three task-editor actions each measure 95.08 px. Standalone’s measure 99.55, 72.88 and 61.27 px. At a 380 px viewport they fit on one line, including at Extra large text. Equalizing to the widest pushes Save to a second line. Navigation and Quick Add tiles already have useful, locally owned equal widths. [Light comparison](comparison-light.png) · [Width trials and action hierarchy](findings.md)

| Review material | Contents |
| --- | --- |
| [Provenance, cleanup and closure](provenance.md) | Source and tree identities, normal launcher, build comparison, fixture checks, measurement conditions, limitations and the thirteen-image Phase 4E approval. |
| [Hub inventory](prototype-inventory.csv) · [Standalone inventory](standalone-inventory.csv) | Search by operation, family, view, theme, owner, accessible name, composition, dimensions, paint and state. Mounted rows point back to their samples. Source-only rows identify unmeasured families. |
| [Paired controls](paired-controls.csv) · [Construction sites](construction-sites.csv) | 37 operational comparisons in each scheme, including one-sided cases. The source index includes literal construction, indirect action descriptors and feature utilities. |
| [Owners and findings](findings.md) | Where construction, style and width live, actual interface differences, working-window hierarchy, sizing, state and accessibility results. |
| [Classic specification](classic.md) | Proposed appearances, exact semantic paint, orthogonal properties, adjustment paths and exceptions. |
| [Conventions and approval docket](decisions.md) | Eight candidate BUTTON conventions, product choices, migration order, laboratory specimens, reversible trials and release checks. |
| [Contrast](contrast.csv) · [State paint](state-paint.csv) · [Footer widths](footer-widths.csv) · [Raw evidence](raw/) | Measured foreground/background pairs, production DOM and accessibility observations, per-scheme keyboard checks, preference sweeps and width trials. |

Every BUTTON entry in this package is a proposal. Product’s Phase 4E visual approval is recorded in the [implementation review](../phase-4e/implementation-review/README.md#visual-review). The [governing rules](../design-system.md#governing-rules), [approved registry](../ui-conventions.md) and [manual guide](../ui.md) remain the authority for ARCH, COL, TYPO, SPACE, BORDER and ICON.
