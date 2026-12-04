/* Pflanzenkarte Wil SG – App-Logik
   Karte: swisstopo (map.geo.admin.ch) über Leaflet. Startet sofort; data/*.json wird nachgeladen. */
new MutationObserver(()=>{for(const c of document.querySelectorAll('.stack td:not([data-l])')){let i=0,p=c;while(p=p.previousElementSibling)i+=p.colSpan;c.dataset.l=c.closest('table').rows[0].cells[i]?.textContent||''}}).observe(document,{childList:true,subtree:true});

(async()=>{
/* Ersatzdaten: die Karte startet sofort, auch wenn data/*.json (noch) nicht geladen ist */
let ORTE0=[{"id": "altstadt", "n": "Altstadt & Hof", "ll": [47.4642, 9.0477], "r": 160}, {"id": "weiher", "n": "Stadtweiher", "ll": [47.4661, 9.0451], "r": 140}, {"id": "hofberg", "n": "Hofberg & Wiler Turm", "ll": [47.4692, 9.061], "r": 380}, {"id": "bahnhof", "n": "Bahnhof", "ll": [47.462, 9.0414], "r": 180}, {"id": "kanti", "n": "Kantonsschule-Areal", "ll": [47.4568, 9.0362], "r": 200}, {"id": "bergholz", "n": "Bergholz", "ll": [47.4705, 9.0385], "r": 240}, {"id": "bronsch", "n": "Bronschhofen", "ll": [47.4798, 9.0375], "r": 480}, {"id": "rossr", "n": "Rossrüti", "ll": [47.4728, 9.069], "r": 330}, {"id": "thur", "n": "Thurufer Schwarzenbach", "ll": [47.4425, 9.07], "r": 480}, {"id": "wilen", "n": "Wilen", "ll": [47.461, 9.021], "r": 380}, {"id": "waldnw", "n": "Wald Nordwest", "ll": [47.4835, 9.022], "r": 380}, {"id": "quartiere", "n": "Wohnquartiere Wil", "ll": [47.458, 9.052], "r": 700}];
let DEMO=[{"ort": "weiher", "art": "Schilfrohr", "latin": "Phragmites australis", "n": 30}, {"ort": "weiher", "art": "Gelbe Schwertlilie", "latin": "Iris pseudacorus", "n": 4}, {"ort": "weiher", "art": "Blut-Weiderich", "latin": "Lythrum salicaria", "n": 6}, {"ort": "weiher", "art": "Weisse Seerose", "latin": "Nymphaea alba", "n": 5}, {"ort": "hofberg", "art": "Rotbuche", "latin": "Fagus sylvatica", "n": 12}, {"ort": "hofberg", "art": "Gemeine Fichte", "latin": "Picea abies", "n": 8}, {"ort": "hofberg", "art": "Bärlauch", "latin": "Allium ursinum", "n": 40}, {"ort": "hofberg", "art": "Busch-Windröschen", "latin": "Anemone nemorosa", "n": 25}, {"ort": "hofberg", "art": "Efeu", "latin": "Hedera helix", "n": 10}, {"ort": "altstadt", "art": "Löwenzahn", "latin": "Taraxacum officinale", "n": 9}, {"ort": "altstadt", "art": "Breit-Wegerich", "latin": "Plantago major", "n": 6}, {"ort": "altstadt", "art": "Mauerraute", "latin": "Asplenium ruta-muraria", "n": 3}, {"ort": "kanti", "art": "Gänseblümchen", "latin": "Bellis perennis", "n": 20}, {"ort": "kanti", "art": "Löwenzahn", "latin": "Taraxacum officinale", "n": 7}, {"ort": "kanti", "art": "Weiss-Klee", "latin": "Trifolium repens", "n": 15}, {"ort": "kanti", "art": "Spitz-Ahorn", "latin": "Acer platanoides", "n": 2}];
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const distM=(a,b)=>Math.hypot((a[0]-b[0])*111200,(a[1]-b[1])*75260);
/* ---------- Zustand ---------- */
let entries=[],orteX=[],draft={ll:null,img:null,thumb:null,src:'foto',conf:null},sel=null,showIdx=false,lastDel=null;
const orte=()=>ORTE0.concat(orteX);
const ortById=id=>orte().find(o=>o.id===id);
/* ---------- Karte (swisstopo) ---------- */
const ATTR='© <a href="https://www.swisstopo.admin.ch/">swisstopo</a>';
const geo=(layer,fmt)=>`https://wmts.geo.admin.ch/1.0.0/${layer}/default/current/3857/{z}/{x}/{y}.${fmt}`;
// Landeskarte: bis Zoom 16 die gemischte Pixelkarte, ab 17 die Landeskarte 1:10'000 mit Strassennamen
const lkKlein=L.tileLayer(geo('ch.swisstopo.pixelkarte-farbe','jpeg'),{maxZoom:20,maxNativeZoom:18,attribution:ATTR});
const lk10=L.tileLayer(geo('ch.swisstopo.landeskarte-farbe-10','png'),{minZoom:17,maxZoom:20,maxNativeZoom:19,attribution:ATTR});
const landeskarte=L.layerGroup([lkKlein,lk10]);
const grau=L.tileLayer(geo('ch.swisstopo.pixelkarte-grau','jpeg'),{maxZoom:20,maxNativeZoom:18,attribution:ATTR});
const luftbild=L.tileLayer(geo('ch.swisstopo.swissimage','jpeg'),{maxZoom:20,maxNativeZoom:20,attribution:ATTR});
const osm=L.tileLayer('https://tile.osm.ch/switzerland/{z}/{x}/{y}.png',{maxZoom:20,maxNativeZoom:18,attribution:'© OpenStreetMap-Mitwirkende'});
const map=L.map('map',{center:[47.4630,9.0480],zoom:15,scrollWheelZoom:true,tap:true,zoomControl:true,minZoom:12,maxZoom:20,maxBounds:[[47.38,8.92],[47.55,9.18]],layers:[landeskarte]});
L.control.layers({'Landeskarte (swisstopo)':landeskarte,'Landeskarte grau':grau,'Luftbild (SWISSIMAGE)':luftbild,'OpenStreetMap':osm},null,{position:'topright'}).addTo(map);
L.control.scale({imperial:false}).addTo(map);
setTimeout(()=>map.invalidateSize(),0);window.addEventListener('load',()=>map.invalidateSize());
const gOrte=L.layerGroup().addTo(map),gFunde=L.layerGroup().addTo(map);
let draftMk=null;
const pinIcon=L.divIcon({className:'pin',html:'<svg width="26" height="36" viewBox="-13 -35 26 36"><path d="M0,0 C-3,-10 -12,-14 -12,-23 A12,12 0 1 1 12,-23 C12,-14 3,-10 0,0Z" fill="#d52b1e" stroke="#fff" stroke-width="2"/><circle cx="0" cy="-23" r="4.5" fill="#fff"/></svg>',iconSize:[26,36],iconAnchor:[13,35]});
const COLS=['#d52b1e','#2f7fbf','#e2a019','#7a4fb5','#1f9c74','#c2557a','#5f7d1e','#d4682a','#2b5f8f','#9b3d2e'];
function colFor(e){const k=key(e);let h=0;for(const c of k)h=(h*31+c.charCodeAt(0))>>>0;return COLS[h%COLS.length]}
function drawOv(){
 const H=idxData();gOrte.clearLayers();gFunde.clearLayers();
 for(const o of orte()){const st=H&&H.per[o.id];const tint=showIdx&&st;
   if(o.id==='quartiere'&&!tint)continue;
   const c=L.circle(o.ll,{radius:o.r,color:'#1d221c',weight:1.5,opacity:.55,dashArray:'5 5',fill:!!tint,fillColor:'#2f6b2a',fillOpacity:tint?0.12+Math.min(1,st.H/3)*0.4:0,interactive:false}).addTo(gOrte);
   c.bindTooltip(tint?`${o.n} · H′ ${st.H.toFixed(2)}`:o.n,{permanent:!!tint,direction:'center',className:'ortlab'})}
 for(const e of entries){const r=Math.min(11,5+Math.sqrt(e.n||1)*1.3)*(sel===e.id?1.4:1);
   const m=L.circleMarker(e.ll,{radius:r,color:'#fff',weight:2,fillColor:colFor(e),fillOpacity:1,bubblingMouseEvents:false}).addTo(gFunde);
   m.bindTooltip(`${e.art} ×${e.n}`,{permanent:sel===e.id,direction:'right',offset:[r,0]});
   m.on('click',ev=>{L.DomEvent.stopPropagation(ev);selectEntry(e.id)})}
 if(draft.ll){if(!draftMk)draftMk=L.marker(draft.ll,{icon:pinIcon,interactive:false}).addTo(map);else draftMk.setLatLng(draft.ll)}
 else if(draftMk){draftMk.remove();draftMk=null}
}
map.on('click',ev=>setDraftPos([ev.latlng.lat,ev.latlng.lng]));
/* ---------- Orte ---------- */
function nearestOrt(ll){let best=null,bd=1e9;for(const o of orte()){const d=distM(ll,o.ll)/o.r;if(d<bd){bd=d;best=o}}return bd<=1?best:null}
function fillOrte(v){const s=$('#ort');s.innerHTML=orte().map(o=>`<option value="${esc(o.id)}">${esc(o.n)}</option>`).join('')+'<option value="__new">+ Neuer Ort…</option>';if(v)s.value=v}
$('#ort').onchange=()=>{$('#newOrt').hidden=$('#ort').value!=='__new';if($('#ort').value==='__new')$('#ortName').focus()};
function setDraftPos(ll){draft.ll=ll;const o=nearestOrt(ll);if(o){$('#ort').value=o.id;$('#newOrt').hidden=true}else{$('#ort').value='__new';$('#newOrt').hidden=false}
 $('#pos').textContent=`Punkt gesetzt: ${ll[0].toFixed(5)} N, ${ll[1].toFixed(5)} E`+(o?` · nächster Ort: ${o.n}`:' · ausserhalb bekannter Orte – neuen Ort benennen');$('#pos').className='pos ok';
 $('#hint').textContent='Fundort gesetzt. Tippe erneut, um ihn zu verschieben.';drawOv()}
/* ---------- Tabs ---------- */
function tab(f){$('#tFoto').setAttribute('aria-selected',f);$('#tName').setAttribute('aria-selected',!f);$('#pFoto').hidden=!f;$('#pName').hidden=f;draft.src=f?'foto':'name'}
$('#tFoto').onclick=()=>tab(true);$('#tName').onclick=()=>tab(false);
$('#nm').oninput=()=>{$('#art').value=$('#nm').value;$('#lat').value=''};
/* ---------- Bilder ---------- */
async function shrink(file,max,q){const url=URL.createObjectURL(file);try{const img=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=url});
 const k=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight));const c=document.createElement('canvas');c.width=Math.round(img.naturalWidth*k);c.height=Math.round(img.naturalHeight*k);
 c.getContext('2d').drawImage(img,0,0,c.width,c.height);const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',q));return {blob,data:c.toDataURL('image/jpeg',q)}}finally{URL.revokeObjectURL(url)}}
async function takeFile(f){if(!f||!/^image\//.test(f.type)){$('#aiMsg').textContent='Bitte eine Bilddatei wählen.';$('#aiMsg').className='msg err';return}
 try{const big=await shrink(f,1024,.85),th=await shrink(f,200,.7);draft.img=big.blob;draft.thumb=th.data;
  $('#dropin').innerHTML=`<img alt="Gewähltes Foto" src="${big.data}">`;$('#ident').disabled=!sample;$('#aiMsg').textContent=sample?'':'KI-Bestimmung ist hier nicht verfügbar – Art bitte unten eintragen.';$('#aiMsg').className='msg';$('#aiRes').innerHTML=''}
 catch(err){$('#aiMsg').textContent='Das Bild konnte nicht gelesen werden.';$('#aiMsg').className='msg err'}}
$('#file').onchange=e=>takeFile(e.target.files[0]);
const drop=$('#drop');drop.ondragover=e=>{e.preventDefault();drop.classList.add('over')};drop.ondragleave=()=>drop.classList.remove('over');
drop.ondrop=e=>{e.preventDefault();drop.classList.remove('over');takeFile(e.dataTransfer.files[0])};
/* ---------- KI ---------- */
let sample=null,imgOK=false,busy=false;
function parseJSON(t){const m=String(t||'').match(/\{[\s\S]*\}/);if(!m)throw new Error('keine Antwort');return JSON.parse(m[0])}
const MONTH=new Date().toLocaleDateString('de-CH',{month:'long'});
$('#ident').onclick=async()=>{if(!sample||!draft.img||busy)return;busy=true;$('#ident').disabled=true;$('#aiMsg').className='msg';$('#aiMsg').textContent='Bestimme Pflanze …';
 try{const r=await sample(`Du bist Botanikerin für die Flora der Nordostschweiz. Das Foto zeigt eine Pflanze, gefunden in Wil SG (Schweiz) im ${MONTH}. Bestimme die Art so genau wie möglich (sonst Gattung). Antworte NUR mit JSON, ohne Text davor oder danach:
{"istPflanze":true,"art":"deutscher Name","latin":"wissenschaftlicher Name","familie":"Familie deutsch (lateinisch)","sicherheit":0-100,"merkmale":"1-2 Sätze: woran erkennbar","alternativen":[{"art":"","latin":""}]}
Höchstens 3 Alternativen. Wenn keine Pflanze zu sehen ist: {"istPflanze":false}.`,{images:[draft.img],modelTier:'default'});
  const j=parseJSON(r.text);
  if(!j.istPflanze){$('#aiMsg').textContent='Auf dem Foto ist keine Pflanze zu erkennen. Versuch ein näheres Bild von Blatt oder Blüte.';$('#aiMsg').className='msg err';return}
  $('#aiMsg').textContent='';draft.conf=+j.sicherheit||null;$('#art').value=j.art||'';$('#lat').value=j.latin||'';
  const alts=Array.isArray(j.alternativen)?j.alternativen.filter(a=>a&&a.art).slice(0,3):[];
  $('#aiRes').innerHTML=`<div class="res"><b style="font-size:19px">${esc(j.art)}</b> <span class="lat">${esc(j.latin)}</span><div class="small">${esc(j.familie)}</div>
   <div class="meter" aria-label="Sicherheit"><b style="width:${Math.max(0,Math.min(100,+j.sicherheit||0))}%"></b></div><div class="small">Sicherheit ${esc(Math.round(+j.sicherheit||0))} %</div>
   <p style="margin:6px 0 0">${esc(j.merkmale)}</p>${alts.length?`<div class="small" style="margin-top:6px">Könnte auch sein:</div><div class="chips">${alts.map((a,i)=>`<button class="chip" data-a="${i}">${esc(a.art)}</button>`).join('')}</div>`:''}</div>`;
  $('#aiRes').querySelectorAll('.chip').forEach(b=>b.onclick=()=>{const a=alts[+b.dataset.a];$('#art').value=a.art;$('#lat').value=a.latin||''});}
 catch(e){$('#aiMsg').className='msg err';$('#aiMsg').textContent=e&&e.code==='rate_limited'?'Zu viele Anfragen – bitte kurz warten.':e&&e.code==='not_granted'?'KI-Bestimmung wurde nicht erlaubt – Art bitte selbst eintragen.':'Bestimmung fehlgeschlagen. Art bitte selbst eintragen oder nochmals versuchen.'}
 finally{busy=false;$('#ident').disabled=!sample||!draft.img}};
$('#chk').onclick=async()=>{const n=$('#nm').value.trim();if(!n)return;if(!sample){$('#nmMsg').textContent='Prüfen ist hier nicht verfügbar – der Name wird so gespeichert.';return}
 $('#chk').disabled=true;$('#nmMsg').className='msg';$('#nmMsg').textContent='Prüfe Namen …';
 try{const r=await sample(`Pflanzenname, eingegeben von einer Person in Wil SG (Schweiz): "${n.replace(/"/g,"'")}". Gib den üblichen deutschen Namen, den wissenschaftlichen Namen und die Familie. Antworte NUR mit JSON: {"gefunden":true,"art":"","latin":"","familie":""} oder {"gefunden":false}.`,{modelTier:'quick'});
  const j=parseJSON(r.text);if(!j.gefunden){$('#nmMsg').textContent='Name nicht eindeutig – wird so gespeichert, wie du ihn eingegeben hast.';return}
  $('#art').value=j.art||n;$('#lat').value=j.latin||'';$('#nmMsg').textContent=`${j.art} – ${j.latin} (${j.familie})`}
 catch(e){$('#nmMsg').className='msg err';$('#nmMsg').textContent='Prüfen fehlgeschlagen – der Name wird so gespeichert.'}finally{$('#chk').disabled=false}};
/* ---------- Speicher ---------- */
let col=null;const LS='wil-pflanzen-v1';
function lsSave(){try{localStorage.setItem(LS,JSON.stringify({entries,orteX}))}catch(e){}}
function lsLoad(){try{const j=JSON.parse(localStorage.getItem(LS)||'null');if(j){entries=Array.isArray(j.entries)?j.entries:[];orteX=Array.isArray(j.orteX)?j.orteX:[]}}catch(e){}}
async function putEntry(e){if(col){try{await col.doc(e.id).set(e)}catch(err){msg('#saveMsg',err&&err.code==='quota_exceeded'?'Speicher voll – lösche alte Funde.':'Speichern fehlgeschlagen.',1)}}else lsSave()}
async function delEntry(id){if(col){try{await col.doc(id).delete()}catch(e){}}else lsSave()}
async function putOrte(){if(col){try{await col.doc('orte').set({list:orteX})}catch(e){}}else lsSave()}
function valid(e){return e&&typeof e.art==='string'&&Array.isArray(e.ll)&&e.ll.length===2&&isFinite(e.ll[0])&&isFinite(e.ll[1])}
/* ---------- Speichern eines Fundes ---------- */
function msg(s,t,err){$(s).textContent=t;$(s).className='msg'+(err?' err':'')}
const uid=()=>Math.random().toString(36).slice(2,10)+Date.now().toString(36);
$('#save').onclick=async()=>{const art=$('#art').value.trim();if(!art){msg('#saveMsg','Bitte zuerst die Art bestimmen oder einen Namen eingeben.',1);return}
 let oid=$('#ort').value;
 if(oid==='__new'){const n=$('#ortName').value.trim();if(!n){msg('#saveMsg','Bitte dem neuen Ort einen Namen geben.',1);return}if(!draft.ll){msg('#saveMsg','Für einen neuen Ort zuerst auf die Karte tippen.',1);return}
   const o={id:'x'+uid(),n:n.slice(0,60),ll:draft.ll,r:200};orteX.push(o);oid=o.id;await putOrte()}
 const o=ortById(oid);let ll=draft.ll;if(!ll){const a=Math.random()*6.28,d=Math.random()*o.r*0.5;ll=[o.ll[0]+Math.sin(a)*d/111200,o.ll[1]+Math.cos(a)*d/75260]}
 const n=Math.max(1,Math.min(100000,Math.round(+$('#anz').value||1)));
 const e={id:'p-'+uid(),art:art.slice(0,80),latin:$('#lat').value.trim().slice(0,80),n,ort:oid,ll,thumb:draft.src==='foto'?draft.thumb:null,src:draft.src,conf:draft.conf,t:Date.now()};
 entries.push(e);sel=e.id;render();await putEntry(e);
 msg('#saveMsg',`Gespeichert: ${e.art} ×${n} bei ${o.n}.`);resetDraft()};
function resetDraft(){draft={ll:null,img:null,thumb:null,src:draft.src,conf:null};$('#art').value='';$('#lat').value='';$('#nm').value='';$('#anz').value=1;$('#aiRes').innerHTML='';$('#aiMsg').textContent='';$('#nmMsg').textContent='';
 $('#dropin').innerHTML='Foto hierher ziehen<br>oder tippen zum Auswählen';$('#file').value='';$('#ident').disabled=true;$('#ortName').value='';fillOrte($('#ort').value==='__new'?orteX.length?orteX[orteX.length-1].id:'':$('#ort').value);$('#newOrt').hidden=true;
 $('#pos').textContent='Noch kein Punkt gesetzt – tippe auf die Karte.';$('#pos').className='pos';$('#hint').textContent='Tippe auf die Karte, um den nächsten Fundort zu setzen.';drawOv()}
/* ---------- Liste ---------- */
function selectEntry(id){sel=sel===id?null:id;render();const el=document.querySelector(`.item[data-id="${CSS.escape(id)}"]`);if(el&&sel)el.scrollIntoView({block:'nearest',behavior:'smooth'})}
function renderList(){const by={};for(const e of entries)(by[e.ort]=by[e.ort]||[]).push(e);
 const ids=orte().map(o=>o.id).filter(id=>by[id]);
 for(const id of Object.keys(by))if(!ids.includes(id))ids.push(id);
 if(!entries.length){$('#funde').innerHTML='<div class="empty">Noch keine Funde. Foto hochladen oder Namen eingeben, Fundort antippen und speichern – oder Beispieldaten laden.</div>';return}
 $('#funde').innerHTML=ids.map(id=>{const o=ortById(id)||{n:'Unbekannter Ort'};const l=by[id];const N=l.reduce((s,e)=>s+e.n,0);
  return `<div class="card ortbox"><h3>${esc(o.n)}<span>${new Set(l.map(key)).size} Arten · ${N} Pfl.</span></h3>${l.map(e=>`<div class="item${sel===e.id?' sel':''}" data-id="${esc(e.id)}">
   ${e.thumb&&/^data:image\/jpeg;base64,/.test(e.thumb)?`<img class="th" alt="" src="${e.thumb}">`:`<div class="th">${esc((e.art[0]||'?').toUpperCase())}</div>`}
   <div style="cursor:pointer" data-go="${esc(e.id)}"><b>${esc(e.art)} <span class="small">×${esc(e.n)}</span></b><i>${esc(e.latin||(e.src==='name'?'per Name erfasst':''))}${e.demo?' · Beispiel':''}</i></div>
   <button class="x" data-del="${esc(e.id)}" aria-label="Fund löschen">✕</button></div>`).join('')}</div>`}).join('');
 $('#funde').querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{const e=entries.find(x=>x.id===b.dataset.go);if(!e)return;sel=e.id;map.setView(e.ll,Math.max(map.getZoom(),18));render();document.getElementById('mapbox').scrollIntoView({block:'nearest',behavior:'smooth'})});
 $('#funde').querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{if(!b.classList.contains('arm')){b.classList.add('arm');b.textContent='Löschen';setTimeout(()=>{if(b.isConnected){b.classList.remove('arm');b.textContent='✕'}},3000);return}
   const e=entries.find(x=>x.id===b.dataset.del);entries=entries.filter(x=>x!==e);lastDel=e;render();delEntry(e.id);toast(`${e.art} gelöscht.`)})}
let tt=null;function toast(t){$('#toastT').textContent=t;$('#toast').style.display='flex';clearTimeout(tt);tt=setTimeout(()=>$('#toast').style.display='none',5000)}
$('#undo').onclick=()=>{if(lastDel){entries.push(lastDel);putEntry(lastDel);lastDel=null;render()}$('#toast').style.display='none'};
/* ---------- Biodiversität ---------- */
const nz=s=>String(s||'').trim().toLowerCase().replace(/\s+/g,' ');
const key=e=>{if(e.latin)return nz(e.latin);const m=entries.find(x=>x.latin&&nz(x.art)===nz(e.art));return m?nz(m.latin):nz(e.art)};
function stats(list){const c={};const names={};for(const e of list){const k=key(e);c[k]=(c[k]||0)+e.n;names[k]=names[k]||e.art}
 const ns=Object.values(c),N=ns.reduce((a,b)=>a+b,0),Sx=ns.length;if(!N)return null;
 const H=-ns.reduce((s,n)=>s+(n/N)*Math.log(n/N),0);const D=N>1?ns.reduce((s,n)=>s+n*(n-1),0)/(N*(N-1)):1;
 return {S:Sx,N,H,simp:1-D,J:Sx>1?H/Math.log(Sx):null,c,names}}
function idxData(){if(!entries.length)return null;const per={};const by={};for(const e of entries)(by[e.ort]=by[e.ort]||[]).push(e);for(const k in by)per[k]=stats(by[k]);return {all:stats(entries),per}}
function hLabel(H){return H<1?'geringe Vielfalt':H<2?'mittlere Vielfalt':H<3?'hohe Vielfalt':'sehr hohe Vielfalt'}
const f2=x=>x==null?'–':x.toFixed(2).replace('.',',');
function renderIdx(){const d=idxData();if(!showIdx)return;$('#result').hidden=false;if(!d){$('#H').textContent='–';$('#Hlab').textContent='Noch keine Funde erfasst.';$('#tiles').innerHTML='';document.querySelector('#tab tbody').innerHTML='';$('#bars').innerHTML='';return}
 const a=d.all;$('#H').textContent=f2(a.H);$('#Hlab').textContent=hLabel(a.H);$('#resTitle').textContent=`Biodiversität in Wil: ${hLabel(a.H)}`;
 $('#tiles').innerHTML=[['Arten S',a.S],['Pflanzen N',a.N],['Simpson 1−D',f2(a.simp)],['Evenness J',f2(a.J)]].map(t=>`<div class="tile"><b>${esc(t[1])}</b><span>${esc(t[0])}</span></div>`).join('');
 const rows=Object.entries(d.per).sort((x,y)=>y[1].H-x[1].H);
 document.querySelector('#tab tbody').innerHTML=rows.map(([id,s])=>`<tr><td>${esc((ortById(id)||{n:'?'}).n)}</td><td class="n">${s.S}</td><td class="n">${s.N}</td><td class="n">${f2(s.H)}</td><td class="n">${f2(s.simp)}</td><td class="n">${f2(s.J)}</td></tr>`).join('');
 const sp=Object.entries(a.c).sort((x,y)=>y[1]-x[1]);const mx=sp[0][1];
 $('#bars').innerHTML=sp.slice(0,20).map(([k,n])=>`<div class="br"><span>${esc(a.names[k])}</span><div style="width:${(n/mx*100).toFixed(1)}%"></div><span>${n}</span></div>`).join('')+(sp.length>20?`<p class="small">+ ${sp.length-20} weitere Arten</p>`:'');}
$('#calc').onclick=()=>{showIdx=true;renderIdx();drawOv();$('#result').scrollIntoView({behavior:'smooth'})};
/* ---------- Beispieldaten ---------- */
$('#demo').onclick=async()=>{if(entries.some(e=>e.demo)){const d=entries.filter(e=>e.demo);entries=entries.filter(e=>!e.demo);render();for(const e of d)await delEntry(e.id);$('#demo').textContent='Beispieldaten laden';return}
 const add=DEMO.map(({ort:o,art:a,latin:l,n})=>{const c=ortById(o);const ang=Math.random()*6.28,dd=Math.random()*c.r*0.6;return {id:'p-'+uid(),art:a,latin:l,n,ort:o,ll:[c.ll[0]+Math.sin(ang)*dd/111200,c.ll[1]+Math.cos(ang)*dd/75260],thumb:null,src:'name',demo:true,t:Date.now()}});
 entries=entries.concat(add);render();$('#demo').textContent='Beispieldaten entfernen';for(const e of add)await putEntry(e)};
/* ---------- Render ---------- */
function render(){renderList();drawOv();renderIdx();$('#demo').textContent=entries.some(e=>e.demo)?'Beispieldaten entfernen':'Beispieldaten laden'}
/* ---------- Start ---------- */
fillOrte('altstadt');lsLoad();render();
// Neueste Orte/Beispiele aus data/*.json nachladen (optional)
Promise.all(['data/orte.json','data/demo.json'].map(p=>fetch(p).then(r=>r.ok?r.json():null).catch(()=>null))).then(([o,d])=>{
 if(Array.isArray(o)&&o.length){ORTE0=o;fillOrte($('#ort').value||'altstadt');render()}
 if(Array.isArray(d)&&d.length)DEMO=d});
$('#storeNote').textContent='Funde werden in diesem Browser gespeichert.';
(async()=>{
 try{const s=await claude.use('sample');if(s){sample=s;try{const l=await s.limits();imgOK=!!(l&&l.images)}catch(e){imgOK=true}if(!imgOK)sample=null}}catch(e){}
 if(!sample)$('#aiMsg').textContent='KI-Bestimmung ist in dieser Ansicht nicht verfügbar – Art bitte selbst eintragen.';
 try{const [db,u]=await Promise.all([claude.use('db'),claude.use('user')]);const id=db&&u?await u.id():null;
  if(db&&id){col=db.collection('data/users/'+id);const timer=setTimeout(()=>{$('#storeNote').textContent='Gespeicherte Funde sind gerade nicht erreichbar.'},10000);
   col.onSnapshot(snap=>{if(!snap.metadata.fromCache)clearTimeout(timer);const list=[];let ox=orteX;
     for(const d of snap.docs){const v=d.data();if(d.id==='orte'){ox=Array.isArray(v.list)?v.list.filter(o=>o&&o.id&&Array.isArray(o.ll)):[]}else if(d.id.startsWith('p-')&&valid(v))list.push(v)}
     list.sort((a,b)=>(a.t||0)-(b.t||0));entries=list;orteX=ox;const cur=$('#ort').value;fillOrte(cur);render();
     $('#storeNote').textContent='Funde werden in deinem Konto gespeichert – nur du siehst sie.'},
    err=>{clearTimeout(timer);col=null;$('#storeNote').textContent='Konto-Speicher nicht verfügbar – Funde bleiben in diesem Browser.'})}}catch(e){}
})();

})();
