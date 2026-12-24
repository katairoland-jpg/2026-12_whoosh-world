import raw from '../data/countries.json'
// Country shapes with shared borders. raw goes to the workers, which paint the coloured map from it.
export const shapes=raw
const arcs=raw.a.map(d=>{const o=new Array(d.length);let x=0,y=0;for(let i=0;i<d.length;i+=2){o[i]=(x+=d[i])*50/raw.u;o[i+1]=(y+=d[i+1])*50/raw.u}return o})
const ring=r=>{const o=[];for(const a of r){const p=arcs[a<0?~a:a],n=p.length;if(a<0)for(let i=n-2;i>=0;i-=2)o.push(p[i],p[i+1]);else for(let i=0;i<n;i++)o.push(p[i])}return o}
// [name, rings in 1/50 degree], the smallest country first, so San Marino wins over Italy
export const countries=raw.c.map(([n,,rs])=>[n,rs.map(ring)]).reverse()
