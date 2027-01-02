// Do houses that Overture lost come back from the live map, and only those? Made-up houses, no network: node tools/missed-check.mjs
import {build} from 'esbuild'
await build({entryPoints:['src/over.js'],bundle:true,format:'esm',platform:'node',outfile:'node_modules/.cache/over.mjs',logLevel:'error'})
const{missed,withBox}=await import('../node_modules/.cache/over.mjs')
const box=(x,y,w,h,back)=>{const r=[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h},{x,y}];return back?r.reverse():r},map=(p,...g)=>withBox(p,3,g),have=[withBox({ov:1},3,[box(1000,1000,80,80)]),withBox({ov:1},3,[box(300,300,400,40)])]
const t=(name,f,n)=>{const r=missed(have,f,.4);if(r.length!==n){console.error('wrong:',name,'gives',r.length,'houses, not',n);process.exitCode=1}return r}
t('a house Overture has',[map({render_height:20},box(1002,1001,80,80))],0)
t('a lost house',[map({render_height:44,render_min_height:0},box(2000,2000,40,90))],1)
t('a lost house drawn the other way round',[map({render_height:44},box(2000,2000,40,90,1))],1)
const two=t('two houses in one shape, one of them lost, with a yard',[map({render_height:20},box(1000,1000,80,80),box(2000,2000,200,200),box(2050,2050,90,90,1))],1)
if(two[0]?.g.length!==2){console.error('wrong: the yard is gone');process.exitCode=1}
t('a garage under the ground (no height)',[map({render_height:5},box(2000,2000,90,90))],0)
t('a garage with one floor',[map({render_height:4},box(2000,2000,90,90))],0)
t('a part high above the ground',[map({render_height:32,render_min_height:31},box(2000,2000,90,90))],0)
t('an outline that has parts',[map({render_height:32,hide_3d:true},box(2000,2000,90,90))],0)
t('a shed',[map({render_height:8},box(2000,2000,10,10))],0)
t('a house of the next square',[map({render_height:8},box(4100,2000,60,60))],0)
if(!process.exitCode)console.log('lost houses come back: fine')
