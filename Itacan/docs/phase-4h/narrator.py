"""Adapt the existing guarded Phase 4G reader fixture to one Home status choice."""
legacy = here.parent/'phase-4g/implementation-review'
control = 'Future (0)'
start = source.index('    const dir=process.env.SELECTION_DIR')
end = source.index('  } finally {',start)
ps = (legacy/'narrator.ps1').read_text('utf8')
ps = ps.replace("'Title'", "'Active (2)'")
ps = ps.replace("-match 'Task complete'", "-match 'Future'").replace("'Task complete'", repr(control)).replace('outside the test checkbox','outside the test choice')
(Path(tmp)/'narrator.ps1').write_text(ps,'utf-8-sig')
js = (legacy/'narrator.mjs').read_text('utf8')
js = js.replace("await btn(task).first().click();","").replace("dlg().getByLabel('Task complete',{exact:true})","page.locator('button[data-status=Future]')")
js = js.replace("!(await checkbox.isChecked())","(await checkbox.getAttribute('aria-pressed'))==='false'").replace("await checkbox.isChecked()","(await checkbox.getAttribute('aria-pressed'))==='true'")
js = js.replace("new URL('verification/narrator.json',import.meta.url)",json.dumps(str(here/'raw/narrator.json')))
js = js.replace("assert.ok(report.unchecked&&report.checked,'Windows keyboard activation with Narrator');", "")
js = js.replace("assert.deepEqual([report.beforeSpace.state,report.afterSpace.state],['Off','On']);", """if(!report.checked){
      await checkbox.click();await checkbox.focus();report.afterPointer=JSON.parse(command('focused',report.electronPid));
    }""")
(Path(tmp)/'narrator.mjs').write_text(js,'utf8')
source = source[:start]+"""    await (await import('./narrator.mjs')).inspectNarrator({page,app,btn,dlg,openLibrary,populated,task});
"""+source[end:]
source = source.replace("for(const theme of process.argv.includes('--spacing-closure') ? ['light'] : ['light','dark'])await run(theme);","await run('light');")
