/* ═══════════════════════════════════════════════════════════════
   KEV FUSION 2026 v2.2 — MISE À JOUR MANUELLE MASSIVE
   Fusion indexée O(n) · snapshot automatique · écriture compressée
   ═══════════════════════════════════════════════════════════════ */
(function(){
"use strict";
let syncRunning=false;

const PROJECT_SOURCES=[
 {name:"v3-fusion-techdiag-maintenance",base:"https://expertkevin06-cell.github.io/v3-fusion-techdiag-maintenance/",
  files:["data.js","js/data.js","database.js","db.js","base.js","catalogue.js","data.json","base.json","catalogue.json","export.json"]},
 {name:"V2newprojet2026 (MECADATA)",base:"https://expertkevin06-cell.github.io/V2newprojet2026/",
  files:["data.js","js/data.js","database.js","db.js","base.js","mega-base.js","app-data.js","data.json","base.json","mega-base.json","export.json"]},
 {name:"auto-diagnostic",base:"https://expertkevin06-cell.github.io/auto-diagnostic/",
  files:["data.js","js/data.js","database.js","db.js","base.js","assets/data.js","data.json","base.json","export.json"]}
];

function log(msg,warn){
  const el=document.getElementById("syncLog");
  const line=(warn?"⚠ ":"✓ ")+msg;
  if(el){el.textContent+=line+"\n";el.scrollTop=el.scrollHeight;}
  console.log("[UPDATER] "+msg);
}
function progress(p){const el=document.getElementById("syncProgress");if(el)el.style.width=p+"%";}

async function fetchText(url,ms){
  ms=ms||14000;
  const ctrl=new AbortController();
  const t=setTimeout(function(){ctrl.abort();},ms);
  try{
    const sep=url.indexOf("?")===-1?"?":"&";
    const r=await fetch(url+sep+"kev="+Date.now(),{cache:"no-store",signal:ctrl.signal});
    if(!r.ok)throw new Error("HTTP "+r.status);
    const txt=await r.text();
    if(txt.length>30*1024*1024)throw new Error("Fichier > 30 Mo");
    return txt;
  }finally{clearTimeout(t);}
}

/* ═══ SANDBOX ═══ */
function makeSandbox(){
  const listeners={};
  function elStub(){
    return{style:{setProperty:function(){}},classList:{add:function(){},remove:function(){},toggle:function(){},contains:function(){return false;}},
      dataset:{},children:[],value:"",textContent:"",innerHTML:"",options:[],
      addEventListener:function(){},removeEventListener:function(){},appendChild:function(){},removeChild:function(){},
      setAttribute:function(){},getAttribute:function(){return null;},removeAttribute:function(){},
      querySelector:function(){return elStub();},querySelectorAll:function(){return[];},
      getContext:function(){return null;},focus:function(){},click:function(){},remove:function(){},closest:function(){return null;},
      insertAdjacentHTML:function(){},scrollIntoView:function(){},
      getBoundingClientRect:function(){return{top:0,left:0,width:0,height:0};}};
  }
  const doc={addEventListener:function(t,f){(listeners[t]=listeners[t]||[]).push(f);},removeEventListener:function(){},
    getElementById:function(){return elStub();},querySelector:function(){return elStub();},querySelectorAll:function(){return[];},
    createElement:function(){return elStub();},createTextNode:function(){return elStub();},
    body:elStub(),head:elStub(),documentElement:elStub(),readyState:"complete",cookie:""};
  const win={document:doc,
    addEventListener:function(t,f){(listeners[t]=listeners[t]||[]).push(f);},removeEventListener:function(){},dispatchEvent:function(){},
    navigator:{onLine:true,userAgent:"KEV-Sandbox",language:"fr-FR",serviceWorker:{register:function(){return Promise.resolve();},ready:Promise.resolve()}},
    location:{href:"https://expertkevin06-cell.github.io/",hostname:"expertkevin06-cell.github.io",pathname:"/",origin:"https://expertkevin06-cell.github.io",search:"",hash:""},
    localStorage:{getItem:function(){return null;},setItem:function(){},removeItem:function(){},clear:function(){}},
    sessionStorage:{getItem:function(){return null;},setItem:function(){},removeItem:function(){},clear:function(){}},
    console:{log:function(){},warn:function(){},error:function(){},info:function(){}},
    setTimeout:function(){return 0;},setInterval:function(){return 0;},clearTimeout:function(){},clearInterval:function(){},
    requestAnimationFrame:function(){return 0;},cancelAnimationFrame:function(){},
    fetch:function(){return Promise.reject(new Error("sandbox"));},
    matchMedia:function(){return{matches:false,addEventListener:function(){},addListener:function(){}};},
    alert:function(){},confirm:function(){return false;},prompt:function(){return null;},
    innerWidth:1280,innerHeight:800,devicePixelRatio:1,performance:{now:function(){return 0;}},
    CustomEvent:function(){},Event:function(){},
    MutationObserver:function(){this.observe=function(){};},IntersectionObserver:function(){this.observe=function(){};},
    URL:{createObjectURL:function(){return"";},revokeObjectURL:function(){}},
    history:{pushState:function(){},replaceState:function(){}},
    close:function(){},open:function(){},scrollTo:function(){},
    getComputedStyle:function(){return{getPropertyValue:function(){return"";}};},
    caches:{keys:function(){return Promise.resolve([]);},open:function(){return Promise.resolve({addAll:function(){return Promise.resolve();}});},delete:function(){return Promise.resolve();}}};
  win.window=win;win.self=win;win.globalThis=win;win.top=win;win.parent=win;
  return{win:win,listeners:listeners};
}
const SKIP=["window","self","globalThis","top","parent","document","navigator","location","localStorage","sessionStorage","console","performance","history","caches","crypto","URL"];
function scoreBase(o){
  let s=0;
  for(const k of Object.keys(o)){
    const v=o[k];
    if(!Array.isArray(v)||!v.length)continue;
    const objs=v.slice(0,6).filter(function(x){return x&&typeof x==="object";});
    if(!objs.length)continue;
    const keys=new Set();objs.forEach(function(x){Object.keys(x).forEach(function(k){keys.add(k.toLowerCase());});});
    const has=function(){const ns=[].slice.call(arguments);return [...keys].some(function(k){return ns.some(function(n){return k.indexOf(n)!==-1;});});};
    if(has("marque","brand","make")&&has("modele","model","modèle"))s+=3;
    if(has("puissance","power","ch","kw"))s+=2;
    if(has("titre","title")&&has("symptom","sympt","description"))s+=3;
    if(has("dtc"))s+=1;
    if(has("production","annee","année","year"))s+=1;
  }
  if(o.brands||o.marques)s+=1;
  if(o.faults||o.fiches||o.pannes)s+=1;
  return s;
}
function extractBase(code){
  const sb=makeSandbox(),win=sb.win;
  try{
    new Function("window","self","globalThis","document","navigator","location","localStorage","sessionStorage","console","setTimeout","setInterval","requestAnimationFrame","fetch","alert",code)
      (win,win,win,win.document,win.navigator,win.location,win.localStorage,win.sessionStorage,win.console,win.setTimeout,win.setInterval,win.requestAnimationFrame,win.fetch,win.alert);
  }catch(e){}
  ["DOMContentLoaded","load"].forEach(function(t){
    (sb.listeners[t]||[]).forEach(function(f){try{f({type:t,target:win.document});}catch(e){}});
  });
  let best=null,bestScore=0;
  function scan(obj,path,depth){
    if(!obj||typeof obj!=="object"||depth>2)return;
    const sc=scoreBase(obj);
    if(sc>bestScore){bestScore=sc;best={key:path,data:obj};}
    if(depth<2)for(const k of Object.keys(obj)){
      if(SKIP.indexOf(k)!==-1)continue;
      try{const v=obj[k];if(v&&typeof v==="object")scan(v,path+"."+k,depth+1);}catch(e){}
    }
  }
  for(const k of Object.keys(win)){
    if(SKIP.indexOf(k)!==-1)continue;
    try{const v=win[k];if(v&&typeof v==="object")scan(v,k,0);}catch(e){}
  }
  return bestScore>=2?best:null;
}

/* ═══ NORMALISATION ═══ */
const nb=function(s){return String(s==null?"":s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim();};
function pick(o,names){
  for(const k of Object.keys(o)){
    const nk=nb(k);
    for(const n of names){if(nk===n||nk.indexOf(n)!==-1)return o[k];}
  }
  return undefined;
}
function toArr(v){
  if(v==null)return[];
  if(Array.isArray(v))return v.filter(Boolean).map(String);
  return String(v).split(/[,;/|]+/).map(function(s){return s.trim();}).filter(Boolean);
}
function parseYears(r){
  let y1=pick(r,["y1","yearstart","andebut","start","debut","anneedebut"]);
  let y2=pick(r,["y2","yearend","anfin","end","fin","anneefin"]);
  const prod=pick(r,["production","years","annees","prod","periode"]);
  if((!y1||!y2)&&typeof prod==="string"){
    const m=prod.match(/(\d{4})\D{1,4}(\d{4})/);
    if(m){y1=y1||+m[1];y2=y2||+m[2];}
    else{const u=prod.match(/(\d{4})/);if(u){y1=y1||+u[1];y2=y2||+u[1];}}
  }
  y1=+y1||2005;y2=+y2||2027;
  y1=Math.max(2005,Math.min(2027,y1));y2=Math.max(y1,Math.min(2027,y2));
  return[y1,y2];
}
function mapEnergy(v){
  const s=nb(v);
  if(s==="e"||s.indexOf("essence")!==-1||s.indexOf("petrol")!==-1)return"Essence";
  if(s==="d"||s.indexOf("diesel")!==-1)return"Diesel";
  if(s==="p"||s.indexOf("phev")!==-1||s.indexOf("recharge")!==-1)return"PHEV";
  if(s==="h"||s.indexOf("hybr")!==-1||s.indexOf("hev")!==-1)return"Hybride";
  if(s==="v"||s.indexOf("elect")!==-1||s==="ev"||s==="bev")return"Électrique";
  if(s==="g"||s.indexOf("gpl")!==-1||s.indexOf("gnv")!==-1)return"GPL";
  return v?String(v):"Essence";
}
function mapType(t){t=nb(t);
  if(t.indexOf("rappel")!==-1||t==="recall")return"recall";
  if(t.indexOf("campagne")!==-1||t==="campaign")return"campaign";
  if(t.indexOf("tsb")!==-1||t.indexOf("bulletin")!==-1)return"tsb";
  return"known";}
function mapSev(s){s=nb(s);
  if(s.indexOf("crit")!==-1)return"critical";
  if(s.indexOf("elev")!==-1||s==="high")return"high";
  if(s.indexOf("moy")!==-1||s==="medium")return"medium";
  if(s==="info")return"info";
  return"high";}
function collectArrays(obj,depth,out){
  depth=depth||0;out=out||[];
  if(!obj||typeof obj!=="object"||depth>2)return out;
  for(const k of Object.keys(obj)){
    if(SKIP.indexOf(k)!==-1)continue;
    const v=obj[k];
    if(Array.isArray(v)&&v.length&&v.some(function(x){return x&&typeof x==="object";}))out.push(v);
    else if(v&&typeof v==="object"&&!Array.isArray(v))collectArrays(v,depth+1,out);
  }
  return out;
}
function normalize(raw){
  const out={brands:[],models:[],engines:[],faults:[],revisions:[]};
  const arrays=collectArrays(raw);
  const se=new Set(),sf=new Set(),sb=new Set(),sm=new Set();
  arrays.forEach(function(arr){
    arr.forEach(function(r){
      if(!r||typeof r!=="object")return;
      const organe=pick(r,["organe"]);
      if(organe&&pick(r,["newkm","nouveaukm","newmonths"])!==undefined){
        out.revisions.push({brands:toArr(pick(r,["brands","marques"])),family:String(pick(r,["family","famille","code"])||""),
          organe:String(organe),oldKm:+pick(r,["oldkm","ancienkm"])||0,newKm:+pick(r,["newkm"])||0,
          oldMonths:+pick(r,["oldmonths","ancienmois"])||0,newMonths:+pick(r,["newmonths"])||0,
          source:String(pick(r,["source"])||"Import projet"),motif:String(pick(r,["motif","raison"])||"Intervalle révisé")});
        return;
      }
      const title=pick(r,["titre","title"]);
      const sym=pick(r,["symptom","sympt","description","details"]);
      if(title&&(sym!==undefined||pick(r,["dtc","nature","severite","severity"])!==undefined)){
        const key=nb(title)+"|"+mapType(pick(r,["nature","type"]));
        if(sf.has(key))return;sf.add(key);
        const yrs=parseYears(r);
        const steps=pick(r,["steps","protocole","protocol","controles"]);
        out.faults.push({id:"ext-"+Math.random().toString(36).slice(2,10),
          title:String(title),type:mapType(pick(r,["nature","type"])),
          severity:mapSev(pick(r,["severite","severity","criticite"])),
          yearStart:yrs[0],yearEnd:yrs[1],
          brands:toArr(pick(r,["brands","marques"])),
          engineCodes:toArr(pick(r,["enginecodes","codesmoteur","famille","codes"])),
          models:toArr(pick(r,["models","modeles"])),
          symptoms:String(sym||""),causes:toArr(pick(r,["causes"])),
          steps:Array.isArray(steps)?steps.map(String):(steps?String(steps).split(/\n|·|;/).filter(Boolean):[]),
          dtcs:toArr(pick(r,["dtcs","dtc"])).map(function(d){return d.toUpperCase();}),
          organs:toArr(pick(r,["organs","organes"])),
          sources:toArr(pick(r,["sources","source"])),
          interval:String(pick(r,["interval","echeance"])||"")});
        return;
      }
      const brand=pick(r,["marque","brand","make"]);
      const model=pick(r,["modele","model"]);
      const power=parseFloat(String(pick(r,["puissance","power","ch","hp"])||"").replace(/[^\d.]/g,""));
      if(brand&&(model||power)){
        const yrs=parseYears(r);
        const code=String(pick(r,["codemoteur","enginecode","code","famille"])||"");
        const p=Math.round(power)||0;
        const key=nb(brand)+"|"+nb(model)+"|"+nb(code)+"|"+p+"|"+yrs[0];
        if(se.has(key))return;se.add(key);
        out.engines.push({brand:String(brand),model:String(model||""),y1:yrs[0],y2:yrs[1],
          displacement:String(pick(r,["cylindree","displacement","label","libelle","type"])||""),
          capacity:+pick(r,["cm3","cc","kwh","capacity"])||0,
          power:p,kw:+pick(r,["kw"])||Math.round(p*0.7355),
          code:code,energy:mapEnergy(pick(r,["energie","energy","carburant"]))});
        if(!sb.has(nb(brand))){sb.add(nb(brand));out.brands.push({name:String(brand),origin:String(pick(r,["origine","origin"])||"EU"});}
        const mk=nb(brand)+"|"+nb(model);
        if(model&&!sm.has(mk)){sm.add(mk);out.models.push({brand:String(brand),name:String(model)});}
      }
    });
  });
  const br=pick(raw,["brands","marques"]);
  if(Array.isArray(br))br.forEach(function(b){
    const name=typeof b==="string"?b:(b&&(b.name||b.nom));
    if(name&&!sb.has(nb(name))){sb.add(nb(name));out.brands.push({name:name,origin:(typeof b==="object"&&(b.origin||b.origine))||"EU"});}
  });
  return out;
}

/* ═══ FUSION INDEXÉE O(n) ═══ */
function buildIndex(base){
  return{
    b:new Set(base.brands.map(function(x){return nb(x.name);})),
    m:new Set(base.models.map(function(x){return nb(x.brand)+"|"+nb(x.name);})),
    e:new Set(base.engines.map(function(x){return nb(x.brand)+"|"+nb(x.model)+"|"+nb(x.code)+"|"+(+x.power||0)+"|"+(+x.y1||0);})),
    f:new Set(base.faults.map(function(x){return nb(x.title)+"|"+(x.type||"known");})),
    r:new Set((base.revisions||[]).map(function(x){return nb(x.organe)+"|"+nb(x.family);}))
  };
}
function mergeInto(target,src,idx){
  const st={brands:0,models:0,engines:0,faults:0,revisions:0};
  src.brands.forEach(function(b){const k=nb(b.name);if(k&&!idx.b.has(k)){idx.b.add(k);target.brands.push(b);st.brands++;}});
  src.models.forEach(function(m){const k=nb(m.brand)+"|"+nb(m.name);if(m.name&&!idx.m.has(k)){idx.m.add(k);target.models.push(m);st.models++;}});
  src.engines.forEach(function(e){
    if(!e.model)return;
    const k=nb(e.brand)+"|"+nb(e.model)+"|"+nb(e.code)+"|"+(+e.power||0)+"|"+(+e.y1||0);
    if(!idx.e.has(k)){idx.e.add(k);e.id=target.engines.length;target.engines.push(e);st.engines++;}
  });
  src.faults.forEach(function(f){const k=nb(f.title)+"|"+(f.type||"known");if(!idx.f.has(k)){idx.f.add(k);target.faults.push(f);st.faults++;}});
  src.revisions.forEach(function(r){const k=nb(r.organe)+"|"+nb(r.family);if(!idx.r.has(k)){idx.r.add(k);target.revisions.push(r);st.revisions++;}});
  return st;
}

/* ═══ ACTION PRINCIPALE ═══ */
window.runManualProjectSync=async function(auto){
  if(!(window.isAdmin&&window.isAdmin())){
    if(window.requestAdminReauth){
      log("Session admin à confirmer — la mise à jour repart automatiquement après validation.",true);
      window.requestAdminReauth(function(){window.runManualProjectSync(auto);});
    }else KEVUI.toast("Session admin requise.","warn");
    return;
  }
  if(syncRunning){log("Mise à jour déjà en cours…",true);return;}
  syncRunning=true;
  const btn=document.getElementById("btnManualSync");
  const label=btn?btn.textContent:"";
  if(btn){btn.disabled=true;btn.textContent="⏳ Intégration en cours…";}
  const logEl=document.getElementById("syncLog");if(logEl)logEl.textContent="";
  progress(2);
  const t0=Date.now();
  log("═══ MISE À JOUR MANUELLE MASSIVE v2.2 ═══");
  log("Moteur de stockage : "+(KEVStore.mode==="idb"?"IndexedDB compressé":"localStorage")+" · quota "+KEVStore.fmtBytes(KEVStore.stats().quota));

  const base=window.getAppData();
  const before=KEVStore.counts(base);
  const snap=await KEVStore.makeSnapshot(true);
  if(snap.ok)log("Snapshot de sécurité créé ✔ (restauration possible)");
  else log("Snapshot non créé : "+snap.error,true);

  const idx=buildIndex(base);
  const total={brands:0,models:0,engines:0,faults:0,revisions:0};
  let okSources=0;

  try{
    for(let i=0;i<PROJECT_SOURCES.length;i++){
      const src=PROJECT_SOURCES[i];
      log("── "+src.name+" ──");
      let candidates=src.files.slice();
      try{
        const html=await fetchText(src.base,9000);
        const re=/<script[^>]+src=["']([^"']+)["']/gi;let m;
        while((m=re.exec(html))){if(/data|base|catalog|db|mega|panne|fiche/i.test(m[1]))candidates.push(m[1]);}
        log("Page projet accessible ✔");
      }catch(e){log("Page projet injoignable ("+e.message+") — fichiers directs tentés",true);}
      candidates=[...new Set(candidates)];
      let integrated=0;const sigs=new Set();
      for(const file of candidates.slice(0,12)){
        let url;try{url=new URL(file,src.base).href;}catch(e){continue;}
        try{
          const text=await fetchText(url);
          const sig=text.length+"|"+text.slice(0,80);
          if(sigs.has(sig))continue;sigs.add(sig);
          let raw=null,labelSrc="";
          if(/\.json(\?|$)/i.test(url)){try{raw=JSON.parse(text);labelSrc="JSON";}catch(e){continue;}}
          else{const ext=extractBase(text);if(ext){raw=ext.data;labelSrc="window."+ext.key;}}
          if(!raw)continue;
          const n=normalize(raw);
          if(!n.engines.length&&!n.faults.length&&!n.brands.length)continue;
          const st=mergeInto(base,n,idx);
          Object.keys(total).forEach(function(k){total[k]+=st[k];});
          integrated++;
          log(file+" ("+labelSrc+") → +"+st.brands+" marques · +"+st.models+" modèles · +"+st.engines+" motorisations · +"+st.faults+" fiches");
        }catch(e){}
      }
      if(integrated){okSources++;log(integrated+" base(s) intégrée(s) ✔");}
      else log("Aucune base exploitable sur ce projet",true);
      progress(Math.round(5+((i+1)/PROJECT_SOURCES.length)*75));
    }

    progress(84);log("Écriture compressée de la base fusionnée…");
    const res=await window.saveAppData(base,{snapshot:false});
    progress(96);
    const after=KEVStore.counts(base);
    const added=total.engines+total.faults+total.brands+total.models+total.revisions;

    if(res.ok){
      const s=KEVStore.stats();
      log("Écriture réussie ✔ "+KEVStore.fmtBytes(res.bytes)+" en "+res.ms+" ms ("+(res.fmt==="gz"?"gzip":"brut")+")");
      if(res.compacted)log("Compaction automatique appliquée pendant l'écriture",true);
      if(added){
        const palier=window.incrementPalier();
        try{
          localStorage.setItem("kevf_last_update",Date.now().toString());
          localStorage.setItem("kevf_broadcast",Date.now().toString());
          localStorage.setItem("kevf_broadcast_palier",String(palier));
        }catch(e){}
        log("Palier "+palier+" · diffusion automatique aux tiers ✔");
      }
      log("═══ BILAN ═══");
      log("Sources intégrées : "+okSources+"/3 · durée "+((Date.now()-t0)/1000).toFixed(1)+" s");
      log("Ajouts : +"+total.brands+" marques · +"+total.models+" modèles · +"+total.engines+" motorisations · +"+total.faults+" fiches · +"+total.revisions+" révisions");
      log("Base : "+before.engines+" → "+after.engines+" motorisations · "+before.faults+" → "+after.faults+" fiches");
      log("Disque : "+KEVStore.fmtBytes(s.bytesStored)+(s.ratio>0?" (−"+s.ratio+"% compressé)":"")+" · quota "+(s.quota?KEVStore.fmtBytes(s.quota):"n/d"));
      KEVUI.toast(added?("Mise à jour ✔ +"+total.engines+" motorisations · +"+total.faults+" fiches"):"Mise à jour terminée — base déjà à jour","ok",
        added?[{label:"📤 Exporter",fn:function(){window.downloadBase();}}]:null,7000);
    }else{
      log("Écriture disque impossible : "+res.error,true);
      log("Les données fusionnées restent ACTIVES en mémoire — exportez pour les conserver.",true);
      KEVUI.toast("Base fusionnée en mémoire ("+after.engines+" motorisations) mais non écrite sur disque.","error",[
        {label:"📤 Exporter",fn:function(){window.downloadBase();}},
        {label:"🧮 Compacter",fn:function(){window.runCompact();}},
        {label:"↻ Réessayer",fn:function(){window.saveAppData(base,{}).then(function(r){if(r.ok)KEVUI.toast("Écriture réussie ✔","ok");});}}
      ],0);
    }
    if(window.refreshAdminUI)window.refreshAdminUI();
    if(window.refreshStoragePanel)window.refreshStoragePanel();
    if(window.refreshStats)window.refreshStats();
  }catch(err){
    log("Erreur inattendue : "+err.message,true);
    KEVUI.toast("Erreur pendant la mise à jour : "+err.message,"error");
  }finally{
    syncRunning=false;
    if(btn){btn.disabled=false;btn.textContent=label;}
    progress(100);
    setTimeout(function(){progress(0);},1600);
  }
};

/* ═══ IMPORT / EXPORT ═══ */
window.importJSONFile=function(file){
  if(!(window.isAdmin&&window.isAdmin())){
    if(window.requestAdminReauth){window.requestAdminReauth(function(){window.importJSONFile(file);});return;}
    KEVUI.toast("Réservé à l'administrateur","warn");return;
  }
  if(file.size>60*1024*1024){KEVUI.toast("Fichier trop volumineux (max 60 Mo)","error");return;}
  const t=KEVUI.toast("Lecture du fichier "+KEVStore.fmtBytes(file.size)+"…","load",null,0);
  const reader=new FileReader();
  reader.onload=async function(e){
    try{
      const raw=JSON.parse(e.target.result);
      const n=normalize(raw);
      const base=window.getAppData();
      const idx=buildIndex(base);
      await KEVStore.makeSnapshot(true);
      const st=mergeInto(base,n,idx);
      const res=await window.saveAppData(base,{});
      t.close();
      const added=st.brands+st.models+st.engines+st.faults+st.revisions;
      log("Import "+file.name+" : +"+st.brands+" marques · +"+st.models+" modèles · +"+st.engines+" motorisations · +"+st.faults+" fiches");
      if(res.ok){
        window.incrementPalier();
        try{localStorage.setItem("kevf_last_update",Date.now().toString());}catch(x){}
        KEVUI.toast(added?("Import fusionné ✔ +"+st.engines+" motorisations · +"+st.faults+" fiches"):"Import traité — aucun doublon ajouté","ok",null,6000);
      }else{
        KEVUI.toast("Import actif en mémoire, écriture disque impossible.","error",[
          {label:"📤 Exporter",fn:function(){window.downloadBase();}},
          {label:"🧮 Compacter",fn:function(){window.runCompact();}}
        ],0);
      }
      if(window.refreshAdminUI)window.refreshAdminUI();
      if(window.refreshStoragePanel)window.refreshStoragePanel();
    }catch(err){t.close();KEVUI.toast("JSON invalide : "+err.message,"error");}
  };
  reader.onerror=function(){t.close();KEVUI.toast("Lecture du fichier impossible","error");};
  reader.readAsText(file);
};
window.exportFullBase=function(){
  if(!(window.isAdmin&&window.isAdmin())){
    if(window.requestAdminReauth){window.requestAdminReauth(function(){window.exportFullBase();});return;}
  }
  window.downloadBase();
};
})();
