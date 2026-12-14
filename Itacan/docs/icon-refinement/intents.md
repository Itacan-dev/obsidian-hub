# Icon intent and consumer index

Use the intent to find the entry in [icon-names.mjs](../../renderer/ui/icon-names.mjs). Each row can be changed independently. Panel headings and switching strips derive their intent from the panel name. File and folder rows can derive theirs from the entry kind. The Iconography specimen also mounts a subset of production controls. [Manual guide](../ui.md#adjust-iconography)

## Shared Files tree

The shared dashboard and desk tree also exposes seven independently editable object intents. Their initial drawings are `treeFolderClosed` → `folder`, `treeFolderOpen` → `folder-open`, `treeMarkdown` → `notebook-text`, `treeImage` → `file-image`, `treePdf` → `file-type`, `treeTable` → `file-spreadsheet` and `treeFile` → `file`. [Tree adjustment guide](../ui.md#adjust-the-shared-folder-tree)

## Dashboard panels

| Intent | Lucide 1.90.0 name | Current consumers |
| --- | --- | --- |
| `panelCalendar` | `calendar` | Calendar panel heading |
| `panelPlan` | `clipboard-list` | Plan header and switch strip, active Plan marker, Home cards, Files and desk membership, Oath selected-work section |
| `panelTasks` | `list-todo` | Tasks header and switch strip, desk Tasks rail |
| `planTask` | `list-todo` | CHECK-05 passive task object in Plan and Oath, aligned to the first line. Completion has its own text. |
| `panelWorkspaces` | `folders` | Workspaces panel header and switch strip |
| `panelProgress` | `clipboard-check` | Progress panel header and switch strip |
| `panelFiles` | `files` | Files header and workspace switch strip |
| `expandPanel` | `maximize-2` | Shared panel-header trailing control on expandable dashboard panels |
| `collapsePanel` | `minimize-2` | Shared panel-header trailing control on expandable dashboard panels |

## Bottom-bar actions

| Intent | Lucide 1.90.0 name | Current consumers |
| --- | --- | --- |
| `oath` | `shield-user` | Corresponding Oath, Quick Add, Inbox, Log progress or Settings command on the idle bottom bar |
| `quickAdd` | `zap` | Corresponding Oath, Quick Add, Inbox, Log progress or Settings command on the idle bottom bar |
| `inbox` | `inbox` | Corresponding Oath, Quick Add, Inbox, Log progress or Settings command on the idle bottom bar |
| `logProgress` | `clipboard-check` | Log progress command on the idle bottom bar |
| `settings` | `settings` | Corresponding Oath, Quick Add, Inbox, Log progress or Settings command on the idle bottom bar |

## Working windows

| Intent | Lucide 1.90.0 name | Current consumers |
| --- | --- | --- |
| `windowTask` | `list-todo` | Add and Edit task windows |
| `windowEvent` | `calendar` | Add event, Edit event and Event details |
| `windowName` | `file-pen` | Shared Name prompt |
| `windowOath` | `shield-user` | Make, review and inspect an Oath |
| `windowPlanner` | `clipboard-list` | Planner |
| `windowPlanPicker` | `list-plus` | Add to Plan and Relink file |
| `windowProject` | `folder-plus` | Create project |
| `windowProjectCategory` | `folder-kanban` | Project category editor and Change project category |
| `windowInbox` | `inbox` | Inbox |
| `windowStatistics` | `chart-no-axes-column` | Statistics |
| `windowQuickAdd` | `zap` | Quick Add |
| `windowLocation` | `folder` | Destination selector and shared Resource folder picker |
| `windowFilePreview` | `file` | Files preview window and captured attachment viewer |
| `windowReport` | `clipboard-check` | Progress Report editor and viewer |
| `windowSettings` | `settings` | Settings and its management windows |
| `dismissWindow` | `x` | Shared window close control |

## File and folder identities

| Intent | Lucide 1.90.0 name | Current consumers |
| --- | --- | --- |
| `folder` | `folder` | File rows and trees, destination selection, shared folders, workspace paths, task locations, Plan items, report cards, onboarding and Home folder navigation |
| `note` | `file-text` | File rows and tree entries, destination picker entries, Plan entries and capture identities. Note also identifies report activity |
| `file` | `file` | File rows and tree entries, destination picker entries, Plan entries and capture identities. Note also identifies report activity |
| `capturedImage` | `image` | Quick Add and Inbox attachment presentations, selected by file extension |
| `capturedTable` | `table` | Quick Add and Inbox attachment presentations, selected by file extension |
| `capturedPdf` | `file-type` | Quick Add and Inbox attachment presentations, selected by file extension |

## Navigation and disclosure

| Intent | Lucide 1.90.0 name | Current consumers |
| --- | --- | --- |
| `openItem` | `arrow-right` | Open sample in the Iconography specimen. No current production caller |
| `pathSeparator` | `chevron-right` | Add to Plan and shared destination-picker breadcrumbs |
| `previousPeriod` | `chevron-left` | Planner date navigation and Progress period navigation |
| `nextPeriod` | `chevron-right` | Planner date navigation and Progress period navigation |
| `discloseClosed` | `chevron-right` | Folder tree, task editor properties, Home collection visibility, destination picker and Plan cards. Closed chevron also separates task locations and Files breadcrumbs and rotates on report disclosures |
| `discloseOpen` | `chevron-down` | Folder tree, task editor properties, Home collection visibility, destination picker and Plan cards. Closed chevron also separates task locations and Files breadcrumbs and rotates on report disclosures |
| `backToItems` | `chevron-left` | Constrained Inbox detail header |
| `closeDocument` | `x` | Desk document tab |
| `showRail` | `panel-left-open` | Desk rail toggle |
| `hideRail` | `panel-left-close` | Desk rail toggle |

## Task properties and actions

| Intent | Lucide 1.90.0 name | Current consumers |
| --- | --- | --- |
| `datePicker` | `calendar` | Native date field for Task Start and Due and event Start and End |
| `timePicker` | `clock` | Native time field for Task Start and Due and event Start and End |
| `removeFieldValue` | `x` | Compact removal command for one native date/time field |
| `setDate` | `calendar` | Task Start and Due commands, Plan timestamp and Progress Report date |
| `importance` | `flag` | Corresponding property in Add and Edit task |
| `description` | `text-align-start` | Corresponding property in Add and Edit task |
| `taskDescription` | `info` | Shared task-row description toggle |
| `checkMark` | `check` | CHECK-02 shared tick. CSS owns the rounded or circular face and native state owns visibility. Replaces the two step-only intents. |
| `taskConfigured` | `check` | Configured task property and task activity in report evidence |
| `removeTaskStep` | `x` | Remove a step in Add and Edit task |

## Plans and Oaths

| Intent | Lucide 1.90.0 name | Current consumers |
| --- | --- | --- |
| `planFinished` | `check` | Status in expanded Plan browsing entries |
| `planHistory` | `calendar-days` | Status in expanded Plan browsing entries |
| `planScheduled` | `timer` | Status in expanded Plan browsing entries |
| `deletePlan` | `trash` | Plan browser and Plan card management |
| `removePlanItem` | `x` | Planner and Plan picker item removal |
| `editPlan` | `file-pen` | Plan card management |
| `oathDuration` | `timer` | Corresponding duration, conditions, ending or declaration section in the Oath workflow |
| `oathConditions` | `shield-user` | Corresponding duration, conditions, ending or declaration section in the Oath workflow |
| `oathEnding` | `check` | Corresponding duration, conditions, ending or declaration section in the Oath workflow |
| `oathDeclaration` | `scroll` | Corresponding duration, conditions, ending or declaration section in the Oath workflow |

## File, capture and list commands

| Intent | Lucide 1.90.0 name | Current consumers |
| --- | --- | --- |
| `add` | `plus` | Shared panel creation button, Planner additions and Add step |
| `createNote` | `file-plus` | Corresponding destination tile in Quick Add and Inbox |
| `createFolder` | `folder-plus` | Create folder command in the desk tree |
| `appendToNote` | `file-pen` | Corresponding destination tile in Quick Add and Inbox |
| `chooseCaptureFiles` | `paperclip` | Choose files and Choose more files in Quick Add |
| `fileAttachments` | `folder-input` | Filing captured attachments in Quick Add and Inbox |
| `filterCaptures` | `funnel` | Inbox type filter and sort menu triggers |
| `sortCaptures` | `arrow-up-down` | Inbox type filter and sort menu triggers |
| `captureTask` | `list-todo` | Corresponding destination tile in Quick Add and Inbox |
| `discardStagedAttachment` | `x` | Attachment presentation in Quick Add or Inbox respectively |
| `deselectInboxAttachment` | `x` | Attachment presentation in Quick Add or Inbox respectively |
| `sortFiles` | `arrow-up-down` | Sort sample in the Iconography specimen. Production Files uses directional column marks |
| `currentSort` | `check` | Checked choice in the shared sort menu |
| `sortAscending` | `chevron-up` | Active Files column heading |
| `sortDescending` | `chevron-down` | Active Files column heading |
