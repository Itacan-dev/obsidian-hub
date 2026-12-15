# Workspaces · local implementation review

**13 December 2026 · Awaiting visual and functional acceptance**\
[Open the six comparison sheets](Gallery.html) · [Before](before.png) · [Candidate](future.png) · [Recovered column](recovered.png) · [Full dashboard](home-1440Dark.png)

R1, R2 and R3 are approved. No publication or push. The implementation uses the ordinary Itacan checkout on `implementation/workspaces-refinement`, based on `547a55e366f188731a3b09968d634e2eaeacd15c`. [Decisions](../investigation/Decisions.md) · [Plan](../implementation-plan.md) · [Scoped amendments](../convention-amendments.md) · [Registry](../../ui-conventions.md#workspaces-refinement--13-december-2026) · [Manual guide](../../ui.md#adjust-the-phase-51-dashboard) · [Architecture](../../design-system.md) · [Verification](../../verification.md)

## B0 · Comparison conditions

Windows, Electron 45.4.1, Node 24.22.1. The pre-change build matched all 82 bundled renderer outputs and the main and contract sources. The populated library had Active 1, Future 4 and Shelved 2. [Baseline](before.json) and [candidate](geometry.json) use a 1440 × 900 renderer, 1361 px dashboard content, 100% zoom, 1× scale, Standard, Comfortable and Classic Dark for the matched Future comparison. The taller Home captures include the cover and footer. Screenshots are renderer captures. The optional gallery outline is separate from the PNGs.

Each session used a separate temporary Electron profile and a copy or test library. Additional cases use generated counts, long names, fixed folders, extra folders, a restricted Oath and test records. Appearance sweeps set the same root presentation attributes locally. The appearance suite separately exercised persisted preferences. Source and settings hashes were checked against the originals. The existing Phase 7 location screenshot and two demo scripts were left alone. No library, profile or dependency changes ship with this review.

## B1 · Project status

**15 December 2026 update.** The [approved revision](../investigation/Decisions.md#2--project-status) supersedes the neutral styling and measurements below. In development Electron, compact and expanded groups centered at 30 px with equal widths and a 2 px inset. Checks covered both Classic themes, five accents, pointer and keyboard states, disabled selection, adjustable rows and stacking at 540 px with Extra large text. Minimum measured enabled text contrast was 4.59∶1 and selected fill against the container was 3.56∶1.

The shared [secondary choice](../../../renderer/ui/choice.js) keeps native Tab stops, pressed semantics and the full count. Only Home opts in. A rectangular frame contains neutral 3 px corners. Width includes the bold label in every state. The [stacked example](stacked.png) is a 540 CSS px diagnostic viewport with 105 active Projects. The real button stays mounted across collision and count changes.

[60 production combinations](paint.json) cover both Classic themes, five accents, three text sizes and two densities. Equal segment widths, no label overflow and transparent successor seams in all samples. Minimum computed contrast ratios at rest were 9.29 for the selected label, 5.74 for ordinary text, 4.43 for the selected edge against its fill and 5.20 for the focus role against that fill. [Hover](hover.png) · [Hold](held.png) · [Focus after outside release](keyboard.png). The default variant remains in [the laboratory](../../../test/design-lab/choices.js).

## B2 · Common geometry

| 1440, Standard and Comfortable | Baseline | Candidate |
| --- | ---: | ---: |
| Upper and lower tracks | 376 / 460 | 376 / 376 |
| Combined with gap | 848 | 764 |
| Compact Project | 278.44 × 138 | 283.77 × 121 |
| Open Resource height | 118 | 108 |
| Horizontal gap | 16 | 8 |
| Visible horizontal track on overflowing Projects | 15 | 0 |
| Rolling Progress square | 62.61 | 49.64 |

[Shared layout](../../../renderer/ui/shared.css) owns `--dashboard-row-reference`. [Home](../../../renderer/home/home.css) owns `--workspaces-section-row`. The 52 px ordinary header, two 30 px headings, 4 px first clearance, two 8 px gaps, separator and outer edge leave 242 px for two rows. Opening Resources assigns the balance after one Project and both clearances. The frame, inner inset and focus clearance put the first face at x = 18. Subtract two 18 px insets and two gaps from 903.33 px, then divide by three. Expanded uses that same compact width. The reference result differs by a fraction of a CSS pixel from ideal arithmetic because Chromium lays out tracks at fractional precision.

| Section input | Effective Standard | Project | Resource |
| ---: | ---: | ---: | ---: |
| 26 | 26 | 125 | 112 |
| 28 | 28 | 123 | 110 |
| **30** | **30** | **121** | **108** |
| 32 | 32 | 119 | 106 |
| 36 | 36 | 115 | 102 |

[All 30 heading trials and a 380 px dashboard trial](rows.json). Extra large raises 26 to about 27.05 for text and frames. At 380 with Compact density the two-track allocation became 769 and the Project 123. Overrides were removed. Both [New project](new-preview.png) and [Settings](settings-preview.png) produced a 285 × 121 preview at the dialog cap.

- [81 geometry records](geometry.json) include 0, 1, 2, 3, 4, 6, 7, 24 and 105 Projects. Open and closed dividers start at 215 and 344, or 603 and 732 expanded. The Project starts 4 px below its heading and Resources 4 px below theirs. Sparse rows preserve capacity. Extra folders produced the only compact outer travel, 20 px closed details and 93 px open. [Additional 175% pressure sample](zoom175.json).
- [48 round trips](configurations.json) cover the difficult widths, both densities, all text sizes and separate 1×, 1.25× and 1.5× scale runs. Each record contains compact, expanded and returned samples. All 48 retained exact Project dimensions within each configuration. At 1068 the measured trailing gutter restored the third column. The ordinary 1440 case keeps four with normal placement. At 1× the last complete row finished 8 px above the rule. Across fractional scales the measured range was 7.68–8.41 px.
- The [1195](lane-1195.png) and [1196](lane-1196.png) samples increase artwork by 0.21 px while preserving the caption lane. [Live updates](live.json) kept the same dimensions through a status move, creation, deletion and reordering.

## B3 and B4 · Browsing, reorder and handoff

[Timed input trace](gestures.json) · [Sort, keyboard, Oath and motion results](extra-checks.json) · [Rejected save](rollback.json) · [Focused regression](../../../test/workspaces.desktop.mjs)

- No stationary edge travel. A 5 px move remained below pickup. At 7 px the strip moved 7 px. The 180 px pan stayed at 180 after release and pressing Alt late had no effect. Closed Projects panned 110 px. Resources panned 96 px and keyboard reveal reached the 165 px end. The all-disabled Resource lane accepted keyboard scrolling during the test Oath.
- Modified click stayed on Home. Releasing Alt before pointer-up retained reorder. Escape, blur, pointer cancellation, outside release and crossing a Plan tier preserved order and revision. A disposable main-process write rejection restored the same order, revision and proxy count. All three automatic sorts rejected pointer and keyboard reorder. With Custom, an accepted pointer change and a keyboard reversal wrote one revision each. Right-click and Shift+F10 both opened the Project menu.
- Ordinary 120 px wheel input moved the strip 120. Native horizontal 80 and shifted 120 took it to 200 and 320. Diagonal and zoom events bypassed routing. Twenty 0.2 px deltas added 4 px. A cancelable 120 px event with constrained remaining distances moved the real strip 30, panel 20 and page 70. [Regression output](checks.json). No global wheel listener or hover-driven browsing.
- Compact x = 1460 anchored the first expansion. After vertical travel to y = 155 the next close and reopen restored 1460 and 155 independently. Directional shading disappeared when the lane fit. The expanded Project scrollbar stayed native and thin.

## B5 · Integration

[Neighbor geometry](neighbors.json) covers all five Home expansions and Files, Tasks and Progress in both full workspace kinds. Ordinary Files measured 764, then 1540 at 1068 and 764 at 700. Tasks stayed 376 at ordinary width. Rolling Progress retained 30 days and measured 47.39 px cells at 1160. The annual view exposed 365 days. Switching directly from Workspaces through Progress, Calendar, Plan and Tasks back to Workspaces returned focus to the appropriate controls. Reversal, mid-transition resize, explicit Reduced, System with OS reduction on and off and live reduction settled without leftover motion slots.

[Recorded checks](checks.json) · [File hashes](manifest.json). All 149 unit tests, the complete desktop script, the focused Workspaces test, Calendar, production appearance and the 120-combination design lab passed. Three interrupted-writer tests initially timed out comparing Windows short and canonical paths. The unchanged tests passed with a canonical temporary path. The desktop reorder test now holds Alt. The appearance test selects Read and checks the matching Markdown heading, which replaces the generated inline title.

### Qualifications for review

- Windows delivered Alt. Physical macOS Option, native macOS overlay gutters, hardware trackpad momentum and screen-reader output remain unverified. No alternate modifier was introduced.
- Current time-only Oaths reject Rest. The [active Oath capture](active-oath.png) is from a real test Plan. The legacy Rest path is covered by the existing commitment unit test. A legacy active record is interrupted on reopening, so there is no live Rest screenshot.
- The matrix samples user workflows and representative combinations. It does not independently replay every historical Files split, missing-artwork failure, notice, OS input remap or every panel's last command under every appearance. The existing desktop and calendar suites cover the surrounding workflows. The gallery is for final product review.

No publication or push before final visual and functional approval.
