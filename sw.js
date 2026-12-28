// Nätverk först, cache som reserv – så appen fungerar offline men alltid hämtar nyaste versionen när det går.
const CACHE = 'klockkul-v102';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'dela.js', 'garderob.js', 'varldar.js', 'manifest.webmanifest',
  'kartor/klippkullarna.jpg', 'kartor/molntopparna.jpg', 'kartor/glitterfallen.jpg', 'kartor/soloknen.jpg',
  'kartor/svampgruvorna.jpg', 'kartor/lavatrasket.jpg', 'kartor/blomoarna.jpg', 'kartor/stjarnvarlden.jpg', 'kartor/varldskartan.jpg',
  'ikoner/mynt.png', 'ikoner/jetpack.png', 'ikoner/star.png', 'ikoner/minutvisaren.png', 'ikoner/hela-klockan.png', 'ikoner/digital-tid.png',
  'ikoner/minutvisaren-1.png', 'ikoner/minutvisaren-2.png', 'ikoner/minutvisaren-3.png', 'ikoner/minutvisaren-4.png', 'ikoner/minutvisaren-5.png', 'ikoner/minutvisaren-6.png',
  'ikoner/star-silver.png', 'ikoner/star-brons.png', 'ikoner/icon-512.png', 'ikoner/apple-touch-icon.png', 'mascot/miso_flyger.png', 'mascot/staende.png', 'mascot/neutral.png', 'mascot/glad.png', 'mascot/fundersam.png', 'mascot/hoppar.png',
  'mascot/flagga.png', 'mascot/tummeupp_glad.png', 'mascot/tummeupp_cool.png',
  'mascot/neutral_keps.png', 'mascot/fundersam_keps.png', 'mascot/tummeupp_keps.png',
  'mascot/neutral_rymd.png', 'mascot/fundersam_rymd.png', 'mascot/tummeupp_rymd.png',
  'mascot/neutral_fotboll.png', 'mascot/staende_fotboll.png',
  'mascot/neutral_rosa.png', 'mascot/staende_rosa.png',
  'mascot/neutral_minecraft.png', 'mascot/staende_minecraft.png',
  'mascot/neutral_dracula.png', 'mascot/staende_dracula.png',
  'mascot/neutral_darth_vader.png', 'mascot/staende_darth_vader.png',
  'mascot/neutral_julgran.png', 'mascot/staende_julgran.png',
  'mascot/neutral_ufo.png', 'mascot/staende_ufo.png',
  'mascot/neutral_astrobot.png', 'mascot/staende_astrobot.png',
  'mascot/neutral_klattrare.png', 'mascot/staende_klattrare.png',
  'mascot/neutral_ninja.png', 'mascot/staende_ninja.png',
  'mascot/neutral_punkare.png', 'mascot/staende_punkare.png',
  'mascot/neutral_turtle.png', 'mascot/staende_turtle.png'];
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
