'use strict';

/* =====================================================================
   VÄRLDARNA – kartan, banorna, tanken och jetpacken

   Varje värld har sex banor med tio uppgifter. De öppnas i tur och ordning.
   Den sista är ett prov.

   Kattpengar: 3/2/1 per uppgift. En bana som redan har guldstjärna ger 1 per rätt svar.
   Tanken:     guldstjärna fyller på med tre stjärnor, silver två och brons en. Sex banor med guld = full tank.
               När alla banor är klara fyller vännen på det som saknas, så att alla kommer vidare.
               Tanken räknas ut från resultaten, så den behöver inte sparas. Kattpengarna är bara till kläder.

   Berättelsen: Miso är på väg hem från semestern när raketen kraschar i ett stenregn. Han hamnar i landet Tidsrymden, där alla
               klockor har stannat och varje värld har fastnat i ett ögonblick. Invånarna kan bygga ihop raketen igen, men först måste
               Miso laga klockorna så att de kan gå på maskerad. I varje värld hämtar han en vän (friend).
               welcome = när man kommer dit, say = Miso påminner om det på kartan, done = när alla banor är klara.

   Ny värld: fyll i levels och kartan (img, sky, plates, trails = stigen mellan banorna, i % av kartan) och sätt ready: true.
   ===================================================================== */

const WORLD_ROUND = 10;           // uppgifter per bana
const TANK = 18;                  // stjärnor i en full tank (sex banor med guldstjärna)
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
    friend: 'Kakan', pics: ['kakan-matt', 'kakan'], faces: [[298, 170, 370], [400, 185, 410]], spot: [85, 20],     // bilderna i bilder/mascot/ (innan och efter att världen är klar), ansiktet i dem (mitt x, mitt y, storlek av 600) och platsen vid sista banan
    welcome: 'Här har det varit frukost i tre veckor, och norwichterriern Kakan orkar inte en enda tallrik fil till! Dessutom är hela Tidsrymden bjuden på maskerad, men den börjar ju aldrig.',
    say: 'Kakan har ätit frukost i tre veckor! Klara alla banor så att hon får äta något annat och hänga med på festen.',
    done: 'Klockan går! Kakan gråter av lycka. Det är lunch! Nu bär det av till maskeraden, utklädd till ostmacka.',
    part: ['Mittendelen', 'Kakan har nosat reda på raketens mittendel. Den luktar bara lite fil.'],
    bg: '#EAF4D6', line: '#CFE3AE', node: '#4FA64B', dark: '#357A33',
    fade: '#84ADEE',      // färgen kartan tonar över i på banorna
    img: 'bilder/kartor/klippkullarna.jpg', ink: '#FFFFFF',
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
    friend: 'Blixten', pics: ['blixten-vaken', 'blixten'], faces: [[450, 235, 400], [455, 255, 400]], spot: [64.8, 19],
    welcome: 'Här har det varit läggdags i elva dagar. Sköldpaddan Blixten har borstat tänderna 412 gånger och är fortfarande inte trött.',
    say: 'Blixten har borstat tänderna 412 gånger! Klara alla banor så att det äntligen blir morgon och Blixten kan susa till festen.',
    done: 'Godmorgon! Blixten är utklädd till racerbil och kör iväg direkt. Vi hinner äta frukost innan Blixten är framme vid dörren.',
    part: ['Bakdelen', 'Blixten har burit hit raketens bakdel på skalet. Det gick nästan fort!'],
    bg: '#FFDDEB', line: '#F9BFD6', node: '#62B4E8', dark: '#2F7DB3',
    fade: '#F6D3DA',      // färgen kartan tonar över i på banorna
    img: 'bilder/kartor/molntopparna.jpg', ink: '#003156',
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
    friend: 'Skrållan',
    welcome: 'Här har det varit städdags i en månad. Skatan Skrållan har putsat vattenfallet. Två gånger.',
    say: 'Skrållan har städat i en hel månad! Klara alla banor så att Skrållan får släppa dammsugaren och dansa på festen.',
    done: 'Städningen är slut! Skrållan är utklädd till discokula och lovar att aldrig mer dammsuga en flod.',
    part: ['Fönstret', 'Skrållan har putsat raketens fönster så länge att det nästan inte syns.'],
    bg: '#FFF4D2', line: '#F0DCA0', node: '#DDA11E', dark: '#946600',
    fade: '#33240E',      // färgen kartan tonar över i på banorna
    img: 'bilder/kartor/glitterfallen.jpg', ink: '#FFFFFF',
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
    friend: 'Kurt',
    welcome: 'Här har det varit tupplur så länge att en fågel har byggt bo på kamelen Kurt.',
    say: 'En fågel har byggt bo på Kurt! Klara alla banor så att Kurt vaknar och hänger med på festen. Fågeln också!',
    done: 'Kurt är vaken och utklädd till glass! Fågeln vill också följa med på festen.',
    part: ['Nosen', 'Kurt har haft raketens nos som hatt på puckeln. Den är fortfarande varm.'],
    bg: '#FFF1D0', line: '#F3D9A0', node: '#E0912F', dark: '#AD6A17',
    fade: '#EBDDC0',      // färgen kartan tonar över i på banorna
    img: 'bilder/kartor/soloknen.jpg', ink: '#003156',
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
    friend: 'Molly',
    welcome: 'Här har det varit fem minuter kvar till rast i nio dagar. Mullvaden Molly räknar fortfarande ner.',
    say: 'Molly har väntat på rast i nio dagar! Klara alla banor så att det äntligen blir rast och Molly kan springa till festen.',
    done: 'RAST! Molly är utklädd till giraff, men sprang så fort att hon glömde halsen.',
    part: ['Vänstra vingen', 'Molly grävde upp en vinge. Hon trodde att det var en jättestor morot.'],
    bg: '#EFE3F6', line: '#D8C0E6', node: '#9556B8', dark: '#6C3989',
    fade: '#2B2636',      // färgen kartan tonar över i på banorna
    img: 'bilder/kartor/svampgruvorna.jpg', ink: '#FFFFFF',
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
    friend: 'Doris',
    welcome: 'Här har det varit grillkväll i två veckor. Draken Doris korv är inte längre en korv. Den är ett kol.',
    say: 'Doris har grillat samma korv i två veckor! Klara alla banor så att Doris får äta något som inte är kol och hänga med på festen.',
    done: 'Äntligen är maten klar! Doris är utklädd till snögubbe och tar med korven som present.',
    part: ['Motorn', 'Doris har fått fart på raketens motor. Det räckte med en nysning.'],
    bg: '#FFE1D6', line: '#F6BFAD', node: '#D8442B', dark: '#A12C18',
    fade: '#38322F',      // färgen kartan tonar över i på banorna
    img: 'bilder/kartor/lavatrasket.jpg', ink: '#FFFFFF',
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
    friend: 'Bosse',
    welcome: 'Här har de sjungit ”Ja, må han leva” i fyra dagar. Biet Bosse ler, men bara med munnen.',
    say: 'Bosse har fyllt år i fyra dagar! Klara alla banor så att sången tar slut och Bosse får gå på någon annans fest.',
    done: 'Sången är slut! Bosse är utklädd till humla. Han vill påpeka att det är något helt annat än ett bi.',
    part: ['Högra vingen', 'Bosse kan allt om vingar. Den här surrar alldeles för lite, tycker han.'],
    bg: '#FFE5F1', line: '#F8C3DB', node: '#E0558F', dark: '#AB3567',
    fade: '#7DB8DA',      // färgen kartan tonar över i på banorna
    img: 'bilder/kartor/blomoarna.jpg', ink: '#FFFFFF',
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
    friend: 'Plupp',
    welcome: 'Här har festen börjat ”alldeles strax” sedan i somras. Rymdvarelsen Plupp har blåst upp 9 000 ballonger.',
    say: 'Plupp har blåst upp 9 000 ballonger! Klara alla banor så att festen börjar innan luften tar slut!',
    done: 'Alla klockor går och maskeraden börjar! Vännerna har byggt ihop Misos raket igen. Det blev bara tre delar över.',
    part: ['Dörren', 'Den sista klockan går! Plupp hade raketens dörr hemma. Den har varit matbord i 900 år.'],
    bg: '#E0E0FB', line: '#C0BEF2', node: '#4B47B5', dark: '#322F85',
    fade: '#232347',      // färgen kartan tonar över i på banorna
    img: 'bilder/kartor/stjarnvarlden.jpg', ink: '#FFFFFF',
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
const starsFor = (w, l) => worldBest(w, l) === undefined ? 0 : hasGold(w, l) ? 3 : hasSilver(w, l) ? 2 : 1;
const starsIn = w => [1, 2, 3, 4, 5, 6].reduce((sum, l) => sum + starsFor(w, l), 0);
const fuelIn = w => worldDone(w) ? TANK : starsIn(w);
const worldDone = w => [1, 2, 3, 4, 5, 6].every(l => worldBest(w, l) !== undefined);
const tankFull = w => fuelIn(w) >= TANK;
const isMaster = () => store.world === WORLDS.length && tankFull(WORLDS.length);     // hela spelet är klart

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
  say(G.index === 0 ? 'Välj ett svar och tryck sedan på Klar.' : '', '');

  // Digitala svar räknas i minuter på hela dygnet (0–1439), övriga på tolv timmar
  const digi = q.mode === 'digital';
  const right = amount ? q.target : digi ? q.t + (q.pm ? 720 : 0) : q.t;
  const wrong = amount ? shuffle([15, 30, 45, 60].filter(a => a !== right)).slice(0, 2)
    : digi ? wrongDigital(q, right) : q.kind === 'later' ? wrongLater(q) : wrongTimes(q.t);
  G.choice = null;                               // valet räknas först när man trycker på Klar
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
  set('--w-img', c && `url("${c.img}")`);
  set('--w-fade', c && c.fade);
  document.documentElement.classList.toggle('in-world', !!c);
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
  if (refuelling) return;
  const w = store.world, next = worldById(w + 1);
  if (isMaster()) { if (!store.master) showPart(); }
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

// Visar ansiktet [mitt x, mitt y, storlek] ur en bild som är w × h stor i en rund ram
function cropFace(el, src, [cx, cy, size], w, h) {
  const f = el.style;
  f.backgroundImage = `url("${src}")`;
  f.backgroundSize = `${w / size * 100}% auto`;
  f.backgroundPosition = `${(cx - size / 2) / (w - size) * 100}% ${(cy - size / 2) / (h - size) * 100}%`;
}
// Den runda guldramen med en väns ansikte (i = 0 före och 1 efter att världen är klar)
const friendRing = () => '<svg viewBox="-50 -50 100 100" aria-hidden="true"><circle class="pin-edge" r="46"/><circle class="pin-body" r="46"/><circle class="pin-rim" r="43.5"/></svg><span class="pin-face"></span>';
const friendFace = (box, W, i) => cropFace(box.querySelector('.pin-face'), `bilder/mascot/${W.pics[i]}.png`, W.faces[i], 600, 600);
function pinFace() {
  const { images, face } = wornOutfit();
  cropFace($('#pinFace'), images.normal, face, 460, 560);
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
  const time = Math.min(4500, Math.max(1300, length / PIN_SPEED * 1000)), wait = refuelling ? refuelTime : 500;      // en kort paus först, så att man hinner se kartan och tanken fyllas på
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
  $('#wardrobeBtn').classList.toggle('hidden', !shopOpen());       // butiken är en överraskning tills Kakan är räddad
  $('#worldLabel').textContent = `Värld ${w}`;
  $('#worldName').textContent = W.name;

  $('#map').style.setProperty('--sky', `linear-gradient(${W.sky.join(', ')})`);
  $('#map').style.setProperty('--sky-ink', W.ink);
  $('#mapImg').src = W.img;
  $('#map').dataset.w = w;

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

  // Vännen visas i en rund ram vid sista banan, i samma stil som Misos nål, så att man ser vart man ska
  if (W.pics) {
    // Maskeraddräkten är en överraskning: den syns först när popupen "Du har klarat" har visats
    const done = w < store.world || w <= store.cleared || store.master, b = document.createElement('button');
    b.className = 'map-friend';
    b.setAttribute('aria-label', W.friend);
    b.innerHTML = friendRing();
    friendFace(b, W, done ? 1 : 0);
    b.onclick = () => mapSay(done ? `${W.friend} är redo för maskeraden!` : `Där är ${W.friend}! Klara alla banor så kommer vi fram.`);
    place(b, W.spot);
    nodes.appendChild(b);
  }

  renderTank(message);
  movePin(w, here);
}

const mapSay = text => { $('#tankText').textContent = text; };

function fillGauge(fuel) {
  $('#tankGauge').style.setProperty('--fuel', Math.min(1, fuel / TANK));
  $('#tankGauge').classList.toggle('full', fuel >= TANK);
}

/* Tanken fylls på först när man är tillbaka på kartan. Stjärnorna man tog flyger en i taget från banan till mätaren
   och blir till magiskt stoff. Vandringen med pilen och andra popuper väntar tills det är klart. */
const STAR_FIRST = 700, STAR_GAP = 650, STAR_FLY = 1000;      // millisekunder: första starten, mellan stjärnorna, flygturen
const tankShown = {};                      // det mätaren visade senast, per värld
let refuelFrom = null;                     // banan man just kommer från
let refuelling = false, refuelTime = 0, refuelTimers = [];
function refuel(w) {
  const now = fuelIn(w), before = tankShown[w] ?? now, level = refuelFrom;
  refuelTimers.forEach(clearTimeout);
  refuelling = false;
  refuelFrom = null;
  tankShown[w] = now;
  $('#starLayer').innerHTML = '';
  if (!level || w !== store.world || now <= before) return fillGauge(now);

  const last = now === TANK, stars = last ? starsIn(w) - before : now - before, short = last && before + stars < TANK;
  const name = level === EXAM ? 'Provet' : `Bana ${level}`;
  const tip = text => { $('#tankTipText').textContent = text; $('#tankTip').classList.remove('hidden'); };
  const later = (ms, job) => refuelTimers.push(setTimeout(() => { if ($('#map').classList.contains('active') && viewWorld === w) job(); }, ms));
  const landed = STAR_FIRST + Math.max(0, stars - 1) * STAR_GAP + STAR_FLY + 500;
  refuelTime = landed + (short ? 3600 : last ? 2400 : 900);
  refuelling = true;
  refuelTimers = [];
  fillGauge(before);
  for (let i = 0; i < stars; i++) {
    later(STAR_FIRST + i * STAR_GAP, () => flyStar(level, medalFor(worldBest(w, level), WORLD_ROUND * 3).emoji, before + i));
    later(STAR_FIRST + i * STAR_GAP + STAR_FLY + 350, () => fillGauge(before + i + 1));
  }
  later(STAR_FIRST + STAR_FLY, () => tip(`${name} gav ${stars === 1 ? 'en stjärna' : `${stars} stjärnor`} till tanken!`));
  if (last && !short) later(landed + 300, () => tip('Full tank! Du fyllde den helt själv!'));
  if (short) later(landed + 1200, () => { fillGauge(TANK); tip(`${worldById(w).friend} hade en reservdunk och fyllde på resten!`); });
  refuelTimers.push(setTimeout(() => {
    refuelling = false;
    if (!$('#map').classList.contains('active') || viewWorld !== w || !$('#levelCard').classList.contains('hidden')) return;
    celebrateWorld();
    showOutfitNews();
  }, refuelTime));
  later(refuelTime + 3500, closeTankTip);
}

// En stjärna flyger i en båge från banan till mätaren, löses upp i stoft och sugs in där bensinen slutar
function flyStar(level, picture, fuel) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const layer = $('#starLayer'), box = layer.getBoundingClientRect();
  const mid = r => [r.left - box.left + r.width / 2, r.top - box.top + r.height / 2];
  const from = mid($('#mapNodes').children[level - 1].getBoundingClientRect());
  const tube = $('#tankGauge .fuel-tube').getBoundingClientRect(), coin = $('#tankGauge .fuel-coin').getBoundingClientRect();
  const x = mid(tube)[0], bottom = coin.top - box.top, top = tube.top - box.top + 12;
  const surface = bottom - (bottom - top) * fuel / TANK;
  const to = [x, Math.max(top + 10, surface - 70)];
  const bend = [(from[0] + to[0]) / 2, Math.min(from[1], to[1]) - box.height * .16];

  const star = document.createElement('div');
  star.className = 'fly-star';
  star.innerHTML = picture;
  layer.appendChild(star);
  const steps = Array.from({ length: 21 }, (_, i) => {
    const t = i / 20, at = k => (1 - t) ** 2 * from[k] + 2 * t * (1 - t) * bend[k] + t * t * to[k];
    const size = t < .2 ? .5 + t * 4 : 1.3 - (t - .2) * .75;       // växer när den lyfter, krymper mot mätaren
    return { transform: `translate(${at(0)}px, ${at(1)}px) translate(-50%, -50%) rotate(${t * 360}deg) scale(${size})` };
  });
  star.animate(steps, { duration: STAR_FLY, easing: 'cubic-bezier(.45, 0, .6, 1)', fill: 'both' });
  refuelTimers.push(setTimeout(() => {
    star.remove();
    for (let i = 0; i < 22; i++) {
      const dot = document.createElement('i'), a = Math.random() * Math.PI * 2, far = 22 + Math.random() * 48;
      const out = [to[0] + Math.cos(a) * far, to[1] + Math.sin(a) * far * .8], big = .5 + Math.random();
      dot.style.background = ['#FFE27A', '#FFB6F0', '#FFFFFF', '#FF5FC4', '#B79CFF'][i % 5];
      layer.appendChild(dot);
      const put = ([px, py], s) => `translate(${px}px, ${py}px) translate(-50%, -50%) rotate(45deg) scale(${s})`;
      dot.animate([
        { transform: put(to, .2), opacity: 1, easing: 'ease-out' },
        { transform: put(out, big), opacity: 1, offset: .45, easing: 'ease-in' },
        { transform: put([x + Math.random() * 10 - 5, surface], .3), opacity: .9 },
      ], { duration: 650 + Math.random() * 200, fill: 'both' });
      setTimeout(() => dot.remove(), 880);
    }
  }, STAR_FLY));
}

// Trycker man på mätaren förklarar en liten popup vad den är. Den stängs när man trycker igen eller någon annanstans.
function tapTank() {
  $('#tankTipText').textContent = tankFull(viewWorld) ? (worldById(viewWorld + 1) ? 'Den är full. Dags att flyga!' : 'Den är full. Bra jobbat!') : 'Ta stjärnor på banorna, så blir de till bensin i jetpacken.';
  $('#tankTip').classList.toggle('hidden');
}
const closeTankTip = () => $('#tankTip').classList.add('hidden');

// Testknappen klarar hela världen på ett klick. Den syns bara på den egna datorn, eller med ?test sist i adressen.
const TESTING = ['localhost', '127.0.0.1'].includes(location.hostname) || new URLSearchParams(location.search).has('test');
// Nollställer äventyret: banor, berättelse, Kattpengar och kläder. Stjärnorna i övningsläget och inställningarna är kvar.
function testReset() {
  Object.keys(store.best).filter(k => /^w\d/.test(k)).forEach(k => delete store.best[k]);
  Object.assign(store, { world:1, landed:0, cleared:0, saga:false, master:false, stars:0, spent:0, owned:[], wearing:'vanlig', seen:['vanlig'], told:[], unlocked:[], coinsTold:false, gift:false, shopTip:false });
  save();
  location.reload();
}
function testClearWorld() {
  const w = store.world;
  for (let l = 1; l <= EXAM; l++) if (worldBest(w, l) === undefined) store.best[`w${w}-${l}`] = 20;
  tankShown[w] = fuelIn(w);
  save();
  openMap(w);
}

function renderTank(message) {
  const w = viewWorld, next = worldById(w + 1), passed = w < store.world;
  const full = tankFull(w) && (w <= store.cleared || store.master);      // firandet kommer före flygknappen
  closeTankTip();
  $('#testResetBtn').classList.toggle('hidden', !TESTING);
  $('#testBtn').classList.toggle('hidden', !TESTING || w !== store.world || worldDone(w));
  refuel(w);
  $('#tankGauge').classList.toggle('hidden', passed);
  const canFly = full && !passed && next && next.ready;
  $('#flyBtn').classList.toggle('hidden', !canFly);
  setMood($('#mapMascot'), full && !passed ? 'glad' : 'normal', false);
  mapSay(message || (
    passed ? 'Här har vi redan varit. Du kan alltid samla fler Kattpengar och guldstjärnor!'
    : canFly ? `${worldById(w).friend} är med! Nu flyger vi till ${next.name}!`
    : !next ? (full ? 'Vilken fest! Och du är en klockmästare!' : worldById(w).say)
    : full ? `Tanken är full! ${next.name} är inte färdig än, men snart.`
    : worldById(w).say));
}

/* ---------- Raketen ---------- */
// En del per värld. Antalet räknas ut från hur långt man har kommit, så inget extra behöver sparas.
const partsFound = () => store.master ? WORLDS.length : Math.max(store.world - 1, store.cleared);
// bilder/raket/raket-N.png = raketen med N delar, resten är byggställning. raketdel-N.png = bara den N:e delen, på samma plats i bilden.
// n = antal delar man har, fresh = true när den senaste delen ska flyga in och sätta sig
function rocketHTML(n, fresh) {
  const pic = (name, cls) => `<img class="${cls}" src="bilder/raket/${name}.png" alt="">`;
  return `<span class="raket">${fresh ? pic(`raket-${n - 1}`, 'before') + pic(`raketdel-${n}`, 'part') + pic(`raket-${n}`, 'after') : pic(`raket-${n}`, '')}</span>`;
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
// leaving = världen som molnen ska skingras över. De molnen ritas som lösa tussar som kan driva isär.
function cloudsHTML(leaving) {
  const back = [], front = [], puffs = [];
  WORLD_CLOUDS.forEach((areas, i) => {
    const mine = i + 1 === leaving;
    if (i < store.world && !mine) return;
    const b = mine ? [] : back, f = mine ? [] : front;
    areas.forEach(([cx, cy, rx, ry]) => {
      for (let row = 0, y = -ry; y <= ry; y += 38, row++) for (let x = -rx + (row % 2) * 26; x <= rx; x += 52) {
        if ((x / rx) ** 2 + (y / ry) ** 2 > 1.02) continue;
        const slump = k => Math.abs(Math.sin((cx + x) * 12.9 + (cy + y) * 78.2 + k) * 43758.5) % 1;   // samma "slump" varje gång
        const px = cx + x + slump(1) * 26 - 13, py = cy + y + slump(2) * 20 - 10;
        b.push([px, py, 44 + slump(3) * 14]);                       // tätt lager som döljer
        if (slump(4) > .45) f.push([px, py - 6, 22 + slump(5) * 26]);   // ljusa tussar som ger form
      }
    });
    if (mine) puffs.push(...splitCloud(b, areas[0], 'back'), ...splitCloud(f, areas[0], 'front'));
  });
  const layer = (name, inner) => `<svg class="wm-clouds ${name}" viewBox="0 0 1400 787" preserveAspectRatio="none" aria-hidden="true">
    <defs><linearGradient id="tuss" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#F1F4FF" stop-opacity=".85"/><stop offset="1" stop-color="#C6D0F0" stop-opacity="0"/></linearGradient></defs>${inner}</svg>`;
  return layer('back', cloudDots(back, 'back')) + layer('front', cloudDots(front, 'front')) + puffs.join('');
}
const cloudDots = (list, name) => list.sort((a, b) => a[1] - b[1]).map(([x, y, r]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="${name === 'back' ? '#BCC8EC' : 'url(#tuss)'}"/>`).join('');
// Delar ett moln i åtta tussar, en åt varje håll från mitten. --dx/--dy = hållet tussen driver åt.
function splitCloud(list, [cx, cy], name) {
  const parts = Array.from({ length: 8 }, () => []);
  list.forEach(c => parts[mod(Math.floor((Math.atan2(c[1] - cy, c[0] - cx) / Math.PI + 1) * 4), 8)].push(c));
  return parts.map((part, i) => {
    if (!part.length) return '';
    const pad = 20, a = (i + .5) / 4 * Math.PI - Math.PI;
    const x0 = Math.min(...part.map(c => c[0] - c[2])) - pad, x1 = Math.max(...part.map(c => c[0] + c[2])) + pad;
    const y0 = Math.min(...part.map(c => c[1] - c[2])) - pad, y1 = Math.max(...part.map(c => c[1] + c[2])) + pad;
    return `<div class="wm-puff" style="left:${x0 / 14}%; top:${y0 / 7.87}%; width:${(x1 - x0) / 14}%; height:${(y1 - y0) / 7.87}%; --dx:${Math.cos(a).toFixed(2)}; --dy:${Math.sin(a).toFixed(2)}; --wait:${i * 3 % 8 * 60}ms">
      <svg class="wm-clouds ${name}" viewBox="${x0} ${y0} ${x1 - x0} ${y1 - y0}" preserveAspectRatio="none" aria-hidden="true">${cloudDots(part, name)}</svg></div>`;
  });
}

const adventureStarted = () => store.landed > 0;

// flyingTo = världen Miso ska flyga till. Den är täckt av moln tills han kommer fram.
function openWorlds(flyingTo) {
  showScreen('worlds');
  $('#worlds').classList.toggle('flying', !!flyingTo);
  $('#wmText').textContent = store.world > store.landed && store.world > 1 ? arrivedText() : store.world === 1 ? 'Vad finns under molnen? Det får vi snart se!' : 'Vart ska vi åka?';
  const box = $('#wmPlaces');
  box.innerHTML = cloudsHTML(flyingTo);
  WORLDS.forEach(x => {
    const b = document.createElement('button'), [px, py, bw, bh] = WORLD_SPOTS[x.id - 1];
    b.style.cssText = `left:${px}%; top:${py}%; width:${bw}%; height:${bh}%; --chip:${x.node}`;
    b.onclick = () => {
      if (x.id <= store.world) { openMap(x.id); if (x.id === store.world) showWelcome(); return; }
      $('#wmText').textContent = x.id === store.world + 1 ? `Klara alla banor i ${worldById(store.world).name} så flyger vi till ${x.name}!`
        : `${x.name} ligger längre bort. Vi tar en värld i taget!`;
      b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope');
    };
    drawPlace(b, x, x.id <= store.world && x.id !== flyingTo);
    box.appendChild(b);
  });

  // Raketen byggs ihop mitt på kartan
  const rocket = document.createElement('button');
  rocket.className = 'wm-rocket';
  rocket.setAttribute('aria-label', `Misos raket, ${partsFound()} av ${WORLDS.length} delar`);
  rocket.innerHTML = rocketHTML(partsFound());
  rocket.onclick = showRocket;
  box.appendChild(rocket);

  drawWorldPin();
  centerWorlds();
}
const arrivedText = () => `Framme vid ${worldById(store.world).name}! Tryck där så går vi in.`;
function drawPlace(b, x, open) {
  b.className = 'wm-place' + (open ? '' : ' locked') + (open && x.id > Math.max(1, store.landed) ? ' new' : '');      // new = dit har Miso precis kommit
  b.setAttribute('aria-label', `Värld ${x.id}, ${x.name}${open ? '' : ', låst'}`);
  b.innerHTML = `<span class="wm-name">${open ? '' : LOCK}${x.name}</span>`;
}
// Samma pil som på kartorna visar var Miso är
function drawWorldPin() {
  pinFace();
  const pin = $('#mapPin').cloneNode(true), [x, y] = WORLD_SPOTS[viewWorld - 1];
  pin.removeAttribute('id');
  pin.querySelector('#pinFace').removeAttribute('id');
  pin.classList.remove('walking');
  pin.style.cssText = `left:${x}%; top:${y - 5}%; --turn:0deg; --dx:0; --dy:-1`;
  $('#wmPlaces').appendChild(pin);
  return pin;
}

// Stående får inte hela kartan plats i bredd: börja där Miso är. Liggande ligger den mitt på skärmen.
function centerWorlds(at) {
  const s = $('#wmScroll'), x = (typeof at === 'number' ? at : WORLD_SPOTS[viewWorld - 1][0]) / 100;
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
  const stars = medal.name === 'Guldstjärna' ? 3 : medal.name === 'Silverstjärna' ? 2 : 1;      // så många flyger sedan till tanken
  $('#medal').innerHTML = `<span class="medal-row">${medal.emoji.repeat(stars)}</span><small>${medal.name}!</small>`;
  $('#endTitle').textContent = G.level === EXAM ? 'Provet klart!' : `Bana ${w}-${G.level} klar!`;
  $('#endStars').textContent = G.lowPay ? `+${G.roundStars} KP` : `${G.roundStars} av ${max} Kattpengar`;
}

/* ---------- Flygturen till nästa värld ---------- */
// Den visas på världskartan: Miso lyfter från världen han är i och flyger till nästa, där molnen skingras.
// Sedan får man själv trycka på världen för att gå in.
function flyToNext() {
  const from = store.world, to = from + 1;
  if (!tankFull(from) || !worldById(to) || !worldById(to).ready) return;
  viewWorld = from;
  store.world = to;
  save();
  openWorlds(to);
  const name = worldById(to).name, box = $('#wmPlaces'), pin = box.querySelector('.map-pin');
  $('#wmText').textContent = from === 1 ? `Det här är hela Tidsrymden! Nu flyger vi till ${name}.` : `Nu flyger vi till ${name}!`;

  const clear = () => {
    box.querySelectorAll('.wm-puff').forEach(p => p.classList.add('gone'));
    box.querySelectorAll('.wm-place')[to - 1].classList.add('clearing');      // skylten med låset försvinner med molnen
  };
  const arrive = () => {
    viewWorld = to;
    pin.remove();
    drawWorldPin().classList.add('landed');
    drawPlace(box.querySelectorAll('.wm-place')[to - 1], worldById(to), true);
    $('#wmText').textContent = arrivedText();
    centerWorlds();
    confetti(120);
    setTimeout(() => $('#worlds').classList.remove('flying'), 400);
  };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { clear(); return setTimeout(arrive, 1500); }

  // En båge mellan världarna. Miso är störst mitt i flygturen, och svävar sedan över molnen medan de driver isär.
  const a = WORLD_SPOTS[from - 1], b = WORLD_SPOTS[to - 1], left = b[0] < a[0];
  const start = [a[0], a[1] - 5], end = [b[0], b[1] - 4], far = Math.hypot(end[0] - start[0], (end[1] - start[1]) * .56);
  const bend = [(start[0] + end[0]) / 2, Math.max(6, Math.min(start[1], end[1]) - 8)];
  const wait = from === 1 ? 2600 : 1400, time = 2200 + far * 30, hover = 1700;
  const ease = t => t < .5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t);
  const flyer = document.createElement('img');
  flyer.className = 'wm-flyer';
  flyer.src = 'bilder/mascot/miso_flyger.png';
  flyer.alt = '';
  let t0 = null, cleared = false;
  const step = now => {
    if (!$('#worlds').classList.contains('active')) return;
    if (t0 === null) t0 = now;
    const ms = now - t0 - wait;
    if (ms < 0) return requestAnimationFrame(step);
    if (!flyer.parentNode) { pin.style.visibility = 'hidden'; box.appendChild(flyer); }
    const t = Math.min(1, ms / time), e = ease(t), at = k => (1 - e) ** 2 * start[k] + 2 * e * (1 - e) * bend[k] + e * e * end[k];
    const down = ease(Math.min(1, Math.max(0, (ms - time - hover) / 500)));          // landningen
    const size = (.55 + .45 * Math.min(1, ms / 500) + .35 * Math.sin(Math.PI * e)) * (1 - .6 * down);
    const tilt = Math.cos(Math.PI * Math.min(1, t)) * -8 * (1 - down), bob = Math.sin(ms / 260) * .5;
    flyer.style.left = at(0) + '%';
    flyer.style.top = at(1) + bob + down * 2 + '%';
    flyer.style.transform = `translate(-50%, -50%) scale(${left ? -size : size}, ${size}) rotate(${tilt}deg)`;
    flyer.style.opacity = 1 - Math.max(0, down - .6) * 2.5;
    centerWorlds(at(0));
    if (t === 1 && !cleared) { cleared = true; clear(); }
    if (down === 1) { flyer.remove(); return arrive(); }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// Välkomstpopupen. Visas en gång per värld (store.landed = senaste världen man har fått den i).
// I första världen börjar berättelsen. Den visas en gång, även för den som redan har börjat spela där.
const storyWaiting = () => store.world === 1 && !store.saga;
let welcomeNext = null;            // det som händer när man trycker på popupens knapp
// Vännens bild överst i popupen. i = 0 när man kommer dit, 1 när världen är klar
function friendPic(W, i) {
  const img = $('#welcomeFriend');
  img.classList.toggle('hidden', !W.pics);
  if (W.pics) img.src = `bilder/mascot/${W.pics[i]}.png`;
}
// Popupens utseende: rocket, master eller inget (världens egen karta)
const cardLook = (look = '') => { $('#welcomeCard').className = `welcome-card ${look}`; };
function showWelcome() {
  const w = store.world;
  if (!$('#welcomePopup').classList.contains('hidden')) return;
  if (storyWaiting()) return openIntro(startStory);
  if (w <= store.landed || fuelIn(w) > 0) return;
  showLanding();
}
// Introt: berättelsens början i fem bilder (bilder/intro/intro-1.jpg och så vidare). Visas en gång, och kan ses igen från startmenyn.
const INTRO = [
  { img: 'intro-1', text: 'Katten Miso är på väg hem från semestern på planeten Mjaukurius. Autopiloten styr och Miso dricker kattmynta.' },
  { img: 'intro-2', text: 'Plötsligt blinkar varningslampan. Stenar! Hundratals! Och de är på väg rakt mot raketen!', alarm: true, hit: true }   /* pilen släpper i väg stenen som träffar raketen */,
  { dive: true, lead: 'Raketen har träffats och störtar mot marken!', text: 'Håll i dig, Miso!' },   // raketen störtar, och sedan kommer kraschen av sig själv
  { img: 'intro-3', shout: 'KRASCH!', flash: true },
  { img: 'intro-4', lead: 'Något drar Miso i morrhåren.', text: '”Hej! Jag heter Tick-Tack. Du flög rakt in i årets allra sista stenregn, och din raket gick i åtta delar.”' },
  { img: 'intro-5', text: '”Det har regnat sten i flera veckor, och klockorna här i Tidsrymden har gått sönder. Nu har alla som bor här fastnat i det de höll på med. Om du lagar klockorna kan vi hjälpa dig att hitta delarna!”' },
];
let introAt = 0, introDone = null, introAuto = 0, introHit = 0;
function loadIntro() {
  const box = $('#introPics');
  if (box.children.length) return;
  box.innerHTML = INTRO.map(p => p.dive
    ? '<div class="dive"><img src="bilder/intro/krasch-bakgrund.jpg" alt=""><div class="dive-path"><img src="bilder/intro/krasch-raket.png" alt=""></div></div>'
    : `<img src="bilder/intro/${p.img}.jpg" alt="">`).join('') + '<div class="smack"><img src="bilder/intro/krasch-sten.png" alt=""><i></i></div>';
  // När raketen når marken byter bilden själv till kraschen
  box.querySelector('.dive-path').addEventListener('animationend', e => {
    if (e.animationName !== 'dive' || !INTRO[introAt].dive) return;
    introAuto = Date.now();
    showIntro(introAt + 1);
  });
}
// done = det som händer när introt är slut eller hoppas över
function openIntro(done) {
  introDone = done;
  loadIntro();
  showIntro(0);
  showScreen('intro');
}
function showIntro(i) {
  const p = INTRO[introAt = i];
  clearTimeout(introHit);
  introHit = 0;
  $('#introPics').classList.remove('hit');
  $('#introPics').classList.toggle('alarm', !!p.alarm);
  $('#introPics').classList.toggle('flash', !!p.flash);
  $('#introBackBtn').classList.toggle('hidden', i === 0);
  [...$('#introPics').children].forEach((img, n) => img.classList.toggle('on', n === i));
  $('#introText').innerHTML = (p.shout ? `<p class="intro-shout">${p.shout}</p>` : '') + (p.lead ? `<p class="intro-lead">${p.lead}</p>` : '') + (p.text ? `<p>${p.text}</p>` : '');
  $('#introSkipBtn').classList.toggle('hidden', i === INTRO.length - 1);
}
function nextIntro() {
  if (Date.now() - introAuto < 600) return;   // ett tryck precis när bilden bytte själv ska inte hoppa över kraschen
  if (introHit) return;                        // stenen är redan på väg
  if (INTRO[introAt].hit && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
    $('#introPics').classList.add('hit');
    introHit = setTimeout(() => { introAuto = Date.now(); showIntro(introAt + 1); }, 1250);
  } else if (introAt < INTRO.length - 1) showIntro(introAt + 1);
  else introDone();
}
// Första gången leder introt till Klippkullarna
function startStory() {
  store.saga = true;
  save();
  openMap(store.world);
  showWelcome();
}
function showLanding() {
  const w = store.world;
  const W = worldById(w);
  $('#welcomeCard').style.setProperty('--map', `url("${W.img}")`);
  cardLook();
  friendPic(W, 0);
  $('#welcomeBtn').textContent = 'Börja spela';
  $('#welcomeLabel').textContent = w === 1 ? 'Första stoppet' : 'Du har nått';
  $('#welcomeTitle').textContent = W.name;
  $('#welcomeText').textContent = W.welcome;
  $('#welcomeGoal').textContent = w === WORLDS.length ? 'Det här är den sista klockan i Tidsrymden. Laga den så kan maskeraden börja!'
    : w === 1 ? 'Ta dig fram till Kakan och laga klockan. Jetpacken klarade kraschen, men tanken är tom. Stjärnorna du tar på banorna fyller den, så att ni kan flyga vidare.'
    : `Bensinen är slut! Klara banorna så lagar du klockan, fyller tanken och kan hämta ${W.friend}.`;
  $('#welcomePopup').classList.remove('hidden');
}
function showCleared() {
  const w = store.world, W = worldById(w);
  store.cleared = w;
  save();
  $('#welcomeCard').style.setProperty('--map', `url("${W.img}")`);
  cardLook();
  friendPic(W, 1);
  $('#welcomeLabel').textContent = 'Du har klarat';
  $('#welcomeTitle').textContent = W.name;
  $('#welcomeText').textContent = W.done;
  $('#welcomeGoal').textContent = `Lagade klockor: ${w} av ${WORLDS.length}. Och titta, ${W.friend} har hittat något!`;
  $('#welcomeBtn').textContent = 'Vad är det?';
  welcomeNext = showPart;
  $('#welcomePopup').classList.remove('hidden');
  confetti(120);
}
// Raketdelen man får av vännen när världen är klar. Efter den sista delen kommer maskeraden.
function showPart() {
  const w = store.world, W = worldById(w), last = w === WORLDS.length;
  cardLook('rocket');
  $('#welcomeFriend').classList.add('hidden');
  $('#welcomeRocket').innerHTML = rocketHTML(w, true);
  $('#welcomeLabel').textContent = 'Du fick en raketdel';
  $('#welcomeTitle').textContent = W.part[0];
  $('#welcomeText').textContent = W.part[1];
  $('#welcomeGoal').textContent = last ? 'Nu är raketen hel! Men först är det fest.'
    : w === 1 ? `Du har 1 av ${WORLDS.length} delar. Följ med, Kakan vill visa dig något!`
    : `Du har ${w} av ${WORLDS.length} delar. Tanken är full, så nästa stopp är ${worldById(w + 1).name}!`;
  $('#welcomeBtn').textContent = last ? 'Till maskeraden' : w === 1 ? 'Följ med Kakan' : 'Flyg till nästa värld';
  welcomeNext = last ? showMaster : w === 1 ? openWardrobe : flyToNext;
  $('#welcomePopup').classList.remove('hidden');
  confetti(120);
}
// Raketen från världskartan: hur långt har vi kommit?
function showRocket() {
  const n = partsFound(), all = n === WORLDS.length;
  cardLook('rocket');
  $('#welcomeFriend').classList.add('hidden');
  $('#welcomeRocket').innerHTML = rocketHTML(n);
  $('#welcomeLabel').textContent = 'Misos raket';
  $('#welcomeTitle').textContent = all ? 'Hel igen!' : `${n} av ${WORLDS.length} delar`;
  $('#welcomeText').textContent = all ? 'Alla vännerna har hjälpt till. Nu ska Miso läsa hela instruktionsboken.'
    : `Laga klockan i ${worldById(n + 1).name} så får du ${n ? 'nästa' : 'den första'} del${n ? '' : 'en'}!`;
  $('#welcomeGoal').textContent = '';
  $('#welcomeBtn').textContent = 'Okej';
  welcomeNext = closeRocket;
  $('#welcomePopup').classList.remove('hidden');
}
const closeRocket = () => $('#welcomePopup').classList.add('hidden');

// Visas en gång, när alla banor i den sista världen är klara
function showMaster() {
  $('#welcomeCard').style.setProperty('--map', `url("${worldById(WORLDS.length).img}")`);
  cardLook('master');
  $('#welcomeFriend').classList.add('hidden');
  $('#welcomeLabel').textContent = 'Grattis! Du är en';
  $('#welcomeTitle').textContent = 'Klockmästare!';
  $('#welcomeText').textContent = worldById(WORLDS.length).done;
  $('#welcomeGoal').textContent = 'Du och Miso är hela Tidsrymdens hjältar. Och du kan klockan, både med visare och siffror! Du kan alltid gå tillbaka och samla fler guldstjärnor och Kattpengar.';
  $('#welcomeBtn').textContent = 'Hurra!';
  $('#welcomePopup').classList.remove('hidden');
  confetti(200);
}
function closeWelcome() {
  if ([showPart, showMaster, closeRocket].includes(welcomeNext)) {     // byter bara innehåll, eller stänger raketen
    const page = welcomeNext;
    welcomeNext = null;
    return page();
  }
  if (isMaster()) store.master = true;
  store.landed = store.world;
  save();
  $('#welcomePopup').classList.add('hidden');
  const go = welcomeNext;
  welcomeNext = null;
  if (go) go();
  else if ($('#map').classList.contains('active')) {
    if (store.master) renderTank();
    showOutfitNews();
  }
}

/* ---------- Små bilder ---------- */
const LOCK = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="3" fill="currentColor"/><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2.6"/></svg>';
const FLAG = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 22V3" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/><path d="M7 4h12l-3.5 4.2L19 12.5H7Z" fill="currentColor"/></svg>';
