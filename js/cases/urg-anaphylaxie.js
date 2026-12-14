CASES.push({
  id: 'urg-anaphylaxie',
  service: 'urgences',
  level: 'ecos',
  short: 'Malaise après une piqûre de guêpe',
  title: "Choc anaphylactique après piqûre d'hyménoptère",
  patient: { name: 'Léa Garnier', age: 34, sex: 'F' },
  look: { pain: 0.35, flush: 0.75, sweat: 0.3, reliefBy: ['tt_adrenaline'] },
  voice: 'f',
  duration: 480,
  context: "Vous êtes externe aux urgences. Mme Garnier, 34 ans, est amenée par les pompiers pour un malaise survenu 15 minutes après une piqûre de guêpe dans son jardin.",
  tasks: ['Évaluez la gravité de la situation.', 'Débutez la prise en charge en urgence.', 'Expliquez à la patiente ce qui lui arrive et la suite.'],
  vitals: { fc: 128, pas: 78, pad: 42, fr: 28, spo2: 91, temp: 37.0, gcs: 15 },
  course: {
    rate: { pas: -5, pad: -3, fc: 3, spo2: -1.5, fr: 1 },
    target: { fc: 96, pas: 112, pad: 68, fr: 18, spo2: 98, gcs: 15 },
    dead: { minPas: 42, minSpo2: 72 },
  },
  events: [
    { at: 60, unless: ['tt_adrenaline'], who: 'patient', text: "J'ai… du mal à respirer… ma gorge serre…" },
    { at: 170, unless: ['tt_adrenaline'], who: 'narrator', text: '⚠️ La patiente devient somnolente, des marbrures apparaissent sur les genoux.', eff: { gcs: -3 }, alert: true },
  ],
  answers: {
    com_presentation: "Bonjour… aidez-moi, je ne me sens pas bien du tout…",
    motif: "Je me suis fait piquer par une guêpe dans le jardin… et puis tout a gonflé, ça gratte partout, j'ai du mal à respirer…",
    debut: "Il y a un quart d'heure à peu près, juste après la piqûre.",
    mode_debut: "Tout est arrivé très vite, en quelques minutes.",
    localisation: "La piqûre, c'est sur l'avant-bras droit.",
    sg_dyspnee: "Oui… j'ai du mal à respirer, ça siffle.",
    sg_gorge: "Oui, j'ai l'impression que ma gorge se serre, et ma voix est bizarre.",
    sg_cutane: "Ça me gratte partout, j'ai des plaques rouges sur tout le corps.",
    sg_malaise: "J'ai la tête qui tourne, j'ai cru que j'allais tomber dans les pommes dans le camion.",
    sg_nausees: "Oui, j'ai la nausée, et mal au ventre.",
    sg_digestif: "J'ai un peu mal au ventre, c'est tout.",
    deja: "L'an dernier j'ai été piquée, ma main avait beaucoup gonflé, mais rien de comparable.",
    allergies: "Je ne savais pas que j'étais allergique aux guêpes… Juste un peu aux acariens.",
    atcd_med: "Un peu d'asthme quand j'étais petite, plus rien depuis des années.",
    traitements: "Juste la pilule.",
    gyneco_contraception: "La pilule.",
    gyneco_grossesse: "Non, je prends ma pilule.",
    profession: "Je suis professeure des écoles.",
    com_annonce: "Une allergie ?! Mais c'était juste une guêpe… Je risque quoi ?",
    ex_inspection: "Patiente anxieuse, pâle, en sueurs. Urticaire géante généralisée, œdème des lèvres et des paupières.",
    ex_ap: "Sibilants diffus bilatéraux, tirage sus-claviculaire.",
    ex_ac: "Tachycardie régulière à 128/min, pas de souffle.",
    ex_orl: "Œdème des lèvres et de la luette, dysphonie.",
    ex_cutane: "Urticaire généralisée. Point de piqûre sur l'avant-bras droit, pas de dard restant.",
    ex_abdo: "Abdomen souple, sensibilité diffuse sans défense.",
    ex_pouls: "Pouls radiaux filants, temps de recoloration cutanée à 4 s.",
    ex_hydratation: "Temps de recoloration cutanée allongé à 4 s.",
    ex_glasgow: "Consciente, orientée, mais très anxieuse. GCS 15.",
    bio_tryptase: "Tryptase sérique prélevée (à doser aussi vers H2 et à distance, > 24 h). Résultat différé : 42 µg/L (N < 11,4).",
    bs_ecg: "Tachycardie sinusale à 130/min, pas de trouble de la repolarisation.",
    bio_gds: "pH 7,31 ; PaO2 61 mmHg ; PaCO2 33 mmHg ; lactates 3,2 mmol/L.",
    bio_lactates: "Lactates 3,2 mmol/L.",
    sc_score: "Classification de Ring et Messmer : atteinte cutanéo-muqueuse + hypotension + bronchospasme → grade III.",
  },
  fx: {
    tt_adrenaline: { stab: 0.75, eff: { pas: 22, pad: 14, fc: -12, spo2: 3, fr: -5 }, say: "Adrénaline 0,5 mg IM injectée dans la face antérolatérale de la cuisse.", react: "Ça… ça va un peu mieux, je respire mieux…" },
    tt_remplissage: { stab: 0.25, eff: { pas: 8, pad: 4 }, say: "Remplissage par NaCl 0,9 % (20 mL/kg) débuté." },
    tt_o2: { stab: 0.05, eff: { spo2: 4 }, say: "Oxygène au masque à haute concentration." },
    tt_jambes: { stab: 0.05, eff: { pas: 4 }, say: "Patiente allongée, jambes surélevées." },
    tt_bronchodil: { eff: { spo2: 2 }, say: "Aérosol de salbutamol débuté." },
    tt_cortico: { say: "Corticoïde administré." },
    tt_antiH1: { say: "Antihistaminique administré." },
    tt_retour_domicile: { pen: 3, why: "Un choc anaphylactique impose une surveillance hospitalière (au moins 6 h, plus si choc) : risque de réaction biphasique." },
    tt_choc_ext: {},
  },
  dx: {
    full: 'anaphyla;choc anaphylactique',
    partial: 'allergie|allergique;urticaire;oedeme quincke;angioedeme;quincke',
    label: "Choc anaphylactique (grade III) après piqûre d'hyménoptère",
  },
  grid: [
    { id: 'com_presentation', pts: 1 },
    { id: 'ex_constantes', pts: 2, label: 'Scoper / prendre les constantes', before: 90 },
    { id: 'motif', pts: 1 },
    { any: ['sg_dyspnee', 'sg_gorge'], pts: 1, label: 'Rechercher une atteinte respiratoire / laryngée' },
    { id: 'allergies', pts: 1 },
    { any: ['atcd_med', 'traitements'], pts: 1, label: 'Antécédents (asthme) et traitements (bêtabloquant ?)' },
    { any: ['ex_ap', 'ex_orl', 'ex_inspection'], pts: 1, label: 'Examen ciblé (peau, voies aériennes, poumons)' },
    { id: 'tt_adrenaline', pts: 5, crit: true, before: 150, label: 'Adrénaline IM 0,5 mg en urgence' },
    { id: 'tt_jambes', pts: 1, label: 'Position adaptée (allongée, jambes surélevées)' },
    { id: 'tt_o2', pts: 1 },
    { id: 'tt_vvp', pts: 1 },
    { id: 'tt_remplissage', pts: 2 },
    { id: 'bio_tryptase', pts: 1, label: 'Dosage de la tryptase' },
    { id: 'dx', pts: 2 },
    { id: 'tt_hospit', pts: 1, label: 'Surveillance hospitalière' },
    { id: 'tt_auto_injecteur', pts: 1, label: "Prescrire 2 stylos d'adrénaline" },
    { id: 'tt_allergo', pts: 1, label: "Bilan allergologique (désensibilisation au venin)" },
    { id: 'com_annonce', pts: 1 },
  ],
  debrief: `
<h3>Ce qu'il fallait voir</h3>
<p>Signes cutanéo-muqueux brutaux après une exposition (piqûre) + <b>hypotension</b> (78/42) + <b>bronchospasme</b> et atteinte laryngée = <b>anaphylaxie grade III</b> (Ring et Messmer). Le diagnostic est clinique et ne doit attendre aucun examen.</p>
<h3>Prise en charge attendue</h3>
<ol>
<li><b>Adrénaline IM immédiate</b> : 0,01 mg/kg, max 0,5 mg chez l'adulte, dans la face antérolatérale de la cuisse. À répéter après 5 à 10 min si besoin. C'est LE traitement : tout retard augmente la mortalité.</li>
<li>Appel à l'aide, <b>position</b> : allongée jambes surélevées (demi-assise si la détresse respiratoire domine), sans jamais la mettre debout.</li>
<li>Oxygène à haut débit, scope, <b>2 VVP</b>, <b>remplissage</b> par cristalloïdes (20 mL/kg).</li>
<li>Si le bronchospasme persiste : salbutamol en aérosol. Si le choc est réfractaire : adrénaline IV titrée en milieu spécialisé.</li>
<li>Antihistaminiques et corticoïdes : <b>traitements de 2e ligne</b>, ils ne remplacent JAMAIS l'adrénaline et ne doivent pas la retarder.</li>
<li><b>Tryptase</b> : dosage précoce (idéalement 30 min à 2 h après le début), puis à distance (> 24 h) pour avoir la valeur de base.</li>
<li><b>Surveillance hospitalière</b> (au moins 6 h, plus longue si choc) : risque de réaction biphasique.</li>
<li>À la sortie : <b>2 stylos auto-injecteurs</b> d'adrénaline avec éducation, carte d'allergique, <b>consultation d'allergologie</b> (immunothérapie au venin d'hyménoptère).</li>
</ol>
<h3>Pièges</h3>
<ul>
<li>Donner un antihistaminique ou un corticoïde « en attendant ».</li>
<li>Les <b>bêtabloquants</b> rendent l'adrénaline moins efficace : il faut y penser (glucagon si choc réfractaire).</li>
<li>Un antécédent d'asthme est un facteur de gravité.</li>
</ul>`,
  refs: "Collège de Médecine d'Urgence / Collège d'Allergologie : anaphylaxie. Recommandations SFMU-SFA 2016 ; EAACI 2021.",
});
