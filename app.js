/* ============================================================
   KEV FUSION 2026 ULTIMATE — Application Logic
   Corrélation renforcée : Marque → Modèle → Année → Motorisation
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
  ecgColor: 'kevf_ecg_color'
};

let appData = null;
let currentSelection = { brand: null, model: null, year: null, engine: null };

// ============ INITIALISATION ============
document.addEventListener('DOMContentLoaded', () => {
  purgeAllOnLaunch();
  initEcgAnimation();
  loadWallpaper();
  initApp();
  scheduleAutoUpdate();
});

function purgeAllOnLaunch() {
  console.log('[APP] Purge complète au lancement');
  
  // 1. Vider TOUS les champs mot de passe
  ['adminPassword', 'tierPassword', 'tierName'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.value = '';
      el.setAttribute('value', '');
      el.placeholder = '';
      el.defaultValue = '';
    }
  });
  
  // 2. Purger caches
  if ('caches' in window) {
    caches.keys().then(names => {
      names.forEach(name => {
        if (name.startsWith('kev-fusion')) caches.delete(name);
      });
    });
  }
  
  // 3. Nettoyer sessionStorage
  try { sessionStorage.clear(); } catch(e) {}
  
  // 4. Supprimer données temporaires
  localStorage.removeItem('kevf_temp_pwd');
}

function initApp() {
  appData = window.KEV_FUSION_DATA || getDefaultData();
  const session = getSession();
  
  if (session) {
    if (session.type === 'admin') showMainApp(true);
    else if (session.type === 'tier') {
      const tier = getTiers().find(t => t.name === session.name && t.status === 'approved');
      if (tier) showMainApp(false);
      else logout();
    }
  }
}

// ============ AUTHENTIFICATION SÉCURISÉE ============
function loginAdmin() {
  const pwdField = document.getElementById('adminPassword');
  const pwd = pwdField.value;
  
  // Vider IMMÉDIATEMENT
  pwdField.value = '';
  pwdField.setAttribute('value', '');
  
  if (pwd === ADMIN_PWD) {
    setSession({ type: 'admin', timestamp: Date.now() });
    hideAdminLogin();
    showMainApp(true);
  } else {
    pwdField.classList.add('shake');
    setTimeout(() => pwdField.classList.remove('shake'), 400);
    pwdField.focus();
  }
}

function loginTier() {
  const nameField = document.getElementById('tierName');
  const pwdField = document.getElementById('tierPassword');
  const name = nameField.value.trim();
  const pwd = pwdField.value;
  const statusEl = document.getElementById('tierStatus');
  
  pwdField.value = '';
  pwdField.setAttribute('value', '');
  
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
    setSession({ type: 'tier', name: name, timestamp: Date.now() });
    showMainApp(false);
  } else if (existing && existing.status === 'refused') {
    statusEl.className = 'status error';
    statusEl.textContent = 'Accès refusé';
  } else if (existing && existing.status === 'revoked') {
    statusEl.className = 'status error';
    statusEl.textContent = 'Accès révoqué';
  } else {
    if (!existing) {
      tiers.push({ name, date: new Date().toISOString(), status: 'pending' });
      saveTiers(tiers);
    }
    statusEl.className = 'status success';
    statusEl.textContent = 'Demande envoyée — attente validation admin';
  }
}

function showAdminLogin() {
  document.getElementById('adminLoginModal').classList.remove('hidden');
  const pwd = document.getElementById('adminPassword');
  pwd.value = '';
  pwd.focus();
}

function hideAdminLogin() {
  document.getElementById('adminLoginModal').classList.add('hidden');
  const pwd = document.getElementById('adminPassword');
  if (pwd) { pwd.value = ''; pwd.setAttribute('value', ''); }
}

function showMainApp(isAdmin) {
  document.getElementById('loginScreen').classList.remove('active');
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
  updateSyncInfo();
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

// ============ SÉLECTION VÉHICULE CORRÉLÉE ============
function populateVehicleSelect() {
  const brands = [...new Set(appData.brands.map(b => b.name))].sort();
  const selBrand = document.getElementById('selectBrand');
  selBrand.innerHTML = '<option value="">Choisir...</option>';
  brands.forEach(b => {
    const opt = document.createElement('option');
    opt.value = b; opt.textContent = b;
    selBrand.appendChild(opt);
  });
}

function onBrandChange() {
  const brand = document.getElementById('selectBrand').value;
  currentSelection.brand = brand;
  resetDownstream('model');
  
  if (!brand) return;
  
  // Modèles = tous les modèles associés à la marque via les motorisations
  const models = [...new Set(
    appData.engines.filter(e => e.brand === brand).map(e => e.model)
  )].sort();
  
  const selModel = document.getElementById('searchModel');
  selModel.innerHTML = '<option value="">Choisir...</option>';
  models.forEach(m => {
    const opt = document.createElement('option');
    opt.value = m; opt.textContent = m;
    selModel.appendChild(opt);
  });
  selModel.disabled = false;
}

function onModelChange() {
  const model = document.getElementById('searchModel').value;
  currentSelection.model = model;
  resetDownstream('year');
  
  if (!model) return;
  
  // Années = plage de production de toutes les motorisations du modèle
  const engines = appData.engines.filter(e => e.brand === currentSelection.brand && e.model === model);
  const yearsSet = new Set();
  
  engines.forEach(e => {
    const [start, end] = e.production.split('–').map(y => parseInt(y));
    const endYear = end || 2027;
    for (let y = start; y <= endYear; y++) yearsSet.add(y);
  });
  
  const years = [...yearsSet].sort((a, b) => b - a);
  const selYear = document.getElementById('selectYear');
  selYear.innerHTML = '<option value="">Toutes les années</option>';
  years.forEach(y => {
    const opt = document.createElement('option');
    opt.value = y; opt.textContent = y;
    selYear.appendChild(opt);
  });
  selYear.disabled = false;
  
  // Afficher immédiatement les motorisations (sans année)
  updateEngineList();
}

function onYearChange() {
  const year = document.getElementById('selectYear').value;
  currentSelection.year = year || null;
  resetDownstream('engine');
  updateEngineList();
}

function updateEngineList() {
  const selEngine = document.getElementById('selectEngine');
  selEngine.innerHTML = '<option value="">Choisir une motorisation...</option>';
  
  let engines = appData.engines.filter(e => 
    e.brand === currentSelection.brand && e.model === currentSelection.model
  );
  
  // Filtrer par année si sélectionnée
  if (currentSelection.year) {
    const y = parseInt(currentSelection.year);
    engines = engines.filter(e => {
      const [start, end] = e.production.split('–').map(v => parseInt(v));
      return y >= start && y <= (end || 2027);
    });
  }
  
  // Trier par puissance décroissante
  engines.sort((a, b) => b.power - a.power);
  
  engines.forEach((e, i) => {
    const opt = document.createElement('option');
    opt.value = i;
    opt.textContent = `${e.displacement} · ${e.power} ch (${e.kW} kW) · ${e.energy}`;
    selEngine.appendChild(opt);
  });
  
  selEngine.disabled = engines.length === 0;
  document.getElementById('btnDiag').disabled = true;
  document.getElementById('engineDetails').classList.add('hidden');
  
  // Stocker la liste pour référence
  selEngine._engines = engines;
}

function onEngineChange() {
  const selEngine = document.getElementById('selectEngine');
  const idx = selEngine.value;
  
  if (idx === '') {
    currentSelection.engine = null;
    document.getElementById('btnDiag').disabled = true;
    document.getElementById('engineDetails').classList.add('hidden');
    return;
  }
  
  currentSelection.engine = parseInt(idx);
  const engine = selEngine._engines[currentSelection.engine];
  
  // Afficher détails
  document.getElementById('infoCapacity').textContent = `${engine.capacity} ${engine.capacity > 100 ? 'cm³' : 'kWh'}`;
  document.getElementById('infoCode').textContent = engine.code;
  document.getElementById('infoEnergy').textContent = engine.energy;
  document.getElementById('infoProduction').textContent = engine.production;
  document.getElementById('engineDetails').classList.remove('hidden');
  
  document.getElementById('btnDiag').disabled = false;
}

function resetDownstream(level) {
  const levels = ['model', 'year', 'engine'];
  const startIdx = levels.indexOf(level) + 1;
  
  if (startIdx <= 1) {
    const selYear = document.getElementById('selectYear');
    selYear.innerHTML = '<option value="">Toutes les années</option>';
    selYear.disabled = true;
    currentSelection.year = null;
  }
  if (startIdx <= 2) {
    const selEngine = document.getElementById('selectEngine');
    selEngine.innerHTML = '<option value="">Choisir...</option>';
    selEngine.disabled = true;
    currentSelection.engine = null;
    document.getElementById('btnDiag').disabled = true;
    document.getElementById('engineDetails').classList.add('hidden');
  }
}

function launchDiagnosis() {
  const brand = currentSelection.brand;
  const model = currentSelection.model;
  const engine = document.getElementById('selectEngine')._engines[currentSelection.engine];
  
  // Recherche corrélée stricte
  const faults = appData.faults.filter(f => {
    // Filtre marque
    if (f.brands && f.brands.length > 0 && !f.brands.includes(brand)) return false;
    // Filtre modèle
    if (f.models && f.models.length > 0 && !f.models.includes(model)) return false;
    // Filtre code moteur
    if (f.engineCodes && f.engineCodes.length > 0 && !f.engineCodes.includes(engine.code)) return false;
    // Filtre énergie
    if (f.energy && f.energy !== engine.energy) return false;
    // Filtre année
    if (currentSelection.year) {
      const y = parseInt(currentSelection.year);
      if (f.yearStart && y < f.yearStart) return false;
      if (f.yearEnd && y > f.yearEnd) return false;
    }
    return true;
  });
  
  const resultsSection = document.getElementById('resultsSection');
  const resultsContent = document.getElementById('resultsContent');
  resultsSection.style.display = 'block';
  
  if (faults.length === 0) {
    resultsContent.innerHTML = `
      <div style="text-align: center; padding: 20px;">
        <p style="color: var(--success); font-size: 18px;">✓ Aucune panne connue, rappel ou TSB</p>
        <p style="color: var(--text-secondary);">pour ${brand} ${model} ${engine.displacement} ${engine.power}ch</p>
      </div>`;
    return;
  }
  
  const severityOrder = { critical: 0, high: 1, medium: 2, info: 3 };
  faults.sort((a, b) => (severityOrder[a.severity] || 3) - (severityOrder[b.severity] || 3));
  
  let html = `<p style="margin-bottom: 16px; color: var(--text-secondary);">
    <strong>${faults.length}</strong> fiche(s) corrélée(s) à <strong>${brand} ${model} ${engine.displacement} ${engine.power}ch</strong>
    ${currentSelection.year ? ` (année ${currentSelection.year})` : ''}
  </p>`;
  
  faults.forEach(f => {
    const sevClass = f.severity || 'medium';
    html += `
      <div class="fault-card ${sevClass}">
        <h4>${f.title}</h4>
        <div class="badges">
          <span class="tag tag-${sevClass}">${(f.severity || 'info').toUpperCase()}</span>
          ${f.type ? `<span class="tag tag-${f.type}">${f.type.toUpperCase()}</span>` : ''}
          ${f.yearStart ? `<span class="tag">${f.yearStart}${f.yearEnd ? '-' + f.yearEnd : ''}</span>` : ''}
        </div>
        ${f.symptoms ? `<div class="meta"><strong>Symptômes:</strong> ${f.symptoms}</div>` : ''}
        ${f.dtcs && f.dtcs.length ? `<div class="meta"><strong>DTC:</strong> ${f.dtcs.join(', ')}</div>` : ''}
        ${f.protocol ? `<div class="meta"><strong>Protocole:</strong> ${f.protocol}</div>` : ''}
      </div>
    `;
  });
  
  resultsContent.innerHTML = html;
  resultsSection.scrollIntoView({ behavior: 'smooth' });
}

// ============ STATS & SYNC ============
function updateStats() {
  document.getElementById('statBrands').textContent = appData.brands.length;
  document.getElementById('statModels').textContent = appData.models.length;
  document.getElementById('statEngines').textContent = appData.engines.length;
  document.getElementById('statFaults').textContent = appData.faults.length;
}

function updateSyncInfo() {
  const lastUpdate = localStorage.getItem(STORAGE_KEYS.lastUpdate);
  document.getElementById('lastSync').textContent = lastUpdate 
    ? new Date(parseInt(lastUpdate)).toLocaleString('fr-FR') 
    : 'Base embarquée';
}

// ============ ADMIN PANEL ============
function initAdminPanel() {
  populateAdminStats();
  renderTierTable();
  loadAdminSettings();
}

function populateAdminStats() {
  document.getElementById('adminStatBrands').textContent = appData.brands.length;
  document.getElementById('adminStatModels').textContent = appData.models.length;
  document.getElementById('adminStatEngines').textContent = appData.engines.length;
  document.getElementById('adminStatFaults').textContent = appData.faults.length;
  document.getElementById('palierCount').textContent = localStorage.getItem(STORAGE_KEYS.palier) || '0';
  
  const lb = localStorage.getItem('kevf_last_broadcast');
  document.getElementById('lastBroadcast').textContent = lb ? new Date(parseInt(lb)).toLocaleString('fr-FR') : 'Jamais';
  
  const nu = parseInt(localStorage.getItem('kevf_next_update') || '0');
  document.getElementById('nextAutoUpdate').textContent = nu ? new Date(nu).toLocaleDateString('fr-FR') : 'Désactivé';
}

function renderTierTable(filter = 'all') {
  const tiers = getTiers();
  const tbody = document.getElementById('tierTableBody');
  const filtered = filter === 'all' ? tiers : tiers.filter(t => t.status === filter);
  
  if (filtered.length === 0) {
    tbody.innerHTML = '<tr><td colspan="4" class="empty">Aucun tiers</td></tr>';
    return;
  }
  
  tbody.innerHTML = filtered.map(t => {
    const icon = { pending: '⏳', approved: '✅', refused: '❌', revoked: '🚫' }[t.status];
    const color = { pending: 'var(--warning)', approved: 'var(--success)', refused: 'var(--danger)', revoked: 'var(--text-secondary)' }[t.status];
    let actions = '';
    if (t.status === 'pending') actions = `<button class="btn btn-sm btn-success" onclick="updateTierStatus('${t.name}', 'approved')">✓</button><button class="btn btn-sm btn-danger" onclick="updateTierStatus('${t.name}', 'refused')">✗</button>`;
    else if (t.status === 'approved') actions = `<button class="btn btn-sm btn-warning" onclick="updateTierStatus('${t.name}', 'revoked')">🚫</button>`;
    else actions = `<button class="btn btn-sm btn-primary" onclick="updateTierStatus('${t.name}', 'approved')">✓</button>`;
    return `<tr><td><strong>${t.name}</strong></td><td>${new Date(t.date).toLocaleString('fr-FR')}</td><td style="color:${color}">${icon} ${t.status}</td><td>${actions}</td></tr>`;
  }).join('');
}

function filterTiers(f) { renderTierTable(f); }

function updateTierStatus(name, status) {
  const tiers = getTiers();
  const t = tiers.find(x => x.name === name);
  if (t) { t.status = status; t.updatedAt = new Date().toISOString(); saveTiers(tiers); renderTierTable(); }
}

function revokeAllTiers() {
  if (!confirm('Révoquer tous les accès ?')) return;
  const tiers = getTiers().map(t => ({ ...t, status: t.status === 'approved' ? 'revoked' : t.status }));
  saveTiers(tiers); renderTierTable();
}

// ============ IMPORTS/EXPORTS ============
function importData() {
  const file = document.getElementById('importFile').files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const imported = JSON.parse(e.target.result);
      if (imported.brands) mergeArray(appData.brands, imported.brands, 'name');
      if (imported.models) mergeArray(appData.models, imported.models, 'name', 'brand');
      if (imported.engines) mergeArray(appData.engines, imported.engines, 'code', 'brand', 'model');
      if (imported.faults) mergeArray(appData.faults, imported.faults, 'title', 'type');
      saveData(appData); incrementPalier();
      alert('Import réussi');
      populateAdminStats();
    } catch (err) { alert('Erreur: ' + err.message); }
  };
  reader.readAsText(file);
}

function exportData() {
  const blob = new Blob([JSON.stringify(appData, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `kev-fusion-export-${new Date().toISOString().split('T')[0]}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

function broadcastUpdate() {
  const tiers = getTiers().filter(t => t.status === 'approved');
  if (tiers.length === 0) { alert('Aucun tiers autorisé'); return; }
  localStorage.setItem('kevf_last_broadcast', Date.now().toString());
  alert(`Diffusion à ${tiers.length} tiers`);
  populateAdminStats();
}

// ============ MAJ AUTO ============
function scheduleAutoUpdate() {
  if (localStorage.getItem(STORAGE_KEYS.autoUpdate) === 'false') return;
  const last = parseInt(localStorage.getItem(STORAGE_KEYS.lastUpdate) || '0');
  const next = last + AUTO_UPDATE_INTERVAL;
  localStorage.setItem('kevf_next_update', next.toString());
}

function toggleAutoUpdate() {
  localStorage.setItem(STORAGE_KEYS.autoUpdate, document.getElementById('autoUpdateToggle').checked.toString());
  populateAdminStats();
}

// ============ FOND ECG ============
function initEcgAnimation() {
  const canvas = document.getElementById('ecgCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let width, height, offset = 0, hue = 0;
  const colorMode = localStorage.getItem(STORAGE_KEYS.ecgColor) || 'rainbow';
  
  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    width = canvas.width; height = canvas.height;
  }
  resize();
  window.addEventListener('resize', resize);
  
  function draw() {
    ctx.clearRect(0, 0, width, height);
    const y = height / 2;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x < width; x += 2) {
      const px = (x + offset) % width;
      const cycle = (px / 200) % 1;
      let yy = y;
      if (cycle > 0.4 && cycle < 0.42) yy = y - 5;
      else if (cycle > 0.45 && cycle < 0.47) yy = y + 20;
      else if (cycle > 0.48 && cycle < 0.5) yy = y - 60;
      else if (cycle > 0.5 && cycle < 0.52) yy = y + 15;
      else if (cycle > 0.55 && cycle < 0.57) yy = y - 3;
      else if (cycle > 0.7 && cycle < 0.75) yy = y - 15;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    let color;
    if (colorMode === 'rainbow') { hue = (hue + 0.5) % 360; color = `hsl(${hue}, 80%, 60%)`; }
    else if (colorMode === 'green') color = '#00ff88';
    else if (colorMode === 'red') color = '#ff3366';
    else if (colorMode === 'blue') color = '#00aaff';
    else if (colorMode === 'water') color = `hsl(${200 + Math.sin(Date.now() / 2000) * 20}, 70%, 55%)`;
    else color = '#00ffaa';
    ctx.strokeStyle = color;
    ctx.shadowBlur = 10; ctx.shadowColor = color;
    ctx.stroke();
    offset = (offset + 2) % width;
    requestAnimationFrame(draw);
  }
  draw();
}

function changeEcgColor() {
  localStorage.setItem(STORAGE_KEYS.ecgColor, document.getElementById('ecgColor').value);
  location.reload();
}

function uploadWallpaper() {
  const file = document.getElementById('wpUpload').files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    localStorage.setItem(STORAGE_KEYS.wallpaper, e.target.result);
    document.body.style.setProperty('--wallpaper-url', `url(${e.target.result})`);
    document.body.classList.add('custom-wallpaper');
  };
  reader.readAsDataURL(file);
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
}

// ============ AJOUTS ============
function addBrand() {
  const name = document.getElementById('newBrandName').value.trim();
  if (!name) return;
  if (!appData.brands.find(b => b.name === name)) {
    appData.brands.push({ name, origin: document.getElementById('newBrandOrigin').value });
    saveData(appData);
    alert(`Marque "${name}" ajoutée`);
    document.getElementById('newBrandName').value = '';
    populateAdminStats();
  }
}

function addFault() {
  const title = document.getElementById('newFaultTitle').value.trim();
  if (!title) return;
  appData.faults.push({
    title,
    type: document.getElementById('newFaultType').value,
    severity: 'high', brands: [], engineCodes: [], symptoms: '', dtcs: [], protocol: ''
  });
  saveData(appData);
  alert(`Fiche "${title}" ajoutée`);
  document.getElementById('newFaultTitle').value = '';
  populateAdminStats();
}

// ============ CACHE ============
function purgeCache() {
  if (!confirm('Purger tous les caches ?')) return;
  if ('caches' in window) {
    caches.keys().then(names => names.forEach(n => caches.delete(n)));
  }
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

function loadAdminSettings() {
  const ecgSel = document.getElementById('ecgColor');
  if (ecgSel) ecgSel.value = localStorage.getItem(STORAGE_KEYS.ecgColor) || 'rainbow';
  const autoToggle = document.getElementById('autoUpdateToggle');
  if (autoToggle) autoToggle.checked = localStorage.getItem(STORAGE_KEYS.autoUpdate) !== 'false';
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
function mergeArray(target, source, ...keys) {
  source.forEach(item => {
    if (!target.find(t => keys.every(k => t[k] === item[k]))) target.push(item);
  });
}
function getDefaultData() {
  return window.KEV_FUSION_DATA || { brands: [], models: [], engines: [], faults: [], protocols: {} };
}
function toggleSync() {
  alert('Synchronisation en cours...');
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    const adminModal = document.getElementById('adminLoginModal');
    if (adminModal && !adminModal.classList.contains('hidden')) loginAdmin();
    else if (document.getElementById('tierPassword') === document.activeElement) loginTier();
  }
  if (e.key === 'Escape') hideAdminLogin();
});
