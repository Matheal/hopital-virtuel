CASES.push({
  id: 'neuro-avc',
  service: 'neuro',
  level: 'ecos',
  short: "Ne parle plus, bras droit paralysé",
  title: "AVC ischémique sylvien gauche à la phase hyperaiguë",
  patient: { name: 'Jean Roussel', age: 71, sex: 'M' },
  speaker: { label: 'Mme Roussel (épouse)' },
  look: { skin: '#e9bda6', pain: 0, palsy: 'R' },
  voice: 'f',
  duration: 480,
  context: "Vous êtes externe aux urgences. Il est 10 h 05. M. Roussel, 71 ans, est amené par sa femme : ce matin, il n'arrivait plus à parler et ne bougeait plus le bras droit. Le patient ne peut pas répondre : c'est son épouse qui répond à vos questions.",
  tasks: ['Recueillez les informations indispensables.', 'Examinez le patient.', 'Organisez la prise en charge en urgence.', "Expliquez la situation à l'épouse."],
  vitals: { fc: 84, pas: 172, pad: 94, fr: 16, spo2: 96, temp: 36.9, gcs: 14 },
  events: [
    { at: 270, unless: ['tt_alerte_avc', 'img_irm', 'img_tdm_cerebral'], who: 'companion', text: "Docteur… pourquoi rien ne se passe ? Il va rester comme ça ?" },
  ],
  answers: {
    com_presentation: "Bonjour docteur… (le patient vous regarde mais ne peut pas parler)",
    com_identite: "Il s'appelle Jean Roussel, il a 71 ans. Je suis sa femme.",
    motif: "Ce matin au petit-déjeuner, il s'est mis à parler bizarrement, il ne trouvait plus ses mots, et son bras droit est retombé. Sa bouche est de travers.",
    debut: "À 9 h 15 précisément, je l'ai vu. On prenait le petit-déjeuner, il allait très bien juste avant.",
    mode_debut: "Tout d'un coup.",
    sg_neuro: "Il ne parle plus, son bras droit ne bouge plus, et la jambe droite est faible aussi. Sa bouche est de travers.",
    sg_cephalees: "Il n'a pas eu l'air d'avoir mal à la tête… mais il ne peut pas le dire.",
    sg_malaise: "Il n'est pas tombé, il n'a pas perdu connaissance.",
    sg_convuls: "Non, il n'a pas convulsé.",
    sg_nausees: "Non.",
    deja: "Non, jamais rien de pareil.",
    atcd_med: "Il a de la tension, du cholestérol, et l'an dernier le cardiologue lui a trouvé un cœur qui bat de façon irrégulière… de la fibrillation, je crois.",
    fdr_cv: "Hypertension, cholestérol, et un petit diabète sous régime.",
    traitements: "Un médicament pour la tension, une statine… et normalement un anticoagulant, l'Eliquis, mais il l'a arrêté tout seul il y a 2 mois parce que ses gencives saignaient.",
    allergies: "Non, aucune.",
    tabac: "Il a arrêté il y a 20 ans.",
    alcool: "Un verre de vin au repas.",
    atcd_chir: "Une prothèse de hanche il y a 3 ans. Rien de récent.",
    sg_hemorragie: "Juste les gencives qui saignaient il y a 2 mois, plus maintenant.",
    mode_vie: "On vit tous les deux. Il est complètement autonome, il conduit encore, il jardine.",
    profession: "Il est retraité, il était artisan menuisier.",
    com_annonce: "Un AVC… Il va pouvoir reparler ? Il va guérir ?",
    com_questions: "Je peux rester avec lui ?",
    ex_inspection: "Asymétrie faciale (bouche déviée), le bras droit retombe le long du corps. Patient éveillé.",
    ex_neuro: "NIHSS = 14 : aphasie mixte sévère, paralysie faciale centrale droite, hémiplégie droite à prédominance brachio-faciale, déviation du regard vers la gauche, hémianopsie latérale homonyme droite probable. Pas de syndrome méningé.",
    ex_glasgow: "GCS 14 (Y4 V4 M6) : la réponse verbale est altérée par l'aphasie.",
    ex_ac: "Bruits du cœur IRRÉGULIERS, pas de souffle.",
    ex_pouls: "Pouls irrégulier. Pas de souffle carotidien.",
    ex_meninge: "Pas de raideur de nuque.",
    bs_glycemie: "Glycémie capillaire : 1,15 g/L, pas d'hypoglycémie.",
    bs_ecg: "Fibrillation atriale à 84/min, pas de signe d'ischémie myocardique aiguë.",
    img_irm: "IRM : hypersignal en diffusion dans le territoire sylvien superficiel gauche, FLAIR encore normal (mismatch DWI-FLAIR). Pas de saignement. Angio-IRM : OCCLUSION de l'artère cérébrale moyenne gauche (M1).",
    img_tdm_cerebral: "Scanner + angioscanner : pas d'hémorragie, discret effacement des sillons sylviens gauches. OCCLUSION de l'artère cérébrale moyenne gauche (M1).",
    bio_coag: "TP 98 %, TCA normal, activité anti-Xa indétectable.",
    bio_nfs: "Hb 14 g/dL, plaquettes 210 G/L.",
    bio_iono: "Ionogramme normal.",
    bio_creat: "Créatinine 92 µmol/L.",
    sc_score: "NIHSS = 14 (AVC sévère).",
  },
  fx: {
    tt_alerte_avc: { say: "Alerte thrombolyse déclenchée : le neurologue vasculaire arrive et l'IRM est libérée immédiatement." },
    tt_thrombolyse: {
      needs: { any: ['img_irm', 'img_tdm_cerebral'], msg: "Docteur, on n'a pas encore d'imagerie cérébrale ! On ne peut pas thrombolyser sans éliminer une hémorragie.", pen: 3, why: "Jamais de thrombolyse sans imagerie cérébrale préalable (éliminer un AVC hémorragique)." },
      say: "Thrombolyse IV débutée après vérification des contre-indications (ténectéplase ou altéplase selon le protocole local).",
    },
    tt_thrombectomie: { say: "Le neuroradiologue interventionnel accepte le patient pour une thrombectomie mécanique." },
    tt_aspirine: { pen: 2, why: "Pas d'antiagrégant avant l'imagerie, ni dans les 24 h suivant une thrombolyse." },
    tt_anticoag: { pen: 2, why: "Pas d'anticoagulation curative à la phase aiguë d'un AVC (risque de transformation hémorragique)." },
    tt_tension_baisse: { pen: 1, eff: { pas: -30, pad: -15 }, why: "PA 172/94 : sous le seuil de 185/110 requis avant thrombolyse. La baisser risque d'aggraver l'ischémie (perte de l'autorégulation)." },
    tt_o2: { pen: 0.5, why: "SpO2 à 96 % : pas d'oxygène systématique." },
    tt_jeun: { say: "Patient laissé à jeun jusqu'au test de déglutition." },
    tt_hospit: { say: "Hospitalisation en unité neurovasculaire (UNV) prévue." },
    tt_retour_domicile: { pen: 3, why: "AVC à la phase aiguë : urgence absolue." },
  },
  dx: {
    full: 'avc$;accident vasculaire;infarctus cerebral;ischemie cerebrale;sylvien;cerebrale moyenne;acm$',
    partial: 'aphasie;hemiplegie',
    label: 'AVC ischémique sylvien gauche (occlusion M1) à H+1, cardio-embolique (FA sans anticoagulation)',
  },
  grid: [
    { id: 'com_presentation', pts: 1 },
    { id: 'motif', pts: 1 },
    { id: 'debut', pts: 3, crit: true, label: 'Heure de début (dernière fois vu normal)' },
    { id: 'traitements', pts: 2, crit: true, label: 'Traitements (anticoagulant ?)' },
    { any: ['atcd_med', 'fdr_cv'], pts: 1, label: 'Antécédents / FDR cardiovasculaire' },
    { id: 'mode_vie', pts: 1, label: 'Autonomie antérieure (Rankin)' },
    { any: ['sg_hemorragie', 'atcd_chir'], pts: 1, label: 'Contre-indications à la thrombolyse (saignement, chirurgie)' },
    { id: 'ex_constantes', pts: 1 },
    { id: 'bs_glycemie', pts: 2, crit: true, label: 'Glycémie capillaire (éliminer une hypoglycémie)' },
    { id: 'ex_neuro', pts: 2, label: 'Examen neurologique / NIHSS' },
    { id: 'tt_alerte_avc', pts: 3, crit: true, before: 180, label: 'Alerte thrombolyse / neurologue vasculaire' },
    { any: ['img_irm', 'img_tdm_cerebral'], pts: 3, crit: true, before: 300, label: 'Imagerie cérébrale en urgence' },
    { id: 'tt_thrombolyse', pts: 3, crit: true, label: 'Thrombolyse IV' },
    { id: 'tt_thrombectomie', pts: 2, label: 'Thrombectomie (occlusion proximale)' },
    { id: 'bs_ecg', pts: 1 },
    { id: 'tt_jeun', pts: 1, label: 'À jeun / test de déglutition' },
    { id: 'dx', pts: 2 },
    { id: 'com_annonce', pts: 1 },
  ],
  debrief: `
<h3>Ce qu'il fallait voir</h3>
<p>Déficit neurologique focal <b>brutal</b> (aphasie, hémiplégie droite à prédominance brachio-faciale) = <b>AVC jusqu'à preuve du contraire</b>. L'heure de début est connue : 9 h 15, soit <b>H+50 min</b> à l'arrivée. La fibrillation atriale avec un anticoagulant arrêté oriente vers un mécanisme <b>cardio-embolique</b>.</p>
<h3>Prise en charge attendue</h3>
<ol>
<li><b>Heure de début</b> (ou dernière fois vu normal) : c'est LA question.</li>
<li><b>Glycémie capillaire</b> : une hypoglycémie peut mimer un AVC.</li>
<li><b>Alerte thrombolyse</b> et <b>imagerie cérébrale immédiate</b> (IRM, ou scanner + angioscanner) pour éliminer une hémorragie et rechercher une occlusion artérielle.</li>
<li>Rechercher les contre-indications : <b>anticoagulant</b> (ici arrêté depuis 2 mois, anti-Xa indétectable), saignement ou chirurgie récents, plaquettes, PA &gt; 185/110.</li>
<li><b>Thrombolyse IV</b> dans les 4 h 30 + <b>thrombectomie mécanique</b> si occlusion proximale (M1).</li>
<li>Ne pas baisser la PA si elle est &lt; 185/110 avant thrombolyse. Pas d'aspirine ni d'anticoagulant dans les 24 h suivant la thrombolyse.</li>
<li>À jeun jusqu'au test de déglutition, hospitalisation en <b>UNV</b>.</li>
</ol>
<h3>Pièges</h3>
<ul>
<li>Perdre du temps : « time is brain », chaque minute compte.</li>
<li>Thrombolyser sans imagerie, ou sans avoir vérifié la prise d'anticoagulants.</li>
<li>Donner de l'aspirine « en attendant ».</li>
</ul>`,
  refs: "Collège des enseignants de neurologie : accidents vasculaires cérébraux. Recommandations ESO / HAS sur la prise en charge de l'AVC à la phase aiguë.",
});
