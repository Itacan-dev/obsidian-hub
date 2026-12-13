import MarkdownIt from 'markdown-it';
import texmath from 'markdown-it-texmath';
import katex from 'katex';
import 'katex/dist/katex.min.css';

const md = new MarkdownIt({ html: false }).use(texmath, {
  engine: katex, delimiters: 'dollars', katexOptions: { trust: false, throwOnError: false }
});

export function localURL(value, note) {
  if (!value || /^[a-z][a-z\d+.-]*:|^[\\/]/i.test(value) || value.includes('\\')) return null;
  const base = 'itacan://image/' + note.split('/').map(encodeURIComponent).join('/');
  const url = new URL(value, base);
  return /^\/(Projects|Resources)\//i.test(url.pathname) ? url : null;
}

md.renderer.rules.image = (tokens, index, options, env, renderer) => {
  const token = tokens[index];
  const target = env.note && localURL(token.attrGet('src'), env.note);
  if (!target) return md.utils.escapeHtml(token.content);
  target.searchParams.set('library', env.session);
  token.attrSet('src', target.href);
  token.attrSet('alt', renderer.renderInlineAsText(token.children || [], options, env));
  return renderer.renderToken(tokens, index, options);
};
md.renderer.rules.heading_open = (tokens, index, options, env, renderer) => {
  const slug = tokens[index + 1].content.toLowerCase().trim().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s+/g, '-');
  const count = env.headings.get(slug) || 0;
  env.headings.set(slug, count + 1);
  tokens[index].attrSet('id', 'heading-' + slug + (count ? '-' + count : ''));
  return renderer.renderToken(tokens, index, options);
};

// An unfiled Markdown capture has no workspace-relative image or link base.
export function renderCapturedMarkdown(container,text) {
  container.innerHTML=md.render(text,{headings:new Map()});
  for(const link of container.querySelectorAll('a[href]'))link.replaceWith(...link.childNodes);
}

export function renderPreview(container, text, note, session, openNote, onError) {
  container.innerHTML = md.render(text, { note, session, headings: new Map() });
  container.onclick = async event => {
    const link = event.target.closest('a[href]');
    if (!link) return;
    event.preventDefault();
    try {
      await followLink(link.getAttribute('href'),note,session,openNote,anchor=>scrollToHeading(container,anchor));
    } catch (error) { onError(error); }
  };
}

// Read and Live Preview share destination decoding and the authorized navigation routes.
export async function followLink(href,note,session,openNote,sameHeading) {
  if (/^https?:\/\//i.test(href)) return window.itacan.openWebLink(href);
  const url=localURL(href,note);
  if (!url) throw Error('Use a relative Markdown link inside this library.');
  const target=decodeURIComponent(url.pathname.slice(1)),anchor=decodeURIComponent(url.hash.slice(1));
  if (target!==note) return openNote(await window.itacan.documentLink(session,target),anchor ? false : undefined,anchor);
  if (anchor) return sameHeading(anchor);
}

export function linkToken(source, references) {
  const tokens=md.parseInline(source,{references})[0].children;
  if (tokens.length===1 && tokens[0].type==='image') return tokens[0];
  if (tokens[0]?.type==='link_open' && tokens.at(-1)?.type==='link_close') return tokens[0];
}

export function collectReference(source, env) { md.parse(source,env); }

export function liveDestination(href,note) {
  try {
    if(/^https?:\/\//i.test(href))return new URL(href).href;
    const url=localURL(href,note);
    if(url){
      decodeURIComponent(url.pathname+url.hash);
      return href;
    }
  } catch { /* Invalid URLs and escapes stay literal. */ }
}

export function tableHTML(source,references,note) {
  const env={references,headings:new Map()};
  const tokens=md.parse(source,env);
  // A partial parse must never cover adjacent source. Nested embeds stay editable.
  if (tokens[0]?.type!=='table_open' || tokens.at(-1)?.type!=='table_close' ||
      tokens.some(token=>token.children?.some(child=>child.type==='image' ||
        child.type==='link_open' && !liveDestination(child.attrGet('href'),note)))) return null;
  return md.renderer.render(tokens,md.options,env);
}

export function scrollToHeading(container, anchor) {
  container.querySelector('#' + CSS.escape('heading-' + anchor.toLowerCase().trim().replace(/\s+/g,'-')))?.scrollIntoView();
}
