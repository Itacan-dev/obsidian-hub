// Use the production creation form, including its empty-catalogue first run.
export async function createTestProject(page,name) {
  const project=page.getByRole('dialog',{name:'Create project',exact:true});
  await page.getByRole('button',{name:'New project',exact:true}).click();
  await project.getByLabel('Project name',{exact:true}).fill(name);
  const category=project.getByLabel('Category',{exact:true});
  if(!(await category.locator('option').evaluateAll(options=>options.some(option=>option.value)))) {
    await project.getByRole('button',{name:'New category',exact:true}).click();
    const editor=page.getByRole('dialog',{name:'New category',exact:true});
    await editor.getByLabel('Category name',{exact:true}).fill('Fieldwork');
    await editor.getByRole('button',{name:'Create category',exact:true}).click();
    await editor.waitFor({state:'hidden'});
  } else {
    const existing=await category.locator('option').evaluateAll(options=>options.find(option=>option.value).value);
    await category.selectOption(existing);
  }
  await project.getByRole('button',{name:'Create project',exact:true}).click();
  await project.waitFor({state:'hidden'});
}
