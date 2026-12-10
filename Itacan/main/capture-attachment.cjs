const fs=require('node:fs/promises');
const path=require('node:path');
const {validName,imageTypes}=require('./library.cjs');
const {oathAllows}=require('../contracts/oath-scope.cjs');
const {readMeasuredFile,imageLimit,textLimit}=require('./file-preview.cjs');

// Capture URLs carry a session, collection and record ID. The stored record
// supplies the filename. A workspace destination is assigned only on filing.
async function captureResponse(request,url,library,currentWork,csp) {
  const [,prefix,collection,key,...rest]=url.pathname.split('/');
  if(prefix!=='capture' || !['inbox','staged'].includes(collection) || !key || rest.length ||
     !library || url.searchParams.get('library')!==library.session) return new Response(null,{status:404});
  const id=decodeURIComponent(key),staged=collection==='staged';
  function record(){
    const work=currentWork();
    if(work?.library!==library)return;
    return (staged?work.latest?.quickFiles:work.latest?.inbox)?.find(item=>item.id===id && item.name);
  }
  const item=record();
  if(!item)return new Response(null,{status:404});
  const filename=validName(item.id)+'-'+validName(item.name);
  const relative='Inbox attachments/'+filename;
  const permitted=()=>record()?.name===item.name && oathAllows(currentWork().latest,relative);
  if(!permitted())return new Response(null,{status:403});
  const ext=path.extname(item.name).toLowerCase();
  const type=imageTypes[ext] || ({'.pdf':'application/pdf','.md':'text/markdown','.txt':'text/plain','.bmp':'image/bmp'})[ext];
  if(request.method!=='HEAD' && (!type || request.method!=='GET'))return new Response(null,{status:415});
  const folder=path.join(library.root,'Inbox attachments'),file=path.join(folder,filename);
  if(await fs.realpath(library.root)!==library.root || !(await fs.lstat(folder)).isDirectory())return new Response(null,{status:404});
  const stat=await fs.lstat(file);
  if(!stat.isFile())return new Response(null,{status:404});
  const headers={'Content-Type':type || 'application/octet-stream','Content-Length':String(stat.size),
    'Cache-Control':'no-store','ETag':'"'+stat.size+'-'+stat.mtimeMs+'"','X-Content-Type-Options':'nosniff','Content-Security-Policy':csp};
  const limit=type?.startsWith('text/')?textLimit:url.searchParams.has('thumbnail')?imageLimit:Infinity;
  if(stat.size>limit)headers['X-Itacan-Preview']='oversized';
  if(request.method==='HEAD')return permitted()?new Response(null,{headers}):new Response(null,{status:403});
  const result=await readMeasuredFile(file,stat,limit);
  if(!permitted())return new Response(null,{status:403});
  if(result.status!=='ready')return new Response(null,{status:result.status==='oversized'?413:409});
  return new Response(result.bytes,{headers:{...headers,'Content-Length':String(result.bytes.length)}});
}
module.exports={captureResponse};
