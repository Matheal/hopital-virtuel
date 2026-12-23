CASES.push({
  id: 'pneumo-pac',
  service: 'pneumo',
  level: 'debutant',
  short: 'Fièvre et toux depuis 3 jours',
  title: "Pneumopathie aiguë communautaire (probable pneumocoque)",
  patient: { name: 'Karim Benali', age: 45, sex: 'M' },
  look: { skin: '#c9946f', pain: 0.2 },
  voice: 'm',
  duration: 720,
  context: "Vous êtes externe aux urgences. M. Benali, 45 ans, consulte pour de la fièvre et une toux depuis 3 jours.",
  tasks: ["Menez l'interrogatoire et l'examen clinique.", 'Évaluez la gravité.', 'Proposez les examens complémentaires utiles et une prise en charge.', 'Expliquez-la au patient.'],
  vitals: { fc: 102, pas: 128, pad: 76, fr: 22, spo2: 94, temp: 39.2, gcs: 15 },
  answers: {
    motif: "Ça fait 3 jours que j'ai de la fièvre, je tousse et j'ai mal sur le côté droit quand je respire.",
    debut: "Ça a commencé brutalement il y a 3 jours, avec de gros frissons le soir.",
    mode_debut: "D'un coup, j'allais bien le matin et le soir j'étais à 39.",
    sg_fievre: "Oui, 39 et quelques, avec de gros frissons le premier soir.",
    sg_toux: "Je tousse beaucoup, et je crache des trucs jaunes-verts, un peu couleur rouille ce matin.",
    localisation: "Là, en bas à droite, sur le côté. (Il montre la base du thorax à droite.)",
    caractere: "Ça pique, comme un point de côté.",
    intensite: "4 sur 10, plus quand je tousse.",
    facteurs: "Ça fait mal quand je respire fort ou quand je tousse.",
    sg_dyspnee: "Je suis un peu essoufflé quand je monte les escaliers.",
    sg_aeg: "Je suis crevé, je n'ai pas d'appétit.",
    sg_digestif: "Non, pas de diarrhée.",
    sg_neuro: "Non, j'ai les idées claires.",
    sg_cephalees: "Un peu mal à la tête avec la fièvre, c'est tout.",
    atcd_med: "Rien du tout, je ne suis jamais malade.",
    traitements: "Rien, juste du Doliprane depuis 2 jours.",
    allergies: "Pas que je sache. J'ai déjà pris de l'amoxicilline sans problème.",
    tabac: "J'ai arrêté il y a 5 ans. J'ai fumé un demi-paquet par jour pendant 15 ans.",
    alcool: "Occasionnellement, en soirée.",
    profession: "Comptable.",
    mode_vie: "Marié, deux enfants, on vit en appartement.",
    vaccins: "Je ne sais plus trop. Je crois que je suis à jour pour le tétanos.",
    voyage_contage: "Pas de voyage récent, pas de spa, rien de particulier.",
    com_annonce: "Une pneumonie ? C'est grave ? Je dois rester à l'hôpital ?",
    ex_inspection: "Patient fatigué, fébrile. Pas de cyanose, pas de marbrures, pas de signe de lutte respiratoire.",
    ex_ap: "Crépitants en foyer à la base droite avec souffle tubaire. Matité de la base droite, vibrations vocales augmentées.",
    ex_ac: "Tachycardie régulière, pas de souffle.",
    ex_orl: "Gorge discrètement inflammatoire.",
    ex_glasgow: "Patient conscient, orienté, pas de confusion. GCS 15.",
    ex_mollets: "Mollets souples et indolores.",
    img_rx_thorax: "Opacité alvéolaire systématisée du lobe inférieur droit avec bronchogramme aérique. Pas d'épanchement pleural.",
    bio_nfs: "Leucocytes 16,5 G/L dont PNN 14 G/L. Hb 14,8 g/dL. Plaquettes 280 G/L.",
    bio_crp: "CRP 180 mg/L.",
    bio_iono: "Na 136, K 4,0 mmol/L.",
    bio_creat: "Créatinine 82 µmol/L, urée 6 mmol/L.",
    bio_gds: "pH 7,44 ; PaO2 72 mmHg ; PaCO2 35 mmHg.",
    bio_hemoc: "Hémocultures prélevées (non indispensables en ambulatoire, résultat différé).",
    sc_score: "CRB-65 : Confusion non, FR 22 (< 30), PAS 128 (> 90), âge 45 (< 65) → score 0. Pas de comorbidité, entourage présent → prise en charge ambulatoire possible.",
  },
  fx: {
    tt_amox: { say: "Amoxicilline 1 g × 3/jour per os prescrite." },
    tt_augmentin: { pen: 0.5, why: "L'amoxicilline–acide clavulanique n'est pas nécessaire chez un adulte sain sans comorbidité : l'amoxicilline seule cible le pneumocoque." },
    tt_fq: { pen: 1, why: "Les fluoroquinolones ne sont pas recommandées en 1re intention dans la PAC de l'adulte sain (effets indésirables, résistances)." },
    tt_macrolide: { pen: 0.5, why: "Début brutal, fièvre élevée, douleur thoracique, foyer systématisé : tableau de pneumocoque → amoxicilline. Le macrolide se discute en cas de suspicion de germe atypique." },
    tt_c3g: { pen: 0.5, why: "Pas besoin de C3G injectable chez un patient ambulatoire sans signe de gravité." },
    tt_hospit: { pen: 0.5, why: "Pas d'indication d'hospitalisation : CRB-65 = 0, pas de comorbidité, bon entourage." },
    tt_ains: { pen: 1, why: "Les AINS sont déconseillés au cours des infections respiratoires (risque de complications suppurées)." },
    tt_cortico: { pen: 1, why: "Pas d'indication aux corticoïdes dans une PAC non grave." },
    tt_o2: { pen: 0.5, why: "SpO2 à 94 % : pas d'indication à l'oxygène." },
  },
  dx: {
    full: 'pneumopathie;pneumonie;pac$;pneumococ',
    partial: 'infection pulmonaire|poumon|respiratoire|pulmonaires',
    label: 'Pneumopathie aiguë communautaire du lobe inférieur droit',
  },
  grid: [
    { id: 'com_presentation', pts: 1 },
    { id: 'com_identite', pts: 1 },
    { id: 'com_hygiene', pts: 1 },
    { id: 'com_consentement', pts: 1 },
    { id: 'motif', pts: 1 },
    { id: 'debut', pts: 1 },
    { id: 'sg_fievre', pts: 1 },
    { id: 'sg_toux', pts: 1, label: 'Toux et aspect des expectorations' },
    { id: 'sg_dyspnee', pts: 1 },
    { id: 'atcd_med', pts: 1, label: 'Comorbidités' },
    { id: 'traitements', pts: 1 },
    { id: 'allergies', pts: 2, beforeIds: ['tt_amox', 'tt_augmentin', 'tt_c3g', 'tt_fq', 'tt_macrolide'], label: 'Allergies (avant de prescrire un antibiotique)' },
    { id: 'tabac', pts: 1 },
    { id: 'ex_constantes', pts: 2 },
    { id: 'ex_ap', pts: 2 },
    { any: ['ex_glasgow', 'sc_score'], pts: 1, label: 'Rechercher une confusion / évaluer la gravité (CRB-65)' },
    { id: 'img_rx_thorax', pts: 2 },
    { id: 'dx', pts: 2 },
    { id: 'tt_amox', pts: 3, crit: true, label: 'Amoxicilline 1 g × 3/j per os' },
    { id: 'tt_retour_domicile', pts: 1, label: 'Prise en charge ambulatoire' },
    { id: 'tt_consignes', pts: 2, crit: true, label: 'Réévaluation à 48-72 h + signes devant faire reconsulter' },
    { id: 'tt_antalgique', pts: 1, label: 'Paracétamol (antalgique / antipyrétique)' },
    { id: 'com_annonce', pts: 1 },
    { id: 'com_questions', pts: 1 },
  ],
  debrief: `
<h3>Ce qu'il fallait voir</h3>
<p>Début brutal, fièvre élevée avec frissons, douleur thoracique de type point de côté, expectorations rouillées, foyer de crépitants avec souffle tubaire : <b>tableau typique de pneumonie à pneumocoque</b>. La radiographie confirme une opacité alvéolaire systématisée du lobe inférieur droit.</p>
<h3>Évaluer la gravité</h3>
<p><b>CRB-65</b> (Confusion, FR ≥ 30, PAS &lt; 90 ou PAD ≤ 60, âge ≥ 65) = 0, sans comorbidité ni facteur social défavorable → <b>traitement ambulatoire</b>.</p>
<h3>Prise en charge attendue</h3>
<ol>
<li>Radiographie de thorax pour confirmer le diagnostic. Biologie non indispensable en ambulatoire.</li>
<li><b>Amoxicilline 1 g × 3/jour per os</b>, après avoir vérifié l'absence d'allergie.</li>
<li>Durée (SPILF-SPLF 2025) : elle dépend de la <b>stabilité clinique</b> (température ≤ 37,8 °C, PAS ≥ 90, FC ≤ 100…). <b>3 jours</b> si elle est obtenue à J3, <b>5 jours</b> si elle l'est entre J3 et J5, <b>7 jours</b> sinon. Au-delà de 7 jours, il faut une complication (abcès, épanchement).</li>
<li><b>Réévaluation à 48-72 h</b> (obligatoire), et consignes de reconsultation en cas d'aggravation (dyspnée, confusion, fièvre persistante).</li>
<li>Paracétamol. <b>Pas d'AINS</b>.</li>
<li>À distance : vaccination antipneumococcique et antigrippale selon les indications, sevrage tabagique maintenu.</li>
</ol>
<h3>Pièges</h3>
<ul>
<li>Prescrire une fluoroquinolone ou de l'amoxicilline–acide clavulanique « par sécurité » chez un adulte sain.</li>
<li>Oublier de rechercher les signes de gravité (confusion, FR, PA, SpO2).</li>
<li>Oublier la réévaluation à 72 h : c'est le point clé en cas d'échec.</li>
</ul>`,
  refs: "Collège de pneumologie / Collège des maladies infectieuses (ECN.Pilly) : infections broncho-pulmonaires communautaires. Recommandations SPILF-SPLF 2025 : pneumonies aiguës communautaires.",
});
