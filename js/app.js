// Interface : hôpital → porte de la station → station → débrief.
const SERVICES = [
  { id: 'urgences', name: 'Urgences', icon: '🚑', color: '#d93a3a' },
  { id: 'cardio', name: 'Cardiologie', icon: '❤️', color: '#c2307f' },
  { id: 'pneumo', name: 'Pneumologie', icon: '🫁', color: '#3e63dd' },
  { id: 'pedia', name: 'Pédiatrie', icon: '🧸', color: '#e0861a' },
  { id: 'gyneco', name: 'Gynéco-obstétrique', icon: '🤰', color: '#8e4ec6' },
  { id: 'neuro', name: 'Neurologie', icon: '🧠', color: '#12a594' },
  { id: 'gastro', name: 'Digestif', icon: '🩻', color: '#a0703f' },
  { id: 'nephro', name: 'Néphro-urologie', icon: '💧', color: '#0a84c6' },
  { id: 'medgen', name: 'Médecine générale & prévention', icon: '🩺', color: '#2f8f4e' },
  { id: 'psy', name: 'Psychiatrie & addictologie', icon: '💭', color: '#6a5acd' },
  { id: 'interne', name: 'Sang, endocrino & médecine interne', icon: '🩸', color: '#b5303e' },
  { id: 'locomoteur', name: 'Os, articulations & chirurgie', icon: '🦴', color: '#7a6a58' },
  { id: 'sens', name: 'ORL, ophtalmo & dermato', icon: '👁️', color: '#c06c18' },
];
const SVC = Object.fromEntries(SERVICES.map(s => [s.id, s]));
const LEVELS = { debutant: 'Débutant', ecos: 'Niveau ECOS' };

const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('hv.' + k)) ?? d; } catch { return d; } },
  set(k, v) { localStorage.setItem('hv.' + k, JSON.stringify(v)); },
};
const settings = Object.assign({ p3d: true, tts: true, autoSend: true, help: false, timed: true, ai: true, room: true, sfx: true, bips: true, rapide: false }, store.get('settings', {}));
const saveSettings = () => store.set('settings', settings);
let progress = store.get('progress', {});
let filter = store.get('filter', 'all');

const $app = document.getElementById('app');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const byId = id => STATION_BY_ID[id] || CASES.find(c => c.id === id);
let domFilter = store.get('domFilter', 'all');
const levelOk = c => filter === 'all' || c.level === filter;
const stationPool = () => STATIONS.filter(s => levelOk(s) && (domFilter === 'all' || s.domain === domFilter));
const shortName = c => c.patient.age < 15 ? c.patient.name.split(' ')[0] : `${c.patient.sex === 'F' ? 'Mme' : 'M.'} ${c.patient.name.split(' ').slice(-1)[0]}`;
let current = null; // { station, timer, anim }
const openRooms = new Set(); // services dépliés sur l'accueil
const BEDS_SHOWN = 4;

// ───────────────────────── Accueil ─────────────────────────
function renderHome(keepScroll) {
  stopStation();
  const done = STATIONS.filter(s => progress[s.id]).map(s => progress[s.id]);
  const avg = done.length ? (done.reduce((s, p) => s + p.best, 0) / done.length).toFixed(1) : '–';
  const pct = Math.round(100 * done.length / STATIONS.length);
  const covered = new Set(STATIONS.filter(s => progress[s.id]).flatMap(s => s.sdd)).size;
  $app.innerHTML = `
  <div class="home">
    <header class="hero">
      <div class="wrap">
        <div class="topbar">
          <div class="brand"><div class="brand-logo">+</div>
            <div><h1>Hôpital Virtuel</h1><p>Patients virtuels façon ECOS</p></div></div>
          <div class="top-actions">
            ${accountButtons()}
            <button class="btn" id="btn-theme" title="Changer de thème" aria-label="Changer de thème">${THEME_ICON[theme]}</button>
            <button class="btn" id="btn-settings" title="Réglages" aria-label="Réglages">⚙️</button>
          </div>
        </div>
        <div class="hero-main">
          <div>
            <h2 class="hero-title">${STATIONS.length} stations ECOS, ${CASES.length} patients</h2>
            <p class="hero-sub">Comme à l'ECOS national : chaque station part d'une situation de départ et évalue un domaine (interrogatoire, examen, diagnostic, prise en charge, annonce…), en 8 minutes.</p>
            <label class="search" for="sdd-q">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
              <input id="sdd-q" type="search" placeholder="Une SDD : 161, douleur thoracique…" value="${esc(sddQuery)}" autocomplete="off" enterkeyhint="search">
              <button class="btn primary" id="btn-random" type="button">🎲<span class="hide-mobile"> Au hasard</span></button>
            </label>
          </div>
          <div class="hero-stats">
            ${carriereBandeau()}
            <div class="hstat"><b>${done.length}</b><span>stations faites</span></div>
            <div class="hstat"><b>${avg}</b><span>moyenne /20</span></div>
            <div class="hstat"><b>${covered}</b><span>SDD vues /356</span></div>
            <div class="hprog" title="${pct} % des stations faites"><i style="width:${pct}%"></i></div>
          </div>
        </div>
        ${Cloud.loggedIn && !Cloud.profile ? '<button class="banner" id="btn-pseudo">👤 Choisis ton pseudo pour apparaître dans le classement de tes amis →</button>' : ''}
        ${settings.p3d && settings.room ? `<button class="banner room-banner" id="btn-room">🎮 <b>Chambre 3D : ${Object.keys(ROOMS).length} patients.</b> Examine-les et dis toi-même ce que tu trouves, comme en stage →</button>` : ''}
        ${persoBandeau()}
        <button class="banner room-banner" id="btn-hopital">🏥 <b>${stage ? 'Reprendre ta semaine d’interne.' : 'Hôpital vivant.'}</b> ${stage ? (stage.fini ? 'Ton bilan t’attend' : 'Tu en es à ' + HOPITAL.jourDe(stage.jour)) : 'Médecine interne, cardiologie, pneumologie, neurologie ou pédiatrie : six patients à suivre du lundi au vendredi, avec les conséquences de tes choix'} →</button>
        <button class="banner room-banner" id="btn-garde">🌙 <b>${garde ? 'Reprendre ta garde.' : 'Mode garde.'}</b> ${garde ? 'Des patients t’attendent aux urgences' : 'Plusieurs patients aux urgences : qui vois-tu en premier ?'} →</button>
        <button class="banner room-banner" id="btn-nuit">🌙 <b>${nuitG ? 'Reprendre la garde de nuit.' : 'Garde de nuit.'}</b> ${nuitG ? (nuitG.clos ? 'Ton bilan t’attend' : objectifN(nuitG)) : 'Quatre étages, un téléphone, et c’est toi qu’on appelle'} →</button>
        <button class="banner room-banner" id="btn-mat">🤰 <b>${maternite ? 'Reprendre à la maternité.' : 'Maternité.'}</b> ${maternite ? (maternite.clos ? 'Ton bilan t’attend' : objectifM(maternite)) : 'Lis les tracés, suis une naissance, accueille le bébé, vois les mères'} →</button>
        <button class="banner room-banner" id="btn-dz">🚨 <b>${dechoc ? 'Reprendre au déchocage.' : 'Déchocage.'}</b> ${dechoc ? (dechoc.clos ? 'Ton bilan t’attend' : 'Ton patient t’attend') : 'Un patient en danger, une équipe, et tes ordres en temps réel'} →</button>
        <button class="banner room-banner" id="btn-sm">🚑 <b>${samu ? 'Reprendre avec le SAMU.' : 'SAMU.'}</b> ${samu ? (samu.clos ? 'Ton bilan t’attend' : objectifSm(samu)) : 'Réponds à l’appel, pars en ambulance, soigne sur place et choisis l’hôpital'} →</button>
        <button class="banner room-banner" id="btn-rea">🫁 <b>${reaG ? 'Reprendre en réanimation.' : 'Réanimation.'}</b> ${reaG ? (reaG.clos ? 'Ton bilan t’attend' : objectifR(reaG)) : 'Quatre patients pendant vingt-quatre heures, leurs machines à régler et leurs familles'} →</button>
        <button class="banner room-banner" id="btn-bloc">😷 <b>${bloc ? 'Reprendre au bloc.' : 'Bloc opératoire.'}</b> ${bloc ? esc(BLOC_CAS[bloc.op].t) : 'Trois interventions à suivre, du vestiaire à la salle de réveil : asepsie, check-list, aide opératoire'} →</button>
        <button class="banner room-banner" id="btn-img">🩻 <b>${imagerie ? 'Reprendre à l’imagerie.' : 'Imagerie.'}</b> ${imagerie ? objectifI(imagerie) : 'Lis de vrais clichés, conclus, et téléphone quand ça presse'} →</button>
        <button class="banner room-banner" id="btn-ecg">📈 <b>${atel ? 'Reprendre à l’atelier ECG.' : 'Atelier ECG.'}</b> ${atel ? (atel.clos ? 'Ton bilan t’attend' : objectifA()) : objectifA()} →</button>
        <button class="banner room-banner" id="btn-mains">🧤 <b>${mainsS ? 'Reprendre à l’atelier de gestes.' : 'Atelier de gestes.'}</b> ${mainsS && mainsS.clos ? 'Ton bilan t’attend' : objectifG()} →</button>
        <button class="banner room-banner" id="btn-cab">🏡 <b>${cabS ? 'Reprendre au cabinet.' : 'Cabinet de médecine générale.'}</b> ${cabS ? objectifCab() : 'Une matinée de consultations, un appel à trier, une visite à domicile ; tes patients reviennent'} →</button>
        <button class="banner room-banner" id="btn-psy">🪑 <b>${psyS ? 'Reprendre en psychiatrie.' : 'Psychiatrie.'}</b> ${psyS ? objectifPsy() : 'Dix-huit entretiens : ce que tu dis et tes silences changent la personne en face'} →</button>
        <button class="banner room-banner" id="btn-ecoute">🎧 <b>Bruits d’auscultation.</b> Écoute chaque souffle et chaque bruit respiratoire, avec sa définition →</button>
      </div>
    </header>
    <main class="wrap">
      <div class="toolbar">
        ${[['all', 'Tous niveaux'], ['debutant', 'Débutant'], ['ecos', 'Niveau ECOS']].map(([k, l]) =>
          `<button class="chip ${filter === k ? 'on' : ''}" data-filter="${k}">${l}</button>`).join('')}
        <span class="spacer"></span>
        <button class="btn" id="btn-sdd">📋 Les 356 SDD</button>
      </div>
      <div class="domains" role="group" aria-label="Domaine de compétence">
        <button class="dom ${domFilter === 'all' ? 'on' : ''}" data-dom="all"><b>Tous les domaines</b><span>${STATIONS.length}</span></button>
        ${Object.entries(DOMAINS).map(([k, d]) => { const n = STATIONS.filter(s => s.domain === k).length;
          return `<button class="dom ${domFilter === k ? 'on' : ''}" data-dom="${k}" ${n ? '' : 'disabled title="Bientôt"'}><b>${d.icon} ${esc(d.short)}</b><span>${n || 'bientôt'}</span></button>`; }).join('')}
      </div>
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
    </main>
  </div>`;
  document.getElementById('btn-carriere').onclick = renderCarriere;
  document.getElementById('btn-perso').onclick = () => renderPerso('histoire');
  document.getElementById('btn-hopital').onclick = renderHopital;
  document.getElementById('btn-garde').onclick = renderGarde;
  document.getElementById('btn-nuit').onclick = renderNuitAccueil;
  document.getElementById('btn-rea').onclick = renderReaAccueil;
  document.getElementById('btn-ecg').onclick = () => renderAtelier();
  document.getElementById('btn-mains').onclick = () => renderMains();
  document.getElementById('btn-cab').onclick = () => renderCabAccueil();
  document.getElementById('btn-psy').onclick = () => renderPsyAccueil();
  document.getElementById('btn-mat').onclick = renderMaterniteAccueil;
  document.getElementById('btn-dz').onclick = renderDechocAccueil;
  document.getElementById('btn-sm').onclick = renderSamuAccueil;
  document.getElementById('btn-bloc').onclick = renderBlocAccueil;
  document.getElementById('btn-img').onclick = renderImagerieAccueil;
  document.getElementById('btn-ecoute').onclick = renderEcoute;
  if (document.getElementById('btn-room')) document.getElementById('btn-room').onclick = renderChambres;
  renderHomeMain();
  const $q = document.getElementById('sdd-q');
  $q.oninput = () => { sddQuery = $q.value; renderHomeMain(); };
  document.getElementById('btn-sdd').onclick = () => renderSddList();
  $app.querySelectorAll('[data-filter]').forEach(b => b.onclick = () => {
    filter = b.dataset.filter; store.set('filter', filter);
    $app.querySelectorAll('[data-filter]').forEach(x => x.classList.toggle('on', x === b));
    renderHomeMain();
  });
  $app.querySelectorAll('[data-dom]').forEach(b => b.onclick = () => {
    domFilter = b.dataset.dom; store.set('domFilter', domFilter);
    $app.querySelectorAll('[data-dom]').forEach(x => x.classList.toggle('on', x === b));
    renderHomeMain();
  });
  document.getElementById('btn-random').onclick = () => {
    const list = stationPool(), fresh = list.filter(s => !progress[s.id]);
    const pool = fresh.length ? fresh : list;
    if (pool.length) renderBrief(pool[Math.floor(Math.random() * pool.length)].id);
  };
  document.getElementById('btn-settings').onclick = openSettings;
  document.getElementById('btn-theme').onclick = e => { setTheme(THEME_NEXT[theme]); e.currentTarget.textContent = THEME_ICON[theme]; toast(THEME_LABEL[theme]); };
  wireAccountButtons();
  if (!keepScroll) window.scrollTo(0, 0);
}

// Partie basse de l'accueil : les services, ou les résultats de la recherche (re-rendue à chaque frappe, sans toucher au champ).
function renderHomeMain() {
  const box = document.getElementById('home-main'); if (!box) return;
  const pool = stationPool();
  const list = CASES.filter(c => (STATIONS_OF[c.id] || []).some(s => pool.includes(s)));
  if (sddQuery.trim()) box.innerHTML = sddResults(sddQuery, pool);
  else {
    box.innerHTML = `${domFilter !== 'all' ? `<p class="dom-note">${DOMAINS[domFilter].icon} <b>${esc(DOMAINS[domFilter].label)}</b> : ${pool.length} station${pool.length > 1 ? 's' : ''}. Clique sur un patient pour ouvrir directement cette station.</p>` : ''}
    <div class="hospital">${SERVICES.filter(s => list.some(c => c.service === s.id)).map((s, k) => {
      const beds = list.filter(c => c.service === s.id);
      const st = pool.filter(x => x.service === s.id), fait = st.filter(x => progress[x.id]).length;
      return `
      <section class="room" style="--c:${s.color};animation-delay:${Math.min(k, 12) * 30}ms">
        <div class="room-head"><span class="room-icon">${s.icon}</span>
          <span><span class="room-name">${s.name}</span><span class="room-count">${beds.length} patient${beds.length > 1 ? 's' : ''} · ${st.length} station${st.length > 1 ? 's' : ''}</span></span>
          <span class="room-prog">${fait}/${st.length}</span></div>
        <div class="room-bar"><i style="width:${st.length ? Math.round(100 * fait / st.length) : 0}%"></i></div>
        ${beds.map((c, i) => bedHtml(c, i >= BEDS_SHOWN && !openRooms.has(s.id))).join('')}
        ${beds.length > BEDS_SHOWN ? `<button class="room-more" data-room="${s.id}">${openRooms.has(s.id) ? 'Réduire ▲' : `Voir les ${beds.length} patients ▼`}</button>` : ''}
      </section>`;
    }).join('') || '<p class="muted">Aucune station pour ce filtre.</p>'}</div>`;
  }
  wireBeds(box);
  box.querySelectorAll('[data-sdd]').forEach(b => b.onclick = () => renderSdd(+b.dataset.sdd));
  box.querySelectorAll('[data-room]').forEach(b => b.onclick = () => {
    const id = b.dataset.room;
    openRooms.has(id) ? openRooms.delete(id) : openRooms.add(id);
    const room = b.closest('.room');
    room.querySelectorAll('.bed').forEach((bed, i) => { if (i >= BEDS_SHOWN) bed.hidden = !openRooms.has(id); });
    const n = room.querySelectorAll('.bed').length;
    b.textContent = openRooms.has(id) ? 'Réduire ▲' : `Voir les ${n} patients ▼`;
  });
}

// ───────────────────────── Thème clair / sombre ─────────────────────────
// 'auto' suit l'appareil ; le choix est retenu (hv.theme) et appliqué dès le <head> pour éviter un flash.
const THEME_ICON = { auto: '🌗', light: '☀️', dark: '🌙' };
const THEME_LABEL = { auto: 'Thème : comme l’appareil', light: 'Thème clair', dark: 'Thème sombre' };
const THEME_NEXT = { auto: 'light', light: 'dark', dark: 'auto' };
let theme = store.get('theme', 'auto');
function setTheme(t) {
  theme = t; store.set('theme', t);
  if (t === 'auto') document.documentElement.removeAttribute('data-theme');
  else document.documentElement.dataset.theme = t;
  const dark = t === 'dark' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#0d2a28' : '#0a3f3a');
}
setTheme(theme);

// ───────────────────────── Situations de départ (SDD) ─────────────────────────
let sddQuery = '';
const casesForSdd = n => STATIONS.filter(s => s.sdd[0] === n);
const relatedForSdd = n => CASES.filter(c => c.sdd.includes(n) && !(STATIONS_OF[c.id] || []).some(s => s.sdd[0] === n));
const sddLabel = n => SDD_BY_N[n] ? `SDD ${n} · ${SDD_BY_N[n].t}` : `SDD ${n}`;
const plain = t => NLP.normalize(t);

const best = id => progress[id] ? progress[id].best : null;
function bedHtml(c, hidden = false) {
  const sts = STATIONS_OF[c.id] || [];
  const target = domFilter !== 'all' ? sts.find(s => s.domain === domFilter) : null;
  const scores = sts.map(s => best(s.id)).filter(x => x != null);
  return `<button class="bed ${scores.length === sts.length && sts.length ? 'done' : ''}" data-${target ? 'station' : 'patient'}="${target ? target.id : c.id}"${hidden ? ' hidden' : ''}>
    <span class="bed-top"><span class="badge ${c.level}">${LEVELS[c.level]}</span>
      <span class="score ${scores.length ? '' : 'muted'}">${scores.length ? `${scores.length}/${sts.length} faite${scores.length > 1 ? 's' : ''}` : 'nouveau'}</span></span>
    <span class="bed-title">${esc(c.short)}</span>
    <span class="small muted">${esc(shortName(c))}, ${esc(c.patient.ageLabel || c.patient.age + ' ans')}</span>
    <span class="bed-doms">${sts.map(s => `<span class="dchip ${best(s.id) != null ? 'ok' : ''} ${target === s ? 'on' : ''}" title="${esc(DOMAINS[s.domain].label)} · SDD ${s.sdd[0] || '–'}">${DOMAINS[s.domain].icon} ${esc(DOMAINS[s.domain].short)}${best(s.id) != null ? ` · ${best(s.id).toFixed(1)}` : ''}</span>`).join('')}</span>
  </button>`;
}
// Carte d'une station (recherche de SDD, page d'une SDD, page d'un patient).
function stationHtml(s, showPatient = true) {
  const d = DOMAINS[s.domain], b = best(s.id);
  return `<button class="bed st-card ${b != null ? 'done' : ''}" data-station="${s.id}" style="--c:${SVC[s.service].color}">
    <span class="bed-top"><span class="dchip on">${d.icon} ${esc(d.short)}</span>
      <span class="score ${b != null ? '' : 'muted'}">${b != null ? b.toFixed(1) + '/20' : 'nouveau'}</span></span>
    ${showPatient ? `<span class="bed-title">${esc(s.short)}</span>` : `<span class="bed-title">${esc(d.label)}</span>`}
    <span class="small muted">${s.stationType === 'SANS' ? 'Sans patient' : s.stationType === 'PSS' ? 'Avec infirmier·e' : 'Avec patient'} · 8 min${showPatient ? ` · ${esc(shortName(s))}` : ''}</span>
    ${s.sdd[0] ? `<span class="bed-sdd">${esc(sddLabel(s.sdd[0]))}</span>` : ''}
  </button>`;
}
function wireBeds(root) {
  root.querySelectorAll('[data-patient]').forEach(b => b.onclick = () => renderPatient(b.dataset.patient));
  root.querySelectorAll('[data-station]').forEach(b => b.onclick = () => renderBrief(b.dataset.station));
  root.querySelectorAll('[data-case]').forEach(b => b.onclick = () => renderBrief(b.dataset.case));
}

// Page d'un patient : ses stations (1 SDD + 1 domaine chacune) et le cas complet.
function renderPatient(id) {
  stopStation();
  const c = byId(id), s = SVC[c.service], sts = STATIONS_OF[id] || [];
  $app.innerHTML = `<div class="sdd-page">
    <button class="btn ghost" id="back">← Retour à l'hôpital</button>
    <div class="small muted">${s.icon} ${esc(s.name)} · ${LEVELS[c.level]}</div>
    <h2>${esc(c.short)}</h2>
    <p class="muted">${esc(shortName(c))}, ${esc(c.patient.ageLabel || c.patient.age + ' ans')}. Ce patient donne ${sts.length} station${sts.length > 1 ? 's' : ''} d'ECOS : chacune part d'une situation de départ et évalue un seul domaine, comme le jour J.</p>
    <div class="beds">${sts.map(x => stationHtml(x, false)).join('')}</div>
    <div class="full-case">
      <div><b>🏥 Cas complet</b><span class="small muted">Entraînement libre : tout le parcours du patient (interrogatoire, examen, examens, traitement) en ${Math.round(c.duration / 60)} min.${progress[c.id] ? ` Meilleur score : ${progress[c.id].best.toFixed(1)}/20.` : ''}</span></div>
      <button class="btn" data-case="${c.id}">Lancer le cas complet →</button>
    </div>
  </div>`;
  document.getElementById('back').onclick = () => renderHome();
  wireBeds($app);
  window.scrollTo(0, 0);
}

// Recherche : par numéro de SDD ou par mots (dans les SDD, puis dans les titres des stations).
function sddResults(q, list) {
  const words = plain(q).split(' ').filter(Boolean);
  const num = /^\d{1,3}$/.test(q.trim()) ? +q.trim() : null;
  const sdds = SDD.filter(s => num ? s.n === num : words.every(w => plain(s.t).includes(w))).slice(0, 40);
  const ids = new Set(sdds.map(s => s.n));
  const direct = num ? [] : list.filter(c => !c.sdd.some(n => ids.has(n)) && words.every(w => plain(c.short + ' ' + c.title).includes(w)));
  if (!sdds.length && !direct.length) return '<p class="muted center">Aucune situation de départ ni station ne correspond.</p>';
  return `<div class="sdd-results">
    ${sdds.map(s => {
      const cs = list.filter(c => c.sdd.includes(s.n));
      return `<section class="sdd-block">
        <button class="sdd-head" data-sdd="${s.n}"><b>SDD ${s.n}</b> ${esc(s.t)} <small>${SDD_FAMILIES[s.f].icon} ${esc(SDD_FAMILIES[s.f].label)}</small>
          <span class="sdd-count ${cs.length ? '' : 'zero'}">${cs.length} station${cs.length > 1 ? 's' : ''}</span></button>
        ${cs.length ? `<div class="beds">${cs.map(c => stationHtml(c)).join('')}</div>` : relatedHtml(s.n)}
      </section>`;
    }).join('')}
    ${direct.length ? `<section class="sdd-block"><div class="sdd-head static"><b>Autres stations</b></div><div class="beds">${direct.slice(0, 30).map(c => stationHtml(c)).join('')}</div></section>` : ''}
  </div>`;
}

// SDD sans station dédiée : on montre les patients où elle intervient (cas complet).
function relatedHtml(n) {
  const rel = relatedForSdd(n);
  return rel.length ? `<p class="small muted">Pas encore de station dédiée. Cette situation intervient chez ${rel.length > 1 ? 'ces patients' : 'ce patient'} (cas complet) :</p><div class="beds">${rel.map(c => bedHtml(c)).join('')}</div>`
    : '<p class="small muted">Pas encore de station pour cette situation : elle arrive.</p>';
}

function renderSddList(fam = store.get('sddFam', 'clinique')) {
  stopStation();
  store.set('sddFam', fam);
  const list = SDD.filter(s => s.f === fam);
  const covered = SDD.filter(s => casesForSdd(s.n).length).length;
  $app.innerHTML = `<div class="sdd-page">
    <button class="btn ghost" id="back">← Retour à l'hôpital</button>
    <h2>📋 Les 356 situations de départ</h2>
    <p class="muted">Liste officielle du 2e cycle (R2C). Chaque station d'ECOS part d'une de ces situations. ${covered}/356 ont déjà une station dédiée ici ; les autres apparaissent dans des cas complets.</p>
    <div class="tabs">${Object.entries(SDD_FAMILIES).map(([k, f]) => `<button class="chip ${k === fam ? 'on' : ''}" data-fam="${k}">${f.icon} ${esc(f.label)} <small>(${SDD.filter(s => s.f === k).length})</small></button>`).join('')}</div>
    <div class="sdd-list">${list.map(s => {
      const cs = casesForSdd(s.n), doneN = cs.filter(c => progress[c.id]).length;
      return `<button class="sdd-row" data-sdd="${s.n}"><span class="n">${s.n}</span><span class="t">${esc(s.t)}</span>
        <span class="sdd-count ${cs.length ? '' : 'zero'}">${cs.length ? `${doneN}/${cs.length} faite${doneN > 1 ? 's' : ''}` : relatedForSdd(s.n).length ? 'cas complet' : 'à venir'}</span></button>`;
    }).join('')}</div></div>`;
  document.getElementById('back').onclick = () => renderHome();
  $app.querySelectorAll('[data-fam]').forEach(b => b.onclick = () => renderSddList(b.dataset.fam));
  $app.querySelectorAll('[data-sdd]').forEach(b => b.onclick = () => renderSdd(+b.dataset.sdd));
  window.scrollTo(0, 0);
}

function renderSdd(n) {
  stopStation();
  const s = SDD_BY_N[n], cs = casesForSdd(n);
  $app.innerHTML = `<div class="sdd-page">
    <button class="btn ghost" id="back">← Toutes les situations de départ</button>
    <div class="small muted">${SDD_FAMILIES[s.f].icon} ${esc(SDD_FAMILIES[s.f].label)}</div>
    <h2>SDD ${n} · ${esc(s.t)}</h2>
    ${cs.length ? `<p class="muted">${cs.length} station${cs.length > 1 ? 's' : ''} partent de cette situation.</p><div class="beds">${cs.map(c => stationHtml(c)).join('')}</div>` : relatedHtml(n)}
  </div>`;
  document.getElementById('back').onclick = () => renderSddList(s.f);
  wireBeds($app);
  window.scrollTo(0, 0);
}

// ───────────────────────── Porte de la station ─────────────────────────
// Vignette au format officiel : rôle, situation, données, « Vous devez / Vous ne devez pas », documents, type de station.
const LIEU = { urgences: 'aux urgences', medgen: 'en cabinet de médecine générale', psy: 'en psychiatrie', pedia: 'en pédiatrie', gyneco: 'en gynécologie-obstétrique' };
function vignetteHtml(c) {
  const v = c.vignette || { devez: c.tasks, nepas: [] }, s = SVC[c.service];
  const dos = v.dossier || {};
  const li = a => a.map(x => `<li>${esc(x)}</li>`).join('');
  // À l'ECOS national, on est toujours interne.
  const ctx = c.domain ? c.context.replace(/\b(E|e)xterne\b/g, (m, e) => e === 'E' ? 'Interne' : 'interne') : c.context;
  const role = /^\s*(Vous êtes|Tu es)/.test(ctx) ? '' : `<b>Vous êtes interne ${LIEU[c.service] || 'en ' + esc(s.name.toLowerCase())}.</b> `;
  return `<p>${role}${esc(ctx)}</p>
    ${dos.interro && dos.interro.length ? `<h3>Ce que rapporte le patient</h3><ul class="vg-list">${dos.interro.map(([l, a]) => `<li><span>${esc(l)}</span> « ${esc(a)} »</li>`).join('')}</ul>` : ''}
    ${dos.exam && dos.exam.length ? `<h3>Examen clinique</h3><ul class="vg-list">${dos.exam.map(([l, a]) => `<li><span>${esc(l)}</span> ${esc(a)}</li>`).join('')}</ul>` : ''}
    ${dos.para && dos.para.length ? `<h3>Résultats</h3><ul class="vg-list">${dos.para.map(([l, a]) => `<li><span>${esc(l)}</span> ${esc(a)}</li>`).join('')}</ul>` : ''}
    ${v.fait ? `<h3>Déjà fait</h3><p>${esc(v.fait)}</p>` : ''}
    ${c.vitalsText && c.domain && c.domain !== 'examen' && c.domain !== 'interro' ? `<p class="vg-vitals">📟 ${esc(c.vitalsText)}</p>` : ''}
    ${v.dxGiven ? `<p class="vg-dx">Le diagnostic retenu est : <b>${esc(v.dxGiven)}</b>.</p>` : ''}
    <h3>Vous devez</h3><ul class="vg-must">${li(v.devez || [])}</ul>
    ${v.nepas && v.nepas.length ? `<h3>Vous ne devez pas</h3><ul class="vg-not">${li(v.nepas)}</ul>` : ''}
    ${c.docs.length ? `<h3>Documents dans la station</h3><ul>${c.docs.map(d => `<li>${esc(d.title)}</li>`).join('')}</ul>` : ''}
    ${c.domain ? `<p class="vg-type">${STATION_TYPES[c.stationType]}</p>` : ''}`;
}
function renderBrief(id) {
  const c = byId(id), s = SVC[c.service], d = c.domain ? DOMAINS[c.domain] : null;
  const p = progress[c.id];
  // Cas complet : chambre 3D par défaut, ou écran classique (« Rapide ») où le résultat de l'examen est donné
  const choix = settings.p3d && settings.room && !!chambreGarde(c.id);
  $app.innerHTML = `
  <div class="brief">
    <button class="btn ghost" id="back">← ${esc(c.short)}</button>
    <article class="door" style="--c:${s.color}">
      <div class="door-head"><small>${s.icon} ${esc(s.name)} · ${d ? 'Station ECOS' : 'Cas complet (entraînement)'}</small>
        <h2>${d ? `${d.icon} ${esc(d.label)}` : esc(c.short)}</h2></div>
      <div class="door-body">
        <div class="door-meta">
          <span class="badge ${c.level}">${LEVELS[c.level]}</span>
          <span class="chip">⏱️ ${Math.round(c.duration / 60)} min</span>
          ${d ? `<span class="chip">${c.stationType === 'SANS' ? '🗒️ Sans patient' : c.appel ? '📞 Au téléphone' : c.geste ? '🧤 Geste technique' : c.stationType === 'PSS' ? '👩‍⚕️ Avec infirmier·e' : '🧑 Avec patient'}</span>` : ''}
          ${c.course || c.events ? '<span class="chip">⚠️ Patient instable possible</span>' : ''}
          ${p ? `<span class="chip">Meilleur score : ${p.best.toFixed(1)}/20 (${p.attempts} essai${p.attempts > 1 ? 's' : ''})</span>` : ''}
        </div>
        ${c.sdd.length ? `<div class="sdd-chips">${c.sdd.map(n => `<span class="chip sdd">${esc(sddLabel(n))}</span>`).join('')}</div>` : ''}
        <div class="vignette">${vignetteHtml(c)}</div>
        <div class="tips">💬 Parle ou écris comme en vrai${c.geste ? ` : ${c.geste.mat.length ? 'prépare ton matériel sur le chariot, ' : ''}dis chaque étape dans l’ordre (« je me frictionne les mains », « je pose le garrot »…), puis touche « J’ai terminé »` : c.appel ? ' : présente-toi, dis pourquoi tu appelles, puis déroule. Ton correspondant te posera des questions sur ce qui manque' : c.stationType === 'SANS' ? ' : énonce à voix haute ton raisonnement (« je demande un ECG pour… », « je mets en place… »)' : ' : interroge, examine (« j\'ausculte… »), explique'}. Rien n'est proposé, comme le jour J.
          ${Voice.canListen() ? '' : '<br>🎤 La dictée vocale n’est pas disponible dans ce navigateur (utilise Safari ou Chrome).'}</div>
      </div>
      ${choix ? `<div class="door-mode"><div class="seg" role="group" aria-label="Façon de jouer"><button data-rapide="">🎮 Chambre 3D</button><button data-rapide="1">⚡ Rapide</button></div><span class="small muted" id="mode-txt"></span></div>` : ''}
      <div class="door-foot">
        <label class="toggle"><input type="checkbox" id="opt-timed" ${settings.timed ? 'checked' : ''}> Chronomètre</label>
        <label class="toggle"><input type="checkbox" id="opt-tts" ${settings.tts ? 'checked' : ''}> Voix à haute voix</label>
        <span style="flex:1"></span>
        <button class="btn primary big" id="enter">Entrer dans la station →</button>
      </div>
    </article>
  </div>`;
  document.getElementById('back').onclick = () => renderPatient(c.caseId || c.id);
  document.getElementById('opt-timed').onchange = e => { settings.timed = e.target.checked; saveSettings(); };
  document.getElementById('opt-tts').onchange = e => { settings.tts = e.target.checked; saveSettings(); };
  const modeUi = () => {
    $app.querySelectorAll('[data-rapide]').forEach(b => { const on = !!b.dataset.rapide === !!settings.rapide; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    document.getElementById('mode-txt').textContent = settings.rapide ? 'Écran classique : le résultat de l’examen t’est donné.' : 'Tu examines le patient et tu dis toi-même ce que tu trouves.';
  };
  if (choix) { modeUi(); $app.querySelectorAll('[data-rapide]').forEach(b => b.onclick = () => { settings.rapide = !!b.dataset.rapide; saveSettings(); modeUi(); }); }
  document.getElementById('enter').onclick = () => startStation(id, choix && settings.rapide ? { classic: true } : {});
  window.scrollTo(0, 0);
}

// ───────────────────────── Station ─────────────────────────
const TOOLS = [['main', '✋', 'Main'], ['stetho', '🩺', 'Stétho'], ['tensio', '💪', 'Tension'], ['lampe', '🔦', 'Lampe'], ['marteau', '🔨', 'Réflexes'], ['oeil', '👁️', 'Regarder']];
const ROOM_VIEWS = [['ensemble', 'Chambre'], ['visage', 'Visage'], ['thorax', 'Thorax'], ['dos', 'Dos'], ['ventre', 'Ventre'], ['bras', 'Bras'], ['jambes', 'Jambes']];

function startStation(id, opts = {}) {
  const c = opts.cas || byId(id), s = SVC[c.service];
  const st = new Station(c, { timed: settings.timed,
    // IA de secours (Gemini via Supabase) quand les mots-clés ne comprennent pas : comptes connectés seulement.
    ai: (phrase, actions, ctx) => Cloud.understand(phrase, actions, ctx),
    aiReady: () => settings.ai && Cloud.enabled && Cloud.loggedIn && navigator.onLine });
  if (opts.vitals) Object.assign(st.v, opts.vitals); // garde : patient aggravé par l'attente
  const speakerLabel = c.speaker ? c.speaker.label : shortName(c);
  const noPatient = c.stationType === 'SANS';
  const use3d = !noPatient && !c.appel && !c.geste && settings.p3d && (c.patient.age >= 15 || (settings.room && !opts.classic && chambreDuCas(c))) && c.format !== 'interpretation' && !!(window.Patient3D ? Patient3D.supported() : true);
  const hasMon = !!c.vitals;
  // Chambre 3D jouable (js/room3d.js) pour les stations d'examen (js/rooms.js) et les cas complets (js/rooms-garde.js) ; sinon affichage classique.
  const room = !opts.classic && use3d && settings.room && chambreDuCas(c) || null;
  if (room && room.v && !(room.garde && c.vitals)) Object.assign(st.v, room.v); // consultation sans constantes de départ : pouls et respiration du patient 3D
  $app.innerHTML = `
  <div class="station${use3d ? ' has3d' : ''}${room ? ' room' : ''}">
    <header class="st-top">
      <button class="btn" id="quit" title="Quitter">✕</button>
      <div class="grow title">${c.domain ? DOMAINS[c.domain].icon + ' ' + esc(DOMAINS[c.domain].short) : s.icon + ' ' + esc(c.short)}<small>${c.sdd[0] ? esc(sddLabel(c.sdd[0])) : esc(s.name)} · ${LEVELS[c.level]}</small></div>
      <button class="btn" id="pause" title="Pause">⏸</button>
      <div class="timer" id="timer">--:--</div>
      <button class="btn end" id="finish">Terminer</button>
    </header>
    <div class="st-body">
      <aside class="st-side">
        ${use3d ? `<div class="face3d" id="face3d"><span class="face3d-msg">${room ? 'La chambre se prépare…' : 'Le patient arrive…'}</span></div>` : ''}
        ${room ? `<div class="stage-views" role="group" aria-label="Vue">${ROOM_VIEWS.map(([k, l]) => `<button data-view="${k}">${l}</button>`).join('')}</div>
        <div class="stage-hint" id="stage-hint" role="status" hidden></div>
        <div class="stage-bottom"><div class="stage-pulse" id="stage-pulse" hidden><i></i><span></span></div>
        <div class="stage-spots" id="stage-spots" hidden></div><button class="stage-mute" id="stage-mute" hidden></button>
        <div class="stage-tools" role="group" aria-label="Matériel">${TOOLS.map(([k, i, l]) => `<button data-tool="${k}"><span>${i}</span>${l}</button>`).join('')}</div></div>` : ''}
        ${hasMon ? '<div class="monitor"><div id="mon-wave"></div><div class="vitals" id="vitals"></div></div>' : ''}
        ${c.icono ? `<div class="docs-card"><b>📄 Document à analyser</b><button class="btn doc-btn" id="btn-icono">${c.icono.media.ecg ? '📈' : '🩻'} ${esc(c.icono.what)}</button></div>` : ''}
        ${c.docs.length ? `<div class="docs-card"><b>📄 Documents</b>${c.docs.map((d, i) => `<button class="btn doc-btn" data-doc="${i}">${esc(d.title)}</button>`).join('')}</div>` : ''}
        ${noPatient ? '<div class="pcard"><div class="avatar">🗒️</div><div><b>Station sans patient</b><span class="mood">Exprime ton raisonnement à voix haute.</span></div></div>' : ''}
        ${c.appel ? `<div class="pcard appel"><div class="avatar">📞</div><div><b>${esc(c.appel.nom)}</b><span class="mood">${esc(c.appel.qui)}</span></div></div>` : ''}
        <div class="pcard" ${noPatient || c.appel ? 'hidden' : ''}><div class="avatar" id="avatar">${c.patient.age < 3 ? '👶' : c.patient.sex === 'F' ? '👩' : c.patient.age > 65 ? '👴' : '👨'}</div>
          <div><b>${esc(c.patient.name)}</b><span class="mood">${esc(c.patient.ageLabel || c.patient.age + ' ans')}${c.speaker ? ' · accompagné(e) : ' + esc(c.speaker.label) : ''}</span><div class="mood" id="mood"></div></div></div>
        <details class="consignes vignette" open><summary>📋 Vignette</summary>${vignetteHtml(c)}</details>
      </aside>
      <main class="st-main">
        <div class="log" id="log"></div>
        <div class="pending" id="pending" hidden></div>
        <div class="help" id="help" ${settings.help && !c.appel && !c.geste ? '' : 'hidden'}></div>
        <div class="composer-wrap">
          <form class="composer" id="composer" autocomplete="off">
            <button type="button" class="mic" id="mic" title="Parler" ${Voice.canListen() ? '' : 'disabled'}>🎤</button>
            <input id="input" type="text" placeholder="${c.geste ? 'Dites chaque étape… (ex. « Je me présente »)' : c.appel ? 'Parlez ou écrivez… (ex. « Bonjour, je suis… »)' : 'Parlez ou écrivez… (ex. « Depuis quand avez-vous mal ? »)'}" enterkeyhint="send">
            <button class="btn primary send" type="submit">➤</button>
          </form>
          <div class="st-actions">
            ${c.write ? `<button class="btn primary" id="btn-write">📝 ${esc(c.write.label)}</button>` : ''}
            ${c.dx ? '<button class="btn" id="btn-dx">🧠 <span class="hide-mobile">Annoncer mon</span> diagnostic</button>' : ''}
            ${c.geste ? `${c.geste.mat.length ? '<button class="btn primary" id="btn-chariot">🧰 Chariot</button>' : ''}<button class="btn" id="btn-fini">✅ J’ai terminé</button>` : ''}
            ${c.appel ? '<button class="btn" id="btn-avous">📞 Qu’en pensez-vous ?</button>' : ''}
            <button class="btn" id="btn-vignette">📋 Vignette</button>
            <button class="btn" id="btn-help">💡 ${settings.help ? 'Masquer l’aide' : 'Aide'}</button>
            <button class="btn" id="btn-tts">${settings.tts ? '🔊' : '🔇'} Voix</button>
          </div>
        </div>
      </main>
    </div>
  </div>`;

  const $log = document.getElementById('log');
  const $input = document.getElementById('input');
  const $mic = document.getElementById('mic');

  let p3d = null;
  if (room) mountRoom(); else if (use3d) whenPatient3D(api => {
    if (!current || current.station !== st) return;
    p3d = api.mount(document.getElementById('face3d'), c.look || {});
    current.p3d = p3d;
    if (!p3d) document.getElementById('face3d')?.remove();
    refresh();
  });

  // ── Chambre 3D : les clics sur le patient et le matériel deviennent des gestes d'examen ──
  function mountRoom() {
    const $hint = document.getElementById('stage-hint'), $spots = document.getElementById('stage-spots'), arms = { pa: new Set(), pouls: new Set() };
    let hintT = 0, lastAct = {};
    const hint = text => { $hint.textContent = text; $hint.hidden = false; clearTimeout(hintT); hintT = setTimeout(() => { $hint.hidden = true; }, 3200); };
    const guided = () => c.level !== 'ecos' && settings.help; // niveau ECOS : jamais d'aide pendant l'examen
    const spots = () => { $spots.hidden = !guided(); const n = k => (st.spots[k] || { size: 0 }).size; $spots.innerHTML = `<span>❤️ ${n('ex_ac')}/4</span><span>🫁 ${n('ex_ap')}/6</span>`; };
    const did = text => push({ who: 'you', text });
    const act = (aid, snd) => {
      if (snd === 'choc' && room.marteau) aid = room.marteau;
      if (st.over || paused || (lastAct.id === aid && Date.now() - lastAct.t < 1500)) return;
      lastAct = { id: aid, t: Date.now() };
      ({ spray: Sfx.spray, choc: Sfx.tap }[snd] || Sfx.click)();
      did(st.intents.find(i => i.id === aid).label); st.gesture(aid);
    };
    const IL = c.patient.sex === 'F' ? 'Elle' : 'Il';
    const side = k => (k === 'D' ? 'droit' : 'gauche');
    const both = (set, k) => { set.add(k); if (set.size === 2) st.mark('ex_pouls'); };
    // Pouls « sous les doigts » : une pastille et un choc sourd dont la force dépend du bras
    let pulseT = 0; const $pulse = document.getElementById('stage-pulse');
    const SITES = { femoral: 'Fémoral', poplite: 'Poplité', pedieux: 'Pédieux' };
    const feel = (k, site) => {
      const f = (((site ? room.poulsBas[site] : room.pouls) || {})[k]) ?? 1; $pulse.hidden = false; $pulse.querySelector('span').textContent = (site ? SITES[site] : 'Radial') + ' ' + side(k);
      $pulse.style.setProperty('--f', f ? 0.15 + f * 0.85 : 0); $pulse.style.setProperty('--rr', (60 / Math.max(30, st.v.fc)) + 's');
      Sfx.pulse(f, 5); clearTimeout(pulseT); pulseT = setTimeout(() => { $pulse.hidden = true; }, 5000);
    };
    const $mute = document.getElementById('stage-mute');
    const muteUi = () => { $mute.textContent = settings.bips ? '🔔 Bips' : '🔕 Muet'; $mute.title = settings.bips ? 'Couper les bips du scope' : 'Remettre les bips du scope'; Sfx.set({ mute: !settings.bips }); p3d && p3d.setMute(!settings.bips); };
    const mute = () => { settings.bips = !settings.bips; saveSettings(); muteUi(); };
    $mute.onclick = mute;
    const pick = name => { Sfx.click(); p3d && p3d.setTool(name); };
    whenReady('Room3D', 'room3d-ready', api => {
      if (!current || current.station !== st) return;
      p3d = api.mount(document.getElementById('face3d'), { config: room, gcs0: (c.vitals || {}).gcs, stetho: Carriere.GRADES[stethoActuel()].steto[1], look: c.look || {}, on: {
        act, say: t => hint(accord(t, c.patient.sex)),
        spot(gid, key) { st.spot(gid, key); if (guided()) { Sfx.good(); spots(); } },
        listen(back) { st.listen(back ? 'ex_ap' : 'ex_ac'); }, mute,
        probe: p => Sfx.probe(p), breath: (ph, dt, still, deep) => { Sfx.set({ deep }); if (still) Sfx.hush(); else Sfx.breathe(ph, dt); }, touch: () => Sfx.click(), cuff: sec => { Sfx.cuff(sec); hint('Le brassard se gonfle…'); },
        tension(k) { if (st.over) return; const d = x => (room.garde && c.vitals ? st.v[x] - c.vitals[x] : 0), pk = (room.pa || {})[k], [a, b] = pk ? [Math.round(pk[0] + d('pas')), Math.round(pk[1] + d('pad'))] : [Math.round(st.v.pas), Math.round(st.v.pad)]; did(`Tension au bras ${side(k)}`); st.say(`💪 PA au bras ${side(k)} : ${a}/${b} mmHg.`); if (!room.poulsBas) both(arms.pa, k); },
        pulse(k, site) { if (st.over || paused) return; const key = 'pouls' + (site || '') + k; if (lastAct.id === key && Date.now() - lastAct.t < 5000) return feel(k, site); lastAct = { id: key, t: Date.now() }; Sfx.click(); did(`Pouls ${(site ? SITES[site] : 'Radial').toLowerCase()} ${side(k)}`); feel(k, site); if (site) both(arms[site] = arms[site] || new Set(), k); else if (!room.poulsBas) both(arms.pouls, k); },
        tool(name) {
          $app.querySelectorAll('[data-tool]').forEach(b => b.classList.toggle('on', b.dataset.tool === name));
          if (name === 'stetho') hint('Pose le pavillon sur la peau, glisse pour le déplacer.');
          if (name === 'tensio') hint('Touche un bras pour poser le brassard.');
        },
        view(name) { if (name === 'dos' && room.enfant < 2 && !st.assis) { st.assis = true; hint('Son parent t’aide à l’asseoir et lui tient le buste.'); } $app.querySelector('.station').dataset.vue = name; $app.querySelectorAll('[data-view]').forEach(b => b.classList.toggle('on', b.dataset.view === name)); },
      } });
      if (!p3d) { stopStation(); return startStation(id, { ...opts, classic: true }); } // sinon l'ancien minuteur continuerait de tourner
      current.p3d = p3d;
      st.gates = ROOM_GATES; st.strict = room; st.guided = guided();
      st.onGate = gid => { if (gid === 'ex_pouls' && room.poulsBas) { p3d.setTool('main'); p3d.setView('jambes'); return; } if (gid === 'ex_pouls') { p3d.setTool('tensio'); p3d.setView('ensemble'); return; } p3d.setTool('stetho'); p3d.setView(gid === 'ex_ap' ? 'dos' : 'thorax'); };
      st.onExam = gid => setTimeout(() => current && current.station === st && p3d.geste(gid), 500);
      current.breath = text => {
        const n = NLP.normalize(text);
        if (/\b(bloqu\w*|reten\w*|arret\w*|coup\w*) .*(respir\w*|souffle|air)\b|\bne respirez plus\b|\ben apnee\b/.test(n)) { p3d.holdBreath(10); st.say('(' + IL + ' bloque sa respiration une dizaine de secondes.)'); return true; }
        if (/\b(respirez|inspirez|respire) .*(fort|fond|profond\w*|ample\w*|bouche|grand\w*)\b|\bgrande inspiration\b/.test(n)) { p3d.deepBreath(25); st.say('(' + IL + ' respire amplement, la bouche ouverte.)'); return true; }
        // « je palpe les pouls pédieux » : la pastille montre le côté droit, puis le gauche
        if (room.poulsBas && /^(maintenant |ensuite |puis |alors )?(je|j) (palpe|cherche|recherche|prends|verifie|examine|controle)\b.*\bpouls\b/.test(n) && !/\b(aboli\w*|absents?|presents?|percus?|faibles?|diminue\w*|sens|trouve)\b/.test(n)) {
          const list = [['femoral', /femora/], ['poplite', /poplit/], ['pedieux', /pedieu/]].filter(([, re]) => re.test(n)).flatMap(([s]) => (/\bdroite?s?\b/.test(n) ? ['D'] : /\bgauches?\b/.test(n) ? ['G'] : ['D', 'G']).map(k => [s, k]));
          if (list.length) { p3d.setTool('main'); p3d.setView('jambes'); st.say('✋ Regarde la pastille : elle bat comme le pouls sous tes doigts.'); list.forEach(([s, k], i) => setTimeout(() => { if (!current || current.station !== st || st.over) return; feel(k, s); }, i * 3500)); list.forEach(([s, k]) => both(arms[s] = arms[s] || new Set(), k)); return true; }
        }
        if (/\bpercut\w*/.test(n) && !/\b(lombaire|fosse|abdom\w*|ventre|reflexe|globe|hypogastr\w*|pubis|vessie)/.test(n)) { st.say('✋ ' + (room.percussion || 'Tu percutes le thorax de haut en bas : le son est le même des deux côtés.')); return true; }
        return false;
      };
      current.syncHelp = () => { st.guided = guided(); p3d.showHints(guided()); spots(); };
      muteUi();
      p3d.setTool('main'); p3d.setView('ensemble'); current.syncHelp();
      hint('Touche le patient, le scope ou le matériel. Tu peux toujours parler ou écrire.');
      push({ who: 'system', text: '🩺 Comme en stage : on ne te donne pas les réponses. Examine, puis dis ce que tu trouves (« j’entends… », « il n’y a pas de… »).' });
      refresh();
    });
    $app.querySelectorAll('[data-tool]').forEach(b => b.onclick = () => pick(b.dataset.tool));
    $app.querySelectorAll('[data-view]').forEach(b => b.onclick = () => { Sfx.click(); p3d && p3d.setView(b.dataset.view); });
  }

  function push(m) {
    // Message qui en remplace un autre (« 🤖 Je réfléchis… » → réponse de l'IA)
    if (m.replace) { $log.querySelector(`[data-mid="${m.replace}"]`)?.remove(); if (!m.text) return; }
    const el = document.createElement('div');
    if (m.mid) el.dataset.mid = m.mid;
    const cls = m.who + (m.alert ? ' alert' : '');
    el.className = 'msg ' + cls;
    const label = { you: 'Vous', patient: speakerLabel, companion: c.geste ? c.geste.accomp : speakerLabel, nurse: 'Infirmier·e', result: '📋 Résultat' + (m.title ? ' — ' + m.title : '') }[m.who];
    el.innerHTML = (label ? `<span class="who">${esc(label)}<span class="time">${fmt(st.t)}</span></span>` : '') + (m.media
      ? `<button class="btn primary media-btn">${m.media.ecg ? '📈 Ouvrir l’ECG' : '🩻 Ouvrir l’image'}</button><details class="reading"><summary>Lecture (après la tienne)</summary>${esc(m.text)}</details>`
      : esc(m.text));
    if (m.media) el.querySelector('.media-btn').onclick = () => openMedia(m.media, m.title);
    if (m.suggest) {
      // « Tu voulais dire… » : un clic joue l'action et l'app retient la formulation pour la prochaine fois.
      const box = document.createElement('div');
      box.className = 'suggest';
      for (const sg of m.suggest) {
        const b = document.createElement('button');
        b.className = 'chip'; b.type = 'button'; b.textContent = sg.label;
        b.onclick = () => { if (st.over) return; el.textContent = '✓ Compris comme : ' + sg.label + ' (retenu pour la prochaine fois)'; st.input(m.src, { force: sg.id }); };
        box.appendChild(b);
      }
      const no = document.createElement('button');
      no.className = 'chip ghost sg-none'; no.type = 'button'; no.textContent = 'Aucune';
      no.onclick = () => box.remove();
      box.appendChild(no);
      el.appendChild(box);
    }
    $log.appendChild(el);
    $log.scrollTop = $log.scrollHeight;
    if (settings.tts && (m.who === 'patient' || m.who === 'companion')) {
      current && current.micPause && current.micPause();
      const self = m.who === 'patient' && p3d;
      Voice.speak(m.text, c.voice, { weak: st.severity() === 'critical',
        onstart: self ? () => p3d.talk(true) : p3d && p3d.parent ? () => p3d.parent(true) : null, onend: self ? () => p3d.talk(false) : p3d && p3d.parent ? () => p3d.parent(false) : null });
      if (self) p3d.talkFor(Math.min(15000, 900 + m.text.length * 70) * 1.6); // filet si la synthèse ne signale pas sa fin
    } else if (m.who === 'companion' && p3d && p3d.parent) {
      p3d.parent(Math.min(12000, 700 + m.text.length * 55));
    } else if (m.who === 'patient' && p3d) {
      p3d.talkFor(Math.min(12000, 700 + m.text.length * 55));
    }
  }

  st.on(msgs => { msgs.forEach(push); refresh(); if (st.over) endStation(); });

  const subj = c.patient.age < 15 ? "L'enfant" : c.patient.sex === 'F' ? 'La patiente' : 'Le patient';
  push({ who: 'narrator', text: c.appel ? '📞 Ça sonne… Votre correspondant décroche.' : c.geste ? `🧤 ${c.geste.t}. Dites chaque étape à voix haute, dans l’ordre.${c.geste.mat.length ? ' ' + (c.geste.matMot || 'Votre matériel est à choisir sur le chariot 🧰, avant de commencer le geste.') : ''}` : c.format === 'interpretation'
    ? '🔬 Station d’interprétation : le document est dans le panneau « 📄 Documents ». Analysez-le à voix haute, l’examinateur vous écoute.'
    : noPatient ? '🗒️ Station sans patient : les examinateurs vous écoutent sans répondre. Exprimez votre raisonnement à voix haute ; les données sont sur la vignette (📋).'
    : c.stationType === 'PSS' ? `Vous entrez dans le box. ${subj} est là, une infirmière vous assiste : donnez-lui vos consignes.`
    : `Vous entrez dans la salle. ${subj} ${c.speaker ? 'est accompagné' + (c.patient.sex === 'F' && c.patient.age >= 15 ? 'e' : '') + ' de ' + c.speaker.label.replace(/^(Père|Mère|Fille|Conjoint)$/, m => ({ Père: 'son père', Mère: 'sa mère', Fille: 'sa fille', Conjoint: 'son conjoint' })[m]) + '.' : 'vous attend.'}` });

  if (c.appel) {
    push({ who: 'companion', text: c.appel.allo });
    st.occupe = () => !!$input.value.trim() || Voice.isSpeaking() || !$modal.hidden;
    document.getElementById('btn-avous').onclick = () => { if (st.over) return; push({ who: 'you', text: 'Qu’en pensez-vous ?' }); st.input('Qu’en pensez-vous ?'); };
  }

  if (c.geste) {
    const G = c.geste, choix = new Set(), ordre = G.mat.concat(G.leurres).sort(() => Math.random() - .5), $c = document.getElementById('btn-chariot');
    document.getElementById('btn-fini').onclick = () => { if (!st.over) Geste.finir(st); };
    if ($c) $c.onclick = () => {
      if (st.over) return;
      openModal(`<h2>🧰 Le chariot</h2><p class="muted small">${st.ge && st.ge.plateau ? 'Votre plateau est posé.' : 'Touchez ce que vous mettez sur votre plateau. Il y a des intrus.'}</p>
        <div class="chariot">${ordre.map(k => { const [i, l] = G.M(k); return `<button data-mat="${k}" aria-pressed="${choix.has(k)}" ${st.ge && st.ge.plateau ? 'disabled' : ''}><span>${i}</span>${esc(l)}</button>`; }).join('')}</div>
        <div class="row">${st.ge && st.ge.plateau ? '' : '<button class="btn primary" id="m-plateau">Poser mon plateau</button>'}<button class="btn" id="m-close">Fermer</button></div>`);
      document.getElementById('m-close').onclick = closeModal;
      const n = document.getElementById('m-plateau'), maj = () => { if (n) { n.disabled = !choix.size; n.textContent = `Poser mon plateau (${choix.size})`; } };
      maj();
      document.querySelectorAll('.chariot [data-mat]').forEach(b => b.onclick = () => { const k = b.dataset.mat; choix.has(k) ? choix.delete(k) : choix.add(k); b.setAttribute('aria-pressed', choix.has(k)); maj(); });
      if (n) n.onclick = () => { closeModal(); Geste.plateau(st, choix); $c.classList.remove('primary'); };
    };
  }

  // Moniteur (seulement si le patient a des constantes)
  let anim = null;
  if (hasMon) {
    const canvas = document.createElement('canvas');
    document.getElementById('mon-wave').appendChild(canvas);
    anim = startEcg(canvas, st);
  }
  $app.querySelectorAll('[data-doc]').forEach(b => b.onclick = () => openDoc(c.docs[+b.dataset.doc]));
  if (c.icono) { const ob = document.getElementById('btn-icono'); ob.onclick = () => openMedia(c.icono.media, c.icono.what, true); setTimeout(() => openMedia(c.icono.media, c.icono.what, true), 300); }
  if (c.docs.length && c.format === 'interpretation') setTimeout(() => openDoc(c.docs[0]), 300);

  let rappel = false;
  function refresh() {
    const r = st.remaining, $t = document.getElementById('timer');
    if (!$t) return;
    $t.textContent = st.timed ? fmt(r) : fmt(st.t);
    $t.classList.toggle('low', st.timed && r <= 60);
    const v = st.v, rd = Math.round;
    const show = st.scoped, kid = c.patient.age < 3;
    const cell = (k, label, val, alarm) => `<div class="vital ${k} ${show && alarm ? 'alarm' : ''}"><span>${label}</span><b>${show ? val : '--'}</b></div>`;
    if (hasMon) document.getElementById('vitals').innerHTML =
      cell('fc', 'FC', st.arrest ? 'FV' : rd(v.fc), st.arrest || (kid ? v.fc > 180 || v.fc < 90 : v.fc > 120 || v.fc < 50)) +
      cell('pa', 'PA', st.arrest ? '--' : `${rd(v.pas)}/${rd(v.pad)}`, st.arrest || (kid ? v.pas < 65 : v.pas < 90 || v.pas > 180)) +
      cell('spo2', 'SpO₂', rd(v.spo2), v.spo2 < 92) +
      cell('fr', 'FR', rd(v.fr), kid ? v.fr > 60 : v.fr > 25) +
      cell('temp', 'T°', v.temp != null ? v.temp.toFixed(1) : '--', v.temp >= 38.5) +
      cell('gcs', 'GCS', v.gcs != null ? rd(v.gcs) : '--', v.gcs != null && v.gcs < 13);
    const $p = document.getElementById('pending');
    const pend = st.pending.slice().sort((a, b) => a.at - b.at);
    $p.hidden = !pend.length;
    $p.innerHTML = pend.length ? `<b>⏳ En cours${paused ? ' (suspendu)' : ''} :</b> ` + pend.map(p => `<span class="pend-item">${esc(p.label)} <em>${fmt(Math.max(0, p.at - st.t))}</em></span>`).join('') : '';
    const sev = st.severity();
    if (p3d) {
      const relief = ['tt_morphine', 'tt_antalgique', 'tt_ains', 'tt_nitres', ...((c.look && c.look.reliefBy) || [])];
      p3d.update({ sev, scoped: st.scoped, paused, pad: v.pad, arrest: !!st.arrest, spo2: v.spo2, pas: v.pas, fr: v.fr, fc: v.fc, temp: v.temp ?? 37, gcs: v.gcs ?? 15,
        relieved: relief.some(id => st.done.has(id)), stabilized: st.factor <= 0 });
    }
    if (room) document.getElementById('stage-mute').hidden = !st.scoped;
    if (room && st.timed && !rappel && r <= 60 && !st.over) { rappel = true; push({ who: 'system', text: '⏱️ Il reste 1 minute. Veux-tu ajouter quelque chose à ton examen ?' }); }
    if (room) document.querySelector('.station .monitor')?.classList.toggle('off', !st.scoped);
    if (room) Sfx.set({ fc: v.fc, fr: v.fr, spo2: v.spo2, scoped: st.scoped, arrest: !!st.arrest, paused, irreg: !!room.irregulier });
    document.getElementById('avatar').className = 'avatar ' + sev;
    document.getElementById('mood').textContent = { ok: '', warn: 'Semble inconfortable', critical: '⚠️ État préoccupant', arrest: '⛔ ARRÊT CARDIAQUE' }[sev];
  }
  let paused = false;
  refresh();

  const timer = setInterval(() => { if (!paused) st.tick(); refresh(); }, 1000);
  current = { station: st, timer, anim, p3d, garde: opts.garde };
  if (room) { Sfx.enable(settings.sfx); Sfx.start(); }

  document.getElementById('composer').onsubmit = e => {
    e.preventDefault();
    const text = $input.value.trim();
    if (!text || st.over) return;
    $input.value = '';
    push({ who: 'you', text });
    if (current.breath && current.breath(text)) return;
    st.input(text);
  };
  const MIC_BROWSERS = 'Ouvre l’app dans Chrome ou Safari (sur iPhone/iPad : Safari). En attendant, tu peux écrire.';
  const micMsg = text => push({ who: 'system', text: '🎤 ' + text });
  // Micro en mode conversation : il reste allumé d'une phrase à l'autre jusqu'à ce qu'on reclique dessus.
  // Il se coupe juste pendant que le patient parle (sinon il s'entendrait lui-même), puis se rallume.
  let micOn = false, micTimer = null;
  const alive = () => current && current.station === st && !st.over;
  function micOff() { micOn = false; clearTimeout(micTimer); $mic.classList.remove('on', 'wait'); $mic.title = 'Parler'; Voice.stop(); }
  function micAgain(delay = 250) {
    clearTimeout(micTimer);
    if (!micOn || !alive()) { if (!alive()) micOff(); return; }
    micTimer = setTimeout(() => {
      if (!micOn || !alive()) return;
      if (Voice.isSpeaking && Voice.isSpeaking()) { $mic.classList.add('wait'); return micAgain(300); } // on attend que le patient ait fini
      $mic.classList.remove('wait');
      if (!Voice.isListening()) listenOnce(false);
    }, delay);
  }
  current.micPause = () => { if (micOn && Voice.isListening()) Voice.stop(); }; // appelé quand le patient se met à parler
  function listenOnce(first) {
    let heard = false, failed = false;
    const ok = Voice.listen({
      keepSpeech: !first,
      onInterim: t => { heard = true; $input.value = t; },
      onFinal: t => { heard = true; $input.value = t; if (settings.autoSend) document.getElementById('composer').requestSubmit(); },
      onEnd: () => {
        if (failed) return;
        // Sans envoi automatique, on garde l'ancien fonctionnement (une phrase, puis on relit avant d'envoyer).
        if (!settings.autoSend) { micOff(); if (!heard) micMsg('Je n’ai rien entendu. Vérifie que le bon micro est choisi, puis réessaie en parlant juste après avoir appuyé.'); return; }
        micAgain(heard ? 400 : 150);
      },
      onError: err => {
        if (err === 'no-speech' || err === 'aborted') return; // silence ou coupure volontaire : on relance simplement
        failed = true; micOff();
        if (err === 'not-allowed' || err === 'service-not-allowed') micMsg('Le micro est refusé. Autorise-le pour ce site (icône du cadenas à côté de l’adresse), puis recharge la page. Sur Safari Mac, il faut aussi que Siri / la dictée soit activée dans les Réglages. ' + MIC_BROWSERS);
        else if (err === 'network') micMsg('La reconnaissance vocale a besoin d’Internet et n’a pas pu joindre son service. ' + MIC_BROWSERS);
        else if (err === 'audio-capture') micMsg('Aucun micro détecté. Branche ou choisis un micro dans les réglages du Mac.');
        else micMsg('La dictée a échoué (' + err + '). ' + MIC_BROWSERS);
      },
    });
    if (!ok && first) micOff();
  }
  $mic.onclick = () => {
    if (micOn) { micOff(); return; }
    if (Voice.unsupportedBrowser()) { micMsg(`La dictée vocale ne marche pas dans ${Voice.unsupportedBrowser()} (le navigateur n’a pas accès au service de reconnaissance vocale). ${MIC_BROWSERS}`); return; }
    Voice.hush();
    micOn = true;
    $mic.classList.add('on');
    $mic.title = settings.autoSend ? 'Micro allumé : reclique pour le couper' : 'Parler';
    listenOnce(true);
  };
  document.getElementById('pause').onclick = e => {
    paused = !paused;
    e.currentTarget.textContent = paused ? '▶️' : '⏸';
    if (paused) push({ who: 'system', text: '⏸ Pause : le temps, le patient et les résultats d’examens sont suspendus. (Le jour de l’examen, pas de pause !)' });
    refresh();
  };
  document.getElementById('finish').onclick = () => confirmModal(opts.garde ? opts.garde.hopital ? 'Finir la visite ? Tu pourras ensuite prescrire dans son dossier.' : 'Terminer la prise en charge de ce patient ? La correction t’attendra au bilan de garde.' : st.strict ? 'Veux-tu ajouter quelque chose à ton examen ? Sinon, on termine et tu vois la correction.' : 'Terminer la station maintenant et voir la correction ?', 'Terminer', () => { st.over = true; endStation(); });
  document.getElementById('quit').onclick = () => opts.garde ? confirmModal(opts.garde.hopital ? 'Sortir sans finir ? La visite ne sera pas comptée.' : c.geste ? 'Sortir sans finir le geste ?' : 'Sortir sans finir ? Ce patient restera en salle d’attente et le temps passé compte.', 'Sortir', () => { const t = st.t; stopStation(); opts.garde.quitter(t); }) : confirmModal('Quitter la station sans correction ?', 'Quitter', renderHome);
  if (c.dx) document.getElementById('btn-dx').onclick = () => openDx(st);
  if (c.write) document.getElementById('btn-write').onclick = () => openWrite(st);
  document.getElementById('btn-vignette').onclick = () => {
    openModal(`<div class="vignette">${vignetteHtml(c)}</div><div class="row"><button class="btn primary" id="m-close">Fermer</button></div>`);
    document.getElementById('m-close').onclick = closeModal;
  };
  if (c.appel || c.geste) document.getElementById('btn-help').remove(); // la liste donnerait les réponses
  else document.getElementById('btn-help').onclick = e => {
    settings.help = !settings.help; saveSettings();
    const h = document.getElementById('help'); h.hidden = !settings.help;
    e.currentTarget.textContent = settings.help ? '💡 Masquer l’aide' : '💡 Aide';
    if (settings.help) renderHelp(h, st);
    if (current.syncHelp) current.syncHelp(); // foyers dessinés sur le thorax (sauf niveau ECOS)
  };
  document.getElementById('btn-tts').onclick = e => {
    settings.tts = !settings.tts; saveSettings(); if (!settings.tts) Voice.hush();
    e.currentTarget.textContent = (settings.tts ? '🔊' : '🔇') + ' Voix';
  };
  if (settings.help && !c.appel && !c.geste) renderHelp(document.getElementById('help'), st);
  if (matchMedia('(pointer: fine)').matches) $input.focus();
}

function renderHelp(el, st) {
  const groups = {};
  st.intents.filter(i => !i.clarify && !i.docOnly && !i.own).forEach(i => (groups[i.cat] = groups[i.cat] || []).push(i));
  el.innerHTML = '<div class="small muted">Ce que l’app sait reconnaître (formule-le avec tes mots) :</div>' +
    Object.entries(groups).map(([cat, list]) => `<h4>${CATS[cat].icon} ${CATS[cat].label}</h4>${list.map(i => `<span class="chip">${esc(i.label)}</span>`).join('')}`).join('');
}

function startEcg(canvas, st) {
  const ctx = canvas.getContext('2d');
  let x = 0, last = performance.now(), phase = 0, raf, prevY = null;
  function size() {
    const dpr = devicePixelRatio || 1;
    canvas.width = canvas.clientWidth * dpr; canvas.height = canvas.clientHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = '#05090b'; ctx.fillRect(0, 0, canvas.clientWidth, canvas.clientHeight);
  }
  size(); addEventListener('resize', size);
  function wave(p) { // p ∈ [0,1) : un battement
    const g = (c, w, a) => a * Math.exp(-((p - c) ** 2) / (2 * w * w));
    return g(.18, .025, .12) - g(.30, .008, .12) + g(.32, .01, 1) - g(.345, .01, .28) + g(.56, .045, .25);
  }
  function frame(now) {
    const W = canvas.clientWidth, H = canvas.clientHeight, dt = Math.min(64, now - last); last = now;
    const speed = 70; // px/s
    const steps = Math.max(1, Math.round(dt / 8));
    for (let s = 0; s < steps; s++) {
      const ddt = dt / steps / 1000;
      x += speed * ddt;
      if (x > W) { x = 0; prevY = null; }
      let y;
      if (!st.scoped) y = H / 2;
      else if (st.arrest) { phase += ddt; y = H / 2 - (Math.sin(phase * 31) * .3 + Math.sin(phase * 47 + 1) * .25 + Math.sin(phase * 13) * .2) * H * .45; }
      else { phase = (phase + ddt * (st.v.fc / 60)) % 1; y = H * .72 - wave(phase) * H * .6; }
      ctx.fillStyle = '#05090b'; ctx.fillRect(x, 0, 14, H);
      ctx.strokeStyle = st.scoped ? (st.arrest ? '#ff4d4d' : '#39e07a') : '#2a3b40'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(x - speed * ddt, prevY ?? y); ctx.lineTo(x, y); ctx.stroke();
      prevY = y;
    }
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
  return () => { cancelAnimationFrame(raf); removeEventListener('resize', size); };
}

function whenReady(name, event, fn) {
  if (window[name]) return setTimeout(() => fn(window[name]), 0);
  addEventListener(event, () => fn(window[name]), { once: true });
}
const whenPatient3D = fn => whenReady('Patient3D', 'patient3d-ready', fn);

function stopStation() {
  if (!current) return;
  clearInterval(current.timer); current.anim && current.anim(); current.p3d && current.p3d.dispose(); Sfx.stop(); Voice.hush(); Voice.stop();
  current = null;
}

function endStation() {
  if (!current) return;
  const st = current.station, enGarde = current.garde;
  stopStation();
  const res = st.result();
  if (enGarde && enGarde.hopital) return setTimeout(() => enGarde.fini(res, st.t), 400); // visite de l'hôpital vivant : notée dans la semaine, pas dans la progression
  const avant = maCarriere();
  const p = { ...(progress[st.c.id] || { best: 0, attempts: 0 }) };
  const isBest = !p.attempts || res.score20 >= p.best;
  p.attempts++; p.best = Math.max(p.best, res.score20); p.last = res.score20; p.date = Date.now();
  progress[st.c.id] = p; store.set('progress', progress);
  if (Cloud.loggedIn) Cloud.saveResult(st.c.id, p, isBest ? resultDetail(res) : null)
    .catch(e => toast('Score gardé sur l’appareil mais pas envoyé en ligne (' + e.message + '). Il sera renvoyé à la prochaine ouverture.'));
  if (enGarde) return setTimeout(() => enGarde.fini(res, st.t), st.dead ? 1500 : 400);
  const gains = carteGains(avant, maCarriere());
  setTimeout(() => renderDebrief(st.c, res, gains), st.dead ? 1500 : 400);
}

// ───────────────────────── Débrief ─────────────────────────
function renderDebrief(c, r, gains = '') {
  const s = SVC[c.service];
  const pct = Math.round(r.score20 * 5);
  const color = r.score20 >= 14 ? 'var(--green)' : r.score20 >= 10 ? 'var(--amber)' : 'var(--red)';
  const verdict = r.dead ? 'Patient décédé' : r.score20 >= 16 ? 'Excellent 👏' : r.score20 >= 12 ? 'Station validée' : r.score20 >= 10 ? 'Juste' : 'À retravailler';
  const order = ['saed_s', 'saed_a', 'saed_e', 'saed_d', 'pr_avant', 'pr_mat', 'pr_geste', 'pr_apres', 'com', 'interro', 'exam', 'para', 'raison', 'ttt', 'ecrit'];
  const rows = order.filter(k => r.cats[k]).map(k => {
    const items = r.items.filter(i => i.cat === k);
    return `<tr class="cat"><td colspan="2">${CATS[k].icon} ${CATS[k].label}</td><td class="pts">${fmtPts(r.cats[k].earned)}/${fmtPts(r.cats[k].max)}</td></tr>` +
      items.map(i => `<tr><td>${i.got === i.pts ? '<span class="ok">✓</span>' : i.got > 0 ? '<span class="half">½</span>' : '<span class="ko">✗</span>'}</td>
        <td>${esc(i.label)}${i.crit ? ' <span class="badge ecos">clé</span>' : ''}<span class="note">${esc(i.note)}</span></td>
        <td class="pts">${fmtPts(i.got)}/${fmtPts(i.pts)}</td></tr>`).join('');
  }).join('');
  $app.innerHTML = `
  <div class="debrief">
    <button class="btn ghost" id="home">← Retour à l'hôpital</button>
    ${r.dead ? '<div class="dead-banner">💀 Le patient est décédé pendant la station. Dans la vraie vie, cette erreur aurait été fatale : c’est exactement pour ça qu’on s’entraîne ici.</div>' : ''}
    <div class="card">
      <div class="score-hero">
        <div class="score-ring" style="--p:${pct};--sc:${color}"><div><b>${r.score20.toFixed(1)}</b><span>/ 20</span></div></div>
        <div>
          <div class="small muted">${c.domain ? DOMAINS[c.domain].icon + ' ' + esc(DOMAINS[c.domain].label) : s.icon + ' ' + esc(s.name) + ' · cas complet'} · ${LEVELS[c.level]} · durée ${fmt(r.time)}</div>
          <div class="verdict">${verdict}</div>
          <div class="muted">${c.dx ? 'Diagnostic' : 'Station'} : <b>${esc(c.title)}</b></div>
          ${c.sdd.length ? `<div class="sdd-chips">${c.sdd.map(n => `<span class="chip sdd">${esc(sddLabel(n))}</span>`).join('')}</div>` : ''}
          ${r.penTotal ? `<div class="small" style="color:var(--red)">Pénalités : −${fmtPts(r.penTotal)} point(s)</div>` : ''}
        </div>
      </div>
      ${r.missedCrit.length ? `<div class="crit-box"><b>Éléments clés manqués :</b><ul>${r.missedCrit.map(i => `<li>${esc(i.label)}</li>`).join('')}</ul></div>` : ''}
    </div>

    ${gains}
    <div class="card">
      <h3>Par compétence</h3>
      <div class="bars">${order.filter(k => r.cats[k]).map(k => {
        const v = r.cats[k], pc = v.max ? Math.round(v.earned / v.max * 100) : 0;
        return `<div class="bar-row"><span>${CATS[k].icon} ${CATS[k].label}</span><div class="bar"><i style="width:${pc}%"></i></div><span class="pts">${pc} %</span></div>`;
      }).join('')}</div>
    </div>

    ${c.dx ? `<div class="card">
      <h3>Diagnostic</h3>
      <div class="dx-compare">
        <div><small>Ta réponse</small>${r.dx ? esc(r.dx.text) + (r.dx.level === 'full' ? ' ✅' : r.dx.level === 'partial' ? ' 🟠' : ' ❌') : '<i>Aucun diagnostic annoncé</i>'}</div>
        <div><small>Attendu</small>${esc(c.dx.label)}</div>
      </div>
    </div>` : ''}
    ${c.write ? `<div class="card"><h3>📝 Ton document</h3>${r.doc ? `<pre class="doc-out">${esc(r.doc)}</pre>` : '<p class="muted">Aucun document remis.</p>'}
      ${c.write.model ? `<details class="model"><summary>Voir un exemple de document attendu</summary><pre class="doc-out">${esc(c.write.model)}</pre></details>` : ''}</div>` : ''}

    <div class="card">
      <h3>Grille de correction</h3>
      <table class="grid-table">${rows}</table>
    </div>

    ${r.examen ? `<div class="card"><h3>🩺 Ton examen, geste par geste</h3><div class="exam-recap">${r.examen.map(e => `<div>
      <b>${e.note === 1 ? '✅' : e.note === 0.5 ? '🟠' : e.note === 0 ? '❌' : e.fait ? '👁️' : '➖'} ${esc(e.nom)}</b>
      ${e.places ? `<p class="places">${e.fait ? e.places.map(x => `<span class="${x.ok ? 'ok' : 'ko'}">${x.ok ? '✓' : '✗'} ${esc(x.nom)}</span>`).join('') : '<span class="ko">Non ausculté</span>'}</p>` : e.fait ? '' : '<p class="muted">Non fait</p>'}
      ${e.dit ? `<p><small>Tu as dit</small> « ${esc(e.dit)} »</p>` : ''}
      ${e.pourquoi ? `<p>${esc(e.pourquoi)}</p>` : ''}
      <p><small>À trouver</small> ${esc(e.attendu)}</p></div>`).join('')}</div>
      ${r.notes.length ? `<details><summary class="small muted">Tout ce que tu as constaté à voix haute (${r.notes.length})</summary><ul class="small">${r.notes.map(x => `<li>${fmt(x.t)} : « ${esc(x.text)} »</li>`).join('')}</ul></details>` : ''}</div>` : ''}

    ${r.pens.length ? `<div class="card"><h3>⚠️ Actions inappropriées ou dangereuses</h3><ul class="pen-list">${r.pens.map(p =>
      `<li><b>${esc(p.label)}</b> (−${fmtPts(p.pen)}) : ${esc(p.why)}</li>`).join('')}</ul></div>` : ''}

    <div class="card correction"><h2>Correction</h2>${c.debrief}
      <p class="small muted" style="margin-top:1.2em">📚 Références : ${esc(c.refs)}</p></div>

    <div class="card">
      <h3>Signaler une erreur / améliorer le cas</h3>
      ${r.unrecognized.length ? `<p class="small">Phrases que l’app n’a pas comprises pendant ta station :</p><ul class="small">${r.unrecognized.map(u => `<li>« ${esc(u)} »</li>`).join('')}</ul>` : '<p class="small muted">Toutes tes phrases ont été comprises.</p>'}
      <textarea id="report" placeholder="Une erreur médicale, une réponse bizarre, une question mal comprise ? Note-la ici."></textarea>
      <div class="actions-row" style="margin-top:8px"><button class="btn" id="copy-report">📋 Copier le signalement</button><span class="small muted" id="copied"></span></div>
    </div>

    <div class="actions-row">
      <button class="btn primary big" id="retry">↻ Refaire cette station</button>
      ${Cloud.enabled ? '<button class="btn big" id="challenge">🎯 Défier mes amis</button>' : ''}
      ${(STATIONS_OF[c.caseId || c.id] || []).length ? '<button class="btn big" id="patient">🧑 Les autres stations de ce patient</button>' : ''}
      <button class="btn big" id="home2">🏥 Retour à l'hôpital</button>
    </div>
  </div>`;
  document.getElementById('home').onclick = renderHome;
  document.getElementById('home2').onclick = renderHome;
  const $vc = document.getElementById('voir-carriere'); if ($vc) $vc.onclick = renderCarriere;
  document.getElementById('retry').onclick = () => renderBrief(c.id);
  const $pt = document.getElementById('patient'); if ($pt) $pt.onclick = () => renderPatient(c.caseId || c.id);
  const $ch = document.getElementById('challenge');
  if ($ch) $ch.onclick = () => openChallenge(c);
  document.getElementById('copy-report').onclick = async () => {
    const txt = `Signalement — cas « ${c.id} » (${c.title})\nScore : ${r.score20}/20\n` +
      (r.unrecognized.length ? `Phrases non comprises :\n${r.unrecognized.map(u => '- ' + u).join('\n')}\n` : '') +
      `Remarque : ${document.getElementById('report').value || '(aucune)'}`;
    try { await navigator.clipboard.writeText(txt); document.getElementById('copied').textContent = 'Copié ✔'; }
    catch { document.getElementById('report').value = txt; document.getElementById('copied').textContent = 'Sélectionne et copie le texte ci-dessus.'; }
  };
  window.scrollTo(0, 0);
}
const fmtPts = n => (Math.round(n * 100) / 100).toString().replace('.', ',');

// ───────────────────────── Modales ─────────────────────────
const $modal = document.getElementById('modal'), $mbody = document.getElementById('modal-body');
function openModal(html) { $mbody.innerHTML = html; $modal.hidden = false; }
function closeModal() { $modal.hidden = true; $mbody.innerHTML = ''; $modal.querySelector('.modal-card').classList.remove('wide'); }
$modal.addEventListener('click', e => { if (e.target === $modal && !$modal.dataset.surp) closeModal(); });

function confirmModal(text, okLabel, onOk) {
  openModal(`<p>${esc(text)}</p><div class="row"><button class="btn" id="m-cancel">Annuler</button><button class="btn primary" id="m-ok">${esc(okLabel)}</button></div>`);
  document.getElementById('m-cancel').onclick = closeModal;
  document.getElementById('m-ok').onclick = () => { closeModal(); onOk(); };
}

// Document fourni (biologie, ECG, compte rendu…) : le HTML vient des fichiers de cas, écrits par nous.
// Vrai document (ECG ou imagerie), en grand. `exam` : station d'iconographie (pas de lecture affichée).
function openMedia(m, title, exam) {
  openModal(`<h3>${m.ecg ? '📈' : '🩻'} ${esc(title || 'Document')}</h3><div id="media-box"></div>
    <div class="row"><button class="btn primary" id="m-close">Fermer</button></div>`);
  $modal.querySelector('.modal-card').classList.add('wide');
  const box = document.getElementById('media-box');
  if (m.ecg) ECG.view(box, m.ecg);
  else box.innerHTML = `<figure class="media-img"><img src="${m.img}" alt="${esc(title || 'Imagerie')}"><figcaption class="small muted">${esc(m.credit || '')}${m.page ? ` · <a href="${esc(m.page)}" target="_blank" rel="noopener">source</a>` : ''}</figcaption></figure>`;
  document.getElementById('m-close').onclick = closeModal;
}
function openDoc(d) {
  openModal(`<h3>📄 ${esc(d.title)}</h3><div class="doc-view">${d.html}</div><div class="row"><button class="btn primary" id="m-close">Fermer</button></div>`);
  document.getElementById('m-close').onclick = closeModal;
}

// Rédaction (ordonnance, certificat, courrier) : corrigée par repérage des éléments attendus dans le texte.
function openWrite(st) {
  const w = st.c.write;
  openModal(`<h3>📝 ${esc(w.label)}</h3>
    <p class="small muted">Rédige comme sur papier. Seule la dernière version remise compte. ${esc(w.hint || '')}</p>
    <textarea id="w-text" class="write-area" spellcheck="true">${esc(st.docText ?? w.tpl ?? '')}</textarea>
    <div class="row"><button class="btn" id="m-cancel">Annuler</button><button class="btn primary" id="w-ok">Remettre le document</button></div>`);
  const ta = document.getElementById('w-text');
  ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length);
  document.getElementById('m-cancel').onclick = closeModal;
  document.getElementById('w-ok').onclick = () => { st.writeDoc(ta.value); closeModal(); };
}

function openDx(st) {
  openModal(`<h3>🧠 Ton hypothèse diagnostique principale</h3>
    <p class="small muted">Sois précis (ex. « pneumopathie aiguë communautaire » plutôt que « infection »). Tu peux la modifier jusqu’à la fin : seule la dernière compte.</p>
    <form id="dx-form"><input type="text" id="dx-input" placeholder="Mon diagnostic…" value="${st.dx ? esc(st.dx.text) : ''}" autocomplete="off">
    <div class="row"><button type="button" class="btn" id="m-cancel">Annuler</button><button class="btn primary">Valider</button></div></form>`);
  const inp = document.getElementById('dx-input'); inp.focus();
  document.getElementById('m-cancel').onclick = closeModal;
  document.getElementById('dx-form').onsubmit = e => { e.preventDefault(); if (inp.value.trim()) st.setDx(inp.value.trim()); closeModal(); };
}

// Choix du patient à examiner : le motif seulement, jamais le diagnostic
function renderChambres() {
  stopStation();
  const list = Object.keys(ROOMS).map(id => STATIONS.find(s => s.id === id)).filter(Boolean);
  $app.innerHTML = `<div class="debrief ecoute"><button class="btn ghost" id="home">← Retour à l'hôpital</button>
    <h2>🎮 Chambre 3D</h2><p class="muted">Pas d’aide, pas de réponse donnée : tu examines, tu dis ce que tu trouves, et tu vois au débrief si c’était juste.</p>
    <div class="sons">${list.map(s => `<button class="card chambre" data-id="${s.id}"><b>${esc(shortName(s))}, ${esc(s.patient.ageLabel || s.patient.age + ' ans')}</b><span class="muted">${esc(s.sdd[0] ? sddLabel(s.sdd[0]) : 'Examen clinique')}</span><span class="small">${LEVELS[s.level]}${progress[s.id] ? ` · meilleur score ${progress[s.id].best}/20` : ''}</span></button>`).join('')}</div></div>`;
  document.getElementById('home').onclick = () => renderHome();
  $app.querySelectorAll('.chambre').forEach(b => b.onclick = () => renderBrief(b.dataset.id));
  window.scrollTo(0, 0);
}
// Remise à zéro : scores, XP, grades, badges, série de jours, garde et semaine d'interne en cours. Les réglages, le compte et les groupes sont gardés.
function effaceSuivi() { perso.faits = {}; if (perso.maj) sauvePerso(); store.set('jours', []); store.set('stationJour', null); store.set('gardeRecents', []); garde = null; store.set('garde', null); bloc = null; store.set('bloc', null); imagerie = null; store.set('imagerie', null); dechoc = null; store.set('dechoc', null); samu = null; store.set('samu', null); reaG = null; store.set('rea', null); store.set('reaRecents', []); atel = null; store.set('atelier', null); store.set('atelierRecents', {}); mainsS = null; store.set('mains', null); store.set('mainsRecents', []); cabS = null; store.set('cabinet', null); store.set('cabSuites', {}); psyS = null; store.set('psy', null); store.set('psySuites', {}); maternite = null; store.set('maternite', null); nuitG = null; store.set('nuit', null); stage = null; store.set('hopital', null); autresStages = {}; store.set('hopitalAutres', null); delete settings.stetho; saveSettings(); }
function reinitialiser() {
  const n = Object.keys(progress).length, quoi = `Tu repars de zéro : ${n ? `${n} score${n > 1 ? 's' : ''}, ` : 'scores, '}XP, grade, badges, série de jours, histoire, garde et semaine d’interne en cours seront effacés. C’est définitif. Tes réglages sont gardés. `;
  confirmModal(quoi + (Cloud.loggedIn ? 'Ça vaut aussi pour ton compte, donc pour tes autres appareils et ton classement entre amis.' : Cloud.enabled ? 'Tu n’es pas connecté·e : si tu as un compte, connecte-toi d’abord, sinon ses anciens scores reviendront à la prochaine connexion.' : ''), 'Tout effacer', async () => {
    if (Cloud.loggedIn) { try { store.set('zero', await Cloud.deleteMyResults()); } catch (e) { toast('Rien n’a été effacé sur cet appareil, le compte ne répond pas : ' + e.message + '. Réessaie dans un moment.'); return; } }
    progress = {}; store.set('progress', progress); effaceSuivi(); renderHome(); toast('C’est remis à zéro. Bon courage !');
  });
}
function openSettings() {
  const row = (k, label, sub) => `<label class="setting"><span>${label}<small>${sub}</small></span><input type="checkbox" data-k="${k}" ${settings[k] ? 'checked' : ''}></label>`;
  openModal(`<h3>⚙️ Réglages</h3>
    <div class="setting"><span>Thème<small>Clair, sombre, ou comme ton appareil.</small></span>
      <span class="seg" role="group" aria-label="Thème">${['auto', 'light', 'dark'].map(t => `<button data-theme-set="${t}" class="${theme === t ? 'on' : ''}">${{ auto: 'Auto', light: 'Clair', dark: 'Sombre' }[t]}</button>`).join('')}</span></div>
    ${row('p3d', 'Patient en 3D', 'Visage réaliste animé (désactive-le si ton appareil rame).')}
    ${row('room', 'Chambre 3D', 'Examine le patient en cliquant, sur les stations d’examen, les cas complets et les gardes, adultes et enfants.')}
    ${row('sfx', 'Sons de la chambre', 'Auscultation, bips du scope, matériel. Un casque aide beaucoup.')}
    ${row('tts', 'Voix du patient', 'Le patient répond à voix haute (synthèse vocale de l’appareil).')}
    ${row('autoSend', 'Envoi automatique après dictée', 'Ta phrase dictée est envoyée dès que tu as fini de parler.')}
    ${row('timed', 'Chronomètre', 'Stations chronométrées comme à l’ECOS.')}
    ${row('ai', 'IA si l’app ne comprend pas', 'Avec un compte connecté : une phrase non comprise est envoyée à Google Gemini (offre gratuite), qui choisit l’action correspondante. Seule la phrase est envoyée, jamais ton nom.')}
    ${Surprises.reglage()}
    ${row('help', 'Aide pendant la station', 'Affiche la liste de ce que l’app reconnaît (désactivé = conditions réelles).')}
    <div class="row" style="justify-content:space-between;margin-top:12px">
      <button class="btn danger" id="reset">Repartir de zéro</button>
      <button class="btn primary" id="m-close">Fermer</button></div>`);
  $mbody.querySelectorAll('[data-k]').forEach(i => i.onchange = () => { settings[i.dataset.k] = i.checked; saveSettings(); });
  Surprises.brancher();
  $mbody.querySelectorAll('[data-theme-set]').forEach(b => b.onclick = () => {
    setTheme(b.dataset.themeSet);
    $mbody.querySelectorAll('[data-theme-set]').forEach(x => x.classList.toggle('on', x === b));
  });
  document.getElementById('m-close').onclick = () => { closeModal(); renderHome(); };
  document.getElementById('reset').onclick = reinitialiser;
}

// ───────────────────────── Démarrage ─────────────────────────
chargeGarde();
chargeBloc();
chargeImagerie();
chargeDechoc();
chargeSamu();
chargeMaternite();
chargeNuit();
chargeRea();
chargeAtelier(); chargeMains(); chargeCab(); chargePsy();
chargeStage();
chargePerso();
renderHome();
startCloud();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
