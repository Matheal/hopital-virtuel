// Mon personnage : apparence, chambre de garde, qualités, relations et histoire (scènes dans js/histoire-cas.js, 3D dans js/perso3d.js).
// Les qualités sont recalculées depuis la progression ; seuls l'apparence, la décoration et les choix sont enregistrés. Rien ici ne change une note.
const Perso = (() => {
  const PEAUX = ['#f2c6a6', '#dfa781', '#c98f68', '#a06a45', '#7a4b30', '#4f2f20'];
  const CHEVEUX = ['#1f1815', '#4a3222', '#8a5a34', '#c98a3c', '#a63d22', '#b9b4ad', '#77716b', '#2f5fd0', '#c2447f'];
  const TENUES = [['Bleu canard', '#1f8a83'], ['Bleu ciel', '#6fa3c4'], ['Corail', '#e8705a'], ['Lilas', '#8a7bc0'], ['Vert sapin', '#2f6b4f'], ['Bleu nuit', '#27406b'], ['Sable', '#c2a67c'], ['Bordeaux', '#8a3049']];
  const COIFFURES = [['court', 'Court'], ['rase', 'Rasé'], ['carre', 'Carré'], ['long', 'Long'], ['chignon', 'Chignon'], ['queue', 'Queue de cheval'], ['boucle', 'Bouclé'], ['afro', 'Afro'], ['degarni', 'Dégarni'], ['voile', 'Foulard']];
  const MURS = [['Vert d’eau', '#bfe0d6'], ['Sable', '#eadcc3'], ['Bleu', '#bcd3ea'], ['Rose', '#f0cfcf'], ['Lilas', '#d6cdec'], ['Nuit', '#3d4c74']];
  const NEUF = { peau: 1, cheveux: 1, coiffure: 'court', tenue: 0, taille: 1, carrure: 1, lunettes: false, barbe: false };
  const vide = () => ({ look: { ...NEUF }, mur: 0, caches: [], faits: {}, maj: 0 });

  // ───────── Qualités ─────────
  const QUALITES = [['diag', '🧠', 'Diagnostic', 'stratégie, synthèse et images'], ['gestes', '🧤', 'Gestes', 'examen clinique, procédures et bloc'], ['sang', '🚨', 'Sang-froid', 'urgences, gardes et déchocage'], ['ecoute', '👂', 'Écoute', 'entretiens, annonces et éducation'], ['equipe', '🤝', 'Équipe', 'transmissions, semaines d’interne et maternité']];
  const PAR_DOMAINE = { strat_dx: 'diag', synthese: 'diag', iconographie: 'diag', pec: 'diag', examen: 'gestes', procedure: 'gestes', urgence: 'sang', interro: 'ecoute', annonce: 'ecoute', education: 'ecoute', interpro: 'equipe' };
  function classe(id) { // [qualité, poids]
    if (Hopital.estStage(id) || Maternite.estMat(id)) return ['equipe', 4];
    if (Imagerie.estImg(id)) return ['diag', 3];
    if (Mains.estMain(id)) return ['gestes', 3];
    if (Psy.estPsy(id)) return ['ecoute', 2];
    if (Cab.estCab(id)) return ['ecoute', /^cab~m\d~/.test(id) ? 4 : 1];
    if (AtelierECG.estEcg(id)) return id.includes('~pose~') ? ['gestes', 3] : ['diag', 3];
    if (Bloc.estBloc(id)) return ['gestes', 4];
    if (Rea.estRea(id) || Nuit.estNuit(id) || Dechoc.estDz(id) || Dechoc.estSm(id) || Garde.estGarde(id)) return ['sang', 3];
    const c = byId(id); if (!c) return null;
    return c.domain ? [PAR_DOMAINE[c.domain], 1] : ['diag', 0.5];
  }
  function qualites(prog, P) {
    const s = Object.fromEntries(QUALITES.map(q => [q[0], 0]));
    for (const id in prog) { const k = classe(id); if (k && k[0]) s[k[0]] += k[1] * Math.max(0, prog[id].best) / 20; }
    const b = {}; for (const [id, x] of Object.entries(P.faits)) { const sc = scene(id), q = sc && sc.c[x.c] && sc.c[x.c][3]; for (const k in q || {}) b[k] = (b[k] || 0) + q[k]; }
    return Object.fromEntries(QUALITES.map(([k]) => [k, Math.max(5, Math.min(100, Math.round(5 + 85 * (1 - Math.exp(-s[k] / 16)) + Math.max(-10, Math.min(10, (b[k] || 0) * 0.5)))))]));
  }

  // ───────── Histoire ─────────
  const scene = id => HISTOIRE.find(s => s.id === id), faitDe = P => id => (P.faits[id] ? P.faits[id].c : undefined);
  function relations(P) {
    const r = Object.fromEntries(Object.entries(HISTOIRE_GENS).map(([k, g]) => [k, g.base]));
    for (const [id, x] of Object.entries(P.faits)) { const s = scene(id), e = s && s.c[x.c] && s.c[x.c][2]; for (const k in e || {}) r[k] += e[k]; }
    for (const k in r) r[k] = Math.max(0, Math.min(100, r[k])); return r;
  }
  const LIENS = [[55, 'Précieuse'], [40, 'Solide'], [27, 'Bonne'], [12, 'Cordiale'], [0, 'Distante']], lien = n => LIENS.find(l => n >= l[0])[1];
  const rencontres = P => new Set(Object.keys(P.faits).flatMap(id => { const s = scene(id); return s ? [vaut(s.qui, P), ...lignes(s, P).map(l => l[0])] : []; }).filter(Boolean));
  const vaut = (x, P) => (typeof x === 'function' ? x(faitDe(P), relations(P)) : x);
  const lignes = (s, P) => vaut(s.l, P).map(([q, t]) => [q, vaut(t, P)]);
  const nFaits = P => Object.keys(P.faits).length;
  const permis = e => 3 + Math.floor((e.essais || 0) / 2); // trois scènes d'entrée, puis une toutes les deux parties terminées
  const rangGrade = e => Carriere.GRADES.indexOf(e.grade);
  const prete = (s, P, g, presse) => !P.faits[s.id] && HISTOIRE_CHAPITRES[s.ch].grade <= g && (!s.apres || (P.faits[s.apres[0]] && (presse || nFaits(P) - P.faits[s.apres[0]].n >= s.apres[1]))) && (!s.si || s.si(faitDe(P), relations(P), nFaits(P)));
  // Scènes prêtes ; s'il ne reste que des suites trop récentes, on n'attend plus (sinon l'histoire se bloquerait)
  const pretes = (e, P) => { const l = HISTOIRE.filter(s => prete(s, P, rangGrade(e))); return l.length ? l : HISTOIRE.filter(s => prete(s, P, rangGrade(e), true)); };
  const dispo = (e, P) => (nFaits(P) >= permis(e) ? [] : pretes(e, P));
  // Pourquoi rien n'attend : { stations: n } | { grade } | { fin }
  function attente(e, P) {
    if (dispo(e, P).length) return null;
    if (pretes(e, P).length) return { stations: (nFaits(P) + 1 - 3) * 2 - (e.essais || 0) };
    const g = HISTOIRE_CHAPITRES.find(c => c.grade > rangGrade(e)); return g ? { grade: Carriere.GRADES[g.grade] } : { fin: true };
  }
  const vecu = (P, n) => ({ ...P, faits: Object.fromEntries(Object.entries(P.faits).filter(([, x]) => x.n < n)) }); // où en était l'histoire avant la scène n
  const joue = (P, id, c) => { if (!P.faits[id]) P.faits[id] = { c, n: nFaits(P) + 1 }; return P; }; // n : combien de scènes jouées, celle-ci comprise

  // ───────── Objets de la chambre de garde ─────────
  const badge = (e, id) => e.badges.some(b => b.id === id && b.ok);
  const OBJETS = [
    ['lampe', 'Lampe de bureau', 'Déjà là', () => true], ['affiche', 'Planche d’anatomie', 'Déjà là', () => true],
    ['plante', 'Plante verte', 'Valider 10 stations', e => e.validees >= 10], ['tapis', 'Tapis rond', 'Atteindre le niveau 3', e => e.niveau >= 3],
    ['guirlande', 'Guirlande lumineuse', 'Jouer 3 jours de suite', e => badge(e, 'serie3')], ['radio', 'Poste de radio', 'Terminer une garde de nuit', e => e.nuits >= 1],
    ['coeur', 'Cœur anatomique', 'Terminer une prise en charge au déchocage', e => e.dz >= 1], ['calot', 'Calots sur leur patère', 'Terminer une intervention au bloc', e => e.blocs >= 1],
    ['nego', 'Vieux négatoscope', 'Terminer une vacation d’imagerie', e => e.imgs >= 1], ['peluche', 'Peluche', 'Terminer une garde à la maternité', e => e.mats >= 1],
    ['dessin', 'Dessins d’enfants', 'Valider 10 enfants de la chambre 3D', e => badge(e, 'enfants')], ['livres', 'Rangée de livres', 'Valider 50 stations', e => badge(e, 'cinquante')],
    ['trophee', 'Petite coupe', 'Avoir 18/20 à une station', e => badge(e, 'excellent')], ['velo', 'Vélo', 'Jouer 7 jours de suite', e => badge(e, 'serie7')],
    ['fauteuil', 'Fauteuil', 'Devenir interne', e => rangGrade(e) >= 2], ['cafetiere', 'Machine à café', 'Devenir interne senior', e => rangGrade(e) >= 3], ['diplome', 'Diplôme encadré', 'Devenir docteur·e junior', e => rangGrade(e) >= 4],
    ['tasse', 'Tasse d’Inès', 'Une relation solide avec Inès', (e, r) => r.ines >= 40], ['carte', 'Plan de Malik', 'Une bonne relation avec Malik', (e, r) => r.malik >= 27],
    ['montre', 'Montre de M. Petit', 'Compter pour M. Petit', (e, r) => r.arsene >= 30], ['boite', 'Boîte à musique', 'Dans l’histoire', (e, r, f) => f('lettre') !== undefined], ['steto', 'Stéthoscope doré', 'Dans l’histoire', (e, r, f) => f('depart') !== undefined],
  ].map(([id, nom, but, f]) => ({ id, nom, but, f }));
  const objets = (e, P) => { const r = relations(P), f = faitDe(P); return OBJETS.map(o => ({ ...o, ok: !!o.f(e, r, f) })); };

  // Apparence traduite en couleurs pour la 3D
  function modele(look, plus = {}) { const l = { ...NEUF, ...look }; return { ...l, peau: PEAUX[l.peau] || PEAUX[1], cheveux: CHEVEUX[l.cheveux] || CHEVEUX[1], tenue: (TENUES[l.tenue] || TENUES[0])[1], ...plus }; }
  const propre = P => { const v = vide(), q = P && typeof P === 'object' ? P : {}; return { ...v, ...q, look: { ...v.look, ...(q.look || {}) }, caches: Array.isArray(q.caches) ? q.caches : [], faits: q.faits && typeof q.faits === 'object' ? q.faits : {} }; };
  // Appareil + compte : l'apparence la plus récente, et l'histoire la plus avancée
  function fusion(a, b) { if (!b) return a; const R = b.maj > a.maj ? b : a; return propre({ ...R, faits: (nFaits(b) > nFaits(a) ? b : a).faits, maj: Math.max(a.maj, b.maj) }); }

  // Accueil des collègues selon la relation (hôpital vivant)
  function salut(qui, r, prenom, vus) {
    const p = prenom ? `, ${prenom}` : ''; if (!vus.has(qui)) return null; const n = r[qui];
    if (qui === 'camille') return n >= 40 ? `Ah, te voilà${p} ! Je t’ai gardé un café. On commence par qui ?` : n >= 27 ? `Bonjour${p}. La journée commence. Tu veux des nouvelles de quelqu’un ?` : n < 12 ? 'Bonjour. Fais vite, j’ai du monde.' : null;
    if (qui === 'morel') return n >= 40 ? `Entrez${p}. J’espérais votre avis, justement. De quel patient parle-t-on ?` : n < 8 ? 'Je vous écoute. Soyez précis.' : null;
    if (qui === 'dominique') return prenom || n >= 27 ? `Bonjour${p} ! Le bon badge, aujourd’hui ? Je peux t’aider ?` : null;
    return null;
  }
  return { PEAUX, CHEVEUX, TENUES, COIFFURES, MURS, QUALITES, OBJETS, vide, propre, fusion, qualites, relations, lien, rencontres, scene, vaut, lignes, nFaits, permis, prete, dispo, attente, vecu, joue, objets, modele, salut, rangGrade };
})();

// ───────── Écrans ─────────
let perso = Perso.vide(), persoOnglet = 'histoire', vuePerso = null;
const chargePerso = () => { perso = Perso.propre(store.get('perso', null)); };
let envoiPerso = 0;
function sauvePerso() {
  perso.maj = Date.now(); store.set('perso', perso);
  clearTimeout(envoiPerso); if (Cloud.loggedIn) envoiPerso = setTimeout(() => Cloud.savePerso(perso).catch(() => {}), 1500); // sinon renvoyé à la prochaine ouverture
}
async function syncPerso() {
  const loin = await Cloud.lirePerso(), avant = JSON.stringify(perso); perso = Perso.fusion(perso, loin ? Perso.propre(loin) : null);
  if (JSON.stringify(perso) !== avant) store.set('perso', perso);
  if (perso.maj && (!loin || loin.maj !== perso.maj || Object.keys(loin.faits || {}).length !== Perso.nFaits(perso))) await Cloud.savePerso(perso);
}
const prenomPerso = () => store.get('prenom', '');
const monModele = (e = maCarriere()) => Perso.modele(perso.look, { blouse: true, steto: Carriere.GRADES[stethoActuel(e)].steto[1], rang: Perso.rangGrade(e) });
const salutPerso = qui => Perso.salut({ infirmier: 'camille', senior: 'morel', accueil: 'dominique' }[qui], Perso.relations(perso), prenomPerso(), Perso.rencontres(perso));
const objetsVisibles = e => Perso.objets(e, perso).filter(o => o.ok && !perso.caches.includes(o.id)).map(o => o.id);

// Bandeau de l'accueil
function persoBandeau() {
  const n = Perso.dispo(maCarriere(), perso).length;
  return `<button class="banner room-banner" id="btn-perso">🧑‍⚕️ <b>${perso.maj ? 'Mon personnage.' : 'Crée ton personnage.'}</b> ${n ? (Perso.nFaits(perso) ? 'Quelqu’un veut te parler' : 'Ton premier jour à l’hôpital commence') : 'Ta chambre de garde, tes collègues et ton histoire'} →</button>`;
}
function quitteVuePerso() { if (vuePerso) { vuePerso.dispose(); vuePerso = null; } Voice.hush(); }

function renderPerso(onglet = persoOnglet) {
  stopStation(); quitteVuePerso(); persoOnglet = onglet;
  const e = maCarriere(), tabs = [['histoire', 'Histoire'], ['look', 'Apparence'], ['chambre', 'Chambre'], ['moi', 'Qualités']];
  $app.innerHTML = `<div class="debrief perso"><button class="btn ghost" id="home">← Retour à l'hôpital</button>
    <div class="ps-grille"><section class="ps-scene"><div class="ps-toile" role="img" aria-label="Ton personnage dans sa chambre de garde"></div>
      <div class="ps-nom"><b>${esc(prenomPerso() || 'Ta chambre de garde')}</b><span>${e.grade.ic} ${esc(e.grade.nom)} · niveau ${e.niveau}</span></div></section>
      <div class="ps-cote"><div class="seg ps-tabs" role="tablist">${tabs.map(([k, n]) => `<button role="tab" data-tab="${k}" class="${k === onglet ? 'on' : ''}" aria-selected="${k === onglet}">${n}</button>`).join('')}</div><div class="ps-corps"></div></div></div></div>`;
  document.getElementById('home').onclick = () => { quitteVuePerso(); renderHome(); };
  const $t = $app.querySelector('.ps-toile');
  vuePerso = window.Perso3D ? window.Perso3D.mount($t, { mode: 'chambre', moi: monModele(e), objets: objetsVisibles(e), mur: Perso.MURS[perso.mur][1] }) : null;
  if (!vuePerso) $t.innerHTML = '<p class="muted">La 3D n’est pas disponible sur cet appareil. Le reste fonctionne.</p>';
  $app.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { persoOnglet = b.dataset.tab; $app.querySelectorAll('[data-tab]').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', x === b); }); corpsPerso(); });
  corpsPerso(); window.scrollTo(0, 0);
}
function corpsPerso() {
  const $c = $app.querySelector('.ps-corps'); if (!$c) return;
  if (vuePerso) vuePerso.vue(persoOnglet === 'look' ? 'portrait' : persoOnglet === 'chambre' ? 'chambre' : 'moi');
  ({ histoire: ongletHistoire, look: ongletLook, chambre: ongletChambre, moi: ongletMoi })[persoOnglet]($c);
}
const carteGens = (k, r) => { const g = HISTOIRE_GENS[k]; return `<li><b>${esc(g.nom)}</b><small>${esc(g.role)}</small><span class="ps-lien l${['Distante', 'Cordiale', 'Bonne', 'Solide', 'Précieuse'].indexOf(Perso.lien(r[k]))}">${Perso.lien(r[k])}</span></li>`; };
function ongletHistoire($c) {
  const e = maCarriere(), l = Perso.dispo(e, perso).slice(0, 2), a = Perso.attente(e, perso), r = Perso.relations(perso), vus = Perso.rencontres(perso), faits = Object.entries(perso.faits).sort((x, y) => y[1].n - x[1].n).filter(([id]) => Perso.scene(id));
  $c.innerHTML = `${l.map(s => { const q = Perso.vaut(s.qui, perso); return `<button class="card ps-suite" data-sc="${s.id}"><small>${esc(HISTOIRE_CHAPITRES[s.ch].nom)}</small><b>${esc(Perso.vaut(s.t, perso))}</b><span>${vus.has(q) ? 'Avec ' + esc(HISTOIRE_GENS[q].nom) : 'Une nouvelle rencontre'} →</span></button>`; }).join('')}
    ${a ? `<div class="card"><b>${a.fin ? 'Tu as vécu toute l’histoire écrite pour l’instant.' : 'La vie suit son cours.'}</b><p class="muted">${a.stations ? `Termine encore ${a.stations} station${a.stations > 1 ? 's' : ''} ou partie${a.stations > 1 ? 's' : ''}, et quelqu’un viendra te voir.` : a.grade ? `La suite commence quand tu deviens ${esc(a.grade.nom.toLowerCase())} (niveau ${a.grade.n}).` : 'Tes choix restent dans ton carnet.'}</p></div>` : ''}
    ${vus.size ? `<h3>Les gens de l’hôpital</h3><ul class="ps-gens">${Object.keys(HISTOIRE_GENS).filter(k => vus.has(k)).map(k => carteGens(k, r)).join('')}</ul>` : ''}
    ${faits.length ? `<details class="info"><summary>Ton carnet (${faits.length} moment${faits.length > 1 ? 's' : ''})</summary>${faits.map(([id, x]) => { const s = Perso.scene(id), c = s.c[x.c], P = Perso.vecu(perso, x.n); return `<p><b>${esc(Perso.vaut(s.t, P))}</b><br>${esc(c[0])}<br><span class="muted">${esc(Perso.vaut(c[1], P))}</span></p>`; }).join('')}</details>` : ''}
    <p class="small muted">Tes choix changent tes relations et reviennent plus tard. Ils ne changent jamais tes notes. Histoire inventée, écrite par une IA.</p>`;
  $c.querySelectorAll('[data-sc]').forEach(b => b.onclick = () => renderScene(b.dataset.sc));
}
function ongletLook($c) {
  const L = perso.look, past = (k, l) => `<div class="ps-past">${l.map((x, i) => `<button data-k="${k}" data-v="${i}" aria-pressed="${L[k] === i}" aria-label="${k === 'tenue' ? esc(x[0]) : (k === 'peau' ? 'Peau ' : 'Cheveux ') + (i + 1)}" style="--k:${k === 'tenue' ? x[1] : x}"></button>`).join('')}</div>`;
  const puces = (k, l) => `<div class="ps-puces">${l.map(([v, n]) => `<button class="chip ${L[k] === v ? 'on' : ''}" data-k="${k}" data-v='${JSON.stringify(v)}' aria-pressed="${L[k] === v}">${n}</button>`).join('')}</div>`;
  $c.innerHTML = `<label class="ps-prenom" for="ps-prenom"><b>Comment t’appelle-t-on ?</b><input id="ps-prenom" maxlength="20" autocomplete="off" value="${esc(prenomPerso())}" placeholder="Prénom ou surnom"><small class="muted">Reste sur cet appareil, jamais envoyé.</small></label>
    <h4>Peau</h4>${past('peau', Perso.PEAUX)}<h4>Coiffure</h4>${puces('coiffure', Perso.COIFFURES)}<h4>${L.coiffure === 'voile' ? 'Foulard' : 'Cheveux'}</h4>${past('cheveux', Perso.CHEVEUX)}
    <h4>Pyjama</h4>${past('tenue', Perso.TENUES)}<h4>Taille</h4>${puces('taille', [[0, 'Petite'], [1, 'Moyenne'], [2, 'Grande']])}<h4>Carrure</h4>${puces('carrure', [[0, 'Fine'], [1, 'Moyenne'], [2, 'Large']])}
    <h4>Détails</h4>${puces('lunettes', [[true, 'Lunettes'], [false, 'Sans']])}${puces('barbe', [[true, 'Barbe'], [false, 'Sans']])}
    <p class="small muted">Ta blouse, tes poches et ton badge changent avec ton grade. La couleur du stéthoscope se choisit dans ta carrière.</p>`;
  $c.querySelector('#ps-prenom').onchange = ev => { store.set('prenom', ev.target.value.trim().slice(0, 20)); $app.querySelector('.ps-nom b').textContent = prenomPerso() || 'Ta chambre de garde'; };
  $c.querySelectorAll('[data-k]').forEach(b => b.onclick = () => {
    const k = b.dataset.k; perso.look[k] = JSON.parse(b.dataset.v); sauvePerso(); if (vuePerso) vuePerso.moi(monModele());
    $c.querySelectorAll(`[data-k="${k}"]`).forEach(x => { x.classList.toggle('on', x === b && x.classList.contains('chip')); x.setAttribute('aria-pressed', x === b); });
  });
}
function ongletChambre($c) {
  const e = maCarriere(), l = Perso.objets(e, perso), n = l.filter(o => o.ok).length;
  $c.innerHTML = `<h4>Couleur des murs</h4><div class="ps-past">${Perso.MURS.map((m, i) => `<button data-mur="${i}" aria-label="${m[0]}" aria-pressed="${perso.mur === i}" style="--k:${m[1]}"></button>`).join('')}</div>
    <h4>Objets <small class="muted">${n}/${l.length}</small></h4><ul class="ps-objets">${[...l].sort((a, b) => b.ok - a.ok).map(o => o.ok ? `<li><button data-o="${o.id}" aria-pressed="${!perso.caches.includes(o.id)}"><b>${esc(o.nom)}</b><small></small></button></li>` : `<li class="non"><b>🔒 ${esc(o.nom)}</b><small>${esc(o.but)}</small></li>`).join('')}</ul>`;
  const dit = b => { b.querySelector('small').textContent = b.getAttribute('aria-pressed') === 'true' ? 'Dans la chambre' : 'Rangé'; };
  $c.querySelectorAll('[data-o]').forEach(b => { dit(b); b.onclick = () => { const id = b.dataset.o, c = perso.caches; c.includes(id) ? c.splice(c.indexOf(id), 1) : c.push(id); b.setAttribute('aria-pressed', !c.includes(id)); dit(b); sauvePerso(); if (vuePerso) vuePerso.objets(objetsVisibles(e)); }; });
  $c.querySelectorAll('[data-mur]').forEach(b => b.onclick = () => { perso.mur = +b.dataset.mur; sauvePerso(); $c.querySelectorAll('[data-mur]').forEach(x => x.setAttribute('aria-pressed', x === b)); if (vuePerso) vuePerso.mur(Perso.MURS[perso.mur][1]); });
}
function ongletMoi($c) {
  const e = maCarriere(), q = Perso.qualites(progress, perso);
  $c.innerHTML = `<ul class="ps-qual">${Perso.QUALITES.map(([k, ic, n, d]) => `<li><span>${ic} <b>${n}</b></span><b>${q[k]}</b><div class="car-bar"><i style="width:${q[k]}%"></i></div><small class="muted">Monte avec : ${d}</small></li>`).join('')}</ul>
    <p class="small muted">Tes qualités viennent de tes meilleures notes, et un peu de tes choix dans l’histoire.</p><button class="btn" id="ps-car">Voir ma carrière</button>`;
  $c.querySelector('#ps-car').onclick = () => { quitteVuePerso(); renderCarriere(); };
}

// Une scène : les répliques une à une, puis un choix, puis ce qui en découle
function renderScene(id) {
  stopStation(); quitteVuePerso();
  const s = Perso.scene(id), e = maCarriere(); if (!s || perso.faits[id] || !Perso.dispo(e, perso).some(x => x.id === id)) return renderPerso('histoire');
  const qui = Perso.vaut(s.qui, perso), G = HISTOIRE_GENS[qui], L = Perso.lignes(s, perso); let i = -1;
  $app.innerHTML = `<div class="ps-film"><div class="ps-toile" role="img" aria-label="Toi et ${esc(G.nom)}"></div>
    <header><button class="btn" id="ps-stop" aria-label="Quitter la scène">✕</button><div><b>${esc(Perso.vaut(s.t, perso))}</b><small>${esc(HISTOIRE_CHAPITRES[s.ch].nom)}</small></div></header>
    <section class="ps-dit"><div class="ps-mots" aria-live="polite" aria-atomic="true"><b class="ps-qui"></b><p></p></div><div class="ps-choix"></div></section></div>`;
  const $q = $app.querySelector('.ps-qui'), $p = $app.querySelector('.ps-mots p'), $m = $app.querySelector('.ps-mots'), $x = $app.querySelector('.ps-choix');
  vuePerso = window.Perso3D ? window.Perso3D.mount($app.querySelector('.ps-toile'), { mode: 'scene', lieu: Perso.vaut(s.lieu, perso), moi: monModele(e), autre: Perso.modele(G.look, { steto: G.look.blouse ? '#22303a' : null, rang: qui === 'morel' ? 5 : 0, civil: G.look.civil, blouse: !!G.look.blouse }) }) : null;
  const sort = () => { quitteVuePerso(); renderPerso('histoire'); };
  const montre = (q, t) => {
    $m.classList.toggle('recit', !q); $q.textContent = q ? HISTOIRE_GENS[q].nom : ''; $p.textContent = t; Voice.hush();
    if (vuePerso) vuePerso.parle(q ? Math.min(7000, 500 + t.length * 55) : 0); if (q && settings.tts) Voice.speak(t, HISTOIRE_GENS[q].voix);
  };
  const bouton = (txt, fn, cl = 'primary') => { const b = document.createElement('button'); b.className = 'btn ' + cl; b.textContent = txt; b.onclick = fn; $x.append(b); return b; };
  const suite = () => {
    i++; montre(...L[i]); $x.textContent = '';
    if (i < L.length - 1) return void bouton('Suite', suite).focus();
    s.c.forEach((c, k) => bouton(c[0], () => choisit(k), 'ps-rep'));
  };
  const choisit = k => {
    const c = s.c[k], avant = Perso.relations(perso), obj = new Set(Perso.objets(e, perso).filter(o => o.ok).map(o => o.id)), txt = Perso.vaut(c[1], perso); // la suite se lit avec les relations d'avant le choix
    Perso.joue(perso, id, k); sauvePerso(); const ap = Perso.relations(perso);
    montre('', txt); $x.textContent = ''; if (vuePerso) vuePerso.reagit((c[2][qui] || 0));
    const n = [...Object.keys(HISTOIRE_GENS).filter(g => ap[g] !== avant[g]).map(g => `${HISTOIRE_GENS[g].nom} ${ap[g] - avant[g] >= 8 ? 's’en souviendra' : ap[g] > avant[g] ? 'a apprécié' : 'a remarqué'}`), ...Perso.objets(e, perso).filter(o => o.ok && !obj.has(o.id)).map(o => `Nouvel objet : ${o.nom}`)];
    if (n.length) { const d = document.createElement('p'); d.className = 'ps-trace'; d.textContent = n.join(' · '); $x.append(d); }
    bouton('Continuer', sort).focus();
  };
  document.getElementById('ps-stop').onclick = sort; suite(); window.scrollTo(0, 0);
}
// Ce qu'une partie a débloqué, pour la carte du débrief
function gainsPerso(av, ap) {
  const eu = new Set(Perso.objets(av, perso).filter(o => o.ok).map(o => o.id)), l = Perso.objets(ap, perso).filter(o => o.ok && !eu.has(o.id)).map(o => `<li>🎁 <b>${esc(o.nom)}</b><small>Dans ta chambre de garde</small></li>`);
  if (!Perso.dispo(av, perso).length && Perso.dispo(ap, perso).length) l.push('<li>💬 <b>Quelqu’un veut te parler</b><small>La suite de ton histoire est prête</small></li>');
  return l;
}
