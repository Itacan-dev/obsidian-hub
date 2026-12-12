# Changing the interface

Start with the [convention registry](ui-conventions.md) to check scope and approval, then locate the current owner below. Each feature’s JavaScript builds its layout in reading order. The stylesheet loaded for that feature controls its spatial allocation. [Architecture and migration records](design-system.md)

## Manual adjustments

### Adjust the native event window

CAL-2 uses one [event editor](../renderer/calendar/event-editor.js) for Add event, Edit event and Event details. Product approved the following calibration at `dbd730f`. Exercise it with the [controlled Electron check](../test/calendar-editor.desktop.mjs). The [ordinary Agenda check](../test/calendar-agenda.desktop.mjs) exercises the same editor through the Calendar plus and rows.

| Adjustment | Owner and check |
| --- | --- |
| Width and height | In **Working-window envelopes** in [shared.css](../renderer/ui/shared.css), change only `.dialog:has(.event-form)` for the 560 px width. Content sets the height up to the shared viewport limit. Keep the form and stationary edges in [showDialog](../renderer/ui/dialog.js). |
| Header identity and rules | `windowEvent` chooses the official Lucide calendar in [icon-names.mjs](../renderer/ui/icon-names.mjs). [elements.js](../renderer/ui/elements.js) maps it to the window role. The shared 44 px size, identity gap, typography, 12 px corners and two full-width separators follow [working windows](#adjust-working-windows). |
| Body and property order | [event-editor.css](../renderer/calendar/event-editor.css) sets the single `.event-form` grid and its `--form-group-gap`. Change `eventFields` and `endpoint` for reading order, date dependencies, zone and inclusive-end hints. `.event-all-day` lays out the native checkbox and label. [field.js](../renderer/ui/field.js) and shared CSS own target size, label gap and focus. |
| Native fields and pair stacking | Use the [41D controls](#adjust-native-date-and-time-fields). Adjust the empty-segment allowance on `.date-time-pair` in shared CSS. Both fixed lanes include the native field padding and frame. Verify actual segment widths before and after the threshold. `offsetOptions` only populates the native select. Each endpoint owns its selected instant. |
| Description | `description.rows` in `eventFields` requests three rows. The shared `.field textarea` minimum, vertical resizing and type remain in effect. Test long input at Extra large and keep the footer stationary. |
| Inspection | `details` builds a labelled, keyboard-scrollable region and definition list. `.event-details` owns its spacing, selection and preserved line breaks. Keep wrapping for long unbroken text. Compare a repeated hour with an inclusive all-day range. |
| Actions | The event action list supplies contextual Delete, Cancel and Save, or Cancel and Add event. Inspection has Close alone. Keep [allocateFooter and confirmAction](../renderer/ui/dialog.js) and the existing destructive entry and confirmation appearances. Test the narrowest peer widths and focus after cancelling deletion. |

### Adjust the shared folder tree

Edit `.tree-rows` in `renderer/workspace/workspace.css`. Check the compact and expanded dashboard and the desk rail at its 170 px minimum. The pane grid and desk divider have separate adjustment paths.

| Relationship | Adjustment |
| --- | --- |
| Row rhythm and disclosure | `--tree-row-height` sets the 32 px minimum. `--tree-disclosure-width` sets the 24 px target and the equal-width empty slot. Text can grow the row. |
| Hierarchy | `--tree-indent` sets the 16 px ordinary step. `--tree-indent-constrained` sets the 12 px step in the 224 px tree-width container query. `--tree-row-inset` shifts the first disclosure and the corresponding guides together. |
| Label | `--tree-label-inset` sets the label control padding. `--tree-name-gap` sets the 6 px object-to-name distance. |
| Guides and state | `--tree-guide-width` and `--tree-guide-color` control the vertical lines. `--tree-row-radius`, `--tree-hover` and `--tree-current` set the common surface. Keyboard focus uses the existing 2 px outline. |
| Drawings | Edit `treeFolderClosed`, `treeFolderOpen`, `treeMarkdown`, `treeImage`, `treePdf`, `treeTable` or `treeFile` in `renderer/ui/icon-names.mjs`. These use the 17 px object role. The 14 px chevrons retain the disclosure role. |

[Production CSS](../renderer/workspace/workspace.css) · [File identity](../renderer/workspace/tree-identity.js) · [Measured renderer trials](files-refinement/f1/README.md)

### Adjust Quick Add and Inbox

| Relationship | Edit point and check |
| --- | --- |
| Window envelopes | In `renderer/ui/shared.css`, `.dialog:has(.capture-form)` requests 560 × 427 px and `.dialog:has(.inbox)` requests 980 × 700 px. The shared dialog constrains both to the viewport and owns the header and footer rules. The read-only attachment window has its own envelope in capture CSS. |
| Text and tiles | In `renderer/capture/capture.css`, `--capture-input-height` sets the 90 px Quick Add starting height. `--capture-tile-height` sets the shared 66 px minimum. Three equal grid tracks allow labels to wrap. The full-width file command has a 44 px minimum. |
| Attachment rows | `--capture-thumbnail` sets the 40 px image or type-icon cell. The remaining name/size cell wraps around its trailing named control. The semantic file-type mappings are in `captureSymbol` and the shared icon catalogue. Check the stage-removal and bulk-deselection names separately. |
| Ordinary Inbox | `--inbox-list-fraction` and `--inbox-detail-fraction` allocate .47 and .53 of the available track space. The provisional ordinary minima are `--inbox-list-min` (240 px) and `--inbox-detail-min` (300 px). `--form-group-gap` separates the columns. Their shared grid row fixes both outer edges. `--capture-frame` controls their rectangular boundary. |
| Timestamp and processing actions | `.inbox-row` places the title and time on separate intrinsic rows. Adjust `--list-row-padding` at its density owner, or the feature's title-to-time gap locally. Check the timestamp text range in all three text sizes. `.inbox-management` owns the internal Delete separator. The outer Close separator belongs to the window footer. |
| Constrained Inbox | The 680 px media query in `renderer/capture/inbox.js` selects list/detail navigation. `data-layout` selects the corresponding grid in capture CSS. Both views keep the selection row. Only the list needs a toolbar row. Check Back, the caret, both scroll positions and the transition through 681 px. |

Product approved 560 px Quick Add width, 90 px starting text height, 66 px tile height, 980 × 700 px Inbox and 16 px reference column gap. The button catalogue maps Choose files to a paperclip and attachment filing to folder-input. `.inbox-file-command` fills the processing width. [Capture CSS](../renderer/capture/capture.css) · [Final presentation measurements](phase-7/implementation-7-4/refinement/README.md)

### Adjust destination windows and the live task editor

| Relationship | Edit point and check |
| --- | --- |
| Destination allocation | In `renderer/ui/shared.css`, edit `--dialog-height` on `.dialog:has(.destination-picker)` for the approved 680 px reference height. Its viewport cap reserves one spacing step (`--s3`) per edge. Task and capture locations use a separate 680 px width. Check the fixed header and footer with a long directory and Extra large text. |
| Workspace selector and route | In the same file, `.destination-workspace` owns the 56 px minimum, 48 × 40 px artwork and 10 px gap. `.destination-crumbs` owns the border, current location and root-button inset. The Files breadcrumb rules supply the horizontal overflow and chevrons. Check a Project-local folder and its identically named Research attachment. |
| Child list | `.destination-picker .picker-list` owns the flexible 64 px starting allocation, 4 px inset, 7 px radius and internal scroll. Navigate to the last file by keyboard. Confirm that the action stays reachable and the current breadcrumb identifies the physical destination. |
| Live task card | [Shared CSS](../renderer/ui/shared.css) sets `--dialog-width:560px` on `.dialog:has(.task-form)`. Keep the 44 px `windowTask` identity, header and footer rules and peer allocation shared. `.panel.content-card` uses `--panel`, `--surface-frame-width` (1 px), `--line` and `--card-radius` (8 px). In [tasks.css](../renderer/tasks/tasks.css), `.task-preview` uses `--s2` (8 px) vertically and `--task-card-inset` (12 px) horizontally. Change the latter on `.task-form` to move card and disclosure content together. `--task-property-gap` separates the card and first property. Keep `overflow:auto` and the stable gutter on this one body. |
| Title and location | In `tasks.css`, `.task-preview .task-edit-title` uses Body text and one content-sized textarea. `--title-inset` (4 px) supplies horizontal padding, compensating start margin and width. Keep the transparent frame the same width when `:focus` switches to `--focus-ring`. Compare the first character with `.task-heading-text` in ordinary Tasks. The editor's `.task-row-location` keeps a compact folder, underlines the destination on hover and reveals `data-route` on keyboard focus. [task-face.js](../renderer/tasks/task-face.js) supplies the action description and full route. |
| Step management | `.task-step` reserves handle, checkbox, flexible text and removal in that order. Change its column gap (`--s1`, 4 px) separately from the row gap on `.task-preview .task-step-list`. `.task-step .button` uses `--command-compact-min` (24 px). The fine hover media rule changes opacity only outside hover, focus within and drag. Leave controls visible on touch and hybrid devices. `.task-step .task-step-text` owns the content-sized editor and focus border. [Shared task adjustments](#adjust-the-tasks-list) own guide, glyph and target geometry. |
| Authored step lines | [tasks.js](../renderer/tasks/tasks.js) applies `.multiline` to the executing `.task-step-text` in Tasks, desk and expanded Plan. [Shared CSS](../renderer/ui/shared.css) gives it `white-space:pre-wrap` and `overflow-wrap:anywhere`. For a step-only adjustment scope the rule to that span. Keep the stored text literal. |
| Property commands | The **approved T3 exception** is `--task-property-min:32px` on `.task-form`. Change only this value to compare 36 px. `.task-property > .button` owns tracks, 3 px block padding, marks and chevrons. Keep `--type-control` and intrinsic growth. `.task-property-fields` sets the expanded inset and `.task-importance-choices` gives three equal tracks. |

[taskProperties](../renderer/tasks/task-editor.js) supplies only Start date, Due date, importance and description under [49D](tasks-refinement/decisions.md). [taskDates](../renderer/tasks/task-presentation.js) formats the task summary. [Calendar](../renderer/home/calendar-projection.js) projects Due alone. Calendar creation opts into the initial Due disclosure in [taskEditor](../renderer/tasks/task-editor.js). Its value stays empty until entered.

#### Adjust native date and time fields

[dateTimeField](../renderer/ui/field.js) is the reusable 41D owner for Task Start and Due and event Start and End. Change both field types in [shared.css](../renderer/ui/shared.css) together. Keep the label associated with the input and the quiet removal button outside that label.

| Relationship | Owner and check |
| --- | --- |
| Height, inset and value clearance | `.date-time-field` sets `--date-time-height` (36 px from `--command-min`), `--date-time-inset` (4 px from the inside edge), `--date-time-target` (24 px at each end) and `--date-time-gap` (4 px from each target to the value). `.date-time-control input` derives both inline paddings from their sum, including when × is hidden. Retain the native edit area, 4 px block padding and intrinsic growth. |
| Leading picker | `datePicker` and `timePicker` in [icon-names.mjs](../renderer/ui/icon-names.mjs) select Lucide calendar and clock. `.date-time-control > .icon` centers `--icon-command-size` (16 px) over the real transparent `::-webkit-calendar-picker-indicator`. Keep `pointer-events:none` on the glyph. The target follows the shared inset and target size. |
| Trailing removal | `removeFieldValue` selects Lucide x. [elements.js](../renderer/ui/elements.js) maps it to `compact-command`, using `--icon-compact-command-size` (14 px). `.date-time-control .button` uses the same target and derived edge as the picker. For field-only icon trials override the two size variables on `.date-time-field`. Their shared defaults live in [foundations.css](../renderer/ui/foundations.css). Keep targets at least 24 px and within the field. |
| States | `.field` supplies `--field`, `--ink`, `--control-line` and `--control-radius`. `.date-time-control` uses `--muted` at rest, `--accent-text` for an enabled hovered, focused or open picker and a dimmed disabled glyph. The trailing quiet command inherits `--tint` and `--accent-text` on hover, `--focus-ring` for keyboard focus and disabled opacity. Verify both themes. Removal returns focus to the input. |
| Pair tracks | [shared.css](../renderer/ui/shared.css) owns the auto-fit grid and `--related-gap` for both consumers. Task pairs retain their 10.25 em minimum and [tasks.css](../renderer/tasks/tasks.css) still stacks them at ≤440 px. Event pairs use `--date-time-track` on `.date-time-pair`, reserving 6.25 em for the empty segments plus `--date-time-padding` and the control border on both sides. Test the native editor viewport against its inner segment wrapper. A zero input scroll delta can miss clipping. |

Removing a time leaves the date. Removing a date clears and disables its time. Changes remain local until Add or Save. [T3 comparison, controls and evidence](tasks-refinement/t3/README.md) · [Event window](#adjust-the-native-event-window)

Change a value at its listed owner and reopen the same disposable task to compare. [Historical T0 windows](tasks-refinement/t0/README.md) · [Earlier 7.3 measurements](phase-7/implementation-7-3/README.md#renderer-measurements-and-captures) · [Shared window CSS](../renderer/ui/shared.css) · [Task CSS](../renderer/tasks/tasks.css)

### Adjust the document desk

| Relationship | Owner and check |
| --- | --- |
| Full, custom and minimum rail width | In `renderer/workspace/desk.css`, `--full-rail` and the 1100 px media query set the responsive ceiling. `--desk-rail-min` sets the open floor. The measurement element supplies CSS-pixel bounds to `desk.js` for pointer and keyboard input. The separate 170 px document reserve and pane minimum protect the paper. |
| Drag to close and reopen | Set three CSS-pixel values on `.desk-grid` in `renderer/workspace/desk.css`. The open floor is `--desk-rail-min` (170 px). The pointer closes the rail at or below `--desk-rail-collapse` (140 px) and reopens it at or above `--desk-rail-reopen` (160 px). Keep collapse below reopen and reopen at or below the open floor. Between thresholds the rail keeps its current visibility. The same 5 px divider remains available at the closed edge. |
| Keyboard, toggle and saved layouts | On the divider, Left reduces to half width and then closes. Home closes. Right reopens at the saved preference or restores full width when already open. End or a double-click on the open divider resets to responsive full width. Enter or Space on the toggle preserves the preference. Right-click the toggle or press Shift+F10 for Presets while closed. |
| Rail interior and tree | Follow the [sidebar guide](#adjust-the-document-desk-sidebar) for the name, filter, Root row, panel headers, body insets, collision, scrolling and vertical expansion. |
| Tabs, splits and document controls | `.tabs` and `.document-tab` in `desk.css` own strip height, maximum label width and the current face. `splits.js` applies each saved split share. In `document.css`, `.document-tools` wraps its command groups and the 36 em **pane** query gives the path its own line. Reading measure, prose and source type remain under the document mappings. Check a narrow split as well as a single pane. |

The desk previews the drag until release. An open release saves the adjusted width. A closed release saves visibility and retains the starting preference, including the responsive default. Escape and pointer cancellation discard the preview. Narrowing the viewport caps the displayed width. Last File and Presets store the preference in `layout.railWidth` and visibility in `layout.railClosed`. [Desk gesture](../renderer/workspace/desk.js) · [Adjustment checks](phase-7/implementation-7-2/README.md#final-rail-gesture)

### Adjust document continuity

[DD-2A review build](document-desk-refinement/dd-2a/README.md) · [Compare the compiled views](document-desk-refinement/dd-2a/Gallery.html). These are functional constraints. The presentation decisions for DD-2B remain separate.

| Adjustment | Owner and check |
| --- | --- |
| Markdown location and available width | [document.js](../renderer/document/document.js) builds the focusable heading from `.note-path` and `.note-leaf`. In [document.css](../renderer/document/document.css) preserve the zero minimum of the pane column, the leaf's priority and the full title on focus. Check both long and short names at 236 px. |
| Direct controls in short splits | In the same stylesheet adjust `.document-pane` row sizing and `.document-tools` wrapping and scrolling together. Leave the body up to two minimum command heights as a floor, capped at half the available height. Test a 170 × 142.5 px pane at Extra large, including keyboard retry, conflict actions, page and zoom. Keep media actions in [media.js](../renderer/document/media.js). |
| Tab and Close visibility | In [desk.css](../renderer/workspace/desk.css) keep `.tabs` tall enough for the native scrollbar, and the `.pane` row bounded for wrapped keyboard labels. [desk.js](../renderer/workspace/desk.js) measures the whole `.document-tab` in `revealTab`, including the reserved strip inset for the closed rail. Check both panes of a crowded Preset, then scroll away and edit. |
| Returning to a document | Follow `navigate` in [app.js](../renderer/app.js), then `snapshot`, `syncDesk` and `arrange` in the desk. In the viewer, check placement after image load and PDF sizing and before a slower paint completes. Compare tab return with a deliberately earlier named Preset. Check a second view of the same file independently. |

Keep the pane minima in [desk.css](../renderer/workspace/desk.css), the shares in [splits.js](../renderer/workspace/splits.js) and the approved rail allocation unchanged when tuning document controls.

### Adjust the Document Desk sidebar

DD-1 uses the [approved sidebar scope](document-desk-refinement/decisions.md). Product approved [these calibrations](document-desk-refinement/dd-1/approval.md) at `b773c31`, including the constrained scrolling trade-offs. Start in [renderer/workspace/desk.css](../renderer/workspace/desk.css) for the sidebar layout and [desk.js](../renderer/workspace/desk.js) for composition. Compare the same file at full, half and minimum width in [the offline gallery](document-desk-refinement/dd-1/Gallery.html).

| What to adjust | Authoritative source and check |
| --- | --- |
| Workspace name and type | [tree.js](../renderer/workspace/tree.js) creates the desk `h1.type-card` and full title. `showContext` in desk.js supplies `p.context-label`. [shared.css](../renderer/ui/shared.css) maps these to card and metadata typography. Change local role selection at the caller. A shared role change also affects other consumers. Check long Project and Resource names with both Plan markers. |
| Heading placement | In desk.css, `.rail-heading` centers the grid with a 44 px minimum and symmetric compact-command clearance. `.rail-name` wraps up to two lines. The `rail` container at 340 px or less aligns to the start and retains toggle clearance. For the leading trial, temporarily set `justify-items: start` and `padding-inline-start: 0` on the ordinary heading. Remove both after comparison. |
| Navigation and section intervals | `.desk-rail` owns `--rail-inset` (12 px) and `--rail-gap` (10 px). The rail and `.rail-content` use the latter between heading, routes, filter and panel region. `.rail-navigation #routes` owns the 6 px route gap and the narrow rule wraps the same buttons. Keep the existing divider and toggle owners above. |
| Filter geometry and matching | [tree.js](../renderer/workspace/tree.js) owns the search input, accessible name, input handling, temporary disclosure and status. `showContext` inserts that field between navigation and the panel region. Use `.rail-content > .text-input` for local placement and focus clearance. [Shared input styles](../renderer/ui/shared.css) own field padding, minimum and text. Check focus, clearing, no matches and expanded Tasks. |
| Ordinary height and density | `.rail-panels > .panel` and `.rail-panels > .work-panel` set the 0.7 and 0.3 flex bases after the gap. Keep both factors complementary. `--rail-panel-gap` is 12 px in Comfortable and 9 px in Compact. Change this independently of `--rail-gap` and type size. Measure the two frame heights after subtracting their gap. |
| Shared header | Use [panel-header.js](../renderer/ui/panel-header.js), [shared.css](../renderer/ui/shared.css) and the [shared header controls](#adjust-dashboard-panel-headers) below for icon, type, 14 px inset, 6 px top, action offset, 36 px targets, gap and rule. [tree.js](../renderer/workspace/tree.js) and [tasks.js](../renderer/tasks/tasks.js) supply the plus. [rail-panels.js](../renderer/workspace/rail-panels.js) appends the local button in the same action group. |
| Header collision | In desk.css, `.rail-panels .panel-header-row` wraps two nonshrinking groups. `.rail-panels .panel-actions` uses an auto starting margin. Try `margin-inline-start: 0` on the wrapped pair to compare leading alignment, then remove the trial. Resize each side of the [measured transitions](document-desk-refinement/dd-1/README.md#header-fit) and tab through both commands. The measured widths are observations only. |
| Root, tree and list insets | `rootRow` in tree.js uses the shared row, empty disclosure slot, open-folder icon and folder commands. [workspace.css](../renderer/workspace/workspace.css) owns the row, depth, focus, label and Plan marker. Desk CSS keeps the tree margin at `--s2`, reduces inline margins to `--s1` when narrow and removes those below 8em of panel-region width. `.task-list` uses the rail inset. Both bodies start below the shared separator. |
| Short height | `.rail-content` scrolls below the stationary heading once both frames reach their content minima. `.tree-rows` and `.task-list` have size containment and a floor of twice `--command-min` each. One frame can take the remaining space when the other reaches its minimum. The `.one-panel` rule reserves the combined allowance for the single visible list. Check both list scrollbars, long focus labels, lower actions and the return to the filter at 900 × 510 with Extra large text. |
| Local expansion | [rail-panels.js](../renderer/workspace/rail-panels.js) owns the temporary value, hidden sibling, focus and row anchors. The visible frame grows to fill the region when its sibling is hidden. [icon-names.mjs](../renderer/ui/icon-names.mjs) maps the vertical intent pair. Test both directions, deliberate browsing, scope withdrawal, sidebar reopening and a Preset restore. |

### Adjust Project and Resource cards

For **Project status alignment**, edit `.home-section.panel > .section-heading` in [home.css](../renderer/home/home.css). The three tracks are `minmax(max-content, 1fr) minmax(0, max-content) minmax(0, 1fr)`. The first protects Projects, the middle centers the joined status group when space permits, and the last balances the first. The direct `.segmented-controls` child has zero minimum inline size and zero starting margin. Under pressure it scrolls horizontally. The nested Resources heading uses the shared flex layout and trailing disclosure. Check compact and expanded Workspaces with Extra large text.

The shared dashboard derives both tracks from the card budget. Edit `--project-card-growth` or `--resource-card-height` at the layout owner when changing a design height. Inspect Home, a full Project and a full Resource with the same viewport and density. Check both compact rows with Resources closed. [Dashboard geometry](../renderer/ui/shared.css) · [Measured adjustments](phase-6/implementation-6-1/README.md)

| What to adjust | Local edit point |
| --- | --- |
| Project artwork | In the Home card CSS, `--project-art-coverage` sets the right-hand image width and derives the text region. `--project-diagonal-cut` sets the top cut as a fraction of that image. `--project-art-crop` changes the photograph's object position. Inspect the narrow card container rule as well as an expanded four-column row. |
| Project text and gallery | `--project-text-inset` and `--project-text-block` locate title/category text. `--project-column-min` controls when the expanded grid drops a column. `--gallery-clearance` leaves room for focus and the hover face. The gallery gap remains the ordinary spacing step. |
| Resource artwork | `--resource-art-preferred` sets the preferred square side. The strip uses the widest measured name to constrain all four squares together. Home owns `--resource-art-min` and `--resource-art-crop`. Each top, bottom and leading inset is (card height − square side) / 2. Inspect all four names at enlarged text and scroll to the final card at minimum size. |
| Projects / Resources divider | The nested Resource section in Home CSS draws its top edge with `--separator-width` and uses `--related-gap` beneath it. The Project strip's reserved scrollbar clearance stays above the edge. |

Hover changes the inner face. The focus target and reorder slot retain their measured rectangles. The Project reorder code owns pointer pickup, center crossing, neighboring movement and release. Effective Reduced suppresses optional motion while the drag continues to track the pointer. [Card CSS](../renderer/home/home.css) · [Reorder owner](../renderer/home/project-reorder.js)

The category editor previews the production Project card with the same root coverage, diagonal, inset and height values. Its local `.category-preview` rule sets the preview width. Category names and images are edited in Settings → Workspaces → Project categories. Editing a folder default applies to subsequent Project creations. [Project face](../renderer/home/project-card.js) · [Editor](../renderer/home/categories.js) · [Reversible coverage comparison](phase-6/implementation-6-1b/README.md#geometry-and-title-readability)

### Adjust the Tasks list

Start in [renderer/tasks/tasks.css](../renderer/tasks/tasks.css). The [Tasks calibration](tasks-refinement/decisions.md) is approved. [Shared markup](../renderer/tasks/task-face.js) and [executing controls](../renderer/tasks/tasks.js) serve the ordinary panels, desk, Plan and draft. Keep each host's visibility, scrolling and spacing rules local.

| Adjustment | Authoritative path and expected relationship |
|---|---|
| Completion | `--task-check-size` sets the 16 px native parent square. `--task-step-size` sets the 16 px decorative SVG. Change `taskStepOpen` and `taskStepDone` separately in [renderer/ui/icon-names.mjs](../renderer/ui/icon-names.mjs). Both follow checkbox state. `--task-target` inherits the 24 px `--check-target-min` for the two task targets only. Adjust the local variable for a task-only trial. |
| Title and description | `--task-row-inset` 8 + `--task-target` 24 + `--task-row-column-gap` 8 gives the ordinary 40 px title track offset. The first character begins at 41 px including the control frame. `.task-heading-text` receives the spare track. `taskFace.refresh` puts the optional date before the info button. `.task-row-date` caps at 45% on wide rows. `--task-description-gap` is 8 px and `.task-description-toggle` uses the shared 24 px minimum. `descriptionPreview` in `task-face.js` owns the 350 ms hover delay. `.task-description-preview` caps width and height at 24rem/94vw and 10rem/40vh. |
| Importance | `--task-indicator-width`, `--task-indicator-height` and `--task-indicator-radius` give 3 × up to 32 px with 2 px corners. Width and radius are shared with `.task-importance-mark`. In [renderer/ui/themes.css](../renderer/ui/themes.css), edit `--task-indicator-should` and `--task-indicator-must` under Classic Light and Classic Dark. Check `.task-importance-choices > [aria-pressed=true] .task-importance-mark` against its 2 px panel surround. Leave `--priority-must` for overdue text. |
| Checklist | `--task-disclosure-height` is the 28 px minimum on `.task-row-steps > summary`. Its first track centres the shared `discloseClosed` or `discloseOpen` icon. `--task-guide-width` and `--task-guide-color` set the 1 px line and its colour. `--guide-start` centres it on the target. `--task-step-indent` adds 20 px from the parent track start. `--task-step-gap` leaves 8 px after the 24 px child target. Ordinary step text begins at 8 + 20 + 24 + 8 = 60 px. The draft's `.task-step` grid also accommodates its existing handle and removal command. |
| Typography | The ordinary command and live title use `--type-body`. Location, date and summary use `--type-meta`. `.task-step-list .task-step-text` uses `--type-support`. These are the existing 14, 12 and 13 px roles in [themes.css](../renderer/ui/themes.css). Adjust the consumer role assignment for a local change. Global roles affect unrelated surfaces. |
| Collection density | Edit `--task-list-padding` on `.task-list` for Comfortable (6 px) and `:root[data-density="Compact"] .task-list` for Compact (`--s1`, 4 px). `.task-row` uses it through `--task-padding` for both block insets and bar limits. All dashboard and rail Tasks share the value. Outside the list, Plan retains `--list-row-padding` (8/4) and `.task-preview .task-row` retains `--s1`. |
| Hover and sibling lines | `--task-row-hover` mixes 4% ink into transparency on executing rows. `--task-row-separator-width` (1 px) and `--task-row-separator-color` (`--line`) set the full top stroke on `.task-group-rows > .task-row + .task-row` only. Set width to 0 on a live `.task-list` for [the earlier treatment](phase-6/implementation-6-1b/README.md). Inspect an open description and checklist. There is no step or terminal stroke. |
| Group headings and boundaries | `.task-partition > h3` has `--s1` block margins and the section role. `.task-partition + .task-partition` has one top rule (`--separator-width` and `--line`) and `--s2` top padding. Edit the local rule for a Tasks-only change. The header, scroll channel and desk remain independent. |
| In Plan | `[data-task-group="In Plan"] > h3` uses `--accent-text`. Its `.task-group-rows::after` paints `--accent-indicator` at inline start 0 over the entire block including sibling rules. Change `--task-indicator-width` and `--task-indicator-radius` at the shared owner for width and rounding. Leave the inset and title origin alone. The checklist guide has a separate owner. |
| Expanded readable width | `--task-expanded-width` on `.task-list` sets the approved 880 px maximum for `.task-collection[data-presentation="expanded"]` with auto inline margins. Set it temporarily on a live list to 720px or 1040px and remove it to restore. Keep `.task-list.scroll-body` and the panel header full width. [Matched comparisons](tasks-refinement/t2/README.md#expanded-width) |
| Future and Completed | `taskPanel.refresh` in [tasks.js](../renderer/tasks/tasks.js) owns keys, counts and open state. `taskSummary` in [task-face.js](../renderer/tasks/task-face.js) uses `discloseClosed` and `discloseOpen` from [icon-names.mjs](../renderer/ui/icon-names.mjs) for both levels. Edit `.task-partition > summary` for group-only padding (`--s2`) and gap (`--task-row-column-gap`). The separate 28 px minimum belongs to step disclosure. |
| Local fit | Edit the two named `@container task` conditions together in `tasks.css`. They use the row's content box after inset. Below 20rem, put dates on a separate line and retain the trailing command beside the title. Below 10rem, give title and date the full line beneath the controls. Metadata and description regain the leading space. Narrow `.task-step-list` reduces the indent to half the target plus guide width. Leave rail preferences and the 170/140/160 px interaction values alone. |
| Route | `taskRoute` in [task-presentation.js](../renderer/tasks/task-presentation.js) supplies the logical and physical origin, middle abbreviation, unavailable state and full text. `.task-row-location:has(.task-route-prefix)` gives the last segment first claim on width. `.task-route-prefix` shrinks intermediate names. `--task-route-gap` is .25em. `:focus-visible::after` wraps the full route from `title` in execution and `data-route` in Edit. Check a deep attachment with the keyboard and a long final name at minimum width. |

[T1 reversible changes and captures](tasks-refinement/t1/README.md) include a separate 28 px target trial with both 16 px controls unchanged. After adjusting, compare the ordinary row with the compact Plan omissions and an editable step.

### Adjust Planner and the Regular Oath

In [tasks.js](../renderer/tasks/tasks.js), `taskRow` uses `planCollection` for the In Plan group and both executing cards. It passes `showImportance` to `taskFace` and suppresses repeated membership independently of Oath state. [Home Plan](../renderer/plan/plan.js) supplies `planView` at creation and compact replacement. Only `compact` omits dates, descriptions and steps. Decisions 24D and 45.1B replace the earlier compact importance convention with a single collection indicator. Add/Edit and ordinary rows keep per-task importance.

For grouped Open rows, `taskRow` supplies the display owner or `groupedDue` from the actual group key. Adjust date wording in `taskDates` and route compression in `taskRoute`. Leave full labels and navigation context intact. For passive Add to Plan use `planItem` with `candidate` from [picker.js](../renderer/plan/picker.js). `.task-candidate` in [plan.css](../renderer/plan/plan.css) positions the existing `taskIndicator`, `taskHeading` and `renderTaskRoute` inside one selection button. Make, Review, Planner and history retain their separate projections.

For Earlier and Later entries, adjust `.plan-summary` padding and grid gap, `.plan-browse` for the one-line note and `.plan-summary-meta` for date and time. The trailing tools occupy their own column. `.plan-column > h3` centers all three headings. The column shares, minimum widths and responsive rule remain on `.plan-columns`. [Plan layout](../renderer/plan/plan.css) · [Summary construction](../renderer/plan/plan-browser.js) · [Matched captures](phase-6/implementation-6-3c/final-presentation/README.md)

| What to adjust | Local edit point and check |
| --- | --- |
| Planner envelope | The working-window envelope for `.dialog:has(.planner-body)` sets the 760 × 650 px design size. The shared viewport limits, stationary edges and their separators still apply. Open multiple Plan cards and test the single scrolling body at enlarged text. [Working windows](../renderer/ui/shared.css) |
| Plan cards and item rows | On `.plan-card`, edit `--plan-card-inset` for padding, `--plan-card-gap` for vertical spacing and `--plan-item-inset` for the 8 px gap after the rail. `.plan-card-items:not(:empty)` uses one inline-start border with `--accent-indicator` and `--task-indicator-width` from [tasks.css](../renderer/tasks/tasks.css). This replaces `--plan-item-rail`. Compact uses the panel's inset. `.plan-card-tools` aligns time and icons to the trailing edge with 28 px quiet controls at ordinary density. Inspect Planner, compact and expanded Home, Make and Review together. [Plan styles](../renderer/plan/plan.css) · [Card anatomy](../renderer/plan/plan-card.js) |
| Editable note and actions | Dated Planner uses the shared labeled textarea with a 78 px minimum and vertical resizing. Planner remembers a resized height per card for the visit. The older daily editor retains its 56 px initial height and 48–180 px range. `.plan-add` takes the available width. `.plan-finish` centers the separate quiet action. [Planner](../renderer/plan/planner.js) · [Styles](../renderer/plan/plan.css) |
| Expanded Home date browser | In `.plan-columns`, set `--plan-center-share` (2.3fr), `--plan-side-share` (1fr for both sides), `--plan-column-gap` (12 px at ordinary density), `--plan-center-min` (270 px) and `--plan-side-min` (145 px). The 41rem Plan container rule puts the selected day above the two side lists when space is limited. Check long records, keyboard access, enlarged text and three independent scroll positions. [Column styles](../renderer/plan/plan.css) · [Date browser](../renderer/plan/plan-browser.js) |
| Picker path | `.plan-picker-path` owns the gap, scrolling and current-folder styling. The shared icon catalogue maps `windowPlanPicker` and `pathSeparator`. Use a nested folder, traverse its ancestors by keyboard and inspect Review selected across modes. [Picker](../renderer/plan/picker.js) · [Semantic icons](../renderer/ui/elements.js) |
| Date navigation | The Planner footer grid gives equal space to the sides of the centered date group. Its 30 em container rule moves New Plan to a separate trailing row at limited width. Check keyboard navigation and a visible footer with long card contents. [Footer layout](../renderer/plan/plan.css) |
| Oath window and status | The Oath form owns its 640 px window width. `.oath-review` spaces the four sections and `.oath-terms` aligns their headings. Adjust the declaration inset and tint on `.oath-pledge`, the scroll emblem's clearance and separator on `.oath-seal`, and the italic Baskervville type on `.oath-pledge p`. The active bar button uses shared accent roles. `.oath-due` owns the separate bounded notice. Inspect both themes, the one-minute countdown and continued Fulfilled state. [Oath styles](../renderer/oath/oath.css) · [Window and bar controls](../renderer/oath/oath.js) |

For a dashboard-height trial, use the Project growth or Resource height adjustment below. Restore the value before comparing column proportions or the desk. Product approved the 376 / 460 px reference defaults. The taller 400 / 484 px comparison was a reversible trial. [Phase 6.3c captures and reversible measurements](phase-6/implementation-6-3c/README.md#dashboard-calibration) · [Approved lifecycle verification](phase-6/implementation-6-3b/README.md)

### Adjust the Phase 5.1 dashboard

The following adjustment values are in CSS pixels. Edit the card inputs at the root of [shared.css](../renderer/ui/shared.css). The same file owns the derived rows in `.dashboard-panels`. The real consumers and the checks for undoing each edit are in the [renderer review](phase-5/implementation-5-1/README.md).

| To change | Edit | Expected result |
| --- | --- | --- |
| Project height | Set `--project-card-growth` relative to the 138 px reference. Start at `0px`. | A `12px` edit produces 150 px cards. Two rows can use the added height when Resources is hidden. Each dashboard track gains 24 px in either disclosure state. |
| Resource height | Change `--resource-card-height` from 118 px. | At 130 px, each track gains 12 px. A 90 px square has 20 px on its top, bottom and leading edges. Files gains 24 px in the ordinary two-track layout. |
| Preferred square | Change `--resource-art-preferred` from 90 px. | The actual square, derived inset and label region update together. The strip gives the complete label its natural width. At the 48 px art minimum the strip can scroll. Dashboard heights stay steady. [Card layout](../renderer/home/home.css) |
| Shared height and hierarchy | Edit the 204 px chrome allowance in `--bottom-row`, or the 84 px difference in `--top-row`. Within 36 em of dashboard width, `--wrapped-header-room` adds one header minimum plus one spacing step. | Editing the allowance moves both tracks equally. Editing the difference changes the upper track. The 1000/700 px grid rules and [workspace grid placements](../renderer/workspace/workspace.css) allocate their spans from the same pair. |
| Protected clearances | Use the [panel-header controls](#adjust-dashboard-panel-headers), collection and card gaps, and `--panel-gap`. The Home strips reserve `--strip-scroll-clearance` for their own scrollbar. | Filtering an overflowing row to an empty one keeps the next section in place. Check both densities and both Resources states. |
| Navigation and search | Set `--dashboard-nav-align` to `end`, `center` or `start`. The route group takes its widest label. Edit `.dashboard-context input` for the surface and `--dashboard-search-min` for height. | All full dashboards share alignment. Search and panel edges coincide. The document rail keeps its own arrangement. |
| Idle bar | Edit `--bar-height`, `--bar-target`, `--bar-glyph` and `--bar-gap` independently. Initial values are 45, 36, 24 and 8 px. Choose each action icon in [icon-names.mjs](../renderer/ui/icon-names.mjs). | Height is a minimum. Targets can wrap onto further rows and the viewport gives the footer its actual height. Try the controls with a keyboard and read their accessible names. |

In DevTools, a temporary root override such as `document.documentElement.style.setProperty('--resource-card-height','130px')` reaches all three full dashboards. Remove that property with `document.documentElement.style.removeProperty('--resource-card-height')` to restore the baseline. Repeat with Resources hidden and resize the desk rail to check the scope. [Before/after measurements](phase-5/implementation-5-1/results.json)

### Adjust dashboard panel headers

All six main headings use the same source. The root values below are CSS pixels at the current calibration. An edit on the root reaches all three dashboards and the Files and Tasks headers in the document sidebar. An override on one mounted panel provides a local trial. [Header styles and root values](../renderer/ui/shared.css) · [Construction](../renderer/ui/panel-header.js)

| What to adjust | Source value or operation | What to measure |
| --- | --- | --- |
| Identity and hit area | In `icon-names.mjs`, edit the relevant panel intent. `--panel-identity-icon-size` sets the 18 px glyph independently of the scalable panel title. A trailing button uses the ordinary 36 px command floor. | Compare the decorated heading, the native button target and its accessible name independently. [Catalogue assignments](../renderer/ui/icon-names.mjs) |
| Trailing actions | In [shared.css](../renderer/ui/shared.css), `--panel-action-gap` sets the 0 px separation between button boxes. `--panel-action-edge-offset` derives 8 px from the 14 px inset minus the 6 px top clearance. The negative inline-end margin on `.panel-actions` leaves 6 px inside the frame. | Change the action gap independently of the 8 px identity gap. Check a creation and expansion pair, then the collapse control and a stacked header. |
| Alignment and collision | `--panel-inset` is 14 px, `--panel-header-top` is 6 px, `--panel-header-min` is 36 px and `--panel-header-gap` starts at 8 px. The second row uses the existing 4 px spacing step. | Scroll Calendar away from today. Resize its panel or increase text size. The center stays on the header midpoint and drops intact below the first row when needed. Tasks and Files use just the two edges. |
| Rule thickness | `--panel-rule-thickness`, initially the 1 px separator primitive | Change to `4px`. The rule grows 3 px and the body gives up that space. |
| Rule length | `--panel-rule-inset`, initially 14 px from the inside of each frame edge | Change to `28px`. Each endpoint moves inward 14 px. Header controls stay on their original edges. |
| Clearance above and below | `--panel-rule-above` and `--panel-rule-below`, initially 4 px each | Try `12px` above, then restore and try `15px` below. Measure row-to-line and line-to-body separately. |
| Available operations | Supply a labeled `panelCreate` button and its real callback. For Files, use the existing `menuTrigger` and `menu`. The optional `expand` callback enables the shared expand or collapse action after creation. | Inspect keyboard focus and the actual destination. The current compact consumers withhold unsupported commands. [Command matrix and gates](phase-5/implementation-5-2/README.md) |

For example, set `document.documentElement.style.setProperty('--panel-rule-inset','28px')` in DevTools, then use `removeProperty('--panel-rule-inset')` on the same style to restore the baseline. Compare the Files browser, a Task row and an open Task window. The existing lower-track allowance already includes the header. Inspect the measured body position before editing dashboard sizing. [Reversible renderer trials](phase-5/implementation-5-2/results.json)

### Adjust dashboard Files

Edit `.folder-browser` in `renderer/workspace/workspace.css` to change both Project and Resource. For a reversible trial, select the mounted `.folder-browser` in DevTools, set a custom property on that element, then remove the declaration. Shared dashboard tracks, the main panel header and the desk rail have their own owners. [Explorer CSS](../renderer/workspace/workspace.css) · [Workspace layout](../renderer/workspace/workspace.js) · [Measured adjustments on both dashboards](files-refinement/f2/adjustments.json)

| Adjustment | Where it takes effect |
| --- | --- |
| Explorer envelope | `--files-inline-inset` references `--panel-rule-inset` so both outside edges align with the main rule. `--files-bottom-inset` references `--panel-inset`. Both measure 14 px inside the 1 px frame at the current settings. |
| Pane proportions | `--files-compact-tree-share:calc(100% / 3)` sets the approved compact Project and Resource reference. `--files-tree-share` sets the expanded tree (25%). `--files-preview-share` sets the expanded preview (32%). Contents receives the balance. |
| Responsive minima | `--files-tree-min-em`, `--files-list-min-em` and `--files-preview-min-em` set the 12 / 19 / 13 em floors. The computed `--files-contents-min` also reserves the Name floor, two dates, inter-column gaps, pane insets, divider and measured list gutter. `layoutPanes()` compares the actual inset width to those minima. Nudge the viewport after changing a minimum in DevTools. Below the final floor the table scrolls horizontally. |
| Pane boundaries and internal padding | `--files-divider-width` and `--files-divider-color` paint the boundaries between regions. `--files-pane-inset` controls the 8 px inline clearance for pane headings and the table. The dashboard dividers are visual. The desk divider owns its drag and keyboard behavior. |
| Aligned heading rule | `--files-heading-rule-width` and `--files-heading-rule-color` set the stroke. `--files-heading-rule-above` and `--files-heading-rule-below` set the two clearances. Defaults are the 1 px separator, theme line and 4 px on each side. Each pane paints its section at the bottom of the intrinsic heading track. |
| Relative route | `--files-crumb-gap` and `--files-crumb-padding` set the 4 px between pieces and 2 px on each side of a command. The scoped `.folder-crumbs [aria-current]` rule gives only the current location semibold emphasis. `pathSeparator` owns the Lucide drawing. Destination pickers retain their own framed style and padding. |
| Columns and dates | `--files-heading-font` references `--type-support`. The muted sort headings use `sortAscending` and `sortDescending`. `--files-date-width` sets each bounded date column (10 × the metadata size reference, 120 px at Standard). `--files-name-min` sets the 6 em Name-column floor including its glyph. `--files-column-gap` controls the two 4 px gaps. Edit the single `.file-columns,.file-row` template for both. The local timestamp formatter is at the top of `workspace.js`. |
| Contents rows | `--files-row-padding` defaults to `--list-row-padding`. The `.file-row` minimum derives from one line plus the existing vertical insets and rule. `.file-name` owns its icon gap and keyboard-only wrapping. The common object glyph role sets the 17 px drawing. `--files-row-rule-width` and `--files-row-rule-color` set the faint individual rules. |
| Hover, selection and focus | `--files-row-hover` and `--files-row-selected` inherit the approved neutral hover and current-state paints from `--tree-hover` and `--tree-current`. Their defaults are shared by `.folder-browser,.tree-rows`. Override the row properties to adjust only contents. `--files-row-radius` references the control radius. The shared focus-visible rule draws a 2 px outline. Tree guide width and colour remain with `.tree-rows`. |
| Preview | `.file-preview-heading` shares the identity band's minimum and inline inset. Its span owns ellipsis and its local focus-visible overlay wraps the complete filename. `--files-preview-block-padding` and `--files-preview-inline-padding` set the inline reader's 8 / 12 px body insets. The body scrolls independently. `main/file-preview.cjs` bounds reads. The existing expansion host supplies the preview's half-duration fade. |

Check the long filename, both date headings and the last relative breadcrumb at all three arrangements. Tab through the sort buttons with Extra large text and compare the panel with preview enabled and hidden. [F2 screenshots and dimensions](files-refinement/f2/README.md) · [Preview heading and reader](../renderer/workspace/file-preview.js) · [File-family and label rules](../renderer/workspace/tree-identity.js)

**Plan relevance indicators.** In `renderer/workspace/workspace.css`, edit the shared `.folder-browser,.desk-rail` declaration. `--files-plan-icon-size` is the direct glyph width and height (16 px). `--files-plan-dot-size` is the indirect dot diameter (7 px). `--files-plan-gap` is the leading clearance (4 px via `--s1`). `--files-plan-end-inset` is the trailing clearance inside the row's existing padding (0 px). The root and tree append the mark after the label. The reorder handle keeps its outer position. The contents row places the mark at the end of Created while preserving both column starts. Test an enlarged icon against the full timestamp. [Explorer CSS](../renderer/workspace/workspace.css) · [Measured adjustments](files-refinement/f3/visual.json)

To change the drawing, edit the existing `panelPlan` assignment in `renderer/ui/icon-names.mjs`. Its consumers share that selection, including Workspaces. The direct colour uses `--accent-text` and the dot uses `--accent-indicator`. Check a directly planned note, an unfinished task's note, their parent and an unrelated sibling in both Classic themes. [Semantic assignment](../renderer/ui/icon-names.mjs) · [Production gallery](files-refinement/f3/README.md)

### Adjust working windows

Start at **Working-window envelopes** in shared CSS. An omitted `--dialog-height` means content-driven. Set a height on the individual body selector when changing filters, tabs or folders should preserve working space. The native form keeps its header and action group visible while the body or a feature pane scrolls. [Shared CSS](../renderer/ui/shared.css) · [Native form and footer allocator](../renderer/ui/dialog.js)

| What to change | Edit and verify |
| --- | --- |
| Identity | Choose the semantic `symbol` in the feature. Choose its official name in the [mapping](../renderer/ui/icon-names.mjs). In [shared.css](../renderer/ui/shared.css), `--dialog-identity-icon-size` is 44 px, `--dialog-identity-gap` 12 px and `--dialog-subtitle-gap` 4 px. The header uses the window, support and metadata type roles. The close target has its own 28 px minimum. Check a short title, a title with a date and Statistics with its filters. |
| Line length | `--dialog-inline-inset` is 16 px from the inside of the frame on both sides. The header rule and footer border span that entire width, even with one short action. Try 28 px on the dialog. Both ends move 12 px and its outer width stays put. |
| Header and footer edges | Each of `--dialog-header-rule-` and `--dialog-footer-rule-` has three suffixes, `thickness`, `above` and `below`. Both start with a 1 px stroke and 16 px Comfortable or 12 px Compact on either side. Edit the one property for the desired edge. Measure header-to-rule, rule-to-body, body/error-to-footer and footer-rule-to-buttons. Panel and row rules have their own owners. |
| Content-driven dimensions | The ordinary width is 415 px for Name and short confirmations. The wide fallback is 680 px. Named widths include Task 560, Report 720, report workspace chooser 740 and Statistics 980. Omit a height for intrinsic growth. Add report entries and inspect its footer at the cap. Statistics has a scrolling region under its filters and no footer. |
| Allocated dimensions | Edit the matching `.dialog:has(…)` rule. Inbox starts at 980 × 700, Quick Add at 560 × 427 and Settings at 980 × 780. The path-picker fallback is 560 × 554. The destination picker requests a 680 px height, and task and capture locations also request a 680 px width. Dated Planner uses 760 × 650 px and its item picker uses a 680 px design height. The legacy daily Plan uses a 554 px height and its historical window sizes to content. Resize the selected consumer and change its contents. |
| Viewport and scrolling | `--dialog-viewport-inline-gap` is 16 px per side and `--dialog-viewport-block-gap` is 24 px per side. The ordinary height cap is the smallest of 900 px, 85% of the viewport and viewport height less both gaps. The Plan family retains its own 680 px cap. Adjust inner pane layout in the feature CSS. Check close, keyboard access, error visibility and the last action at constrained height and enlarged text. |
| Footer hierarchy | Supply `leadingControl`, `footerControls` or `actions` when they have real operations. Use the existing action appearance and primary flags. A single action stays intrinsic. The peer allocator chooses equal widths, intrinsic widths or wrapped rows as available space changes. [Button adjustment guide](#adjust-buttons) |

For a reversible trial, open Inbox and run `document.documentElement.style.setProperty('--dialog-header-rule-below','22px')` in DevTools. Restore with `document.documentElement.style.removeProperty('--dialog-header-rule-below')`. To try another Inbox height, set `--dialog-height` on the open dialog itself, then remove that property. Compare both edges and an underlying dashboard panel rule before and after. [Real renderer trials and geometry](phase-5/implementation-5-3/README.md#adjustment-trials)

### Other shared adjustments

Choose the smallest scope that covers the intended consumers. A global edit can affect every screen, a component-family edit follows one kind of control across screens, and a feature edit applies to its own composition. After editing an owner, inspect another consumer and a compact or dark case where relevant. The [Phase 1 captures](baselines/0.4.0-internal.1/README.md#screenshot-inventory) provide comparison points.

| Adjustment and scope | Current edit path | Proposed ownership where incomplete |
|---|---|---|
| Theme, surfaces and accent (global, COL-01–10) | Edit the named theme block in [themes.css](../renderer/ui/themes.css). Classic Light uses the initial root values. The later scheme/accent selectors override interactive roles only. Use the [catalog](../contracts/preferences.cjs) for identity, intrinsic scheme and availability. | Inspect Classic and Forest in the lab, then run the contrast matrix and open the same real screen. [Refined Phase 4A evidence](phase-4a/2026-11-29-final/README.md). |
| Typography and spacing (global) | [Typography edit paths](#adjust-typography) and [spacing edit paths](#adjust-spacing-and-sizing). | Compare both densities and all three text sizes. |
| Command dimensions · SPACE-03 | Edit the ordinary or compact minimum and the matching padding in [shared.css](../renderer/ui/shared.css). Check the short and multiline controls in the lab. | The dialog footer specializes inline padding. |
| Boundary dimensions · BORDER-01–07 | Adjust the named family at its [authoritative edit point](#adjust-boundary-geometry). | Full-dashboard and rail panels have independent owners. |
| Dashboard header alignment · SPACE-02 | Use the [panel-header adjustment paths](#adjust-dashboard-panel-headers). | [The rail](#adjust-the-document-desk-sidebar) retains the 12 px outer and Tasks list insets. The shared header owns its inset. |
| Modal separator spacing · SPACE-02 | Edit the header or footer rule's individual clearance in the [working-window guide](#adjust-working-windows). | Each window has its own size entry. Features own their internal panes and workflows. |
| Dashboard allocation · SPACE-04/07 | Adjust the common canvas and responsive tracks in [shared.css](../renderer/ui/shared.css). | Home and workspaces own spans within the shared tracks. |

### Adjust spacing and sizing

The [closure fixture](phase-4c/closure/README.md#repeat-the-focused-review) exercises the panel-inset owner and both active list-row mappings, checks their independent consumers and restores each declaration.

Values below are CSS pixels. Density pairs list Comfortable first. The common edit points live in [shared.css](../renderer/ui/shared.css) unless a different owner is listed.

| To adjust | Edit | What should move |
|---|---|---|
| Foundation scale | [foundations.css](../renderer/ui/foundations.css), `--s1` through `--s7` | All consumers of that step. The before-migration [declaration and consumer index](phase-4c/README.md) is historical. Search current references before editing. |
| Peer actions, label/field, related items, group separation | `--action-gap` (8/6), `--field-label-gap` (8), `--related-gap` (12/8), `--form-group-gap` (16/12) | Peer commands, labels, ordinary field lists or form groups respectively. A command's icon/text gap is independent. |
| List density | `--list-row-padding` (8/4) | Tasks, history, Plan list entries, Inbox and file rows. Single-line selectable file and Inbox rows preserve their existing target floor. Features own inline padding and metadata. |
| Controls | `--command-min`, `--command-compact-min`, `.button`, `.compact-command`, `.dialog-actions > .button`, and the native field rule | Inspect actual rendered targets and multiline growth. Content actions use their body-text height and wrapping. The checkbox label has its own `--check-target-min`. |
| Full panels | `--panel-inset`, `--panel-header-top`, `--panel-header-min` and the four `--panel-rule-*` values | Equivalent dashboard titles align on the first row. Wrapped controls use body room inside their panel. Files keeps a full-width explorer below the inset rule. |
| Modal | `--dialog-inline-inset`, `--dialog-header-rule-*`, `--dialog-footer-rule-*` | Measure both sides from the rendered line. Use the visible body or error region as the adjacent edge. |
| Dashboard header rhythm | `--cover-nav-gap` (12), `--nav-title-gap` (14), `--title-subtitle-gap` (4), `--title-search-gap` (14) | Each adjacent pair has its own owner. These values apply in either density. |
| Title and search allocation | `--dashboard-title-min` (54), `--dashboard-search-min` (44), `.dashboard-heading`, `.dashboard-context` | Title allocation includes at least one supporting-text line at the current preference. Search shares the row minimum with its input. Contents may wrap. |
| Search→panel and both panel gaps | `--panel-gap` (12/9) | Change **one value** to move all three distances. Workspace summary rows inherit it. |
| Entire dashboard panel region | The card dimensions feed `--bottom-row` and `--top-row` in `.dashboard-panels`. Use the [Phase 5.1 adjustments](#adjust-the-phase-51-dashboard). | All three dashboards receive the same outer tracks. Home and Workspace assign their contents to those tracks. |
| Desk | [desk.css](../renderer/workspace/desk.css) and [splits.js](../renderer/workspace/splits.js) | Rail inset 12, local panel interval, pane minima and saved resize are independent of dashboard changes. |

Use the root Compact mapping for a density decision. A future approved aesthetic theme exception should override the specific semantic relationship on its concrete theme selector, including density when applicable. Record its scope and measurements in the registry. Check the Spacing specimen, the matching production consumer and an unrelated equal-valued interval. [Reversible edits and measured bounds](phase-4c/implementation/README.md)

### Adjust typography

1. For a family or primitive size, use [foundations.css](../renderer/ui/foundations.css). The seven sizes are 12, 13, 14, 16, 18, 22 and 26 px at Standard. The panel title uses `--size-18: calc(18rem / 15)`. At the 15/17/19 px preference roots it measures 18/20.4/22.8 px. Its `--type-panel` role uses the title weight and display family with 1.25 leading. Card titles retain `--size-16`.
2. For a shared UI role, edit its **font shorthand** in the first root block of [themes.css](../renderer/ui/themes.css). Its three parts are weight, size/unitless leading, and family. For example, edit `--type-panel` to alter dashboard and rail titles. Edit `--type-card` separately for collection and report cards. The Forest selector supplies candidate-specific family and weight aliases. Override a role in a named theme block for a deliberate theme departure. The shared tracking default is `--type-tracking`.
3. Use the semantic selectors in [shared.css](../renderer/ui/shared.css). A command built by `button` gets control typography. A button opening an item can use `appearance:'quiet', variant:'type-body'`. Its containing feature owns wrapping, alignment and available width. Captions and input values already have separate mappings.
4. For **documents**, edit `--doc-base` or its derived roles in [document.css](../renderer/document/document.css). For a different prose family set `--prose-family` in the theme. Reading width has its own property. Keep PDF transforms, math and syntax rules local.
5. Restart the lab, open **Foundations → Typography**, and inspect all three text sizes. Confirm the same role on a real screen. The [review commands and adjustment results](phase-4b/implementation/README.md) cover independent panel/card edits and restoration in both consumers.

### Adjust wrapping and truncation

Use the shared command, navigation and segmented-control rules in [shared.css](../renderer/ui/shared.css). A short standalone count label can use `.label-nowrap`. The segmented group sizes each choice to its label and can scroll horizontally within a narrow parent. Body buttons, picker results and menu items wrap at spaces and may break an overlong unbroken string. For an essential filename displayed with ellipsis, preserve keyboard disclosure of the full value.

For the checkbox and multiline title, edit the shared `.task-row-title` group in [tasks.css](../renderer/tasks/tasks.css) and its [taskRow factory](../renderer/tasks/tasks.js). For fixed Resource labels, edit the track, image and caption constraints together in [home.css](../renderer/home/home.css). Project names use the wrapping caption. Verify with a long task, a single long word and all three text sizes. [Production checks and screenshots](phase-4b/implementation/README.md#final-wrapping-refinement)

### Adjust a theme or accent

From `Itacan/`, run `npm run design-lab`. Choose the theme and **Theme default** first. For the outer canvas, panel or nested card, change `--paper`, `--panel` or `--card` in that identity's block. Fields, floating windows and menus use `--field`, `--floating` and `--menu`. Use `--line` for subtle separators and `--control-line` for required field boundaries.

Change the theme's default action and its hover fill together with `--on-accent`. Set interactive text and indicator colours independently. To change a named override, edit its scheme/accent selector. Keep destructive, feedback, priority, focus, chart and heat colours in the theme. Run `npm run test:design-lab` for the full measured matrix. Check an actual Home and modal as well as the specimens. Record any product-approved value or exception in the [registry](ui-conventions.md#approved-colour-conventions).

### Adjust Calendar and Progress

| Adjustment | Owner and check |
| --- | --- |
| Agenda row size | [event-agenda.css](../renderer/home/event-agenda.css) owns the local rules below. `--agenda-row-padding` follows `--list-row-padding`. The quiet row uses body line height, vertical padding and the existing compact command minimum. CAL-3 approval retains the derived 36.30 px Comfortable and 28.30 px Compact measurements at Standard (14 px title and 13 px status). Keep these heights derived. |
| Time and entity lanes | `--agenda-time-width` is 6ch for tabular HH:mm, All day or a dash. `--agenda-column-gap` uses the 8 px step. The local `.agenda-entry,.calendar-menu` rule sizes the existing panel intents with `--icon-object-size` (17 px). Change this scoped assignment to try another size. Keep the header identity unchanged. |
| Title and status | [entryButton](../renderer/home/event-agenda.js) selects `type-body` and `type-support`. Their font roles live in [shared.css](../renderer/ui/shared.css). Keep the title in the flexible third track with ellipsis. `.agenda-state` aligns the final track to the end. Verify Never activated, a clipped title, keyboard inspection and focus return. Use the existing muted, accent-text and priority-must colours. |
| Headings and separators | `--agenda-day-clearance` follows `--related-gap` above and below the sticky heading and at group end. `.agenda-day + .agenda-day` uses the shared separator width and line colour. Keep `scroll-margin-block-start` on focused rows consistent with heading clearance. Check [relative headings](../renderer/home/agenda-dates.js) at month and year boundaries. |
| Compact and expanded width | Compact uses its full dashboard track inside the protected inset. `--agenda-expanded-width` in [event-agenda.css](../renderer/home/event-agenda.css) caps expanded day groups at 720 px. [month-navigator.css](../renderer/home/month-navigator.css) adds only the measured `--agenda-scrollbar` to that limit for the scroller. The full-width header and combined group remain independent. Trial a shorter length or `none` for full available width, then restore 720 px. Check [defaultPosition and restoreAnchor](../renderer/home/event-agenda.js) through a reversal. |
| Constrained Agenda | Below or at 320 px of list width the local container rule reduces the gap to the 4 px step and drops row side padding. The shared [expansion stylesheet](../renderer/ui/panel-expansion.css) lets the strip scroll while keeping both actions visible. [panelHeader](../renderer/ui/panel-header.js) moves Back to today intact when the sides collide. Check 400 px at Extra large with both densities. |
| Creation and routing | [calendar.js](../renderer/home/calendar.js) supplies the actions, order and existing semantic intents to [menu](../renderer/ui/menu.js). The plus precedes expand. Use the [ordinary Electron check](../test/calendar-agenda.desktop.mjs) with an Oath as well as an unrestricted library. |
| Month size and date spacing · CAL-4 approved | [month-navigator.css](../renderer/home/month-navigator.css) owns the local rules. On `.calendar-content`, `--month-cell` takes the larger of `--command-min` and 2.25rem. `--month-gap` uses `--s1`. The navigator width is seven cells plus six gaps, bounded by the available space. The date rows use the same height and the grid reserves six rows. Trial 44px cells at Standard and clear the override. Check a four-week February and a six-week month. |
| Month type and actions | [month-navigator.js](../renderer/home/month-navigator.js) assigns `type-section` to the heading and `type-meta` to the weekday row. The disclosure uses `--type-section` and dates use `--type-body`. Adjust the feature selectors locally. The previous and next [quiet commands](../renderer/ui/elements.js) reuse the [Lucide period intents](../renderer/ui/icon-names.mjs). `.month-bar .button:not(.month-disclosure)` uses `--command-min` for each target with `--s1` padding. |
| Date states and dot | `.month-date[aria-current=date].quiet` uses the accent indicator outline and accent text. The viewed date takes the shared primary fill, including when both dates coincide. Preserve the inset `:focus-visible` ring. `--month-dot` controls both dimensions and label clearance. The occupied pseudo-element sits `--s1` from the bottom and uses muted or on-accent ink. Test Today, viewed, focused and empty separately. |
| Combined placement and divider | On `.calendar-content`, `justify-content:center` balances spare width. Trial `start`, then clear it. `--calendar-space` uses `--s5` on both sides of `.calendar-divider`. Its `--calendar-rule-width` comes from `--separator-width` and its color from `--line`. The stacked row gap is `--s2`. |
| Stacking and disclosure | [fit and arrange](../renderer/home/month-navigator.js) compare measured content with the navigator, both gaps, rule, scrollbar and 22 times the actual body font size. Adjust that last allowance to change minimum readable Agenda space. The local `opened` flag starts false. `[data-stacked]` places the month above the list. Its 50% height ceiling, sticky bar and overflow are in the same stylesheet. Test both sides of the measured threshold, keyboard focus and repeated widening. [Renderer checks](../test/calendar-month.desktop.mjs) · [Trial results](calendar-refinement/cal-4/README.md) |
| Rolling square grid | In [heatmap.css](../renderer/progress/heatmap.css), set `--progress-square-max` (68 px), gap (8 px), radius (6 px), `--progress-grid-align` (center), `--progress-summary-clearance` or `--progress-today-stroke` (2 px). The actual square fits the available width and height in [the plot](../renderer/progress/progress.css). Keep the 5 × 6 mapping intact. For a reversible trial, use a 31 px maximum, 3 px gap and 9 px radius and restore them together. |
| Annual width and square limits | In [heatmap.css](../renderer/progress/heatmap.css), `.heatmap[data-period="annual"]` fills the plot and supplies its inline size. Its direct-child `--square-side` calculation starts with `100cqi` (the plot’s content width), subtracts the weekday lane, label gap and inter-column gaps, then divides by the actual week-column count. For a smaller centered plot, set `--annual-square-max` to a length such as `20px`. Restore `none` for full width. `--annual-square-min` sets the 9 px floor. |
| Annual alignment and gaps | In the same annual selector, `justify-content: safe center` centers the weekday lane, month labels and days together. When the grid overflows it starts at the scroll origin. `--annual-square-gap` sets both row and column gaps (1 px). `--weekday-width` and `--label-gap` control the weekday lane separately. |
| Report-list clearance | In [progress.css](../renderer/progress/progress.css), `.progress-body[data-presentation="annual"]` uses `gap:var(--s4)` for the 16 px clearance from the annual plot box to the report list. The plot’s own block padding is inside that box. The first grid row takes the plot’s natural height and the second gives remaining space to `.progress-reports`, which scrolls independently. [Three-dashboard measurements and screenshots](annual-progress/README.md) |
| Dashboard height, accent and intensity | Keep the approved dashboard reference tracks at their shared owner. The today stroke takes `--accent-indicator` and overlays the semantic cell fill. For heat levels change the applicable Classic theme base and weights as described below. |

[Renderer measurements, captures and adjustment trial](phase-6/implementation-6-2/README.md)

### Adjust Settings, History and Statistics

The Settings reference values live together on `.dialog:has(.settings-panel)`. They inherit the shared window ceiling and focus treatment. At 1200 × 850, the ceiling gives a 980 × 722.5 px window. [Settings CSS](../renderer/settings/settings.css) · [Measured adjustments](phase-7/implementation-7-6/results.json)

| Adjustment | Edit point and effect |
| --- | --- |
| Window and sidebar | `--dialog-width` and `--dialog-height` request 980 × 780 px. `--settings-sidebar` requests 190 px. Its track caps at 32% of available width. The vertical divider uses the shared separator width. |
| Page and sections | `--settings-page-inset` starts at 24 px and narrows with the viewport. `--settings-section-gap` follows the density-dependent form group gap, 16/12 px. The sidebar and page scroll independently. |
| Setting rows | `--settings-row-padding` starts at 8 px above and below each row. `--settings-row-gap` follows the related gap, 12/8 px. Native selects request 11.6 rem. At or below a 25 em page width, controls move beneath their labels. History uses the same page and row clearance. |
| Statistics | The `.dialog:has(.statistics)` rule requests 980 × 680 px. Its workspace and range toolbar stays above the scrolling metric grid. The existing 720 px Statistics container rule controls the change to one column. [Statistics CSS](../renderer/progress/progress.css) |

For a reversible trial, set properties on the open Settings dialog in DevTools, then remove those inline properties. The renderer review changed the window to 840 × 620, sidebar to 150, page inset to 16, section gap to 25, row padding to 11 and row gap to 18 px. Removing them restored the original rectangles. [Trial and screenshots](phase-7/implementation-7-6/README.md#measurements)

### Adjust Progress Reports

The approved reference is 720 px wide, with 36 px square artwork, 16 px card inset, 12/8 px Comfortable/Compact inter-card gap, 60 px starting reflection height and 5 px event-row vertical padding. Set `--report-date-font` on `.dialog:has(.report-body)` to adjust the right-aligned date independently for editing and viewing. Its default is the theme’s card role, measured at 16 px/700 for Classic Standard. [Reversible date trial](phase-7/implementation-7-5/refinement/results.json)

Edit the report-scoped properties on `.dialog:has(.report-body)` in [Progress CSS](../renderer/progress/progress.css). Editor and viewer share the following controls.

| Adjustment | Owner and effect |
| --- | --- |
| Window width and height | `--dialog-width` starts at 720 px. Height follows content up to the shared viewport limit. A report-only override of `--dialog-limit` belongs on the same selector. |
| Artwork and card geometry | `--report-art` controls both dimensions of the 36 px square. `--report-inset` is 16 px. `--report-card-gap` follows the density-aware related gap. `--report-section-gap` starts at 10 px for identity clearance and spacing between card sections. |
| Evidence rows | `--report-event-padding` starts at 5 px above and below each event. The whole list grows into the report body. |
| Rating and reflection | `--report-rating-height` sets the 32 px minimum. Each choice gets one fifth of the available width. `--report-reflection-height` sets the 60 px starting height and minimum for the vertically resizable field. |

Rating descriptions live beside the choices in the editor. The existing category artwork and Resource catalogue supply the images. [Editor](../renderer/progress/report.js) · [Recorded-work presentation](../renderer/progress/report-card.js) · [Reversible renderer measurements](phase-7/implementation-7-5/results.json)

### Adjust the progress heatmap

In [themes.css](../renderer/ui/themes.css), edit `--heat-activity` in the named theme block to change all four positive fills. Classic Light uses the initial Classic block. Level 4 uses that value directly. The first `:root` block owns the three shared weights `--heat-opacity-1`, `--heat-opacity-2` and `--heat-opacity-3`. Each intermediate fill mixes its percentage of the activity colour with the theme’s `--panel` in sRGB. Change `--heat-0` in the theme block to adjust empty days independently. The accent override has its own role set.

Restart the lab after a source edit. Under **Foundations → Progress heatmap**, inspect the percentage, effective hex and contrast for each level alongside the populated production calendar. The approved weights are 10%, 30%, 60% and 100%. Verify increasing contrast across the four active fills, a subdued separate zero, visible keyboard focus and exact ratings through day inspection. Panel contrast is descriptive for these fills. Run `npm run test:design-lab` to exercise the same production cells with a temporary base edit, a single weight edit and a zero-surface edit. The test restores and verifies all three. [Measured before, during and after each edit](phase-4a/2026-11-29-final/heat-adjustments.json)

### Try two shared adjustments

Launch `npm run design-lab` from `Itacan/` and open Components. In Electron DevTools, inspect the base `:root` rule from `foundations.css` in the loaded stylesheet. Read each property in Computed on the consumers below. Edit the root declaration, then restore its original value. A source edit at the same owner takes effect after restarting the lab or development app.

| Property | Temporary edit | Consumers and observed effect |
|---|---|---|
| `--control-radius` | 6px to 19px, then back to 6px | New folder button and Note title input both changed corner radius. |
| `--s2` | 8px to 13px, then back to 8px | The button's icon/label gap and the field's label/input gap both changed. |

The [lab check](../test/design-lab.desktop.mjs) edited the loaded rule once per value and read computed values from both consumers before, during and after restoration. The [current laboratory run](phase-4d/implementation-review/lab-delivery.log) records the results.

## Adjust iconography

The six panel assignments in [icon-names.mjs](../renderer/ui/icon-names.mjs) are Calendar → `calendar`, Plan → `clipboard-list`, Tasks → `list-todo`, Workspaces → `folders`, Progress → `clipboard-check` and Files → `files`. The Planner window independently uses `windowPlanner: 'clipboard-list'` and the bar uses `logProgress: 'clipboard-check'`. Files and Workspaces share `panelPlan` for direct membership. The Files mark has its own [16 px sizing rule](#adjust-dashboard-files).

Edit the four properties in [foundations.css](../renderer/ui/foundations.css) to change a family. Ordinary commands use `--icon-command-size` (16px), compact commands use `--icon-compact-command-size` (14px), object identities use `--icon-object-size` (17px), and custom disclosure uses `--icon-disclosure-size` (14px). Edit `--icon-stroke-width` (2 drawing units) to change shared drawing weight. [Shared CSS](../renderer/ui/shared.css) applies each size to both axes and scales the stroke with the viewport.

1. Find the feature in the [intent and consumer index](icon-refinement/intents.md). Browse the [Lucide icon catalogue](https://lucide.dev/icons/) and copy the lowercase, hyphenated name. The installed vanilla package is **lucide 1.90.0**. Its offline catalogue is in `node_modules/lucide/dist/esm/icons/`, with one `.mjs` per official name.
2. Open [renderer/ui/icon-names.mjs](../renderer/ui/icon-names.mjs). Change the quoted value beside the intent. For example, changing `quickAdd: 'zap'` changes the bar action. The Quick Add window has its own `windowQuickAdd` entry. Save the file.
3. From the Itacan folder run `npm.cmd run build` on Windows. Quit the running Itacan instance fully and double-click **Open Itacan.cmd**. The ordinary launcher also rebuilds on fresh launch. On a fresh checkout, install the locked dependencies first with `npm.cmd ci`. Use the current canonical name shown for the icon (for example, `person-cycling` in 1.90.0). The build checks every mapping before replacing the previous output. A spelling or availability error identifies the intent, attempted name and mapping file.

Panel, working-window and idle-bar identities use `--panel-identity-icon-size`, `--dialog-identity-icon-size` and `--bar-glyph`. For spacing use the component owner, including `--dialog-identity-gap`, `--bar-gap` and the shared button gap (`--s2` on `.button`). Targets, including the tab-close target, are independent. [Dashboard and bar adjustments](#adjust-the-phase-51-dashboard) · [Window chrome](#adjust-working-windows) · [Button adjustment](#adjust-buttons)

Run `npm run design-lab`, open **Components → Iconography** and toggle the measurement overlay. The specimen measures the complete SVG drawing, slot, target and gap. Compare the affected feature in both Classic themes. [Production screenshots and reversible trials](icon-refinement/README.md)

## Adjust boundary geometry

Edit one family and measure its production consumers at 100% zoom. Both Classic schemes and both lab-only Forest candidates inherit the same geometry. Density selects spacing, and text size can increase a control's intrinsic height. [Before, during and after edits](phase-4d/implementation-review/after/dark/adjustments.json)

| Edit | Authoritative source | Check |
|---|---|---|
| Controls, dashboard panels, content cards and menu surfaces | [Foundation properties](../renderer/ui/foundations.css) `--control-radius` 6, `--panel-radius` 8, `--card-radius` 8 and `--menu-radius` 8 px. | Change independently. Check field/button, all three full dashboards, gallery/nested cards, popover and results. |
| Dialog, cover and rail | [Shared CSS](../renderer/ui/shared.css) `.dialog` 12 px and `.dashboard-cover` 10 px. [Desk CSS](../renderer/workspace/desk.css) `.rail-panels` sets `--rail-panel-radius` to 8 px for its framed children. | Window and cover bounds, 12 px rail Task interior, square outer rail, 13 px document/media pane. |
| Frame and separator widths | [Foundations](../renderer/ui/foundations.css) `--surface-frame-width`, `--control-frame-width`, `--separator-width`, `--floating-frame-width`. Each starts at the stable 1 px `--border-width` unit. Edit the purpose width for a family adjustment. | Surface-frame edits must preserve the protected dashboard 1 px edge in [shared CSS](../renderer/ui/shared.css). A change to that protected edge requires review of both the 14 px interior and the 15 px total. File/Inbox row minimum-height formulas follow their separator. |
| Resize, interaction and elevation | `--divider-stroke-width` drives the visible edge in [shared CSS](../renderer/ui/shared.css) and the [stacked desk](../renderer/workspace/desk.css). In shared CSS inspect `:focus-visible`, the field override, `[aria-selected=true]`, drop rules and each floating owner's `box-shadow`. [Theme CSS](../renderer/ui/themes.css) owns the paints. | Preserve 5 px resize targets and split shares. Compare window/menu/notice shadows and selected keyboard focus independently. |
| Local geometry | Shared CSS keeps the generic panel fallback at 13 px and the Settings cover, notice and destination list at 7 px. Document CSS owns 13 px paper and 7 px inline images. | Inspect open Settings covers, the nested picker, an illustrated note and media viewer. Keep heat cells at 1 px, chart circles, browser widgets and glyph geometry local. |

## Feature and interaction edit points

Paths in the following table are relative to `renderer/` except for the application’s `assets/` directory.

| Change | Edit |
| --- | --- |
| Input appearance and keyboard focus | Field and text-input rules and `:focus-visible` in `ui/shared.css`. Inspect field-specific focus overrides. |
| Standard icon size or stroke | `.icon` in shared CSS. The named stroke paths live in `ui/elements.js`. Decorative icons are hidden from assistive technology. |
| Dialog header, close control, actions or keyboard behavior | `showDialog` in `ui/dialog.js`. The native HTML dialog handles focus trapping and Escape. Use `askName` for a single required name. |
| Home cover, card layout or order | `home/home.js` for composition, `home/home.css` for sizing, `assets/` for bundled art. |
| Workspace Files menu, sort headings or rows | `workspace/workspace.js` supplies the actions, `workspace/workspace.css` owns the listing, and `ui/panel-header.js` constructs the header. |
| Note width, reading typography or editor toolbar | `document/document.css` for appearance and `document/document.js` for placement and behavior. |
| Task editor fields, filters or task rows | `tasks/task-editor.js` owns the draft and four property commands. `tasks/task-face.js` supplies shared row anatomy. `tasks/tasks.js` owns ordinary execution and lists. `tasks/tasks.css` owns their geometry. |
| Quick Add and Inbox | `capture/capture.js` and `capture/inbox.js` own the windows. Both use `capture/presentation.js` for tiles and attachment rows, `capture/actions.js` for filing and `capture/capture.css` for layout. |
| Plan entries, notes, order and history | `plan/plan.js`, `plan/picker.js` and `plan/plan.css`. |
| Progress on Home or a workspace | `ui/shared.css` owns dashboard tracks. `workspace/workspace.css` places Files, Tasks and Progress directly on those tracks. `progress/heatmap.js` and `progress/heatmap.css` own cells and keyboard movement. `progress/panel.js` and `progress/progress.css` own year navigation and report-list placement. |
| Report and Statistics windows | Adjust report width and card geometry in `progress/progress.css`. The same file owns Statistics charts and columns. Its outer window width lives in `ui/shared.css`. |
| Tabs, split panes or contextual file tree | `workspace/desk.js` owns tab actions. `workspace/splits.js` places pane hosts around shared dividers. `workspace/desk.css` sets the responsive rail width, Files and Tasks allocation, tab height, pane minima and split overflow. `workspace/tree.js` owns folder navigation. |
| Sortable cards, folders, steps, Plan entries and presets | `ui/reorder.js` handles insertion and keyboard order. Each feature supplies its own save action. Change the focus, selection and insertion styles in `ui/shared.css`. |
| File and tab drops | `workspace/file-drag.js` handles folder targets. `workspace/pane-drop.js` determines tab insertion and pane edges. `workspace/desk.css` paints the pane previews and per-tab close controls. |
| Fields, file destination pickers and confirmation prompts | `ui/field.js` builds the shared labeled native input, select or textarea. `ui/forms.js` owns the library-aware picker. `ui/dialog.js` owns `confirmAction` and its native dialog shell. |
| Navigation bar or capture footer | `index.html` and the `navigation` function in `app.js`. |

[Calendar adjustments](#adjust-calendar-and-progress) cover the native Agenda and expanded month navigator. Workspace owns the dashboard explorer's pane shares, minima and visual separators. On the desk, double-click the rail divider to restore its responsive default. For reading width, choose the stored value in Settings. The shared appearance binding sets `data-reading-width` and `document/document.css` maps it to the width of prose children and editor content. Maximized startup and the native View menu live in the application’s `main/app.cjs`.

## Adding a control

Use a native button with a meaningful action label. The shared helper applies standard styles, the optional icon and error reporting. For a dashboard creation command, use the common panel construction.

```js
const header = panelHeader('Tasks', {create: panelCreate('Add task', addTask)});
```

For a dialog, pass a title, optional semantic symbol, description or contextual content, the feature's form body and its actions to `showDialog`. Set the intended width and any allocated height in the common window dimension map. An action can validate and save before dismissal. Failures appear in the dialog and leave its inputs available. The feature owns its body, result and persistence. [Working-window adjustment paths](#adjust-working-windows)

Run `npm start` and open the sample library to inspect Home, the folder listing and a document. Try Tab, Escape, the Save shortcut, a narrow window and the disabled Save state. Restart the development app after editing source to rebuild the renderer.

## Adjust buttons

Create a repeated command with `button(label, action, {appearance, variant, symbol})` in [elements.js](../renderer/ui/elements.js). Omit appearance for an ordinary command. Use the existing `primary`, `quiet`, `destructive-entry` and `destructive-confirmation` classes through the appearance option. Set the accessible name on the button for a symbol-only command. Use the existing variant for layout, such as `icon-command`, `icon-button`, `compact-command` or `type-body`. A quiet labeled command and a framed icon command both use this factory.

| Adjustment | Edit point and check |
| --- | --- |
| Ordinary rest | In `.button` change the resting surface or boundary. It uses inherited text, the button surface and the decorative line. Framed destructive shares this surface and frame. Check Cancel and the ordinary command specimen in the lab. |
| Principal rest | Edit `.button.primary`. Check Save and Create. The active Oath status consumes its own feature rule in `renderer/oath/oath.css`. |
| Quiet rest | Edit `.button.quiet`. Check the idle bar, dialog close, document rail and the dashboard Files plus. Compare the ordinary framed laboratory specimen. |
| Framed destructive foreground | Edit `--button-destructive-ink` on `.button.destructive-entry`. Rest, hover and hold share that foreground. Check Delete task, Inbox Delete, Roadmap Delete and Break Oath against button and tint. |
| Filled destructive confirmation | Edit `.button.destructive-confirmation` and its hover, active or focus-visible selector for the required state. Exercise the final Delete or Remove dialog, including safe initial focus on Cancel. |
| Hover and momentary press | Edit the appropriate `:hover:enabled` or `:active:enabled` rule. Each has a separate declaration. Active follows hover so a held pointer gets the active treatment. Ordinary and quiet share tint and interactive text. The filled families override both. A selected control uses its `aria-pressed` rule at rest. |
| Focus and disabled | Global `:focus-visible` supplies the inset ring. Principal and filled destructive map its colour to the foreground on the fill. The existing `button:disabled` rule controls opacity and cursor. Exercise native disabled controls and the pending Preset workflow after editing. |
| Modal peer allocation | In `allocateFooter()`, `renderer/ui/dialog.js`, adjust when the group supplies `--footer-peer-width`. The two fit tests use total intrinsic width and widest width multiplied by the visible peer count, after gaps and the leading control. The CSS fallback is `max-content`. To trial intrinsic allocation for every footer, set the peer selector's `inline-size` to `max-content`. Restore `var(--footer-peer-width,max-content)` afterward. |
| Individual command group | Edit `.capture-tiles` in `renderer/capture/capture.css` for the equal Quick Add and Inbox action columns. The optional `leadingControl` keeps Clear separate in the Quick Add footer. The `#capture-bar` flex container in shared CSS wraps whole commands. Navigation, document tools and file tools retain their own group geometry. |

All shared appearance and footer CSS selectors in this table live in [shared.css](../renderer/ui/shared.css). Use the existing semantic colours in [themes.css](../renderer/ui/themes.css). Size, inset, radius, icon viewport and stroke have their [spacing](#adjust-spacing-and-sizing), [iconography](phase-4e/implementation-review/README.md) and [boundary](phase-4d/implementation-review/README.md) owners. The [exception table](phase-4f/implementation-review/README.md#scoped-dimensions-and-content) locates the specialized targets.

Run `npm run design-lab`, open **Components → Buttons**, and change theme, accent, text size or density. Point, hold or tab to a command for its measured bounds, padding, gap and state. Pin note toggles selection. Discard draft opens the native production confirmation. Open **Inspect responsive footer** and move the available-width slider to see actual peer widths and row count. The disclosure below it shows production-only compositions. Compare the same workflow in the actual app after an edit.

## Adjusting inputs

Use Components → Fields in the developer lab for ordinary controls. Tab between the controls, use Space on either checkbox, change the date to enable time, and open the existing Save field note dialog to exercise validation. Boundaries reports the painted focus owner. Compare feature-owned compositions against the production review images and the ordinary Windows launcher.

| Adjustment | Edit point and scope | Compare after an edit |
| --- | --- | --- |
| Ordinary field surface and boundary | The shared `.field :where(…), .text-input` rule binds `background` to `--field` and border to the existing control frame and `--control-line`. Change the component binding to trial a field-only relationship. Theme variables also serve other components. | Name, Task title, select, ordinary button, panel, checkbox and document editor. |
| Empty hint and keyboard focus | Edit `::placeholder` for placeholder paint. Edit the existing editable `:focus-visible` selector for the 1 px/−1 px keyboard stroke. | Entered value, caret, helper text, button and checkbox focus. |
| Multiline sizes | `.field textarea` supplies the 78 px minimum and vertical resize, including dated Planner. Quick Add has a fixed 90 px height, the reflection uses 60 px and the legacy daily Plan starts at 56 px with a 48–180 px range. [Capture CSS](../renderer/capture/capture.css) · [Progress CSS](../renderer/progress/progress.css) · [Plan CSS](../renderer/plan/plan.css) | Long text, resize handle where permitted, body scroll, footer and ordinary single-line field. |
| Native checkbox | The `.check-target > input[type=checkbox]` selector binds native accent. Adjust the target's `:has(> input:focus-visible)` selector to trial focus paint or offset. The glyph stays intrinsic, the focus target stays 24 × 24 and its containing label can be wider. | Keyboard and label-edge activation, completed/available states, all offered accents and forced colours. |
| Connected fields and dashboard search | INPUT-07 records the geometry for a select joined to an input. Full dashboards now use one native input styled by `.dashboard-context input` in shared CSS. | Check the panel surface, focus, full row width and results anchor on all three dashboards. The original seam trials remain in the Phase 4G record. |
| Validation | `.form-error` binds to `--error`. `showDialog()` owns calling native validity, async inertness, announced failures and focus restoration. Features own correction timing and constraints. | Native empty Name, Settings shortcut collision, Preset failure/retry and destructive commands. |
| Feature allocation | `.daily-plan.roadmap-fields` in Plan CSS supplies intrinsic tracks and start alignment for milestone and phase editing. The Task date pair, working/historical Plan and other dialog allocations belong to their existing feature. | Date height, field order, modal body and footer at ordinary and constrained sizes. |

[Reversible measurements and production captures](phase-4g/implementation-review/README.md)

## Selection controls

Run `npm run design-lab`, open **Components → Selection** and change the theme or accent. Click the first, middle and last choices. Move the pointer away, hold the button, then Tab through the choices and activate with Space. Use **Add sample project** to change the count and **Constrain group width** to inspect local reveal. The disclosure contains actual standalone captures. The adjacent Buttons and Fields specimens provide independent command, toggle and native comparisons.

| To adjust | Edit the production owner | Check in the app |
|---|---|---|
| Resting fill and text | In `renderer/ui/shared.css`, change `--choice-fill` or `--choice-ink` on `.mode-choices`. The shipped mappings use `--accent-fill` and `--on-accent`. | Home status and separate document modes after pointer exit. Compare principal Save and Create. |
| Selected hover or hold | Adjust `--choice-hover` or `--choice-held` separately. Both ship with `--accent-hover`. | Hover, mouse down, release outside and keyboard Space. |
| Selected focus | Adjust `--choice-focus`, initially `--on-accent`. Use the shared 2 px outline with −2 px offset. | Tab to active and inactive faces and compare a focused native field and checkbox. |
| Selected row stripe | Adjust the shared inset shadow on selected file rows, result options and pressed Inbox rows in `renderer/ui/shared.css`. Their feature styles own their surfaces. | Check a Ctrl-selected pair, the focused Inbox row and a result with input focus. |
| Framed pending pick | In `renderer/plan/plan.css`, adjust the inset on an enabled pressed Plan option. Scope supporting ink to the item. The picker supplies New, In plan and the accessible description. | Check a wrapped title, its owner and status, a disabled member and an independently focused target. |
| Connected seam and corners | In `renderer/ui/shared.css`, the preceding face removes its inline-end edge and compensates with padding. The following face owns inline-start. The active border and selected predecessor rule use `--accent-indicator`. | Measure both touching edges with first, middle and last active. Compare the independent connected-search seam. |
| Group width | Adjust the containing layout. The Home header flex item is in `renderer/home/home.css`. Statistics uses its filter toolbar, History its Settings page and Plan its picker row. D7 moved Inbox filtering into its cross-column toolbar menu. | Test count growth and both directions of focus at 380 px. Compare dashboard scrolling and modal footer allocation. |

Document navigation and Markdown mode switches have different source owners in `renderer/workspace/desk.js` and `renderer/document/document.js`. Settings navigation, score controls, music tracks, completion, commitments and native checked inputs retain their scoped rules. See the [migration inventory and rendered trials](phase-4h/implementation-review/README.md).

## Adjust menus and supplementary information

| Adjustment | Edit point and scope check |
| --- | --- |
| Surface, foreground, border, radius and shadow | Map the existing theme roles on `.action-menu` in `renderer/ui/shared.css`. The quiet entry inherits this foreground. The theme’s `--menu` also paints search results. Changing the component mapping isolates a menu-only adjustment. Keep the approved frame, radius and shadow geometry. |
| Inset and spacing | Container padding uses `--s2`. The open grid gap uses `--s1`. Edit the mapping on the corresponding menu selector. Compare the dialog, picker, results and an ordinary command. |
| Entry dimensions | Body wrapping is mapped on the menu's primary buttons. The shared content-row selector supplies 35 px minimum and 7 px block padding, the button supplies 12 px inline padding. For a menu-only change, scope the declaration to the menu. Keep the compact trailing management action’s existing control typography. |
| Hover, held and keyboard focus | The enabled menu `:hover` and `:active` rules independently map tint and accent text. The menu `:focus-visible` rule maps ring paint. Global focus owns the 2 px outline with −2 px offset. Compare a checked row, an ordinary button, native fields and a pressed mode. |
| Width, height and clearance | `.action-menu` holds max-content width, the smaller of 30rem and available width, the 75vh cap and overflow. Set `--menu-clearance` **in CSS px** on that selector. CSS subtracts both margins and `menu.js` reads the same value after layout. Reopen or resize after an edit and test all four edges, internal scroll and the repeated command. |
| Sort indicators | Inbox supplies checkedness to its radio menu. `currentSort` and the 8 px menu gap own its mark and spacing. Dashboard Files reads its saved sort and direction into the Name, Modified and Created buttons. The active heading uses `sortAscending` or `sortDescending` and describes its state. At constrained widths the columns scroll together inside Files. |
| Compound row | `.menu-row` controls the gap. Its primary can shrink and wrap, its management button has intrinsic inline size. Test both actions on the 380 px long Preset. `workspace/presets.js` owns the labels, availability, restore and saved-layout operations. |
| Name, context and return focus | Use `menuTrigger()` on explicit menu buttons, `onContext()` on objects and `bindContext()` for an asynchronous feature such as Inbox. Supply the actual context name and live resolver/fallback where rows remount. Keep the command’s result and dialogs in the feature. |
| Native titles and descriptions | Edit the producer, for example Files creation in `workspace/workspace.js`, progress scores in `progress/report.js` and full paths in the document desk. Keep an icon command’s independent accessible name. At a workspace root the Files plus describes where notes can be created. Its menu disables New note and offers New folder. Native balloon paint and timing belong to the platform. |

Review Components → Menus in the developer lab and the [production captures and reversible checks](phase-4i/implementation-review/README.md).

## Adjust motion

Edit the two equivalent scoped blocks in renderer/ui/foundations.css together. Explicit Reduced always applies. System uses the same rules inside the live reduced-motion media query. The root keeps the stored value from bindAppearance. The scope includes the root, application descendants and generated content. CodeMirror owns its blinking cursor inside the editor boundary.

An optional JavaScript effect must check effective reduction at entry, take the immediate path when reduced, observe changes while active, finalize at the owning component and remove its listeners on disposal. CSS cannot cancel a Web Animation or override an explicit smooth browser API request. Use instant local reveal under reduction. Keep meaningful final paint in the base state. Retire a completed one-shot cue so returning to ordinary does not replay it.

In Components / Motion policy, change Motion, constrain the existing selection group, move focus with Tab, and enter and return from the destination menu. Run the labeled disposable probe and compare the stored, OS and effective states. Its timings belong only to the lab.

### Adjust dashboard expansion

| Adjustment | Edit point and effect |
| --- | --- |
| Duration and travel | On `.dashboard-panels.panel-expansion`, `--panel-motion-ms` is a number of milliseconds (220). `--panel-motion-curve` sets the spatial easing, initially `cubic-bezier(.2,.75,.25,1)`. Header and replacing-body fades use half of the total and remain linear. Change the total in DevTools, exercise the next request, then remove the override. [Scoped CSS](../renderer/ui/panel-expansion.css) · [Effect owner](../renderer/ui/panel-expansion.js) |
| Expanded footprint | The working surface consumes the shared upper track, inter-panel gap and lower track. Use the existing card-driven dashboard values to adjust that budget. A stacked compact dashboard returns to its normal rows on collapse. [Dashboard adjustment guide](#adjust-the-phase-51-dashboard) |
| Header and switching | Registration order in `home.js` determines destination order. Supply a working panel with a live header and real operations. The active switch adds its text beside the icon. Keep the first glyph anchored and the native accessible names intact. Panel separator, inset and action target sizes retain their Phase 5.2 owners. [Home](../renderer/home/home.js) · [Shared header](../renderer/ui/panel-header.js) |
| Workspaces | `--project-column-min` sets the Project column floor. The expanded grid fits up to four across. `--project-card-height` continues to supply the row height. Available space above Resources sets the scroll viewport and may expose part of the last row. [Home CSS](../renderer/home/home.css) |
| Tasks | The Task feature builds the full-width collection from existing rows and retains disclosure and scroll. Its registered replacement body opts into the two half-fades. A continuous consumer such as Workspaces supplies its mounted collection and keeps it visible. [Task feature](../renderer/tasks/tasks.js) |

Use the real Home controls to compare expand, reverse, switch and collapse. Inspect the active switch and compact return focus, then change effective motion to Reduced during travel. The individual window dimensions and both window edges still use the [working-window guide](#adjust-working-windows). [Production captures and motion samples](phase-5/implementation-5-4/README.md)
