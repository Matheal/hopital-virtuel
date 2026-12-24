// Psychiatrie (patients : js/psy-cas.js ; lieux en 3D : js/psy3d.js) : l'examen, c'est l'entretien. Ce qui est dit, la façon de le dire et les silences changent la personne en face.
// Le « lien » monte avec les questions ouvertes, l'écoute et certains gestes, et baisse avec les phrases toutes faites : certaines réponses ne viennent que s'il est assez bon. Mode Réel : rien n'est commenté avant le bilan.
const Psy = (() => {
  const MODES = { entrainement: ['🧭', 'Entraînement', 'On te signale ce qui ouvre ou ferme l’entretien.'], reel: ['🎯', 'Réel', 'Personne ne commente. Regarde, écoute, et décide.'] };
  const CATS = { alliance: ['🤝', 'Alliance'], observation: ['👁️', 'Observation'], danger: ['🛟', 'Danger'], corps: ['🩺', 'Cause physique'], decision: ['🧭', 'Décision'] };
  const LIEUX = { domicile: 'Retour à domicile, avec un suivi', libre: 'À l’hôpital, avec son accord', contrainte: 'Soins sans consentement', bilan: 'D’abord un bilan médical aux urgences' };
  const LOI = 'Sans consentement : la demande d’un proche avec deux certificats médicaux, ou, si aucun proche n’est joignable et que le péril est imminent, un seul certificat d’un médecin extérieur à l’établissement. D’autres certificats suivent à 24 et 72 heures, et un juge contrôle la mesure dans les 12 jours. L’isolement et la contention ne sont que des derniers recours, courts et surveillés.';
  const N = t => Cab.N(t), P = t => (t || '').split(/[.;!?\n]+/).map(N).filter(Boolean), dit = (re, l) => l.some(n => Cab.dit(re, n)), // P : phrase par phrase, pour qu'un « pas de… » ne déborde pas sur la suivante
    brut = (re, n) => new RegExp('\\b(?:' + re + ')').test(n), a1 = s => s.charAt(0).toLowerCase() + s.slice(1);
  const attendu = ([lib, re], l) => /^(Pas|Ne |Arrêter|Baisser|Moins|Continuer|Poursuivre|À jeun)/.test(lib) ? l.some(n => brut(re, n)) : dit(re, l), cite = t => (t || '').trim() ? `« ${t.trim()} »` : 'Rien', liste = l => l.map(x => a1(x[0])).join(' ; '), nb = (n, ...m) => `${n} ${m.map(x => n > 1 ? x + 's' : x).join(' ')}`;
  const OUVERT = '^(bonjour )?(alors )?(et )?(qu est ce qu|qu est ce que|comment|racont\\w*|parlez moi|dites moi|decriv\\w*|expliquez moi|(pouvez|voulez|pourriez) vous (me |m en )?(raconter|dire|expliquer|parler|decrire)|de quoi|a quoi|je vous ecoute|et vous|qu en pensez)|(parlez|dites|racontez) m en|c est a dire';
  const EMPATHIE = 'je (vous )?comprends|(ca|cela) (doit|semble|a l air|parait|a du)|c est (dur|difficile|eprouvant|lourd|beaucoup)|je vous crois|merci (de|d)|prenez (votre|le) temps|je suis la|bien fait (de|d)|courage\\w*|je vois que|si je comprends bien|vous me dites que|pas seule?\\b|je vous ecoute|je suis desolee?|ce que vous (vivez|ressentez)|pas obligee?|a votre rythme|je reste|vous avez raison|difficile a dire|pas (de )?votre faute';
  const FERME = '(ca|tout) va (passer|aller|s arranger)|(secou\\w*|repren\\w*|ressaisi\\w*|calm\\w*) vous|vous (calmer|secouer|ressaisir|reprendre)|faites un effort|de la volonte|pens\\w* positif|relativis\\w*|dans (votre|la) tete$|(que|seulement|juste) dans (votre|la) tete|vous etes (folle?|fou|delirante?|parano\\w*|hysterique|capricieu\\w*)|il y a (pire|plus grave)|pensez a vos? (enfants?|famille|fils|femme|mari|parents)|aucune raison|ce n est (pas (grave|vrai|reel|possible)|rien\\b)|c est (faux|impossible|absurde|ridicule|n importe quoi)|soyez raisonnable|n importe quoi|vous exagerez|n existe(nt)? pas|(arretez|cessez) de (pleurer|vous plaindre|crier|mentir|parler|faire)|du bonheur|(il suffit|faut juste|avez qu a)|tout le monde (est|a)|inventez|reaction excessive';
  // Un thème plus précis efface le plus large
  const EFFACE = { accord: ['entourage', 'avis', 'atcd_fam'], atcd_fam: ['entourage', 'atcd'], atcd_psy: ['atcd', 'avis'], courrier: ['entourage', 'avis'], tentative: ['plan'], alcool: ['sommeil'], voix: ['orientation', 'entourage'], orientation: ['debut'], protege: ['attente'], q_images: ['mort', 'anxiete', 'q_bebe'], q_ordre: ['voix', 'mort'], q_convul: ['atcd', 'debut', 'physique'], q_trauma: ['debut'], q_reviv: ['voix'], q_dernier: ['alcool', 'debut'], q_ains: ['traitements'], q_vomi: ['appetit', 'physique'], q_evite: [], certitude: ['persecution'], mort: ['protege'], secret: ['entourage'] };
  const EXAM = { const: 'ex_constantes' }, GENANT = ['ex_tr', 'ex_tv', 'ex_seins', 'ex_testicule', 'ex_obst'];

  const gens = id => PSY_GENS[PSY_CAS[id].p], nom = id => { const [t, , ...n] = gens(id).name.split(' '); return `${t} ${n.join(' ')}`; }, il = id => gens(id).sex === 'F' ? 'Elle' : 'Il';
  function cas(id, H) { const c = PSY_CAS[id], v = c.v && c.v(H || {}), garde = ({ entourage, alcool, travail, accord }) => Object.fromEntries(Object.entries({ entourage, alcool, travail, accord }).filter(x => x[1])); return { ...c, ...(v || {}), r: { ...(v && v.neuf ? garde(c.r) : c.r), ...(v && v.r || {}) }, ex: { ...c.ex, ...(v && v.ex || {}) }, q: (v && v.q) || c.q || [], suite: !!v }; }
  function nouveau(quoi, mode, H = {}) {
    const c = cas(quoi, H = JSON.parse(JSON.stringify(H))), S = { quoi, mode, H, m: 0, lien: c.lien, log: [], vus: [], refus: [], f: {}, r: [], recit: 0, sil: 0, utile: 0, ouverts: 0, touche: 0, serie: 0, series: 0, fermes: [], gestes: [], fait: {} };
    if (c.avant && !(c.tu && mode === 'reel')) S.log.push([3, c.avant]); /* un rappel qui donnerait la réponse attend le bilan en mode Réel */ S.log.push([0, c.ouvre]); return S;
  }
  const idScore = S => `psy~${S.quoi}~${S.mode}`, estPsy = id => id.startsWith('psy~'), xp = (id, p) => Math.round(p.best * (id.endsWith('~reel') ? 3 : 2.2)) + (p.best >= 10 ? 4 * Math.min(10, (p.attempts || 1) - 1) : 0);
  const C = S => cas(S.quoi, S.H), niveau = S => S.lien < 1 ? 0 : S.lien < 3 ? 1 : 2, bouge = (S, d) => { S.lien = Math.max(-2, Math.min(6, S.lien + d)); }, vu = (S, ...l) => { S.vus = [...new Set([...S.vus, ...l])]; }, aide = (S, t) => S.mode === 'entrainement' ? [[3, '💡 ' + t]] : [];
  const regard = S => C(S).regard[niveau(S)], attitude = S => C(S).att[niveau(S)];
  function suite(S) { // ce qui vient tout seul, avec une question ouverte ou un silence
    const l = C(S).recit; while (S.recit < l.length) { const [t, ...ids] = l[S.recit++]; if (ids.every(i => S.vus.includes(i))) continue; vu(S, ...ids); return t; } return null;
  }
  const ordre = t => !/\?/.test(t) && /\b(je (vous |te |l |le |la )?(prescris|hospitalise|garde|adresse|donne|arrete|augmente|diminue|baisse|change|commence|demande (un avis|une irm|un scanner|une prise|un bilan))|j (appelle|arrete|augmente|organise))\b/.test(N(t));

  function parle(S, texte) {
    const c = C(S), g = gens(S.quoi), n = N(texte), q = /\?/.test(texte), Il = il(S.quoi), out = [], rendre = () => { S.log.push([1, texte], ...out); S.m += 1; S.sil = 0; return out; };
    if (c.insiste && brut(c.insiste[0], n)) { bouge(S, -2); S.serie = 0; S.fermes.push(texte); out.push([0, c.insiste[1]], ...aide(S, 'Ne force jamais le récit détaillé d’un traumatisme.')); return rendre(); }
    if (brut(FERME, n)) { bouge(S, -2); S.serie = 0; S.fermes.push(texte); out.push([0, c.ferme], ...aide(S, 'Cette phrase ferme l’entretien. Dis plutôt ce que tu vois, ou pose une question ouverte.')); return rendre(); }
    const ouvre = P(texte).some(x => brut(OUVERT, x)), touche = brut(EMPATHIE, n) || /\bmerci d/i.test(texte); let gain = 0;
    if (touche) { S.touche++; S.serie = 0; if (S.touche <= 3) gain += 1; } if (ouvre) { S.ouverts++; S.serie = 0; if (S.ouverts <= 4) gain += 0.5; } bouge(S, gain);
    // Gestes d'examen annoncés
    const nlp = NLP.match(texte, INTENTS), ex = !q && /^(bonjour )?(je|j|on|laissez)\b/.test(n) ? nlp.flatMap(m => (m.it.alias || [m.id])).filter(k => k.startsWith('ex_')) : [];
    if (ex.length) { for (const k of [...new Set(ex)].slice(0, 3)) { vu(S, k); out.push([2, c.ex[k] || (GENANT.includes(k) ? 'Rien ne le justifie ici.' : k === 'ex_examen' ? 'Précise ce que tu examines.' : 'Rien d’anormal.')]); } S.m += 1; return rendre(); }
    if (ordre(texte)) { out.push([2, 'C’est noté, et ça comptera. Tu préciseras au moment de décider.']); return rendre(); }
    // Les thèmes abordés
    const propres = c.q.filter(x => brut(x[1], n)), T = {}; for (const [id, , t, niv] of propres) T[id] = [niv || 0, t]; for (const [id, re] of Object.entries(PSY_Q)) if (!T[id] && brut(re, n)) { const x = c.r[id]; T[id] = Array.isArray(x) ? x : [0, x || PSY_DEF[id] || 'Je ne sais pas trop.']; }
    for (const id of Object.keys(T)) for (const k of EFFACE[id] || []) delete T[k];
    const ids = Object.keys(T).sort((x, y) => S.vus.includes(x) - S.vus.includes(y) || (y === 'mort') - (x === 'mort') || (y[1] === '_') - (x[1] === '_')).slice(0, ouvre ? 1 : 2);
    if (ids.length) {
      if (ids.includes('mort') && !S.fait.mort) { S.fait.mort = 1; bouge(S, 1); } if (ids.includes('secret') && !S.fait.secret) { S.fait.secret = 1; bouge(S, 1); } if (ids.some(i => ['q_reel', 'q_temps'].includes(i)) && !S.fait.reel) { S.fait.reel = 1; bouge(S, 1); }
      for (const id of ids) { const [niv, t] = T[id]; if (S.lien < niv) { S.refus.push(id); if (!out.some(o => o[4])) out.push([0, c.esquive || `${Il} hésite. « Non… rien de spécial. »`, 0, 0, 1], ...aide(S, 'La réponse sonne faux : ce n’est peut-être pas encore le moment. Laisse du temps, puis repose la question.')); } else { vu(S, id); out.push([0, t]); } }
      if (!ouvre && !touche && ++S.serie >= 5) { S.serie = 0; S.series++; bouge(S, -0.5); out.push([2, `${Il} répond de plus en plus court.`], ...aide(S, 'Tu enchaînes les questions fermées. Un silence ou une question ouverte aiderait.')); }
      return rendre();
    }
    if (ouvre) { const t = suite(S); out.push([0, t || 'Je crois que je vous ai dit l’essentiel.']); return rendre(); }
    if (touche) { out.push([2, ['', `${Il} hoche la tête.`, `${Il} respire un peu mieux.`, `${Il} te regarde un instant.`][1 + S.touche % 3]]); return rendre(); }
    if (/\b(bonjour|bonsoir|je m appelle|je suis (l |le |la |un |une )?(externe|etudiant|interne|medecin|docteur))/.test(n)) { if (!S.fait.salut) { S.fait.salut = 1; bouge(S, 0.5); } out.push([0, 'Bonjour.']); return rendre(); }
    const it = nlp.find(m => m.it.cat === 'interro'); if (it) { out.push([0, String(it.it.def || 'Non.').replace(/\{name\}/g, g.name.replace(/^(M\.|Mme) /, '')).replace(/\{age\}/g, g.age + ' ans')]); return rendre(); }
    if (nlp.some(m => m.it.cat === 'para')) out.push([2, 'Tu pourras le demander au moment de décider, ou avec « Examiner ».']); else if (!q && texte.trim().split(/\s+/).length > 3) out.push([2, `${Il} t’écoute sans répondre.`]); else out.push([0, ['Je ne comprends pas votre question.', 'Comment ça ?'][S.log.length % 2]]);
    return rendre();
  }
  function silence(S) {
    const c = C(S), Il = il(S.quoi), out = []; S.serie = 0; S.m += 1; S.sil++;
    if (c.silence === -1) { bouge(S, -0.5); out.push([2, `Tu te tais. ${Il} se tend et surveille la porte.`], ...aide(S, 'Pour une personne méfiante, un long silence peut faire peur. Dis ce que tu fais.')); }
    else if (S.sil > 2) { bouge(S, -0.5); out.push([2, `Le silence dure trop. ${Il} regarde ailleurs.`]); }
    else { const t = suite(S); out.push([2, 'Tu te tais. Tu attends.']); if (t) { S.utile++; bouge(S, 0.5); out.push([0, t]); } else out.push([2, `${Il} reste avec toi, sans rien ajouter.`]); }
    S.log.push(...out); return out;
  }
  function geste(S, k) { const [d, t] = (C(S).gestes || {})[k] || [0, { eau: 'Le verre reste sur la table.', mouchoir: 'La boîte reste sur la table.', assis: 'Tu te rapproches un peu.', recul: 'Tu recules un peu.', porte: 'Tu dis que la porte n’est pas fermée à clé.' }[k]]; if (!S.gestes.includes(k)) { S.gestes.push(k); bouge(S, d); } S.m += 1; S.sil = 0; S.log.push([2, t]); return t; }
  const observe = S => { const t = regard(S); S.log.push([2, '👁️ ' + t]); return t; };
  const moyens = S => ['const', ...(PSY_CAS[S.quoi].lieu === 'entretien' ? [] : ['gly', 'ecg', 'bio'])];
  function outil(S, k) { const c = C(S), t = k === 'const' ? c.ex.ex_constantes || 'Constantes normales.' : (c.outils || {})[k] || { gly: 'Glycémie : 0,98 g/L.', ecg: 'ECG : rythme sinusal, normal.', bio: 'Prise de sang : sans anomalie.' }[k]; vu(S, k === 'const' ? 'ex_constantes' : 'o_' + k); S.m += PSY_OUTILS[k][2]; S.sil = 0; S.log.push([2, t]); return t; }
  function proche(S) {
    const c = C(S), p = c.proche; if (!p || S.fait.proche) return null; S.fait.proche = 1; S.m += 4; S.sil = 0;
    if (!S.vus.includes('accord') && !c.urgent) { S.fait.sansAccord = 1; bouge(S, -1); S.log.push([2, `Tu appelles ${p.qui} sans avoir demandé. ${il(S.quoi)} l’apprend : « Vous auriez pu me demander. »`]); } S.log.push([2, p.dit]); vu(S, 'proche', ...p.vus); return p.dit;
  }
  // ───────── Décider ─────────
  const refuse = S => S.f.lieu === 'libre' && S.lien < C(S).accord;
  function conclut(S) {
    const c = C(S), f = S.f, note = (cat, t, pts, x, toi, rep) => S.r.push({ cat, t, pts, f: Math.max(0, Math.min(1, x)), toi, rep }), no = N([f.pres, f.hum, f.pens, f.dang].join(' . ')), dits = S.log.filter(x => x[0] === 1).map(x => x[1]), ord = dits.filter(ordre);
    const np = P([f.prot, f.trt, f.dit].join(' . ')), nt = P([f.trt, f.prot, ...ord].join(' . ')), ne = N([f.dit, ...dits].join(' . ')), nerr = P([f.trt, f.prot, f.dit].join(' . ')), a = l => (l || '').split('|').some(i => S.vus.includes(i)), ok = [], prends = l => ok.push(...l.map(x => x[2]).filter(Boolean)); S.r = [];
    note('alliance', 'Le lien à la fin', 2, (S.lien - 0.5) / 3, ['La personne s’est fermée', 'La personne est restée sur sa réserve', 'La personne s’est confiée'][niveau(S)], S.refus.length && niveau(S) < 2 ? 'Des réponses sont restées fausses ou vagues, faute de confiance.' : '');
    const libres = S.ouverts + S.utile + Math.min(2, S.touche); note('alliance', 'Questions ouvertes, silences, écoute', 1.5, libres / 5, `${nb(S.ouverts, 'question', 'ouverte')}, ${nb(S.utile, 'silence', 'utile')}, ${nb(S.touche, 'parole')} d’écoute`, S.series ? 'Tu as enchaîné des questions fermées : les réponses se raccourcissent.' : libres < 5 ? 'Se taire quelques secondes, ou dire « ça doit être dur », fait souvent plus qu’une question.' : '');
    if (S.fermes.length) note('alliance', 'Des phrases qui ferment', 1.5, 0, S.fermes.slice(0, 3).map(cite).join(' '), 'Rassurer trop vite, ordonner ou contredire fait taire. On peut dire « je n’entends pas ces voix, mais je vous crois quand vous dites que vous les entendez ».');
    if (S.fait.sansAccord) note('alliance', 'Appeler un proche', 1, 0, 'Sans demander son accord', 'Hors urgence, le secret médical vaut aussi pour la famille : on demande d’abord.');
    const mc = c.cles.filter(x => !a(x[1])); note('observation', 'Ce que tu as cherché', 2.5, 1 - mc.length / c.cles.length, `${nb(c.cles.length - mc.length, 'point')} sur ${c.cles.length}`, mc.length ? 'Pas abordé, ou pas obtenu : ' + mc.map(x => x[0]).join(' ; ') + '.' : 'L’essentiel est là.');
    for (const [k, t] of [['pres', 'Présentation et contact'], ['hum', 'Humeur et émotions'], ['pens', 'Pensée, perceptions, conscience']]) { const l = c.obs[k], m = l.filter(x => !brut(x[1], no)); note('observation', t, 1, 1 - m.length / l.length, cite(f[k]), m.length ? 'On pouvait noter : ' + liste(m) + '.' : 'Bien décrit.'); }
    const direct = S.vus.includes('mort') || S.refus.includes('mort'); note('danger', 'Poser la question de la mort', 2, S.vus.includes('mort') ? 1 : direct ? 0.6 : 0, S.vus.includes('mort') ? 'Question posée, réponse obtenue' : direct ? 'Question posée, réponse évitée' : 'Jamais posée', direct ? 'Poser la question ne donne pas l’idée : elle soulage souvent.' : 'Elle se pose à chaque fois, avec des mots simples : « Est-ce que vous pensez à mourir ? » La question ne donne pas l’idée.');
    if (c.alerte.length) { const m = c.alerte.filter(i => !S.vus.includes(i)), L = { plan: 'si quelque chose est prévu', tentative: 'un geste passé', protege: 'ce qui le retient', q_ordre: 'si les voix donnent des ordres', mort: 'les idées de mort' }; note('danger', 'Mesurer le danger', 1.5, 1 - m.length / c.alerte.length, `${nb(c.alerte.length - m.length, 'point')} sur ${c.alerte.length}`, m.length ? 'Il manquait : ' + m.map(i => L[i] || i).join(' ; ') + '.' : 'Bien exploré.'); }
    const md = c.dang.filter(x => !brut(x[1], no)); note('danger', 'Ce que tu écris du danger', 1.5, 1 - md.length / c.dang.length, cite(f.dang), md.length ? 'À écrire : ' + liste(md) + '.' : 'Clair pour la personne qui prend le relais.');
    const pr = c.prot.filter(x => attendu(x, np)), mp = c.prot.filter(x => !pr.includes(x)); prends(pr); note('danger', 'Ce qui protège d’ici là', 1.5, pr.length / c.prot.length, cite(f.prot), mp.length ? 'À prévoir : ' + liste(mp) + '.' : 'Tout est prévu.');
    if (c.corps.length) { const m = c.corps.filter(x => !(x[1] && a(x[1])) && !brut(x[2], N([f.trt, f.pens, f.dang, f.prot].join(' . ')))); note('corps', 'Chercher une cause physique', 2, 1 - m.length / c.corps.length, `${nb(c.corps.length - m.length, 'point')} sur ${c.corps.length}`, m.length ? 'Ni cherché ni demandé : ' + liste(m) + '.' : 'Le corps n’est pas oublié.'); }
    note('decision', 'Ce que tu penses', 2, +dit(c.diag[1], P(f.diag)), cite(f.diag), `${c.diag[0]}. ${c.rep}`);
    const L = c.lieux, bon = L.ok.includes(f.lieu), mi = L.mi.includes(f.lieu); note('decision', 'Où la personne va', 2.5, bon ? 1 : mi ? (S.fait.refus && f.lieu === 'contrainte' ? 0.8 : 0.5) : 0, LIEUX[f.lieu] || 'Rien', L.rep + (f.lieu === 'contrainte' || S.fait.refus ? ' ' + LOI : ''));
    const tr = c.trt.filter(x => attendu(x, nt)), mt = c.trt.filter(x => !tr.includes(x)); prends(tr); note('decision', 'Traitement et examens', 2.5, tr.length / c.trt.length, cite(f.trt), mt.length ? 'Manquait : ' + liste(mt) + '.' : 'Tout y est.');
    const er = c.err.filter(x => nerr.some(n => Cab.faute(x[0], n))); for (const x of er) note('decision', 'À éviter', 1.5, 0, cite(f.trt), x[1]);
    const xe = c.expl.filter(x => brut(x[1], ne)), me = c.expl.filter(x => !xe.includes(x)); prends(xe); note('decision', 'Ce que tu lui dis', 1.5, xe.length / c.expl.length, cite(f.dit), me.length ? 'À dire avec des mots simples : ' + liste(me) + '.' : 'Clair et utile.');
    S.res = { ok: [...new Set([...ok, ...S.vus, ...(S.lien >= 2 ? ['lien'] : [])])], err: er.map(x => x[2]).filter(Boolean) }; if (S.fermes.length > 1 || S.fermes.length && S.lien < 1) S.res.err.push('ferme'); return S.r;
  }
  function bilan(S) { const cats = {}; let x0 = 0, b = 0; for (const x of S.r) { const c = cats[x.cat] = cats[x.cat] || { a: 0, b: 0 }; c.a += x.f * x.pts; c.b += x.pts; x0 += x.f * x.pts; b += x.pts; } return { cats, total: b ? Math.round(200 * x0 / b) / 10 : 0 }; }
  const suivant = id => { const c = PSY_CAS[id]; return c.n && c.n < 3 ? c.p + (c.n + 1) : null; };
  return { MODES, CATS, LIEUX, LOI, N, cas, gens, nom, il, nouveau, idScore, estPsy, xp, niveau, regard, attitude, parle, silence, geste, observe, moyens, outil, proche, refuse, conclut, bilan, suivant };
})();

// ───────── Écrans ─────────
let psyS = null, psy3d = null, posePsy = {}, viePsy = {};
const chargePsy = () => { const s = store.get('psy', null); psyS = s && PSY_CAS[s.quoi] ? s : null; };
const sauvePsy = () => store.set('psy', psyS);
const psyEn3d = v => { if (v !== undefined) store.set('psy3d', v); return store.get('psy3d', true); };
const pagePsy = (titre, html, o = {}) => pageI(titre, html, { quit: () => closeModal(), ...o });
const finPsy = () => { if (psy3d) { psy3d.dispose(); psy3d = null; } };
const objectifPsy = () => !psyS ? 'Un entretien, des silences, une décision' : psyS.clos ? 'Ton bilan t’attend' : `${Psy.nom(psyS.quoi)}, ${psyS.m} min d’entretien`;
const AIDE_PSY = '<p class="psy-3114">💛 Pour toi ou un proche, en vrai : <a href="tel:3114"><b>3114</b></a>, numéro national de prévention du suicide. Gratuit, jour et nuit.</p>';

function renderPsyAccueil() {
  stopStation(); finPsy(); if (psyS) return psyS.clos ? renderBilanPsy() : renderPsy();
  let mode = store.get('psyMode', 'entrainement'); const H = store.get('psySuites', {}), masque = store.get('psyMasque', []), sc = k => ['entrainement', 'reel'].map(m => { const p = progress[`psy~${k}~${m}`]; return p ? `${m === 'reel' ? 'réel' : 'entraînement'} ${p.best.toFixed(1).replace('.', ',')}/20` : ''; }).filter(Boolean).join(', ');
  const visible = k => !PSY_CAS[k].th.some(t => masque.includes(t)), seuls = Object.keys(PSY_CAS).filter(k => !PSY_CAS[k].n && visible(k)), suivis = Object.keys(PSY_SUITES).map(p => [p, [1, 2, 3].map(n => p + n).filter(visible)]).filter(x => x[1].length), lieu = k => ({ entretien: 'bureau d’entretien', chambre: 'chambre du service', box: 'box calme des urgences' }[PSY_CAS[k].lieu]);
  $app.innerHTML = `<div class="debrief garde bloc"><button class="btn ghost" id="home">← Retour à l'hôpital</button>
    <section class="g-hero psy-hero"><h2>🪑 Psychiatrie</h2><p>Ici, l’examen, c’est l’entretien. Ce que tu dis, et ce que tu tais, change la personne en face.</p></section>${AIDE_PSY}
    <div class="b-modes" role="group" aria-label="Mode">${Object.entries(Psy.MODES).map(([k, [ic, t, d]]) => `<button class="card" data-mode="${k}"><b>${ic} ${t}</b><small>${d}</small></button>`).join('')}</div>
    <h3>Suivre quelqu’un, sur trois rendez-vous</h3><div class="psy-suivis">${suivis.map(([p, l]) => `<div class="card"><b>${esc(PSY_SUITES[p])}, ${PSY_GENS[p].age} ans</b><small class="muted">${esc(PSY_CAS[l[0]].motif)}</small>${l.map(k => `<button class="btn small" data-q="${k}">${PSY_QUAND[PSY_CAS[k].n]}<small>${sc(k) || (PSY_CAS[k].n > 1 && H[p + (PSY_CAS[k].n - 1)] ? 'suit ton entretien précédent' : 'pas encore fait')}</small></button>`).join('')}</div>`).join('') || '<p class="muted">Masqués par tes réglages.</p>'}</div>
    <h3>Un seul entretien</h3><div class="cab-solo">${seuls.map(k => `<button class="card" data-q="${k}"><b>${esc(Psy.nom(k))}, ${Psy.gens(k).age} ans</b><small>${esc(PSY_CAS[k].motif)}</small><small class="muted">${lieu(k)}${sc(k) ? ' · ' + sc(k) : ''}</small></button>`).join('')}</div>
    <details class="card"><summary><h3>Masquer des sujets</h3></summary><p class="small muted">Les entretiens qui abordent un sujet coché ne s’affichent plus. Rien d’autre ne change.</p><div class="psy-th">${Object.entries(PSY_THEMES).map(([k, t]) => `<label><input type="checkbox" data-th="${k}" ${masque.includes(k) ? 'checked' : ''}> ${t}</label>`).join('')}</div></details>
    <div class="card"><h3>Comment ça marche</h3><ul><li>Écris ce que tu dis, avec tes mots. Une question ouverte ou un silence fait souvent venir plus qu’un interrogatoire.</li><li>« Regarder » décrit ce qui se voit, sans l’interpréter. C’est toi qui l’écris dans tes notes.</li><li>Certaines réponses ne viennent que si la personne a confiance. Tu peux reposer une question plus tard.</li><li>À la fin, tu décides : où elle va, ce qui la protège, le traitement, et ce que tu lui dis.</li></ul>
      <p class="small muted">Les patients sont inventés et répondent avec des textes écrits d’avance. Contenu écrit par une IA, sans relecture par un médecin : vérifie avec tes cours. Aucun moyen de se faire du mal n’est décrit.</p></div></div>`;
  document.getElementById('home').onclick = () => renderHome();
  const ui = () => $app.querySelectorAll('[data-mode]').forEach(b => { b.classList.toggle('on', b.dataset.mode === mode); b.setAttribute('aria-pressed', b.dataset.mode === mode); }); ui();
  $app.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { mode = b.dataset.mode; store.set('psyMode', mode); ui(); });
  $app.querySelectorAll('[data-th]').forEach(b => b.onchange = () => { const y = scrollY; store.set('psyMasque', [...$app.querySelectorAll('[data-th]')].filter(x => x.checked).map(x => x.dataset.th)); renderPsyAccueil(); $app.querySelector('details').open = true; window.scrollTo(0, y); });
  $app.querySelectorAll('[data-q]').forEach(b => b.onclick = () => avertitPsy(b.dataset.q, mode)); window.scrollTo(0, 0);
}
function avertitPsy(quoi, mode) {
  const th = PSY_CAS[quoi].th; if (!th.length) return lancePsy(quoi, mode);
  pagePsy('Avant de commencer', `<p>Cet entretien aborde un sujet qui peut être difficile. Tu peux faire une pause ou arrêter quand tu veux.</p><details><summary>Voir lequel (peut donner un indice)</summary><p>${th.map(t => PSY_THEMES[t]).join(', ')}</p></details>${AIDE_PSY}<div class="row"><button class="btn" id="b-ret">Pas maintenant</button><button class="btn primary" id="b-ok">Commencer</button></div>`);
  document.getElementById('b-ret').onclick = () => closeModal(); document.getElementById('b-ok').onclick = () => { closeModal(); lancePsy(quoi, mode); };
}
function lancePsy(quoi, mode) { psyS = Psy.nouveau(quoi, mode, store.get('psySuites', {})); psyS.jours0 = joursJoues(); psyS.avantP = progress[Psy.idScore(psyS)] || null; posePsy = {}; sauvePsy(); renderPsy(); }
const pausePsy = () => { sauvePsy(); finPsy(); renderHome(); };
function renderPsy() {
  stopStation(); if (!psyS) return renderPsyAccueil(); if (psyS.clos) return renderBilanPsy(); finPsy();
  if (psyEn3d() && !window.Hopital3D && document.readyState !== 'complete') { addEventListener('load', () => { if (psyS && !current && document.querySelector('.i3d-charge')) renderPsy(); }, { once: true }); $app.innerHTML = '<p class="i3d-charge muted">Ouverture de la porte…</p>'; return; }
  const S = psyS, c = Psy.cas(S.quoi, S.H), g = Psy.gens(S.quoi), en3d = psyEn3d() && peut3d(), $ = id => document.getElementById(id), tactile = matchMedia('(pointer: coarse)').matches, court = Psy.nom(S.quoi), ph = 'Ce que tu lui dis…';
  $app.innerHTML = `<div class="h3d dz cabc psyc${en3d ? '' : ' plat'}"><div class="h3d-vue" id="h3d-vue"></div>
    <div class="h3d-haut"><button class="btn" id="home" aria-label="Faire une pause">← Pause</button><b class="g-heure" id="psy-h"></b><span class="h3d-dr">${en3d ? '<button class="btn" id="h-son"></button>' : ''}${peut3d() ? `<button class="btn" id="psy-3d">${en3d ? '📋 Sans 3D' : '🚶 En 3D'}</button>` : ''}</span></div>
    <div class="cab-qui"><b>${esc(g.name)}, ${g.age} ans</b><small>${esc(c.motif)}</small><small id="psy-reg" hidden></small></div>
    <div class="dz-bas"><div id="dz-log" role="log" aria-label="L’entretien"></div><form id="dz-form"><input id="dz-txt" type="text" autocomplete="off" enterkeyhint="send" placeholder="${ph}" aria-label="${ph}"><button class="btn primary">Dire</button></form>
      <div class="dz-btn"><button class="btn small" id="psy-sil">🤫 Se taire</button><button class="btn small" id="psy-voir">👁️ Regarder</button><button class="btn small" id="psy-geste">🤲 Un geste</button><button class="btn small" id="psy-moy">🩺 Examiner</button><button class="btn small" id="psy-dos">📁 Courrier</button><button class="btn small" id="psy-notes">📝 Notes</button><button class="btn small primary" id="psy-fin">🧭 Décider</button></div></div></div>`;
  const sons = Sons3D.creer(store.get('hopital3dSons', settings.sfx));
  const maj = () => {
    $('dz-log').innerHTML = S.log.slice(-40).map(([q, t]) => `<p class="${q === 1 ? 'toi' : q === 2 ? 'exam' : q === 3 ? 'aide' : ''}">${q === 0 && !/«/.test(t) ? `<b>${esc(court)}</b> ` : ''}${esc(t)}</p>`).join(''); $('dz-log').scrollTop = $('dz-log').scrollHeight; $('psy-h').textContent = `${S.m} min`; viePsy.att = Psy.attitude(S);
    if (!psy3d) { $('psy-reg').hidden = false; $('psy-reg').textContent = Psy.regard(S); }
  };
  const apres = () => { sauvePsy(); if (!$('dz-log')) return; viePsy.parle = S.log.length && S.log[S.log.length - 1][0] !== 2 ? performance.now() : 0; maj(); };
  viePsy = { att: Psy.attitude(S), parle: 0 };
  if (en3d) psy3d = window.Hopital3D.mount($('h3d-vue'), { patients: [], psy: { lieu: PSY_CAS[S.quoi].lieu, vie: viePsy, bebe: /^vidal/.test(S.quoi) && c.n > 1, qui: { id: S.quoi, nom: court, age: g.age, sex: g.sex, ...g.look } }, service: { id: 'psy', nom: 'Psychiatrie', etage: '1', etages: [], equipe: {} }, pose: posePsy, sons, pause: () => !$modal.hidden, on: { lieu: id => ({ patient: () => $('dz-txt') && $('dz-txt').focus(), dossier: () => pageCourrierPsy(), porte: () => pageNotesPsy(true), geste: () => pageGestePsy(apres) }[id] || (() => {}))(), lance() {}, lent() { toast('L’image est lente sur cet appareil. Le bouton « Sans 3D » permet de jouer quand même.'); } } });
  if (!psy3d) document.querySelector('.psyc').classList.add('plat'); else sonCab(sons);
  $('dz-form').onsubmit = e => { e.preventDefault(); const t = $('dz-txt').value.trim(); if (!t) { if (en3d) $('dz-txt').blur(); return; } $('dz-txt').value = ''; Psy.parle(S, t); apres(); }; $('dz-txt').onkeydown = e => { if (e.key === 'Escape') $('dz-txt').blur(); }; if (!tactile) $('dz-txt').focus();
  $('home').onclick = pausePsy; if ($('psy-3d')) $('psy-3d').onclick = () => { psyEn3d(!en3d); renderPsy(); };
  $('psy-sil').onclick = () => { Psy.silence(S); apres(); }; $('psy-voir').onclick = () => { Psy.observe(S); apres(); }; $('psy-geste').onclick = () => pageGestePsy(apres); $('psy-moy').onclick = () => pageMoyensPsy(apres); $('psy-dos').onclick = pageCourrierPsy; $('psy-notes').onclick = () => pageNotesPsy(false); $('psy-fin').onclick = () => pageNotesPsy(true); maj(); window.scrollTo(0, 0);
}
function pageGestePsy(apres) {
  pagePsy('🤲 Un geste', `<div class="i-liste">${Object.entries(PSY_GESTES).map(([k, [ic, t]]) => `<button class="card" data-o="${k}"><b>${ic} ${t}</b>${psyS.gestes.includes(k) ? '<small>déjà fait</small>' : ''}</button>`).join('')}</div>`);
  $mbody.querySelectorAll('[data-o]').forEach(b => b.onclick = () => { closeModal(); Psy.geste(psyS, b.dataset.o); apres(); });
}
function pageMoyensPsy(apres) {
  const S = psyS, p = Psy.cas(S.quoi, S.H).proche;
  pagePsy('🩺 Examiner, appeler', `<p class="small muted">Pour examiner une partie du corps, écris-le simplement (« je regarde vos mains et vos réflexes »).</p><div class="i-liste">${Psy.moyens(S).map(k => { const [ic, t, m] = PSY_OUTILS[k]; return `<button class="card" data-o="${k}"><b>${ic} ${t}</b> <small class="muted">${m} min</small></button>`; }).join('')}${p ? `<button class="card" data-o="proche" ${S.fait.proche ? 'disabled' : ''}><b>📞 Appeler un proche</b> <small class="muted">${S.fait.proche ? 'déjà fait' : esc(p.qui)}</small></button>` : ''}</div>`);
  $mbody.querySelectorAll('[data-o]').forEach(b => b.onclick = () => { closeModal(); if (b.dataset.o === 'proche') Psy.proche(S); else Psy.outil(S, b.dataset.o); apres(); });
}
function pageCourrierPsy() { const g = Psy.gens(psyS.quoi), c = Psy.cas(psyS.quoi, psyS.H); pagePsy(`📁 ${esc(g.name)}, ${g.age} ans`, `<p class="muted">Métier : ${esc(g.metier)}</p><ul>${c.dos.map(d => `<li>${esc(d)}</li>`).join('')}</ul>`); }
const champPsy = (k, t, p, l) => `<label class="cab-ch"><span>${t}</span>${l > 1 ? `<textarea id="psy-${k}" rows="${l}" placeholder="${p}">${esc(psyS.f[k] || '')}</textarea>` : `<input id="psy-${k}" class="m-in" autocomplete="off" placeholder="${p}" value="${esc(psyS.f[k] || '')}">`}</label>`;
const lieChampsPsy = l => { for (const k of l) { const e = document.getElementById('psy-' + k); e.oninput = e.onchange = () => { psyS.f[k] = e.value; sauvePsy(); }; } };
function pageNotesPsy(fin) {
  const $ = id => document.getElementById(id), C = [['pres', 'Présentation et contact', 'Ce que tu as vu'], ['hum', 'Humeur et émotions', 'Ce qui est dit, ce qui se montre'], ['pens', 'Pensée, perceptions, conscience', 'Y compris ce que tu n’as pas trouvé'], ['dang', 'Danger pour la personne ou pour les autres', 'Ce qui inquiète, ce qui protège']];
  pagePsy(fin ? '📝 Ce que tu as observé (1 sur 2)' : '📝 Tes notes', `${C.map(x => champPsy(...x, 2)).join('')}<p class="small i-err" id="i-err" role="alert"></p><div class="row"><button class="btn" id="b-ret">Continuer l’entretien</button><button class="btn primary" id="b-ok">Décider →</button></div>`, { large: true });
  lieChampsPsy(C.map(x => x[0])); $('b-ret').onclick = () => closeModal(); $('b-ok').onclick = () => { if (!C.some(x => (psyS.f[x[0]] || '').trim())) { $('i-err').textContent = 'Écris au moins une observation.'; return $('psy-pres').focus(); } pageDecidePsy(); };
}
function pageDecidePsy() {
  const S = psyS, $ = id => document.getElementById(id);
  pagePsy('🧭 Ta décision (2 sur 2)', `${champPsy('diag', 'Ce que tu penses', 'Pour toi et tes collègues', 1)}<label class="cab-ch"><span>Où va la personne ?</span><select id="psy-lieu"><option value="">À choisir</option>${Object.entries(Psy.LIEUX).map(([k, t]) => `<option value="${k}" ${S.f.lieu === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>${champPsy('prot', 'Qu’est-ce qui la protège d’ici là ?', 'Qui, quoi, quand', 2)}${champPsy('trt', 'Traitement et examens', 'Ou rien aujourd’hui', 2)}${champPsy('dit', 'Ce que tu lui dis', 'Avec des mots simples', 3)}<p class="small i-err" id="i-err" role="alert"></p><div class="row"><button class="btn" id="b-ret">← Mes observations</button><button class="btn primary" id="b-ok">Conclure</button></div>`, { large: true });
  lieChampsPsy(['diag', 'lieu', 'prot', 'trt', 'dit']); $('b-ret').onclick = () => pageNotesPsy(true);
  $('b-ok').onclick = () => { const vide = ['diag', 'lieu', 'trt', 'dit'].find(k => !(S.f[k] || '').trim()); if (vide) { $('i-err').textContent = { diag: 'Écris ce que tu penses.', lieu: 'Choisis où va la personne.', trt: 'Écris ce que tu fais, ou « rien ».', dit: 'Écris ce que tu lui dis.' }[vide]; return $('psy-' + vide).focus(); } if (Psy.refuse(S)) return pageRefusPsy(); closPsy(); };
}
function pageRefusPsy() {
  const S = psyS, Il = Psy.il(S.quoi), $ = id => document.getElementById(id); S.fait.refus = 1; sauvePsy();
  pagePsy(`✋ ${Il} refuse`, `<blockquote class="cab-porte">« Non. Je ne reste pas. »</blockquote><p class="small muted">${Il} a mis la main sur la porte.</p><div class="b-col"><button class="btn primary" id="p-parle">Reprendre l’entretien</button><button class="btn" id="p-sans">Demander des soins sans consentement</button><button class="btn" id="p-part">Accepter son départ, avec un suivi</button></div>`, { quit: () => {} });
  $('b-quit').hidden = true; $('p-parle').onclick = () => { S.log.push([0, 'Non. Je ne reste pas.'], [2, `${Il} a la main sur la porte. ${Il} attend quand même.`]); sauvePsy(); closeModal(); renderPsy(); }; $('p-sans').onclick = () => { S.f.lieu = 'contrainte'; closPsy(); }; $('p-part').onclick = () => { S.f.lieu = 'domicile'; closPsy(); };
}

// ───────── Bilan ─────────
function closPsy() {
  const S = psyS; if (!S.clos) { Psy.conclut(S); S.clos = true; const s = Psy.bilan(S), k = Psy.idScore(S), a = progress[k] || { best: 0, attempts: 0 }; progress[k] = { best: Math.max(a.best, s.total), attempts: a.attempts + 1, last: s.total, date: Date.now() }; store.set('progress', progress); store.set('psySuites', { ...store.get('psySuites', {}), [S.quoi]: S.res }); sauvePsy(); if (Cloud.loggedIn) Cloud.saveResult(k, progress[k], null).catch(e => toast('Note gardée sur l’appareil mais pas envoyée en ligne (' + e.message + ').')); } renderBilanPsy();
}
function renderBilanPsy() {
  stopStation(); finPsy(); closeModal(); const S = psyS, b = Psy.bilan(S), c = Psy.cas(S.quoi, S.H), k = Psy.idScore(S), avant = { ...progress }, apres = Psy.suivant(S.quoi), n = x => x.toFixed(1).replace('.', ','); if (S.avantP) avant[k] = S.avantP; else delete avant[k];
  $app.innerHTML = `<div class="debrief garde bloc"><button class="btn ghost" id="home">← Psychiatrie</button>
    <div class="card"><div class="score-hero"><div class="score-ring" style="--p:${Math.round(b.total * 5)};--sc:${b.total >= 14 ? 'var(--green)' : b.total >= 10 ? 'var(--amber)' : 'var(--red)'}"><div><b>${b.total.toFixed(1)}</b><span>/ 20</span></div></div><div><div class="small muted">🪑 ${esc(Psy.nom(S.quoi))}${c.n ? ', ' + a1Psy(PSY_QUAND[c.n]) : ''} · ${Psy.MODES[S.mode][1]}</div><div class="verdict">${b.total >= 16 ? 'Un entretien qui a compté' : b.total >= 12 ? 'Bon travail' : b.total >= 10 ? 'La moyenne, à consolider' : 'À refaire'}</div><div class="small muted">${S.m} minute${S.m > 1 ? 's' : ''} d’entretien</div></div></div>
      <div class="bars">${Object.entries(Psy.CATS).filter(([q]) => b.cats[q]).map(([q, [ic, t]]) => { const x = b.cats[q], v = 20 * x.a / x.b; return `<div class="bar-row"><span>${ic} ${t}</span><div class="bar"><i style="width:${v * 5}%"></i></div><span class="pts">${n(v)}/20</span></div>`; }).join('')}</div></div>
    ${carteGains(Carriere.etat(avant, S.jours0 || []), maCarriere())}
    ${Object.entries(Psy.CATS).filter(([q]) => b.cats[q]).map(([q, [ic, t]]) => `<details class="card b-bil" ${q === 'decision' ? 'open' : ''}><summary><h3>${ic} ${t}</h3></summary>${S.r.filter(x => x.cat === q).map(ligneCab).join('')}</details>`).join('')}
    ${c.avant ? `<div class="card"><h3>Ce qui venait de la dernière fois</h3><p>${esc(c.avant)}</p></div>` : ''}
    ${apres ? `<div class="card"><h3>${PSY_QUAND[PSY_CAS[apres].n]}</h3><p>Ce qui s’est dit aujourd’hui, et ce qui ne s’est pas dit, change le prochain rendez-vous.</p></div>` : ''}${AIDE_PSY}
    <div class="card small muted"><p>Les histoires et les réponses attendues sont écrites par une IA, sans relecture par un médecin : à vérifier avec tes cours. Tes phrases sont reconnues par mots-clés : une bonne réponse dite autrement peut être manquée.</p><ul>${c.src.map(s => `<li><a href="${SOURCES_PSY[s][1]}" target="_blank" rel="noopener">${esc(SOURCES_PSY[s][0])}</a></li>`).join('')}</ul></div>
    <div class="actions-row">${apres ? `<button class="btn primary big" id="i-suite">🗓️ ${PSY_QUAND[PSY_CAS[apres].n]}</button>` : ''}<button class="btn ${apres ? '' : 'primary '}big" id="i-re">🔁 Refaire</button><button class="btn big" id="home2">🏥 Retour à l'hôpital</button></div></div>`;
  const sortir = () => { psyS = null; sauvePsy(); }, { quoi, mode } = S, $ = id => document.getElementById(id); $('home').onclick = () => { sortir(); renderPsyAccueil(); }; $('home2').onclick = () => { sortir(); renderHome(); }; $('i-re').onclick = () => { sortir(); lancePsy(quoi, mode); }; if ($('i-suite')) $('i-suite').onclick = () => { sortir(); lancePsy(apres, mode); };
  const $vc = $('voir-carriere'); if ($vc) $vc.onclick = () => { sortir(); renderCarriere(); }; window.scrollTo(0, 0);
}
const a1Psy = s => s.charAt(0).toLowerCase() + s.slice(1);
