/* KEV FUSION 2026 v3.2 - APP COMPLET & STABLE
   Correction: SyntaxError Unexpected end of input + Cascade Filtres */
"use strict";

/* ═══════════════════════════════════════════════════════════════
   CONFIGURATION GLOBALE
   ═══════════════════════════════════════════════════════════════ */
var ADMIN_PWD = "Kevin83600";
var TIER_PWD = "Expert83";
var K = {
  session: "kevf_session",
  tiers: "kevf_tiers",
  palier: "kevf_palier",
  lastUpdate: "kevf_last_update",
  wp: "kevf_wallpaper",
  ecg: "kevf_ecg_color",
  history: "kevf_history",
  bcastPalier: "kevf_bcast_palier"
};

var appData = null;
var sel = { brand: null, model: null, year: null, engineId: null }; // Diagnostic direct
var fState = { brand: "", year: "", model: "", engineId: null };    // Recherche massive
var isUserAdmin = false;

/* ═══════════════════════════════════════════════════════════════
   UTILITAIRES
   ═══════════════════════════════════════════════════════════════ */
function nb(s) {
  return String(s == null ? "" : s)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

function clone(o) {
  return JSON.parse(JSON.stringify(o));
}

function esc(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function fmtDate(v) {
  return v ? new Date(+v || v).toLocaleString("fr-FR") : "";
}

/* ═══════════════════════════════════════════════════════════════
   SESSION & BOOTSTRAP
   ═══════════════════════════════════════════════════════════════ */
function getSession() {
  try { return JSON.parse(localStorage.getItem(K.session)); } catch (e) { return null; }
}

function setSession(s) {
  try { localStorage.setItem(K.session, JSON.stringify(s)); } catch (e) {}
}

window.isAdmin = function () { return isUserAdmin; };

window.openAdminSession = function () {
  isUserAdmin = true;
  setSession({ type: "admin", ts: Date.now() });
};

(function initBoot() {
  var fresh = true;
  try {
    fresh = sessionStorage.getItem("kevf_boot") !== "1";
    sessionStorage.setItem("kevf_boot", "1");
  } catch (e) {}
  
  if (fresh) {
    var s = getSession();
    if (s && s.type === "admin") {
      localStorage.removeItem(K.session);
      isUserAdmin = false;
    }
  } else {
    // Si pas fresh (navigation interne), on garde l'état actuel
    var s = getSession();
    if (s && s.type === "admin") isUserAdmin = true;
  }
})();

/* ═══════════════════════════════════════════════════════════════
   DONNEES & STOCKAGE
   ═══════════════════════════════════════════════════════════════ */
appData = clone(window.KEV_FUSION_DATA);

window.KEV_READY = (async function () {
  try {
    await KEVStore.init();
    var stored = await KEVStore.load();
    
    if (stored && stored.brands && stored.engines) {
      appData = stored;
      // Merge avec la base embarquée si version différente
      var fresh = window.KEV_FUSION_DATA;
      if (fresh && fresh.version !== stored.version) {
        mergeFresh(fresh, appData);
        await KEVStore.save(appData, {});
      }
    } else {
      await KEVStore.save(appData, {});
    }
    KEVStore.memory = appData;
  } catch (e) {
    console.warn("[BOOT] Stockage indisponible:", e);
    if (window.KEVUI) KEVUI.toast("Mode dégradé : base embarquée active.", "warn", null, 4000);
  }
  return true;
})();

function mergeFresh(fresh, d) {
  var sb = {}, sm = {}, se = {}, sf = {};
  function mark(o, k) { if (o[k]) return false; o[k] = true; return true; }
  var i;
  
  for (i = 0; i < d.brands.length; i++) sb[nb(d.brands[i].name)] = true;
  for (i = 0; i < fresh.brands.length; i++) 
    if (!sb[nb(fresh.brands[i].name)]) { sb[nb(fresh.brands[i].name)] = true; d.brands.push(fresh.brands[i]); }
  
  for (i = 0; i < d.models.length; i++) sm[nb(d.models[i].brand) + "|" + nb(d.models[i].name)] = true;
  for (i = 0; i < fresh.models.length; i++) {
    var k = nb(fresh.models[i].brand) + "|" + nb(fresh.models[i].name);
    if (!sm[k]) { sm[k] = true; d.models.push(fresh.models[i]); }
  }
  
  for (i = 0; i < d.engines.length; i++) {
    var e = d.engines[i];
    se[nb(e.brand) + "|" + nb(e.model) + "|" + nb(e.code) + "|" + e.power + "|" + e.y1] = true;
  }
  for (i = 0; i < fresh.engines.length; i++) {
    var fe = fresh.engines[i];
    var fk = nb(fe.brand) + "|" + nb(fe.model) + "|" + nb(fe.code) + "|" + fe.power + "|" + fe.y1;
    if (!se[fk]) { se[fk] = true; fe.id = d.engines.length; d.engines.push(fe); }
  }
  
  for (i = 0; i < d.faults.length; i++) sf[nb(d.faults[i].title) + "|" + d.faults[i].type] = true;
  for (i = 0; i < fresh.faults.length; i++) {
    var ff = fresh.faults[i];
    var fk2 = nb(ff.title) + "|" + ff.type;
    if (!sf[fk2]) { sf[fk2] = true; d.faults.push(ff); }
  }
  d.version = fresh.version;
}

window.getAppData = function () { return appData; };

window.saveAppData = function (d, opts) {
  appData = d;
  KEVStore.memory = d;
  return KEVStore.save(d, opts || {}).then(function () {
    refreshStats();
  });
};

window.incrementPalier = function () {
  var p = (+localStorage.getItem(K.palier) || 0) + 1;
  try { localStorage.setItem(K.palier, String(p)); } catch (e) {}
  return p;
};

function getTiers() {
  try { return JSON.parse(localStorage.getItem(K.tiers) || "[]"); } catch (e) { return []; }
}

function saveTiers(t) {
  try { localStorage.setItem(K.tiers, JSON.stringify(t)); } catch (e) {}
}

window.getTiers = getTiers;
window.saveTiers = saveTiers;

/* ═══════════════════════════════════════════════════════════════
   INIT UI & DOM CONTENT LOADED
   ═══════════════════════════════════════════════════════════════ */
document.addEventListener("DOMContentLoaded", async function () {
  purgeOnLaunch();
  initECG();
  loadWallpaper();
  bindStorage();
  
  await window.KEV_READY;
  
  var s = getSession();
  if (s && s.type === "tier") {
    var t = getTiers().find(function (x) { return x.name === s.name && x.status === "approved"; });
    if (t && document.getElementById("selectBrand")) {
      showMainApp(false);
    } else {
      localStorage.removeItem(K.session);
    }
  } else if (s && s.type === "admin" && document.getElementById("selectBrand")) {
    showMainApp(true);
  }
  
  updateNetBadge();
  window.addEventListener("online", updateNetBadge);
  window.addEventListener("offline", updateNetBadge);
  
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js").catch(function () {});
  }
  
  refreshStats();
  if (window.refreshStoragePanel) window.refreshStoragePanel();
  
  // Initialiser les filtres massifs après chargement des données
  initMassiveFilters();
});

function purgeOnLaunch() {
  ["adminPassword", "tierPassword", "tierName"].forEach(function (id) {
    var el = document.getElementById(id);
    if (el) { el.value = ""; el.placeholder = ""; }
  });
}

function bindStorage() {
  KEVStore.on("saved", function () { refreshStats(); });
  KEVStore.on("error", function (err) {
    if (window.KEVUI) KEVUI.toast("Erreur stockage : " + err.message, "error");
  });
}

window.downloadBase = function () {
  if (!isUserAdmin) { KEVUI.toast("Reserve a l'administrateur", "warn"); return; }
  var blob = KEVStore.exportBlob(false);
  var a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "kev-fusion-base-" + new Date().toISOString().slice(0, 10) + ".json";
  a.click();
  setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  if (window.KEVUI) KEVUI.toast("Export telecharge", "ok");
};

window.runCompact = async function () {
  if (!isUserAdmin) return;
  var r = await KEVStore.compact();
  if (r.ok) { appData = KEVStore.memory; refreshStats(); populateBrands(); }
  return r;
};

/* ═══════════════════════════════════════════════════════════════
   AUTHENTIFICATION
   ═══════════════════════════════════════════════════════════════ */
function showAdminLogin() {
  document.getElementById("adminLoginModal").classList.remove("hidden");
  document.getElementById("adminPassword").focus();
}

function hideAdminLogin() {
  document.getElementById("adminLoginModal").classList.add("hidden");
  document.getElementById("adminPassword").value = "";
}

function loginAdmin() {
  var f = document.getElementById("adminPassword"), pwd = f.value;
  f.value = "";
  if (pwd === ADMIN_PWD) {
    window.openAdminSession();
    hideAdminLogin();
    showMainApp(true);
    if (window.KEVUI) KEVUI.toast("Session administrateur ouverte", "ok");
  } else {
    f.classList.add("shake");
    setTimeout(function () { f.classList.remove("shake"); }, 400);
    f.focus();
  }
}

function loginTier() {
  var nf = document.getElementById("tierName"), pf = document.getElementById("tierPassword");
  var name = nf.value.trim(), pwd = pf.value;
  pf.value = "";
  var st = document.getElementById("tierStatus");
  
  if (name.length < 2) { st.className = "status error"; st.textContent = "Nom invalide"; return; }
  if (pwd !== TIER_PWD) { st.className = "status error"; st.textContent = "Code incorrect"; return; }
  
  var tiers = getTiers(), ex = tiers.find(function (x) { return x.name.toLowerCase() === name.toLowerCase(); });
  if (!ex) {
    tiers.push({ name: name, date: new Date().toISOString(), status: "approved" });
    saveTiers(tiers);
  }
  
  setSession({ type: "tier", name: name, ts: Date.now() });
  showMainApp(false);
}

function logout() {
  localStorage.removeItem(K.session);
  isUserAdmin = false;
  location.href = "index.html";
}
window.logout = logout;

function showMainApp(admin) {
  isUserAdmin = admin;
  document.getElementById("loginScreen").classList.add("hidden");
  document.getElementById("mainApp").classList.remove("hidden");
  
  var badge = document.getElementById("userBadge"), btn = document.getElementById("adminBtn");
  if (admin) {
    badge.textContent = "ADMIN";
    badge.classList.add("badge-admin");
    btn.classList.remove("hidden");
  } else {
    badge.textContent = getSession().name;
    badge.classList.remove("badge-admin");
    btn.classList.add("hidden");
  }
  
  populateBrands();
  populateFilters(); // Ancien filtre domaine (si existant)
  refreshStats();
  renderHistory();
  
  document.getElementById("lastSync").textContent = fmtDate(localStorage.getItem(K.lastUpdate)) || "Embarquee";
  document.getElementById("palierBadge").textContent = localStorage.getItem(K.palier) || "0";
}

/* ═══════════════════════════════════════════════════════════════
   STATS & NET BADGE
   ═══════════════════════════════════════════════════════════════ */
window.refreshStats = function () {
  if (!appData) return;
  var set = function (id, v) { var el = document.getElementById(id); if (el) el.textContent = (+v).toLocaleString("fr-FR"); };
  set("statBrands", appData.brands.length);
  set("statModels", appData.models.length);
  set("statEngines", appData.engines.length);
  set("statFaults", appData.faults.length);
  
  var line = document.getElementById("storageLine");
  if (line && window.KEVStore) {
    var s = KEVStore.stats();
    line.innerHTML = "💾 " + (s.mode === "idb" ? "IndexedDB" : "LocalStorage") + " - " + KEVStore.fmtBytes(s.bytesStored);
  }
};

function updateNetBadge() {
  var b = document.getElementById("netBadge");
  if (!b) return;
  var on = navigator.onLine;
  b.textContent = on ? "📶 En ligne" : "✈ Hors ligne";
  b.classList.toggle("offline", !on);
}

/* ═══════════════════════════════════════════════════════════════
   POPULATE SELECTS (DIAGNOSTIC DIRECT)
   ═══════════════════════════════════════════════════════════════ */
function populateBrands() {
  var s = document.getElementById("selectBrand");
  if (!s) return;
  s.innerHTML = '<option value="">Choisir... (' + appData.brands.length + ')</option>';
  appData.brands.map(function (b) { return b.name; }).sort().forEach(function (n) {
    var o = document.createElement("option");
    o.value = n;
    o.textContent = n;
    s.appendChild(o);
  });
}

function populateFilters() {
  var fd = document.getElementById("filterDomain");
  if (fd && fd.options.length <= 1) {
    (appData.domains || []).forEach(function (d) {
      var o = document.createElement("option");
      o.value = d;
      o.textContent = d;
      fd.appendChild(o);
    });
  }
}

function enginesOf(b, m) {
  return appData.engines.filter(function (e) { return e.brand === b && (!m || e.model === m); });
}

/* ═══════════════════════════════════════════════════════════════
   CASCADE DIAGNOSTIC DIRECT
   ═══════════════════════════════════════════════════════════════ */
function onBrandChange() {
  sel = { brand: document.getElementById("selectBrand").value, model: null, year: null, engineId: null };
  var sm = document.getElementById("selectModel"), sy = document.getElementById("selectYear"), se = document.getElementById("selectEngine");
  
  sm.innerHTML = '<option value="">—</option>';
  sy.innerHTML = '<option value="">—</option>';
  se.innerHTML = '<option value="">—</option>';
  sm.disabled = !sel.brand;
  sy.disabled = true;
  se.disabled = true;
  document.getElementById("btnDiag").disabled = true;
  hideVehicleInfo();
  
  if (!sel.brand) return;
  
  var models = [], seen = {};
  enginesOf(sel.brand).forEach(function (e) {
    if (e.model && !seen[nb(e.model)]) { seen[nb(e.model)] = true; models.push(e.model); }
  });
  models.sort().forEach(function (m) {
    var o = document.createElement("option");
    o.value = m;
    o.textContent = m;
    sm.appendChild(o);
  });
}

function onModelChange() {
  sel.model = document.getElementById("selectModel").value;
  sel.year = null;
  sel.engineId = null;
  var sy = document.getElementById("selectYear"), se = document.getElementById("selectEngine");
  
  se.innerHTML = '<option value="">—</option>';
  se.disabled = true;
  document.getElementById("btnDiag").disabled = true;
  hideVehicleInfo();
  
  if (!sel.model) { sy.disabled = true; return; }
  
  var es = enginesOf(sel.brand, sel.model), years = {}, sorted = [];
  es.forEach(function (e) { for (var y = e.y1; y <= e.y2; y++) years[y] = true; });
  sorted = Object.keys(years).map(Number).sort(function (a, b) { return b - a; });
  
  sy.innerHTML = '<option value="">—</option>';
  sorted.forEach(function (y) {
    var n = es.filter(function (e) { return y >= e.y1 && y <= e.y2; }).length;
    var o = document.createElement("option");
    o.value = y;
    o.textContent = y + " (" + n + ")";
    sy.appendChild(o);
  });
  sy.disabled = false;
}

function onYearChange() {
  var yv = document.getElementById("selectYear").value;
  sel.year = yv ? +yv : null;
  sel.engineId = null;
  var se = document.getElementById("selectEngine");
  
  se.innerHTML = '<option value="">—</option>';
  document.getElementById("btnDiag").disabled = true;
  hideVehicleInfo();
  
  if (!sel.year) { se.disabled = true; return; }
  
  var es = enginesOf(sel.brand, sel.model).filter(function (e) { return sel.year >= e.y1 && sel.year <= e.y2; })
    .sort(function (a, b) { return a.power - b.power; });
  
  es.forEach(function (e) {
    var o = document.createElement("option");
    o.value = e.id;
    o.textContent = e.displacement + " " + e.power + "ch " + e.code;
    se.appendChild(o);
  });
  se.disabled = false;
}

function onEngineChange() {
  var v = document.getElementById("selectEngine").value;
  sel.engineId = v !== "" ? +v : null;
  document.getElementById("btnDiag").disabled = sel.engineId === null;
  
  if (sel.engineId === null) { hideVehicleInfo(); return; }
  
  var e = appData.engines.find(function (x) { return x.id === sel.engineId; });
  var vi = document.getElementById("vehicleInfo");
  vi.classList.remove("hidden");
  vi.innerHTML = "<strong>" + esc(e.brand + " " + e.model) + "</strong> " + sel.year + "<br>" + esc(e.code) + " " + e.energy;
}

function hideVehicleInfo() {
  var v = document.getElementById("vehicleInfo");
  if (v) v.classList.add("hidden");
}

/* ═══════════════════════════════════════════════════════════════
   DIAGNOSTIC LOGIC
   ═══════════════════════════════════════════════════════════════ */
function matchFault(f, e, y) {
  if (f.yearStart && y < f.yearStart) return false;
  if (f.yearEnd && y > f.yearEnd) return false;
  if (f.brands && f.brands.length && f.brands.indexOf(e.brand) === -1) return false;
  if (f.models && f.models.length && f.models.indexOf(e.model) === -1) return false;
  if (f.engineCodes && f.engineCodes.length) {
    var hit = false;
    for (var i = 0; i < f.engineCodes.length; i++) {
      if (window.KEVCorr && KEVCorr.codeMatch(f.engineCodes[i], e)) { hit = true; break; }
    }
    if (!hit) return false;
  }
  return true;
}

function scoreF(f) {
  var s = { critical: 40, high: 30, medium: 20, info: 10 }[f.severity] || 10;
  if (f.engineCodes && f.engineCodes.length) s += 30;
  else if (f.models && f.models.length) s += 20;
  return s;
}

var TYPE_LABEL = { known: "Panne", recall: "Rappel", campaign: "Campagne", tsb: "TSB" };
var SEV_LABEL = { critical: "CRITIQUE", high: "ÉLEVÉ", medium: "MOYEN", info: "INFO" };

function launchDiagnosis() {
  var e = appData.engines.find(function (x) { return x.id === sel.engineId; });
  if (!e) return;
  
  var hits = [];
  for (var i = 0; i < appData.faults.length; i++) {
    if (matchFault(appData.faults[i], e, sel.year)) hits.push(appData.faults[i]);
  }
  hits.sort(function (a, b) { return scoreF(b) - scoreF(a); });
  
  renderResults(e, hits);
  pushHistory(e, hits.length);
  if (window.KEVUI) KEVUI.toast(hits.length + " fiche(s)", "ok", null, 2000);
}

function faultHTML(f) {
  var steps = Array.isArray(f.steps) ? f.steps : (f.steps ? String(f.steps).split("\n") : []);
  return '<div class="fault-card ' + f.severity + '"><h4>' + esc(f.title) + '</h4>' +
    '<div class="badges"><span class="tag tag-' + f.severity + '">' + (SEV_LABEL[f.severity] || "") + '</span><span class="tag tag-' + f.type + '">' + (TYPE_LABEL[f.type] || "") + '</span></div>' +
    (f.symptoms ? '<div class="meta">' + esc(f.symptoms) + '</div>' : '') +
    (steps.length ? '<div class="meta"><ol>' + steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol></div>' : '') +
    '</div>';
}

function renderResults(e, hits) {
  var sec = document.getElementById("resultsSection");
  sec.classList.remove("hidden");
  document.getElementById("resultsContent").innerHTML = '<p class="meta">' + hits.length + ' pour ' + esc(e.brand + " " + e.model) + '</p>' + hits.map(faultHTML).join("");
  sec.scrollIntoView({ behavior: "smooth" });
}

function pushHistory(e, n) {
  var h = [];
  try { h = JSON.parse(localStorage.getItem(K.history) || "[]"); } catch (x) {}
  h.unshift({ label: e.brand + " " + e.model + " " + sel.year, n: n, date: new Date().toISOString() });
  try { localStorage.setItem(K.history, JSON.stringify(h.slice(0, 20))); } catch (x) {}
  renderHistory();
}

function renderHistory() {
  var el = document.getElementById("historyList");
  if (!el) return;
  var h = [];
  try { h = JSON.parse(localStorage.getItem(K.history) || "[]"); } catch (x) {}
  el.innerHTML = h.length ? h.map(function (x) { return '<div class="history-item">' + esc(x.label) + ' (' + x.n + ')</div>'; }).join("") : '<p class="hint">Vide</p>';
}

window.copyResults = function () {
  navigator.clipboard.writeText(document.getElementById("resultsContent").innerText).then(function () { KEVUI.toast("Copié", "ok"); });
};
window.printReport = function () { window.print(); };

/* ═══════════════════════════════════════════════════════════════
   RECHERCHE MASSIVE PAR FILTRE CASCADE (NOUVEAU)
   ═══════════════════════════════════════════════════════════════ */

// 1. Initialisation des listes déroulantes du filtre
function initMassiveFilters() {
  var fb = document.getElementById("fBrand");
  if (fb) {
    fb.innerHTML = '<option value="">Toutes marques</option>';
    appData.brands.map(function (b) { return b.name; }).sort().forEach(function (n) {
      var o = document.createElement("option");
      o.value = n;
      o.textContent = n;
      fb.appendChild(o);
    });
  }
  resetFilterSearch(); // Désactive les suivants
}

// 2. Changement Marque -> Mettre à jour Années disponibles
window.onFilterBrandChange = function () {
  fState.brand = document.getElementById("fBrand").value;
  var fy = document.getElementById("fYear");
  fy.innerHTML = '<option value="">Toutes années</option>';
  fy.disabled = false;
  
  if (!fState.brand) {
    // Toutes les années possibles globalement
    var allYears = new Set();
    appData.engines.forEach(function (e) { allYears.add(e.y1); allYears.add(e.y2); });
    Array.from(allYears).sort(function (a, b) { return b - a; }).forEach(function (y) {
      var o = document.createElement("option");
      o.value = y;
      o.textContent = y;
      fy.appendChild(o);
    });
  } else {
    // Années spécifiques à cette marque
    var years = new Set();
    appData.engines.filter(function (e) { return e.brand === fState.brand; }).forEach(function (e) {
      for (var y = e.y1; y <= e.y2; y++) years.add(y);
    });
    Array.from(years).sort(function (a, b) { return b - a; }).forEach(function (y) {
      var o = document.createElement("option");
      o.value = y;
      o.textContent = y;
      fy.appendChild(o);
    });
  }
  
  // Reset Model & Engine
  document.getElementById("fModel").innerHTML = '<option value="">Tous modèles</option>';
  document.getElementById("fModel").disabled = true;
  document.getElementById("fEngine").innerHTML = '<option value="">Toutes motorisations</option>';
  document.getElementById("fEngine").disabled = true;
  fState.year = "";
  fState.model = "";
  fState.engineId = null;
};

// 3. Changement Année -> Mettre à jour Modèles disponibles
window.onFilterYearChange = function () {
  fState.year = document.getElementById("fYear").value;
  var fm = document.getElementById("fModel");
  fm.innerHTML = '<option value="">Tous modèles</option>';
  fm.disabled = false;
  
  var models = [];
  if (!fState.brand) {
    // Tous les modèles ayant des moteurs en cette année
    appData.engines.filter(function (e) { return (!fState.year || (e.y1 <= +fState.year && +fState.year <= e.y2)); })
      .forEach(function (e) { if (models.indexOf(e.model) === -1) models.push(e.model); });
  } else {
    // Modèles de cette marque actifs en cette année
    appData.engines.filter(function (e) {
      return e.brand === fState.brand && (!fState.year || (e.y1 <= +fState.year && +fState.year <= e.y2));
    }).forEach(function (e) { if (models.indexOf(e.model) === -1) models.push(e.model); });
  }
  
  models.sort().forEach(function (m) {
    var o = document.createElement("option");
    o.value = m;
    o.textContent = m;
    fm.appendChild(o);
  });
  
  // Reset Engine
  document.getElementById("fEngine").innerHTML = '<option value="">Toutes motorisations</option>';
  document.getElementById("fEngine").disabled = true;
  fState.model = "";
  fState.engineId = null;
};

// 4. Changement Modèle -> Mettre à jour Motorisations disponibles
window.onFilterModelChange = function () {
  fState.model = document.getElementById("fModel").value;
  var fe = document.getElementById("fEngine");
  fe.innerHTML = '<option value="">Toutes motorisations</option>';
  fe.disabled = false;
  
  var engines = [];
  if (fState.brand && fState.model) {
    engines = appData.engines.filter(function (e) {
      return e.brand === fState.brand && e.model === fState.model && 
             (!fState.year || (e.y1 <= +fState.year && +fState.year <= e.y2));
    });
  } else if (fState.model) {
     // Si pas de marque mais modèle choisi (rare mais possible si nom unique)
     engines = appData.engines.filter(function (e) {
       return e.model === fState.model && (!fState.year || (e.y1 <= +fState.year && +fState.year <= e.y2));
     });
  }
  
  engines.sort(function (a, b) { return a.power - b.power; }).forEach(function (e) {
    var o = document.createElement("option");
    o.value = e.id;
    o.textContent = e.displacement + " " + e.power + "ch (" + e.code + ")";
    fe.appendChild(o);
  });
  fState.engineId = null;
};

// 5. Changement Motorisation
window.onFilterEngineChange = function () {
  var val = document.getElementById("fEngine").value;
  fState.engineId = val !== "" ? +val : null;
};

// 6. Exécution de la recherche filtrée
window.runFilteredSearch = function () {
  var keyword = nb(document.getElementById("fKeyword").value.trim());
  var results = [];
  
  // Filtrer les fiches pannes
  for (var i = 0; i < appData.faults.length; i++) {
    var f = appData.faults[i];
    var include = true;
    
    // Filtre Marque
    if (fState.brand && f.brands && f.brands.length && f.brands.indexOf(fState.brand) === -1) include = false;
    
    // Filtre Année (si spécifié, la fiche doit couvrir cette année)
    if (include && fState.year) {
      var y = +fState.year;
      if (f.yearStart && y < f.yearStart) include = false;
      if (f.yearEnd && y > f.yearEnd) include = false;
    }
    
    // Filtre Modèle
    if (include && fState.model && f.models && f.models.length && f.models.indexOf(fState.model) === -1) include = false;
    
    // Filtre Motorisation/Code Moteur
    if (include && fState.engineId) {
      var eng = appData.engines.find(function (x) { return x.id === fState.engineId; });
      if (eng && f.engineCodes && f.engineCodes.length) {
        var codeHit = false;
        for (var c = 0; c < f.engineCodes.length; c++) {
           if (nb(f.engineCodes[c]).indexOf(nb(eng.code)) !== -1 || nb(eng.code).indexOf(nb(f.engineCodes[c])) !== -1) {
             codeHit = true;
             break;
           }
        }
        if (!codeHit) include = false;
      }
    }
    
    // Filtre Texte/DTC
    if (include && keyword) {
      var hay = nb([f.title, f.symptoms, (f.causes || []).join(" "), (f.dtcs || []).join(" ")].join(" "));
      var words = keyword.split(/\s+/), all = true;
      for (var w = 0; w < words.length; w++) {
        if (hay.indexOf(words[w]) === -1) { all = false; break; }
      }
      if (!all) include = false;
    }
    
    if (include) results.push(f);
  }
  
  // Tri par pertinence/sévérité
  results.sort(function (a, b) { return scoreF(b) - scoreF(a); });
  
  // Affichage
  var container = document.getElementById("filteredResults");
  if (results.length === 0) {
    container.innerHTML = '<p class="hint" style="text-align:center;padding:20px;">Aucune fiche ne correspond à ces critères.</p>';
  } else {
    var html = '<div class="group-title">Résultats Filtrés<span class="count-pill">' + results.length + '</span></div>';
    html += results.map(faultHTML).join("");
    container.innerHTML = html;
  }
  
  if (window.KEVUI) KEVUI.toast(results.length + " fiche(s) trouvée(s)", "ok", null, 2000);
};

// 7. Réinitialisation
window.resetFilterSearch = function () {
  document.getElementById("fBrand").value = "";
  document.getElementById("fYear").innerHTML = '<option value="">Toutes années</option>';
  document.getElementById("fYear").disabled = true;
  document.getElementById("fModel").innerHTML = '<option value="">Tous modèles</option>';
  document.getElementById("fModel").disabled = true;
  document.getElementById("fEngine").innerHTML = '<option value="">Toutes motorisations</option>';
  document.getElementById("fEngine").disabled = true;
  document.getElementById("fKeyword").value = "";
  document.getElementById("filteredResults").innerHTML = "";
  fState = { brand: "", year: "", model: "", engineId: null };
};

/* ═══════════════════════════════════════════════════════════════
   DTC LIBRE
   ═══════════════════════════════════════════════════════════════ */
function searchDTC() {
  var code = document.getElementById("dtcInput").value.trim().toUpperCase();
  var out = document.getElementById("dtcResults");
  if (!code) { out.innerHTML = ""; return; }
  
  var d = (appData.dtcDict || {})[code];
  var related = appData.faults.filter(function (f) { return (f.dtcs || []).indexOf(code) !== -1; });
  var html = "";
  
  if (d) html += '<div class="fault-card medium"><h4>' + esc(code) + ' - ' + esc(d[0]) + '</h4><div class="meta">' + esc(d[1]) + '</div></div>';
  else html += '<p class="hint">Code inconnu</p>';
  
  if (related.length) html += related.map(faultHTML).join("");
  out.innerHTML = html;
}

/* ═══════════════════════════════════════════════════════════════
   ECG ANIMATION & WALLPAPER
   ═══════════════════════════════════════════════════════════════ */
function initECG() {
  var c = document.getElementById("ecgCanvas");
  if (!c) return;
  var ctx = c.getContext("2d");
  if (!ctx) return;
  
  var W, H, off = 0, hue = 0, mode = localStorage.getItem(K.ecg) || "water";
  
  function rs() {
    var r = Math.min(devicePixelRatio || 1, 2);
    c.width = (W = innerWidth) * r;
    c.height = (H = innerHeight) * r;
    ctx.setTransform(r, 0, 0, r, 0, 0);
  }
  rs();
  addEventListener("resize", rs);
  
  (function draw() {
    ctx.clearRect(0, 0, W, H);
    var y = H * 0.62;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (var x = 0; x < W; x += 2) {
      var cyc = ((x + off) % 240) / 240, yy = y;
      if (cyc > 0.30 && cyc < 0.34) yy = y - 6;
      else if (cyc > 0.40 && cyc < 0.43) yy = y + 22;
      else if (cyc > 0.43 && cyc < 0.47) yy = y - 70;
      else if (cyc > 0.47 && cyc < 0.50) yy = y + 16;
      else if (cyc > 0.58 && cyc < 0.63) yy = y - 14;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    var col;
    if (mode === "rainbow") { hue = (hue + 0.6) % 360; col = "hsl(" + hue + ",85%,60%)"; }
    else if (mode === "green") col = "#00ff88";
    else if (mode === "red") col = "#ff3366";
    else if (mode === "blue") col = "#00aaff";
    else { var h = 190 + Math.sin(Date.now() / 1800) * 25; col = "hsl(" + h + ",75%,58%)"; }
    ctx.strokeStyle = col;
    ctx.shadowBlur = 12;
    ctx.shadowColor = col;
    ctx.stroke();
    off = (off + 2.4) % 240;
    requestAnimationFrame(draw);
  })();
}

function loadWallpaper() {
  var wp = localStorage.getItem(K.wp);
  if (wp) {
    document.body.style.setProperty("--wallpaper-url", "url(" + wp + ")");
    document.body.classList.add("custom-wallpaper");
  }
}

/* ═══════════════════════════════════════════════════════════════
   KEYBOARD SHORTCUTS
   ═══════════════════════════════════════════════════════════════ */
document.addEventListener("keydown", function (e) {
  if (e.key === "Enter") {
    var m = document.getElementById("adminLoginModal");
    if (m && !m.classList.contains("hidden")) loginAdmin();
    else if (document.activeElement && ["tierPassword", "tierName"].indexOf(document.activeElement.id) !== -1) loginTier();
    else if (document.activeElement && document.activeElement.id === "dtcInput") searchDTC();
    else if (document.activeElement && document.activeElement.id === "fKeyword") runFilteredSearch();
  }
  if (e.key === "Escape") hideAdminLogin();
});
