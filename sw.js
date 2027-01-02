// Nätverk först, cache som reserv – så appen fungerar offline men alltid hämtar nyaste versionen när det går.
const CACHE = 'klockkul-v214';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'dela.js', 'garderob.js', 'varldar.js', 'manifest.webmanifest',
  'bilder/kartor/klippkullarna.jpg', 'bilder/kartor/molntopparna.jpg', 'bilder/kartor/glitterfallen.jpg', 'bilder/kartor/soloknen.jpg',
  'bilder/kartor/svampgruvorna.jpg', 'bilder/kartor/lavatrasket.jpg', 'bilder/kartor/blomoarna.jpg', 'bilder/kartor/stjarnvarlden.jpg', 'bilder/kartor/varldskartan.jpg',
  'bilder/knappar/avlang-form-v.png', 'bilder/knappar/avlang-form-m.png', 'bilder/knappar/avlang-form-h.png', 'bilder/knappar/avlang-lera.png', 'bilder/knappar/avlang-lera-vit.png', 'bilder/knappar/kort-lera-vit.png', 'bilder/knappar/rund-form.png', 'bilder/knappar/rund-lera.png', 'bilder/knappar/kort-form.png', 'bilder/knappar/kort-lera.png',
  'bilder/knappar/kort-form-nv.png', 'bilder/knappar/kort-form-n.png', 'bilder/knappar/kort-form-no.png', 'bilder/knappar/kort-form-v.png', 'bilder/knappar/kort-form-o.png', 'bilder/knappar/kort-form-sv.png', 'bilder/knappar/kort-form-s.png', 'bilder/knappar/kort-form-so.png',
  'bilder/ikoner/mynt.png', 'bilder/ikoner/jetpack.png', 'bilder/ikoner/star.png', 'bilder/ikoner/minutvisaren.png', 'bilder/ikoner/hela-klockan.png', 'bilder/ikoner/digital-tid.png',
  'bilder/ikoner/minutvisaren-1.png', 'bilder/ikoner/minutvisaren-2.png', 'bilder/ikoner/minutvisaren-3.png', 'bilder/ikoner/minutvisaren-4.png', 'bilder/ikoner/minutvisaren-5.png', 'bilder/ikoner/minutvisaren-6.png',
  'bilder/ikoner/hela-klockan-1.png', 'bilder/ikoner/hela-klockan-2.png', 'bilder/ikoner/hela-klockan-3.png', 'bilder/ikoner/hela-klockan-4.png', 'bilder/ikoner/digital-tid-1.png', 'bilder/ikoner/digital-tid-2.png', 'bilder/ikoner/digital-tid-3.png', 'bilder/ikoner/digital-tid-4.png',
  'bilder/ikoner/star-silver.png', 'bilder/ikoner/star-brons.png', 'bilder/ikoner/icon-512.png', 'bilder/ikoner/apple-touch-icon.png', 'bilder/mascot/miso_flyger.png', 'bilder/mascot/kakan.png', 'bilder/mascot/kakan-matt.png', 'bilder/mascot/blixten.png', 'bilder/mascot/blixten-vaken.png', 'bilder/logotyp/logotyp.png', 'bilder/mascot/miso-rymdskepp.png', 'bilder/mascot/miso-arm.png', 'bilder/mascot/rokspar.png', 'bilder/mascot/alien.png', 'bilder/kartor/startskarm.jpg', 
  'bilder/butik/butik-neutral.jpg', 'bilder/butik/butik-glad.jpg',
  'bilder/intro/intro-1.jpg', 'bilder/intro/intro-2.jpg', 'bilder/intro/intro-3.jpg', 'bilder/intro/intro-4.jpg', 'bilder/intro/intro-5.jpg', 'bilder/intro/krasch-bakgrund.jpg', 'bilder/intro/krasch-raket.png', 'bilder/intro/krasch-sten.png', 'bilder/raket/raket-0.png', 'bilder/raket/raket-1.png', 'bilder/raket/raket-2.png', 'bilder/raket/raket-3.png', 'bilder/raket/raket-4.png', 'bilder/raket/raket-5.png', 'bilder/raket/raket-6.png', 'bilder/raket/raket-7.png', 'bilder/raket/raket-8.png', 'bilder/raket/raketdel-1.png', 'bilder/raket/raketdel-2.png', 'bilder/raket/raketdel-3.png', 'bilder/raket/raketdel-4.png', 'bilder/raket/raketdel-5.png', 'bilder/raket/raketdel-6.png', 'bilder/raket/raketdel-7.png', 'bilder/raket/raketdel-8.png',
  'bilder/mascot/staende.png', 'bilder/mascot/neutral.png', 'bilder/mascot/glad.png', 'bilder/mascot/fundersam.png', 'bilder/mascot/hoppar.png',
  'bilder/mascot/flagga.png', 'bilder/mascot/tummeupp_glad.png', 'bilder/mascot/tummeupp_cool.png',
  'bilder/mascot/neutral_keps.png', 'bilder/mascot/fundersam_keps.png', 'bilder/mascot/tummeupp_keps.png',
  'bilder/mascot/neutral_rymd.png', 'bilder/mascot/fundersam_rymd.png', 'bilder/mascot/tummeupp_rymd.png',
  'bilder/mascot/neutral_fotboll.png', 'bilder/mascot/staende_fotboll.png',
  'bilder/mascot/neutral_rosa.png', 'bilder/mascot/staende_rosa.png',
  'bilder/mascot/neutral_minecraft.png', 'bilder/mascot/staende_minecraft.png',
  'bilder/mascot/neutral_dracula.png', 'bilder/mascot/staende_dracula.png',
  'bilder/mascot/neutral_darth_vader.png', 'bilder/mascot/staende_darth_vader.png',
  'bilder/mascot/neutral_julgran.png', 'bilder/mascot/staende_julgran.png',
  'bilder/mascot/neutral_ufo.png', 'bilder/mascot/staende_ufo.png',
  'bilder/mascot/neutral_astrobot.png', 'bilder/mascot/staende_astrobot.png',
  'bilder/mascot/neutral_klattrare.png', 'bilder/mascot/staende_klattrare.png',
  'bilder/mascot/neutral_ninja.png', 'bilder/mascot/staende_ninja.png',
  'bilder/mascot/neutral_punkare.png', 'bilder/mascot/staende_punkare.png',
  'bilder/mascot/neutral_turtle.png', 'bilder/mascot/staende_turtle.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.allSettled(FILES.map(f => c.add(f)))));
  self.skipWaiting();
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  e.respondWith(fetch(e.request).then(r => {
    const copy = r.clone();
    caches.open(CACHE).then(c => c.put(e.request, copy));
    return r;
  }).catch(() => caches.match(e.request)));
});
