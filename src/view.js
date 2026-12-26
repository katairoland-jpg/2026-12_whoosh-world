import * as THREE from 'three'
// What you see of yourself in first person: the man's hands, or the wing tips of a bird. Drawn in camera space, metres.
export function makeFirst(U){
  const mat=c=>new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{c:{value:new THREE.Color(c)},uSun:U.uSun,uUp:U.uUp,uAmb:U.uAmb,uKey:U.uKey},vertexShader:`varying vec3 n;void main(){n=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform vec3 c,uSun,uUp,uAmb,uKey;varying vec3 n;void main(){vec3 N=normalize(n);float d=dot(N,uSun);gl_FragColor=vec4(c*(max(uAmb,vec3(.45,.47,.56))+.05+uKey*(.22*smoothstep(-.2,.5,d)+.12*smoothstep(.5,.7,d)))+vec3(.03,.05,.08)*max(0.,dot(N,uUp)),1.);}`})
  const M={skin:mat('#f2b98c'),suit:mat('#f0603f'),f:['#6b5a4e','#7b6858','#5a4b43'].map(mat),tip:mat('#2f2930'),pale:mat('#d9c7ad')},root=new THREE.Group(),arms=[],wings=[]
  for(const s of[-1,1]){ // a forearm that points away from you, with a relaxed hand
    const a=new THREE.Group(),put=(g,m,x,y,z,rx=0,ry=0,rz=0)=>{const o=new THREE.Mesh(g,M[m]);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);a.add(o);return o},cap=(r,l)=>new THREE.CapsuleGeometry(r,l,5,12).rotateX(Math.PI/2)
    put(cap(.050,.30),'skin',0,0,.20);put(new THREE.CylinderGeometry(.085,.075,.30,14).rotateX(Math.PI/2),'suit',0,.004,.46);put(cap(.044,.055),'skin',0,-.002,-.045).scale.set(1.05,.62,1)
    for(let i=0;i<4;i++){const x=(i-1.5)*.023,l=.052-.007*Math.abs(i-1.4);put(cap(.0118,l),'skin',x,-.004,-.112-l*.35,.10,-x*2.2);put(cap(.0108,l*.62),'skin',x*1.12,-.013,-.165-l*.5,-.28,-x*2.2)}
    put(cap(.0132,.045),'skin',-s*.052,-.008,-.052,.05,s*.75);root.add(a);arms.push([a,s])}
  const feather=(l,w)=>{const p=[],ix=[],n=7;for(let i=0;i<=n;i++){const t=i/n,k=w*Math.pow(Math.sin(Math.PI*Math.min(1,.26+t*.84)),.55)*(t>.98?.12:1),b=-.10*t*t*l;p.push(-k*.38,b,-t*l,k*.62,b-.006,-t*l);if(i<n){const o=i*2;ix.push(o,o+1,o+3,o,o+3,o+2)}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();return g}
  for(const s of[-1,1]){const w=new THREE.Group();for(let i=0;i<8;i++){const l=.62-.045*Math.abs(i-1.5)-.02*i,h=new THREE.Group(),o=new THREE.Mesh(feather(l,.17),M.f[i%3]),t=new THREE.Mesh(feather(l*.34,.15),M.tip);t.position.set(0,-.066*l*.66,-l*.665);t.rotation.x=-.10;h.add(o,t);h.position.set(s*i*.012,-i*.0035,i*.055);h.rotation.y=s*(.95-i*.20);w.add(h)}
    const c=new THREE.Mesh(new THREE.CapsuleGeometry(.035,.5,4,10).rotateX(Math.PI/2),M.pale);c.position.set(s*.02,-.012,.24);w.add(c);root.add(w);wings.push([w,s])}
  const st={sp:0,b:0,cl:0,ph:0,w:0},L=(a,b,k)=>a+(b-a)*k
  // hw, hh: half the picture's width and height one metre away
  return{root,update(dt,o){const k=1-Math.exp(-dt*6);st.sp=L(st.sp,o.air?Math.min(1,o.speed/22):0,k);st.b=L(st.b,o.bank,k);st.cl=L(st.cl,o.air?Math.max(0,Math.min(1,o.up)):0,k);st.ph+=dt*(o.bird?(st.cl>.1?14:3.2):o.air?2.2:4+o.speed*.75);const w=Math.sin(st.ph),{hw,hh}=o,tall=hh>hw
    arms.forEach(([a,s])=>{a.visible=!o.bird;if(o.bird)return;const z=.92,wk=o.air?0:Math.min(1,o.speed/3)*w*s,y=tall?-.30:-.62,lo=o.air?0:.36;a.position.set(s*hw*z*(tall?.80:.70)+st.b*.05,hh*z*(y-lo*(tall?.55:.5))+w*.006+wk*.05,-z-.08*st.sp+wk*.10);a.rotation.set(L(.50,.20+.16*(o.boost?1:0),st.sp)+wk*.2,s*L(.12,.26,st.sp),-s*.18-st.b*.25);a.scale.setScalar(tall?.62:.95)})
    wings.forEach(([q,s])=>{q.visible=o.bird;if(!o.bird)return;const turn=Math.max(0,s*st.b)*1.2+Math.max(0,-s*st.b)*.5,out=Math.min(1,-.12+.55*st.cl+turn*1.3+.10*st.sp),fl=(st.cl*.5+.03)*w,z=.95;q.position.set(s*(hw*z*.86+.31-.44*out),hh*z*(tall?-.30:-.56)+fl*.24+turn*.05,-z*.62);q.rotation.set(.16+fl*.5,0,s*(.30+fl*.7+turn*.2));q.scale.setScalar(tall?.55:.95)})}}}
