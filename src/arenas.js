import * as THREE from 'three'
import {Kit} from './landmarks.js'
import list from '../data/hungary-rinks.json'
import {RINKS} from './features.js'
// Every rink in Hungary as an ice hall you can walk or fly into. Size and direction come from the real building on the map.
export const FLOOR=.45
const TH=[['#e84e33','#fff6e6','#ffc928'],['#1f8fe0','#f4f8ff','#ff8a2b'],['#12a37f','#fff9ea','#ffc928'],['#7a5bd6','#f7f3ff','#58d6ff'],['#e0457b','#fff4f0','#5cd0c0'],['#f08a24','#fffaf0','#2f6fd6']]
export const ARENAS=(RINKS?list:[]).filter(a=>a[5]>0).map(([n,lat,lon,f,br,L,W],i)=>({name:n,lat,lon,face:br,clear:0,L:0,arena:{L,W,H:W>34?11:W>24?8.6:6.6,iw:Math.min(30,Math.max(13,W-(W>38?15:W>30?9:5))),il:Math.min(61,Math.max(22,L-9)),t:TH[i%TH.length],i},make:build}))
export const EXTRA=list
function arc(k,W,L,y,rise,th,c,under){const n=12,g=new THREE.BufferGeometry(),P=[],hw=W/2+1.4,hl=L/2+1.6,at=i=>{const x=-hw+2*hw*i/n;return[x,y+rise*Math.cos(x/hw*Math.PI/2)]}
  for(let i=0;i<n;i++){const[a,b]=at(i),[d,e]=at(i+1);for(const[o,up]of[[th,1],[0,0]]){const q=[[a,b+o,-hl],[a,b+o,hl],[d,e+o,hl],[d,e+o,-hl]];const t=up?[0,1,2,0,2,3]:[0,2,1,0,3,2];for(const j of t)P.push(...q[j])}
    for(const z of[-hl,hl]){const q=[[a,b,z],[d,e,z],[d,e+th,z],[a,b+th,z]];for(const j of z>0?[0,1,2,0,2,3]:[0,2,1,0,3,2])P.push(...q[j])}}
  for(const s of[-1,1]){const x=s*hw,q=[[x,y,-hl],[x,y,hl],[x,y+th,hl],[x,y+th,-hl]];for(const j of s>0?[0,2,1,0,3,2]:[0,1,2,0,2,3])P.push(...q[j])}
  g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.computeVertexNormals();k.add(g,c)}
function build(k,_,m){const{L,W,H,iw,il,t,i}=m.arena,w2=W/2,l2=L/2,F=FLOOR,[main,wall,acc]=t,rise=W*.11,door=Math.min(7,W*.32),dh=4.6
  const b=(x,y,z,w,h,d,c,o)=>k.box(x,y,z,w,h,d,c,o),deep=(x,top,z,w,d,c)=>b(x,-9,z,w,9+top,d,c)
  deep(0,F,0,W+3,L+3,'#d9d3e6')
  // walls with doors at both ends
  for(const s of[-1,1]){k.box(s*(w2-.5),-9,0,1,9+3,L,main);k.box(s*(w2-.5),3,0,1,H-3,L,wall,{win:2,cw:5})
    const seg=(W-door)/2;for(const q of[-1,1]){k.box(q*(door/2+seg/2),-9,s*(l2-.5),seg,12,1,main);k.box(q*(door/2+seg/2),3,s*(l2-.5),seg,H-3,1,wall,{win:2,cw:5})}
    k.box(0,dh+F,s*(l2-.5),door,H-dh-F,1,main);k.solid[k.solid.length-1].roof=1
    // rounded gable above the wall
    for(let q=0;q<9;q++){const x=-w2+W*(q+.5)/9,h=rise*Math.cos(x/(w2+1.4)*Math.PI/2);b(x,H,s*(l2-.5),W/9+.02,h,.9,q%2?main:acc,{ghost:1})}
    // canopy, posts, steps down to whatever the ground is
    b(0,dh+F+.2,s*(l2+2),door+4,.5,5,acc,{ghost:1});for(const q of[-1,1])k.cyl(q*(door/2+1.4),F,s*(l2+4),.22,.22,dh,'white',8,{ghost:1})
    deep(0,F,s*(l2+2.6),door+5,5.4,'#e6e0f0');for(let q=1;q<=16;q++)deep(0,F-q*.34,s*(l2+5.3+(q-.5)*.75),door+5-q*.05,.75,q%2?'#cfc8de':'#ded8ea')
    b(0,F,s*(l2-.5),door,.06,1.4,acc,{ghost:1})}
  // roof
  arc(k,W,L,H,rise,.55,main);for(let q=0;q<5;q++){const x=-w2-1.4+(W+2.8)*(q+.5)/5,x2=Math.min(Math.abs(x)+(W+2.8)/10,w2+1.4),lo=H+rise*Math.cos(x2/(w2+1.4)*Math.PI/2);k.solid.push({b:lo-.1,t:H+rise*Math.cos(x/(w2+1.4)*Math.PI/2)+.55,r:[[x-(W+2.8)/10,-l2-1.6],[x+(W+2.8)/10,-l2-1.6],[x+(W+2.8)/10,l2+1.6],[x-(W+2.8)/10,l2+1.6]]})}
  // trusses, lamps, flags
  const nt=Math.max(3,Math.round(L/9));for(let q=0;q<nt;q++){const z=-l2+L*(q+.5)/nt;k.beam([-w2+.6,H-.25,z],[w2-.6,H-.25,z],.16,'steel',4);for(let e=1;e<6;e++){const x=-w2+W*e/6;k.beam([x,H-.25,z],[x,H+rise*Math.cos(x/(w2+1.4)*Math.PI/2)-.05,z],.08,'steel',3)}if(q%1===0)for(const x of[-W*.2,W*.2])b(x,H-.75,z,2.6,.22,.7,'#fffbd8',{ghost:1})}
  if(H>7)for(const z of[-il*.28,il*.28]){b(-1.4,H-2.9,z,1.4,2.3,.06,'#e2203c',{ghost:1});b(0,H-2.9,z,1.4,2.3,.06,'#ffffff',{ghost:1});b(1.4,H-2.9,z,1.4,2.3,.06,'#1f9d55',{ghost:1})}
  // stands on the long sides
  const side=(W-iw)/2,rows=Math.min(8,Math.floor((side-2.4)/.95));m.arena.rows=rows
  if(rows>0)for(const s of[-1,1])for(let r=0;r<rows;r++){const x=s*(iw/2+1.7+(r+.5)*.95),y=F+.42*(r+1),sl=Math.min(L-6,il*.94);k.box(x,-9,0,.96,9+y,sl,r%2?'#e9e4f4':'#dcd5ea')
      b(x+s*.18,y,0,.36,.42,sl-.4,r%2?main:acc,{ghost:1});}
  else for(const s of[-1,1])for(let z=-il*.4;z<il*.4;z+=5)b(s*(iw/2+1),F,z,.5,.45,3,'wood',{ghost:1})
  // team benches and penalty box
  for(const q of[-1,1]){b(iw/2+.75,F,q*7,.45,.5,8,'wood',{ghost:1})}
  if(H>6){const y=H-3.3;b(0,y,0,3.4,2.1,3.4,'#231d4d',{ghost:1});k.beam([-1.2,H-.2,0],[-1.2,y+2.1,0],.06,'steel',3).beam([1.2,H-.2,0],[1.2,y+2.1,0],.06,'steel',3)}
  // snack bar by the door
  b(-w2+2.6,F,l2-3.4,2.6,1.1,1.1,acc);b(-w2+2.6,F+2.3,l2-3.4,3,.25,1.6,main,{ghost:1});return k}
// words on the building: name over the doors, teams on the scoreboard
export function dress(m){const{L,W,H,t}=m.arena,o=[],tex=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const x=new THREE.CanvasTexture(c);x.colorSpace=THREE.NoColorSpace;return x}
  const plane=(x,w,h,px,py,pz,ry)=>{const q=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:x}));q.position.set(px,py,pz);q.rotation.y=ry;o.push(q)}
  const sw=Math.min(W*.8,20),sh=sw/8,s=tex(1024,128,(g,w,h)=>{g.fillStyle='#231d4d';g.fillRect(0,0,w,h);g.fillStyle='#ffc928';g.font='900 74px Nunito,system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';let n=m.name;const z=Math.min(1,(w-60)/g.measureText(n).width);g.setTransform(z,0,0,z,w/2,h/2);g.fillText(n,0,4)})
  const y=Math.min(H-sh/2-.2,4.6+FLOOR+1.1+sh/2);for(const q of[-1,1])plane(s,sw,sh,0,y,q*(L/2+.06),q>0?0:Math.PI)
  if(H>6){const a=4+m.arena.i%5,b=1+m.arena.i%4,sc=tex(512,300,(g,w,h)=>{g.fillStyle='#17123a';g.fillRect(0,0,w,h);g.textAlign='center';g.fillStyle='#ffffff';g.font='900 44px Nunito,system-ui';g.fillText('HAZAI',120,64);g.fillText('VENDÉG',384,64);g.fillStyle='#ff5d47';g.font='900 150px Nunito,system-ui';g.fillText(a,120,214);g.fillText(b,384,214);g.fillStyle='#ffc928';g.font='900 62px Nunito,system-ui';g.fillText('12:34',w/2,276)});for(let i=0;i<4;i++)plane(sc,3.2,1.9,1.74*Math.sin(i*Math.PI/2),H-3.3+1.05,1.74*Math.cos(i*Math.PI/2),i*Math.PI/2)}
  return o}
export const geo=k=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(k.p,3));g.setAttribute('normal',new THREE.BufferAttribute(Int8Array.from(k.n),4,true));g.setAttribute('col',new THREE.BufferAttribute(Uint8Array.from(k.c),4,true));g.setAttribute('aux',new THREE.Float32BufferAttribute(k.a,3));g.setIndex(k.i);g.computeBoundingSphere();return g}
