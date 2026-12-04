# Phase 5.2 · Panel construction

**Product approved this implementation on 5 December 2026.** The current header appearance, semantic mappings, separator dimensions and responsive behavior are accepted. Track dimensions remain provisional. The dated measurements and questions below describe the evidence submitted for that decision. [Product record](../decisions.md)

**Ready for Product review, 4 December 2026.** The six compact dashboard identities share one header and separator. Product's accepted shell and idle bar retain the Phase 5.1 geometry. Ordinary body viewports begin 1 px lower. The first Project card strip begins 45 px lower because Workspaces now has its own identity above the Projects subheading. Both changes fit the existing allocations. [Approved specification, B1–B3](../reconciliation/product-specification.md) · [Adjustment guide](../../ui.md#adjust-dashboard-panel-headers)

Final production source is `a349f2d4586611a8748de702dc0437277e95bf73` on `investigation/phase-5-structure`, including the shared construction from `4e040c840468c1a4ebebb46df80094e1db07c1f4` and the Files keyboard correction. The final renderer tree is `558a7c4a3e59c256c084899d1d698452305a1ad6`. The comparison build is the approved Phase 5.1 revision `fd46786381ad631bc0471f97608c7dc65b05a812`. The ordinary checkout built both renderers. Each capture used Electron 45.4.1, Classic Light, 100% zoom and a disposable library. [Phase 5.1 measurements](before.json) · [Phase 5.2 measurements](results.json) · [Launcher correspondence](launcher.json)

## Production screenshots

| Renderer viewport | What to inspect |
| --- | --- |
| 1440 × 1400 · Comfortable, Standard | [Home with Calendar away from today](home-ordinary.png) · [Project with Files, Tasks and Progress](project-ordinary.png) · [Resource with empty Files and Tasks](resource-ordinary.png) |
| 1100 × 840 · Compact, Extra large | [Home with Calendar on two rows](home-constrained.png) · [Calendar panel at its actual size](calendar-second-row.png). All three upper-panel titles align on the first row. |
| Files creation menu | [Project root at 1440 × 1400](files-root-menu.png) shows New note disabled and keyboard focus on New folder. [Inside a folder at 560 × 790](files-folder-constrained.png) shows both operations available. |

## Working commands and ownership

| Identity and catalogue drawing | Current compact behavior |
| --- | --- |
| Calendar · `calendar-days` | Back to today appears in the center when the agenda leaves its calculated return position. Enter restores that position and transfers focus to the agenda as the command hides. The existing dated-task agenda supplies the current anchor. |
| Plan · `goal` | New plan starts today's plan and opens the existing editor when creation is available. The active plan retains Edit plan and Finish plan in its footer. Leaving a new empty plan restores creation. The dated Planner requires its own workflow. |
| Tasks · `list-todo` | Add task opens the real editor with its dashboard or workspace scope. The document desk retains its labeled, document-aware Add task. |
| Workspaces · `folder-kanban` | Projects and Resources have text subheadings, each with its own trailing control group. The existing name-only New project action stays beside Projects. Category-aware Project creation is the gate for the main plus. |
| Progress · `rocket` | Create progress report opens the existing daily report editor, prioritizing the current workspace where applicable. Home Statistics remains accessible beside History. Report eligibility, history and the expanded year navigation keep their later scope. |
| Files · `folder-tree` | The plus opens New note and New folder through the shared menu. Header and context menu use the same permission and creation code. The Name, Modified and Created column buttons expose the active direction and support all six orders. When space is tight the columns scroll together inside Files. |

The header accepts an optional live identity strip, center control and actual expansion callback. It orders creation before expansion and selects the named maximize or minimize glyph from the supplied state. Production expansion depends on its future host and switching behavior. No compact panel supplies an expansion callback. The six identity mappings live in one catalogue, and feature handlers retain ownership of state and persistence. [Header construction](../../../renderer/ui/panel-header.js) · [Icon mappings](../../../renderer/ui/elements.js) · [Phase boundaries](../reconciliation/implementation-plan.md)

## Measured spatial cost

Measurements are CSS pixels. Body offsets start at the outer panel's top edge. The three matched viewport widths were 1440, 960 and 560 px. For each width, every Home, Project and Resource outer panel rectangle, grid track, inter-panel gap and bottom-bar rectangle matched the earlier build. [Before](before.json) · [After](results.json)

| Mounted consumer | Phase 5.1 | Phase 5.2 | Effect |
| --- | ---: | ---: | --- |
| Calendar, empty Plan, Tasks and Progress body start | 51 | 52 | The 36 px first row is followed by 4 px clearance, a 1 px rule and 4 px clearance. |
| Files browser top | 51 | 52 | The former browser carried its own 1 px top border. The inner browser content starts at 52 px in both builds. |
| Workspaces first Project strip | 51 | 96 | The new main header and separate Projects row add 45 px. In the 460 px ordinary track the visible Resource strip ends at 428 px. Hiding Resources changes the Project strip from 154 to 308 px and fits two rows inside the same panel. |
| Calendar header row at Standard | 36 px in the ordinary layout | 36 px on one row, 76 px stacked | Reflow uses 40 px inside Calendar. At Extra large the single and stacked heights were 37.05 and 77.05 px. |

At ordinary width the track pair was **376 and 460 px**. At a 500 px viewport, Compact and Extra large, the existing wrapped-layout allowance produced **428 and 512 px**. Both Resources states fit the 512 px panel. With Resources hidden, an 8 px temporary Project-card increase raised both tracks by 16 px to 444 and 528. Removing the override restored the pair. Phase 5.2 added no track allowance. [Collection and track trials](results.json)

## Alignment, adjustments and interaction

- **Horizontal alignment.** Calendar's 90.36 px identity and 106.72 px center occupied a 415.66 px ordinary row. The center was exactly on the row midpoint. At Standard, Large and Extra large the content required 303.44, 331.88 and 360.27 px respectively. Changing the real Calendar column to either side of each threshold moved the intact group between rows at both densities. Focus stayed on the same button. The maximum measured midpoint discrepancy was 0.01 px. At the 1100 px viewport the 307.33 px row stacked naturally and all three first-line heading tops measured 12.33 px inside their frames.
- **Unequal occupied sides.** A separate reversible renderer trial lent the factory Calendar's live center and the existing Tasks button. At 400 px the center stayed exact with a 90.36 px left side and either a 36 or 128 px right side. At 330 px with the wider right side, the center moved below and both edges held. This temporary combination was restored before subsequent workflow checks. A hidden Calendar center and the Tasks and Files headers used an edge-aligned flex row. Ordinary trailing targets measured 36 × 36 px.
- **Separator independence.** Baseline thickness, inside-frame inset, upper clearance and lower clearance measured 1 / 14 / 4 / 4 px. Four independent edits set those to 4, 28, 12 and 15 px respectively, one at a time. Every restored measurement matched. The open Task window retained its 560 × 510.30 px box and 53 px footer. Task and file row strokes stayed at 1 px, the Files tree grip at 5 px. A Files-only lower clearance of 13 px also preserved the exact neighboring Task row rectangle.
- **Commands and keyboard.** Enter, Space, arrow traversal, Home, Escape, Tab and native focus return were exercised on their applicable controls. The fixture saved a task, reopened an active Plan with its note, discarded an empty Plan, opened Statistics and saved a daily reflection. Files created and renamed a real folder and notes, generated a collision-free second name, and persisted the selected sort after remount. All six physical list orders were compared with filesystem names or timestamps.
- **Failure and retry.** Moving only the disposable selected folder produced an actual filesystem error. Focus returned to the Files trigger. After restoring the folder, the same menu created and renamed the note. Overlapping menu and keyboard creation produced one folder. Both Project and Resource roots disabled New note. [Fixture](review.mjs) · [Assertions and reversible trials](checks.mjs)

**Corrected during verification.** The first constrained Files implementation allowed Chromium to focus Created with 4.5 px of its right edge clipped. Keyboard focus now reveals the heading within the file table. Tab and Shift+Tab reached all three headings in a 219 px scroll region with 280 px of columns at an 820 px viewport. The original 960 px case also passed to within native subpixel rounding. [Recorded bounds and actual sort orders](results.json)

## Verification and limits

| Verification | Result |
| --- | --- |
| Production build and renderer | `npm.cmd run build` passed. The focused run compared served HTML, CSS and JavaScript byte-for-byte with the build before checking the nine dashboard layouts and capturing the seven PNGs. |
| Everyday Windows launcher | `Open Itacan.cmd` rebuilt the ordinary source using a fresh, identified test profile and a disposable copy of the bundled Field Library. Its five Home headings, Project Files menu, root restriction and Escape focus return passed. All three served SHA-256 values matched the verified renderer. [Launcher fixture](launcher.mjs) · [Digests](launcher.json) |
| Domain, foundation and appearance | All 34 domain and foundation tests and all 120 laboratory appearance combinations passed. The deterministic Preset-save retry and the desk image/PDF task-source and Oath commitment fixture also passed. |
| Broad desktop workflow | The run during implementation passed the changed Calendar and Files paths. It later timed out at the historical `Session.md` result containing “Undo after remount”. Its subsequent assertions did not run. The dedicated final renderer and launcher checks above completed. |

**Visual review concluded on 5 December 2026.** Product accepted the rendered identity glyphs and scale, divider inset and clearance, and the responsive second row. The shell and idle bar retain their approval. Product reserved final track dimensions for evaluation with reconstructed panel contents. Expanded switching, D4 motion, future-dated Plan activation and the final Calendar and Progress bodies remain in their commissioned later phases.

The existing navigation-position, scoped-search, navigation-close and intermittent Project-card reordering qualifications remain open. Renderer keyboard focus, accessible names and command availability were verified here. Native tooltip timing and Narrator spoken wording retain their earlier qualifications. [Historical verification](../../verification.md) · [Phase 5.1 review](../implementation-5-1/README.md)

From the ordinary `Itacan` directory, build with `npm.cmd run build`, then run `node docs/phase-5/implementation-5-2/review.mjs`. On Windows run `node docs/phase-5/implementation-5-2/launcher.mjs` after the renderer check. The saved Phase 5.1 measurements supply the comparison directly.
