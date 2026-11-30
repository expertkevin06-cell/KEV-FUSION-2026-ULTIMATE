function verifyFault(f, engine, year, idx) {
  var v = { verdict: "OK", scope: "?", reasons: [] };
  
  // 1. Vérification Énergétique Stricte (Le cœur du problème)
  var isEngineEV = engine.energy === "Electrique";
  var isEngineThermal = engine.energy === "Essence" || engine.energy === "Diesel" || engine.energy === "GPL";
  var isEngineHybrid = engine.energy === "Hybride" || engine.energy === "PHEV";
  
  // Si la fiche mentionne explicitement des codes thermiques mais que le moteur est EV -> REJET
  if (isEngineEV && f.engineCodes && f.engineCodes.length) {
     var thermalHit = false;
     f.engineCodes.forEach(function(code) {
       var c = nb(code);
       if (c.indexOf("hdi")!==-1 || c.indexOf("tdi")!==-1 || c.indexOf("dci")!==-1 || 
           c.indexOf("tfsi")!==-1 || c.indexOf("tsi")!==-1 || c.indexOf("puretech")!==-1 ||
           c.indexOf("tcе")!==-1 || c.indexOf("bluehdi")!==-1) {
         thermalHit = true;
       }
     });
     if (thermalHit) {
       v.verdict = "NON_CORRELE_ENERGIE";
       v.reasons.push("Code thermique détecté sur moteur Electrique");
       return v;
     }
  }

  // Si la fiche mentionne codes EV mais moteur thermique -> REJET
  if (isEngineThermal && f.engineCodes && f.engineCodes.length) {
     var evHit = false;
     f.engineCodes.forEach(function(code) {
       var c = nb(code);
       if (c.indexOf("ev")===0 || c.indexOf("kwh")!==-1 || c.indexOf("meb")!==-1 || 
           c.indexOf("sea")!==-1 || c.indexOf("amp-r")!==-1 || c.indexOf("blade")!==-1) {
         evHit = true;
       }
     });
     if (evHit) {
       v.verdict = "NON_CORRELE_ENERGIE";
       v.reasons.push("Code Electrique détecté sur moteur Thermique");
       return v;
     }
  }

  // 2. Vérification Classique (Marque/Modèle/Année) inchangée mais optimisée
  if (f.brands && f.brands.length && f.brands.indexOf(engine.brand) === -1) {
    v.verdict = "NON_CORRELE_MARQUE";
    v.reasons.push("Marque incompatible");
    return v;
  }
  
  if (f.models && f.models.length && f.models.indexOf(engine.model) === -1) {
    // Tolérance si la fiche est générique (ex: "General EV Issue")
    if (!f.isGeneric) {
      v.verdict = "SUSPECT_MODELE";
      v.reasons.push("Modèle non listé explicitement");
      // On continue car ça peut être une famille de modèles
    }
  }

  if (year < (f.yearStart || 2005) || year > (f.yearEnd || 2027)) {
    v.verdict = "OUT_OF_WINDOW";
    v.reasons.push("Année hors plage production");
    return v;
  }

  // 3. Correspondance Code Moteur Exacte
  if (f.engineCodes && f.engineCodes.length) {
    var matchFound = false;
    for (var i=0; i<f.engineCodes.length; i++) {
      if (codeMatch(f.engineCodes[i], engine)) {
        matchFound = true; break;
      }
    }
    if (!matchFound) {
      v.verdict = "NON_CORRELE_CODE";
      v.reasons.push("Aucun code moteur correspondant");
      return v;
    }
  }

  return v; // Verdict OK
}
