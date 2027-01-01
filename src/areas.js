// The areas you can earn: 3,500 counties, provinces and states. Built by tools/areas.mjs
import raw from '../data/areas.json'
import {HU,T} from './i18n.js'
const U=raw.u,arcs=raw.a.map(d=>{const o=new Float32Array(d.length);let x=0,y=0;for(let i=0;i<d.length;i+=2){o[i]=(x+=d[i])/U;o[i+1]=(y+=d[i+1])/U}return o})
const ring=r=>{const o=[];r.forEach((a,k)=>{const p=arcs[a<0?~a:a],n=p.length;if(a<0)for(let i=n-(k?4:2);i>=0;i-=2)o.push(p[i],p[i+1]);else for(let i=k?2:0;i<n;i++)o.push(p[i])});return o}
// a name is [English, Hungarian, extra]: 0 means the same in both, -1 that no Hungarian name is known, such a name is never used in Hungarian
export const nameOf=s=>{const e=raw.s[s];return HU&&e[1]>''&&e[1]||e[0]},enOf=s=>raw.s[s][0],extra=s=>raw.s[s][2],okName=s=>!HU||raw.s[s][1]!==-1
export const AREAS=raw.l.map(([id,en,hu,c,km,la,lo,rs,nb,city,river,lake,land,peak,rest,plate],i)=>{const rings=rs.map(ring);let a=1e9,b=1e9,p=-1e9,q=-1e9;for(const r of rings)for(let k=0;k<r.length;k+=2){a=Math.min(a,r[k]);p=Math.max(p,r[k]);b=Math.min(b,r[k+1]);q=Math.max(q,r[k+1])}
  const country=raw.c[c];return{i,id,en,country,name:country==='Hungary'&&en!=='Budapest'?(HU?en+' megye':en+' county'):en===country?T(en):HU&&hu||en,whole:en===country,km,la:la/U,lo:lo/U,rings,box:[a,b,p,q],nb,city,river,lake,land,peak,rest,plate}})
// Central is a name in twenty countries, and there is a Florida in Uruguay: these get the country with them
const PLAIN=/^((The )?(North|South|East|West|Upper|Lower|Middle|Cent)(ern|er|re|ral)?( ?-?(east|west|central))?(ern)?( (Region|Province|District|Coast|State|Division|Governorate))?|Coast|Littoral|Plateau|Delta|Capital|Metropolitan|Atlantic|Pacific|Maritime|(Észak|Dél|Kelet|Nyugat|Közép|Központ|Közép)(i|ső)?(-?(keleti?|nyugati?|középső))?( (régió|tartomány|körzet|kerület|megye|part|terület))?|Középső|Parti|Tengerparti|Fennsík)$/i
{const n={};for(const a of AREAS)(n[a.name]??=new Set()).add(a.country);for(const a of AREAS)if(!a.whole&&(PLAIN.test(a.name)||n[a.name]?.size>1))a.name+=` (${T(a.country)})`}
export const byId=new Map(AREAS.map(a=>[a.id,a]))
export const full=a=>a.whole||a.name.endsWith(`(${T(a.country)})`)?a.name:`${a.name}, ${T(a.country)}`
const inside=(a,x,y)=>{if(x<a.box[0]||x>a.box[2]||y<a.box[1]||y>a.box[3])return false;let c=false;for(const r of a.rings)for(let i=0,j=r.length-2;i<r.length;j=i,i+=2){const yi=r[i+1],yj=r[j+1];if(yi>y!==yj>y&&x<(r[j]-r[i])*(y-yi)/(yj-yi)+r[i])c=!c}return c}
let last=null
// areas that lie completely inside of another one, like Budapest in Pest. The outer one has a hole there
export const within=a=>a.nb.map(i=>AREAS[i]).filter(b=>b.nb.length===1&&b.nb[0]===a.i&&b.box[0]>=a.box[0]&&b.box[2]<=a.box[2]&&b.box[1]>=a.box[1]&&b.box[3]<=a.box[3])
// lat, lon in degrees; near: how many km from the shore still count
export function areaAt(la,lo,near=0){lo=((lo+540)%360)-180;if(last&&inside(last,lo,la))return last;for(const a of AREAS)if(inside(a,lo,la))return last=a;if(!near)return null
  const cl=Math.cos(la*Math.PI/180),d=near/111;let m=d*d,o=null;for(const a of AREAS){const b=a.box;if(lo<b[0]-d/cl||lo>b[2]+d/cl||la<b[1]-d||la>b[3]+d)continue;for(const r of a.rings)for(let i=2;i<r.length;i+=2){const ax=(r[i-2]-lo)*cl,ay=r[i-1]-la,ux=(r[i]-r[i-2])*cl,uy=r[i+1]-r[i-1],l=ux*ux+uy*uy,t=l?Math.max(0,Math.min(1,-(ax*ux+ay*uy)/l)):0,q=(ax+ux*t)**2+(ay+uy*t)**2;if(q<m){m=q;o=a}}}return o}
