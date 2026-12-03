import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {identity} from '../phase-4h/implementation-review/measure.mjs';

export async function run({page,app,btn,dlg,db,size,settle,openLibrary,populated,theme,out}) {
    const result={identity:await identity(page,app),cases:[],traces:[]};
    const release=JSON.parse(await fs.readFile(path.join(out,'../phase-4i/implementation-review/verification/release.json'),'utf8'));
    assert.deepEqual(result.identity.served,release.served);
    const save=()=>fs.writeFile(path.join(out,'standalone-'+theme+'.json'),JSON.stringify(result,null,2));
    await openLibrary('Choose a folder',populated);
    await size(theme==='dark'?752:1440,theme==='dark'?800:900);
    const card=btn('Canopy survey'), menu=page.locator('.action-menu:popover-open');
    async function settings(motion) {
        await btn('Settings').click();
        await dlg().getByLabel('Motion',{exact:true}).selectOption(motion);
        if(theme==='dark'){
            await dlg().getByLabel('Density',{exact:true}).selectOption('Compact');
            await dlg().getByLabel('Text size',{exact:true}).selectOption('Extra large');
        }
        await db('Save settings').click();
        await page.waitForFunction(mode=>document.documentElement.dataset.motion===mode,motion);
        await dlg().waitFor({state:'hidden'}); await settle();
    }
    for(const mode of ['System','Reduced']){
        await settings(mode);
        for(const os of ['no-preference','reduce']){
            await page.emulateMedia({reducedMotion:os});
            const record=await card.evaluate(e=>{
                const read=()=>{const s=getComputedStyle(e),b=e.getBoundingClientRect();return {size:[b.width,b.height],ink:s.color,font:s.font,transition:s.transitionDuration,animation:s.animationDuration,delay:s.animationDelay,count:s.animationIterationCount,scroll:s.scrollBehavior,focus:document.activeElement===e};};
                const before=read(),original=e.getAttribute('style');
                const style=document.createElement('style');style.textContent='@keyframes investigationMotion {from {outline-offset:0px} to {outline-offset:1px}}';
                document.head.append(style);
                let trial;
                try {
                    Object.assign(e.style,{transition:'color 200ms linear 70ms',animation:'investigationMotion 180ms linear 90ms 3',scrollBehavior:'smooth'});
                    trial=read();trial.transitionDelay=getComputedStyle(e).transitionDelay;
                    const js=e.animate([{opacity:1},{opacity:.99}],{duration:240,delay:35});try{trial.waapi=js.effect.getTiming();}finally{js.cancel();}
                } finally {
                    if(original===null)e.removeAttribute('style');else e.setAttribute('style',original);
                    style.remove();
                }
                return {root:{...document.documentElement.dataset},osReduced:matchMedia('(prefers-reduced-motion: reduce)').matches,before,isolatedTrial:trial,restored:read()};
            });
            assert.deepEqual(record.before,record.restored);assert.equal(record.osReduced,os==='reduce');
            const scrollTrial=await page.evaluate(async()=>{
                const scroller=document.querySelector('.calendar-agenda');const original=scroller.scrollTop;
                scroller.scrollTo({top:0,behavior:'instant'});
                const before=scroller.scrollTop;
                try{const range=scroller.scrollHeight-scroller.clientHeight;scroller.scrollTo({top:200,behavior:'smooth'});const start=scroller.scrollTop;
                    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));const intermediate=scroller.scrollTop;
                    await new Promise(resolve=>setTimeout(resolve,500));const settled=scroller.scrollTop;scroller.scrollTo({top:200,behavior:'instant'});return {range,before,start,intermediate,settled,instant:scroller.scrollTop};
                }finally{scroller.scrollTo({top:original,behavior:'instant'});}
            });
            result.cases.push({...record,scrollTrial});
        }
    }
    // Change the real setting while a fixture-owned effect is running on a stable control.
    await settings('System');
    await btn('Settings').click();await dlg().getByLabel('Motion',{exact:true}).selectOption('Reduced');
    await page.evaluate(()=>{
        const e=document.querySelector('#library-button');
        const effect=e.animate([{opacity:1},{opacity:.99}],{duration:5000});
        const read=()=>({setting:document.documentElement.dataset.motion,phase:effect.playState,duration:effect.effect.getTiming().duration,opacity:getComputedStyle(e).opacity});
        window.motionSettingTrial={read,effect,before:read()};
    });
    try {
        await db('Save settings').click();await dlg().waitFor({state:'hidden'});
        result.liveAppChange=await page.evaluate(()=>({before:window.motionSettingTrial.before,after:window.motionSettingTrial.read()}));
        assert.equal(result.liveAppChange.after.setting,'Reduced');assert.equal(result.liveAppChange.after.phase,'running');
    }finally{await page.evaluate(()=>{window.motionSettingTrial.effect.cancel();delete window.motionSettingTrial;});}
    await page.reload();await btn('Settings').waitFor();
    await btn('Settings').click();result.reopened={motion:await dlg().getByLabel('Motion',{exact:true}).inputValue(),root:await page.locator('html').getAttribute('data-motion')};
    assert.equal(result.reopened.motion,'Reduced');await db('Cancel').click();await settings('System');
    await page.emulateMedia({reducedMotion:'no-preference'});
    async function trace(label,action){
        await page.evaluate(()=>{
            window.motionTrace=[];
            const start=performance.now();
            const capture=(reason)=>{
                const node=document.querySelector('.action-menu:popover-open,dialog[open],.desk-rail,.workspace-work,.home-panels');
                const f=document.activeElement,b=node?.getBoundingClientRect(),scroll=document.querySelector('#view');
                window.motionTrace.push({ms:Math.round((performance.now()-start)*10)/10,reason,surface:node?.className,
                    box:b&&[b.x,b.y,b.width,b.height],focus:f.ariaLabel||f.textContent.trim().slice(0,36),notice:!document.querySelector('#message')?.hidden,
                    selection:document.querySelector('.action-menu:popover-open [aria-checked=true]')?.textContent,
                    menu:document.querySelector('.action-menu:popover-open')?.ariaLabel,scroll:scroll?.scrollTop,rail:document.querySelector('.desk-rail')?.offsetWidth,agenda:document.querySelector('.calendar-agenda')?.scrollTop,animations:document.getAnimations().map(a=>[a.animationName||a.transitionProperty||a.constructor.name,a.effect?.target?.tagName,a.effect?.target?.className,a.effect?.getTiming().duration])});
            };
            const obs=new MutationObserver(()=>capture('mutation'));
            obs.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['open','hidden','aria-expanded','aria-pressed']});
            function frame(){capture('frame');if(obs===window.motionObserver)requestAnimationFrame(frame);}
            window.motionObserver=obs;frame();
        });
        try {await action();await settle();await page.waitForTimeout(100);}
        finally {result.traces.push({label,frames:await page.evaluate(()=>{window.motionObserver.disconnect();window.motionObserver=null;return window.motionTrace;})});await save();}
    }
    await trace('Local calendar week reveal',async()=>{await btn('Next week').click();});
    await trace('Mounted notice via fixture IPC',async()=>{
        await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].webContents.send('library-notice','Motion investigation fixture'));
        const message=page.locator('#message');await message.waitFor();await message.click();
    });
    await trace('Home context and Escape',async()=>{await card.click({button:'right'});await menu.waitFor();await page.keyboard.press('Escape');});
    await trace('Settings dialog open and Escape',async()=>{await btn('Settings').click();await dlg().waitFor();await page.keyboard.press('Escape');});
    await trace('Workspace navigation',async()=>{await card.click();await btn('Sort by').first().waitFor();});
    await trace('Files checked sort choice',async()=>{await btn('Sort by').first().click();await menu.getByRole('menuitemradio').last().click();await btn('Sort by').first().click();await page.keyboard.press('Escape');});
    const handle=page.getByRole('button',{name:'Reorder Samples'});
    await trace('Keyboard folder reorder and return',async()=>{
        const order=()=>page.locator('.workspace [data-root]').evaluateAll(es=>es.map(e=>e.dataset.root));
        const initial=await order();await handle.press('Alt+Home');await settle();const first=await order();await handle.press('Alt+End');await settle();result.folderOrder={initial,first,last:await order()};assert.notDeepEqual(first,result.folderOrder.last);
    });
    const file=page.locator('.files .file-row').filter({hasText:'Observations.md'});
    await trace('Replacement menu and return',async()=>{await file.click({button:'right'});const item=menu.getByRole('menuitem',{name:'Open in…'});await item.focus();await item.press('ArrowRight');await menu.getByRole('menuitem',{name:'New tab'}).waitFor();await page.keyboard.press('Escape');await item.waitFor();await page.keyboard.press('Escape');});
    await trace('Open document',async()=>{await file.press('Enter');await page.locator('.reading-title').waitFor();});
    const toggle=page.locator('.rail-toggle');
    await trace('Rail collapse and rapid return',async()=>{await toggle.click();await toggle.click();});
    const divider=page.getByRole('separator',{name:'Workspace rail width'}), box=await divider.boundingBox();
    if(box)await trace('Direct rail resize and Escape cancellation',async()=>{
        const x=box.x+box.width/2,y=box.y+box.height/2;
        await page.mouse.move(x,y);await page.mouse.down();try{await page.mouse.move(x-40,y,{steps:4});await page.keyboard.press('Escape');}finally{await page.mouse.up();}
    });
    await settings('Reduced');
    const {exe,profile,source}=result.identity;
    await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().forEach(w=>w.destroy()));
    await app.close();
    const {_electron}=await import('playwright-core');
    const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
    const fresh=await _electron.launch({executablePath:exe,env,args:['--user-data-dir='+profile,source]});
    try{
        const reopened=await fresh.firstWindow();
        await reopened.getByRole('button',{name:'Settings',exact:true}).click();
        const dialog=reopened.locator('dialog[open]');
        result.freshProcess={pid:await fresh.evaluate(()=>process.pid),motion:await dialog.getByLabel('Motion',{exact:true}).inputValue(),root:await reopened.locator('html').getAttribute('data-motion')};
        assert.notEqual(result.freshProcess.pid,result.identity.pid);assert.equal(result.freshProcess.root,'Reduced');assert.equal(result.freshProcess.motion,'Reduced');
    }finally{
        await fresh.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().forEach(w=>w.destroy()));await fresh.close();
    }
    await save();
}
