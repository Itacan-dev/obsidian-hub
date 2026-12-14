# UI convention registry

## Global checkboxes

Product approved [1A–8A and qualifications](checkboxes/approval.md) on 14 December 2026. Implementation acceptance pending. [Guide](ui.md#adjust-checkboxes) · [Checks](checkboxes/verification/README.md)

| ID | Owner and rule |
|---|---|
| CHECK-01 · INPUT-06 | `ui/field.js` owns the native checkbox, a label or span target and an aria-hidden drawing. Keep one native activation, 24 px target and 2 px inset focus ring. |
| CHECK-02 · ICON, BORDER | `ui/checkbox.css` owns the 16 px square with 4 px corners, 1 px neutral edge and transparent centre. The official Check uses its own intent, 14 px viewport and 3-unit stroke. |
| CHECK-03 · COL | Checked means opaque accent fill and contrasting on-accent mark, including pending and disabled. Use the paired hover role only while enabled. Classic Dark default gets a local indicator perimeter. Unavailable labels are muted, unavailable pointer and native state retained. Forced colours substitute system colours for the drawing and focus. |
| CHECK-04 · SPACE, TYPO | Centre the target on the first adjacent line. A description or extra lines cannot move it. Retain the stacked Settings exception at ≤25em and task controls above the title below 10rem. Recheck both thresholds when changing tracks or text. |
| CHECK-05 · Context | Features own meaning and writes. Selection, membership and completion stay independent. The marker in Live Preview has no checkbox action. Keep dormant routes dormant. |

This registry is the decision record for shared UI. The [architecture rules](design-system.md#governing-rules) govern development. Source owns the executable behavior and adjustable values. The [manual guide](ui.md) locates the current edit points. Phase 1 records what the application did on a particular build.

## Native Calendar · CAL-1 through CAL-4 approved

Product approved [CAL-1 and both interpretations](calendar-refinement/decisions.md#cal-1--product-approval). CAL-2 adopts W3A, W3.1A and O1C for [Add event, Edit event and Event details](../renderer/calendar/event-editor.js). Product approved the [window calibration, mode conversion and captions](calendar-refinement/decisions.md#cal-2--product-approval) at `dbd730f`. [Manual adjustment paths](ui.md#adjust-the-native-event-window)

| Scope | Owner and behavior |
| --- | --- |
| 41D · INPUT-01–06, ICON, BUTTON | Event Start and End become the second use of [dateTimeField](../renderer/ui/field.js). Shared CSS owns the two native lanes and responsive tracks. Keep the original Task thresholds and Planner inputs. Planner and event endpoints share only the offset option population and existing time conversion. |
| W3A · SPACE, BORDER, TYPO, BUTTON | The [shared dialog](../renderer/ui/dialog.js) supplies the window, identity, rules, stationary edges, footer peers, errors and destructive confirmation. An optional abort signal withdraws an invalidated visit and any pending confirmation. The event editor supplies the full-width form, native All day checkbox, one scrolling body, draft, permissions and submission. No new theme or control variant. |
| CAL-3 · C1B, C2A, G1A–G4A | [Native Agenda](../renderer/home/event-agenda.js) uses one quiet, single-line action per permitted record, shared body and support roles, aligned local time, neutral semantic identities and exceptional status. Keep sticky headings, internal rules, the calculated return point and chronological browsing across both sizes. |
| CAL-3 · W1A, W2A, MENU, ICON | [Calendar](../renderer/home/calendar.js) supplies New event, New Plan and New task to the existing menu via its optional semantic symbol. Rows and commands reuse `panelCalendar`, `panelPlan` and `panelTasks`. The scoped size uses the existing object token. Only Calendar opens Add task with Due expanded. |
| CAL-3 · O1C, O2A | Full event inspection remains available. Disable New event while bound. Resolve history by occurrence, withhold restricted tasks and withhold restricted Plan detail, including sibling cards and Oath choices. Only the Oath owner reconciles handoffs. |
| CAL-4 · X1B–X6A | The [month navigator](../renderer/home/month-navigator.js) uses the Agenda's authorized groups, civil days, shared buttons and Lucide period chevrons. The existing Calendar header and expansion host retain all destinations and motion. The compact panel exposes only the Agenda. |

The [30 final decisions](calendar-refinement/decisions.md) govern the [four separately reviewed batches](calendar-refinement/README.md). CAL-3 replaces the Task-only weeks and externally selected Agenda with one native view. Product approved its [Agenda geometry, wording and routing limits](calendar-refinement/decisions.md#cal-3--product-approval) at `27b688b` after reviewing 28 captures. [Manual adjustments](ui.md#adjust-calendar-and-progress). Product approved the [CAL-4 calibration, navigation and keyboard contract](calendar-refinement/decisions.md#cal-4--product-approval) at `6d4ebc4` after reviewing all 18 captures.

## Tasks · T0–T3 approved

Product approved the [four batches](tasks-refinement/strategy.md), [final selections and calibration](tasks-refinement/decisions.md), T0 implementation and verification at `54d05af`, T1 at `faf8cf3`, T2 at `d0176cd` and T3 at `bc764d4`. [Production evidence](tasks-refinement/t1/README.md) · [Adjustments](ui.md#adjust-the-tasks-list)

| Scope | Current rule and owner |
|---|---|
| 49D · D8, INPUT, ICON | [Add and Edit](../renderer/tasks/task-editor.js) expose Start date, Due date, importance and description below the live card. Keep contextual labels, optional native times, validation, draft-only changes and single submission. Retire the repeat intent. The complete Lucide catalogue remains available. |
| 49D · E5–E7, Calendar | [Task presentation](../renderer/tasks/task-presentation.js) retains Start and Due. T1A supersedes the earlier Calendar Start projection. [Calendar](../renderer/home/calendar-projection.js) shows Due alone. Retire Until, Planned, Window ended and task recurrence. Every stored occurrence stands alone. No automatic date or Plan conversion. Keep workspace and commitment authority, real deadlines, Future and Completed. [Tests and renderer evidence](tasks-refinement/t0/README.md) |
| T1 · INPUT-06, ICON, CHECK-01–04 | [Shared face](../renderer/tasks/task-face.js) and [task CSS](../renderer/tasks/tasks.css) use the CHECK-02 square for parents and a 50% radius for steps, both 16 px within a native 24 px target. One [Check intent](icon-refinement/intents.md) supersedes 18C. The executing label toggles once. Editing step text never toggles. Keep the 28 px disclosure, guide and parent on one axis. Step text begins 8 visible pixels after the circle. |
| T1 · E5–E7, D8, COL, TYPO, BORDER | Preserve body, metadata and supporting roles. Use distinct [theme colours](../renderer/ui/themes.css) for short task bars and matching editor swatches, retaining existing deadline colours. Use a 1 px rule strictly between Tasks siblings under 14B. T2 adopts approved 6/4 list padding. |
| T1 · TIP, BUTTON, 29C–34B, 44A | An executing row gets neutral hover, an edit command spanning only the title track and one location command with destination-first allocation and full disclosure. A temporary pointer-only preview supplements the explicit inline description. Keep the date and description at the trailing edge when they fit. Respond to local width, preserve rail geometry. [Execution](../renderer/tasks/tasks.js) coordinates completion per session and task across mounted copies. Draft writes remain local. |
| T2 · 22A, 23B, 25A, 27B, 28B / SPACE, BORDER, ICON, MOTION-04 | [Tasks collections](../renderer/tasks/tasks.css) keep the panel and rail headers and insets. Use 6/4 px block padding, the approved sibling rule, one partition boundary and section type. Native counted Future and Completed summaries reuse checklist chevrons. Only the expanded inner collection has a centered maximum of 880 px. Keep the whole scroll channel. |
| T2 · 24D, 26B / E5–E7, COL, TYPO | [Task rows](../renderer/tasks/tasks.js) in the In Plan group have one continuous accent over the existing indicator lane and an accent heading. Ordinary Open subgroups may omit a repeated owner or relative date phrasing. Preserve the full accessible route and deadline, actual date and time, attached origin, unavailable state and whole-route action. |
| T2 · 45A, 45.1B, 46B / C4 | 24D and 45.1B supersede the Phase 6.3c compact importance stripe. Both [executing cards](../renderer/plan/plan.js) rely on one Plan rail at the shared importance width. Keep Oath status and drop repeated In Plan text. Retain compact omissions and complete expanded actions. |
| T2 · 47B, 48A / D4, D5 | [Add to Plan](../renderer/plan/picker.js) uses a single selection button per candidate. Its live task caption reuses the title, route and passive importance mark. Keep Make and Review simpler, Planner managerial and historical identities captured. No extra execution controls. |
| T3 · 20B, 42B / INPUT-06, ICON, BUTTON | Editor-only handle and remove slots keep their space. Reveal for fine hover, row focus or drag. Keep them visible without dependable hover. Executing step labels preserve authored newlines as literal text. Keep the 24 px native targets and 16 px Lucide step glyphs. |
| T3 · 35A–39A, 43A / D8, E5–E7, INPUT-04 | Add and Edit share the 44 px task identity, 560 px request, framed live face, aligned content-sized title and one scrolling body. The folder route describes the change action and opens the destination picker. Draft in any order and validate on submission. Keep one Add task or Save transaction. |
| T3 · 40B / SPACE-03, BUTTON | Keep the approved **32 px local minimum** for the four property commands. Keep 13 px semibold control type at Standard, icons, marks, chevrons and intrinsic growth. Global buttons, fields and footer peers retain their existing sizes. |
| T3 · 41D / INPUT-05, ICON, BUTTON, TIP | [Native date/time field](../renderer/ui/field.js) places an official calendar or clock over the leading native picker, followed by editable native segments and a separate quiet × for populated or partial fields. Time removal keeps its date. Date removal clears both. Initial consumers were Task Start and Due. [Adjustment paths](ui.md#adjust-native-date-and-time-fields) |
| Final approval | All four batches and 50 selections are closed. [T3 evidence](tasks-refinement/t3/README.md) supports the 36 px native fields with 16 px picker glyphs, 14 px removal glyphs and two 24 px targets. Preserve responsive stacking, including earlier stacking for enlarged text. W3A extends the original adoption to events only. |

## Post-Phase 7 reference values

Product approved and closed F1–F3, including the visual presentation and reported verification at `4d9f76a`. All 28 decisions are implemented. Keep the one-third compact tree and the expanded 25% tree and 32% preview. The 16 px direct glyph or 7 px dot sits at the trailing edge with 4 px leading clearance and 0 px extra end inset. Full timestamps cost filename space on narrow screens and the marker sits close to Created. Product retained both treatments. [Final decisions](files-refinement/decisions.md) · [Consolidated evidence](post-phase-7/README.md)

The owner's manual calibration supersedes earlier reference values in these scopes. ICON-01/02/06 use the complete pinned Lucide 1.90.0 catalogue, 87 semantic assignments with T3 and separate 18 px panel and 44 px window identities. B1 and TYPO-02/03 use a scalable 18 px panel title. B2 extends SPACE-02 with a 0 px gap between trailing button boxes and a derived 8 px offset, giving 6 px inner edge clearance. B3 centers Project status where space permits. C6 uses the width-driven annual plot with a 9 px floor, uncapped default, 1 px cell gap and 16 px list clearance. [Current mappings](icon-refinement/intents.md) · [Manual guide](ui.md)

## Files and document desk folder trees

F1 received final Product approval at `32548dc`, including hierarchical keyboard navigation, disclosure and its geometry. Retain 16 px ordinary and 12 px constrained indentation, a 14 px disclosure glyph, a 17 px object glyph and a 6 px icon-to-name gap. The guides and rounded states keep their F1 calibration. [F1 approval and evidence](files-refinement/f1/README.md)

Product approved a shared 32 px row and 24 px disclosure lane as scoped BUTTON-04/07 exceptions. The complete row owns the hover, current tint and keyboard outline. Within these two trees, this revises the stripe treatment of SEL-04 and distinguishes open and closed branches under ICON-01–06. A known leaf reserves the same disclosure space. Focus, current location and contents selection have separate meanings. The workspace root remains an independently actionable heading. [Product register](files-refinement/decisions.md) · [Adjustment guide](ui.md#adjust-the-shared-folder-tree) · [F1 verification](files-refinement/f1/README.md)

## Dashboard Files explorer

Product approved F2, including one third of the inset explorer for the compact tree on Project and Resource. Expanded Files retains the 25% tree and 32% preview references. The explorer aligns with the main panel rule and ends inside the lower frame. An independently adjustable rule joins the actionable workspace identity, relative route and preview heading. The responsive grid accounts for both date columns. Product recorded their cost to filenames at constrained widths for a future 22B review. [Decision register](files-refinement/decisions.md) · [Measured width comparison](files-refinement/f2/README.md#compact-tree-decision)

The contents list adopts the tree's file-family identities and browsing names. Physical filenames remain available to keyboard and pointer users. Regular-weight names and subdued sort headings sit above faintly ruled rows. Table selection uses the scoped SEL-04 exception approved under 10C. One tinted surface keeps ordinary text and icon colours, with a separate 2 px keyboard focus outline. The established search and Inbox selection conventions still apply there. The preview identifies a single file by its physical name and gives explicit empty, unsupported and multiple-selection feedback. [Manual adjustments](ui.md#adjust-dashboard-files) · [Production review](files-refinement/f2/README.md)

**27C · Plan relevance.** Files and the document rail use the Workspaces distinction. A directly included root or file takes the semantic Plan glyph in the text accent. An unfinished planned task marks its file with the indicator-accent dot. Folders leading to either type of work receive the dot. Direct membership wins. Only relevant rows allocate a marker. Physical paths, current attachments and Oath permissions govern reachability. Each row keeps its original keyboard command, description and focus outline. [F3 ownership](design-system.md#dashboard-files-explorer) · [Real consumers](files-refinement/f3/README.md)

**28B · Return from the desk.** Workspace opens compact Files at the logical doorway and saved folder. Disclosure is retained. The listing selects and reveals the readable, permitted active document if it is still in that folder. Keyboard activation leaves focus on Workspace. A missing or detached folder falls back to the permitted workspace root with empty selection. [Return verification](files-refinement/f3/returns.json)

## Phase 7.6 · Settings, History and Statistics

Product approved D9, including text-only vertical navigation at every supported width, the 980 × 780 px Settings request with a 190 px sidebar and the 980 × 680 px Statistics window. Its ordinary destination list contains Appearance, Editing, Workspaces, Tasks, Files & Data, Shortcuts, Music, Device overrides and History. Statistics opens its dedicated window. [Production gallery and verification](phase-7/implementation-7-6/README.md)

| Convention | Production application |
| --- | --- |
| D9, working windows, INPUT | A persistent text sidebar and vertical rule frame a separately scrolling page. Each setting pairs an identified native control with its label and description. Narrow pages put the control below its description. Both Classic themes use their approved system typeface. |
| D9, preference ownership | Valid ordinary controls commit individually to the portable library. A rejected write restores the committed value and offers Retry. Restore defaults names its scope before applying it. Files keeps its per-workspace session override. |
| D9, management | Categories, artwork, associations, cover sets, website lists and keyboard reassignment have explicit local transactions. Device overrides take precedence over library bindings. Installed application launchers belong to the device. Switching libraries goes through the document and Oath guards. |
| D9, History | Tasks, Plans, Oaths and Activity retain their stored records, scope, chronological order, disclosures and paging. The original pledge and captured file identity are preserved alongside permitted current routes. An active or fulfilled-but-continuing Oath restricts History. |
| D9, Statistics | The footerless viewer identifies the scope and period of each metric. Physical note inventory counts additional Resources, including separately present Research and Literature, once per physical document. Statistics requires unrestricted library access. |

## Phase 7.5 · Progress reports

Product approved D3, the report implementation and its reference dimensions. The report date uses a dedicated typography role. [Final renderer evidence](phase-7/implementation-7-5/README.md#final-product-approval)

| Convention | Production application |
| --- | --- |
| D3, ICON, TYPO | Both windows pair the report icon and title with a supporting description and a right-aligned local date in day–month name–year order. A card identifies its workspace with square artwork, logical name, category or Resource identity, and a distinct rating. Archived cards use their historical identity. |
| D3, SEL, INPUT | Each editor card opens independently. Five equal selection buttons set the draft score. Selecting the active score again clears it. Zero reads **0/4**. Reflection stays independently editable at every score and when unrated. Saving an unset score and blank reflection removes an existing report. |
| D3, BORDER, working windows | Editor and viewer grow to the shared viewport limit. The card collection, reflection and both recorded-work sections participate in the body scroll. Window chrome stays stationary. The disclosure reads **View work done**. [Adjustment paths](ui.md#adjust-progress-reports) |
| D3, report eligibility | Session visits, including PDF reading, can trigger an offer. Recorded work and existing saved reports determine the eligible live workspaces. Past report edits preserve their saved evidence. Home and workspace grids and annual lists use the same permission-filtered projection. |

## Phase 7.4 · Quick Add and Inbox

Product approved D6 capture anatomy, D7 ordinary two-column processing, search and selection semantics, and in-app opening of supported stored attachments. The quiet filter menu supersedes the earlier visible Inbox filter group. Product approved the functional implementation and selected B. At 680 px and below, View selection and Back navigate between the live regions. Detail retains the selection summary and Clear selection. Product approved the 560 / 90 / 66 px Quick Add references and 980 × 700 px Inbox with a 16 px column gap. Product approved the final presentation and constrained Inbox navigation at `1f1214b`. Extra large action-tile label wrapping at constrained widths is recorded for TYPO-08. [Refined controls and captures](phase-7/implementation-7-4/refinement/README.md) [Renderer evidence](phase-7/implementation-7-4/README.md)

| Convention | Production application |
| --- | --- |
| D6, INPUT, BUTTON | Quick Add starts with a 90 px textarea, three equal action tiles and full-width Choose files. File mode shows the staged copies, Choose more files, Add files to… and Send to Inbox. Its individual X discards that staged copy. Both windows reuse the capture tiles, attachment rows and established destination picker. |
| D7, MENU, ICON | Shared search spans the framed list and processing region. Quiet Filter items opens counted All, Texts and Files choices. Sort by opens the persisted order. Both regions share their top and bottom edges. Each row makes room for its type icon, title and full timestamp. Delete uses the processing region’s internal rule and confirmation. Close uses the shared window footer. |
| D7, SEL | Search matches the full working text or filename by case-insensitive substring. Counts precede type filtering. Selection and pending edits follow capture IDs. Hidden selections are counted. Commands report and process their visible eligible members. Clear selection clears every ID. The X on a multi-file Inbox row deselects one stored item. |
| D6/D7, D8 | A supported stored copy opens read-only through its library session and capture ID. Unsupported files retain filing. A missing copy can be rechecked or its record removed after confirmation. A continuing Oath governs attachment reading and destination eligibility. |

## Phase 7.3 · Destinations and Add/Edit task

Product approved the D6 selector, D8 live draft, authoritative save, permission behavior and functional verification at `ba18bce`. Generated Quick Add names take the next available numeric suffix. An explicit name collision preserves the existing file and returns to the editable name. Product approved the final presentation, 680 × 680 px destination reference, 560 px task-editor width and adjustment paths at `5bdbc31`. [Specification](phase-5/reconciliation/product-specification.md#d6-quick-add-and-destination-selection) · [Final captures and verification](phase-7/implementation-7-3/refinement/README.md)

| Convention | Production application |
| --- | --- |
| D6, D8, SEL, INPUT | The destination workspace selector has a visible frame. Navigable folders carry trailing chevrons. The search field has a placeholder and accessible name. The task editor body scrolls continuously between the live card and properties. Inline step titles wrap and reveal their editing boundary on focus. Three equal-width importance choices update the draft, with the established priority stripes on Should do and Must do. |
| D6, D1, C1 | The destination window has an identifying header, workspace artwork/name/type, a keyboard-operable root, relative breadcrumbs and a bounded child list. The header and footer stay in place as the list scrolls. A Project attachment keeps its physical Resource path and its selected logical Project. |
| D6, MENU, INPUT | Task location accepts a workspace, folder or eligible document. Note and File location accept a folder. Text location accepts an existing note and insertion position. A missing document accepts its own document type. Move, recovery, cover and audio retain their individual actions. |
| D8, E5–E7, INPUT, BUTTON-03 | The editable title, completion, location, importance, date metadata, description disclosure and steps share the Tasks face. Each inline property edits a temporary task. Native inputs retain unfinished values across disclosure changes. Add task or Save commits the entire edit. The confirmed Delete operation retains its own protection. |
| D8, E6/E7 | Ordinary task checkboxes execute immediately. Compact Plan keeps its concise execution face. Add to Plan and Make an Oath use selectable identities. Oath eligibility follows the current task and logical workspace through attachments, including after fulfillment while the commitment continues. |

## Document Desk sidebar

**DD-1 · 12 December 2026.** Product approved the [six sidebar decisions](document-desk-refinement/decisions.md). Product accepted the [implementation and final calibrations](document-desk-refinement/dd-1/approval.md) at `b773c31`. This section supersedes the earlier desk heading, filter and panel composition below. The full workspace keeps its folder/title button. [Manual guide](ui.md#adjust-the-document-desk-sidebar) · [Compiled comparisons](document-desk-refinement/dd-1/Gallery.html)

| Convention | Sidebar application and owner |
| --- | --- |
| A4, EX-RAIL, TYPO, ICON | [Desk](../renderer/workspace/desk.js) places the actual name and Project or Resource type above navigation. [The shared tree](../renderer/workspace/tree.js) owns the static heading, Plan markers and the keyboard-accessible Root row. Workspace retains the return folder and file. Keep the approved alignment, two-line clamp and Root treatment. |
| INPUT, MENU, BUTTON | The native name filter belongs to the tree and sits above both panels. A trusted change restores Files from expanded Tasks. Root stays outside the results. Files creation names the physical target and the applicable Project. The two surfaces share [root eligibility](../contracts/workspace.cjs) and recheck the selected destination on commit. |
| UI-PANEL, C2/C3, SPACE-02, BORDER-02 | Both panels use [panelHeader and panelCreate](../renderer/ui/panel-header.js). Preserve identity, separator, target size and plus-first order. Only [the rail](../renderer/workspace/desk.css) permits the action group to wrap below the identity as a unit. Retain the shared node and tab order. |
| EX-RAIL, SPACE-04/07, UI-LAYOUT | Keep the 170 px minimum, 140/160 px drag thresholds and ordinary 7:3 allocation. The filter sits outside that region. At short heights a scrollable stack below the heading protects minimum list space. Both lists remain independent. Recheck the constrained composition at each interface size and density. |
| MOTION-04 · scoped desk rule | [Local vertical expansion](../renderer/workspace/rail-panels.js) changes allocation immediately under System and Reduced. Keep the compact bodies and initiating button mounted and restore an authorized browsing position. Under the [B4A clarification](document-desk-refinement/sidebar-selector/README.md), hide the sibling panel while retaining its icon in the shared expanded selector. Files precedes Tasks. Only the current switch has a visible label. Switch directly within the rail and keep the active panel’s own creation and restore commands. Use `expandVertically` and `restoreVertically` from the [icon catalogue](../renderer/ui/icon-names.mjs). Dashboard transitions and maximize/minimize intents remain with the dashboard host. |

## Phase 7.2 · Document desk

**[DD-4 Live Preview](document-desk-refinement/dd-4/approval.md) · Product approved.** [Comparisons](document-desk-refinement/dd-4/Gallery.html) · [Scoped adjustments](ui.md#adjust-live-preview). In Live Preview a caret or selection reveals intersecting Markdown. Plain click edits. Ctrl+click follows a supported link and Ctrl+Enter follows from its source on Windows. The link carries the gesture hint. Rendered blocks open at their source boundary. Wide content scrolls locally. Check marks are text indicators. Preserve literal fallbacks, theme ink, ordinary keyboard selection and the one shared document history. This convention is confined to Live Preview. [Live Preview is the initial default](document-desk-refinement/closure/README.md). Saved preferences and view-specific modes retain precedence.

**[DD-3 controls](document-desk-refinement/dd-3/README.md) · [Product approved](document-desk-refinement/dd-3/approval.md).** [Original captures](document-desk-refinement/dd-3/Gallery.html) · [Adjustment owners](ui.md#adjust-document-continuity)

- **MENU-01/03, SEL-03, ICON** · The existing document ellipsis opens three Markdown radio commands with one check. Focus moves independently. Two optional rules separate mode, Save and location actions. Expose the effective shortcut through metadata and an accessible description. Keep the media menu limited to location actions.
- **BUTTON, COL, TIP-01** · Preserve direct primary Save in Manual. Automatic reserves direct actions for actionable problems. Both policies offer contextual Save. Use the tab slot and its accessible description for routine progress. A selected problem keeps its explanation and applicable resolution commands in the header. Dirty and pending share the dot, recovery and activity warnings share the diamond and failed, uncertain and conflicting writes use the exclamation. Preserve the last dirty view guard.

**[DD-2B presentation](document-desk-refinement/dd-2b/README.md) · [Product approved](document-desk-refinement/dd-2b/approval.md).** The scoped convention and all recommended [calibrations](document-desk-refinement/dd-2b/Gallery.html) are accepted. A2C completes the status semantics. [Manual owners and checks](ui.md#adjust-document-continuity)

- **SEL-03, BUTTON, TIP-01, COL** · Only Desk document tabs leave the generic pressed tint in `shared.css`. In [desk.css](../renderer/workspace/desk.css) each selected wrapper joins paper, the current pane adds the accent rule and the focused button retains its own ring. Reserve space for Close and feedback. Keep horizontal browsing and focus disclosure local. Existing context choices, pickers and navigation retain their selection paint.
- **A4, BORDER-02, SPACE-04, TYPO-06** · Square document edges meet at a single centered stroke in the existing resize area. The rail panels keep their own boundaries. [Document styles](../renderer/document/document.css) own header wrapping, body space and group spacing. Reading width remains a preference. Dashboard and window radii, split allocation and global tokens are unchanged.
- **MENU-01/03, ICON, BUTTON, INPUT** · [documentHeader](../renderer/document/header.js) composes the quiet semantic ellipsis with the existing menu helper. Location commands retain the current workspace context. Tabs manage arrangement and Files manages physical changes. [Desk media](../renderer/document/media.js) groups existing direct page and zoom controls using semantic icons and the native page field. Inbox keeps its own composition.

**[DD-2A continuity](document-desk-refinement/dd-2a/approval.md) · Product approved.** The functional guarantees apply through presentation changes. Under SEL-03 and TIP-01 reveal the whole selected tab and Close in its own strip on activation and restoration. Keep deliberate horizontal browsing on unrelated updates. Under A4, TYPO-06 and BUTTON, constrain the document column to the pane, give the Markdown name priority, retain full location disclosure and let wrapped commands scroll locally in short splits. Keep mode and saving access as specified in DD-3 and direct media actions. [Adjustment owners](ui.md#adjust-document-continuity) · [Measured comparisons](document-desk-refinement/dd-2a/Gallery.html)

Product approved the completed desk adoption, verification and final drag-collapse and reopening behavior at `bb616fb`. A4 and EX-RAIL retain independent rail and split geometry. [Desk review, captures and qualifications](phase-7/implementation-7-2/README.md#final-rail-gesture)

| Convention | Desk application |
| --- | --- |
| A4, SPACE-04/07, BORDER-02 | The desk rail has a 170 px open floor, closes at 140 px and reopens at 160 px during a drag. Its divider remains available at the closed edge and announces visibility or displayed width. The desk retains the preferred width across closure and viewport constraints, the 7:3 Files/Tasks allocation and the 12 px insets. Nested splits own their direction and share. Dashboard Files separators remain visual. |
| ICON, MENU, TYPO, BUTTON | Historical Phase 7.2 composition, superseded by [DD-1](#document-desk-sidebar). One folder/title button opens the logical workspace. Quiet disclosure and file commands share the Files tree owner. The desk search and New folder action sit together. The Tasks heading uses the semantic Tasks icon and shared Add task command. Its internal rule belongs to the rail. |
| SEL-03, TIP-01, TYPO-06 | Each tab has a document activation button and a separately named close button in one face. Keyboard focus discloses the path below the tools without enlarging the strip. The focused header location can wrap. The three Markdown modes use the document menu check. The document toolbar wraps within its pane. |
| A4, MENU-01/03 | The rail toggle and divider retain explicit keyboard operation. The toggle’s context menu opens the existing Presets menu when the rail is closed. Each tab can retain a logical workspace alongside its physical file. Layout restore and file/Plan commands use the existing permission checks. |

## Phase 7.1 · Project, Resource and Files

Product gave final approval to Phase 7.1, the filename heading, the Files pane shares and minima, canonical Research and its migration. Coexisting physical folders retain independent access and references. [Roadmap](phase-7/README.md) · [Original measurements](phase-7/implementation-7-1/README.md) · [Refinements and screenshots](phase-7/implementation-7-1/refinements/README.md)

| Convention | Production application |
| --- | --- |
| A1/A4, B1/B2, C0 | Files spans the 376 / 460 px reference tracks in the ordinary arrangement. The workspace strip uses Files, Tasks, Progress in fixed order. The shared header owns the separator and creation/expansion controls. |
| C1, MENU, SEL | The folder/title heading opens the logical workspace root. Relative crumbs preserve physical attached targets. Name, Modified and Created headings own sorting. Selection previews the eligible file in an open pane. Keyboard or double-click Open routes to the desk. The context menu owns compact explicit preview and expanded show/hide, including on the empty list. |
| C1, D9 | Files & Data saves the expanded preview default immediately for the library. Each logical workspace may override it until library switch or restart. Pane proportions, minima and visual separators belong to the dashboard. The independent desk uses its own draggable divider. |
| C1 / TYPO-08 | The selected filename occupies the preview's heading row, including when its content type has no preview. Empty selection shows **Preview**. At a narrow width, the visible name ellipsizes and the full heading remains accessible. |
| E1–E4 / Resource identity | The Research card, artwork, headings, selectors and live record routes use the physical Research workspace. A separate legacy folder retains its literal name and identity. History can display an original pledge or captured Plan route while filtering and opening through current workspace paths. |
| C3, C6, MOTION-04 | Workspace Tasks retains disclosure and replaces its presentation. Workspace Progress uses the scoped rolling month or year-filtered annual list. On all three dashboards, expanded Progress fits seven rows of square cells to the content width, with a 1 px cell gap and 16 px clearance before the scrolling list. [Annual grid calibration](annual-progress/README.md) · Files preserves its live tree and list throughout the 220 ms frame and applies the 110 ms treatment only to a visible preview. |

## Reading and updating an entry

The [shell](#phase-51-dashboard-shell), [panel headers](#phase-52-dashboard-panel-headers) and [working windows](#phase-53-working-windows) record the Phase 5 applications of these conventions.

Keep a stable ID when moving or renaming its implementation. Each entry identifies scope, convention, decision status, current owner or ownership gap, applicable exception IDs and verification. A proposed future path cannot serve as evidence that an implementation exists.

| Classification | Meaning |
|---|---|
| **Approved** | The product owner accepted the stated rule. Record the approval reference and scope. Phase 2 is the approval reference for the architectural rules below. Approval of ownership leaves individual visual choices open. |
| **Observed** | Verified in source or a named baseline. Preserve functioning behavior during unrelated work. Changing this status to Approved requires a decision. |
| **Proposed** | A candidate convention or owner. Record the intended outcome and who needs to decide before adopting a new shared design. |
| **Adjustable value** | A parameter of a convention. Record its global, family or feature scope and source property/selector. A numeric value belongs in source. Its existence gives no approval for a new visual treatment. |
| **Exception** | A scoped departure with its own ID, rationale, owner, review trigger, check and approval status. Recording an existing departure does not approve extending it. |

For a new entry, use the columns below. For an approval, add the dated product decision or link to it in the status cell. For a replacement, retain the ID or point the retired entry to its successor. When an implementation changes, update its owner and verification link in the same change. Use the dated baseline for comparison and store a later record for an approved change in appearance.

## Phase 5.1 dashboard shell

**Product approved the Phase 5.1 implementation**, including the current shell composition and bottom-bar appearance. The dimensions were provisional at Phase 5.1. Product approved 376 / 460 px as reference defaults after the complete Phase 6.3c Home review. The shared allocation and operational destinations continue to govern the three full dashboards. [Specification](phase-5/reconciliation/product-specification.md) · [Screens, trials and qualifications](phase-5/implementation-5-1/README.md)

| Existing convention | Current full-dashboard application |
| --- | --- |
| SPACE-04/07 · A1/A4/E2.2 | Home and both full workspaces consume one pair of card-driven track heights. Files spans the applicable rows. Tasks and Progress occupy the parent grid directly. Ordinary updates and Home disclosure preserve the allocation. The desk retains its own rail and pane rules. |
| INPUT-07 · A1 | A single named native input occupies the search row and uses the panel surface. Home searches the library. Each workspace searches its owner and permitted attached folders. The earlier joined-field recipe remains available for a connected field. |
| UI-LAYOUT / BUTTON / SEL · A2 | Four right-aligned equal peers take the natural width of the widest. The current dashboard route uses the accent fill and exposes `aria-current="page"`. Unavailable routes are disabled. Presets uses the existing command menu. |
| BUTTON-01/08 / ICON-01–05 · A3 | The five idle actions have named, borderless icon targets at the left. The footer occupies its actual height including wrapping. Oath reports its existing live state until its functional reconstruction. |
| TYPO-08 · E2.1 | Resource artwork uses one actual square side to derive equal outer-edge insets. The label stays whole as the square shrinks and the strip scrolls. Physical Resource identities and existing library references keep their established meanings. |

Library switching uses Settings → Files & Data. Individual attachments use the Project card context menu. The existing attached-folder detach command is also available. The category editor in Settings → Workspaces configures folder defaults for subsequent Project creation. [Adjustment owners](ui.md#adjust-the-phase-51-dashboard) · [Approved decisions](phase-5/decisions.md)

## Phase 5.2 dashboard panel headers

**Product approved the implementation on 5 December 2026.** The original header construction, separator dimensions and responsive behavior apply on Home, Project and Resource. The post-Phase 7 values above govern typography, icon assignments and action placement. Product approved the 376 / 460 px reference tracks in Phase 6.3c. [Command matrix, screenshots and measurements](phase-5/implementation-5-2/README.md)

| Convention | Current application |
| --- | --- |
| B1 · UI-PANEL / ICON / TYPO | A decorated panel heading occupies the leading edge. An optional control is centered on the entire row. At actual collision it moves intact to its own centered row. The same DOM nodes retain focus and the first line retains its minimum height. An absent center takes no track. |
| B2 · BUTTON / MENU | Quiet, named creation precedes expansion when the corresponding operations exist. Tasks and Progress open their real editors. The Plan plus enters Planner's creation flow for today, including when a Plan already occupies the active slot. Files opens the shared command menu with folder-specific permissions. |
| B2.1 · SPACE / BORDER | Every compact main header owns one rule. Thickness, inset, clearance above and clearance below have independent owners. The outer dashboard frame, desk, window and list separators keep their own rules. [Manual controls](ui.md#adjust-dashboard-panel-headers) |
| B3 · UI-CHOICE | Workspaces owns the main identity and category-aware Project creation. The post-Phase 7 Project status group centers when space permits and scrolls inside the available middle track at narrow widths. This supersedes its earlier trailing alignment. Resources retains its trailing disclosure. [Adjustment owner](ui.md#adjust-project-and-resource-cards) |

## Phase 5.3 working windows

**Product approved Phase 5.3 on 5 December 2026.** The post-Phase 7 calibration replaces the original 32 px identity glyph with 44 px in the shared dialog. Retain the 12 px gap and existing separator clearances. Phase 7.6 approved the Settings request at 980 × 780 px. [Specification](phase-5/reconciliation/product-specification.md#d1-common-anatomy-and-sizing) · [Original production review](phase-5/implementation-5-3/README.md)

| Convention | Owner and application |
| --- | --- |
| UI-DIALOG / ICON / TYPO | The header accepts an optional decorative identity glyph, a named heading, optional supporting description, title-line metadata and contextual controls. Progress supplies its actual date. Statistics supplies its working filters. Header close stays available. [Dialog](../renderer/ui/dialog.js) · [Semantic mappings](../renderer/ui/elements.js) |
| SPACE-02 / BORDER | Use one full content-width edge beneath the header when a body exists and one above actions when a footer exists. Each edge has its own stroke and clearances. Both use the window inset. The 12 px radius and 16/12 px density clearances retain their approval. [Adjustment owners](ui.md#adjust-working-windows) |
| UI-LAYOUT | A short prompt grows with its contents. An allocated window keeps its chosen dimensions across normal content changes. Both respect viewport limits. The body or its designated panes scroll between the header and any footer. [Dimension map](../renderer/ui/shared.css) · [Measured windows](phase-5/implementation-5-3/results.json) |
| BUTTON-01–08 / INPUT | The existing allocator sizes visible peers. Independent leading and single actions retain their intrinsic widths. Destructive confirmations open on Cancel. Native validity, pending saves and retry use the existing form lifecycle. [Keyboard, filing and Preset verification](phase-5/implementation-5-3/README.md#interaction-and-verification) |

## Phase 5.4 dashboard expansion

**C0, C2, C3 and MOTION-04.** Product approved the Home architecture and formally closed Phase 5 on 5 December 2026. Tasks and Workspaces supplied the first two destinations. The first switch icon stays anchored while the active switch gains its title. Creation precedes collapse where available. Tasks retains Add task. The Workspaces header opens the category-aware Project form. [Shared header](../renderer/ui/panel-header.js) · [Home registrations](../renderer/home/home.js)

The host owns expansion, switch, reversal, return focus and cleanup. The header uses complementary half-duration fades. Workspaces keeps its cards live and clips the moving frame. Tasks replaces its presentation and uses the same two fades for the body. Features own scroll and disclosure. The window rules, compact panel rule, dashboard tracks and expansion timing have separate adjustment paths. [Host](../renderer/ui/panel-expansion.js) · [Manual adjustment](ui.md#adjust-dashboard-expansion) · [Measurements and captures](phase-5/implementation-5-4/README.md)

## Phase 6.1 Workspaces and Tasks reconstruction

Product approved the complete Phase 6.1 implementation on 5 December 2026. Preserve current card dimensions, the 56% Project artwork coverage, 30% diagonal cut and their adjustment paths. The prototype placeholder's public redistribution rights remain unresolved. [Approval and verification qualifications](phase-6/implementation-6-1b/README.md)

| Convention | Approved production application |
| --- | --- |
| E1–E4 / TYPO-08 / SPACE-07 | Compact and expanded Workspaces share mounted cards. The Project card and category preview use one face. The four Resource squares share the size available beside the widest rendered name, with equal top, bottom and leading insets. At the protected minimum the strip scrolls. A horizontal rule separates Projects and Resources. Product approved 376 / 460 px as the dashboard reference defaults after the complete Home review. [Card face](../renderer/home/project-card.js) · [Layout](../renderer/home/home.css) |
| E3 / MOTION-01–05 | Project hover, drag feedback and neighbor interpolation are a scoped exception. Custom sorting allows center-crossing reorder within the current status and Plan tier. A drop commits through the workspace service. Cancellation restores the previous order. Effective Reduced keeps direct manipulation available. [Project reorder](../renderer/home/project-reorder.js) |
| E5–E7 / C3 / BORDER | The [approved T1 1 px rule](tasks-refinement/t1/README.md) supersedes the [Phase 6.1b](phase-6/implementation-6-1b/README.md) 0 px sibling stroke. Group and panel-header rules retain their own thickness. [Task CSS](../renderer/tasks/tasks.css) |
| B2 / D9 | Each library owns its Project sort, recent Project order, Home grouping and one grouping for all full workspaces. Custom order remains per status. The document desk retains its independent presentation. [Settings](../renderer/settings/settings.js) · [Portable choices](../contracts/preferences.cjs) |
| D2 / E1–E4 | The quiet Workspaces header plus opens Create project. A new Project requires a category. Existing Projects can keep No category or be assigned individually. Creation and Settings share one category editor. Settings alone edits and deletes categories. The library guards deletion across statuses. [Editor and access points](../renderer/home/categories.js) · [Transactions](../main/project-categories.cjs) |

## Phase 6.2 Calendar and Progress · approved

Product approved the reviewed visual treatment, dimensions and expansion behavior on 5 December 2026. Preserve the existing dimensions. All-day and spanning events count once at their start. Today's all-day events are underway. Future timed starts retain their actual priority and precede date-only starts on the same day. CAL-3 supersedes the external-source condition. External integration remains deferred.

| Convention | Implemented scope |
| --- | --- |
| B2 / C5 / MOTION-04 | Retain one scrollable Agenda and one contextual centered Back to today control. Calendar stays continuous. The native projection supplies the groups and eligibility. The Agenda owns default placement, browsing anchors and clock repainting. |
| B2 / C6 / COL-10 | Home Progress shows 30 days in six five-day columns. Its alternate body contains the selected year and that year's reports. Both use the same report projection, semantic fills and accessible cell controls. The today indicator uses the accent independently. Count each eligible saved workspace/day report once, including explicit zero ratings and reflection-only reports. |
| C0 / MOTION-04 | Only available destinations appear. Progress uses the established 220 ms travel and 110 ms header/body halves. Outgoing inert visuals preserve nested scroll offsets. The dashboard uses the approved 376 / 460 px reference tracks. |
| D9 / SEL | Settings hosts historical Tasks, Plans, Oaths and Activity, plus the existing Statistics command. Library appearance and device overrides have separate labels. |

[Phase 6.2 approval, screenshots and verification qualifications](phase-6/implementation-6-2/README.md) · [Manual adjustment](ui.md#adjust-calendar-and-progress)

## Phase 6.3 Planner, Home Plan and immediate Regular Oath

Product approved the 6.3b implementation and verification of dated Plans, Planner, immediate Regular Oath, persistence, recovery and permissions. R1–R5 continue to govern these operations. Product approved Phase 6.3c including the final compact Plan and side-entry refinements, and formally closed the commissioned Phase 6 reconstruction. [Phase 6 closure](phase-6/README.md) The dashboard reference defaults are 376 / 460 px. Planner, Add to Plan, Oath windows, complete center cards and column proportions retain approval. [Lifecycle decisions](phase-6/plan-oath-lifecycle.md) · [Functional approval](phase-6/implementation-6-3b/README.md) · [Visual review and measurements](phase-6/implementation-6-3c/README.md)

| Existing convention | Application |
| --- | --- |
| D4 / D1 / INPUT | Planner uses the shared allocated dialog with independently expandable dated cards, one scrolling collection, centered native date navigation and right-aligned New Plan. A provisional replacement stays local until a deliberate commit. |
| D4.4 / D5 / SEL | Add to Plan and Make an Oath use the same item identity and a native row button with pressed state. The task mark describes completion. A workspace retains its artwork and a file retains its glyph. Existing membership is distinct from a pending pick. |
| D5 / BUTTON / ICON | Make and Review are separate. The active bottom bar shows the Oath icon and time remaining, then Fulfilled until the user ends the Oath. Keep Oath is the safe initial choice for an early exit. Confirmed Break uses the existing destructive treatment. |
| C4 / D4 / D5 | One Plan card puts its title at the leading edge and its time and permitted commands at the trailing edge. In Planner the disclosure controls only its own body. Editable times open rescheduling. Trash identifies the exact active or scheduled record for confirmation. In an editable body the item rail precedes the ordered rows, Add spans the content width and Finish stands separately. Make selects pledged work. Review displays the selected entries in Plan order. |
| C4 / MOTION-04 | Home registers Plan as a replacing body. Its three scroll regions show earlier dates, all records on the selected date and later dates. Compact Plan uses the shared executable task row with its title, checkbox, location and applicable Oath state under the single collection rail (45.1B). The side entries show a single-line note or italic “No note”, secondary date and time, and a named status glyph. The three headings are centered. The selected date gets 2.3 shares to either side's one. At constrained widths the date occupies the upper row above equal side regions. The ordinary switching order from CAL-3 is Calendar, Plan, Tasks, Workspaces, Progress. |
| D4.4 / D5 / ICON / BUTTON | Add to Plan uses its semantic window glyph and a folder path with chevrons. Review your Oath explains the permitted scope and external limitations, then shows the original declaration with its scroll emblem and internal rule. The early-exit footer puts framed Break on the left and principal Keep on the right. A fulfilled due choice states what Update and Continue will do. |

[Planner and Plan-card adjustment paths](ui.md#adjust-planner-and-the-regular-oath) · [Plan and Oath ownership](design-system.md#phase-63b-planner-and-regular-oath) · [Final presentation review](phase-6/implementation-6-3c/final-presentation/README.md)

## Approved iconography

On 3 December 2026, product confirmed final visual approval after reviewing all thirteen screenshots. ICON-01 through ICON-06 and all nine associated product decisions are closed. [Implementation evidence and scoped exceptions](phase-4e/implementation-review/README.md) · [Manual edits](ui.md#adjust-iconography) · [Investigation baseline](phase-4e/README.md)

| ID | Owner and rule | Verification |
| --- | --- | --- |
| ICON-01 | Features request a semantic intent. [icon-names.mjs](../renderer/ui/icon-names.mjs) assigns its official Lucide name. The [factory](../renderer/ui/elements.js) applies its independent size role and renders the complete local definition. | Verify the official geometry, name resolution, target and role. [Post-Phase 7 evidence](icon-refinement/README.md) |
| ICON-02 | [Foundations](../renderer/ui/foundations.css) own ordinary 16, compact 14, object 17 and disclosure 14 px and the 2-unit stroke. [Shared CSS](../renderer/ui/shared.css) applies proportional stroke, currentColor, round caps/joins and no fill on a 24-unit grid. | Measure the SVG viewport and transformed stroke separately in all preference combinations. |
| ICON-03 | The command or row owns the target, alignment and gaps. File tools, dialog and tab close, rail, calendar navigation, checkbox and resize regions retain their component geometry. | Check actual bounds, 8 px ordinary gap and centered 14 px cross inside the 24 px tab control. |
| ICON-04 | Glyphs inherit component paint. Card arrows use supporting text. Existing domain and focus roles retain their owners. | Classic appearance and contrast matrix, default and Blue accent, real commands. |
| ICON-05 | The interactive owner supplies its name, state, keyboard behavior and tooltip where applicable. Redundant SVG is hidden from the accessibility tree. Geometry stays fixed across preferences. | Actual AX snapshots, expanded/collapsed, disabled, focus, period and rail transitions. |
| ICON-06 | Select any icon in the pinned vanilla Lucide catalogue by editing one mapping value. This supersedes editing locally drawn paths under ICON-01 and ICON-06. Shared weight, role dimensions and scoped exceptions retain their owners. | [Adjustment workflow](ui.md#adjust-iconography) · [Consumer index](icon-refinement/intents.md) · [Reversible substitutions](icon-refinement/trials.json) |

## Approved boundary geometry

The 2 December 2026 Phase 4D brief approves BORDER-01 through BORDER-07. Product reviewed the twelve production captures and reversible adjustment evidence and gave final visual approval on 2 December 2026. BORDER-01 through BORDER-07 are closed. [Production captures and measurements](phase-4d/implementation-review/README.md) · [Manual edit paths](ui.md#adjust-boundary-geometry)

| ID | Approved convention and owner | Acceptance and scope |
|---|---|---|
| BORDER-01 | Foundations define a stable 1 px primitive and independent surface, control, separator and floating-frame widths. Shared dashboard CSS owns its protected 1 px layout edge. Themes supply paint. | Widen each role independently. Dashboard header inset stays 1 + 14 = 15 px, including Files. Dashed, transparent and absent edges keep their purpose. |
| BORDER-02 | Controls 6, full dashboard panels 8, content cards 8, dialogs 12, menu/results 8 and covers 10 px. The desk owns an independent 8 px rail-panel radius. | Change one family and inspect an unrelated equal-valued neighbour. The 13 px paper, 7 px notice, reader imagery, Settings preview and task location list retain scoped geometry. |
| BORDER-03 | The exposed perimeter owns corner clipping. Gallery cards clip their flush image and caption. Inset surfaces own their frames. | Inspect all four corners and hover paint. Connected interior ends remain square. The existing search and segment seams have deferred reviews in 4G/structural conventions and 4H respectively. |
| BORDER-04 | Shared keyboard outlines use 2 px at −2 px, with 1 px at −1 px on fields. Object selection uses a 2 px inset stripe. Drag and insertion marks remain separately owned. | Tab to both ends of a scrolled group, selected file, destructive/primary actions and clipped fields. Preserve focus return, native checkboxes and glyphs. |
| BORDER-05 | Existing content rules share a width. Inbox and file row floors use the participating separator width. The visible divider stroke has its own owner. | Verify 16/12 px of clearance per side of a modal rule, 5 px interaction tracks in both orientations, keyboard resize, cancellation and saved allocations. |
| BORDER-06 | Dialog, popover and notice rules own their shadow geometry. Preserve theme shadow paint, backdrop and native tooltip ownership. | Vary dialog elevation independently. Dashboard panels, content cards and search results remain flat. |
| BORDER-07 | All geometry is in CSS pixels and independent of theme, accent, text size and density. Document justified theme overrides and scoped exceptions with their check. | Protect SPACE-01–07, text growth, viewport caps and interaction targets. Forest remains lab-only. [Appearance, spacing and restoration evidence](phase-4d/implementation-review/README.md#verification) |

## Approved colour conventions

The Phase 4A brief of 29 November 2026 approves the following conventions. The final Phase 4A brief approves the Classic canvas, panel, card, floating surfaces, primary and supporting text, decorative lines, backdrops and shadows from the [original review](phase-4a/2026-11-29/README.md). The [closing decision](phase-4a/2026-11-29-final/README.md) approves all refined Classic values with the original heatmap opacity stops.

| ID | Approved convention | Implementation and verification |
|---|---|---|
| COL-01 | A concrete theme owns its intrinsic scheme and default accent. A user can independently select an accent override or Theme default. | [Catalog and migration](../contracts/preferences.cjs), [appearance binding](../renderer/ui/appearance.js), [production persistence test](../test/design-appearance.desktop.mjs). |
| COL-02 | Classic Light and Classic Dark establish a neutral, prototype-inspired default identity. | [Theme definitions](../renderer/ui/themes.css), [measured prototype roles](phase-4a/2026-11-29/prototype.json). |
| COL-03 | Keep Forest Light and Forest Dark available exclusively in the developer laboratory. | Named Forest Light and Forest Dark definitions in theme CSS. Both can be inspected in the lab. [Disposition of the earlier palette](phase-4a/2026-11-29/README.md#forest-candidates). |
| COL-04 | Themes use the same production components and semantic roles. | [Shared CSS](../renderer/ui/shared.css), [bundle-graph checks](../test/design-foundation.test.mjs). |
| COL-05 | Classic canvas, dashboard panel and nested card alternate surfaces. Each role has its own edit point. | `--paper`, `--panel`, `--card` in theme CSS. [Collection cards](../renderer/home/home.css), [report and statistics cards](../renderer/progress/progress.css). |
| COL-06 | Use the accent for meaningful actions, active states and contextual indicators. Preserve the rest of the identity when overriding it. | Accent blocks assign only interactive properties. The [lab test](../test/design-lab.desktop.mjs) compares surfaces, feedback, data, fonts, corners and borders across overrides. |
| COL-07 | Independently adjust interactive text, solid fill, hover fill and on-fill text. | `--accent-text`, `--accent-fill`, `--accent-hover`, `--on-accent`. The outline/selection mark uses `--accent-indicator`. [Shared controls](../renderer/ui/shared.css) and [active Oath](../renderer/oath/oath.js). |
| COL-08 | Feedback, destructive actions, priorities, heat intensity and statistical series have accent-independent paint. | [Confirmation action](../renderer/ui/dialog.js), [document save status](../renderer/document/document.js), [task metadata](../renderer/tasks/tasks.js), [progress and chart roles](../renderer/progress/progress.css). |
| COL-09 | Each theme owns one accent-independent activity colour and a separate neutral zero. Positive levels use the shared opacity stops over the panel, with full activity at 100%. Levels 1–4 use 10%, 30%, 60% and 100%. Active fills increase in prominence. Verify distinct levels, keyboard focus and exact day information available through accessible names and inspection. | [Theme values and shared sRGB composition](../renderer/ui/themes.css), [production cells](../renderer/progress/heatmap.css), [reversible edit evidence](phase-4a/2026-11-29-final/heat-adjustments.json). The approved weights have one shared edit point. |
| COL-10 | Verify readable text and meaningful control/graphic contrast automatically in every offered combination. For heatmap intensity fills only, record panel contrast descriptively. All applicable text, focus, indicator and other graphical thresholds still apply. | [WCAG measurement](../test/design-lab/contrast.mjs), [Electron matrix and rendered action checks](../test/design-lab.desktop.mjs), [results](phase-4a/2026-11-29-final/contrast.json). |

### Phase 4H selection controls

Product visually approved the standalone implementation and closed SEL-01–09 and decisions A–G on 3 December 2026 after reviewing all eighteen requested screenshots. [Production evidence and decision record](phase-4h/implementation-review/README.md).

| Convention | Implemented rule |
|---|---|
| SEL-01 · Meaning | A filled choice identifies the current mode. Compact selected objects use a restrained stripe. A new framed Plan pick gains an inset indicator. |
| SEL-02 · Construction | UI-CHOICE composes native buttons in a named group. The feature supplies identifiers, labels, availability, accepted value and activation. |
| SEL-03 · Active modes | Family mappings select accent fill, on-accent text, accent hover and indicator frame. Markdown modes use the scoped menu treatment in DD-3. |
| SEL-04 · Objects | File, active-descendant result and Inbox rows share a 2 px leading stripe. Pending Plan picks have a 1 px inset inside the existing frame. The feature owns each object's meaning. |
| SEL-05 · Interaction | Resting selection survives blur. Hover and hold have independent mappings. A filled active control receives on-accent keyboard focus. |
| SEL-06 · Connected faces | An internal join has square corners and one physical border on the following inline-start edge. Either selected neighbor supplies indicator paint. Exposed corners retain the control radius. |
| SEL-07 · Allocation | Existing fonts, targets and density apply. Features allocate group width. A clipped keyboard target scrolls locally by the necessary distance. |
| SEL-08 · Operation | Native Tab stops and explicit Space, Enter or pointer activation. Pressed buttons expose their complete label and count. Object, route and native input semantics remain feature-specific. |
| SEL-09 · Adjustment | Shared CSS owns the mode mappings and row stripe. Plan owns its pending inset. A feature owns its group width. Independent production trials and the Components specimen exercise those owners. |

## Approved typography conventions

The Phase 4B implementation brief approves the rules and initial values below. The rendered result is available for [visual review](phase-4b/implementation/README.md).

| ID | Approved rule | Owner and verification |
|---|---|---|
| TYPO-01 | Centralize offline faces, family stacks, available weights and primitive sizes. Classic uses the platform UI sans stack. Forest retains its bundled families. | [Foundations](../renderer/ui/foundations.css), [observed glyph faces](phase-4b/implementation/production/light/type.json). |
| TYPO-02 | Map seven primitive sizes through nine shared UI roles. The post-Phase 7 panel title uses the new scalable 18 px step with 1.25 leading. Cards retain 16 px at Standard. Both Classic schemes share one mapping. | [Theme mappings](../renderer/ui/themes.css), [lab checks](../test/design-lab.desktop.mjs). |
| TYPO-03 | Page, window, panel, card and section titles each have an edit point. Retain heading semantics. | [Shared role consumers](../renderer/ui/shared.css), [independent panel and card edits](phase-4b/implementation/lab/type-samples.json). |
| TYPO-04 | Give actionable content its content role, commands and field captions their control role, entered values their body role, and auxiliary information its supporting or metadata role. | [Shared controls](../renderer/ui/shared.css), [calendar](../renderer/home/event-agenda.js), [production role checks](../test/typography-review.mjs). |
| TYPO-05 | Scale text and unitless leading at 1, 17/15 and 19/15. Use local wrapping, focus disclosure and independent scrolling where content grows. | [Root preferences](../renderer/ui/foundations.css), [breakpoint and menu measurements](phase-4b/implementation/production/light/type.json). |
| TYPO-06 | Document typography owns a separate scalable base. Reading and Live Preview share prose. Source and code use monospace. Reading width, syntax, math and PDF keep their dedicated owners. | [Document mappings](../renderer/document/document.css), [live decorations](../renderer/document/live-preview.js), [manuscript test](../test/manuscript.desktop.mjs). |
| TYPO-07 | Use the production definitions, components and appearance binding in the developer lab. Record a local departure with its owner, scope, reason and check. | [Lab specimen](../test/design-lab/lab.js), [bundle graph](../test/design-foundation.test.mjs), [verified qualifications](phase-4b/implementation/README.md#exceptions-and-verification). |
| TYPO-08 | Keep short commands, navigation, segmented labels, label/count pairs and fixed Resource names intact under ordinary conditions. Wrap tasks, menu commands and authored text at word boundaries. Reserve mid-word breaks for overlong unbroken content. File and Project names may wrap or truncate with keyboard access to their full value. | [Shared labels, content and segmented controls](../renderer/ui/shared.css), [collection cards](../renderer/home/home.css), [shared task row](../renderer/tasks/tasks.css). [Production verification](phase-4b/implementation/README.md#final-wrapping-refinement). |

## Approved spacing and sizing conventions

Visual review approved the SPACE-01–07 values on 1 December 2026. The closure probes verified the shared full-dashboard inset and list-row padding at their source declarations and the scoped 12 px document rail. [Measured adjustments and final disposition](phase-4c/closure/README.md)

Product approval covers SPACE-01 through SPACE-07 and the Classic mappings below. The [manual adjustment guide](ui.md#adjust-spacing-and-sizing) identifies the edit points. The [implementation review](phase-4c/implementation/README.md) contains production measurements, screenshots and the exceptions exercised.

| ID | Convention and scope | Implementation owner and verification |
|---|---|---|
| SPACE-01 | Use the fixed 4, 8, 12, 16, 24, 32 and 48 px foundation in either density. A specific hit area, track or inset may have a component dimension outside that scale. | [Foundations](../renderer/ui/foundations.css) and [measured laboratory bars](../test/design-lab/lab.js). |
| SPACE-02 | Give recurring relationships separate owners. Peer commands use 8/6, captions use 8, related items use 12/8, form groups use 16/12 and list row padding uses 8/4 (Comfortable/Compact). Full panels retain a 14 px inner inset, 6 px header top and 36 px minimum first row. B2.1 distributes the former 8 px clearance around the panel rule. D1 gives each applicable modal edge 16/12 on either side. | [Shared components](../renderer/ui/shared.css), [task rows](../renderer/tasks/tasks.css), [history](../renderer/progress/progress.css), [file rows](../renderer/workspace/workspace.css), [panel clearances](phase-5/implementation-5-2/README.md) and [window clearances](phase-5/implementation-5-3/README.md#adjustment-trials). |
| SPACE-03 | Ordinary commands use a 36 px minimum, 6 × 12 padding and 8 px internal gap. Compact commands use a 24 px minimum, 2 × 8 padding and 4 px gap. Icon-only minima are square. Footers use 16 px inline padding. Fields retain 8 × 12 padding and a 36 px floor. Controls grow with text. Clickable content, check targets and glyphs have their own dimensions. | [Shared CSS](../renderer/ui/shared.css), [production-backed specimens](../test/design-lab/lab.js) and [pointer and keyboard checks](../test/spacing-review.mjs). Preserve larger targets, including the 28 px dialog close and 44/66 px capture actions. |
| SPACE-04 | Layout owners define tracks, bounds, viewport caps and scroll regions. Keep document split shares and rail widths under their saved layout owners. | [Dashboard tracks](../renderer/ui/shared.css), [workspace spans](../renderer/workspace/workspace.css) and [desk](../renderer/workspace/desk.css). Check full, reduced and stacked width, local scrolling and saved dimensions. |
| SPACE-05 | Compact remaps named intervals. Density, text size, theme and application zoom have independent inputs. Text can wrap and controls can grow while adjacent panels remain stable. | [Shared density mappings](../renderer/ui/shared.css), [rail interval](../renderer/workspace/desk.css) and [six-combination production matrix](phase-4c/implementation/light/geometry.json). |
| SPACE-06 | Aesthetic theme overrides use the same semantic roles and production components. Document the owner, scope, reason and acceptance check for dimensional exceptions. All four current themes use the shared dimensional defaults. | [Shared dimensions](../renderer/ui/shared.css), [four-theme lab](../test/design-lab.desktop.mjs) and the scoped exceptions below. Forest remains a lab candidate. |
| SPACE-07 | Home and full Project/Resource workspaces share canvas, cover, navigation, title/context, search and panel bounds. Cover→nav 12, nav→title 14, title→subtitle 4 and title→search 14 stay constant. Search→panels and both panel gaps share **one** 12/9 value. Long content can grow. Views own the subdivisions and scroll bodies within those bounds. | [Dashboard layout](../renderer/ui/shared.css), [Home](../renderer/home/home.css), [workspaces](../renderer/workspace/workspace.css). Check actual edges within 1 CSS px and temporarily change the panel-gap owner across all three views. [Side-by-side evidence](phase-4c/implementation/alignment.png). |

## Ownership records

The first column names the decision narrowly. The current-owner column names the source to inspect even for proposals. A dash in the exception column means no registered exception.

| ID and scope | Status and convention | Current implementation or proposed owner | Exception | Verification |
|---|---|---|---|---|
| UI-THEME (application chrome) | **Approved architectural owner.** The same components consume semantic roles in every theme. The approved colour relationships are recorded above. Classic Phase 4A values are approved. | [themes.css](../renderer/ui/themes.css) owns static role and accent mappings. [appearance.js](../renderer/ui/appearance.js) applies the selected identity and its intrinsic scheme. Settings supplies dynamic artwork and placement. | EX-PDF, VIS-OATH | [Phase 4A lab and production checks](phase-4a/2026-11-29/README.md). |
| UI-TYPE (application typography) | **Approved.** TYPO-01 through TYPO-08 define ownership, mapping and scaling. | [Manual adjustment paths](ui.md#adjust-typography), [semantic mappings](../renderer/ui/themes.css), [document mappings](../renderer/document/document.css). | Native select, heatmap labels, syntax and embedded content as documented in the review. | [Production and laboratory review](phase-4b/implementation/README.md). |
| UI-FOUNDATION (global values) | **Approved spacing scale and ownership.** Foundations own the spacing scale, stable stroke unit, shared radius defaults and explicit Reduced motion. BORDER-01–07 govern each boundary family. | [foundations.css](../renderer/ui/foundations.css) supplies the shared values. Component dimensions, dashboard geometry, focus-stroke widths and feature dividers retain their respective selectors. | MOTION-01 governs live OS reduction and explicit Reduced. | [Two reversible edits](ui.md#try-two-shared-adjustments). |
| UI-FIELD (labeled native controls) | **Visually approved and closed, INPUT-01–09.** Callers supply labels, values, validation and choices. | [field.js](../renderer/ui/field.js) owns the native input/select/textarea factory. [shared.css](../renderer/ui/shared.css) owns paint. [forms.js](../renderer/ui/forms.js) owns the library picker. | Feature-specific markup remains local. | [Rendered field, selection and validation](../test/design-lab.desktop.mjs). |
| UI-ACTION · Buttons and icons | **Visually approved, BUTTON-01–08, SPACE-03 and ICON-01–06.** The feature chooses the action and its prominence. The dialog owns submission and responsive footer allocation. | [Native factory](../renderer/ui/elements.js), [button paint](../renderer/ui/shared.css), [dialog](../renderer/ui/dialog.js). | Domain status, clickable content and feature-owned groups have scoped owners. | [Production review](phase-4f/implementation-review/README.md) and [edit paths](ui.md#adjust-buttons). |
| UI-DIALOG · Working dialogs | **Phase 5.3 approved.** One native form owns identity, applicable edges, sizing, dismissal, validation and guarded actions. | [showDialog, askName and confirmAction](../renderer/ui/dialog.js) and [window CSS](../renderer/ui/shared.css). Each consumer owns its commands, body and data. | Statistics omits the action footer. Bodyless confirmations have a footer edge only. | [Renderer and launcher evidence](phase-5/implementation-5-3/README.md). |
| UI-PANEL · Dashboard and compact panels | **Product approved Phase 5.2, 5 December 2026.** Six dashboard identities share header construction. Features own operations and scroll bodies. | [Header and command construction](../renderer/ui/panel-header.js), [icon catalogue](../renderer/ui/elements.js) and [shared geometry](../renderer/ui/shared.css). | EX-RAIL | [Live sizes, responsive behavior, creation and separation](phase-5/implementation-5-2/README.md). |
| UI-CHOICE · Joined single choices | **Visually approved and closed, SEL-01–09.** Features supply the current option set, committed selection and callback. | [choice.js](../renderer/ui/choice.js) composes native buttons. [shared.css](../renderer/ui/shared.css) owns the face, state and seam. | Home status, Statistics, Plan type and History category. Markdown modes moved to the document menu in DD-3. Inbox moved to a quiet filter menu in D7. | [Release checks, comparisons and exceptions](phase-4h/implementation-review/README.md). |
| UI-LAYOUT · Screens and bounded regions | **Approved, Phase 2.** Features own composition. Preserve spatial stability, independent scrolling and working focus/resize behavior. SPACE-04/07 govern shared dashboard bounds and feature-owned tracks. | [Home grid](../renderer/home/home.css), [Workspace allocation](../renderer/workspace/workspace.css), [rail and splits](../renderer/workspace/desk.css), shared dashboard variables in [shared.css](../renderer/ui/shared.css). | — | [Fractional-width measurements and scroll probes](baselines/0.4.0-internal.1/screens/measurements.json), [navigation](../test/navigation-desktop.mjs) and [desktop workflow](../test/desktop.mjs). |
| UI-LAB (design verification) | **Approved architecture, implemented in Phase 3.** Each visual convention requires its own approval before the lab can serve as its authoritative visual reference. | [Specimens](../test/design-lab/lab.js) mount production factories with synthetic content. [Launcher](../test/design-lab/launch.mjs) creates temporary build and profile. | None | [Bundle and dependency checks](../test/design-foundation.test.mjs), [lab checks](../test/design-lab.desktop.mjs), [observed captures](phase-3/README.md#laboratory-screenshots). |

## Exception record

**EX-RAIL (SPACE-02/04/07, approved scope).** The document desk owns the resizable rail, its 12 px outer inset, the compact Tasks list inset and ordinary 7:3 allocation. [DD-1](#document-desk-sidebar) uses the shared panel header at its own inset. Narrow wrapping, minimum list height, scroll and expansion are local to the desk. Recheck them with saved resize, long names and keyboard focus when header geometry, typography or rail spacing changes. [Historical measurements](phase-4c/implementation/light/geometry.json) · [DD-1 geometry](document-desk-refinement/dd-1/observations.json).

**Existing component allocations (SPACE-02/03/04, retained).** Dashboard navigation has a 33 px floor, search a 44 px floor, dialog close a 28 px target. Document tools, tabs, split handles, image cards and heatmap cells retain their component-specific allocations. The dense task properties stack and Quick Add destination tiles keep their local internals. Recheck each in its component phase against enlarged text, reachable actions and the relevant production capture. [Shared controls](../renderer/ui/shared.css) · [Desk](../renderer/workspace/desk.css) · [Task](../renderer/tasks/tasks.css) · [Capture](../renderer/capture/capture.css).

**EX-PDF (document paper, observed).** Parent UI-THEME. PDF page backing and native text selection retain fixed colors in both modes, inside theme-aware chrome. [themes.css](../renderer/ui/themes.css) owns `--pdf-paper` and `--pdf-selection`. [document.css](../renderer/document/document.css) applies them to the page and text layer. Review these roles against the same translucent PDF and selection in both modes before adopting a new treatment. The [desktop workflow](../test/commitments.desktop.mjs) exercises the viewer. Paired PDF screenshots remain pending.

## Baseline and decision records

Keep these categories separate when triaging a later change. Each row records a finding or approved direction, its disposition, and evidence. The [baseline report](baselines/0.4.0-internal.1/README.md) remains the source for measured values and first-run results.

| Category | Record and disposition | Evidence |
|---|---|---|
| Functional observations and defects | **FUNC-COUNT** · The greeting includes work starting later today while the task panel places it in Future. The discrepancy is verified. The intended meaning and any change to counting or wording require product input. **FUNC-SEARCH** · Two scoped search results intermittently failed to appear in desktop tests. Track the user-visible symptom independently of the test outcome. Root cause remains open. | [Findings](baselines/0.4.0-internal.1/README.md#verified-defects-and-qualifications), [Home greeting](../renderer/home/home.js), [task grouping](../renderer/tasks/tasks.js), [search](../renderer/ui/context-search.js). |
| Visual and structural inconsistencies | **VIS-HEADER** · Phase 4C aligned Collections/Progress and Files/Tasks through shared header insets and minima. **VIS-OATH** · Phase 4A corrected the low-contrast dark Oath foreground using the shared action pair. The original mismatches remain in the baseline captures. | [Geometry and header alignment](baselines/0.4.0-internal.1/README.md#geometry-and-responsive-behavior), [dark Oath capture](baselines/0.4.0-internal.1/screens/dark/oath-workspace.png), [Oath control](../renderer/oath/oath.js). |
| Test reliability | **TEST-SEARCH** · Both search scripts passed individually on retry. The aggregate desktop run still failed on workspace search. Keep first-run and retry results. **TEST-TEMP** · The recovery interruption fixture timed out with the Windows short temporary path. The full domain suite passed using its canonical path. Record which path was used. | [Initial, retry and aggregate results](baselines/0.4.0-internal.1/README.md#test-results). |
| Prototype divergence | **GAP-HUB** · Dashboard-wide expansion and panel switching, Resource collapse, richer card art/sorting and provider calendar views differ. Standalone already has working Plan and task editors and an offline task agenda. Prioritize each workflow separately if requested. | [Current native Hub verification and comparison](baselines/0.4.0-internal.1/README.md#current-obsidian-verification-and-product-differences). |
| Approved architecture and future composition | **DIR-FOUNDATION** and **DIR-LAB** are implemented for the Phase 3 scope. **DIR-COMPOSITION** covers later work on the shared families. Product approval remains specific to the named convention and consumer scope. | [Migration status](design-system.md#migration-tracking), [extraction and qualifications](phase-3/README.md). |

## Approved buttons

Product approved BUTTON-01 through BUTTON-08 and the revised decisions A–G on 3 December 2026. Product reviewed the implementation report, verification evidence and production screenshots and closed all eight conventions and all seven decisions. Final approval covers the Keep Oath / Break Oath hierarchy, responsive equal-width footers with intrinsic and wrapping fallbacks, and whole-command wrapping in the bottom bar. The initial investigation remains the before record. [Decisions, exceptions and evidence](phase-4f/implementation-review/README.md)

| ID | Convention and authority | Verification |
| --- | --- | --- |
| BUTTON-01 | Features construct repeated commands with the native `button()` and own the operation, name, optional symbol and presentation. `showDialog()` owns form validation, submission, busy protection and focus. | Native pointer, Space and Enter activation, real confirmations and deterministic Preset save. |
| BUTTON-02 | Shared CSS maps ordinary, principal, quiet, framed destructive and filled destructive confirmation to the existing semantic theme roles. The framed foreground has its own mapping. | Both Classic themes, default and Blue accent, and reversible paint edits. |
| BUTTON-03 | The containing decision selects its principal commit. Under D8, task properties update the draft and the enclosing Add task or Save commits it. Keep Oath is principal and Break Oath uses the approved framed destructive exception. | Task editor, Project creation, Settings, Quick Add and both Oath decisions. |
| BUTTON-04 | Appearance, sizing, typography and icon composition have independent owners. B2 supersedes the earlier framed dashboard Files tools with one quiet creation trigger. Close and rail controls retain their quiet treatment. | [Phase 5.2 dashboard targets](phase-5/implementation-5-2/README.md) and the original Phase 4F icon preservation matrix. |
| BUTTON-05 | Shared selectors own rest, hover, native momentary activation, focus and disabled paint. Features own persistent pressed, expanded and pending semantics. | Keyboard/pointer holds and release, disclosure, selection and failed/retried submission. |
| BUTTON-06 | The modal footer allocates visible peers at the widest intrinsic width when possible, then intrinsic widths on one row, then equal wrapped rows where feasible. A single peer stays intrinsic. | Group widths on each side of both thresholds, label changes, hidden peers and resizing back. Quick Add Clear leads independently. |
| BUTTON-07 | The interactive element supplies its accessible name and applicable state. Preserve native focus, approved target floors, content growth and the COL-10 contrast relationships. | Chromium accessibility tree, focused targets, effective surface measurements, both densities and all three text sizes. |
| BUTTON-08 | Adjust the shared paint or allocation owner and inspect representative consumers and a scoped exception. Retain feature-owned width arrangements for tiles, navigation, strips and content rows. | [Manual adjustments](ui.md#adjust-buttons), [restored production edits](phase-4f/implementation-review/README.md#reversible-adjustments) and Components → Buttons. |

## Phase 4G input conventions

On 3 December 2026, Product gave final visual approval to INPUT-01 through INPUT-09 and decisions A–F after reviewing the implementation report, verification evidence and all sixteen requested screenshots. All nine conventions and six decisions are closed.

| Convention | Owner and approved relationship | Verification |
| --- | --- | --- |
| INPUT-01 | `ui/field.js` constructs recurring labeled native fields. `askName()` delegates construction and owns requiredness, 180-character limit, selection, trimming and submission. | New Project and Preset create/rename, Cancel, Enter and retry. |
| INPUT-02 | `.field` supplies Control label and 8 px gap. The feature arranges groups and supplies options, existing help and names. The Settings recorder references its visible key instructions. | Native label/AX name and focused read-only state. |
| INPUT-03 | Shared editable surfaces use field/ink/control-line, placeholders muted, keyboard focus 1 px inset at −1 px. | Real field, select and segmented input with matched surface and focus measurements. |
| INPUT-04 | Ordinary Body fields use 36 px minimum, 8 × 12 padding, 1 px frame, 6 px radius. Ordinary labeled textarea has a 78 px minimum and vertical resize. | T3 task title 0 × 4 padding with a compensated start inset, Quick Add 90, Report 60. Dated Planner uses the ordinary labeled textarea and retains its manual height through redraws. The legacy daily Plan note starts at 56 px with its existing resize range. |
| INPUT-05 | Chromium owns native select, date, time, number and range affordances. Features own values, dependencies, bounds and persistence. | T3 changes the indicator placement and adds removal only in Add/Edit task. Keep keyboard select, both native pickers, disabled time, range overflow, sliders and read-only recorder. |
| INPUT-06 | The native checkbox stays focusable. CHECK-01–03 supersede intrinsic paint. The target receives the 2 px/−2 px keyboard ring. A larger text label remains clickable. | Task, step, Calendar, Settings, Oath and Roadmap. Check accent, real pixels, forced colours and single activation. |
| INPUT-07 | In the approved joined-field treatment the select exposes its outer radius and the input owns the single seam. Both constituents retain their own focus. Phase 5.1 supersedes its use on full dashboards with a single search field. | [Original Project and Resource evidence](phase-4g/implementation-review/README.md) · [Current search surface and keyboard checks](phase-5/implementation-5-1/README.md). |
| INPUT-08 | Native constraints and the dialog/feature own validation, read-only, disabled, busy and retry. The existing form alert consumes semantic error paint. | Required Name, shortcut collision and Preset persistence failure/retry. |
| INPUT-09 | Theme and foundation mappings serve both Classic schemes. Shared CSS and feature selectors own their respective geometry. | Production trials, preference matrix, corresponding launcher and developer specimen. |

[Implementation and product decisions A–F](phase-4g/implementation-review/README.md) · [Manual adjustment paths](ui.md#adjusting-inputs)

## Approved menus and supplementary information

On 3 December 2026, Product gave final visual approval after reviewing the implementation report, verification evidence and all fourteen requested screenshots. MENU-01 through MENU-07, TIP-01 through TIP-02 and decisions A–G are closed. The [implementation review](phase-4i/implementation-review/README.md) records the release evidence and the [manual guide](ui.md#adjust-menus-and-supplementary-information) identifies the adjustment points.

| ID | Approved rule and scope | Owner and acceptance |
| --- | --- | --- |
| MENU-01 | Named native auto popover inside the containing dialog or body. Classic floating frame 1 px, radius 8 px, padding 8 px, gap 4 px and theme-owned 0/6/20 shadow. | Feature names, shared menu helper and shared CSS. Compare named Home context and dialog-local Inbox sort. |
| MENU-02 | Quiet native command entries use Body, minimum 35 px, 7 × 12 px padding and 6 px radius. Hover, held, focus and disabled availability are independent. | Shared button and menu selectors. Confirm names, 2 px inset focus and feature-owned destructive confirmation. |
| MENU-03 | Inbox retains the exclusive committed sort mark, 16 px allocation and 8 px gap. B2 moves dashboard Files sorting to the three column-heading buttons. | The Inbox menu keeps its radio semantics. Files exposes direction on its active heading and uses a command menu for creation. [Phase 5.2 review](phase-5/implementation-5-2/README.md) |
| MENU-04 | Intrinsic max-content width up to 30rem and viewport minus twice the clearance. Maximum height 75vh, internal scrolling, word wrapping and emergency breaking. | Shared menu CSS. Check 752 px repeated-command fixture, unbroken text, narrow saved Preset and native Home/End reveal. |
| MENU-05 | Measure final dimensions. Prefer leading/below, then above when it fits, then clamp. Use real pointer coordinates including zero. Reposition on resize. Close on anchor-moving scroll or invalidation. | Shared helper with menu-local 4 px clearance. Preserve dialog ownership and dispose the active session’s listeners and observers. |
| MENU-06 | First enabled focus, wrapping arrows, Home/End, native Enter/Space, root Escape, native light dismissal and one sequential Tab/Shift+Tab step. | Shared helper plus live feature resolver/fallback. Verify remount, disabled trigger, modal-local Tab, command-result focus and expanded state. |
| MENU-07 | One-level replacement for file placement and Preset management. Left/Escape return to the exact invoking parent action. Restore and Manage are independently named native menuitems. | Shared helper and feature models. Check direct Manage, primary context shortcuts and deterministic Preset save/retry. |
| TIP-01 | Explicit command names, supplementary native titles and direct keyboard disclosure for meaningful truncated labels. | Feature controls, document tab keyboard disclosure and native provider. Check the sort icon and complete tab filename/path in Chromium AX. |
| TIP-02 | Features own metadata and meaningful descriptions. Native, editor and operating-system surfaces retain their providers. | Progress rating/heatmap, folder tools and native fields. Check accessible scale meaning, contextual reason and unaffected dialog focus. |

Decisions A–G approve the Classic command appearance, committed sort indicator, intrinsic size and placement, reason-specific keyboard dismissal, one-level child return and Preset actions, native information ownership, and refinement of the existing helper and laboratory.

## Approved motion conventions

On 3 December 2026, Product approved MOTION-01 through MOTION-05 and decisions A through F. Phase 5.4 established Workspaces and Tasks. Phase 6.2 exercised the controlled external-event Agenda and the two Progress grids. Phase 6.3c exercises Plan's replacement, interruption and live reduction. Phase 7.1 applies the continuous explorer and local preview treatment on Project and Resource. [Phase 4J decision](phase-4j/implementation-review/README.md) · [Phase 5.4 measurements](phase-5/implementation-5-4/README.md) · [Phase 6.2 evidence](phase-6/implementation-6-2/README.md) · [Plan transition evidence](phase-6/implementation-6-3c/README.md#motion-and-launcher)

| Convention and decision | Contract |
| --- | --- |
| MOTION-01 / A | System follows the live OS media signal. Reduced always suppresses optional CSS animation, transition duration and delay, and smooth CSS scrolling. Settings stores the choice. Foundations own the effective policy. |
| MOTION-02 / B | Ordinary control paint, focus, selection, overlays, navigation and responsive layout use immediate state, zero delay and zero duration. |
| MOTION-03 / C | Pointer tracking and local keyboard reveal remain direct. Preserve capture, cancellation, commit, scroll ownership and functional measurement frames. |
| MOTION-04 / D | Use a panel-local 220 ms translation and clip, zero delay and cubic-bezier(.2,.75,.25,1). Derive linear outgoing and incoming halves. Home Workspaces keeps its cards live. Home Tasks replaces its body. The Files preview entrance is a separate 110 ms ease-out on the expanded workspace explorer. [Desk-only expansion](#document-desk-sidebar) is immediate. |
| MOTION-05 / E | Commit each accepted operation once with zero decorative delay. The operation owner controls pending, retry and persistence. A canceled gesture has no unintended commit. |
| Scope / F | Use foundations and the existing developer lab. No recurring standalone timed effect calls for a shared JS service or token family. |

[Implementation evidence and structural acceptance](phase-4j/implementation-review/README.md)
