# Phase 7.3 · Destinations and Add/Edit task

Product approved the functional implementation and verification at `ba18bce`. The measurements below describe that revision. The final presentation has its own paired captures, measurements and collision checks. [Final presentation review](refinement/README.md)

The shared destination window and live task editor are ready for Product review on `implementation/phase-7-3-tasks`. Product approved Phase 7.2, including its final rail gesture, at `bb616fb`. Approval was recorded separately at `17bac29`. The shared main baseline is the Phase 6 closure, `a4f53907057ea71ae1ca867b89420b412d076c06`. [Phase 7 roadmap](../README.md) · [Approved desk and qualifications](../implementation-7-2/README.md#final-rail-gesture)

## What changed

**Destination selection.** Choose a workspace by its artwork, name and type. The folder button returns to its root. Each breadcrumb opens the corresponding ancestor. The scrollable list contains the children eligible for the operation. For example, the Project-local **Field records** and the attached **Research / Field records** can contain identically named files. The picker carries the selected logical workspace and physical path through navigation and confirmation. Choosing the same file directly from Research gives it the Resource context.

| Operation | Eligible destination and result |
| --- | --- |
| Task location and Relink task source | A workspace root, folder or openable document. A root represents a task with a workspace and no narrower source. Source relinking retains task identity and rechecks the current task. |
| Create note or file an attachment | A folder or workspace root. Quick Add generates the timestamped note name and adds a numeric suffix on collision. A single Inbox note keeps its editable name. The destination header contains the operation description. |
| Append text | An existing Markdown note and an insertion position computed for its current text. The existing document-buffer and on-disk revision checks protect the append. |
| Move and recovery Save a copy | A physical destination folder. A recovery copy can be saved through a Project attachment when the original parent directory has disappeared. |
| Relink document | An openable replacement of the original kind. The window retains a failed choice for retry. The desk restores the selected logical workspace for the repaired tab. |
| Cover and local audio | A supported image or audio file respectively. Settings and the existing player apply the returned file to their own operations. |

**Add/Edit task.** The top rectangle uses the task row's actual checkbox, title, importance stripe, route, right-aligned date metadata, description disclosure and step anatomy. The editor owns their draft interactions. The title wraps. Steps can be added, edited, checked, removed and reordered by pointer or Alt+Up/Down on a reorder handle. The count follows nonblank rows. Fields below the card cover start, due, until and planned dates and times, importance, description and daily or weekly recurrence. Changing a valid field updates the draft immediately. Clearing its native control removes the optional value. Partially entered dates and unfinished steps survive disclosure changes and receive focus when they block submission.

**Persistence and permissions.** Add task or Save submits the draft once. The existing writer checks the opening task snapshot before replacing an edited record, relinking it or deleting it through the editor. Stable step IDs preserve identity through reordering. An older step without an ID carries its starting index in the edit command so assigning an ID cannot invent completion evidence. Recurrence, the Plan reference, Oath advancement and capture resolution retain their existing owners. Delete retains its destructive confirmation and Oath protection. The Calendar and History source actions also observe eligibility for the current task.

The specification and Hub sources supplied the workspace selector, root-relative navigation, task rectangle, configured checkmarks, property disclosure and native date/time hierarchy. D8 supersedes the older per-property confirmation controls. One draft now serves the ordinary task, desk, capture, Calendar, search, Planner and History callers. Quick Add and Inbox use the new destination and task windows through their existing bodies. [D6 and D8 specification](../../phase-5/reconciliation/product-specification.md#d6-quick-add-and-destination-selection) · [Hub destination chooser](../../../../.obsidian/plugins/hub-project-menu/lib/ui/capture-pickers.js) · [Hub task form](../../../../.obsidian/plugins/hub-project-menu/lib/ui/task-live-form.js) · [Hub property disclosure](../../../../.obsidian/plugins/hub-project-menu/lib/ui/task-accordion.js)

## Renderer measurements and captures

The paired captures use the production Electron 45.4.1 window at 100% zoom with a fixed library clock and identical disposable records. The ordinary viewport was 1200 × 850 CSS px with Standard text and Comfortable density. The narrow viewport was 480 × 620 with Extra large text. The replay verifies the served JavaScript, CSS and HTML against the built files and records their SHA-256 digests. [Measurements and identity](results.json) · [Renderer replay](review.mjs)

| Production state | Classic Light | Classic Dark |
| --- | --- | --- |
| Add task | [Light](light-add.png) | [Dark](dark-add.png) |
| Edit task with configured properties | [Light](light-edit.png) | [Dark](dark-edit.png) |
| Expanded steps with a completed step | [Light](light-steps.png) | [Dark](dark-steps.png) |
| Start date and time | [Light](light-start.png) | [Dark](dark-start.png) |
| Due date and time | [Light](light-due.png) | [Dark](dark-due.png) |
| Importance | [Light](light-importance.png) | [Dark](dark-importance.png) |
| Description | [Light](light-description.png) | [Dark](dark-description.png) |
| Task location at the Project root | [Light](light-location.png) | [Dark](dark-location.png) |
| Selected file in the attached Research folder | [Light](light-attached.png) | [Dark](dark-attached.png) |
| Constrained editor with native date/time fields | [Light](light-constrained-editor.png) | [Dark](dark-constrained-editor.png) |
| Constrained destination with a scrollable file list | [Light](light-constrained-location.png) | [Dark](dark-constrained-location.png) |

| Measured relationship in CSS px | Result in both themes |
| --- | --- |
| Ordinary editor | Add measured 560 × 506.8. Configured Edit measured 560 × 542.8. Opening the two-step checklist increased the task rectangle from 526 × 98.8 to 526 × 187.6. |
| Property editing | Start and Due each gave a 625.3 px tall window. Importance gave 624 px and Description 663 px. The configured date column was 111.3 px wide and stayed clear of the title. |
| Ordinary destination | The 680 × 554 window contained a 646 × 150.3 child list. The header, workspace selector and footer kept their places when the physical folder changed. |
| Narrow, enlarged text | Both windows measured 448 × 527, with a 16 px viewport margin on each side. The editor card measured 414 × 235.6 and the destination list 414 × 94. The End key reached the final file in a list with 1071 px of scroll range while the footer rectangle stayed fixed. All 22 captures had zero horizontal body overflow. At 400 × 470 the date and time fields stacked vertically, and focusing the time field kept the footer in place. |

Adjust the working widths and destination list at the shared dialog CSS owner. Adjust the 12 px live-card inset, property gap, step layout and date/time breakpoint at the Tasks stylesheet. The manual guide identifies the individual selectors and the matching comparison to make. [Manual adjustment paths](../../ui.md#adjust-destination-windows-and-the-live-task-editor) · [Ownership](../../design-system.md#destination-selection-and-live-task-editing-in-phase-73)

## Verification

| Production or domain check | Observed outcome |
| --- | --- |
| Draft and evidence | Cancelling after changing title, completion, steps and location preserved tasks, activity and Plan. An unchanged Save preserved those records. Editing, reordering and checking steps retained IDs. Reopening one step marked its recorded event reopened without adding another. |
| Dates, recurrence and failure | A partially entered native date, reversed date range, invalid recurrence interval, incompatible time and whitespace-only step blocked submission. A simulated filesystem error on the actual work-file replacement retained the draft. Retry created one completed task, one linked weekly successor and exactly one task and one step event for that task. Clearing the optional properties through History preserved the successor and completion state. |
| Concurrent changes and older records | An intervening step edit survived a stale Save. The draft stayed readable, and reopening it showed the committed step. Domain tests also rejected stale relink and delete without changing stored bytes. Reordering two older identically named steps with opposite completion states created no recorded work. A replacement with the same text received a fresh ID. |
| Routes and keyboard | Home, Project, Resource, Calendar, dashboard search, Planner and History opened the shared editor. The desk saved a task with the logical Project and the physical Research note. Focus returned to the saved Home task and Calendar entry, the search field, the nested picker’s invoker, the destructive confirmation’s invoker and the Planner entry. Pointer drag and Alt+Arrow both reordered real draft steps. Compact Plan retained its concise execution row. Selecting Add to Plan or Make an Oath items preserved task completion. |
| Destination switching, capture and recovery | A delayed Project directory read completed after the user chose Research. The current Research listing and confirmation remained correct. Two same-minute Quick Add notes retained their individual contents. Cover and audio choosers accepted their corresponding file types. A missing Markdown tab relinked through the Project attachment. A second missing folder triggered the recovery destination picker, which saved the open draft and preserved the original bytes at their moved location. |
| Oath | A one-minute Regular Oath permitted the Project and its attached Research subtree. The Resource root was absent from the selector and denied by the main process. The pledged task’s Delete was unavailable and the domain rejected deletion. The same results held after fulfillment while the Oath continued. A separate out-of-scope Calendar task was unavailable in both states. |
| Existing consumers | The offline desktop workflow exercised Quick Add and Inbox text, tasks, files, Move, append, conflict recovery and restart. The commitments workflow opened a captured task’s attached image, relinked its missing source to a PDF and followed it through the desk. |

Run the following from the ordinary Itacan checkout. The domain suite passed all 79 tests. On this Windows host, the existing stopped-writer fixtures need the canonical long temporary path for their deliberate file-rename interception. Three witnesses timed out on the first run with the Windows short-name alias. They passed using the ordinary long temporary path below. The renderer runs use their own disposable profiles and libraries.

```powershell
npm.cmd run build
$env:TEMP = Join-Path $env:LOCALAPPDATA 'Temp'
$env:TMP = $env:TEMP
node --test --test-reporter=spec test/*.test.mjs
node docs/phase-7/implementation-7-3/review.mjs
node test/desktop.mjs
node test/commitments.desktop.mjs
```

## Product review and retained qualifications

The visual review covers the task card, inline properties and destination geometry in the captures above. The implementation exposed no further consequential product decision for this batch. The next batch retains the individual Quick Add and Inbox designs, including their separate narrow-layout decision.

Keyboard and renderer checks cover the tested Windows Chromium controls. Physical touch, spoken Narrator output, native popup or tooltip timing, other operating systems and physical multi-device synchronization retain their earlier qualifications. Navigation position, scoped search, navigation close and intermittent Project reordering remain in their originating records. The prototype artwork requires clearance or replacement before public distribution. [Phase 6 qualifications](../../phase-6/README.md#source-acceptance-and-retained-qualifications) · [Phase 7.2 verification](../implementation-7-2/README.md#verification-and-qualifications)
