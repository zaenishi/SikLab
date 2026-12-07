'use strict';

// ============ CLASSES ============
['X','XI','XII'].forEach(t => ['TKRO','TP','TEI'].forEach(j => {
  const g = document.createElement('optgroup');
  g.label = t + ' ' + j;
  [1,2,3,4].forEach(n => g.appendChild(new Option(t + ' ' + j + ' ' + n, t + ' ' + j + ' ' + n)));
  sel.appendChild(g);
}));

// ============ DATE/TIME ============
function refreshDateTimeFields(){
  const now = new Date();
  const tglEl = $('tgl'), jamEl = $('jam');
  if (tglEl) tglEl.value = now.toLocaleDateString('id-ID', {weekday:'long', day:'numeric', month:'long', year:'numeric'});
  if (jamEl) jamEl.value = now.toLocaleTimeString('id-ID');
}
refreshDateTimeFields();
setInterval(() => { $('clock').textContent = new Date().toLocaleTimeString('id-ID'); }, 1000);
$('clock').textContent = new Date().toLocaleTimeString('id-ID');
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && pageForm.classList.contains('active') && !localStorage.getItem('sessionStart')) refreshDateTimeFields();
});

// ============ MODE SWITCH (Individu / Perwakilan) ============
let currentMode = 'individual';
function setFormMode(mode){
  if (mode !== 'individual' && mode !== 'representative') return;
  currentMode = mode;
  document.querySelectorAll('.mode-btn').forEach(b => {
    const active = b.dataset.mode === mode;
    b.classList.toggle('active', active);
    b.setAttribute('aria-selected', active ? 'true' : 'false');
  });
  const pcWrap = $('pcSelectWrap');
  const jumlahWrap = $('jumlahPcWrap');
  const inputJumlahPc = $('inputJumlahPc');
  if (mode === 'representative') {
    if (pcWrap) pcWrap.style.display = 'none';
    if (jumlahWrap) jumlahWrap.style.display = '';
    pcSel.required = false;
    if (inputJumlahPc) inputJumlahPc.required = true;
    mascotSay('Mode perwakilan: masukkan jumlah PC. Server memilih PC kosong otomatis.', 'normal', 5000);
  } else {
    if (pcWrap) pcWrap.style.display = '';
    if (jumlahWrap) jumlahWrap.style.display = 'none';
    pcSel.required = true;
    if (inputJumlahPc) inputJumlahPc.required = false;
    mascotSay('Mode individu: pilih satu PC yang kosong.', 'normal', 4000);
  }
}
document.querySelectorAll('.mode-btn').forEach(b => {
  b.addEventListener('click', () => setFormMode(b.dataset.mode));
});

// ============ DAILY COUNT ============
let dailyCount = 1;
const todayKey = 'visitCount_' + new Date().toDateString();
try { dailyCount = parseInt(localStorage.getItem(todayKey) || '1', 10); } catch(_){}
$('visitCount').textContent = dailyCount;
function bumpDailyCount(){
  dailyCount++;
  try { localStorage.setItem(todayKey, String(dailyCount)); } catch(_){}
  const el = $('visitCount');
  el.textContent = dailyCount;
  el.classList.remove('flip');
  void el.offsetWidth;
  el.classList.add('flip');
}

// ============ STATUS KONEKSI (online | sinyal lemah | offline) ============
function setConn(state){
  const online = state !== 'offline';
  $('connDot').classList.toggle('offline', !online);
  $('connDot').classList.toggle('slow', state === 'slow');
  $('connState').textContent = state === 'offline' ? 'OFFLINE' : state === 'slow' ? 'SINYAL LEMAH' : 'ONLINE';
  btn.disabled = !online || btn.dataset.cooldown === '1' || btn.dataset.sending === '1';
  if (state === 'offline') mascotSay('Koneksi terputus. Periksa jaringan.', 'confused', 5000);
}
window.addEventListener('siklab:net', e => setConn(e.detail.state));
setConn(navigator.onLine === false ? 'offline' : 'good');
function updateOutboxNote(){
  const n = window.Outbox ? Outbox.size() : 0, el = $('outboxNote');
  if (!el) return;
  el.hidden = !n;
  el.textContent = n ? ' | ' + n + ' menunggu terkirim' : '';
}
window.addEventListener('siklab:outbox', updateOutboxNote);
setInterval(updateOutboxNote, 5000);
updateOutboxNote();

// ============ HELPERS ============
function fmtDur(ms){
  const s = Math.floor(ms / 1000);
  return String(Math.floor(s/3600)).padStart(2,'0') + ':' + String(Math.floor((s%3600)/60)).padStart(2,'0') + ':' + String(s%60).padStart(2,'0');
}
function fmtDateTime(ts){
  const d = new Date(ts);
  return d.toLocaleDateString('id-ID', {day:'2-digit', month:'short'}) + ' ' + d.toLocaleTimeString('id-ID', {hour:'2-digit', minute:'2-digit'});
}
function fmtTime(ts){ return new Date(ts).toLocaleTimeString('id-ID', {hour:'2-digit', minute:'2-digit'}); }
function escapeHtml(s){
  return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function showMsg(text, cls){ msg.textContent = text; msg.className = cls + ' visible'; }
function hideMsg(){ msg.classList.remove('visible'); }
function genSessionId(){
  if (window.crypto && crypto.randomUUID) return 'S-' + crypto.randomUUID().toUpperCase();
  return 'S-' + Date.now().toString(36).toUpperCase() + '-' + Math.random().toString(36).slice(2, 5).toUpperCase();
}

// ============ HISTORY ============
const histWrap = $('histWrap'), historyList = $('historyList'), toggleHistory = $('toggleHistory');
function loadHistory(){
  try {
    const hist = JSON.parse(localStorage.getItem('labHistory') || '[]');
    toggleHistory.textContent = 'Riwayat [' + hist.length + ']';
    if (!hist.length) { historyList.textContent = 'Belum ada riwayat tercatat.'; return; }
    historyList.innerHTML = hist.map((h, i) => {
      const t = h.time || (h.mulai ? fmtDateTime(h.mulai) : '');
      const dur = h.durasi ? ' • ' + fmtDur(h.durasi) : '';
      const pc = h.pcId ? ' @ ' + h.pcId : '';
      return `<div class="history-item" style="animation-delay:${i*30}ms">${t} — ${escapeHtml(h.nama || '-')} (${escapeHtml(h.kelas || '-')})${pc}${dur}</div>`;
    }).join('');
  } catch(_){}
}
loadHistory();
toggleHistory.addEventListener('click', () => {
  const open = histWrap.classList.toggle('open');
  toggleHistory.setAttribute('aria-expanded', open ? 'true' : 'false');
});
$('clearHistBtn').addEventListener('click', async () => {
  const ok = await customConfirm({title:'Hapus Riwayat?', message:'Semua riwayat di perangkat ini akan dihapus.', confirmText:'Hapus', danger:true, mood:'sad'});
  if (!ok) return;
  try { localStorage.removeItem('labHistory'); } catch(_){}
  loadHistory();
  showToast({message:'Riwayat perangkat dihapus', type:'ok'});
  mascotSay('Riwayat sudah bersih.', 'happy', 3500);
});

// ============ LAINNYA ============
$('inputTujuan').addEventListener('change', e => {
  const isLain = e.target.value === 'Lainnya';
  lainWrap.classList.toggle('open', isLain);
  inputLain.required = isLain;
  const reactions = {
    'Pembelajaran':'Wah rajin! Materi apa yang mau dipelajari?',
    'Praktik / Tugas':'Semangat praktikumnya! Jangan lupa save.',
    'Ujian':'Semoga lancar ujiannya ya!',
    'Ekskul':'Ekskul apa? Seru pastinya.',
    'Mengerjakan Proyek':'Proyek apa tuh? Kreatif ya.',
    'Lainnya':'Oh yang gak biasa. Ceritakan nanti ya.'
  };
  if (isLain) {
    mascotSay('Tulis keterangan singkat tujuanmu.', 'confused', 5000);
    setTimeout(() => inputLain.focus(), 300);
  } else if (e.target.value) {
    mascotSay(reactions[e.target.value] || 'Pilihan bagus. Lanjutkan.', 'happy', 5000);
  } else {
    mascotSay(defaultIdleText(), 'normal');
  }
});

// Focus reactions
document.querySelectorAll('#pageForm input, #pageForm select').forEach(el => {
  el.addEventListener('focus', () => {
    markActivity();
    if (el.name === 'nama') mascotSay(pickRandom(['Ketik nama lengkapmu ya.','Nama panggilan boleh, tapi lebih baik lengkap.']), 'focus', 4000);
    else if (el.name === 'kelas') mascotSay(pickRandom(['Pilih kelas dan jurusanmu.','Pastikan kelasmu sesuai ya.']), 'focus', 4000);
    else if (el.name === 'tujuan') mascotSay(pickRandom(['Apa yang mau kamu kerjakan hari ini?','Pilih tujuan biar aku tahu konteksnya.']), 'focus', 4000);
    else if (el.name === 'pc') mascotSay(pickRandom(['Pilih PC yang kosong ya.','PC yang aktif tidak bisa dipilih.']), 'focus', 4000);
    else if (el.name === 'jumlahPc') mascotSay('Masukkan jumlah PC. Server memilih PC yang kosong.', 'focus', 4000);
    else if (el.name === 'tujuan_lain') mascotSay('Jelaskan singkat tujuanmu.', 'focus', 4000);
  });
  el.addEventListener('blur', () => {
    if (!document.querySelector('#pageForm :focus')) {
      setTimeout(() => {
        if (!document.querySelector('#pageForm :focus') && btn.dataset.sending !== '1') mascotSay(defaultIdleText(), 'normal');
      }, 300);
    }
  });
});

let nameReacted = false;
$('inputNama').addEventListener('input', () => {
  if (!nameReacted && $('inputNama').value.trim().length > 2) {
    nameReacted = true;
    mascotSay(pickRandom(['Nama yang bagus!','Siap, senang kenalan.','Wah keren namanya.']), 'happy', 3000);
  }
});
$('inputKelas').addEventListener('change', () => {
  if ($('inputKelas').value) mascotSay(pickRandom(['Wah jurusan yang menjanjikan!','Semangat belajar di jurusan itu.']), 'happy', 3000);
});
pcSel.addEventListener('change', () => {
  if (pcSel.value) mascotSay(pickRandom(['PC itu nyaman dipakai.','Bagus, PC itu standby-nya cepat.','Jangan lupa rapikan setelah selesai.']), 'happy', 3500);
});

// ============ COOLDOWN ============
let cooldownTimer = null;
function startCooldown(lastTime){
  clearInterval(cooldownTimer);
  btn.dataset.cooldown = '1';
  const tick = () => {
    const rem = Math.ceil((COOLDOWN_MS - (Date.now() - lastTime)) / 1000);
    if (rem <= 0) {
      clearInterval(cooldownTimer);
      btn.dataset.cooldown = '0';
      btn.disabled = false;
      btn.textContent = 'Kirim Kehadiran';
      mascotSay('Silakan isi form kembali.', 'normal', 3000);
      return;
    }
    btn.disabled = true;
    btn.textContent = 'TUNGGU (' + rem + 's)';
  };
  tick();
  cooldownTimer = setInterval(tick, 1000);
}
try {
  const last = +localStorage.getItem('lastSubmit') || 0;
  if (Date.now() - last < COOLDOWN_MS) startCooldown(last);
} catch(_){}

// ============ PC OPTIONS ============
// Normalisasi respons status PC (mendukung pcId/id dan nama/name).
function normalizePcs(raw){
  const map = new Map();
  (raw || []).forEach(p => {
    const id = String(p.pcId || p.id || '').trim();
    if (!id) return;
    const st = ['active', 'idle', 'offline'].includes(p.status) ? p.status : 'idle';
    map.set(id, { id, name: p.nama || p.name || id, status: st, catatan: p.catatan || '' });
  });
  return map;
}
let pcInFlight = null, pcLastFetchAt = 0;
function readPcCache(){ try { return JSON.parse(localStorage.getItem('pcCache') || 'null'); } catch(_) { return null; } }
// Ambil status PC. Permintaan yang sama dipakai bersama; hasil terakhir disimpan untuk sinyal buruk.
function getPcStatus(force){
  if (pcInFlight) return pcInFlight;
  const url = '/api/public/pc-status' + (force ? '?fresh=' + Date.now() : '');
  pcInFlight = SikApi.get(url, { timeoutMs: 9000, retries: 1, retryDelay: 600 })
    .then(data => {
      pcLastFetchAt = Date.now();
      try { localStorage.setItem('pcCache', JSON.stringify({ t: Date.now(), pcs: data.pcs })); } catch(_){}
      return { pcs: normalizePcs(data.pcs), stale: false, t: Date.now() };
    })
    .catch(err => {
      const c = readPcCache();
      if (c && c.pcs) return { pcs: normalizePcs(c.pcs), stale: true, t: c.t, error: err };
      throw err;
    })
    .finally(() => { pcInFlight = null; });
  return pcInFlight;
}
function initPcOptions(){
  while (pcSel.options.length > 1) pcSel.remove(1);
  for (let i = 1; i <= PC_COUNT; i++) {
    const id = 'PC-' + String(i).padStart(2, '0');
    pcSel.appendChild(new Option(id, id));
  }
}
initPcOptions();
function setPcHint(text, level){
  pcHint.textContent = text;
  pcHint.classList.remove('warn', 'info');
  if (level) pcHint.classList.add(level);
}
async function loadPcOptions(force){
  if (!force && Date.now() - pcLastFetchAt < 6000) return;
  const currentValue = pcSel.value;
  let result = null;
  try { result = await getPcStatus(force); } catch(_){}
  const blocked = new Map();
  if (result) result.pcs.forEach((p, id) => { if (p.status !== 'idle') blocked.set(id, p.status); });
  for (let i = 1; i <= PC_COUNT; i++) {
    const id = 'PC-' + String(i).padStart(2, '0');
    const opt = pcSel.querySelector('option[value="' + id + '"]');
    if (!opt) continue;
    const st = blocked.get(id);
    opt.disabled = !!st;
    opt.textContent = st === 'active' ? id + ' — TERPAKAI' : st === 'offline' ? id + ' — OFFLINE' : id;
  }
  if (currentValue) pcSel.value = blocked.has(currentValue) ? '' : currentValue;
  if (!result) setPcHint('Status PC tidak bisa dimuat (sinyal lemah). Server tetap memeriksa saat dikirim.', 'info');
  else {
    const free = PC_COUNT - blocked.size;
    const age = result.stale ? ' (data lama, ' + Math.round((Date.now() - result.t) / 1000) + ' dtk)' : '';
    if (result.stale) setPcHint('Sinyal lemah — menampilkan status terakhir' + age, 'info');
    else setPcHint(blocked.size === 0 ? 'Semua ' + PC_COUNT + ' PC tersedia' : free + ' dari ' + PC_COUNT + ' PC tersedia', free === 0 ? 'warn' : null);
  }
}
pcSel.addEventListener('focus', () => loadPcOptions());
setInterval(() => {
  if (!document.hidden && pageForm.classList.contains('active') && !modal.classList.contains('open') && btn.dataset.sending !== '1') loadPcOptions();
}, window.SIKLAB_CONFIG.pcPollMs);