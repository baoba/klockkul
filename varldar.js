'use strict';

/* =====================================================================
   VÄRLDARNA – kartan, banorna, tanken och jetpacken

   Varje värld har sex banor med sex uppgifter. De öppnas i tur och ordning.
   Den sista är ett prov.

   Kattpengar: 3/2/1 per uppgift. En bana som redan har guld ger 1 per rätt svar.
   Tanken:     varje KP man tjänar i världen fyller också tanken. Pengarna finns kvar till kläder.
               Den stannar vid TANK_WAIT tills alla sex banor är klara. Då blir den full,
               och en popup säger att det är dags att flyga till nästa värld.

   Ny värld: fyll i levels och kartan (img, sky, plates) och sätt ready: true.
   ===================================================================== */

const WORLD_ROUND = 6;            // uppgifter per bana
const TANK = 70;                  // KP som behövs för att fylla tanken (högst 108 i en värld)
const TANK_WAIT = 60;             // så långt når tanken innan alla banor är klara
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
  // Digitalt 1–12 (tolv skrivs 12:00, inte 00:00)
  setDigi:  (...minutes) => () => digiTask(rand(12) * 60 + pick(minutes), false, false),
  readDigi: (...minutes) => () => digiTask(rand(12) * 60 + pick(minutes), false, true),
  // Digitalt på eftermiddagen och kvällen, 13–23
  setLate:  (...minutes) => () => digiTask((1 + rand(11)) * 60 + pick(minutes), true, false),
  readLate: (...minutes) => () => digiTask((1 + rand(11)) * 60 + pick(minutes), true, true),
  // Räkna framåt: klockan visar from, svaret är add minuter senare
  later:    (...adds) => () => laterTask(pick(adds), true),
  setLater: (...adds) => () => laterTask(pick(adds), false),
};
const MINUTES = [5, 10, 20, 40, 50, 55];
const ALL_MINUTES = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];
const LATER = { 5: '5 minuter', 10: '10 minuter', 15: 'en kvart', 20: '20 minuter', 30: 'en halvtimme', 45: 'tre kvart', 60: 'en timme' };

function digiTask(t, late, read) {
  return { mode: 'digital', t, pm: late || t < 60, late, read, key: (read ? 'rd' : 'sd') + (late ? 'k' : '') + t };
}
function laterTask(add, read) {
  const from = rand(12) * 60 + pick([0, 15, 30, 45]);
  return { mode: 'ord', kind: 'later', from, add, t: mod(from + add, 720), pm: false, read, key: (read ? 'l' : 'sl') + from + '+' + add };
}

/* ---------- Världarna ---------- */
// Färger: bg = bakgrund, line = kanter, node/dark = banorna och deras kant
// Kartan är en kvadratisk bild. Alla lägen är i procent av bilden, från övre vänstra hörnet.
// img = bilden, utbyggd åt vänster med 0,8 bildbredder så att den når skärmens kant (plates räknas på den kvadratiska delen)
// sky = färgerna längs bildens kant uppifrån och ner (fortsätter utanför bilden), ink = textfärg på himlen
// plates = de sex plattorna i ordning
const WORLDS = [
  {
    id: 1, name: 'Klippkullarna', ready: true,
    welcome: 'Gröna böljande kullar och platåer utmed ett klarblått hav.',
    goal: 'För att komma till nästa värld måste du hitta en jetpack. Spela klart alla banor så kanske du hittar en!',
    bg: '#EAF4D6', line: '#CFE3AE', node: '#4FA64B', dark: '#357A33',
    img: 'kartor/klippkullarna.jpg', ink: '#FFFFFF',
    sky: ['#3A8AAB', '#4594B4', '#4B9BBA', '#4A8CA8', '#4A92B0'],
    plates: [[22.3, 63.3], [74.5, 68.3], [50, 49.5], [33.5, 38], [29.5, 20.3], [70, 20.8]],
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
    welcome: 'En rosa fluffig värld av moln, långt ovanför en isblå bergstopp.',
    bg: '#FFDDEB', line: '#F9BFD6', node: '#62B4E8', dark: '#2F7DB3',
    img: 'kartor/molntopparna.jpg', ink: '#003156',
    sky: ['#F3AEC1', '#EFC0D1', '#C9C8DA', '#BCD8E7', '#DBBDCB'],
    plates: [[30.7, 89.3], [74.7, 70.2], [35.6, 55], [66, 42.5], [50, 22.2], [50, 12.2]],
    levels: [
      { name: 'Hela timmar',     ex: 'klockan tre',           tasks: [T.set(0)] },
      { name: 'Läs hela timmar', ex: 'vad är klockan?',       tasks: [T.read(0)] },
      { name: 'Halva timmar',    ex: 'halv tre',              tasks: [T.set(30)] },
      { name: 'Läs halva timmar', ex: 'vad är klockan?',      tasks: [T.read(30)] },
      { name: 'Hela och halva',  ex: 'fyra eller halv fyra?', tasks: [T.set(0, 30), T.read(0, 30)] },
      { name: 'Provet',          ex: 'lite av allt',          tasks: [T.set(0), T.read(0), T.set(30), T.read(30), T.set(30), T.start] },
    ],
  },
  {
    id: 3, name: 'Glitterfallen', ready: true,
    welcome: 'Ett svävande gyllene landskap med ett vattenfall av guld.',
    bg: '#FFF4D2', line: '#F0DCA0', node: '#DDA11E', dark: '#946600',
    img: 'kartor/glitterfallen.jpg', ink: '#FFFFFF',
    sky: ['#21190C', '#2B1F0C', '#37260D', '#2B1F0D', '#22190D'],
    plates: [[50, 83.3], [39, 66.8], [28.7, 41.2], [50, 49.8], [65, 27.8], [50, 14.8]],
    levels: [
      { name: 'Kvart över',      ex: 'kvart över tre',        tasks: [T.set(15)] },
      { name: 'Läs kvart över',  ex: 'vad är klockan?',       tasks: [T.read(15)] },
      { name: 'Kvart i',         ex: 'kvart i fyra',          tasks: [T.set(45)] },
      { name: 'Läs kvart i',     ex: 'vad är klockan?',       tasks: [T.read(45)] },
      { name: 'Över eller i?',   ex: 'kvart över eller kvart i?', tasks: [T.set(15, 45), T.read(15, 45)] },
      { name: 'Provet',          ex: 'lite av allt',          tasks: [T.set(15), T.read(15), T.set(45), T.read(45), T.set(15, 45), T.read(0, 30)] },
    ],
  },
  {
    id: 4, name: 'Solöknen', ready: true,
    welcome: 'En vidsträckt öken med vit sand så långt ögat kan nå.',
    bg: '#FFF1D0', line: '#F3D9A0', node: '#E0912F', dark: '#AD6A17',
    img: 'kartor/soloknen.jpg', ink: '#003156',
    sky: ['#EDE2CE', '#EEE4D0', '#EDE2CC', '#E8DCC5', '#DFD1B8'],
    plates: [[24.8, 87.2], [43.1, 59.4], [67.1, 48.6], [34.7, 32.8], [69.5, 25.8], [50.5, 14.4]],
    levels: [
      { name: 'Digitala timmar', ex: '03:00', tasks: [T.setDigi(0)] },
      { name: 'Digitala halvtimmar', ex: '02:30', tasks: [T.setDigi(30)] },
      { name: 'Läs digitalt', ex: '03:00 eller 03:30?', tasks: [T.readDigi(0, 30)] },
      { name: 'Digitala kvartar', ex: '03:15', tasks: [T.setDigi(15, 45)] },
      { name: 'Läs digitala kvartar', ex: '03:15 eller 03:45?', tasks: [T.readDigi(15, 45)] },
      { name: 'Provet', ex: 'lite av allt', tasks: [T.setDigi(0), T.setDigi(30), T.setDigi(15, 45), T.readDigi(0, 30), T.readDigi(15), T.readDigi(45)] },
    ],
  },
  {
    id: 5, name: 'Svampgruvorna', ready: true,
    welcome: 'En giftigt lila gruva långt nere under marken med neonfärgade svampar som växer ur marken.',
    bg: '#EFE3F6', line: '#D8C0E6', node: '#9556B8', dark: '#6C3989',
    img: 'kartor/svampgruvorna.jpg', ink: '#FFFFFF',
    sky: ['#17191C', '#292A32', '#363738', '#343436', '#17191B'],
    plates: [[23.1, 87.4], [49.3, 76.9], [25.5, 60.9], [50, 49.1], [78, 30.1], [49.8, 18.4]],
    levels: [
      { name: 'Fem minuter', ex: 'fem minuter över tre', tasks: [T.set(5), T.set(55)] },
      { name: 'Tio minuter', ex: 'tio minuter i fyra', tasks: [T.set(10), T.set(50)] },
      { name: 'Tjugo minuter', ex: 'tjugo minuter över tre', tasks: [T.set(20), T.set(40)] },
      { name: 'Läs minuterna', ex: 'vad är klockan?', tasks: [T.read(5, 10, 20), T.read(40, 50, 55)] },
      { name: 'Alla minuter', ex: 'tio minuter över eller i?', tasks: [T.set(...MINUTES), T.read(...MINUTES)] },
      { name: 'Provet', ex: 'lite av allt', tasks: [T.set(5, 55), T.set(10, 50), T.set(20, 40), T.read(5, 10, 20), T.read(40, 50, 55), T.setDigi(15, 45)] },
    ],
  },
  {
    id: 6, name: 'Lavaträsket', ready: true,
    welcome: 'Ett vulkaniskt träsk fyllt med magma och övervuxet med slingrande murgröna.',
    bg: '#FFE1D6', line: '#F6BFAD', node: '#D8442B', dark: '#A12C18',
    img: 'kartor/lavatrasket.jpg', ink: '#FFFFFF',
    sky: ['#393630', '#38352F', '#373430', '#363431', '#353330'],
    plates: [[61.2, 73], [22.4, 63.4], [50, 49.7], [33.5, 37.9], [73.6, 29.1], [49.9, 10.3]],
    levels: [
      { name: 'Fem minuter i halv', ex: 'fem minuter i halv tre', tasks: [T.set(25)] },
      { name: 'Läs fem minuter i halv', ex: 'vad är klockan?', tasks: [T.read(25)] },
      { name: 'Fem minuter över halv', ex: 'fem minuter över halv tre', tasks: [T.set(35)] },
      { name: 'Läs fem minuter över halv', ex: 'vad är klockan?', tasks: [T.read(35)] },
      { name: 'Före eller efter halv?', ex: 'fem minuter i eller över halv?', tasks: [T.set(25, 35), T.read(25, 35)] },
      { name: 'Provet', ex: 'lite av allt', tasks: [T.set(25), T.read(25), T.set(35), T.read(35), T.set(...MINUTES), T.read(...MINUTES)] },
    ],
  },
  {
    id: 7, name: 'Blomöarna', ready: true,
    welcome: 'En liten skärgård bestående av flera små öar i varierande färger och klimat.',
    bg: '#FFE5F1', line: '#F8C3DB', node: '#E0558F', dark: '#AB3567',
    img: 'kartor/blomoarna.jpg', ink: '#FFFFFF',
    sky: ['#2D719B', '#357EA6', '#387EA6', '#3B84A6', '#3C7C9F'],
    plates: [[23.1, 80.4], [51.7, 69.2], [33.7, 49.9], [68.6, 49.3], [78.4, 30.4], [50.1, 19.2]],
    levels: [
      { name: 'Efter tolv på dagen', ex: '15:00', tasks: [T.setLate(0)] },
      { name: 'Halvtimmar efter tolv', ex: '14:30', tasks: [T.setLate(30)] },
      { name: 'Läs eftermiddagstider', ex: '03:00 eller 15:00?', tasks: [T.readLate(0, 30)] },
      { name: 'Kvartar efter tolv', ex: '16:45', tasks: [T.setLate(15, 45), T.readLate(15, 45)] },
      { name: 'Hela kvällen', ex: '18:20', tasks: [T.setLate(5, 10, 20, 25, 35, 40, 50, 55), T.readLate(5, 10, 20, 25, 35, 40, 50, 55)] },
      { name: 'Provet', ex: 'lite av allt', tasks: [T.setLate(0), T.setLate(30), T.setLate(15, 45), T.readLate(0, 30), T.readLate(15, 45), T.readLate(...MINUTES)] },
    ],
  },
  {
    id: 8, name: 'Stjärnvärlden', ready: true,
    welcome: 'En magisk plats i yttre rymden, fylld av planeter i alla storlekar och färger.',
    goal: 'Detta är den sista världen!\nNär du klarar denna är du officiellt en klockmästare!',
    bg: '#E0E0FB', line: '#C0BEF2', node: '#4B47B5', dark: '#322F85',
    img: 'kartor/stjarnvarlden.jpg', ink: '#FFFFFF',
    sky: ['#17162C', '#262244', '#232247', '#221D3F', '#16172D'],
    plates: [[23.1, 80.5], [51.7, 69.3], [33.7, 50], [68.5, 49.4], [78.3, 30.5], [50, 19.3]],
    levels: [
      { name: 'En timme senare', ex: 'vad är klockan om en timme?', tasks: [T.later(60), T.later(30)] },
      { name: 'En kvart senare', ex: 'vad är klockan om en kvart?', tasks: [T.later(15), T.later(15, 30, 45)] },
      { name: 'Några minuter senare', ex: 'vad är klockan om 20 minuter?', tasks: [T.later(5, 10), T.later(20)] },
      { name: 'Ställ fram klockan', ex: '20 minuter framåt', tasks: [T.setLater(15, 30, 60), T.setLater(5, 10, 20)] },
      { name: 'Allt om klockan', ex: 'allt du har lärt dig', tasks: [T.set(...ALL_MINUTES), T.readLate(...ALL_MINUTES), T.read(...ALL_MINUTES), T.setLate(...ALL_MINUTES), T.later(10, 15, 20, 30)] },
      { name: 'Provet', ex: 'lite av allt', tasks: [T.set(...ALL_MINUTES), T.read(...ALL_MINUTES), T.setLate(...ALL_MINUTES), T.readLate(...ALL_MINUTES), T.later(10, 15, 20, 30), T.setLater(10, 15, 20, 30)] },
    ],
  },
];
const worldById = id => WORLDS[id - 1];

/* ---------- Vad man har klarat ---------- */
const worldBest = (w, l) => store.best[`w${w}-${l}`];
const levelOpen = (w, l) => w <= store.world && (l === 1 || worldBest(w, l) !== undefined || worldBest(w, l - 1) !== undefined);
const hasGold = (w, l) => worldBest(w, l) !== undefined && medalFor(worldBest(w, l), WORLD_ROUND * 3).name === 'Guld';
const hasSilver = (w, l) => worldBest(w, l) !== undefined && medalFor(worldBest(w, l), WORLD_ROUND * 3).name !== 'Brons';
const silversInWorld = w => [1, 2, 3, 4, 5, 6].filter(l => hasSilver(w, l)).length;
const fuelIn = w => store.fuel[w] || 0;
const worldDone = w => [1, 2, 3, 4, 5, 6].every(l => worldBest(w, l) !== undefined);
const tankFull = w => fuelIn(w) >= TANK;
const isMaster = () => store.world === WORLDS.length && tankFull(WORLDS.length);     // hela spelet är klart

function addFuel(w, kp) { store.fuel[w] = Math.max(fuelIn(w), Math.min(TANK_WAIT, fuelIn(w) + kp)); }
function fillIfDone(w) { if (worldDone(w)) store.fuel[w] = TANK; }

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
    G.target = q.t;
    handTime = q.kind === 'later' ? q.from : q.t;
    G.pm = q.pm;
    setDelaView(false);
    renderHands(handTime);
  }
  $('#promptLabel').textContent = 'Titta på klockan';
  $('#prompt').classList.remove('digital');
  $('#prompt').textContent = amount ? 'Hur mycket är blått?'
    : q.kind === 'later' ? `Vad är klockan om ${LATER[q.add]}?`
    : q.late ? `Vad är klockan på ${q.t < 360 ? 'eftermiddagen' : 'kvällen'}?` : 'Vad är klockan?';
  say(G.index === 0 ? 'Välj ett svar och tryck sedan på den gröna knappen.' : '', '');

  // Digitala svar räknas i minuter på hela dygnet (0–1439), övriga på tolv timmar
  const digi = q.mode === 'digital';
  const right = amount ? q.target : digi ? q.t + (q.pm ? 720 : 0) : q.t;
  const wrong = amount ? shuffle([15, 30, 45, 60].filter(a => a !== right)).slice(0, 2)
    : digi ? wrongDigital(q, right) : q.kind === 'later' ? wrongLater(q) : wrongTimes(q.t);
  G.choice = null;                               // valet räknas först när man trycker på den gröna knappen
  const bar = $('#choiceBar');
  bar.innerHTML = '';
  shuffle([right, ...wrong]).forEach(v => {
    const b = document.createElement('button');
    b.className = 'choice-btn';
    b.innerHTML = amount ? AMOUNT[v] : digi ? digitalHTML(v % 720, v >= 720) : wordsHTML(v, false);
    b.onclick = () => {
      if (G.locked || b.classList.contains('wrong')) return;
      if ($('#sayText').textContent.startsWith('Välj ett av')) say('', '');
      G.choice = { button: b, right: v === right };
      bar.querySelectorAll('.choice-btn').forEach(x => x.classList.toggle('chosen', x === b));
    };
    bar.appendChild(b);
  });
}

// De vanligaste felen: fel timme åt ena hållet, och hel i stället för halv (eller tvärtom)
// Vid kvart: "över" i stället för "i" med samma timme ("kvart över fyra" för "kvart i fyra")
function wrongTimes(t) {
  if (t % 60 === 15) return [mod(t + pick([-60, 60]), 720), mod(t - 30, 720)];
  if (t % 60 === 45) return [mod(t - 60, 720), mod(t + 30, 720)];   // "kvart i fyra" blir lätt "kvart i tre"
  const m = t % 60;
  if (m === 25 || m === 35) return twoOf(t, [t + 60 - 2 * m, t - 60, t + 30]);   // i/över halv, fel timme, "halv" glömt
  if (m % 15) {
    const over = m < 30, n = over ? m : 60 - m, near = { 5: 10, 10: 5, 20: 10 }[n];
    return twoOf(t, [over ? t - 2 * n : t + 2 * n, over ? t + pick([-60, 60]) : t - 60, over ? t - n + near : t + n - near]);   // över/i, fel timme, fel antal
  }
  const hour = t % 60 === 30 ? -60 : pick([-60, 60]);            // "halv tre" blir lätt "halv två"
  return [mod(t + hour, 720), mod(t + pick([-30, 30]), 720)];
}

// Två olika felsvar ur listan, aldrig samma som det rätta
function twoOf(right, list, size = 720) {
  return shuffle([...new Set(list.map(x => mod(x, size)))].filter(x => x !== mod(right, size))).slice(0, 2);
}

function wrongDigital(q, right) {
  const m = q.t % 60, hour = right + (m === 0 || m === 15 ? pick([-60, 60]) : 60);     // "halv tre" blir lätt 03:30
  const minute = right - m + (m === 0 ? 30 : m === 30 ? 0 : 60 - m);
  if (q.late) return [right - 720, ...twoOf(right, [hour, minute], 1440).slice(0, 1)];  // 03:00 i stället för 15:00
  return [hour, minute].map(v => { const x = mod(v, 720); return x < 60 ? x + 720 : x; });
}

// Räknat bakåt, fel timme eller lite fel antal minuter
const wrongLater = q => twoOf(q.t, [q.from - q.add, q.t + 60, q.t - 60, q.t + (q.add > 10 ? -5 : 5)]);

function readWrongMsg(q) {
  G.choice.button.classList.replace('chosen', 'wrong');
  G.choice = null;
  const H = Math.floor(q.t / 60), name = h => h % 12 === 0 ? 12 : h % 12, min = q.t % 60;
  const cHour = x => `<b class="c-hour">${x}</b>`, cMin = x => `<b class="c-min">${x}</b>`;
  if (q.kind === 'later') {
    if (G.attempts === 1) return q.add === 60 ? 'Inte riktigt. En timme är ett helt varv för den <b class="c-min">långa</b> visaren.'
      : 'Inte riktigt. Börja där den <b class="c-min">långa</b> visaren står och räkna framåt.';
    if (q.add === 60) return 'Psst! Den långa visaren hamnar på samma ställe. Det är bara timmen som ändras.';
    return `Psst! Varje siffra är fem minuter. Flytta den <b class="c-min">långa</b> visaren ${q.add === 5 ? 'en siffra' : cMin(q.add / 5) + ' siffror'} framåt.`;
  }
  if (q.mode === 'digital') {
    const minutes = `den <b class="c-min">långa</b> visaren visar ${cMin(String(min).padStart(2, '0'))} minuter`;
    if (q.late) return G.attempts === 1 ? 'Inte riktigt. Efter tolv på dagen räknar man vidare: 13, 14, 15 …'
      : `Psst! ${cHour(name(H))} + 12 = ${cHour(H + 12)}, och ${minutes}.`;
    return G.attempts === 1 ? 'Inte riktigt. Timmen står först och minuterna sist. Titta på en visare i taget.'
      : `Psst! Den <b class="c-hour">korta</b> visaren ${min ? 'har passerat' : 'pekar på'} ${cHour(name(H))}, och ${minutes}.`;
  }
  if (min === 25 || min === 35) {
    if (G.attempts === 1) return `Inte riktigt. Halv är när den <b class="c-min">långa</b> visaren pekar på ${cMin(6)}. Är den före eller efter?`;
    return `Psst! Den är fem minuter ${min === 25 ? 'före' : 'efter'} halv, och den <b class="c-hour">korta</b> visaren är på väg mot ${cHour(name(H + 1))}.`;
  }
  if (min % 15) {
    const over = min < 30;
    if (G.attempts === 1) return `Inte riktigt. Den <b class="c-min">långa</b> visaren pekar på ${cMin(min / 5)}. Räkna fem minuter för varje siffra från 12.`;
    return over ? `Psst! Det har gått ${cMin(min)} minuter sedan klockan var ${cHour(name(H))}.`
      : `Psst! Det är ${cMin(60 - min)} minuter kvar tills klockan är ${cHour(name(H + 1))}.`;
  }
  if (q.kind === 'fill') {
    if (G.attempts === 1) return 'Inte riktigt. Ett helt varv är en hel timme. Hur stor del är blå?';
    delaShowGuides();
    return 'Psst! Räkna bitarna mellan de streckade linjerna.';
  }
  if (q.t % 30 === 15) {
    const over = q.t % 60 === 15, hour = Math.floor(q.t / 60) + (over ? 0 : 1), at = hour % 12 === 0 ? 12 : hour % 12;
    if (G.attempts === 1) return `Inte riktigt. Den <b class="c-min">långa</b> visaren pekar på <b class="c-min">${over ? 3 : 9}</b>. Har det gått en kvart, eller är det en kvart kvar?`;
    return over
      ? `Psst! Det har gått en kvart, så det är kvart över. Den <b class="c-hour">korta</b> visaren har nyss lämnat <b class="c-hour">${at}</b>.`
      : `Psst! Det är en kvart kvar, så det är kvart i. Den <b class="c-hour">korta</b> visaren är nästan framme vid <b class="c-hour">${at}</b>.`;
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
  set('--w-node', c && c.node);
  set('--w-dark', c && c.dark);
}

function openMap(w = viewWorld, message) {
  viewWorld = Math.min(w, store.world);
  showScreen('map');
  renderMap(message);
  celebrateWorld();
  showOutfitNews();
}

// Popupen när alla banor i världen är klara. Visas en gång per värld (store.cleared = senaste världen).
function celebrateWorld() {
  const w = store.world, next = worldById(w + 1);
  if (isMaster()) { if (!store.master) showMaster(); }
  else if (w > store.cleared && worldDone(w) && tankFull(w) && next && next.ready) showCleared();
}

const place = (e, [x, y]) => { e.style.left = x + '%'; e.style.top = y + '%'; };

/* Gula pilen med Misos huvud. Den står ovanför banan den pekar på, eller bredvid
   om den annars skulle täcka en annan bana, knapparna till vänster eller hamna utanför kartan. */
const PIN_AWAY = 15.5, PIN_ROOM = 11;      // avstånd till banan och till andra banor (% av kartan)
const PIN_SIDES = [{ x: 0, y: -1, turn: 0 }, { x: -1, y: 0, turn: -90 }, { x: 1, y: 0, turn: 90 }];
function placePin(plates, level) {
  const [nx, ny] = plates[level - 1], pin = $('#mapPin');
  const spot = s => [nx + s.x * PIN_AWAY, ny + s.y * PIN_AWAY];
  const free = s => {
    const [x, y] = spot(s);
    return y > 8 && x > 17 && x < 92 && plates.every(([a, b], i) => i === level - 1 || Math.hypot(a - x, b - y) > PIN_ROOM);
  };
  const side = PIN_SIDES.find(free) || PIN_SIDES[0];
  place(pin, spot(side));
  pin.style.setProperty('--turn', side.turn + 'deg');
  pin.style.setProperty('--dx', side.x);
  pin.style.setProperty('--dy', side.y);

  const { images, face: [cx, cy, size] } = wornOutfit(), f = $('#pinFace').style;   // bilderna är 460 × 560
  f.backgroundImage = `url("${images.normal}")`;
  f.backgroundSize = `${460 / size * 100}% auto`;
  f.backgroundPosition = `${(cx - size / 2) / (460 - size) * 100}% ${(cy - size / 2) / (560 - size) * 100}%`;
}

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
      : mapSay(x.id === store.world + 1 ? `Klara alla banor så flyger vi till ${x.name}!` : `${x.name} ligger längre bort. Vi tar en värld i taget!`);
    row.appendChild(b);
  });

  $('#map').style.setProperty('--sky', `linear-gradient(${W.sky.join(', ')})`);
  $('#map').style.setProperty('--sky-ink', W.ink);
  $('#mapImg').src = W.img;

  const nodes = $('#mapNodes'), here = currentLevel(w);
  nodes.innerHTML = '';
  W.levels.forEach((L, i) => {
    const l = i + 1, open = levelOpen(w, l), best = worldBest(w, l), exam = l === EXAM;
    const b = document.createElement('button');
    b.className = 'node' + (open ? '' : ' locked') + (exam ? ' exam' : '') + (l === here ? ' here' : '');
    b.innerHTML = `<span class="node-disc">${!open ? LOCK : exam ? FLAG : l}</span>
      ${best !== undefined ? `<span class="node-medal">${medalFor(best, WORLD_ROUND * 3).emoji}</span>` : ''}`;
    b.setAttribute('aria-label', `${exam ? 'Provet' : `Bana ${l}, ${L.name}`}${open ? '' : ', låst'}`);
    b.onclick = () => open ? openLevelCard(l) : mapSay(exam ? 'Klara alla andra banor först, så öppnas provet.' : `Klara bana ${l - 1} först, så öppnas den här.`);
    place(b, W.plates[i]);
    nodes.appendChild(b);
  });

  placePin(W.plates, here);
  renderTank(message);
}

const mapSay = text => { $('#tankText').textContent = text; };

// Den stående mätaren (på kartan och på slutsidan)
function fillGauge(gauge, w) {
  gauge.style.setProperty('--fuel', Math.min(1, fuelIn(w) / TANK));
  gauge.classList.toggle('full', tankFull(w));
}

// Trycker man på mätaren förklarar en liten popup vad den är. Den stängs när man trycker igen eller någon annanstans.
function tapTank() {
  $('#tankTipText').textContent = tankFull(viewWorld) ? (worldById(viewWorld + 1) ? 'Den är full. Dags att flyga!' : 'Den är full. Bra jobbat!') : 'Tanka din jetpack genom att klara av banorna.';
  $('#tankTip').classList.toggle('hidden');
}
const closeTankTip = () => $('#tankTip').classList.add('hidden');

function renderTank(message) {
  const w = viewWorld, next = worldById(w + 1), full = tankFull(w), passed = w < store.world;
  closeTankTip();
  fillGauge($('#tankGauge'), w);
  $('#tankGauge').classList.toggle('hidden', passed);
  const canFly = full && !passed && next && next.ready;
  $('#flyBtn').classList.toggle('hidden', !canFly);
  setMood($('#mapMascot'), full && !passed ? 'glad' : 'normal', false);
  mapSay(message || (
    passed ? 'Här har vi redan varit. Du kan alltid samla fler Kattpengar och guld!'
    : canFly ? (w === 1 ? `Jetpacken är vår! Nu flyger vi till ${next.name}!` : `Tanken är full! Nu flyger vi till ${next.name}!`)
    : !next ? (full ? 'Du har klarat sista världen. Nu är du en klockmästare!' : 'Sista världen! Klara alla banor så är du en klockmästare!')
    : full ? `Tanken är full! ${next.name} är inte färdig än, men snart.`
    : w === 1 ? 'Klara alla banor så kanske vi hittar en jetpack!'
    : `Klara alla banor så flyger vi till ${next.name}!`));
}

/* ---------- Kortet innan man startar en bana ---------- */
function openLevelCard(l) {
  const w = viewWorld, L = worldById(w).levels[l - 1], best = worldBest(w, l), exam = l === EXAM;
  $('#levelCardNum').textContent = exam ? `Värld ${w}` : `Bana ${w}-${l}`;
  $('#levelCardName').textContent = L.name;
  $('#levelCardEx').textContent = exam ? 'Lite av allt i världen' : `”${L.ex}”`;
  $('#levelCardMedal').textContent = best === undefined ? '' : medalFor(best, WORLD_ROUND * 3).emoji;
  $('#levelCardInfo').innerHTML = hasGold(w, l) ? `Du har redan guld här. Nu ger varje rätt svar 1 KP ${COIN}`
    : exam && !tankFull(w) && w === store.world ? 'Klara provet så blir tanken full!'
    : `Samla upp till ${WORLD_ROUND * 3} KP ${COIN}`;
  $('#levelPlayBtn').onclick = () => { closeLevelCard(); startWorldRound(w, l); };
  $('#levelCard').classList.remove('hidden');
}
const closeLevelCard = () => $('#levelCard').classList.add('hidden');

/* ---------- Slutsidan efter en bana ---------- */
function endWorldRound() {
  const w = G.world, max = WORLD_ROUND * 3, medal = medalFor(G.score, max);
  fillIfDone(w);
  const full = tankFull(w) && !G.fuelBefore && w === store.world;
  save();
  $('#endTitle').textContent = G.level === EXAM ? 'Provet klart!' : `Bana ${w}-${G.level} klar!`;
  $('#endStars').textContent = G.lowPay ? `+${G.roundStars} KP` : `${G.roundStars} av ${max} Kattpengar`;
  $('#endTank').classList.toggle('hidden', w < store.world);
  fillGauge($('#endTankGauge'), w);
  $('#endTankText').textContent = full
    ? (w === 1 ? 'Jetpacken är vår!' : w === WORLDS.length ? 'Du är en klockmästare!' : 'Tanken är full!')
    : fuelIn(w) >= TANK_WAIT ? 'Tanken är nästan full! Klara alla banor.' : 'Tanken fylls på!';
  // Först får man se medaljen, sedan kommer popupen
  if (full) setTimeout(() => { if ($('#end').classList.contains('active')) celebrateWorld(); }, 1800);
}

/* ---------- Flygturen till nästa värld ---------- */
function flyToNext() {
  const from = store.world, to = from + 1;
  if (!tankFull(from) || !worldById(to) || !worldById(to).ready) return;
  store.world = to;
  save();
  const f = $('#flight');
  f.style.setProperty('--from', worldById(from).sky[2]);
  f.style.setProperty('--to', worldById(to).sky[2]);
  f.style.setProperty('--sky-ink', worldById(to).ink);
  $('#flightText').textContent = `Värld ${to}: ${worldById(to).name}`;
  showScreen('flight');
  setTimeout(() => {
    openMap(to);
    showWelcome();
    confetti(120);
  }, 3600);
}

// Välkomstpopupen. Visas en gång per värld (store.landed = senaste världen man har fått den i).
const OUT_OF_FUEL = 'Tyvärr tog all bensin slut på vägen hit. För att komma till nästa värld, klara av banorna så fyller du på din jetpack igen.';
let welcomeNext = null;            // det som händer när man trycker på popupens knapp
function showWelcome() {
  const w = store.world;
  if (w <= store.landed || fuelIn(w) > 0) return;
  const W = worldById(w);
  $('#welcomeCard').style.setProperty('--map', `url("${W.img}")`);
  $('#welcomeCard').classList.remove('master');
  $('#welcomeBtn').textContent = 'Börja spela';
  $('#welcomeLabel').textContent = w === 1 ? 'Välkommen till' : 'Du har nått';
  $('#welcomeTitle').textContent = W.name;
  $('#welcomeText').textContent = W.welcome;
  $('#welcomeGoal').textContent = W.goal || OUT_OF_FUEL;
  $('#welcomePopup').classList.remove('hidden');
}
function showCleared() {
  const w = store.world, W = worldById(w);
  store.cleared = w;
  save();
  $('#welcomeCard').style.setProperty('--map', `url("${W.img}")`);
  $('#welcomeCard').classList.remove('master');
  $('#welcomeLabel').textContent = 'Du har klarat';
  $('#welcomeTitle').textContent = W.name;
  $('#welcomeText').textContent = `och ${w === 1 ? 'hittat en' : 'fyllt på din'} jetpack, dags att flyga till nästa värld!`;
  $('#welcomeGoal').textContent = '';
  $('#welcomeBtn').textContent = 'Flyg till nästa värld';
  welcomeNext = flyToNext;
  $('#welcomePopup').classList.remove('hidden');
  confetti(120);
}
// Visas en gång, när alla banor i den sista världen är klara
function showMaster() {
  $('#welcomeCard').style.setProperty('--map', `url("${worldById(WORLDS.length).img}")`);
  $('#welcomeCard').classList.add('master');
  $('#welcomeLabel').textContent = 'Grattis! Du är en';
  $('#welcomeTitle').textContent = 'Klockmästare!';
  $('#welcomeText').textContent = 'Du har klarat alla åtta världar. Nu kan du klockan, både med visare och siffror!';
  $('#welcomeGoal').textContent = 'Miso är jättestolt över dig. Du kan alltid gå tillbaka och samla mer guld och fler Kattpengar.';
  $('#welcomeBtn').textContent = 'Hurra!';
  $('#welcomePopup').classList.remove('hidden');
  confetti(200);
}
function closeWelcome() {
  if (isMaster()) store.master = true;
  store.landed = store.world;
  save();
  $('#welcomePopup').classList.add('hidden');
  const go = welcomeNext;
  welcomeNext = null;
  if (go) go();
  else if ($('#map').classList.contains('active')) showOutfitNews();
}

/* ---------- Små bilder ---------- */
const LOCK = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="3" fill="currentColor"/><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2.6"/></svg>';
const FLAG = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 22V3" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/><path d="M7 4h12l-3.5 4.2L19 12.5H7Z" fill="currentColor"/></svg>';
