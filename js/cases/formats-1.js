// Nouveaux formats d'ECOS (1) : annonce, éducation, certificat, interprétation, ordonnance.
const NOTE = '(L’examinateur prend note.)';

C({
  id: 'fmt-annonce-cancer', s: 'pneumo', lvl: 'ecos', fmt: 'annonce', sdd: [327, 297, 180],
  short: 'Annoncer le résultat des biopsies bronchiques', title: 'Annonce d’un cancer bronchique localisé',
  p: ['Gérard Fontaine', 63, 'M'], look: { pain: 0.2 },
  ctx: "Vous êtes interne en pneumologie. M. Fontaine, 63 ans, ancien fumeur, a eu une fibroscopie bronchique il y a 10 jours pour une masse du poumon droit. Les biopsies montrent un adénocarcinome. Le bilan d'extension (TEP-scanner, IRM cérébrale) ne montre aucune métastase. Le dossier passe en réunion de concertation pluridisciplinaire (RCP) jeudi. Vous recevez M. Fontaine pour lui annoncer le résultat.",
  docs: [['Compte rendu d’anatomopathologie', '<p><b>Biopsies bronchiques, lobe supérieur droit.</b></p><p>Prolifération carcinomateuse d’architecture glandulaire, infiltrante. Immunohistochimie : TTF1 +, CK7 +.</p><p><b>Conclusion : adénocarcinome pulmonaire primitif.</b> Recherche d’altérations moléculaires en cours.</p><p class="small">Bilan d’extension (TEP-scanner, IRM cérébrale) : pas de localisation secondaire.</p>']],
  a: {
    com_presentation: "Bonjour docteur.",
    com_identite: "Gérard Fontaine, 63 ans.",
    motif: "Je viens pour les résultats de la fibroscopie… Je n'ai pas beaucoup dormi cette nuit.",
    tabac: "J'ai fumé 40 ans, un paquet par jour. J'ai arrêté il y a 6 mois quand on m'a trouvé cette tache.",
    mode_vie: "Je suis marié, on a deux enfants, des petits-enfants. Je suis à la retraite depuis 2 ans.",
    com_questions: "Est-ce que… je vais mourir de ça ? Combien de temps il me reste ?",
    com_empathie: "(Il hoche la tête, la voix serrée.) Merci… C'est dur à entendre.",
  },
  ki: {
    ka_savoir: ['com', 'Explorer ce que le patient sait et attend', "savez;su$ maladie|examens;compris quoi;explique jusqu|jusque|deja;dit jusqu|deja;attendez quoi|resultats;pensez resultats|resultat;idee resultat|resultats", "On m'a dit qu'il y avait une tache sur le poumon et qu'il fallait faire des prélèvements. J'ai peur que ce soit grave."],
    ka_preparer: ['com', 'Préparer à la mauvaise nouvelle (phrase d’avertissement)', "malheureusement;mauvaise nouvelle|nouvelles;pas bonnes nouvelles;resultats pas bons|rassurants;pas ce espere|esperions;difficile annoncer|dire", "(Il se fige.) … Allez-y, dites-moi."],
    ka_mot: ['com', 'Nommer clairement le diagnostic (« cancer »)', "cancer;tumeur maligne;maligne;adenocarcinome", "(Long silence.) Un cancer… J'ai fumé pendant 40 ans, je l'ai cherché, hein…"],
    ka_silence: ['com', 'Laisser un silence / le temps de réagir', "prenez temps;laisse moment|temps;silence;pas presse|presser;temps realiser|encaisser|digerer", "(Il reste silencieux un moment, les yeux humides.) … Merci. Ça fait beaucoup."],
    ka_culpa: ['com', 'Accueillir l’émotion sans culpabiliser', "pas faute;culpabil;reproche|reprocher;normal ressentir|reagir|etre;choc$;colere;tristesse;emotion", "Merci de dire ça… Ma femme va être effondrée."],
    ka_espoir: ['com', 'Information honnête : maladie localisée, traitement possible', "metastase|metastases;localise|localisee;pas etendu|etendue|ailleurs;bilan extension;guerir|guerison|curable;bonne nouvelle", "Ça, c'est quand même une bonne nouvelle… si ça n'est pas ailleurs."],
    ka_suite: ['com', 'Présenter la suite : RCP, proposition de traitement', "rcp$;reunion;concertation;medecins discuter|decider|reunir;traitement possible|adapte|propose|proposer;operation|chirurgie|operer|opere;prochain rendez;prochaine consultation", "Donc il y a un traitement ? On pourra m'opérer ?"],
    ka_soutien: ['com', "Proposer un accompagnement (proches, infirmière d'annonce, psychologue)", "infirmiere annonce|coordinatrice;psycholog;soutien;accompagn;femme|famille|proche|proches vienne|viennent|venir|accompagne|accompagner|present|presente;personne confiance;association", "Oui… je veux bien que ma femme vienne la prochaine fois."],
    ka_pronostic: ['com', 'Répondre au pronostic sans chiffre brutal ni fausse promesse', "chiffre;combien temps pas|difficile|impossible;chaque patient|cas different;depend traitement|reponse;predire;boule cristal", "D'accord… Je préfère qu'on me dise les choses franchement, au fur et à mesure."],
  },
  fx: {
    tt_retour_domicile: { pen: 1, why: "La station est une annonce : on ne conclut pas par un simple retour à domicile sans proposer la suite." },
  },
  dx: null,
  g: 'com_presentation, com_identite, ka_savoir:2, ka_preparer:2!, ka_mot:3!, ka_silence:2, ka_culpa|com_empathie:2=Accueillir l’émotion, ka_espoir:2, ka_suite:2!, com_questions:2=Laisser poser des questions, ka_pronostic:2, ka_soutien:2',
  voir: "Une annonce se prépare : <b>savoir ce que le patient sait</b>, <b>préparer</b> (« j'ai malheureusement des résultats qui ne sont pas bons »), <b>nommer</b> le diagnostic avec des mots simples, puis <b>se taire</b> et accueillir l'émotion avant de parler traitement.",
  pec: ["Cadre : lieu calme, assis, sans interruption, proposer la présence d'un proche.", "Explorer les connaissances et les attentes du patient.", "Phrase d'avertissement, puis annonce claire (« c'est un cancer »), sans jargon.", "Silence, empathie, ne pas culpabiliser (tabac).", "Information honnête : maladie localisée, la RCP proposera un traitement (chirurgie possible).", "Pronostic : ni chiffre brutal, ni fausse promesse.", "Dispositif d'annonce : temps d'accompagnement soignant (infirmière d'annonce), psychologue, aidants ; prochain rendez-vous fixé.", "Vérifier la compréhension, laisser poser des questions, résumer."],
  pieges: ["Annoncer en jargon (« adénocarcinome TTF1 + ») sans dire « cancer ».", "Enchaîner directement sur les traitements sans laisser de silence.", "Donner une durée de survie chiffrée."],
  refs: "HAS 2008 : annoncer une mauvaise nouvelle ; INCa : dispositif d'annonce (Plan cancer).",
});

C({
  id: 'fmt-educ-asthme', s: 'pneumo', lvl: 'debutant', fmt: 'education', sdd: [283, 352, 354],
  short: 'Asthmatique qui prend son traitement « quand ça siffle »', title: 'Éducation thérapeutique d’une asthmatique (traitement de fond, inhalateur)',
  p: ['Inès Bouaziz', 19, 'F'],
  ctx: "Vous êtes externe en médecine générale. Mme Bouaziz, 19 ans, asthmatique depuis l'enfance, se réveille la nuit et utilise sa Ventoline presque tous les jours. Son médecin lui a prescrit il y a 2 mois un traitement de fond (budésonide/formotérol en poudre, type Turbuhaler). Faites le point et expliquez-lui son traitement.",
  a: {
    motif: "Mon asthme me gêne en ce moment, je me réveille la nuit et je prends souvent la Ventoline.",
    traitements: "J'ai le Symbicort et la Ventoline. Le Symbicort, je le prends quand j'y pense.",
    sg_dyspnee: "Je suis essoufflée au sport, et je siffle la nuit 2 ou 3 fois par semaine.",
    deja: "Jamais été hospitalisée. Une fois aux urgences quand j'avais 12 ans.",
    tabac: "Je fume un peu en soirée, 4 ou 5 cigarettes le week-end.",
    mode_vie: "Je suis étudiante, je vis en colocation avec un chat.",
    allergies: "Allergique aux acariens et aux chats, je crois.",
    com_questions: "Est-ce que je vais devoir prendre ça toute ma vie ?",
  },
  ki: {
    ke_savoir: ['com', 'Évaluer ce que la patiente sait de ses traitements', "savez;difference ventoline|symbicort|traitements|deux;sert quoi;servent quoi;role traitement|traitements;comprenez traitement|traitements", "La Ventoline c'est quand je suis gênée. Le Symbicort… c'est pareil, non ? Je le prends quand ça siffle."],
    ke_observance: ['interro', "Évaluer l'observance du traitement de fond", "oubli|oublie|oubliez|oubliez;tous jours prenez;regulierement;observance;combien fois", "Franchement, une fois sur deux. Quand ça va bien, j'arrête."],
    ke_technique: ['exam', "Faire montrer la technique d'inhalation", "montrez|montrer|montrer comment|technique;faire devant;demonstration|demontrer;comment prenez|utilisez inhalateur|symbicort|turbuhaler", "(Elle tourne la molette, aspire doucement sans avoir expiré avant, et ne retient pas sa respiration.)"],
    ke_fond: ['com', 'Expliquer le traitement de fond : tous les jours, même sans symptôme', "fond;tous jours meme|bien;chaque jour;meme quand|si bien;anti inflammatoire;inflammation bronches", "Ah… donc même quand je vais bien ?"],
    ke_crise: ['com', 'Expliquer le traitement de la crise (bronchodilatateur de secours)', "crise ventoline|traitement|secours;secours;dilate|ouvre bronches;bronchodilatateur crise", "D'accord, la Ventoline c'est le secours."],
    ke_geste: ['com', 'Corriger la technique (expirer, inspirer fort, apnée, rincer la bouche)', "souffler|expirer|vider avant|poumons|fond;inspirer|aspirer fort|rapide|profond|profondement;bloquer|retenir respiration|souffle;apnee;rincer bouche", "(Elle refait le geste correctement.) Comme ça ?"],
    ke_signes: ['com', 'Signes de gravité et quand appeler le 15', "appelez|appeler 15$|samu|urgences;gravite;soulage pas;inefficace;efficace pas;difficile parler;arrive pas parler", "D'accord, si la Ventoline ne marche pas, j'appelle."],
    ke_plan: ['com', "Plan d'action écrit et suivi (DEP, réévaluation)", "plan action|ecrit;debit pointe;dep$;peak flow;revoir semaines|mois;reconsulter;controle semaines|mois;efr$", "Un papier avec ce qu'il faut faire, oui ça m'aiderait."],
    ke_reform: ['com', 'Faire reformuler pour vérifier la compréhension', "reformul;redire|repeter|expliquer mots;resumer;retenez|retenu;compris quoi", "Alors : le Symbicort tous les jours matin et soir, la Ventoline si crise, et je souffle avant d'inspirer fort."],
  },
  dx: null,
  g: 'com_presentation, motif, ke_savoir:2, ke_observance:2, ke_technique:2!, tabac, allergies=Facteurs déclenchants (allergènes), ke_fond:3!, ke_crise:2, ke_geste:2, ke_signes:2!, tt_conseils:2=Arrêt du tabac / éviction des allergènes, ke_plan:2, ke_reform:2',
  voir: "Asthme <b>non contrôlé</b> : avant d'augmenter le traitement, on vérifie l'<b>observance</b>, la <b>technique d'inhalation</b> et les <b>facteurs déclenchants</b> (tabac, chat, acariens). Ici, la patiente confond traitement de fond et traitement de crise.",
  pec: ["Partir de ce que la patiente sait.", "Faire <b>montrer</b> la technique : corriger (expirer, inspirer rapide et profond pour une poudre, apnée 10 s, rincer la bouche après un corticoïde).", "Traitement de fond = <b>tous les jours</b>, même sans symptôme.", "Traitement de crise et <b>signes de gravité</b> (appeler le 15).", "Facteurs déclenchants : tabac, allergènes.", "Plan d'action écrit, débitmètre de pointe, réévaluation à 1-3 mois.", "Faire reformuler."],
  pieges: ["Augmenter le traitement sans vérifier observance et technique.", "Faire un cours magistral sans interaction."],
  refs: "GINA 2024 ; SPLF 2021 : asthme de l'adulte ; HAS : éducation thérapeutique.",
});

C({
  id: 'fmt-certif-agression', s: 'urgences', lvl: 'ecos', fmt: 'ecrit', sdd: [333, 351, 174],
  short: 'Agressé hier soir, il veut porter plainte', title: 'Certificat médical initial de coups et blessures',
  p: ['Thomas Leroy', 28, 'M'], look: { pain: 0.3 },
  ctx: "Vous êtes interne aux urgences. M. Leroy, 28 ans, a été agressé hier soir à la sortie d'un bar. Il souhaite porter plainte et vous demande un certificat médical.",
  write: {
    label: 'Rédiger le certificat',
    tpl: 'CERTIFICAT MÉDICAL INITIAL\n\n',
    model: `CERTIFICAT MÉDICAL INITIAL

Je soussigné, Dr Martin Durand, interne aux urgences du centre hospitalier de Tours,
certifie avoir examiné le 14/12/2026 à 10 h M. Thomas Leroy, né le 03/04/1998.

Selon ses dires, il aurait été victime le 13/12/2026 vers 23 h de coups de poing au visage
et d'un coup de pied au thorax.
Il se plaint de douleurs de la pommette droite et de l'hémithorax gauche.

À l'examen, je constate :
- une ecchymose violacée de 4 x 3 cm de la pommette droite ;
- une plaie de 1 cm de l'arcade sourcilière droite, suturée (2 points) ;
- une douleur à la palpation de la 8e côte gauche, sans déformation ni emphysème.
La radiographie thoracique ne montre pas de fracture.

Ces lésions entraînent une incapacité totale de travail (ITT) de 3 jours, sous réserve de complications.

Certificat établi à la demande de l'intéressé et remis en main propre.
Signature`,
  },
  a: {
    motif: "Je me suis fait agresser hier soir. Je veux porter plainte, il me faut un certificat.",
    debut: "Hier soir, vers 23 h, en sortant d'un bar.",
    trauma: "Deux types m'ont mis des coups de poing au visage, puis un coup de pied dans les côtes quand j'étais par terre.",
    sg_malaise: "Non, je n'ai pas perdu connaissance.",
    sg_cephalees: "Un peu mal à la tête hier, plus maintenant.",
    localisation: "La joue droite et les côtes à gauche, surtout quand je respire fort.",
    sg_dyspnee: "Juste mal quand j'inspire fort.",
    traitements: "Rien. Pas d'anticoagulant.",
    alcool: "Deux bières, pas plus.",
    ex_neuro: "Examen neurologique normal, GCS 15.",
    ex_ap: "Auscultation pulmonaire normale, pas d'emphysème sous-cutané.",
    img_rx_thorax: "Pas de fracture costale visible, pas de pneumothorax.",
    com_annonce: "D'accord. Et je dois faire quoi avec ce certificat ?",
  },
  ki: {
    kx_face: ['exam', 'Examen et description des lésions du visage', "visage;face$;pommette;joue;arcade;nez;machoire;dents", "Ecchymose violacée de 4 × 3 cm de la pommette droite. Plaie de 1 cm de l'arcade sourcilière droite (à suturer). Pas de déformation du nez, articulé dentaire normal, pas d'anesthésie sous-orbitaire."],
    kx_cotes: ['exam', 'Palpation du thorax / des côtes', "cote|cotes|costal|costale;grill;palpe|palpation thorax", "Douleur exquise à la palpation de la 8e côte gauche, sans déformation, sans crépitation."],
  },
  dx: null,
  g: 'motif, debut, trauma:2=Circonstances (date, heure, mécanisme), sg_malaise=Perte de connaissance, traitements=Anticoagulants, kx_face:2!, kx_cotes:2, ex_neuro, img_rx_thorax, doc_prescripteur, doc_date:2, doc_patient, doc_dires:2!, doc_constat:3!, doc_itt:3!, doc_remis:2, doc_signature',
  voir: "Le certificat de coups et blessures décrit de façon <b>objective</b> les lésions constatées, rapporte les faits au <b>conditionnel / selon les dires</b> de la victime, et fixe une <b>durée d'ITT</b> (incapacité totale de travail au sens pénal, différente d'un arrêt de travail).",
  pec: ["Interroger sur les circonstances (date, heure, mécanisme) et les symptômes.", "Examen complet, lésion par lésion (siège, taille, couleur, aspect).", "Rédiger : identité du médecin et de la victime, date et heure de l'examen, dires de la victime au conditionnel, constatations objectives, examens complémentaires, <b>ITT</b> « sous réserve de complications ».", "Remis en main propre à la victime. Ne jamais désigner un coupable."],
  pieges: ["Écrire les faits comme certains (« a été agressé par… »).", "Confondre ITT et arrêt de travail.", "Oublier la date et l'heure de l'examen."],
  refs: "HAS 2011 : certificat médical initial concernant une personne victime de violences ; Code pénal (ITT).",
});

C({
  id: 'fmt-interp-gds', s: 'urgences', lvl: 'ecos', fmt: 'interpretation', sdd: [192, 197, 208, 202],
  short: 'Gaz du sang et ionogramme d’un jeune homme qui vomit', title: 'Interprétation : acidose métabolique à trou anionique augmenté (acidocétose)',
  p: ['Léo Martin', 22, 'M'], sp: 'Examinateur',
  ctx: "Station d'interprétation. Un homme de 22 ans est amené aux urgences pour douleurs abdominales, vomissements et respiration ample depuis 24 heures. Vous recevez son gaz du sang artériel (en air ambiant) et son ionogramme. Analysez-les à voix haute pour l'examinateur, concluez, puis proposez la prise en charge.",
  docs: [['Gaz du sang artériel et ionogramme', `<table>
    <tr><th>Gaz du sang (air ambiant)</th><th></th><th>Normes</th></tr>
    <tr><td>pH</td><td class="ab">7,29</td><td>7,38 – 7,42</td></tr>
    <tr><td>PaCO₂</td><td class="ab">26 mmHg</td><td>38 – 42</td></tr>
    <tr><td>HCO₃⁻</td><td class="ab">12 mmol/L</td><td>22 – 26</td></tr>
    <tr><td>PaO₂</td><td>102 mmHg</td><td>80 – 100</td></tr>
    <tr><td>Lactates</td><td>1,4 mmol/L</td><td>&lt; 2</td></tr>
    <tr><th>Ionogramme</th><th></th><th></th></tr>
    <tr><td>Na⁺</td><td class="ab">131 mmol/L</td><td>135 – 145</td></tr>
    <tr><td>Cl⁻</td><td>95 mmol/L</td><td>98 – 107</td></tr>
    <tr><td>K⁺</td><td class="ab">5,6 mmol/L</td><td>3,5 – 5</td></tr>
    <tr><td>Glucose</td><td class="ab">32 mmol/L (5,8 g/L)</td><td>4 – 6</td></tr>
    <tr><td>Créatinine</td><td>110 µmol/L</td><td>60 – 110</td></tr>
  </table>`]],
  a: {
    bio_cetone: "Cétonémie capillaire : 5,8 mmol/L.",
    com_annonce: NOTE,
  },
  ki: {
    gi_ph: ['raison', 'pH abaissé : acidémie', "acidemie;ph bas|abaisse|diminue|inferieur|acide", NOTE],
    gi_meta: ['raison', 'Acidose métabolique (HCO₃⁻ abaissés)', "acidose metabolique bicarbonates|hco3;acidose metabolique;bicarbonates|hco3 bas|abaisses|diminues|effondres|12", NOTE],
    gi_comp: ['raison', 'Compensation respiratoire adaptée (PaCO₂ basse attendue ≈ 26)', "compens;hyperventil;paco2|capnie|co2 basse|abaissee|diminuee|26;winter", NOTE],
    gi_ta: ['raison', 'Trou anionique calculé et augmenté (≈ 24)', "trou anionique;anion gap;ta$", NOTE],
    gi_na: ['raison', 'Natrémie corrigée par la glycémie (≈ 139 : normale)', "natremie|sodium corrige|corrigee|correction;fausse|pseudo hyponatremie", NOTE],
    gi_k: ['raison', 'Kaliémie élevée malgré un déficit global en potassium', "kaliemie|potassium eleve|elevee|augmente|augmentee|haut|haute;hyperkaliemie;deficit potassium|stock", NOTE],
  },
  fx: {
    tt_bicar: { pen: 1, why: "Pas de bicarbonate dans l'acidocétose avec pH > 6,9 : l'insuline corrige l'acidose." },
  },
  dx: ['acidocetose', 'acidose metabolique;diabete', 'Acidose métabolique à trou anionique augmenté par acidocétose diabétique (diabète de type 1 probable)'],
  g: 'gi_ph:2, gi_meta:2!, gi_comp:2, gi_ta:2!, gi_na, gi_k, bio_cetone:2=Cétonémie (confirmer la cétose), tt_vvp, tt_remplissage:2!, tt_insuline:2!, tt_potassium=Surveillance / apport de potassium, dx:3',
  voir: "Analyse en étapes : <b>pH bas</b> (acidémie) → <b>HCO₃⁻ bas</b> (métabolique) → <b>PaCO₂ basse</b> adaptée (compensation, Winter : 1,5 × 12 + 8 ≈ 26) → <b>trou anionique</b> = Na – (Cl + HCO₃) = 131 – 107 = 24 (augmenté) → hyperglycémie + cétose = <b>acidocétose diabétique</b>.",
  pec: ["Toujours raisonner dans l'ordre : pH, mécanisme, compensation, trou anionique.", "Natrémie corrigée = Na + 1,6 × (glycémie en g/L – 1) ≈ 139 : la « hyponatrémie » est due à l'hyperglycémie.", "Kaliémie haute mais <b>déficit global</b> : elle va chuter sous insuline, apport de potassium à prévoir.", "Prise en charge : remplissage, insuline IV, potassium, surveillance horaire ; recherche du facteur déclenchant."],
  pieges: ["Oublier de calculer le trou anionique.", "Donner du bicarbonate.", "Ne pas anticiper l'hypokaliémie sous insuline."],
  refs: "SFE / SFMU : acidocétose diabétique ; Collège de néphrologie : troubles acido-basiques.",
});

C({
  id: 'fmt-ordo-pac', s: 'pneumo', lvl: 'debutant', fmt: 'ecrit', sdd: [255, 342, 250],
  short: 'Rédiger l’ordonnance d’une pneumonie traitée en ville', title: 'Ordonnance d’antibiotique pour une pneumonie aiguë communautaire',
  p: ['Karim Benali', 45, 'M'],
  ctx: "Vous êtes externe en médecine générale, avec le médecin. M. Benali, 45 ans, sans antécédent, a une pneumonie aiguë communautaire sans signe de gravité (radiographie : foyer lobaire inférieur droit). Le médecin vous demande de rédiger l'ordonnance et de l'expliquer au patient.",
  write: {
    label: 'Rédiger l’ordonnance',
    tpl: '',
    model: `Dr Claire Moreau, médecin généraliste, 12 rue des Lilas, Tours — RPPS 10001234567
Le 14/12/2026

M. Karim Benali, 45 ans, 80 kg

Amoxicilline 1 g : 1 comprimé 3 fois par jour (matin, midi et soir) pendant 7 jours. (Arrêt possible à 3 ou 5 jours si le médecin constate la stabilité clinique.)
Paracétamol 1 g : 1 comprimé jusqu'à 3 fois par jour si fièvre ou douleur, 6 heures minimum entre deux prises, pendant 5 jours.

Signature`,
  },
  a: {
    motif: "J'ai de la fièvre et je tousse depuis 3 jours, le docteur dit que c'est une pneumonie.",
    allergies: "Non, aucune allergie aux médicaments.",
    traitements: "Rien.",
    atcd_med: "Rien de particulier.",
    alcool: "Un verre de temps en temps.",
    com_questions: "Et si ça ne va pas mieux ?",
    com_annonce: "D'accord, trois fois par jour pendant une semaine, et le docteur me revoit dans trois jours.",
  },
  fx: {
    tt_fq: { pen: 1, why: "Les fluoroquinolones ne sont pas le traitement de première intention d'une PAC sans comorbidité." },
    tt_macrolide: { pen: 0.5, why: "Macrolide seul : seulement si suspicion de bactérie atypique, pas en première intention ici." },
  },
  dx: null,
  g: 'motif, allergies:3!=Allergies médicamenteuses, traitements=Traitements en cours, doc_prescripteur, doc_date, doc_patient, doc_age_poids, tt_amox:3!=Amoxicilline, doc_posologie:2, doc_rythme:2, doc_duree:2!, tt_antalgique=Antipyrétique / antalgique, doc_signature, com_annonce:2=Expliquer l’ordonnance, tt_consignes:3!=Consignes : réévaluation à 48-72 h et signes devant faire reconsulter',
  voir: "PAC sans gravité de l'adulte sain : <b>amoxicilline 1 g × 3/j</b>, 7 jours au plus (3 jours si la stabilité clinique est obtenue à J3, 5 jours si elle l'est à J5), après avoir vérifié l'absence d'<b>allergie</b>. Une ordonnance doit être complète et lisible.",
  pec: ["Vérifier allergies, traitements, poids, fonction rénale si besoin.", "Ordonnance : prescripteur (nom, qualité, adresse, RPPS), date, patient (nom, âge, poids), médicament en DCI, dosage, forme, posologie, rythme, durée, signature.", "Antipyrétique.", "<b>Réévaluation à 48-72 h</b> ; reconsulter si aggravation (dyspnée, confusion, fièvre persistante)."],
  pieges: ["Oublier de demander les allergies.", "Oublier la durée.", "Prescrire une fluoroquinolone en première intention."],
  refs: "SPILF/SPLF 2025 : pneumonies aiguës communautaires ; code de la santé publique (mentions obligatoires de l'ordonnance).",
});
