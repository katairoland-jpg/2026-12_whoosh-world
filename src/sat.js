import * as THREE from 'three'
import {EOX,PHOTO,LOCAL,fill,photoOf} from './photo-sources.js'
// The real ground: satellite pictures of the whole Earth, and air photos where a country gives them away.
// They only show in the realistic look. A ground tile uses the best picture that has arrived, its own or a piece of a coarser one.
export const SATGL=`uniform sampler2D uSat;uniform vec4 uSt;uniform vec2 uSr;`
const none=new THREE.DataTexture(new Uint8Array([128,128,128,255]),1,1);none.needsUpdate=true
export const satUniforms=()=>({uSat:{value:none},uSt:{value:new THREE.Vector4(0,0,1,0)},uSr:{value:new THREE.Vector2(10,1)}})
export function makeSat({LOW,lv=0,countryAt,aniso,test,off}){
  if(test){EOX.u=test;for(const k in PHOTO)PHOTO[k].u=test;for(const o of LOCAL)o.u=test}
  const T=new Map(),MAX=LOW?[48,30,20][lv]:180,X={T,by:'',loaded:0,failed:0};let busy=0,tick=0,queue=[],bias=0,biasAt=0 // bias: too many pictures in use on a phone, so coarser ones do
  const px=document.createElement('canvas');px.width=px.height=6;const pg=px.getContext('2d',{willReadFrequently:true})
  const lonAt=(x,z)=>x/2**z*360-180,latAt=(y,z)=>Math.atan(Math.sinh(Math.PI*(1-2*y/2**z)))*57.29578
  // an air photo is only used where the whole tile lies in its country: over the border the pictures are white
  const source=n=>n.sat??=(()=>{if(n.z<13)return EOX;let c=null;for(const[a,b]of[[.5,.5],[.02,.02],[.98,.02],[.02,.98],[.98,.98]]){const k=countryAt(latAt(n.y+b,n.z),lonAt(n.x+a,n.z));if(!k||c&&k!==c)return EOX;c=k}return photoOf(c,n.z,n.x,n.y)||EOX})()
  const get=async(s,z,x,y)=>{const r=await fetch(fill(s,z,x,y));if(!r.ok)throw Error(r.status);return createImageBitmap(await r.blob())}
  async function load(t){const{s,z,x,y}=t;busy++;try{const four=z<s.max&&(!LOW||z>10&&lv<2),W=four?512:256,c=document.createElement('canvas');c.width=c.height=W;const g=c.getContext('2d',{alpha:false})
      const P=four?[0,1,2,3].map(k=>get(s,z+1,x*2+(k&1),y*2+(k>>1)).then(b=>{g.drawImage(b,(k&1)*256,(k>>1)*256,256,256);b.close()})):[get(s,z,x,y).then(b=>{g.drawImage(b,0,0,256,256);b.close()})];await Promise.all(P)
      // an empty picture (all white or all black) counts as missing
      if(s!==EOX){pg.drawImage(c,0,0,6,6);const d=pg.getImageData(0,0,6,6).data;let e=0;for(let i=0;i<144;i+=4){const v=d[i]+d[i+1]+d[i+2];if(v>756||v<6)e++}if(e>5)throw Error('empty')}
      const q=t.tex=new THREE.Texture(c);q.flipY=false;q.colorSpace=THREE.NoColorSpace;q.generateMipmaps=true;q.minFilter=THREE.LinearMipmapLinearFilter;q.anisotropy=aniso;q.needsUpdate=true;if(LOW)q.onUpdate=()=>{c.width=0;q.onUpdate=null};t.res=40075016/2**z/W;t.st=2;X.loaded++}
    catch(e){t.st=3;t.bad=(t.bad||0)+1;t.next=performance.now()+(e.message==='empty'||e.message==='404'?1e9:4000*3**t.bad);X.failed++}busy--}
  const key=(s,z,x,y)=>s.id+z+'/'+x+'/'+y
  function find(s,n){for(let z=Math.min(n.z,s.max-(s.max>14?0:1));z>=0;z--){const d=n.z-z,t=T.get(key(s,z,n.x>>d,n.y>>d));if(t){t.used=tick;if(t.st===2)return t}}return null}
  function ask(s,n,pr){const z=Math.min(Math.max(2,n.z-bias),s.max-(s===EOX?1:0)),d=n.z-z,k=key(s,z,n.x>>d,n.y>>d);let t=T.get(k);if(!t)T.set(k,t={s,z,x:n.x>>d,y:n.y>>d,st:0});t.used=tick;if(t.st===0||t.st===3&&t.next<performance.now()){t.pr=pr;queue.push(t)}return t}
  X.step=(shown,pieces,on)=>{if(off||!on)return;tick++;queue=[];const ph=new Set(),L=new Set(shown);for(const o of pieces)L.add(o.n);let i=0
    for(const n of L){i++;let s=source(n);if(s!==EOX&&ask(s,n,n.z<16?i:i*.5).bad)s=EOX;if(s===EOX)ask(EOX,n,i);const t=find(s,n)||(s!==EOX?find(EOX,n):null),u=n.mesh.material.uniforms;if(!t){u.uSt.value.w=0;continue}
      if(t.s!==EOX)ph.add(t.s);const k=2**(n.z-t.z);u.uSat.value=t.tex;u.uSt.value.set(n.x/k-t.x,n.y/k-t.y,1/k,n.sw=Math.min(1,(n.sw||0)+.2));u.uSr.value.set(t.s===EOX?Math.max(t.res,9):Math.max(t.res,1.6),t.s.gain)}
    queue.sort((a,b)=>a.pr-b.pr);for(const t of queue){if(busy>=(LOW?5:8))break;t.st=1;load(t)}
    if(LOW&&performance.now()-biasAt>1500){let u=0;for(const t of T.values())if(t.used===tick)u++;const b=u>MAX?Math.min(2,bias+1):u<MAX*.22?Math.max(0,bias-1):bias;if(b!==bias){bias=b;biasAt=performance.now()}X.bias=bias}
    if(T.size>MAX){const a=[...T.values()].filter(t=>t.st!==1&&t.used<tick&&t.z>2).sort((a,b)=>a.used-b.used);for(const t of a.slice(0,T.size-MAX)){t.tex?.dispose();T.delete(key(t.s,t.z,t.x,t.y))}}
    const by=[...ph].map(s=>`<a href="${s.link}" target="_blank" rel="noopener">${s.by}</a>`).join(', ');if(by!==X.by){X.by=by;const e=document.getElementById('satBy');if(e)e.innerHTML=by?', '+by:''}
    X.want=queue.length+busy}
  return X}
