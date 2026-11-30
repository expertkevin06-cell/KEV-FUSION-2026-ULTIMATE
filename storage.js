/* ═══════════════════════════════════════════════════════════════
   KEV FUSION 2026 v2.2 — MOTEUR DE STOCKAGE MASSIF
   IndexedDB binaire + compression gzip · snapshots · compaction
   audit d'intégrité · quota live · fallbacks · zéro alerte bloquante
   ═══════════════════════════════════════════════════════════════ */
(function(){
"use strict";

const DB_NAME="kevf_store", DB_VER=1, ST="kv";
const K_BASE="base", K_META="meta", K_SNAP="snapshot", K_SNAPMETA="snapmeta";
const LS_BASE="kevf_data", LS_CHUNK="kevf_chunk_", LS_META="kevf_store_meta";
const CHUNK=180000;

let db=null, mode="memory", gz=false, ready=false, persistent=false;
let memory=null;
let meta={saves:0,lastSave:0,bytesRaw:0,bytesStored:0,fmt:"—",migrated:false,created:0};
let quota={usage:0,quota:0};
let chain=Promise.resolve();
const listeners={};

function on(ev,fn){(listeners[ev]=listeners[ev]||[]).push(fn);return api;}
function emit(ev,p){(listeners[ev]||[]).forEach(function(f){try{f(p);}catch(e){console.warn(e);}});}

/* ─────────── IndexedDB ─────────── */
function openDB(){
  return new Promise(function(res,rej){
    if(!("indexedDB"in window))return rej(new Error("IndexedDB absent"));
    let rq;
    try{rq=indexedDB.open(DB_NAME,DB_VER);}catch(e){return rej(e);}
    const guard=setTimeout(function(){rej(new Error("Ouverture IndexedDB expirée"));},8000);
    rq.onupgradeneeded=function(e){
      const d=e.target.result;
      if(!d.objectStoreNames.contains(ST))d.createObjectStore(ST);
    };
    rq.onsuccess=function(e){clearTimeout(guard);res(e.target.result);};
    rq.onerror=function(){clearTimeout(guard);rej(rq.error||new Error("IndexedDB refusé"));};
    rq.onblocked=function(){clearTimeout(guard);rej(new Error("IndexedDB bloqué"));};
  });
}
function idbGet(key){
  return new Promise(function(res,rej){
    const tx=db.transaction(ST,"readonly");
    const rq=tx.objectStore(ST).get(key);
    rq.onsuccess=function(){res(rq.result);};
    rq.onerror=function(){rej(rq.error);};
  });
}
function idbSet(key,val){
  return new Promise(function(res,rej){
    const tx=db.transaction(ST,"readwrite");
    tx.objectStore(ST).put(val,key);
    tx.oncomplete=function(){res();};
    tx.onerror=function(){rej(tx.error||new Error("Écriture refusée"));};
    tx.onabort=function(){rej(tx.error||new Error("Transaction annulée"));};
  });
}
function idbDel(key){
  return new Promise(function(res,rej){
    const tx=db.transaction(ST,"readwrite");
    tx.objectStore(ST).delete(key);
    tx.oncomplete=function(){res();};
    tx.onerror=function(){rej(tx.error);};
  });
}

/* ─────────── Compression ─────────── */
function bytesOf(str){
  if(typeof TextEncoder!=="undefined")return new TextEncoder().encode(str);
  const a=new Uint8Array(str.length);
  for(let i=0;i<str.length;i++)a[i]=str.charCodeAt(i)&255;
  return a;
}
function strOf(buf){
  if(typeof TextDecoder!=="undefined")return new TextDecoder().decode(buf);
  const a=new Uint8Array(buf);let s="";
  for(let i=0;i<a.length;i++)s+=String.fromCharCode(a[i]);
  return decodeURIComponent(escape(s));
}
async function pack(obj){
  const json=JSON.stringify(obj);
  const raw=bytesOf(json);
  if(gz){
    try{
      const cs=new CompressionStream("gzip");
      const stream=new Blob([raw]).stream().pipeThrough(cs);
      const buf=await new Response(stream).arrayBuffer();
      const out=new Uint8Array(buf);
      if(out.length<raw.length)return{fmt:"gz",bytes:out,raw:raw.length,date:Date.now()};
    }catch(e){}
  }
  return{fmt:"raw",bytes:raw,raw:raw.length,date:Date.now()};
}
async function unpack(rec){
  if(!rec||!rec.bytes)return null;
  const bytes=rec.bytes instanceof Uint8Array?rec.bytes:new Uint8Array(rec.bytes);
  if(rec.fmt==="gz"){
    if(typeof DecompressionStream==="undefined")throw new Error("Décompression gzip indisponible sur ce WebView");
    const ds=new DecompressionStream("gzip");
    const stream=new Blob([bytes]).stream().pipeThrough(ds);
    const buf=await new Response(stream).arrayBuffer();
    return JSON.parse(strOf(buf));
  }
  return JSON.parse(strOf(bytes));
}

/* ─────────── Fallback localStorage chunké ─────────── */
function lsWrite(obj){
  const json=JSON.stringify(obj);
  const n=Math.ceil(json.length/CHUNK);
  const written=[];
  try{
    for(let i=0;i<n;i++){
      localStorage.setItem(LS_CHUNK+i,json.substr(i*CHUNK,CHUNK));
      written.push(i);
    }
    localStorage.setItem(LS_CHUNK+"n",String(n));
    localStorage.removeItem(LS_BASE);
    return{ok:true,bytes:json.length*2};
  }catch(e){
    written.forEach(function(i){try{localStorage.removeItem(LS_CHUNK+i);}catch(x){}});
    try{localStorage.removeItem(LS_CHUNK+"n");}catch(x){}
    return{ok:false,error:e};
  }
}
function lsRead(){
  const n=+localStorage.getItem(LS_CHUNK+"n")||0;
  if(n){
    let s="";
    for(let i=0;i<n;i++)s+=localStorage.getItem(LS_CHUNK+i)||"";
    try{return JSON.parse(s);}catch(e){}
  }
  const legacy=localStorage.getItem(LS_BASE);
  if(legacy){try{return JSON.parse(legacy);}catch(e){}}
  return null;
}
function lsClear(){
  const n=+localStorage.getItem(LS_CHUNK+"n")||0;
  for(let i=0;i<n;i++){try{localStorage.removeItem(LS_CHUNK+i);}catch(e){}}
  try{localStorage.removeItem(LS_CHUNK+"n");localStorage.removeItem(LS_BASE);localStorage.removeItem(LS_META);}catch(e){}
}

/* ─────────── Quota ─────────── */
async function refreshQuota(){
  try{
    if(navigator.storage&&navigator.storage.estimate){
      const e=await navigator.storage.estimate();
      quota.usage=e.usage||0;quota.quota=e.quota||0;
    }
    if(navigator.storage&&navigator.storage.persisted)persistent=await navigator.storage.persisted();
  }catch(e){}
  return quota;
}
async function requestPersist(){
  try{
    if(navigator.storage&&navigator.storage.persist){
      persistent=await navigator.storage.persist();
      emit("stats",stats());
      return persistent;
    }
  }catch(e){}
  return false;
}

/* ─────────── Init & migration ─────────── */
async function init(){
  if(ready)return api;
  gz=(typeof CompressionStream!=="undefined")&&(typeof DecompressionStream!=="undefined");
  try{
    db=await openDB();
    mode="idb";
    const existing=await idbGet(K_BASE);
    const legacy=localStorage.getItem(LS_BASE);
    const legacyChunks=+localStorage.getItem(LS_CHUNK+"n")||0;
    if(!existing&&(legacy||legacyChunks)){
      const obj=lsRead();
      if(obj){
        const rec=await pack(obj);
        await idbSet(K_BASE,rec);
        meta.migrated=true;meta.bytesStored=rec.bytes.length;meta.bytesRaw=rec.raw;meta.fmt=rec.fmt;
        lsClear();
        emit("migrated",{from:"localStorage",to:"IndexedDB"});
      }
    }else if(existing&&(legacy||legacyChunks)){lsClear();}
    const m=await idbGet(K_META);
    if(m)meta=Object.assign(meta,m);
  }catch(e){
    db=null;mode="ls";
    try{const m=JSON.parse(localStorage.getItem(LS_META)||"null");if(m)meta=Object.assign(meta,m);}catch(x){}
    emit("degraded",{reason:e.message});
  }
  await refreshQuota();
  ready=true;
  emit("ready",stats());
  return api;
}

async function load(){
  try{
    if(mode==="idb"){
      const rec=await idbGet(K_BASE);
      if(rec){
        const o=await unpack(rec);
        memory=o;
        meta.bytesStored=rec.bytes.length;meta.bytesRaw=rec.raw;meta.fmt=rec.fmt;
        return o;
      }
      return null;
    }
    const o=lsRead();
    if(o){memory=o;meta.bytesStored=JSON.stringify(o).length*2;meta.bytesRaw=meta.bytesStored;meta.fmt="json";}
    return o;
  }catch(e){
    emit("error",{code:"READ_FAIL",message:e.message});
    return null;
  }
}

/* ─────────── Écriture ─────────── */
function enqueue(fn){
  const p=chain.then(fn,fn);
  chain=p.catch(function(){});
  return p;
}
function isQuota(e){
  if(!e)return false;
  const n=(e.name||"")+" "+(e.message||"");
  return /QuotaExceeded|quota|NS_ERROR_DOM_QUOTA|full|saturé/i.test(n);
}
function save(obj,opts){
  memory=obj;
  meta.bytesRaw=approxBytes(obj);
  emit("stats",stats());
  return enqueue(function(){return commit(obj,opts||{});});
}
async function commit(obj,opts){
  const t0=(performance&&performance.now)?performance.now():Date.now();
  try{
    if(opts.snapshot)await makeSnapshot(true);
    if(mode==="idb"){
      const rec=await pack(obj);
      await idbSet(K_BASE,rec);
      meta.bytesStored=rec.bytes.length;meta.bytesRaw=rec.raw;meta.fmt=rec.fmt;
      meta.saves++;meta.lastSave=Date.now();
      if(!meta.created)meta.created=Date.now();
      await idbSet(K_META,meta);
    }else{
      const r=lsWrite(obj);
      if(!r.ok)throw Object.assign(new Error("LocalStorage plein"),{code:"LS_FULL"});
      meta.bytesStored=r.bytes;meta.bytesRaw=r.bytes;meta.fmt="json";
      meta.saves++;meta.lastSave=Date.now();
      try{localStorage.setItem(LS_META,JSON.stringify(meta));}catch(e){}
    }
    await refreshQuota();
    const res={ok:true,ms:Math.round(((performance&&performance.now)?performance.now():Date.now())-t0),bytes:meta.bytesStored,fmt:meta.fmt};
    emit("saved",stats());
    return res;
  }catch(err){
    if(isQuota(err)&&mode==="idb"){
      try{
        const c=compactObject(obj);
        const rec2=await pack(c.data);
        await idbSet(K_BASE,rec2);
        memory=c.data;
        meta.bytesStored=rec2.bytes.length;meta.bytesRaw=rec2.raw;meta.fmt=rec2.fmt;
        meta.saves++;meta.lastSave=Date.now();
        await idbSet(K_META,meta);
        await refreshQuota();
        emit("compacted",c.removed);
        emit("saved",stats());
        return{ok:true,compacted:true,removed:c.removed,bytes:meta.bytesStored};
      }catch(e2){err=e2;}
    }
    const info={code:err.code||(isQuota(err)?"QUOTA":"WRITE_FAIL"),message:err.message||String(err)};
    emit("error",info);
    return{ok:false,error:info.message,code:info.code,volatile:true};
  }
}

/* ─────────── Snapshots ─────────── */
async function makeSnapshot(silent){
  if(!memory)return{ok:false,error:"Aucune base en mémoire"};
  if(mode!=="idb")return{ok:false,error:"Snapshots disponibles en mode IndexedDB uniquement"};
  try{
    const rec=await pack(memory);
    await idbSet(K_SNAP,rec);
    const sm={date:Date.now(),counts:counts(memory),bytes:rec.bytes.length};
    await idbSet(K_SNAPMETA,sm);
    if(!silent)emit("snapshot",sm);
    return{ok:true,meta:sm};
  }catch(e){return{ok:false,error:e.message};}
}
async function snapshotInfo(){
  if(mode!=="idb")return null;
  try{return await idbGet(K_SNAPMETA)||null;}catch(e){return null;}
}
async function restoreSnapshot(){
  if(mode!=="idb")return{ok:false,error:"Mode IndexedDB requis"};
  try{
    const rec=await idbGet(K_SNAP);
    if(!rec)return{ok:false,error:"Aucun snapshot disponible"};
    const o=await unpack(rec);
    memory=o;
    const r=await commit(o,{});
    emit("restored",counts(o));
    return{ok:r.ok,data:o,counts:counts(o)};
  }catch(e){return{ok:false,error:e.message};}
}

/* ─────────── Compaction & audit ─────────── */
const nb=function(s){return String(s==null?"":s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim();};
function ekey(e){return nb(e.brand)+"|"+nb(e.model)+"|"+nb(e.code)+"|"+(+e.power||0)+"|"+(+e.y1||0);}
function fkey(f){return nb(f.title)+"|"+(f.type||"known");}
function approxBytes(o){try{return bytesOf(JSON.stringify(o)).length;}catch(e){return 0;}}
function counts(o){
  o=o||memory||{};
  return{brands:(o.brands||[]).length,models:(o.models||[]).length,engines:(o.engines||[]).length,
    faults:(o.faults||[]).length,revisions:(o.revisions||[]).length,domains:(o.domains||[]).length};
}
function compactObject(src){
  const d=JSON.parse(JSON.stringify(src));
  const removed={brands:0,models:0,engines:0,faults:0,revisions:0,fields:0};
  const sb=new Set(),sm=new Set(),se=new Set(),sf=new Set(),sr=new Set();
  d.brands=(d.brands||[]).filter(function(b){const k=nb(b.name);if(!k||sb.has(k))return removed.brands++,false;sb.add(k);return true;});
  d.models=(d.models||[]).filter(function(m){const k=nb(m.brand)+"|"+nb(m.name);if(!m.name||sm.has(k))return removed.models++,false;sm.add(k);return true;});
  d.engines=(d.engines||[]).filter(function(e){const k=ekey(e);if(!e.model||se.has(k))return removed.engines++,false;se.add(k);return true;});
  d.faults=(d.faults||[]).filter(function(f){const k=fkey(f);if(!f.title||sf.has(k))return removed.faults++,false;sf.add(k);return true;});
  d.revisions=(d.revisions||[]).filter(function(r){const k=nb(r.organe)+"|"+nb(r.family);if(sr.has(k))return removed.revisions++,false;sr.add(k);return true;});
  const empties=["causes","steps","dtcs","organs","sources","models","domains","brands","engineCodes"];
  d.faults.forEach(function(f){
    empties.forEach(function(k){
      if(Array.isArray(f[k])&&f[k].length===0){delete f[k];removed.fields++;}
    });
    ["interval","symptoms"].forEach(function(k){if(f[k]===""){delete f[k];removed.fields++;}});
    if(f.dtcs)f.dtcs=f.dtcs.map(function(x){return String(x).toUpperCase().trim();}).filter(Boolean);
  });
  d.engines.forEach(function(e,i){e.id=i;});
  return{data:d,removed:removed};
}
function auditObject(src){
  const d=JSON.parse(JSON.stringify(src));
  const report={fixed:[],issues:[],removed:{}};
  const brandSet=new Set((d.brands||[]).map(function(b){return nb(b.name);}));
  const modelSet=new Set((d.models||[]).map(function(m){return nb(m.brand)+"|"+nb(m.name);}));
  let addB=0,addM=0,fixY=0,fixE=0;
  (d.engines||[]).forEach(function(e){
    if(e.brand&&!brandSet.has(nb(e.brand))){d.brands.push({name:e.brand,origin:"EU"});brandSet.add(nb(e.brand));addB++;}
    const mk=nb(e.brand)+"|"+nb(e.model);
    if(e.model&&!modelSet.has(mk)){d.models.push({brand:e.brand,name:e.model});modelSet.add(mk);addM++;}
    let y1=+e.y1||2005,y2=+e.y2||2027;
    if(y1<2005){y1=2005;fixY++;}if(y2>2027){y2=2027;fixY++;}
    if(y2<y1){const t=y1;y1=y2;y2=t;fixY++;}
    e.y1=y1;e.y2=y2;
    e.power=+e.power||0;
    if(!e.kw||Math.abs(e.kw-Math.round(e.power*0.7355))>2){e.kw=Math.round(e.power*0.7355);fixE++;}
    if(!e.energy){e.energy="Essence";fixE++;}
  });
  (d.faults||[]).forEach(function(f){
    let a=+f.yearStart||2005,b=+f.yearEnd||2027;
    if(b<a){const t=a;a=b;b=t;fixY++;}
    f.yearStart=Math.max(2005,a);f.yearEnd=Math.min(2027,Math.max(f.yearStart,b));
    if(["known","recall","campaign","tsb"].indexOf(f.type)===-1){f.type="known";fixE++;}
    if(["critical","high","medium","info"].indexOf(f.severity)===-1){f.severity="high";fixE++;}
  });
  const c=compactObject(d);
  report.removed=c.removed;
  if(addB)report.fixed.push(addB+" marque(s) orpheline(s) recréée(s)");
  if(addM)report.fixed.push(addM+" modèle(s) orphelin(s) recréé(s)");
  if(fixY)report.fixed.push(fixY+" plage(s) d'années corrigée(s)");
  if(fixE)report.fixed.push(fixE+" champ(s) moteur/fiche normalisé(s)");
  const tot=Object.keys(c.removed).reduce(function(a,k){return a+(k==="fields"?0:c.removed[k]);},0);
  if(tot)report.fixed.push(tot+" doublon(s) supprimé(s)");
  if(c.removed.fields)report.fixed.push(c.removed.fields+" champ(s) vide(s) purgé(s)");
  if(!report.fixed.length)report.fixed.push("Aucune anomalie — base saine");
  return{data:c.data,report:report};
}
async function compact(){
  if(!memory)return{ok:false,error:"Base non chargée"};
  const before=approxBytes(memory);
  const c=compactObject(memory);
  const after=approxBytes(c.data);
  const r=await save(c.data,{snapshot:true});
  return{ok:r.ok,removed:c.removed,before:before,after:after,gained:before-after,data:c.data};
}
async function audit(){
  if(!memory)return{ok:false,error:"Base non chargée"};
  const a=auditObject(memory);
  const r=await save(a.data,{snapshot:true});
  return{ok:r.ok,report:a.report,data:a.data};
}

/* ─────────── Test d'écriture ─────────── */
async function writeTest(mb){
  mb=mb||2;
  const size=mb*1024*1024;
  const payload=new Uint8Array(size);
  for(let i=0;i<size;i+=4096)payload[i]=i&255;
  const t0=Date.now();
  try{
    if(mode==="idb"){
      await idbSet("__test",payload);
      await idbDel("__test");
    }else{
      const s="x".repeat(Math.min(size,1200000));
      localStorage.setItem("__test",s);localStorage.removeItem("__test");
    }
    const ms=Date.now()-t0;
    await refreshQuota();
    emit("stats",stats());
    return{ok:true,mb:mb,ms:ms,debit:Math.round(mb/(ms/1000)*10)/10};
  }catch(e){
    try{if(mode==="idb")await idbDel("__test");else localStorage.removeItem("__test");}catch(x){}
    return{ok:false,error:e.message};
  }
}

/* ─────────── Export / wipe ─────────── */
function exportBlob(pretty){
  const o=memory||{};
  return new Blob([JSON.stringify(o,null,pretty?1:0)],{type:"application/json"});
}
async function wipe(){
  try{if(mode==="idb"){await idbDel(K_BASE);await idbDel(K_SNAP);await idbDel(K_SNAPMETA);await idbDel(K_META);}}catch(e){}
  lsClear();
  memory=null;
  meta={saves:0,lastSave:0,bytesRaw:0,bytesStored:0,fmt:"—",migrated:false,created:0};
  await refreshQuota();
  emit("stats",stats());
  return{ok:true};
}
function breakdown(){
  const o=memory||{};
  const parts=[["Marques","brands","#00e676"],["Modèles","models","#00d4ff"],["Motorisations","engines","#ffa726"],["Fiches","faults","#ff3d57"],["Révisions","revisions","#c17bff"],["Domaines","domains","#5c7cfa"]];
  const rows=parts.map(function(p){
    const arr=o[p[1]]||[];
    return{label:p[0],count:arr.length,bytes:approxBytes(arr),color:p[2]};
  });
  const total=rows.reduce(function(a,r){return a+r.bytes;},0)||1;
  rows.forEach(function(r){r.pct=Math.round(r.bytes/total*100);});
  return rows;
}
function stats(){
  const pct=quota.quota?Math.min(100,quota.usage/quota.quota*100):0;
  return{
    mode:mode,gzip:gz,fmt:meta.fmt,persistent:persistent,migrated:meta.migrated,
    bytesRaw:meta.bytesRaw||approxBytes(memory||{}),bytesStored:meta.bytesStored,
    ratio:meta.bytesRaw&&meta.bytesStored?Math.round((1-meta.bytesStored/meta.bytesRaw)*100):0,
    usage:quota.usage,quota:quota.quota,pct:pct,
    saves:meta.saves,lastSave:meta.lastSave,counts:counts(),breakdown:breakdown()
  };
}
function fmtBytes(n){
  if(!n)return"0 o";
  if(n<1024)return n+" o";
  if(n<1048576)return(n/1024).toFixed(1)+" Ko";
  if(n<1073741824)return(n/1048576).toFixed(2)+" Mo";
  return(n/1073741824).toFixed(2)+" Go";
}

const api={init:init,load:load,save:save,on:on,stats:stats,counts:counts,breakdown:breakdown,
  compact:compact,audit:audit,makeSnapshot:makeSnapshot,snapshotInfo:snapshotInfo,restoreSnapshot:restoreSnapshot,
  requestPersist:requestPersist,writeTest:writeTest,exportBlob:exportBlob,wipe:wipe,refreshQuota:refreshQuota,
  fmtBytes:fmtBytes,get mode(){return mode;},get memory(){return memory;},set memory(v){memory=v;}};
window.KEVStore=api;

/* ═══════════ UI : toasts non bloquants ═══════════ */
function host(){
  let h=document.getElementById("kevToastHost");
  if(!h){h=document.createElement("div");h.id="kevToastHost";h.className="toast-host";document.body.appendChild(h);}
  return h;
}
function toast(msg,type,actions,ttl){
  const h=host();
  const t=document.createElement("div");
  t.className="toast toast-"+(type||"info");
  const icon={ok:"✔",info:"ℹ",warn:"⚠",error:"✖",load:"⏳"}[type||"info"]||"ℹ";
  t.innerHTML='<span class="toast-ic">'+icon+'</span><div class="toast-body"></div>';
  t.querySelector(".toast-body").textContent=msg;
  if(actions&&actions.length){
    const bar=document.createElement("div");bar.className="toast-actions";
    actions.forEach(function(a){
      const b=document.createElement("button");
      b.className="toast-btn";b.textContent=a.label;
      b.onclick=function(){try{a.fn();}catch(e){}close();};
      bar.appendChild(b);
    });
    t.appendChild(bar);
  }
  const close=function(){t.classList.add("out");setTimeout(function(){t.remove();},260);};
  const x=document.createElement("button");x.className="toast-x";x.textContent="✕";x.onclick=close;t.appendChild(x);
  h.appendChild(t);
  requestAnimationFrame(function(){t.classList.add("in");});
  const life=ttl===0?0:(ttl||(type==="error"?9000:4200));
  if(life)setTimeout(close,life);
  return{close:close,el:t};
}
window.KEVUI={toast:toast,fmtBytes:fmtBytes};
})();
