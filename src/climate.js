import {hash} from './geo.js'
/* ---------- climate colours: what the ground looks like before the map is drawn on it ---------- */
const DRY=[[23,5,11,24],[22,46,11,13],[31,60,7,13],[41,62,6,11],[42,100,6,16],[27,71,5,5],[-25,134,9,16],[-23,15,8,5],[-24,-69,9,3],[34,-114,7,8],[28,-105,6,5],[-42,-69,8,4],[-23,22,5,6],[39,-113,4,5],[9,46,5,4]]
// grassland with single trees: East Africa, southern Africa, Sahel, Cerrado, north Australia, Deccan, Llanos
const SAVN=[[-3,36.5,9,6],[-17,26,9,14],[11.5,8,4.5,26],[-13,-48,8,8],[-17.5,134,5,13],[18,77,8,5],[7.5,-69,3,5]]
const COL={lush:[141,190,88],jungle:[62,142,70],sav:[199,184,100],desert:[230,196,136],taiga:[88,146,94],tundra:[164,180,138],ice:[242,248,252]}
export const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]
export const ss=(a,b,x)=>{x=(x-a)/(b-a);x=x<0?0:x>1?1:x;return x*x*(3-2*x)}
export const vn=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),a=ss(0,1,x-i),b=ss(0,1,y-j)
  return(hash(i,j)*(1-a)+hash(i+1,j)*a)*(1-b)+(hash(i,j+1)*(1-a)+hash(i+1,j+1)*a)*b}
export function climate(la,lo){
  const n=vn(lo*.35+99,la*.35+99)+.5*vn(lo*1.3,la*1.3)-.75,A=Math.abs(la+n*3)
  let c=mix(COL.jungle,COL.lush,ss(12,30,A))
  c=mix(c,COL.sav,.75*ss(7,12,A)*(1-ss(17,24,A)))
  let v=0;for(const e of SAVN)v=Math.max(v,1-ss(.6,1.25,((la-e[0])/e[2])**2+((lo-e[1])/e[3])**2+n*.4));c=mix(c,COL.sav,.92*v)
  c=mix(c,COL.taiga,ss(52,58,A));c=mix(c,COL.tundra,ss(64,69,A))
  let d=0;for(const e of DRY){const r=((la-e[0])/e[2])**2+((lo-e[1])/e[3])**2;if(r<2.2)d=Math.max(d,1-ss(.55,1.35,r+n*.7))}
  c=mix(c,COL.sav,Math.min(1,d*2)*.8);c=mix(c,COL.desert,ss(.35,.85,d))
  let ice=ss(74,80,A);if(la<-60)ice=1
  if(la>59&&lo>-60&&lo<-18)ice=Math.max(ice,1-ss(.7,1.1,((la-73)/10)**2+((lo+41)/15)**2))
  return mix(c,COL.ice,ice)}
