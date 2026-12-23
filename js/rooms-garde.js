// Chambres 3D des cas complets (Mode garde et cas lancés seuls) qui n'ont pas de station d'examen en chambre (les autres reprennent js/rooms.js).
// Mêmes règles : percu = ce qu'on ressent, SANS conclure ; constats = ce que l'étudiant doit dire lui-même.
// Signes visibles ajoutés : ictere, mollet (côté gonflé), facePeri (paralysie faciale périphérique), convulse, brasBrules, plaieMain, cheville, bosseAine, court (jambe raccourcie),
// sequence : gestes montrés l'un après l'autre pendant l'examen neurologique.
const [ROOMS_GARDE, OUTILS_GARDE] = (() => {
  const { signe, rien, plusieurs, glasgow, POUMON, COEUR, INSPECTION, NEURO, DEFICIT, DEUX, DESHY, JUG } = Constat.outils, C = Constat;
  const ABDO = 'abdom\\w*|ventre|defense|contracture|murphy|mc ?burney|blumberg|fosse iliaque|hypochondre|epigastr\\w*', LOMB = 'lombaires?|giordano|fosses?|ebranlement|flancs?', MOLLET = 'mollets?|jambes?|oedemes?|godet|phlebite|thrombose|tvp';
  const cotes = c => (c === 'D' ? ['droite?', 'gauche', 'à droite', 'droite'] : ['gauche', 'droite?', 'à gauche', 'gauche']);
  // Fabriques
  const lombaire = c => { const [ok, ko, a, m] = cotes(c); return signe({ nom: 'Fosses lombaires', attendu: `Douleur à l’ébranlement de la fosse lombaire ${m}.`, sujet: LOMB, exige: true, mots: 'doul\\w*|sensible|positi\\w*', contre: [[`${ko}(?! (est )?(indolore|normale?|libre))`, `C’était ${a}.`]], plus: [[ok, `Il fallait préciser le côté : ${a}.`]] }); };
  const foyer = (c, tubaire) => { const [ok, ko, a, m] = cotes(c); return signe({ nom: 'Auscultation pulmonaire', attendu: `Foyer de crépitants à la base ${m}${tubaire ? ', avec souffle tubaire' : ''}.`, sujet: POUMON, mots: 'crepitants?|souffle tubaire|rales?|foyer', autres: 'sibilants?|sifflements?', contre: [[ko, `Le foyer était ${a}.`], ['bilatera\\w*|deux (bases|cotes|champs|poumons)', 'Le foyer était d’un seul côté.']], plus: [[ok, `Il fallait préciser le côté : ${a}.`]] }); };
  const diminue = (c, plusTxt = '') => { const [ok, ko, a, m] = cotes(c); return signe({ nom: 'Auscultation pulmonaire', attendu: `Murmure vésiculaire diminué ${a}${plusTxt}.`, exige: true, sujet: POUMON, mots: 'diminu\\w*|aboli\\w*|abolition|faible|asymetri\\w*|absente?|moins (fort|bien|intense)', contre: [[ko, `C’était ${a}.`]], plus: [[ok, `Il fallait préciser le côté : ${a}.`]] }); };
  const mollet = signe({ nom: 'Mollets', attendu: 'Mollet gauche augmenté de volume et douloureux.', sujet: MOLLET, exige: true, mots: 'gonfle\\w*|gros\\w*|augmente\\w*|oedeme\\w*|oedematie\\w*|volume|asymetri\\w*|phlebite|thrombose|tvp|doul\\w*|tendu|inflammatoire|godet', contre: [['droite?', 'C’était à gauche.'], ['bilatera\\w*|deux', 'Un seul mollet était gonflé, le gauche.']], plus: [['gauche', 'Il fallait préciser le côté : à gauche.']] });
  const defense = (lieu, re, ko, pq) => signe({ nom: 'Abdomen', attendu: `Défense ${lieu}.`, sujet: ABDO, mots: 'defense|murphy( est)? positif|blumberg( est)? positif', contre: [[ko, pq], ['contracture|ventre de bois', 'C’était une défense localisée, pas une contracture.']], plus: [[re, `Il fallait préciser où : ${lieu}.`]], partiel: [['doul\\w*|sensib\\w*', 'Bien vu pour la douleur, mais le muscle se durcissait sous la main : c’est une défense.']] });
  const sensible = (lieu, re, extra = '') => signe({ nom: 'Abdomen', attendu: `Sensibilité ${lieu}, sans défense${extra}.`, sujet: ABDO, mots: 'sensib\\w*|doul\\w*|algique', autres: 'defense|contracture|masses?', plus: [[re, `Il fallait préciser où : ${lieu}.`]], partiel: [['souple|depressible', 'Souple, oui, mais il fallait dire où c’était sensible.']] });
  const souple = rien({ nom: 'Abdomen', attendu: 'Abdomen souple, sans défense.', sujet: ABDO, anomalies: 'defense|contracture|masses?|distendu|ballonne\\w*|globe', ok: 'souple|depressible' });
  const sansTurgescence = rien({ nom: 'Jugulaires', attendu: 'Pas de turgescence jugulaire.', sujet: JUG, anomalies: 'turgescen\\w*|reflux hepato( jugulaire)?|rhj|gonfle\\w*|dilate\\w*', ok: 'plates?|non (turgescentes?|visibles?)' });
  const poulsPresents = (attendu, sujet = 'pouls|pedieux|tibia\\w*|femora\\w*|radia\\w*|recoloration|vasculaire') => rien({ nom: 'Pouls', attendu, sujet, anomalies: 'aboli\\w*|absents?|faibles?|diminue\\w*|asymetri\\w*|non percus?|masse( battante)?|deficit', ok: 'presents?|percus?|symetriques?|bien frappes?|conserves?' });
  const ictere = signe({ nom: 'Foie et peau', attendu: 'Ictère cutanéomuqueux.', sujet: 'icter\\w*|jaun\\w*|foie|hepat\\w*|conjonctiv\\w*|peau|yeux', mots: 'icter\\w*|jaun\\w*' });
  const sansIctere = rien({ nom: 'Foie et peau', attendu: 'Pas d’ictère.', sujet: 'icter\\w*|jaun\\w*|foie|hepat\\w*|conjonctiv\\w*', anomalies: 'icter\\w*|jaun\\w*|hepatomegalie' });
  const deshy = (attendu, nom = 'Hydratation') => plusieurs({ nom, attendu, sujet: 'hydrat\\w*|deshydrat\\w*|muqueuses?|pli|trc\\b|fontanelle', signes: DESHY, incomplet: 'Il fallait le mot « déshydratation » et au moins un signe (muqueuses sèches, pli cutané, yeux cernés…).' });
  const deshySeche = signe({ nom: 'Hydratation', attendu: 'Déshydratation : muqueuses sèches.', sujet: 'hydrat\\w*|deshydrat\\w*|muqueuses?|langue|bouche', mots: 'deshydrat\\w*|(muqueuses?|langue|bouche|levres?)( \\w+){0,2} seches?' });
  const tachy = signe({ nom: 'Auscultation cardiaque', attendu: 'Tachycardie régulière, sans souffle.', sujet: COEUR + '|tachycard\\w*|rythme', mots: 'tachycard\\w*|rapides?|accelere\\w*', autres: 'souffles?|galop|frottement|irregulier\\w*' });
  const brady = signe({ nom: 'Auscultation cardiaque', attendu: 'Bradycardie régulière.', sujet: COEUR + '|bradycard\\w*|rythme', mots: 'bradycard\\w*|lente?s?|ralenti\\w*', autres: 'souffles?|galop|frottement|irregulier\\w*' });
  const raccourci = plusieurs({ nom: 'Jambe droite', attendu: 'Membre inférieur droit raccourci, en rotation externe, douleur à la mobilisation de la hanche.', sujet: 'jambe|membre|hanche|pied|femur|raccourci\\w*|rotation', signes: ['raccourci\\w*|plus courte?', 'rotation( \\w+){0,2} (externe|exterieur)|(pied|jambe)( \\w+){0,4} (dehors|exterieur)', 'abduction', 'doul\\w*|impotence'], incomplet: 'Il fallait au moins deux signes parmi : raccourcissement, rotation externe, abduction, douleur de la hanche.' });
  // Une phrase franchement fausse (mauvais côté, examen dit normal) l'emporte sur le reste
  const sauf = (k, re, pourquoi) => ({ ...k, juge: n => (re.test(n) ? { note: 0, pourquoi } : k.juge(n)) });
  const pulmo = (champs, bruit = 'normal') => ({ bruit, champs });
  const base = o => ({ coeur: {}, poumons: { bruit: 'normal' }, ...o });
  const REG = '(je|j) (re)?(examine|regarde|inspecte|observe|analyse|palpe|percute|touche|mesure|teste|verifie|cherche|recherche|fais|compare|decris)', geste = (mots, id) => [new RegExp('\\b' + REG + '\\b.*\\b(' + mots + ')'), id];
  const JAMBE = [geste('jambes?|pieds?|cuisses?|orteils|hanches?|chevilles?', 'ex_membre')], MAIN = [geste('mains?|doigts?|plaies?|tendons?', 'ex_plaie')];
  const enfant = o => base({ gestes: G_ENFANT, tonus: 0.6, ...o });

  const morsure = { nom: 'Plaies', attendu: 'Deux plaies punctiformes profondes du dos de la main gauche, sans atteinte des tendons ni des nerfs.', juge(n) {
    if (!/\b(plaies?|morsures?|punctiformes?|tendons?|tendin\w*|extension|sensibilite|nerfs?)\b/.test(n)) return null;
    if (/\bmain droite\b/.test(n)) return { note: 0, pourquoi: 'C’était la main gauche.' };
    const intact = /\b(pas|sans|ni|aucune|absence)\b.*\b(tendons?|tendin\w*|nerfs?|nerveuse|deficit|hypoesthes\w*)\b/.test(n) || /\b(tendons?|extension|sensibilite|mobilite)\b.*\b(intacte?s?|normale?s?|conservee?s?|respectee?s?|presente?)\b/.test(n);
    if (!intact && /\b(section|atteinte|lesion|hypoesthes\w*|deficit)\b/.test(n)) return { note: 0, pourquoi: 'Elle tendait tous les doigts et sentait partout : tendons et nerfs intacts.' };
    const p = /\b(plaies?|morsures?|punctiformes?)\b/.test(n);
    return p && intact ? { note: 1 } : { note: 0.5, pourquoi: p ? 'Il fallait dire si les tendons et les nerfs étaient touchés.' : 'Il fallait aussi décrire les deux plaies profondes.' };
  } };

  const R = {
    // ───────── Adultes, tri 1 ─────────
    'urg-anaphylaxie': base({
      sexe: 'F', coiffure: 'queue', hair: '#7a4a28', skin: '#ecb49c', yeux: '#4f6f5a', levres: '#d8675f', tirage: true, pouls: { D: 0.25, G: 0.25 }, jambesNues: true,
      signes: [{ t: 'urticaire', sur: 'trunk', en: [0, 0.12], w: 0.25, h: 0.17, g: 'ex_cutane' }, { t: 'urticaire', sur: 'armD', en: [0.17, 0], w: 0.11, h: 0.24, g: 'ex_cutane' }, { t: 'urticaire', sur: 'armG', en: [0.2, 0], w: 0.11, h: 0.26, g: 'ex_cutane', bis: true }, { t: 'urticaire', sur: 'trunk', en: [0, 0.415], w: 0.24, h: 0.08, g: 'ex_cutane', bis: true }, { t: 'urticaire', sur: 'legD', en: [0.45, 0], w: 0.16, h: 0.3, g: 'ex_cutane', bis: true }, { t: 'urticaire', sur: 'legG', en: [0.5, 0], w: 0.16, h: 0.3, g: 'ex_cutane', bis: true }, { t: 'urticaire', sur: 'trunk', en: [0, 0.14, false], w: 0.24, h: 0.14, g: 'ex_cutane', bis: true }],
      poumons: { bruit: 'sibilants', force: { baseD: 0.7, baseG: 0.7 } },
      percu: {
        ex_inspection: 'Tu l’observes de la tête aux pieds, ventre découvert. Elle est agitée et se gratte. Regarde sa peau et sa bouche, puis le creux au-dessus de ses clavicules. À toi de décrire.',
        ex_orl: 'Ses lèvres ont doublé de volume. Au fond de la gorge, la luette est pâle, tendue, comme une goutte d’eau. Sa voix est rauque.',
        ex_cutane: 'Regarde son ventre, ses bras et ses jambes : ça la démange partout. Passe le doigt, puis appuie : tu sens un relief, et la couleur s’efface. Sur l’avant-bras droit, un petit point rouge, sans dard.',
        ex_abdo: 'Le ventre s’enfonce partout, elle dit que c’est désagréable dans tous les cadrans.', ex_hydratation: 'Ses mains sont fraîches. Tu appuies sur un ongle : la couleur met 4 secondes à revenir.',
        ex_glasgow: 'Elle a les yeux ouverts, te dit son nom, où elle est et la date, et serre ta main. Elle a très peur.',
      },
      constats: {
        ex_inspection: signe({ nom: 'Inspection', attendu: 'Urticaire géante, œdème des lèvres et des paupières, pâleur et sueurs.', sujet: INSPECTION + '|urticaire|plaques?|oedemes?|levres?|eruption', mots: 'urticaire|oedeme( \\w+){0,3} (visage|levres?|paupieres?|quincke|face)|angio ?oedeme|quincke|(plaques?|eruption)( \\w+){0,3} (urticari\\w*|prurigineuse\\w*)', partiel: [['plaques?|eruption|rougeurs?|sueurs?|pale\\w*|tirage|gonfle\\w*', 'Bien vu, mais il fallait nommer l’urticaire et l’œdème du visage.']] }),
        ex_ap: C.sibilants, ex_orl: signe({ nom: 'Gorge', attendu: 'Œdème des lèvres et de la luette, voix modifiée.', sujet: 'orl\\b|gorge|luette|levres?|voix|dysphon\\w*|oedeme', mots: 'oedeme\\w*|gonfle\\w*|quincke|dysphon\\w*' }),
      },
    }),
    'neuro-eme': base({
      hair: '#4a3526', skin: '#dca184', yeux: '#4a3526', convulse: true, coma: true, couche: true,
      percu: {
        ex_glasgow: 'Tu l’appelles, tu lui pinces le trapèze : ses yeux restent fermés. Il grogne. Ses bras se raidissent en extension, entre les secousses.',
        ex_neuro: 'Regarde-le : les quatre membres se raidissent et secouent en rythme, des deux côtés. Tu ne peux tester ni la force ni les réflexes. Un peu de sang au coin de la bouche, sur le bord de la langue.',
        ex_pupilles: 'Tu lui soulèves les paupières et tu passes la lampe : les deux pupilles se resserrent, moyennes, pareilles.', ex_inspection: 'Tu l’observes de la tête aux pieds : ses membres, son visage, la couleur de ses lèvres. À toi de décrire.',
        ex_orl: 'Sa mâchoire est serrée. Un peu de salive mêlée de sang, une entaille sur le côté de la langue.', ex_membre: 'Tu ne peux pas mobiliser ses membres : ils se raidissent et secouent.', ex_meninge: 'Impossible de juger sa nuque pendant les secousses.',
      },
      constats: { ex_glasgow: glasgow(5, 'Glasgow 5 (Y1 V2 M2).', 'Yeux fermés même à la douleur (1), grognements (2), bras en extension (2) : Glasgow 5.', 'coma\\w*|inconscient\\w*'), ex_neuro: signe({ nom: 'Examen neurologique', attendu: 'Crise tonico-clonique généralisée en cours, morsure latérale de langue.', sujet: NEURO + '|convuls\\w*|crise|secousses?|clon\\w*|tonico\\w*|morsure', mots: 'convuls\\w*|crise|tonico clon\\w*|clonies|cloniques?|secousses?|etat de mal|morsure' }) },
    }),
    'cardio-tv': base({
      hair: '#b9b2a8', skin: '#dba184', degarni: true, yeux: '#5b6b4a', poumons: pulmo({ baseD: 'crepitants', baseG: 'crepitants' }),
      constats: { ex_ac: tachy, ex_ap: signe({ nom: 'Auscultation pulmonaire', attendu: 'Quelques crépitants aux deux bases.', sujet: POUMON, mots: 'crepitants?|rales?', autres: 'sibilants?|sifflements?|ronchis?', plus: [[DEUX + '|bases', 'Il fallait préciser : aux deux bases.']] }) },
    }),
    'gastro-varices': base({
      hair: '#6d6258', skin: '#d9ae78', yeux: '#4a3526', barbe: true, ictere: 0.45, pale: 0.6, somnolent: 0.25, pouls: { D: 0.35, G: 0.35 }, masse: { x: 0, y: 0.1, w: 0.12, h: 0.09, amp: 0.035 },
      mainsRouges: true, paumes: true, signes: [{ t: 'etoiles', sur: 'trunk', en: [0, 0.405], w: 0.24, h: 0.09, g: 'ex_foie' }, { t: 'reseau', sur: 'trunk', en: [0, 0.1], w: 0.24, h: 0.2, g: 'ex_foie' }],
      percu: {
        ex_foie: 'Regarde le haut de son thorax : ce que tu vois pâlit quand tu appuies au centre. Regarde aussi ses paumes et la peau de son ventre. Tu percutes : les flancs sonnent plein. Sous les côtes à gauche, un bord ferme touche tes doigts. Regarde aussi le blanc de ses yeux.',
        ex_inspection: 'Il tient un haricot plein de sang rouge. Regarde son teint et son front. Ses mains sont froides. À toi de décrire.',
        ex_glasgow: 'Il a les yeux ouverts et serre ta main quand tu le demandes. Il répond par des phrases, mais se trompe de jour et d’endroit.',
        ex_abdo: 'Le ventre est gonflé mais s’enfonce sous ta main, il ne réagit pas. Tu percutes : le milieu sonne creux, les flancs sonnent plein.',
        ex_tr: 'Tu retires ton doigt : le gant est couvert d’une matière noire et collante.',
      },
      constats: {
        ex_foie: plusieurs({ nom: 'Signes d’hépatopathie', attendu: 'Angiomes stellaires, érythrose palmaire, circulation collatérale, ascite, splénomégalie, subictère : signes de cirrhose et d’hypertension portale.', sujet: 'foie|hepat\\w*|cirrhose|angiomes?|ascite|icter\\w*|circulation|spleno\\w*|rate\\b', signes: ['angiomes?', 'erythrose|paumes?( \\w+)? rouges?|erythem\\w* palmaire', 'circulation( veineuse)? collaterale', 'ascite|matite( des flancs)?', 'spleno\\w*|grosse rate|rate palpable', '(sub ?)?icter\\w*|conjonctives? jaunes?', 'cirrhose|hypertension portale|htp\\b|hepatopathie|insuffisance hepato\\w*'], incomplet: 'Il y avait plusieurs signes : angiomes, érythrose palmaire, circulation collatérale, ascite, grosse rate, subictère.' }),
        ex_inspection: C.paleurSueurs, ex_glasgow: C.glasgow14,
      },
    }),
    'nephro-choc-septique': base({
      sexe: 'F', coiffure: 'chignon', hair: '#e2ded8', skin: '#e3bda8', yeux: '#6d7f8a', jambesNues: true, marbrures: true, somnolent: 0.45, pouls: { D: 0.25, G: 0.25 }, tirage: 0.4,
      percu: {
        ex_inspection: 'Tu l’observes de la tête aux pieds, jambes comprises. Ses mains et ses pieds sont froids. Tu appuies sur un ongle : la couleur met 5 secondes à revenir. À toi de décrire.',
        ex_glasgow: 'Elle ouvre les yeux quand tu lui parles. Elle répond par des phrases, sans savoir où elle est. Elle ne suit pas les ordres, mais repousse ta main quand tu lui pinces le trapèze.',
        ex_lombaires: 'Tu tapotes les deux fosses lombaires : à droite, elle gémit et grimace.', ex_hydratation: 'Sa bouche est sèche. Tu appuies sur un ongle : la couleur met 5 secondes à revenir.',
        ex_cutane: 'Regarde ses genoux. Ailleurs, aucune tache. La sonde urinaire ramène des urines troubles.',
      },
      constats: { ex_inspection: C.marbrures, ex_glasgow: C.glasgow12, ex_lombaires: lombaire('D') },
    }),
    'pneumo-hemoptysie': base({
      hair: '#1f1814', skin: '#c9966f', yeux: '#3b2a1e', barbe: true, assise: true, tirage: 0.6, poumons: pulmo({ sommetD: 'crepitants' }),
      percu: { ex_inspection: 'Il est assis, penché en avant, un crachoir à la main : du sang rouge vif avec des bulles. Il respire vite. À toi de décrire.', ex_orl: 'Le nez est propre. Au fond de la gorge, un peu de sang remonte quand il tousse, mais rien ne coule du nez ni des gencives.' },
      constats: {
        ex_ap: signe({ nom: 'Auscultation pulmonaire', attendu: 'Crépitants au sommet droit.', sujet: POUMON + '|sommets?|apex', mots: 'crepitants?|rales?|foyer', autres: 'sibilants?|sifflements?', contre: [['gauche', 'C’était à droite.'], ['bases?', 'C’était au sommet, pas à la base.'], ['bilatera\\w*|deux', 'C’était d’un seul côté.']], plus: [['droite?', 'Il fallait préciser le côté : à droite.']] }),
        ex_inspection: signe({ nom: 'Inspection', attendu: 'Hémoptysie de sang rouge mousseux, polypnée.', sujet: INSPECTION + '|sang|hemoptys\\w*|crach\\w*', mots: 'hemoptys\\w*|sang( \\w+){0,3} (rouge|mousseux|aere|bulles)|crach\\w*( \\w+){0,3} sang', partiel: [['polypn\\w*|tirage|lutte', 'C’est vrai, mais il fallait surtout décrire le sang craché.']] }),
      },
    }),
    'urg-coup-chaleur': base({
      hair: '#5b3b26', skin: '#e8a084', yeux: '#5d7f8c', confus: true, somnolent: 0.3, jambesNues: true,
      percu: {
        ex_glasgow: 'Il ouvre les yeux quand tu l’appelles. Il fait des phrases qui n’ont ni queue ni tête : il se croit encore en course. Il ne suit pas les ordres, mais repousse ta main quand tu lui pinces le trapèze.',
        ex_neuro: 'Il ne suit pas tes consignes. Quand tu le pinces, il bouge les quatre membres avec la même force. Les réflexes sont les mêmes des deux côtés.',
        ex_inspection: 'Il s’agite sur le brancard. Sa peau est brûlante et encore moite sous ta main. Regarde sa couleur. À toi de décrire.', ex_membre: 'Les muscles des cuisses et des mollets sont durs, il se plaint quand tu les presses.', ex_mollets: 'Les deux mollets sont durs et sensibles, pareil des deux côtés.',
        ex_hydratation: 'Sa bouche est sèche. Le pli de peau met un moment à s’effacer.',
      },
      constats: { ex_glasgow: C.glasgow12, ex_neuro: C.sansDeficit, ex_meninge: C.pasDeRaideur },
    }),
    'neuro-avc': { ...ROOMS['neuro-avc~examen'], marteau: undefined, sequence: ['av_moteur', 'av_face', 'av_reflexes'],
      gestes: [[/\b(nihss|langage|parole|stylo|ordres? simples?|fermez les yeux|visage|faciale?|souri\w*|dents|regard|oculomot\w*|suivez|champs? visuels?|menace|barre|mingazzini|force|motricite|serre[rz]|bras tendus|(leve|tende|tend)\w* .*(bras|jambes?|mains?)|sensibilite|pique\w*|reflexes?|babinski|plantaires?)\b/, 'ex_neuro']],
      percu: { ex_inspection: ROOMS['neuro-avc~examen'].percu.ex_inspection, ex_glasgow: ROOMS['neuro-avc~examen'].percu.ex_glasgow, ex_membre: ROOMS['neuro-avc~examen'].percu.ex_membre,
        ex_neuro: 'Tu mimes chaque geste, regarde bien : les bras tendus et les jambes levées, puis un grand sourire, puis la plante des pieds. Quand tu lui prends les mains, seule la gauche serre. Tu piques à droite : il grimace à peine. Tu lui montres un stylo : « Le… tabou, là. » Ta main arrive vite par sa droite : il ne cligne pas.' },
      constats: { ex_neuro: sauf(plusieurs({ nom: 'Examen neurologique', attendu: 'Hémiplégie droite, paralysie faciale centrale droite, aphasie, regard dévié à gauche, hémianopsie droite, Babinski droit.', sujet: NEURO + '|aphasi\\w*|facial\\w*|babinski|langage', signes: ['hemipleg\\w*( \\w+){0,3} droite?|hemipares\\w*( \\w+){0,3} droite?|(deficit|paralysie|faiblesse)( \\w+){0,5} (cote |hemicorps |bras |membres? )droite?', 'aphasi\\w*|manque du mot|jargon\\w*', '(paralysie|asymetrie|pares\\w*)( \\w+)? (faciale?|visage)|pf(c)?\\b', 'hemianops\\w*|hlh', '(regard|yeux)( \\w+){0,3} (devi\\w*|gauche)|deviation( \\w+){0,3} (regard|yeux)', 'hypoesthes\\w*|anesthes\\w*', 'babinski'], incomplet: 'Il fallait au moins deux signes, avec le côté : hémiplégie droite, paralysie faciale droite, aphasie…' }), /\b(hemipleg\w*|hemipares\w*|babinski)( \w+)? gauche/, 'Le déficit était à droite.'), ex_ac: C.irregulier, ex_pouls: C.poulsIrregulier } },
    // ───────── Adultes, tri 2 ─────────
    'cardio-bav': base({
      hair: '#dcd8d2', skin: '#dfae95', degarni: true, yeux: '#6d7f8a', bosse: [0.03, 0.158, 0.078, 0.02, false],
      percu: { ex_neuro: 'Bras tendus devant lui : regarde-les. Il serre tes deux mains et pousse des deux pieds avec la même force. Il sent ton doigt partout. Regarde aussi son front.', ex_inspection: 'Tu l’observes de la tête aux pieds, sans oublier son front. À toi de décrire.' },
      constats: { ex_ac: brady, ex_neuro: C.sansDeficit },
    }),
    'cardio-nstemi': base({ hair: '#a8a199', skin: '#dfa588', degarni: true, corpulence: 0.6, yeux: '#5b6b4a', constats: { ex_ac: C.coeurNormal, ex_ap: C.poumonsNormaux, ex_pouls: C.poulsSymetriques } }),
    'cardio-tsv': base({ sexe: 'F', coiffure: 'carre', hair: '#2b1d17', skin: '#dba184', yeux: '#4a3526', constats: { ex_ac: tachy, ex_ap: C.poumonsNormaux } }),
    'cardio-ischemie-membre': base({
      hair: '#c9c4bd', skin: '#dda68a', degarni: true, yeux: '#5d7f8c', irregulier: true, jambesNues: true, piedPale: 'G', glace: true, oeilJambe: 'ex_membre', gestes: JAMBE,
      poulsBas: { femoral: { D: 0.9, G: 0.85 }, poplite: { D: 0.85, G: 0 }, pedieux: { D: 0.8, G: 0 } },
      percu: { ex_membre: 'Regarde la couleur des deux jambes. Tu poses une main sur chacune : la gauche est glacée du pied jusqu’à mi-mollet. Il sent mal ton doigt sur ce pied et ne remue les orteils que lentement. Le mollet s’enfonce.', ex_mollets: 'Les deux mollets sont souples. Le gauche est plus froid.', ex_neuro: 'Les bras tiennent. Le pied gauche bouge moins bien que le droit, et il y sent mal ton doigt. Le visage bouge pareil des deux côtés.' },
      constats: {
        ex_membre: plusieurs({ nom: 'Jambe gauche', attendu: 'Jambe gauche pâle et froide, avec hypoesthésie et force diminuée (déficit sensitivomoteur débutant). Mollet souple.', sujet: 'jambes?|pieds?|membres?|mollets?|froide?|pale', signes: ['froide?\\b|glacee?|froideur', 'pale\\b|paleur|blanche?|livide', 'hypoesthes\\w*|anesthes\\w*|(sent|sensibilite)( \\w+){0,2} (mal|moins|diminu\\w*)|deficit sensiti\\w*', 'deficit moteur|(force|motricite|mobilite)( \\w+){0,3} (diminu\\w*|reduite)|sensitivo ?moteur', 'ischem\\w*'], incomplet: 'Il fallait plusieurs signes : jambe gauche pâle, froide, moins sensible, moins mobile.' }),
        ex_pouls: signe({ nom: 'Pouls des jambes', attendu: 'Pouls poplité et pédieux gauches abolis, fémoral présent. Pouls droits présents.', exige: true, sujet: 'pouls|poplit\\w*|pedieux|femora\\w*', mots: 'aboli\\w*|absents?|absence|non percus?|pas percus?|pas de pouls', contre: [['femora\\w*( \\w+){0,2} (aboli|absent)', 'Le pouls fémoral était présent.'], ['(aboli\\w*|absents?)( \\w+){0,3} droite?|droits? (aboli|absent)\\w*', 'C’était à gauche.']], plus: [['gauche', 'Il fallait préciser le côté : à gauche.']] }), ex_ac: C.irregulier,
      },
    }),
    'gastro-angiocholite': base({
      sexe: 'F', coiffure: 'chignon', hair: '#cfcac4', skin: '#dcb16a', yeux: '#5b6b4a', ictere: 1, pouls: { D: 0.5, G: 0.5 },
      percu: { ex_abdo: 'Sous les côtes à droite, elle dit que ça fait mal quand tu appuies, mais le muscle reste mou. Ailleurs, le ventre s’enfonce.', ex_foie: 'Regarde sa peau et le blanc de ses yeux à la lumière. Tu ne sens pas le bord du foie. Aucun petit vaisseau en étoile.', ex_glasgow: 'Elle a les yeux ouverts et serre ta main quand tu le demandes. Elle répond par des phrases, mais se trompe d’année.', ex_cutane: 'Tu regardes toute la peau à la lumière : aucune tache. Et sa couleur ?' },
      constats: { ex_foie: ictere, ex_glasgow: C.glasgow14, ex_abdo: sensible('de l’hypochondre droit', 'droite?|hypochondre|hcd|murphy') },
    }),
    'gastro-perforation': base({
      hair: '#4a3526', skin: '#dda58a', yeux: '#5d7f8c',
      percu: { ex_abdo: 'Il se tient sans bouger. Tu poses la main : tout le ventre est dur comme une planche, et ne se relâche pas, même en le faisant parler. Le pire est au creux de l’estomac.', ex_tr: 'Au bout de ton doigt, en avant, il sursaute quand tu appuies. Le gant est propre.', ex_inspection: 'Il n’ose pas bouger et respire à petits coups : son ventre ne se soulève pas. À toi de décrire.' },
      constats: { ex_abdo: sauf(signe({ nom: 'Abdomen', attendu: 'Contracture abdominale généralisée (« ventre de bois »).', sujet: ABDO + '|peritoni\\w*', mots: 'contracture|ventre de bois|peritoni\\w*|abdomen chirurgical', partiel: [['defense|dur|rigide|tendu', 'Le ventre était dur partout et en permanence : c’est une contracture.'], ['doul\\w*', 'Bien vu pour la douleur, mais il fallait nommer la contracture.']] }), /\b(souple|depressible|(pas|sans|aucune) (de |d )?(defense|contracture))\b/, 'Le ventre était dur partout, comme une planche : contracture.'), ex_tr: signe({ nom: 'Toucher rectal', attendu: 'Douleur au cul-de-sac de Douglas.', sujet: 'toucher rectal|tr\\b|douglas', mots: 'doul\\w*|cri du douglas' }) },
    }),
    'gastro-ischemie-mes': base({
      hair: '#d6d2cc', skin: '#dba58c', degarni: true, yeux: '#6d7f8a', irregulier: true,
      percu: { ex_abdo: 'Il se tord de douleur. Pourtant, quand tu poses la main, le ventre s’enfonce partout sans résister, et il ne grimace guère plus.' },
      constats: { ex_abdo: { ...souple, attendu: 'Abdomen souple, sans défense, qui contraste avec l’intensité de la douleur.' }, ex_ac: C.irregulier },
    }),
    'gastro-hernie': base({
      hair: '#c9c4bd', skin: '#dfa88c', degarni: true, yeux: '#5b6b4a', bosseAine: 'D', masse: { x: 0, y: 0.1, w: 0.1, h: 0.08, amp: 0.025 },
      percu: { ex_abdo: 'Au pli de l’aine droit, une boule dure comme une prune. Il crie quand tu la touches. Tu essaies de la repousser : elle ne rentre pas. Il tousse : elle ne bouge pas. Le ventre est un peu gonflé et sonne creux.', ex_testicule: 'Derrière le rideau, avec son accord : les bourses ne sont ni gonflées ni douloureuses.' },
      constats: { ex_abdo: signe({ nom: 'Abdomen et aines', attendu: 'Hernie inguinale droite étranglée : tuméfaction dure, douloureuse, irréductible, non impulsive à la toux.', sujet: ABDO + '|hernie|tumefaction|masse|boule|aine|inguinal\\w*', mots: 'hernie|etrangl\\w*|irreductible|tumefaction|masse|boule', contre: [['gauche', 'C’était à droite.']], plus: [['etrangl\\w*|irreductible|(ne|non) (rentre|reductible|impulsive)|doul\\w*|dure', 'Il fallait dire qu’elle était douloureuse et irréductible : étranglée.'], ['droite?', 'Il fallait préciser le côté : à droite.']], partiel: [['distendu|ballonne\\w*|meteoris\\w*', 'Bien vu, mais il fallait surtout regarder les aines.']] }) },
    }),
    'nephro-cn-febrile': base({
      sexe: 'F', coiffure: 'carre', hair: '#3a2a20', skin: '#e2a78a', yeux: '#4a3526', jambesNues: true, marbrures: true, pouls: { D: 0.4, G: 0.4 },
      percu: { ex_lombaires: 'Tu tapotes les deux fosses lombaires du bord de la main : à droite, elle sursaute et crie. À gauche, rien.', ex_inspection: 'Tu l’observes de la tête aux pieds, jambes comprises. Elle frissonne. Tu appuies sur un ongle : la couleur met 3 secondes à revenir. À toi de décrire.' },
      constats: { ex_lombaires: lombaire('D'), ex_inspection: C.marbrures },
    }),
    'nephro-hyperk': base({
      hair: '#8d8a86', skin: '#cf9f7e', yeux: '#4a3526', reflexes: 0.08, barre: { D: 0.35, G: 0.35 }, bosseBras: 'G',
      percu: { ex_neuro: 'Bras tendus devant lui : regarde-les. Il a du mal à lever les bras et à décoller les cuisses, pareil des deux côtés ; les mains et les pieds répondent mieux. Au marteau, les genoux bougent à peine. Il sent ton doigt partout.' },
      constats: { ex_ac: brady, ex_neuro: plusieurs({ nom: 'Examen neurologique', attendu: 'Faiblesse musculaire proximale des quatre membres, réflexes diminués.', sujet: NEURO + '|faiblesse|muscul\\w*', signes: ['faiblesse|(deficit|perte|diminution)( \\w+){0,3} (moteur|force|proximal)|pares\\w*', 'proximal\\w*|racines?|quatre membres', 'reflexes?( \\w+){0,3} (diminu\\w*|faibles?|aboli\\w*)|hyporeflex\\w*|areflex\\w*'], incomplet: 'Il fallait décrire la faiblesse proximale et les réflexes diminués.' }) },
    }),
    'nephro-hypona': base({
      sexe: 'F', coiffure: 'chignon', hair: '#dedad4', skin: '#e6b89f', yeux: '#6d7f8a', somnolent: 0.45,
      percu: { ex_glasgow: 'Elle garde les yeux fermés et les ouvre quand tu lui parles. Elle répond par des phrases, mais se trompe d’année et de ville. Elle serre ta main quand tu le demandes.', ex_neuro: 'Elle est lente, mais lève les deux bras et pousse des deux pieds avec la même force. Son visage bouge pareil des deux côtés.', ex_hydratation: 'La langue est humide, le pli de peau s’efface tout de suite. Ton doigt ne laisse aucun creux aux chevilles. La couleur revient tout de suite sous l’ongle.' },
      constats: { ex_glasgow: glasgow(13, 'Glasgow 13 (Y3 V4 M6).', 'Yeux ouverts à la voix (3), réponse confuse (4), obéit aux ordres (6) : Glasgow 13.', 'confus\\w*|desorient\\w*|somnol\\w*'), ex_neuro: C.sansDeficit, ex_hydratation: rien({ nom: 'Hydratation', attendu: 'Ni déshydratation ni œdème : euvolémie.', sujet: 'hydrat\\w*|deshydrat\\w*|euvolem\\w*|volem\\w*|oedemes?|muqueuses?|pli\\b', anomalies: 'deshydrat\\w*|oedemes?|pli cutane|muqueuses? seches?|hypovolem\\w*|hypervolem\\w*|surcharge|signes? de deshydratation', ok: 'euvolem\\w*|bien hydratee?|humides?' }) },
    }),
    'neuro-gbs': base({
      hair: '#5b3b26', skin: '#dfa588', yeux: '#5d7f8c', jambesNues: true, reflexes: 0.0001, barre: { D: 0.6, G: 0.6 }, mingazzini: 'DG', sequence: ['av_moteur', 'av_face'], paresieFace: true,
      percu: { ex_neuro: 'Bras tendus puis jambes levées, puis grand sourire : regarde. Les cuisses décollent à peine et ne tiennent pas si tu appuies, pareil des deux côtés ; les bras tiennent un peu mieux. Au marteau, rien ne bouge, nulle part, même en refaisant. Il sent moins bien ton doigt sur les pieds et le bout des mains, sans ligne nette sur le tronc.', ex_ap: 'Il tousse à ta demande : c’est faible.' },
      constats: { ex_neuro: plusieurs({ nom: 'Examen neurologique', attendu: 'Déficit moteur bilatéral et symétrique prédominant aux jambes, réflexes abolis partout, hypoesthésie distale, diplégie faciale débutante.', sujet: NEURO + '|areflex\\w*|jambes|membres|diplegie', signes: ['(deficit|faiblesse|perte)( \\w+){0,6} (bilatera\\w*|symetri\\w*|jambes|membres|deux)|parapares\\w*|tetrapares\\w*|parapleg\\w*|tetrapleg\\w*', 'areflex\\w*|reflexes?( \\w+){0,4} (aboli\\w*|absents?)|abolition( \\w+){0,3} reflexes?', '(diplegie|paralysie|atteinte|pares\\w*)( \\w+){0,2} faciale?', 'hypoesthes\\w*|(deficit|trouble)s? sensiti\\w*'], incomplet: 'Il fallait au moins : déficit moteur symétrique des jambes et réflexes abolis.' }) },
    }),
    'neuro-ait': base({
      hair: '#b3aca3', skin: '#dfa88c', degarni: true, corpulence: 0.5, yeux: '#5b6b4a', gestes: [[/\b(auscult\w*|ecout\w*|souffle|stethoscope)\b.*\b(carotid\w*|cou)\b/, 'ex_pouls'], [/^(je|j) .*\bcarotid\w*/, 'ex_pouls']],
      percu: { ex_pouls: 'Les pouls battent pareil des deux côtés. Tu poses le pavillon sous l’angle de la mâchoire : à gauche, deux petits chocs sourds ; à droite, un bruit de soufflet à chaque battement.' },
      constats: { ex_neuro: C.sansDeficit, ex_pouls: signe({ nom: 'Pouls et carotides', attendu: 'Souffle carotidien droit.', sujet: 'carotid\\w*|souffle( \\w+)? cou|cou\\b', mots: 'souffles?|bruit', contre: [['gauche', 'Le souffle était à droite.']], plus: [['droite?', 'Il fallait préciser le côté : à droite.']] }), ex_ac: C.coeurNormal },
    }),
    'neuro-queue-cheval': base({
      hair: '#4a3526', skin: '#dca184', yeux: '#5d7f8c', barbe: true, jambesNues: true, reflexes: 0.3,
      percu: { ex_neuro: 'Les bras tiennent. Il remonte et abaisse les deux pieds, mais tu les bloques avec deux doigts. Au marteau, les genoux répondent, les chevilles non, des deux côtés. Tu piques : il ne sent rien au périnée, aux fesses et à l’intérieur des cuisses. Ailleurs, il sent.', ex_rachis: 'Le bas du dos est bloqué, il ne se penche pas. Couché, tu lèves une jambe tendue : à 30°, la douleur part dans la jambe. Pareil de l’autre côté.', ex_tr: 'Il serre à peine ton doigt quand tu le lui demandes. Tu piques le bord : rien ne se contracte.' },
      constats: { ex_neuro: plusieurs({ nom: 'Examen neurologique', attendu: 'Anesthésie en selle, déficit bilatéral des pieds, réflexes achilléens abolis.', sujet: NEURO + '|selle|perine\\w*|achille\\w*|pieds|queue de cheval', signes: ['selle|(anesthes\\w*|hypoesthes\\w*)( \\w+){0,4} (perin\\w*|fess\\w*|perineal\\w*)|perine\\w*( \\w+){0,3} (insensible|anesthes\\w*)', '(deficit|faiblesse|pares\\w*)( \\w+){0,5} (pieds?|releveurs?|bilatera\\w*|flechisseurs?|jambes|moteur)|steppage|4 ?(sur )?5', 'achille\\w*|reflexes?( \\w+){0,3} (aboli\\w*|absents?)', 'queue de cheval'], incomplet: 'Il fallait au moins deux signes : anesthésie en selle, déficit des pieds, réflexes achilléens abolis.' }), ex_tr: signe({ nom: 'Toucher rectal', attendu: 'Tonus anal diminué, réflexe anal aboli.', sujet: 'toucher rectal|tr\\b|tonus|sphincter\\w*|anal', mots: '(tonus|sphincter)( \\w+){0,4} (diminu\\w*|faible|hypoton\\w*|aboli\\w*|perdu|lache|reduit)|hypotonie|(diminution|baisse|perte)( \\w+){0,2} tonus|reflexe anal( est)? (aboli|absent)' }) },
    }),
    'pneumo-ep': base({
      sexe: 'F', coiffure: 'carre', hair: '#8d7763', skin: '#e3b096', yeux: '#5d7f8c', assise: true, tirage: 0.5, jambesNues: true, mollet: 'G',
      percu: { ex_mollets: 'Regarde les deux mollets. Le gauche fait 3 cm de plus au mètre ruban, il est tendu, et elle grimace quand tu le presses. C’est aussi le côté opéré.' },
      constats: { ex_ap: C.poumonsNormaux, ex_ac: tachy, ex_mollets: mollet, ex_jugulaires: sansTurgescence },
    }),
    'pneumo-legionellose': base({
      hair: '#a8a199', skin: '#dfa082', yeux: '#5b6b4a', degarni: true, tirage: true, assise: true, poumons: pulmo({ baseG: ['tubaire', 'crepitants'] }),
      percu: { ex_glasgow: 'Il a les yeux ouverts et serre ta main quand tu le demandes. Il répond par des phrases, mais se trompe de mois et d’endroit.' }, percussion: 'Tu percutes de haut en bas : tout en bas à gauche, le son devient sourd.',
      constats: { ex_ap: foyer('G', true), ex_glasgow: C.glasgow14, ex_meninge: C.pasDeRaideur },
    }),
    'pneumo-covid': base({
      hair: '#b9b2a8', skin: '#dca184', yeux: '#5d7f8c', corpulence: 0.8, degarni: true, poumons: { bruit: 'crepitants' },
      percu: { ex_inspection: 'Il respire vite, mais te parle en faisant des phrases entières. Regarde le creux au-dessus de ses clavicules et la couleur de ses lèvres. À toi de décrire.' },
      constats: { ex_ap: C.crepitantsBilateraux, ex_inspection: signe({ nom: 'Inspection', attendu: 'Polypnée, sans tirage.', sujet: INSPECTION, mots: 'polypn\\w*|tachypn\\w*|respire vite|frequence respiratoire', autres: 'tirage|balancement', partiel: [['cyanos\\w*', 'Bien vu, mais il respirait surtout très vite : polypnée.']] }) },
    }),
    'pneumo-inhalation': base({
      sexe: 'F', coiffure: 'chignon', hair: '#e4e1dc', skin: '#e6bfa9', yeux: '#6d7f8a', somnolent: 0.45, tirage: 0.4, poumons: pulmo({ baseD: 'crepitants' }),
      percu: { ex_glasgow: 'Elle garde les yeux fermés et les ouvre quand tu lui parles. Elle répond juste, lentement, et serre ta main quand tu le demandes.', ex_orl: 'Plusieurs dents sont cariées, des débris de repas restent dans les joues. La langue est sèche et brune.', ex_hydratation: 'Sa langue est sèche et ton doigt colle à ses joues. Le pli de peau s’efface lentement, mais c’est fréquent à son âge.' },
      constats: { ex_ap: foyer('D'), ex_glasgow: C.glasgow14Yeux, ex_hydratation: deshySeche },
    }),
    'urg-acidocetose': base({
      sexe: 'F', coiffure: 'queue', hair: '#a8733c', skin: '#e4ad92', yeux: '#5f8fb0', somnolent: 0.35, cernes: true, ample: 0.9, pouls: { D: 0.45, G: 0.45 },
      percu: { ex_inspection: 'Regarde sa respiration : le rythme et la profondeur. En t’approchant, son haleine sent le fruit, un peu comme du dissolvant. À toi de décrire.', ex_hydratation: 'Sa langue est sèche. Tu pinces la peau : le pli reste. Regarde aussi ses yeux.', ex_abdo: 'Elle dit que c’est sensible partout quand tu appuies, mais le ventre s’enfonce sans résister.', ex_glasgow: 'Elle garde les yeux fermés et les ouvre quand tu lui parles. Elle répond juste et serre ta main quand tu le demandes.' },
      constats: { ex_inspection: C.kussmaul, ex_hydratation: deshy('Déshydratation : muqueuses sèches, pli cutané, yeux cernés.'), ex_glasgow: C.glasgow14Yeux, ex_abdo: souple },
    }),
    'urg-brulure': base({
      hair: '#5b3b26', skin: '#e0a587', yeux: '#4f6f5a', brasBrules: true,
      taches: [[0, 0.36, true, 0.09, [0.78, 0.3, 0.26]], [-0.07, 0.24, true, 0.08, [0.85, 0.36, 0.3]], [0.07, 0.24, true, 0.08, [0.72, 0.27, 0.22]], [0, 0.1, true, 0.1, [0.85, 0.36, 0.3]], [0.03, 0.29, true, 0.035, [1.05, 0.95, 0.82]], [-0.05, 0.14, true, 0.03, [1.05, 0.95, 0.82]]],
      percu: { ex_cutane: 'Regarde le devant du tronc et les deux bras en entier. Par endroits, c’est rouge foncé, suintant, et ça blanchit mal sous le doigt. Ailleurs, c’est blanc, sec comme du carton, et il ne sent pas la piqûre. Le dos, le visage et les jambes sont intacts. Aucune plaque ne fait le tour d’un membre. À toi de donner la profondeur et l’étendue.', ex_orl: 'Les poils du nez sont intacts. Dans la bouche, pas de trace noire, et rien n’est gonflé.', ex_inspection: 'Tu l’observes de la tête aux pieds. Il tremble de froid et de douleur. À toi de décrire.', ex_abdo: 'Tu évites d’appuyer sur la peau atteinte. Le ventre s’enfonce.' },
      constats: {
        ex_cutane: { nom: 'Brûlures', attendu: 'Environ 36 % de la surface corporelle (devant du tronc 18 %, deux bras 18 %), 2e degré profond et 3e degré.', juge(n) {
          if (!/\b(brul\w*|degre|surface|scb|sct)\b|\d+ ?(%|pour ?cent)/.test(n)) return null;
          const m = n.replace(/\b[1-3] (?=et|degre)|degre [1-3]\b/g, ' ').match(/\b(\d{1,3})\b/), s = m && Math.abs(+m[1] - 36) <= 4, d = /\b(3e|3eme|troisieme|3) degre|(2e|2eme|deuxieme|second|2) degre( \w+)? profond|\bprofonde?s?\b|(deuxieme|2e|2eme|2) et (troisieme|3e|3eme|3)/.test(n);
          if (s && d) return { note: 1 };
          if (m && !s) return { note: d ? 0.5 : 0, pourquoi: 'Règle des 9 : devant du tronc 18 % + deux bras 18 % = 36 %.' };
          return s || d || /\bbrul\w*/.test(n) ? { note: 0.5, pourquoi: s ? 'Bonne surface, mais il fallait la profondeur : 2e degré profond et 3e degré.' : 'Il fallait la surface (36 % avec la règle des 9) et la profondeur (2e degré profond et 3e degré).' } : null; } },
        ex_ap: C.poumonsNormaux,
        ex_orl: rien({ nom: 'Bouche et nez', attendu: 'Pas de suie ni d’œdème : pas d’argument pour une brûlure des voies aériennes.', sujet: 'suie|vibrisses?|orl\\b|bouche|gorge|voies aeriennes|inhalation', anomalies: 'suie|oedeme|brulures?( des voies aeriennes)?|inhalation', ok: 'intactes?|libres?' }),
      },
    }),
    // ───────── Adultes, tri 3 ─────────
    'cardio-fa': base({ sexe: 'F', coiffure: 'carre', hair: '#cfcac4', skin: '#e3b096', yeux: '#5d7f8c', irregulier: true, constats: { ex_ac: C.irregulier, ex_ap: C.poumonsNormaux, ex_neuro: C.sansDeficit } }),
    'gastro-pancreatite': base({
      sexe: 'F', coiffure: 'carre', hair: '#8a5a3a', skin: '#e2a98c', yeux: '#5b6b4a', corpulence: 0.6,
      percu: { ex_abdo: 'Au creux de l’estomac, elle grimace quand tu appuies, mais le muscle reste mou. Ailleurs, le ventre s’enfonce. Regarde le nombril et les flancs : la peau a une couleur normale.' },
      constats: { ex_abdo: sensible('de l’épigastre', 'epigastr\\w*|estomac') , ex_cutane: rien({ nom: 'Peau', attendu: 'Pas d’ecchymose péri-ombilicale ni des flancs.', sujet: 'peau|cutane\\w*|ecchymos\\w*|flancs?|ombili\\w*', anomalies: 'ecchymos\\w*|hematomes?|taches?' }) },
    }),
    'gastro-cholecystite': base({
      sexe: 'F', coiffure: 'chignon', hair: '#5a2f22', skin: '#e4ae93', yeux: '#4a3526', corpulence: 0.7,
      percu: { ex_abdo: 'Sous les côtes à droite, le muscle se durcit sous ta main. Tu y laisses les doigts et tu lui demandes d’inspirer à fond : sa respiration se bloque net. Ailleurs, le ventre s’enfonce.', ex_foie: 'Le blanc de ses yeux est blanc, sa peau a une couleur normale. Tu ne sens pas le bord du foie.' },
      constats: { ex_abdo: defense('de l’hypochondre droit, signe de Murphy positif', 'droite?|hypochondre|hcd|murphy', 'gauche|fosse iliaque', 'C’était sous les côtes à droite.'), ex_foie: sansIctere },
    }),
    'gastro-sigmoidite': base({
      hair: '#a8a39c', skin: '#dda58a', yeux: '#5b6b4a', corpulence: 0.65, degarni: true,
      percu: { ex_abdo: 'En bas à gauche, le muscle se durcit sous ta main et il grimace. Ailleurs, le ventre s’enfonce. Tu ne sens pas de boule.', ex_tr: 'Vers la gauche, il a mal au bout de ton doigt. Le gant est propre.' },
      constats: { ex_abdo: defense('de la fosse iliaque gauche', 'gauche|fig\\b', 'droite?|hypochondre', 'C’était en bas à gauche.'), ex_tr: signe({ nom: 'Toucher rectal', attendu: 'Douleur à gauche, pas de sang.', sujet: 'toucher rectal|tr\\b|doigtier', mots: 'doul\\w*|sensible', autres: 'sang|melena|rectorragies?' }) },
    }),
    'gastro-appendicite': base({
      hair: '#3b2a1e', skin: '#dfa588', yeux: '#4a3526',
      percu: { ex_abdo: 'En bas à droite, entre le nombril et l’os de la hanche, le muscle se durcit sous ta main. Tu relâches d’un coup : il crie. Il garde la cuisse droite pliée. Ailleurs, le ventre s’enfonce. Rien aux plis de l’aine.', ex_tr: 'Vers la droite, il a un peu mal au bout de ton doigt.', ex_inspection: 'Il est arrivé plié en deux, une main sur le bas du ventre à droite. À toi de décrire.' },
      constats: { ex_abdo: defense('de la fosse iliaque droite, au point de McBurney, avec signe de Blumberg', 'droite?|fid\\b|mc ?burney', 'gauche|hypochondre', 'C’était en bas à droite.'), ex_lombaires: rien({ nom: 'Fosses lombaires', attendu: 'Pas de douleur à l’ébranlement lombaire.', sujet: LOMB, anomalies: 'doul\\w*|giordano|sensible', ok: 'indolores?|libres?' }) },
    }),
    'gastro-occlusion': base({
      sexe: 'F', coiffure: 'carre', hair: '#d6d2cc', skin: '#e0ae96', yeux: '#5d7f8c', masse: { x: 0, y: 0.1, w: 0.12, h: 0.1, amp: 0.085 }, taches: [[0, 0.02, true, 0.008, [0.92, 0.7, 0.7]], [0, 0.045, true, 0.008, [0.92, 0.7, 0.7]], [0, 0.07, true, 0.008, [0.92, 0.7, 0.7]], [0, 0.0, true, 0.008, [0.92, 0.7, 0.7]]],
      percu: { ex_abdo: 'Le ventre est tendu comme un ballon, avec une cicatrice sous le nombril. Tu percutes : ça résonne comme un tambour. Au stéthoscope : des gargouillis aigus, par salves. Tu appuies : ça ne se durcit pas. Rien aux plis de l’aine.', ex_tr: 'Le rectum est vide, le gant est propre.', ex_hydratation: 'Sa langue est sèche et colle à ton doigt. Le pli de peau s’efface lentement.' },
      constats: { ex_abdo: signe({ nom: 'Abdomen', attendu: 'Abdomen distendu, tympanique, bruits hydroaériques augmentés, cicatrice de laparotomie, sans défense.', sujet: ABDO + '|tympani\\w*|bruits hydro\\w*|bha\\b|cicatrice', mots: 'distendu|distension|ballonne\\w*|meteoris\\w*|tympani\\w*|gonfle', autres: 'defense|contracture|globe', partiel: [['cicatrice|bruits|bha\\b', 'Bien vu, mais il fallait surtout dire que le ventre était distendu et tympanique.']] }), ex_hydratation: deshySeche, ex_tr: rien({ nom: 'Toucher rectal', attendu: 'Ampoule rectale vide, sans sang.', sujet: 'toucher rectal|tr\\b|ampoule|rectum', anomalies: 'sang|melena|fecalome|masse', ok: 'vide' }) },
    }),
    'nephro-cn': base({
      hair: '#4c4038', skin: '#d99c7e', yeux: '#4a3526', jambesNues: true, poulsBas: { femoral: { D: 0.95, G: 0.95 }, poplite: { D: 0.85, G: 0.85 }, pedieux: { D: 0.8, G: 0.8 } },
      percu: { ex_lombaires: 'Il ne tient pas en place. Tu tapotes les deux fosses lombaires : à gauche, il sursaute et jure. À droite, rien.', ex_testicule: 'Derrière le rideau, avec son accord : rien n’est gonflé ni douloureux.' },
      constats: { ex_lombaires: lombaire('G'), ex_pouls: poulsPresents('Pouls fémoraux présents et symétriques, pas de masse battante.'), ex_abdo: souple },
    }),
    'nephro-prostatite': base({
      hair: '#8b8178', skin: '#e0a084', yeux: '#5d7f8c', degarni: true, corpulence: 0.4, gestes: GLOBE,
      percu: { ex_tr: 'Tu y vas très doucement. À travers la paroi, la prostate est grosse, chaude et tendue. Il se crispe dès que tu l’effleures.', ex_abdo: 'Le ventre s’enfonce partout, y compris au-dessus du pubis. Tu percutes là : ça sonne creux.', ex_testicule: 'Derrière le rideau, avec son accord : rien n’est gonflé ni douloureux.' },
      constats: { ex_tr: signe({ nom: 'Toucher rectal', attendu: 'Prostate augmentée de volume, très douloureuse, chaude.', sujet: 'prostat\\w*|toucher rectal|tr\\b', mots: 'doul\\w*|sensible|prostatite', contre: [['indolore', 'Elle était très douloureuse.']], partiel: [['augmente\\w*|grosse|chaude|volumineuse|hypertrophi\\w*', 'Bien vu, mais il fallait surtout noter la douleur.']] }), ex_abdo: rien({ nom: 'Abdomen', attendu: 'Abdomen souple, pas de globe vésical.', sujet: 'globe|vesical\\w*|vessie|' + ABDO, anomalies: 'globe( vesical)?|retention|defense|masse|contracture', ok: 'souple|depressible' }), ex_lombaires: rien({ nom: 'Fosses lombaires', attendu: 'Fosses lombaires indolores.', sujet: LOMB, anomalies: 'doul\\w*|giordano|sensible', ok: 'indolores?|libres?' }) },
    }),
    'nephro-pna': base({
      sexe: 'F', coiffure: 'queue', hair: '#5a2f22', skin: '#eab095', yeux: '#4f6f5a',
      percu: { ex_lombaires: 'Tu tapotes les deux fosses lombaires : à droite, elle sursaute. À gauche, rien.', ex_abdo: 'Le ventre s’enfonce partout. Sur le côté droit, elle dit que c’est sensible.', ex_inspection: 'Elle frissonne sous la couverture. Ses mains sont chaudes, ses genoux ont une couleur normale. À toi de décrire.' },
      constats: { ex_lombaires: lombaire('D'), ex_abdo: souple, ex_inspection: rien({ nom: 'Inspection', attendu: 'Fébrile et frissonnante, sans marbrure ni signe de choc.', sujet: INSPECTION + '|frisson\\w*|choc|coloree?|gravite', anomalies: 'marbrures?|cyanos\\w*|signes? de (choc|gravite)|choc|froides?', ok: 'coloree?|chaudes?' }) },
    }),
    'nephro-rhabdo': base({
      hair: '#dcd8d2', skin: '#d9a58c', degarni: true, yeux: '#6d7f8a', jambesNues: true, cuisse: 'G', oeilJambe: 'ex_membre', gestes: JAMBE,
      percu: { ex_membre: 'Regarde les deux cuisses. La gauche est dure et tendue sous ta main, il gémit quand tu la presses, et la peau est rouge là où il est resté appuyé. Les deux jambes ont la même longueur et les pieds pointent pareil. Tu sens battre le dessus des pieds.', ex_hydratation: 'Sa langue est sèche. Le pli de peau s’efface lentement.' },
      constats: { ex_membre: signe({ nom: 'Membres', attendu: 'Cuisse gauche tendue et douloureuse, rougeurs aux points d’appui. Pas de raccourcissement ni de rotation.', sujet: 'cuisses?|jambes?|membres?|muscles?|loges?', mots: 'tendue?|doul\\w*|dure|gonfle\\w*|oedem\\w*|rougeurs?|erythem\\w*|compression', autres: 'raccourci\\w*|rotation', contre: [['droite', 'C’était à gauche.']], plus: [['gauche', 'Il fallait préciser le côté : la cuisse gauche.']] }), ex_hydratation: deshySeche, ex_neuro: C.sansDeficit },
    }),
    'neuro-crise': base({
      hair: '#8a5a34', skin: '#e2a98c', yeux: '#5f8fb0',
      percu: { ex_orl: 'Il tire la langue : sur le côté, une entaille bleutée avec un peu de sang séché. La gorge est rose.' },
      constats: { ex_neuro: C.sansDeficit, ex_orl: signe({ nom: 'Bouche', attendu: 'Morsure latérale de la langue.', sujet: 'langue|bouche|morsure|orl\\b', mots: 'morsure|mord\\w*|plaie|entaille', contre: [['pointe|bout de', 'La morsure était sur le côté.']], plus: [['latera\\w*|cote|bord', 'Il fallait préciser : sur le côté de la langue.']] }), ex_glasgow: C.glasgow15, ex_meninge: C.pasDeRaideur },
    }),
    'neuro-hsd-chronique': base({
      hair: '#dedad4', skin: '#dfae95', degarni: true, yeux: '#6d7f8a', somnolent: 0.2, jambesNues: true, babinski: 'G', barre: { D: 0, G: 0.55 }, mingazzini: 'G', sequence: ['av_moteur', 'av_reflexes'],
      percu: { ex_neuro: 'Bras tendus puis jambes levées, puis la plante des pieds : regarde chaque côté. Il met du temps à faire ce que tu demandes. Il serre un peu moins fort d’une main que de l’autre. Son visage bouge pareil des deux côtés.', ex_glasgow: 'Il a les yeux ouverts et serre ta main quand tu le demandes. Il fait des phrases, lentement, mais se trompe de mois et d’année.' },
      constats: { ex_neuro: sauf(plusieurs({ nom: 'Examen neurologique', attendu: 'Hémiparésie gauche, Babinski gauche, ralentissement psychomoteur.', sujet: NEURO + '|babinski|ralenti\\w*|bras|jambe', signes: ['(hemipares\\w*|hemipleg\\w*|deficit|faiblesse|pares\\w*)( \\w+){0,5} gauche|(bras|jambe|main|cote) gauche( \\w+){0,3} (faible|tombe|chute|descend|deficit\\w*)', 'babinski|plantaire( \\w+){0,3} extension|pyramidal', 'ralenti\\w*|bradyphren\\w*'], incomplet: 'Il fallait au moins l’hémiparésie gauche et le signe de Babinski gauche.' }), /\b(hemipleg\w*|hemipares\w*|babinski)( \w+)? droite?/, 'Le déficit était à gauche.'), ex_glasgow: C.glasgow14, ex_pupilles: C.pupillesNormales },
    }),
    'pneumo-pno': base({
      hair: '#4a3526', skin: '#e2a88a', yeux: '#4f6f86', poumons: pulmo({ sommetG: 'aboli' }), percussion: 'Tu percutes : à gauche, ça résonne comme un tambour ; à droite, le son est habituel. Quand il dit « trente-trois », ça ne vibre pas à gauche.',
      percu: { ex_inspection: 'Il est grand et mince. Il parle normalement et respire calmement. Regarde son cou et ses côtes. À toi de décrire.' },
      constats: { ex_ap: diminue('G', ', avec tympanisme et vibrations vocales abolies'), ex_jugulaires: sansTurgescence, ex_inspection: rien({ nom: 'Inspection', attendu: 'Longiligne, pas de signe de détresse respiratoire.', sujet: INSPECTION, anomalies: 'signes? de (lutte|detresse|gravite)|detresse( respiratoire)?|tirage|cyanos\\w*|polypn\\w*|lutte' }) },
    }),
    'urg-col-femur': base({
      sexe: 'F', coiffure: 'chignon', hair: '#e2ded8', skin: '#e8c0a8', yeux: '#6d7f8a', jambesNues: true, rotExt: 'D', court: 'D', oeilJambe: 'ex_membre', gestes: JAMBE, poulsBas: { femoral: { D: 0.8, G: 0.8 }, poplite: { D: 0.6, G: 0.6 }, pedieux: { D: 0.55, G: 0.55 } },
      percu: { ex_membre: 'Regarde les deux jambes : leur longueur, et où pointent les pieds. Tu bouges à peine la hanche droite : elle crie. La peau est intacte. Elle remue les orteils et sent ton doigt.', ex_cutane: 'La peau est fine. Tu regardes le bas du dos et les talons : pas de rougeur ni de plaie.' },
      constats: { ex_membre: raccourci, ex_pouls: poulsPresents('Pouls distaux perçus des deux côtés.') },
    }),
    // ───────── Adultes, tri 4 et 5 ─────────
    'cardio-tvp': base({
      sexe: 'F', coiffure: 'queue', hair: '#6b4526', skin: '#e3ab8f', yeux: '#5b6b4a', jambesNues: true, mollet: 'G',
      percu: { ex_mollets: 'Regarde les deux mollets. Le gauche fait 3 cm de plus au mètre ruban. Il est chaud, tendu, et elle a mal quand tu le presses. Tu appuies sur la cheville gauche : regarde la peau quand tu retires ton doigt.' },
      constats: { ex_mollets: mollet, ex_ap: C.poumonsNormaux, ex_ac: C.coeurNormal },
    }),
    'gastro-colique-hep': base({
      sexe: 'F', coiffure: 'carre', hair: '#3a2a20', skin: '#e0a78c', yeux: '#4a3526', corpulence: 0.7,
      percu: { ex_abdo: 'Sous les côtes à droite, elle dit que c’est sensible, mais le muscle reste mou. Tu y laisses les doigts et tu lui demandes d’inspirer à fond : elle va jusqu’au bout. Ailleurs, le ventre s’enfonce.', ex_foie: 'Le blanc de ses yeux est blanc, sa peau a une couleur normale. Tu ne sens pas le bord du foie.' },
      constats: { ex_abdo: sensible('de l’hypochondre droit', 'droite?|hypochondre|hcd|murphy', ', signe de Murphy négatif'), ex_foie: sansIctere },
    }),
    'gastro-hepatite': base({
      hair: '#2b1d17', skin: '#dcb062', yeux: '#4a3526', barbe: true, ictere: 1,
      percu: { ex_foie: 'Regarde sa peau et le blanc de ses yeux à la lumière. Aucun petit vaisseau en étoile, les flancs sonnent creux.', ex_abdo: 'Sous les côtes à droite, un bord lisse vient toucher tes doigts quand il inspire, et c’est sensible. Ailleurs, le ventre s’enfonce.', ex_neuro: 'Bras tendus, mains relevées, doigts écartés : regarde ses mains. Il te donne la date et l’endroit sans hésiter. Il pousse des deux côtés avec la même force.', ex_cutane: 'Tu regardes toute la peau à la lumière : aucune tache, quelques traces de grattage. Et sa couleur ?' },
      constats: { ex_neuro: rien({ nom: 'Examen neurologique', attendu: 'Pas d’astérixis, orienté : pas d’encéphalopathie.', sujet: NEURO + '|asterixis|flapping|orient\\w*|confus\\w*|encephalopathie', anomalies: DEFICIT + '|asterixis|flapping( tremor)?|confus\\w*|encephalopathie|desorient\\w*|trembl\\w*', ok: 'orientee?' }), ex_foie: ictere, ex_abdo: signe({ nom: 'Abdomen', attendu: 'Hépatomégalie discrète et sensible.', sujet: ABDO + '|foie|hepato\\w*', mots: 'hepatomegalie|(gros )?foie( \\w+){0,3} (palpable|augmente|gros|debord\\w*)|gros foie', autres: 'defense|contracture|spleno\\w*', partiel: [['sensib\\w*|doul\\w*', 'Bien vu, mais tu sentais aussi le bord du foie : hépatomégalie.']] }) },
    }),
    'gastro-gea-adulte': base({
      sexe: 'F', coiffure: 'carre', hair: '#8a5a34', skin: '#e2ae95', yeux: '#5d7f8c', cernes: true, pale: 0.3,
      percu: { ex_hydratation: 'Sa langue est sèche et ton doigt colle à ses joues. Le pli de peau s’efface vite. Tu appuies sur un ongle : la couleur revient en 2 secondes. Ses genoux ont une couleur normale.', ex_abdo: 'Ça gargouille beaucoup. Elle dit que c’est sensible partout, mais le ventre s’enfonce sans résister.' },
      constats: { ex_hydratation: deshySeche, ex_abdo: souple },
    }),
    'neuro-pfp': base({
      hair: '#5b3b26', skin: '#dfa588', yeux: '#5f8fb0', paralysie: 'D', facePeri: true, sequence: ['av_face'],
      percu: { ex_otoscopie: 'Tu passes l’otoscope d’une oreille à l’autre : aucune petite cloque dans les conduits. Regarde l’image des deux tympans.', ex_neuro: 'Il sourit, puis lève les sourcils, puis ferme fort les yeux : regarde les deux côtés, en bas et en haut. Sous la paupière qui ne descend pas, l’œil part vers le haut. Le reste est pareil des deux côtés : force, réflexes, sensibilité.', ex_orl: 'Il ouvre la bouche : pas de petite cloque, la gorge est rose. Devant les oreilles, rien n’est gonflé.', ex_inspection: 'Regarde son visage au repos : le pli de la joue, la bouche, les yeux. À toi de décrire.' },
      constats: { ex_neuro: signe({ nom: 'Visage', attendu: 'Paralysie faciale périphérique droite : bas et haut du visage touchés, œil qui ne ferme pas (Charles Bell). Reste normal.', sujet: NEURO + '|facial\\w*|visage|bouche|sourire|bell|front|paupiere', mots: '(paralysie|pares\\w*|asymetrie|atteinte)( \\w+){0,3} (faciale?|visage)|pfp\\b|pf\\b|charles bell|(facial|visage)( \\w+){0,3} (paralys\\w*|asymetri\\w*)', contre: [['(faciale?|visage|cote|pfp)( \\w+){0,3} gauche', 'Le côté paralysé était le droit.'], ['centrale?', 'Le front et la paupière étaient touchés : elle est périphérique.']], plus: [['peripherique|pfp\\b|front|sourcils?|paupiere|oeil|bell|superieure?|haut', 'Il fallait dire que le haut du visage était touché aussi : périphérique.'], ['droite?', 'Il fallait préciser le côté : à droite.']] }), ex_otoscopie: C.tympansNormaux },
    }),
    'urg-plaie-main': base({
      hair: '#7a4a28', skin: '#e0a587', yeux: '#5d7f8c', barbe: true, plaieMain: { k: 'D', doigt: 2 }, gestes: MAIN,
      percu: { ex_plaie: 'Une entaille nette de 2 cm en travers de la première phalange du majeur droit, côté paume. Tu bloques le doigt et tu lui demandes de plier le bout : rien ne bouge. Sur le bord de la pulpe côté pouce, il sent à peine ton aiguille. L’autre bord est normal.', ex_membre: 'Main posée, paume en l’air : les doigts se plient un peu tout seuls, sauf le majeur, qui reste tout droit.' },
      constats: { ex_plaie: plusieurs({ nom: 'Plaie du majeur droit', attendu: 'Flexion du bout du doigt impossible (section du fléchisseur profond) et hypoesthésie du bord radial de la pulpe (nerf collatéral).', sujet: 'plaie|doigt|majeur|tendon|flechisseur|flexion|pulpe|sensib\\w*|main', signes: ['flechisseur|tendon|tendineuse?|(flexion|flechir|plier)( \\w+){0,4} (impossible|absente?|pas|abolie|deficit)|(impossib\\w*|deficit|perte|absence|incapa\\w*|pas)( \\w+){0,4} (flexion|flechir|plier)|ne (peut|plie|flechit)', 'hypoesthes\\w*|anesthes\\w*|nerf|nerveuse|(sensibilite|sent)( \\w+){0,3} (diminu\\w*|moins|mal|abolie|pas)|(deficit|trouble)s? sensiti\\w*'], incomplet: 'Il fallait les deux atteintes : le tendon (flexion impossible) et le nerf (sensibilité diminuée).' }), ex_pouls: poulsPresents('Pouls radial perçu, doigt bien coloré.') },
    }),
    'urg-syncope': base({ sexe: 'F', coiffure: 'queue', hair: '#a8733c', skin: '#e8b8a0', yeux: '#5f8fb0', constats: { ex_ac: C.coeurNormal, ex_neuro: C.sansDeficit } }),
    'urg-morsure': base({
      sexe: 'F', coiffure: 'carre', hair: '#5b3b26', skin: '#e2a98c', yeux: '#4f6f5a', plaieMain: { k: 'G', dos: true }, gestes: MAIN,
      percu: { ex_plaie: 'Sur le dos de la main gauche, deux petits trous profonds, en regard du troisième doigt. Elle tend tous les doigts contre ta résistance. Elle sent ton aiguille partout.', ex_membre: 'La main n’est pas gonflée, aucune traînée rouge ne remonte le long du bras. Tous les doigts bougent.' },
      constats: { ex_plaie: morsure, ex_pouls: poulsPresents('Pouls radial perçu, main bien colorée.') },
    }),
    'urg-entorse': base({
      hair: '#4a3526', skin: '#dfa588', yeux: '#5b6b4a', jambesNues: true, cheville: 'D', oeilJambe: 'ex_membre', gestes: JAMBE, poulsBas: { femoral: { D: 0.95, G: 0.95 }, poplite: { D: 0.85, G: 0.85 }, pedieux: { D: 0.85, G: 0.85 } },
      percu: { ex_membre: 'Regarde la cheville droite, côté extérieur. C’est là qu’il a mal, juste devant la malléole. Tu presses le bord arrière et la pointe des deux malléoles, la base du cinquième métatarsien et l’os du milieu du pied : rien. Il se lève et fait quatre pas en grimaçant.' },
      constats: { ex_membre: { nom: 'Cheville droite', attendu: 'Œdème et ecchymose latéraux, sans douleur osseuse, appui possible : critères d’Ottawa négatifs, pas de radio.', juge(n) {
        if (!/\b(cheville|malleol\w*|ottawa|appui|metatars\w*|oedeme|ecchymose|entorse|naviculaire)\b/.test(n)) return null;
        if (/\bottawa\b.*\b(positi\w*|radio)\b/.test(n) && !/\b(pas de|sans) radio/.test(n)) return { note: 0, pourquoi: 'Aucun critère d’Ottawa : ni douleur osseuse, ni appui impossible.' };
        const o = /\bottawa\b/.test(n), os = /\b(pas|sans|aucune|absence)\b.*\b(douleur|osseu\w*|malleol\w*|metatars\w*)\b/.test(n), ap = /\b(appui|quatre pas|4 pas|marche)\b/.test(n) && !/\bappui (impossible|non)/.test(n), g = /\b(oedeme|ecchymose|gonfle\w*|hematome|entorse)\b/.test(n);
        return o || (os && (ap || g)) ? { note: 1 } : { note: 0.5, pourquoi: 'Il fallait conclure sur les critères d’Ottawa : pas de douleur osseuse et appui possible.' }; } }, ex_pouls: poulsPresents('Pouls pédieux et tibial postérieur perçus.') },
    }),
    // ───────── Enfants ─────────
    'pedia-corps-etranger': enfant({
      enfant: 2, hair: '#8a6544', skin: '#eab99c', yeux: '#5d7f8c', tenue: ['#e2654f', '#e2654f'], tonus: 1, parent: { sexe: 'F', hair: '#5b3b26', pull: '#5f9ea0' },
      poumons: { bruit: 'normal', champs: { baseD: 'sibilants', moyenD: 'sibilants' }, force: { sommetD: 0.35, moyenD: 0.4, baseD: 0.35 } },
      percu: petit('M', { ex_inspection: 'Il joue sur les genoux de sa mère, parle et proteste quand tu approches. Il tousse de temps en temps. À toi de décrire.' }),
      constats: { ex_ap: diminue('D', ', avec un sibilant localisé'), ex_resp_ped: rien({ nom: 'Signes de lutte', attendu: 'Pas de tirage important ni de cyanose.', sujet: 'tirage|lutte|cyanos\\w*|geignement|battements?|balancement|detresse', anomalies: 'tirage|signes? de (lutte|detresse)|lutte|cyanos\\w*|geignement|battements?( des ailes)?( du nez)?|balancement|detresse( respiratoire)?' }) },
    }),
    'pedia-pile': enfant({
      enfant: 1.83, sexe: 'F', coiffure: 'couettes', hair: '#7a4a28', skin: '#ecbfa4', yeux: '#4a3526', tenue: ['#f2b441', '#f2b441'], tonus: 0.8, parent: { sexe: 'F', hair: '#7a4a28', pull: '#7a6aa8' },
      percu: petit('F', { ex_orl: 'Elle bave un peu. Tu glisses l’abaisse-langue : rien dans la bouche ni dans la gorge.' }),
      constats: { ex_ap: C.poumonsNormaux, ex_abdo: C.ventreSouple },
    }),
    'pedia-torsion': base({
      enfant: 15, tenue: ['#7d8b99', '#35507a'], tonus: 0.3,      hair: '#4a3526', skin: '#e0a78c', yeux: '#5b6b4a',
      percu: { ex_testicule: 'Derrière le rideau, avec son accord et en présence d’un adulte. Le testicule gauche est plus haut que l’autre et couché à l’horizontale. Il crie quand tu l’effleures, et le soulever ne le soulage pas. Tu frôles l’intérieur de la cuisse : à droite, le testicule remonte ; à gauche, rien ne bouge.' },
      constats: { ex_testicule: plusieurs({ nom: 'Examen des bourses', attendu: 'Testicule gauche ascensionné, horizontal, très douloureux, réflexe crémastérien aboli, Prehn négatif.', sujet: 'testicul\\w*|bourses?|cremaster\\w*|prehn|torsion', signes: ['ascension\\w*|plus haut|remonte|retracte', 'horizontal\\w*', 'cremaster\\w*( \\w+){0,4} (aboli|absent)|abolition( \\w+){0,3} cremaster\\w*', 'prehn( \\w+)? negatif|(soulag\\w*|soulev\\w*)', 'doul\\w*', 'torsion'], incomplet: 'Il fallait au moins deux signes : testicule gauche remonté, horizontal, douloureux, réflexe crémastérien aboli.' }), ex_abdo: souple },
    }),
    'pedia-laryngite': enfant({
      enfant: 2, hair: '#a8845c', skin: '#edbfa6', yeux: '#5f8fb0', tenue: ['#4f7fb5', '#4f7fb5'], tirage: 0.55, parent: { sexe: 'F', hair: '#2b1d17', pull: '#c8745a' },
      percu: petit('M', { ex_resp_ped: 'Tu soulèves son maillot : regarde au-dessus du sternum quand il inspire. Quand il s’agite, chaque inspiration fait un bruit rauque et aigu que tu entends sans stéthoscope. Le thorax et le ventre bougent ensemble.', ex_orl: 'Tu regardes sans forcer : la gorge est un peu rouge. Il avale sa salive.', ex_inspection: 'Il est assis droit sur sa mère, tousse comme un phoque, avale sa salive et te regarde. À toi de décrire.' }),
      constats: {
        ex_resp_ped: plusieurs({ nom: 'Signes de lutte', attendu: 'Stridor inspiratoire à l’agitation, tirage sus-sternal léger.', sujet: 'stridor|tirage|lutte|inspiratoire|cornage|bruit', signes: ['stridor|cornage|bruit( \\w+){0,2} (inspiratoire|rauque)|dyspnee (laryngee|inspiratoire)|bradypnee inspiratoire', 'tirage|creusement|signes? de lutte'], incomplet: 'Il fallait les deux : le stridor inspiratoire et le tirage.' }),
        ex_inspection: rien({ nom: 'Inspection', attendu: 'Bon état général : pas d’hypersalivation ni de position penchée en avant (pas d’argument pour une épiglottite).', sujet: '(hyper)?saliv\\w*|bave|position|epiglottite|etat general|penche\\w*|inspection|aspect', anomalies: 'hypersalivation|bave|position( \\w+)? (penchee|assise penchee)|epiglottite|toxique|altere\\w*', ok: 'bon etat|conserve|avale' }),
      },
    }),
    'pedia-pylore': enfant({
      enfant: 0.1, duvet: true, hair: '#7a5a40', skin: '#ecb9a2', yeux: '#5b6b78', tenue: ['#a9d8c6', '#a9d8c6'], fontanelle: -0.7, cernes: true, masse: { x: -0.02, y: 0.17, w: 0.014, h: 0.012, amp: 0.007 }, parent: { sexe: 'F', hair: '#8a5a34', pull: '#3d6fb5' },
      percu: petit('M', { ex_abdo: 'Il vient de vomir, son ventre est relâché. Au creux de l’estomac, un peu à droite, une petite boule ferme roule sous ton doigt. Sous la peau, des vagues passent de gauche à droite.', ex_hydratation: 'La bouche est sèche. Il a perdu 300 g depuis la dernière pesée. Le pli de peau s’efface vite. Regarde ses yeux et le haut de son crâne.', ex_fontanelle: 'Tu passes le doigt sur le haut du crâne, bébé calme et assis : la peau est un peu en dessous du niveau de l’os.', ex_neuro: 'Il cherche le sein, serre ton doigt et bouge autant d’un côté que de l’autre.', ex_inspection: 'Il a l’air affamé et cherche à téter. À toi de décrire son visage.' }),
      constats: { ex_abdo: signe({ nom: 'Abdomen', attendu: 'Olive pylorique, ondulations péristaltiques.', sujet: ABDO + '|olive|pylor\\w*|masse|ondulations?|peristalti\\w*', mots: 'olive|ondulations?|peristalti\\w*|pylor\\w*', partiel: [['masse|boule|tumefaction|vagues', 'Bien vu, mais il fallait la nommer : l’olive pylorique.']] }), ex_hydratation: deshy('Déshydratation : muqueuses sèches, fontanelle un peu déprimée, perte de poids.') },
    }),
    'pedia-pna': enfant({
      enfant: 3, sexe: 'F', coiffure: 'couettes', hair: '#a8733c', skin: '#eab095', yeux: '#5f8fb0', tenue: ['#e8708a', '#f3b7c6'], tonus: 0.5, parent: { sexe: 'F', hair: '#6b4526', pull: '#4f7f73' },
      percu: petit('F', { ex_lombaires: 'Tu presses doucement de chaque côté du dos : à gauche, elle se tortille et pleure. À droite, elle ne réagit pas.', ex_abdo: 'Le ventre s’enfonce partout. En bas, au-dessus du pubis, elle dit « aïe ».' }),
      constats: { ex_lombaires: lombaire('G'), ex_orl: rien({ nom: 'ORL', attendu: 'Examen ORL normal.', sujet: 'orl\\b|gorge|nez|tympans?|angine|pharyn\\w*', anomalies: 'angine|rhin\\w*|pharyngite|otite|rouge|foyer( orl)?|amygdal\\w* (rouges?|grosses?)' }), ex_ap: C.poumonsNormaux, ex_cutane: C.pasDePurpura },
    }),
    'pedia-angine': enfant({
      enfant: 8, hair: '#2b1d17', skin: '#d9a07c', yeux: '#3b2a1e', tenue: ['#35507a', '#f0a04b'], ganglion: 'G', tonus: 0.5, parent: { sexe: 'F', hair: '#2b1d17', skin: '#d9a07c', pull: '#d9a13c' },
      percu: petit('M', { ex_orl: 'Il ouvre grand la bouche, sans peine. Les deux amygdales sont grosses et rouges, avec des taches blanches qui se décollent. La luette est au milieu et le voile n’est pas bombé.', ex_ganglions: 'Sous la mâchoire, des deux côtés, des petites billes roulent sous tes doigts. Il dit que ça fait mal.' }),
      constats: { ex_orl: signe({ nom: 'Gorge', attendu: 'Angine érythématopultacée, sans bombement du voile ni trismus.', sujet: 'gorge|amygdales?|angine|orl\\b|pharyn\\w*|enduit', mots: 'angine|erythemato ?pultacee?|(amygdales?)( \\w+){0,6} (rouges?|blanc\\w*|enduit|augmente\\w*|grosses?|gonfle\\w*)|enduit|pultacee?', autres: 'phlegmon|bombement|trismus', partiel: [['rouge|inflammatoire', 'Bien vu, mais il y avait aussi un enduit blanc sur les amygdales.']] }), ex_ganglions: signe({ nom: 'Ganglions', attendu: 'Adénopathies cervicales sensibles des deux côtés.', sujet: 'ganglion\\w*|adenopath\\w*|adp\\b', mots: 'adenopath\\w*|adp\\b|ganglions?\\b' }), ex_cutane: C.pasDePurpura },
    }),
  };
  const hippo = signe({ nom: 'Mains', attendu: 'Hippocratisme digital.', sujet: INSPECTION + '|hippocratisme|ongles|doigts|mains', mots: 'hippocratisme|(ongles|doigts)( \\w+){0,4} (bombes?|verre de montre|baguettes?|tambour)|verre de montre|baguettes? de tambour', partiel: [['ongles|doigts|polypn\\w*|tirage', 'Bien vu, mais il fallait nommer l’hippocratisme digital.']] });
  return [R, { base, enfant, geste, ABDO, lombaire, defense, sensible, souple, sansTurgescence, poulsPresents, deshy, deshySeche, diminue, tachy, JAMBE, hippo }]; // outils repris par js/rooms-cas.js
})();

// Chambre d'un cas complet, en garde ou lancé seul : celle écrite ci-dessus, sinon celle de sa station d'examen.
const chambreGarde = id => { const r = ROOMS_GARDE[id] || ROOMS_CAS[id] || ROOMS[id + '~examen']; return r ? { ...r, garde: true } : null; };
// Chambre de n'importe quelle station : station d'examen (js/rooms.js) ou cas complet. null : écran classique.
const chambreDe = id => ROOMS[id] || chambreGarde(id);
// Visite de l'hôpital vivant : la chambre du patient, avec les signes du jour par-dessus
const chambreDuCas = c => { if (!c.chambre) return chambreDe(c.id); const r = chambreGarde(c.chambre), s = c.salle || {}; return r && { ...r, ...s, percu: { ...r.percu, ...s.percu }, constats: { ...r.constats, ...s.constats } }; };
