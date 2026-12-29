// What towns look like: real roof forms from map data, and typical colours for every part of the world where the map says nothing.
const h2=s=>s.split(' ').map(c=>[0,2,4].map(i=>parseInt(c.slice(i,i+2),16)))
// walls, roofs, share of flat roofs on small houses
const R={
  central:[h2('f3e6c8 f6efe0 ead39a f1dcb4 e6c2a0 dfe0c0 f4d9c2 e9e4da fbf6ea e2cf9e'),h2('b4553a c2603f a64a34 bb6646 9c4b38 8a4f40 7d6a62'),.04],
  german:[h2('f6f1e4 fbf8f0 efe3c6 ead9b4 f2ddc6 e4e2da dccfb8 f0e9d2'),h2('a84e38 b75d42 6d5a54 5c5558 8c4a3a 9a5a48'),.06],
  med:[h2('f0dfbe e8cba0 f3d3a8 e2b98c f6ead2 ecc9a8 f7efe0 dfa97e'),h2('c4714a cf8056 b86844 d08c62 bf7a56'),.22],
  isles:[h2('ffffff fbfaf5 f6f4ee fdfcf8 f0ede4'),h2('f4f1e8 e9e4d8 c47a58'),.86],
  paris:[h2('eadfc6 e4d6b8 efe6d2 ddcfb0 f0e8da'),h2('7e8894 8b95a0 727a86 6a6f78 97a0a8'),.05],
  brick:[h2('a8604a b06c52 9a5642 b98468 c9a486 e8dfcf 8f5444 d8c8ae'),h2('6a5a56 7a5e52 5f5c62 8a6250 6e6a6c'),.05],
  dutch:[h2('8f5240 9c5e48 7a4638 a86a50 b98a6c e9e0d0 6e463c'),h2('b85a38 c8683e 5a5658 6c5a54 a85034'),.07],
  nordic:[h2('a23c2c b0482f f2d68a f8f4ea c8d2d8 e8b45c 8ea6b4 efe8d8'),h2('4e4c52 5c5458 9a4a3a 6a6468 7a3e34'),.04],
  east:[h2('e6dcc4 f0d890 d8d2c4 e2c8a8 ccc8be eee6d4 dfe4dc'),h2('8a9296 6e8a72 8c5a48 9aa2a6 7a7a80 a8603e'),.10],
  us:[h2('f4f0e6 e4dccb d2cabb c8d2da ddd6c0 b57a62 a86450 eee3cd bcc4b8'),h2('77726e 6a6664 857c74 5e5c60 8c8078'),.04],
  adobe:[h2('d8aa7c cf9c70 e2bc92 c98f64 ead0ac'),h2('d9c4a4 cdb592 c47a56'),.62],
  latin:[h2('f6d06a 8fc6dc f2a08a f8f2e2 e88a5c b8dca8 f4c0cc fbe6b4 7fb8c4'),h2('c46e4a b8684a a8a4a0 cbc4b8 9a6a54'),.45],
  arab:[h2('ead6b0 e2c99c f2e6cc dcc096 f7f0e0 d6b88c'),h2('e0cfae d6c4a2 ece0c8'),.96],
  morocco:[h2('d08a68 c87e5c dc9c78 e6b48e f0d8b8'),h2('cf9a78 d8ac8a c98c68'),.96],
  africa:[h2('d8b48a c89a70 ecdcc0 e6caa0 b98460 f2ead8'),h2('a8a29c 9a6450 b8b2aa 8c5a48 c4beb4'),.14],
  india:[h2('f4e2b8 e8c4b0 cfe0dc f6d9a0 e2d6ea f3ead6 dcb898 bcd8c0'),h2('d8d0c2 cbc4b6 c0705a'),.84],
  tropic:[h2('f6f0e0 f0dcc0 e8e4d8 f4d8b0 dfe8e0 f2c8a8'),h2('c05c3c b85038 4e7ca0 9aa0a4 d07850 7a6a60'),.22],
  china:[h2('e4ded2 d8d0c4 ece4d8 cfcac4 e0cdb8 f0ece4'),h2('6e7478 7f868a 5c88a8 a86a54 8a8e90'),.55],
  japan:[h2('efeae0 e2dace d4ccc0 f6f3ec c8beb0 dcd8d2'),h2('4e525c 5e626a 6a5048 48505e 7a6a60'),.14],
  aus:[h2('efe4cf d9bfa0 f6f1e6 c99878 e2d8c6 cfd4d2'),h2('8a8c8e a8583e 6e7276 b0a89c 9c5a48'),.05]}
const G={central:'Hungary,Austria,Slovakia,Czechia,Czech Republic,Slovenia,Serbia,Romania,Poland,Bosnia and Herzegovina,Bosnia and Herz.,Kosovo,North Macedonia,Macedonia,Bulgaria,Moldova',german:'Germany,Switzerland,Liechtenstein,Luxembourg',med:'Italy,Spain,Portugal,Greece,Croatia,Montenegro,Albania,Malta,Cyprus,San Marino,Andorra,Monaco,Vatican,Turkey,N. Cyprus',brick:'United Kingdom,Ireland,Denmark',dutch:'Netherlands,Belgium',nordic:'Norway,Sweden,Finland,Iceland,Greenland,Faeroe Is.,Faroe Islands,Estonia',east:'Russia,Ukraine,Belarus,Latvia,Lithuania,Kazakhstan,Georgia,Armenia,Azerbaijan,Kyrgyzstan,Mongolia',us:'United States of America,Canada',
  latin:'Mexico,Guatemala,Belize,Honduras,El Salvador,Nicaragua,Costa Rica,Panama,Cuba,Haiti,Dominican Rep.,Dominican Republic,Jamaica,Puerto Rico,Colombia,Venezuela,Ecuador,Peru,Bolivia,Brazil,Paraguay,Uruguay,Argentina,Chile,Guyana,Suriname',arab:'Algeria,Tunisia,Libya,Egypt,Saudi Arabia,Iraq,Iran,Jordan,Syria,Israel,Palestine,Lebanon,Yemen,Oman,United Arab Emirates,Qatar,Bahrain,Kuwait,Afghanistan,Turkmenistan,Uzbekistan,Tajikistan,Mauritania',morocco:'Morocco,W. Sahara',india:'India,Pakistan,Bangladesh,Nepal,Sri Lanka,Bhutan',tropic:'Thailand,Vietnam,Laos,Cambodia,Myanmar,Malaysia,Indonesia,Philippines,Brunei,Singapore,Timor-Leste,Papua New Guinea,Fiji',china:'China,Taiwan,Hong Kong,Macao',japan:'Japan,South Korea,North Korea',aus:'Australia,New Zealand'}
const BY={};for(const k in G)for(const c of G[k].split(','))BY[c]=k
export function region(c,la,lo){let k=BY[c];if(c==='France')k=la<45.2?'med':'paris';else if(c==='Greece'&&la<39&&lo>23.4)k='isles';else if(c==='United States of America'&&la<37.2&&lo>-116&&lo<-103)k='adobe'
  if(!k)k=la<18&&la>-35&&lo>-20&&lo<52?'africa':null;return k?{k,w:R[k][0],r:R[k][1],flat:R[k][2]}:null}
const MOSQUE=/^(arab|morocco)$/
export const isMuslimStyle=(r,c)=>MOSQUE.test(r?.k)||/^(Turkey|Pakistan|Bangladesh|Indonesia|Malaysia|Bosnia|Albania|Kosovo|Azerbaijan|Kazakhstan|Kyrgyzstan)/.test(c||'')
export const MAT={brick:[164,92,70],stone:[222,206,174],plaster:[240,228,204],glass:[130,168,190],metal:[156,162,168],concrete:[196,190,180],cement_block:[196,190,180],wood:[164,118,78],timber_framing:[236,222,196],marble:[244,240,232],
  roof_tiles:[184,92,62],slate:[92,98,108],copper:[98,170,146],tar_paper:[92,90,92],gravel:[176,168,156],eternit:[150,152,152],grass:[110,150,76],thatch:[170,140,92]}
// colours in the map are often only names (yellow, red): calm down the pure ones
export function tagColour(s){if(typeof s!=='string'||!/^#[0-9a-f]{6}$/i.test(s))return null;const c=[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)),hi=Math.max(...c),lo=Math.min(...c),sat=hi?(hi-lo)/hi:0;let k=sat>.72?.52:0;if(hi>120&&sat>.72)k=.58;return c.map((v,i)=>Math.max(26,Math.min(250,v+([226,204,164][i]-v)*k)))}
/* roofs as planes: the roof over a point is the lowest plane there. pts in metres [east,north] */
export function box(r){let best=null;const n=r.length;for(let i=0;i<n;i++){const a=r[i],b=r[(i+1)%n],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.6)continue;const u=[(b[0]-a[0])/l,(b[1]-a[1])/l];const q=frame(r,u);if(!best||q.L*q.W<best.L*best.W*.985)best=q}if(!best)return null;return best.L<best.W?frame(r,[-best.u[1],best.u[0]]):best}
export function frame(r,u){const v=[-u[1],u[0]];let a=1e9,b=-1e9,c=1e9,d=-1e9;for(const p of r){const s=p[0]*u[0]+p[1]*u[1],t=p[0]*v[0]+p[1]*v[1];a=Math.min(a,s);b=Math.max(b,s);c=Math.min(c,t);d=Math.max(d,t)}const m=(a+b)/2,k=(c+d)/2;return{u,v,L:(b-a)/2,W:(d-c)/2,c:[u[0]*m+v[0]*k,u[1]*m+v[1]*k]}}
export function planes(shape,B,rh,dir,across){let{u,v,L,W,c}=B;if(across){[u,v]=[v,[-u[0],-u[1]]];[L,W]=[W,L]}
  if(dir!=null&&shape!=='skillion'){const d=[Math.sin(dir*Math.PI/180),Math.cos(dir*Math.PI/180)];if(Math.abs(d[0]*u[0]+d[1]*u[1])>Math.abs(d[0]*v[0]+d[1]*v[1])){[u,v]=[v,[-u[0],-u[1]]];[L,W]=[W,L]}}
  L=Math.max(L,.3);W=Math.max(W,.3);const P=[],t=(k,m)=>P.push([v[0]*k,v[1]*k,m-(v[0]*c[0]+v[1]*c[1])*k]),s=(k,m)=>P.push([u[0]*k,u[1]*k,m-(u[0]*c[0]+u[1]*c[1])*k]),both=(f,k,m)=>{f(k,m);f(-k,m)}
  if(shape==='gabled')both(t,rh/W,rh);
  else if(shape==='hipped'){both(t,rh/W,rh);both(s,rh/W,rh*L/W)}
  else if(shape==='half_hipped'){both(t,rh/W,rh);both(s,rh/W,rh*(L/W+.5))}
  else if(shape==='pyramidal'){both(t,rh/W,rh);both(s,rh/L,rh)}
  else if(shape==='saltbox'){t(-rh/(W*.65),rh/.65);t(rh/(W*1.35),rh/1.35)}
  else if(shape==='gambrel'){both(t,rh*1.7/W,rh*1.7);both(t,rh*.5/W,rh)}
  else if(shape==='mansard'){const k=Math.min(W,L);both(t,rh*2.6/k,rh*2.6*W/k);both(s,rh*2.6/k,rh*2.6*L/k);both(t,rh*.26/W,rh);both(s,rh*.26/W,rh*(.74+.26*L/W))}
  else if(shape==='round')for(const a of[0,.62,1.08])for(const z of a?[-1,1]:[1])t(-z*Math.sin(a)/Math.cos(a)*rh/W,rh/Math.cos(a));
  else if(shape==='skillion'){let d=dir!=null?[Math.sin(dir*Math.PI/180),Math.cos(dir*Math.PI/180)]:v;const D=Math.max(.3,Math.abs(d[0]*u[0]+d[1]*u[1])*L+Math.abs(d[0]*v[0]+d[1]*v[1])*W);P.push([-d[0]*rh/2/D,-d[1]*rh/2/D,rh/2+(d[0]*c[0]+d[1]*c[1])*rh/2/D])}
  return P.length?P:null}
const at=(P,x,y)=>P[0]*x+P[1]*y+P[2]
export const roofAt=(P,x,y)=>{let h=1e9;for(const p of P)h=Math.min(h,at(p,x,y));return Math.max(0,h)}
function clip(r,f){const o=[];for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length],x=f(a),y=f(b);if(x<=1e-6)o.push(a);if(x<-1e-6&&y>1e-6||x>1e-6&&y<-1e-6){const t=x/(x-y);o.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}}return o}
// every plane with the piece of the outline that lies under it
export function pieces(P,rings){return P.map((p,i)=>{let R=rings;for(let j=0;j<P.length&&R.length&&R[0].length>2;j++){if(j===i)continue;const q=P[j],f=a=>at(p,a[0],a[1])-at(q,a[0],a[1])+(j<i?1e-5:0);R=R.map(r=>clip(r,f)).filter((r,k)=>!k||r.length>2)}return[p,R]}).filter(q=>q[1].length&&q[1][0].length>2)}
// places on a wall where the roof line bends
export function breaks(P,a,b){const T=[0,1];for(let i=0;i<P.length;i++)for(let j=0;j<i;j++){const x=at(P[i],...a)-at(P[j],...a),y=at(P[i],...b)-at(P[j],...b);if(x*y<0){const t=x/(x-y),X=a[0]+(b[0]-a[0])*t,Y=a[1]+(b[1]-a[1])*t;if(Math.abs(at(P[i],X,Y)-roofAt(P,X,Y))<.02)T.push(t)}}return T.sort((x,y)=>x-y)}
export const PROFILE={dome:[[1,0],[.966,.26],[.866,.5],[.707,.71],[.5,.866],[.26,.966],[0,1]],onion:[[.90,0],[1.02,.08],[1.08,.17],[1.03,.28],[.80,.41],[.47,.53],[.24,.64],[.11,.80],[0,1]],cone:[[1,0],[0,1]],globe:[[.30,0],[.60,.06],[.85,.19],[.98,.38],[1,.5],[.96,.65],[.80,.83],[.50,.95],[0,1]]}
