import { button, el } from '../ui/elements.js';
import { field } from '../ui/field.js';
import { showDialog } from '../ui/dialog.js';
import { pickResourceFolder } from '../workspace/shared-folders.js';
import { projectCard } from './project-card.js';

const byName=new Intl.Collator(undefined,{numeric:true,sensitivity:'base'});
const catalogue=ctx=>[...ctx.categories.list()].sort((a,b)=>byName.compare(a.name,b.name));

function categoryOptions(ctx,select,selected='') {
  select.replaceChildren(new Option('Choose a category',''));
  for (const category of catalogue(ctx)) select.add(new Option(category.name,category.id));
  select.value=selected;
}

function categorySelect(ctx,parent,selected) {
  const select=field(parent,'Category','select','',[]);
  select.required=true;
  categoryOptions(ctx,select,selected);
  return select;
}

function categoryEditor(ctx,category,projectName='Example project') {
  const body=el('div','settings-fields category-editor');
  const name=field(body,'Category name','text',category?.name || '');
  name.required=true;name.maxLength=180;
  const preview=el('div','category-preview-slot');
  body.append(preview);
  const upload=field(body,'Artwork','file');
  upload.accept='.jpg,.jpeg,.png,.gif,.webp,.avif';
  let artwork=category?.artwork || '', selection, objectUrl, validation;
  function drawPreview() {
    preview.replaceChildren(projectCard(projectName,{name:name.value.trim() || 'Category name',artwork},
      ctx.library.session,{preview:true,previewUrl:objectUrl}));
  }
  function releasePreview() {
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    objectUrl=undefined;
  }
  const reset=button('Use placeholder',()=>{
    selection=null;validation=undefined;artwork='';upload.value='';upload.setCustomValidity('');
    releasePreview();
    drawPreview();reset.disabled=true;
  },{appearance:'quiet'});
  reset.disabled=!artwork;
  upload.onchange=()=>{
    const file=upload.files[0];
    if (!file) return;
    selection=file;
    upload.setCustomValidity('');
    reset.disabled=false;
    validation=validateArtwork(file);
  };
  async function validateArtwork(file) {
    let problem='';
    if (file.size>16*1024*1024 || !/\.(jpe?g|png|gif|webp|avif)$/i.test(file.name))
      problem='Choose a JPEG, PNG, GIF, WebP or AVIF image up to 16 MiB.';
    else {
      try {
        const bitmap=await createImageBitmap(file);
        bitmap.close();
      } catch { problem='This image cannot be opened. Choose another image.'; }
    }
    if (selection!==file) return;
    if (problem) {
      upload.setCustomValidity(problem);
      if (body.isConnected) upload.reportValidity();
      return;
    }
    const previous=objectUrl;
    objectUrl=URL.createObjectURL(file);
    drawPreview();
    if (previous) URL.revokeObjectURL(previous);
  }
  name.oninput=drawPreview;
  drawPreview();
  body.append(reset);
  const folders=[...(category?.folders || [])];
  const folderSection=el('section','category-folders');
  const folderList=el('ul','category-folder-list');
  const add=button('Add Resource folder',()=>pickResourceFolder(ctx,{
    title:'Choose Resource folder',confirm:'Choose folder',commit:path=>{
      if (folders.some(folder=>folder===path || folder.startsWith(path+'/') || path.startsWith(folder+'/')))
        throw Error('This folder overlaps an existing default.');
      folders.push(path);
      drawFolders();
    }
  }));
  folderSection.append(el('h3','type-section','Default Resource folders'),
    el('p','muted','Copied to new Projects in this category.'),folderList,add);
  function drawFolders() {
    folderList.replaceChildren();
    for (const folder of folders) {
      const row=el('li','category-setting-row');
      const remove=button('Remove',()=>{
        folders.splice(folders.indexOf(folder),1);
        drawFolders();add.focus();
      },{appearance:'quiet'});
      remove.setAttribute('aria-label','Remove '+folder);
      row.append(el('span','category-folder-path',folder),remove);
      folderList.append(row);
    }
    folderList.hidden=!folders.length;
  }
  drawFolders();
  body.append(folderSection);
  let savedId;
  return showDialog({title:category?'Edit category':'New category',symbol:'windowProjectCategory',content:body,
    actions:[{label:'Cancel',value:null},{label:category?'Save category':'Create category',primary:true,
      get value(){return savedId;},
      async run() {
        await validation;
        if (!upload.validity.valid) throw Error(upload.validationMessage);
        const categoryName=name.value.trim().normalize('NFC');
        const data={name:categoryName,folders};
        if (category) data.id=category.id;
        if (selection===null) data.artwork=null;
        else if (selection) data.artwork={name:selection.name,bytes:new Uint8Array(await selection.arrayBuffer())};
        await ctx.categories.save(data);
        savedId=category?.id || ctx.categories.list().find(item=>item.name===categoryName)?.id;
      }
    }]}).finally(()=>{selection=undefined;releasePreview();});
}

export function createProjectDialog(ctx) {
  const body=el('div','settings-fields category-form');
  const name=field(body,'Project name');
  name.required=true;name.maxLength=180;
  const category=categorySelect(ctx,body);
  body.append(button('New category',async()=>{
    const id=await categoryEditor(ctx,null,name.value.trim() || 'Example project');
    if (id) {
      categoryOptions(ctx,category,id);
      category.focus();
    }
  }));
  return showDialog({title:'Create project',symbol:'windowProject',content:body,actions:[
    {label:'Cancel',value:false},
    {label:'Create project',value:true,primary:true,run:()=>ctx.categories.createProject({name:name.value.trim(),categoryId:category.value})}
  ]});
}

export function changeProjectCategory(ctx,project) {
  const body=el('div','settings-fields category-form');
  const select=categorySelect(ctx,body,ctx.categories.forProject(project.path)?.id);
  if (!ctx.categories.list().length) body.append(el('p','muted','Create a category in Settings → Workspaces to assign this Project.'));
  return showDialog({title:'Change project category',symbol:'windowProjectCategory',description:project.name,content:body,actions:[
    {label:'Cancel',value:false},
    {label:'Save category',value:true,primary:true,run:()=>ctx.categories.assign({project:project.path,categoryId:select.value})}
  ]});
}

export function projectCategorySettings(ctx) {
  const section=el('section','category-settings');
  const heading=el('div','section-heading'),list=el('div','category-settings-list');
  const add=button('New category',async()=>{
    const created=await categoryEditor(ctx);
    if (created) draw(created);
  });
  heading.append(el('h3','type-section','Project categories'),add);
  section.append(heading,list);
  function draw(focusId) {
    list.replaceChildren();
    const categories=catalogue(ctx);
    if (!categories.length) list.append(el('p','empty','No project categories.'));
    for (const category of categories) {
      const row=el('div','category-setting-row');
      const usage=ctx.categories.usage(category.id);
      const info=el('div','category-setting-info');
      info.append(el('strong','',category.name));
      const edit=button('Edit',async()=>{
        if (await categoryEditor(ctx,category)) draw(category.id);
      });
      edit.setAttribute('aria-label','Edit '+category.name);
      const remove=button('Delete',async()=>{
        const deleted=await showDialog({title:'Delete category?',description:category.name,
          actions:[{label:'Cancel',value:false},{label:'Delete category',value:true,primary:true,appearance:'destructive-confirmation',
            run:()=>ctx.categories.remove({id:category.id})}]});
        if (deleted) { draw();add.focus(); }
      },{appearance:'destructive-entry'});
      remove.setAttribute('aria-label','Delete '+category.name);
      if (usage) {
        const present=ctx.library.projects.filter(project=>ctx.categories.forProject(project.path)?.id===category.id).length;
        const guidance=present<usage?'Restore missing Project folders and reassign before deleting.':'Reassign before deleting.';
        const reason=el('small','muted','Used by '+usage+' Project'+(usage===1?'':'s')+'. '+guidance);
        reason.id='usage-'+category.id;
        info.append(reason);
        remove.disabled=true;
        remove.setAttribute('aria-describedby',reason.id);
      }
      const actions=el('div','actions');
      actions.append(edit,remove);
      row.append(info,actions);list.append(row);
      if (category.id===focusId) edit.focus({preventScroll:true});
    }
  }
  draw();
  return section;
}
