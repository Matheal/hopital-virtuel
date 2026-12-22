// Stations jouables en chambre 3D. Une station absente d'ici garde l'affichage classique.
// coeur : intensité du souffle selon le foyer (0 à 1) ; poumons : bruit par défaut (types de souffles et de bruits : js/auscult.js) ; pa : tension par bras ;
// pouls : force du pouls par bras (0 à 1) ; barre : chute du bras (0 = tient, 1 = tombe) ;
// percu : ce qu'on ressent, SANS conclure ; constats : ce que l'étudiant doit en dire lui-même (voir plus bas).
const FOYERS = { aortique: 'aortique', pulmonaire: 'pulmonaire', tricuspide: 'tricuspide', mitral: 'mitral' };
const CHAMPS = { sommetD: 'sommet droit', sommetG: 'sommet gauche', moyenD: 'champ moyen droit', moyenG: 'champ moyen gauche', baseD: 'base droite', baseG: 'base gauche' };

// Gestes qui se font vraiment au stéthoscope : écrire « j'ausculte » met seulement l'outil en main.
const ROOM_GATES = {
  ex_ac: { total: 4, noms: FOYERS, mot: 'foyers', msg: '🩺 Stéthoscope en main : à toi de le poser.' },
  ex_ap: { total: 6, noms: CHAMPS, mot: 'champs pulmonaires', msg: '🩺 Stéthoscope en main : à toi de le poser.' },
};

// Sensations brutes chez quelqu'un dont l'examen est normal (une station peut les remplacer avec `percu`).
const PERCU = {
  ex_inspection: 'Tu l’observes de la tête aux pieds. À toi de décrire ce que tu vois.',
  ex_abdo: 'Le ventre s’enfonce sous ta main dans les quatre quadrants. Il ne grimace pas davantage quand tu appuies ou relâches.',
  ex_mollets: 'Les deux mollets ballottent sous ta main. Il ne réagit pas quand tu appuies, et ton doigt ne laisse pas de marque.',
  ex_lombaires: 'Tu percutes les deux fosses lombaires : il ne sursaute pas.',
  ex_neuro: 'Bras tendus devant lui : regarde-les. Il serre tes deux mains aussi fort l’une que l’autre, pousse avec les deux pieds, et dit sentir ton doigt partout où tu le touches.',
  ex_glasgow: 'Il a les yeux ouverts, te dit son nom, où il est et la date, et serre ta main quand tu le lui demandes.',
  ex_pupilles: 'Tu passes la lampe d’un œil à l’autre : regarde ses pupilles.',
  ex_orl: 'Il ouvre la bouche : le fond de la gorge est rose, sans dépôt.',
  ex_jugulaires: 'Buste relevé, tu regardes son cou, puis tu appuies sur le foie : aucune veine ne ressort.',
  ex_ganglions: 'Tu palpes le cou, les aisselles et les aines : rien ne roule sous tes doigts.',
  ex_meninge: 'Tu fléchis sa nuque : le menton touche le sternum, sans résistance.',
  ex_cutane: 'Tu regardes toute la peau, dos compris : aucune tache ni bouton.',
  ex_hydratation: 'Tu pinces la peau : le pli s’efface tout de suite. La langue est humide.',
  ex_rachis: 'Tu appuies sur chaque vertèbre : il ne réagit pas.',
  ex_membre: 'Tu mobilises les membres : tout bouge librement, il ne grimace pas davantage.',
};

// ───────── Ce que l'étudiant conclut ─────────
// Un constat = { sujet, attendu, juge(n) } ; n = phrase simplifiée (minuscules, sans accents ni ponctuation).
// juge renvoie null (la phrase ne conclut rien là-dessus) ou { note: 1 | 0.5 | 0, pourquoi }.
const Constat = (() => {
  const W = s => new RegExp('\\b(' + s + ')', '');
  const vrai = { note: 1 }, demi = pourquoi => ({ note: 0.5, pourquoi }), faux = pourquoi => ({ note: 0, pourquoi });
  // « pas de souffle systolique » : la partie niée ne compte pas comme un souffle entendu
  const NEG = /\b(pas|sans|aucun|aucune|absence|ni)( de| d| du)?( bruits? surajoutes?,?)?( souffles?)( (systolique|diastolique|audible|cardiaque))*/g;
  const NORMAL = '(normale?s?|normaux|sans particularite|sans anomalie|ras|rien a signaler|rien d anormal|pas d anomalie|aucune anomalie|sp)\\b';
  const EXPLIQUE = 'Le souffle d’insuffisance aortique est diastolique : la valve fuit quand le ventricule gauche se remplit, juste après B2.';

  // Côté le plus proche d'un mot « faible » (« pouls gauche diminué », « plus basse à gauche »)
  function cote(n, mots) {
    const t = n.split(' '), i = t.findIndex(w => mots.test(w)); if (i < 0) return null;
    let best = null; t.forEach((w, j) => { const c = /^droite?$/.test(w) ? 'D' : /^gauche$/.test(w) ? 'G' : null; if (c && (!best || Math.abs(j - i) < best.d)) best = { c, d: Math.abs(j - i) }; });
    return best && best.c;
  }
  // ── Fabriques de constats ──
  // Retire les signes niés (« pas de galop ni de souffle ») : renvoie [phrase restante, y avait-il une négation ?]
  const PETIT = '(signes?|bruits?|notion|autre|franche?|nette?|reelle?|evidente?|surajoutes?|audible|vrai|clinique)';
  function sansNies(n, mots) {
    const r = n.replace(new RegExp(`\\b(pas|sans|aucune?|absence|ni|jamais)( (de|d|du|des|la|le|l))?( ${PETIT})*( (de|d))? (${mots})(( (ni|et|ou))( (de|d))?( ${PETIT})* (${mots}))*`, 'g'), ' ');
    return [r, r !== n];
  }
  const a = (re, n) => new RegExp('\\b(' + re + ')').test(n);
  // Anomalie à trouver. sujet : de quoi parle la phrase ; mots : le signe ; plus : [mots, ce qui manque] précisions exigées ;
  // exige : le sujet doit être nommé ; contre : [mots, pourquoi] = faux ; autres : signes absents ici ; partiel : [mots, pourquoi] = à moitié juste
  const signe = ({ nom, attendu, sujet, mots, exige = false, plus = [], contre = [], autres = '', partiel = [] }) => ({
    nom, attendu,
    juge(n) {
      if (!a(sujet, n) && (exige || !a(mots, n))) return null;
      const [r, nie] = sansNies(n, mots + (autres ? '|' + autres : ''));
      for (const [re, pq] of contre) if (a(re, r) && (a(mots, r) || !/^(gauche|droite|deux|bilatera)/.test(re))) return faux(pq); // un côté seul ne dit rien sans le signe
      const autre = autres && a(autres, r);
      if (a(mots, r)) { const m = plus.find(([re]) => !a(re, r)); return autre ? demi('Une partie est juste, mais tu as ajouté un signe qui n’y était pas.') : m ? demi(m[1]) : vrai; }
      if (autre) return faux('Ce n’était pas ce signe-là.');
      for (const [re, pq] of partiel) if (a(re, r)) return demi(pq);
      return a(sujet, n) && (nie || a(NORMAL, n)) ? faux('Il y avait une anomalie.') : null;
    },
  });
  // Examen normal à affirmer. ok : mots qui suffisent (« symétriques », « réguliers »)
  const rien = ({ nom, attendu, sujet, anomalies, ok = '' }) => ({
    nom, attendu,
    juge(n) {
      if (!a(sujet, n)) return null;
      const [r, nie] = sansNies(n, anomalies);
      return a(anomalies, r) ? faux('Cet examen était normal.') : nie || a(NORMAL, n) || (ok && a(ok, n)) ? vrai : null;
    },
  });
  const COEUR = 'coeur|cardiaques?|b1|b2|b3|b4|galop|souffles?(?! tubaire)|frottement', POUMON = 'poumons?|pulmonaires?|murmure|mv|crepitants?|sibilants?|sifflements?|wheezing|ronchis?|rales?|champs|souffle tubaire|bases? (droite|gauche)|bruits? respiratoires?';
  const INSPECTION = 'inspection|aspect|peau|genoux|marbr\\w*|sueurs?|cyanos\\w*|tirage|polypn\\w*|tachypn\\w*|detresse|lutte|trachee|thorax';
  const JUG = 'jugulaires?|turgescen\\w*|reflux hepato|rhj|veines? du cou', DEUX = 'bilatera\\w*|deux|diffus\\w*|partout|sommets?|toute?s?|chevilles|jambes|membres inferieurs|mi champs?';
  const turgescence = { nom: 'Jugulaires', attendu: 'Turgescence jugulaire.', sujet: JUG, mots: 'turgescen\\w*|jugulaires? (sont |est |paraissent )?(tres |bien )?(gonfl\\w*|dilat\\w*|saillantes?|visibles?|disten\\w*)|reflux hepato|rhj' };
  return {
    coeurNormal: rien({ nom: 'Auscultation cardiaque', attendu: 'Bruits du cœur réguliers, sans souffle ni frottement.', sujet: COEUR, anomalies: 'souffles?|frottements?|galop|b3|b4|irregulier\\w*|assourdi\\w*|arythmie', ok: 'reguliers?|bien frappes' }),
    galop: signe({ nom: 'Auscultation cardiaque', attendu: 'Tachycardie régulière avec galop (B3).', sujet: COEUR + '|tachycard\\w*', mots: 'galop|b3|troisieme bruit|3e bruit|3eme bruit', autres: 'souffles? (dia|sy)\\w*|frottement|irregulier\\w*', partiel: [['tachycard\\w*|rapides?', 'Il y avait aussi un galop : un troisième bruit grave, juste après B2.'], ['b4', 'Il y avait bien un bruit en plus, mais juste après B2 : c’est un B3.']] }),
    assourdis: signe({ nom: 'Auscultation cardiaque', attendu: 'Bruits du cœur assourdis.', exige: true, sujet: 'coeur|cardiaques?|b1|b2|souffles? (dia|sy)\\w*|frottement', mots: 'assourdi\\w*|etouffe\\w*|lointains?|mal (percus|entendus)|faibles?|peu (audibles?|intenses?)|(coeur|cardiaques?) (tres )?diminues?', autres: 'galop|frottement|souffles? (dia|sy)\\w*', partiel: [['tachycard\\w*|rapides?', 'Ils étaient surtout assourdis : bien plus faibles que d’habitude.']] }),
    irregulier: signe({ nom: 'Auscultation cardiaque', attendu: 'Bruits du cœur irréguliers, sans souffle.', sujet: COEUR + '|rythme', mots: 'irregulier\\w*|arythmie|fibrillation|fa\\b|acfa', autres: 'souffles?|galop|frottement', contre: [['reguliers?|reguliere?', 'Le rythme était irrégulier : l’intervalle changeait à chaque battement.']] }),
    crepitantsBilateraux: signe({ nom: 'Auscultation pulmonaire', attendu: 'Crépitants des deux côtés.', sujet: POUMON, mots: 'crepitants?|rales?', plus: [[DEUX, 'Il fallait préciser qu’ils étaient des deux côtés.']], autres: 'sibilants?|sifflements?|ronchis?|aboli\\w*|abolition' }),
    foyerBaseDroite: signe({ nom: 'Auscultation pulmonaire', attendu: 'Foyer de crépitants à la base droite, avec souffle tubaire.', sujet: POUMON, mots: 'crepitants?|souffle tubaire|rales?|foyer', contre: [['gauche', 'Le foyer était à droite.'], ['bilatera\\w*|deux (bases|cotes|champs|poumons)', 'Le foyer était d’un seul côté : à droite.']], plus: [['droite?', 'Il fallait préciser où : à la base droite.'], ['bases?|inferieur\\w*|bas\\b', 'Bon côté, mais il fallait préciser : à la base.']], autres: 'sibilants?|sifflements?|ronchis?|aboli\\w*|abolition' }),
    sibilants: signe({ nom: 'Auscultation pulmonaire', attendu: 'Sibilants diffus, murmure vésiculaire diminué.', sujet: POUMON, mots: 'sibilants?|sifflements?|wheezing|rales? sibilants?', autres: 'crepitants?|ronchis?|souffle tubaire', partiel: [['diminu\\w*', 'Il y avait surtout des sibilants à l’expiration.']] }),
    aboliDroit: signe({ nom: 'Auscultation pulmonaire', attendu: 'Murmure vésiculaire aboli à droite.', exige: true, sujet: POUMON + '|(entends?|entend) (rien|pas)|silen\\w*', mots: 'aboli\\w*|abolition|silence|silencieux|absente?|absence (du |de )?(murmure|mv|bruit)|(pas|plus|aucun)( de| du)? (murmure|mv|bruits? respiratoires?)|(entends?|entend) (rien|pas)|diminu\\w*|asymetri\\w*', contre: [['gauche', 'Le côté silencieux était le droit.'], ['deux cotes|bilatera\\w*', 'Le murmure était aboli d’un seul côté : à droite.']], plus: [['droite?', 'Il fallait préciser le côté : à droite.']], autres: 'crepitants?|sibilants?|ronchis?' }),
    diminueBaseDroite: signe({ nom: 'Auscultation pulmonaire', attendu: 'Murmure vésiculaire diminué à la base droite.', exige: true, sujet: POUMON, mots: 'diminu\\w*|aboli\\w*|abolition|faible|asymetri\\w*', contre: [['gauche', 'C’était à droite.']], plus: [['droite?', 'Il fallait préciser où : à la base droite.']], autres: 'crepitants?|sibilants?|ronchis?' }),
    diminueGauche: signe({ nom: 'Auscultation pulmonaire', attendu: 'Murmure vésiculaire présent des deux côtés, un peu diminué à gauche.', exige: true, sujet: POUMON, mots: 'diminu\\w*|faible|asymetri\\w*|moins (fort|bien|intense)', contre: [['aboli\\w*|abolition|absente?', 'Le murmure était présent des deux côtés, seulement un peu plus faible à gauche.'], ['droite?', 'C’était à gauche qu’il était plus faible.']], plus: [['gauche', 'Il fallait préciser le côté : à gauche.']], autres: 'crepitants?|sibilants?|ronchis?', partiel: [['presente?|percu|bilatera\\w*|symetrique', 'Présent des deux côtés, oui, mais plus faible à gauche.']] }),
    turgescence: signe(turgescence),
    turgescenceParadoxal: signe({ ...turgescence, nom: 'Jugulaires et pouls paradoxal', attendu: 'Turgescence jugulaire et pouls paradoxal.', sujet: JUG + '|paradoxal', mots: turgescence.mots + '|paradoxal', plus: [['paradoxal|(baisse|chute|diminu\\w*) .*inspiration', 'Il manquait le pouls paradoxal : la systolique chutait de 15 mmHg à l’inspiration.'], [turgescence.mots, 'Il manquait la turgescence jugulaire.']] }),
    oedemes: signe({ nom: 'Mollets et chevilles', attendu: 'Œdèmes mous des deux chevilles, prenant le godet.', sujet: 'oedemes?|omi|godet|mollets?|chevilles?', mots: 'oedemes?|omi|godet|oedematie\\w*', plus: [[DEUX + '|omi|godet', 'Il fallait préciser : aux deux chevilles, prenant le godet.']], contre: [['phlebite|thrombose', 'Les deux jambes étaient gonflées de la même façon, sans douleur : ce sont des œdèmes.']] }),
    marbrures: signe({ nom: 'Inspection', attendu: 'Marbrures des genoux, extrémités froides, sueurs : signes d’hypoperfusion.', sujet: INSPECTION + '|extremites|hypoperfusion', mots: 'marbr\\w*|hypoperfusion', partiel: [['froides?|sueurs?|polypn\\w*|cyanos\\w*|pale\\w*', 'C’est vrai, mais il fallait surtout voir les marbrures des genoux.']] }),
    detressePno: signe({ nom: 'Inspection', attendu: 'Trachée déviée vers la gauche, hémithorax droit distendu et immobile, détresse respiratoire.', sujet: INSPECTION + '|hemithorax', mots: 'trachee|deviation|(hemi)?thorax (droit )?(est )?(distendu|immobile|bombe|gonfle|fixe)|distension|asymetri\\w* thora\\w*|thorax asymetrique|(ne )?se souleve (pas|moins)', contre: [['(trachee|deviation|deviee?) .*droite', 'La trachée est repoussée du côté opposé : vers la gauche.']], partiel: [['detresse|cyanos\\w*|sueurs?|tirage|polypn\\w*|lutte', 'C’est vrai, mais il fallait aussi voir la trachée déviée ou l’hémithorax droit distendu.']] }),
    graviteAsthme: {
      nom: 'Inspection', attendu: 'Signes de gravité : parle par mots, tirage, sueurs, agitation, penchée en avant.',
      juge(n) {
        const S = ['parle\\w* (par|que par) (mots?|monosyllabes)|mot (a|par) mot|(difficulte|du mal|peine|n arrive pas|incapable)( a| de)? (parler|finir)|ne (peut|parvient) (pas|plus) .*(parl|phrase)|phrases?|parole', 'tirage|muscles? accessoires?|lutte|balancement', 'sueurs?|transpir\\w*', 'agite\\w*|agitation|anxieu\\w*', 'penchee?|assise|orthopn\\w*', 'polypn\\w*|tachypn\\w*|respire vite', 'cyanos\\w*'];
        const [r, nie] = sansNies(n, S.slice(1).join('|')), k = S.filter(x => a(x, r)).length;
        return k > 1 ? vrai : k ? demi('Un seul signe cité : il y avait aussi la parole hachée, le tirage, les sueurs et l’agitation.') : (nie || a(NORMAL, n)) && a(INSPECTION + '|gravite', n) ? faux('Il y avait des signes de gravité : parole hachée, tirage, sueurs.') : null;
      },
    },
    peauEndocardite: signe({ nom: 'Examen de la peau', attendu: 'Faux panaris d’Osler, hémorragies sous-unguéales en flammèches, purpura conjonctival.', sujet: 'peau|cutane\\w*|doigts?|ongles?|conjonctiv\\w*|pulpes?', mots: 'osler|panaris|flammeches?|sous ungueales?|janeway|purpura|petechies?', partiel: [['nodules?|taches?|lesions?|rouges?|hemorragies?', 'Bien vu, mais il fallait nommer les signes : faux panaris d’Osler, hémorragies en flammèches, purpura.']] }),
    poulsSymetriques: rien({ nom: 'Tension aux deux bras / pouls', attendu: 'Pouls et tension symétriques aux deux bras.', sujet: 'tension\\w*|pouls|pa\\b|ta\\b|pression|anisotension\\w*|asymetri\\w*|radia\\w*', anomalies: 'asymetri\\w*|anisotension|difference|gradient|diminue?s?|abolis?|faible', ok: 'symetriques?|identiques?|egale?s?|egaux|pareil\\w*|meme|presents?|percus?|bien frappes?' }),
    pasDeConfusion: rien({ nom: 'Conscience', attendu: 'Conscient, orienté, pas de confusion (Glasgow 15).', sujet: 'conscien\\w*|orient\\w*|confus\\w*|glasgow|gcs|vigilan\\w*|desorient\\w*', anomalies: 'confus\\w*|desorient\\w*|troubles?|somnol\\w*|(glasgow|gcs) (a |est a |est de )?(3|4|5|6|7|8|9|10|11|12|13|14)\\b', ok: 'orientee?|conscient|15|lucide' }),
    glasgow14: signe({ nom: 'Glasgow', attendu: 'Glasgow 14 (Y4 V4 M6) : réponse verbale confuse.', exige: true, sujet: 'glasgow|gcs|conscien\\w*|orient\\w*|confus\\w*|y4', mots: '14\\b|y4 v4 m6|quatorze', partiel: [['confus\\w*|desorient\\w*', 'Bien vu, mais il fallait chiffrer : Glasgow 14 (V4).']], contre: [['(glasgow|gcs)( (a|est|de|est a))* (15|1[0-3]|[3-9])\\b', 'Yeux ouverts spontanément (4), réponse confuse (4), obéit aux ordres (6) : Glasgow 14.']] }),
    defenseGauche: signe({ nom: 'Abdomen', attendu: 'Défense de l’hypochondre gauche, ecchymose du flanc gauche.', sujet: 'abdom\\w*|ventre|hypoch\\w*|flanc|defense|contracture', mots: 'defense|contracture', plus: [['gauche', 'Il fallait préciser où : hypochondre gauche.']], contre: [['droite?', 'La défense était à gauche.']], partiel: [['doul\\w*|sensible|ecchymose|hematome|bleu', 'C’est vrai, mais il fallait dire que le muscle se contracte sous la main : une défense de l’hypochondre gauche.']] }),
    bassinDouloureux: signe({ nom: 'Bassin et membres', attendu: 'Douleur à la compression du bassin, sans instabilité franche.', exige: true, sujet: 'bassin|pelvi\\w*|pelvien\\w*', mots: 'doul\\w*|sensible|algique', autres: 'instab\\w*', partiel: [['stable', 'Stable, oui, mais la compression était douloureuse.']] }),
    intubation: signe({ nom: 'Critères d’intubation difficile', attendu: 'Mallampati III et cou large : intubation peut-être difficile.', sujet: 'mallampati|intub\\w*|bouche|cou\\b', mots: 'mallampati( (a|de|classe|stade|est|score))* (3|iii|trois)|intubation( (peut etre|potentiellement|probablement|possiblement|previsible|presumee|risque))* difficile|risque d (intubation|ventilation)', contre: [['mallampati( (a|de|classe|stade|est|score))* (1|2|4|i|ii|iv)\\b', 'Palais mou et base de la luette visibles seulement : Mallampati III.']], partiel: [['cou (large|epais|court)|tour de cou', 'Bien vu pour le cou, mais il manquait le Mallampati (III).']] }),
    insuffisanceAortique: {
      nom: 'Auscultation cardiaque', attendu: 'Souffle diastolique au foyer aortique (insuffisance aortique).',
      juge(n) {
        const parle = W('souffles?\\b|insuffisance aortique|bruits? (du|de) coeur|bruits? cardiaques?|auscultation (cardiaque|du coeur)|coeur|b1|b2|foyer|(proto|holo|meso|tele)?(dia|sy)stolique').test(n) && !/\b(tension|pression|pas|ta) (arterielle )?systolique/.test(n);
        if (!parle) return null;
        const reste = n.replace(NEG, ' '), nie = reste !== n;
        const dia = /\b(proto|holo|meso|tele)?diastolique/.test(reste), sys = /\b(proto|holo|meso|tele)?systolique/.test(reste), ia = /\binsuffisance aortique|\bfuite aortique|\bia\b/.test(reste);
        const lieu = /\b(foyer|zone|valve|site)s? aortique|\baortique|\bbord (gauche|droit) (du )?sternum|\b(2e|2eme|deuxieme|3e|3eme|troisieme) espace|\berb\b/.test(reste);
        if (sys && !dia) return faux('Tu as dit « systolique ». ' + EXPLIQUE);
        if (dia && sys) return demi('Tu as dit à la fois systolique et diastolique. ' + EXPLIQUE);
        if (dia && (lieu || ia)) return vrai;
        if (dia) return demi('Bon temps, mais il fallait préciser le foyer (aortique).');
        if (ia) return demi('Bonne valve, mais il fallait préciser le temps du souffle (diastolique).');
        if (/\bsouffles?\b/.test(reste)) return demi('Il y a bien un souffle, mais il fallait préciser son temps (diastolique) et son foyer (aortique).');
        if (nie || new RegExp('\\b' + NORMAL).test(n) || /\breguliers?\b/.test(n)) return faux('Il y avait un souffle, au foyer aortique. ' + EXPLIQUE);
        return null;
      },
    },
    poumonsNormaux: {
      nom: 'Auscultation pulmonaire', attendu: 'Murmure vésiculaire présent des deux côtés, sans bruit surajouté.',
      juge(n) {
        if (!/\b(poumons?|pulmonaire|murmure|crepitants?|sibilants?|ronchis?|bruits? surajoutes?|champs|mv)\b/.test(n)) return null;
        const reste = n.replace(/\b(pas|sans|aucun|ni)( de| d| du)? (crepitants?|sibilants?|ronchis?|bruits? surajoutes?|rales?)( (ni|et|ou)( de)? (crepitants?|sibilants?|ronchis?|rales?))*/g, ' ');
        if (/\b(crepitants?|sibilants?|ronchis?|rales?)\b/.test(reste) || /\b(abolis?|diminue|absent|asymetrique)\b/.test(reste)) return faux('Le murmure vésiculaire était présent des deux côtés, sans bruit surajouté.');
        return reste !== n || new RegExp('\\b' + NORMAL).test(n) || /\b(libres?|clairs?|symetriques?|bilateral|present|percu|conserve|claire)\b/.test(n) ? vrai : null;
      },
    },
    asymetrieGauche: {
      nom: 'Tension aux deux bras / pouls', attendu: 'Asymétrie tensionnelle : tension et pouls plus faibles à gauche.',
      juge(n) {
        if (!/\b(tension\w*|pouls|pa|ta|pression|pressions|anisotension\w*|bras|membres superieurs|radia(l|ux))\b/.test(n) && !/\basymetri/.test(n)) return null;
        const faible = /^(diminu\w*|faibles?|basses?|bas|aboli\w*|moins|affaibli\w*|absent\w*|inferieur\w*|filant)$/, fort = /^(hautes?|haut|elevee?s?|fort\w*|superieur\w*)$/;
        const ko = 'C’était plus faible à gauche (188/102 à droite, 142/80 à gauche).';
        const cf = cote(n, faible), ch = cote(n.replace(/membres? superieurs?/g, 'bras'), fort);
        if (cf === 'D' || (!cf && ch === 'G')) return faux(ko);
        if (/\b(asymetri|anisotension|difference|differentes?|gradient)/.test(n) && !/\b(pas|sans|aucune|ni)( d| de)? (asymetrie|difference|anisotension)/.test(n)) return vrai;
        if (cf === 'G' || ch === 'D') return vrai;
        if (/\b(symetriques?|identiques?|egales?|egaux|pareil\w*|meme|normaux|normale?s?)\b/.test(n) || /\b(pas|sans|aucune)( d| de)? (asymetrie|difference|anisotension)/.test(n)) return faux(ko);
        if (/\b18\d\b/.test(n) && /\b14\d\b/.test(n)) return demi('Tu as donné les chiffres, il fallait conclure : asymétrie tensionnelle.');
        return null;
      },
    },
    neuroNormal: {
      nom: 'Examen neurologique', attendu: 'Pas de déficit neurologique.',
      juge(n) {
        if (!/\b(neuro\w*|deficits?|deficitaire|moteurs?|motricite|force|sensibilite|sensitifs?|reflexes?|barre|paralys\w*|hemipleg\w*|pares\w*|pareses?)\b/.test(n)) return null;
        const reste = n.replace(/\b(pas|sans|aucun|aucune|ni|absence)( de| d)? (signes? )?(deficits?|paralysie|hemiplegie|paresie|anomalie)( \w+)?/g, ' OKNEG ');
        if (/\b(deficits?|deficitaire|hemipleg\w*|pares\w*|paralys\w*|aboli\w*|diminue\w*|asymetri\w*)\b/.test(reste)) return faux('Il n’y avait pas de déficit : les deux bras tenaient, force et sensibilité étaient les mêmes des deux côtés.');
        return /OKNEG/.test(reste) || new RegExp('\\b' + NORMAL).test(n) || /\b(conservee?s?|symetriques?|intacte?|presents?)\b/.test(n) ? vrai : null;
      },
    },
  };
})();

// Les textes sont écrits au masculin ; pour une patiente, on accorde.
const accord = (t, sexe) => sexe !== 'F' || !t ? t : t.replace(/\bIl\b/g, 'Elle').replace(/([sS])’il\b/g, '$1i elle').replace(/\bil\b/g, 'elle').replace(/devant lui\b/g, 'devant elle');

// Apparence et signes visibles (js/room3d.js) : sexe, coiffure (chignon, queue, carre), hair, degarni, barbe, corpulence 0-1, assise,
// jugulaires, trachee (décalage, + = sa gauche), hemi (côté distendu et immobile), tirage, jambesNues, marbrures, oedemes, osler, taches.
// poumons.champs : bruit par champ ; poumons.force : volume par champ ; coeur.force : volume des bruits du cœur ; irregulier : rythme.
// v : constantes de départ quand la station n'en donne pas ; palpation / percussion : ce qu'on ressent sur le thorax.
const PARTOUT = v => ({ aortique: v, pulmonaire: v, tricuspide: v, mitral: v });
const ROOMS = {
  'cardio-dissection~examen': {
    hair: '#6d6258', skin: '#e2a483',
    coeur: { souffle: 'ia', foyers: { aortique: 1, tricuspide: 0.4, pulmonaire: 0.3, mitral: 0.05 } },
    poumons: { bruit: 'normal' },
    pa: { D: [188, 102], G: [142, 80] },
    pouls: { D: 1, G: 0.3 },
    barre: { D: 0, G: 0 },
    constats: { ex_ac: Constat.insuffisanceAortique, ex_pouls: Constat.asymetrieGauche, ex_neuro: Constat.neuroNormal, ex_ap: Constat.poumonsNormaux },
  },
  'cardio-oap~examen': {
    sexe: 'F', coiffure: 'chignon', hair: '#cfcac4', skin: '#e6b39a', yeux: '#6d7f8a', assise: true, jugulaires: true, jambesNues: true, oedemes: true, tirage: true,
    coeur: { souffle: 'b3', foyers: { aortique: 0.15, pulmonaire: 0.2, tricuspide: 0.6, mitral: 1 } }, poumons: { bruit: 'crepitants' },
    percu: {
      ex_jugulaires: 'Buste relevé, un cordon gonflé se dessine de chaque côté de son cou. Quand tu appuies sur le foie, il gonfle encore et le reste.',
      ex_mollets: 'Les mollets sont souples. Aux deux chevilles, la peau est blanche et tendue, et ton doigt y laisse un creux.',
    },
    constats: { ex_ap: Constat.crepitantsBilateraux, ex_ac: Constat.galop, ex_jugulaires: Constat.turgescence, ex_mollets: Constat.oedemes },
  },
  'cardio-tamponnade~examen': {
    sexe: 'F', coiffure: 'carre', hair: '#8d7763', skin: '#e3b096', yeux: '#6b5a45', assise: true, jugulaires: true,
    coeur: { force: 0.28 }, poumons: { bruit: 'normal', force: { baseD: 0.3 } },
    percu: { ex_jugulaires: 'Buste relevé, un gros cordon gonflé se dessine de chaque côté de son cou. Tu regonfles le brassard en surveillant sa respiration : la systolique est à 86 à l’expiration et à 71 à l’inspiration.' },
    percussion: 'Tu percutes de haut en bas : le son est plus sourd tout en bas à droite que tout en bas à gauche.',
    constats: { ex_ac: Constat.assourdis, ex_jugulaires: Constat.turgescenceParadoxal, ex_ap: Constat.diminueBaseDroite },
  },
  'cardio-endocardite~examen': {
    hair: '#b9b2a8', skin: '#dca184', yeux: '#6b5a45', barbe: true, osler: true, taches: [],
    coeur: { souffle: 'ia', foyers: { aortique: 1, tricuspide: 0.45, pulmonaire: 0.3, mitral: 0.05 } }, poumons: { bruit: 'normal' },
    percu: {
      ex_cutane: 'Sur la pulpe de deux doigts, un petit nodule rouge violacé : il retire la main quand tu le touches. Sous trois ongles, de fins traits rouge sombre dans le sens de la longueur. En abaissant la paupière, des points rouges qui ne s’effacent pas.',
      ex_abdo: 'Le ventre est souple. Sous les côtes à gauche, quand il inspire, un bord ferme vient toucher tes doigts.',
      ex_orl: 'Il ouvre la bouche : plusieurs dents sont noires ou cassées, et la gencive saigne au contact.',
    },
    constats: { ex_ac: Constat.insuffisanceAortique, ex_cutane: Constat.peauEndocardite, ex_neuro: Constat.neuroNormal },
  },
  'cardio-choc-cardio~examen': {
    hair: '#d6d2cc', skin: '#dfa88c', degarni: true, yeux: '#5d7f8c', jugulaires: true, jambesNues: true, marbrures: true, tirage: true,
    coeur: { souffle: 'b3', foyers: { aortique: 0.15, pulmonaire: 0.2, tricuspide: 0.6, mitral: 1 } },
    poumons: { bruit: 'normal', champs: { baseD: 'crepitants', baseG: 'crepitants', moyenD: 'crepitants', moyenG: 'crepitants' } },
    percu: {
      ex_inspection: 'Tu l’observes de la tête aux pieds, sans oublier les jambes. Ses mains et ses pieds sont froids quand tu les touches. À toi de décrire ce que tu vois.',
      ex_jugulaires: 'Buste relevé, un cordon gonflé se dessine de chaque côté de son cou.',
      ex_glasgow: 'Il a les yeux ouverts et serre ta main quand tu le demandes. Il répond lentement et se trompe de jour.',
    },
    constats: { ex_inspection: Constat.marbrures, ex_ap: Constat.crepitantsBilateraux, ex_ac: Constat.galop, ex_jugulaires: Constat.turgescence },
  },
  'cardio-sca~examen': {
    hair: '#7a6a5a', skin: '#e0a587', corpulence: 0.55, degarni: true, yeux: '#5b6b4a',
    coeur: {}, poumons: { bruit: 'normal' }, pa: { D: [145, 88], G: [142, 86] },
    constats: { ex_ac: Constat.coeurNormal, ex_ap: Constat.poumonsNormaux, ex_pouls: Constat.poulsSymetriques },
  },
  'pneumo-pno-compressif~examen': {
    hair: '#4a3526', skin: '#e2a88a', yeux: '#4f6f86', jugulaires: true, trachee: 0.022, hemi: 'D', tirage: true,
    taches: [[-0.13, 0.27, true, 0.022, [0.72, 0.45, 0.5]], [-0.15, 0.2, true, 0.016, [0.75, 0.5, 0.52]]],
    coeur: {}, poumons: { bruit: 'normal', champs: { sommetD: 'aboli', moyenD: 'aboli', baseD: 'aboli' } },
    percu: {
      ex_inspection: 'Tu poses un doigt dans le creux au-dessus du sternum : le conduit dur n’est pas en face. Regarde son cou, puis son thorax de face pendant qu’il respire. À toi de décrire ce que tu vois.',
      ex_jugulaires: 'Un cordon gonflé se dessine de chaque côté de son cou.',
      ex_glasgow: 'Il ouvre les yeux quand tu l’appelles, te répond juste mais mot par mot, et serre ta main quand tu le demandes.',
    },
    palpation: 'Sous tes doigts, à droite, la peau est gonflée et ça crisse comme de la neige.',
    percussion: 'Tu percutes : à droite, ça résonne comme un tambour ; à gauche, le son est habituel.',
    constats: { ex_ap: Constat.aboliDroit, ex_inspection: Constat.detressePno, ex_jugulaires: Constat.turgescence },
  },
  'pneumo-aag~examen': {
    sexe: 'F', coiffure: 'queue', hair: '#2b1d17', skin: '#d9a07c', yeux: '#4a3526', assise: true, tirage: true,
    coeur: {}, poumons: { bruit: 'sibilants', force: { sommetD: 0.75, sommetG: 0.75, moyenD: 0.7, moyenG: 0.7, baseD: 0.6, baseG: 0.6 } },
    percu: { ex_inspection: 'Tu l’observes, surtout au-dessus des clavicules quand elle inspire. Tu lui demandes ce qui se passe : « Je… peux… plus… » Elle s’arrête après chaque mot et ne tient pas en place. À toi de conclure.' },
    constats: { ex_inspection: Constat.graviteAsthme, ex_ap: Constat.sibilants },
  },
  'pneumo-pac~examen': {
    hair: '#1f1814', skin: '#c9946f', yeux: '#4a3526', barbe: true,
    coeur: {}, poumons: { bruit: 'normal', champs: { baseD: ['tubaire', 'crepitants'] } },
    percu: { ex_orl: 'Il ouvre la bouche : le fond de la gorge est un peu rouge, sans dépôt.' },
    percussion: 'Tu percutes de haut en bas : tout en bas à droite, le son devient sourd. Quand il dit « trente-trois », ça vibre plus fort à cet endroit.',
    constats: { ex_ap: Constat.foyerBaseDroite, ex_glasgow: Constat.pasDeConfusion, ex_ac: Constat.coeurNormal },
  },
  'mg-preanesth~examen': {
    hair: '#8b8178', skin: '#e2a98c', degarni: true, corpulence: 1, yeux: '#5d7f8c', irregulier: true,
    v: { fc: 76, pas: 142, pad: 84, fr: 15, spo2: 97, temp: 36.8, gcs: 15 },
    coeur: {}, poumons: { bruit: 'normal' },
    percu: { ex_constantes: 'Le scope est branché, regarde l’écran. PA 142/84 mmHg, fréquence 76/min, poids 98 kg, taille 1,75 m.', ka_intub: 'Bouche grande ouverte, langue tirée : tu vois le palais mou et la base de la luette, rien derrière. Trois doigts passent entre ses dents, sans dentier. Il penche bien la tête en arrière. Le mètre ruban fait 45 cm autour du cou.' },
    constats: { ex_ac: Constat.irregulier, ka_intub: Constat.intubation, ex_ap: Constat.poumonsNormaux },
  },
  'urg-polytrauma~examen': {
    hair: '#6b4526', skin: '#e4ad90', yeux: '#4f6f86',
    taches: [[0.13, 0.13, true, 0.035, [0.5, 0.38, 0.6]], [0.1, 0.17, true, 0.02, [0.55, 0.42, 0.62]], [-0.07, 0.38, true, 0.016, [0.78, 0.42, 0.42]], [-0.11, 0.24, true, 0.013, [0.78, 0.45, 0.45]]],
    coeur: {}, poumons: { bruit: 'normal', force: { sommetG: 0.5, moyenG: 0.45, baseG: 0.4 } },
    percu: {
      ex_abdo: 'Sous les côtes à gauche, le muscle se durcit dès que tu appuies, et il grimace. Ailleurs, le ventre s’enfonce. Regarde aussi la peau des flancs.',
      ex_membre: 'Tu appuies une seule fois, doucement, sur les deux ailes iliaques : il crie, mais rien ne bouge sous tes mains. Bras et jambes sont dans l’axe.',
      ex_glasgow: 'Il a les yeux ouverts, serre ta main quand tu le demandes, mais te repose sans cesse la même question et se trompe de jour.',
      ex_cutane: 'Plusieurs éraflures superficielles, et une grande tache violacée sur le flanc gauche. Aucune plaie ne saigne.',
      ex_inspection: 'Tu l’observes de la tête aux pieds. Ses mains et ses pieds sont froids. À toi de décrire ce que tu vois.',
    },
    constats: { ex_ap: Constat.diminueGauche, ex_abdo: Constat.defenseGauche, ex_membre: Constat.bassinDouloureux, ex_glasgow: Constat.glasgow14 },
  },
};
