'use strict';

// ============ SESI ADMIN (one-time) ============
let pendingLoginAction = null;
let authInFlight = null;

async function checkAdminSession(){
  try {
    const res = await fetch('/api/admin/session', { method:'GET', credentials:'same-origin', cache:'no-store' });
    if (!res.ok) return false;
    const data = await res.json();
    return !!(data && data.ok);
  } catch(_) { return false; }
}

function requestAdminLogin(cb){
  pendingLoginAction = cb || null;
  pinInput.value = '';
  pinError.textContent = '';
  pinModal.classList.add('open');
  setTimeout(() => pinInput.focus(), 200);
}

async function ensureAdminSession(){
  if (await checkAdminSession()) return true;
  return await new Promise(resolve => {
    pendingLoginAction = () => resolve(true);
    // allow cancel
    const onClose = () => {
      pinModal.removeEventListener('login-success', onLogin);
      pinModal.removeEventListener('login-cancel', onClose);
      resolve(false);
    };
    const onLogin = () => {
      pinModal.removeEventListener('login-success', onLogin);
      pinModal.removeEventListener('login-cancel', onClose);
      resolve(true);
    };
    pinModal.addEventListener('login-success', onLogin, { once: true });
    pinModal.addEventListener('login-cancel', onClose, { once: true });
    openPinModal();
  });
}

function openPinModal(){
  pinInput.value = '';
  pinError.textContent = '';
  pinModal.classList.add('open');
  setTimeout(() => pinInput.focus(), 200);
}

async function tryLogin(){
  const pin = pinInput.value.trim();
  if (!/^\d{6,12}$/.test(pin)) { pinError.textContent = 'Masukkan PIN admin 6–12 digit.'; return; }
  if (authInFlight) return;
  const submit = $('pinSubmitBtn');
  submit.disabled = true;
  pinError.textContent = 'Memeriksa PIN...';
  authInFlight = (async () => {
    const response = await fetch('/api/admin/login', {
      method:'POST',
      headers:{'Content-Type':'application/json'},
      credentials:'same-origin',
      body:JSON.stringify({pin})
    });
    const result = await response.json().catch(() => ({ ok:false, error:'Respons server tidak valid.' }));
    if (!response.ok || !result.ok) throw new Error(result.error || 'PIN tidak valid.');
    return true;
  })();
  try {
    await authInFlight;
    pinModal.classList.remove('open');
    resetAdminTab();
    const next = pendingLoginAction;
    pendingLoginAction = null;
    pinModal.dispatchEvent(new Event('login-success'));
    if (typeof next === 'function') {
      try { next(); } catch(_){}
    } else {
      adminModal.classList.add('open');
    }
    showToast({ message:'Autentikasi admin berhasil.', type:'ok' });
  } catch (error) {
    pinError.textContent = error.message || 'Gagal masuk. Coba lagi.';
    pinInput.select();
  } finally {
    authInFlight = null;
    submit.disabled = false;
  }
}

$('pinSubmitBtn').addEventListener('click', tryLogin);
pinInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') tryLogin(); });

// Tombol Batal pada PIN modal → tandai cancel
document.querySelectorAll('[data-close="pinModal"]').forEach(b => {
  b.addEventListener('click', () => {
    pinModal.dispatchEvent(new Event('login-cancel'));
  });
});

// ============ OPEN ADMIN DASHBOARD ============
async function openAdminDashboard(){
  if (!(await checkAdminSession())) {
    requestAdminLogin(() => adminModal.classList.add('open'));
    return;
  }
  resetAdminTab();
  adminModal.classList.add('open');
}

// ============ LOGOUT EKSPLISIT ============
async function doLogout(){
  try {
    await fetch('/api/admin/logout', { method:'POST', credentials:'same-origin' });
  } catch(_){}
  adminModal.classList.remove('open');
  statsModal.classList.remove('open');
  showToast({ message:'Admin telah keluar.', type:'info' });
}
$('adminLogoutBtn').addEventListener('click', doLogout);
$('statsLogoutBtn').addEventListener('click', doLogout);

// ============ TABS ============
function resetAdminTab(){
  document.querySelectorAll('.admin-tab').forEach((t, i) => t.classList.toggle('active', i === 0));
  document.querySelectorAll('.admin-content').forEach((c, i) => c.classList.toggle('active', i === 0));
  const es = $('exportStatus'); if (es) es.textContent = '';
  const ms = $('manageStatus'); if (ms) ms.textContent = '';
  const ds = $('dangerStatus'); if (ds) ds.textContent = '';
  const np = $('newPin'); if (np) np.value = '';
}
document.querySelectorAll('.admin-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    const target = tab.dataset.tab;
    document.querySelectorAll('.admin-tab').forEach(t => t.classList.toggle('active', t === tab));
    document.querySelectorAll('.admin-content').forEach(c => c.classList.toggle('active', c.dataset.content === target));
  });
});

// ============ EXPORT XLSX ============
$('exportXlsxBtn').addEventListener('click', async () => {
  const btn = $('exportXlsxBtn');
  const status = $('exportStatus');
  if (btn.disabled) return;
  btn.disabled = true;
  status.textContent = 'Memuat data...';
  status.style.color = 'var(--muted)';
  try {
    const res = await fetch('/api/admin/export?format=xlsx', { credentials:'same-origin', cache:'no-store' });
    if (!res.ok) {
      let msg = 'HTTP ' + res.status;
      try { const j = await res.json(); msg = j.error || msg; } catch(_){}
      throw new Error(msg);
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'log-lab-' + new Date().toISOString().slice(0,10) + '.xlsx';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 100);
    status.textContent = '✓ XLSX ter-download';
    status.style.color = 'var(--ok)';
    showToast({ message:'XLSX berhasil diunduh', type:'ok' });
  } catch (err) {
    status.textContent = '✗ Gagal: ' + err.message;
    status.style.color = 'var(--err)';
    showToast({ message:'Gagal ekspor XLSX', type:'err' });
  } finally {
    btn.disabled = false;
  }
});

// ============ EXPORT CSV (formula-injection safe) ============
$('exportCsvBtn').addEventListener('click', async () => {
  const btn = $('exportCsvBtn');
  const status = $('exportStatus');
  if (btn.disabled) return;
  btn.disabled = true;
  status.textContent = 'Memuat data...';
  status.style.color = 'var(--muted)';
  try {
    const res = await fetch('/api/admin/export', { credentials:'same-origin', cache:'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || 'Export error');
    if (!data.rows || !data.rows.length) {
      status.textContent = 'Tidak ada data untuk diexport.';
      status.style.color = 'var(--err)';
      return;
    }
    downloadCSV(data.headers, data.rows);
    status.textContent = '✓ CSV ter-download (' + data.rows.length + ' baris)';
    status.style.color = 'var(--ok)';
    showToast({ message:'CSV berhasil diunduh', type:'ok' });
  } catch (err) {
    status.textContent = '✗ Gagal: ' + err.message;
    status.style.color = 'var(--err)';
    showToast({ message:'Gagal ekspor CSV', type:'err' });
  } finally {
    btn.disabled = false;
  }
});

function csvSafeCell(v){
  if (v == null) return '';
  let s = String(v);
  // Formula injection guard: =, +, -, @, tab, CR
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return s;
}
function downloadCSV(headers, rows){
  const esc = (v) => {
    const safe = csvSafeCell(v);
    if (safe.includes(',') || safe.includes('"') || safe.includes('\n') || safe.includes('\r')) {
      return '"' + safe.replace(/"/g, '""') + '"';
    }
    return safe;
  };
  const lines = [headers.map(esc).join(',')];
  rows.forEach(r => lines.push(r.map(esc).join(',')));
  const csv = '\uFEFF' + lines.join('\r\n');
  const blob = new Blob([csv], { type:'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'log-lab-' + new Date().toISOString().slice(0,10) + '.csv';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 100);
}

// ============ UBAH PIN ============
$('savePinBtn').addEventListener('click', async () => {
  const status = $('manageStatus');
  const newPin = $('newPin').value.trim();
  if (!/^\d{6,12}$/.test(newPin)) { status.textContent = 'PIN harus 6–12 digit angka.'; status.style.color = 'var(--err)'; return; }
  status.textContent = 'Memperbarui PIN...';
  status.style.color = 'var(--muted)';
  try {
    const result = await adminApi('/api/admin/change-pin', { method:'POST', body:JSON.stringify({newPin}) });
    $('newPin').value = '';
    status.textContent = 'Hash baru (ADMIN_PIN_HASH): ' + result.data.pinHash;
    status.style.color = 'var(--ok)';
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(result.data.pinHash).catch(() => {});
    showToast({ message:'Hash PIN dibuat. Perbarui Environment Variables Vercel.', type:'info', duration:5000 });
  } catch(error) {
    status.textContent = '✗ ' + error.message;
    status.style.color = 'var(--err)';
  }
});

// ============ RESET PC ============
$('resetPcBtn').addEventListener('click', async () => {
  const ok = await customConfirm({ title:'Reset Status PC', message:'Tandai semua PC sebagai kosong?', confirmText:'Reset', danger:true, mood:'confused' });
  if (!ok) return;
  const status = $('manageStatus');
  status.textContent = 'Memproses...';
  status.style.color = 'var(--muted)';
  try {
    await adminApi('/api/admin/reset-pc', { method:'POST', body:JSON.stringify({}) });
    status.textContent = '✓ Permintaan reset terkirim.';
    status.style.color = 'var(--ok)';
    showToast({ message:'Reset PC dikirim', type:'ok' });
  } catch(_) {
    status.textContent = '✗ Gagal mengirim permintaan.';
    status.style.color = 'var(--err)';
  }
});

// ============ DANGER ZONE ============
$('adminClearHistBtn').addEventListener('click', async () => {
  const ok = await customConfirm({ title:'Hapus Riwayat Lokal', message:'Semua riwayat di perangkat ini akan dihapus.', confirmText:'Hapus', danger:true, mood:'sad' });
  if (!ok) return;
  try { localStorage.removeItem('labHistory'); } catch(_){}
  loadHistory();
  $('dangerStatus').textContent = '✓ Riwayat lokal dihapus.';
  $('dangerStatus').style.color = 'var(--ok)';
  showToast({ message:'Riwayat lokal dihapus', type:'ok' });
});
$('adminClearAllBtn').addEventListener('click', async () => {
  const ok1 = await customConfirm({ title:'Hapus Semua Data Lokal', message:'HAPUS SEMUA DATA LOKAL termasuk sesi aktif?', confirmText:'Ya, lanjut', danger:true, mood:'angry' });
  if (!ok1) return;
  const ok2 = await customConfirm({ title:'Konfirmasi Terakhir', message:'Yakin? Data tidak bisa dipulihkan.', confirmText:'Ya, hapus', danger:true, mood:'angry' });
  if (!ok2) return;
  try {
    ['labHistory','sessionStart','sessionNama','sessionKelas','sessionTujuan','sessionPcId','sessionId','sessionMode','sessionPcIds','sessionJumlahPc','lastSubmit','lastNama','lastKelas'].forEach(k => localStorage.removeItem(k));
  } catch(_){}
  loadHistory();
  $('dangerStatus').textContent = '✓ Semua data lokal dihapus. Reload...';
  $('dangerStatus').style.color = 'var(--ok)';
  setTimeout(() => location.reload(), 1500);
});

// ============ CLOSE HANDLERS (tanpa logout otomatis) ============
document.querySelectorAll('[data-close]').forEach(b => {
  b.addEventListener('click', () => {
    const target = b.dataset.close;
    const m = document.getElementById(target);
    if (m) m.classList.remove('open');
  });
});
[statsModal, pinModal, adminModal].forEach(m => {
  if (!m) return;
  m.addEventListener('click', (e) => {
    if (e.target === m) {
      m.classList.remove('open');
      if (m === pinModal) pinModal.dispatchEvent(new Event('login-cancel'));
    }
  });
});