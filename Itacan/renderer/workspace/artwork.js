import {el} from '../ui/elements.js';

const resourceArt={Knowledge:'knowledge',Research:'research',Explorations:'explorations',Inspiration:'inspiration'};
function image(src) {
  const picture=el('img');
  picture.alt=''; picture.draggable=false; picture.src=src;
  return picture;
}

export function resourceImage(name) {
  return resourceArt[name] ? image('/assets/'+resourceArt[name]+'.jpg') : null;
}

export function projectImage(category,session,previewUrl) {
  const placeholder='/assets/project-placeholder.jpg';
  const managedUrl=category?.artwork && 'itacan://image/'+category.artwork.split('/').map(encodeURIComponent).join('/')+'?library='+encodeURIComponent(session);
  const picture=image(previewUrl || managedUrl || (category?placeholder:'/assets/project.jpg'));
  if(managedUrl && !previewUrl) picture.addEventListener('error',()=>{picture.src=placeholder;},{once:true});
  return picture;
}
