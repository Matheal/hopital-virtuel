CASES.push({
  id: 'pedia-bronchiolite',
  service: 'pedia',
  level: 'debutant',
  short: 'Nourrisson qui tousse et respire vite',
  title: 'Bronchiolite aiguë du nourrisson, forme légère',
  patient: { name: 'Léo Moreau', age: 0, ageLabel: '5 mois', sex: 'M' },
  speaker: { label: 'Mme Moreau (mère)' },
  voice: 'f',
  duration: 720,
  context: "Vous êtes externe aux urgences pédiatriques. Léo, 5 mois, est amené par sa mère pour une toux et une gêne respiratoire depuis 2 jours.",
  tasks: ['Interrogez la mère.', "Examinez l'enfant et évaluez la gravité.", 'Proposez une prise en charge.', 'Donnez les conseils et consignes à la mère.'],
  vitals: { fc: 150, pas: 85, pad: 50, fr: 48, spo2: 96, temp: 38.1 },
  answers: {
    com_presentation: "Bonjour docteur.",
    com_identite: "Il s'appelle Léo Moreau, il a 5 mois.",
    motif: "Il tousse depuis 2 jours, il a le nez qui coule, et depuis hier il respire plus vite. Je me suis inquiétée.",
    debut: "Le nez qui coule depuis 3 jours, la toux depuis 2 jours, et il respire plus vite depuis hier soir.",
    sg_fievre: "Un peu, 38,2 hier soir.",
    sg_toux: "Une toux grasse, par quintes. Il ne devient ni rouge ni bleu pendant les quintes.",
    sg_dyspnee: "Il respire plus vite que d'habitude, on voit son ventre bouger.",
    ped_alimentation: "Il boit un peu moins : à peu près 600 mL au lieu de 750 mL par jour. Mais s'il prend de petits biberons, il les finit.",
    ped_couches: "Oui, il mouille bien ses couches, comme d'habitude.",
    ped_comportement: "Il est un peu grognon, mais il sourit encore et il joue entre les biberons.",
    ped_apnee: "Non, jamais d'arrêt de la respiration, il n'est jamais devenu bleu.",
    ped_naissance: "Il est né à terme, à 39 semaines, accouchement normal, 3,4 kg.",
    sg_nausees: "Il a vomi une fois après une quinte de toux.",
    sg_digestif: "Pas de diarrhée.",
    sg_aeg: "Il pesait 7,2 kg à la PMI la semaine dernière.",
    atcd_med: "Rien, il n'a jamais été malade. Pas de problème au cœur ni aux poumons.",
    traitements: "Rien, juste du sérum phy pour le nez.",
    allergies: "Non.",
    vaccins: "Il est à jour, et il a eu le Beyfortus à la maternité.",
    tabac: "Son père fume… mais sur le balcon.",
    voyage_contage: "Il va à la crèche. Et sa grande sœur était enrhumée la semaine dernière.",
    mode_vie: "On vit en appartement, il a une grande sœur de 3 ans.",
    atcd_fam: "Rien de particulier. Pas d'asthme dans la famille.",
    com_annonce: "Une bronchiolite… Ça va passer tout seul ? Il ne faut pas de médicaments ?",
    com_questions: "Combien de temps ça va durer ?",
    ex_inspection: "Nourrisson tonique, réactif, rose, qui sourit à l'examinateur. Rhinorrhée claire.",
    ex_resp_ped: "Tirage intercostal discret. Pas de balancement thoraco-abdominal, pas de battement des ailes du nez, pas de geignement. FR 48/min.",
    ex_ap: "Sibilants et crépitants fins diffus, bilatéraux et symétriques.",
    ex_ac: "Tachycardie régulière à 150/min, pas de souffle.",
    ex_hydratation: "Fontanelle normotendue, muqueuses humides, pas de pli cutané. TRC < 2 s.",
    ex_orl: "Rhinite claire, tympans normaux.",
    ex_cutane: "Pas d'éruption, pas de purpura.",
    ex_meninge: "Pas de raideur de nuque, fontanelle normotendue.",
    ex_glasgow: "Nourrisson réactif, tonique, réveillé.",
    img_rx_thorax: "Distension thoracique modérée, pas de foyer.",
    bio_nfs: "NFS sans particularité.",
    bio_crp: "CRP 8 mg/L.",
    sc_score: "Critères HAS 2019 : FR 48 (< 60), SpO2 96 % (> 92 %), alimentation à 80 % (> 50 %), lutte minime, pas d'apnée, âge 5 mois (> 2 mois), pas de comorbidité → FORME LÉGÈRE.",
  },
  fx: {
    tt_bronchodil: { pen: 1, why: "Les bronchodilatateurs ne sont pas recommandés dans la bronchiolite (HAS 2019)." },
    tt_cortico: { pen: 1, why: "Les corticoïdes ne sont pas recommandés dans la bronchiolite." },
    tt_amox: { pen: 1, why: "Pas d'antibiotique en l'absence de surinfection bactérienne (OMA purulente, fièvre élevée persistante…)." },
    tt_augmentin: { pen: 1, why: "Pas d'antibiotique en l'absence de surinfection bactérienne." },
    tt_c3g: { pen: 1, why: "Pas d'antibiotique dans une bronchiolite non compliquée." },
    tt_kine: { pen: 1, why: "La kinésithérapie respiratoire n'est pas recommandée dans la bronchiolite (HAS 2019)." },
    tt_hospit: { pen: 0.5, why: "Pas de critère d'hospitalisation : forme légère, âge > 2 mois, bon entourage." },
    tt_o2: { pen: 0.5, why: "SpO2 à 96 % : pas d'indication à l'oxygène." },
    tt_drp: { say: "Désobstruction rhinopharyngée au sérum physiologique montrée à la maman." },
    tt_antalgique: { say: "Paracétamol 15 mg/kg toutes les 6 h si fièvre mal tolérée." },
  },
  extraIntents: [],
  dx: {
    full: 'bronchiolite',
    partial: 'virale|virus;rhume;rhinopharyngite;infection respiratoire|respiratoires',
    label: 'Bronchiolite aiguë, forme légère',
  },
  grid: [
    { id: 'com_presentation', pts: 1 },
    { id: 'com_identite', pts: 1 },
    { id: 'com_hygiene', pts: 1 },
    { id: 'motif', pts: 1 },
    { id: 'debut', pts: 1 },
    { id: 'ped_alimentation', pts: 2, crit: true, label: "Quantifier l'alimentation (% des apports habituels)" },
    { id: 'ped_apnee', pts: 1, label: 'Rechercher des apnées / une cyanose' },
    { id: 'ped_comportement', pts: 1 },
    { id: 'ped_naissance', pts: 1, label: 'Prématurité ?' },
    { id: 'atcd_med', pts: 1, label: 'Comorbidités (cardiopathie, pathologie respiratoire)' },
    { id: 'sg_fievre', pts: 1 },
    { id: 'voyage_contage', pts: 1, label: 'Contage / mode de garde' },
    { id: 'tabac', pts: 1, label: 'Tabagisme passif' },
    { id: 'ex_constantes', pts: 2, label: 'Constantes avec SpO2 et FR' },
    { id: 'ex_resp_ped', pts: 2, label: 'Signes de lutte respiratoire' },
    { id: 'ex_ap', pts: 1 },
    { id: 'ex_hydratation', pts: 1 },
    { id: 'dx', pts: 2 },
    { id: 'sc_score', pts: 1, label: 'Évaluer la gravité (critères HAS)' },
    { id: 'tt_drp', pts: 2, label: 'Désobstruction rhinopharyngée' },
    { id: 'tt_fractionnement', pts: 1 },
    { id: 'tt_retour_domicile', pts: 1 },
    { id: 'tt_consignes', pts: 2, crit: true, label: 'Signes de gravité devant faire reconsulter' },
    { id: 'com_annonce', pts: 1 },
    { id: 'com_questions', pts: 1 },
  ],
  debrief: `
<h3>Ce qu'il fallait voir</h3>
<p>Premier épisode de sifflements chez un nourrisson de moins de 12 mois, en contexte d'infection virale des voies aériennes supérieures (rhinite) avec un contage : <b>bronchiolite aiguë</b>. Le diagnostic est <b>clinique</b> : aucun examen complémentaire n'est nécessaire dans une forme typique.</p>
<h3>Évaluer la gravité (HAS 2019)</h3>
<p>Il faut regarder l'état général, la FR, les signes de lutte, la SpO2 et l'<b>alimentation</b> (&lt; 50 % des apports habituels = grave). Il faut aussi rechercher les facteurs de risque : <b>âge &lt; 2 mois</b>, prématurité, comorbidités, contexte social défavorable. Ici : <b>forme légère</b>, donc retour à domicile.</p>
<h3>Prise en charge attendue</h3>
<ol>
<li><b>Désobstruction rhinopharyngée</b> au sérum physiologique, à montrer aux parents.</li>
<li><b>Fractionnement</b> de l'alimentation.</li>
<li>Couchage sur le dos, à plat. Éviction du <b>tabagisme passif</b>.</li>
<li>Paracétamol si fièvre mal tolérée.</li>
<li><b>Consignes de reconsultation</b> : alimentation &lt; 50 %, respiration très rapide, creusement, pauses respiratoires, enfant bleu ou moins réactif.</li>
<li>Évolution habituelle : maximum de gravité vers J2-J3, la toux peut durer 2 à 4 semaines.</li>
</ol>
<h3>Pièges (ce qui n'est PAS recommandé)</h3>
<ul>
<li>Bronchodilatateurs, corticoïdes, antibiotiques sans surinfection, kinésithérapie respiratoire de routine.</li>
<li>Radiographie de thorax ou biologie systématiques.</li>
</ul>
<p>Prévention : nirsévimab (Beyfortus) pour les nourrissons, ou vaccination maternelle anti-VRS pendant la grossesse.</p>`,
  refs: "Collège de pédiatrie : bronchiolite aiguë du nourrisson. Recommandations HAS 2019.",
});
