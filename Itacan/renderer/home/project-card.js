import { el } from '../ui/elements.js';

import {projectImage} from '../workspace/artwork.js';

// The editor uses the same Project surface, with a noninteractive outer element.
export function projectCard(name,category,session,{preview=false,previewUrl}={}) {
  const tile=el(preview?'div':'button','collection-card project-card'+(preview?' category-preview':''));
  if (!preview) {
    tile.type='button';
    tile.setAttribute('aria-label',name);
    tile.title=name;
  }
  const face=el('span','card-face'),caption=el('span','card-caption');
  const image=projectImage(category,session,previewUrl);
  image.classList.add('project-image');
  const label=el('small','project-category muted',category?.name || 'No category');
  label.title=label.textContent;
  caption.append(el('span','card-title',name),label);
  face.append(image,caption);
  tile.append(face);
  return tile;
}
