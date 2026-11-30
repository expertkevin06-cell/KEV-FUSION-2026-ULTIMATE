/* ═══════════════════════════════════════════════════════════════
   KEV FUSION 2026 v2.3 — GARDE DE DÉMARRAGE
   Piège à erreurs global · contrôle des modules · relance unique
   Bouton "Mise à jour manuelle" toujours observable.
   ═══════════════════════════════════════════════════════════════ */
(function(){
"use strict";
window.BOOT_GUARD=true;

/* ── 1. Surface toutes les erreurs JS et promesses rejetées ── */
let errCount=0,lastErr=0;
function targets(){
  const els=[];
  ["syncLog","storageLog"].forEach(function(id){
    const el=document.getElementById(id);if(el)els.push(el);
  });
  return els;
}
function surface(msg){
  const now=Date.now();
  if(now-lastErr<400)return;lastErr=now;
  errCount++;
  targets().forEach(function(el){
    el.textContent+="⛔ "+msg+"\n";
    el.scrollTop=el.scrollHeight;
  });
  if(errCount<=4&&window.KEVUI&&KEVUI.toast){
    KEVUI.toast("Erreur interceptée : "+msg,"error",
      [{label:"📤 Exporter",fn:function(){if(window.downloadBase)downloadBase();}}],9000);
  }
  console.error("[GUARD]",msg);
}
window.addEventListener("error",function(e){
  const f=(e.filename||"").split("/").pop();
  surface((e.message||"erreur inconnue")+"  ["+f+":"+e.lineno+"]");
});
window.addEventListener("unhandledrejection",function(e){
  const r=e.reason;
  surface("Promesse rejetée : "+((r&&(r.message||r.code))||String(r)));
});

/* ── 2. Contrôle des dépendances ── */
function deps(){
  const miss=[];
  if(typeof KEVStore==="undefined")miss.push("storage.js");
  if(!window.KEV_FUSION_DATA)miss.push("data.js");
  if(typeof window.getAppData!=="function")miss.push("app.js");
  if(typeof window.runManualProjectSync!=="function")miss.push("updater.js");
  return miss;
}
function logLine(msg,warn){
  const el=document.getElementById("syncLog");
  if(el){el.textContent+=(warn?"⚠ ":"✓ ")+msg+"\n";el.scrollTop=el.scrollHeight;}
}

/* ── 3. Rechargement anti-cache unique (sort du cache SW périmé) ── */
function bustOnce(){
  try{
    if(sessionStorage.getItem("kevf_bust")==="1")return false;
    sessionStorage.setItem("kevf_bust","1");
    const u=new URL(location.href);
    u.searchParams.set("fresh",Date.now());
    location.replace(u.href);
    return true;
  }catch(e){return false;}
}

/* ── 4. Le bouton : observable à chaque étape ── */
window.safeRunSync=async function(){
  logLine("⏳ Clic reçu — vérification des modules…");
  const miss=deps();
  if(miss.length){
    logLine("Modules indisponibles : "+miss.join(" · ")+
      " — rechargement forcé unique pour sortir du cache obsolète…",true);
    if(bustOnce())return;
    surface("Modules manquants après rechargement : "+miss.join(", ")+
      ". Vérifiez que les 5 fichiers sont bien poussés sur GitHub (storage.js, data.js, updater.js, app.js, boot-guard.js).");
    return;
  }
  logLine("Modules OK : storage · data · updater · app ✔");
  if(!(window.isAdmin&&isAdmin())){
    logLine("Session admin à confirmer…",true);
    if(window.requestAdminReauth){requestAdminReauth(function(){window.safeRunSync();});return;}
    surface("Session admin introuvable — reconnectez-vous.");return;
  }
  logLine("Session admin ✔ — attente de la base…");
  try{
    if(window.KEV_READY)await Promise.race([
      KEV_READY,
      new Promise(function(_,rej){setTimeout(function(){rej(new Error("Base non initialisée (8 s)"));},8000);})
    ]);
  }catch(e){surface(e.message);return;}
  logLine("Base prête — lancement de l'intégration des 3 projets…");
  try{
    await window.runManualProjectSync();
    logLine("Mise à jour terminée ✔");
  }catch(e){
    surface("runManualProjectSync : "+(e.message||e));
    logLine("⛔ Échec interne : "+(e.message||e),true);
  }
};

/* ── 5. Import JSON sécurisé ── */
window.safeImportFile=function(file,input){
  if(!file)return;
  logLine("⏳ Import "+file.name+" ("+(file.size/1048576).toFixed(2)+" Mo)…");
  const miss=deps().filter(function(m){return m!=="updater.js"||typeof importJSONFile==="function";});
  if(typeof window.importJSONFile!=="function"){surface("updater.js non chargé — import impossible.");return;}
  try{importJSONFile(file);}catch(e){surface("Import : "+(e.message||e));}
  if(input)input.value="";
};

/* ── 6. Diagnostic au démarrage ── */
window.addEventListener("DOMContentLoaded",function(){
  const el=document.getElementById("syncLog");
  if(!el)return;
  const st=typeof KEVStore!=="undefined";
  el.textContent="Modules : boot-guard ✔ · storage "+(st?"✔":"✘")+
    " · data "+(window.KEV_FUSION_DATA?"✔":"✘")+
    " · updater "+(typeof window.runManualProjectSync==="function"?"✔":"✘")+
    " · app "+(typeof window.getAppData==="function"?"✔":"✘")+"\n"+el.textContent;
});
})();
