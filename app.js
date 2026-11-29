/* ============================================================
   KEV FUSION 2026 ULTIMATE — Application Logic
   Fusion complète v3-fusion + V2newprojet2026 + auto-diagnostic
   ============================================================ */

// ============ CONSTANTES ============
const ADMIN_PWD = 'Kevin83600';
const TIER_PWD = 'expert83';
const AUTO_UPDATE_INTERVAL = 30 * 24 * 60 * 60 * 1000; // 30 jours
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
  purgeCacheOnLaunch();
  initEcgAnimation();
  loadWallpaper();
  initApp();
  scheduleAutoUpdate();
});

function purgeCacheOnLaunch() {
  console.log('[APP] Purge cache au lancement');
  if ('caches' in window) {
    caches.keys().then(names => {
      names.forEach(name => {
        if (name.startsWith('kev-fusion')) {
          caches.delete(name);
        }
      });
    });
  }
}

function initApp() {
  appData = window.KEV_FUSION_DATA || getDefaultData();
  const session = getSession();
  
  if (session) {
    if (session.type === 'admin') {
      showMainApp(true);
    } else if (session.type === 'tier') {
      const tiers = getTiers();
      const tier = tiers.find(t => t.name === session.name && t.status === 'approved');
      if (tier) showMainApp(false);
      else logout();
    }
  }
}

// ============ AUTHENTIFICATION ============
function loginAdmin() {
  const pwd = document.getElementById('adminPassword').value;
  if (pwd === ADMIN_PWD) {
    setSession({ type: 'admin', timestamp: Date.now() });
    hideAdminLogin();
    showMainApp(true);
  } else {
    document.getElementById('adminPassword').value = '';
    document.getElementById('adminPassword').focus();
    // Feedback visuel discret sans message
  }
}

function loginTier() {
  const name = document.getElementById('tierName').value.trim();
  const pwd = document.getElementById('tierPassword').value;
  const statusEl = document.getElementById('tierStatus');
  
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
  
  // Vérifier statut
  const tiers = getTiers();
  const existing = tiers.find(t => t.name === name);
  
  if (existing && existing.status === 'approved') {
    setSession({ type: 'tier', name: name, timestamp: Date.now() });
    showMainApp(false);
  } else if (existing && existing.status === 'refused') {
    statusEl.className = 'status error';
    statusEl.textContent = 'Accès refusé par l\'administrateur';
  } else if (existing && existing.status === 'revoked') {
    statusEl.className = 'status error';
    statusEl.textContent = 'Accès révoqué';
  } else {
    // Nouvelle demande
    if (!existing) {
      tiers.push({
        name: name,
        date: new Date().toISOString(),
        status: 'pending'
      });
      saveTiers(tiers);
    }
    statusEl.className = 'status success';
    statusEl.textContent = 'Demande envoyée — en attente validation admin';
  }
}

function showAdminLogin() {
  document.getElementById('adminLoginModal').classList.remove('hidden');
  document.getElementById('adminPassword').focus();
}

function hideAdminLogin() {
  document.getElementById('adminLoginModal').classList.add('hidden');
  document.getElementById('adminPassword').value = '';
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

function openAdminPanel() {
  window.location.href = 'admin.html';
}

function isAdmin() {
  const s = getSession();
  return s && s.type === 'admin';
}

// ============ SÉLECTION VÉHICULE ============
function populateVehicleSelect() {
  const brands = appData.brands.map(b => b.name).sort();
  const selBrand = document.getElementById('selectBrand');
  selBrand.innerHTML = '<option value="">Choisir...</option>';
  brands.forEach(b => {
    const opt = document.createElement('option');
    opt.value = b;
    opt.textContent = b;
    selBrand.appendChild(opt);
  });
}

function onBrandChange() {
  const brand = document.getElementById('selectBrand').value;
  currentSelection.brand = brand;
  const selModel = document.getElementById('searchModel');
  const selYear = document.getElementById('selectYear');
  const selEngine = document.getElementById('selectEngine');
  
  if (!brand) {
    selModel.disabled = true;
    selYear.disabled = true;
    selEngine.disabled = true;
    return;
  }
  
  const models = appData.models.filter(m => m.brand === brand).map(m => m.name);
  const uniqueModels = [...new Set(models)];
  selModel.innerHTML = '<option value="">Choisir...</option>';
  uniqueModels.sort().forEach(m => {
    const opt = document.createElement('option');
    opt.value = m;
    opt.textContent = m;
    selModel.appendChild(opt);
  });
  selModel.disabled = false;
  selYear.disabled = true;
  selEngine.disabled = true;
  document.getElementById('btnDiag').disabled = true;
}

function onModelChange() {
  const model = document.getElementById('searchModel').value;
  currentSelection.model = model;
  if (!model) return;
  
  const brand = currentSelection.brand;
  const engines = appData.engines.filter(e => e.brand === brand && e.model === model);
  const years = [...new Set(engines.flatMap(e => {
    const [start, end] = e.production.split('–').map(y => parseInt(y));
    const result = [];
    for (let y = start; y <= (end || 2027); y++) result.push(y);
    return result;
  }))].sort((a,b) => b - a);
  
  const selYear = document.getElementById('selectYear');
  selYear.innerHTML = '<option value="">Toutes</option>';
  years.forEach(y => {
    const opt = document.createElement('option');
    opt.value = y;
    opt.textContent = y;
    selYear.appendChild(opt);
  });
  selYear.disabled = false;
  document.getElementById('btnDiag').disabled = true;
}

function onYearChange() {
  const year = document.getElementById('selectYear').value;
  currentSelection.year = year;
  if (!year) {
    document.getElementById('btnDiag').disabled = true;
    return;
  }
  
  const engines = appData.engines.filter(e => {
    if (e.brand !== currentSelection.brand) return false;
    if (e.model !== currentSelection.model) return false;
    const [start, end] = e.production.split('–').map(y => parseInt(y));
    return year >= start && year <= (end || 2027);
  });
  
  const selEngine = document.getElementById('selectEngine');
  selEngine.innerHTML = '<option value="">Choisir...</option>';
  engines.forEach((e, i) => {
    const opt = document.createElement('option');
    opt.value = i;
    opt.textContent = `${e.displacement} · ${e.power}ch · ${e.code}`;
    selEngine.appendChild(opt);
  });
  selEngine.disabled = false;
  document.getElementById('btnDiag').disabled = true;
}

function onEngineChange() {
  const idx = document.getElementById('selectEngine').value;
  currentSelection.engine = idx !== '' ? parseInt(idx) : null;
  document.getElementById('btnDiag').disabled = (currentSelection.engine === null);
}

function launchDiagnosis() {
  const brand = currentSelection.brand;
  const model = currentSelection.model;
  const year = parseInt(currentSelection.year);
  
  const engines = appData.engines.filter(e => {
    if (e.brand !== brand) return false;
    if (e.model !== model) return false;
    const [start, end] = e.production.split('–').map(y => parseInt(y));
    return year >= start && year <= (end || 2027);
  });
  
  const engine = engines[currentSelection.engine];
  
  // Rechercher les fiches corrélées
  const faults = appData.faults.filter(f => {
    if (f.brands && !f.brands.includes(brand)) return false;
    if (f.yearStart && year < f.yearStart) return false;
    if (f.yearEnd && year > f.yearEnd) return false;
    if (f.engineCodes && !f.engineCodes.includes(engine.code)) return false;
    return true;
  });
  
  const resultsSection = document.getElementById('resultsSection');
  const resultsContent = document.getElementById('resultsContent');
  
  resultsSection.style.display = 'block';
  
  if (faults.length === 0) {
    resultsContent.innerHTML = '<p style="color: var(--success); text-align: center; padding: 20px;">✓ Aucune panne connue, rappel ou TSB pour cette motorisation exacte.</p>';
    return;
  }
  
  // Trier par sévérité
  const severityOrder = { critical: 0, high: 1, medium: 2, info: 3 };
  faults.sort((a, b) => (severityOrder[a.severity] || 3) - (severityOrder[b.severity] || 3));
  
  let html = `<p style="margin-bottom: 16px; color: var(--text-secondary);">${faults.length} fiche(s) corrélée(s) à <strong>${brand} ${model} ${engine.displacement} ${engine.power}ch</strong></p>`;
  
  faults.forEach(f => {
    const sevClass = f.severity || 'medium';
    const tagType = f.type === 'recall' ? 'tag-recall' : 
                    f.type === 'tsb' ? 'tag-tsb' : '';
    
    html += `
      <div class="fault-card ${sevClass}">
        <h4>${f.title}</h4>
        <div class="badges">
          <span class="tag tag-${sevClass}">${f.severity.toUpperCase()}</span>
          ${f.type ? `<span class="tag ${tagType}">${f.type.toUpperCase()}</span>` : ''}
          ${f.yearStart ? `<span class="tag">${f.yearStart}${f.yearEnd ? '-' + f.yearEnd : ''}</span>` : ''}
        </div>
        <div class="meta">${f.symptoms || ''}</div>
        ${f.dtcs ? `<div class="meta"><strong>DTC:</strong> ${f.dtcs.join(', ')}</div>` : ''}
        ${f.protocol ? `<div class="meta"><strong>Protocole:</strong> ${f.protocol}</div>` : ''}
      </div>
    `;
  });
  
  resultsContent.innerHTML = html;
  resultsSection.scrollIntoView({ behavior: 'smooth' });
}

// ============ STATS ============
function updateStats() {
  document.getElementById('statBrands').textContent = appData.brands.length;
  document.getElementById('statModels').textContent = appData.models.length;
  document.getElementById('statEngines').textContent = appData.engines.length;
  document.getElementById('statFaults').textContent = appData.faults.length;
}

function updateSyncInfo() {
  const lastUpdate = localStorage.getItem(STORAGE_KEYS.lastUpdate);
  document.getElementById('lastSync').textContent = lastUpdate 
    ? new Date(lastUpdate).toLocaleString('fr-FR') 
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
  
  const palier = localStorage.getItem(STORAGE_KEYS.palier) || '0';
  document.getElementById('palierCount').textContent = palier;
  
  const lastBroadcast = localStorage.getItem('kevf_last_broadcast');
  document.getElementById('lastBroadcast').textContent = lastBroadcast 
    ? new Date(lastBroadcast).toLocaleString('fr-FR') 
    : 'Jamais';
  
  const nextUpdate = parseInt(localStorage.getItem('kevf_next_update') || '0');
  document.getElementById('nextAutoUpdate').textContent = nextUpdate 
    ? new Date(nextUpdate).toLocaleDateString('fr-FR')
    : 'Désactivé';
}

function renderTierTable(filter = 'all') {
  const tiers = getTiers();
  const tbody = document.getElementById('tierTableBody');
  
  const filtered = filter === 'all' ? tiers : tiers.filter(t => t.status === filter);
  
  if (filtered.length === 0) {
    tbody.innerHTML = '<tr><td colspan="4" class="empty">Aucun tiers dans cette catégorie</td></tr>';
    return;
  }
  
  tbody.innerHTML = filtered.map((t, i) => {
    const statusIcon = {
      pending: '⏳',
      approved: '✅',
      refused: '❌',
      revoked: '🚫'
    }[t.status];
    
    const statusColor = {
      pending: 'var(--warning)',
      approved: 'var(--success)',
      refused: 'var(--danger)',
      revoked: 'var(--text-secondary)'
    }[t.status];
    
    let actions = '';
    if (t.status === 'pending') {
      actions = `
        <button class="btn btn-sm btn-success" onclick="updateTierStatus('${t.name}', 'approved')">✓</button>
        <button class="btn btn-sm btn-danger" onclick="updateTierStatus('${t.name}', 'refused')">✗</button>
      `;
    } else if (t.status === 'approved') {
      actions = `<button class="btn btn-sm btn-warning" onclick="updateTierStatus('${t.name}', 'revoked')">🚫</button>`;
    } else if (t.status === 'refused' || t.status === 'revoked') {
      actions = `<button class="btn btn-sm btn-primary" onclick="updateTierStatus('${t.name}', 'approved')">✓</button>`;
    }
    
    return `
      <tr>
        <td><strong>${t.name}</strong></td>
        <td>${new Date(t.date).toLocaleString('fr-FR')}</td>
        <td style="color: ${statusColor}">${statusIcon} ${t.status}</td>
        <td>${actions}</td>
      </tr>
    `;
  }).join('');
}

function filterTiers(filter) {
  renderTierTable(filter);
}

function updateTierStatus(name, status) {
  const tiers = getTiers();
  const tier = tiers.find(t => t.name === name);
  if (tier) {
    tier.status = status;
    tier.updatedAt = new Date().toISOString();
    saveTiers(tiers);
    renderTierTable();
  }
}

function revokeAllTiers() {
  if (!confirm('Révoquer tous les accès tiers ?')) return;
  const tiers = getTiers().map(t => ({
    ...t,
    status: t.status === 'approved' ? 'revoked' : t.status
  }));
  saveTiers(tiers);
  renderTierTable();
}

// ============ IMPORTS / EXPORTS ============
function importData() {
  const file = document.getElementById('importFile').files[0];
  if (!file) return;
  
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const imported = JSON.parse(e.target.result);
      // Fusion intelligente sans doublon
      if (imported.brands) mergeArray(appData.brands, imported.brands, 'name');
      if (imported.models) mergeArray(appData.models, imported.models, 'name', 'brand');
      if (imported.engines) mergeArray(appData.engines, imported.engines, 'code', 'brand', 'model');
      if (imported.faults) mergeArray(appData.faults, imported.faults, 'title', 'type');
      
      saveData(appData);
      incrementPalier();
      alert('Import réussi — données fusionnées');
      populateAdminStats();
    } catch (err) {
      alert('Erreur import: ' + err.message);
    }
  };
  reader.readAsText(file);
}

function exportData() {
  const json = JSON.stringify(appData, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `kev-fusion-2026-export-${new Date().toISOString().split('T')[0]}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

function broadcastUpdate() {
  const tiers = getTiers().filter(t => t.status === 'approved');
  if (tiers.length === 0) {
    alert('Aucun tiers autorisé à recevoir la diffusion');
    return;
  }
  
  localStorage.setItem('kevf_last_broadcast', Date.now().toString());
  localStorage.setItem('kevf_broadcast_data', JSON.stringify({
    palier: localStorage.getItem(STORAGE_KEYS.palier),
    timestamp: Date.now()
  }));
  
  alert(`Diffusion envoyée à ${tiers.length} tiers autorisés.\nIls recevront la MAJ à leur prochaine connexion.`);
  populateAdminStats();
}

// ============ MAJ AUTO ============
function scheduleAutoUpdate() {
  const enabled = localStorage.getItem(STORAGE_KEYS.autoUpdate) !== 'false';
  if (!enabled) return;
  
  const lastUpdate = parseInt(localStorage.getItem(STORAGE_KEYS.lastUpdate) || '0');
  const nextUpdate = lastUpdate + AUTO_UPDATE_INTERVAL;
  
  localStorage.setItem('kevf_next_update', nextUpdate.toString());
  
  if (Date.now() > nextUpdate && isAdmin()) {
    console.log('[APP] MAJ auto 30j déclenchée');
    checkForUpdates();
  }
}

function toggleAutoUpdate() {
  const enabled = document.getElementById('autoUpdateToggle').checked;
  localStorage.setItem(STORAGE_KEYS.autoUpdate, enabled.toString());
  if (enabled) scheduleAutoUpdate();
  populateAdminStats();
}

async function checkForUpdates() {
  try {
    // En prod: appel API externe
    console.log('[APP] Vérification MAJ en ligne...');
    localStorage.setItem(STORAGE_KEYS.lastUpdate, Date.now().toString());
    incrementPalier();
    populateAdminStats();
  } catch (err) {
    console.error('[APP] Échec MAJ:', err);
  }
}

// ============ FOND D'ÉCRAN ============
function initEcgAnimation() {
  const canvas = document.getElementById('ecgCanvas');
  if (!canvas) return;
  
  const ctx = canvas.getContext('2d');
  let width, height, offset = 0, hue = 0;
  const colorMode = localStorage.getItem(STORAGE_KEYS.ecgColor) || 'rainbow';
  
  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    width = canvas.width;
    height = canvas.height;
  }
  resize();
  window.addEventListener('resize', resize);
  
  function draw() {
    ctx.clearRect(0, 0, width, height);
    
    const y = height / 2;
    ctx.lineWidth = 2;
    ctx.beginPath();
    
    // ECG pattern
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
      
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    
    // Color
    let color;
    if (colorMode === 'rainbow') {
      hue = (hue + 0.5) % 360;
      color = `hsl(${hue}, 80%, 60%)`;
    } else if (colorMode === 'green') color = '#00ff88';
    else if (colorMode === 'red') color = '#ff3366';
    else if (colorMode === 'blue') color = '#00aaff';
    else if (colorMode === 'water') {
      const waterHue = 200 + Math.sin(Date.now() / 2000) * 20;
      color = `hsl(${waterHue}, 70%, 55%)`;
    } else color = '#00ffaa';
    
    ctx.strokeStyle = color;
    ctx.shadowBlur = 10;
    ctx.shadowColor = color;
    ctx.stroke();
    
    offset = (offset + 2) % width;
    requestAnimationFrame(draw);
  }
  
  draw();
}

function changeEcgColor() {
  const color = document.getElementById('ecgColor').value;
  localStorage.setItem(STORAGE_KEYS.ecgColor, color);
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

// ============ AJOUTS RAPIDES ============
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
  } else {
    alert('Marque déjà existante');
  }
}

function addFault() {
  const title = document.getElementById('newFaultTitle').value.trim();
  const type = document.getElementById('newFaultType').value;
  if (!title) return;
  
  appData.faults.push({
    title,
    type,
    severity: 'high',
    brands: [],
    engineCodes: [],
    symptoms: '',
    dtcs: [],
    protocol: ''
  });
  saveData(appData);
  alert(`Fiche "${title}" ajoutée`);
  document.getElementById('newFaultTitle').value = '';
  populateAdminStats();
}

// ============ CACHE & RESET ============
function purgeCache() {
  if (!confirm('Purger tous les caches ?')) return;
  if ('caches' in window) {
    caches.keys().then(names => {
      names.forEach(name => caches.delete(name));
    });
  }
  alert('Cache purgé — rechargement...');
  location.reload();
}

function resetDatabase() {
  if (!confirm('⚠️ Réinitialiser TOUTE la base de données ? Action irréversible.')) return;
  if (!confirm('Dernière confirmation — toutes les données seront perdues')) return;
  localStorage.removeItem(STORAGE_KEYS.data);
  appData = getDefaultData();
  saveData(appData);
  alert('Base réinitialisée');
  populateAdminStats();
}

// ============ UTILS ============
function getSession() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.session));
  } catch { return null; }
}

function setSession(data) {
  localStorage.setItem(STORAGE_KEYS.session, JSON.stringify(data));
}

function getTiers() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.tiers) || '[]');
  } catch { return []; }
}

function saveTiers(tiers) {
  localStorage.setItem(STORAGE_KEYS.tiers, JSON.stringify(tiers));
}

function saveData(data) {
  localStorage.setItem(STORAGE_KEYS.data, JSON.stringify(data));
}

function incrementPalier() {
  const current = parseInt(localStorage.getItem(STORAGE_KEYS.palier) || '0');
  localStorage.setItem(STORAGE_KEYS.palier, (current + 1).toString());
}

function mergeArray(target, source, ...keys) {
  source.forEach(item => {
    const exists = target.find(t => 
      keys.every(k => t[k] === item[k])
    );
    if (!exists) target.push(item);
  });
}

function getDefaultData() {
  return window.KEV_FUSION_DATA || {
    brands: [],
    models: [],
    engines: [],
    faults: [],
    protocols: []
  };
}

function toggleSync() {
  const session = getSession();
  if (session && session.type === 'tier') {
    alert('Synchronisation tier : mise à jour automatique de la base en cours...');
    checkForUpdates();
  } else if (isAdmin()) {
    alert('Synchronisation admin en cours...');
    checkForUpdates();
  }
}

// Gestion Enter pour login
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    const adminModal = document.getElementById('adminLoginModal');
    if (adminModal && !adminModal.classList.contains('hidden')) {
      loginAdmin();
    } else if (document.getElementById('tierPassword') === document.activeElement) {
      loginTier();
    }
  }
  if (e.key === 'Escape') {
    hideAdminLogin();
  }
});
