'use strict';

// ============ TRANSITIONS ============
async function transitionToSession(data){
  const formInner = pageForm.querySelector('.page-inner');
  const sessionInner = pageSession.querySelector('.page-inner');
  populateSession(data);
  if (reduceMotion()) { pageForm.classList.remove('active'); pageSession.classList.add('active'); return; }
  await formInner.animate([{opacity:1, transform:'translateX(0)'},{opacity:0, transform:'translateX(-50px)'}], {duration:260, easing:EASE_IO, fill:'forwards'}).finished;
  pageForm.classList.remove('active');
  pageSession.classList.add('active');
  await sessionInner.animate([{opacity:0, transform:'translateX(40px)'},{opacity:1, transform:'translateX(0)'}], {duration:260, easing:EASE_IO, fill:'forwards'}).finished;
  const sesR = pageSession.querySelector('.mascot-svg');
  if (sesR) sesR.animate([{transform:'translate(-30px,-60px) rotate(-15deg)', opacity:0},{transform:'translate(-8px,-12px) rotate(-3deg)', opacity:1, offset:0.7},{transform:'translate(0,0) rotate(0)', opacity:1}], {duration:500, easing:EASE_IO, fill:'forwards'});
  timerValue.animate([{opacity:0, transform:'translateY(10px)'},{opacity:1, transform:'translateY(0)'}], {duration:400, easing:EASE_IO, fill:'forwards'});
}
async function transitionToForm(){
  const sessionInner = pageSession.querySelector('.page-inner');
  const formInner = pageForm.querySelector('.page-inner');
  if (reduceMotion()) { pageSession.classList.remove('active'); pageForm.classList.add('active'); return; }
  await sessionInner.animate([{opacity:1, transform:'translateX(0)'},{opacity:0, transform:'translateX(50px)'}], {duration:260, easing:EASE_IO, fill:'forwards'}).finished;
  pageSession.classList.remove('active');
  pageForm.classList.add('active');
  await formInner.animate([{opacity:0, transform:'translateX(-40px)'},{opacity:1, transform:'translateX(0)'}], {duration:260, easing:EASE_IO, fill:'forwards'}).finished;
  const r = pageForm.querySelector('.mascot-svg');
  if (r) setRobotMood(r, 'normal');
}

// ============ PREFILL ============
function prefillForm(){
  refreshDateTimeFields();
  let n = '', k = '';
  try { n = localStorage.getItem('lastNama') || ''; k = localStorage.getItem('lastKelas') || ''; } catch(_){}
  if (n && !f.nama.value) f.nama.value = n;
  if (k && !f.kelas.value) f.kelas.value = k;
  if (n && k) setSpeech(pickRandom(['Halo lagi, ' + n + '! Siap belajar?','Hai ' + n + '! Pilih PC & tujuan ya.','Selamat datang kembali, ' + n + '!']));
  else setSpeech('Halo! Isi datamu sebelum masuk lab.');
}

// ============ SESSION ============
let timerInterval = null;
function populateSession(data){
  sesName.textContent = data.nama || '—';
  sesClass.textContent = data.kelas || '—';
  sesTujuan.textContent = data.tujuan || '—';
  const mode = data.mode || localStorage.getItem('sessionMode') || 'individual';
  if (mode === 'representative') {
    let pcIds = [];
    try { pcIds = JSON.parse(localStorage.getItem('sessionPcIds') || '[]'); } catch(_){}
    const jumlah = localStorage.getItem('sessionJumlahPc') || pcIds.length || '';
    if (pcIds.length) {
      sesPc.textContent = jumlah + ' PC';
      sesPc.title = pcIds.join(', ');
    } else {
      sesPc.textContent = jumlah ? jumlah + ' PC' : '—';
    }
  } else {
    sesPc.textContent = data.pcId || '—';
    sesPc.title = data.pcId || '';
  }
  sesMulai.textContent = fmtTime(data.start);
}
function startTimer(startTime){
  clearInterval(timerInterval);
  const tick = () => { timerValue.textContent = fmtDur(Date.now() - startTime); };
  tick();
  timerInterval = setInterval(tick, 1000);
}
function setupSessionMascots(){
  const r = pageSession.querySelector('.mascot-svg');
  if (r) { setRobotMood(r, 'session'); const b = r.querySelector('.mascot-bob'); if (b) b.style.animation = 'none'; }
}
setInterval(() => {
  if (reduceMotion() || !pageSession.classList.contains('active')) return;
  const r = pageSession.querySelector('.mascot-svg');
  if (r) {
    if (Math.random() < 0.5) {
      const t = r.querySelector('.mascot-tilt');
      if (t) t.animate([{transform:'rotate(0deg)'},{transform:'rotate(4deg)'},{transform:'rotate(0deg)'}], {duration:900, easing:'ease-in-out'});
    } else {
      const e = r.querySelector('.eye-session');
      if (e) e.animate([{transform:'scaleY(1)'},{transform:'scaleY(0.15)'},{transform:'scaleY(1)'}], {duration:150, easing:'ease-in-out'});
    }
  }
}, 12000);

// ============ CHECKLIST MODAL ============
let currentStep = 0, modalOpening = false, ending = false;
const stepMascotStates = ['happy','focus','normal','happy'];
function openModal(){
  if (ending || modalOpening || modal.classList.contains('open')) return;
  let has = false;
  try { has = !!localStorage.getItem('sessionStart'); } catch(_){}
  if (!has) return;
  modalOpening = true;
  currentStep = 0;
  resetSteps();
  modal.classList.add('open');
  if (!reduceMotion()) reactModalMascot(0);
  setTimeout(() => { modalOpening = false; }, 400);
}
function closeModal(){ modal.classList.remove('open'); }
function resetSteps(){
  modalSteps.querySelectorAll('.modal-step').forEach((s, i) => { s.classList.remove('active','leaving'); if (i === 0) s.classList.add('active'); });
  modalProgress.querySelectorAll('.dot').forEach((d, i) => { d.classList.toggle('active', i === 0); d.classList.toggle('done', false); });
  currentStep = 0;
}
function goToStep(n){
  if (ending) return;
  const steps = Array.from(modalSteps.querySelectorAll('.modal-step'));
  const cur = steps.findIndex(s => s.classList.contains('active'));
  if (cur === n || n < 0 || n >= steps.length) return;
  steps.forEach(s => s.classList.remove('active','leaving'));
  if (cur >= 0) { steps[cur].classList.add('leaving'); setTimeout(() => steps[cur].classList.remove('leaving'), 400); }
  steps[n].classList.add('active');
  modalProgress.querySelectorAll('.dot').forEach((d, i) => { d.classList.toggle('active', i === n); d.classList.toggle('done', i < n); });
  if (n === 3) populateSummary();
  reactModalMascot(n);
}
function reactModalMascot(n){
  const r = pageSession.querySelector('.mascot-svg');
  if (r) setRobotMood(r, stepMascotStates[n] || 'normal');
}
function populateSummary(){
  const start = +localStorage.getItem('sessionStart') || Date.now();
  const nama = localStorage.getItem('sessionNama') || '—';
  const kelas = localStorage.getItem('sessionKelas') || '—';
  const tujuan = localStorage.getItem('sessionTujuan') || '—';
  const mode = localStorage.getItem('sessionMode') || 'individual';
  let pcDisplay = '—';
  if (mode === 'representative') {
    let pcIds = [];
    try { pcIds = JSON.parse(localStorage.getItem('sessionPcIds') || '[]'); } catch(_){}
    const jumlah = localStorage.getItem('sessionJumlahPc') || pcIds.length || '';
    pcDisplay = jumlah ? jumlah + ' PC' : (pcIds.join(', ') || '—');
  } else {
    pcDisplay = localStorage.getItem('sessionPcId') || '—';
  }
  const dur = Date.now() - start;
  sessionSummary.innerHTML = `
    <div class="row"><span class="k">Nama</span><span class="v">${escapeHtml(nama)}</span></div>
    <div class="row"><span class="k">Kelas</span><span class="v">${escapeHtml(kelas)}</span></div>
    <div class="row"><span class="k">${mode === 'representative' ? 'Jumlah PC' : 'PC'}</span><span class="v">${escapeHtml(pcDisplay)}</span></div>
    <div class="row"><span class="k">Tujuan</span><span class="v">${escapeHtml(tujuan)}</span></div>
    <div class="row"><span class="k">Durasi</span><span class="v">${fmtDur(dur)}</span></div>
    <div class="row"><span class="k">Mulai</span><span class="v">${fmtTime(start)}</span></div>
    <div class="row"><span class="k">Selesai</span><span class="v">${fmtTime(Date.now())}</span></div>
  `;
}
modal.addEventListener('click', (e) => {
  if (ending) return;
  const act = e.target.closest('[data-act]');
  if (!act) { if (e.target === modal) closeModal(); return; }
  if (act.disabled) return;
  const a = act.dataset.act;
  if (a === 'close') closeModal();
  else if (a === 'next') goToStep(currentStep + 1);
  else if (a === 'confirm') endSession();
});
modal.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !ending) closeModal(); });
new MutationObserver(() => {
  const a = modalSteps.querySelector('.modal-step.active');
  if (a) currentStep = +a.dataset.step;
}).observe(modalSteps, {subtree:true, attributes:true, attributeFilter:['class']});
$('btnEnd').addEventListener('click', openModal);

// ============ END SESSION ============
// Sesi ditutup di perangkat SEKETIKA; pengiriman ke server lewat Outbox (tahan sinyal jelek).
async function endSession(){
  if (ending) return;
  ending = true;
  modal.querySelectorAll('button').forEach(b => { b.disabled = true; });
  try {
    closeModal();
    const end = Date.now();
    const start = +localStorage.getItem('sessionStart') || end;
    const nama = localStorage.getItem('sessionNama') || '—';
    const kelas = localStorage.getItem('sessionKelas') || '—';
    const tujuan = localStorage.getItem('sessionTujuan') || '—';
    const mode = localStorage.getItem('sessionMode') || 'individual';
    const sessionId = localStorage.getItem('sessionId') || '';
    let pcId = localStorage.getItem('sessionPcId') || '';
    let pcIds = [];
    try { pcIds = JSON.parse(localStorage.getItem('sessionPcIds') || '[]'); } catch(_){}
    if (mode === 'representative' && !pcId) pcId = pcIds[0] || '';

    try {
      const hist = JSON.parse(localStorage.getItem('labHistory') || '[]');
      hist.unshift({nama, kelas, tujuan, pcId, mode, pcIds, mulai:start, selesai:end, durasi:end - start, time:fmtDateTime(start)});
      localStorage.setItem('labHistory', JSON.stringify(hist.slice(0, 30)));
    } catch(_){}
    ['sessionStart','sessionNama','sessionKelas','sessionTujuan','sessionPcId','sessionId','sessionMode','sessionPcIds','sessionJumlahPc'].forEach(k => { try { localStorage.removeItem(k); } catch(_){} });
    stopHeartbeat();

    if (/^S-[A-Za-z0-9-]{8,80}$/.test(sessionId)) {
      Outbox.add('/api/visit', { type:'end', sessionId, selesai:new Date(end).toISOString() });
      Outbox.flush().then(sent => {
        updateOutboxNote();
        if (!sent && Outbox.size()) showToast({message:'Sinyal lemah: sesi tersimpan & akan dikirim otomatis.', type:'info', duration:4500});
      });
    }

    clearInterval(timerInterval);
    await transitionToForm();
    prefillForm();
    loadHistory();
    loadPcOptions(true);
    try {
      const last = +localStorage.getItem('lastSubmit') || 0;
      if (Date.now() - last < COOLDOWN_MS) startCooldown(last);
      else { btn.disabled = false; btn.textContent = 'Kirim Kehadiran'; }
    } catch(_) { btn.disabled = false; btn.textContent = 'Kirim Kehadiran'; }
    showMsg('Sesi berakhir dan dicatat.', 'ok');
    showToast({message:'Sesi selesai, terima kasih!', type:'ok'});
    setTimeout(hideMsg, 4000);
  } finally {
    ending = false;
    setTimeout(() => { modal.querySelectorAll('button').forEach(b => { b.disabled = false; }); }, 500);
  }
}

// ============ MULTI-TAB ============
window.addEventListener('storage', (e) => {
  if (e.key === 'sessionStart' || e.key === 'sessionEnd') {
    const start = +localStorage.getItem('sessionStart') || 0;
    if (start) {
      if (!pageSession.classList.contains('active')) {
        const data = {
          start,
          nama: localStorage.getItem('sessionNama') || '—',
          kelas: localStorage.getItem('sessionKelas') || '—',
          tujuan: localStorage.getItem('sessionTujuan') || '—',
          mode: localStorage.getItem('sessionMode') || 'individual',
          pcId: localStorage.getItem('sessionPcId') || '—'
        };
        transitionToSession(data).then(() => { startTimer(start); setupSessionMascots(); });
      } else startTimer(start);
    } else if (pageSession.classList.contains('active')) {
      transitionToForm().then(() => prefillForm());
    }
  }
  if (e.key === 'labHistory' || e.key === 'visitCount_' + new Date().toDateString()) {
    loadHistory();
    try { dailyCount = parseInt(localStorage.getItem(todayKey) || '1', 10); } catch(_){}
    $('visitCount').textContent = dailyCount;
  }
});