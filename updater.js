/* ═══════════════════════════════════════════════════════════════
   KEV FUSION 2026 — MODULE DE MISE À JOUR MANUELLE MASSIVE
   Réintègre les bases actualisées des 3 APK sources + import JSON
   ═══════════════════════════════════════════════════════════════ */
(function(){
"use strict";

const PROJECT_SOURCES=[
 {name:"v3-fusion-techdiag-maintenance",base:"https://expertkevin06-cell.github.io/v3-fusion-techdiag-maintenance/",
  files:["data.js","js/data.js","database.js","db.js","base.js","catalogue.js"]},
 {name:"V2newprojet2026 (MECADATA)",base:"https://expertkevin06-cell.github.io/V2newprojet2026/",
  files:["data.js","js/data.js","database.js","db.js","base.js","mega-base.js","app-data.js"]},
 {name:"auto-diagnostic",base:"https://expertkevin06-cell.github.io/auto-diagnostic/",
  files:["data.js","js/data.js","database.js","db.js","base.js","assets/data.js"]}
];

function log(msg,cls){
  const el=document.getElementById("syncLog");
  const line=(cls?"":"✓ ")+msg;
  if(el){el.textContent+=line+"\n";el.scrollTop=el.scrollHeight;}
  console.log("[UPDATER] "+msg);
}
function progress(p){const el=document.getElementById("syncProgress");if(el)el.style.width=p+"%";}

/* Capture toute base globale exposée par un data.js distant (KFD, KEV_FUSION_DATA, etc.) */
function extractBase(code){
  const fakeWin={};
  try{
    const fn=new Function("window","self","globalThis","document","localStorage",
      code+"\n;return window;");
    fn(fakeWin,fakeWin,fakeWin,{addEventListener(){},getElementById(){return null},querySelector(){return null},createElement(){return{style:{},classList:{add(){},remove(){}}}},documentElement:{style:{setProperty(){}}}},
       {getItem(){return null},setItem(){},removeItem(){}});
  }catch(e){/* le code peut référencer le DOM : on capture quand même window.* */}
  for(const k of Object.keys(fakeWin)){
    const v=fakeWin[k];
    if(v&&typeof v==="object"&&!Array.isArray(v)){
      if(v.brands||v.models||v.engines||v.faults||v.catalogue||v.motorisations||v.fiches||v.pannes)return{key:k,data:v};
    }
  }
  return null;
}

/* Normalise les schémas hétérogènes des 3 projets vers le schéma KEV_FUSION_DATA */
function normalize(raw){
  const out={brands:[],models:[],engines:[],faults:[],revisions:[]};
  const g=(o,keys)=>{for(const k of keys){if(o[k]!==undefined)return o[k];}return undefined;};

  /* Catalogue motorisations (v3 = tableau catalogue) */
  const cat=g(raw,["engines","motorisations","catalogue","catalog","motors"])||[];
  if(Array.isArray(cat)){
    cat.forEach(r=>{
      const brand=g(r,["brand","marque","b"]);if(!brand)return;
      const model=g(r,["model","modele","modèle","m"])||"";
      const prod=g(r,["production","years","annees","prod"])||"";
      let y1=g(r,["y1","yearStart","anDebut","start"]),y2=g(r,["y2","yearEnd","anFin","end"]);
      if(!y1&&typeof prod==="string"){const m=prod.match(/(\d{4})\D+(\d{4})/);if(m){y1=+m[1];y2=+m[2];}}
      y1=y1||2005;y2=y2||2027;
      const power=+(g(r,["power","ch","puissance","hp"])||0);
      out.engines.push({brand,model,y1,y2,
        displacement:g(r,["displacement","cylindree","cylindrée","label","libelle","d"])||"",
        capacity:+(g(r,["capacity","cm3","cc","kwh"])||0),
        power,kw:+(g(r,["kw"])||Math.round(power*0.7355)),
        code:g(r,["code","engineCode","codeMoteur","famille"])||"",
        energy:g(r,["energy","energie","énergie","e"])||"Essence"});
      if(!out.brands.find(b=>b.name===brand))out.brands.push({name:brand,origin:g(r,["origin","origine"])||"EU"});
      if(model&&!out.models.find(m=>m.brand===brand&&m.name===model))out.models.push({brand,name:model});
    });
  }
  /* Marques / modèles séparés */
  (g(raw,["brands","marques"])||[]).forEach(b=>{
    const name=typeof b==="string"?b:b.name||b.nom;if(name&&!out.brands.find(x=>x.name===name))
      out.brands.push({name,origin:(typeof b==="object"&&(b.origin||b.origine))||"EU"});
  });
  (g(raw,["models","modeles","modèles"])||[]).forEach(m=>{
    if(typeof m==="object"&&m.brand&&m.name&&!out.models.find(x=>x.brand===m.brand&&x.name===m.name))
      out.models.push({brand:m.brand,name:m.name});
  });
  /* Fiches pannes / rappels / TSB */
  const fiches=[].concat(g(raw,["faults","fiches","pannes","faultsBase","fichesExpert"])||[]);
  fiches.forEach(f=>{
    if(!f||typeof f!=="object")return;
    const title=g(f,["title","titre","t"]);if(!title)return;
    out.faults.push({
      id:"ext-"+Math.random().toString(36).slice(2,9),
      title,type:mapType(g(f,["type","nature","n"])||"known"),
      severity:mapSev(g(f,["severity","severite","sévérité","s"])||"high"),
      yearStart:+(g(f,["yearStart","anDebut","y1","a"])||2005),
      yearEnd:+(g(f,["yearEnd","anFin","y2","b"])||2027),
      brands:g(f,["brands","marques","br"])||[],
      engineCodes:g(f,["engineCodes","codes","famille","en"])||[],
      models:g(f,["models","modeles","mo"])||[],
      symptoms:g(f,["symptoms","symptomes","symptômes","sy"])||"",
      causes:g(f,["causes","ca"])||[],
      steps:g(f,["steps","protocole","protocol","controles","st"])||[],
      dtcs:g(f,["dtcs","dtc","dt"])||[],
      organs:g(f,["organs","organes","or"])||[],
      sources:g(f,["sources","source","so"])||[],
      interval:g(f,["interval","echeance","km"])||"",domains:[]});
  });
  (g(raw,["revisions","rev"])||[]).forEach(r=>{if(r&&r.organe)out.revisions.push(r);});
  return out;
}
function mapType(t){t=String(t).toLowerCase();
  if(t.includes("rappel")||t==="recall")return"recall";
  if(t.includes("campagne")||t==="campaign")return"campaign";
  if(t.includes("tsb")||t.includes("bulletin"))return"tsb";return"known";}
function mapSev(s){s=String(s).toLowerCase();
  if(s.includes("crit"))return"critical";
  if(s.includes("élev")||s.includes("elev")||s==="high")return"high";
  if(s.includes("moy")||s==="medium")return"medium";return s==="info"?"info":"high";}

/* Fusion sans doublon dans la base courante */
function mergeInto(target,src){
  const stats={brands:0,models:0,engines:0,faults:0,revisions:0};
  src.brands.forEach(b=>{if(!target.brands.find(x=>x.name===b.name)){target.brands.push(b);stats.brands++;}});
  src.models.forEach(m=>{if(!target.models.find(x=>x.brand===m.brand&&x.name===m.name)){target.models.push(m);stats.models++;}});
  src.engines.forEach(e=>{
    const dup=target.engines.find(x=>x.brand===e.brand&&x.model===e.model&&x.code===e.code&&x.power===e.power&&x.y1===e.y1);
    if(!dup){e.id=target.engines.length;target.engines.push(e);stats.engines++;}});
  src.faults.forEach(f=>{
    const dup=target.faults.find(x=>x.title===f.title&&x.type===f.type);
    if(!dup){target.faults.push(f);stats.faults++;}});
  (src.revisions||[]).forEach(r=>{
    const dup=target.revisions.find(x=>x.organe===r.organe&&x.family===r.family);
    if(!dup){target.revisions.push(r);stats.revisions++;}});
  return stats;
}

/* ── ACTION PRINCIPALE : bouton "Mise à jour manuelle — Réintégrer les bases" ── */
window.runManualProjectSync=async function(){
  if(!window.isAdmin||!isAdmin()){alert("Réservé à l'administrateur");return;}
  const logEl=document.getElementById("syncLog");if(logEl)logEl.textContent="";
  progress(0);
  log("═══ MISE À JOUR MANUELLE MASSIVE ═══");
  log("Réintégration des bases des 3 projets sources…");
  const base=window.getAppData();
  const before={b:base.brands.length,m:base.models.length,e:base.engines.length,f:base.faults.length};
  let total={brands:0,models:0,engines:0,faults:0,revisions:0};
  let okSources=0;

  for(let i=0;i<PROJECT_SOURCES.length;i++){
    const src=PROJECT_SOURCES[i];
    log("── "+src.name+" ──");
    let found=false;
    for(const file of src.files){
      try{
        const res=await fetch(src.base+file,{cache:"no-store"});
        if(!res.ok)continue;
        const code=await res.text();
        const ext=extractBase(code);
        if(ext){
          log("Base détectée : "+file+" (window."+ext.key+")");
          const norm=normalize(ext.data);
          const st=mergeInto(base,norm);
          Object.keys(total).forEach(k=>total[k]+=st[k]);
          log("+"+st.brands+" marques · +"+st.models+" modèles · +"+st.engines+" motorisations · +"+st.faults+" fiches");
          found=true;okSources++;break;
        }
      }catch(e){/* fichier absent ou CORS : on essaie le suivant */}
    }
    if(!found)log("⚠ Aucune base exploitable trouvée (hors ligne ou fichiers renommés) — import JSON manuel disponible",true);
    progress(Math.round(((i+1)/PROJECT_SOURCES.length)*100));
  }

  window.saveAppData(base);
  const palier=window.incrementPalier();
  localStorage.setItem("kevf_last_update",Date.now().toString());
  log("═══ BILAN ═══");
  log("Sources intégrées : "+okSources+"/3");
  log("Ajouts : +"+total.brands+" marques · +"+total.models+" modèles · +"+total.engines+" motorisations · +"+total.faults+" fiches · +"+total.revisions+" révisions");
  log("Base finale : "+base.brands.length+" marques · "+base.models.length+" modèles · "+base.engines.length+" motorisations · "+base.faults.length+" fiches");
  log("Palier "+palier+" · prêt pour diffusion aux tiers");
  if(window.refreshAdminUI)refreshAdminUI();
  if(window.refreshStats)refreshStats();
  alert("Mise à jour manuelle terminée.\n+"+total.engines+" motorisations · +"+total.faults+" fiches intégrées.\nPalier "+palier);
};

/* Import JSON fichier (fusion sans doublon) */
window.importJSONFile=function(file){
  const reader=new FileReader();
  reader.onload=e=>{
    try{
      const raw=JSON.parse(e.target.result);
      const norm=normalize(raw);
      const base=window.getAppData();
      const st=mergeInto(base,norm);
      window.saveAppData(base);window.incrementPalier();
      localStorage.setItem("kevf_last_update",Date.now().toString());
      log("Import fichier : +"+st.brands+" marques · +"+st.models+" modèles · +"+st.engines+" motorisations · +"+st.faults+" fiches");
      if(window.refreshAdminUI)refreshAdminUI();if(window.refreshStats)refreshStats();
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
