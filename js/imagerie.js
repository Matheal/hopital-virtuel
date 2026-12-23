// Service d'imagerie (dossiers : js/imagerie-cas.js ; clichés : js/media.js ; salles en 3D : js/imagerie3d.js) : choisir quoi lire d'abord, montrer l'anomalie, décrire, conclure,
// téléphoner si c'est urgent, et voir des patients avant leur examen. Mode Réel : aucune correction avant le bilan. Mode Entraînement : corrigé après chaque réponse.
const Imagerie = (() => {
  const MODES = { entrainement: ['🧭', 'Entraînement', 'La correction arrive après chaque cliché, avec la zone à voir entourée.'], reel: ['🎯', 'Réel', 'Personne ne te corrige. Tes erreurs te sont montrées au bilan.'] };
  const THEMES = { tout: ['🎲', 'Un peu de tout', 'Cinq clichés tirés au hasard'], thorax: ['🫁', 'Thorax', 'Radiographies et scanners du thorax'], abdo: ['🩻', 'Ventre', 'Échographies, scanners, IRM'], tete: ['🧠', 'Tête, os et parties molles', 'Cerveau, dos, membres, Doppler'] };
  const CATS = { tri: ['🚦', 'Choisir quoi lire d’abord'], repere: ['📍', 'Montrer l’anomalie'], lecture: ['✍️', 'Décrire et conclure'], alerte: ['📞', 'Prévenir à temps'], avant: ['🧑', 'Avant l’examen'] };
  const DELAIS = { 2: ['📞', 'J’appelle tout de suite'], 1: ['⏱️', 'Je préviens dans la journée'], 0: ['📄', 'Compte rendu ordinaire'] };
  const CHOIX = { oui: 'On fait l’examen', non: 'On ne le fait pas maintenant', autre: 'On propose un autre examen' };
  const N = t => NLP.normalize(t), dit = (re, n) => new RegExp('\\b(?:' + re + ')', 'g').test(n);
  const film = k => { const c = IMG_CAS[k]; return { k, m: MEDIA_IMG[k], theme: c[0], nom: c[1], sexe: c[2], age: c[3], de: c[4], doc: c[5], dem: c[6], p: c[7], d: c[8], d2: c[9], cote: c[10], zones: c[11], re: c[12], conduite: c[13] }; };
  const ageDe = f => f.age < 2 ? 'nourrisson' : `${f.age} ans`;
  const melange = l => { const a = l.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // Vacation : deux clichés à appeler tout de suite (dont un qui se devine sur la demande), un ordinaire, deux autres
  function choisir(theme, recents = []) {
    const libre = melange(Object.keys(IMG_CAS).filter(k => theme === 'tout' || IMG_CAS[k][0] === theme)).sort((a, b) => recents.includes(a) - recents.includes(b)), pris = [];
    const ok = k => !pris.includes(k) && !IMG_JUMEAUX.some(j => j.includes(k) && j.some(x => pris.includes(x))), prend = (n, f) => { for (const k of libre) if (n > 0 && ok(k) && f(film(k))) { pris.push(k); n--; } };
    prend(1, f => f.d === 2 && f.p === 3); prend(1, f => f.d === 2); prend(1, f => f.d === 0); prend(2, f => f.d < 2); prend(5 - pris.length, () => true); return melange(pris);
  }
  function nouveau(theme, mode, rec = {}) {
    const av = melange(Object.keys(IMG_AVANT)).sort((a, b) => (rec.avant || []).includes(a) - (rec.avant || []).includes(b)), a1 = av[0], a2 = av.find(k => k !== a1 && (IMG_AVANT[k].bon[0] === 'oui') !== (IMG_AVANT[a1].bon[0] === 'oui'));
    return { theme, mode, t: 0, r: [], films: choisir(theme, rec.films).map(k => ({ k, etat: 0 })), avant: melange([a1, a2]).map(k => ({ k, etat: 0, vus: [], log: [] })) };
  }
  const idScore = S => `img~${S.theme}~${S.mode}`, estImg = id => id.startsWith('img~');
  const xp = (id, p) => Math.round(p.best * (id.endsWith('~reel') ? 6 : 4)) + (p.best >= 10 ? 10 * Math.min(10, (p.attempts || 1) - 1) : 0);
  const heure = S => { const m = 14 * 60 + S.t; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
  const note = (S, cat, t, pts, f, toi, rep, k) => { const x = { cat, t, pts, f: Math.max(0, Math.min(1, f)), toi, rep, k }; S.r.push(x); return x; };

  // ── Comprendre un compte rendu ──
  // « Pas de pneumothorax, épanchement droit » : ce qui est nié est séparé de ce qui est affirmé
  const NIE = /\b(pas|sans|aucune?|absence|ni|non|elimine\w*)\b/;
  function decoupe(txt) {
    const pos = [], neg = [];
    for (const s of String(txt).split(/[.;:,!?()\n]| mais | avec | et (?:un|une|des) /i)) { const n = N(s), m = NIE.exec(n); if (!m) pos.push(n); else { pos.push(n.slice(0, m.index)); neg.push(n.slice(m.index)); } }
    return { pos: pos.join(' '), neg };
  }
  const motifNie = /(^|[\s|])(pas|sans|absence|aucun|non)(?=[\s|$]|$)/;
  const trouve = (kw, d) => kw.split(';').some(p => motifNie.test(p) ? d.neg.some(n => NLP.test('pas sans aucun absence ' + n, p)) || NLP.test(d.pos, p) : NLP.test(d.pos, p));
  const PLUS = { rxOap: 'oedeme aigu poumon', rxOedemeChoc: 'oedeme aigu poumon', irmHernie: 'hernie compress|exclu|l4|l4l5|volumineu', rxMainNormale: 'pas fracture;pas anomalie;pas corps etranger', rxNormale: 'pas pneumonie|foyer|pneumopathie', rxChevilleNormale: 'pas anomalie', rxDissection: 'mediastin elargi|elargissement;anevrisme aort', dopplerCarotide: 'stenose', echoLithiase: 'calculs', rxCarafe: 'tamponnade', tdmAcm: 'thrombus|caillot', rxCorpsEtranger: 'cacahuete', echoTorsion: 'pas flux|vascularis' };
  const DIAGS = ['pneumothorax', 'pleuresie|epanchement pleural', 'pneumoni\\w*|pneumopathi\\w*|foyer|covid', 'oedeme (aigu )?(du poumon|pulmonaire)|oap', 'tubercul\\w*', 'cancer\\w*|tumeur\\w*|metasta\\w*|glioblast\\w*|abces', 'sarcoid\\w*', 'fibrose', 'emphys\\w*|bpco', 'dissection\\w*|anevrism\\w*', 'pneumoperit\\w*|perforation', 'occlusion|ileus', 'appendicite', 'sigmoidite|diverticul\\w*', 'cholecystite', 'lithiase|calcul\\w*', 'invagination', 'pylor\\w*', 'ascite', 'crohn|ileite', 'hemorragi\\w*|hematome|hsa', 'avc|ischemi\\w*|infarctus', 'hernie|queue de cheval', 'alzheimer|demence|atrophi\\w*', 'fracture\\w*', 'luxation|entorse', 'torsion', 'embolie', 'pericard\\w*|tamponnade', 'corps etranger', 'cardiomegalie|insuffisance cardiaque', 'stenose'];
  const clesConcl = m => { const l = m.keys.filter(k => /^Conclusion/.test(k[0])); return l.length ? l : m.keys.filter(k => k[2] === 2); };
  function juge(k, desc, concl) {
    const f = film(k), C = clesConcl(f.m), kw = C.map(c => c[1]).join(';') + (PLUS[k] ? ';' + PLUS[k] : ''), autre = f.cote === 'droit' ? 'gauche' : 'droit', tout = decoupe(desc + '. ' + concl);
    const a = w => new RegExp('\\b' + w + 'e?s?\\b').test(tout.pos), bonC = f.cote && a(f.cote), mauvaisC = !!f.cote && !bonC && a(autre);
    const redresse = t => mauvaisC ? t.replace(new RegExp(autre + '(e?s?)\\b', 'gi'), f.cote) : bonC || !f.cote ? t : t + '. ' + f.cote; // le côté est noté à part
    const dc = decoupe(redresse(concl)), dt = decoupe(redresse(desc + '. ' + concl)); let c = trouve(kw, dc) ? 1 : trouve(kw, dt) ? 0.7 : 0;
    const ref = N([f.m.text, ...f.m.keys.map(x => x[0]), PLUS[k] || ''].join(' ')), trop = DIAGS.filter(re => dit(re, decoupe(concl).pos) && (!f.zones.length || !dit(re, ref)));
    if (!f.zones.length) { if (trop.length) c = 0; } else { if (trop.length >= 2) c *= 0.5; if (mauvaisC) c *= 0.4; else if (f.cote && !bonC) c *= 0.7; }
    const D = f.m.keys.filter(x => !C.includes(x)), vus = D.filter(x => trouve(x[1], tout));
    return { c, vus: vus.map(x => x[0]), manque: D.filter(x => !vus.includes(x)).map(x => x[0]), d: D.length ? vus.length / D.length : c, mauvaisC, sansC: !!f.cote && !bonC && !mauvaisC, trop: trop.length };
  }
  const dansZone = (f, [x, y], g = 1) => f.zones.some(([cx, cy, rx, ry]) => ((x - cx) / (rx * g)) ** 2 + ((y - cy) / (ry * g)) ** 2 <= 1);

  function signer(S, k, { point, desc = '', concl = '', delai }) {
    const f = film(k), e = S.films.find(x => x.k === k), n0 = S.r.length, j = juge(k, desc, concl), normal = !f.zones.length, titre = `${f.nom} · ${f.m.title}`; delai = +delai;
    if (f.p === 3) { const avant = S.films.filter(x => x.etat && film(x.k).p < 3).length; note(S, 'tri', titre, 1, avant ? (avant === 1 ? 0.4 : 0) : 1, avant ? `Lu après ${avant} cliché${avant > 1 ? 's' : ''} moins pressé${avant > 1 ? 's' : ''}` : 'Lu en priorité', `La demande donnait l’alerte : « ${f.dem} »`, k); }
    const rien = point === 'rien'; note(S, 'repere', titre, 1, normal ? +rien : rien || !point ? 0 : dansZone(f, point) ? 1 : dansZone(f, point, 1.3) ? 0.5 : 0, rien ? 'Rien d’anormal à montrer' : point ? 'Un endroit montré sur l’image' : 'Rien montré', normal ? 'Il n’y avait rien d’anormal à montrer.' : 'La zone attendue est entourée sur l’image.', k);
    note(S, 'lecture', 'Description · ' + titre, 1.5, j.d, desc ? `« ${desc} »` : 'Pas de description', j.manque.length ? 'Non dit : ' + j.manque.map(x => x.charAt(0).toLowerCase() + x.slice(1)).join(' ; ') + '.' : 'Tout y est.', k);
    note(S, 'lecture', 'Conclusion · ' + titre, 2.5, j.c, `« ${concl} »`, [j.mauvaisC ? `Erreur de côté : c’est à ${f.cote === 'droit' ? 'droite' : 'gauche'}.` : j.sansC ? 'Précise toujours le côté.' : '', f.zones.length && j.trop >= 2 ? 'Trop de diagnostics à la fois : le médecin attend une réponse.' : '', f.m.text].filter(Boolean).join(' '), k);
    const bon = delai === f.d || delai === f.d2; note(S, 'alerte', 'Délai · ' + titre, 1, bon ? 1 : Math.abs(delai - f.d) === 1 ? (delai > f.d ? 0.6 : 0.3) : delai > f.d ? 0.3 : 0, DELAIS[delai][1], f.d === 2 ? 'Ce résultat met la vie, un organe ou l’entourage en danger : on téléphone, et on l’écrit dans le compte rendu.' : f.d === 1 ? 'Le médecin doit le savoir aujourd’hui.' : 'Rien d’urgent : le compte rendu suffit.', k);
    Object.assign(e, { etat: 1, point, desc, concl, delai, rang: S.films.filter(x => x.etat).length }); S.t += 6;
    if (delai === 2) { if (f.d === 2 || f.d2 === 2) e.appel = { n: 0, vus: {}, txt: [] }; else e.inutile = true; } else if (f.d === 2) note(S, 'alerte', 'Appel · ' + titre, 2, 0, 'Pas d’appel', `${f.doc} devait être appelé·e. ${f.conduite}`, k);
    return S.r.slice(n0);
  }

  // Téléphone : qui, quoi, que faire. Ce qui manque est redemandé une fois.
  const RELANCES = { patient: 'D’accord, mais de quel patient tu me parles ?', resultat: 'Et donc, qu’est-ce que tu vois exactement ?', conduite: 'Entendu. Et tu proposes quoi, là, tout de suite ?' };
  function appeler(S, k, texte) {
    const f = film(k), e = S.films.find(x => x.k === k), a = e.appel, n = N(texte), C = clesConcl(f.m).map(c => c[1]).join(';') + (PLUS[k] ? ';' + PLUS[k] : ''), noms = N(f.nom).split(' ');
    const d = decoupe(texte + (f.cote ? '. ' + f.cote : '')), ok = { patient: noms.some(x => x.length > 2 && dit(x + '\\b', n)), resultat: trouve(C, d), conduite: dit(f.re, n) };
    for (const q in ok) if (ok[q] && !a.vus[q]) a.vus[q] = a.n ? 0.6 : 1; a.n++; a.txt.push(texte); const manque = Object.keys(ok).filter(q => !a.vus[q]);
    if (manque.length && a.n < 2) return { suite: true, dit: RELANCES[manque[0]] };
    a.fini = true; S.t += 3; const v = a.vus, lib = { patient: 'le nom du patient', resultat: 'le résultat', conduite: 'la conduite à tenir' };
    const x = note(S, 'alerte', `Appel · ${f.nom} · ${f.m.title}`, 2, ((v.patient || 0) + 2 * (v.resultat || 0) + (v.conduite || 0)) / 4, a.txt.map(t => `« ${t} »`).join(' puis '), `${manque.length ? 'Manquait : ' + manque.map(q => lib[q]).join(', ') + '. ' : ''}À dire : ${f.nom}, le résultat, puis la suite. ${f.conduite}`, k);
    return { dit: v.resultat ? 'Bien reçu, je m’en occupe. Note l’heure de l’appel dans le compte rendu.' : 'Bon… je vais regarder l’image moi-même.', x };
  }

  // ── Avant l'examen ──
  const QUESTIONS = { ident: 'nom\\b|appelez|naissance|identite|qui etes', contraste: '(produit|contraste|injection|injecte\\w*|deja .{0,20}(scanner|irm))', allerg: 'allerg\\w*', trait: 'traitement\\w*|medicament\\w*|prenez|cachet\\w*|metformine|diabet\\w*', contra: 'contracep\\w*|pilule|sterilet', reins: 'reins?\\b|renal\\w*|creatinine', grossesse: 'enceinte|grossesse|regles|retard', coeur: 'pace ?maker|pile|coeur|cardiaque|stimulateur|defibrill\\w*', metal: 'metal\\w*|piercing\\w*|prothese\\w*|eclat\\w*|implant\\w*|bijou\\w*|clips?\\b|vis\\b|appareil auditif|corps etranger', metier: 'metier|travail\\w*|profession|boulot', claustro: 'claustro\\w*|enferm\\w*|peur|angoiss\\w*|tunnel', alerte: 'fievre|maigr\\w*|poids|urin\\w*|pipi|jambe\\w*|chute|tombe\\w*|traumatis\\w*|accident|force|engourdi\\w*|fourmi\\w*', douleur: 'depuis quand|douleur|mal\\b|commence|debut|arrive', cancer: 'cancer|antecedent\\w*|maladie\\w*|opere\\w*' };
  const DEFAUT = { contraste: 'Non, jamais.', allerg: 'Non, aucune.', trait: 'Rien de particulier.', contra: 'Non.', reins: 'Non, pas que je sache.', coeur: 'Non.', metal: 'Non, rien.', metier: 'Je travaille dans un bureau.', claustro: 'Non.', alerte: 'Non, rien de tout ça.', douleur: 'C’est écrit sur la demande, docteur.', cancer: 'Rien de grave.' };
  const LIB = { ident: 'l’identité', contraste: 'une injection déjà faite', allerg: 'les allergies', trait: 'les traitements', reins: 'les reins', grossesse: 'une grossesse possible', coeur: 'un pacemaker', metal: 'du métal dans le corps', claustro: 'la claustrophobie', alerte: 'les signes d’alerte', douleur: 'le début de la douleur' };
  function parle(S, i, texte) {
    const a = S.avant[i], c = IMG_AVANT[a.k], n = N(texte), l = Object.keys(QUESTIONS).filter(q => dit(QUESTIONS[q], n)); a.vus = [...new Set([...a.vus, ...l])];
    const rep = q => c.q[q] || (q === 'ident' ? `${c.patient.name}, ${c.patient.age} ans.` : q === 'grossesse' ? (c.patient.sex === 'M' ? 'Euh… non, ça ne risque pas.' : 'Non.') : DEFAUT[q]);
    const r = l.length ? [...new Set(l.map(rep))] : /^(bonjour|bonsoir|je suis|je me presente)/.test(N(texte)) || /bonjour/i.test(texte) ? ['Bonjour.'] : ['Excusez-moi, je n’ai pas compris la question.']; a.log.push([1, texte], ...r.map(x => [0, x])); return r;
  }
  function decide(S, i, choix, texte) {
    const a = S.avant[i], c = IMG_AVANT[a.k], n = N(texte), t = `${c.patient.name} · ${c.ex}`, n0 = S.r.length, ok = c.cles.filter(q => a.vus.includes(q)), manque = c.cles.filter(q => !ok.includes(q)), d = c.dit.filter(([, re]) => dit(re, n)), bon = c.bon.includes(choix);
    note(S, 'avant', 'Questions · ' + t, 1.5, ok.length / c.cles.length, ok.length ? 'Demandé : ' + ok.map(q => LIB[q]).join(', ') : 'Aucune question utile', manque.length ? 'Pas demandé : ' + manque.map(q => LIB[q]).join(', ') + '.' : 'Tout a été vérifié.');
    note(S, 'avant', 'Décision · ' + t, 2, +bon, CHOIX[choix], c.rep); note(S, 'avant', 'Explication · ' + t, 1.5, bon ? d.length / c.dit.length : 0, `« ${texte} »`, d.length < c.dit.length || !bon ? 'Attendu : ' + c.dit.map(x => x[0].charAt(0).toLowerCase() + x[0].slice(1)).join(' ; ') + '.' : 'Bien expliqué.');
    Object.assign(a, { etat: 1, choix, texte }); S.t += 6; return S.r.slice(n0);
  }

  const appels = S => S.films.filter(x => x.appel && !x.appel.fini), reste = S => ({ films: S.films.filter(x => !x.etat).length, appels: appels(S).length, avant: S.avant.filter(x => !x.etat).length });
  const fini = S => { const r = reste(S); return !r.films && !r.appels && !r.avant; };
  function finir(S) { // ce qui n'est pas fait compte zéro
    for (const e of S.films) { const f = film(e.k), t = `${f.nom} · ${f.m.title}`; if (!e.etat) { note(S, 'repere', t, 1, 0, 'Cliché pas lu', '', e.k); note(S, 'lecture', 'Conclusion · ' + t, 4, 0, 'Cliché pas lu', f.m.text, e.k); if (f.d === 2) note(S, 'alerte', 'Appel · ' + t, 3, 0, 'Personne n’a été prévenu', f.conduite, e.k); } else if (e.appel && !e.appel.fini) note(S, 'alerte', 'Appel · ' + t, 2, 0, 'Appel jamais passé', f.conduite, e.k); }
    for (const a of S.avant) if (!a.etat) note(S, 'avant', `${IMG_AVANT[a.k].patient.name} · ${IMG_AVANT[a.k].ex}`, 5, 0, 'Pas vu', IMG_AVANT[a.k].rep); S.clos = true;
  }
  function bilan(S) { const cats = {}; let a = 0, b = 0; for (const x of S.r) { const c = cats[x.cat] = cats[x.cat] || { a: 0, b: 0, l: [] }; c.a += x.f * x.pts; c.b += x.pts; c.l.push(x); a += x.f * x.pts; b += x.pts; } return { cats, total: b ? Math.round(200 * a / b) / 10 : 0 }; }
  return { MODES, THEMES, CATS, DELAIS, CHOIX, film, ageDe, choisir, nouveau, idScore, estImg, xp, heure, decoupe, juge, dansZone, signer, appeler, parle, decide, appels, reste, fini, finir, bilan };
})();

// ───────── Visionneuse : zoom, déplacement, contraste, négatif, et un repère à poser ─────────
function visionneuse(box, m, o = {}) {
  let z = 1, x = 0, y = 0, pt = o.point || null, d = null;
  const ell = (o.zones || []).map(([cx, cy, rx, ry]) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"/>`).join('');
  box.innerHTML = `<div class="i-ecran" tabindex="0" aria-label="Cliché. Touche l’image pour montrer une anomalie."><div class="i-plan"><img src="${m.img}" alt="${esc(m.title)}" draggable="false"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${ell}</svg><i class="i-pt" hidden></i></div></div>
    <div class="i-outils"><button type="button" class="btn small" data-o="-" aria-label="Dézoomer">−</button><button type="button" class="btn small" data-o="+" aria-label="Zoomer">+</button><button type="button" class="btn small" data-o="0">Recentrer</button><button type="button" class="btn small" data-o="n" aria-pressed="false">Négatif</button><label>Contraste <input type="range" data-r="c" min="60" max="260" value="100"></label><label>Lumière <input type="range" data-r="l" min="50" max="220" value="100"></label></div>
    <p class="small muted i-src">${esc(m.credit)}${o.fini ? ` · <a href="${esc(m.page)}" target="_blank" rel="noopener">source</a>` : ''}</p>`;
  const $e = box.querySelector('.i-ecran'), $p = box.querySelector('.i-plan'), $i = box.querySelector('img'), $t = box.querySelector('.i-pt'), R = { c: 100, l: 100, n: false };
  const pose = () => { const w = $p.offsetWidth * (z - 1) / 2, h = $p.offsetHeight * (z - 1) / 2; x = Math.max(-w, Math.min(w, x)); y = Math.max(-h, Math.min(h, y)); $p.style.transform = `translate(${x}px,${y}px) scale(${z})`; $t.style.transform = `translate(-50%,-50%) scale(${1 / z})`; };
  const marque = () => { $t.hidden = !Array.isArray(pt); if (!$t.hidden) { $t.style.left = pt[0] + '%'; $t.style.top = pt[1] + '%'; } }, zoom = f => { z = Math.max(1, Math.min(6, z * f)); pose(); };
  box.querySelectorAll('[data-o]').forEach(b => b.onclick = () => { const k = b.dataset.o; if (k === '+') zoom(1.5); else if (k === '-') zoom(1 / 1.5); else if (k === '0') { z = 1; x = y = 0; pose(); } else { R.n = !R.n; b.setAttribute('aria-pressed', R.n); b.classList.toggle('primary', R.n); filtre(); } });
  const filtre = () => { $i.style.filter = `${R.n ? 'invert(1) ' : ''}brightness(${R.l}%) contrast(${R.c}%)`; }; box.querySelectorAll('[data-r]').forEach(r => r.oninput = () => { R[r.dataset.r] = +r.value; filtre(); });
  $e.addEventListener('wheel', e => { e.preventDefault(); zoom(e.deltaY < 0 ? 1.15 : 1 / 1.15); }, { passive: false });
  const doigts = new Map(); let ecart = 0; const dist = () => { const [a, b] = [...doigts.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
  $e.onpointerdown = e => { doigts.set(e.pointerId, [e.clientX, e.clientY]); $e.setPointerCapture(e.pointerId); if (doigts.size === 2) { ecart = dist(); d = null; } else d = { x: e.clientX, y: e.clientY, x0: x, y0: y, b: false }; };
  $e.onpointermove = e => { if (!doigts.has(e.pointerId)) return; doigts.set(e.pointerId, [e.clientX, e.clientY]); if (doigts.size === 2) { const n = dist(); if (ecart) zoom(n / ecart); ecart = n; } else if (d) { const dx = e.clientX - d.x, dy = e.clientY - d.y; if (Math.hypot(dx, dy) > 6) d.b = true; if (d.b) { x = d.x0 + dx; y = d.y0 + dy; pose(); } } };
  $e.onpointerup = $e.onpointercancel = e => { doigts.delete(e.pointerId); if (d && !d.b && e.type === 'pointerup' && o.sur) { const r = $i.getBoundingClientRect(), px = 100 * (e.clientX - r.left) / r.width, py = 100 * (e.clientY - r.top) / r.height; if (px >= 0 && px <= 100 && py >= 0 && py <= 100) { pt = [Math.round(px * 10) / 10, Math.round(py * 10) / 10]; marque(); o.sur(pt); } } d = null; };
  marque(); return { efface() { pt = null; marque(); } };
}

// ───────── Écrans ─────────
let imagerie = null, i3d = null, poseI = {}, imgDe = null, filmVu = null; // imagerie : vacation en cours, relue au démarrage ; filmVu : cliché affiché au mur
const chargeImagerie = () => { const s = store.get('imagerie', null); imagerie = s && Imagerie.THEMES[s.theme] && s.films.every(f => IMG_CAS[f.k] && MEDIA_IMG[f.k]) && s.avant.every(a => IMG_AVANT[a.k]) ? s : null; };
const sauveImg = () => store.set('imagerie', imagerie);
const imgEn3d = v => { if (v !== undefined) store.set('imagerie3d', v); return store.get('imagerie3d', true); };
const pluriel = (n, s) => `${n} ${s}${n > 1 ? 's' : ''}`;

function renderImagerieAccueil() {
  stopStation(); if (imagerie) return imagerie.clos ? renderBilanImg() : renderImagerie();
  const m = (t, mode) => { const p = progress[`img~${t}~${mode}`]; return p ? `${mode === 'reel' ? 'réel' : 'entraînement'} ${p.best.toFixed(1).replace('.', ',')}/20` : ''; }; let mode = store.get('imgMode', 'entrainement');
  $app.innerHTML = `<div class="debrief garde bloc"><button class="btn ghost" id="home">← Retour à l'hôpital</button>
    <section class="g-hero i-hero"><h2>🩻 Imagerie</h2><p>Une vacation : cinq vrais clichés à lire et deux patients à voir avant leur examen.</p></section>
    <div class="b-modes" role="group" aria-label="Mode">${Object.entries(Imagerie.MODES).map(([k, [ic, t, d]]) => `<button class="card" data-mode="${k}"><b>${ic} ${t}</b><small>${d}</small></button>`).join('')}</div>
    <div class="g-choix">${Object.entries(Imagerie.THEMES).map(([k, [ic, t, d]]) => `<button class="card g-type" data-t="${k}"><span>${ic}</span><b>${t}</b><small>${d}</small><small>${[m(k, 'entrainement'), m(k, 'reel')].filter(Boolean).join(', ') || 'Pas encore faite'}</small></button>`).join('')}</div>
    <div class="card"><h3>Comment ça marche</h3><ul><li>Lis les demandes : c’est à toi de choisir le cliché à ouvrir en premier.</li><li>Montre l’anomalie sur l’image, décris-la, puis conclus avec tes mots. Un cliché peut être normal.</li><li>Un résultat grave se téléphone tout de suite : qui, quoi, que faire.</li><li>Avant un examen, cherche ce qui l’interdit, puis décide.</li></ul>
      <p class="small muted">Les clichés sont de vrais examens libres de droits. Les noms et les histoires sont inventés. Contenu écrit par une IA, sans relecture par un médecin : vérifie avec tes cours.</p></div></div>`;
  document.getElementById('home').onclick = () => renderHome();
  const ui = () => $app.querySelectorAll('[data-mode]').forEach(b => { b.classList.toggle('on', b.dataset.mode === mode); b.setAttribute('aria-pressed', b.dataset.mode === mode); }); ui();
  $app.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { mode = b.dataset.mode; store.set('imgMode', mode); ui(); });
  $app.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { const rec = store.get('imgRecents', { films: [], avant: [] }); imagerie = Imagerie.nouveau(b.dataset.t, mode, rec); store.set('imgRecents', { films: [...imagerie.films.map(f => f.k), ...rec.films].slice(0, 20), avant: [...imagerie.avant.map(f => f.k), ...rec.avant].slice(0, 4) }); imagerie.jours0 = joursJoues(); imagerie.avantP = progress[Imagerie.idScore(imagerie)] || null; sauveImg(); renderImagerie(['Dr Valmont, radiologue : « Cinq clichés t’attendent en salle de lecture, et deux patients dans les box. Commence par ce qui presse. »']); });
  window.scrollTo(0, 0);
}

const objectifI = S => { const r = Imagerie.reste(S); return [r.appels && `📞 ${pluriel(r.appels, 'appel')} à passer`, r.films && `🩻 ${pluriel(r.films, 'cliché')} à lire`, r.avant && `🧑 ${pluriel(r.avant, 'patient')} à voir`].filter(Boolean).join(' · ') || 'Tout est fait : va voir Dr Valmont'; };
function lieuI(id, dire) {
  const S = imagerie, r = Imagerie.reste(S);
  if (id === 'ecran') return listeFilms();
  if (id === 'tel') { const a = Imagerie.appels(S); return a.length ? (a.length === 1 ? pageAppel(a[0].k) : choixAppel(a)) : dire(['Personne à appeler pour l’instant.']); }
  if (/^avant/.test(id)) { const i = +id.slice(5); return S.avant[i].etat ? dire(['Ce box est libre.']) : pageAvant(i); }
  if (id === 'senior') { if (Imagerie.fini(S)) return cloreImg(); return confirmModal(`Dr Valmont : « Il reste : ${[r.films && pluriel(r.films, 'cliché'), r.appels && pluriel(r.appels, 'appel'), r.avant && pluriel(r.avant, 'patient')].filter(Boolean).join(', ')}. Tu t’arrêtes vraiment là ? » Ce qui n’est pas fait comptera zéro.`, 'Finir la vacation', cloreImg); }
}
function renderImagerie(infos = []) { stopStation(); if (!imagerie) return renderImagerieAccueil(); if (imagerie.clos) return renderBilanImg(); if (!(imgEn3d() && renderImg3d(infos))) renderImgListe(infos); }
function renderImgListe(infos = []) {
  const S = imagerie, r = Imagerie.reste(S), dire = l => renderImgListe(l), L = [['ecran', '🩻 Salle de lecture', r.films ? pluriel(r.films, 'cliché') + ' à lire' : 'tout est lu'], ['tel', '📞 Téléphone', r.appels ? pluriel(r.appels, 'appel') + ' à passer' : 'aucun appel à passer'], ...S.avant.map((a, i) => ['avant' + i, `🧑 Box ${i + 1}`, a.etat ? 'libre' : `${IMG_AVANT[a.k].patient.name} · ${IMG_AVANT[a.k].ex}`]), ['senior', '👩‍⚕️ Dr Valmont, radiologue', 'finir la vacation']];
  $app.innerHTML = `<div class="debrief garde bloc"><div class="g-haut"><button class="btn ghost" id="home">← Pause</button><b class="g-heure">🩻 ${Imagerie.heure(S)}</b><button class="btn ghost" id="i-stop">Abandonner</button></div><h2>Vacation d’imagerie</h2>
    ${peut3d() ? '<button class="btn" id="i-3d">🚶 Se déplacer en 3D</button>' : ''}${infos.length ? `<div class="g-infos" role="status">${infos.map(i => `<p>${i}</p>`).join('')}</div>` : ''}
    <h3>Où vas-tu ?</h3><div class="g-liste">${L.map(([k, t, d]) => `<button class="card b-lieu" data-lieu="${k}"><b>${t}</b><br><small class="muted">${esc(d)}</small></button>`).join('')}</div></div>`;
  document.getElementById('home').onclick = () => renderHome(); if (document.getElementById('i-3d')) document.getElementById('i-3d').onclick = () => { imgEn3d(true); renderImagerie(); };
  document.getElementById('i-stop').onclick = () => confirmModal('Abandonner cette vacation ? Elle ne sera pas notée.', 'Abandonner', () => { imagerie = null; sauveImg(); renderImagerieAccueil(); });
  $app.querySelectorAll('[data-lieu]').forEach(b => b.onclick = () => lieuI(b.dataset.lieu, dire)); window.scrollTo(0, 0);
}
function renderImg3d(infos) {
  if (!window.Hopital3D && document.readyState !== 'complete') { addEventListener('load', () => { if (imagerie && !current && document.querySelector('.i3d-charge')) renderImagerie(infos); }, { once: true }); $app.innerHTML = '<p class="i3d-charge muted">Ouverture du service…</p>'; return true; }
  if (!peut3d()) return false;
  const S = imagerie, tactile = matchMedia('(pointer: coarse)').matches; if (i3d) { i3d.dispose(); i3d = null; } if (imgDe !== S) { imgDe = S; poseI = {}; filmVu = null; }
  $app.innerHTML = `<div class="h3d"><div class="h3d-vue" id="h3d-vue"></div><div class="h3d-haut"><button class="btn" id="home" aria-label="Faire une pause">← Pause</button><b class="g-heure" id="i-heure"></b><span class="h3d-dr"><button class="btn" id="h-son"></button><button class="btn" id="i-liste">📋 Liste</button></span></div>
    <div class="h3d-infos" id="h3d-infos" role="status" hidden></div><div class="b-but" id="i-but"></div><div class="h3d-aide">${tactile ? 'Pouce gauche : marcher. Pouce droit : regarder.' : 'Flèches ou ZQSD : marcher. Glisser : regarder. Maj : courir. <button class="lien" id="h3d-viser">Regarder sans cliquer</button>'}</div></div>`;
  const sons = Sons3D.creer(store.get('hopital3dSons', settings.sfx));
  i3d = window.Hopital3D.mount(document.getElementById('h3d-vue'), { patients: [], imagerie: { patients: S.avant.map(a => ({ ...IMG_AVANT[a.k].patient, ex: IMG_AVANT[a.k].ex })), etat: () => ({ heure: Imagerie.heure(S), reste: Imagerie.reste(S), avant: S.avant.map(a => !!a.etat), img: filmVu ? MEDIA_IMG[filmVu].img : null, liste: S.films.map(f => { const x = Imagerie.film(f.k); return [x.nom, x.m.title, f.etat]; }) }) }, service: { id: 'imagerie', nom: 'Imagerie', etage: '-1', etages: [], equipe: {} }, pose: poseI, sons, pause: () => !$modal.hidden, on: {
    lieu: id => lieuI(id, direI), sortie: () => renderHome(), dit: t => direI([t]), lance() { const a = document.querySelector('.h3d-aide'); if (a && tactile) a.hidden = true; }, lent() { direI(['L’image est lente sur cet appareil. Le bouton « Liste » permet de jouer sans la 3D.']); },
  } });
  if (!i3d) return false;
  majI(); direI(infos); document.getElementById('home').onclick = () => renderHome(); document.getElementById('i-liste').onclick = () => { imgEn3d(false); renderImagerie(); };
  const $s = document.getElementById('h-son'), ui = () => { const a = sons.actif(); $s.textContent = a ? '🔊' : '🔇'; $s.title = a ? 'Couper les sons' : 'Remettre les sons'; $s.setAttribute('aria-label', $s.title); }; ui(); $s.onclick = () => { const a = !sons.actif(); store.set('hopital3dSons', a); sons.actif(a); ui(); $s.blur(); };
  const $v = document.getElementById('h3d-viser'); if ($v) $v.onclick = () => { $v.blur(); i3d.viser(); };
  window.scrollTo(0, 0); return true;
}
function direI(l) { const $i = document.getElementById('h3d-infos'), $a = document.querySelector('.h3d-aide'); if (!$i || !l.length) return; $a.classList.add('attend'); $i.innerHTML = `${l.map(i => `<p>${i}</p>`).join('')}<button class="btn" id="h3d-ok">Fermer</button>`; $i.hidden = false; document.getElementById('h3d-ok').onclick = () => { $i.hidden = true; $a.classList.remove('attend'); }; }
function majI() { const $h = document.getElementById('i-heure'), $b = document.getElementById('i-but'); if ($h) $h.textContent = '🩻 ' + Imagerie.heure(imagerie); if ($b) $b.textContent = objectifI(imagerie); if (i3d) i3d.maj(); }
function sortI(infos = []) { closeModal(); sauveImg(); if (document.getElementById('h3d-vue') && i3d) { majI(); direI(infos); } else renderImgListe(infos); }

const pageI = (titre, html, o = {}) => { openModal(`<div class="b-page"><div class="b-tete"><h3>${titre}</h3><button class="btn small" id="b-quit" aria-label="Fermer et reprendre plus tard">✕</button></div>${html}</div>`); $modal.querySelector('.modal-card').classList.toggle('wide', !!o.large); document.getElementById('b-quit').onclick = o.quit || (() => sortI()); };
const nomNote = x => x.cat === 'repere' ? 'Zone montrée' : x.cat === 'tri' ? 'Priorité' : x.cat === 'avant' ? x.t : x.t.split(' · ')[0];
const verI = x => `<div class="b-ver ${x.f >= 0.99 ? 'ok' : x.f > 0 ? 'mi' : 'non'}"><b>${x.f >= 0.99 ? '✅' : x.f > 0 ? '🟠' : '❌'} ${esc(nomNote(x))}</b>${x.rep ? `<p>${esc(x.rep)}</p>` : ''}</div>`;

function listeFilms() {
  const S = imagerie; pageI('🩻 Clichés à lire', `<p class="small muted">Par ordre d’arrivée. À toi de choisir par lequel commencer.</p><div class="i-liste">${S.films.map(e => { const f = Imagerie.film(e.k); return `<button class="card" data-k="${e.k}" ${e.etat ? 'disabled' : ''}><b>${esc(f.nom)}, ${Imagerie.ageDe(f)}</b> <small class="muted">${esc(f.de)} · ${esc(f.doc)}</small><span>${esc(f.m.title)}</span><small>« ${esc(f.dem)} »</small>${e.etat ? '<small>✔ Compte rendu signé</small>' : e.brouillon ? '<small>✏️ Commencé</small>' : ''}</button>`; }).join('')}</div>`, { large: true });
  $mbody.querySelectorAll('[data-k]').forEach(b => b.onclick = () => pageFilm(b.dataset.k));
}
function pageFilm(k) {
  const S = imagerie, e = S.films.find(x => x.k === k), f = Imagerie.film(k), b = e.brouillon = e.brouillon || { point: null, desc: '', concl: '', delai: null }, $ = id => document.getElementById(id); filmVu = k; if (i3d) i3d.maj();
  pageI(`🩻 ${esc(f.nom)}, ${Imagerie.ageDe(f)}`, `<p class="small muted">${esc(f.m.title)} · ${esc(f.de)}, ${esc(f.doc)}</p><div class="i-duo"><div id="i-vue"></div><form id="i-cr"><div class="b-dit"><b>Demande</b><p>« ${esc(f.dem)} »</p></div>
    <button type="button" class="b-carte" id="i-rien"><i></i>Rien d’anormal à montrer</button><p class="small muted" id="i-aide">Touche l’image à l’endroit de l’anomalie, ou choisis ce bouton.</p>
    <label>Description<textarea id="i-desc" rows="4" placeholder="Ce que tu vois, où, de quel côté…">${esc(b.desc)}</textarea></label><label>Conclusion<textarea id="i-concl" rows="2" placeholder="Ton diagnostic, en une phrase">${esc(b.concl)}</textarea></label>
    <div class="b-puces" role="group" aria-label="Délai">${[2, 1, 0].map(d => `<button type="button" class="chip" data-d="${d}">${Imagerie.DELAIS[d].join(' ')}</button>`).join('')}</div><p class="small i-err" id="i-err" role="alert"></p><div class="row"><button class="btn primary">Signer le compte rendu</button></div></form></div>`, { large: true });
  const ui = () => { const r = b.point === 'rien'; $('i-rien').classList.toggle('on', r); $('i-rien').setAttribute('aria-pressed', r); $('i-rien').querySelector('i').textContent = r ? '✓' : ''; $mbody.querySelectorAll('[data-d]').forEach(x => { x.classList.toggle('on', +x.dataset.d === b.delai); x.setAttribute('aria-pressed', +x.dataset.d === b.delai); }); };
  const v = visionneuse($('i-vue'), f.m, { point: b.point, sur: p => { b.point = p; ui(); sauveImg(); } }); ui();
  $('i-rien').onclick = () => { b.point = b.point === 'rien' ? null : 'rien'; v.efface(); ui(); sauveImg(); }; $('i-desc').oninput = () => { b.desc = $('i-desc').value; sauveImg(); }; $('i-concl').oninput = () => { b.concl = $('i-concl').value; sauveImg(); };
  $mbody.querySelectorAll('[data-d]').forEach(x => x.onclick = () => { b.delai = +x.dataset.d; ui(); sauveImg(); });
  $('i-cr').onsubmit = ev => { ev.preventDefault(); const m = !b.point ? 'Montre l’anomalie sur l’image, ou choisis « Rien d’anormal ».' : !b.concl.trim() ? 'Il manque ta conclusion.' : b.delai === null ? 'Choisis un délai pour prévenir le médecin.' : ''; if (m) { $('i-err').textContent = m; return; }
    const l = Imagerie.signer(S, k, { ...b, desc: b.desc.trim(), concl: b.concl.trim() }); delete e.brouillon; sauveImg(); const apres = () => sortI([e.appel ? `Compte rendu signé. Appelle ${f.doc} : le téléphone est à côté de l’écran.` : e.inutile ? `${f.doc}, au téléphone : « Merci, mais ça pouvait attendre le compte rendu. »` : 'Compte rendu signé.']);
    if (S.mode === 'reel') return apres();
    pageI('Correction', `<div class="i-duo"><div id="i-vue"></div><div>${l.map(verI).join('')}<div class="row"><button class="btn primary" id="b-ok">Continuer</button></div></div></div>`, { large: true, quit: apres }); visionneuse($('i-vue'), f.m, { zones: f.zones, point: e.point, fini: true }); $('b-ok').onclick = apres; };
}
function choixAppel(l) { pageI('📞 Qui appelles-tu ?', `<div class="i-liste">${l.map(e => { const f = Imagerie.film(e.k); return `<button class="card" data-k="${e.k}"><b>${esc(f.doc)}</b><small>${esc(f.nom)} · ${esc(f.m.title)}</small></button>`; }).join('')}</div>`); $mbody.querySelectorAll('[data-k]').forEach(b => b.onclick = () => pageAppel(b.dataset.k)); }
function pageAppel(k, log = [[0, 'Allô, oui, je t’écoute ?']]) {
  const S = imagerie, f = Imagerie.film(k);
  pageI(`📞 ${esc(f.doc)}`, `<p class="small muted">${esc(f.de)}. Parle-lui comme au téléphone.</p><div class="b-log" aria-live="polite">${log.map(([q, t]) => `<p class="${q ? 'toi' : ''}">${esc(t)}</p>`).join('')}</div><form id="b-form" class="b-form b-col"><textarea id="b-txt" rows="3" placeholder="Bonjour, je suis l’externe d’imagerie…" aria-label="Ce que tu dis au téléphone"></textarea><button class="btn primary">Dire</button></form>`);
  const $t = document.getElementById('b-txt'); if (!matchMedia('(pointer: coarse)').matches) $t.focus();
  document.getElementById('b-form').onsubmit = ev => { ev.preventDefault(); const t = $t.value.trim(); if (!t) return $t.focus(); const r = Imagerie.appeler(S, k, t); sauveImg(); if (r.suite) return pageAppel(k, [...log, [1, t], [0, r.dit]]);
    const fin = () => sortI([`${esc(f.doc)} : « ${r.dit} »`]); if (S.mode === 'reel') return fin(); pageI('Correction', `${verI(r.x)}<div class="row"><button class="btn primary" id="b-ok">Raccrocher</button></div>`, { quit: fin }); document.getElementById('b-ok').onclick = fin; };
}
function pageAvant(i) {
  const S = imagerie, a = S.avant[i], c = IMG_AVANT[a.k], $ = id => document.getElementById(id);
  pageI(`🧑 ${esc(c.patient.name)}, ${c.patient.age} ans`, `<div class="b-dit"><b>${esc(c.ex)}</b><p>« ${esc(c.dem)} »</p>${c.bio ? `<p class="small">${esc(c.bio)}</p>` : ''}</div><p class="small muted">Vérifie ce qui pourrait interdire l’examen, puis décide.</p><div class="b-log" id="b-log" aria-live="polite">${a.log.map(([q, t]) => `<p class="${q ? 'toi' : ''}">${esc(t)}</p>`).join('')}</div>${saisieB('Pose ta question…', 'Dire')}
    <h4>Ta décision</h4><div class="b-puces" id="i-dec">${Object.entries(Imagerie.CHOIX).map(([k, t]) => `<button type="button" class="chip" data-c="${k}">${t}</button>`).join('')}</div><textarea id="i-pq" rows="2" placeholder="Explique pourquoi, et ce que tu proposes" aria-label="Ton explication">${esc(a.pq || '')}</textarea><p class="small i-err" id="i-err" role="alert"></p><div class="row"><button class="btn primary" id="b-ok">Valider la décision</button></div>`);
  const ui = () => $mbody.querySelectorAll('[data-c]').forEach(b => { b.classList.toggle('on', b.dataset.c === a.c); b.setAttribute('aria-pressed', b.dataset.c === a.c); }), $l = $('b-log'); $l.scrollTop = $l.scrollHeight; ui();
  surSaisie(t => { Imagerie.parle(S, i, t); sauveImg(); pageAvant(i); }); $mbody.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { a.c = b.dataset.c; ui(); sauveImg(); }); $('i-pq').oninput = () => { a.pq = $('i-pq').value; sauveImg(); };
  $('b-ok').onclick = () => { if (!a.c || !(a.pq || '').trim()) { $('i-err').textContent = !a.c ? 'Choisis une décision.' : 'Explique ta décision.'; return; } const l = Imagerie.decide(S, i, a.c, a.pq.trim()), fin = () => sortI([a.c === 'oui' ? 'Manip radio : « C’est noté, on y va. »' : 'Manip radio : « D’accord, je préviens le service. »']); sauveImg(); if (S.mode === 'reel') return fin(); pageI('Correction', `${l.map(verI).join('')}<div class="row"><button class="btn primary" id="b-ok">Continuer</button></div>`, { quit: fin }); $('b-ok').onclick = fin; };
}

function cloreImg() {
  if (!imagerie.clos) {
    closeModal(); Imagerie.finir(imagerie); const s = Imagerie.bilan(imagerie), k = Imagerie.idScore(imagerie), a = progress[k] || { best: 0, attempts: 0 }; progress[k] = { best: Math.max(a.best, s.total), attempts: a.attempts + 1, last: s.total, date: Date.now() }; store.set('progress', progress); sauveImg();
    if (Cloud.loggedIn) Cloud.saveResult(k, progress[k], null).catch(e => toast('Note gardée sur l’appareil mais pas envoyée en ligne (' + e.message + ').'));
  }
  renderBilanImg();
}
function renderBilanImg() {
  stopStation(); const S = imagerie, b = Imagerie.bilan(S), n = x => x.toFixed(1).replace('.', ','), k = Imagerie.idScore(S), avant = { ...progress }; if (S.avantP) avant[k] = S.avantP; else delete avant[k];
  const mot = b.total >= 16 ? 'Œil de radiologue 👏' : b.total >= 12 ? 'Bonne vacation' : b.total >= 10 ? 'Vacation difficile' : 'À refaire', src = [...new Set(['alerte', ...S.avant.flatMap(a => IMG_AVANT[a.k].src)])], ligne = x => `<div class="b-ver ${x.f >= 0.99 ? 'ok' : x.f > 0 ? 'mi' : 'non'}"><b>${x.f >= 0.99 ? '✅' : x.f > 0 ? '🟠' : '❌'} ${esc(nomNote(x))}</b><p class="small muted">Toi : ${esc(x.toi)}</p>${x.rep ? `<p>${esc(x.rep)}</p>` : ''}</div>`;
  $app.innerHTML = `<div class="debrief garde bloc"><button class="btn ghost" id="home">← Retour à l'hôpital</button>
    <div class="card"><div class="score-hero"><div class="score-ring" style="--p:${Math.round(b.total * 5)};--sc:${b.total >= 14 ? 'var(--green)' : b.total >= 10 ? 'var(--amber)' : 'var(--red)'}"><div><b>${b.total.toFixed(1)}</b><span>/ 20</span></div></div><div><div class="small muted">🩻 ${Imagerie.THEMES[S.theme][1]} · ${Imagerie.MODES[S.mode][1]}</div><div class="verdict">${mot}</div></div></div>
      <div class="bars">${Object.entries(Imagerie.CATS).filter(([q]) => b.cats[q]).map(([q, [, t]]) => { const x = b.cats[q], v = 20 * x.a / x.b; return `<div class="bar-row"><span>${t}</span><div class="bar"><i style="width:${v * 5}%"></i></div><span class="pts">${n(v)}/20</span></div>`; }).join('')}</div></div>
    ${carteGains(Carriere.etat(avant, S.jours0 || []), maCarriere())}
    ${S.films.map((e, i) => { const f = Imagerie.film(e.k); return `<details class="card b-bil" data-f="${i}"><summary><h3>🩻 ${esc(f.nom)} · ${esc(f.m.title)}</h3></summary><p class="small">« ${esc(f.dem)} »</p><div class="i-vb"></div>${S.r.filter(x => x.k === e.k).map(ligne).join('')}</details>`; }).join('')}
    <details class="card b-bil" open><summary><h3>🧑 Avant l’examen</h3></summary>${S.r.filter(x => x.cat === 'avant').map(ligne).join('')}</details>
    <div class="card small muted"><p>Les clichés viennent de Wikimedia Commons (auteur et licence sous chaque image). Les histoires, les délais et les réponses attendues sont écrits par une IA, sans relecture par un médecin : à vérifier avec tes cours.</p><ul>${src.map(s => `<li><a href="${SOURCES_IMG[s][1]}" target="_blank" rel="noopener">${SOURCES_IMG[s][0]}</a></li>`).join('')}</ul></div>
    <div class="actions-row"><button class="btn primary big" id="i-new">🩻 Autre vacation</button><button class="btn big" id="home2">🏥 Retour à l'hôpital</button></div></div>`;
  $app.querySelectorAll('[data-f]').forEach(d => d.ontoggle = () => { const $v = d.querySelector('.i-vb'); if (d.open && !$v.innerHTML) { const e = S.films[d.dataset.f], f = Imagerie.film(e.k); visionneuse($v, f.m, { zones: f.zones, point: e.point, fini: true }); } });
  const sortir = () => { imagerie = null; sauveImg(); }; document.getElementById('home').onclick = document.getElementById('home2').onclick = () => { sortir(); renderHome(); }; document.getElementById('i-new').onclick = () => { sortir(); renderImagerieAccueil(); };
  const $vc = document.getElementById('voir-carriere'); if ($vc) $vc.onclick = () => { sortir(); renderCarriere(); }; window.scrollTo(0, 0);
}
// Plateau technique : bloc, imagerie ou déchocage
function choixSousSol(suite = '') { openModal(`<h3>Où vas-tu ?</h3>${suite ? `<p>${suite}</p>` : ''}<div class="h3d-etages"><button class="btn" id="ss-img">🩻 Imagerie <small>${imagerie ? 'vacation en cours' : 'une vacation'}</small></button><button class="btn" id="ss-bloc">😷 Bloc opératoire <small>${bloc ? 'intervention en cours' : 'une intervention'}</small></button><button class="btn" id="ss-dz">🚨 Déchocage <small>${dechoc ? 'patient en cours' : 'derrière les urgences'}</small></button><button class="btn" id="ss-ecg">📈 Atelier ECG <small>${atel ? 'exercice en cours' : 'compas, électrodes, cœur'}</small></button><button class="btn" id="ss-mains">🧤 Atelier de gestes <small>${mainsS ? 'geste en cours' : 'piquer, coudre, masser'}</small></button></div><div class="row"><button class="btn" id="m-close">Rester ici</button></div>`); document.getElementById('ss-mains').onclick = () => { closeModal(); renderMains(); }; document.getElementById('ss-ecg').onclick = () => { closeModal(); renderAtelier(); }; document.getElementById('ss-dz').onclick = () => { closeModal(); renderDechocAccueil(); }; document.getElementById('m-close').onclick = closeModal; document.getElementById('ss-img').onclick = () => { closeModal(); renderImagerieAccueil(); }; document.getElementById('ss-bloc').onclick = () => { closeModal(); renderBlocAccueil(); }; }
