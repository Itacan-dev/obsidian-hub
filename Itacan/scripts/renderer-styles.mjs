import { readdir } from 'node:fs/promises';

// The desktop window loads public/app.css, including when a lazy view is mounted.
export async function checkRendererStyles(cssInputs, rendererDirectory = 'renderer') {
  for (const file of await readdir(rendererDirectory, {recursive:true})) {
    const source = 'renderer/' + file.replaceAll('\\', '/');
    if (source.endsWith('.css') && !Object.hasOwn(cssInputs, source)) {
      throw new Error('Renderer stylesheet missing from app.css: ' + source);
    }
  }
}
