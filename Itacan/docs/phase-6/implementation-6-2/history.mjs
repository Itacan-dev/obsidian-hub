import assert from 'node:assert/strict';

export async function historyChecks({page,btn,dlg,theme,shot,results,disk}) {
  const saved=await disk();
  const owner='Projects/Forest survey';
  const currentTheme=await page.locator('html').getAttribute('data-theme');
  const notes=saved.activity.filter(e=>!e.reopened && !e.removed && /Field notes\.md$/.test(e.path) && e.owner===owner);
  const task=saved.activity.find(e=>e.action==='task' && !e.removed && !e.reopened && saved.tasks.some(t=>t.id===e.taskId));
  const plan=saved.history.find(p=>p.entries.length), oath=saved.oathHistory?.[0];
  assert.ok(notes.length && task && plan && oath,'The review library needs real note activity, a completed Task, archived Plan and Oath.');
  const settings=page.getByRole('dialog',{name:'Settings',exact:true});
  const history=()=>settings.getByRole('button',{name:'History',exact:true}).click();
  const choices=settings.getByRole('group',{name:'History category'});
  const select=name=>choices.getByRole('button',{name,exact:true}).click();
  const close=()=>dlg().getByRole('button',{name:'Close dialog',exact:true}).click();
  const proofs={};
  for (const scheme of ['Classic Light','Classic Dark']) {
    const key=scheme.endsWith('Dark')?'dark':'light';
    await theme(scheme);
    await btn('Settings').click();
    await settings.getByRole('heading',{name:'Library appearance',exact:true}).waitFor();
    await history();
    const categories=await choices.getByRole('button').allTextContents();
    assert.deepEqual(categories,['Tasks','Plans','Oaths','Activity']);
    assert.equal(await settings.getByLabel('History workspace').inputValue(),'All workspaces');
    await settings.getByRole('button',{name:task.title,exact:true}).first().click();
    await page.getByRole('dialog',{name:'Edit task',exact:true}).waitFor();await close();
    await select('Plans');await settings.getByRole('button',{name:plan.note || 'Plan · '+plan.day,exact:true}).first().click();
    const snapshot=page.getByRole('dialog',{name:'Planner',exact:true});
    assert.equal(await snapshot.getByLabel('Planner date').inputValue(),plan.activeDay || plan.day);
    const interval=snapshot.locator('.plan-card[data-plan-key="'+plan.occurrenceId+'"]:has(.plan-card-toggle[aria-expanded=true])');
    await interval.getByText(plan.reason,{exact:true}).waitFor();
    await interval.getByRole('button',{name:plan.entries[0].label,exact:true}).waitFor();
    assert.equal(await interval.locator('textarea').count(),0);
    await close();
    await select('Oaths');await settings.getByLabel('Oath year').selectOption(oath.day.slice(0,4));
    const summary=settings.locator('.history-records summary').filter({hasText:'Oath '+oath.status+' · '+oath.day}).first();
    await summary.click();
    await settings.locator('.history-records details[open]').getByText(oath.originalOwner || oath.owner,{exact:true}).waitFor();
    await shot('settings-history-'+key,settings);
    await settings.getByRole('button',{name:'Statistics',exact:true}).click();
    const stats=page.getByRole('dialog',{name:'Statistics',exact:true});
    await stats.getByRole('heading',{name:'Work distribution',exact:true}).waitFor();
    assert.equal(await stats.locator('footer').count(),0);
    const ranges=stats.getByRole('group',{name:'Statistics range',exact:true});
    assert.deepEqual(await ranges.getByRole('button').allTextContents(),['7 days','30 days','3 months','1 year','All time']);
    await ranges.getByRole('button',{name:'30 days',exact:true}).click();
    await stats.getByLabel('Statistics workspace').selectOption(owner);
    const cards=await stats.getByRole('heading',{level:3}).allTextContents();
    assert.ok(cards.includes('Notes') && cards.includes('Work distribution') && cards.includes('Oaths'));
    await shot('settings-statistics-'+key,stats);
    await close();
    assert.ok(await settings.getByRole('button',{name:'Statistics',exact:true}).evaluate(n=>n===document.activeElement));
    await select('Activity');await settings.getByLabel('History workspace').selectOption(owner);
    const note=settings.locator('.history-records .progress-row').filter({hasText:'Field notes.md'}).getByRole('button').first();
    await note.waitFor();
    const dates=await settings.locator('.history-records .progress-row small').allTextContents();
    assert.ok(dates.length && dates.every(text=>text.startsWith(owner+' · ')));
    if (key==='light') {
      // An actual source opens immediately when the Settings draft is clean.
      await note.click();await settings.waitFor({state:'hidden'});
      await page.locator('.note-name[aria-label="Field notes"]').waitFor();
      await btn('Home').click();await page.locator('.project-grid').waitFor();
      await page.locator('.project-grid').getByRole('button',{name:'Forest survey',exact:true}).click();
      await page.locator('.workspace').waitFor();await btn('Settings').click();await history();
      assert.equal(await settings.getByLabel('History workspace').inputValue(),owner);
      await close();await btn('Home').click();await page.locator('.project-grid').waitFor();
    } else {
      // A discarded navigation request keeps a genuine unsaved appearance edit in Settings.
      await settings.getByRole('button',{name:'Appearance',exact:true}).click();
      await settings.getByLabel('Theme',{exact:true}).selectOption('Classic Light');
      await history();await select('Activity');await note.click();
      const discard=page.getByRole('dialog',{name:'Discard unsaved Settings edits?',exact:true});
      await discard.getByRole('button',{name:'Cancel',exact:true}).click();
      await settings.getByRole('button',{name:'Appearance',exact:true}).click();
      assert.equal(await settings.getByLabel('Theme',{exact:true}).inputValue(),'Classic Light');
      await close();assert.equal((await disk()).settings.theme,scheme);
    }
    proofs[key]={categories,statisticsCards:cards,scopedActivityRows:dates.length,
      range:'30 days',workspace:owner,openedExistingTask:true,openedArchivedPlan:true,oathYear:oath.day.slice(0,4),statisticsFooter:false};
  }
  await theme(currentTheme);
  const final=await disk();
  for (const key of ['activity','history','oathHistory','reports']) assert.deepEqual(final[key],saved[key],key+' preserved');
  results.history={...proofs,workspaceInitialScope:owner,sourceOpened:true,unsavedSettingsRetained:true};
}
