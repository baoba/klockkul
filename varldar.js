'use strict';

/* =====================================================================
   VÄRLDARNA – kartan, banorna, tanken och jetpacken

   Varje värld har sex banor med sex uppgifter. Bana 1–5 öppnas i tur och ordning.
   Den sista är ett prov som är öppet från början.

   Kattpengar: 3/2/1 per uppgift. En bana som redan har guld ger 1 per rätt svar.
   Tanken:     varje KP man tjänar i världen fyller också tanken. Pengarna finns kvar till kläder.
               Guld på provet fyller tanken direkt. Full tank = flyg till nästa värld.

   Ny värld: fyll i levels och kartans punkter (land/port) och sätt ready: true.
   ===================================================================== */

const WORLD_ROUND = 6;            // uppgifter per bana
const TANK = 70;                  // KP som behövs för att fylla tanken (högst 108 i en värld)
const REPEATS = 2;                // så många av de sex uppgifterna kommer från tidigare världar
const EXAM = 6;                   // sista banan är provet

/* ---------- Uppgifter ---------- */
// Alla uppgifter har mode (vilken sorts klocka) och key (så att samma inte kommer två gånger i rad).
// read: true betyder att man läser av klockan och väljer rätt svar i stället för att ställa den.
const T = {
  fill:   (...amounts) => () => ({ mode: 'dela', ...fillTask(pick(amounts), 0) }),
  amount: (...amounts) => () => { const f = fillTask(pick(amounts), 0); return { mode: 'dela', ...f, read: true, key: 'r' + f.key }; },
  puzzle: () => ({ mode: 'dela', ...delaMakeTask(2) }),
  start:  () => ({ mode: 'dela', ...delaMakeTask(3) }),
  set:    (...minutes) => () => { const t = rand(12) * 60 + pick(minutes); return { mode: 'ord', t, pm: false, key: 's' + t }; },
  read:   (...minutes) => () => { const t = rand(12) * 60 + pick(minutes); return { mode: 'ord', t, pm: false, read: true, key: 'r' + t }; },
};

/* ---------- Världarna ---------- */
// Färger: bg = bakgrund, line = kanter, path = stigen, node/dark = banorna och deras kant
// land/port = banornas plats på kartan i procent (liggande/stående). Den sista punkten är startplattan.
const WORLDS = [
  {
    id: 1, name: 'Klippkullarna', ready: true,
    bg: '#EAF4D6', line: '#CFE3AE', path: '#D8BC92', node: '#4FA64B', dark: '#357A33',
    land: [[8, 80], [22, 42], [37, 80], [52, 42], [66, 80], [80, 42], [93, 78]],
    port: [[20, 88], [58, 80], [80, 62], [42, 52], [18, 34], [54, 22], [84, 12]],
    levels: [
      { name: 'Hel och halv',    ex: 'en halvtimme',          tasks: [T.fill(60, 30), T.amount(60, 30)] },
      { name: 'En kvart',        ex: 'en kvart',              tasks: [T.fill(15), T.amount(15), T.fill(15, 30, 60), T.amount(15, 30, 60)] },
      { name: 'Tre kvart',       ex: 'tre kvart',             tasks: [T.fill(45), T.amount(45), T.fill(15, 30, 45, 60), T.amount(15, 30, 45, 60)] },
      { name: 'Pussla bitar',    ex: 'en timme av kvartar',   tasks: [T.puzzle] },
      { name: 'Var som helst',   ex: 'en kvart från pricken', tasks: [T.start] },
      { name: 'Provet',          ex: 'lite av allt',          tasks: [T.amount(15, 45), T.fill(15, 30, 45), T.puzzle, T.puzzle, T.start, T.start] },
    ],
  },
  {
    id: 2, name: 'Molntopparna', ready: true,
    bg: '#E4F0FF', line: '#BFD9F7', path: '#FFFFFF', node: '#5B9BE6', dark: '#3A72B5',
    land: [[8, 42], [22, 80], [36, 42], [51, 76], [65, 42], [79, 80], [93, 42]],
    port: [[80, 88], [40, 82], [18, 64], [56, 54], [82, 36], [46, 24], [16, 12]],
    levels: [
      { name: 'Hela timmar',     ex: 'klockan tre',           tasks: [T.set(0)] },
      { name: 'Läs hela timmar', ex: 'vad är klockan?',       tasks: [T.read(0)] },
      { name: 'Halva timmar',    ex: 'halv tre',              tasks: [T.set(30)] },
      { name: 'Läs halva timmar', ex: 'vad är klockan?',      tasks: [T.read(30)] },
      { name: 'Hela och halva',  ex: 'fyra eller halv fyra?', tasks: [T.set(0, 30), T.read(0, 30)] },
      { name: 'Provet',          ex: 'lite av allt',          tasks: [T.set(0), T.read(0), T.set(30), T.read(30), T.set(30), T.start] },
    ],
  },
  { id: 3, name: 'Glitterfallen', bg: '#D6F5F0', line: '#A9E2DA', path: '#8FDCD3', node: '#14A39A', dark: '#0C756F' },
  { id: 4, name: 'Solöknen',          bg: '#FFF1D0', line: '#F3D9A0', path: '#F0C77A', node: '#E0912F', dark: '#AD6A17' },
  { id: 5, name: 'Svampgruvorna',     bg: '#EFE3F6', line: '#D8C0E6', path: '#C9A8DE', node: '#9556B8', dark: '#6C3989' },
  { id: 6, name: 'Lavaträsket',       bg: '#FFE1D6', line: '#F6BFAD', path: '#F0A088', node: '#D8442B', dark: '#A12C18' },
  { id: 7, name: 'Blomöarna',         bg: '#FFE5F1', line: '#F8C3DB', path: '#F7AFCF', node: '#E0558F', dark: '#AB3567' },
  { id: 8, name: 'Stjärnvärlden',     bg: '#E0E0FB', line: '#C0BEF2', path: '#A9A6EE', node: '#4B47B5', dark: '#322F85' },
];
const worldById = id => WORLDS[id - 1];

/* ---------- Vad man har klarat ---------- */
const worldBest = (w, l) => store.best[`w${w}-${l}`];
const levelOpen = (w, l) => w <= store.world && (l === 1 || l === EXAM || worldBest(w, l - 1) !== undefined);
const hasGold = (w, l) => worldBest(w, l) !== undefined && medalFor(worldBest(w, l), WORLD_ROUND * 3).name === 'Guld';
const hasSilver = (w, l) => worldBest(w, l) !== undefined && medalFor(worldBest(w, l), WORLD_ROUND * 3).name !== 'Brons';
const silversInWorld = w => [1, 2, 3, 4, 5, 6].filter(l => hasSilver(w, l)).length;
const fuelIn = w => store.fuel[w] || 0;
const tankFull = w => fuelIn(w) >= TANK;
const hasJetpack = () => store.world > 1 || tankFull(1);

function addFuel(w, kp) { store.fuel[w] = Math.min(TANK, fuelIn(w) + kp); }

// Banan Miso står på: nästa ospelade, annars den första utan guld
function currentLevel(w) {
  const all = [1, 2, 3, 4, 5, 6];
  return all.find(l => levelOpen(w, l) && worldBest(w, l) === undefined) || all.find(l => !hasGold(w, l)) || EXAM;
}

/* ---------- Starta en bana ---------- */
function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

function worldQueue(w, l) {
  const tasks = worldById(w).levels[l - 1].tasks;
  let makers;
  if (l === EXAM) makers = shuffle(tasks);                       // en av varje
  else {
    makers = Array.from({ length: WORLD_ROUND }, (_, i) => tasks[i % tasks.length]);
    if (w > 1) {
      // Repetition från tidigare världar, men aldrig som första uppgift
      const earlier = WORLDS.slice(0, w - 1).flatMap(x => x.levels.slice(0, EXAM - 1).flatMap(y => y.tasks));
      shuffle([1, 2, 3, 4, 5]).slice(0, REPEATS).forEach(i => { makers[i] = pick(earlier); });
    }
  }
  const q = [];
  makers.forEach(make => {
    let task;
    for (let tries = 0; tries < 60; tries++) {
      task = (tries < 45 ? make : pick(tasks))();                    // går det inte, ta en annan sorts uppgift
      const same = q.map(x => x.key).lastIndexOf(task.key);
      if (same < 0 || (tries >= 30 && same < q.length - 1)) break;   // helst helt ny, annars bara inte två i rad
    }
    q.push(task);
  });
  return q;
}

function startWorldRound(w, l) {
  G.world = w;
  G.level = l;
  G.lowPay = hasGold(w, l);
  G.queue = worldQueue(w, l);
  G.fuelBefore = tankFull(w);
  G.hand = 0;
  beginRound();
}

/* ---------- Läsa av klockan ---------- */
function readNext(q) {
  const amount = q.kind === 'fill';
  if (amount) {
    G.task = q;
    G.fill = q.target;
    delaGuides.innerHTML = '';
    setDelaView(true);
    delaRender();
  } else {
    G.target = handTime = q.t;
    G.pm = q.pm;
    setDelaView(false);
    renderHands(handTime);
  }
  $('#promptLabel').textContent = 'Titta på klockan';
  $('#prompt').classList.remove('digital');
  $('#prompt').textContent = amount ? 'Hur mycket är blått?' : 'Vad är klockan?';
  say(G.index === 0 ? 'Tryck på rätt svar.' : '', '');

  const right = amount ? q.target : q.t;
  const wrong = amount ? shuffle([15, 30, 45, 60].filter(a => a !== right)).slice(0, 2) : wrongTimes(q.t);
  const bar = $('#choiceBar');
  bar.innerHTML = '';
  shuffle([right, ...wrong]).forEach(v => {
    const b = document.createElement('button');
    b.className = 'choice-btn';
    b.innerHTML = amount ? AMOUNT[v] : wordsHTML(v, false);
    b.onclick = () => {
      if (G.locked || b.classList.contains('wrong')) return;
      G.answerRight = v === right;
      if (!G.answerRight) b.classList.add('wrong');
      check();
    };
    bar.appendChild(b);
  });
  $('#game').classList.add('puzzle-mode');       // samma plats på skärmen som pusselbitarna
}

// De vanligaste felen: fel timme åt ena hållet, och hel i stället för halv (eller tvärtom)
function wrongTimes(t) {
  const hour = t % 60 === 30 ? -60 : pick([-60, 60]);            // "halv tre" blir lätt "halv två"
  return [mod(t + hour, 720), mod(t + pick([-30, 30]), 720)];
}

function readWrongMsg(q) {
  if (q.kind === 'fill') {
    if (G.attempts === 1) return 'Inte riktigt. Ett helt varv är en hel timme. Hur stor del är blå?';
    delaShowGuides();
    return 'Psst! Räkna bitarna mellan de streckade linjerna.';
  }
  const half = q.t % 60 === 30, next = Math.floor(q.t / 60) + (half ? 1 : 0), n = next % 12 === 0 ? 12 : next % 12;
  if (G.attempts === 1) return half
    ? 'Inte riktigt. Den <b class="c-min">långa</b> visaren pekar rakt ner. Vad betyder det?'
    : 'Inte riktigt. Den <b class="c-min">långa</b> visaren pekar rakt upp. Vad betyder det?';
  return half
    ? `Psst! Det är halv, och den <b class="c-hour">korta</b> visaren är på väg mot <b class="c-hour">${n}</b>.`
    : `Psst! Det är en hel timme, och den <b class="c-hour">korta</b> visaren pekar på <b class="c-hour">${n}</b>.`;
}

/* ---------- Kartan ---------- */
let viewWorld = 1;                 // världen som visas på kartan

function applyWorldColors(w) {     // null = appens vanliga färger
  const s = document.documentElement.style, c = w ? worldById(w) : null;
  const set = (name, value) => value ? s.setProperty(name, value) : s.removeProperty(name);
  set('--bg', c && c.bg);
  set('--line', c && c.line);
  set('--bubble-line', c && c.line);
  set('--w-path', c && c.path);
  set('--w-node', c && c.node);
  set('--w-dark', c && c.dark);
}

function openMap(w = viewWorld, message) {
  viewWorld = Math.min(w, store.world);
  showScreen('map');
  renderMap(message);
}

// Mjuk kurva genom punkterna
function curve(p) {
  let d = `M${p[0]}`;
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c;
    d += ` C${b[0] + (c[0] - a[0]) / 6} ${b[1] + (c[1] - a[1]) / 6} ${c[0] - (e[0] - b[0]) / 6} ${c[1] - (e[1] - b[1]) / 6} ${c}`;
  }
  return d;
}

const place = (e, W, i) => {
  e.style.setProperty('--lx', W.land[i][0] + '%'); e.style.setProperty('--ly', W.land[i][1] + '%');
  e.style.setProperty('--px', W.port[i][0] + '%'); e.style.setProperty('--py', W.port[i][1] + '%');
};

function renderMap(message) {
  const w = viewWorld, W = worldById(w);
  $$('[data-stars]').forEach(e => e.textContent = starBalance());
  $('#wardrobeBtn').classList.toggle('news', newOutfits().length > 0);
  $('#worldLabel').textContent = `Värld ${w}`;
  $('#worldName').textContent = W.name;

  const row = $('#worldRow');
  row.innerHTML = '';
  WORLDS.forEach(x => {
    const open = x.id <= store.world, b = document.createElement('button');
    b.className = 'world-chip' + (open ? '' : ' locked') + (x.id === w ? ' active' : '');
    b.style.setProperty('--chip', x.node);
    b.setAttribute('aria-label', `Värld ${x.id}, ${x.name}${open ? '' : ', låst'}`);
    b.innerHTML = open ? x.id : LOCK;
    b.onclick = () => open ? openMap(x.id)
      : mapSay(x.id === store.world + 1 ? `Fyll tanken så flyger vi till ${x.name}!` : `${x.name} ligger längre bort. Vi tar en värld i taget!`);
    row.appendChild(b);
  });

  $('#pathLand').innerHTML = `<path d="${curve(W.land)}"/>`;
  $('#pathPort').innerHTML = `<path d="${curve(W.port)}"/>`;

  const nodes = $('#mapNodes'), here = currentLevel(w);
  nodes.innerHTML = '';
  W.levels.forEach((L, i) => {
    const l = i + 1, open = levelOpen(w, l), best = worldBest(w, l), exam = l === EXAM;
    const b = document.createElement('button');
    b.className = 'node' + (open ? '' : ' locked') + (exam ? ' exam' : '') + (l === here ? ' here' : '');
    b.innerHTML = `<span class="node-disc">${!open ? LOCK : exam ? FLAG : l}</span>
      ${best !== undefined ? `<span class="node-medal">${medalFor(best, WORLD_ROUND * 3).emoji}</span>` : ''}
      <span class="node-name">${L.name}</span>`;
    b.onclick = () => open ? openLevelCard(l) : mapSay(`Klara bana ${l - 1} först, så öppnas den här.`);
    place(b, W, i);
    nodes.appendChild(b);
  });
  const pad = document.createElement('div');
  pad.className = 'pad' + (tankFull(w) ? ' ready' : '');
  pad.innerHTML = JETPACK;
  place(pad, W, EXAM);
  nodes.appendChild(pad);

  place($('#mapMiso'), W, here - 1);
  $('#mapMiso').classList.toggle('jetpack-on', hasJetpack());
  setMood($('#mapMascot'), 'stand', false);
  renderTank(message);
}

const mapSay = text => { $('#tankText').textContent = text; };

function renderTank(message) {
  const w = viewWorld, next = worldById(w + 1), full = tankFull(w), passed = w < store.world;
  $('#tankFill').style.width = `${fuelIn(w) / TANK * 100}%`;
  $('#tankCount').textContent = `${fuelIn(w)} av ${TANK}`;
  $('#tankGauge').classList.toggle('hidden', passed);
  const canFly = full && !passed && next && next.ready;
  $('#flyBtn').classList.toggle('hidden', !canFly);
  mapSay(message || (
    passed ? 'Här har vi redan varit. Du kan alltid samla fler Kattpengar och guld!'
    : canFly ? (w === 1 ? `Jetpacken är vår! Nu flyger vi till ${next.name}!` : `Tanken är full! Nu flyger vi till ${next.name}!`)
    : full ? `Tanken är full! ${next ? next.name : 'Nästa värld'} är inte färdig än, men snart.`
    : w === 1 ? 'Samla Kattpengar till en jetpack!'
    : `Tanken är tom igen. Fyll den så flyger vi till ${next.name}!`.replace('tom igen', fuelIn(w) ? 'inte full än' : 'tom')));
}

/* ---------- Kortet innan man startar en bana ---------- */
function openLevelCard(l) {
  const w = viewWorld, L = worldById(w).levels[l - 1], best = worldBest(w, l), exam = l === EXAM;
  $('#levelCardNum').textContent = exam ? `Värld ${w}` : `Bana ${w}-${l}`;
  $('#levelCardName').textContent = L.name;
  $('#levelCardEx').textContent = exam ? 'Lite av allt i världen' : `”${L.ex}”`;
  $('#levelCardMedal').textContent = best === undefined ? '' : medalFor(best, WORLD_ROUND * 3).emoji;
  $('#levelCardInfo').innerHTML = hasGold(w, l) ? `Du har redan guld här. Nu ger varje rätt svar 1 KP ${COIN}`
    : exam && !tankFull(w) && w === store.world ? 'Ta guld så fylls tanken direkt!'
    : `Samla upp till ${WORLD_ROUND * 3} KP ${COIN}`;
  $('#levelPlayBtn').onclick = () => { closeLevelCard(); startWorldRound(w, l); };
  $('#levelCard').classList.remove('hidden');
}
const closeLevelCard = () => $('#levelCard').classList.add('hidden');

/* ---------- Slutsidan efter en bana ---------- */
function endWorldRound() {
  const w = G.world, max = WORLD_ROUND * 3, medal = medalFor(G.score, max);
  const wasFull = tankFull(w);
  if (G.level === EXAM && medal.name === 'Guld') addFuel(w, TANK);
  const examFill = !wasFull && tankFull(w);
  const full = tankFull(w) && !G.fuelBefore && w === store.world;
  save();
  $('#endTitle').textContent = G.level === EXAM ? 'Provet klart!' : `Bana ${w}-${G.level} klar!`;
  $('#endStars').textContent = G.lowPay ? `+${G.roundStars} KP` : `${G.roundStars} av ${max} Kattpengar`;
  $('#endTank').classList.toggle('hidden', w < store.world);
  $('#endTankFill').style.width = `${fuelIn(w) / TANK * 100}%`;
  $('#endTankText').textContent = full
    ? (examFill ? 'Guld på provet! ' : '') + (w === 1 ? 'Jetpacken är vår!' : 'Tanken är full!')
    : `${w === 1 && !hasJetpack() ? 'Jetpack' : 'Tank'}: ${fuelIn(w)} av ${TANK}`;
}

/* ---------- Flygturen till nästa värld ---------- */
function flyToNext() {
  const from = store.world, to = from + 1;
  if (!tankFull(from) || !worldById(to) || !worldById(to).ready) return;
  store.world = to;
  save();
  const f = $('#flight');
  f.style.setProperty('--from', worldById(from).bg);
  f.style.setProperty('--to', worldById(to).bg);
  $('#flightText').textContent = `Värld ${to}: ${worldById(to).name}`;
  setMood($('#flightMascot'), 'stand', false);
  showScreen('flight');
  setTimeout(() => {
    openMap(to, `Framme i ${worldById(to).name}! Men nu är bensinen slut. Samla Kattpengar och fyll tanken.`);
    confetti(120);
  }, 3600);
}

/* ---------- Små bilder ---------- */
const LOCK = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="3" fill="currentColor"/><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2.6"/></svg>';
const FLAG = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 22V3" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/><path d="M7 4h12l-3.5 4.2L19 12.5H7Z" fill="currentColor"/></svg>';
const JETPACK = `<svg class="jetpack" viewBox="0 0 80 100" aria-hidden="true">
  <g class="flames"><path d="M14 74h16l-8 24Z" fill="#FF9F1C"/><path d="M50 74h16l-8 24Z" fill="#FF9F1C"/><path d="M18 74h8l-4 13Z" fill="#FFE08A"/><path d="M54 74h8l-4 13Z" fill="#FFE08A"/></g>
  <rect x="30" y="30" width="20" height="26" rx="4" fill="#0065C7"/>
  <path d="M8 28C8 14 15 6 22 6s14 8 14 22v36H8Z" fill="#0088FF"/><path d="M44 28c0-14 7-22 14-22s14 8 14 22v36H44Z" fill="#0088FF"/>
  <path d="M8 28C8 14 15 6 22 6s14 8 14 22Z" fill="#EF476F"/><path d="M44 28c0-14 7-22 14-22s14 8 14 22Z" fill="#EF476F"/>
  <rect x="11" y="62" width="22" height="13" rx="4" fill="#003156"/><rect x="47" y="62" width="22" height="13" rx="4" fill="#003156"/></svg>`;
