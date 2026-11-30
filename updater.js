/* ═══════════════════════════════════════════════════════════════
   KEV FUSION 2026 v2.1 — MISE À JOUR MANUELLE MASSIVE
   Correctif : plus de blocage admin · extraction sandbox robuste
   Réintègre les bases des 3 projets + import JSON, sans doublon.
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
  ms=ms||12000;
  const ctrl=new AbortController();
  const t=setTimeout(function(){ctrl.abort();},ms);
  try{
    const sep=url.indexOf("?")===-1?"?":"&";
    const r=await fetch(url+sep+"kev="+Date.now(),{cache:"no-store",signal:ctrl.signal});
    if(!r.ok)throw new Error("HTTP "+r.status);
    return await r.text();
  }finally{clearTimeout(t);}
}

/* ═══ SANDBOX : exécute un data.js distant sans toucher l'app ═══ */
function makeSandbox(){
  const listeners={};
  function elStub(){
    return {style:{setProperty:function(){}},classList:{add:function(){},remove:function(){},toggle:function(){},contains:function(){return false;}},
      dataset:{},children:[],value:"",textContent:"",innerHTML:"",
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
    innerWidth:1280,innerHeight:800,devicePixelRatio:1,
    performance:{now:function(){return 0;}},
    CustomEvent:function(){},Event:function(){},
    MutationObserver:function(){this.observe=function(){};},
    IntersectionObserver:function(){this.observe=function(){};},
    URL:{createObjectURL:function(){return"";},revokeObjectURL:function(){}},
    history:{pushState:function(){},replaceState:function(){}},
    close:function(){},open:function(){},scrollTo:function(){},
    getComputedStyle:function(){return{getPropertyValue:function(){return"";}};},
    caches:{keys:function(){return Promise.resolve([]);},open:function(){return Promise.resolve({addAll:function(){return Promise.resolve();}});},delete:function(){return Promise.resolve();}}};
  win.window=win;win.self=win;win.globalThis=win;win.top=win;win.parent=win;
  return {win:win,listeners:listeners};
}
const SKIP_KEYS=["window","self","globalThis","top","parent","document","navigator","location","localStorage","sessionStorage","console","performance","history","caches","crypto","URL"];

function scoreBase(o){
  let s=0;
  for(const k of Object.keys(o)){
    const v=o[k];
    if(!Array.isArray(v)||!v.length)continue;
    const objs=v.slice(0,6).filter(function(x){return x&&typeof x==="object";});
    if(objs.length){
      const keys=new Set();objs.forEach(function(x){Object.keys(x).forEach(function(k){keys.add(k.toLowerCase());});});
      const has=function(){const ns=arguments;return [...keys].some(function(k){return [...ns].some(function(n){return k.indexOf(n)!==-1;});});};
      if(has("marque","brand","make")&&has("modele","model","modèle"))s+=3;
      if(has("puissance","power","ch","kw"))s+=2;
      if(has("titre","title")&&has("symptom","sympt","description"))s+=3;
      if(has("dtc"))s+=1;
      if(has("production","annee","année","year"))s+=1;
    }
  }
  if(o.brands||o.marques)s+=1;
  if(o.faults||o.fiches||o.pannes)s+=1;
  return s;
}
function extractBase(code){
  const sb=makeSandbox();const win=sb.win;
  try{
    new Function("window","self","globalThis","document","navigator","location","localStorage","sessionStorage","console","setTimeout","setInterval","requestAnimationFrame","fetch","alert",code)
      (win,win,win,win.document,win.navigator,win.location,win.localStorage,win.sessionStorage,win.console,win.setTimeout,win.setInterval,win.requestAnimationFrame,win.fetch,win.alert);
  }catch(e){/* données déjà assignées avant l'erreur : on continue */}
  ["DOMContentLoaded","load"].forEach(function(t){
    (sb.listeners[t]||[]).forEach(function(f){try{f({type:t,target:win.document});}catch(e){}});
  });
  let best=null,bestScore=0;
  function scan(obj,path,depth){
    if(!obj||typeof obj!=="object"||depth>2)return;
    const sc=scoreBase(obj);
    if(sc>bestScore){bestScore=sc;best={key:path,data:obj};}
    if(depth<2)for(const k of Object.keys(obj)){
      if(SKIP_KEYS.indexOf(k)!==-1)continue;
      try{const v=obj[k];if(v&&typeof v==="object")scan(v,path+"."+k,depth+1);}catch(e){}
    }
  }
  for(const k of Object.keys(win)){
    if(SKIP_KEYS.indexOf(k)!==-1)continue;
    try{const v=win[k];if(v&&typeof v==="object")scan(v,k,0);}catch(e){}
  }
  return bestScore>=2?best:null;
}

/* ═══ NORMALISATION permissive (schémas hétérogènes des 3 projets) ═══ */
const norm=function(s){return String(s==null?"":s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");};
function pick(o,names){
  for(const k of Object.keys(o)){
    const nk=norm(k);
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
  return [y1,y2];
}
function mapEnergy(v){
  const s=norm(v);
  if(s==="e"||s.indexOf("essence")!==-1||s.indexOf("petrol")!==-1)return"Essence";
  if(s==="d"||s.indexOf("diesel")!==-1)return"Diesel";
  if(s==="p"||s.indexOf("phev")!==-1||s.indexOf("recharge")!==-1)return"PHEV";
  if(s==="h"||s.indexOf("hybr")!==-1||s.indexOf("hev")!==-1)return"Hybride";
  if(s==="v"||s.indexOf("elect")!==-1||s.indexOf("élect")!==-1||s==="ev"||s==="bev")return"Électrique";
  if(s==="g"||s.indexOf("gpl")!==-1||s.indexOf("gnv")!==-1)return"GPL";
  return v?String(v):"Essence";
}
function mapType(t){t=norm(t);
  if(t.indexOf("rappel")!==-1||t==="recall")return"recall";
  if(t.indexOf("campagne")!==-1||t==="campaign")return"campaign";
  if(t.indexOf("tsb")!==-1||t.indexOf("bulletin")!==-1)return"tsb";
  return"known";}
function mapSev(s){s=norm(s);
  if(s.indexOf("crit")!==-1)return"critical";
  if(s.indexOf("elev")!==-1||s==="high")return"high";
  if(s.indexOf("moy")!==-1||s==="medium")return"medium";
  if(s==="info")return"info";
  return"high";}

function collectArrays(obj,depth,out){
  depth=depth||0;out=out||[];
  if(!obj||typeof obj!=="object"||depth>2)return out;
  for(const k of Object.keys(obj)){
    if(SKIP_KEYS.indexOf(k)!==-1)continue;
    const v=obj[k];
    if(Array.isArray(v)&&v.length&&v.some(function(x){return x&&typeof x==="object";}))out.push(v);
    else if(v&&typeof v==="object"&&!Array.isArray(v))collectArrays(v,depth+1,out);
  }
  return out;
}
function normalize(raw){
  const out={brands:[],models:[],engines:[],faults:[],revisions:[]};
  const arrays=collectArrays(raw);
  const seenEng=new Set(),seenFault=new Set();
  arrays.forEach(function(arr){
    arr.forEach(function(r){
      if(!r||typeof r!=="object")return;
      /* Révisions */
      const organe=pick(r,["organe"]);
      if(organe&&(pick(r,["newkm","nouveaukm","newmonths"])!==undefined)){
        out.revisions.push({brands:toArr(pick(r,["brands","marques"])),family:String(pick(r,["family","famille","code"])||""),
          organe:String(organe),oldKm:+pick(r,["oldkm","ancienkm"])||0,newKm:+pick(r,["newkm"])||0,
          oldMonths:+pick(r,["oldmonths","ancienmois"])||0,newMonths:+pick(r,["newmonths"])||0,
          source:String(pick(r,["source"])||"Import projet"),motif:String(pick(r,["motif","raison"])||"Intervalle révisé")});
        return;
      }
      /* Fiches */
      const title=pick(r,["titre","title"]);
      const sym=pick(r,["symptom","sympt","description","details"]);
      if(title&&(sym!==undefined||pick(r,["dtc","nature","severite","severity"])!==undefined)){
        const key=norm(title)+"|"+mapType(pick(r,["nature","type"]));
        if(seenFault.has(key))return;seenFault.add(key);
        const yrs=parseYears(r);
        const steps=pick(r,["steps","protocole","protocol","controles","controles"]);
        out.faults.push({
          id:"ext-"+Math.random().toString(36).slice(2,10),
          title:String(title),type:mapType(pick(r,["nature","type"])),
          severity:mapSev(pick(r,["severite","severity","criticite"])),
          yearStart:yrs[0],yearEnd:yrs[1],
          brands:toArr(pick(r,["brands","marques"])),
          engineCodes:toArr(pick(r,["enginecodes","codesmoteur","famille","codes"])),
          models:toArr(pick(r,["models","modeles"])),
          symptoms:String(sym||""),
          causes:toArr(pick(r,["causes"])),
          steps:Array.isArray(steps)?steps.map(String):(steps?String(steps).split(/\n|·|;/).filter(Boolean):[]),
          dtcs:toArr(pick(r,["dtcs","dtc"])).map(function(d){return d.toUpperCase();}),
          organs:toArr(pick(r,["organs","organes"])),
          sources:toArr(pick(r,["sources","source"])),
          interval:String(pick(r,["interval","echeance"])||""),domains:[]});
        return;
      }
      /* Motorisations */
      const brand=pick(r,["marque","brand","make"]);
      const model=pick(r,["modele","model"]);
      const power=parseFloat(String(pick(r,["puissance","power","ch","hp"])||"").replace(/[^\d.]/g,""));
      if(brand&&(model||power)){
        const yrs=parseYears(r);
        const code=String(pick(r,["codemoteur","enginecode","code","famille"])||"");
        const p=Math.round(power)||0;
        const key=norm(brand)+"|"+norm(model)+"|"+norm(code)+"|"+p+"|"+yrs[0];
        if(seenEng.has(key))return;seenEng.add(key);
        out.engines.push({brand:String(brand),model:String(model||""),y1:yrs[0],y2:yrs[1],
          displacement:String(pick(r,["cylindree","displacement","label","libelle","type"])||""),
          capacity:+pick(r,["cm3","cc","kwh","capacity","cylindreecm3"])||0,
          power:p,kw:+pick(r,["kw"])||Math.round(p*0.7355),
          code:code,energy:mapEnergy(pick(r,["energie","energy","carburant"]))});
        if(!out.brands.find(function(b){return b.name===String(brand);}))
          out.brands.push({name:String(brand),origin:String(pick(r,["origine","origin"])||"EU")});
        if(model&&!out.models.find(function(m){return m.brand===String(brand)&&m.name===String(model);}))
          out.models.push({brand:String(brand),name:String(model)});
      }
    });
  });
  /* Marques / modèles explicites */
  const br=pick(raw,["brands","marques"]);
  if(Array.isArray(br))br.forEach(function(b){
    const name=typeof b==="string"?b:(b&&(b.name||b.nom));
    if(name&&!out.brands.find(function(x){return x.name===name;}))
      out.brands.push({name:name,origin:(typeof b==="object"&&(b.origin||b.origine))||"EU"});
  });
  return out;
}

function mergeInto(target,src){
  const st={brands:0,models:0,engines:0,faults:0,revisions:0};
  src.brands.forEach(function(b){if(!target.brands.find(function(x){return x.name===b.name;})){target.brands.push(b);st.brands++;}});
  src.models.forEach(function(m){if(m.model!==""&&!target.models.find(function(x){return x.brand===m.brand&&x.name===m.name;})){target.models.push(m);st.models++;}});
  src.engines.forEach(function(e){
    if(!e.model)return;
    const dup=target.engines.find(function(x){return x.brand===e.brand&&x.model===e.model&&x.code===e.code&&x.power===e.power&&x.y1===e.y1;});
    if(!dup){e.id=target.engines.length;target.engines.push(e);st.engines++;}
  });
  src.faults.forEach(function(f){
    const dup=target.faults.find(function(x){return norm(x.title)===norm(f.title)&&x.type===f.type;});
    if(!dup){target.faults.push(f);st.faults++;}
  });
  src.revisions.forEach(function(r){
    const dup=target.revisions.find(function(x){return x.organe===r.organe&&x.family===r.family;});
    if(!dup){target.revisions.push(r);st.revisions++;}
  });
  return st;
}

/* ═══ ACTION PRINCIPALE — sans blocage admin ═══ */
window.runManualProjectSync=async function(){
  /* Garde admin souple : si session perdue → re-auth inline puis RELAIS AUTO */
  if(!(window.isAdmin&&window.isAdmin())){
    if(window.requestAdminReauth){
      log("Session admin à confirmer — saisissez le mot de passe, la mise à jour repart automatiquement.",true);
      window.requestAdminReauth(function(){window.runManualProjectSync();});
    }else{
      alert("Session admin requise — reconnectez-vous depuis l'écran d'accueil.");
    }
    return;
  }
  if(syncRunning){log("Mise à jour déjà en cours…",true);return;}
  syncRunning=true;
  const btn=document.getElementById("btnManualSync");
  const btnLabel=btn?btn.textContent:"";
  if(btn){btn.disabled=true;btn.textContent="⏳ Intégration en cours…";}
  const logEl=document.getElementById("syncLog");if(logEl)logEl.textContent="";
  progress(0);
  log("═══ MISE À JOUR MANUELLE MASSIVE v2.1 ═══");
  log("Session admin vérifiée ✔ — réintégration des 3 projets sources");
  const base=window.getAppData();
  const total={brands:0,models:0,engines:0,faults:0,revisions:0};
  let okSources=0;

  try{
    for(let i=0;i<PROJECT_SOURCES.length;i++){
      const src=PROJECT_SOURCES[i];
      log("── "+src.name+" ──");
      /* Découverte dynamique des scripts data dans le HTML du projet */
      let candidates=src.files.slice();
      try{
        const html=await fetchText(src.base,9000);
        const re=/<script[^>]+src=["']([^"']+)["']/gi;let m;
        while((m=re.exec(html))){
          if(/data|base|catalog|db|mega|panne|fiche/i.test(m[1]))candidates.push(m[1]);
        }
        log("Page projet accessible ✔");
      }catch(e){log("Page projet injoignable ("+e.message+") — tentative fichiers directs",true);}
      candidates=[...new Set(candidates)];
      let integrated=0;const triedSig=new Set();
      for(const file of candidates.slice(0,10)){
        let url;
        try{url=new URL(file,src.base).href;}catch(e){continue;}
        try{
          const text=await fetchText(url);
          const sig=text.length+"|"+text.slice(0,80);
          if(triedSig.has(sig))continue;triedSig.add(sig);
          let raw=null,label="";
          if(/\.json(\?|$)/i.test(url)){
            try{raw=JSON.parse(text);label="JSON";}catch(e){continue;}
          }else{
            const ext=extractBase(text);
            if(ext){raw=ext.data;label="window."+ext.key;}
          }
          if(!raw)continue;
          const n=normalize(raw);
          if(!n.engines.length&&!n.faults.length&&!n.brands.length)continue;
          const st=mergeInto(base,n);
          Object.keys(total).forEach(function(k){total[k]+=st[k];});
          integrated++;
          log(file+" ("+label+") → +"+st.brands+" marques · +"+st.models+" modèles · +"+st.engines+" motorisations · +"+st.faults+" fiches");
        }catch(e){/* fichier absent : suivant */}
      }
      if(integrated){okSources++;log(integrated+" base(s) intégrée(s) depuis ce projet ✔");}
      else log("Aucune base exploitable trouvée sur ce projet (hors ligne ou fichiers renommés)",true);
      progress(Math.round(((i+1)/PROJECT_SOURCES.length)*100));
    }

    window.saveAppData(base);
    const anything=total.engines+total.faults+total.brands+total.models+total.revisions>0;
    let palier=+localStorage.getItem("kevf_palier")||0;
    if(anything){
      palier=window.incrementPalier();
      localStorage.setItem("kevf_last_update",Date.now().toString());
      localStorage.setItem("kevf_broadcast",Date.now().toString());
      localStorage.setItem("kevf_broadcast_palier",String(palier));
    }
    log("═══ BILAN ═══");
    log("Sources intégrées : "+okSources+"/3");
    log("Ajouts : +"+total.brands+" marques · +"+total.models+" modèles · +"+total.engines+" motorisations · +"+total.faults+" fiches · +"+total.revisions+" révisions");
    log("Base finale : "+base.brands.length+" marques · "+base.models.length+" modèles · "+base.engines.length+" motorisations · "+base.faults.length+" fiches");
    if(anything)log("Palier "+palier+" · diffusion automatique aux tiers à leur prochaine connexion ✔");
    else log("Aucun ajout — vérifiez la connexion 4G/5G/WiFi ou utilisez l'import JSON.",true);
    if(window.refreshAdminUI)window.refreshAdminUI();
    if(window.refreshStats)window.refreshStats();
    alert(anything
      ?("Mise à jour manuelle terminée ✔\n+"+total.engines+" motorisations · +"+total.faults+" fiches\nPalier "+palier+" — diffusé aux tiers.")
      :"Mise à jour terminée : aucun ajout.\nVérifiez la connexion réseau ou importez un JSON.");
  }catch(err){
    log("Erreur inattendue : "+err.message,true);
    alert("Erreur pendant la mise à jour : "+err.message);
  }finally{
    syncRunning=false;
    if(btn){btn.disabled=false;btn.textContent=btnLabel;}
    progress(100);
  }
};

/* ═══ IMPORT / EXPORT ═══ */
window.importJSONFile=function(file){
  if(!(window.isAdmin&&window.isAdmin())){
    if(window.requestAdminReauth){window.requestAdminReauth(function(){window.importJSONFile(file);});return;}
    alert("Réservé à l'administrateur");return;
  }
  const reader=new FileReader();
  reader.onload=function(e){
    try{
      const raw=JSON.parse(e.target.result);
      const n=normalize(raw);
      const base=window.getAppData();
      const st=mergeInto(base,n);
      window.saveAppData(base);window.incrementPalier();
      localStorage.setItem("kevf_last_update",Date.now().toString());
      log("Import fichier : +"+st.brands+" marques · +"+st.models+" modèles · +"+st.engines+" motorisations · +"+st.faults+" fiches");
      if(window.refreshAdminUI)window.refreshAdminUI();
      if(window.refreshStats)window.refreshStats();
      alert("Import fusionné sans doublon ✔");
    }catch(err){alert("JSON invalide : "+err.message);}
  };
  reader.readAsText(file);
};
window.exportFullBase=function(){
  const base=window.getAppData();
  const blob=new Blob([JSON.stringify(base,null,1)],{type:"application/json"});
  const a=document.createElement("a");
  a.href=URL.createObjectURL(blob);
  a.download="kev-fusion-2026-base-"+new Date().toISOString().slice(0,10)+".json";
  a.click();URL.revokeObjectURL(a.href);
};
})();
