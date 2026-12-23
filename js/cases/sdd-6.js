// Lot 6 : ulcère, escarre, myélome, éosinophilie, pâleur de l'enfant, fissure anale, coloscopie, malaise du nourrisson,
// troubles de l'érection, écoulement mamelonnaire, hirsutisme, strabisme, adénopathie cervicale, bactérie multirésistante.
const NOTE6 = '(L’examinateur prend note.)';

C({
  id: 'sens-ulcere-jambe', s: 'sens', lvl: 'debutant', fmt: 'consultation', sdd: [92, 76, 246],
  short: 'Une plaie de la cheville qui ne cicatrise pas', title: 'Ulcère de jambe veineux',
  p: ['Simone Carré', 74, 'F'],
  ctx: "Vous êtes externe en médecine générale. Mme Carré, 74 ans, consulte pour une plaie de la cheville gauche qui ne guérit pas depuis 3 mois. Menez la consultation et proposez une prise en charge.",
  a: {
    motif: "J'ai une plaie à la cheville qui ne se referme pas depuis trois mois.",
    debut: "Après un petit choc contre la porte du lave-vaisselle.",
    localisation: "À l'intérieur de la cheville gauche.",
    intensite: "Ça fait un peu mal, surtout le soir, mieux quand je surélève la jambe.",
    atcd_med: "Des varices depuis toujours, une phlébite après ma deuxième grossesse.",
    traitements: "Rien.",
    fdr_cv: "Pas de diabète, pas de tabac, un peu de tension.",
    vaccins: "Le tétanos, je ne sais plus.",
    ex_membre: "Ulcère de 4 cm de la malléole interne gauche, peu profond, à bords plats, fond fibrineux. Dermite ocre, œdème de cheville, varices. Pouls pédieux et tibiaux postérieurs perçus.",
    ex_plaie: "Ulcère de 4 cm de la malléole interne gauche, peu profond, à bords plats, fond fibrineux. Dermite ocre, œdème de cheville, varices. Pouls pédieux et tibiaux postérieurs perçus.",
    ex_pouls: "Pouls pédieux et tibiaux postérieurs perçus des deux côtés.",
  },
  ki: {
    uj_jambes: ['interro', 'Jambes lourdes, œdème en fin de journée', "jambes lourdes;lourdeur|lourdeurs;gonfle|gonflent|gonflement soir|journee;oedeme", "Oui, j'ai les jambes lourdes et gonflées le soir, surtout l'été."],
    uj_ips: ['para', 'Index de pression systolique (IPS) avant la compression', "ips$;index pression systolique|cheville bras;pression cheville", "IPS gauche 1,0 : pas d'artériopathie significative."],
    uj_doppler: ['para', 'Écho-doppler veineux (± artériel)', "doppler|echo doppler;echographie veineuse|doppler veineux", "Écho-doppler : reflux de la grande veine saphène gauche, séquelles de thrombose poplitée."],
    uj_compression: ['ttt', 'Compression veineuse forte (bandes), indispensable', "compression;contention|bandes|bas compression;chaussette|chaussettes", "Des bandes tous les jours ? D'accord, l'infirmière m'aidera."],
    uj_soins: ['ttt', 'Prescrire des soins infirmiers à domicile (nettoyage au sérum physiologique, pansement adapté)', "infirmier|infirmiere|ide$ domicile|passage|soins;pansement|pansements;serum physiologique|nettoyage|detersion;ordonnance soins", "Une infirmière trois fois par semaine, d'accord."],
    uj_pas_atb: ['raison', 'Pas d’antibiotique ni de prélèvement sans signe d’infection', "pas antibiotique|prelevement;antibiotique pas|inutile;infection pas|signes", "Ah, pas besoin d'antibiotique ?"],
    uj_mhd: ['com', 'Surélever les jambes, marcher, activité de la cheville, poids', "surelever|surelevation;marche|marcher;mobilite cheville;pieds lit", "Je surélèverai le pied du lit."],
  },
  fx: {
    tt_atb: { pen: 1, why: "Un ulcère colonisé n'est pas infecté : pas d'antibiotique sans signe clinique d'infection." },
  },
  dx: ['ulcere veineux;ulcere jambe veineux', 'ulcere', 'Ulcère veineux de la malléole interne gauche (insuffisance veineuse post-thrombotique)'],
  g: 'motif, debut, atcd_med:2=Varices, phlébite, uj_jambes, fdr_cv:2=Facteurs de risque artériels, ex_membre|ex_plaie|ex_pouls:2!=Examen de la plaie et des pouls, uj_ips:3!, uj_doppler:2, uj_compression:3!, uj_soins:2!, uj_pas_atb:2, vaccins|tt_tetanos:2=Vaccination antitétanique, uj_mhd, dx:2',
  voir: "Ulcère de la malléole interne, peu douloureux, avec varices, dermite ocre et œdème : <b>ulcère veineux</b>. Avant la <b>compression</b> (traitement essentiel), on mesure l'<b>IPS</b> pour éliminer une artériopathie.",
  pec: ["Distinguer veineux (malléole interne, peu douloureux, varices) et artériel (creusant, douloureux, pouls absents).", "IPS : compression forte si IPS 0,9-1,3 ; adaptée si 0,7-0,9 ; contre-indiquée < 0,6.", "Écho-doppler veineux ; traitement des varices à discuter.", "Soins locaux : nettoyage à l'eau ou au sérum, pansement adapté au stade, détersion ; pas d'antibiotique sans infection.", "Vaccination antitétanique, surélévation, marche ; biopsie si non cicatrisation (cancer)."],
  pieges: ["Mettre une compression sans IPS.", "Prescrire des antibiotiques sur un prélèvement de plaie."],
  refs: "HAS 2006 : prise en charge de l'ulcère de jambe à prédominance veineuse.",
});

C({
  id: 'medgen-escarre', s: 'medgen', lvl: 'debutant', fmt: 'clinique', sdd: [86, 276, 7],
  short: 'Alitée depuis sa fracture, une rougeur au sacrum', title: 'Prévention et prise en charge des escarres',
  p: ['Raymonde Blanc', 88, 'F'], look: { pain: 0.3 },
  ctx: "Vous êtes externe en soins de suite. Mme Blanc, 88 ans, opérée d'une fracture du col du fémur il y a 10 jours, reste beaucoup au lit. Elle a des selles liquides incontinentes depuis 2 jours. L'aide-soignante vous signale une rougeur du sacrum. Prenez-la en charge.",
  a: {
    motif: "(Fatiguée.) J'ai mal aux fesses… et j'ai honte, je n'arrive pas à me retenir.",
    ped_alimentation: "(L'aide-soignante) Elle mange un quart de ses plateaux.",
    sg_digestif: "(L'aide-soignante) Selles liquides 4 fois par jour depuis 2 jours. Elle était constipée avant.",
    traitements: "(Dossier) Paracétamol, HBPM, laxatif introduit il y a 4 jours.",
    ex_constantes: "T 37,2 °C, poids 46 kg (−4 kg depuis l'entrée).",
    ex_tr: "Fécalome au toucher rectal.",
  },
  ki: {
    es_peau: ['exam', 'Examiner les points d’appui (sacrum, talons) : stade', "sacrum;talon|talons;points appui;rougeur|rougeurs;peau examiner|regarder;escarre;vitropression", "Sacrum : rougeur qui ne blanchit pas à la pression (stade 1), avec une phlyctène de 1 cm (stade 2). Talons : rougeur blanchissante."],
    es_braden: ['raison', 'Évaluer le risque (échelle de Braden / Norton)', "braden|norton|waterlow;echelle risque", "Braden 11 : risque élevé."],
    es_retourner: ['ttt', 'Changements de position toutes les 2-3 h, décharge des talons', "position|positions changer|changements;retourner|retournement;2 heures|3 heures;decharge|decharger talons;30 degres", "Plan de retournements affiché, talons en décharge."],
    es_matelas: ['ttt', 'Support adapté (matelas à air / mousse) et coussin au fauteuil', "matelas;surmatelas;air|alternating;coussin", "Matelas à air installé."],
    es_nutri: ['ttt', 'Évaluer et traiter la dénutrition (compléments, albumine, diététicienne)', "denutrition;nutrition|nutritionnel;complements|complement|cno$;albumine;dieteticien|dieteticienne;manger", "Compléments oraux hyperprotidiques prescrits, poids suivi chaque semaine."],
    es_selles: ['raison', 'Diarrhée par débordement sur fécalome : évacuer, puis adapter le laxatif', "fecalome;fausse diarrhee|debordement;arreter|arret laxatif;evacuer|lavement", "Évacuation du fécalome, laxatif adapté : les selles redeviennent normales."],
    es_change: ['ttt', 'Protéger la peau de la macération (changes, toilette, protecteur cutané)', "change|changes|protections;maceration;toilette|propre|propres;protecteur cutane|creme barriere", "Changes fréquents, crème protectrice."],
    es_pansement: ['ttt', 'Pansement adapté (hydrocolloïde) sans massage ni séchoir', "pansement|hydrocolloide;pas masser|massage;pas secher|sechoir|glacon", "Pansement hydrocolloïde posé, pas de massage."],
  },
  fx: {
    tt_atb: { pen: 0.5, why: "Pas d'antibiotique pour une escarre non infectée." },
  },
  dx: ['escarre sacr|stade;escarre', 'escarre', 'Escarre sacrée de stade 2 chez une patiente dénutrie, avec diarrhée par débordement sur fécalome'],
  g: 'motif, es_peau:3!, es_braden:2, ex_constantes=Poids, ped_alimentation:2=Apports alimentaires, sg_digestif, ex_tr:2!=Toucher rectal, es_selles:2!, es_retourner:3!, es_matelas:2!, es_nutri:2!, es_change:2, es_pansement:2, dx:2',
  voir: "L'escarre est une lésion d'<b>appui prolongé</b>. Une rougeur qui <b>ne blanchit pas</b> à la pression est déjà un stade 1. Prévention et traitement : <b>décharge</b> (retournements, matelas), <b>nutrition</b>, protection contre la <b>macération</b>. Chez la personne âgée constipée, une diarrhée incontinente doit faire chercher un <b>fécalome</b>.",
  pec: ["Inspection quotidienne des points d'appui ; stades 1 à 4 (NPUAP).", "Évaluer le risque (Braden) et le corriger : mobilisation, retournements toutes les 2-3 h, matelas à air, décharge des talons, lever précoce.", "Dénutrition : poids, albumine, compléments oraux.", "Incontinence : changes, toilette douce, protecteur cutané ; chercher un fécalome.", "Pansements adaptés au stade ; ni massage, ni séchoir, ni glaçons."],
  pieges: ["Masser la zone rouge.", "Traiter une fausse diarrhée par un ralentisseur du transit."],
  refs: "HAS / ANAES 2001 : prévention et traitement des escarres de l'adulte et du sujet âgé.",
});

C({
  id: 'interne-interp-myelome', s: 'interne', lvl: 'ecos', fmt: 'interpretation', sdd: [210, 197, 202],
  short: 'Protides élevés et douleurs du dos chez un homme de 68 ans', title: 'Interprétation : hyperprotidémie, pic monoclonal et myélome',
  p: ['Gérard Lemaire', 68, 'M'], sp: 'Examinateur',
  ctx: "Station d'interprétation. M. Lemaire, 68 ans, consulte pour des douleurs dorsales depuis 2 mois et une fatigue. Voici son bilan. Analysez-le, concluez et proposez la suite.",
  docs: [['Bilan sanguin', `<table>
    <tr><th>Paramètre</th><th></th><th>Normes</th></tr>
    <tr><td>Protides totaux</td><td class="ab">98 g/L</td><td>65 – 80</td></tr>
    <tr><td>Électrophorèse des protéines</td><td class="ab">Pic étroit en zone γ : 38 g/L</td><td></td></tr>
    <tr><td>Hémoglobine</td><td class="ab">9,8 g/dL (normocytaire, arégénérative)</td><td>13 – 17</td></tr>
    <tr><td>Calcémie</td><td class="ab">2,85 mmol/L</td><td>2,20 – 2,60</td></tr>
    <tr><td>Créatinine</td><td class="ab">165 µmol/L</td><td>60 – 110</td></tr>
    <tr><td>VS</td><td class="ab">110 mm à la 1re heure</td><td></td></tr>
  </table>`]],
  a: { com_annonce: NOTE6 },
  ki: {
    my_pic: ['raison', 'Hyperprotidémie avec pic monoclonal (zone γ)', "pic monoclonal|etroit;monoclonal|monoclonale;hyperprotidemie;gammapathie", NOTE6],
    my_crab: ['raison', 'Atteinte d’organes « CRAB » : hypercalcémie, insuffisance rénale, anémie (+ os)', "crab$;hypercalcemie;insuffisance renale|creatinine elevee;anemie;atteinte organe|organes", NOTE6],
    my_immunofix: ['para', 'Immunofixation sérique (type de l’immunoglobuline) et chaînes légères libres', "immunofixation|immunoelectrophorese;chaines legeres;kappa|lambda;freelite", NOTE6],
    my_myelo: ['para', 'Myélogramme (plasmocytose médullaire ≥ 10 %)', "myelogramme;plasmocytose|plasmocytes;moelle|medullaire", NOTE6],
    my_imagerie: ['para', 'Imagerie osseuse (scanner corps entier basse dose / IRM)', "scanner corps entier|basse dose;irm rachis|corps;lesions osseuses|lytiques;imagerie osseuse;radiographies squelette", NOTE6],
    my_hypercalc: ['ttt', 'Traiter l’hypercalcémie (hydratation, bisphosphonate)', "hydratation|hydrater;bisphosphonate|zoledronique|zometa;traiter calcemie|hypercalcemie", NOTE6],
    my_rein: ['com', 'Protéger le rein (pas d’AINS, pas d’iode sans précaution, hydratation)', "pas ains|iode;eviter ains|nephrotoxiques|iode;nephrotoxique;proteger rein", NOTE6],
    my_hemato: ['ttt', 'Avis / prise en charge hématologique rapide', "hematolog|hematologue;avis hemato;rcp$", NOTE6],
  },
  dx: ['myelome;myelome multiple', 'gammapathie monoclonale', 'Myélome multiple symptomatique probable (pic monoclonal + hypercalcémie, insuffisance rénale, anémie)'],
  g: 'my_pic:3!, my_crab:3!, my_immunofix:2!, my_myelo:2!, my_imagerie:2, my_hypercalc:2!, my_rein:2, my_hemato:2, dx:3',
  voir: "Hyperprotidémie avec <b>pic monoclonal</b> à l'électrophorèse, chez un sujet âgé avec douleurs osseuses, et atteinte « <b>CRAB</b> » (Calcium, Rein, Anémie, Bone) : <b>myélome multiple</b> jusqu'à preuve du contraire.",
  pec: ["Électrophorèse puis immunofixation (type d'Ig), chaînes légères libres sériques, protéinurie des 24 h.", "Myélogramme : plasmocytose ≥ 10 %.", "Imagerie : scanner corps entier basse dose (ou IRM, TEP).", "Urgences : hypercalcémie (hydratation, bisphosphonate), insuffisance rénale (pas d'AINS ni d'iode, hydratation).", "Prise en charge hématologique (RCP)."],
  pieges: ["Interpréter le pic comme une simple inflammation.", "Injecter de l'iode ou donner des AINS."],
  refs: "IMWG 2014 : critères diagnostiques du myélome ; HAS 2010 : ALD myélome.",
});

C({
  id: 'interne-interp-eosino', s: 'interne', lvl: 'ecos', fmt: 'interpretation', sdd: [219, 216],
  short: 'Éosinophiles élevés au retour d’un voyage', title: 'Interprétation : hyperéosinophilie au retour des tropiques',
  p: ['Bastien Roger', 29, 'M'], sp: 'Examinateur',
  ctx: "Station d'interprétation. M. Roger, 29 ans, est rentré il y a 6 semaines d'un séjour de 3 mois au Sénégal. Il s'est baigné dans des rivières et a marché pieds nus. Il a une toux sèche et des démangeaisons. Voici son hémogramme.",
  docs: [['Hémogramme', `<table>
    <tr><th>Paramètre</th><th></th><th>Normes</th></tr>
    <tr><td>Leucocytes</td><td class="ab">11,2 G/L</td><td>4 – 10</td></tr>
    <tr><td>PNN</td><td>4,6 G/L</td><td>1,5 – 7</td></tr>
    <tr><td>Éosinophiles</td><td class="ab">3,8 G/L</td><td>&lt; 0,5</td></tr>
    <tr><td>Lymphocytes</td><td>2,4 G/L</td><td>1 – 4</td></tr>
    <tr><td>Hémoglobine / plaquettes</td><td>Normales</td><td></td></tr>
  </table>`]],
  a: { com_annonce: NOTE6 },
  ki: {
    eo_hyper: ['raison', 'Hyperéosinophilie (> 0,5 G/L), importante (> 1,5 G/L)', "hypereosinophilie;eosinophiles eleves|augmentes|3;eosinophilie", NOTE6],
    eo_parasite: ['raison', 'Cause parasitaire (helminthose) au premier plan : bilharziose, anguillulose, ankylostome', "parasite|parasitaire|parasitose;helminth|ver|vers;bilharzi|schistosom;anguillul|strongyl;ankylostom", NOTE6],
    eo_autres: ['raison', 'Autres causes : médicaments, allergie, hémopathie', "medicament|medicaments|medicamenteuse;allergie|allergique|atopie;hemopathie|lymphome|leucemie", NOTE6],
    eo_bilan: ['para', 'Examen parasitologique des selles (×3), sérologies (bilharziose, anguillulose), urines', "parasitologique|parasitologie selles;eps$;selles examen|3;serologie|serologies bilharz|anguill|parasit;urines bilharz|oeufs", NOTE6],
    eo_iver: ['ttt', 'Traitement : ivermectine (anguillulose), praziquantel (bilharziose) selon le résultat', "ivermectine|stromectol;praziquantel|biltricide;albendazole|antiparasitaire|traitement parasite", NOTE6],
    eo_cortico: ['com', 'Pas de corticoïdes avant d’avoir éliminé une anguillulose (anguillulose maligne)', "pas cortico|corticoides;cortico danger|eviter|risque;anguillulose maligne", NOTE6],
  },
  dx: ['helminthose|parasitose;hypereosinophilie parasitaire', 'bilharz|anguillul', 'Hyperéosinophilie de cause probablement parasitaire (helminthose : bilharziose, anguillulose)'],
  g: 'eo_hyper:2!, eo_parasite:3!, eo_autres:2, eo_bilan:3!, eo_cortico:2!, eo_iver:2, dx:3',
  voir: "Hyperéosinophilie au retour des tropiques = <b>helminthose</b> jusqu'à preuve du contraire. La baignade en eau douce oriente vers la <b>bilharziose</b>, la marche pieds nus vers l'<b>anguillulose</b> ou l'ankylostome. Jamais de corticoïdes sans avoir traité une anguillulose.",
  pec: ["Éosinophiles > 0,5 G/L ; contrôler, chercher la cause (parasitaire, allergique, médicamenteuse, hémopathie, vascularite).", "Contexte de voyage : examen parasitologique des selles × 3, sérologies (bilharziose, anguillulose, toxocarose), urines (bilharziose urinaire).", "Traitement selon le parasite ; ivermectine présomptive avant toute corticothérapie.", "Si pas de cause et persistance > 1,5 G/L : avis hématologique (atteinte d'organe)."],
  pieges: ["Mettre des corticoïdes sur une anguillulose.", "Oublier l'interrogatoire sur les voyages."],
  refs: "SPILF / ANOFEL : hyperéosinophilie ; Collège des maladies infectieuses (ECN.Pilly).",
});

C({
  id: 'pedia-paleur-fer', s: 'pedia', lvl: 'debutant', fmt: 'consultation', sdd: [55, 214, 30],
  short: 'Un enfant pâle qui boit un litre de lait par jour', title: 'Pâleur de l’enfant : anémie par carence martiale',
  p: ['Rayan', 1, 'M', '20 mois'], sp: 'Mère',
  ctx: "Vous êtes interne en pédiatrie de ville. Rayan, 20 mois, est amené par sa mère car sa grand-mère le trouve « tout pâle ». Menez la consultation.",
  a: {
    motif: "Ma mère trouve qu'il est tout pâle. Il est aussi plus fatigué, grognon.",
    ped_alimentation: "Il boit beaucoup de lait de vache, plus d'un litre par jour, au biberon. Il mange peu de viande, il n'aime pas.",
    ped_naissance: "Né à 36 semaines, 2,4 kg.",
    sg_hemorragie: "Non, pas de sang dans les selles, pas de saignement de nez.",
    sg_fievre: "Pas de fièvre.",
    atcd_fam: "Pas de maladie du sang connue dans la famille. On est d'origine marocaine.",
    ex_examen: "Pâleur cutanéo-muqueuse, FC 128/min, souffle systolique anorganique, pas d'ictère, pas d'hépato-splénomégalie, pas d'adénopathie, pas de purpura. Croissance normale.",
    bio_nfs: "Hb 8,4 g/dL, VGM 62 fL, réticulocytes 40 G/L, leucocytes et plaquettes normaux.",
    bio_fer: "Ferritine 4 µg/L, CRP < 5.",
  },
  ki: {
    pa_lait: ['interro', 'Quantité et type de lait (lait de vache, lait de croissance)', "lait combien|quantite|type|vache|croissance;biberons combien|jour;quel lait", "Du lait de vache demi-écrémé, au moins un litre par jour."],
    pa_gravite: ['exam', 'Signes de mauvaise tolérance et autres lignées (purpura, organomégalie, ictère)', "tolerance|tachycardie|souffle;purpura|hematome|hematomes;rate|splenomegalie|foie|hepatomegalie;ganglions|adenopathies;ictere|jaune", "Bonne tolérance, pas de purpura, pas d'organomégalie, pas d'ictère."],
    pa_fer: ['ttt', 'Fer oral 3 mois (au moins), à distance du lait', "fer$ donne|donner|oral|sirop|mois|traitement|supplementation;ferrostrane;ferreux;supplementation fer|martiale", "Du fer en sirop pendant trois mois, d'accord. Il faut le donner quand ?"],
    pa_dieto: ['com', 'Limiter le lait de vache à 500 mL, lait de croissance, diversifier (viande, légumineuses)', "limiter|reduire lait 500;limiter|reduire|moins lait;500;lait croissance;viande|poisson|legumineuses|lentilles;diversif", "Moins de lait et du lait de croissance, plus de viande hachée."],
    pa_controle: ['para', 'Contrôle de l’hémogramme (réticulocytes à J10, Hb à 1 mois)', "controle nfs|hemogramme|prise sang;reticulocytes 10|j10|controle;1 mois|un mois|3 mois", "Contrôle prévu."],
  },
  fx: {
    tt_transfusion: { pen: 1, why: "Anémie ferriprive bien tolérée : pas de transfusion." },
  },
  dx: ['anemie ferriprive|carence martiale;carence fer', 'anemie microcytaire', 'Anémie microcytaire arégénérative par carence martiale (excès de lait de vache, prématurité)'],
  g: 'motif, pa_lait:3!, ped_alimentation:2=Diversification (viande), ped_naissance=Prématurité, sg_hemorragie, ex_examen:2, pa_gravite:2!, bio_nfs:2!, bio_fer:2!, pa_fer:3!, pa_dieto:3!, pa_controle, dx:2',
  voir: "Chez le jeune enfant, la <b>carence martiale</b> est la première cause d'anémie : <b>excès de lait de vache</b> (pauvre en fer, peut saigner), pauvre diversification, prématurité. On vérifie les autres lignées et l'absence d'organomégalie (hémopathie).",
  pec: ["Interrogatoire alimentaire précis, saignements, prématurité, origine (hémoglobinopathie).", "Examen : tolérance, purpura, organomégalie, adénopathies.", "NFS-réticulocytes, ferritine (+ CRP).", "Fer oral 3 à 6 mg/kg/j pendant 3 mois minimum ; lait de croissance ≤ 500 mL/j, diversification.", "Contrôle de l'efficacité ; si échec : électrophorèse de l'hémoglobine, recherche de saignement."],
  pieges: ["Oublier de demander la consommation de lait.", "Ne pas regarder les autres lignées."],
  refs: "SFP 2021 : prévention de la carence martiale chez l'enfant ; Collège de pédiatrie.",
});

C({
  id: 'gastro-fissure', s: 'gastro', lvl: 'debutant', fmt: 'consultation', sdd: [5, 15],
  short: 'Elle a très mal en allant à la selle', title: 'Douleur anale : fissure anale',
  p: ['Amandine Brun', 31, 'F'], look: { pain: 0.5 },
  ctx: "Vous êtes externe en médecine générale. Mme Brun, 31 ans, consulte pour des douleurs anales depuis 10 jours. Menez la consultation.",
  a: {
    motif: "J'ai très mal à l'anus quand je vais à la selle, ça me brûle pendant une heure après.",
    debut: "Depuis 10 jours, après une période de constipation.",
    caractere: "Comme une déchirure, puis une brûlure qui dure.",
    sg_hemorragie: "Un peu de sang rouge sur le papier.",
    sg_digestif: "Je suis constipée, une selle tous les 3 jours, dure.",
    sg_fievre: "Pas de fièvre.",
    traitements: "Rien.",
    sg_aeg: "Non, je n'ai pas maigri.",
  },
  ki: {
    fa_rythme: ['interro', 'Rythme de la douleur (pendant et après la selle)', "apres selle|selles;pendant selle|selles;combien temps dure|douleur;rythme douleur", "Pendant la selle, puis une brûlure qui dure presque une heure."],
    fa_exam: ['exam', 'Examen de la marge anale en déplissant (sans toucher rectal douloureux)', "marge anale;deplisser|deplissant;anus examiner|regarder;examen proctologique|anal;inspection anale", "En déplissant la marge anale : fissure postérieure, linéaire, à bords nets, avec contracture du sphincter. Pas d'abcès, pas de thrombose."],
    fa_transit: ['ttt', 'Régulariser le transit (laxatifs osmotiques ou de lest, fibres, eau)', "laxatif|laxatifs|macrogol|movicol|forlax|ispaghul|psyllium;fibres;boire eau;transit regulariser", "Des sachets le matin, d'accord."],
    fa_antalg: ['ttt', 'Antalgiques et topiques (anesthésique local ± dérivé nitré)', "paracetamol|antalgique;topique|pommade|creme;anesthesique local|lidocaine;nitre|trinitrine|rectogesic", "La pommade, je la mets deux fois par jour ?"],
    fa_bain: ['com', 'Bains de siège tièdes, hygiène douce', "bain siege|bains;eau tiede;hygiene douce", "Je vais essayer les bains de siège."],
    fa_suivi: ['com', 'Revoir à 6-8 semaines ; chirurgie ou toxine si échec (fissure chronique)', "6 semaines|8 semaines|deux mois|2 mois;chronique;toxine|botulique|chirurgie|sphincterotomie|fissurectomie;revoir", "D'accord, si ça ne passe pas, on reverra."],
  },
  dx: ['fissure anale;fissure', 'fissure', 'Fissure anale aiguë postérieure (constipation)'],
  g: 'motif, caractere, fa_rythme:2!, sg_hemorragie:2=Rectorragies, sg_digestif:2=Transit, sg_fievre=Fièvre (abcès), fa_exam:3!, fa_transit:3!, fa_antalg:2, fa_bain, fa_suivi:2, dx:2',
  voir: "Douleur anale <b>rythmée par la selle</b> (déchirure puis brûlure prolongée), avec un peu de sang rouge, chez un constipé : <b>fissure anale</b>, vue en <b>déplissant la marge anale</b>. Traitement d'abord médical : <b>régulariser le transit</b>.",
  pec: ["Douleur anale : fissure (rythmée par la selle), thrombose hémorroïdaire (tuméfaction bleutée), abcès (douleur pulsatile, fièvre).", "Examen de la marge anale en déplissant ; toucher rectal et anuscopie souvent impossibles initialement.", "Laxatifs, fibres, antalgiques, topiques (anesthésiques, dérivés nitrés).", "Fissure chronique (> 6 semaines) : toxine botulique ou chirurgie. Fissure latérale ou atypique : chercher une maladie de Crohn, une IST, un cancer."],
  pieges: ["Prendre toute douleur anale pour des hémorroïdes.", "Forcer un toucher rectal très douloureux."],
  refs: "SNFCP 2017 : fissure anale.",
});

C({
  id: 'gastro-prep-coloscopie', s: 'gastro', lvl: 'debutant', fmt: 'education', sdd: [238, 356, 239],
  short: 'Il doit faire une coloscopie en ambulatoire', title: 'Préparation et information avant une coloscopie ambulatoire',
  p: ['Philippe Gautier', 58, 'M'],
  ctx: "Vous êtes externe en gastro-entérologie. M. Gautier, 58 ans, a un test immunologique de dépistage du cancer colorectal positif. Sa coloscopie sous anesthésie générale est prévue dans 15 jours, en ambulatoire. Informez-le et préparez-le.",
  a: {
    motif: "Mon test de dépistage est revenu positif, on doit me faire une coloscopie. J'ai un peu peur.",
    traitements: "Du Kardégic 75 mg (pour un stent il y a 3 ans), de la metformine, et du fer depuis un mois.",
    atcd_med: "Un stent coronaire il y a 3 ans, du diabète.",
    mode_vie: "Je vis avec ma femme. Je conduis pour venir.",
    com_questions: "Je pourrai rentrer seul en voiture ?",
  },
  ki: {
    pc_pourquoi: ['com', 'Expliquer le but (rechercher et retirer des polypes)', "polype|polypes;cancer|depistage;voir colon|interieur;retirer|enlever|polypectomie", "Donc si on trouve un polype, on l'enlève tout de suite ?"],
    pc_prep: ['com', 'Préparation colique (régime sans résidus, solution de lavage, selles claires)', "preparation colique|preparation;sans residus;purge|lavage|solution|moviprep|plenvu|izinova;selles claires|liquides", "Le régime sans résidus 3 jours avant, puis la boisson la veille et le matin, d'accord."],
    pc_fer: ['ttt', 'Arrêter le fer quelques jours avant', "fer arreter|arret|stopper|suspendre", "J'arrête le fer une semaine avant."],
    pc_kardegic: ['ttt', 'Poursuivre l’aspirine (stent), ne pas l’arrêter', "kardegic|aspirine continuer|garder|poursuivre|maintenir|pas arreter;continuer aspirine|kardegic", "Ah, je ne dois surtout pas l'arrêter ?"],
    pc_metformine: ['ttt', 'Metformine : adapter le jour de la préparation (jeûne)', "metformine;diabete adapter|preparation|jour|jeun", "Pas de metformine le jour de l'examen, noté."],
    pc_risques: ['com', 'Risques (perforation, hémorragie, anesthésie) et consentement', "risque|risques perforation|hemorragie|saignement;perforation;consentement|accord;rares|rare", "Des risques rares, je comprends. Je signe."],
    pc_ambu: ['com', 'Ambulatoire : accompagnant, pas de conduite ni de décision importante 24 h, ne pas rester seul la nuit', "accompagn|raccompagner;conduire|conduite|voiture|volant;24 heures|24 h;seul nuit|domicile seul;decision|signer", "Ma femme viendra me chercher."],
    pc_alerte: ['com', 'Signes devant faire reconsulter (douleur, fièvre, saignement abondant)', "douleur ventre|abdominale|forte apres;fievre;saignement abondant|sang;appeler|numero|urgence apres", "Si j'ai mal au ventre ou de la fièvre après, j'appelle."],
  },
  dx: null,
  g: 'motif, traitements:3!=Traitements (antiagrégant, fer, antidiabétique), atcd_med, pc_pourquoi:2, pc_prep:3!, pc_fer:2, pc_kardegic:2!, pc_metformine, pc_risques:2!, pc_ambu:3!, pc_alerte:2',
  voir: "Avant une endoscopie : expliquer le <b>but</b>, les <b>risques</b>, la <b>préparation colique</b> (la qualité de l'examen en dépend), gérer les <b>traitements</b> (fer arrêté, aspirine poursuivie, anticoagulants selon le geste). En ambulatoire : <b>accompagnant</b>, pas de conduite pendant 24 h.",
  pec: ["Information orale et écrite, consentement, consultation d'anesthésie.", "Préparation : régime sans résidus, solution de lavage en prise fractionnée.", "Traitements : fer arrêté ; aspirine en monothérapie poursuivie ; anticoagulants et autres antiagrégants selon le risque du geste ; antidiabétiques adaptés.", "Ambulatoire : accompagnant, pas de conduite ni de décision importante 24 h, appel du lendemain, signes d'alerte (douleur, fièvre, rectorragies)."],
  pieges: ["Arrêter l'aspirine d'un patient porteur de stent.", "Le laisser rentrer seul en voiture."],
  refs: "SFED 2020 : préparation colique ; SFAR / HAS 2014 : chirurgie et endoscopie ambulatoires.",
});

C({
  id: 'pedia-malaise-nourrisson', s: 'pedia', lvl: 'ecos', fmt: 'clinique', sdd: [38, 11, 318],
  short: 'Il est devenu bleu et mou pendant le biberon', title: 'Malaise grave du nourrisson',
  p: ['Bébé Adam', 0, 'M', '6 semaines'], sp: 'Mère',
  ctx: "Vous êtes interne aux urgences pédiatriques. Adam, 6 semaines, est amené par sa mère. Il y a une heure, pendant le biberon, il est devenu « bleu et tout mou » pendant 30 secondes ; elle l'a stimulé et il a récupéré. Il va bien maintenant. Prenez-le en charge.",
  a: {
    motif: "Il est devenu tout bleu et mou pendant le biberon, j'ai cru qu'il était mort. Je l'ai secoué un peu et il est revenu.",
    debut: "Il y a une heure, au milieu du biberon.",
    ped_naissance: "Né à terme, 3,3 kg, sans problème.",
    ped_alimentation: "Biberons de 120 mL, il régurgite souvent.",
    sg_toux: "Il tousse un peu depuis 4 jours, par quintes, et devient rouge.",
    sg_fievre: "Pas de fièvre.",
    vaccins: "Pas encore vacciné, le rendez-vous des 2 mois est la semaine prochaine.",
    voyage_contage: "Son grand frère de 5 ans tousse depuis 3 semaines.",
    ex_constantes: "T 37,0 °C, FC 150/min, FR 48/min, SpO₂ 98 %, glycémie 0,85 g/L.",
    ex_examen: "Nourrisson tonique, rose, réactif. Fontanelle normotendue. Pas d'ecchymose, pas de lésion. Auscultation normale.",
    ex_fontanelle: "Fontanelle normotendue.",
  },
  ki: {
    mn_contage: ['interro', 'Contage dans l’entourage', "entourage|frere|famille|quelqu tousse|toux|malade;contage", "Son grand frère de 5 ans tousse depuis 3 semaines."],
    mn_recit: ['interro', 'Décrire le malaise (durée, couleur, tonus, stimulation nécessaire)', "combien temps|duree malaise;couleur|bleu|cyanose|pale|blanc;mou|tonus|raide;stimuler|stimule|secoue|reanimer", "Une trentaine de secondes. Bleu autour de la bouche, tout mou. J'ai dû le stimuler fort."],
    mn_hospit: ['ttt', 'Hospitaliser sous scope (malaise grave)', "hospitalis;scope|scoper|surveillance cardio|monitor;garder nuit|surveillance", "On le garde sous surveillance, d'accord."],
    mn_coqueluche: ['para', 'PCR coqueluche (nourrisson non vacciné, toux quinteuse, contage)', "coqueluche|pcr coqueluche|bordetella", "PCR coqueluche positive."],
    mn_maltraitance: ['raison', 'Éliminer une maltraitance (bébé secoué) : examen complet, fond d’œil si doute', "maltraitance|bebe secoue|secoue;fond oeil;ecchymose|hematome|lesions;examen cutane complet", "Examen complet sans lésion ; récit cohérent."],
    mn_bilan: ['para', 'Bilan : glycémie, NFS, CRP, ionogramme, calcémie, ECG (QT)', "nfs|crp|ionogramme|calcemie|bilan sanguin;ecg|qt$;bilan biologique", "NFS : hyperlymphocytose à 18 G/L. CRP normale, ionogramme et calcémie normaux, ECG normal."],
    mn_atb: ['ttt', 'Macrolide (azithromycine) pour l’enfant', "azithromycine|clarithromycine|macrolide|zithromax", "Azithromycine débutée."],
    mn_entourage: ['ttt', 'Antibioprophylaxie et vaccination de l’entourage (cocooning), éviction', "entourage|frere|famille|parents traiter|prophylaxie|vacciner;cocooning;rappel coqueluche|vaccin parents", "Toute la famille va être traitée et vaccinée."],
  },
  dx: ['coqueluche', 'malaise grave', 'Malaise grave du nourrisson révélant une coqueluche (nourrisson non vacciné, contage familial)'],
  g: 'mn_recit:3!, debut, ped_alimentation, sg_toux:3!=Toux quinteuse, voyage_contage|mn_contage:2!=Contage (toux dans l’entourage), vaccins:2, ex_constantes:2, ex_examen:2, mn_maltraitance:2!, mn_hospit:3!, mn_bilan:2, mn_coqueluche:2!, mn_atb:2, mn_entourage:2, dx:2',
  voir: "Un <b>malaise grave du nourrisson</b> (pâleur ou cyanose, hypotonie, nécessité de stimuler) impose une <b>hospitalisation sous scope</b>, même si l'enfant va bien. Causes : RGO, infections (<b>coqueluche</b> chez le nourrisson non vacciné), convulsions, cardiopathie, <b>maltraitance</b>.",
  pec: ["Récit précis, examen complet (lésions cutanées, fontanelle, neurologique).", "Hospitalisation sous scope ; bilan orienté : glycémie, NFS, CRP, iono, calcémie, ECG (QT), PCR coqueluche.", "Maltraitance : bilan dédié (fond d'œil, imagerie) si doute.", "Coqueluche : macrolide pour l'enfant et l'entourage proche, éviction, vaccination des proches (cocooning), déclaration en collectivité."],
  pieges: ["Le renvoyer à domicile parce qu'il va bien.", "Oublier la coqueluche chez un nourrisson non vacciné."],
  refs: "HAS 2017 : malaises graves du nourrisson (BRUE) ; HCSP 2014 : conduite à tenir devant la coqueluche.",
});

C({
  id: 'medgen-erection', s: 'nephro', lvl: 'debutant', fmt: 'consultation', sdd: [63, 41],
  short: '« Ça ne marche plus comme avant »', title: 'Dysfonction érectile : un symptôme cardiovasculaire',
  p: ['Thierry Vidal', 57, 'M'],
  ctx: "Vous êtes externe en médecine générale. M. Vidal, 57 ans, vient « pour un renouvellement », puis vous confie en fin de consultation qu'il a des problèmes d'érection. Menez la consultation.",
  a: {
    motif: "C'est un peu gênant… Depuis un an, je n'arrive plus à avoir une érection suffisante.",
    debut: "Progressivement, depuis un an.",
    tabac: "Un paquet par jour depuis 35 ans.",
    fdr_cv: "Du cholestérol non traité, je ne fais pas de sport. Mon père a fait un infarctus à 60 ans.",
    traitements: "Rien.",
    alcool: "Deux verres par jour.",
    sg_dyspnee: "Je suis un peu essoufflé en montant les escaliers, mais c'est l'âge.",
    ex_constantes: "PA 156/94 mmHg, FC 78/min, IMC 30.",
    ex_testicule: "Testicules de taille normale, pas de gynécomastie.",
    ex_pouls: "Pouls pédieux faibles des deux côtés.",
  },
  ki: {
    de_matin: ['interro', 'Érections matinales / nocturnes (organique ou psychogène)', "matin|matinales|nocturnes|reveil erection|erections", "Non, je n'en ai plus le matin depuis longtemps."],
    de_libido: ['interro', 'Désir (libido), contexte du couple', "desir|libido|envie;couple|femme|partenaire;relation", "L'envie est là. Ma femme est compréhensive, mais ça me mine."],
    de_thorax: ['interro', 'Douleur thoracique à l’effort (coronaropathie silencieuse)', "douleur poitrine|thoracique|thorax;effort douleur|serrement;oppression", "Parfois un serrement dans la poitrine en montant vite, qui passe au repos."],
    de_bilan: ['para', 'Bilan : glycémie, HbA1c, lipides, testostérone totale le matin', "glycemie|hba1c|diabete;lipides|cholesterol|bilan lipidique;testosterone", "Glycémie à jeun 1,32 g/L (diabète probable), LDL 1,9 g/L, testostérone normale."],
    de_cardio: ['ttt', 'Bilan cardiologique (ECG, épreuve d’effort) avant tout traitement', "adresse cardiologue;cardiologue test|epreuve effort;cardiolog;ecg$|electrocardiogramme;epreuve effort;test effort", "Un ECG et un test d'effort d'abord, d'accord."],
    de_ipde5: ['ttt', 'Inhibiteur de la PDE5 (sildénafil, tadalafil), contre-indiqué avec les dérivés nitrés', "sildenafil;viagra;tadalafil;cialis;ipde5;inhibiteur phosphodiesterase;derives nitres", "Et je ne dois jamais le prendre avec un médicament pour le cœur à base de nitrés, compris."],
    de_mhd: ['ttt', 'Arrêt du tabac, activité physique, perte de poids', "tabac arret|arreter|sevrage;arreter fumer;activite physique|sport;perdre poids", "Si ça peut aider pour ça aussi, j'arrête de fumer."],
  },
  dx: ['dysfonction erectile organique|vasculaire;dysfonction erectile', 'erectile|impuissance', 'Dysfonction érectile organique (vasculaire), marqueur de risque cardiovasculaire'],
  g: 'motif, de_matin:2!, de_libido:2, tabac:2, fdr_cv:2, alcool, de_thorax:3!, ex_constantes:2, ex_pouls:2, ex_testicule, de_bilan:2!, de_cardio:3!, de_mhd:2, de_ipde5:2, dx:2',
  voir: "La dysfonction érectile <b>organique</b> (progressive, sans érection matinale) est souvent <b>vasculaire</b> : elle précède de 2 à 5 ans un événement coronarien. On recherche les facteurs de risque, un <b>diabète</b> et une <b>coronaropathie</b> avant de prescrire.",
  pec: ["Interrogatoire : début, érections matinales, désir, couple, médicaments, alcool, tabac.", "Examen : PA, pouls, organes génitaux, caractères sexuels secondaires.", "Bilan : glycémie, lipides, testostérone totale le matin si baisse de libido ou signes.", "Évaluation cardiovasculaire (symptômes à l'effort → épreuve d'effort) avant de reprendre une activité sexuelle.", "IPDE5 (contre-indication absolue : dérivés nitrés), prise en charge des facteurs de risque, sexologue si besoin."],
  pieges: ["Prescrire un IPDE5 sans chercher de coronaropathie.", "Ne pas aborder le sujet de la sexualité."],
  refs: "AFU 2021 : dysfonction érectile ; Consensus de Princeton IV (2024) : sexualité et risque cardiovasculaire.",
});

C({
  id: 'gyneco-ecoulement', s: 'gyneco', lvl: 'debutant', fmt: 'consultation', sdd: [40, 225],
  short: 'Du sang qui coule du mamelon', title: 'Écoulement mamelonnaire sanglant',
  p: ['Catherine Morin', 49, 'F'],
  ctx: "Vous êtes externe en gynécologie. Mme Morin, 49 ans, consulte car elle a remarqué des taches de sang sur son soutien-gorge, venant du mamelon droit. Menez la consultation.",
  a: {
    motif: "Je trouve des taches de sang sur mon soutien-gorge, à droite, depuis 3 semaines.",
    debut: "Depuis 3 semaines, spontanément.",
    traitements: "Rien. Pas de traitement hormonal.",
    gyneco_ddr: "Mes règles sont irrégulières depuis un an.",
    atcd_fam: "Ma tante a eu un cancer du sein à 65 ans.",
    gyneco_grossesse: "Non, je ne suis pas enceinte.",
  },
  ki: {
    em_caract: ['interro', 'Caractériser l’écoulement (spontané ou provoqué, uni ou bilatéral, uni- ou pluri-orifice, couleur)', "spontane|provoque|pression;un cote|deux cotes|unilateral|bilateral;un trou|orifice|orifices;couleur|aspect", "Spontané, seulement à droite, il sort d'un seul petit trou, c'est rouge-brun."],
    em_exam: ['exam', 'Examen des seins (masse, aires ganglionnaires), pression mamelonnaire', "examen seins|sein|mammaire;palpation sein|seins;ganglion|ganglions|aisselle|axillaire;pression mamelon", "Pas de masse palpable. Pression : écoulement sanglant uni-orificiel droit. Aires ganglionnaires libres."],
    em_imagerie: ['para', 'Mammographie bilatérale + échographie', "mammographie|mammo;echographie seins|mammaire;imagerie seins", "Mammographie normale. Échographie : dilatation canalaire rétro-aréolaire droite avec image végétante de 6 mm."],
    em_cyto: ['para', 'Cytologie de l’écoulement (peu contributive) / IRM ou galactographie selon les cas', "cytologie|frottis ecoulement;irm mammaire|seins;galactographie", "Cytologie : hématies, quelques cellules épithéliales, sans atypie."],
    em_biopsie: ['ttt', 'Biopsie / exérèse du canal (pyramidectomie) pour histologie', "biopsie|microbiopsie;pyramidectomie|exerese canal|chirurgie canal;histologie", "Microbiopsie échoguidée programmée."],
    em_prl: ['raison', 'Prolactine seulement si écoulement lactescent bilatéral (galactorrhée)', "prolactine|galactorrhee;lait|lactescent|laiteux bilateral", "Pas de prolactine ici : l'écoulement est sanglant et unilatéral."],
  },
  dx: ['papillome|ecoulement sanglant unipore|uniorificiel;lesion intracanalaire', 'papillome|canalaire', 'Écoulement mamelonnaire sanglant uni-orificiel droit : lésion intracanalaire (papillome probable) à explorer histologiquement'],
  g: 'motif, em_caract:3!, gyneco_grossesse, traitements=Médicaments (hyperprolactinémie), atcd_fam, em_exam:3!, em_imagerie:3!, em_cyto, em_prl:2, em_biopsie:2!, dx:2',
  voir: "Un écoulement <b>sanglant</b>, <b>spontané</b>, <b>unilatéral</b> et <b>uni-orificiel</b> est suspect : lésion intracanalaire (papillome le plus souvent, parfois cancer). Mammographie + échographie, puis histologie. Un écoulement laiteux bilatéral oriente au contraire vers une hyperprolactinémie.",
  pec: ["Caractères : spontané/provoqué, uni/bilatéral, uni/pluri-orificiel, aspect.", "Examen des seins et des aires ganglionnaires.", "Mammographie + échographie ; IRM ou galactographie selon les cas.", "Histologie (microbiopsie, pyramidectomie) si écoulement suspect.", "Galactorrhée bilatérale : grossesse, médicaments, prolactine, IRM hypophysaire."],
  pieges: ["Rassurer sans imagerie.", "Doser la prolactine devant un écoulement sanglant unilatéral."],
  refs: "CNGOF : écoulements mamelonnaires ; Collège de gynécologie-obstétrique.",
});

C({
  id: 'interne-hirsutisme', s: 'interne', lvl: 'debutant', fmt: 'consultation', sdd: [79, 80, 94],
  short: 'Des poils au menton et des règles irrégulières', title: 'Hirsutisme : syndrome des ovaires polykystiques',
  p: ['Sabrina Haddad', 23, 'F'],
  ctx: "Vous êtes interne en endocrinologie. Mme Haddad, 23 ans, consulte pour une pilosité gênante du visage. Menez la consultation.",
  a: {
    motif: "J'ai des poils au menton et sur le ventre, je dois m'épiler tous les jours. Et je perds des cheveux sur le dessus.",
    debut: "Depuis l'adolescence, progressivement.",
    gyneco_ddr: "Mes règles sont irrégulières, tous les 2 à 3 mois.",
    gyneco_contraception: "Préservatif.",
    traitements: "Rien. Pas de produits anabolisants.",
    atcd_fam: "Ma mère est diabétique.",
    ex_constantes: "IMC 31, PA 125/80 mmHg.",
    ex_examen: "Hirsutisme du menton, de la ligne blanche et des cuisses (score de Ferriman-Gallwey 16). Acné du visage. Alopécie du vertex. Acanthosis nigricans du cou. Pas de signe de virilisation (pas de clitoromégalie, voix normale).",
  },
  ki: {
    hi_rapide: ['interro', 'Rapidité d’installation, signes de virilisation (tumeur si brutal)', "brutal|brutalement|rapide|rapidement;voix grave|clitoris|virilisation;muscle|musculature", "Non, c'est progressif depuis des années, ma voix n'a pas changé."],
    hi_bilan: ['para', 'Bilan : testostérone totale, 17-OH-progestérone, (SDHEA), prolactine, βhCG', "testosterone;17 oh|17oh|hydroxyprogesterone;sdhea|dhea;prolactine;bilan hormonal", "Testostérone 0,8 ng/mL (modérément élevée), 17-OH-progestérone normale, SDHEA et prolactine normales."],
    hi_echo: ['para', 'Échographie pelvienne (ovaires multifolliculaires)', "echographie pelvienne|ovaires|endovaginale;echo ovaires", "Ovaires multifolliculaires (> 20 follicules par ovaire)."],
    hi_metab: ['para', 'Dépister les complications métaboliques (glycémie, lipides)', "glycemie|hba1c|hgpo|diabete|insulinoresistance;lipides|cholesterol|bilan lipidique", "Glycémie à jeun 1,08 g/L, HGPO : intolérance au glucose."],
    hi_coc: ['ttt', 'Contraception œstroprogestative (± anti-androgène)', "pilule oestroprogestative|combinee|contraceptive;oestroprogestatif;anti androgene|acetate cyproterone|spironolactone", "Une pilule qui aide aussi pour les poils, d'accord."],
    hi_poids: ['ttt', 'Perte de poids et activité physique (améliore cycles et pilosité)', "poids perdre|perte;activite physique|sport;alimentation|dietetique", "Je vais m'y remettre."],
    hi_local: ['com', 'Traitements locaux (laser, épilation)', "laser;epilation|electrolyse;creme eflornithine|vaniqa", "Le laser, je voulais essayer."],
  },
  dx: ['sopk$;syndrome ovaires polykystiques|polykystique', 'ovaires polykystiques', 'Syndrome des ovaires polykystiques (hirsutisme, oligospanioménorrhée, ovaires multifolliculaires) avec insulinorésistance'],
  g: 'motif, debut, hi_rapide:3!, gyneco_ddr:2=Cycles, traitements=Médicaments androgéniques, ex_examen:2, hi_bilan:3!, hi_echo:2, hi_metab:2!, hi_coc:2, hi_poids:2, hi_local, dx:2',
  voir: "Hirsutisme <b>progressif depuis la puberté</b>, sans virilisation, avec cycles irréguliers : <b>SOPK</b> le plus souvent. On élimine un <b>bloc en 21-hydroxylase</b> (17-OHP) et une <b>tumeur</b> (testostérone très élevée, installation rapide, virilisation), et on dépiste les <b>complications métaboliques</b>.",
  pec: ["Critères de Rotterdam (2 sur 3) : hyperandrogénie clinique ou biologique, troubles des cycles, ovaires multifolliculaires — après élimination des autres causes.", "Bilan : testostérone, 17-OHP, prolactine, βhCG, ± SDHEA ; échographie pelvienne.", "Dépistage métabolique : glycémie/HGPO, lipides, PA.", "Traitement : mesures hygiéno-diététiques, contraception œstroprogestative ± anti-androgène (acétate de cyprotérone : risque de méningiome, information et IRM), traitements locaux."],
  pieges: ["Oublier la 17-OH-progestérone.", "Ne pas chercher la virilisation (tumeur)."],
  refs: "Recommandations internationales SOPK 2023 ; SFE.",
});

C({
  id: 'sens-strabisme', s: 'sens', lvl: 'debutant', fmt: 'consultation', sdd: [157, 145],
  short: 'Son œil gauche part vers l’intérieur', title: 'Strabisme de l’enfant',
  p: ['Lina Garnier', 3, 'F'], sp: 'Père',
  ctx: "Vous êtes externe en pédiatrie de ville. Lina, 3 ans, est amenée par son père : depuis 2 mois, son œil gauche « part vers l'intérieur », surtout quand elle est fatiguée. Menez la consultation.",
  a: {
    motif: "Son œil gauche part vers le nez, depuis deux mois, surtout le soir.",
    debut: "On l'a remarqué il y a deux mois sur des photos.",
    ped_naissance: "Née à terme, sans problème.",
    atcd_fam: "Moi je portais des lunettes très jeune, j'étais très hypermétrope.",
    ped_comportement: "Elle joue normalement, elle tombe un peu plus souvent ces temps-ci.",
    sg_cephalees: "Elle ne se plaint pas.",
  },
  ki: {
    st_reflet: ['exam', 'Reflets cornéens (Hirschberg) et test de l’écran', "reflet|reflets corneens;hirschberg;ecran|cover test;cacher oeil|masquer", "Reflet cornéen décentré en dehors à gauche ; à l'écran, quand on cache l'œil droit, l'œil gauche se redresse en dehors pour fixer → ésotropie gauche."],
    st_leucocorie: ['exam', 'Rechercher une leucocorie (reflet blanc : rétinoblastome)', "leucocorie;reflet blanc;pupille blanche;retinoblastome;lueur pupillaire", "Lueur pupillaire rouge et symétrique, pas de leucocorie."],
    st_ophtalmo: ['ttt', 'Consultation ophtalmologique rapide (réfraction sous cycloplégie, fond d’œil)', "ophtalmo|ophtalmologue|ophtalmologique;cycloplegie|skiacol|atropine;fond oeil;refraction", "Rendez-vous chez l'ophtalmologue cette semaine."],
    st_amblyopie: ['com', 'Expliquer le risque d’amblyopie et l’urgence de traiter tôt', "amblyopie;oeil paresseux;perte vision|vue;traiter tot", "Donc son œil peut perdre de la vision si on attend ?"],
    st_traitement: ['com', 'Lunettes ± occlusion (cache) de l’œil sain', "lunettes;occlusion|cache|pansement oeil;correction optique", "Des lunettes et un cache sur le bon œil, d'accord."],
    st_brutal: ['interro', 'Strabisme d’apparition récente : chercher une cause neurologique (paralysie, HTIC)', "vomissements;maux tete|cephalees;double|diplopie;marche|equilibre|tombe;neurologique", "Elle tombe un peu plus, mais elle ne vomit pas et n'a pas mal à la tête."],
  },
  dx: ['esotropie|strabisme convergent;strabisme', 'strabisme', 'Strabisme convergent (ésotropie) gauche d’apparition récente, probablement accommodatif (hypermétropie)'],
  g: 'motif, debut:2, atcd_fam:2=Antécédents familiaux (hypermétropie), st_brutal:2!, st_reflet:3!, st_leucocorie:3!, st_ophtalmo:3!, st_amblyopie:2, st_traitement:2',
  voir: "Tout strabisme de l'enfant impose un <b>examen ophtalmologique</b> (réfraction sous cycloplégie, fond d'œil) : risque d'<b>amblyopie</b>, et causes graves à éliminer (<b>rétinoblastome</b> : leucocorie ; paralysie oculomotrice, HTIC).",
  pec: ["Reflets cornéens, test de l'écran, lueur pupillaire (leucocorie).", "Strabisme récent ou paralytique, signes neurologiques : imagerie cérébrale.", "Ophtalmologue : réfraction sous cycloplégie, fond d'œil.", "Traitement : correction optique totale, occlusion de l'œil sain si amblyopie, chirurgie éventuelle."],
  pieges: ["Attendre que « ça passe ».", "Oublier de chercher une leucocorie."],
  refs: "SFO : strabismes de l'enfant ; HAS : dépistage des troubles visuels chez l'enfant.",
});

C({
  id: 'sens-adenopathie-cervicale', s: 'sens', lvl: 'ecos', fmt: 'consultation', sdd: [158, 225, 150],
  short: 'Une boule dure dans le cou depuis 2 mois', title: 'Adénopathie cervicale de l’adulte fumeur : cancer des VADS',
  p: ['Jean-Luc Bonnet', 61, 'M'],
  ctx: "Vous êtes externe en ORL. M. Bonnet, 61 ans, consulte pour une « boule » dans le cou apparue il y a 2 mois. Menez la consultation.",
  a: {
    motif: "J'ai une boule dans le cou, à droite, qui grossit depuis deux mois.",
    debut: "Il y a deux mois.",
    sg_fievre: "Pas de fièvre.",
    sg_aeg: "J'ai perdu 5 kilos.",
    tabac: "Un paquet et demi par jour depuis 40 ans.",
    alcool: "Une bouteille de vin par jour, et l'apéritif.",
    sg_gorge: "J'ai mal en avalant depuis un mois, et une douleur dans l'oreille droite.",
    traitements: "Rien.",
    ex_orl: "Lésion ulcéro-bourgeonnante de l'amygdale droite, saignant au contact, indurée au toucher. Trismus modéré.",
    ex_ganglions: "Adénopathie sous-digastrique droite de 3 cm, dure, peu mobile, indolore.",
  },
  ki: {
    ac_otalgie: ['interro', 'Signes ORL : dysphagie, otalgie réflexe, dysphonie, trismus', "avaler|deglutition|dysphagie;oreille|otalgie;voix|dysphonie|enroue;ouvrir bouche|trismus|machoire", "Mal en avalant, mal à l'oreille droite, et j'ai du mal à ouvrir grand la bouche."],
    ac_examorl: ['exam', 'Examen ORL complet (cavité buccale, oropharynx, nasofibroscopie)', "examen orl|bouche|gorge|amygdale|langue;nasofibroscopie|fibroscopie|naso;palper langue|base langue;abaisse langue", "Lésion ulcéro-bourgeonnante de l'amygdale droite, saignant au contact, indurée au toucher. Trismus modéré."],
    ac_pas_biopsie: ['com', 'Pas d’exérèse ou biopsie de l’adénopathie en première intention (cytoponction possible)', "pas biopsie|exerese adenopathie|ganglion;cytoponction;ponction ganglion|adenopathie", "D'accord, on ne touche pas à la boule d'abord."],
    ac_panendo: ['para', 'Panendoscopie sous anesthésie générale avec biopsies', "panendoscopie;endoscopie anesthesie;biopsie|biopsies tumeur|amygdale|lesion", "Panendoscopie programmée avec biopsies de la lésion amygdalienne."],
    ac_tdm: ['para', 'Scanner cervico-thoracique injecté (± TEP)', "scanner cervical|cou|cervico|thoracique|thorax;tdm cervico|cervical;tep$|pet scan", "Scanner cervico-thoracique demandé."],
    ac_hpv: ['com', 'Rechercher HPV (p16) sur la biopsie, bilan dentaire, nutrition, sevrage', "hpv|p16;bilan dentaire|dents|panoramique;nutrition|denutrition;sevrage alcool|tabac|arret", "Je veux bien de l'aide pour arrêter l'alcool et le tabac."],
  },
  dx: ['cancer amygdale|oropharynx|vads;carcinome amygdale|epidermoide', 'cancer|carcinome', 'Cancer de l’amygdale droite (VADS) avec adénopathie cervicale métastatique probable, à confirmer par biopsie'],
  g: 'motif, debut, tabac:2!, alcool:2!, sg_aeg, ac_otalgie:2!, ex_ganglions:2, ac_examorl|ex_orl:3!=Examen ORL complet, ac_pas_biopsie:2, ac_panendo:3!, ac_tdm:2, ac_hpv:2, dx:2',
  voir: "Adénopathie cervicale <b>dure, fixée</b>, > 1 mois, chez un adulte <b>alcoolo-tabagique</b> : cancer des <b>VADS</b> jusqu'à preuve du contraire. On cherche la tumeur primitive (examen ORL, nasofibroscopie, <b>panendoscopie avec biopsies</b>) et on n'enlève pas l'adénopathie en première intention.",
  pec: ["Signes : otalgie réflexe, dysphagie, dysphonie, trismus, AEG.", "Examen : cavité buccale, oropharynx (palpation), nasofibroscopie, aires ganglionnaires.", "Panendoscopie avec biopsies ; scanner cervico-thoracique, TEP si besoin ; HPV/p16.", "Cytoponction de l'adénopathie possible ; pas d'adénectomie d'emblée.", "Bilan dentaire, nutrition, sevrage, RCP."],
  pieges: ["Mettre des antibiotiques et attendre.", "Faire une adénectomie avant de chercher la tumeur primitive."],
  refs: "SFORL 2012 : bilan préthérapeutique des carcinomes épidermoïdes des VADS ; INCa.",
});

C({
  id: 'interne-interp-blse', s: 'nephro', lvl: 'ecos', fmt: 'interpretation', sdd: [187, 196, 183],
  short: 'ECBU et antibiogramme d’une pyélonéphrite', title: 'Interprétation : ECBU à E. coli producteur de BLSE',
  p: ['Josiane Fabre', 66, 'F'], sp: 'Examinateur',
  ctx: "Station d'interprétation. Mme Fabre, 66 ans, diabétique, hospitalisée il y a 2 mois, est traitée depuis 48 h par ceftriaxone pour une pyélonéphrite aiguë. Elle a encore 38,8 °C. Voici le résultat de l'ECBU prélevé avant traitement. Analysez-le et adaptez la prise en charge.",
  docs: [['ECBU et antibiogramme', `<p><b>Examen direct :</b> leucocytes 10⁵/mL, hématies 10⁴/mL, bacilles à Gram négatif.</p>
  <p><b>Culture :</b> <i>Escherichia coli</i> 10⁶ UFC/mL.</p>
  <table>
    <tr><th>Antibiotique</th><th></th></tr>
    <tr><td>Amoxicilline</td><td class="ab">R</td></tr>
    <tr><td>Amoxicilline-acide clavulanique</td><td class="ab">R</td></tr>
    <tr><td>Céfotaxime / ceftriaxone</td><td class="ab">R</td></tr>
    <tr><td>Test de synergie (BLSE)</td><td class="ab">Positif</td></tr>
    <tr><td>Pipéracilline-tazobactam</td><td>S</td></tr>
    <tr><td>Ciprofloxacine / lévofloxacine</td><td class="ab">R</td></tr>
    <tr><td>Triméthoprime-sulfaméthoxazole</td><td>S</td></tr>
    <tr><td>Amikacine</td><td>S</td></tr>
    <tr><td>Imipénème / ertapénème</td><td>S</td></tr>
  </table>`]],
  a: { com_annonce: NOTE6 },
  ki: {
    bl_ecbu: ['raison', 'ECBU significatif (leucocyturie ≥ 10⁴, bactériurie ≥ 10³ pour E. coli)', "leucocyturie|leucocytes;bacteriurie|10 6|10 5;ecbu positif|significatif", NOTE6],
    bl_blse: ['raison', 'E. coli producteur de BLSE (résistant aux C3G, synergie positive)', "blse$;betalactamase spectre elargi;resistant c3g|ceftriaxone|cephalosporines;synergie", NOTE6],
    bl_echec: ['raison', 'Échec de la ceftriaxone expliqué par la résistance', "echec;resistante ceftriaxone|resistant;pas efficace|inefficace|inadapte;fievre persiste|persistante", NOTE6],
    bl_switch: ['ttt', 'Adapter : antibiotique actif, épargner les carbapénèmes si possible (cotrimoxazole, pipéracilline-tazobactam selon le contexte)', "cotrimoxazole|bactrim|sulfamethoxazole;piperacilline|tazocilline|tazobactam;adapter antibiotique|antibiogramme;relais", NOTE6],
    bl_carba: ['raison', 'Carbapénème si sepsis grave / choc ; sinon les épargner', "carbapeneme|carbapenemes|imipeneme|ertapeneme|meropeneme;epargne|epargner", NOTE6],
    bl_isolement: ['ttt', 'Précautions complémentaires contact (BMR), signalement à l’équipe d’hygiène', "isolement|precautions contact|complementaires;bmr$|bacterie multiresistante;hygiene equipe|eoh|hygieniste", NOTE6],
    bl_imagerie: ['para', 'Imagerie (uroscanner / échographie) : obstacle, abcès (fièvre persistante)', "uroscanner|scanner|echographie renale|reins|voies urinaires;abces|obstacle", NOTE6],
  },
  dx: ['blse$;pyelonephrite blse|resistante', 'multiresistante|bmr', 'Pyélonéphrite aiguë à E. coli BLSE, en échec de ceftriaxone'],
  g: 'bl_ecbu:2, bl_blse:3!, bl_echec:2!, bl_switch:3!, bl_carba:2, bl_isolement:2!, bl_imagerie:2!, dx:2',
  voir: "<i>E. coli</i> résistant aux céphalosporines de 3e génération avec test de synergie positif = <b>BLSE</b>. Ici, l'<b>échec</b> clinique s'explique : il faut <b>adapter</b> à l'antibiogramme en épargnant les carbapénèmes si l'état le permet, et mettre en place des <b>précautions contact</b>.",
  pec: ["ECBU : leucocyturie ≥ 10⁴/mL, bactériurie ≥ 10³ UFC/mL pour E. coli (10⁴ chez la femme pour les autres).", "Facteurs de risque de BLSE : antibiotiques ou hospitalisation récents, voyage, institution.", "Adapter : cotrimoxazole, fluoroquinolone si sensible, pipéracilline-tazobactam, amikacine ; carbapénème réservé aux formes graves ou sans alternative.", "Fièvre à 48-72 h : imagerie (obstacle, abcès).", "Précautions complémentaires contact, signalement à l'équipe d'hygiène."],
  pieges: ["Poursuivre la ceftriaxone.", "Prescrire d'emblée un carbapénème sans gravité ni nécessité.", "Oublier l'imagerie devant une fièvre persistante."],
  refs: "SPILF 2015 (actualisée 2018) : infections urinaires communautaires ; HCSP 2019 : BHRe/BMR.",
});
