'use strict';

/* =====================================================================
   SPELLÄGET "DELA KLOCKAN"
   Lär ut hel, halv, kvart och tre kvart som delar av ett varv – utan siffror.
   Nivå 1 och 3: dra minutvisaren och fyll klockan.
   Nivå 2: pussla ihop bitar till rätt mängd.
   ===================================================================== */

const DELA_LEVELS = [
  { id: 1, name: 'Hel, halv och kvart', ex: 'tre kvart',             color: '#06C493' },
  { id: 2, name: 'Pussla bitar',        ex: 'en timme av kvartar',   color: '#8338EC' },
  { id: 3, name: 'Var som helst',       ex: 'en kvart från pricken', color: '#EF476F' },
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

function delaQueue(level) {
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
  $('#pieceBar').classList.toggle('hidden', !puzzle);
  $('#game').classList.toggle('puzzle-mode', puzzle);
  if (!on) { delaLayer.innerHTML = ''; delaGuides.innerHTML = ''; }
}

function delaRender() {
  const T = G.task;
  delaLayer.innerHTML = '';
  if (T.kind === 'fill') {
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
  if (task.kind === 'fill') {
    $('#promptLabel').textContent = G.index === 0 ? 'Hej, jag är Miso! Kan du fylla' : task.start ? 'Kan du börja vid pricken och fylla' : ask(['Kan du fylla', 'Mjau! Fyll', 'Hjälp mig fylla']);
    p.innerHTML = `<span class="c-min">${cap(AMOUNT[task.target])}</span>`;
    say(G.index === 0
      ? 'Klockan är som en tårta. Dra den långa visaren runt och fyll!'
      : '', '');
  } else {
    $('#promptLabel').textContent = ask(['Kan du bygga', 'Mjau! Bygg', 'Hjälp mig bygga']);
    p.innerHTML = `<span class="c-min">${task.text}</span><span class="prompt-sub">${task.sub}</span>`;
    renderPieceBar();
    say(G.index === 0
      ? 'Tryck på bitarna så lägger jag dem på klockan.'
      : '', '');
  }
  delaRender();
}

const delaCanDrag = () => G.task && G.task.kind === 'fill';

function delaMove(angle) {
  const T = G.task;
  const newMin = mod(Math.round(angle / 30) * 5, 60);
  let delta = newMin - mod(T.start + G.fill, 60);
  if (delta > 30) delta -= 60;
  if (delta < -30) delta += 60;
  G.fill = Math.max(0, Math.min(60, G.fill + delta));
  delaRender();
}

function delaIsCorrect() {
  const T = G.task;
  if (T.kind === 'fill') return G.fill === T.target;
  return sum(G.placed) === T.target && (!T.both || (G.placed.includes(30) && G.placed.includes(15)));
}

// Efter rätt svar dyker siffrorna upp – bron till minuterna i de andra lägena
function delaExtra() {
  const T = G.task;
  if (T.kind === 'fill') return `${cap(AMOUNT[T.target])} = <b class="c-min">${T.target} minuter</b>`;
  return `${describePieces(G.placed)} = ${AMOUNT[T.target]} = <b class="c-min">${T.target} minuter</b>`;
}

function delaWrongMsg() {
  const T = G.task, a = G.attempts;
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
