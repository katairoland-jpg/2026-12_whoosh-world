// "Problem or idea?": a player writes a few words, the game adds a picture of the world and where it was taken.
// Goes to one table that the public key can only add to (tools/feedback.sql). No name, no e-mail. Reports are deleted after 90 days.
import {L,LOC} from './i18n.js'
export const REPORT={url:'https://ouvgzpzpjjewctagjibr.supabase.co/rest/v1/whoosh_feedback',key:'sb_publishable_usl45F7qxpL7gIOZqmu3aA_Y02zt6MS'} // this key is made to be public
const WIDE=960,MAX=270000
// the last faults of the page travel along, they often say more than the words
const errs=[],note=m=>{m=String(m||'').slice(0,220);if(m&&!errs.includes(m)){errs.push(m);if(errs.length>5)errs.shift()}}
addEventListener('error',e=>{if(e.message)note(e.message+' @'+(e.lineno||0)+':'+(e.colno||0))});addEventListener('unhandledrejection',e=>note('promise: '+(e.reason?.message||e.reason)))
// canvas: the game. draw(): paints it now, a WebGL picture is gone after the frame. map: the small map or null
function snap({canvas,draw,map}){if(!canvas)return null;try{draw();const k=Math.min(1,WIDE/Math.max(canvas.width,canvas.height)),c=document.createElement('canvas'),x=c.getContext('2d');c.width=Math.max(1,Math.round(canvas.width*k));c.height=Math.max(1,Math.round(canvas.height*k));x.drawImage(canvas,0,0,c.width,c.height)
    if(map?.width){const w=Math.round(c.width*.24),h=Math.round(w*map.height/map.width);x.fillStyle='#fffaf0';x.fillRect(c.width-w-14,10,w+4,h+4);x.drawImage(map,c.width-w-12,12,w,h)}
    for(const q of[.72,.55,.4,.25]){const u=c.toDataURL('image/jpeg',q);if(u.length<MAX&&u.startsWith('data:image/jpeg'))return u}}catch(e){note('picture: '+e.message)}return null}
export function makeReport({$,open,close,toast,context,shot}){
  let kind='bug',pic=null,info={},busy=false
  const kinds=()=>{for(const b of $('#rpK').children)b.setAttribute('aria-pressed',b.dataset.k===kind);$('#rpW').placeholder=kind==='bug'?L('What went wrong?','Mi nem jó?'):L('What would make the game better?','Mitől lenne jobb a játék?')}
  const say=t=>{$('#rpS').textContent=t;$('#rpS').hidden=!t}
  for(const b of $('#rpK').children)b.onclick=()=>{kind=b.dataset.k;kinds()}
  $('#rpX').onclick=()=>close()
  // the picture is taken before the panel opens, words that were not sent stay
  const show=()=>{if($('#repP').hidden){info=context();pic=snap(shot());$('#rpI').hidden=$('#rpC').hidden=!pic;if(pic)$('#rpI').src=pic;$('#rpP').checked=true;say('');kinds()}open('#repP');$('#repP').scrollTop=0}
  $('#rpP').onchange=e=>{$('#rpI').hidden=!e.target.checked||!pic}
  $('#rpF').onsubmit=async e=>{e.preventDefault();if(busy)return;const words=$('#rpW').value.trim();if(words.length<3){say(L('Write a few words first.','Előbb írj pár szót.'));$('#rpW').focus();return}
    busy=true;$('#rpG').disabled=true;say(L('Sending…','Küldés…'));const stop=new AbortController(),t=setTimeout(()=>stop.abort(),20000)
    try{const r=await fetch(REPORT.url,{method:'POST',signal:stop.signal,headers:{apikey:REPORT.key,'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify({kind,words:words.slice(0,800),shot:$('#rpP').checked?pic:null,info:{...info,err:errs.slice()}})});if(!r.ok)throw r.status
      $('#rpW').value='';kind='bug';close();toast(L('Thank you! We read every report.','Köszönjük! Minden jelzést elolvasunk.'),3400)}
    catch(e){say(e===429?L('Too many reports right now. Please try again in an hour.','Most túl sok jelzés érkezik. Próbáld újra egy óra múlva.'):L('It could not be sent. Your words are still here, please try again.','Nem sikerült elküldeni. A szöveged megmaradt, próbáld újra.'))}
    finally{clearTimeout(t);busy=false;$('#rpG').disabled=false}}
  return{show}}
// what kind of device, without anything that names a person
export const device=()=>({lang:LOC,ua:navigator.userAgent.slice(0,200),w:innerWidth,h:innerHeight,dpr:Math.round((devicePixelRatio||1)*100)/100,ver:document.lastModified,test:/\/test\.html$/.test(location.pathname)||undefined})
// The game can't start without 3D graphics, but its player can still tell us: the card in index.html gets a button for the form, without a picture and a place
export function noPicture($){const b=$('#syR'),back=()=>{$('#repP').hidden=true;$('#sorry').hidden=false},R=makeReport({$,close:back,toast(t){back();b.disabled=true;b.textContent=t},open(q){$('#sorry').hidden=true;$(q).hidden=false},shot:()=>({}),context:()=>({mode:'no 3D',...device()})});b.hidden=false;b.onclick=()=>R.show()}
