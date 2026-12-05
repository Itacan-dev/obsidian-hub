import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import storage from '../../../main/library.cjs';
import work from '../../../main/work.cjs';

// Each action uses the ordinary Settings, card or navigation entry point.
// Only the native folder picker and one filesystem failure are supplied to Electron.
export async function preferenceChecks(ctx) {
  const {btn,dlg,library,disk,results}=ctx;
  const sort='Project sorting',homeGroup='Home task grouping',workspaceGroup='Workspace task grouping';
  const field=label=>dlg().getByLabel(label,{exact:true});
  const card=name=>ctx.page.locator('.project-grid > [data-path="Projects/'+name+'"]');
  const section=async name=>{
    await btn('Settings').click();
    await dlg().getByRole('button',{name,exact:true}).click();
  };
  const close=async(name='Cancel')=>{
    await dlg().getByRole('button',{name,exact:true}).click();
    await ctx.page.getByRole('dialog',{name:'Settings',exact:true}).waitFor({state:'hidden'});
  };
  const change=async(label,value)=>{
    await field(label).selectOption(value);
    await ctx.page.waitForFunction(()=>!document.querySelector('.settings-panel')?.inert);
  };
  const home=async()=>{
    await btn('Home').click();
    await btn('Expand Workspaces').waitFor();
  };
  async function visit(name){
    await card(name).click();
    await ctx.page.locator('.workspace .dashboard-heading h1').filter({hasText:name}).waitFor();
  }
  async function readChoices(){
    await section('Workspaces');
    const projectSort=await field(sort).inputValue();
    await dlg().getByRole('button',{name:'Tasks',exact:true}).click();
    const choices={projectSort,homeTaskGrouping:await field(homeGroup).inputValue(),
      workspaceTaskGrouping:await field(workspaceGroup).inputValue()};
    await close();
    return choices;
  }
  async function switchLibrary(target){
    await ctx.app.evaluate(({dialog},directory)=>{
      dialog.showOpenDialog=async()=>({canceled:false,filePaths:[directory]});
    },target);
    await section('Files & Data');
    await dlg().getByRole('button',{name:'Switch library',exact:true}).click();
    await ctx.page.getByRole('dialog',{name:'Settings',exact:true}).waitFor({state:'hidden'});
    await btn('Expand Workspaces').waitFor();
  }
  const defaults={projectSort:'Custom',homeTaskGrouping:'No grouping',workspaceTaskGrouping:'No grouping'};
  const durable={projectSort:'Recently accessed',homeTaskGrouping:'Workspace',workspaceTaskGrouping:'Due date'};
  const original=await disk();
  await section('Workspaces');
  const before=await field(sort).inputValue();
  const failedChoice=before==='Alphabetical'?'Custom':'Alphabetical';
  const workFile=await fs.realpath(path.join(library,'itacan-work.json'));
  await ctx.app.evaluate((_,target)=>{
    const fs=process.getBuiltinModule('node:fs/promises'),rename=fs.rename;
    fs.rename=async function(from,to){
      if (to!==target) return rename.call(this,from,to);
      fs.rename=rename;
      throw Error('Disposable preference write failure');
    };
  },workFile);
  await change(sort,failedChoice);
  await dlg().getByRole('alert').filter({hasText:'Disposable preference write failure'}).waitFor();
  assert.equal(await field(sort).inputValue(),before);
  assert.deepEqual(await disk(),original);
  await change(sort,failedChoice); // retry the same rejected choice
  assert.equal((await disk()).settings.projectSort,failedChoice);
  await change(sort,'Recently accessed');
  await dlg().getByRole('button',{name:'Tasks',exact:true}).click();
  assert.deepEqual(await field(homeGroup).locator('option').allTextContents(),['No grouping','Due date','Workspace']);
  assert.deepEqual(await field(workspaceGroup).locator('option').allTextContents(),['No grouping','Due date']);
  await change(homeGroup,'Workspace');
  await change(workspaceGroup,'Due date');
  await close('Save settings'); // the general Settings draft must preserve the newer committed choices
  await ctx.page.locator('.task-collection [data-task-group^="Workspace/"]').first().waitFor();
  await visit('Pond archive');
  await ctx.page.locator('.task-collection [data-task-group^="Due date/"]').first().waitFor();
  await home();
  await visit('Heather field');
  await ctx.page.locator('.task-collection [data-task-group^="Due date/"]').first().waitFor();
  await home();
  const beforeRestart=await disk();
  const recent=['Projects/Heather field','Projects/Pond archive'];
  assert.deepEqual(beforeRestart.recentProjects.slice(0,2),recent);
  assert.deepEqual(beforeRestart.projectOrder,original.projectOrder);
  const displayedRecent=()=>ctx.page.locator('.project-grid > [data-plan-tier="2"]').evaluateAll(
    cards=>cards.slice(0,2).map(card=>card.dataset.path));
  assert.deepEqual(await displayedRecent(),recent);
  await ctx.restart();
  assert.deepEqual(await readChoices(),durable);
  assert.deepEqual(await displayedRecent(),recent);
  const freshRoot=await fs.mkdtemp(path.join(path.dirname(library),'preference-library-'));
  const otherLibrary=await storage.openLibrary(freshRoot,true);
  const legacy=await otherLibrary.create('Projects','Preference specimen','folder');
  const otherWork=new work.LibraryWork(otherLibrary);
  await otherWork.command('task','save',{title:'Resource grouping proof',owner:'Resources/Research'});
  await switchLibrary(freshRoot);
  assert.deepEqual(await readChoices(),defaults);
  await section('Tasks');
  assert.deepEqual(await field(homeGroup).locator('option').allTextContents(),['No grouping','Due date']);
  await change(workspaceGroup,'Due date');
  await close();
  await ctx.page.locator('.resource-grid [data-path="Resources/Research"]').click();
  await ctx.page.locator('.task-collection [data-task-group="Due date/No due date"]').waitFor();
  await home();
  await visit('Preference specimen');
  await home();
  assert.deepEqual((await otherWork.transaction()).recentProjects,[legacy]);
  await card('Preference specimen').press('Shift+F10');
  await ctx.page.getByRole('menuitem',{name:'Rename',exact:true}).click();
  await field('Name').fill('Renamed specimen');
  await dlg().getByRole('button',{name:'Rename',exact:true}).click();
  await card('Renamed specimen').waitFor();
  assert.deepEqual((await otherWork.transaction()).recentProjects,['Projects/Renamed specimen']);
  await card('Renamed specimen').press('Shift+F10');
  await ctx.page.getByRole('menuitem',{name:'Delete',exact:true}).click();
  await dlg().getByRole('button',{name:'Delete',exact:true}).click();
  await card('Renamed specimen').waitFor({state:'detached'});
  assert.deepEqual((await otherWork.transaction()).recentProjects,[]);
  await section('Tasks');
  await dlg().getByRole('button',{name:'Restore defaults',exact:true}).click();
  await close();
  assert.deepEqual(await readChoices(),defaults);
  await switchLibrary(library);
  assert.deepEqual(await readChoices(),durable);
  assert.deepEqual(await displayedRecent(),recent);
  await section('Workspaces');
  await dlg().getByRole('button',{name:'Restore defaults',exact:true}).click();
  await close();
  assert.deepEqual((await disk()).projectOrder,original.projectOrder);
  assert.equal((await disk()).settings.projectSort,'Custom');
  assert.deepEqual((await disk()).recentProjects.slice(0,2),recent);
  results.preferences={defaults,afterRestart:durable,recentAfterRestart:recent,afterSwitchBack:durable,
    separateLibraryDefaults:true,workspaceGroupingOnProjectsAndResource:true,customOrderPreserved:true,
    retainedRecentOnReset:true,renamed:['Projects/Renamed specimen'],afterDeletion:[],
    failure:{operation:'atomic replacement of fixture itacan-work.json',unchangedLibrary:true,
      restoredSelection:before,successfulRetry:failedChoice}};
}
