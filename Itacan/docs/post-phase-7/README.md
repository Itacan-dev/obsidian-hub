# Post-Phase 7 closure

Product approved F1, F2 and F3, including the final presentation and reported verification. All [28 Files decisions](../files-refinement/decisions.md) are closed. The combined production revision is `833cdffee9f88e98544a0a47d2961482abb42afa` with renderer tree `0bddc4cd0aa01c8edea2cff1283df2d2e1a01482`. The closure commit adds documentation and verification records only. The starting point is [Phase 7 closure](../phase-7/closure.md) at `422b9de`.

## Included revisions and references

| Revision | Approved baseline |
| --- | --- |
| [Lucide](../icon-refinement/README.md) · `df8de2f` | Vanilla Lucide 1.90.0 pinned in the manifest and lockfile. The complete catalogue ships offline with its notices. One semantic mapping selects each drawing. |
| [F1](../files-refinement/f1/README.md) · `32548dc` | Shared dashboard and desk hierarchy. A 32 px row, 24 px disclosure lane, 14 px chevron, 17 px object, 6 px name gap, and 16 / 12 px indentation. The scoped BUTTON-04/07 and SEL-04 revisions preserve whole-row feedback, keyboard focus, reordering and attachment identity. |
| [F2](../files-refinement/f2/README.md) · `16fe16a` / `d1dcd07` | Inset explorer, relative routes, common heading rule, file identities, sorting, selection and independent preview. The 14 px inset and 1 px rule with 4 px clearances align the regions. Product chose one third for the compact tree and retained 25% tree and 32% preview when expanded. |
| [F3](../files-refinement/f3/README.md) · `54ac918` / `4d9f76a` | Final compact share, direct active Plan glyph and indirect unfinished-work dot, guarded return to compact Files with selection and focus restoration. Keep 16 / 7 px marks with a 4 px gap and 0 px extra end inset. |
| [Expanded Progress](../annual-progress/README.md) · `7381245` | The labeled grid fills the available width with safe centering, seven rows, 9 px minimum, no default maximum, 1 px gaps and 16 px clearance to the independently scrolling list. |
| [Manual presentation](../ui.md) · `833cdff` | The owner's assignments, scalable title, identity dimensions, action placement and Project status alignment are now recorded in source. The lab specimen and assertion include the seventh size. |

## Manual calibration

- **Seven icon assignments.** Calendar uses `calendar`, Plan and Planner use `clipboard-list`, Workspaces uses `folders`, Progress and Log progress use `clipboard-check`, and Files uses `files`. The Plan mapping also supplies direct membership. [Current intent index](../icon-refinement/intents.md)
- **Typography and chrome.** The panel title uses the new 18 px primitive at 1.25 leading, independently of the 16 px card title. The panel identity is 18 px and the window identity is 44 px with a 12 px gap. Panel identities retain 8 px spacing. Trailing action boxes have a 0 px gap and a derived 8 px outward offset (14 px inset minus 6 px top clearance). The resulting end clearance is 6 px. [Header adjustments](../ui.md#adjust-dashboard-panel-headers) · [Window adjustments](../ui.md#adjust-working-windows)
- **Workspaces.** The Project status group centers between balanced tracks when it fits. The Projects label keeps its intrinsic width when space tightens. Resources retains its trailing disclosure. [Status and card adjustments](../ui.md#adjust-project-and-resource-cards)

## Verification and evidence reuse

The production build passed. The ordinary Windows launcher opened a fresh profile and a disposable Field Library. Its development flag, offline Home, served HTML, CSS, JavaScript and loaded chunks were checked against the build. All 16 compared build files matched after the launcher rebuilt them. The generated notices include Lucide's license. [Launcher receipt](launcher.json) · [Launcher procedure](../icon-refinement/launcher.mjs)

The catalogue check compared all 2,181 canonical modules to the installed exports. All 83 intents rendered their expected definitions, covering 50 distinct names. The lab passed 120 appearance combinations. Production Electron measured 18 / 20.4 / 22.8 px titles at the three text preferences. Compact and expanded Project status centers were within 0.01 px of the midpoint at 1440 px. At 480 px with Extra large text the protected label moved the group 30.5 px right without overlap or overflow. Settings measured 980 × 780 px at desktop width and 448 × 780 px at 480 px. [Classic Light and Dark geometry](geometry.json)

All 18 [annual and compact comparisons](../annual-progress/README.md) were checked against their baseline. Fresh Home ordinary, Project wide and Resource constrained measurements matched the saved records exactly, including the rolling view. The ordinary and wide Light cells measured 23.55 and 29.94 px. The constrained Dark grid started at the leading edge and provided 163 px travel to the last week. The replay exercised year navigation, keyboard report opening, expansion, collapse and retained scrolling.

The F3 runs included the same local presentation adjustments. The rebuilt entry script, stylesheet and HTML match all four F3 SHA-256 receipts. Main-process code, contracts, dependencies and build configuration match the F3 candidate. This preserves the applicability of the 23 focused domain tests, Files and desk checks, deterministic Preset and two-pane editor evidence. [F3 visual measurements](../files-refinement/f3/visual.json) · [Live Plan changes and file operations](../files-refinement/f3/changes.json) · [Desk return and unavailable documents](../files-refinement/f3/returns.json) · [Active and continuing Oath handoff](../files-refinement/f3/handoff.json)

## Observations and qualifications

Product retained full timestamps despite their cost to filenames at constrained widths. The contents-list Plan mark sits close to Created, about 4 px in the Standard sample. Both observations are non-blocking.

Navigation position, scoped search, navigation close, intermittent Project reordering and compact Plan completion remain open. The earlier navigation timeout left subsequent assertions unverified. Prior responsive observations, Narrator and assistive-technology limits, touch, native tooltips, locale, cross-platform and physical synchronization qualifications carry forward. The historical dependency alerts still require applicability assessment. Public distribution requires artwork clearance or replacement. The earlier retirement inventory and separately deferred functionality retain their original scope. [Phase 7 qualifications and deferred work](../phase-7/closure.md#evidence-and-outstanding-qualifications)
