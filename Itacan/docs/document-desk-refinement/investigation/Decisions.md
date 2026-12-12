# Product decision register

**Open for discussion.** The suggested choices below are recommendations. No approval is implied. The terms visual, workflow and correctness indicate what kind of evidence would settle a question. Discuss the protection of current work first, even if the rail is the first visual batch.

## Stage A · When is it safe to quiet the toolbar?

### A1 · Saving and failure policy — correctness

**Current.** Automatic is the default, with a one-second pause. Manual, Ctrl+S, drafts, shared buffers and close safeguards already exist. Undo during a held reply could stop autosave. Reusing an old filename after a save could force library recovery. A lost reply can also look like a stale base. See the persistence appendix, S01–S03 and L25–L30.

**Choices.** Keep current scheduling and clarify that settings affect only later edits, or define reconciliation on preference and write completion. The first is smaller but cannot resolve the in-flight undo defect. Blind retries add risk. A new storage layer would duplicate work queues and recovery.

**Recommend.** Preserve the single buffer, revision checks and work transaction. Review the undo and Windows journal cases separately. Reassess newer work after acknowledgement, protect the newest draft during pending saves and distinguish known failures, uncertain writes, external conflicts and metadata-only warnings. Decide whether selecting Manual cancels any future timer and whether selecting Auto schedules eligible dirty text immediately. I favour both with already issued writes allowed to settle. This changes behavior and needs explicit agreement. Keep manual and recovered work visible throughout. **Depends on** safe draft, scope and interruption tests. Independent of tab styling.

### A2 · Success, manual save and unresolved states — workflow and visibility

**Current.** Every Markdown toolbar shows a status and Save, even when clean. Neither background tabs nor a clipped header reliably expose a problem. Status is a live region. Failed views add copy and reload commands.

**Choices.** Retain all controls, suppress only idle Saved, or remove routine controls in Auto while retaining an explicit route in Manual and on problems. The last saves space but requires truthful cross-view status, accessible retry and discoverable commands. A dot alone cannot explain a conflict.

**Recommend.** First make every existing action reachable. After A1, make clean success quiet, keep Ctrl+S configurable and Save in a menu, expose a direct action in Manual and during recovery. Use a reserved mark with an accessible unsaved name, a distinct persistent error, slow-save feedback only when useful, and copy or confirmed reload for divergence. Preserve prompted close and a way to locate affected work without revealing restricted paths. **Depends on** A1, C1 and C3. Preserve status and error semantics under COL, TIP and MENU.

## Stage B · What should the sidebar do?

### B1 · Identity, root and return — workflow

**Current.** Library is a Settings shortcut. The folder button navigates to root, receives drops, offers creation and carries Plan relevance. Workspace returns to a saved folder. The dashboard identifies Project or Resource. Hub can show a category.

**Choices.** Keep the title button, make the heading static with a separate root route, or collapse both returns into Workspace. The last loses a working distinction. A category line gives richer context but can displace useful rows and can differ from the full-view label.

**Recommend.** Use a static name with the full-view type label where useful, aligned to the field and clear of the toggle. Remove the Library shortcut and generic folder glyph. Keep Settings → Files & Data. Give Files an explicit root route and permitted root drop area. Preserve root Plan text and marker, four routes and the toggle’s Preset context menu. **Depends on** B3 and B5. This revises Phase 7.2 identity only.

### B2 · Search identity and Tasks-only use — workflow

**Current.** Both rails filter names in the tree. Full search additionally finds text and tasks. Hub can retain a query in folder UI. Standalone resets on remount. Empty rail results can be silent.

**Choices.** Move and clearly name the file filter, adopt the full result combobox, or introduce a scope switch. The second requires task, content, overlay and line-opening rules. The third adds choice and width. A visible filter targeting an invisible tree gives no observable result.

**Recommend.** Retain file semantics and transient query, move the field outside both frames, include a clear no-match message, and restore ordinary panels on the first intentional filter edit while Tasks alone is visible. A named Show Files action is the alternative if expansion must stay pinned. Mere focus should not switch panels. Do not silently search Tasks or claim Ctrl+F. **Depends on** B4, the shared INPUT family, native keyboard behavior and the tree focus fallback.

### B3 · Panel identities, plus destination and root permissions — workflow

**Current.** Full Files disables root New note. Desk’s title menu creates one. Root drop policy also differs. Creation beside the filter is folder only. Tasks already passes current document context to the approved editor, but uses local header markup.

**Choices.** Anchor plus at root, at the active file’s parent, or at an explicitly selected folder. Root-only makes note creation awkward under full Files rules. A hidden “last folder” can file work in the wrong Project. Adding folder selection solely for plus changes tree semantics.

**Recommend.** Approve both shared headers, Files and Tasks icons and the plus-before-expansion order. Use the named active parent for Files plus and the exact folder for row commands. Keep root folder creation and review root note/drop eligibility explicitly. Preserve current Desk capabilities pending that decision. Reuse shared actions with the target path and permission checks, no duplicate dashboard browser. Keep Tasks compact with its source callback. **Depends on** B1, scope checks, F1–F3, T0–T3 and B5. No task anatomy decision.

### B4 · Vertical expansion, restoration and icons — visual and layout

**Current.** The 7:3 rail has no local expansion. Dashboard expansion replaces identity and can replace contents. There is no separate persisted vertical arrangement.

**Choices.** A temporary single-panel state, a remembered per-workspace preference, or a Preset property. Remembering adds precedence questions, stale hidden panels and another reason for Last File to surprise. Reusing the dashboard host introduces unrelated switch and replacement behavior. Maximize/minimize could remain visually familiar but imply the wrong boundary.

**Recommend.** One local expanded value, full sibling disappearance, restore before switching, no new persistence. Preserve it across rail hide/show in a live workspace and reset on replacement. Use official outward/inward arrows around a dashed horizontal axis with names such as “Expand Files vertically” and “Restore both panels”. Prefer immediate layout. The alternative is a deliberately reviewed MOTION-04 treatment with interruptible reduced-motion behavior. **Depends on** B2, B5, the shared header command seam, disclosure/scroll tests and active/continuing Oaths.

### B5 · Minimum width, height and accessibility — layout constraint

**Current.** A 170 px rail leaves about 144 px inside each frame. At Extra large the shared Tasks line needs about 183 px. Header actions alone use 72 px. N13 and L23 show how little height remains.

**Choices.** Increase the minimum, compress approved controls or allow a second action line and short-height scrolling. The first changes saved widths and document space. The second affects target size and a calibrated convention. The third costs height and needs careful focus reachability.

**Recommend.** Keep approved outer geometry and targets. Review a narrowly scoped collision layout using the same nodes plus an accessible short-height fallback. Require full name and focus disclosure, a usable search field, reachable restore, keyboard operation and no accidental clipping. **Depends on** B1–B4, EX-RAIL and B1–B2.1 of the panel registry. Exact breakpoints are implementation measurements.

## Stage C · What identifies the working document?

### C1 · Integrated tabs and distinct states — visual and interaction

**Current.** Each group has separate tinted button faces, an extra current-pane border and a close target. No unsaved or failed tab cue exists. Obsidian’s connected surface reads more quietly but can compress a title to near invisibility.

**Choices.** Keep separated controls, connect only the selected surface with quiet peers, or copy aggressive native compression. Consider stable readable widths with local scrolling versus a tab list for many documents. Shrinking to tiny titles hides identity and makes dragging difficult.

**Recommend.** A scoped connected face with identifiable shape, an independent current-pane edge, ordinary hover and keyboard outline, and stable close allocation. Hide ordinary .md, qualify collisions and keep other extensions. Preserve the named button group and keyboard/context commands. Reveal the entire selected face after mount. Consider an overflow list only if scrolling and keyboard cycling prove insufficient. Replace the disruptive focus-height jump only with equivalent full-name access. **Depends on** A2, C2, current SEL/ICON/TIP and the drag reproducer. No global selection change.

### C2 · Pane edges, dividers and continuity — visual and correctness

**Current.** Rounded 13 px paper, tab row and toolbar create separate boundaries. Five-pixel grips operate a nested split tree. A long header can exceed its containing pane even without a split. The selected tab can restore offscreen.

**Choices.** Reduce radii and retain complete cards, or make one flatter surface per group with a single divider. Changing the split model is unnecessary. A thinner pointer target would make resizing harder without giving meaningful working space.

**Recommend.** Join strip, header and body, retain effective grip and keyboard size, collapse redundant edges and constrain intrinsic sizing. Resolve offscreen selection and control clipping as explicit fixes. Keep existing tree, minima, shares and movement semantics unless a measured case requires a separate decision. **Depends on** C1, C3 and C4. Verify both axes, nested drag preview, Escape rollback and remounts.

### C3 · Location, document menu and history — workflow

**Current.** The quiet path is physical text. Files already understands logical routes. Obsidian provides native history, context and type commands. Standalone has no equivalent back/forward trail.

**Choices.** Keep text plus Reveal, offer every ancestor as a route, or add per-pane history. The latter two require ambiguity rules and increase width or state. Promoting all file actions creates another way into storage operations.

**Recommend.** A compact line, accessible full path and logical Reveal, one named document menu and type-specific essentials. Keep tab arrangement commands separate. Consider suppressing a duplicate generated Read title. Defer history and direct management until justified. **Depends on** B1, A1–A2, D2 and the shared menu owner. Rename and move require the journal issue to be resolved.

### C4 · Non-Markdown viewers — correctness and workflow

**Current.** PDF and images already use the same pane hosts. The live position handoff can lose page, zoom and scroll. Saved snapshots can restore them correctly.

**Choices.** Keep all viewer commands on one wrapping line, or prioritize page, navigation and zoom with secondary commands in a menu. Sharing a Markdown toolbar would introduce inapplicable state.

**Recommend.** Keep PDF page/count, previous/next, zoom and Fit easy to operate. Keep image zoom and Fit. Fix per-view continuity separately within the current model. No new formats. **Depends on** C2, EX-PDF, current file authorization and remount tests.

## Stage D · Which editor should open?

### D1 · Live Preview acceptance — capability

**Current.** The aligned mathematics round-trip passed. Live uses different decorations from Read. Brackets can disappear, syntax is faint in Dark, and table, task marker, wiki and link behaviors differ materially from the host.

**Choices.** Ship current Live as default, set a bounded fidelity threshold, or pursue wider Obsidian-style editing. The first exposes misleading presentation. The last entails dialect, widget, clipboard, accessibility and performance work.

**Recommend.** Keep current defaults while correcting misleading presentation and dark syntax. Require usable prose, links, literal-safe unsupported syntax, inline/display math editing and reliable undo in long mixed notes. Decide explicitly whether rendered tables, interactive checklists, wiki syntax or simultaneous math source and preview are required for promotion. Broader parity is a separate editor initiative. **Depends on** the stated note corpus, A1 and D2. Preserve TYPO-06.

### D2 · Default, switching and lifetime — workflow

**Current.** One library preference exists. Routes can reapply it to an open note. Tab activation and Presets can restore different modes. Mode choice is separate from permission.

**Choices.** Make all opens follow the default, preserve per-view choices through restoration, or retain per-file mode across every occurrence. The first discards deliberate views. The third can couple two panes that intentionally differ and needs more state.

**Recommend.** Keep one preference for newly opened views. Preserve explicit line/anchor intent and existing or restored pane-tab choices. For a split, favour inheriting the source view. A new open after actual closure uses the current default. Keep the existing selectors until a keyboard-accessible checked menu with a discoverable current mode and return to source has been verified. A compact mode shortcut is an alternative if switching is frequent. Revisit the shipping initial value only after D1. **Depends on** C3, Preset and Last File regression tests and the immutable access boundary.

## What does not require another Product decision

Using existing canonical icon files, disposing a resize observer, restoring a precise focus target, keeping transient scroll anchors, choosing a tested layout breakpoint and invalidating stale async results are engineering choices within an approved contract. Hiding a command, changing its target, adding persistent state, changing defaults, suppressing a warning or altering a shared convention are different decisions. Record any approved departure with its owner and verification at implementation time.

