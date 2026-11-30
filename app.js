/* KEV FUSION 2026 ULTIMATE v2.5 - APP ASCII SAFE
   Correlation auto-verifiee a chaque diagnostic */
"use strict";
var ADMIN_PWD="Kevin83600",TIER_PWD="expert83";
var AUTO_MS=30*24*3600*1000;
var K={session:"kevf_session",tiers:"kevf_tiers",palier:"kevf_palier",
lastUpdate:"kevf_last_update",auto:"kevf_auto_update",wp:"kevf_wallpaper",ecg:"kevf_ecg_color",
history:"kevf_history",broadcast:"kevf_broadcast",score:"kevf_score"};
var BOOT="kevf_boot_alive";
var appData=null,sel={brand:null,model:null,year:null,engineId:null},corrIdx=null;

function getSession(){try{return JSON.parse(localStorage.getItem(K.session));}catch(e){return null;}}
function setSession(s){try{localStorage.setItem(K.session,JSON.stringify(s));}catch(e){}}
window.isAdmin=function(){var s=getSession();return !!(s&&s.type==="admin");};
window.openAdminSession=function(){setSession({type:"admin",ts:Date.now()});try{sessionStorage.setItem(BOOT,"1");}catch(e){}};
(function(){
  var fresh=true;
  try{fresh=sessionStorage.getItem(BOOT)!=="1";sessionStorage.setItem(BOOT,"1");}catch(e){}
  if(fresh){var s=getSession();if(s&&s.type==="admin")localStorage.removeItem(K.session);}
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
      if(fresh&&fresh.version!==stored.version){
        mergeFresh(fresh,appData);
        await KEVStore.save(appData,{});
      }
    }else{
      await KEVStore.save(appData,{});
    }
    KEVStore.memory=appData;
  }catch(e){
    if(window.KEVUI&&KEVUI.toast)KEVUI.toast("Stockage avance indisponible - base embarquee active.","warn",null,6000);
  }
  return true;
})();

window.getAppData=function(){return appData;};
window.saveAppData=function(d,opts){
  appData=d;KEVStore.memory=d;corrIdx=null;
  return KEVStore.save(d,opts||{}).then(function(res){
    refreshStats();
    if(window.refreshStoragePanel)window.refreshStoragePanel();
    return res;
  });
};
window.incrementPalier=function(){var p=(+localStorage.getItem(K.palier)||0)+1;try{localStorage.setItem(K.palier,String(p));}catch(e){}return p;};
function getTiers(){try{return JSON.parse(localStorage.getItem(K.tiers)||"[]");}catch(e){return[];}}
function saveTiers(t){try{localStorage.setItem(K.tiers,JSON.stringify(t));}catch(e){}}
window.getTiers=getTiers;window.saveTiers=saveTiers;
function idx(){if(!corrIdx&&window.KEVCorr)corrIdx=KEVCorr.buildIdx(appData);return corrIdx;}

document.addEventListener("DOMContentLoaded",async function(){
  purgeOnLaunch();initECG();loadWallpaper();bindStorage();
  await window.KEV_READY;
  autoCheckOnBoot();
  var s=getSession();
  if(s&&s.type==="tier"){
    var t=getTiers().find(function(x){return x.name===s.name&&x.status==="approved";});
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

function autoCheckOnBoot(){
  if(!window.KEVCorr)return;
  try{
    var a=KEVCorr.audit(appData);
    try{localStorage.setItem(K.score,String(a.score));}catch(e){}
    var cm=document.getElementById("cacheMsg");
    if(cm)cm.textContent="Cache purge - Auto-verrification correlation : "+a.score+"% - "+
      a.issues.length+" anomalie(s) detectee(s)"+(a.fixes.length?" - "+a.fixes.length+" correction(s) possible(s)":"");
  }catch(e){}
}

function purgeOnLaunch(){
  ["adminPassword","tierPassword","tierName","reauthPwd"].forEach(function(id){
    var el=document.getElementById(id);
    if(el){el.value="";el.defaultValue="";el.placeholder="";}
  });
  var m=document.getElementById("cacheMsg");
  if(m)m.textContent="Cache purge - Session fraîche";
}

function bindStorage(){
  KEVStore.on("saved",function(){refreshStats();});
  KEVStore.on("stats",function(){refreshStats();});
  KEVStore.on("migrated",function(){
    if(window.KEVUI)KEVUI.toast("Base migree vers IndexedDB comprime - quota libere.","ok",null,7000);
  });
  KEVStore.on("degraded",function(d){
    if(window.KEVUI)KEVUI.toast("IndexedDB indisponible ("+d.reason+") - repli localStorage.","warn",null,8000);
  });
  KEVStore.on("compacted",function(){
    if(window.KEVUI)KEVUI.toast("Base compactee automatiquement.","info",null,6000);
  });
  KEVStore.on("error",function(err){
    if(err.code==="READ_FAIL"){if(window.KEVUI)KEVUI.toast("Lecture base impossible : "+err.message,"error",null,9000);return;}
    if(window.KEVUI)KEVUI.toast("Ecriture disque impossible - donnees actives en memoire.","error",[
      {label:"Exporter",fn:function(){downloadBase();}},
      {label:"Compacter",fn:function(){runCompact();}},
      {label:"Reessayer",fn:function(){KEVStore.save(appData,{}).then(function(r){if(r.ok&&window.KEVUI)KEVUI.toast("Ecriture reussie","ok");});}}
    ],0);
  });
}
window.downloadBase=function(){
  var blob=KEVStore.exportBlob(false);
  var a=document.createElement("a");
  a.href=URL.createObjectURL(blob);
  a.download="kev-fusion-2026-base-"+new Date().toISOString().slice(0,10)+".json";
  a.click();setTimeout(function(){URL.revokeObjectURL(a.href);},4000);
  if(window.KEVUI)KEVUI.toast("Export telecharge","ok");
};
window.runCompact=async function(){
  var t=window.KEVUI?KEVUI.toast("Compaction...","load",null,0):null;
  var r=await KEVStore.compact();
  if(t)t.close();
  if(r.ok){
    appData=KEVStore.memory;corrIdx=null;refreshStats();populateBrands();
    if(window.refreshAdminUI)window.refreshAdminUI();
    if(window.KEVUI)KEVUI.toast("Compaction terminee - "+KEVStore.fmtBytes(r.gained)+" liberes.","ok",null,6000);
  }else if(window.KEVUI)KEVUI.toast("Compaction impossible : "+r.error,"error");
  return r;
};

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
  if(name.length<2||name.length>24||!/^[a-zA-Z\s-]+$/.test(name)){st.className="status error";st.textContent="Prenom invalide (2-24 lettres)";return;}
  if(pwd!==TIER_PWD){st.className="status error";st.textContent="Code incorrect";pf.classList.add("shake");setTimeout(function(){pf.classList.remove("shake");},400);return;}
  var tiers=getTiers(),ex=null;
  for(var i=0;i<tiers.length;i++){if(tiers[i].name.toLowerCase()===name.toLowerCase()){ex=tiers[i];break;}}
  if(ex&&ex.status==="approved"){setSession({type:"tier",name:ex.name,ts:Date.now()});showMainApp(false);}
  else if(ex&&ex.status==="refused"){st.className="status error";st.textContent="Acces refuse par l administrateur";}
  else if(ex&&ex.status==="revoked"){st.className="status error";st.textContent="Acces revoque par l administrateur";}
  else{
    if(!ex){tiers.push({name:name,date:new Date().toISOString(),status:"pending"});saveTiers(tiers);}
    st.className="status success";st.textContent="Demande envoyee - en attente de validation admin";
  }
}
function logout(){localStorage.removeItem(K.session);location.href="index.html";}
window.logout=logout;

function showMainApp(admin){
  document.getElementById("loginScreen").classList.add("hidden");
  document.getElementById("mainApp").classList.remove("hidden");
  var badge=document.getElementById("userBadge");
  if(admin){badge.textContent="ADMIN";badge.classList.add("badge-admin");
    document.getElementById("adminBtn").classList.remove("hidden");}
  else{badge.textContent=getSession().name;}
  populateBrands();populateFilters();refreshStats();renderHistory();
  document.getElementById("lastSync").textContent=fmtDate(localStorage.getItem(K.lastUpdate))||"Base embarquee";
  document.getElementById("palierBadge").textContent=localStorage.getItem(K.palier)||"0";
}
function fmtDate(v){return v?new Date(+v||v).toLocaleString("fr-FR"):"";}

window.refreshStats=function(){
  if(!appData)return;
  var set=function(id,v){var el=document.getElementById(id);if(el)el.textContent=(+v).toLocaleString("fr-FR");};
  set("statBrands",appData.brands.length);set("statModels",appData.models.length);
  set("statEngines",appData.engines.length);set("statFaults",appData.faults.length);
  var line=document.getElementById("storageLine");
  if(line&&window.KEVStore){
    var s=KEVStore.stats();
    var sc=localStorage.getItem(K.score);
    line.innerHTML="Stockage "+(s.mode==="idb"?"IndexedDB":"localStorage")+(s.gzip?" gzip":"")+
      " - "+KEVStore.fmtBytes(s.bytesStored)+(s.quota?" / "+KEVStore.fmtBytes(s.quota):"")+
      (sc?" - Correlation "+sc+"%":"");
  }
};
function updateNetBadge(){
  var b=document.getElementById("netBadge");if(!b)return;
  var on=navigator.onLine;
  b.textContent=on?"En ligne":"Hors ligne";
  b.classList.toggle("offline",!on);
}

function populateBrands(){
  var s=document.getElementById("selectBrand");if(!s)return;
  var cur=s.value;
  s.innerHTML='<option value="">Choisir... ('+appData.brands.length+' marques)</option>';
  appData.brands.map(function(b){return b.name;}).sort(function(a,b){return nb(a).localeCompare(nb(b));}).forEach(function(n){
    var o=document.createElement("option");o.value=n;o.textContent=n;s.appendChild(o);});
  if(cur)s.value=cur;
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
  enginesOf(sel.brand).forEach(function(e){
    if(e.model&&!seen[nb(e.model)]){seen[nb(e.model)]=true;models.push(e.model);}
  });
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
    var o=document.createElement("option");o.value=y;
    o.textContent=y+" - "+n+" motorisation(s)";
    sy.appendChild(o);});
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
  if(!es.length&&sel.year>=2021){
    var o=document.createElement("option");o.value="";o.disabled=true;
    o.textContent="! Aucune motorisation "+sel.year+" - lacune catalogue : lancer Detecter les lacunes (admin)";
    se.appendChild(o);
  }
  es.forEach(function(e){
    var o=document.createElement("option");o.value=e.id;
    o.textContent=e.displacement+" - "+e.power+" ch ("+e.kw+" kW) - "+e.code+" - "+e.energy+" - "+e.y1+"->"+e.y2;
    se.appendChild(o);});
  se.disabled=false;
}
function onEngineChange(){
  var v=document.getElementById("selectEngine").value;
  sel.engineId=v!==""?+v:null;
  document.getElementById("btnDiag").disabled=sel.engineId===null;
  if(sel.engineId===null){hideVehicleInfo();return;}
  var e=appData.engines.find(function(x){return x.id===sel.engineId;});
  var vi=document.getElementById("vehicleInfo");
  vi.classList.remove("hidden");
  vi.innerHTML="<strong>"+esc(e.brand+" "+e.model)+"</strong> - "+sel.year+"<br>"+
    "Motorisation : <strong>"+esc(e.displacement)+"</strong> - "+(e.energy==="Electrique"?e.capacity+" kWh":e.capacity+" cm3")+
    " - <strong>"+e.power+" ch / "+e.kw+" kW</strong><br>"+
    "Code moteur : <strong>"+esc(e.code)+"</strong> - Energie : <strong>"+esc(e.energy)+"</strong> - Production : "+e.y1+" -> "+e.y2;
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
var VERDICT_MAP={
  OK:["v-ok","CORREL"],GENERIC:["v-generic","TRANSVERSAL"],WINDOW_CLAMPED:["v-clamp","PLAGE AJUSTEE"],
  OUT_OF_WINDOW:["v-suspect","HORS PLAGE"],SUSPECT_MARQUE:["v-suspect","MARQUE SUSPECTE"],
  SUSPECT_MODELE:["v-suspect","MODELE SUSPECT"],NON_CORRELE:["v-excl","EXCLU"]
};
function verdictBadge(v){
  if(!v)return "";
  var m=VERDICT_MAP[v.verdict]||["","" ];
  var txt=m[1]+(v.clamp?" "+v.clamp.y1+"-"+v.clamp.y2:"");
  return '<span class="tag '+m[0]+'" title="'+esc(v.reasons.join(" | "))+'">'+txt+'</span>';
}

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
  var revs=(appData.revisions||[]).filter(function(r){
    return (!r.brands||!r.brands.length||r.brands.indexOf(e.brand)!==-1)&&
      (!r.family||new RegExp(r.family,"i").test(e.code+" "+e.displacement));});
  renderResults(e,year,hits,excluded,revs);
  renderMaintenance(e,revs);
  pushHistory(e,year,hits.length);
  if(window.KEVUI){
    var sus=hits.filter(function(h){return h.v.verdict!=="OK"&&h.v.verdict!=="GENERIC"&&h.v.verdict!=="WINDOW_CLAMPED";}).length;
    KEVUI.toast(hits.length+" fiche(s) verifiee(s)"+(sus?" - "+sus+" suspicion(s)":"")+(excluded.length?" - "+excluded.length+" exclue(s)":""),sus?"warn":"ok",null,4500);
  }
}
function scoreF(f){
  var s={critical:40,high:30,medium:20,info:10}[f.severity]||10;
  if(f.engineCodes&&f.engineCodes.length)s+=30;
  else if(f.models&&f.models.length)s+=20;
  else if(f.brands&&f.brands.length)s+=10;
  return s;
}
var TYPE_LABEL={known:"Panne connue",recall:"Rappel",campaign:"Campagne",tsb:"TSB / Bulletin"};
var SEV_LABEL={critical:"CRITIQUE",high:"ELEVE",medium:"MOYEN",info:"INFO"};

function faultHTML(f,v){
  var steps=Array.isArray(f.steps)?f.steps:(f.steps?String(f.steps).split("\n"):[]);
  var sources=Array.isArray(f.sources)?f.sources:(f.sources?[f.sources]:[]);
  var yr=(v&&v.clamp)?v.clamp.y1+"-"+v.clamp.y2:f.yearStart+"-"+f.yearEnd;
  return '<div class="fault-card '+f.severity+'"><h4>'+esc(f.title)+'</h4>'+
  '<div class="badges"><span class="tag tag-'+f.severity+'">'+(SEV_LABEL[f.severity]||f.severity)+'</span>'+
  '<span class="tag tag-'+f.type+'">'+(TYPE_LABEL[f.type]||f.type)+'</span>'+
  '<span class="tag">'+yr+'</span>'+
  (f.interval?'<span class="tag">'+esc(f.interval)+'</span>':'')+
  verdictBadge(v)+'</div>'+
  (f.symptoms?'<div class="meta"><strong>Symptomes :</strong> '+esc(f.symptoms)+'</div>':'')+
  (f.causes&&f.causes.length?'<div class="meta"><strong>Causes :</strong><ul>'+f.causes.map(function(c){return '<li>'+esc(c)+'</li>';}).join('')+'</ul></div>':'')+
  (steps.length?'<div class="meta"><strong>Controles / protocole :</strong><ol>'+steps.map(function(s){return '<li>'+esc(s)+'</li>';}).join('')+'</ol></div>':'')+
  (f.dtcs&&f.dtcs.length?'<div class="badges">'+f.dtcs.map(function(d){return '<span class="tag tag-dtc">'+esc(d)+'</span>';}).join('')+'</div>':'')+
  (f.organs&&f.organs.length?'<div class="meta"><strong>Organes :</strong> '+f.organs.map(esc).join(" / ")+'</div>':'')+
  (sources.length?'<div class="meta"><strong>Sources :</strong> '+sources.map(esc).join(" / ")+'</div>':'')+
  (v&&v.reasons&&v.reasons.length?'<div class="meta hint"><strong>Verif auto :</strong> '+v.reasons.map(esc).join(" | ")+'</div>':'')+
  '</div>';
}
function renderResults(e,year,hits,excluded,revs){
  var sec=document.getElementById("resultsSection");sec.classList.remove("hidden");
  var groups={recall:[],campaign:[],tsb:[],known:[]};
  hits.forEach(function(h){(groups[h.f.type]||groups.known).push(h);});
  var okN=hits.filter(function(h){return h.v.verdict==="OK";}).length;
  var genN=hits.filter(function(h){return h.v.verdict==="GENERIC";}).length;
  var claN=hits.filter(function(h){return h.v.verdict==="WINDOW_CLAMPED";}).length;
  var susN=hits.length-okN-genN-claN;
  var html='<p class="meta" style="color:var(--txt2);margin-bottom:10px">'+hits.length+' fiche(s) corrilee(s) a <strong style="color:var(--acc2)">'+
    esc(e.brand+" "+e.model+" "+e.displacement+" "+e.power+" ch ("+e.code+") - "+year)+'</strong></p>'+
    '<div class="verif-summary"><span class="tag v-ok">'+okN+' CORREL</span>'+
    '<span class="tag v-clamp">'+claN+' PLAGE AJUSTEE</span>'+
    '<span class="tag v-generic">'+genN+' TRANSVERSAL</span>'+
    '<span class="tag v-suspect">'+susN+' SUSPECT</span>'+
    '<span class="tag v-excl">'+excluded.length+' EXCLU</span></div>';
  var titles={recall:"Campagnes de rappel",campaign:"Campagnes techniques",tsb:"TSB & bulletins",known:"Pannes connues"};
  ["recall","campaign","tsb","known"].forEach(function(t){
    if(!groups[t].length)return;
    html+='<div class="group-title">'+titles[t]+'<span class="count-pill">'+groups[t].length+'</span></div>'+
      groups[t].map(function(h){return faultHTML(h.f,h.v);}).join("");
  });
  if(revs.length){
    html+='<div class="group-title">Revisions d intervalles<span class="count-pill">'+revs.length+'</span></div>';
    revs.forEach(function(r){html+='<div class="fault-card high"><h4>'+esc(r.organe)+'</h4><div class="meta">Ancien : '+
      (r.oldKm?(+r.oldKm).toLocaleString("fr-FR")+" km":"-")+' / '+(r.oldMonths||"-")+' mois - <strong style="color:var(--bad)">Nouveau : '+
      (r.newKm?(+r.newKm).toLocaleString("fr-FR")+" km":"-")+' / '+(r.newMonths||"-")+' mois</strong></div><div class="meta">'+esc(r.motif)+' - Source : '+esc(r.source)+'</div></div>';});
  }
  if(excluded.length){
    html+='<div class="group-title">Exclues par la verification auto<span class="count-pill">'+excluded.length+'</span></div>'+
      '<p class="hint">Ces fiches ont ete ecartees car leurs codes ne correspondent pas au moteur selectionne.</p>'+
      excluded.map(function(h){return faultHTML(h.f,h.v);}).join("");
  }
  if(!hits.length&&!revs.length)html+='<p style="color:var(--ok);text-align:center;padding:16px">Aucune fiche corrilee a cette motorisation exacte. Verification VIN recommandee.</p>';
  html+='<p class="hint" style="margin-top:10px">Toute campagne doit etre confirmee au VIN avant intervention.</p>';
  document.getElementById("resultsContent").innerHTML=html;
  sec.scrollIntoView({behavior:"smooth"});
}

function populateFilters(){
  var fd=document.getElementById("filterDomain");if(!fd||fd.options.length>1)return;
  (appData.domains||[]).forEach(function(d){var o=document.createElement("option");o.value=d;o.textContent=d;fd.appendChild(o);});
  var yf=document.getElementById("filterYearFrom"),yt=document.getElementById("filterYearTo");
  yf.innerHTML='<option value="">2005</option>';yt.innerHTML='<option value="">2027</option>';
  for(var y=2005;y<=2027;y++){
    var o1=document.createElement("option");o1.value=y;o1.textContent=y;yf.appendChild(o1);
    var o2=document.createElement("option");o2.value=y;o2.textContent=y;yt.appendChild(o2);
  }
}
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
  var engine=null,year=null,I=idx();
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
  hits.sort(function(a,b){return (engine?scoreF(b.f):sevW[b.f.severity]||0)-(engine?scoreF(a.f):sevW[a.f.severity]||0);});
  var cap=400,shown=hits.slice(0,cap);
  var html='<div class="group-title">Resultats recherche massive<span class="count-pill">'+hits.length+'</span></div>';
  if(!hits.length)html+='<p class="hint" style="padding:12px">Aucune fiche ne correspond. Elargissez les filtres ou lancez la mise a jour manuelle (admin).</p>';
  else{
    html+='<div class="btn-row"><button class="btn btn-sm btn-ghost" onclick="copyMassive()">Copier les '+shown.length+' fiches</button></div>'+
      shown.map(function(h){return faultHTML(h.f,h.v);}).join("");
    if(hits.length>cap)html+='<p class="hint">'+(hits.length-cap)+' fiches supplementaires - affinez les filtres.</p>';
  }
  document.getElementById("massiveResults").innerHTML=html;
  if(window.KEVUI)KEVUI.toast(hits.length+" fiche(s) trouvee(s)","ok",null,2800);
}
window.copyMassive=function(){
  navigator.clipboard.writeText(document.getElementById("massiveResults").innerText)
    .then(function(){if(window.KEVUI)KEVUI.toast("Copie dans le presse-papiers","ok");})
    .catch(function(){if(window.KEVUI)KEVUI.toast("Copie refusee par le systeme","warn");});
};

function searchDTC(){
  var code=document.getElementById("dtcInput").value.trim().toUpperCase();
  var out=document.getElementById("dtcResults");
  if(!code){out.innerHTML="";return;}
  var d=(appData.dtcDict||{})[code];
  var related=appData.faults.filter(function(f){return (f.dtcs||[]).indexOf(code)!==-1;});
  var html="";
  if(d)html+='<div class="fault-card medium"><h4>'+esc(code)+' - '+esc(d[0])+'</h4><div class="meta"><strong>Causes :</strong> '+esc(d[1])+'</div><div class="meta"><strong>Controles :</strong> '+esc(d[2])+'</div></div>';
  else html+='<p class="hint" style="padding:10px">Code hors dictionnaire embarque - voir OBD-Codes ou valise constructeur.</p>';
  if(related.length)html+='<div class="group-title">Fiches liees<span class="count-pill">'+related.length+'</span></div>'+related.map(function(f){return faultHTML(f,null);}).join("");
  out.innerHTML=html;
}

function renderMaintenance(e,revs){
  var sec=document.getElementById("maintenanceSection");sec.classList.remove("hidden");
  var ev=e.energy==="Electrique",hy=e.energy==="Hybride"||e.energy==="PHEV";
  var rows=[];
  if(!ev){
    rows.push(["Vidange huile + filtre",e.energy==="Diesel"?"15 000 km / 1 an":"15 000 km / 1 an - rapprocher si trajets courts"]);
    rows.push(["Filtre air","30 000 km"],["Filtre carburant",e.energy==="Diesel"?"30-60 000 km":"60 000 km"]);
    rows.push(["Bougies",e.energy==="Diesel"?"Prechauffage : controle a 120 000 km":"60 000 km (iridium 90-120 000)"]);
    rows.push(["Distribution","Selon fiche corrilee - verifier courroie humide / chaine"]);
  }
  if(ev||hy){
    rows.push(["Controle SOH batterie HV","Chaque revision (lecture BMS)"]);
    rows.push(["Circuit refroidissement HV/onduleur","Controle niveau + pompe (4 ans)"]);
    rows.push(["Filtre ventilation pack HV",hy?"Chaque revision (banquette)":"Selon constructeur"]);
    rows.push(["Cables/connecteurs HV orange","Inspection visuelle chaque revision"]);
  }
  rows.push(["Liquide frein","2 ans"],["Freins AV/AR","Controle chaque revision"],["Pneus/geometrie","Controle usure chaque revision"]);
  rows.push(["Batterie 12 V","Test CCA annuel"+(ev?" - CRITIQUE sur EV":"")]);
  rows.push(["Climatisation","Controle + desinfection 2 ans"]);
  var html='<p class="meta" style="color:var(--txt2)">Plan genere pour <strong style="color:var(--acc2)">'+esc(e.brand+" "+e.model+" "+e.displacement+" "+e.power+" ch")+'</strong> ('+esc(e.energy)+')</p>';
  html+='<table class="admin-table"><thead><tr><th>Operation</th><th>Intervalle / note</th></tr></thead><tbody>'+
    rows.map(function(r){return '<tr><td>'+esc(r[0])+'</td><td>'+esc(r[1])+'</td></tr>';}).join("")+'</tbody></table>';
  if(revs.length)html+='<p class="hint" style="margin-top:8px">'+revs.length+' intervalle(s) REVISE(S) pour cette motorisation - voir diagnostic.</p>';
  document.getElementById("maintenanceContent").innerHTML=html;
}

function pushHistory(e,year,n){
  var h=[];try{h=JSON.parse(localStorage.getItem(K.history)||"[]");}catch(x){}
  h.unshift({label:e.brand+" "+e.model+" "+e.displacement+" "+e.power+"ch - "+year,n:n,date:new Date().toISOString()});
  try{localStorage.setItem(K.history,JSON.stringify(h.slice(0,20)));}catch(x){}
  renderHistory();
}
function renderHistory(){
  var el=document.getElementById("historyList");if(!el)return;
  var h=[];try{h=JSON.parse(localStorage.getItem(K.history)||"[]");}catch(x){}
  el.innerHTML=h.length?h.map(function(x){return '<div class="history-item">'+esc(x.label)+' - '+x.n+' fiche(s) - '+new Date(x.date).toLocaleDateString("fr-FR")+'</div>';}).join(""):'<p class="hint">Aucun diagnostic enregistre.</p>';
}
window.copyResults=function(){navigator.clipboard.writeText(document.getElementById("resultsContent").innerText).then(function(){if(window.KEVUI)KEVUI.toast("Diagnostic copie","ok");});};
window.printReport=function(){window.print();};

function scheduleAuto(){
  if(localStorage.getItem(K.auto)==="false")return;
  var last=+localStorage.getItem(K.lastUpdate)||0;
  var next=last+AUTO_MS;
  try{localStorage.setItem("kevf_next_update",String(next));}catch(e){}
  if(Date.now()>next&&window.isAdmin()&&navigator.onLine&&window.runManualProjectSync){
    setTimeout(function(){window.runManualProjectSync(true);},2500);
  }
}

function initECG(){
  var c=document.getElementById("ecgCanvas");if(!c)return;
  var ctx=c.getContext("2d");if(!ctx)return;
  var W,H,off=0,hue=0;
  var mode=localStorage.getItem(K.ecg)||"water";
  function rs(){var r=Math.min(devicePixelRatio||1,2);c.width=(W=innerWidth)*r;c.height=(H=innerHeight)*r;ctx.setTransform(r,0,0,r,0,0);}
  rs();addEventListener("resize",rs);
  (function draw(){
    ctx.clearRect(0,0,W,H);
    var y=H*0.62;ctx.lineWidth=2;ctx.beginPath();
    for(var x=0;x<W;x+=2){
      var cyc=((x+off)%240)/240,yy=y;
      if(cyc>0.30&&cyc<0.34)yy=y-6;
      else if(cyc>0.40&&cyc<0.43)yy=y+22;
      else if(cyc>0.43&&cyc<0.47)yy=y-70;
      else if(cyc>0.47&&cyc<0.50)yy=y+16;
      else if(cyc>0.58&&cyc<0.63)yy=y-14;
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
function loadWallpaper(){
  var wp=localStorage.getItem(K.wp);
  if(wp){document.body.style.setProperty("--wallpaper-url","url("+wp+")");document.body.classList.add("custom-wallpaper");}
}

document.addEventListener("keydown",function(e){
  if(e.key==="Enter"){
    var r=document.getElementById("reauthModal"),m=document.getElementById("adminLoginModal");
    if(r&&!r.classList.contains("hidden")&&window.confirmReauth){window.confirmReauth();return;}
    if(m&&!m.classList.contains("hidden"))loginAdmin();
    else if(document.activeElement&&["tierPassword","tierName"].indexOf(document.activeElement.id)!==-1)loginTier();
    else if(document.activeElement&&document.activeElement.id==="dtcInput")searchDTC();
    else if(document.activeElement&&document.activeElement.id==="searchText")launchMassiveSearch();
  }
  if(e.key==="Escape"){hideAdminLogin();if(window.closeReauth)window.closeReauth();}
});
function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}
