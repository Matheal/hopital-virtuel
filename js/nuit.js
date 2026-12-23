// Garde de nuit dans les étages (appels : js/nuit-cas.js ; couloirs en 3D : js/nuit3d.js) : le téléphone sonne, on interroge l'infirmier·e, on trie, on se déplace, on traite, on transmet au matin.
// L'heure avance avec les gestes (question, trajet, soin), jamais toute seule. Mode Réel : aucune correction avant le bilan.
const Nuit = (() => {
  const MODES = { entrainement: ['🧭', 'Entraînement', 'La correction arrive après chaque patient.'], reel: ['🎯', 'Réel', 'Personne ne te corrige. Tes erreurs te sont montrées au bilan.'] };
  const THEMES = { courte: ['🌙', 'Nuit calme', 'Cinq appels', 5], longue: ['🌃', 'Nuit chargée', 'Huit appels, dont plusieurs en même temps', 8] };
  const CATS = { tri: ['🚦', 'Trier et arriver à temps'], tel: ['📞', 'Au téléphone'], lit: ['🩺', 'Au lit du patient'], decision: ['💊', 'Décider'], releve: ['🌅', 'Transmettre au matin'] };
  const CHOIX = { va: 'J’arrive tout de suite', tard: 'Je passe plus tard', tel: 'On règle ça par téléphone' }, LIMITE = { 2: 15, 1: 60, 0: 240 }, FIN = 12 * 60;
  const N = t => NLP.normalize(t), dit = (re, n) => Maternite.dit(re, n), melange = l => { const a = l.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const cas = a => NUIT_CAS[a.k], nom = a => { const [t, , ...n] = cas(a).p.name.split(' '); return `${t} ${n.join(' ')}`; };

  function nouveau(theme, mode, rec = []) {
    const n = THEMES[theme][3], C = Object.keys(NUIT_CAS), pr = (u, q) => melange(C.filter(k => NUIT_CAS[k].u === u)).sort((a, b) => rec.includes(a) - rec.includes(b)).slice(0, q);
    const urg = melange(pr(2, n === 5 ? 2 : 4)), moy = melange(pr(1, n === 5 ? 1 : 2)), bas = melange(pr(0, 2)), ordre = n === 5 ? [bas[0], urg[0], moy[0], urg[1], bas[1]] : [bas[0], urg[0], moy[0], urg[1], bas[1], urg[2], moy[1], urg[3]];
    // Deux appels se suivent de quelques minutes, puis la nuit respire
    let t = 20; const at = ordre.map((_, i) => { const x = t; t += i % 2 ? 75 + Math.floor(Math.random() * 25) : 3 + Math.floor(Math.random() * 4); return x; }), ch = {};
    return { theme, mode, t: 0, etage: 'interne', r: [], appels: ordre.map((k, i) => { const s = NUIT_CAS[k].s; ch[s] = (ch[s] || 0) + 1; return { k, at: at[i], ch: `${NUIT_SERVICES[s][0]}0${ch[s]}`, place: ch[s] - 1, etat: 'avenir', log: [], vus: [], telFait: [] }; }) };
  }
  const idScore = S => `nuit~${S.theme}~${S.mode}`, estNuit = id => id.startsWith('nuit~');
  const xp = (id, p) => Math.round(p.best * (id.endsWith('~reel') ? 7 : 5)) + (p.best >= 10 ? 10 * Math.min(10, (p.attempts || 1) - 1) : 0);
  const hh = t => { const m = (20 * 60 + t) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; }, heure = S => hh(S.t);
  const note = (S, a, cat, t, pts, f, toi, rep) => { const x = { a: a ? a.k : null, cat, t, pts, f: Math.max(0, Math.min(1, f)), toi, rep }; S.r.push(x); return x; };
  const cite = t => t ? `« ${t} »` : 'Rien', bas1 = s => s.charAt(0).toLowerCase() + s.slice(1), attendus = l => l.map(x => bas1(x[0])).join(' ; ');

  const actifs = S => S.appels.filter(a => a.at <= S.t && a.etat !== 'fini'), sonnent = S => actifs(S).filter(a => a.etat === 'avenir'), prochain = S => S.appels.filter(a => a.at > S.t).sort((a, b) => a.at - b.at)[0] || null;
  const avance = (S, m) => { S.t = Math.min(FIN + 180, S.t + m); };
  const fini = S => S.appels.every(a => a.etat === 'fini');
  function attendre(S) { if (actifs(S).length) return null; const p = prochain(S); S.t = p ? p.at : Math.max(S.t, FIN); return p; }

  // ── Questions et examens ──
  const Q = {
    glycemie: 'glycemi\\w*|dextro|glucose|sucre', ecg: 'ecg|electrocard\\w*|electro\\b', constantes: 'constantes|parametres|tension|\\bta\\b|pouls|satur\\w*|spo2|temperature|frequence|fievre|respire a combien', conscience: 'conscien\\w*|glasgow|reveill\\w*|repond\\w*|somnol\\w*|confus\\w*|orient\\w*|coherent', pupilles: 'pupill\\w*|yeux',
    neuro: 'neuro\\w*|deficit|force|paraly\\w*|parle\\w*|bras|visage|sourir\\w*|reflexes?|nuque|sensibilite|nihss', poumons: 'poumons?|(auscult\\w*|ecout\\w*)( \\w+){0,3} (poumons?|pulmo\\w*|thorax|respiration)|crepitants?|sibil\\w*', coeur: '(auscult\\w*|ecout\\w*)( \\w+){0,3} (coeur|cardi\\w*)|coeur|souffle\\b|bruits', ventre: 'ventre|abdo\\w*|vomi\\w*|mang\\w*|boit|avale\\w*|(palp\\w*)( \\w+){0,3} (ventre|vessie)|globe', jambes: 'jambes?|mollets?|hanches?|chevilles?|oedemes?|marche\\w*|membres?', peau: 'peau|marbrures?|plaies?|hematomes?|rougeur|catheter|chambre implantable|couleur|pale|plaques?|bosse', bouche: 'bouche|gorge',
    urines: 'urin\\w*|diurese|pipi|bladder|sonde|vessie|globe', selles: 'selles?|transit|constip\\w*|toucher rectal|caca', bio: 'bilan|biolog\\w*|prise de sang|creatinine|nfs|hemoglobine|potassium|kaliemie|plaquettes|neutrophiles|globules|gaz du sang|crp|labo\\w*|groupe|inr', traitement: 'traitement\\w*|medicament\\w*|prend\\b|prescri\\w*|perfusion|anticoag\\w*|donne|recu', allergie: 'allerg\\w*', antecedents: 'antecedent\\w*|histoire|alcool|bois|boit combien|verres?|opere\\w*|deja (eu|fait)|famille|pacemaker', debut: 'depuis quand|depuis combien|quand|heure|commence\\w*|debut\\w*|brutal\\w*|brusque\\w*', douleur: 'mal\\b|douleur\\w*|douloureu\\w*|irradi\\w*|ou exactement', vue: 'vue|vision|voit', respiration: 'respir\\w*|essouffl\\w*|souffle bien', dossier: 'dossier|limitation|palliati\\w*|directives|identite|etiquette|bracelet|nom (sur|de) la poche|poche|reanim\\w*|ecrit', famille: 'famille|fille|fils|proches?|confiance|conjoint\\w*' };
  const LIB = { glycemie: 'la glycémie', ecg: 'l’ECG', constantes: 'les constantes', conscience: 'la conscience', pupilles: 'les pupilles', neuro: 'l’examen neurologique', poumons: 'l’auscultation des poumons', coeur: 'l’auscultation du cœur', ventre: 'le ventre', jambes: 'les jambes', peau: 'la peau', urines: 'les urines', selles: 'le transit', bio: 'la biologie', traitement: 'les traitements', allergie: 'les allergies', antecedents: 'les antécédents', debut: 'le début', douleur: 'la douleur', dossier: 'le dossier ou l’identité', famille: 'la famille' };
  const DEF = { glycemie: 'Glycémie normale.', ecg: 'ECG sans anomalie récente.', conscience: 'Conscience normale.', pupilles: 'Pupilles normales.', neuro: 'Examen neurologique normal.', poumons: 'Auscultation normale.', coeur: 'Bruits du cœur réguliers.', ventre: 'Ventre souple.', jambes: 'Jambes normales, mollets souples.', peau: 'Rien de particulier sur la peau.', bouche: 'Rien de particulier.', urines: 'Les urines sont normales.', selles: 'Le transit est normal.', bio: 'Rien de marquant sur le dernier bilan.', traitement: 'Rien de particulier.', allergie: 'Aucune allergie connue.', antecedents: 'Rien de plus que dans le dossier.', debut: 'Depuis ce soir.', douleur: 'Pas de douleur.', vue: 'Pas de trouble de la vue.', respiration: 'La respiration est calme.', dossier: 'Rien de particulier dans le dossier.', famille: 'La famille n’est pas là cette nuit.' };
  const MAINS = ['pupilles', 'neuro', 'poumons', 'coeur', 'ventre', 'jambes', 'peau']; // il faut venir (sauf si l'infirmier·e l'a déjà vu)
  function questions(n) {
    let q = Object.keys(Q).filter(x => dit(Q[x], n)); const o = (x, l) => q.includes(x) && l.some(y => q.includes(y));
    if (/urin|vessie|bladder|sonde/.test(n)) q = q.filter(x => x !== 'ventre' || /ventre|abdo/.test(n)); if (/repond|parle/.test(n) && q.includes('conscience')) q = q.filter(x => x !== 'neuro' || /neuro|deficit|force/.test(n)); if (o('respiration', ['poumons', 'constantes'])) q = q.filter(x => x !== 'respiration'); if (/heure/.test(n) && !/quand|depuis|debut|commence|quelle heure/.test(n)) q = q.filter(x => x !== 'debut');
    if (/groupe|labo|bilan/.test(n)) q = q.filter(x => x !== 'dossier' || /dossier|identite|poche/.test(n)); if (o('antecedents', ['famille'])) q = q.filter(x => x !== 'antecedents' || /antecedent|deja/.test(n)); if (o('peau', ['urines'])) q = q.filter(x => x !== 'peau'); if (o('jambes', ['neuro'])) q = q.filter(x => x !== 'jambes' || /mollet|hanche/.test(n)); return q;
  }
  function decroche(S, a) { if (a.etat === 'avenir') { a.etat = 'appel'; a.pris = S.t; a.log.push([0, cas(a).ap]); avance(S, 1); } return a; }
  function demande(S, a, texte) { // au téléphone
    const c = cas(a), n = N(texte), out = [], neuf = c.tel.map((x, i) => i).filter(i => !a.telFait.includes(i) && dit(c.tel[i][1], n)); a.telFait.push(...neuf); a.log.push([1, texte]); let q = questions(n); const ordre = neuf.length > 0 && /\b(mets|met|fais|fait|arret\w*|stop|pos\w*|prepar\w*|donn\w*|commenc\w*|install\w*|assie\w*|asseoir|appel\w*|lanc\w*|branch\w*|coup\w*|gard\w*|prelev\w*|pass\w*)\b/.test(n); if (ordre) q = q.filter(x => !['traitement', 'dossier', 'bio'].includes(x) && !(x === 'glycemie' && !/glycemi|dextro/.test(n)));
    for (const x of q) if (MAINS.includes(x) && (c.u || a.k === 'deces')) out.push('Ça, il faut que tu viennes l’examiner.'); else { a.vus = [...new Set([...a.vus, x])]; out.push(c.q[x] || (x === 'constantes' ? 'Les constantes sont normales.' : DEF[x])); }
    if (/^(non|pas|surtout pas|ne)\b/.test(n) && neuf.length) out.push('D’accord, je ne donne rien.'); else if (neuf.length && (!q.length || ordre)) out.push(['D’accord, je fais ça tout de suite.', 'C’est noté, je m’en occupe.'][a.log.length % 2]);
    const l = [...new Set(out)]; if (!l.length) l.push('Euh… tu peux me redire ça autrement ?'); a.log.push(...l.map(t => [0, t])); avance(S, 1); return l;
  }
  function choisit(S, a, c) { if (c === 'tel') a.parTel = true; else { a.choix = a.choix || c; delete a.parTel; } if (a.etat === 'appel') a.etat = 'attente'; }
  const trajet = (S, s) => { if (S.etage !== s) { S.etage = s; avance(S, 3); } };
  function entre(S, a) { // au lit
    if (a.arrive != null) return; if (a.etat === 'avenir') decroche(S, a); a.choix = a.choix || 'va'; a.etat = 'attente'; delete a.parTel; avance(S, 1); a.arrive = S.t; const c = cas(a), lim = LIMITE[c.u], d = S.t - a.at; a.pire = !!c.pire && d > lim * (a.telFait.length ? 2.5 : 1.6); a.log.push([2, 'Tu arrives dans la chambre.']); if (a.pire) a.log.push([2, c.pire]); else if (c.dit) a.log.push([3, c.dit]);
  }
  function examine(S, a, texte) {
    const c = cas(a), n = N(texte), q = questions(n), out = []; a.log.push([1, texte]); for (const x of q) { a.vus = [...new Set([...a.vus, x])]; out.push(c.q[x] || (x === 'constantes' ? 'Les constantes sont normales.' : DEF[x])); }
    const l = [...new Set(out)]; if (!l.length) { l.push(c.dit && /bonjour|bonsoir|je suis/.test(n) ? c.dit : 'Rien à noter de ce côté. Précise ce que tu demandes ou ce que tu examines.'); } a.log.push(...l.map(t => [2, t])); avance(S, 1); return l;
  }
  function traite(S, a, diag, txt) {
    if (a.parTel) a.choix = 'tel'; const c = cas(a), n0 = S.r.length, n = N(txt), tel = !!a.parTel, lim = LIMITE[c.u], fin = a.arrive != null ? a.arrive : S.t, d = fin - a.at, seul = c.u === 0;
    const bonChoix = a.choix === 'va' ? (c.u ? 1 : 0.7) : a.choix === 'tel' ? (seul ? (a.k === 'deces' ? 0 : 1) : 0) : c.u === 2 ? 0 : 1; note(S, a, 'tri', 'Ton tri', 1.5, bonChoix, CHOIX[a.choix || 'va'], c.u === 2 ? 'Il fallait y aller tout de suite.' : c.u === 1 ? 'À voir dans l’heure. Une urgence vitale passe avant.' : a.k === 'deces' ? 'Pas urgent, mais un décès se constate sur place.' : 'Pas urgent : le téléphone suffit, ou une visite plus tard.');
    if (c.u) note(S, a, 'tri', 'Délai', 1.5, d <= lim ? 1 : d <= lim * 2.5 && a.telFait.length === c.tel.length ? 0.7 : d <= lim * 2 ? 0.4 : 0, tel ? 'Tu n’es pas venu·e' : `Arrivée ${d} min après l’appel`, c.u === 2 ? 'Attendu : moins d’un quart d’heure, avec des consignes au téléphone en attendant.' : 'Attendu : dans l’heure.'); if (tel && c.u) S.r[S.r.length - 1].f = 0;
    const mt = c.tel.filter((_, i) => !a.telFait.includes(i)); note(S, a, 'tel', 'Consignes au téléphone', 1.5, a.telFait.length / c.tel.length, a.log.filter((x, i) => x[0] === 1 && (a.nTel == null || i < a.nTel)).map(x => cite(x[1])).join(' ') || 'Aucune consigne', mt.length ? 'À dire avant de raccrocher : ' + attendus(mt) + '.' : 'Tout y est.');
    const mc = c.cles.filter(q => !a.vus.includes(q)); note(S, a, 'lit', 'Recherche', 2, 1 - mc.length / c.cles.length, a.vus.map(q => LIB[q]).filter(Boolean).join(', ') || 'Rien', mc.length ? 'Pas cherché : ' + mc.map(q => LIB[q] || q).join(', ') + '.' : 'L’essentiel est là.');
    note(S, a, 'decision', 'Diagnostic', 2, +dit(c.diag[1], N(diag)), cite(diag), `${c.diag[0]}. ${c.rep}`); const ok = c.cat.filter(x => dit(x[1], n)), m = c.cat.filter(x => !ok.includes(x)); note(S, a, 'decision', 'Conduite', 3, ok.length / c.cat.length, cite(txt), m.length ? 'Manquait : ' + attendus(m) + '.' : 'Tout y est.');
    if (dit(c.err[0], n)) note(S, a, 'decision', 'À éviter', 1.5, 0, cite(txt), c.err[1]); if (a.pire) note(S, a, 'tri', 'Aggravation', 1, 0, 'Arrivée tardive', c.pire);
    a.etat = 'fini'; a.diag = diag; a.txt = txt; a.fin = S.t; avance(S, c.u === 2 ? 9 : c.u ? 6 : 4); return S.r.slice(n0);
  }
  const aTransmettre = S => S.appels.filter(a => a.etat === 'fini' && cas(a).u >= 1);
  function transmet(S, txt) {
    const n = N(txt), L = aTransmettre(S), M = a => N(nom(a)).split(' ').filter(x => x.length > 2), dits = L.filter(a => M(a).some(x => new RegExp('\\b' + x + '\\b').test(n))), avec = dits.filter(a => dit(cas(a).diag[1], n)); if (L.length) { note(S, null, 'releve', 'Qui surveiller ce matin', 2, dits.length / L.length, cite(txt), dits.length < L.length ? 'Pas cité : ' + L.filter(a => !dits.includes(a)).map(nom).join(', ') + '.' : 'Tous les patients à surveiller sont cités.'); note(S, null, 'releve', 'Pourquoi', 2, avec.length / L.length, `${avec.length} problème(s) nommé(s)`, 'Pour chacun : le nom, le problème, ce qui a été fait, ce qu’il reste à faire. ' + L.map(a => `${nom(a)} : ${bas1(cas(a).diag[0])}`).join(' ; ') + '.'); } S.clos = true;
  }
  function finir(S) { for (const a of S.appels) if (a.etat !== 'fini') { note(S, a, 'tri', 'Pas vu', 3, 0, 'Personne n’est venu', cas(a).u === 2 ? 'C’était une urgence vitale.' : 'Un appel reste toujours à régler avant la relève.'); note(S, a, 'decision', 'Prise en charge', 6, 0, 'Rien', `${cas(a).diag[0]}. ${cas(a).rep}`); } }
  function bilan(S) { const cats = {}; let x0 = 0, b = 0; for (const x of S.r) { const c = cats[x.cat] = cats[x.cat] || { a: 0, b: 0, l: [] }; c.a += x.f * x.pts; c.b += x.pts; c.l.push(x); x0 += x.f * x.pts; b += x.pts; } return { cats, total: b ? Math.round(200 * x0 / b) / 10 : 0 }; }
  return { MODES, THEMES, CATS, CHOIX, LIMITE, FIN, cas, nom, nouveau, idScore, estNuit, xp, hh, heure, actifs, sonnent, prochain, fini, attendre, decroche, demande, choisit, trajet, entre, examine, traite, aTransmettre, transmet, finir, bilan };
})();

// ───────── Écrans ─────────
let nuitG = null, n3d = null, poseN = {}, nuitDe = null;
const chargeNuit = () => { const s = store.get('nuit', null); nuitG = s && Nuit.THEMES[s.theme] && s.appels.every(a => NUIT_CAS[a.k]) ? s : null; };
const sauveNuit = () => store.set('nuit', nuitG);
const nuitEn3d = v => { if (v !== undefined) store.set('nuit3d', v); return store.get('nuit3d', true); };

function renderNuitAccueil() {
  stopStation(); if (nuitG) return nuitG.clos ? renderBilanNuit() : renderNuit();
  const m = (t, mode) => { const p = progress[`nuit~${t}~${mode}`]; return p ? `${mode === 'reel' ? 'réel' : 'entraînement'} ${p.best.toFixed(1).replace('.', ',')}/20` : ''; }; let mode = store.get('nuitMode', 'entrainement');
  $app.innerHTML = `<div class="debrief garde bloc"><button class="btn ghost" id="home">← Retour à l'hôpital</button>
    <section class="g-hero n-hero"><h2>🌙 Garde de nuit</h2><p>Il est 20 heures. Tu es seul·e interne pour quatre étages, et le téléphone sonne.</p></section>
    <div class="b-modes" role="group" aria-label="Mode">${Object.entries(Nuit.MODES).map(([k, [ic, t, d]]) => `<button class="card" data-mode="${k}"><b>${ic} ${t}</b><small>${d}</small></button>`).join('')}</div>
    <div class="g-choix">${Object.entries(Nuit.THEMES).map(([k, [ic, t, d]]) => `<button class="card g-type" data-t="${k}"><span>${ic}</span><b>${t}</b><small>${d}</small><small>${[m(k, 'entrainement'), m(k, 'reel')].filter(Boolean).join(', ') || 'Pas encore faite'}</small></button>`).join('')}</div>
    <div class="card"><h3>Comment ça marche</h3><ul><li>Décroche, pose tes questions, donne déjà des consignes. Puis choisis : y aller, attendre, ou régler par téléphone.</li><li>L’heure avance quand tu agis : une question prend une minute, changer d’étage en prend trois.</li><li>Un patient grave qui attend trop longtemps s’aggrave.</li><li>À 8 heures, tu transmets à l’équipe de jour.</li></ul>
      <p class="small muted">Les patients sont inventés. Contenu écrit par une IA, sans relecture par un médecin : vérifie avec tes cours.</p></div></div>`;
  document.getElementById('home').onclick = () => renderHome();
  const ui = () => $app.querySelectorAll('[data-mode]').forEach(b => { b.classList.toggle('on', b.dataset.mode === mode); b.setAttribute('aria-pressed', b.dataset.mode === mode); }); ui();
  $app.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { mode = b.dataset.mode; store.set('nuitMode', mode); ui(); });
  $app.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { const rec = store.get('nuitRecents', []); nuitG = Nuit.nouveau(b.dataset.t, mode, rec); store.set('nuitRecents', [...nuitG.appels.map(a => a.k), ...rec].slice(0, 12)); nuitG.jours0 = joursJoues(); nuitG.avantP = progress[Nuit.idScore(nuitG)] || null; sauveNuit(); renderNuit(['L’interne de jour te laisse le téléphone : « Tout est calme pour l’instant. Repose-toi au poste de soins, ça ne va pas durer. »']); });
  window.scrollTo(0, 0);
}

const etageN = s => `${NUIT_SERVICES[s][0]}${NUIT_SERVICES[s][0] === '1' ? 'er' : 'e'} étage`;
const objectifN = S => { const s = Nuit.sonnent(S).length, a = Nuit.actifs(S).filter(x => x.etat !== 'avenir').length; return [s && `📟 ${pluriel(s, 'appel')} à prendre`, a && `🛏️ ${pluriel(a, 'patient')} en attente`].filter(Boolean).join(' · ') || (Nuit.fini(S) ? '🌅 Prépare tes transmissions' : '☕ Rien en cours : repose-toi au poste de soins'); };
function lieuN(id, dire) {
  const S = nuitG; if (id === 'tel') return pageAppels(); if (id === 'asc') return pageEtages(); if (id === 'repos') { if (Nuit.fini(S)) return pageReleve(); const p = Nuit.attendre(S); sauveNuit(); if (!p) return dire([`Pas le temps de te reposer : ${objectifN(S)}.`]); return sortN([`${Nuit.heure(S)}. Le téléphone te réveille.`], true); }
  if (/^ch/.test(id)) { const a = S.appels.find(x => x.k === id.slice(3)); if (a) return entreN(a); }
}
function renderNuit(infos = []) { stopStation(); if (!nuitG) return renderNuitAccueil(); if (nuitG.clos) return renderBilanNuit(); if (!(nuitEn3d() && renderNuit3d(infos))) renderNuitListe(infos); }
function renderNuitListe(infos = []) {
  const S = nuitG, dire = l => renderNuitListe(l), L = [['tel', '📟 Téléphone', objectifN(S)], ...Nuit.actifs(S).filter(a => a.etat !== 'avenir').map(a => ['ch-' + a.k, `🛏️ ${esc(Nuit.nom(a))}`, `${NUIT_SERVICES[Nuit.cas(a).s][1]}, chambre ${a.ch}${Nuit.cas(a).s === S.etage ? '' : ' · 3 min de trajet'}`]), ['repos', Nuit.fini(S) ? '🌅 Relève' : '☕ Poste de soins', Nuit.fini(S) ? 'transmettre à l’équipe de jour' : 'attendre le prochain appel']];
  $app.innerHTML = `<div class="debrief garde bloc"><div class="g-haut"><button class="btn ghost" id="home">← Pause</button><b class="g-heure">🌙 ${Nuit.heure(S)}</b><button class="btn ghost" id="i-stop">Abandonner</button></div><h2>Garde de nuit</h2><p class="muted">Tu es en ${NUIT_SERVICES[S.etage][1].toLowerCase()}, ${etageN(S.etage)}.</p>
    ${peut3d() ? '<button class="btn" id="i-3d">🚶 Se déplacer en 3D</button>' : ''}${infos.length ? `<div class="g-infos" role="status">${infos.map(i => `<p>${i}</p>`).join('')}</div>` : ''}
    <h3>Que fais-tu ?</h3><div class="g-liste">${L.map(([k, t, d]) => `<button class="card b-lieu" data-lieu="${k}"><b>${t}</b><br><small class="muted">${esc(d)}</small></button>`).join('')}</div></div>`;
  document.getElementById('home').onclick = () => renderHome(); if (document.getElementById('i-3d')) document.getElementById('i-3d').onclick = () => { nuitEn3d(true); renderNuit(); };
  document.getElementById('i-stop').onclick = () => confirmModal('Abandonner cette garde de nuit ? Elle ne sera pas notée.', 'Abandonner', () => { nuitG = null; sauveNuit(); renderNuitAccueil(); });
  $app.querySelectorAll('[data-lieu]').forEach(b => b.onclick = () => lieuN(b.dataset.lieu, dire)); window.scrollTo(0, 0);
}
function renderNuit3d(infos) {
  if (!window.Hopital3D && document.readyState !== 'complete') { addEventListener('load', () => { if (nuitG && !current && document.querySelector('.i3d-charge')) renderNuit(infos); }, { once: true }); $app.innerHTML = '<p class="i3d-charge muted">Ouverture du service…</p>'; return true; }
  if (!peut3d()) return false;
  const S = nuitG, tactile = matchMedia('(pointer: coarse)').matches; if (n3d) { n3d.dispose(); n3d = null; } if (nuitDe !== S) { nuitDe = S; poseN = {}; }
  $app.innerHTML = `<div class="h3d"><div class="h3d-vue" id="h3d-vue"></div><div class="h3d-haut"><button class="btn" id="home" aria-label="Faire une pause">← Pause</button><b class="g-heure" id="n-heure"></b><span class="h3d-dr"><button class="btn" id="n-tel"></button><button class="btn" id="h-son"></button><button class="btn" id="i-liste">📋 Liste</button></span></div>
    <div class="h3d-infos" id="h3d-infos" role="status" hidden></div><div class="b-but" id="n-but"></div><div class="h3d-aide">${tactile ? 'Pouce gauche : marcher. Pouce droit : regarder.' : 'Flèches ou ZQSD : marcher. Glisser : regarder. Maj : courir. <button class="lien" id="h3d-viser">Regarder sans cliquer</button>'}</div></div>`;
  const sons = Sons3D.creer(store.get('hopital3dSons', settings.sfx));
  n3d = window.Hopital3D.mount(document.getElementById('h3d-vue'), { patients: [], nuit: { patients: S.appels.map(a => ({ ...Nuit.cas(a).p, k: a.k, s: Nuit.cas(a).s, place: a.place, nom: Nuit.nom(a) })), ide: NUIT_IDE, services: NUIT_SERVICES, etat: () => ({ heure: Nuit.heure(S), etage: S.etage, sonne: Nuit.sonnent(S).length, fini: Nuit.fini(S), appels: Object.fromEntries(S.appels.map(a => [a.k, a.at <= S.t ? a.etat : 'dort'])) }) }, service: { id: 'nuit', nom: 'Nuit', etage: '3', etages: [], equipe: {} }, pose: poseN, sons, pause: () => !$modal.hidden, on: {
    lieu: id => lieuN(id, direI), dit: t => direI([t]), lance() { const a = document.querySelector('.h3d-aide'); if (a && tactile) a.hidden = true; }, lent() { direI(['L’image est lente sur cet appareil. Le bouton « Liste » permet de jouer sans la 3D.']); },
  } });
  if (!n3d) return false;
  majN(); direI(infos); document.getElementById('home').onclick = () => renderHome(); document.getElementById('n-tel').onclick = () => pageAppels(); document.getElementById('i-liste').onclick = () => { nuitEn3d(false); renderNuit(); };
  const $s = document.getElementById('h-son'), ui = () => { const a = sons.actif(); $s.textContent = a ? '🔊' : '🔇'; $s.title = a ? 'Couper les sons' : 'Remettre les sons'; $s.setAttribute('aria-label', $s.title); }; ui(); $s.onclick = () => { const a = !sons.actif(); store.set('hopital3dSons', a); sons.actif(a); ui(); $s.blur(); };
  const $v = document.getElementById('h3d-viser'); if ($v) $v.onclick = () => { $v.blur(); n3d.viser(); };
  window.scrollTo(0, 0); return true;
}
function majN() { const S = nuitG, $h = document.getElementById('n-heure'), $b = document.getElementById('n-but'), $t = document.getElementById('n-tel'), n = Nuit.sonnent(S).length; if ($h) $h.textContent = '🌙 ' + Nuit.heure(S); if ($b) $b.textContent = objectifN(S); if ($t) { $t.textContent = n ? `📟 ${n}` : '📟'; $t.classList.toggle('sonne', !!n); $t.setAttribute('aria-label', n ? pluriel(n, 'appel') + ' à prendre' : 'Téléphone'); } if (n3d) n3d.maj(); }
// Un appel tombé pendant qu'on agissait est annoncé
function sortN(infos = [], direct) {
  closeModal(); const S = nuitG, neufs = Nuit.sonnent(S).filter(a => !a.dit); for (const a of neufs) a.dit = 1; sauveNuit(); const l = [...infos, ...(neufs.length && !direct ? [`📟 Le téléphone sonne : ${neufs.map(a => NUIT_SERVICES[Nuit.cas(a).s][2]).join(', puis ')}.`] : [])];
  if (document.getElementById('n-but') && n3d) { majN(); document.getElementById('h3d-infos').hidden = true; direI(l); } else renderNuitListe(l); if (direct && neufs.length) pageAppels();
}
const pageN = (titre, html, o = {}) => pageI(titre, html, { quit: () => sortN(), ...o });
const logN = l => `<div class="b-log" id="b-log" aria-live="polite">${l.map(([q, t]) => `<p class="${q === 1 ? 'toi' : q === 2 ? 'm-ex' : ''}">${q === 2 ? '🩺 ' : ''}${esc(t)}</p>`).join('')}</div>`;

function pageAppels() {
  const S = nuitG, l = Nuit.actifs(S).sort((a, b) => b.at - a.at); if (!l.length) return pageN('📟 Téléphone', `<p>${Nuit.fini(S) ? 'Plus aucun appel. Va au poste de soins pour préparer la relève.' : 'Aucun appel pour l’instant. Repose-toi au poste de soins.'}</p>`);
  pageN('📟 Téléphone', `<div class="i-liste">${l.map(a => { const c = Nuit.cas(a), s = NUIT_SERVICES[c.s]; return `<button class="card" data-k="${a.k}"><b>${a.etat === 'avenir' ? '🔔 ' : ''}${s[1]}</b> <small class="muted">${NUIT_IDE[c.s]}, ${Nuit.hh(a.at)}</small><span>${a.etat === 'avenir' ? 'Appel à prendre' : `${esc(Nuit.nom(a))}, chambre ${a.ch}`}</span>${a.etat !== 'avenir' ? `<small>« ${esc(c.ap)} »</small>` : ''}</button>`; }).join('')}</div>`);
  $mbody.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const a = S.appels.find(x => x.k === b.dataset.k); Nuit.decroche(S, a); sauveNuit(); pageTel(a); });
}
function pageTel(a) {
  const S = nuitG, c = Nuit.cas(a), s = NUIT_SERVICES[c.s];
  pageN(`📞 ${NUIT_IDE[c.s]}, ${s[1].toLowerCase()}`, `<div class="b-dit"><b>${esc(c.p.name)}, ${c.p.age} ans</b> <small class="muted">chambre ${a.ch}, ${etageN(c.s)}</small><p class="small">${esc(c.dos)}</p></div>${logN(a.log.filter(x => x[0] < 2))}${saisieB('Ta question, ou ta consigne…', 'Dire')}<p class="small muted">Il est ${Nuit.heure(S)}. Quand tu en sais assez, choisis :</p><div class="b-puces">${Object.entries(Nuit.CHOIX).map(([k, t]) => `<button type="button" class="chip" data-c="${k}">${t}</button>`).join('')}</div>`);
  basM(); surSaisie(t => { Nuit.demande(S, a, t); sauveNuit(); pageTel(a); });
  $mbody.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { const k = b.dataset.c; Nuit.choisit(S, a, k); a.nTel = a.log.length; sauveNuit(); if (k === 'tel') return pageLit(a); sortN([k === 'va' ? `Tu raccroches. ${esc(Nuit.nom(a))} : chambre ${a.ch}, ${etageN(c.s)}.` : `Tu passeras voir ${esc(Nuit.nom(a))} plus tard, chambre ${a.ch}.`]); });
}
function pageEtages() {
  const S = nuitG; pageN('Ascenseur', `<div class="h3d-etages">${Object.entries(NUIT_SERVICES).reverse().map(([k, [n, t]]) => { const l = Nuit.actifs(S).filter(a => a.etat !== 'avenir' && Nuit.cas(a).s === k).length; return `<button class="btn ${k === S.etage ? 'primary' : ''}" data-e="${k}" ${k === S.etage ? 'disabled' : ''}><b>${n}</b> ${t} <small>${k === S.etage ? 'tu es ici' : l ? pluriel(l, 'patient') + ' à voir' : ''}</small></button>`; }).join('')}</div>`);
  $mbody.querySelectorAll('[data-e]').forEach(b => b.onclick = () => { Nuit.trajet(S, b.dataset.e); sauveNuit(); if (n3d) n3d.placer({}); sortN([`${NUIT_SERVICES[S.etage][1]}, ${etageN(S.etage)}.`]); });
}
function entreN(a) { const S = nuitG; if (a.etat === 'fini') return; Nuit.trajet(S, Nuit.cas(a).s); Nuit.entre(S, a); sauveNuit(); pageLit(a); }
function pageLit(a) {
  const S = nuitG, c = Nuit.cas(a), tel = !!a.parTel, $ = id => document.getElementById(id);
  pageN(`${tel ? '📞' : '🛏️'} ${esc(c.p.name)}, ${c.p.age} ans`, `<div class="b-dit"><b>${tel ? 'Par téléphone' : `Chambre ${a.ch}`}</b> <small class="muted">${Nuit.heure(S)}</small><p class="small">${esc(c.dos)}</p></div>${tel ? '' : `${logN(a.log)}${saisieB('Ta question, ou ce que tu examines…', 'Dire')}`}
    <h4>${tel ? 'Ta consigne' : 'Ta conclusion'}</h4><input id="m-diag" class="m-in" placeholder="Ce que tu penses" aria-label="Ton diagnostic" value="${esc(a.d || '')}"><textarea id="i-pq" rows="3" placeholder="Ce que tu fais, ce que tu prescris, qui tu appelles" aria-label="Conduite à tenir">${esc(a.c || '')}</textarea><p class="small i-err" id="i-err" role="alert"></p><div class="row">${tel ? '<button class="btn" id="n-ret">Reprendre l’appel</button>' : ''}<button class="btn primary" id="b-ok">Valider</button></div>`);
  basM(); if (!tel) surSaisie(t => { Nuit.examine(S, a, t); sauveNuit(); pageLit(a); }); else $('n-ret').onclick = () => pageTel(a);
  $('m-diag').oninput = () => { a.d = $('m-diag').value; sauveNuit(); }; $('i-pq').oninput = () => { a.c = $('i-pq').value; sauveNuit(); };
  $('b-ok').onclick = () => { const d = (a.d || '').trim(), t = (a.c || '').trim(); if (!d || !t) { $('i-err').textContent = !d ? 'Écris ce que tu penses.' : 'Écris ce que tu fais.'; return; } const l = Nuit.traite(S, a, d, t); delete a.d; delete a.c; sauveNuit(); const suite = () => sortN([`${NUIT_IDE[c.s]} : « ${c.u === 2 ? 'Je lance tout ça. Merci d’être venu·e vite.' : 'D’accord, je note.'} »`]); if (S.mode === 'reel') return suite(); pageN('Correction', `${l.map(verM).join('')}<div class="row"><button class="btn primary" id="b-ok">Continuer</button></div>`, { quit: suite }); $('b-ok').onclick = suite; };
}
function pageReleve() {
  const S = nuitG; S.t = Math.max(S.t, Nuit.FIN); sauveNuit(); if (n3d) majN(); pageN('🌅 La relève', `<p>Il est ${Nuit.heure(S)}. L’équipe de jour arrive : « Alors, cette nuit ? Qui faut-il aller voir en premier ? »</p><textarea id="i-pq" rows="6" placeholder="Pour chaque patient à surveiller : le nom, le problème, ce qui a été fait" aria-label="Tes transmissions">${esc(S.rel || '')}</textarea><div class="row"><button class="btn primary" id="b-ok">Transmettre et finir la garde</button></div>`);
  const $t = document.getElementById('i-pq'); $t.oninput = () => { S.rel = $t.value; sauveNuit(); }; document.getElementById('b-ok').onclick = () => { if (!$t.value.trim()) return $t.focus(); cloreNuit($t.value.trim()); };
}
function cloreNuit(txt) {
  const S = nuitG; if (!S.clos) {
    closeModal(); Nuit.finir(S); Nuit.transmet(S, txt); const s = Nuit.bilan(S), k = Nuit.idScore(S), a = progress[k] || { best: 0, attempts: 0 }; progress[k] = { best: Math.max(a.best, s.total), attempts: a.attempts + 1, last: s.total, date: Date.now() }; store.set('progress', progress); sauveNuit();
    if (Cloud.loggedIn) Cloud.saveResult(k, progress[k], null).catch(e => toast('Note gardée sur l’appareil mais pas envoyée en ligne (' + e.message + ').'));
  }
  renderBilanNuit();
}
function renderBilanNuit() {
  stopStation(); const S = nuitG, b = Nuit.bilan(S), n = x => x.toFixed(1).replace('.', ','), k = Nuit.idScore(S), avant = { ...progress }; if (S.avantP) avant[k] = S.avantP; else delete avant[k];
  const mot = b.total >= 16 ? 'Les étages ont bien dormi 👏' : b.total >= 12 ? 'Bonne garde' : b.total >= 10 ? 'Nuit difficile' : 'À refaire', src = [...new Set(S.appels.flatMap(a => NUIT_CAS[a.k].src))];
  const ligne = x => `<div class="b-ver ${x.f >= 0.99 ? 'ok' : x.f > 0 ? 'mi' : 'non'}"><b>${x.f >= 0.99 ? '✅' : x.f > 0 ? '🟠' : '❌'} ${esc(x.t)}</b><p class="small muted">Toi : ${esc(x.toi)}</p>${x.rep ? `<p>${esc(x.rep)}</p>` : ''}</div>`;
  $app.innerHTML = `<div class="debrief garde bloc"><button class="btn ghost" id="home">← Retour à l'hôpital</button>
    <div class="card"><div class="score-hero"><div class="score-ring" style="--p:${Math.round(b.total * 5)};--sc:${b.total >= 14 ? 'var(--green)' : b.total >= 10 ? 'var(--amber)' : 'var(--red)'}"><div><b>${b.total.toFixed(1)}</b><span>/ 20</span></div></div><div><div class="small muted">🌙 ${Nuit.THEMES[S.theme][1]} · ${Nuit.MODES[S.mode][1]}</div><div class="verdict">${mot}</div></div></div>
      <div class="bars">${Object.entries(Nuit.CATS).filter(([q]) => b.cats[q]).map(([q, [, t]]) => { const x = b.cats[q], v = 20 * x.a / x.b; return `<div class="bar-row"><span>${t}</span><div class="bar"><i style="width:${v * 5}%"></i></div><span class="pts">${n(v)}/20</span></div>`; }).join('')}</div></div>
    ${Surprises.carte(S.surp)}
    ${carteGains(Carriere.etat(avant, S.jours0 || []), maCarriere())}
    ${S.appels.map(a => `<details class="card b-bil"><summary><h3>${['🟢', '🟠', '🔴'][NUIT_CAS[a.k].u]} ${Nuit.hh(a.at)} · ${esc(NUIT_CAS[a.k].p.name)}</h3></summary><p class="small">« ${esc(NUIT_CAS[a.k].ap)} »</p>${S.r.filter(x => x.a === a.k).map(ligne).join('')}</details>`).join('')}
    <details class="card b-bil" open><summary><h3>🌅 La relève</h3></summary>${S.r.filter(x => x.cat === 'releve').map(ligne).join('') || '<p>Aucun patient à transmettre.</p>'}</details>
    <div class="card small muted"><p>🔴 tout de suite, 🟠 dans l’heure, 🟢 peut attendre. Les histoires et les réponses attendues sont écrites par une IA, sans relecture par un médecin : à vérifier avec tes cours.</p><ul>${src.map(s => `<li><a href="${SOURCES_NUIT[s][1]}" target="_blank" rel="noopener">${SOURCES_NUIT[s][0]}</a></li>`).join('')}</ul></div>
    <div class="actions-row"><button class="btn primary big" id="i-new">🌙 Autre garde</button><button class="btn big" id="home2">🏥 Retour à l'hôpital</button></div></div>`;
  const sortir = () => { nuitG = null; sauveNuit(); }; document.getElementById('home').onclick = document.getElementById('home2').onclick = () => { sortir(); renderHome(); }; document.getElementById('i-new').onclick = () => { sortir(); renderNuitAccueil(); };
  const $vc = document.getElementById('voir-carriere'); if ($vc) $vc.onclick = () => { sortir(); renderCarriere(); }; window.scrollTo(0, 0);
}
