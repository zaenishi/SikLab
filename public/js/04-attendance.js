'use strict';

// ============ SENDING SEQUENCE (halus, tanpa teleport) ============
async function sendingSequence(sendFn){
  const stage = pageForm.querySelector('.mascot-stage');
  const svg = stage.querySelector('.mascot-svg');
  const btnRect = btn.getBoundingClientRect();
  if (reduceMotion()) {
    btn.innerHTML = '<span class="spinner"></span>MENGIRIM...';
    try { await sendFn(); return true; } catch(e) { return false; }
  }
  const baseRect = svg.getBoundingClientRect();
  stage.style.visibility = 'hidden';
  const flyer = svg.cloneNode(true);
  flyer.style.cssText = `position:fixed;left:${baseRect.left}px;top:${baseRect.top}px;width:${baseRect.width}px;height:${baseRect.height}px;z-index:1500;pointer-events:none;overflow:visible;margin:0;`;
  document.body.appendChild(flyer);
  const flyerBob = flyer.querySelector('.mascot-bob');
  if (flyerBob) flyerBob.style.animation = 'none';

  const boxSize = 32;
  const boxLeft = Math.min(btnRect.right - 55, window.innerWidth - boxSize - 12);
  const boxTop = Math.max(btnRect.top - 58, 12);
  const box = document.createElement('div');
  box.style.cssText = `position:fixed;z-index:1400;pointer-events:none;width:${boxSize}px;height:${boxSize}px;left:${boxLeft}px;top:${boxTop}px;opacity:0;`;
  box.innerHTML = `<svg viewBox="0 0 32 32" width="${boxSize}" height="${boxSize}"><rect x="2" y="7" width="28" height="22" rx="3" fill="#f2c94c" stroke="#111" stroke-width="3"/><line x1="4" y1="13" x2="28" y2="13" stroke="#111" stroke-width="2"/></svg>`;
  document.body.appendChild(box);

  const boxCX = boxLeft + boxSize/2;
  const boxCY = boxTop + boxSize/2;
  const HAND_X = 110/130, HAND_Y = 86/130;
  const targetDx = boxCX - baseRect.left - HAND_X * baseRect.width;
  const targetDy = boxCY - baseRect.top - HAND_Y * baseRect.height;
  const hoverDx = targetDx - 40;
  const hoverDy = targetDy;

  let fetchPromise = null, ok = true;
  try {
    // Crouch
    const tilt = flyer.querySelector('.mascot-tilt');
    if (tilt) await tilt.animate([{transform:'rotate(0deg)'},{transform:'rotate(8deg)'},{transform:'rotate(4deg)'}], {duration:280, easing:EASE_OUT, fill:'forwards'}).finished;

    // Leap kecil
    await flyer.animate([
      {transform:'translate(0,0) scale(1,1)'},{transform:'translate(0,8px) scale(1.08,0.92)'},{transform:'translate(0,-22px) rotate(-4deg) scale(1,1)'}
    ], {duration:420, easing:EASE_OVER, fill:'forwards'}).finished;

    // Box muncul dengan pop halus + ikut bob
    box.animate([
      {opacity:0, transform:'scale(0.3) rotate(-15deg)'},
      {opacity:1, transform:'scale(1.15) rotate(5deg)', offset:0.7},
      {opacity:1, transform:'scale(1) rotate(0)'}
    ], {duration:300, easing:EASE_OVER, fill:'forwards'});
    await sleep(80);

    // Terbang mendekati kotak (arc)
    await flyer.animate([
      {transform:'translate(0,-22px) rotate(-4deg)'},
      {transform:`translate(${hoverDx*0.5}px,${hoverDy*0.3 - 40}px) rotate(-8deg)`, offset:0.5},
      {transform:`translate(${hoverDx}px,${hoverDy}px) rotate(0deg)`}
    ], {duration:700, easing:EASE_IO, fill:'forwards'}).finished;

    // Hover sebentar (kotak bereaksi)
    await Promise.all([
      flyer.animate([
        {transform:`translate(${hoverDx}px,${hoverDy}px) rotate(0deg) scale(1)`},
        {transform:`translate(${hoverDx-6}px,${hoverDy-6}px) rotate(-4deg) scale(1.03)`}
      ], {duration:240, easing:'ease-in-out', fill:'forwards'}).finished,
      box.animate([
        {transform:'scale(1) rotate(0)'},
        {transform:'scale(1.08) rotate(-4deg)', offset:0.5},
        {transform:'scale(1) rotate(0)'}
      ], {duration:240, easing:'ease-in-out', fill:'forwards'}).finished
    ]);

    // "Ambil": turun sedikit menyentuh kotak
    setRobotMood(flyer, 'focus');
    await flyer.animate([
      {transform:`translate(${hoverDx-6}px,${hoverDy-6}px) rotate(-4deg) scale(1.03)`},
      {transform:`translate(${targetDx}px,${targetDy}px) rotate(2deg) scale(1)`}
    ], {duration:340, easing:EASE_IN, fill:'forwards'}).finished;

    // Recoil kotak saat dipegang
    await box.animate([
      {transform:'translate(0,0) scale(1) rotate(0)'},
      {transform:'translate(-4px,-6px) scale(1.1) rotate(-6deg)', offset:0.5},
      {transform:'translate(0,0) scale(1) rotate(0)'}
    ], {duration:240, easing:EASE_OVER, fill:'forwards'}).finished;

    // Transfer kotak DOM → SVG group
    const flyerAtGrab = flyer.getBoundingClientRect();
    const boxAtGrab = box.getBoundingClientRect();
    const scale = 130 / flyerAtGrab.width;
    const svgX = (boxAtGrab.left - flyerAtGrab.left) * scale;
    const svgY = (boxAtGrab.top - flyerAtGrab.top) * scale;
    const svgW = boxAtGrab.width * scale;
    const svgH = boxAtGrab.height * scale;
    const svgNS = 'http://www.w3.org/2000/svg';
    const bg = document.createElementNS(svgNS, 'g');
    bg.setAttribute('data-box','1');
    const br = document.createElementNS(svgNS, 'rect');
    br.setAttribute('x', svgX); br.setAttribute('y', svgY); br.setAttribute('width', svgW); br.setAttribute('height', svgH);
    br.setAttribute('rx','3'); br.setAttribute('fill','#f2c94c'); br.setAttribute('stroke','#111'); br.setAttribute('stroke-width','3');
    bg.appendChild(br);
    const ll = document.createElementNS(svgNS, 'line');
    ll.setAttribute('x1', svgX + 3); ll.setAttribute('y1', svgY + svgH * 0.35);
    ll.setAttribute('x2', svgX + svgW - 3); ll.setAttribute('y2', svgY + svgH * 0.35);
    ll.setAttribute('stroke','#111'); ll.setAttribute('stroke-width','2');
    bg.appendChild(ll);
    box.remove();
    flyer.appendChild(bg);

    // Sedikit melambung sebelum terbang
    await flyer.animate([
      {transform:`translate(${targetDx}px,${targetDy}px) rotate(2deg) scale(1,1)`, offset:0},
      {transform:`translate(${targetDx}px,${targetDy+6}px) rotate(2deg) scale(1.08,0.92)`, offset:0.2},
      {transform:`translate(${targetDx}px,${targetDy-38}px) rotate(-3deg) scale(0.94,1.06)`, offset:0.85},
      {transform:`translate(${targetDx}px,${targetDy-32}px) rotate(-2deg) scale(1,1)`}
    ], {duration:520, easing:EASE_OVER, fill:'forwards'}).finished;

    // Terbang keluar layar (kanan atas) — FADE OUT, tanpa teleport
    const offX = targetDx + 560;
    const offY = targetDy - 420;
    await flyer.animate([
      {transform:`translate(${targetDx}px,${targetDy-32}px) scale(1) rotate(-2deg)`, opacity:1},
      {transform:`translate(${targetDx+200}px,${targetDy-160}px) scale(0.96) rotate(6deg)`, opacity:1, offset:0.5},
      {transform:`translate(${offX}px,${offY}px) scale(0.9) rotate(14deg)`, opacity:0}
    ], {duration:640, easing:EASE_IN, fill:'forwards'}).finished;

    // Fetch berjalan saat robot "mengantar"
    fetchPromise = sendFn();
    btn.innerHTML = '<span class="spinner"></span>MENGIRIM...';

    await sleep(260);
    try { await fetchPromise; } catch(e) { ok = false; }
    await sleep(ok ? 200 : 400);

    // Kembali dari arah yang sama (kanan atas)
    await flyer.animate([
      {transform:`translate(${offX}px,${offY}px) scale(0.9) rotate(14deg)`, opacity:0},
      {transform:`translate(${targetDx+200}px,${targetDy-160}px) scale(1) rotate(-6deg)`, opacity:1, offset:0.55},
      {transform:'translate(0,0) scale(1) rotate(0deg)', opacity:1}
    ], {duration:1000, easing:EASE_OUT, fill:'forwards'}).finished;

    if (ok) {
      setRobotMood(flyer, 'happy');
      const thumb = flyer.querySelector('.thumb-up');
      if (thumb) thumb.animate([{opacity:0, transform:'scale(0.4)'},{opacity:1, transform:'scale(1)'}], {duration:300, easing:EASE_OVER, fill:'forwards'});
      await flyer.animate([{transform:'translateY(0)'},{transform:'translateY(-6px)'},{transform:'translateY(0)'}], {duration:300, easing:EASE_OVER, fill:'forwards'}).finished;
    } else {
      setRobotMood(flyer, 'confused');
      const thumb = flyer.querySelector('.thumb-up');
      if (thumb) thumb.style.opacity = '0';
      await flyer.animate([
        {transform:'translateY(0) rotate(0deg)'},
        {transform:'translateY(3px) rotate(-2deg)'},
        {transform:'translateY(0) rotate(0deg)'}
      ], {duration:400, easing:'ease-in-out', fill:'forwards'}).finished;
    }
    return ok;
  } catch(e) { return false; }
  finally {
    if (flyer.parentNode) flyer.remove();
    if (box.parentNode) box.remove();
    stage.style.visibility = 'visible';
  }
}

// ============ FETCH ============
async function doFetch(payload){
  const res = await apiPost(payload);
  const now = Date.now();
  try {
    localStorage.setItem('lastSubmit', String(now));
    localStorage.setItem('sessionStart', String(now));
    localStorage.setItem('sessionNama', payload.nama);
    localStorage.setItem('sessionKelas', payload.kelas);
    localStorage.setItem('sessionTujuan', payload.tujuan);
    localStorage.setItem('sessionPcId', payload.pcId);
    localStorage.setItem('sessionId', payload.sessionId);
    localStorage.setItem('lastNama', payload.nama);
    localStorage.setItem('lastKelas', payload.kelas);
  } catch(_){}
  bumpDailyCount();
  return res;
}
async function isPcAvailable(pcId){
  try {
    const res = await apiGet('pcStatus');
    if (!res.ok) return true;
    const data = await res.json();
    if (!data.ok || !Array.isArray(data.pcs)) return true;
    const pc = data.pcs.find(p => p.id === pcId);
    return !pc || pc.status !== 'active';
  } catch(_) { return true; }
}

// ============ SUBMIT ============
f.addEventListener('submit', async (e) => {
  e.preventDefault();
  hideMsg();
  if (f.website.value) return;
  try {
    const last = +localStorage.getItem('lastSubmit') || 0;
    if (Date.now() - last < COOLDOWN_MS) { showMsg('Tunggu sebentar sebelum mengirim lagi.', 'err'); return; }
  } catch(_){}
  const nama = f.nama.value.trim(), kelas = f.kelas.value;
  let tujuan = f.tujuan.value;
  const pcId = pcSel.value;
  if (!nama || !kelas || !tujuan || !pcId) {
    showMsg('Lengkapi semua data termasuk PC yang dipakai.', 'err');
    mascotSay('Isi semua data lalu pilih PC.', 'confused', 4000);
    if (!pcId) pcSel.focus();
    return;
  }
  if (tujuan === 'Lainnya') {
    const t = inputLain.value.trim();
    if (!t) { showMsg('Isi keterangan tujuan lainnya.', 'err'); inputLain.focus(); return; }
    tujuan = 'Lainnya: ' + t;
  }
  btn.disabled = true;
  const available = await isPcAvailable(pcId);
  if (!available) {
    showMsg('PC ' + pcId + ' baru saja dipakai orang lain. Pilih PC lain.', 'err');
    mascotSay('PC ' + pcId + ' sudah dipakai. Pilih PC lain.', 'confused', 4000);
    loadPcOptions();
    btn.disabled = false;
    return;
  }
  const sessionId = genSessionId();
  const mulaiISO = new Date().toISOString();
  const payload = {type:'start', sessionId, nama, kelas, tujuan, pcId, mulai:mulaiISO};
  btn.dataset.sending = '1';
  const origText = 'Kirim Kehadiran';
  btn.textContent = 'MENGIRIM...';
  const ok = await sendingSequence(() => doFetch(payload));
  btn.dataset.sending = '0';
  if (ok) {
    const btnRect = btn.getBoundingClientRect();
    confettiBurst(btnRect.left + btnRect.width / 2, btnRect.top);
    showToast({message:'Kehadiran berhasil dicatat!', type:'ok'});
    // Momo muncul super singkat sebagai cameo sukses
    runScene(async () => {
      const tpl = $('mushroomTpl');
      const clone = tpl.content.firstElementChild.cloneNode(true);
      clone.classList.add('duo-item');
      const vw = window.innerWidth, vh = window.innerHeight;
      const size = vw < 480 ? 80 : 100;
      const x = vw / 2 - size / 2;
      const y = vh * 0.5;
      clone.style.cssText = `width:${size}px;height:${size}px;left:0;top:0;opacity:0;transform:translate(${x}px,${y}px);transform-origin:center bottom;`;
      const mb = clone.querySelector('.mush-bob'); if (mb) mb.style.animation = 'none';
      document.body.appendChild(clone);
      setMushroomMood(clone, 'happy');
      await clone.animate([
        {opacity:0, transform:`translate(${x}px,${y+20}px) scale(0.5)`},
        {opacity:1, transform:`translate(${x}px,${y}px) scale(1.05)`},
        {opacity:1, transform:`translate(${x}px,${y}px) scale(1)`}
      ], {duration:300, easing:EASE_OVER, fill:'forwards'}).finished;
      await sleep(400);
      await clone.animate([{opacity:1},{opacity:0, transform:`translate(${x}px,${y-30}px) scale(0.7)`}], {duration:400, easing:EASE_IN, fill:'forwards'}).finished;
      clone.remove();
    });
    f.reset();
    refreshDateTimeFields();
    lainWrap.classList.remove('open');
    inputLain.required = false;
    initPcOptions();
    nameReacted = false;
    const start = +localStorage.getItem('sessionStart') || Date.now();
    await transitionToSession({
      start,
      nama: localStorage.getItem('sessionNama') || nama,
      kelas: localStorage.getItem('sessionKelas') || kelas,
      tujuan: localStorage.getItem('sessionTujuan') || tujuan,
      pcId: localStorage.getItem('sessionPcId') || pcId
    });
    startTimer(start);
    setupSessionMascots();
  } else {
    showMsg('Gagal mengirim. Periksa koneksi lalu coba lagi.', 'err');
    showToast({message:'Gagal mengirim', type:'err'});
    mascotSay('Gagal mengirim data. Coba lagi.', 'confused', 4000);
    btn.disabled = false;
    btn.textContent = origText;
  }
});
