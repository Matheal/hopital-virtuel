CASES.push({
  id: 'gastro-appendicite',
  service: 'gastro',
  level: 'debutant',
  short: 'Douleur abdominale depuis hier soir',
  title: 'Appendicite aiguë non compliquée',
  patient: { name: 'Hugo Petit', age: 19, sex: 'M' },
  look: { pain: 0.6 },
  voice: 'm',
  duration: 720,
  context: "Vous êtes externe aux urgences. M. Petit, 19 ans, étudiant, consulte pour une douleur abdominale.",
  tasks: ["Menez l'interrogatoire et l'examen clinique.", 'Proposez les examens complémentaires.', 'Proposez une prise en charge et expliquez-la au patient.'],
  vitals: { fc: 96, pas: 124, pad: 72, fr: 16, spo2: 99, temp: 38.2, gcs: 15 },
  answers: {
    motif: "J'ai mal au ventre depuis hier soir, et maintenant c'est surtout en bas à droite.",
    debut: "Hier vers 20 h, d'abord autour du nombril, puis cette nuit ça s'est déplacé en bas à droite.",
    mode_debut: "Progressivement.",
    localisation: "Ici. (Il montre la fosse iliaque droite.) Au début c'était autour du nombril.",
    irradiation: "Non, ça reste là.",
    caractere: "Une douleur continue, qui serre.",
    intensite: "6 sur 10, 8 quand je marche.",
    facteurs: "Ça fait mal quand je marche, quand je tousse, et dans la voiture à chaque bosse.",
    sg_nausees: "J'ai vomi une fois cette nuit, et je n'ai pas faim du tout.",
    sg_aeg: "Je n'ai pas faim depuis hier.",
    sg_fievre: "Je me sens un peu chaud.",
    sg_digestif: "Pas de diarrhée. Je suis allé à la selle hier matin, normalement.",
    sg_urinaire: "Non, pas de brûlures, pas de sang dans les urines.",
    dernier_repas: "Hier midi. Depuis, je n'ai rien pu avaler.",
    atcd_med: "Rien.",
    atcd_chir: "Jamais opéré.",
    traitements: "J'ai pris un Doliprane cette nuit.",
    allergies: "Non.",
    tabac: "Non.",
    alcool: "Le week-end, en soirée.",
    drogues: "Non.",
    profession: "Je suis étudiant en STAPS.",
    atcd_fam: "Rien de particulier.",
    com_annonce: "Une appendicite ? Je vais devoir être opéré ? Quand ?",
    ex_abdo: "Défense en fosse iliaque droite, douleur maximale au point de McBurney, signe de Blumberg positif, psoas positif. Pas de masse, orifices herniaires libres.",
    ex_tr: "Non indispensable en 1re intention (peu contributif). Si fait : douleur à droite.",
    ex_lombaires: "Pas de douleur à l'ébranlement lombaire.",
    ex_inspection: "Patient algique, qui marche penché en avant.",
    bio_nfs: "Leucocytes 14,2 G/L dont PNN 11,8 G/L. Hb 15 g/dL.",
    bio_crp: "CRP 48 mg/L.",
    bs_bu: "BU négative : pas de leucocytes, pas de nitrites, pas de sang.",
    img_echo_abdo: "Appendice non compressible de 9 mm de diamètre, infiltration de la graisse péri-appendiculaire. Pas d'épanchement, pas d'abcès.",
    img_tdm_abdo: "Appendice de 10 mm, infiltré, sans abcès ni perforation.",
    bio_lipase: "Lipasémie normale.",
    bio_hepat: "Bilan hépatique normal.",
    bio_iono: "Ionogramme normal.",
    bio_creat: "Créatinine 78 µmol/L.",
    bio_coag: "Hémostase normale.",
    bio_groupe: "Groupe O Rhésus positif, RAI négatives.",
    sc_score: "Score d'Alvarado élevé (≥ 7) : douleur migratrice, anorexie, vomissement, défense en FID, Blumberg, fièvre, hyperleucocytose à PNN → appendicite probable.",
  },
  fx: {
    tt_chir: { say: "Avis chirurgical : appendicectomie par cœlioscopie en urgence.", react: "D'accord… c'est sous anesthésie générale ?" },
    tt_amox: { say: "Antibiothérapie à discuter avec le chirurgien (antibioprophylaxie per-opératoire si appendicite non compliquée)." },
    tt_augmentin: { say: "Antibiothérapie à discuter avec le chirurgien (antibioprophylaxie per-opératoire si appendicite non compliquée)." },
    tt_retour_domicile: { pen: 2, why: "Appendicite aiguë : prise en charge chirurgicale, pas de retour à domicile." },
    tt_ains: { pen: 0.5, why: "AINS déconseillés en préopératoire d'une infection intra-abdominale." },
  },
  dx: {
    full: 'appendicite;appendiculaire',
    partial: 'appendic',
    label: 'Appendicite aiguë non compliquée',
  },
  grid: [
    { id: 'com_presentation', pts: 1 },
    { id: 'com_identite', pts: 1 },
    { id: 'com_hygiene', pts: 1 },
    { id: 'com_consentement', pts: 1 },
    { id: 'motif', pts: 1 },
    { id: 'debut', pts: 1, label: 'Chronologie (douleur migratrice)' },
    { id: 'localisation', pts: 1 },
    { id: 'facteurs', pts: 1 },
    { id: 'sg_nausees', pts: 1 },
    { id: 'sg_fievre', pts: 1 },
    { id: 'sg_digestif', pts: 1, label: 'Transit' },
    { id: 'sg_urinaire', pts: 1, label: 'Signes urinaires (diagnostic différentiel)' },
    { id: 'atcd_chir', pts: 2, label: 'Antécédents chirurgicaux (déjà appendicectomisé ?)' },
    { id: 'dernier_repas', pts: 1 },
    { id: 'allergies', pts: 1 },
    { id: 'ex_constantes', pts: 1 },
    { id: 'ex_abdo', pts: 3, crit: true, label: "Palpation de l'abdomen" },
    { any: ['bio_nfs', 'bio_crp'], pts: 2, label: 'NFS / CRP' },
    { id: 'bs_bu', pts: 1 },
    { any: ['img_echo_abdo', 'img_tdm_abdo'], pts: 2, label: 'Imagerie (échographie ou scanner)' },
    { id: 'dx', pts: 2 },
    { id: 'tt_chir', pts: 3, crit: true, label: 'Avis chirurgical → appendicectomie' },
    { id: 'tt_jeun', pts: 1 },
    { id: 'tt_vvp', pts: 1 },
    { any: ['tt_antalgique', 'tt_morphine'], pts: 1, label: 'Antalgie' },
    { id: 'com_annonce', pts: 1 },
  ],
  debrief: `
<h3>Ce qu'il fallait voir</h3>
<p>Douleur <b>péri-ombilicale qui migre en fosse iliaque droite</b>, anorexie, vomissement, fébricule, défense au point de McBurney, Blumberg positif : tableau typique d'<b>appendicite aiguë</b>. Le score d'Alvarado est élevé.</p>
<h3>Prise en charge attendue</h3>
<ol>
<li>Interrogatoire : chronologie, signes digestifs et urinaires, antécédents chirurgicaux, dernier repas. Chez une femme : <b>β-hCG systématiques</b>.</li>
<li>Biologie : NFS, CRP (hyperleucocytose à PNN), BU pour le diagnostic différentiel.</li>
<li>Imagerie : <b>échographie</b> en 1re intention chez le sujet jeune et mince, sinon <b>scanner</b>, notamment pour rechercher une forme compliquée.</li>
<li><b>Avis chirurgical : appendicectomie</b>, le plus souvent par cœlioscopie. Patient à jeun, VVP, bilan préopératoire.</li>
<li>Antalgie : <b>soulager la douleur ne masque pas le diagnostic</b>, elle est recommandée.</li>
<li>Antibiotiques : antibioprophylaxie per-opératoire si non compliquée, antibiothérapie si forme compliquée (abcès, péritonite). Le traitement antibiotique seul sans chirurgie existe dans certains cas sélectionnés et se discute avec le chirurgien.</li>
</ol>
<h3>Pièges</h3>
<ul>
<li>Oublier les β-hCG chez une femme (GEU) et la BU (pyélonéphrite, colique néphrétique).</li>
<li>Refuser les antalgiques « pour ne pas masquer la douleur ».</li>
</ul>`,
  refs: "Collège de chirurgie viscérale et digestive : appendicite de l'enfant et de l'adulte.",
});
