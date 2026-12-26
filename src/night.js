import * as THREE from 'three'
// The glowing night: the finished picture is copied once, made small and soft, and laid over itself. The same small picture is the mirror for wet roads and water.
// It runs only when it is dark, so the day costs nothing.
export function makeNight(ren,U,LOW){
  const tri=new THREE.BufferGeometry();tri.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));const cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1),sc=new THREE.Scene(),q=new THREE.Mesh(tri);q.frustumCulled=false;sc.add(q)
  const M=(f,u,o={})=>new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:u,vertexShader:`varying vec2 q;void main(){q=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:'varying vec2 q;'+f,...o})
  const rt=()=>new THREE.WebGLRenderTarget(4,4,{depthBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:false}),A=rt(),B=rt(),C=rt(),px={value:new THREE.Vector2()},src={value:null},k={value:0}
  const down=M(`uniform sampler2D t;uniform vec2 p;void main(){gl_FragColor=vec4((texture2D(t,q+p*vec2(-1.,-1.)).rgb+texture2D(t,q+p*vec2(1.,-1.)).rgb+texture2D(t,q+p*vec2(-1.,1.)).rgb+texture2D(t,q+p*vec2(1.,1.)).rgb)*.25,1.);}`,{t:src,p:px})
  const W=`c+=(g(d*1.4)+g(-d*1.4))*.20+(g(d*3.3)+g(-d*3.3))*.13+(g(d*5.2)+g(-d*5.2))*.07;`
  // only what is brighter than its surroundings glows; warm lights a little more than white ones
  const h=M(`uniform sampler2D t;uniform vec2 p;vec3 g(vec2 o){vec3 c=texture2D(t,q+o).rgb;float l=max(c.r,max(c.g*.9,c.b*.72));return c*smoothstep(.50,.92,l);}void main(){vec2 d=vec2(p.x,0.);vec3 c=g(vec2(0.))*.20;${W}gl_FragColor=vec4(c,1.);}`,{t:{value:A.texture},p:px})
  const v=M(`uniform sampler2D t;uniform vec2 p;vec3 g(vec2 o){return texture2D(t,q+o).rgb;}void main(){vec2 d=vec2(0.,p.y);vec3 c=g(vec2(0.))*.20;${W}gl_FragColor=vec4(c,1.);}`,{t:{value:B.texture},p:px})
  const add=M(`uniform sampler2D t;uniform float k;void main(){vec3 c=texture2D(t,q).rgb;gl_FragColor=vec4(c*k,1.);}`,{t:{value:C.texture},k},{transparent:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcColorFactor})
  const pass=(m,to)=>{q.material=m;ren.setRenderTarget(to);ren.render(sc,cam)};let copy=null,on=false;const S=new THREE.Vector2()
  return{A,ready:()=>on,off(){on=false;U.uRfK.value=0},
    grab(cm,mirror){ren.getDrawingBufferSize(S);const w=S.x|0,h2=S.y|0,d=LOW?5:4,f=LOW?10:8;if(!copy||copy.image.width!==w||copy.image.height!==h2){copy?.dispose();copy=new THREE.FramebufferTexture(w,h2);copy.minFilter=copy.magFilter=THREE.LinearFilter;copy.generateMipmaps=false;A.setSize(w/d|0,h2/d|0);B.setSize(w/f|0,h2/f|0);C.setSize(w/f|0,h2/f|0)}
      ren.copyFramebufferToTexture(copy);src.value=copy;px.value.set(1.2/w,1.2/h2);pass(down,A);px.value.set(1/B.width,1/B.height);pass(h,B);pass(v,C);ren.setRenderTarget(null)
      U.uRf.value=A.texture;U.uPV.value.multiplyMatrices(cm.projectionMatrix,cm.matrixWorldInverse);U.uRfK.value=mirror;on=true},
    lay(a){k.value=a;pass(add,null)}}}
