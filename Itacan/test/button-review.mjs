import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {buttonTrialRunner,readButton} from './button-trials.mjs';

function measureFooter(dialog) {
  const footer=dialog.querySelector('footer.dialog-actions');
  const group=footer.querySelector('.dialog-action-peers') || footer;
  const box=node=>{const r=node.getBoundingClientRect();return [r.x,r.y,r.width,r.height];};
  const peers=[...group.querySelectorAll('button')].filter(n=>n.getClientRects().length);
  const buttons=peers.map(node=>{
    const rect=box(node),old=node.style.cssText,c=getComputedStyle(node);
    const padding=c.padding,gap=c.gap;
    node.style.inlineSize='max-content';
    const intrinsic=box(node)[2];
    node.style.cssText=old;
    const hit=document.elementFromPoint(rect[0]+rect[2]/2,rect[1]+rect[3]/2);
    return {name:node.textContent,rect,intrinsic,padding,gap,reachable:node.contains(hit)};
  });
  const body=dialog.querySelector('.dialog-body');
  let scroll;
  if(body) {
    const old=body.scrollTop,before=box(footer);
    body.scrollTop=old ? 0 : 30;
    scroll={available:body.scrollHeight-body.clientHeight,moved:body.scrollTop!==old,footerFixed:box(footer)[1]===before[1]};
    body.scrollTop=old;
  }
  return {title:dialog.querySelector('h2').textContent,buttons,footer:box(footer),group:box(group),direction:getComputedStyle(group).gridAutoFlow,
    peerGap:getComputedStyle(group).gap,clearance:getComputedStyle(footer).paddingTop,overflow:footer.scrollWidth-footer.clientWidth,scroll};
}

function contrast(a,b) {
  function luminance(rgb) {
    const [r,g,b]=rgb.match(/[\d.]+/g).slice(0,3).map(n=>Number(n)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
    return .2126*r+.7152*g+.0722*b;
  }
  const values=[luminance(a),luminance(b)].sort((x,y)=>y-x);
  return (values[0]+.05)/(values[1]+.05);
}

export async function reviewButtons({page,app,out,theme,btn,db,dlg,close,task,size,settle,openLibrary,populated}) {
  const implemented=!process.env.ITACAN_BUTTON_APP;
  const dir=path.join(out,implemented?'implemented':'before',theme);
  await fs.mkdir(dir,{recursive:true});
  const footers=[],states=[],trials=[],accessibility=[],captures={};
  const trial=buttonTrialRunner(page,trials),cdp=await page.context().newCDPSession(page);
  const write=()=>fs.writeFile(path.join(dir,'measurements.json'),JSON.stringify({footers,states,trials,accessibility,captures})+'\n');
  const pref=(density='Comfortable',textSize='Standard',accent='Theme default')=>page.locator('html').evaluate((n,p)=>Object.assign(n.dataset,p),{density,textSize,accent});
  const rest=()=>page.mouse.move(0,0);
  const raw=name=>page.locator('button').filter({hasText:new RegExp('^'+name+'$')}).first();
  const open=async(name)=>{await btn(name).first().click();await dlg().waitFor();await rest();};
  async function shot(name,detail) {
    const shared=['home','task','confirmation'];
    const views=theme==='dark'?['task-property','task-narrow','project','quick-add']:['creation','settings','task-extra-large'];
    if(!shared.includes(name) && !views.includes(name))return;
    await settle();
    await page.screenshot({path:path.join(dir,name+'.png'),caret:'hide'});
    if(detail) captures[name]=await detail.boundingBox();
  }
  async function ax(name){
    const {nodes}=await cdp.send('Accessibility.getFullAXTree');
    accessibility.push({view:name,buttons:nodes.filter(n=>!n.ignored && n.role?.value==='button').map(n=>({name:n.name?.value,state:(n.properties||[]).filter(p=>['pressed','disabled','focused','expanded'].includes(p.name)).map(p=>[p.name,p.value.value])}))});
  }
  async function state(name,locator,{image=false}={}) {
    const row=await locator.evaluate(readButton);
    const {color,surface,outline}=row.paint;
    row.textRatio=contrast(color,surface);
    if(row.state.focus)row.focusRatio=contrast(outline,surface);
    states.push({name,...row});
    if(implemented && !row.state.disabled){
      const onTint=['ordinary-hover-focus','ordinary-pointer-held','ordinary-space-focus','quiet-hold-focus','entry-blue-hover','entry-hover','entry-held'].includes(name);
      const ink=name.startsWith('entry')?'error':name.startsWith('primary')?'on-accent':name.startsWith('danger')?'on-danger':onTint?'accent-text':'ink';
      const fill=onTint?'tint':name.startsWith('primary')?(name==='primary-focus'?'accent-fill':'accent-hover'):name.startsWith('danger')?(name==='danger-focus'?'danger':'danger-hover'):name==='quiet'?'floating':'button';
      const [expectedInk,expectedFill]=await locator.evaluate((node,roles)=>{
        const style=getComputedStyle(node),pixel=document.createElement('canvas').getContext('2d');
        return roles.map(role=>{
          pixel.fillStyle=style.getPropertyValue('--'+role).trim();
          return 'rgb('+pixel.fillStyle.slice(1).match(/../g).map(hex=>parseInt(hex,16)).join(', ')+')';
        });
      },[ink,fill]);
      assert.equal(color,expectedInk,name+' ink');assert.equal(surface,expectedFill,name+' effective fill');
      if(/held|hold|space/.test(name))assert.ok(row.state.active,name+' native :active');
      if(name.includes('focus'))assert.ok(row.state.focus,name+' :focus-visible');
      assert.ok(row.textRatio>=4.5,name+' contrast '+row.textRatio);
      if(row.state.focus)assert.ok(row.focusRatio>=3,name+' focus '+row.focusRatio);
    }
    if(image)await locator.screenshot({path:path.join(dir,'state-'+name+'.png')});
    return row;
  }
  async function footer(view,config={},constrained=false) {
    const row=await dlg().evaluate(measureFooter);
    footers.push({view,...config,...row});
    if(implemented && row.buttons.length){
      const widths=row.buttons.map(b=>b.rect[2]);
      assert.ok(Math.max(...widths)-Math.min(...widths)<=1,view+' equal widths '+widths);
      if(!constrained)assert.ok(Math.abs(widths[0]-Math.max(...row.buttons.map(b=>b.intrinsic)))<=1,view+' intrinsic '+JSON.stringify(row.buttons));
      assert.ok(row.buttons.every(b=>b.reachable),view+' reachable '+JSON.stringify(row.buttons));
      assert.ok(row.overflow<=1,view+' overflow');
    }
    return row;
  }
  async function matrix(view) {
    for(const density of ['Comfortable','Compact'])for(const textSize of ['Standard','Large','Extra large'])for(const accent of ['Theme default','Blue']){
      await pref(density,textSize,accent);
      await footer(view,{density,textSize,accent});
    }
    await pref();
  }
  async function keyboardFocus(target) {
    await target.focus();await page.keyboard.press('Shift+Tab');await page.keyboard.press('Tab');
    assert.ok(await target.evaluate(n=>n.matches(':focus-visible')));
  }
  async function widthTrial(id,stable={}) {
    const rows=await dlg().evaluate(measureFooter),changed={};
    for(const b of rows.buttons)(Math.abs(b.rect[2]-b.intrinsic)>.1?changed:stable)[b.name]=db(b.name);
    await trial(id,'.dialog-action-peers','grid-auto-columns','max-content',changed,stable,true);
  }
  try {
    await size(1440,900);await openLibrary('Choose a folder',populated);await rest();
    await shot('home');await ax('Home');
    const add=btn('Add task'),selected=page.locator('.segmented-controls button[aria-pressed=true]').first();
    await state('ordinary',add,{image:true});await keyboardFocus(add);await add.hover();
    await state('ordinary-hover-focus',add,{image:true});await page.mouse.down();
    await state('ordinary-pointer-held',add,{image:true});
    if(implemented)await trial('F pointer','.button','--button-press-surface','var(--button)',{add},{selected});
    await rest();await page.mouse.up();
    await add.hover();await page.mouse.down();await page.mouse.up();
    await dlg().waitFor();assert.equal(await page.locator('dialog[open]').count(),1);
    await db('Close dialog').press('Enter');await dlg().waitFor({state:'hidden'});
    assert.ok(await add.evaluate(n=>n===document.activeElement));
    await keyboardFocus(add);await page.keyboard.down('Space');
    await state('ordinary-space-focus',add,{image:true});
    if(implemented)await trial('F Space','.button','--button-press-surface','var(--button)',{add},{selected});
    await page.keyboard.up('Space');await dlg().waitFor();assert.equal(await page.locator('dialog[open]').count(),1);await close();
    await keyboardFocus(add);await page.keyboard.press('Enter');await dlg().waitFor();await close();
    const year=btn('Next year');
    if(implemented){assert.ok(await year.isDisabled());await trial('G year','button:disabled','opacity','.72',{year},{add});}
    await open(task);await shot('task',dlg().locator('footer'));await ax('Task');await matrix('Task');
    const entry=db('Delete task'),save=db('Save'),cancel=db('Cancel'),dismiss=db('Close dialog');
    await state('quiet',dismiss,{image:true});
    await keyboardFocus(dismiss);await page.keyboard.down('Space');await state('quiet-hold-focus',dismiss);
    await page.keyboard.press('Tab');await page.keyboard.up('Space');await rest();
    await state('entry',entry,{image:true});
    await pref('Compact','Large','Blue');await state('entry-blue',entry);
    await entry.hover();await state('entry-blue-hover',entry);await rest();await pref();
    await entry.hover();await state('entry-hover',entry);
    await page.mouse.down();await state('entry-held',entry);await rest();await page.mouse.up();
    if(implemented){
      await widthTrial('H task',{dismiss,add:raw('Add task')});
      const original=await footer('Task original label');
      await save.evaluate(n=>n.textContent='Save edited task');
      try{const longer=await footer('Task longer label');assert.ok(longer.buttons[0].rect[2]>original.buttons[0].rect[2]);}
      finally{await db('Save edited task').evaluate(n=>n.textContent='Save');}
      await trial('C Save resting','.button.primary','background','var(--danger)',{save},{cancel,entry});
      await save.hover();await trial('C Save hover','.button.primary','--primary-button-hover','var(--danger-hover)',{save},{cancel,entry});await rest();
    }
    await keyboardFocus(save);await state('primary-focus',save,{image:true});await save.hover();await state('primary-hover-focus',save);
    await page.keyboard.down('Space');await state('primary-space-focus',save,{image:true});await page.keyboard.press('Tab');await page.keyboard.up('Space');await rest();
    await db('Start date').click();await rest();await shot('task-property');await state('local-apply',db('Apply'));await page.keyboard.press('Escape');
    await pref('Comfortable','Extra large');await shot('task-extra-large',dlg().locator('footer'));
    await size(340,620);const narrow=await footer('Narrow task',{textSize:'Extra large',width:340},true);
    if(implemented){assert.equal(narrow.direction,'row');assert.ok(narrow.scroll.moved && narrow.scroll.footerFixed);}
    await shot('task-narrow');await size(1440,900);await pref();
    await entry.click();await rest();
    assert.ok(await db('Cancel').evaluate(n=>n===document.activeElement));
    await shot('confirmation',dlg().locator('footer'));await ax('Confirmation');await matrix('Confirmation');
    const final=dlg().locator('[data-destructive]'),editor=page.locator('dialog[open]').first(),lower=name=>editor.locator('footer button').filter({hasText:new RegExp('^'+name+'$')});
    if(implemented){
      const ordinary=db('Cancel'),quiet=db('Close dialog'),primary=lower('Save'),warning=lower('Delete task');
      await trial('A ordinary','.button','background','var(--tint)',{ordinary,second:lower('Cancel'),warning},{quiet,primary,final});
      await trial('D task','.button.destructive-entry','--destructive-entry-foreground','var(--accent-text)',{warning},{ordinary,final,error:editor.locator('.form-error')});
      await trial('E task','.button[data-destructive]','background','var(--danger-hover)',{final},{ordinary,primary,warning});
      await widthTrial('H confirmation',{quiet});
    }
    await keyboardFocus(final);await state('danger-focus',final,{image:true});await final.hover();await state('danger-hover-focus',final);
    await page.keyboard.down('Space');await state('danger-held-focus',final,{image:true});await page.keyboard.press('Tab');await page.keyboard.up('Space');
    await db('Cancel').click();await entry.waitFor();
    const returned=await entry.evaluate(n=>n===document.activeElement);
    states.push({name:'Task confirmation focus return',returned});
    if(implemented)assert.ok(returned,'Task confirmation returns focus to Delete task');
    await close();
    await open('New project');await shot('creation');await matrix('Creation');
    if(implemented){
      const create=dlg().locator('footer .primary');
      await trial('C Create resting','.button.primary','background','var(--danger)',{create},{cancel:db('Cancel')});
      await create.hover();await trial('C Create hover','.button.primary','--primary-button-hover','var(--danger-hover)',{create},{cancel:db('Cancel')});
    }
    await close();await open('Quick Add');const tiles=dlg().locator('.capture-destinations button'),send=db('Send to Inbox');
    assert.ok(await send.isDisabled());
    if(implemented){
      await trial('G Send','button:disabled','opacity','.72',{send,tile:tiles.first()},{choose:db('Choose files')});
      await send.evaluate(n=>n.click());assert.equal(await dlg().locator('[role=status]').textContent(),'');
    }
    await dlg().locator('textarea').fill('Compare the light meter readings.');await rest();
    await shot('quick-add',dlg().locator('.capture-destinations'));await ax('Quick Add');await matrix('Quick Add peers');
    if(implemented){
      const items={task:tiles.nth(0),note:tiles.nth(1),append:tiles.nth(2)};
      await trial('H Quick Add independence','.dialog-action-peers','grid-auto-columns','max-content',{},{...items,send},true);
      await trial('I destinations','.capture-editor .capture-destinations','grid-template-columns','2fr 1fr 1fr',items,{send,clear:db('Clear'),choose:db('Choose files')},true);
    }
    await dlg().locator('textarea').fill('');
    await app.evaluate(({dialog},file)=>{dialog.showOpenDialog=async()=>({filePaths:[file],canceled:false});},path.join(populated,'Projects','Canopy survey','Observations.md'));
    await db('Choose files').click();await db('Add files to…').waitFor();
    await matrix('Quick Add with attachment');
    if(implemented){
      const peers=await footer('Quick Add attachment peers and leading Clear');
      assert.deepEqual(peers.buttons.map(b=>b.name),['Add files to…','Send to Inbox']);
      const clear=await db('Clear').boundingBox();
      assert.ok(clear.x+clear.width<peers.group[0] && clear.width<peers.buttons[0].rect[2]);
    }
    await close();await open('Settings');await shot('settings');await matrix('Settings');await close();
    await open('Log progress');await matrix('Progress Report');await close();
    await open('Edit plan');await footer('Plan');if(implemented)await trial('D Plan Remove','.button.destructive-entry','--destructive-entry-foreground','var(--accent-text)',{},{remove:db('Remove').first()});
    await db('Add to plan').click();await matrix('Plan picker');await close();await db('Done').click();
    await open('Inbox');const inboxDelete=dlg().locator('.inbox-delete');await inboxDelete.waitFor();
    await inboxDelete.click();await rest();assert.ok(await db('Cancel').evaluate(n=>n===document.activeElement));
    if(implemented){
      const warning=page.locator('dialog[open] .inbox-delete'),final=dlg().locator('[data-destructive]'),ordinary=db('Cancel');
      await trial('D Inbox','.button.destructive-entry','--destructive-entry-foreground','var(--accent-text)',{warning},{ordinary,final});
      await trial('E Inbox','.button[data-destructive]','background','var(--danger-hover)',{final},{ordinary,warning});
    }
    await db('Cancel').click();
    const count=await dlg().locator('.inbox-row').count();
    await inboxDelete.click();await db('Remove').press('Enter');
    await page.waitForFunction(count=>document.querySelectorAll('dialog[open] .inbox-row').length===count-1,count);
    await close();
    await btn('Canopy survey').first().click();await page.locator('.files .file-row').first().waitFor();await rest();await shot('project');await ax('Project');
    await open(task);
    if(implemented)await trial('B quiet','.button.quiet','background','var(--button)',{dismiss:db('Close dialog'),support:page.locator('.task-title.quiet,button.quiet.type-body').first()},{tool:page.locator('button[aria-label="New note"]'),add:raw('Add task'),save:db('Save')});
    await close();await open('Roadmap');await db('Add phase').click();await matrix('Roadmap phase');await close();await close();
    await page.getByRole('option').filter({hasText:'Button review reference.md'}).dblclick();await page.locator('.reading-title').waitFor();
    const reference=page.locator('.prose a[href]').first();await reference.waitFor();
    await btn('Presets').click();await page.getByRole('menuitem',{name:'Save as new preset'}).click();await matrix('Preset');
    if(implemented){
      await trial('C document link resting','.button.primary','background','var(--danger)',{save:db('Save')},{reference});
      await db('Save').hover();await trial('C document link hover','.button.primary','--primary-button-hover','var(--danger-hover)',{save:db('Save')},{reference});
      await dlg().getByLabel('Name',{exact:true}).fill(' ');
      await db('Save').click();const error=dlg().getByRole('alert');await error.waitFor();
      assert.equal(await error.innerText(),'Enter a preset name.');
      await trial('D displayed form error','.button.destructive-entry','--destructive-entry-foreground','var(--accent-text)',{},{error,cancel:db('Cancel'),save:db('Save')});
    }
    await close();
    await btn('Workspace').click();await btn('The Oath').click();await dlg().getByRole('checkbox',{name:task,exact:true}).check();
    await db('Take Oath').click();const oath=page.locator('.oath-control.active');await oath.waitFor();await rest();
    await open(task);
    if(implemented){
      const other={oath,selected:page.locator('button[aria-pressed=true]').first()};
      assert.ok(await oath.evaluate(n=>n.classList.contains('active')));
      await trial('C active Oath resting','.button.primary','background','var(--danger)',{save:db('Save')},other);
      await db('Save').hover();await trial('C active Oath hover','.button.primary','--primary-button-hover','var(--danger-hover)',{save:db('Save')},other);
    }
    await close();
    const names=(view)=>accessibility.find(row=>row.view===view).buttons;
    for(const [view,expected] of Object.entries({Home:['Add task','New project'],Task:['Delete task','Cancel','Save'],'Quick Add':['Send to Inbox'],Project:['New note','New folder']})){
      for(const name of expected)assert.ok(names(view).some(b=>b.name===name),view+' AX '+name);
    }
    assert.deepEqual(names('Home').find(b=>b.name==='Next year').state,[['disabled',true]]);
    assert.ok(names('Home').some(b=>b.state.some(([key,value])=>key==='pressed' && value)));
    assert.ok(names('Confirmation').some(b=>b.name==='Cancel' && b.state.some(([key,value])=>key==='focused' && value)));
    console.log(theme,footers.length,'footer observations,',trials.length,'reversible trials,',states.length,'state samples');
  } finally {await write();}
}
