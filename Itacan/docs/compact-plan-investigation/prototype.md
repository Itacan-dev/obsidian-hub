# Obsidian Hub precedent

**Use the shared leading column and the close grouping of title and location.** The prototype aligns all three kinds horizontally. Its fixed top margin puts each symbol almost 7 px below the first line’s center in the measured fixture. Standalone [CHECK-01–05](../ui-conventions.md#global-checkboxes) lines 9–13 call for a 24 px target centered on the first adjacent line, with a 16 px square. Use that center for the folder and file glyphs too. Measure with wrapping and enlarged text. Keep the approved standalone route, state and permission rules.

## What ran

Obsidian was running. The Computer Use helper failed to initialize with `helper_sandbox_lock_failed` (Windows error 5), then exited unexpectedly on reset. The secondary read-only window client also exited twice before a window could be read. **Native Obsidian appearance remains unverified.** No activation, input, change to a vault, personal screenshot or sample drawn from user data was necessary.

I ran the actual Hub Home presentation, list, task card, route renderer and both stylesheets in headless Chrome 159.0.8154.59 with an isolated temporary profile. The 526 px body models a 556 px panel with two 14 px insets and two 1 px edges. The three synthetic entries use one title and one secondary line each. The fixture supplies DOM creation methods, inert services, empty SVG viewports for symbol measurements and Arial as the host font. It omits Obsidian’s native theme and surrounding chrome. The measurements describe rendered boxes in this fixture. They cannot establish optical glyph shape, actual vault zoom, checkbox interaction or native host styling.

All positions are CSS px from each row’s left edge, excluding the collection rail and its inset. A positive offset places the symbol below the title center.

| Root and preferred size | Leading box x / width | Title and secondary x | Title / secondary line height | Gap | First / subsequent row height | Center offset |
|---|---|---|---|---|---|---|
| 16 | 2 / 16 | 30 | 18.14 / 14.78 | 2 | 50.92 / 51.92 | +6.93 |
| 20 | 2 / 20 | 34 | 22.67 / 18.48 | 2 | 59.16 / 60.16 | +6.66 |

Task, workspace and file share each value apart from the 1 px separator before rows two and three. The title starts 12 px after the leading box. Hub’s fixed 8 px top margin yields a center 16 px down from the start of the title at the 16 px setting. The first line’s center is 9.07 px down. The standalone 24 px target and 8 px gap give a 12 px visible gap from the 16 px checkbox, while allowing a larger hit area.

## Where the precedent comes from

Paths below start in [the Hub plugin](../../../.obsidian/plugins/hub-project-menu/) unless stated otherwise.

- [Home view](../../../System/Dashboards/Home/view.js#L531) lines 531–560 and 3734–3752 mounts the compact presentation, a separate expanded body, a center Planner control and a creating plus. [plugin.js](../../../.obsidian/plugins/hub-project-menu/plugin.js#L11011) line 11011 connects Home to the adapter.
- [plan-home.js](../../../.obsidian/plugins/hub-project-menu/lib/ui/plan-home.js#L18) lines 18–58 prioritizes the active record over a finished preview, gives the pencil an exact ID and return target, and separates Finish from Hide. Hub’s center command, Delete, “No active Plan” and note pencil belong to that workflow. Standalone’s compact direction supersedes those placements.
- [plan-list.js](../../../.obsidian/plugins/hub-project-menu/lib/ui/plan-list.js#L18) lines 18–49 and [task-card.js](../../../.obsidian/plugins/hub-project-menu/lib/ui/task-card.js#L11) lines 11–25 place the native task checkbox and other symbols in the same leading slot. They preserve the host task row with importance, dates and description suppressed. [plan-presentation.js](../../../.obsidian/plugins/hub-project-menu/lib/ui/plan-presentation.js#L5) lines 5–17 supply Project or Resource and file ancestry. Lines 19–48 keep the Today caption and a separately scrolling collection.
- [styles.css](../../../.obsidian/plugins/hub-project-menu/styles.css#L5116) lines 409–415, 767–782, 5116–5120, 5131, 5146–5159 and 5179–5202 define the scale, slot, gap, 8 px vertical padding, adjacent separators, 3 px rail, caption and two-line clamp. Lines 5269–5274 define a quiet centered command with a rule. Retain the close text grouping, use standalone spacing tokens and let the compact body scroll the full note with the items. Leave the Hub rail, caption, clamp and footer rule in Hub. In standalone keep the approved rail on other surfaces per [T2](../ui-conventions.md#L61) and [the adjustment guide](../ui.md#L209), lines 209–218.

<details>
<summary>Reproduce the isolated Hub measurement from the Work directory</summary>

Source inspection used PowerShell `Get-Content`, `rg --files` and `rg -n` against the paths above, plus `git status --short -- '.obsidian/plugins/hub-project-menu' 'System/Dashboards/Home' 'Itacan/docs/compact-plan-investigation'`. Only the investigation directory was reported. The command below uses the checkout’s installed Playwright and local Chrome. All page network requests are blocked. The browser closes in the finalizer.

```powershell
@'
const fs = require('node:fs');
const { chromium } = require('./Itacan/node_modules/playwright-core');
const hub = '.obsidian/plugins/hub-project-menu';
const ui = ['task-card','plan-presentation','plan-list','route-breadcrumb','file-icons'];
const domain = ['native-task-location','task-planning','dates'];
const modules = Object.fromEntries([...ui.map(x=>'ui/'+x), ...domain.map(x=>'domain/'+x)]
    .map(x=>[x.split('/')[1], fs.readFileSync(hub+'/lib/'+x+'.js','utf8')]));
(async () => {
    const browser = await chromium.launch({channel:'chrome',headless:true});
    try {
        const page = await browser.newPage({viewport:{width:720,height:540}});
        await page.route('**/*', route => route.abort());
        await page.setContent('<main class="hub-button-scope"><div class="hub-plan-home"><section class="hub-plan-home-content"></section></div></main>');
        await page.addStyleTag({content:'*{box-sizing:border-box} html{font:16px Arial;--interactive-accent:#7365cc;--background-modifier-border:#ccc} main{width:526px}'});
        for (const path of [hub+'/styles.css','System/Dashboards/Home/view.css']) await page.addStyleTag({path});
        const data = await page.evaluate(async modules => {
            function create(tag,{text,cls,attr,type}={}) {
                const child = document.createElement(tag);
                if (cls) child.className = cls;
                if (text) child.textContent = text;
                if (type) child.type = type;
                for (const [k,v] of Object.entries(attr||{})) child.setAttribute(k,v);
                this.append(child);
                return child;
            }
            Object.assign(HTMLElement.prototype,{createEl:create,
                createDiv(o){return create.call(this,'div',o)},
                createSpan(o){return create.call(this,'span',o)},empty(){this.replaceChildren()}});
            const svg = host=>host.append(document.createElementNS('http://www.w3.org/2000/svg','svg'));
            const imports = {obsidian:{setIcon:svg}, icons:{setHubIcon:svg},
                'pointer-list-reorder':{createPointerListReorder:()=>null},
                'color-system':{},'plan-feedback':{},'task-operation':{}};
            function load(name) {
                const key = name.split('/').pop();
                if (imports[key]) return imports[key];
                if (!modules[key]) throw Error(key);
                const mod = {exports:{}};
                new Function('module','require',modules[key])(mod,load);
                return imports[key] = mod.exports;
            }
            const items = ['task','workspace','file'].map((kind,i)=>({
                entry:{kind,id:String(i),reference:{path:'Household/Flat/Key labels.md',type:'project'}},
                task:i===0?{text:'Measure the loose shelf',path:'Flat/Repairs.md'}:null,
                availability:'current',label:['Task','Household','Key labels.md'][i]}));
            const plan={subscribe(){},draft:{note:'Errands'},references:{
                resolve:async()=>items, workspace:()=>({root:'Household',name:'Household'})}};
            await new Promise(onRendered=>load('plan-presentation').mountPlanPresentation({
                root:document.querySelector('section'),component:{register(){}},plan,showStatus:false,onRendered}));
            function measure(size) {
                document.documentElement.style.fontSize = size+'px';
                document.documentElement.style.setProperty('--font-preferred-size',size+'px');
                return [...document.querySelectorAll('.hub-plan-row')].map((row,i)=>{
                    const {x,y,height} = row.getBoundingClientRect();
                    const rect = s=>row.querySelector(s).getBoundingClientRect();
                    const mark=rect('.hub-plan-leading > *'), t=rect('.hub-plan-title'), sub=rect('.home-task-location,.hub-plan-metadata');
                    return {size,kind:items[i].entry.kind,height,box:mark.width,markX:mark.x-x,
                        titleX:t.x-x,subX:sub.x-x,titleH:t.height,subH:sub.height,
                        gap:sub.y-t.bottom,offset:mark.y+mark.height/2-t.y-t.height/2};
                });
            }
            return [measure(16),measure(20)];
        }, modules);
        console.log(browser.version(),JSON.stringify(data,null,2));
    } finally { await browser.close(); }
})().catch(err=>{console.error(err);process.exitCode=1;});
'@ | node --input-type=commonjs
```

</details>
