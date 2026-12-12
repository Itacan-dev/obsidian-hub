const fs=require("fs"),path=require("path");
const p=path.resolve(".obsidian/plugins/hub-project-menu");
const loaded=f=>fs.readFileSync(path.join(p,"lib/tests",f+".cjs"),"utf8").replace(/\r\n/g,"\n");
const dir=__dirname;
let s=loaded("run-workspace-explorer-obsidian-test")
.replace('path.resolve(__dirname, "../..")',JSON.stringify(p))
.replace('path.join(os.tmpdir(),','path.join(__dirname,')
.replace('os.tmpdir()','__dirname')
.replaceAll('plugin, "lib/atlas/tests/native/node_modules','__dirname, "runner/node_modules')
.replace('baseFontSize: 17','baseFontSize: 16')
.replace('theme: "obsidian"', 'theme: process.argv.includes("--light")?"moonstone":"obsidian"')
.replace('const child = spawn','fs.writeFileSync(path.join(__dirname,"latest.txt"),scratch); const child = spawn')
.replace('PASS actual isolated Obsidian " + (planner ? "Planner" : "explorer") + " runtime"','PASS prototype"');
fs.writeFileSync(path.join(dir,"run.cjs"),s);
let h=loaded("workspace-explorer-obsidian-host");
h=(h.slice(0,h.indexOf('        await evaluate(`require('))+
'        await require("./desk.cjs")({evaluate,click,key,call,delay,wc,scratch,window});\n'+
'        console.log("PASS prototype");\n'+
h.slice(h.lastIndexOf('    } catch (error) {\n        failed = true;')))
.replaceAll('../atlas/tests/native/node_modules','./runner/node_modules')
.replace('window.setSize(1200, 900);','window.setContentSize(1440,930);');
fs.writeFileSync(path.join(dir,"workspace-explorer-obsidian-host.cjs"),h);
fs.writeFileSync(path.join(dir,"music-obsidian-preload.cjs"),loaded("music-obsidian-preload").replaceAll('../atlas/tests/native/node_modules','./runner/node_modules'));
