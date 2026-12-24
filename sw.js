// Service worker : l'app fonctionne hors ligne une fois ouverte une première fois.
// Pense à changer VERSION à chaque mise à jour des fichiers.
const VERSION = 'hv-v71';
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'css/style.css',
  'js/nlp.js', 'js/intents.js', 'js/engine.js', 'js/voice.js', 'js/app.js', 'js/accueil.js', 'js/entree.js', 'js/bilan.js',
  'img/lieux/bloc.webp', 'img/lieux/cabinet.webp', 'img/lieux/chambres.webp', 'img/lieux/dechoc.webp', 'img/lieux/ecg.webp', 'img/lieux/ecoute.webp', 'img/lieux/garde.webp', 'img/lieux/hopital.webp', 'img/lieux/imagerie.webp', 'img/lieux/mains.webp', 'img/lieux/maternite.webp', 'img/lieux/nuit.webp', 'img/lieux/psy.webp', 'img/lieux/rea.webp', 'img/lieux/samu.webp',
  'js/casekit.js', 'js/patient3d.js', 'js/room3d.js', 'js/signes3d.js', 'js/hopital3d.js', 'js/perso3d.js', 'js/hall3d.js', 'js/histoire-cas.js', 'js/histoire.js', 'js/urgences3d.js', 'js/bloc3d.js', 'js/imagerie3d.js', 'js/dechoc3d.js', 'js/samu3d.js', 'js/rea3d.js', 'js/atelier3d.js', 'js/mains3d.js', 'js/cabinet3d.js', 'js/psy3d.js', 'js/maternite3d.js', 'js/nuit3d.js', 'js/rooms.js', 'js/sounds.js', 'js/auscult.js', 'js/ecoute.js', 'js/carriere.js', 'js/garde.js', 'js/bloc-cas.js', 'js/bloc.js', 'js/imagerie-cas.js', 'js/imagerie.js', 'js/dechoc-cas.js', 'js/dechoc.js', 'js/samu-cas.js', 'js/samu.js', 'js/rea-cas.js', 'js/rea.js', 'js/coeur.js', 'js/ecg-cas.js', 'js/atelier.js', 'js/mains-cas.js', 'js/mains.js', 'js/cabinet-cas.js', 'js/cabinet.js', 'js/psy-cas.js', 'js/psy.js', 'js/surprises.js', 'js/maternite-cas.js', 'js/maternite.js', 'js/nuit-cas.js', 'js/nuit.js', 'js/hopital-cas.js', 'js/hopital-cardio.js', 'js/hopital-pneumo.js', 'js/hopital-neuro.js', 'js/hopital-pedia.js', 'js/hopital.js', 'js/collegues.js', 'js/sons3d.js', 'js/rooms-garde.js', 'js/rooms-cas.js', 'js/rooms-cas2.js', 'js/appels.js', 'js/gestes.js', 'js/sdd.js', 'js/sdd-map.js', 'js/media.js', 'js/stations.js', 'js/ecg.js', 'js/config.js', 'js/cloud.js', 'js/social.js',
  'js/cases/cardio-1.js', 'js/cases/cardio-2.js', 'js/cases/cardio-3.js', 'js/cases/cardio-sca.js', 'js/cases/formats-1.js', 'js/cases/gastro-1.js', 'js/cases/gastro-2.js', 'js/cases/gastro-3.js', 'js/cases/gastro-appendicite.js', 'js/cases/gyneco-1.js', 'js/cases/gyneco-2.js', 'js/cases/gyneco-3.js', 'js/cases/gyneco-geu.js', 'js/cases/nephro-1.js', 'js/cases/nephro-2.js', 'js/cases/nephro-3.js', 'js/cases/nephro-pna.js', 'js/cases/neuro-1.js', 'js/cases/neuro-2.js', 'js/cases/neuro-3.js', 'js/cases/neuro-avc.js', 'js/cases/pedia-1.js', 'js/cases/pedia-2.js', 'js/cases/pedia-3.js', 'js/cases/pedia-bronchiolite.js', 'js/cases/pneumo-1.js', 'js/cases/pneumo-2.js', 'js/cases/pneumo-3.js', 'js/cases/pneumo-pac.js', 'js/cases/sdd-2.js', 'js/cases/sdd-3.js', 'js/cases/sdd-4.js', 'js/cases/sdd-5.js', 'js/cases/sdd-6.js', 'js/cases/sdd-7.js', 'js/cases/sdd-8.js', 'js/cases/sdd-9.js', 'js/cases/sdd-10.js', 'js/cases/sdd-11.js', 'js/cases/urg-anaphylaxie.js', 'js/cases/urgences-1.js', 'js/cases/urgences-2.js', 'js/cases/urgences-3.js',
  'icons/icon.svg', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Réseau d'abord (pour recevoir les nouveaux cas), cache si hors ligne.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  if (new URL(e.request.url).origin !== location.origin) return; // comptes (Supabase) : jamais mis en cache
  e.respondWith(
    // no-cache : le navigateur revérifie chaque fichier, pour ne jamais mélanger ancienne et nouvelle version
    fetch(e.request, { cache: 'no-cache' }).then(r => {
      const copy = r.clone();
      caches.open(VERSION).then(c => c.put(e.request, copy));
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
