/* KEV FUSION 2026 v2.5 - UPDATER ASCII SAFE
   Fusion 3 projets + rapport lacunes 2021-2027 + comblage cible */
(function(){
"use strict";

var running=false;

var SOURCES=[
 {name:"v3-fusion-techdiag-maintenance",base:"https://expertkevin06-cell.github.io/v3-fusion-techdiag-maintenance/",
  files:["data.js","js/data.js","database.js","db.js","base.js","catalogue.js","data.json","base.json","catalogue.json","export.json"]},
 {name:"V2newprojet2026",base:"https://expertkevin06-cell.github.io/V2newprojet2026/",
  files:["data.js","js/data.js","database.js","db.js","base.js","mega-base.js","app-data.js","data.json","base.json","mega-base.json","export.json"]},
 {name:"auto-diagnostic",base:"https://expertkevin06-cell.github.io/auto-diagnostic/",
  files:["data.js","js/data.js","database.js","db.js","base.js","assets/data.js","data.json","base.json","export.json"]}
];

function $(id){return document.getElementById(id);}
function log(msg,warn){
  var el=$("syncLog");
  if(el){el.textContent+=(warn?"! ":"+ ")+msg+"\n";el.scrollTop=el.scrollHeight;}
}
function progress(p){var el=$("syncProgress");if(el)el.style.width=p+"%";}

function fetchText(url,ms){
  ms=ms||14000;
  var ctrl=new AbortController();
  var timer=setTimeout(function(){ctrl.abort();},ms);
  var sep=url.indexOf("?")===-1?"?":"&";
  return fetch(url+sep+"kev="+Date.now(),{cache:"no-store",signal:ctrl.signal}).then(function(r){
    clearTimeout(timer);
    if(!r.ok)throw new Error("HTTP "+r.status);
    return r.text();
  }).catch(function(e){clearTimeout(timer);throw e;});
}

function makeSandbox(){
  var listeners={};
  function stub(){
    return {
      style:{setProperty:function(){}},
      classList:{add:function(){},remove:function(){},toggle:function(){},contains:function(){return false;}},
      dataset:{},children:[],value:"",textContent:"",innerHTML:"",options:[],
      addEventListener:function(){},removeEventListener:function(){},appendChild:function(){},removeChild:function(){},
      setAttribute:function(){},getAttribute:function(){return null;},removeAttribute:function(){},
      querySelector:function(){return stub();},querySelectorAll:function(){return[];},
      getContext:function(){return null;},focus:function(){},click:function(){},remove:function(){},closest:function(){return null;},
      insertAdjacentHTML:function(){},scrollIntoView:function(){},
      getBoundingClientRect:function(){return{top:0,left:0,width:0,height:0};}
    };
  }
  function addL(type,fn){listeners[type]=listeners[type]||[];listeners[type].push(fn);}
  var doc={addEventListener:addL,removeEventListener:function(){},
    getElementById:function(){return stub();},querySelector:function(){return stub();},
    querySelectorAll:function(){return[];},createElement:function(){return stub();},
    createTextNode:function(){return stub();},body:stub(),head:stub(),
    documentElement:stub(),readyState:"complete",cookie:""};
  var win={document:doc,addEventListener:addL,removeEventListener:function(){},dispatchEvent:function(){},
    navigator:{onLine:true,userAgent:"KEV-Sandbox",language:"fr-FR",
      serviceWorker:{register:function(){return Promise.resolve();},ready:Promise.resolve()}},
    location:{href:"https://expertkevin06-cell.github.io/",hostname:"expertkevin06-cell.github.io",
      pathname:"/",origin:"https://expertkevin06-cell.github.io",search:"",hash:""},
    localStorage:{getItem:function(){return null;},setItem:function(){},removeItem:function(){},clear:function(){}},
    sessionStorage:{getItem:function(){return null;},setItem:function(){},removeItem:function(){},clear:function(){}},
    console:{log:function(){},warn:function(){},error:function(){},info:function(){}},
    setTimeout:function(){return 0;},setInterval:function(){return 0;},
    clearTimeout:function(){},clearInterval:function(){},
    requestAnimationFrame:function(){return 0;},cancelAnimationFrame:function(){},
    fetch:function(){return Promise.reject(new Error("sandbox"));},
    matchMedia:function(){return{matches:false,addEventListener:function(){},addListener:function(){}};},
    alert:function(){},confirm:function(){return false;},prompt:function(){return null;},
    innerWidth:1280,innerHeight:800,devicePixelRatio:1,performance:{now:function(){return 0;}},
    CustomEvent:function(){},Event:function(){},
    MutationObserver:function(){this.observe=function(){};},
    IntersectionObserver:function(){this.observe=function(){};},
    URL:{createObjectURL:function(){return"";},revokeObjectURL:function(){}},
    history:{pushState:function(){},replaceState:function(){}},
    close:function(){},open:function(){},scrollTo:function(){},
    getComputedStyle:function(){return{getPropertyValue:function(){return"";}};},
    caches:{keys:function(){return Promise.resolve([]);},
      open:function(){return Promise.resolve({addAll:function(){return Promise.resolve();}});},
      delete:function(){return Promise.resolve();}}};
  win.window=win;win.self=win;win.globalThis=win;win.top=win;win.parent=win;
  return {win:win,listeners:listeners};
}

var SKIP=["window","self","globalThis","top","parent","document","navigator","location",
  "localStorage","sessionStorage","console","performance","history","caches","crypto","URL"];

function hasAny(names,args){
  for(var a=0;a<names.length;a++)
    for(var b=0;b<args.length;b++)
      if(names[a].indexOf(args[b])!==-1)return true;
  return false;
}
function scoreBase(o){
  var s=0,keys=Object.keys(o);
  for(var i=0;i<keys.length;i++){
    var v=o[keys[i]];
    if(!Array.isArray(v)||!v.length)continue;
    var objs=[];
    for(var j=0;j<v.length&&objs.length<6;j++)
      if(v[j]&&typeof v[j]==="object")objs.push(v[j]);
    if(!objs.length)continue;
    var set={};
    for(var k=0;k<objs.length;k++){
      var ks=Object.keys(objs[k]);
      for(var m=0;m<ks.length;m++)set[ks[m].toLowerCase()]=true;
    }
    var names=Object.keys(set);
    if(hasAny(names,["marque","brand","make"])&&hasAny(names,["modele","model"]))s+=3;
    if(hasAny(names,["puissance","power","ch","kw"]))s+=2;
    if(hasAny(names,["titre","title"])&&hasAny(names,["symptom","sympt","description"]))s+=3;
    if(hasAny(names,["dtc"]))s+=1;
    if(hasAny(names,["production","annee","year"]))s+=1;
  }
  if(o.brands||o.marques)s+=1;
  if(o.faults||o.fiches||o.pannes)s+=1;
  return s;
}
function extractBase(code){
  var sb=makeSandbox(),win=sb.win;
  try{
    var fn=new Function("window","self","globalThis","document","navigator","location",
      "localStorage","sessionStorage","console","setTimeout","setInterval",
      "requestAnimationFrame","fetch","alert",code);
    fn(win,win,win,win.document,win.navigator,win.location,win.localStorage,
      win.sessionStorage,win.console,win.setTimeout,win.setInterval,
      win.requestAnimationFrame,win.fetch,win.alert);
  }catch(e){}
  var evts=["DOMContentLoaded","load"];
  for(var e=0;e<evts.length;e++){
    var arr=sb.listeners[evts[e]]||[];
    for(var f=0;f<arr.length;f++){
      try{arr[f]({type:evts[e],target:win.document});}catch(x){}
    }
  }
  var best=null,bestScore=0;
  function scan(obj,path,depth){
    if(!obj||typeof obj!=="object"||depth>2)return;
    var sc=scoreBase(obj);
    if(sc>bestScore){bestScore=sc;best={key:path,data:obj};}
    if(depth<2){
      var ks=Object.keys(obj);
      for(var i=0;i<ks.length;i++){
        if(SKIP.indexOf(ks[i])!==-1)continue;
        try{var v=obj[ks[i]];if(v&&typeof v==="object")scan(v,path+"."+ks[i],depth+1);}catch(x){}
      }
    }
  }
  var wk=Object.keys(win);
  for(var i=0;i<wk.length;i++){
    if(SKIP.indexOf(wk[i])!==-1)continue;
    try{var v=win[wk[i]];if(v&&typeof v==="object")scan(v,wk[i],0);}catch(x){}
  }
  return bestScore>=2?best:null;
}

function nb(s){
  return String(s==null?"":s).toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim();
}
function pick(o,names){
  var ks=Object.keys(o);
  for(var i=0;i<ks.length;i++){
    var nk=nb(ks[i]);
    for(var j=0;j<names.length;j++)
      if(nk===names[j]||nk.indexOf(names[j])!==-1)return o[ks[i]];
  }
  return undefined;
}
function toArr(v){
  if(v==null)return[];
  if(Array.isArray(v)){
    var out=[];
    for(var i=0;i<v.length;i++)if(v[i])out.push(String(v[i]));
    return out;
  }
  return String(v).split(/[,;/|]+/).map(function(s){return s.trim();}).filter(Boolean);
}
function parseYears(r){
  var y1=pick(r,["y1","yearstart","andebut","start","debut","anneedebut"]);
  var y2=pick(r,["y2","yearend","anfin","end","fin","anneefin"]);
  var prod=pick(r,["production","years","annees","prod","periode"]);
  if((!y1||!y2)&&typeof prod==="string"){
    var m=prod.match(/(\d{4})\D{1,4}(\d{4})/);
    if(m){y1=y1||Number(m[1]);y2=y2||Number(m[2]);}
    else{var u=prod.match(/(\d{4})/);if(u){y1=y1||Number(u[1]);y2=y2||Number(u[1]);}}
  }
  y1=Number(y1)||2005;y2=Number(y2)||2027;
  y1=Math.max(2005,Math.min(2027,y1));
  y2=Math.max(y1,Math.min(2027,y2));
  return [y1,y2];
}
function mapEnergy(v){
  var s=nb(v);
  if(s==="e"||s.indexOf("essence")!==-1||s.indexOf("petrol")!==-1)return "Essence";
  if(s==="d"||s.indexOf("diesel")!==-1)return "Diesel";
  if(s==="p"||s.indexOf("phev")!==-1||s.indexOf("recharge")!==-1)return "PHEV";
  if(s==="h"||s.indexOf("hybr")!==-1||s.indexOf("hev")!==-1)return "Hybride";
  if(s==="v"||s.indexOf("elect")!==-1||s==="ev"||s==="bev")return "Electrique";
  if(s==="g"||s.indexOf("gpl")!==-1||s.indexOf("gnv")!==-1)return "GPL";
  return v?String(v):"Essence";
}
function mapType(t){
  t=nb(t);
  if(t.indexOf("rappel")!==-1||t==="recall")return "recall";
  if(t.indexOf("campagne")!==-1||t==="campaign")return "campaign";
  if(t.indexOf("tsb")!==-1||t.indexOf("bulletin")!==-1)return "tsb";
  return "known";
}
function mapSev(s){
  s=nb(s);
  if(s.indexOf("crit")!==-1)return "critical";
  if(s.indexOf("elev")!==-1||s==="high")return "high";
  if(s.indexOf("moy")!==-1||s==="medium")return "medium";
  if(s==="info")return "info";
  return "high";
}
function collectArrays(obj,depth,out){
  out=out||[];depth=depth||0;
  if(!obj||typeof obj!=="object"||depth>2)return out;
  var ks=Object.keys(obj);
  for(var i=0;i<ks.length;i++){
    if(SKIP.indexOf(ks[i])!==-1)continue;
    var v=obj[ks[i]];
    if(Array.isArray(v)&&v.length){
      var hasObj=false;
      for(var j=0;j<v.length;j++){if(v[j]&&typeof v[j]==="object"){hasObj=true;break;}}
      if(hasObj)out.push(v);
    }else if(v&&typeof v==="object"&&!Array.isArray(v))collectArrays(v,depth+1,out);
  }
  return out;
}

function normalize(raw,minYear){
  var out={brands:[],models:[],engines:[],faults:[],revisions:[]};
  var arrays=collectArrays(raw,0,[]);
  var se={},sf={},sb={},sm={},sr={};
  function mark(d,k){if(d[k])return false;d[k]=true;return true;}
  for(var ai=0;ai<arrays.length;ai++){
    var arr=arrays[ai];
    for(var ri=0;ri<arr.length;ri++){
      var r=arr[ri];
      if(!r||typeof r!=="object")continue;
      var organe=pick(r,["organe"]);
      if(organe&&pick(r,["newkm","nouveaukm","newmonths"])!==undefined){
        if(mark(sr,nb(organe)+"|"+nb(pick(r,["family","famille","code"])))){
          out.revisions.push({brands:toArr(pick(r,["brands","marques"])),
            family:String(pick(r,["family","famille","code"])||""),organe:String(organe),
            oldKm:Number(pick(r,["oldkm","ancienkm"]))||0,newKm:Number(pick(r,["newkm"]))||0,
            oldMonths:Number(pick(r,["oldmonths","ancienmois"]))||0,
            newMonths:Number(pick(r,["newmonths"]))||0,
            source:String(pick(r,["source"])||"Import projet"),
            motif:String(pick(r,["motif","raison"])||"Intervalle revise")});
        }
        continue;
      }
      var title=pick(r,["titre","title"]);
      var sym=pick(r,["symptom","sympt","description","details"]);
      if(title&&(sym!==undefined||pick(r,["dtc","nature","severite","severity"])!==undefined)){
        if(mark(sf,nb(title)+"|"+mapType(pick(r,["nature","type"])))){
          var yrs=parseYears(r);
          var steps=pick(r,["steps","protocole","protocol","controles"]);
          var stepArr=Array.isArray(steps)?steps.map(String)
            :(steps?String(steps).split(/\n/).filter(Boolean):[]);
          out.faults.push({id:"ext-"+Math.random().toString(36).slice(2,10),
            title:String(title),type:mapType(pick(r,["nature","type"])),
            severity:mapSev(pick(r,["severite","severity","criticite"])),
            yearStart:yrs[0],yearEnd:yrs[1],
            brands:toArr(pick(r,["brands","marques"])),
            engineCodes:toArr(pick(r,["enginecodes","codesmoteur","famille","codes"])),
            models:toArr(pick(r,["models","modeles"])),
            symptoms:String(sym||""),causes:toArr(pick(r,["causes"])),
            steps:stepArr,
            dtcs:toArr(pick(r,["dtcs","dtc"])).map(function(d){return d.toUpperCase();}),
            organs:toArr(pick(r,["organs","organes"])),
            sources:toArr(pick(r,["sources","source"])),
            interval:String(pick(r,["interval","echeance"])||"")});
        }
        continue;
      }
      var brand=pick(r,["marque","brand","make"]);
      var model=pick(r,["modele","model"]);
      var power=parseFloat(String(pick(r,["puissance","power","ch","hp"])||"").replace(/[^\d.]/g,""));
      if(brand&&(model||power)){
        var yrs2=parseYears(r);
        var code=String(pick(r,["codemoteur","enginecode","code","famille"])||"");
        var p=Math.round(power)||0;
        if(minYear&&yrs2[1]<minYear)continue;
        if(mark(se,nb(brand)+"|"+nb(model)+"|"+nb(code)+"|"+p+"|"+yrs2[0])){
          out.engines.push({brand:String(brand),model:String(model||""),
            y1:yrs2[0],y2:yrs2[1],
            displacement:String(pick(r,["cylindree","displacement","label","libelle","type"])||""),
            capacity:Number(pick(r,["cm3","cc","kwh","capacity"]))||0,
            power:p,kw:Number(pick(r,["kw"]))||Math.round(p*0.7355),
            code:code,energy:mapEnergy(pick(r,["energie","energy","carburant"]))});
          if(mark(sb,nb(brand)))
            out.brands.push({name:String(brand),origin:String(pick(r,["origine","origin"])||"EU")});
          if(model&&mark(sm,nb(brand)+"|"+nb(model)))
            out.models.push({brand:String(brand),name:String(model)});
        }
      }
    }
  }
  var br=pick(raw,["brands","marques"]);
  if(Array.isArray(br)){
    for(var bi=0;bi<br.length;bi++){
      var b=br[bi],name=typeof b==="string"?b:(b&&(b.name||b.nom));
      if(name&&mark(sb,nb(name)))
        out.brands.push({name:String(name),
          origin:(typeof b==="object"&&(b.origin||b.origine))||"EU"});
    }
  }
  return out;
}

function buildIndex(base){
  var idx={b:{},m:{},e:{},f:{},r:{}};
  var i;
  for(i=0;i<base.brands.length;i++)idx.b[nb(base.brands[i].name)]=true;
  for(i=0;i<base.models.length;i++)idx.m[nb(base.models[i].brand)+"|"+nb(base.models[i].name)]=true;
  for(i=0;i<base.engines.length;i++){
    var e=base.engines[i];
    idx.e[nb(e.brand)+"|"+nb(e.model)+"|"+nb(e.code)+"|"+(Number(e.power)||0)+"|"+(Number(e.y1)||0)]=true;
  }
  for(i=0;i<base.faults.length;i++){
    var f=base.faults[i];
    idx.f[nb(f.title)+"|"+(f.type||"known")]=true;
  }
  var revs=base.revisions||[];
  for(i=0;i<revs.length;i++)idx.r[nb(revs[i].organe)+"|"+nb(revs[i].family)]=true;
  return idx;
}
function mergeInto(target,src,idx){
  var st={brands:0,models:0,engines:0,faults:0,revisions:0},i,k;
  for(i=0;i<src.brands.length;i++){
    k=nb(src.brands[i].name);
    if(k&&!idx.b[k]){idx.b[k]=true;target.brands.push(src.brands[i]);st.brands++;}
  }
  for(i=0;i<src.models.length;i++){
    var m=src.models[i];k=nb(m.brand)+"|"+nb(m.name);
    if(m.name&&!idx.m[k]){idx.m[k]=true;target.models.push(m);st.models++;}
  }
  for(i=0;i<src.engines.length;i++){
    var en=src.engines[i];if(!en.model)continue;
    k=nb(en.brand)+"|"+nb(en.model)+"|"+nb(en.code)+"|"+(Number(en.power)||0)+"|"+(Number(en.y1)||0);
    if(!idx.e[k]){idx.e[k]=true;en.id=target.engines.length;target.engines.push(en);st.engines++;}
  }
  for(i=0;i<src.faults.length;i++){
    var fo=src.faults[i];k=nb(fo.title)+"|"+(fo.type||"known");
    if(!idx.f[k]){idx.f[k]=true;target.faults.push(fo);st.faults++;}
  }
  for(i=0;i<src.revisions.length;i++){
    var rv=src.revisions[i];k=nb(rv.organe)+"|"+nb(rv.family);
    if(!idx.r[k]){idx.r[k]=true;target.revisions.push(rv);st.revisions++;}
  }
  return st;
}

/* ═══ FETCH LOOP PARTAGEE ═══ */
async function harvest(minYear,onFile){
  var okSources=0,total={brands:0,models:0,engines:0,faults:0,revisions:0};
  var base=window.getAppData();
  var idx=buildIndex(base);
  for(var i=0;i<SOURCES.length;i++){
    var src=SOURCES[i];
    log("-- "+src.name+" --");
    var candidates=src.files.slice();
    try{
      var html=await fetchText(src.base,9000);
      var re=/src=([^>\s]+)/gi,mt;
      while((mt=re.exec(html))){
        var vv=mt[1];
        if(vv.charAt(0)==='"'||vv.charAt(0)==="'")vv=vv.slice(1,-1);
        if(/data|base|catalog|db|mega|panne|fiche/i.test(vv))candidates.push(vv);
      }
      log("Page projet accessible");
    }catch(e){log("Page projet injoignable - fichiers directs",true);}
    var seen={},uniq=[];
    for(var ci=0;ci<candidates.length;ci++){
      if(!seen[candidates[ci]]){seen[candidates[ci]]=true;uniq.push(candidates[ci]);}
    }
    candidates=uniq;
    var integrated=0,sigs={};
    for(var fi=0;fi<candidates.length&&fi<12;fi++){
      var file=candidates[fi],url;
      try{url=new URL(file,src.base).href;}catch(e){continue;}
      try{
        var text=await fetchText(url);
        var sig=text.length+"|"+text.slice(0,80);
        if(sigs[sig])continue;sigs[sig]=true;
        var raw=null,lab="";
        if(/\.json(\?|$)/i.test(url)){
          try{raw=JSON.parse(text);lab="JSON";}catch(e){continue;}
        }else{
          var ext=extractBase(text);
          if(ext){raw=ext.data;lab="window."+ext.key;}
        }
        if(!raw)continue;
        var n=normalize(raw,minYear);
        if(!n.engines.length&&!n.faults.length&&!n.brands.length)continue;
        var st=mergeInto(base,n,idx);
        for(var tk in total)if(total.hasOwnProperty(tk))total[tk]+=st[tk];
        integrated++;
        log(file+" ("+lab+") -> +"+st.brands+" marques / +"+st.models+" modeles / +"+st.engines+" motorisations / +"+st.faults+" fiches");
        if(onFile)onFile(st);
      }catch(e){}
    }
    if(integrated){okSources++;log(integrated+" base(s) integree(s)");}
    else log("Aucune base exploitable sur ce projet",true);
    progress(Math.round(5+((i+1)/SOURCES.length)*75));
  }
  return {okSources:okSources,total:total,base:base};
}

function reportGaps(base){
  if(!window.KEVCorr)return null;
  var g=KEVCorr.gaps(base);
  log("Lacunes 2021-2027 : "+g.yearGaps.length+" modele(s) avec annees sans motorisation / "+
    g.missingEngines.length+" code(s) orphelin(s) / "+g.missingModels.length+" modele(s) inconnu(s)");
  for(var i=0;i<Math.min(8,g.yearGaps.length);i++){
    var y=g.yearGaps[i];
    log("  - "+y.brand+" "+y.model+" : manque "+y.missing.join(", "));
  }
  if(g.yearGaps.length>8)log("  ... et "+(g.yearGaps.length-8)+" autre(s) - voir section Lacunes",true);
  return g;
}

/* ═══ MISE A JOUR MANUELLE COMPLETE ═══ */
window.runManualProjectSync=async function(auto){
  if(!(window.isAdmin&&window.isAdmin())){
    if(window.requestAdminReauth){
      log("Session admin a confirmer - reprise automatique.",true);
      window.requestAdminReauth(function(){window.runManualProjectSync(auto);});
    }else if(window.KEVUI&&KEVUI.toast)KEVUI.toast("Session admin requise.","warn");
    return;
  }
  if(running){log("Mise a jour deja en cours...",true);return;}
  running=true;
  var btn=$("btnManualSync"),label=btn?btn.textContent:"";
  if(btn){btn.disabled=true;btn.textContent="Integration en cours...";}
  var logEl=$("syncLog");if(logEl)logEl.textContent="";
  progress(2);
  var t0=Date.now();
  log("=== MISE A JOUR MANUELLE MASSIVE v2.5 ===");
  try{
    if(window.KEVStore){
      var snap=await KEVStore.makeSnapshot(true);
      if(snap&&snap.ok)log("Snapshot de securite cree");
      else log("Snapshot non cree",true);
    }
    var h=await harvest(0,null);
    progress(84);
    log("Ecriture de la base fusionnee...");
    var res=await window.saveAppData(h.base,{});
    progress(96);
    var added=h.total.engines+h.total.faults+h.total.brands+h.total.models+h.total.revisions;
    if(res.ok){
      log("Ecriture reussie"+(res.compacted?" (compaction auto)":""));
      if(added){
        var palier=window.incrementPalier();
        try{
          localStorage.setItem("kevf_last_update",String(Date.now()));
          localStorage.setItem("kevf_broadcast",String(Date.now()));
          localStorage.setItem("kevf_broadcast_palier",String(palier));
        }catch(e){}
        log("Palier "+palier+" - diffusion aux tiers");
      }
      log("=== BILAN ===");
      log("Sources : "+h.okSources+"/3 - duree "+((Date.now()-t0)/1000).toFixed(1)+" s");
      log("Ajouts : +"+h.total.brands+" marques / +"+h.total.models+" modeles / +"+h.total.engines+" motorisations / +"+h.total.faults+" fiches / +"+h.total.revisions+" revisions");
      reportGaps(h.base);
      if(window.KEVUI&&KEVUI.toast){
        KEVUI.toast(added
          ?("Mise a jour +"+h.total.engines+" motorisations / +"+h.total.faults+" fiches")
          :"Mise a jour terminee - base deja a jour","ok",null,7000);
      }
    }else{
      log("Ecriture disque impossible : "+(res.error||"?"),true);
      if(window.KEVUI&&KEVUI.toast){
        KEVUI.toast("Base fusionnee en memoire mais non ecrite.","error",[
          {label:"Exporter",fn:function(){if(window.downloadBase)window.downloadBase();}},
          {label:"Compacter",fn:function(){if(window.runCompact)window.runCompact();}},
          {label:"Reessayer",fn:function(){window.saveAppData(h.base,{});}}
        ],0);
      }
    }
    if(window.refreshAdminUI)window.refreshAdminUI();
    if(window.refreshStoragePanel)window.refreshStoragePanel();
    if(window.refreshStats)window.refreshStats();
    if(window.renderGaps)window.renderGaps();
  }catch(err){
    log("Erreur inattendue : "+(err.message||err),true);
    if(window.KEVUI&&KEVUI.toast)KEVUI.toast("Erreur : "+(err.message||err),"error");
  }finally{
    running=false;
    if(btn){btn.disabled=false;btn.textContent=label;}
    progress(100);
    setTimeout(function(){progress(0);},1600);
  }
};

/* ═══ COMBLAGE CIBLE 2021-2027 ═══ */
window.runGapFill=async function(){
  if(!(window.isAdmin&&window.isAdmin())){
    if(window.requestAdminReauth){
      window.requestAdminReauth(function(){window.runGapFill();});
    }else if(window.KEVUI&&KEVUI.toast)KEVUI.toast("Session admin requise.","warn");
    return;
  }
  if(running){log("Operation en cours...",true);return;}
  running=true;
  var btn=$("btnGapFill"),label=btn?btn.textContent:"";
  if(btn){btn.disabled=true;btn.textContent="Recherche 2021+ en cours...";}
  var logEl=$("syncLog");if(logEl)logEl.textContent="";
  progress(2);
  log("=== CHASSE AUX LACUNES 2021-2027 ===");
  try{
    var baseBefore=window.getAppData();
    var gBefore=window.KEVCorr?KEVCorr.gaps(baseBefore):null;
    if(gBefore){
      log("Etat avant : "+gBefore.yearGaps.length+" modele(s) lacunaires / "+
        gBefore.missingEngines.length+" code(s) orphelin(s)");
    }
    if(window.KEVStore)await KEVStore.makeSnapshot(true);
    var h=await harvest(2021,null);
    progress(84);
    var res=await window.saveAppData(h.base,{});
    progress(96);
    if(res.ok){
      log("Ecriture reussie");
      if(h.total.engines){
        var palier=window.incrementPalier();
        try{localStorage.setItem("kevf_last_update",String(Date.now()));}catch(e){}
        log("Palier "+palier);
      }
      var gAfter=window.KEVCorr?KEVCorr.gaps(h.base):null;
      log("=== BILAN LACUNES ===");
      log("Ajoutes 2021+ : +"+h.total.engines+" motorisations / +"+h.total.models+" modeles");
      if(gAfter){
        log("Restant : "+gAfter.yearGaps.length+" modele(s) lacunaires / "+
          gAfter.missingEngines.length+" code(s) orphelin(s) / "+gAfter.missingModels.length+" modele(s) inconnu(s)");
        for(var i=0;i<Math.min(10,gAfter.yearGaps.length);i++){
          var y=gAfter.yearGaps[i];
          log("  - "+y.brand+" "+y.model+" : manque "+y.missing.join(", "));
        }
      }
      if(window.KEVUI&&KEVUI.toast){
        KEVUI.toast(gAfter&&gAfter.yearGaps.length===0
          ?"Plus aucune lacune 2021-2027 ✔"
          :"Comblage termine - "+(gAfter?gAfter.yearGaps.length:"?")+" lacune(s) restante(s)","ok",null,7000);
      }
    }else{
      log("Ecriture impossible : "+(res.error||"?"),true);
    }
    if(window.refreshAdminUI)window.refreshAdminUI();
    if(window.renderGaps)window.renderGaps();
    if(window.refreshStats)window.refreshStats();
  }catch(err){
    log("Erreur : "+(err.message||err),true);
  }finally{
    running=false;
    if(btn){btn.disabled=false;btn.textContent=label;}
    progress(100);
    setTimeout(function(){progress(0);},1600);
  }
};

/* ═══ IMPORT / EXPORT ═══ */
window.importJSONFile=function(file){
  if(!(window.isAdmin&&window.isAdmin())){
    if(window.requestAdminReauth){window.requestAdminReauth(function(){window.importJSONFile(file);});return;}
    if(window.KEVUI&&KEVUI.toast)KEVUI.toast("Role admin requis.","warn");
    return;
  }
  if(!file)return;
  if(file.size>60*1024*1024){
    if(window.KEVUI&&KEVUI.toast)KEVUI.toast("Fichier trop volumineux (max 60 Mo)","error");
    return;
  }
  var t=(window.KEVUI&&KEVUI.toast)?KEVUI.toast("Lecture du fichier...","load",null,0):null;
  var reader=new FileReader();
  reader.onload=async function(e){
    try{
      var raw=JSON.parse(e.target.result);
      var n=normalize(raw,0);
      var base=window.getAppData();
      var idx=buildIndex(base);
      if(window.KEVStore)await KEVStore.makeSnapshot(true);
      var st=mergeInto(base,n,idx);
      var res=await window.saveAppData(base,{});
      if(t)t.close();
      var added=st.brands+st.models+st.engines+st.faults+st.revisions;
      log("Import "+file.name+" : +"+st.engines+" motorisations / +"+st.faults+" fiches");
      if(res.ok){
        window.incrementPalier();
        try{localStorage.setItem("kevf_last_update",String(Date.now()));}catch(x){}
        if(window.KEVUI&&KEVUI.toast){
          KEVUI.toast(added?("Import fusionne +"+st.engines+" motorisations")
            :"Import traite - aucun doublon","ok",null,6000);
        }
      }else{
        if(window.KEVUI&&KEVUI.toast){
          KEVUI.toast("Import actif en memoire, ecriture disque impossible.","error",[
            {label:"Exporter",fn:function(){if(window.downloadBase)window.downloadBase();}},
            {label:"Compacter",fn:function(){if(window.runCompact)window.runCompact();}}
          ],0);
        }
      }
      if(window.refreshAdminUI)window.refreshAdminUI();
      if(window.renderGaps)window.renderGaps();
    }catch(err){
      if(t)t.close();
      if(window.KEVUI&&KEVUI.toast)KEVUI.toast("JSON invalide : "+err.message,"error");
    }
  };
  reader.onerror=function(){
    if(t)t.close();
    if(window.KEVUI&&KEVUI.toast)KEVUI.toast("Lecture du fichier impossible","error");
  };
  reader.readAsText(file);
};
window.exportFullBase=function(){
  if(!(window.isAdmin&&window.isAdmin())){
    if(window.requestAdminReauth){window.requestAdminReauth(function(){window.exportFullBase();});return;}
  }
  if(window.downloadBase)window.downloadBase();
};
})();
