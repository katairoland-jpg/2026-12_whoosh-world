// Shared maths. The globe is a sphere; heights are stretched a little so hills read as hills.
export const R=6371000, C=2*Math.PI*R, EX=1.35, DEG=Math.PI/180
export const latOf=my=>Math.atan(Math.sinh(Math.PI*(1-2*my)))
export const lonOf=mx=>mx*2*Math.PI-Math.PI
export const mxOf=lon=>(lon+Math.PI)/(2*Math.PI)
export const myOf=lat=>{const l=Math.max(-1.4844,Math.min(1.4844,lat));return(1-Math.log(Math.tan(Math.PI/4+l/2))/Math.PI)/2}
export const dirOf=(lat,lon)=>{const c=Math.cos(lat);return[c*Math.cos(lon),Math.sin(lat),-c*Math.sin(lon)]}
export const basisOf=(lat,lon)=>{const sl=Math.sin(lat),cl=Math.cos(lat),so=Math.sin(lon),co=Math.cos(lon)
  return{e:[-so,0,-co],n:[-sl*co,cl,sl*so],u:[cl*co,sl,-cl*so]}}
export const hash=(a,b=0)=>{let h=Math.imul(a|0,374761393)+Math.imul(b|0,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296}
