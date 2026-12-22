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

const ROOM_GESTES = [
  [/\b(niveau sensitif|asterixis|flapping|barre|mingazzini|babinski|signes? de (localisation|focalisation))\b/, 'ex_neuro'],
  [/\b(tympans?|otoscop\w*)\b/, 'ex_otoscopie'], [/\b(tonus anal|sphincter anal)\b/, 'ex_tr'],
  [/\b(globe|masse battante|ascite|defense)\b/, 'ex_abdo'], [/\b(melena|fecalome|prostate)\b/, 'ex_tr'], [/\b(angiomes?|circulation collaterale|hepatopathie|hepatomegalie|ictere)\b/, 'ex_foie'], [/\b(epanchement (articulaire|du genou)|choc rotulien)\b/, 'ex_membre'],
  [/\b(signes? de (lutte|gravite)|tirage|marbrures?|cyanose)\b/, 'ex_inspection'], [/\b(plaie|porte d entree)\b/, 'ex_plaie'],
];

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
      for (const [re, pq, brut] of partiel) if (a(re, brut ? n : r)) return demi(pq); // brut : cherché aussi dans ce qui est nié
      return a(sujet, n) && ((a(mots, n) && nie) || a(NORMAL, n)) ? faux('Il y avait une anomalie.') : null; // « pas de souffle » seul ne nie pas un galop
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
  const NEURO = 'neuro\\w*|deficits?|deficitaire|moteurs?|motricite|force|sensibilite|sensitifs?|reflexes?|barre|paralys\\w*|hemipleg\\w*|hemipares\\w*|parapares\\w*|pares\\w*|localisation|focalisation|focal\\w*|cerebelleux|nystagmus spontane|oculomot\\w*';
  const DEFICIT = 'deficits?|deficitaire|paralys\\w*|hemipleg\\w*|hemipares\\w*|parapares\\w*|parapleg\\w*|paresie|localisation|focalisation|babinski|(syndrome )?cerebelleux|nystagmus|aphasi\\w*|asymetri\\w*|diminue\\w*|aboli\\w*';
  // Tableau à plusieurs signes : il en faut au moins deux
  const plusieurs = ({ nom, attendu, sujet, signes, incomplet, min = 2 }) => ({
    nom, attendu,
    juge(n) {
      const [r, nie] = sansNies(n, signes.filter(x => !x.includes('.*')).join('|') + '|deficits?( moteurs?| sensitifs?)?|signes? de (gravite|lutte)');
      const k = signes.filter(x => a(x, r)).length;
      return k >= min ? vrai : k ? demi(incomplet) : a(sujet, n) && (nie || a(NORMAL, n)) ? faux('Il y avait des signes. ' + incomplet) : null;
    },
  });
  const glasgow = (score, attendu, detail, mots) => ({
    nom: 'Glasgow', attendu,
    juge(n) {
      const m = n.match(/\b(?:glasgow|gcs|score)(?: (?:a|est|de|cote|egal|estime|calcule|total))*(?: y ?\d ?v ?\d ?m ?\d)?(?: (?:a|soit|egal|donc|total))* (\d+)\b/) || n.match(/\b(\d+)(?: sur 15)? (?:de |au )?(?:glasgow|gcs)\b/), y = n.match(/\by ?(\d) ?v ?(\d) ?m ?(\d)\b/);
      const x = m ? +m[1] : y ? +y[1] + +y[2] + +y[3] : null;
      if (x !== null) return x === score ? vrai : Math.abs(x - score) === 1 ? demi('À un point près. ' + detail) : faux(detail);
      const [r] = sansNies(n, 'confus\\w*|desorient\\w*|troubles?');
      return a(mots, n) && (score === 15 || a(mots, r)) ? demi('Bien décrit, mais il fallait chiffrer. ' + detail) : null;
    },
  });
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
    marbrures: signe({ nom: 'Inspection', attendu: 'Marbrures des genoux, extrémités froides, sueurs : signes d’hypoperfusion.', sujet: INSPECTION + '|extremites|hypoperfusion|pale\\w*', mots: 'marbr\\w*|hypoperfusion', partiel: [['froides?|sueurs?|polypn\\w*|cyanos\\w*|pale\\w*', 'C’est vrai, mais il fallait surtout voir les marbrures des genoux.']] }),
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
    // ── Ventre, jambes, peau, genou ──
    globe: signe({ nom: 'Abdomen', attendu: 'Globe vésical : masse hypogastrique tendue, mate, douloureuse.', sujet: 'globe|vesical\\w*|vessie|hypogastr\\w*|abdom\\w*|ventre|masse|retention|matite', mots: 'globe|vessie( est)? (pleine|distendue|palpable|tendue)|retention( aigue)?( d)? urines?', partiel: [['masse|matite|mate?\\b|voussure|tumefaction|doul\\w*', 'Bien vu, mais il fallait le nommer : un globe vésical.']] }),
    masseBattante: signe({ nom: 'Abdomen', attendu: 'Masse battante et expansive autour de l’ombilic.', sujet: 'abdom\\w*|ventre|masse|anevrisme|aaa\\b|battante|pulsatile|expansive', mots: 'battante|pulsatile|expansive|masse( \\w+){0,4} (bat|pulse)\\b|anevrisme|aaa\\b', contre: [['(pas|sans|aucune|absence)( de)? masse', 'Il y avait une masse autour de l’ombilic, qui bat sous la main.']], partiel: [['masse|ballonn\\w*|doul\\w*|sensible', 'C’est vrai, mais il fallait dire que la masse bat sous la main.']] }),
    pasHepatopathie: rien({ nom: 'Signes d’hépatopathie', attendu: 'Pas de signe d’hépatopathie chronique (ni angiome stellaire, ni circulation collatérale, ni ictère).', sujet: 'hepatopath\\w*|foie|hepat\\w*|cirrhose|angiomes?|circulation collaterale|ictere|ascite|hypertension portale|htp\\b', anomalies: 'hepatopathie( chronique)?|cirrhose|angiomes?( stellaires?)?|circulation( veineuse)? collaterale|ictere|ascite|hepatomegalie|insuffisance hepato\\w*|hypertension portale|htp\\b|erythrose( palmaire)?' }),
    paleurSueurs: signe({ nom: 'Inspection', attendu: 'Pâleur et sueurs.', sujet: INSPECTION + '|pale\\w*|conjonctiv\\w*', mots: 'pale\\w*|sueurs?|transpir\\w*|decolor\\w*' }),
    melena: signe({ nom: 'Toucher rectal', attendu: 'Méléna au doigtier.', sujet: 'melena|selles?|doigtier|toucher rectal|tr\\b|sang|rectorragies?', mots: 'melena|(selles?|sang|doigtier)( est| sont)? (noire?s?|digere|poisseu\\w*)', contre: [['rectorragies?|sang rouge', 'Le sang était noir, donc digéré : un méléna.']], partiel: [['sang|positif', 'Bien vu, mais il fallait nommer : un méléna.']] }),
    prostate: signe({ nom: 'Toucher rectal', attendu: 'Prostate augmentée de volume, souple, régulière, indolore. Fécalome.', sujet: 'prostat\\w*|hbp|toucher rectal|tr\\b|adenome|fecalome', mots: 'hypertrophi\\w*|prostate( \\w+){0,3} (augmentee?|grosse|volumineuse|elargie)|(grosse|volumineuse) prostate|hbp|adenome|augment\\w*( de| du)? volume', autres: 'nodules?|pierreuse|prostatite|suspecte|irreguliere', partiel: [['fecalome|souple|lisse|indolore|reguliere', 'C’est vrai, mais il fallait surtout dire que la prostate est augmentée de volume.']] }),
    fecalome: signe({ nom: 'Toucher rectal', attendu: 'Fécalome.', sujet: 'fecalome|toucher rectal|tr\\b|selles|rectum|ampoule rectale', mots: 'fecalome|impaction|bouchon( de)? selles|selles (dures|impactees)', partiel: [['selles|plein\\w*', 'Bien vu, mais il fallait le nommer : un fécalome.']] }),
    poulsAbolisDroite: signe({ nom: 'Pouls des jambes', attendu: 'Pouls poplité et pédieux droits abolis, fémoral présent. Pouls gauches présents.', exige: true, sujet: 'pouls|poplit\\w*|pedieux|femora\\w*', mots: 'aboli\\w*|absents?|absence|non percus?|pas percus?|(sens|percois|trouve)( \\w+)? (pas|aucun)|pas de pouls', contre: [['(pouls|poplites?|pedieux)( (et|pedieux|poplites?))* gauches?( (est|sont))? (aboli|absent|non|pas)|(aboli\\w*|absents?) (a |du cote )?gauche', 'Les pouls manquants étaient à droite.'], ['femora\\w*( droite?s?)?( (est|sont))? (aboli|absent)', 'Le pouls fémoral droit était présent.'], ['(tous|toutes)( \\w+){0,2} (presents?|percus?)|pouls( \\w+)? (tous )?(symetriques?)', 'Il en manquait à droite : poplité et pédieux.'], ['bilatera\\w*|deux cotes', 'Seul le côté droit était touché.']], plus: [['droite?', 'Il fallait préciser le côté : à droite.'], ['poplit\\w*', 'Il fallait dire où ça s’arrête : dès le poplité.']] }),
    ips: {
      nom: 'Index de pression systolique', attendu: 'IPS = pression à la cheville ÷ pression au bras : 0,62 à droite (artériopathie si < 0,9), 0,95 à gauche.',
      juge(n) {
        if (!a('ips\\b|index|indice|0 \\d', n)) return null;
        if (/\b0 (5[7-9]|6[0-7]?)( \w+){0,2} gauche/.test(n) || /gauche( \w+){0,2} 0 (5[7-9]|6[0-7]?)\b/.test(n) && !/droite?/.test(n)) return faux('0,62 était le côté droit.');
        const v = [...n.matchAll(/\b0 (\d\d?)\b/g)].map(m => +m[1].padEnd(2, '0'));
        if (v.some(x => x >= 57 && x <= 67)) return vrai;
        if (v.length) return v.every(x => x >= 90) ? demi('C’est juste à gauche, mais il manquait le côté malade : 0,62 à droite.') : faux('À droite : 94 ÷ 152 = 0,62. À gauche : 144 ÷ 152 = 0,95.');
        return a('abaisse\\w*|diminu\\w*|bas\\b|inferieur|pathologique|arteriopathie|aomi', n) ? demi('Il fallait le chiffrer : 94 ÷ 152 = 0,62 à droite.') : a(NORMAL, n) && !/gauche/.test(n) ? faux('À droite : 94 ÷ 152 = 0,62.') : null;
      },
    },
    piedFroid: signe({ nom: 'Pieds', attendu: 'Pied droit un peu plus froid, sans plaie ni trouble trophique.', sujet: 'pieds?|jambes?|membres?|trophi\\w*|plaie|orteils?', mots: 'froide?s?|froideur|(moins|baisse|diminution)( \\w+){0,3} (chaude?|chaleur|temperature)|pale', autres: 'plaies?|ulceres?|necroses?|troubles? trophiques?|gangrene', contre: [['(pied|jambe) gauche( \\w+){0,3} (froid|pale)', 'Le pied froid était le droit.']], plus: [['droite?', 'Il fallait préciser le côté : à droite.']], partiel: [['(pas|sans|aucune?|ni)( de)? (plaies?|troubles?|ulcere)', 'C’est vrai, mais le pied droit était aussi plus froid.', true]] }),
    pedieuxFaibles: signe({ nom: 'Pouls des jambes', attendu: 'Pouls pédieux faibles des deux côtés.', sujet: 'pouls|pedieux', exige: true, mots: 'faibles?|diminue\\w*|(mal|peu|difficilement) percus?|petits?|affaibli\\w*', contre: [['aboli\\w*|absents?', 'Ils étaient faibles, mais présents.']], plus: [[DEUX + '|pedieux', 'Il fallait préciser où : aux deux pieds.']] }),
    femorauxFaibles: signe({ nom: 'Pouls', attendu: 'Pouls fémoraux faibles mais présents.', sujet: 'pouls|femora\\w*', exige: true, mots: 'faibles?|diminue\\w*|filants?|(mal|peu|difficilement) percus?|petits?|affaibli\\w*', contre: [['aboli\\w*|absents?', 'Ils étaient faibles, mais présents des deux côtés.'], ['asymetri\\w*', 'Ils étaient pareils des deux côtés.']], partiel: [['presents?|percus?|symetriques?', 'Présents, oui, mais faibles.']] }),
    testiculesNormaux: rien({ nom: 'Examen des testicules', attendu: 'Testicules de taille normale, pas de gynécomastie.', sujet: 'testicul\\w*|gynecomastie|bourses?|organes genitaux', anomalies: 'gynecomastie|atrophi\\w*|hypotrophi\\w*|masses?|nodules?|petits?|asymetri\\w*' }),
    abcde: plusieurs({ nom: 'Lésion du dos (ABCDE)', attendu: 'Asymétrie, bords irréguliers, plusieurs couleurs, 9 mm, évolutive ; voile bleu-gris au dermoscope.', min: 3, sujet: 'lesion|grain|naevus|abcde', signes: ['asymetri\\w*', '(bords?|contours?)( \\w+){0,2} (irreguli|mal|decoupe|flou|dentele)\\w*', 'couleurs?|polychrom\\w*|heterogene|bicolore|noire?', '\\d+ ?mm|diametre|plus de 6|taille', 'evoluti\\w*|evolue|change\\w*|modifi\\w*|recente?', 'voile|reseau'], incomplet: 'Il fallait au moins trois critères : asymétrie, bords irréguliers, couleurs multiples, diamètre de 9 mm, évolution.' }),
    vilainCanard: signe({ nom: 'Comparaison aux autres naevus', attendu: 'Lésion différente de tous les autres grains de beauté : « vilain petit canard ».', sujet: 'canard|naevus|grains?|autres|ressembl\\w*', mots: 'vilain( petit)? canard|differente?s?|ressembl\\w*|unique|detonne|se distingue|tranche' }),
    pasAutreLesion: rien({ nom: 'Reste de la peau', attendu: 'Pas d’autre lésion suspecte.', sujet: 'autres? lesions?|autres? (naevus|grains? de beaute) (suspecte?s?|atypiques?)|teguments?|reste (de|du)|ailleurs', anomalies: 'autres? (lesions?|naevus|grains? de beaute)( (suspecte?s?|atypiques?))*|(deuxieme|seconde) lesion', ok: 'rien' }),
    pasAdenopathie: rien({ nom: 'Aires ganglionnaires', attendu: 'Pas d’adénopathie axillaire ni inguinale.', sujet: 'ganglion\\w*|adenopath\\w*|adp\\b', anomalies: 'ganglions?\\b( palpables?)?|adenopath\\w*|adp\\b', ok: 'libres?' }),
    epanchement: signe({ nom: 'Genou', attendu: 'Épanchement modéré du genou droit (choc rotulien), sans déformation.', sujet: 'genou|epanchement|rotul\\w*', mots: 'epanchement|choc rotulien|gonfle\\w*|hydarthrose|hemarthrose|tumefi\\w*|oedeme', autres: 'deformation|deforme', contre: [['(epanchement|genou|gonfle\\w*|choc rotulien)( \\w+){0,2} gauche', 'Le genou gonflé était le droit.']] }),
    lachman: signe({ nom: 'Lachman et tiroir', attendu: 'Lachman positif à droite, arrêt mou. Tiroir antérieur positif.', sujet: 'lachman|tiroir|lca\\b|croise|ressaut|laxite anterieure|arret (mou|dur)', mots: '(lachman|tiroir)( \\w+){0,4} (positif|mou|asymetrique)|positif|arret mou|laxite anterieure|rupture( \\w+){0,3} (lca|croise)|ressaut', contre: [['(positif|mou|lachman|rupture|laxite)( (a|du|genou|cote|anterieure|lca))* gauche', 'Le genou lâche était le droit.'], ['negati\\w*\\b(?!( \\w+){0,2} gauche)|arret dur\\b(?!( \\w+){0,2} gauche)', 'À droite, le tibia partait loin, sans arrêt net : Lachman positif.'], ['(tiroir|croise) posterieur|lcp\\b', 'Le tibia partait vers l’avant : c’est le croisé antérieur.']] }),
    interligneInterne: signe({ nom: 'Laxités latérales et ménisques', attendu: 'Pas de laxité latérale. Douleur de l’interligne interne.', sujet: 'laxites?( laterales?)(?! anterieure)|interligne|menis\\w*|varus|valgus|baillement|laxites?(?! anterieure)', exige: true, mots: 'doul\\w*|(lesion|atteinte|signe|souffrance)s?( \\w+){0,2} menis\\w*|sensible', autres: '(laxites?(?! anterieure)|baillement)( (laterales?|en|varus|valgus|ou|et|ni|interne|externe))*', contre: [['(interligne|menis\\w*|doul\\w*)( (articulaire|du|menisque))* (externe|lateral)', 'La douleur était du côté interne.']], plus: [['intern\\w*|medial\\w*', 'Il fallait préciser : interligne interne.']], partiel: [['(pas|sans|aucune|ni)( de)? (laxite|baillement)|stable', 'Pas de laxité, c’est vrai, mais l’interligne interne était douloureux.', true]] }),
    escarre: signe({ nom: 'Points d’appui', attendu: 'Sacrum : rougeur qui ne s’efface pas, avec une phlyctène (escarre de stade 2). Talons : rougeur qui s’efface.', sujet: 'escarre|sacr\\w*|rougeur|erytheme|stade|phlyctene|cloque|bulle|ampoule(?! rectale)|talons?', mots: 'stade (2|ii|deux)\\b|phlyctene|cloque|bulle|ampoule(?! rectale)', contre: [['(pas|sans|aucune?|absence)( d)? (escarre|rougeur)', 'Il y avait une rougeur du sacrum, avec une phlyctène.'], ['stade (3|4|iii|iv|trois|quatre)\\b|necro\\w*', 'La peau n’était pas creusée : une phlyctène, c’est un stade 2.']], partiel: [['escarre|rougeur|erytheme|stade (1|i|un)\\b', 'Bien vu, mais il y avait aussi une phlyctène : stade 2.']] }),
    // ── AVC : un constat par geste ──
    faceCentraleDroite: signe({ nom: 'Visage', attendu: 'Paralysie faciale centrale droite : bouche tirée vers la gauche, front conservé.', exige: true, sujet: 'facial\\w*|face\\b|visage|bouche|sourire|levres?|commissure|naso genien\\w*|pf\\b|pfc\\b', mots: 'paralys\\w*|pares\\w*|pf\\b|pfc\\b|asymetri\\w*|devi\\w*|de travers|tomb\\w*|chute|efface\\w*|attraction', contre: [['(paralysie|paresie|pf) (faciale )?(centrale |peripherique )?gauche', 'La bouche est tirée vers le côté sain, le gauche : la paralysie est à droite.'], ['peripherique', 'Le front bougeait des deux côtés : elle est centrale.']], plus: [['droite?|(vers la|a) gauche', 'Il fallait préciser le côté : à droite.'], ['central\\w*|pfc|front|sourcils?|superieur\\w*', 'Il fallait préciser : centrale, car le front bouge encore.']] }),
    hemiplegieDroite: signe({ nom: 'Motricité', attendu: 'Hémiplégie droite, qui touche plus le bras que la jambe.', sujet: 'hemipleg\\w*|hemipares\\w*|deficits? (moteurs?|sensitivo moteur|hemicorporel)|motricite|force|barre|mingazzini|bras|jambe|membres? (superieur|inferieur)s?|hemicorps', mots: 'hemipleg\\w*|hemipares\\w*|deficits? (moteurs?|sensitivo moteurs?|hemicorporel|de force)|(barre|mingazzini) (positif|asymetrique|pathologique)|(bras|membre superieur|jambe|membre inferieur)( \\w+){0,4} (tombe|chute|retombe|paralyse\\w*|plegique|faible|inerte|ne bouge)|(chute|paralysie|perte de force|faiblesse|deficit) (du|de l|de la|des)( \\w+)? (bras|membre|jambe|hemicorps)', contre: [['(hemiplegie|hemiparesie|deficit( \\w+){1,3}|bras|jambe|hemicorps|barre positif) gauche', 'Le côté faible était le droit.']], plus: [['droite?', 'Il fallait préciser le côté : à droite.']] }),
    aphasieAvc: signe({ nom: 'Langage', attendu: 'Aphasie : mots déformés, manque du mot, compréhension atteinte.', sujet: 'aphasi\\w*|paraphasi\\w*|manque du mot|langage|parole|comprehension|dysarthrie', mots: 'aphasi\\w*|manque du mot|paraphasi\\w*|jargon\\w*', partiel: [['(troubles?|difficultes?|atteinte)( \\w+){0,3} (langage|parole|comprehension)|ne (parle|comprend)', 'Bien vu, mais il fallait nommer le trouble : une aphasie.'], ['dysarthrie', 'Il articule, mais les mots sont faux et il ne comprend pas : c’est une aphasie.']] }),
    regardGauche: signe({ nom: 'Regard', attendu: 'Regard dévié vers la gauche : il regarde sa lésion.', exige: true, sujet: 'regard\\w*|yeux|oculo\\w*|oculaire', mots: 'devi\\w*|preference|preferentiel|ne depass\\w*|paralysie|attir\\w*|tournes?|regarde (sa lesion|vers|a)', contre: [['(devi\\w*|regard|yeux|attir\\w*|tournes?)( \\w+){0,4} (vers la|a) droite', 'Les yeux partaient vers la gauche.']], plus: [['gauche|lesion', 'Il fallait préciser le sens : vers la gauche.']] }),
    hlhDroite: signe({ nom: 'Champ visuel', attendu: 'Hémianopsie latérale homonyme droite.', sujet: 'champs? visue\\w*|hemianops\\w*|hlh|cligne\\w*|vision', mots: 'hemianops\\w*|hlh|amputation|ne (voit|cligne) pas|perte', contre: [['(hemianops\\w*|hlh)( \\w+){0,2} gauche', 'Il ne réagissait pas du côté droit.']], plus: [['droite?', 'Il fallait préciser le côté : à droite.']] }),
    hypoesthesieDroite: signe({ nom: 'Sensibilité', attendu: 'Hypoesthésie de l’hémicorps droit.', sujet: 'sensibilite|sensiti\\w*|\\w*hypoesthes\\w*|anesthes\\w*|sent (moins|mal)', mots: '\\w*hypoesthes\\w*|anesthes\\w*|(deficits?|troubles?) sensiti\\w*|sensibilite( \\w+)? (diminu\\w*|alteree|abolie|moins)|(diminution|perte|baisse) de( la)? sensibilite|sent (moins|mal)', contre: [['gauche', 'Il sentait moins à droite.']], plus: [['droite?', 'Il fallait préciser le côté : à droite.']] }),
    babinskiDroit: signe({ nom: 'Réflexes', attendu: 'Signe de Babinski à droite.', sujet: 'babinski|cutanes? plantaires?|rcp|pyramidal|reflexes?|gros orteil', mots: 'babinski|pyramidal|(plantaires?|rcp|orteil)( \\w+){0,3} (extension|releve)', contre: [['bilatera\\w*|gauche', 'Seul le gros orteil droit se relevait.']], plus: [['droite?', 'Il fallait préciser le côté : à droite.']] }),
    poulsIrregulier: signe({ nom: 'Pouls', attendu: 'Pouls irrégulier.', sujet: 'pouls|rythme', mots: 'irregulier\\w*|arythmie|fibrillation|acfa|fa\\b', contre: [['reguliers?', 'Le pouls était irrégulier.']] }),
    nihss14: {
      nom: 'Score NIHSS', attendu: 'NIHSS = 14 (questions 2, regard 1, champ visuel 1, visage 2, bras 3, jambe 2, sensibilité 1, langage 2).',
      juge(n) {
        const m = n.match(/\b(?:nihss|score)(?: (?:a|est|de|egal|total|calcule|estime|environ|soit|nihss))* (\d+)\b/); if (!m) return null;
        const d = Math.abs(m[1] - 14); return d <= 2 ? vrai : d <= 5 ? demi('L’attendu était 14 (2 points d’écart acceptés). Le détail par item est dans la correction.') : faux('L’attendu était 14. Le détail par item est dans la correction.');
      },
    },
    // ── Neuro ──
    raideur: signe({ nom: 'Nuque', attendu: 'Raideur de nuque (syndrome méningé).', sujet: 'nuque|mening\\w*|kernig|brudzinski|raideur', mots: 'raideur|raide|kernig|brudzinski|syndrome mening\\w*|meningisme' }),
    pasDeRaideur: rien({ nom: 'Nuque', attendu: 'Pas de raideur de nuque.', sujet: 'nuque|mening\\w*|kernig|brudzinski|raideur', anomalies: 'raideur|raide|kernig|brudzinski|syndrome mening\\w*|signes? mening\\w*|meningisme', ok: 'souple|libre' }),
    sansDeficit: rien({ nom: 'Examen neurologique', attendu: 'Pas de déficit ni de signe de localisation.', sujet: NEURO, anomalies: DEFICIT, ok: 'conservee?s?|symetriques?|intacte?s?|presents?' }),
    aphasie: signe({ nom: 'Examen neurologique', attendu: 'Aphasie (manque du mot, paraphasies), sans déficit moteur.', sujet: NEURO + '|aphasi\\w*|paraphasi\\w*|manque du mot|langage|parole|wernicke', mots: 'aphasi\\w*|paraphasi\\w*|manque du mot|wernicke', autres: 'hemipleg\\w*|hemipares\\w*|deficits? moteurs?|paralys\\w*', partiel: [['langage|parole|jargon\\w*', 'Bien vu, mais il fallait nommer le trouble : une aphasie.'], ['(pas|sans|aucun)( de)? deficit', 'Pas de déficit moteur, c’est vrai, mais il fallait remarquer son langage : une aphasie.', true]] }),
    medullaire: plusieurs({ nom: 'Examen neurologique', attendu: 'Paraparésie, syndrome pyramidal (réflexes vifs, Babinski bilatéral), niveau sensitif en T8.', sujet: NEURO + '|babinski|pyramidal|niveau|jambes|membres inferieurs', signes: ['parapares\\w*|parapleg\\w*|(deficit|faiblesse|perte de force|diminution de (la )?force).*(jambes|membres inferieurs|inferieurs|deux)|3 ?(sur )?5', 'reflexes? (sont )?(tres )?(vifs|exageres|polycinetiques|diffuses)|babinski|pyramidal|hyperreflexie', 'niveau sensitif|t8|d8|th8|(sensibilite|anesthesie|hypoesthesie).*(sous|dessous|nombril|mamelon|thora\\w*)'], incomplet: 'Il fallait au moins deux des trois : faiblesse des deux jambes, syndrome pyramidal (réflexes vifs, Babinski), niveau sensitif (T8).' }),
    asterixis: signe({ nom: 'Examen neurologique', attendu: 'Astérixis (flapping tremor).', sujet: NEURO + '|mains?|asterixis|flapping', mots: 'asterixis|flapping', autres: 'hemipleg\\w*|hemipares\\w*', partiel: [['trembl\\w*|battement\\w*|lachent|chute\\w*|tombent', 'Bien vu, mais il fallait le nommer : un astérixis, signe d’hypercapnie.']] }),
    graviteBpco: plusieurs({ nom: 'Inspection', attendu: 'Signes de gravité : polypnée, tirage, cyanose, lèvres pincées, somnolence.', sujet: INSPECTION + '|gravite', signes: ['tirage|muscles? accessoires?|lutte|balancement', 'polypn\\w*|tachypn\\w*|respire vite', 'cyanos\\w*|levres bleu\\w*', 'levres pincees', 'somnol\\w*|endormi|vigilance|ralenti|s endort'], incomplet: 'Un seul signe cité : il y avait aussi la polypnée, le tirage, la cyanose, les lèvres pincées et la somnolence.' }),
    sibilantsRonchi: signe({ nom: 'Auscultation pulmonaire', attendu: 'Sibilants et ronchi diffus, murmure diminué.', sujet: POUMON, mots: 'sibilants?|sifflements?|ronchis?|ronflements?|wheezing', autres: 'crepitants?|souffle tubaire' }),
    hallpike: signe({ nom: 'Dix-Hallpike', attendu: 'Positif à droite : nystagmus après une latence, qui s’épuise. Négatif à gauche.', sujet: 'hallpike|nystagmus|manoeuvre', mots: 'nystagmus|positi\\w*', contre: [['(positi\\w*|nystagmus)( est)?( a)?( la)? gauche', 'Le côté qui déclenche le vertige était le droit.']], plus: [['droite?', 'Il fallait préciser le côté : à droite.']] }),
    tympansNormaux: rien({ nom: 'Otoscopie', attendu: 'Tympans normaux des deux côtés.', sujet: 'tympans?|otoscopie|oreilles?|conduits?', anomalies: 'otite|bombes?|perfor\\w*|rouges?|epanchement|bouchon|cerumen|vesicules?', ok: 'libres?|propres?' }),
    purpura: signe({ nom: 'Examen de la peau', attendu: 'Purpura extensif des jambes, avec une plaque nécrotique, qui ne s’efface pas à la pression.', sujet: 'peau|cutane\\w*|purpura|taches?|petechies?|vitropression|necro\\w*', mots: 'purpura|purpurique|petechies?|ecchymotique', partiel: [['taches?|lesions?|necro\\w*|boutons?|vitropression', 'Bien vu, mais il fallait le nommer : un purpura.']] }),
    pasDePurpura: rien({ nom: 'Examen de la peau', attendu: 'Pas de purpura.', sujet: 'peau|cutane\\w*|purpura|taches?|petechies?|eruption|vitropression', anomalies: 'purpura|petechies?|taches?|lesions?|eruption|boutons?|necro\\w*' }),
    myosis: signe({ nom: 'Pupilles', attendu: 'Myosis serré des deux côtés.', sujet: 'pupill\\w*|myosis|mydriase|anisocorie|isocore\\w*', mots: 'myosis|myotiques?|(pupilles? )?(en )?tetes? d epingle|punctiformes?|pupilles? (sont )?(tres )?(serrees?|petites?|retrecies?|contractees?)', contre: [['mydriase|dilatees?', 'Les pupilles étaient toutes petites : un myosis.'], ['anisocorie|asymetri\\w*', 'Les deux pupilles étaient pareilles, toutes petites.']], partiel: [['areactives?|non reactives?', 'Il fallait surtout dire qu’elles étaient toutes petites : un myosis.']] }),
    pupillesNormales: rien({ nom: 'Pupilles', attendu: 'Pupilles symétriques et réactives.', sujet: 'pupill\\w*|myosis|mydriase|anisocorie|isocore\\w*|photomoteur', anomalies: 'mydriase|myosis|anisocorie|areactives?|asymetri\\w*|dilatees?|serrees?|non reactives?|aboli\\w*', ok: 'reactives?|symetriques?|isocores?|egales?|present\\w*' }),
    tetanos: plusieurs({ nom: 'Examen neurologique', attendu: 'Trismus et contractures du cou, du ventre et du dos, conscience normale, pas de déficit.', sujet: NEURO + '|trismus|contract\\w*|machoire|bouche|spasmes?', signes: ['trismus|ouvrir .*bouche|(bouche|machoires?) .*(bloquee?s?|serree?s?|ouvrir|fermee?)', 'contract\\w*|rigidite|raideur|raide|opisthotonos|ventre (de bois|dur)', 'spasmes?|paroxys\\w*', 'rire sardonique|sardonique'], incomplet: 'Il y avait à la fois un trismus et des contractures du cou, du ventre et du dos.' }),
    abaisseLangue: signe({ nom: 'Signe de l’abaisse-langue', attendu: 'Signe de l’abaisse-langue captif positif : il le mord et ne peut plus le lâcher.', sujet: 'abaisse langue', mots: 'positi\\w*|mord\\w*|bloque\\w*|retenu|est captif|coince\\w*' }),
    plaiePaume: signe({ nom: 'Porte d’entrée', attendu: 'Petite plaie suppurée de la paume gauche, avec une écharde.', sujet: 'plaie|echarde|porte d entree|paume', mots: 'plaie|echarde|porte d entree', contre: [['droite?', 'La plaie était à gauche.']], plus: [['paume|main|echarde', 'Il fallait préciser où : la paume gauche.']] }),
    douleurT7: signe({ nom: 'Rachis', attendu: 'Douleur à la percussion de l’épineuse de T7.', exige: true, sujet: 'rachis|rachidien\\w*|epineuses?|vertebr\\w*|dos\\b|colonne|t7|d7', mots: 'doul\\w*|sensible|algique', contre: [['cervical|lombaire', 'La douleur était au milieu du dos, en T7.']], plus: [['t7|d7|th7|thoraci\\w*|dorsa\\w*|milieu', 'Il fallait préciser le niveau : T7.']] }),
    douleurCervicale: signe({ nom: 'Rachis', attendu: 'Douleur des épineuses cervicales C5-C6, rachis dorso-lombaire indolore.', exige: true, sujet: 'rachis|rachidien\\w*|epineuses?|vertebr\\w*|cou\\b|cervic\\w*|colonne|c5|c6', mots: 'doul\\w*|sensible|algique', plus: [['c5|c6|cervic\\w*|cou\\b', 'Il fallait préciser le niveau : cervical, C5-C6.']] }),
    tonusAnal: signe({ nom: 'Toucher rectal', attendu: 'Tonus anal diminué ; prostate dure et irrégulière.', sujet: 'toucher rectal|tr\\b|tonus|sphincter\\w*|prostate', mots: '(tonus|sphincter) .*(diminu\\w*|faible|hypoton\\w*|aboli\\w*|perte|lache)|hypotonie|(diminution|baisse|perte) du tonus', partiel: [['prostate .*(dure|irreguliere|bosselee|suspecte)', 'Bien vu pour la prostate, mais il fallait surtout noter le tonus anal diminué.']] }),
    glasgow15: glasgow(15, 'Glasgow 15 (Y4 V5 M6).', 'Yeux ouverts spontanément (4), réponse claire et orientée (5), obéit aux ordres (6) : Glasgow 15.', 'conscien\\w*|orientee?|pas de confusion|lucide'),
    glasgow14Yeux: glasgow(14, 'Glasgow 14 (Y3 V5 M6).', 'Yeux ouverts à la demande (3), réponse orientée (5), obéit aux ordres (6) : Glasgow 14.', 'somnol\\w*|ralenti\\w*|orientee?'),
    glasgow13: glasgow(13, 'Glasgow 13 (Y4 V3 M6).', 'Yeux ouverts spontanément (4), mots sans rapport avec la question (3), obéit aux ordres (6) : Glasgow 13.', 'confus\\w*|desorient\\w*'),
    glasgow12: glasgow(12, 'Glasgow 12 (Y3 V4 M5).', 'Yeux ouverts à la voix (3), réponse confuse (4), repousse la douleur (5) : Glasgow 12.', 'confus\\w*|desorient\\w*|somnol\\w*'),
    glasgow11: glasgow(11, 'Glasgow 11 (Y3 V3 M5).', 'Yeux ouverts à la voix (3), mots sans rapport (3), repousse la douleur (5) : Glasgow 11.', 'confus\\w*|desorient\\w*|agite\\w*'),
    glasgow6: glasgow(6, 'Glasgow 6 (Y1 V1 M4).', 'Yeux fermés même à la douleur (1), aucun son (1), retire son bras (4) : Glasgow 6.', 'coma\\w*|inconscient\\w*'),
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
// couche (à plat), collier, coma, confus (ne suit pas les consignes), somnolent 0-1, tremble 0-1, flapping, myosis, nuque (raideur 0-1),
// paralysie (visage), barre (chute du bras), mingazzini (jambe qui tombe), regard (yeux déviés, + = sa gauche),
// trismus, babinski (true ou un côté), reflexes, bosse, piqures, purpura.
// masse (bosse du ventre, bat = battante), poulsBas (pouls des jambes), piedPale, genou (gonflé, Lachman), naevus, escarre, aine (bruit au pli de l'aine), oeilJambe (geste si on regarde la jambe),
// gestes : phrases propres à la station ; marteau : geste déclenché par le marteau.
// v : constantes de départ quand la station n'en donne pas ; palpation / percussion : ce qu'on ressent sur le thorax.
const GLOBE = [[/\b(je|j) (re)?(examine|regarde|inspecte|observe|analyse|palpe|percute|touche|mesure|fais|calcule|decris|compare)\b.*\b(hypogastre|pubis|vessie|bas ventre)\b/, 'ex_abdo'], [/\b(je|j) (re)?(examine|regarde|inspecte|observe|analyse|palpe|percute|touche|mesure|fais|calcule|decris|compare)\b.*\bprostate\b/, 'ex_tr']];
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

  // ───────── Neuro ─────────
  'neuro-hsa~examen': {
    sexe: 'F', coiffure: 'carre', hair: '#5a2f22', skin: '#e6b197', yeux: '#4f6f5a', nuque: 0.9,
    coeur: {}, poumons: { bruit: 'normal' },
    percu: { ex_meninge: 'Tu essaies de fléchir sa nuque : elle résiste d’un bloc, les épaules se soulèvent avec la tête, et elle crie. Jambes tendues levées, elle plie les genoux de douleur.' },
    constats: { ex_meninge: Constat.raideur, ex_neuro: Constat.sansDeficit, ex_glasgow: Constat.glasgow15, ex_pupilles: Constat.pupillesNormales },
  },
  'neuro-meningite~examen': {
    hair: '#3a2a20', skin: '#e2a78a', yeux: '#5b4a35', barbe: true, nuque: 1, somnolent: 0.35,
    coeur: {}, poumons: { bruit: 'normal' },
    percu: {
      ex_meninge: 'Tu essaies de fléchir sa nuque : elle résiste d’un bloc, et ses genoux se plient tout seuls. Jambes levées, il ne peut pas les garder tendues.',
      ex_glasgow: 'Il garde les yeux fermés et les ouvre quand tu lui parles. Il répond juste, lentement, et serre ta main quand tu le demandes.',
      ex_otoscopie: 'Oreille gauche : tympan gris et brillant. Oreille droite : tympan rouge, tendu vers toi, sans triangle lumineux.',
    },
    constats: { ex_meninge: Constat.raideur, ex_cutane: Constat.pasDePurpura, ex_neuro: Constat.sansDeficit, ex_glasgow: Constat.glasgow14Yeux },
  },
  'neuro-encephalite~examen': {
    sexe: 'F', coiffure: 'chignon', hair: '#8a5a3a', skin: '#e4ae93', yeux: '#5d7f8c', nuque: 0.55,
    coeur: {}, poumons: { bruit: 'normal' },
    percu: {
      ex_glasgow: 'Elle a les yeux ouverts et serre ta main quand tu lui montres le geste. Quand tu demandes la date, elle dit : « Le jardin… la porte, mercredi. »',
      ex_neuro: 'Bras tendus devant elle : regarde-les. Elle serre tes mains et pousse des deux pieds avec la même force. Tu lui montres ta montre : « C’est… le… pour l’heure, la mondre. » Un stylo : « Le… la chose, là. »',
      ex_meninge: 'Tu fléchis sa nuque : ça résiste en fin de course, et elle grimace.',
    },
    constats: { ex_neuro: Constat.aphasie, ex_glasgow: Constat.glasgow13, ex_meninge: Constat.raideur, ex_cutane: Constat.pasDePurpura },
  },
  'neuro-compression~examen': {
    hair: '#c9c4bd', skin: '#dda68a', degarni: true, yeux: '#5b6b4a', jambesNues: true, babinski: true, reflexes: 0.75,
    coeur: {}, poumons: { bruit: 'normal' },
    percu: {
      ex_neuro: 'Les bras sont forts. Il décolle à peine les jambes du lit et ne tient pas si tu appuies. Au marteau, les genoux partent d’un coup. Tu grattes la plante des pieds : regarde les gros orteils. Avec la pointe, il ne sent plus rien de net en dessous d’une ligne, un peu sous les mamelons.',
      ex_rachis: 'Tu percutes chaque vertèbre avec le doigt : au milieu du dos, sur la septième thoracique, il sursaute. Ailleurs, rien.',
      ex_tr: 'Il serre à peine ton doigt quand tu le lui demandes. En avant, la prostate est dure comme du bois et bosselée.',
      ex_membre: 'Les articulations bougent librement, mais les deux jambes n’ont presque plus de force.',
    },
    constats: { ex_neuro: Constat.medullaire, ex_rachis: Constat.douleurT7, ex_tr: Constat.tonusAnal },
  },
  'pneumo-bpco~examen': {
    hair: '#a8a199', skin: '#d8a48c', degarni: true, yeux: '#6b5a45', assise: true, tirage: true, flapping: true, somnolent: 0.4,
    coeur: {}, poumons: { bruit: ['sibilants', 'ronchi'], force: { sommetD: 0.65, sommetG: 0.65, moyenD: 0.6, moyenG: 0.6, baseD: 0.5, baseG: 0.5 } },
    percu: {
      ex_inspection: 'Tu l’observes, surtout au-dessus des clavicules et la couleur des lèvres. Il souffle comme à travers une paille, et sa tête tombe quand tu arrêtes de lui parler. À toi de conclure.',
      ex_neuro: 'Bras tendus, mains relevées, doigts écartés : regarde ses mains. Il pousse des deux côtés avec la même force.',
      ex_glasgow: 'Il garde les yeux fermés et les ouvre quand tu lui parles. Il répond juste, et serre ta main quand tu le demandes.',
    },
    constats: { ex_inspection: Constat.graviteBpco, ex_neuro: Constat.asterixis, ex_ap: Constat.sibilantsRonchi, ex_glasgow: Constat.glasgow14Yeux },
  },
  'sens-vppb~examen': {
    sexe: 'F', coiffure: 'carre', hair: '#2f211a', skin: '#d9a283', yeux: '#4a3526',
    v: { fc: 74, pas: 132, pad: 78, fr: 14, spo2: 98, temp: 36.7, gcs: 15 },
    coeur: {}, poumons: { bruit: 'normal' },
    percu: {
      ex_neuro: 'Bras tendus devant elle : regarde-les. Force et sensibilité sont les mêmes des deux côtés. Doigt sur le nez : elle vise juste. Assise, au repos, ses yeux ne bougent pas tout seuls.',
      ex_otoscopie: 'Dans les deux oreilles, le tympan est gris et brillant, avec son triangle lumineux.',
      kv_hallpike: 'Tu l’allonges d’un coup, tête en arrière et tournée à droite. Pendant 3 secondes, rien. Puis elle s’agrippe au brancard : regarde ses yeux. Ça se calme en 20 secondes. Tu refais le geste à gauche : rien ne se passe.',
    },
    constats: { kv_hallpike: Constat.hallpike, ex_neuro: Constat.sansDeficit, ex_otoscopie: Constat.tympansNormaux },
  },
  'urg-trauma-rachis~examen': {
    hair: '#1f1814', skin: '#c9946f', yeux: '#4a3526', couche: true, collier: true,
    v: { fc: 118, pas: 98, pad: 60, fr: 22, spo2: 96, temp: 36.3, gcs: 15 },
    taches: [[0.13, 0.13, true, 0.035, [0.5, 0.38, 0.6]], [0.1, 0.17, true, 0.02, [0.55, 0.42, 0.62]]],
    coeur: {}, poumons: { bruit: 'normal' },
    percu: {
      ex_abdo: 'Sous les côtes à gauche, le muscle se durcit dès que tu appuies, et il grimace. Ailleurs, le ventre s’enfonce. Regarde aussi la peau des flancs.',
      ex_rachis: 'Un collègue tient la tête dans l’axe. Tu palpes les épineuses une à une : au bas du cou, sur la cinquième et la sixième, il serre les dents. Plus bas, rien, jusqu’au sacrum.',
      ex_neuro: 'Il lève les bras et les jambes, serre tes mains et pousse des pieds avec la même force des deux côtés. Il sent ton doigt partout, périnée compris, et serre l’anus à la demande.',
      ex_meninge: 'Il porte un collier cervical : tu ne mobilises pas sa nuque.',
      ex_cutane: 'Une grande tache violacée sur le flanc gauche. Aucune plaie ne saigne.',
    },
    constats: { ex_neuro: Constat.sansDeficit, ex_rachis: Constat.douleurCervicale, ex_abdo: Constat.defenseGauche },
  },
  'urg-tetanos~examen': {
    hair: '#d6d2cc', skin: '#d59b7c', yeux: '#5d7f8c', trismus: true, nuque: 1,
    v: { fc: 108, pas: 165, pad: 95, fr: 20, spo2: 96, temp: 37.8, gcs: 15 },
    coeur: {}, poumons: { bruit: 'normal' },
    percu: {
      ex_neuro: 'Il comprend tout et répond entre ses dents : regarde sa bouche, elle s’ouvre d’un centimètre. Le cou, le ventre et le dos sont durs comme du bois. Une porte claque : tout son corps se crispe et il gémit. Il pousse avec la même force des deux côtés.',
      ex_abdo: 'Le ventre est dur partout, comme une planche, sans qu’il ait plus mal quand tu appuies.',
      ex_meninge: 'Sa nuque est bloquée dans tous les sens, et sa tête part un peu en arrière.',
      ex_rachis: 'Tout le long du dos, les muscles sont durs et saillants. Aucune vertèbre ne fait plus mal qu’une autre.',
      ex_orl: 'Tu ne vois pas la gorge : ses dents ne s’écartent que d’un centimètre.',
      ex_membre: 'Bras et jambes se plient, mais avec une résistance. Regarde aussi ses mains de près.',
      ex_plaie: 'Tu cherches de la tête aux pieds. Au creux de la main gauche : une petite croûte, du pus quand tu appuies, et un bout de bois dessous.',
      tn_abaisse: 'Tu touches le fond de la bouche avec l’abaisse-langue : au lieu d’avoir un haut-le-cœur, il referme les mâchoires dessus et ne les rouvre plus.',
    },
    constats: { ex_neuro: Constat.tetanos, tn_abaisse: Constat.abaisseLangue, ex_plaie: Constat.plaiePaume },
  },
  'urg-hypoglycemie~examen': {
    hair: '#8f867c', skin: '#e0a78c', yeux: '#5b6b4a', corpulence: 0.5, tremble: 1, confus: true,
    coeur: {}, poumons: { bruit: 'normal' },
    percu: {
      ex_glasgow: 'Il ouvre les yeux quand tu l’appelles. Il lâche des mots sans rapport avec tes questions. Il ne suit aucun ordre, mais quand tu lui pinces le trapèze, sa main vient chercher la tienne.',
      ex_neuro: 'Il ne suit pas tes consignes. Quand tu le pinces, il bouge les deux bras et les deux jambes aussi fort d’un côté que de l’autre. Les réflexes sont les mêmes à droite et à gauche.',
    },
    constats: { ex_glasgow: Constat.glasgow11, ex_neuro: Constat.sansDeficit, ex_pupilles: Constat.pupillesNormales },
  },
  'urg-opiaces~examen': {
    hair: '#4a3526', skin: '#dba488', yeux: '#5d7f8c', coma: true, myosis: true, piqures: true,
    coeur: {}, poumons: { bruit: 'normal', force: { sommetD: 0.45, sommetG: 0.45, moyenD: 0.4, moyenG: 0.4, baseD: 0.35, baseG: 0.35 } },
    percu: {
      ex_glasgow: 'Tu l’appelles, tu lui pinces le trapèze : ses yeux restent fermés, aucun son ne sort. Son bras se replie pour s’éloigner de ta main.',
      ex_pupilles: 'Tu lui soulèves les paupières et tu passes la lampe d’un œil à l’autre : regarde bien ses pupilles.',
      ex_neuro: 'Il ne répond pas. Quand tu le pinces, les quatre membres se retirent avec la même force.',
      ex_cutane: 'Aux deux plis du coude, des points rouges alignés sur le trajet des veines. Rien ailleurs.',
      ex_orl: 'Tu ouvres sa bouche : rien ne l’encombre.',
      ex_membre: 'Bras et jambes sont mous, ils retombent quand tu les lâches, pareil des deux côtés.',
    },
    constats: { ex_glasgow: Constat.glasgow6, ex_pupilles: Constat.myosis, ex_neuro: Constat.sansDeficit },
  },
  'urg-purpura~examen': {
    hair: '#6b4526', skin: '#e4ad90', yeux: '#4f6f86', jambesNues: true, purpura: true, marbrures: true,
    coeur: {}, poumons: { bruit: 'normal' },
    percu: {
      ex_cutane: 'Tu le déshabilles entièrement : regarde ses jambes de près. Tu appuies un verre sur une tache : sa couleur ne change pas.',
      ex_inspection: 'Tu l’observes de la tête aux pieds, jambes comprises. Tu appuies sur un ongle : il met 4 secondes à redevenir rose.',
      ex_meninge: 'Tu fléchis sa nuque : le menton touche presque le sternum, sans blocage.',
    },
    constats: { ex_cutane: Constat.purpura, ex_meninge: Constat.pasDeRaideur, ex_glasgow: Constat.glasgow15 },
  },
  'urg-tc-avk~examen': {
    sexe: 'F', coiffure: 'chignon', hair: '#dedad4', skin: '#e6b89f', yeux: '#6d7f8a', somnolent: 0.5, bosse: [-0.058, 0.168, 0.018, 0.024, true],
    coeur: {}, poumons: { bruit: 'normal' },
    percu: {
      ex_glasgow: 'Elle garde les yeux fermés et les ouvre quand tu lui parles. Elle te dit son nom, le lieu et la date, puis se rendort. Elle serre ta main quand tu le demandes.',
      ex_neuro: 'Bras tendus devant elle : regarde-les. Elle serre tes deux mains aussi fort l’une que l’autre et sent ton doigt partout. Sous les cheveux, au-dessus de l’oreille droite, une bosse molle.',
    },
    constats: { ex_glasgow: Constat.glasgow14Yeux, ex_neuro: Constat.sansDeficit, ex_pupilles: Constat.pupillesNormales },
  },
  'urg-ethylisme~examen': {
    hair: '#7a4a28', skin: '#e6ab8d', yeux: '#4f6f5a', somnolent: 0.35, confus: true, bosse: [0.036, 0.158, 0.078, 0.021, false],
    coeur: {}, poumons: { bruit: 'normal' },
    percu: {
      ex_glasgow: 'Il sent l’alcool. Il ouvre les yeux quand tu l’appelles fort, te répond par phrases mais se croit encore à la soirée. Il ne suit pas les ordres, mais repousse ta main quand tu lui pinces le trapèze.',
      ex_neuro: 'Il ne suit pas tes consignes. Quand tu le pinces, il bouge les quatre membres avec la même force. Les réflexes sont les mêmes des deux côtés. Regarde aussi son front.',
    },
    constats: { ex_glasgow: Constat.glasgow12, ex_neuro: Constat.sansDeficit, ex_pupilles: Constat.pupillesNormales },
  },
  'neuro-avc~examen': {
    hair: '#d2cdc6', skin: '#e2a88c', degarni: true, yeux: '#5d7f8c', jambesNues: true, irregulier: true,
    paralysie: 'D', barre: { D: 1.6, G: 0 }, mingazzini: 'D', regard: 1, babinski: 'D',
    coeur: {}, poumons: { bruit: 'normal' }, marteau: 'av_reflexes',
    gestes: [
      [/\b(nihss|score neurologique)\b/, 'av_nihss'],
      [/\b(langage|parole|nomme[rz]|repete[rz]|denommer|denomination|stylo|ordres? simples?|fermez les yeux|comprehension|aphasie)\b/, 'av_langage'],
      [/\b(visage|faciale?|souri\w*|dents|joues|sourcils|grimace)\b/, 'av_face'],
      [/\b(regard|oculomot\w*|oculaires?|suivez|poursuite|suivre)\b/, 'av_regard'],
      [/\b(champs? visuels?|menace|hemianopsie)\b/, 'av_champ'],
      [/\b(barre|mingazzini|force|motricite|deficit moteur|serre[rz]|(leve|tende|tend)\w* .*(bras|jambes?|mains?)|bras tendus)\b/, 'av_moteur'],
      [/\b(sensibilite|sensitif|pique\w*)\b/, 'av_sens'],
      [/\b(reflexes?|babinski|plantaires?|plante)\b/, 'av_reflexes'],
    ],
    percu: {
      ex_neuro: 'Il ne parle presque plus et ne comprend pas tes phrases : mime les gestes. Demande-les un par un : langage, regard, champ visuel, visage, bras et jambes, sensibilité, réflexes.',
      ex_inspection: 'Il est éveillé, dans son lit. Regarde son visage, ses yeux et la position de ses bras. À toi de décrire ce que tu vois.',
      ex_glasgow: 'Il a les yeux ouverts. Il dit des mots qui ne vont pas avec tes questions. Il imite les gestes que tu lui montres.',
      ex_membre: 'Aucune déformation. Tu soulèves les deux bras et tu lâches : le gauche se pose doucement, le droit tombe comme un poids.',
      av_langage: 'Tu lui montres un stylo : « Le… tabou, là, la tatole. » Tu dis « fermez les yeux » : il te regarde sans rien faire. Tu mimes le geste : il t’imite. Il n’arrive pas à répéter un mot.',
      av_face: 'Tu lui mimes un grand sourire, puis les sourcils levés : regarde les deux côtés, en bas puis en haut.',
      av_moteur: 'Tu mimes le geste : les deux bras tendus, puis les deux jambes levées. Regarde ce que fait chaque côté. Quand tu lui prends les mains, seule la gauche serre.',
      av_regard: 'Regarde d’abord où se posent ses yeux au repos. Puis tu bouges ton doigt vers sa gauche, et vers sa droite : regarde jusqu’où ils vont.',
      av_champ: 'Tu approches vite ta main, un œil après l’autre. Quand elle arrive par sa gauche, il cligne. Quand elle arrive par sa droite, rien.',
      av_sens: 'Tu piques doucement. À gauche, il retire aussitôt le bras et la jambe. À droite, il grimace à peine, et avec retard.',
      av_reflexes: 'Au marteau, ça répond des deux côtés. Tu grattes la plante de chaque pied : regarde les gros orteils, l’un puis l’autre.',
      av_nihss: 'Tu reprends la grille item par item : vigilance, questions, ordres mimés, regard, champ visuel, visage, bras, jambes, ataxie, sensibilité, langage, articulation, négligence. À toi de donner le total.',
    },
    constats: { av_langage: Constat.aphasieAvc, av_face: Constat.faceCentraleDroite, av_moteur: Constat.hemiplegieDroite, av_regard: Constat.regardGauche, av_champ: Constat.hlhDroite, av_sens: Constat.hypoesthesieDroite, av_reflexes: Constat.babinskiDroit, ex_ac: Constat.irregulier, ex_pouls: Constat.poulsIrregulier, av_nihss: Constat.nihss14 },
  },
  'cardio-aomi~examen': {
    hair: '#8d8a86', skin: '#dba184', yeux: '#5b6b4a', degarni: true, jambesNues: true, piedPale: 'D', oeilJambe: 'ex_membre',
    poulsBas: { femoral: { D: 0.85, G: 1 }, poplite: { D: 0, G: 0.9 }, pedieux: { D: 0, G: 0.85 } }, coeur: {}, poumons: { bruit: 'normal' },
    gestes: [[/\b(je|j) (re)?(examine|regarde|inspecte|observe|analyse|palpe|percute|touche|mesure|fais|calcule|decris|compare)\b.*\bindex de pression/, 'ex_ips'], [/\b(je|j) (re)?(examine|regarde|inspecte|observe|analyse|palpe|percute|touche|mesure|fais|calcule|decris|compare)\b.*\b(jambes?|pieds?|orteils)\b/, 'ex_membre']],
    aine: { D: 'Au pli de l’aine droit : un bruit de soufflet à chaque battement.', G: 'Au pli de l’aine gauche : deux petits chocs sourds, rien entre les deux.' },
    percu: {
      ex_membre: 'Tu poses une main sur chaque pied : le droit est plus frais que l’autre. Tu écartes les orteils et tu regardes les talons : la peau et les ongles sont intacts.',
      ex_ips: 'Brassard à la cheville, sonde Doppler sur le pied. Pression systolique : 152 au bras, 94 à la cheville droite, 144 à la cheville gauche. À toi de calculer.',
      ex_mollets: 'Les deux mollets sont souples. Il n’a pas mal, là, au repos.',
    },
    constats: { ex_pouls: Constat.poulsAbolisDroite, ex_ips: Constat.ips, ex_membre: Constat.piedFroid, ex_ac: Constat.coeurNormal },
  },
  'gastro-hdh~examen': {
    hair: '#6e675f', skin: '#dda58a', yeux: '#4a3526', barbe: true, coeur: {}, poumons: { bruit: 'normal' }, pouls: { D: 0.45, G: 0.45 },
    percu: {
      ex_inspection: 'Tu l’observes de la tête aux pieds, puis tu abaisses une paupière : l’intérieur est presque blanc. À toi de décrire.',
      ex_abdo: 'Au creux de l’estomac, il dit que ça fait mal quand tu appuies, mais le muscle reste mou. Ailleurs, le ventre s’enfonce. Les flancs sonnent creux.',
      ex_foie: 'Tu regardes ses yeux, ses paumes, son thorax et son ventre : le blanc des yeux est blanc, aucun petit vaisseau en étoile, aucune veine qui ressort. Tu ne sens pas le bord du foie sous les côtes.',
      ex_tr: 'Tu retires ton doigt : le gant est couvert d’une matière noire comme du goudron, collante, à l’odeur très forte.',
    },
    constats: { ex_foie: Constat.pasHepatopathie, ex_tr: Constat.melena, ex_inspection: Constat.paleurSueurs },
  },
  'nephro-rau~examen': {
    hair: '#cfcac3', skin: '#dfa88c', yeux: '#5d7f8c', degarni: true, coeur: {}, poumons: { bruit: 'normal' }, gestes: GLOBE, masse: { x: 0, y: 0.066, w: 0.056, h: 0.034, amp: 0.05 },
    percu: {
      ex_abdo: 'Au-dessus du pubis, quelque chose de rond et de tendu remonte presque jusqu’au nombril. Tu percutes : ça sonne plein. Tu appuies : il grimace et dit que ça lui donne envie d’uriner. Ailleurs, le ventre s’enfonce.',
      ex_tr: 'À travers la paroi, la prostate dépasse largement ton doigt. Elle est élastique, lisse, sans bosse, et il n’a pas mal quand tu appuies. Le rectum est plein de matières compactes.',
      ex_neuro: 'Il pousse des deux pieds avec la même force. Les réflexes répondent des deux côtés. Il sent ton doigt partout, périnée compris, et serre l’anus à la demande.',
    },
    constats: { ex_abdo: Constat.globe, ex_tr: Constat.prostate, ex_neuro: Constat.sansDeficit },
  },
  'sens-melanome~examen': {
    hair: '#b9793f', skin: '#efc0a6', yeux: '#5f8fb0', naevus: true,
    gestes: [[/\b(je|j) (re)?(examine|regarde|inspecte|observe|analyse|palpe|percute|touche|mesure|fais|calcule|decris|compare)\b.*\bautres\b/, 'km_vilain'], [/\b(je|j) (re)?(examine|regarde|inspecte|observe|analyse|palpe|percute|touche|mesure|fais|calcule|decris|compare)\b.*\b(toute? (la|le) (peau|corps)|reste de la peau|entierement)\b/, 'km_tegument'], [/\b(je|j) (re)?(examine|regarde|inspecte|observe|analyse|palpe|percute|touche|mesure|fais|calcule|decris|compare)\b.*\b(lesion|tache|grain de beaute|naevus)\b(?!.*\bautres\b)/, 'km_abcde']],
    coeur: {}, poumons: { bruit: 'normal' },
    v: { fc: 72, pas: 128, pad: 78, fr: 14, spo2: 99, temp: 36.7, gcs: 15 },
    percu: {
      km_abcde: 'Regarde sa forme, son bord et ses couleurs. La règle indique 9 mm. Il te dit qu’elle n’était pas comme ça l’an dernier. Au dermoscope : un quadrillage brun désordonné, et une zone bleutée comme derrière un verre dépoli.',
      km_vilain: 'Regarde les autres grains de beauté de son dos, puis reviens à celui-là.',
      km_tegument: 'Il se met en sous-vêtements. Tu regardes tout : cuir chevelu, plis, paumes, plantes, ongles. Partout, des petits grains de beauté ronds, d’un seul brun.',
      ex_cutane: 'Il se met en sous-vêtements. Tu regardes toute la peau. Une tache du dos attire l’œil : approche-toi.',
      ex_ganglions: 'Tu palpes les aisselles, les aines et le cou : rien ne roule sous tes doigts.',
    },
    constats: { km_abcde: Constat.abcde, km_vilain: Constat.vilainCanard, km_tegument: Constat.pasAutreLesion, ex_ganglions: Constat.pasAdenopathie },
  },
  'loco-lca~examen': {
    hair: '#3b2a1e', skin: '#dca184', yeux: '#5b6b4a', jambesNues: true, genou: 'D', oeilJambe: 'ex_membre', coeur: {}, poumons: { bruit: 'normal' },
    v: { fc: 68, pas: 122, pad: 72, fr: 14, spo2: 99, temp: 36.7, gcs: 15 },
    percu: {
      ex_membre: 'Regarde la forme des deux genoux. À droite, tu chasses le liquide vers le bas puis tu appuies sur la rotule : elle s’enfonce, touche l’os et rebondit. À gauche, elle ne bouge pas. L’axe des jambes est droit.',
      lc_lachman: 'Genou à peine plié, tu tires le tibia vers l’avant, à droite puis à gauche : regarde jusqu’où il part. À gauche, ça bute net. À droite, tu ne sens pas de butée franche.',
      lc_lateral: 'Tu pousses le genou droit en dedans, puis en dehors : il ne s’ouvre pas. Tu presses le bord de l’articulation : côté intérieur, il retire sa jambe ; côté extérieur, rien.',
    },
    constats: { ex_membre: Constat.epanchement, lc_lachman: Constat.lachman, lc_lateral: Constat.interligneInterne },
  },
  'medgen-escarre~examen': {
    sexe: 'F', coiffure: 'chignon', hair: '#e2ded8', skin: '#ebc2aa', yeux: '#6d7f8a', jambesNues: true, escarre: true, oeilJambe: 'es_peau', gestes: [[/\b(je|j) (la |le )?(re)?pese\b/, 'ex_constantes']], coeur: {}, poumons: { bruit: 'normal' },
    v: { fc: 84, pas: 128, pad: 70, fr: 16, spo2: 96, temp: 37.2, gcs: 15 },
    percu: {
      es_peau: 'Regarde le bas de son dos, juste au-dessus des fesses. Tu appuies un doigt dessus et tu le retires : la couleur n’a pas changé. Au bord, une petite poche de liquide clair d’un centimètre. Aux talons, la peau est rose, et blanchit sous ton doigt.',
      ex_tr: 'Ton doigt bute tout de suite sur une grosse boule compacte qui remplit le rectum. Un peu de liquide passe autour.',
      ex_cutane: 'Tu regardes toute la peau. Elle est fine et sèche. Va voir de près les endroits qui appuient sur le matelas.',
      ex_membre: 'Tu ne forces pas sur la hanche opérée : la cicatrice est propre. Regarde aussi les talons.',
    },
    constats: { es_peau: Constat.escarre, ex_tr: Constat.fecalome },
  },
  'medgen-erection~examen': {
    hair: '#4c4038', skin: '#d99c7e', yeux: '#4a3526', corpulence: 0.75, jambesNues: true, coeur: {}, poumons: { bruit: 'normal' },
    v: { fc: 78, pas: 156, pad: 94, fr: 14, spo2: 97, temp: 36.7, gcs: 15 },
    poulsBas: { femoral: { D: 0.9, G: 0.9 }, poplite: { D: 0.6, G: 0.6 }, pedieux: { D: 0.22, G: 0.22 } },
    percu: { ex_testicule: 'Derrière le rideau, avec son accord : les deux testicules ont le même volume, celui d’un adulte, fermes, sans boule. Ses seins ne sont pas gonflés.' },
    constats: { ex_pouls: Constat.pedieuxFaibles, ex_testicule: Constat.testiculesNormaux },
  },
  'urg-globe~examen': {
    hair: '#e4e1dc', skin: '#e2ad92', yeux: '#6d7f8a', degarni: true, confus: true, coeur: {}, poumons: { bruit: 'normal' }, gestes: GLOBE, masse: { x: 0, y: 0.068, w: 0.058, h: 0.036, amp: 0.05 },
    percu: {
      ex_abdo: 'Au-dessus du pubis, quelque chose de rond et de tendu remonte vers le nombril. Tu percutes : ça sonne plein. Dès que tu appuies, il s’agite et repousse ta main. Ailleurs, le ventre s’enfonce.',
      ex_tr: 'À travers la paroi, la prostate dépasse largement ton doigt. Elle est élastique, lisse, sans bosse, et il ne réagit pas quand tu appuies. Le rectum est plein de matières compactes.',
      ex_neuro: 'Il se croit chez lui, en 1987. Il serre tes deux mains aussi fort l’une que l’autre et pousse avec les deux pieds. Son visage bouge pareil des deux côtés.',
      ex_glasgow: 'Il a les yeux ouverts. Il te répond par des phrases, mais se croit chez lui, en 1987. Il serre ta main quand tu le lui demandes.',
    },
    constats: { ex_abdo: Constat.globe, ex_neuro: Constat.sansDeficit, ex_tr: Constat.prostate, ex_glasgow: Constat.glasgow14 },
  },
  'urg-aaa~examen': {
    hair: '#a8a39c', skin: '#d99f82', yeux: '#5d7f8c', degarni: true, corpulence: 0.35, jambesNues: true, marbrures: true, coeur: {}, poumons: { bruit: 'normal' },
    masse: { x: 0.02, y: 0.135, w: 0.034, h: 0.036, amp: 0.016, bat: 0.018 }, pouls: { D: 0.4, G: 0.4 },
    poulsBas: { femoral: { D: 0.3, G: 0.3 }, poplite: { D: 0.18, G: 0.18 }, pedieux: { D: 0.12, G: 0.12 } },
    percu: {
      ex_inspection: 'Tu l’observes de la tête aux pieds, jambes comprises. Ses mains sont froides et moites. À toi de décrire.',
      ex_abdo: 'Le ventre est gonflé. Pose les yeux autour du nombril. Tu mets une main de chaque côté : à chaque battement du cœur, tes mains s’écartent. Il a mal quand tu appuies.',
      ex_lombaires: 'Il montre le côté gauche du bas du dos. Quand tu tapotes, la douleur ne change pas.',
    },
    constats: { ex_abdo: Constat.masseBattante, ex_pouls: Constat.femorauxFaibles, ex_inspection: Constat.marbrures },
  },
};
