import * as THREE from 'three'
// An original cartoon flyer: teal suit, coral cape, yellow boots. Everything moves by code, no model files.
export function makeHero(U){
  const V=`varying vec3 n;void main(){n=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`
  const mat=c=>new THREE.ShaderMaterial({uniforms:{c:{value:new THREE.Color(c)},uSun:U.uSun,uUp:U.uUp},side:THREE.DoubleSide,vertexShader:V,
    fragmentShader:`uniform vec3 c,uSun,uUp;varying vec3 n;void main(){vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.);float d=dot(N,uSun);float l=.74+.2*smoothstep(-.05,.08,d)+.12*smoothstep(.5,.6,d);gl_FragColor=vec4(c*l+vec3(.04,.06,.1)*max(0.,dot(N,uUp)),1.);}`})
  const ink=new THREE.ShaderMaterial({side:THREE.BackSide,vertexShader:`void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position+normalize(normal)*.014,1.);}`,fragmentShader:`void main(){gl_FragColor=vec4(.13,.12,.3,1.);}`})
  const M={suit:mat('#12b5b0'),dark:mat('#0c7f94'),skin:mat('#ffc79a'),hair:mat('#5b3420'),boot:mat('#ffc928'),cape:mat('#ff5d47'),white:mat('#ffffff'),eye:mat('#2a2348')}
  const root=new THREE.Group(),body=new THREE.Group();root.add(body)
  const mesh=(g,m,par,x=0,y=0,z=0,line=1)=>{const o=new THREE.Mesh(g,M[m]);o.position.set(x,y,z);par.add(o);if(line){const k=new THREE.Mesh(g,ink);o.add(k)}return o}
  const cap=(r,l)=>new THREE.CapsuleGeometry(r,l,5,12),joint=(p,x,y,z)=>{const g=new THREE.Group();g.position.set(x,y,z);p.add(g);return g}
  const hips=joint(body,0,.92,0),chest=joint(hips,0,.1,0)
  mesh(cap(.145,.06).rotateZ(Math.PI/2),'dark',hips);const t=mesh(cap(.175,.26),'suit',chest,0,.2,0);t.scale.set(1.12,1,.8)
  mesh(new THREE.TorusGeometry(.16,.025,8,20).rotateX(Math.PI/2),'boot',hips,0,.09,0,0)
  mesh(new THREE.CircleGeometry(.075,5),'boot',chest,0,.3,.152,0)
  const neck=joint(chest,0,.46,0);mesh(cap(.055,.05),'skin',neck,0,.02,0,0)
  const head=joint(neck,0,.17,0);mesh(new THREE.SphereGeometry(.155,18,14),'skin',head).scale.set(.95,1.08,.97)
  const hair=mesh(new THREE.SphereGeometry(.168,18,12,0,7,0,1.65),'hair',head,0,.025,-.018);hair.rotation.x=-.42
  mesh(new THREE.SphereGeometry(.06,10,8),'hair',head,.03,.135,.115,0).scale.set(1.7,.8,1)
  for(const s of[-1,1]){mesh(new THREE.SphereGeometry(.027,8,8),'white',head,s*.055,.015,.135,0).scale.set(1,1.35,.5);mesh(new THREE.SphereGeometry(.014,8,8),'eye',head,s*.053,.012,.149,0).scale.set(1,1.5,.5);mesh(new THREE.SphereGeometry(.03,8,8),'skin',head,s*.15,-.005,0,0)}
  mesh(new THREE.TorusGeometry(.036,.008,5,10,Math.PI).rotateZ(Math.PI),'eye',head,0,-.05,.142,0);mesh(new THREE.SphereGeometry(.02,8,8),'skin',head,0,-.02,.155,0)
  const arm=[],leg=[]
  for(const s of[-1,1]){const a=joint(chest,s*.225,.36,0);mesh(cap(.056,.2),'suit',a,0,-.13,0);const e=joint(a,0,-.28,0);mesh(cap(.05,.18),'suit',e,0,-.11,0);mesh(new THREE.SphereGeometry(.062,10,8),'boot',e,0,-.26,0);arm.push([a,e,s])
    const l=joint(hips,s*.09,-.03,0);mesh(cap(.075,.28),'dark',l,0,-.19,0);const k=joint(l,0,-.42,0);mesh(cap(.062,.26),'boot',k,0,-.17,0);const f=mesh(cap(.055,.1).rotateX(Math.PI/2),'boot',k,0,-.4,.055);f.scale.y=.8;leg.push([l,k,s])}
  // cape: a small sheet moved by the CPU
  const CX=6,CY=9,cg=new THREE.PlaneGeometry(1,1,CX,CY),cm=new THREE.Mesh(cg,M.cape);cm.frustumCulled=false;chest.add(cm)
  const st={prone:0,run:0,phase:0,bank:0,air:0,crouch:0,wave:0}
  const L=(a,b,k)=>a+(b-a)*k
  return{root,update(dt,o){ // o: speed, air, moving, climb, bank, boost
    const k=1-Math.exp(-dt*7),fly=o.air?Math.min(1,Math.max(0,(o.speed-3)/16)):0
    st.prone=L(st.prone,fly,k);st.air=L(st.air,o.air?1:0,k);st.run=L(st.run,o.air?0:Math.min(1,o.speed/12),k);st.bank=L(st.bank,o.bank,k*.7);st.crouch=L(st.crouch,o.land||0,k*1.6)
    const mv=o.air?0:Math.min(1,o.speed/2.5);st.phase+=dt*(o.air?0:4+o.speed*.75)*(mv>.05?1:0);st.wave+=dt*(4+Math.min(18,o.speed*.12))
    const w=Math.sin(st.phase),am=mv*(.45+.55*st.run),hov=st.air*(1-st.prone),b=Math.sin(st.wave*.5)
    body.rotation.set(st.prone*1.42+(1-st.air)*st.run*.22,0,0);body.position.y=st.prone*-.1+(1-st.air)*(Math.abs(w)*.06*mv-st.crouch*.35)+hov*b*.05;root.userData.bank=st.bank
    head.rotation.set(-st.prone*1.05-(1-st.air)*st.run*.15,-st.bank*.3,0);chest.rotation.set(-st.prone*.12+st.crouch*.5,(1-st.prone)*w*.12*am,0)
    leg.forEach(([l,n,s])=>{const g=w*s,walk=-g*.85*am,kn=Math.max(0,Math.sin(st.phase*1+(s>0?1.9:1.9+Math.PI)))*1.3*am
      l.rotation.set(L(walk-st.crouch*1.1,L(s>0?-.5:.12,.04*s+Math.sin(st.wave+s)*.03,st.prone),st.air),0,s*(.03+.04*hov));n.rotation.x=L(kn+st.crouch*1.6,L(s>0?.95:.25,.06,st.prone),st.air)})
    arm.forEach(([a,e,s])=>{const g=-w*s,one=o.boost?1:s>0?1:0 // one fist forward, both at boost
      const fx=one?-3.02:.12,fz=one?-s*.06:s*.18;a.rotation.set(L(-g*.95*am-st.crouch*.5,L(.1,fx,st.prone),st.air),0,L(s*.12+s*st.crouch*.5,L(s*.55+b*.06*s,fz,st.prone),st.air));e.rotation.x=L(-.25-1.15*st.run*mv,L(-.45,one?-.03:-.15,st.prone),st.air)})
    const q=cg.attributes.position,sp=Math.min(1,o.speed/30),lift=st.prone*.13+(1-st.prone)*Math.min(1.1,sp*1.2+.12)
    for(let j=0;j<=CY;j++)for(let i=0;i<=CX;i++){const v=j/CY,u=i/CX-.5,wd=.34+.42*v,wv=Math.sin(st.wave*1.3-v*5+u*2.2)*(.02+.1*v)*(.35+sp),len=.98*v
      q.setXYZ(j*(CX+1)+i,u*wd,.4-len*Math.cos(lift),-.2-len*Math.sin(lift)-wv-.05*v+Math.abs(u)*.1*(1-v))}
    q.needsUpdate=true;cg.computeVertexNormals()}}}
