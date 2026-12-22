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
  return {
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
};
