  const out=(kind,data)=>console.log(JSON.stringify({kind,...data}));
  const project=path.join(library,"Projects/Forest survey");
  const names=Array.from({length:11},(_,i)=>"Study "+i+" Overwintered Norway spruce canopy layer and survey along transect east, north and west.md");
  for(let n of names) await writeFile(path.join(project,n),"# Survey\n\n"+n+"\n");
  await select(page,library,"Choose a folder");await btn("Forest survey").click();
  await page.setViewportSize({width:1060,height:742});
  await row("Companion.md").dblclick();await title("Companion").waitFor();
  const ready=async()=>{await page.waitForFunction(()=>!document.querySelector("#application").inert);await page.waitForTimeout(100)};
  const tab=name=>page.locator('.tabs').getByRole('button',{name,exact:true});
  async function snap(kind){
    await ready();
    out(kind,await page.evaluate(()=>{
      const strip=document.querySelector(".tabs");
      const tab=strip.querySelector("[aria-pressed=true]");
      const selected=tab.parentElement;
      const rect=e=>e&&[e.offsetWidth,e.offsetHeight,e.scrollLeft,e.scrollWidth,e.getBoundingClientRect().left,e.getBoundingClientRect().right];
      const css=(e,keys)=>Object.fromEntries(keys.split(" ").map(k=>[k,getComputedStyle(e)[k]]));
      return {order:[...strip.querySelectorAll("[data-path]")].map(b=>b.textContent.slice(0,10)),strip:rect(strip),tab:rect(selected),current:tab.textContent.slice(0,10),focus:document.activeElement?.outerHTML.slice(0,100),label:rect(tab),mode:document.querySelector(".switcher [aria-pressed=true]")?.textContent,
        style:css(tab,"fontFamily fontWeight fontSize lineHeight padding minHeight whiteSpace backgroundColor border color"),
        wrapper:css(selected,"backgroundColor border borderRadius"),stripStyles:css(strip,"gap padding overflow"),inactive:css(strip.querySelector(".document-tab:has([aria-pressed=false])")||selected,"backgroundColor border borderRadius"),
        toolBox:rect(document.querySelector(".document-tools")),heading:css(document.querySelector(".note-name"),"fontSize fontWeight color"),
        content:rect(document.querySelector(".document-pane"))}
    }));
  }
  await btn("Live Preview").click();await snap("live");await rail("Companion.md").click();await snap("sameNoteRailClick");
  for(let n of names){await context(rail(n),"New tab");await tab(n).waitFor();await ready()}
  await snap("overflow");await screenshot("tab-overflow");
  await page.keyboard.press("Control+Tab");await snap("cycleForward");
  await page.keyboard.press("Control+Shift+Tab");await snap("cycleBack");
  await tab(names.at(-1)).focus();await page.keyboard.press("Shift+Tab");await page.keyboard.press("Tab");await snap("focus");await screenshot("tab-focus");
  await page.keyboard.press("Shift+F10");out("menu",{items:await page.getByRole('menuitem').allTextContents()});
  await item("Move tab earlier").click();await snap("ordered");
  await btn("Presets").click();await item("Save as new preset").click();await nameDialog("Many","Save");
  await btn("Home").click();await btn("Presets").click();await item("Restore Many").click();await tab(names.at(-1)).waitFor();await snap("restoreOverflow");await screenshot("tab-restored");
  await btn("Home").click();await btn("Last File").click();await tab(names.at(-1)).waitFor();await snap("lastOverflow");
  await page.keyboard.press("Control+w");await snap("closedOne");
  await context(page.locator('.tabs [aria-pressed=true]'),"Close pane");await page.locator(".home").waitFor();
  out("closedFinal",{lastEnabled:await btn("Last File").isEnabled(),errors,remoteRequests});
