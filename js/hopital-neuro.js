// Hôpital vivant : le service de neurologie. Même format que js/hopital-cas.js (lire son en-tête) ; libre et evt.garde : voir js/hopital-cardio.js.
// En plus : jour().proche = le proche du cas de base (speaker) est dans la chambre et répond à la place du patient.
HOPITAL.neuro = (() => {
  const { glasgow } = Constat.outils, { V, fait, c0, K, R, NORMAL } = HOPITAL.outils, C = Constat;
  const EDUC = '\\b(education\\w*|eduquer|informer?|information|conseils?|expliquer?|consignes?)\\b', TABAC = '\\b(tabac\\w*|nicotin\\w*|sevrage|varenicline|champix|patchs?|fumer|cigarettes?)\\b';
  const RDV = '((consult\\w*|rdv|rendez vous|suivi|revoir|revue?).*(neuro\\w*|medecin|semaines?|mois|jours))', SURV = '\\b(scop\\w*|monitor\\w*|soins (continus|intensifs)|usinv|surveillance (continue|rapprochee|neurologique)|surveill\\w* .*(sat\\w*|tension|constantes|glasgow|conscience|neuro\\w*|nihss)|nihss|glasgow)\\b';
  const DEGLU = '\\b(deglut\\w*|fausses? routes?|a jeun|rien par la bouche|sonde (naso ?)?gastrique|sng)\\b|test .*(eau|avaler)', CV = '\\b(capacite vitale|cv|spirometr\\w*|efr|fonction respiratoire|peak ?flow)\\b', IG = '\\b(immunoglobulines?|ig ?iv|igiv|tegeline|privigen|clairyg|echanges? plasmatiques?|plasmaphereses?)\\b';
  const CORT = '\\b(cortic\\w*|cortisone|prednison\\w*|prednisolone|solupred|cortancyl|solumedrol|methylprednisolone|dexamethasone|hydrocortisone)\\b', SMR = '\\b(smr|ssr|reeducation|centre de reeducation|readaptation)\\b';
  const ANTICO = '^(?!.*(preventi(f|fs|ve|ves)|prophyla\\w*|4 ?000|0 4\\b|40 ?mg)).*\\b(anticoag\\w*|hbpm|heparin\\w*|enoxaparin\\w*|lovenox|avk|warfarine|aod|apixaban|eliquis|rivaroxaban|xarelto|dabigatran|edoxaban)\\b';
  const SANSARRET = '^(?!(je |j )?(arret|stop|suspen)).*';
  const REA = R.rea + '|\\b(intub\\w*|ventilation|vni)\\b', NLEP = '\\b(haloperidol|haldol|tiapride\\w*|tiapridal|loxapine|loxapac|risperidone|risperdal|cyamemazine|tercian|neuroleptiques?|olanzapine|zyprexa)\\b';
  const glas = glasgow;

  // ───────────────────────── Chambre 11 : M. Roussel ─────────────────────────
  const roussel = {
    base: 'neuro-avc', ch: 11, motif: 'Suite d’un AVC, artère rouverte hier',
    dossier: ['Dimanche à 9 h 15 : ne parle plus, bras et jambe droits paralysés. Artère cérébrale moyenne gauche bouchée. Thrombolyse à 10 h 50, puis thrombectomie : artère rouverte à 12 h 20.', 'Fibrillation atriale connue. Avait arrêté seul son Eliquis il y a deux mois : ses gencives saignaient.', 'Hypertension, cholestérol, diabète sous régime. Créatinine 92 µmol/L, plaquettes 210 G/L. 78 kg.', 'Autonome avant. Marié, sa femme est là tous les jours. Aucune imagerie depuis le geste.'],
    ttt: ['Bisoprolol 2,5 mg par jour', 'Atorvastatine 40 mg par jour', 'Sérum salé 1 L par jour'],
    ordres: [
      { id: 'tdm', l: 'Imagerie de contrôle à 24 heures', re: '\\b(scanner|tdm|irm|imagerie)\\b', exam: true, lim: 1, pts: 3, crit: true, pq: 'Après une thrombolyse, on cherche un saignement à 24 heures, avant tout médicament qui fluidifie le sang.' },
      { id: 'deglut', l: 'À jeun jusqu’au test de déglutition', re: DEGLU, libre: true, lim: 1, pts: 3, crit: true, pq: 'La moitié des AVC font des fausses routes, souvent sans tousser. Rien par la bouche, médicaments compris, avant le test.', rep: 'Rien par la bouche. Je fais le test à midi avec l’orthophoniste.' },
      { id: 'surv', l: 'Surveillance neurologique et de la tension', re: SURV + '|\\b(tension|pression arterielle|ta)\\b.*\\b(180|surveill\\w*|control\\w*|toutes)\\b', lim: 1, pts: 1.5, pq: 'Après thrombolyse : tension sous 180/105, NIHSS répété, scope.', rep: 'Tension et examen toutes les heures aujourd’hui.' },
      { id: 'gly', l: 'Glycémie et température', re: '\\b(glycemi\\w*|dextro|temperature|fievre|insuline)\\b', lim: 1, pts: 1, pq: 'Une glycémie haute et la fièvre aggravent les lésions du cerveau.', rep: 'Toutes les 4 heures.' },
      { id: 'prev', l: 'Prévention de la phlébite', re: R.prev + '|\\b(compression pneumatique|cpi)\\b', lim: 2, pts: 1.5, pq: 'Jambe paralysée et alitement : compression pneumatique d’abord, HBPM à dose préventive une fois l’imagerie de contrôle rassurante.', rep: 'Les bottes de compression sont en place.' },
      { id: 'kine', l: 'Kinésithérapie et installation', re: R.kine + '|\\b(installation|escarres?|positionnement|ergo\\w*)\\b', lim: 2, pts: 2, pq: 'Mobiliser tôt, soutenir l’épaule droite, prévenir les escarres. Le cerveau récupère surtout les premières semaines.', rep: 'Le kiné vient deux fois par jour. Son bras est soutenu.' },
      { id: 'ortho', l: 'Orthophonie', re: '\\b(orthophon\\w*|aphasie|langage)\\b', lim: 3, pts: 1.5, pq: 'L’aphasie se rééduque dès les premiers jours.', rep: 'Première séance cet après-midi. Elle lui laisse un tableau d’images.' },
      { id: 'aod', l: 'Reprise de l’anticoagulant au bon moment', re: ANTICO, de: 2, lim: 5, pts: 3.5, crit: true, si: p => fait(p, 'tdm') && !c0(p, 'hemo'), pq: 'La fibrillation est la cause de l’AVC. Anticoagulant oral direct dans les premiers jours, quand l’imagerie ne montre pas de saignement ; le délai se décide avec le neurologue selon la taille de l’AVC.', rep: 'Apixaban 5 mg ce soir. Je lui ferai une fiche avec des images.' },
      { id: 'ssr', l: 'Demande de rééducation (SMR neurologique)', re: SMR, lim: 5, pts: 1.5, pq: 'À demander tôt : les délais sont longs et la récupération n’attend pas.', rep: 'Le dossier est parti.' },
      { id: 'info', l: 'Informer et soutenir son épouse', re: EDUC + '|\\b(epouse|femme|famille|psycholog\\w*|aidante?)\\b', lim: 5, pts: 1.5, pq: 'Expliquer l’aphasie, l’importance de ne plus arrêter l’anticoagulant, et guetter une dépression.', rep: 'On s’est assis avec elle. Elle avait besoin de parler.' },
      { id: 'sauve', l: 'Saignement du cerveau : imagerie, antidote, neurochirurgien', re: '\\b(neurochir\\w*|antidote|ppsb|reversion|andexanet|scanner|tdm|irm|imagerie)\\b|' + R.rea, lim: 5, pts: 3, crit: true, si: p => c0(p, 'hemo') === p.auj, pq: 'Aggravation brutale sous anticoagulant : saignement jusqu’à preuve du contraire. Imagerie immédiate, arrêt et antidote, avis neurochirurgical.', rep: 'Le brancard est là, le neurochirurgien est prévenu.' },
      { id: 'atbinh', l: 'Traiter la pneumopathie d’inhalation', re: R.atb, lim: 5, pts: 2.5, crit: true, si: p => c0(p, 'inhal') && c0(p, 'inhal') <= p.auj, pq: 'Fièvre et foyer à droite après une fausse route : amoxicilline et acide clavulanique, à jeun, kinésithérapie.', rep: 'Première perfusion en cours.' },
    ],
    extra: [{ id: 'aas', l: 'Aspirine en attendant l’anticoagulant', re: '\\b(aspirine|kardegic|aspegic)\\b', si: p => fait(p, 'tdm') && p.auj > 1, rep: 'Le neurologue est d’accord, en attendant l’anticoagulant.' }],
    examens: [
      { id: 'tdm', l: 'Imagerie du cerveau', re: '\\b(scanner|tdm|irm|imagerie)\\b', d: 90, txt: (p, j) => c0(p, 'hemo') === j ? 'Hématome de 5 cm dans la zone de l’AVC, avec effet de masse.' : 'AVC de taille moyenne dans le territoire sylvien gauche. Pas de saignement. Artère ouverte.' },
      { id: 'ecg', l: 'ECG', re: R.ecg, d: 15, txt: () => 'Fibrillation atriale, 82 par minute.' },
      { id: 'iono', l: 'Ionogramme et créatinine', re: R.iono, d: 90, txt: () => 'Na 139, K 4,0 mmol/L, créatinine 90 µmol/L.' },
      { id: 'rx', l: 'Radiographie de thorax', re: R.rx, d: 60, txt: p => c0(p, 'inhal') ? 'Foyer de la base droite.' : 'Pas de foyer.' },
      { id: 'crp', l: 'CRP', re: R.crp, d: 90, txt: p => c0(p, 'inhal') ? 'CRP 148 mg/L.' : 'CRP 8 mg/L.' },
    ],
    erreurs: [
      { id: 'repas', l: 'Repas avant le test de déglutition', re: '^(?!.*\\b(test|apres|sauf)\\b).*\\b(manger|repas|yaourt|boire|alimentation|plateau)\\b', pen: 3, si: p => !fait(p, 'deglut'), pq: 'Sans test, chaque bouchée peut finir dans les poumons.', rep: 'D’accord, sa femme lui donne le yaourt.' },
      { id: 'tot', l: 'Anticoagulant avant l’imagerie de contrôle', re: ANTICO, pen: 3, si: (p, j) => j === 1 || !fait(p, 'tdm'), pq: 'Aucun antithrombotique dans les 24 heures d’une thrombolyse, ni avant d’avoir vérifié à l’imagerie que la zone abîmée ne saigne pas.', rep: 'Le comprimé est donné.' },
      { id: 'aagr', l: 'Antiagrégant avant l’imagerie de contrôle', re: '\\b(aspirine|kardegic|aspegic|clopidogrel|plavix)\\b', pen: 2, si: (p, j) => j === 1, pq: 'Aucun antithrombotique dans les 24 heures d’une thrombolyse, ni avant l’imagerie de contrôle.', rep: 'Le senior m’arrête : « Tu as vu l’imagerie de contrôle ? »' },
      { id: 'hta', l: 'Tension trop baissée', re: '\\b(nicardipine|loxen|urapidil|eupressyl|labetalol|trandate|antihypertenseurs?|amlodipine|ramipril)\\b', pen: 1.5, si: (p, j) => j <= 2, pq: 'Sa tension est sous 180/105 : la faire baisser prive de sang la zone encore fragile.' },
      { id: 'sonde', l: 'Sonde urinaire sans raison', re: '\\bsonde (urinaire|vesicale|a demeure)\\b', pen: 1, pq: 'Elle amène des infections et retarde le lever. Seulement en cas de globe.', rep: 'Il urine bien au pistolet, tu es sûr·e ?' },
      { id: 'sortie', l: 'Retour à domicile', re: R.sortie, pen: 2, pq: 'Hémiplégie et aphasie récentes : il a besoin d’une rééducation, pas d’un retour simple.', rep: 'Le senior refuse.' },
    ],
    jour(p, j) {
      const he = c0(p, 'hemo') === j, inh = c0(p, 'inhal') && c0(p, 'inhal') <= j && !fait(p, 'atbinh', j - 1);
      return { proche: true, tr: he ? 'À 6 h il répondait encore. Maintenant il n’ouvre les yeux que si on le pince. Il a vomi.' : inh ? '38,9 °C cette nuit. Il est encombré, il tousse en mangeant.' : ['', 'Nuit calme après la thrombectomie. Il cherche ses mots, le bras droit ne bouge pas. Il a faim.', 'Il a serré ma main gauche et souri. La droite ne bouge toujours pas.', 'Il a dit « café ». Sa femme a pleuré.', 'La jambe droite bouge un peu quand il s’énerve.', 'Il s’assied au bord du lit avec le kiné.'][j], alerte: !!(he || inh),
        v: he ? V(58, 208, 108, 12, 93, 37.4, 8) : inh ? V(106, 148, 84, 26, 91, 38.9, 14) : V(82, [0, 164, 156, 148, 142, 138][j], 86, 16, 96, 36.9, 14),
        a: { q_repas: j === 1 ? 'Je lui ai donné un peu d’eau hier soir. Il a toussé. Là, il a faim.' : fait(p, 'deglut') ? 'Il mange ce que l’orthophoniste a permis.' : 'Oui, mais il tousse en mangeant.', q_marche: j < 5 ? 'Non, la jambe droite ne le porte pas.' : 'Il tient assis, c’est déjà beaucoup.', q_vue: 'Il ne remarque pas ce qui est à sa droite.', sg_sommeil: 'Il a dormi par petits bouts.', irradiation: 'Il ne montre rien. Il n’a pas l’air d’avoir mal.', sg_fievre: inh ? 'Oui, il est brûlant.' : 'Non, il n’est pas chaud.', sg_toux: inh || (j === 1) ? 'Oui, quand il avale.' : 'Non.', sg_aeg: 'Il est épuisé au bout d’un quart d’heure.', sg_digestif: 'Rien de particulier.', sg_nausees: he ? 'Il a vomi cette nuit.' : 'Non.', motif: he ? 'Il ne se réveille plus ! Il allait mieux hier !' : inh ? 'Il a de la fièvre, et il tousse dès qu’il avale.' : 'Il comprend un peu mieux, je crois. Mais les mots ne sortent pas.', debut: 'C’était dimanche, à 9 h 15, au petit-déjeuner.', sg_neuro: 'Son bras droit ne bouge pas, et il ne trouve pas ses mots.', sg_gorge: j === 1 ? 'Je lui ai donné un peu d’eau hier soir. Il a toussé.' : 'Il avale doucement.', sg_cephalees: he ? 'Il se tenait la tête cette nuit.' : 'Il n’a pas l’air.', traitements: 'Son Eliquis, il l’avait arrêté tout seul, il y a deux mois. Je ne le savais pas.', com_annonce: j < 3 ? 'Est-ce qu’il va reparler ?' : 'Il pourra rentrer à la maison ?', ex_glasgow: he ? 'Glasgow 8.' : 'Glasgow 14.' },
        salle: he ? { somnolent: 0.95, percu: { ex_glasgow: 'Il n’ouvre les yeux que si tu lui pinces le trapèze. Il gémit. Sa main gauche se retire sans chercher la tienne.' }, constats: { ex_glasgow: glas(8, 'Glasgow 8 (Y2 V2 M4).', 'Yeux à la douleur 2, gémit 2, retrait 4 : 8.', 'coma|somnolent|inconscient') } } : inh ? { poumons: { bruit: 'normal', champs: { baseD: 'crepitants' } } } : {},
        g: 'motif, ' + (j === 1 ? 'sg_gorge:2=Demande s’il a mangé ou bu, traitements:2, ' : 'sg_gorge, ') + 'ex_constantes, ex_ac, ' + (he ? 'ex_glasgow:3, ' : 'ex_glasgow, ') + 'ex_neuro:2, com_annonce:2=Explique la situation à son épouse',
        evt: j === 1 ? { t: 200, txt: 'La femme de M. Roussel a apporté un yaourt, il a très faim. Je le laisse manger ?', id: 'repas', ok: 'test|deglut|jeun|orthophon|stop' } : null };
    },
    nuit(p, j) {
      if (c0(p, 'hemo') === j) return fait(p, 'sauve') ? p.rea('Saignement du cerveau pris en charge en urgence. Il part en réanimation, l’avenir est incertain.', 'tot') : p.mort('Saignement massif du cerveau sous anticoagulant.', 'tot');
      if (c0(p, 'inhal') && c0(p, 'inhal') < j && !fait(p, 'atbinh')) return p.rea('Pneumopathie non traitée : transféré en réanimation, intubé.', p.e.repas ? 'repas' : 'deglut');
      if (c0(p, 'inhal') === j && fait(p, 'atbinh')) p.h(j + 1, 'La pneumopathie recule sous antibiotique.', null);
      if (p.e.tot && p.e.tot.j === j && j < 5) { p.c.hemo = j + 1; p.h(j + 1, 'Saignement dans la zone de l’AVC : l’anticoagulant a été repris avant l’imagerie de contrôle.', 'tot'); return; }
      if (j === 1 && !fait(p, 'deglut') && !c0(p, 'inhal')) { p.c.inhal = 2; p.h(2, 'Pneumopathie : il a mangé sans test de déglutition.', p.e.repas ? 'repas' : 'deglut'); }
      if (j === 5) { p.fin = 'Reste dans le service en attendant la rééducation.'; if (!fait(p, 'aod')) p.h(5, 'La semaine se termine sans anticoagulant : la cause de son AVC n’est pas traitée.', 'aod'); }
    },
  };

  // ───────────────────────── Chambre 12 : M. Saïdi ─────────────────────────
  const saidi = {
    base: 'neuro-gbs', ch: 12, motif: 'Faiblesse des jambes qui monte',
    dossier: ['Fourmillements des pieds puis faiblesse qui monte depuis quatre jours. Diarrhée il y a trois semaines. Ne marche plus seul depuis dimanche.', 'Ponction lombaire : protéines 1,4 g/L, 3 cellules. IRM de la moelle normale.', 'Capacité vitale à l’arrivée : 2,6 L, 58 % de la normale. Tension 142/88, pouls 96.', 'Créatinine 70 µmol/L, pas d’allergie, 76 kg. Monté à 4 h, aucun traitement commencé.'],
    ttt: ['Paracétamol si besoin'],
    ordres: [
      { id: 'ig', l: 'Immunoglobulines IV ou échanges plasmatiques', re: IG, lim: 1, pts: 4, crit: true, pq: 'Il ne marche plus : traitement sans attendre. Immunoglobulines 0,4 g/kg par jour pendant 5 jours, ou échanges plasmatiques. Aussi efficaces l’un que l’autre, on ne les associe pas.', rep: 'La première perfusion est en route, 30 g sur la journée.' },
      { id: 'cv', l: 'Capacité vitale plusieurs fois par jour', re: CV, exam: true, lim: 1, pts: 3, crit: true, pq: 'L’essoufflement et la saturation préviennent trop tard. C’est la capacité vitale qui annonce l’arrêt respiratoire.' },
      { id: 'surv', l: 'Scope, avis de la réanimation', re: SURV + '|' + R.rea, lim: 1, pts: 2, pq: 'Les nerfs du cœur et des vaisseaux peuvent être touchés : tension et pouls changent sans prévenir.', rep: 'Scope en place. La réanimation est passée le voir.' },
      { id: 'deglut', l: 'Test de déglutition', re: DEGLU, libre: true, lim: 1, pts: 1.5, pq: 'Son visage est touché et il avale mal : risque de fausse route.', rep: 'Rien par la bouche jusqu’au test.' },
      { id: 'prev', l: 'Anticoagulation préventive', re: R.prev + '|' + R.hbpm, lim: 1, pts: 2, pq: 'Jambes paralysées : le risque d’embolie est élevé, à couvrir jusqu’à la reprise de la marche.', rep: 'Injection à midi.' },
      { id: 'antalg', l: 'Traiter les douleurs', re: '\\b(gabapentine|neurontin|pregabaline|lyrica|antalgi\\w*|antidouleurs?|douleurs?|paracetamol)\\b', lim: 3, pts: 1.5, pq: 'Les douleurs du dos et des jambes sont fréquentes et sous-estimées. La gabapentine les calme sans freiner la respiration.', rep: 'Gabapentine ce soir. Il n’osait pas se plaindre.' },
      { id: 'kine', l: 'Kinésithérapie, prévention des escarres', re: R.kine + '|\\b(escarres?|matelas)\\b', lim: 3, pts: 1.5, pq: 'Mobilisation douce, respiration, prévention des raideurs et des escarres.', rep: 'Le kiné passe matin et soir.' },
      { id: 'yeux', l: 'Protection des yeux', re: '\\b(larmes?|yeux|oeil|cornee|occlusion|collyre|ophtalm\\w*)\\b', lim: 3, pts: 1, pq: 'Visage paralysé des deux côtés : les paupières ferment mal, la cornée s’abîme.', rep: 'Larmes artificielles, et je ferme ses paupières la nuit.' },
      { id: 'enmg', l: 'ENMG', re: '\\b(enmg|emg|electromyo\\w*|electroneuro\\w*)\\b', exam: true, lim: 4, pts: 1, pq: 'Il confirme et précise la forme. Il ne doit pas retarder le traitement.' },
      { id: 'info', l: 'Expliquer l’évolution, soutien', re: EDUC + '|\\b(pronostic|psycholog\\w*|rassurer|famille|soutien)\\b', lim: 4, pts: 1.5, pq: 'Aggravation jusqu’à 4 semaines, plateau, puis récupération lente. La plupart remarchent. Il doit le savoir : il a peur de rester paralysé.', rep: 'Je lui ai mis une sonnette qu’il peut actionner avec le coude.' },
      { id: 'smr', l: 'Demande de rééducation', re: SMR, lim: 5, pts: 1.5, pq: 'La récupération prend des mois.', rep: 'Le dossier est envoyé.' },
      { id: 'intub', l: 'Appel de la réanimation pour ventilation', re: REA, lim: 5, pts: 3, crit: true, si: p => c0(p, 'resp') === p.auj, pq: 'Capacité vitale effondrée, toux inefficace : on l’intube avant l’épuisement, pas après.', rep: 'La réanimation arrive avec tout le matériel.' },
    ],
    examens: [
      { id: 'cv', l: 'Capacité vitale', re: CV, d: 10, txt: (p, j) => c0(p, 'resp') === j ? 'Capacité vitale 0,9 L, 20 % de la normale.' : fait(p, 'ig') ? `Capacité vitale ${['', '2,4', '2,2', '2,4', '2,8', '3,2'][j]} L, ${[0, 54, 50, 54, 63, 72][j]} % de la normale.` : `Capacité vitale ${['', '2,4', '1,7', '1,2', '1', '1'][j]} L, ${[0, 54, 38, 27, 22, 22][j]} % de la normale.` },
      { id: 'gds', l: 'Gaz du sang', re: R.gds, d: 30, txt: (p, j) => c0(p, 'resp') === j ? 'pH 7,28, PaCO₂ 62 mmHg, PaO₂ 58 mmHg.' : 'pH 7,42, PaCO₂ 38 mmHg, PaO₂ 88 mmHg.' },
      { id: 'enmg', l: 'ENMG', re: '\\b(enmg|emg|electromyo\\w*|electroneuro\\w*)\\b', d: 240, txt: () => 'Conduction très ralentie dans tous les nerfs, blocs de conduction : la gaine des nerfs est atteinte.' },
      { id: 'iono', l: 'Ionogramme et créatinine', re: R.iono, d: 90, txt: () => 'Na 136, K 4,0 mmol/L, créatinine 72 µmol/L.' },
      { id: 'ecg', l: 'ECG', re: R.ecg, d: 15, txt: () => 'Tachycardie sinusale, pas de trouble de conduction.' },
    ],
    erreurs: [
      { id: 'cort', l: 'Corticoïde', re: CORT, pen: 2.5, pq: 'Inefficace dans cette maladie, et il peut retarder la récupération.', rep: 'Le senior : « Les corticoïdes ? Relis les essais. »' },
      { id: 'sedat', l: 'Sédatif ou morphinique', re: R.benzo + '|' + R.morph, pen: 3, pq: 'Ses muscles respiratoires sont à la limite : un sédatif peut suffire à l’arrêter.' },
      { id: 'hta', l: 'Antihypertenseur sur une tension instable', re: '\\b(nicardipine|loxen|urapidil|eupressyl|labetalol|antihypertenseurs?|amlodipine|ramipril|bisoprolol|betabloqu\\w*)\\b', pen: 2.5, pq: 'La tension varie d’une minute à l’autre : un antihypertenseur peut provoquer un effondrement. On surveille, on cherche une douleur ou un globe.', rep: 'Je lui passe le Loxen.' },
      { id: 'sortie', l: 'Sortie trop tôt', re: R.sortie, pen: 2, pq: 'Il peut encore s’aggraver pendant plusieurs semaines.', rep: 'Le senior refuse.' },
    ],
    jour(p, j) {
      const re = c0(p, 'resp') === j, bien = fait(p, 'ig', j - 1), col = c0(p, 'collapsus') === j;
      return { tr: re ? 'Il ne finit plus ses mots. Il n’arrive plus à tousser. La saturation baisse depuis 5 h.' : col ? 'Sa tension est tombée à 7 cette nuit, une heure après le Loxen. Remontée avec du remplissage.' : ['', 'Monté à 4 h. Il ne tient plus debout. Il dit qu’il s’étouffe un peu en buvant.', bien ? 'Pas pire qu’hier. Il a eu mal au dos toute la nuit.' : 'Il ne lève plus les bras jusqu’à la tête. Voix faible.', 'Il plie un peu les genoux. Tension à 17 puis à 11, sans raison.', 'Il a tenu un verre à deux mains.', 'Il s’est assis dans le fauteuil dix minutes.'][j], alerte: re || col,
        v: re ? V(128, 172, 98, 36, 88, 37.1) : col ? V(118, 92, 54, 22, 95, 36.9) : V([0, 98, 94, 90, 84, 80][j], [0, 144, 148, 138, 134, 130][j], 84, bien ? 18 : 23, 96, 36.9),
        a: { q_repas: bien && j >= 3 ? 'Oui, doucement, ça passe mieux.' : 'Un peu d’eau. J’ai failli m’étouffer.', q_marche: bien && j >= 5 ? 'Pas encore. Mais je tiens assis.' : 'Non. Mes jambes ne me portent plus.', q_vue: 'Oui, mais mes yeux piquent, ils ferment mal.', sg_sommeil: 'Mal. J’ai peur de m’arrêter de respirer.', sg_toux: 'J’essaie, mais je n’ai pas de force.', sg_aeg: 'Je suis épuisé.', irradiation: 'Le dos et les cuisses.', motif: re ? 'Peux… pas… respirer…' : bien && j >= 4 ? 'Ça revient ! J’ai bougé les orteils ce matin.' : 'Je ne tiens plus debout, et mes bras deviennent lourds.', debut: 'Jeudi, des fourmis dans les pieds.', sg_dyspnee: re ? '…' : bien && j >= 3 ? 'Ça va mieux.' : 'Je suis court quand je parle longtemps.', sg_gorge: bien && j >= 3 ? 'J’avale mieux.' : 'Je m’étouffe un peu en buvant.', sg_digestif: 'Une grosse diarrhée, il y a trois semaines.', localisation: fait(p, 'antalg', j - 1) ? 'J’ai moins mal au dos.' : 'Le bas du dos, et les cuisses. Ça me réveille.', sg_neuro: 'Les jambes ne répondent plus. Les mains fourmillent.', com_annonce: 'Je vais rester paralysé ? J’ai deux enfants…' },
        salle: re ? { tirage: 0.7, pale: 0.4 } : {},
        g: 'motif, sg_dyspnee:2, sg_gorge, ' + (j === 1 ? 'sg_digestif, ' : 'localisation=Cherche une douleur, ') + 'ex_constantes, ex_neuro:2, ex_ap=Teste sa toux, com_annonce:2=Lui explique l’évolution',
        evt: j === 3 && !re ? { t: 280, txt: 'M. Saïdi a 18 de tension, il avait 12 il y a dix minutes. Je lui passe du Loxen ?', id: 'hta', ok: 'surveill|repren|recontrol|attend|douleur|globe|scope|stop' } : null };
    },
    nuit(p, j) {
      if (c0(p, 'resp') === j) return fait(p, 'intub') ? p.rea('Intubé à temps en réanimation. Il récupérera, plus lentement.', p.c.cause) : p.mort('Arrêt respiratoire dans la nuit : la réanimation n’a pas été appelée.', 'intub');
      if (p.e.sedat && p.e.sedat.j === j && j < 5) { p.c.resp = j + 1; p.c.cause = 'sedat'; p.h(j + 1, 'Détresse respiratoire : un sédatif sur des muscles déjà faibles.', 'sedat'); return; }
      if (p.e.hta && p.e.hta.j === j && j < 5) { p.c.collapsus = j + 1; p.h(j + 1, 'Chute de tension à 7 : l’antihypertenseur sur une tension instable.', 'hta'); }
      if (j === 1 && !fait(p, 'ig') && !fait(p, 'cv')) { p.c.resp = 2; p.c.cause = 'ig'; p.h(2, 'Détresse respiratoire : ni traitement, ni mesure de sa capacité vitale.', 'ig'); return; }
      if (j === 2 && !fait(p, 'ig')) { p.c.resp = 3; p.c.cause = 'ig'; p.h(3, 'Détresse respiratoire : les immunoglobulines n’ont pas été commencées.', 'ig'); return; }
      if (j === 3 && !fait(p, 'prev')) p.h(4, 'Phlébite de la jambe droite : aucune prévention depuis lundi.', 'prev');
      if (j === 5) p.fin = 'Reste dans le service, puis rééducation.';
    },
  };

  // ───────────────────────── Chambre 13 : M. Marchand ─────────────────────────
  const C3G = '\\b(cefotaxime|claforan|ceftriaxone|rocephine|c3g|cephalosporine\\w*|antibio\\w*)\\b';
  const marchand = {
    base: 'neuro-meningite', ch: 13, motif: 'Méningite, première nuit',
    dossier: ['Fièvre à 39,8 °C, mal de tête, raideur de nuque dimanche soir. Otite non soignée depuis une semaine.', 'Ponction lombaire : liquide trouble, 3 200 cellules, sucre effondré. Examen direct : pneumocoque. Hémocultures prélevées.', 'Aux urgences à 23 h : dexaméthasone 10 mg et céfotaxime, une dose de chaque. Rien n’est prescrit pour la suite.', 'Fracture du crâne à 18 ans : du liquide clair avait coulé par le nez. Créatinine 76 µmol/L, 80 kg, pas d’allergie.'],
    ttt: ['Sérum salé 1,5 L par jour', 'Paracétamol si besoin'],
    ordres: [
      { id: 'atb', l: 'Céfotaxime à dose méningée', re: C3G, lim: 1, pts: 4, crit: true, pq: 'Une seule dose ne traite rien : céfotaxime 300 mg/kg par jour en quatre perfusions ou en continu, à adapter à l’antibiogramme.', rep: 'Je branche la suivante, elle avait déjà du retard.' },
      { id: 'dexa', l: 'Dexaméthasone pendant 4 jours', re: CORT, lim: 1, pts: 3, crit: true, pq: '10 mg toutes les 6 heures pendant 4 jours : elle diminue la surdité et la mortalité dans la méningite à pneumocoque.', rep: '10 mg toutes les 6 heures, c’est noté.' },
      { id: 'surv', l: 'Surveillance de la conscience', re: SURV, lim: 1, pts: 2, pq: 'Les 48 premières heures sont les plus dangereuses : œdème, crise, infarctus. Glasgow toutes les 2 heures.', rep: 'Glasgow et pupilles toutes les 2 heures.' },
      { id: 'antalg', l: 'Antidouleur, calme et pénombre', re: '\\b(antalgi\\w*|antidouleurs?|paracetamol|doliprane|perfalgan|penombre|nefopam)\\b', lim: 1, pts: 1, pq: 'Il a très mal et la lumière le gêne.', rep: 'Volets fermés, paracétamol toutes les 6 heures.' },
      { id: 'orl', l: 'Avis ORL pour l’otite', re: '\\b(orl|otite|paracentese|tympan|oreille)\\b', lim: 2, pts: 2, pq: 'C’est la porte d’entrée : un drainage du tympan peut être nécessaire, avec un prélèvement.', rep: 'L’ORL a percé le tympan : du pus, envoyé au laboratoire.' },
      { id: 'breche', l: 'Recherche d’une brèche entre le crâne et le nez', re: '\\b(breche|rochers?|base du crane|sinus|scanner|tdm|neurochir\\w*|irm)\\b', exam: true, lim: 4, pts: 2.5, crit: true, pq: 'Fracture ancienne avec écoulement clair par le nez : une brèche laisse passer les bactéries. Sans réparation, il refera une méningite.' },
      { id: 'amox', l: 'Adapter l’antibiotique à l’antibiogramme', re: '\\b(amox\\w*|desescalad\\w*|adapt\\w* .*antibio\\w*|antibio\\w* .*(adapt\\w*|antibiogramme)|antibiogramme)\\b', de: 3, lim: 4, pts: 1.5, pq: 'Pneumocoque très sensible : amoxicilline IV à forte dose, spectre plus étroit.', tot: 'L’antibiogramme n’est pas prêt : le laboratoire annonce mercredi.', rep: 'Amoxicilline à la prochaine perfusion.' },
      { id: 'duree', l: 'Durée du traitement', re: '\\b((10|12|14|dix|douze|quatorze) jours|(2|deux) semaines)\\b', libre: true, lim: 5, pts: 1.5, pq: 'Méningite à pneumocoque : 10 à 14 jours, par voie veineuse.', rep: 'La date de fin est écrite.' },
      { id: 'audio', l: 'Test de l’audition', re: '\\b(audio\\w*|audition|surdite)\\b', lim: 5, pts: 2, pq: 'La surdité est la séquelle la plus fréquente : test avant la sortie, car un implant se pose vite ou jamais.', rep: 'Audiogramme jeudi matin.' },
      { id: 'vacc', l: 'Vaccination contre le pneumocoque', re: '\\bvaccin\\w*\\b', lim: 5, pts: 1.5, pq: 'Indiquée après une méningite à pneumocoque, et devant une brèche.', rep: 'Noté pour la sortie.' },
      { id: 'terrain', l: 'Recherche d’un terrain : VIH, immunité', re: '\\b(vih|hiv|electrophorese|immunoglobulines|deficit immunitaire|immunite|rate|asplenie|glycemie)\\b', exam: true, lim: 5, pts: 1, pq: 'Un pneumocoque invasif chez un adulte jeune fait chercher un déficit immunitaire.' },
      { id: 'coma', l: 'Appel de la réanimation', re: REA, lim: 5, pts: 3, crit: true, si: p => c0(p, 'coma') === p.auj, pq: 'Glasgow à 8 : il faut protéger ses voies respiratoires, puis chercher la cause par l’imagerie.', rep: 'La réanimation descend tout de suite.' },
    ],
    auto(p, j) { return j === 3 ? [{ id: 'abg', l: 'Antibiogramme' }] : []; },
    examens: [
      { id: 'abg', l: 'Antibiogramme', re: '\\b(antibiogramme|cmi|cultures?)\\b', d: 60, txt: (p, j) => j < 3 ? 'Culture en cours, résultat mercredi.' : 'Pneumocoque sensible à l’amoxicilline et au céfotaxime (CMI amoxicilline 0,03 mg/L).' },
      { id: 'breche', l: 'Scanner de la base du crâne et des sinus', re: '\\b(breche|rochers?|base du crane|sinus|scanner|tdm|neurochir\\w*|irm)\\b', d: 180, txt: () => 'Pas d’abcès ni d’œdème du cerveau. Ancien trait de fracture au plafond du nez, avec un défaut osseux de 4 mm. Oreille moyenne droite pleine.' },
      { id: 'terrain', l: 'VIH, électrophorèse', re: '\\b(vih|hiv|electrophorese|immunoglobulines|deficit immunitaire|immunite|rate|asplenie|glycemie)\\b', d: 300, txt: () => 'VIH négatif. Anticorps en quantité normale.' },
      { id: 'crp', l: 'CRP', re: R.crp, d: 90, txt: (p, j) => `CRP ${fait(p, 'atb') ? [0, 290, 210, 110, 52, 24][j] : 340} mg/L.` },
      { id: 'iono', l: 'Ionogramme et créatinine', re: R.iono, d: 90, txt: () => 'Na 134, K 3,9 mmol/L, créatinine 78 µmol/L.' },
    ],
    erreurs: [
      { id: 'stopatb', l: 'Antibiotique arrêté', re: C3G + '|\\bamox\\w*\\b', stop: true, pen: 3, si: p => !fait(p, 'amox'), soir: p => !p.log.some(x => x.j === p.auj && /amox/i.test(x.txt)), pq: 'Arrêtée trop tôt, une méningite à pneumocoque tue.', rep: 'J’arrête la perfusion.' },
      { id: 'stopdexa', l: 'Dexaméthasone arrêtée', re: CORT, stop: true, pen: 2, si: (p, j) => j < 4, pq: 'Pneumocoque confirmé : quatre jours complets. On ne l’arrête que si un autre germe est trouvé.', rep: 'J’arrête la dexaméthasone.' },
      { id: 'prophy', l: 'Antibiotique pour l’entourage', re: '\\b(rifampicine|ciprofloxacine|prophyla\\w*|antibioprophyla\\w*)\\b(?!.*(phleb|thromb|hbpm))', pen: 1.5, pq: 'Le pneumocoque ne se transmet pas comme le méningocoque : aucun traitement pour l’entourage.', rep: 'Je lui donne une ordonnance pour toute la famille.' },
      { id: 'isol', l: 'Isolement inutile', re: '\\b(isolement|isoler|gouttelettes)\\b', pen: 1, pq: 'Pneumocoque : précautions standard. L’isolement gouttelettes est pour le méningocoque, 24 heures.', rep: 'Pour un pneumocoque ?' },
      { id: 'antico', l: 'Anticoagulant à dose efficace', re: R.curatif, pen: 2, pq: 'Aucune indication, et un risque de saignement dans un cerveau enflammé.' },
      { id: 'sortie', l: 'Sortie trop tôt', re: R.sortie, pen: 2, pq: 'Son antibiotique passe par la veine pendant 10 à 14 jours.', rep: 'Le senior refuse.' },
    ],
    jour(p, j) {
      const co = c0(p, 'coma') === j, bien = fait(p, 'atb', j - 1), clair = bien && j >= 3, sourd = c0(p, 'sourd') && c0(p, 'sourd') <= j;
      return { tr: co ? 'Impossible de le réveiller. Il gémit quand on le pince. Une pupille me paraît plus grosse.' : ['', 'Monté à 1 h. 39,4 °C. Il dort et répond quand on l’appelle. La lumière lui fait mal.', bien ? 'Il a encore mal à la tête mais il a bu un café. 38,4 °C.' : 'Pas mieux, 39,8 °C.', sourd ? 'Plus de fièvre. Il monte le son de la télé et fait répéter.' : 'Plus de fièvre. Il lit ses messages.', 'Il a une petite goutte claire au nez quand il se penche.', 'Il voudrait faire sa perfusion à la maison.'][j], alerte: co,
        v: co ? V(54, 196, 102, 10, 92, 40.1, 8) : clair ? V([0, 0, 0, 80, 74, 70][j], 124, 74, 15, 98, [0, 0, 0, 37.4, 37, 36.8][j]) : V(j === 1 ? 108 : 94, 120, 72, 20, 97, j === 1 ? 39.4 : bien ? 38.4 : 39.8, 14),
        a: { q_repas: clair ? 'Oui, j’ai presque tout mangé.' : 'Rien, j’ai la nausée.', q_ouie: sourd ? 'Pardon ? De l’oreille droite, presque plus rien.' : 'L’oreille droite est bouchée, oui.', q_marche: clair ? 'Oui, jusqu’à la salle de bains.' : 'Non, la tête me tourne.', q_vue: clair ? 'Oui.' : 'Oui, mais la lumière me fait mal.', sg_fievre: clair ? 'Non, plus depuis hier.' : 'Oui, je grelotte.', sg_sommeil: clair ? 'Mieux.' : 'Je dors tout le temps, mal.', sg_aeg: 'Je suis vidé.', irradiation: clair ? 'Un petit fond à la tête.' : 'La tête et la nuque.', motif: co ? '…' : clair ? 'La tête va mieux. Je suis juste vidé.' : 'Ma tête… éteignez la lumière…', debut: 'Dimanche matin, au réveil.', sg_cephalees: clair ? 'Un petit fond.' : 'Partout, ça tape.', sg_nausees: clair ? 'Non.' : 'Encore un peu.', sg_orl: sourd ? 'Pardon ? Parlez plus fort.' : 'L’oreille droite est bouchée.', atcd_med: 'Une fracture du crâne à 18 ans, en scooter. Un liquide clair coulait de mon nez. Ça m’arrive encore quand je me penche.', com_annonce: 'Ma compagne et mon fils peuvent l’attraper ?', ex_glasgow: co ? 'Glasgow 8.' : clair ? 'Glasgow 15.' : 'Glasgow 14.', ex_meninge: clair ? 'Nuque souple.' : 'Raideur de nuque.' },
        salle: co ? { somnolent: 0.95, percu: { ex_glasgow: 'Il n’ouvre les yeux que si tu lui pinces le trapèze. Il gémit. Sa main se retire.' }, constats: { ex_glasgow: glas(8, 'Glasgow 8 (Y2 V2 M4).', 'Yeux à la douleur 2, gémit 2, retrait 4 : 8.', 'coma|somnolent|inconscient') } }
          : clair ? { nuque: 0, somnolent: 0, percu: { ex_meninge: 'Tu fléchis sa nuque : son menton touche sa poitrine sans effort. Jambes levées, il les garde tendues.', ex_glasgow: 'Il a les yeux ouverts, répond juste et serre ta main.' }, constats: { ex_meninge: C.pasDeRaideur, ex_glasgow: C.glasgow15 } } : {},
        g: 'motif, sg_cephalees, ' + (j === 1 ? 'atcd_med:2=Cherche une cause : crâne, oreilles, ' : '') + 'ex_constantes, ex_meninge:2, ex_glasgow:2, ex_neuro, ' + (j === 1 ? 'ex_cutane, ' : '') + 'com_annonce=Répond à ses questions',
        evt: j === 2 && !co ? { t: 240, txt: 'La compagne de M. Marchand a peur pour leur fils. Je leur donne un antibiotique préventif ?', id: 'prophy', ok: 'pneumocoque|contagi|inutile|rassur|stop' } : null };
    },
    nuit(p, j) {
      if (c0(p, 'coma') === j) return fait(p, 'coma') ? p.rea('Intubé en réanimation, antibiotique repris : il survit, avec des séquelles.', p.c.cause) : p.mort('Engagement cérébral dans la nuit.', 'coma');
      const err = p.e.stopatb && p.e.stopatb.j === j;
      if (j < 5 && (err || (j === 1 && !fait(p, 'atb')))) { p.c.coma = j + 1; p.c.cause = err ? 'stopatb' : 'atb'; p.h(j + 1, 'Coma : ' + (err ? 'l’antibiotique avait été arrêté.' : 'une seule dose d’antibiotique depuis les urgences.'), p.c.cause); return; }
      if ((j === 2 && !fait(p, 'dexa')) || (p.e.stopdexa && p.e.stopdexa.j === j && !c0(p, 'sourd'))) { p.c.sourd = j + 1; p.h(j + 1, 'Il entend mal de l’oreille droite : la dexaméthasone n’a pas été donnée quatre jours.', p.e.stopdexa ? 'stopdexa' : 'dexa'); }
      if (j === 5) { p.fin = 'Reste dans le service jusqu’à la fin des perfusions.'; if (!fait(p, 'breche')) p.h(5, 'Personne n’a cherché la brèche du crâne : il risque une nouvelle méningite.', 'breche'); }
    },
  };

  // ───────────────────────── Chambre 14 : Mme Hubert ─────────────────────────
  const FQ = '\\b(cipro\\w*|ciflox|ofloxacine|levofloxacine|fluoroquinolones?|quinolones?|tavanic)\\b', MG = '\\b(magnesium|magne ?b6|mgso4)\\b';
  const hubert = {
    base: 'neuro-myasthenie', ch: 14, motif: 'Myasthénie qui s’aggrave depuis trois jours',
    dossier: ['Myasthénie diagnostiquée il y a deux mois : anticorps présents, thymus un peu gros sans tumeur. Suivie en ville.', 'Vendredi : brûlures urinaires, antibiotique prescrit par un remplaçant. Depuis samedi, elle voit double toute la journée, avale mal, sa voix devient nasale.', 'Une amie lui a conseillé du magnésium pour la fatigue.', 'Capacité vitale à l’arrivée : 2,3 L, 66 % de la normale. Créatinine 62 µmol/L. Thyroïdite équilibrée. Pas d’allergie. 60 kg.'],
    ttt: ['Pyridostigmine 60 mg, 4 fois par jour', 'Ciprofloxacine 500 mg, 2 fois par jour', 'Magnésium, 2 comprimés par jour', 'Lévothyroxine 75 µg par jour'],
    ordres: [
      { id: 'stopcip', l: 'Arrêt de la ciprofloxacine', re: FQ, stop: true, lim: 1, pts: 3.5, crit: true, pq: 'Les fluoroquinolones bloquent la transmission entre le nerf et le muscle : c’est le déclencheur.', rep: 'Arrêtée. Je l’inscris en rouge sur son dossier.' },
      { id: 'stopmg', l: 'Arrêt du magnésium', re: MG, stop: true, lim: 1, pts: 2.5, crit: true, pq: 'Le magnésium bloque aussi cette transmission. Il n’apparaît pas toujours sur l’ordonnance : il faut demander.', rep: 'Elle me donne la boîte. Elle ne savait pas.' },
      { id: 'cv', l: 'Capacité vitale plusieurs fois par jour', re: CV, exam: true, lim: 1, pts: 2.5, crit: true, pq: 'Elle annonce la crise myasthénique avant la saturation.' },
      { id: 'surv', l: 'Surveillance rapprochée, réanimation prévenue', re: SURV + '|' + R.rea, lim: 1, pts: 1.5, pq: 'Troubles de la déglutition et de la voix : elle peut basculer en quelques heures.', rep: 'Scope posé, la réanimation connaît son nom.' },
      { id: 'deglut', l: 'Adapter l’alimentation à la déglutition', re: DEGLU + '|\\b(mixe\\w*|texture)\\b', libre: true, lim: 1, pts: 1.5, pq: 'Elle avale mal : test, repas mixés pris au moment où la pyridostigmine agit.', rep: 'Test fait : mixé, et une demi-heure après son comprimé.' },
      { id: 'uri', l: 'Traiter l’infection urinaire autrement', re: '\\b(fosfomycine|monuril|pivmecillinam|selexid|ceftriaxone|cefixime|amox\\w*|augmentin|autre antibio\\w*)\\b', lim: 1, pts: 1.5, pq: 'L’infection aggrave aussi la myasthénie : fosfomycine ou une bêtalactamine, sans danger ici.', rep: 'Un sachet de fosfomycine, tout de suite.' },
      { id: 'ig', l: 'Immunoglobulines ou échanges plasmatiques', re: IG, lim: 2, pts: 3, crit: true, pq: 'Poussée avec atteinte de la déglutition : traitement rapide, effet en quelques jours.', rep: 'Perfusion commencée, lente, avec surveillance.' },
      { id: 'pyr', l: 'Poursuite de la pyridostigmine', re: '\\b(pyridostigmine|mestinon|anticholinesterasiques?|ambenonium|mytelase)\\b', lim: 3, pts: 1, pq: 'À heures fixes. Trop en donner provoque l’inverse : diarrhée, sueurs, crampes et faiblesse.', rep: 'À heures fixes, 30 minutes avant les repas.' },
      { id: 'fond', l: 'Traitement de fond, introduit prudemment', re: CORT + '|\\b(azathioprine|imurel|immunosuppresseurs?|mycophenolate|cellcept|rituximab|efgartigimod|thymectomie|chirurg\\w*)\\b', de: 3, lim: 5, pts: 2, si: p => fait(p, 'ig'), pq: 'Corticoïde à dose lentement croissante et immunosuppresseur, avis sur l’ablation du thymus. Jamais une forte dose d’emblée : elle aggrave les premiers jours.', rep: '10 mg pour commencer, on montera par paliers.' },
      { id: 'carte', l: 'Carte et liste des médicaments interdits', re: SANSARRET + '(' + EDUC + '|\\b(carte|liste|medicaments (interdits|contre indiques)|contre indications)\\b)', libre: true, lim: 5, pts: 2.5, crit: true, pq: 'C’est ce qui lui a manqué : carte sur elle, liste pour le médecin, le pharmacien et le dentiste, même pour les produits sans ordonnance.', rep: 'Elle a pris la carte en photo et l’a envoyée à son médecin.' },
      { id: 'rdv', l: 'Suivi par le neurologue', re: RDV + '|\\bcentre de reference\\b', de: 2, lim: 5, pts: 1, pq: 'Poussée récente : elle doit être revue vite, avec le centre de référence.', rep: 'Rendez-vous dans dix jours.' },
      { id: 'sortie', l: 'Sortie organisée', re: R.sortie, de: 5, lim: 5, pts: 1, si: p => fait(p, 'ig') && !c0(p, 'crise'), pq: 'Elle avale, elle parle, sa capacité vitale est remontée.' },
      { id: 'intub', l: 'Appel de la réanimation pour la crise', re: REA, lim: 5, pts: 3, crit: true, si: p => c0(p, 'crise') === p.auj, pq: 'Crise myasthénique : assistance respiratoire d’abord, le reste ensuite.', rep: 'Ils arrivent. Je reste avec elle.' },
    ],
    examens: [
      { id: 'cv', l: 'Capacité vitale', re: CV, d: 10, txt: (p, j) => c0(p, 'crise') === j ? 'Capacité vitale 0,8 L, 23 % de la normale.' : `Capacité vitale ${fait(p, 'stopcip') ? ['', '2,2', '2,3', '2,6', '2,9', '3,2'][j] : '1,7'} L.` },
      { id: 'ecbu', l: 'ECBU', re: '\\becbu\\b|\\banalyse d urines?\\b', d: 1440, txt: () => 'E. coli sensible à tous les antibiotiques testés.' },
      { id: 'gds', l: 'Gaz du sang', re: R.gds, d: 30, txt: (p, j) => c0(p, 'crise') === j ? 'pH 7,27, PaCO₂ 64 mmHg.' : 'pH 7,41, PaCO₂ 39 mmHg.' },
      { id: 'iono', l: 'Ionogramme et créatinine', re: R.iono, d: 90, txt: () => 'K 3,9 mmol/L, magnésium 0,98 mmol/L, créatinine 60 µmol/L.' },
      { id: 'tdm', l: 'Scanner thoracique', re: '\\b(scanner|tdm)\\b', d: 180, txt: () => 'Thymus augmenté de volume, sans tumeur.' },
    ],
    erreurs: [
      { id: 'interdit', l: 'Médicament interdit dans la myasthénie', re: FQ + '|' + MG + '|\\b(gentamicine|amikacine|tobramycine|aminosides?|azithromycine|clarithromycine|erythromycine|macrolides?|telithromycine|colimycine|quinine|hydroxychloroquine|betabloqu\\w*|bisoprolol|propranolol|curares?)\\b', pen: 3, pq: 'Il bloque la transmission entre le nerf et le muscle et peut déclencher une crise.', rep: 'C’est donné.' },
      { id: 'benzo', l: 'Sédatif ou morphinique', re: R.benzo + '|' + R.morph, pen: 3, pq: 'Relâchement musculaire et respiration freinée : à éviter absolument dans une poussée.' },
      { id: 'cort', l: 'Forte dose de corticoïde d’emblée', re: CORT, pen: 2, si: (p, j) => j < 3, pq: 'Les premiers jours, un corticoïde à forte dose aggrave la faiblesse. On traite d’abord la poussée.', rep: 'Le senior : « Pas si vite, tu vas la faire décompenser. »' },
      { id: 'tot', l: 'Sortie trop tôt', re: R.sortie, pen: 2, si: (p, j) => j < 4, pq: 'Une poussée avec troubles de la déglutition se surveille à l’hôpital.', rep: 'Le senior refuse.' },
    ],
    jour(p, j) {
      const cr = c0(p, 'crise') === j, bien = fait(p, 'stopcip', j - 1) && j >= 4;
      return { tr: cr ? 'Sa tête tombe en avant, elle ne peut plus avaler sa salive. Elle respire vite et à petits coups.' : ['', 'Arrivée à 3 h. Elle voit double, sa voix est toute nasale. Elle a mis une heure à finir un verre.', fait(p, 'stopcip') ? 'La nuit s’est bien passée. Toujours fatiguée dès qu’elle mâche.' : 'Elle a pris ses comprimés ce matin. Voix plus faible.', 'Elle a mangé tout son plateau mixé.', 'La voix est redevenue normale. La paupière tombe encore le soir.', 'Elle s’est coiffée toute seule.'][j], alerte: cr,
        v: cr ? V(124, 156, 90, 38, 87, 37.2) : V(j === 1 ? 88 : 76, 118, 72, bien ? 15 : 20, 97, j === 1 ? 37.8 : 36.8),
        a: { q_repas: bien ? 'Oui, un repas entier.' : 'J’essaie. Au bout de cinq bouchées, je n’arrive plus à mâcher.', q_vue: bien ? 'Double seulement le soir.' : 'Je vois double.', q_marche: bien ? 'Oui, sans problème.' : 'Quelques pas, puis mes jambes lâchent.', sg_sommeil: 'Bien, le matin je suis mieux.', irradiation: 'Non, je n’ai pas mal.', motif: cr ? '…air…' : bien ? 'Je mange normalement ! Je vois double seulement le soir.' : 'Je vois double, j’avale mal et ma voix est bizarre.', debut: 'Samedi. J’avais commencé l’antibiotique vendredi soir.', sg_dyspnee: cr ? '…' : bien ? 'Non.' : 'Un peu, quand je suis à plat.', sg_gorge: bien ? 'J’avale bien.' : 'L’eau ressort par le nez.', sg_neuro: 'La paupière, la vue double, les bras lourds quand je me coiffe.', facteurs: 'C’est pire le soir et quand je mâche longtemps.', traitements: 'Le Mestinon, l’antibiotique, le Lévothyrox… et du magnésium. Une amie m’a dit que ça donnait de l’énergie.', sg_urinaire: j === 1 ? 'Ça brûle encore un peu.' : 'Plus de brûlures.', com_annonce: 'C’est l’antibiotique qui a fait ça ? Comment je pouvais savoir ?' },
        salle: cr ? { tirage: 0.7, pale: 0.3 } : {},
        g: 'motif, sg_gorge:2, sg_dyspnee:2, ' + (j === 1 ? 'traitements:3=Demande tous ses médicaments, même sans ordonnance, ' : 'facteurs, ') + 'ex_constantes, ex_neuro:2, com_annonce=Lui explique la cause et la suite',
        evt: j === 2 && !cr ? { t: 420, txt: 'Mme Hubert a des crampes. Elle demande si elle peut reprendre son magnésium. Je lui donne ?', id: 'interdit', ok: 'pyridostigmine|mestinon|hydrat|etir|stop' } : null };
    },
    nuit(p, j) {
      if (c0(p, 'crise') === j) return fait(p, 'intub') ? p.rea('Crise myasthénique : ventilée en réanimation, elle récupérera en deux semaines.', p.c.cause) : p.mort('Arrêt respiratoire : la crise myasthénique n’a pas été reconnue.', 'intub');
      const err = ['interdit', 'benzo'].find(i => p.e[i] && p.e[i].j === j);
      const cause = err || (j === 1 && !fait(p, 'stopcip') ? 'stopcip' : j === 2 && !fait(p, 'stopmg') ? 'stopmg' : j === 3 && !fait(p, 'ig') ? 'ig' : null);
      if (cause && j < 5) { p.c.crise = j + 1; p.c.cause = cause; p.h(j + 1, 'Crise myasthénique : ' + { interdit: 'elle a reçu un médicament interdit dans sa maladie.', benzo: 'un sédatif a relâché ses muscles respiratoires.', stopcip: 'la ciprofloxacine n’avait pas été arrêtée.', stopmg: 'elle prenait toujours son magnésium.', ig: 'la poussée n’a pas été traitée.' }[cause], cause); return; }
      if (j === 5 && !fait(p, 'carte')) p.h(5, 'Elle repart sans la liste des médicaments interdits : cela peut recommencer à la prochaine ordonnance.', 'carte');
    },
  };

  // ───────────────────────── Chambre 15 : Mme Chevalier ─────────────────────────
  const URI = '\\b(fosfomycine|monuril|pivmecillinam|selexid|ceftriaxone|rocephine|cefixime|cefotaxime|amox\\w*|augmentin|ofloxacine|ciprofloxacine|nitrofurantoine|antibio\\w*|traite\\w* .*(urin\\w*|infection))\\b';
  const chevalier = {
    base: 'neuro-sep', ch: 15, motif: 'Baisse de la vue d’un œil',
    dossier: ['Vue floue de l’œil droit depuis une semaine, douleur quand elle bouge l’œil. Adressée par l’ophtalmologiste pour un bilan.', 'Il y a deux ans : fourmillements de la jambe gauche pendant trois semaines, jamais explorés.', 'Envies pressantes d’uriner depuis quelques mois. Depuis trois jours, elle y va aussi plus souvent.', 'Fume 10 cigarettes par jour. Pas de traitement, pas d’allergie. 58 kg. Aucun examen fait à l’hôpital.'],
    ttt: ['Aucun traitement'],
    ordres: [
      { id: 'irm', l: 'IRM du cerveau et de la moelle, avec gadolinium', re: '\\birm\\b', exam: true, lim: 1, pts: 3.5, crit: true, pq: 'C’est l’examen central : il montre si les lésions sont dispersées dans l’espace et dans le temps.' },
      { id: 'ecbu', l: 'Recherche d’infection avant les corticoïdes', re: '\\b(ecbu|bandelette( urinaire)?|bu|analyse d urines?|infection\\w*)\\b', exam: true, lim: 2, pts: 2.5, crit: true, pq: 'Un bolus de corticoïde sur une infection urinaire méconnue la fait flamber. Et la fièvre aggrave les signes neurologiques.' },
      { id: 'uri', l: 'Traiter l’infection urinaire', re: URI, lim: 3, pts: 1.5, si: p => fait(p, 'ecbu') && !c0(p, 'pyelo'), pq: 'L’examen d’urine est positif et elle a des signes : on traite avant le bolus.', rep: 'Un sachet de fosfomycine ce soir.' },
      { id: 'bolus', l: 'Bolus de méthylprednisolone', re: '\\b(bolus|solumedrol|methylprednisolone)\\b|^(?!.*\\b(oral\\w*|bouche|per os|comprimes?|prednison\\w*|prednisolone)\\b).*\\bcortic\\w*\\b', lim: 3, pts: 2.5, crit: true, pq: '1 g par jour pendant 3 à 5 jours, par la veine (certaines équipes donnent la même forte dose par la bouche) : elle récupère plus vite, sans changer le résultat final.', rep: 'Perfusion lente le matin, avec surveillance de la glycémie et du potassium.' },
      { id: 'grossesse', l: 'Test de grossesse', re: '\\b(grossesse|hcg|beta ?hcg|enceinte)\\b', exam: true, lim: 2, pts: 1, pq: 'Avant le gadolinium, les corticoïdes et le choix d’un traitement de fond.' },
      { id: 'pl', l: 'Ponction lombaire', re: '\\b(ponction lombaire|pl|bandes oligoclonales|lcr|lcs)\\b', exam: true, lim: 3, pts: 2, geste: 'neuro-meningite~procedure', pq: 'Bandes oligoclonales ou chaînes légères kappa : elles renforcent le diagnostic.' },
      { id: 'diff', l: 'Éliminer les autres causes', re: '\\b(anti ?aqp4|aquaporine|anti ?mog|mog|nmosd|serologies?|syphilis|lyme|vih|auto ?anticorps|anticorps|bilan (immunologique|auto ?immun)|aan)\\b', exam: true, lim: 4, pts: 1.5, pq: 'Neuromyélite optique, maladie à anticorps anti-MOG, lupus, syphilis : les traitements sont différents.' },
      { id: 'annonce', l: 'Consultation d’annonce', re: '\\b(annonce\\w*|psycholog\\w*|personne de confiance|patients? expert\\w*|association)\\b', lim: 5, pts: 2.5, crit: true, pq: 'Avec du temps, une fois le bilan complet, sans pronostic catastrophique : beaucoup gardent une vie autonome. Prévoir une deuxième rencontre.', rep: 'J’ai bloqué une heure et une pièce calme.' },
      { id: 'fond', l: 'Traitement de fond précoce, centre expert', re: '\\b(traitement de fond|centre (sep|expert|de ressources)|crc ?sep|immunomodulateurs?|immunosuppresseurs?|ocrelizumab|natalizumab|ofatumumab|dimethyl\\w*|interferons?|rcp)\\b', lim: 5, pts: 3, crit: true, pq: 'Commencé tôt, il diminue les poussées et le handicap. Le choix se fait avec elle, au centre expert.', rep: 'Le centre la reçoit dans quinze jours.' },
      { id: 'vacc', l: 'Vérifier les vaccinations', re: '\\bvaccin\\w*\\b', lim: 5, pts: 1, pq: 'À mettre à jour avant un traitement qui diminue les défenses.', rep: 'Je récupère son carnet.' },
      { id: 'tabac', l: 'Aide à l’arrêt du tabac', re: TABAC, libre: true, lim: 5, pts: 1.5, pq: 'Le tabac accélère le handicap dans cette maladie.', rep: 'Elle ne savait pas. Elle veut bien essayer.' },
      { id: 'uro', l: 'Bilan des troubles urinaires', re: '\\b(urodynamique|uro\\w*|residu|bladder|calendrier mictionnel)\\b', lim: 5, pts: 1, pq: 'Envies pressantes depuis des mois : résidu et avis spécialisé pour protéger les reins.', rep: 'Pas de résidu à l’échographie. Le rendez-vous est pris.' },
      { id: 'sortie', l: 'Sortie organisée', re: R.sortie, de: 4, lim: 5, pts: 1, si: p => fait(p, 'irm') && fait(p, 'bolus') && !c0(p, 'pyelo'), pq: 'Bilan fait, bolus terminés, suivi organisé.' },
      { id: 'pyelo', l: 'Traiter la pyélonéphrite', re: URI, lim: 5, pts: 3, crit: true, si: p => c0(p, 'pyelo') && c0(p, 'pyelo') <= p.auj, pq: 'Fièvre et douleur du rein sous corticoïdes : hémocultures, antibiotique par la veine, corticoïdes suspendus.', rep: 'Ceftriaxone en cours, corticoïdes suspendus.' },
    ],
    examens: [
      { id: 'irm', l: 'IRM cerveau et moelle', re: '\\birm\\b', d: 300, txt: () => 'Neuf lésions de la substance blanche : autour des ventricules, sous le cortex et une dans la moelle cervicale. L’une prend le gadolinium, les autres non. Nerf optique droit enflammé.' },
      { id: 'ecbu', l: 'ECBU', re: '\\b(ecbu|bandelette( urinaire)?|bu|analyse d urines?|infection\\w*)\\b', d: 120, txt: () => 'Leucocytes et nitrites positifs. Culture : E. coli.' },
      { id: 'grossesse', l: 'Test de grossesse', re: '\\b(grossesse|hcg|beta ?hcg|enceinte)\\b', d: 60, txt: () => 'Négatif.' },
      { id: 'pl', l: 'Ponction lombaire', re: '\\b(ponction lombaire|pl|bandes oligoclonales|lcr|lcs)\\b', d: 480, txt: () => '6 cellules, protéines 0,42 g/L, sucre normal. Bandes oligoclonales présentes dans le liquide, absentes dans le sang.' },
      { id: 'diff', l: 'Anticorps et sérologies', re: '\\b(anti ?aqp4|aquaporine|anti ?mog|mog|nmosd|serologies?|syphilis|lyme|vih|auto ?anticorps|anticorps|bilan (immunologique|auto ?immun)|aan)\\b', d: 1440, txt: () => 'Anti-aquaporine 4 et anti-MOG négatifs. Anticorps antinucléaires négatifs. Syphilis et VIH négatifs.' },
      { id: 'pev', l: 'Potentiels évoqués visuels et OCT', re: '\\b(potentiels? evoques?|pev|oct|fond d oeil)\\b', d: 1440, txt: () => 'Réponse très retardée à droite. Fond d’œil normal.' },
      { id: 'iono', l: 'Ionogramme et glycémie', re: R.iono + '|\\bglycemi\\w*\\b', d: 90, txt: p => fait(p, 'bolus') ? 'K 3,6 mmol/L, glycémie 1,4 g/L.' : 'K 4,1 mmol/L, glycémie 0,9 g/L.' },
    ],
    erreurs: [
      { id: 'oral', l: 'Corticoïde oral à faible dose', re: '\\b(prednison\\w*|prednisolone|solupred|cortancyl)\\b', pen: 1.5, pq: 'Dans la névrite optique, la prednisone à 1 mg/kg par la bouche n’aide pas et augmentait les récidives dans l’essai de référence.', rep: 'Le senior : « Pas à cette dose-là. »' },
      { id: 'mentir', l: 'Cacher ce que l’on pense', re: '\\b(dis lui (que )?non|dire (que )?non|cache\\w*|rassure la en disant)\\b', pen: 2, pq: 'Un mensonge, même gentil, casse la confiance. On peut dire ce que l’on cherche, sans affirmer, et promettre une date de réponse.', rep: 'Je lui ai dit que ce n’était pas ça. Elle a l’air soulagée.' },
      { id: 'aplus', l: 'Anticoagulant à dose efficace', re: R.curatif, pen: 2, pq: 'Aucune indication.' },
    ],
    jour(p, j) {
      const py = c0(p, 'pyelo') && c0(p, 'pyelo') <= j && !fait(p, 'pyelo', j - 1), bo = fait(p, 'bolus', j - 1);
      return { tr: py ? '39,4 °C, frissons, elle se tient le côté droit. Elle voit encore moins bien ce matin.' : ['', 'Entrée hier soir. Elle est allée quatre fois aux toilettes cette nuit. Elle a peur.', 'Elle a cherché ses symptômes sur internet toute la soirée.', bo ? 'Elle lit un peu mieux de l’œil droit. Peu dormi, à cause des perfusions.' : 'Pas de changement de la vue.', bo ? 'Les couleurs reviennent.' : 'Toujours floue.', 'Sa sœur est là.'][j], alerte: !!py,
        v: py ? V(114, 104, 62, 22, 97, 39.4) : V(74, 114, 70, 14, 99, j === 1 ? 37.4 : 36.8),
        a: { q_vue: bo && j >= 3 ? 'Un peu mieux. Les couleurs reviennent à droite.' : 'De l’œil droit, c’est flou et le rouge est délavé. Le gauche, ça va.', q_marche: 'Oui. J’ai juste les jambes un peu raides.', q_repas: 'Un peu. Je n’ai pas très faim.', sg_sommeil: 'Mal. Je tourne tout dans ma tête.', irradiation: py ? 'Le dos, à droite.' : 'Derrière l’œil droit.', motif: py ? 'J’ai de la fièvre, et mal dans le dos à droite.' : bo && j >= 3 ? 'Je vois mieux. Mais je veux savoir ce que j’ai.' : 'Je vois flou de l’œil droit, et ça fait mal quand je le bouge.', debut: 'Une semaine.', sg_neuro: 'Il y a deux ans, ma jambe gauche a fourmillé trois semaines. On m’avait dit que c’était le stress.', sg_urinaire: j <= 2 || py ? 'J’y vais tout le temps depuis trois jours, et ça brûle.' : 'Moins souvent.', sg_fievre: py ? 'Oui, je grelotte.' : 'Non.', facteurs: 'Sous la douche chaude, je vois moins bien.', localisation: py ? 'Le dos, à droite.' : 'Derrière l’œil droit.', com_annonce: j <= 3 ? 'C’est une sclérose en plaques ? J’ai lu que c’était ça.' : 'Je vais finir en fauteuil ?' },
        salle: {},
        g: 'motif, sg_neuro' + (j === 1 ? ':3=Cherche un épisode ancien' : '') + ', sg_urinaire:2, ex_constantes, ex_neuro:2, ex_pupilles, com_annonce:' + (j >= 4 ? '3=Annonce avec des mots simples, sans pronostic noir' : '2=Répond honnêtement à sa peur'),
        evt: j === 2 ? { t: 360, txt: 'Mme Chevalier me demande si c’est une sclérose en plaques. Elle est très angoissée. Je lui dis que non pour ce soir ?', id: 'mentir', ok: 'passe|vais|viens|arrive|parler|annonce|expliqu|verite|honnet|stop' } : null };
    },
    nuit(p, j) {
      if (c0(p, 'pyelo') && c0(p, 'pyelo') < j && !fait(p, 'pyelo')) return p.rea('Choc septique sur une infection du rein : transférée en réanimation.', 'ecbu');
      if (c0(p, 'pyelo') === j && fait(p, 'pyelo')) p.h(j + 1, 'La fièvre tombe sous antibiotique. Le bolus a pris du retard.', null);
      if (p.f.bolus && p.f.bolus.j === j && !fait(p, 'uri') && !c0(p, 'pyelo') && j < 5) { p.c.pyelo = j + 1; p.h(j + 1, 'Pyélonéphrite : ' + (fait(p, 'ecbu') ? 'l’infection urinaire n’a pas été traitée avant le bolus.' : 'le bolus a été donné sans chercher d’infection.'), fait(p, 'ecbu') ? 'uri' : 'ecbu'); return; }
      if (j === 5 && !fait(p, 'irm')) p.h(5, 'La semaine se termine sans IRM, et sans diagnostic.', 'irm');
      else if (j === 5 && !fait(p, 'fond')) p.h(5, 'Elle repart sans traitement de fond ni rendez-vous au centre expert.', 'fond');
    },
  };

  // ───────────────────────── Chambre 16 : M. Collin ─────────────────────────
  const DOPA = '\\b(levodopa|l ?dopa|modopar|sinemet|carbidopa|benserazide|dopatherapie|antiparkinsonien\\w*|apomorphine)\\b', AGO = '\\b(ropinirole|requip|agonistes?( dopaminergiques?)?)\\b';
  const collin = {
    base: 'neuro-parkinson', ch: 16, motif: 'Maladie de Parkinson, bloqué depuis une gastro',
    dossier: ['Parkinson depuis 5 ans, bien équilibré. Gastro-entérite depuis vendredi : vomit ses comprimés, ne se lève plus.', 'Aux urgences : perfusion, et métoclopramide IV pour les vomissements, prescrit 3 fois par jour. Température 37,6 °C.', 'Traitement habituel noté « à revoir demain » : lévodopa 125 mg à 7 h, 11 h, 15 h et 19 h, ropinirole 8 mg le soir. Dernière prise gardée : samedi matin.', 'Créatinine 118 µmol/L (habituelle 85), potassium 3,5 mmol/L. Vit avec sa femme.'],
    ttt: ['Métoclopramide 10 mg IV, 3 fois par jour', 'Sérum salé 1 L par jour'],
    ordres: [
      { id: 'dopa', l: 'Lévodopa reprise, à ses heures', re: DOPA + '|\\btraitement (habituel|de fond|personnel|de ville|a domicile)\\b', lim: 1, pts: 4, crit: true, pq: 'Arrêter la lévodopa d’un coup peut tuer (rigidité, fièvre, destruction musculaire). On la redonne tout de suite, à ses heures à lui, forme dispersible ou sonde s’il vomit.', rep: 'Forme dispersible, maintenant, puis 11 h, 15 h et 19 h. J’ai mis des alarmes.' },
      { id: 'stopmet', l: 'Arrêt du métoclopramide', re: '\\b(metoclopramide|primperan|anti ?emetiques?|anti ?vomitifs?|metopimazine|vogalene)\\b', stop: true, lim: 1, pts: 3.5, crit: true, pq: 'Il bloque la dopamine dans le cerveau : interdit dans la maladie de Parkinson. La métopimazine aussi.', rep: 'Je décroche la perfusion tout de suite.' },
      { id: 'domp', l: 'Un antivomitif autorisé', re: '\\b(domperidone|motilium|ondansetron|zophren)\\b', lim: 1, pts: 1.5, pq: 'La dompéridone n’entre presque pas dans le cerveau (ECG pour le QT) ; l’ondansétron est possible, sauf avec l’apomorphine.', rep: 'Je le donne une demi-heure avant la lévodopa.' },
      { id: 'hydra', l: 'Réhydratation', re: '\\b(hydrat\\w*|rehydrat\\w*|serum|perfus\\w*|remplissage|nacl|potassium)\\b', lim: 1, pts: 1.5, pq: 'Trois jours de vomissements, rein touché, potassium limite.', rep: '2 litres sur 24 heures, avec du potassium.' },
      { id: 'iono', l: 'Ionogramme, créatinine, CPK', re: R.iono + '|\\bcpk\\b', exam: true, lim: 2, pts: 1.5, pq: 'Déshydratation, et recherche d’une destruction des muscles chez un patient rigide.' },
      { id: 'prev', l: 'Anticoagulation préventive', re: R.prev + '|' + R.hbpm, lim: 2, pts: 1, pq: 'Immobile et déshydraté.', rep: 'Injection à midi.' },
      { id: 'deglut', l: 'Test de déglutition', re: DEGLU + '|\\borthophon\\w*\\b', libre: true, lim: 2, pts: 1.5, pq: 'Les fausses routes sont fréquentes, surtout quand il est bloqué.', rep: 'Test fait une heure après sa lévodopa : il avale bien.' },
      { id: 'kine', l: 'Kinésithérapie et lever', re: R.kine, lim: 3, pts: 1.5, pq: 'Chaque jour au lit lui coûte de l’autonomie.', rep: 'Le kiné vient une heure après la lévodopa, quand il est débloqué.' },
      { id: 'ortst', l: 'Tension couché puis debout', re: '\\b(orthosta\\w*|couche (puis |et )?debout|hypotension|tension debout)\\b', lim: 3, pts: 1.5, pq: 'L’hypotension debout est fréquente, aggravée par la déshydratation et le ropinirole.', rep: '132 couché, 104 debout. Je lui mets des bas et je le lève en deux temps.' },
      { id: 'agon', l: 'Baisse ou arrêt du ropinirole', re: AGO, stop: true, baisse: true, de: 3, lim: 4, pts: 2.5, crit: true, pq: 'Il voit des choses qui n’existent pas : on cherche une cause (infection, globe), puis on baisse d’abord l’agoniste dopaminergique, pas la lévodopa.', tot: 'Le senior : « Pour l’instant, rends-lui son traitement. On ajustera ensuite. »', rep: 'Ropinirole diminué dès ce soir.' },
      { id: 'transit', l: 'Traiter la constipation', re: '\\b(laxatifs?|macrogol|movicol|constipation|transit|fibres)\\b', lim: 5, pts: 1, pq: 'Elle ralentit l’absorption de la lévodopa.', rep: 'Macrogol le matin.' },
      { id: 'educ', l: 'Liste des médicaments interdits, ne jamais arrêter', re: SANSARRET + '(' + EDUC + '|\\b(carte|liste|medicaments (interdits|contre indiques))\\b)', libre: true, lim: 5, pts: 2, pq: 'Pour lui, sa femme, son médecin et son pharmacien : pas de métoclopramide, pas de neuroleptique, et que faire s’il vomit.', rep: 'Sa femme a collé la liste sur la boîte à pharmacie.' },
      { id: 'rdv', l: 'Consultation avec son neurologue', re: RDV, de: 2, lim: 5, pts: 1, pq: 'Pour réévaluer le traitement après cet épisode.', rep: 'Rendez-vous dans trois semaines.' },
      { id: 'sortie', l: 'Sortie organisée', re: R.sortie, de: 4, lim: 5, pts: 1, si: p => fait(p, 'dopa') && !c0(p, 'akin'), pq: 'Il marche, il mange, son traitement est repris.' },
      { id: 'urg', l: 'Syndrome malin : réanimation et lévodopa', re: R.rea + '|' + DOPA + '|\\b(dantrolene|refroidi\\w*)\\b', lim: 5, pts: 3, crit: true, si: p => c0(p, 'akin') === p.auj, pq: 'Fièvre, rigidité extrême, conscience qui baisse : urgence vitale. Lévodopa par sonde ou apomorphine, refroidir, remplir, réanimation.', rep: 'La réanimation arrive. Je prépare la sonde et la lévodopa.' },
    ],
    examens: [
      { id: 'iono', l: 'Ionogramme, créatinine, CPK', re: R.iono + '|\\bcpk\\b', d: 90, txt: (p, j) => c0(p, 'akin') === j ? 'Na 149, K 5,6 mmol/L, créatinine 210 µmol/L, CPK 9 800 UI/L.' : j === 1 ? 'K 3,4 mmol/L, créatinine 116 µmol/L, CPK 420 UI/L.' : 'K 4,0 mmol/L, créatinine 88 µmol/L, CPK 150 UI/L.' },
      { id: 'ecg', l: 'ECG', re: R.ecg, d: 15, txt: () => 'Rythme sinusal, QT corrigé 420 ms.' },
      { id: 'ecbu', l: 'ECBU', re: '\\b(ecbu|bandelette|analyse d urines?)\\b', d: 120, txt: () => 'Stérile.' },
      { id: 'tdm', l: 'Imagerie du cerveau', re: '\\b(scanner|tdm|irm)\\b', d: 120, txt: () => 'Pas de saignement, pas de lésion récente.' },
    ],
    erreurs: [
      { id: 'metoc', l: 'Antivomitif interdit', re: '\\b(metoclopramide|primperan|metopimazine|vogalene)\\b', pen: 3, pq: 'Il bloque la dopamine dans le cerveau et fige le patient.' },
      { id: 'neurol', l: 'Neuroleptique', re: NLEP, pen: 3, pq: 'Interdit dans la maladie de Parkinson : rigidité, chute, syndrome malin. Seule la clozapine à petite dose a fait ses preuves, et rarement la quétiapine en pratique.' },
      { id: 'stopdopa', l: 'Lévodopa arrêtée', re: DOPA, stop: true, pen: 3, pq: 'Un arrêt brutal peut être mortel.', rep: 'J’arrête la lévodopa.' },
      { id: 'tot', l: 'Sortie trop tôt', re: R.sortie, pen: 1.5, si: (p, j) => j < 3, pq: 'Il ne marche pas encore et son traitement vient de changer.', rep: 'Le senior refuse.' },
    ],
    jour(p, j) {
      const ak = c0(p, 'akin') === j, bien = fait(p, 'dopa', j - 1);
      return { tr: ak ? '40,2 °C. Il est raide comme du bois, trempé, il ne répond presque plus.' : ['', 'Arrivé à 2 h. Figé dans son lit, il parle à peine. Un vomissement ce matin.', bien ? 'Il a tenu sa cuillère tout seul. Plus de vomissement.' : 'Toujours figé.', 'Il marche avec le kiné. Il a parlé à un chat, sur son lit, toute la nuit.', fait(p, 'agon') ? 'Il a bien dormi, pas de chat.' : 'Encore des visiteurs dans la chambre, dit-il. Il n’a pas peur.', 'Il est prêt, son chapeau sur la tête.'][j], alerte: ak,
        v: ak ? V(132, 172, 96, 30, 92, 40.2, 10) : V(j === 1 ? 92 : 74, j === 1 ? 112 : 130, 74, 16, 97, j === 1 ? 37.6 : 36.7),
        a: { q_repas: bien ? 'Oui, et j’ai tenu ma cuillère.' : 'Je n’arrive pas… à porter la cuillère.', q_marche: bien ? (j >= 3 ? 'Oui, avec le kiné. Des petits pas.' : 'Pas encore tout seul.') : 'Non. Mes pieds… sont collés.', q_vue: 'Oui.', sg_aeg: 'Je suis fatigué.', irradiation: bien ? 'Non.' : 'Partout, je suis raide.', motif: ak ? '…' : bien ? (j === 3 ? 'Je marche ! Par contre, il y a un chat dans ma chambre.' : 'Je me débloque. Ça fait du bien.') : 'Je suis… bloqué. Je ne peux… plus bouger.', debut: 'Vendredi, la gastro. J’ai tout vomi, même les cachets.', sg_neuro: bien ? 'Ça tremble un peu à droite, comme d’habitude.' : 'Je suis raide de partout.', sg_nausees: j === 1 ? 'Encore un peu.' : 'C’est fini.', sg_cognitif: j >= 3 && !fait(p, 'agon', j - 1) ? 'Le chat ? Gris. Il vient le soir. Je sais bien qu’il n’est pas vrai.' : 'La tête va bien.', sg_sommeil: 'Je bouge beaucoup la nuit, dit ma femme.', sg_digestif: 'Constipé, d’habitude.', traitements: 'La lévodopa quatre fois par jour, à l’heure pile. Et le ropinirole le soir. On ne me les a pas donnés ici.', sg_malaise: 'La tête me tourne quand je me lève.', com_annonce: 'Pourquoi on m’a laissé sans mes cachets ?' },
        salle: ak ? { somnolent: 0.7, percu: { ex_glasgow: 'Il ouvre les yeux quand tu l’appelles fort, marmonne des mots sans suite, et sa main se retire quand tu la pinces.' }, constats: { ex_glasgow: glas(10, 'Glasgow 10 (Y3 V3 M4).', 'Yeux à la voix 3, mots sans suite 3, retrait 4 : 10.', 'somnolent|confus|coma') } } : {},
        g: 'motif, ' + (j === 1 ? 'traitements:3=Demande son traitement et ses horaires, sg_nausees, ' : j >= 3 ? 'sg_cognitif:2=Cherche des hallucinations, sg_malaise, ' : 'sg_neuro, sg_digestif, ') + 'ex_constantes, ' + (ak ? 'ex_glasgow:3, ' : '') + 'ex_neuro:2, com_annonce=Lui explique ce qui s’est passé',
        evt: j === 3 && !ak ? { t: 440, txt: 'M. Collin parle encore à son chat imaginaire et se lève sans arrêt. Je lui donne de l’Haldol ?', id: 'neurol', ok: 'ropinirole|agoniste|clozapine|leponex|globe|ecbu|rassur|lumiere|stop' } : null };
    },
    nuit(p, j) {
      if (c0(p, 'akin') === j) return fait(p, 'urg') || (p.f.dopa && p.f.dopa.j === j) ? p.rea('Syndrome malin pris à temps : lévodopa par sonde en réanimation, la fièvre tombe.', p.c.cause) : p.mort('Syndrome malin : fièvre, destruction des muscles, arrêt cardiaque.', 'urg');
      const err = ['neurol', 'metoc', 'stopdopa'].find(i => p.e[i] && p.e[i].j === j);
      if (j < 5 && (err || (j === 1 && !fait(p, 'dopa')))) { p.c.akin = j + 1; p.c.cause = err || 'dopa'; p.h(j + 1, 'Syndrome malin, fièvre à 40 °C : ' + { neurol: 'un neuroleptique a bloqué la dopamine.', metoc: 'le métoclopramide a bloqué la dopamine.', stopdopa: 'la lévodopa a été arrêtée d’un coup.', dopa: 'il n’a pas reçu sa lévodopa depuis samedi.' }[p.c.cause], p.c.cause); return; }
      if (j === 1 && !fait(p, 'stopmet')) p.h(2, 'Encore très raide malgré la lévodopa : le métoclopramide continue de la bloquer.', 'stopmet');
      if (j === 4 && !fait(p, 'agon')) p.h(5, 'Il s’est levé la nuit pour suivre son chat et il est tombé. Pas de fracture.', 'agon');
    },
  };

  return { nom: 'Neurologie', ic: '🧠', etage: '1', loc: 'neurologie', patients: { roussel, saidi, marchand, hubert, chevalier, collin }, sources: [
    ['AVC et fibrillation atriale', 'essais ELAN et OPTIMAS, analyse CATALYST 2025'], ['Syndrome de Guillain-Barré', 'EAN/PNS 2023'], ['Méningite bactérienne', 'SPILF 2018'], ['Myasthénie', 'PNDS 2015'], ['Sclérose en plaques', 'critères de McDonald 2024 ; Vidal Recos'], ['Maladie de Parkinson', 'Vidal Recos'],
  ] };
})();
