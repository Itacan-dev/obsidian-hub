# Run from Itacan. Extend the existing isolated launcher check in memory.
param([Parameter(Mandatory=$true)][string]$OutDirectory)
$ErrorActionPreference='Stop'
$env:ITACAN_CALENDAR_EVIDENCE=(Resolve-Path -LiteralPath $OutDirectory).Path
$launcher = Get-Content -Raw -Encoding UTF8 -LiteralPath 'docs/icon-refinement/launcher.mjs'
$extra = @'
  const calendar=page.locator('.calendar-panel');
  assert.equal(await calendar.count(),1);
  assert.equal(await calendar.locator('.event-agenda-list').count(),1);
  assert.equal(await page.evaluate(()=>typeof window.itacanCalendar),'undefined');
  assert.doesNotMatch(await calendar.innerText(),/Next week|Connect calendar/);
  const create=page.getByRole('button',{name:'Create in Calendar'});
  await create.click();
  const menu=page.getByRole('menu',{name:'Create in Calendar'});
  await menu.waitFor();
  const commands=await menu.getByRole('menuitem').allTextContents();
  assert.deepEqual(commands,['New event','New Plan','New task']);
  await menu.getByRole('menuitem',{name:'New event'}).click();
  const editor=page.getByRole('dialog',{name:'Add event'});
  await editor.getByLabel('Title',{exact:true}).fill('Launcher event');
  await editor.getByLabel('All day',{exact:true}).check();
  await editor.getByRole('button',{name:'Add event'}).click();
  await calendar.getByText('Launcher event',{exact:true}).waitFor();
  await page.reload();await calendar.getByText('Launcher event',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Expand Calendar'}).click();
  await page.locator('.dashboard-panels[data-panel-moving]').waitFor({state:'detached'});
  const grid=calendar.getByRole('grid');
  await grid.waitFor();
  const current=grid.locator('[aria-current=date]');
  assert.ok(await current.evaluate(n=>n.hasAttribute('data-occupied')));
  const top=()=>calendar.locator('.calendar-agenda').evaluate(n=>n.scrollTop);
  const position=await top();
  await calendar.getByRole('button',{name:'Next month'}).click();
  assert.equal(await current.count(),0);
  assert.equal(await top(),position);
  await calendar.getByRole('button',{name:'Back to today'}).click();
  await current.waitFor();
  const switches=await page.locator('.panel-switcher button').evaluateAll(nodes=>nodes.map(n=>n.title));
  assert.deepEqual(switches,['Calendar','Plan','Tasks','Workspaces','Progress']);
  await page.getByRole('button',{name:'Collapse Calendar'}).click();
  await grid.waitFor({state:'hidden'});
'@
if (-not $launcher.Contains("  const client=await context") -or -not $launcher.Contains("new URL('launcher.json',import.meta.url)")) {throw 'Review the launcher harness before use'}
$launcher.Replace("  const client=await context",$extra +[Environment]::NewLine+"  const client=await context").Replace("new URL('launcher.json',import.meta.url)","path.join(process.env.ITACAN_CALENDAR_EVIDENCE,'launcher.json')").Replace('freshProfile:true','commands,switches,monthNavigation:true,persistedEvent:true,freshProfile:true') | node --input-type=module -
if ($LASTEXITCODE -ne 0) {throw 'launcher failed'}
Get-Content -LiteralPath (Join-Path $OutDirectory 'launcher.json')
