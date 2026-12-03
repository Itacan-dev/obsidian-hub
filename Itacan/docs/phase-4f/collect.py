"""Reuse the pinned Phase 4E launchers and disposable data with the button observer."""
from pathlib import Path
import sys

here = Path(__file__).resolve().parent
mode = sys.argv[1]
if mode not in {"native", "windows", "standalone"}:
    raise SystemExit("Use native, windows or standalone.")
previous = here.parent / "phase-4e" / "collect.py"
setup, _ = previous.read_text(encoding="utf-8").rsplit("exec(compile(driver,", 1)
# The previous adapters use __file__ to select the observer and output directory.
exec(compile(setup, str(previous), "exec"))
# Keep the routing from the icon investigation. Only collect button evidence.
start = native_tail.index("    const catalog=await evaluate(")
end = native_tail.index("    for(const [view,expression]", start)
native_tail = native_tail[:start] + native_tail[end:]
# Capture the actual calendar period commands after moving away from the current week.
home_ready = "await stableHome();await save('Home');"
calendar = r"""
    await evaluate("[...document.querySelectorAll('.home-calendar button')].find(e=>e.checkVisibility({visibilityProperty:true}) && e.textContent.trim()==='Week')?.click();void 0");
    await waitFor("[...document.querySelectorAll('.hub-calendar-period button')].some(e=>e.ariaLabel==='Next week' && e.checkVisibility({visibilityProperty:true}))");
    await evaluate("[...document.querySelectorAll('.hub-calendar-period button')].find(e=>e.ariaLabel==='Next week' && e.checkVisibility({visibilityProperty:true})).click();void 0");
    await save('Calendar week away');
    await evaluate("[...document.querySelectorAll('.home-calendar button')].find(e=>e.checkVisibility({visibilityProperty:true}) && e.textContent.trim()==='Agenda')?.click();void 0");
"""
# Measure real pointer input and CSS focus in the host, then release outside the control.
pointer = r"""
    const selector='.home-upcoming [aria-label="Add task"]';
    const target=await evaluate(`(()=>{const e=[...document.querySelectorAll(${JSON.stringify(selector)})].find(n=>n.checkVisibility({visibilityProperty:true}));
        if(!e)return null;const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()`);
    if(target){
        await call('Input.dispatchMouseEvent',{type:'mouseMoved',...target});
        await save('Hub Add task hover');
        await call('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',buttons:1,clickCount:1,...target});
        await save('Hub Add task pointer held');
        await call('Input.dispatchMouseEvent',{type:'mouseMoved',x:1,y:1,buttons:1});
        await call('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',x:1,y:1,clickCount:1});
    }
"""
native_tail = native_tail.replace(home_ready, home_ready + pointer + calendar)
marker = "samples.push({view,axButtons,mounted:"
windows_tail = windows_tail.replace(marker, """if (['Quick Add','Confirmation'].includes(view) && result.rows[expected]) {
    const png=await call('Page.captureScreenshot',{format:'png',fromSurface:true});
    fs.writeFileSync(path.join(dir,view==='Quick Add'?'hub-quick-add.png':'hub-confirm.png'),Buffer.from(png.data,'base64'));
} """ + marker)
# Use the same observer for native dashboards, production windows and standalone.
exec(compile(driver, str(prior / "collect.py"), "exec"))
