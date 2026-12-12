# Document Desk · approved Product decisions

Approved 12 December 2026. The following is the Product record in full. See the [implementation sequence](strategy.md) for batch boundaries and the [historical investigation](investigation/README.md) for the earlier proposals.

### A — Document persistence and saving

**A1B — Saving and persistence correctness**

- Retain the existing shared document buffer, work transaction, revision checks and recovery architecture.
- Correct the demonstrated in-flight undo defect.
- Correct the Windows rename and recovery-journal defect in a separate batch.
- Reconcile newer document contents after pending writes settle.
- Protect the latest intended document contents during pending saves.
- Cancel outstanding automatic-save timers when switching to Manual.
- Schedule eligible dirty documents when switching to Automatic.
- Allow already-issued writes to settle safely.
- Distinguish known write failures, uncertain write outcomes, external conflicts and metadata-only warnings.
- Preserve legitimate unsaved work and enforce existing Oath restrictions.

**A2C — Contextual saving controls**

- Remove routine Saved labels and permanent Save controls in Automatic mode only after persistence correctness has been established.
- Retain a direct Save action in Manual mode.
- Retain configurable Ctrl+S and contextual Save access.
- Introduce quiet unsaved-document indications and distinguishable persistent failure feedback.
- Preserve explicit recovery, retry, copy and confirmed reload routes.
- Preserve existing dirty-document close protection.
- Do not hide unresolved problems when their document is in a background tab.
- Final indicator geometry and presentation remain subject to renderer review.

### B — Sidebar composition

**B1A — Workspace identity**

- Remove the Library shortcut from the note-view heading region.
- Make the workspace title non-interactive.
- Remove its decorative folder icon.
- Retain meaningful workspace identity information, appropriate secondary text and Plan relevance.
- Prefer centered identity at ordinary widths, with an appropriate constrained arrangement.
- Relocate root navigation, permitted root drops and applicable root context commands into Files.
- Preserve the Workspace button's existing return-to-folder behavior.
- Retain Settings → Files & Data, the four navigation destinations and the sidebar toggle's Preset access.

**B2A — Independent file filter**

- Move the existing file filter outside the Files panel and above the panel region.
- Use Filter files... or the corresponding approved localized wording.
- Retain existing filename and folder filtering semantics.
- Do not introduce full workspace content or Task search in this field.
- Show a clear no-match state.
- Restore ordinary Files and Tasks panels on the first intentional query change while Tasks occupies the entire panel region.
- Mere focus must not change the arrangement.

**B3A — Shared panel identities and creation**

- Use the existing shared panel headers and semantic Files and Tasks icons.
- Use ordinary plus actions followed by local expansion actions.
- Files plus targets the active document's permitted containing folder, with the destination made clear.
- Folder-specific context commands retain their exact folder targets.
- Preserve logical ownership and physical attachment destinations.
- Preserve the existing post-creation behavior without automatically replacing the active document.
- Retain the contextual Tasks creation workflow and approved compact task presentation.

**B3.1A — Consistent root eligibility**

- Apply the established full-workspace creation and external-import restrictions to note view.
- Remove the unintended root-note creation exception.
- Retain root folder creation.
- Preserve readability and editability of existing root documents.
- Retain separately established internal-move permissions.
- Do not reopen the approved Files organizational policy.

**B4A — Local vertical expansion**

- Files or Tasks can occupy the entire panel region beneath the independent filter.
- Temporarily hide the other panel completely.
- Retain the same ordinary panel body, providing greater vertical space rather than a different expanded interface.
- Restore the existing 70/30 allocation and meaningful browsing positions.
- Preserve sidebar width, document panes, tabs and unrelated state.
- Treat expansion as temporary state.
- Retain it through ordinary same-owner updates, resizing and sidebar hide/show.
- Reset it on workspace replacement, remount through Last File, Preset restoration and restart.
- Do not serialize it into layouts or Presets.
- Use immediate layout changes as a scoped motion convention.
- Use the official Lucide canonical glyphs `arrows-from-axis-dashed-horizontal` and `arrows-to-axis-dashed-horizontal`.
- Retain dashboard maximize/minimize semantics elsewhere.

**B5A — Constrained sidebar layout**

- Retain approved minimum sidebar width and command-target dimensions.
- Introduce a collision-based second header action line when necessary.
- Provide an accessible short-height fallback.
- Preserve reachable search, panel contents, creation and restoration commands.
- Establish exact responsive geometry through actual renderer measurements.
- Do not shrink existing global control targets or raise the sidebar minimum merely to fit the new headers.

### C — Tabs, panes and document navigation

**C1A — Integrated document tabs**

- Replace separate button-like tab presentation with surface-connected selected tabs and restrained inactive tabs.
- Distinguish selected tabs within panes, the current pane, keyboard focus, hover, unsaved work and persistence failures.
- Use readable tab widths and local horizontal scrolling rather than aggressive compression.
- Reveal the complete selected tab, including Close, on activation and restoration.
- Hide ordinary terminal .md extensions, retain meaningful other extensions and qualify ambiguous filenames.
- Reserve stable close and status space.
- Preserve existing tab commands and arrangement semantics.
- Establish a scoped Document Desk selection convention without changing global navigation or Files selection.

**C2A — Continuous document surfaces**

- Integrate each tab strip, toolbar and document surface.
- Remove or substantially reduce the existing prominent document-card rounding.
- Use single thin pane separators while retaining effective resize hit regions.
- Preserve the existing split tree, shares, minima and resize behavior.
- Correct clipped document controls and selected-tab restoration.
- Investigate the intermittent native drag-initiation failure without speculative changes to insertion logic.

**C3A — Quiet document location and actions**

- Retain compact physical location information and accessible full-path disclosure.
- Prioritize the document name when truncation is necessary.
- Preserve logical workspace ownership and provide Reveal in Workspace.
- Introduce one discoverable contextual document menu.
- Keep arrangement commands in the tab context menu.
- Suppress the generated Read title when the first actual heading duplicates it, without modifying Markdown.
- Defer per-pane navigation history and interactive breadcrumb expansion.
- Keep direct file management within the established Files workflows.

**C4A — Media viewers**

- Integrate PDF and image viewers into the refined document chrome.
- Retain directly accessible, responsive PDF page navigation, page/count, zoom and Fit.
- Retain image zoom and Fit.
- Correct stale viewing-position restoration within the existing layout model.
- Do not introduce new file formats or substantial new viewer capabilities.
- Review secondary-control overflow only if renderer measurements demonstrate a genuine need.

### D — Markdown editing modes

**D1B — Bounded Live Preview fidelity**

Retain Read as the shipping initial default until Live Preview satisfies the approved acceptance requirements:

- Clean heading and paragraph presentation.
- Consistent emphasis and ordinary lists.
- Faithful checklist presentation.
- Formatted blockquotes and code blocks.
- Rendered tables outside active editing.
- Usable standard Markdown links.
- Reliable local images.
- Reliable inline and multiline mathematics.
- Readable syntax in both Classic themes.
- Literal-safe unsupported syntax.
- Reliable editing, undo and saving.

The following remain outside the required scope:

- A visual frontmatter property editor.
- Wiki-link resolution and note transclusion.
- Interactive Markdown checklists.
- Spreadsheet-like table editing.
- Advanced code editing.
- Simultaneous mathematical source and rendered preview.
- Comprehensive Obsidian dialect compatibility.

Preserve the existing CodeMirror and Markdown rendering foundations.

If fulfilling the approved subset requires substantial reconstruction, identify that boundary for Product review rather than begin an unapproved editor rewrite.

Promote Live Preview to the initial default only after successful implementation and explicit Product acceptance. Preserve explicitly saved preferences.

**D2A — Mode precedence and access**

- Retain one existing default-mode preference for newly opened Markdown views.
- Preserve deliberate per-view modes when activating existing documents.
- Inherit the source view's mode when splitting the same document.
- Use the default when opening an unrelated new document.
- Restore saved modes through Presets and Last File.
- Honor explicit source-line and other justified route-specific intent.
- Do not change already-open views when the default preference changes.
- Use the default for a genuinely new opening after closure.
- Retain Read, Live Preview and Edit.
- Replace permanent selectors with directly accessible checked commands in the document menu after verification.
- Do not introduce another persistent mode system.
- Never allow a presentation-mode choice to bypass authorization or Library recovery.

All 14 decisions are approved. Exact visual calibrations remain subject to their corresponding implementation reviews.
