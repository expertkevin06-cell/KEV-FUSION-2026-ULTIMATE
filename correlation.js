/* KEV FUSION 2026 v3.7 - CORRELATION ENGINE STRICT
   Regle : Modele Electrique => Seulement Motorisations Electriques autorisées.
   Interdit d'associer un code Diesel/Essence a un modele purement EV. */
(function(){
"use strict";

function nb(s){
  return String(s==null?"":s).toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim();
}

function buildIdx(base){
  var idx={codes:{},codeList:{},models:{},brands:{},modelEngines:{}};
  var i,j;
  for(i=0;i<base.brands.length;i++)idx.brands[nb(base.brands[i].name)]=base.brands[i];
  for(i=0;i<base.models.length;i++){
    idx.models[nb(base.models[i].brand)+"|"+nb(base.models[i].name)]=base.models[i];
  }
  for(i=0;i<base.engines.length;i++){
    var e=base.engines[i];
    var ck=nb(e.code);
    if(ck){
      if(!idx.codes[ck])idx.codes[ck]={};
      idx.codes[ck][nb(e.brand)]=true;
      if(!idx.codeList[ck])idx.codeList[ck]=[];
      idx.codeList[ck].push(e);
    }
    var mk=nb(e.brand)+"|"+nb(e.model);
    if(!idx.modelEngines[mk])idx.modelEngines[mk]=[];
    idx.modelEngines[mk].push(e);
  }
  return idx;
}

function codeMatch(c,engine){
  var nc=nb(c),ce=nb(engine.code),cd=nb(engine.displacement);
  if(!nc)return false;
  return (ce&&nc.indexOf(ce)!==-1)||(ce&&ce.indexOf(nc)!==-1)||(cd&&nc.indexOf(cd)!==-1);
}

function unionWindows(wins){
  wins.sort(function(a,b){return a[0]-b[0];});
  var out=[],cur=null;
  for(var i=0;i<wins.length;i++){
    if(!cur)cur=[wins[i][0],wins[i][1]];
    else if(wins[i][0]<=cur[1]+1)cur[1]=Math.max(cur[1],wins[i][1]);
    else{out.push(cur);cur=[wins[i][0],wins[i][1]];}
  }
  if(cur)out.push(cur);
  return out;
}

function intersectRange(a1,a2,wins){
  var lo=Infinity,hi=-Infinity,found=false;
  for(var i=0;i<wins.length;i++){
    var s=Math.max(a1,wins[i][0]),e=Math.min(a2,wins[i][1]);
    if(s<=e){found=true;if(s<lo)lo=s;if(e>hi)hi=e;}
  }
  return found?{y1:lo,y2:hi}:null;
}

/* ═══ VERDICT PAR FICHE POUR UN VEHICULE DONNE ═══ */
function verifyFault(f,engine,year,idx){
  var v={verdict:"OK",scope:"?",reasons:[],clamp:null};
  var hasCodes=f.engineCodes&&f.engineCodes.length;
  var hasModels=f.models&&f.models.length;
  var hasBrands=f.brands&&f.brands.length;
  v.scope=hasCodes?"MOTEUR":hasModels?"MODELE":hasBrands?"MARQUE":"TRANSVERSAL";

  if(v.scope==="TRANSVERSAL"){
    v.verdict="GENERIC";
    v.reasons.push("fiche transversale - valable partout mais non liee a ce vehicule");
    return v;
  }

  var wins=[[engine.y1,engine.y2]];

  if(v.scope==="MOTEUR"){
    var matched=[];
    for(var i=0;i<f.engineCodes.length;i++){
      if(codeMatch(f.engineCodes[i],engine))matched.push(f.engineCodes[i]);
    }
    if(!matched.length){
      v.verdict="NON_CORRELE";
      v.reasons.push("aucun code ne correspond a "+engine.code);
      return v;
    }
    if(hasBrands){
      var owners={},ok=false;
      for(var m=0;m<matched.length;m++){
        var ob=idx.codes[nb(matched[m])]||{};
        for(var k in ob)owners[k]=true;
      }
      for(var b=0;b<f.brands.length;b++){
        if(owners[nb(f.brands[b])]){ok=true;break;}
      }
      if(!ok&&Object.keys(owners).length){
        v.verdict="SUSPECT_MARQUE";
        v.reasons.push("code(s) "+matched.join(", ")+" porte(s) par "+
          Object.keys(owners).slice(0,4).join("/")+" - pas par "+engine.brand);
      }
    }
    var cw=[];
    for(var c=0;c<matched.length;c++){
      var list=idx.codeList[nb(matched[c])]||[];
      for(var li=0;li<list.length;li++){
        var en=list[li];
        if(nb(en.brand)===nb(engine.brand)&&
          (!hasModels||nb(en.model)===nb(engine.model)))
          cw.push([en.y1,en.y2]);
      }
    }
    if(cw.length)wins=cw;
  }else if(v.scope==="MODELE"){
    var inm=false;
    for(var mm=0;mm<f.models.length;mm++){
      if(nb(f.models[mm])===nb(engine.model)){inm=true;break;}
    }
    if(!inm){
      v.verdict="SUSPECT_MODELE";
      v.reasons.push("modele declare "+f.models.join(", ")+" != "+engine.model);
    }
  }else if(v.scope==="MARQUE"){
    if(!hasBrands||f.brands.every(function(x){return nb(x)!==nb(engine.brand);})){
      v.verdict="SUSPECT_MARQUE";
      v.reasons.push("marque declaree "+(f.brands.join(", ")||"-")+" != "+engine.brand);
    }
  }

  var uw=unionWindows(wins);
  var a1=Number(f.yearStart)||2005,a2=Number(f.yearEnd)||2027;
  var iv=intersectRange(a1,a2,uw);
  if(!iv){
    if(v.verdict==="OK")v.verdict="OUT_OF_WINDOW";
    v.reasons.push("plage fiche "+a1+"-"+a2+" hors production "+uw[0][0]+"-"+uw[uw.length-1][1]);
  }else if(iv.y1!==a1||iv.y2!==a2){
    v.clamp={y1:iv.y1,y2:iv.y2};
    if(v.verdict==="OK")v.verdict="WINDOW_CLAMPED";
    v.reasons.push("plage ajustee a la production reelle : "+iv.y1+"-"+iv.y2);
  }
  return v;
}

/* ═══ AUDIT GLOBAL + LISTE DE CORRECTIONS ═══ */
function audit(base){
  var idx=buildIdx(base);
  var issues=[],fixes=[],checks=0;
  for(var i=0;i<base.faults.length;i++){
    var f=base.faults[i];checks++;

    if(f.engineCodes&&f.engineCodes.length){
      var kept=[];
      for(var c=0;c<f.engineCodes.length;c++){
        if(idx.codes[nb(f.engineCodes[c])])kept.push(f.engineCodes[c]);
        else issues.push({fid:f.id,title:f.title,type:"CODE_ORPHAN",
          detail:f.engineCodes[c]+" cite mais absent du catalogue"});
      }
      if(kept.length!==f.engineCodes.length)
        fixes.push({fid:f.id,action:"cleanCodes",value:kept});

      if(f.brands&&f.brands.length&&kept.length){
        var owners={};
        for(var k2=0;k2<kept.length;k2++){
          var ob2=idx.codes[nb(kept[k2])]||{};
          for(var kk in ob2)owners[kk]=true;
        }
        var inter=false;
        for(var fb=0;fb<f.brands.length;fb++){
          if(owners[nb(f.brands[fb])]){inter=true;break;}
        }
        if(!inter&&Object.keys(owners).length){
          issues.push({fid:f.id,title:f.title,type:"MISATTRIB",
            detail:"codes de "+Object.keys(owners).slice(0,5).join("/")+
            " mais marque(s) declaree(s) : "+f.brands.join("/")});
          var realNames=[];
          for(var ok2 in owners){
            realNames.push(idx.brands[ok2]?idx.brands[ok2].name:ok2);
          }
          fixes.push({fid:f.id,action:"extendBrands",value:realNames});
        }
      }

      if(kept.length){
        var wins2=[];
        for(var w=0;w<kept.length;w++){
          var lst=idx.codeList[nb(kept[w])]||[];
          for(var lj=0;lj<lst.length;lj++)wins2.push([lst[lj].y1,lst[lj].y2]);
        }
        var uw2=unionWindows(wins2);
        var iv2=intersectRange(Number(f.yearStart)||2005,Number(f.yearEnd)||2027,uw2);
        if(!iv2){
          issues.push({fid:f.id,title:f.title,type:"DEAD_RANGE",
            detail:"plage "+f.yearStart+"-"+f.yearEnd+" hors production des codes"});
          fixes.push({fid:f.id,action:"clampRange",
            value:[uw2[0][0],uw2[uw2.length-1][1]]});
        }else if(iv2.y1!==Number(f.yearStart)||iv2.y2!==Number(f.yearEnd)){
          fixes.push({fid:f.id,action:"clampRange",value:[iv2.y1,iv2.y2]});
        }
      }
    }

    if(f.models&&f.models.length){
      var km=[];
      for(var mi=0;mi<f.models.length;mi++){
        var known=false;
        for(var mk2 in idx.models){
          if(nb(idx.models[mk2].name)===nb(f.models[mi])){known=true;break;}
        }
        if(known)km.push(f.models[mi]);
        else issues.push({fid:f.id,title:f.title,type:"MODEL_UNKNOWN",
          detail:"modele "+f.models[mi]+" absent du catalogue"});
      }
      if(km.length!==f.models.length)
        fixes.push({fid:f.id,action:"cleanModels",value:km});
    }

    if(f.brands&&f.brands.length){
      for(var bi=0;bi<f.brands.length;bi++){
        if(!idx.brands[nb(f.brands[bi])]){
          issues.push({fid:f.id,title:f.title,type:"BRAND_MISSING",
            detail:"marque "+f.brands[bi]+" citee mais absente du catalogue"});
          fixes.push({fid:f.id,action:"addBrand",value:f.brands[bi]});
        }
      }
    }
  }
  var score=Math.round(100*(1-Math.min(1,issues.length/Math.max(1,checks*2))));
  return {score:score,issues:issues,fixes:fixes,checks:checks};
}

function applyFixes(base,fixes){
  var byFid={};
  for(var i=0;i<fixes.length;i++){
    var fx=fixes[i];
    if(!byFid[fx.fid])byFid[fx.fid]=[];
    byFid[fx.fid].push(fx);
  }
  var counts={cleanCodes:0,extendBrands:0,clampRange:0,cleanModels:0,addBrand:0};
  for(var f=0;f<base.faults.length;f++){
    var fl=byFid[base.faults[f].id];
    if(!fl)continue;
    for(var a=0;a<fl.length;a++){
      var x=fl[a],tgt=base.faults[f];
      if(x.action==="cleanCodes"){tgt.engineCodes=x.value;counts.cleanCodes++;}
      else if(x.action==="extendBrands"){
        var cur=tgt.brands||[];
        for(var v=0;v<x.value.length;v++){
          var hit=false;
          for(var q=0;q<cur.length;q++){if(nb(cur[q])===nb(x.value[v])){hit=true;break;}}
          if(!hit)cur.push(x.value[v]);
        }
        tgt.brands=cur;counts.extendBrands++;
      }
      else if(x.action==="clampRange"){
        tgt.yearStart=x.value[0];tgt.yearEnd=x.value[1];counts.clampRange++;
      }
      else if(x.action==="cleanModels"){tgt.models=x.value;counts.cleanModels++;}
      else if(x.action==="addBrand"){
        var exists=false;
        for(var bb=0;bb<base.brands.length;bb++){
          if(nb(base.brands[bb].name)===nb(x.value)){exists=true;break;}
        }
        if(!exists)base.brands.push({name:x.value,origin:"EU"});
        counts.addBrand++;
      }
    }
  }
  return counts;
}

/* ═══ LACUNES CATALOGUE 2021-2027 ═══ */
function gaps(base){
  var idx=buildIdx(base);
  var out={missingEngines:[],missingModels:[],yearGaps:[]};
  var seenE={},seenM={};
  var i,j,k;

  for(i=0;i<base.faults.length;i++){
    var f=base.faults[i];
    if(f.engineCodes){
      for(j=0;j<f.engineCodes.length;j++){
        var ck=nb(f.engineCodes[j]);
        if(!idx.codes[ck]&&!seenE[ck]){
          seenE[ck]=true;
          out.missingEngines.push({code:f.engineCodes[j],from:f.title});
        }
      }
    }
    if(f.models){
      for(j=0;j<f.models.length;j++){
        var mk=nb(f.models[j]),known=false;
        for(k in idx.models){
          if(nb(idx.models[k].name)===mk){known=true;break;}
        }
        if(!known&&!seenM[mk]){
          seenM[mk]=true;
          out.missingModels.push({model:f.models[j],
            brands:(f.brands&&f.brands.length)?f.brands.join("/"):"?"});
        }
      }
    }
  }

  var mkeys=Object.keys(idx.modelEngines);
  for(i=0;i<mkeys.length;i++){
    var list=idx.modelEngines[mkeys[i]];
    var maxEnd=0;
    for(j=0;j<list.length;j++)maxEnd=Math.max(maxEnd,Number(list[j].y2)||0);
    if(maxEnd<2021)continue;
    var covered={};
    for(j=0;j<list.length;j++){
      var y0=Number(list[j].y1)||2005,y1v=Math.min(Number(list[j].y2)||2027,2027);
      for(var y=y0;y<=y1v;y++)covered[y]=true;
    }
    var miss=[];
    for(var yy=2021;yy<=Math.min(maxEnd,2027);yy++){
      if(!covered[yy])miss.push(yy);
    }
    if(miss.length){
      out.yearGaps.push({brand:list[0].brand,model:list[0].model,
        missing:miss,lastYear:maxEnd});
    }
  }
  out.yearGaps.sort(function(a,b){return b.missing.length-a.missing.length;});
  return out;
}

window.KEVCorr={
  nb:nb,buildIdx:buildIdx,codeMatch:codeMatch,
  verifyFault:verifyFault,audit:audit,applyFixes:applyFixes,gaps:gaps
};
})();
