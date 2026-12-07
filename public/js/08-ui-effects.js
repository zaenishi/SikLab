'use strict';

// ============ CUSTOM CONFIRM ============
function customConfirm(opts){
  return new Promise((resolve) => {
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop open';
    backdrop.style.zIndex = '3200';
    const card = document.createElement('div');
    card.className = 'modal-card';
    card.style.maxWidth = '400px';
    card.style.transform = 'translateY(0) scale(1)';
    card.innerHTML = `
      <div style="text-align:center;margin-bottom:14px">
        <div class="dialog-mascot" style="display:inline-block;width:64px;height:64px;margin-bottom:8px"></div>
        <h2 style="font-family:'Space Grotesk';font-size:16px;margin:0 0 6px;text-transform:uppercase;letter-spacing:-.3px">${escapeHtml(opts.title || 'Konfirmasi')}</h2>
        <p style="font-size:13px;color:var(--muted);margin:0;line-height:1.5">${escapeHtml(opts.message || '')}</p>
      </div>
      <div class="modal-actions">
        <button type="button" class="action-btn secondary" data-dialog="cancel">${escapeHtml(opts.cancelText || 'Batal')}</button>
        <button type="button" class="action-btn ${opts.danger ? 'danger' : ''}" data-dialog="confirm">${escapeHtml(opts.confirmText || 'Ya')}</button>
      </div>
    `;
    const mini = card.querySelector('.dialog-mascot');
    const tpl = $('mascotTpl');
    if (mini && tpl) {
      mini.appendChild(tpl.content.cloneNode(true));
      const s = mini.querySelector('.mascot-svg');
      if (s) {
        const bob = s.querySelector('.mascot-bob');
        if (bob) bob.style.animationDuration = '2s';
        setRobotMood(s, opts.mood || 'confused');
      }
    }
    backdrop.appendChild(card);
    document.body.appendChild(backdrop);
    const cleanup = (r) => { backdrop.style.opacity = '0'; setTimeout(() => backdrop.remove(), 200); resolve(r); };
    card.querySelector('[data-dialog="cancel"]').addEventListener('click', () => cleanup(false));
    card.querySelector('[data-dialog="confirm"]').addEventListener('click', () => cleanup(true));
    backdrop.addEventListener('click', (e) => { if (e.target === backdrop) cleanup(false); });
  });
}

// ============ TOAST ============
function showToast(opts){
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  const t = document.createElement('div');
  t.className = 'toast toast-' + (opts.type || 'info');
  const icons = {ok:'✓', err:'!', info:'i', warn:'!'};
  t.innerHTML = `<span class="toast-icon">${icons[opts.type || 'info']}</span><span>${escapeHtml(opts.message || '')}</span>`;
  container.appendChild(t);
  requestAnimationFrame(() => t.classList.add('show'));
  setTimeout(() => {
    t.classList.remove('show');
    setTimeout(() => t.remove(), 300);
  }, opts.duration || 3000);
}

// ============ CONFETTI ============
function confettiBurst(x, y){
  if (reduceMotion()) return;
  const colors = ['#e85d2f','#f2c94c','#111','#15803d','#f5e9d4','#d94435'];
  for (let i = 0; i < 32; i++) {
    const piece = document.createElement('div');
    piece.className = 'confetti-piece';
    const size = 6 + Math.random() * 8;
    piece.style.cssText = `left:${x}px;top:${y}px;width:${size}px;height:${size}px;background:${colors[i % colors.length]};border:1.5px solid #111;border-radius:1px;`;
    document.body.appendChild(piece);
    const angle = (Math.PI * 2 * i) / 32 + Math.random() * 0.5;
    const velocity = 180 + Math.random() * 220;
    const dx = Math.cos(angle) * velocity;
    const dy = Math.sin(angle) * velocity - 150;
    const rot = Math.random() * 720 - 360;
    piece.animate([
      {transform:'translate(0,0) rotate(0) scale(1)', opacity:1},
      {transform:`translate(${dx*0.6}px,${dy}px) rotate(${rot*0.5}deg) scale(1)`, opacity:1, offset:0.6},
      {transform:`translate(${dx}px,${dy + 250}px) rotate(${rot}deg) scale(0.6)`, opacity:0}
    ], {duration:1600, easing:EASE_OUT, fill:'forwards'});
    setTimeout(() => piece.remove(), 1700);
  }
}

// ============ BOOT ============
function boot(){
  let start = 0;
  try { start = +localStorage.getItem('sessionStart') || 0; } catch(_){}
  if (start) {
    pageForm.classList.remove('active');
    pageSession.classList.add('active');
    populateSession({
      start,
      nama: localStorage.getItem('sessionNama') || '—',
      kelas: localStorage.getItem('sessionKelas') || '—',
      tujuan: localStorage.getItem('sessionTujuan') || '—',
      pcId: localStorage.getItem('sessionPcId') || '—'
    });
    startTimer(start);
    setupSessionMascots();
    startHeartbeat();
  } else {
    prefillForm();
    const g = greetByTime();
    setTimeout(() => setSpeech(g), 400);
    loadPcOptions();
  }
}
boot();
