// Checks what the tests say against open sources: Wikidata, Wikipedia, GBIF, iNaturalist. Runs on GitHub ("Check the facts"), only when somebody starts it.
// in: data/check/in.json (CHECK=data/check/in.json node tools/areas.mjs), out: data/check/*.json. tools/facts-apply.mjs turns that into names and sights.
import fs from 'fs'
const DIR='data/check/',UA={'User-Agent':'ErgyeGame/1.0 (https://github.com/katairoland-jpg/2026-12_whoosh-world)'},wait=ms=>new Promise(r=>setTimeout(r,ms))
const I=JSON.parse(fs.readFileSync(DIR+'in.json')),save=(n,o)=>{fs.writeFileSync(DIR+n+'.json',JSON.stringify(o));console.log('saved',n,(fs.statSync(DIR+n+'.json').size/1024|0)+' KB')}
const parts=(l,n)=>Array.from({length:Math.ceil(l.length/n)},(_,i)=>l.slice(i*n,i*n+n)),ONLY=(process.argv[2]||'').split(',').filter(Boolean)
async function get(u,o={},n=5){for(let i=0;;i++){try{if(i)console.log('  again',i,u.slice(0,60));const c=new AbortController(),t=setTimeout(()=>c.abort(),90000);try{const r=await fetch(u,{...o,headers:{...UA,...o.headers},signal:c.signal});if(r.ok)return await r.json();if(r.status===429||r.status>=500){if(i<Math.max(n,3)&&r.status===429||i<n){await wait(Math.min(60,+r.headers.get('retry-after')||4*2**i)*1000);continue}}throw new Error(r.status+' '+(await r.text()).slice(0,200))}finally{clearTimeout(t)}}catch(e){if(i>=n)throw e;await wait(3000*(i+1))}}}
const sparql=async(q,n)=>{await wait(700);const j=await get('https://query.wikidata.org/sparql?format=json',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded',Accept:'application/sparql-results+json'},body:'query='+encodeURIComponent(q)},n);return j.results.bindings.map(b=>Object.fromEntries(Object.entries(b).map(([k,v])=>[k,v.value.replace('http://www.wikidata.org/entity/','')])))}
const pt=s=>{const m=/Point\(([-\d.eE]+) ([-\d.eE]+)\)/.exec(s||'');return m?[+(+m[2]).toFixed(4),+(+m[1]).toFixed(4)]:null}
const job=async(n,f)=>{if(ONLY.length&&!ONLY.includes(n))return;const t=Date.now();try{await f()}catch(e){console.log('FAILED',n,e.message)}console.log(n,((Date.now()-t)/1000|0)+' s')}

// 1. every name with a Wikidata number: labels, Hungarian article, place, height, size
await job('items',async()=>{const qs=[...new Set([...I.areas.flatMap(a=>a.q),...['city','lake','land','peak'].flatMap(k=>Object.values(I[k]).map(o=>o.q))].filter(q=>/^Q\d+$/.test(q)))],R={};console.log(qs.length,'items');const o=q=>R[q]??={}
  for(const p of parts(qs,300)){const v='VALUES ?i {'+p.map(q=>'wd:'+q).join(' ')+'}'
    for(const b of await sparql(`SELECT ?i ?l WHERE {${v} ?i rdfs:label ?l. FILTER(LANG(?l)="hu")}`))o(b.i).hu=b.l
    for(const b of await sparql(`SELECT ?i ?l WHERE {${v} ?i rdfs:label ?l. FILTER(LANG(?l)="en")}`))o(b.i).en=b.l
    for(const b of await sparql(`SELECT ?i ?t WHERE {${v} ?a schema:about ?i; schema:isPartOf <https://hu.wikipedia.org/>; schema:name ?t}`))o(b.i).w=b.t
    for(const b of await sparql(`SELECT ?i ?c WHERE {${v} ?i wdt:P625 ?c}`)){const c=pt(b.c);if(c)(o(b.i).c??=[]).push(c)}
    for(const b of await sparql(`SELECT ?i ?h WHERE {${v} ?i p:P2044/psn:P2044/wikibase:quantityAmount ?h}`))(o(b.i).h??=[]).push(+(+b.h).toFixed(1))
    for(const b of await sparql(`SELECT ?i ?h WHERE {${v} ?i p:P2046/psn:P2046/wikibase:quantityAmount ?h}`))(o(b.i).km??=[]).push(+(+b.h/1e6).toFixed(2))
    for(const b of await sparql(`SELECT ?i ?x WHERE {${v} ?i wdt:P17/wdt:P298 ?x}`))(o(b.i).iso??=[]).push(b.x)}
  save('items',R)})

// 2. rivers have no number in the map data: find them by name and country
await job('rivers',async()=>{const R={},all=Object.values(I.river),by=new Map(all.map(r=>[r.en,r]));for(const p of parts(all,25)){const names=p.flatMap(r=>[[r.en,r.en],[r.en+' River',r.en],['River '+r.en,r.en],[r.en+' river',r.en]])
    const rows=await sparql(`SELECT ?i ?n ?hu ?w ?x ?len ?s WHERE { VALUES (?l ?n) {${names.map(([l,n])=>`(${JSON.stringify(l)}@en ${JSON.stringify(n)})`).join(' ')}} ?i rdfs:label ?l. ?i wdt:P31/wdt:P279* wd:Q355304. ?i wikibase:sitelinks ?s. OPTIONAL{?i wdt:P17/wdt:P298 ?x} OPTIONAL{?i rdfs:label ?hu. FILTER(LANG(?hu)="hu")} OPTIONAL{?i p:P2043/psn:P2043/wikibase:quantityAmount ?len} OPTIONAL{?a schema:about ?i; schema:isPartOf <https://hu.wikipedia.org/>; schema:name ?w}}`)
    for(const b of rows){const o=(R[b.n]??={})[b.i]??={hu:b.hu,w:b.w,s:+b.s,iso:[],len:[]};if(b.x&&!o.iso.includes(b.x))o.iso.push(b.x);if(b.len){const l=Math.round(+b.len/1000);if(!o.len.includes(l))o.len.push(l)}}}
  console.log(Object.keys(R).length,'of',by.size,'rivers found');save('rivers',R)})

// 3. sights, natural places and geology of the whole world, with a Hungarian name where there is one
const KINDS={p:{castle:'Q23413',fort:'Q57831',fortress:'Q1785071',palace:'Q16560',cathedral:'Q2977',basilica:'Q163687',monastery:'Q44613',church:'Q16970',mosque:'Q32815',temple:'Q44539',synagogue:'Q34627',museum:'Q33506',bridge:'Q12280',tower:'Q12518',site:'Q839954',monument:'Q4989906',ruins:'Q109607',theatre:'Q24354',lighthouse:'Q39715',skyscraper:'Q11303',statue:'Q179700',square:'Q174782',mausoleum:'Q162875',citywall:'Q16748868',stadium:'Q483110',dam:'Q12323'},n:{nationalpark:'Q46169',reserve:'Q179049',botanical:'Q167346',zoo:'Q43501',forest:'Q4421',wetland:'Q170321',biosphere:'Q158454'},g:{volcano:'Q8072',cave:'Q35509',waterfall:'Q34038',canyon:'Q150784',glacier:'Q35666',geopark:'Q3773277',crater:'Q55818',hotspring:'Q177380',geyser:'Q83471',mine:'Q820477',arch:'Q1322134'}}
await job('sights',async()=>{const R={};const part=+process.argv[3],of=+process.argv[4]||1;let at=0;for(const[g,l]of Object.entries(KINDS))for(const[n,c]of Object.entries(l)){if(at++%of!==(part||0))continue;let k=0;const add=rows=>{for(const b of rows){const p=pt(b.c);if(!p)continue;const o=R[b.i]??={k:[],hu:b.hu,en:b.en,c:p,s:+b.s,img:b.img?decodeURIComponent(b.img.split('/').pop()):'',w:b.w};if(!o.k.includes(n)){o.k.push(n);k++}}}
      const q=(min,hu)=>`SELECT ?i (SAMPLE(?co) AS ?c) (SAMPLE(?s0) AS ?s) (SAMPLE(?h) AS ?hu) (SAMPLE(?e) AS ?en) (SAMPLE(?m) AS ?img) (SAMPLE(?t) AS ?w) WHERE { ?i wdt:P31/wdt:P279* wd:${c}. ?i wikibase:sitelinks ?s0. FILTER(?s0>=${min}) ?i wdt:P625 ?co. ${hu?'?a schema:about ?i; schema:isPartOf <https://hu.wikipedia.org/>; schema:name ?t. ':'OPTIONAL{?a schema:about ?i; schema:isPartOf <https://hu.wikipedia.org/>; schema:name ?t}'} OPTIONAL{?i rdfs:label ?h. FILTER(LANG(?h)="hu")} OPTIONAL{?i rdfs:label ?e. FILTER(LANG(?e)="en")} OPTIONAL{?i wdt:P18 ?m} FILTER NOT EXISTS{?i wdt:P576 ?gone} } GROUP BY ?i`
      for(const[min,hu]of[[6,0],[2,1]])try{add(await sparql(q(min,hu),0))}catch(e){console.log('  slow:',n,min,hu,e.message.slice(0,80));if(!hu)for(const m of[12,25])try{add(await sparql(q(m,hu),0));break}catch(e){console.log('  slow:',n,m)}}
      console.log(' ',g,n,k)}save('sights'+(process.argv[3]||''),{kinds:KINDS,R})})

// 4. the list of Hungarian counties: where is it really?
await job('hun',async()=>{const out=[];for(const h of I.hun||[]){await wait(150);const j=await get(`https://hu.wikipedia.org/w/api.php?format=json&formatversion=2&action=query&generator=search&gsrlimit=4&gsrsearch=${encodeURIComponent(h.hu.replace(/[,.]/g,' '))}&prop=coordinates|description&colimit=20`).catch(()=>null);out.push({...h,r:(j?.query?.pages||[]).sort((a,b)=>a.index-b.index).map(p=>({t:p.title,d:p.description,c:p.coordinates?.[0]&&[p.coordinates[0].lat,p.coordinates[0].lon]}))})}save('hun',out)})

// 5. heights, lengths and sizes used in the games
await job('numbers',async()=>{const R={};const one=async(k,names,prop,div,cls)=>{for(const p of parts(names,20))for(const b of await sparql(`SELECT ?n ?i ?v ?s WHERE { VALUES ?n {${p.map(n=>JSON.stringify(n)+'@en').join(' ')}} ?a schema:name ?n; schema:isPartOf <https://en.wikipedia.org/>; schema:about ?i. ?i p:${prop}/psn:${prop}/wikibase:quantityAmount ?v}`))((R[k]??={})[b.n]??=[]).push(+(+b.v/div).toFixed(1))}
  await one('peaks',I.peaks,'P2044',1);await one('rivers',I.rivers,'P2043',1000);await one('towers',I.towers,'P2048',1);await one('lands',I.lands,'P2046',1e6);save('numbers',R)})

// 6. where do the animals and plants of the game live? Sightings per country
await job('species',async()=>{const R={};for(const s of I.species){await wait(300);const j=await get(`https://api.gbif.org/v1/occurrence/search?scientificName=${encodeURIComponent(s)}&basisOfRecord=HUMAN_OBSERVATION&occurrenceStatus=PRESENT&limit=0&facet=country&facetLimit=250`).catch(e=>({e:e.message}));R[s]=j.facets?.[0]?.counts?.map(c=>[c.name,c.count])||j.e||null}save('species',R)})

// 7. how iNaturalist, Wikipedia and Macrostrat answer, for a few areas
await job('live',async()=>{const R={};for(const[n,la,lo,r]of[['Pest',47.32,19.65,25],['Kunene',-19.5,14.5,80],['Kyoto',35.2,135.5,30],['Kansas',38.5,-98.4,150]]){const u=l=>`https://api.inaturalist.org/v1/observations/species_counts?lat=${la}&lng=${lo}&radius=${r}&quality_grade=research&captive=false&photos=true&iconic_taxa=Mammalia,Aves,Reptilia,Amphibia,Plantae&per_page=60&locale=${l}`;const f=j=>j.results.map(q=>[q.taxon.id,q.taxon.preferred_common_name,q.taxon.english_common_name,q.taxon.name,q.count]);R[n]={hu:f(await get(u('hu'))),en:f(await get(u('en')))};await wait(1500);R[n].rock=(await get(`https://macrostrat.org/api/v2/geologic_units/map?lat=${la}&lng=${lo}&format=json`).catch(e=>({e:e.message})))}save('live',R)})
