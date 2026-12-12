# DD-1 · Document Desk sidebar

**12 December 2026 · Awaiting Product review** · [Offline comparison gallery](Gallery.html) · [Adjustment guide](../../ui.md#adjust-the-document-desk-sidebar) · [Measurements](observations.json) · [Build and checks](verification.json) · [Launcher](launcher.json)

The workspace name is now a heading. **Root** in Files opens the workspace root. **Workspace** still returns to the saved eligible folder and reveals the returning file. The filter remains above Files and Tasks while either panel is expanded. Both use the same compact content and controls throughout.

Product approved [DD-0B](../dd-0b/approval.md) at `e71d668106cbee3cb486de9d12403e74f64acd10`. Approval commit `41e0ad4` completes A1B. DD-1 production is `77f2ee438c84fd3a3258e664c5978500aedc41f1` on `implementation/document-desk-refinement`. The [14 decisions](../decisions.md) and [original investigation](../investigation/README.md) remain intact. This is the third of the [seven batches](../strategy.md). The six sidebar directions are approved. Their renderer calibration and implementation await acceptance.

## Review route

Open [Gallery.html](Gallery.html) by itself, including offline. Use the pair selector and arrows, choose captures independently, swap sides or use single view. Activate either image for native pixels and press Escape to return. The [inventory](index.json) gives original pixel dimensions, run, revision and complete SHA-256 for each capture.

| Pairs | Product question and recommendation |
| --- | --- |
| 1–4 | Keep the centered name and secondary type at ordinary width. The leading trial aligns them with the filter but leaves the identity off-center above the routes. Allow the leading arrangement when the rail narrows. Keep direct Plan membership and the indirect dot visible. |
| 5–7 | Keep one ordinary first row called **Root**, with accessible name **Workspace root** and the full destination on the control. The longer visible label clipped at minimum width. Keep this route available during a successful filter, even with no matches. Check the physical folder and Project name together in the attached creation menu. |
| 8–11 | Use the same panels throughout expansion and restoration. Keep wrapped actions together at the trailing edge. The leading trial puts them below the identity but changes the edge users follow during resize. |
| 12–15 | Review the two-line name, long task metadata and short-height scrolling. Protect two command heights of browsing room per list and give the combined allowance to an expanded list. At exceptional depth the tree can scroll internally in both directions. |
| 16 | Check the unchanged Home and full Project controls alongside the sidebar. Dashboard expansion keeps its existing behavior and icons. |

Both alignment trials applied only temporary inline styles in the running compiled application. The fixture removed them and compared the restored heading box or full panel geometry. These are review alternatives only. No global spacing, typography, target or motion values changed.

## Decision coverage

| Approved direction | Result |
| --- | --- |
| B1A · Workspace identity | The actual Project or Resource name uses a static `h1`, its existing type and Plan relevance. The heading has no activation, folder decoration, context command or file-drop target. Home, Workspace, Last File, Presets and the visibility control retain their existing routing. Library management stays under Settings → Files & Data. The [Open settings shortcut](../../../contracts/preferences.cjs) remains configurable, with Ctrl+, as the Windows default. The toggle retains its Presets context menu while closed. |
| B2A · Independent filter | The native `Filter files...` field has accessible name “Filter workspace files and folders by name”. The shared tree searches names, including attachment-qualified paths and descendants of closed branches. Ancestors are revealed temporarily. Root is inserted after match evaluation. Enter opens the logical root. Shift+F10 opens the permitted folder commands. A completed filter with zero matching entries says “No matching files or folders.” An unavailable listing reports the failure. No document text, task or editor shortcut participates. |
| B3A · Panel identities and creation | Both ordinary headers use the shared semantic identity, plus, vertical command and one rule. Files plus offers New note and New folder at the active document’s physical parent. Folder context commands use their exact target. Attached creation shows, for example, `Resources/Research/Estuary via Fieldwork`. Tasks keeps its source-aware Add task workflow, compact collection, partitions, steps, importance and completion guards. |
| B3.1A · Root rules | The two Files surfaces allow root folders, disable new root notes and reject direct external root copies. Existing root notes remain usable. A permitted internal move can still reach Root. The creation form reports a lost destination and never substitutes another parent. A successful creation refreshes the tree and keeps the selected document. |
| B4A · Temporary vertical expansion | One value selects ordinary, Files or Tasks for the current sidebar. The sibling is hidden completely. The initiating command stays mounted and changes to “Restore both panels from Files” or “Restore both panels from Tasks”. Changes are immediate under System and Reduced. A trusted changed query, including clearing, restores both panels from Tasks while retaining focus and the active file. Files stays expanded while filtering. |
| B5A · Constrained layout | Preserve responsive and preferred widths, the 170 px minimum and 140/160 px drag thresholds. Each command pair wraps together only when it collides with its own identity. The two list minima constrain the ordinary 70/30 shares before the stack must scroll. The heading and toggle stay visible. |

## Production owners

All paths below are relative to `Itacan/`. The [manual adjustment guide](../../ui.md#adjust-the-document-desk-sidebar) maps each visual choice to its controlling selector, shared role or constructor. [EX-RAIL and motion](../../ui-conventions.md#document-desk-sidebar) record the scope.

| Changed source | Responsibility |
| --- | --- |
| [renderer/workspace/desk.js](../../../renderer/workspace/desk.js) · [desk.css](../../../renderer/workspace/desk.css) | Mount the identity, existing routes, filter and panel region for one logical owner. Refresh or withdraw stale data on attachment and Oath changes. Own the local alignment, body insets, collision, shares and scrolling. Width, divider, pane and split owners retain their contracts. |
| [renderer/workspace/tree.js](../../../renderer/workspace/tree.js) · [workspace.css](../../../renderer/workspace/workspace.css) | One tree owns filtering, disclosure, markers, keyboard traversal, drag targets and the ordinary Root row. The desk uses its static title and Files header. The dashboard retains its folder/title button. Scope button styles to the tree controls. Keep the menu destination, inline form, validation, cancellation and focus return beside their tree. |
| [renderer/workspace/rail-panels.js](../../../renderer/workspace/rail-panels.js) | Manage the single transient expansion value, command labels, hidden state and restoration anchors. Close Files creation and redirect affected focus before hiding its owner. No editor, layout persistence or dashboard expansion host participates. |
| [renderer/tasks/tasks.js](../../../renderer/tasks/tasks.js) · [renderer/ui/icon-names.mjs](../../../renderer/ui/icon-names.mjs) | Use [panelHeader and panelCreate](../../../renderer/ui/panel-header.js) for the existing task panel. Map `expandVertically` and `restoreVertically` to official Lucide `arrows-from-axis-dashed-horizontal` and `arrows-to-axis-dashed-horizontal`. Dashboard `maximize-2` and `minimize-2` remain unchanged. |
| [renderer/workspace/workspace.js](../../../renderer/workspace/workspace.js) · [contracts/workspace.cjs](../../../contracts/workspace.cjs) | Both surfaces use `canAddToFolder` for Files creation and external drop eligibility. The dashboard passes the same logical owner to the operation. Internal moves, capture and document recovery have separate existing routes. |
| [main/preload.cjs](../../../main/preload.cjs) · [main/app.cjs](../../../main/app.cjs) · [main/files.cjs](../../../main/files.cjs) | Pass the logical workspace and, for sidebar plus, the originating document. In queued work check the current workspace relationship, Oath scope, root rule and path. Verify the Project still exists even if its attached folder survives. Verify the originating file and parent. Recheck the Library session before creation and each copy. A refusal during a batch rolls back earlier copies. |

The renderer checks the current file, folder and logical doorway when presenting and submitting a destination. Successful creation clears the filter and reveals the parent. Merely focusing the filter, dispatching an untrusted input or refreshing data leaves Tasks expanded. Main repeats the applicable checks against current work state. A blocked or stale doorway cannot fall back to the physical Resource owner. The DD-0A shared buffer, recovery-copy path and restricted-exit protection remain in place. DD-0B still owns managed moves, identity verification, the recovery journal and draft relocation.

### Continuity

The mounted bodies keep their active file, tree disclosure, query, compact task disclosure and ordinary state. The HTML `hidden` state excludes the sibling from layout, hit testing, focus and accessibility traversal. The vertical command is a shared quiet button appended after plus. A change targets the sidebar alone. The header, filter and editor remain mounted.

Before a height change each list records its first visible row and relative offset. Tree keys combine path and attachment doorway. Tasks use task ID or partition identity. A clamped scroll position keeps the original anchor. A deliberately changed position replaces it on restoration. If a row disappears the same ordinal, bounded by the surviving list, supplies a fallback. Scope and attachment changes invalidate stale anchors and tree content. Current permission checks also apply to hidden panels.

The state survives same-owner file changes, ordinary authorized refresh, sidebar resize and hide/show. A different workspace or a fresh desk starts ordinary, including Last File after Home, Preset restoration, Library replacement and restart. `layout.expanded` continues to hold tree disclosure only. Neither list anchors nor vertical expansion enter saved layouts.

## Geometry

All dimensions are CSS pixels from the compiled Windows renderer. The [trace](observations.json) records rectangles as `[x, y, width, height]`. The original and revised Project at 1360 × 900 share a 532 × 855 sidebar, the same document, Standard text and Comfortable density.

| Measured frame | Approved DD-0B | DD-1 candidate |
| --- | ---: | ---: |
| Files | 503.30 | 469.48 |
| Tasks | 215.70 | 201.22 |
| Gap | 12 | 12 |
| Filter | Inside Files | 38.30 high above both panels |

The filter and section intervals now consume space before the two frames divide the remaining height. Both revisions retain 70/30. The heading has a 44 px minimum and two-line name. The ordinary navigation is 36 px high. The sidebar has a 12 px outer inset, 10 px section gaps and a 6 px route gap. The panel gap changes to 9 px in Compact. The heading aligns to the start in the existing 340 px rail container query. The header fit decision is independent of that query.

### Header fit

At 1360 × 1000 the matrix covers Classic Light and Classic Dark, Standard, Large and Extra large text and both densities. Comfortable uses System motion and Compact uses Reduced in this focused matrix. Each of the 12 cases covers widths 532, 266, 309 and 170, the adjacent integer widths on either side of both collisions and both locally expanded states at 170. The separate appearance laboratory covers its full 120 combinations.

| Text | Files required | Files wrap → single | Tasks required | Tasks wrap → single |
| --- | ---: | ---: | ---: | ---: |
| Standard | 135.25 | 189 → 190 | 142.61 | 196 → 197 |
| Large | 140.22 | 194 → 195 | 148.56 | 202 → 203 |
| Extra large | 145.19 | 199 → 200 | 154.50 | 208 → 209 |

Required width includes identity, gap, paired controls and shared edge offset. The available header row was 54 px narrower than the rail without the outer scrollbar. The table gives observed **rail widths** at each transition. CSS wraps the two nonshrinking groups using their actual sizes. There is no breakpoint derived from these measurements. Both themes and densities gave the same transition for each text size.

At 170 px both headers wrap. The identity icon stays 18 px, the two commands remain 36 × 36 in the same order, and the 1 px rule follows the entire header. The shared 14 px inset, 6 px top clearance and 4 px row gap remain in effect. The wrapped row measured 62.50 px in Standard and 68.48 px in Extra large. No sampled outer rail, navigation, stack or panel region overflowed horizontally. Drag positions of 141, 140, 159 and 160 gave displayed widths of 170, 0, 0 and 170.

### Short height

The two flex bases divide the space after the panel gap. When one frame reaches its content minimum, the other uses the remainder. Only when both minima no longer fit does the stack below the heading scroll. Navigation and filter travel with that stack. The visible list or lists keep their own scrollbars. An expanded list receives the combined minimum browsing allowance, four command heights.

| 170 px sidebar, Extra large, Compact, Classic Dark | Files body | Tasks body | Outer scroll range |
| --- | ---: | ---: | ---: |
| 900 × 740, ordinary | 158.72 | 72 | 0 |
| 900 × 510, ordinary | 72 | 72 | 186 |
| 900 × 510, Files expanded | 144 | Hidden | 79 |
| 900 × 510, Tasks expanded | Hidden | 144 | 83 |

An earlier grid trial imposed 70/30 even on the minimum content size. At 510 px that gave 416 px of outer scrolling. Expanding Files could shrink its body from about 302 px to 72 px. The final sizing keeps the ratio wherever both lists fit and shares the available space above their minima under pressure. The new checks require either expanded body to gain room at the shortest tested height.

Keyboard traversal reached the filter, both command pairs, the deep match, the lower header, expansion and restoration, and inline creation with Escape. Scrolling brings the focused restore command back into view. An exceptionally deep name can require horizontal travel within the tree and more vertical room than a 72 px list. The labeled row, accessible description and full title remain available. At 900 × 740, keyboard End revealed the entire wrapped label in expanded Files at the same width. This is a trade-off for review alongside the second scroll region.

## Verification and replay

**All recorded final commands passed.** The [command record](verification.json) includes the 17 test invocations, exit codes, elapsed times, group counts, Windows trials and source identity. The build, launcher, byte checks and gallery checks are separate. Do not sum checks from different harnesses as one test count.

| Check | Result |
| --- | --- |
| Production and design | `npm.cmd run build` passed. All 149 domain and foundation tests passed, including [five new destination cases](../../../test/desk-folder.test.mjs). All 120 appearance combinations passed. |
| Sidebar | [Compiled fixture](../../../test/desk-sidebar.desktop.mjs) exercised Project and Resource, indirect and direct Plan relevance, static heading, Settings, menu and keyboard routes, full workspace return selection, matching, clearing, trusted input, unavailable branches, attached context and same-owner navigation. |
| File operations | Created a note beside the active document, a second note in another exact folder and a folder at Root. Duplicate rejection kept the original bytes. Escape restored focus. Saved an existing root note with Ctrl+S. A synthetic external file copied into a subfolder, root copy was refused and an internal drag moved a note to Root. Attached creation wrote through Fieldwork to Estuary. Detaching before submit refused the stale creation. |
| Sessions and scope | Tested denied destinations, active Oath, fulfillment with continuation, handoff while Tasks was hidden and Files creation open, denial of the previous path, release, Library switch, rejection of the old session and a new ordinary sidebar. Domain cases also cover a missing Project, mismatched document, queued detach and rollback on a mid-batch session refusal. |
| Continuity | Task disclosure and current file survived refresh and restoration. Bottom positions at 808 and 1910 clamped to 594 and 1428, then returned within 1 px. Deliberate positions at 199 and 119 survived. Removing Reading 3 while Files was hidden restored Reading 4 at the same −7 px offset. Hidden controls were absent from the rail accessibility snapshot and traversal. |
| Editor and layouts | Both 401.5 px panes kept their selected files and mounted nodes. A Manual edit stayed in the editor and protected draft while disk retained its earlier text. Ctrl+S then wrote the intended bytes. Hidden and visible Presets kept 305 px, visibility, splits and tree disclosure. Restores, Home → Last File and restart reopened ordinary panels. |
| Persistence | 11 saving tests, 50 failure/recovery checkpoints, 25 authorization/navigation checkpoints, six compiled relocation tests and 13 move-scope checkpoints passed. All 11 natural Windows rename-back trials succeeded and reopened, including delayed cases. Four recorded identity strings changed during movement. |
| Other consumers | Ordinary desktop, navigation (including the Settings shortcut override), attachment, Preset saving, Commitments, Plan/Oath, Calendar and read-only recovery with 1,000-note search passed. Home Calendar, Plan, Tasks, Workspaces and Progress and full Project Files, Tasks and Progress matched their DD-0B header, rule and action rectangles exactly in the matched fixture. |
| Windows launcher | [Open Itacan.cmd](launcher.json) checked a fresh profile, offline Home, Calendar creation and persistence, month navigation, panel switches, license and 17 matching build files. No external requests. |

### Build and capture integrity

The final Node 24.22.1 and Electron 45.4.1 run used Windows x64. All 28 main files, nine contracts, entry HTML and 82 in-memory esbuild outputs matched the launch build byte for byte. The nine launcher-served digests agreed with the on-disk files. The [identity record](verification.json) includes the final Git trees, `public/app.js`, `public/app.css` and the lazy `public/chunks/desk-MAAXZJKV.js` digest. The launcher exercises Home. The focused run opens the compiled desk and records the app and CSS hashes.

The matched original came from the approved build before changing production. Its app digest matches [DD-0B](../dd-0b/verification.json). The remaining captures came from the revised build in generated Libraries. No raw image was edited. [The independent verifier](verify.cjs) checked every embedded PNG against its original capture, dimensions and SHA-256. A copy containing only `Gallery.html` opened offline in a fresh Electron profile. All 26 images decoded across 16 pairs. Custom selection, swap, single view, native size and Escape worked. No page errors or additional resource requests occurred. The [historical verifier](../investigation/verify.cjs) separately confirmed all 68 preserved files and 103 embedded PNGs.

### Replay from Itacan

Use a normal long temporary path and disposable data. The sidebar fixture accepts `--evidence <fresh-directory>` to retain raw screenshots and its trace. The recorded directory names are relative to the temporary run directory. The `--before` option is for the earlier production build only. The offline checks work with the committed files alone.

```powershell
$env:TEMP = Join-Path $env:LOCALAPPDATA 'Temp'
$env:TMP = $env:TEMP
npm.cmd run build
npm.cmd test
npm.cmd run test:design-lab
node test/desk-sidebar.desktop.mjs
node test/desk-sidebar.desktop.mjs --oath
node test/document-saving.desktop.mjs
node test/document-failures.desktop.mjs
node test/document-authorization.desktop.mjs
node test/document-relocation.desktop.mjs
node test/move-scope.desktop.mjs
node test/rename-back.mjs --long
node test/desktop.mjs
node test/navigation-desktop.mjs
node test/preset-save.desktop.mjs
node test/commitments.desktop.mjs
node test/plan-oath.desktop.mjs
node test/calendar.desktop.mjs
node test/recovery.desktop.mjs
$run = New-Item -ItemType Directory -Path (Join-Path $env:TEMP ([guid]::NewGuid().ToString()))
& .\docs\calendar-refinement\cal-4\launcher.ps1 -OutDirectory $run.FullName
node docs/document-desk-refinement/dd-1/verify.cjs
node docs/document-desk-refinement/investigation/verify.cjs
```

## Qualifications and stop

- The [navigation test](../../../test/navigation-desktop.mjs) now expects a Fieldwork heading at two existing checkpoints. Earlier attachment-label and interactive-close waits remain. In a separate sidebar run a same-file Preset restore initially matched the departing desk and lost the divider before measurement. The fixture now waits for that desk to detach and its replacement to mount. These changes do not settle the earlier navigation timeouts.
- The sidebar checks use Playwright input and an internal drag. The external copy uses a generated File and DataTransfer. The Oath fixture controls time and the Library picker response. These checks cover one Windows machine and the tested font, languages and window sizes. Manual OS drag initiation, physical keyboard variants, touch, spoken assistive technology and other platforms remain unverified. The focused sidebar matrix pairs motion with density.
- The separate [Windows replacement refusal](../dd-0a/authorization/README.md) during polling still has an unknown lock holder. The [synthetic redo observation](../dd-0b/renderer/README.md) remains open. Ctrl+Shift+lowercase-z undid another group in that harness. Ctrl+Y and Ctrl+Shift+uppercase-Z restored the intended edit.
- The [saving](../dd-0a/README.md), [managed-move](../dd-0b/README.md#limits-and-stop), [historical investigation](../investigation/Strategy.md), [Calendar](../../calendar-refinement/closure/README.md), [Tasks](../../tasks-refinement/closure/README.md) and [Phase 7](../../phase-7/closure.md) qualifications still apply. These include the one-writer and completed-write assumptions, insufficient recovery evidence, concurrent external changes, loss of in-memory edits on forced exit, navigation position and close, discard before a cancelled picker, scoped search, Project reordering, compact Plan completion, Progress restart timing, dependency review and artwork clearance. This run establishes neither power-loss durability nor release readiness.
- Work stayed in the ordinary checkout. No data migration, cleanup of previously blocked Windows profiles or runtime, document pane refinement, publication or change to the unrelated `light-location.png` belongs to this batch.

**Stop at DD-1 for Product review.** No consequential change to the six approved directions is proposed. Product review remains open on the heading and Root treatment, wrapped action alignment, short-height minima and scrolling. There is no DD-2A or Phase 8 work. Published main remains at `62d2c63627e53040ea492696ad6f7e91fd237659`. Consolidation and publication need separate authorization.
