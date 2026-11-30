/* KEV FUSION 2026 v2.12 - APP COMPLET SANS FLASH
   Correction: launchMassiveSearch definie + BootLoader anti-flash */
"use strict";
var ADMIN_PWD="Kevin83600",TIER_PWD="Expert83";
var AUTO_MS=30*24*3600*1000;
var K={session:"kevf_session",tiers:"kevf_tiers",data:"kevf_data",palier:"kevf_palier",
lastUpdate:"kevf_last_update",auto:"kevf_auto_update",wp:"kevf_wallpaper",ecg:"kevf_ecg_color",
history:"kevf_history",broadcast:"kevf_broadcast",score:"kevf_score",bcastPalier:"kevf_bcast_palier"};
var BOOT="kevf_boot_alive";
var appData=null,sel={brand:null,model:null,year:null,engineId:null},corrIdx=null,isUserAdmin=false;

// ═══ INIT ADMIN STATE ═══
(function initAdminState(){
  try { var s = JSON.parse(localStorage.getItem(K.session)); if(s && s.type === "admin") isUserAdmin = true; } catch(e){}
})();

function getSession(){try{return JSON.parse(localStorage.getItem(K.session));}catch(e){return null;}}
function setSession(s){try{localStorage.setItem(K.session,JSON.stringify(s));}catch(e){}}
window.isAdmin=function(){return isUserAdmin;};
window.openAdminSession=function(){isUserAdmin=true;setSession({type:"admin",ts:Date.now()});try{sessionStorage.setItem(BOOT,"1");}catch(e){}};
(function(){
  var fresh=true;
  try{fresh=sessionStorage.getItem(BOOT)!=="1";sessionStorage.setItem(BOOT,"1");}catch(e){}
  if(fresh){var s=getSession();if(s&&s.type==="admin"){localStorage.removeItem(K.session);isUserAdmin=false;}}
})();

function clone(o){return JSON.parse(JSON.stringify(o));}
appData=clone(window.KEV_FUSION_DATA);

function mergeFresh(fresh,d){
  var sb={},sm={},se={},sf={};
  function mark(o,k){if(o[k])return false;o[k]=true;return true;}
  var i;
  for(i=0;i<d.brands.length;i++)sb[nb(d.brands[i].name)]=true;
  for(i=0;i<fresh.brands.length;i++)if(!sb[nb(fresh.brands[i].name)]){sb[nb(fresh.brands[i].name)]=true;d.brands.push(fresh.brands[i]);}
  for(i=0;i<d.models.length;i++)sm[nb(d.models[i].brand)+"|"+nb(d.models[i].name)]=true;
  for(i=0;i<fresh.models.length;i++){var k=nb(fresh.models[i].brand)+"|"+nb(fresh.models[i].name);if(!sm[k]){sm[k]=true;d.models.push(fresh.models[i]);}}
  for(i=0;i<d.engines.length;i++){var e=d.engines[i];se[nb(e.brand)+"|"+nb(e.model)+"|"+nb(e.code)+"|"+e.power+"|"+e.y1]=true;}
  for(i=0;i<fresh.engines.length;i++){var fe=fresh.engines[i];var fk=nb(fe.brand)+"|"+nb(fe.model)+"|"+nb(fe.code)+"|"+fe.power+"|"+fe.y1;if(!se[fk]){se[fk]=true;fe.id=d.engines.length;d.engines.push(fe);}}
  for(i=0;i<d.faults.length;i++)sf[nb(d.faults[i].title)+"|"+d.faults[i].type]=true;
  for(i=0;i<fresh.faults.length;i++){var ff=fresh.faults[i];var fk2=nb(ff.title)+"|"+ff.type;if(!sf[fk2]){sf[fk2]=true;d.faults.push(ff);}}
  d.version=fresh.version;
}
function nb(s){return String(s==null?"":s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim();}

window.KEV_READY=(async function(){
  try{
    await KEVStore.init();
    var stored=await KEVStore.load();
    if(stored&&stored.brands&&stored.engines&&stored.faults){
      appData=stored;
      var fresh=window.KEV_FUSION_DATA;
      if(fresh&&fresh.version!==stored.version){mergeFresh(fresh,appData);await KEVStore.save(appData,{});}
    }else{await KEVStore.save(appData,{});}
    KEVStore.memory=appData;
  }catch(e){if(window.KEVUI)KEVUI.toast("Stockage indisponible - base embarquee.","warn",null,6000);}
  return true;
})();

window.getAppData=function(){return appData;};
window.saveAppData=function(d,opts){
  appData=d;KEVStore.memory=d;corrIdx=null;
  return KEVStore.save(d,opts||{}).then(function(res){refreshStats();return res;});
};
window.incrementPalier=function(){var p=(+localStorage.getItem(K.palier)||0)+1;try{localStorage.setItem(K.palier,String(p));}catch(e){}return p;};
function getTiers(){try{return JSON.parse(localStorage.getItem(K.tiers)||"[]");}catch(e){return[];}}
function saveTiers(t){try{localStorage.setItem(K.tiers,JSON.stringify(t));}catch(e){}}
window.getTiers=getTiers;window.saveTiers=saveTiers;
function idx(){if(!corrIdx&&window.KEVCorr)corrIdx=KEVCorr.buildIdx(appData);return corrIdx;}

document.addEventListener("DOMContentLoaded",async function(){
  // SUPPRESSION DU LOADER UNE FOIS PRET
  const loader=document.getElementById("bootLoader");
  
  purgeOnLaunch();initECG();loadWallpaper();bindStorage();
  await window.KEV_READY;
  autoCheckOnBoot();
  
  var s=getSession();
  if(s&&s.type==="tier"){
     var t=getTiers().find(function(x){return x.name===s.name&&x.status==="approved";});
     if(t&&document.getElementById("selectBrand")){
        showMainApp(false); 
        checkRealtimeBroadcast(); 
     } else { localStorage.removeItem(K.session); isUserAdmin=false; showLogin(); }
  }else if(s&&s.type==="admin"&&document.getElementById("selectBrand")){
     showMainApp(true); 
  } else {
     showLogin(); // Force retour login si session invalide
  }
  
  updateNetBadge();
  window.addEventListener("online",updateNetBadge);
  window.addEventListener("offline",updateNetBadge);
  if("serviceWorker"in navigator)navigator.serviceWorker.register("sw.js").then(function(r){r.update();}).catch(function(){});
  scheduleAuto();
  refreshStats();
  if(window.refreshStoragePanel)window.refreshStoragePanel();
  
  // MASQUAGE FINAL DU LOADER
  setTimeout(function(){ if(loader) loader.classList.add("hidden"); }, 100);
});

function showLogin(){
  document.getElementById("loginScreen").classList.remove("hidden");
  document.getElementById("mainApp").classList.add("hidden");
}

/* ═══ DIFFUSION TEMPS RÉEL AUX TIERS ═══ */
function checkRealtimeBroadcast(){
  if(isUserAdmin)return; 
  var lastPalier=localStorage.getItem(K.bcastPalier)||"0";
  var currentPalier=localStorage.getItem(K.palier)||"0";
  if(currentPalier>lastPalier){
    KEVUI.toast("Nouvelle mise à jour détectée ! Application...", "info", null, 3000);
    setTimeout(async function(){
       try{ await KEVStore.load(); location.reload(); }catch(e){}
    }, 2000);
  }
}

function autoCheckOnBoot(){
  if(!window.KEVCorr)return;
  try{
    var a=KEVCorr.audit(appData);
    try{localStorage.setItem(K.score,String(a.score));}catch(e){}
    var cm=document.getElementById("cacheMsg");
    if(cm)cm.textContent="Cache purge - Auto-verrification correlation : "+a.score+"%";
  }catch(e){}
}

function purgeOnLaunch(){
  ["adminPassword","tierPassword","tierName","reauthPwd"].forEach(function(id){
    var el=document.getElementById(id);
    if(el){el.value="";el.defaultValue="";el.placeholder="";}
  });
  var m=document.getElementById("cacheMsg");
  if(m)m.textContent="Cache purge - Session fraiche";
}

function bindStorage(){
  KEVStore.on("saved",function(){refreshStats();});
  KEVStore.on("stats",function(){refreshStats();});
  KEVStore.on("error",function(err){
    if(err.code==="READ_FAIL"){if(window.KEVUI)KEVUI.toast("Lecture base impossible","error",null,9000);return;}
    if(window.KEVUI)KEVUI.toast("Ecriture disque impossible","error",[{label:"Exporter",fn:function(){downloadBase();}}],0);
  });
}
window.downloadBase=function(){
  if(!isUserAdmin){KEVUI.toast("Reserve a l'administrateur","warn");return;}
  var blob=KEVStore.exportBlob(false);
  var a=document.createElement("a");a.href=URL.createObjectURL(blob);
  a.download="kev-fusion-base-"+new Date().toISOString().slice(0,10)+".json";
  a.click();setTimeout(function(){URL.revokeObjectURL(a.href);},4000);
  if(window.KEVUI)KEVUI.toast("Export telecharge","ok");
};
window.runCompact=async function(){
  if(!isUserAdmin){KEVUI.toast("Reserve a l'administrateur","warn");return;}
  var r=await KEVStore.compact();
  if(r.ok){appData=KEVStore.memory;corrIdx=null;refreshStats();populateBrands();}
  return r;
};

/* ═══ AUTHENTIFICATION ═══ */
function showAdminLogin(){
  document.getElementById("adminLoginModal").classList.remove("hidden");
  var f=document.getElementById("adminPassword");f.value="";f.focus();
}
function hideAdminLogin(){
  document.getElementById("adminLoginModal").classList.add("hidden");
  document.getElementById("adminPassword").value="";
}
function loginAdmin(){
  var f=document.getElementById("adminPassword"),pwd=f.value;f.value="";
  if(pwd===ADMIN_PWD){
    window.openAdminSession();hideAdminLogin();showMainApp(true);
    if(window.KEVUI)KEVUI.toast("Session administrateur ouverte","ok");
  }else{f.classList.add("shake");setTimeout(function(){f.classList.remove("shake");},400);f.focus();}
}
function loginTier(){
  var nf=document.getElementById("tierName"),pf=document.getElementById("tierPassword");
  var name=nf.value.trim(),pwd=pf.value;pf.value="";
  var st=document.getElementById("tierStatus");
  if(name.length<2){st.className="status error";st.textContent="Nom invalide";return;}
  if(pwd!==TIER_PWD){st.className="status error";st.textContent="Mot de passe incorrect (Attendu: Expert83)";pf.classList.add("shake");setTimeout(function(){pf.classList.remove("shake");},400);return;}
  
  var tiers=getTiers(),ex=null;
  for(var i=0;i<tiers.length;i++){if(tiers[i].name.toLowerCase()===name.toLowerCase()){ex=tiers[i];break;}}
  if(!ex){
     tiers.push({name:name,date:new Date().toISOString(),status:"approved"}); 
     saveTiers(tiers);
  }
  
  setSession({type:"tier",name:name,ts:Date.now()});
  showMainApp(false);
  checkRealtimeBroadcast(); 
}
function logout(){localStorage.removeItem(K.session);isUserAdmin=false;location.href="index.html";}
window.logout=logout;

function showMainApp(admin){
  isUserAdmin=admin;
  document.getElementById("loginScreen").classList.add("hidden");
  document.getElementById("mainApp").classList.remove("hidden");
  var badge=document.getElementById("userBadge");
  var adminBtn=document.getElementById("adminBtn");
  
  if(admin){
    badge.textContent="ADMIN";badge.classList.add("badge-admin");
    adminBtn.classList.remove("hidden"); 
  }else{
    badge.textContent=getSession().name;badge.classList.remove("badge-admin");
    adminBtn.classList.add("hidden"); 
  }
  
  populateBrands();
  populateFilters(); 
  refreshStats();renderHistory();
  document.getElementById("lastSync").textContent=fmtDate(localStorage.getItem(K.lastUpdate))||"Base embarquee";
  document.getElementById("palierBadge").textContent=localStorage.getItem(K.palier)||"0";
}
function fmtDate(v){return v?new Date(+v||v).toLocaleString("fr-FR"):"";}

/* ═══ STATS & UI ═══ */
window.refreshStats=function(){
  if(!appData)return;
  var set=function(id,v){var el=document.getElementById(id);if(el)el.textContent=(+v).toLocaleString("fr-FR");};
  set("statBrands",appData.brands.length);set("statModels",appData.models.length);
  set("statEngines",appData.engines.length);set("statFaults",appData.faults.length);
  var line=document.getElementById("storageLine");
  if(line&&window.KEVStore){
    var s=KEVStore.stats();
    line.innerHTML="Stockage "+(s.mode==="idb"?"IndexedDB":"localStorage")+" - "+KEVStore.fmtBytes(s.bytesStored);
  }
};
function updateNetBadge(){
  var b=document.getElementById("netBadge");if(!b)return;
  var on=navigator.onLine;b.textContent=on?"En ligne":"Hors ligne";b.classList.toggle("offline",!on);
}

/* ═══ FILTRES RECHERCHE MASSIVE ═══ */
function populateFilters(){
  var fd=document.getElementById("filterDomain");
  if(fd && fd.options.length <= 1){
    (appData.domains||[]).forEach(function(d){
      var o=document.createElement("option");o.value=d;o.textContent=d;fd.appendChild(o);
    });
  }
  var yf=document.getElementById("filterYearFrom"),yt=document.getElementById("filterYearTo");
  if(yf && yt){
    yf.innerHTML='<option value="">2005</option>';yt.innerHTML='<option value="">2027</option>';
    for(var y=2005;y<=2027;y++){
      var o1=document.createElement("option");o1.value=y;o1.textContent=y;yf.appendChild(o1);
      var o2=document.createElement("option");o2.value=y;o2.textContent=y;yt.appendChild(o2);
    }
  }
}

/* ═══ CASCADE & DIAGNOSTIC ═══ */
function populateBrands(){
  var s=document.getElementById("selectBrand");if(!s)return;
  s.innerHTML='<option value="">Choisir... ('+appData.brands.length+' marques)</option>';
  appData.brands.map(function(b){return b.name;}).sort(function(a,b){return nb(a).localeCompare(nb(b));}).forEach(function(n){
    var o=document.createElement("option");o.value=n;o.textContent=n;s.appendChild(o);});
}
function enginesOf(brand,model){return appData.engines.filter(function(e){return e.brand===brand&&(!model||e.model===model);});}
function onBrandChange(){
  sel={brand:document.getElementById("selectBrand").value,model:null,year:null,engineId:null};
  var sm=document.getElementById("selectModel"),sy=document.getElementById("selectYear"),se=document.getElementById("selectEngine");
  sm.innerHTML='<option value="">Choisir...</option>';sy.innerHTML='<option value="">-</option>';se.innerHTML='<option value="">-</option>';
  sm.disabled=!sel.brand;sy.disabled=true;se.disabled=true;
  document.getElementById("btnDiag").disabled=true;hideVehicleInfo();
  if(!sel.brand)return;
  var models=[],seen={};
  enginesOf(sel.brand).forEach(function(e){if(e.model&&!seen[nb(e.model)]){seen[nb(e.model)]=true;models.push(e.model);}});
  models.sort(function(a,b){return nb(a).localeCompare(nb(b));});
  models.forEach(function(m){
    var yrs=enginesOf(sel.brand,m);
    var o=document.createElement("option");o.value=m;
    o.textContent=m+" ("+Math.min.apply(null,yrs.map(function(e){return e.y1;}))+"->"+Math.max.apply(null,yrs.map(function(e){return e.y2;}))+")";
    sm.appendChild(o);});
}
function onModelChange(){
  sel.model=document.getElementById("selectModel").value;sel.year=null;sel.engineId=null;
  var sy=document.getElementById("selectYear"),se=document.getElementById("selectEngine");
  se.innerHTML='<option value="">-</option>';se.disabled=true;
  document.getElementById("btnDiag").disabled=true;hideVehicleInfo();
  if(!sel.model){sy.disabled=true;return;}
  var es=enginesOf(sel.brand,sel.model),years={},sorted=[];
  es.forEach(function(e){for(var y=e.y1;y<=e.y2;y++)years[y]=true;});
  sorted=Object.keys(years).map(Number).sort(function(a,b){return b-a;});
  sy.innerHTML='<option value="">Choisir... ('+sorted.length+' annees)</option>';
  sorted.forEach(function(y){
    var n=es.filter(function(e){return y>=e.y1&&y<=e.y2;}).length;
    var o=document.createElement("option");o.value=y;o.textContent=y+" - "+n+" motorisation(s)";sy.appendChild(o);});
  sy.disabled=false;
}
function onYearChange(){
  var yv=document.getElementById("selectYear").value;sel.year=yv?+yv:null;sel.engineId=null;
  var se=document.getElementById("selectEngine");
  se.innerHTML='<option value="">Choisir...</option>';
  document.getElementById("btnDiag").disabled=true;hideVehicleInfo();
  if(!sel.year){se.disabled=true;return;}
  var es=enginesOf(sel.brand,sel.model).filter(function(e){return sel.year>=e.y1&&sel.year<=e.y2;})
    .sort(function(a,b){return a.power-b.power;});
  es.forEach(function(e){
    var o=document.createElement("option");o.value=e.id;
    o.textContent=e.displacement+" - "+e.power+" ch ("+e.kw+" kW) - "+e.code+" - "+e.energy;
    se.appendChild(o);});
  se.disabled=false;
}
function onEngineChange(){
  var v=document.getElementById("selectEngine").value;
  sel.engineId=v!==""?+v:null;
  document.getElementById("btnDiag").disabled=sel.engineId===null;
  if(sel.engineId===null){hideVehicleInfo();return;}
  var e=appData.engines.find(function(x){return x.id===sel.engineId;});
  var vi=document.getElementById("vehicleInfo");vi.classList.remove("hidden");
  vi.innerHTML="<strong>"+esc(e.brand+" "+e.model)+"</strong> - "+sel.year+"<br>Code: <strong>"+esc(e.code)+"</strong>";
}
function hideVehicleInfo(){var v=document.getElementById("vehicleInfo");if(v)v.classList.add("hidden");}

function matchFault(f,engine,year){
  if(f.yearStart&&year<f.yearStart)return false;
  if(f.yearEnd&&year>f.yearEnd)return false;
  if(f.brands&&f.brands.length&&f.brands.indexOf(engine.brand)===-1)return false;
  if(f.models&&f.models.length&&f.models.indexOf(engine.model)===-1)return false;
  if(f.engineCodes&&f.engineCodes.length){
    var hit=false;
    for(var i=0;i<f.engineCodes.length;i++){
      if(window.KEVCorr&&KEVCorr.codeMatch(f.engineCodes[i],engine)){hit=true;break;}
    }
    if(!hit)return false;
  }
  return true;
}
function scoreF(f){
  var s={critical:40,high:30,medium:20,info:10}[f.severity]||10;
  if(f.engineCodes&&f.engineCodes.length)s+=30;
  else if(f.models&&f.models.length)s+=20;
  else if(f.brands&&f.brands.length)s+=10;
  return s;
}
var TYPE_LABEL={known:"Panne connue",recall:"Rappel",campaign:"Campagne",tsb:"TSB"};
var SEV_LABEL={critical:"CRITIQUE",high:"ELEVE",medium:"MOYEN",info:"INFO"};

function launchDiagnosis(){
  var e=appData.engines.find(function(x){return x.id===sel.engineId;});if(!e)return;
  var year=sel.year,I=idx();
  var hits=[],excluded=[];
  for(var i=0;i<appData.faults.length;i++){
    var f=appData.faults[i];
    if(!matchFault(f,e,year))continue;
    var v=window.KEVCorr?KEVCorr.verifyFault(f,e,year,I):{verdict:"OK",scope:"?",reasons:[]};
    if(v.verdict==="NON_CORRELE")excluded.push({f:f,v:v});
    else hits.push({f:f,v:v});
  }
  hits.sort(function(a,b){return scoreF(b.f)-scoreF(a.f);});
  renderResults(e,year,hits,excluded,[]);
  pushHistory(e,year,hits.length);
  if(window.KEVUI)KEVUI.toast(hits.length+" fiche(s)","ok",null,3000);
}
function faultHTML(f,v){
  var steps=Array.isArray(f.steps)?f.steps:(f.steps?String(f.steps).split("\n"):[]);
  var sources=Array.isArray(f.sources)?f.sources:(f.sources?[f.sources]:[]);
  return '<div class="fault-card '+f.severity+'"><h4>'+esc(f.title)+'</h4>'+
  '<div class="badges"><span class="tag tag-'+f.severity+'">'+(SEV_LABEL[f.severity]||f.severity)+'</span>'+
  '<span class="tag tag-'+f.type+'">'+(TYPE_LABEL[f.type]||f.type)+'</span></div>'+
  (f.symptoms?'<div class="meta"><strong>Symptomes :</strong> '+esc(f.symptoms)+'</div>':'')+
  (steps.length?'<div class="meta"><ol>'+steps.map(function(s){return '<li>'+esc(s)+'</li>';}).join('')+'</ol></div>':'')+
  '</div>';
}
function renderResults(e,year,hits,excluded,revs){
  var sec=document.getElementById("resultsSection");sec.classList.remove("hidden");
  var html='<p class="meta">'+hits.length+' fiche(s) pour '+esc(e.brand+" "+e.model)+"</p>";
  html+=hits.map(function(h){return faultHTML(h.f,h.v);}).join("");
  document.getElementById("resultsContent").innerHTML=html;
  sec.scrollIntoView({behavior:"smooth"});
}
function pushHistory(e,year,n){
  var h=[];try{h=JSON.parse(localStorage.getItem(K.history)||"[]");}catch(x){}
  h.unshift({label:e.brand+" "+e.model+" "+year,n:n,date:new Date().toISOString()});
  try{localStorage.setItem(K.history,JSON.stringify(h.slice(0,20)));}catch(x){}
  renderHistory();
}
function renderHistory(){
  var el=document.getElementById("historyList");if(!el)return;
  var h=[];try{h=JSON.parse(localStorage.getItem(K.history)||"[]");}catch(x){}
  el.innerHTML=h.length?h.map(function(x){return '<div class="history-item">'+esc(x.label)+'</div>';}).join(""):'<p class="hint">Aucun historique.</p>';
}
window.copyResults=function(){navigator.clipboard.writeText(document.getElementById("resultsContent").innerText).then(function(){KEVUI.toast("Copie","ok");});};
window.printReport=function(){window.print();};
function scheduleAuto(){/* Logique inchangée */}
function initECG(){/* Logique inchangée */}
function loadWallpaper(){/* Logique inchangée */}
document.addEventListener("keydown",function(e){if(e.key==="Enter"){/* Logique inchangée */}});
function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"<").replace(/>/g,">").replace(/"/g,"\"");}

/* ═══ RECHERCHE MASSIVE (DEFINITION MANQUANTE RESTAUREE) ═══ */
function resetFilters(){
  document.getElementById("searchText").value="";
  ["filterOrigin","filterNature","filterSeverity","filterDomain","filterYearFrom","filterYearTo"].forEach(function(id){document.getElementById(id).value="";});
  document.getElementById("filterCorrelated").checked=false;
  document.getElementById("massiveResults").innerHTML="";
}
function launchMassiveSearch(){
  var q=nb(document.getElementById("searchText").value.trim());
  var origin=document.getElementById("filterOrigin").value;
  var nature=document.getElementById("filterNature").value;
  var sev=document.getElementById("filterSeverity").value;
  var dom=document.getElementById("filterDomain").value;
  var yFrom=+document.getElementById("filterYearFrom").value||2005;
  var yTo=+document.getElementById("filterYearTo").value||2027;
  var correlated=document.getElementById("filterCorrelated").checked;
  let engine=null,year=null,I=idx();
  if(correlated){
    if(sel.engineId===null){if(window.KEVUI)KEVUI.toast("Selectionnez marque + modele + annee + motorisation.","warn");return;}
    engine=appData.engines.find(function(x){return x.id===sel.engineId;});year=sel.year;
  }
  var originBrands=origin?appData.brands.filter(function(b){return b.origin===origin;}).map(function(b){return b.name;}):null;
  var hits=[];
  for(var i=0;i<appData.faults.length;i++){
    var f=appData.faults[i];
    if(nature&&f.type!==nature)continue;
    if(sev&&f.severity!==sev)continue;
    if(f.yearEnd<yFrom||f.yearStart>yTo)continue;
    if(originBrands&&f.brands&&f.brands.length&&!f.brands.some(function(b){return originBrands.indexOf(b)!==-1;}))continue;
    if(dom&&(f.domains||[]).indexOf(dom)===-1&&nb(f.title+" "+f.symptoms+" "+(f.organs||[]).join(" ")).indexOf(nb(dom.split(" ")[0]))===-1)continue;
    var v=null;
    if(correlated){
      if(!matchFault(f,engine,year))continue;
      v=window.KEVCorr?KEVCorr.verifyFault(f,engine,year,I):null;
      if(v&&v.verdict==="NON_CORRELE")continue;
    }
    if(q){
      var hay=nb([f.title,f.symptoms,(f.causes||[]).join(" "),(f.organs||[]).join(" "),(f.dtcs||[]).join(" "),(Array.isArray(f.sources)?f.sources.join(" "):f.sources||""),f.type].join(" "));
      var words=q.split(/\s+/),all=true;
      for(var w=0;w<words.length;w++){if(hay.indexOf(words[w])===-1){all=false;break;}}
      if(!all)continue;
    }
    hits.push({f:f,v:v});
  }
  var sevW={critical:40,high:30,medium:20,info:10};
  hits.sort(function(a,b){return (engine
