'use strict';

// ============ SPEECH (typewriter anti-tabrakan) ============
let speechToken = 0;
let speechSwapTimer = null;
let speechTypingTimer = null;
let speechEpoch = 0;

function stopSpeechTimers(){
  clearTimeout(speechSwapTimer);
  clearTimeout(speechTypingTimer);
  speechSwapTimer = null;
  speechTypingTimer = null;
}

function setSpeech(text, instant){
  if (!speech) return;
  const token = ++speechToken;
  stopSpeechTimers();
  speech.classList.add('fading');

  speechSwapTimer = setTimeout(() => {
    if (token !== speechToken) return;
    speech.classList.remove('fading');

    if (instant || reduceMotion()) {
      speech.textContent = text;
      return;
    }

    speech.textContent = '';
    let i = 0;
    const speed = text.length > 40 ? 16 : 24;

    const typeNext = () => {
      if (token !== speechToken) return;
      if (i >= text.length) {
        speech.textContent = text;
        return;
      }
      speech.textContent += text.charAt(i);
      i++;
      speechTypingTimer = setTimeout(typeNext, speed);
    };

    typeNext();
  }, 120);
}

let sayTimer = null;
let lastUserActivityAt = Date.now();
function defaultIdleText(){
  let n = '';
  try { n = localStorage.getItem('lastNama') || ''; } catch(_){}
  if (n) return 'Halo ' + n + '! Siap belajar hari ini?';
  return 'Halo! Isi datamu sebelum masuk lab.';
}
function mascotSay(text, mood, duration){
  const root = pageForm.querySelector('.mascot-svg');
  if (mood && root) setRobotMood(root, mood);
  const epoch = ++speechEpoch;
  setSpeech(text);
  clearTimeout(sayTimer);
  if (duration) {
    sayTimer = setTimeout(() => {
      if (epoch !== speechEpoch) return;
      if (pageForm.classList.contains('active') && btn.dataset.sending !== '1' && btn.dataset.cooldown !== '1') {
        const root2 = pageForm.querySelector('.mascot-svg');
        if (root2) setRobotMood(root2, 'normal');
        setSpeech(defaultIdleText());
      }
    }, duration);
  }
}
function greetByTime(){
  const h = new Date().getHours();
  const pool = h < 11
    ? ['Selamat pagi! Semangat belajar hari ini.','Pagi! Jangan lupa sarapan ya.','Selamat pagi, siap belajar?']
    : h < 15
    ? ['Selamat siang! Jangan lupa istirahat siang.','Siang! Sudah makan?','Halo siang, semangat ya.']
    : h < 18
    ? ['Selamat sore! Masih semangat?','Sore! Gak kerasa udah sore aja.','Halo sore, ngapain aja tadi?']
    : ['Selamat malam! Jangan begadang ya.','Malam! Masih produktif? Bagus.','Halo malam, jangan lupa istirahat.'];
  let n = '';
  try { n = localStorage.getItem('lastNama') || ''; } catch(_){}
  const g = pickRandom(pool);
  if (n) return g + ' Hai ' + n + ', siap belajar?';
  return g + ' Aku KIK, asisten labmu. Isi data dulu ya.';
}
