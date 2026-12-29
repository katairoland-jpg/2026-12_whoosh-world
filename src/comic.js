import * as THREE from 'three'
// Areas that are not earned yet look like a printed comic: flat painted patches, a few tones, ink lines and dots in the shade.
// One pass over the finished picture. It costs nothing where the world is open.
export function makeComic(ren,LOW){
  const tri=new THREE.BufferGeometry();tri.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));const cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1),sc=new THREE.Scene(),S=new THREE.Vector2(),t={value:null},px={value:new THREE.Vector3()},k={value:0};let tex=null
  const m=new THREE.Mesh(tri,new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{t,px,k},vertexShader:'varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`uniform sampler2D t;uniform vec3 px;uniform float k;varying vec2 u;const vec3 L=vec3(.3,.59,.11);
    vec3 q(vec2 a,vec2 s,inout float best,vec3 was){vec3 c0=texture2D(t,a+s*vec2(.5,.5)).rgb,c1=texture2D(t,a+s*vec2(2.,.6)).rgb,c2=texture2D(t,a+s*vec2(.6,2.)).rgb,c3=texture2D(t,a+s*vec2(1.9,1.9)).rgb,m=(c0+c1+c2+c3)*.25,v=abs(c0-m)+abs(c1-m)+abs(c2-m)+abs(c3-m);float e=dot(v,vec3(1.));if(e<best){best=e;return m;}return was;}
    void main(){vec2 d=px.xy*px.z;vec3 o=texture2D(t,u).rgb,c=o;float b=1e9;
      // the calmest corner around the point gives the colour: flat patches with crisp edges
      c=q(u,d*vec2(1.,1.),b,c);c=q(u,d*vec2(-1.,1.),b,c);c=q(u,d*vec2(1.,-1.),b,c);c=q(u,d*vec2(-1.,-1.),b,c);
      // few tones, strong colours
      float l=dot(c,L),n=6.,f=l*n,g=floor(f),s=(g+smoothstep(.35,.65,f-g))/n;c=c/max(l,.02)*mix(l,s+.02,.85);c=mix(vec3(dot(c,L)),c,1.42);c=clamp(c*vec3(1.05,1.03,1.0)+.015,0.,1.);
      // ink where colour or light jumps
      vec2 w=d*1.15;vec3 a0=texture2D(t,u+vec2(-w.x,-w.y)).rgb,a1=texture2D(t,u+vec2(w.x,w.y)).rgb,a2=texture2D(t,u+vec2(-w.x,w.y)).rgb,a3=texture2D(t,u+vec2(w.x,-w.y)).rgb;float e=length(a0-a1)+length(a2-a3);
      vec3 ink=vec3(.137,.114,.302);c=mix(c,ink,smoothstep(.30,.62,e)*.88);
      // printing dots in the darker tones
      vec2 p=u/px.xy/px.z;p=mat2(.7071,-.7071,.7071,.7071)*p/4.2;float r=length(fract(p)-.5),sh=smoothstep(.52,.20,l)*.46;c=mix(c,c*vec3(.60,.56,.82),(1.-smoothstep(sh-.10,sh+.10,r))*step(.03,sh)*.75);
      gl_FragColor=vec4(mix(o,c,k),1.);}`}));m.frustumCulled=false;sc.add(m)
  return v=>{if(v<.01)return;ren.getDrawingBufferSize(S);const w=S.x|0,h=S.y|0;if(!tex||tex.image.width!==w||tex.image.height!==h){tex?.dispose();tex=new THREE.FramebufferTexture(w,h);tex.minFilter=tex.magFilter=THREE.LinearFilter;tex.generateMipmaps=false;t.value=tex}
    ren.copyFramebufferToTexture(tex);px.value.set(1/w,1/h,Math.max(1,ren.getPixelRatio()));k.value=v;const ac=ren.autoClear;ren.autoClear=false;ren.render(sc,cam);ren.autoClear=ac}}
