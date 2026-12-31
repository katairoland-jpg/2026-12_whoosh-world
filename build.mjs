import {build} from 'esbuild';import fs from 'fs'
// a half-finished merge never gets built
for(const f of fs.readdirSync('src'))if(/^(<{7}|>{7}) /m.test(fs.readFileSync('src/'+f,'utf8')))throw Error('merge conflict left in src/'+f)
const opt={bundle:true,write:false,minify:true,format:'esm',target:'es2022',loader:{'.json':'json'},charset:'utf8',logLevel:'warning'}
const w=await build({...opt,entryPoints:['src/worker.js'],format:'iife'})
const m=await build({...opt,entryPoints:['src/main.js'],plugins:[{name:'w',setup(b){b.onResolve({filter:/^worker-src$/},()=>({path:'w',namespace:'w'}));b.onLoad({filter:/.*/,namespace:'w'},()=>({contents:w.outputFiles[0].text,loader:'text'}))}}]})
const html=fs.readFileSync('src/index.html','utf8').replace('/*GAME*/',()=>m.outputFiles[0].text.replace(/<\/script/g,'<\\/script'))
fs.mkdirSync('docs',{recursive:true});fs.writeFileSync('docs/index.html',html);console.log('docs/index.html',(html.length/1e6).toFixed(2)+' MB')
