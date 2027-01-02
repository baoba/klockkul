'use strict';

/* =====================================================================
   KAKANS MASKERADBUTIK – lås upp, köp och ta på utstyrslar (Misos garderob)
   Butiken är en överraskning: den nämns eller syns inte förrän klockan i Klippkullarna är lagad.
   Då går man dit tillsammans med Kakan, får den första dräkten och flyger vidare därifrån (openWardrobe).
   Själva listan (namn, pris, krav) finns i OUTFITS i app.js.

   Lås upp: silver eller guldstjärna på ett visst antal banor i världen den hör till.
   Köpa:    kostar Kattpengar (KP). store.stars är allt man tjänat, store.spent det man handlat för.
   ===================================================================== */

const outfitById = id => OUTFITS.find(o => o.id === id);
const isOwned = o => o.price === 0 || store.owned.includes(o.id);
const isUnlocked = o => isOwned(o) || store.unlocked.includes(o.id) || silversInWorld(o.world) >= o.levels;
// store.gift = man har varit i butiken första gången och fått Kakans gåva. Den som köpte något innan butiken fanns får också handla.
const shopOpen = () => store.gift || store.owned.length > 0;
const giftWaiting = () => store.cleared > 0 && !store.gift;      // Kakan är räddad, men man har inte varit i butiken än
const starBalance = () => Math.max(0, store.stars - store.spent);

// Det Miso har på sig just nu (vanliga Miso om något skulle saknas)
function wornOutfit() {
  const o = outfitById(store.wearing);
  return o && isOwned(o) ? o : OUTFITS[0];
}

let wantedOutfit = null;       // utstyrseln man har tryckt på men inte köpt än

function openWardrobe() {
  const visit = giftWaiting(), shop = $('#wardrobe').classList;
  wantedOutfit = null;
  shop.toggle('visit', visit);       // första gången: ingen hemknapp, utan Flyg vidare
  shop.remove('tale', 'gift');
  $('#shopTale').classList.add('hidden');
  shop.toggle('empty', visit);       // och bara butiken och Kakan, tills man har fått gåvan
  shopMood(true);
  showScreen('wardrobe');
  const news = newOutfits().length > 0;
  wardrobeSay(news ? 'Titta, det har kommit något nytt!' : 'Välkommen! Vad ska Miso ha på sig i dag?');
  setMood($('#wardrobeMascot'), 'normal', false);
  renderWardrobe();
  if (visit) setTimeout(showShopInfo, 1800);
  else seeOutfits();
}
// Nu har man sett nyheterna, så pricken på kartan försvinner
function seeOutfits() {
  OUTFITS.filter(o => isUnlocked(o) && !store.seen.includes(o.id)).forEach(o => store.seen.push(o.id));
  save();
}
// Kakan bakom disken: glad och vinkande, eller vanlig
const shopMood = glad => $('#wardrobe').classList.toggle('glad', glad);

/* ---------- Första besöket: berättelsen om butiken, gåvan och sedan Flyg vidare. Samma layout som introt. ---------- */
function shopTale(lead, text, next) {
  const shown = Date.now();
  $('#shopTaleText').innerHTML = `<p class="intro-lead">${lead}</p><p>${text}</p>`;
  $('#shopTaleBtn').onclick = () => { if (Date.now() - shown > 600) next(); };      // ett dubbeltryck ska inte hoppa över gåvan
  $('#shopTale').classList.remove('hidden');
  $('#wardrobe').classList.add('tale');
}
function showShopInfo() {
  if (!$('#wardrobe').classList.contains('active') || !giftWaiting()) return;
  store.coinsTold = true;              // här får man veta vad Kattpengarna är till för
  save();
  shopTale('Välkommen till Kakans maskeradbutik!', 'Nu när klockan går kan Kakan öppna igen. Här köper du dräkter för dina Kattpengar.', showGift);
}
// Gåvan är den första dräkten. Har man redan köpt den får man nästa. Miso kommer fram med den på sig.
function showGift() {
  const o = OUTFITS.find(o => !isOwned(o));
  store.gift = true;
  if (!o) { save(); return openShelves(); }
  store.owned.push(o.id);
  wear(o, 'Så fin Miso blev! Titta gärna runt i butiken.');
  $('#wardrobe').classList.add('gift');
  shopTale('En gåva till Miso!', `Som tack för hjälpen får Miso en dräkt av Kakan: ${o.name}.`, openShelves);
  confetti(120);
}
// Kläderna, Miso och Flyg vidare kommer fram
function openShelves() {
  $('#shopTale').classList.add('hidden');
  $('#wardrobe').classList.remove('empty', 'tale', 'gift');
  renderWardrobe();
  seeOutfits();
}

// Upplåsta utstyrslar som varken är köpta eller sedda
const newOutfits = () => !shopOpen() ? [] : OUTFITS.filter(o => !isOwned(o) && isUnlocked(o) && !store.seen.includes(o.id));

// Popupen på kartan när en dräkt har låsts upp. Visas en gång per dräkt (store.told), pricken på Garderob sitter kvar.
// Den väntar om en annan popup är framme eller på väg, och tills pilen har vandrat klart.
function showOutfitNews() {
  if (pinWalking || refuelling || store.world > store.landed || giftWaiting() || storyWaiting() || !$('#welcomePopup').classList.contains('hidden')) return;
  if (store.stars > 0 && !store.coinsTold) return showCoinNews();       // först får man veta vad pengarna är till för
  const news = newOutfits().filter(o => !store.told.includes(o.id));
  if (!news.length) return showShopTip();
  news.forEach(o => store.told.push(o.id));
  save();
  $('#outfitImg').src = news[0].images.normal;
  frameFace($('#outfitPopup .medallion'), news[0], true);
  $('#outfitPopup').classList.remove('hidden');
  confetti(120);
}
// Tipset vid butiksknappen i världen efter Kakans. Det visas tills man trycker någonstans, och sedan aldrig mer (store.shopTip).
function showShopTip() {
  if (store.world > 1 && !store.shopTip) $('#shopTip').classList.remove('hidden');
}
function closeShopTip() {
  if ($('#shopTip').classList.contains('hidden')) return;
  $('#shopTip').classList.add('hidden');
  store.shopTip = true;
  save();
}
// Popupen efter de första Kattpengarna. Visas en gång (store.coinsTold).
function showCoinNews() {
  const n = starBalance();
  store.coinsTold = true;
  save();
  $('#coinTitle').textContent = n === 1 ? 'Din första Kattpeng!' : `Du har ${n} Kattpengar!`;
  $('#coinText').textContent = shopOpen() ? 'För dem kan du köpa maskeraddräkter till Miso. De finns i Kakans maskeradbutik.'
    : 'Spara dem väl! Snart får du veta vad de är till för.';
  $('#coinGoBtn').classList.toggle('hidden', !shopOpen());
  $('#coinPopup').classList.remove('hidden');
  confetti(120);
}
const closeCoinNews = () => $('#coinPopup').classList.add('hidden');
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
  shopMood(false);
  wantedOutfit = null;
  if (isOwned(o)) {
    if (o === wornOutfit()) wardrobeSay('Den har Miso redan på sig!');
    else wear(o, 'Så fin Miso blev!');
  } else if (!isUnlocked(o)) {
    const left = o.levels - silversInWorld(o.world), place = worldById(o.world).name;
    wardrobeSay(o.world > store.world ? `Den är hemlig! Den finns i ${place}.`
      : `Den är hemlig! Ta silver eller guldstjärna på ${left} ${left === 1 ? 'bana' : 'banor'} till i ${place} så låser du upp den.`);
  } else if (starBalance() < o.price) {
    const left = o.price - starBalance();
    wardrobeSay(`Du behöver ${left} ${left === 1 ? 'Kattpeng' : 'Kattpengar'} till. Öva på klockan så får du fler!`);
  } else {
    wantedOutfit = o;
    wardrobeSay(`${o.name}! Vill ni köpa den för ${o.price} Kattpengar?`);
  }
  renderWardrobe();
}

function wear(o, line) {
  store.wearing = o.id;
  save();
  wardrobeSay(line);
  shopMood(true);
  setMood($('#wardrobeMascot'), 'glad');
}

function buyOutfit() {
  const o = wantedOutfit;
  if (!o || isOwned(o) || !isUnlocked(o) || starBalance() < o.price) return;
  wantedOutfit = null;
  store.spent += o.price;
  store.owned.push(o.id);
  wear(o, 'Tack! Den passar Miso perfekt!');
  renderWardrobe();
  confetti(120);
}
