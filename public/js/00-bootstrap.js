'use strict';

// ===== KUNCI SCENE DIRECTOR (agar adegan tidak tabrakan) =====
let directorBusy = false;
let lastSceneAt = Date.now();

const $ = id => document.getElementById(id);
const f = $('f'), msg = $('msg'), btn = $('btn'), sel = $('inputKelas');
const pcSel = $('inputPc'), pcHint = $('pcHint'), speech = $('mascotSpeech');
const pageForm = $('pageForm'), pageSession = $('pageSession');
const timerValue = $('timerValue'), sesName = $('sesName'), sesClass = $('sesClass');
const sesTujuan = $('sesTujuan'), sesPc = $('sesPc'), sesMulai = $('sesMulai');
const lainWrap = $('lain-wrap'), inputLain = $('inputLain');
const modal = $('checklistModal'), modalProgress = $('modalProgress');
const modalSteps = $('modalSteps'), sessionSummary = $('sessionSummary');
const menuBtn = $('menuBtn'), menuPopover = $('menuPopover');
const statsModal = $('statsModal'), statsContent = $('statsContent');
const pinModal = $('pinModal'), pinInput = $('pinInput'), pinError = $('pinError'), adminModal = $('adminModal');
const robotStage = $('robotStage'), mushroomStage = $('mushroomStage');

// ============ MOUNT ============
function mountAll(){
  const robotTpl = $('mascotTpl');
  const mushTpl = $('mushroomTpl');
  document.querySelectorAll('[data-mascot]').forEach(s => {
    if (!s.firstElementChild) s.appendChild(robotTpl.content.cloneNode(true));
  });
  document.querySelectorAll('[data-mushroom]').forEach(s => {
    if (!s.firstElementChild) s.appendChild(mushTpl.content.cloneNode(true));
  });
}
mountAll();

// ============ ROBOT MOOD ============
const ROBOT_EYES = ['normal','happy','confused','session','sleepy','angry','dizzy','sad','excited'];
const ROBOT_MAP = {
  'normal':'normal','idle':'normal','focus':'normal','sending':'normal',
  'happy':'happy','success':'happy','confused':'confused','error':'confused',
  'session':'session','sleepy':'sleepy','angry':'angry','dizzy':'dizzy','sad':'sad','excited':'excited',
  'cool':'session','sassy':'happy'
};
const ROBOT_MOUTH = {
  'normal':'M 60 77 Q 65 81 70 77',
  'happy':'M 57 76 Q 65 86 73 76',
  'sad':'M 60 81 Q 65 76 70 81',
  'angry':'M 58 81 Q 65 76 72 81',
  'sleepy':'M 62 79 Q 65 80 68 79',
  'excited':'M 57 74 Q 65 88 73 74',
  'dizzy':'M 57 78 Q 61 75 65 78 Q 69 81 73 78',
  'session':'M 60 79 Q 65 80 70 79',
  'confused':'M 58 78 L 62 80 L 66 78 L 70 80'
};

function setRobotMood(root, mood){
  if (!root) return;
  const active = ROBOT_MAP[mood] || 'normal';
  ROBOT_EYES.forEach(m => {
    const g = root.querySelector('.eye-' + m);
    if (g) g.style.opacity = (m === active) ? '1' : '0';
  });
  const rightEye = root.querySelector('.eye-right-shape');
  if (rightEye) rightEye.style.transform = (mood === 'focus') ? 'scale(1.15)' : '';
  const mouth = root.querySelector('.mascot-mouth');
  if (mouth) mouth.setAttribute('d', ROBOT_MOUTH[active] || ROBOT_MOUTH.normal);
  const tongue = root.querySelector('.mascot-tongue');
  if (tongue) tongue.style.opacity = (mood === 'sassy') ? '1' : '0';
  const browL = root.querySelector('.brow-l'), browR = root.querySelector('.brow-r');
  if (browL && browR) {
    if (active === 'angry') { browL.setAttribute('y1','54'); browL.setAttribute('y2','58'); browR.setAttribute('y1','58'); browR.setAttribute('y2','54'); }
    else if (active === 'sad') { browL.setAttribute('y1','58'); browL.setAttribute('y2','54'); browR.setAttribute('y1','54'); browR.setAttribute('y2','58'); }
    else if (active === 'confused') { browL.setAttribute('y1','55'); browL.setAttribute('y2','53'); browR.setAttribute('y1','56'); browR.setAttribute('y2','56'); }
    else if (active === 'excited') { browL.setAttribute('y1','52'); browL.setAttribute('y2','52'); browR.setAttribute('y1','52'); browR.setAttribute('y2','52'); }
    else { browL.setAttribute('y1','56'); browL.setAttribute('y2','56'); browR.setAttribute('y1','56'); browR.setAttribute('y2','56'); }
  }
  if ((active === 'confused' || active === 'angry') && !reduceMotion()) {
    root.animate([
      {transform:'translateX(0)'},{transform:'translateX(-4px)'},
      {transform:'translateX(4px)'},{transform:'translateX(-3px)'},
      {transform:'translateX(3px)'},{transform:'translateX(0)'}
    ], {duration:300, easing:'ease-out'});
  }
}

// ============ MUSHROOM MOOD ============
function setMushroomMood(root, mood){
  if (!root) return;
  const moodMap = {
    'normal':'eye','happy':'happy','mischief':'mischief','scared':'wide','float':'happy','sleepy':'sleepy','excited':'wide'
  };
  const active = moodMap[mood] || 'eye';
  ['eye','happy','wide','mischief','sleepy'].forEach(m => {
    const g = root.querySelector('.mush-eye-' + m);
    if (g) g.style.opacity = (m === active) ? '1' : '0';
  });
  const mouthMap = {
    'normal':'M 46 72 Q 50 75 54 72','happy':'M 44 71 Q 50 77 56 71',
    'mischief':'M 46 73 Q 50 74 54 71','scared':'M 48 73 Q 50 76 52 73',
    'float':'M 46 72 Q 50 75 54 72','sleepy':'M 47 72 Q 50 73 53 72','excited':'M 44 71 Q 50 78 56 71'
  };
  const mouth = root.querySelector('.mush-mouth');
  if (mouth) mouth.setAttribute('d', mouthMap[mood] || mouthMap.normal);
  const cap = root.querySelector('.mush-cap');
  if (cap) {
    if (mood === 'mischief') cap.animate([{transform:'rotate(0deg)'},{transform:'rotate(-8deg)'},{transform:'rotate(-4deg)'}], {duration:400, easing:EASE_OVER, fill:'forwards'});
    else if (mood === 'scared') cap.animate([{transform:'rotate(0deg)'},{transform:'rotate(0deg) translateY(-2px)'},{transform:'rotate(0deg)'}], {duration:600, easing:'ease-in-out'});
    else cap.animate([{transform:'rotate(0deg)'}], {duration:200, fill:'forwards'});
  }
}
