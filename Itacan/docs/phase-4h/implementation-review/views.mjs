import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {identity,paint,clean,keyboardFocus} from './measure.mjs';
import {adjustments} from './adjustments.mjs';

export async function run({app,page,theme,btn,db,dlg,close,task,size,settle,openLibrary,populated,project,stage,out}){
  const after=stage==='after', dest=path.join(out,stage,theme);
  await fs.mkdir(dest,{recursive:true});
  const evidence={runtime:await identity(page,app),states:{},groups:{},ax:{},adjustments:{}};
  const save=()=>fs.writeFile(path.join(dest,'observations.json'),JSON.stringify(evidence,null,2));
  // Keep the paired originals used in the sheets and the numbered product views.
  const paired=['01-home','07-long-pick','09-inbox-multi','10-file-selection'];
  const gallery=theme==='light'
    ? ['04-statistics','06-plan-picks','08-inbox-filter','12-doc-read','14-settings','15-before-reveal','16-after-reveal']
    : ['03-history','05-plan-type','06-plan-picks','13-doc-edit'];
  const shot=async(name,node)=>{
    if(!name.startsWith('state-')&&!paired.includes(name)&&!(after&&gallery.includes(name)))return;
    await settle();
    const file=path.join(dest,name+'.png');
    if(node)await node.screenshot({path:file,caret:'hide'});
    else await page.screenshot({path:file,caret:'hide'});
  };
  const ax=async(view,match)=>{
    const cdp=await page.context().newCDPSession(page);const {nodes}=await cdp.send('Accessibility.getFullAXTree');
    evidence.ax[view]=nodes.filter(n=>!n.ignored && match.test(n.name?.value||'')).map(n=>({role:n.role?.value,name:n.name?.value,description:n.description?.value,state:Object.fromEntries((n.properties||[]).map(p=>[p.name,p.value.value]))}));
    await cdp.detach();
  };
  const adjust=async(scene,nodes)=>{if(after){await adjustments(page,evidence.adjustments,scene,nodes);await save();}};
  const groupOf=n=>n.locator('..');
  async function checkGroup(name,group,choice){
    const options=group.locator('button'),chosen=options.filter({hasText:choice}).first();
    const handle=await chosen.elementHandle();
    await chosen.click();await settle();
    const summary=await group.evaluate(e=>({label:e.getAttribute('aria-label'),role:e.getAttribute('role'),options:[...e.children].map(c=>[c.textContent,c.getAttribute('aria-pressed'),c.disabled])}));
    assert.equal(summary.options.filter(c=>c[1]==='true').length,1);assert.equal(await chosen.getAttribute('aria-pressed'),'true');
    assert.ok(await handle.evaluate(e=>e.isConnected));if(after){assert.equal(summary.role,'group');assert.equal(summary.label,name);}
    evidence.groups[name]=summary;await clean(page);return chosen;
  }
  await size(1440,900);await openLibrary('Choose a folder',populated);
  const active=page.getByRole('button',{name:/^Active \(/}).first(),group=groupOf(active);
  const [first,mid,last]=[0,1,2].map(i=>group.locator('button').nth(i));
  await first.scrollIntoViewIfNeeded();await clean(page);await shot('01-home');
  const trio={choice:first,next:mid,third:last,command:btn('New project')};
  const state=async(label,node)=>{
    const observed=await node.evaluate(paint);
    if(label.endsWith('hover'))assert.ok(observed.hover,label);
    if(label.endsWith('held'))assert.ok(observed.held,label);
    if(label.endsWith('focus'))assert.ok(observed.focus,label);
    evidence.states[label]=observed;
    if(after)await adjust('Home '+label,trio);
    await shot('state-'+label,group);
  };
  await state('active-first',first);await mid.hover();await state('inactive-hover',mid);
  await first.hover();await state('active-hover',first);await page.mouse.down();
  try{await state('active-held',first);await page.mouse.move(1,1);}finally{await page.mouse.up();}
  assert.equal(await first.getAttribute('aria-pressed'),'true');
  await keyboardFocus(first);await state('active-focus',first);await first.press('Tab');await state('inactive-focus',mid);
  assert.equal(await first.getAttribute('aria-pressed'),'true');await mid.press('ArrowRight');assert.equal(await first.getAttribute('aria-pressed'),'true');
  await mid.press('Space');await clean(page);await state('active-middle',mid);
  await last.press('Enter');await clean(page);await state('active-last',last);
  await first.click();await checkGroup('Project status',group,'Active');
  await ax('Home',/^(Project status|Active \(|Future \(|Shelved \(|History category)/);await save();
  const root=page.locator('html'), prefs=await root.evaluate(e=>({...e.dataset}));
  await size(380,650);await root.evaluate(e=>Object.assign(e.dataset,{textSize:'Extra large',density:'Compact'}));await settle();
  await group.scrollIntoViewIfNeeded();await keyboardFocus(mid);await group.evaluate(e=>e.scrollLeft=0);
  const position=()=>group.evaluate(g=>({scroll:g.scrollLeft,width:g.clientWidth,content:g.scrollWidth,page:window.scrollY,panels:[...document.querySelectorAll('.project-grid,.scroll-body')].map(e=>[e.scrollLeft,e.scrollTop]),selected:g.querySelector('[aria-pressed=true]').textContent,lastInside:g.lastElementChild.getBoundingClientRect().right<=g.getBoundingClientRect().right+1}));
  evidence.narrowBefore=await position();await shot('15-before-reveal',group);await mid.press('Tab');await settle();evidence.narrowAfter=await position();await shot('16-after-reveal',group);
  if(after){assert.ok(evidence.narrowAfter.lastInside);assert.deepEqual(evidence.narrowAfter.panels,evidence.narrowBefore.panels);assert.equal(evidence.narrowAfter.selected,evidence.narrowBefore.selected);assert.equal(evidence.narrowAfter.page,evidence.narrowBefore.page);}
  await root.evaluate((e,p)=>Object.assign(e.dataset,p),prefs);await size(1440,900);
  const history=groupOf(btn('Activity').first());await checkGroup('History category',history,'Activity');await shot('03-history',history);await btn('Reports').first().click();
  await btn('Statistics').first().click();const ranges=groupOf(db('All time'));await checkGroup('Statistics range',ranges,'30 days');await shot('04-statistics',dlg());await close();
  await btn('Settings').first().click();await db('Editing').click();await shot('14-settings',dlg());await adjust('Settings',{navigation:db('Editing'),field:dlg().locator('select').first()});await close();
  await btn('New project').click();await dlg().locator('input').first().fill('Canopy review');await keyboardFocus(dlg().locator('footer .primary'));await adjust('Create footer',{principal:dlg().locator('footer .primary'),footer:dlg().locator('footer button').first(),field:dlg().locator('input').first()});await close();
  await btn(task).first().click();const check=dlg().locator('.check-target input').first();
  await keyboardFocus(check);await adjust('Task checkbox',{check:check.locator('..'),field:dlg().locator('.task-title textarea,.task-title input').first(),ordinary:db('Set importance')});await close();
  await btn('Edit plan').first().click();await db('Add to plan').click();
  const type=groupOf(db('Tasks'));await checkGroup('Item type',type,'Workspaces');await shot('05-plan-type',dlg());await db('Tasks').click();
  let entries=dlg().locator('.picker-list'), member=entries.getByRole('button',{name:task,exact:true});
  await member.click();await db('Add selected (1)').click();await db('Add to plan').click();await member.waitFor();
  assert.ok(await member.isDisabled());
  const long=entries.getByRole('button',{name:/^Review canopy measurements/});await long.click();await keyboardFocus(long);await settle();
  evidence.picker=await long.evaluate(e=>{const box=e.getBoundingClientRect(),range=document.createRange();range.selectNodeContents(e.firstChild);return {lines:[...range.getClientRects()].length,content:[...e.children].map(n=>({text:n.textContent,inside:n.getBoundingClientRect().bottom<=box.bottom+1})),height:box.height,scrollHeight:e.scrollHeight,clientHeight:e.clientHeight};});
  if(after){assert.ok(evidence.picker.lines>=2);assert.ok(evidence.picker.content.every(n=>n.inside));}
  await shot('07-long-pick',long);
  await entries.getByRole('button',{name:'Review the sampling protocol',exact:true}).click();
  await entries.evaluate(e=>e.scrollTop=0);await shot('06-plan-picks',dlg());
  await ax('Plan',/^Item type$|^Calibrate the light meter$|^Review canopy measurements|^Add selected/);
  if(after)assert.match(evidence.ax.Plan.find(n=>n.name===task&&n.state.disabled)?.description||'',/In plan/);
  await adjust('Plan',{pick:long,support:long.locator('small').first(),member,choice:db('Tasks'),principal:db('Add selected (2)'),field:dlg().getByRole('searchbox')});
  await close();await close();
  await page.getByRole('button',{name:/^Inbox( \(|$)/}).first().click();const filters=dlg().locator('.segmented-controls');await checkGroup('Filter items',filters,'Texts');await shot('08-inbox-filter',filters);
  const rows=dlg().locator('.inbox-row');await rows.first().click();
  const editor=dlg().getByLabel('Captured text');await editor.fill('Edited canopy capture');
  await rows.nth(1).click({modifiers:['Control']});await settle();await keyboardFocus(rows.nth(1));
  assert.equal(await dlg().locator('.inbox-row[aria-pressed=true]').count(),2);await shot('09-inbox-multi',dlg());
  await ax('Inbox',/^Filter items$|^Texts|^Edited canopy capture|^Check the reference/);
  await adjust('Inbox',{inbox1:rows.first(),inbox2:rows.nth(1),choice:filters.locator('[aria-pressed=true]'),ordinary:db('Clear selection')});
  await rows.nth(1).press('Escape');await rows.first().click();assert.equal(await editor.inputValue(),'Edited canopy capture');await db('Delete').click();await db('Remove').waitFor();await db('Remove').hover();await adjust('Remove confirmation',{destructive:db('Remove'),ordinary:db('Cancel')});await db('Cancel').click();await close();
  await btn('Canopy survey').click();const files=page.locator('.files .file-row');
  await files.first().click();await files.nth(1).click({modifiers:['Control']});await keyboardFocus(files.nth(1));assert.equal(await page.locator('.file-row[aria-selected=true]').count(),2);
  await shot('10-file-selection',page.locator('.files'));await files.nth(3).click({modifiers:['Shift']});assert.equal(await page.locator('.file-row[aria-selected=true]').count(),3);
  const search=page.locator('.scoped-search input');await search.fill('Observations');const result=page.locator('.search-results [role=option]').first();await result.waitFor();await search.press('ArrowDown');assert.equal(await search.getAttribute('aria-activedescendant'),await result.getAttribute('id'));
  await ax('Search',/^Search this project|Observations.md/);
  await adjust('Search and files',{file:files.nth(1),result,field:search,scope:page.locator('.scoped-search select'),route:page.locator('[aria-current=page]').first(),choice:groupOf(btn('Reports').first()).locator('[aria-pressed=true]')});
  await search.press('Escape');await files.nth(1).press('Escape');assert.equal(await page.locator('.file-row[aria-selected=true]').count(),0);
  await files.first().press('ArrowDown');assert.equal(await page.locator('.file-row[aria-selected=true]').count(),1);
  const note=files.filter({hasText:'Observations.md'});await note.press('Enter');await page.locator('.reading-title').waitFor();
  await shot('12-doc-read',page.locator('.document-tools').first());await btn('Live Preview').click();
  const cm=page.locator('.cm-content').first();await cm.press('Control+Home');await page.keyboard.insertText('Selection review draft\n\n');await btn('Edit').click();
  assert.match(await cm.innerText(),/Selection review draft/);await shot('13-doc-edit',page.locator('.document-tools').first());
  await adjust('Document',{mode:btn('Edit'),otherMode:btn('Read'),save:btn('Save'),tab:page.locator('.document-tab [aria-pressed=true]').first(),rail:page.locator('.rail-toggle')});
  assert.ok(!(await fs.readFile(path.join(populated,project,'Observations.md'),'utf8')).includes('Selection review draft'));await cm.press('Control+s');await btn('Read').click();await page.waitForFunction(()=>document.querySelector('.prose')?.textContent.includes('Selection review draft'));await save();
}
