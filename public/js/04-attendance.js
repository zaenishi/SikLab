'use strict';

// ============================================================
//  ANIMASI ROBOT MENGAMBIL KOTAK  (berjalan PARALEL dengan pengiriman data)
//  Urutan: kotak jatuh & memantul di atas tombol → robot melompat (parabola, bukan melayang)
//  → mendarat (squash) → kedua lengan memeluk kotak → jongkok lalu mengangkat (kotak ikut,
//  bergoyang karena inersia) → berlari keluar layar. Gagal kirim → robot kembali membawa kotak.
// ============================================================
const anim = { speed: 1.25 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const EZ = {
  out: t => 1 - Math.pow(1 - t, 3),
  in: t => t * t,
  io: t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2,
  back: t => { const c1 = 1.6, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }
};
// Tween berbasis rAF; kecepatan bisa dipercepat saat server sudah menjawab.
function tween(ms, fn, ctl) {
  return new Promise(res => {
    let p = 0, last = performance.now();
    const step = now => {
      if (ctl && ctl.cancel) return res();
      p += (now - last) * anim.speed / ms; last = now;
      if (p >= 1) { fn(1); return res(); }
      fn(p); requestAnimationFrame(step);
    };
    fn(0); requestAnimationFrame(step);
  });
}
function boxSvg(w) {
  return `<svg viewBox="0 0 40 34" width="${w}" height="${w * 0.85}" style="display:block;overflow:visible">
    <polygon points="3,9 9,2 31,2 37,9" fill="#ecc88c" stroke="#111" stroke-width="2.4" stroke-linejoin="round"/>
    <rect x="3" y="9" width="34" height="23" rx="1.5" fill="#d9a35b" stroke="#111" stroke-width="2.4"/>
    <rect x="16" y="2" width="8" height="30" fill="#f2c94c" stroke="#111" stroke-width="1.6"/>
    <rect x="26" y="19" width="9" height="8" fill="#fff" stroke="#111" stroke-width="1.3"/>
    <line x1="28" y1="22" x2="33" y2="22" stroke="#111" stroke-width="1"/><line x1="28" y1="24.5" x2="31.5" y2="24.5" stroke="#111" stroke-width="1"/>
  </svg>`;
}

async function runCarry(result, ctl, nodes) {
  const stage = pageForm.querySelector('.mascot-stage');
  const svg = stage.querySelector('.mascot-svg');
  try { btn.scrollIntoView({ block: 'nearest' }); } catch (_) {}
  const btnR = btn.getBoundingClientRect();
  const base = svg.getBoundingClientRect();
  const W = base.width, H = base.height, VW = window.innerWidth;
  const sx0 = clamp(base.left, 4, VW - W - 4);
  const sy0 = clamp(base.top, 4, window.innerHeight - H - 4);

  stage.style.visibility = 'hidden';
  const rig = document.createElement('div');
  rig.style.cssText = `position:fixed;left:${sx0}px;top:${sy0}px;width:${W}px;height:${H}px;z-index:1500;pointer-events:none;transform-origin:50% 84%;will-change:transform;`;
  const flyer = svg.cloneNode(true);
  flyer.style.cssText = 'width:100%;height:100%;overflow:visible;display:block;';
  const bob = flyer.querySelector('.mascot-bob'); if (bob) bob.style.animation = 'none';
  rig.appendChild(flyer);
  document.body.appendChild(rig);
  nodes.push(rig);
  const setRig = (x, y, rot, sx, sy) => { rig.style.transform = `translate(${x}px,${y}px) rotate(${rot}deg) scale(${sx},${sy})`; };
  setRig(0, 0, 0, 1, 1);

  // --- geometri ---
  const boxW = clamp(W * 0.5, 30, 44), boxH = boxW * 0.85;
  const boxLeft = clamp(btnR.left + btnR.width * 0.62, 8, VW - boxW - 8);
  const boxBottom = btnR.top + 1;                       // kotak duduk di tepi atas tombol
  const rigLeftAtBox = Math.max(4, boxLeft - 6 - W * 0.8);
  const rigTopAtBox = boxBottom - H * 0.84;
  const tx = rigLeftAtBox - sx0, ty = rigTopAtBox - sy0;

  // --- kotak di tanah + bayangan ---
  const shadow = document.createElement('div');
  shadow.style.cssText = `position:fixed;z-index:1390;pointer-events:none;left:${boxLeft - 5}px;top:${boxBottom - 4}px;width:${boxW + 10}px;height:8px;border-radius:50%;background:rgba(17,17,17,.35);opacity:0;`;
  const gbox = document.createElement('div');
  gbox.style.cssText = `position:fixed;z-index:1400;pointer-events:none;left:${boxLeft}px;top:${boxBottom - boxH}px;width:${boxW}px;opacity:0;transform-origin:50% 100%;`;
  gbox.innerHTML = boxSvg(boxW);
  document.body.append(shadow, gbox);
  nodes.push(shadow, gbox);

  const drop = 110;
  const dropP = (async () => {
    await tween(430, t => { const y = -drop * (1 - EZ.in(t)); gbox.style.opacity = String(Math.min(1, t * 4)); gbox.style.transform = `translateY(${y}px)`; shadow.style.opacity = String(.35 * EZ.in(t)); }, ctl);
    await tween(150, t => { gbox.style.transform = `translateY(${-8 * Math.sin(Math.PI * t)}px) scale(${1 + .06 * Math.sin(Math.PI * t * 2)},${1 - .08 * Math.sin(Math.PI * t * 2)})`; }, ctl);
    gbox.style.transform = '';
  })();

  // --- A. antisipasi: robot menunduk sebelum melompat ---
  setRobotMood(flyer, 'excited');
  await tween(190, t => setRig(0, 0, 0, 1 + .1 * EZ.out(t), 1 - .14 * EZ.out(t)), ctl);

  // --- B. lompat parabola ke samping kotak (1–2 lompatan) ---
  const dist = Math.hypot(tx, ty);
  const hops = dist > 420 ? 2 : 1;
  let px = 0, py = 0;
  for (let i = 1; i <= hops; i++) {
    const nx = lerp(0, tx, i / hops), ny = lerp(0, ty, i / hops);
    const seg = Math.hypot(nx - px, ny - py);
    const apex = 60 + seg * 0.16;
    const dir = Math.sign(nx - px) || 1;
    await tween(clamp(340 + seg * 0.5, 420, 780), t => {
      const arc = Math.sin(Math.PI * t);
      setRig(lerp(px, nx, lerp(t, EZ.io(t), .5)), lerp(py, ny, t) - 4 * apex * t * (1 - t), dir * 9 * arc * (t < .5 ? 1 : -.4),
        1 - .06 * arc, 1 + .12 * arc);
    }, ctl);
    px = nx; py = ny;
    await tween(130, t => { const k = Math.sin(Math.PI * t); setRig(px, py, 0, 1 + .13 * k, 1 - .13 * k); }, ctl);   // squash saat mendarat
  }
  setRig(tx, ty, 0, 1, 1);
  await dropP;
  if (ctl.cancel) return;

  // --- C. memeluk kotak: lengan dipindah ke lapisan atas lalu diputar ke arah kotak ---
  setRobotMood(flyer, 'focus');
  const tilt = flyer.querySelector('.mascot-tilt');
  const aL = flyer.querySelector('.mascot-arm-l'), aR = flyer.querySelector('.mascot-arm-r');
  if (tilt && aL && aR) {
    tilt.appendChild(aL); tilt.appendChild(aR);
    const opt = { duration: 240 / anim.speed, easing: EASE_OUT, fill: 'forwards' };
    aL.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(-42deg)' }], opt);
    aR.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(42deg)' }], opt);
  }
  await tween(220, t => { const k = EZ.out(t); setRig(tx, ty, 0, 1 + .05 * k, 1 - .1 * k); }, ctl);   // jongkok

  // --- D. angkat: kotak berpindah ke pelukan robot ---
  const gr = gbox.getBoundingClientRect(), rr = rig.getBoundingClientRect();
  const held = document.createElement('div');
  const l0 = gr.left - rr.left, t0 = gr.top - rr.top;
  held.style.cssText = `position:absolute;z-index:5;left:${l0}px;top:${t0}px;width:${boxW}px;transform-origin:50% 60%;`;
  held.innerHTML = boxSvg(boxW);
  rig.appendChild(held);
  gbox.remove();
  const l1 = W / 2 - boxW / 2, t1 = H * 0.66;
  setRobotMood(flyer, 'happy');
  await tween(300, t => {
    const k = EZ.back(t), up = Math.sin(Math.PI * Math.min(1, t * 1.15));
    held.style.left = lerp(l0, l1, k) + 'px';
    held.style.top = lerp(t0, t1, k) - 6 * up + 'px';
    held.style.transform = `rotate(${-4 * up}deg)`;
    shadow.style.opacity = String(.35 * (1 - t));
    setRig(tx, ty - 7 * up, 0, 1.05 - .05 * EZ.out(t), .9 + .13 * EZ.out(t) - .03 * up);
  }, ctl);
  shadow.remove();
  setRig(tx, ty, 0, 1, 1);

  // --- E. berlari keluar layar sambil membawa kotak ---
  const runOff = async () => {
    const xEnd = VW + 30 - sx0, yEnd = ty - 50;
    await tween(760, t => {
      const e = Math.pow(t, 1.5);
      const bobY = Math.abs(Math.sin(t * Math.PI * 4)) * 15 * (1 - .3 * t);
      const lean = 9 * Math.min(1, t * 3);
      setRig(lerp(tx, xEnd, e), lerp(ty, yEnd, e) - bobY, lean, 1, 1);
      held.style.transform = `rotate(${-lean * 1.2 + Math.sin(t * Math.PI * 8) * 3}deg) translateY(${Math.sin(t * Math.PI * 8 + 1) * 1.5}px)`;
    }, ctl);
    return { xEnd, yEnd };
  };
  const out = await runOff();
  if (ctl.cancel) return;

  // --- F. tunggu jawaban server ---
  while (!result.done && !ctl.cancel) await sleep(60);
  if (result.ok || ctl.cancel) return;

  // --- G. gagal: robot kembali membawa kotak, menaruhnya, lalu menggeleng ---
  setRobotMood(flyer, 'sad');
  await tween(700, t => {
    const e = EZ.out(t), bobY = Math.abs(Math.sin(t * Math.PI * 3)) * 12 * (1 - t);
    setRig(lerp(out.xEnd, tx, e), lerp(out.yEnd, ty, e) - bobY, lerp(-8, 0, t), 1, 1);
    held.style.transform = `rotate(${Math.sin(t * Math.PI * 6) * 3}deg)`;
  }, ctl);
  setRig(tx, ty, 0, 1, 1);
  const hr = held.getBoundingClientRect(), r2 = rig.getBoundingClientRect();
  await tween(260, t => {
    const k = EZ.in(t);
    held.style.top = lerp(t1, H * 0.84 - boxH * 0.85 + 2, k) + 'px';
    held.style.left = lerp(l1, W * 0.86, k) + 'px';
    setRig(tx, ty, 0, 1 + .05 * Math.sin(Math.PI * t), 1 - .08 * Math.sin(Math.PI * t));
  }, ctl);
  setRobotMood(flyer, 'confused');
  if (aL && aR) { aL.animate([{ transform: 'rotate(-42deg)' }, { transform: 'rotate(0deg)' }], { duration: 200, fill: 'forwards' }); aR.animate([{ transform: 'rotate(42deg)' }, { transform: 'rotate(0deg)' }], { duration: 200, fill: 'forwards' }); }
  await sleep(450);
  held.style.transition = 'opacity .25s'; held.style.opacity = '0';
  await tween(480, t => { const arc = Math.sin(Math.PI * t); setRig(lerp(tx, 0, EZ.io(t)), lerp(ty, 0, EZ.io(t)) - 4 * 70 * t * (1 - t), -6 * arc, 1, 1 + .1 * arc); }, ctl);
}

async function sendingSequence(sendPromise) {
  const result = { done: false, ok: false, err: null };
  const tracked = sendPromise.then(
    v => { result.done = true; result.ok = true; anim.speed = Math.max(anim.speed, 2.4); return v; },
    e => { result.done = true; result.ok = false; result.err = e; anim.speed = Math.max(anim.speed, 2); }
  );
  if (reduceMotion() || document.hidden) { await tracked; return result; }
  anim.speed = 1.25;
  const ctl = { cancel: false }, nodes = [];
  const stage = pageForm.querySelector('.mascot-stage');
  try {
    await Promise.race([runCarry(result, ctl, nodes), sleep(12000)]);
  } catch (_) { /* animasi tidak boleh menggagalkan pengiriman */ }
  finally {
    ctl.cancel = true;
    nodes.forEach(n => n.remove());
    stage.style.visibility = 'visible';
  }
  await tracked;
  return result;
}

// ============================================================
//  PENGIRIMAN
// ============================================================
let pendingStart = null;   // sessionId dipakai ulang saat "Kirim lagi" → server mencegah data ganda
function sessionIdFor(key) {
  if (!pendingStart || pendingStart.key !== key) pendingStart = { key, sessionId: genSessionId() };
  return pendingStart.sessionId;
}

function storeSession(payload, data) {
  const now = Date.now();
  try {
    localStorage.setItem('lastSubmit', String(now));
    localStorage.setItem('sessionStart', String(now));
    localStorage.setItem('sessionNama', payload.nama);
    localStorage.setItem('sessionKelas', payload.kelas);
    localStorage.setItem('sessionTujuan', payload.tujuan);
    localStorage.setItem('sessionId', payload.sessionId);
    localStorage.setItem('lastNama', payload.nama);
    localStorage.setItem('lastKelas', payload.kelas);
    if (payload.mode === 'representative') {
      localStorage.setItem('sessionMode', 'representative');
      localStorage.setItem('sessionJumlahPc', String(payload.jumlahPc || 0));
      localStorage.setItem('sessionPcIds', JSON.stringify(data.pcIds || []));
      localStorage.removeItem('sessionPcId');
    } else {
      localStorage.setItem('sessionMode', 'individual');
      localStorage.setItem('sessionPcId', payload.pcId);
      localStorage.removeItem('sessionPcIds');
      localStorage.removeItem('sessionJumlahPc');
    }
  } catch (_) {}
  bumpDailyCount();
}

function explainError(err, payload) {
  const code = err && err.code;
  if (code === 'PC_BUSY') return { text: (payload.pcId || 'PC') + ' baru saja dipakai orang lain. Pilih PC lain.', refresh: true };
  if (code === 'PC_OFFLINE') return { text: (payload.pcId || 'PC') + ' sedang offline. Pilih PC lain.', refresh: true };
  if (code === 'NO_PC') return { text: (err.message || 'PC kosong tidak cukup.'), refresh: true };
  if (code === 'RATE_LIMIT') return { text: 'Terlalu banyak pengiriman dari jaringan ini. Tunggu sebentar lalu coba lagi.' };
  if (code === 'NETWORK') return { text: 'Tidak ada koneksi internet. Datamu aman di form — tekan Kirim lagi setelah tersambung.' };
  if (code === 'TIMEOUT' || (err && err.retryable)) return { text: 'Sinyal lemah / server lambat. Datamu aman di form — tekan Kirim lagi.' };
  return { text: (err && err.message) || 'Gagal mengirim. Coba lagi.' };
}

f.addEventListener('submit', async (e) => {
  e.preventDefault();
  hideMsg();
  if (f.website.value) return;
  if (btn.dataset.sending === '1') return;
  try {
    const last = +localStorage.getItem('lastSubmit') || 0;
    if (Date.now() - last < COOLDOWN_MS) { showMsg('Tunggu sebentar sebelum mengirim lagi.', 'err'); return; }
  } catch (_) {}

  const nama = f.nama.value.trim();
  const kelas = f.kelas.value;
  let tujuan = f.tujuan.value;
  const mode = currentMode;

  if (!nama || !kelas || !tujuan) {
    showMsg('Lengkapi nama, kelas, dan tujuan.', 'err');
    mascotSay('Isi nama, kelas, dan tujuan dulu.', 'confused', 4000);
    return;
  }
  if (nama.length < 2) { showMsg('Nama minimal 2 karakter.', 'err'); return; }
  if (tujuan === 'Lainnya') {
    const t = inputLain.value.trim();
    if (!t) { showMsg('Isi keterangan tujuan lainnya.', 'err'); inputLain.focus(); return; }
    tujuan = 'Lainnya: ' + t;
  }

  let payload;
  if (mode === 'representative') {
    const jumlahEl = $('inputJumlahPc');
    const jumlahPc = parseInt(jumlahEl ? jumlahEl.value : '', 10);
    if (!Number.isInteger(jumlahPc) || jumlahPc < 1 || jumlahPc > PC_COUNT) {
      showMsg('Jumlah PC harus bilangan bulat 1–' + PC_COUNT + '.', 'err');
      if (jumlahEl) jumlahEl.focus();
      mascotSay('Jumlah PC tidak valid. Isi angka 1 sampai ' + PC_COUNT + '.', 'confused', 4000);
      return;
    }
    payload = { type: 'start', mode, sessionId: sessionIdFor(['r', nama, kelas, tujuan, jumlahPc].join('|')), nama, kelas, tujuan, jumlahPc };
  } else {
    const pcId = pcSel.value;
    if (!pcId) { showMsg('Pilih PC yang dipakai.', 'err'); pcSel.focus(); return; }
    payload = { type: 'start', mode, sessionId: sessionIdFor(['i', nama, kelas, tujuan, pcId].join('|')), nama, kelas, tujuan, pcId };
  }

  // Tanda tangan: dipakai dari perangkat; jika belum ada, minta digambar SEKALI (tombol dikunci selama itu).
  btn.disabled = true;
  let paraf = window.SigPad ? SigPad.getCached() : '';
  if (!paraf && window.SigPad) {
    const r = await SigPad.request();
    paraf = r.status === 'saved' ? r.dataUrl : '';
  }
  if (paraf) payload.paraf = paraf;

  btn.dataset.sending = '1';
  btn.innerHTML = '<span class="spinner"></span>MENGIRIM...';
  const origText = 'Kirim Kehadiran';

  // Permintaan dikirim SEKARANG, animasi hanya berjalan di sampingnya.
  const request = SikApi.post('/api/visit', payload, {
    timeoutMs: 14000, retries: 2, retryDelay: 1000,
    onRetry: (n, max) => {
      btn.innerHTML = '<span class="spinner"></span>SINYAL LEMAH, ULANGI ' + n + '/' + max + '...';
      mascotSay('Sinyal lemah, aku coba lagi...', 'confused', 3000);
    }
  });

  const res = await sendingSequence(request);
  btn.dataset.sending = '0';

  if (res.ok) {
    const data = await request;
    pendingStart = null;
    storeSession(payload, data);
    if (data.warn === 'paraf_dropped') {
      if (window.SigPad) SigPad.clearCached();
      showToast({ message: 'Tanda tangan tidak tersimpan (terlalu rumit). Gambar ulang saat kunjungan berikutnya.', type: 'info', duration: 5000 });
    }
    const btnRect = btn.getBoundingClientRect();
    confettiBurst(btnRect.left + btnRect.width / 2, btnRect.top);
    showToast({ message: mode === 'representative' ? 'Kunjungan perwakilan berhasil dicatat!' : 'Kehadiran berhasil dicatat!', type: 'ok' });

    runScene(async () => {
      const clone = $('mushroomTpl').content.firstElementChild.cloneNode(true);
      clone.classList.add('duo-item');
      const vw = window.innerWidth, vh = window.innerHeight, size = vw < 480 ? 80 : 100;
      const x = vw / 2 - size / 2, y = vh * 0.5;
      clone.style.cssText = `width:${size}px;height:${size}px;left:0;top:0;opacity:0;transform:translate(${x}px,${y}px);transform-origin:center bottom;`;
      const mb = clone.querySelector('.mush-bob'); if (mb) mb.style.animation = 'none';
      document.body.appendChild(clone);
      setMushroomMood(clone, 'happy');
      await clone.animate([{ opacity: 0, transform: `translate(${x}px,${y + 20}px) scale(0.5)` }, { opacity: 1, transform: `translate(${x}px,${y}px) scale(1)` }], { duration: 260, easing: EASE_OVER, fill: 'forwards' }).finished;
      await sleep(300);
      await clone.animate([{ opacity: 1 }, { opacity: 0, transform: `translate(${x}px,${y - 30}px) scale(0.7)` }], { duration: 300, easing: EASE_IN, fill: 'forwards' }).finished;
      clone.remove();
    });

    f.reset();
    refreshDateTimeFields();
    lainWrap.classList.remove('open');
    inputLain.required = false;
    initPcOptions();
    nameReacted = false;
    if (window.SigPad) SigPad.refresh();

    await transitionToSession({
      start: +localStorage.getItem('sessionStart') || Date.now(),
      nama: localStorage.getItem('sessionNama') || nama,
      kelas: localStorage.getItem('sessionKelas') || kelas,
      tujuan: localStorage.getItem('sessionTujuan') || tujuan,
      mode: localStorage.getItem('sessionMode') || mode,
      pcId: localStorage.getItem('sessionPcId') || payload.pcId || ''
    });
    startTimer(+localStorage.getItem('sessionStart') || Date.now());
    setupSessionMascots();
    startHeartbeat();
  } else {
    const info = explainError(res.err, payload);
    showMsg(info.text, 'err');
    showToast({ message: info.text, type: 'err', duration: 4500 });
    mascotSay(info.text, 'confused', 5000);
    if (info.refresh) { if (mode === 'individual') pcSel.value = ''; loadPcOptions(true); }
    btn.disabled = false;
    btn.textContent = origText;
    setConn(SikApi.net.state);
  }
});
