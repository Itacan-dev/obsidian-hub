# Scrollbars · product decisions

The product owner approved all six [investigation recommendations](investigation/Decisions.md) on 15 December 2026 for standalone Itacan. These decisions govern [SCROLL-01](../ui-conventions.md#scrollbars). The investigation remains the pre-change record. [Implementation and qualification](README.md) records the current result.

| Decision | Approved outcome |
| --- | --- |
| SB-01 A | Align the native lane with the panel or viewport edge. Preserve the existing content measure and responsive thresholds by redistributing the existing inset and scrollbar allocation. Keep the active Plan balanced on overflow. |
| SB-02 A | Use one treatment for eligible application-owned scrollports on both axes. Preserve specialist contracts and native exceptions with an explicit reason and review condition. |
| SB-03 A | Honor a verified OS policy and live changes. Fall back to Chromium when the signal is missing, ambiguous or overridden by accessibility requirements. No application preference. |
| Width | Change directly between 4 px and 7 px on native thumb hover or hold, with no width animation. Grow inward and keep the outside edge 6 px in. |
| Visibility | After scrolling ends, retain feedback for 650 ms unless another interaction still needs it. Fade in over 100 ms and out over 150 ms. Effective reduced motion removes transitions. |
| Architecture B, fallback A | Paint native Chromium parts with a shared CSS family and one renderer visibility owner. Keep native input, geometry, hit testing, dragging and track actions. Unqualified contexts retain original native rendering. |

The initial lane is 16 CSS px with a 24 px minimum thumb, fully rounded ends, clear track and corner, and no arrows or visible border or shadow. Use the three neutral [theme mappings and adjustment controls](../ui.md#adjust-scrollbars). These approvals authorize local implementation and verification. Distribution and release remain separate.
