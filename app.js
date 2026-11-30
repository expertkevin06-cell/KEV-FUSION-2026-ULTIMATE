/* KEV FUSION 2026 v3.6 - APP AVEC PLAN ENTRETIEN MASSIF CORRELE */
"use strict";
var ADMIN_PWD="Kevin83600",TIER_PWD="Expert83";
var K={session:"kevf_session",tiers:"kevf_tiers",palier:"kevf_palier",
lastUpdate:"kevf_last_update",wp:"kevf_wallpaper",ecg:"kevf_ecg_color",
history:"kevf_history",bcastPalier:"kevf_bcast_palier"};
var appData=null,sel={brand:null,model:null,year:null,engineId:null},isUserAdmin=false;
var fState={brand:"",year:"",model:"",engineId:null};

/* ═══ UTILITAIRES SÉCURISÉS ═══ */
function $(id){return document.getElementById(id);}
function safeSet(id,val){var el=$(id);if(el)el.value=val;}
function safeText(id,text){var el=$(id);if(el)el.textContent=text;}
function nb(s){return String(s==null?"":s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim();}
function clone(o){try{return JSON.parse(JSON.stringify(o));}catch(e){return {};}}

/* ═══ SESSION & BOOT ═══ */
function getSession(){try{return JSON.parse(localStorage.getItem(K.session));}catch(e){return null;}}
function setSession(s){try{localStorage.setItem(K.session,JSON.stringify(s));}catch(e){}}
window.isAdmin=function(){return isUserAdmin;};
window.openAdminSession=function(){isUserAdmin=true;setSession({type:"admin",ts:Date.now()});};

(function(){
  var fresh=true;
  try{fresh=sessionStorage.getItem("kevf_boot")!=="1";sessionStorage.setItem("kevf_boot","1");}catch(e){}
  if(fresh){var s=getSession();if(s&&s.type==="admin")localStorage.removeItem(K.session);}
})();

appData=clone(window.KEV_FUSION_DATA)||{brands:[],models:[],engines:[],faults:[],revisions:[]};

window.KEV_READY=(async function(){
  try{
    await KEVStore.init();
    var stored=await KEVStore.load();
    if(stored&&stored.brands&&stored.engines){
      appData=stored;
      var fresh=window.KEV_FUSION_DATA;
      if(fresh&&fresh.version!==stored.version){
        ["brands","models","engines","faults"].forEach(function(key){
          if(!appData[key])appData[key]=[];
          (fresh[key]||[]).forEach(function(item){
            var exists=false;
            for(var i=0;i<appData[key].length;i++){
              var a=appData[key][i],b=item;
              if(key==="brands"&&a.name===b.name)exists=true;
              else if(key==="models"&&a.brand===b.brand&&a.name===b.name)exists=true;
              else if(key==="engines"&&a.brand===b.brand&&a.model===b.model&&a.code===b.code&&a.power===b.power)exists=true;
              else if(key==="faults"&&a.title===b.title&&a.type===b.type)exists=true;
            }
            if(!exists)appData[key].push(item);
          });
        });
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
    return res || {ok:true};
  }).catch(function(err){
    console.error("Save error:",err);
    return {ok:false,error:err.message};
  });
};
window.incrementPalier=function(){var p=(+localStorage.getItem(K.palier)||0)+1;try{localStorage.setItem(K.palier,String(p));}catch(e){}return p;};
function getTiers(){try{return JSON.parse(localStorage.getItem(K.tiers)||"[]");}catch(e){return[];}}
function saveTiers(t){try{localStorage.setItem(K.tiers,JSON.stringify(t));}catch(e){}}
window.getTiers=getTiers;window.saveTiers=saveTiers;

document.addEventListener("DOMContentLoaded",async function(){
  purgeOnLaunch();initECG();loadWallpaper();bindStorage();
  await window.KEV_READY;
  
  var s=getSession();
  if(s&&s.type==="tier"){
    var t=getTiers().find(function(x){return x.name===s.name&&x.status==="approved";});
    if(t&&$( "selectBrand")){showMainApp(false);}
    else{localStorage.removeItem(K.session);}
  }else if(s&&s.type==="admin"&&$("selectBrand")){
    showMainApp(true);
  }
  
  updateNetBadge();
  window.addEventListener("online",updateNetBadge);
  window.addEventListener("offline",updateNetBadge);
  if("serviceWorker"in navigator)navigator.serviceWorker.register("sw.js").catch(function(){});
  refreshStats();
  if(window.refreshStoragePanel)window.refreshStoragePanel();
  
  setTimeout(initMassiveFilters, 100);
});

function purgeOnLaunch(){
  ["adminPassword","tierPassword","tierName"].forEach(function(id){
    var el=$(id);if(el){el.value="";el.placeholder="";}
  });
}
function bindStorage(){
  KEVStore.on("saved",function(){refreshStats();});
  KEVStore.on("error",function(err){if(window.KEVUI)KEVUI.toast("Erreur stockage","error");});
}
window.downloadBase=function(){
  if(!isUserAdmin){KEVUI.toast("Admin requis","warn");return;}
  var blob=KEVStore.exportBlob(false);var a=document.createElement("a");
  a.href=URL.createObjectURL(blob);a.download="kev-base.json";a.click();
};
window.runCompact=async function(){
  if(!isUserAdmin)return;var r=await KEVStore.compact();if(r.ok)refreshStats();return r;
};

/* ═══ AUTH ═══ */
function showAdminLogin(){var m=$("adminLoginModal");if(m)m.classList.remove("hidden");var f=$("adminPassword");if(f)f.focus();}
function hideAdminLogin(){var m=$("adminLoginModal");if(m)m.classList.add("hidden");var f=$("adminPassword");if(f)f.value="";}
function loginAdmin(){
  var f=$("adminPassword"),pwd=f?f.value:"";if(f)f.value="";
  if(pwd===ADMIN_PWD){window.openAdminSession();hideAdminLogin();showMainApp(true);KEVUI.toast("Admin OK","ok");}
  else{if(f){f.classList.add("shake");setTimeout(function(){f.classList.remove("shake");},400);}}
}
function loginTier(){
  var nf=$("tierName"),pf=$("tierPassword");
  var name=nf?nf.value.trim():"",pwd=pf?pf.value:"";
  if(pf)pf.value="";
  var st=$("tierStatus");
  if(name.length<2){if(st){st.className="status error";st.textContent="Nom invalide";}return;}
  if(pwd!==TIER_PWD){if(st){st.className="status error";st.textContent="Code incorrect";}return;}
  var tiers=getTiers(),ex=tiers.find(function(x){return x.name.toLowerCase()===name.toLowerCase();});
  if(!ex){tiers.push({name:name,date:new Date().toISOString(),status:"approved"});saveTiers(tiers);}
  setSession({type:"tier",name:name,ts:Date.now()});
  showMainApp(false);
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
  else{if(badge){badge.textContent=getSession()?getSession().name:"Invité";badge.classList.remove("badge-admin");}if(btn)btn.classList.add("hidden");}
  populateBrands();populateFilters();refreshStats();renderHistory();
  safeText("lastSync",fmtDate(localStorage.getItem(K.lastUpdate))||"Embarquée");
  safeText("palierBadge",localStorage.getItem(K.palier)||"0");
}
function fmtDate(v){return v?new Date(+v||v).toLocaleString("fr-FR"):"";}

/* ═══ UI & STATS ═══ */
window.refreshStats=function(){
  if(!appData)return;
  safeText("statBrands",(appData.brands||[]).length);
  safeText("statModels",(appData.models||[]).length);
  safeText("statEngines",(appData.engines||[]).length);
  safeText("statFaults",(appData.faults||[]).length);
  var line=$("storageLine");
  if(line&&window.KEVStore){var s=KEVStore.stats();line.innerHTML="💾 "+KEVStore.fmtBytes(s.bytesStored);}
};
function updateNetBadge(){
  var b=$("netBadge");if(!b)return;
  b.textContent=navigator.onLine?"📶":"✈";b.classList.toggle("offline",!navigator.onLine);
}
function populateFilters(){
  var fd=$("filterDomain");
  if(fd&&(appData.domains||[]).length>0){
    fd.innerHTML='<option value="">Tous</option>';
    appData.domains.forEach(function(d){var o=document.createElement("option");o.value=d;o.textContent=d;fd.appendChild(o);});
  }
}
function populateBrands(){
  var s=$("selectBrand");if(!s)return;
  s.innerHTML='<option value="">Choisir… ('+(appData.brands||[]).length+')</option>';
  (appData.brands||[]).map(function(b){return b.name;}).sort().forEach(function(n){
    var o=document.createElement("option");o.value=n;o.textContent=n;s.appendChild(o);
  });
}

/* ═══ CASCADE VEHICULE (AVEC DATES MODELE) ═══ */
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
  if(sm){sm.innerHTML='<option value="">—</option>';sm.disabled=!sel.brand;}
  if(sy){sy.innerHTML='<option value="">—</option>';sy.disabled=true;}
  if(se){se.innerHTML='<option value="">—</option>';se.disabled=true;}
  var btn=$("btnDiag");if(btn)btn.disabled=true;hideVehicleInfo();
  if(!sel.brand)return;
  var models=[],seen={};
  enginesOf(sel.brand).forEach(function(e){if(e.model&&!seen[nb(e.model)]){seen[nb(e.model)]=true;models.push(e.model);}});
  models.sort().forEach(function(m){
    if(sm){
      var yearsLabel=getModelYears(sel.brand,m);
      var o=document.createElement("option");o.value=m;o.textContent=m+" ("+yearsLabel+")";sm.appendChild(o);
    }
  });
}
function onModelChange(){
  sel.model=$("selectModel")?$("selectModel").value:null;sel.year=null;sel.engineId=null;
  var sy=$("selectYear"),se=$("selectEngine");
  if(se){se.innerHTML='<option value="">—</option>';se.disabled=true;}
  var btn=$("btnDiag");if(btn)btn.disabled=true;hideVehicleInfo();
  if(!sel.model){if(sy)sy.disabled=true;return;}
  var es=enginesOf(sel.brand,sel.model),years={},sorted=[];
  es.forEach(function(e){for(var y=e.y1;y<=e.y2;y++)years[y]=true;});
  sorted=Object.keys(years).map(Number).sort(function(a,b){return b-a;});
  if(sy){
    sy.innerHTML='<option value="">—</option>';
    sorted.forEach(function(y){
      var n=es.filter(function(e){return y>=e.y1&&y<=e.y2;}).length;
      var o=document.createElement("option");o.value=y;o.textContent=y+" ("+n+" mot.)";sy.appendChild(o);
    });
    sy.disabled=false;
  }
}
function onYearChange(){
  var yv=$("selectYear")?$("selectYear").value:null;sel.year=yv?+yv:null;sel.engineId=null;
  var se=$("selectEngine");if(se)se.innerHTML='<option value="">—</option>';
  var btn=$("btnDiag");if(btn)btn.disabled=true;hideVehicleInfo();
  if(!sel.year){if(se)se.disabled=true;return;}
  var es=enginesOf(sel.brand,sel.model).filter(function(e){return sel.year>=e.y1&&sel.year<=e.y2;}).sort(function(a,b){return a.power-b.power;});
  if(se){
    es.forEach(function(e){
      var o=document.createElement("option");o.value=e.id;o.textContent=e.displacement+" "+e.power+"ch ("+e.code+")";se.appendChild(o);
    });
    se.disabled=false;
  }
}
function onEngineChange(){
  var v=$("selectEngine")?$("selectEngine").value:null;sel.engineId=v!==""?+v:null;
  var btn=$("btnDiag");if(btn)btn.disabled=sel.engineId===null;
  if(sel.engineId===null){hideVehicleInfo();return;}
  var e=(appData.engines||[]).find(function(x){return x.id===sel.engineId;});
  var vi=$("vehicleInfo");if(vi&&e){
    vi.classList.remove("hidden");
    vi.innerHTML="<strong>"+esc(e.brand+" "+e.model)+"</strong> "+sel.year+"<br>"+esc(e.code)+" "+e.energy+" | "+e.power+" ch";
  }
}
function hideVehicleInfo(){var v=$("vehicleInfo");if(v)v.classList.add("hidden");}

/* ═══ DIAGNOSTIC ═══ */
function matchFault(f,e,y){
  if(!f||!e)return false;
  if(f.yearStart&&y<f.yearStart)return false;if(f.yearEnd&&y>f.yearEnd)return false;
  if(f.brands&&f.brands.length&&f.brands.indexOf(e.brand)===-1)return false;
  if(f.models&&f.models.length&&f.models.indexOf(e.model)===-1)return false;
  if(f.engineCodes&&f.engineCodes.length){
    var hit=false;for(var i=0;i<f.engineCodes.length;i++){if(window.KEVCorr&&KEVCorr.codeMatch(f.engineCodes[i],e)){hit=true;break;}}
    if(!hit)return false;
  }
  return true;
}
function scoreF(f){if(!f)return 0;var s={critical:40,high:30,medium:20,info:10}[f.severity]||10;if(f.engineCodes&&f.engineCodes.length)s+=30;else if(f.models&&f.models.length)s+=20;return s;}
var TYPE_LABEL={known:"Panne",recall:"Rappel",campaign:"Campagne",tsb:"TSB"};
var SEV_LABEL={critical:"CRITIQUE",high:"ÉLEVÉ",medium:"MOYEN",info:"INFO"};

function launchDiagnosis(){
  var e=(appData.engines||[]).find(function(x){return x.id===sel.engineId;});if(!e)return;
  var hits=[];
  (appData.faults||[]).forEach(function(f){if(matchFault(f,e,sel.year))hits.push(f);});
  hits.sort(function(a,b){return scoreF(b)-scoreF(a);});
  renderResults(e,hits);
  generateMaintenancePlan(e); // <-- NOUVEAU : Génération du plan d'entretien
  pushHistory(e,hits.length);
  if(window.KEVUI)KEVUI.toast(hits.length+" fiche(s)","ok",null,2000);
}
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

/* ═══ PLAN D'ENTRETIEN MASSIF CORRÉLÉ (0 → 200 000 km) ═══ */
function generateMaintenancePlan(engine){
  if(!engine)return;
  var sec=$("maintenanceSection");if(sec)sec.classList.remove("hidden");
  var mc=$("maintenanceContent");if(!mc)return;
  
  var isEV=nb(engine.energy).indexOf("electriq")!==-1||nb(engine.energy).indexOf("ev")!==-1;
  var isHybrid=nb(engine.energy).indexOf("hybr")!==-1||nb(engine.energy).indexOf("phev")!==-1;
  var isDiesel=nb(engine.energy).indexOf("diesel")!==-1||nb(engine.energy)==="d";
  var isPetrol=nb(engine.energy).indexOf("essence")!==-1||nb(engine.energy)==="e";
  
  // Déterminer le type de distribution selon le code moteur (heuristique)
  var hasTimingBelt=false;
  var beltInterval=0;
  var codeLower=nb(engine.code);
  if(codeLower.indexOf("eb2")!==-1||codeLower.indexOf("puretech")!==-1||codeLower.indexOf("dv5")!==-1||codeLower.indexOf("bluehdi")!==-1){
    hasTimingBelt=true;beltInterval=100000; // Courroie humide Stellantis
  }else if(codeLower.indexOf("ea211")!==-1||codeLower.indexOf("tsi")!==-1||codeLower.indexOf("tdi")!==-1){
    hasTimingBelt=true;beltInterval=120000; // VAG
  }else if(codeLower.indexOf("n47")!==-1||codeLower.indexOf("b47")!==-1||codeLower.indexOf("b58")!==-1){
    hasTimingBelt=false; // Chaîne BMW
  }else if(codeLower.indexOf("k9k")!==-1){
    hasTimingBelt=true;beltInterval=120000; // Renault dCi
  }
  
  // Intervalles de vidange
  var oilInterval=isDiesel?15000:(isPetrol?15000:30000);
  if(isEV)oilInterval=0;
  
  // Construction du tableau
  var rows=[];
  var kmSteps=[15000,30000,45000,60000,75000,90000,105000,120000,135000,150000,165000,180000,195000,200000];
  
  // En-tête dynamique
  var header="<tr><th>Opération</th>";
  kmSteps.forEach(function(km){header+="<th>"+km.toLocaleString("fr-FR")+" km</th>";});
  header+="</tr>";
  
  // Ligne Vidange
  if(!isEV){
    var vidangeRow="<tr><td><strong>Vidange huile + filtre</strong></td>";
    kmSteps.forEach(function(km){
      var needed=(km%oilInterval===0);
      vidangeRow+="<td>"+(needed?"✔":"")+"</td>";
    });
    vidangeRow+="</tr>";
    rows.push(vidangeRow);
  }
  
  // Ligne Filtre Air
  var airRow="<tr><td>Filtre air</td>";
  kmSteps.forEach(function(km){
    var needed=(km%30000===0);
    airRow+="<td>"+(needed?"✔":"")+"</td>";
  });
  airRow+="</tr>";
  rows.push(airRow);
  
  // Ligne Filtre Carburant (Diesel uniquement)
  if(isDiesel){
    var fuelRow="<tr><td>Filtre carburant</td>";
    kmSteps.forEach(function(km){
      var needed=(km%30000===0);
      fuelRow+="<td>"+(needed?"✔":"")+"</td>";
    });
    fuelRow+="</tr>";
    rows.push(fuelRow);
  }
  
  // Ligne Bougies (Essence/Hybride)
  if(isPetrol||isHybrid){
    var sparkRow="<tr><td>Bougies d'allumage</td>";
    kmSteps.forEach(function(km){
      var needed=(km%60000===0);
      sparkRow+="<td>"+(needed?"✔":"")+"</td>";
    });
    sparkRow+="</tr>";
    rows.push(sparkRow);
  }
  
  // Ligne Distribution
  if(hasTimingBelt&&beltInterval>0){
    var distRow="<tr><td><strong>Distribution (courroie)</strong></td>";
    kmSteps.forEach(function(km){
      var needed=(km>=beltInterval&&km%beltInterval===0);
      distRow+="<td>"+(needed?"⚠️ "+beltInterval/1000+"k":"")+"</td>";
    });
    distRow+="</tr>";
    rows.push(distRow);
  }else if(!hasTimingBelt&&!isEV){
    var chainRow="<tr><td>Chaîne distribution (contrôle)</td>";
    kmSteps.forEach(function(km){
      var needed=(km%60000===0);
      chainRow+="<td>"+(needed?"🔍":"")+"</td>";
    });
    chainRow+="</tr>";
    rows.push(chainRow);
  }
  
  // Ligne Liquide Frein
  var brakeFluidRow="<tr><td>Liquide de frein</td>";
  kmSteps.forEach(function(km){
    var needed=(km%45000===0); // Tous les 2-3 ans approx
    brakeFluidRow+="<td>"+(needed?"✔":"")+"</td>";
  });
  brakeFluidRow+="</tr>";
  rows.push(brakeFluidRow);
  
  // Ligne Plaquettes Frein
  var brakePadRow="<tr><td>Plaquettes frein (contrôle)</td>";
  kmSteps.forEach(function(km){
    var needed=(km%30000===0);
    brakePadRow+="<td>"+(needed?"🔍":"")+"</td>";
  });
  brakePadRow+="</tr>";
  rows.push(brakePadRow);
  
  // Ligne Pneus
  var tireRow="<tr><td>Pneus / Géométrie</td>";
  kmSteps.forEach(function(km){
    var needed=(km%30000===0);
    tireRow+="<td>"+(needed?"🔍":"")+"</td>";
  });
  tireRow+="</tr>";
  rows.push(tireRow);
  
  // Ligne Batterie 12V
  var batt12Row="<tr><td>Batterie 12V (test)</td>";
  kmSteps.forEach(function(km){
    var needed=(km%30000===0);
    batt12Row+="<td>"+(needed?"🔋":"")+"</td>";
  });
  batt12Row+="</tr>";
  rows.push(batt12Row);
  
  // Lignes spécifiques EV/Hybride
  if(isEV||isHybrid){
    var hvRow="<tr><td><strong>Batterie HV (SOH)</strong></td>";
    kmSteps.forEach(function(km){
      var needed=(km%30000===0);
      hvRow+="<td>"+(needed?"🔋 HV":"")+"</td>";
    });
    hvRow+="</tr>";
    rows.push(hvRow);
    
    var coolantHVRow="<tr><td>LDR circuit HV</td>";
    kmSteps.forEach(function(km){
      var needed=(km%60000===0);
      coolantHVRow+="<td>"+(needed?"✔":"")+"</td>";
    });
    coolantHVRow+="</tr>";
    rows.push(coolantHVRow);
  }
  
  // Ligne Climatisation
  var acRow="<tr><td>Climatisation (contrôle)</td>";
  kmSteps.forEach(function(km){
    var needed=(km%60000===0);
    acRow+="<td>"+(needed?"❄️":"")+"</td>";
  });
  acRow+="</tr>";
  rows.push(acRow);
  
  // Assemblage final
  var html='<div class="maintenance-header">';
  html+='<h4>🧰 Plan d\'entretien corrélé</h4>';
  html+='<p class="meta"><strong>'+esc(engine.brand+' '+engine.model)+'</strong> · '+esc(engine.displacement)+' · '+engine.power+' ch · '+esc(engine.energy)+'</p>';
  html+='<p class="hint">Code moteur : <strong>'+esc(engine.code)+'</strong> · Intervalle jusqu\'à 200 000 km</p>';
  html+='</div>';
  
  html+='<div class="table-responsive"><table class="admin-table maintenance-table">';
  html+='<thead>'+header+'</thead>';
  html+='<tbody>'+rows.join("")+'</tbody>';
  html+='</table></div>';
  
  // Légende
  html+='<div class="maintenance-legend">';
  html+='<p><strong>Légende :</strong> ✔ = Remplacement · 🔍 = Contrôle visuel · ⚠️ = Opération critique · 🔋 = Test batterie · ❄️ = Clim · 🔋 HV = Santé batterie haute tension</p>';
  html+='<p class="hint">Intervalles basés sur usage mixte standard. Adapter selon conduite sévère (ville, remorquage, climat extrême).</p>';
  html+='</div>';
  
  mc.innerHTML=html;
}

function pushHistory(e,n){
  var h=[];try{h=JSON.parse(localStorage.getItem(K.history)||"[]");}catch(x){}
  h.unshift({label:e.brand+" "+e.model+" "+sel.year,n:n,date:new Date().toISOString()});
  try{localStorage.setItem(K.history,JSON.stringify(h.slice(0,20)));}catch(x){}renderHistory();
}
function renderHistory(){
  var el=$("historyList");if(!el)return;
  var h=[];try{h=JSON.parse(localStorage.getItem(K.history)||"[]");}catch(x){}
  el.innerHTML=h.length?h.map(function(x){return '<div class="history-item">'+esc(x.label)+' ('+x.n+')</div>';}).join(""):'<p class="hint">Vide</p>';
}
window.copyResults=function(){var c=$("resultsContent");if(c)navigator.clipboard.writeText(c.innerText).then(function(){KEVUI.toast("Copié","ok");});};
window.printReport=function(){window.print();};

/* ═══ RECHERCHE MASSIVE PAR FILTRE CASCADE ═══ */
function initMassiveFilters(){
  var fb=$("fBrand");
  if(fb){
    fb.innerHTML='<option value="">Toutes marques</option>';
    (appData.brands||[]).map(function(b){return b.name;}).sort().forEach(function(n){
      var o=document.createElement("option");o.value=n;o.textContent=n;fb.appendChild(o);
    });
  }
  resetFilterSearch();
}

window.onFilterBrandChange = function(){
  fState.brand = $("fBrand") ? $("fBrand").value : "";
  var fy=$("fYear");
  if(fy){
    fy.innerHTML='<option value="">Toutes années</option>';
    fy.disabled=false;
    
    if(!fState.brand){
      var allYears=new Set();
      (appData.engines||[]).forEach(function(e){allYears.add(e.y1);allYears.add(e.y2);});
      Array.from(allYears).sort(function(a,b){return b-a;}).forEach(function(y){
        var o=document.createElement("option");o.value=y;o.textContent=y;fy.appendChild(o);
      });
    } else {
      var years=new Set();
      (appData.engines||[]).filter(function(e){return e.brand===fState.brand;}).forEach(function(e){
        for(var y=e.y1;y<=e.y2;y++)years.add(y);
      });
      Array.from(years).sort(function(a,b){return b-a;}).forEach(function(y){
        var o=document.createElement("option");o.value=y;o.textContent=y;fy.appendChild(o);
      });
    }
  }
  
  var fm=$("fModel");if(fm){fm.innerHTML='<option value="">Tous modèles</option>';fm.disabled=true;}
  var fe=$("fEngine");if(fe){fe.innerHTML='<option value="">Toutes motorisations</option>';fe.disabled=true;}
  fState.year="";fState.model="";fState.engineId=null;
};

window.onFilterYearChange = function(){
  fState.year = $("fYear") ? $("fYear").value : "";
  var fm=$("fModel");
  if(fm){
    fm.innerHTML='<option value="">Tous modèles</option>';
    fm.disabled=false;
    
    var models=[];
    if(!fState.brand){
      (appData.engines||[]).filter(function(e){return (!fState.year || (e.y1<=+fState.year && +fState.year<=e.y2));})
      .forEach(function(e){if(models.indexOf(e.model)===-1)models.push(e.model);});
    } else {
      (appData.engines||[]).filter(function(e){
        return e.brand===fState.brand && (!fState.year || (e.y1<=+fState.year && +fState.year<=e.y2));
      }).forEach(function(e){if(models.indexOf(e.model)===-1)models.push(e.model);});
    }
    
    models.sort().forEach(function(m){
      var yearsLabel=getModelYears(fState.brand,m);
      var o=document.createElement("option");o.value=m;o.textContent=m+" ("+yearsLabel+")";fm.appendChild(o);
    });
  }
  
  var fe=$("fEngine");if(fe){fe.innerHTML='<option value="">Toutes motorisations</option>';fe.disabled=true;}
  fState.model="";fState.engineId=null;
};

window.onFilterModelChange = function(){
  fState.model = $("fModel") ? $("fModel").value : "";
  var fe=$("fEngine");
  if(fe){
    fe.innerHTML='<option value="">Toutes motorisations</option>';
    fe.disabled=false;
    
    var engines=[];
    if(fState.brand && fState.model){
      engines=(appData.engines||[]).filter(function(e){
        return e.brand===fState.brand && e.model===fState.model && 
               (!fState.year || (e.y1<=+fState.year && +fState.year<=e.y2));
      });
    } else if (fState.model) {
       engines=(appData.engines||[]).filter(function(e){
         return e.model===fState.model && (!fState.year || (e.y1<=+fState.year && +fState.year<=e.y2));
       });
    }
    
    engines.sort(function(a,b){return a.power-b.power;}).forEach(function(e){
      var o=document.createElement("option");
      o.value=e.id;
      o.textContent=e.displacement+" "+e.power+"ch ("+e.code+")";
      fe.appendChild(o);
    });
  }
  fState.engineId=null;
};

window.onFilterEngineChange = function(){
  var val=$("fEngine") ? $("fEngine").value : "";
  fState.engineId=val!==""?+val:null;
};

window.runFilteredSearch = function(){
  var keyword=nb($("fKeyword") ? $("fKeyword").value.trim() : "");
  var results=[];
  
  (appData.faults||[]).forEach(function(f){
    var include=true;
    
    if(fState.brand && f.brands && f.brands.length && f.brands.indexOf(fState.brand)===-1) include=false;
    
    if(include && fState.year){
      var y=+fState.year;
      if(f.yearStart && y<f.yearStart) include=false;
      if(f.yearEnd && y>f.yearEnd) include=false;
    }
    
    if(include && fState.model && f.models && f.models.length && f.models.indexOf(fState.model)===-1) include=false;
    
    if(include && fState.engineId){
      var eng=(appData.engines||[]).find(function(x){return x.id===fState.engineId;});
      if(eng && f.engineCodes && f.engineCodes.length){
        var codeHit=false;
        for(var c=0;c<f.engineCodes.length;c++){
           if(nb(f.engineCodes[c]).indexOf(nb(eng.code))!==-1 || nb(eng.code).indexOf(nb(f.engineCodes[c]))!==-1){
             codeHit=true;break;
           }
        }
        if(!codeHit) include=false;
      }
    }
    
    if(include && keyword){
      var hay=nb([f.title,f.symptoms,(f.causes||[]).join(" "),(f.dtcs||[]).join(" ")].join(" "));
      var words=keyword.split(/\s+/),all=true;
      for(var w=0;w<words.length;w++){if(hay.indexOf(words[w])===-1){all=false;break;}}
      if(!all) include=false;
    }
    
    if(include) results.push(f);
  });
  
  results.sort(function(a,b){return scoreF(b)-scoreF(a);});
  
  var container=$("filteredResults");
  if(container){
    if(results.length===0){
      container.innerHTML='<p class="hint" style="text-align:center;padding:20px;">Aucune fiche ne correspond à ces critères.</p>';
    } else {
      var html='<div class="group-title">Résultats Filtrés<span class="count-pill">'+results.length+'</span></div>';
      html+=results.map(faultHTML).join("");
      container.innerHTML=html;
    }
  }
  
  if(window.KEVUI)KEVUI.toast(results.length+" fiche(s) trouvée(s)","ok",null,2000);
};

window.resetFilterSearch = function(){
  safeSet("fBrand","");
  var fy=$("fYear");if(fy){fy.innerHTML='<option value="">Toutes années</option>';fy.disabled=true;}
  var fm=$("fModel");if(fm){fm.innerHTML='<option value="">Tous modèles</option>';fm.disabled=true;}
  var fe=$("fEngine");if(fe){fe.innerHTML='<option value="">Toutes motorisations</option>';fe.disabled=true;}
  safeSet("fKeyword","");
  var fr=$("filteredResults");if(fr)fr.innerHTML="";
  fState={brand:"",year:"",model:"",engineId:null};
};

/* ═══ DTC ═══ */
function searchDTC(){
  var code=$("dtcInput") ? $("dtcInput").value.trim().toUpperCase() : "";
  var out=$("dtcResults");if(!out)return;if(!code){out.innerHTML="";return;}
  var d=(appData.dtcDict||{})[code];
  var related=(appData.faults||[]).filter(function(f){return (f.dtcs||[]).indexOf(code)!==-1;});
  var html="";
  if(d)html+='<div class="fault-card medium"><h4>'+esc(code)+' - '+esc(d[0])+'</h4><div class="meta">'+esc(d[1])+'</div></div>';
  else html+='<p class="hint">Code inconnu</p>';
  if(related.length)html+=related.map(faultHTML).join("");
  out.innerHTML=html;
}

/* ═══ ECG & WALLPAPER ═══ */
function initECG(){
  var c=$("ecgCanvas");if(!c)return;var ctx=c.getContext("2d");if(!ctx)return;
  var W,H,off=0,hue=0,mode=localStorage.getItem(K.ecg)||"water";
  function rs(){var r=Math.min(devicePixelRatio||1,2);c.width=(W=innerWidth)*r;c.height=(H=innerHeight)*r;ctx.setTransform(r,0,0,r,0,0);}
  rs();addEventListener("resize",rs);
  (function draw(){
    ctx.clearRect(0,0,W,H);var y=H*0.62;ctx.lineWidth=2;ctx.beginPath();
    for(var x=0;x<W;x+=2){var cyc=((x+off)%240)/240,yy=y;
      if(cyc>0.30&&cyc<0.34)yy=y-6;else if(cyc>0.40&&cyc<0.43)yy=y+22;else if(cyc>0.43&&cyc<0.47)yy=y-70;else if(cyc>0.47&&cyc<0.50)yy=y+16;else if(cyc>0.58&&cyc<0.63)yy=y-14;
      if(x===0)ctx.moveTo(x,yy);else ctx.lineTo(x,yy);}
    var col;if(mode==="rainbow"){hue=(hue+0.6)%360;col="hsl("+hue+",85%,60%)";}else if(mode==="green")col="#00ff88";else if(mode==="red")col="#ff3366";else if(mode==="blue")col="#00aaff";else{var h=190+Math.sin(Date.now()/1800)*25;col="hsl("+h+",75%,58%)";}
    ctx.strokeStyle=col;ctx.shadowBlur=12;ctx.shadowColor=col;ctx.stroke();off=(off+2.4)%240;requestAnimationFrame(draw);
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
