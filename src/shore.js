// The banks of rivers, streams, canals and lakes, worked out from the lines and outlines of the map, so every water in the world has them.
// dip: how many metres the ground goes down here towards the water. segs: the edge of the water in pieces, for the painter.
// The sea is left out, it has its tide. Next to a road the ground stays level, so a culvert or a small bridge never sinks.
const ss=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
// the colours of a bank on the painted map, from the field to the water. bankT reads them again in a shader: x how near to the water, y how surely it is a bank
export const BANK=[[148,133,74],[94,74,51]]
export const BANKT=(()=>{const v=a=>`vec3(${a.map(x=>x.toFixed(4))})`,A=BANK[0].map(x=>x/255),D=BANK[1].map((x,i)=>x/255-A[i]);return`vec2 bankT(vec3 c){vec3 A=${v(A)},D=${v(D)};float t=clamp(dot(c-A,D)/dot(D,D),0.,1.);return vec2(t,1.-smoothstep(.04,.08,distance(c,A+D*t)));}`})()
// half width of the painted line, width of the bank, depth of the water below the field, all in metres
const LINE={river:[6,3,1.2],canal:[4,2.2,.9],stream:[1.5,1.7,.6]},AREA={river:[0,3.4,1.3],dock:[0,2.8,1]},LAKE=[0,3,.8]
export const waterLine=c=>LINE[c]||LINE.stream
const N=64,K=N/4096,cell=v=>Math.max(0,Math.min(N-1,Math.floor(v*K)))
// T: one square of the map, mk: metres for one of its 4096 units, rwd: width of a road
export function shoreOf(T,mk,rwd){if(T.shore)return T.shore
  const W=new Map(),Rd=new Map(),segs=[],polys=(T.water||[]).filter(f=>f.t===3&&f.p.class!=='ocean'&&f.p.class!=='swimming_pool'&&f.p.brunnel!=='tunnel'),lines=(T.waterway||[]).filter(f=>f.t===2&&f.p.brunnel!=='tunnel')
  const put=(M,s,r)=>{const x0=Math.min(s[0],s[2])-r,x1=Math.max(s[0],s[2])+r,y0=Math.min(s[1],s[3])-r,y1=Math.max(s[1],s[3])+r;if(x1<0||y1<0||x0>4096||y0>4096)return false;for(let v=cell(y0);v<=cell(y1);v++)for(let u=cell(x0);u<=cell(x1);u++){const k=v*N+u,l=M.get(k);l?l.push(s):M.set(k,[s])}return true}
  // in the middle of a town the water has a wall, not a bank
  const town=new Set();if(T.dense)for(const f of T.dense){const e=22/mk;for(let v=cell(f.y0-e);v<=cell(f.y1+e);v++)for(let u=cell(f.x0-e);u<=cell(f.x1+e);u++)town.add(v*N+u)}
  const edge=(a,b,[h,w,d],area,c)=>{const quay=c==='dock'||town.has(cell((a.y+b.y)/2)*N+cell((a.x+b.x)/2)),s=[a.x,a.y,b.x,b.y,h/mk,(quay?2.8:w)/mk,d,quay,area];if(put(W,s,s[4]+s[5]+1/mk))segs.push(s)}
  for(const f of polys){const q=AREA[f.p.class]||LAKE;for(const r of f.g)for(let i=1;i<r.length;i++)edge(r[i-1],r[i],q,1,f.p.class)}
  for(const f of lines)for(const r of f.g)for(let i=1;i<r.length;i++)edge(r[i-1],r[i],waterLine(f.p.class),0,f.p.class)
  if(segs.length)for(const f of T.transportation||[]){if(f.t!==2||f.p.brunnel==='tunnel'||f.p.class==='pier'||f.L*mk>=14)continue;const h=(rwd(f)*.55+.7)/mk;for(const r of f.g)for(let i=1;i<r.length;i++)put(Rd,[r[i-1].x,r[i-1].y,r[i].x,r[i].y,h],h+2.6/mk)}
  const far=(s,x,y)=>{const dx=s[2]-s[0],dy=s[3]-s[1],t=Math.max(0,Math.min(1,((x-s[0])*dx+(y-s[1])*dy)/(dx*dx+dy*dy||1)));return Math.hypot(s[0]+dx*t-x,s[1]+dy*t-y)-s[4]}
  const lap=.6/mk // the ground is down a little before the water begins, so its edge stays level
  const inside=(x,y)=>{let d=0;for(const f of polys){if(x<f.x0||x>f.x1||y<f.y0||y>f.y1)continue;let c=false;for(const r of f.g)for(let i=0,j=r.length-1;i<r.length;j=i++)if(r[i].y>y!==r[j].y>y&&x<(r[j].x-r[i].x)*(y-r[i].y)/(r[j].y-r[i].y)+r[i].x)c=!c;if(c)d=Math.max(d,(AREA[f.p.class]||LAKE)[2])}return d}
  const mid=new Map() // squares without an edge lie wholly in the water or wholly on land
  const dip=(x,y)=>{if(!segs.length&&!polys.length)return 0;const u=cell(x),v=cell(y),k=v*N+u,l=W.get(k);let d;if(!l?.some(s=>s[8])&&x>=0&&y>=0&&x<4096&&y<4096){d=mid.get(k);if(d===undefined)mid.set(k,d=inside((u+.5)/K,(v+.5)/K))}else d=inside(x,y)
    if(l)for(const s of l){if(s[6]<=d)continue;d=Math.max(d,s[6]*ss(1-(far(s,x,y)-lap)/s[5]))}
    if(d>0)for(const s of Rd.get(k)||[]){const q=far(s,x,y)*mk/2.5;if(q<1)d*=ss(q)}
    return d}
  return T.shore={segs,dip,any:(x0,y0,x1,y1)=>{for(let v=cell(y0);v<=cell(y1);v++)for(let u=cell(x0);u<=cell(x1);u++)if(W.has(v*N+u))return true;return dip((x0+x1)/2,(y0+y1)/2)>0}}}
