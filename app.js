'use strict';

/* =====================================================================
   INSTÄLLNINGAR – ändra fritt
   ===================================================================== */

// Miso – maskotbilder (genomskinliga PNG). Originalen ligger i mascot/original/.
// Saknas någon bild visas den inbyggda platshållaren.
const MASCOT_IMAGES = {
  stand:     'mascot/staende.png',        // spelvyn, väntar på svar
  normal:    'mascot/neutral.png',        // garderoben
  glad:      'mascot/glad.png',           // rätt på första försöket (3 KP)
  tumme:     'mascot/tummeupp_glad.png',  // rätt på andra försöket (2 KP)
  cool:      'mascot/tummeupp_cool.png',  // rätt efter hjälp (1 KP)
  fundersam: 'mascot/fundersam.png',      // fel svar
  hoppar:    'mascot/hoppar.png',         // omgången klar
  flagga:    'mascot/flagga.png',         // startskärmen
};
// Utstyrslarna i Misos garderob. Det Miso har på sig syns i hela appen.
// Saknas en bild för ett läge används den närmaste (t.ex. tumme upp i stället för glad).
// Ny utstyrsel: lägg bilderna i mascot/ som läge_namn.png och lägg till en rad i OUTFITS.
function outfit(name) {
  return {
    stand: `mascot/neutral_${name}.png`,     // byt till staende_ när den stående posen finns med kläder
    normal: `mascot/neutral_${name}.png`, flagga: `mascot/neutral_${name}.png`,
    fundersam: `mascot/fundersam_${name}.png`,
    glad: `mascot/tummeupp_${name}.png`, tumme: `mascot/tummeupp_${name}.png`,
    cool: `mascot/tummeupp_${name}.png`, hoppar: `mascot/tummeupp_${name}.png`,
  };
}
// Utstyrslar med bara en bild, där Miso står på alla fyra: samma bild i alla lägen.
function standing(name) {
  const all = Object.fromEntries(Object.keys(MASCOT_IMAGES).map(mood => [mood, `mascot/neutral_${name}.png`]));
  return { ...all, stand: `mascot/staende_${name}.png` };     // samma mått som staende.png
}
// world  = världen den hör till
// levels = så många banor i den världen man behöver silver eller guldstjärna på för att låsa upp
// price  = vad den kostar i Kattpengar (KP) (0 = har man från början)
// face   = var huvudet sitter i neutral-bilden: mitten x, mitten y, storlek (visas i pilen på kartan och i popuper)
const OUTFITS = [
  { id: 'vanlig', name: 'Vanliga Miso',     world: 1, levels: 0, price: 0,   face: [252, 146, 292], images: MASCOT_IMAGES },
  { id: 'keps',   name: 'Keps och ryggsäck', world: 1, levels: 2, price: 50,  face: [252, 146, 292], images: outfit('keps') },
  { id: 'klattrare', name: 'Klättrare', world: 1, levels: 4, price: 80, face: [343, 193, 208], images: standing('klattrare') },
  { id: 'rymd',   name: 'Rymddräkt',        world: 2, levels: 2, price: 120, face: [229, 136, 268], images: outfit('rymd') },
  { id: 'fotboll', name: 'Fotbollsspelare', world: 3, levels: 2, price: 80, face: [341, 189, 208], images: standing('fotboll') },
  { id: 'punkare', name: 'Punkare', world: 3, levels: 4, price: 100, face: [350, 185, 228], images: standing('punkare') },
  { id: 'rosa', name: 'Rosa mysdräkt', world: 4, levels: 2, price: 80, face: [334, 190, 228], images: standing('rosa') },
  { id: 'ninja', name: 'Ninja', world: 4, levels: 4, price: 100, face: [356, 191, 211], images: standing('ninja') },
  { id: 'minecraft', name: 'Minecraft', world: 5, levels: 2, price: 100, face: [345, 194, 204], images: standing('minecraft') },
  { id: 'dracula', name: 'Dracula', world: 5, levels: 4, price: 100, face: [349, 266, 170], images: standing('dracula') },
  { id: 'darth_vader', name: 'Darth Vader', world: 6, levels: 2, price: 120, face: [358, 238, 194], images: standing('darth_vader') },
  { id: 'julgran', name: 'Julgran', world: 7, levels: 2, price: 100, face: [342, 196, 210], images: standing('julgran') },
  { id: 'turtle', name: 'Turtle', world: 7, levels: 4, price: 120, face: [348, 197, 211], images: standing('turtle') },
  { id: 'ufo', name: 'Ufo', world: 8, levels: 2, price: 120, face: [341, 181, 226], images: standing('ufo') },
  { id: 'astrobot', name: 'Astro Bot', world: 8, levels: 4, price: 150, face: [348, 193, 213], images: standing('astrobot') },
];

const HAPPY_MOODS = ['glad', 'tumme', 'cool', 'hoppar'];
const MOOD_FOR_STARS = { 3: 'glad', 2: 'tumme', 1: 'cool' };

const ROUND_LENGTH = 10;          // klockslag per omgång
const MIX_EASIER = 0.4;           // andel tider från lättare nivåer (nivå 2+)

const LEVELS = [
  { id: 1, name: 'Hela och halva',      ex: 'halv tre',        minutes: [0, 30], show: 150 },
  { id: 2, name: 'Fem och tio',         ex: 'tio minuter i fyra',      minutes: [5, 55, 10, 50], show: 230 },
  { id: 3, name: 'Kvart och tjugo',     ex: 'kvart över sex',  minutes: [15, 45, 20, 40], show: 375 },
  { id: 4, name: 'Fem minuter i och över halv', ex: 'fem minuter i halv åtta', minutes: [25, 35], show: 445 },
];


const MEDALS = [
  { min: 1,   emoji: '<span class="star"></span>', name: 'Guldstjärna' },      // full pott (30 av 30). Bilderna ligger i ikoner/
  { min: .66, emoji: '<span class="star silver"></span>', name: 'Silverstjärna' },    // andel av högsta möjliga: 20 av 30
  { min: 0,   emoji: '<span class="star brons"></span>', name: 'Bronsstjärna' },
];
const medalFor = (score, max) => MEDALS.find(m => score / max >= m.min);

// Kattpengar (KP) – myntbilden är ikoner/mynt.png (.coin i style.css).
// I sparad data heter de fortfarande "stars", så att det man redan har tjänat finns kvar.
const COIN = '<span class="coin"></span>';


/* =====================================================================
   Hjälpfunktioner
   ===================================================================== */
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const mod = (a, n) => ((a % n) + n) % n;
const rand = n => Math.floor(Math.random() * n);
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

/* =====================================================================
   Sparad data
   ===================================================================== */
const STORE_KEY = 'klockkul-v1';
const store = (() => {
  const defaults = { stars: 0, spent: 0, owned: [], wearing: 'vanlig', seen: [], told: [], best: {}, world: 1, landed: 0, cleared: 0, master: false, fuel: {}, unlocked: null, showMinutes: true, show24: true, mode: 'ord' };
  try { return Object.assign(defaults, JSON.parse(localStorage.getItem(STORE_KEY) || '{}')); }
  catch { return defaults; }
})();
if (!store.dela3levels) {                 // Grundläggande (förr Dela klockan) gick från 4 till 3 nivåer
  ['dela-1', 'dela-2', 'dela-3', 'dela-4'].forEach(k => delete store.best[k]);
  store.dela3levels = true;
}
if (!store.dela6levels) {                 // Nivå 4 med alla minutvisarens lägen blev nivå 6
  if (store.best['dela-4'] !== undefined) { store.best['dela-6'] = store.best['dela-4']; delete store.best['dela-4']; }
  store.dela6levels = true;
}
if (!store.tenPerLevel) {                 // Banorna gick från 6 till 10 uppgifter: räkna om, så att stjärnor och tank ser likadana ut
  Object.keys(store.best).filter(k => /^w\d/.test(k)).forEach(k => { store.best[k] = Math.round(store.best[k] * 30 / 18); });
  Object.keys(store.fuel).forEach(w => { store.fuel[w] = store.fuel[w] >= 70 ? 120 : Math.round(store.fuel[w] * 100 / 60); });
  store.tenPerLevel = true;
}
if (!store.unlocked) {                    // Kläder som redan var upplåsta innan världarna fanns förblir det
  const passed = Object.values(store.best).filter(s => s >= 20).length;
  store.unlocked = [['keps', 1], ['rymd', 4]].filter(([, n]) => passed >= n).map(([id]) => id);
}
const save = () => { try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch {} };

/* =====================================================================
   Tid → ord / digital
   ===================================================================== */
const HOURS = ['tolv', 'ett', 'två', 'tre', 'fyra', 'fem', 'sex', 'sju', 'åtta', 'nio', 'tio', 'elva'];

// t = minuter efter 12:00 (0–719)
function timeWords(t) {
  const [a, b] = timeParts(t);
  return a ? `${a} ${b}` : b;
}

// Delar upp tiden i minutdel (hör till långa visaren) och timdel (korta visaren)
function timeParts(t) {
  const h = Math.floor(t / 60) % 12, m = t % 60;
  const H = HOURS[h], N = HOURS[(h + 1) % 12];
  return {
    0: ['', H],
    5: ['fem minuter över', H],   10: ['tio minuter över', H],   15: ['kvart över', H],
    20: ['tjugo minuter över', H], 25: ['fem minuter i halv', N], 30: ['halv', N],
    35: ['fem minuter över halv', N], 40: ['tjugo minuter i', N], 45: ['kvart i', N],
    50: ['tio minuter i', N],      55: ['fem minuter i', N],
  }[m];
}

// Minutdelen i minutvisarens färg, "över" och "i" i mörkblått
const minuteWordsHTML = a => a.split(' ').map(w => /^(över|i)$/i.test(w) ? `<span class="c-link">${w}</span>` : `<span class="c-min">${w}</span>`).join(' ');

// Färgkodad text: minutdelen i minutvisarens färg, timmen i timvisarens färg
function wordsHTML(t, capitalize = true) {
  let [a, b] = timeParts(t);
  if (capitalize) { if (a) a = cap(a); else b = cap(b); }
  return (a ? minuteWordsHTML(a) + ' ' : '') + `<span class="c-hour">${b}</span>`;
}

function digitalHTML(t, pm) {
  const [hh, mm] = digital(t, pm).split(':');
  return `<span class="c-hour">${hh}</span>:<span class="c-min">${mm}</span>`;
}

function digital(t, pm) {
  const h24 = Math.floor(t / 60) % 12 + (pm ? 12 : 0);
  return `${String(h24).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
}



/* =====================================================================
   Maskot
   ===================================================================== */
const MASCOT_SVG = `
<svg class="mascot-svg" viewBox="0 0 120 130" aria-hidden="true">
  <ellipse cx="60" cy="124" rx="32" ry="5" fill="rgba(0,0,0,.10)"/>
  <g stroke="#E07A2E" stroke-width="4" stroke-linecap="round">
    <line x1="34" y1="26" x2="40" y2="34"/><line x1="86" y1="26" x2="80" y2="34"/>
  </g>
  <circle cx="30" cy="21" r="11" fill="#FF8C42"/><circle cx="90" cy="21" r="11" fill="#FF8C42"/>
  <ellipse cx="42" cy="118" rx="11" ry="6" fill="#FF8C42"/><ellipse cx="78" cy="118" rx="11" ry="6" fill="#FF8C42"/>
  <circle cx="60" cy="70" r="46" fill="#FFD166" stroke="#FF8C42" stroke-width="6"/>
  <circle cx="60" cy="70" r="36" fill="#FFF3C9"/>
  <circle cx="38" cy="82" r="7" fill="#FF8FAB" opacity=".7"/><circle cx="82" cy="82" r="7" fill="#FF8FAB" opacity=".7"/>
  <!-- normal -->
  <g class="mood m-normal">
    <ellipse cx="47" cy="66" rx="6" ry="8" fill="#3D2C2E"/><ellipse cx="73" cy="66" rx="6" ry="8" fill="#3D2C2E"/>
    <circle cx="49" cy="63" r="2.2" fill="#fff"/><circle cx="75" cy="63" r="2.2" fill="#fff"/>
    <path d="M50 84 Q60 93 70 84" fill="none" stroke="#3D2C2E" stroke-width="4" stroke-linecap="round"/>
  </g>
  <!-- glad -->
  <g class="mood m-glad">
    <path d="M40 67 Q47 58 54 67" fill="none" stroke="#3D2C2E" stroke-width="4.5" stroke-linecap="round"/>
    <path d="M66 67 Q73 58 80 67" fill="none" stroke="#3D2C2E" stroke-width="4.5" stroke-linecap="round"/>
    <path d="M46 80 Q60 100 74 80 Z" fill="#3D2C2E"/><path d="M53 90 Q60 95 67 90 Q60 86 53 90" fill="#FF6B6B"/>
  </g>
  <!-- fundersam -->
  <g class="mood m-fundersam">
    <ellipse cx="47" cy="67" rx="6" ry="7" fill="#3D2C2E"/><ellipse cx="73" cy="67" rx="6" ry="7" fill="#3D2C2E"/>
    <circle cx="49" cy="65" r="2" fill="#fff"/><circle cx="75" cy="65" r="2" fill="#fff"/>
    <path d="M39 55 L54 52" stroke="#3D2C2E" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M66 50 Q74 46 81 52" fill="none" stroke="#3D2C2E" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M50 87 Q55 83 60 87 T70 87" fill="none" stroke="#3D2C2E" stroke-width="4" stroke-linecap="round"/>
  </g>
</svg>`;

let useMascotImages = false;

function initMascots() {
  $$('.mascot-slot').forEach(s => { s.innerHTML = MASCOT_SVG + '<img class="mascot-img" alt="">'; });
  const moods = Object.keys(MASCOT_IMAGES);
  let loaded = 0;
  moods.forEach(m => {
    const img = new Image();
    img.onload = () => {
      if (++loaded === moods.length) {
        useMascotImages = true;
        document.body.classList.add('has-mascot-images');
        $$('.mascot-slot').forEach(s => setMood(s, s.dataset.mood || 'normal', false));
      }
    };
    img.src = MASCOT_IMAGES[m];
  });
  // Förladda Misos egna utstyrslar i bakgrunden så att bytet går direkt
  OUTFITS.filter(isOwned).forEach(o => Object.values(o.images).forEach(src => { new Image().src = src; }));
}

// Centrerar huvudet i den runda ramen. Behövs när Miso står på alla fyra, för då sitter huvudet till höger.
// whole: visa hela Miso, så att dräkten syns.
function frameFace(box, o, whole) {
  const s = box.querySelector('img').style, [cx, cy, size] = o.face, standing = o.images.normal === o.images.glad;
  const w = whole ? 72 : 62 * 460 / size;                 // annars fyller huvudet 62 % av ramen
  const left = whole ? 14 : 50 - cx / 460 * w, top = whole ? 4 : 42 - cy / 460 * w;
  s.cssText = standing ? `position:absolute; margin:0; width:${w}%; left:${left}%; top:${top}%` : '';
}

function setMood(slot, mood, animate = true) {
  slot.dataset.mood = mood;
  if (useMascotImages) slot.querySelector('img').src = wornOutfit().images[mood];
  if (slot.classList.contains('medallion')) frameFace(slot, wornOutfit());
  if (!animate) return;
  slot.classList.remove('bounce', 'tilt');
  void slot.offsetWidth; // starta om animationen
  if (HAPPY_MOODS.includes(mood)) slot.classList.add('bounce');
  if (mood === 'fundersam') slot.classList.add('tilt');
}

/* =====================================================================
   Klockan
   ===================================================================== */
const NS = 'http://www.w3.org/2000/svg';
function el(tag, attrs, parent) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}

let handTime = 0;            // visarnas läge i minuter efter 12:00 (0–719)
let hourHand, minuteHand;

function buildClock() {
  const svg = $('#clock');
  svg.innerHTML = '';
  el('circle', { r: 194, class: 'rim' }, svg);
  el('circle', { r: 169, fill: '#fff', class: 'face' }, svg);
  delaBuildBase(svg);

  const ticks = el('g', {}, svg);
  for (let i = 0; i < 60; i++) {
    const big = i % 5 === 0;
    el('line', {
      class: i % 15 === 0 ? 'tick-q' : big ? 'tick-big' : 'tick-small',
      x1: 0, y1: -165, x2: 0, y2: big ? -150 : -158,
      stroke: big ? '#A9A3B8' : '#DDD9E6', 'stroke-width': big ? 5 : 3, 'stroke-linecap': 'round',
      transform: `rotate(${i * 6})`,
    }, ticks);
  }

  const ring = el('g', { class: 'minute-ring' }, svg);
  for (let i = 0; i < 12; i++) {
    const a = i * 30 * Math.PI / 180;
    el('text', { x: Math.sin(a) * 182, y: -Math.cos(a) * 182, class: 'min-num' }, ring).textContent = i === 0 ? '0' : i * 5;
  }

  const nums = el('g', {}, svg);
  for (let n = 1; n <= 12; n++) {
    const a = n * 30 * Math.PI / 180;
    el('text', { x: Math.sin(a) * 126, y: -Math.cos(a) * 126, class: 'num' }, nums).textContent = n;
  }

  delaBuildTop(svg);

  hourHand = el('g', { class: 'hand hour' }, svg);
  el('line', { x1: 0, y1: 16, x2: 0, y2: -88 }, hourHand);

  minuteHand = el('g', { class: 'hand minute' }, svg);
  el('line', { x1: 0, y1: 22, x2: 0, y2: -140 }, minuteHand);
  el('circle', { cy: -140, r: 13 }, minuteHand);

  // Inre ring med 13–23 och 00 – visas bara i digitalt läge.
  // Ritas ovanpå visarna så att timvisaren aldrig döljer siffran den pekar på.
  const ring24 = el('g', { class: 'hour24-ring' }, svg);
  for (let n = 1; n <= 12; n++) {
    const a = n * 30 * Math.PI / 180;
    el('text', { x: Math.sin(a) * 88, y: -Math.cos(a) * 88, class: 'h24-num' }, ring24).textContent = n === 12 ? '00' : n + 12;
  }

  el('circle', { r: 17, class: 'cap' }, svg);
  el('circle', { r: 6, fill: '#FFFAF1' }, svg);

  applyMinuteRing();
  renderHands(handTime);
  setupDrag(svg);
}

function renderHands(t) {
  hourHand.setAttribute('transform', `rotate(${mod(t, 720) * 0.5})`);
  minuteHand.setAttribute('transform', `rotate(${mod(t, 60) * 6})`);
}

function applyMinuteRing() {
  const wrap = $('#clockWrap'), digitalMode = G.mode === 'digital' && (!G.world || !!currentTask().late);   // 13–24 visas först när det är det man övar på
  wrap.classList.toggle('hide-minutes', !store.showMinutes);
  $('#minToggle').classList.toggle('on', store.showMinutes);
  $('#minToggle').classList.toggle('hidden', G.mode === 'dela' && !(G.task && G.task.kind === 'hand'));
  wrap.classList.toggle('show-24', digitalMode && store.show24);
  $('#h24Toggle').classList.toggle('hidden', !digitalMode);
  $('#h24Toggle').classList.toggle('on', store.show24);
}

const angDiff = (a, b) => { const d = Math.abs(mod(a, 360) - mod(b, 360)); return Math.min(d, 360 - d); };

function setupDrag(svg) {
  let dragging = null;

  const pointInfo = e => {
    const p = svg.createSVGPoint();
    p.x = e.clientX; p.y = e.clientY;
    const q = p.matrixTransform(svg.getScreenCTM().inverse());
    return { angle: mod(Math.atan2(q.x, -q.y) * 180 / Math.PI, 360), r: Math.hypot(q.x, q.y) };
  };

  svg.addEventListener('pointerdown', e => {
    if (G.locked || currentTask().read) return;
    const { angle, r } = pointInfo(e);
    if (r < 18 || r > 205) return;
    if (G.mode === 'dela') {
      if (!delaCanDrag()) return;
      dragging = 'minute';
      svg.setPointerCapture(e.pointerId);
      minuteHand.classList.add('active');
      clearHints();
      move(angle);
      e.preventDefault();
      return;
    }
    const dm = angDiff(angle, mod(handTime, 60) * 6);
    const dh = angDiff(angle, mod(handTime, 720) * 0.5);
    const nearM = dm < 30, nearH = dh < 30 && r < 115;
    if (nearM && nearH) dragging = r < 95 ? 'hour' : 'minute';
    else if (nearH) dragging = 'hour';
    else if (nearM || r >= 115) dragging = 'minute';
    else dragging = dh < dm ? 'hour' : 'minute';

    svg.setPointerCapture(e.pointerId);
    (dragging === 'hour' ? hourHand : minuteHand).classList.add('active');
    clearHints();
    move(angle);
    e.preventDefault();
  });

  const move = angle => {
    if (G.mode === 'dela') { delaMove(angle); return; }
    if (dragging === 'minute') {
      const newMin = mod(Math.round(angle / 30) * 5, 60);       // snäpp till 5 minuter
      let delta = newMin - mod(handTime, 60);
      if (delta > 30) delta -= 60;
      if (delta < -30) delta += 60;
      handTime = mod(handTime + delta, 720);                     // timvisaren följer med
    } else {
      const m = mod(handTime, 60);
      const h = mod(Math.round((angle - m * 0.5) / 30), 12);    // timvisaren hoppar hela timmar
      handTime = h * 60 + m;
    }
    renderHands(handTime);
  };

  svg.addEventListener('pointermove', e => { if (dragging) move(pointInfo(e).angle); });
  const end = () => {
    if (!dragging) return;
    hourHand.classList.remove('active');
    minuteHand.classList.remove('active');
    dragging = null;
  };
  svg.addEventListener('pointerup', end);
  svg.addEventListener('pointercancel', end);
}

function clearHints() { hourHand.classList.remove('hint'); minuteHand.classList.remove('hint'); }

const levelsFor = mode => mode === 'dela' ? DELA_LEVELS : LEVELS;

function animateHandsTo(target, done) {
  const start = handTime;
  handTime = target;
  let diff = mod(target - start, 720);
  if (diff > 360) diff -= 720;
  const t0 = performance.now(), dur = 1400;
  const step = now => {
    const p = Math.min(1, (now - t0) / dur);
    const e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    renderHands(start + diff * e);
    if (p < 1) requestAnimationFrame(step);
    else { renderHands(target); done && done(); }
  };
  requestAnimationFrame(step);
}

/* =====================================================================
   Spelet
   ===================================================================== */
const G = { world: null, mode: 'ord', level: 1, queue: [], index: 0, target: 0, pm: false, attempts: 0, roundStars: 0, results: [], locked: false };

const currentTask = () => G.queue[G.index] || {};

function randomTime(level, avoid) {
  const lv = LEVELS[level - 1];
  for (let tries = 0; tries < 60; tries++) {
    let pool = lv.minutes;
    if (level > 1 && Math.random() < MIX_EASIER) pool = LEVELS.slice(0, level - 1).flatMap(l => l.minutes);
    const t = rand(12) * 60 + pool[rand(pool.length)];
    if (!avoid.includes(t)) return { t, pm: Math.random() < 0.5 };
  }
  return { t: lv.minutes[0], pm: false };
}

// Träna fritt. Banorna på kartan startas med startWorldRound i varldar.js.
function startRound(level) {
  G.world = null;
  G.lowPay = false;
  G.mode = store.mode;
  G.level = level;
  G.queue = [];
  if (G.mode === 'dela') G.queue = delaQueue(level);
  else for (let i = 0; i < ROUND_LENGTH; i++) G.queue.push(randomTime(level, G.queue.slice(-3).map(q => q.t)));
  beginRound();
}

function beginRound() {
  G.index = 0;
  G.roundStars = 0;               // KP man har fått
  G.score = 0;                    // hur bra det gick (3/2/1 per uppgift), avgör medaljen
  G.results = [];
  handTime = 0;
  showScreen('game');
  setDelaView(false);
  renderHands(handTime);
  $('#roundStars').textContent = 0;
  nextQuestion();
}

function nextQuestion() {
  G.attempts = 0;
  G.locked = false;

  let q = currentTask();
  if (q.from !== undefined) handTime = q.from;   // räkna framåt börjar från en viss tid
  if (G.world) G.mode = q.mode;                  // på kartan blandas olika sorters uppgifter
  if (q.read) readNext(q);
  else if (G.mode === 'dela') delaNext(q);
  else {
    setDelaView(false);
    if (mod(q.t, 720) === handTime) {            // visarna får inte redan stå rätt
      if (G.world) handTime = mod(handTime + 195, 720);
      else q = G.queue[G.index] = randomTime(G.level, [handTime]);
    }
    renderHands(handTime);
    G.target = q.t;
    G.pm = q.pm;
    $('#promptLabel').textContent = 'Ställ klockan på';
    const p = $('#prompt');
    if (G.mode === 'digital') { p.innerHTML = digitalHTML(q.t, q.pm); p.classList.add('digital'); }
    else { p.innerHTML = wordsHTML(q.t, false); p.classList.remove('digital'); }
    if (q.kind === 'later') {
      $('#promptLabel').textContent = 'Ställ fram klockan';
      p.innerHTML = `<span class="c-min">${LATER[q.add]}</span>`;
    }
    say(G.index === 0 ? 'Dra i visarna och tryck sedan på den gröna knappen.' : '', '');
  }

  setMood($('#gameMascot'), 'stand', false);
  misoQuote();
  $('#doneBtn').classList.remove('hidden');
  $('#choiceBar').classList.toggle('hidden', !q.read);
  $('#revealBtn').classList.add('hidden');
  $('#nextBtn').classList.add('hidden');
  clearHints();
  applyMinuteRing();
  renderProgress();
}

// Misos småprat i den lilla bubblan bredvid honom. Byts för varje uppgift.
const QUOTES = ['Läget, grabben?', 'Mjau!', 'Det här fixar vi!', 'Ingen brådska!'];
function misoQuote() {
  const lines = [...QUOTES];
  if (!OUTFITS.every(isOwned)) lines.push('Hjälp mig låsa upp nya kläder');
  if (G.world === store.world && !tankFull(G.world)) lines.push('Vi fyller tanken!');
  const q = $('#misoQuote'), others = lines.filter(l => l !== q.textContent);
  q.textContent = G.index === 0 ? 'Hej, jag är Miso!' : others[rand(others.length)];
}

// Uppgiftens tips och felmeddelanden visas i pratbubblan
function say(text, kind) {
  const b = $('#sayText');
  b.innerHTML = text;
  b.className = 'say' + (kind ? ' ' + kind : '');
}

function hourHint(t) {
  const h = Math.floor(t / 60) % 12, m = t % 60;
  const a = h === 0 ? 12 : h, b = (h + 1) % 12 === 0 ? 12 : (h + 1) % 12;
  if (m === 0) return `ska peka rakt på ${a}`;
  if (m === 30) return `ska stå mitt emellan ${a} och ${b}`;
  if (m === 15) return `ska stå strax efter ${a}`;
  if (m === 45) return `ska vara nästan framme vid ${b}`;
  return `ska stå mellan ${a} och ${b}`;
}

function check() {
  if (G.locked) return;
  const q = currentTask(), mascot = $('#gameMascot');
  if (q.read && !G.choice) { say('Välj ett av svaren först.', ''); return; }
  G.attempts++;

  if (q.read ? G.choice.right : G.mode === 'dela' ? delaIsCorrect() : handTime === mod(G.target, 720)) {
    G.locked = true;
    const s = G.attempts === 1 ? 3 : G.attempts === 2 ? 2 : 1;
    const kp = G.lowPay ? 1 : s;
    G.score += s;
    award(kp);
    G.results[G.index] = kp;
    say('', '');
    clearHints();
    if (q.kind === 'later') renderHands(handTime = q.t);
    setMood(mascot, MOOD_FOR_STARS[s], false);
    showWin(kp, s);
    confetti();
    renderProgress();
    return;
  }

  // Fel – hjälpen ökar för varje försök
  setMood(mascot, 'fundersam');
  const wrap = $('#clockWrap');
  wrap.classList.remove('shake'); void wrap.offsetWidth; wrap.classList.add('shake');

  say(q.read ? readWrongMsg(q) : G.mode === 'dela' ? delaWrongMsg() : clockWrongMsg(), 'bad');
  if (G.attempts >= 3 && !q.read) $('#revealBtn').classList.remove('hidden');
}

// Popup vid rätt svar: beröm, Kattpengar och tiden på ett annat sätt. Fel svar visas i pratbubblan.
function showWin(kp, s) {
  $('#winCoins').innerHTML = COIN.repeat(kp);
  $('#winKp').textContent = `+${kp} KP`;
  $('#winExtra').innerHTML = G.mode === 'dela' ? delaExtra() : G.mode === 'digital'
    ? `${digitalHTML(G.target, G.pm)} = ${wordsHTML(G.target, false)}`
    : `${wordsHTML(G.target)} = ${digitalHTML(G.target, false)} eller ${digitalHTML(G.target, true)}`;
  $('#winPopup').classList.remove('hidden');
  setMood($('#winMascot'), MOOD_FOR_STARS[s]);
}
const hideWin = () => $('#winPopup').classList.add('hidden');

function clockWrongMsg() {
  const minuteWrong = handTime % 60 !== G.target % 60;
  let msg = 'Åh nej, inte riktigt rätt. Försök igen! Jag vet att du kan.';
  if (G.attempts >= 2) {
    clearHints();
    if (minuteWrong) {
      minuteHand.classList.add('hint');
      const n = G.target % 60 === 0 ? 12 : (G.target % 60) / 5;
      msg = G.attempts >= 3
        ? `Psst! Den långa visaren ska peka på <b class="c-min">${n}</b>.`
        : 'Nästan! Jag tror att du ska titta extra på den <b class="c-min">långa</b> visaren.';
    } else {
      hourHand.classList.add('hint');
      msg = G.attempts >= 3
        ? `Långa visaren är rätt! Psst! Den korta visaren ${hourHint(G.target)}.`
        : 'Den långa visaren är rätt! Kolla in den <b class="c-hour">korta</b> visaren.';
    }
  }
  return msg;
}

function reveal() {
  G.locked = true;
  clearHints();
  G.results[G.index] = 0;
  // Samma tid kommer tillbaka lite senare i omgången
  const later = Math.min(G.index + 3, G.queue.length - 1);
  if (later > G.index) G.queue[later] = currentTask();
  setMood($('#gameMascot'), 'stand');
  say(G.mode === 'dela' ? 'Titta, så här ska det se ut! Vi tar den här igen lite senare, okej?' : 'Titta, så här ska det se ut! Vi tar den här tiden igen lite senare, okej?', '');
  $('#doneBtn').classList.add('hidden');
  $('#revealBtn').classList.add('hidden');
  const showNext = () => $('#nextBtn').classList.remove('hidden');
  if (G.mode === 'dela') delaReveal(showNext);
  else animateHandsTo(mod(G.target, 720), showNext);
  renderProgress();
}

function award(s) {
  G.roundStars += s;
  store.stars += s;
  if (G.world) addFuel(G.world, s);
  save();
  $('#roundStars').textContent = G.roundStars;
  const badge = $('#roundStars').parentElement;
  badge.classList.remove('pop'); void badge.offsetWidth; badge.classList.add('pop');
}

function renderProgress() {
  const box = $('#progress');
  box.innerHTML = '';
  for (let i = 0; i < G.queue.length; i++) {
    const d = document.createElement('span');
    d.className = 'dot';
    if (G.results[i] !== undefined) { d.classList.add('s' + G.results[i]); d.textContent = G.results[i] || ''; }
    else if (i === G.index) d.classList.add('current');
    box.appendChild(d);
  }
}

function next() {
  hideWin();
  G.index++;
  if (G.index >= G.queue.length) endRound();
  else nextQuestion();
}

function endRound() {
  const key = G.world ? `w${G.world}-${G.level}` : `${G.mode}-${G.level}`;
  store.best[key] = Math.max(store.best[key] || 0, G.score);
  save();
  const medal = medalFor(G.score, G.queue.length * 3);
  $('#medal').innerHTML = `${medal.emoji}<small>${medal.name}!</small>`;
  $('#endTitle').textContent = 'Omgången klar!';
  $('#endStars').textContent = `${G.roundStars} av ${G.queue.length * 3} Kattpengar`;
  $('#endTank').classList.add('hidden');
  if (G.world) endWorldRound();
  $('#toStartBtn').textContent = G.world ? 'Till kartan' : 'Fler övningar';
  $('.end-btns').classList.toggle('map-first', !!G.world);   // på kartan är det vanligaste att gå vidare

  showScreen('end');
  setMood($('#end .mascot-slot'), 'hoppar');
  confetti(160);
}

/* =====================================================================
   Träna fritt
   ===================================================================== */
// Ett val i taget: först spelet, sedan nivån. Varje spel har sin egen färg som följer med till nivåerna.
const TRAIN = [
  { mode: 'dela',    name: 'Minutvisaren',   color: '#06B383', pic: 'minutvisaren', say: () => minuteWordsHTML(minutePhrase(50)) },
  { mode: 'ord',     name: 'Hela klockan',   color: '#8338EC', pic: 'hela-klockan', say: () => wordsHTML(375, false) },
  { mode: 'digital', name: 'Digital tid',    color: '#118AB2', pic: 'digital-tid',  say: () => digitalHTML(705, true) },
];
let trainStep = 1;

function openTraining(step) {
  trainStep = step;
  showScreen('start');
}

// Liten ritad klocka till nivåkorten som inte har någon egen bild än. t = tid i minuter
function miniClock(t) {
  const at = (m, r) => [r * Math.sin(m * Math.PI / 30), -r * Math.cos(m * Math.PI / 30)].map(x => x.toFixed(1)).join(' ');
  const hand = (m, r, w, color) => `<path d="M0 0L${at(m, r)}" stroke="${color}" stroke-width="${w}" stroke-linecap="round"/>`;
  let s = '<circle r="46" fill="#fff" stroke="#12304A" stroke-width="5"/>';
  for (let m = 0; m < 60; m += 5) s += `<path d="M${at(m, m % 15 ? 37 : 34)}L${at(m, 40)}" stroke="#12304A" stroke-width="${m % 15 ? 2 : 3.5}" stroke-linecap="round"/>`;
  s += hand(t / 12, 22, 8, '#FF9F1C') + hand(t % 60, 33, 6, '#4185F3') + '<circle r="5" fill="#12304A"/>';
  return `<svg class="mini-clock" viewBox="-50 -50 100 100" aria-hidden="true">${s}</svg>`;
}

const levelPicture = l => store.mode === 'dela' ? `<img class="mini-clock" src="ikoner/minutvisaren-${l.id}.png" alt="">`
  : store.mode === 'digital' ? `<span class="mini-digital">${digitalHTML(l.show, false)}</span>` : miniClock(l.show);

function renderStart() {
  const game = TRAIN.find(x => x.mode === store.mode), first = trainStep === 1;
  $('#trainGame').textContent = first ? '' : game.name;
  $('#trainTitle').textContent = first ? 'Vad vill du träna på?' : 'Välj nivå';
  const box = $('#trainCards');
  box.className = first ? 'train-games' : levelsFor(store.mode).length > 4 ? 'levels six' : 'levels';
  box.innerHTML = '';
  const card = (color, html, tap) => {
    const b = document.createElement('button');
    b.className = 'level';
    b.style.setProperty('--face', color);
    b.innerHTML = html;
    b.onclick = tap;
    box.appendChild(b);
  };
  if (first) TRAIN.forEach(x => card(x.color, `<img class="mini-clock" src="ikoner/${x.pic}.png" alt="">
      <span class="level-name">${x.name}</span>
      <span class="train-say">${x.say()}</span>`,
    () => { store.mode = x.mode; save(); openTraining(2); }));
  else levelsFor(store.mode).forEach(l => {
    const best = store.best[`${store.mode}-${l.id}`];
    card(game.color, `<span class="level-num">${l.id}</span>
      ${levelPicture(l)}
      <span class="level-name">${l.name}</span>
      ${best === undefined ? '' : `<span class="level-medal">${medalFor(best, ROUND_LENGTH * 3).emoji}</span>`}`,
    () => startRound(l.id));
  });
}

// Lämna spelet: tillbaka till kartan, eller till övningarna om man tränade fritt
const leaveRound = () => G.world ? openMap(G.world) : showScreen('start');

function showScreen(id) {
  applyWorldColors(id === 'start' || (!G.world && (id === 'game' || id === 'end')) ? null
    : id === 'game' || id === 'end' ? G.world : viewWorld);
  $$('.screen').forEach(s => s.classList.toggle('active', s.id === id));
  if (id === 'start') { renderStart(); setMood($('#start .mascot-slot'), 'flagga', false); }
}

/* =====================================================================
   Konfetti
   ===================================================================== */
let confettiParts = [], confettiRunning = false;

// Duken ska alltid vara lika stor som fönstret. Annars blir det spår kvar om fönstret
// ändrar storlek (t.ex. när iPaden vrids) medan konfettin faller.
function sizeConfetti() {
  const c = $('#confetti'), dpr = window.devicePixelRatio || 1;
  c.width = innerWidth * dpr; c.height = innerHeight * dpr;   // att sätta storleken tömmer också duken
  c.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
}
function clearConfetti() {
  const c = $('#confetti'), ctx = c.getContext('2d');
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, c.width, c.height);                    // töm hela duken, i dukens egna pixlar
  ctx.restore();
}
addEventListener('resize', sizeConfetti);

function confetti(count = 90) {
  const ctx = $('#confetti').getContext('2d');
  if (!confettiRunning) sizeConfetti();
  const colors = ['#EF476F', '#FFD166', '#06D6A0', '#118AB2', '#8338EC', '#FF9F1C'];
  for (let i = 0; i < count; i++) confettiParts.push({
    x: innerWidth / 2 + (Math.random() - .5) * 200, y: innerHeight * .45,
    vx: (Math.random() - .5) * 16, vy: -Math.random() * 16 - 6,
    r: Math.random() * 6 + 5, rot: Math.random() * 6, vr: (Math.random() - .5) * .4,
    color: colors[rand(colors.length)], round: Math.random() < .4,
  });
  if (confettiRunning) return;
  confettiRunning = true;
  const frame = () => {
    clearConfetti();
    confettiParts = confettiParts.filter(p => p.y < innerHeight + 40 && p.x > -40 && p.x < innerWidth + 40);
    confettiParts.forEach(p => {
      p.vy += .45; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.rot += p.vr;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.color;
      if (p.round) { ctx.beginPath(); ctx.arc(0, 0, p.r * .6, 0, 7); ctx.fill(); }
      else ctx.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2);
      ctx.restore();
    });
    if (confettiParts.length) requestAnimationFrame(frame);
    else { clearConfetti(); confettiRunning = false; }
  };
  requestAnimationFrame(frame);
}

/* =====================================================================
   Start
   ===================================================================== */
function init() {
  initMascots();
  buildClock();

  $('#homeBtn').onclick = leaveRound;
  $('#doneBtn').onclick = check;
  $('#revealBtn').onclick = reveal;
  $('#nextBtn').onclick = next;
  $('#winNextBtn').onclick = next;
  $('#h24Toggle').onclick = () => { store.show24 = !store.show24; save(); applyMinuteRing(); };
  $('#minToggle').onclick = () => { store.showMinutes = !store.showMinutes; save(); applyMinuteRing(); };
  $('#againBtn').onclick = () => G.world ? startWorldRound(G.world, G.level) : startRound(G.level);
  let leaveWardrobe = openMap;
  $('#wardrobeBtn').onclick = openWardrobe;
  $('#start .mascot-slot').onclick = () => { openWardrobe(); leaveWardrobe = () => { leaveWardrobe = openMap; showScreen('start'); }; };
  $('#outfitGoBtn').onclick = () => { closeOutfitNews(); openWardrobe(); };
  $('#outfitLaterBtn').onclick = closeOutfitNews;
  $('#wardrobeHomeBtn').onclick = () => leaveWardrobe();
  $('#buyBtn').onclick = buyOutfit;
  $('#toStartBtn').onclick = leaveRound;
  // Startskärmen. Första gången visas världskartan, sedan går man direkt till världen där Miso är.
  const openHome = () => {
    $('#homeAdventureBtn').textContent = adventureStarted() ? 'Fortsätt äventyret' : 'Börja äventyret';
    showScreen('home');
  };
  $('#homeAdventureBtn').onclick = () => {
    if (!adventureStarted()) return openWorlds();
    openMap(store.world);
    showWelcome();               // om appen stängdes mitt i flygturen
  };
  $('#homeTrainBtn').onclick = () => openTraining(1);
  $('#menuBtn').onclick = openHome;
  $('#worldsBtn').onclick = openWorlds;
  addEventListener('resize', centerWorlds);
  $('#worldsHomeBtn').onclick = () => adventureStarted() ? openMap() : openHome();
  $('#trainBackBtn').onclick = () => trainStep === 1 ? openHome() : openTraining(1);
  $('#flyBtn').onclick = flyToNext;
  $('#tankGauge').onclick = tapTank;
  document.addEventListener('pointerdown', e => { if (!e.target.closest('#tankGauge')) closeTankTip(); });
  $('#levelCloseBtn').onclick = closeLevelCard;
  $('#levelCard').onclick = e => { if (e.target === e.currentTarget) closeLevelCard(); };

  $('#welcomeBtn').onclick = closeWelcome;
  new Image().src = 'kartor/varldskartan.jpg';
  WORLDS.filter(w => w.ready && w.id <= store.world + 1).forEach(w => { new Image().src = w.img; });   // så att bytet av karta går direkt

  fillIfDone(store.world);       // sparat innan provet blev låst
  viewWorld = store.world;
  openHome();

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}

init();
