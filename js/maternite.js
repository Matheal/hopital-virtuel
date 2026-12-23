// Maternité (dossiers : js/maternite-cas.js ; salles en 3D : js/maternite3d.js) : tracés du cœur fœtal, accouchement, nouveau-né, suites de couches.
// Mode Réel : aucune correction avant le bilan. Mode Entraînement : corrigé après chaque réponse.
const Maternite = (() => {
  const MODES = { entrainement: ['🧭', 'Entraînement', 'La correction arrive après chaque réponse.'], reel: ['🎯', 'Réel', 'Personne ne te corrige. Tes erreurs te sont montrées au bilan.'] };
  const THEMES = { normale: ['👶', 'Garde A', 'Une femme à dilatation complète'], epaules: ['⏱️', 'Garde B', 'Une naissance qui demande de la vigilance'], premature: ['🌙', 'Garde C', 'Des contractions bien avant le terme'] };
  const CATS = { rcf: ['📈', 'Cœur du bébé pendant le travail'], naissance: ['🤰', 'Accouchement'], bebe: ['👶', 'Nouveau-né'], suites: ['🛏️', 'Suites de couches'] };
  const N = t => NLP.normalize(t), melange = l => { const a = l.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // « pas d'antibiotique » n'est pas « antibiotique » ; une réponse attendue qui contient elle-même « pas » compte
  const NIE = /\b(pas|sans|ni|jamais|aucune?|inutile|evite\w*|ne|n)( (de|d|du|des|le|la|les|l|un|une|besoin|faire|donner|mettre|prendre))*$/;
  const dit = (re, n) => { for (const m of n.matchAll(new RegExp('\\b(?:' + re + ')', 'g'))) if (!NIE.test(n.slice(0, m.index).trim()) || /\b(pas|ni|sans|contre)\b/.test(m[0])) return true; return false; };
  const grave = k => ['eleve', 'majeur'].includes(RCF_CAS[k].risque);
  const prend = (l, rec, n) => melange(l).sort((a, b) => rec.includes(a) - rec.includes(b)).slice(0, n);

  function nouveau(theme, mode, rec = {}) {
    const t = Object.keys(RCF_CAS), R = rec.l || [], a = prend(t.filter(grave), R, 1), b = prend(t.filter(k => RCF_CAS[k].risque === 'faible'), R, 1), c = prend(t.filter(k => RCF_CAS[k].risque === 'intermediaire'), R, 1);
    return { theme, mode, t: 0, r: [], rcf: melange([...a, ...b, ...c]).map(k => ({ k, etat: 0 })), nais: { i: 0, etat: 0 }, bebe: { k: prend(Object.keys(BEBES), R, 1)[0], etat: 0, faits: [], log: [], n: 0 }, suites: prend(Object.keys(SUITES), R, 2).map(k => ({ k, etat: 0, vus: [], log: [] })) };
  }
  const tires = S => [...S.rcf.map(x => x.k), S.bebe.k, ...S.suites.map(x => x.k)];
  const idScore = S => `mat~${S.theme}~${S.mode}`, estMat = id => id.startsWith('mat~');
  const xp = (id, p) => Math.round(p.best * (id.endsWith('~reel') ? 6 : 4)) + (p.best >= 10 ? 10 * Math.min(10, (p.attempts || 1) - 1) : 0);
  const heure = S => { const m = 8 * 60 + S.t; return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
  const note = (S, cat, g, t, pts, f, toi, rep) => { const x = { cat, g, t, pts, f: Math.max(0, Math.min(1, f)), toi, rep }; S.r.push(x); return x; };
  const cite = t => t ? `« ${t} »` : 'Pas de réponse', attendus = l => l.map(x => x[0].charAt(0).toLowerCase() + x[0].slice(1)).join(' ; ');
  const compte = (l, n) => { const ok = l.filter(x => dit(x[1], n)); return { f: ok.length / l.length, manque: l.filter(x => !ok.includes(x)) }; };

  // ── Tracé : une suite de points, toujours la même pour un dossier donné ──
  const graine = k => { let h = 7; for (const c of k) h = (h * 31 + c.charCodeAt(0)) >>> 0; return () => (h = (h * 1664525 + 1013904223) >>> 0) / 4294967296; };
  const contractions = c => Array.from({ length: c.cu }, (_, i) => (i + 0.45) * 600 / c.cu);
  const bosse = (t, m, w) => Math.exp(-(((t - m) / w) ** 2));
  function trace(k) { // un point par seconde pendant 10 minutes : [cœur du bébé, contraction]
    const c = RCF_CAS[k].tr, al = graine(k), C = contractions(c), lg = Math.min(24, 600 / Math.max(3, c.cu) * 0.17), ph = [al() * 6, al() * 6, al() * 6], et = c.cu > 5 ? 0.62 : 1, creux = C.map(() => 0.65 + al() * 0.7), dec = C.map(() => (al() - 0.5) * 50), libre = [];
    for (let i = 0; i < c.acc; i++) libre.push(30 + (i + 0.5) * (c.ral === 'prolonge' ? 270 : 560) / c.acc + (al() - 0.5) * 30);
    return Array.from({ length: 601 }, (_, t) => {
      let y = c.base; if (c.sinus) y += 9 * Math.sin(t * 2 * Math.PI / 17); else y += c.vari / 2 * (0.62 * Math.sin(t / 2.9 + ph[0]) + 0.38 * Math.sin(t / 1.25 + ph[1]) * Math.sin(t / 11 + ph[2]));
      for (const a of libre) y += 20 * bosse(t, a, 13);
      C.forEach((m, i) => { if (c.ral === 'tardifs') y -= 28 * creux[i] * bosse(t, m + 34 * et, (t < m + 34 * et ? 17 : 24) * et); if (c.ral === 'precoces') y -= 20 * bosse(t, m, 20); if (c.ral === 'variables') { const d = Math.abs(t - m - dec[i]); y -= Math.max(0, 1 - d / (14 + 8 * creux[i])) ** 0.6 * 52 * creux[i]; } });
      if (c.ral === 'prolonge') y = t < 330 ? y : c.base + (y - c.base) * 0.5 - 70 * Math.min(1, (t - 330) / 25);
      return [y, 8 + 62 * C.reduce((s, m) => s + bosse(t, m, lg), 0) + al() * 2];
    });
  }

  function lireRcf(S, k, { r, risque, txt }) {
    const c = RCF_CAS[k], e = S.rcf.find(x => x.k === k), n0 = S.r.length, L = Object.keys(RCF_QUESTIONS), ko = L.filter(q => r[q] !== c.ok[q]), nom = q => RCF_QUESTIONS[q][1][c.ok[q]].toLowerCase();
    if (grave(k)) { const avant = S.rcf.filter(x => x.etat && !grave(x.k)).length; note(S, 'rcf', c.nom, 'Priorité', 1, avant ? (avant === 1 ? 0.4 : 0) : 1, avant ? 'Tracé ouvert après un autre moins pressé' : 'Tracé ouvert en premier', `Le dossier donnait l’alerte : « ${c.ctx} »`); }
    note(S, 'rcf', c.nom, 'Lecture', 2.5, 1 - ko.length / L.length * 1.25, L.map(q => `${RCF_QUESTIONS[q][0]} : ${(RCF_QUESTIONS[q][1][r[q]] || '?').toLowerCase()}`).join(' ; '), ko.length ? 'À revoir : ' + ko.map(q => `${RCF_QUESTIONS[q][0].toLowerCase()} (${nom(q)})`).join(' ; ') + '.' : 'Tout est juste.');
    const O = Object.keys(RISQUES), d = Math.abs(O.indexOf(risque) - O.indexOf(c.risque)); note(S, 'rcf', c.nom, 'Gravité', 1.5, d === 0 ? 1 : d === 1 ? 0.5 : 0, RISQUES[risque], `${RISQUES[c.risque]}. ${c.pq}`);
    const v = compte(c.cat, N(txt)); note(S, 'rcf', c.nom, 'Conduite', 2, v.f, cite(txt), v.manque.length ? 'Manquait : ' + attendus(v.manque) + '.' : 'Tout y est.');
    Object.assign(e, { etat: 1, r, risque, txt }); S.t += 5; return S.r.slice(n0);
  }

  function repondre(S, rep) { // accouchement : texte, ou ordre des étapes (indices)
    const A = NAISSANCES[S.theme], e = A.e[S.nais.i]; let x;
    if (e.k === 'o') { let bon = 0; for (let i = 0; i < rep.length; i++) for (let j = i + 1; j < rep.length; j++) bon += rep[i] < rep[j]; const tot = rep.length * (rep.length - 1) / 2; x = note(S, 'naissance', A.t, e.t, 2, bon === tot ? 1 : Math.max(0, (bon / tot - 0.5) * 1.6), rep.map(i => e.l[i]).join(' → '), e.rep); }
    else { const v = compte(e.a, N(rep)); x = note(S, 'naissance', A.t, e.t, 2, v.f, cite(rep), (v.manque.length ? 'Manquait : ' + attendus(v.manque) + '. ' : '') + e.rep); }
    S.nais.i++; S.t += 4; if (S.nais.i >= A.e.length) S.nais.etat = 1; return x;
  }

  const totalApgar = l => l.reduce((a, b) => a + b, 0);
  function coter(S, l) { // Apgar
    const b = BEBES[S.bebe.k], L = Object.keys(APGAR), ko = L.filter((_, i) => l[i] !== b.apgar[i]); S.bebe.apgar = l; S.t += 1;
    return note(S, 'bebe', b.t, 'Apgar à une minute', 2, 1 - ko.length * 0.3, `${totalApgar(l)} sur 10`, `Apgar à ${totalApgar(b.apgar)}.${ko.length ? ' À revoir : ' + ko.map(q => `${APGAR[q][0].toLowerCase()} (${APGAR[q][1][b.apgar[L.indexOf(q)]].toLowerCase()}, ${b.apgar[L.indexOf(q)]} point${b.apgar[L.indexOf(q)] > 1 ? 's' : ''})`).join(' ; ') + '.' : ''} Il ne décide pas des gestes : on regarde la respiration et le cœur, sans attendre.`);
  }
  function gestes(S, txt) {
    const B = S.bebe, b = BEBES[B.k], n = N(txt), out = []; B.n++; B.log.push([1, txt]);
    b.suite.forEach((g, i) => { if (B.faits.some(x => x.i === i) || !dit(g[1], n)) return; const manque = b.suite.slice(0, i).some((h, j) => h[3] && !B.faits.some(x => x.i === j)); B.faits.push({ i, tard: manque || (g[3] && B.n > 3) }); out.push(manque ? `${g[0]} : c’est fait. Rien ne change pour l’instant.` : g[2]); });
    if (dit(b.trop[0], n)) { B.trop = B.trop || txt; if (!out.length) out.push('La sage-femme te regarde : « Tu es sûr·e ? » Elle attend un autre ordre.'); }
    if (!out.length) out.push('La sage-femme : « Je n’ai pas compris le geste. »'); S.t += 1; B.log.push(...out.map(t => [0, t])); return out;
  }
  function finBebe(S, txt) {
    const B = S.bebe, b = BEBES[B.k], n0 = S.r.length, m = b.suite.filter((_, i) => !B.faits.some(x => x.i === i)), f = b.suite.reduce((s, g, i) => { const x = B.faits.find(y => y.i === i), w = g[3] ? 2 : 1; return [s[0] + w * (x ? (x.tard ? 0.5 : 1) : 0), s[1] + w]; }, [0, 0]);
    note(S, 'bebe', b.t, 'Gestes', 3, f[0] / f[1], B.log.filter(x => x[0]).map(x => cite(x[1])).join(' puis ') || 'Aucun geste', `Dans l’ordre : ${b.suite.map(g => g[0].toLowerCase()).join(' ; ')}.${m.length ? ' Oublié : ' + m.map(g => g[0].toLowerCase()).join(' ; ') + '.' : ''}${B.faits.some(x => x.tard) ? ' Certains gestes sont venus trop tôt ou trop tard.' : ''}`);
    if (B.trop) note(S, 'bebe', b.t, 'Geste en trop', 1, 0, cite(B.trop), b.trop[1]);
    const v = compte(b.q[1], N(txt)); note(S, 'bebe', b.t, 'Question', 1.5, v.f, cite(txt), b.q[2]); B.etat = 1; S.t += 3; return S.r.slice(n0);
  }

  // ── Suites de couches : questions et examens écrits librement ──
  const Q = {
    idees: 'idees? (noires?|suicid\\w*)|suicid\\w*|mourir|(faire|fait) du mal|envie de (partir|disparaitre|mourir)', contraception: 'contracep\\w*|pilule|sterilet|preservatif', allergie: 'allerg\\w*', tabac: 'tabac|fum\\w*|cigarett\\w*', vaccin: 'vaccin\\w*|rubeole|coqueluche', peridurale: 'peridurale|couchee|debout|allongee|position',
    antecedents: 'antecedent\\w*|deja (eu|fait)|famille|depression|phlebite|migraine\\w*|maladies?', soutien: 'conjoint\\w*|entour\\w*|aide\\w*|mari\\b|pere\\b|famille|a la maison|seule', humeur: 'moral|humeur|triste\\w*|pleur\\w*|(vous|te|se) sent\\w*|anxi\\w*|angoiss\\w*', sommeil: 'sommeil|dorm\\w*|nuits?\\b|repos\\w*|fatigu\\w*', bebe: 'bebe|enfant|lien|petite?\\b|lui\\b', debut: 'depuis quand|commence\\w*|debut\\w*',
    allaitement: 'allait\\w*|tetees?|tete\\w* (bien|combien)|biberon', saignement: 'saign\\w*|pertes?\\b|lochies|odeur|regles', vue: 'vue|vision|voy\\w*|voir|yeux|mouches|points|bourdonn\\w*|oreilles', respiration: 'respir\\w*|essouffl\\w*|souffle|poitrine|thora\\w*', urine: 'urin\\w*|pipi|brulures?', jambes: 'jambes?|mollets?', tete: 'maux? de tete|mal (a|de) (la )?tete|tete\\b|cephal\\w*', ventre: 'ventre|abdo\\w*|estomac|barre|foie|cotes', seins: 'seins?|poitrine|mamel\\w*', fievre: 'fievre|frissons?|chaud|froid', douleur: 'mal\\b|douleur\\w*|douloureu\\w*',
  };
  const EX = { temp: 'temperature|pouls|constantes|parametres|thermometre|frequence', tension: 'tension|\\bta\\b|constantes|parametres|pression', reflexes: 'reflexes?|rotulien\\w*|marteau|neuro\\w*', uterus: '(palp\\w*|exam\\w*|regard\\w*|touch\\w*)( \\w+){0,3} (uterus|ventre|abdomen)|uterus|globe', cicatrice: 'cicatrice|pansement|cesarienne', mollets: '(palp\\w*|exam\\w*|regard\\w*|mesur\\w*|compar\\w*)( \\w+){0,4} (mollets?|jambes?)', sein: '(palp\\w*|exam\\w*|regard\\w*|voir)( \\w+){0,4} seins?', urines: 'bandelette|\\bbu\\b|ecbu|proteinurie', bio: 'bilan|prise de sang|biolog\\w*|nfs|crp|plaquettes|transaminases|globules', echo: 'echo\\w*|doppler' };
  const LIB = { ...{ humeur: 'son moral', idees: 'des idées noires', bebe: 'le bébé', antecedents: 'ses antécédents', soutien: 'son entourage', fievre: 'la fièvre', saignement: 'les pertes', allergie: 'les allergies', jambes: 'la jambe', respiration: 'l’essoufflement', tete: 'le mal de tête', vue: 'la vue', ventre: 'une douleur au ventre', seins: 'les seins', allaitement: 'l’allaitement', contraception: 'la contraception', tabac: 'le tabac', vaccin: 'les vaccins' }, uterus: 'l’examen de l’utérus', mollets: 'l’examen des mollets', tension: 'la tension', reflexes: 'les réflexes', sein: 'l’examen des seins' };
  const NORMAL = { temp: '37,0 °C, pouls à 78.', tension: '118 sur 72.', reflexes: 'Réflexes normaux.', uterus: 'Utérus dur, bien descendu.', cicatrice: 'Rien de particulier.', mollets: 'Mollets souples, indolores.', sein: 'Seins souples.', urines: 'Bandelette normale.', bio: 'Bilan sans particularité.', echo: 'Pas d’anomalie.' };
  const TOUCHE = ['uterus', 'cicatrice', 'mollets', 'sein'], ACCORD = /\b(accord|puis je|je peux|est ce que je|permett\w*|voulez vous|acceptez|vous voulez bien|je vais|ca vous (va|derange|gene))\b/;
  function parle(S, i, texte) {
    const a = S.suites[i], c = SUITES[a.k], n = N(texte), out = []; let ex = Object.keys(EX).filter(q => dit(EX[q], n)), q = Object.keys(Q).filter(x => dit(Q[x], n)); a.log.push([1, texte]);
    const touche = ex.filter(x => TOUCHE.includes(x)); if (ACCORD.test(n)) a.accord = a.accord || 1;
    if (touche.length && !a.accord) { a.accord = -1; ex = ex.filter(x => !touche.includes(x)); if (!ex.length) q = []; out.push('Attendez… vous pouvez me dire ce que vous allez faire, d’abord ?'); }
    if (ex.length) q = q.filter(x => !(x === 'seins' && ex.includes('sein')) && !(x === 'jambes' && ex.includes('mollets')) && !(x === 'ventre' && ex.includes('uterus')) && !(x === 'urine' && ex.includes('urines')) && !(x === 'fievre' && ex.includes('temp')));
    if (q.length > 1) q = q.filter(x => !(x === 'douleur' && q.some(y => ['tete', 'ventre', 'jambes', 'seins', 'urine', 'idees'].includes(y))) && !(x === 'soutien' && q.includes('antecedents')) && !(x === 'bebe' && q.some(y => ['allaitement', 'idees'].includes(y))) && !(x === 'respiration' && q.includes('seins') && !/respir|essouf|souffl/.test(n)));
    const dq = x => c.q[x] || (x === 'debut' ? 'Ça a commencé hier, à peu près.' : x === 'sommeil' ? 'Je dors par petits bouts.' : x === 'soutien' ? 'Mon conjoint passe tous les jours.' : x === 'bebe' ? 'Il va bien.' : x === 'humeur' ? 'Le moral, ça va.' : x === 'contraception' ? 'On n’en a pas encore parlé.' : x === 'allaitement' ? 'Oui, ça se passe bien.' : x === 'saignement' ? 'Comme des grosses règles, ça diminue.' : x === 'peridurale' ? 'Oui, j’ai eu une péridurale.' : x === 'antecedents' ? 'Non, rien de particulier.' : 'Non, rien de ce côté-là.');
    a.vus = [...new Set([...a.vus, ...q, ...ex])]; out.push(...new Set(q.map(dq))); a.log.push(...out.map(t => [0, t])); const res = ex.map(x => c.q[x] || NORMAL[x]); a.log.push(...res.map(t => [2, t]));
    if (!out.length && !res.length) { const t = /\b(bonjour|bonsoir|je suis|je m appelle)\b/.test(n) ? 'Bonjour. ' + c.dit : 'Pardon, je n’ai pas bien compris.'; a.log.push([0, t]); return [t]; } return [...out, ...res];
  }
  function conclure(S, i, diag, txt) {
    const a = S.suites[i], c = SUITES[a.k], g = c.patient.name, n = N(txt), n0 = S.r.length, m = c.cles.filter(q => !a.vus.includes(q));
    note(S, 'suites', g, 'Questions et examen', 2, 1 - m.length / c.cles.length, `${a.log.filter(x => x[0] === 1).length} question(s) ou examen(s)`, m.length ? 'Pas cherché : ' + m.map(q => LIB[q] || q).join(', ') + '.' : 'L’essentiel est là.');
    if (a.accord) note(S, 'suites', g, 'Accord avant d’examiner', 0.5, a.accord > 0 ? 1 : 0, a.accord > 0 ? 'Demandé ou expliqué' : 'Oublié', 'On explique le geste et on demande l’accord, à chaque fois.');
    note(S, 'suites', g, 'Diagnostic', 2, +dit(c.diag[1], N(diag)), cite(diag), `${c.diag[0]}. ${c.rep}`); const v = compte(c.cat, n); note(S, 'suites', g, 'Conduite', 2.5, v.f, cite(txt), v.manque.length ? 'Manquait : ' + attendus(v.manque) + '.' : 'Tout y est.');
    if (dit(c.err[0], n)) note(S, 'suites', g, 'À éviter', 1.5, 0, cite(txt), c.err[1]); Object.assign(a, { etat: 1, diag, txt }); S.t += 12; return S.r.slice(n0);
  }

  const reste = S => ({ rcf: S.rcf.filter(x => !x.etat).length, nais: +!S.nais.etat, bebe: +!S.bebe.etat, suites: S.suites.filter(x => !x.etat).length }), fini = S => Object.values(reste(S)).every(x => !x);
  function finir(S) {
    for (const e of S.rcf) if (!e.etat) note(S, 'rcf', RCF_CAS[e.k].nom, 'Tracé pas lu', 6, 0, 'Pas lu', RCF_CAS[e.k].pq); const A = NAISSANCES[S.theme]; for (const e of A.e.slice(S.nais.i)) note(S, 'naissance', A.t, e.t, 2, 0, 'Pas fait', e.rep);
    if (!S.bebe.etat) { const b = BEBES[S.bebe.k]; note(S, 'bebe', b.t, 'Prise en charge pas terminée', 4.5, 0, 'Pas fait', `Dans l’ordre : ${b.suite.map(g => g[0].toLowerCase()).join(' ; ')}.`); } for (const a of S.suites) if (!a.etat) note(S, 'suites', SUITES[a.k].patient.name, 'Pas vue', 6.5, 0, 'Pas vue', SUITES[a.k].rep); S.clos = true;
  }
  function bilan(S) { const cats = {}; let a = 0, b = 0; for (const x of S.r) { const c = cats[x.cat] = cats[x.cat] || { a: 0, b: 0, l: [] }; c.a += x.f * x.pts; c.b += x.pts; c.l.push(x); a += x.f * x.pts; b += x.pts; } return { cats, total: b ? Math.round(200 * a / b) / 10 : 0 }; }
  return { MODES, THEMES, CATS, dit, N, nouveau, tires, idScore, estMat, xp, heure, trace, grave, lireRcf, repondre, totalApgar, coter, gestes, finBebe, parle, conclure, reste, fini, finir, bilan };
})();

// ───────── Écrans ─────────
let maternite = null, m3d = null, poseM = {}, matDe = null;
const chargeMaternite = () => { const s = store.get('maternite', null); maternite = s && NAISSANCES[s.theme] && s.rcf.every(x => RCF_CAS[x.k]) && BEBES[s.bebe.k] && s.suites.every(x => SUITES[x.k]) ? s : null; };
const sauveMat = () => store.set('maternite', maternite);
const matEn3d = v => { if (v !== undefined) store.set('maternite3d', v); return store.get('maternite3d', true); };

// Papier : 10 minutes, un grand carreau par minute, cœur de 50 à 210 en haut, contractions en bas
function dessineRcf(cv, k, o = {}) {
  const g = cv.getContext('2d'), w = cv.width, h = cv.height, mg = o.mini ? 0 : 44, hc = h * 0.68, X = t => mg + t / 600 * (w - mg), Y = v => hc - (v - 50) / 160 * hc, Z = v => h - 6 - v / 100 * (h - hc - 18), L = Maternite.trace(k), noir = o.mini;
  g.fillStyle = noir ? '#08120f' : '#fffdf6'; g.fillRect(0, 0, w, h); g.lineWidth = 1;
  for (let m = 0; m <= (noir ? 10 : 20); m++) { g.strokeStyle = noir ? '#17302a' : m % 2 ? '#f6dccf' : '#eab9a4'; g.beginPath(); g.moveTo(X(m * (noir ? 60 : 30)), 0); g.lineTo(X(m * (noir ? 60 : 30)), h); g.stroke(); }
  for (let v = 60; v <= 210; v += noir ? 30 : 10) { g.strokeStyle = noir ? '#17302a' : v % 30 ? '#f6dccf' : '#eab9a4'; g.beginPath(); g.moveTo(mg, Y(v)); g.lineTo(w, Y(v)); g.stroke(); }
  if (!noir) { g.fillStyle = '#7b5a4c'; g.font = '600 17px system-ui, sans-serif'; g.textAlign = 'right'; g.textBaseline = 'middle'; for (const v of [60, 90, 120, 150, 180]) g.fillText(v, mg - 6, Y(v)); g.strokeStyle = '#7b5a4c55'; g.beginPath(); g.moveTo(mg, hc + 6); g.lineTo(w, hc + 6); g.stroke(); }
  const courbe = (f, c, l) => { g.strokeStyle = c; g.lineWidth = l; g.lineJoin = 'round'; g.beginPath(); L.forEach((p, t) => g[t ? 'lineTo' : 'moveTo'](X(t), f(p))); g.stroke(); }; courbe(p => Y(p[0]), noir ? '#66e2a8' : '#1d2a36', noir ? 3 : 2); courbe(p => Z(p[1]), noir ? '#ffd27a' : '#1d2a36', noir ? 3 : 2);
}

function renderMaterniteAccueil() {
  stopStation(); if (maternite) return maternite.clos ? renderBilanMat() : renderMaternite();
  const m = (t, mode) => { const p = progress[`mat~${t}~${mode}`]; return p ? `${mode === 'reel' ? 'réel' : 'entraînement'} ${p.best.toFixed(1).replace('.', ',')}/20` : ''; }; let mode = store.get('matMode', 'entrainement');
  $app.innerHTML = `<div class="debrief garde bloc"><button class="btn ghost" id="home">← Retour à l'hôpital</button>
    <section class="g-hero m-hero"><h2>🤰 Maternité</h2><p>Trois tracés à lire, un accouchement à suivre, un nouveau-né à accueillir et deux mères à voir dans leur chambre.</p></section>
    <div class="b-modes" role="group" aria-label="Mode">${Object.entries(Maternite.MODES).map(([k, [ic, t, d]]) => `<button class="card" data-mode="${k}"><b>${ic} ${t}</b><small>${d}</small></button>`).join('')}</div>
    <div class="g-choix">${Object.entries(Maternite.THEMES).map(([k, [ic, t, d]]) => `<button class="card g-type" data-t="${k}"><span>${ic}</span><b>${t}</b><small>${d}</small><small>${[m(k, 'entrainement'), m(k, 'reel')].filter(Boolean).join(', ') || 'Pas encore faite'}</small></button>`).join('')}</div>
    <div class="card"><h3>Comment ça marche</h3><ul><li>Au poste de soins, tu choisis le tracé à ouvrir en premier.</li><li>En salle de naissance, tu dis ce que tu fais à chaque étape, avec tes mots.</li><li>Pour le nouveau-né, tu cotes l’Apgar, puis tu donnes tes ordres.</li><li>Dans les chambres, tu poses tes questions et tu demandes l’accord avant d’examiner.</li></ul>
      <p class="small muted">Les histoires et les noms sont inventés, les tracés sont dessinés par le site. Contenu écrit par une IA, sans relecture par un médecin : vérifie avec tes cours.</p></div></div>`;
  document.getElementById('home').onclick = () => renderHome();
  const ui = () => $app.querySelectorAll('[data-mode]').forEach(b => { b.classList.toggle('on', b.dataset.mode === mode); b.setAttribute('aria-pressed', b.dataset.mode === mode); }); ui();
  $app.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { mode = b.dataset.mode; store.set('matMode', mode); ui(); });
  $app.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { const rec = store.get('matRecents', []); maternite = Maternite.nouveau(b.dataset.t, mode, { l: rec }); store.set('matRecents', [...Maternite.tires(maternite), ...rec].slice(0, 12)); maternite.jours0 = joursJoues(); maternite.avantP = progress[Maternite.idScore(maternite)] || null; sauveMat(); renderMaternite(['Dr Kessler, obstétricienne : « Trois tracés défilent au poste de soins, regarde-les d’abord. Ensuite, on t’attend en salle de naissance. »']); });
  window.scrollTo(0, 0);
}

const objectifM = S => { const r = Maternite.reste(S); return [r.rcf && `📈 ${pluriel(r.rcf, 'tracé')} à lire`, r.nais && '🤰 accouchement', r.bebe && '👶 nouveau-né', r.suites && `🛏️ ${r.suites} mère${r.suites > 1 ? 's' : ''} à voir`].filter(Boolean).join(' · ') || 'Tout est fait : va voir Dr Kessler'; };
function lieuM(id, dire) {
  const S = maternite, r = Maternite.reste(S);
  if (id === 'rcf') return listeRcf(); if (id === 'nais') return S.nais.etat ? dire([`Bébé est né, tout le monde se repose. Laisse-les ensemble.`]) : pageNais();
  if (id === 'bebe') return S.bebe.etat ? dire(['La table chauffante est libre.']) : pageBebe(); if (/^suite/.test(id)) { const i = +id.slice(5); return S.suites[i].etat ? dire(['Tu as déjà vu cette patiente. Elle se repose.']) : pageSuite(i); }
  if (id === 'senior') { if (Maternite.fini(S)) return cloreMat(); return confirmModal(`Dr Kessler : « Il reste : ${objectifM(S).replace(/[^\p{L}\p{N}\s·’,-]/gu, '').split('·').map(x => x.trim()).join(', ')}. Tu t’arrêtes vraiment là ? » Ce qui n’est pas fait comptera zéro.`, 'Finir la garde', cloreMat); }
}
function renderMaternite(infos = []) { stopStation(); if (!maternite) return renderMaterniteAccueil(); if (maternite.clos) return renderBilanMat(); if (!(matEn3d() && renderMat3d(infos))) renderMatListe(infos); }
function renderMatListe(infos = []) {
  const S = maternite, r = Maternite.reste(S), dire = l => renderMatListe(l), L = [['rcf', '📈 Poste de soins', r.rcf ? pluriel(r.rcf, 'tracé') + ' à lire' : 'tout est lu'], ['nais', '🤰 Salle de naissance', S.nais.etat ? 'bébé est né' : NAISSANCES[S.theme].patient.name], ['bebe', '👶 Accueil du nouveau-né', S.bebe.etat ? 'table libre' : BEBES[S.bebe.k].t], ...S.suites.map((a, i) => ['suite' + i, `🛏️ Chambre ${i + 1}`, a.etat ? 'déjà vue' : SUITES[a.k].patient.name]), ['senior', '👩‍⚕️ Dr Kessler, obstétricienne', 'finir la garde']];
  $app.innerHTML = `<div class="debrief garde bloc"><div class="g-haut"><button class="btn ghost" id="home">← Pause</button><b class="g-heure">🤰 ${Maternite.heure(S)}</b><button class="btn ghost" id="i-stop">Abandonner</button></div><h2>Maternité</h2>
    ${peut3d() ? '<button class="btn" id="i-3d">🚶 Se déplacer en 3D</button>' : ''}${infos.length ? `<div class="g-infos" role="status">${infos.map(i => `<p>${i}</p>`).join('')}</div>` : ''}
    <h3>Où vas-tu ?</h3><div class="g-liste">${L.map(([k, t, d]) => `<button class="card b-lieu" data-lieu="${k}"><b>${t}</b><br><small class="muted">${esc(d)}</small></button>`).join('')}</div></div>`;
  document.getElementById('home').onclick = () => renderHome(); if (document.getElementById('i-3d')) document.getElementById('i-3d').onclick = () => { matEn3d(true); renderMaternite(); };
  document.getElementById('i-stop').onclick = () => confirmModal('Abandonner cette garde de maternité ? Elle ne sera pas notée.', 'Abandonner', () => { maternite = null; sauveMat(); renderMaterniteAccueil(); });
  $app.querySelectorAll('[data-lieu]').forEach(b => b.onclick = () => lieuM(b.dataset.lieu, dire)); window.scrollTo(0, 0);
}
function renderMat3d(infos) {
  if (!window.Hopital3D && document.readyState !== 'complete') { addEventListener('load', () => { if (maternite && !current && document.querySelector('.i3d-charge')) renderMaternite(infos); }, { once: true }); $app.innerHTML = '<p class="i3d-charge muted">Ouverture du service…</p>'; return true; }
  if (!peut3d()) return false;
  const S = maternite, tactile = matchMedia('(pointer: coarse)').matches; if (m3d) { m3d.dispose(); m3d = null; } if (matDe !== S) { matDe = S; poseM = {}; }
  $app.innerHTML = `<div class="h3d"><div class="h3d-vue" id="h3d-vue"></div><div class="h3d-haut"><button class="btn" id="home" aria-label="Faire une pause">← Pause</button><b class="g-heure" id="m-heure"></b><span class="h3d-dr"><button class="btn" id="h-son"></button><button class="btn" id="i-liste">📋 Liste</button></span></div>
    <div class="h3d-infos" id="h3d-infos" role="status" hidden></div><div class="b-but" id="m-but"></div><div class="h3d-aide">${tactile ? 'Pouce gauche : marcher. Pouce droit : regarder.' : 'Flèches ou ZQSD : marcher. Glisser : regarder. Maj : courir. <button class="lien" id="h3d-viser">Regarder sans cliquer</button>'}</div></div>`;
  const sons = Sons3D.creer(store.get('hopital3dSons', settings.sfx)), B = BEBES[S.bebe.k];
  m3d = window.Hopital3D.mount(document.getElementById('h3d-vue'), { patients: [], maternite: { mere: NAISSANCES[S.theme].patient, bebe: B.etat, suites: S.suites.map(a => SUITES[a.k].patient), rcf: (cv, i) => dessineRcf(cv, S.rcf[i].k, { mini: true }), noms: S.rcf.map(x => [RCF_CAS[x.k].nom, RCF_CAS[x.k].de]), etat: () => ({ heure: Maternite.heure(S), reste: Maternite.reste(S), rcf: S.rcf.map(x => !!x.etat), ne: !!S.nais.etat, bebe: !!S.bebe.etat, rose: S.bebe.faits.filter(x => !x.tard).length >= (B.apgar[1] ? 2 : 3), suites: S.suites.map(a => !!a.etat) }) }, service: { id: 'maternite', nom: 'Maternité', etage: '6', etages: [], equipe: {} }, pose: poseM, sons, pause: () => !$modal.hidden, on: {
    lieu: id => lieuM(id, direI), sortie: () => renderHome(), dit: t => direI([t]), lance() { const a = document.querySelector('.h3d-aide'); if (a && tactile) a.hidden = true; }, lent() { direI(['L’image est lente sur cet appareil. Le bouton « Liste » permet de jouer sans la 3D.']); },
  } });
  if (!m3d) return false;
  majM(); direI(infos); document.getElementById('home').onclick = () => renderHome(); document.getElementById('i-liste').onclick = () => { matEn3d(false); renderMaternite(); };
  const $s = document.getElementById('h-son'), ui = () => { const a = sons.actif(); $s.textContent = a ? '🔊' : '🔇'; $s.title = a ? 'Couper les sons' : 'Remettre les sons'; $s.setAttribute('aria-label', $s.title); }; ui(); $s.onclick = () => { const a = !sons.actif(); store.set('hopital3dSons', a); sons.actif(a); ui(); $s.blur(); };
  const $v = document.getElementById('h3d-viser'); if ($v) $v.onclick = () => { $v.blur(); m3d.viser(); };
  window.scrollTo(0, 0); return true;
}
function majM() { const $h = document.getElementById('m-heure'), $b = document.getElementById('m-but'); if ($h) $h.textContent = '🤰 ' + Maternite.heure(maternite); if ($b) $b.textContent = objectifM(maternite); if (m3d) m3d.maj(); }
function sortM(infos = []) { closeModal(); sauveMat(); if (document.getElementById('m-but') && m3d) { majM(); document.getElementById('h3d-infos').hidden = true; direI(infos); } else renderMatListe(infos); }
const pageM = (titre, html, o = {}) => pageI(titre, html, { quit: () => sortM(), ...o });
const verM = x => `<div class="b-ver ${x.f >= 0.99 ? 'ok' : x.f > 0 ? 'mi' : 'non'}"><b>${x.f >= 0.99 ? '✅' : x.f > 0 ? '🟠' : '❌'} ${esc(x.t)}</b>${x.rep ? `<p>${esc(x.rep)}</p>` : ''}</div>`;
const corrigeM = (l, suite, avant = '') => { if (maternite.mode === 'reel') return suite(); pageM('Correction', `${avant}${l.map(verM).join('')}<div class="row"><button class="btn primary" id="b-ok">Continuer</button></div>`, { quit: suite, large: !!avant }); document.getElementById('b-ok').onclick = suite; };
const logM = l => `<div class="b-log" id="b-log" aria-live="polite">${l.map(([q, t]) => `<p class="${q === 1 ? 'toi' : q === 2 ? 'm-ex' : ''}">${q === 2 ? '🩺 ' : ''}${esc(t)}</p>`).join('')}</div>`, basM = () => { const $l = document.getElementById('b-log'); if ($l) $l.scrollTop = $l.scrollHeight; };

function listeRcf() {
  const S = maternite; pageM('📈 Tracés en cours', `<p class="small muted">À toi de choisir par lequel commencer.</p><div class="i-liste">${S.rcf.map(e => { const c = RCF_CAS[e.k]; return `<button class="card" data-k="${e.k}" ${e.etat ? 'disabled' : ''}><b>${esc(c.nom)}</b> <small class="muted">${esc(c.de)}</small><span>${esc(c.ctx)}</span>${e.etat ? '<small>✔ Lu</small>' : e.b ? '<small>✏️ Commencé</small>' : ''}</button>`; }).join('')}</div>`);
  $mbody.querySelectorAll('[data-k]').forEach(b => b.onclick = () => pageRcf(b.dataset.k));
}
function pageRcf(k) {
  const S = maternite, e = S.rcf.find(x => x.k === k), c = RCF_CAS[k], b = e.b = e.b || { r: {}, txt: '' }, $ = id => document.getElementById(id), papier = '<div class="m-papier"><canvas id="m-tr" width="1400" height="560" role="img" aria-label="Tracé de dix minutes : cœur du bébé en haut, contractions en bas"></canvas></div><p class="small muted">Dix minutes. En haut, le cœur du bébé. En bas, les contractions.</p>';
  pageM(`📈 ${esc(c.nom)}`, `<p>${esc(c.ctx)}</p>${papier}
    ${Object.entries(RCF_QUESTIONS).map(([q, [t, l]]) => `<div class="m-q"><b>${t}</b><div class="b-puces" role="group" aria-label="${t}">${Object.entries(l).map(([v, x]) => `<button type="button" class="chip" data-q="${q}" data-v="${v}">${x}</button>`).join('')}</div></div>`).join('')}
    <div class="m-q"><b>Ta conclusion</b><div class="b-puces" role="group" aria-label="Ta conclusion">${Object.entries(RISQUES).map(([v, x]) => `<button type="button" class="chip" data-q="risque" data-v="${v}">${x}</button>`).join('')}</div></div>
    <textarea id="i-pq" rows="2" placeholder="Qu’est-ce que tu fais, maintenant ?" aria-label="Conduite à tenir">${esc(b.txt)}</textarea><p class="small i-err" id="i-err" role="alert"></p><div class="row"><button class="btn primary" id="b-ok">Valider</button></div>`, { large: true });
  dessineRcf($('m-tr'), k); const val = q => q === 'risque' ? b.risque : b.r[q], ui = () => $mbody.querySelectorAll('[data-q]').forEach(x => { const o = val(x.dataset.q) === x.dataset.v; x.classList.toggle('on', o); x.setAttribute('aria-pressed', o); }); ui();
  $mbody.querySelectorAll('[data-q]').forEach(x => x.onclick = () => { if (x.dataset.q === 'risque') b.risque = x.dataset.v; else b.r[x.dataset.q] = x.dataset.v; ui(); sauveMat(); }); $('i-pq').oninput = () => { b.txt = $('i-pq').value; sauveMat(); };
  $('b-ok').onclick = () => { const m = Object.keys(RCF_QUESTIONS).find(q => !b.r[q]); if (m || !b.risque || !b.txt.trim()) { $('i-err').textContent = m ? `Il manque : ${RCF_QUESTIONS[m][0].toLowerCase()}.` : !b.risque ? 'Choisis ta conclusion.' : 'Écris ce que tu fais.'; return; }
    const l = Maternite.lireRcf(S, k, { r: b.r, risque: b.risque, txt: b.txt.trim() }); delete e.b; sauveMat(); corrigeM(l, () => sortM(['La sage-femme : « C’est noté. »']), papier); if (S.mode !== 'reel') dessineRcf($('m-tr'), k); };
}
function pageNais() {
  const S = maternite, A = NAISSANCES[S.theme], e = A.e[S.nais.i], $ = id => document.getElementById(id), apres = () => { if (!S.nais.etat) return pageNais(); sortM([`Mme ${esc(A.patient.name.split(' ').slice(-1)[0])} a eu ${A.bebe}. Tu les laisses faire connaissance.`]); }, suite = x => { sauveMat(); corrigeM([x], apres); };
  const tete = `<div class="b-dit"><b>${esc(A.patient.name)}, ${A.patient.age} ans</b><p class="small">${esc(A.dos)}</p></div><p class="small muted">Étape ${S.nais.i + 1} sur ${A.e.length}</p><h4>${esc(e.t)}</h4><p>${esc(e.q)}</p>`;
  if (e.k === 'o') {
    const o = S.nais.o = S.nais.o || { d: [2, 4, 0, 3, 1].slice(0, e.l.length), c: [] }; const dess = () => { pageM('🤰 Salle de naissance', `${tete}<div class="i-liste">${o.d.map(i => { const n = o.c.indexOf(i); return `<button class="card m-ordre ${n >= 0 ? 'on' : ''}" data-i="${i}"><i>${n >= 0 ? n + 1 : ''}</i><span>${esc(e.l[i])}</span></button>`; }).join('')}</div><p class="small muted">Touche les étapes dans l’ordre. Touche encore pour enlever.</p><div class="row"><button class="btn primary" id="b-ok" ${o.c.length < e.l.length ? 'disabled' : ''}>Valider</button></div>`);
      $mbody.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { const i = +b.dataset.i; o.c = o.c.includes(i) ? o.c.filter(x => x !== i) : [...o.c, i]; sauveMat(); dess(); }); $('b-ok').onclick = () => { const x = Maternite.repondre(S, o.c); delete S.nais.o; suite(x); }; }; return dess();
  }
  pageM('🤰 Salle de naissance', `${tete}<textarea id="i-pq" rows="3" placeholder="Ta réponse…" aria-label="Ta réponse">${esc(S.nais.txt || '')}</textarea><div class="row"><button class="btn primary" id="b-ok">Répondre</button></div>`);
  if (!matchMedia('(pointer: coarse)').matches) $('i-pq').focus(); $('i-pq').oninput = () => { S.nais.txt = $('i-pq').value; sauveMat(); }; $('b-ok').onclick = () => { const t = $('i-pq').value.trim(); if (!t) return $('i-pq').focus(); delete S.nais.txt; suite(Maternite.repondre(S, t)); };
}
function pageBebe() {
  const S = maternite, B = S.bebe, b = BEBES[B.k], $ = id => document.getElementById(id), tete = `<div class="b-dit"><b>${esc(b.t)}</b><p>${esc(b.dit)}</p></div>`, L = Object.entries(APGAR);
  if (!B.apgar) {
    const c = B.c = B.c || L.map(() => null); pageM('👶 Nouveau-né', `${tete}<h4>Apgar à une minute</h4>${L.map(([, [t, l]], i) => `<div class="m-q"><b>${t}</b><div class="b-puces" role="group" aria-label="${t}">${l.map((x, v) => `<button type="button" class="chip" data-i="${i}" data-v="${v}">${v} · ${x}</button>`).join('')}</div></div>`).join('')}<p id="m-tot"></p><div class="row"><button class="btn primary" id="b-ok">Valider l’Apgar</button></div>`);
    const ui = () => { $mbody.querySelectorAll('[data-i]').forEach(x => { const o = c[x.dataset.i] === +x.dataset.v; x.classList.toggle('on', o); x.setAttribute('aria-pressed', o); }); const ok = c.every(x => x !== null); $('m-tot').textContent = ok ? `Total : ${Maternite.totalApgar(c)} sur 10` : ''; $('b-ok').disabled = !ok; }; ui();
    $mbody.querySelectorAll('[data-i]').forEach(x => x.onclick = () => { c[x.dataset.i] = +x.dataset.v; ui(); sauveMat(); }); $('b-ok').onclick = () => { const x = Maternite.coter(S, c); delete B.c; sauveMat(); corrigeM([x], pageBebe); }; return;
  }
  if (!B.q) {
    pageM('👶 Nouveau-né', `${tete}<h4>Que fais-tu ?</h4><p class="small muted">Dis tes gestes à la sage-femme, dans l’ordre.</p>${logM(B.log)}${saisieB('Ton ordre…', 'Dire')}<div class="row"><button class="btn" id="b-ok">J’ai fini les gestes</button></div>`); basM();
    surSaisie(t => { Maternite.gestes(S, t); sauveMat(); pageBebe(); }); $('b-ok').onclick = () => { B.q = 1; sauveMat(); pageBebe(); }; return;
  }
  pageM('👶 Nouveau-né', `<h4>Une dernière question</h4><p>${esc(b.q[0])}</p><textarea id="i-pq" rows="3" placeholder="Ta réponse…" aria-label="Ta réponse"></textarea><div class="row"><button class="btn primary" id="b-ok">Répondre</button></div>`);
  $('b-ok').onclick = () => { const t = $('i-pq').value.trim(); if (!t) return $('i-pq').focus(); const l = Maternite.finBebe(S, t); sauveMat(); corrigeM(l, () => sortM(['La sage-femme : « Merci, je prends la suite. »'])); };
}
function pageSuite(i) {
  const S = maternite, a = S.suites[i], c = SUITES[a.k], $ = id => document.getElementById(id);
  pageM(`🛏️ ${esc(c.patient.name)}, ${c.patient.age} ans`, `<div class="b-dit"><b>Jour ${c.j}</b><p>${esc(c.dem)}</p></div>${logM([[0, c.dit], ...a.log])}${saisieB('Ta question, ou ce que tu examines…', 'Dire')}
    <h4>Ta conclusion</h4><input id="m-diag" class="m-in" placeholder="Ton diagnostic" aria-label="Ton diagnostic" value="${esc(a.d || '')}"><textarea id="i-pq" rows="3" placeholder="Ce que tu fais, ce que tu lui expliques" aria-label="Conduite à tenir">${esc(a.c || '')}</textarea><p class="small i-err" id="i-err" role="alert"></p><div class="row"><button class="btn primary" id="b-ok">Conclure</button></div>`); basM();
  surSaisie(t => { Maternite.parle(S, i, t); sauveMat(); pageSuite(i); }); $('m-diag').oninput = () => { a.d = $('m-diag').value; sauveMat(); }; $('i-pq').oninput = () => { a.c = $('i-pq').value; sauveMat(); };
  $('b-ok').onclick = () => { const d = (a.d || '').trim(), t = (a.c || '').trim(); if (!d || !t) { $('i-err').textContent = !d ? 'Écris ton diagnostic.' : 'Écris ce que tu fais.'; return; } const l = Maternite.conclure(S, i, d, t); delete a.d; delete a.c; sauveMat(); corrigeM(l, () => sortM([`${esc(c.patient.name)} : « Merci d’avoir pris le temps. »`])); };
}

function cloreMat() {
  if (!maternite.clos) {
    closeModal(); Maternite.finir(maternite); const s = Maternite.bilan(maternite), k = Maternite.idScore(maternite), a = progress[k] || { best: 0, attempts: 0 }; progress[k] = { best: Math.max(a.best, s.total), attempts: a.attempts + 1, last: s.total, date: Date.now() }; store.set('progress', progress); sauveMat();
    if (Cloud.loggedIn) Cloud.saveResult(k, progress[k], null).catch(e => toast('Note gardée sur l’appareil mais pas envoyée en ligne (' + e.message + ').'));
  }
  renderBilanMat();
}
function renderBilanMat() {
  stopStation(); const S = maternite, b = Maternite.bilan(S), n = x => x.toFixed(1).replace('.', ','), k = Maternite.idScore(S), avant = { ...progress }; if (S.avantP) avant[k] = S.avantP; else delete avant[k];
  const mot = b.total >= 16 ? 'Tout le monde va bien 👏' : b.total >= 12 ? 'Bonne garde' : b.total >= 10 ? 'Garde difficile' : 'À refaire', src = [...new Set(['rcf', 'nls', ...NAISSANCES[S.theme].src, ...S.suites.flatMap(a => SUITES[a.k].src)])];
  const ligne = x => `<div class="b-ver ${x.f >= 0.99 ? 'ok' : x.f > 0 ? 'mi' : 'non'}"><b>${x.f >= 0.99 ? '✅' : x.f > 0 ? '🟠' : '❌'} ${esc(x.t)}</b><p class="small muted">Toi : ${esc(x.toi)}</p>${x.rep ? `<p>${esc(x.rep)}</p>` : ''}</div>`, groupes = [...new Set(S.r.map(x => x.cat + '~' + x.g))].sort((x, y) => Object.keys(Maternite.CATS).indexOf(x.split('~')[0]) - Object.keys(Maternite.CATS).indexOf(y.split('~')[0]));
  $app.innerHTML = `<div class="debrief garde bloc"><button class="btn ghost" id="home">← Retour à l'hôpital</button>
    <div class="card"><div class="score-hero"><div class="score-ring" style="--p:${Math.round(b.total * 5)};--sc:${b.total >= 14 ? 'var(--green)' : b.total >= 10 ? 'var(--amber)' : 'var(--red)'}"><div><b>${b.total.toFixed(1)}</b><span>/ 20</span></div></div><div><div class="small muted">🤰 ${NAISSANCES[S.theme].t} · ${Maternite.MODES[S.mode][1]}</div><div class="verdict">${mot}</div></div></div>
      <div class="bars">${Object.entries(Maternite.CATS).filter(([q]) => b.cats[q]).map(([q, [, t]]) => { const x = b.cats[q], v = 20 * x.a / x.b; return `<div class="bar-row"><span>${t}</span><div class="bar"><i style="width:${v * 5}%"></i></div><span class="pts">${n(v)}/20</span></div>`; }).join('')}</div></div>
    ${carteGains(Carriere.etat(avant, S.jours0 || []), maCarriere())}
    ${groupes.map(q => { const [cat, g] = q.split('~'), t = cat === 'rcf' && S.rcf.find(x => RCF_CAS[x.k].nom === g); return `<details class="card b-bil" ${t ? `data-tr="${t.k}"` : ''}><summary><h3>${Maternite.CATS[cat][0]} ${esc(g)}</h3></summary>${t ? '<div class="m-papier"></div>' : ''}${S.r.filter(x => x.cat === cat && x.g === g).map(ligne).join('')}</details>`; }).join('')}
    <div class="card small muted"><p>Les histoires, les tracés et les réponses attendues sont faits par une IA, sans relecture par un médecin : à vérifier avec tes cours.</p><ul>${src.map(s => `<li><a href="${SOURCES_MAT[s][1]}" target="_blank" rel="noopener">${SOURCES_MAT[s][0]}</a></li>`).join('')}</ul></div>
    <div class="actions-row"><button class="btn primary big" id="i-new">🤰 Autre garde</button><button class="btn big" id="home2">🏥 Retour à l'hôpital</button></div></div>`;
  $app.querySelectorAll('[data-tr]').forEach(d => d.ontoggle = () => { const $v = d.querySelector('.m-papier'); if (d.open && !$v.innerHTML) { const cv = document.createElement('canvas'); cv.width = 1400; cv.height = 560; $v.append(cv); dessineRcf(cv, d.dataset.tr); } });
  const sortir = () => { maternite = null; sauveMat(); }; document.getElementById('home').onclick = document.getElementById('home2').onclick = () => { sortir(); renderHome(); }; document.getElementById('i-new').onclick = () => { sortir(); renderMaterniteAccueil(); };
  const $vc = document.getElementById('voir-carriere'); if ($vc) $vc.onclick = () => { sortir(); renderCarriere(); }; window.scrollTo(0, 0);
}
