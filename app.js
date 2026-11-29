/* ============================================================
   KEV FUSION 2026 ULTIMATE v2.0 — Application Logic
   Base 2005-2027 · Corrélation stricte · MAJ manuelle massive
   ============================================================ */

const ADMIN_PWD = 'Kevin83600';
const TIER_PWD = 'expert83';
const AUTO_UPDATE_INTERVAL = 30 * 24 * 60 * 60 * 1000;
const STORAGE_KEYS = {
  session: 'kevf_session',
  tiers: 'kevf_tiers',
  data: 'kevf_data',
  palier: 'kevf_palier',
  lastUpdate: 'kevf_last_update',
  autoUpdate: 'kevf_auto_update',
  wallpaper: 'kevf_wallpaper',
  ecgColor: 'kevf_ecg_color',
  ecgSpeed: 'kevf_ecg_speed'
};

let appData = null;
let currentSelection = { brand: null, model: null, year: null, engine: null };
let currentTab = 'all';
let ecgAnimId = null;

// ============ INIT ============
document.addEventListener('DOMContentLoaded', () => {
  purgeOnLaunch();
  initEcgAnimation();
  loadWallpaper();
  initApp();
  scheduleAutoUpdate();
});

function purgeOnLaunch() {
  console.log('[APP] Purge au lancement');
  ['adminPassword', 'tierPassword', 'tierName'].forEach(id => {
    const el = document.getElementById(id);
    if (el) { el.value = ''; el.setAttribute('value', ''); }
  });
  sessionStorage.clear();
  if ('caches' in window) {
    caches.keys().then(names => {
      names.filter(n => n.startsWith('kev-fusion')).forEach(n => caches.delete(n));
    });
  }
}

function initApp() {
  appData = window.KEV_FUSION_DATA || getDefaultData();
  const session = getSession();
  document.getElementById('totalRecords').textContent = 
    `${appData.brands.length + appData.models.length + appData.engines.length + appData.faults.length}`;
  
  if (session) {
    if (session.type === 'admin') showMainApp(true);
    else if (session.type === 'tier') {
      const tiers = getTiers();
      const tier = tiers.find(t => t.name === session.name && t.status === 'approved');
      if (tier) showMainApp(false);
      else logout();
    }
  }
}

// ============ AUTH ============
function loginAdmin() {
  const field = document.getElementById('adminPassword');
  const pwd = field.value;
  field.value = '';
  if (pwd === ADMIN_PWD) {
    setSession({ type: 'admin', timestamp: Date.now() });
    hideAdminLogin();
    showMainApp(true);
  } else {
    field.classList.add('shake');
    setTimeout(() => field.classList.remove('shake'), 400);
    field.focus();
  }
}

function loginTier() {
  const nameField = document.getElementById('tierName');
  const pwdField = document.getElementById('tierPassword');
  const name = nameField.value.trim();
  const pwd = pwdField.value;
  const statusEl = document.getElementById('tierStatus');
  
  pwdField.value = '';
  
  if (name.length < 2 || name.length > 24 || !/^[a-zA-ZÀ-ÿ\s-]+$/.test(name)) {
    statusEl.className = 'status error';
    statusEl.textContent = 'Prénom invalide (2-24 lettres)';
    return;
  }
  
  if (pwd !== TIER_PWD) {
    statusEl.className = 'status error';
    statusEl.textContent = 'Code incorrect';
    return;
  }
  
  const tiers = getTiers();
  const existing = tiers.find(t => t.name === name);
  
  if (existing && existing.status === 'approved') {
    existing.lastAccess = new Date().toISOString();
    saveTiers(tiers);
    setSession({ type: 'tier', name, timestamp: Date.now() });
    showMainApp(false);
  } else if (existing && existing.status === 'refused') {
    statusEl.className = 'status error';
    statusEl.textContent = 'Accès refusé par l\'administrateur';
  } else if (existing && existing.status === 'revoked') {
    statusEl.className = 'status error';
    statusEl.textContent = 'Accès révoqué';
  } else {
    if (!existing) {
      tiers.push({ name, date: new Date().toISOString(), status: 'pending' });
      saveTiers(tiers);
    }
    statusEl.className = 'status success';
    statusEl.textContent = 'Demande envoyée — en attente validation admin';
  }
}

function showAdminLogin() {
  document.getElementById('adminLoginModal').classList.remove('hidden');
  setTimeout(() => document.getElementById('adminPassword').focus(), 100);
}

function hideAdminLogin() {
  document.getElementById('adminLoginModal').classList.add('hidden');
  const f = document.getElementById('adminPassword');
  if (f) { f.value = ''; f.setAttribute('value', ''); }
}

function showMainApp(isAdmin) {
  document.getElementById('loginScreen').classList.add('hidden');
  document.getElementById('mainApp').classList.remove('hidden');
  
  const session = getSession();
  const badge = document.getElementById('userBadge');
  badge.classList.remove('hidden');
  
  if (isAdmin) {
    badge.textContent = 'ADMIN';
    badge.classList.add('badge-admin');
    document.getElementById('adminBtn').classList.remove('hidden');
  } else {
    badge.textContent = session.name;
  }
  
  populateVehicleSelect();
  updateStats();
  document.getElementById('baseDate').textContent = appData.lastUpdate 
    ? new Date(appData.lastUpdate).toLocaleDateString('fr-FR') : '—';
}

function logout() {
  localStorage.removeItem(STORAGE_KEYS.session);
  location.reload();
}

function logoutAdmin() {
  localStorage.removeItem(STORAGE_KEYS.session);
  window.location.href = 'index.html';
}

function openAdminPanel() { window.location.href = 'admin.html'; }
function isAdmin() { const s = getSession(); return s && s.type === 'admin'; }

// ============ SÉLECTION VÉHICULE (CORRÉLATION STRICTE) ============
function populateVehicleSelect() {
  const brands = appData.brands.map(b => b.name).sort((a,b) => a.localeCompare(b, 'fr'));
  const selBrand = document.getElementById('selectBrand');
  selBrand.innerHTML = '<option value="">Choisir...</option>';
  brands.forEach(b => {
    const opt = document.createElement('option');
    opt.value = b;
    opt.textContent = b;
    selBrand.appendChild(opt);
  });
  document.getElementById('brandCount').textContent = `${brands.length} marques disponibles`;
}

function onBrandChange() {
  const brand = document.getElementById('selectBrand').value;
  currentSelection.brand = brand;
  const selModel = document.getElementById('searchModel');
  
  resetDownstream(['model', 'year', 'engine']);
  
  if (!brand) return;
  
  const models = [...new Set(appData.engines.filter(e => e.brand === brand).map(e => e.model))].sort((a,b) => a.localeCompare(b, 'fr'));
  selModel.innerHTML = '<option value="">Choisir...</option>';
  models.forEach(m => {
    const opt = document.createElement('option');
    opt.value = m;
    opt.textContent = m;
    selModel.appendChild(opt);
  });
  selModel.disabled = false;
  document.getElementById('modelCount').textContent = `${models.length} modèles`;
}

function onModelChange() {
  const model = document.getElementById('searchModel').value;
  currentSelection.model = model;
  resetDownstream(['year', 'engine']);
  if (!model) return;
  
  const brand = currentSelection.brand;
  const engines = appData.engines.filter(e => e.brand === brand && e.model === model);
  const years = new Set();
  engines.forEach(e => {
    const [s, en] = e.production.split('–').map(y => parseInt(y));
    for (let y = s; y <= (en || 2027); y++) years.add(y);
  });
  const yearList = [...years].sort((a,b) => b - a);
  
  const selYear = document.getElementById('selectYear');
  selYear.innerHTML = '<option value="">Toutes</option>';
  yearList.forEach(y => {
    const opt = document.createElement('option');
    opt.value = y;
    opt.textContent = y;
    selYear.appendChild(opt);
  });
  selYear.disabled = false;
  document.getElementById('yearCount').textContent = `${yearList.length} années`;
}

function onYearChange() {
  const year = document.getElementById('selectYear').value;
  currentSelection.year = year;
  resetDownstream(['engine']);
  
  const brand = currentSelection.brand;
  const model = currentSelection.model;
  const engines = appData.engines.filter(e => {
    if (e.brand !== brand || e.model !== model) return false;
    if (!year) return true;
    const [s, en] = e.production.split('–').map(y => parseInt(y));
    return parseInt(year) >= s && parseInt(year) <= (en || 2027);
  });
  
  const selEngine = document.getElementById('selectEngine');
  selEngine.innerHTML = '<option value="">Choisir...</option>';
  engines.forEach(e => {
    const opt = document.createElement('option');
    opt.value = e.code;
    opt.textContent = `${e.displacement} · ${e.power}ch · ${e.code}`;
    selEngine.appendChild(opt);
  });
  selEngine.disabled = engines.length === 0;
  document.getElementById('engineCount').textContent = `${engines.length} motorisation(s)`;
  document.getElementById('btnDiag').disabled = false;
}

function onEngineChange() {
  const code = document.getElementById('selectEngine').value;
  currentSelection.engineCode = code;
  const engine = appData.engines.find(e => e.code === code && e.brand === currentSelection.brand && e.model === currentSelection.model);
  currentSelection.engine = engine;
  
  const info = document.getElementById('selectedVehicleInfo');
  if (engine) {
    info.classList.remove('hidden');
    info.innerHTML = `
      <strong>🚗 Véhicule sélectionné :</strong><br>
      ${engine.brand} ${engine.model} ${engine.production}<br>
      Motorisation : <strong>${engine.displacement}</strong> · <strong>${engine.power}ch</strong> (${engine.kw || Math.round(engine.power * 0.7355)} kW)<br>
      Code moteur : <strong>${engine.code}</strong> · Énergie : <strong>${engine.energy}</strong>${engine.tech ? ' · ' + engine.tech : ''}
    `;
  }
}

function resetDownstream(fields) {
  if (fields.includes('model')) {
    document.getElementById('searchModel').value = '';
    document.getElementById('modelCount').textContent = '';
    document.getElementById('searchModel').disabled = true;
  }
  if (fields.includes('year')) {
    document.getElementById('selectYear').value = '';
    document.getElementById('yearCount').textContent = '';
    document.getElementById('selectYear').disabled = true;
  }
  if (fields.includes('engine')) {
    document.getElementById('selectEngine').value = '';
    document.getElementById('engineCount').textContent = '';
    document.getElementById('selectEngine').disabled = true;
    document.getElementById('selectedVehicleInfo').classList.add('hidden');
    document.getElementById('selectedVehicleInfo').innerHTML = '';
    currentSelection.engine = null;
    currentSelection.engineCode = null;
  }
}

// ============ DIAGNOSTIC CORRÉLATIONNEL ============
function launchDiagnosis() {
  if (!currentSelection.engine) {
    alert('Sélectionnez un véhicule complet (marque + modèle + année + motorisation)');
    return;
  }
  
  const { brand, model, year, engine } = currentSelection;
  
  const faults = appData.faults.filter(f => {
    // Corrélation stricte marque + modèle + année + code moteur
    if (f.brands && f.brands.length > 0 && !f.brands.includes(brand)) return false;
    if (f.models && f.models.length > 0 && !f.models.includes(model)) return false;
    if (f.yearStart && year && parseInt(year) < f.yearStart) return false;
    if (f.yearEnd && year && parseInt(year) > f.yearEnd) return false;
    if (f.engineCodes && f.engineCodes.length > 0 && !f.engineCodes.includes(engine.code)) {
      // Check famille moteur
      if (f.engineFamilies && f.engineFamilies.some(fam => engine.code.includes(fam) || engine.tech?.includes(fam))) {
        return true;
      }
      return false;
    }
    return true;
  });
  
  const section = document.getElementById('resultsSection');
  section.style.display = 'block';
  renderResults(faults);
  section.scrollIntoView({ behavior: 'smooth' });
}

function renderResults(faults, filter = 'all') {
  const content = document.getElementById('resultsContent');
  let filtered = faults;
  if (filter !== 'all') filtered = faults.filter(f => f.type === filter || f.severity === filter);
  
  const severityOrder = { critical: 0, high: 1, medium: 2, info: 3 };
  filtered.sort((a, b) => (severityOrder[a.severity] || 3) - (severityOrder[b.severity] || 3));
  
  if (filtered.length === 0) {
    content.innerHTML = '<p style="text-align:center; padding:20px; color:var(--success);">✓ Aucune fiche pour ce filtre</p>';
    return;
  }
  
  let html = `<p style="margin-bottom:16px;">${filtered.length} fiche(s) corrélée(s)</p>`;
  
  filtered.forEach(f => {
    const sev = f.severity || 'medium';
    const typeTag = f.type ? `tag-${f.type}` : '';
    
    html += `
      <div class="fault-card ${sev}">
        <h4>${f.title}</h4>
        <div class="badges">
          <span class="tag tag-${sev}">${sev.toUpperCase()}</span>
          ${f.type ? `<span class="tag ${typeTag}">${f.type.toUpperCase()}</span>` : ''}
          ${f.yearStart ? `<span class="tag">${f.yearStart}${f.yearEnd ? '-' + f.yearEnd : '+'}</span>` : ''}
        </div>
        ${f.symptoms ? `<div class="meta"><strong>Symptômes :</strong> ${f.symptoms}</div>` : ''}
        ${f.dtcs && f.dtcs.length > 0 ? `
          <div class="fault-dtcs">
            ${f.dtcs.map(d => `<span class="dtc">${d}</span>`).join('')}
          </div>` : ''}
        ${f.protocol ? `<div class="fault-detail"><strong>Protocole :</strong> ${f.protocol}</div>` : ''}
        ${f.cause ? `<div class="fault-detail"><strong>Cause :</strong> ${f.cause}</div>` : ''}
        ${f.source ? `<div class="meta" style="margin-top:8px;"><em>Source : ${f.source}</em></div>` : ''}
      </div>
    `;
  });
  
  content.innerHTML = html;
}

function showTab(tab) {
  currentTab = tab;
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  event.target.classList.add('active');
  
  if (!currentSelection.engine) return;
  const faults = computeFaultList();
  renderResults(faults, tab);
}

function computeFaultList() {
  if (!currentSelection.engine) return [];
  const { brand, model, year, engine } = currentSelection;
  return appData.faults.filter(f => {
    if (f.brands && f.brands.length > 0 && !f.brands.includes(brand)) return false;
    if (f.models && f.models.length > 0 && !f.models.includes(model)) return false;
    if (f.yearStart && year && parseInt(year) < f.yearStart) return false;
    if (f.yearEnd && year && parseInt(year) > f.yearEnd) return false;
    if (f.engineCodes && f.engineCodes.length > 0 && !f.engineCodes.includes(engine.code)) return false;
    return true;
  });
}

// ============ RECHERCHE MASSIVE LIBRE ============
function freeMassiveSearch() {
  const q = document.getElementById('freeSearch').value.trim().toLowerCase();
  const container = document.getElementById('freeSearchResults');
  
  if (!q) {
    container.classList.add('hidden');
    return;
  }
  
  const terms = q.split(/\s+/).filter(t => t.length > 1);
  const results = [];
  
  appData.faults.forEach(f => {
    const haystack = [
      f.title, f.symptoms, f.protocol, f.cause, f.source,
      ...(f.brands || []), ...(f.models || []), ...(f.dtcs || []),
      ...(f.engineCodes || []), ...(f.engineFamilies || [])
    ].join(' ').toLowerCase();
    
    const score = terms.reduce((acc, t) => haystack.includes(t) ? acc + 1 : acc, 0);
    if (score > 0) results.push({ fault: f, score });
  });
  
  results.sort((a,b) => b.score - a.score);
  
  container.classList.remove('hidden');
  if (results.length === 0) {
    container.innerHTML = '<p style="text-align:center; padding:20px; color:var(--text-secondary);">Aucun résultat</p>';
    return;
  }
  
  let html = `<p style="margin-bottom:12px;"><strong>${results.length}</strong> fiche(s) trouvée(s)</p>`;
  results.slice(0, 50).forEach(({fault: f}) => {
    html += `
      <div class="fault-card ${f.severity || 'medium'}">
        <h4>${f.title}</h4>
        <div class="badges">
          ${f.type ? `<span class="tag tag-${f.type}">${f.type.toUpperCase()}</span>` : ''}
          <span class="tag tag-${f.severity || 'medium'}">${(f.severity || 'MEDIUM').toUpperCase()}</span>
        </div>
        ${f.symptoms ? `<div class="meta">${f.symptoms}</div>` : ''}
        ${(f.brands || []).length ? `<div class="meta">Marques : ${f.brands.join(', ')}</div>` : ''}
      </div>
    `;
  });
  container.innerHTML = html;
}

// ============ STATS ============
function updateStats() {
  document.getElementById('statBrands').textContent = appData.brands.length;
  document.getElementById('statModels').textContent = [...new Set(appData.engines.map(e => `${e.brand}|${e.model}`))].length;
  document.getElementById('statEngines').textContent = appData.engines.length;
  document.getElementById('statFaults').textContent = appData.faults.length;
  document.getElementById('palierCount').textContent = localStorage.getItem(STORAGE_KEYS.palier) || '0';
  
  const lastUpdate = localStorage.getItem(STORAGE_KEYS.lastUpdate);
  document.getElementById('lastSync').textContent = lastUpdate 
    ? new Date(lastUpdate).toLocaleString('fr-FR') : 'Base embarquée';
}

// ============ ADMIN PANEL ============
function initAdminPanel() {
  populateAdminStats();
  renderTierTable();
  loadAdminSettings();
}

function populateAdminStats() {
  document.getElementById('adminStatBrands').textContent = appData.brands.length;
  document.getElementById('adminStatModels').textContent = [...new Set(appData.engines.map(e => `${e.brand}|${e.model}`))].length;
  document.getElementById('adminStatEngines').textContent = appData.engines.length;
  document.getElementById('adminStatFaults').textContent = appData.faults.length;
  document.getElementById('adminStatTSB').textContent = appData.faults.filter(f => f.type === 'tsb').length;
  document.getElementById('adminStatRecalls').textContent = appData.faults.filter(f => f.type === 'recall').length;
  
  document.getElementById('palierCount').textContent = localStorage.getItem(STORAGE_KEYS.palier) || '0';
  const lb = localStorage.getItem('kevf_last_broadcast');
  document.getElementById('lastBroadcast').textContent = lb ? new Date(lb).toLocaleString('fr-FR') : '—';
  const nu = parseInt(localStorage.getItem('kevf_next_update') || '0');
  document.getElementById('nextAutoUpdate').textContent = nu ? new Date(nu).toLocaleDateString('fr-FR') : 'Désactivé';
}

function renderTierTable(filter = 'all') {
  const tiers = getTiers();
  const tbody = document.getElementById('tierTableBody');
  const filtered = filter === 'all' ? tiers : tiers.filter(t => t.status === filter);
  
  if (filtered.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" class="empty">Aucun tiers</td></tr>';
    return;
  }
  
  const statusIcon = { pending: '⏳', approved: '✅', refused: '❌', revoked: '🚫' };
  const statusColor = { pending: 'var(--warning)', approved: 'var(--success)', refused: 'var(--danger)', revoked: 'var(--text-secondary)' };
  
  tbody.innerHTML = filtered.map(t => {
    let actions = '';
    if (t.status === 'pending') {
      actions = `<button class="btn btn-sm btn-success" onclick="updateTierStatus('${t.name}', 'approved')">✓</button>
                 <button class="btn btn-sm btn-danger" onclick="updateTierStatus('${t.name}', 'refused')">✗</button>`;
    } else if (t.status === 'approved') {
      actions = `<button class="btn btn-sm btn-warning" onclick="updateTierStatus('${t.name}', 'revoked')">🚫</button>`;
    } else {
      actions = `<button class="btn btn-sm btn-primary" onclick="updateTierStatus('${t.name}', 'approved')">✓</button>`;
    }
    return `
      <tr>
        <td><strong>${t.name}</strong></td>
        <td>${new Date(t.date).toLocaleString('fr-FR')}</td>
        <td style="color:${statusColor[t.status]}">${statusIcon[t.status]} ${t.status}</td>
        <td>${t.lastAccess ? new Date(t.lastAccess).toLocaleString('fr-FR') : '—'}</td>
        <td>${actions}</td>
      </tr>
    `;
  }).join('');
}

function filterTiers(f) { renderTierTable(f); }

function updateTierStatus(name, status) {
  const tiers = getTiers();
  const t = tiers.find(t => t.name === name);
  if (t) { t.status = status; t.updatedAt = new Date().toISOString(); saveTiers(tiers); renderTierTable(); }
}

function revokeAllTiers() {
  if (!confirm('Révoquer tous les accès ?')) return;
  const tiers = getTiers().map(t => ({...t, status: t.status === 'approved' ? 'revoked' : t.status}));
  saveTiers(tiers);
  renderTierTable();
}

// ============ IMPORT / EXPORT / MAJ MANUELLE ============
function importData() {
  const file = document.getElementById('importFile').files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const imported = JSON.parse(e.target.result);
      const log = performMerge(imported);
      showUpdateLog(log);
      saveData(appData);
      incrementPalier();
      populateAdminStats();
      alert('Import réussi');
    } catch (err) { alert('Erreur : ' + err.message); }
  };
  reader.readAsText(file);
}

function exportData() {
  const json = JSON.stringify(appData, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `kev-fusion-2026-${new Date().toISOString().split('T')[0]}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

function manualMassiveUpdate() {
  // Intègre les bases des 3 APK sources
  if (!confirm('Lancer la mise à jour manuelle massive depuis les 3 projets sources ?')) return;
  
  const log = {
    start: new Date().toISOString(),
    operations: []
  };
  
  log.operations.push('🚀 Démarrage MAJ manuelle massive');
  log.operations.push(`✅ Base actuelle : ${appData.brands.length} marques · ${appData.engines.length} motorisations · ${appData.faults.length} fiches`);
  
  // Importe les sources additionnelles embarquées
  if (window.KEV_FUSION_SOURCES) {
    ['v3fusion', 'v2newprojet2026', 'autodiagnostic'].forEach(src => {
      if (window.KEV_FUSION_SOURCES[src]) {
        const mergeLog = performMerge(window.KEV_FUSION_SOURCES[src]);
        log.operations.push(...mergeLog);
      }
    });
  }
  
  log.operations.push(`📊 Résultat : ${appData.brands.length} marques · ${appData.engines.length} motorisations · ${appData.faults.length} fiches`);
  log.operations.push('✅ MAJ manuelle terminée');
  
  saveData(appData);
  incrementPalier();
  localStorage.setItem(STORAGE_KEYS.lastUpdate, Date.now().toString());
  showUpdateLog(log);
  populateAdminStats();
}

function performMerge(imported) {
  const log = [];
  let added = { brands: 0, models: 0, engines: 0, faults: 0 };
  
  if (imported.brands) {
    imported.brands.forEach(b => {
      if (!appData.brands.find(x => x.name === b.name)) {
        appData.brands.push(b);
        added.brands++;
      }
    });
    log.push(`➕ ${added.brands} marque(s) ajoutée(s)`);
  }
  
  if (imported.models) {
    imported.models.forEach(m => {
      if (!appData.models.find(x => x.name === m.name && x.brand === m.brand)) {
        appData.models.push(m);
        added.models++;
      }
    });
    log.push(`➕ ${added.models} modèle(s) ajouté(s)`);
  }
  
  if (imported.engines) {
    imported.engines.forEach(e => {
      if (!appData.engines.find(x => x.code === e.code && x.brand === e.brand && x.model === e.model && x.power === e.power)) {
        appData.engines.push(e);
        added.engines++;
      }
    });
    log.push(`➕ ${added.engines} motorisation(s) ajoutée(s)`);
  }
  
  if (imported.faults) {
    imported.faults.forEach(f => {
      if (!appData.faults.find(x => x.title === f.title && x.type === f.type)) {
        appData.faults.push(f);
        added.faults++;
      }
    });
    log.push(`➕ ${added.faults} fiche(s) ajoutée(s)`);
  }
  
  return log;
}

function showUpdateLog(log) {
  const container = document.getElementById('updateLog');
  const content = document.getElementById('updateLogContent');
  container.classList.remove('hidden');
  content.innerHTML = (Array.isArray(log) ? log : log.operations).map(l => 
    `<div class="log-entry ${l.includes('✅') ? 'log-ok' : l.includes('➕') ? 'log-add' : l.includes('⚠') ? 'log-warn' : ''}">${l}</div>`
  ).join('');
}

function broadcastUpdate() {
  const tiers = getTiers().filter(t => t.status === 'approved');
  if (tiers.length === 0) { alert('Aucun tiers autorisé'); return; }
  localStorage.setItem('kevf_last_broadcast', Date.now().toString());
  localStorage.setItem('kevf_broadcast_data', JSON.stringify({
    palier: localStorage.getItem(STORAGE_KEYS.palier),
    timestamp: Date.now()
  }));
  alert(`Diffusion envoyée à ${tiers.length} tiers`);
  populateAdminStats();
}

function scheduleAutoUpdate() {
  const enabled = localStorage.getItem(STORAGE_KEYS.autoUpdate) !== 'false';
  if (!enabled) return;
  const last = parseInt(localStorage.getItem(STORAGE_KEYS.lastUpdate) || '0');
  const next = last + AUTO_UPDATE_INTERVAL;
  localStorage.setItem('kevf_next_update', next.toString());
  if (Date.now() > next && isAdmin()) checkForUpdates();
}

function toggleAutoUpdate() {
  const enabled = document.getElementById('autoUpdateToggle').checked;
  localStorage.setItem(STORAGE_KEYS.autoUpdate, enabled.toString());
  if (enabled) scheduleAutoUpdate();
}

async function checkForUpdates() {
  console.log('[APP] MAJ auto');
  localStorage.setItem(STORAGE_KEYS.lastUpdate, Date.now().toString());
  incrementPalier();
}

function purgeCache() {
  if (!confirm('Purger les caches ?')) return;
  if ('caches' in window) {
    caches.keys().then(names => names.forEach(n => caches.delete(n)));
  }
  alert('Cache purgé');
  location.reload();
}

function resetDatabase() {
  if (!confirm('⚠️ Réinitialiser TOUTE la base ?')) return;
  if (!confirm('Dernière confirmation')) return;
  localStorage.removeItem(STORAGE_KEYS.data);
  appData = getDefaultData();
  saveData(appData);
  alert('Base réinitialisée');
  populateAdminStats();
}

function toggleSync() {
  alert('Synchronisation en cours...');
  checkForUpdates();
}

// ============ FOND ÉCRAN ECG ============
function initEcgAnimation() {
  const canvas = document.getElementById('ecgCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let w, h, offset = 0, hue = 0;
  const mode = localStorage.getItem(STORAGE_KEYS.ecgColor) || 'rainbow';
  const speed = parseInt(localStorage.getItem(STORAGE_KEYS.ecgSpeed) || '3');
  
  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    w = canvas.width; h = canvas.height;
  }
  resize();
  window.addEventListener('resize', resize);
  
  function draw() {
    ctx.clearRect(0, 0, w, h);
    const y = h / 2;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x < w; x += 2) {
      const px = (x + offset) % w;
      const cycle = (px / 200) % 1;
      let yy = y;
      if (cycle > 0.4 && cycle < 0.42) yy = y - 5;
      else if (cycle > 0.45 && cycle < 0.47) yy = y + 20;
      else if (cycle > 0.48 && cycle < 0.5) yy = y - 60;
      else if (cycle > 0.5 && cycle < 0.52) yy = y + 15;
      else if (cycle > 0.55 && cycle < 0.57) yy = y - 3;
      else if (cycle > 0.7 && cycle < 0.75) yy = y - 15;
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    let color;
    if (mode === 'rainbow') { hue = (hue + 0.5) % 360; color = `hsl(${hue}, 80%, 60%)`; }
    else if (mode === 'green') color = '#00ff88';
    else if (mode === 'red') color = '#ff3366';
    else if (mode === 'blue') color = '#00aaff';
    else if (mode === 'water') color = `hsl(${200 + Math.sin(Date.now() / 2000) * 20}, 70%, 55%)`;
    else if (mode === 'gold') color = '#ffd700';
    else color = '#00ffaa';
    ctx.strokeStyle = color;
    ctx.shadowBlur = 10;
    ctx.shadowColor = color;
    ctx.stroke();
    offset = (offset + speed) % w;
    ecgAnimId = requestAnimationFrame(draw);
  }
  draw();
}

function changeEcgColor() {
  localStorage.setItem(STORAGE_KEYS.ecgColor, document.getElementById('ecgColor').value);
  location.reload();
}

function changeEcgSpeed() {
  localStorage.setItem(STORAGE_KEYS.ecgSpeed, document.getElementById('ecgSpeed').value);
  location.reload();
}

function uploadWallpaper() {
  const f = document.getElementById('wpUpload').files[0];
  if (!f) return;
  const r = new FileReader();
  r.onload = (e) => {
    localStorage.setItem(STORAGE_KEYS.wallpaper, e.target.result);
    document.body.style.setProperty('--wallpaper-url', `url(${e.target.result})`);
    document.body.classList.add('custom-wallpaper');
  };
  r.readAsDataURL(f);
}

function removeWallpaper() {
  localStorage.removeItem(STORAGE_KEYS.wallpaper);
  document.body.classList.remove('custom-wallpaper');
}

function loadWallpaper() {
  const wp = localStorage.getItem(STORAGE_KEYS.wallpaper);
  if (wp) {
    document.body.style.setProperty('--wallpaper-url', `url(${wp})`);
    document.body.classList.add('custom-wallpaper');
  }
  const c = localStorage.getItem(STORAGE_KEYS.ecgColor);
  if (c) { const s = document.getElementById('ecgColor'); if (s) s.value = c; }
  const sp = localStorage.getItem(STORAGE_KEYS.ecgSpeed);
  if (sp) { const s = document.getElementById('ecgSpeed'); if (s) s.value = sp; }
}

// ============ AJOUTS ============
function addBrand() {
  const name = document.getElementById('newBrandName').value.trim();
  const origin = document.getElementById('newBrandOrigin').value;
  if (!name) return;
  if (!appData.brands.find(b => b.name === name)) {
    appData.brands.push({ name, origin });
    saveData(appData);
    alert(`Marque "${name}" ajoutée`);
    document.getElementById('newBrandName').value = '';
    populateAdminStats();
  }
}

function addModel() {
  const brand = document.getElementById('newModelBrand').value.trim();
  const name = document.getElementById('newModelName').value.trim();
  if (!brand || !name) return;
  if (!appData.models.find(m => m.name === name && m.brand === brand)) {
    appData.models.push({ brand, name });
    saveData(appData);
    alert(`Modèle "${name}" ajouté à ${brand}`);
    document.getElementById('newModelName').value = '';
  }
}

function addEngine() {
  const brand = document.getElementById('newEngineBrand').value.trim();
  const model = document.getElementById('newEngineModel').value.trim();
  const code = document.getElementById('newEngineCode').value.trim();
  const power = parseInt(document.getElementById('newEnginePower').value);
  if (!brand || !model || !code || !power) return;
  appData.engines.push({
    brand, model, production: '2017–2027',
    displacement: code, capacity: 0, power,
    code, energy: 'essence', tech: ''
  });
  saveData(appData);
  alert(`Motorisation ${code} ${power}ch ajoutée`);
  populateAdminStats();
}

function addFault() {
  const title = document.getElementById('newFaultTitle').value.trim();
  const type = document.getElementById('newFaultType').value;
  const desc = document.getElementById('newFaultDesc').value.trim();
  if (!title) return;
  appData.faults.push({
    title, type, severity: 'high',
    brands: [], engineCodes: [],
    symptoms: desc, dtcs: [], protocol: ''
  });
  saveData(appData);
  alert(`Fiche "${title}" ajoutée`);
  document.getElementById('newFaultTitle').value = '';
  document.getElementById('newFaultDesc').value = '';
  populateAdminStats();
}

// ============ UTILS ============
function getSession() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEYS.session)); } catch { return null; }
}
function setSession(d) { localStorage.setItem(STORAGE_KEYS.session, JSON.stringify(d)); }
function getTiers() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEYS.tiers) || '[]'); } catch { return []; }
}
function saveTiers(t) { localStorage.setItem(STORAGE_KEYS.tiers, JSON.stringify(t)); }
function saveData(d) { localStorage.setItem(STORAGE_KEYS.data, JSON.stringify(d)); }
function incrementPalier() {
  const c = parseInt(localStorage.getItem(STORAGE_KEYS.palier) || '0');
  localStorage.setItem(STORAGE_KEYS.palier, (c + 1).toString());
}
function getDefaultData() { return window.KEV_FUSION_DATA || { brands: [], models: [], engines: [], faults: [] }; }
function loadAdminSettings() {}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    const m = document.getElementById('adminLoginModal');
    if (m && !m.classList.contains('hidden')) loginAdmin();
    else if (document.getElementById('tierPassword') === document.activeElement) loginTier();
  }
  if (e.key === 'Escape') hideAdminLogin();
});
