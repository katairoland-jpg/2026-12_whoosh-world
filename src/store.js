// Players and everything they earn. One record for each player, all in this browser. Nothing leaves the device.
// Ready for an online login: every record is one plain object with a version and a time, merge() joins two copies without losing anything,
// and CLOUD is the only place to connect: {pull(id) -> record, push(record)}. Names are nicknames, no e-mail, no birthday.
import {HU} from './i18n.js'
// The new web address. Empty: nothing shows. Set to an address like 'https://example.com/' and the old address offers to take the players there
export const MOVE_TO=''
const Q=new URLSearchParams(location.search),V=1,LIST='whooshPlayers',KEY=id=>'whooshP:'+id
const read=(k,d)=>{try{return JSON.parse(localStorage[k])??d}catch(e){return d}},write=(k,v)=>{try{localStorage[k]=JSON.stringify(v);return true}catch(e){return false}}
export const CLOUD=null
// the settings and results a player can own
const OWN=['Level','Stars','Finds','Race','Rinks','RinksOn','Sky','Names','Sound','Sticks','Help']
// Moving to another web address: a browser keeps the saved players of each address apart, so they travel inside the link, after the #.
// That part is never sent to a server. What arrives is checked piece by piece and the player is asked first.
const plainObj=o=>o&&typeof o==='object'&&!Array.isArray(o)?o:{}
function clean(r){r=plainObj(r);if(typeof r.id!=='string'||!/^[a-z0-9]{6,24}$/.test(r.id))return null
  const n=x=>Number.isFinite(x)&&x>0?x:0,str=(x,m)=>typeof x==='string'?x.slice(0,m):'',o={v:V,id:r.id,name:str(r.name,14)||'?',face:str(r.face,8)||'🦊',home:str(r.home,80),made:n(r.made),t:n(r.t),pts:Math.floor(n(r.pts)),badge:{},seen:{},set:{}}
  for(const[k,v]of Object.entries(plainObj(r.badge)))if(Number.isInteger(v))o.badge[k.slice(0,80)]=v&15
  for(const[k,v]of Object.entries(plainObj(r.seen)))if(typeof v==='number'||v===true)o.seen[k.slice(0,80)]=v
  for(const k of OWN)if(typeof plainObj(r.set)[k]==='string')o.set[k]=r.set[k]
  return o}
export function moveLink(to=MOVE_TO){const l=read(LIST,{l:[]}).l.map(p=>read(KEY(p.id),null)).filter(Boolean),b=new TextEncoder().encode(JSON.stringify({on:Players.on,hu:HU,l}));let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192));return to+'#move='+btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
function arrive(){const m=/^#move=([\w-]+)$/.exec(location.hash);if(!m)return;history.replaceState(null,'',location.pathname+location.search)
  let hu=HU;const L=(en,h)=>hu?h:en
  try{const j=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(m[1].replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0)))),l=(Array.isArray(j.l)?j.l:[]).slice(0,20).map(clean).filter(Boolean);if(!l.length)return;if(typeof j.hu==='boolean')hu=j.hu
    const names=l.map(p=>p.name).join(', ');if(!confirm(L(`Bring these players here, with everything they earned?\n\n${names}`,`Áthozzuk ide ezeket a játékosokat mindennel, amit elértek?\n\n${names}`)))return
    const li=read(LIST,{on:'',l:[]});let ok=true
    for(const p of l){const r=merge(read(KEY(p.id),null),p);if(!write(KEY(p.id),r)){ok=false;continue}const e=li.l.find(q=>q.id===p.id),x={id:r.id,name:r.name,face:r.face};if(e)Object.assign(e,x);else li.l.push(x)}
    if(!li.on)li.on=(l.find(p=>p.id===j.on)||l[0]).id;if(!write(LIST,li))ok=false
    // the language comes along too, unless one was picked here already
    try{if(hu!==HU&&!Q.has('lang')&&!localStorage.whooshLang){localStorage.whooshLang=hu?'hu':'en';if(ok)location.reload()}}catch(e){}
    if(!ok)alert(L('This browser could not save everything. Your players are still at the old address.','A böngésző nem tudott mindent elmenteni. A játékosaid a régi címen továbbra is megvannak.'))
  }catch(e){alert(L('The link is damaged. Please try again from the old address.','A link sérült. Próbáld újra a régi címről.'))}}
arrive()
export const Players={list:read(LIST,{on:'',l:[]}).l,on:read(LIST,{on:''}).on}
const saveList=()=>write(LIST,{on:Players.on,l:Players.list})
const blank=o=>({v:V,id:'',name:'',face:'🦊',home:'',made:Date.now(),t:Date.now(),pts:0,badge:{},seen:{},set:{},...o})
// the settings and results from before there were players go to the first one
export function create({name,face,home,level}){const id=Date.now().toString(36)+Math.random().toString(36).slice(2,6),r=blank({id,name,face,home});if(!Players.list.length)for(const k of OWN)try{const v=localStorage['whoosh'+k];if(v!==undefined&&v!==null)r.set[k]=v}catch(e){}r.set.Level=String(level);write(KEY(id),r);Players.list.push({id,name,face});Players.on=id;saveList();return r}
export function remove(id){Players.list=Players.list.filter(p=>p.id!==id);if(Players.on===id)Players.on='';try{localStorage.removeItem(KEY(id))}catch(e){}saveList()}
export function choose(id){Players.on=id;saveList()}
export const peek=id=>read(KEY(id),null)
let me=Players.on?peek(Players.on):null;if(!me&&(Q.has('manual')||Q.has('debug')))me=blank({id:'test',name:'Test',home:'HUN.Veszprem',set:read('whooshTestSet',{})})
export const ME=me||blank({});export const known=!!me
let tm=0;const flush=()=>{tm=0;if(!me)return;ME.t=Date.now();if(ME.id!=='test')write(KEY(ME.id),ME);CLOUD?.push(ME).catch(()=>{})}
export const save=()=>{if(!tm)tm=setTimeout(flush,250)};addEventListener('pagehide',()=>{if(tm){clearTimeout(tm);flush()}})
// settings of the player, used like localStorage: PD.Stars='...'
export const PD=new Proxy({},{get:(_,k)=>ME.set[k],set:(_,k,v)=>{ME.set[k]=String(v);save();return true}})
// two copies of the same player, for example from a phone and a computer: the best of both
export function merge(a,b){if(!a||!b)return a||b;const n=a.t>=b.t?a:b,o={...n,pts:Math.max(a.pts,b.pts),badge:{...a.badge},seen:{...b.seen,...a.seen},set:{...n.set}};for(const k in b.badge)o.badge[k]=(o.badge[k]||0)|b.badge[k]
  const J=(r,k)=>{try{return JSON.parse(r.set[k]||'{}')}catch(e){return{}}};const sa=J(a,'Stars'),sb=J(b,'Stars');for(const k in sb)sa[k]=[0,1,2].map(i=>Math.max(sa[k]?.[i]||0,sb[k][i]||0));o.set.Stars=JSON.stringify(sa);o.set.Finds=JSON.stringify({...J(b,'Finds'),...J(a,'Finds')});const ra=J(a,'Race'),rb=J(b,'Race');for(const k in rb)ra[k]=Math.min(ra[k]??1e9,rb[k]);o.set.Race=JSON.stringify(ra);return o}
