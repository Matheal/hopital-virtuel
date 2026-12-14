CASES.push({
  id: 'nephro-pna',
  service: 'nephro',
  level: 'debutant',
  short: 'Fièvre et douleur lombaire',
  title: 'Pyélonéphrite aiguë simple sans signe de gravité',
  patient: { name: 'Camille Roux', age: 26, sex: 'F' },
  look: { pain: 0.5 },
  voice: 'f',
  duration: 720,
  context: "Vous êtes externe aux urgences. Mme Roux, 26 ans, consulte pour de la fièvre et une douleur du dos.",
  tasks: ["Menez l'interrogatoire et l'examen clinique.", 'Proposez les examens complémentaires.', 'Proposez une prise en charge et expliquez-la à la patiente.'],
  vitals: { fc: 104, pas: 118, pad: 70, fr: 18, spo2: 98, temp: 39.4, gcs: 15 },
  answers: {
    motif: "J'ai de la fièvre depuis hier, des frissons, et très mal dans le dos, à droite.",
    debut: "La fièvre depuis hier soir. Mais ça a commencé il y a 3-4 jours avec des brûlures en faisant pipi.",
    localisation: "En bas du dos, à droite. (Elle montre la fosse lombaire droite.)",
    irradiation: "Un peu vers le ventre, devant, et vers le bas.",
    caractere: "Une douleur sourde, constante.",
    intensite: "5 sur 10.",
    sg_urinaire: "Oui, ça brûle quand j'urine, j'ai envie tout le temps, et les urines sentent fort.",
    sg_fievre: "39,5 ce matin, avec des frissons.",
    sg_nausees: "Un peu nauséeuse, mais je n'ai pas vomi. J'arrive à boire et à prendre des cachets.",
    sg_hemorragie: "Non.",
    sg_digestif: "Non, le transit est normal.",
    sg_malaise: "Non.",
    gyneco_ddr: "Il y a 2 semaines.",
    gyneco_contraception: "La pilule.",
    gyneco_grossesse: "Non, je ne pense pas, je prends ma pilule.",
    gyneco_rapports: "Oui, avec mon copain.",
    atcd_med: "Des cystites de temps en temps : deux l'an dernier.",
    traitements: "La pilule. Et j'ai pris de la ciprofloxacine il y a 3 mois pour une cystite.",
    allergies: "Aucune.",
    tabac: "Non.",
    atcd_chir: "Non.",
    profession: "Je suis infirmière.",
    mode_vie: "Je vis avec mon copain.",
    com_annonce: "Une infection du rein ? Je dois rester hospitalisée ?",
    ex_lombaires: "Douleur à l'ébranlement de la fosse lombaire droite (Giordano positif).",
    ex_abdo: "Abdomen souple, sensibilité du flanc droit, pas de défense.",
    ex_inspection: "Patiente fébrile, frissonnante, bien colorée, pas de marbrures.",
    ex_tv: "Non indiqué ici.",
    bs_bu: "BU : leucocytes +++, nitrites +.",
    bio_ecbu: "ECBU : leucocyturie 10⁵/mL, E. coli 10⁶ UFC/mL. Antibiogramme : sensible aux C3G, résistant à l'amoxicilline et à la ciprofloxacine.",
    bio_hcg: "β-hCG négatifs.",
    bio_creat: "Créatinine 68 µmol/L.",
    bio_crp: "CRP 160 mg/L.",
    bio_nfs: "Leucocytes 15 G/L à PNN.",
    bio_hemoc: "Hémocultures prélevées (non systématiques dans la PNA simple : à faire en cas de doute diagnostique ou de gravité).",
    img_echo_renale: "Pas de dilatation des cavités pyélocalicielles, pas d'obstacle, pas d'abcès.",
    img_tdm_abdo: "Plages hypodenses triangulaires du rein droit compatibles avec une PNA. Pas d'obstacle, pas d'abcès.",
    sc_score: "Pas de signe de gravité (pas de sepsis, pas de choc, pas de geste urologique) ni de facteur de risque de complication → PNA SIMPLE.",
  },
  fx: {
    tt_c3g: { say: "Ceftriaxone 1 g en IV/IM, relais per os adapté à l'antibiogramme." },
    tt_fq: { pen: 2, why: "Fluoroquinolone reçue il y a moins de 6 mois → risque de résistance : à éviter en probabiliste (et la souche est effectivement résistante)." },
    tt_amox: { pen: 1, why: "Amoxicilline en probabiliste : trop de résistances d'E. coli." },
    tt_augmentin: { pen: 1, why: "Amoxicilline–acide clavulanique : non recommandée en probabiliste dans la PNA (taux de résistance élevé)." },
    tt_ains: { pen: 1, why: "AINS déconseillés au cours des PNA." },
    tt_hospit: { pen: 0.5, why: "PNA simple sans signe de gravité, sans vomissements, avec un bon entourage : traitement ambulatoire." },
  },
  dx: {
    full: 'pyelonephrite;pna$',
    partial: 'infection urinaire;cystite;iu$;infection rein',
    label: 'Pyélonéphrite aiguë simple, sans signe de gravité',
  },
  grid: [
    { id: 'com_presentation', pts: 1 },
    { id: 'com_hygiene', pts: 1 },
    { id: 'com_consentement', pts: 1 },
    { id: 'motif', pts: 1 },
    { id: 'debut', pts: 1 },
    { id: 'sg_urinaire', pts: 1, label: 'Signes fonctionnels urinaires' },
    { id: 'sg_fievre', pts: 1 },
    { id: 'sg_nausees', pts: 1, label: 'Vomissements (traitement per os possible ?)' },
    { any: ['gyneco_ddr', 'gyneco_grossesse', 'bio_hcg'], pts: 2, crit: true, label: 'Éliminer une grossesse' },
    { id: 'atcd_med', pts: 1, label: 'Antécédents uro-néphrologiques' },
    { id: 'traitements', pts: 2, label: 'Antibiotique récent (FQ < 6 mois)' },
    { id: 'allergies', pts: 1 },
    { id: 'ex_constantes', pts: 1 },
    { id: 'ex_lombaires', pts: 2 },
    { id: 'bs_bu', pts: 2 },
    { id: 'bio_ecbu', pts: 3, crit: true, beforeIds: ['tt_c3g', 'tt_fq', 'tt_amox', 'tt_augmentin'], label: 'ECBU AVANT antibiothérapie' },
    { id: 'bio_creat', pts: 1 },
    { id: 'dx', pts: 2 },
    { id: 'tt_c3g', pts: 3, crit: true, label: 'Antibiothérapie probabiliste adaptée (C3G)' },
    { id: 'tt_retour_domicile', pts: 1 },
    { id: 'tt_consignes', pts: 2, label: 'Réévaluation à 72 h avec l\'antibiogramme' },
    { id: 'com_annonce', pts: 1 },
  ],
  debrief: `
<h3>Ce qu'il fallait voir</h3>
<p>Fièvre, frissons, douleur lombaire unilatérale, précédés de signes de cystite : <b>pyélonéphrite aiguë</b>. Sans signe de gravité ni facteur de risque de complication (pas de grossesse, pas d'uropathie, pas d'immunodépression…) : PNA <b>simple</b>.</p>
<h3>Prise en charge attendue</h3>
<ol>
<li><b>BU</b> puis <b>ECBU avant toute antibiothérapie</b>. β-hCG chez une femme en âge de procréer, créatinine, CRP.</li>
<li>Imagerie : <b>non systématique</b> dans une PNA simple d'évolution favorable selon les recommandations récentes. Uroscanner (ou échographie) si PNA hyperalgique, doute diagnostique ou évolution défavorable à 72 h. Vérifie la position actuelle de ton référentiel.</li>
<li>Antibiothérapie probabiliste : <b>C3G parentérale (ceftriaxone)</b> ou fluoroquinolone. Ici, une <b>fluoroquinolone a été prise il y a moins de 6 mois</b> → on l'évite.</li>
<li>Relais per os adapté à l'<b>antibiogramme</b>. Durée totale : 7 jours (FQ ou β-lactamine parentérale) à 10 jours (autres molécules).</li>
<li>Traitement <b>ambulatoire</b>, réévaluation clinique à 72 h. ECBU de contrôle non systématique.</li>
</ol>
<h3>Pièges</h3>
<ul>
<li>Débuter l'antibiotique avant l'ECBU.</li>
<li>Oublier de demander les antibiotiques récents (FQ &lt; 6 mois) et d'éliminer une grossesse.</li>
<li>Amoxicilline ou amoxicilline–acide clavulanique en probabiliste.</li>
</ul>`,
  refs: "Collège des maladies infectieuses (ECN.Pilly) / Collège d'urologie : infections urinaires de l'adulte. Recommandations SPILF 2015, actualisées 2017-2018.",
});
