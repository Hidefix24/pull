const CACHE = 'clay-bounce-v96';
const FILES = ['./', './index.html', './sim.js', './game.js', './weapon.js', './art.js', './type.js', './sound.js', './music.js', './clay.js', './events.js', './north.js', './boss.js', './bosses.js', './gameover.js', './share.js', './pause.js', './mesh.js', './models.js', './render3d.js', './armory.js', './rack.js', './levels.js', './wall.js', './sky.js', './title.js', './album.js', './logo.js', './things.js', './reactions.js', './192.png', './512.png', './manifest.webmanifest', './icon.svg'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map(url => new Request(url, {cache:'reload'})))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('clay-bounce-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request)));
});




