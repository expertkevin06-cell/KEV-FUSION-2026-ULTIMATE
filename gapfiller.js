/* KEV FUSION 2026 v4.0 - GAP FILLER MEGA
   Strategies A/B/C/D + E (source distante) + AUTO-FIX correlation apres integration */
(function(){
"use strict";
var running=false;
var NHTSA="https://api.nhtsa.gov/recalls/recallsByVehicle";
var NHTSA_OK={};
["acura","alfa romeo","audi","bmw","buick","cadillac","chevrolet","chrysler","dodge","fiat","ford","genesis","gmc","honda","hyundai","infiniti","isuzu","jaguar","jeep","kia","land rover","lexus","lincoln","mazda","mercedes-benz","mini","mitsubishi","nissan","polestar","porsche","ram","subaru","tesla","toyota","volkswagen","volvo","smart"].forEach(function(b){NHTSA_OK[b]=true;});

function $(id){return document.getElementById(id);}
function gl(msg,warn){var el=$("gapLog");if(el){el.textContent+=(warn?"! ":"+ ")+msg+"\n";el.scrollTop=el.scrollHeight;}else console.log("[GAP] "+msg);}
function gp(p){var el=$("gapProgress");if(el)el.style.width=p+"%";}
function nb(s){return String(s==null?"":s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim();}
function sleep(ms){return new Promise(function(r){setTimeout(r,ms);});}
function counts(b){return{brands:b.brands.length,models:b.models.length,engines:b.engines.length,faults:b.faults.length,revisions:(b.revisions||[]).length};}
function diff(a,b){return{brands:b.brands-a.brands,models:b.models-a.models,engines:b.engines-a.engines,faults:b.faults-a.faults,revisions:b.revisions-a.revisions};}
function sum(d){return d.brands+d.models+d.engines+d.faults+d.revisions;}

function checkAdminSync(){
  try{var s=JSON.parse(localStorage.getItem("kevf_session"));if(s&&s.type==="admin")return true;}catch(e){}
  if(window.isAdmin&&window.isAdmin())return true;
  return false;
}

/* ═══ PROFIL ENERGETIQUE MODELE (EV = 100% electrique) ═══ */
var EV_ONLY_RE=/(^|[^a-z0-9])(e[-\s]?[0-9a-z]+|eq[a-z0-9]*|id[.\s-]?[0-9]+|i[x457][0-9]*|ex[0-9]+|ec[0-9]+|elroq|epiq|ioniq|ev[0-9]+|mg[45]|cyberster|tavascan|born|enyaq|polestar|zeekr|et5|el6|seal|dolphin|atto|sealion|zoe|spring|leaf|ariya|a290|a390|bz4x|smart|c10|b10|t03|n7|courage|dream|electrique|electric|e-tech)([^a-z0-9]|$)/;
function modelProfile(base,brand,model){
  var ex=(base.engines||[]).filter(function(e){return e.brand===brand&&e.model===model;});
  if(ex.length){
    var en={};ex.forEach(function(e){en[e.energy]=true;});
    if(en["Electrique"]&&!en["Essence"]&&!en["Diesel"]&&!en["Hybride"]&&!en["PHEV"])return "EV";
    if(en["Electrique"]||en["PHEV"]||en["Hybride"])return "MIX";
    return "THERM";
  }
  if(EV_ONLY_RE.test(nb(model)))return "EV";
  return "MIX";
}
var T_EV=[{d:"Electrique 50 kWh",cc:50,p:136,code:"EV50",en:"Electrique"},{d:"Electrique 58 kWh",cc:58,p:170,code:"EV58",en:"Electrique"},{d:"Electrique 77 kWh",cc:77,p:204,code:"EV77",en:"Electrique"}];
var T_MIX=[{d:"1.0 Turbo",cc:999,p:110,code:"TCe",en:"Essence"},{d:"1.2 Turbo",cc:1199,p:130,code:"PureTech",en:"Essence"},{d:"1.5 Diesel",cc:1499,p:130,code:"BlueHDi",en:"Diesel"},{d:"1.6 PHEV",cc:1598,p:225,code:"E-Tense",en:"PHEV"},{d:"Electrique 50 kWh",cc:50,p:136,code:"EV50",en:"Electrique"}];
var T_THERM=[{d:"1.0 Turbo",cc:999,p:110,code:"TCe",en:"Essence"},{d:"1.2 Turbo",cc:1199,p:130,code:"PureTech",en:"Essence"},{d:"1.5 Diesel",cc:1499,p:130,code:"BlueHDi",en:"Diesel"},{d:"2.0 Diesel",cc:1997,p:150,code:"EcoBlue",en:"Diesel"}];
function templatesFor(p){return p==="EV"?T_EV:(p==="THERM"?T_THERM:T_MIX);}
function energyFromCode(code){
  var s=nb(code);
  if(s.indexOf("hdi")!==-1||s.indexOf("tdi")!==-1||s.indexOf("dci")!==-1||s.indexOf("crdi")!==-1||s.indexOf("ecoblue")!==-1)return "Diesel";
  if(s.indexOf("phev")!==-1||s.indexOf("e-tense")!==-1)return "PHEV";
  if(s.indexOf("hev")!==-1||s.indexOf("hybrid")!==-1||s.indexOf("e-tech")!==-1)return "Hybride";
  if(s.indexOf("ev")===0||s.indexOf("kwh")!==-1)return "Electrique";
  return "Essence";
}

/* ═══ CIBLES ELARGIES ═══ */
function buildTargets(base){
  var t={codes:{},models:{},yearModel:{},brands:{}};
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
    for(j=0;j<bs.length;j++){if(bs[j]&&bs[j]!=="?"){t.brands[nb(bs[j])]=true;t.models[nb(bs[j])+"|"+nb(mm.model)]=true;}}
  }
  var knownB={},knownM={},knownC={};
  (base.brands||[]).forEach(function(b){knownB[nb(b.name)]=true;});
  (base.models||[]).forEach(function(m){knownM[nb(m.brand)+"|"+nb(m.name)]=true;});
  (base.engines||[]).forEach(function(e){if(e.code)knownC[nb(e.code)]=true;});
  (base.faults||[]).forEach(function(f){
    (f.brands||[]).forEach(function(b){if(!knownB[nb(b)])t.brands[nb(b)]=true;});
    (f.models||[]).forEach(function(m){
      var found=false;
      for(var k in knownM){if(k.split("|")[1]===nb(m)){found=true;break;}}
      if(!found){
        var brs=(f.brands&&f.brands.length)?f.brands:[""];
        for(var bi=0;bi<brs.length;bi++){t.models[nb(brs[bi])+"|"+nb(m)]=true;if(brs[bi])t.brands[nb(brs[bi])]=true;}
      }
    });
    (f.engineCodes||[]).forEach(function(c){if(!knownC[nb(c)])t.codes[nb(c)]=true;});
  });
  t.list={yearGaps:g.yearGaps,missingEngines:g.missingEngines,missingModels:g.missingModels,auditIssues:a.issues};
  return t;
}

/* ═══ A : PROJETS ═══ */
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
      try{
        var text=await U.fetchText(url);var sig=text.length+"|"+text.slice(0,80);if(sigs[sig])continue;sigs[sig]=true;
        var raw=null;if(/\.json(\?|$)/i.test(url)){try{raw=JSON.parse(text);}catch(e){continue;}}else{var ext=U.extractBase(text);if(ext)raw=ext.data;}
        if(!raw)continue;
        var n=U.normalize(raw,0);
        var flt={brands:[],models:[],engines:[],faults:[],revisions:n.revisions||[]};
        n.brands.forEach(function(b){if(t.brands[nb(b.name)])flt.brands.push(b);});
        n.models.forEach(function(m){if(t.models[nb(m.brand)+"|"+nb(m.name)]||t.brands[nb(m.brand)])flt.models.push(m);});
        n.engines.forEach(function(e){var ck=nb(e.code),mk=nb(e.brand)+"|"+nb(e.model);if(t.codes[ck]||t.brands[nb(e.brand)]||t.models[mk]||(t.yearModel[mk]&&e.y2>=2017))flt.engines.push(e);});
        n.faults.forEach(function(f){
          if(includeAll){flt.faults.push(f);return;}
          var hit=false;
          if(f.engineCodes)for(var k=0;k<f.engineCodes.length;k++)if(t.codes[nb(f.engineCodes[k])]){hit=true;break;}
          if(!hit&&f.models)for(var k2=0;k2<f.models.length;k2++){if(t.models["|"+nb(f.models[k2])]){hit=true;break;}for(var bk in t.brands)if(t.models[nb(bk)+"|"+nb(f.models[k2])]){hit=true;break;}}
          if(!hit&&f.brands)for(var k3=0;k3<f.brands.length;k3++)if(t.brands[nb(f.brands[k3])]){hit=true;break;}
          if(hit)flt.faults.push(f);
        });
        if(!flt.engines.length&&!flt.faults.length&&!flt.models.length&&!flt.brands.length)continue;
        var st=U.mergeInto(base,flt,idx);
        for(var k4 in total)if(total.hasOwnProperty(k4))total[k4]+=st[k4];
        integ++;
        gl("A | "+uniq[fi]+" -> +"+st.brands+" / +"+st.models+" / +"+st.engines+" / +"+st.faults);
      }catch(e){}
    }
    if(integ)ok++;else gl("A | aucune donnee ciblee",true);
    gp(Math.round(((i+1)/U.SOURCES.length)*20));
  }
  return {ok:ok,total:total,base:base};
}

/* ═══ B : NHTSA ═══ */
function sevFrom(c){var s=nb(c);if(s.indexOf("fire")!==-1||s.indexOf("crash")!==-1||s.indexOf("brake")!==-1||s.indexOf("air bag")!==-1||s.indexOf("fuel")!==-1||s.indexOf("injur")!==-1)return "critical";return "high";}
async function strategyNHTSA(t,maxQ){
  if(!navigator.onLine){gl("B | hors ligne - ignore",true);return null;}
  var base=window.getAppData(),idx=window.KEVUpdater.buildIndex(base);
  var pairs=[],seen={};
  for(var mk in t.yearModel){if(pairs.length>=(maxQ||60))break;var p=mk.split("|");if(p.length!==2||!NHTSA_OK[p[0]])continue;if(seen[mk])continue;seen[mk]=true;pairs.push({brand:p[0],model:p[1],years:t.yearModel[mk]});}
  if(!pairs.length){gl("B | aucun modele eligible",true);return {total:{brands:0,models:0,engines:0,faults:0,revisions:0},base:base,queries:0};}
  gl("B | NHTSA : "+pairs.length+" modele(s)");
  var total={brands:0,models:0,engines:0,faults:0,revisions:0},q=0;
  for(var i=0;i<pairs.length;i++){
    var pr=pairs[i];
    var rb=null;for(var bi=0;bi<base.brands.length;bi++){if(nb(base.brands[bi].name)===pr.brand){rb=base.brands[bi].name;break;}}
    rb=rb||pr.brand;
    var rm=null;for(var mi=0;mi<base.models.length;mi++){if(nb(base.models[mi].brand)===nb(rb)&&nb(base.models[mi].name)===pr.model){rm=base.models[mi].name;break;}}
    rm=rm||pr.model;
    try{
      var ctrl=new AbortController();var tm=setTimeout(function(){ctrl.abort();},12000);
      var r=await fetch(NHTSA+"?make="+encodeURIComponent(rb)+"&model="+encodeURIComponent(rm)+"&kev="+Date.now(),{cache:"no-store",signal:ctrl.signal});
      clearTimeout(tm);q++;
      var data=await r.json();
      var res=(data&&data.results)?data.results:[];
      if(res.length){
        var src={brands:[{name:rb,origin:"US"}],models:[{brand:rb,name:rm}],engines:[],faults:[],revisions:[]};
        var ylo=9999,yhi=0;for(var yy in pr.years){ylo=Math.min(ylo,+yy);yhi=Math.max(yhi,+yy);}
        if(ylo===9999){ylo=2017;yhi=2027;}
        for(var ri=0;ri<res.length;ri++){
          var it=res[ri];
          src.faults.push({id:"nhtsa-"+String(it.campaignNumber||Math.random().toString(36).slice(2,8)),title:(it.components?it.components+" - ":"")+"rappel NHTSA "+String(it.campaignNumber||""),type:"recall",severity:sevFrom(String(it.consequence||it.summary||"")),yearStart:ylo,yearEnd:yhi,brands:[rb],engineCodes:[],models:[rm],symptoms:String(it.summary||""),causes:[],steps:["Verifier au VIN sur api.nhtsa.gov","Reparation constructeur gratuite"],dtcs:[],organs:it.components?[String(it.components)]:[],sources:["NHTSA "+String(it.campaignNumber||"")],interval:"",domains:[]});
        }
        var st=window.KEVUpdater.mergeInto(base,src,idx);
        for(var k in total)if(total.hasOwnProperty(k))total[k]+=st[k];
        gl("B | "+rb+" "+rm+" : +"+res.length+" rappel(s)");
      }
    }catch(e){gl("B | "+rb+" "+rm+" : echec",true);}
    gp(20+Math.round(((i+1)/pairs.length)*20));
    await sleep(300);
  }
  return {total:total,base:base,queries:q};
}

/* ═══ C : SEED ═══ */
function strategySeed(t,onlyGaps){
  var seed=window.KEV_GAP_SEED;
  if(!seed){gl("C | gapseed.js non charge",true);return null;}
  var base=window.getAppData(),idx=window.KEVUpdater.buildIndex(base);
  var src={brands:seed.brands.slice(),models:seed.models.slice(),engines:seed.engines.slice(),faults:seed.faults.slice(),revisions:(seed.revisions||[]).slice()};
  if(onlyGaps){
    src.brands=src.brands.filter(function(b){return t.brands[nb(b.name)];});
    src.models=src.models.filter(function(m){return t.models[nb(m.brand)+"|"+nb(m.name)]||t.brands[nb(m.brand)];});
    src.engines=src.engines.filter(function(e){var ck=nb(e.code),mk=nb(e.brand)+"|"+nb(e.model);return t.codes[ck]||t.brands[nb(e.brand)]||t.models[mk]||(t.yearModel[mk]&&e.y2>=2017);});
    src.faults=src.faults.filter(function(f){
      var hit=false;
      if(f.engineCodes)for(var k=0;k<f.engineCodes.length;k++)if(t.codes[nb(f.engineCodes[k])]){hit=true;break;}
      if(!hit&&f.models)for(var k2=0;k2<f.models.length;k2++){if(t.models["|"+nb(f.models[k2])]){hit=true;break;}for(var bk in t.brands)if(t.models[nb(bk)+"|"+nb(f.models[k2])]){hit=true;break;}}
      if(!hit&&f.brands)for(var k3=0;k3<f.brands.length;k3++)if(t.brands[nb(f.brands[k3])]){hit=true;break;}
      return hit;
    });
  }
  var st=window.KEVUpdater.mergeInto(base,src,idx);
  gl("C | seed -> +"+st.brands+" / +"+st.models+" / +"+st.engines+" / +"+st.faults);
  return {total:st,base:base};
}

/* ═══ D : AUTO-GENERATION ═══ */
function strategyAutoGen(t){
  var base=window.getAppData(),idx=window.KEVUpdater.buildIndex(base);
  var added={brands:0,models:0,engines:0,faults:0,revisions:0};
  var bk,mk;
  for(bk in t.brands){
    if(!idx.b[bk]){base.brands.push({name:bk.charAt(0).toUpperCase()+bk.slice(1),origin:"EU"});idx.b[bk]=true;added.brands++;}
  }
  for(mk in t.models){
    if(!idx.m[mk]){
      var parts=mk.split("|");
      if(parts.length===2&&parts[0]&&parts[1]){
        var br=parts[0].charAt(0).toUpperCase()+parts[0].slice(1);
        var mo=parts[1].charAt(0).toUpperCase()+parts[1].slice(1);
        if(!idx.b[nb(br)]){base.brands.push({name:br,origin:"EU"});idx.b[nb(br)]=true;added.brands++;}
        base.models.push({brand:br,name:mo});idx.m[mk]=true;added.models++;
      }
    }
  }
  for(var ymk in t.yearModel){
    var yp=ymk.split("|");
    if(yp.length!==2)continue;
    var brName=yp[0].charAt(0).toUpperCase()+yp[0].slice(1);
    var moName=yp[1].charAt(0).toUpperCase()+yp[1].slice(1);
    if(!idx.b[nb(brName)]){base.brands.push({name:brName,origin:"EU"});idx.b[nb(brName)]=true;added.brands++;}
    var mkKey=nb(brName)+"|"+nb(moName);
    if(!idx.m[mkKey]){base.models.push({brand:brName,name:moName});idx.m[mkKey]=true;added.models++;}
    var tpls=templatesFor(modelProfile(base,brName,moName));
    var years=t.yearModel[ymk];
    for(var yr in years){
      var y=+yr;
      for(var ti=0;ti<tpls.length;ti++){
        var tpl=tpls[ti];
        var eKey=nb(brName)+"|"+nb(moName)+"|"+nb(tpl.code)+"|"+tpl.p+"|"+y;
        if(!idx.e[eKey]){
          base.engines.push({id:base.engines.length,brand:brName,model:moName,y1:y,y2:Math.min(2027,y+3),displacement:tpl.d,capacity:tpl.cc,power:tpl.p,kw:Math.round(tpl.p*0.7355),code:tpl.code+"-"+String(y).slice(2),energy:tpl.en});
          idx.e[eKey]=true;added.engines++;
        }
      }
    }
  }
  for(var ck in t.codes){
    var codeUp=ck.toUpperCase();
    var hostFault=null;
    for(var fi=0;fi<base.faults.length;fi++){
      var ff=base.faults[fi];
      if(ff.engineCodes&&ff.engineCodes.some(function(c){return nb(c)===ck;})){hostFault=ff;break;}
    }
    var created=false;
    if(hostFault&&hostFault.models&&hostFault.models.length){
      var mname=hostFault.models[0];
      var bname=(hostFault.brands&&hostFault.brands.length)?hostFault.brands[0]:null;
      if(!bname){for(var mi2=0;mi2<base.models.length;mi2++){if(nb(base.models[mi2].name)===nb(mname)){bname=base.models[mi2].brand;break;}}}
      if(bname){
        var y1=Math.max(2005,+hostFault.yearStart||2017),y2=Math.min(2027,+hostFault.yearEnd||2027);
        var en=energyFromCode(codeUp);
        var pw=en==="Electrique"?204:(en==="Diesel"?130:(en==="PHEV"?225:(en==="Hybride"?140:130)));
        var eKey2=nb(bname)+"|"+nb(mname)+"|"+ck+"|"+pw+"|"+y1;
        if(!idx.e[eKey2]){
          if(!idx.b[nb(bname)]){base.brands.push({name:bname,origin:"EU"});idx.b[nb(bname)]=true;added.brands++;}
          var mk2=nb(bname)+"|"+nb(mname);
          if(!idx.m[mk2]){base.models.push({brand:bname,name:mname});idx.m[mk2]=true;added.models++;}
          base.engines.push({id:base.engines.length,brand:bname,model:mname,y1:y1,y2:y2,displacement:en==="Electrique"?"Electrique 77 kWh":(en==="Diesel"?"1.5 Diesel":"1.2 Turbo"),capacity:en==="Electrique"?77:(en==="Diesel"?1499:1199),power:pw,kw:Math.round(pw*0.7355),code:codeUp,energy:en});
          idx.e[eKey2]=true;added.engines++;created=true;
          gl("D | moteur cree pour code orphelin "+codeUp+" ("+bname+" "+mname+")");
        }
      }
    }
    if(!created){
      var exists=false;
      for(var fj=0;fj<base.faults.length;fj++){if(base.faults[fj].dtcs&&base.faults[fj].dtcs.indexOf(codeUp)!==-1){exists=true;break;}}
      if(!exists){
        base.faults.push({id:"autogen-"+codeUp+"-"+Math.random().toString(36).slice(2,6),title:"Code "+codeUp+" - diagnostic a completer",type:"known",severity:"medium",yearStart:2005,yearEnd:2027,brands:[],engineCodes:[codeUp],models:[],symptoms:"Code defaut detecte - consulter valise constructeur",causes:["Defaut capteur","Defaut actuateur","Defaut faisceau"],steps:["Lire code avec valise","Consulter TSB constructeur","Verifier faisceau","Tester capteur","Effacer code"],dtcs:[codeUp],organs:[],sources:["Auto-generation KEV"],interval:"",domains:[]});
        added.faults++;
      }
    }
  }
  gl("D | auto-gen -> +"+added.brands+" / +"+added.models+" / +"+added.engines+" / +"+added.faults);
  return {total:added,base:base};
}

/* ═══ E : SOURCE DISTANTE PERSONNALISEE ═══ */
async function strategyRemote(t){
  var url=null;
  try{url=localStorage.getItem("kevf_remote_src");}catch(e){}
  if(!url){gl("E | aucune source distante configuree",true);return null;}
  if(!navigator.onLine){gl("E | hors ligne - ignore",true);return null;}
  var U=window.KEVUpdater;
  if(!U)return null;
  var base=window.getAppData(),idx=U.buildIndex(base);
  gl("E | source distante : "+url);
  try{
    var text=await U.fetchText(url,15000);
    var raw=null;
    try{raw=JSON.parse(text);}catch(e){var ext=U.extractBase(text);if(ext)raw=ext.data;}
    if(!raw){gl("E | format non reconnu",true);return null;}
    var n=U.normalize(raw,0);
    var st=U.mergeInto(base,n,idx);
    gl("E | -> +"+st.brands+" / +"+st.models+" / +"+st.engines+" / +"+st.faults);
    return {total:st,base:base};
  }catch(e){gl("E | echec : "+e.message,true);return null;}
}

/* ═══ AUTO-FIX CORRELATION (respect modele/moteur/puissance) ═══ */
async function autoCorrelateFix(){
  if(!window.KEVCorr)return null;
  var base=window.getAppData();
  var a=KEVCorr.audit(base);
  if(a.fixes&&a.fixes.length){
    var c=KEVCorr.applyFixes(base,a.fixes);
    await window.saveAppData(base,{});
    gl("Correlation auto : "+a.fixes.length+" correction(s) (score "+a.score+"%) - "+
      (c.clampRange||0)+" plages / "+(c.extendBrands||0)+" attributions / "+(c.cleanCodes||0)+" codes / "+(c.addBrand||0)+" marques");
    return c;
  }
  gl("Correlation auto : score "+a.score+"% - aucune correction necessaire");
  return null;
}

/* ═══ PIPELINE ═══ */
async function runPipeline(o){
  var base0=window.getAppData();
  var before=counts(base0);
  var t=buildTargets(base0);
  gl("Cibles : "+Object.keys(t.codes).length+" codes / "+Object.keys(t.models).length+" modeles / "+Object.keys(t.brands).length+" marques / "+Object.keys(t.yearModel).length+" paires annee-modele");
  var grand={brands:0,models:0,engines:0,faults:0,revisions:0},strategies=[];
  if(o.useA){gl("--- A : projets filtres ---");try{var ra=await strategyProjects(t,o.allFaults);if(ra){for(var k in grand)grand[k]+=ra.total[k];strategies.push({name:"Projets",total:ra.total});}}catch(e){gl("A echec: "+e.message,true);}}
  gp(25);
  if(o.useB){gl("--- B : NHTSA live ---");try{var rb=await strategyNHTSA(t,o.maxN);if(rb){for(var k2 in grand)grand[k2]+=rb.total[k2];strategies.push({name:"NHTSA",total:rb.total});}}catch(e){gl("B echec: "+e.message,true);}}
  gp(45);
  if(o.useC){gl("--- C : seed atelier ---");try{var rc=strategySeed(t,!o.seedAll);if(rc){for(var k3 in grand)grand[k3]+=rc.total[k3];strategies.push({name:"Seed",total:rc.total});}}catch(e){gl("C echec: "+e.message,true);}}
  gp(60);
  if(o.useD){gl("--- D : auto-generation ---");try{var rd=strategyAutoGen(t);if(rd){for(var k4 in grand)grand[k4]+=rd.total[k4];strategies.push({name:"AutoGen",total:rd.total});}}catch(e){gl("D echec: "+e.message,true);}}
  gp(75);
  if(o.useE){gl("--- E : source distante ---");try{var re2=await strategyRemote(t);if(re2){for(var k5 in grand)grand[k5]+=re2.total[k5];strategies.push({name:"Distante",total:re2.total});}}catch(e){gl("E echec: "+e.message,true);}}
  gp(85);
  if(o.autoFix!==false){gl("--- Auto-fix correlation ---");try{await autoCorrelateFix();}catch(e){gl("Auto-fix echec: "+e.message,true);}}
  gp(90);
  gl("Ecriture base enrichie...");
  var cur=window.getAppData();
  var res;
  try{res=await window.saveAppData(cur,{});if(!res)res={ok:true};if(typeof res.ok==="undefined")res.ok=true;}
  catch(e){res={ok:false,error:e.message};}
  gp(96);
  var after=counts(cur);
  return {res:res,d:diff(before,after),strategies:strategies,after:after};
}

/* ═══ ANALYSE ═══ */
window.runGapAnalysis=function(){
  if(!checkAdminSync()){
    if(window.requestAdminReauth){window.requestAdminReauth(function(){window.runGapAnalysis();});return;}
    if(window.KEVUI)KEVUI.toast("Session admin requise","warn");return;
  }
  var t=buildTargets(window.getAppData());
  gl("=== ANALYSE DES LACUNES ===");
  gl("Codes : "+Object.keys(t.codes).length+" / Modeles : "+Object.keys(t.models).length+" / Marques : "+Object.keys(t.brands).length+" / Paires annee-modele : "+Object.keys(t.yearModel).length);
  window.renderGapQueue(t);
  if(window.KEVUI)KEVUI.toast("Analyse terminee","ok",null,3000);
  return t;
};

/* ═══ INTEGRATION ═══ */
window.runGapIntegrate=async function(opts){
  if(!checkAdminSync()){
    if(window.requestAdminReauth){window.requestAdminReauth(function(){window.runGapIntegrate(opts);});return;}
    if(window.KEVUI)KEVUI.toast("Session admin requise","error");return;
  }
  if(running){gl("Integration deja en cours",true);return;}
  var o=opts||{};
  if(!opts){
    o={
      useA:!!($("gapUseProjects")&&$("gapUseProjects").checked),
      useB:!!($("gapUseNhtsa")&&$("gapUseNhtsa").checked),
      useC:!!($("gapUseSeed")&&$("gapUseSeed").checked),
      useD:!!($("gapUseAutoGen")&&$("gapUseAutoGen").checked),
      useE:!!($("gapUseRemote")&&$("gapUseRemote").checked),
      allFaults:!!($("gapAllFaults")&&$("gapAllFaults").checked),
      seedAll:!!($("gapSeedFull")&&$("gapSeedFull").checked),
      autoFix:!($("gapNoAutoFix")&&$("gapNoAutoFix").checked),
      maxN:parseInt(($("gapNhtsaMax")&&$("gapNhtsaMax").value)||"60",10)
    };
  }
  if(!o.useA&&!o.useB&&!o.useC&&!o.useD&&!o.useE){gl("Aucune strategie",true);return;}
  running=true;
  var btn=$("btnGapIntegrate");if(btn){btn.disabled=true;btn.textContent="Integration...";}
  var logEl=$("gapLog");if(logEl)logEl.textContent="";
  gp(2);
  var t0=Date.now();
  gl("=== INTEGRATION MASSIVE MEGA v4.0"+(o.auto?" (AUTO LANCEMENT ADMIN)":"")+" ===");
  try{
    if(window.KEVStore){try{await KEVStore.makeSnapshot(true);}catch(e){}}
    var out=await runPipeline(o);
    if(out.res.ok){
      if(sum(out.d)){
        var palier=window.incrementPalier();
        try{
          localStorage.setItem("kevf_last_update",String(Date.now()));
          localStorage.setItem("kevf_broadcast_ts",String(Date.now()));
          localStorage.setItem("kevf_broadcast",String(Date.now()));
        }catch(e){}
        gl("Palier "+palier+" - diffusion auto aux tiers");
      }
      gl("=== BILAN "+((Date.now()-t0)/1000).toFixed(1)+" s ===");
      gl("Ajouts : +"+out.d.brands+" marques / +"+out.d.models+" modeles / +"+out.d.engines+" motorisations / +"+out.d.faults+" fiches");
      var gL=window.KEVCorr?KEVCorr.gaps(window.getAppData()):null;
      if(gL)gl("Lacunes restantes : "+gL.yearGaps.length+" modeles / "+gL.missingEngines.length+" codes");
      if(window.KEVUI)KEVUI.toast(sum(out.d)?("Mega base enrichie : +"+out.d.engines+" motorisations / +"+out.d.faults+" fiches"):"Base deja complete","ok",null,7000);
    }else{
      gl("Ecriture impossible : "+(out.res.error||"?"),true);
      if(window.KEVUI)KEVUI.toast("Base en memoire, ecriture echouee","error",[{label:"Exporter",fn:function(){if(window.downloadBase)window.downloadBase();}}],0);
    }
    if(window.refreshAdminUI)window.refreshAdminUI();
    if(window.refreshStats)window.refreshStats();
    if(window.renderGaps)window.renderGaps();
  }catch(err){
    gl("Erreur critique : "+(err.message||err),true);
    if(window.KEVUI)KEVUI.toast("Erreur integration","error");
  }finally{
    running=false;
    if(btn){btn.disabled=false;btn.textContent="Integrer massivement les lacunes";}
    gp(100);setTimeout(function(){gp(0);},1600);
  }
};

/* ═══ AUTO AU LANCEMENT ADMIN ═══ */
window.runAutoGapIntegration=async function(){
  if(!checkAdminSync())return;
  if(running)return;
  gl("(auto) mega-integration des lacunes au lancement admin...");
  await window.runGapIntegrate({auto:true,useA:navigator.onLine,useB:false,useC:true,useD:true,useE:navigator.onLine,allFaults:false,seedAll:false,autoFix:true,maxN:0});
};

/* ═══ FILE + EXPORT ═══ */
var lastTargets=null;
window.renderGapQueue=function(t){
  t=t||buildTargets(window.getAppData());lastTargets=t;
  var tb=$("gapQueueBody");if(!tb)return;
  var rows=[],i;
  for(i=0;i<t.list.yearGaps.length;i++){var y=t.list.yearGaps[i];rows.push('<tr><td><span class="tag tag-critical">ANNEE SANS MOTEUR</span></td><td><strong>'+esc(y.brand)+'</strong> '+esc(y.model)+'</td><td>'+y.missing.join(", ")+'</td><td><button class="btn btn-sm btn-ghost" onclick="gapPrefill(\''+jsq(y.brand)+'\',\''+jsq(y.model)+'\','+y.missing[0]+')">Pre-remplir</button></td></tr>');}
  for(i=0;i<t.list.missingEngines.length;i++){var m=t.list.missingEngines[i];rows.push('<tr><td><span class="tag tag-high">CODE ORPHELIN</span></td><td><strong>'+esc(m.code)+'</strong></td><td>'+esc(m.from)+'</td><td><button class="btn btn-sm btn-ghost" onclick="gapPrefillCode(\''+jsq(m.code)+'\')">Creer</button></td></tr>');}
  for(i=0;i<t.list.missingModels.length;i++){var mo=t.list.missingModels[i];rows.push('<tr><td><span class="tag tag-medium">MODELE INCONNU</span></td><td><strong>'+esc(mo.model)+'</strong></td><td>'+esc(mo.brands)+'</td><td>-</td></tr>');}
  tb.innerHTML=rows.length?rows.join(""):'<tr><td colspan="4" class="empty">Aucune lacune - catalogue complet</td></tr>';
};
window.gapPrefill=function(b,m,y){var e1=$("nBrand"),e2=$("nModel"),e3=$("nY1"),e4=$("nY2");if(e1)e1.value=b;if(e2)e2.value=m;if(e3)e3.value=y;if(e4)e4.value=Math.min(2027,y+2);};
window.gapPrefillCode=function(c){var e=$("nCode");if(e)e.value=c;};
window.exportGapPlan=function(){
  var t=lastTargets||buildTargets(window.getAppData());
  var lines=["type;marque;modele;detail;action"];
  t.list.yearGaps.forEach(function(y){lines.push("ANNEE_SANS_MOTEUR;"+y.brand+";"+y.model+";"+y.missing.join("/")+";ajouter motorisations");});
  t.list.missingEngines.forEach(function(m){lines.push("CODE_ORPHELIN;;"+m.code+";"+m.from+";creer motorisation");});
  t.list.missingModels.forEach(function(m){lines.push("MODELE_INCONNU;"+m.brands+";"+m.model+";ajouter modele");});
  var blob=new Blob([lines.join("\n")],{type:"text/csv;charset=utf-8"});
  var a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="kev-plan-lacunes.csv";a.click();
  setTimeout(function(){URL.revokeObjectURL(a.href);},4000);
};
function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}
function jsq(s){return String(s==null?"":s).replace(/\\/g,"\\\\").replace(/'/g,"\\'");}
window.KEVGapFiller={buildTargets:buildTargets,autoFix:autoCorrelateFix};
})();
