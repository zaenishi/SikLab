'use strict';

// ============ ACTIVITY TRACK ============
function markActivity(){ lastUserActivityAt = Date.now(); }
['click','keydown','input','touchstart'].forEach(ev => document.addEventListener(ev, markActivity, {passive:true}));

// ============ ROBOT ACTIONS ============
async function actionWave(root){
  const arm = root.querySelector('.mascot-arm-r');
  if (!arm) return;
  setRobotMood(root, 'happy');
  await arm.animate([{transform:'rotate(0deg)'},{transform:'rotate(-95deg)'}], {duration:280, easing:EASE_OVER, fill:'forwards'}).finished;
  await arm.animate([
    {transform:'rotate(-95deg)'},{transform:'rotate(-115deg)'},{transform:'rotate(-75deg)'},
    {transform:'rotate(-115deg)'},{transform:'rotate(-75deg)'},{transform:'rotate(-115deg)'},{transform:'rotate(-95deg)'}
  ], {duration:900, easing:'ease-in-out', fill:'forwards'}).finished;
  await arm.animate([{transform:'rotate(-95deg)'},{transform:'rotate(5deg)'},{transform:'rotate(0deg)'}], {duration:320, easing:EASE_OVER, fill:'forwards'}).finished;
}
async function actionSpin(root){
  setRobotMood(root, 'dizzy');
  await root.animate([{transform:'rotate(0deg)'},{transform:'rotate(-30deg)'}], {duration:180, easing:'ease-in', fill:'forwards'}).finished;
  await root.animate([
    {transform:'rotate(-30deg) scale(1)'},{transform:'rotate(180deg) scale(1.08)'},
    {transform:'rotate(380deg) scale(0.95)'},{transform:'rotate(360deg) scale(1)'}
  ], {duration:900, easing:EASE_IO, fill:'forwards'}).finished;
}
async function actionJump(root){
  setRobotMood(root, 'excited');
  await root.animate([{transform:'translateY(0) scale(1,1)'},{transform:'translateY(6px) scale(1.15,0.85)'}], {duration:160, easing:'ease-out', fill:'forwards'}).finished;
  await root.animate([
    {transform:'translateY(6px) scale(1.15,0.85)'},{transform:'translateY(-38px) scale(0.85,1.2)', offset:0.6},{transform:'translateY(-32px) scale(1,1)'}
  ], {duration:360, easing:EASE_OVER, fill:'forwards'}).finished;
  await root.animate([{transform:'translateY(-32px) scale(1,1)'},{transform:'translateY(0) scale(1,1)'}], {duration:260, easing:'ease-in', fill:'forwards'}).finished;
  await root.animate([{transform:'translateY(0) scale(1,1)'},{transform:'translateY(4px) scale(1.18,0.82)'},{transform:'translateY(0) scale(1,1)'}], {duration:380, easing:EASE_OVER, fill:'forwards'}).finished;
}
async function actionShake(root){
  setRobotMood(root, 'angry');
  await root.animate([
    {transform:'translateX(0) rotate(0deg)'},{transform:'translateX(-8px) rotate(-5deg)'},{transform:'translateX(8px) rotate(5deg)'},
    {transform:'translateX(-6px) rotate(-4deg)'},{transform:'translateX(6px) rotate(4deg)'},{transform:'translateX(-3px) rotate(-2deg)'},
    {transform:'translateX(3px) rotate(2deg)'},{transform:'translateX(0) rotate(0deg)'}
  ], {duration:700, easing:'ease-in-out', fill:'forwards'}).finished;
}
async function actionDance(root){
  setRobotMood(root, 'happy');
  const armR = root.querySelector('.mascot-arm-r'), armL = root.querySelector('.mascot-arm-l');
  for (let c = 0; c < 2; c++) {
    await Promise.all([
      root.animate([{transform:'translateX(0) rotate(0deg)'},{transform:'translateX(-6px) rotate(-6deg)'},{transform:'translateX(6px) rotate(6deg)'},{transform:'translateX(0) rotate(0deg)'}], {duration:800, easing:'ease-in-out', fill:'forwards'}).finished,
      armR ? armR.animate([{transform:'rotate(0deg)'},{transform:'rotate(-60deg)'},{transform:'rotate(0deg)'},{transform:'rotate(-60deg)'},{transform:'rotate(0deg)'}], {duration:800, easing:'ease-in-out', fill:'forwards'}).finished : Promise.resolve(),
      armL ? armL.animate([{transform:'rotate(0deg)'},{transform:'rotate(60deg)'},{transform:'rotate(0deg)'},{transform:'rotate(60deg)'},{transform:'rotate(0deg)'}], {duration:800, easing:'ease-in-out', fill:'forwards'}).finished : Promise.resolve()
    ]);
  }
}
async function actionPoint(root){
  const arm = root.querySelector('.mascot-arm-r');
  if (!arm) return;
  setRobotMood(root, 'excited');
  await arm.animate([{transform:'rotate(0deg)'},{transform:'rotate(10deg)'},{transform:'rotate(-100deg)'}], {duration:340, easing:EASE_OVER, fill:'forwards'}).finished;
  await sleep(500);
  await arm.animate([{transform:'rotate(-100deg)'},{transform:'rotate(0deg)'}], {duration:280, easing:EASE_IN, fill:'forwards'}).finished;
}
async function actionFacepalm(root){
  const arm = root.querySelector('.mascot-arm-r');
  setRobotMood(root, 'sad');
  if (arm) {
    await arm.animate([{transform:'rotate(0deg)'},{transform:'rotate(-160deg)'}], {duration:350, easing:EASE_OVER, fill:'forwards'}).finished;
    const tilt = root.querySelector('.mascot-tilt');
    if (tilt) tilt.animate([{transform:'rotate(0deg)'},{transform:'rotate(8deg)'}], {duration:300, easing:'ease-out', fill:'forwards'});
    await sleep(800);
    await arm.animate([{transform:'rotate(-160deg)'},{transform:'rotate(0deg)'}], {duration:350, fill:'forwards'}).finished;
    if (tilt) tilt.animate([{transform:'rotate(8deg)'},{transform:'rotate(0deg)'}], {duration:300, fill:'forwards'});
  }
}
async function actionShrug(root){
  const armL = root.querySelector('.mascot-arm-l'), armR = root.querySelector('.mascot-arm-r');
  setRobotMood(root, 'confused');
  await Promise.all([
    armL ? armL.animate([{transform:'rotate(0deg)'},{transform:'rotate(70deg)'}], {duration:300, easing:EASE_OVER, fill:'forwards'}).finished : Promise.resolve(),
    armR ? armR.animate([{transform:'rotate(0deg)'},{transform:'rotate(-70deg)'}], {duration:300, easing:EASE_OVER, fill:'forwards'}).finished : Promise.resolve(),
    root.animate([{transform:'translateY(0)'},{transform:'translateY(-6px)'},{transform:'translateY(0)'}], {duration:300, easing:EASE_OVER, fill:'forwards'}).finished
  ]);
  await sleep(700);
  await Promise.all([
    armL ? armL.animate([{transform:'rotate(70deg)'},{transform:'rotate(0deg)'}], {duration:300, easing:'ease-out', fill:'forwards'}).finished : Promise.resolve(),
    armR ? armR.animate([{transform:'rotate(-70deg)'},{transform:'rotate(0deg)'}], {duration:300, easing:'ease-out', fill:'forwards'}).finished : Promise.resolve()
  ]);
}
async function actionSleep(root){
  setRobotMood(root, 'sleepy');
  const stage = root.closest('.mascot-stage');
  const tilt = root.querySelector('.mascot-tilt');
  if (tilt) tilt.animate([{transform:'rotate(0deg)'},{transform:'rotate(10deg)'}], {duration:800, easing:'ease-in', fill:'forwards'});
  if (stage) for (let i = 0; i < 3; i++) {
    await sleep(500);
    const z = document.createElement('div');
    z.className = 'zzz-bubble';
    z.textContent = 'z';
    z.style.right = (i * 8) + 'px';
    z.style.top = (i * 10) + 'px';
    stage.appendChild(z);
    setTimeout(() => z.remove(), 2000);
  }
  await sleep(1200);
  if (tilt) tilt.animate([{transform:'rotate(10deg)'},{transform:'rotate(-3deg)'},{transform:'rotate(0deg)'}], {duration:500, easing:EASE_OVER, fill:'forwards'});
  await sleep(400);
  setRobotMood(root, 'normal');
}
async function actionSassy(root){
  setRobotMood(root, 'sassy');
  const armL = root.querySelector('.mascot-arm-l'), armR = root.querySelector('.mascot-arm-r');
  await Promise.all([
    armL ? armL.animate([{transform:'rotate(0deg)'},{transform:'rotate(65deg)'}], {duration:300, easing:EASE_OVER, fill:'forwards'}).finished : Promise.resolve(),
    armR ? armR.animate([{transform:'rotate(0deg)'},{transform:'rotate(-65deg)'}], {duration:300, easing:EASE_OVER, fill:'forwards'}).finished : Promise.resolve(),
    root.animate([{transform:'rotate(0deg)'},{transform:'rotate(-8deg)'},{transform:'rotate(8deg)'},{transform:'rotate(-8deg)'},{transform:'rotate(0deg)'}], {duration:1200, easing:'ease-in-out', fill:'forwards'}).finished
  ]);
  await Promise.all([
    armL ? armL.animate([{transform:'rotate(65deg)'},{transform:'rotate(0deg)'}], {duration:300, easing:'ease-out', fill:'forwards'}).finished : Promise.resolve(),
    armR ? armR.animate([{transform:'rotate(-65deg)'},{transform:'rotate(0deg)'}], {duration:300, easing:'ease-out', fill:'forwards'}).finished : Promise.resolve()
  ]);
}
const ROBOT_ACTIONS = {wave:actionWave, spin:actionSpin, jump:actionJump, shake:actionShake, dance:actionDance, point:actionPoint, facepalm:actionFacepalm, shrug:actionShrug, sleep:actionSleep, sassy:actionSassy};
async function playRobotAction(root, action){
  if (!root || reduceMotion()) return;
  const fn = ROBOT_ACTIONS[action];
  if (!fn) return;
  try { await fn(root); } catch(_){}
}

// ============ MUSHROOM ACTIONS ============
async function mushHop(root){
  setMushroomMood(root, 'happy');
  await root.animate([
    {transform:'translateY(0) scale(1,1)'},{transform:'translateY(3px) scale(1.15,0.85)'}
  ], {duration:120, easing:'ease-out', fill:'forwards'}).finished;
  await root.animate([
    {transform:'translateY(3px) scale(1.15,0.85)'},{transform:'translateY(-16px) scale(0.9,1.1)', offset:0.6},{transform:'translateY(-12px) scale(1,1)'}
  ], {duration:260, easing:EASE_OVER, fill:'forwards'}).finished;
  await root.animate([
    {transform:'translateY(-12px) scale(1,1)'},{transform:'translateY(0) scale(1.1,0.9)'},{transform:'translateY(0) scale(1,1)'}
  ], {duration:300, easing:EASE_OVER, fill:'forwards'}).finished;
}
async function mushGiggle(root){
  setMushroomMood(root, 'happy');
  for (let i = 0; i < 3; i++) {
    await root.animate([
      {transform:'rotate(-6deg) translateY(0)'},{transform:'rotate(6deg) translateY(-4px)'},{transform:'rotate(-6deg) translateY(0)'}
    ], {duration:400, easing:'ease-in-out', fill:'forwards'}).finished;
  }
  await root.animate([{transform:'rotate(-6deg)'},{transform:'rotate(0deg)'}], {duration:200, fill:'forwards'}).finished;
}
async function mushWiggle(root){
  setMushroomMood(root, 'mischief');
  const armL = root.querySelector('.mush-arm-l'), armR = root.querySelector('.mush-arm-r');
  await Promise.all([
    root.animate([{transform:'rotate(0deg)'},{transform:'rotate(-10deg)'},{transform:'rotate(10deg)'},{transform:'rotate(-10deg)'},{transform:'rotate(0deg)'}], {duration:800, easing:'ease-in-out', fill:'forwards'}).finished,
    armL ? armL.animate([{transform:'rotate(0deg)'},{transform:'rotate(-50deg)'},{transform:'rotate(0deg)'}], {duration:800, easing:'ease-in-out', fill:'forwards'}).finished : Promise.resolve(),
    armR ? armR.animate([{transform:'rotate(0deg)'},{transform:'rotate(50deg)'},{transform:'rotate(0deg)'}], {duration:800, easing:'ease-in-out', fill:'forwards'}).finished : Promise.resolve()
  ]);
}
async function mushSpin(root){
  setMushroomMood(root, 'mischief');
  await root.animate([
    {transform:'rotate(0deg) scale(1)'},{transform:'rotate(180deg) scale(1.15)'},{transform:'rotate(360deg) scale(1)'}
  ], {duration:900, easing:EASE_IO, fill:'forwards'}).finished;
}
async function mushScared(root){
  setMushroomMood(root, 'scared');
  await root.animate([
    {transform:'translateX(0) rotate(0deg)'},{transform:'translateX(-5px) rotate(-4deg)'},
    {transform:'translateX(5px) rotate(4deg)'},{transform:'translateX(-4px) rotate(-3deg)'},
    {transform:'translateX(4px) rotate(3deg)'},{transform:'translateX(0) rotate(0deg)'}
  ], {duration:500, easing:'ease-in-out', fill:'forwards'}).finished;
}
const MUSH_ACTIONS = {hop:mushHop, giggle:mushGiggle, wiggle:mushWiggle, spin:mushSpin, scared:mushScared};
async function playMushAction(root, action){
  if (!root || reduceMotion()) return;
  const fn = MUSH_ACTIONS[action];
  if (!fn) return;
  try { await fn(root); } catch(_){}
}

// ============ CLICK REACTIONS ============
if (robotStage) robotStage.addEventListener('click', async () => {
  if (directorBusy) return;
  if (btn.dataset.sending === '1') return;
  if (btn.dataset.cooldown === '1') { mascotSay('Masih cooldown, sabar ya...', 'sleepy', 2500); return; }
  const pool = ['wave','wave','jump','dance','spin','point','sassy','facepalm','shrug'];
  const action = pickRandom(pool);
  const root = pageForm.querySelector('.mascot-svg');
  let nama = '';
  try { nama = localStorage.getItem('lastNama') || ''; } catch(_){}
  const msgs = {
    wave: nama ? ['Hai ' + nama + '!','Eh ' + nama + ' datang!','Halo lagi, ' + nama + '~'] : ['Hai hai! Aku KIK~','Halo! Senang ketemu.','Selamat datang di lab!'],
    spin: ['Wush wush~','Wee pusing...','Liat kecepatanku!','Spin time!'],
    jump: ['Hup!','Yey!','Ayo semangat!','Hoi hoi!'],
    shake: ['Hmph!','Grrr!','Jangan gitu ah','Aku gak suka!'],
    dance: ['Asyik~','Joget dulu yuk!','Yiihaa!','Musiknya mana?'],
    point: ['Itu tuh!','Lihat deh!','Nah, gitu!','Hey, liat sini!'],
    facepalm: ['Ya ampun...','Astaga...','Duh gimana sih','Kok gitu...'],
    shrug: ['Yaudah gimana?','Bingung juga','Hmm...','Gatau deh~'],
    sassy: ['Hmph!','Hari gini?','Yee~','Sok tau ah']
  };
  mascotSay(pickRandom(msgs[action] || ['Hmm?']), action === 'shake' ? 'angry' : 'happy', 2500);
  await playRobotAction(root, action);
});

// ============ DIRECTOR / SCENE RUNNER ============
function sceneBlocked(){
  if (directorBusy) return true;
  if (reduceMotion()) return true;
  if (document.hidden) return true;
  if (!pageForm.classList.contains('active')) return true;
  if (modal.classList.contains('open') || statsModal.classList.contains('open') ||
      pinModal.classList.contains('open') || adminModal.classList.contains('open')) return true;
  if (btn.dataset.sending === '1' || btn.dataset.cooldown === '1') return true;
  return false;
}
async function runScene(fn){
  if (sceneBlocked()) return false;
  directorBusy = true;
  try { await fn(); return true; }
  catch(_) { return false; }
  finally { directorBusy = false; lastSceneAt = Date.now(); }
}

// ============ MOMO CAMEO (misterius, sekali-sekali) ============
async function momoCameo(){
  return runScene(async () => {
    const robotSvg = pageForm.querySelector('.mascot-svg');
    if (!robotSvg) return;

    // Clone Momo dari template (bukan dari stage yang hidden)
    const mushTpl = $('mushroomTpl');
    const mushClone = mushTpl.content.firstElementChild.cloneNode(true);
    mushClone.classList.add('duo-item');

    const vw = window.innerWidth, vh = window.innerHeight;
    const scale = vw < 480 ? 0.85 : vw < 900 ? 1.0 : 1.2;
    const mushSize = 100 * scale;
    const groundY = Math.min(vh * 0.62, vh - 160);
    const fromLeft = Math.random() < 0.5;
    const startX = fromLeft ? -mushSize - 40 : vw + 40;
    const revealX = vw / 2 - mushSize / 2;

    mushClone.style.cssText = `width:${mushSize}px;height:${mushSize}px;left:0;top:0;opacity:0;transform:translate(${startX}px,${groundY}px) scale(${scale});transform-origin:center bottom;`;
    const mBob = mushClone.querySelector('.mush-bob');
    if (mBob) mBob.style.animation = 'none';
    document.body.appendChild(mushClone);
    setMushroomMood(mushClone, 'mischief');

    // Bubble helper
    const bubbles = [];
    function bubble(cx, cy, text, dur){
      const b = document.createElement('div');
      b.className = 'duo-speech';
      b.textContent = text;
      b.style.left = cx + 'px';
      b.style.top = cy + 'px';
      document.body.appendChild(b);
      bubbles.push(b);
      requestAnimationFrame(() => b.classList.add('show'));
      setTimeout(() => {
        b.classList.remove('show');
        setTimeout(() => b.remove(), 300);
      }, dur || 1400);
    }
    function sparkleAt(cx, cy){
      for (let i = 0; i < 8; i++) {
        const s = document.createElement('div');
        s.className = 'spark';
        s.textContent = '✦';
        s.style.left = cx + 'px';
        s.style.top = cy + 'px';
        s.style.opacity = '0';
        document.body.appendChild(s);
        const angle = (Math.PI * 2 * i) / 8;
        const dist = 40 + Math.random() * 30;
        const dx = Math.cos(angle) * dist;
        const dy = Math.sin(angle) * dist - 20;
        s.animate([
          {transform:'translate(-50%,-50%) scale(0.3)', opacity:0},
          {transform:`translate(calc(-50% + ${dx*0.6}px),calc(-50% + ${dy*0.6}px)) scale(1.2)`, opacity:1, offset:0.5},
          {transform:`translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) scale(0.4)`, opacity:0}
        ], {duration:700, easing:EASE_OUT, fill:'forwards'});
        setTimeout(() => s.remove(), 750);
      }
    }

    try {
      // === SCENE: Momo muncul samar dari sisi ===
      await mushClone.animate([
        {opacity:0, transform:`translate(${startX}px,${groundY}px) scale(${scale})`},
        {opacity:0.6, transform:`translate(${(startX + revealX)/2}px,${groundY - 20}px) scale(${scale})`, offset:0.5},
        {opacity:1, transform:`translate(${revealX}px,${groundY}px) scale(${scale})`}
      ], {duration:900, easing:EASE_OUT, fill:'forwards'}).finished;

      // === SCENE: Momo intip & lirik robot ===
      bubble(revealX + mushSize/2, groundY - 90, '...', 1000);
      const tilt = mushClone.querySelector('.mush-tilt');
      if (tilt) await tilt.animate([
        {transform:'rotate(0deg)'},{transform:'rotate(-10deg)'},
        {transform:'rotate(6deg)'},{transform:'rotate(0deg)'}
      ], {duration:900, easing:'ease-in-out', fill:'forwards'}).finished;

      // === SCENE: Robot sadar, menoleh ===
      setRobotMood(robotSvg, 'confused');
      const rtilt = robotSvg.querySelector('.mascot-tilt');
      if (rtilt) await rtilt.animate([
        {transform:'rotate(0deg)'},{transform:'rotate(-6deg)'},{transform:'rotate(6deg)'},{transform:'rotate(0deg)'}
      ], {duration:800, easing:'ease-in-out', fill:'forwards'}).finished;

      // === SCENE: Momo geli sendiri lalu menghilang ===
      bubble(revealX + mushSize/2, groundY - 90, 'hihi~', 1000);
      setMushroomMood(mushClone, 'happy');
      await mushClone.animate([
        {transform:`translate(${revealX}px,${groundY}px) scale(${scale})`},
        {transform:`translate(${revealX}px,${groundY - 20}px) scale(${scale}) rotate(-6deg)`, offset:0.3},
        {transform:`translate(${revealX}px,${groundY - 14}px) scale(${scale}) rotate(6deg)`, offset:0.6},
        {transform:`translate(${revealX}px,${groundY}px) scale(${scale})`}
      ], {duration:600, easing:'ease-in-out', fill:'forwards'}).finished;

      // === SCENE: Momo menghilang dalam kilau ===
      sparkleAt(revealX + mushSize/2, groundY + mushSize*0.3);
      await mushClone.animate([
        {opacity:1, transform:`translate(${revealX}px,${groundY}px) scale(${scale})`},
        {opacity:0.9, transform:`translate(${revealX}px,${groundY - 30}px) scale(${scale*1.05}) rotate(-10deg)`},
        {opacity:0, transform:`translate(${revealX}px,${groundY - 60}px) scale(${scale*0.6}) rotate(-20deg)`}
      ], {duration:600, easing:EASE_IN, fill:'forwards'}).finished;

      // === SCENE: Robot bingung, menghela bahu ===
      const msgs = ['Eh, tadi ada yang lewat...', 'Momo? Hmm...', 'Aku lihat jamur tadi...', 'Aneh, ada yang ngintip.'];
      setSpeech(pickRandom(msgs));
      await actionShrug(robotSvg);
      await sleep(400);
      if (pageForm.classList.contains('active') && btn.dataset.sending !== '1') {
        setRobotMood(robotSvg, 'normal');
        setSpeech(defaultIdleText());
      }
    } catch(_){}
    finally {
      bubbles.forEach(b => b.remove());
      if (mushClone.parentNode) mushClone.remove();
    }
  });
}

// ============ ROBOT CENTER GAG (sapaan tengah layar) ============
async function robotCenterGag(){
  return runScene(async () => {
    const svg = pageForm.querySelector('.mascot-svg');
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const vw = window.innerWidth, vh = window.innerHeight;

    const wrapper = document.createElement('div');
    wrapper.style.cssText = `position:fixed;left:${rect.left}px;top:${rect.top}px;width:${rect.width}px;height:${rect.height}px;z-index:2500;pointer-events:none;`;
    const clone = svg.cloneNode(true);
    const bob = clone.querySelector('.mascot-bob');
    if (bob) bob.style.animation = 'none';
    wrapper.appendChild(clone);
    document.body.appendChild(wrapper);

    const origOpacity = robotStage.style.opacity;
    robotStage.style.opacity = '0';

    const targetX = (vw / 2) - rect.left - (rect.width / 2);
    const targetY = (vh / 2) - rect.top - (rect.height / 2) - 100;

    let bubble = null;
    try {
      // Crouch
      await clone.animate([{transform:'scale(0.95,1.05) translateY(4px)'}], {duration:150, fill:'forwards'}).finished;
      // Leap
      await wrapper.animate([
        {transform:'translate(0,0) scale(1) rotate(0deg)', opacity:1},
        {transform:`translate(${targetX * 0.4}px,${targetY * 0.5 - 60}px) scale(1.2) rotate(-120deg)`, opacity:1, offset:0.4},
        {transform:`translate(${targetX * 0.85}px,${targetY * 0.9 - 20}px) scale(1.5) rotate(-300deg)`, opacity:1, offset:0.75},
        {transform:`translate(${targetX}px,${targetY}px) scale(1.6) rotate(-360deg)`, opacity:1}
      ], {duration:1200, easing:EASE_IO, fill:'forwards'}).finished;
      // Landing bob
      await wrapper.animate([
        {transform:`translate(${targetX}px,${targetY}px) scale(1.6)`},
        {transform:`translate(${targetX}px,${targetY + 8}px) scale(1.5,1.65)`},
        {transform:`translate(${targetX}px,${targetY}px) scale(1.6)`}
      ], {duration:450, easing:EASE_OVER, fill:'forwards'}).finished;

      let nama = '';
      try { nama = localStorage.getItem('lastNama') || ''; } catch(_){}
      const msgs = nama
        ? ['Eh ' + nama + ', masih di sini?','Hai ' + nama + '~ lagi apa?','Semangat ya ' + nama + '!','Jangan lupa istirahat, ' + nama]
        : ['Eh masih di sini?','Hai! Lagi apa?','Semangat ya hari ini!','Jangan lupa istirahat~'];
      const msg = pickRandom(msgs);

      bubble = document.createElement('div');
      bubble.className = 'duo-speech';
      bubble.textContent = msg;
      bubble.style.left = '50%';
      bubble.style.top = 'calc(50% + 100px)';
      document.body.appendChild(bubble);
      requestAnimationFrame(() => bubble.classList.add('show'));

      const action = pickRandom(['wave','dance','jump','sassy','point']);
      await playRobotAction(clone, action);
      await sleep(500);

      // Fly back
      await wrapper.animate([
        {transform:`translate(${targetX}px,${targetY}px) scale(1.6) rotate(-360deg)`, opacity:1, offset:0},
        {transform:`translate(${targetX * 0.5}px,${targetY * 0.5 - 80}px) scale(1.3) rotate(-180deg)`, opacity:1, offset:0.5},
        {transform:'translate(0,0) scale(1) rotate(0deg)', opacity:1}
      ], {duration:1000, easing:EASE_OUT, fill:'forwards'}).finished;
      await clone.animate([{transform:'translateY(0) scale(1,1)'},{transform:'translateY(3px) scale(1.1,0.9)'},{transform:'translateY(0) scale(1,1)'}], {duration:350, easing:EASE_OVER, fill:'forwards'}).finished;
    } catch(_){}
    finally {
      if (bubble) {
        bubble.classList.remove('show');
        setTimeout(() => bubble.remove(), 300);
      }
      wrapper.remove();
      robotStage.style.opacity = origOpacity;
    }
  });
}

// ============ SCENE SCHEDULER ============
async function sceneScheduler(){
  if (directorBusy) return;
  if (Date.now() - lastSceneAt < 30000) return;
  if (sceneBlocked()) return;
  const roll = Math.random();
  if (roll < 0.55) await momoCameo();
  else await robotCenterGag();
}
setInterval(sceneScheduler, 12000);

// ============ IDLE CHATTER ============
const IDLE_MSGS = [
  'Eh, aku suka warna oranye. Kamu warna favoritmu apa?',
  'Tahu gak, PC di lab ini dipakai ratusan siswa tiap minggu.',
  'Kalau ada error, baca pesannya baik-baik ya.',
  'Save dulu file-mu sebelum lanjut. Pengalaman pahit.',
  'Lab ini punya 44 PC. Semua dirawat tiap bulan.',
  'Jangan lupa minum air putih ya.',
  'Istirahat mata tiap 20 menit, aturan 20-20-20 ya.',
  'Keyboard qwerty itu dari zaman mesin ketik, tahu gak?',
  'Fakta random: mouse pertama tahun 1964 bentuknya kotak kayu.',
  'Bug pertama di komputer itu ngengat asli, tahun 1947.',
  'Kalau capek, minum air sama tarik napas ya.',
  'Aku suka ngobrol sama kamu. Seru!'
];
setInterval(() => {
  if (reduceMotion() || !pageForm.classList.contains('active') || document.hidden) return;
  if (directorBusy) return;
  if (modal.classList.contains('open') || statsModal.classList.contains('open')) return;
  if (btn.dataset.sending === '1' || btn.dataset.cooldown === '1' || msg.classList.contains('visible')) return;
  if (Date.now() - lastUserActivityAt < 45000) return;
  mascotSay(pickRandom(IDLE_MSGS), 'normal', 6000);
}, 55000);

// Blink
(function blink(){
  const delay = 4000 + Math.random() * 2000;
  setTimeout(() => {
    if (!document.hidden && pageForm.classList.contains('active') && !reduceMotion()) {
      const root = pageForm.querySelector('.mascot-svg');
      const eye = root && root.querySelector('.eye-right-shape');
      const normal = root && root.querySelector('.eye-normal');
      if (eye && normal && normal.style.opacity !== '0') {
        eye.animate([{transform:'scaleY(1)'},{transform:'scaleY(0.1)'},{transform:'scaleY(1)'}], {duration:120, easing:'ease-in-out'});
      }
    }
    blink();
  }, delay);
})();
