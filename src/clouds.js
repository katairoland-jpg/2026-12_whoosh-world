import * as THREE from 'three'
// Real looking clouds: volumes that were computed once (tools: 3D density, light from five sides), shown as pictures that react to the sun.
const ss=(a,b,x)=>{x=(x-a)/(b-a);x=x<0?0:x>1?1:x;return x*x*(3-2*x)}
// a seamless noise picture for high clouds, cloud shadows and reflections
export function noiseTex(){const n=256,d=new Uint8Array(n*n*4),h=(x,y,s)=>{const q=Math.sin(x*127.1+y*311.7+s*74.7)*43758.5453;return q-Math.floor(q)},v=(x,y,p,s)=>{const i=Math.floor(x),j=Math.floor(y);let f=x-i,g=y-j;f=f*f*(3-2*f);g=g*g*(3-2*g);const a=h(i%p,j%p,s),b=h((i+1)%p,j%p,s),c=h(i%p,(j+1)%p,s),e=h((i+1)%p,(j+1)%p,s);return a+(b-a)*f+(c-a)*g+(a-b-c+e)*f*g}
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const o=(y*n+x)*4;for(let c=0;c<3;c++){let s=0,a=.5,p=c===2?8:4;for(let k=0;k<6;k++){s+=a*v(x/n*p,y/n*p,p,c*9+k);a*=.52;p*=2}d[o+c]=Math.min(255,s*262)}d[o+3]=255}
  const t=new THREE.DataTexture(d,n,n);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t}
export function makeClouds({U,FOG,max,half}){
  const L=new THREE.TextureLoader(),tx=u=>{const t=L.load(u,half?(t=>{const i=t.image,c=document.createElement('canvas');c.width=i.width/2;c.height=i.height/2;c.getContext('2d').drawImage(i,0,0,c.width,c.height);t.image=c;t.onUpdate=()=>{c.width=0;t.onUpdate=null};t.needsUpdate=true}):undefined);t.colorSpace=THREE.NoColorSpace;t.anisotropy=4;return t},CU={ta:{value:tx('clouds-a.jpg')},tb:{value:tx('clouds-b.jpg')},uCt:{value:new THREE.Vector3(1,1,1)}}
  const g=new THREE.InstancedBufferGeometry(),I=new Float32Array(max*4),K=new Float32Array(max*4);g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);g.setAttribute('ip',new THREE.InstancedBufferAttribute(I,4).setUsage(THREE.DynamicDrawUsage));g.setAttribute('ia',new THREE.InstancedBufferAttribute(K,4).setUsage(THREE.DynamicDrawUsage));g.instanceCount=0
  // ia: which picture 0 to 7, alpha, mirrored 1 or -1, height factor
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{...U,...CU},vertexShader:`attribute vec4 ip,ia;uniform vec3 uUp,uAx,uSunD,uSun;varying vec2 q;varying float vD,al;varying vec3 wa,wb;
    void main(){vec3 d=normalize(ip.xyz),x=cross(d,uUp);float l=length(x);x=l>.05?x/l:uAx;vec3 y=cross(x,d);float fl=step(ia.x,4.5);
      vec2 p=position.xy,uv=vec2(p.x*.5*ia.z+.5,fl>.5?mix(.19,.80,p.y*.5+.5):p.y*.5+.5);vec2 o=vec2(p.x,(uv.y-.5)*2.);
      float D=length(ip.xyz);vec3 w=ip.xyz+(x*o.x+y*o.y*ia.w)*ip.w*.5;w-=d*min(D*.35,ip.w*.12);
      q=vec2((mod(ia.x,4.)+uv.x)*.25,(ia.x<3.5?.5:0.)+uv.y*.5);vec3 s=normalize(uSun);float sx=dot(s,x)*ia.z,sy=dot(s,y),sz=dot(s,-d);wa=vec3(max(sx,0.),max(-sx,0.),max(sy,0.));wa*=wa;wb=vec3(max(sz,0.),max(-sz,0.),max(-sy,0.));wb*=wb;wb.y*=.62;
      al=ia.y*smoothstep(ip.w*.12,ip.w*.50,D);vec4 m=viewMatrix*vec4(w,1.);vD=D;gl_Position=al<.004?vec4(2.,2.,2.,1.):projectionMatrix*m;}`,
    fragmentShader:`uniform sampler2D ta,tb;uniform vec3 uCt,uAmb,uKey,uMid;${FOG}varying vec2 q;varying float vD,al;varying vec3 wa,wb;
    void main(){vec4 b=texture2D(tb,q);float a=smoothstep(.05,.96,b.b);if(a<.012)discard;vec3 t=texture2D(ta,q).rgb;float l=dot(t,wa)+dot(b.rg,wb.xy)+(.25*(t.x+t.y)+.10)*wb.z;
      // thin edges against the sun light up like silver
      l+=wb.y*smoothstep(.95,.2,a)*.22;l*=mix(.66,1.,smoothstep(.0,.85,a));vec3 c=uKey*l*1.02+mix(uAmb*vec3(.80,.90,1.06),uMid,.22)*(.44+.44*t.z+.16*b.r);c*=uCt;c=c/(1.+.10*c*c);gl_FragColor=vec4(fog(c,vD*.5),a*al);}`}));
  m.frustumCulled=false;m.renderOrder=1
  // list: {c:[x,y,z] planet position, s: size, r: random}, cp: camera, up: upward there
  const buf=[];const fill=(list,cp,up,k,grey=0)=>{buf.length=0;for(const q of list){const x=q.c[0]-cp[0],y=q.c[1]-cp[1],z=q.c[2]-cp[2],d=Math.hypot(x,y,z),e=Math.abs((x*up[0]+y*up[1]+z*up[2])/(d||1)),a=k*(1-ss(24000,40000,d));if(a<.01)continue
      const st=1-ss(.42,.80,e),i=q.r*977|0,s=q.s*(2.3+.8*grey);if(st>.01)buf.push([d,x,y,z,s,i%5,a*st,i%2?1:-1,.92]);if(st<.99)buf.push([d+1,x,y,z,s*1.05,5+i%3,a*(1-st),i%2?1:-1,.9])
      if(d<15000&&q.b)buf.push([d+(q.b[3]||0),x+q.b[0],y+q.b[1],z+q.b[2],s*.66,e>.6?5+(i+1)%3:(i+2)%5,a,i%3?1:-1,.9])}
    buf.sort((a,b)=>b[0]-a[0]);const n=Math.min(max,buf.length),o=buf.length-n;for(let i=0;i<n;i++){const b=buf[i+o];I.set([b[1],b[2],b[3],b[4]],i*4);K.set([b[5],b[6],b[7],b[8]],i*4)}g.instanceCount=n;g.attributes.ip.needsUpdate=g.attributes.ia.needsUpdate=true}
  return{mesh:m,fill,CU}}
