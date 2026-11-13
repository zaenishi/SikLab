'use strict';

// ============ PC PANEL ============
const pcToggle = $('pcToggle'), pcPanel = $('pcPanel'), pcGrid = $('pcGrid');
let pcPollTimer = null;
function setPanelOpen(open){
  pcPanel.classList.toggle('open', open);
  pcToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  pcPanel.setAttribute('aria-hidden', open ? 'false' : 'true');
  if (open) refreshPcStatus();
  else clearTimeout(pcPollTimer);
}
pcToggle.addEventListener('click', () => setPanelOpen(!pcPanel.classList.contains('open')));
$('pcClose').addEventListener('click', () => setPanelOpen(false));
$('pcRefresh').addEventListener('click', () => refreshPcStatus());
async function refreshPcStatus(){
  pcGrid.innerHTML = '<div class="pc-loading">Memuat status...</div>';
  try {
    const res = await apiGet('pcStatus');
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || 'API error');
    renderPcGrid(data.pcs || []);
  } catch (err) {
    pcGrid.innerHTML = `<div class="pc-loading">Gagal memuat (${escapeHtml(err.message)}).<br>Periksa koneksi atau setup Apps Script.</div>`;
  }
  clearTimeout(pcPollTimer);
  if (pcPanel.classList.contains('open')) pcPollTimer = setTimeout(refreshPcStatus, 15000);
}
function renderPcGrid(pcs){
  const byId = new Map();
  pcs.forEach(p => byId.set(p.id, p));
  const all = [];
  for (let i = 1; i <= PC_COUNT; i++) {
    const id = 'PC-' + String(i).padStart(2, '0');
    const row = byId.get(id);
    all.push({id, status: row ? row.status : 'idle', name: row && row.name ? row.name : id});
  }
  const order = {active:0, idle:1, offline:2, unknown:3};
  all.sort((a, b) => (order[a.status] ?? 3) - (order[b.status] ?? 3) || a.id.localeCompare(b.id));
  pcGrid.innerHTML = all.map(pc => {
    const st = pc.status || 'unknown';
    const label = st === 'active' ? 'Terpakai' : st === 'idle' ? 'Kosong' : st === 'offline' ? 'Offline' : 'Tak diketahui';
    return `<div class="pc-card"><div class="pc-id">${escapeHtml(pc.name || pc.id)}</div><div class="pc-status-row"><span class="pc-dot ${st}"></span>${label}</div></div>`;
  }).join('');
}

// ============ HEARTBEAT (dukung multi-PC untuk perwakilan) ============
setInterval(() => {
  let sessionId = null, mode = 'individual';
  let pcIds = [];
  try {
    sessionId = localStorage.getItem('sessionId');
    mode = localStorage.getItem('sessionMode') || 'individual';
    if (mode === 'representative') {
      const multi = JSON.parse(localStorage.getItem('sessionPcIds') || '[]');
      if (Array.isArray(multi)) pcIds = multi;
    } else {
      const single = localStorage.getItem('sessionPcId');
      if (single) pcIds = [single];
    }
  } catch(_){}
  if (!sessionId || !pcIds.length) return;
  pcIds.forEach(pcId => {
    apiPost({ type:'pc_heartbeat', pcId, sessionId }).catch(() => {});
  });
}, 30000);

// ============ MENU ============
menuBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  menuPopover.classList.toggle('open');
});
document.addEventListener('click', (e) => {
  if (!menuPopover.contains(e.target) && e.target !== menuBtn) menuPopover.classList.remove('open');
});
menuPopover.addEventListener('click', (e) => {
  const b = e.target.closest('button[data-action]');
  if (!b) return;
  menuPopover.classList.remove('open');
  if (b.dataset.action === 'stats') openStats();
  else if (b.dataset.action === 'admin') openAdminDashboard();
});

// ============ STATS ============
async function openStats(){
  const authed = await ensureAdminSession();
  if (!authed) return;
  statsModal.classList.add('open');
  statsContent.innerHTML = '<div class="pc-loading">Memuat statistik...</div>';
  try {
    const res = await fetch('/api/admin/stats', { credentials:'same-origin', cache:'no-store' });
    if (res.status === 401) {
      statsContent.innerHTML = '<div class="pc-loading">Sesi berakhir. Silakan login ulang.</div>';
      setTimeout(() => { statsModal.classList.remove('open'); requestAdminLogin(openStats); }, 900);
      return;
    }
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || 'Stats error');
    renderStats(data);
  } catch (err) {
    statsContent.innerHTML = `<div class="pc-loading">Gagal memuat (${escapeHtml(err.message)}).<br>Periksa koneksi atau setup Apps Script.</div>`;
  }
}
function renderStats(data){
  if (!data.total) { statsContent.innerHTML = '<div class="pc-loading">Belum ada data kunjungan.<br>Jadilah yang pertama!</div>'; return; }
  let html = `<div class="stats-hero"><div class="big-num" data-count="${data.total}">0</div><div class="small-label">Total Kunjungan</div></div>`;
  html += `<div class="stats-grid"><div class="stats-cell"><div class="k">Siswa Unik</div><div class="v">${data.uniqueStudents}</div></div><div class="stats-cell"><div class="k">Rata-rata / Kelas</div><div class="v">${data.avgPerKelas}</div></div></div>`;
  if (data.topKelas && data.topKelas.length) {
    html += `<div class="stats-section"><h4>Kelas Teraktif</h4>`;
    data.topKelas.forEach((k, i) => {
      const cls = i === 0 ? 'gold' : i === 1 ? 'silver' : i === 2 ? 'bronze' : '';
      html += `<div class="stats-row"><div class="stats-rank ${cls}">${i+1}</div><div class="stats-label">${escapeHtml(k.kelas)}</div><div class="stats-count">${k.count}x</div></div>`;
    });
    html += `</div>`;
  }
  if (data.topStudents && data.topStudents.length) {
    html += `<div class="stats-section"><h4>Siswa Teraktif</h4>`;
    data.topStudents.forEach((s, i) => {
      const cls = i === 0 ? 'gold' : i === 1 ? 'silver' : i === 2 ? 'bronze' : '';
      html += `<div class="stats-row"><div class="stats-rank ${cls}">${i+1}</div><div class="stats-label">${escapeHtml(s.nama)} <span style="color:var(--muted);font-size:10px">(${escapeHtml(s.kelas)})</span></div><div class="stats-count">${s.count}x</div></div>`;
    });
    html += `</div>`;
  }
  if (data.jurusanDist && data.jurusanDist.length) {
    html += `<div class="stats-section"><h4>Distribusi Jurusan</h4>`;
    data.jurusanDist.forEach(j => { html += `<div style="margin-bottom:8px"><div style="display:flex;justify-content:space-between;font-size:12px;font-weight:600"><span>${escapeHtml(j.jurusan)}</span><span>${j.count} (${j.pct}%)</span></div><div class="stats-bar"><div class="stats-bar-fill" style="width:${j.pct}%"></div></div></div>`; });
    html += `</div>`;
  }
  if (data.tujuanDist && data.tujuanDist.length) {
    html += `<div class="stats-section"><h4>Tujuan Terbanyak</h4>`;
    data.tujuanDist.forEach(t => { html += `<div style="margin-bottom:8px"><div style="display:flex;justify-content:space-between;font-size:12px;font-weight:600"><span>${escapeHtml(t.tujuan)}</span><span>${t.count} (${t.pct}%)</span></div><div class="stats-bar"><div class="stats-bar-fill" style="width:${t.pct}%"></div></div></div>`; });
    html += `</div>`;
  }
  statsContent.innerHTML = html;
  const counter = statsContent.querySelector('[data-count]');
  if (counter) {
    const target = +counter.dataset.count;
    const t0 = Date.now(), dur = 1200;
    const tick = () => {
      const t = Math.min((Date.now() - t0) / dur, 1);
      counter.textContent = Math.round(target * (1 - Math.pow(1 - t, 3)));
      if (t < 1) requestAnimationFrame(tick);
    };
    tick();
  }
}