/* ═══════════════════════════════════════════════════════════════
   KEV FUSION 2026 ULTIMATE v2.0 — Logique application
   ═══════════════════════════════════════════════════════════════ */
"use strict";
const ADMIN_PWD="Kevin83600",TIER_PWD="expert83";
const AUTO_MS=30*24*3600*1000;
const K={session:"kevf_session",tiers:"kevf_tiers",data:"kevf_data",palier:"kevf_palier",
lastUpdate:"kevf_last_update",auto:"kevf_auto_update",wp:"kevf_wallpaper",ecg:"kevf_ecg_color",
history:"kevf_history",broadcast:"kevf_broadcast"};
let appData=null,sel={brand:null,model:null,year:null,engineId:null};

/* ═══ INIT ═══ */
document.addEventListener("DOMContentLoaded",()=>{
  purgeOnLaunch();
  initECG();loadWallpaper();
  loadData();
  const s=getSession();
  if(s&&s.type==="admin"){localStorage.removeItem(K.session);} // admin : mot de passe à CHAQUE lancement
  else if(s&&s.type==="tier"){
    const t=getTiers().find(x=>x.name===s.name&&x.status==="approved");
    if(t)showMainApp(false);else localStorage.removeItem(K.session);
  }
  updateNetBadge();
  window.addEventListener("online",updateNetBadge);
  window.addEventListener("offline",updateNetBadge);
  if("serviceWorker"in navigator)navigator.serviceWorker.register("sw.js").catch(()=>{});
  scheduleAuto();
});

function purgeOnLaunch(){
  ["adminPassword","tierPassword","tierName"].forEach(id=>{
    const el=document.getElementById(id);
    if(el){el.value="";el.defaultValue="";el.placeholder="";}
  });
  sessionStorage.clear();
  if("caches"in window)caches.keys().then(ns=>ns.forEach(n=>{if(n.startsWith("kev-fusion"))caches.delete(n);}));
  const m=document.getElementById("cacheMsg");if(m)m.textContent="Cache purgé · Champs vidés · Session fraîche";
}

function loadData(){
  const stored=localStorage.getItem(K.data);
  if(stored){try{
    const d=JSON.parse(stored);
    if(d.brands&&d.engines&&d.faults){appData=d;
      // fusion silencieuse des nouveautés du data.js embarqué (nouvelle version livrée)
      const fresh=window.KEV_FUSION_DATA;
      if(fresh&&fresh.version!==d.version){mergeFresh(fresh,d);appData=d;saveAppData(d);}
      return;}
  }catch(e){}}
  appData=JSON.parse(JSON.stringify(window.KEV_FUSION_DATA));
}
function mergeFresh(fresh,d){
  fresh.brands.forEach(b=>{if(!d.brands.find(x=>x.name===b.name))d.brands.push(b);});
  fresh.models.forEach(m=>{if(!d.models.find(x=>x.brand===m.brand&&x.name===m.name))d.models.push(m);});
  fresh.engines.forEach(e=>{if(!d.engines.find(x=>x.brand===e.brand&&x.model===e.model&&x.code===e.code&&x.power===e.power&&x.y1===e.y1)){e.id=d.engines.length;d.engines.push(e);}});
  fresh.faults.forEach(f=>{if(!d.faults.find(x=>x.title===f.title))d.faults.push(f);});
  d.version=fresh.version;
}
window.getAppData=()=>appData;
window.saveAppData=d=>{appData=d;localStorage.setItem(K.data,JSON.stringify(d));};
window.incrementPalier=()=>{const p=(+localStorage.getItem(K.palier)||0)+1;localStorage.setItem(K.palier,p);return p;};
window.isAdmin=()=>{const s=getSession();return s&&s.type==="admin";};

/* ═══ AUTH ═══ */
function getSession(){try{return JSON.parse(localStorage.getItem(K.session));}catch(e){return null;}}
function setSession(s){localStorage.setItem(K.session,JSON.stringify(s));}
function getTiers(){try{return JSON.parse(localStorage.getItem(K.tiers)||"[]");}catch(e){return[];}}
function saveTiers(t){localStorage.setItem(K.tiers,JSON.stringify(t));}
window.getTiers=getTiers;window.saveTiers=saveTiers;

function showAdminLogin(){document.getElementById("adminLoginModal").classList.remove("hidden");
  const f=document.getElementById("adminPassword");f.value="";f.focus();}
function hideAdminLogin(){document.getElementById("adminLoginModal").classList.add("hidden");
  document.getElementById("adminPassword").value="";}

function loginAdmin(){
  const f=document.getElementById("adminPassword");const pwd=f.value;f.value="";
  if(pwd===ADMIN_PWD){setSession({type:"admin",ts:Date.now()});hideAdminLogin();showMainApp(true);}
  else{f.classList.add("shake");setTimeout(()=>f.classList.remove("shake"),400);f.focus();}
}
function loginTier(){
  const nf=document.getElementById("tierName"),pf=document.getElementById("tierPassword");
  const name=nf.value.trim(),pwd=pf.value;pf.value="";
  const st=document.getElementById("tierStatus");
  if(name.length<2||name.length>24||!/^[a-zA-ZÀ-ÿ\s-]+$/.test(name)){st.className="status error";st.textContent="Prénom invalide (2-24 lettres)";return;}
  if(pwd!==TIER_PWD){st.className="status error";st.textContent="Code incorrect";pf.classList.add("shake");setTimeout(()=>pf.classList.remove("shake"),400);return;}
  const tiers=getTiers();const ex=tiers.find(t=>t.name.toLowerCase()===name.toLowerCase());
  if(ex&&ex.status==="approved"){setSession({type:"tier",name:ex.name,ts:Date.now()});showMainApp(false);}
  else if(ex&&ex.status==="refused"){st.className="status error";st.textContent="Accès refusé par l'administrateur";}
  else if(ex&&ex.status==="revoked"){st.className="status error";st.textContent="Accès révoqué par l'administrateur";}
  else{if(!ex){tiers.push({name,date:new Date().toISOString(),status:"pending"});saveTiers(tiers);}
    st.className="status success";st.textContent="Demande envoyée — en attente de validation admin";}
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
  const set=(id,v)=>{const el=document.getElementById(id);if(el)el.textContent=v.toLocaleString("fr-FR");};
  set("statBrands",appData.brands.length);set("statModels",appData.models.length);
  set("statEngines",appData.engines.length);set("statFaults",appData.faults.length);
};
function updateNetBadge(){
  const b=document.getElementById("netBadge");if(!b)return;
  const on=navigator.onLine;
  b.textContent=on?"📶 En ligne":"✈ Hors ligne";
  b.classList.toggle("offline",!on);
}

/* ═══ CASCADE RENFORCÉE : marque → modèle → année → motorisation/puissance ═══ */
const norm=s=>String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
function populateBrands(){
  const s=document.getElementById("selectBrand");
  s.innerHTML='<option value="">Choisir… ('+appData.brands.length+' marques)</option>';
  appData.brands.map(b=>b.name).sort((a,b)=>norm(a).localeCompare(norm(b))).forEach(n=>{
    const o=document.createElement("option");o.value=n;o.textContent=n;s.appendChild(o);});
}
function enginesOf(brand,model){return appData.engines.filter(e=>e.brand===brand&&(!model||e.model===model));}

function onBrandChange(){
  sel={brand:document.getElementById("selectBrand").value,model:null,year:null,engineId:null};
  const sm=document.getElementById("selectModel"),sy=document.getElementById("selectYear"),se=document.getElementById("selectEngine");
  sm.innerHTML='<option value="">Choisir…</option>';sy.innerHTML='<option value="">—</option>';se.innerHTML='<option value="">—</option>';
  sm.disabled=!sel.brand;sy.disabled=true;se.disabled=true;
  document.getElementById("btnDiag").disabled=true;hideVehicleInfo();
  if(!sel.brand)return;
  const models=[...new Set(enginesOf(sel.brand).map(e=>e.model))].sort((a,b)=>norm(a).localeCompare(norm(b)));
  models.forEach(m=>{const o=document.createElement("option");o.value=m;
    const yrs=enginesOf(sel.brand,m);o.textContent=m+" ("+Math.min(...yrs.map(e=>e.y1))+"→"+Math.max(...yrs.map(e=>e.y2))+")";
    sm.appendChild(o);});
}
function onModelChange(){
  sel.model=document.getElementById("selectModel").value;sel.year=null;sel.engineId=null;
  const sy=document.getElementById("selectYear"),se=document.getElementById("selectEngine");
  se.innerHTML='<option value="">—</option>';se.disabled=true;
  document.getElementById("btnDiag").disabled=true;hideVehicleInfo();
  if(!sel.model){sy.disabled=true;return;}
  /* Années RÉELLES couvertes par les motorisations du modèle */
  const es=enginesOf(sel.brand,sel.model);
  const years=new Set();es.forEach(e=>{for(let y=e.y1;y<=e.y2;y++)years.add(y);});
  const sorted=[...years].sort((a,b)=>b-a);
  sy.innerHTML='<option value="">Choisir… ('+sorted.length+' années)</option>';
  sorted.forEach(y=>{const n=es.filter(e=>y>=e.y1&&y<=e.y2).length;
    const o=document.createElement("option");o.value=y;o.textContent=y+" — "+n+" motorisation(s) disponible(s)";sy.appendChild(o);});
  sy.disabled=false;
}
function onYearChange(){
  const yv=document.getElementById("selectYear").value;sel.year=yv?+yv:null;sel.engineId=null;
  const se=document.getElementById("selectEngine");
  se.innerHTML='<option value="">Choisir…</option>';
  document.getElementById("btnDiag").disabled=true;hideVehicleInfo();
  if(!sel.year){se.disabled=true;return;}
  /* Motorisations DISPONIBLES cette année-là uniquement */
  const es=enginesOf(sel.brand,sel.model).filter(e=>sel.year>=e.y1&&sel.year<=e.y2)
    .sort((a,b)=>a.power-b.power);
  es.forEach(e=>{const o=document.createElement("option");o.value=e.id;
    o.textContent=e.displacement+" · "+e.power+" ch ("+e.kw+" kW) · "+e.code+" · "+e.energy+" · "+e.y1+"→"+e.y2;
    se.appendChild(o);});
  se.disabled=false;
}
function onEngineChange(){
  const v=document.getElementById("selectEngine").value;
  sel.engineId=v!==""?+v:null;
  document.getElementById("btnDiag").disabled=sel.engineId===null;
  if(sel.engineId===null){hideVehicleInfo();return;}
  const e=appData.engines.find(x=>x.id===sel.engineId);
  const vi=document.getElementById("vehicleInfo");
  vi.classList.remove("hidden");
  vi.innerHTML="<strong>"+e.brand+" "+e.model+"</strong> · "+sel.year+"<br>"+
    "Motorisation : <strong>"+e.displacement+"</strong> · "+(e.energy==="Électrique"?e.capacity+" kWh":e.capacity+" cm³")+
    " · <strong>"+e.power+" ch / "+e.kw+" kW</strong><br>"+
    "Code moteur : <strong>"+e.code+"</strong> · Énergie : <strong>"+e.energy+"</strong> · Production : "+e.y1+" → "+e.y2;
}
function hideVehicleInfo(){document.getElementById("vehicleInfo").classList.add("hidden");}

/* ═══ CORRÉLATION FICHES ═══ */
function matchFault(f,engine,year){
  if(f.yearStart&&year<f.yearStart)return false;
  if(f.yearEnd&&year>f.yearEnd)return false;
  if(f.brands&&f.brands.length&&!f.brands.includes(engine.brand))return false;
  if(f.models&&f.models.length&&!f.models.includes(engine.model))return false;
  if(f.engineCodes&&f.engineCodes.length){
    const code=norm(engine.code),disp=norm(engine.displacement);
    const hit=f.engineCodes.some(c=>{const n=norm(c);return code.includes(n)||n.includes(code)||disp.includes(n);});
    if(!hit)return false;
  }
  return true;
}
function faultScore(f,engine){
  let s={critical:40,high:30,medium:20,info:10}[f.severity]||10;
  if(f.engineCodes&&f.engineCodes.length)s+=30;
  else if(f.models&&f.models.length)s+=20;
  else if(f.brands&&f.brands.length)s+=10;
  return s;
}

/* ═══ DIAGNOSTIC ═══ */
function launchDiagnosis(){
  const e=appData.engines.find(x=>x.id===sel.engineId);if(!e)return;
  const year=sel.year;
  const hits=appData.faults.filter(f=>matchFault(f,e,year))
    .sort((a,b)=>faultScore(b,e)-faultScore(a,e));
  const revs=appData.revisions.filter(r=>
    (!r.brands.length||r.brands.includes(e.brand))&&
    (!r.family||new RegExp(r.family,"i").test(e.code+" "+e.displacement)));
  renderResults(e,year,hits,revs);
  renderMaintenance(e,revs);
  pushHistory(e,year,hits.length);
}
const TYPE_LABEL={known:"Panne connue",recall:"Rappel",campaign:"Campagne",tsb:"TSB / Bulletin"};
const SEV_LABEL={critical:"CRITIQUE",high:"ÉLEVÉ",medium:"MOYEN",info:"INFO"};

function faultHTML(f){
  return '<div class="fault-card '+f.severity+'"><h4>'+esc(f.title)+'</h4>'+
  '<div class="badges"><span class="tag tag-'+f.severity+'">'+SEV_LABEL[f.severity]+'</span>'+
  '<span class="tag tag-'+f.type+'">'+TYPE_LABEL[f.type]+'</span>'+
  '<span class="tag">'+f.yearStart+'–'+f.yearEnd+'</span>'+
  (f.interval?'<span class="tag">⏱ '+esc(f.interval)+'</span>':'')+'</div>'+
  '<div class="meta"><strong>Symptômes :</strong> '+esc(f.symptoms)+'</div>'+
  (f.causes&&f.causes.length?'<div class="meta"><strong>Causes :</strong><ul>'+f.causes.map(c=>'<li>'+esc(c)+'</li>').join('')+'</ul></div>':'')+
  (f.steps&&f.steps.length?'<div class="meta"><strong>Contrôles / protocole :</strong><ol>'+
    (Array.isArray(f.steps)?f.steps:String(f.steps).split("\n")).map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol></div>':'')+
  (f.dtcs&&f.dtcs.length?'<div class="badges">'+f.dtcs.map(d=>'<span class="tag tag-dtc">'+esc(d)+'</span>').join('')+'</div>':'')+
  (f.organs&&f.organs.length?'<div class="meta"><strong>Organes :</strong> '+f.organs.map(esc).join(" · ")+'</div>':'')+
  (f.sources&&f.sources.length?'<div class="meta"><strong>Sources :</strong> '+(Array.isArray(f.sources)?f.sources.map(esc).join(" · "):esc(f.sources))+'</div>':'')+
  '</div>';
}
function renderResults(e,year,hits,revs){
  const sec=document.getElementById("resultsSection");sec.classList.remove("hidden");
  const groups={recall:[],campaign:[],tsb:[],known:[]};
  hits.forEach(f=>(groups[f.type]||groups.known).push(f));
  let html='<p class="meta" style="color:var(--txt2);margin-bottom:10px">'+hits.length+' fiche(s) corrélée(s) à <strong style="color:var(--acc2)">'+
    esc(e.brand+" "+e.model+" "+e.displacement+" "+e.power+" ch ("+e.code+") · "+year)+'</strong></p>';
  const titles={recall:"🚨 Campagnes de rappel",campaign:"📢 Campagnes techniques",tsb:"📄 TSB & bulletins",known:"🔧 Pannes connues"};
  ["recall","campaign","tsb","known"].forEach(t=>{
    if(!groups[t].length)return;
    html+='<div class="group-title">'+titles[t]+'<span class="count-pill">'+groups[t].length+'</span></div>';
    html+=groups[t].map(faultHTML).join("");
  });
  if(revs.length){
    html+='<div class="group-title">⏱ Révisions d\'intervalles<span class="count-pill">'+revs.length+'</span></div>';
    revs.forEach(r=>{html+='<div class="fault-card high"><h4>'+esc(r.organe)+'</h4><div class="meta">Ancien : '+
      (r.oldKm?r.oldKm.toLocaleString("fr-FR")+" km":"—")+' / '+(r.oldMonths||"—")+' mois → <strong style="color:var(--bad)">Nouveau : '+
      (r.newKm?r.newKm.toLocaleString("fr-FR")+" km":"—")+' / '+(r.newMonths||"—")+' mois</strong></div><div class="meta">'+esc(r.motif)+' · Source : '+esc(r.source)+'</div></div>';});
  }
  if(!hits.length&&!revs.length)html+='<p style="color:var(--ok);text-align:center;padding:16px">✓ Aucune fiche critique corrélée à cette motorisation exacte. Vérification VIN recommandée.</p>';
  html+='<p class="hint" style="margin-top:10px">⚠️ Toute campagne doit être confirmée au VIN avant intervention.</p>';
  document.getElementById("resultsContent").innerHTML=html;
  sec.scrollIntoView({behavior:"smooth"});
}

/* ═══ RECHERCHE MASSIVE ═══ */
function populateFilters(){
  const fd=document.getElementById("filterDomain");
  appData.domains.forEach(d=>{const o=document.createElement("option");o.value=d;o.textContent=d;fd.appendChild(o);});
  const yf=document.getElementById("filterYearFrom"),yt=document.getElementById("filterYearTo");
  yf.innerHTML='<option value="">2005</option>';yt.innerHTML='<option value="">2027</option>';
  for(let y=2005;y<=2027;y++){
    const o1=document.createElement("option");o1.value=y;o1.textContent=y;yf.appendChild(o1);
    const o2=document.createElement("option");o2.value=y;o2.textContent=y;yt.appendChild(o2);
  }
}
function resetFilters(){
  ["searchText"].forEach(id=>document.getElementById(id).value="");
  ["filterOrigin","filterNature","filterSeverity","filterDomain","filterYearFrom","filterYearTo"].forEach(id=>document.getElementById(id).value="");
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
    if(sel.engineId===null){alert("Sélectionnez d'abord marque + modèle + année + motorisation.");return;}
    engine=appData.engines.find(x=>x.id===sel.engineId);year=sel.year;
  }
  const originBrands=origin?appData.brands.filter(b=>b.origin===origin).map(b=>b.name):null;
  let hits=appData.faults.filter(f=>{
    if(nature&&f.type!==nature)return false;
    if(sev&&f.severity!==sev)return false;
    if(f.yearEnd<yFrom||f.yearStart>yTo)return false;
    if(originBrands&&f.brands.length&&!f.brands.some(b=>originBrands.includes(b)))return false;
    if(dom&&!(f.domains||[]).includes(dom)&&!norm(f.title+" "+f.symptoms+" "+(f.organs||[]).join(" ")).includes(norm(dom.split(" ")[0])))return false;
    if(correlated&&!matchFault(f,engine,year))return false;
    if(q){
      const hay=norm([f.title,f.symptoms,(f.causes||[]).join(" "),(f.organs||[]).join(" "),(f.dtcs||[]).join(" "),(f.sources||[]).join(" "),f.type].join(" "));
      if(!q.split(/\s+/).every(w=>hay.includes(w)))return false;
    }
    return true;
  });
  hits.sort((a,b)=>(engine?faultScore(b,engine):{critical:40,high:30,medium:20,info:10}[b.severity]||0)-(engine?faultScore(a,engine):{critical:40,high:30,medium:20,info:10}[a.severity]||0));
  const cap=500;const shown=hits.slice(0,cap);
  let html='<div class="group-title">Résultats recherche massive<span class="count-pill">'+hits.length+'</span></div>';
  if(!hits.length)html+='<p class="hint" style="padding:12px">Aucune fiche ne correspond à ces critères. Élargissez les filtres ou lancez la mise à jour manuelle (admin).</p>';
  else{
    html+='<div class="btn-row"><button class="btn btn-sm btn-ghost" onclick="copyMassive()">📋 Copier les '+shown.length+' fiches</button></div>';
    html+=shown.map(faultHTML).join("");
    if(hits.length>cap)html+='<p class="hint">'+(hits.length-cap)+' fiches supplémentaires — affinez les filtres.</p>';
  }
  document.getElementById("massiveResults").innerHTML=html;
}
window.copyMassive=function(){
  const txt=document.getElementById("massiveResults").innerText;
  navigator.clipboard.writeText(txt).then(()=>alert("Copié ✔")).catch(()=>alert("Copie impossible"));
};

/* ═══ DTC ═══ */
function searchDTC(){
  const code=document.getElementById("dtcInput").value.trim().toUpperCase();
  const out=document.getElementById("dtcResults");
  if(!code){out.innerHTML="";return;}
  const d=appData.dtcDict[code];
  const related=appData.faults.filter(f=>(f.dtcs||[]).includes(code));
  let html="";
  if(d)html+='<div class="fault-card medium"><h4>'+esc(code)+' — '+esc(d[0])+'</h4><div class="meta"><strong>Causes probables :</strong> '+esc(d[1])+'</div><div class="meta"><strong>Contrôles :</strong> '+esc(d[2])+'</div></div>';
  else html+='<p class="hint" style="padding:10px">Code hors dictionnaire embarqué — voir OBD-Codes ou valise constructeur.</p>';
  if(related.length){html+='<div class="group-title">Fiches liées<span class="count-pill">'+related.length+'</span></div>'+related.map(faultHTML).join("");}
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
  let html='<p class="meta" style="color:var(--txt2)">Plan généré pour <strong style="color:var(--acc2)">'+esc(e.brand+" "+e.model+" "+e.displacement+" "+e.power+" ch")+'</strong> ('+e.energy+')</p>';
  html+='<table class="admin-table"><thead><tr><th>Opération</th><th>Intervalle / note</th></tr></thead><tbody>'+
    rows.map(r=>'<tr><td>'+esc(r[0])+'</td><td>'+esc(r[1])+'</td></tr>').join("")+'</tbody></table>';
  if(revs.length)html+='<p class="hint" style="margin-top:8px">⚠️ '+revs.length+' intervalle(s) RÉVISÉ(S) pour cette motorisation — voir diagnostic.</p>';
  document.getElementById("maintenanceContent").innerHTML=html;
}

/* ═══ HISTORIQUE ═══ */
function pushHistory(e,year,n){
  let h=[];try{h=JSON.parse(localStorage.getItem(K.history)||"[]");}catch(x){}
  h.unshift({label:e.brand+" "+e.model+" "+e.displacement+" "+e.power+"ch · "+year,n,date:new Date().toISOString(),brand:e.brand,model:e.model,year});
  localStorage.setItem(K.history,JSON.stringify(h.slice(0,20)));renderHistory();
}
function renderHistory(){
  const el=document.getElementById("historyList");if(!el)return;
  let h=[];try{h=JSON.parse(localStorage.getItem(K.history)||"[]");}catch(x){}
  el.innerHTML=h.length?h.map(x=>'<div class="history-item">🕘 '+esc(x.label)+' — '+x.n+' fiche(s) · '+new Date(x.date).toLocaleDateString("fr-FR")+'</div>').join(""):'<p class="hint">Aucun diagnostic enregistré.</p>';
}

/* ═══ RAPPORT / COPIE ═══ */
window.copyResults=function(){navigator.clipboard.writeText(document.getElementById("resultsContent").innerText).then(()=>alert("Copié ✔"));};
window.printReport=function(){window.print();};

/* ═══ MAJ AUTO 30 J ═══ */
function scheduleAuto(){
  if(localStorage.getItem(K.auto)==="false")return;
  const last=+localStorage.getItem(K.lastUpdate)||0;
  const next=last+AUTO_MS;
  localStorage.setItem("kevf_next_update",next);
  if(Date.now()>next&&isAdmin()&&navigator.onLine&&window.runManualProjectSync){
    console.log("[AUTO] 30 jours écoulés — MAJ auto");window.runManualProjectSync();
  }
}

/* ═══ ECG + FOND ═══ */
function initECG(){
  const c=document.getElementById("ecgCanvas");if(!c)return;
  const ctx=c.getContext("2d");let W,H,off=0,hue=0;
  const mode=localStorage.getItem(K.ecg)||"water";
  function rs(){c.width=W=innerWidth;c.height=H=innerHeight;}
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
document.addEventListener("keydown",e=>{
  if(e.key==="Enter"){
    const m=document.getElementById("adminLoginModal");
    if(m&&!m.classList.contains("hidden"))loginAdmin();
    else if(document.activeElement&&["tierPassword","tierName"].includes(document.activeElement.id))loginTier();
    else if(document.activeElement&&document.activeElement.id==="dtcInput")searchDTC();
    else if(document.activeElement&&document.activeElement.id==="searchText")launchMassiveSearch();
  }
  if(e.key==="Escape")hideAdminLogin();
});
function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}
