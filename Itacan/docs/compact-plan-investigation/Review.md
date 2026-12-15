# Compact Plan on Home

**Feasible within the current panel. Two product decisions remain.** Keep the existing execution and scheduling services. The active trial fits four mixed rows with a note or five without one. Before shipping, protect against stale reads and focus moving to a successor. This is a disposable renderer study. No application change is included.

<!-- gallery -->

## Decisions for review

Both recommendations can be accepted with **CP-01 A, CP-02 A**. Approval settles the design only. Implementation requires a separate instruction.

### CP-01 · When the next start is beyond today

**A · Show the footer for the next eligible future day. Recommended.** Today's invitation or after-last message stays in the center. A quiet **See upcoming plans** below the divider opens the next populated date without creating anything. This keeps future work discoverable after removing compact Planner. The trade-off is two actions on an open day, each with a distinct job.

**B · Show the footer only for later today.** The panel gives all the space to today. Tomorrow's work remains available via Calendar or Expand Plan → Later. An arbitrary date requires Expand Plan → Planner → date. On a day with no visible appointment, + would create today's Plan.

[Open day](evidence/open-trial.png) · [Tomorrow only](evidence/tomorrow-trial.png) · [See the destination](evidence/tomorrow-destination.png) · [Check a later date after today's final Plan](evidence/later-after-trial.png)

### CP-02 · After the last interval, once the preview closes

**A · “Nothing else scheduled today” with + alone for creation. Recommended.** The message describes the schedule accurately even if work was interrupted, rescheduled or left unfinished. It gives the entire body to the message when there is no future start.

**B · Add a quiet hint below the same message, “Use + to add another plan.”** This makes the creation route explicit, at the cost of a repeated instruction. Keep the hint as plain text with no new tab stop. In either option the prominent invitation remains exclusive to a day with no Plans and CP-01 governs later dates.

[After the last Plan](evidence/after-trial.png) · [Preview before Hide](evidence/last-preview.png) · [History access](routes.md)

## What is settled

- Keep the decorated Plan title, **+** and expand. Only expanded Home keeps the centered Planner control. Remove the compact active heading, start shortcut, time, delete and rail. Preserve Planner management, the shared task controls, completion, permissions, Oath indicators and report offer.
- Put quiet **Edit plan** and **Finish plan** peers below the active content without another rule. Center a present note across the panel. Drop its whole allocation when absent. Group the ordered items inside one neutral enclosure. No enclosure for a note alone.
- Show a primary **Create plan** only when today is genuinely empty. Keep the upcoming action in the full-width footer with its divider. No central upcoming command. No first-use flag, routine earlier-plans footer or replacement shortcut. The current code checks for history. It has no first-visit flag.
- Keep the temporary finished snapshot and **Hide**. Manual Finish automatically enters it. History browsing does not re-enter it. Until Hide, activation or expiry the snapshot temporarily takes precedence over the next-start message. Calendar and expanded Plan remain available.

<!-- journey -->

## State and command contract

Read the first matching row. Use a single authorized, reconciled library snapshot and recompute on every relevant install. The state table is proposed. The current column describes the working source.

| Priority | Current compact Home | Proposed compact Home and destination |
| --- | --- | --- |
| 0 · Loading, failed or restricted read | Initial failure goes to recovery. Reload failure notifies Calendar. Empty-array defaults and filtered history can be misleading. | Never declare a free day from missing data. Retain known permissions, show loading or unavailable as appropriate, suppress speculative calls and wait for a successful read. Never expose a hidden appointment or make timing-only information actionable. |
| 1 · Current Plan, including active plus future | Active card, time, pencil, permitted trash, live items and Finish. | Show current execution and two footer actions. A note alone counts. An untouched provisional visit is already occupying the slot. Suppress the invitation and provisional execution controls while Planner owns creation. A cleared ordinary active Plan still has Edit and permitted Finish. |
| 2 · Finished preview | Explicit Finish sets the preview ID and may offer a report. | Retain the read-only snapshot and Hide. Hide validates the ID and clears the pointer. Activation clears it too. Existing expiry uses the stored day on the next transaction. Re-evaluate the ordinary states after exit. |
| 3 · Eligible later today | Generic empty text, plus optional earlier history. | Earliest strictly future start, muted clock and localized **Next plan at …**. Create only with +. Footer opens that appointment, without early execution, time editing or creation. |
| 4 · No Plans today | Same generic empty text, even with no history. | Muted clipboard, question and primary **Create plan**. Yesterday and tomorrow do not change the center. Use the same guarded command as +. |
| 5 · Earlier today only | Optional history disclosures instead of a forward view. | CP-02 A. Count earlier intervals independently of outcome. CP-01 A adds the footer to rows 4 and 5 only if an eligible future start exists. No footer otherwise. |

**Day boundaries.** Use the device's civil day and absolute instants as Calendar does. Compare scheduled instants strictly after now. Filter expired, provisional, deferred and inaccessible records. Do not skip past a due unreconciled record and claim an open day. Count today's historical assignments, including skipped appointments, and actual starts today after a late wake. Preserve day-only records by stored day. Yesterday's end at midnight or today's write of yesterday's history is insufficient. A cancelled sole appointment leaves no occurrence. Moving an active Plan later leaves a Rescheduled occurrence even if that future slot is cancelled.

**Travel trial.** On 16 December in Stockholm the compact candidate displayed [16:30 CET](evidence/zone.png) for a Tokyo appointment assigned to 00:30 on 17 December. [Planner opened the 17th](evidence/zone-destination.png) in its recorded context. Use the locale formatter for the device instant, with a zone cue on a mismatch. Preserve the stored assignment zone and avoid using the Planner stamp verbatim for local chronology. A live device zone change remains a pending test.

### Actions

| Existing command | Current route and observed focus | Compact proposal and write effects |
| --- | --- | --- |
| Center Planner | Today with no creation. Focus landed on New Plan when empty and the note with an active card. | Remove in compact. **Expand Plan → Planner** follows the selected date and still permits arbitrary dates. |
| + New plan | Reload, then `openPlanner(ctx,{create:true})`. New note focused. | Unchanged. Empty slot, including with a later start, writes a provisional active Plan immediately. Close untouched to abandon. With current, a local draft leaves it intact. **Create plan** shares this command, with the extra precondition that the day remains open. |
| Pencil | Already opens full Planner with `selected:live` and `editTime:false`. The expanded disclosure receives focus. | **Edit plan** uses this route for the same current interval. Date navigation stays available. Opening creates nothing. Full-access bound records permit editing with management limits. Disable Edit when only timing is accessible. |
| Time and Delete | Time uses `editTime:true` and focuses Starting time. Delete opens confirmation on Cancel. | Remove both from compact execution. Planner retains confirmed delete, cancellation and rescheduling. Deletion does not generate a Finish report. |
| Finish plan | Starts on Cancel. Confirmation uses the captured ID, revision and operation ID. | Same target and report flow. Unfinished tasks stay open. Active or fulfilled-but-continuing Oath keeps Finish disabled. |
| Earlier plans and Hide | Earlier toggles all permitted history inline. Hide clears a specific finished preview. | Retire the routine toggle, keep Hide. Same-day records appear in the expanded center. Earlier and Later show other dates. Settings → History → Plans and permitted Calendar rows retain exact occurrence access. History stays restricted during an Oath. |
| See upcoming plans | New entry to an existing non-creating Calendar route. | Reload, verify the same mounted host, session, eligibility, earliest ID, revision, day and instant. Open `openPlanner(ctx,{day:next.day,selected:next})` with neither creation nor time editing. Repaint and stop if stale. |

**Access cost.** With no current Plan and no appointment to select, browsing a blank future date takes an extra expansion step. There is no loss of capability. Keep expanded Planner unchanged. The Calendar creation menu and + both request creation. A user who wants to browse should use a dated record or the expanded browser.

<!-- browse -->

## Measurements and shared owners

**Observed in hidden Electron 45.4.1 at device scale 1.** Values are CSS pixels from the panel's left edge. A fully visible row includes its padding. The current last label can be readable even when its row crosses the scroll edge. Fractional Chromium boxes produce slightly larger integer PNG crops.

| Standard · Comfortable | Current mixed | Candidate mixed |
| --- | --- | --- |
| Panel at 1440 × 980 | 445.67 × 376 | Same. At 1771 × 1080 it measures exactly 556 × 376. |
| Body, header actions | x15, y52, 415.67 × 268. + and expand 36 × 36 | Same start and actions. Active height 269. Upcoming 268. No footer 309. |
| Checkbox | x38, 16 face in x34, 24 target | x32, same 16 face in x28, 24 target |
| Workspace and file | x31 thumbnail 24.5 and file glyph 17 | x31, both 18 in the same 24 slot. Whole row source button about 398 × 52. |
| Title and subtitle x, task / workspace / file | 67 / 63.5 / 56, including after replacement | 60 / 60 / 60. Slot x28, width 24 and gap 8. |
| Title / meta line height | 20.30 / 16.80 | Same. Symbol centers fall within 0.66 of the first text rectangle's center at Standard and within 1.01 in the enlarged samples. |
| First-line deviation, task / workspace / file | +0.66 / +9.04 / +9.05 | +0.66 / +0.66 / +0.65. Positive is below center. |
| Task / workspace / file pitch | 64 / 43.09 / 43.09 | 52 first and about 53 thereafter including the 1 px rule. Compact density gives 50 then 51 at Standard. |
| Mixed note / no note, complete rows | 3 of 4 / 4 of 5 | 4 of 4 / 5 of 5. The 4-row enclosure measures 415.67 × 214.97 at x15, y92.30. |
| Five tasks alone, Comfortable / Compact | 3 / 4 | 5 / 5. The shared text and controls remain recognizable beside Tasks. |
| Footer | Finish alone 87.2 × 36 | Equal active peers 103.2 × 36 with 8 gap. Upcoming button 415.67 × 36, x15 to the far inset. In the 327.83 px panel it measures 297.83 × 37.88. |

**Why the axes differ.** The 3 px shared rail and 8 px padding bring all rows to x26. Tasks add 8 + 24 + 8. Source buttons add a 1 px frame, 4 px padding, intrinsic artwork width and 8 px gap. Flex alignment centers the artwork across two lines. The task title and meta occupy independent targets. Shared checkbox paint already follows the first line. No global checkbox change is needed. See [shared panel and button rules](../../renderer/ui/shared.css) 20–49, 103–129, 315–364, [task layout](../../renderer/tasks/tasks.css) 26–32, 49–86 and [Plan identities](../../renderer/plan/plan.css) 56–68. The hover and ring must remain owned by the shared command. Do not copy the dialog-only [peer allocator](../../renderer/ui/dialog.js) 4–35 into a panel.

**Engineering recommendation.** Keep the 1 px dashboard frame and 14 px inset. Use the theme card surface, line and control radius of 6 inside it. Use a 24 px track, existing 8 px gap, 18 px symbols from the [icon catalogue](../../renderer/ui/icon-names.mjs) 5–9, 41–44, 77, 95, and 2 / 1 px local block padding at Comfortable / Compact with intact 24 px title and location targets. The first 4 px padding trial overflowed by 8 px with a note. Keep the spacing exception local. Use the shared native button and semantic glyph catalogue. The landed edit symbol is file-pen. Assign a Plan Finish intent to clipboard-check and scoped clock and folders roles without coupling to the Progress, Workspaces or time-picker meanings borrowed by the mock.

**Scroll contract.** One vertical owner for note and ordered list, with the footer outside. Use normal content height, no empty frame or two-line clamp. Balance a real scrollbar on both edges only during overflow so the note stays centered. On Windows this moved both axes by 15 px, still aligned. At 1070 × 810, Compact and Extra large, the 15-entry stress case measured 267 px available and 1555 px content. The entire first viewport was note. The last row was fully reachable at scrollTop 1288. The same offset, geometry, hidden compact Planner and focus on Expand Plan returned after collapse. A very long note may require scrolling before any item is visible. Tab reaches the first available control. Test keyboard scrolling for a long note with no focusable entries.

<!-- stress -->

## What the trials proved

| Exercise | Result |
| --- | --- |
| Repeated creation | Two invitation clicks plus a header click during one launch produced one dialog, one provisional record and note focus. Untouched Escape removed it. Native header return succeeded. **Trial invitation return failed** and left focus on the document body. Restore the new invitation only for the same still-open day, else +. |
| Existing work | + opened a local draft beside the active card. Cancel changed no revision. The original pencil and the footer trial selected the active disclosure. Next day and Previous day both worked, and Escape returned to Edit. The time shortcut focused Starting time. Cancel time change returned to that shortcut. Delete and Finish confirmations began on Cancel and returned to their triggers. |
| Task replacement | Space detached the original checkbox, persisted completion and focused the replacement Reopen input. Reload preserved checked state. Reopening worked. The shared 16 / 24 face and target, x60 title and subtitle, omissions and mixed order survived. |
| Scheduling | The prominent invitation disappeared on scheduling. The header alone could start a provisional Plan alongside a future one. Confirmed cancellation of the only scheduled Plan restored the invitation. Out-of-order starts resolved to the earliest. Rescheduling 14:30 to 14:40 updated the message. Activating the old footer opened zero dialogs. |
| Activation and Finish | Controlled resume activated the current Plan ahead of another booked for 16:00. Both confirmed finishes offered Progress Report in this fixture. Dismissing it exposed the snapshot. Hide returned focus to + and showed 16:00 between Plans, then the after-last text. Expansion still reached both finished occurrences. Midnight plus resume restored the invitation despite yesterday's history. |
| Upcoming focus and hit area | Tab reached the footer directly from expand when a start was due later today. Clicks 3 px inside each outer edge opened the correct day. Hit tests also passed 2 px inside both edges and at center. Escape returned to the footer. The complete work JSON matched before and after each of three browse visits. |
| Planner open at handoff | A saved note remained on the old interval. The successor kept its own note. Planner redrew both cards collapsed and focus fell to the document body. Closing the trial focused the successor's Edit. **Require a header fallback on identity change.** In-dialog focus repair belongs to a separate Planner issue. |
| Stale Finish and Edit | Holding Finish over a second handoff produced the existing ended-or-moved error. The successor survived and an old Edit opened no dialog. Exercise a pending note, concurrent reload and nested picker independently before release. |
| Oath | Partial scope left one executing check, one disabled task, no history and disabled Finish. At the deadline the current Plan remained, Continue deferred the due Plan, and release installed it. Full-scope bound Edit reached the editable note. Timing-only Edit instead opened neutral cards with focus on Close. Do not offer a working Edit where permission prevents any editor. |
| Unavailable | A synthetic missing source rendered disabled with Source unavailable. Temporarily moving the disposable work file caused a real read failure. The previous “Nothing else scheduled today” remained visible. **Fail closed on stale data** before presenting this as live information. |

<!-- protections -->

## Implementation after approval

No production files were changed. Each stage below is pending. Keep the existing snapshot, transaction, permissions, operation receipts and handoff owners.

1. **Establish state and availability.** In [plan.js](../../renderer/plan/plan.js) 137–155 and 219–273 derive the compact state from one installed revision. Use [work-operations.js](../../renderer/work-operations.js) 88–109 and [plan-time.cjs](../../contracts/plan-time.cjs) 15–39. Forward failed reads through [app.js](../../renderer/app.js) 68–100 and [home.js](../../renderer/home/home.js) 329–346. Extend the existing day check at app.js 460–477 to notice offset, zone and clock changes, with a bounded recheck on its existing schedule and no extra Plan timer or storage flag. **Accept when** a late wake, missed starts, day rollover, backward clock, same-day zone change, filtered history, loading, read failure and recovery cannot show a false invitation or past-due start. Re-run the 48 tests and add projection cases for both local and recorded days.
2. **Wire commands and focus.** At [plan.js](../../renderer/plan/plan.js) 145–155, 172–215 and 247–301 use one guarded creation command throughout the visit. Reuse [Planner](../../renderer/plan/planner.js) 25–85, 251–321 and 361–395, [Calendar's guard pattern](../../renderer/home/calendar.js) 36–68 and [planTarget](../../renderer/plan/plan-actions.js) 4–19. Capture session, role, ID, start and revision. Recheck after await. Never retarget by label. Restore a surviving control for the same record or the visible + after the last dialog closes. **Accept when** double activation, stale invitation after another schedule, same-ID reschedule, replacement, cancellation, report dismissal and protected timing give the expected writes and focus. Retain version-one editor dispatch. Record the separate Planner focus issue without changing it here.
3. **Compose the compact body.** Branch only the compact active shell inside [plan.js](../../renderer/plan/plan.js) 26–56 and 171–245. Keep the keyed article, existing entryList and exact Finish operation. Use a compact identity option at [plan-card.js](../../renderer/plan/plan-card.js) 78–119 for folder and file content, with the existing default untouched. Place the CSS only under an active compact hook in [plan.css](../../renderer/plan/plan.css) 28, 55–68, 92–98. No shared rail deletion. **Accept when** the measurements above hold on initial and replacement renders, long text and file paths wrap safely, source names remain accessible and completion, Oath, Relink and navigation still work.
4. **Protect the host and verify.** Synchronize center visibility on refresh and setExpanded, using the existing [optional center](../../renderer/ui/panel-header.js) 38–100. The [expansion host](../../renderer/ui/panel-expansion.js) 88–140 calls setExpanded before updating the root flag. Preserve offsets for the same occurrence and reset for a changed one. **Accept when** repeated switches, reversal and normal and reduced motion leave one live header, inert outgoing content, correct tab stops, restored scroll and unchanged dashboard dimensions. Run targeted desktop flows, including picker, Oath Make and Review, ordinary Tasks, Calendar, History and reports. Update the scoped decision and verification records in that future change.

### Ownership and amendments

- [Governing rules](../design-system.md) 18–26, ARCH-01–07, require a named local exception. Qualify [D01](../phase-5/decisions.md) 116, [B1 / C4](../phase-5/reconciliation/product-specification.md) 116, 137, 225, 416 and 426 and [Phase 6 integration](../phase-6/plan-oath-lifecycle.md) 68 for compact only. The older center was explicitly removable. Preserve the expanded center, date selection, D4/D5 and R1–R5. No new first-use policy or flag is needed.
- [T2](../tasks-refinement/decisions.md) 21, 28, 36 and 135 superseded the individual [Phase 6.3c stripe](../phase-6/implementation-6-3c/final-presentation/README.md) 13. Amend 45A / 45.1B for **compact execution only** to allow a neutral group frame, separators and local spacing. Keep 24D, Tasks' In Plan treatment, the expanded rail, Planner, historical snapshots, picker, Oath and stored importance intact. Keep dated evidence unchanged.
- Update the [registry](../ui-conventions.md) 61, 224–226, 273–281 and [manual guide](../ui.md) 194, 203, 209–220, 250–251, 426, alongside [design ownership](../design-system.md) 143–145, 175–187 and [verification](../verification.md) 61, 73 onward. Record exactly where header visibility, footer width, row track, conditional scroll gutter and neutral surface live. Use B1/B2/B2.1, SPACE-02, BUTTON-01–08, CHECK-01–05, ICON-01–06, BORDER, TYPO, COL and MOTION-04 without changing shared defaults.
- [Checkbox approval](../checkboxes/approval.md) 3–16 is implemented in this HEAD, with final product acceptance pending. [checkbox.css](../../renderer/ui/checkbox.css) 1–39 and [task-face.js](../../renderer/tasks/task-face.js) 40–47, 90–148 own the drawing and first-line structure. [tasks.js](../../renderer/tasks/tasks.js) 29–61, 104–160 keeps the live guard, Oath mark and keyboard replacement. Both [Plan call sites](../../renderer/plan/plan.js) 35–39 and 250–254 pass compact semantics. Preserve both. The focused result here does not close the [earlier intermittent completion qualification](../tasks-refinement/t2/README.md) at 139. Repeat the held-write and failure cases from [T1](../tasks-refinement/t1/README.md) 82.
- [Adaptive route approval](../task-association-routes/Decisions.md) 3–13 is present in working changes for Home, Project, Resource and Desk **Tasks**. Its line 77 also carries forward the existing rail. Qualify only that rail reference. Home [clears the In Plan grouping priority](../../renderer/tasks/tasks.js) at 249–255, so the same task can still appear in both panels. The enclosure distinguishes the chosen collection from ordinary tasks even in that case. Keep [taskRoute](../../renderer/tasks/task-presentation.js) 42–55, [renderTaskRoute](../../renderer/tasks/task-face.js) 54–86 and [tasks.css](../../renderer/tasks/tasks.css) 49–86. They retain owner, attached origin, destination-first shrinking, full keyboard text and descriptions. The new comparison algorithm, preview and Show full location menu require a panelItem that Plan does not supply. Preserve file ancestry, full permitted path description and source action. Do not extend the Tasks-only algorithm here.
- Update [desktop.mjs](../../test/desktop.mjs) 280–309, 367–368 to keep toggle, report, Hide and an exact historical occurrence through expansion. Replace compact Planner launch assumptions in [Plan/Oath](../../test/plan-oath.desktop.mjs) 40, 99, 130, 194, 220, [Calendar editor](../../test/calendar-editor.desktop.mjs) 335 and [checkboxes](../../test/checkboxes.desktop.mjs) 267. Use **Expand Plan** or mounted Home for unrelated readiness waits. Scope old 3 px rail, clamp, time and trash assertions to retained surfaces. See the [complete selector audit](routes.md) and [historical check](../phase-6/implementation-6-3c/final-presentation/check.mjs) 5–17, 40–47, 71–87.

<!-- record -->
