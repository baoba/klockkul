'use strict';

/* =====================================================================
   MISOS GARDEROB – lås upp, köp och ta på utstyrslar
   Själva listan (namn, pris, krav) finns i OUTFITS i app.js.

   Lås upp: silver eller guldstjärna på ett visst antal banor i världen den hör till.
   Köpa:    kostar Kattpengar (KP). store.stars är allt man tjänat, store.spent det man handlat för.
   ===================================================================== */

const outfitById = id => OUTFITS.find(o => o.id === id);
const isOwned = o => o.price === 0 || store.owned.includes(o.id);
const isUnlocked = o => isOwned(o) || store.unlocked.includes(o.id) || silversInWorld(o.world) >= o.levels;
const starBalance = () => Math.max(0, store.stars - store.spent);

// Det Miso har på sig just nu (vanliga Miso om något skulle saknas)
function wornOutfit() {
  const o = outfitById(store.wearing);
  return o && isOwned(o) ? o : OUTFITS[0];
}

let wantedOutfit = null;       // utstyrseln man har tryckt på men inte köpt än

function openWardrobe() {
  wantedOutfit = null;
  showScreen('wardrobe');
  const news = newOutfits().length > 0;
  wardrobeSay(news ? 'Titta, det finns något nytt att köpa!' : 'Vad ska jag ha på mig i dag?');
  setMood($('#wardrobeMascot'), 'normal', false);
  renderWardrobe();
  // Nu har man sett nyheterna, så pricken på startskärmen försvinner
  OUTFITS.filter(o => isUnlocked(o) && !store.seen.includes(o.id)).forEach(o => store.seen.push(o.id));
  save();
}

// Upplåsta utstyrslar som varken är köpta eller sedda
const newOutfits = () => OUTFITS.filter(o => !isOwned(o) && isUnlocked(o) && !store.seen.includes(o.id));

// Popupen på kartan när en dräkt har låsts upp. Visas en gång per dräkt (store.told), pricken på Garderob sitter kvar.
// Den väntar om en annan popup är framme eller på väg, och tills pilen har vandrat klart.
function showOutfitNews() {
  const news = newOutfits().filter(o => !store.told.includes(o.id));
  if (pinWalking || !news.length || store.world > store.landed || !$('#welcomePopup').classList.contains('hidden')) return;
  news.forEach(o => store.told.push(o.id));
  save();
  $('#outfitImg').src = news[0].images.normal;
  frameFace($('#outfitPopup .medallion'), news[0], true);
  $('#outfitPopup').classList.remove('hidden');
  confetti(120);
}
const closeOutfitNews = () => $('#outfitPopup').classList.add('hidden');

function wardrobeSay(text) { $('#wardrobeSay').innerHTML = text; }

function renderWardrobe() {
  $$('[data-stars]').forEach(e => e.textContent = starBalance());

  const owned = OUTFITS.filter(isOwned), shop = OUTFITS.filter(o => !isOwned(o));
  fillOutfits($('#ownedOutfits'), owned);
  fillOutfits($('#shopOutfits'), shop);
  $('#shopTitle').classList.toggle('hidden', shop.length === 0);

  const buy = $('#buyBtn');
  buy.classList.toggle('hidden', !wantedOutfit);
  if (wantedOutfit) buy.innerHTML = `Köp ${COIN} ${wantedOutfit.price} KP`;
}

function fillOutfits(box, list) {
  box.innerHTML = '';
  list.forEach(o => {
    const worn = o === wornOutfit(), locked = !isUnlocked(o);
    const b = document.createElement('button');
    b.className = 'outfit' + (worn ? ' worn' : '') + (locked ? ' locked' : '') + (o === wantedOutfit ? ' wanted' : '');
    const status = isOwned(o) ? (worn ? 'Har på sig' : 'Ta på')
      : locked ? o.world > store.world ? `🔒 Värld ${o.world}` : `🔒 ${silversInWorld(o.world)} av ${o.levels} banor`
      : `${COIN} ${o.price} KP`;
    b.innerHTML = `
      <img src="${o.images.normal}" alt="">
      <span class="outfit-name">${locked ? 'Hemlig' : o.name}</span>
      <span class="outfit-status">${status}</span>`;
    b.onclick = () => tapOutfit(o);
    box.appendChild(b);
  });
}

function tapOutfit(o) {
  wantedOutfit = null;
  if (isOwned(o)) {
    if (o === wornOutfit()) wardrobeSay('Den har jag redan på mig!');
    else wear(o, 'Så fin jag blev!');
  } else if (!isUnlocked(o)) {
    const left = o.levels - silversInWorld(o.world), place = worldById(o.world).name;
    wardrobeSay(o.world > store.world ? `Den är hemlig! Den finns i ${place}.`
      : `Den är hemlig! Ta silver eller guldstjärna på ${left} ${left === 1 ? 'bana' : 'banor'} till i ${place} så låser du upp den.`);
  } else if (starBalance() < o.price) {
    const left = o.price - starBalance();
    wardrobeSay(`Du behöver ${left} ${left === 1 ? 'Kattpeng' : 'Kattpengar'} till. Öva på klockan så får du fler!`);
  } else {
    wantedOutfit = o;
    wardrobeSay(`${o.name}! Ska vi köpa den för ${o.price} Kattpengar?`);
  }
  renderWardrobe();
}

function wear(o, line) {
  store.wearing = o.id;
  save();
  wardrobeSay(line);
  setMood($('#wardrobeMascot'), 'glad');
}

function buyOutfit() {
  const o = wantedOutfit;
  if (!o || isOwned(o) || !isUnlocked(o) || starBalance() < o.price) return;
  wantedOutfit = null;
  store.spent += o.price;
  store.owned.push(o.id);
  wear(o, 'Tack! Den passar mig perfekt!');
  renderWardrobe();
  confetti(120);
}
