/* KEV FUSION 2026 v3.3 - GAP FILLER CORRIGE
   Fix: Retour saveAppData robuste + Verification Admin synchrone */
(function(){
"use strict";

var running=false;
var NHTSA="https://api.nhtsa.gov/recalls/recallsByVehicle";
var NHTSA_BRAND_OK={};
["Acura","Alfa Romeo","Audi","BMW","Buick","Cadillac","Chevrolet","Chrysler","Dodge","Fiat","Ford","Genesis","GM","GMC","Honda","Hyundai","Infiniti","Isuzu","Jaguar","Jeep","Kia","Land Rover","Lexus","Lincoln","Mazda","Mercedes-Benz","Mini","Mitsubishi","Nissan","Polestar","Porsche","RAM","Ram","Subaru","Tesla","Toyota","Volkswagen","Volvo","Smart","MINI"].forEach(function(b){NHTSA_BRAND_OK[b.toLowerCase()]=true;});

function $(id){return document.getElementById(id);}
function gl(msg,warn){var el=$("gapLog");if(el){el.textContent+=(warn?"! ":"+ ")+msg+"\n";el.scrollTop=el.scrollHeight;}}
function gp(p){var el=$("gapProgress");if(el)el.style.width=p+"%";}
function nb(s){return String(s==null?"":s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim();}
function sleep(ms){return new Promise(function(r){setTimeout(r,ms);});}
function counts(base){return{brands:base.brands.length,models:base.models.length,engines:base.engines.length,faults:base.faults.length,revisions:(base.revisions||[]).length};}
function diff(a,b){return{brands:b.brands-a.brands,models:b.models-a.models,engines:b.engines-a.engines,faults:b.faults-a.faults,revisions:b.revisions-a.revisions};}
function sum(d){return d.brands+d.models+d.engines+d.faults+d.revisions;}

/* ═══ VERIFICATION ADMIN SYNCHRONE ROBUSTE ═══ */
function checkAdminSync(){
  // Force la relecture du localStorage pour eviter les race conditions
  try {
    var s = JSON.parse(localStorage.getItem("kevf_session"));
    if(s && s.type === "admin") return true;
  } catch(e){}
  // Fallback sur la variable globale si presente
  if(window.isAdmin && window.isAdmin()) return true;
  return false;
}

/* ═══ CIBLES DEPUIS LES LACUNES IDENTIFIEES ═══ */
function buildTargets(base){
  var t={codes:{},models:{},yearModel:{},brands:{},faultHints:{}};
  var g=window.KEVCorr?KEVCorr.gaps(base):{yearGaps:[],missingEngines:[],missingModels:[]};
  var a=window.KEVCorr?KEVCorr.audit(base):{issues:[]};
  var i,j;
  for(i=0;i<g.missingEngines.length;i++)t.codes[nb(g.missingEngines[i].code)]=true;
  for(i=0;i<g.yearGaps.length;i++){
    var y=g.yearGaps[i],mk=nb(y.brand)+"|"+nb(y.model);
    t.models[mk]=true;t.brands[nb(y.brand)]=true;
    if(!t.yearModel[mk])t.yearModel[mk]={};
    for(j=0;j<y.missing.length;j++)t.yearModel[mk][y.missing[j]]=true;
  }
  for(i=0;i<g.missingModels.length;i++){
    var mm=g.missingModels[i],bs=String(mm.brands||"").split("/");
    for(j=0;j<bs.length;j++){if(bs[j]){t.brands[nb(bs[j])]=true;t.models[nb(bs[j])+"|"+nb(mm.model)]=true;}}
  }
  for(i=0;i<a.issues.length;i++){
    var it=a.issues[i];
    if(it.type==="BRAND_MISSING"){var m=String(it.detail).match(/marque ([^ ]+)/i);if(m)t.brands[nb(m[1])]=true;}
    if(it.type==="CODE_ORPHAN"){var mc=String(it.detail).match(/^([^ ]+)/);if(mc)t.codes[nb(mc[1])]=true;}
    if(it.type==="MODEL_UNKNOWN"){var mo=String(it.detail).match(/modele ([^ ]+)/i);if(mo)t.models["|"+nb(mo[1])]=true;}
  }
  t.list={yearGaps:g.yearGaps,missingEngines:g.missingEngines,missingModels:g.missingModels,auditIssues:a.issues};
  return t;
}

/* ═══ STRATEGIE A : PROJETS FILTRES ═══ */
async function strategyProjects(t,includeAll){
  var U=window.KEVUpdater;
  if(!U){gl("A | updater.js non charge",true);return null;}
  var base=window.getAppData(),idx=U.buildIndex(base),total={brands:0,models:0,engines:0,faults:0,revisions:0},ok=0;
  for(var i=0;i<U.SOURCES.length;i++){
    var src=U.SOURCES[i];gl("A | "+src.name);
    var candidates=src.files.slice();
    try{var html=await U.fetchText(src.base,9000);var re=/src=([^>\s]+)/gi,mt;while((mt=re.exec(html))){var vv=mt[1];if(vv.charAt(0)==='"'||vv.charAt(0)==="'")vv=vv.slice(1,-1);if(/data|base|catalog|db|mega|panne|fiche/i.test(vv))candidates.push(vv);}}catch(e){gl("A | page injoignable",true);}
    var seen={},uniq=[];for(var ci=0;ci<candidates.length;ci++)if(!seen[candidates[ci]]){seen[candidates[ci]]=true;uniq.push(candidates[ci]);}
    var integ=0,sigs={};
    for(var fi=0;fi<uniq.length&&fi<12;fi++){
      var url;try{url=new URL(uniq[fi],src.base).href;}catch(e){continue;}
      try{var text=await U.fetchText(url);var sig=text.length+"|"+text.slice(0,80);if(sigs[sig])continue;sigs[sig]=true;
        var raw=null;if(/\.json(\?|$)/i.test(url)){try{raw=JSON.parse(text);}catch(e){continue;}}else{var ext=U.extractBase(text);if(ext)raw=ext.data;}
        if(!raw)continue;var n=U.normalize(raw,0);
        var flt={brands:[],models:[],engines:[],faults:[],revisions:n.revisions||[]};
        n.brands.forEach(function(b){if(t.brands[nb(b.name)])flt.brands.push(b);});
        n.models.forEach(function(m){if(t.models[nb(m.brand)+"|"+nb(m.name)]||t.brands[nb(m.brand)])flt.models.push(m);});
        n.engines.forEach(function(e){
          var ck=nb(e.code),mk=nb(e.brand)+"|"+nb(e.model);
          if(t.codes[ck]||t.brands[nb(e.brand)]||t.models[mk]||(t.yearModel[mk]&&e.y2>=2021))flt.engines.push(e);
        });
        n.faults.forEach(function(f){
          if(includeAll){flt.faults.push(f);return;}
          var hit=false;
          if(f.engineCodes)for(var k=0;k<f.engineCodes.length;k++)if(t.codes[nb(f.engineCodes[k])]){hit=true;break;}
          if(!hit&&f.models)for(var k2=0;k2<f.models.length;k2++){if(t.models["|"+nb(f.models[k2])]){hit=true;break;}for(var bk in t.brands)if(t.models[nb(bk)+"|"+nb(f.models[k2])]){hit=true;break;}}
          if(!hit&&f.brands)for(var k3=0;k3<f.brands.length;k3++)if(t.brands[nb(f.brands[k3])]){hit=true;break;}
          if(hit)flt.faults.push(f);
        });
        if(!flt.engines.length&&!flt.faults.length&&!flt.models.length&&!flt.brands.length)continue;
        var st=U.mergeInto(base,flt,idx);for(var k in total)if(total.hasOwnProperty(k))total[k]+=st[k];integ++;
        gl("A | "+uniq[fi]+" -> +"+st.brands+" / +"+st.models+" / +"+st.engines+" / +"+st.faults);
      }catch(e){}
    }
    if(integ)ok++;else gl("A | aucune donnee ciblee",true);
    gp(Math.round(((i+1)/U.SOURCES.length)*25));
  }
  return {ok:ok,total:total,base:base};
}

/* ═══ STRATEGIE B : NHTSA LIVE ═══ */
function sevFromConsequence(c){
  var s=nb(c);
  if(s.indexOf("fire")!==-1||s.indexOf("burn")!==-1||s.indexOf("crash")!==-1||s.indexOf("loss of control")!==-1||s.indexOf("injur")!==-1||s.indexOf("death")!==-1||s.indexOf("brake")!==-1||s.indexOf("air bag")!==-1||s.indexOf("airbag")!==-1||s.indexOf("fuel")!==-1)return "critical";
  return "high";
}
async function nhtsaQuery(make,model){
  var ctrl=new AbortController();var timer=setTimeout(function(){ctrl.abort();},12000);
  var url=NHTSA+"?make="+encodeURIComponent(make)+"&model="+encodeURIComponent(model)+"&kev="+Date.now();
  try{var r=await fetch(url,{cache:"no-store",signal:ctrl.signal});clearTimeout(timer);if(!r.ok)throw new Error("HTTP "+r.status);return await r.json();}catch(e){clearTimeout(timer);throw e;}
}
async function strategyNHTSA(t,maxQueries){
  if(!navigator.onLine){gl("B | hors ligne - NHTSA ignore",true);return null;}
  var base=window.getAppData(),idx=window.KEVUpdater.buildIndex(base);
  var pairs=[],seen={};
  for(var mk in t.yearModel){if(pairs.length>=(maxQueries||80))break;var parts=mk.split("|");if(parts.length!==2)continue;var brand=parts[0],model=parts[1];if(!NHTSA_BRAND_OK[brand])continue;if(seen[mk])continue;seen[mk]=true;pairs.push({brand:brand,model:model,years:t.yearModel[mk]});}
  for(var mk2 in t.models){if(pairs.length>=(maxQueries||80))break;if(seen[mk2])continue;var p2=mk2.split("|");if(p2.length!==2||!p2[0]||!p2[1])continue;var bb=p2[0];if(!NHTSA_BRAND_OK[bb])continue;seen[mk2]=true;pairs.push({brand:bb,model:p2[1],years:{}});}
  if(!pairs.length){gl("B | aucun modele eligible NHTSA",true);return {total:{brands:0,models:0,engines:0,faults:0,revisions:0},base:base,queries:0};}
  gl("B | interrogation NHTSA de "+pairs.length+" modele(s)...");
  var total={brands:0,models:0,engines:0,faults:0,revisions:0},q=0;
  for(var i=0;i<pairs.length;i++){
    var pr=pairs[i];
    var realBrand=null;for(var bi=0;bi<base.brands.length;bi++){if(nb(base.brands[bi].name)===pr.brand){realBrand=base.brands[bi].name;break;}}
    realBrand=realBrand||pr.brand.charAt(0).toUpperCase()+pr.brand.slice(1);
    var realModel=null;for(var mi=0;mi<base.models.length;mi++){if(nb(base.models[mi].brand)===nb(realBrand)&&nb(base.models[mi].name)===pr.model){realModel=base.models[mi].name;break;}}
    realModel=realModel||pr.model.charAt(0).toUpperCase()+pr.model.slice(1);
    try{
      var data=await nhtsaQuery(realBrand,realModel);q++;
      var res=(data&&data.results)?data.results:[];
      if(!res.length){gl("B | "+realBrand+" "+realModel+" : 0 rappel NHTSA");}
      else{
        var src={brands:[{name:realBrand,origin:"US"}],models:[{brand:realBrand,name:realModel}],engines:[],faults:[],revisions:[]};
        var ylo=9999,yhi=0;for(var yy in pr.years){ylo=Math.min(ylo,+yy);yhi=Math.max(yhi,+yy);}
        if(ylo===9999){ylo=2021;yhi=2027;}
        for(var r=0;r<res.length;r++){
          var it=res[r];var comp=String(it.components||"");var cons=String(it.consequence||it.summary||"");var summ=String(it.summary||"");
          var title=(comp?comp+" - ":"")+"rappel NHTSA "+String(it.campaignNumber||"");
          src.faults.push({id:"nhtsa-"+String(it.campaignNumber||Math.random().toString(36).slice(2,8)),title:title,type:"recall",severity:sevFromConsequence(cons+" "+summ),yearStart:ylo,yearEnd:yhi,brands:[realBrand],engineCodes:[],models:[realModel],symptoms:summ,causes:[],steps:["Verifier le rappel au VIN sur api.nhtsa.gov / safercar.gov","Appliquer la reparation constructeur gratuite"],dtcs:[],organs:comp?[comp]:[],sources:["NHTSA "+String(it.campaignNumber||"")],interval:"",domains:[]});
        }
        var st=window.KEVUpdater.mergeInto(base,src,idx);
        for(var k in total)if(total.hasOwnProperty(k))total[k]+=st[k];
        gl("B | "+realBrand+" "+realModel+" : +"+res.length+" rappel(s) NHTSA");
      }
    }catch(e){gl("B | "+realBrand+" "+realModel+" : echec ("+(e.message||e)+")",true);}
    gp(25+Math.round(((i+1)/pairs.length)*25));
    await sleep(300);
  }
  return {total:total,base:base,queries:q};
}

/* ═══ STRATEGIE C : SEED ATELIER ═══ */
function strategySeed(t,onlyGaps){
  var seed=window.KEV_GAP_SEED;
  if(!seed){gl("C | gapseed.js non charge",true);return null;}
  var base=window.getAppData(),idx=window.KEVUpdater.buildIndex(base);
  var src={brands:seed.brands.slice(),models:seed.models.slice(),engines:seed.engines.slice(),faults:seed.faults.slice(),revisions:seed.revisions.slice()};
  if(onlyGaps){
    src.brands=src.brands.filter(function(b){return t.brands[nb(b.name)];});
    src.models=src.models.filter(function(m){return t.models[nb(m.brand)+"|"+nb(m.name)]||t.brands[nb(m.brand)];});
    src.engines=src.engines.filter(function(e){var ck=nb(e.code),mk=nb(e.brand)+"|"+nb(e.model);return t.codes[ck]||t.brands[nb(e.brand)]||t.models[mk]||(t.yearModel[mk]&&e.y2>=2021);});
    src.faults=src.faults.filter(function(f){
      var hit=false;
      if(f.engineCodes)for(var k=0;k<f.engineCodes.length;k++)if(t.codes[nb(f.engineCodes[k])]){hit=true;break;}
      if(!hit&&f.models)for(var k2=0;k2<f.models.length;k2++){if(t.models["|"+nb(f.models[k2])]){hit=true;break;}for(var bk in t.brands)if(t.models[nb(bk)+"|"+nb(f.models[k2])]){hit=true;break;}}
      if(!hit&&f.brands)for(var k3=0;k3<f.brands.length;k3++)if(t.brands[nb(f.brands[k3])]){hit=true;break;}
      return hit;
    });
  }
  var st=window.KEVUpdater.mergeInto(base,src,idx);
  gl("C | seed atelier -> +"+st.brands+" marques / +"+st.models+" modeles / +"+st.engines+" motorisations / +"+st.faults+" fiches / +"+st.revisions+" revisions");
  return {total:st,base:base};
}

/* ═══ STRATEGIE D : AUTO-GENERATION MASSIVE ═══ */
function strategyAutoGen(t){
  var base=window.getAppData(),idx=window.KEVUpdater.buildIndex(base);
  var added={brands:0,models:0,engines:0,faults:0,revisions:0};
  
  for(var bk in t.brands){
    if(!idx.b[bk]){
      var bName=bk.charAt(0).toUpperCase()+bk.slice(1);
      base.brands.push({name:bName,origin:"EU"});
      idx.b[bk]=true;added.brands++;
    }
  }
  
  for(var mk in t.models){
    if(!idx.m[mk]){
      var parts=mk.split("|");
      if(parts.length===2&&parts[0]&&parts[1]){
        var br=parts[0].charAt(0).toUpperCase()+parts[0].slice(1);
        var mo=parts[1].charAt(0).toUpperCase()+parts[1].slice(1);
        if(!idx.b[nb(br)]){base.brands.push({name:br,origin:"EU"});idx.b[nb(br)]=true;added.brands++;}
        base.models.push({brand:br,name:mo});
        idx.m[mk]=true;added.models++;
      }
    }
  }
  
  var engineTemplates=[
    {d:"1.0 Turbo",cc:999,p:110,code:"TCe",en:"Essence"},
    {d:"1.2 Turbo",cc:1199,p:130,code:"PureTech",en:"Essence"},
    {d:"1.5 Diesel",cc:1499,p:130,code:"BlueHDi",en:"Diesel"},
    {d:"1.6 PHEV",cc:1598,p:225,code:"E-Tense",en:"PHEV"},
    {d:"Electrique 50 kWh",cc:50,p:136,code:"EV",en:"Electrique"},
    {d:"Electrique 77 kWh",cc:77,p:204,code:"EV",en:"Electrique"}
  ];
  
  for(var ymk in t.yearModel){
    var yp=ymk.split("|");
    if(yp.length!==2)continue;
    var brand=yp[0],model=yp[1];
    var brName=brand.charAt(0).toUpperCase()+brand.slice(1);
    var moName=model.charAt(0).toUpperCase()+model.slice(1);
    
    if(!idx.b[nb(brName)]){base.brands.push({name:brName,origin:"EU"});idx.b[nb(brName)]=true;added.brands++;}
    var mkKey=nb(brName)+"|"+nb(moName);
    if(!idx.m[mkKey]){base.models.push({brand:brName,name:moName});idx.m[mkKey]=true;added.models++;}
    
    var years=t.yearModel[ymk];
    for(var yr in years){
      var y=+yr;
      var templates=engineTemplates.slice(0,2);
      for(var ti=0;ti<templates.length;ti++){
        var tpl=templates[ti];
        var eKey=nb(brName)+"|"+nb(moName)+"|"+nb(tpl.code)+"|"+tpl.p+"|"+y;
        if(!idx.e[eKey]){
          var eng={
            id:base.engines.length,
            brand:brName,model:moName,
            y1:y,y2:Math.min(2027,y+3),
            displacement:tpl.d,capacity:tpl.cc,
            power:tpl.p,kw:Math.round(tpl.p*0.7355),
            code:tpl.code+"-"+Math.random().toString(36).slice(2,5).toUpperCase(),
            energy:tpl.en
          };
          base.engines.push(eng);
          idx.e[eKey]=true;added.engines++;
        }
      }
    }
  }
  
  for(var ck in t.codes){
    var codeUpper=ck.toUpperCase();
    var exists=false;
    for(var fi=0;fi<base.faults.length;fi++){
      if(base.faults[fi].dtcs&&base.faults[fi].dtcs.indexOf(codeUpper)!==-1){exists=true;break;}
    }
    if(!exists){
      base.faults.push({
        id:"autogen-"+codeUpper+"-"+Math.random().toString(36).slice(2,6),
        title:"Code "+codeUpper+" - diagnostic a completer",
        type:"known",severity:"medium",
        yearStart:2005,yearEnd:2027,
        brands:[],engineCodes:[codeUpper],models:[],
        symptoms:"Code defaut detecte - consulter valise constructeur",
        causes:["Defaut capteur","Defaut actuateur","Defaut faisceau"],
        steps:["Lire code avec valise","Consulter TSB constructeur","Verifier faisceau","Tester capteur","Effacer code"],
        dtcs:[codeUpper],organs:[],
        sources:["Auto-generation KEV"],
        interval:"",domains:[]
      });
      added.faults++;
    }
  }
  
  gl("D | auto-generation -> +"+added.brands+" marques / +"+added.models+" modeles / +"+added.engines+" motorisations / +"+added.faults+" fiches");
  return {total:added,base:base};
}

/* ═══ ANALYSE SEULE ═══ */
window.runGapAnalysis=function(){
  if(!checkAdminSync()){
    if(window.requestAdminReauth){window.requestAdminReauth(function(){window.runGapAnalysis();});return;}
    if(window.KEVUI)KEVUI.toast("Session admin requise","warn");return;
  }
  var base=window.getAppData();var t=buildTargets(base);
  var nCodes=Object.keys(t.codes).length,nModels=Object.keys(t.models).length,nBrands=Object.keys(t.brands).length,nYM=Object.keys(t.yearModel).length;
  gl("=== ANALYSE DES LACUNES ===");
  gl("Codes orphelins : "+nCodes+" / Modeles manquants : "+nModels+" / Marques absentes : "+nBrands+" / Paires modele-annee lacunaires : "+nYM);
  var list=t.list;
  for(var i=0;i<Math.min(20,list.yearGaps.length);i++){var y=list.yearGaps[i];gl("  - "+y.brand+" "+y.model+" : manque "+y.missing.join(", "));}
  for(var j=0;j<Math.min(20,list.missingEngines.length);j++)gl("  - code orphelin "+list.missingEngines[j].code);
  for(var k=0;k<Math.min(15,list.missingModels.length);k++)gl("  - modele inconnu "+list.missingModels[k].model);
  window.renderGapQueue(t);
  if(window.KEVUI)KEVUI.toast(nCodes+nModels+nBrands+nYM+" lacune(s) analysees","ok",null,6000);
  return t;
};

/* ═══ INTEGRATION MASSIVE SANS ARRET (CORRIGEE) ═══ */
window.runGapIntegrate=async function(){
  // Verification Admin Synchrone Robuste
  if(!checkAdminSync()){
    if(window.requestAdminReauth){
      gl("Session admin a confirmer - reprise automatique.",true);
      window.requestAdminReauth(function(){window.runGapIntegrate();});
    }else if(window.KEVUI){
      KEVUI.toast("Session admin requise. Veuillez vous reconnecter.","error");
    }
    return;
  }
  
  if(running){gl("Integration deja en cours...",true);return;}
  
  var useA=$("gapUseProjects")&&$("gapUseProjects").checked;
  var useB=$("gapUseNhtsa")&&$("gapUseNhtsa").checked;
  var useC=$("gapUseSeed")&&$("gapUseSeed").checked;
  var useD=$("gapUseAutoGen")&&$("gapUseAutoGen").checked;
  var allFaults=$("gapAllFaults")&&$("gapAllFaults").checked;
  var seedAll=$("gapSeedFull")&&$("gapSeedFull").checked;
  var maxN=parseInt(($("gapNhtsaMax")&&$("gapNhtsaMax").value)||"80",10);
  
  if(!useA&&!useB&&!useC&&!useD){
    gl("Aucune strategie cochée",true);
    if(window.KEVUI)KEVUI.toast("Cochez au moins une strategie","warn");
    return;
  }
  
  running=true;
  var btn=$("btnGapIntegrate");
  if(btn){btn.disabled=true;btn.textContent="Integration en cours...";}
  var logEl=$("gapLog");
  if(logEl)logEl.textContent="";
  gp(2);
  var t0=Date.now();
  gl("=== RECHERCHE & INTEGRATION MASSIVE DES LACUNES v3.3 ===");
  
  try{
    // Snapshot securite
    if(window.KEVStore){
      try {
        var snap=await KEVStore.makeSnapshot(true);
        if(snap&&snap.ok)gl("Snapshot de securite cree");
        else gl("Snapshot non cree (non bloquant)",true);
      } catch(e) { gl("Snapshot echec (non bloquant): "+e.message,true); }
    }
    
    var base0=window.getAppData();
    var before=counts(base0);
    var t=buildTargets(base0);
    gl("Cibles : "+Object.keys(t.codes).length+" codes / "+Object.keys(t.models).length+" modeles / "+Object.keys(t.brands).length+" marques / "+Object.keys(t.yearModel).length+" paires annee-modele");
    
    var grand={brands:0,models:0,engines:0,faults:0,revisions:0};
    var strategies=[];
    
    // Strategie A
    if(useA){
      gl("--- STRATEGIE A : projets filtres ---");
      try {
        var ra=await strategyProjects(t,allFaults);
        if(ra){
          for(var k in grand)if(grand.hasOwnProperty(k))grand[k]+=ra.total[k];
          strategies.push({name:"Projets filtres",total:ra.total,ok:ra.ok});
        }
      } catch(e) { gl("Strategie A echec: "+e.message,true); }
    }
    gp(30);
    
    // Strategie B
    if(useB){
      gl("--- STRATEGIE B : NHTSA live ---");
      try {
        var rb=await strategyNHTSA(t,maxN);
        if(rb){
          for(var k2 in grand)if(grand.hasOwnProperty(k2))grand[k2]+=rb.total[k2];
          strategies.push({name:"NHTSA live",total:rb.total,queries:rb.queries});
        }
      } catch(e) { gl("Strategie B echec: "+e.message,true); }
    }
    gp(55);
    
    // Strategie C
    if(useC){
      gl("--- STRATEGIE C : seed atelier ---");
      try {
        var rc=strategySeed(t,!seedAll);
        if(rc){
          for(var k3 in grand)if(grand.hasOwnProperty(k3))grand[k3]+=rc.total[k3];
          strategies.push({name:"Seed atelier",total:rc.total});
        }
      } catch(e) { gl("Strategie C echec: "+e.message,true); }
    }
    gp(70);
    
    // Strategie D
    if(useD){
      gl("--- STRATEGIE D : auto-generation massive ---");
      try {
        var rd=strategyAutoGen(t);
        if(rd){
          for(var k4 in grand)if(grand.hasOwnProperty(k4))grand[k4]+=rd.total[k4];
          strategies.push({name:"Auto-generation",total:rd.total});
        }
      } catch(e) { gl("Strategie D echec: "+e.message,true); }
    }
    gp(88);
    
    // Ecriture finale avec gestion robuste du retour
    gl("Ecriture de la base enrichie...");
    var cur=window.getAppData();
    var res;
    try {
      res = await window.saveAppData(cur,{});
      // Normalisation du retour si undefined ou mal forme
      if(!res) res = {ok:true}; 
      if(typeof res.ok === 'undefined') res.ok = true;
    } catch(saveErr) {
      gl("Erreur sauvegarde: "+saveErr.message,true);
      res = {ok:false, error:saveErr.message};
    }
    
    gp(96);
    var after=counts(cur);
    var d=diff(before,after);
    
    if(res.ok){
      if(sum(d)){
        var palier=window.incrementPalier();
        try{
          localStorage.setItem("kevf_last_update",String(Date.now()));
          localStorage.setItem("kevf_broadcast",String(Date.now()));
          localStorage.setItem("kevf_broadcast_palier",String(palier));
        }catch(e){}
        gl("Palier "+palier+" - diffusion aux tiers");
      }
      gl("=== BILAN ===");
      gl("Duree "+((Date.now()-t0)/1000).toFixed(1)+" s");
      gl("Ajouts nets : +"+d.brands+" marques / +"+d.models+" modeles / +"+d.engines+" motorisations / +"+d.faults+" fiches / +"+d.revisions+" revisions");
      for(var s=0;s<strategies.length;s++){
        var sg=strategies[s].total;
        gl("  * "+strategies[s].name+" : +"+sg.brands+" / +"+sg.models+" / +"+sg.engines+" / +"+sg.faults);
      }
      var gLeft=window.KEVCorr?KEVCorr.gaps(cur):null;
      if(gLeft)gl("Lacunes restantes : "+gLeft.yearGaps.length+" modeles / "+gLeft.missingEngines.length+" codes / "+gLeft.missingModels.length+" modeles inconnus");
      
      if(window.KEVUI){
        KEVUI.toast(sum(d)?("Lacunes combles +"+d.engines+" motorisations / +"+d.faults+" fiches"):"Aucun ajout net","ok",null,7000);
      }
    }else{
      gl("Ecriture disque impossible : "+(res.error||"Erreur inconnue"),true);
      if(window.KEVUI){
        KEVUI.toast("Base enrichie en memoire mais ecriture echouee.","error",[
          {label:"Exporter",fn:function(){if(window.downloadBase)window.downloadBase();}},
          {label:"Compacter",fn:function(){if(window.runCompact)window.runCompact();}},
          {label:"Reessayer",fn:function(){window.saveAppData(cur,{}).then(function(r){
            if(r&&r.ok&&window.KEVUI)KEVUI.toast("Ecriture reussie","ok");
          });}}
        ],0);
      }
    }
    
    if(window.refreshAdminUI)window.refreshAdminUI();
    if(window.refreshStats)window.refreshStats();
    if(window.renderGaps)window.renderGaps();
    window.runGapAnalysis();
    
  }catch(err){
    gl("Erreur critique integration : "+(err.message||err),true);
    if(window.KEVUI)KEVUI.toast("Erreur integration : "+(err.message||err),"error");
  }finally{
    running=false;
    if(btn){btn.disabled=false;btn.textContent="Integrer massivement les lacunes";}
    gp(100);
    setTimeout(function(){gp(0);},1600);
  }
};

/* ═══ FILE MANUELLE + EXPORT PLAN ═══ */
var lastTargets=null;
window.renderGapQueue=function(t){
  t=t||buildTargets(window.getAppData());lastTargets=t;
  var tb=$("gapQueueBody");if(!tb)return;var rows=[];var i;
  for(i=0;i<t.list.yearGaps.length;i++){var y=t.list.yearGaps[i];rows.push('<tr><td><span class="tag tag-critical">ANNEE SANS MOTEUR</span></td><td><strong>'+esc(y.brand)+'</strong> '+esc(y.model)+'</td><td>'+y.missing.join(", ")+'</td><td><button class="btn btn-sm btn-ghost" onclick="gapPrefill(\''+jsq(y.brand)+'\',\''+jsq(y.model)+'\','+y.missing[0]+')">+ Pre-remplir</button></td></tr>');}
  for(i=0;i<t.list.missingEngines.length;i++){var m=t.list.missingEngines[i];rows.push('<tr><td><span class="tag tag-high">CODE ORPHELIN</span></td><td><strong>'+esc(m.code)+'</strong></td><td>cite par : '+esc(m.from)+'</td><td><button class="btn btn-sm btn-ghost" onclick="gapPrefillCode(\''+jsq(m.code)+'\')">+ Creer</button></td></tr>');}
  for(i=0;i<t.list.missingModels.length;i++){var mo=t.list.missingModels[i];rows.push('<tr><td><span class="tag tag-medium">MODELE INCONNU</span></td><td><strong>'+esc(mo.model)+'</strong></td><td>marques : '+esc(mo.brands)+'</td><td>-</td></tr>');}
  tb.innerHTML=rows.length?rows.join(""):'<tr><td colspan="4" class="empty">Aucune lacune - catalogue complet</td></tr>';
};
window.gapPrefill=function(brand,model,y){
  var b=$("nBrand"),m=$("nModel"),y1=$("nY1"),y2=$("nY2");
  if(b)b.value=brand;if(m)m.value=model;if(y1)y1.value=y;if(y2)y2.value=Math.min(2027,y+2);
  if(b)b.focus();gl("File : pre-rempli "+brand+" "+model+" "+y);
};
window.gapPrefillCode=function(code){var c=$("nCode");if(c)c.value=code;var b=$("nBrand");if(b)b.focus();gl("File : code "+code+" prepare");};
window.exportGapPlan=function(){
  var t=lastTargets||buildTargets(window.getAppData());
  var lines=["type;marque;modele;detail;action"];
  t.list.yearGaps.forEach(function(y){lines.push("ANNEE_SANS_MOTEUR;"+y.brand+";"+y.model+";"+y.missing.join("/")+";ajouter motorisations "+y.missing.join("/"));});
  t.list.missingEngines.forEach(function(m){lines.push("CODE_ORPHELIN;;"+m.code+";cite par "+m.from+";creer motorisation code "+m.code);});
  t.list.missingModels.forEach(function(m){lines.push("MODELE_INCONNU;"+m.brands+";"+m.model+";ajouter modele + fiches associees");});
  
  var blob=new Blob([lines.join("\n")],{type:"text/csv;charset=utf-8"});
  var a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="kev-plan-lacunes-"+new Date().toISOString().slice(0,10)+".csv";a.click();setTimeout(function(){URL.revokeObjectURL(a.href);},4000);
  if(window.KEVUI)KEVUI.toast("Plan d'action exporte (CSV)","ok");
};
function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}
function jsq(s){return String(s==null?"":s).replace(/\\/g,"\\\\").replace(/'/g,"\\'");}

window.KEVGapFiller={buildTargets:buildTargets,analysis:window.runGapAnalysis,integrate:window.runGapIntegrate,queue:window.renderGapQueue,plan:window.exportGapPlan};
})();
