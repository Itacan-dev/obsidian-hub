import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';

// Use the mounted release and normal Settings/navigation. The only synthetic
// input outside the renderer is the native folder picker's chosen directory.
export async function preferenceChecks({page,app,btn,dlg,shot,paints,setting,results,library,disk}) {
  const sort='Project sorting',group='Group tasks';
  const paths=()=>page.locator('.project-grid > [data-plan-tier="2"]').evaluateAll(nodes=>nodes.map(n=>n.dataset.path));
  const saved=await disk(),custom=await paths();
  async function section(name) {
    await btn('Settings').click();
    await dlg().getByRole('button',{name,exact:true}).click();
  }
  async function close() {
    await dlg().getByRole('button',{name:'Cancel',exact:true}).click();
    await paints();
  }
  async function fieldState(sectionName,label) {
    await section(sectionName);
    const control=dlg().getByLabel(label,{exact:true});
    const state={value:await control.inputValue(),options:await control.locator('option').allTextContents()};
    await close();
    return state;
  }
  async function openProject(name) {
    await page.locator('.project-grid > [data-path="Projects/'+name+'"]').click();
    await page.locator('.workspace .dashboard-heading h1').filter({hasText:name}).waitFor();
  }
  async function home() {
    await btn('Home').click();
    await btn('Expand Workspaces').waitFor();
  }
  await section('Workspaces');
  const sorting=dlg().getByLabel(sort,{exact:true});
  const sorts=await sorting.locator('option').allTextContents();
  assert.deepEqual(sorts,['Custom','Recently accessed','Alphabetical']);
  await sorting.selectOption('Alphabetical');
  await shot('settings-project-sorting',dlg());
  await close();
  const collator=new Intl.Collator(undefined,{sensitivity:'base',numeric:true});
  assert.deepEqual(await paths(),[...custom].sort((a,b)=>collator.compare(a,b)));
  assert.equal(await page.locator('.project-grid > [data-reorder]').count(),0);

  await section('Tasks');
  const grouping=dlg().getByLabel(group,{exact:true});
  await grouping.selectOption('Workspace');
  await shot('settings-task-grouping',dlg());
  await close();
  const labels=await page.locator('.task-collection [data-task-group^="Workspace/"]').evaluateAll(nodes=>nodes.map(n=>n.dataset.taskGroup.slice('Workspace/'.length)));
  const cards=await page.locator('.project-grid > [data-path]').evaluateAll(nodes=>nodes.map(n=>n.dataset.path));
  assert.ok(labels.length>=2);
  assert.deepEqual(labels,cards.filter(p=>labels.includes(p)));
  const afterChoices=await disk();
  assert.deepEqual(afterChoices,saved,'changing these display preferences alone writes no library data');

  await openProject('Pond archive');
  const pondInitial=await fieldState('Tasks',group);
  assert.deepEqual(pondInitial,{value:'No grouping',options:['No grouping','Due date']});
  await setting('Tasks',group,'Due date');
  await home();await openProject('Heather field');
  assert.equal((await fieldState('Tasks',group)).value,'No grouping');
  await home();
  const homeGrouping=await fieldState('Tasks',group);
  assert.deepEqual(homeGrouping,{value:'Workspace',options:['No grouping','Due date','Workspace']});
  await setting('Workspaces',sort,'Recently accessed');
  assert.deepEqual((await paths()).slice(0,2),['Projects/Heather field','Projects/Pond archive']);
  await openProject('Pond archive');
  assert.equal((await fieldState('Tasks',group)).value,'Due date');
  await home();
  const recent=(await paths()).slice(0,2);
  assert.deepEqual(recent,['Projects/Pond archive','Projects/Heather field']);
  assert.deepEqual((await disk()).projectOrder,saved.projectOrder);

  const temp=path.dirname(library);
  const invalid=await fs.mkdtemp(path.join(temp,'unrelated-folder-'));
  await fs.writeFile(path.join(invalid,'existing.txt'),'Existing file in disposable invalid library');
  async function picker(directory) {
    await app.evaluate(({dialog},dir)=>{
      dialog.showOpenDialog=async()=>dir?{canceled:false,filePaths:[dir]}:{canceled:true,filePaths:[]};
    },directory);
  }
  await section('Files & Data');
  const choose=dlg().getByRole('button',{name:'Switch library',exact:true});
  await picker(null);await choose.click();
  await page.waitForFunction(()=>document.querySelector('dialog[open] form')?.inert===false && document.activeElement?.textContent==='Switch library');
  await picker(invalid);await choose.click();
  await dlg().getByRole('alert').filter({hasText:/empty folder|library marker/i}).waitFor();
  await close();
  assert.equal((await fieldState('Tasks',group)).value,'Workspace');
  assert.equal((await fieldState('Workspaces',sort)).value,'Recently accessed');
  assert.deepEqual((await paths()).slice(0,2),recent);

  async function switchTo(dir) {
    await picker(dir);
    await section('Files & Data');
    await dlg().getByRole('button',{name:'Switch library',exact:true}).click();
    await page.getByRole('dialog',{name:'Settings'}).waitFor({state:'hidden'});
    await btn('Expand Workspaces').waitFor();
  }
  const freshLibrary=await fs.mkdtemp(path.join(temp,'fresh-library-'));
  await switchTo(freshLibrary);
  assert.equal(await page.locator('.project-grid > [data-path]').count(),0);
  const freshSort=await fieldState('Workspaces',sort),freshGroup=await fieldState('Tasks',group);
  assert.equal(freshSort.value,'Custom');
  assert.deepEqual(freshGroup,{value:'No grouping',options:['No grouping','Due date']});
  await switchTo(library);
  assert.equal((await fieldState('Tasks',group)).value,'No grouping');
  assert.equal((await fieldState('Workspaces',sort)).value,'Custom');
  assert.deepEqual(await paths(),custom);
  assert.deepEqual((await disk()).settings,saved.settings);
  results.preferences={sorts,workspaceGroupsInCardOrder:labels,recentAfterRevisit:recent,
    projectGroupOptions:pondInitial.options,homeGroupOptions:homeGrouping.options,
    isolatedWorkspaceChoices:true,noWriteOnDisplayChange:true,failedAndCancelledSwitchRetainedSession:true,
    newLibrary:{sort:freshSort.value,group:freshGroup},reopenedLibrary:{sort:'Custom',group:'No grouping',customOrderUnchanged:true}};
}
