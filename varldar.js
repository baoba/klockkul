'use strict';

/* =====================================================================
   VÄRLDARNA – kartan, banorna, tanken och jetpacken

   Varje värld har sex banor med tio uppgifter. De öppnas i tur och ordning.
   Den sista är ett prov.

   Kattpengar: 3/2/1 per uppgift. En bana som redan har guldstjärna ger 1 per rätt svar.
   Tanken:     varje KP man tjänar i världen fyller också tanken. Pengarna finns kvar till kläder.
               Den stannar vid TANK_WAIT tills alla sex banor är klara. Då blir den full,
               och en popup säger att det är dags att flyga till nästa värld.

   Ny värld: fyll i levels och kartan (img, sky, plates, trails = stigen mellan banorna, i % av kartan) och sätt ready: true.
   ===================================================================== */

const WORLD_ROUND = 10;           // uppgifter per bana
const TANK = 120;                 // KP som behövs för att fylla tanken (högst 180 i en värld)
const TANK_WAIT = 100;            // så långt når tanken innan alla banor är klara
const REPEATS = 3;                // så många av de tio uppgifterna kommer från tidigare världar
const EXAM = 6;                   // sista banan är provet

/* ---------- Uppgifter ---------- */
// Alla uppgifter har mode (vilken sorts klocka) och key (så att samma inte kommer två gånger i rad).
// read: true betyder att man läser av klockan och väljer rätt svar i stället för att ställa den.
const T = {
  fill:   (...amounts) => () => ({ mode: 'dela', ...fillTask(pick(amounts), 0) }),
  amount: (...amounts) => () => { const f = fillTask(pick(amounts), 0); return { mode: 'dela', ...f, read: true, key: 'r' + f.key }; },
  hand:   (...minutes) => () => { const m = pick(minutes); return { mode: 'dela', kind: 'hand', target: m, key: 'h' + m }; },   // ställ bara långa visaren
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
  // Räkna framåt: klockan visar from, svaret är add minuter senare. known = minuterna man har lärt sig hittills,
  // både klockan och svaren håller sig till dem.
  later:    (known, ...adds) => () => laterTask(known, pick(adds), true),
  setLater: (known, ...adds) => () => laterTask(known, pick(adds), false),
  ago:      (known, ...adds) => () => laterTask(known, -pick(adds), true),        // räkna bakåt
};
const MINUTES = [5, 10, 20, 40, 50, 55];
const ALL_MINUTES = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];
const HALVES = [0, 30], QUARTERS = [0, 15, 30, 45], EASY_MINUTES = [...QUARTERS, ...MINUTES];     // allt utom fem minuter i/över halv
const LATER = { 5: '5 minuter', 10: '10 minuter', 15: 'en kvart', 20: '20 minuter', 25: '25 minuter', 30: 'en halvtimme', 35: '35 minuter',
  40: '40 minuter', 45: 'tre kvart', 50: '50 minuter', 60: 'en timme' };

function digiTask(t, late, read) {
  return { mode: 'digital', t, pm: late || t < 60, late, read, key: (read ? 'rd' : 'sd') + (late ? 'k' : '') + t };
}
function laterTask(known, add, read) {
  const from = rand(12) * 60 + pick(known.filter(m => known.includes(mod(m + add, 60))));
  return { mode: 'ord', kind: 'later', known, from, add, t: mod(from + add, 720), pm: false, read, key: (read ? 'l' : 'sl') + from + (add < 0 ? '' : '+') + add };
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
    trails: [
      [[24, 70], [28, 76], [35, 80], [44, 81], [52, 79.5], [57, 75], [63, 71]],
      [[76, 62], [73, 58.5], [67, 56.5], [60, 54.5], [55, 52]],
      [[46, 46], [43, 42], [39, 40]],
      [[26, 38], [20.5, 35], [20.5, 29], [23, 24]],
      [[38, 19.3], [44, 20], [49, 22.8], [54, 23], [60, 20.3]],
    ],
    levels: [
      { name: 'Hel och halv',    ex: 'en halvtimme',          tasks: [T.fill(60, 30), T.amount(60, 30), T.hand(0, 30)] },
      { name: 'En kvart',        ex: 'en kvart',              tasks: [T.fill(15), T.amount(15), T.hand(15), T.fill(15, 30, 60), T.amount(15, 30, 60), T.hand(0, 15, 30)] },
      { name: 'Tre kvart',       ex: 'tre kvart',             tasks: [T.fill(45), T.amount(45), T.hand(45), T.fill(15, 30, 45, 60), T.amount(15, 30, 45, 60), T.hand(0, 15, 30, 45)] },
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
    trails: [
      [[37, 86], [43, 83.3], [50, 82.7], [56, 82.7], [64, 82.7], [71, 81], [75.5, 77]],
      [[69.5, 67], [67.5, 62], [64, 57.5], [57, 55.8], [48, 54.6], [43, 53.8]],
      [[41, 54], [47, 52.4], [52, 51], [57.5, 49], [62, 46.5]],
      [[60, 41], [54.5, 40], [50, 39], [50, 33], [50, 28]],
      [[50, 17.5]],
    ],
    levels: [
      { name: 'Hela timmar',     ex: 'klockan tre',           tasks: [T.set(0)] },
      { name: 'Läs hela timmar', ex: 'vad är klockan?',       tasks: [T.read(0)] },
      { name: 'Halva timmar',    ex: 'halv tre',              tasks: [T.set(30)] },
      { name: 'Läs halva timmar', ex: 'vad är klockan?',      tasks: [T.read(30)] },
      { name: 'Hela och halva',  ex: 'vad är klockan om en halvtimme?', tasks: [T.set(0, 30), T.later(HALVES, 30, 60), T.read(0, 30)] },
      { name: 'Provet',          ex: 'lite av allt',          tasks: [T.set(0), T.read(0), T.set(30), T.read(30), T.later(HALVES, 30, 60), T.start] },
    ],
  },
  {
    id: 3, name: 'Glitterfallen', ready: true,
    welcome: 'Ett svävande gyllene landskap med ett vattenfall av guld.',
    bg: '#FFF4D2', line: '#F0DCA0', node: '#DDA11E', dark: '#946600',
    img: 'kartor/glitterfallen.jpg', ink: '#FFFFFF',
    sky: ['#21190C', '#2B1F0C', '#37260D', '#2B1F0D', '#22190D'],
    plates: [[50, 83.3], [39, 66.8], [28.7, 41.2], [50, 49.8], [65, 27.8], [50, 14.8]],
    trails: [
      [[55, 80.5], [58, 77.5], [61.5, 73.5], [60, 69.5], [54, 67.8], [47, 67.3]],
      [[34, 65.5], [30, 62.5], [25.5, 58.5], [28, 55], [32.5, 52], [36, 48.5], [35, 44.5]],
      [[35, 44.5], [38, 48], [43, 49.5]],
      [[55, 47], [59.5, 44.5], [64, 43.5], [69, 41.5], [72.5, 39.5], [74.5, 37], [72, 33.5], [69, 31]],
      [[62, 25], [58.5, 22], [55.5, 18.5]],
    ],
    levels: [
      { name: 'Kvart över',      ex: 'kvart över tre',        tasks: [T.set(15)] },
      { name: 'Läs kvart över',  ex: 'vad är klockan?',       tasks: [T.read(15)] },
      { name: 'Kvart i',         ex: 'kvart i fyra',          tasks: [T.set(45)] },
      { name: 'Läs kvart i',     ex: 'vad är klockan?',       tasks: [T.read(45)] },
      { name: 'Över eller i?',   ex: 'vad är klockan om en kvart?', tasks: [T.set(15, 45), T.later(QUARTERS, 15, 30), T.read(15, 45)] },
      { name: 'Provet',          ex: 'lite av allt',          tasks: [T.set(15), T.read(15), T.set(45), T.read(45), T.later(QUARTERS, 15, 30, 45), T.read(0, 30)] },
    ],
  },
  {
    id: 4, name: 'Solöknen', ready: true,
    welcome: 'En vidsträckt öken med vit sand så långt ögat kan nå.',
    bg: '#FFF1D0', line: '#F3D9A0', node: '#E0912F', dark: '#AD6A17',
    img: 'kartor/soloknen.jpg', ink: '#003156',
    sky: ['#EDE2CE', '#EEE4D0', '#EDE2CC', '#E8DCC5', '#DFD1B8'],
    plates: [[24.8, 87.2], [43.1, 59.4], [67.1, 48.6], [34.7, 32.8], [69.5, 25.8], [50.5, 14.4]],
    trails: [
      [[31, 84], [36, 81.5], [38.5, 77.5], [34.5, 73], [31.5, 68.5], [33.5, 64], [37.5, 61.5]],
      [[50, 58], [54, 56.5], [58, 54], [62, 51.5]],
      [[66.5, 45], [63, 42.5], [55, 42.8], [48, 42.3], [43, 40.5], [40.5, 37]],
      [[39, 30.8], [46, 29.3], [54, 30], [61, 30], [65.5, 28]],
      [[65, 23.5], [61.5, 20], [58, 17.5]],
    ],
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
    trails: [
      [[29.5, 86], [33, 83], [37, 80.5], [43, 79.5]],
      [[43.5, 74.5], [40, 71], [36.5, 66.5], [32, 63]],
      [[31, 60], [35, 56], [39, 52.5], [44, 50.5]],
      [[55, 47.5], [59, 45.5], [64, 43.5], [68, 41.5], [70.5, 38], [73, 34]],
      [[73, 27.5], [69.5, 24.5], [63, 24], [57, 25.5], [51.5, 24]],
    ],
    levels: [
      { name: 'Fem minuter', ex: 'fem minuter över tre', tasks: [T.set(5), T.set(55)] },
      { name: 'Tio minuter', ex: 'tio minuter i fyra', tasks: [T.set(10), T.set(50)] },
      { name: 'Tjugo minuter', ex: 'tjugo minuter över tre', tasks: [T.set(20), T.set(40)] },
      { name: 'Läs minuterna', ex: 'vad är klockan?', tasks: [T.read(5, 10, 20), T.read(40, 50, 55)] },
      { name: 'Alla minuter', ex: 'vad är klockan om 20 minuter?', tasks: [T.set(...MINUTES), T.later(EASY_MINUTES, 5, 10, 20), T.read(...MINUTES)] },
      { name: 'Provet', ex: 'lite av allt', tasks: [T.set(5, 55), T.set(10, 50), T.set(20, 40), T.read(5, 10, 20), T.read(40, 50, 55), T.later(EASY_MINUTES, 10, 20)] },
    ],
  },
  {
    id: 6, name: 'Lavaträsket', ready: true,
    welcome: 'Ett vulkaniskt träsk fyllt med magma och övervuxet med slingrande murgröna.',
    bg: '#FFE1D6', line: '#F6BFAD', node: '#D8442B', dark: '#A12C18',
    img: 'kartor/lavatrasket.jpg', ink: '#FFFFFF',
    sky: ['#393630', '#38352F', '#373430', '#363431', '#353330'],
    plates: [[61.2, 73], [22.4, 63.4], [50, 49.7], [33.5, 37.9], [73.6, 29.1], [49.9, 10.3]],
    trails: [
      [[54, 69], [48, 67.5], [42, 68.8], [35, 70], [28.5, 69], [25, 67]],
      [[28, 61], [32, 58.5], [36, 56], [41, 53.5], [45, 52]],
      [[46, 46.5], [41.5, 43.5], [37.5, 41]],
      [[39, 35], [44, 32], [50, 30], [57, 29], [63, 30], [68, 30]],
      [[69, 25.5], [65, 22.5], [58, 21.5], [51, 20], [50, 16]],
    ],
    levels: [
      { name: 'Fem minuter i halv', ex: 'fem minuter i halv tre', tasks: [T.set(25)] },
      { name: 'Läs fem minuter i halv', ex: 'vad är klockan?', tasks: [T.read(25)] },
      { name: 'Fem minuter över halv', ex: 'fem minuter över halv tre', tasks: [T.set(35)] },
      { name: 'Läs fem minuter över halv', ex: 'vad är klockan?', tasks: [T.read(35)] },
      { name: 'Före eller efter halv?', ex: 'vad är klockan om 25 minuter?', tasks: [T.set(25, 35), T.later(ALL_MINUTES, 20, 25), T.read(25, 35)] },
      { name: 'Provet', ex: 'lite av allt', tasks: [T.set(25), T.read(25), T.set(35), T.read(35), T.set(...MINUTES), T.later(ALL_MINUTES, 20, 25, 35)] },
    ],
  },
  {
    id: 7, name: 'Blomöarna', ready: true,
    welcome: 'En liten skärgård bestående av flera små öar i varierande färger och klimat.',
    bg: '#FFE5F1', line: '#F8C3DB', node: '#E0558F', dark: '#AB3567',
    img: 'kartor/blomoarna.jpg', ink: '#FFFFFF',
    sky: ['#2D719B', '#357EA6', '#387EA6', '#3B84A6', '#3C7C9F'],
    plates: [[23.1, 80.4], [51.7, 69.2], [33.7, 49.9], [68.6, 49.3], [78.4, 30.4], [50.1, 19.2]],
    trails: [
      [[30, 79], [35, 77], [39, 75], [45, 72.5]],
      [[48, 66], [45, 62.5], [41, 58.5], [37.5, 55.5]],
      [[43, 50], [47, 49.2], [51.5, 48.7], [56.5, 49.5], [62, 49.5]],
      [[71.5, 44], [74, 40], [76, 36]],
      [[72, 28], [68, 26.2], [63.5, 24], [57.5, 22.5]],
    ],
    levels: [
      { name: 'Efter tolv på dagen', ex: '15:00', tasks: [T.setLate(0)] },
      { name: 'Halvtimmar efter tolv', ex: '14:30', tasks: [T.setLate(30)] },
      { name: 'Läs eftermiddagstider', ex: '03:00 eller 15:00?', tasks: [T.readLate(0, 30)] },
      { name: 'Kvartar efter tolv', ex: '16:45', tasks: [T.setLate(15, 45), T.readLate(15, 45)] },
      { name: 'Hela kvällen', ex: '18:20', tasks: [T.setLate(5, 10, 20, 25, 35, 40, 50, 55), T.readLate(5, 10, 20, 25, 35, 40, 50, 55)] },
      { name: 'Provet', ex: 'lite av allt', tasks: [T.setLate(0), T.setLate(30), T.setLate(15, 45), T.readLate(0, 30, 15, 45), T.readLate(...MINUTES), T.later(ALL_MINUTES, 20, 25, 35)] },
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
    trails: [
      [[31, 78.5], [35, 76], [40, 74.3], [44, 73.8]],
      [[47, 65], [45, 61], [42, 58], [38, 56.5]],
      [[43, 50.5], [50, 49], [55, 49], [60, 50]],
      [[71, 44], [72.5, 40], [75, 37]],
      [[70, 28], [66, 25.5], [60, 24.5], [55, 22]],
    ],
    levels: [
      { name: 'En timme senare', ex: 'vad är klockan om en timme?', tasks: [T.later(ALL_MINUTES, 60), T.later(ALL_MINUTES, 30)] },
      { name: 'En kvart senare', ex: 'vad är klockan om en kvart?', tasks: [T.later(ALL_MINUTES, 15), T.later(ALL_MINUTES, 15, 45)] },
      { name: 'Många minuter senare', ex: 'vad är klockan om 25 minuter?', tasks: [T.later(ALL_MINUTES, 20, 25), T.later(ALL_MINUTES, 35, 40)] },
      { name: 'Ställ fram klockan', ex: '25 minuter framåt', tasks: [T.setLater(ALL_MINUTES, 15, 20, 30), T.setLater(ALL_MINUTES, 25, 35, 40)] },
      { name: 'För en stund sedan', ex: 'vad var klockan för en kvart sedan?', tasks: [T.ago(ALL_MINUTES, 5, 10, 15), T.ago(ALL_MINUTES, 20, 30, 60)] },
      { name: 'Provet', ex: 'lite av allt', tasks: [T.set(...ALL_MINUTES), T.setLate(...ALL_MINUTES), T.readLate(...ALL_MINUTES), T.later(ALL_MINUTES, 25, 35, 40, 50), T.setLater(ALL_MINUTES, 20, 25, 40), T.ago(ALL_MINUTES, 10, 15, 20, 30)] },
    ],
  },
];
const worldById = id => WORLDS[id - 1];

/* ---------- Vad man har klarat ---------- */
const worldBest = (w, l) => store.best[`w${w}-${l}`];
const levelOpen = (w, l) => w <= store.world && (l === 1 || worldBest(w, l) !== undefined || worldBest(w, l - 1) !== undefined);
const hasGold = (w, l) => worldBest(w, l) !== undefined && medalFor(worldBest(w, l), WORLD_ROUND * 3).name === 'Guldstjärna';
const hasSilver = (w, l) => worldBest(w, l) !== undefined && medalFor(worldBest(w, l), WORLD_ROUND * 3).name !== 'Bronsstjärna';
const silversInWorld = w => [1, 2, 3, 4, 5, 6].filter(l => hasSilver(w, l)).length;
const fuelIn = w => store.fuel[w] || 0;
const worldDone = w => [1, 2, 3, 4, 5, 6].every(l => worldBest(w, l) !== undefined);
const tankFull = w => fuelIn(w) >= TANK;
const isMaster = () => store.world === WORLDS.length && tankFull(WORLDS.length);     // hela spelet är klart

function addFuel(w, kp) { store.fuel[w] = Math.max(fuelIn(w), Math.min(TANK_WAIT, fuelIn(w) + kp)); }
function fillIfDone(w) { if (worldDone(w)) store.fuel[w] = TANK; }

// Banan Miso står på: nästa ospelade, annars den första utan guldstjärna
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
  let makers = [];
  if (l === EXAM) while (makers.length < WORLD_ROUND) makers.push(...shuffle(tasks).slice(0, WORLD_ROUND - makers.length));   // en av varje, sedan ett varv till
  else {
    makers = Array.from({ length: WORLD_ROUND }, (_, i) => tasks[i % tasks.length]);
    if (w > 1) {
      // Repetition från tidigare världar, men aldrig som första uppgift
      const earlier = WORLDS.slice(0, w - 1).flatMap(x => x.levels.slice(0, EXAM - 1).flatMap(y => y.tasks));
      shuffle(makers.map((_, i) => i).slice(1)).slice(0, REPEATS).forEach(i => { makers[i] = pick(earlier); });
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
    : q.kind === 'later' ? (q.add < 0 ? `Vad var klockan för ${LATER[-q.add]} sedan?` : `Vad är klockan om ${LATER[q.add]}?`)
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

// Räknat åt fel håll, fel timme eller en siffra för lite eller för mycket. Bara tider man har lärt sig.
const wrongLater = q => twoOf(q.t, [q.from - q.add, q.t + 60, q.t - 60, q.t - 5, q.t + 5].filter(x => q.known.includes(mod(x, 60))));

function readWrongMsg(q) {
  G.choice.button.classList.replace('chosen', 'wrong');
  G.choice = null;
  const H = Math.floor(q.t / 60), name = h => h % 12 === 0 ? 12 : h % 12, min = q.t % 60;
  const cHour = x => `<b class="c-hour">${x}</b>`, cMin = x => `<b class="c-min">${x}</b>`;
  if (q.kind === 'later') {
    const back = q.add < 0, n = Math.abs(q.add), way = back ? 'bakåt' : 'framåt';
    if (G.attempts === 1) return n === 60 ? 'Inte riktigt. En timme är ett helt varv för den <b class="c-min">långa</b> visaren.'
      : 'Inte riktigt. Börja där den <b class="c-min">långa</b> visaren står och räkna ' + way + '.';
    if (n === 60) return 'Psst! Den långa visaren hamnar på samma ställe. Det är bara timmen som ändras.';
    return `Psst! Varje siffra är fem minuter. Flytta den <b class="c-min">långa</b> visaren ${n === 5 ? 'en siffra' : cMin(n / 5) + ' siffror'} ${way}.`;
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
   om den annars skulle täcka en annan bana, knapparna uppe till höger eller hamna utanför kartan. */
const PIN_AWAY = 15.5, PIN_ROOM = 11;      // avstånd till banan och till andra banor (% av kartan)
const PIN_SIDES = [{ x: 0, y: -1, turn: 0 }, { x: -1, y: 0, turn: -90 }, { x: 1, y: 0, turn: 90 }];
function pinSide(plates, level) {
  const [nx, ny] = plates[level - 1];
  const spot = s => [nx + s.x * PIN_AWAY, ny + s.y * PIN_AWAY];
  const free = s => {
    const [x, y] = spot(s);
    return y > 8 && x > 17 && x < 92 && !(x > 58 && y < 21) && plates.every(([a, b], i) => i === level - 1 || Math.hypot(a - x, b - y) > PIN_ROOM);
  };
  return PIN_SIDES.find(free) || PIN_SIDES[0];
}

// Ställer pilen så att spetsen pekar på punkten. turn = vridning i grader (0 = pilen står ovanför).
function setPin([x, y], turn, away) {
  const pin = $('#mapPin'), a = turn * Math.PI / 180, dx = Math.sin(a), dy = -Math.cos(a);
  place(pin, [x + dx * away, y + dy * away]);
  pin.style.setProperty('--turn', turn + 'deg');
  pin.style.setProperty('--dx', dx);
  pin.style.setProperty('--dy', dy);
}

function pinFace() {
  const { images, face: [cx, cy, size] } = wornOutfit(), f = $('#pinFace').style;   // bilderna är 460 × 560
  f.backgroundImage = `url("${images.normal}")`;
  f.backgroundSize = `${460 / size * 100}% auto`;
  f.backgroundPosition = `${(cx - size / 2) / (460 - size) * 100}% ${(cy - size / 2) / (560 - size) * 100}%`;
}

/* Pilen vandrar längs stigen när nästa bana har öppnats, annars står den bara på plats. */
const PIN_WALK = 10.5;                     // avstånd till stigen under vandringen (% av kartan)
const PIN_SPEED = 20;                      // % av kartan per sekund
const pinAt = {};                          // banan pilen senast stod vid, per värld
let pinWalk = 0;                           // numret på den senaste vandringen (en ny avbryter den gamla)
let pinWalking = false;

function movePin(w, here) {
  const { plates, trails } = worldById(w), from = pinAt[w], end = pinSide(plates, here), pin = $('#mapPin');
  const arrive = () => {
    pinWalking = false;
    pin.classList.remove('walking');
    setPin(plates[here - 1], end.turn, PIN_AWAY);
    $('#mapNodes').children[here - 1].classList.add('here');
  };
  const id = ++pinWalk;
  pinAt[w] = here;
  pinFace();
  if (!from || from >= here || matchMedia('(prefers-reduced-motion: reduce)').matches) return arrive();

  // Stigen som en mjuk kurva genom punkterna (Catmull-Rom)
  const p = [plates[from - 1]];
  for (let l = from; l < here; l++) p.push(...trails[l - 1], plates[l]);
  let d = `M${p[0]}`;
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c;
    d += `C${b[0] + (c[0] - a[0]) / 6} ${b[1] + (c[1] - a[1]) / 6} ${c[0] - (e[0] - b[0]) / 6} ${c[1] - (e[1] - b[1]) / 6} ${c}`;
  }
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', d);
  const length = path.getTotalLength(), start = pinSide(plates, from).turn;
  const time = Math.min(4500, Math.max(1300, length / PIN_SPEED * 1000)), wait = 500;      // en kort paus först, så att man hinner se kartan
  const ease = t => t < .5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t);
  let t0 = null;
  pinWalking = true;
  pin.classList.add('walking');
  setPin(p[0], start, PIN_AWAY);
  const step = now => {
    if (id !== pinWalk) return;
    if (t0 === null) t0 = now;
    const t = Math.min(1, Math.max(0, (now - t0 - wait) / time)), pos = path.getPointAtLength(length * ease(t));
    if (t === 1) {
      arrive();
      if ($('#map').classList.contains('active') && $('#levelCard').classList.contains('hidden')) showOutfitNews();
      return;
    }
    // Reser sig upp i början och ställer sig till rätta i slutet, med små skutt på vägen
    const out = ease(Math.min(1, t / .2)), into = ease(Math.max(0, (t - .8) / .2));
    const turn = start * (1 - out) + end.turn * into, near = Math.min(out, 1 - into);
    const hop = Math.abs(Math.sin(t * time / 1000 * Math.PI * 2.2)) * 1.3 * near;
    setPin([pos.x, pos.y - hop], turn, PIN_AWAY + (PIN_WALK - PIN_AWAY) * near);
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function renderMap(message) {
  const w = viewWorld, W = worldById(w);
  $$('[data-stars]').forEach(e => e.textContent = starBalance());
  $('#wardrobeBtn').classList.toggle('news', newOutfits().length > 0);
  $('#worldLabel').textContent = `Värld ${w}`;
  $('#worldName').textContent = W.name;

  $('#map').style.setProperty('--sky', `linear-gradient(${W.sky.join(', ')})`);
  $('#map').style.setProperty('--sky-ink', W.ink);
  $('#mapImg').src = W.img;

  const nodes = $('#mapNodes'), here = currentLevel(w);
  nodes.innerHTML = '';
  W.levels.forEach((L, i) => {
    const l = i + 1, open = levelOpen(w, l), best = worldBest(w, l), exam = l === EXAM;
    const b = document.createElement('button');
    b.className = 'node' + (open ? '' : ' locked') + (exam ? ' exam' : '');
    b.innerHTML = `<span class="node-disc">${!open ? LOCK : exam ? FLAG : l}</span>
      ${best !== undefined ? `<span class="node-medal">${medalFor(best, WORLD_ROUND * 3).emoji}</span>` : ''}`;
    b.setAttribute('aria-label', `${exam ? 'Provet' : `Bana ${l}, ${L.name}`}${open ? '' : ', låst'}`);
    b.onclick = () => open ? openLevelCard(l) : mapSay(exam ? 'Klara alla andra banor först, så öppnas provet.' : `Klara bana ${l - 1} först, så öppnas den här.`);
    place(b, W.plates[i]);
    nodes.appendChild(b);
  });

  movePin(w, here);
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
    passed ? 'Här har vi redan varit. Du kan alltid samla fler Kattpengar och guldstjärnor!'
    : canFly ? (w === 1 ? `Jetpacken är vår! Nu flyger vi till ${next.name}!` : `Tanken är full! Nu flyger vi till ${next.name}!`)
    : !next ? (full ? 'Du har klarat sista världen. Nu är du en klockmästare!' : 'Sista världen! Klara alla banor så är du en klockmästare!')
    : full ? `Tanken är full! ${next.name} är inte färdig än, men snart.`
    : w === 1 ? 'Klara alla banor så kanske vi hittar en jetpack!'
    : `Klara alla banor så flyger vi till ${next.name}!`));
}

/* ---------- Världskartan ---------- */
// Var världarna ligger på bilden: mitten x, mitten y, bredd, höjd (i % av bilden)
const WORLD_SPOTS = [[16, 50, 24, 30], [28, 25, 22, 32], [71.5, 27, 22, 38], [84, 50, 22, 26], [50, 83, 23, 32], [76, 81, 25, 34], [26, 80, 24, 32], [50, 17, 22, 27]];

// Molnen som döljer låsta världar: ellipser (mitten x, y, radie x, y) på en yta som är 1400 × 787
const WORLD_CLOUDS = [[],
  [[385, 165, 165, 105], [465, 285, 105, 80], [245, 200, 30, 45]],
  [[1010, 195, 165, 145], [1215, 175, 45, 50], [862, 255, 30, 60]],
  [[1270, 400, 160, 140], [1090, 410, 95, 50], [1290, 285, 120, 45]],
  [[675, 670, 225, 125], [480, 765, 60, 35], [880, 765, 60, 35], [800, 552, 45, 18]],
  [[1110, 640, 215, 165], [915, 540, 55, 45], [1290, 725, 80, 60]],
  [[410, 565, 90, 62], [220, 640, 112, 78], [430, 690, 52, 34], [400, 525, 75, 25], [305, 700, 45, 25]],
  [[700, 138, 135, 82]],
];
function cloudsHTML() {
  const back = [], front = [];
  WORLD_CLOUDS.forEach((areas, i) => {
    if (i < store.world) return;
    areas.forEach(([cx, cy, rx, ry]) => {
      for (let row = 0, y = -ry; y <= ry; y += 38, row++) for (let x = -rx + (row % 2) * 26; x <= rx; x += 52) {
        if ((x / rx) ** 2 + (y / ry) ** 2 > 1.02) continue;
        const slump = k => Math.abs(Math.sin((cx + x) * 12.9 + (cy + y) * 78.2 + k) * 43758.5) % 1;   // samma "slump" varje gång
        const px = cx + x + slump(1) * 26 - 13, py = cy + y + slump(2) * 20 - 10;
        back.push([px, py, 44 + slump(3) * 14]);                       // tätt lager som döljer
        if (slump(4) > .45) front.push([px, py - 6, 22 + slump(5) * 26]);   // ljusa tussar som ger form
      }
    });
  });
  const dots = (list, fill) => list.sort((a, b) => a[1] - b[1]).map(([x, y, r]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="${fill}"/>`).join('');
  const layer = (name, inner) => `<svg class="wm-clouds ${name}" viewBox="0 0 1400 787" preserveAspectRatio="none" aria-hidden="true">
    <defs><linearGradient id="tuss" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#F1F4FF" stop-opacity=".85"/><stop offset="1" stop-color="#C6D0F0" stop-opacity="0"/></linearGradient></defs>${inner}</svg>`;
  return layer('back', dots(back, '#BCC8EC')) + layer('front', dots(front, 'url(#tuss)'));
}

const adventureStarted = () => store.landed > 0;

function openWorlds() {
  showScreen('worlds');
  $('#wmText').textContent = !adventureStarted() ? `Tryck på ${worldById(1).name} så börjar vi!` : store.world === 1 ? 'Vad finns under molnen? Det får vi snart se!' : 'Vart ska vi åka?';
  const box = $('#wmPlaces');
  box.innerHTML = cloudsHTML();
  WORLDS.forEach(x => {
    const open = x.id <= store.world, b = document.createElement('button'), [px, py, bw, bh] = WORLD_SPOTS[x.id - 1];
    b.className = 'wm-place' + (open ? '' : ' locked');
    b.style.cssText = `left:${px}%; top:${py}%; width:${bw}%; height:${bh}%; --chip:${x.node}`;
    b.setAttribute('aria-label', `Värld ${x.id}, ${x.name}${open ? '' : ', låst'}`);
    b.innerHTML = `<span class="wm-name">${open ? '' : LOCK}${x.name}</span>`;
    b.onclick = () => {
      if (open) { openMap(x.id); showWelcome(); return; }
      $('#wmText').textContent = x.id === store.world + 1 ? `Klara alla banor i ${worldById(store.world).name} så flyger vi till ${x.name}!`
        : `${x.name} ligger längre bort. Vi tar en värld i taget!`;
      b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope');
    };
    box.appendChild(b);
  });

  // Samma pil som på kartorna visar var Miso är
  pinFace();
  const pin = $('#mapPin').cloneNode(true), [x, y] = WORLD_SPOTS[viewWorld - 1];
  pin.removeAttribute('id');
  pin.querySelector('#pinFace').removeAttribute('id');
  pin.classList.remove('walking');
  pin.style.cssText = `left:${x}%; top:${y - 5}%; --turn:0deg; --dx:0; --dy:-1`;
  box.appendChild(pin);

  centerWorlds();
}

// Stående får inte hela kartan plats i bredd: börja där Miso är. Liggande ligger den mitt på skärmen.
function centerWorlds() {
  const s = $('#wmScroll'), x = WORLD_SPOTS[viewWorld - 1][0] / 100;
  s.scrollLeft = matchMedia('(orientation:portrait)').matches ? x * s.scrollWidth - s.clientWidth / 2 : 0;
}

/* ---------- Kortet innan man startar en bana ---------- */
function openLevelCard(l) {
  const w = viewWorld, L = worldById(w).levels[l - 1], exam = l === EXAM;
  $('#levelCardNum').textContent = exam ? `Värld ${w}` : `Bana ${w}-${l}`;
  $('#levelCardName').textContent = L.name;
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
  // Först får man se stjärnan, sedan kommer popupen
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
  $('#welcomeGoal').textContent = 'Miso är jättestolt över dig. Du kan alltid gå tillbaka och samla fler guldstjärnor och Kattpengar.';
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
