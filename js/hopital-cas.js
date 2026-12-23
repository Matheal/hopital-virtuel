// Hôpital vivant : les patients du service, jour par jour (1 = lundi … 5 = vendredi).
// Chaque patient reprend un cas complet du site (nom, âge, chambre 3D). Ici : ce que l'étudiant doit décider, et ce qui arrive selon ses choix.
//  ordres  : décisions attendues. re = motif sur la phrase normalisée ; stop = c'est un arrêt ; de/lim = premier jour possible / dernier jour à temps ;
//            pts ; crit ; si(p, j) = attendu seulement si… ; pq = pourquoi (montré au bilan) ; rep = réponse de l'équipe ; geste = station de geste liée
//  examens : re, d = délai en minutes, txt(p, j) = résultat
//  erreurs : ordres dangereux. re, stop, pen, pq, si
//  jour(p, j) : tr (transmission), v (constantes), a (réponses), salle (chambre 3D), g (grille de visite), evt (appel dans la journée)
//  nuit(p, j) : conséquences au soir du jour j. p.c = complications { nom: jour }, p.h(j, texte, idOrdre) = histoire racontée au bilan
const HOPITAL = (() => {
  const { signe, rien, plusieurs, POUMON, COEUR, JUG, DEFICIT, NEURO } = Constat.outils;
  const V = (fc, pas, pad, fr, spo2, temp, gcs = 15) => ({ fc, pas, pad, fr, spo2, temp, gcs });
  const fait = (p, id, j = 9) => !!p.f[id] && p.f[id].j <= j;
  const c0 = (p, nom) => p.c[nom] || 0;

  // Constats des jours où l'examen a changé
  const K = {
    poumons: rien({ nom: 'Auscultation pulmonaire', attendu: 'Murmure vésiculaire normal des deux côtés.', sujet: POUMON, anomalies: 'crepitants?|sibilants?|rales?|foyer|ronchis?|sifflements?|diminu\\w*|aboli\\w*', ok: 'libres?|symetriques?|clairs?' }),
    crepitants: signe({ nom: 'Auscultation pulmonaire', attendu: 'Crépitants des deux côtés.', sujet: POUMON, mots: 'crepitants?|rales?', autres: 'sibilants?|ronchis?' }),
    jug: rien({ nom: 'Jugulaires', attendu: 'Pas de turgescence jugulaire.', sujet: JUG, anomalies: 'turgescen\\w*|reflux hepato( jugulaire)?|rhj|gonfle\\w*|dilate\\w*', ok: 'plates?|non (turgescentes?|visibles?)' }),
    chevilles: rien({ nom: 'Mollets et chevilles', attendu: 'Pas d’œdème, mollets souples.', sujet: 'mollets?|jambes?|oedemes?|chevilles?|godet|phlebite', anomalies: 'gonfle\\w*|oedem\\w*|douloureux|asymetri\\w*|phlebite|godet', ok: 'souples?|indolores?' }),
    mollet: signe({ nom: 'Mollets', attendu: 'Mollet gauche gonflé et douloureux.', sujet: 'mollets?|jambes?|oedemes?|phlebite|thrombose|tvp', exige: true, mots: 'gonfle\\w*|gros\\w*|augmente\\w*|oedem\\w*|asymetri\\w*|phlebite|thrombose|tvp|doul\\w*|tendu|inflammatoire', contre: [['droite?', 'C’était le mollet gauche.']] }),
    abdo: rien({ nom: 'Abdomen', attendu: 'Abdomen souple, sans défense ni globe.', sujet: 'abdom\\w*|ventre|globe|defense', anomalies: 'defense|contracture|masses?|distendu|globe', ok: 'souple|depressible' }),
    hydrate: rien({ nom: 'Hydratation', attendu: 'Plus de signe de déshydratation.', sujet: 'hydrat\\w*|deshydrat\\w*|muqueuses?|pli|langue|bouche', anomalies: 'deshydrat\\w*|seches?|pli( cutane)?( persistant)?', ok: 'humides?|bien hydratee?|bonne hydratation' }),
    neuro: rien({ nom: 'Examen neurologique', attendu: 'Pas d’astérixis, pas de déficit.', sujet: NEURO + '|asterixis|flapping', anomalies: DEFICIT + '|asterixis|flapping', ok: 'symetriques?' }),
    calme: rien({ nom: 'Inspection', attendu: 'Pas de signe de lutte respiratoire.', sujet: 'inspection|aspect|tirage|polypn\\w*|detresse|lutte|cyanos\\w*|respir\\w*', anomalies: 'tirage|polypn\\w*|detresse|lutte|cyanos\\w*|somnolen\\w*', ok: 'calme|confortable|eupneique' }),
  };
  // « plus de crépitants », « il n’a plus d’astérixis » : d'un jour à l'autre, c'est une négation
  for (const k in K) { const j = K[k].juge; K[k].juge = n => j(n.replace(/\bplus (?=(de|d|du|aucune?)\b)/g, 'pas ')); }
  const NORMAL = { poumons: { bruit: 'normal' } };

  // Médicaments et formules (phrases normalisées : minuscules, sans accents ni ponctuation)
  const R = {
    prev: '((anticoag\\w*|hbpm|heparin\\w*|calciparin\\w*|thrombo ?prophyl\\w*|enoxaparin\\w*|lovenox|innohep|tinzaparin\\w*).*(prevent\\w*|prophyla\\w*|4 ?000|0 4|40 ?mg)|(prevent\\w*|prophyla\\w*).*(anticoag\\w*|hbpm|heparin\\w*|thrombo\\w*|phlebite|embolie|enoxaparin\\w*|lovenox|calciparin\\w*|mtev|mvte))',
    hbpm: '\\b(hbpm|enoxaparin\\w*|lovenox|innohep|tinzaparin\\w*|fraxiparin\\w*|bas poids)\\b',
    hnf: '\\b(hnf|heparin\\w* (sodique|calcique|non fraction\\w*|iv|a la seringue|ivse|intraveineu\\w*|en continu|standard)|calciparin\\w*|heparine (?!de bas)\\w*|heparine$)',
    curatif: '((anticoag\\w*|hbpm|heparin\\w*|enoxaparin\\w*|lovenox|innohep|tinzaparin\\w*).*(curati\\w*|efficace|100 ui|175 ui|therapeutique)|curati\\w*.*(anticoag\\w*|hbpm|heparin\\w*|dose)|\\b(apixaban|eliquis|rivaroxaban|xarelto)\\b)',
    furo: '\\b(furosemide|lasilix|diuretique de l anse|diuretiques?)\\b', iec: '\\b(ramipril|iec|triatec|inhibiteurs? de l enzyme|antihypertenseurs?|bloqueurs? du sra)\\b',
    ains: '\\b(ibuprofene|ains|anti ?inflammatoires?( non steroidiens?)?|ketoprofene|advil|profenid|diclofenac|naproxene)\\b',
    benzo: '\\b(benzodiazepin\\w*|benzo|somniferes?|hypnotiques?|zopiclone|imovane|zolpidem|stilnox|alprazolam|xanax|oxazepam|seresta|lorazepam|temesta|diazepam|valium|midazolam|hypnovel|sedatifs?|sedation|bromazepam|lexomil)\\b',
    morph: '\\b(morphin\\w*|opio?ides?|opiaces?|oxycodone|oxynorm|codeine|tramadol|fentanyl)\\b',
    atb: '\\b(antibio\\w*|amox\\w*|augmentin|penicillin\\w*|ceftriaxone|rocephine|cefotaxime|claforan|c3g|cephalosporine\\w*|daptomycine|vancomycine|cloxacilline|oxacilline|piperacillin\\w*|tazocilline)\\b',
    aldo: '\\b(spironolactone|aldactone|eplerenone|inspra|arm\\b|antialdosterone|anti ?aldosterone|antagonistes? (du recepteur )?(de|des) l? ?(aldosterone|recepteurs? (aux )?mineralo\\w*))',
    kine: '\\b(kine\\w*|lever|lève|levee|mobilisation|mobiliser|premier lever|marche|deambul\\w*|fauteuil)\\b',
    sortie: '\\b(sortie|sortir|sort|sortante?|rentre\\w*|retour (a domicile|a la maison|au domicile|chez))\\b',
    rea: '\\b(rea|reanimat\\w*|reanimation|soins (intensifs|continus|critiques)|usi|usc|usic)\\b',
    o2: '\\b(o2|oxygene|oxygenotherapie)\\b',
    iono: '\\b(iono\\w*|kaliemie|potassium|natremie|sodium sanguin|creat\\w*|fonction renale|uree|bilan (renal|biologique|sanguin)|bio(logie)?|prise de sang)\\b',
    ecg: '\\b(ecg|electrocardio\\w*)\\b', nfs: '\\b(nfs|hemogramme|numeration|plaquettes)\\b', crp: '\\b(crp|marqueurs? inflammatoires?)\\b',
    rx: '\\b(radio\\w*|rx|cliche)\\b( (de |du )?(thorax|thoracique|pulmonaire|poumon\\w*|controle))?', gds: '\\b(gds|gaz( du sang)?|gazometrie)\\b', hemoc: '\\bhemoc\\w*\\b',
    angio: '\\b(angio ?(tdm|scanner|scan)\\w*|scanner (thoracique )?(injecte|avec injection)|angioscanner)\\b', senior: '\\b(senior|chef|cheffe|medecin senior)\\b',
  };
  const jourDe = n => ['', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi'][n];

  // ───────────────────────── Chambre 12 : Mme Lemaire ─────────────────────────
  const lemaire = {
    base: 'cardio-oap', ch: 12, motif: 'Suite d’un œdème aigu du poumon',
    dossier: ['Amenée dans la nuit de samedi pour un œdème aigu du poumon, traité aux urgences (VNI, dérivés nitrés, furosémide IV). Facteur déclenchant : arrêt du Lasilix et repas salés.', 'Hypertension, cœur « fatigué ». Fraction d’éjection à 35 %. Poids 62 kg.', 'Dimanche : créatinine 118 µmol/L, potassium 4,6 mmol/L, Hb 12,1 g/dL. Pas d’allergie.', 'Reste au lit depuis son arrivée.'],
    ttt: ['Furosémide 40 mg IV, 2 fois par jour', 'Ramipril 2,5 mg par jour', 'Oxygène 2 L/min aux lunettes'],
    ordres: [
      { id: 'prev', l: 'Anticoagulation préventive', re: R.prev + '|' + R.hbpm, lim: 1, pts: 3, crit: true, pq: 'Insuffisance cardiaque aiguë, 78 ans, alitée : risque élevé de phlébite et d’embolie. Énoxaparine 4 000 UI par jour en sous-cutané, possible ici (clairance d’environ 34 mL/min).', rep: 'Je lui fais la première injection ce midi.' },
      { id: 'poids', l: 'Poids chaque jour et diurèse', re: '\\b(poids|pes(er|ee|ez|e)|diurese)\\b', lim: 1, pts: 1.5, pq: 'Sous diurétique IV, le poids quotidien dit si la congestion diminue.', rep: 'Pesée tous les matins, c’est noté.' },
      { id: 'iono', l: 'Contrôle du potassium et de la créatinine', re: R.iono, exam: true, lim: 2, pts: 2, pq: 'Furosémide IV et ramipril modifient le potassium et la fonction rénale : à contrôler au moins une fois en début de semaine.' },
      { id: 'kine', l: 'Lever précoce, kinésithérapie', re: R.kine, lim: 2, pts: 1.5, pq: 'À 78 ans, quelques jours au lit suffisent à perdre des forces : lever dès que la respiration le permet.', rep: 'Le kinésithérapeute passe dans l’après-midi.' },
      { id: 'relais', l: 'Relais du furosémide par la bouche', re: '((furosemide|lasilix|diuretiques?).*(per os|orale?|bouche|comprimes?|\\bpo\\b)|(per os|voie orale|relais oral).*(furosemide|lasilix|diuretiques?))', de: 3, lim: 3, pts: 2, tout: true, si: p => !c0(p, 'ep'), pq: 'Plus de crépitants ni d’œdème : on passe par la bouche et on vérifie que l’état reste stable avant la sortie.', tot: 'Elle a encore des crépitants et des œdèmes : on garde la voie IV pour l’instant.', rep: 'J’arrête la voie IV et je lui donne le comprimé.' },
      { id: 'bb', l: 'Bêtabloquant, à petite dose', re: '\\b(betabloqu\\w*|beta bloqu\\w*|bisoprolol|carvedilol|nebivolol|metoprolol)\\b', de: 3, lim: 5, pts: 1.5, si: p => !c0(p, 'ep'), pq: 'Fraction d’éjection à 35 % : l’un des quatre traitements de fond. On le commence à petite dose, une fois la congestion levée.', rep: 'Première dose ce soir, je surveille la tension et le pouls.' },
      { id: 'arm', l: 'Antagoniste de l’aldostérone', re: R.aldo, lim: 5, pts: 1, si: p => !c0(p, 'ep'), pq: 'Deuxième traitement de fond (spironolactone ou éplérénone), avec contrôle du potassium et de la créatinine.', rep: 'Bien noté.' },
      { id: 'sglt2', l: 'Gliflozine (iSGLT2)', re: '\\b(i?sglt2|gliflozin\\w*|dapagliflozin\\w*|empagliflozin\\w*|forxiga|jardiance)\\b', lim: 5, pts: 1, si: p => !c0(p, 'ep'), pq: 'Traitement de fond selon la recommandation européenne (dapagliflozine ou empagliflozine).', rep: 'Bien noté.' },
      { id: 'educ', l: 'Éducation : sel, poids, ne pas arrêter le diurétique', re: '\\b(education\\w*|eduquer|sans sel|peu sale|regime|sel|dietetic\\w*)\\b', lim: 5, pts: 1.5, pq: 'C’est l’arrêt du Lasilix et le sel qui l’ont amenée ici : sans explication, elle revient.', rep: 'L’infirmier·e d’éducation passera la voir.' },
      { id: 'rdv', l: 'Consultation de cardiologie dans les 2 semaines', re: '((consult\\w*|rdv|rendez vous|suivi|revoir|revue).*(cardio\\w*|medecin|semaines?|jours)|cardiologue)', de: 3, lim: 5, pts: 1.5, si: p => !c0(p, 'ep'), pq: 'Une visite précoce, 1 à 2 semaines après la sortie, est recommandée pour vérifier congestion et tolérance.', rep: 'Le rendez-vous est pris.' },
      { id: 'sortie', l: 'Sortie organisée', re: R.sortie, de: 4, lim: 5, pts: 1.5, si: p => !c0(p, 'ep'), pq: 'Stable sous traitement par la bouche, sans oxygène : elle peut rentrer.' },
      { id: 'curatif', l: 'Anticoagulation curative', re: R.curatif, de: 3, lim: 3, pts: 3, crit: true, si: p => c0(p, 'ep'), pq: 'Embolie pulmonaire probable : on anticoagule sans attendre le scanner.', rep: 'Je l’injecte tout de suite.' },
      { id: 'angio', l: 'Angioscanner thoracique', re: R.angio, exam: true, de: 3, lim: 3, pts: 2, si: p => c0(p, 'ep'), pq: 'C’est l’examen qui confirme l’embolie pulmonaire.' },
    ],
    examens: [
      { id: 'iono', l: 'Ionogramme et créatinine', re: R.iono, d: 90, txt: (p, j) => `Na 137, K ${j === 1 ? '4,2' : j === 2 ? '3,7' : c0(p, 'hypok') ? '2,8' : '4,1'} mmol/L, créatinine ${[0, 118, 116, 112, 110, 108][j]} µmol/L.` },
      { id: 'angio', l: 'Angioscanner thoracique', re: R.angio, d: 60, txt: p => c0(p, 'ep') ? 'Embolie pulmonaire bilatérale, segmentaire. Ventricule droit de taille normale.' : 'Pas d’embolie pulmonaire.' },
      { id: 'rx', l: 'Radiographie de thorax', re: R.rx, d: 60, txt: (p, j) => j < 3 ? 'Grosse silhouette cardiaque, surcharge en régression.' : 'Grosse silhouette cardiaque, poumons clairs.' },
      { id: 'ecg', l: 'ECG', re: R.ecg, d: 15, txt: p => c0(p, 'ep') ? 'Tachycardie sinusale, sans autre anomalie.' : 'Rythme sinusal, pas de trouble de la repolarisation.' },
      { id: 'dopp', l: 'Écho-Doppler veineux', re: '\\b(doppler|echo ?doppler|echo\\w* (des )?(membres|jambes|mollets?))\\b', d: 90, txt: p => c0(p, 'ep') ? 'Thrombose veineuse profonde poplitée gauche.' : 'Pas de thrombose.' },
    ],
    erreurs: [
      { id: 'bbtot', l: 'Bêtabloquant commencé trop tôt', re: '\\b(betabloqu\\w*|beta bloqu\\w*|bisoprolol|carvedilol|nebivolol|metoprolol)\\b', si: (p, j) => j < 3, pen: 1, pq: 'Elle était encore congestive : on attend la fin de la poussée avant de commencer.', rep: 'Le senior préfère attendre qu’elle n’ait plus de crépitants.' },
      { id: 'stopfuro', l: 'Arrêt du furosémide', re: R.furo, stop: true, pen: 3, pq: 'C’est l’arrêt du diurétique qui avait déclenché l’œdème pulmonaire.', rep: 'D’accord, j’arrête le furosémide.' },
      { id: 'remplir', l: 'Remplissage', re: '\\b(remplissage|serum physiologique|sale isotonique|nacl|ringer|hydratation iv)\\b', pen: 2, pq: 'Son cœur ne supporte pas une surcharge en eau et en sel.' },
      { id: 'ains', l: 'Anti-inflammatoire', re: R.ains, pen: 2, pq: 'Un AINS retient l’eau et le sel, et abîme le rein sous ramipril et diurétique.' },
    ],
    jour(p, j) {
      const oedeme = c0(p, 'oap') === j, ep = c0(p, 'ep'), sec = j >= 3;
      if (oedeme) return { tr: 'Nuit difficile : elle s’est assise au bord du lit, elle étouffe. Plus de diurétique depuis hier.', v: V(110, 172, 94, 28, 88, 36.9), alerte: true,
        a: { motif: 'J’étouffe de nouveau, comme samedi…', debut: 'Depuis cette nuit.', sg_dyspnee: 'Je ne peux pas m’allonger.', localisation: 'Je n’ai pas mal.', sg_toux: 'Je tousse, c’est mousseux.' }, salle: {}, g: 'motif, sg_dyspnee, ex_constantes, ex_ap:2, ex_jugulaires, ex_mollets, com_annonce=Lui explique ce qui se passe' };
      if (ep) return { tr: j === ep ? 'Brusquement essoufflée vers 6 h, avec une douleur du côté droit. J’ai mis 4 litres d’oxygène.' : 'Moins essoufflée, 1 litre d’oxygène. Mollet gauche encore gonflé.', alerte: j === ep,
        v: j === ep ? V(118, 112, 68, 28, 89, 37.6) : V(88, 126, 72, 20, 95, 37.2),
        a: { motif: j === ep ? 'Je n’arrive plus à respirer, c’est venu d’un coup ce matin.' : 'Je respire mieux, docteur.', debut: 'C’est arrivé d’un coup, vers 6 heures.', localisation: 'Un point sur le côté droit.', facteurs: 'Ça fait mal quand je respire fort.', sg_dyspnee: 'Même sans bouger, je manque d’air.', sg_toux: 'Non, je ne tousse pas.', sg_oedeme: 'C’est surtout ma jambe gauche, elle me tire.', sg_palpitations: 'Le cœur bat vite.',
          ex_ap: 'Murmure vésiculaire normal des deux côtés.', ex_ac: 'Rythme régulier, galop discret.', ex_jugulaires: 'Pas de turgescence jugulaire.', ex_mollets: 'Mollet gauche gonflé et douloureux.', ex_inspection: 'Patiente inquiète, polypnéique.' },
        salle: { ...NORMAL, jugulaires: false, oedemes: false, mollet: 'G', tirage: j === ep ? 0.4 : false, percu: { ex_jugulaires: 'Buste relevé, son cou reste plat, même quand tu appuies sur le foie.', ex_mollets: 'Le mollet gauche est plus large que l’autre, chaud, et elle grimace quand tu le presses.' }, constats: { ex_ap: K.poumons, ex_jugulaires: K.jug, ex_mollets: K.mollet } },
        g: 'motif, debut, localisation, ex_constantes, ex_ap, ex_mollets:2, com_annonce=Lui explique ce que tu cherches' };
      const lit = !fait(p, 'kine') && j > 2;
      return { tr: ['', 'Bonne nuit, elle dort avec deux oreillers. 2 litres d’oxygène. N’a pas quitté son lit.', `Elle a uriné 2 litres. ${fait(p, 'poids') ? 'Poids : 60,8 kg (−1,2 kg).' : 'Pas de poids noté.'} 1 litre d’oxygène.`, `Oxygène arrêté cette nuit, saturation correcte. ${fait(p, 'poids') ? 'Poids : 59,4 kg.' : 'Pas de poids noté.'}`, c0(p, 'hypok') === j ? 'Crampes dans les jambes toute la nuit, palpitations.' : 'Bonne nuit, rien à signaler.', 'Elle demande quand elle peut rentrer.'][j] + (lit ? ' Elle tient mal debout.' : ''),
        v: [0, V(88, 138, 78, 20, 95, 36.8), V(84, 134, 76, 18, 95, 36.7), V(78, 128, 74, 16, 96, 36.6), V(76, 126, 72, 16, 96, 36.6), V(72, 124, 72, 16, 97, 36.6)][j],
        a: { motif: j < 3 ? 'Ça va mieux que samedi, mais je suis encore essoufflée dès que je bouge.' : c0(p, 'hypok') === j ? 'J’ai eu des crampes toute la nuit, et le cœur qui saute.' : 'Je me sens bien. Je voudrais rentrer chez moi.', debut: 'Depuis samedi soir.', sg_dyspnee: j < 3 ? 'À plat, ce n’est pas encore ça : deux oreillers.' : 'Non, je dors à plat maintenant.', sg_toux: j < 3 ? 'Un peu, le matin.' : 'Non.', sg_oedeme: j < 3 ? 'Mes chevilles sont moins gonflées.' : 'Elles ont dégonflé.', localisation: 'Je n’ai mal nulle part.', sg_palpitations: c0(p, 'hypok') === j ? 'Oui, il a des ratés.' : 'Non.',
          ex_ap: j < 3 ? 'Crépitants des deux bases.' : 'Murmure vésiculaire normal.', ex_ac: 'Rythme régulier, galop.', ex_jugulaires: j < 3 ? 'Turgescence jugulaire.' : 'Pas de turgescence jugulaire.', ex_mollets: j < 3 ? 'Œdèmes des deux chevilles, mollets souples.' : 'Pas d’œdème, mollets souples.', ex_inspection: 'Patiente calme.' },
        salle: sec ? { ...NORMAL, jugulaires: false, oedemes: false, tirage: false, percu: { ex_jugulaires: 'Buste relevé, son cou reste plat, même quand tu appuies sur le foie.', ex_mollets: 'Les mollets sont souples. Ton doigt ne laisse aucun creux aux chevilles.' }, constats: { ex_ap: K.poumons, ex_jugulaires: K.jug, ex_mollets: K.chevilles } }
          : { tirage: false, constats: { ex_ap: { ...K.crepitants, attendu: 'Crépitants des deux bases.' } } },
        g: j < 5 ? 'motif, sg_dyspnee, ex_constantes, ex_ap:2, ex_jugulaires, ex_mollets, com_annonce=Lui explique la suite' : 'motif, sg_dyspnee, mode_vie=Conditions de vie à la maison, ex_constantes, ex_ap:2, ex_mollets, com_annonce=Lui explique la sortie',
        evt: j === 2 ? { t: 330, txt: 'Mme Lemaire voudrait « quelque chose de fort » pour son genou, elle réclame son ibuprofène.', id: 'ains', ok: 'paracetamol|doliprane|dafalgan|stop' } : null };
    },
    nuit(p, j) {
      if (p.e.stopfuro && p.e.stopfuro.j === j && !c0(p, 'oap')) { p.c.oap = j + 1; p.h(j + 1, 'Nouvel œdème aigu du poumon, après l’arrêt du furosémide.', 'stopfuro'); return; }
      if (c0(p, 'oap') === j && !p.f.reprise) p.rea('Œdème aigu du poumon qui se répète : transférée en soins intensifs.');
      if (j === 2 && !fait(p, 'prev')) { p.c.ep = 3; p.h(3, 'Embolie pulmonaire. Elle était alitée depuis samedi, sans anticoagulation préventive.', 'prev'); }
      if (c0(p, 'ep') === j && !fait(p, 'curatif')) p.mort('Deuxième embolie pulmonaire dans la nuit, massive. L’anticoagulation curative n’avait pas été commencée.', 'curatif');
      if (j === 3 && !fait(p, 'iono') && !c0(p, 'ep')) { p.c.hypok = 4; p.h(4, 'Crampes et palpitations : potassium à 2,8 mmol/L, jamais contrôlé sous furosémide.', 'iono'); }
      if (j === 4 && !fait(p, 'kine')) p.h(5, 'Elle a perdu des forces : elle ne marche plus seule jusqu’aux toilettes.', 'kine');
    },
    extra: [{ id: 'reprise', re: R.furo, si: (p, j) => c0(p, 'oap') === j, rep: 'Furosémide IV repris tout de suite, je la mets en position assise.' }],
  };

  // ───────────────────────── Chambre 14 : M. Roux ─────────────────────────
  const roux = {
    base: 'gastro-cirrhose', ch: 14, motif: 'Cirrhose, gros ventre et fièvre',
    dossier: ['Cirrhose liée à l’alcool, connue depuis 2 ans, abstinent depuis 6 mois. Arrivé cette nuit pour un ventre qui gonfle, des douleurs et de la fièvre depuis 4 jours.', 'Aux urgences : créatinine 128 µmol/L (90 il y a un mois), sodium 129 mmol/L, TP 48 %, plaquettes 72 G/L, bilirubine 62 µmol/L, albumine 24 g/L.', 'Échographie : ascite abondante. L’ascite n’a pas encore été ponctionnée.', 'Poids 72 kg. Pas d’allergie.'],
    ttt: ['Spironolactone 100 mg par jour', 'Furosémide 40 mg par jour', 'Propranolol 80 mg par jour'],
    ordres: [
      { id: 'ponction', l: 'Ponction d’ascite', re: '\\b(ponction\\w*|ponctionn\\w*|analyse).*(ascite|liquide|abdom\\w*)|\\bponction exploratrice\\b|ponction d ascite', exam: true, lim: 1, pts: 3, crit: true, geste: 'gastro-cirrhose~procedure', pq: 'Cirrhose, ascite et fièvre : la ponction se fait sans délai, à l’arrivée. Plus de 250 neutrophiles par mm³ = infection du liquide d’ascite.' },
      { id: 'atb', l: 'Antibiotique (céphalosporine de 3e génération)', re: R.atb, lim: 1, pts: 3, crit: true, pq: 'L’infection du liquide d’ascite se traite dès le diagnostic, sans attendre la culture : céfotaxime ou ceftriaxone, 5 à 7 jours au moins.', rep: 'Première dose dans dix minutes.' },
      { id: 'albu', l: 'Albumine : 1,5 g/kg le premier jour', re: '\\balbumine\\b', lim: 1, pts: 2.5, crit: true, pq: '1,5 g/kg au diagnostic puis 1 g/kg le 3e jour : diminue le risque d’insuffisance rénale et la mortalité.', rep: 'Je la commande à la pharmacie, 108 g pour ses 72 kg.' },
      { id: 'stopbb', l: 'Arrêt du propranolol', re: '\\b(propranolol|avlocardyl|betabloqu\\w*|beta bloqu\\w*)\\b', stop: true, lim: 1, pts: 1.5, pq: 'En cas d’infection du liquide d’ascite ou d’atteinte rénale, on suspend le bêtabloquant ; on pourra le reprendre après.', rep: 'Je le retire du pilulier.' },
      { id: 'stopdiu', l: 'Arrêt des diurétiques', re: '\\b(diuretiques?|furosemide|lasilix|spironolactone|aldactone)\\b', stop: true, lim: 1, pts: 1.5, pq: 'Sa créatinine monte et sa confusion apparaît : les diurétiques aggravent les deux.', rep: 'Diurétiques arrêtés.' },
      { id: 'lactu', l: 'Lactulose', re: '\\b(lactulose|duphalac|lactitol|laxatifs?)\\b', lim: 1, pts: 2, pq: 'Ralenti, astérixis, constipé : encéphalopathie débutante. Lactulose jusqu’à 2 ou 3 selles molles par jour.', rep: 'Un sachet maintenant, puis matin, midi et soir.' },
      { id: 'iono', l: 'Contrôle de la créatinine et du sodium', re: R.iono, exam: true, lim: 2, pts: 1.5, pq: 'Le rein est l’organe à surveiller dans cette infection.' },
      { id: 'albu3', l: 'Albumine : 1 g/kg le 3e jour', re: '\\balbumine\\b', de: 3, lim: 3, pts: 2, pq: 'La deuxième dose se donne le 3e jour.', rep: '72 g cet après-midi.' },
      { id: 'ponc48', l: 'Ponction de contrôle à 48 heures', re: '\\b(ponction\\w*|ponctionn\\w*|recontrol\\w*).*(ascite|liquide|control\\w*|48)|\\bponction\\b', exam: true, de: 3, lim: 3, pts: 2, si: p => fait(p, 'ponction', 2), pq: 'Elle vérifie que l’antibiotique marche : les neutrophiles doivent avoir baissé d’au moins 25 %.' },
      { id: 'norflo', l: 'Prévention des récidives (norfloxacine)', re: '\\b(norfloxacin\\w*|quinolones?|prophylaxie|antibioprophylaxie|prevention (secondaire|de la recidive|des recidives))\\b', de: 4, lim: 5, pts: 1.5, pq: 'Après une première infection, un antibiotique préventif au long cours est recommandé.', rep: 'Noté pour la suite du traitement.' },
      { id: 'hepato', l: 'Avis hépatologique, discuter la greffe', re: '\\b(hepatolog\\w*|hepato|gastro\\w*|greffe|transplant\\w*)\\b', lim: 5, pts: 1.5, pq: 'Cirrhose décompensée : la question de la greffe se pose, il est abstinent depuis 6 mois.', rep: 'L’hépatologue passera le voir demain.' },
      { id: 'reachoc', l: 'Appel de la réanimation et remplissage', re: R.rea + '|\\bremplissage\\b', lim: 5, pts: 2, crit: true, si: p => c0(p, 'choc'), pq: 'Tension effondrée et infection : choc septique, il faut remplir et appeler la réanimation.', rep: 'Remplissage en route, le réanimateur arrive.' },
    ],
    examens: [
      { id: 'ponc48', l: 'Ponction d’ascite de contrôle', re: '\\bponction\\w*\\b|\\bponctionn\\w*', gr: 'ponction', si: (p, j) => j >= 3 && fait(p, 'ponction', j - 1), d: 60, txt: p => fait(p, 'atb', 1) ? '120 neutrophiles/mm³ : nette baisse, l’antibiotique est efficace.' : '590 neutrophiles/mm³ : pas de baisse franche.' },
      { id: 'ponction', l: 'Ponction d’ascite', re: '\\bponction\\w*\\b|\\bponctionn\\w*', d: 60, txt: () => '680 neutrophiles/mm³. Culture en cours. Protides 9 g/L.' },
      { id: 'iono', l: 'Ionogramme et créatinine', re: R.iono, d: 90, txt: (p, j) => c0(p, 'rein') ? `Na 126, K 5,1 mmol/L, créatinine ${j === 3 ? 245 : 268} µmol/L.` : `Na ${[0, 129, 130, 131, 133, 134][j]}, K 4,3 mmol/L, créatinine ${[0, 128, 120, 108, 98, 94][j]} µmol/L.` },
      { id: 'hemoc', l: 'Hémocultures', re: R.hemoc, d: 900, txt: () => 'Hémocultures : Escherichia coli sensible à la ceftriaxone.' },
      { id: 'crp', l: 'CRP', re: R.crp, d: 90, txt: (p, j) => `CRP ${fait(p, 'atb', 1) ? [0, 65, 58, 34, 20, 12][j] : 65 + 40 * j} mg/L.` },
    ],
    erreurs: [
      { id: 'ains', l: 'Anti-inflammatoire', re: R.ains, pen: 3, pq: 'Chez un cirrhotique avec ascite, un AINS peut déclencher une insuffisance rénale.' },
      { id: 'amino', l: 'Aminoside', re: '\\b(aminosides?|gentamicin\\w*|amikacin\\w*|genta)\\b', pen: 2, pq: 'Toxique pour un rein déjà fragile : à éviter chez le cirrhotique.' },
      { id: 'benzo', l: 'Sédatif', re: R.benzo + '|' + R.morph, pen: 3, pq: 'Un sédatif aggrave l’encéphalopathie, jusqu’au coma.' },
      { id: 'contbb', l: 'Propranolol poursuivi', re: '\\b(propranolol|avlocardyl)\\b', pen: 1, si: (p, j) => j < 4, pq: 'À suspendre pendant l’infection.' },
    ],
    jour(p, j) {
      const choc = c0(p, 'choc'), ence = c0(p, 'ence') && (!fait(p, 'lactu', j - 1)), rein = c0(p, 'rein'), mieux = j >= 3 && !choc && !ence;
      return { tr: choc === j ? 'Tension à 78, mains froides, il répond à peine. Je suis inquiète.' : ence ? 'Il dort beaucoup, se réveille quand on le secoue et ne sait plus où il est.' : ['', 'Arrivé à 4 h. Fébrile, ralenti, pas de selle depuis 3 jours. Ventre très tendu.', 'Encore 38 cette nuit. Il a mal au ventre.', 'Plus de fièvre, il a mangé.', 'Bonne nuit. Il discute avec son voisin de couloir.', 'Ventre moins tendu, il marche.'][j] + (rein ? ' Il n’a presque pas uriné.' : ''), alerte: choc === j,
        v: choc === j ? V(124, 78, 42, 26, 93, 39.1, 13) : ence ? V(92, 104, 60, 18, 96, 37.6, 12) : [0, V(98, 108, 62, 18, 97, 38.2, 14), V(94, 106, 60, 18, 97, 38.0, 14), V(84, 108, 62, 16, 97, 37.2), V(80, 110, 64, 16, 98, 36.9), V(78, 112, 66, 16, 98, 36.8)][j],
        a: { motif: mieux ? 'Mon ventre me tire moins, je dors mieux.' : 'Mon ventre est tendu, ça me fait mal partout dedans.', debut: 'Depuis 4 jours avant de venir.', sg_cognitif: mieux ? 'J’ai les idées claires, ma femme l’a remarqué.' : 'Je suis un peu à côté, on m’a dit.', sg_digestif: fait(p, 'lactu', j - 1) ? 'Oui, deux ou trois fois par jour maintenant.' : 'Toujours constipé.', sg_fievre: mieux ? 'Non, plus de frissons.' : 'J’ai eu des frissons.', sg_urinaire: rein ? 'Je n’urine presque plus.' : 'J’urine normalement.',
          ex_glasgow: ence ? 'GCS 12, somnolent et désorienté.' : mieux ? 'GCS 15.' : 'GCS 14, ralenti.', ex_neuro: mieux ? 'Pas d’astérixis, pas de déficit.' : 'Astérixis.', ex_abdo: 'Ascite, sensibilité diffuse.' },
        salle: mieux ? { flapping: false, somnolent: 0, percu: { ex_glasgow: 'Il a les yeux ouverts, te dit la date et où il est, et serre ta main quand tu le demandes.', ex_neuro: 'Bras tendus, mains relevées, doigts écartés : rien ne bouge. Il pousse des deux côtés avec la même force.' }, constats: { ex_glasgow: Constat.outils.glasgow(15, 'Glasgow 15 (Y4 V5 M6).', 'Il ouvrait les yeux, parlait normalement et obéissait : 15.', 'conscient|oriente'), ex_neuro: K.neuro } } : ence ? { somnolent: 0.6, percu: { ex_glasgow: 'Il ouvre les yeux quand tu lui parles fort, dit des phrases sans savoir où il est, et montre l’endroit que tu pinces sans obéir.' }, constats: { ex_glasgow: Constat.outils.glasgow(12, 'Glasgow 12 (Y3 V4 M5).', 'Yeux à la voix 3, confus 4, montre la douleur 5 : 12.', 'somnolent|confus|desoriente') } } : {},
        g: 'motif, sg_cognitif, sg_digestif=Transit, ex_constantes, ex_abdo:2, ' + (ence || choc ? 'ex_glasgow:2' : 'ex_glasgow, ex_neuro=Recherche d’un astérixis') + ', com_annonce=Lui explique la situation',
        evt: j === 1 ? { t: 300, txt: 'M. Roux est agité, il arrache sa perfusion. Je lui donne un Valium ?', id: 'benzo', ok: 'stop' } : null };
    },
    nuit(p, j) {
      if (j === 1 && !fait(p, 'atb')) { p.c.choc = 2; p.h(2, 'Choc septique : l’infection du liquide d’ascite n’a pas été traitée le premier jour.', 'atb'); }
      if (c0(p, 'choc') === j) { if (!fait(p, 'atb')) return p.mort('Mort d’un choc septique. Aucun antibiotique n’a été donné en deux jours.', 'atb'); if (!fait(p, 'reachoc')) return p.rea('La tension continue de chuter malgré l’antibiotique : la réanimation est appelée en urgence dans la nuit.', 'reachoc'); return p.rea('Pris en réanimation à temps, il s’améliore là-bas.', null); }
      if (p.e.benzo && p.e.benzo.j === j && !c0(p, 'ence')) { p.c.ence = j + 1; p.h(j + 1, 'Encéphalopathie : il ne sait plus où il est après le sédatif.', 'benzo'); }
      if (j === 2 && !fait(p, 'lactu') && !c0(p, 'ence')) { p.c.ence = 3; p.h(3, 'Encéphalopathie hépatique : toujours constipé, sans lactulose.', 'lactu'); }
      if (j === 2 && (!fait(p, 'albu') || (!fait(p, 'stopdiu') && !fait(p, 'stopbb')))) { p.c.rein = 3; p.h(3, fait(p, 'albu') ? 'Insuffisance rénale : diurétiques et propranolol ont été poursuivis pendant l’infection.' : 'Insuffisance rénale : il n’a pas reçu d’albumine.', fait(p, 'albu') ? 'stopdiu' : 'albu'); }
      if (c0(p, 'ence') && j >= c0(p, 'ence') + 1 && !fait(p, 'lactu')) p.rea('Coma hépatique : transféré en réanimation.', 'lactu');
    },
  };

  // ───────────────────────── Chambre 15 : M. Vidal ─────────────────────────
  const vidal = {
    base: 'cardio-endocardite', ch: 15, motif: 'Fièvre sur prothèse valvulaire',
    dossier: ['Prothèse aortique mécanique depuis 4 ans, sous Préviscan. Fièvre depuis 3 semaines, commencée après des soins dentaires. A reçu quelques jours d’amoxicilline en ville.', 'Trois paires d’hémocultures prélevées cette nuit aux urgences, en cours.', 'Hb 10,4 g/dL, leucocytes 13 G/L, CRP 96 mg/L, créatinine 108 µmol/L, INR 2,8. ECG d’entrée normal (PR 160 ms).', 'Échographie par voie thoracique : peu contributive à cause de la prothèse. Poids 75 kg. Pas d’allergie.'],
    ttt: ['Fluindione (Préviscan) 20 mg par jour'],
    ordres: [
      { id: 'eto', l: 'Échographie transœsophagienne', re: '\\b(eto|trans ?oesophagien\\w*|echo\\w*.*oesophag\\w*)\\b', exam: true, lim: 1, pts: 2.5, crit: true, pq: 'Sur une prothèse, l’échographie par voie thoracique ne suffit pas : c’est l’ETO qui montre la végétation et l’abcès.' },
      { id: 'atb', l: 'Antibiotique IV', re: R.atb, lim: 2, pts: 3, crit: true, pq: 'Les hémocultures sont faites : on traite. Pour un streptocoque oral sensible : amoxicilline 100 à 200 mg/kg/j IV ou ceftriaxone 2 g/j IV.', rep: 'Première perfusion en route.' },
      { id: 'ecg', l: 'ECG tous les jours', re: R.ecg, exam: true, lim: 2, pts: 2, crit: true, pq: 'Un PR qui s’allonge peut être le premier signe d’un abcès autour de la valve aortique.' },
      { id: 'hnf', l: 'Relais du Préviscan par l’héparine', re: R.hnf, lim: 2, pts: 2, pq: 'Prothèse mécanique : jamais sans anticoagulant. Si une opération est probable, l’héparine est plus maniable que l’AVK.', rep: 'Seringue d’héparine préparée, on surveillera l’INR et l’anti-Xa.' },
      { id: 'dent', l: 'Bilan dentaire', re: '\\b(dent\\w*|stomato\\w*|panoramique|orthopantomo\\w*|maxillo\\w*)\\b', lim: 5, pts: 1.5, pq: 'Mauvais état dentaire et streptocoque oral : la porte d’entrée se cherche et se traite.', rep: 'Panoramique dentaire demandé, le stomatologue passera.' },
      { id: 'embol', l: 'Recherche d’emboles (imagerie)', re: '\\b(scanner|tdm|irm|tep|pet)\\b(?!.*(cardiaque|coeur|thorac))', exam: true, lim: 4, pts: 1.5, pq: 'Les emboles sont souvent silencieux : imagerie du cerveau et du corps entier.' },
      { id: 'hemoc', l: 'Hémocultures de contrôle', re: R.hemoc, exam: true, de: 3, lim: 5, pts: 1.5, pq: 'Des hémocultures encore positives 48 à 72 heures après le début du traitement annoncent une évolution grave.' },
      { id: 'duree', l: 'Durée : 6 semaines', re: '\\b(6|six) semaines\\b', de: 2, lim: 5, pts: 1.5, pq: 'Sur prothèse, 6 semaines de traitement (4 sur valve naturelle).', rep: 'Je note 6 semaines, à compter du premier jour efficace.' },
      { id: 'eto2', l: 'Nouvelle ETO ou scanner cardiaque', re: '\\b(eto|trans ?oesophagien\\w*|echo\\w*|scanner (cardiaque|du coeur|thoracique)|coroscanner)\\b', exam: true, de: 4, lim: 4, pts: 2.5, crit: true, pq: 'PR allongé sous traitement : on cherche un abcès de l’anneau aortique tout de suite.' },
      { id: 'chir', l: 'Avis de chirurgie cardiaque', re: '\\b(chir\\w*|opera\\w*|bloc operatoire|equipe endocardite|endocarditis team)\\b', lim: 4, pts: 2.5, crit: true, pq: 'Un abcès ou un bloc de conduction sur prothèse = infection non contrôlée localement : chirurgie urgente à discuter.', rep: 'Le chirurgien cardiaque prend le dossier.' },
    ],
    examens: [
      { id: 'eto2', l: 'Échographie transœsophagienne de contrôle', re: '\\b(eto|trans ?oesophagien\\w*|echo\\w*|scanner (cardiaque|du coeur|thoracique)|coroscanner)\\b', gr: 'eto', si: (p, j) => j >= 4, d: 90, txt: () => 'Abcès de l’anneau aortique, 12 mm. Végétation de 9 mm. Fuite paraprothétique plus importante.' },
      { id: 'eto', l: 'Échographie transœsophagienne', re: '\\b(eto|trans ?oesophagien\\w*|echo\\w*)\\b', d: 180, txt: () => 'Végétation de 9 mm sur la prothèse aortique, fuite paraprothétique modérée, pas d’abcès.' },
      { id: 'ecg', l: 'ECG', re: R.ecg, d: 15, txt: (p, j) => j >= 4 ? 'Rythme sinusal. PR à 260 ms (160 ms lundi). QRS fins.' : `Rythme sinusal, PR à ${[0, 160, 165, 170][j]} ms.` },
      { id: 'hemoc', l: 'Hémocultures', re: R.hemoc, d: 1100, txt: p => fait(p, 'atb', 2) ? 'Hémocultures de contrôle : stériles.' : 'Hémocultures : toujours positives à Streptococcus sanguinis.' },
      { id: 'embol', l: 'Imagerie à la recherche d’emboles', re: '\\b(scanner|tdm|irm|tep|pet)\\b(?!.*(cardiaque|coeur|thorac))', d: 180, txt: () => 'Petit infarctus de la rate. Pas de lésion au cerveau.' },
      { id: 'iono', l: 'Ionogramme et créatinine', re: R.iono, d: 90, txt: () => 'Na 138, K 4,1 mmol/L, créatinine 106 µmol/L.' },
      { id: 'crp', l: 'CRP', re: R.crp, d: 90, txt: (p, j) => `CRP ${fait(p, 'atb', 2) ? [0, 96, 90, 70, 74, 80][j] : 96 + 25 * j} mg/L.` },
      { id: 'inr', l: 'INR', re: '\\b(inr|tp|coagulation)\\b', d: 60, txt: p => p.f.stopavk || p.f.hnf ? 'INR 1,7.' : 'INR 2,8.' },
    ],
    erreurs: [
      { id: 'sansac', l: 'Anticoagulant arrêté sans relais', re: '\\b(anticoag\\w*|previscan|fluindione|avk)\\b', stop: true, soir: p => !fait(p, 'hnf'), pen: 3, pq: 'Prothèse mécanique : sans anticoagulant, elle peut se boucher ou envoyer un caillot.', rep: 'J’arrête le Préviscan. Je mets quelque chose à la place ?' },
      { id: 'im', l: 'Injection intramusculaire', re: '\\b(intramusculaire|im)\\b', pen: 2, pq: 'Sous anticoagulant, une injection intramusculaire peut provoquer un hématome.' },
      { id: 'aod', l: 'Anticoagulant oral direct', re: '\\b(aod|apixaban|eliquis|rivaroxaban|xarelto|dabigatran|pradaxa)\\b', pen: 3, pq: 'Les anticoagulants oraux directs sont interdits avec une valve mécanique.' },
      { id: 'ains', l: 'Anti-inflammatoire', re: R.ains, pen: 2, pq: 'Risque de saignement sous anticoagulant, et le rein est exposé.' },
      { id: 'cortico', l: 'Corticoïde', re: '\\b(cortic\\w*|prednison\\w*|solumedrol)\\b', pen: 2, pq: 'Infection grave en cours : pas de corticoïde.' },
    ],
    jour(p, j) {
      const sep = c0(p, 'sepsis') === j, bav = c0(p, 'bav') === j, mieux = fait(p, 'atb', j - 1) && j >= 3;
      return { tr: bav ? 'Il a perdu connaissance en se levant. Pouls à 34, je l’ai scopé.' : sep ? '39,6 toute la nuit, tension à 92, il s’essouffle.' : ['', 'Arrivé cette nuit. Frissons à 3 h, 39,2.', 'Le laboratoire a appelé : streptocoque dans les trois paires d’hémocultures (S. sanguinis, sensible à l’amoxicilline).', mieux ? 'Première nuit sans fièvre.' : 'Toujours 38,8 cette nuit.', mieux ? 'Un peu de fièvre revenue, 38,1. Il se dit fatigué.' : 'Toujours fébrile.', 'Le bloc a appelé pour son dossier.'][j] + (j >= 3 && fait(p, 'ecg', j - 1) && j === 4 ? ' ECG du matin dans les résultats.' : ''), alerte: bav || sep,
        v: bav ? V(34, 88, 48, 22, 95, 38.0) : sep ? V(122, 92, 46, 28, 91, 39.6) : [0, V(102, 128, 64, 18, 97, 38.7), V(98, 126, 62, 18, 97, 38.4), V(86, 124, 62, 16, 97, mieux ? 37.3 : 38.8), V(88, 122, 58, 18, 97, 38.1), V(84, 120, 58, 18, 97, 37.8)][j],
        a: { motif: bav ? 'Je me suis levé, et plus rien. Je me suis retrouvé par terre.' : mieux ? 'J’ai moins de frissons, mais je suis épuisé.' : 'J’ai de la fièvre et des frissons, ça ne passe pas.', sg_dyspnee: sep ? 'Oui, je m’essouffle dans le lit.' : 'Non.', sg_neuro: 'Non, je parle et je bouge bien.', localisation: 'Pas de douleur dans la poitrine.', sg_malaise: bav ? 'Oui, ce matin, d’un coup.' : 'Non.', ...(sep ? { ex_ap: 'Crépitants des deux bases.' } : { ex_ap: 'Murmure vésiculaire normal.' }) },
        salle: sep ? { poumons: { bruit: 'crepitants' }, constats: { ex_ap: K.crepitants } } : { constats: { ex_ap: K.poumons } },
        g: 'motif, sg_dyspnee, sg_neuro=Cherche un signe neurologique (embole), ex_constantes, ex_ac:2, ' + (j === 1 ? 'ex_cutane:2, ' : '') + (sep ? 'ex_ap:2, ' : '') + 'ex_neuro, com_annonce=Lui explique la situation' };
    },
    auto(p, j) { return fait(p, 'ecg', j - 1) && j >= 3 ? [{ id: 'ecg', l: 'ECG du matin' }] : []; },
    nuit(p, j) {
      if (j === 2 && !fait(p, 'atb')) { p.c.sepsis = 3; p.h(3, 'Infection non traitée : la valve fuit, le cœur ne suit plus.', 'atb'); }
      if (c0(p, 'sepsis') === j) return fait(p, 'atb') ? p.rea('Insuffisance cardiaque sur infection de prothèse : transféré en réanimation, opéré en urgence.', 'atb') : p.mort('Mort d’un choc septique. L’endocardite n’a pas été traitée.', 'atb');
      if (j === 4 && !fait(p, 'chir')) { p.c.bav = 5; p.h(5, 'Bloc de conduction complet et perte de connaissance : un abcès s’est creusé près de la valve.' + (fait(p, 'ecg') ? ' L’ECG de jeudi l’annonçait.' : ' Sans ECG quotidien, personne ne l’a vu venir.'), fait(p, 'ecg') ? 'chir' : 'ecg'); }
      if (j === 5) { if (c0(p, 'bav') && !fait(p, 'chir')) return p.mort('Arrêt cardiaque sur bloc complet. Aucun chirurgien n’avait été prévenu.', 'chir'); if (fait(p, 'chir')) p.fin = 'Transféré en chirurgie cardiaque pour être opéré.'; }
    },
  };

  // ───────────────────────── Chambre 16 : Mme Robin ─────────────────────────
  const robin = {
    base: 'nephro-ira', ch: 16, motif: 'Confusion et déshydratation',
    dossier: ['84 ans, vit seule au 4e étage. Fatiguée et confuse depuis 2 jours, a peu bu, diarrhée la semaine dernière. Amenée par sa fille.', 'Hypertension, insuffisance cardiaque légère, arthrose. Poids 52 kg.', 'Aux urgences : créatinine 285 µmol/L (85 il y a 3 mois), urée 28 mmol/L, sodium 148, potassium 5,4 mmol/L. Profil fonctionnel.', 'Échographie : reins normaux, pas d’obstacle. Pas de globe. ECG : tachycardie sinusale.'],
    ttt: ['Ramipril 5 mg par jour', 'Furosémide 40 mg par jour', 'Ibuprofène 400 mg, 3 fois par jour', 'Kardégic 75 mg par jour'],
    ordres: [
      { id: 'hydra', l: 'Réhydratation par perfusion', re: '\\b(rehydrat\\w*|hydrat\\w*|perfus\\w*|serum (phy\\w*|sale|glucose)|nacl|sale isotonique|solute\\w*|cristalloid\\w*|remplissage|g5|glucose 5|ringer)\\b', lim: 1, pts: 3, crit: true, pq: 'Le rein n’est pas abîmé, il manque d’eau. On corrige sans aller trop vite : le sodium ne doit pas baisser de plus de 10 mmol/L environ par 24 heures.', rep: 'Je branche la perfusion.' },
      { id: 'stopiec', l: 'Arrêt du ramipril', re: R.iec, stop: true, lim: 1, pts: 2, crit: true, pq: 'Un IEC empêche le rein de s’adapter quand il manque d’eau, et fait monter le potassium.', rep: 'Ramipril arrêté.' },
      { id: 'stopfuro', l: 'Arrêt du furosémide', re: R.furo, stop: true, lim: 1, pts: 1.5, pq: 'Elle est déshydratée : le diurétique aggrave la perte d’eau.', rep: 'Furosémide arrêté.' },
      { id: 'stopains', l: 'Arrêt de l’ibuprofène', re: R.ains, stop: true, lim: 1, pts: 2, crit: true, pq: 'IEC, diurétique et AINS ensemble : une association connue pour bloquer le rein.', rep: 'Je retire l’ibuprofène, et je préviens sa fille.' },
      { id: 'iono', l: 'Contrôle du potassium, du sodium et de la créatinine', re: R.iono, exam: true, lim: 1, pts: 2, pq: 'Potassium à 5,4 et sodium à 148 : contrôle le jour même.' },
      { id: 'diurese', l: 'Surveiller la diurèse et le poids', re: '\\b(diurese|poids|pes(er|ee|ez|e)|bilan (entree|des entrees)|entrees sorties)\\b', lim: 1, pts: 1, pq: 'La reprise des urines est le premier signe que ça marche.', rep: 'Je note tout ce qui entre et tout ce qui sort.' },
      { id: 'prev', l: 'Anticoagulation préventive par héparine non fractionnée', re: '\\b(hnf|calciparin\\w*|heparine (calcique|non fraction\\w*|sodique|sous cutanee))\\b|heparine.*(prevent|sous cut|non fraction)', lim: 2, pts: 1.5, pq: 'Alitée, 84 ans : prévention utile. Avec une clairance d’environ 11 mL/min, pas d’HBPM : héparine non fractionnée.', rep: 'Calciparine 5 000 UI matin et soir.' },
      { id: 'kine', l: 'Lever et kinésithérapie', re: R.kine, lim: 3, pts: 1, pq: 'Pour éviter la perte d’autonomie et la confusion.', rep: 'Premier lever cet après-midi, avec le kiné.' },
      { id: 'stopperf', l: 'Diminuer ou arrêter la perfusion', re: '\\b(perfus\\w*|hydratation|rehydratation|solute\\w*|serum)\\b', stop: true, de: 3, lim: 3, pts: 2, si: p => fait(p, 'hydra', 2), pq: 'Elle est réhydratée et son cœur est fragile : continuer la perfusion la surcharge.', rep: 'Perfusion retirée, on l’aide à boire.', baisse: true },
      { id: 'aides', l: 'Aides à domicile, assistante sociale', re: '\\b(assistante? social\\w*|aides?( a domicile| menageres?)?|social\\w*|portage|infirmiere? a domicile|teleassistance|geriatr\\w*)\\b', lim: 5, pts: 1.5, pq: 'Seule, au 4e étage, sans soif : sans aide, elle recommencera.', rep: 'L’assistante sociale appelle sa fille.' },
      { id: 'educ', l: 'Plus d’AINS, conseils pour boire', re: '\\b(education\\w*|eduquer|conseils?|expliquer?|boire|contre indiqu\\w*|plus jamais|eviter)\\b', lim: 5, pts: 1, pq: 'Sa fille et elle doivent savoir quels médicaments arrêter en cas de fièvre, diarrhée ou chaleur.', rep: 'Je leur donne la fiche.' },
      { id: 'biosortie', l: 'Prise de sang de contrôle après la sortie', re: '((bio\\w*|prise de sang|creat\\w*|iono\\w*|bilan|controle).*(semaine|ville|sortie|jours|medecin)|medecin traitant)', de: 4, lim: 5, pts: 1.5, seul: true, pq: 'Contrôler la créatinine et le potassium avant de décider si le ramipril peut être repris.', rep: 'L’ordonnance de labo est prête.' },
      { id: 'sortie', l: 'Sortie organisée', re: R.sortie, de: 4, lim: 5, pts: 1.5, pq: 'Créatinine revenue près de sa valeur habituelle, elle boit et marche.' },
      { id: 'gluca', l: 'Gluconate de calcium', re: '\\b(gluconate|calcium)\\b', lim: 5, pts: 2.5, crit: true, si: p => c0(p, 'hyperk'), pq: 'Potassium à 6,9 avec un ECG anormal : le calcium protège le cœur en quelques minutes.', rep: 'J’injecte lentement, sous scope.' },
    ],
    examens: [
      { id: 'iono', l: 'Ionogramme et créatinine', re: R.iono, d: 90, txt: (p, j) => { const h = fait(p, 'hydra', Math.max(1, j - 1)); return c0(p, 'hyperk') === j ? 'Na 151, K 6,9 mmol/L, créatinine 390 µmol/L.' : !h && j > 1 ? 'Na 150, K 5,9 mmol/L, créatinine 340 µmol/L.' : `Na ${[0, 147, 143, 141, 140, 139][j]}, K ${['', '5,3', '4,8', '4,4', '4,2', '4,1'][j]} mmol/L, créatinine ${[0, 278, 190, 132, 104, 96][j]} µmol/L.`; } },
      { id: 'ecg', l: 'ECG', re: R.ecg, d: 15, txt: (p, j) => c0(p, 'hyperk') === j ? 'Ondes T amples et pointues, QRS élargis à 130 ms.' : 'Tachycardie sinusale, ondes T normales.' },
      { id: 'rx', l: 'Radiographie de thorax', re: R.rx, d: 60, txt: (p, j) => c0(p, 'surch') === j ? 'Surcharge vasculaire, petits épanchements des deux côtés.' : 'Normale pour l’âge.' },
    ],
    erreurs: [
      { id: 'hbpm', l: 'HBPM avec un rein qui ne filtre plus', re: R.hbpm, pen: 2, si: (p, j) => j < 4, pq: 'Clairance d’environ 11 mL/min : l’HBPM s’accumule et fait saigner. On choisit l’héparine non fractionnée.' },
      { id: 'kcl', l: 'Apport de potassium', re: '\\b(kcl|chlorure de potassium|diffu ?k|kaleorid|(supplement\\w*|recharge|apport).*potassium)\\b', pen: 3, si: (p, j) => j < 4, pq: 'Son potassium était déjà trop haut.' },
      { id: 'benzo', l: 'Sédatif', re: R.benzo, pen: 2, pq: 'Un sédatif aggrave la confusion et fait tomber.' },
      { id: 'cont', l: 'Contention', re: '\\b(contention\\w*|attacher|attachez|sangl\\w*)\\b', pen: 2, pq: 'Attacher une personne confuse l’agite davantage et l’expose à d’autres complications.' },
      { id: 'iode', l: 'Produit de contraste iodé', re: '\\b(iode|injecte|injection de contraste|angio ?scanner|angio ?tdm)\\b', pen: 2, si: (p, j) => j < 4, pq: 'Le produit de contraste peut aggraver une insuffisance rénale déjà sévère.' },
      { id: 'ains2', l: 'Anti-inflammatoire', re: R.ains, pen: 3, pq: 'C’est l’une des causes de son insuffisance rénale.' },
    ],
    jour(p, j) {
      const hk = c0(p, 'hyperk') === j, su = c0(p, 'surch') === j, bien = fait(p, 'hydra', j - 1) && j >= 3, mi = fait(p, 'hydra', j - 1);
      return { tr: hk ? 'Très faible ce matin, pouls lent. N’a pas uriné de la nuit.' : su ? 'Elle s’est essoufflée cette nuit, elle dort assise. La perfusion coule toujours.' : ['', 'Arrivée cette nuit, confuse. 100 mL d’urines en 8 heures. Bouche très sèche.', mi ? 'Elle urine de nouveau, 900 mL. Elle a reconnu sa fille.' : 'Toujours confuse, presque pas d’urines.', mi ? 'Bien réveillée, elle a pris son petit-déjeuner.' : 'Toujours confuse.', 'Bonne nuit. Elle fait sa toilette seule.', 'Prête à rentrer si on l’aide à la maison, dit sa fille.'][j], alerte: hk || su,
        v: hk ? V(46, 92, 50, 20, 96, 36.8, 13) : su ? V(98, 158, 86, 26, 90, 36.9) : bien ? [0, 0, 0, V(80, 126, 70, 16, 97, 36.8), V(76, 132, 72, 16, 97, 36.7), V(74, 134, 74, 16, 97, 36.7)][j] : mi ? V(90, 112, 62, 16, 97, 37.0) : V(108, 98, 54, 18, 97, 37.6, 14),
        a: { motif: su ? 'J’étouffe quand je m’allonge.' : bien ? 'Je vais bien. C’est quand, le repas ?' : mi ? 'Je suis fatiguée, mais ça va mieux.' : 'Je suis fatiguée… C’est où, ici ?', sg_urinaire: mi ? 'Oui, j’urine bien.' : 'Pas beaucoup, c’est foncé.', sg_dyspnee: su ? 'Oui, depuis cette nuit.' : 'Non.', ex_hydratation: mi ? 'Muqueuses humides, pas de pli cutané.' : 'Pli cutané, muqueuses sèches.', ex_glasgow: mi ? 'GCS 15.' : 'GCS 14, désorientée.', ex_ap: su ? 'Crépitants des deux bases.' : 'Murmure vésiculaire normal.' },
        salle: { ...(mi ? { somnolent: 0, cernes: false, pouls: null } : {}), ...(su ? { poumons: { bruit: 'crepitants' } } : {}),
          percu: mi ? { ex_hydratation: 'Sa langue brille, l’intérieur de ses joues est humide. Tu pinces la peau sous la clavicule : elle revient aussitôt.', ex_glasgow: 'Elle a les yeux ouverts, te dit la date et où elle est, et serre ta main quand tu le demandes.' } : {},
          constats: { ex_ap: su ? K.crepitants : K.poumons, ...(mi ? { ex_hydratation: K.hydrate, ex_glasgow: Constat.outils.glasgow(15, 'Glasgow 15 (Y4 V5 M6).', 'Yeux ouverts, orientée, elle obéit : 15.', 'conscient|oriente') } : {}) } },
        g: 'motif, sg_urinaire=Demande si elle urine, ex_constantes, ex_hydratation:2, ex_ap, ex_glasgow, com_annonce=Explique la situation (à elle et à sa fille)',
        evt: j === 3 ? { t: 300, txt: 'La fille de Mme Robin a apporté l’ibuprofène de la maison pour ses genoux. Je le donne ?', id: 'ains2', ok: 'paracetamol|doliprane|dafalgan|stop' } : null };
    },
    nuit(p, j) {
      if (j === 1 && (!fait(p, 'hydra') || (!fait(p, 'stopiec') && !fait(p, 'stopains')))) { p.c.hyperk = 2; p.h(2, 'Potassium à 6,9 mmol/L : le rein s’est arrêté.' + (fait(p, 'hydra') ? ' Le ramipril et l’ibuprofène ont été poursuivis.' : ' Elle n’a pas été réhydratée.'), fait(p, 'hydra') ? 'stopiec' : 'hydra'); }
      if (c0(p, 'hyperk') === j) return fait(p, 'gluca') ? p.rea('Le calcium a protégé son cœur ; elle part en réanimation pour une dialyse.', 'hydra') : p.mort('Arrêt cardiaque : le potassium trop haut n’a pas été traité.', 'gluca');
      if (j === 3 && fait(p, 'hydra', 2) && !fait(p, 'stopperf')) { p.c.surch = 4; p.h(4, 'Trop d’eau : ses poumons se sont chargés, la perfusion coulait encore.', 'stopperf'); }
    },
  };

  // ───────────────────────── Chambre 17 : M. Gauthier ─────────────────────────
  const PLEV = '\\b(ponction\\w*|ponctionn\\w*|thoracocentese|evacu\\w*).*(pleur\\w*|plevre|epanchement|liquide)|\\bponction\\b|\\bevacuatrice\\b|\\bthoracocentese\\b|^((on|je|il|va|vais|veux|faut|voudrais|doit|peut|tu|peux|la|le|une|faire|fais|aussi) )*ponction\\w*( (la|le|ce matin|aujourd hui|maintenant))*$';
  const gauthier = {
    base: 'pneumo-pleuresie', ch: 17, motif: 'Essoufflement, épanchement pleural droit',
    dossier: ['71 ans, ancien ouvrier des chantiers navals (30 ans, exposé à l’amiante). Ancien fumeur, 25 paquets-années. Essoufflé depuis 2 semaines, a perdu 5 kg.', 'Radiographie : épanchement pleural droit, moitié du poumon. Échographie : épanchement moyen, plèvre épaissie.', 'NFS et BNP normaux, CRP 18 mg/L. Coagulation normale. Poids 70 kg.', 'Il marche dans le couloir.'],
    ttt: ['Aucun traitement'],
    ordres: [
      { id: 'ponction', l: 'Ponction pleurale', re: PLEV, exam: true, lim: 1, pts: 3, crit: true, geste: 'pneumo-pleuresie~procedure', pq: 'Épanchement d’un seul côté, sans insuffisance cardiaque : on ponctionne pour analyser (protides, LDH, cellules, bactéries) et pour soulager.' },
      { id: 'antalg', l: 'Antalgique', re: '\\b(paracetamol|doliprane|dafalgan|perfalgan|antalgiques?|contre la douleur)\\b', lim: 1, pts: 1.5, pq: 'Il a mal quand il respire : on le soulage dès le premier jour.', rep: 'Je lui donne 1 gramme.' },
      { id: 'tdm', l: 'Scanner thoracique', re: '\\b(scanner|tdm)\\b', exam: true, lim: 2, pts: 2.5, pq: 'À faire après l’évacuation : montre la plèvre, le poumon et les ganglions.' },
      { id: 'pneumo', l: 'Avis pneumologique', re: '\\b(pneumolog\\w*|pneumo)\\b', lim: 3, pts: 1.5, pq: 'Exsudat chez un homme exposé à l’amiante : le pneumologue organise la suite.', rep: 'Le pneumologue passera demain matin.' },
      { id: 'thoraco', l: 'Thoracoscopie avec biopsies', re: '\\b(thoracoscop\\w*|pleuroscop\\w*|videothoraco\\w*|biops\\w*)\\b', lim: 4, pts: 3, crit: true, pq: 'La cytologie du liquide ne suffit pas : le diagnostic repose sur des biopsies de la plèvre, au mieux par thoracoscopie.', rep: 'Je l’inscris au programme du bloc.' },
      { id: 'epo', l: 'Prévoir l’annonce et le soutien', re: '\\b(annonce|psycholog\\w*|consultation d annonce|soutien|accompagn\\w*|personne de confiance)\\b', lim: 5, pts: 1.5, pq: 'Un cancer est possible : consultation d’annonce dédiée quand on aura le résultat, avec un proche s’il le veut.', rep: 'La psychologue du service est prévenue.' },
      { id: 'rcp', l: 'Réunion de concertation (RCP)', re: '\\b(rcp|concertation|pluridisciplin\\w*|oncolog\\w*)\\b', de: 3, lim: 5, pts: 1.5, pq: 'Le dossier est discuté en réunion pluridisciplinaire dès que l’histologie est connue.', rep: 'Dossier inscrit.' },
      { id: 'pro', l: 'Informer sur la maladie professionnelle et le FIVA', re: '\\b(maladie professionnelle|fiva|declaration|amiante|certificat medical initial|tableau 30)\\b', lim: 5, pts: 1.5, pq: 'Si le mésothéliome est confirmé : déclaration en maladie professionnelle (tableau 30), demande au FIVA, et maladie à déclaration obligatoire.', rep: 'L’assistante sociale lui en parlera.' },
      { id: 'sortie', l: 'Sortie avec rendez-vous pour les résultats', re: R.sortie, de: 5, lim: 5, pts: 1, si: p => fait(p, 'thoraco', 4), pq: 'Les biopsies sont faites, il respire bien : il peut attendre le résultat chez lui.' },
      { id: 'o2', l: 'Oxygène', re: R.o2, lim: 5, pts: 1, si: p => c0(p, 'asph'), pq: 'Saturation à 87 % : on oxygène tout de suite, puis on évacue.', rep: 'Masque en place.' },
    ],
    examens: [
      { id: 'ponction', l: 'Ponction pleurale', re: PLEV, d: 60, txt: () => '900 mL de liquide teinté de sang, il respire mieux. Protides 42 g/L, LDH élevées (rapport pleural/sérum > 0,6). Pas de germe à l’examen direct. Cytologie en cours.' },
      { id: 'tdm', l: 'Scanner thoracique', re: '\\b(scanner|tdm)\\b', d: 180, txt: () => 'Épaississements nodulaires de la plèvre droite, plaques pleurales calcifiées. Pas de nodule du poumon.' },
      { id: 'rx', l: 'Radiographie de thorax', re: R.rx, d: 60, txt: p => p.f.ponction ? 'Il reste un peu de liquide à droite. Pas de pneumothorax.' : 'Épanchement pleural droit, plus abondant.' },
      { id: 'gds', l: 'Gaz du sang', re: R.gds, d: 30, txt: p => c0(p, 'asph') ? 'pH 7,46, PaO₂ 54 mmHg, PaCO₂ 33 mmHg.' : 'pH 7,42, PaO₂ 72 mmHg, PaCO₂ 38 mmHg.' },
    ],
    erreurs: [
      { id: 'cortico', l: 'Corticoïde', re: '\\b(cortic\\w*|prednison\\w*|solumedrol)\\b', pen: 1.5, pq: 'Aucune indication, et ils peuvent brouiller les résultats.' },
      { id: 'atb', l: 'Antibiotique sans infection', re: R.atb, pen: 1, pq: 'Pas de fièvre, liquide sans germe : rien à traiter par antibiotique.' },
      { id: 'furo', l: 'Diurétique', re: R.furo, pen: 1, pq: 'BNP normal, épanchement d’un seul côté : ce n’est pas le cœur.' },
      { id: 'tot', l: 'Sortie avant les biopsies', re: R.sortie, pen: 1.5, si: p => !fait(p, 'thoraco'), pq: 'Sans biopsie, pas de diagnostic : il serait revenu plus tard, plus malade.', rep: 'Le senior refuse : il manque le diagnostic.' },
    ],
    jour(p, j) {
      const asph = c0(p, 'asph') === j, vide = fait(p, 'ponction', j - 1);
      return { tr: asph ? 'Il étouffe depuis 5 h. 87 % sans oxygène.' : ['', 'Entré hier soir. Essoufflé à l’effort, dort sur le côté droit.', vide ? 'Il a bien dormi, moins essoufflé depuis la ponction.' : 'De plus en plus essoufflé, il ne finit pas ses phrases.', vide ? 'Rien à signaler. Le laboratoire a appelé : cytologie avec des cellules atypiques, non concluante.' : 'Toujours essoufflé.', 'Il a demandé deux fois ce qu’il avait. Il s’inquiète.', fait(p, 'thoraco', 4) ? 'Biopsies faites hier, drain retiré ce matin. Il a peu mal.' : 'Il demande s’il peut rentrer.'][j], alerte: asph,
        v: asph ? V(112, 142, 84, 32, 87, 37.2) : vide ? V(80, 130, 78, 17, 96, 36.9) : j === 1 ? V(92, 132, 80, 22, 94, 37.2) : V(100, 136, 82, 26, 91, 37.2),
        a: { motif: asph ? 'J’étouffe…' : vide ? (j >= 4 ? 'Je respire mieux. Mais dites-moi franchement : c’est l’amiante ?' : 'Je respire beaucoup mieux depuis qu’on m’a enlevé l’eau.') : 'Je suis essoufflé, et j’ai mal du côté droit.', sg_dyspnee: vide ? 'Seulement dans l’escalier.' : 'Dès que je marche.', localisation: vide ? 'Un petit tiraillement à droite.' : 'Le côté droit.', com_annonce: 'D’accord. J’aime mieux savoir ce qui se passe.',
          ex_ap: vide ? 'Murmure un peu diminué à la base droite.' : 'Matité et abolition du murmure à la base droite.' },
        salle: vide ? { tirage: false, poumons: { bruit: 'normal', force: { baseD: 0.45 } }, percussion: 'Tu percutes de haut en bas : ça sonne creux presque partout, un peu plus sourd tout en bas à droite.' } : asph ? { tirage: 0.7, poumons: { bruit: 'normal', champs: { baseD: 'aboli', moyenD: 'aboli' } } } : {},
        g: 'motif, sg_dyspnee, localisation=Demande s’il a mal, ex_constantes, ex_ap:2, ' + (j >= 4 ? 'com_annonce:2=Répond à ses questions avec honnêteté' : 'com_annonce=Lui explique la suite'),
        evt: j === 1 ? { t: 360, txt: 'M. Gauthier a mal à 6 sur 10 quand il respire. Je lui donne quoi ?', id: null, ok: 'paracetamol|doliprane|dafalgan|antalgi' } : null };
    },
    nuit(p, j) {
      if (j === 2 && !fait(p, 'ponction')) { p.c.asph = 3; p.h(3, 'Détresse respiratoire : l’épanchement, jamais ponctionné, a continué de se remplir.', 'ponction'); }
      if (c0(p, 'asph') === j && !fait(p, 'ponction')) p.rea('Drainé en urgence en réanimation dans la nuit.', 'ponction');
      if (j === 5 && !fait(p, 'thoraco')) p.h(5, 'La semaine se termine sans biopsie : il n’a toujours pas de diagnostic.', 'thoraco');
    },
  };

  // ───────────────────────── Chambre 18 : M. Lambert ─────────────────────────
  const lambert = {
    base: 'pneumo-bpco', ch: 18, motif: 'Poussée de BPCO, après ventilation',
    dossier: ['69 ans, BPCO sévère, 50 paquets-années, fume encore. Arrivé hier essoufflé, crachats verts. Ventilation non invasive aux urgences toute la nuit, arrêtée ce matin.', 'Gaz du sang à l’arrivée : pH 7,29, PaCO₂ 68 mmHg. À 6 h sous ventilation : pH 7,35, PaCO₂ 56 mmHg.', 'Radiographie : distension, pas de foyer. Leucocytes 12 G/L, CRP 42 mg/L. Créatinine 78 µmol/L. Poids 64 kg.', 'Non vacciné contre la grippe cette année.'],
    ttt: ['Oxygène 6 L/min au masque', 'Inhalateur triple le matin'],
    ordres: [
      { id: 'o2', l: 'Oxygène réglé pour une saturation de 88 à 92 %', re: '\\b(88|92|90)\\b|(diminu\\w*|baiss\\w*|redui\\w*|regl\\w*|titr\\w*|adapt\\w*|limit\\w*).*(o2|oxygene|debit|saturation|spo2|litres?|[12] l\\b)|(o2|oxygene).*\\b(1|2|un|deux)( a (2|deux))? (l|litres?)\\b', lim: 1, pts: 3, crit: true, baisse: true, pq: 'Il retient le CO₂ : trop d’oxygène aggrave l’hypercapnie. Objectif : 88 à 92 %.', rep: 'Je baisse à 1 litre et je règle les alarmes.' },
      { id: 'neb', l: 'Bronchodilatateurs nébulisés', re: '\\b(nebulis\\w*|aerosols?|bronchodilat\\w*|salbutamol|ventoline|terbutaline|bricanyl|ipratropium|atrovent|beta ?2)\\b', lim: 1, pts: 2, crit: true, pq: 'Traitement de base de la poussée.', rep: 'Premier aérosol tout de suite, à l’air et pas sous oxygène.' },
      { id: 'gds', l: 'Contrôle des gaz du sang', re: R.gds, exam: true, lim: 1, pts: 2.5, crit: true, geste: 'pneumo-bpco~procedure', pq: 'La saturation ne dit rien du CO₂ : après l’arrêt de la ventilation, il faut des gaz du sang.' },
      { id: 'atb', l: 'Antibiotique', re: R.atb + '|\\b(macrolides?|azithromycine|pristinamycine|levofloxacine)\\b', lim: 1, pts: 2, pq: 'Crachats franchement purulents dans une poussée sévère : l’antibiotique est indiqué.', rep: 'Première dose ce matin.' },
      { id: 'cortico', l: 'Corticoïde, cure courte', re: '\\b(cortic\\w*|prednison\\w*|prednisolone|solupred|cortancyl|solumedrol)\\b', lim: 1, pts: 1.5, pq: 'À discuter dans une poussée sévère : 0,5 mg/kg par jour, 5 à 7 jours, pas plus.', rep: '30 mg le matin, pour 5 jours.' },
      { id: 'prev', l: 'Anticoagulation préventive', re: R.prev + '|' + R.hbpm, lim: 1, pts: 1.5, pq: 'Insuffisance respiratoire aiguë et alitement : prévention indiquée.', rep: 'Injection à midi.' },
      { id: 'kine', l: 'Kinésithérapie respiratoire et lever', re: R.kine, lim: 2, pts: 1, pq: 'Pour l’aider à cracher et à se remettre debout.', rep: 'Le kiné passe ce soir.' },
      { id: 'vni', l: 'Reprise de la ventilation non invasive', re: '\\b(vni|ventilation( non invasive)?|bipap|aide inspiratoire|masque de ventilation)\\b', lim: 5, pts: 3, crit: true, si: p => c0(p, 'carbo'), pq: 'pH à 7,22 et somnolence : la VNI doit être reprise sans attendre.', rep: 'Machine branchée. Il se laisse faire.' },
      { id: 'tabac', l: 'Aide à l’arrêt du tabac', re: '\\b(tabac\\w*|nicotin\\w*|sevrage|varenicline|champix|addictolog\\w*|patchs?)\\b', lim: 5, pts: 2, pq: 'C’est ce qui change le plus l’avenir d’une BPCO. L’hôpital est un bon moment.', rep: 'Patch posé, le tabacologue passera.' },
      { id: 'vacc', l: 'Vaccinations (grippe, pneumocoque)', re: '\\b(vaccin\\w*)\\b', lim: 5, pts: 1.5, pq: 'Elles diminuent les poussées graves.', rep: 'Noté pour la sortie.' },
      { id: 'rehab', l: 'Réhabilitation respiratoire et suivi pneumologique', re: '\\b(rehabilitation|readaptation|pneumolog\\w*|efr|ssr|smr)\\b', de: 2, lim: 5, pts: 1.5, pq: 'Après une hospitalisation, la réhabilitation améliore le souffle et la qualité de vie.', rep: 'La demande est envoyée.' },
      { id: 'sortie', l: 'Sortie organisée', re: R.sortie, de: 4, lim: 5, pts: 1.5, si: p => !c0(p, 'carbo'), pq: 'Il a retrouvé son état habituel, avec un traitement qu’il sait prendre.' },
    ],
    examens: [
      { id: 'gds', l: 'Gaz du sang', re: R.gds, d: 30, txt: (p, j) => c0(p, 'carbo') === j ? 'pH 7,22, PaCO₂ 86 mmHg, PaO₂ 98 mmHg.' : j === 1 ? (fait(p, 'o2') ? 'pH 7,36, PaCO₂ 54 mmHg, PaO₂ 61 mmHg.' : 'pH 7,32, PaCO₂ 63 mmHg, PaO₂ 104 mmHg, sous 6 litres d’oxygène.') : `pH 7,3${[0, 0, 7, 8, 9, 9][j]}, PaCO₂ ${[0, 0, 52, 49, 47, 46][j]} mmHg, PaO₂ ${[0, 0, 60, 63, 65, 66][j]} mmHg.` },
      { id: 'rx', l: 'Radiographie de thorax', re: R.rx, d: 60, txt: () => 'Distension. Pas de foyer, pas de pneumothorax.' },
      { id: 'iono', l: 'Ionogramme et créatinine', re: R.iono, d: 90, txt: () => 'Na 139, K 3,9 mmol/L, bicarbonates 32 mmol/L, créatinine 76 µmol/L.' },
      { id: 'crp', l: 'CRP', re: R.crp, d: 90, txt: (p, j) => `CRP ${fait(p, 'atb') ? [0, 42, 30, 18, 9, 6][j] : 42 + 8 * j} mg/L.` },
    ],
    erreurs: [
      { id: 'plusO2', l: 'Oxygène augmenté', re: '(augment\\w*|monte\\w*|plus).*(o2|oxygene|debit)|haute concentration|\\b(8|9|10|12|15) ?(l|litres?)\\b', pen: 3, pq: 'Trop d’oxygène aggrave son hypercapnie.' },
      { id: 'benzo', l: 'Sédatif ou morphinique', re: R.benzo + '|' + R.morph, pen: 3, pq: 'Un sédatif diminue sa respiration, déjà insuffisante.' },
      { id: 'bbl', l: 'Bêtabloquant', re: '\\b(propranolol|betabloqu\\w*|beta bloqu\\w*)\\b', pen: 1.5, pq: 'Aucune indication ici, et il peut fermer les bronches.' },
    ],
    jour(p, j) {
      const carbo = c0(p, 'carbo') === j, mieux = j >= 3 || (j === 2 && fait(p, 'neb', 1));
      return { tr: carbo ? 'Je n’arrive plus à le réveiller correctement. Il est rouge, en sueur, 98 % de saturation.' : ['', 'Ventilation arrêtée à 6 h. Très belle saturation, 97 % sous 6 litres. Un peu endormi.', fait(p, 'neb', 1) ? 'Il a craché, il respire mieux. 90 % sous 1 litre.' : 'Il siffle beaucoup, nuit difficile.', 'Oxygène arrêté cette nuit, 90 %.', 'Bonne nuit, il descend fumer.', 'Il fait sa valise.'][j], alerte: carbo,
        v: carbo ? V(116, 164, 92, 12, 98, 37.2, 11) : [0, V(98, 146, 82, 20, 97, 37.7, 14), V(92, 142, 80, 22, 90, 37.4), V(86, 138, 78, 20, 90, 37.0), V(82, 136, 78, 18, 91, 36.8), V(80, 136, 78, 18, 91, 36.8)][j],
        a: { motif: carbo ? 'Mmh… quoi…' : j === 1 ? 'Ça va… j’ai sommeil. La machine m’a fatigué.' : 'Je respire mieux qu’en arrivant.', debut: 'Ça s’est aggravé en trois jours, avant de venir.', sg_dyspnee: j < 3 ? 'Encore essoufflé pour aller aux toilettes.' : 'Je refais le tour du couloir.', sg_toux: j < 3 ? 'Je crache encore vert.' : 'Ça s’éclaircit.', sg_cognitif: j === 1 ? 'J’ai la tête lourde.' : 'J’ai les idées claires.', tabac: j >= 3 ? 'Une cigarette ce matin… Vous pouvez m’aider ?' : '50 paquets-années, je fume encore un peu.', ex_neuro: j === 1 || carbo ? 'Astérixis.' : 'Pas d’astérixis.', ex_glasgow: carbo ? 'GCS 11.' : j === 1 ? 'GCS 14, somnolent.' : 'GCS 15.', ex_inspection: j < 2 || carbo ? 'Tirage discret, somnolent.' : 'Calme, pas de tirage.' },
        salle: carbo ? { somnolent: 0.8, percu: { ex_glasgow: 'Il ouvre les yeux quand tu lui pinces le trapèze, dit des phrases qui n’ont pas de sens, et repousse ta main.' }, constats: { ex_glasgow: Constat.outils.glasgow(11, 'Glasgow 11 (Y2 V4 M5).', 'Yeux à la douleur 2, confus 4, repousse ta main 5 : 11.', 'somnolent|confus|coma') } }
          : j >= 2 ? { tirage: false, flapping: false, somnolent: 0, percu: { ex_inspection: 'Tu l’observes : il parle en phrases entières, rien ne se creuse au-dessus de ses clavicules, ses lèvres sont roses.', ex_neuro: 'Bras tendus, mains relevées, doigts écartés : rien ne bouge. Il pousse des deux côtés avec la même force.', ex_glasgow: 'Il a les yeux ouverts, répond juste et serre ta main.' }, constats: { ex_inspection: K.calme, ex_neuro: K.neuro, ex_glasgow: Constat.outils.glasgow(15, 'Glasgow 15 (Y4 V5 M6).', 'Yeux ouverts, orienté, il obéit : 15.', 'conscient|oriente') } } : { tirage: 0.4 },
        g: 'motif, sg_dyspnee, ' + (j >= 3 ? 'tabac=Parle du tabac avec lui, ' : 'sg_cognitif, ') + 'ex_constantes, ex_ap:2, ' + (j <= 2 || carbo ? 'ex_glasgow, ex_neuro=Recherche d’un astérixis, ' : 'ex_inspection, ') + 'com_annonce=Lui explique la suite',
        evt: j === 2 && !carbo ? { t: 420, txt: 'M. Lambert ne dort pas ici. Il réclame son somnifère pour ce soir.', id: 'benzo', ok: 'stop' } : null };
    },
    nuit(p, j) {
      if (j === 1 && (!fait(p, 'o2') || p.e.plusO2)) { p.c.carbo = 2; p.h(2, 'Il s’est endormi sous trop d’oxygène : le CO₂ est monté à 86 mmHg.', p.e.plusO2 ? 'plusO2' : 'o2'); }
      else if (p.e.benzo && p.e.benzo.j === j && !c0(p, 'carbo') && j < 5) { p.c.carbo = j + 1; p.h(j + 1, 'Le sédatif a ralenti sa respiration : le CO₂ est monté.', 'benzo'); }
      if (c0(p, 'carbo') === j) return fait(p, 'vni') ? p.h(j + 1, 'La ventilation a fait redescendre le CO₂ : il se réveille.', null) : p.mort('Arrêt respiratoire dans la nuit. La ventilation n’avait pas été reprise.', 'vni');
      if (j === 1 && !fait(p, 'neb') && !c0(p, 'carbo')) p.h(2, 'Il siffle toujours : il n’a pas eu d’aérosol.', 'neb');
    },
  };

  const SOURCES = [
    ['Insuffisance cardiaque', 'ESC 2021 et mise à jour 2023'],
    ['Infection du liquide d’ascite, cirrhose décompensée', 'EASL 2018'],
    ['Endocardite', 'ESC 2023'],
    ['Insuffisance rénale aiguë', 'Vidal Recos ; collège de néphrologie (CUEN)'],
    ['Pleurésie et mésothéliome', 'SPLF ; HAS 2013 ; Santé publique France'],
    ['Poussée de BPCO', 'SPLF 2017'],
    ['Prévention de la phlébite', 'Notice de l’énoxaparine (ANSM)'],
  ];
  return { interne: { nom: 'Médecine interne', ic: '🩸', etage: '3', loc: 'médecine interne', patients: { lemaire, roux, vidal, robin, gauthier, lambert }, sources: SOURCES }, jourDe, outils: { V, fait, c0, K, R, NORMAL } }; // outils : repris par js/hopital-cardio.js
})();
