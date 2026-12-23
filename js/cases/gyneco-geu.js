CASES.push({
  id: 'gyneco-geu',
  service: 'gyneco',
  level: 'ecos',
  short: 'Douleur pelvienne et saignements',
  title: 'Grossesse extra-utérine rompue avec hémopéritoine',
  patient: { name: 'Sarah Dubois', age: 28, sex: 'F' },
  look: { pain: 0.75 },
  voice: 'f',
  duration: 480,
  context: "Vous êtes externe aux urgences gynécologiques. Mme Dubois, 28 ans, consulte pour des douleurs abdominales et des saignements.",
  tasks: ["Menez l'interrogatoire et l'examen clinique.", 'Demandez les examens utiles.', 'Débutez la prise en charge.', 'Expliquez la situation à la patiente.'],
  vitals: { fc: 112, pas: 98, pad: 60, fr: 20, spo2: 98, temp: 37.1, gcs: 15 },
  course: {
    rate: { pas: -3.5, pad: -2, fc: 3 },
    target: { fc: 96, pas: 108, pad: 64, fr: 18 },
    dead: { minPas: 48 },
  },
  events: [
    { at: 150, unless: ['tt_remplissage', 'tt_chir', 'tt_avis_gyneco'], who: 'patient', text: "J'ai… très mal à l'épaule droite maintenant… et la tête qui tourne…" },
    { at: 300, unless: ['tt_chir', 'tt_avis_gyneco'], who: 'narrator', text: '⚠️ La patiente est de plus en plus pâle, en sueurs, les extrémités sont froides.', alert: true },
  ],
  answers: {
    motif: "J'ai très mal au ventre, en bas à droite, depuis ce matin. Et je saigne un peu… comme des règles, mais marron foncé.",
    debut: "La douleur depuis ce matin vers 7 h, et ça s'aggrave. Les petits saignements depuis 2 jours.",
    mode_debut: "Ça a commencé doucement, puis ça a empiré d'un coup il y a une heure.",
    localisation: "En bas, à droite. (Elle montre la fosse iliaque droite.)",
    irradiation: "Ça part un peu dans l'épaule droite depuis tout à l'heure, c'est bizarre.",
    caractere: "Comme une crampe, avec parfois des coups de poignard.",
    intensite: "7 sur 10.",
    gyneco_ddr: "Mes dernières règles… il y a six semaines, je crois. J'ai du retard, mais je suis souvent irrégulière.",
    gyneco_contraception: "J'ai arrêté la pilule il y a 3 mois, on essaie d'avoir un bébé.",
    gyneco_grossesse: "Je ne sais pas… je n'ai pas fait de test.",
    gyneco_rapports: "Oui, avec mon conjoint. J'ai eu une infection à chlamydia il y a 5 ans, traitée.",
    atcd_med: "Rien de spécial, à part une infection à chlamydia il y a 5 ans.",
    atcd_chir: "Jamais opérée.",
    tabac: "Oui, une dizaine de cigarettes par jour.",
    sg_hemorragie: "De petits saignements noirâtres depuis 2 jours.",
    sg_malaise: "J'ai eu la tête qui tourne en me levant tout à l'heure.",
    sg_nausees: "Un peu nauséeuse.",
    sg_fievre: "Non, pas de fièvre.",
    sg_urinaire: "Non, pas de brûlures.",
    sg_digestif: "Non, pas de diarrhée. J'ai envie d'aller à la selle sans y arriver.",
    allergies: "Non.",
    traitements: "Rien.",
    com_annonce: "Une grossesse… qui n'est pas au bon endroit ? Je vais perdre le bébé ? Je pourrai encore avoir des enfants ?",
    ex_inspection: "Patiente pâle, anxieuse, conjonctives décolorées.",
    ex_abdo: "Abdomen sensible en fosse iliaque droite et dans l'hypogastre, défense en fosse iliaque droite.",
    ex_tv: "Spéculum : saignement d'origine endo-utérine, col fermé. TV : douleur latéro-utérine droite, cri du Douglas.",
    ex_ac: "Tachycardie régulière, pas de souffle.",
    ex_pouls: "Pouls rapide, temps de recoloration cutanée à 3 s.",
    ex_hydratation: "Temps de recoloration cutanée à 3 s, extrémités fraîches.",
    bio_hcg: "β-hCG plasmatiques : 2 400 UI/L (POSITIF).",
    img_echo_pelv: "Échographie endovaginale : utérus VIDE. Masse latéro-utérine droite hétérogène. Épanchement abondant dans le cul-de-sac de Douglas et l'espace de Morison (hémopéritoine).",
    img_echo_abdo: "Épanchement intrapéritonéal abondant (Douglas, Morison). Utérus vide.",
    bio_nfs: "Hémoglobine 9,8 g/dL, plaquettes 245 G/L.",
    bio_groupe: "Groupe A Rhésus NÉGATIF, RAI négatives.",
    bio_coag: "TP 90 %, TCA normal, fibrinogène 3 g/L.",
    bs_bu: "BU : pas de leucocytes, pas de nitrites. Traces de sang.",
  },
  fx: {
    tt_remplissage: { stab: 0.35, eff: { pas: 10, pad: 5, fc: -5 }, say: "Remplissage par cristalloïdes débuté." },
    tt_chir: { stab: 0.65, say: "Le gynécologue-obstétricien de garde est appelé : cœlioscopie en urgence, le bloc est prévenu.", react: "Une opération ?! Maintenant ?" },
    tt_avis_gyneco: { stab: 0.65, say: "Le gynécologue-obstétricien de garde est appelé : cœlioscopie en urgence, le bloc est prévenu." },
    tt_methotrexate: { pen: 2, why: "Méthotrexate CONTRE-INDIQUÉ : GEU rompue avec hémopéritoine et instabilité hémodynamique → traitement chirurgical en urgence." },
    tt_retour_domicile: { pen: 3, why: "Patiente instable avec hémopéritoine : urgence chirurgicale." },
    tt_ains: { pen: 0.5, why: "AINS à éviter dans un contexte hémorragique." },
    tt_anti_d: { say: "Immunoglobulines anti-D discutées avec le gynécologue (dans les 72 h si elles sont faites)." },
    tt_jeun: { say: "Patiente laissée à jeun pour le bloc." },
  },
  dx: {
    full: 'geu$;grossesse extra;extra uterine;ectopique',
    partial: 'hemoperitoine;fausse couche;kyste rompu;torsion annexe',
    label: 'Grossesse extra-utérine rompue avec hémopéritoine',
  },
  grid: [
    { id: 'com_presentation', pts: 1 },
    { id: 'ex_constantes', pts: 2 },
    { id: 'motif', pts: 1 },
    { any: ['localisation', 'irradiation', 'caractere'], pts: 1, label: 'Caractériser la douleur (dont scapulalgie)' },
    { id: 'gyneco_ddr', pts: 2, crit: true, label: 'Date des dernières règles' },
    { any: ['gyneco_contraception', 'gyneco_grossesse'], pts: 1, label: 'Contraception / désir de grossesse' },
    { any: ['gyneco_rapports', 'atcd_med'], pts: 1, label: 'Facteurs de risque de GEU (IST/salpingite)' },
    { id: 'sg_hemorragie', pts: 1, label: 'Métrorragies' },
    { id: 'sg_malaise', pts: 1, label: "Signes d'hypovolémie (malaise)" },
    { id: 'tabac', pts: 1 },
    { id: 'ex_abdo', pts: 1 },
    { id: 'bio_hcg', pts: 3, crit: true, before: 180, label: 'β-hCG en urgence' },
    { id: 'img_echo_pelv', pts: 2, label: 'Échographie pelvienne (endovaginale)' },
    { id: 'tt_vvp', pts: 2, label: '2 voies veineuses de bon calibre' },
    { id: 'tt_remplissage', pts: 1 },
    { id: 'bio_groupe', pts: 2, label: 'Groupe, Rhésus, RAI' },
    { id: 'bio_nfs', pts: 1 },
    { any: ['tt_chir', 'tt_avis_gyneco'], pts: 3, crit: true, label: 'Appel du gynécologue → cœlioscopie en urgence' },
    { id: 'tt_anti_d', pts: 1, label: 'Discuter les anti-D avec le gynécologue (patiente Rh−)' },
    { id: 'tt_jeun', pts: 1 },
    { id: 'dx', pts: 2 },
    { id: 'com_annonce', pts: 1 },
  ],
  debrief: `
<h3>Ce qu'il fallait voir</h3>
<p>Chez toute femme en âge de procréer : <b>douleur pelvienne + métrorragies = grossesse extra-utérine jusqu'à preuve du contraire</b>. Ici, retard de règles de 6 semaines, antécédent de chlamydia (salpingite → facteur de risque), tabac. La scapulalgie droite, la tachycardie, la pâleur et le malaise orientent vers un <b>hémopéritoine</b> : GEU <b>rompue</b>.</p>
<h3>Prise en charge attendue</h3>
<ol>
<li>Constantes, <b>2 VVP de bon calibre</b>, remplissage, bilan prétransfusionnel (<b>groupe, Rhésus, RAI</b>), NFS, hémostase.</li>
<li><b>β-hCG plasmatiques</b> + <b>échographie endovaginale</b> : β-hCG positifs avec utérus vide = GEU jusqu'à preuve du contraire. Ici, il y a en plus un épanchement abondant (Douglas, Morison).</li>
<li>Patiente <b>instable</b> avec hémopéritoine → <b>traitement chirurgical en urgence</b> (cœlioscopie, ou laparotomie si choc sévère). Patiente à jeun.</li>
<li><b>Rhésus négatif</b> → anti-D à <b>discuter avec le gynécologue</b> (dans les 72 h). Pour la grossesse extra-utérine, le CNGOF ne tranche pas (2024 : données insuffisantes) ; pour les fausses couches et IVG avant 12 SA, il ne les recommande plus.</li>
<li>Information de la patiente : pronostic de fertilité, risque de récidive, suivi des β-hCG si traitement conservateur.</li>
</ol>
<h3>Pièges</h3>
<ul>
<li>Ne pas demander la DDR, ou se fier à « je ne suis pas enceinte ».</li>
<li>Proposer du <b>méthotrexate</b> chez une patiente instable : il est réservé aux GEU non rompues, peu évolutives, chez une patiente stable.</li>
<li>Oublier le groupe sanguin, le Rhésus et les RAI avant le bloc.</li>
</ul>`,
  refs: "Collège national des gynécologues et obstétriciens (CNGOF) : grossesse extra-utérine. CNGOF 2024 : prévention de l'allo-immunisation anti-RH1 au 1er trimestre.",
});
