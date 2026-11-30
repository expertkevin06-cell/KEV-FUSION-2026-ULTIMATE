/* ═══════════════════════════════════════════════════════════════
   KEV FUSION 2026 ULTIMATE v2.2 — Logique application
   Stockage IndexedDB compressé · écritures non bloquantes
   ═══════════════════════════════════════════════════════════════ */
"use strict";
const ADMIN_PWD="Kevin83600",TIER_PWD="expert83";
const AUTO_MS=30*24*3600*1000;
const K={session:"kevf_session",tiers:"kevf_tiers",palier:"kevf_palier",
lastUpdate:"kevf_last_update",auto:"kevf_auto_update",wp:"kevf_wallpaper",ecg:"kevf_ecg_color",
history:"kevf_history",broadcast:"kevf_broadcast"};
const BOOT="kevf_boot_alive";
let appData=null,sel={brand:null,model:null,year:null,engineId:null};

/* ═══ SESSION ═══ */
function getSession(){try{return JSON.parse(localStorage.getItem(K.session));}catch(e){return null;}}
function setSession(s){try{localStorage.setItem(K.session,JSON.stringify(s));}catch(e){}}
window.isAdmin=function(){const s=getSession();return !!(s&&s.type==="admin");};
window.openAdminSession=function(){setSession({type:"admin",ts:Date.now()});try{sessionStorage.setItem(BOOT,"1");}catch(e){}};
(function bootSession(){
  let fresh=true;
  try{fresh=sessionStorage.getItem(BOOT)!=="1";sessionStorage.setItem(BOOT,"1");}catch(e){}
  if(fresh){const s=getSession();if(s&&s.type==="admin")localStorage.removeItem(K.session);}
})();

/* ═══ DONNÉES : base embarquée immédiate, puis base stockée ═══ */
function clone(o){return JSON.parse(JSON.stringify(o));}
appData=clone(window.KEV_FUSION_DATA);

function mergeFresh(fresh,d){
  const nb=function(s){return String(s||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");};
  const sb=new Set(d.brands.map(function(b){return nb(b.name);}));
  fresh.brands.forEach(function(b){if(!sb.has(nb(b.name))){d.brands.push(b);sb.add(nb(b.name));}});
  const sm=new Set(d.models.map(function(m){return nb(m.brand)+"|"+nb(m.name);}));
  fresh.models.forEach(function(m){const k=nb(m.brand)+"|"+nb(m.name);if(!sm.has(k)){d.models.push(m);sm.add(k);}});
  const se=new Set(d.engines.map(function(e){return nb(e.brand)+"|"+nb(e.model)+"|"+nb(e.code)+"|"+e.power+"|"+e.y1;}));
  fresh.engines.forEach(function(e){const k=nb(e.brand)+"|"+nb(e.model)+"|"+nb(e.code)+"|"+e.power+"|"+e.y1;
    if(!se.has(k)){e.id=d.engines.length;d.engines.push(e);se.add(k);}});
  const sf=new Set(d.faults.map(function(f){return nb(f.title)+"|"+f.type;}));
  fresh.faults.forEach(function(f){const k=nb(f.title)+"|"+f.type;if(!sf.has(k)){d.faults.push(f);sf.add(k);}});
  (fresh.revisions||[]).forEach(function(r){
    if(!d.revisions.find(function(x){return x.organe===r.organe&&x.family===r.family;}))d.revisions.push(r);});
  d.version=fresh.version;
}

window.KEV_READY=(async function(){
  try{
    await KEVStore.init();
    const stored=await KEVStore.load();
    if(stored&&stored.brands&&stored.engines&&stored.faults){
      appData=stored;
      const fresh=window.KEV_FUSION_DATA;
      if(fresh&&fresh.version!==stored.version){
        mergeFresh(fresh,appData);
        await KEVStore.save(appData,{});
      }
    }else{
      await KEVStore.save(appData,{});
    }
    KEVStore.memory=appData;
  }catch(e){
    console.warn("[BOOT]",e);
    KEVUI.toast("Stockage avancé indisponible — base embarquée active.","warn",null,6000);
  }
  return true;
})();

window.getAppData=function(){return appData;};
window.saveAppData=function(d,opts){
  appData=d;KEVStore.memory=d;
  return KEVStore.save(d,opts||{}).then(function(res){
    refreshStats();
    if(window.refreshStoragePanel)window.refreshStoragePanel();
    return res;
  });
};
window.incrementPalier=function(){const p=(+localStorage.getItem(K.palier)||0)+1;try{localStorage.setItem(K.palier,String(p));}catch(e){}return p;};
function getTiers(){try{return JSON.parse(localStorage.getItem(K.tiers)||"[]");}catch(e){return[];}}
function saveTiers(t){try{localStorage.setItem(K.tiers,JSON.stringify(t));}catch(e){}}
window.getTiers=getTiers;window.saveTiers=saveTiers;

/* ═══ INIT UI ═══ */
document.addEventListener("DOMContentLoaded",async function(){
  purgeOnLaunch();initECG();loadWallpaper();bindStorage();
  await window.KEV_READY;
  const s=getSession();
  if(s&&s.type==="tier"){
    const t=getTiers().find(function(x){return x.name===s.name&&x.status==="approved";});
    if(t&&document.getElementById("selectBrand"))showMainApp(false);
    else if(!t)localStorage.removeItem(K.session);
  }else if(s&&s.type==="admin"&&document.getElementById("selectBrand")){
    showMainApp(true);
  }
  updateNetBadge();
  window.addEventListener("online",updateNetBadge);
  window.addEventListener("offline",updateNetBadge);
  if("serviceWorker"in navigator)navigator.serviceWorker.register("sw.js").then(function(r){r.update();}).catch(function(){});
  scheduleAuto();
  refreshStats();
  if(window.refreshStoragePanel)window.refreshStoragePanel();
});

function purgeOnLaunch(){
  ["adminPassword","tierPassword","tierName","reauthPwd"].forEach(function(id){
    const el=document.getElementById(id);
    if(el){el.value="";el.defaultValue="";el.placeholder="";}
  });
  const m=document.getElementById("cacheMsg");
  if(m)m.textContent="Cache purgé · Champs vidés · Session fraîche";
}

/* ═══ STOCKAGE : écouteurs & toasts ═══ */
function bindStorage(){
  KEVStore.on("saved",function(){refreshStats();if(window.refreshStoragePanel)window.refreshStoragePanel();});
  KEVStore.on("stats",function(){refreshStats();});
  KEVStore.on("migrated",function(){
    KEVUI.toast("Base migrée de localStorage vers IndexedDB compressé — quota libéré.","ok",null,7000);
  });
  KEVStore.on("degraded",function(d){
    KEVUI.toast("IndexedDB indisponible ("+d.reason+") — repli localStorage actif.","warn",null,8000);
  });
  KEVStore.on("compacted",function(){
    KEVUI.toast("Base compactée automatiquement pour libérer de l'espace.","info",null,6000);
  });
  KEVStore.on("error",function(err){
    if(err.code==="READ_FAIL"){
      KEVUI.toast("Lecture de la base impossible : "+err.message,"error",null,9000);
      return;
    }
    KEVUI.toast("Écriture disque impossible — vos données restent actives en mémoire.","error",[
      {label:"📤 Exporter",fn:function(){downloadBase();}},
      {label:"🧮 Compacter",fn:function(){runCompact();}},
      {label:"↻ Réessayer",fn:function(){KEVStore.save(appData,{}).then(function(r){if(r.ok)KEVUI.toast("Écriture réussie ✔","ok");});}}
    ],0);
  });
}
window.downloadBase=function(){
  const blob=KEVStore.exportBlob(false);
  const a=document.createElement("a");
  a.href=URL.createObjectURL(blob);
  a.download="kev-fusion-2026-base-"+new Date().toISOString().slice(0,10)+".json";
  a.click();setTimeout(function(){URL.revokeObjectURL(a.href);},4000);
  KEVUI.toast("Export téléchargé ✔","ok");
};
window.runCompact=async function(){
  const t=KEVUI.toast("Compaction en cours…","load",null,0);
  const r=await KEVStore.compact();
  t.close();
  if(r.ok){
    appData=KEVStore.memory;refreshStats();populateBrands();
    if(window.refreshAdminUI)window.refreshAdminUI();
    if(window.refreshStoragePanel)window.refreshStoragePanel();
    KEVUI.toast("Compaction terminée — "+KEVStore.fmtBytes(r.gained)+" libérés.","ok",null,6000);
  }else KEVUI.toast("Compaction impossible : "+r.error,"error");
  return r;
};

/* ═══ AUTH ═══ */
function showAdminLogin(){
  document.getElementById("adminLoginModal").classList.remove("hidden");
  const f=document.getElementById("adminPassword");f.value="";f.focus();
}
function hideAdminLogin(){
  document.getElementById("adminLoginModal").classList.add("hidden");
  document.getElementById("adminPassword").value="";
}
function loginAdmin(){
  const f=document.getElementById("adminPassword");const pwd=f.value;f.value="";
  if(pwd===ADMIN_PWD){window.openAdminSession();hideAdminLogin();showMainApp(true);KEVUI.toast("Session administrateur ouverte ✔","ok");}
  else{f.classList.add("shake");setTimeout(function(){f.classList.remove("shake");},400);f.focus();}
}
function loginTier(){
  const nf=document.getElementById("tierName"),pf=document.getElementById("tierPassword");
  const name=nf.value.trim(),pwd=pf.value;pf.value="";
  const st=document.getElementById("tierStatus");
  if(name.length<2||name.length>24||!/^[a-zA-ZÀ-ÿ\s-]+$/.test(name)){st.className="status error";st.textContent="Prénom invalide (2-24 lettres)";return;}
  if(pwd!==TIER_PWD){st.className="status error";st.textContent="Code incorrect";pf.classList.add("shake");setTimeout(function(){pf.classList.remove("shake");},400);return;}
  const tiers=getTiers();const ex=tiers.find(function(t){return t.name.toLowerCase()===name.toLowerCase();});
  if(ex&&ex.status==="approved"){setSession({type:"tier",name:ex.name,ts:Date.now()});showMainApp(false);}
  else if(ex&&ex.status==="refused"){st.className="status error";st.textContent="Accès refusé par l'administrateur";}
  else if(ex&&ex.status==="revoked"){st.className="status error";st.textContent="Accès révoqué par l'administrateur";}
  else{
    if(!ex){tiers.push({name:name,date:new Date().toISOString(),status:"pending"});saveTiers(tiers);}
    st.className="status success";st.textContent="Demande envoyée — en attente de validation admin";
  }
}
function logout(){localStorage.removeItem(K.session);location.href="index.html";}
window.logout=logout;

function showMainApp(admin){
  document.getElementById("loginScreen").classList.add("hidden");
  document.getElementById("mainApp").classList.remove("hidden");
  const badge=document.getElementById("userBadge");
  if(admin){badge.textContent="ADMIN";badge.classList.add("badge-admin");
    document.getElementById("adminBtn").classList.remove("hidden");}
  else{badge.textContent=getSession().name;}
  populateBrands();populateFilters();refreshStats();renderHistory();
  document.getElementById("lastSync").textContent=fmtDate(localStorage.getItem(K.lastUpdate))||"Base embarquée";
  document.getElementById("palierBadge").textContent=localStorage.getItem(K.palier)||"0";
}
function fmtDate(v){return v?new Date(+v||v).toLocaleString("fr-FR"):"";}

/* ═══ STATS ═══ */
window.refreshStats=function(){
  const d=appData;if(!d)return;
  const set=function(id,v){const el=document.getElementById(id);if(el)el.textContent=(+v).toLocaleString("fr-FR");};
  set("statBrands",d.brands.length);set("statModels",d.models.length);
  set("statEngines",d.engines.length);set("statFaults",d.faults.length);
  const line=document.getElementById("storageLine");
  if(line){
    const s=KEVStore.stats();
    const engine=s.mode==="idb"?"IndexedDB":"localStorage";
    line.innerHTML="💾 "+engine+(s.gzip?" · gzip":"")+" · "+KEVStore.fmtBytes(s.bytesStored)+
      (s.quota?" / "+KEVStore.fmtBytes(s.quota):"")+(s.ratio>0?" · −"+s.ratio+"%":"");
  }
};
function updateNetBadge(){
  const b=document.getElementById("netBadge");if(!b)return;
  const on=navigator.onLine;
  b.textContent=on?"📶 En ligne":"✈ Hors ligne";
  b.classList.toggle("offline",!on);
}

/* ═══ CASCADE ═══ */
const norm=function(s){return String(s==null?"":s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");};
function populateBrands(){
  const s=document.getElementById("selectBrand");if(!s)return;
  const cur=s.value;
  s.innerHTML='<option value="">Choisir… ('+appData.brands.length+' marques)</option>';
  appData.brands.map(function(b){return b.name;}).sort(function(a,b){return norm(a).localeCompare(norm(b));}).forEach(function(n){
    const o=document.createElement("option");o.value=n;o.textContent=n;s.appendChild(o);});
  if(cur)s.value=cur;
}
function enginesOf(brand,model){return appData.engines.filter(function(e){return e.brand===brand&&(!model||e.model===model);});}
function onBrandChange(){
  sel={brand:document.getElementById("selectBrand").value,model:null,year:null,engineId:null};
  const sm=document.getElementById("selectModel"),sy=document.getElementById("selectYear"),se=document.getElementById("selectEngine");
  sm.innerHTML='<option value="">Choisir…</option>';sy.innerHTML='<option value="">—</option>';se.innerHTML='<option value="">—</option>';
  sm.disabled=!sel.brand;sy.disabled=true;se.disabled=true;
  document.getElementById("btnDiag").disabled=true;hideVehicleInfo();
  if(!sel.brand)return;
  const models=[...new Set(enginesOf(sel.brand).map(function(e){return e.model;}))].sort(function(a,b){return norm(a).localeCompare(norm(b));});
  models.forEach(function(m){
    const o=document.createElement("option");o.value=m;
    const yrs=enginesOf(sel.brand,m);
    o.textContent=m+" ("+Math.min.apply(null,yrs.map(function(e){return e.y1;}))+"→"+Math.max.apply(null,yrs.map(function(e){return e.y2;}))+")";
    sm.appendChild(o);});
}
function onModelChange(){
  sel.model=document.getElementById("selectModel").value;sel.year=null;sel.engineId=null;
  const sy=document.getElementById("selectYear"),se=document.getElementById("selectEngine");
  se.innerHTML='<option value="">—</option>';se.disabled=true;
  document.getElementById("btnDiag").disabled=true;hideVehicleInfo();
  if(!sel.model){sy.disabled=true;return;}
  const es=enginesOf(sel.brand,sel.model);
  const years=new Set();es.forEach(function(e){for(let y=e.y1;y<=e.y2;y++)years.add(y);});
  const sorted=[...years].sort(function(a,b){return b-a;});
  sy.innerHTML='<option value="">Choisir… ('+sorted.length+' années)</option>';
  sorted.forEach(function(y){
    const n=es.filter(function(e){return y>=e.y1&&y<=e.y2;}).length;
    const o=document.createElement("option");o.value=y;o.textContent=y+" — "+n+" motorisation(s) disponible(s)";sy.appendChild(o);});
  sy.disabled=false;
}
function onYearChange(){
  const yv=document.getElementById("selectYear").value;sel.year=yv?+yv:null;sel.engineId=null;
  const se=document.getElementById("selectEngine");
  se.innerHTML='<option value="">Choisir…</option>';
  document.getElementById("btnDiag").disabled=true;hideVehicleInfo();
  if(!sel.year){se.disabled=true;return;}
  const es=enginesOf(sel.brand,sel.model).filter(function(e){return sel.year>=e.y1&&sel.year<=e.y2;})
    .sort(function(a,b){return a.power-b.power;});
  es.forEach(function(e){
    const o=document.createElement("option");o.value=e.id;
    o.textContent=e.displacement+" · "+e.power+" ch ("+e.kw+" kW) · "+e.code+" · "+e.energy+" · "+e.y1+"→"+e.y2;
    se.appendChild(o);});
  se.disabled=false;
}
function onEngineChange(){
  const v=document.getElementById("selectEngine").value;
  sel.engineId=v!==""?+v:null;
  document.getElementById("btnDiag").disabled=sel.engineId===null;
  if(sel.engineId===null){hideVehicleInfo();return;}
  const e=appData.engines.find(function(x){return x.id===sel.engineId;});
  const vi=document.getElementById("vehicleInfo");
  vi.classList.remove("hidden");
  vi.innerHTML="<strong>"+esc(e.brand+" "+e.model)+"</strong> · "+sel.year+"<br>"+
    "Motorisation : <strong>"+esc(e.displacement)+"</strong> · "+(e.energy==="Électrique"?e.capacity+" kWh":e.capacity+" cm³")+
    " · <strong>"+e.power+" ch / "+e.kw+" kW</strong><br>"+
    "Code moteur : <strong>"+esc(e.code)+"</strong> · Énergie : <strong>"+esc(e.energy)+"</strong> · Production : "+e.y1+" → "+e.y2;
}
function hideVehicleInfo(){const v=document.getElementById("vehicleInfo");if(v)v.classList.add("hidden");}

/* ═══ CORRÉLATION ═══ */
function matchFault(f,engine,year){
  if(f.yearStart&&year<f.yearStart)return false;
  if(f.yearEnd&&year>f.yearEnd)return false;
  if(f.brands&&f.brands.length&&f.brands.indexOf(engine.brand)===-1)return false;
  if(f.models&&f.models.length&&f.models.indexOf(engine.model)===-1)return false;
  if(f.engineCodes&&f.engineCodes.length){
    const code=norm(engine.code),disp=norm(engine.displacement);
    const hit=f.engineCodes.some(function(c){const n=norm(c);return code.indexOf(n)!==-1||n.indexOf(code)!==-1||disp.indexOf(n)!==-1;});
    if(!hit)return false;
  }
  return true;
}
function faultScore(f){
  let s={critical:40,high:30,medium:20,info:10}[f.severity]||10;
  if(f.engineCodes&&f.engineCodes.length)s+=30;
  else if(f.models&&f.models.length)s+=20;
  else if(f.brands&&f.brands.length)s+=10;
  return s;
}
const TYPE_LABEL={known:"Panne connue",recall:"Rappel",campaign:"Campagne",tsb:"TSB / Bulletin"};
const SEV_LABEL={critical:"CRITIQUE",high:"ÉLEVÉ",medium:"MOYEN",info:"INFO"};

function launchDiagnosis(){
  const e=appData.engines.find(function(x){return x.id===sel.engineId;});if(!e)return;
  const year=sel.year;
  const hits=appData.faults.filter(function(f){return matchFault(f,e,year);})
    .sort(function(a,b){return faultScore(b)-faultScore(a);});
  const revs=(appData.revisions||[]).filter(function(r){
    return (!r.brands||!r.brands.length||r.brands.indexOf(e.brand)!==-1)&&
      (!r.family||new RegExp(r.family,"i").test(e.code+" "+e.displacement));});
  renderResults(e,year,hits,revs);renderMaintenance(e,revs);pushHistory(e,year,hits.length);
  KEVUI.toast(hits.length+" fiche(s) corrélée(s) · "+e.power+" ch","ok",null,3200);
}
function faultHTML(f){
  const steps=Array.isArray(f.steps)?f.steps:(f.steps?String(f.steps).split("\n"):[]);
  const sources=Array.isArray(f.sources)?f.sources:(f.sources?[f.sources]:[]);
  return '<div class="fault-card '+f.severity+'"><h4>'+esc(f.title)+'</h4>'+
  '<div class="badges"><span class="tag tag-'+f.severity+'">'+(SEV_LABEL[f.severity]||f.severity)+'</span>'+
  '<span class="tag tag-'+f.type+'">'+(TYPE_LABEL[f.type]||f.type)+'</span>'+
  '<span class="tag">'+f.yearStart+'–'+f.yearEnd+'</span>'+
  (f.interval?'<span class="tag">⏱ '+esc(f.interval)+'</span>':'')+'</div>'+
  (f.symptoms?'<div class="meta"><strong>Symptômes :</strong> '+esc(f.symptoms)+'</div>':'')+
  (f.causes&&f.causes.length?'<div class="meta"><strong>Causes :</strong><ul>'+f.causes.map(function(c){return '<li>'+esc(c)+'</li>';}).join('')+'</ul></div>':'')+
  (steps.length?'<div class="meta"><strong>Contrôles / protocole :</strong><ol>'+steps.map(function(s){return '<li>'+esc(s)+'</li>';}).join('')+'</ol></div>':'')+
  (f.dtcs&&f.dtcs.length?'<div class="badges">'+f.dtcs.map(function(d){return '<span class="tag tag-dtc">'+esc(d)+'</span>';}).join('')+'</div>':'')+
  (f.organs&&f.organs.length?'<div class="meta"><strong>Organes :</strong> '+f.organs.map(esc).join(" · ")+'</div>':'')+
  (sources.length?'<div class="meta"><strong>Sources :</strong> '+sources.map(esc).join(" · ")+'</div>':'')+
  '</div>';
}
function renderResults(e,year,hits,revs){
  const sec=document.getElementById("resultsSection");sec.classList.remove("hidden");
  const groups={recall:[],campaign:[],tsb:[],known:[]};
  hits.forEach(function(f){(groups[f.type]||groups.known).push(f);});
  let html='<p class="meta" style="color:var(--txt2);margin-bottom:10px">'+hits.length+' fiche(s) corrélée(s) à <strong style="color:var(--acc2)">'+
    esc(e.brand+" "+e.model+" "+e.displacement+" "+e.power+" ch ("+e.code+") · "+year)+'</strong></p>';
  const titles={recall:"🚨 Campagnes de rappel",campaign:"📢 Campagnes techniques",tsb:"📄 TSB & bulletins",known:"🔧 Pannes connues"};
  ["recall","campaign","tsb","known"].forEach(function(t){
    if(!groups[t].length)return;
    html+='<div class="group-title">'+titles[t]+'<span class="count-pill">'+groups[t].length+'</span></div>'+groups[t].map(faultHTML).join("");
  });
  if(revs.length){
    html+='<div class="group-title">⏱ Révisions d\'intervalles<span class="count-pill">'+revs.length+'</span></div>';
    revs.forEach(function(r){html+='<div class="fault-card high"><h4>'+esc(r.organe)+'</h4><div class="meta">Ancien : '+
      (r.oldKm?(+r.oldKm).toLocaleString("fr-FR")+" km":"—")+' / '+(r.oldMonths||"—")+' mois → <strong style="color:var(--bad)">Nouveau : '+
      (r.newKm?(+r.newKm).toLocaleString("fr-FR")+" km":"—")+' / '+(r.newMonths||"—")+' mois</strong></div><div class="meta">'+esc(r.motif)+' · Source : '+esc(r.source)+'</div></div>';});
  }
  if(!hits.length&&!revs.length)html+='<p style="color:var(--ok);text-align:center;padding:16px">✓ Aucune fiche critique corrélée à cette motorisation exacte. Vérification VIN recommandée.</p>';
  html+='<p class="hint" style="margin-top:10px">⚠️ Toute campagne doit être confirmée au VIN avant intervention.</p>';
  document.getElementById("resultsContent").innerHTML=html;
  sec.scrollIntoView({behavior:"smooth"});
}

/* ═══ RECHERCHE MASSIVE ═══ */
function populateFilters(){
  const fd=document.getElementById("filterDomain");if(!fd||fd.options.length>1)return;
  (appData.domains||[]).forEach(function(d){const o=document.createElement("option");o.value=d;o.textContent=d;fd.appendChild(o);});
  const yf=document.getElementById("filterYearFrom"),yt=document.getElementById("filterYearTo");
  yf.innerHTML='<option value="">2005</option>';yt.innerHTML='<option value="">2027</option>';
  for(let y=2005;y<=2027;y++){
    const o1=document.createElement("option");o1.value=y;o1.textContent=y;yf.appendChild(o1);
    const o2=document.createElement("option");o2.value=y;o2.textContent=y;yt.appendChild(o2);
  }
}
function resetFilters(){
  document.getElementById("searchText").value="";
  ["filterOrigin","filterNature","filterSeverity","filterDomain","filterYearFrom","filterYearTo"].forEach(function(id){document.getElementById(id).value="";});
  document.getElementById("filterCorrelated").checked=false;
  document.getElementById("massiveResults").innerHTML="";
}
function launchMassiveSearch(){
  const q=norm(document.getElementById("searchText").value.trim());
  const origin=document.getElementById("filterOrigin").value;
  const nature=document.getElementById("filterNature").value;
  const sev=document.getElementById("filterSeverity").value;
  const dom=document.getElementById("filterDomain").value;
  const yFrom=+document.getElementById("filterYearFrom").value||2005;
  const yTo=+document.getElementById("filterYearTo").value||2027;
  const correlated=document.getElementById("filterCorrelated").checked;
  let engine=null,year=null;
  if(correlated){
    if(sel.engineId===null){KEVUI.toast("Sélectionnez marque + modèle + année + motorisation.","warn");return;}
    engine=appData.engines.find(function(x){return x.id===sel.engineId;});year=sel.year;
  }
  const originBrands=origin?appData.brands.filter(function(b){return b.origin===origin;}).map(function(b){return b.name;}):null;
  let hits=appData.faults.filter(function(f){
    if(nature&&f.type!==nature)return false;
    if(sev&&f.severity!==sev)return false;
    if(f.yearEnd<yFrom||f.yearStart>yTo)return false;
    if(originBrands&&f.brands&&f.brands.length&&!f.brands.some(function(b){return originBrands.indexOf(b)!==-1;}))return false;
    if(dom&&(f.domains||[]).indexOf(dom)===-1&&norm(f.title+" "+f.symptoms+" "+(f.organs||[]).join(" ")).indexOf(norm(dom.split(" ")[0]))===-1)return false;
    if(correlated&&!matchFault(f,engine,year))return false;
    if(q){
      const hay=norm([f.title,f.symptoms,(f.causes||[]).join(" "),(f.organs||[]).join(" "),(f.dtcs||[]).join(" "),(Array.isArray(f.sources)?f.sources.join(" "):f.sources||""),f.type].join(" "));
      if(!q.split(/\s+/).every(function(w){return hay.indexOf(w)!==-1;}))return false;
    }
    return true;
  });
  const sevW={critical:40,high:30,medium:20,info:10};
  hits.sort(function(a,b){return (engine?faultScore(b):sevW[b.severity]||0)-(engine?faultScore(a):sevW[a.severity]||0);});
  const cap=400;const shown=hits.slice(0,cap);
  let html='<div class="group-title">Résultats recherche massive<span class="count-pill">'+hits.length+'</span></div>';
  if(!hits.length)html+='<p class="hint" style="padding:12px">Aucune fiche ne correspond à ces critères. Élargissez les filtres ou lancez la mise à jour manuelle (admin).</p>';
  else{
    html+='<div class="btn-row"><button class="btn btn-sm btn-ghost" onclick="copyMassive()">📋 Copier les '+shown.length+' fiches</button></div>'+shown.map(faultHTML).join("");
    if(hits.length>cap)html+='<p class="hint">'+(hits.length-cap)+' fiches supplémentaires — affinez les filtres.</p>';
  }
  document.getElementById("massiveResults").innerHTML=html;
  KEVUI.toast(hits.length+" fiche(s) trouvée(s)","ok",null,2800);
}
window.copyMassive=function(){
  navigator.clipboard.writeText(document.getElementById("massiveResults").innerText)
    .then(function(){KEVUI.toast("Copié dans le presse-papiers ✔","ok");})
    .catch(function(){KEVUI.toast("Copie refusée par le système","warn");});
};

/* ═══ DTC ═══ */
function searchDTC(){
  const code=document.getElementById("dtcInput").value.trim().toUpperCase();
  const out=document.getElementById("dtcResults");
  if(!code){out.innerHTML="";return;}
  const d=(appData.dtcDict||{})[code];
  const related=appData.faults.filter(function(f){return (f.dtcs||[]).indexOf(code)!==-1;});
  let html="";
  if(d)html+='<div class="fault-card medium"><h4>'+esc(code)+' — '+esc(d[0])+'</h4><div class="meta"><strong>Causes probables :</strong> '+esc(d[1])+'</div><div class="meta"><strong>Contrôles :</strong> '+esc(d[2])+'</div></div>';
  else html+='<p class="hint" style="padding:10px">Code hors dictionnaire embarqué — voir OBD-Codes ou valise constructeur.</p>';
  if(related.length)html+='<div class="group-title">Fiches liées<span class="count-pill">'+related.length+'</span></div>'+related.map(faultHTML).join("");
  out.innerHTML=html;
}

/* ═══ ENTRETIEN ═══ */
function renderMaintenance(e,revs){
  const sec=document.getElementById("maintenanceSection");sec.classList.remove("hidden");
  const ev=e.energy==="Électrique",hy=e.energy==="Hybride"||e.energy==="PHEV";
  let rows=[];
  if(!ev){
    rows.push(["Vidange huile + filtre",e.energy==="Diesel"?"15 000 km / 1 an (norme constructeur)":"15 000 km / 1 an — rapprocher si trajets courts"]);
    rows.push(["Filtre air","30 000 km"],["Filtre carburant",e.energy==="Diesel"?"30-60 000 km":"60 000 km"]);
    rows.push(["Bougies",e.energy==="Diesel"?"Préchauffage : contrôle à 120 000 km":"60 000 km (iridium 90-120 000)"]);
    rows.push(["Distribution","Selon fiche corrélée — vérifier courroie humide / chaîne"]);
  }
  if(ev||hy){
    rows.push(["Contrôle SOH batterie HV","Chaque révision (lecture BMS)"]);
    rows.push(["Circuit refroidissement HV/onduleur","Contrôle niveau + pompe (4 ans)"]);
    rows.push(["Filtre ventilation pack HV",hy?"Chaque révision (banquette)":"Selon constructeur"]);
    rows.push(["Câbles/connecteurs HV orange","Inspection visuelle chaque révision"]);
  }
  rows.push(["Liquide frein","2 ans"],["Freins AV/AR","Contrôle chaque révision"],["Pneus/géométrie","Contrôle usure chaque révision"]);
  rows.push(["Batterie 12 V","Test CCA annuel"+(ev?" — CRITIQUE sur EV":"")]);
  rows.push(["Climatisation","Contrôle + désinfection 2 ans"]);
  let html='<p class="meta" style="color:var(--txt2)">Plan généré pour <strong style="color:var(--acc2)">'+esc(e.brand+" "+e.model+" "+e.displacement+" "+e.power+" ch")+'</strong> ('+esc(e.energy)+')</p>';
  html+='<table class="admin-table"><thead><tr><th>Opération</th><th>Intervalle / note</th></tr></thead><tbody>'+
    rows.map(function(r){return '<tr><td>'+esc(r[0])+'</td><td>'+esc(r[1])+'</td></tr>';}).join("")+'</tbody></table>';
  if(revs.length)html+='<p class="hint" style="margin-top:8px">⚠️ '+revs.length+' intervalle(s) RÉVISÉ(S) pour cette motorisation — voir diagnostic.</p>';
  document.getElementById("maintenanceContent").innerHTML=html;
}

/* ═══ HISTORIQUE ═══ */
function pushHistory(e,year,n){
  let h=[];try{h=JSON.parse(localStorage.getItem(K.history)||"[]");}catch(x){}
  h.unshift({label:e.brand+" "+e.model+" "+e.displacement+" "+e.power+"ch · "+year,n:n,date:new Date().toISOString()});
  try{localStorage.setItem(K.history,JSON.stringify(h.slice(0,20)));}catch(x){}
  renderHistory();
}
function renderHistory(){
  const el=document.getElementById("historyList");if(!el)return;
  let h=[];try{h=JSON.parse(localStorage.getItem(K.history)||"[]");}catch(x){}
  el.innerHTML=h.length?h.map(function(x){return '<div class="history-item">🕘 '+esc(x.label)+' — '+x.n+' fiche(s) · '+new Date(x.date).toLocaleDateString("fr-FR")+'</div>';}).join(""):'<p class="hint">Aucun diagnostic enregistré.</p>';
}
window.copyResults=function(){navigator.clipboard.writeText(document.getElementById("resultsContent").innerText).then(function(){KEVUI.toast("Diagnostic copié ✔","ok");});};
window.printReport=function(){window.print();};

/* ═══ MAJ AUTO ═══ */
function scheduleAuto(){
  if(localStorage.getItem(K.auto)==="false")return;
  const last=+localStorage.getItem(K.lastUpdate)||0;
  const next=last+AUTO_MS;
  try{localStorage.setItem("kevf_next_update",String(next));}catch(e){}
  if(Date.now()>next&&window.isAdmin()&&navigator.onLine&&window.runManualProjectSync){
    setTimeout(function(){window.runManualProjectSync(true);},2500);
  }
}

/* ═══ ECG + FOND ═══ */
function initECG(){
  const c=document.getElementById("ecgCanvas");if(!c)return;
  const ctx=c.getContext("2d");if(!ctx)return;
  let W,H,off=0,hue=0;
  const mode=localStorage.getItem(K.ecg)||"water";
  function rs(){const r=Math.min(devicePixelRatio||1,2);c.width=(W=innerWidth)*r;c.height=(H=innerHeight)*r;ctx.setTransform(r,0,0,r,0,0);}
  rs();addEventListener("resize",rs);
  (function draw(){
    ctx.clearRect(0,0,W,H);
    const y=H*0.62;ctx.lineWidth=2;ctx.beginPath();
    for(let x=0;x<W;x+=2){
      const cyc=((x+off)%240)/240;let yy=y;
      if(cyc>0.30&&cyc<0.34)yy=y-6;
      else if(cyc>0.40&&cyc<0.43)yy=y+22;
      else if(cyc>0.43&&cyc<0.47)yy=y-70;
      else if(cyc>0.47&&cyc<0.50)yy=y+16;
      else if(cyc>0.58&&cyc<0.63)yy=y-14;
      x===0?ctx.moveTo(x,yy):ctx.lineTo(x,yy);
    }
    let col;
    if(mode==="rainbow"){hue=(hue+0.6)%360;col="hsl("+hue+",85%,60%)";}
    else if(mode==="green")col="#00ff88";
    else if(mode==="red")col="#ff3366";
    else if(mode==="blue")col="#00aaff";
    else{const h=190+Math.sin(Date.now()/1800)*25;col="hsl("+h+",75%,58%)";}
    ctx.strokeStyle=col;ctx.shadowBlur=12;ctx.shadowColor=col;ctx.stroke();
    off=(off+2.4)%240;requestAnimationFrame(draw);
  })();
}
function loadWallpaper(){
  const wp=localStorage.getItem(K.wp);
  if(wp){document.body.style.setProperty("--wallpaper-url","url("+wp+")");document.body.classList.add("custom-wallpaper");}
}

/* ═══ CLAVIER ═══ */
document.addEventListener("keydown",function(e){
  if(e.key==="Enter"){
    const r=document.getElementById("reauthModal"),m=document.getElementById("adminLoginModal");
    if(r&&!r.classList.contains("hidden")&&window.confirmReauth){window.confirmReauth();return;}
    if(m&&!m.classList.contains("hidden"))loginAdmin();
    else if(document.activeElement&&["tierPassword","tierName"].indexOf(document.activeElement.id)!==-1)loginTier();
    else if(document.activeElement&&document.activeElement.id==="dtcInput")searchDTC();
    else if(document.activeElement&&document.activeElement.id==="searchText")launchMassiveSearch();
  }
  if(e.key==="Escape"){hideAdminLogin();if(window.closeReauth)window.closeReauth();}
});
function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}
