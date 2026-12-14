CASES.push({
  id: 'cardio-sca',
  service: 'cardio',
  level: 'ecos',
  short: 'Douleur thoracique',
  title: 'Syndrome coronarien aigu avec sus-décalage du ST (inférieur)',
  patient: { name: 'Bernard Lefèvre', age: 62, sex: 'M' },
  look: { pain: 0.85, sweat: 0.7 },
  voice: 'm',
  duration: 480,
  context: "Vous êtes externe aux urgences. M. Lefèvre, 62 ans, chauffeur routier, se présente pour une douleur thoracique.",
  tasks: ['Menez l\'interrogatoire et l\'examen clinique.', 'Demandez les examens indispensables.', 'Débutez la prise en charge.', 'Expliquez au patient la suite.'],
  vitals: { fc: 92, pas: 145, pad: 88, fr: 20, spo2: 96, temp: 36.8, gcs: 15 },
  course: {
    rate: { pas: -2, fc: 2, spo2: -0.3 },
    target: { fc: 78, pas: 130, pad: 80, fr: 16, spo2: 97 },
    dead: { minPas: 55 },
  },
  events: [
    { at: 330, unless: ['tt_coro'], who: 'nurse', arrest: true, text: "⚠️ Docteur ! Il ne répond plus ! Le scope montre une FIBRILLATION VENTRICULAIRE !" },
  ],
  answers: {
    motif: "J'ai une douleur dans la poitrine, là, au milieu… ça serre très fort.",
    debut: "Ça a commencé il y a 45 minutes environ, j'étais devant la télé.",
    mode_debut: "D'un coup.",
    localisation: "Ici, derrière le sternum. (Il pose le poing fermé sur sa poitrine.)",
    irradiation: "Ça part dans le bras gauche et dans la mâchoire.",
    caractere: "Comme un étau, ça serre.",
    intensite: "8 sur 10.",
    facteurs: "Rien ne la calme. Ça ne change pas quand je respire ni quand je bouge.",
    deja: "Depuis 2 semaines j'avais des petites douleurs quand je montais les escaliers, mais ça passait en 5 minutes au repos.",
    sg_sueurs: "Oui, je suis trempé.",
    sg_nausees: "Un peu nauséeux, oui.",
    sg_dyspnee: "Un peu essoufflé, oui.",
    sg_malaise: "Non, je n'ai pas perdu connaissance.",
    sg_palpitations: "Non.",
    atcd_med: "De l'hypertension, et du cholestérol.",
    fdr_cv: "Hypertension depuis 10 ans, cholestérol. Pas de diabète à ma connaissance.",
    atcd_fam: "Mon père est mort d'un infarctus à 58 ans.",
    traitements: "De l'amlodipine pour la tension, et une statine… que je ne prends pas toujours.",
    allergies: "Aucune.",
    tabac: "Oui, un paquet par jour depuis 40 ans.",
    alcool: "Un verre de vin le soir.",
    profession: "Chauffeur routier.",
    atcd_chir: "Une appendicectomie quand j'étais jeune.",
    sg_hemorragie: "Non, aucun saignement.",
    com_annonce: "Un infarctus ?! Mais je vais m'en sortir, docteur ?",
    ex_inspection: "Patient pâle, en sueurs, anxieux, se tient la poitrine.",
    ex_ac: "Bruits du cœur réguliers, pas de souffle, pas de frottement péricardique.",
    ex_ap: "Murmure vésiculaire symétrique, pas de crépitant.",
    ex_pouls: "Pouls périphériques perçus et symétriques. PA symétrique aux deux bras (145/88 à droite, 142/86 à gauche).",
    ex_jugulaires: "Pas de turgescence jugulaire, pas de reflux hépato-jugulaire.",
    ex_mollets: "Mollets souples, pas d'œdème.",
    bs_ecg: "Rythme sinusal à 92/min. SUS-DÉCALAGE du segment ST de 3 mm en DII, DIII et aVF, avec sous-décalage en miroir en DI, aVL et V1-V3. Pas de bloc de branche.",
    bio_tropo: "Troponine T hs : 85 ng/L (N < 14).",
    img_rx_thorax: "Pas d'élargissement du médiastin, pas d'œdème pulmonaire.",
    bs_glycemie: "Glycémie capillaire : 1,32 g/L.",
    bio_iono: "Kaliémie 4,1 mmol/L, natrémie 139 mmol/L.",
    bio_creat: "Créatinine 88 µmol/L.",
    img_echo_coeur: "Hypokinésie de la paroi inférieure, FEVG estimée à 50 %, pas d'épanchement péricardique.",
    sc_score: "Pas de score nécessaire : le ST+ sur l'ECG suffit à déclencher la reperfusion.",
  },
  fx: {
    tt_aspirine: { stab: 0.2, say: "Aspirine 250 mg IV (Aspégic) administrée." },
    tt_anticoag: { stab: 0.15, say: "Héparine non fractionnée en bolus IV (70-100 UI/kg) administrée." },
    tt_coro: { stab: 0.6, say: "Le cardiologue interventionnel est prévenu : la salle de coronarographie est prête, transfert immédiat pour angioplastie primaire.", react: "On va m'opérer du cœur ?!" },
    tt_morphine: { stab: 0.05, eff: { fc: -5 }, say: "Titration de morphine : la douleur passe à 3/10." },
    tt_o2: { pen: 1, why: "SpO2 à 96 % : l'oxygène n'est indiqué que si SpO2 < 90 % dans le SCA (il peut même être délétère)." },
    tt_nitres: { pen: 1, eff: { pas: -30, fc: 10 }, why: "Infarctus inférieur : possible extension au ventricule droit → risque d'hypotension sévère sous dérivés nitrés." },
    tt_thrombolyse: { pen: 1, why: "La fibrinolyse n'est indiquée que si l'angioplastie ne peut pas être réalisée dans les 120 min. Ici, la coronarographie est disponible." },
    tt_retour_domicile: { pen: 3, why: "STEMI : urgence vitale absolue." },
  },
  dx: {
    full: 'infarctus;idm$;stemi;sus decal;st$ plus;st$ sus;sca st;st$ inferieur',
    partial: 'sca$;syndrome coronarien;coronar;angor;ischemie myocard',
    label: 'Syndrome coronarien aigu avec sus-décalage du ST (infarctus inférieur)',
  },
  grid: [
    { id: 'com_presentation', pts: 1 },
    { id: 'ex_constantes', pts: 1 },
    { id: 'motif', pts: 1 },
    { id: 'debut', pts: 1, label: 'Heure de début de la douleur' },
    { any: ['localisation', 'irradiation', 'caractere'], pts: 1, label: 'Caractériser la douleur (siège, type, irradiation)' },
    { any: ['fdr_cv', 'atcd_med'], pts: 1, label: 'Facteurs de risque cardiovasculaire' },
    { id: 'tabac', pts: 1 },
    { id: 'atcd_fam', pts: 1 },
    { any: ['traitements', 'allergies'], pts: 1, label: 'Traitements / allergies' },
    { any: ['sg_hemorragie', 'atcd_chir'], pts: 1, label: 'Contre-indications aux antithrombotiques (saignements, chirurgie)' },
    { id: 'bs_ecg', pts: 4, crit: true, before: 120, label: 'ECG 18 dérivations en < 10 min' },
    { id: 'ex_pouls', pts: 1, label: 'Pouls et PA aux deux bras (dissection aortique)' },
    { any: ['ex_ac', 'ex_ap'], pts: 1, label: 'Auscultation cardio-pulmonaire' },
    { id: 'tt_vvp', pts: 1 },
    { id: 'tt_aspirine', pts: 2, crit: true },
    { id: 'tt_anticoag', pts: 2 },
    { id: 'tt_coro', pts: 4, crit: true, before: 300, label: 'Appel du cardiologue interventionnel → angioplastie primaire' },
    { id: 'tt_morphine', pts: 1, label: 'Antalgie (morphine titrée)' },
    { id: 'dx', pts: 2 },
    { id: 'com_annonce', pts: 1 },
  ],
  debrief: `
<h3>Ce qu'il fallait voir</h3>
<p>Douleur thoracique constrictive, rétrosternale, irradiant au bras gauche et à la mâchoire, depuis 45 min, résistante au repos, avec sueurs, chez un homme de 62 ans avec de nombreux facteurs de risque (HTA, dyslipidémie, tabac 40 PA, hérédité). Un angor d'effort récent la précède (angor de novo). <b>L'ECG fait le diagnostic</b> : sus-décalage ST en DII-DIII-aVF avec miroir = <b>STEMI inférieur</b>.</p>
<h3>Prise en charge attendue</h3>
<ol>
<li><b>ECG 18 dérivations en moins de 10 min</b> après le premier contact médical (V3R-V4R pour le VD, V7-V9 pour la paroi postérieure).</li>
<li>Scope, défibrillateur à proximité, VVP.</li>
<li><b>Reperfusion en urgence : angioplastie primaire</b> si elle est réalisable dans les 120 min, sinon fibrinolyse. <b>On n'attend PAS la troponine</b>.</li>
<li><b>Aspirine</b> 75-250 mg IV (ou 150-300 mg per os) + <b>anticoagulation</b> (HNF ou énoxaparine). Le prétraitement par inhibiteur de P2Y12 se discute avec le cardiologue.</li>
<li>Antalgie : morphine titrée si douleur intense.</li>
<li>Oxygène <b>seulement si SpO2 &lt; 90 %</b>.</li>
<li>Prudence avec les dérivés nitrés en cas d'infarctus inférieur (extension au ventricule droit → hypotension).</li>
</ol>
<h3>Pièges</h3>
<ul>
<li>Oublier l'heure de début : elle conditionne la stratégie de reperfusion.</li>
<li>Ne pas rechercher une <b>dissection aortique</b> (asymétrie tensionnelle, pouls) avant d'anticoaguler.</li>
<li>Trop tarder : la fibrillation ventriculaire est la grande cause de mort subite à la phase aiguë. Si elle survient : <b>choc électrique externe</b> immédiat + RCP.</li>
</ul>`,
  refs: 'Collège des enseignants de cardiologie : syndromes coronariens aigus. ESC Guidelines for the management of ACS, 2023.',
});
