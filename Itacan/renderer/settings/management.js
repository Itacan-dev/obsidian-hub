import preferences from '../../contracts/preferences.cjs';
import {button,el} from '../ui/elements.js';
import {showDialog} from '../ui/dialog.js';
import {field} from '../ui/field.js';
import {pickPath} from '../ui/forms.js';

const {shortcuts,periods,coverArt}=preferences;

// Check both the portable map and the combination that will actually run on this device.
export function checkBindings(portable,overrides) {
  for (const local of [{},overrides]) {
    const seen=new Map();
    for (const [name,[label,standard]] of Object.entries(shortcuts)) {
      const binding=local[name] || portable[name] || standard;
      const normalized=binding.replace(/^Mod\+/,/Mac/.test(navigator.platform)?'Cmd+':'Ctrl+');
      if (seen.has(normalized)) throw Error(binding+' is already assigned to '+seen.get(normalized)+'. Choose a different binding for '+label+'.');
      seen.set(normalized,label);
    }
  }
}

function manage(title,description,content,label,save) {
  return showDialog({title,symbol:'windowSettings',description,content,actions:[
    {label:'Cancel',value:false},{label,value:true,primary:true,run:save}
  ]});
}

export function editBindings(local,portable,overrides,capture,save) {
  const draft={...(local?overrides:portable)},body=el('div','settings-fields');
  for (const [name,[label,standard]] of Object.entries(shortcuts)) {
    const input=field(body,local?label+' override':label,'text',draft[name] || (local?'':standard));
    input.readOnly=true;
    if(local)input.placeholder=portable[name] || standard;
    input.onkeydown=event=>{
      if(event.key==='Escape' || event.key==='Tab' && !event.ctrlKey && !event.metaKey && !event.altKey) return;
      event.preventDefault();
      if(local && event.key==='Backspace'){delete draft[name];input.value='';return;}
      const binding=capture(event);
      if(binding){draft[name]=binding;input.value=binding;}
    };
  }
  return manage(local?'Device keyboard overrides':'Keyboard shortcuts',
    local?'Press a key combination, or Backspace to use the library binding.':'Focus a binding and press the new key combination.',
    body,'Save bindings',()=>save(draft));
}

export function editCovers(ctx,save) {
  const covers=structuredClone(ctx.settings.preferences().covers || {}),body=el('div','settings-fields');
  for(const period of periods){
    const original=covers[period] || {art:'horizon',path:'',position:47};
    const edit=patch=>{covers[period]={...original,...covers[period],...patch};};
    const group=el('fieldset','settings-cover');
    group.append(el('legend','type-section',period));
    const art=field(group,'Bundled image','select',original.art,coverArt);
    art.onchange=()=>edit({art:art.value});
    const file=el('span','muted',original.path || 'Using bundled image');
    const actions=el('div','actions');
    actions.append(button('Choose library image',async()=>{
      const path=await pickPath(ctx,'Choose library image','image','');
      if(!path)return;
      if(!/\.(png|jpe?g|webp|gif|avif)$/i.test(path))throw Error('Choose a PNG, JPEG, WebP, GIF or AVIF image.');
      edit({path});file.textContent=path;
    }),button('Use bundled image',()=>{edit({path:''});file.textContent='Using bundled image';}));
    group.append(file,actions);
    const position=field(group,'Vertical position (%)','number',original.position);
    position.required=true;position.min='0';position.max='100';position.step='1';
    position.oninput=()=>edit({position:position.valueAsNumber});
    body.append(group);
  }
  return manage('Home covers','Choose an image and position for each time of day.',body,'Save covers',()=>save({covers}));
}

export function editWebsites(ctx,save) {
  const sites=structuredClone(ctx.settings.preferences().websites || []),body=el('div','settings-fields');
  const list=el('div','settings-fields');
  const add=button('Add website',()=>{sites.push({label:'',url:''});draw();list.lastElementChild.querySelector('input').focus();});
  body.append(list,add);
  function draw(){
    list.replaceChildren();
    for(const [index,site] of sites.entries()){
      const row=el('div','settings-link');
      const name=field(row,'Name','text',site.label),address=field(row,'Address','url',site.url);
      name.required=address.required=true;
      name.oninput=()=>site.label=name.value;address.oninput=()=>site.url=address.value;
      row.append(button('Remove',()=>{sites.splice(index,1);draw();(list.children[index]?.querySelector('input') || add).focus();}));
      list.append(row);
    }
    add.disabled=sites.length>=24;
  }
  draw();
  return manage('Website shortcuts','Save the names and addresses to this library.',body,'Save websites',()=>save({websites:sites}));
}
