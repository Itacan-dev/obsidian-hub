import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';

export async function categoryChecks({page,app,btn,dlg,shot,disk,library,temp,results,restart}){
  const active=()=>page.locator('dialog[open]').last();
  const action=name=>active().getByRole('button',{name,exact:true});
  const field=name=>active().getByLabel(name,{exact:true});
  const tile=name=>page.locator('.project-grid').getByRole('button',{name,exact:true});
  const parent=page.getByRole('dialog',{name:'Create project',exact:true});
  const note=path.join(library,'Projects/River transects/Observations.md');
  const initial=await disk();
  assert.equal((initial.projectCategories || []).length,0);
  assert.equal(await tile('River transects').locator('.project-category').innerText(),'No category');
  assert.equal(await btn('New project').evaluate(n=>!!n.closest('.panel-actions')),true);
  const record=results.categories={};
  async function settings(){
    await btn('Settings').click();await action('Workspaces').click();
  }
  async function folder(resource,name){
    await action('Add Resource folder').click();
    await field('Resource').selectOption({label:resource});await action(name).click();await action('Choose folder').click();
    await page.getByRole('dialog',{name:'Choose Resource folder'}).waitFor({state:'hidden'});
  }
  async function failNextWrite(message){
    const target=await fs.realpath(path.join(library,'itacan-work.json'));
    await app.evaluate((_,args)=>{
      const fs=process.getBuiltinModule('node:fs/promises'),rename=fs.rename;
      fs.rename=async function(source,dest){
        if(dest!==args.target)return rename.call(this,source,dest);
        fs.rename=rename;throw Error(args.message);
      };
    },{target,message});
  }
  async function selectCategory(name){await field('Category').selectOption({label:name});}
  async function assign(name,category){
    await tile(name).click({button:'right'});
    await page.getByRole('menuitem',{name:'Change category',exact:true}).click();
    await selectCategory(category);await action('Save category').click();
    await tile(name).locator('.project-category').getByText(category,{exact:true}).waitFor();
  }
  await btn('New project').click();await field('Project name').fill('Estuary survey');
  await action('Create project').click();assert.ok(await parent.isVisible());
  await action('New category').click();await field('Category name').fill('Canceled category');await action('Cancel').click();
  assert.equal(await field('Project name').inputValue(),'Estuary survey');assert.deepEqual(await disk(),initial);
  await action('New category').click();await field('Category name').fill('Water studies');
  const original=path.join(temp,'Source photograph.jpg');
  const bytes=await fs.readFile('assets/research.jpg');await fs.writeFile(original,bytes);
  await field('Artwork').setInputFiles({name:'Broken.png',mimeType:'image/png',buffer:Buffer.from('89504e470d0a1a0a','hex')});
  await page.waitForFunction(()=>document.querySelector('input[type=file]').validity.customError);
  await action('Create category').click();assert.equal((await disk()).projectCategories?.length || 0,0);
  await field('Artwork').setInputFiles(original);
  await folder('Research','Papers');
  await shot('category-artwork-preview',active());
  await failNextWrite('Category metadata write interrupted for review');
  await action('Create category').click();await active().getByRole('alert').filter({hasText:'interrupted for review'}).waitFor();
  assert.equal(await field('Category name').inputValue(),'Water studies');assert.deepEqual(await disk(),initial);
  await action('Create category').click();
  await page.getByRole('dialog',{name:'New category',exact:true}).waitFor({state:'hidden'});
  const cat=(await disk()).projectCategories.find(c=>c.name==='Water studies');
  assert.ok(cat.id);assert.equal(await field('Category').inputValue(),cat.id);
  assert.equal(await field('Project name').inputValue(),'Estuary survey');
  await fs.unlink(original);assert.deepEqual(await fs.readFile(path.join(library,cat.artwork)),bytes);
  await failNextWrite('Project metadata write interrupted for review');
  await action('Create project').click();await active().getByRole('alert').filter({hasText:'interrupted for review'}).waitFor();
  assert.equal(await field('Project name').inputValue(),'Estuary survey');assert.equal(await field('Category').inputValue(),cat.id);
  await assert.rejects(fs.stat(path.join(library,'Projects/Estuary survey')),{code:'ENOENT'});
  await action('Create project').click();await parent.waitFor({state:'hidden'});
  const estuary='Projects/Estuary survey',river='Projects/River transects';
  await tile('Estuary survey').waitFor();
  const firstArtwork=await tile('Estuary survey').locator('img').evaluate(async img=>{
    await img.decode();return decodeURIComponent(new URL(img.src).pathname.slice(1));
  });
  assert.equal(firstArtwork,cat.artwork);
  assert.deepEqual((await disk()).sharedFolders[estuary],['Resources/Research/Papers']);
  await assign('River transects','Water studies');assert.deepEqual((await disk()).sharedFolders[river],initial.sharedFolders[river]);
  await settings();await action('New category').click();await field('Category name').fill('water STUDIES');
  await action('Create category').click();await active().getByRole('alert').filter({hasText:/name|exist/i}).waitFor();
  assert.equal((await disk()).projectCategories.length,1);
  await field('Category name').fill('Desk studies');await action('Create category').click();
  await action('Edit Water studies').click();await field('Category name').fill('Field science');
  const newBytes=await fs.readFile('assets/knowledge.jpg');
  await field('Artwork').setInputFiles({name:'Replacement.jpg',mimeType:'image/jpeg',buffer:newBytes});
  await active().getByRole('button',{name:/remove.*papers/i}).click();await folder('Knowledge','Maps');
  await action('Save category').click();
  assert.ok(await action('Delete Field science').isDisabled());
  await action('Cancel').click();
  const afterEdit=await disk(),edited=afterEdit.projectCategories.find(c=>c.id===cat.id);
  assert.equal(edited.name,'Field science');assert.deepEqual(edited.folders,['Resources/Knowledge/Maps']);
  assert.deepEqual(afterEdit.sharedFolders[estuary],['Resources/Research/Papers']);
  const arts=[];
  for(const name of ['River transects','Estuary survey']){
    const t=tile(name);assert.equal(await t.locator('.project-category').innerText(),'Field science');
    const img=t.locator('.project-image');
    arts.push(await img.evaluate(async image=>{await image.decode();return {size:image.naturalWidth,path:decodeURIComponent(new URL(image.src).pathname.slice(1))};}));
  }
  assert.ok(arts.every(a=>a.size>0 && a.path===edited.artwork));assert.deepEqual(await fs.readFile(path.join(library,edited.artwork)),newBytes);
  await btn('New project').click();await field('Project name').fill('Lagoon archive');await selectCategory('Field science');
  await action('Create project').click();await parent.waitFor({state:'hidden'});
  assert.deepEqual((await disk()).sharedFolders['Projects/Lagoon archive'],['Resources/Knowledge/Maps']);
  await assign('Lagoon archive','Desk studies');
  assert.deepEqual((await disk()).sharedFolders['Projects/Lagoon archive'],['Resources/Knowledge/Maps']);
  await settings();assert.ok(await action('Delete Desk studies').isDisabled());
  const sort=field('Project sorting');
  await sort.selectOption('Category');await action('Cancel').click();
  const sorted=await page.locator('.project-grid > button').evaluateAll(cards=>cards.map(n=>[n.dataset.planTier,n.getAttribute('aria-label'),n.querySelector('.project-category').textContent]));
  assert.deepEqual(sorted.slice(0,4).map(row=>[row[0],row[2]]),[['0','No category'],['1','Field science'],['2','Desk studies'],['2','Field science']]);
  assert.ok(sorted.slice(4).every(row=>row[2]==='No category'));
  await settings();await field('Project sorting').selectOption('Custom');await action('Cancel').click();
  await assign('Lagoon archive','Field science');await settings();
  await action('Delete Desk studies').click();await action('Cancel').click();
  assert.equal((await disk()).projectCategories.length,2);
  await action('Delete Desk studies').click();await action('Delete category').click();
  await action('Edit Desk studies').waitFor({state:'hidden'});await action('Cancel').click();
  assert.equal((await disk()).projectCategories.length,1);
  assert.equal(await fs.readFile(note,'utf8'),'# Transects\n');
  assert.ok(await tile('Heather field').getByText('No category',{exact:true}).isVisible());
  await restart();
  const restored=await disk();assert.deepEqual(restored.projectCategories,[edited]);
  assert.deepEqual(restored.sharedFolders[river],initial.sharedFolders[river]);
  record.catalogue={name:edited.name,stableIdAcrossRename:edited.id===cat.id,categoryOrderWithinPlanTiers:sorted.slice(0,5),rejectedCorruptImage:true,artworkDigest:createHash('sha256').update(newBytes).digest('hex'),
    referencingCards:arts.length,renderedAfterSourceRemoval:true};
  record.creation={required:true,emptyCatalogue:true,nestedCancel:true,nestedSelection:true,duplicateRetried:true,failedProjectWriteRolledBack:true,
    categoryWriteRetried:true,subsequentDefaults:restored.sharedFolders['Projects/Lagoon archive'],originalDefaults:restored.sharedFolders[estuary],
    assignedProject:restored.sharedFolders[river],guardedDeletion:true,unusedDeletion:true,legacyNoteUnchanged:true};
  console.log('Verified nested creation, errors and retry, managed image updates, copied defaults, reassignment, deletion and reopening.');
}
