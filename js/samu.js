// SAMU (sorties : js/samu-cas.js ; lieux en 3D : js/samu3d.js) : l'appel, la route, les soins sur place, le transport. Les soins utilisent le moteur du déchocage (js/dechoc.js) : l'état est le même, avec S.sm en plus.
// S.sm : { phase: 'appel' | 'route' | 'lieu' | 'trajet', avant (secondes passées avant et en plus), q, cons, moyens, sacs, desc (sacs qu'on va chercher), vus (indices), dest, dep (heure du départ), rep (réponse à l'arrivée), surp }
const Samu = (() => {
  const CATS = { appel: ['📞', 'Répondre à l’appel'], lieu: ['🔎', 'Préparer et observer'], ...Dechoc.CATS, trans: ['🗣️', 'Diriger, orienter et transmettre'] }, ETAPES = [['appel', 'L’appel'], ['route', 'La route'], ['lieu', 'Sur place'], ['trajet', 'Le transport']], TRAJET = 150;
  const cas = S => SAMU_CAS[S.cas], N = t => Dechoc.norme(t), re = m => new RegExp(m), ACTE_SAC = Object.fromEntries(Object.entries(SAMU_SACS).flatMap(([k, s]) => s[3].map(a => [a, k])));
  const RQ = Object.fromEntries(Object.entries(SAMU_QUESTIONS).map(([k, x]) => [k, re(x[1])])), RC = Object.fromEntries(Object.entries(SAMU_CONSEILS).map(([k, x]) => [k, re(x[1])]));

  function nouveau(id, mode) {
    const S = Dechoc.nouveau(id, mode, { phase: 'appel', avant: 0, q: [], cons: [], moyens: null, sacs: [], desc: null, vus: [], dest: null, surp: [] });
    Dechoc.dit(S, 'Témoin', cas(S).appel.ouvre.replace(/^« | »$/g, '')); return S;
  }

  // ── L'appel : questions et conseils écrits librement ──
  function appel(S, brut) {
    const c = cas(S), A = c.appel, m = S.sm, nu = t => t.replace(/^« | »$/g, ''), rep = []; Dechoc.dit(S, 'toi', brut); m.avant += 10; let compris = false;
    for (const seg of N(brut).split(' . ').map(x => x.trim()).filter(Boolean)) {
      const qs = Object.keys(RQ).filter(k => RQ[k].test(seg)), cs = Object.keys(RC).filter(k => RC[k].test(seg)), question = /\?/.test(seg) || !cs.length;
      if (qs.length && question) { compris = true; for (const k of qs.slice(0, 3)) { if (!m.q.includes(k)) m.q.push(k); rep.push(nu(A.rep[k])); } continue; }
      for (const k of cs) { compris = true; const x = A.cons.find(q => q[0] === k); if (!m.cons.includes(k)) m.cons.push(k);
        if (x) rep.push(nu(x[3])); else if (A.non && A.non[0] === k) { rep.push('Euh… d’accord, si vous le dites.'); Dechoc.fauteDe(S, [`Conseil au téléphone : ${SAMU_CONSEILS[k][0].toLowerCase()}`, A.non[1], A.non[2]]); } else if (k === 'masser' && !c.arret) { rep.push('Le masser ? Mais il respire !'.replace('Le', c.p.sex === 'F' ? 'La' : 'Le').replace('il', c.p.sex === 'F' ? 'elle' : 'il')); Dechoc.fauteDe(S, ['Massage conseillé chez quelqu’un qui respire', 1, 'On demande d’abord si la personne répond, puis si elle respire normalement.']); } else rep.push('D’accord, je fais ça.'); }
    }
    Dechoc.dit(S, 'Témoin', compris ? [...new Set(rep)].join(' ') : /\b(bonjour|samu|allo|calme|ecoute)\b/.test(N(brut)) ? 'Oui, bonjour, faites vite s’il vous plaît !' : 'Je ne comprends pas, dites-le-moi plus simplement.'); return compris;
  }
  function envoyer(S, l) { const m = S.sm; m.moyens = l; m.duree = m.avant; m.phase = 'route'; m.avant += 60; Dechoc.dit(S, 'Régulation', l.includes('smur') ? 'C’est parti. Ton équipe t’attend à l’ambulance.' : 'Je préfère que ton équipe y aille aussi. L’ambulance t’attend.'); }
  function rappeler(S) { const m = S.sm; if (m.rappel) return false; m.rappel = 1; m.avant += 30; Dechoc.dit(S, 'Témoin', cas(S).rappel.replace(/^« | »$/g, '')); return true; }
  function arriver(S, sacs) { const m = S.sm, c = cas(S); m.sacs = sacs.slice(0, 3); m.monte = m.sacs.slice(); m.phase = 'lieu'; m.avant += c.route * 60; Dechoc.dit(S, 'Manon', c.dit); }

  // ── Sur place ──
  const manque = (S, id) => S.sm.phase === 'lieu' && ACTE_SAC[id] && !S.sm.sacs.includes(ACTE_SAC[id]); // le geste attend que le sac arrive
  function dispo(S, id) { // faux : impossible ici
    if (SAMU_HORS.includes(id)) { Dechoc.dit(S, 'Karim', `${Dechoc.NOM(id)} : on n’a pas ça ici. Ce sera pour l’hôpital.`); return false; }
    if (!manque(S, id)) return true; const m = S.sm, k = ACTE_SAC[id], nom = SAMU_SACS[k][1].toLowerCase(), t = cas(S).desc * 2;
    if (!m.desc) { m.desc = { l: [k], reste: t }; Dechoc.dit(S, 'Manon', `On a laissé le ${nom} dans l’ambulance. J’y vais, il me faut ${t < 90 ? 'une minute' : Math.round(t / 60) + ' minutes'}.`, { grave: true }); } else if (!m.desc.l.includes(k)) { m.desc.l.push(k); Dechoc.dit(S, 'Manon', `Je prends aussi le ${nom}.`); }
    return true;
  }
  function indice(S, id) { const x = (cas(S).indices || []).find(i => i[0] === id), m = S.sm; if (!x) return; if (!m.vus.includes(id)) m.vus.push(id); Dechoc.dit(S, x[1], x[2], { vu: true }); return x; }
  function tick(S, dt, o) {
    const m = S.sm, c = cas(S), d = c.danger;
    if (m.desc) { m.desc.reste -= dt; if (m.desc.reste <= 0) { m.sacs.push(...m.desc.l); m.desc = null; o.dit('Manon : « Voilà, tout est là. »'); } }
    if (d && m.phase === 'lieu' && S.t > d.delai) { const a = d.ok(S); if (a === null) { if (!m.expose) { m.expose = 1; const q = /^(\S+) : « (.*) »$/.exec(d.effet); Dechoc.dit(S, q[1], q[2], { grave: true }); } } }
    if (m.phase === 'trajet' && m.sus > 0) { const x = Math.min(m.sus, m.sus0 * dt / TRAJET); m.sus -= x; m.avant += x; }
  }

  // ── Départ, trajet, arrivée ──
  function partir(S, { diag = '', soins = '', dest = 0 }) {
    const m = S.sm, c = cas(S), D = c.dest[dest], reel = D[1] ? D : c.dest[0]; S.tr = { diag, soins, suite: D[0] }; m.dest = dest; m.dep = S.t; m.phase = 'trajet'; m.desc = null; S.releve = false; m.sus = m.sus0 = Math.max(0, reel[1] * 60 - TRAJET);
    Dechoc.dit(S, 'Régulation', D[1] ? `Bien reçu. ${D[0]} : ils sont prévenus.` : `Non, on ne laisse personne sur place comme ça. Direction : ${reel[0].toLowerCase()}.`); Dechoc.dit(S, 'Manon', `${reel[1]} minutes de route. C’est parti.`);
  }
  const arrive = S => S.sm.phase === 'trajet' && S.t - S.sm.dep >= TRAJET && !S.arret;
  function finir(S, rep = '') { S.sm.rep = rep; Dechoc.clore(S); }

  // ── Bilan : lignes ajoutées à celles du moteur ──
  function lignes(S) {
    const c = cas(S), m = S.sm, A = c.appel, l = [], dites = L => L.length ? L.join(', ') : 'Rien', Q = k => SAMU_QUESTIONS[k][0].toLowerCase(), ok = A.cle.filter(k => m.q.includes(k)), mo = m.moyens || [], bon = A.moyens.filter(k => mo.includes(k)).length, trop = mo.filter(k => !A.moyens.includes(k)).length;
    l.push({ cat: 'appel', t: 'Questions essentielles', pts: 3, f: ok.length / A.cle.length, toi: 'Demandé : ' + dites(m.q.map(Q)), rep: 'Ici, il fallait savoir : ' + A.cle.map(Q).join(', ') + '.' });
    for (const [k, pts, pq] of A.cons) l.push({ cat: 'appel', t: 'Conseil : ' + SAMU_CONSEILS[k][0].toLowerCase(), pts, f: m.cons.includes(k) ? 1 : 0, toi: m.cons.includes(k) ? 'Donné' : 'Pas donné', rep: pq });
    l.push({ cat: 'appel', t: 'Moyens envoyés', pts: 1.5, f: Math.max(0, bon / A.moyens.length - trop * 0.25), toi: dites(mo.map(k => SAMU_MOYENS[k][1].toLowerCase())), rep: A.mq }, { cat: 'appel', t: 'Appel court', pts: 1, f: m.duree <= 90 ? 1 : m.duree <= 150 ? 0.6 : 0.3, toi: `Départ donné après ${Math.round(m.duree / 10)} échanges`, rep: 'L’équipe part dès que l’on sait où, qui, et si c’est vital. Les autres questions peuvent suivre.' });
    const pris = m.monte || []; l.push({ cat: 'lieu', t: 'Sacs montés', pts: 2, f: c.sacs[0].filter(k => pris.includes(k)).length / c.sacs[0].length, toi: dites(pris.map(k => SAMU_SACS[k][1].toLowerCase())), rep: `Le bon choix : ${c.sacs[0].map(k => SAMU_SACS[k][1].toLowerCase()).join(', ')}. ${c.sacs[1]}` });
    const I = c.indices.filter(x => x[3]), vus = I.filter(x => m.vus.includes(x[0])); l.push({ cat: 'lieu', t: 'Indices du lieu', pts: 2, f: vus.length / I.length, toi: `${vus.length} sur ${I.length} indices utiles`, rep: 'À remarquer : ' + I.map(x => `${x[1].toLowerCase()} (${x[2].replace(/^« | »$/g, '').replace(/\.$/, '')})`).join(' ; ') + '.' });
    if (c.danger) { const a = c.danger.ok(S); l.push({ cat: 'lieu', t: c.danger.t, pts: 2.5, f: a === null ? 0 : a <= c.danger.delai ? 1 : 0.4, toi: a === null ? 'Pas fait : ton équipe a été exposée' : a <= c.danger.delai ? 'Fait à temps' : 'Fait trop tard', rep: c.danger.pq }); }
    const D = m.dest === null ? null : c.dest[m.dest], mieux = c.dest.find(x => x[2] === 1); l.push({ cat: 'trans', t: 'Hôpital choisi', pts: 2.5, f: D ? D[2] : 0, toi: D ? `${D[0]}. ${D[3]}` : 'Pas choisi', rep: `${mieux[0]}. ${mieux[3]}` });
    const r = (m.rep || '').trim(); l.push({ cat: 'trans', t: 'Question à l’arrivée', pts: 1, f: re(c.arrivee[1]).test(N(r)) ? 1 : 0, toi: `« ${c.arrivee[0]} » : ${r ? `« ${r} »` : 'pas de réponse'}`, rep: c.arrivee[2] });
    return l;
  }
  return { CATS, ETAPES, TRAJET, cas, nouveau, appel, envoyer, rappeler, arriver, manque, dispo, indice, tick, partir, arrive, finir, lignes };
})();

// ───────── Écrans ─────────
let samu = null, sm3d = null, poseSm = {}, smDe = '', smT = null; // samu : sortie en cours, relue au démarrage
const chargeSamu = () => { const s = store.get('samu', null); samu = s && SAMU_CAS[s.cas] && s.sm && s.v && s.log ? s : null; };
const sauveSm = () => store.set('samu', samu), arreteSm = () => { clearInterval(smT); smT = null; }, objectifSm = S => ({ appel: 'Le témoin est en ligne', route: 'Ton équipe t’attend dans l’ambulance', lieu: 'Ton patient t’attend', trajet: 'Vous roulez vers l’hôpital' }[S.sm.phase]);
function renderSamuAccueil() {
  stopStation(); arreteSm(); if (samu) return samu.clos ? bilanSm() : renderSamu();
  let mode = store.get('dzMode', 'entrainement'); const m = (c, k) => { const p = progress[`sm~${c}~${k}`]; return p ? `${k === 'reel' ? 'réel' : 'entraînement'} ${p.best.toFixed(1).replace('.', ',')}/20` : ''; };
  $app.innerHTML = `<div class="debrief garde bloc"><button class="btn ghost" id="home">← Retour à l'hôpital</button>
    <section class="g-hero sm-hero"><h2>🚑 SAMU</h2><p>Le téléphone sonne. Tu réponds, tu pars, tu soignes sur place, et tu ramènes ton patient.</p></section>
    <div class="b-modes" role="group" aria-label="Mode">${Object.entries(Dechoc.MODES).map(([k, [ic, t, d]]) => `<button class="card" data-mode="${k}"><b>${ic} ${t}</b><small>${d}</small></button>`).join('')}</div>
    <div class="g-choix"><button class="card g-type" data-c=""><span>🎲</span><b>Prochain appel</b><small>Tu ne sais pas ce qui t’attend</small></button>${Object.entries(SAMU_CAS).map(([k, c]) => `<button class="card g-type" data-c="${k}"><span>${c.ic}</span><b>${c.t}</b><small>${c.p.sex === 'F' ? 'Femme' : 'Homme'}, ${c.p.age} ans</small><small>${[m(k, 'entrainement'), m(k, 'reel')].filter(Boolean).join(', ') || 'Pas encore fait'}</small></button>`).join('')}</div>
    <div class="card"><h3>Comment ça marche</h3><ul><li><b>L’appel</b> : pose tes questions au témoin, donne-lui des conseils, puis choisis qui envoyer.</li><li><b>La route</b> : tu ne montes que trois sacs. Aller chercher un sac oublié prend du temps.</li><li><b>Sur place</b> : regarde autour de toi et protège ton équipe. Puis donne tes ordres, comme au déchocage.</li><li><b>Le transport</b> : annonce ton bilan à la régulation, choisis l’hôpital, et surveille : l’état peut changer en route.</li></ul>
      <p class="small muted">Deux secondes passent pour une seconde chez toi. Contenu écrit par une IA, sans relecture par un médecin : vérifie avec tes cours. L’organisation des secours change d’un département à l’autre.</p></div>${Surprises.reglage()}</div>`;
  document.getElementById('home').onclick = () => renderHome(); Surprises.brancher(); const ui = () => $app.querySelectorAll('[data-mode]').forEach(b => { b.classList.toggle('on', b.dataset.mode === mode); b.setAttribute('aria-pressed', b.dataset.mode === mode); }); ui();
  $app.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { mode = b.dataset.mode; store.set('dzMode', mode); ui(); });
  $app.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { let k = b.dataset.c; if (!k) { const vus = store.get('smVus', []), l = Object.keys(SAMU_CAS), neufs = l.filter(x => !vus.includes(x)); k = (neufs.length ? neufs : l)[Math.floor(Math.random() * (neufs.length || l.length))]; store.set('smVus', neufs.length ? [...vus, k] : [k]); } samu = Samu.nouveau(k, mode); samu.jours0 = joursJoues(); samu.avantP = progress[Dechoc.idScore(samu)] || null; sauveSm(); renderSamu(true); });
  window.scrollTo(0, 0);
}
const LIEUX_SM = { appel: 'regulation', route: 'ambulance', trajet: 'ambulance' };
function renderSamu(neuf = false) {
  stopStation(); arreteSm(); if (!samu) return renderSamuAccueil(); if (samu.clos) return bilanSm();
  if (dzEn3d() && !window.Hopital3D && document.readyState !== 'complete') { addEventListener('load', () => { if (samu && !current && document.querySelector('.i3d-charge')) renderSamu(neuf); }, { once: true }); $app.innerHTML = '<p class="i3d-charge muted">Ouverture…</p>'; return; }
  const S = samu, m = S.sm, c = Samu.cas(S), ph = m.phase, soin = ph === 'lieu' || ph === 'trajet', en3d = dzEn3d() && peut3d(), tactile = matchMedia('(pointer: coarse)').matches; if (sm3d) { sm3d.dispose(); sm3d = null; } const cle = S.cas + ph; if (smDe !== cle) { smDe = cle; poseSm = {}; }
  const ecrire = { appel: 'Ta question ou ton conseil au témoin…', lieu: 'Ton ordre à l’équipe…', trajet: 'Ton ordre à l’équipe…' }[ph], choisis = new Set(m.choix || []);
  $app.innerHTML = `<div class="h3d dz sm sm-${ph}${en3d ? '' : ' plat'}"><div class="h3d-vue" id="h3d-vue"></div>
    <div class="h3d-haut"><button class="btn" id="sm-pause">← Pause</button><b class="g-heure" id="sm-heure" aria-live="off"></b><span class="h3d-dr"><button class="btn" id="h-son"></button>${peut3d() ? `<button class="btn" id="sm-3d">${en3d ? '📋 Sans 3D' : '🚶 En 3D'}</button>` : ''}</span></div>
    <ol class="sm-etapes" aria-label="Étapes de la sortie">${Samu.ETAPES.map(([k, t]) => `<li${k === ph ? ' class="on" aria-current="step"' : ''}>${t}</li>`).join('')}</ol>
    <canvas id="dz-scope" width="520" height="300" role="img" aria-label="Scope du patient" ${soin ? '' : 'hidden'}></canvas>
    <div class="dz-bas"><div id="dz-log" role="log" aria-label="Ce qui se dit"></div>${soin ? '<div id="dz-file" aria-label="Gestes en cours"></div>' : ''}
      ${ph === 'lieu' ? `<div class="dz-btn sm-ind" role="group" aria-label="Regarder autour de toi">${c.indices.map(x => `<button class="btn small" data-ind="${x[0]}">👁️ ${esc(x[1])}</button>`).join('')}</div>` : ''}
      ${ph === 'route' ? `<div class="card sm-sacs"><b>Quels sacs montez-vous ? <span id="sm-n"></span></b><div role="group" aria-label="Sacs">${Object.entries(SAMU_SACS).map(([k, [ic, t, d]]) => `<button class="btn" data-sac="${k}"><b>${ic} ${t}</b><small>${d}</small></button>`).join('')}</div><div class="row"><button class="btn" id="sm-rap">📞 Rappeler le témoin</button><button class="btn primary" id="sm-go">On y est, je monte</button></div></div>` : `<form id="dz-form"><input id="dz-txt" type="text" autocomplete="off" enterkeyhint="send" placeholder="${ecrire}" aria-label="${ecrire}"><button class="btn primary">Dire</button></form>`}
      ${ph === 'appel' ? '<div class="dz-btn"><button class="btn small primary" id="sm-env">🚑 Envoyer les secours</button></div>' : ''}
      ${soin ? `<div class="dz-btn"><button class="btn small" id="dz-defib">⚡ Défibrillateur</button><button class="btn small" id="dz-mass">🫀 Masser</button><button class="btn small" id="dz-plus">⏩ 30 s</button>${ph === 'lieu' ? '<button class="btn small" id="sm-partir">🚑 Appeler la régulation et partir</button>' : ''}</div>` : ''}</div></div>`;
  const $ = id => document.getElementById(id), sons = Sons3D.creer(store.get('hopital3dSons', settings.sfx)), sc = $('dz-scope'), fige = () => ($modal.dataset.dz === '1' || $modal.dataset.surp) && !$modal.hidden; delete $modal.dataset.dz;
  const voir = id => { Samu.indice(S, id); maj(); sauveSm(); };
  if (en3d) sm3d = window.Hopital3D.mount($('h3d-vue'), { patients: [], samu: { lieu: LIEUX_SM[ph] || c.lieu, phase: ph, patient: c.p, posture: c.pose, indices: ph === 'lieu' ? c.indices : [], scope: sc, S: () => S }, service: { id: 'samu', nom: 'SAMU', etage: '0', etages: [], equipe: {} }, pose: poseSm, sons, pause: () => !$modal.hidden, on: {
    lieu: id => ({ defib: () => pageDefib(S, sauveSm), patient: () => { const t = $('dz-txt'); if (t) t.focus(); }, tel: () => { const t = $('dz-txt'); if (t) t.focus(); }, sortie: pauseSm }[id] || (() => {}))(), indice: voir, lance() {}, lent() { toast('L’image est lente sur cet appareil. Le bouton « Sans 3D » permet de jouer quand même.'); } } });
  if (!en3d || !sm3d) { document.querySelector('.dz').classList.add('plat'); addEventListener('pointerdown', () => sons.reveille(), { once: true }); }
  let vu = -1, der = performance.now(), garde = 0, bip = 0, al = 0, h = 0, t3 = 0; const $log = $('dz-log');
  const ligne = l => `<p class="${l.qui === 'toi' ? 'toi' : l.grave ? 'grave' : l.aide ? 'aide' : l.exam || l.vu ? 'exam' : ''}">${l.qui === 'toi' ? '' : `<b>${l.vu ? '👁️ ' : ''}${esc(l.qui)}</b> `}${l.exam ? `<i>${esc(l.exam)}.</i> ` : ''}${esc(l.txt)}${l.ecg ? ` <button class="btn small" data-ecg="${l.ecg}">Voir l’ECG</button>` : ''}</p>`;
  const maj = () => {
    const k = S.log.length + '|' + (S.log.length ? S.log[S.log.length - 1].txt : ''); if (k !== vu) { vu = k; $log.innerHTML = S.log.slice(-40).map(ligne).join(''); $log.scrollTop = $log.scrollHeight; $log.querySelectorAll('[data-ecg]').forEach(b => b.onclick = () => voirEcgDz(b.dataset.ecg)); }
    $('sm-heure').textContent = `🚑 ${Dechoc.heure(S)}`; $app.querySelectorAll('[data-ind]').forEach(b => b.classList.toggle('vu', m.vus.includes(b.dataset.ind))); if (!soin) return;
    const l = (m.desc ? `<span class="on">🏃 ${m.desc.l.map(q => SAMU_SACS[q][1]).join(', ')}</span>` : '') + S.file.map(e => `<span class="${e.actif ? 'on' : ''}">${e.actif ? '⏳' : '🕓'} ${esc(e.d.nom || Dechoc.NOM(e.id))}</span>`).join(''); if ($('dz-file').innerHTML !== l) $('dz-file').innerHTML = l;
    $('dz-mass').textContent = S.mce ? `✋ Arrêter (${Math.floor((S.t - S.mce.depuis) / 60)}:${String(Math.floor((S.t - S.mce.depuis) % 60)).padStart(2, '0')})` : '🫀 Masser'; $('dz-mass').classList.toggle('primary', !!S.mce);
  };
  const boucle = () => {
    const now = performance.now(), dt = Math.min(0.4, (now - der) / 1000); der = now; if (!$('dz-log') || samu !== S || S.sm.phase !== ph) { arreteSm(); if (sm3d) { sm3d.dispose(); sm3d = null; } sons.stop(); return; }
    const $t = $('dz-txt'), ecrit = S.mode === 'entrainement' && $t && document.activeElement === $t && $t.value.trim(), arrete = !soin || fige() || document.hidden || (S.mode === 'entrainement' && !$modal.hidden) || ecrit; document.querySelector('.dz').classList.toggle('stop', soin && !!arrete);
    h += dt; if (!arrete) { Dechoc.tick(S, dt * 2); garde += dt; if (garde > 4) { garde = 0; sauveSm(); } } if (soin) dessineScopeDz(sc, S, h); maj();
    if (soin && Dechoc.fait(S, 'mon') && !arrete) { bip += dt; al += dt; if (!S.arret && bip > 60 / Math.max(25, S.v.fc)) { bip = 0; sons.joue('bip', { v: 0.45, spo2: S.v.spo2 }); } if ((S.arret && !S.mce || S.v.pas < 70 && !S.arret) && al > 4) { al = 0; sons.joue('alarme', { v: 0.4 }); } }
    if (sm3d && (t3 += dt) > 0.3) { t3 = 0; sm3d.maj(); } if (!soin || !$modal.hidden) return; if (S.releve) return ph === 'lieu' ? departSm(true) : arriveeSm(); if (Samu.arrive(S)) arriveeSm();
  };
  smT = setInterval(boucle, 60); maj();
  if ($('dz-form')) { $('dz-form').onsubmit = e => { e.preventDefault(); const t = $('dz-txt').value.trim(); if (!t) { if (en3d) $('dz-txt').blur(); return; } $('dz-txt').value = ''; if (ph === 'appel') Samu.appel(S, t); else if (ph === 'lieu' && !S.arret && /\b(on (part|decolle|y va|charge)|appelle la regulation|en route)\b/.test(Dechoc.norme(t))) { Dechoc.dit(S, 'toi', t); departSm(); } else Dechoc.ordre(S, t); maj(); sauveSm(); }; $('dz-txt').onkeydown = e => { if (e.key === 'Escape') $('dz-txt').blur(); }; if (!tactile) $('dz-txt').focus(); }
  if ($('sm-env')) $('sm-env').onclick = pageMoyens; $app.querySelectorAll('[data-ind]').forEach(b => b.onclick = () => voir(b.dataset.ind));
  if (ph === 'route') { const ui = () => { $app.querySelectorAll('[data-sac]').forEach(b => { const a = choisis.has(b.dataset.sac); b.classList.toggle('on', a); b.setAttribute('aria-pressed', a); }); $('sm-n').textContent = `${choisis.size} sur 3`; $('sm-rap').hidden = !!m.rappel; }; ui();
    $app.querySelectorAll('[data-sac]').forEach(b => b.onclick = () => { const k = b.dataset.sac; if (!choisis.delete(k)) { if (choisis.size > 2) return toast('Tes mains sont pleines : repose un sac avant d’en prendre un autre.'); choisis.add(k); } m.choix = [...choisis]; ui(); sauveSm(); });
    $('sm-rap').onclick = () => { Samu.rappeler(S); maj(); ui(); sauveSm(); }; $('sm-go').onclick = () => { if (!choisis.size) return toast('Prends au moins un sac.'); Samu.arriver(S, [...choisis]); delete m.choix; sauveSm(); renderSamu(true); }; }
  if (soin) { $('dz-defib').onclick = () => pageDefib(S, sauveSm); $('dz-mass').onclick = () => { Dechoc.ordre(S, S.mce ? 'Arrête de masser' : 'Masse'); maj(); }; $('dz-plus').onclick = () => { for (let i = 0; i < 30 && !S.releve && !Samu.arrive(S); i++) Dechoc.tick(S, 1); maj(); $('dz-plus').blur(); }; if ($('sm-partir')) $('sm-partir').onclick = () => departSm(); }
  $('sm-pause').onclick = pauseSm; if ($('sm-3d')) $('sm-3d').onclick = () => { dzEn3d(!en3d); renderSamu(true); }; const $s = $('h-son'), ui = () => { const a = sons.actif(); $s.textContent = a ? '🔊' : '🔇'; $s.title = a ? 'Couper les sons' : 'Remettre les sons'; $s.setAttribute('aria-label', $s.title); }; ui(); $s.onclick = () => { const a = !sons.actif(); store.set('hopital3dSons', a); sons.actif(a); ui(); $s.blur(); };
  window.scrollTo(0, 0); if (!neuf && soin) pauseSm();
}
function pageMoyens() {
  const S = samu, l = new Set(); openModal(`<h3>🚑 Qui envoies-tu ?</h3><div class="b-col sm-moyens">${Object.entries(SAMU_MOYENS).map(([k, [ic, t]]) => `<button class="btn" data-moy="${k}" aria-pressed="false">${ic} ${t}</button>`).join('')}</div><div class="row"><button class="btn primary" id="sm-ok">Envoyer</button><button class="btn" id="m-close">Continuer l’appel</button></div>`);
  $modal.querySelectorAll('[data-moy]').forEach(b => b.onclick = () => { const k = b.dataset.moy; if (!l.delete(k)) l.add(k); b.classList.toggle('on', l.has(k)); b.setAttribute('aria-pressed', l.has(k)); }); document.getElementById('m-close').onclick = closeModal;
  document.getElementById('sm-ok').onclick = () => { if (!l.size) return toast('Choisis au moins un moyen.'); closeModal(); Samu.envoyer(S, [...l]); sauveSm(); renderSamu(true); };
}
function pauseSm() { const S = samu; sauveSm(); figeDz(`<h3>⏸ En pause</h3><p>${S.sm.phase === 'appel' ? 'Le témoin reste en ligne.' : 'Le temps est arrêté.'}</p><div class="row"><button class="btn primary" id="dz-re">Reprendre</button><button class="btn" id="dz-home">Continuer plus tard</button><button class="btn ghost" id="dz-stop">Abandonner</button></div>`); document.getElementById('dz-re').onclick = libereDz; document.getElementById('dz-home').onclick = () => { libereDz(); renderHome(); }; document.getElementById('dz-stop').onclick = () => { libereDz(); arreteSm(); samu = null; sauveSm(); renderSamuAccueil(); }; }
function departSm(force = false) {
  const S = samu, c = Samu.cas(S), b = S.brouillon = S.brouillon || {}; if (S.arret && !S.releve) return toast('Pas de pouls : on continue la réanimation sur place.');
  figeDz(`<h3>📞 Bilan à la régulation</h3><p>« Régulation, je t’écoute. » ${esc(c.p.name)}, ${c.p.age} ans.</p><form id="dz-tr" class="b-col"><label>Ce qu’${c.p.sex === 'F' ? 'elle' : 'il'} a<textarea id="tr-diag" rows="2" placeholder="Ton diagnostic, et sa cause">${esc(b.diag || '')}</textarea></label><label>Ce que vous avez fait<textarea id="tr-soins" rows="3" placeholder="Gestes et médicaments, avec les doses">${esc(b.soins || '')}</textarea></label><fieldset class="sm-dest"><legend>Où l’emmenez-vous ?</legend>${c.dest.map((d, i) => `<label><input type="radio" name="dest" value="${i}" ${b.dest === i ? 'checked' : ''}> ${esc(d[0])}${d[1] ? ` <small>${d[1]} min</small>` : ''}</label>`).join('')}</fieldset><div class="row"><button class="btn primary">On part</button>${force ? '' : '<button type="button" class="btn" id="tr-non">Retourner au patient</button>'}</div></form>`);
  for (const k of ['diag', 'soins']) document.getElementById('tr-' + k).oninput = e => { b[k] = e.target.value; sauveSm(); }; document.querySelectorAll('[name=dest]').forEach(r => r.onchange = () => { b.dest = +r.value; sauveSm(); }); if (!force) document.getElementById('tr-non').onclick = libereDz;
  document.getElementById('dz-tr').onsubmit = e => { e.preventDefault(); if (b.dest === undefined) return toast('Choisis un hôpital.'); libereDz(); arreteSm(); const perdu = !!S.arret; delete S.brouillon; Samu.partir(S, b); if (perdu) return clotSm(''); sauveSm(); renderSamu(true); };
}
function arriveeSm() {
  const S = samu, c = Samu.cas(S); figeDz(`<h3>🏥 Vous arrivez</h3><p>L’équipe de l’hôpital prend le relais. Elle a déjà ton bilan, il lui manque une réponse.</p><p>« ${esc(c.arrivee[0])} »</p><form id="sm-ar"><textarea id="sm-rep" rows="2" aria-label="Ta réponse" placeholder="Ta réponse">${esc(S.sm.rep || '')}</textarea><div class="row"><button class="btn primary">Passer le relais</button></div></form>`);
  document.getElementById('sm-rep').oninput = e => { S.sm.rep = e.target.value; sauveSm(); }; document.getElementById('sm-ar').onsubmit = e => { e.preventDefault(); const r = document.getElementById('sm-rep').value; libereDz(); clotSm(r); };
}
function clotSm(rep) {
  const S = samu; arreteSm(); Samu.finir(S, rep); const s = Dechoc.bilan(S), k = Dechoc.idScore(S), a = progress[k] || { best: 0, attempts: 0 }; progress[k] = { best: Math.max(a.best, s.total), attempts: a.attempts + 1, last: s.total, date: Date.now() }; store.set('progress', progress); sauveSm();
  if (Cloud.loggedIn) Cloud.saveResult(k, progress[k], null).catch(x => toast('Note gardée sur l’appareil mais pas envoyée en ligne (' + x.message + ').')); bilanSm();
}
function bilanSm() { if (sm3d) { sm3d.dispose(); sm3d = null; } renderBilanDz(samu, { ic: '🚑', cats: Samu.CATS, neuf: '🚑 Autre sortie', plus: Surprises.carte(samu.sm.surp), sortir: () => { samu = null; sauveSm(); }, accueil: renderSamuAccueil }); }
