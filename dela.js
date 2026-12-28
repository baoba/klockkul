'use strict';

/* =====================================================================
   SPELLÄGET "MINUTVISAREN" (heter "dela" i koden och i sparad data)
   Lär ut hel, halv, kvart och tre kvart som delar av ett varv – utan siffror.
   Nivå 1 och 3: dra minutvisaren och fyll klockan.
   Nivå 2: pussla ihop bitar till rätt mängd.
   Nivå 4–6: ställ bara minutvisaren (fem minuter över, tio minuter i, fem minuter i halv …).
   ===================================================================== */

const DELA_LEVELS = [
  { id: 1, name: 'Hel, halv och kvart', ex: 'tre kvart' },
  { id: 2, name: 'Pussla bitar',        ex: 'en timme av kvartar' },
  { id: 3, name: 'Var som helst',       ex: 'en kvart från pricken' },
  { id: 4, name: 'Över och i',          ex: 'fem minuter över',             hands: [5, 10, 15, 20, 40, 45, 50, 55] },
  { id: 5, name: 'Runt halv',           ex: 'fem minuter i halv',            hands: [20, 25, 30, 35, 40] },
  { id: 6, name: 'Alla lägen',          ex: 'tio minuter i', hands: [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55] },
];

const AMOUNT = { 60: 'en hel timme', 30: 'en halvtimme', 15: 'en kvart', 45: 'tre kvart' };
const PIECE_NAME = { 30: ['halvtimme', 'halvtimmar'], 15: ['kvart', 'kvartar'] };

const PUZZLES = [
  { target: 60, pieces: [15],     text: 'En hel timme', sub: 'av kvartar' },
  { target: 30, pieces: [15],     text: 'En halvtimme', sub: 'av kvartar' },
  { target: 60, pieces: [30],     text: 'En hel timme', sub: 'av halvtimmar' },
  { target: 45, pieces: [15],     text: 'Tre kvart',    sub: 'av kvartar' },
  { target: 60, pieces: [30, 15], text: 'En hel timme', sub: 'med båda sorternas bitar', both: true },
  { target: 45, pieces: [30, 15], text: 'Tre kvart',    sub: 'med båda sorternas bitar', both: true },
];

let delaLayer, delaGuides, delaMarker;   // SVG-lager i klockan

const pick = arr => arr[rand(arr.length)];
const sum = arr => arr.reduce((a, b) => a + b, 0);

/* ---------- Uppgifter ---------- */
function fillTask(target, start) {
  return { kind: 'fill', target, start, key: `f${target}-${start}` };
}

function delaMakeTask(level) {
  if (level === 1) return fillTask(pick([60, 30, 15, 45]), 0);
  if (level === 2) { const p = pick(PUZZLES); return { kind: 'puzzle', ...p, key: `p${PUZZLES.indexOf(p)}` }; }
  const start = 5 * (1 + rand(11));                       // valfri femminuters-position utom tolvan
  return fillTask(Math.random() < 0.15 ? 60 : pick([15, 30, 45]), start);
}

// Minutvisaren: nivåns lägen i slumpad ordning. Alla kommer en gång innan något upprepas, och aldrig samma två gånger i rad
function minuteQueue(hands) {
  const q = [];
  while (q.length < ROUND_LENGTH) {
    const deck = [...hands];
    for (let i = deck.length - 1; i > 0; i--) { const j = rand(i + 1); [deck[i], deck[j]] = [deck[j], deck[i]]; }
    if (deck[0] === q[q.length - 1]) deck.push(deck.shift());
    q.push(...deck);
  }
  return q.slice(0, ROUND_LENGTH).map(m => ({ kind: 'hand', target: m, key: `h${m}` }));
}
const minutePhrase = m => m === 0 ? 'hel' : timeParts(m)[0];

function delaQueue(level) {
  const { hands } = DELA_LEVELS[level - 1];
  if (hands) return minuteQueue(hands);
  const q = [];
  while (q.length < ROUND_LENGTH) {
    const t = delaMakeTask(level);
    if (!q.length || q[q.length - 1].key !== t.key) q.push(t);
  }
  return q;
}

/* ---------- Klocklager ---------- */
function delaBuildBase(svg) { delaLayer = el('g', { class: 'dela-layer' }, svg); }
function delaBuildTop(svg) {
  delaGuides = el('g', { class: 'dela-guides' }, svg);
  delaMarker = el('circle', { r: 12, class: 'dela-marker' }, svg);
}

function sectorPath(start, len, r = 168) {
  if (len <= 0) return '';
  if (len >= 60) return `M0 ${-r} A${r} ${r} 0 1 1 0 ${r} A${r} ${r} 0 1 1 0 ${-r} Z`;
  const a0 = start * 6 * Math.PI / 180, a1 = (start + len) * 6 * Math.PI / 180;
  return `M0 0 L${Math.sin(a0) * r} ${-Math.cos(a0) * r} A${r} ${r} 0 ${len > 30 ? 1 : 0} 1 ${Math.sin(a1) * r} ${-Math.cos(a1) * r} Z`;
}

function setDelaView(on) {
  const wrap = $('#clockWrap');
  const puzzle = on && G.task && G.task.kind === 'puzzle';
  wrap.classList.toggle('dela', on);
  wrap.classList.toggle('puzzle', puzzle);
  wrap.classList.toggle('only-minute', on && G.task.kind === 'hand');
  $('#pieceBar').classList.toggle('hidden', !puzzle);
  $('#game').classList.toggle('puzzle-mode', puzzle);
  if (!on) { delaLayer.innerHTML = ''; delaGuides.innerHTML = ''; }
}

function delaRender() {
  const T = G.task;
  delaLayer.innerHTML = '';
  if (T.kind === 'hand') minuteHand.setAttribute('transform', `rotate(${G.hand * 6})`);
  else if (T.kind === 'fill') {
    if (G.fill > 0) el('path', { d: sectorPath(T.start, G.fill), class: 'slice fill' }, delaLayer);
    minuteHand.setAttribute('transform', `rotate(${(T.start + G.fill) * 6})`);
    const a = T.start * 6 * Math.PI / 180;
    delaMarker.setAttribute('cx', Math.sin(a) * 150);
    delaMarker.setAttribute('cy', -Math.cos(a) * 150);
  } else {
    let s = 0;
    G.placed.forEach(p => { el('path', { d: sectorPath(s, p), class: `slice piece p${p}` }, delaLayer); s += p; });
  }
}

function delaShowGuides() {
  const T = G.task;
  delaGuides.innerHTML = '';
  const step = T.target === 60 ? 30 : 15;   // halvor för hel timme, annars kvartar
  for (let m = 0; m < 60; m += step) {
    const a = (T.start || 0) * 6 + m * 6;
    el('line', { x1: 0, y1: 0, x2: 0, y2: -168, transform: `rotate(${a})` }, delaGuides);
  }
}

/* ---------- Pusselbitar ---------- */
function renderPieceBar() {
  const bar = $('#pieceBar');
  bar.innerHTML = '';
  G.task.pieces.forEach(p => {
    const b = document.createElement('button');
    b.className = 'piece-btn';
    b.innerHTML = `<svg viewBox="-24 -24 48 48"><circle r="22" fill="#fff" stroke="#E4E0EA" stroke-width="2"/>
      <path d="${sectorPath(0, p, 22)}" class="slice piece p${p}"/></svg><span>${cap(PIECE_NAME[p][0])}</span>`;
    b.onclick = () => addPiece(p);
    bar.appendChild(b);
  });
  const undo = document.createElement('button');
  undo.className = 'pill-btn undo-btn';
  undo.textContent = 'Ta bort';
  undo.onclick = () => { if (G.locked || !G.placed.length) return; G.placed.pop(); delaRender(); };
  bar.appendChild(undo);
}

function addPiece(p) {
  if (G.locked) return;
  if (sum(G.placed) + p > 60) { say('Den får inte plats! Klockan är bara en timme runt.', 'bad'); return; }
  G.placed.push(p);
  delaGuides.innerHTML = '';
  delaRender();
}

function puzzleSolution(T) {
  if (!T.both) return Array(T.target / T.pieces[0]).fill(T.pieces[0]);
  return T.target === 60 ? [30, 15, 15] : [30, 15];
}

function describePieces(list) {
  return [30, 15].map(p => {
    const n = list.filter(x => x === p).length;
    return n ? `${n} ${PIECE_NAME[p][n === 1 ? 0 : 1]}` : '';
  }).filter(Boolean).join(' + ');
}

/* ---------- Kopplingar till spelet i app.js ---------- */
function delaNext(task) {
  G.task = task;
  G.fill = 0;
  G.placed = [];
  delaGuides.innerHTML = '';
  setDelaView(true);
  const p = $('#prompt');
  p.classList.remove('digital');
  if (task.kind === 'hand') {
    // Visaren står kvar från förra uppgiften, men aldrig redan på rätt svar
    if (G.index === 0) G.hand = 0;
    if (G.hand === task.target) G.hand = mod(G.hand + 30, 60);
    $('#promptLabel').textContent = 'Ställ minutvisaren på';
    p.innerHTML = minuteWordsHTML(minutePhrase(task.target));
    say(G.index === 0 ? 'Dra i den långa visaren och tryck sedan på den gröna knappen.' : '', '');
  } else if (task.kind === 'fill') {
    $('#promptLabel').textContent = task.start ? 'Börja vid pricken och fyll' : 'Fyll';
    p.innerHTML = `<span class="c-min">${AMOUNT[task.target]}</span>`;
    say(G.index === 0
      ? 'Klockan är som en tårta. Dra den långa visaren runt och fyll!'
      : '', '');
  } else {
    $('#promptLabel').textContent = 'Bygg';
    p.innerHTML = `<span class="c-min">${task.text.toLowerCase()}</span><span class="prompt-sub">${task.sub}</span>`;
    renderPieceBar();
    say(G.index === 0
      ? 'Tryck på bitarna så lägger jag dem på klockan.'
      : '', '');
  }
  delaRender();
}

const delaCanDrag = () => G.task && G.task.kind !== 'puzzle';

function delaMove(angle) {
  const T = G.task;
  const newMin = mod(Math.round(angle / 30) * 5, 60);
  if (T.kind === 'hand') { G.hand = newMin; delaRender(); return; }
  let delta = newMin - mod(T.start + G.fill, 60);
  if (delta > 30) delta -= 60;
  if (delta < -30) delta += 60;
  G.fill = Math.max(0, Math.min(60, G.fill + delta));
  delaRender();
}

function delaIsCorrect() {
  const T = G.task;
  if (T.kind === 'hand') return G.hand === T.target;
  if (T.kind === 'fill') return G.fill === T.target;
  return sum(G.placed) === T.target && (!T.both || (G.placed.includes(30) && G.placed.includes(15)));
}

// Efter rätt svar dyker siffrorna upp – bron till minuterna i de andra lägena
function delaExtra() {
  const T = G.task;
  if (T.kind === 'hand') return `Till exempel ${T.target ? '' : 'klockan '}<b>${wordsHTML(rand(12) * 60 + T.target, false)}</b>`;
  if (T.kind === 'fill') return `${cap(AMOUNT[T.target])} = <b class="c-min">${T.target} minuter</b>`;
  return `${describePieces(G.placed)} = ${AMOUNT[T.target]} = <b class="c-min">${T.target} minuter</b>`;
}

// Tips för minutvisaren: först vilken sida, sedan hur många streck
function minuteHint(m, exact) {
  const b = s => `<b class="c-min">${s}</b>`, n = ['', 'ett', 'två', 'tre', 'fyra'];
  if (m === 0) return `${b('Hel')} är rakt ${b('upp')}.`;
  if (m === 30) return `${b('Halv')} är rakt ${b('ner')}.`;
  if (m === 25) return exact ? `Den ska stå ${b('ett streck före')} botten.` : `Botten är halv. ${b('I halv')} är alldeles ${b('före')} botten.`;
  if (m === 35) return exact ? `Den ska stå ${b('ett streck efter')} botten.` : `Botten är halv. ${b('Över halv')} är alldeles ${b('efter')} botten.`;
  if (m < 30) return exact ? `Den ska stå ${b(n[m / 5] + ' streck efter')} toppen.` : `${b('Över')} är på ${b('högra')} sidan av klockan.`;
  return exact ? `Den ska stå ${b(n[(60 - m) / 5] + ' streck före')} toppen.` : `${b('I')} är på ${b('vänstra')} sidan av klockan.`;
}

function delaWrongMsg() {
  const T = G.task, a = G.attempts;
  if (T.kind === 'hand') {
    if (a === 1) return 'Åh nej, inte riktigt rätt. Försök igen! Jag vet att du kan.';
    delaGuides.innerHTML = '';
    el('line', { x1: 0, y1: -168, x2: 0, y2: 168 }, delaGuides);   // delar klockan i högra och vänstra sidan
    return (a === 2 ? 'Nästan! ' : 'Psst! ') + minuteHint(T.target, a >= 3);
  }
  if (T.kind === 'fill') {
    if (a === 1) return 'Åh nej, inte riktigt rätt. Försök igen! Jag vet att du kan.';
    delaShowGuides();
    const dir = G.fill < T.target ? 'Det behövs <b class="c-min">lite mer</b>.' : 'Det blev <b class="c-min">lite för mycket</b>.';
    if (a === 2) return `${dir} Titta på de streckade linjerna!`;
    const how = {
      60: 'En hel timme är hela varvet runt.',
      30: 'En halvtimme är halva klockan – två lika stora bitar.',
      15: 'En kvart är en av fyra lika stora bitar.',
      45: 'Tre kvart är tre av fyra lika stora bitar.',
    }[T.target];
    return `${dir} Psst! ${how}`;
  }
  const s = sum(G.placed);
  let msg = s < T.target ? 'Det fattas bitar!' : s > T.target ? 'Det blev för mycket – ta bort en bit.' : 'Använd båda sorternas bitar!';
  if (a >= 3) msg += ` Psst! Prova med ${describePieces(puzzleSolution(T))}.`;
  return msg;
}

function delaReveal(done) {
  const T = G.task;
  delaGuides.innerHTML = '';
  if (T.kind === 'puzzle') {
    G.placed = [];
    delaRender();
    const sol = puzzleSolution(T);
    sol.forEach((p, i) => setTimeout(() => {
      G.placed.push(p); delaRender();
      if (i === sol.length - 1) done();
    }, 450 * (i + 1)));
    return;
  }
  if (T.kind === 'hand') {
    const start = G.hand, diff = mod(T.target - start + 30, 60) - 30, t0 = performance.now();
    G.hand = T.target;
    const step = now => {
      const p = Math.min(1, (now - t0) / 1200), e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      minuteHand.setAttribute('transform', `rotate(${(start + diff * e) * 6})`);
      if (p < 1) requestAnimationFrame(step); else done();
    };
    requestAnimationFrame(step);
    return;
  }
  const from = G.fill, t0 = performance.now(), dur = 1200;
  const step = now => {
    const p = Math.min(1, (now - t0) / dur);
    G.fill = Math.round(from + (T.target - from) * (p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2));
    delaRender();
    if (p < 1) requestAnimationFrame(step); else done();
  };
  G.fill = T.target;   // logiskt läge direkt, animationen är bara visuell
  requestAnimationFrame(step);
}
