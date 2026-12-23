// Hôpital vivant : le service de pédiatrie. Même format que js/hopital-cas.js (lire son en-tête) ; libre, evt.garde : js/hopital-cardio.js ; proche : js/hopital-neuro.js.
// En plus : seuils = limites d'alerte adaptées à l'âge { fc, fcb, pas, fr }. Choix assumé : aucun enfant ne meurt ici, le pire est la réanimation.
HOPITAL.pedia = (() => {
  const { signe, rien, plusieurs, glasgow } = Constat.outils, { V, fait, c0, K, R } = HOPITAL.outils, C = Constat;
  const SURV = '\\b(scop\\w*|monitor\\w*|soins (continus|intensifs)|surveillance (continue|rapprochee|cardiorespiratoire|horaire|neurologique)|surveill\\w* .*(sat\\w*|tension|constantes|glasgow|conscience|neuro\\w*|apnees?|respir\\w*|frequence))\\b';
  const REA = R.rea + '|\\b(intub\\w*|ventil\\w*|vni|ppc|cpap)\\b', INFO = '\\b(education\\w*|eduquer|informer?|information|conseils?|expliquer?|consignes?|signes d alerte|reconsulter)\\b', RDV = '((consult\\w*|rdv|rendez vous|suivi|revoir|revue?).*(pediatr\\w*|medecin|semaines?|mois|jours|cardio\\w*|diabeto\\w*|ortho\\w*|chirurg\\w*))';
  const IONO = '\\b(iono\\w*|natremie|kaliemie|electrolytes sanguins|bilan (sanguin|biologique)|prise de sang|(dos\\w*|control\\w*|mesur\\w*|surveill\\w*) (du |de la |le |la )?(potassium|sodium|chlore))\\b';
  const plus = k => { const j = k.juge; k.juge = n => j(n.replace(/\bplus (?=(de|d|du|aucune?)\b)/g, 'pas ')); return k; }; // « plus de fièvre » = il n'y en a pas
  const TABAC = '\\b(taba[cg]\\w*|nicotin\\w*|fumer|fume|cigarettes?)\\b', SALB = '\\b(salbutamol|ventoline|bronchodilatateurs?|terbutaline|aerosols?|nebulis\\w*|ipratropium|atrovent|adrenaline)\\b', CORT = '\\b(cortic\\w*|celestene|betamethasone|prednisol\\w*|prednison\\w*|solupred|solumedrol|methylprednisolone|dexamethasone)\\b';
  const calmePed = K.calme, jeune = { fc: 175, fcb: 80, pas: 62, fr: 62 };

  // ───────────────────────── Chambre 51 : Léo ─────────────────────────
  const leo = {
    base: 'pedia-bronchiolite', ch: 51, seuils: jeune, motif: 'Bronchiolite, boit moins de la moitié',
    dossier: ['Né à terme, 5 mois, 7,2 kg. Nez qui coule depuis trois jours, gêne respiratoire depuis hier.', 'Aux urgences : saturation 89 % en dormant, fréquence 58. Il a pris 280 mL dans la journée au lieu de 750.', 'Mis sous oxygène. Un aérosol de salbutamol fait à 2 h, sans effet, puis prescrit toutes les 4 heures.', 'Crèche. Son père fume sur le balcon. Chambre double, un autre bébé arrive ce soir.'],
    ttt: ['Oxygène 0,5 L/min aux lunettes', 'Salbutamol en aérosol toutes les 4 heures', 'Paracétamol 100 mg si fièvre'],
    ordres: [
      { id: 'stopsalb', l: 'Arrêt du salbutamol', re: SALB, stop: true, lim: 1, pts: 3, crit: true, pq: 'Premier épisode de bronchiolite : les bronchodilatateurs ne servent à rien, et ils accélèrent le cœur.', rep: 'Arrêté. Il était tout agité après.' },
      { id: 'nez', l: 'Lavages de nez', re: '\\b(nez|nasal\\w*|nasopharyng\\w*|rhinopharyng\\w*|drp|serum phy\\w*|aspiration\\w*)\\b(?!.*sonde)', lim: 1, pts: 2.5, pq: 'Un nourrisson respire par le nez. Le dégager avant les repas et le sommeil est la base du traitement.', rep: 'Avant chaque biberon et chaque sieste.' },
      { id: 'alim', l: 'Repas fractionnés, sonde gastrique si besoin', re: '\\b(fraction\\w*|epaiss\\w*|sonde|nutrition|enteral\\w*|sng|gavage|petits? biberons?|alimentation|hydrat\\w*|biberons? (plus )?(petits?|frequents?|fraction\\w*))\\b', lim: 1, pts: 3.5, crit: true, pq: 'Il boit moins de la moitié de sa ration : repas fractionnés, puis sonde gastrique avant la perfusion.', rep: 'J’ai posé une petite sonde. 90 mL huit fois par jour.' },
      { id: 'o2', l: 'Oxygène avec un objectif de saturation', re: '\\b(o2|oxygene|oxygenotherapie|saturation|sat|spo2)\\b', lim: 1, pts: 1.5, pq: 'Au-dessus de 92 % éveillé et de 90 % endormi. Au-delà, l’oxygène ne fait que prolonger le séjour.', rep: 'J’ajuste le débit sur ces chiffres.' },
      { id: 'surv', l: 'Scope, surveillance des apnées', re: SURV + '|\\bapnees?\\b', lim: 1, pts: 1.5, pq: 'La bronchiolite s’aggrave souvent au deuxième ou troisième jour.', rep: 'Scope en place, alarme d’apnée réglée.' },
      { id: 'isol', l: 'Précautions d’hygiène, chambre seule', re: '\\b(isol\\w*|precautions?|gouttelettes|chambre seule|lavage des mains|hygiene|sha|masques?|cohort\\w*)\\b', lim: 1, pts: 2, pq: 'Le virus passe par les mains et les gouttelettes. Pas de voisin de chambre qui n’a pas la même infection.', rep: 'Affiche sur la porte, et l’autre bébé ira ailleurs.' },
      { id: 'ohd', l: 'Lunettes à haut débit, avis de la réanimation', re: '\\b(haut debit|ohd|optiflow|onhd|lhd)\\b|' + REA, de: 2, lim: 2, pts: 3, crit: true, pq: 'Il lutte malgré l’oxygène simple : le haut débit soulage le travail respiratoire, et la réanimation doit connaître son nom.', rep: 'Haut débit branché, 2 L par kilo. La réanimation passe le voir.' },
      { id: 'sevo2', l: 'Sevrage de l’oxygène', re: '(sevr\\w*|arret\\w*|diminu\\w*|baiss\\w*|stop\\w*|enlev\\w*|retir\\w*|air ambiant).*(o2|oxygen\\w*|debit)|\\bair ambiant\\b|\\bsevrage\\b(?!.*taba)', libre: true, de: 4, lim: 5, pts: 1.5, pq: 'Il tient 95 % : baisse par paliers, puis surveillance pendant le sommeil.', tot: 'Le senior : « Pas encore, regarde comme il tire. »', rep: 'En air depuis midi : 95 %.' },
      { id: 'tabac', l: 'Parler du tabac du père', re: TABAC, libre: true, lim: 5, pts: 1, pq: 'Fumer sur le balcon protège mal : la fumée revient sur les vêtements.', rep: 'Le père veut bien le numéro de Tabac info service.' },
      { id: 'info', l: 'Consignes aux parents', re: INFO, lim: 5, pts: 2, pq: 'Lavage de nez, repas fractionnés, couchage sur le dos, et revenir s’il boit moins de la moitié, s’il s’endort sans cesse ou s’il lutte.', rep: 'La maman a fait le lavage de nez devant moi.' },
      { id: 'sortie', l: 'Sortie organisée', re: R.sortie, de: 5, lim: 5, pts: 1, si: p => !c0(p, 'desh') || fait(p, 'alim'), pq: 'Il boit plus de la moitié et sature bien sans oxygène, sommeil compris.' },
    ],
    examens: [
      { id: 'gds', l: 'Gaz du sang capillaires', re: R.gds, d: 30, txt: (p, j) => j === 2 ? 'pH 7,33, PCO₂ 52 mmHg.' : 'pH 7,38, PCO₂ 43 mmHg.' },
      { id: 'rx', l: 'Radiographie de thorax', re: R.rx, d: 60, txt: () => 'Poumons distendus, pas de foyer.' },
      { id: 'vrs', l: 'Recherche de virus', re: '\\b(vrs|pcr|virus|virologie|test antigenique)\\b', d: 180, txt: () => 'VRS positif.' },
      { id: 'iono', l: 'Ionogramme', re: R.iono, d: 90, txt: p => c0(p, 'desh') ? 'Na 131 mmol/L, urée 7 mmol/L.' : 'Na 137, K 4,4 mmol/L.' },
    ],
    erreurs: [
      { id: 'salb', l: 'Bronchodilatateur', re: SALB, pen: 2, pq: 'Inutile dans un premier épisode de bronchiolite, même s’il siffle.', rep: 'Je refais un aérosol.' },
      { id: 'kine', l: 'Kinésithérapie respiratoire', re: '\\b(kine\\w*|clapping|desencombrement)\\b', pen: 2, pq: 'Non recommandée : elle fatigue le bébé sans raccourcir la maladie.', rep: 'Le kiné me dit qu’on n’en fait plus chez les bébés en crise.' },
      { id: 'cort', l: 'Corticoïde', re: CORT, pen: 1.5, pq: 'Aucun effet dans la bronchiolite.' },
      { id: 'atb', l: 'Antibiotique sans raison', re: R.atb, pen: 1.5, pq: 'C’est un virus. Un antibiotique ne se discute que devant une surinfection prouvée.' },
      { id: 'sedat', l: 'Sédatif ou sirop contre la toux', re: R.benzo + '|\\b(sirop|antitussif\\w*|codeine|atarax|hydroxyzine)\\b', pen: 3, pq: 'Interdits : ils freinent la respiration, et la toux le protège.' },
      { id: 'tot', l: 'Sortie trop tôt', re: R.sortie, pen: 2, si: (p, j) => j < 4, pq: 'Il a encore besoin d’oxygène.', rep: 'Le senior refuse.' },
    ],
    jour(p, j) {
      const pire = j === 2, de = c0(p, 'desh') === j;
      return { proche: true, tr: ['', 'Il s’est endormi à 5 h. Il s’arrête au bout de 40 mL, trop essoufflé.', de ? 'Trois couches presque sèches depuis hier. Il tire beaucoup plus que la veille, 91 % avec 2 L.' : 'Il tire beaucoup plus qu’hier, 91 % avec 2 L. Il ne sourit plus.', 'Meilleure nuit. Il siffle encore, mais il regarde partout.', '95 % avec un tout petit filet d’oxygène. Il a bu 120 mL d’un coup.', 'Il a fini tous ses biberons. Il a souri à tout le monde.'][j], alerte: pire,
        v: V([0, 148, 172, 142, 130, 124][j], 86, 52, [0, 54, 68, 48, 42, 36][j], [0, 94, 91, 94, 95, 97][j], [0, 38.1, 38.3, 37.6, 37.1, 36.9][j]),
        a: { motif: pire ? 'Il respire encore plus mal qu’hier. J’ai peur.' : j < 4 ? 'Il est gêné, et il ne finit plus ses biberons.' : 'Il va mieux ! Il a retrouvé son sourire.', debut: 'Le nez coule depuis vendredi, il respire mal depuis dimanche.', sg_dyspnee: pire ? 'Son ventre se creuse à chaque respiration.' : 'Il respire vite, surtout quand il boit.', sg_toux: 'Oui, une toux grasse, par quintes.', q_repas: j < 4 ? 'À peine la moitié de d’habitude.' : 'Presque tout.', ped_alimentation: j < 4 ? 'À peine 40 mL à la fois.' : 'Il finit ses biberons.', ped_couches: de ? 'Presque sèches depuis hier.' : 'Quatre couches bien mouillées.', ped_apnee: 'Non, jamais.', ped_comportement: pire ? 'Il est fatigué, il ne joue plus.' : 'Il sourit un peu.', com_annonce: j < 4 ? 'Pourquoi vous ne lui donnez pas de médicament ?' : 'Et s’il recommence à la maison ?', tabac: 'Son père fume, mais sur le balcon.' },
        salle: pire ? { tirage: 1.25, sourit: false, tonus: 0.4, percu: { ex_inspection: 'Il ne sourit plus et ferme les yeux entre deux efforts. À toi de décrire.', ex_resp_ped: 'Tu soulèves son maillot. Regarde entre ses côtes et sous le sternum. Ses narines s’écartent à chaque inspiration.' }, constats: { ex_resp_ped: signe({ nom: 'Lutte respiratoire', attendu: 'Tirage marqué et battement des ailes du nez, sans cyanose.', sujet: 'tirage|lutte|cyanose|geignement|battements? des ailes|balancement|narines|respiratoires?', mots: 'tirage|lutte|battements? des ailes|detresse' }) } }
          : j >= 4 ? { tirage: 0, percu: { ex_resp_ped: 'Tu soulèves son maillot : rien ne se creuse, le ventre et le thorax montent ensemble.' }, constats: { ex_resp_ped: calmePed } } : {},
        g: 'motif, ped_alimentation:2, ped_couches, ' + (j === 1 ? 'ped_apnee, tabac, ' : '') + 'ex_constantes, ex_resp_ped:3, ex_ap:2, ex_hydratation, com_annonce:2=Explique aux parents',
        evt: j === 3 ? { t: 260, txt: 'Léo siffle encore pas mal. Je lui refais un aérosol de salbutamol ?', id: 'salb', ok: 'nez|nasal|aspir|position|surveill|oxygene|attend|stop' } : null };
    },
    nuit(p, j) {
      if (j === 1 && !fait(p, 'alim')) { p.c.desh = 2; p.h(2, 'Déshydratation : il n’a presque rien bu et rien n’a été prévu.', 'alim'); }
      if (j === 1 && !fait(p, 'isol')) p.h(3, 'Le bébé arrivé lundi dans sa chambre tousse à son tour : aucune précaution n’avait été prise.', 'isol');
      if (p.e.sedat && p.e.sedat.j === j) return p.rea('Pauses respiratoires après un sédatif : transféré en réanimation, il va s’en sortir.', 'sedat');
      if (j === 2 && !fait(p, 'ohd')) return p.rea('Épuisé dans la nuit, transféré en réanimation sous ventilation. Il va s’en sortir.', 'ohd');
    },
  };


  // ───────────────────────── Chambre 52 : Raphaël ─────────────────────────
  const BLOC = '\\b(bloc|pylorotomie|pyloromyotomie|operer?|operation|chirurgie|intervention)\\b';
  const raphael = {
    base: 'pedia-pylore', ch: 52, seuils: jeune, motif: 'Vomissements en jet, opération prévue',
    dossier: ['Né à terme, 5 semaines. 3,7 kg il y a dix jours, 3,5 kg aujourd’hui. Vomit en jet après chaque biberon et a toujours faim.', 'Échographie de dimanche : muscle du pylore épais de 5 mm, long de 20 mm.', 'Bilan de 23 h : sodium 132, potassium 3,1, chlore 86 mmol/L, pH 7,52, bicarbonates 34.', 'Le chirurgien l’a inscrit au bloc aujourd’hui à 14 h. Une perfusion de glucose seul est en place.'],
    ttt: ['À jeun', 'Glucosé 5 % sans sels, 14 mL/h', 'Bloc opératoire prévu lundi 14 h'],
    ordres: [
      { id: 'rehyd', l: 'Perfusion avec sodium, chlore et potassium', re: '\\b(sodium|nacl|serum (sale|physiologique)|sale|chlorures?|chlore|kcl|potassium|electrolytes?|polyionique|sels|rehydrat\\w*|remplissage|desordres?|alcalose)\\b', lim: 1, pts: 4, crit: true, pq: 'Il a vomi du chlore, de l’acide et de l’eau. Sérum salé puis glucosé avec sels, potassium une fois qu’il urine : 24 à 48 heures de correction.', rep: 'Nouvelle poche avec du sel et du potassium. Il urine bien.' },
      { id: 'report', l: 'Report de l’opération', re: '\\b(report\\w*|decal\\w*|annul\\w*|repouss\\w*|differ\\w*)\\b|\\b(pas|avant|attendre?)\\b.*' + BLOC, libre: true, lim: 1, pts: 3.5, crit: true, pq: 'Ce n’est pas une urgence chirurgicale. L’alcalose freine la respiration : endormi maintenant, il peut s’arrêter de respirer au réveil.', rep: 'J’appelle le bloc. L’anesthésiste te remercie.' },
      { id: 'iono', l: 'Ionogramme et gaz de contrôle', re: IONO + '|' + R.gds, exam: true, lim: 1, pts: 2, crit: true, pq: 'On opère quand le chlore est remonté et les bicarbonates redescendus, pas à une heure fixée d’avance.' },
      { id: 'sng', l: 'Sonde gastrique en décharge', re: '\\b(sonde|sng|aspiration gastrique|decharge|vider l estomac)\\b', lim: 1, pts: 1.5, pq: 'Elle vide l’estomac et évite une fausse route.', rep: 'Posée. 25 mL de lait caillé.' },
      { id: 'gly', l: 'Glycémie', re: '\\b(glycemi\\w*|dextro)\\b', exam: true, lim: 1, pts: 1, pq: 'À jeun et sans réserves, un nourrisson de 3,5 kg fait vite une hypoglycémie.' },
      { id: 'surv', l: 'Scope et surveillance des apnées', re: SURV + '|\\bapnees?\\b', lim: 1, pts: 1.5, pq: 'L’alcalose expose aux pauses respiratoires, avant comme après l’opération.', rep: 'Scope et alarme d’apnée.' },
      { id: 'bloc', l: 'Opération, une fois le bilan corrigé', re: BLOC + '|\\b(chirurgien|anesthesiste)\\b', de: 2, lim: 3, pts: 2.5, crit: true, si: p => fait(p, 'rehyd'), pq: 'Pylorotomie extramuqueuse, quand le bilan est redevenu presque normal.', rep: 'Le bloc le prend cet après-midi. Bilan validé par l’anesthésiste.' },
      { id: 'antalg', l: 'Antidouleur après l’opération', re: '\\b(paracetamol|antalgi\\w*|antidouleurs?|doliprane|perfalgan|douleur)\\b', de: 2, lim: 4, pts: 1, pq: 'Paracétamol 15 mg/kg adapté à l’âge, solution sucrée pour les soins.', rep: 'Avec une goutte de solution sucrée, il ne bronche pas.' },
      { id: 'realim', l: 'Reprise progressive du lait', re: '\\b(realiment\\w*|lait|biberons?|alimentation|reprise|allait\\w*|tetees?)\\b', de: 3, lim: 4, pts: 2, si: p => fait(p, 'bloc'), pq: 'Quelques heures après l’opération, par petites quantités. Un ou deux vomissements sont encore fréquents.', rep: '30 mL, gardés. Il en redemande.' },
      { id: 'poids', l: 'Pesée tous les jours', re: '\\b(poids|pes\\w*|peser)\\b', lim: 4, pts: 1, pq: 'C’est le meilleur juge de l’hydratation, puis de la guérison.', rep: 'Tous les matins, nu, même balance.' },
      { id: 'info', l: 'Expliquer aux parents', re: INFO + '|\\bparents?\\b', lim: 5, pts: 1.5, pq: 'L’opération guérit, ne laisse pas de séquelle, et ce n’est la faute de personne.', rep: 'Sa maman pensait que son lait était mauvais. Elle a pleuré de soulagement.' },
      { id: 'apn', l: 'Apnées : stimulation, oxygène, réanimation', re: REA + '|\\b(oxygene|o2|stimul\\w*|cafeine|masque|ballon)\\b', lim: 5, pts: 2, crit: true, si: p => c0(p, 'apnee') === p.auj, pq: 'Un nourrisson qui fait des pauses respiratoires est stimulé, oxygéné, et surveillé en réanimation.', rep: 'Il redevient rose. La réanimation vient le chercher.' },
      { id: 'sortie', l: 'Sortie organisée', re: R.sortie, de: 4, lim: 5, pts: 1, si: p => fait(p, 'bloc') && fait(p, 'realim'), pq: 'Il boit, garde ses biberons et reprend du poids.' },
    ],
    examens: [
      { id: 'iono', l: 'Ionogramme et gaz du sang', re: IONO + '|' + R.gds, d: 60, txt: (p, j) => fait(p, 'rehyd', j - 1) ? 'Na 138, K 4,2, Cl 101 mmol/L, pH 7,42, bicarbonates 26.' : fait(p, 'rehyd') ? 'Na 134, K 3,3, Cl 91 mmol/L, pH 7,49, bicarbonates 31. La correction commence.' : 'Na 130, K 2,8, Cl 82 mmol/L, pH 7,55, bicarbonates 37.' },
      { id: 'gly', l: 'Glycémie', re: '\\b(glycemi\\w*|dextro)\\b', d: 10, txt: () => 'Glycémie 0,78 g/L.' },
      { id: 'echo', l: 'Échographie abdominale', re: '\\becho\\w*\\b', d: 120, txt: (p, j) => fait(p, 'bloc', j - 1) ? 'Pylore encore épais, l’estomac se vide bien.' : 'Muscle du pylore 5 mm, longueur 20 mm. L’estomac ne se vide pas.' },
    ],
    extra: [{ id: 'jeun', l: 'À jeun', re: '\\b(jeun|rien par la bouche|(pas|arret\\w*|stop\\w*) (de |du |les |le |d )?(lait|biberons?))\\b', libre: true, rep: 'Il reste à jeun, avec sa tétine.' }],
    erreurs: [
      { id: 'tropvite', l: 'Opération avant la correction', re: '^(?!.*\\b(report\\w*|decal\\w*|annul\\w*|repouss\\w*|differ\\w*|avant|apres(?! midi)|quand|pas|attend\\w*)\\b).*' + BLOC, pen: 3, si: (p, j) => !fait(p, 'rehyd', j - 1), pq: 'L’anesthésie pendant l’alcalose expose à une apnée au réveil. On corrige d’abord.', rep: 'D’accord, je le descends au bloc.' },
      { id: 'lait', l: 'Biberon avant l’opération', re: '^(?!.*\\b(pas|jeun|apres)\\b).*\\b(lait|biberons?|realiment\\w*|tetees?|epaiss\\w*)\\b', pen: 2, si: (p, j) => !fait(p, 'bloc', j - 1), pq: 'Le lait ne passe pas le pylore : il le vomira, avec un risque de fausse route.' },
      { id: 'reflux', l: 'Traiter comme un reflux', re: '\\b(gaviscon|omeprazole|esomeprazole|inexium|ipp|domperidone|motilium|metoclopramide|primperan|anti ?reflux)\\b', pen: 2, pq: 'L’obstacle est mécanique : aucun médicament ne l’ouvre. Les antivomitifs sont dangereux à cet âge.' },
      { id: 'bicar', l: 'Bicarbonates', re: '\\bbicarbonates? (iv|de sodium|a 1|a 4|en perfusion)|\\b(donner?|perfuser?|passer?).* bicarbonates?\\b', pen: 2.5, pq: 'Il en a déjà trop : c’est le chlore qui manque.' },
      { id: 'sortie', l: 'Sortie trop tôt', re: R.sortie, pen: 2, si: (p, j) => j < 4, pq: 'Rien n’est réglé.', rep: 'Le senior refuse.' },
    ],
    jour(p, j) {
      const op = fait(p, 'bloc', j - 1), ap = c0(p, 'apnee') === j;
      return { proche: true, tr: ap ? 'Opéré hier. Trois pauses respiratoires cette nuit, il est devenu bleu. On le stimule sans arrêt.' : op ? 'Opéré. Il réclame à manger, le pansement est propre.' : ['', 'Il pleure de faim. Il a encore vomi à 4 h, en jet. Ses couches sont légères.', fait(p, 'rehyd') ? 'Il urine bien. Il suce sa tétine toute la journée.' : 'Il est mou, il n’a mouillé qu’une couche.', 'Toujours à jeun, la maman demande quand il sera opéré.', 'Toujours à jeun. Tout le monde s’impatiente.', 'Il attend encore.'][j], alerte: ap,
        v: ap ? V(94, 66, 38, 16, 84, 36.2, 12) : V(op ? 138 : j === 1 ? 162 : 146, 78, 46, 38, 98, 36.9),
        a: { motif: ap ? 'Il s’est arrêté de respirer, trois fois !' : op ? 'Il ne vomit plus, et il a toujours faim !' : 'Il vomit tout, très fort, juste après le biberon.', debut: 'Depuis dix jours, de pire en pire.', sg_nausees: op ? 'Un petit rejet hier, c’est tout.' : 'En jet, du lait caillé, jamais vert.', ped_couches: op || fait(p, 'rehyd', j - 1) ? 'Bien mouillées.' : 'Très légères.', q_repas: op ? 'Oui, des petites quantités.' : 'Non, il est à jeun et il réclame.', ped_alimentation: op ? 'Il a tout gardé.' : 'Il réclame tout le temps.', ped_apnee: ap ? 'Oui, il est devenu bleu !' : 'Non, jamais.', com_annonce: op ? 'Est-ce que ça peut revenir ?' : j === 1 ? 'On nous a dit qu’il serait opéré à 14 h ?' : 'C’est mon lait qui est mauvais ?' },
        salle: ap ? { somnolent: 0.7, tonus: 0.1, pale: 0.5 } : op ? { fontanelle: 0, cernes: false, masse: null, percu: { ex_abdo: 'Un petit pansement propre près du nombril. Le ventre s’enfonce partout, aucune boule ne roule sous ton doigt.', ex_hydratation: 'La bouche est humide, le pli s’efface tout de suite, la couleur revient en moins de 2 secondes.', ex_fontanelle: 'La peau est au niveau de l’os, souple.', ex_inspection: 'Il cherche à téter, les joues roses. À toi de décrire.' }, constats: { ex_abdo: C.ventreSouple, ex_hydratation: C.bienHydrate, ex_fontanelle: C.fontanelleNormale } } : {},
        g: 'motif, sg_nausees:2, ped_couches:2, ' + (j === 1 ? 'debut, ' : 'ped_alimentation, ') + 'ex_constantes, ex_hydratation:3, ex_abdo:2, com_annonce:2=Explique aux parents',
        evt: j === 1 ? { t: 210, txt: 'Le bloc appelle : ils sont en avance et veulent Raphaël tout de suite. Je le descends ?', id: 'tropvite', ok: 'report|attend|corrig|demain|iono|decal|bilan|stop' } : null };
    },
    nuit(p, j) {
      if (c0(p, 'apnee') === j) return p.rea('Pauses respiratoires après l’anesthésie : surveillé en réanimation, il ira bien.', p.c.cause);
      const er = p.e.tropvite && p.e.tropvite.j === j;
      if (er || (j === 1 && !fait(p, 'report'))) { p.f.bloc = p.f.bloc || { j, t: 0 }; p.c.apnee = j + 1; p.c.cause = er ? 'tropvite' : 'report'; p.h(j + 1, 'Pauses respiratoires au réveil : opéré alors que son alcalose n’était pas corrigée.', p.c.cause); return; }
      if (j === 1 && !fait(p, 'rehyd')) p.h(2, 'Déshydratation aggravée : la perfusion ne contenait ni sodium, ni chlore, ni potassium.', 'rehyd');
      if (j === 3 && !fait(p, 'bloc')) p.h(4, 'Toujours pas opéré : il continue de maigrir.', 'bloc');
    },
  };

  // ───────────────────────── Chambre 53 : Jade ─────────────────────────
  const CEFO = '\\b(cefotaxime|claforan|c3g|cephalosporine\\w*|amikacine|amiklin|gentamicine|aminosides?|amoxicilline|clamoxyl|antibio\\w*( iv)?)\\b';
  const jade = {
    base: 'pedia-fievre-nn', ch: 53, seuils: jeune, motif: 'Fièvre à 3 semaines de vie',
    dossier: ['Née à terme, 3 semaines, 3,6 kg. 38,6 °C depuis dimanche matin, tète moins bien.', 'Urines recueillies dans une poche : leucocytes et nitrites positifs. Aucune culture envoyée.', 'Aux urgences de garde, chargées : un sirop antibiotique, le céfixime, a été prescrit. Première dose prévue à 10 h.', 'Pas de prise de sang, pas de ponction lombaire. Allaitée, sa mère dort avec elle.'],
    ttt: ['Céfixime en sirop, 2 fois par jour, dès 10 h', 'Paracétamol 50 mg si fièvre'],
    ordres: [
      { id: 'ecbu', l: 'Examen des urines par sondage', re: '\\b(ecbu|sondage|culture d urines?|analyse d urines?|urines?)\\b', exam: true, lim: 1, pts: 2.5, crit: true, pq: 'Une poche est souvent contaminée. Sondage ou milieu de jet, avant la première dose d’antibiotique.' },
      { id: 'hemoc', l: 'Hémocultures, NFS, CRP, PCT', re: R.hemoc + '|' + R.crp + '|' + R.nfs + '|\\b(pct|procalcitonine|bilan (infectieux|sanguin|biologique)|prise de sang)\\b', exam: true, lim: 1, pts: 2, crit: true, pq: 'Avant un mois, une fièvre est une infection grave jusqu’à preuve du contraire.' },
      { id: 'pl', l: 'Ponction lombaire', re: '\\b(ponction lombaire|pl|lcr|lcs)\\b', exam: true, lim: 1, pts: 2.5, crit: true, pq: 'À cet âge, une méningite peut n’avoir aucun signe, même avec une infection urinaire.' },
      { id: 'atb', l: 'Antibiotique par la veine', re: CEFO, lim: 1, pts: 4, crit: true, pq: 'Céfotaxime par la veine, associé à un aminoside à cet âge ou s’il y a un signe de gravité. Juste après les prélèvements, sans attendre les résultats.', rep: 'Première dose passée à la veine, après les prélèvements.' },
      { id: 'stopcef', l: 'Arrêt du céfixime par la bouche', re: '\\b(cefixime|oroken|sirop|antibio\\w* (oral|per os))\\b', stop: true, lim: 1, pts: 2, pq: 'Avant un mois, le traitement est donné par la veine.', rep: 'Je range le sirop.' },
      { id: 'surv', l: 'Scope et surveillance rapprochée', re: SURV, lim: 1, pts: 1.5, pq: 'Un nouveau-né peut basculer en quelques heures : teint, recoloration, tonus.', rep: 'Scope, et je note sa couleur à chaque passage.' },
      { id: 'lait', l: 'Soutien de l’allaitement', re: '\\b(allait\\w*|tetees?|sein|tire lait|poids|pes\\w*|hydrat\\w*|alimentation)\\b', lim: 3, pts: 1, pq: 'Pesée quotidienne, tire-lait si elle s’endort au sein.', rep: 'Un tire-lait pour la maman, et on complète à la tasse.' },
      { id: 'echo', l: 'Échographie des reins', re: '\\becho\\w*\\b', exam: true, lim: 3, pts: 2, crit: true, pq: 'Une infection urinaire si tôt fait chercher une malformation.' },
      { id: 'adapt', l: 'Antibiotique adapté à la culture', re: '\\b(antibiogramme|adapt\\w*|desescalad\\w*|arret\\w* .*(amikacine|aminoside|gentamicine))\\b', libre: true, de: 3, lim: 4, pts: 1.5, pq: 'Germe sensible : un seul antibiotique, le plus étroit possible, et arrêt de l’aminoside.', rep: 'L’amikacine est arrêtée.' },
      { id: 'duree', l: 'Durée du traitement', re: '\\b((10|14|dix|quatorze) jours|(10|dix) a (14|quatorze) jours|(2|deux) semaines)\\b', libre: true, lim: 5, pts: 1.5, pq: '10 à 14 jours, par la veine pendant toute la durée avant un mois.', rep: 'La date de fin est écrite. On pense à une voie qui dure.' },
      { id: 'info', l: 'Consignes aux parents', re: INFO + '|\\bparents?\\b', lim: 5, pts: 2, pq: 'Toute fièvre avant 3 mois : consulter tout de suite. Et toute fièvre sans cause ensuite : penser aux urines.', rep: 'Ils ont acheté un thermomètre et noté le numéro du service.' },
      { id: 'vacc', l: 'Vaccins des 2 mois', re: '\\bvaccin\\w*\\b', lim: 5, pts: 1, pq: 'Cette infection ne les retarde pas.', rep: 'Noté dans le carnet.' },
      { id: 'urg', l: 'Traiter le choc : remplissage, antibiotique, réanimation', re: REA + '|' + CEFO + '|\\b(remplissage|bolus|20 ml|10 ml|serum (sale|physiologique))\\b', lim: 5, pts: 3, crit: true, si: p => c0(p, 'choc') === p.auj, pq: 'Teint gris, recoloration lente, somnolence : remplissage, antibiotique immédiat et réanimation, dans la même demi-heure.', rep: 'Remplissage en cours, la réanimation est là.' },
    ],
    auto(p, j) { return j === 3 && fait(p, 'ecbu', 2) ? [{ id: 'abg', l: 'Antibiogramme' }] : []; },
    examens: [
      { id: 'ecbu', l: 'ECBU par sondage', re: '\\b(ecbu|sondage|culture d urines?|analyse d urines?|urines?)\\b', d: 60, txt: () => 'Examen direct : nombreux leucocytes, bacilles à Gram négatif. Culture en cours.' },
      { id: 'abg', l: 'Antibiogramme', re: '\\b(antibiogramme)\\b', d: 60, txt: (p, j) => fait(p, 'ecbu', j - 1) && j >= 3 ? 'E. coli sensible à tous les antibiotiques testés, amoxicilline comprise.' : 'Aucune culture exploitable : le prélèvement en poche est contaminé, trois germes.' },
      { id: 'hemoc', l: 'Hémocultures, NFS, CRP, PCT', re: R.hemoc + '|' + R.crp + '|' + R.nfs + '|\\b(pct|procalcitonine|bilan (infectieux|sanguin|biologique)|prise de sang)\\b', d: 60, txt: (p, j) => j <= 1 ? 'Leucocytes 19 G/L, CRP 62 mg/L, PCT 2,8 ng/mL. Hémocultures en cours.' : fait(p, 'atb', j - 1) ? 'CRP 21 mg/L. Hémocultures stériles.' : 'CRP 168 mg/L, PCT 14 ng/mL.' },
      { id: 'pl', l: 'Ponction lombaire', re: '\\b(ponction lombaire|pl|lcr|lcs)\\b', d: 60, txt: () => 'Liquide clair, 4 cellules, sucre et protéines normaux pour l’âge. Culture en cours.' },
      { id: 'echo', l: 'Échographie des reins', re: '\\becho\\w*\\b', d: 180, txt: () => 'Discrète dilatation du bassinet droit, 8 mm. Vessie normale. Contrôle conseillé.' },
      { id: 'iono', l: 'Ionogramme et créatinine', re: R.iono, d: 60, txt: () => 'Na 136, K 4,9 mmol/L, créatinine 32 µmol/L.' },
    ],
    erreurs: [
      { id: 'oral', l: 'Antibiotique par la bouche', re: '\\b(cefixime|oroken|augmentin|cotrimoxazole|bactrim|relais (oral|per os|par voie orale))\\b|antibio\\w* .*(oral\\w*|per os|bouche|sirop)', pen: 2.5, pq: 'Avant un mois, l’absorption est incertaine et le risque de septicémie élevé : par la veine du début à la fin.', rep: 'Je lui donne le sirop.' },
      { id: 'rocef', l: 'Ceftriaxone chez un nouveau-né', re: '\\b(ceftriaxone|rocephine)\\b', pen: 1, pq: 'Le premier mois, on lui préfère le céfotaxime : la ceftriaxone peut aggraver une jaunisse et précipite avec le calcium.', rep: 'La pharmacie me rappelle : « Pas de céfotaxime plutôt, à cet âge ? »' },
      { id: 'ains', l: 'Anti-inflammatoire', re: R.ains, pen: 3, pq: 'Interdit à cet âge, et dangereux pour les reins.' },
      { id: 'stopatb', l: 'Antibiotique arrêté trop tôt', re: '\\b(cefotaxime|claforan|perfusion|antibio\\w*|c3g)\\b', stop: true, pen: 3, si: p => fait(p, 'atb'), pq: 'Plus de fièvre ne veut pas dire guérie : 10 à 14 jours.', rep: 'J’arrête la perfusion.' },
      { id: 'sortie', l: 'Sortie trop tôt', re: R.sortie, pen: 2, pq: 'Elle a besoin d’un traitement par la veine.', rep: 'Le senior refuse.' },
    ],
    jour(p, j) {
      const ch = c0(p, 'choc') === j, bien = fait(p, 'atb', j - 1);
      return { proche: true, tr: ch ? 'Elle est grise, molle, elle ne tète plus. Ses mains sont glacées.' : ['', '38,6 °C à 6 h. Elle s’endort au sein. Sa couche sentait fort.', bien ? '37,9 °C. Elle a tété dix minutes.' : '39,1 °C.', bien ? 'Pas de fièvre depuis hier soir.' : 'Toujours fébrile.', 'Elle a grossi de 30 g. Sa maman a dormi un peu.', 'Bien éveillée, elle regarde les visages.'][j], alerte: ch,
        v: ch ? V(204, 54, 28, 68, 91, 36.1, 11) : V(j === 1 ? 176 : bien ? 146 : 184, 72, 42, j === 1 ? 50 : 42, 98, j === 1 ? 38.6 : bien ? (j === 2 ? 37.9 : 37) : 39.1),
        a: { motif: ch ? 'Elle ne réagit presque plus !' : j <= 2 ? 'Elle est chaude et elle ne finit pas ses tétées.' : 'Elle va beaucoup mieux !', debut: 'Dimanche matin.', sg_fievre: j <= 2 ? '38,6 ce matin.' : 'Non, plus depuis hier.', ped_alimentation: ch ? 'Elle ne tète plus.' : j <= 2 ? 'Elle s’endort au bout de cinq minutes.' : 'Elle tète bien.', q_repas: j <= 2 ? 'Un petit peu, elle s’endort au sein.' : 'Oui, toutes les trois heures.', ped_couches: 'Bien mouillées, mais elles sentaient fort.', ped_comportement: ch ? 'Elle est toute molle.' : j <= 2 ? 'Elle dort plus que d’habitude.' : 'Elle est bien réveillée.', com_annonce: j === 1 ? 'On nous a donné un sirop, on peut rentrer ?' : 'Pourquoi elle a eu ça, si petite ?' },
        salle: ch ? { somnolent: 0.8, tonus: 0, marbrures: true, pale: 0.4, percu: { ex_neuro: 'Tu la soulèves : ses bras et ses jambes pendent. Elle gémit à peine.', ex_hydratation: 'Ses mains sont glacées. Tu appuies sur le sternum : la couleur met 5 secondes à revenir. Regarde ses jambes.' }, constats: { ex_neuro: C.hypotonie, ex_hydratation: signe({ nom: 'Recoloration', attendu: 'Temps de recoloration à 5 secondes, extrémités froides, marbrures : choc.', sujet: 'trc\\b|recoloration|marbr\\w*|extremites|choc|hydrat\\w*|perfusion', mots: 'recoloration( \\w+){0,4} (5|allonge\\w*|lente?)|trc|marbr\\w*|choc|extremites froides|hypoperfusion' }) } } : {},
        g: 'motif, ped_alimentation:2, ped_comportement:2, ' + (j === 1 ? 'ped_naissance, ' : '') + 'ex_constantes, ex_neuro:2, ex_hydratation:2, ' + (j === 1 ? 'ex_fontanelle:2, ex_cutane, ' : '') + 'com_annonce:2=Explique aux parents',
        evt: j === 4 && !ch ? { t: 330, txt: 'Jade n’a plus de fièvre depuis deux jours. Ses parents aimeraient rentrer avec un antibiotique en sirop. J’enlève la perfusion ?', id: 'stopatb', ok: 'perfus|veine|continu|iv|poursui|stop', garde: 'D’accord, je la laisse et je leur explique : par la veine jusqu’au bout.' } : null };
    },
    nuit(p, j) {
      if (c0(p, 'choc') === j) return p.rea(fait(p, 'urg') ? 'Choc septique pris à temps : transférée en réanimation, elle s’améliore déjà.' : 'Choc septique : intubée en réanimation dans la nuit. Elle s’en sortira après un long séjour.', p.c.cause);
      const st = p.e.stopatb && p.e.stopatb.j === j;
      if (j < 5 && ((j === 1 && !fait(p, 'atb')) || (st && j < 4))) { p.c.choc = j + 1; p.c.cause = st ? 'stopatb' : 'atb'; p.h(j + 1, 'Choc septique : ' + (st ? 'l’antibiotique a été arrêté trop tôt.' : 'pas d’antibiotique par la veine depuis l’entrée.'), p.c.cause); return; }
      if (st) p.h(5, 'La fièvre revient : l’antibiotique a été arrêté trop tôt.', 'stopatb');
      if (j === 1 && !fait(p, 'ecbu')) p.h(3, 'Culture inutilisable : les urines venaient d’une poche, on ne connaît pas le germe.', 'ecbu');
      if (j === 1 && !fait(p, 'pl')) p.h(3, 'Sans ponction lombaire avant l’antibiotique, on ne peut plus éliminer une méningite : traitement prolongé par précaution.', 'pl');
      if (j === 5) p.fin = 'Reste dans le service jusqu’à la fin des perfusions.';
    },
  };

  // ───────────────────────── Chambre 54 : Sacha ─────────────────────────
  const IG = '\\b(immunoglobulines?|ig ?iv|igiv|tegeline|privigen|clairyg)\\b', ASP = '\\b(aspirine|kardegic|aspegic|acide acetylsalicylique)\\b', resist = p => fait(p, 'ig') && p.auj - p.f.ig.j === 2;
  const pele = signe({ nom: 'Peau', attendu: 'L’éruption a disparu, les doigts desquament (la peau pèle).', sujet: 'peau|cutane\\w*|doigts?|eruption|mains?|desquam\\w*|pele\\w*', mots: 'desquam\\w*|pele\\w*|peau( \\w+){0,3} (pele|tombe|part)' });
  const sacha = {
    base: 'pedia-kawasaki', ch: 54, seuils: { fc: 160, fcb: 65, pas: 74, fr: 42 }, motif: 'Fièvre depuis six jours, yeux rouges',
    dossier: ['2 ans, 12 kg. Fièvre à 39 ou 40 °C depuis mercredi. Yeux rouges, lèvres fendillées, mains gonflées, un ganglion du cou.', 'Amoxicilline depuis trois jours, sans aucun effet. Ibuprofène en alternance.', 'CRP 140 mg/L, leucocytes 18 G/L, plaquettes 480 G/L, albumine 28 g/L. Test de la gorge négatif.', 'Aucun examen du cœur. Vaccins à jour, sauf le deuxième ROR, prévu dans quelques semaines.'],
    ttt: ['Amoxicilline 3 fois par jour', 'Ibuprofène 120 mg, 3 fois par jour', 'Paracétamol 180 mg si fièvre'],
    ordres: [
      { id: 'ig', l: 'Immunoglobulines par la veine', re: IG, lim: 1, pts: 4, crit: true, pq: '2 g/kg en une seule perfusion, dans les 10 premiers jours de fièvre : elles divisent le risque d’anévrisme des coronaires.', rep: 'Perfusion lente sur 12 heures, je surveille la tension et la température.' },
      { id: 'echo', l: 'Échographie du cœur', re: '\\b(echo\\w*|ett|coronaires?)\\b', exam: true, lim: 1, pts: 3, crit: true, pq: 'C’est elle qui voit les coronaires. Elle ne doit pas retarder les immunoglobulines.' },
      { id: 'aspi', l: 'Aspirine', re: ASP, lim: 1, pts: 2.5, crit: true, pq: '30 à 50 mg/kg par jour en quatre prises pendant la phase de fièvre, puis petite dose.', rep: 'En quatre prises, pendant les repas.' },
      { id: 'stopains', l: 'Arrêt de l’ibuprofène', re: R.ains, stop: true, lim: 1, pts: 2, crit: true, pq: 'L’ibuprofène empêche l’aspirine d’agir sur les plaquettes.', rep: 'Arrêté, je préviens aussi son père.' },
      { id: 'stopatb', l: 'Arrêt de l’antibiotique', re: '\\b(amoxicilline|antibio\\w*|clamoxyl)\\b', stop: true, lim: 2, pts: 1, pq: 'Trois jours sans effet, et une autre cause trouvée.', rep: 'Arrêtée.' },
      { id: 'ecg', l: 'ECG', re: R.ecg, exam: true, lim: 2, pts: 1, pq: 'Le muscle du cœur peut être touché.' },
      { id: 'ig2', l: 'Deuxième cure et avis du centre expert', re: IG + '|' + CORT + '|\\b(infliximab|anakinra|centre (expert|de reference)|cardiopediatre)\\b', de: 3, lim: 4, pts: 3, crit: true, si: p => resist(p), pq: 'Fièvre 36 heures après la fin de la perfusion : forme résistante. Deuxième perfusion, souvent avec un corticoïde, et avis spécialisé.', rep: 'Le centre de référence est d’accord : deuxième perfusion et corticoïde.' },
      { id: 'faible', l: 'Aspirine à petite dose', re: '(aspirine|kardegic|aspegic).*(faible|petite|antiagreg\\w*|anti agreg\\w*|3 a 5|\\b[35] mg|50 mg|100 mg|6 semaines|six semaines)|(diminu\\w*|baiss\\w*|redui\\w*).*(aspirine|kardegic)', libre: true, de: 4, lim: 5, pts: 2, pq: '3 à 5 mg/kg par jour quand la fièvre est tombée, au moins 6 semaines.', rep: 'Un sachet par jour, jusqu’au contrôle.' },
      { id: 'suivi', l: 'Contrôles de l’échographie du cœur', re: RDV + '|(control\\w*|refaire|revoir).*(echo\\w*|coeur)|(echo\\w*).*(semaines?|control\\w*)', de: 2, lim: 5, pts: 2, crit: true, pq: 'Au diagnostic, à 1 ou 2 semaines, puis à 4 à 6 semaines : les anévrismes apparaissent souvent après.', rep: 'Deux rendez-vous pris avec la cardiopédiatre.' },
      { id: 'vacc', l: 'Vaccins : ROR reporté, grippe', re: '(ror|rougeole|varicelle|vaccins?( vivants?)?).*(report\\w*|decal\\w*|attend\\w*|11|onze|repouss\\w*|delai|plus tard|contre indiqu\\w*)|(report\\w*|decal\\w*|repouss\\w*|attend\\w*|pas de).*(ror|rougeole|vaccins? vivants?)|vaccin\\w* .*grippe', libre: true, lim: 5, pts: 2, crit: true, pq: 'Après 2 g/kg d’immunoglobulines, le ROR et la varicelle attendent 11 mois : ils ne marcheraient pas. Vaccin contre la grippe pour lui et sa famille.', rep: 'Je l’écris en gros dans le carnet.' },
      { id: 'info', l: 'Consignes sous aspirine', re: INFO + '|\\breye\\b', lim: 5, pts: 1.5, pq: 'Appeler en cas de grippe, de varicelle ou de contact (syndrome de Reye), pas d’ibuprofène, revenir si la fièvre reprend.', rep: 'Son père a mis un mot sur le frigo.' },
      { id: 'sortie', l: 'Sortie organisée', re: R.sortie, de: 5, lim: 5, pts: 1, si: p => fait(p, 'ig2') || (fait(p, 'ig') && !resist(p)), pq: 'Plus de fièvre depuis 48 heures, contrôles organisés.' },
    ],
    examens: [
      { id: 'echo', l: 'Échographie du cœur', re: '\\b(echo\\w*|ett|coronaires?)\\b', d: 180, txt: (p, j) => c0(p, 'coro') && c0(p, 'coro') <= j ? 'Anévrisme de 6 mm de la coronaire droite.' : 'Coronaire droite un peu dilatée, sans anévrisme. Le cœur se contracte bien. Pas d’épanchement.' },
      { id: 'ecg', l: 'ECG', re: R.ecg, d: 15, txt: () => 'Tachycardie sinusale, pas de trouble du rythme.' },
      { id: 'crp', l: 'CRP et NFS', re: R.crp + '|' + R.nfs, d: 60, txt: (p, j) => fait(p, 'ig2', j - 1) ? 'CRP 32 mg/L, plaquettes 690 G/L.' : 'CRP 128 mg/L, plaquettes 560 G/L.' },
      { id: 'iono', l: 'Ionogramme et bilan hépatique', re: R.iono, d: 60, txt: () => 'Na 133 mmol/L, ALAT 80 UI/L.' },
    ],
    erreurs: [
      { id: 'ains', l: 'Ibuprofène avec l’aspirine', re: R.ains, pen: 2.5, pq: 'Il annule l’effet protecteur de l’aspirine.' },
      { id: 'ror', l: 'Vaccin vivant après les immunoglobulines', re: '^(?!.*\\b(pas|report\\w*|decal\\w*|attend\\w*|11|onze|repouss\\w*|plus tard|delai|contre)\\b).*\\b(ror|rougeole|varicelle)\\b', pen: 2, pq: 'Les anticorps reçus neutralisent le vaccin : il faut attendre 11 mois.', rep: 'Je prépare le vaccin.' },
      { id: 'stopaspi', l: 'Aspirine arrêtée', re: ASP, stop: true, pen: 2, pq: 'Ses plaquettes montent et ses coronaires sont fragiles : au moins 6 semaines à petite dose.', rep: 'J’arrête l’aspirine.' },
      { id: 'atb', l: 'Changer d’antibiotique', re: '\\b(ceftriaxone|rocephine|augmentin|cefotaxime|azithromycine|vancomycine)\\b', pen: 1.5, pq: 'Ce n’est pas une infection à traiter : insister sur les antibiotiques fait perdre du temps à ses coronaires.' },
      { id: 'tot', l: 'Sortie trop tôt', re: R.sortie, pen: 2, si: (p, j) => j < 5, pq: 'Il faut 48 heures sans fièvre.', rep: 'Le senior refuse.' },
    ],
    jour(p, j) {
      const re = fait(p, 'ig') && j - p.f.ig.j === 2, guer = fait(p, 'ig2', j - 1), entre = fait(p, 'ig', j - 1) && !re && !guer && j - p.f.ig.j < 2, chaud = !guer && !entre;
      return { proche: true, tr: j === 1 ? '39,6 °C à 6 h. Personne n’a pu le toucher, il hurle dès qu’on approche.' : re ? 'La perfusion est finie depuis plus de 24 heures, et il remonte à 39,3 °C ce matin.' : guer ? (j === 5 ? 'Il joue aux petites voitures par terre. La peau de ses doigts pèle.' : 'Première nuit sans fièvre.') : entre ? '38 °C pendant la perfusion. Il a dormi trois heures.' : 'Toujours 39,5 °C, toujours aussi grognon.',
        v: V(chaud ? 154 : 118, 94, 56, chaud ? 32 : 26, 99, re ? 39.3 : chaud ? 39.6 : entre ? 37.9 : 36.9),
        a: { motif: guer ? 'C’est de nouveau lui ! Il a ri ce matin.' : 'Il a toujours de la fièvre, et je ne l’ai jamais vu aussi grognon.', debut: 'Mercredi dernier.', sg_fievre: guer ? 'Non, plus depuis hier.' : 'Oui, encore.', sg_cutane: guer ? 'Les plaques sont parties, mais ses doigts pèlent.' : 'Des plaques partout, et les mains gonflées.', sg_gorge: 'Ses lèvres saignent un peu quand il mange.', ped_comportement: guer ? 'Il joue.' : 'Il pleure dès qu’on le touche.', q_repas: guer ? 'Il a dévoré ses pâtes.' : 'Presque rien, sa bouche lui fait mal.', traitements: 'L’amoxicilline depuis trois jours, et de l’ibuprofène quand il est trop chaud.', vaccins: 'À jour, il lui manque le deuxième ROR.', com_annonce: j <= 3 ? 'Vous me parlez de son cœur, mais il n’a que deux ans…' : 'Il gardera des problèmes au cœur ?' },
        salle: guer ? { yeuxRouges: false, levres: undefined, taches: [], extremitesRouges: false, percu: { ex_inspection: 'Il pousse une petite voiture sur le drap. Regarde ses yeux et ses lèvres.', ex_cutane: 'Tu le déshabilles : le ventre et le dos sont lisses. Au bout des doigts, la peau se soulève et part en lambeaux.', ex_orl: 'La langue est encore un peu rouge, la gorge est rose.' }, constats: { ex_inspection: plus(rien({ nom: 'Inspection', attendu: 'Plus de conjonctivite, bon état général.', sujet: 'yeux|conjonctiv\\w*|levres?|inspection|etat general|aspect', anomalies: 'conjonctivite|rouges?|cheilite|fissur\\w*', ok: 'bon( etat)?|normaux|joue\\w*' })), ex_cutane: pele } } : {},
        g: 'motif, sg_fievre:2, ' + (j === 1 ? 'traitements:2, vaccins, ' : 'ped_comportement, ') + 'ex_constantes, ex_inspection:2, ex_cutane:2, ex_ac:2, com_annonce:2=Explique la maladie au père',
        evt: j === 4 ? { t: 300, txt: 'Le deuxième ROR de Sacha est prévu dans quelques semaines. Son père préfère le faire ici avant de partir. Je le vaccine ?', id: 'ror', ok: '11|onze|report|attend|decal|plus tard|stop' } : null };
    },
    nuit(p, j) {
      const h = (x, c) => { if (!c0(p, 'coro')) { p.c.coro = j + 1; p.h(j + 1, x, c); } };
      if (j === 2 && !fait(p, 'ig')) h('Un anévrisme se forme sur une coronaire : les immunoglobulines n’ont pas été données.', 'ig');
      if (j === 4 && fait(p, 'ig', 2) && !fait(p, 'ig2')) h('Un anévrisme se forme sur une coronaire : la fièvre est revenue après la perfusion et rien n’a été changé.', 'ig2');
      if (j === 5 && !fait(p, 'suivi')) p.h(5, 'Aucun contrôle du cœur n’est prévu : un anévrisme peut passer inaperçu.', 'suivi');
      if (j === 5 && !p.f.sortie) p.fin = 'Reste dans le service.';
    },
  };

  // ───────────────────────── Chambre 55 : Zoé ─────────────────────────
  const INS = '\\b(insuline\\w*|insulinotherapie|novorapid|humalog|actrapid)\\b', K0 = '^(?!.*\\b(dos\\w*|control\\w*|mesur\\w*|surveill\\w*)\\b).*\\b(potassium|kcl|k ?cl|hypokaliemie)\\b';
  const zoe = {
    base: 'pedia-acidocetose', ch: 55, seuils: { fc: 135, fcb: 62, pas: 84, fr: 32 }, motif: 'Diabète découvert cette nuit',
    dossier: ['9 ans, 26 kg. Trois semaines à boire et uriner sans arrêt, 3 kg perdus, puis vomissements.', 'À 2 h : glycémie 5,2 g/L, cétones 5,6 mmol/L, pH 7,12, bicarbonates 7, potassium 5,2.', 'Réhydratation, puis insuline à la seringue depuis 4 h. Perfusion en cours sans sucre et sans potassium.', 'À 8 h : glycémie 2,7 g/L, potassium 3,3 mmol/L, pH 7,21. Elle urine. Dernière surveillance neurologique notée à 5 h.'],
    ttt: ['Insuline à la seringue, 0,1 U/kg/h', 'Sérum salé 100 mL/h, sans potassium ni glucose'],
    ordres: [
      { id: 'potas', l: 'Potassium dans la perfusion', re: K0, lim: 1, pts: 4, crit: true, pq: 'L’insuline fait rentrer le potassium dans les cellules. Dès qu’elle urine et que le potassium est sous 5 : 40 mmol par litre de perfusion.', rep: '40 mmol par litre, le scope est surveillé.' },
      { id: 'sucre', l: 'Glucose dans la perfusion', re: '\\b(glucose\\w*|dextrose|g ?5|g ?10|sucre)\\b', lim: 1, pts: 3, crit: true, pq: 'Sous 3 g/L, on ajoute du glucose et on garde l’insuline : c’est elle qui fait disparaître les cétones.', rep: 'Deuxième poche avec du glucose, branchée en parallèle.' },
      { id: 'surv', l: 'Surveillance neurologique et glycémie toutes les heures', re: SURV + '|\\b(glasgow|glycemies? .*(heures?|horaire)|cephalees?|neurologique|oedeme cerebral)\\b', lim: 1, pts: 3, crit: true, pq: 'L’œdème cérébral est rare mais c’est la première cause de décès : mal de tête, somnolence, pouls lent, tension qui monte.', rep: 'Toutes les heures : conscience, pouls, tension, glycémie.' },
      { id: 'iono', l: 'Ionogramme et gaz répétés', re: IONO + '|' + R.gds + '|\\bcetones?|cetonemie\\b', exam: true, lim: 1, pts: 1.5, pq: 'Toutes les 2 à 4 heures tant que l’acidose n’est pas corrigée.' },
      { id: 'sc', l: 'Passage à l’insuline sous la peau', re: '\\b(sous cutane\\w*|sc|basal\\w*|bolus basal|insuline (lente|rapide|glargine)|lantus|glargine|multi ?injections?|pompe|levemir|tresiba)\\b', de: 2, lim: 3, pts: 2.5, crit: true, pq: 'Plus de cétones, elle mange : une lente et une rapide aux repas, ou une pompe. On garde la seringue un moment après la première injection.', tot: 'Le senior : « Elle est encore acidosique, garde la seringue aujourd’hui. »', rep: 'Une lente le soir, une rapide à chaque repas.' },
      { id: 'auto', l: 'Bilan des maladies associées', re: '\\b(anticorps|gad|ia2|znt8|thyroid\\w*|tsh|coeliaque|transglutaminase|auto ?immun\\w*)\\b', exam: true, lim: 5, pts: 1, pq: 'Anticorps du diabète, thyroïde et maladie cœliaque.' },
      { id: 'educ', l: 'Éducation de Zoé et de ses parents', re: INFO + '|\\b(etp|apprendre|apprentissage|formation|hypoglycemies?|glucagon|resucrage)\\b', de: 2, lim: 4, pts: 3.5, crit: true, pq: 'Injections, glycémies, hypoglycémie et resucrage, glucagon, que faire en cas de vomissements ou de cétones. Pas de sortie sans ça.', rep: 'Elle a piqué son doudou, puis son père, puis elle-même.' },
      { id: 'capteur', l: 'Capteur de glycémie', re: '\\b(capteurs?|freestyle|dexcom|lecteur)\\b', lim: 5, pts: 1, pq: 'Il évite des dizaines de piqûres et alarme en cas d’hypoglycémie.', rep: 'Posé sur le bras. Elle l’a décoré.' },
      { id: 'diet', l: 'Diététicienne', re: '\\b(diet\\w*|glucides|alimentation|repas)\\b', de: 2, lim: 5, pts: 1, pq: 'Compter les glucides, sans régime ni interdits.', rep: 'Elles ont calculé le goûter ensemble.' },
      { id: 'pai', l: 'Projet d’accueil à l’école, prise en charge à 100 %', re: '\\b(pai|ecole|scol\\w*|ald|100|projet d accueil|assistante sociale)\\b', lim: 5, pts: 1.5, pq: 'Pour les injections, les hypoglycémies et la cantine.', rep: 'L’école est prévenue, le dossier est rempli.' },
      { id: 'psy', l: 'Soutien psychologique', re: '\\bpsy\\w*\\b', lim: 5, pts: 1, pq: 'Une annonce à vie, pour elle et pour toute la famille.', rep: 'La psychologue passe jeudi. Le père a accepté aussi.' },
      { id: 'sortie', l: 'Sortie organisée', re: R.sortie, de: 5, lim: 5, pts: 1, si: p => fait(p, 'sc') && fait(p, 'educ'), pq: 'Elle et ses parents savent faire, et une consultation est prévue sous quelques jours.' },
      { id: 'osmo', l: 'Œdème cérébral : mannitol ou sérum salé concentré, réanimation', re: REA + '|\\b(mannitol|osmotherapie|hypertonique|3 pour cent|sale a 3)\\b', lim: 5, pts: 3, crit: true, si: p => c0(p, 'oed') === p.auj, pq: 'Mannitol 0,5 à 1 g/kg ou sérum salé à 3 %, 5 mL/kg, tête relevée, sans attendre le scanner.', rep: 'Le mannitol passe. La réanimation est en route.' },
      { id: 'kurg', l: 'Corriger le potassium en urgence', re: K0 + '|' + REA, lim: 5, pts: 2.5, crit: true, si: p => c0(p, 'hypok') === p.auj, pq: 'Potassium à 2,3 avec des troubles du rythme : correction sous scope, avec la réanimation.', rep: 'Correction en cours, on ne la quitte pas.' },
    ],
    examens: [
      { id: 'iono', l: 'Ionogramme, gaz et cétones', re: IONO + '|' + R.gds + '|\\bcetones?|cetonemie\\b', d: 45, txt: (p, j) => c0(p, 'hypok') === j ? 'K 2,3 mmol/L, pH 7,29, glycémie 1,6 g/L.' : j === 1 ? 'K 3,2 mmol/L, pH 7,23, cétones 3,1 mmol/L, glycémie 2,5 g/L.' : 'K 4,1 mmol/L, pH 7,38, cétones 0,3 mmol/L.' },
      { id: 'ecg', l: 'ECG', re: R.ecg, d: 15, txt: (p, j) => c0(p, 'hypok') === j ? 'Ondes T plates, ondes U, extrasystoles.' : 'Rythme sinusal. Ondes T un peu aplaties.' },
      { id: 'auto', l: 'Anticorps, TSH, anti-transglutaminase', re: '\\b(anticorps|gad|ia2|znt8|thyroid\\w*|tsh|coeliaque|transglutaminase|auto ?immun\\w*)\\b', d: 1440, txt: () => 'Anti-GAD et anti-IA2 positifs. TSH normale. Anti-transglutaminase négatifs.' },
      { id: 'hba1c', l: 'HbA1c', re: '\\b(hba1c|hemoglobine glyquee)\\b', d: 300, txt: () => 'HbA1c 11,8 %.' },
      { id: 'tdm', l: 'Scanner cérébral', re: '\\b(scanner|tdm|irm)\\b', d: 60, txt: (p, j) => c0(p, 'oed') === j ? 'Œdème diffus, sillons effacés.' : 'Normal.' },
    ],
    erreurs: [
      { id: 'stopins', l: 'Insuline arrêtée', re: '^(?!.*\\bbolus\\b).*(' + INS + '|\\bseringue\\b)', stop: true, pen: 3, si: (p, j) => !fait(p, 'sc') && j < 3, soir: p => !fait(p, 'sc'), pq: 'Sans insuline, les cétones remontent. Si la glycémie baisse, on ajoute du glucose.', rep: 'J’arrête la seringue.' },
      { id: 'bolus', l: 'Bolus d’insuline', re: '\\bbolus d insuline|insuline .*bolus (?!basal)|insuline en bolus|insuline ivd\\b', pen: 3, pq: 'Chez l’enfant, il favorise l’œdème cérébral. Seringue continue seulement.' },
      { id: 'bicar', l: 'Bicarbonates', re: '\\bbicarbonates?\\b', pen: 3, pq: 'Ils favorisent l’œdème cérébral. L’insuline et l’eau corrigent l’acidose.' },
      { id: 'ado', l: 'Comprimés pour le diabète', re: '\\b(metformine|antidiabetiques? oraux|glucophage|gliclazide)\\b', pen: 2, pq: 'Diabète de type 1 : son corps ne fabrique plus d’insuline.' },
      { id: 'tot', l: 'Sortie trop tôt', re: R.sortie, pen: 2, si: (p, j) => j < 5, pq: 'Personne à la maison ne sait encore faire une injection.', rep: 'Le senior refuse.' },
    ],
    jour(p, j) {
      const o = c0(p, 'oed') === j, hk = c0(p, 'hypok') === j, ce = c0(p, 'cet') === j;
      return { proche: true, tr: o ? 'Elle se plaignait de la tête à 5 h. Maintenant elle ne répond plus que par des grognements.' : hk ? 'Elle a des crampes et le scope sonne sans arrêt.' : ce ? 'Elle a revomi. L’haleine sent de nouveau la pomme.' : ['', 'Elle dort beaucoup mais répond quand on l’appelle. Elle a uriné deux fois.', 'Elle a demandé un livre et une compote.', 'Elle a fait sa première piqûre au doudou.', 'Elle a corrigé une infirmière sur les glucides.', 'Son sac est prêt depuis 7 h.'][j], alerte: o || hk,
        v: o ? V(56, 148, 96, 14, 93, 36.9, 9) : hk ? V(142, 92, 52, 28, 95, 36.9) : V([0, 124, 96, 88, 84, 82][j], 102, 62, ce ? 32 : [0, 30, 20, 18, 18, 18][j], 99, 36.9, j === 1 ? 14 : 15),
        a: { motif: o ? 'Elle ne me répond plus ! Elle avait mal à la tête !' : hk ? 'Elle dit que son cœur saute.' : j === 1 ? 'Elle est épuisée, elle dort tout le temps.' : 'Elle a retrouvé la parole ! Elle pose mille questions.', debut: 'Trois semaines qu’elle boit et qu’elle fait pipi tout le temps.', sg_cephalees: o ? 'Oui, très mal, cette nuit.' : 'Non, elle ne s’en plaint pas.', sg_nausees: ce ? 'Oui, encore ce matin.' : j === 1 ? 'Plus depuis 4 h.' : 'Non.', sg_urinaire: 'Beaucoup moins qu’avant.', localisation: j === 1 ? 'Un peu au ventre.' : 'Nulle part.', q_repas: j === 1 ? 'Rien encore, elle a soif.' : 'Oui, de bon appétit.', com_annonce: j <= 2 ? 'C’est parce qu’elle mangeait trop de bonbons ?' : 'Et à l’école, qui va lui faire ses piqûres ?' },
        salle: o ? { somnolent: 0.95, ample: 0, percu: { ex_glasgow: 'Elle n’ouvre les yeux que si tu lui pinces le trapèze. Elle grogne. Sa main vient repousser la tienne.' }, constats: { ex_glasgow: glasgow(9, 'Glasgow 9 (Y2 V2 M5).', 'Yeux à la douleur 2, sons incompréhensibles 2, repousse la douleur 5 : 9.', 'coma|somnolent\\w*|inconscien\\w*') } }
          : j >= 2 && !ce ? { somnolent: 0, ample: 0, cernes: false, percu: { ex_inspection: 'Elle est assise dans ses oreillers, un livre sur les genoux. Aucune odeur particulière.', ex_hydratation: 'La langue est humide, le pli s’efface tout de suite, la couleur revient en moins de 2 secondes.', ex_glasgow: 'Elle te regarde, te dit le jour et te demande ton prénom.', ex_abdo: 'Le ventre s’enfonce partout, elle rit parce que ça chatouille.' }, constats: { ex_inspection: K.calme, ex_hydratation: K.hydrate, ex_glasgow: C.glasgow15 } } : {},
        g: 'motif, sg_cephalees' + (j === 1 ? ':3=Cherche un mal de tête' : '') + ', sg_nausees, ex_constantes, ex_glasgow:3, ex_hydratation:2, ' + (j === 1 ? 'ex_inspection, ' : '') + 'com_annonce:3=Explique la maladie simplement',
        evt: j === 1 ? { t: 280, txt: 'La glycémie de Zoé est descendue à 2 g/L. J’arrête l’insuline ?', id: 'stopins', ok: 'glucose|sucre|dextrose|g10|g5|continu|poursui', garde: 'D’accord, l’insuline continue, et j’augmente le glucose.' }
          : j === 3 && fait(p, 'sc') ? { t: 200, txt: 'Zoé est pâle et tremble, elle a 0,52 g/L. Elle est bien réveillée. Je lui donne quoi ?', ok: 'sucre|jus|resucr|glucose|saccharose|confiture|soda' } : null };
    },
    nuit(p, j) {
      if (c0(p, 'oed') === j) return p.rea(fait(p, 'osmo') ? 'Œdème cérébral traité à temps, surveillée en réanimation : elle se réveille.' : 'Œdème cérébral : intubée en réanimation. Elle gardera des difficultés de mémoire.', p.c.cause);
      if (c0(p, 'hypok') === j && !fait(p, 'kurg')) return p.rea('Trouble du rythme grave sur un potassium trop bas : transférée en réanimation, elle s’en sort.', 'potas');
      const er = ['bolus', 'bicar'].find(i => p.e[i] && p.e[i].j === j);
      if (j < 5 && (er && j < 3 || (j === 1 && !fait(p, 'surv') && !fait(p, 'sucre')))) { p.c.oed = j + 1; p.c.cause = er || 'surv'; p.h(j + 1, 'Œdème cérébral : ' + { bolus: 'le bolus d’insuline l’a favorisé.', bicar: 'les bicarbonates l’ont favorisé.', surv: 'la glycémie a chuté trop vite et personne ne surveillait sa conscience.' }[p.c.cause], p.c.cause); return; }
      if (j === 1 && !fait(p, 'potas')) { p.c.hypok = 2; p.h(2, 'Potassium effondré : l’insuline a continué sans potassium dans la perfusion.', 'potas'); }
      if (p.e.stopins && p.e.stopins.j === j) { p.c.cet = j + 1; p.h(j + 1, 'Les cétones remontent : l’insuline a été arrêtée.', 'stopins'); }
      if (j === 5 && !p.f.sortie) p.fin = 'Reste dans le service.';
      if (j === 5 && !fait(p, 'educ')) p.h(5, 'Sortie impossible : ni elle ni ses parents ne savent faire une injection.', 'educ');
    },
  };

  // ───────────────────────── Chambre 56 : Noah ─────────────────────────
  const PLATRE = '\\b(platre|resine|bivalv\\w*|fend\\w*|ouvr\\w* le platre)\\b', DOIGTS = '\\b(doigts?|vasculo ?nerveu\\w*|neuro ?vasculaire|coloration|chaleur|sensibilite|mobilite|recoloration)\\b', CODE = '\\b(codeine|codoliprane|codenfan|tramadol|contramal)\\b';
  const brasOk = signe({ nom: 'Main et doigts droits', attendu: 'Plâtre de l’avant-bras droit ; doigts chauds, colorés, mobiles et sensibles.', sujet: 'doigts?|main|platre|bras|vasculo\\w*|sensi\\w*|mobil\\w*', mots: 'chauds?|colores?|roses?|mobiles?|(sensibilite|mobilite)( \\w+)? (normale|conservee|presente)|sensibles?|vasculo nerveux normal|pas de (trouble|deficit|signe de loge\\w*)|recoloration (normale|rapide)', contre: [['gauche', 'Le plâtre est à droite.']] });
  const loge = plusieurs({ nom: 'Main et doigts droits', attendu: 'Doigts gonflés, douleur à l’étirement des doigts, disproportionnée : syndrome des loges débutant.', sujet: 'doigts?|main|platre|loges?|bras|etirement|extension|douleur', signes: ['gonfl\\w*|oedem\\w*|tendus?|boudines?', 'doul\\w*( \\w+){0,5} (etirement|extension|passive\\w*|mobilisation|bouge\\w*|disproportionne\\w*)|(etirement|extension|mobilisation)( \\w+){0,4} doul\\w*', 'loges?|compression|platre( \\w+){0,2} (trop )?serre|volkmann|ischemi\\w*', 'fourmill\\w*|paresthes\\w*'], incomplet: 'Il fallait au moins deux signes : doigts gonflés, et douleur quand on étend les doigts.' });
  const logeTard = signe({ nom: 'Main et doigts droits', attendu: 'Doigts gonflés, insensibles, qui ne bougent plus : syndrome des loges constitué.', sujet: 'doigts?|main|platre|loges?|bras|sensi\\w*|mobil\\w*', mots: 'insensibles?|paralys\\w*|anesthes\\w*|hypoesthes\\w*|ne bougent? (plus|pas)|immobiles?|loges?|perte( \\w+){0,2} (sensibilite|mobilite)|deficit' });
  const TRC = 'trc\\b|recoloration|couleur|pouls|perfusion|doigts?|main|capillaire', trcBon = signe({ nom: 'Circulation de la main', attendu: 'Recoloration en 2 secondes, main bien perfusée.', sujet: TRC, mots: '(2|deux) (s|sec\\w*)|normale?|rapide|immediate|bien perfusee?|bonne perfusion|trc( \\w+){0,2} (normal|2)' }), trcLent = signe({ nom: 'Circulation de la main', attendu: 'Recoloration très lente, 6 secondes : main mal perfusée.', sujet: TRC, mots: '(6|six) (s|sec\\w*)|allonge\\w*|lente?|mal perfusee?|ischemi\\w*|augmente\\w*|froid\\w*' });
  const noah = {
    base: 'pedia-douleur-fracture', ch: 56, seuils: { fc: 130, fcb: 62, pas: 82, fr: 30 }, motif: 'Fracture de l’avant-bras réduite hier',
    dossier: ['6 ans, 20 kg. Chute de trottinette dimanche. Fracture des deux os de l’avant-bras droit, déplacée, peau intacte.', 'Remise en place sous anesthésie à 21 h. Plâtre circulaire, du bras à la main. Radiographie après : bon alignement.', 'Remonté à 23 h. Paracétamol seul depuis. Il a pleuré une partie de la nuit.', 'Pas d’allergie, pas de traitement. Il ne portait ni casque ni protection.'],
    ttt: ['Paracétamol 300 mg, 4 fois par jour'],
    ordres: [
      { id: 'antalg', l: 'Antidouleur plus fort', re: '^(?!.*(codeine|tramadol)).*(' + R.ains + '|' + R.morph + '|\\b(oramorph|palier|antalgi\\w*|antidouleurs?)\\b)', lim: 1, pts: 3, crit: true, pq: 'Douleur à 6 sur 10 sous paracétamol : ajouter l’ibuprofène, et la morphine par la bouche si besoin. Pas de codéine avant 12 ans.', rep: 'Ibuprofène donné. Il a desserré les dents.' },
      { id: 'eva', l: 'Douleur mesurée à chaque passage', re: '\\b(echelle|eva|visages|evalu\\w* .*douleur|mesur\\w* .*douleur|fps|douleur (toutes|reguliere\\w*))\\b', lim: 1, pts: 1.5, pq: 'Avec l’échelle des visages à 6 ans. Une douleur qui augmente sous traitement est une alerte, pas un caprice.', rep: 'Je note le chiffre toutes les 3 heures.' },
      { id: 'surv', l: 'Surveillance des doigts sous plâtre', re: DOIGTS + '|\\bsurveill\\w* .*(platre|main|bras|loges?)\\b', lim: 1, pts: 3, crit: true, pq: 'Couleur, chaleur, gonflement, sensibilité, mobilité, et douleur à l’étirement des doigts, toutes les 2 à 3 heures. Le pouls reste longtemps présent.', rep: 'Je regarde ses doigts à chaque passage, et je lui demande de les bouger.' },
      { id: 'surel', l: 'Bras surélevé', re: '\\b(surel\\w*|sureleve\\w*|echarpe|potence|coussin|glace)\\b', lim: 1, pts: 1.5, pq: 'Main au-dessus du coude pour limiter le gonflement, le premier jour.', rep: 'Sur deux coussins, avec son lapin.' },
      { id: 'fendre', l: 'Plâtre fendu en urgence, chirurgien appelé', re: PLATRE + '|\\b(chirurgien|orthopediste|avis (ortho\\w*|chirurg\\w*)|syndrome des? loges?|aponevrotomie)\\b', de: 2, lim: 2, pts: 4.5, crit: true, si: p => !c0(p, 'tard'), pq: 'Douleur disproportionnée et à l’étirement des doigts : on fend le plâtre et la ouate de haut en bas tout de suite, et le chirurgien vient. Un pouls présent ne rassure pas.', tot: 'Le chirurgien : « Pour l’instant ses doigts vont bien. Surveillez, et rappelez-moi si ça change. »', rep: 'Fendu jusqu’à la peau. Il a dit « ouf » et s’est endormi. Le chirurgien reste à côté.' },
      { id: 'apon', l: 'Bloc en urgence pour ouvrir les loges', re: PLATRE + '|\\b(bloc|aponevrotomie|chirurgien|orthopediste|chirurgie|loges?)\\b', lim: 5, pts: 3, crit: true, si: p => c0(p, 'tard') === p.auj, pq: 'Doigts insensibles : chaque heure compte, le bloc tout de suite après l’ouverture du plâtre.', rep: 'Le bloc est prêt, on descend en courant.' },
      { id: 'rx', l: 'Radiographie de contrôle', re: R.rx, exam: true, de: 2, lim: 4, pts: 1.5, pq: 'Après avoir touché au plâtre, et dans la semaine : la fracture peut se redéplacer.' },
      { id: 'rdv', l: 'Contrôle dans 8 jours', re: RDV + '|(radio\\w*|control\\w*).*(8|huit|7|semaine|jours)', de: 2, lim: 5, pts: 1.5, pq: 'Radiographie vers le 8e jour, avant que l’os ne se fixe dans une mauvaise position.', rep: 'Rendez-vous lundi en huit avec le chirurgien.' },
      { id: 'info', l: 'Consignes de plâtre aux parents', re: INFO, lim: 5, pts: 2, crit: true, pq: 'Revenir tout de suite si les doigts gonflent, bleuissent, s’endorment, ou si la douleur augmente. Ne rien glisser dessous, ne pas le mouiller.', rep: 'Feuille donnée, et son père me l’a répétée.' },
      { id: 'prevacc', l: 'Prévention des accidents, école', re: '\\b(casque|protections?|prevention|protege poignets|ecole|sport|certificat|dispense)\\b', lim: 5, pts: 1, pq: 'Casque et protège-poignets, dispense de sport.', rep: 'Il veut un casque avec des flammes.' },
      { id: 'sortie', l: 'Sortie organisée', re: R.sortie, de: 4, lim: 5, pts: 1, si: p => fait(p, 'fendre') && !c0(p, 'tard'), pq: 'Douleur calmée par des comprimés, doigts normaux, consignes comprises.' },
    ],
    examens: [
      { id: 'rx', l: 'Radiographie de l’avant-bras', re: R.rx, d: 60, txt: () => 'Les deux os sont bien alignés dans le plâtre.' },
      { id: 'press', l: 'Pression dans les loges', re: '\\bpressions?\\b', d: 30, txt: (p, j) => j >= 2 && !fait(p, 'fendre') ? '46 mmHg, pour une tension diastolique à 64.' : '14 mmHg.' },
      { id: 'iono', l: 'Ionogramme et CPK', re: R.iono + '|\\bcpk\\b', d: 90, txt: p => c0(p, 'tard') ? 'CPK 6 400 UI/L, K 4,8 mmol/L.' : 'Normal.' },
    ],
    erreurs: [
      { id: 'codeine', l: 'Codéine ou tramadol', re: CODE, pen: 2.5, pq: 'La codéine est interdite avant 12 ans : certains enfants la transforment trop vite et arrêtent de respirer. Le tramadol expose au même risque.', rep: 'La pharmacie bloque : « Pas avant 12 ans. »' },
      { id: 'caprice', l: 'Plainte non examinée', re: '\\b(caprices?|laisse(z)? le pleurer|comedie)\\b', pen: 3, pq: 'Sous un plâtre, une douleur qui monte est un syndrome des loges jusqu’à preuve du contraire. On va voir.', rep: 'Bon… je ferme la porte.' },
      { id: 'sedat', l: 'Calmer sans chercher', re: R.benzo + '|\\b(atarax|hydroxyzine|calmants?)\\b', pen: 2, pq: 'L’endormir cache le seul signe qui prévient.' },
      { id: 'aspi', l: 'Aspirine', re: '\\b(aspirine|aspegic|kardegic)\\b', pen: 2, pq: 'À éviter chez l’enfant : syndrome de Reye et saignements.' },
      { id: 'tot', l: 'Sortie trop tôt', re: R.sortie, pen: 2, si: (p, j) => j < 4, pq: 'Un plâtre circulaire récent se surveille.', rep: 'Le senior refuse.' },
    ],
    jour(p, j) {
      const t = c0(p, 'tard') === j, l2 = j === 2 && !t, bien = fait(p, 'fendre', j - 1), op = c0(p, 'tard') && c0(p, 'tard') < j;
      return { proche: true, tr: t ? 'Il ne pleure plus. Il dit que sa main « n’est plus là ». Ses doigts sont blancs.' : ['', 'Il a mal, il compte les heures entre deux médicaments. Il bouge ses doigts.', 'Il a hurlé depuis 5 h, malgré tout ce qu’on lui a donné. Le plâtre le « mange », dit-il.', op ? 'Revenu du bloc, un grand pansement autour du bras.' : 'Il a dormi dix heures. Il dessine de la main gauche.', 'Il a fait la course dans le couloir.', 'Il a fait signer son plâtre par tout l’étage.'][j], alerte: t || l2,
        v: t ? V(138, 112, 68, 28, 98, 37.4) : l2 ? V(142, 118, 64, 28, 99, 37.3) : V(j === 1 ? 112 : 92, 104, 62, 20, 99, 36.8),
        a: { motif: t ? 'Il ne sent plus ses doigts !' : l2 ? 'Il a beaucoup plus mal qu’hier. Il pleure depuis 5 heures du matin.' : j === 1 ? 'Il a mal, il n’a presque pas dormi.' : 'Il n’a presque plus mal.', debut: 'Dimanche après-midi, en trottinette.', immobilisation: 'Le plâtre ? On le lui a posé hier soir, quand il dormait.', trauma: 'Il est tombé en trottinette, sur la main. Il ne s’est pas cogné la tête.', intensite: t ? 'Il montre… rien. Il dit qu’il ne sent plus.' : l2 ? 'Il montre le dernier visage : dix sur dix.' : j === 1 ? 'Il montre le quatrième visage : six sur dix.' : 'Il montre le premier visage : un ou deux.', localisation: l2 ? 'Tout l’avant-bras, dans le plâtre.' : 'L’avant-bras.', traitements: 'Du doliprane.', allergies: 'Non.', dernier_repas: 'Il a grignoté ce matin.', q_repas: j <= 2 ? 'Presque rien.' : 'Il a tout mangé.', com_annonce: j <= 2 ? 'C’est normal qu’il ait si mal ?' : 'Quand est-ce qu’il pourra refaire de la trottinette ?' },
        salle: { deforme: null, platre: 'D', percu: { ex_membre: t ? 'Ses doigts sont blancs et froids. Tu les pinces : il ne réagit pas. Tu lui demandes de les bouger : rien.' : l2 ? 'Ses doigts dépassent du plâtre comme des petits boudins. Ils sont encore roses. Tu en étends un, tout doucement : il hurle.' : 'Ses doigts dépassent du plâtre : roses et chauds. Il les remue pour te montrer et sent quand tu les touches. Tu les étends : ça tire un peu, sans plus.', ex_pouls: 'Le plâtre couvre le poignet. Tu appuies sur l’ongle du pouce : la couleur revient en ' + (t ? '6 secondes.' : '2 secondes.'), ex_neuro: t ? 'Les doigts de la main droite ne bougent pas et ne sentent rien. Le reste va bien.' : l2 ? 'Il bouge un peu les doigts à droite, en pleurant. Il dit que ça fourmille.' : 'Il remue tous les doigts à droite, fait le rond avec le pouce et l’index, et sent quand tu les touches.' },
          constats: { ex_membre: t ? logeTard : l2 ? loge : brasOk, ex_neuro: t ? logeTard : l2 ? signe({ nom: 'Sensibilité et mobilité', attendu: 'Fourmillements des doigts, mobilité limitée par la douleur.', sujet: 'doigts?|sensi\\w*|mobil\\w*|fourmill\\w*|paresthes\\w*|motricite|neuro\\w*', mots: 'fourmill\\w*|paresthes\\w*|dysesthes\\w*|limitee?|diminuee?' }) : C.sansDeficit, ex_pouls: t ? trcLent : trcBon } },
        g: 'motif, intensite:3=Fait noter la douleur sur une échelle, localisation, ex_constantes, ex_membre:4=Examine les doigts sous le plâtre, ex_neuro, com_annonce:2=Explique aux parents',
        evt: j === 1 ? { t: 510, txt: 'Noah réclame encore un antidouleur, alors qu’il en a eu il y a deux heures. C’est un caprice, je le laisse pleurer ?', id: 'caprice', ok: 'viens|vais|arrive|passe|doigts|platre|examin|voir|evalu|regarde|stop' } : null };
    },
    nuit(p, j) {
      const ca = p.e.caprice && p.e.caprice.j === j || p.e.sedat && p.e.sedat.j === j;
      if (c0(p, 'tard') === j) { if (!fait(p, 'apon')) { p.rea('Opéré trop tard dans la nuit : sa main droite restera raide.', p.c.cause); p.fin = 'Transféré en chirurgie, opéré trop tard : sa main droite restera raide.'; return; } p.h(j + 1, 'Opéré en urgence : les loges ont été ouvertes, il récupère lentement.', null); return; }
      if (j === 1 && ca) { p.c.tard = 2; p.c.cause = p.e.caprice ? 'caprice' : 'sedat'; p.h(2, 'Syndrome des loges : personne n’a regardé ses doigts quand il pleurait.', p.c.cause); return; }
      if (j === 2 && !fait(p, 'fendre')) { p.c.tard = 3; p.c.cause = 'fendre'; p.h(3, 'Syndrome des loges : le plâtre trop serré n’a pas été ouvert.', 'fendre'); return; }
      if (j === 5 && !fait(p, 'info')) p.h(5, 'Ses parents repartent sans savoir quels signes surveiller sous le plâtre.', 'info');
    },
  };

  return { nom: 'Pédiatrie', ic: '🧸', etage: '5', loc: 'pédiatrie', patients: { leo, raphael, jade, sacha, zoe, noah }, sources: [
    ['Bronchiolite', 'HAS 2019'], ['Sténose du pylore', 'NYSORA (anesthésie)'], ['Infection urinaire du nourrisson', 'Vidal Recos'], ['Maladie de Kawasaki', 'PNDS 2022'], ['Acidocétose de l’enfant', 'Société canadienne de pédiatrie 2022, ISPAD 2022'], ['Syndrome des loges', 'Manuel MSD'],
  ] };
})();
