'use strict';

// ============ PIN & ADMIN ============
let pendingAdminAction = null;
function openPinModal(){ pinInput.value = ''; pinError.textContent = ''; pinModal.classList.add('open'); setTimeout(() => pinInput.focus(), 200); }
async function tryLogin(){
  const pin = pinInput.value.trim();
  if (!/^\d{6,12}$/.test(pin)) { pinError.textContent = 'Masukkan PIN admin 6–12 digit.'; return; }
  const submit = $('pinSubmitBtn'); submit.disabled = true; pinError.textContent = 'Memeriksa PIN...';
  try {
    const response = await fetch('/api/admin/login', {method:'POST', headers:{'Content-Type':'application/json'}, credentials:'same-origin', body:JSON.stringify({pin})});
    const result = await response.json();
    if (!response.ok || !result.ok) throw new Error(result.error || 'PIN tidak valid.');
    pinModal.classList.remove('open'); resetAdminTab();
    if (pendingAdminAction === 'stats') { pendingAdminAction = null; openStats(); }
    else adminModal.classList.add('open');
    showToast({message:'Autentikasi admin berhasil.', type:'ok'});
  } catch (error) { pinError.textContent = error.message || 'Gagal masuk. Coba lagi.'; pinInput.select(); }
  finally { submit.disabled = false; }
}
$('pinSubmitBtn').addEventListener('click', tryLogin);
pinInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') tryLogin(); });
function resetAdminTab(){
  document.querySelectorAll('.admin-tab').forEach((t, i) => t.classList.toggle('active', i === 0));
  document.querySelectorAll('.admin-content').forEach((c, i) => c.classList.toggle('active', i === 0));
  $('exportStatus').textContent = '';
  $('manageStatus').textContent = '';
  $('dangerStatus').textContent = '';
  $('newPin').value = '';
}
document.querySelectorAll('.admin-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    const target = tab.dataset.tab;
    document.querySelectorAll('.admin-tab').forEach(t => t.classList.toggle('active', t === tab));
    document.querySelectorAll('.admin-content').forEach(c => c.classList.toggle('active', c.dataset.content === target));
  });
});
$('exportCsvBtn').addEventListener('click', async () => {
  const status = $('exportStatus');
  status.textContent = 'Memuat data...';
  status.style.color = 'var(--muted)';
  try {
    const res = await adminApi('/api/admin/export');
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || 'Export error');
    if (!data.rows || !data.rows.length) { status.textContent = 'Tidak ada data untuk diexport.'; status.style.color = 'var(--err)'; return; }
    downloadCSV(data.headers, data.rows);
    status.textContent = '✓ CSV ter-download (' + data.rows.length + ' baris)';
    status.style.color = 'var(--ok)';
    showToast({message:'CSV berhasil diunduh', type:'ok'});
  } catch (err) {
    status.textContent = '✗ Gagal: ' + err.message;
    status.style.color = 'var(--err)';
    showToast({message:'Gagal ekspor', type:'err'});
  }
});
function downloadCSV(headers, rows){
  const esc = (v) => {
    if (v == null) return '';
    const s = String(v);
    if (s.includes(',') || s.includes('"') || s.includes('\n') || s.includes('\r')) return '"' + s.replace(/"/g, '""') + '"';
    return s;
  };
  const lines = [headers.map(esc).join(',')];
  rows.forEach(r => lines.push(r.map(esc).join(',')));
  const csv = '\uFEFF' + lines.join('\r\n');
  const blob = new Blob([csv], {type:'text/csv;charset=utf-8'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'log-lab-' + new Date().toISOString().slice(0,10) + '.csv';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 100);
}
$('savePinBtn').addEventListener('click', async () => {
  const status = $('manageStatus');
  const newPin = $('newPin').value.trim();
  if (!/^\d{6,12}$/.test(newPin)) { status.textContent = 'PIN harus 6–12 digit angka.'; status.style.color = 'var(--err)'; return; }
  status.textContent = 'Memperbarui PIN...'; status.style.color = 'var(--muted)';
  try {
    const result = await adminApi('/api/admin/change-pin', {method:'POST', body:JSON.stringify({newPin})});
    if (!result.ok) throw new Error(result.error || 'Gagal mengubah PIN.');
    $('newPin').value = ''; status.textContent = 'Hash baru (ADMIN_PIN_HASH): ' + result.data.pinHash; status.style.color = 'var(--ok)';
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(result.data.pinHash).catch(() => {});
    showToast({message:'Hash PIN dibuat. Perbarui Environment Variables Vercel.', type:'info', duration:5000});
  } catch(error) { status.textContent = '✗ ' + error.message; status.style.color = 'var(--err)'; }
});
$('resetPcBtn').addEventListener('click', async () => {
  const ok = await customConfirm({title:'Reset Status PC', message:'Tandai semua PC sebagai kosong?', confirmText:'Reset', danger:true, mood:'confused'});
  if (!ok) return;
  const status = $('manageStatus');
  status.textContent = 'Memproses...';
  status.style.color = 'var(--muted)';
  try {
    await adminApi('/api/admin/reset-pc', {method:'POST', body:JSON.stringify({})});
    status.textContent = '✓ Permintaan reset terkirim.';
    status.style.color = 'var(--ok)';
    showToast({message:'Reset PC dikirim', type:'ok'});
  } catch(_) {
    status.textContent = '✗ Gagal mengirim permintaan.';
    status.style.color = 'var(--err)';
  }
});
$('adminClearHistBtn').addEventListener('click', async () => {
  const ok = await customConfirm({title:'Hapus Riwayat Lokal', message:'Semua riwayat di perangkat ini akan dihapus.', confirmText:'Hapus', danger:true, mood:'sad'});
  if (!ok) return;
  try { localStorage.removeItem('labHistory'); } catch(_){}
  loadHistory();
  $('dangerStatus').textContent = '✓ Riwayat lokal dihapus.';
  $('dangerStatus').style.color = 'var(--ok)';
  showToast({message:'Riwayat lokal dihapus', type:'ok'});
});
$('adminClearAllBtn').addEventListener('click', async () => {
  const ok1 = await customConfirm({title:'Hapus Semua Data Lokal', message:'HAPUS SEMUA DATA LOKAL termasuk sesi aktif?', confirmText:'Ya, lanjut', danger:true, mood:'angry'});
  if (!ok1) return;
  const ok2 = await customConfirm({title:'Konfirmasi Terakhir', message:'Yakin? Data tidak bisa dipulihkan.', confirmText:'Ya, hapus', danger:true, mood:'angry'});
  if (!ok2) return;
  try {
    ['labHistory','sessionStart','sessionNama','sessionKelas','sessionTujuan','sessionPcId','sessionId','lastSubmit','lastNama','lastKelas'].forEach(k => localStorage.removeItem(k));
  } catch(_){}
  loadHistory();
  $('dangerStatus').textContent = '✓ Semua data lokal dihapus. Reload...';
  $('dangerStatus').style.color = 'var(--ok)';
  setTimeout(() => location.reload(), 1500);
});

// Close buttons
document.querySelectorAll('[data-close]').forEach(b => {
  b.addEventListener('click', () => {
    const m = document.getElementById(b.dataset.close);
    if (m) { m.classList.remove('open'); if (b.dataset.close === 'adminModal' || b.dataset.close === 'statsModal') fetch('/api/admin/logout', {method:'POST', credentials:'same-origin'}).catch(() => {}); }
  });
});
[statsModal, pinModal, adminModal].forEach(m => {
  if (!m) return;
  m.addEventListener('click', (e) => { if (e.target === m) { m.classList.remove('open'); if (m === adminModal || m === statsModal) fetch('/api/admin/logout', {method:'POST', credentials:'same-origin'}).catch(() => {}); } });
});
