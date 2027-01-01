import * as THREE from 'three'
// The far shore in the water: the land, houses and trees are drawn a second time, small, from below the surface. Only low over water, on phones not at night.
export function makeMirror({ren,scene,cam,U,LOW,keep}){
  const rt=new THREE.WebGLRenderTarget(4,4,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:false}),mc=new THREE.PerspectiveCamera(),S=new THREE.Vector2(),B=new THREE.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),M=U.uMrM.value,black=new THREE.Color(0)
  rt.texture.name='mirror';const up=new THREE.Vector3(),a=new THREE.Vector3(),b=new THREE.Vector3(),t=new THREE.Vector3(),old=new THREE.Color(),D={k:0,h:0,at:0,calls:0};mc.matrixAutoUpdate=true;let from=null,base=new THREE.Matrix4(),off=new THREE.Matrix4(),n=0;const none=new THREE.DataTexture(new Uint8Array(4),1,1);none.needsUpdate=true;U.uMr.value=none
  let thin=false // only a stream or a narrow river: it shows its own shore, never the far one
  // the water level that fills most of the view
  D.pick=(shown,c,look,upv,agl,now)=>{if(now-D.at<300)return;D.at=now;const l=[];if(agl<650)for(const n of shown){if(!n.wl||!n.cen)continue;const x=n.cen[0]-c[0],y=n.cen[1]-c[1],z=n.cen[2]-c[2],d=Math.hypot(x,y,z),s=40075017/2**n.z*.7;if(d>4500+s)continue;const f=(x*look[0]+y*look[1]+z*look[2])/(d+1);if(f<-.1&&d>s)continue;l.push([n.wl[0],n.wl[1]*s*s/(d+40)**2,n.wl[2]])}
    let best=null,bs=.004;for(const q of l){let s=0,h=0,w=0;for(const o of l)if(Math.abs(o[0]-q[0])<4){s+=o[1];h+=o[0]*o[1];if(!o[2])w+=o[1]}const lv=h/s,low=w<s*.1;if(D.k>.02&&Math.abs(lv-D.h)<4)s*=1.5;/* stay with the water you look at */if(s>bs){bs=s;best=lv;thin=low}}D.want=best}
  D.draw=(c,upv,alt,agl,on,dt)=>{const h=D.want,ok=on&&h!=null&&alt-h>.6,aim=ok?1-Math.min(1,Math.max(0,(agl-380)/250)):0;if(ok&&Math.abs(h-D.h)>12&&D.k>.02)D.k=Math.max(0,D.k-dt*4);else{if(ok)D.h=D.k<.02?h:D.h+(h-D.h)*(1-Math.exp(-dt*13.39));D.k+=(aim-D.k)*Math.min(1,dt*3)}if(!ok&&D.k<.02)D.k=0
    U.uMrK.value=D.k;U.uMrH.value=D.h;if(D.k<.02){U.uMrK.value=0;return}
    // on phones at most every second picture and 30 times a second, in between the last one is moved along with the camera
    if(from&&LOW&&((n+=dt)<.03||n===dt)){off.makeTranslation(c[0]-from[0],c[1]-from[1],c[2]-from[2]);M.multiplyMatrices(base,off);return}n=0
    ren.getDrawingBufferSize(S);const w=Math.round(S.x*(LOW?.30:.42)),q=Math.round(S.y*(LOW?.30:.42));if(rt.width!==w||rt.height!==q)rt.setSize(w,q)
    up.set(...upv);const e=cam.matrixWorld.elements,H=alt-D.h;mc.position.copy(up).multiplyScalar(-2*H);a.set(-e[8],-e[9],-e[10]);b.set(e[4],e[5],e[6]);a.addScaledVector(up,-2*a.dot(up));b.addScaledVector(up,-2*b.dot(up));mc.up.copy(b);t.copy(mc.position).add(a);mc.lookAt(t);mc.projectionMatrix.copy(cam.projectionMatrix);mc.projectionMatrixInverse.copy(cam.projectionMatrixInverse);mc.updateMatrixWorld()
    base.copy(B).multiply(mc.projectionMatrix).multiply(mc.matrixWorldInverse);M.copy(base);from=c.slice()
    const hid=[],far=thin?LOW?180:400:LOW?600:1200;for(const o of scene.children)if(o.visible&&!keep.includes(o)){o.visible=false;hid.push(o)}for(const o of keep)for(const m of o.children)if(m.visible&&(m.noMirror||(m.isTree||m.far1||thin)&&m.sk>far||m.small||m.life)){m.visible=false;hid.push(m)}
    // the trees around you: the rich ones are left out here, so their cards must not step back for them
    const nr=U.uNr.value,no=U.uNo.value,nk=U.uNk.value;U.uNr.value=U.uNo.value=0;U.uNk.value=1
    const ga=U.uHzG.value.w,rk=U.uRfK.value;U.uMrK.value=0;U.uMr.value=none;U.uClp.value.set(-H,1);U.uHzG.value.w=0;U.uRfK.value=0;ren.getClearColor(old);const oa=ren.getClearAlpha();ren.setClearColor(black,0);ren.setRenderTarget(rt);ren.clear();ren.render(scene,mc);ren.setRenderTarget(null);ren.setClearColor(old,oa);U.uHzG.value.w=ga;U.uRfK.value=rk;U.uClp.value.set(0,0);U.uNr.value=nr;U.uNo.value=no;U.uNk.value=nk;U.uMrK.value=D.k;U.uMr.value=rt.texture;D.calls=ren.info.render.calls;D.tris=ren.info.render.triangles;for(const o of hid)o.visible=true}
  return D}
