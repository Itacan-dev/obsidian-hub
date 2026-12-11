// Run from Itacan after the production build. Exercises the normal window-focus
// revalidation handler after changes in a disposable standalone library.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {openLibrary} from '../../../main/library.cjs';
import {LibraryWork} from '../../../main/work.cjs';
import {desktop} from '../../phase-7/implementation-7-5/refinement/desktop.mjs';

const temp = await fs.mkdtemp(path.join(os.tmpdir(),'itacan-tree-refresh-'));
const dir = path.join(temp,'Library');
const project = 'Projects/Survey';
const research = 'Resources/Research';
const doorway = research+'/Shelf';
const nested = doorway+'/Papers';
const legacy = 'Resources/Literature/Papers';
const missing = research+'/Offsite';
const parent = project+'/Fieldwork';
const child = parent+'/North';
let run;
try {
  await fs.mkdir(dir);
  const library = await openLibrary(dir,true);
  const work = new LibraryWork(library);
  const state = await work.command('category','save',{name:'Study',folders:[]});
  await work.command('category','create-project',{name:'Survey',categoryId:state.projectCategories[0].id});
  for (const folder of [parent,nested+'/Charts',legacy+'/Manuscripts',missing]) {
    await fs.mkdir(path.join(dir,folder),{recursive:true});
  }
  await fs.writeFile(path.join(dir,legacy,'Manuscripts','Survey.MD'),'# Original text');
  for (const folder of [nested,legacy,missing]) await work.command('workspace','attach',{project,folder});
  await assert.rejects(work.command('workspace','attach',{project,folder:doorway}),/overlaps/);
  // A removable Resource has disconnected since the association was saved.
  await fs.rename(path.join(dir,missing),path.join(dir,missing+' offline'));
  run = await desktop(temp,dir);
  const {page} = run;
  const rows = page.locator('.folder-browser [role=tree]');
  const row = p => rows.locator('[data-tree-path="'+p+'"]');
  const listing = p => page.locator('.file-list [data-path="'+p+'"]');
  const refresh = () => page.evaluate(()=>window.dispatchEvent(new Event('focus')));
  const rendered = (p,state) => page.waitForFunction(([p,state])=>{
    const row=document.querySelector('[data-tree-path="'+CSS.escape(p)+'"]');
    return row && row.getAttribute('aria-expanded')===state;
  },[p,state]);
  await page.locator('.collection-card[data-path="'+project+'"]').click();
  await rendered(parent,null);
  await row(parent).focus();
  await fs.mkdir(path.join(dir,child));
  await refresh();
  await rendered(parent,'false');
  await row(parent).press('ArrowRight');
  await row(child).waitFor();
  const cdp=await page.context().newCDPSession(page);
  try {
    const {nodes}=await cdp.send('Accessibility.getFullAXTree');
    const find=(role,name)=>nodes.find(n=>!n.ignored && n.role.value===role && n.name.value===name);
    const field=find('treeitem','Fieldwork'),north=find('treeitem','North');
    assert.ok(find('tree','Survey files'));
    assert.ok(field.properties.some(p=>p.name==='expanded' && p.value.value===true));
    assert.ok(north.properties.some(p=>p.name==='level' && p.value.value===2));
    assert.equal(north.properties.some(p=>p.name==='expanded'),false);
    const group=nodes.find(n=>field.childIds.includes(n.nodeId) && n.role.value==='group');
    assert.ok(group?.childIds.includes(north.nodeId),'Child appears in the parent-owned accessibility group');
  } finally { await cdp.detach(); }
  await row(child).focus();
  await fs.rmdir(path.join(dir,child));
  await refresh();
  await rendered(parent,null);
  assert.equal(await page.evaluate(()=>document.activeElement?.dataset.treePath),parent);

  await rendered(missing,'false');
  await row(missing).press('ArrowRight');
  await rows.getByText('Resource folder unavailable.',{exact:false}).waitFor();
  assert.equal(await row(missing).getAttribute('aria-expanded'),'true');
  await fs.rename(path.join(dir,missing+' offline'),path.join(dir,missing));
  await refresh();
  await rendered(missing,null);
  assert.equal(await row(missing).getByRole('button',{name:/Expand/}).count(),0);

  for (const [p,childPath,origin] of [[nested,nested+'/Charts','Research'],[legacy,legacy+'/Manuscripts','Literature']]) {
    const target=row(p).filter({has:page.locator('.tree-origin')});
    assert.match(await target.locator('.tree-origin').innerText(),new RegExp(origin));
    await target.locator('[data-folder]').click();
    await listing(childPath).dblclick();
    await row(childPath).waitFor();
    assert.equal(await row(childPath).getAttribute('aria-current'),'location');
    assert.equal(await row(childPath).getAttribute('data-doorway'),p);
    assert.equal(await rows.locator('[role=treeitem][aria-current]').count(),1);
    assert.equal(await page.locator('.dashboard-heading h1').innerText(),'Survey');
  }
  const note=legacy+'/Manuscripts/Survey.MD';
  await listing(note).press('Shift+F10');
  await page.getByRole('menuitem',{name:'Rename',exact:true}).click();
  const editor=page.getByRole('textbox',{name:'Item name'});
  assert.equal(await editor.inputValue(),'Survey.MD');
  assert.deepEqual(await editor.evaluate(n=>[n.selectionStart,n.selectionEnd]),[0,6]);
  await page.keyboard.insertText('Revised');
  await editor.press('Enter');
  await listing(legacy+'/Manuscripts/Revised.MD').waitFor();
  assert.equal(await fs.readFile(path.join(dir,legacy,'Manuscripts','Revised.MD'),'utf8'),'# Original text');
  assert.deepEqual(run.errors,[]);
  console.log('Passed external child creation/deletion, parent focus fallback, disconnected/reconnected attachment, rejection of overlapping physical doorways and independent Research/Literature origins.');
} finally {
  try { await run?.stop(); }
  finally { await fs.rm(temp,{recursive:true,force:true,maxRetries:5,retryDelay:100}); }
}
