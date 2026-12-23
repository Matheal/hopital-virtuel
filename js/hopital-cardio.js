// Hôpital vivant : le service de cardiologie. Même format que js/hopital-cas.js (lire son en-tête).
// En plus : libre = l'ordre compte quel que soit le verbe (« pas d'effort » comme « repos strict ») ; evt.garde = il fallait continuer (répondre « non » est juste).
HOPITAL.cardio = (() => {
  const { signe, rien, COEUR, JUG, NEURO, DEFICIT } = Constat.outils, { V, fait, c0, K, R, NORMAL } = HOPITAL.outils, C = Constat;
  const BB = '\\b(betabloqu\\w*|beta bloqu\\w*|bisoprolol|carvedilol|nebivolol|metoprolol|atenolol|propranolol|bisoce|detensiel|cardensiel)\\b';
  const SCOPE = '\\b(scop\\w*|telemetrie|monitor\\w*|usic|soins intensifs|surveillance (continue|rythmique|rapprochee))\\b';
  const ETT = '\\b(ett|echo ?cardio\\w*|echographie\\w* (cardiaque|du coeur|transthoracique|de controle)|echo (cardiaque|du coeur|de controle|transthoracique))\\b', CORO = '\\b(coro|corona?rographie\\w*|coronaro\\w*|catheterisme|angioplastie|stent)\\b';
  const EDUC = '\\b(education\\w*|eduquer|informer?|information|conseils?|expliquer?|carnet|consignes?)\\b', RDV = '((consult\\w*|rdv|rendez vous|suivi|revoir|revue?|controle).*(cardio\\w*|rythmo\\w*|medecin|semaines?|mois|jours)|cardiologue)';
  const RALENTIS = '\\b(verapamil|isoptine|diltiazem|tildiem|flecaine|flecainide|propafenone|cibenzoline)\\b', SGLT = '\\b(i?sglt2|gliflozin\\w*|dapagliflozin\\w*|empagliflozin\\w*|forxiga|jardiance)\\b';
  const THROMB = '\\b(thromboly\\w*|fibrinoly\\w*|alteplase|tenecteplase|metalyse|actilyse)\\b', ANTITHR = '\\b(aspirine|aspegic|kardegic|ticagrelor|brilique|prasugrel|efient|clopidogrel|plavix|antiagregants?|anti ?agregants?|anti ?plaquettaires?|cachets)\\b';
  const jugNormal = rien({ nom: 'Jugulaires', attendu: 'Pas de turgescence jugulaire.', sujet: JUG, anomalies: 'turgescen\\w*|reflux hepato( jugulaire)?|rhj|gonfle\\w*|dilate\\w*', ok: 'plates?|non (turgescentes?|visibles?)' });
  const basesCrep = { ...K.crepitants, attendu: 'Crépitants des deux bases.' };
  const deficitD = signe({ nom: 'Examen neurologique', attendu: 'Déficit moteur du côté droit.', sujet: NEURO + '|bras|jambe|chute', exige: true, mots: DEFICIT + '|tombe|chute du bras', contre: [['gauche', 'Le déficit était du côté droit.']], plus: [['droite?', 'Il fallait préciser le côté : à droite.']] });

  // ───────────────────────── Chambre 41 : M. Perrin ─────────────────────────
  const perrin = {
    base: 'cardio-nstemi', ch: 41, motif: 'Douleurs dans la poitrine, troponine qui monte',
    dossier: ['Trois crises de douleur hier matin, de 10 à 15 minutes. Monté des urgences tard dans la nuit : les prescriptions du service restent à faire.', 'ECG : sous-décalage du ST en latéral. Troponine : 68 puis 142 ng/L en une heure. Échographie : le bord latéral du cœur bouge moins bien, FEVG 55 %.', 'Diabète de type 2, hypertension, cholestérol. Ancien fumeur. Son frère a fait un infarctus à 55 ans.', 'Créatinine 84 µmol/L, Hb 14,1 g/dL, plaquettes 220 G/L. LDL 1,3 g/L. Poids 82 kg. Pas d’allergie.'],
    ttt: ['Metformine 1 000 mg, 2 fois par jour', 'Amlodipine 5 mg par jour', 'Atorvastatine 10 mg par jour'],
    ordres: [
      { id: 'aspirine', l: 'Aspirine', re: '\\b(aspirine|aspegic|kardegic|acide acetylsalicylique|aas)\\b|\\b(double )?(anti ?agreg\\w*|anti ?plaquettaires?)', lim: 1, pts: 3, crit: true, pq: 'Dès le diagnostic de syndrome coronarien : une dose de charge, puis 75 à 100 mg par jour, à vie.', rep: 'Dose de charge tout de suite, puis 75 mg tous les jours.' },
      { id: 'antico', l: 'Anticoagulation', re: '\\b(fondaparinux|arixtra|anticoag\\w*|hbpm|heparin\\w*|enoxaparin\\w*|lovenox|hnf)\\b', lim: 1, pts: 2.5, crit: true, pq: 'Elle s’ajoute à l’aspirine jusqu’à la coronarographie (fondaparinux ou héparine), puis on l’arrête si l’angioplastie s’est bien passée.', rep: 'Je l’injecte maintenant.' },
      { id: 'coro', l: 'Coronarographie dans les 24 heures', re: CORO, exam: true, lim: 1, pts: 3, crit: true, pq: 'Troponine qui monte et ST modifié : risque élevé. La coronarographie se fait pendant l’hospitalisation, de préférence dans les 24 heures.' },
      { id: 'scope', l: 'Surveillance sous scope', re: SCOPE + '|\\becg\\b.*\\b(douleur|repet\\w*|quotidien|tous les jours)', lim: 1, pts: 1, pq: 'Les troubles du rythme graves surviennent surtout dans les premières 24 heures. Un ECG est refait à chaque douleur.', rep: 'Il est scopé, alarmes réglées.' },
      { id: 'dapt', l: 'Double antiagrégation pendant 12 mois', re: '\\b(ticagrelor|brilique|prasugrel|efient|clopidogrel|plavix|p2y12|double antiagreg\\w*|double anti ?plaquettaire|bitherapie antiagreg\\w*|dapt)\\b', de: 2, lim: 3, pts: 2.5, crit: true, si: p => fait(p, 'coro', 2), pq: 'Un stent se bouche si l’on arrête trop tôt : aspirine et ticagrélor (ou prasugrel) pendant 12 mois en général.', tot: 'Le cardiologue interventionnel préfère voir les coronaires avant de donner un deuxième antiagrégant.', rep: 'Je poursuis le ticagrélor, 90 mg matin et soir.' },
      { id: 'statine', l: 'Statine à forte dose', re: '\\b(statines?|atorvastatine|tahor|rosuvastatine|crestor|hypolipemiant|ezetimibe)\\b', lim: 3, pts: 2, baisse: false, pq: 'Atorvastatine 80 mg quel que soit le cholestérol de départ, objectif LDL sous 0,55 g/L. Sinon, on ajoute l’ézétimibe.', rep: 'Atorvastatine 80 mg ce soir.' },
      { id: 'iec', l: 'IEC (ou sartan)', re: '\\b(iec|ramipril|perindopril|triatec|coversyl|inhibiteurs? de l enzyme|sartans?|ara ?2|valsartan)\\b', lim: 4, pts: 1.5, pq: 'Recommandé ici : coronarien, diabétique et hypertendu.', rep: 'Première petite dose demain matin, je surveille la tension.' },
      { id: 'iono', l: 'Contrôle de la créatinine après l’iode', re: R.iono, exam: true, de: 2, lim: 4, pts: 1, pq: 'Diabète, produit de contraste et IEC : on vérifie le rein et le potassium, aussi pour la metformine.' },
      { id: 'readap', l: 'Réadaptation cardiaque', re: '\\b(readaptation|rehabilitation|reeducation|ssr|smr)\\b', lim: 5, pts: 2, pq: 'Elle diminue la mortalité après un infarctus. On la programme avant la sortie.', rep: 'Le dossier part cet après-midi.' },
      { id: 'diab', l: 'Équilibre du diabète', re: '\\b(hba1c|hemoglobine glyquee|diabet\\w*|glp ?1|liraglutide|semaglutide)\\b|' + SGLT, lim: 5, pts: 1, pq: 'Doser l’HbA1c. Une gliflozine ou un analogue du GLP-1 protège le cœur d’un diabétique coronarien.', rep: 'Noté, je fais aussi l’HbA1c.' },
      { id: 'educ', l: 'Éducation : ne jamais arrêter seul, appeler le 15', re: EDUC + '|\\b(15|samu|ne (jamais|pas) arreter)\\b', lim: 5, pts: 1.5, pq: 'Il doit connaître ses antiagrégants, ne jamais les arrêter sans cardiologue, et appeler le 15 si la douleur revient.', rep: 'L’infirmier·e d’éducation passera le voir.' },
      { id: 'sortie', l: 'Sortie organisée', re: R.sortie, de: 3, lim: 5, pts: 1.5, si: p => fait(p, 'coro') && !c0(p, 'stent'), pq: 'Artère ouverte, pas de complication, traitement en place : il peut rentrer.' },
    ],
    examens: [
      { id: 'coro', l: 'Coronarographie', re: CORO, d: 240, txt: () => 'Par l’artère radiale : rétrécissement de 90 % de l’artère circonflexe, un stent actif posé. Bon résultat. Dose de charge de ticagrélor donnée en salle. Les autres artères sont peu atteintes.' },
      { id: 'tropo', l: 'Troponine', re: '\\btropo\\w*\\b', d: 60, txt: (p, j) => c0(p, 'stent') === j ? 'Troponine 8 400 ng/L.' : j === 1 ? 'Troponine 410 ng/L.' : 'Troponine en baisse.' },
      { id: 'ecg', l: 'ECG', re: R.ecg, d: 15, txt: (p, j) => c0(p, 'stent') === j ? 'Sus-décalage du ST en V5, V6, DI et aVL.' : c0(p, 'recid') === j ? 'Sous-décalage du ST plus profond qu’à l’arrivée, de V3 à V6.' : 'Rythme sinusal. Ondes T négatives en DI et aVL, ST revenu à la normale.' },
      { id: 'ett', l: 'Échographie cardiaque', re: ETT, d: 120, txt: () => 'FEVG 55 %, bord latéral un peu moins mobile. Pas de valve abîmée, pas d’épanchement.' },
      { id: 'iono', l: 'Ionogramme et créatinine', re: R.iono, d: 90, txt: (p, j) => `K 4,${j}, créatinine ${j === 1 ? 84 : 90} µmol/L.` },
    ],
    erreurs: [
      { id: 'lyse', l: 'Thrombolyse', re: THROMB, pen: 3, pq: 'Sans sus-décalage du ST, la thrombolyse n’apporte rien et fait saigner.', rep: 'Le senior m’arrête tout de suite : pas de thrombolyse sans sus-décalage du ST.' },
      { id: 'stopdapt', l: 'Arrêt des antiagrégants', re: ANTITHR, stop: true, pen: 3, si: p => fait(p, 'coro'), pq: 'Dans les semaines qui suivent la pose, arrêter les antiagrégants peut boucher le stent d’un coup. Un petit saignement se comprime.', rep: 'D’accord, je ne lui donne plus.' },
      { id: 'ains', l: 'Anti-inflammatoire', re: R.ains, pen: 2, pq: 'Un AINS après un infarctus augmente le risque de récidive et de saignement.' },
      { id: 'tot', l: 'Sortie avant la coronarographie', re: R.sortie, pen: 2, si: p => !fait(p, 'coro'), pq: 'L’artère était encore presque bouchée.', rep: 'Le senior refuse : il n’a pas encore eu sa coronarographie.' },
    ],
    jour(p, j) {
      const re = c0(p, 'recid') === j, st = c0(p, 'stent') === j, mal = re || st, ap = fait(p, 'coro', j - 1);
      return { tr: st ? 'Douleur violente depuis 6 h, il est gris et en sueur. Il ne prend plus ses antiagrégants.' : re ? 'La douleur est revenue à 5 h et ne passe pas. Il transpire.' : ['', 'Monté à 3 h du matin. Pas de douleur depuis. Rien n’a encore été donné pour le cœur.', ap ? 'Bonne nuit. Petit pansement au poignet, pouls présent.' : 'Une gêne vers minuit, partie toute seule.', 'Il a marché dans le couloir sans douleur.', 'Il demande s’il pourra refaire du vélo.', 'Il attend de savoir s’il peut rentrer.'][j], alerte: mal,
        v: mal ? V(108, st ? 98 : 104, 64, 24, 93, 36.8) : [0, V(76, 144, 84, 16, 97, 36.7), V(72, 138, 82, 15, 97, 36.8), V(70, 134, 80, 15, 98, 36.7), V(68, 130, 78, 15, 98, 36.6), V(66, 128, 78, 15, 98, 36.6)][j],
        a: { motif: mal ? 'Ça serre, c’est comme hier mais en pire…' : ap ? 'Je n’ai plus mal. On m’a réparé une artère, c’est ça ?' : 'Je n’ai plus mal depuis hier.', debut: mal ? 'Vers 5 ou 6 heures, ça ne s’arrête pas.' : 'C’était hier matin, trois fois.', localisation: mal ? 'Au milieu de la poitrine.' : 'Plus de douleur.', intensite: mal ? '8 sur 10.' : '0 sur 10.', sg_sueurs: mal ? 'Oui, je suis trempé.' : 'Non.', sg_dyspnee: mal ? 'Je respire mal.' : 'Non, je respire bien.', traitements: ap ? 'De l’aspirine et un autre contre les caillots, je crois. Je dois les prendre longtemps ?' : 'Metformine, amlodipine, et de l’atorvastatine.' },
        salle: {}, g: 'motif, localisation=Demande si la douleur est revenue, sg_dyspnee, ex_constantes, ex_ac:2, ex_ap, ' + (ap && !mal ? 'traitements=Vérifie ce qu’il sait de son traitement, ' : 'fdr_cv, ') + 'com_annonce=Lui explique ce qui se passe',
        evt: j === 3 && fait(p, 'coro', 2) ? { t: 300, txt: 'M. Perrin a un petit bleu au poignet et saigne un peu des gencives. Il ne veut plus de ses cachets contre les caillots. Je les arrête ?', id: 'stopdapt', garde: 'Tu as raison, je lui explique et je continue.', ok: 'compress|continu|poursui|expliqu|garde|brosse' } : null };
    },
    nuit(p, j) {
      if (p.e.stopdapt && p.e.stopdapt.j === j && j < 5 && !c0(p, 'stent')) { p.c.stent = j + 1; p.h(j + 1, 'Le stent s’est bouché : les antiagrégants avaient été arrêtés.', 'stopdapt'); return; }
      if (c0(p, 'stent') === j) return p.rea('Nouvel infarctus : stent débouché en urgence, il part en réanimation.', 'stopdapt');
      if (c0(p, 'recid') === j && !fait(p, 'coro')) return p.mort('Fibrillation ventriculaire dans la nuit, sur une artère jamais débouchée.', 'coro');
      if (j === 1 && !(fait(p, 'aspirine') && fait(p, 'coro'))) { const a = fait(p, 'coro'); p.c.recid = a ? 0 : 2; p.h(2, a ? 'Il est passé en coronarographie sans aspirine préalable : elle a été donnée en urgence dans la salle.' : 'La douleur est revenue dans la nuit : l’artère n’a pas été ouverte' + (fait(p, 'aspirine') ? '.' : ', et il n’a pas reçu d’aspirine.'), a ? 'aspirine' : 'coro'); }
      if (j === 5 && !fait(p, 'statine')) p.h(5, 'Il termine la semaine sans statine à forte dose : son risque de récidive reste plus élevé.', 'statine');
    },
  };

  // ───────────────────────── Chambre 42 : M. Rousseau ─────────────────────────
  const PM = '\\b(pace ?maker\\w*|stimulateur\\w*|pile|implantation|stimulation (definitive|cardiaque definitive))\\b';
  const stable = p => fait(p, 'pm');
  const rousseau = {
    base: 'cardio-bav', ch: 42, motif: 'Malaises brutaux, cœur trop lent',
    dossier: ['Trois pertes de connaissance hier, d’un coup, sans prévenir. Il s’est cogné le front. Aucun scanner n’a été fait.', 'ECG : bloc auriculo-ventriculaire complet, ventricules à 40 par minute. Potassium 4,4 mmol/L, troponine et TSH normales, créatinine 96 µmol/L.', 'Hypertension, glaucome. Vit avec son épouse.', 'Arrivé avec une perfusion d’isoprénaline et des électrodes de stimulation externe en place.'],
    ttt: ['Isoprénaline à la seringue électrique', 'Bisoprolol 5 mg par jour', 'Timolol collyre, 1 goutte matin et soir', 'Amlodipine 5 mg par jour'],
    ordres: [
      { id: 'stopbb', l: 'Arrêt du bisoprolol', re: BB, stop: true, lim: 1, pts: 3, crit: true, pq: 'Un bêtabloquant ralentit la conduction : c’est la première cause réversible à écarter.', rep: 'Bisoprolol arrêté.' },
      { id: 'stopcol', l: 'Arrêt du collyre au timolol', re: '\\b(timolol|timoptol|collyres?|gouttes?)\\b', stop: true, lim: 1, pts: 2.5, crit: true, pq: 'Le timolol est un bêtabloquant : même en gouttes, il passe dans le sang et ralentit le cœur. On l’oublie souvent.', rep: 'Je range le collyre et je préviens sa femme.' },
      { id: 'scope', l: 'Scope et stimulation externe prête', re: SCOPE + '|\\b(stimulation (externe|transcutanee)|electrodes?|patchs?|sonde d entrainement|entrainement electrosystolique|sees)\\b', lim: 1, pts: 1.5, crit: true, pq: 'Le rythme de secours peut s’arrêter à tout moment : il reste scopé, de quoi le stimuler à côté de lui.', rep: 'Scope en place, électrodes collées, appareil vérifié.' },
      { id: 'tdm', l: 'Scanner cérébral', re: '\\b(scanner|tdm)\\b', exam: true, lim: 1, pts: 2, pq: 'Perte de connaissance, choc sur la tête, plus de 65 ans : on cherche un saignement.' },
      { id: 'rythmo', l: 'Avis du rythmologue', re: '\\b(rythmolog\\w*|electrophysiolog\\w*|avis (cardio\\w*|specialis\\w*))\\b', lim: 2, pts: 1.5, pq: 'Un bloc complet se discute avec le rythmologue dès l’arrivée.', rep: 'Le rythmologue est d’accord : on attend que le bêtabloquant s’élimine, puis on refait un ECG.' },
      { id: 'ecg', l: 'ECG de contrôle à distance du bêtabloquant', re: R.ecg, exam: true, de: 2, lim: 3, pts: 1.5, pq: 'Il montre si le bloc a disparu avec le médicament. S’il persiste, la cause est dans le tissu de conduction.' },
      { id: 'pm', l: 'Pacemaker définitif', re: PM, de: 3, lim: 3, pts: 3, crit: true, pq: 'Le bloc complet persiste sans cause réversible : pacemaker, même s’il ne fait plus de malaise.', tot: 'Le rythmologue : « Attendons 48 heures, le temps que le bêtabloquant s’élimine. S’il ne récupère pas, on l’implante. »', rep: 'Il passe au bloc cet après-midi. L’isoprénaline sera arrêtée juste après.' },
      { id: 'sonde', l: 'Stimulation temporaire en urgence', re: PM + '|' + R.rea + '|\\b(sonde\\w*|stimul\\w*|entrainement|rythmolog\\w*|isoprenaline|isuprel)\\b', lim: 5, pts: 3, crit: true, si: p => c0(p, 'pause') && !stable(p), pq: 'Une pause de 8 secondes : il ne peut plus attendre. Sonde d’entraînement dans le ventricule droit, sans délai.', rep: 'Le rythmologue pose une sonde d’entraînement tout de suite. Son pouls remonte à 60.' },
      { id: 'rx', l: 'Radiographie de contrôle après la pose', re: R.rx, exam: true, de: 3, lim: 4, pts: 1, si: p => stable(p), pq: 'Elle vérifie la place des sondes et l’absence de pneumothorax.' },
      { id: 'ophta', l: 'Autre traitement du glaucome', re: '\\b(ophtalm\\w*|prostaglandines?|latanoprost|xalatan|autre collyre|glaucome)\\b', lim: 5, pts: 1.5, pq: 'Le glaucome doit rester traité, sans bêtabloquant : avis ophtalmologique.', rep: 'L’ophtalmologue propose un collyre à la prostaglandine.' },
      { id: 'educ', l: 'Carnet du pacemaker et conseils', re: EDUC + '|\\b(cicatrice|carte)\\b', de: 3, lim: 5, pts: 1, si: p => stable(p), pq: 'Carnet sur lui, surveillance de la cicatrice, consultation de contrôle du boîtier.', rep: 'Je lui donne son carnet et je montre la cicatrice à sa femme.' },
      { id: 'sortie', l: 'Sortie organisée', re: R.sortie, de: 4, lim: 5, pts: 1.5, si: p => stable(p), pq: 'Pacemaker en place et contrôlé : il peut rentrer.' },
    ],
    extra: [{ id: 'atropine', l: 'Atropine', re: '\\batropine\\b', rep: 'Essayée aux urgences, sans effet : le bloc est trop bas.' }],
    examens: [
      { id: 'tdm', l: 'Scanner cérébral', re: '\\b(scanner|tdm)\\b', d: 90, txt: () => 'Pas de saignement dans le crâne. Hématome sous la peau du front.' },
      { id: 'ecg', l: 'ECG', re: R.ecg, d: 15, txt: (p, j) => fait(p, 'pm', j - 1) || fait(p, 'sonde', j - 1) ? 'Rythme électro-entraîné à 70 par minute, chaque spike est suivi d’un QRS.' : `Bloc auriculo-ventriculaire complet, ventricules à ${j === 1 ? 42 : 38} par minute.` },
      { id: 'rx', l: 'Radiographie de thorax', re: R.rx, d: 60, txt: p => stable(p) ? 'Boîtier en place, sondes bien positionnées. Pas de pneumothorax.' : 'Cœur un peu gros, poumons clairs.' },
      { id: 'iono', l: 'Ionogramme et créatinine', re: R.iono, d: 90, txt: () => 'K 4,3 mmol/L, créatinine 94 µmol/L.' },
      { id: 'ett', l: 'Échographie cardiaque', re: ETT, d: 120, txt: () => 'FEVG 60 %. Anneaux des valves calcifiés.' },
    ],
    erreurs: [
      { id: 'colly', l: 'Collyre bêtabloquant poursuivi', re: '^(?!.*\\b(autre|ophtalm\\w*|sans|remplac\\w*|prostaglandine\\w*|latanoprost)\\b).*\\b(timolol|timoptol|collyre|gouttes)\\b', pen: 3, pq: 'Le timolol est un bêtabloquant : il entretient le bloc.', rep: 'Je lui mets ses gouttes.', si: p => !stable(p) },
      { id: 'brady', l: 'Médicament qui ralentit le cœur', re: BB + '|' + RALENTIS + '|\\b(digoxine|amiodarone|cordarone|ivabradine)\\b', pen: 3, pq: 'Contre-indiqué en cas de bloc complet sans pacemaker : le cœur peut s’arrêter.', si: p => !stable(p) },
      { id: 'stopiso', l: 'Arrêt de l’isoprénaline trop tôt', re: '\\b(isoprenaline|isuprel)\\b', stop: true, pen: 3, pq: 'C’est elle qui maintient son pouls tant qu’il n’est pas appareillé.', si: p => !stable(p), rep: 'J’arrête la seringue.' },
    ],
    jour(p, j) {
      const pa = c0(p, 'pause') === j, pm = fait(p, 'pm', j - 1), so = !pm && fait(p, 'sonde', j - 1);
      return { tr: pa ? 'Il a fait une pause de 8 secondes à 4 h : perte de connaissance, stimulation externe. Il a mal à chaque choc.' : pm ? (j === 4 ? 'Pacemaker posé hier. Pansement propre, pouls à 70.' : 'Aucun malaise. Il s’est levé seul.') : so ? 'La sonde fonctionne bien, pouls à 60. Il doit rester allongé.' : ['', 'Pouls entre 38 et 42 toute la nuit sous isoprénaline. Pas de nouveau malaise.', 'Toujours lent, autour de 40. Il a bien dormi.', 'Pas de malaise, mais le pouls reste à 38.', 'Pouls à 36, il a la tête qui tourne dès qu’il s’assoit.', 'Toujours lent. Il se fatigue pour manger.'][j], alerte: pa,
        v: pa ? V(30, 82, 44, 22, 93, 36.5, 14) : pm ? V(70, 134, 74, 16, 97, 36.7) : so ? V(60, 124, 66, 16, 96, 36.7) : [0, V(42, 118, 54, 18, 96, 36.6), V(40, 116, 54, 17, 96, 36.7), V(38, 112, 52, 18, 96, 36.6), V(36, 104, 50, 20, 95, 36.6), V(36, 102, 48, 20, 95, 36.6)][j],
        a: { motif: pa ? 'Je suis encore parti d’un coup cette nuit…' : pm ? 'Je me sens bien. Ça tire un peu sous la clavicule.' : so ? 'Je me sens mieux, mais je n’ai pas le droit de bouger.' : 'Pas de nouveau malaise, mais je suis très fatigué.', debut: 'Les malaises, c’était avant-hier.', sg_malaise: pa ? 'Oui, d’un coup, sans rien sentir venir.' : pm ? 'Non, plus rien.' : 'Pas depuis que je suis ici.', sg_dyspnee: pm ? 'Non, ça va.' : 'Dès que je me lève.', localisation: pm ? 'Juste la cicatrice.' : 'Je n’ai pas mal à la poitrine. Le front, un peu.', traitements: 'Le bisoprolol, l’amlodipine, et mes gouttes pour les yeux.', ex_ac: pm || so ? 'Bruits du cœur réguliers.' : 'Bradycardie régulière.' },
        salle: pm || so ? { constats: { ex_ac: C.coeurNormal } } : {},
        g: 'motif, sg_malaise, ' + (j === 1 ? 'traitements:2=Demande tous ses traitements, gouttes comprises, ' : '') + 'sg_dyspnee, ex_constantes, ex_ac:2, ' + (j === 1 ? 'ex_neuro=Examen neurologique (il s’est cogné la tête), ' : '') + 'com_annonce=Lui explique la suite',
        evt: j === 1 ? { t: 240, txt: 'La femme de M. Rousseau a apporté ses gouttes pour le glaucome. C’est l’heure, je les lui mets ?', id: 'colly', ok: 'ophtalm|prostaglandine|latanoprost|stop' } : null };
    },
    nuit(p, j) {
      if (c0(p, 'pause') === j) return stable(p) || fait(p, 'sonde') ? p.h(j + 1, stable(p) ? 'Le pacemaker a été posé après la pause : plus aucun malaise.' : 'La sonde d’entraînement tient son cœur à 60 par minute.', null) : p.mort('Arrêt cardiaque dans la nuit : le cœur ne s’est pas remis à battre seul.', 'pm');
      if (stable(p) || fait(p, 'sonde')) { if (j === 5 && !stable(p)) p.h(5, 'La semaine se termine avec une sonde provisoire : le pacemaker n’est toujours pas posé.', 'pm'); return; }
      const err = ['colly', 'brady', 'stopiso'].find(i => p.e[i] && p.e[i].j === j);
      if (j < 5 && err) { p.c.pause = j + 1; p.h(j + 1, 'Pause de 8 secondes : ' + { colly: 'le timolol en collyre ralentit aussi le cœur.', brady: 'il a reçu un médicament qui ralentit le cœur.', stopiso: 'l’isoprénaline avait été arrêtée.' }[err], err); return; }
      if (j === 1 && !fait(p, 'stopbb')) { p.c.pause = 2; p.h(2, 'Pause de 8 secondes : le bisoprolol n’avait pas été arrêté.', 'stopbb'); return; }
      if (j === 3) { p.c.pause = 4; p.h(4, 'Pause de 8 secondes : le bloc persistait et le pacemaker n’était pas posé.', 'pm'); }
    },
  };

  // ───────────────────────── Chambre 43 : Mme Blanc ─────────────────────────
  const AOD = '\\b(aod|naco|apixaban|eliquis|rivaroxaban|xarelto|dabigatran|pradaxa|edoxaban)\\b|^(?!.*(preventi(f|fs|ve|ves)|prophyla\\w*|4 ?000|0 4\\b|40 ?mg)).*\\b(anticoag\\w*|hbpm|heparin\\w*|enoxaparin\\w*|lovenox|innohep|tinzaparin\\w*|avk|warfarine|coumadine|fluindione)\\b';
  const blanc = {
    base: 'cardio-fa', ch: 43, motif: 'Palpitations, fibrillation atriale rapide',
    dossier: ['Palpitations depuis dimanche 21 h, arrivée lundi à l’aube. Fibrillation atriale à 130 par minute, bien tolérée.', 'Hypertension, diabète de type 2. Pas d’AVC. Un verre de vin par jour.', 'Potassium 4,1 mmol/L, créatinine 82 µmol/L (clairance 64 mL/min), NFS normale, troponine négative. Poids 72 kg.', 'Aucun traitement n’a encore été commencé pour la fibrillation.'],
    ttt: ['Ramipril 5 mg par jour', 'Metformine 1 000 mg, 2 fois par jour'],
    ordres: [
      { id: 'aod', l: 'Anticoagulation à dose efficace', re: AOD + '|' + R.curatif, lim: 1, pts: 3.5, crit: true, pq: 'CHA₂DS₂-VA à 3 (âge, hypertension, diabète) : anticoagulant oral direct, par exemple apixaban 5 mg matin et soir. C’est lui qui évite l’AVC.', rep: 'Premier comprimé ce matin.' },
      { id: 'freq', l: 'Ralentir le cœur', re: BB + '|\\b(verapamil|isoptine|diltiazem|tildiem|digoxine|ralenti\\w*|(controle\\w*|baiss\\w*|diminu\\w*) (de |du )?(la |le )?(frequence|rythme|pouls))\\b', libre: true, lim: 1, pts: 2.5, crit: true, pq: 'On vise d’abord moins de 110 par minute au repos. FEVG normale : bêtabloquant, ou vérapamil ou diltiazem à la place.', rep: 'Bisoprolol 2,5 mg donné, je reprends le pouls dans deux heures.' },
      { id: 'ett', l: 'Échographie cardiaque', re: ETT + '|\\becho\\w*$', exam: true, lim: 2, pts: 2, pq: 'Elle cherche une valve abîmée et mesure la force du cœur : cela change les traitements possibles.' },
      { id: 'tsh', l: 'Dosage de la TSH', re: '\\b(tsh|thyroid\\w*)\\b', exam: true, lim: 2, pts: 1.5, pq: 'L’hyperthyroïdie est une cause classique de fibrillation atriale.' },
      { id: 'eto', l: 'Pas de cardioversion sans ETO ou 3 semaines d’anticoagulant', re: '\\b(eto|(trans) ?(oesophag\\w*)|voie oesophagienne|(3|trois) semaines?|21 jours)\\b', lim: 5, de: 1, pts: 2, libre: true, pq: 'Plus de 24 heures de fibrillation : un caillot a pu se former. On régularise après une ETO sans caillot, ou après 3 semaines d’anticoagulant.', rep: 'C’est noté : la cardioversion sera programmée dans ces conditions.' },
      { id: 'fdr', l: 'Facteurs favorisants : alcool, poids, apnées du sommeil', re: '\\b(alcool|apnees?|saos|sas|polygraphie|polysomnographie|surpoids|perte de poids|facteurs? (de risque|favorisants?))\\b', libre: true, lim: 5, pts: 1.5, pq: 'Corriger ces facteurs diminue les récidives.', rep: 'Je lui donne le questionnaire sur le sommeil et la fiche alcool.' },
      { id: 'educ', l: 'Éducation à l’anticoagulant', re: EDUC, lim: 5, pts: 1.5, pq: 'Ne pas sauter de prise, pas d’anti-inflammatoire, carte sur elle, signes de saignement.', rep: 'Je lui remets la carte et j’en parle avec elle.' },
      { id: 'rdv', l: 'Consultation de cardiologie', re: RDV, de: 2, lim: 5, pts: 1, pq: 'Pour décider de la cardioversion et vérifier la tolérance du traitement.', rep: 'Le rendez-vous est pris.' },
      { id: 'sortie', l: 'Sortie organisée', re: R.sortie, de: 3, lim: 5, pts: 1.5, si: p => fait(p, 'aod') && fait(p, 'freq'), pq: 'Cœur ralenti, anticoagulant en place et compris : la suite se fait en consultation.' },
      { id: 'avc', l: 'Alerte AVC : IRM et neurovasculaire tout de suite', re: '\\b(irm|scanner|tdm|neurolog\\w*|neurovasculaire|unv|alerte|thrombectomie|thromboly\\w*)\\b', lim: 5, pts: 3, crit: true, si: p => c0(p, 'avc'), pq: 'Déficit brutal : chaque minute compte. Imagerie et appel du neurologue immédiatement.', rep: 'J’appelle l’alerte AVC, le brancard arrive.' },
    ],
    examens: [
      { id: 'ett', l: 'Échographie cardiaque', re: ETT + '|\\becho\\w*$', d: 120, txt: () => 'FEVG 60 %, oreillette gauche un peu dilatée, pas de valve abîmée.' },
      { id: 'tsh', l: 'TSH', re: '\\b(tsh|thyroid\\w*)\\b', d: 180, txt: () => 'TSH 1,8 mUI/L : normale.' },
      { id: 'eto', l: 'Échographie par l’œsophage', re: '\\b(eto|(trans) ?(oesophag\\w*)|voie oesophagienne)\\b', d: 180, txt: p => fait(p, 'aod', p.auj - 1) ? 'Pas de caillot dans l’auricule gauche.' : 'Sang très ralenti dans l’auricule gauche : un caillot ne peut pas être exclu.' },
      { id: 'ecg', l: 'ECG', re: R.ecg, d: 15, txt: (p, j) => `Fibrillation atriale, ventricules à ${fait(p, 'freq', j - 1) ? 80 : 128} par minute.` },
      { id: 'iono', l: 'Ionogramme et créatinine', re: R.iono, d: 90, txt: () => 'K 4,2 mmol/L, créatinine 80 µmol/L.' },
    ],
    erreurs: [
      { id: 'cee', l: 'Cardioversion sans précaution', re: '^(?!.*\\b(eto|oesophag\\w*|semaines?|apres|21 jours)\\b).*\\b(cardioversion|choc electrique|cee|amiodarone|cordarone|flecain\\w*)\\b', si: p => !fait(p, 'eto'), pen: 3, pq: 'Au-delà de 24 heures, régulariser le rythme sans ETO ni 3 semaines d’anticoagulant peut envoyer un caillot dans le cerveau.', rep: 'Le senior bloque : « Et le risque de caillot ? »' },
      { id: 'dosep', l: 'Anticoagulation à dose préventive seulement', re: R.prev, si: p => !fait(p, 'aod'), pen: 1.5, pq: 'Une dose préventive ne protège pas de l’AVC dans la fibrillation atriale : il faut une dose efficace.' },
      { id: 'asp', l: 'Aspirine à la place de l’anticoagulant', re: '\\b(aspirine|kardegic|aspegic)\\b', pen: 2, pq: 'L’aspirine protège mal de l’AVC dans la fibrillation atriale, et fait saigner.' },
      { id: 'ains', l: 'Anti-inflammatoire', re: R.ains, pen: 2, pq: 'Avec un anticoagulant, un AINS multiplie le risque de saignement ; il abîme aussi le rein sous ramipril.' },
    ],
    jour(p, j) {
      const av = c0(p, 'avc') === j, oa = c0(p, 'decomp') === j, lent = fait(p, 'freq', j - 1);
      return { tr: av ? 'À 7 h 10, son bras droit est tombé d’un coup, sa bouche est de travers. Elle cherche ses mots.' : oa ? 'Elle a dormi assise, elle s’essouffle. Pouls à 140 toute la nuit.' : ['', 'Arrivée ce matin. Pouls irrégulier, autour de 128. Elle s’inquiète.', lent ? 'Pouls à 84, toujours irrégulier. Elle a bien dormi.' : 'Pouls toujours rapide.', lent ? 'Pouls à 78. Elle ne sent presque plus rien.' : 'Pouls toujours rapide, elle est épuisée.', 'Rien à signaler.', 'Elle a préparé ses affaires.'][j], alerte: av || oa,
        v: av ? V(lent ? 92 : 124, 172, 94, 20, 96, 36.9, 14) : oa ? V(140, 118, 74, 28, 90, 36.8) : lent ? V([0, 0, 84, 78, 76, 74][j], 130, 78, 16, 97, 36.7) : V(128, 136, 84, 18, 97, 36.8),
        a: { motif: av ? 'Mon… bras… il ne… il ne veut pas…' : oa ? 'Je n’arrive plus à respirer allongée.' : lent ? 'Ça va beaucoup mieux, je le sens moins taper.' : 'J’ai toujours le cœur qui s’emballe.', debut: av ? 'Ce… ce matin.' : 'Dimanche soir, vers 21 heures.', sg_palpitations: av ? 'Oui…' : lent ? 'Un peu, quand je suis au calme.' : 'Oui, rapide et irrégulier, tout le temps.', sg_dyspnee: oa ? 'Oui, surtout couchée.' : 'Un peu dans l’escalier.', sg_neuro: av ? 'Le bras… droit…' : 'Non, je parle et je bouge bien.', alcool: 'Un verre de vin par jour, parfois deux.', ex_ap: oa ? 'Crépitants des deux bases.' : 'Auscultation normale.', ex_neuro: av ? 'Déficit moteur droit.' : 'Examen neurologique normal.' },
        salle: av ? { barre: { D: 1.6, G: 0 }, paralysie: 'D', percu: { ex_neuro: 'Bras tendus devant elle : regarde-les. Elle serre fort une seule de tes mains. Quand elle sourit, un coin de sa bouche ne monte pas.' }, constats: { ex_neuro: deficitD } } : oa ? { poumons: { bruit: 'normal', champs: { baseD: 'crepitants', baseG: 'crepitants' } }, tirage: 0.3, constats: { ex_ap: basesCrep } } : {},
        g: 'motif, sg_palpitations, sg_neuro=Cherche un signe d’AVC, ' + (j === 1 ? 'fdr_cv, alcool, ' : '') + 'ex_constantes, ex_ac:2, ' + (av ? 'ex_neuro:3, ' : oa ? 'ex_ap:2, ' : '') + 'com_annonce=Lui explique la suite',
        evt: j === 2 && !av ? { t: 270, txt: 'Mme Blanc a mal au dos. Elle prend de l’ibuprofène à la maison, elle peut en avoir un ?', id: 'ains', ok: 'paracetamol|doliprane|dafalgan|stop' } : null };
    },
    nuit(p, j) {
      if (c0(p, 'avc') === j) return p.rea(fait(p, 'avc') ? 'Transférée en unité neurovasculaire, caillot retiré à temps : son bras recommence à bouger.' : 'Transférée en unité neurovasculaire trop tard : elle garde une paralysie du côté droit.', fait(p, 'aod') ? 'cee' : 'aod');
      if (c0(p, 'decomp') === j && !fait(p, 'freq')) return p.rea('Son cœur, trop rapide depuis trois jours, ne suit plus : transférée en soins intensifs.', 'freq');
      if (p.e.cee && p.e.cee.j === j && !fait(p, 'aod', j - 1) && j < 5) { p.c.avc = j + 1; p.h(j + 1, 'AVC : on a cherché à régulariser le rythme sans avoir écarté un caillot.', 'cee'); return; }
      if (j === 2 && !fait(p, 'aod')) { p.c.avc = 3; p.h(3, 'AVC : un caillot est parti de l’oreillette. L’anticoagulant n’avait pas été commencé.', 'aod'); return; }
      if (j === 1 && !fait(p, 'freq')) { p.c.decomp = 2; p.h(2, 'Essoufflée : son cœur est resté à 130 sans traitement.', 'freq'); }
    },
  };

  // ───────────────────────── Chambre 44 : Mme Fournier ─────────────────────────
  const VALVE = '\\b(tavi|tavr|heart ?team|endo ?valve|equipe (cardiaque|multidisciplinaire)|remplace\\w* (valvulaire|aortique|de (la|sa) valve|la valve)|(changer|remplacer|operer) (la |sa )?valve|valve|chirurg\\w*|prothese (aortique|valvulaire))\\b';
  const fournier = {
    base: 'cardio-rac', ch: 44, motif: 'Malaise à l’effort, souffle au cœur',
    dossier: ['Perte de connaissance samedi en montant une côte. Essoufflée depuis 6 mois, douleurs dans la poitrine en marchant vite.', 'Échographie : rétrécissement aortique serré, calcifié. Surface 0,6 cm², gradient moyen 58 mmHg, FEVG 55 %.', 'NT-proBNP 1 800 pg/mL, créatinine 92 µmol/L, troponine négative. Poids 58 kg. Pas d’allergie.', 'Vit seule, autonome, fait son marché à pied.'],
    ttt: ['Paracétamol si besoin'],
    ordres: [
      { id: 'repos', l: 'Scope et pas d’effort', re: SCOPE + '|\\b(repos|efforts?|escaliers?)\\b', libre: true, lim: 1, pts: 2, crit: true, pq: 'Un malaise à l’effort sur un rétrécissement serré annonce un risque de mort subite : surveillance et repos en attendant la valve.', rep: 'Scope posé. Je l’accompagne pour chaque lever.' },
      { id: 'furo', l: 'Diurétique, à petite dose', re: R.furo, lim: 2, pts: 1.5, pq: 'Elle a des crépitants. On enlève un peu d’eau, prudemment : son cœur a besoin d’être bien rempli.', rep: '20 mg ce matin, et je surveille sa tension.' },
      { id: 'bio', l: 'NFS et créatinine', re: R.nfs + '|' + R.iono, exam: true, lim: 2, pts: 1, pq: 'Une anémie aggrave les symptômes, et il faut connaître le rein avant l’iode.' },
      { id: 'valve', l: 'Décision de remplacer la valve, en Heart Team', re: VALVE, lim: 3, pts: 3.5, crit: true, pq: 'Serré avec symptômes : la valve doit être changée. À 82 ans, le remplacement par voie fémorale (TAVI) est privilégié si l’anatomie le permet. La décision se prend en équipe.', rep: 'Le dossier passe en réunion cardiologues et chirurgiens.' },
      { id: 'tdm', l: 'Scanner de l’aorte et des artères d’accès', re: '\\b(angio ?(scanner|tdm)|scanner|tdm|coroscanner)\\b', exam: true, lim: 4, pts: 2, pq: 'Indispensable avant un TAVI : il mesure l’anneau et vérifie les artères fémorales.' },
      { id: 'coro', l: 'Bilan des coronaires', re: CORO + '|\\b(coroscanner|coronaires?)\\b', exam: true, lim: 4, pts: 1.5, pq: 'Elle a des douleurs à l’effort : on vérifie les coronaires avant de changer la valve.' },
      { id: 'dent', l: 'Bilan dentaire', re: '\\b(dent\\w*|stomato\\w*|panoramique|bucco\\w*|orthopanto\\w*)\\b', lim: 4, pts: 1, pq: 'On cherche un foyer infectieux avant de poser une prothèse, pour éviter une endocardite.', rep: 'Le panoramique est prévu demain.' },
      { id: 'geri', l: 'Évaluation gériatrique', re: '\\b(geriatr\\w*|fragilite|autonomie|onco ?geriatr\\w*)\\b', lim: 4, pts: 1.5, pq: 'Fragilité, autonomie et souhaits de la patiente font partie de la décision.', rep: 'L’équipe mobile de gériatrie passe demain.' },
      { id: 'info', l: 'Informer la patiente et recueillir son choix', re: EDUC + '|\\b(consentement|choix|souhaits?|famille|personne de confiance|discut\\w*|annonce\\w*)\\b', lim: 5, pts: 1.5, pq: 'C’est elle qui décide, avec une information claire sur les bénéfices et les risques.', rep: 'Je serai avec toi quand tu lui parleras.' },
      { id: 'oapttt', l: 'Traiter l’œdème pulmonaire', re: R.furo + '|' + R.o2 + '|\\bvni\\b', de: 4, lim: 5, pts: 2, crit: true, si: p => c0(p, 'oap'), pq: 'Oxygène, furosémide IV prudent, et valve en urgence. Pas de dérivé nitré.', rep: 'Oxygène posé, furosémide injecté doucement.' },
    ],
    examens: [
      { id: 'bio', l: 'NFS et créatinine', re: R.nfs + '|' + R.iono, d: 90, txt: () => 'Hb 12,4 g/dL, plaquettes 230 G/L, K 4,2 mmol/L, créatinine 94 µmol/L.' },
      { id: 'tdm', l: 'Scanner de l’aorte et des accès', re: '\\b(angio ?(scanner|tdm)|scanner|tdm|coroscanner)\\b', d: 240, txt: () => 'Valve à trois feuillets très calcifiés, anneau de 23 mm. Artères fémorales larges et peu abîmées : la voie fémorale est possible.' },
      { id: 'coro', l: 'Bilan des coronaires', re: CORO + '|\\b(coroscanner|coronaires?)\\b', d: 240, txt: () => 'Plaques sans rétrécissement important.' },
      { id: 'ecg', l: 'ECG', re: R.ecg, d: 15, txt: () => 'Rythme sinusal, grands voltages : hypertrophie ventriculaire gauche. Pas de trouble de conduction.' },
      { id: 'rx', l: 'Radiographie de thorax', re: R.rx, d: 60, txt: p => c0(p, 'oap') ? 'Opacités des deux côtés, autour des hiles.' : 'Discrète surcharge aux bases.' },
    ],
    erreurs: [
      { id: 'nitres', l: 'Dérivé nitré', re: '\\b(trinitrine|natispray|nitres?|derives? nitres?|risordan|isosorbide|lenitral|spray)\\b', pen: 3, pq: 'La valve bloque la sortie du sang : si la tension chute, le cœur ne peut pas compenser. Un dérivé nitré peut provoquer une syncope.', rep: 'Un spray sous la langue, c’est fait.' },
      { id: 'vaso', l: 'Vasodilatateur ou antihypertenseur', re: R.iec + '|\\b(amlodipine|nicardipine|loxen|vasodilatateurs?|urapidil|alphabloqu\\w*)\\b', pen: 2, pq: 'Sa tension n’est pas élevée : la faire baisser expose au malaise tant que la valve est serrée.' },
      { id: 'effort', l: 'Épreuve d’effort', re: '\\b(epreuve d effort|test d effort|ecg d effort|echo(graphie)? d effort)\\b', pen: 3, pq: 'Contre-indiquée quand le rétrécissement serré donne déjà des symptômes.', rep: 'Le senior refuse : elle a fait une syncope d’effort.' },
      { id: 'tot', l: 'Sortie sans projet de valve', re: R.sortie, pen: 2, pq: 'Une fois les symptômes apparus, l’espérance de vie sans valve se compte en quelques années, et la mort peut être subite.', rep: 'Le senior refuse : on ne la laisse pas repartir comme ça.' },
    ],
    jour(p, j) {
      const oa = c0(p, 'oap') === j, sy = c0(p, 'sync') === j, sec = fait(p, 'furo', j - 1);
      return { tr: oa ? 'Assise au bord du lit depuis 3 h, elle étouffe.' : sy ? 'Elle est tombée cette nuit en se levant. Tension à 8 pendant quelques minutes. Un bleu au bras, rien de cassé.' : ['', 'Bonne nuit. Elle s’est essoufflée en allant aux toilettes.', sec ? 'Moins essoufflée, elle a dormi avec un seul oreiller.' : 'Elle dort avec trois oreillers.', 'Rien à signaler. Elle demande ce qu’on va faire pour son cœur.', fait(p, 'valve') ? 'La réunion propose un TAVI. Elle a des questions.' : 'Elle s’essouffle de plus en plus.', fait(p, 'valve') ? 'Le TAVI est prévu en début de semaine prochaine.' : 'Elle est fatiguée et ne mange plus beaucoup.'][j], alerte: oa || sy,
        v: oa ? V(112, 96, 62, 32, 86, 36.7) : sy ? V(88, 98, 60, 18, 95, 36.6) : V(76, 118, 72, sec ? 16 : 19, sec ? 97 : 94, 36.6),
        a: { motif: oa ? 'J’étouffe…' : sy ? 'Je suis encore tombée, je n’ai rien vu venir.' : 'Au repos ça va. C’est quand je bouge.', debut: 'Ça dure depuis 6 mois, et le malaise, c’était samedi.', sg_malaise: sy ? 'Oui, cette nuit, en me levant.' : 'Pas depuis samedi.', sg_dyspnee: oa ? 'Même assise.' : sec ? 'Moins qu’en arrivant.' : 'Dès que je marche un peu.', localisation: j === 2 ? 'Ça serre parfois quand je marche.' : 'Pas au repos.', com_annonce: 'On peut changer ma valve à mon âge ? Expliquez-moi.', ex_ap: oa ? 'Crépitants des deux côtés.' : sec ? 'Murmure vésiculaire normal.' : 'Quelques crépitants des bases.' },
        salle: oa ? { poumons: { bruit: 'crepitants' }, tirage: 0.6, assise: true, constats: { ex_ap: K.crepitants } } : sec ? { ...NORMAL, constats: { ex_ap: K.poumons } } : { constats: { ex_ap: basesCrep } },
        g: 'motif, sg_malaise, sg_dyspnee, ex_constantes, ' + (j <= 2 ? 'ex_ac:2, ex_pouls=Palpe le pouls carotidien, ' : 'ex_ac, ') + 'ex_ap' + (oa ? ':3' : '') + ', com_annonce' + (j === 4 ? ':2=Répond à ses questions sur la valve' : '=Lui explique la suite'),
        evt: j === 2 && !oa ? { t: 330, txt: 'Mme Fournier a une douleur dans la poitrine en revenant des toilettes. Je lui donne un spray de trinitrine ?', id: 'nitres', ok: 'ecg|repos|allong|asseoir|assise|scope|stop' } : null };
    },
    nuit(p, j) {
      if (c0(p, 'oap') === j) return fait(p, 'oapttt') ? p.rea('Œdème pulmonaire sur valve serrée : soins intensifs, TAVI en urgence.', 'valve') : p.mort('Œdème pulmonaire non traité, sur un rétrécissement serré.', 'valve');
      if (p.e.nitres && p.e.nitres.j === j && j < 5) { p.c.sync = j + 1; p.h(j + 1, 'Syncope : la trinitrine a fait chuter sa tension.', 'nitres'); }
      else if (p.e.vaso && p.e.vaso.j === j && j < 5) { p.c.sync = j + 1; p.h(j + 1, 'Syncope : l’antihypertenseur a fait chuter sa tension.', 'vaso'); }
      else if (j === 1 && !fait(p, 'repos')) { p.c.sync = 2; p.h(2, 'Syncope en se levant seule : ni scope, ni consigne de repos.', 'repos'); }
      if (j === 3 && !fait(p, 'valve')) { p.c.oap = 4; p.h(4, 'Œdème pulmonaire : personne n’avait encore parlé de changer la valve.', 'valve'); }
      if (j === 5 && fait(p, 'valve')) p.fin = 'Reste dans le service : TAVI prévu en début de semaine prochaine.';
    },
  };

  // ───────────────────────── Chambre 45 : M. Belkacem ─────────────────────────
  const COLCH = '\\b(colchicine|colchimax)\\b', DRAIN = '\\b(drain\\w*|ponction\\w*|pericardiocentese|evacu\\w*|bloc|chirurg\\w*)\\b';
  const belkacem = {
    base: 'cardio-pericardite', ch: 45, motif: 'Douleur dans la poitrine et fièvre après une grippe',
    dossier: ['Douleur depuis dimanche, pire allongé et en respirant fort, mieux penché en avant. Grippe il y a 10 jours. 38,4 °C aux urgences : gardé pour surveillance.', 'ECG : ST surélevé partout, concave, sans miroir. Troponine normale, CRP 48 mg/L, leucocytes 11 G/L.', 'Échographie : petit épanchement autour du cœur, sans gêne pour le remplissage.', 'Pas d’antécédent. Football en club. Créatinine normale, 74 kg. Pas d’allergie.'],
    ttt: ['Paracétamol 1 g si besoin'],
    ordres: [
      { id: 'ains', l: 'Anti-inflammatoire ou aspirine, à dose efficace', re: R.ains + '|\\b(aspirine|aspegic|acide acetylsalicylique)\\b', lim: 1, pts: 3, crit: true, pq: 'C’est le traitement de base : ibuprofène 600 mg ou aspirine 750 à 1 000 mg, 3 fois par jour, jusqu’à disparition des symptômes et baisse de la CRP, puis baisse progressive.', rep: 'Première dose avec son petit-déjeuner.' },
      { id: 'colch', l: 'Colchicine', re: COLCH, lim: 1, pts: 3, crit: true, pq: 'Ajoutée d’emblée, elle diminue de moitié environ le risque de récidive. 0,5 mg deux fois par jour chez lui (une seule fois sous 70 kg).', rep: '0,5 mg matin et soir. Je le préviens pour la diarrhée.' },
      { id: 'ipp', l: 'Protection de l’estomac', re: '\\b(ipp|\\w+prazole|inexium|mopral|inhibiteurs? de la pompe|protect\\w* gastr\\w*|protection de l estomac)\\b', lim: 2, pts: 1, pq: 'Anti-inflammatoire à forte dose plusieurs semaines : inhibiteur de la pompe à protons.', rep: 'Un comprimé le matin.' },
      { id: 'duree', l: 'Colchicine 3 mois, baisse progressive de l’anti-inflammatoire', re: '\\b((3|trois) mois|decroissance|decroiss\\w*|(baisse|diminution|arret) progressi\\w*|progressivement)\\b', libre: true, lim: 5, pts: 1.5, pq: 'Un arrêt trop rapide favorise la rechute : colchicine 3 mois, anti-inflammatoire diminué par paliers une fois la CRP normale.', rep: 'Je l’écris sur l’ordonnance.' },
      { id: 'crp', l: 'Contrôle de la CRP', re: R.crp, exam: true, de: 2, lim: 4, pts: 1.5, pq: 'Elle dit quand commencer à diminuer l’anti-inflammatoire.' },
      { id: 'ett', l: 'Échographie de contrôle', re: ETT + '|\\becho\\w*$', exam: true, de: 2, lim: 3, pts: 2, pq: 'Fièvre et épanchement : on vérifie que le liquide n’augmente pas.' },
      { id: 'sport', l: 'Repos, pas de sport', re: '\\brepos\\b|\\b(pas|arret\\w*|eviter|interdi\\w*|contre indiqu\\w*|suspen\\w*|stop\\w*|sans|aucun)\\b.*\\b(sports?|foot\\w*|velo|efforts?|activite physique)\\b|\\b(sports?|foot\\w*|efforts?|activite physique)\\b.*\\b(interdit\\w*|arrete\\w*|mois|contre indique\\w*|suspendu\\w*)\\b', libre: true, lim: 5, pts: 2, pq: 'Pas de sport pendant au moins un mois, et tant que douleur, CRP et ECG ne sont pas revenus à la normale.', rep: 'Je lui explique, il n’est pas ravi.' },
      { id: 'rdv', l: 'Consultation de contrôle', re: RDV, de: 2, lim: 5, pts: 1, pq: 'Clinique, ECG, CRP et échographie avant de reprendre le sport.', rep: 'Le rendez-vous est pris.' },
      { id: 'sortie', l: 'Sortie organisée', re: R.sortie, de: 3, lim: 5, pts: 1.5, si: p => fait(p, 'ains') && !c0(p, 'tamp'), pq: 'Plus de fièvre, douleur calmée, épanchement stable : la suite se fait chez lui.' },
      { id: 'drain', l: 'Drainage du péricarde en urgence', re: DRAIN, lim: 5, pts: 3, crit: true, si: p => c0(p, 'tamp'), pq: 'Tension basse, jugulaires gonflées, bruits du cœur assourdis : le liquide comprime le cœur, il faut l’évacuer.', rep: 'Le bloc est prévenu, il part tout de suite.' },
    ],
    extra: [{ id: 'rempli', l: 'Remplissage', re: '\\b(remplissage|serum (phy\\w*|sale)|nacl|ringer)\\b', si: p => c0(p, 'tamp'), rep: 'Je passe 500 mL en attendant le drainage.' }],
    examens: [
      { id: 'crp', l: 'CRP', re: R.crp, d: 90, txt: (p, j) => `CRP ${c0(p, 'tamp') === j ? 160 : fait(p, 'ains') ? [0, 48, 36, 21, 11, 5][j] : 48 + 18 * (j - 1)} mg/L.` },
      { id: 'ett', l: 'Échographie cardiaque', re: ETT + '|\\becho\\w*$', d: 60, txt: (p, j) => c0(p, 'tamp') === j ? 'Épanchement abondant, 25 mm, qui écrase les cavités droites.' : fait(p, 'ains') ? 'Épanchement minime, stable. FEVG normale.' : 'Épanchement un peu plus important, 12 mm. FEVG normale.' },
      { id: 'ecg', l: 'ECG', re: R.ecg, d: 15, txt: (p, j) => c0(p, 'tamp') === j ? 'Tachycardie, QRS de petite taille, qui changent de hauteur d’un battement à l’autre.' : j < 3 ? 'ST surélevé partout, concave. PQ abaissé.' : 'ST revenu à la normale, ondes T aplaties.' },
      { id: 'tropo', l: 'Troponine', re: '\\btropo\\w*\\b', d: 60, txt: () => 'Troponine normale : le muscle n’est pas touché.' },
    ],
    erreurs: [
      { id: 'cortico', l: 'Corticoïde d’emblée', re: '\\b(cortic\\w*|prednison\\w*|prednisolone|solupred|cortancyl|solumedrol)\\b', pen: 2.5, pq: 'Pas en première intention : les corticoïdes augmentent le risque de récidive.', rep: 'Le senior hésite : « On n’a pas encore essayé le traitement de base. »' },
      { id: 'antico', l: 'Anticoagulant', re: '\\b(anticoag\\w*|hbpm|heparin\\w*|enoxaparin\\w*|lovenox|apixaban|eliquis|rivaroxaban|xarelto|fondaparinux|arixtra)\\b|' + THROMB, pen: 3, pq: 'Sans autre indication, un anticoagulant expose à un saignement dans le péricarde.' },
      { id: 'sport', l: 'Reprise du sport trop tôt', re: '^(?!.*\\b(interdi\\w*|repos|mois|contre indiqu\\w*|arrete)\\b).*\\b(sports?|velo|foot\\w*|courir|entrainement)\\b', pen: 1.5, pq: 'L’effort entretient l’inflammation et expose à la rechute.', rep: 'D’accord, il est ravi.' },
    ],
    jour(p, j) {
      const ta = c0(p, 'tamp') === j, bien = fait(p, 'ains', j - 1);
      return { tr: ta ? 'Très pâle ce matin, essoufflé, tension basse. Les veines de son cou sont gonflées.' : ['', 'A dormi assis, penché sur la table. 38,3 °C à 6 h.', bien ? 'Il a dormi allongé quelques heures. 37,8 °C.' : 'Il a eu mal toute la nuit. 38,6 °C.', bien ? 'Plus de fièvre. Il se lève et plaisante.' : 'Toujours douloureux et fiévreux.', bien ? 'Rien à signaler. Il parle de son match de samedi.' : 'Toujours douloureux.', bien ? 'Il attend ses papiers.' : 'Il en a assez d’avoir mal.'][j], alerte: ta,
        v: ta ? V(126, 84, 62, 28, 93, 38.2) : bien ? [0, 0, V(84, 122, 74, 16, 98, 37.8), V(74, 120, 72, 15, 99, 37.1), V(70, 118, 72, 14, 99, 36.8), V(66, 118, 70, 14, 99, 36.7)][j] : V(98, 124, 76, 18, 98, j === 1 ? 38.3 : 38.6),
        a: { motif: ta ? 'Je ne me sens pas bien du tout, je n’ai plus de souffle.' : bien ? (j >= 3 ? 'Je n’ai presque plus mal. Je peux rejouer quand ?' : 'Ça va mieux, j’ai moins mal.') : 'J’ai toujours mal, surtout allongé.', localisation: bien && j >= 3 ? 'Une petite gêne au milieu.' : 'Au milieu de la poitrine.', facteurs: 'C’est pire allongé, mieux penché en avant.', sg_fievre: bien && j >= 3 ? 'Non, plus de fièvre.' : 'Oui, j’ai des frissons.', sg_dyspnee: ta ? 'Oui, même sans bouger.' : 'Un peu quand j’ai mal.', ex_ac: ta ? 'Bruits du cœur assourdis.' : 'Frottement péricardique.', ex_jugulaires: ta ? 'Turgescence jugulaire.' : 'Pas de turgescence jugulaire.' },
        salle: ta ? { jugulaires: true, coeur: { force: 0.28 }, tirage: 0.4, percu: { ex_jugulaires: 'Buste relevé, un gros cordon gonflé se dessine de chaque côté de son cou.' }, constats: { ex_ac: C.assourdis, ex_jugulaires: C.turgescence } } : bien && j >= 4 ? { assise: false, coeur: {}, constats: { ex_ac: C.coeurNormal, ex_jugulaires: jugNormal } } : {},
        g: 'motif, facteurs=Cherche ce qui change la douleur, sg_fievre, ex_constantes, ex_ac:2, ex_jugulaires' + (ta ? ':3' : ':2') + ', com_annonce=Lui explique la suite',
        evt: j === 4 && bien ? { t: 240, txt: 'M. Belkacem se sent en pleine forme. Il veut faire du vélo en salle de kiné, je lui dis oui ?', id: 'sport', ok: 'repos|stop' } : null };
    },
    nuit(p, j) {
      if (c0(p, 'tamp') === j) return fait(p, 'drain') ? p.rea('450 mL retirés autour du cœur : la tension remonte aussitôt. Il reste en soins intensifs.', p.e.antico ? 'antico' : 'ains') : p.mort('Arrêt cardiaque : le liquide comprimait le cœur et n’a pas été évacué.', 'drain');
      if (p.e.antico && p.e.antico.j === j && j < 5) { p.c.tamp = j + 1; p.h(j + 1, 'Tamponnade : il a saigné dans le péricarde sous anticoagulant.', 'antico'); return; }
      if (j === 2 && !fait(p, 'ains')) { p.c.tamp = 3; p.h(3, 'Tamponnade : l’inflammation n’a pas été traitée, le liquide s’est accumulé.', 'ains'); return; }
      if (j === 5 && !fait(p, 'colch')) p.h(5, 'Il termine la semaine sans colchicine : le risque de rechute est environ deux fois plus élevé.', 'colch');
    },
  };

  // ───────────────────────── Chambre 46 : M. Dumont ─────────────────────────
  const DAI = '\\b(dai|dci|defibrillateur( automatique)?( implantable)?|(avis )?rythmolog\\w*)\\b(?!.*\\b(externe|proximite|a cote|chariot|chambre)\\b)', CHOC = '\\b(choc\\w*|cee|cardioversion|defibrill\\w*|reanimation|rea)\\b';
  const dumont = {
    base: 'cardio-tv', ch: 46, motif: 'Tachycardie ventriculaire, ancien infarctus',
    dossier: ['Cœur à 172 par minute hier soir : tachycardie ventriculaire, réduite aux urgences sous amiodarone IV. Rythme sinusal depuis 2 h du matin.', 'Infarctus il y a 8 ans. FEVG 30 % malgré un traitement complet depuis des années. Le furosémide a été doublé la semaine dernière.', 'Aux urgences : potassium 3,1 mmol/L, magnésium 0,6 mmol/L, créatinine 110 µmol/L, troponine à peine élevée. QT à la limite haute.', 'Poids 78 kg. Pas d’allergie. Aucune correction n’a encore été donnée.'],
    ttt: ['Amiodarone à la seringue électrique', 'Kardégic 75 mg par jour', 'Bisoprolol 5 mg par jour', 'Ramipril 5 mg par jour', 'Atorvastatine 40 mg par jour', 'Furosémide 80 mg par jour'],
    ordres: [
      { id: 'potas', l: 'Recharge en potassium', re: '^(?!.*\\b(control\\w*|recontrol\\w*|dos(er|age)|surveill\\w*|iono\\w*|bilan)\\b).*\\b(kcl|potassium|diffu ?k|kaleorid|potassique|kaliemie|hypokaliemie)\\b', lim: 1, pts: 3.5, crit: true, pq: 'Un potassium bas déclenche les tachycardies ventriculaires. On vise au moins 4 à 4,5 mmol/L, sans jamais l’injecter directement.', rep: 'Potassium dans la perfusion, à la pompe, et comprimés matin et soir.' },
      { id: 'mg', l: 'Magnésium', re: '\\b(magnesium|magnesemie|mgso4|sulfate de mg)\\b', lim: 1, pts: 2, pq: 'Tant que le magnésium est bas, le potassium ne remonte pas, et le cœur reste irritable.', rep: 'Une ampoule dans la perfusion.' },
      { id: 'iono', l: 'Contrôle du potassium', re: '\\b(iono\\w*|bilan|prise de sang|(control\\w*|recontrol\\w*|dos(er|age)|surveill\\w*) .*(potassium|kaliemie|creat\\w*|magnes\\w*)|creat\\w*)\\b', exam: true, lim: 1, pts: 2, crit: true, pq: 'On recontrôle dans les heures qui suivent une recharge.' },
      { id: 'scope', l: 'Scope, défibrillateur à côté', re: SCOPE + '|defibrillateur.*(externe|proximite|a cote|chariot|chambre)', lim: 1, pts: 1.5, pq: 'La récidive est fréquente dans les premiers jours.', rep: 'Scope et chariot d’urgence devant la porte.' },
      { id: 'coro', l: 'Recherche d’une ischémie (coronarographie)', re: CORO + '|\\bischemie\\b', exam: true, lim: 3, pts: 2, pq: 'Ancien infarctus et tachycardie ventriculaire : on cherche une artère qui se serait bouchée de nouveau.' },
      { id: 'thyr', l: 'TSH et bilan hépatique avant l’amiodarone', re: '\\b(tsh|thyroid\\w*|bilan hepatique|transaminases|asat|alat)\\b', exam: true, lim: 3, pts: 1.5, pq: 'L’amiodarone peut abîmer la thyroïde et le foie : bilan de départ, puis surveillance.' },
      { id: 'dai', l: 'Défibrillateur implantable', re: DAI, lim: 4, pts: 3.5, crit: true, pq: 'Tachycardie ventriculaire soutenue, FEVG à 30 % : le défibrillateur implantable prévient la mort subite. Le potassium bas ne suffit pas à tout expliquer.', rep: 'Le rythmologue est d’accord : pose prévue dès que le potassium est stable.' },
      { id: 'arm', l: 'Antagoniste de l’aldostérone', re: R.aldo, de: 2, lim: 5, pts: 1.5, pq: 'Il manque à son traitement d’insuffisance cardiaque, et il retient le potassium.', tot: 'Le senior : « Corrige d’abord le potassium, on l’ajoutera demain. »', rep: 'Spironolactone 25 mg, je surveille le potassium.' },
      { id: 'sglt2', l: 'Gliflozine (iSGLT2)', re: SGLT, lim: 5, pts: 1, pq: 'Quatrième traitement de fond quand la FEVG est basse.', rep: 'Bien noté.' },
      { id: 'educ', l: 'Éducation : défibrillateur, conduite, signes d’alerte', re: EDUC + '|\\b(conduite|conduire|permis)\\b', libre: true, lim: 5, pts: 1.5, pq: 'Que faire en cas de choc, pas de conduite pendant une période fixée avec le rythmologue, ne pas modifier seul son diurétique.', rep: 'Je lui donne le livret.' },
      { id: 'sortie', l: 'Sortie organisée', re: R.sortie, de: 5, lim: 5, pts: 1, si: p => fait(p, 'dai', 4), pq: 'Appareil posé, potassium stable : il peut rentrer.' },
      { id: 'choc', l: 'Choc électrique, appel de la réanimation', re: CHOC, lim: 5, pts: 3, crit: true, si: p => c0(p, 'tv'), pq: 'Tachycardie ventriculaire mal tolérée, tension basse : choc électrique sans attendre.', rep: 'Je l’endors un peu, choc à 200 joules : rythme sinusal.' },
    ],
    examens: [
      { id: 'iono', l: 'Ionogramme, magnésium et créatinine', re: '\\b(iono\\w*|bilan(?! hepatique)|prise de sang|(control\\w*|recontrol\\w*|dos(er|age)|surveill\\w*) .*(potassium|kaliemie|creat\\w*|magnes\\w*)|creat\\w*)\\b', d: 120, txt: (p, j) => { const k = fait(p, 'potas'), m = fait(p, 'mg'); return `K ${!k ? (j === 1 ? '3,0' : '2,9') : j === 1 ? '3,6' : m ? '4,4' : '3,7'} mmol/L, magnésium ${m ? '0,85' : '0,58'} mmol/L, créatinine 108 µmol/L.`; } },
      { id: 'coro', l: 'Coronarographie', re: CORO + '|\\bischemie\\b', d: 240, txt: () => 'Ancienne artère bouchée connue, pas de nouvelle lésion. Rien à dilater.' },
      { id: 'thyr', l: 'TSH et bilan hépatique', re: '\\b(tsh|thyroid\\w*|bilan hepatique|transaminases|asat|alat)\\b', d: 180, txt: () => 'TSH 2,1 mUI/L, transaminases normales.' },
      { id: 'ett', l: 'Échographie cardiaque', re: ETT, d: 120, txt: () => 'FEVG 30 %, cicatrice à l’avant du cœur. Pas de caillot dans le ventricule.' },
      { id: 'ecg', l: 'ECG', re: R.ecg, d: 15, txt: (p, j) => c0(p, 'tv') === j ? 'Tachycardie régulière à QRS larges, 168 par minute.' : `Rythme sinusal, ondes Q en avant. QT ${fait(p, 'potas') ? 'normal' : 'allongé'}.` },
    ],
    erreurs: [
      { id: 'qt', l: 'Médicament qui allonge le QT', re: '\\b(hydroxyzine|atarax|domperidone|motilium|haloperidol|haldol|azithromycine|citalopram|escitalopram)\\b', pen: 3, pq: 'Amiodarone, potassium à peine corrigé et hydroxyzine : le QT s’allonge et une arythmie mortelle peut partir. L’hydroxyzine est contre-indiquée dans cette situation.' },
      { id: 'classe1', l: 'Flécaïne, vérapamil ou diltiazem', re: RALENTIS, pen: 3, pq: 'Contre-indiqués après un infarctus avec une FEVG basse.' },
      { id: 'stopbb', l: 'Arrêt du bêtabloquant', re: BB, stop: true, pen: 2, pq: 'Il protège son cœur des arythmies : on le garde.', rep: 'Bisoprolol arrêté.' },
      { id: 'kivd', l: 'Potassium injecté directement', re: '(potassium|kcl).*(ivd|iv direct\\w*|bolus|en direct|flash)|(ivd|bolus|flash).*(potassium|kcl)', pen: 3, pq: 'Injecter du potassium directement dans la veine arrête le cœur. Toujours dilué, lent, à la pompe.', rep: 'Je refuse : le potassium, jamais en direct. Je le dilue et je le passe à la pompe.' },
      { id: 'ains', l: 'Anti-inflammatoire', re: R.ains, pen: 2, pq: 'Il fait retenir le sel et l’eau, dangereux avec une FEVG à 30 %.' },
      { id: 'tot', l: 'Sortie sans défibrillateur', re: R.sortie, si: p => !fait(p, 'dai'), pen: 2, pq: 'Il risquait la mort subite chez lui.', rep: 'Le senior refuse : on n’a rien réglé.' },
    ],
    jour(p, j) {
      const tv = c0(p, 'tv') === j, dai = fait(p, 'dai', 3) && j === 5;
      return { tr: tv ? 'Le scope sonne depuis dix minutes : pouls à 168. Il est gris, il répond à peine.' : ['', 'Pas de récidive depuis 2 h du matin. Quelques battements en trop sur le scope.', fait(p, 'potas') ? 'Nuit calme. Il a mal dormi, il est anxieux.' : 'Beaucoup de battements en trop cette nuit, et des crampes.', 'Rien sur le scope cette nuit.', 'Il demande si l’appareil fait mal.', dai ? 'Défibrillateur posé hier après-midi. Pansement propre.' : 'Pas de récidive. Il voudrait rentrer.'][j], alerte: tv,
        v: tv ? V(168, 84, 56, 26, 92, 36.6, 14) : [0, V(68, 118, 70, 18, 95, 36.7), V(66, 116, 70, 17, 96, 36.6), V(64, 118, 72, 16, 96, 36.7), V(62, 116, 70, 16, 97, 36.6), V(62, 118, 72, 16, 97, 36.6)][j],
        a: { motif: tv ? 'Ça recommence… je vais tomber…' : 'Le cœur est calmé. Mais j’ai eu très peur.', debut: tv ? 'Il y a dix minutes.' : 'C’était hier soir.', sg_palpitations: tv ? 'Oui, très vite.' : j === 2 && !fait(p, 'potas') ? 'Des ratés, toute la nuit.' : 'Non, plus depuis cette nuit-là.', sg_malaise: tv ? 'Je vois trouble.' : 'Non.', localisation: tv ? 'Ça serre.' : 'Pas de douleur.', sg_dyspnee: tv ? 'Oui.' : 'Un peu dans l’escalier, comme d’habitude.', traitements: 'Kardégic, bisoprolol, ramipril, atorvastatine, et le Lasilix, doublé la semaine dernière.', com_annonce: 'Un défibrillateur ? Dans le cœur ?', ex_ac: tv ? 'Tachycardie régulière.' : 'Bruits du cœur réguliers.', ex_ap: j > 2 ? 'Murmure vésiculaire normal.' : 'Quelques crépitants des bases.' },
        salle: tv ? { somnolent: 0.35, pale: 0.5 } : { ...(j > 2 ? NORMAL : {}), constats: { ex_ac: C.coeurNormal, ...(j > 2 ? { ex_ap: K.poumons } : {}) } },
        g: 'motif, sg_palpitations, sg_malaise, ' + (j === 1 ? 'traitements:2=Cherche ce qui a déclenché la crise, ' : '') + 'ex_constantes, ex_ac:2, ex_ap, com_annonce' + (j >= 3 ? ':2=Lui explique le défibrillateur' : '=Lui explique la situation'),
        evt: j === 2 && !tv ? { t: 390, txt: 'M. Dumont est très anxieux pour la nuit. Je lui donne un Atarax ?', id: 'qt', ok: 'oxazepam|seresta|psycholog|rassur|parler|stop' } : null };
    },
    nuit(p, j) {
      if (c0(p, 'tv') === j) { if (!fait(p, 'choc')) return p.mort('La tachycardie est devenue une fibrillation ventriculaire. Aucun choc n’avait été demandé.', 'choc'); p.h(j + 1, 'Le choc a rétabli le rythme.', null); if (fait(p, 'potas')) return; return p.rea('Les crises recommencent, potassium toujours bas : transféré en réanimation.', 'potas'); }
      if (p.e.qt && p.e.qt.j === j && j < 5) { p.c.tv = j + 1; p.h(j + 1, 'Nouvelle tachycardie ventriculaire : un médicament a allongé son QT.', 'qt'); return; }
      if (j === 1 && !fait(p, 'potas')) { p.c.tv = 2; p.h(2, 'Nouvelle tachycardie ventriculaire : le potassium n’avait pas été corrigé.', 'potas'); }
      if (j === 5 && !fait(p, 'dai')) p.h(5, 'La semaine se termine sans défibrillateur : il reste exposé à la mort subite.', 'dai');
    },
  };

  return { nom: 'Cardiologie', ic: '❤️', etage: '4', loc: 'cardiologie', patients: { perrin, rousseau, blanc, fournier, belkacem, dumont }, sources: [
    ['Syndrome coronarien aigu', 'ESC 2023'], ['Bloc de conduction et pacemaker', 'ESC 2021'], ['Fibrillation atriale', 'ESC 2024'], ['Rétrécissement aortique', 'ESC/EACTS 2025'], ['Péricardite', 'ESC 2015 et 2025'], ['Tachycardie ventriculaire, défibrillateur', 'ESC 2022'], ['Insuffisance cardiaque', 'ESC 2021 et mise à jour 2023'], ['Hydroxyzine et QT', 'ANSM 2015'],
  ] };
})();
