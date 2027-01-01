// Cards cut to the shape of their picture: fewer empty pixels to draw, with the same four corners.
// solid(x, y): is there something at this pixel, y counted from the foot. The card keeps a flat foot and top, the two sides may lean.
// Gives [left at the foot, right at the foot, left at the top, right at the top, height], all 0 to 1
export function fitCard(w,h,solid,pad=.02){const L=[],R=[];let top=0;for(let y=0;y<h;y++){let a=-1,b=-1;for(let x=0;x<w;x++)if(solid(x,y)){if(a<0)a=x;b=x+1}if(a>=0){L.push([(y+.5)/h,a/w]);R.push([(y+.5)/h,b/w]);top=(y+1)/h}}
  if(!L.length)return[0,1,0,1,1];top=Math.min(1,top+pad);
  // the leaning line that leaves out the most and still has every point on its inner side. s 1: left side, -1: right side
  const side=(P,s)=>{let best=null;for(let i=-60;i<=60;i++){const k=i/40;let c=1e9;for(const[y,x]of P)c=Math.min(c,s*(x-k*y));c-=pad;const at=y=>{const v=s*c+k*y;return Math.max(0,Math.min(1,v))},a=at(0),b=at(top),cut=s>0?a+b:2-a-b;
      // a line that runs out of the picture would be bent by the limit and cut something off: leave it out
      if(Math.abs(a-s*c)>1e-6&&Math.abs(k)>1e-9&&(s>0?a<s*c:a>s*c))continue;if(P.some(([y,x])=>s*(x-(a+(b-a)*y/top))<pad*.3-1e-6))continue;if(!best||cut>best[2])best=[a,b,cut]}return best||(s>0?[0,0]:[1,1])}
  const l=side(L,1),r=side(R,-1);return[l[0],r[0],l[1],r[1],top]}
// a mask for it: what is there close up, and what the small copies of the picture still show from far away
export function mask(w,h,alpha,near=.33,far=.15,n=8){const B=Math.ceil(w/n),H=Math.ceil(h/n),q=new Float32Array(B*H);for(let y=0;y<h;y++)for(let x=0;x<w;x++)q[(y/n|0)*B+(x/n|0)]+=alpha(x,y)/(n*n);return(x,y)=>alpha(x,y)>near||q[(y/n|0)*B+(x/n|0)]>far}
// The same with eight corners, for round pictures: straight sides and cut-off corners. Gives the corners in turn, 0 to 1
export function fitRound(w,h,solid,pad=.012){const S=[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]],m=S.map(()=>-9);for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(solid(x,y))for(let i=0;i<8;i++){const[a,b]=S[i];m[i]=Math.max(m[i],a*(x+(a>0?1:0))/w+b*(y+(b>0?1:0))/h)}
  for(let i=0;i<8;i++){const[a,b]=S[i];m[i]=Math.min(m[i]+pad*(a&&b?1.41:1),Math.max(0,a)+Math.max(0,b))}
  return S.map((s,i)=>{const t=S[(i+1)%8],d=s[0]*t[1]-s[1]*t[0];return[(m[i]*t[1]-m[(i+1)%8]*s[1])/d,(s[0]*m[(i+1)%8]-t[0]*m[i])/d]})}
