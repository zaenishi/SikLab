'use strict';

// ============================================================
//  PANEL ADMIN (satu tombol): Statistik · Rekap · PC · Spreadsheet · Pengaturan
// ============================================================
let afterLogin = null, loginBusy = false, adminExpiresAt = 0, adminClock = null;
const pinSubmit = $('pinSubmitBtn');

// ---------- panggilan API admin (otomatis minta login ulang jika sesi habis) ----------
async function adminCall(method, path, body, opts){
  try {
    return method === 'GET'
      ? await SikApi.get('/api/admin/' + path, { timeoutMs: 28000, retries: 1, ...opts })
      : await SikApi.post('/api/admin/' + path, body || {}, { timeoutMs: 30000, retries: 0, ...opts });
  } catch (err) {
    if (err.code === 'NO_SESSION' || err.status === 401 && path !== 'login') {
      adminModal.classList.remove('open');
      requestAdminLogin(() => adminModal.classList.add('open'));
      err.silent = true;
    }
    throw err;
  }
}

// ---------- login ----------
async function checkAdminSession(){
  try {
    const d = await SikApi.get('/api/admin/session', { timeoutMs: 8000, retries: 1 });
    adminExpiresAt = Date.now() + (d.expiresIn || 0) * 1000;
    return true;
  } catch (_) { return false; }
}
function requestAdminLogin(cb){
  afterLogin = cb || null;
  pinInput.value = ''; pinError.textContent = '';
  pinModal.classList.add('open');
  setTimeout(() => pinInput.focus(), 200);
}
async function tryLogin(){
  const pin = pinInput.value.trim();
  if (!/^\d{6,12}$/.test(pin)) { pinError.textContent = 'Masukkan PIN admin 6–12 digit.'; return; }
  if (loginBusy) return;
  loginBusy = true; pinSubmit.disabled = true;
  pinError.style.color = 'var(--muted)'; pinError.textContent = 'Memeriksa PIN...';
  try {
    const d = await SikApi.post('/api/admin/login', { pin }, { timeoutMs: 15000, retries: 1 });
    adminExpiresAt = Date.now() + (d.ttl || 1800) * 1000;
    pinModal.classList.remove('open');
    pinInput.value = '';
    const next = afterLogin; afterLogin = null;
    (next || (() => adminModal.classList.add('open')))();
    showToast({ message: 'Autentikasi admin berhasil.', type: 'ok' });
  } catch (err) {
    pinError.style.color = 'var(--err)';
    pinError.textContent = err.message || 'Gagal masuk. Coba lagi.';
    pinInput.select();
  } finally { loginBusy = false; pinSubmit.disabled = false; }
}
pinSubmit.addEventListener('click', tryLogin);
pinInput.addEventListener('keydown', e => { if (e.key === 'Enter') tryLogin(); });

// ---------- buka / tutup ----------
async function openAdminDashboard(){
  adminBtn.disabled = true;
  const ok = await checkAdminSession();
  adminBtn.disabled = false;
  if (!ok) { requestAdminLogin(() => showAdmin()); return; }
  showAdmin();
}
function showAdmin(){
  adminModal.classList.add('open');
  activateTab(document.querySelector('.admin-tab.active')?.dataset.tab || 'stats');
  clearInterval(adminClock);
  adminClock = setInterval(() => {
    const left = Math.max(0, Math.round((adminExpiresAt - Date.now()) / 1000));
    $('adminTimer').textContent = left > 0 ? 'Sesi ' + Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0') : '';
    if (left <= 0 && adminModal.classList.contains('open')) { adminModal.classList.remove('open'); clearInterval(adminClock); showToast({ message: 'Sesi admin berakhir.', type: 'info' }); }
  }, 1000);
}
async function doLogout(){
  try { await SikApi.post('/api/admin/logout', {}, { timeoutMs: 6000 }); } catch (_) {}
  adminModal.classList.remove('open');
  clearInterval(adminClock);
  showToast({ message: 'Admin telah keluar.', type: 'info' });
}
$('adminLogoutBtn').addEventListener('click', doLogout);

// ---------- tab ----------
const tabLoaded = {};
function activateTab(name){
  document.querySelectorAll('.admin-tab').forEach(t => t.classList.toggle('active', t.dataset.tab === name));
  document.querySelectorAll('.admin-content').forEach(c => c.classList.toggle('active', c.dataset.content === name));
  if (name === 'stats') loadStats();
  else if (name === 'pc') loadAdminPcs();
  else if (name === 'rekap' && !tabLoaded.rekap) { initRekapPanel(); tabLoaded.rekap = true; }
}
document.querySelectorAll('.admin-tab').forEach(tab => tab.addEventListener('click', () => activateTab(tab.dataset.tab)));

function setStatus(el, text, kind){
  el.textContent = text;
  el.style.color = kind === 'ok' ? 'var(--ok)' : kind === 'err' ? 'var(--err)' : 'var(--muted)';
}
function errText(err){ return err && err.code === 'NETWORK' ? 'Tidak ada koneksi.' : (err && err.message) || 'Gagal.'; }

// ============================================================
//  STATISTIK
// ============================================================
async function loadStats(){
  statsContent.innerHTML = '<div class="pc-loading">Memuat statistik...</div>';
  try {
    const d = await adminCall('GET', 'stats?days=' + encodeURIComponent($('statsDays').value));
    renderStats(d);
  } catch (err) {
    if (!err.silent) statsContent.innerHTML = `<div class="pc-loading">Gagal memuat (${escapeHtml(errText(err))}).<br>Cek tab Spreadsheet → Cek Koneksi.</div>`;
  }
}
$('statsRefresh').addEventListener('click', loadStats);
$('statsDays').addEventListener('change', loadStats);

function barList(items, labelKey, valueFmt){
  const max = Math.max(1, ...items.map(i => i.count));
  return items.map(i => `<div class="bar-row"><div class="bar-label">${escapeHtml(i[labelKey])}</div><div class="bar-track"><div class="bar-fill" style="width:${Math.round(i.count * 100 / max)}%"></div></div><div class="bar-val">${valueFmt ? valueFmt(i) : i.count}</div></div>`).join('');
}
function renderStats(d){
  if (!d.total) { statsContent.innerHTML = '<div class="pc-loading">Belum ada data kunjungan pada periode ini.</div>'; return; }
  const cell = (k, v) => `<div class="stats-cell"><div class="k">${k}</div><div class="v">${v}</div></div>`;
  const ps = d.pcSummary || {};
  let h = `<div class="stats-hero"><div class="big-num" data-count="${d.total}">0</div><div class="small-label">Total Kunjungan</div></div>`;
  h += `<div class="stats-grid3">${cell('Hari ini', d.today)}${cell('7 hari', d.last7)}${cell('30 hari', d.last30)}${cell('Siswa unik', d.uniqueStudents)}${cell('Sedang aktif', d.active)}${cell('Rata² durasi', (d.avgDurasiMenit || 0) + ' mnt')}</div>`;
  if (ps.idle !== undefined) h += `<div class="stats-section"><h4>Status PC sekarang</h4><div class="pc-summary-row"><b>${ps.idle}</b> kosong · <b>${ps.active}</b> terpakai · <b>${ps.offline}</b> offline</div></div>`;
  if (d.perDay) {
    const max = Math.max(1, ...d.perDay.map(x => x.count));
    h += `<div class="stats-section"><h4>14 hari terakhir</h4><div class="mini-chart">${d.perDay.map(x => `<div class="mc-col" title="${x.date}: ${x.count}"><div class="mc-bar" style="height:${Math.round(x.count * 100 / max)}%"></div><span>${x.date.slice(8)}</span></div>`).join('')}</div></div>`;
  }
  if (d.perHour) {
    const max = Math.max(1, ...d.perHour);
    h += `<div class="stats-section"><h4>Jam tersibuk</h4><div class="mini-chart hours">${d.perHour.map((c, i) => (i < 6 && !c || i > 20 && !c) ? '' : `<div class="mc-col" title="${i}:00 → ${c}"><div class="mc-bar alt" style="height:${Math.round(c * 100 / max)}%"></div><span>${i}</span></div>`).join('')}</div></div>`;
  }
  if (d.topKelas?.length) h += `<div class="stats-section"><h4>Kelas teraktif</h4>${barList(d.topKelas, 'kelas')}</div>`;
  if (d.topStudents?.length) h += `<div class="stats-section"><h4>Siswa teraktif</h4>${d.topStudents.map((s, i) => `<div class="stats-row"><div class="stats-rank ${['gold', 'silver', 'bronze'][i] || ''}">${i + 1}</div><div class="stats-label">${escapeHtml(s.nama)} <span class="muted-sm">(${escapeHtml(s.kelas)})</span></div><div class="stats-count">${s.count}x</div></div>`).join('')}</div>`;
  if (d.jurusanDist?.length) h += `<div class="stats-section"><h4>Distribusi jurusan</h4>${barList(d.jurusanDist, 'jurusan', j => `${j.count} (${j.pct}%)`)}</div>`;
  if (d.tujuanDist?.length) h += `<div class="stats-section"><h4>Tujuan terbanyak</h4>${barList(d.tujuanDist, 'tujuan', t => `${t.count} (${t.pct}%)`)}</div>`;
  if (d.pcUsage?.length) h += `<div class="stats-section"><h4>PC paling sering dipakai</h4>${barList(d.pcUsage, 'pcId')}</div>`;
  statsContent.innerHTML = h;
  const counter = statsContent.querySelector('[data-count]');
  if (counter) {
    const target = +counter.dataset.count, t0 = performance.now(), dur = reduceMotion() ? 1 : 700;
    const tick = now => { const t = Math.min((now - t0) / dur, 1); counter.textContent = Math.round(target * (1 - Math.pow(1 - t, 3))); if (t < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }
}

// ============================================================
//  REKAP · CETAK · EXPORT
// ============================================================
let rekap = null;          // { headers, rows, sigUrls[], sigIdx[], total, truncated }
const SIG_OK = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;

function initRekapPanel(){
  const now = new Date();
  $('rekapMonth').value = String(now.getMonth() + 1).padStart(2, '0');
  $('rekapYear').value = now.getFullYear();
  $('rekapStartDate').value = ''; $('rekapEndDate').value = '';
  setStatus($('rekapStatus'), 'Pilih periode lalu klik Tampilkan Rekap.', '');
  $('rekapTable').innerHTML = '';
}
function rekapParams(){
  const s = $('rekapStartDate').value, e = $('rekapEndDate').value;
  const p = new URLSearchParams();
  if (s || e) {
    if (!s || !e) throw new Error('Isi kedua tanggal (dari & sampai).');
    if (s > e) throw new Error('Tanggal mulai harus ≤ tanggal selesai.');
    p.set('startDate', s); p.set('endDate', e);
  } else {
    if ($('rekapMonth').value) p.set('month', $('rekapMonth').value);
    if ($('rekapYear').value) p.set('year', $('rekapYear').value);
  }
  return p;
}
async function loadRekapData(){
  const status = $('rekapStatus'), btnLoad = $('loadRekapBtn');
  let params;
  try { params = rekapParams(); } catch (e) { setStatus(status, '⚠ ' + e.message, 'err'); return; }
  btnLoad.disabled = true;
  setStatus(status, 'Memuat data...', '');
  $('rekapTable').innerHTML = '<div class="pc-loading">Memuat...</div>';
  try {
    const d = await adminCall('GET', 'export?' + params.toString());
    if (rekap) rekap.sigUrls.forEach(u => URL.revokeObjectURL(u));
    // Tanda tangan unik diubah jadi blob URL sekali saja → DOM tetap ringan walau ribuan baris.
    const sigUrls = (d.sigs || []).map(s => {
      if (!SIG_OK.test(s)) return '';
      try {
        const bin = atob(s.slice(s.indexOf(',') + 1)), arr = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
        return URL.createObjectURL(new Blob([arr], { type: s.slice(5, s.indexOf(';')) }));
      } catch (_) { return ''; }
    });
    rekap = { headers: d.headers || [], rows: d.rows || [], sigIdx: d.sigIdx || [], sigUrls, total: d.total || 0, truncated: !!d.truncated };
    renderRekapTable();
    setStatus(status, `✓ ${rekap.rows.length} record ditemukan` + (rekap.truncated ? ' (dibatasi 6000 terbaru)' : ''), 'ok');
  } catch (err) {
    rekap = null; $('rekapTable').innerHTML = '';
    if (!err.silent) setStatus(status, '✗ Gagal: ' + errText(err), 'err');
  } finally { btnLoad.disabled = false; }
}
const fmtDMY = ymd => { const m = String(ymd).match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${m[3]}/${m[2]}/${m[1]}` : String(ymd); };
function renderRekapTable(){
  const t = $('rekapTable');
  if (!rekap || !rekap.rows.length) { t.innerHTML = '<div class="pc-loading">Tidak ada data untuk filter ini.</div>'; return; }
  const LIMIT = 300, rows = rekap.rows.slice(0, LIMIT);
  let h = '<table class="rekap-print-table"><thead><tr><th>Waktu</th><th>Nama</th><th>Kelas</th><th>Tujuan</th><th>PC</th><th>Durasi</th><th>Paraf</th></tr></thead><tbody>';
  rows.forEach((r, i) => {
    const u = rekap.sigUrls[rekap.sigIdx[i]];
    h += `<tr><td>${fmtDMY(r[0])}<br><span class="muted-sm">${escapeHtml(r[1])}</span></td><td>${escapeHtml(r[2])}</td><td>${escapeHtml(r[3])}</td><td>${escapeHtml(r[5])}</td><td>${escapeHtml(r[6])}</td><td>${escapeHtml(r[9])}</td><td class="sig-cell">${u ? `<img src="${u}" alt="paraf">` : ''}</td></tr>`;
  });
  h += '</tbody></table>';
  if (rekap.rows.length > LIMIT) h += `<div class="pc-note">Menampilkan ${LIMIT} dari ${rekap.rows.length} baris. Cetak &amp; unduh memuat semuanya.</div>`;
  t.innerHTML = h;
}
// Cetak A4: judul di atas tabel, MAKSIMAL 20 baris per lembar (lembar baru otomatis bila penuh),
// baris selalu dilengkapi kosong sampai 20 agar rapi saat ditempel di buku kunjungan.
const PRINT_TITLE = 'Data Kunjungan Lab. Kom SMKN 1 Cikarang Pusat';
const PRINT_ROWS_PER_PAGE = 20;
// Kelas ukuran huruf menurut panjang teks, supaya nama/tujuan panjang tetap muat di dalam sel.
function fitClass(text, a, b){ const n = String(text || '').length; return n > b ? 'fx' : n > a ? 'fs' : ''; }
function printCell(text, a, b){ return `<td><div class="pc ${fitClass(text, a, b)}">${escapeHtml(text)}</div></td>`; }
function buildPrintPages(items){
  const pages = [];
  for (let i = 0; i < items.length || i === 0; i += PRINT_ROWS_PER_PAGE) pages.push(items.slice(i, i + PRINT_ROWS_PER_PAGE));
  return pages.map(list => {
    const rows = list.slice();
    while (rows.length < PRINT_ROWS_PER_PAGE) rows.push(null);
    let h = `<section class="print-sheet"><div class="print-title">${escapeHtml(PRINT_TITLE)}</div>` +
      '<table class="physical-print-table"><thead><tr><th style="width:14%">WAKTU</th><th style="width:25%">NAMA</th><th style="width:12%">KELAS</th><th style="width:34%">TUJUAN</th><th style="width:15%">PARAF</th></tr></thead><tbody>';
    rows.forEach(x => {
      if (!x) { h += '<tr><td></td><td></td><td></td><td></td><td class="sig-col"></td></tr>'; return; }
      h += `<tr><td><div class="pc">${fmtDMY(x.r[0])}<div class="pt-time">${escapeHtml(x.r[1])}</div></div></td>` +
        printCell(x.r[2], 22, 34) + printCell(x.r[3], 10, 14) + printCell(x.r[5], 30, 50) +
        `<td class="sig-col">${x.u ? `<img class="print-sig-img" src="${x.u}" alt="">` : ''}</td></tr>`;
    });
    return h + '</tbody></table></section>';
  }).join('');
}
async function triggerPrintRekap(){
  if (!rekap || !rekap.rows.length) { showToast({ message: 'Tampilkan rekap terlebih dahulu.', type: 'info' }); return; }
  const area = $('printArea');
  area.innerHTML = buildPrintPages(rekap.rows.map((r, i) => ({ r, u: rekap.sigUrls[rekap.sigIdx[i]] || '' })));
  // Tunggu SEMUA gambar tanda tangan siap sebelum mencetak.
  const imgs = Array.from(area.querySelectorAll('img'));
  await Promise.all(imgs.map(i => (i.decode ? i.decode() : Promise.resolve()).catch(() => {})));
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  const oldTitle = document.title;
  document.title = PRINT_TITLE;
  const cleanup = () => { area.innerHTML = ''; document.title = oldTitle; window.removeEventListener('afterprint', cleanup); };
  window.addEventListener('afterprint', cleanup);
  window.print();
  setTimeout(() => { if (area.innerHTML) cleanup(); }, 60000);
}

function csvSafeCell(v){ let s = v == null ? '' : String(v); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return s; }
function downloadBlob(blob, name){
  const url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
const todayStr = () => new Date().toISOString().slice(0, 10);

async function exportRekap(kind){
  const btn = $(kind === 'xlsx' ? 'exportXlsxBtn' : 'exportCsvBtn'), status = $('rekapStatus');
  let params;
  try { params = rekapParams(); } catch (e) { setStatus(status, '⚠ ' + e.message, 'err'); return; }
  btn.disabled = true; setStatus(status, 'Menyiapkan file...', '');
  try {
    if (kind === 'xlsx') {
      params.set('format', 'xlsx');
      const resp = await fetch('/api/admin/export?' + params.toString(), { credentials: 'same-origin', cache: 'no-store' });
      if (!resp.ok) { const j = await resp.json().catch(() => ({})); throw new Error(j.error || 'HTTP ' + resp.status); }
      downloadBlob(await resp.blob(), 'rekap-lab-' + todayStr() + '.xlsx');
      setStatus(status, '✓ Excel diunduh', 'ok');
    } else {
      const d = await adminCall('GET', 'export?' + params.toString());
      if (!d.rows.length) { setStatus(status, 'Tidak ada data untuk diunduh.', 'err'); return; }
      const esc = v => { const s = csvSafeCell(v); return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
      const csv = '\uFEFF' + [d.headers, ...d.rows].map(r => r.map(esc).join(',')).join('\r\n');
      downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), 'rekap-lab-' + todayStr() + '.csv');
      setStatus(status, '✓ CSV diunduh (' + d.rows.length + ' baris)', 'ok');
    }
  } catch (err) { if (!err.silent) setStatus(status, '✗ Gagal: ' + errText(err), 'err'); }
  finally { btn.disabled = false; }
}
$('loadRekapBtn').addEventListener('click', loadRekapData);
$('printRekapBtn').addEventListener('click', triggerPrintRekap);
$('exportXlsxBtn').addEventListener('click', () => exportRekap('xlsx'));
$('exportCsvBtn').addEventListener('click', () => exportRekap('csv'));

// ============================================================
//  PC (admin)
// ============================================================
let adminPcMap = new Map(), selectedPc = '';
async function loadAdminPcs(){
  $('adminPcSummary').textContent = 'Memuat...';
  try {
    const r = await getPcStatus(true);
    adminPcMap = r.pcs; renderAdminPcs();
  } catch (err) { $('adminPcSummary').textContent = 'Gagal memuat: ' + errText(err); }
}
function renderAdminPcs(){
  const grid = $('adminPcGrid'); let a = 0, i = 0, o = 0, html = '';
  for (let n = 1; n <= PC_COUNT; n++) {
    const id = 'PC-' + String(n).padStart(2, '0'), p = adminPcMap.get(id) || { status: 'idle', name: id };
    if (p.status === 'active') a++; else if (p.status === 'offline') o++; else i++;
    html += `<button type="button" class="apc ${p.status} ${selectedPc === id ? 'sel' : ''}" data-pc="${id}" title="${escapeHtml(p.catatan || '')}"><b>${n}</b><span>${p.status === 'active' ? 'dipakai' : p.status === 'offline' ? 'offline' : 'kosong'}</span></button>`;
  }
  grid.innerHTML = html;
  $('adminPcSummary').innerHTML = `<b>${i}</b> kosong · <b>${a}</b> terpakai · <b>${o}</b> offline`;
}
$('adminPcGrid').addEventListener('click', e => {
  const b = e.target.closest('[data-pc]'); if (!b) return;
  selectedPc = b.dataset.pc;
  const p = adminPcMap.get(selectedPc) || { status: 'idle' };
  $('adminPcActions').hidden = false;
  $('adminPcSelected').textContent = selectedPc + ' — ' + (p.status === 'active' ? 'sedang dipakai' : p.status === 'offline' ? 'offline' : 'kosong');
  $('adminPcNote').value = p.catatan || '';
  renderAdminPcs();
});
$('adminPcActions').addEventListener('click', async e => {
  const b = e.target.closest('[data-pcact]'); if (!b || !selectedPc) return;
  const status = $('manageStatus'); b.disabled = true;
  setStatus(status, 'Memproses ' + selectedPc + '...', '');
  try {
    const r = await adminCall('POST', 'set-pc', { pcId: selectedPc, status: b.dataset.pcact, catatan: $('adminPcNote').value.trim() });
    setStatus(status, '✓ ' + selectedPc + ' → ' + (r.status === 'offline' ? 'offline' : 'kosong') + (r.closedSessions ? ' (sesi ditutup)' : ''), 'ok');
    await loadAdminPcs();
  } catch (err) { if (!err.silent) setStatus(status, '✗ ' + errText(err), 'err'); }
  finally { b.disabled = false; }
});
$('adminPcRefresh').addEventListener('click', loadAdminPcs);
$('resetPcBtn').addEventListener('click', async () => {
  const ok = await customConfirm({ title: 'Reset Semua PC', message: 'Tandai semua PC sebagai kosong?', confirmText: 'Reset', danger: true, mood: 'confused' });
  if (!ok) return;
  const status = $('manageStatus'); setStatus(status, 'Memproses...', '');
  try {
    const r = await adminCall('POST', 'reset-pc', { closeLogs: $('resetPcCloseLogs').checked });
    setStatus(status, `✓ ${r.resetPcs} PC dikosongkan, ${r.closedSessions} sesi ditutup.`, 'ok');
    showToast({ message: 'Reset PC berhasil', type: 'ok' });
    loadAdminPcs();
  } catch (err) { if (!err.silent) setStatus(status, '✗ ' + errText(err), 'err'); }
});

// ============================================================
//  SPREADSHEET: cek koneksi · perbaiki struktur · reset
// ============================================================
function reportLines(lines){ return lines.map(l => `<div class="rl ${l[0]}"><span>${l[0] === 'ok' ? '✓' : l[0] === 'bad' ? '✗' : '•'}</span>${escapeHtml(l[1])}</div>`).join(''); }
$('healthBtn').addEventListener('click', async () => {
  const out = $('healthResult'), b = $('healthBtn'); b.disabled = true;
  out.innerHTML = '<div class="pc-loading">Memeriksa...</div>';
  try {
    const d = await adminCall('GET', 'health', null, { retries: 0, timeoutMs: 20000 });
    const L = [];
    Object.entries(d.env).forEach(([k, v]) => L.push([v ? 'ok' : 'bad', k + (v ? ' terpasang' : ' BELUM diisi di Vercel')]));
    if (d.gas && d.gas.ok) {
      L.push(['ok', 'Apps Script terhubung (v' + d.gas.version + ', ' + d.latencyMs + ' ms)']);
      L.push(['ok', 'Spreadsheet: ' + d.gas.spreadsheet + ' · zona waktu ' + d.gas.timezone]);
      if (d.latencyMs > 4000) L.push(['bad', 'Respons lambat (>4 dtk). Coba lagi; pastikan deployment Apps Script terbaru.']);
    } else L.push(['bad', 'Apps Script gagal: ' + ((d.gas && d.gas.error) || 'tidak ada respons')]);
    out.innerHTML = reportLines(L);
  } catch (err) { if (!err.silent) out.innerHTML = reportLines([['bad', errText(err)]]); else out.innerHTML = ''; }
  finally { b.disabled = false; }
});
$('setupBtn').addEventListener('click', async () => {
  const out = $('setupResult'), b = $('setupBtn'); b.disabled = true;
  out.innerHTML = '<div class="pc-loading">Memeriksa & memperbaiki...</div>';
  try {
    const d = await adminCall('POST', 'setup');
    const r = d.report || {};
    const L = [['ok', 'Spreadsheet: ' + d.spreadsheet], ['ok', 'Baris di Log: ' + d.logRows + ' · baris PC: ' + d.pcRows]];
    L.push([r.headerDitambahkan && r.headerDitambahkan.length ? 'info' : 'ok', r.headerDitambahkan && r.headerDitambahkan.length ? 'Kolom ditambahkan: ' + r.headerDitambahkan.join(', ') : 'Semua kolom Log lengkap']);
    L.push([r.barisPcDitambahkan ? 'info' : 'ok', r.barisPcDitambahkan ? r.barisPcDitambahkan + ' baris PC ditambahkan' : '44 PC lengkap']);
    out.innerHTML = reportLines(L);
    showToast({ message: 'Struktur sheet diperiksa', type: 'ok' });
  } catch (err) { if (!err.silent) out.innerHTML = reportLines([['bad', errText(err)]]); }
  finally { b.disabled = false; }
});
$('resetLogBtn').addEventListener('click', async () => {
  const status = $('resetLogResult');
  if ($('resetLogConfirm').value.trim() !== 'RESET') { setStatus(status, 'Ketik RESET (huruf besar) pada kotak konfirmasi.', 'err'); return; }
  const ok = await customConfirm({ title: 'Reset Spreadsheet', message: 'Semua data kunjungan di sheet Log akan dihapus. Lanjutkan?', confirmText: 'Ya, reset', danger: true, mood: 'angry' });
  if (!ok) return;
  const b = $('resetLogBtn'); b.disabled = true; setStatus(status, 'Memproses (bisa beberapa detik)...', '');
  try {
    const r = await adminCall('POST', 'reset-log', { confirm: 'RESET', backup: $('resetLogBackup').checked });
    setStatus(status, `✓ ${r.deletedRows} baris dihapus.` + (r.backup ? ' Cadangan: ' + r.backup : ''), 'ok');
    $('resetLogConfirm').value = ''; tabLoaded.rekap = false; rekap = null;
    showToast({ message: 'Spreadsheet direset', type: 'ok' });
  } catch (err) { if (!err.silent) setStatus(status, '✗ ' + errText(err), 'err'); }
  finally { b.disabled = false; }
});

// ============================================================
//  PENGATURAN
// ============================================================
$('savePinBtn').addEventListener('click', async () => {
  const out = $('pinResult'), newPin = $('newPin').value.trim();
  if (!/^\d{6,12}$/.test(newPin)) { out.textContent = 'PIN harus 6–12 digit angka.'; out.style.color = 'var(--err)'; return; }
  out.style.color = 'var(--muted)'; out.textContent = 'Membuat hash...';
  try {
    const r = await adminCall('POST', 'change-pin', { newPin });
    $('newPin').value = '';
    out.style.color = 'var(--ok)';
    out.innerHTML = 'Salin nilai ini ke <b>ADMIN_PIN_HASH</b> di Vercel lalu Redeploy:<br><code class="hash-box">' + escapeHtml(r.pinHash) + '</code>';
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(r.pinHash).catch(() => {});
    adminModal.classList.add('open');
  } catch (err) { if (!err.silent) { out.style.color = 'var(--err)'; out.textContent = '✗ ' + errText(err); } }
});
$('adminClearHistBtn').addEventListener('click', async () => {
  if (!await customConfirm({ title: 'Hapus Riwayat Lokal', message: 'Semua riwayat di perangkat ini akan dihapus.', confirmText: 'Hapus', danger: true, mood: 'sad' })) return;
  try { localStorage.removeItem('labHistory'); } catch (_) {}
  loadHistory(); setStatus($('dangerStatus'), '✓ Riwayat lokal dihapus.', 'ok');
});
$('adminClearSigBtn').addEventListener('click', async () => {
  if (!await customConfirm({ title: 'Hapus Tanda Tangan', message: 'Tanda tangan tersimpan di perangkat ini akan dihapus dan diminta ulang.', confirmText: 'Hapus', danger: true, mood: 'sad' })) return;
  if (window.SigPad) SigPad.clearCached();
  setStatus($('dangerStatus'), '✓ Tanda tangan tersimpan dihapus.', 'ok');
});
$('adminClearAllBtn').addEventListener('click', async () => {
  if (!await customConfirm({ title: 'Hapus Semua Data Lokal', message: 'Hapus semua data lokal termasuk sesi aktif di perangkat ini?', confirmText: 'Ya, lanjut', danger: true, mood: 'angry' })) return;
  try { ['labHistory', 'sessionStart', 'sessionNama', 'sessionKelas', 'sessionTujuan', 'sessionPcId', 'sessionId', 'sessionMode', 'sessionPcIds', 'sessionJumlahPc', 'lastSubmit', 'lastNama', 'lastKelas', 'cachedSignature', 'pcCache', 'siklab_outbox'].forEach(k => localStorage.removeItem(k)); } catch (_) {}
  setStatus($('dangerStatus'), '✓ Semua data lokal dihapus. Memuat ulang...', 'ok');
  setTimeout(() => location.reload(), 1200);
});

// ---------- tutup modal ----------
document.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => {
  const m = document.getElementById(b.dataset.close); if (m) m.classList.remove('open');
}));
[pinModal, adminModal].forEach(m => m.addEventListener('click', e => { if (e.target === m) m.classList.remove('open'); }));
document.addEventListener('keydown', e => { if (e.key === 'Escape') { pinModal.classList.remove('open'); adminModal.classList.remove('open'); } });
