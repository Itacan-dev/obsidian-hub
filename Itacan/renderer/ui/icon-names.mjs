// Choose an official Lucide kebab-case name independently for each intent.
export const iconNames = {
  // Dashboard panels
  panelCalendar: 'calendar',
  panelPlan: 'clipboard-list',
  panelTasks: 'list-todo',
  panelWorkspaces: 'folders',
  panelProgress: 'clipboard-check',
  panelFiles: 'files',
  expandPanel: 'maximize-2',
  collapsePanel: 'minimize-2',
  expandVertically: 'arrows-from-axis-dashed-horizontal',
  restoreVertically: 'arrows-to-axis-dashed-horizontal',

  // Bottom-bar actions
  oath: 'shield-user',
  quickAdd: 'zap',
  inbox: 'inbox',
  logProgress: 'clipboard-check',
  settings: 'settings',

  // Working windows
  windowTask: 'list-todo',
  windowEvent: 'calendar',
  windowName: 'file-pen',
  windowOath: 'shield-user',
  windowPlanner: 'clipboard-list',
  windowPlanPicker: 'list-plus',
  windowProject: 'folder-plus',
  windowProjectCategory: 'folder-kanban',
  windowInbox: 'inbox',
  windowStatistics: 'chart-no-axes-column',
  windowQuickAdd: 'zap',
  windowLocation: 'folder',
  windowFilePreview: 'file',
  windowReport: 'clipboard-check',
  windowSettings: 'settings',
  dismissWindow: 'x',

  // File and folder identities
  folder: 'folder',
  note: 'file-text',
  file: 'file',
  capturedImage: 'image',
  capturedTable: 'table',
  capturedPdf: 'file-type',

  // Browsing tree (dashboard Files and the document desk)
  treeFolderClosed: 'folder',
  treeFolderOpen: 'folder-open',
  treeMarkdown: 'notebook-text',
  treeImage: 'file-image',
  treePdf: 'file-type',
  treeTable: 'file-spreadsheet',
  treeFile: 'file',

  // Navigation and disclosure
  openItem: 'arrow-right',
  pathSeparator: 'chevron-right',
  previousPeriod: 'chevron-left',
  nextPeriod: 'chevron-right',
  discloseClosed: 'chevron-right',
  discloseOpen: 'chevron-down',
  backToItems: 'chevron-left',
  closeDocument: 'x',
  showRail: 'panel-left-open',
  hideRail: 'panel-left-close',

  // Native date and time fields
  datePicker: 'calendar',
  timePicker: 'clock',
  removeFieldValue: 'x',

  // Task properties and actions
  setDate: 'calendar',
  importance: 'flag',
  description: 'text-align-start',
  taskDescription: 'info',
  taskStepOpen: 'circle',
  taskStepDone: 'circle-check',
  taskConfigured: 'check',
  removeTaskStep: 'x',

  // Plans and Oaths
  planFinished: 'check',
  planHistory: 'calendar-days',
  planScheduled: 'timer',
  deletePlan: 'trash',
  removePlanItem: 'x',
  editPlan: 'file-pen',
  oathDuration: 'timer',
  oathConditions: 'shield-user',
  oathEnding: 'check',
  oathDeclaration: 'scroll',

  // File, capture and list commands
  add: 'plus',
  createNote: 'file-plus',
  createFolder: 'folder-plus',
  appendToNote: 'file-pen',
  chooseCaptureFiles: 'paperclip',
  fileAttachments: 'folder-input',
  filterCaptures: 'funnel',
  sortCaptures: 'arrow-up-down',
  captureTask: 'list-todo',
  discardStagedAttachment: 'x',
  deselectInboxAttachment: 'x',
  sortFiles: 'arrow-up-down',
  currentSort: 'check',
  sortAscending: 'chevron-up',
  sortDescending: 'chevron-down',
};
