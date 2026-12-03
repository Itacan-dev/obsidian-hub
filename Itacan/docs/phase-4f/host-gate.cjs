// The installed host must have loaded this synthetic vault and this rebuilt plugin.
const source=process.env.HUB_REFERENCE, pluginRel='.obsidian/plugins/hub-project-menu';
const root=await evaluate("app.vault.adapter.basePath"), expectedVault=path.join(scratch,'vault');
assert.equal(fs.realpathSync(root),fs.realpathSync(expectedVault));
const bytes=(dir,file)=>fs.readFileSync(path.join(dir,file));
const hash=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const original=bytes(source,pluginRel+'/main.js'), built=bytes(root,pluginRel+'/main.js');
assert.ok(built.subarray(0,original.length).equals(original),'Different Hub bundle');
const suffix=built.subarray(original.length).toString().trim();
assert.match(suffix,/^module.exports\.__/);
const hashes={bundleBeforeFixtureExports:hash(original),fixtureBundle:hash(built)};
for(const file of [pluginRel+'/manifest.json',pluginRel+'/styles.css','.obsidian/plugins/dataview/main.js',...['Home','Project'].flatMap(d=>['view.css','view.js'].map(f=>'System/Dashboards/'+d+'/'+f))]){
  assert.ok(bytes(root,file).equals(bytes(source,file)),file);hashes[file]=hash(bytes(root,file));
}
const gate={source,root,profile,hostExecutable:process.execPath,hostPid:process.pid,electron:process.versions.electron,archive,zoom:wc.getZoomFactor(),plugin:await evaluate("app.plugins.plugins['hub-project-menu'].manifest.version"),dataview:JSON.parse(bytes(root,'.obsidian/plugins/dataview/manifest.json')).version,fixtureExports:suffix,hashes};
fs.writeFileSync(path.join(process.env.SPACING_REPORT,'host-'+process.env.PROBE_MODE+'.json'),JSON.stringify(gate,null,2));
