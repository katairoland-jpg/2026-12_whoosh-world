import {build} from 'esbuild';import fs from 'fs';import {gzipSync} from 'zlib'
// a half-finished merge never gets built
for(const f of fs.readdirSync('src'))if(/^(<{7}|>{7}) /m.test(fs.readFileSync('src/'+f,'utf8')))throw Error('merge conflict left in src/'+f)
// The lines of the world map are stored as steps from point to point: the same numbers, but the page is about a quarter of a megabyte smaller to load
const steps={name:'steps',setup(b){b.onLoad({filter:/[\\/]data[\\/]world\.json$/},({path})=>{const raw=JSON.parse(fs.readFileSync(path,'utf8')),d=structuredClone(raw)
  for(const[k,v]of Object.entries(d))if(k!=='cities')for(const a of v){if(!Array.isArray(a)||a.length%2||!a.every(Number.isInteger))throw Error('world.json: '+k+' is not a list of whole coordinates');for(let i=a.length-1;i>1;i--)a[i]-=a[i-2]}
  const back="for(const k in d)if(k!=='cities')for(const a of d[k])for(let i=2;i<a.length;i++)a[i]+=a[i-2];",code=`const d=${JSON.stringify(d)};${back}`
  if(JSON.stringify(Function(code+'return d')())!==JSON.stringify(raw))throw Error('world.json does not come back the same')
  return{contents:code+'export default d',loader:'js'}})}}
const opt={bundle:true,write:false,minify:true,format:'esm',target:'es2022',loader:{'.json':'json'},charset:'utf8',logLevel:'warning'}
const w=await build({...opt,entryPoints:['src/worker.js'],format:'iife'})
const m=await build({...opt,entryPoints:['src/main.js'],plugins:[steps,{name:'w',setup(b){b.onResolve({filter:/^worker-src$/},()=>({path:'w',namespace:'w'}));b.onLoad({filter:/.*/,namespace:'w'},()=>({contents:w.outputFiles[0].text,loader:'text'}))}}]})
const html=fs.readFileSync('src/index.html','utf8').replace('/*GAME*/',()=>m.outputFiles[0].text.replace(/<\/script/g,'<\\/script'))
fs.mkdirSync('docs',{recursive:true});fs.writeFileSync('docs/index.html',html);console.log('docs/index.html',(html.length/1e6).toFixed(2)+' MB, packed',(gzipSync(html).length/1e6).toFixed(2)+' MB')
