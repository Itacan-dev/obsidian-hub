# DD-2B · Document presentation

**12 December 2026 · Awaiting Product review** · [Open the offline gallery](Gallery.html) · [Adjust the presentation](../../ui.md#adjust-document-continuity) · [Verification](verification.json)

I recommend connecting each selected tab to the document paper, marking only the current pane with a thin accent along its selected tab, and keeping a single ellipsis beside the physical name. The comparison that matters most is [pair 1 in the gallery](Gallery.html). The same three tabs lead into a single readable heading. Pairs 3–8 show how the distinction between selection and command ownership works across splits. Pairs 26–30 let Product compare five reversible alternatives.

**Review boundary.** [The 14 decisions](../decisions.md) and [seven batches](../strategy.md) remain in force. [DD-2A approval](../dd-2a/approval.md) covers the functional guarantees. This candidate implements C1A–C4A presentation. The geometry, selection cue, filename qualifiers, save markers, location menu, Copy path representation, Read equivalence rule and grouped media controls await Product acceptance. No scope departure was needed. Read remains the initial default. Mode and saving commands remain visible. There is no DD-3 study in this gallery.

## What changed

| Decision | Approved DD-2A baseline | Recommended DD-2B |
| --- | --- | --- |
| C1A · Integrated tabs | Individual command faces and repeated file extensions. Each selected tab was reachable. | A continuous neutral strip with one paper selection per pane, one current-pane rule and independent keyboard focus. Close and status have reserved positions. |
| C2A · Continuous surfaces | Rounded panels with their own borders met the split tracks. | Flat paper through the header and body, a single line at each resize track and a quiet rule beneath the tools. |
| C3A · Location and actions | The path yielded to the current name. A generated title could repeat the real heading. | A shared physical location, a contextual menu and a bounded Read correction. Reveal selects the file in its containing folder under the original logical workspace. |
| C4A · Media | Direct text and symbol commands, with independent viewer snapshots. | Direct page and zoom groups in the shared header, with a stable PDF viewport. Images omit page controls. |

The retained [prototype investigation](../investigation/evidence/prototype/prototype.md) informed the comparison. P07 shows a selected tab open to the page, P13 shows a repeated note at a nested intersection, and P22 shows adjacent media. The host supplies its own tabs and viewer controls. The standalone design uses the existing paper and panel roles, a more explicit current-pane cue, wider resize targets and direct image zoom. P15 and the approved standalone captures also informed the reading and sidebar comparisons. No live Obsidian session or user content was needed.

## C1A · Reading the tab strip

The [scoped convention](../../ui-conventions.md#phase-72--document-desk) removes only Desk document tabs from the generic pressed-choice tint. The strip uses `--panel`. Each pressed wrapper covers the lower hairline with `--paper`. Top corners use the existing 6 px control radius. The adjoining lower corners are square. Inactive names use `--muted`, with a half-height `--line` separator away from the selection. Hover brightens the neutral surface and uses `--ink`. A 2 px inset `--accent-indicator` follows the current pane's selection. The focus ring stays on the actual activation or Close button. In the nested example three documents are selected and only one takes commands.

**Geometry in CSS pixels.** [Presentation measurements](presentation.json) use x, y, width and height. The six baseline layouts were captured from the approved renderer using the same fixture as the new build. At 1440 × 930 in Classic Light, Standard, Comfortable, the ordinary pane measured 856 × 885.

| Measured item | DD-2A | DD-2B |
| --- | --- | --- |
| Strip height, no scrollbar | 40 | 40 with a 36 px face and 4 px top inset |
| Three tab widths in order | 187.14, 142.20, 252 | 180.66, 135.72, 234 |
| Close box | 24 × 24 | 24 × 24, including when concealed |
| Document radius | 13 | 0 |
| Ordinary toolbar | 854 × 38 | 856 × 45 including the 36 px menu target and bottom rule |
| Side-by-side pane widths | 575.63 and 531.36 | 575.63 and 531.36 |
| Identical Observations labels | 142.20 each | 183.72 and 215.28 with distinct ancestors |

- Use natural width between **10 and 18 em** of the control font, with each bound capped at 90% of available strip content. At Standard that is normally 130–234 px. The preferred width follows the actual name, optional qualifier and command allowances. Long names ellipsize on one line. The strip has 4 px side insets, no gap and a 32 px leading inset with the rail closed. Faces start with 12 px and end with 4 px after Close. Type is the semibold 13 px control role and the regular 12 px metadata role at Standard. Compact changes height independently.
- **Name identity.** Hide a terminal `.md` case-insensitively. Keep PDF and image extensions. Compare display names without case across the open desk, counting repeated views of one path once. Distinguish types first when needed. For same-type peers skip shared trailing folders and use the first differing ancestor if it distinguishes every peer. Otherwise use the parent path. In the example both parents are Field notes, so the labels show Estuary and Forest survey. The qualifier can occupy up to half the activation region. Deep or similarly prefixed names may still truncate. An exact filename remains in each accessible name, a physical path in its description, and a native title on the tab. Keyboard focus on either part shows the full path over the body. The overlay can cover some prose temporarily. It leaves the controls and strip in place.
- **Interaction.** A compact 14 px Lucide Close sits in a separate 24 px button. Selection, hover and focus within the wrapper reveal it. Label, wrapper and Close rectangles matched before and after hover and focus. Keyboard and pointer closure of inactive tabs left the selected note open. The 10 px status slot shows a dot for dirty or pending work, a warning diamond for draft trouble or recovery, and an exclamation mark for a failed save. Clean tabs leave it empty. Both surfaces use the existing buffer feedback through `saveFeedback`. Full text remains in the toolbar and unsaved or failed tab descriptions. No second persistence policy is involved.
- **Overflow.** On the twelve-tab Preset and Last File return, the strip was 50 px high including the native 10 px scrollbar. The selected wrapper occupied x 806.59–1040.59 and Close x 1012.59–1036.59 within visible bounds 484.59–1044.59. [Tab measurements](tabs.json) use left, right, top, bottom. Selection, restoration, relevant geometry or qualifier changes reveal the entire wrapper locally. Ordinary edits and unrelated updates preserve deliberate browsing. Reveal is guarded during native drag. Cycling, reopening from Files, toggling and resizing the rail, moving, splitting and closing kept the intended document and editor state. There is no additional tab list.

## C2A · Pane boundaries and reading space

The one visible `--line` stroke sits centrally in the existing **5 px** rail or split track. It changes colour on hover or keyboard focus. Only the track receives input. The first nested vertical boundary measured 5 × 885 at x 888.625. The lower horizontal track measured 531.36 × 5 at y 440. The strokes measured 1 × 885 and 531.36 × 1. Seven neighboring integer coordinate samples at 1× yielded five effective hits in each orientation. Fractional CSS edges can change which device column wins. Pointer movement took x from 888.625 to 932 and y from 440 to 478. Arrow keys returned them to 916 and 461.98. The same stroke treatment at the rail leaves its collapse and reopen logic intact.

The existing binary tree, 170 px pane minimum width, 180 px stacked pane minimum, saved shares and rail allocation remain. A scroll probe on two Read views returned 207 and 0 independently. Narrow, Standard and Wide reading measures were 600, 700 and 900 px in a sufficiently wide pane. The existing editor and viewer scrollers retain ownership. The focused tab disclosure moved below the tools during calibration to avoid covering actions. Resizing or moving a retained view still uses the DD-2A mounting and scroll-preservation path.

## C3A · Physical location, document actions and Read

**Location.** The header gives muted metadata to the physical parent and stronger ink to the leaf. The parent shrinks first. A 564.41 px pane with the long name gave the parent zero width and the leaf 212.97 px. A short leaf in a 236 px pane still left 122.52 px for its parent. Keyboard focus wraps the display path, increasing the long example's header from 45 to 76.19 px. The exact path including the extension is the accessible description. Toolbar content starts 12 px from the side in ordinary geometry. A 4 px gap keeps the 36 × 36 ellipsis by the identity. Read, Live Preview, Edit, saving status, Save and applicable recovery commands remain direct.

**Menu.** The quiet Lucide ellipsis is named “Document actions for” followed by the physical filename. The standard `menuTrigger` and `menu` supply keyboard entry, initial item focus, Escape, return focus and viewport placement. All 13 recorded openings stayed in bounds. In the 850 × 620 split case the 170.45 × 94.59 menu opened at (675.55, 370). It has exactly two entries.

1. **Reveal in Workspace** opens the containing folder, reveals the tree context and selects the file. The physical path `Resources/Research/Estuary/Field notes/Observations.md` opened under Forest survey when entered through the Project and under Research when entered through the Resource itself. The command also handled a Project root file, ordinary notes, PDF, JPEG, a renamed note and the filed destination after a managed move.
2. **Copy path** reuses `copyPaths` for a single physical Library-relative path, with forward slashes and the real extension, as in the example above. The existing main operation validates and resolves the path. The disposable fixture intercepted just the final clipboard write and asserted its text. The system clipboard was left alone. Product should confirm this representation.

Close, pane closure and splits remain on the tab context menu. Rename, Move, Delete and folder operations remain in Files. No disabled future entries, new history or interactive path segments were added.

**Authorization and continuity.** The action checks the current pane and file, mounted view, document collection, layout, Library session, permissions and workspace relationship before and after resolving a readable physical document and refreshing work. Explicit Reveal passes the current doorway and exact return file through existing folder navigation. Only that route requires an exact match. An unavailable folder cannot redirect this action to a different owner. The listing must contain a readable file and the resulting workspace must select it. A rejected view is disposed. Ordinary workspace return retains its prior fallback. Oath and restricted Plan routing are unchanged.

The fixture removed a file or detached an attachment while the menu was open. Both operations reported unavailability. Separate checks held a document lookup across Library replacement and an Oath detachment. Both stale actions were rejected. A Manual edit survived reveal and return while disk bytes stayed unchanged. A second test delayed a Manual write reply and edited the shared document again during that delay. Returning preserved the newer draft. No menu action invokes Save.

**Read matching rule.** Render the Markdown first. Only the first top-level rendered block can replace the generated, accessibility-hidden title. It must be an H1–H6 whose trimmed rendered text exactly equals the displayed filename stem, including case and internal spacing. A heading containing an image or KaTeX keeps the generated title. Preserve the actual heading in all cases. A paragraph, quotation or code block first prevents suppression. No raw Markdown search or broad normalization is involved.

[Eleven source checks](presentation.json) suppressed the generated title for exact H1, formatted H2, H4 and Setext matches. A different heading, unheaded note, preceding paragraph, fenced example, empty note, different case and nested quote retained it. The fixture read back unchanged source bytes. Renaming Exact.md to Changed.md displayed Changed above the real Exact heading with the original bytes intact. Live Preview and editing fidelity are unchanged.

## C4A · Viewer composition and continuity

The PDF group places Previous, numeric page, total count and Next together. The adjacent zoom group places Zoom out, Fit and Zoom in around the current percentage. A zoomed view shows its percentage on the Fit command. Image viewers use just the zoom group. Both types use the same document menu. Only the Desk gets this composition. The separate Inbox attachment viewer retains its controls.

In the 575.63 px PDF pane, the two previous text buttons measured about 101 × 28 and 79 × 28. Named Lucide chevrons now occupy 32 × 32 each. The 16 px minus and plus use the same targets, previously about 27 × 28. Fit grew from 32.63 × 28 to 32.63 × 32. The native page entry still spans 5 em. Applying the control type role changed its measured box from 70 × 26.30 to 65 × 24.19 at Standard. These are the ordinary viewer dimensions. Narrow layouts wrap the same commands without a reduced target variant. The available PDF location grew from 148.28 to 222.56 px despite adding the ellipsis. Page stepping, direct entry, the count, zoom in/out and Fit used the existing validation and rendering code.

A development run exposed repeated Fit renders when a vertical scrollbar appeared and disappeared near a page-height threshold. Only the Desk PDF viewport now reserves a stable scrollbar gutter. The small permanent width cost keeps its sizing input stable at that boundary. Existing positions, zoom meaning, page logic, image handling and restoration precedence remain with the [DD-2A viewer](../dd-2a/README.md#ownership-and-precedence).

[Viewer evidence](media.json) measures the loaded DOM and actual offsets alongside stored snapshots. Page 2 at 195% and the JPEG at 305% with offsets (126, 118) returned unchanged. Two views of the JPEG retained 381% at (237, 261) and 156% at (39, 7) after split and resize. A moved PDF and a second view restored from a named Preset at 381% and 125%. Hiding the rail reduced one PDF's horizontal limit to 134, so x 447 clamped to 134 while y 159 held. Delayed image and PDF responses, consecutive switches, retained splits, an older explicit Preset, Last File, restart, closure, Library replacement and Oath contraction exercised readiness and invalidation. The tests delayed real responses in disposable processes.

## Responsive calibration

[Direct-control checks](controls.json) include 37 observations. All measured horizontal overflow pairs were zero. The [presentation fixture](presentation.json) independently exercised both Classic themes, three interface text sizes and both densities. At 1060 × 742 the 564.41 px Markdown pane gave the following results in both themes. Heights include the native scrollbar when necessary.

| Interface text | Comfortable strip / header | Compact strip / header |
| --- | --- | --- |
| Standard | 40 / 45 | 36 / 41 |
| Large | 50 / 77.63 | 46 / 73.63 |
| Extra large | 50 / 80.05 | 46 / 76.05 |

At 36 em of document width the location takes its own row. Below 22 em lateral padding reduces to 4 px and the media groups lose the inter-group rule and excess gap. Groups wrap naturally when they need space. Density reduces vertical padding independently of text. At 664 × 415 with Classic Dark, Extra large and Compact, a short 170 × 146.5 document region below the strip allocated 74.5 px to the tools and 72 px to the body. The body minimum remains the smaller of half the region and two minimum command heights.

Vertical scrolling within those tools is sometimes necessary. Measured local ranges were 106 px for Markdown, 202 px during failure or conflict, 74 px for the short PDF and 2 px for the image. Keyboard traversal scrolled the active targets into view. The fixture refused one save before replacement, checked the error indicator, retried and exercised a real external edit, conflict, Save a copy cancellation and Reload. DD-2A's accepted local scroll trade-off remains. The candidate adds neither a secondary overflow menu nor a higher pane minimum.

## Five reversible comparisons

Each right-hand trial in pairs 26–30 uses a temporary renderer stylesheet. The left image is the unmodified candidate for that comparison. The same selection, documents, viewport and preferences were used on both sides. Every trial changed the screenshot digest. Removing its stylesheet returned the entire capture to the starting SHA-256, twice. [Exact styles and reversion check](../../../test/desk-presentation.desktop.mjs) · [Measured results](presentation.json)

| Pair | Trial | Recommendation and trade-off |
| --- | --- | --- |
| 26 | Equal 15 em widths, 195 px each | Keep intrinsic widths. Equal spacing makes Close positions more predictable but leaves extra space on short titles and cuts 39 px from the long example. |
| 27 | 3 px leading accent and outlined shoulders | Keep the 2 px top rule and open sides. The leading edge is easy to spot, but its extra seams compete with adjacent boundaries and the focus outline. |
| 28 | Stronger control-edge colour | Keep the quieter line. The high-contrast rule clarifies the junction at a glance and draws more attention through the page. Both occupy the same centered pixel. |
| 29 | Ellipsis after Save | Keep it by the name. An end-aligned button has a predictable edge position but visually groups path actions with Save and separates them from their subject. |
| 30 | Individual frames around the media buttons | Keep quiet groups. Framing makes each command explicit and introduces additional edges around otherwise cohesive tools. |

## Production owners and identity

The ordinary checkout was on `implementation/document-desk-refinement` at `ab944dc70bdb9527fd96402a10b4f20130ad94ae`. Its renderer matched DD-2A production `7db35759681a332c0aff469225757d4094056b7c`. The DD-0A, DD-0B and DD-1 approvals, DD-1 approval commit `739f3f6`, 14 decisions and earlier galleries were present. The sole unrelated working change was `docs/phase-7/implementation-7-3/light-location.png`, SHA-256 `8d7899b2e9c813d20c21a5798587f6cd2229aedbf20aa66772a62c606651578d`. It remains outside this work.

[DD-2A approval](../dd-2a/approval.md) was recorded separately at `cd6f2d6`. **Candidate production** is `d7399bb03e740edba88e19d6dc4f25b61eb2eb2e`. Published main remains `62d2c63627e53040ea492696ad6f7e91fd237659`. All eleven changed production owners are under `renderer/`.

| Files | Responsibility |
| --- | --- |
| `workspace/desk.js`, `workspace/tab-labels.js`, `workspace/desk.css` | Mount, qualify and observe tab faces, local disclosure and reveal, current view and doorway checks, paper and dividers. |
| `document/header.js`, `document/document.js`, `document/media.js`, `document/document.css` | Shared location and feedback, Read suppression, direct Markdown and media groups, responsive sizing and PDF gutter. |
| `app.js`, `workspace/workspace.js` | Require the explicit file for Reveal and dispose a failed workspace mount. |
| `ui/icon-names.mjs`, `ui/shared.css` | Five semantic mappings to existing Lucide glyphs and removal of the document-tab selector from shared tint. No new theme or global token. |

The [build record](verification.json) includes the three production tree IDs, version details and SHA-256 values for entry points, document and workspace chunks, main files and the workspace contract. Byte checks matched all 28 main files, nine contracts, renderer HTML and all 82 independent in-memory esbuild outputs. All nine resources hashed by the [ordinary Windows launcher](launcher.json) match the build. No main-process, protocol, data model, dependency, layout schema or migration change was needed.

## Verification and replay

Run from Itacan with the existing Windows toolchain in the ordinary checkout. [verification.json](verification.json) gives the serial commands, exits, measured durations and additional runs. Substitute a fresh temporary directory for `<root>` and its `final` child for `<evidence>`. Use separate empty destinations for drag trials. The standard build command is `npm.cmd run build`. The comparison fixture also supports `--before` on the approved DD-2A build. Preserve the existing standalone development-data policy and use only disposable profiles and Libraries.

| Evidence | Final result |
| --- | --- |
| Build, domain and foundation, design laboratory | Build passed. 149 tests passed with no skips. All 120 appearance combinations passed. |
| [Presentation](presentation.json), [controls](controls.json), [tabs](tabs.json), [media](media.json) | 70, 37, 30 and 15 recorded observations respectively. These include measurements and controlled scenarios. They are separate from the domain test count. |
| [Sidebar and other consumers](verification.json) | All 25 DD-1 trace records matched exactly. At 1360 × 900 the rail measured 532 × 855, with Files and Tasks at 469.48 / 201.22 px. Home Calendar, Plan, Tasks, Workspaces and Progress and full-workspace Files, Tasks and Progress header samples matched. Two additional Oath and Library records passed. |
| Saving, recovery and access | 11 saving tests, 50 failure/recovery checkpoints and 25 authorization/navigation checkpoints passed. Coverage includes Manual and Automatic policy, outstanding writes, protected drafts, close paths, handoff and release. |
| Managed file operations | Six relocation tests, 13 move-scope checks and 11 Windows rename-back trials passed, including reopening. After the managed move, Reveal selected `Projects/Laboratory/Filed/Alpha.md`. |
| Other compiled consumers | Preset save, desktop, navigation, commitments, Plan/Oath, Calendar and recovery workflows passed. Calendar emitted a Node module-type warning. No package configuration was changed. |
| Ordinary launch | `Open Itacan.cmd` opened offline Home in a fresh profile. Calendar navigation, event persistence and the five panel switches passed. No external requests were recorded. |

These are compiled Windows observations with seeded data and automated keyboard and mouse input. Tests also use explicit DOM scroll positioning, filesystem operations, controlled IPC and network response timing, clipboard interception and deliberately refused writes. Automated interaction does not establish human usability. Existing unrelated verification remains in the earlier reports.

### Native dragging

**The original failures remain unexplained.** In the [historical record](../dd-2a/README.md#native-drag-initiation), trials 2 and 6 reached the title but recorded no native start or drop. The original comparable series passed 4/6, DD-1 passed 6/6 and DD-2A passed 6/6. The current unmodified prefix passed **6/6**. That gives no evidence that a specific fix resolved the original problem.

The [fixture](../../../test/desk-drag.desktop.mjs) uses Chromium pointer input and native drag handling. It never dispatches substitute drag events. Two additional observed prefixes each recorded three transfers, including a Files drag. A crowded run passed four gestures. A seven-gesture extension added both reorder directions and the bottom edge. The final nine-gesture version added the left and top edges. It included an inactive first source, selected sources, horizontal browsing, near-edge insertion, a cross-pane move, all four split directions and subsequent command and button closes.

[Native traces](drag.json) retain the original prefix, pointer targets, held movement, focus, inert changes, timings, transfer types and payloads, layout samples, selected tab and Close bounds and persisted arrangements. The geometry index avoids copying the same layout for every event. The fixture compared horizontal target positions through press, start and drop. The final four splits put the command pane on the requested side. Saved order, selection, command index and full selected-tab visibility agreed after the operations. No failed initiation recurred, and neither initiation nor the insertion algorithm was changed.

## Gallery integrity

[Gallery.html](Gallery.html) is self-contained. [Inventory](index.json) records 48 unique unedited PNGs with original dimensions, conditions, revision and build identity, complete SHA-256 values and identical sources. Each image also has an expandable capture record. The 31 pairs reuse these originals. Three historical images come from the retained prototype. Six DD-2A captures use the new matching fixture, and three more are from the DD-2A gallery. The Preset and Last File source bytes match. No prior gallery was copied in full.

A separate run retained the five actual pre-trial frames. Four matched ordinary captures. The media frame from a second mount had a different digest from the first visit, so pair 30 embeds its exact control separately. All five immediate reversion hashes matched. Across the two presentation runs 24 of 25 named PNGs matched. The revealed workspace capture varied between runs. Its asserted file, folder and logical workspace matched. No inference about the cause of the pixel variation is needed for these comparisons.

Run `node docs/document-desk-refinement/dd-2b/verify.cjs` from Itacan. An optional original-capture root adds byte comparisons against every source and duplicate. Both checks passed. The verifier copies only the gallery into an empty directory, disables networking, decodes all images, checks every pair, both selectors, swap, single view, capture metadata, native dimensions and Escape. It observed only the local HTML request and no page errors. The earlier integrity checks also passed for the 68 preserved investigation files and 103 PNGs, DD-1's 26 PNGs and DD-2A's 28 PNGs.

## Open qualifications and Product review

- Review the five paired choices, the 7 px ordinary header increase, focused path presentation, qualifier and marker behavior, Copy path format, precise Read matching rule, grouped media targets and PDF gutter. These are candidate decisions. The principal constrained-layout cost remains local vertical scrolling. Extreme sidebar scrolling and deeply nested label limits remain accepted under [DD-1](../dd-1/README.md#qualifications-and-stop).
- Carry forward the two historical drag-start failures, earlier attachment/navigation and interactive-close timeouts and scoped-search qualifications. The [unidentified Windows replacement lock during polling](../dd-0a/authorization/README.md) remains separate. [Synthetic redo](../dd-0b/renderer/README.md) previously differed between Ctrl+Shift+lowercase-z and Ctrl+Y or Ctrl+Shift+uppercase-Z. Discard before a subsequently cancelled Library picker remains consequential.
- Earlier [Project ordering, compact Plan completion and Progress restart timing](../../phase-7/closure.md) observations and temporal-formatting differences remain. The [Tasks](../../tasks-refinement/closure/README.md), [Calendar](../../calendar-refinement/closure/README.md) and [DD-2A](../dd-2a/README.md#qualifications-and-product-review) limits still apply. The Files activation mode-precedence issue remains deferred.
- Tests cover this Windows renderer, font set, scale, fixtures and inputs. Touch, physical device variation, assistive technology, other languages and other platforms remain outside the demonstrated coverage. Repository-wide dependency review, artwork clearance and previously blocked temporary-profile and runtime cleanup remain outstanding.
- [Saving](../dd-0a/README.md) and [relocation](../dd-0b/README.md#limits-and-stop) retain one-writer and completed-write assumptions. Concurrent external changes, incomplete recovery evidence, forced exit with edits only in memory and physical power loss remain limits. These results establish neither comprehensive durability nor accessibility compliance, platform equivalence or release readiness.

**Stop at DD-2B for Product review.** No DD-3, DD-4 or Phase 8 work has begun. Publication and final consolidation remain separately gated.
