// Inputs accepted by the structured-work bridge. Paths are relative to the library.
type Id = { id: string }
type Named = { name: string }
type Attachment = { project: string, folder: string }
type ProjectStatus = 'Active' | 'Future' | 'Shelved'
type PlanTarget = { planId?: string, expectedRevision?: number, operationId?: string, expectEmpty?: boolean }
type PlanEntry = { kind: 'task' | 'note' | 'file' | 'workspace', ref: string }
type RoadmapItem = { id: string, title: string, start: string } & (
  { kind: 'phase', end?: string, finished?: boolean } |
  { kind: 'milestone', achieved?: boolean, achievedDay?: string }
)
type PlanStart = { assignedAt: string, timeZone: string, day: string, localTime: string }
type NewPlan = { newId: string, operationId: string, items: PlanEntry[], note: string }
type EventPoint = { day: string, time: string, instant?: string }
type EventInput = { operationId: string, title: string, location?: string, description?: string } & (
  { allDay: true, startDay: string, endDay: string } |
  { allDay: false, timeZone?: string, start: EventPoint, end: EventPoint }
)
type EventTarget = Id & { expectedRevision: number }
type Split = string | { axis: 'row' | 'column', share: number, first: Split, second: Split }

interface Layout {
  panes: { id?: string, tabs: string[], file: string, edit?: boolean | 'live', views?: Record<string, { workspace?: string, [key: string]: unknown }> }[]
  active: number
  folder?: string
  workspace?: string
  railClosed?: boolean
  railWidth?: number
  split?: Split
}

interface TaskInput {
  id?: string
  owner: string
  location?: string
  title: string
  description?: string
  done?: boolean
  start?: string
  due?: string
  startTime?: string
  dueTime?: string
  importance?: '' | 'Must do' | 'Should do'
  captureId?: string
  quick?: boolean
  steps?: { id?: string, text: string, done: boolean, originalIndex?: number }[]
}

interface Preferences {
  theme?: 'Classic Light' | 'Classic Dark'
  accent?: 'Theme default' | 'Forest' | 'Blue' | 'Plum' | 'Amber'
  textSize?: 'Standard' | 'Large' | 'Extra large'
  density?: 'Comfortable' | 'Compact'
  motion?: 'System' | 'Reduced'
  readingWidth?: 'Standard' | 'Narrow' | 'Wide'
  editorMode?: 'read' | 'source' | 'live'
  saveMode?: 'auto' | 'manual'
  projectSort?: 'Custom' | 'Recently accessed' | 'Alphabetical' | 'Category'
  homeTaskGrouping?: 'No grouping' | 'Due date' | 'Workspace'
  workspaceTaskGrouping?: 'No grouping' | 'Due date'
  filesPreviewOpen?: boolean
  musicEnabled?: boolean
  shortcuts?: Record<string,string>
  covers?: Partial<Record<'Morning' | 'Afternoon' | 'Evening' | 'Night', { art: string, path?: string, position: number }>>
  websites?: { label: string, url: string }[]
}

export interface OperationInputs {
  event: {
    create: EventInput
    edit: EventInput & EventTarget
    delete: EventTarget & { operationId: string }
  }
  category: {
    save: { id?: string, name: string, folders: string[], artwork?: null | {name: string, bytes: Uint8Array} }
    delete: Id
    assign: { project: string, categoryId: string }
    'create-project': { name: string, categoryId: string }
  }
  task: {
    save: TaskInput & { expected?: TaskInput }
    complete: Id & { done: boolean, expected?: TaskInput }
    step: Id & ({ index: number, stepId?: string } | { stepId: string, index?: number }) & { done: boolean, expected?: TaskInput }
    attach: Id & { owner: string, location?: string, expected?: TaskInput }
    delete: Id & { expected?: TaskInput }
    captures: { ids: string[], path: string, owner?: string }
  }
  workspace: {
    visit: { path: string, workspace?: string, dashboard?: boolean }
    explorer: { path: string, folder?: string, expanded: string[], sort?: string, direction?: number, width?: number, order?: string[] }
    status: { path: string, status: ProjectStatus }
    'project-order': { path: string, status: ProjectStatus, order: string[] }
    attach: Attachment
    detach: Attachment
    'relink-document': { from: string, to: string }
  }
  layout: {
    preset: Named & { layout: Layout }
    remember: { layout: Layout }
    rename: Named & { next: string }
    remove: Named
    reorder: Named & { next: string }
    up: Named
    down: Named
  }
  plan: {
    start: {newId?: string, operationId?: string, items?: PlanEntry[], note?: string, expectEmpty?: boolean}
    schedule: NewPlan & PlanStart
    replace: NewPlan & PlanTarget
    reschedule: PlanTarget & PlanStart
    delete: PlanTarget
    note: PlanTarget & { note: string }
    abandon: PlanTarget
    add: PlanTarget & PlanEntry
    addMany: PlanTarget & { items: PlanEntry[] }
    finish: PlanTarget
    hide: PlanTarget
    move: PlanTarget & Id & { to: number }
    remove: PlanTarget & Id
    relink: PlanTarget & Id & { ref: string }
  }
  oath: {
    start: { planId:string, expectedRevision:number, entryIds:string[], minutes:number, nextStart:string|null, operationId:string,
      review:{items:{id:string,label:string,owner:string}[],workspaces:{owner:string,folders:string[]}[]} }
    break: Id & {operationId?:string}
    add: Id & { taskId: string }
    end: Id & { fulfilled?:true, operationId?:string }
    update: Id & {planId:string, expectedRevision:number, operationId:string}
    continue: Id & {planId:string, expectedRevision:number, operationId:string}
    rest: Id & { minutes: number }
    resume: Id
    cancel: Id
  }
  roadmap: {
    change: { owner: string, expectedOath?: string | null, changes: {before: RoadmapItem | null, after: RoadmapItem | null}[] }
  }
  progress: {
    save: { day: string, entries: { owner: string, score: number | null, summary: string, expected?: string | null }[] }
  }
  settings: { save: Preferences }
  capture: { draft: { text: string }, send: { text?: string } }
  inbox: { edit: Id & { text: string }, sort: { sort: 'Newest' | 'Oldest' | 'Type' }, remove: Id, add: { text: string } }
  music: { setPlaylist: { tracks: string[] } }
}

export type WorkDispatch<Result> =
  <Group extends keyof OperationInputs, Action extends keyof OperationInputs[Group]>
    (group: Group, action: Action, data: OperationInputs[Group][Action]) => Promise<Result>
