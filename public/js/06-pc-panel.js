'use strict';

// ============ PANEL STATUS PC ============
const pcToggle = $('pcToggle'), pcPanel = $('pcPanel'), pcGrid = $('pcGrid');
let pcPollTimer = null;
function setPanelOpen(open){
  pcPanel.classList.toggle('open', open);
  pcToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  pcPanel.setAttribute('aria-hidden', open ? 'false' : 'true');
  clearTimeout(pcPollTimer);
  if (open) refreshPcStatus(true);
}
pcToggle.addEventListener('click', () => setPanelOpen(!pcPanel.classList.contains('open')));
$('pcClose').addEventListener('click', () => setPanelOpen(false));
$('pcRefresh').addEventListener('click', () => refreshPcStatus(true));

async function refreshPcStatus(force){
  if (!pcGrid.firstElementChild || pcGrid.querySelector('.pc-loading')) pcGrid.innerHTML = '<div class="pc-loading">Memuat status...</div>';
  try {
    const r = await getPcStatus(force);
    renderPcGrid(r.pcs, r.stale ? 'Sinyal lemah — status terakhir (' + Math.round((Date.now() - r.t) / 1000) + ' dtk lalu)' : '');
  } catch (err) {
    pcGrid.innerHTML = `<div class="pc-loading">Gagal memuat (${escapeHtml(err.message)}).<br>Periksa koneksi, lalu tekan Refresh.</div>`;
  }
  clearTimeout(pcPollTimer);
  if (pcPanel.classList.contains('open') && !document.hidden) pcPollTimer = setTimeout(() => refreshPcStatus(false), window.SIKLAB_CONFIG.pcPollMs);
}
function renderPcGrid(map, note){
  const all = [];
  for (let i = 1; i <= PC_COUNT; i++) {
    const id = 'PC-' + String(i).padStart(2, '0');
    const row = map.get(id);
    all.push({ id, status: row ? row.status : 'idle', name: row ? row.name : id });
  }
  const order = { active: 0, idle: 1, offline: 2 };
  all.sort((a, b) => (order[a.status] ?? 3) - (order[b.status] ?? 3) || a.id.localeCompare(b.id));
  const label = { active: 'Terpakai', idle: 'Kosong', offline: 'Offline' };
  const n = s => all.filter(p => p.status === s).length;
  pcGrid.innerHTML = (note ? `<div class="pc-note">${escapeHtml(note)}</div>` : '') +
    `<div class="pc-summary-row"><b>${n('idle')}</b> kosong · <b>${n('active')}</b> terpakai · <b>${n('offline')}</b> offline</div>` +
    all.map(pc => `<div class="pc-card"><div class="pc-id">${escapeHtml(pc.name || pc.id)}</div><div class="pc-status-row"><span class="pc-dot ${pc.status}"></span>${label[pc.status] || pc.status}</div></div>`).join('');
}

// ============ HEARTBEAT: satu permintaan untuk semua PC milik sesi ============
let heartbeatTimer = null;
function sendHeartbeat(){
  let sessionId = '';
  try { sessionId = localStorage.getItem('sessionId') || ''; } catch(_){}
  if (!sessionId || navigator.onLine === false) return;
  SikApi.post('/api/visit', { type:'pc_heartbeat', sessionId }, { timeoutMs: 10000, retries: 0 }).catch(() => {});
}
function startHeartbeat(){
  stopHeartbeat();
  heartbeatTimer = setInterval(sendHeartbeat, window.SIKLAB_CONFIG.heartbeatMs);
}
function stopHeartbeat(){ clearInterval(heartbeatTimer); heartbeatTimer = null; }
document.addEventListener('visibilitychange', () => { if (!document.hidden && heartbeatTimer) sendHeartbeat(); });

// ============ TOMBOL ADMIN (satu pintu) ============
adminBtn.addEventListener('click', () => openAdminDashboard());
