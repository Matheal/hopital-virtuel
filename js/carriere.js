// Carrière : expérience, grades, services, badges et série de jours.
// Tout est recalculé à partir de la progression (meilleur score, essais, date) : rien à stocker de plus sur le compte,
// et la carrière se retrouve donc toute seule sur chaque appareil connecté. Seul le journal des jours est gardé en local.
const Carriere = (() => {
  const VALIDE = 12;
  // Grade atteint à partir du niveau n ; chaque grade offre une couleur de stéthoscope.
  const GRADES = [
    { n: 1, nom: 'Externe', ic: '🎒', steto: ['Noir', '#22303a'] },
    { n: 5, nom: 'Externe confirmé·e', ic: '📓', steto: ['Turquoise', '#12a594'] },
    { n: 9, nom: 'Interne', ic: '🥼', steto: ['Bleu roi', '#2f5fd0'] },
    { n: 13, nom: 'Interne senior', ic: '📟', steto: ['Bordeaux', '#8f2342'] },
    { n: 17, nom: 'Docteur·e junior', ic: '🏅', steto: ['Violet', '#7a4bc4'] },
    { n: 21, nom: 'Chef·fe de clinique', ic: '🎓', steto: ['Corail', '#f0634c'] },
    { n: 25, nom: 'Praticien·ne hospitalier·e', ic: '🏥', steto: ['Vert sapin', '#1f7a4a'] },
    { n: 30, nom: 'Chef·fe de service', ic: '👑', steto: ['Or', '#d9a520'] },
  ];
  // Un service s'éclaire quand on y valide des stations. Rien n'est jamais verrouillé.
  const RANGS = [
    { nom: 'Éteint', ic: '' }, { nom: 'Ouvert', ic: '💡' }, { nom: 'Bronze', ic: '🥉' }, { nom: 'Argent', ic: '🥈' }, { nom: 'Or', ic: '🥇' },
  ];
  const seuils = total => [0, Math.min(3, total), Math.max(4, Math.ceil(total * 0.25)), Math.max(5, Math.ceil(total * 0.5)), Math.max(6, Math.ceil(total * 0.8))];

  const seuilNiveau = n => 40 * n * (n - 1); // XP totale pour atteindre le niveau n
  const niveauDe = xp => Math.floor((1 + Math.sqrt(1 + xp / 10)) / 2);
  const gradeDe = n => GRADES.filter(g => n >= g.n).pop();

  // XP d'une station : 5 par point du meilleur score (× 1,25 au niveau ECOS), 20 si validée, 10 par reprise (5 au plus, à partir de 10/20).
  function xpStation(c, p) {
    if (!c || !p) return 0;
    return Math.round(p.best * 5 * (c.level === 'ecos' ? 1.25 : 1)) + (p.best >= VALIDE ? 20 : 0) + (p.best >= 10 ? 10 * Math.min(5, Math.max(0, (p.attempts || 1) - 1)) : 0);
  }

  // Jours : 'AAAA-MM-JJ' en heure locale
  const jour = d => { const x = new Date(d), z = v => String(v).padStart(2, '0'); return `${x.getFullYear()}-${z(x.getMonth() + 1)}-${z(x.getDate())}`; };
  const veille = j => { const [a, m, d] = j.split('-').map(Number); return jour(new Date(a, m - 1, d - 1, 12)); };
  function serie(jours, auj) {
    const S = new Set(jours); let j = S.has(auj) ? auj : veille(auj), n = 0;
    while (S.has(j)) { n++; j = veille(j); }
    let record = 0;
    for (const k of S) { if (S.has(veille(k))) continue; let l = 0, x = k; while (S.has(x)) { l++; const [a, m, d] = x.split('-').map(Number); x = jour(new Date(a, m - 1, d + 1, 12)); } record = Math.max(record, l); }
    return { n, record, fait: S.has(auj) };
  }

  const BADGES = [
    ['premier', '👋', 'Premier patient', 'Terminer une station', e => [e.faites, 1]],
    ['dix', '🔟', 'Dans le rythme', 'Valider 10 stations', e => [e.validees, 10]],
    ['cinquante', '🏃', 'Marathon', 'Valider 50 stations', e => [e.validees, 50]],
    ['cent', '💯', 'Centurion', 'Valider 100 stations', e => [e.validees, 100]],
    ['trois', '🏔️', 'Pilier de l’hôpital', 'Valider 300 stations', e => [e.validees, 300]],
    ['excellent', '✨', 'Sans trembler', 'Avoir 18/20 ou plus à une station', e => [e.tres, 1]],
    ['parfait', '💎', 'Sans faute', 'Avoir 20/20', e => [e.parfaites, 1]],
    ['dixexc', '🌟', 'Régularité', 'Avoir 16/20 ou plus à 25 stations', e => [e.excellentes, 25]],
    ['persev', '💪', 'Je recommence', 'Valider une station après 3 essais ou plus', e => [e.persev, 1]],
    ['serie3', '🔥', 'Trois d’affilée', 'Jouer 3 jours de suite', e => [e.serie.record, 3]],
    ['serie7', '🔥', 'Semaine complète', 'Jouer 7 jours de suite', e => [e.serie.record, 7]],
    ['serie30', '🌋', 'Un mois de garde', 'Jouer 30 jours de suite', e => [e.serie.record, 30]],
    ['domaines', '🧩', 'Polyvalence', 'Valider une station dans chaque domaine', e => [e.domaines, e.nDomaines]],
    ['services', '🗺️', 'Tour de l’hôpital', 'Ouvrir tous les services', e => [e.services.filter(s => s.rang >= 1).length, e.services.length]],
    ['or', '🥇', 'Service en or', 'Passer un service en or', e => [e.services.filter(s => s.rang >= 4).length, 1]],
    ['chambre', '🎮', 'Mains expertes', 'Valider 20 patients de la chambre 3D', e => [e.chambre, 20]],
    ['enfants', '🧸', 'Doudou retrouvé', 'Valider 10 patients enfants de la chambre 3D', e => [e.enfants, 10]],
    ['garde1', '🌙', 'Première garde', 'Terminer une garde', e => [e.gardes, 1]],
    ['garde16', '🦉', 'Œil de tri', 'Avoir 16/20 ou plus à une garde', e => [e.gardeBest >= 16 ? 1 : 0, 1]],
    ['garde10', '☕', 'Dix nuits', 'Terminer 10 gardes', e => [e.gardes, 10]],
    ['stage1', '🏥', 'Première semaine', 'Terminer une semaine dans l’hôpital vivant', e => [e.stages, 1]],
    ['stage14', '🩺', 'Interne de confiance', 'Avoir 14/20 ou plus à une semaine en mode Réel', e => [e.stageReel >= 14 ? 1 : 0, 1]],
    ['bloc1', '😷', 'Mains propres', 'Terminer une intervention au bloc', e => [e.blocs, 1]],
    ['bloc3', '🧤', 'Aide opératoire', 'Avoir 10/20 ou plus à trois interventions différentes', e => [e.blocOps.size, 3]],
    ['bloc16', '🔦', 'Rien ne t’échappe', 'Avoir 16/20 ou plus au bloc en mode Réel', e => [e.blocReel >= 16 ? 1 : 0, 1]],
    ['img1', '🩻', 'Chambre noire', 'Terminer une vacation d’imagerie', e => [e.imgs, 1]],
    ['img4', '🔬', 'Tous les organes', 'Avoir 10/20 ou plus aux quatre vacations', e => [e.imgThemes.size, 4]],
    ['img16', '👁️', 'Œil de radiologue', 'Avoir 16/20 ou plus à l’imagerie en mode Réel', e => [e.imgReel >= 16 ? 1 : 0, 1]],
    ['dz1', '🚨', 'Sang-froid', 'Terminer une prise en charge au déchocage', e => [e.dz, 1]],
    ['dz7', '🫀', 'Toutes les urgences vitales', 'Avoir 10/20 ou plus avec les sept patients du déchocage', e => [e.dzCas.size, 7]],
    ['sm1', '🚑', 'Première sortie', 'Terminer une sortie avec le SAMU', e => [e.sm, 1]],
    ['sm8', '📻', 'Tous les appels', 'Avoir 10/20 ou plus aux huit sorties du SAMU', e => [e.smCas.size, 8]],
    ['dz16', '📣', 'Chef d’équipe', 'Avoir 16/20 ou plus au déchocage en mode Réel', e => [e.dzReel >= 16 ? 1 : 0, 1]],
    ['mat1', '🤰', 'Première naissance', 'Terminer une garde à la maternité', e => [e.mats, 1]],
    ['mat3', '👶', 'Trois berceaux', 'Avoir 10/20 ou plus aux trois gardes de maternité', e => [e.matThemes.size, 3]],
    ['mat16', '🌸', 'Mains sûres', 'Avoir 16/20 ou plus à la maternité en mode Réel', e => [e.matReel >= 16 ? 1 : 0, 1]],
    ['rea1', '🫁', 'Vingt-quatre heures', 'Terminer une garde en réanimation', e => [e.reas, 1]],
    ['ecg1', '📈', 'Vingt-cinq millimètres par seconde', 'Terminer un exercice à l’atelier ECG', e => [e.ecgs, 1]],
    ['ecg3', '🧭', 'Tour de l’atelier', 'Lire des tracés, trier la pile et poser les électrodes', e => [e.ecgTypes.size, 3]],
    ['ecg16', '📐', 'L’œil et le compas', 'Avoir 16/20 ou plus à l’atelier ECG en mode Réel', e => [e.ecgReel >= 16 ? 1 : 0, 1]],
    ['main1', '🧤', 'Premier geste', 'Terminer un geste à l’atelier', e => [e.mains, 1]],
    ['main6', '🖐️', 'Des mains complètes', 'Avoir 10/20 ou plus aux six gestes', e => [e.mainTypes.size, 6]],
    ['main16', '🪡', 'Main sûre', 'Avoir 16/20 ou plus à l’atelier de gestes en mode Réel', e => [e.mainReel >= 16 ? 1 : 0, 1]],
    ['cab1', '🏡', 'Médecin de famille', 'Terminer une matinée au cabinet', e => [e.cabs, 1]],
    ['cab3', '🗓️', 'Au fil des saisons', 'Avoir 10/20 ou plus aux trois matinées du cabinet', e => [e.cabMois.size, 3]],
    ['psy1', '🪑', 'Premier entretien', 'Terminer un entretien en psychiatrie', e => [e.psys, 1]],
    ['psy3', '🤝', 'Au long cours', 'Avoir 10/20 ou plus aux trois rendez-vous d’une même personne', e => [e.psySuivi, 3]],
    ['psy16', '🤫', 'Savoir se taire', 'Avoir 16/20 ou plus à un entretien en mode Réel', e => [e.psyReel >= 16 ? 1 : 0, 1]],
    ['cab16', '🚪', 'La main sur la poignée', 'Avoir 16/20 ou plus à une matinée du cabinet en mode Réel', e => [e.cabReel >= 16 ? 1 : 0, 1]],
    ['rea16', '🎛️', 'Aux manettes', 'Avoir 16/20 ou plus en réanimation en mode Réel', e => [e.reaReel >= 16 ? 1 : 0, 1]],
    ['nuit1', '🌙', 'Première nuit blanche', 'Terminer une garde de nuit dans les étages', e => [e.nuits, 1]],
    ['nuit5', '🦉', 'Oiseau de nuit', 'Terminer cinq gardes de nuit', e => [e.nuits, 5]],
    ['nuit16', '📟', 'Maître du téléphone', 'Avoir 16/20 ou plus à une nuit chargée en mode Réel', e => [e.nuitReel >= 16 ? 1 : 0, 1]],
    ['sdd', '📋', 'Cent situations', 'Rencontrer 100 situations de départ', e => [e.sdd, 100]],
  ].map(([id, ic, nom, but, f]) => ({ id, ic, nom, but, f }));

  // État complet à partir d'une progression { id: {best, attempts, date} }
  function etat(prog, jours = [], auj = jour(Date.now())) {
    const e = { psys: 0, psyReel: 0, psyOk: {}, psySuivi: 0, cabs: 0, cabReel: 0, cabMois: new Set(), mains: 0, mainReel: 0, mainTypes: new Set(), essais: 0, xp: 0, faites: 0, validees: 0, excellentes: 0, tres: 0, parfaites: 0, persev: 0, chambre: 0, enfants: 0, gardes: 0, gardeBest: 0, stages: 0, stageReel: 0, blocs: 0, blocReel: 0, blocOps: new Set(), imgs: 0, imgReel: 0, imgThemes: new Set(), dz: 0, dzReel: 0, dzCas: new Set(), sm: 0, smCas: new Set(), mats: 0, matReel: 0, matThemes: new Set(), nuits: 0, nuitReel: 0, reas: 0, reaReel: 0, ecgs: 0, ecgReel: 0, ecgTypes: new Set() };
    const doms = new Set(), sdd = new Set(), val = {};
    for (const id in prog) {
      const c = byId(id), p = prog[id]; if (c || (/~/.test(id) && !/^(perso|remise)~/.test(id))) e.essais += p.attempts || 1; // parties terminées : font avancer l'histoire
      if (Hopital.estStage(id)) { e.xp += Hopital.xp(id, p); e.stages += p.attempts || 1; if (id.endsWith('~reel')) e.stageReel = Math.max(e.stageReel, p.best); continue; }
      if (Imagerie.estImg(id)) { e.xp += Imagerie.xp(id, p); e.imgs += p.attempts || 1; if (p.best >= 10) e.imgThemes.add(id.split('~')[1]); if (id.endsWith('~reel')) e.imgReel = Math.max(e.imgReel, p.best); continue; }
      if (Psy.estPsy(id)) { e.xp += Psy.xp(id, p); e.psys += p.attempts || 1; if (id.endsWith('~reel')) e.psyReel = Math.max(e.psyReel, p.best); const q = id.match(/^psy~([a-z]+)([123])~/); if (q && PSY_SUITES[q[1]] && p.best >= 10) { (e.psyOk[q[1]] = e.psyOk[q[1]] || new Set()).add(q[2]); e.psySuivi = Math.max(e.psySuivi, e.psyOk[q[1]].size); } continue; }
      if (Cab.estCab(id)) { e.xp += Cab.xp(id, p); if (/^cab~m\d~/.test(id)) { e.cabs += p.attempts || 1; if (p.best >= 10) e.cabMois.add(id.split('~')[1]); if (id.endsWith('~reel')) e.cabReel = Math.max(e.cabReel, p.best); } continue; }
      if (Mains.estMain(id)) { e.xp += Mains.xp(id, p); e.mains += p.attempts || 1; if (p.best >= 10) e.mainTypes.add(id.split('~')[1]); if (id.endsWith('~reel')) e.mainReel = Math.max(e.mainReel, p.best); continue; }
      if (AtelierECG.estEcg(id)) { e.xp += AtelierECG.xp(id, p); e.ecgs += p.attempts || 1; e.ecgTypes.add(id.split('~')[1]); if (id.endsWith('~reel')) e.ecgReel = Math.max(e.ecgReel, p.best); continue; }
      if (Rea.estRea(id)) { e.xp += Rea.xp(id, p); e.reas += p.attempts || 1; if (id.endsWith('~reel')) e.reaReel = Math.max(e.reaReel, p.best); continue; }
      if (Nuit.estNuit(id)) { e.xp += Nuit.xp(id, p); e.nuits += p.attempts || 1; if (id === 'nuit~longue~reel') e.nuitReel = Math.max(e.nuitReel, p.best); continue; }
      if (Maternite.estMat(id)) { e.xp += Maternite.xp(id, p); e.mats += p.attempts || 1; if (p.best >= 10) e.matThemes.add(id.split('~')[1]); if (id.endsWith('~reel')) e.matReel = Math.max(e.matReel, p.best); continue; }
      if (Dechoc.estDz(id)) { e.xp += Dechoc.xp(id, p); e.dz += p.attempts || 1; if (p.best >= 10) e.dzCas.add(id.split('~')[1]); if (id.endsWith('~reel')) e.dzReel = Math.max(e.dzReel, p.best); continue; }
      if (Dechoc.estSm(id)) { e.xp += Dechoc.xp(id, p); e.sm += p.attempts || 1; if (p.best >= 10) e.smCas.add(id.split('~')[1]); continue; }
      if (Bloc.estBloc(id)) { e.xp += Bloc.xp(id, p); e.blocs += p.attempts || 1; if (p.best >= 10) e.blocOps.add(id.split('~')[1]); if (id.endsWith('~reel')) e.blocReel = Math.max(e.blocReel, p.best); continue; }
      if (Garde.estGarde(id)) { e.xp += Garde.xp(id, p); e.gardes += p.attempts || 1; e.gardeBest = Math.max(e.gardeBest, p.best); continue; }
      if (!c) continue;
      const station = !!STATION_BY_ID[id], ok = p.best >= VALIDE;
      e.xp += xpStation(c, p); e.faites++;
      if (station) (c.sdd || []).forEach(n => sdd.add(n));
      if (p.best >= 16) e.excellentes++; if (p.best >= 18) e.tres++; if (p.best >= 19.95) e.parfaites++;
      if (!ok) continue;
      e.validees++; if ((p.attempts || 1) >= 3) e.persev++;
      if (station) { val[c.service] = (val[c.service] || 0) + 1; doms.add(c.domain); }
      if (ROOMS[id]) { e.chambre++; if (ROOMS[id].enfant != null) e.enfants++; }
    }
    e.niveau = niveauDe(e.xp); e.grade = gradeDe(e.niveau); e.suivant = GRADES[GRADES.indexOf(e.grade) + 1] || null;
    e.bas = seuilNiveau(e.niveau); e.haut = seuilNiveau(e.niveau + 1); e.pct = Math.round(100 * (e.xp - e.bas) / (e.haut - e.bas));
    e.services = SERVICES.map(s => {
      const total = STATIONS.filter(x => x.service === s.id).length, ok = val[s.id] || 0, S = seuils(total);
      let rang = 0; for (let i = 1; i < S.length; i++) if (ok >= Math.min(S[i], total)) rang = i;
      return { id: s.id, total, ok, rang, prochain: rang < 4 ? Math.min(S[rang + 1], total) : null };
    });
    e.domaines = doms.size; e.nDomaines = new Set(STATIONS.map(s => s.domain)).size; e.sdd = sdd.size;
    e.serie = serie(jours, auj);
    e.badges = BADGES.map(b => { const [a, but] = b.f(e); return { ...b, a: Math.min(a, but), sur: but, ok: a >= but }; });
    return e;
  }

  // Ce qui a changé entre deux états, pour le débrief
  function gains(av, ap) {
    return {
      xp: ap.xp - av.xp, niveau: ap.niveau > av.niveau ? ap.niveau : 0, grade: ap.grade !== av.grade ? ap.grade : null,
      badges: ap.badges.filter((b, i) => b.ok && !av.badges[i].ok), services: ap.services.filter((s, i) => s.rang > av.services[i].rang),
      serie: ap.serie.n > av.serie.n || (ap.serie.fait && !av.serie.fait) ? ap.serie.n : 0,
    };
  }

  return { VALIDE, GRADES, RANGS, BADGES, seuilNiveau, niveauDe, gradeDe, xpStation, jour, veille, serie, etat, gains };
})();

// ───────── Écrans ─────────
// Journal des jours joués : ceux de cet appareil + ceux que l'on peut lire dans la progression (donc aussi sur le compte).
function joursJoues() {
  const s = new Set(store.get('jours', [])), n = s.size;
  for (const id in progress) if (progress[id].date) s.add(Carriere.jour(progress[id].date));
  if (s.size !== n) store.set('jours', [...s].sort());
  return [...s];
}
const maCarriere = () => Carriere.etat(progress, joursJoues());
const NOM_COURT = { gyneco: 'Gynéco', medgen: 'Médecine générale', psy: 'Psychiatrie', interne: 'Médecine interne', locomoteur: 'Os et chirurgie', sens: 'ORL, œil, peau', nephro: 'Néphro-uro' };
const nomService = id => NOM_COURT[id] || SVC[id].name;
const nbFr = n => n.toLocaleString('fr-FR');
const joursTxt = n => `${n} jour${n > 1 ? 's' : ''}`;

// Couleur du stéthoscope : choisie parmi celles des grades atteints, sinon celle du grade actuel.
function stethoActuel(e = maCarriere()) {
  const i = GRADE_INDEX(e.grade), k = settings.stetho;
  return Number.isInteger(k) && k >= 0 && k <= i ? k : i;
}
const GRADE_INDEX = g => Carriere.GRADES.indexOf(g);

// Station du jour : la même toute la journée, choisie parmi celles pas encore validées.
function stationDuJour() {
  const auj = Carriere.jour(Date.now()), m = store.get('stationJour', null);
  if (m && m.jour === auj && STATION_BY_ID[m.id]) return STATION_BY_ID[m.id];
  const reste = STATIONS.filter(s => !(progress[s.id] && progress[s.id].best >= Carriere.VALIDE)), l = reste.length ? reste : STATIONS;
  let h = 7; for (const ch of auj) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const s = l[h % l.length]; store.set('stationJour', { jour: auj, id: s.id }); return s;
}

// Bandeau de l'accueil
function carriereBandeau() {
  const e = maCarriere();
  return `<button class="car-strip" id="btn-carriere">
    <span class="car-ic" aria-hidden="true">${e.grade.ic}</span>
    <span class="car-mid"><span class="car-nom">${esc(e.grade.nom)} <small>niveau ${e.niveau}</small></span>
      <span class="car-bar"><i style="width:${e.pct}%"></i></span>
      <small>${nbFr(e.haut - e.xp)} XP avant le niveau ${e.niveau + 1}</small></span>
    <span class="car-serie ${e.serie.fait ? 'on' : ''}" title="${e.serie.fait ? 'Tu as joué aujourd’hui' : 'Pas encore joué aujourd’hui'}">🔥<b>${e.serie.n}</b></span></button>`;
}

function renderCarriere() {
  stopStation();
  const e = maCarriere(), jourS = stationDuJour(), faite = progress[jourS.id] && Carriere.jour(progress[jourS.id].date || 0) === Carriere.jour(Date.now());
  const gi = GRADE_INDEX(e.grade), st = stethoActuel(e), eclaires = e.services.filter(s => s.rang).length;
  const auj = Carriere.jour(Date.now()), J = new Set(joursJoues()), semaine = []; let j = auj;
  for (let i = 0; i < 7; i++) { semaine.unshift(j); j = Carriere.veille(j); }
  $app.innerHTML = `<div class="debrief carriere"><button class="btn ghost" id="home">← Retour à l'hôpital</button>
    <section class="car-carte">
      <div class="car-badge" style="--st:${Carriere.GRADES[st].steto[1]}"><span>${e.grade.ic}</span></div>
      <div class="car-infos"><h2>${esc(e.grade.nom)}</h2><p>Niveau ${e.niveau} · ${nbFr(e.xp)} XP</p>
        <div class="car-bar"><i style="width:${e.pct}%"></i></div>
        <p class="small">${nbFr(e.haut - e.xp)} XP avant le niveau ${e.niveau + 1}${e.suivant ? ` · prochain grade au niveau ${e.suivant.n} : ${esc(e.suivant.nom)}` : ' · dernier grade atteint'}</p></div>
    </section>
    <div class="car-duo">
      <section class="card"><h3>🔥 ${e.serie.n ? joursTxt(e.serie.n) + ' de suite' : 'Commence une série'}</h3>
        <div class="car-sem">${semaine.map(d => `<span class="${J.has(d) ? 'on' : ''} ${d === auj ? 'auj' : ''}"><i>${J.has(d) ? '✓' : ''}</i>${'DLMMJVS'[new Date(d + 'T12:00').getDay()]}</span>`).join('')}</div>
        <p class="small muted">${e.serie.fait ? 'C’est fait pour aujourd’hui.' : 'Une station terminée aujourd’hui suffit.'} Record : ${joursTxt(e.serie.record)}.</p></section>
      <section class="card"><h3>📅 Station du jour</h3><p><b>${SVC[jourS.service].icon} ${esc(jourS.sdd[0] ? sddLabel(jourS.sdd[0]) : jourS.short)}</b><br><span class="small muted">${DOMAINS[jourS.domain].icon} ${esc(DOMAINS[jourS.domain].label)} · ${LEVELS[jourS.level]}</span></p>
        <button class="btn ${faite ? '' : 'primary'}" id="car-jour">${faite ? 'Faite aujourd’hui ✓ Refaire' : 'Y aller'}</button></section>
    </div>
    <h3 class="car-titre">Ton hôpital <small class="muted">${eclaires}/${e.services.length} services éclairés</small></h3>
    <div class="batiment"><div class="toit"><span class="helip">H</span><span class="enseigne">HÔPITAL</span></div>
      <div class="etages">${e.services.map(s => `<button class="fen r${s.rang}" data-svc="${s.id}" style="--c:${SVC[s.id].color}" aria-label="${esc(SVC[s.id].name)} : ${Carriere.RANGS[s.rang].nom}, ${s.ok} stations validées sur ${s.total}">
        <span class="vitre"><span class="fic">${SVC[s.id].icon}</span>${s.rang ? `<span class="med">${Carriere.RANGS[s.rang].ic}</span>` : ''}</span>
        <span class="fnom">${esc(nomService(s.id))}</span><span class="fbar"><i style="width:${s.prochain ? Math.round(100 * s.ok / s.prochain) : 100}%"></i></span></button>`).join('')}
        <div class="hall"><span>🚪</span>Accueil</div></div><div class="sol"></div></div>
    <p class="small muted">Valide des stations (12/20 ou plus) pour éclairer un service, puis le passer en bronze, argent et or. Toutes les stations restent ouvertes, quel que soit ton niveau.</p>
    <h3 class="car-titre">Badges <small class="muted">${e.badges.filter(b => b.ok).length}/${e.badges.length}</small></h3>
    <div class="badges">${e.badges.map(b => `<div class="bdg ${b.ok ? 'ok' : ''}"><span class="bic">${b.ic}</span><b>${esc(b.nom)}</b><small>${esc(b.but)}</small>${b.ok ? '<small class="obt">Obtenu</small>' : `<small>${b.a}/${b.sur}</small>`}</div>`).join('')}</div>
    <h3 class="car-titre">Ton personnage</h3><p class="small muted">Son apparence, sa chambre de garde, ses qualités et son histoire.</p><p><button class="btn" id="car-perso">Voir mon personnage</button></p>
    <h3 class="car-titre">Ton stéthoscope</h3><p class="small muted">Chaque grade débloque une couleur, visible dans la chambre 3D.</p>
    <div class="stetos" role="group" aria-label="Couleur du stéthoscope">${Carriere.GRADES.map((g, i) => `<button data-st="${i}" ${i > gi ? 'disabled' : ''} class="${i === st ? 'on' : ''}" aria-pressed="${i === st}"><i style="background:${g.steto[1]}"></i><b>${g.steto[0]}</b><small>${i > gi ? '🔒 Niveau ' + g.n : i === st ? 'Choisi' : 'Débloqué'}</small></button>`).join('')}</div>
    <details class="info"><summary>Comment gagner de l’XP ?</summary><ul>
      <li>5 XP par point de ton meilleur score, 25 % de plus au niveau ECOS.</li><li>20 XP en plus quand la station est validée (12/20).</li>
      <li>Refaire une station rapporte 10 XP par reprise (5 fois au plus, si ton meilleur score est d’au moins 10/20), et tout ce que tu gagnes en améliorant ce score.</li>
      <li>Une garde rapporte aussi de l’XP : 5 par point de ta meilleure note (8 pour une garde longue), en plus de celle de chaque patient.</li><li>Tes anciens scores comptent déjà.</li></ul></details>
    <p><button class="btn danger" id="car-zero">Repartir de zéro</button></p></div>`;
  document.getElementById('home').onclick = () => renderHome();
  document.getElementById('car-perso').onclick = () => renderPerso();
  document.getElementById('car-zero').onclick = reinitialiser;
  document.getElementById('car-jour').onclick = () => renderBrief(jourS.id);
  $app.querySelectorAll('[data-svc]').forEach(b => b.onclick = () => ouvrirService(e.services.find(s => s.id === b.dataset.svc)));
  $app.querySelectorAll('[data-st]').forEach(b => b.onclick = () => { settings.stetho = +b.dataset.st; saveSettings(); const y = scrollY; renderCarriere(); window.scrollTo(0, y); });
  window.scrollTo(0, 0);
}

// Un service : où j'en suis, et trois stations pour avancer
function ouvrirService(s) {
  const todo = STATIONS.filter(x => x.service === s.id && !(progress[x.id] && progress[x.id].best >= Carriere.VALIDE));
  const l = todo.sort((a, b) => (a.level === 'ecos') - (b.level === 'ecos') || !progress[a.id] - !progress[b.id]).slice(0, 3);
  const r = Carriere.RANGS[s.rang], q = s.prochain ? s.prochain - s.ok : 0;
  openModal(`<h3>${SVC[s.id].icon} ${esc(SVC[s.id].name)}</h3><p><b>${r.ic} ${r.nom}</b> · ${s.ok}/${s.total} stations validées</p>
    <p class="small muted">${q ? `Encore ${q} station${q > 1 ? 's' : ''} à valider pour passer à « ${Carriere.RANGS[s.rang + 1].nom} ».` : 'Le plus haut rang est atteint.'}</p>
    <div class="stack">${l.map(x => `<button class="btn" data-go="${x.id}">${DOMAINS[x.domain].icon} ${esc(x.sdd[0] ? sddLabel(x.sdd[0]) : x.short)}</button>`).join('')}</div>
    <div class="row"><button class="btn primary" id="m-close">Fermer</button></div>`);
  document.getElementById('m-close').onclick = closeModal;
  $mbody.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { closeModal(); renderBrief(b.dataset.go); });
}

// Carte du débrief : ce que la station vient de rapporter
function carteGains(av, ap) {
  const g = Carriere.gains(av, ap), monte = g.niveau || g.grade;
  const de = monte ? 0 : av.pct;
  const lignes = [
    g.grade && `<li>${g.grade.ic} <b>Nouveau grade : ${esc(g.grade.nom)}</b><small>Stéthoscope « ${g.grade.steto[0]} » débloqué</small></li>`,
    ...g.services.map(s => `<li>${SVC[s.id].icon} <b>${esc(nomService(s.id))} : ${Carriere.RANGS[s.rang].nom} ${Carriere.RANGS[s.rang].ic}</b><small>${s.ok} stations validées</small></li>`),
    ...g.badges.map(b => `<li>${b.ic} <b>Badge « ${esc(b.nom)} »</b><small>${esc(b.but)}</small></li>`),
    ...gainsPerso(av, ap),
    g.serie && `<li>🔥 <b>${joursTxt(g.serie)} de suite</b><small>Reviens demain pour continuer</small></li>`,
  ].filter(Boolean);
  return `<div class="card gains ${monte ? 'monte' : ''}">${monte ? `<div class="confettis" aria-hidden="true">${Array.from({ length: 18 }, (_, i) => `<i style="--x:${(i * 53) % 100}%;--d:${(i % 6) * 0.12}s;--k:${['#ff6f59', '#f2b441', '#2bb3a3', '#7a6af0'][i % 4]}"></i>`).join('')}</div>` : ''}
    <div class="gains-top"><b class="gains-xp">${g.xp ? '+' + nbFr(g.xp) + ' XP' : 'Pas d’XP en plus'}</b><span>${monte ? `Niveau ${ap.niveau} atteint !` : `${esc(ap.grade.nom)} · niveau ${ap.niveau}`}</span></div>
    <div class="car-bar"><i style="--de:${de}%;width:${ap.pct}%"></i></div>
    <p class="small muted">${g.xp ? '' : 'Ton meilleur score reste celui d’avant. '}${nbFr(ap.haut - ap.xp)} XP avant le niveau ${ap.niveau + 1}</p>
    ${lignes.length ? `<ul>${lignes.join('')}</ul>` : ''}<button class="btn" id="voir-carriere">Voir ma carrière</button></div>`;
}
