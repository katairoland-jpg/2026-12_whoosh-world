// Players and everything they earn. One record for each player, all in this browser. Nothing leaves the device.
// Ready for an online login: every record is one plain object with a version and a time, merge() joins two copies without losing anything,
// and CLOUD is the only place to connect: {pull(id) -> record, push(record)}. Names are nicknames, no e-mail, no birthday.
const Q=new URLSearchParams(location.search),V=1,LIST='whooshPlayers',KEY=id=>'whooshP:'+id
const read=(k,d)=>{try{return JSON.parse(localStorage[k])??d}catch(e){return d}},write=(k,v)=>{try{localStorage[k]=JSON.stringify(v);return true}catch(e){return false}}
export const CLOUD=null
export const Players={list:read(LIST,{on:'',l:[]}).l,on:read(LIST,{on:''}).on}
const saveList=()=>write(LIST,{on:Players.on,l:Players.list})
const blank=o=>({v:V,id:'',name:'',face:'🦊',home:'',made:Date.now(),t:Date.now(),pts:0,badge:{},seen:{},set:{},...o})
// the settings and results from before there were players go to the first one
const OLD=['Level','Stars','Finds','Race','Rinks','RinksOn','Sky','Names','Sound','Sticks','Help']
export function create({name,face,home,level}){const id=Date.now().toString(36)+Math.random().toString(36).slice(2,6),r=blank({id,name,face,home});if(!Players.list.length)for(const k of OLD)try{const v=localStorage['whoosh'+k];if(v!==undefined&&v!==null)r.set[k]=v}catch(e){}r.set.Level=String(level);write(KEY(id),r);Players.list.push({id,name,face});Players.on=id;saveList();return r}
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
