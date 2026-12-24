// L'accueil : le hall de l'hôpital. Ton personnage d'abord, un bouton « Reprendre », puis quatre portes (stations, urgences, services, ateliers).
// Le décor 3D (js/hall3d.js, monté par js/perso3d.js) arrive après le reste ; sur téléphone il ne s'affiche que si on le demande. Les stations ECOS ont leur propre page.
const Accueil = (() => {
  // Les parties en cours : [identifiant, où on en est]
  function enCours() {
    const fini = 'Ton bilan t’attend', l = [];
    if (stage) l.push(['hopital', stage.fini ? fini : 'Tu en es à ' + HOPITAL.jourDe(stage.jour)]); if (garde) l.push(['garde', 'Des patients t’attendent']); if (nuitG) l.push(['nuit', nuitG.clos ? fini : objectifN(nuitG)]);
    if (dechoc) l.push(['dz', dechoc.clos ? fini : 'Ton patient t’attend']); if (samu) l.push(['sm', samu.clos ? fini : objectifSm(samu)]); if (maternite) l.push(['mat', maternite.clos ? fini : objectifM(maternite)]); if (reaG) l.push(['rea', reaG.clos ? fini : objectifR(reaG)]);
    if (bloc) l.push(['bloc', BLOC_CAS[bloc.op].t]); if (imagerie) l.push(['img', objectifI(imagerie)]); if (cabS) l.push(['cab', objectifCab()]); if (psyS) l.push(['psy', objectifPsy()]); if (atel) l.push(['ecg', atel.clos ? fini : objectifA()]); if (mainsS) l.push(['mains', mainsS.clos ? fini : objectifG()]);
    return l;
  }
  // [identifiant, icône, nom, description, où aller]
  const portes = () => [
    { id: 'stations', ic: '🩺', t: 'Stations ECOS', l: [
      ['st', '📚', 'Toutes les stations', `${STATIONS.length} stations de 8 minutes, ${CASES.length} patients`, () => renderStations()], ['hasard', '🎲', 'Au hasard', 'Une station que tu n’as pas encore faite', () => hasard()],
      ...(settings.p3d && settings.room ? [['room', '🛏️', 'Chambres 3D', `${Object.keys(ROOMS).length} patients à examiner toi-même`, () => renderChambres()]] : []), ['sdd', '📋', 'Les 356 situations', 'La liste officielle, avec ce que tu as déjà vu', () => { retourStations = false; renderSddList(); }]] },
    { id: 'urgences', ic: '🚑', t: 'Urgences', l: [
      ['garde', '🌙', 'Mode garde', 'Plusieurs patients : qui vois-tu en premier ?', () => renderGarde()], ['nuit', '📟', 'Garde de nuit', 'Quatre étages, et c’est toi qu’on appelle', () => renderNuitAccueil()],
      ['dz', '🚨', 'Déchocage', 'Un patient en danger, tes ordres en temps réel', () => renderDechocAccueil()], ['sm', '🚑', 'SAMU', 'De l’appel au transport', () => renderSamuAccueil()]] },
    { id: 'services', ic: '🏥', t: 'Services', l: [
      ['hopital', '🗓️', 'Semaine d’interne', 'Six patients suivis du lundi au vendredi', () => renderHopital()], ['mat', '🤰', 'Maternité', 'Tracés, naissance, nouveau-né', () => renderMaterniteAccueil()], ['rea', '🫁', 'Réanimation', 'Quatre patients pendant vingt-quatre heures', () => renderReaAccueil()],
      ['bloc', '😷', 'Bloc opératoire', 'Du vestiaire à la salle de réveil', () => renderBlocAccueil()], ['img', '🩻', 'Imagerie', 'De vrais clichés à lire et à conclure', () => renderImagerieAccueil()], ['psy', '🪑', 'Psychiatrie', 'Tes mots et tes silences comptent', () => renderPsyAccueil()], ['cab', '🏡', 'Cabinet', 'Médecine générale, tes patients reviennent', () => renderCabAccueil()]] },
    { id: 'ateliers', ic: '🧰', t: 'Ateliers', l: [
      ['ecg', '📈', 'ECG', 'Tracés, électrodes, cœur à dérégler', () => renderAtelier()], ['mains', '🧤', 'Gestes', 'Voie veineuse, suture, ponctions…', () => renderMains()], ['ecoute', '🎧', 'Auscultation', 'Chaque souffle, avec sa définition', () => renderEcoute()]] },
  ];
  function hasard() { const l = stationPool(), neuf = l.filter(s => !progress[s.id]), p = neuf.length ? neuf : l; if (p.length) renderBrief(p[Math.floor(Math.random() * p.length)].id); else toast('Aucune station pour ce filtre.'); }
  const va = (id, fn) => { store.set('hallDernier', id); fn(); };
  // Ce que propose le gros bouton : la dernière partie ouverte, sinon une autre partie en cours, sinon la station du jour
  function reprise() {
    const l = enCours(), d = store.get('hallDernier', null), x = l.find(q => q[0] === d) || l[0];
    if (x) { const it = portes().flatMap(p => p.l).find(q => q[0] === x[0]); return { t: 'Reprendre : ' + a1Acc(it[2]), d: x[1], fn: () => va(it[0], it[4]) }; }
    const s = stationDuJour(); return { t: 'Station du jour', d: `${s.short}, 8 minutes`, fn: () => renderBrief(s.id) };
  }
  const a1Acc = s => /^(SAMU|ECG)$/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1);
  return { enCours, portes, reprise, hasard, va };
})();

let vueHall = null, porteHall = null, retourStations = false, posStations = 0;
const petitEcran = () => innerWidth < 760;
const hallEn3d = v => { const k = petitEcran() ? 'hall3dTel' : 'hall3d'; if (v !== undefined) store.set(k, v); return store.get(k, !petitEcran()); };
const peutHall = () => !!(window.Perso3D && window.Perso3D.supported());
// Le même hall, dessiné à plat : visible pendant que la 3D arrive, ou si elle n'est pas disponible
const HALL_PLAT = `<svg viewBox="0 0 1200 460" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><rect width="1200" height="460" fill="var(--h-mur)"/><path d="M0 460L110 330H1090L1200 460Z" fill="var(--h-sol)"/><rect x="110" y="292" width="980" height="38" fill="var(--h-bas)"/>
  ${[190, 370, 710, 890].map(x => `<rect x="${x}" y="112" width="120" height="218" rx="6" fill="var(--h-bois)"/><rect x="${x + 9}" y="122" width="48" height="208" fill="var(--h-jour)"/><rect x="${x + 63}" y="122" width="48" height="208" fill="var(--h-jour)"/><rect x="${x - 6}" y="74" width="132" height="28" rx="8" fill="var(--teal)"/>`).join('')}
  <rect x="535" y="268" width="130" height="72" rx="10" fill="var(--h-bois)"/><rect x="526" y="260" width="148" height="13" rx="5" fill="var(--h-bas)"/></svg>`;

function renderHome(garder) {
  stopStation(); retourStations = false; const e = maCarriere(), cours = Accueil.enCours(), portes = Accueil.portes(), r = Accueil.reprise(), actifs = new Set(cours.map(x => x[0])), appel = Perso.dispo(e, perso).length, prenom = prenomPerso(), en3d = hallEn3d() && settings.p3d, $ = id => document.getElementById(id);
  if (!portes.some(p => p.id === porteHall)) porteHall = (portes.find(p => p.l.some(x => x[0] === store.get('hallDernier', ''))) || portes.find(p => p.l.some(x => actifs.has(x[0]))) || portes[0]).id;
  $app.innerHTML = `<div class="home acc">
    <section class="acc-hall${en3d ? '' : ' leger'}">
      <div class="acc-decor">${HALL_PLAT}</div><div class="acc-3d" id="acc-3d"></div>
      <header class="topbar"><div class="brand"><div class="brand-logo" aria-hidden="true">+</div><div><h1>Hôpital Virtuel</h1></div></div>
        <div class="top-actions"><button class="btn" id="btn-cherche" title="Chercher une station" aria-label="Chercher une station">🔎<span class="hide-mobile"> Chercher</span></button>${accountButtons()}
          <button class="btn" id="btn-theme" title="Changer de thème" aria-label="Changer de thème">${THEME_ICON[theme]}</button><button class="btn" id="btn-settings" title="Réglages" aria-label="Réglages">⚙️</button></div></header>
      <div class="acc-bas"><div class="acc-moi">
          <button id="btn-carriere" aria-label="Ma carrière : ${esc(e.grade.nom)}, niveau ${e.niveau}"><span class="acc-av" aria-hidden="true">${e.grade.ic}</span><span class="acc-id"><b>${esc(prenom || e.grade.nom)}</b><small>${prenom ? esc(e.grade.nom) + ', niveau' : 'Niveau'} ${e.niveau}</small></span><span class="acc-serie ${e.serie.fait ? 'on' : ''}" title="${e.serie.fait ? 'Tu as joué aujourd’hui' : 'Pas encore joué aujourd’hui'}">🔥 ${e.serie.n}</span><span class="acc-bar"><i style="width:${e.pct}%"></i></span><small>${nbFr(e.haut - e.xp)} XP avant le niveau ${e.niveau + 1}</small></button>
          <button class="btn small" id="btn-perso">${perso.maj ? 'Mon personnage' : 'Créer mon personnage'}${appel ? '<i class="acc-pt" title="Quelqu’un veut te parler"></i>' : ''}</button></div>
        <button class="btn primary acc-go" id="acc-go"><span aria-hidden="true">▶</span><span><b>${esc(r.t)}</b><small>${esc(r.d)}</small></span></button></div>
    </section>
    <main class="wrap">
      ${Cloud.loggedIn && !Cloud.profile ? '<button class="banner" id="btn-pseudo">👤 Choisis ton pseudo pour apparaître dans le classement de tes amis →</button>' : ''}
      <div class="acc-portes" role="tablist" aria-label="Où veux-tu aller ?">${portes.map(p => `<button role="tab" id="porte-${p.id}" data-porte="${p.id}" aria-controls="acc-pan"><span class="acc-ic" aria-hidden="true">${p.ic}</span><b>${p.t}</b>${p.l.some(x => actifs.has(x[0])) ? '<i class="acc-pt" title="Partie en cours"></i>' : ''}</button>`).join('')}</div>
      <div class="acc-pan" id="acc-pan" role="tabpanel"></div>
      <div class="acc-pied"><button class="btn small" id="acc-mode"></button><p class="small muted">Cas écrits par une IA à partir des référentiels, sans relecture par un médecin. Tes cours et les recommandations officielles font foi.</p></div>
    </main></div>`;
  const carte = (x, id) => { const c = cours.find(q => q[0] === x[0]); return `<button class="acc-it${c ? ' cours' : ''}" ${id}><span class="acc-ic" aria-hidden="true">${x[1]}</span><span><b>${x[2]}</b><small>${c ? `<em>En cours</em> ${esc(c[1])}` : x[3]}</small></span></button>`; };
  // Une porte du décor 3D : le personnage y va, elle s'ouvre, puis on choisit où entrer
  let entre = 0; const franchit = i => {
    const p = portes[i]; ouvre(p.id); clearTimeout(entre); entre = setTimeout(() => {
      if (!$('acc-3d') || !$modal.hidden) return; openModal(`<h3>${p.ic} ${p.t}</h3><div class="acc-pan acc-choix">${p.l.map((x, k) => carte(x, `data-va="${k}"`)).join('')}</div><div class="row"><button class="btn" id="m-close">Fermer</button></div>`);
      $('m-close').onclick = closeModal; $mbody.querySelectorAll('[data-va]').forEach(b => b.onclick = () => { const x = p.l[+b.dataset.va]; closeModal(); Accueil.va(x[0], x[4]); });
    }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 650);
  };
  const ouvre = id => {
    porteHall = id; const p = portes.find(x => x.id === id); $app.querySelectorAll('[data-porte]').forEach(b => { const on = b.dataset.porte === id; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; });
    $('acc-pan').setAttribute('aria-labelledby', 'porte-' + id); $('acc-pan').innerHTML = p.l.map(x => carte(x, `id="btn-${x[0]}"`)).join('');
    p.l.forEach(x => { $('btn-' + x[0]).onclick = () => Accueil.va(x[0], x[4]); }); if (vueHall) vueHall.choisit(portes.indexOf(p));
  };
  $app.querySelectorAll('[data-porte]').forEach((b, i, l) => { b.onclick = () => ouvre(b.dataset.porte); b.onkeydown = k => { const d = { ArrowRight: 1, ArrowLeft: -1 }[k.key]; if (d) { k.preventDefault(); const q = l[(i + d + l.length) % l.length]; ouvre(q.dataset.porte); q.focus(); } }; });
  $('btn-carriere').onclick = renderCarriere; $('btn-perso').onclick = () => renderPerso('histoire'); $('acc-go').onclick = r.fn; $('btn-cherche').onclick = () => renderStations(true); $('btn-settings').onclick = openSettings;
  $('btn-theme').onclick = () => { setTheme(THEME_NEXT[theme]); toast(THEME_LABEL[theme]); renderHome(true); }; wireAccountButtons();
  const monte = () => {
    if (vueHall || !$('acc-3d')) return; const $m = $('acc-mode'); $m.hidden = !peutHall() || !settings.p3d; $m.textContent = en3d ? '📋 Sans la 3D' : '🚶 Entrer dans le hall en 3D'; $m.onclick = () => { hallEn3d(!en3d); renderHome(); };
    if (en3d && peutHall()) vueHall = window.Perso3D.mount($('acc-3d'), { mode: 'hall', moi: monModele(e), autre: Perso.modele(HISTOIRE_GENS.dominique.look, { civil: true, blouse: false }), passant: Perso.modele(HISTOIRE_GENS.malik.look, { blouse: false, rang: 4 }), nuit: estSombre(), portes: portes.map(p => [p.t, p.l.some(x => actifs.has(x[0]))]), on: { porte: franchit, moi: () => renderPerso('histoire') } });
    if (vueHall) { document.querySelector('.acc-hall').classList.add('pret'); vueHall.choisit(portes.findIndex(p => p.id === porteHall)); } else if (en3d && !petitEcran()) document.querySelector('.acc-hall').classList.add('sans');
  };
  vueHall = null; ouvre(porteHall); if (window.Perso3D || document.readyState === 'complete') monte(); else { $('acc-mode').hidden = true; addEventListener('load', monte, { once: true }); }
  if (garder !== true) window.scrollTo(0, 0);
}

// ───────── La page des stations ECOS : recherche, filtres, services ─────────
const retourAccueil = () => { if (!retourStations) return renderHome(); const y = posStations; renderStations(); window.scrollTo(0, y); };
function renderStations(chercher) {
  stopStation(); retourStations = true; const faites = STATIONS.filter(s => progress[s.id]), moy = faites.length ? (faites.reduce((s, q) => s + progress[q.id].best, 0) / faites.length).toFixed(1).replace('.', ',') : '–', vues = new Set(faites.flatMap(s => s.sdd)).size, $ = id => document.getElementById(id);
  $app.innerHTML = `<div class="home st-page"><main class="wrap"><button class="btn ghost" id="home">← Retour à l'hôpital</button>
      <div class="st-tete"><div><h2>🩺 Stations ECOS</h2><p class="muted">Chaque station part d’une situation de départ et évalue un domaine, en 8 minutes, comme à l’ECOS national.</p></div>
        <dl class="st-nb"><div><dt>stations faites</dt><dd>${faites.length}<small>/${STATIONS.length}</small></dd></div><div><dt>moyenne</dt><dd>${moy}<small>/20</small></dd></div><div><dt>situations vues</dt><dd>${vues}<small>/356</small></dd></div></dl></div>
      <label class="search" for="sdd-q"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
        <input id="sdd-q" type="search" placeholder="Une situation : 161, douleur thoracique…" value="${esc(sddQuery)}" autocomplete="off" enterkeyhint="search"><button class="btn primary" id="btn-random" type="button">🎲<span class="hide-mobile"> Au hasard</span></button></label>
      <div class="toolbar">${[['all', 'Tous niveaux'], ['debutant', 'Débutant'], ['ecos', 'Niveau ECOS']].map(([k, l]) => `<button class="chip ${filter === k ? 'on' : ''}" data-filter="${k}">${l}</button>`).join('')}<span class="spacer"></span><button class="btn" id="btn-sdd">📋 Les 356 SDD</button></div>
      <div class="domains" role="group" aria-label="Domaine de compétence"><button class="dom ${domFilter === 'all' ? 'on' : ''}" data-dom="all"><b>Tous les domaines</b><span>${STATIONS.length}</span></button>
        ${Object.entries(DOMAINS).map(([k, d]) => { const n = STATIONS.filter(s => s.domain === k).length; return `<button class="dom ${domFilter === k ? 'on' : ''}" data-dom="${k}" ${n ? '' : 'disabled title="Bientôt"'}><b>${d.icon} ${esc(d.short)}</b><span>${n || 'bientôt'}</span></button>`; }).join('')}</div>
      <div id="home-main"></div>
      <details class="info">
        <summary>Comment ça marche ?</summary>
        <ul>
          <li>Choisis un patient dans un service, ou cherche une situation de départ. Lis la consigne sur la porte, puis entre dans la salle.</li>
          <li>Parle (🎤) ou écris comme à un vrai patient : « Bonjour, je suis l'externe… », « Depuis quand avez-vous mal ? », « J'ausculte les poumons », « Je prescris un ECG »…</li>
          <li>Le patient <b>évolue en temps réel</b> : il peut s'aggraver si tu tardes ou si tu fais un mauvais choix.</li>
          <li>Selon la station : annonce ton diagnostic (🧠), rédige un document (📝) ou analyse un examen (📄). Termine pour voir ta grille de correction.</li>
          <li>${Cloud.enabled ? 'Sans compte, ta progression reste sur cet appareil. Avec un compte (👤), tu la retrouves partout et tu peux te mesurer à tes amis (👥).' : 'Ta progression reste enregistrée sur cet appareil.'}</li>
        </ul>
        <div class="warn-box">⚠️ Ces cas ont été rédigés par une IA à partir des référentiels. Ils servent à <b>s'entraîner au raisonnement</b>, pas à remplacer tes collèges et les recommandations officielles, qui font foi. Si tu repères une erreur, signale-la depuis le débrief.</div>
      </details>
    </main></div>`;
  $app.firstElementChild.addEventListener('click', () => { posStations = window.scrollY; }, true);
  $('home').onclick = () => renderHome(); renderHomeMain(); const $q = $('sdd-q'); $q.oninput = () => { sddQuery = $q.value; renderHomeMain(); }; $('btn-sdd').onclick = () => renderSddList(); $('btn-random').onclick = Accueil.hasard;
  $app.querySelectorAll('[data-filter]').forEach(b => b.onclick = () => { filter = b.dataset.filter; store.set('filter', filter); $app.querySelectorAll('[data-filter]').forEach(x => x.classList.toggle('on', x === b)); renderHomeMain(); });
  $app.querySelectorAll('[data-dom]').forEach(b => b.onclick = () => { domFilter = b.dataset.dom; store.set('domFilter', domFilter); $app.querySelectorAll('[data-dom]').forEach(x => x.classList.toggle('on', x === b)); renderHomeMain(); });
  window.scrollTo(0, 0); if (chercher === true) $q.focus();
}
