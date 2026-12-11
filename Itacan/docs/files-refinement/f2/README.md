# F2 · Dashboard Files explorer

Product approved F2's visual presentation, architecture and reported functional verification at review candidate `d1dcd07f8f4cf88f1c35b444740bc431e42f9d81`. Product chose the tested **one-third compact tree** for both Project and Resource. Expanded Files keeps its 25% tree and 32% preview. The full timestamps take considerable filename space at constrained widths. A later presentation review may revisit them under 22B. The comparison below records the original 25% baseline and the trial that became the reference. [Decisions](../decisions.md) · [Architecture](../../design-system.md#dashboard-files-explorer) · [Manual adjustment guide](../../ui.md#adjust-dashboard-files)

The F2 implementation is `16fe16aeba6df49bdc6eade5ab7a07f8e2504971`. Its renderer evidence was captured from the ordinary checkout with the owner's local icon, typography and spacing adjustments present. Those existing edits remain separate from the F2 commits.

## Compact tree decision

Each pair uses the same mounted panel at 1440 × 1440, with the same four-level branch, five physical files, sort direction, selected file, text size and density. A local CSS override sets one-third for the second capture. Removing it restores the original pane rectangles. The extra viewport height exposes the entire panel above the application bar.

| Measured at Standard text | 25% production | One-third trial |
| --- | ---: | ---: |
| Tree / contents in the 873.33 px explorer | 218.33 / 655.00 px | 291.09 / 582.23 px |
| Available root label / fourth-level label | 144.33 / 108.33 px | 217.09 / 169.09 px |
| Name column / available text after its glyph and gap | 375.00 / 350.00 px | 302.23 / 277.23 px |
| Modified / Created | 120 / 120 px | 120 / 120 px |
| Available space for the longer attachment qualifier | 99 px of 111 px required | 172 px available |

Both trees show the complete fourth-level “Observations” label. At one-third, both “Papers” doorways show their complete qualifiers at rest. The long root folder needs 299 px and the long Markdown row needs 495.5 px before its suffix. Both allocations truncate those names. Keyboard focus reveals them. I recommend retaining 25% for general browsing because the filename receives an additional 72.77 px on every row. One-third benefits Projects where distinguishing similar attached folders at a glance matters more. [Full geometry, including attachment budgets](visual.json)

| Compact Files | 25% | One-third |
| --- | --- | --- |
| Project · Classic Light | [Production](light-project-25.png) | [Trial](light-project-third.png) |
| Project · Classic Dark | [Production](dark-project-25.png) | [Trial](dark-project-third.png) |
| Research · Classic Light | [Production](light-resource-25.png) | [Trial](light-resource-third.png) |
| Research · Classic Dark | [Production](dark-resource-25.png) | [Trial](dark-resource-third.png) |

## Renderer gallery

| Production state | Classic Light | Classic Dark |
| --- | --- | --- |
| Compact Project at its root | [Light](light-project-root.png) | [Dark](dark-project-root.png) |
| Expanded Project, preview visible | [Light](light-project-expanded.png) | [Dark](dark-project-expanded.png) |
| Expanded Research, preview visible | [Light](light-resource-expanded.png) | [Dark](dark-resource-expanded.png) |
| Expanded Project and Research, preview hidden | [Project](light-project-preview-closed.png) · [Research](light-resource-preview-closed.png) | [Project](dark-project-preview-closed.png) · [Research](dark-resource-preview-closed.png) |
| Project browsing its Research / Methods / Papers attachment | [Light](light-project-attached.png) | [Dark](dark-project-attached.png) |
| Keyboard focus on the long list name and preview heading | [File row](light-project-focused-file.png) · [Heading](light-project-focused-heading.png) | [File row](dark-project-focused-file.png) · [Heading](dark-project-focused-heading.png) |
| Multiple selection with allocated preview | [Light](light-project-multiple.png) | [Dark](dark-project-multiple.png) |
| Preview below at 620 px, Standard text | [Light](light-below.png) | [Dark](dark-below.png) |
| Stacked at 460 px, Compact density, Extra large text | [Complete panel](light-stacked.png) · [720 px high viewport](light-short-viewport.png) | [Complete panel](dark-stacked.png) · [720 px high viewport](dark-short-viewport.png) |

The prototype comparison pairs original Obsidian pixels with F2 at the same 1440 × 940 viewport and zoom. Both renderers show the same directory, selected physical filename and Markdown source. The five entries are two Markdown notes, a JPEG, a CSV and a PDF. The separate unsupported binary is exercised in Reading room. Each renderer retains its own typography, timestamps and preview treatment. [Light comparison](prototype-comparison-light.png) · [Dark comparison](prototype-comparison-dark.png) · [F2 full Light viewport](light-prototype-viewport.png) · [F2 full Dark viewport](dark-prototype-viewport.png) · [Original host and captures](../prototype/README.md)

## Geometry and adjustment trials

| Condition | Measured result |
| --- | --- |
| Inset and heading band | The explorer begins and ends 15 px from the outer frame (1 px border plus 14 px inset). Its ends align with the main header rule. The internal dividers stop 15 px above the bottom. The three ordinary headings measure 36 px, followed by 4 px clearance, a 1 px rule and 4 px below. The visible rule segments and body starts align across all three panes. |
| Expanded, preview on / off | In the 1331 px explorer, tree / contents / preview measure 332.75 / 572.34 / 425.91 px. Hiding preview gives contents 998.25 px and preserves the tree width. Both dashboards retain the 376 / 460 px reference tracks. Empty, supported, unsupported and multiple selections use the same allocated preview. |
| Rows and headings | Standard rows measure 37.30 px with a 17 px object glyph, 400-weight name, 12 px metadata, a 1 px faint rule and 6 px radius. Column starts and widths coincide with the sort headings. The selected background uses the 15% accent mix and has no shadow. Keyboard focus grows the example row to 77.89 px while keeping all three column positions. The 631 px physical filename can be disclosed from its 409 px preview heading without moving the band. |
| Responsive tiers | The actual Standard tree and contents floors are 168 and 364 px. Adding the 182 px preview floor gives a 714 px three-region minimum. At a 620 px viewport the 543 px explorer places a 168 px tree beside 375 px of contents, with preview below. At 460 px with Extra large text all three panes measure 383 px wide. Body heights are 159.44 / 322.91 / 241.17 px in the full-panel capture. The 450.4 px contents floor produces 66 px of local table travel. The dashboard has zero horizontal overflow in the measured captures. |
| Reversible overrides | Changing the inside horizontal / bottom insets to 26 / 25 px, expanded shares to 28 / 27%, divider and heading rule to 3 px and heading clearances to 9 / 11 px reached both consumers. The main header rule kept its original rectangle. Each date grew to 140 px, the test row to 50.30 px, and the crumb padding, rule colours, state paints and reader padding changed locally. Restoring the inputs returned the original pane rectangles. Raising the pane minima at a 740 px viewport moved preview-below to stacked and back on restoration. |

[Geometry and runtime bundle hashes](visual.json) · [Trial values, computed styles and restored dimensions](adjustments.json) · [Authoritative edit points](../../ui.md#adjust-dashboard-files)

## Functional verification

| Area | Production observation |
| --- | --- |
| Physical identities | Markdown, images, PDF, tabular data and other files used F1's `notebook-text`, `file-image`, `file-type`, `file-spreadsheet` and `file` mappings. A folder kept its `folder` drawing and date dashes. “Station” and “Station.md” remained distinguishable siblings. The full physical path and precise date/time are available from the row's accessible description and pointer titles. Full filenames appeared in inline rename and the preview heading. |
| Sorting and operations | All six Name / Modified / Created orders matched physical filesystem values. Same-day files showed 08:09 and 14:51. Reordering two roots survived all six list sorts. Real operations created and renamed a Markdown file, copied and cut/pasted it across folders, verified its bytes and verified removal from the previous directory. Root note creation remained disabled. Ctrl selection, Shift range selection and bulk commands worked. |
| Preview and permissions | Empty, text, decoded image, unsupported and multiple states retained pane size. PDF could still open in the desk. A delayed Markdown read completed after selection changed to two items and left the count intact. Library preference changes took immediate effect and a Project override survived navigation. Active and fulfilled-but-continuing Oaths permitted both attached notes, denied a private Resource note and retained duplicate Plan eligibility checks. |
| Navigation and isolation | Explicit deep navigation scrolled the route 433 px to expose its current command. The root remained keyboard reachable and returned to the logical Project from both same-name attachments. Opening the note in the desk retained its Project and physical path. Its F1 tree kept its 32 px row and 17 px glyph. The destination picker retained its 1 px frame and 8 px command padding. Inbox and search kept their 2 px selection stripes. |
| Scrolling, focus and motion | Tree / list / preview scrolled independently to 100 / 130 / 160 px. Collapse restored focus to Expand Files. Reversing an expansion at 85 ms retained the live tree, list, selected file and their scroll positions. Hiding and reopening the preview starts a fresh read at its top, as in the earlier implementation. Tab and Shift+Tab revealed every sort control inside the narrow table, with a working sort in both directions. |

The production build and four focused Electron reviews passed with zero uncaught renderer errors in those fixtures. The existing Phase 7.1 Files and preview checks also passed for document activation, inline operations, clipboard isolation, loading errors, oversized and missing files, and obsolete responses. The deterministic Preset persistence and retry test passed. The four F2 receipts carry the SHA-256 values of the same JavaScript, CSS and HTML actually served. Those captures include the owner's working-tree presentation settings. [Interaction receipt](interactions.json) · [Preference and Oath receipt](scope.json) · [Existing Files and preview checks](../../phase-7/implementation-7-1/review.mjs) · [Preset test](../../../test/preset-save.desktop.mjs)

Keyboard and Chromium accessibility properties were exercised. Narrator spoken output, hardware assistive technology and locale-specific rendering outside the fixture's English locale remain unverified. Historical navigation position, scoped-search, navigation-close, intermittent Project reordering and compact Plan completion records remain open. The private library fixture uses ordinary canonical Research. Legacy collision migration retains its earlier verification. F3 owns Plan indicators and document-desk return selection. [Phase 7 qualifications](../../phase-7/closure.md) · [Research migration and identity](../../phase-7/implementation-7-1/refinements/README.md)

To reproduce from the ordinary `Itacan` directory, run `npm run build`, then `node docs/files-refinement/f2/review.mjs` separately with `visual`, `adjustments`, `interactions` and `scope`. Each opens the offline production application with a disposable library and profile. Run `python docs/files-refinement/f2/compare.py` for the two native-pixel comparisons. [Fixture](fixture.mjs) · [Review runner](review.mjs) · [Measurements](measure.mjs) · [Interaction checks](interactions.mjs) · [Comparison crops](compare.py)
