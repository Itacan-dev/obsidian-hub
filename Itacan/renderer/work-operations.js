import scope from '../contracts/workspace.cjs';
import oathScope from '../contracts/oath-scope.cjs';
import preferences from '../contracts/preferences.cjs';
import relevance from '../contracts/plan-relevance.cjs';
import {calendarProjection} from './home/calendar-projection.js';
import {compactPlanState} from './plan/compact-state.js';

// Each query reads the current committed revision. Records keep their identity within that revision.
/** @template Result
 * @param {import('../contracts/work-commands').WorkDispatch<Result>} dispatch
 * @param {() => Record<string, any> | undefined} getState
 */
export function workOperations(dispatch,getState) {
  /** @template {keyof import('../contracts/work-commands').OperationInputs} Group
   * @template {keyof import('../contracts/work-commands').OperationInputs[Group]} Action
   * @param {Group} group
   * @param {Action} action
   * @returns {(data: import('../contracts/work-commands').OperationInputs[Group][Action]) => Promise<Result>}
   */
  const operation = (group,action) => data => dispatch(group,action,data);
  return {
    calendar: {
      project: now => {
        const state=getState();
        if(!state || ![state.events,state.tasks,state.scheduledPlans,state.history].every(Array.isArray))return null;
        return calendarProjection(state,now);
      }
    },
    events: {
      list: () => getState()?.events || [],
      find: id => getState()?.events?.find(event=>event.id===id),
      canChange: () => oathScope.oathAllowsEventChanges(getState()),
      create: operation('event','create'),
      edit: operation('event','edit'),
      remove: operation('event','delete')
    },
    tasks: {
      list: () => getState()?.tasks || [],
      find: id => getState()?.tasks?.find(task => task.id === id),
      inWorkspace: (owner,task) => scope.taskInWorkspace(getState(),owner,task),
      save: operation('task','save'),
      setCompleted: operation('task','complete'),
      setStepCompleted: operation('task','step'),
      attach: operation('task','attach'),
      remove: operation('task','delete'),
      fileCaptures: operation('task','captures')
    },
    workspaces: {
      attachments: owner => getState()?.sharedFolders?.[owner] || [],
      explorer: owner => getState()?.explorers?.[owner],
      contextFor: (path,candidate) => scope.workspaceContext(getState(),path,candidate),
      lastFolder: () => getState()?.lastFolder,
      lastWorkspace: () => getState()?.lastWorkspace,
      status: owner => getState()?.projectStatus?.[owner] || 'Active',
      projectOrder: status => getState()?.projectOrder?.[status] || [],
      recentProjects: () => getState()?.recentProjects || [],
      visit: operation('workspace','visit'),
      saveExplorer: operation('workspace','explorer'),
      setStatus: operation('workspace','status'),
      orderProjects: operation('workspace','project-order'),
      attachFolder: operation('workspace','attach'),
      detachFolder: operation('workspace','detach'),
      relinkDocument: operation('workspace','relink-document')
    },
    categories: {
      list: () => getState()?.projectCategories || [],
      usage: id => Object.values(getState()?.projectCategoriesByPath || {}).filter(value => value === id).length,
      forProject: path => {
        const state = getState();
        const id = state?.projectCategoriesByPath?.[path];
        return state?.projectCategories?.find(category => category.id === id);
      },
      save: operation('category','save'),
      remove: operation('category','delete'),
      assign: operation('category','assign'),
      createProject: operation('category','create-project')
    },
    presets: {
      list: () => getState()?.presets || [],
      lastLayout: owner => owner ? getState()?.workspaceLayouts?.[owner] : getState()?.lastLayout,
      save: operation('layout','preset'),
      remember: operation('layout','remember'),
      rename: operation('layout','rename'),
      remove: operation('layout','remove'),
      reorder: operation('layout','reorder'),
      moveUp: operation('layout','up'),
      moveDown: operation('layout','down')
    },
    plans: {
      compact: () => compactPlanState(getState()),
      dated: () => getState()?.version === 2,
      access: plan => oathScope.oathPlanAccess(getState(),plan),
      current: () => getState()?.plan,
      workspaceTiers: () => relevance.workspacePlanTiers(getState()),
      scheduled: () => getState()?.scheduledPlans || [],
      history: () => getState()?.history || [],
      finishedPreviewId: () => getState()?.finishedPreview,
      start: operation('plan','start'),
      schedule: operation('plan','schedule'),
      replace: operation('plan','replace'),
      reschedule: operation('plan','reschedule'),
      delete: operation('plan','delete'),
      saveNote: operation('plan','note'),
      discardEmpty: operation('plan','abandon'),
      add: operation('plan','add'),
      addMany: operation('plan','addMany'),
      finish: operation('plan','finish'),
      hidePreview: operation('plan','hide'),
      move: operation('plan','move'),
      remove: operation('plan','remove'),
      relink: operation('plan','relink')
    },
    oaths: {
      review: (plan,entryIds) => oathScope.oathReview(getState(),plan,entryIds),
      current: () => getState()?.oath,
      history: () => getState()?.oathHistory || [],
      update: operation('oath','update'),
      continue: operation('oath','continue'),
      start: operation('oath','start'),
      break: operation('oath','break'),
      addTask: operation('oath','add'),
      end: operation('oath','end'),
      rest: operation('oath','rest'),
      resume: operation('oath','resume'),
      cancelScheduled: operation('oath','cancel')
    },
    roadmaps: {
      entries: owner => getState()?.roadmaps?.[owner] || [],
      save: operation('roadmap','save'),
      remove: operation('roadmap','delete')
    },
    progress: {
      reports: () => getState()?.reports || [],
      activity: () => getState()?.activity || [],
      saveReport: operation('progress','save')
    },
    settings: {
      preferences: () => getState()?.settings || {},
      projectSort: () => getState()?.settings?.projectSort ?? preferences.defaults.projectSort,
      taskGrouping: owner => {
        const key = owner ? 'workspaceTaskGrouping' : 'homeTaskGrouping';
        return getState()?.settings?.[key] ?? preferences.defaults[key];
      },
      save: operation('settings','save')
    },
    capture: {
      text: () => getState()?.quickText || '',
      files: () => getState()?.quickFiles || [],
      saveDraft: operation('capture','draft'),
      send: operation('capture','send')
    },
    inbox: {
      list: () => getState()?.inbox || [],
      sort: () => getState()?.inboxSort || 'Newest',
      edit: operation('inbox','edit'),
      setSort: operation('inbox','sort'),
      remove: operation('inbox','remove'),
      add: operation('inbox','add')
    },
    music: {
      playlist: () => getState()?.playlist || [],
      setPlaylist: operation('music','setPlaylist')
    }
  };
}
