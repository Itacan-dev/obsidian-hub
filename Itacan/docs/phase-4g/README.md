# Phase 4G input investigation

Product review draft. The local branch `investigation/phase-4g-inputs` starts at the approved Phase 4F closure, `083a9f3b99cfa74d834dec3ad4e55f928cb1c9d5`. The branch adds investigation files under this directory. The convention registry and production application remain at their approved state.

**Recommendation.** Keep native inputs and the existing `field()`, `.field` and `.text-input` owners. Ordinary text, select and segmented fields already resolve the approved paint, typography and dimensions. Four local issues account for visible differences. adjoining search frames double the seam, a stronger generic rule defeats the shared textarea minimum, ordinary field width reaches a form checkbox, and a Plan grid stretches a Roadmap date to 126 px. The task checkbox has a separate focus question. Its glyph, hit target and focus outline occupy different areas.

| Review material | Contents |
| --- | --- |
| [Provenance and reproduction](provenance.md) | Source identities, normal launcher, build comparison, fixture boundaries, versions and rerun commands |
| [Coverage and ownership](coverage.md) | Consumer-by-consumer crosswalk, source-only paths, absent counterparts, style and construction owners |
| [Measured findings](findings.md) | Field anatomy, native behavior, text editing, scheduling, completion, search, validation, preferences and contrast |
| [Candidate specification and product decisions](proposals.md) | INPUT-01–09, Classic values, manual adjustment points, six decisions, lab trials, migration and acceptance |
| [Standalone inventory](standalone-inputs.csv) · [Hub inventory](prototype-inputs.csv) | 670 and 118 control observations, including repeated states and schemes |
| [Representative pairs](paired.csv) · [Construction sites](construction-sites.csv) | Nineteen named comparisons in each scheme, plus 155 source matches with relative file paths and line numbers |
| [CSS contrast](computed-contrast.csv) · [Native checkbox pixels](checkbox-pixels.csv) · [Native affordance and focus pixels](native-paint.csv) | Measured relationships, including the two adjacent colours of focused checkboxes |

## Native-scale comparisons

Each strip retains one source pixel per image pixel. The first three rows compare the two production renderers. The last row shows the standalone CSS trial with focus on each constituent. The crop cuts off the far end of wide fields. Open the image at original size to inspect the seam. Hub uses the host locale and typography shown in the captures.

[Classic Light comparison](classic-light.png) · [Classic Dark comparison](classic-dark.png)

## Review outcome

A product decision is needed on ordinary field ownership, the textarea floor, native select and picker presentation, checkbox treatment, the scoped-search join and the Roadmap allocation. The trial removed the second search frame and verified restoration. The proposed changes await approval. The historical scoped-search and navigation-close failures remain open and non-blocking. The observations here concern the displayed controls and representative interactions.
