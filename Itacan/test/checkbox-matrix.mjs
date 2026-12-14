import assert from 'node:assert/strict';
import {measureContrast} from './design-lab/contrast.mjs';
import fs from 'node:fs/promises';
import path from 'node:path';

// Playwright's locator clip stays in unzoomed coordinates. Electron captures device-independent pixels.
async function capture(app,node){
  const rect=await node.evaluate(n=>{
    const b=n.getBoundingClientRect();
    return {x:b.x,y:b.y,width:b.width,height:b.height};
  });
  const png=await app.evaluate(async({BrowserWindow},rect)=>{
    const web=BrowserWindow.getAllWindows()[0].webContents,z=web.getZoomFactor();
    const region=Object.fromEntries(Object.entries(rect).map(([k,v])=>[k,Math.round(v*z)]));
    return (await web.capturePage(region)).toPNG().toString('base64');
  },rect);
  return Buffer.from(png,'base64');
}

const rgb=value=>value.match(/[\d.]+/g).slice(0,3).map(Number);
function luminance(value){
  const [r,g,b]=rgb(value).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
  return .2126*r+.7152*g+.0722*b;
}
function ratio(a,b){
  const x=luminance(a),y=luminance(b);
  return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
}
const round=n=>+n.toFixed(3);
const decimal=hex=>'rgb('+hex.match(/[a-f0-9]{2}/gi).map(v=>parseInt(v,16)).join(', ')+')';

// Inspect the rendered PNG separately from computed style. Discard antialiased edge pixels.
async function pixels(app,node,b,zoom=false){
  const image=zoom?await capture(app,node):await node.screenshot({animations:'disabled',scale:'device'});
  const data=await app.evaluate(({nativeImage},{png,fill,ink})=>{
    const im=nativeImage.createFromBuffer(Buffer.from(png,'base64'));
    const bytes=im.toBitmap(),size=im.getSize();
    let solid=0,tick=0;
    for(let i=0;i<bytes.length;i+=4){
      const near=color=>color.every((v,c)=>Math.abs(bytes[i+2-c]-v)<6);
      if(near(fill))solid++;
      if(near(ink))tick++;
    }
    return {...size,solid,tick};
  },{png:image.toString('base64'),fill:rgb(b.background),ink:rgb(b.tick)});
  // A 14 px inner disk loses pixels to the separate edge, tick and antialiasing.
  const faceArea=b.size[0]*b.size[1]*(Math.min(data.width,data.height)/b.target[0])**2;
  assert.ok(data.solid>faceArea*.35 && data.tick>=1,JSON.stringify({data,b}));
  return data;
}

export async function matrix({app,page,dialog,shot,record,passed,measure,verifyBox,stable,away,out}){
  const root=page.locator('html'),card=dialog().locator('.task-preview');
  const box=card.getByLabel('Task complete',{exact:true}),steps=card.getByLabel('Step complete',{exact:true});
  const first=steps.first(),open=steps.nth(1);
  await box.press('Space');await away();
  const native=await app.evaluate(({nativeTheme,screen})=>({
    highContrast:nativeTheme.shouldUseHighContrastColors,scale:screen.getPrimaryDisplay().scaleFactor
  }));
  native.media=await page.evaluate(()=>matchMedia('(forced-colors:active)').matches);
  record.native=native;
  if(record.phase==='contrast'){
    assert.ok(native.highContrast && native.media,JSON.stringify(native));
    const system=await page.evaluate(()=>{
      const sample=document.createElement('span');sample.style.forcedColorAdjust='none';
      document.body.append(sample);
      const values={};
      for(const role of ['Highlight','HighlightText','CanvasText','GrayText']){
        sample.style.color=role;values[role]=getComputedStyle(sample).color;
      }
      sample.remove();return values;
    });
    record.palette=system;
    await shot('system-focus',card);
    for(const [kind,input] of [['task',box],['step',first],['open',open]]){
      const b=await input.evaluate(measure);
      verifyBox(b,kind!=='task');record[kind]=b;
      if(b.checked){
        assert.equal(b.background,system.Highlight);assert.equal(b.tick,system.HighlightText);
        b.pixels=await pixels(app,input.locator('..'),b);
      }else assert.equal(b.edge,system.CanvasText);
    }
    assert.equal(record.task.ring,'2px');
    await first.evaluate(n=>n.disabled=true);
    const disabled=await first.evaluate(measure);
    assert.equal(disabled.edge,system.GrayText);
    assert.equal(disabled.tick,system.HighlightText);assert.equal(disabled.background,system.Highlight);
    await box.evaluate(n=>n.setAttribute('aria-disabled','true'));
    await box.hover();
    const pending=await box.evaluate(measure);assert.equal(pending.background,system.Highlight);
    assert.equal(pending.tick,system.HighlightText);
    record.disabled=disabled;record.pending=pending;
    await shot('system-disabled',card);
    passed('Windows native High Contrast, system fill, tick, edge, focus, pending and disabled');
    return;
  }
  assert.ok(!native.media);
  if(record.phase==='display'){
    record.zoom=[];
    for(const factor of [1,1.25,1.5,2]){
      await app.evaluate(({BrowserWindow},zoom)=>BrowserWindow.getAllWindows()[0].webContents.setZoomFactor(zoom),factor);
      await stable();await box.scrollIntoViewIfNeeded();
      const actual=await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].webContents.getZoomFactor());
      assert.ok(Math.abs(actual-factor)<.001);
      const dpr=await page.evaluate(()=>window.devicePixelRatio);
      const item={factor,dpr};
      for(const [key,input] of [['task',box],['step',first]]){
        const b=await input.evaluate(measure);verifyBox(b,key==='step');
        item[key]=await pixels(app,input.locator('..'),b,true);
      }
      record.zoom.push(item);
      if(out){
        const name='zoom-'+Math.round(factor*100)+'.png';
        await fs.writeFile(path.join(out,name),await capture(app,card));
        record.captures.push(name);
      }
    }
    passed('Windows display scale with real Electron zoom and PNG sampling');
    return;
  }

  record.appearances=[];record.pairs=[];
  async function pointed(input){
    // On the native desktop a pointer can leave between move and the next frame.
    for(let i=0;i<4;i++){
      await input.hover();
      const sample=await input.evaluate(measure);
      if(await input.evaluate(n=>n.matches(':hover')))return sample;
    }
    throw Error('Pointer left the target before measurement');
  }
  for(const scheme of ['Light','Dark'])for(const accent of ['Theme default','Forest','Blue','Plum','Amber']){
    for(const textSize of ['Standard','Large','Extra large'])for(const density of ['Comfortable','Compact']){
      const motion=density==='Compact'?'Reduced':'System';
      await page.emulateMedia({reducedMotion:motion==='System'?'no-preference':'reduce'});
      await root.evaluate((n,values)=>Object.assign(n.dataset,values),{theme:'Classic '+scheme,scheme:scheme.toLowerCase(),accent,textSize,density,motion});
      await away();await stable();
      const b=await box.evaluate(measure),s=await first.evaluate(measure),o=await open.evaluate(measure);
      verifyBox(b);verifyBox(s,true);verifyBox(o,true);assert.equal(b.ring,'2px');
      assert.equal(s.background,b.background);assert.equal(s.tick,b.tick);
      const {colors}=await root.evaluate(measureContrast);
      assert.equal(b.background,decimal(colors['accent-fill']));assert.equal(b.tick,decimal(colors['on-accent']));
      assert.equal(o.edge,decimal(colors['control-line']));
      const surfaces=['paper','panel','card','field','floating','tint'].map(k=>decimal(colors[k]));
      const hover=rgb(decimal(colors.panel)).map((v,i)=>Math.round(v*.96+rgb(decimal(colors.ink))[i]*.04));
      surfaces.push('rgb('+hover.join(', ')+')');
      const minEdge=(...edges)=>Math.min(...surfaces.flatMap(x=>edges.map(y=>ratio(x,y))));
      const h=await pointed(box);
      assert.equal(h.background,decimal(colors['accent-hover']));
      await page.mouse.down();const held=await box.evaluate(measure);await away();await page.mouse.up();
      assert.equal(held.background,h.background);assert.ok(await box.isChecked());
      const neutral=await pointed(open);
      assert.equal(neutral.edge,decimal(colors.muted));assert.equal(neutral.background,o.background);
      await away();
      const boundary=minEdge(b.edge,h.edge,o.edge,neutral.edge,decimal(colors['focus-ring']));
      const mark=Math.min(ratio(b.background,b.tick),ratio(h.background,h.tick));
      assert.ok(boundary>=3 && mark>=4.5,JSON.stringify({scheme,accent,boundary,mark}));
      record.appearances.push({scheme,accent,textSize,density,motion,boundary:round(boundary),mark:round(mark)});
      if(textSize==='Standard' && density==='Comfortable'){
        const pair={scheme,accent,fill:b.background,mark:b.tick,edge:b.edge,hover:h.background};
        pair.task=await pixels(app,box.locator('..'),b);pair.step=await pixels(app,first.locator('..'),s);
        record.pairs.push(pair);await shot(scheme+'-'+accent.split(' ')[0],card);
      }
    }
  }
  assert.equal(record.appearances.length,60);
  passed('60 appearances, ordinary and reduced motion, hover and hold, paired ticks, focus and surface boundaries');
  const original=await box.evaluate(measure);
  const overrides={'--check-size':'18px','--check-radius':'6px','--check-mark-size':'16px',
    '--check-mark-stroke':'4','--check-focus-width':'1px'};
  await root.evaluate((n,values)=>{for(const [k,v] of Object.entries(values))n.style.setProperty(k,v);},overrides);
  for(const input of [box,first]){
    const b=await input.evaluate(measure);
    assert.deepEqual(b.size,[18,18]);assert.deepEqual(b.target,[24,24]);
    assert.deepEqual(b.mark,[16,16]);assert.equal(b.radius,input===box?'6px':'50%');
    assert.equal(await input.locator('..').locator('svg').evaluate(n=>getComputedStyle(n).strokeWidth),'4px');
    if(input===box)assert.equal(b.ring,'1px');
  }
  await root.evaluate((n,keys)=>{for(const k of keys)n.style.removeProperty(k);},Object.keys(overrides));
  assert.deepEqual(await box.evaluate(measure),original);
  passed('Shared size, radius, stroke, mark and focus adjustments and restoration');
  // Stress future theme tokens without adding preferences. Supply each pair at the role owner.
  record.stress=[];
  for(const value of ['rgb(1, 1, 1)','rgb(117, 117, 117)','rgb(254, 254, 254)']){
    const ink=['rgb(0, 0, 0)','rgb(255, 255, 255)'].sort((a,b)=>ratio(value,b)-ratio(value,a))[0];
    await root.evaluate((n,{value,ink})=>{
      n.style.setProperty('--accent-fill',value);n.style.setProperty('--on-accent',ink);
      n.style.setProperty('--check-perimeter','var(--accent-indicator)');
    },{value,ink});
    const b=await box.evaluate(measure);assert.equal(b.tick,ink);assert.equal(b.background,value);
    assert.ok(ratio(b.tick,value)>=4.5);
    record.stress.push({fill:value,tick:ink,contrast:round(ratio(b.tick,value)),pixels:await pixels(app,box.locator('..'),b)});
  }
  passed('Near-black, midtone and near-white test pairs with an independent edge');
}
