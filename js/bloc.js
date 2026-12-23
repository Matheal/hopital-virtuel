// Bloc opératoire (interventions : js/bloc-cas.js ; salles en 3D : js/bloc3d.js) : tenue, accueil du patient, check-list en trois temps, désinfection des mains,
// habillage stérile, aide opératoire et prescriptions. Mode Réel : aucune correction avant le bilan. Mode Entraînement : corrigé après chaque réponse.
const Bloc = (() => {
  const MODES = { entrainement: ['🧭', 'Entraînement', 'La correction arrive après chaque réponse, et on te dit où aller ensuite.'], reel: ['🎯', 'Réel', 'Personne ne te corrige. Tes erreurs te sont montrées au bilan.'] };
  const CATS_B = { prep: ['🧼', 'Tenue, mains et habillage'], accueil: ['🧑', 'Accueil du patient'], check: ['✅', 'Check-list'], asepsie: ['🧤', 'Rester stérile'], champ: ['🔎', 'Au champ opératoire'], post: ['📝', 'Après l’opération'] };
  // Étapes dans l'ordre : [clé, lieu, titre, minutes]
  const PHASES = [['tenue', 'vestiaire', 'Se mettre en tenue', 5], ['accueil', 'accueil', 'Accueillir le patient', 8], ['cl1', 'salle', 'Check-list avant l’anesthésie', 15], ['mains', 'auge', 'Se désinfecter les mains', 5], ['habillage', 'salle', 'S’habiller en stérile', 5], ['cl2', 'salle', 'Check-list avant l’incision', 4], ['champ', 'salle', 'Aider pendant l’opération', 50], ['cl3', 'salle', 'Check-list avant la sortie de salle', 5], ['post', 'reveil', 'Prescrire en salle de réveil', 10]];
  const LIEUX = { vestiaire: 'Vestiaire', accueil: 'Accueil des patients', auge: 'Auge de lavage', salle: 'Salle d’opération', reveil: 'Salle de réveil' };
  const TENUE = { pyjama: ['Mettre le pyjama de bloc', 1], sabots: ['Mettre les chaussures réservées au bloc', 1], coiffe: ['Couvrir tous tes cheveux avec la coiffe', 1], masque: ['Mettre un masque chirurgical, nez et bouche couverts', 1], bijoux: ['Enlever montre, bagues et alliance', 1], mains: ['Te frictionner les mains', 1],
    blouse: ['Garder ta blouse de service par-dessus', 0, 'La blouse de service apporte les germes des étages.'], polaire: ['Garder ta polaire, il fait froid', 0, 'Les vêtements personnels restent au vestiaire.'], alliance: ['Garder ton alliance sous le gant', 0, 'Zéro bijou : la peau dessous ne se désinfecte pas, et le gant peut se percer.'] };
  const ORDRE_MAINS = { savon: 'Laver mains et avant-bras au savon doux', rince: 'Rincer, mains plus hautes que les coudes', seche: 'Sécher complètement avec un essuie-mains propre', f1: 'Première friction hydro-alcoolique', f2: 'Seconde friction hydro-alcoolique' };
  const FAUX_MAINS = { rinceF: ['Rincer la solution hydro-alcoolique', 'Elle doit sécher seule, à l’air.'], essuie: ['S’essuyer sur le pyjama', 'Le pyjama n’est pas propre au sens du bloc.'], robinet: ['Refermer le robinet avec la main', 'On utilise le coude, le genou ou une commande automatique.'] };
  const ZONES_MAINS = { paumes: 'Paumes', dos: 'Dos des mains', doigts: 'Entre les doigts', pouces: 'Pouces', ongles: 'Bout des doigts et ongles', poignets: 'Poignets', avant: 'Avant-bras', coudes: 'Coudes' };
  const ORDRE_HAB = { prend: 'Saisir la casaque par sa face interne', manches: 'Enfiler les manches, mains gardées à l’intérieur des poignets', dos: 'Laisser la personne non stérile nouer le dos', gants: 'Enfiler les gants stériles par-dessus les poignets de la casaque', ceinture: 'Passer le carton de la ceinture, tourner, nouer devant' };
  const FAUX_HAB = { masqueF: ['Réajuster ton masque avec les gants stériles', 'Le masque n’est pas stérile : on le règle avant la désinfection des mains.'], dosF: ['Nouer toi-même les liens du dos', 'Le dos n’est pas stérile.'], gantF: ['Attraper le gant par sa face externe, à main nue', 'La face externe doit rester stérile.'] };
  const CORPS = { plastron: ['Plastron, de la taille à la poitrine', 1], bras: ['Avant-bras', 1], gants: ['Gants', 1], epaules: ['Épaules et col', 0], dos: ['Dos', 0], bas: ['Bas de la casaque, sous la taille', 0], masque: ['Masque et coiffe', 0] };

  const NIE = /\b(ne|n|sans|jamais|pas|ni|aucune?|inutile|stop|arret\w*|evite\w*)( \w+){0,4} $/;
  const RE = re => new RegExp('\\b(?:' + re + ')', 'g');
  const dit = (re, n) => RE(re).test(n);
  const ditSansNier = (re, n) => { const r = RE(re); let m; while ((m = r.exec(n))) { if (!NIE.test(n.slice(0, m.index))) return true; if (!m[0]) r.lastIndex++; } return false; };
  const N = t => NLP.normalize(t);

  const idScore = S => `bloc~${S.op}~${S.mode}`, estBloc = id => id.startsWith('bloc~');
  const xp = (id, p) => Math.round(p.best * (id.endsWith('~reel') ? 6 : 4)) + (p.best >= 10 ? 10 * Math.min(10, (p.attempts || 1) - 1) : 0);
  const cas = S => BLOC_CAS[S.op], phase = S => (PHASES[S.ph] || [])[0] || null, fini = S => S.ph >= PHASES.length;
  const melange = l => { const a = l.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const nouveau = (op, mode) => ({ op, mode, ph: 0, i: 0, t: 0, r: [], log: [], faute: 0, m: {} });
  const heure = S => { const m = 8 * 60 + 20 + S.t; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
  const steril = S => S.ph > PHASES.findIndex(p => p[0] === 'mains') && S.ph <= PHASES.findIndex(p => p[0] === 'champ');
  // f : part réussie (0 à 1) ; toi : ce que l'étudiant a fait ; rep : la correction
  const note = (S, cat, t, pts, f, toi, rep) => { const x = { cat, t, pts, f: Math.max(0, Math.min(1, f)), toi, rep }; S.r.push(x); return x; };
  function suite(S) { S.t += PHASES[S.ph][3]; S.ph++; S.i = 0; S.m = {}; }

  // Plus longue suite commune : un ordre presque juste garde une partie des points
  function commun(a, b) { const d = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0)); for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = a[i - 1] === b[j - 1] ? d[i - 1][j - 1] + 1 : Math.max(d[i - 1][j], d[i][j - 1]); return d[a.length][b.length]; }
  const ordre = (choix, bons, faux) => Math.max(0, Math.max(...bons.map(b => commun(choix.filter(x => !faux[x]), b) / b.length)) - 0.2 * choix.filter(x => faux[x]).length);
  const liste = (l, T) => l.map(k => T[k][0].length > 1 ? T[k][0] : T[k]).join(' → ');

  function tenue(S, choix) {
    const bons = Object.keys(TENUE).filter(k => TENUE[k][1]), ok = bons.filter(k => choix.includes(k)), faux = choix.filter(k => !TENUE[k][1]), oublis = bons.filter(k => !choix.includes(k));
    const x = note(S, 'prep', 'Tenue de bloc', 2, ok.length / bons.length - 0.25 * faux.length, choix.map(k => TENUE[k][0]).join(', ') || 'Rien', [oublis.length ? 'Oublié : ' + oublis.map(k => TENUE[k][0].toLowerCase()).join(', ') + '.' : '', ...faux.map(k => TENUE[k][2])].filter(Boolean).join(' ') || 'Tenue complète, sans rien de trop.');
    suite(S); return x;
  }
  // Accueil : questions libres au patient
  function parle(S, texte) {
    const n = N(texte), c = cas(S), l = c.accueil.filter(([, , re]) => dit(re, n)), neufs = l.filter(([id]) => !(S.m.vus || []).includes(id));
    S.m.vus = [...(S.m.vus || []), ...neufs.map(q => q[0])];
    const reps = (neufs.length ? neufs : l).map(q => q[3]); return reps.length ? [...new Set(reps)] : ['Excusez-moi, je n’ai pas compris. Vous pouvez me le demander autrement ?'];
  }
  function finAccueil(S) { const vus = S.m.vus || []; for (const [id, lib, , , cle] of cas(S).accueil) note(S, 'accueil', lib, cle ? 1 : 0.5, vus.includes(id) ? 1 : 0, vus.includes(id) ? 'Fait' : 'Pas demandé', ''); suite(S); }

  // Check-list : on laisse passer, ou on signale un problème en l'expliquant
  function check(S, signale, texte = '') {
    const l = cas(S)[phase(S)], [n, t, , piege, conforme] = l[S.i]; let x;
    if (piege) { const bon = signale && dit(piege[0], N(texte)); x = note(S, 'check', `Point ${n} · ${t}`, 2, !signale ? 0 : bon ? 1 : 0.5, signale ? `Signalé : « ${texte} »` : 'Laissé passer', piege[1]); x.arret = signale; }
    else x = note(S, 'check', `Point ${n} · ${t}`, 0.5, signale ? 0 : 1, signale ? `Signalé : « ${texte} »` : 'Conforme', conforme || 'Tout était conforme.');
    if (++S.i >= l.length) suite(S); return x;
  }

  function mains(S, { suite: choix, z1, z2, sec }) {
    const T = { ...ORDRE_MAINS, ...FAUX_MAINS }, tout = Object.keys(ZONES_MAINS), sans = tout.filter(z => z !== 'coudes'), part = (z, bon) => bon.filter(k => z.includes(k)).length / bon.length - (z.some(k => !bon.includes(k)) ? 0.3 : 0), nz = z => z.map(k => ZONES_MAINS[k].toLowerCase()).join(', ') || 'aucune zone';
    const x = [note(S, 'prep', 'Désinfection des mains : les étapes', 2, ordre(choix, [Object.keys(ORDRE_MAINS)], FAUX_MAINS), liste(choix, T) || 'Rien', `Dans l’ordre : ${Object.values(ORDRE_MAINS).map(s => s.toLowerCase()).join(', ')}.${choix.filter(k => FAUX_MAINS[k]).map(k => ' ' + FAUX_MAINS[k][1]).join('')}`),
      note(S, 'prep', 'Zones de la première friction', 1, part(z1, tout), nz(z1), 'Mains, poignets, avant-bras et coudes compris.'),
      note(S, 'prep', 'Zones de la seconde friction', 1, part(z2, sans), nz(z2), 'Les mêmes zones, mais on s’arrête sous le coude : on ne ramène pas les germes du coude vers les mains.'),
      note(S, 'prep', 'Durée d’une friction', 1, sec >= 45 && sec <= 90 ? 1 : sec > 90 ? 0.5 : sec >= 30 ? 0.3 : 0, `${Math.round(sec)} secondes`, 'Au moins 45 secondes à 1 minute par friction selon le produit, et toujours jusqu’au séchage complet. Suis le protocole de ton bloc.')];
    suite(S); return x;
  }
  function habillage(S, { suite: choix, zones }) {
    const T = { ...ORDRE_HAB, ...FAUX_HAB }, b = Object.keys(ORDRE_HAB), bons = Object.keys(CORPS).filter(k => CORPS[k][1]), faux = zones.filter(k => !CORPS[k][1]);
    const x = [note(S, 'prep', 'Casaque et gants : les étapes', 2, ordre(choix, [b, ['prend', 'manches', 'gants', 'dos', 'ceinture']], FAUX_HAB), liste(choix, T) || 'Rien', `Dans l’ordre : ${Object.values(ORDRE_HAB).map(s => s.toLowerCase()).join(', ')}. Le dos peut se nouer avant ou après les gants.${choix.filter(k => FAUX_HAB[k]).map(k => ' ' + FAUX_HAB[k][1]).join('')}`),
      note(S, 'asepsie', 'Ce qui est stérile sur toi', 2, bons.filter(k => zones.includes(k)).length / bons.length - 0.34 * faux.length, zones.map(k => CORPS[k][0].toLowerCase()).join(', ') || 'Rien', 'Le plastron au-dessus de la taille, les avant-bras et les gants. Épaules, dos, masque et bas de casaque ne le sont pas : garde les mains devant toi, entre la taille et la poitrine.')];
    suite(S); return x;
  }

  function etape(S, rep) {
    const l = cas(S).etapes, e = l[S.i], c = cas(S); let x;
    if (e.k === 'q') { const n = N(rep), ok = e.re.filter(([, re]) => dit(re, n)), non = e.non && ditSansNier(e.non, n.replace(/\bindirecte?/g, '')); x = note(S, e.cat || 'champ', e.t, e.re.length > 1 ? 1.5 : 1, non ? 0 : ok.length / e.re.length, `« ${rep} »`, e.rep); }
    else if (e.k === 'z') x = note(S, 'champ', e.t, 1, rep === e.z ? 1 : 0, c.noms[rep] || 'Rien', e.rep);
    else if (e.k === 'i') x = note(S, 'champ', e.t, 1, rep === e.ok ? 1 : 0, e.choix[rep], e.rep);
    else { const m = e.lots.reduce((a, b) => a + b, 0) - e.table - e.compte, juste = +rep.manque === m, n = N(rep.texte || ''), ferme = ditSansNier('ferm\\w*|sutur\\w*|on continue|compte (est )?bon', n), cherche = dit('recompt\\w*|cherch\\w*|retrouv\\w*|radio\\w*|signal\\w*|previen\\w*|prevenir|dis\\b|dire|(pas|jamais) (\\w+ )?ferm\\w*|manque', n), bon = m ? cherche && !ferme : ferme || dit('bon|ok|complet|rien', n); x = note(S, 'champ', e.t, 2, (juste ? 0.5 : 0) + (bon ? 0.5 : 0), `Il en manque ${rep.manque}. « ${rep.texte} »`, e.rep); }
    if (++S.i >= l.length) suite(S); return x;
  }
  function post(S, texte) {
    const n = N(texte), c = cas(S), l = c.post.map(([lib, re, cle, pq, libre]) => { const ok = (libre ? dit : ditSansNier)(re, n); return note(S, 'post', lib, cle ? 1.5 : 0.5, ok ? 1 : 0, ok ? 'Prescrit' : 'Pas écrit', pq); });
    for (const [re, lib, pq] of c.postErr) if (ditSansNier(re, n)) { const x = note(S, 'post', lib, 1, 0, 'Prescrit à tort', pq); l.push(x); }
    S.ordo = texte; suite(S); return l;
  }
  // Toucher un objet non stérile après la désinfection des mains
  function touche(S, quoi) { if (!steril(S)) return false; S.faute++; if (S.faute <= 2) note(S, 'asepsie', 'Faute d’asepsie', 1, 0, quoi, 'Après la désinfection des mains, on ne touche plus rien de non stérile. On t’a rhabillé·e.'); S.t += 5; return true; }

  function bilan(S) {
    const cats = {}; let a = 0, b = 0; for (const x of S.r) { const c = cats[x.cat] = cats[x.cat] || { a: 0, b: 0, l: [] }; c.a += x.f * x.pts; c.b += x.pts; c.l.push(x); a += x.f * x.pts; b += x.pts; }
    return { cats, total: b ? Math.round(200 * a / b) / 10 : 0 };
  }
  return { MODES, CATS: CATS_B, PHASES, LIEUX, TENUE, ORDRE_MAINS, FAUX_MAINS, ZONES_MAINS, ORDRE_HAB, FAUX_HAB, CORPS, idScore, estBloc, xp, cas, phase, fini, nouveau, heure, steril, melange, tenue, parle, finAccueil, check, mains, habillage, etape, post, touche, bilan, suite };
})();

// ───────── Dessins du champ opératoire : schémas, sans légende tant que l'opération dure ─────────
const DESSINS_BLOC = (() => {
  const g = (z, d) => `<g data-z="${z}" tabindex="0" role="button">${d}</g>`;
  return {
    coelio: () => `<svg viewBox="0 0 400 280"><defs><radialGradient id="bl-foie" cx=".4" cy=".2" r=".9"><stop offset="0" stop-color="#b5614c"/><stop offset="1" stop-color="#7a3328"/></radialGradient><radialGradient id="bl-ves" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#b9d68a"/><stop offset="1" stop-color="#5f8a45"/></radialGradient><clipPath id="bl-rond"><circle cx="200" cy="140" r="136"/></clipPath></defs>
      <rect width="400" height="280" fill="#07090a"/><g clip-path="url(#bl-rond)"><rect width="400" height="280" fill="#d79a84"/><path d="M60 200q80-30 150 0t150-10v90H60z" fill="#e2b58e"/>
      ${g('foie', '<path d="M50 0h310v92q-40 34-92 26-30-8-58 6-70 30-160-8z" fill="url(#bl-foie)"/><path d="M100 30q60 24 130 6M250 60q40 10 80-8" stroke="#d58a72" stroke-width="3" fill="none" opacity=".5"/>')}
      ${g('duod', '<path d="M150 270q10-46 70-42 70 4 86 44z" fill="#e8a08c"/><path d="M180 262q8-22 40-22M240 240q26 6 36 24" stroke="#c67c69" stroke-width="3" fill="none"/>')}
      ${g('cbp', '<path d="M268 96q-6 44 0 74t-14 74" stroke="#7d9a4a" stroke-width="15" fill="none" stroke-linecap="round"/><path d="M265 100q-6 44 0 72" stroke="#a9c274" stroke-width="4" fill="none"/>')}
      ${g('artere', '<path d="M300 92q-30 34-66 32-26-2-44-12" stroke="#c8202a" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M300 92q-30 34-66 32" stroke="#f07a76" stroke-width="2" fill="none"/>')}
      ${g('canal', '<path d="M178 150q30 24 50 18t40 12" stroke="#7fa552" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M180 148q30 24 50 18t36 10" stroke="#c3da97" stroke-width="3" fill="none"/>')}
      ${g('vesicule', '<path d="M92 58q34-30 66 6 26 32 30 66-2 28-26 24-30-8-56-36-32-36-14-60z" fill="url(#bl-ves)"/><path d="M104 66q18-12 34 6" stroke="#e4f0c8" stroke-width="5" fill="none" stroke-linecap="round" opacity=".8"/>')}
      <path d="M20 10l78 52M14 20l78 50" stroke="#aeb9bd" stroke-width="7"/><path d="M96 58l12 2-6 10z" fill="#7f8b90"/><path d="M392 236l-90-54" stroke="#aeb9bd" stroke-width="9"/><path d="M306 176l-24-6 16 18z" fill="#7f8b90"/></g></svg>`,
    aine: () => `<svg viewBox="0 0 400 280"><rect width="400" height="280" fill="#f3e3d3"/><path d="M0 0h400v70q-110 40-190 96T60 280H0z" fill="#e6b79c"/><path d="M40 20l220 130M20 60l190 112M100 10l200 118M170 6l150 90" stroke="#d39f83" stroke-width="3" opacity=".7"/>
      <path d="M26 250q-20-90 14-150 14-24 40-18 14 8 8 26-10 40 40 90 40 34 60 60 20 26-10 26-60 6-152-34z" fill="#efe6d2" stroke="#c9bb9c" stroke-width="3"/><path d="M300 236q10-24 40-22h60v60h-70q-30-6-30-38z" fill="#efe6d2" stroke="#c9bb9c" stroke-width="3"/>
      ${g('fem', '<path d="M178 192q14 40 6 88" stroke="#c8202a" stroke-width="14" fill="none"/><path d="M200 202q12 36 4 78" stroke="#3c62b4" stroke-width="15" fill="none"/>')}
      ${g('lig', '<path d="M86 96Q190 200 306 226" stroke="#fbf6ea" stroke-width="13" fill="none"/><path d="M86 96Q190 200 306 226" stroke="#cdbf9f" stroke-width="2" fill="none"/>')}
      ${g('epig', '<path d="M196 176q6-60 66-150" stroke="#c8202a" stroke-width="6" fill="none"/><path d="M204 178q8-60 66-148" stroke="#3c62b4" stroke-width="5" fill="none"/>')}
      ${g('cordon', '<ellipse cx="158" cy="122" rx="17" ry="12" fill="#5b2d26"/><path d="M160 122q50 26 90 46t70 42" stroke="#dc9a62" stroke-width="19" fill="none" stroke-linecap="round"/><path d="M164 118q50 26 90 46t64 38M160 128q50 26 90 46t62 36" stroke="#b46c3f" stroke-width="2" fill="none"/>')}
      ${g('eias', '<circle cx="76" cy="92" r="17" fill="#f8f1df" stroke="#b9a988" stroke-width="3"/>')}
      ${g('pubis', '<circle cx="314" cy="232" r="15" fill="#f8f1df" stroke="#b9a988" stroke-width="3"/>')}
      <text x="14" y="272" font-size="12" fill="#6b5847" font-family="inherit">Dehors</text><text x="386" y="272" font-size="12" text-anchor="end" fill="#6b5847" font-family="inherit">Dedans</text></svg>`,
    hanche: () => `<svg viewBox="0 0 400 280"><defs><linearGradient id="bl-os" x1="0" x2="1"><stop offset="0" stop-color="#e9eef0"/><stop offset=".5" stop-color="#aab6bb"/><stop offset="1" stop-color="#eef2f3"/></linearGradient></defs><rect width="400" height="280" fill="#0a0e10"/><path d="M0 0h400v280H0z" fill="#26313a" opacity=".55"/><path d="M250 0q110 60 110 280h40V0z" fill="#0a0e10" opacity=".75"/>
      <path d="M0 40q60-50 130-26 40 16 46 44-4 26-30 36-40 12-46 40 0 40 30 60-20 36-60 30-50-14-70-60z" fill="#b8c3c8" opacity=".85"/><ellipse cx="72" cy="188" rx="26" ry="22" fill="#1b242b"/>
      ${g('cotyle', '<path d="M176 52q-60 10-62 62 4 40 40 52" stroke="#f4f8f9" stroke-width="15" fill="none" stroke-linecap="round"/>')}
      ${g('tete', '<circle cx="168" cy="112" r="38" fill="#cfd8dc" stroke="#eef3f4" stroke-width="3"/>')}
      ${g('dia', '<path d="M232 176q30-4 50-10 8 50 2 114h-46q4-60-6-104z" fill="url(#bl-os)"/><path d="M250 182q8 50 6 98M266 178q8 50 6 102" stroke="#5c6a72" stroke-width="5" opacity=".6"/>')}
      <path d="M214 96l42-30 28 40-6 66-46 10-10-40z" fill="#c4ced2"/>
      ${g('grand', '<path d="M250 64q20-22 40-4 14 22 6 60-6 18-20 10-24-30-26-66z" fill="#e6ecee" stroke="#f6fafb" stroke-width="2"/>')}
      ${g('petit', '<path d="M234 168q-24 0-20 20 6 14 24 12z" fill="#dfe7ea" stroke="#f6fafb" stroke-width="2"/>')}
      ${g('trait', '<path d="M200 76l10 14-8 12 14 12-6 14 12 14-4 14" stroke="transparent" stroke-width="26" fill="none"/><path d="M200 76l10 14-8 12 14 12-6 14 12 14-4 14" stroke="#05080a" stroke-width="7" fill="none" stroke-linejoin="round"/>')}
      <text x="386" y="26" font-size="16" text-anchor="end" fill="#e8eef0" font-family="inherit">G</text></svg>`,
  };
})();

// ───────── Écrans ─────────
let bloc = null, b3d = null, poseB = {}, blocDe = null; // bloc : intervention en cours, relue au démarrage (app.js)
function chargeBloc() { const b = store.get('bloc', null); bloc = b && BLOC_CAS[b.op] && Array.isArray(b.r) ? b : null; }
const sauveBloc = () => store.set('bloc', bloc);
const blocEn3d = v => { if (v !== undefined) store.set('bloc3d', v); return store.get('bloc3d', true); };
const nomPatB = S => { const p = Bloc.cas(S).patient; return (p.sex === 'F' ? 'Mme ' : 'M. ') + p.name.split(' ').slice(1).join(' '); };

function renderBlocAccueil() {
  stopStation(); if (bloc && Bloc.fini(bloc)) return renderBilanBloc(); if (bloc) return renderBloc();
  const m = (op, mode) => { const p = progress[`bloc~${op}~${mode}`]; return p ? `${p.best.toFixed(1).replace('.', ',')}/20` : ''; }; let mode = store.get('blocMode', 'entrainement');
  $app.innerHTML = `<div class="debrief garde bloc"><button class="btn ghost" id="home">← Retour à l'hôpital</button>
    <section class="g-hero b-hero"><h2>😷 Bloc opératoire</h2><p>Tu es l’externe de la salle 1. Du vestiaire à la salle de réveil, tu accompagnes un patient et tu aides à l’opérer.</p></section>
    <div class="b-modes" role="group" aria-label="Mode">${Object.entries(Bloc.MODES).map(([k, [ic, t, d]]) => `<button class="card" data-mode="${k}"><b>${ic} ${t}</b><small>${d}</small></button>`).join('')}</div>
    <div class="g-choix">${Object.entries(BLOC_CAS).map(([op, c]) => `<button class="card g-type" data-op="${op}"><span>${c.ic}</span><b>${c.t}</b><span class="g-dur">${c.patient.age} ans · ${c.duree}</span><small>${esc(c.motif)}</small><small>${m(op, 'entrainement') || m(op, 'reel') ? `Meilleure note : ${[m(op, 'entrainement') && 'entraînement ' + m(op, 'entrainement'), m(op, 'reel') && 'réel ' + m(op, 'reel')].filter(Boolean).join(', ')}` : 'Pas encore faite'}</small></button>`).join('')}</div>
    <div class="card"><h3>Comment ça marche</h3><ul><li>Tu te déplaces dans le bloc en 3D. Le bouton « Liste » permet de jouer sans la 3D.</li><li>Écoute bien la check-list : l’équipe peut se tromper, et c’est à toi de le dire.</li><li>Une fois tes mains désinfectées, ne touche plus rien de non stérile.</li><li>Tu réponds avec tes mots. Tu peux faire une pause quand tu veux, tout est enregistré.</li></ul>
      <p class="small muted">Les gestes de la main s’apprennent sur le terrain, avec un senior. Contenu écrit par une IA d’après la HAS et la SFAR, sans relecture par un médecin : vérifie avec tes cours et le protocole de ton bloc.</p></div></div>`;
  document.getElementById('home').onclick = () => renderHome();
  const ui = () => $app.querySelectorAll('[data-mode]').forEach(b => { b.classList.toggle('on', b.dataset.mode === mode); b.setAttribute('aria-pressed', b.dataset.mode === mode); }); ui();
  $app.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { mode = b.dataset.mode; store.set('blocMode', mode); ui(); });
  $app.querySelectorAll('[data-op]').forEach(b => b.onclick = () => { bloc = Bloc.nouveau(b.dataset.op, mode); bloc.jours0 = joursJoues(); bloc.avant = progress[Bloc.idScore(bloc)] || null; sauveBloc(); renderBloc([`😷 ${BLOC_CAS[bloc.op].chir} t’attend en salle 1 pour ${nomPatB(bloc)}. Commence par le vestiaire.`]); });
  window.scrollTo(0, 0);
}

const objectifB = S => { const p = Bloc.PHASES[S.ph]; return p ? `${p[2]} · ${Bloc.LIEUX[p[1]]}` : ''; };
// Aller à un endroit : l'étape s'ouvre si c'est le moment, sinon quelqu'un répond
function lieuB(id, dire) {
  const S = bloc, p = Bloc.PHASES[S.ph]; if (!p) return finB();
  if (p[1] === id) return etapeB();
  const c = Bloc.cas(S), aide = S.mode === 'entrainement' ? ` Prochaine étape : ${p[2].toLowerCase()} (${Bloc.LIEUX[p[1]].toLowerCase()}).` : '';
  const M = { vestiaire: 'Tu es déjà en tenue.', accueil: S.ph < 1 ? 'Brancardier : « Pas en tenue de ville ici, passe au vestiaire. »' : `${nomPatB(S)} n’est plus à l’accueil.`, auge: S.ph < 1 ? 'Aide-soignant·e : « Change-toi d’abord. »' : S.ph < 3 ? 'Infirmier·e de bloc : « Trop tôt : la patiente ou le patient n’est pas encore endormi. »' : 'C’est déjà fait.', salle: S.ph < 1 ? 'Infirmier·e de bloc : « Personne n’entre en salle en tenue de ville. »' : S.ph === 1 ? `${c.chir} : « Va d’abord voir ${nomPatB(S)} à l’accueil des patients. »` : S.ph === 3 ? `${c.chir} : « Va te désinfecter les mains, on commence bientôt. »` : 'La salle est en cours de nettoyage.', reveil: `La place de ${nomPatB(S)} est encore vide.` };
  dire([M[id] + aide]);
}
function renderBloc(infos = []) { stopStation(); if (!bloc) return renderBlocAccueil(); if (Bloc.fini(bloc)) return renderBilanBloc(); if (!(blocEn3d() && renderBloc3d(infos))) renderBlocListe(infos); }

function renderBlocListe(infos = []) {
  const S = bloc, c = Bloc.cas(S), dire = l => renderBlocListe(l);
  $app.innerHTML = `<div class="debrief garde bloc"><div class="g-haut"><button class="btn ghost" id="home">← Pause</button><b class="g-heure">😷 ${Bloc.heure(S)}</b><button class="btn ghost" id="b-stop">Abandonner</button></div><h2>${c.t}</h2>
    ${peut3d() ? '<button class="btn" id="b-3d">🚶 Se déplacer au bloc en 3D</button>' : ''}${infos.length ? `<div class="g-infos" role="status">${infos.map(i => `<p>${i}</p>`).join('')}</div>` : ''}
    <h3>Où vas-tu ?</h3><div class="g-liste">${Object.entries(Bloc.LIEUX).map(([k, t]) => `<button class="card b-lieu" data-lieu="${k}"><b>${{ vestiaire: '🚪', accueil: '🛏️', auge: '🚿', salle: '😷', reveil: '💤' }[k]} ${t}</b></button>`).join('')}</div></div>`;
  document.getElementById('home').onclick = () => renderHome(); if (document.getElementById('b-3d')) document.getElementById('b-3d').onclick = () => { blocEn3d(true); renderBloc(); };
  document.getElementById('b-stop').onclick = () => confirmModal('Abandonner cette intervention ? Elle ne sera pas notée.', 'Abandonner', () => { bloc = null; sauveBloc(); renderBlocAccueil(); });
  $app.querySelectorAll('[data-lieu]').forEach(b => b.onclick = () => lieuB(b.dataset.lieu, dire)); window.scrollTo(0, 0);
}

function renderBloc3d(infos) {
  if (!window.Hopital3D && document.readyState !== 'complete') { addEventListener('load', () => { if (bloc && !current && document.querySelector('.b3d-charge')) renderBloc(infos); }, { once: true }); $app.innerHTML = '<p class="b3d-charge muted">Ouverture du bloc…</p>'; return true; }
  if (!peut3d()) return false;
  const S = bloc, c = Bloc.cas(S), tactile = matchMedia('(pointer: coarse)').matches; if (b3d) { b3d.dispose(); b3d = null; } if (blocDe !== S) { blocDe = S; poseB = {}; }
  $app.innerHTML = `<div class="h3d"><div class="h3d-vue" id="h3d-vue"></div><div class="h3d-haut"><button class="btn" id="home" aria-label="Faire une pause">← Pause</button><b class="g-heure" id="b-heure"></b><span class="h3d-dr"><button class="btn" id="h-son"></button><button class="btn" id="b-liste">📋 Liste</button></span></div>
    <div class="h3d-infos" id="h3d-infos" role="status" hidden></div><div class="b-but" id="b-but" hidden></div><div class="h3d-aide">${tactile ? 'Pouce gauche : marcher. Pouce droit : regarder.' : 'Flèches ou ZQSD : marcher. Glisser : regarder. Maj : courir. <button class="lien" id="h3d-viser">Regarder sans cliquer</button>'}</div></div>`;
  const dire = l => { const $i = document.getElementById('h3d-infos'), $a = document.querySelector('.h3d-aide'); if (!$i || !l.length) return; $a.classList.add('attend'); $i.innerHTML = `${l.map(i => `<p>${i}</p>`).join('')}<button class="btn" id="h3d-ok">Fermer</button>`; $i.hidden = false; document.getElementById('h3d-ok').onclick = () => { $i.hidden = true; $a.classList.remove('attend'); }; };
  const touche = (quoi, neutre) => { if (Bloc.touche(S, quoi)) { sauveBloc(); majB(); dire([`Infirmier·e de bloc : « Stop ! ${quoi} n’est pas stérile. Tu recommences ta désinfection et je te rhabille. »`]); } else dire([neutre]); };
  const sons = Sons3D.creer(store.get('hopital3dSons', settings.sfx));
  b3d = window.Hopital3D.mount(document.getElementById('h3d-vue'), { patients: [], bloc: { ...c, etat: () => ({ ph: S.ph, phase: Bloc.phase(S), heure: Bloc.heure(S) }) }, service: { id: 'bloc', nom: 'Bloc opératoire', etage: '-1', etages: [], equipe: {} }, pose: poseB, sons, pause: () => !$modal.hidden, on: {
    lieu: id => lieuB(id, dire), tel: () => touche('Le téléphone', 'Personne au bout du fil.'), ordi: () => touche('Le clavier', 'Le programme du jour : salle 1, ' + esc(c.t.toLowerCase()) + '.'), poubelle: () => touche('Le chariot', 'Des champs et des compresses de réserve.'),
    sortie: () => renderHome(), lance() { const a = document.querySelector('.h3d-aide'); if (a && tactile) a.hidden = true; }, lent() { dire(['L’image est lente sur cet appareil. Le bouton « Liste » permet de jouer sans la 3D.']); },
  } });
  if (!b3d) return false;
  majB(); dire(infos); document.getElementById('home').onclick = () => renderHome(); document.getElementById('b-liste').onclick = () => { blocEn3d(false); renderBloc(); };
  const $s = document.getElementById('h-son'), ui = () => { const a = sons.actif(); $s.textContent = a ? '🔊' : '🔇'; $s.title = a ? 'Couper les sons' : 'Remettre les sons'; $s.setAttribute('aria-label', $s.title); }; ui(); $s.onclick = () => { const a = !sons.actif(); store.set('hopital3dSons', a); sons.actif(a); ui(); $s.blur(); };
  const $v = document.getElementById('h3d-viser'); if ($v) $v.onclick = () => { $v.blur(); b3d.viser(); };
  window.scrollTo(0, 0); return true;
}
function majB() { const $h = document.getElementById('b-heure'), $b = document.getElementById('b-but'); if ($h) $h.textContent = '😷 ' + Bloc.heure(bloc); if ($b) { $b.hidden = bloc.mode !== 'entrainement'; $b.textContent = '🧭 ' + objectifB(bloc); } if (b3d) b3d.maj(); }
function finB() { closeModal(); cloreBloc(); }

// Fin d'une étape : on revient dans le bloc, à la même place
function sortB(infos) { closeModal(); sauveBloc(); if (Bloc.fini(bloc)) return cloreBloc(); if (document.getElementById('h3d-vue') && b3d) { majB(); const $i = document.getElementById('h3d-infos'); if ($i) { $i.innerHTML = `${infos.map(i => `<p>${i}</p>`).join('')}<button class="btn" id="h3d-ok">Fermer</button>`; $i.hidden = false; document.querySelector('.h3d-aide').classList.add('attend'); document.getElementById('h3d-ok').onclick = () => { $i.hidden = true; document.querySelector('.h3d-aide').classList.remove('attend'); }; } } else renderBloc(infos); }
const APRES_B = { tenue: () => 'Tu es en tenue.', accueil: S => `${nomPatB(S)} part vers la salle 1.`, cl1: S => `${nomPatB(S)} s’endort. ${Bloc.cas(S).chir} : « Va te désinfecter les mains, tu m’aides. »`, mains: () => 'Tes mains sont prêtes. Garde-les devant toi, ne touche plus rien.', habillage: () => 'L’instrumentiste t’a fait une place à la table.', cl2: S => `${Bloc.cas(S).chir} : « C’est bon pour tout le monde ? On incise. »`, champ: () => 'La peau est fermée. L’équipe se réunit une dernière fois.', cl3: S => `${nomPatB(S)} part en salle de réveil.` };

const pageB = (titre, html, o = {}) => { openModal(`<div class="b-page"><div class="b-tete"><h3>${titre}</h3><button class="btn small" id="b-quit" aria-label="Fermer et reprendre plus tard">✕</button></div>${html}</div>`); $modal.querySelector('.modal-card').classList.toggle('wide', !!o.large); document.getElementById('b-quit').onclick = () => { sauveBloc(); if (document.getElementById('h3d-vue')) closeModal(); else { closeModal(); renderBloc(); } }; };
const dossierB = S => { const c = Bloc.cas(S); return `<details class="b-dos"><summary>📄 Dossier et bracelet</summary><p><b>Bracelet :</b> ${esc(c.bracelet)}</p><ul>${c.dossier.map(l => `<li>${esc(l)}</li>`).join('')}</ul>${S.m0 ? `<p><b>Ce que t’a dit ${esc(nomPatB(S))} :</b></p><ul>${S.m0.map(l => `<li>« ${esc(l)} »</li>`).join('')}</ul>` : ''}</details>`; };
const verdictB = x => `<div class="b-ver ${x.f >= 0.99 ? 'ok' : x.f > 0 ? 'mi' : 'non'}"><b>${x.f >= 0.99 ? '✅' : x.f > 0 ? '🟠' : '❌'} ${esc(x.t)}</b>${x.rep ? `<p>${esc(x.rep)}</p>` : ''}</div>`;
// Après une réponse : corrigé en Entraînement, simple « c'est noté » en Réel
function suiteB(l, phase, neutre) {
  const S = bloc, passe = Bloc.phase(S) !== phase; sauveBloc(); const aller = () => (passe ? sortB([APRES_B[phase] ? APRES_B[phase](S) : '']) : etapeB());
  if (S.mode === 'reel' && !neutre) return aller();
  pageB(S.mode === 'reel' ? 'En salle' : 'Correction', `${neutre ? `<p>${neutre}</p>` : ''}${S.mode === 'reel' ? '' : l.map(verdictB).join('')}<div class="row"><button class="btn primary" id="b-ok">Continuer</button></div>`);
  document.getElementById('b-ok').onclick = aller; document.getElementById('b-quit').onclick = aller; document.getElementById('b-ok').focus();
}
const saisieB = (ph, btn = 'Répondre') => `<form id="b-form" class="b-form"><input id="b-txt" type="text" autocomplete="off" placeholder="${ph}" aria-label="${ph}"><button class="btn primary">${btn}</button></form>`;
const surSaisie = fn => { const f = document.getElementById('b-form'), i = document.getElementById('b-txt'); f.onsubmit = e => { e.preventDefault(); const t = i.value.trim(); if (t) fn(t); else i.focus(); }; if (!matchMedia('(pointer: coarse)').matches) i.focus(); };
// Cartes à toucher dans l'ordre
function cartesB(id, cles, T, choix, change) { const $c = document.getElementById(id), dessine = () => { $c.innerHTML = cles.map(k => { const n = choix.indexOf(k), t = Array.isArray(T[k]) ? T[k][0] : T[k]; return `<button type="button" class="b-carte ${n >= 0 ? 'on' : ''}" data-k="${k}" aria-pressed="${n >= 0}"><i>${n >= 0 ? n + 1 : ''}</i>${esc(t)}</button>`; }).join(''); $c.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const n = choix.indexOf(b.dataset.k); if (n >= 0) choix.splice(n, 1); else choix.push(b.dataset.k); dessine(); if (change) change(); }); }; dessine(); }
const pucesB = (id, T, choix) => { const $c = document.getElementById(id); $c.innerHTML = Object.entries(T).map(([k, t]) => `<button type="button" class="chip" data-k="${k}">${esc(Array.isArray(t) ? t[0] : t)}</button>`).join(''); $c.querySelectorAll('[data-k]').forEach(b => { const ui = () => { const a = choix.includes(b.dataset.k); b.classList.toggle('on', a); b.setAttribute('aria-pressed', a); }; ui(); b.onclick = () => { const n = choix.indexOf(b.dataset.k); if (n >= 0) choix.splice(n, 1); else choix.push(b.dataset.k); ui(); }; }); };

function etapeB() {
  const S = bloc, ph = Bloc.phase(S), c = Bloc.cas(S), m = S.m, $ = id => document.getElementById(id); if (!ph) return finB();
  if (ph === 'tenue') {
    m.ordre = m.ordre || Bloc.melange(Object.keys(Bloc.TENUE)); m.ch = m.ch || [];
    pageB('🚪 Vestiaire', `<p>Tu entres au bloc. Que fais-tu avant de passer la porte ?</p><div class="b-puces" id="b-pu"></div><div class="row"><button class="btn primary" id="b-ok">Passer la porte</button></div>`);
    pucesB('b-pu', Object.fromEntries(m.ordre.map(k => [k, Bloc.TENUE[k]])), m.ch); $('b-ok').onclick = () => suiteB([Bloc.tenue(S, m.ch)], ph);
  } else if (ph === 'accueil') {
    m.log = m.log || []; const nom = nomPatB(S);
    pageB(`🛏️ ${esc(nom)}`, `<p class="small muted">${esc(nom)}, ${c.patient.age} ans, attend sur son brancard. Vérifie ce qu’il faut avant l’entrée en salle.</p>${dossierB(S)}<div class="b-log" id="b-log" aria-live="polite">${m.log.map(([q, t]) => `<p class="${q ? 'toi' : ''}">${esc(t)}</p>`).join('')}</div>${saisieB('Pose ta question…', 'Dire')}<div class="row"><button class="btn" id="b-ok">J’ai fini, on l’emmène en salle</button></div>`);
    const $l = $('b-log'); $l.scrollTop = $l.scrollHeight; surSaisie(t => { const r = Bloc.parle(S, t); m.log.push([1, t], ...r.map(x => [0, x])); S.m0 = [...new Set([...(S.m0 || []), ...r.filter(x => !/^Excusez-moi/.test(x))])]; sauveBloc(); etapeB(); });
    $('b-ok').onclick = () => { const n = S.r.length; Bloc.finAccueil(S); suiteB(S.r.slice(n), ph); };
  } else if (ph === 'cl1' || ph === 'cl2' || ph === 'cl3') {
    const l = c[ph], [n, t, d] = l[S.i], T = { cl1: 'Avant l’anesthésie', cl2: 'Avant l’incision', cl3: 'Avant la sortie de salle' }[ph];
    pageB(`✅ Check-list · ${T}`, `<p class="small muted">${S.i + 1} sur ${l.length}. L’équipe lit chaque point à voix haute. Si quelque chose ne va pas, dis-le.</p><div class="b-dit"><b>Point ${n} · ${esc(t)}</b><p>${esc(d)}</p></div>${dossierB(S)}<div id="b-sig" hidden>${saisieB('Qu’est-ce qui ne va pas ?', 'Le dire')}</div><div class="row" id="b-ch"><button class="btn" id="b-sg">✋ Je signale un problème</button><button class="btn primary" id="b-ok">C’est conforme</button></div>`);
    $('b-ok').onclick = () => suiteB([Bloc.check(S, false)], ph);
    $('b-sg').onclick = () => { $('b-sig').hidden = false; $('b-ch').hidden = true; surSaisie(x => { const r = Bloc.check(S, true, x); suiteB([r], ph, r.arret ? 'L’équipe s’arrête, vérifie avec toi et corrige avant de continuer.' : 'L’équipe vérifie avec toi : ce point est bien conforme. On continue.'); }); };
  } else if (ph === 'mains') {
    const T = { ...Bloc.ORDRE_MAINS, ...Bloc.FAUX_MAINS }; m.ordre = m.ordre || Bloc.melange(Object.keys(T)); m.ch = m.ch || []; m.z1 = m.z1 || []; m.z2 = m.z2 || []; let deb = 0, raf = 0; const X = 6; // l'horloge tourne six fois plus vite
    pageB('🚿 Auge de lavage', `<h4>1. Que fais-tu, et dans quel ordre ?</h4><p class="small muted">Touche les étapes dans l’ordre. Certaines n’ont rien à faire ici.</p><div class="b-cartes" id="b-ca"></div><h4>2. Première friction : quelles zones ?</h4><div class="b-puces" id="b-z1"></div><h4>3. Seconde friction : quelles zones ?</h4><div class="b-puces" id="b-z2"></div>
      <h4>4. Combien de temps dure une friction ?</h4><div class="b-hor"><svg viewBox="-60 -60 120 120" width="120" height="120" aria-hidden="true"><circle r="56" fill="#fff" stroke="#33505a" stroke-width="5"/>${Array.from({ length: 12 }, (_, i) => `<path d="M0-50v8" stroke="#33505a" stroke-width="3" transform="rotate(${i * 30})"/>`).join('')}<path id="b-tr" d="M0 10V-44" stroke="#e2483d" stroke-width="3" stroke-linecap="round"/><circle r="4" fill="#e2483d"/></svg><div><b id="b-sec">${m.sec ? Math.round(m.sec) + ' s' : '0 s'}</b><p class="small muted">L’horloge va six fois plus vite que la vraie.</p><button class="btn" id="b-go">Commencer à frictionner</button></div></div><div class="row"><button class="btn primary" id="b-ok" ${m.sec ? '' : 'disabled'}>J’entre en salle</button></div>`, { large: true });
    cartesB('b-ca', m.ordre, T, m.ch); pucesB('b-z1', Bloc.ZONES_MAINS, m.z1); pucesB('b-z2', Bloc.ZONES_MAINS, m.z2);
    const bat = () => { if (!deb || !$('b-sec')) return; m.sec = (performance.now() - deb) / 1000 * X; $('b-sec').textContent = Math.round(m.sec) + ' s'; $('b-tr').setAttribute('transform', `rotate(${m.sec * 6})`); raf = requestAnimationFrame(bat); };
    $('b-go').onclick = () => { if (deb) { bat(); deb = 0; cancelAnimationFrame(raf); $('b-go').textContent = 'Recommencer'; $('b-ok').disabled = false; } else { deb = performance.now(); $('b-ok').disabled = true; $('b-go').textContent = 'Arrêter, c’est assez'; bat(); } };
    $('b-ok').onclick = () => suiteB(Bloc.mains(S, { suite: m.ch, z1: m.z1, z2: m.z2, sec: m.sec || 0 }), ph);
  } else if (ph === 'habillage') {
    const T = { ...Bloc.ORDRE_HAB, ...Bloc.FAUX_HAB }; m.ordre = m.ordre || Bloc.melange(Object.keys(T)); m.ch = m.ch || []; m.z = m.z || []; m.oz = m.oz || Bloc.melange(Object.keys(Bloc.CORPS));
    pageB('🧤 S’habiller en stérile', `<h4>1. Dans quel ordre t’habilles-tu ?</h4><p class="small muted">Touche les étapes dans l’ordre. Certaines n’ont rien à faire ici.</p><div class="b-cartes" id="b-ca"></div><h4>2. Une fois habillé·e, qu’est-ce qui est stérile sur toi ?</h4><div class="b-puces" id="b-z"></div><div class="row"><button class="btn primary" id="b-ok">Rejoindre la table</button></div>`, { large: true });
    cartesB('b-ca', m.ordre, T, m.ch); pucesB('b-z', Object.fromEntries(m.oz.map(k => [k, Bloc.CORPS[k]])), m.z); $('b-ok').onclick = () => suiteB(Bloc.habillage(S, { suite: m.ch, zones: m.z }), ph);
  } else if (ph === 'champ') {
    const e = c.etapes[S.i], fait = x => suiteB([Bloc.etape(S, x)], ph), tete = `<p class="small muted">${S.i + 1} sur ${c.etapes.length} · ${esc(c.t)}</p>`;
    const dit = e.dit ? `<div class="b-dit"><b>${esc(e.qui)}</b><p>« ${esc(e.dit)} »</p></div>` : '', dessin = `<div class="b-champ ${e.k === 'z' ? 'actif' : ''}" id="b-champ">${DESSINS_BLOC[c.champ]()}</div>`;
    if (e.k === 'c') {
      pageB('🔢 Compte des compresses', `${tete}<p>L’instrumentiste compte avant de fermer.</p><table class="b-compte"><tr><td>Sorties depuis le début</td><td>${e.lots.join(' + ')}</td></tr><tr><td>Sur la table et dans le champ</td><td>${e.table}</td></tr><tr><td>Usagées, dans les sacs de compte</td><td>${e.compte}</td></tr></table><form id="b-form" class="b-form b-col"><label>Combien en manque-t-il ? <input id="b-nb" type="number" min="0" max="30" inputmode="numeric" required></label><input id="b-txt" type="text" autocomplete="off" placeholder="Que fais-tu maintenant ?" aria-label="Que fais-tu maintenant ?"><button class="btn primary">Le dire</button></form>`);
      document.getElementById('b-form').onsubmit = ev => { ev.preventDefault(); const t = $('b-txt').value.trim(); if (!t) return $('b-txt').focus(); fait({ manque: $('b-nb').value, texte: t }); };
    } else if (e.k === 'i') {
      m.ordre = m.ordreI === S.i ? m.ordre : Bloc.melange(Object.keys(e.choix)); m.ordreI = S.i; pageB('😷 Au champ opératoire', `${tete}${dit}<div class="b-cartes">${m.ordre.map(k => `<button type="button" class="b-carte" data-i="${k}">${esc(e.choix[k])}</button>`).join('')}</div>`); $mbody.querySelectorAll('[data-i]').forEach(b => b.onclick = () => fait(b.dataset.i));
    } else {
      pageB('😷 Au champ opératoire', `${tete}<div class="b-duo">${dessin}<div>${dit}${e.k === 'q' ? saisieB('Ta réponse…') : '<p class="small muted">Touche la structure sur l’image.</p>'}</div></div>`, { large: true });
      if (e.k === 'q') { $mbody.querySelectorAll('[data-z]').forEach(z => { z.removeAttribute('tabindex'); z.removeAttribute('role'); }); surSaisie(fait); }
      else $mbody.querySelectorAll('[data-z]').forEach((z, i) => { z.setAttribute('aria-label', 'Structure ' + (i + 1)); z.onclick = () => fait(z.dataset.z); z.onkeydown = ev => { if (ev.key === 'Enter') fait(z.dataset.z); }; });
    }
  } else if (ph === 'post') {
    pageB('💤 Salle de réveil', `<p>${esc(nomPatB(S))} se réveille. ${esc(c.chir)} : « Écris-moi tes prescriptions et la surveillance, je relis. »</p>${dossierB(S)}<textarea id="b-ordo" rows="8" placeholder="Une ligne par prescription ou par consigne…" aria-label="Prescriptions">${esc(m.ordo || '')}</textarea><div class="row"><button class="btn primary" id="b-ok">Signer et finir</button></div>`, { large: true });
    $('b-ordo').oninput = () => { m.ordo = $('b-ordo').value; sauveBloc(); }; $('b-ok').onclick = () => { if (!$('b-ordo').value.trim()) return $('b-ordo').focus(); Bloc.post(S, $('b-ordo').value); sortB([]); };
  }
}

function cloreBloc() {
  if (!bloc.clos) {
    bloc.clos = true; const s = Bloc.bilan(bloc), k = Bloc.idScore(bloc), a = progress[k] || { best: 0, attempts: 0 }; progress[k] = { best: Math.max(a.best, s.total), attempts: a.attempts + 1, last: s.total, date: Date.now() }; store.set('progress', progress); sauveBloc();
    if (Cloud.loggedIn) Cloud.saveResult(k, progress[k], null).catch(e => toast('Note gardée sur l’appareil mais pas envoyée en ligne (' + e.message + ').'));
  }
  renderBilanBloc();
}
function renderBilanBloc() {
  stopStation(); if (!bloc.clos) return cloreBloc(); const S = bloc, c = Bloc.cas(S), b = Bloc.bilan(S), n = x => x.toFixed(1).replace('.', ','), k = Bloc.idScore(S), avant = { ...progress }; if (S.avant) avant[k] = S.avant; else delete avant[k];
  const mot = b.total >= 16 ? 'Le bloc te redemande 👏' : b.total >= 12 ? 'Bonne matinée' : b.total >= 10 ? 'Matinée difficile' : 'À refaire';
  $app.innerHTML = `<div class="debrief garde bloc"><button class="btn ghost" id="home">← Retour à l'hôpital</button>
    <div class="card"><div class="score-hero"><div class="score-ring" style="--p:${Math.round(b.total * 5)};--sc:${b.total >= 14 ? 'var(--green)' : b.total >= 10 ? 'var(--amber)' : 'var(--red)'}"><div><b>${b.total.toFixed(1)}</b><span>/ 20</span></div></div><div><div class="small muted">😷 ${esc(c.t)} · ${Bloc.MODES[S.mode][1]}</div><div class="verdict">${mot}</div></div></div>
      <div class="bars">${Object.entries(Bloc.CATS).filter(([q]) => b.cats[q]).map(([q, [, t]]) => { const x = b.cats[q], v = 20 * x.a / x.b; return `<div class="bar-row"><span>${t}</span><div class="bar"><i style="width:${v * 5}%"></i></div><span class="pts">${n(v)}/20</span></div>`; }).join('')}</div></div>
    ${carteGains(Carriere.etat(avant, S.jours0 || []), maCarriere())}
    ${Object.entries(Bloc.CATS).filter(([q]) => b.cats[q]).map(([q, [ic, t]]) => `<details class="card b-bil" ${b.cats[q].l.some(x => x.f < 0.99) ? 'open' : ''}><summary><h3>${ic} ${t}</h3></summary>${b.cats[q].l.map(x => `<div class="b-ver ${x.f >= 0.99 ? 'ok' : x.f > 0 ? 'mi' : 'non'}"><b>${x.f >= 0.99 ? '✅' : x.f > 0 ? '🟠' : '❌'} ${esc(x.t)}</b><p class="small muted">Toi : ${esc(x.toi)}</p>${x.rep ? `<p>${esc(x.rep)}</p>` : ''}</div>`).join('')}</details>`).join('')}
    <div class="card"><h3>🔎 Le dessin, avec sa légende</h3><div class="b-champ">${DESSINS_BLOC[c.champ]()}</div><p class="small muted">Touche une structure pour lire son nom.</p><p id="b-leg" role="status"><b>&nbsp;</b></p></div>
    <div class="card small muted"><p>Contenu écrit par une IA d’après ces documents, sans relecture par un médecin. L’anatomie, les réponses attendues et les prescriptions sont à vérifier avec tes cours.</p><ul>${c.sources.map(s => `<li><a href="${SOURCES_BLOC[s][1]}" target="_blank" rel="noopener">${SOURCES_BLOC[s][0]}</a></li>`).join('')}</ul></div>
    <div class="actions-row"><button class="btn primary big" id="b-new">😷 Autre intervention</button><button class="btn big" id="home2">🏥 Retour à l'hôpital</button></div></div>`;
  const sortir = () => { bloc = null; sauveBloc(); }; document.getElementById('home').onclick = document.getElementById('home2').onclick = () => { sortir(); renderHome(); }; document.getElementById('b-new').onclick = () => { sortir(); renderBlocAccueil(); };
  const $vc = document.getElementById('voir-carriere'); if ($vc) $vc.onclick = () => { sortir(); renderCarriere(); };
  $app.querySelectorAll('[data-z]').forEach(z => { z.setAttribute('aria-label', c.noms[z.dataset.z]); const f = () => { document.getElementById('b-leg').innerHTML = `<b>${esc(c.noms[z.dataset.z])}</b>`; }; z.onclick = f; z.onfocus = f; }); window.scrollTo(0, 0);
}
