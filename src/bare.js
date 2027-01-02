// The bare ground of a city, out of two satellite surveys that saw its roofs.
// A radar sees a tower as a hill: Dubai Marina had one of 23 m, the real ground is flat. Both surveys (A from 2000, B from 2011 to 2015) have such hills, but noise and building sites differ, so
// 1. the lower one of the two counts
// 2. what rises above everything within 90 m is a house, not land, and goes. Then the ground is smoothed
// 3. on a real hillside (steeper than 5 to 15 % after step 2) a narrow ridge would go as well. There the middle of both surveys counts
// 4. all this only where houses stand, and the more the higher they are. Parks, woods and mountains stay as they were measured
// Measured against laser scans of 22 cities: false slopes on flat streets from 7.8 % to 1.8 % of the land, height error from 5.8 to 4.7 m
const LOW=90,SOFT=40,HILL=60
// rows of points around a piece of land that must be known to work it out. m: metres between two points
export const reach=m=>2*Math.floor(LOW/m)+Math.ceil(2.5*SOFT/m)+Math.ceil(2.5*HILL/m)+1
const clamp=(v,a,b)=>v<a?a:v>b?b:v
function soft(h,N,s){const r=Math.ceil(2.5*s),k=[];let t=0;for(let i=-r;i<=r;i++){const v=Math.exp(-i*i/(2*s*s));k.push(v);t+=v}
  const a=new Float32Array(N*N),b=new Float32Array(N*N);for(let j=0;j<N;j++)for(let i=0;i<N;i++){let v=0;for(let q=-r;q<=r;q++)v+=k[q+r]*h[j*N+clamp(i+q,0,N-1)];a[j*N+i]=v/t}
  for(let j=0;j<N;j++)for(let q=-r;q<=r;q++){const w=k[q+r]/t,o=clamp(j+q,0,N-1)*N;for(let i=0;i<N;i++)b[j*N+i]+=w*a[o+i]}return b}
// lowest (or highest) value within a circle of r points
function pick(h,N,r,up){const o=new Float32Array(N*N).fill(up?-1e9:1e9),n=Math.floor(r);for(let y=-n;y<=n;y++)for(let x=-n;x<=n;x++){if(x*x+y*y>r*r+.01)continue
    for(let j=Math.max(0,-y);j<Math.min(N,N-y);j++)for(let i=Math.max(0,-x),e=Math.min(N,N-x),p=j*N,q=(j+y)*N+x;i<e;i++){const v=h[q+i];if(up?v>o[p+i]:v<o[p+i])o[p+i]=v}}return o}
// A, B: N x N heights. hs: W x W usual heights of houses, at(i): where point i lies between them
export function bare(A,B,N,m,hs,W,at){const L=A.map((v,i)=>Math.min(v,B[i])),r=LOW/m,O=soft(pick(pick(L,N,r),N,r,1),N,SOFT/m),T=soft(O,N,HILL/m),M=soft(A.map((v,i)=>(v+B[i])/2),N,20/m)
  // the highest of the 9 squares around: a tower throws its hill over the edge of its square
  const H=new Float32Array(W*W);for(let j=0;j<W;j++)for(let i=0;i<W;i++){let v=0;for(let b=Math.max(0,j-1);b<=Math.min(W-1,j+1);b++)for(let a=Math.max(0,i-1);a<=Math.min(W-1,i+1);a++)v=Math.max(v,hs[b*W+a]);H[j*W+i]=v}
  const out=new Float32Array(N*N);for(let j=0;j<N;j++)for(let i=0;i<N;i++){const o=j*N+i,u=clamp(at(i),0,W-1.001),v=clamp(at(j),0,W-1.001),p=u|0,q=v|0,a=u-p,b=v-q,k=q*W+p
    const w=clamp((((H[k]*(1-a)+H[k+1]*a)*(1-b)+(H[k+W]*(1-a)+H[k+W+1]*a)*b)-2)/3,0,1);if(!w){out[o]=A[o];continue}
    const i0=Math.max(0,i-1),i1=Math.min(N-1,i+1),j0=Math.max(0,j-1),j1=Math.min(N-1,j+1),t=clamp((Math.hypot(T[j*N+i1]-T[j*N+i0],T[j1*N+i]-T[j0*N+i])/(2*m)-.05)/.1,0,1)
    out[o]=A[o]+w*(O[o]*(1-t)+M[o]*t-A[o])}
  return out}
