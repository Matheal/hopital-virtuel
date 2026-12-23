// Hôpital vivant : le service de pneumologie. Même format que js/hopital-cas.js (lire son en-tête) ; libre et evt.garde : voir js/hopital-cardio.js.
HOPITAL.pneumo = (() => {
  const { INSPECTION, rien } = Constat.outils, { V, fait, c0, K, R, NORMAL } = HOPITAL.outils, C = Constat;
  const EDUC = '\\b(education\\w*|eduquer|informer?|information|conseils?|expliquer?|carnet|consignes?)\\b', TABAC = '\\b(tabac\\w*|nicotin\\w*|sevrage|varenicline|champix|addictolog\\w*|patchs?|fumer|cigarettes?|cannabis)\\b';
  const RDV = '((consult\\w*|rdv|rendez vous|suivi|revoir|revue?).*(pneumo\\w*|medecin|semaines?|mois|jours|cardio\\w*)|\\bpneumologue\\b)', SURV = '\\b(scop\\w*|monitor\\w*|surveillance (continue|rapprochee)|surveill\\w* .*(sat\\w*|tension|constantes|spo2))\\b';
  const CORT = '\\b(cortic\\w*|cortisone|prednison\\w*|prednisolone|solupred|cortancyl|solumedrol|methylprednisolone|dexamethasone|hydrocortisone)\\b', THROMB = '\\b(thromboly\\w*|fibrinoly\\w*|alteplase|tenecteplase|metalyse|actilyse|thrombectomie)\\b';
  const ECHO = '\\b(ett|echo ?cardio\\w*|echographie\\w* (cardiaque|du coeur|transthoracique)|echo (cardiaque|du coeur|transthoracique))\\b';
  const ANTICO = '^(?!.*(preventi(f|fs|ve|ves)|prophyla\\w*|4 ?000|0 4\\b|40 ?mg)).*\\b(anticoag\\w*|hbpm|heparin\\w*|enoxaparin\\w*|lovenox|innohep|tinzaparin\\w*|fondaparinux|arixtra|avk|warfarine|coumadine|aod|apixaban|eliquis|rivaroxaban|xarelto|dabigatran|edoxaban)\\b';
  const jugNormal = rien({ nom: 'Jugulaires', attendu: 'Pas de turgescence jugulaire.', sujet: Constat.outils.JUG, anomalies: 'turgescen\\w*|reflux hepato( jugulaire)?|rhj|gonfle\\w*|dilate\\w*', ok: 'plates?|non (turgescentes?|visibles?)' });

  // ───────────────────────── Chambre 21 : Mme Robert ─────────────────────────
  const BD = '\\b(salbutamol|ventoline|terbutaline|bricanyl|ipratropium|atrovent|nebulis\\w*|aerosols?|bronchodilat\\w*|beta ?2( mimetiques?)?)\\b';
  const FOND = '\\b(csi|cortico\\w* inhal\\w*|traitement de fond|formoterol|symbicort|innovair|budesonide|beclometasone|fluticasone|seretide|relvar)\\b';
  const robert = {
    base: 'pneumo-asthme', ch: 21, motif: 'Suite d’une crise d’asthme grave',
    dossier: ['Dimanche soir chez une amie qui a un chat : crise grave, 90 % de saturation, phrases coupées, DEP à 38 % de la théorique.', 'Aux urgences : trois nébulisations de salbutamol et ipratropium, une dose de méthylprednisolone. DEP remonté à 52 %. Montée dans le service à 5 h.', 'Asthme connu. Traitement de fond arrêté seule il y a un an. Ventoline presque tous les jours, réveils la nuit depuis six semaines. Une crise forte il y a 2 ans.', 'Radiographie sans pneumothorax ni foyer. Potassium 3,8 mmol/L. Pas de grossesse. Fume quelques cigarettes. DEP théorique 450 L/min.'],
    ttt: ['Oxygène 2 L/min aux lunettes', 'Aucune prescription pour le service'],
    ordres: [
      { id: 'cortico', l: 'Corticoïde par voie générale', re: '^(?!.*\\b(inhal\\w*|fond|csi)\\b).*' + CORT, lim: 1, pts: 3, crit: true, pq: 'Une seule dose aux urgences ne suffit pas : prednisone 40 à 50 mg par jour, 5 à 7 jours. C’est elle qui évite la rechute des jours suivants.', rep: '40 mg de prednisone ce matin, pour 5 jours.' },
      { id: 'neb', l: 'Salbutamol poursuivi, puis espacé', re: BD, libre: true, lim: 1, pts: 2.5, crit: true, pq: 'Les bronches se referment en quelques heures : on continue le bronchodilatateur et on l’espace selon le DEP.', rep: 'Nébulisation maintenant, puis toutes les 4 heures.' },
      { id: 'dep', l: 'Surveillance du débit de pointe (DEP)', re: '\\b(dep|peak ?flow|debit (expiratoire )?de pointe|debitmetre)\\b', exam: true, lim: 1, pts: 1.5, geste: 'pneumo-asthme~procedure', pq: 'Le DEP mesure l’obstruction : il guide les nébulisations et la date de sortie.' },
      { id: 'fond', l: 'Reprise d’un traitement de fond avec corticoïde inhalé', re: FOND, lim: 3, pts: 3.5, crit: true, pq: 'La cause de la crise : un asthme traité par la Ventoline seule. Association corticoïde inhalé et formotérol, commencée avant la sortie, en fond et en secours.', rep: 'Première prise ce soir, je l’accompagne.' },
      { id: 'tech', l: 'Vérification de la technique d’inhalation', re: '\\b(technique|inhalateurs?|chambre d inhalation|comment (prendre|utiliser)|dispositifs?|demonstration)\\b', lim: 4, pts: 1.5, pq: 'Une prise mal faite est la première cause d’échec du traitement.', rep: 'Elle soufflait dedans au lieu d’inspirer. C’est corrigé.' },
      { id: 'plan', l: 'Plan d’action écrit', re: '\\b(plan d action|plan (ecrit|personnalise)|que faire en cas de crise|conduite a tenir|ecole de l asthme|education\\w*|signes de gravite)\\b', lim: 5, pts: 2, pq: 'Elle doit savoir reconnaître une crise, quoi prendre et quand appeler le 15.', rep: 'Je lui remets le plan, elle me l’a réexpliqué.' },
      { id: 'allerg', l: 'Allergènes : chat, bilan allergologique', re: '\\b(allerg\\w*|chats?|eviction|pollens?|prick\\w*)\\b', libre: true, lim: 5, pts: 1, pq: 'Le chat a déclenché la crise, et la rhinite entretient l’asthme.', rep: 'Le rendez-vous d’allergologie est demandé.' },
      { id: 'tabac', l: 'Aide à l’arrêt du tabac', re: TABAC, libre: true, lim: 5, pts: 1.5, pq: 'Le tabac rend les corticoïdes inhalés moins efficaces.', rep: 'Elle est d’accord pour en parler.' },
      { id: 'rdv', l: 'Consultation de pneumologie rapprochée', re: RDV + '|\\befr\\b', de: 2, lim: 5, pts: 1, pq: 'Le risque de récidive est élevé dans le mois : médecin dans la semaine, pneumologue et EFR ensuite.', rep: 'Rendez-vous pris.' },
      { id: 'sortie', l: 'Sortie organisée', re: R.sortie, de: 3, lim: 5, pts: 1.5, si: p => fait(p, 'cortico') && !c0(p, 'crise'), pq: 'DEP au-dessus de 75 %, plus de réveil la nuit, traitement de fond en place : elle peut rentrer.' },
      { id: 'grave', l: 'Traitement de la crise grave et appel de la réanimation', re: R.rea + '|\\b(magnesium|sulfate de magnesium|mgso4)\\b|' + BD, lim: 5, pts: 3, crit: true, si: p => c0(p, 'crise') === p.auj, pq: 'Silence auscultatoire et épuisement : nébulisations en continu, corticoïde IV, magnésium IV, réanimation prévenue.', rep: 'Nébulisations en continu, magnésium qui passe. La réanimation descend la voir.' },
    ],
    examens: [
      { id: 'dep', l: 'Débit de pointe', re: '\\b(dep|peak ?flow|debit (expiratoire )?de pointe|debitmetre)\\b', d: 10, txt: (p, j) => c0(p, 'crise') === j ? 'DEP 130 L/min, 29 % de la théorique.' : fait(p, 'cortico') ? `DEP ${[0, 245, 300, 350, 370, 385][j]} L/min, ${[0, 54, 67, 78, 82, 86][j]} % de la théorique.` : `DEP ${[0, 240, 210, 225, 240, 250][j]} L/min, ${[0, 53, 47, 50, 53, 56][j]} % de la théorique.` },
      { id: 'gds', l: 'Gaz du sang', re: R.gds, d: 30, txt: (p, j) => c0(p, 'crise') === j ? 'pH 7,33, PaCO₂ 48 mmHg, PaO₂ 58 mmHg : elle s’épuise.' : 'pH 7,43, PaCO₂ 35 mmHg, PaO₂ 76 mmHg.' },
      { id: 'iono', l: 'Ionogramme et créatinine', re: R.iono, d: 90, txt: () => 'K 3,6 mmol/L (le salbutamol le fait baisser), créatinine 58 µmol/L.' },
      { id: 'rx', l: 'Radiographie de thorax', re: R.rx, d: 60, txt: () => 'Distension. Pas de pneumothorax, pas de foyer.' },
    ],
    erreurs: [
      { id: 'benzo', l: 'Sédatif ou morphinique', re: R.benzo + '|' + R.morph, pen: 3, pq: 'Un sédatif masque l’épuisement et diminue la respiration : interdit dans la crise d’asthme.' },
      { id: 'bbl', l: 'Bêtabloquant', re: '\\b(betabloqu\\w*|beta bloqu\\w*|propranolol|bisoprolol|atenolol)\\b', pen: 3, pq: 'Un bêtabloquant peut déclencher une crise mortelle. Son cœur est rapide à cause du salbutamol.' },
      { id: 'atb', l: 'Antibiotique sans infection', re: R.atb, pen: 1, pq: 'Ni fièvre, ni foyer : la crise vient du chat et de l’arrêt du traitement de fond.', rep: 'Le senior demande : « Quelle infection ? »' },
      { id: 'stopcort', l: 'Corticoïde arrêté trop tôt', re: '^(?!.*\\b(inhal\\w*|fond|csi)\\b).*' + CORT, stop: true, pen: 2.5, si: (p, j) => fait(p, 'cortico') && j < 5, pq: 'Une cure courte se termine : 5 à 7 jours. Arrêtée au troisième, l’inflammation repart. Elle ne fait pas grossir en une semaine.', rep: 'J’arrête la prednisone.' },
      { id: 'tot', l: 'Sortie trop tôt', re: R.sortie, pen: 2, si: (p, j) => j < 3, pq: 'Son DEP est encore bas : le risque de rechute dans les 48 heures est élevé.', rep: 'Le senior refuse : « Regarde son souffle. »' },
    ],
    jour(p, j) {
      const cr = c0(p, 'crise') === j, bien = fait(p, 'cortico', j - 1) && fait(p, 'neb', j - 1), net = bien && j >= 3;
      return { tr: cr ? 'Elle est assise au bord du lit, elle ne parle plus. On n’entend presque plus de sifflements.' : ['', 'Montée à 5 h. Elle siffle encore, elle a dormi une heure, assise.', bien ? 'Un seul réveil cette nuit. Elle finit ses phrases.' : 'Nuit difficile, elle réclame sa Ventoline toutes les heures.', bien ? 'Nuit complète. Oxygène arrêté, 97 %.' : 'Toujours gênée la nuit.', 'Elle a monté un étage sans siffler.', 'Elle demande si elle peut retourner chez son amie.'][j], alerte: cr,
        v: cr ? V(134, 112, 70, 34, 86, 36.9) : bien ? [0, 0, V(96, 118, 70, 20, 95, 36.7), V(84, 116, 70, 16, 97, 36.7), V(76, 114, 68, 15, 98, 36.6), V(72, 114, 68, 14, 98, 36.6)][j] : V(112, 122, 72, 25, 93, 36.8),
        a: { motif: cr ? 'Peux… plus…' : net ? 'Je respire normalement, ça fait longtemps !' : 'Ça va mieux qu’hier, mais je siffle encore.', debut: 'Dimanche soir, chez mon amie. Elle a un chat.', sg_dyspnee: cr ? '…' : net ? 'Non, même dans l’escalier.' : 'Quand je me lève.', facteurs: 'Le chat, les pollens, et quand je cours.', traitements: 'Juste la Ventoline. Le traitement de fond, je l’avais arrêté : j’allais bien.', com_annonce: 'Il faut vraiment que je le prenne tous les jours ?', ex_ap: cr ? 'Murmure très diminué des deux côtés.' : net ? 'Murmure vésiculaire normal.' : 'Sibilants des deux champs.' },
        salle: cr ? { poumons: { bruit: 'sibilants', force: { sommetD: 0.12, sommetG: 0.12, moyenD: 0.1, moyenG: 0.1, baseD: 0.05, baseG: 0.05 } }, tirage: 0.9, assise: true, constats: { ex_ap: Constat.outils.signe({ nom: 'Auscultation pulmonaire', attendu: 'Murmure très diminué des deux côtés : silence auscultatoire.', sujet: Constat.outils.POUMON + '|silence', mots: 'diminu\\w*|aboli\\w*|abolition|silence\\w*|silencieu\\w*|absent\\w*|faibles?|presque (rien|plus)', partiel: [['sibilants?|sifflements?', 'Des sibilants à peine audibles, oui, mais le signe de gravité est le murmure qui disparaît.']] }) } }
          : net ? { ...NORMAL, constats: { ex_ap: K.poumons } } : { poumons: { bruit: 'sibilants', force: { sommetD: 0.75, sommetG: 0.75, moyenD: 0.7, moyenG: 0.7, baseD: 0.6, baseG: 0.6 } }, tirage: j === 1 ? 0.35 : 0, constats: { ex_ap: C.sibilants } },
        g: 'motif, sg_dyspnee, ' + (j === 1 ? 'facteurs=Cherche ce qui a déclenché la crise, traitements:2=Demande son traitement de fond, ' : '') + 'ex_constantes, ex_ap:2, com_annonce' + (j >= 3 ? ':2=Lui explique le traitement de fond' : '=Lui explique la suite'),
        evt: j === 3 && fait(p, 'cortico', 2) ? { t: 260, txt: 'Mme Robert va très bien. Elle a peur que la cortisone la fasse grossir. J’arrête les comprimés ?', id: 'stopcort', garde: 'D’accord, je lui explique : encore deux jours, et c’est fini.', ok: 'continu|poursui|encore|garde|expliqu|(5|7|cinq|sept) jours' } : null };
    },
    nuit(p, j) {
      if (c0(p, 'crise') === j) return fait(p, 'grave') ? p.rea('Transférée en réanimation à temps : elle respire mieux au bout de deux jours, sans avoir été intubée.', p.c.cause) : p.mort('Arrêt respiratoire dans la nuit, épuisée. La crise grave n’a pas été traitée.', 'grave');
      const err = ['bbl', 'benzo', 'stopcort'].find(i => p.e[i] && p.e[i].j === j);
      if (j < 5 && err) { p.c.crise = j + 1; p.c.cause = err; p.h(j + 1, 'Nouvelle crise grave : ' + { bbl: 'un bêtabloquant a refermé ses bronches.', benzo: 'un sédatif a freiné sa respiration.', stopcort: 'la prednisone avait été arrêtée trop tôt.' }[err], err); return; }
      if (j === 1 && !(fait(p, 'cortico') && fait(p, 'neb'))) { const id = fait(p, 'cortico') ? 'neb' : 'cortico'; p.c.crise = 2; p.c.cause = id; p.h(2, 'Nouvelle crise grave dans la nuit : ' + (id === 'neb' ? 'le bronchodilatateur n’a pas été poursuivi.' : 'le corticoïde n’a pas été poursuivi.'), id); return; }
      if (j === 5 && !fait(p, 'fond')) p.h(5, 'Elle repart avec la Ventoline seule : la prochaine crise grave est une question de temps.', 'fond');
    },
  };

  // ───────────────────────── Chambre 22 : Mme Mathieu ─────────────────────────
  const mathieu = {
    base: 'pneumo-ep', ch: 22, motif: 'Essoufflement brutal après une opération du genou',
    dossier: ['Prothèse du genou gauche il y a 10 jours. Piqûres de Lovenox arrêtées seule il y a 3 jours. Essoufflement brutal dimanche.', 'Angioscanner : embolie pulmonaire des deux côtés, branches lobaires et segmentaires. Ventricule droit non dilaté.', 'Troponine négative, créatinine 68 µmol/L, plaquettes 280 G/L, Hb 11,6 g/dL. 70 kg. Pas de cancer, pas d’antécédent de phlébite.', 'Une seule injection d’énoxaparine à dose efficace aux urgences, dimanche à 20 h. Rien n’est prescrit depuis.'],
    ttt: ['Oxygène 3 L/min aux lunettes', 'Paracétamol si besoin'],
    ordres: [
      { id: 'antico', l: 'Anticoagulation à dose efficace', re: ANTICO + '|' + R.curatif, lim: 1, pts: 4, crit: true, geste: 'pneumo-ep~procedure', pq: 'C’est le traitement. Anticoagulant oral direct d’emblée (apixaban 10 mg deux fois par jour pendant 7 jours, puis 5 mg) ou HBPM à dose efficace.', rep: 'Je le donne tout de suite, l’injection d’hier ne couvre plus.' },
      { id: 'surv', l: 'Surveillance rapprochée', re: SURV, lim: 1, pts: 1.5, pq: 'Une récidive dans les premières heures peut faire chuter la tension.', rep: 'Scope en place, tension toutes les 4 heures.' },
      { id: 'doppler', l: 'Écho-Doppler des jambes', re: '\\b(echo ?dopplers?|dopplers?|echographie (des |veineuse|du )(membres inferieurs|jambes?|mollets?)?)\\b', exam: true, lim: 3, pts: 1, pq: 'Pas indispensable au diagnostic, mais il montre l’étendue du caillot et sert de référence.' },
      { id: 'plaq', l: 'NFS avec plaquettes', re: R.nfs, exam: true, lim: 3, pts: 1.5, pq: 'Héparine après une opération : on surveille les plaquettes (thrombopénie induite) et l’hémoglobine.' },
      { id: 'lever', l: 'Lever et marche précoces', re: R.kine, lim: 3, pts: 1.5, pq: 'Sous anticoagulant efficace et stable, elle doit marcher : l’immobilité entretient les caillots, et son genou a besoin de bouger.', rep: 'Le kiné la lève cet après-midi.' },
      { id: 'ortho', l: 'Prévenir le chirurgien du genou', re: '\\b(ortho\\w*|chirurg\\w*|prothese|cicatrice|genou)\\b', lim: 3, pts: 1.5, pq: 'Prothèse récente et anticoagulant à dose efficace : il faut guetter un hématome avec lui.', rep: 'Le chirurgien passera voir la cicatrice.' },
      { id: 'duree', l: 'Durée : 3 mois', re: '\\b((3|trois|6|six) mois)\\b', libre: true, lim: 5, pts: 2, pq: 'Embolie provoquée par une opération, facteur majeur et passager : 3 mois suffisent en général. On ne laisse pas la durée dans le vague.', rep: 'C’est écrit sur l’ordonnance.' },
      { id: 'educ', l: 'Éducation à l’anticoagulant', re: EDUC, lim: 5, pts: 1.5, pq: 'Elle avait déjà arrêté ses piqûres seule : lui expliquer pourquoi, les saignements, et de ne rien arrêter.', rep: 'Je lui remets la carte et on relit tout ensemble.' },
      { id: 'rdv', l: 'Consultation à 3 mois', re: RDV, de: 2, lim: 5, pts: 1.5, pq: 'Pour décider l’arrêt, et chercher un essoufflement qui persiste (hypertension pulmonaire après embolie).', rep: 'Rendez-vous pris.' },
      { id: 'sortie', l: 'Sortie organisée', re: R.sortie, de: 3, lim: 5, pts: 1.5, si: p => fait(p, 'antico') && !c0(p, 'choc'), pq: 'Stable, sans oxygène, anticoagulant compris : elle peut rentrer.' },
      { id: 'reper', l: 'Thrombolyse et réanimation', re: THROMB + '|' + R.rea + '|\\bnoradrenaline\\b', lim: 5, pts: 3, crit: true, si: p => c0(p, 'choc') === p.auj, pq: 'Embolie avec état de choc : le risque de mourir dans l’heure dépasse celui de saigner. Réanimation et reperfusion, à discuter avec le chirurgien.', rep: 'La réanimation arrive, la thrombolyse est prête.' },
    ],
    examens: [
      { id: 'doppler', l: 'Écho-Doppler des jambes', re: '\\b(echo ?dopplers?|dopplers?|echographie (des |veineuse|du )(membres inferieurs|jambes?|mollets?)?)\\b', d: 120, txt: () => 'Caillot dans la veine poplitée gauche. Rien à droite.' },
      { id: 'plaq', l: 'NFS', re: R.nfs, d: 60, txt: (p, j) => `Hb 11,${[0, 5, 4, 4, 6, 7][j]} g/dL, plaquettes ${[0, 274, 262, 270, 285, 290][j]} G/L.` },
      { id: 'ett', l: 'Échographie cardiaque', re: ECHO, d: 120, txt: (p, j) => c0(p, 'choc') === j ? 'Ventricule droit très dilaté, qui écrase le gauche.' : 'Ventricule droit de taille normale. Pression pulmonaire à peine augmentée.' },
      { id: 'tropo', l: 'Troponine', re: '\\btropo\\w*\\b', d: 60, txt: (p, j) => c0(p, 'choc') === j ? 'Troponine élevée, 210 ng/L.' : 'Troponine négative.' },
      { id: 'ecg', l: 'ECG', re: R.ecg, d: 15, txt: (p, j) => c0(p, 'choc') === j ? 'Tachycardie à 136, bloc de branche droit récent.' : 'Tachycardie sinusale, aspect S1Q3.' },
      { id: 'gds', l: 'Gaz du sang', re: R.gds, d: 30, txt: (p, j) => c0(p, 'choc') === j ? 'PaO₂ 48 mmHg, lactates 5,2 mmol/L.' : 'PaO₂ 68 mmHg, PaCO₂ 32 mmHg sous oxygène.' },
      { id: 'iono', l: 'Ionogramme et créatinine', re: R.iono, d: 90, txt: () => 'K 4,1 mmol/L, créatinine 70 µmol/L.' },
    ],
    erreurs: [
      { id: 'lyse', l: 'Thrombolyse sans état de choc', re: THROMB, pen: 3, si: p => c0(p, 'choc') !== p.auj, pq: 'Tension normale et ventricule droit normal : aucune indication, dix jours après une opération où elle saignerait.', rep: 'Le senior refuse : « Sa tension est bonne, et elle sort du bloc. »' },
      { id: 'dosep', l: 'Anticoagulation à dose préventive seulement', re: R.prev, pen: 2, si: p => !fait(p, 'antico'), pq: 'Une dose préventive ne traite pas une embolie : il faut une dose efficace.' },
      { id: 'stopac', l: 'Anticoagulant arrêté', re: ANTICO, stop: true, pen: 3, si: p => fait(p, 'antico'), pq: 'Le risque de récidive mortelle est maximal les premières semaines.', rep: 'J’arrête l’anticoagulant.' },
      { id: 'ains', l: 'Anti-inflammatoire', re: R.ains, pen: 2, pq: 'Avec un anticoagulant, il multiplie le risque de saignement.' },
      { id: 'filtre', l: 'Filtre cave', re: '\\bfiltre\\b', pen: 1.5, pq: 'Réservé aux personnes qui ne peuvent pas recevoir d’anticoagulant.', rep: 'Le senior demande : « Elle a une contre-indication aux anticoagulants ? »' },
      { id: 'alit', l: 'Repos strict au lit', re: '\\b(repos|alite\\w*|reste\\w* (au lit|couchee?|allongee?))\\b', pen: 1.5, pq: 'Le repos strict n’évite pas l’embolie sous anticoagulant efficace, et il favorise de nouveaux caillots.', rep: 'Je la garde au lit.' },
    ],
    jour(p, j) {
      const ch = c0(p, 'choc') === j, bien = fait(p, 'antico', j - 1);
      return { tr: ch ? 'Elle a fait un malaise en allant aux toilettes. Tension à 7, extrémités froides.' : ['', 'Nuit assise. Toujours essoufflée au moindre mouvement. Pas d’injection ce matin.', bien ? 'Mieux dormi. 95 % avec 1 litre.' : 'Pas de changement.', bien ? 'Oxygène arrêté, 95 %. Elle a mal au genou quand elle le plie.' : 'Toujours essoufflée.', 'Elle fait le tour du couloir avec sa béquille.', 'Elle a relu sa carte et pose des questions.'][j], alerte: ch,
        v: ch ? V(136, 72, 44, 34, 84, 37.2, 14) : bien ? [0, 0, V(94, 122, 74, 20, 95, 37.3), V(84, 124, 76, 18, 95, 37.0), V(78, 126, 76, 16, 96, 36.8), V(74, 126, 76, 16, 97, 36.7)][j] : V(108, 116, 72, 24, 93, 37.5),
        a: { motif: ch ? 'Je me sens partir…' : bien && j >= 3 ? 'Je respire mieux. C’est surtout le genou maintenant.' : 'J’ai encore du mal à respirer, et mal sur le côté.', debut: 'Dimanche matin, d’un coup.', sg_dyspnee: ch ? 'Oui… beaucoup…' : bien && j >= 3 ? 'Seulement si je marche vite.' : 'Dès que je me lève.', localisation: bien && j >= 3 ? 'Presque plus rien sur le côté.' : 'Le côté droit, quand j’inspire.', sg_malaise: ch ? 'Oui, je suis tombée aux toilettes.' : 'Non.', sg_hemorragie: 'Non, pas de saignement.', traitements: bien ? 'On me donne un anticoagulant. Je le prends combien de temps ?' : 'J’avais arrêté les piqûres de Lovenox, j’en avais assez.', com_annonce: 'Ça peut revenir ?', ex_jugulaires: ch ? 'Turgescence jugulaire.' : 'Pas de turgescence jugulaire.' },
        salle: ch ? { jugulaires: true, tirage: 0.8, pale: 0.5, percu: { ex_jugulaires: 'Buste relevé, un gros cordon gonflé se dessine de chaque côté de son cou.' }, constats: { ex_jugulaires: C.turgescence } } : bien && j >= 3 ? { tirage: 0, assise: false, constats: { ex_ac: C.coeurNormal } } : {},
        g: 'motif, sg_dyspnee, ' + (j === 1 ? 'traitements:2=Demande si elle a pris son anticoagulant, ' : 'sg_hemorragie=Cherche un saignement, ') + 'ex_constantes, ' + (ch ? 'ex_jugulaires:3, ' : 'ex_jugulaires, ') + 'ex_ac, ex_mollets:2, com_annonce=Lui explique la suite',
        evt: j === 2 && !ch ? { t: 330, txt: 'Le kiné voudrait lever Mme Mathieu. Avec ses caillots, je lui dis qu’elle reste au lit ?', id: 'alit', garde: 'Bien, le kiné la fait marcher.', ok: 'lever|leve|marche|kine|mobilis|debout' } : null };
    },
    nuit(p, j) {
      if (c0(p, 'choc') === j) return fait(p, 'reper') ? p.rea('Reperfusion en réanimation : la tension remonte en une heure. Elle a saigné du genou, sans gravité.', p.c.cause) : p.mort('Arrêt cardiaque sur une embolie massive. La reperfusion n’a pas été demandée.', 'reper');
      if (p.e.stopac && p.e.stopac.j === j && j < 5) { p.c.choc = j + 1; p.c.cause = 'stopac'; p.h(j + 1, 'Nouvelle embolie, massive : l’anticoagulant avait été arrêté.', 'stopac'); return; }
      if (j === 1 && !fait(p, 'antico')) { p.c.choc = 2; p.c.cause = 'antico'; p.h(2, 'Nouvelle embolie, massive : l’anticoagulation n’avait pas été poursuivie.', 'antico'); return; }
      if (j === 5 && !fait(p, 'duree')) p.h(5, 'Personne n’a fixé la durée du traitement : elle ne sait pas quand l’arrêter.', 'duree');
    },
  };

  // ───────────────────────── Chambre 23 : M. Leclerc ─────────────────────────
  const DRAIN = '\\b(drain\\w*|exsuffl\\w*|pleurocath\\w*|ponction\\w*|pleurostomie|aspiration a l aiguille)\\b', aere = p => fait(p, 'drain');
  const leclerc = {
    base: 'pneumo-pno', ch: 23, motif: 'Douleur brutale du côté gauche',
    dossier: ['Douleur brutale du côté gauche dimanche après-midi, au repos. Première fois. 1,92 m, 68 kg.', 'Radiographie : pneumothorax gauche complet, 3 cm. Pas de déviation du médiastin.', 'Bien toléré aux urgences : 96 %, tension normale. Gardé, la décision est laissée au service.', '10 cigarettes par jour, cannabis le week-end. Pas de traitement, pas d’allergie. Hémostase normale.'],
    ttt: ['Paracétamol 1 g si besoin'],
    ordres: [
      { id: 'drain', l: 'Évacuer l’air : exsufflation ou petit drain', re: '^(?!.*\\b(retir\\w*|retrait|ablation|enlev\\w*|clamp\\w*)\\b).*' + DRAIN, lim: 1, pts: 4, crit: true, pq: 'Grand pneumothorax, avec symptômes : on évacue l’air, à l’aiguille ou par un drain. S’il était petit et bien toléré, on pourrait seulement surveiller.', rep: 'Petit drain posé sous anesthésie locale, relié à une valve. Ça bulle bien.' },
      { id: 'antalg', l: 'Antidouleur', re: '\\b(paracetamol|doliprane|dafalgan|antalgi\\w*|antidouleurs?|perfalgan|nefopam|acupan)\\b|' + R.morph, lim: 1, pts: 1.5, pq: 'S’il a mal, il respire mal et tousse mal. À donner de façon régulière, surtout avec un drain.', rep: 'Je le donne toutes les 6 heures.' },
      { id: 'rx', l: 'Radiographie de contrôle', re: R.rx, exam: true, lim: 2, pts: 2.5, crit: true, si: p => aere(p), pq: 'Elle vérifie que le poumon est revenu à la paroi et que le drain est bien placé.' },
      { id: 'retrait', l: 'Retrait du drain au bon moment', re: '\\b(retrait|retir\\w*|enlev\\w*|ablation|ote[rz]?)\\b', libre: true, de: 3, lim: 4, pts: 2.5, si: p => aere(p), pq: 'Poumon à la paroi et plus de bulles depuis 24 heures : on enlève le drain, puis une radiographie de contrôle.', tot: 'Je regarde le bocal : ça bulle encore quand il tousse. Le senior préfère attendre.', rep: 'Drain retiré, pansement étanche. La radiographie est bonne.' },
      { id: 'tabac', l: 'Aide à l’arrêt du tabac et du cannabis', re: TABAC, libre: true, lim: 5, pts: 2.5, pq: 'C’est le principal facteur de récidive sur lequel il peut agir.', rep: 'Le tabacologue passe demain.' },
      { id: 'avion', l: 'Pas d’avion au début, pas de plongée', re: '\\b(avions?|voler|vols?|voyages?|plongee|bouteilles?|altitude)\\b', libre: true, lim: 5, pts: 2, pq: 'Avion possible seulement une fois le poumon recollé, après un délai de quelques semaines. Plongée avec bouteille contre-indiquée.', rep: 'Il partait en vacances dans dix jours. Il décale.' },
      { id: 'recid', l: 'Expliquer le risque de récidive et quand revenir', re: EDUC + '|\\brecidiv\\w*\\b', lim: 5, pts: 1.5, pq: 'Environ une fois sur trois : toute douleur brutale ou essoufflement doit le ramener aux urgences.', rep: 'Je lui ai donné la feuille de consignes.' },
      { id: 'rdv', l: 'Consultation de pneumologie', re: RDV, de: 2, lim: 5, pts: 1, pq: 'Contrôle clinique et radiographie à distance.', rep: 'Rendez-vous pris.' },
      { id: 'sortie', l: 'Sortie organisée', re: R.sortie, de: 4, lim: 5, pts: 1.5, si: p => fait(p, 'retrait'), pq: 'Drain retiré, radiographie normale : il peut rentrer.' },
      { id: 'urg', l: 'Décompression en urgence', re: DRAIN + '|\\b(decompress\\w*|aiguille|declamp\\w*|deplier|' + 'rea|reanimation)\\b', lim: 5, pts: 3, crit: true, si: p => c0(p, 'comp') === p.auj, pq: 'Tension basse, jugulaires gonflées, plus aucun bruit à gauche : l’air sous pression comprime le cœur. On décomprime tout de suite, sans attendre la radiographie.', rep: 'L’air sort en sifflant. Sa tension remonte déjà.' },
    ],
    extra: [{ id: 'chir', l: 'Symphyse pleurale', re: '\\b(symphyse|talcage|chirurg\\w*|pleurodese|thoracoscopie)\\b', rep: 'Le chirurgien thoracique : « Premier épisode ? On en reparle s’il récidive ou si ça bulle encore dans quelques jours. »' }, { id: 'o2', l: 'Oxygène', re: R.o2, rep: 'Il sature à 96 % sans rien, mais je peux lui en mettre un peu.' }],
    examens: [
      { id: 'rx', l: 'Radiographie de thorax', re: R.rx, d: 45, txt: (p, j) => c0(p, 'comp') === j ? 'Poumon gauche entièrement écrasé, cœur repoussé vers la droite.' : !aere(p) ? 'Pneumothorax gauche de 3 cm, inchangé.' : fait(p, 'drain', j - 1) ? `Poumon gauche revenu à la paroi.${fait(p, 'retrait') ? '' : ' Drain en place.'}` : 'Drain en place. Il reste un décollement de 1 cm au sommet.' },
      { id: 'tdm', l: 'Scanner thoracique', re: '\\b(scanner|tdm)\\b', d: 180, txt: () => 'Petites bulles d’emphysème aux deux sommets. Rien d’autre.' },
      { id: 'ecg', l: 'ECG', re: R.ecg, d: 15, txt: () => 'ECG normal.' },
    ],
    erreurs: [
      { id: 'clamp', l: 'Drain clampé alors qu’il bulle', re: '\\bclamp\\w*\\b', pen: 3, si: p => aere(p) && !fait(p, 'retrait'), pq: 'Un drain qui bulle est la seule sortie de l’air : fermé, le pneumothorax devient compressif. On le garde plus bas que le thorax, jamais clampé.', rep: 'Je mets la pince.' },
      { id: 'vni', l: 'Ventilation en pression positive', re: '\\b(vni|cpap|ppc|ventilation non invasive|bipap)\\b', pen: 3, pq: 'Pousser de l’air sous pression dans un poumon percé aggrave le pneumothorax.', rep: 'Le senior m’arrête : « Tu veux gonfler un pneumothorax ? »' },
      { id: 'tot', l: 'Sortie trop tôt', re: R.sortie, pen: 2, si: p => !fait(p, 'retrait'), pq: 'Le pneumothorax n’était pas réglé.', rep: 'Le senior refuse : « Pas comme ça. »' },
    ],
    jour(p, j) {
      const co = c0(p, 'comp') === j, dr = fait(p, 'drain', j - 1) || (c0(p, 'comp') && c0(p, 'comp') < j), rt = fait(p, 'retrait', j - 1);
      return { tr: co ? 'Il étouffe depuis dix minutes. Lèvres bleues, tension à 7, les veines de son cou sont gonflées.' : rt ? 'Drain retiré hier. Pansement propre, il respire bien.' : dr ? ['', '', 'Le drain bulle quand il tousse. Il a mal au point d’entrée.', 'Plus aucune bulle depuis hier matin.', 'Toujours pas de bulle. Il voudrait qu’on lui enlève ce tuyau.', 'Le drain ne sert plus à rien, il s’impatiente.'][j] : 'Il est sorti fumer cette nuit et il est remonté essoufflé.', alerte: co,
        v: co ? V(138, 74, 46, 38, 81, 36.8, 14) : dr ? V([0, 0, 82, 76, 72, 68][j], 122, 74, 16, 98, 36.7) : V(98, 124, 74, 21, 95, 36.7),
        a: { motif: co ? 'J’étouffe…' : rt ? 'Je ne sens presque plus rien.' : dr ? 'Je respire mieux, mais le drain me fait mal.' : 'J’ai toujours mal à gauche, et je suis un peu essoufflé.', debut: 'Dimanche après-midi, d’un coup, devant mon ordinateur.', sg_dyspnee: co ? 'Oui…' : dr ? 'Non, plus maintenant.' : 'Un peu quand je marche.', localisation: dr && !rt ? 'Là où le tuyau rentre.' : 'À gauche.', com_annonce: j >= 3 ? 'Je pars en avion dans dix jours. Et ça peut revenir ?' : 'Mon poumon va se recoller ?', ex_ap: co ? 'Plus aucun bruit à gauche.' : dr ? 'Murmure vésiculaire normal.' : 'Murmure diminué à gauche.', ex_jugulaires: co ? 'Turgescence jugulaire.' : 'Pas de turgescence jugulaire.' },
        salle: co ? { poumons: { bruit: 'normal', champs: { sommetG: 'aboli', moyenG: 'aboli', baseG: 'aboli' } }, jugulaires: true, tirage: 0.9, percu: { ex_jugulaires: 'Un gros cordon gonflé se dessine de chaque côté de son cou.', ex_inspection: 'Il cherche l’air, ses lèvres sont bleues, la peau se creuse entre ses côtes.' }, constats: { ex_jugulaires: C.turgescence, ex_inspection: Constat.outils.signe({ nom: 'Inspection', attendu: 'Détresse respiratoire : cyanose, tirage.', sujet: INSPECTION, mots: 'cyanos\\w*|tirage|detresse|lutte|polypn\\w*' }) } }
          : dr ? { poumons: { bruit: 'normal' }, percussion: 'Tu percutes : le son est le même des deux côtés. Quand il dit « trente-trois », ça vibre partout.', constats: { ex_ap: K.poumons } } : {},
        g: 'motif, sg_dyspnee, ' + (j === 1 ? 'tabac, ' : 'localisation, ') + 'ex_constantes, ex_ap:2, ex_jugulaires' + (co ? ':3' : '') + ', ex_inspection, com_annonce' + (j >= 3 ? ':2=Répond à ses questions sur l’avion et la récidive' : '=Lui explique la suite'),
        evt: j === 2 && aere(p) && !co ? { t: 300, txt: 'M. Leclerc descend à la radio. Pour le trajet, je clampe le drain ?', id: 'clamp', garde: 'D’accord, je le laisse ouvert, plus bas que lui.', ok: 'ouvert|libre|plus bas|en bas|au lit|roue|ne (le |la )?clamp|(pas|jamais) (le )?clamp' } : null };
    },
    nuit(p, j) {
      if (c0(p, 'comp') === j) return fait(p, 'urg') || fait(p, 'drain') && p.f.drain.j === j ? (p.f.drain = p.f.drain || { j, t: 0 }, p.h(j + 1, 'Décomprimé à temps : un drain est en place, le poumon se recolle.', null)) : p.mort('Arrêt cardiaque : l’air sous pression a comprimé le cœur. Il n’a pas été évacué.', 'urg');
      if (p.e.clamp && p.e.clamp.j === j && j < 5) { p.c.comp = j + 1; p.h(j + 1, 'Pneumothorax compressif : le drain avait été clampé alors qu’il bullait.', 'clamp'); return; }
      if (j === 1 && !aere(p)) { p.c.comp = 2; p.h(2, 'Pneumothorax compressif : l’air n’avait pas été évacué.', 'drain'); return; }
      if (j === 5 && !fait(p, 'tabac')) p.h(5, 'Il allume une cigarette en sortant : personne ne lui a parlé du tabac.', 'tabac');
    },
  };

  // ───────────────────────── Chambre 24 : M. Prévost ─────────────────────────
  const ATYP = '\\b(macrolides?|azithromycine|zithromax|clarithromycine|spiramycine|rovamycine|erythromycine|levofloxacine|tavanic|fluoroquinolones?|quinolones?|moxifloxacine)\\b';
  const prevost = {
    base: 'pneumo-legionellose', ch: 24, motif: 'Pneumonie fébrile avec confusion',
    dossier: ['40 °C depuis trois jours, toux sèche, diarrhée, maux de tête. Un peu confus. Amoxicilline depuis 2 jours, sans effet.', 'Retour de croisière il y a une semaine. Diabète. Un paquet par jour. Trois à quatre verres de vin par jour.', 'Radiographie : pneumonie de la base gauche, début d’atteinte à droite. Na 128 mmol/L, créatinine 148 µmol/L, CPK 1 800 UI/L, ASAT 110, CRP 320 mg/L.', 'Tension remontée de 96 à 108 après 1 litre de sérum salé. Vu par la réanimation à 4 h : « On le reprend s’il s’aggrave. »'],
    ttt: ['Ceftriaxone 1 g par jour', 'Oxygène 4 L/min', 'Sérum salé 1,5 L par jour'],
    ordres: [
      { id: 'atyp', l: 'Antibiotique actif sur la légionelle', re: ATYP, lim: 1, pts: 4, crit: true, pq: 'Voyage, diarrhée, confusion, sodium bas, échec de l’amoxicilline : il faut couvrir la légionelle sans attendre le résultat. Une bêtalactamine n’agit pas sur elle. Lévofloxacine dans les formes graves, azithromycine sinon.', rep: 'Première dose en perfusion maintenant.' },
      { id: 'ag', l: 'Antigène urinaire de légionelle', re: '\\b(antigen\\w*|legionel\\w*|ag urinaires?)\\b', exam: true, lim: 1, pts: 2, crit: true, pq: 'Réponse en quelques heures. Un test négatif n’élimine pas le diagnostic.' },
      { id: 'surv', l: 'Surveillance rapprochée', re: SURV + '|' + R.rea, lim: 1, pts: 1.5, pq: 'Trente-deux respirations par minute à l’arrivée et une tension limite : il peut basculer en quelques heures.', rep: 'Scope en place, constantes toutes les 2 heures. La réanimation a ton numéro.' },
      { id: 'hemoc', l: 'Hémocultures', re: R.hemoc, exam: true, lim: 1, pts: 1, pq: 'Pneumonie hospitalisée et grave : on cherche aussi un pneumocoque.' },
      { id: 'iono', l: 'Contrôle du sodium et de la créatinine', re: R.iono, exam: true, lim: 2, pts: 1.5, pq: 'Sodium à 128, rein touché, CPK élevées : contrôle quotidien au début.' },
      { id: 'ecg', l: 'ECG pour le QT', re: R.ecg, exam: true, lim: 2, pts: 1.5, pq: 'Macrolides et fluoroquinolones allongent le QT.' },
      { id: 'b1', l: 'Vitamine B1 et prévention du sevrage d’alcool', re: '\\b(vitamine b ?1|thiamine|b1|sevrage (alcool\\w*|de l alcool|ethylique)|delirium|cushman|oxazepam|seresta|alcool\\w*)\\b', lim: 2, pts: 2, crit: true, pq: 'Il boit tous les jours et ne boit plus depuis son arrivée : le sevrage commence entre le premier et le troisième jour.', rep: 'Vitamine B1 donnée, je surveille les tremblements et j’hydrate bien.' },
      { id: 'prev', l: 'Anticoagulation préventive', re: R.prev + '|' + R.hbpm, lim: 2, pts: 1, pq: 'Infection grave et alitement.', rep: 'Injection à midi.' },
      { id: 'stopbeta', l: 'Arrêt de la ceftriaxone', re: '\\b(ceftriaxone|rocephine|c3g|betalactamines?|beta lactamines?|cephalosporine\\w*)\\b', stop: true, de: 2, lim: 4, pts: 1.5, si: p => fait(p, 'ag') && fait(p, 'atyp'), pq: 'Légionelle prouvée : la ceftriaxone ne sert plus à rien.', tot: 'Le senior : « Attends le résultat de l’antigène avant d’arrêter. »', rep: 'Ceftriaxone arrêtée.' },
      { id: 'do', l: 'Déclaration obligatoire à l’ARS', re: '\\b(declar\\w*|ars|maladie a declaration|signal\\w*|enquete)\\b', de: 1, lim: 3, pts: 2.5, pq: 'Maladie à déclaration obligatoire, sans délai : l’ARS cherche la source (ici le jacuzzi du bateau) et d’autres malades.', rep: 'L’ARS a rappelé : ils contactent la compagnie de croisière.' },
      { id: 'duree', l: 'Durée totale du traitement', re: '\\b((8|10|14|15|21|dix|quatorze|quinze|vingt et un) jours|(2|3|deux|trois) semaines)\\b', libre: true, lim: 5, pts: 1.5, pq: 'Plus long qu’une pneumonie banale : 8 à 14 jours, jusqu’à 21 dans les formes graves.', rep: 'La date de fin est notée.' },
      { id: 'tabac', l: 'Aide à l’arrêt du tabac', re: '\\b(tabac\\w*|nicotin\\w*|varenicline|champix|patchs?|fumer|cigarettes?)\\b', libre: true, lim: 5, pts: 1, pq: 'Le tabac favorise la légionellose.', rep: 'Patch posé.' },
      { id: 'sortie', l: 'Sortie organisée', re: R.sortie, de: 5, lim: 5, pts: 1, si: p => fait(p, 'atyp') && !c0(p, 'sdra') && !c0(p, 'dt'), pq: 'Sans fièvre, sans oxygène, traitement par la bouche : il peut rentrer, avec une radiographie de contrôle à distance.' },
      { id: 'reatr', l: 'Appel de la réanimation', re: R.rea + '|\\b(intub\\w*|oxygene (a )?haut debit|optiflow|oxygenotherapie a haut debit)\\b', lim: 5, pts: 3, crit: true, si: p => c0(p, 'sdra') === p.auj, pq: 'Atteinte des deux poumons, 84 % sous 10 litres : il doit être ventilé.', rep: 'La réanimation monte le chercher.' },
      { id: 'dt', l: 'Traitement du delirium tremens', re: R.benzo + '|' + R.rea, lim: 5, pts: 3, crit: true, si: p => c0(p, 'dt') === p.auj, pq: 'Agitation, sueurs, tremblements, hallucinations : benzodiazépine, vitamine B1, hydratation, surveillance continue.', rep: 'Première dose de diazépam. Il se calme un peu.' },
    ],
    extra: [{ id: 'cort', l: 'Corticoïde', re: CORT, rep: 'Le senior : « L’hydrocortisone se discute dans les pneumonies graves, en réanimation. Pas chez lui pour l’instant. »' }],
    examens: [
      { id: 'ag', l: 'Antigènes urinaires', re: '\\b(antigen\\w*|legionel\\w*|ag urinaires?)\\b', d: 150, txt: () => 'Antigène de légionelle positif. Antigène de pneumocoque négatif.' },
      { id: 'hemoc', l: 'Hémocultures', re: R.hemoc, d: 1440, txt: () => 'Stériles à 24 heures.' },
      { id: 'iono', l: 'Ionogramme, créatinine, CPK', re: R.iono, d: 90, txt: (p, j) => fait(p, 'atyp') ? `Na ${[0, 129, 131, 134, 136, 138][j]} mmol/L, créatinine ${[0, 142, 126, 108, 96, 90][j]} µmol/L, CPK ${[0, 1700, 1100, 600, 280, 160][j]} UI/L.` : `Na ${[0, 127, 125, 125, 125, 125][j]} mmol/L, créatinine ${[0, 152, 186, 200, 200, 200][j]} µmol/L, CPK 2 400 UI/L.` },
      { id: 'ecg', l: 'ECG', re: R.ecg, d: 15, txt: () => 'Tachycardie sinusale. QT corrigé 430 ms : normal.' },
      { id: 'crp', l: 'CRP', re: R.crp, d: 90, txt: (p, j) => `CRP ${fait(p, 'atyp') ? [0, 310, 240, 130, 60, 30][j] : [0, 320, 380, 400, 400, 400][j]} mg/L.` },
      { id: 'rx', l: 'Radiographie de thorax', re: R.rx, d: 60, txt: (p, j) => c0(p, 'sdra') === j ? 'Opacités étendues des deux poumons.' : 'Pneumonie de la base gauche, début d’atteinte à droite. La radiographie guérit après le malade.' },
      { id: 'gds', l: 'Gaz du sang', re: R.gds, d: 30, txt: (p, j) => c0(p, 'sdra') === j ? 'PaO₂ 50 mmHg sous 10 litres, lactates 4,1 mmol/L.' : 'PaO₂ 68 mmHg sous oxygène, PaCO₂ 33 mmHg, lactates 1,6 mmol/L.' },
    ],
    erreurs: [
      { id: 'contention', l: 'Contention', re: '\\b(attach\\w*|contention\\w*|sangl\\w*)\\b', pen: 2, pq: 'Attacher aggrave l’agitation et peut tuer. On cherche d’abord la cause : manque d’oxygène, fièvre, sevrage, globe urinaire.', rep: 'Je lui mets les attaches aux poignets.' },
      { id: 'neuro', l: 'Neuroleptique avec un QT à risque', re: '\\b(haloperidol|haldol|tiapride\\w*|tiapridal|loxapine|loxapac|risperidone|risperdal|cyamemazine|tercian|neuroleptiques?|hydroxyzine|atarax)\\b', pen: 2, pq: 'Avec un macrolide ou une fluoroquinolone, il allonge encore le QT ; et il abaisse le seuil de convulsion d’un sevrage alcoolique.' },
      { id: 'isol', l: 'Isolement inutile', re: '\\b(isolement|isoler|ffp2)\\b', pen: 1, pq: 'La légionelle s’attrape par l’eau pulvérisée, pas d’une personne à l’autre.', rep: 'Je veux bien, mais ça ne se transmet pas entre personnes, si ?' },
      { id: 'furo', l: 'Diurétique', re: R.furo, pen: 2, pq: 'Rein déjà touché, tension limite et sodium bas : un diurétique aggrave tout.' },
      { id: 'ains', l: 'Anti-inflammatoire', re: R.ains, pen: 2, pq: 'Dans une pneumonie, un AINS favorise les complications ; ici le rein souffre déjà.' },
      { id: 'tot', l: 'Sortie trop tôt', re: R.sortie, pen: 2, si: (p, j) => j < 4, pq: 'Une pneumonie grave se surveille plusieurs jours.', rep: 'Le senior refuse.' },
    ],
    jour(p, j) {
      const sd = c0(p, 'sdra') === j, dt = c0(p, 'dt') === j, mieux = fait(p, 'atyp', j - 1), clair = mieux && j >= 3 && !dt;
      return { tr: sd ? 'Il respire à 38. 84 % sous 10 litres. Il ne répond presque plus.' : dt ? 'Il voit des rats sur les murs. Il tremble, il est trempé de sueur, il a arraché sa perfusion.' : ['', 'Monté à 5 h. 39,8 °C, il se croit encore sur le bateau. Diarrhée deux fois.', mieux ? 'Toujours fébrile, un peu moins essoufflé. Il a mal dormi, il a les mains qui tremblent un peu.' : 'Pas mieux, il monte à 40.', '37,9 °C ce matin. Il sait où il est, il a réclamé un café.', 'Plus de fièvre. Oxygène à 1 litre.', 'Oxygène arrêté. Il a marché avec sa femme.'][j], alerte: sd || dt,
        v: sd ? V(134, 84, 50, 38, 84, 40.2, 12) : dt ? V(128, 166, 96, 28, 92, 38.9, 13) : mieux ? [0, 0, V(100, 116, 66, 24, 94, 38.7, 14), V(88, 124, 72, 20, 95, 37.9), V(80, 128, 74, 18, 96, 37.2), V(76, 130, 76, 16, 95, 36.9)][j] : V(112, 108, 62, 28, 92, 39.8, 14),
        a: { motif: sd ? 'Mmh…' : dt ? 'Enlevez-moi ces bêtes !' : clair ? 'Je reviens de loin, on dirait. Je suis épuisé.' : 'J’ai chaud… on arrive bientôt au port ?', debut: 'Trois ou quatre jours avant de venir.', sg_dyspnee: clair ? 'Ça va mieux.' : 'Je manque d’air.', sg_digestif: clair ? 'C’est fini.' : 'J’ai la diarrhée.', voyage_contage: 'On rentrait d’une croisière. Le jacuzzi tous les jours !', alcool: 'Trois, quatre verres par jour. Du vin.', sg_toux: 'Une toux sèche.', com_annonce: 'Ça vient du bateau ? Ma femme y était aussi…', ex_glasgow: sd ? 'Glasgow 12.' : clair ? 'Glasgow 15.' : 'Glasgow 14, désorienté.' },
        salle: sd ? { somnolent: 0.6, poumons: { bruit: 'crepitants', champs: { baseG: ['tubaire', 'crepitants'] } }, tirage: 0.9, percu: { ex_glasgow: 'Il ouvre les yeux quand tu l’appelles fort, dit des mots sans suite, et serre ta main quand tu le demandes.' }, constats: { ex_ap: K.crepitants, ex_glasgow: Constat.outils.glasgow(12, 'Glasgow 12 (Y3 V3 M6).', 'Yeux à la voix 3, mots sans suite 3, obéit 6 : 12.', 'somnolent|confus|coma') } }
          : dt ? { percu: { ex_glasgow: 'Il ouvre les yeux quand tu l’appelles, parle en phrases mais délire, et serre ta main quand tu insistes.' }, constats: { ex_glasgow: Constat.outils.glasgow(13, 'Glasgow 13 (Y3 V4 M6).', 'Yeux à la voix 3, confus 4, obéit 6 : 13.', 'agite|confus|delire') } }
          : clair ? { tirage: 0, percu: { ex_glasgow: 'Il a les yeux ouverts, connaît la date et l’endroit, et serre ta main.' }, constats: { ex_glasgow: C.glasgow15 } } : {},
        g: 'motif, sg_dyspnee, ' + (j === 1 ? 'voyage_contage:2, alcool:2, ' : 'sg_digestif, ') + 'ex_constantes, ex_ap:2, ex_glasgow, com_annonce=Lui explique la suite',
        evt: j === 2 && !sd && !dt ? { t: 450, txt: 'M. Prévost est agité ce soir, il tire sur sa perfusion. Je l’attache pour la nuit ?', id: 'contention', ok: 'b1|sevrage|oxazepam|seresta|satur|spo2|glyc|globe|bladder|rassur|epouse|femme|lumiere|cause|stop' } : null };
    },
    nuit(p, j) {
      if (c0(p, 'sdra') === j) return fait(p, 'reatr') || fait(p, 'surv') && p.f.surv.j === j ? p.rea('Intubé en réanimation, sous lévofloxacine : il s’en sortira après deux semaines.', 'atyp') : p.mort('Détresse respiratoire dans la nuit : la légionelle n’a pas été traitée et la réanimation pas appelée.', 'reatr');
      if (c0(p, 'dt') === j) return fait(p, 'dt') ? p.h(j + 1, 'Le sevrage est maîtrisé : il dort enfin.', null) : p.rea('Convulsions pendant le sevrage : transféré en réanimation.', 'b1');
      if (j === 1 && !fait(p, 'atyp')) { p.c.sdra = 2; p.h(2, 'Les deux poumons sont atteints : aucun antibiotique n’agissait sur la légionelle.', 'atyp'); return; }
      if (j === 2 && !fait(p, 'b1')) { p.c.dt = 3; p.h(3, 'Delirium tremens : il buvait tous les jours, personne n’avait prévu le sevrage.', 'b1'); return; }
      if (j === 3 && !fait(p, 'do')) p.h(4, 'Deux autres passagers du bateau sont hospitalisés : l’ARS n’avait pas été prévenue.', 'do');
    },
  };

  // ───────────────────────── Chambre 25 : M. Diallo ─────────────────────────
  const QUADRI = '\\b(quadritherapie|antituberculeu\\w*|anti tuberculeu\\w*|rifampicine|rimifon|isoniazide|ethambutol|pyrazinamide|rifater|rifinah|hrze|rhze)\\b', BK = '\\b(crachats?|ecbc|bk|baar|expectoration\\w*|mycobacteri\\w*|tubages?|genexpert)\\b';
  const diallo = {
    base: 'pneumo-tuberculose', ch: 25, motif: 'Toux depuis deux mois, amaigrissement',
    dossier: ['Toux depuis deux mois, un crachat sanglant, sueurs la nuit, 6 kilos perdus. 38,2 °C le soir.', 'Radiographie : caverne de 3 cm au sommet du poumon droit, avec des infiltrats.', 'Arrivé de Guinée il y a un an. Vit en foyer, quatre par chambre. Pas d’antécédent connu, pas d’allergie. 58 kg.', 'Monté cette nuit dans la première chambre libre. Aucun prélèvement, aucune consigne particulière.'],
    ttt: ['Paracétamol si besoin'],
    ordres: [
      { id: 'isol', l: 'Isolement respiratoire', re: '^(?!.*\\b(lev\\w*|arret\\w*|stop\\w*|fin|sortir)\\b).*\\b(isol\\w*|ffp ?2|precautions? (air|respiratoires?|complementaires?)|chambre (seule|individuelle)|masques?|porte fermee)\\b', libre: true, lim: 1, pts: 3.5, crit: true, pq: 'Dès la suspicion, sans attendre les crachats : chambre seule, porte fermée, FFP2 pour tous ceux qui entrent, masque pour lui s’il sort.', rep: 'Porte fermée, affiche posée, masques FFP2 à l’entrée.' },
      { id: 'bk', l: 'Recherche de tuberculose dans les crachats, 3 jours', re: BK, exam: true, lim: 1, pts: 3, crit: true, pq: 'Examen direct, PCR avec recherche de résistance à la rifampicine, et cultures. À faire avant le premier comprimé.' },
      { id: 'quadri', l: 'Quadrithérapie antituberculeuse', re: QUADRI, lim: 3, pts: 4, crit: true, pq: 'Isoniazide, rifampicine, éthambutol et pyrazinamide pendant 2 mois, puis isoniazide et rifampicine pendant 4 mois. Une seule prise, à jeun.', rep: 'Les quatre à jeun demain matin. Je le préviens que ses urines seront orange.' },
      { id: 'vih', l: 'Test VIH', re: '\\b(vih|hiv|serologies?)\\b', exam: true, lim: 2, pts: 1.5, pq: 'Systématique devant une tuberculose, avec son accord. Avec les hépatites B et C.' },
      { id: 'foie', l: 'Bilan hépatique avant traitement', re: '\\b(bilan (hepatique|pre ?therapeutique)|transaminases|asat|alat|hepatique)\\b', exam: true, lim: 2, pts: 1.5, pq: 'Trois des quatre médicaments sont toxiques pour le foie : il faut un point de départ.' },
      { id: 'yeux', l: 'Examen des yeux', re: '\\b(ophtalm\\w*|fond d oeil|vision|visuel\\w*|champ visuel|couleurs)\\b', lim: 4, pts: 1.5, pq: 'L’éthambutol peut abîmer le nerf optique : acuité et vision des couleurs au départ.', rep: 'L’ophtalmologue passe avec son matériel, en FFP2.' },
      { id: 'b6', l: 'Vitamine B6', re: '\\b(vitamine b ?6|pyridoxine|b6)\\b', lim: 4, pts: 1, pq: 'Il est dénutri : elle évite la neuropathie de l’isoniazide.', rep: 'Ajoutée.' },
      { id: 'do', l: 'Déclaration obligatoire à l’ARS', re: '\\b(declar\\w*|ars|maladie a declaration|signal\\w*)\\b', lim: 3, pts: 2, pq: 'La tuberculose se déclare dès qu’elle est traitée ou prouvée.', rep: 'Formulaire envoyé.' },
      { id: 'clat', l: 'Dépistage de l’entourage par le CLAT', re: '\\b(clat|entourage|contacts?|foyer|enquete|cas contacts?|colocataires?|depist\\w*)\\b', lim: 4, pts: 2, pq: 'Quatre par chambre et deux mois de toux : le centre de lutte antituberculeuse cherche les personnes contaminées.', rep: 'Le CLAT se rend au foyer jeudi.' },
      { id: 'obs', l: 'Durée et observance du traitement', re: EDUC + '|\\b(observance|(6|six) mois|interprete)\\b', lim: 5, pts: 1.5, pq: 'Six mois sans s’arrêter : une prise irrégulière crée des résistances. Avec un interprète si besoin.', rep: 'Il a tout reformulé. Il a surtout peur de perdre son lit au foyer.' },
      { id: 'social', l: 'Assistante sociale', re: '\\b(social\\w*|assistante?|droits|couverture|ame\\b|100|ald|logement|hebergement)\\b', lim: 5, pts: 1, pq: 'Prise en charge à 100 %, logement pendant l’isolement et après.', rep: 'Elle passe demain.' },
      { id: 'hemo', l: 'Traitement de l’hémoptysie grave', re: '\\b(tranexamique|exacyl|embolis\\w*|angio ?(scanner|tdm)|terlipressine|glypressine|cote droit)\\b|' + R.rea, lim: 5, pts: 3, crit: true, si: p => c0(p, 'hemo') === p.auj, pq: 'Le danger est l’asphyxie : couché sur le côté qui saigne, oxygène, réanimation, angioscanner puis embolisation des artères bronchiques.', rep: 'Je le couche sur le côté droit. La réanimation et le radiologue arrivent.' },
    ],
    examens: [
      { id: 'bk', l: 'Crachats : examen direct et PCR', re: BK, d: 300, txt: () => 'Examen direct : bacilles très nombreux (+++). PCR positive pour Mycobacterium tuberculosis, pas de résistance à la rifampicine. Cultures en cours.' },
      { id: 'vih', l: 'Sérologies VIH et hépatites', re: '\\b(vih|hiv|serologies?)\\b', d: 240, txt: () => 'VIH négatif. Hépatite B : protégé. Hépatite C négative.' },
      { id: 'foie', l: 'Bilan hépatique', re: '\\b(bilan (hepatique|pre ?therapeutique)|transaminases|asat|alat|hepatique)\\b', d: 120, txt: (p, j) => fait(p, 'quadri', j - 1) ? 'ASAT 44, ALAT 48 UI/L : à peine au-dessus de la normale. Bilirubine normale.' : 'ASAT 24, ALAT 22 UI/L. Bilirubine normale.' },
      { id: 'iono', l: 'Ionogramme et créatinine', re: R.iono, d: 90, txt: () => 'K 4,0 mmol/L, créatinine 64 µmol/L.' },
      { id: 'nfs', l: 'NFS', re: R.nfs, d: 60, txt: (p, j) => c0(p, 'hemo') === j ? 'Hb 10,2 g/dL, plaquettes 340 G/L.' : 'Hb 12,1 g/dL, lymphocytes 0,9 G/L, plaquettes 350 G/L.' },
      { id: 'tdm', l: 'Scanner thoracique', re: '\\b(scanner|tdm)\\b', d: 180, txt: () => 'Caverne du sommet droit, micronodules en « arbre en bourgeon ».' },
    ],
    erreurs: [
      { id: 'leve', l: 'Isolement levé trop tôt', re: '\\b(isol\\w*|ffp ?2|masques?|precautions?)\\b', stop: true, pen: 2.5, pq: 'Crachats très positifs : l’isolement dure au moins 14 jours sous traitement efficace, puis se discute.', rep: 'Je rouvre la porte.' },
      { id: 'leve', l: 'Isolement levé trop tôt', re: '\\b(lever?|levee|leves|fin|ouvr\\w*)\\b.*\\b(isol\\w*|precautions?|porte)\\b', pen: 2.5, pq: 'Crachats très positifs : l’isolement dure au moins 14 jours sous traitement efficace, puis se discute.', rep: 'Je rouvre la porte.' },
      { id: 'fq', l: 'Antibiotique d’essai', re: ATYP + '|' + R.atb, pen: 1.5, pq: 'Une fluoroquinolone améliore un temps une tuberculose, retarde le diagnostic et crée des résistances. Aucun de ces antibiotiques n’est le bon ici.' },
      { id: 'stopq', l: 'Antituberculeux arrêtés', re: QUADRI, stop: true, pen: 3, si: p => fait(p, 'quadri'), pq: 'Des urines orange sont normales sous rifampicine. Arrêter ou alterner crée des résistances.', rep: 'Je ne lui donne plus ses comprimés.' },
      { id: 'cort', l: 'Corticoïde', re: CORT, pen: 1.5, pq: 'Pas d’indication dans une tuberculose du poumon seule : il diminue les défenses.' },
      { id: 'tot', l: 'Sortie trop tôt', re: R.sortie, pen: 2, pq: 'Contagieux, il retournerait dans une chambre de quatre.', rep: 'Le senior refuse : « Il dort où, ce soir ? »' },
    ],
    jour(p, j) {
      const he = c0(p, 'hemo') === j, q = fait(p, 'quadri', j - 1);
      return { tr: he ? 'Il a craché un grand verre de sang rouge il y a vingt minutes, et ça continue.' : ['', 'Arrivé cette nuit. Il tousse beaucoup, il a changé deux fois de t-shirt.', fait(p, 'isol') ? 'Il trouve le temps long, seul, porte fermée. 38,3 °C hier soir.' : 'Il a passé la soirée dans le couloir avec les autres patients.', 'Il a mangé la moitié de son plateau.', q ? 'Il a pris ses comprimés. Il est inquiet pour ses urines.' : 'Toujours fébrile le soir, des filets de sang dans les crachats.', q ? 'Pas de fièvre hier soir, pour la première fois.' : 'Il maigrit encore.'][j], alerte: he,
        v: he ? V(122, 104, 64, 30, 88, 37.8) : V(q && j === 5 ? 78 : 90, 118, 72, 18, 96, q ? [0, 38.2, 38.1, 38.0, 37.8, 37.3][j] : 38.2),
        a: { motif: he ? 'Du sang… beaucoup…' : 'Je tousse toujours. Je suis fatigué.', debut: 'Depuis deux mois.', sg_toux: he ? 'Ça continue !' : 'Oui, je crache. Un peu de sang, une fois.', sg_sueurs: q && j === 5 ? 'Moins cette nuit.' : 'Je me réveille trempé.', sg_aeg: 'J’ai perdu 6 kilos.', voyage_contage: 'On est quatre dans la chambre, au foyer. Un ami toussait beaucoup l’an dernier.', sg_urinaires: j >= 4 && q ? 'Elles sont orange !' : 'Non, rien.', com_annonce: j < 4 ? 'Pourquoi vous portez tous ce masque ? C’est grave ?' : 'Six mois de médicaments ? Je dois le dire aux autres ?' },
        salle: he ? { tirage: 0.6, pale: 0.4 } : {},
        g: 'motif, sg_toux, ' + (j <= 2 ? 'sg_sueurs, sg_aeg, voyage_contage:2=Cherche qui il a pu contaminer, ' : '') + 'ex_constantes, ex_ap:2, ' + (j === 1 ? 'ex_ganglions, ' : '') + 'com_annonce:2=Lui explique la maladie et l’isolement',
        evt: j === 4 && fait(p, 'quadri', 3) && !he ? { t: 210, txt: 'M. Diallo a les urines orange. Il a très peur et ne veut plus de ses comprimés. Je les arrête ?', id: 'stopq', garde: 'Je lui explique que c’est normal, et il les prend devant moi.', ok: 'normal|rifampicine|continu|poursui|expliqu|rassur|garde' } : null };
    },
    nuit(p, j) {
      if (c0(p, 'hemo') === j) return fait(p, 'hemo') ? p.rea('Embolisation dans l’heure : le saignement s’arrête. Il commence son traitement en réanimation.', 'quadri') : p.mort('Asphyxie : l’hémoptysie n’a pas été prise en charge.', 'hemo');
      if (j === 1 && !fait(p, 'isol')) p.h(2, 'Pas d’isolement la première nuit : deux soignants et trois patients du couloir devront être dépistés.', 'isol');
      if (p.e.leve && p.e.leve.j === j && j < 5) p.h(j + 1, 'Isolement levé alors qu’il était très contagieux : tout l’étage doit être dépisté.', 'leve');
      if (j === 3 && !fait(p, 'quadri')) { p.c.hemo = 4; p.h(4, 'Hémoptysie abondante : la tuberculose, non traitée, a atteint une artère.', 'quadri'); }
      if (j === 5) p.fin = fait(p, 'quadri') ? 'Reste en isolement dans le service, au moins 14 jours de traitement.' : 'Reste dans le service, sans traitement.';
    },
  };

  // ───────────────────────── Chambre 26 : M. Noël ─────────────────────────
  const FIBRO = '\\b(fibro\\w*|bronchoscopie|endoscopie( bronchique)?|biops\\w*|ponction (du |de l )?(ganglion|adenopathie))\\b', IRM = '\\b(irm|(scanner|tdm|imagerie) (cerebra\\w*|du cerveau|cranien\\w*))\\b';
  const noel = {
    base: 'pneumo-cancer', ch: 26, motif: 'Crachats de sang, amaigrissement',
    dossier: ['Filets de sang dans les crachats depuis trois semaines, 7 kilos perdus en trois mois, douleur de l’épaule droite.', '45 paquets-années, fume toujours. Ancien couvreur, a découpé des plaques d’amiante-ciment. BPCO légère. Un frère mort d’un cancer du poumon.', 'Radiographie : opacité de 4 cm au sommet droit, aux contours irréguliers.', 'Hospitalisé pour le bilan. Créatinine 80 µmol/L, hémostase normale, Hb 12,2 g/dL. Vit avec sa femme, une fille.'],
    ttt: ['Tiotropium inhalé, une fois par jour', 'Paracétamol si besoin'],
    ordres: [
      { id: 'tdm', l: 'Scanner du thorax et de l’abdomen, injecté', re: '^(?!.*(cerebr\\w*|cranien\\w*|tep)).*\\b(scanner|tdm|tap)\\b', exam: true, lim: 1, pts: 2.5, crit: true, pq: 'Premier examen : il décrit la tumeur, les ganglions, le foie et les surrénales, et guide les biopsies.' },
      { id: 'fibro', l: 'Fibroscopie avec biopsies', re: FIBRO, exam: true, lim: 2, pts: 3.5, crit: true, pq: 'Pas de traitement sans preuve : il faut un prélèvement, assez gros pour l’analyse moléculaire.' },
      { id: 'antalg', l: 'Antidouleur adapté', re: '\\b(antalgi\\w*|antidouleurs?|palier|doliprane|paracetamol)\\b|' + R.morph, lim: 2, pts: 2, pq: 'Son épaule le réveille la nuit. On le soulage dès maintenant, avec un opioïde si besoin, sans attendre le diagnostic.', rep: 'Je le donne à heures fixes, avec un laxatif si on passe à la morphine.' },
      { id: 'irm', l: 'Imagerie du cerveau', re: IRM, exam: true, lim: 3, pts: 3, crit: true, pq: 'Le cerveau est un site fréquent de métastases, souvent silencieuses au début. L’IRM fait partie du bilan.' },
      { id: 'dexa', l: 'Corticoïde pour l’œdème cérébral', re: CORT, lim: 4, pts: 2, crit: true, si: p => fait(p, 'irm') && !c0(p, 'crise'), pq: 'La métastase est entourée d’œdème : le corticoïde le diminue et évite une complication.', rep: 'Première dose ce midi, avec surveillance de la glycémie.' },
      { id: 'tep', l: 'TEP-scanner', re: '\\b(tep\\w*|pet ?scan\\w*|petscan|scintigraphie)\\b', exam: true, lim: 4, pts: 1.5, pq: 'Il cherche d’autres localisations, dont les os, et précise le stade.' },
      { id: 'efr', l: 'EFR', re: '\\b(efr|spirometrie|explorations? fonctionnelles?|vems|dlco)\\b', exam: true, lim: 4, pts: 1, pq: 'BPCO et traitement lourd en vue : il faut connaître son souffle.' },
      { id: 'annonce', l: 'Consultation d’annonce', re: '\\b(annonce\\w*|dispositif d annonce|psycholog\\w*|personne de confiance|infirmiere d annonce)\\b', lim: 5, pts: 2, pq: 'Un temps prévu, au calme, avec la personne qu’il choisit, puis l’infirmier·e d’annonce et un soutien psychologique.', rep: 'Je réserve le bureau et je serai avec toi. Il veut que sa femme soit là.' },
      { id: 'rcp', l: 'Réunion de concertation pluridisciplinaire', re: '\\b(rcp|concertation|oncolog\\w*|staff)\\b', lim: 5, pts: 2.5, crit: true, pq: 'La décision de traitement se prend en réunion, avec l’histologie et le bilan complet.', rep: 'Son dossier est inscrit pour la réunion de vendredi.' },
      { id: 'mol', l: 'Recherche de mutations et PD-L1', re: '\\b(molecul\\w*|mutations?|egfr|alk|pd ?l1|biomarqueurs?|genetique)\\b', lim: 5, pts: 1.5, pq: 'Le traitement d’un cancer bronchique étendu en dépend.', rep: 'La demande part avec les biopsies.' },
      { id: 'amiante', l: 'Déclaration en maladie professionnelle', re: '\\b(maladie professionnelle|amiante|fiva|certificat (medical )?initial|declaration)\\b', lim: 5, pts: 1.5, pq: 'Le médecin rédige le certificat initial, le patient déclare. Il a droit à une indemnisation (FIVA).', rep: 'L’assistante sociale prépare le dossier avec lui.' },
      { id: 'tabac', l: 'Aide à l’arrêt du tabac', re: TABAC, libre: true, lim: 5, pts: 1, pq: 'Même maintenant : les traitements marchent mieux et sont mieux supportés.', rep: 'Patch posé. Il a l’air soulagé qu’on lui en parle sans reproche.' },
      { id: 'nutri', l: 'Prise en charge de la dénutrition', re: '\\b(dietetici\\w*|nutrition\\w*|denutri\\w*|complements?|cno|albumine)\\b', lim: 5, pts: 1, pq: '7 kilos en trois mois : la dénutrition se traite dès le début.', rep: 'La diététicienne passe demain.' },
      { id: 'sortie', l: 'Sortie organisée', re: R.sortie, de: 4, lim: 5, pts: 1, si: p => fait(p, 'fibro') && fait(p, 'irm') && !c0(p, 'crise'), pq: 'Bilan fait, douleur calmée, rendez-vous pris : il attend la réunion chez lui.' },
      { id: 'crise', l: 'Traitement de la crise convulsive', re: R.benzo + '|\\b(clonazepam|rivotril|levetiracetam|keppra|anti ?epileptiques?)\\b|' + IRM + '|' + R.rea + '|' + CORT, lim: 5, pts: 3, crit: true, si: p => c0(p, 'crise') === p.auj, pq: 'Première crise chez un patient suspect de cancer : protéger, benzodiazépine si elle dure, imagerie du cerveau, corticoïde et antiépileptique.', rep: 'Il est sur le côté, sous oxygène. Je prépare tout, le scanner nous attend.' },
    ],
    examens: [
      { id: 'tdm', l: 'Scanner thorax, abdomen', re: '^(?!.*(cerebr\\w*|cranien\\w*|tep)).*\\b(scanner|tdm|tap)\\b', d: 150, txt: () => 'Masse de 45 mm au sommet droit, irrégulière. Ganglions du médiastin et au-dessus de la clavicule droite. Foie et surrénales normaux.' },
      { id: 'fibro', l: 'Fibroscopie bronchique', re: FIBRO, d: 240, txt: () => 'Bourgeon dans la bronche du lobe supérieur droit. Six biopsies, peu de saignement. Résultat de l’anatomopathologie dans deux jours.' },
      { id: 'anapath', l: 'Résultat des biopsies', re: '\\b(anapath\\w*|anatomo\\w*|histolog\\w*)\\b', d: 30, txt: (p, j) => fait(p, 'fibro', j - 2) ? 'Adénocarcinome bronchique. Analyse moléculaire en cours.' : fait(p, 'fibro') ? 'Pas encore prêt.' : 'Le laboratoire n’a reçu aucun prélèvement.' },
      { id: 'irm', l: 'Imagerie du cerveau', re: IRM, d: 240, txt: () => 'Une lésion de 18 mm dans le lobe frontal gauche, qui prend le contraste, entourée d’œdème. Pas d’hémorragie.' },
      { id: 'tep', l: 'TEP-scanner', re: '\\b(tep\\w*|pet ?scan\\w*|petscan|scintigraphie)\\b', d: 480, txt: () => 'Fixation de la masse, des ganglions du médiastin et sus-claviculaires. Pas d’atteinte des os.' },
      { id: 'efr', l: 'EFR', re: '\\b(efr|spirometrie|explorations? fonctionnelles?|vems|dlco)\\b', d: 120, txt: () => 'Trouble obstructif léger, VEMS 76 % de la théorique.' },
      { id: 'iono', l: 'Ionogramme, calcium et créatinine', re: R.iono + '|\\bcalc(emie|ium)\\b', d: 90, txt: () => 'Na 138, calcium 2,38 mmol/L corrigé, créatinine 80 µmol/L.' },
    ],
    auto(p, j) { return fait(p, 'fibro', 5) && p.f.fibro.j + 2 === j ? [{ id: 'anapath', l: 'Résultat des biopsies' }] : []; },
    erreurs: [
      { id: 'secret', l: 'Secret médical rompu', re: '\\b(dis|dire|donne\\w*|annonc\\w*|explique\\w*|passe\\w*)\\b.*\\b(sa fille|a la fille|sa famille|a la famille)\\b', pen: 2.5, si: (p, j) => j <= 3, pq: 'Le patient d’abord : rien à la famille sans son accord, même par gentillesse, encore moins au téléphone.', rep: 'Je lui ai donné les résultats du scanner. Elle pleure.' },
      { id: 'chimio', l: 'Traitement du cancer sans preuve', re: '\\b(chimio\\w*|radiotherapie|immunotherapie|lobectomie|operer)\\b', pen: 2.5, si: p => !fait(p, 'rcp'), pq: 'Ni histologie, ni réunion : aucun traitement ne peut commencer.', rep: 'Le senior : « Tu traites quoi, exactement ? »' },
      { id: 'antico', l: 'Anticoagulant à dose efficace', re: R.curatif, pen: 2, pq: 'Il crache du sang et doit avoir des biopsies : pas d’anticoagulant sans raison.' },
    ],
    jour(p, j) {
      const cr = c0(p, 'crise') === j, su = !cr && c0(p, 'crise') && c0(p, 'crise') < j, dou = !fait(p, 'antalg', j - 1);
      return { tr: cr ? 'Il vient de convulser, deux minutes, tout le corps. Il s’est mordu la langue. Il se réveille doucement.' : su ? 'Pas de nouvelle crise. Il est fatigué, sa femme est là.' : ['', 'Entré hier soir. Il a mal à l’épaule, il n’a pas dormi. Des filets de sang ce matin.', dou ? 'Encore une nuit blanche à cause de l’épaule.' : 'Il a enfin dormi. Il ne parle pas beaucoup.', fait(p, 'irm') ? 'Il a lu « lobe frontal » sur un papier et n’a rien demandé.' : 'Un peu mal à la tête ce matin.', 'Il demande si on a les résultats.', 'Sa femme est là. Ils attendent de savoir la suite.'][j], alerte: cr,
        v: cr ? V(112, 158, 92, 22, 92, 37.3, 13) : V(84, 134, 80, 18, 95, 36.9),
        a: { motif: cr ? 'Qu’est-ce… qui s’est passé ?' : dou ? 'L’épaule me réveille toutes les nuits. Et je crache toujours un peu de sang.' : 'Ça va. Je préfère savoir ce que j’ai.', debut: 'Trois semaines pour le sang, un mois pour l’épaule.', sg_toux: 'Des filets, le matin.', localisation: 'L’épaule droite.', intensite: dou ? '7 sur 10 la nuit.' : '2 sur 10, ça me change.', sg_aeg: '7 kilos en trois mois.', sg_cephalees: j >= 3 && !fait(p, 'dexa', j - 1) ? 'Oui, un peu, surtout le matin.' : 'Non.', sg_neuro: cr ? 'Je ne me souviens de rien.' : 'Non.', profession: 'Couvreur, trente ans. On découpait l’amiante à la scie, sans masque.', com_annonce: j < 4 ? 'Vous pensez à un cancer ? Dites-le-moi franchement.' : 'C’est un cancer, alors. Et maintenant ?' },
        salle: cr ? { somnolent: 0.4, pale: 0.3, percu: { ex_glasgow: 'Il ouvre les yeux quand tu l’appelles, se trompe de jour, et serre ta main.' } } : {},
        g: 'motif, ' + (cr ? 'sg_neuro=Demande ce dont il se souvient, ' : 'intensite=Évalue sa douleur, ') + (j === 1 ? 'tabac, profession:2, ' : 'sg_cephalees, ') + 'ex_constantes, ' + (j === 1 ? 'ex_ganglions:2, ex_inspection, ex_ap, ' : cr ? 'ex_neuro:3, ' : 'ex_neuro, ') + 'com_annonce:' + (j >= 4 ? '3=Annonce avec des mots simples et répond à ses questions' : '2=Répond franchement, sans affirmer avant la preuve'),
        evt: j === 2 ? { t: 270, txt: 'La fille de M. Noël est au téléphone, très inquiète. Je lui donne les résultats du scanner ?', id: 'secret', ok: 'accord|secret|lui d abord|demande.*(pere|patient|noel)|stop' } : null };
    },
    nuit(p, j) {
      if (c0(p, 'crise') === j) return fait(p, 'crise') ? p.h(j + 1, 'Crise contrôlée. L’imagerie montre une métastase du cerveau : corticoïde et antiépileptique en route.', null) : p.rea('Les crises se répètent dans la nuit : transféré en réanimation.', p.c.cause);
      if (j === 3 && !(fait(p, 'irm') && fait(p, 'dexa'))) { p.c.crise = 4; p.c.cause = fait(p, 'irm') ? 'dexa' : 'irm'; p.h(4, 'Crise convulsive : ' + (fait(p, 'irm') ? 'l’œdème autour de la métastase n’avait pas été traité.' : 'une métastase du cerveau, que personne n’avait cherchée.'), p.c.cause); return; }
      if (j === 5 && !fait(p, 'fibro')) p.h(5, 'La semaine se termine sans biopsie : aucun traitement ne peut commencer.', 'fibro');
    },
  };

  return { nom: 'Pneumologie', ic: '🫁', etage: '2', loc: 'pneumologie', patients: { robert, mathieu, leclerc, prevost, diallo, noel }, sources: [
    ['Crise d’asthme et traitement de fond', 'GINA 2026 ; SPLF 2021'], ['Embolie pulmonaire', 'ESC 2019'], ['Pneumothorax spontané primaire', 'SPLF, SFMU, SRLF, SFAR, SFCTCV 2023'], ['Pneumonie aiguë communautaire', 'SPILF et SPLF 2025'], ['Légionellose, antibiotiques', 'Afssaps et SPILF 2011'], ['Tuberculose', 'travaux SPILF et SPLF présentés en 2025 et 2026'], ['Hémoptysie, cancer bronchique', 'Collège des enseignants de pneumologie (CEP)'],
  ] };
})();
