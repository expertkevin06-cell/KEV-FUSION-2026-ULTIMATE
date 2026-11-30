/* KEV FUSION 2026 v3.9 - APP FINAL
   Purge cache lancement / Auto-gap admin / Broadcast tiers / MDP tiers dynamique */
"use strict";
var ADMIN_PWD="Kevin83600";
var TIER_PWD_DEFAULT="Expert83";
var K={session:"kevf_session",tiers:"kevf_tiers",palier:"kevf_palier",
lastUpdate:"kevf_last_update",wp:"kevf_wallpaper",ecg:"kevf_ecg_color",
history:"kevf_history",broadcastTs:"kevf_broadcast_ts",seenBroadcastTs:"kevf_seen_broadcast_ts",
remoteTs:"kevf_remote_ts",tierPwd:"kevf_tier_pwd",manualTier:"kevf_manual_tier",
bcastIncludePwd:"kevf_bcast_include_pwd"};
var appData=null,sel={brand:null,model:null,year:null,engineId:null},isUserAdmin=false;
var fState={brand:"",year:"",model:"",engineId:null};

function $(id){return document.getElementById(id);}
function safeSet(id,val){var el=$(id);if(el)el.value=val;}
function safeText(id,text){var el=$(id);if(el)el.textContent=text;}
function nb(s){return String(s==null?"":s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim();}
function clone(o){try{return JSON.parse(JSON.stringify(o));}catch(e){return {brands:[],models:[],engines:[],faults:[],revisions:[]};}}

/* ═══ MOT DE PASSE TIERS DYNAMIQUE ═══ */
window.getTierPwd=function(){
  try{var p=localStorage.getItem(K.tierPwd);if(p&&p.length>=4)return p;}catch(e){}
  return TIER_PWD_DEFAULT;
};
window.setTierPwd=function(p){
  if(!p||p.length<4)return false;
  try{localStorage.setItem(K.tierPwd,p);}catch(e){return false;}
  return true;
};

/* ═══ SESSION ═══ */
function getSession(){try{return JSON.parse(localStorage.getItem(K.session));}catch(e){return null;}}
function setSession(s){try{localStorage.setItem(K.session,JSON.stringify(s));}catch(e){}}
window.isAdmin=function(){return isUserAdmin;};
window.openAdminSession=function(){isUserAdmin=true;setSession({type:"admin",ts:Date.now()});};

(function(){
  var fresh=true;
  try{fresh=sessionStorage.getItem("kevf_boot")!=="1";sessionStorage.setItem("kevf_boot","1");}catch(e){}
  if(fresh){
    var s=getSession();
    if(s&&s.type==="admin")localStorage.removeItem(K.session);
  }
})();

appData=clone(window.KEV_FUSION_DATA);

/* ═══ FUSION SANS DOUBLON ═══ */
function mergeBase(src,dst){
  var added={brands:0,models:0,engines:0,faults:0,revisions:0};
  if(!src)return added;
  var sb={},sm={},se={},sf={},sr={},i;
  for(i=0;i<(dst.brands||[]).length;i++)sb[nb(dst.brands[i].name)]=true;
  for(i=0;i<(dst.models||[]).length;i++)sm[nb(dst.models[i].brand)+"|"+nb(dst.models[i].name)]=true;
  for(i=0;i<(dst.engines||[]).length;i++){var de=dst.engines[i];se[nb(de.brand)+"|"+nb(de.model)+"|"+nb(de.code)+"|"+(+de.power||0)+"|"+(+de.y1||0)]=true;}
  for(i=0;i<(dst.faults||[]).length;i++){var df=dst.faults[i];sf[nb(df.title)+"|"+(df.type||"known")]=true;}
  for(i=0;i<(dst.revisions||[]).length;i++){var dr=dst.revisions[i];sr[nb(dr.organe)+"|"+nb(dr.family)]=true;}
  (src.brands||[]).forEach(function(b){var k=nb(b.name);if(k&&!sb[k]){sb[k]=true;dst.brands.push(b);added.brands++;}});
  (src.models||[]).forEach(function(m){var k=nb(m.brand)+"|"+nb(m.name);if(m.name&&!sm[k]){sm[k]=true;dst.models.push(m);added.models++;}});
  (src.engines||[]).forEach(function(e){if(!e.model)return;var k=nb(e.brand)+"|"+nb(e.model)+"|"+nb(e.code)+"|"+(+e.power||0)+"|"+(+e.y1||0);if(!se[k]){se[k]=true;e.id=dst.engines.length;dst.engines.push(e);added.engines++;}});
  (src.faults||[]).forEach(function(f){var k=nb(f.title)+"|"+(f.type||"known");if(!sf[k]){sf[k]=true;dst.faults.push(f);added.faults++;}});
  (src.revisions||[]).forEach(function(r){var k=nb(r.organe)+"|"+nb(r.family);if(!sr[k]){sr[k]=true;dst.revisions.push(r);added.revisions++;}});
  return added;
}
function sumAdded(a){return a.brands+a.models+a.engines+a.faults+a.revisions;}

/* ═══ BOOT DONNEES ═══ */
window.KEV_READY=(async function(){
  try{
    await KEVStore.init();
    var stored=await KEVStore.load();
    if(stored&&stored.brands&&stored.engines){
      appData=stored;
      var fresh=window.KEV_FUSION_DATA;
      if(fresh&&fresh.version!==stored.version){
        mergeBase(fresh,appData);
        await KEVStore.save(appData,{});
      }
    }else{await KEVStore.save(appData,{});}
    KEVStore.memory=appData;
  }catch(e){if(window.KEVUI)KEVUI.toast("Stockage basique actif","warn",null,4000);}
  return true;
})();

window.getAppData=function(){return appData;};
window.saveAppData=function(d,opts){
  appData=d;KEVStore.memory=d;
  return KEVStore.save(d,opts||{}).then(function(res){
    refreshStats();
    return res||{ok:true};
  }).catch(function(err){
    return {ok:false,error:err.message};
  });
};
window.incrementPalier=function(){var p=(+localStorage.getItem(K.palier)||0)+1;try{localStorage.setItem(K.palier,String(p));}catch(e){}return p;};
function getTiers(){try{return JSON.parse(localStorage.getItem(K.tiers)||"[]");}catch(e){return[];}}
function saveTiers(t){try{localStorage.setItem(K.tiers,JSON.stringify(t));}catch(e){}}
window.getTiers=getTiers;window.saveTiers=saveTiers;
function findTier(name){
  var tiers=getTiers();
  for(var i=0;i<tiers.length;i++){if(nb(tiers[i].name)===nb(name))return tiers[i];}
  return null;
}

/* ═══ PURGE CACHE A CHAQUE LANCEMENT ═══ */
function purgeCachesOnLaunch(){
  if("caches"in window){
    caches.keys().then(function(ns){
      return Promise.all(ns.map(function(n){return caches.delete(n);}));
    }).catch(function(){});
  }
  ["adminPassword","tierPassword","tierName"].forEach(function(id){
    var el=$(id);if(el){el.value="";el.placeholder="";}
  });
  var m=$("cacheMsg");
  if(m)m.textContent="Cache purge - Session fraiche";
}

/* ═══ BROADCAST : RECUPERATION DISTANTE ═══ */
async function fetchRemoteBroadcast(){
  try{
    var url=new URL("broadcast.json",location.href).href+"?kev="+Date.now();
    var r=await fetch(url,{cache:"no-store"});
    if(!r.ok)return null;
    var j=await r.json();
    return j||null;
  }catch(e){return null;}
}
async function syncBroadcast(isTier){
  var reloadKey="kevf_sync_reload";
  var already=false;
  try{already=sessionStorage.getItem(reloadKey)==="1";}catch(e){}
  var needReload=false;
  var addedTotal=0;

  if(navigator.onLine){
    var rb=await fetchRemoteBroadcast();
    if(rb&&rb.ts){
      var lastRemote=+localStorage.getItem(K.remoteTs)||0;
      if(+rb.ts>lastRemote){
        if(rb.base){
          var added=mergeBase(rb.base,appData);
          addedTotal+=sumAdded(added);
          if(addedTotal>0)await window.saveAppData(appData,{});
        }
        if(rb.tierPwd){try{localStorage.setItem(K.tierPwd,String(rb.tierPwd));}catch(e){}}
        if(rb.palier){
          var cp=+localStorage.getItem(K.palier)||0;
          if(+rb.palier>cp){try{localStorage.setItem(K.palier,String(rb.palier));}catch(e){}}
        }
        try{localStorage.setItem(K.remoteTs,String(rb.ts));}catch(e){}
        if(addedTotal>0)needReload=true;
      }
    }
  }

  var cur=localStorage.getItem(K.broadcastTs)||"";
  var seen=localStorage.getItem(K.seenBroadcastTs)||"";
  if(cur&&cur!==seen){
    try{localStorage.setItem(K.seenBroadcastTs,cur);}catch(e){}
    needReload=true;
  }

  if(needReload&&isTier&&!already){
    try{sessionStorage.setItem(reloadKey,"1");}catch(e){}
    if(window.KEVUI)KEVUI.toast("Mise a jour recue de l administrateur - application...","info",null,3000);
    setTimeout(function(){location.reload();},1400);
    return true;
  }
  if(already&&!needReload){try{sessionStorage.removeItem(reloadKey);}catch(e){}}
  if(addedTotal>0&&!isTier){
    if(window.KEVUI)KEVUI.toast("Base distante fusionnee : +"+addedTotal+" elements","ok",null,4000);
  }
  return false;
}
window.syncBroadcast=syncBroadcast;

/* ═══ INIT ═══ */
document.addEventListener("DOMContentLoaded",async function(){
  purgeCachesOnLaunch();initECG();loadWallpaper();bindStorage();
  await window.KEV_READY;

  var s=getSession();
  if(s&&s.type==="tier"){
    var t=findTier(s.name);
    var manual=localStorage.getItem(K.manualTier)==="1";
    if(!t){
      if(manual){localStorage.removeItem(K.session);showLoginMessage("Compte inconnu - demande en attente de validation.");}
      else{
        t={name:s.name,date:new Date().toISOString(),status:"approved",lastLogin:Date.now()};
        var tt=getTiers();tt.push(t);saveTiers(tt);
      }
    }
    if(t){
      if(t.status==="refused"){localStorage.removeItem(K.session);showLoginMessage("Acces REFUSE par l administrateur pour \""+t.name+"\".");}
      else if(t.status==="revoked"){localStorage.removeItem(K.session);showLoginMessage("Acces REVOQUE par l administrateur pour \""+t.name+"\".");}
      else if(t.status==="pending"){localStorage.removeItem(K.session);showLoginMessage("Demande de \""+t.name+"\" EN ATTENTE de validation admin.");}
      else if($("selectBrand")){
        t.lastLogin=Date.now();
        var all=getTiers();for(var i=0;i<all.length;i++){if(nb(all[i].name)===nb(t.name))all[i]=t;}saveTiers(all);
        showMainApp(false);
        syncBroadcast(true);
      }
    }
  }else if(s&&s.type==="admin"&&$("selectBrand")){
    showMainApp(true);
    syncBroadcast(false);
    maybeAutoGap();
  }

  updateNetBadge();
  window.addEventListener("online",updateNetBadge);
  window.addEventListener("offline",updateNetBadge);
  if("serviceWorker"in navigator)navigator.serviceWorker.register("sw.js").then(function(r){r.update();}).catch(function(){});
  refreshStats();
  if(window.refreshStoragePanel)window.refreshStoragePanel();
  setTimeout(initMassiveFilters,100);
});

function showLoginMessage(msg){
  var st=$("tierStatus");
  if(st){st.className="status error";st.textContent=msg;}
  var ls=$("loginScreen");if(ls)ls.classList.remove("hidden");
  var ma=$("mainApp");if(ma)ma.classList.add("hidden");
}

/* ═══ AUTO-GAP AU LANCEMENT ADMIN ═══ */
function maybeAutoGap(){
  try{
    if(sessionStorage.getItem("kevf_autogap")==="1")return;
    sessionStorage.setItem("kevf_autogap","1");
  }catch(e){}
  setTimeout(function(){
    if(window.runAutoGapIntegration)window.runAutoGapIntegration();
  },1500);
}

function bindStorage(){
  KEVStore.on("saved",function(){refreshStats();});
  KEVStore.on("error",function(err){if(window.KEVUI)KEVUI.toast("Erreur stockage","error");});
}
window.downloadBase=function(){
  if(!isUserAdmin){if(window.KEVUI)KEVUI.toast("Admin requis","warn");return;}
  var blob=KEVStore.exportBlob(false);var a=document.createElement("a");
  a.href=URL.createObjectURL(blob);a.download="kev-base.json";a.click();
  setTimeout(function(){URL.revokeObjectURL(a.href);},4000);
};
window.runCompact=async function(){
  if(!isUserAdmin)return {ok:false};
  var r=await KEVStore.compact();
  if(r.ok){appData=KEVStore.memory;refreshStats();populateBrands();}
  return r;
};

/* ═══ AUTH ═══ */
function showAdminLogin(){var m=$("adminLoginModal");if(m)m.classList.remove("hidden");var f=$("adminPassword");if(f)f.focus();}
function hideAdminLogin(){var m=$("adminLoginModal");if(m)m.classList.add("hidden");var f=$("adminPassword");if(f)f.value="";}
function loginAdmin(){
  var f=$("adminPassword"),pwd=f?f.value:"";if(f)f.value="";
  if(pwd===ADMIN_PWD){
    window.openAdminSession();hideAdminLogin();showMainApp(true);
    syncBroadcast(false);maybeAutoGap();
    if(window.KEVUI)KEVUI.toast("Admin OK","ok");
  }else{if(f){f.classList.add("shake");setTimeout(function(){f.classList.remove("shake");},400);}}
}
function loginTier(){
  var nf=$("tierName"),pf=$("tierPassword");
  var name=nf?nf.value.trim():"";
  var pwd=pf?pf.value:"";
  if(pf)pf.value="";
  var st=$("tierStatus");
  if(name.length<2||name.length>24){if(st){st.className="status error";st.textContent="Prenom invalide (2-24 lettres)";}return;}
  if(pwd!==window.getTierPwd()){
    if(st){st.className="status error";st.textContent="Mot de passe tiers incorrect";}
    if(pf){pf.classList.add("shake");setTimeout(function(){pf.classList.remove("shake");},400);}
    return;
  }
  var tiers=getTiers(),ex=null;
  for(var i=0;i<tiers.length;i++){if(nb(tiers[i].name)===nb(name)){ex=tiers[i];break;}}
  var manual=localStorage.getItem(K.manualTier)==="1";
  if(!ex){
    ex={name:name,date:new Date().toISOString(),status:manual?"pending":"approved",lastLogin:Date.now()};
    tiers.push(ex);saveTiers(tiers);
    if(manual){if(st){st.className="status success";st.textContent="Demande envoyee - en attente de validation admin";}return;}
  }
  if(ex.status==="refused"){if(st){st.className="status error";st.textContent="Acces REFUSE par l administrateur";}return;}
  if(ex.status==="revoked"){if(st){st.className="status error";st.textContent="Acces REVOQUE par l administrateur";}return;}
  if(ex.status==="pending"){if(st){st.className="status success";st.textContent="Demande EN ATTENTE de validation admin";}return;}
  ex.lastLogin=Date.now();saveTiers(tiers);
  setSession({type:"tier",name:ex.name,ts:Date.now()});
  showMainApp(false);
  syncBroadcast(true);
}
function logout(){localStorage.removeItem(K.session);isUserAdmin=false;location.href="index.html";}
window.logout=logout;

function showMainApp(admin){
  isUserAdmin=admin;
  var ls=$("loginScreen"),ma=$("mainApp");
  if(ls)ls.classList.add("hidden");
  if(ma)ma.classList.remove("hidden");
  var badge=$("userBadge"),btn=$("adminBtn");
  if(admin){if(badge){badge.textContent="ADMIN";badge.classList.add("badge-admin");}if(btn)btn.classList.remove("hidden");}
  else{
    var s=getSession();
    if(badge){badge.textContent=s?s.name:"Tiers";badge.classList.remove("badge-admin");}
    if(btn)btn.classList.add("hidden");
  }
  populateBrands();populateFilters();refreshStats();renderHistory();
  safeText("lastSync",fmtDate(localStorage.getItem(K.lastUpdate))||"Embarquee");
  safeText("palierBadge",localStorage.getItem(K.palier)||"0");
}
function fmtDate(v){return v?new Date(+v||v).toLocaleString("fr-FR"):"-";}

/* ═══ STATS ═══ */
window.refreshStats=function(){
  if(!appData)return;
  safeText("statBrands",(appData.brands||[]).length);
  safeText("statModels",(appData.models||[]).length);
  safeText("statEngines",(appData.engines||[]).length);
  safeText("statFaults",(appData.faults||[]).length);
  var line=$("storageLine");
  if(line&&window.KEVStore){var s=KEVStore.stats();line.innerHTML="Stockage "+KEVStore.fmtBytes(s.bytesStored);}
};
function updateNetBadge(){
  var b=$("netBadge");if(!b)return;
  b.textContent=navigator.onLine?"En ligne":"Hors ligne";
  b.classList.toggle("offline",!navigator.onLine);
}
function populateFilters(){
  var fd=$("filterDomain");
  if(fd&&fd.options.length<=1&&(appData.domains||[]).length){
    fd.innerHTML='<option value="">Tous</option>';
    appData.domains.forEach(function(d){var o=document.createElement("option");o.value=d;o.textContent=d;fd.appendChild(o);});
  }
}
function populateBrands(){
  var s=$("selectBrand");if(!s)return;
  s.innerHTML='<option value="">Choisir... ('+(appData.brands||[]).length+')</option>';
  (appData.brands||[]).map(function(b){return b.name;}).sort(function(a,b){return nb(a).localeCompare(nb(b));}).forEach(function(n){
    var o=document.createElement("option");o.value=n;o.textContent=n;s.appendChild(o);
  });
}

/* ═══ CASCADE VEHICULE ═══ */
function enginesOf(b,m){return (appData.engines||[]).filter(function(e){return e.brand===b&&(!m||e.model===m);});}
function getModelYears(brand,model){
  var es=enginesOf(brand,model);
  if(!es.length)return "-";
  var min=Math.min.apply(null,es.map(function(e){return e.y1;}));
  var max=Math.max.apply(null,es.map(function(e){return e.y2;}));
  return min+"-"+max;
}
function onBrandChange(){
  sel={brand:$("selectBrand")?$("selectBrand").value:null,model:null,year:null,engineId:null};
  var sm=$("selectModel"),sy=$("selectYear"),se=$("selectEngine");
  if(sm){sm.innerHTML='<option value="">-</option>';sm.disabled=!sel.brand;}
  if(sy){sy.innerHTML='<option value="">-</option>';sy.disabled=true;}
  if(se){se.innerHTML='<option value="">-</option>';se.disabled=true;}
  var btn=$("btnDiag");if(btn)btn.disabled=true;hideVehicleInfo();hideMaintenance();
  if(!sel.brand)return;
  var models=[],seen={};
  enginesOf(sel.brand).forEach(function(e){if(e.model&&!seen[nb(e.model)]){seen[nb(e.model)]=true;models.push(e.model);}});
  models.sort(function(a,b){return nb(a).localeCompare(nb(b));}).forEach(function(m){
    if(sm){var o=document.createElement("option");o.value=m;o.textContent=m+" ("+getModelYears(sel.brand,m)+")";sm.appendChild(o);}
  });
}
function onModelChange(){
  sel.model=$("selectModel")?$("selectModel").value:null;sel.year=null;sel.engineId=null;
  var sy=$("selectYear"),se=$("selectEngine");
  if(se){se.innerHTML='<option value="">-</option>';se.disabled=true;}
  var btn=$("btnDiag");if(btn)btn.disabled=true;hideVehicleInfo();hideMaintenance();
  if(!sel.model){if(sy)sy.disabled=true;return;}
  var es=enginesOf(sel.brand,sel.model),years={},sorted=[];
  es.forEach(function(e){for(var y=e.y1;y<=e.y2;y++)years[y]=true;});
  sorted=Object.keys(years).map(Number).sort(function(a,b){return b-a;});
  if(sy){
    sy.innerHTML='<option value="">-</option>';
    sorted.forEach(function(y){
      var n=es.filter(function(e){return y>=e.y1&&y<=e.y2;}).length;
      var o=document.createElement("option");o.value=y;o.textContent=y+" ("+n+" mot.)";sy.appendChild(o);
    });
    sy.disabled=false;
  }
}
function onYearChange(){
  var yv=$("selectYear")?$("selectYear").value:null;sel.year=yv?+yv:null;sel.engineId=null;
  var se=$("selectEngine");if(se)se.innerHTML='<option value="">-</option>';
  var btn=$("btnDiag");if(btn)btn.disabled=true;hideVehicleInfo();hideMaintenance();
  if(!sel.year){if(se)se.disabled=true;return;}
  var es=enginesOf(sel.brand,sel.model).filter(function(e){return sel.year>=e.y1&&sel.year<=e.y2;}).sort(function(a,b){return a.power-b.power;});
  if(se){
    es.forEach(function(e){var o=document.createElement("option");o.value=e.id;o.textContent=e.displacement+" "+e.power+"ch ("+e.code+") "+e.energy;se.appendChild(o);});
    se.disabled=false;
  }
}
function onEngineChange(){
  var v=$("selectEngine")?$("selectEngine").value:null;sel.engineId=v!==""?+v:null;
  var btn=$("btnDiag");if(btn)btn.disabled=sel.engineId===null;
  if(sel.engineId===null){hideVehicleInfo();hideMaintenance();return;}
  var e=(appData.engines||[]).find(function(x){return x.id===sel.engineId;});
  var vi=$("vehicleInfo");
  if(vi&&e){vi.classList.remove("hidden");vi.innerHTML="<strong>"+esc(e.brand+" "+e.model)+"</strong> "+sel.year+"<br>"+esc(e.code)+" "+e.energy+" | "+e.power+" ch / "+e.kw+" kW";}
}
function hideVehicleInfo(){var v=$("vehicleInfo");if(v)v.classList.add("hidden");}
function hideMaintenance(){var m=$("maintenanceSection");if(m)m.classList.add("hidden");}

/* ═══ DIAGNOSTIC + ENTRETIEN ═══ */
function matchFault(f,e,y){
  if(!f||!e)return false;
  if(f.yearStart&&y<f.yearStart)return false;
  if(f.yearEnd&&y>f.yearEnd)return false;
  if(f.brands&&f.brands.length&&f.brands.indexOf(e.brand)===-1)return false;
  if(f.models&&f.models.length&&f.models.indexOf(e.model)===-1)return false;
  if(f.engineCodes&&f.engineCodes.length){
    var hit=false;
    for(var i=0;i<f.engineCodes.length;i++){if(window.KEVCorr&&KEVCorr.codeMatch(f.engineCodes[i],e)){hit=true;break;}}
    if(!hit)return false;
  }
  return true;
}
function scoreF(f){if(!f)return 0;var s={critical:40,high:30,medium:20,info:10}[f.severity]||10;if(f.engineCodes&&f.engineCodes.length)s+=30;else if(f.models&&f.models.length)s+=20;return s;}
var TYPE_LABEL={known:"Panne",recall:"Rappel",campaign:"Campagne",tsb:"TSB"};
var SEV_LABEL={critical:"CRITIQUE",high:"ELEVE",medium:"MOYEN",info:"INFO"};

function launchDiagnosis(){
  var e=(appData.engines||[]).find(function(x){return x.id===sel.engineId;});if(!e)return;
  var hits=[];
  (appData.faults||[]).forEach(function(f){if(matchFault(f,e,sel.year))hits.push(f);});
  hits.sort(function(a,b){return scoreF(b)-scoreF(a);});
  generateMaintenancePlan(e);
  renderResults(e,hits);pushHistory(e,hits.length);
  if(window.KEVUI)KEVUI.toast(hits.length+" fiche(s) correlee(s)","ok",null,2500);
}
function generateMaintenancePlan(engine){
  if(!engine)return;
  var sec=$("maintenanceSection");if(sec)sec.classList.remove("hidden");
  var content=$("maintenanceContent");if(!content)return;
  var energy=engine.energy||"Essence";
  var isEV=energy==="Electrique",isHybrid=energy==="Hybride"||energy==="PHEV",isDiesel=energy==="Diesel";
  var intervals={oilChange:isDiesel?20000:15000,airFilter:30000,fuelFilter:isDiesel?60000:90000,sparkPlugs:isDiesel?0:90000,timingBelt:120000,coolant:60000,brakeFluid:40000,cabinFilter:20000,transmissionOil:isHybrid?80000:100000,batteryHVCheck:isEV?40000:0};
  var customRevs=[];
  (appData.revisions||[]).forEach(function(r){
    if((!r.brands||!r.brands.length||r.brands.indexOf(engine.brand)!==-1)&&(!r.family||new RegExp(r.family,"i").test(engine.code+" "+engine.displacement)))customRevs.push(r);
  });
  function getInt(type,def){
    for(var i=0;i<customRevs.length;i++){if(nb(customRevs[i].organe).indexOf(nb(type))!==-1&&customRevs[i].newKm>0)return customRevs[i].newKm;}
    return def;
  }
  var rows=[],maxKm=200000,k;
  if(!isEV){var oi=getInt("huile",intervals.oilChange);for(k=oi;k<=maxKm;k+=oi)rows.push({op:"Vidange huile moteur + filtre",km:k,note:"Norme constructeur",critical:false});}
  var ai=getInt("air",intervals.airFilter);for(k=ai;k<=maxKm;k+=ai)rows.push({op:"Remplacement filtre a air",km:k,note:"Controle visuel",critical:false});
  if(!isEV){var fi=getInt("carburant",intervals.fuelFilter);for(k=fi;k<=maxKm;k+=fi)rows.push({op:"Remplacement filtre carburant",km:k,note:isDiesel?"Specifique Diesel":"Standard",critical:false});}
  if(!isDiesel&&!isEV){var pi=getInt("bougie",intervals.sparkPlugs);if(pi>0)for(k=pi;k<=maxKm;k+=pi)rows.push({op:"Remplacement bougies",km:k,note:"Iridium",critical:false});}
  var di=getInt("distribution",intervals.timingBelt);
  if(di>0){rows.push({op:"Controle/Reglage Distribution",km:di,note:"Courroie/Chaine",critical:true});if(di*2<=maxKm)rows.push({op:"Second controle Distribution",km:di*2,note:"Surveillance",critical:false});}
  var ci=getInt("refroidissement",intervals.coolant);for(k=ci;k<=maxKm;k+=ci)rows.push({op:"Liquide refroidissement",km:k,note:"Purge obligatoire",critical:false});
  var bi=getInt("frein",intervals.brakeFluid);for(k=bi;k<=maxKm;k+=bi)rows.push({op:"Liquide de frein",km:k,note:"Imperatif",critical:true});
  var ti=getInt("boite",intervals.transmissionOil);if(ti>0)for(k=ti;k<=maxKm;k+=ti)rows.push({op:"Huile boite de vitesses",km:k,note:"Selon type BVA",critical:false});
  if(isEV||isHybrid){var hi=getInt("batterie hv",intervals.batteryHVCheck);if(hi>0)for(k=hi;k<=maxKm;k+=hi)rows.push({op:"Diagnostic SOH Batterie HV",km:k,note:"Lecture BMS",critical:true});rows.push({op:"Inspection cables orange HV",km:40000,note:"Visuel",critical:true});}
  rows.push({op:"Plaquettes/freins",km:20000,note:"Chaque revision",critical:false,repeat:true});
  rows.push({op:"Rotation pneus / geometrie",km:20000,note:"Usure",critical:false,repeat:true});
  rows.push({op:"Test batterie 12V",km:20000,note:"CCA",critical:!isEV,repeat:true});
  rows.push({op:"Filtre habitacle",km:20000,note:"Clim",critical:false,repeat:true});
  rows.push({op:"Suspension/amortisseurs",km:60000,note:"Bruits",critical:false});
  rows.push({op:"Direction/cardans",km:80000,note:"Jeux",critical:false});
  rows.sort(function(a,b){return a.km-b.km;});
  var html='<div class="maint-header"><h4>Plan Entretien : '+esc(engine.brand+" "+engine.model)+" ("+esc(energy)+')</h4><p class="hint">Jusqu a 200 000 km - correlations revisions constructeur appliquees.</p></div>';
  html+='<table class="admin-table maint-table"><thead><tr><th>Km</th><th>Operation</th><th>Note</th></tr></thead><tbody>';
  rows.forEach(function(r){
    html+='<tr'+(r.critical?' class="row-critical"':'')+'><td><strong>'+r.km.toLocaleString("fr-FR")+' km</strong></td><td>'+(r.critical?"! ":"")+esc(r.op)+'</td><td>'+esc(r.note)+(r.repeat?' <span class="tag tag-info">Rep.</span>':'')+'</td></tr>';
  });
  html+='</tbody></table>';
  html+='<div class="btn-row" style="margin-top:10px;"><button class="btn btn-sm btn-ghost" onclick="copyMaintenance()">Copier</button><button class="btn btn-sm btn-primary" onclick="printMaintenance()">Imprimer PDF</button></div>';
  content.innerHTML=html;
}
window.copyMaintenance=function(){var c=$("maintenanceContent");if(c)navigator.clipboard.writeText(c.innerText).then(function(){if(window.KEVUI)KEVUI.toast("Plan copie","ok");});};
window.printMaintenance=function(){window.print();};

function faultHTML(f){
  if(!f)return "";
  var steps=Array.isArray(f.steps)?f.steps:(f.steps?String(f.steps).split("\n"):[]);
  return '<div class="fault-card '+f.severity+'"><h4>'+esc(f.title)+'</h4>'+
  '<div class="badges"><span class="tag tag-'+f.severity+'">'+(SEV_LABEL[f.severity]||"")+'</span><span class="tag tag-'+f.type+'">'+(TYPE_LABEL[f.type]||"")+'</span></div>'+
  (f.symptoms?'<div class="meta">'+esc(f.symptoms)+'</div>':'')+
  (steps.length?'<div class="meta"><ol>'+steps.map(function(s){return '<li>'+esc(s)+'</li>';}).join('')+'</ol></div>':'')+
  '</div>';
}
function renderResults(e,hits){
  var sec=$("resultsSection");if(sec)sec.classList.remove("hidden");
  var rc=$("resultsContent");if(rc)rc.innerHTML='<p class="meta">'+hits.length+' pour '+esc(e.brand+" "+e.model)+'</p>'+hits.map(faultHTML).join("");
  if(sec)sec.scrollIntoView({behavior:"smooth"});
}
function pushHistory(e,n){
  var h=[];try{h=JSON.parse(localStorage.getItem(K.history)||"[]");}catch(x){}
  h.unshift({label:e.brand+" "+e.model+" "+sel.year,n:n,date:new Date().toISOString()});
  try{localStorage.setItem(K.history,JSON.stringify(h.slice(0,20)));}catch(x){}
  renderHistory();
}
function renderHistory(){
  var el=$("historyList");if(!el)return;
  var h=[];try{h=JSON.parse(localStorage.getItem(K.history)||"[]");}catch(x){}
  el.innerHTML=h.length?h.map(function(x){return '<div class="history-item">'+esc(x.label)+' ('+x.n+')</div>';}).join(""):'<p class="hint">Vide</p>';
}
window.copyResults=function(){var c=$("resultsContent");if(c)navigator.clipboard.writeText(c.innerText).then(function(){if(window.KEVUI)KEVUI.toast("Copie","ok");});};
window.printReport=function(){window.print();};

/* ═══ RECHERCHE FILTREE CASCADE ═══ */
function initMassiveFilters(){
  var fb=$("fBrand");
  if(fb){
    fb.innerHTML='<option value="">Toutes marques</option>';
    (appData.brands||[]).map(function(b){return b.name;}).sort(function(a,b){return nb(a).localeCompare(nb(b));}).forEach(function(n){
      var o=document.createElement("option");o.value=n;o.textContent=n;fb.appendChild(o);
    });
  }
  resetFilterSearch();
}
window.onFilterBrandChange=function(){
  fState.brand=$("fBrand")?$("fBrand").value:"";
  var fy=$("fYear");
  if(fy){
    fy.innerHTML='<option value="">Toutes annees</option>';fy.disabled=false;
    var years=new Set();
    (appData.engines||[]).forEach(function(e){
      if(!fState.brand||e.brand===fState.brand){for(var y=e.y1;y<=e.y2;y++)years.add(y);}
    });
    Array.from(years).sort(function(a,b){return b-a;}).forEach(function(y){var o=document.createElement("option");o.value=y;o.textContent=y;fy.appendChild(o);});
  }
  var fm=$("fModel");if(fm){fm.innerHTML='<option value="">Tous modeles</option>';fm.disabled=true;}
  var fe=$("fEngine");if(fe){fe.innerHTML='<option value="">Toutes motorisations</option>';fe.disabled=true;}
  fState.year="";fState.model="";fState.engineId=null;
};
window.onFilterYearChange=function(){
  fState.year=$("fYear")?$("fYear").value:"";
  var fm=$("fModel");
  if(fm){
    fm.innerHTML='<option value="">Tous modeles</option>';fm.disabled=false;
    var models=[];
    (appData.engines||[]).forEach(function(e){
      if(fState.brand&&e.brand!==fState.brand)return;
      if(fState.year&&!(e.y1<=+fState.year&&+fState.year<=e.y2))return;
      if(models.indexOf(e.model)===-1)models.push(e.model);
    });
    models.sort(function(a,b){return nb(a).localeCompare(nb(b));}).forEach(function(m){
      var o=document.createElement("option");o.value=m;o.textContent=m+" ("+getModelYears(fState.brand||"",m)+")";fm.appendChild(o);
    });
  }
  var fe=$("fEngine");if(fe){fe.innerHTML='<option value="">Toutes motorisations</option>';fe.disabled=true;}
  fState.model="";fState.engineId=null;
};
window.onFilterModelChange=function(){
  fState.model=$("fModel")?$("fModel").value:"";
  var fe=$("fEngine");
  if(fe){
    fe.innerHTML='<option value="">Toutes motorisations</option>';fe.disabled=false;
    var engines=(appData.engines||[]).filter(function(e){
      if(fState.brand&&e.brand!==fState.brand)return false;
      if(e.model!==fState.model)return false;
      if(fState.year&&!(e.y1<=+fState.year&&+fState.year<=e.y2))return false;
      return true;
    }).sort(function(a,b){return a.power-b.power;});
    engines.forEach(function(e){var o=document.createElement("option");o.value=e.id;o.textContent=e.displacement+" "+e.power+"ch ("+e.code+")";fe.appendChild(o);});
  }
  fState.engineId=null;
};
window.onFilterEngineChange=function(){
  var val=$("fEngine")?$("fEngine").value:"";
  fState.engineId=val!==""?+val:null;
};
window.runFilteredSearch=function(){
  var keyword=nb($("fKeyword")?$("fKeyword").value.trim():"");
  var results=[];
  (appData.faults||[]).forEach(function(f){
    var include=true;
    if(fState.brand&&f.brands&&f.brands.length&&f.brands.indexOf(fState.brand)===-1)include=false;
    if(include&&fState.year){var y=+fState.year;if((f.yearStart&&y<f.yearStart)||(f.yearEnd&&y>f.yearEnd))include=false;}
    if(include&&fState.model&&f.models&&f.models.length&&f.models.indexOf(fState.model)===-1)include=false;
    if(include&&fState.engineId){
      var eng=(appData.engines||[]).find(function(x){return x.id===fState.engineId;});
      if(eng&&f.engineCodes&&f.engineCodes.length){
        var hit=false;
        for(var c=0;c<f.engineCodes.length;c++){if(nb(f.engineCodes[c]).indexOf(nb(eng.code))!==-1||nb(eng.code).indexOf(nb(f.engineCodes[c]))!==-1){hit=true;break;}}
        if(!hit)include=false;
      }
    }
    if(include&&keyword){
      var hay=nb([f.title,f.symptoms,(f.causes||[]).join(" "),(f.dtcs||[]).join(" ")].join(" "));
      var words=keyword.split(/\s+/);
      for(var w=0;w<words.length;w++){if(hay.indexOf(words[w])===-1){include=false;break;}}
    }
    if(include)results.push(f);
  });
  results.sort(function(a,b){return scoreF(b)-scoreF(a);});
  var container=$("filteredResults");
  if(container){
    if(!results.length)container.innerHTML='<p class="hint" style="text-align:center;padding:20px;">Aucune fiche ne correspond.</p>';
    else container.innerHTML='<div class="group-title">Resultats filtres<span class="count-pill">'+results.length+'</span></div>'+results.map(faultHTML).join("");
  }
  if(window.KEVUI)KEVUI.toast(results.length+" trouvee(s)","ok",null,2000);
};
window.resetFilterSearch=function(){
  safeSet("fBrand","");
  var fy=$("fYear");if(fy){fy.innerHTML='<option value="">Toutes annees</option>';fy.disabled=true;}
  var fm=$("fModel");if(fm){fm.innerHTML='<option value="">Tous modeles</option>';fm.disabled=true;}
  var fe=$("fEngine");if(fe){fe.innerHTML='<option value="">Toutes motorisations</option>';fe.disabled=true;}
  safeSet("fKeyword","");
  var fr=$("filteredResults");if(fr)fr.innerHTML="";
  fState={brand:"",year:"",model:"",engineId:null};
};

/* ═══ DTC ═══ */
function searchDTC(){
  var code=$("dtcInput")?$("dtcInput").value.trim().toUpperCase():"";
  var out=$("dtcResults");if(!out)return;
  if(!code){out.innerHTML="";return;}
  var d=(appData.dtcDict||{})[code];
  var related=(appData.faults||[]).filter(function(f){return (f.dtcs||[]).indexOf(code)!==-1;});
  var html="";
  if(d)html+='<div class="fault-card medium"><h4>'+esc(code)+' - '+esc(d[0])+'</h4><div class="meta">'+esc(d[1])+'</div></div>';
  else html+='<p class="hint">Code inconnu du dictionnaire embarque</p>';
  if(related.length)html+=related.map(faultHTML).join("");
  out.innerHTML=html;
}

/* ═══ ECG + FOND ═══ */
function initECG(){
  var c=$("ecgCanvas");if(!c)return;var ctx=c.getContext("2d");if(!ctx)return;
  var W,H,off=0,hue=0,mode=localStorage.getItem(K.ecg)||"water";
  function rs(){var r=Math.min(devicePixelRatio||1,2);c.width=(W=innerWidth)*r;c.height=(H=innerHeight)*r;ctx.setTransform(r,0,0,r,0,0);}
  rs();addEventListener("resize",rs);
  (function draw(){
    ctx.clearRect(0,0,W,H);var y=H*0.62;ctx.lineWidth=2;ctx.beginPath();
    for(var x=0;x<W;x+=2){
      var cyc=((x+off)%240)/240,yy=y;
      if(cyc>0.30&&cyc<0.34)yy=y-6;else if(cyc>0.40&&cyc<0.43)yy=y+22;else if(cyc>0.43&&cyc<0.47)yy=y-70;else if(cyc>0.47&&cyc<0.50)yy=y+16;else if(cyc>0.58&&cyc<0.63)yy=y-14;
      if(x===0)ctx.moveTo(x,yy);else ctx.lineTo(x,yy);
    }
    var col;
    if(mode==="rainbow"){hue=(hue+0.6)%360;col="hsl("+hue+",85%,60%)";}
    else if(mode==="green")col="#00ff88";
    else if(mode==="red")col="#ff3366";
    else if(mode==="blue")col="#00aaff";
    else{var h=190+Math.sin(Date.now()/1800)*25;col="hsl("+h+",75%,58%)";}
    ctx.strokeStyle=col;ctx.shadowBlur=12;ctx.shadowColor=col;ctx.stroke();
    off=(off+2.4)%240;requestAnimationFrame(draw);
  })();
}
function loadWallpaper(){var wp=localStorage.getItem(K.wp);if(wp){document.body.style.setProperty("--wallpaper-url","url("+wp+")");document.body.classList.add("custom-wallpaper");}}

document.addEventListener("keydown",function(e){
  if(e.key==="Enter"){
    var m=$("adminLoginModal");
    if(m&&!m.classList.contains("hidden"))loginAdmin();
    else if(document.activeElement&&["tierPassword","tierName"].indexOf(document.activeElement.id)!==-1)loginTier();
    else if(document.activeElement&&document.activeElement.id==="dtcInput")searchDTC();
    else if(document.activeElement&&document.activeElement.id==="fKeyword")runFilteredSearch();
  }
  if(e.key==="Escape")hideAdminLogin();
});
function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}
