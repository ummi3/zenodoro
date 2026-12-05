const $ = (id) => document.getElementById(id);

const card = $('card');
const orbWrap = $('orbWrap');
const orb = $('orb');
const eyes = $('eyes');
const eyeEls = [$('eyeL'), $('eyeR')];
const face = $('face');
const bubble = $('bubble');
const timeEl = $('time');
const miniTime = $('miniTime');
const toggleBtn = $('toggle');
const resetBtn = $('reset');
const ringToggle = $('ringToggle');
const ringReset = $('ringReset');
const ringMode = $('ringMode');
const ringExpand = $('ringExpand');

const FOCUS_SEC = 25 * 60;
const BREAK_SEC = 5 * 60;
const BOX = [
  { label: 'breathe in', len: 4 },
  { label: 'hold', len: 4 },
  { label: 'breathe out', len: 4 },
  { label: 'hold', len: 4 }
];
const PHASES = ['ph-in', 'ph-hold', 'ph-out', 'ph-focus', 'ph-break'];

let mode = 'breathe';
let running = false;
let timer = null;
let compact = false;

// breathing state
let boxIdx = 0;
let boxSec = 0;
let rounds = 0;

// focus timer state
let pomoPhase = 'focus';
let pomoLeft = FOCUS_SEC;

// temporary expressions (sparkle, surprised) that override the normal face
let flash = false;
let flashTimer = null;

/* ---------- helpers ---------- */

function setPhase(name) {
  orbWrap.classList.remove(...PHASES);
  orbWrap.classList.add(name);
}

function setFace(name, closed = false) {
  face.className = 'face ' + name + (closed ? ' closed' : '');
}

function baseFace() {
  if (mode === 'breathe') {
    return boxIdx === 1 || boxIdx === 3 ? 'calm' : 'happy';
  }
  return pomoPhase === 'focus' ? 'focus' : 'sleepy';
}

function applyBaseFace() {
  const closed = mode === 'breathe' && boxIdx === 2;
  setFace(baseFace(), closed);
}

function flashFace(name, ms) {
  flash = true;
  setFace(name);
  card.classList.toggle('sparkling', name === 'sparkle');
  clearTimeout(flashTimer);
  flashTimer = setTimeout(() => {
    flash = false;
    card.classList.remove('sparkling');
    applyBaseFace();
  }, ms);
}

function setOrbMotion(seconds, scale) {
  orb.style.transition = seconds
    ? `transform ${seconds}s ease-in-out`
    : 'transform 0.8s ease-out';
  orb.style.transform = `scale(${scale})`;
}

function setBlink(on) {
  eyeEls.forEach((e) => e.classList.toggle('blink', on));
}

// replays a one-off animation class on an element
function playAnim(el, cls) {
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
  el.addEventListener('animationend', () => el.classList.remove(cls), { once: true });
}

function fmt(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function updateButtons() {
  toggleBtn.textContent = running ? 'Pause' : 'Start';
  ringToggle.textContent = running ? '❚❚' : '▶';
  ringToggle.title = running ? 'Pause' : 'Start';
  ringMode.title = mode === 'breathe' ? 'Switch to Focus timer' : 'Switch to breathing';
}

function showTime() {
  timeEl.textContent = mode === 'breathe'
    ? `${rounds} round${rounds === 1 ? '' : 's'}`
    : fmt(pomoLeft);
  miniTime.textContent = fmt(pomoLeft);
  // the timer label only appears in buddy-only mode while a focus timer runs
  card.classList.toggle('show-mini', compact && running && mode === 'pomo');
  updateButtons();
}

// three-note chime, made with Web Audio so no sound files are needed
function chime() {
  try {
    const ac = new AudioContext();
    [523, 659, 784].forEach((freq, i) => {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.frequency.value = freq;
      osc.connect(gain);
      gain.connect(ac.destination);
      const t = ac.currentTime + i * 0.18;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.2, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
      osc.start(t);
      osc.stop(t + 0.5);
    });
  } catch {
    // sound is optional
  }
}

/* ---------- box breathing ---------- */

function boxTick() {
  const step = BOX[boxIdx];

  if (boxSec === 0) {
    if (boxIdx === 0) {
      setPhase('ph-in');
      setOrbMotion(4, 1.3);
    } else if (boxIdx === 2) {
      setPhase('ph-out');
      setOrbMotion(4, 0.82);
    } else {
      setPhase('ph-hold');
    }
    if (!flash) applyBaseFace();
  }

  bubble.textContent = `${step.label} ${step.len - boxSec}`;
  boxSec++;

  if (boxSec >= step.len) {
    boxSec = 0;
    boxIdx = (boxIdx + 1) % BOX.length;
    if (boxIdx === 0) {
      rounds++;
      flashFace('sparkle', 1600);
      showTime();
    }
  }
}

/* ---------- focus timer ---------- */

function pomoPhaseVisuals() {
  setPhase(pomoPhase === 'focus' ? 'ph-focus' : 'ph-break');
  setOrbMotion(0, 1);
  bubble.textContent = pomoPhase === 'focus' ? 'focus time' : 'break time';
  if (!flash) applyBaseFace();
}

function switchPomo() {
  chime();
  playAnim(orbWrap, 'jump');
  pomoPhase = pomoPhase === 'focus' ? 'break' : 'focus';
  pomoLeft = pomoPhase === 'focus' ? FOCUS_SEC : BREAK_SEC;
  flashFace('surprised', 1500);
  pomoPhaseVisuals();
}

function pomoTick() {
  pomoLeft--;
  if (pomoLeft <= 0) switchPomo();
  showTime();
}

/* ---------- controls ---------- */

function start() {
  if (running) return;
  running = true;
  if (mode === 'breathe') {
    boxTick();
    timer = setInterval(boxTick, 1000);
  } else {
    pomoPhaseVisuals();
    timer = setInterval(pomoTick, 1000);
  }
  showTime();
}

function pause() {
  running = false;
  clearInterval(timer);
  timer = null;
  showTime();
}

function reset() {
  pause();
  if (mode === 'breathe') {
    boxIdx = 0;
    boxSec = 0;
    rounds = 0;
    setPhase('ph-hold');
    setOrbMotion(1, 1);
    bubble.textContent = 'ready';
    if (!flash) applyBaseFace();
  } else {
    pomoPhase = 'focus';
    pomoLeft = FOCUS_SEC;
    pomoPhaseVisuals();
  }
  showTime();
}

function setMode(m) {
  if (m === mode) return;
  pause();
  mode = m;
  document.querySelectorAll('.tab').forEach((t) => {
    t.classList.toggle('active', t.dataset.mode === m);
  });
  if (m === 'breathe') {
    boxIdx = 0;
    boxSec = 0;
    setPhase('ph-hold');
    setOrbMotion(1, 1);
    bubble.textContent = 'ready';
    if (!flash) applyBaseFace();
  } else {
    pomoPhase = 'focus';
    pomoLeft = FOCUS_SEC;
    pomoPhaseVisuals();
  }
  showTime();
}

function setCompact(on) {
  compact = on;
  card.classList.toggle('compact', on);
  window.buddy.setCompact(on);
  showTime();
}

toggleBtn.addEventListener('click', () => (running ? pause() : start()));
resetBtn.addEventListener('click', reset);
ringToggle.addEventListener('click', () => (running ? pause() : start()));
ringReset.addEventListener('click', reset);
ringMode.addEventListener('click', () => setMode(mode === 'breathe' ? 'pomo' : 'breathe'));
ringExpand.addEventListener('click', () => setCompact(false));
document.querySelectorAll('.tab').forEach((t) => {
  t.addEventListener('click', () => setMode(t.dataset.mode));
});
$('shrink').addEventListener('click', () => setCompact(true));
$('quit').addEventListener('click', () => window.buddy.quit());

/* ---------- drag the buddy, poke it, and make its eyes follow the cursor ---------- */

let dragging = false;
let startedOnOrb = false;
let moved = 0;
let lastX = 0;
let lastY = 0;

card.addEventListener('mousedown', (e) => {
  if (e.target.closest('button')) return;
  dragging = true;
  moved = 0;
  lastX = e.screenX;
  lastY = e.screenY;
  startedOnOrb = !!e.target.closest('#orbWrap');
});

window.addEventListener('mousemove', (e) => {
  if (dragging) {
    const dx = e.screenX - lastX;
    const dy = e.screenY - lastY;
    lastX = e.screenX;
    lastY = e.screenY;
    moved += Math.abs(dx) + Math.abs(dy);
    if (dx || dy) window.buddy.dragBy(dx, dy);
    return;
  }

  // eyes follow the mouse
  const r = orbWrap.getBoundingClientRect();
  const dx = e.clientX - (r.left + r.width / 2);
  const dy = e.clientY - (r.top + r.height / 2);
  const ox = Math.max(-1, Math.min(1, dx / 120)) * 4;
  const oy = Math.max(-1, Math.min(1, dy / 120)) * 3;
  eyes.style.transform = `translate(${ox.toFixed(1)}px, ${oy.toFixed(1)}px)`;
});

window.addEventListener('mouseup', () => {
  if (dragging && moved < 4 && startedOnOrb) poke();
  dragging = false;
});

function poke() {
  playAnim(orbWrap, 'wiggle');
  card.classList.add('blushing');
  setBlink(true);
  setTimeout(() => setBlink(false), 180);
  flashFace('sparkle', 1200);
  setTimeout(() => card.classList.remove('blushing'), 1500);
}

/* ---------- idle life: blinking ---------- */

setInterval(() => {
  if (Math.random() < 0.75) {
    setBlink(true);
    setTimeout(() => setBlink(false), 140);
  }
}, 2800);

/* ---------- start ---------- */

setPhase('ph-hold');
setFace('happy');
bubble.textContent = 'ready';
showTime();
