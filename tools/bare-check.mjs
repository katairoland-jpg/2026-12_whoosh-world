// Do houses stay out of the ground, and do real hills stay in it? node tools/bare-check.mjs
import {bare,reach} from '../src/bare.js'
const bad=[],ok=(c,t)=>{console.log(c?'ok  ':'BAD ',t);if(!c)bad.push(t)},N=128,m=35,W=12,at=i=>i/16,c=64
const map=f=>Float32Array.from({length:N*N},(_,o)=>f((o%N-c)*m,((o/N|0)-c)*m)),town=h=>new Float32Array(W*W).fill(h),hump=(x,y,h,r)=>h*Math.exp(-(x*x+y*y)/(2*r*r))
const top=(h,r=8)=>{let v=-1e9;for(let j=c-r;j<=c+r;j++)for(let i=c-r;i<=c+r;i++)v=Math.max(v,h[j*N+i]);return v}
// Dubai Marina as both surveys saw it: 23 m and 18 m, not quite in the same place. The land is 3 m high
const A=map((x,y)=>3+hump(x,y,20,70)),B=map((x,y)=>3+hump(x-40,y,15,60)),flat=bare(A,B,N,m,town(25),W,at)
ok(top(flat)<9,'a hill of towers goes: 23 m to '+top(flat).toFixed(1)+' m')
const park=bare(A,B,N,m,town(0),W,at);ok(park.every((v,i)=>v===A[i]),'without houses nothing changes')
const S=map((x,y)=>100+x*.2),s=bare(S,S,N,m,town(12),W,at);ok(Math.abs(s[c*N+c]-S[c*N+c])<.5,'a town on a slope of 20 % keeps its height')
const G=map((x,y)=>100+x*.03),g=bare(G,G,N,m,town(12),W,at);ok(Math.abs(g[c*N+c]-G[c*N+c])<2.5&&Math.abs(g[c*N+c+8]-g[c*N+c-8]-16*m*.03)<.5,'a gentle slope of 3 % stays as steep as it is')
const H=map((x,y)=>100+hump(x,y,120,350)),h=bare(H,H,N,m,town(12),W,at);ok(top(h)>207,'a real hill of 120 m with houses stays: '+(top(h)-100).toFixed(0)+' m')
// two pieces of land worked out apart, next to each other
const n=160,big=(x,y)=>5+12*Math.sin(x/130)*Math.cos(y/90)+x*.01,cut=(x0,f)=>Float32Array.from({length:n*n},(_,o)=>f((o%n+x0)*m,(o/n|0)*m)),w=town(14),p=reach(m),l=bare(cut(0,big),cut(0,big),n,m,w,W,i=>4),r=bare(cut(70,big),cut(70,big),n,m,w,W,i=>4);let gap=0;for(let i=70+p;i<n-p;i++)gap=Math.max(gap,Math.abs(l[80*n+i]-r[80*n+i-70]));ok(gap<.001,'pieces side by side agree, gap '+gap.toFixed(4)+' m')
console.log(bad.length?bad.length+' BAD':'all ok');process.exit(bad.length?1:0)
