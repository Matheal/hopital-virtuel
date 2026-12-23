// Lot 4 : psychiatrie, palliatif, gériatrie, audition, hématologie, allaitement, tuberculose, thyroïde, imagerie, acné, sommeil, traumatisme.
const NOTE4 = '(L’examinateur prend note.)';

C({
  id: 'psy-anorexie', s: 'psy', lvl: 'ecos', fmt: 'consultation', sdd: [132, 30, 133, 113],
  short: 'Sa mère trouve qu’elle a beaucoup maigri', title: 'Anorexie mentale de l’adolescente : critères de gravité',
  p: ['Chloé Vasseur', 16, 'F'], sp: 'Mère',
  ctx: "Vous êtes interne en pédiatrie. Chloé, 16 ans, est amenée par sa mère qui s'inquiète : elle a beaucoup maigri depuis 6 mois. Chloé dit que « tout va bien ». Menez la consultation.",
  a: {
    motif: "(La mère) Elle ne mange presque plus et elle a fondu. (Chloé) Je vais très bien, c'est elle qui exagère.",
    debut: "Ça a commencé il y a 6 mois, après une remarque au sport sur son poids.",
    gyneco_ddr: "Je n'ai plus mes règles depuis 4 mois.",
    sg_malaise: "J'ai la tête qui tourne quand je me lève vite. Une fois j'ai failli tomber.",
    traitements: "Rien.",
    mode_vie: "Je suis en première, j'ai 17 de moyenne. Je fais du sport tous les jours, une heure de course.",
    ex_constantes: "Poids 38 kg, taille 1,63 m (IMC 14,3). FC 42/min, PA 85/50 mmHg, T 35,8 °C.",
    ex_examen: "Maigreur, lanugo, acrocyanose, peau sèche. Pas d'œdème.",
    bs_ecg: "Bradycardie sinusale à 42/min, QT normal.",
    bio_iono: "K 2,9 mmol/L, phosphore 0,7 mmol/L, glycémie 0,62 g/L.",
  },
  ki: {
    kn_seule: ['com', 'Proposer un temps d’entretien seule avec l’adolescente', "seule;seules;laisser seul|seule|seules|moment;seul a seul;sans maman|mere;parler toi|vous seule;maman sortir|attendre", "(La mère sort.) … Je ne veux pas grossir, c'est tout. Je me trouve encore grosse."],
    kn_peur: ['interro', 'Peur de grossir, perception du corps', "peur grossir|prendre;grossir;trouves|trouvez grosse|corps;image corps;miroir", "J'ai peur de grossir. Je me trouve trop grosse au niveau du ventre."],
    kn_restriction: ['interro', 'Restriction alimentaire, vomissements, laxatifs, hyperactivité', "mangez|manges|manger quoi|combien|journee;vomi|vomir|vomis|vomissements;laxatif|laxatifs;sport combien|beaucoup;compter calories|calories", "Je mange une pomme le midi, des légumes le soir. Je ne me fais pas vomir. Je cours tous les jours."],
    kn_imc: ['raison', 'Calculer l’IMC et le situer (< 14 = critère d’hospitalisation)', "imc$;indice masse|corporelle;14|courbe corpulence", "IMC 14,3 kg/m², très en dessous de la normale."],
    kn_gravite: ['raison', 'Critères d’hospitalisation (FC < 40-50, hypotension, hypokaliémie, hypoglycémie, malaise)', "criteres gravite hospitalis;critere|criteres gravite|hospitalis;hospitalisation criteres;gravite signes", "Bradycardie à 42, hypotension, hypokaliémie, hypoglycémie, malaises : plusieurs critères d'hospitalisation."],
    kn_renutrition: ['ttt', 'Renutrition progressive (risque de syndrome de renutrition : phosphore)', "renutrition|renutrir;syndrome renutrition;progressive|progressivement;phosphore;nutrition", "Renutrition progressive avec surveillance du phosphore prévue."],
    kn_equipe: ['ttt', 'Prise en charge pluridisciplinaire (pédiatre, psychiatre, diététicien), contrat de soins', "pluridisciplinaire;psychiatre|pedopsychiatre|psychologue;dieteticien|dieteticienne;contrat;equipe", "(Chloé pleure.) Je ne veux pas être enfermée…"],
  },
  dx: ['anorexie mentale;anorexie', 'trouble conduite|conduites alimentaire|alimentaires;tca$', 'Anorexie mentale restrictive avec critères de gravité (hospitalisation)'],
  g: 'motif, debut, kn_seule:2!, kn_peur:2, kn_restriction:2, gyneco_ddr:2=Aménorrhée, sg_malaise, ex_constantes:2!, kn_imc:2!, ex_examen, bs_ecg:2, bio_iono:2!, kn_gravite:3!, tt_hospit:2!=Hospitalisation, kn_renutrition:2, kn_equipe:2, dx:2',
  voir: "Restriction, peur de grossir, perception déformée du corps, aménorrhée : <b>anorexie mentale</b>. On cherche les <b>critères de gravité</b> : IMC < 14, FC < 40-50/min, hypotension, hypothermie, hypokaliémie, hypoglycémie, malaises → <b>hospitalisation</b>.",
  pec: ["Entretien avec l'adolescente seule puis avec les parents.", "Mesures : poids, taille, IMC sur la courbe, FC, PA, température.", "Bilan : ionogramme (K, phosphore), glycémie, ECG.", "Hospitalisation si critère somatique ou psychiatrique (risque suicidaire).", "Renutrition progressive (syndrome de renutrition inappropriée), contrat de soins, équipe pluridisciplinaire, thérapie familiale."],
  pieges: ["Se laisser rassurer par « je vais très bien ».", "Renourrir trop vite."],
  refs: "HAS 2010 : anorexie mentale, prise en charge.",
});

C({
  id: 'psy-postpartum', s: 'psy', lvl: 'ecos', fmt: 'clinique', sdd: [137, 122, 124],
  short: 'Dix jours après l’accouchement, elle ne dort plus et dit des choses étranges', title: 'Psychose puerpérale',
  p: ['Laura Ménard', 29, 'F'], sp: 'Conjoint',
  ctx: "Vous êtes interne aux urgences. Mme Ménard, 29 ans, a accouché il y a 10 jours de son premier enfant. Son conjoint l'amène : depuis 2 jours, elle ne dort plus, parle beaucoup et dit des choses étranges sur le bébé. Le bébé est avec la grand-mère. Prenez-la en charge.",
  a: {
    motif: "(Le conjoint) Elle ne dort plus depuis deux jours, elle dit que le bébé n'est pas le nôtre, qu'on l'a échangé.",
    debut: "Ça a commencé d'un coup il y a deux jours.",
    sg_sommeil: "(Le conjoint) Elle ne dort plus du tout, elle tourne dans l'appartement la nuit.",
    atcd_med: "(Le conjoint) Rien. Sa mère a eu un trouble bipolaire.",
    traitements: "Rien.",
    drogues: "Non, rien.",
    sg_fievre: "Non, pas de fièvre.",
    ex_constantes: "T 37,1 °C, PA 125/80 mmHg, FC 98/min.",
    ex_neuro: "Agitée, désorientée par moments dans le temps, pas de déficit, pas de raideur de nuque.",
  },
  ki: {
    kp_delire: ['interro', 'Explorer le délire (thème : l’enfant, hallucinations)', "bebe|enfant pensez|croyez;echange|echanger;voix|entendez;hallucin;voyez choses", "(Elle chuchote.) Ce n'est pas mon bébé… On me l'a pris. J'entends des voix qui me disent de faire attention."],
    kp_danger: ['interro', 'Évaluer le risque pour l’enfant et le risque suicidaire', "mal bebe|enfant;danger bebe|enfant;suicid;mourir;tuer", "(Elle se tait, puis :) … Il faudrait peut-être qu'il disparaisse, ce bébé-là."],
    kp_organique: ['para', 'Éliminer une cause organique (glycémie, iono, calcémie, TSH, NFS, CRP)', "cause organique|somatique;bilan biologique|sanguin;calcemie;tsh$|thyroide;infection;eliminer organique", "Bilan biologique normal (glycémie, ionogramme, calcémie, TSH, NFS, CRP)."],
    kp_hospit: ['ttt', 'Hospitalisation en urgence (unité mère-enfant secondairement), sans consentement si refus', "hospitalis;unite mere enfant|bebe;urgence psychiatrique;sdt$|tiers;sans consentement|accord", "(Le conjoint) D'accord… Je signerai s'il le faut."],
    kp_separer: ['com', 'Ne pas la laisser seule avec le bébé', "seule bebe|enfant;pas seule;separer|eloigner|confier bebe;surveillance bebe;grand mere garder", "(Le conjoint) Le bébé reste chez ma mère pour l'instant."],
    kp_atc: ['ttt', 'Traitement antipsychotique (± thymorégulateur), adapté à l’allaitement', "antipsychotique|neuroleptique;olanzapine|risperidone|haloperidol|loxapine;thymoregulateur|lithium", "Traitement débuté en psychiatrie."],
  },
  dx: ['psychose puerperale;episode psychotique post partum', 'psychose|post partum', 'Psychose puerpérale (épisode psychotique aigu du post-partum, terrain familial bipolaire)'],
  g: 'motif, debut, sg_sommeil, atcd_med:2=Antécédents familiaux (bipolarité), kp_delire:2!, kp_danger:3!, ex_neuro:2=Examen (confusion, méningé), ex_constantes, kp_organique:2!, kp_separer:3!, kp_hospit:3!, kp_atc:2, dx:2',
  voir: "Début <b>brutal</b> dans le mois après l'accouchement, insomnie, délire centré sur l'enfant, fluctuations : <b>psychose puerpérale</b>, une <b>urgence psychiatrique</b> (risque de suicide et d'infanticide). Souvent la première manifestation d'un <b>trouble bipolaire</b>.",
  pec: ["Éliminer une cause organique (infection, thyroïde, hypoglycémie, thrombose veineuse cérébrale si céphalées).", "Évaluer le risque suicidaire et le risque pour l'enfant ; ne pas la laisser seule avec lui.", "Hospitalisation en urgence (sans consentement si besoin), idéalement en unité mère-enfant.", "Antipsychotique, thymorégulateur ; suivi au long cours (risque de récidive lors des grossesses suivantes)."],
  pieges: ["La confondre avec un « baby blues » (J3-J5, bénin, transitoire).", "Laisser le bébé avec elle."],
  refs: "Collège de psychiatrie : troubles psychiques de la grossesse et du post-partum ; HAS.",
});

C({
  id: 'interne-palliatif', s: 'interne', lvl: 'ecos', fmt: 'annonce', sdd: [343, 337, 260, 328],
  short: 'Il ne veut plus de chimiothérapie', title: 'Refus de traitement en situation palliative',
  p: ['Daniel Picard', 71, 'M'], look: { pain: 0.4 },
  ctx: "Vous êtes interne en oncologie. M. Picard, 71 ans, a un cancer du pancréas métastatique. Après deux lignes de chimiothérapie, le scanner montre une progression. L'équipe pouvait proposer une 3e ligne, mais il vous dit qu'il ne veut plus de chimiothérapie. Menez l'entretien.",
  a: {
    motif: "Je ne veux plus de chimio, docteur. Je suis épuisé. Je veux profiter du temps qu'il me reste.",
    sg_aeg: "J'ai perdu 12 kilos, je dors la moitié de la journée.",
    intensite: "J'ai mal au ventre et dans le dos, 6 sur 10, surtout la nuit.",
    traitements: "Du paracétamol et du tramadol, ça ne suffit plus.",
    mode_vie: "Je vis avec ma femme, nos deux filles viennent souvent.",
    com_questions: "Est-ce que vous allez m'abandonner si j'arrête ?",
  },
  ki: {
    kr_raisons: ['com', 'Explorer les raisons et les attentes du patient', "pourquoi;raisons|raison;qu attendez|important vous;ce compte|compte pour;souhaitez|souhaits;priorite|priorites", "Je veux être chez moi, avec ma femme, pas à l'hôpital tous les 15 jours avec des nausées."],
    kr_info: ['com', 'Donner une information loyale (progression, bénéfices limités d’une 3e ligne)', "progression|progresse;benefice|benefices limite|faible;chimio peu|efficacite;honnete|franchement", "Je m'en doutais. Merci de me le dire franchement."],
    kr_respect: ['com', 'Respecter le refus (droit du patient), vérifier qu’il est éclairé', "respecte|respecter|respectons decision|choix;droit refuser;votre choix|decision;changer avis", "Merci. C'est mon choix."],
    kr_pas_abandon: ['com', 'Assurer la continuité des soins (pas d’abandon)', "abandon|abandonner;continuer suivre|soigner;toujours la|present|presents;pas laisser;accompagner", "Ça me soulage d'entendre ça."],
    kr_douleur: ['ttt', 'Traiter la douleur (morphinique de palier 3, interdoses, laxatif)', "morphine|oxycodone|morphinique|palier 3|opioide|opioides;interdose|interdoses;laxatif", "Si je peux dormir sans avoir mal, ce sera déjà ça."],
    kr_palliatif: ['ttt', 'Proposer l’équipe de soins palliatifs, HAD', "soins palliatifs;palliatif|palliative;had$;hospitalisation domicile;equipe mobile", "Être soigné à la maison, oui, c'est ce que je veux."],
    kr_da: ['com', 'Directives anticipées et personne de confiance', "directives anticipees;directives;personne confiance;volontes;reanimation souhaitez", "Ma femme sera ma personne de confiance. Je veux bien écrire ce que je ne veux pas."],
  },
  dx: null,
  g: 'motif, kr_raisons:3!, kr_info:2, kr_respect:3!, kr_pas_abandon:2!, intensite:2=Évaluer la douleur, sg_aeg, kr_douleur|tt_morphine:2!=Traiter la douleur (palier 3, interdoses, laxatif), kr_palliatif:2!, kr_da:2, com_empathie:2, com_questions',
  voir: "Un patient a le <b>droit de refuser</b> un traitement (loi Kouchner 2002, Leonetti 2005, Claeys-Leonetti 2016) après une information loyale. Le refus d'un traitement n'est <b>pas un refus de soins</b> : on poursuit la prise en charge, centrée sur le confort (<b>soins palliatifs</b>).",
  pec: ["Explorer les raisons du refus, les attentes, les craintes.", "Information loyale : progression, bénéfice limité de la 3e ligne.", "Respect du refus, noté dans le dossier ; possibilité de changer d'avis.", "Douleur : passage au palier 3 (morphine), interdoses, laxatif systématique.", "Soins palliatifs (équipe mobile, HAD), directives anticipées, personne de confiance, soutien des proches."],
  pieges: ["Insister pour convaincre ou culpabiliser.", "Arrêter le suivi après le refus.", "Oublier le laxatif avec la morphine."],
  refs: "Loi n° 2016-87 (Claeys-Leonetti) ; HAS 2016 : directives anticipées ; SFAP.",
});

C({
  id: 'medgen-geriatrie', s: 'medgen', lvl: 'ecos', fmt: 'consultation', sdd: [266, 267, 295, 31, 355],
  short: 'Elle prend 11 médicaments et vient de tomber', title: 'Consultation gériatrique : chute et polymédication',
  p: ['Jeanne Masson', 86, 'F'], sp: 'Fille',
  ctx: "Vous êtes interne en gériatrie (consultation). Mme Masson, 86 ans, est vue après une chute à domicile la semaine dernière (pas de fracture). Sa fille l'accompagne avec l'ordonnance. Faites le point.",
  docs: [['Ordonnance en cours', `<ul>
    <li>Ramipril 5 mg, amlodipine 10 mg, furosémide 40 mg</li>
    <li>Bromazépam 6 mg le soir (depuis 15 ans)</li>
    <li>Zopiclone 7,5 mg au coucher</li>
    <li>Oxybutynine 5 mg x 2 (fuites urinaires)</li>
    <li>Oméprazole 20 mg (depuis 6 ans, sans indication retrouvée)</li>
    <li>Paracétamol 1 g x 3, tramadol 50 mg si besoin</li>
    <li>Metformine 1000 mg x 2</li>
    <li>Atorvastatine 40 mg</li>
  </ul><p class="small">Dernier bilan : DFG 34 mL/min, HbA1c 6,1 %.</p>`]],
  a: {
    motif: "(La fille) Elle est tombée la nuit en allant aux toilettes. On a eu peur.",
    debut: "Mardi dernier, la nuit, en se levant.",
    sg_malaise: "Non, je ne crois pas avoir perdu connaissance. J'avais la tête qui tournait en me levant.",
    deja: "(La fille) C'est la troisième chute cette année.",
    sg_cognitif: "(La fille) Elle oublie un peu plus les choses depuis un an.",
    mode_vie: "Je vis seule dans ma maison, à étage. Une aide-ménagère vient deux fois par semaine.",
    ex_constantes: "PA couchée 142/80, debout à 3 min 112/68 mmHg. FC 72/min. Poids 52 kg.",
    ex_examen: "Test « up and go » à 22 secondes, appui unipodal impossible.",
  },
  ki: {
    kg_nbchutes: ['interro', 'Nombre de chutes', "tombee|tombe|chute|chutes combien|fois|deja|autres;combien chutes", "(La fille) C'est la troisième chute cette année."],
    kg_ordo: ['raison', 'Revue de l’ordonnance (médicaments inappropriés, critères STOPP)', "ordonnance revoir|relire|reviser|analyser;revue ordonnance|medicaments;stopp|start;polymedication;iatrogen|iatrogenie;inappropries", "Onze médicaments, dont plusieurs à risque chez elle."],
    kg_bzd: ['ttt', 'Arrêt progressif des hypnotiques/benzodiazépines', "bromazepam|lexomil|zopiclone|imovane|benzodiazepine|benzodiazepines|hypnotique|somnifere|somniferes diminuer|arreter|arret|sevrer|progressivement;diminuer progressivement;sevrage benzodiazepines|progressif", "(La fille) Elle va avoir du mal à dormir, mais si ça la fait tomber…"],
    kg_anticho: ['ttt', 'Arrêter l’anticholinergique (oxybutynine : confusion, chutes)', "oxybutynine|ditropan|anticholinergique|anticholinergiques", "D'accord pour l'arrêter, on cherchera une autre solution pour les fuites."],
    kg_hypota: ['raison', 'Hypotension orthostatique : réduire les antihypertenseurs / diurétique', "hypotension orthostatique;orthostatique;antihypertenseur|antihypertenseurs|diuretique|furosemide|amlodipine diminuer|reduire|arreter|baisser;baisser traitement|tension", "La tension baisse de 30 mmHg debout : on allège le traitement."],
    kg_rein: ['raison', 'Adapter à la fonction rénale (metformine à réduire, DFG 34)', "dfg|clairance|fonction renale;rein|reins adapter;metformine diminuer|reduire|dose|dfg|arreter", "Metformine à réduire (DFG < 45), HbA1c déjà basse pour son âge."],
    kg_ipp: ['ttt', 'Arrêter l’IPP sans indication', "ipp|omeprazole|mopral arreter|arret|stopper|indication|inutile", "Il n'y avait pas de raison de le prendre depuis 6 ans ? D'accord."],
    kg_autonomie: ['interro', 'Évaluer l’autonomie (ADL/IADL), l’environnement, les aides', "autonomie;toilette|habiller|courses|repas seule;adl|iadl|katz|lawton;aides domicile|aide;escalier|escaliers|tapis|maison", "Elle se lave et s'habille seule, mais ne fait plus les courses. Elle dort à l'étage."],
    kg_prevention: ['ttt', 'Prévention des chutes (kiné, téléalarme, aménagement, vitamine D)', "kine|kinesitherapie|reeducation marche|equilibre;teleassistance|telealarme|bouton appel;amenagement|amenager;vitamine d;lumiere nuit|veilleuse;chaise percee", "(La fille) On va installer une veilleuse et la téléalarme."],
  },
  dx: null,
  g: 'motif, deja|kg_nbchutes:2=Chutes répétées, sg_malaise, ex_constantes:2!=Recherche d’hypotension orthostatique, ex_examen:2=Tests d’équilibre, sg_cognitif, kg_ordo:3!, kg_bzd:3!, kg_anticho:2!, kg_hypota:2!, kg_rein:2, kg_ipp:2, kg_autonomie:2, kg_prevention|tt_kine:2=Prévention des chutes (kiné, téléalarme, aménagement)',
  voir: "Chez la personne âgée qui tombe, la <b>iatrogénie</b> est la première cause à chercher. Ici : deux hypnotiques, un anticholinergique, trois antihypertenseurs avec <b>hypotension orthostatique</b>, metformine non adaptée au DFG, IPP sans indication.",
  pec: ["Chute : circonstances, nombre, conséquences (temps passé au sol), facteurs de risque.", "Examen : hypotension orthostatique, tests de marche et d'équilibre, cognition.", "Revue d'ordonnance : déprescrire (benzodiazépines progressivement, anticholinergiques, IPP inutile), adapter au DFG, alléger les antihypertenseurs.", "Autonomie, aides, aménagement du domicile, téléalarme, kinésithérapie, vitamine D.", "Réévaluer à distance."],
  pieges: ["Ajouter un médicament au lieu d'en retirer.", "Arrêter brutalement une benzodiazépine ancienne (sevrage)."],
  refs: "HAS 2009 : prévention des chutes ; HAS 2014 : prise en charge médicamenteuse en situation de polypathologie ; critères STOPP/START v3.",
});

C({
  id: 'sens-surdite-brusque', s: 'sens', lvl: 'ecos', fmt: 'interpretation', sdd: [184, 140, 251],
  short: 'Audiogramme d’un homme devenu sourd d’une oreille au réveil', title: 'Interprétation : surdité de perception brusque',
  p: ['Stéphane Leroux', 48, 'M'], sp: 'Examinateur',
  ctx: "Station d'interprétation. M. Leroux, 48 ans, s'est réveillé hier avec l'oreille droite « bouchée » et un acouphène. Pas d'otalgie, pas de traumatisme. L'otoscopie est normale. Voici son audiogramme tonal. Analysez-le, concluez et proposez la conduite à tenir.",
  docs: [['Audiogramme tonal (seuils en dB HL)', `<table>
    <tr><th>Fréquence</th><th>250</th><th>500</th><th>1000</th><th>2000</th><th>4000</th></tr>
    <tr><td>OD voie aérienne</td><td class="ab">55</td><td class="ab">60</td><td class="ab">65</td><td class="ab">70</td><td class="ab">75</td></tr>
    <tr><td>OD voie osseuse</td><td class="ab">55</td><td class="ab">60</td><td class="ab">65</td><td class="ab">70</td><td class="ab">75</td></tr>
    <tr><td>OG voie aérienne</td><td>10</td><td>10</td><td>15</td><td>15</td><td>20</td></tr>
    <tr><td>OG voie osseuse</td><td>10</td><td>10</td><td>15</td><td>15</td><td>20</td></tr>
  </table><p class="small">Weber latéralisé à gauche. Tympanogramme normal des deux côtés.</p>`]],
  a: { com_annonce: NOTE4 },
  ki: {
    sb_droite: ['raison', 'Surdité droite, oreille gauche normale', "droite|droit sourde|surdite|atteinte;oreille droite;gauche normale|normal", NOTE4],
    sb_percep: ['raison', 'Surdité de perception (voies aérienne et osseuse superposées, pas de Rinne audiométrique)', "perception|neurosensorielle;superpos|confondues|identiques|meme;pas rinne;cochleaire", NOTE4],
    sb_weber: ['raison', 'Weber latéralisé du côté sain (confirme la perception)', "weber", NOTE4],
    sb_moyenne: ['raison', 'Surdité moyenne à sévère (~ 65 dB), prédominant sur les aigus', "moyenne|severe|importante;65|60|70 db|decibels;aigus|aigues", NOTE4],
    sb_urgence: ['raison', 'Surdité brusque = urgence (avis ORL rapide)', "urgence|urgent;brusque|brutale;orl rapidement|urgence|consulter|avis;avis orl", NOTE4],
    sb_cortico: ['ttt', 'Corticothérapie (générale ou intratympanique)', "cortico|corticoide|corticoides|corticotherapie|prednisolone|prednisone|solupred|methylprednisolone|intratympanique", NOTE4],
    sb_irm: ['para', 'IRM des conduits auditifs internes (neurinome)', "irm$|irm conduits|cai|angle;neurinome|schwannome;conduits auditifs", NOTE4],
  },
  dx: ['surdite brusque|brutale perception;surdite perception brusque|brutale', 'surdite perception;surdite brusque', 'Surdité de perception brusque droite, moyenne à sévère'],
  g: 'sb_droite:2, sb_percep:3!, sb_weber:2, sb_moyenne:2, sb_urgence:3!, sb_cortico:2!, sb_irm:2!, dx:3',
  voir: "Voies aérienne et osseuse <b>abaissées de la même façon</b> (pas d'écart, pas de « Rinne audiométrique ») = <b>surdité de perception</b>. Brutale et unilatérale, sans cause évidente : <b>surdité brusque</b>, urgence ORL.",
  pec: ["Lecture : oreille par oreille, voie aérienne vs osseuse (écart = transmission ; superposées = perception ; les deux = mixte), degré, fréquences.", "Weber : latéralisé du côté sain dans une perception, du côté atteint dans une transmission.", "Surdité brusque : corticothérapie précoce (générale ou intratympanique).", "IRM des conduits auditifs internes à la recherche d'un schwannome vestibulaire ; audiogramme de contrôle."],
  pieges: ["Prendre la surdité pour un bouchon et ne pas faire d'audiogramme.", "Oublier l'IRM."],
  refs: "SFORL 2017 : surdité brusque ; Collège d'ORL : altération de la fonction auditive.",
});

C({
  id: 'interne-interp-llc', s: 'interne', lvl: 'ecos', fmt: 'interpretation', sdd: [220, 222, 216, 58],
  short: 'Hémogramme d’un homme de 70 ans en bonne santé', title: 'Interprétation : hyperlymphocytose chronique (leucémie lymphoïde chronique)',
  p: ['Henri Gauthier', 70, 'M'], sp: 'Examinateur',
  ctx: "Station d'interprétation. M. Gauthier, 70 ans, en bonne santé, a eu un hémogramme dans un bilan systématique. Il ne se plaint de rien. L'examen trouve de petites adénopathies cervicales et axillaires indolores, pas de splénomégalie. Analysez le bilan, concluez et proposez la conduite à tenir.",
  docs: [['Hémogramme et frottis', `<table>
    <tr><th>Paramètre</th><th></th><th>Normes</th></tr>
    <tr><td>Leucocytes</td><td class="ab">28 G/L</td><td>4 – 10</td></tr>
    <tr><td>Lymphocytes</td><td class="ab">23 G/L</td><td>1 – 4</td></tr>
    <tr><td>PNN</td><td>4,2 G/L</td><td>1,5 – 7</td></tr>
    <tr><td>Hémoglobine</td><td>13,9 g/dL</td><td>13 – 17</td></tr>
    <tr><td>Plaquettes</td><td>210 G/L</td><td>150 – 400</td></tr>
  </table><p><b>Frottis :</b> petits lymphocytes matures d'aspect monomorphe, nombreuses ombres de Gumprecht. Hémogramme d'il y a 1 an : lymphocytes 15 G/L.</p>`]],
  a: { com_annonce: NOTE4 },
  ki: {
    hl_lympho: ['raison', 'Hyperlymphocytose isolée (> 4 G/L), chronique', "hyperlymphocytose;lymphocytes eleves|augmentes|23;lymphocytose;chronique|persistante|an", NOTE4],
    hl_frottis: ['raison', 'Frottis : petits lymphocytes matures, ombres de Gumprecht', "gumprecht;ombres;petits lymphocytes|matures;frottis", NOTE4],
    hl_reste: ['raison', 'Pas d’anémie ni de thrombopénie', "pas anemie|thrombopenie;hemoglobine|plaquettes normale|normales|normal;autres lignees", NOTE4],
    hl_immuno: ['para', 'Immunophénotypage des lymphocytes sanguins (score de Matutes)', "immunophenotypage;cytometrie flux|flux;matutes;phenotypage", NOTE4],
    hl_binet: ['raison', 'Classification de Binet (stade A : < 3 aires, pas d’anémie ni thrombopénie)', "binet;stade a$;stade|classification", NOTE4],
    hl_surv: ['ttt', 'Stade A sans symptôme : abstention thérapeutique et surveillance', "abstention|pas traitement|surveillance|surveiller;traiter pas;simple surveillance|suivi", NOTE4],
    hl_infect: ['com', 'Prévention des infections (vaccins grippe, pneumocoque, Covid), pas de vaccin vivant', "vaccin|vaccins|vaccination;grippe|pneumocoque|covid;infection|infections risque|prevenir", NOTE4],
  },
  fx: {
    tt_atb: { pen: 0.5, why: "Pas d'antibiotique sans infection." },
  },
  dx: ['leucemie lymphoide chronique;llc$', 'syndrome lymphoproliferatif', 'Leucémie lymphoïde chronique, stade A de Binet (à confirmer par immunophénotypage)'],
  g: 'hl_lympho:3!, hl_reste:2, hl_frottis:2, hl_immuno:3!, hl_binet:2!, hl_surv:2!, hl_infect:2, dx:3',
  voir: "Hyperlymphocytose chronique de l'adulte de plus de 50 ans, petits lymphocytes matures et ombres de Gumprecht : <b>LLC</b> jusqu'à preuve du contraire. Le diagnostic repose sur l'<b>immunophénotypage</b> (score de Matutes ≥ 4) ; le myélogramme est inutile.",
  pec: ["Lymphocytose > 4 G/L : contrôler, puis frottis.", "Chez l'adulte : immunophénotypage (CD5+, CD23+, faible expression des Ig de surface, score de Matutes).", "Stade de Binet (A, B, C) selon les aires ganglionnaires et l'anémie/thrombopénie.", "Stade A asymptomatique : abstention et surveillance clinique et biologique.", "Vaccinations (grippe, pneumocoque), surveillance des infections et des cytopénies auto-immunes."],
  pieges: ["Demander un myélogramme pour le diagnostic.", "Traiter un stade A asymptomatique."],
  refs: "HAS 2011 : ALD leucémie lymphoïde chronique ; iwCLL 2018.",
});

C({
  id: 'pedia-allaitement', s: 'pedia', lvl: 'debutant', fmt: 'education', sdd: [273, 11, 296],
  short: 'Elle a mal en allaitant et son bébé régurgite', title: 'Allaitement difficile (crevasses) et régurgitations physiologiques',
  p: ['Sofia', 0, 'F', '10 jours'], sp: 'Mère',
  ctx: "Vous êtes interne en PMI. Sofia, 10 jours, née à terme, est amenée par sa mère qui l'allaite. La mère a très mal aux mamelons et s'inquiète car Sofia « recrache souvent du lait ». La prise de poids est bonne (3,4 kg, poids de naissance 3,25 kg). Conseillez-la.",
  a: {
    motif: "J'ai horriblement mal quand elle tète, et elle recrache du lait après chaque tétée. Je pense arrêter.",
    ped_alimentation: "Elle tète 10 fois par jour, parfois une heure. J'ai les bouts de seins qui saignent.",
    ped_couches: "6 à 7 couches mouillées par jour, des selles jaunes.",
    ped_comportement: "Elle est sereine entre les tétées, elle ne pleure pas après avoir recraché.",
    sg_fievre: "Non, pas de fièvre, ni pour elle ni pour moi.",
    ex_seins: "Crevasses des deux mamelons, pas de zone rouge ni de masse, pas de fièvre.",
    com_questions: "Est-ce que mon lait est assez nourrissant ?",
  },
  ki: {
    al_observer: ['exam', 'Observer une tétée (position, prise du sein)', "observer|regarder|voir tetee|teter;montrer tetee|teter|allaiter;position bebe|tetee", "Le bébé est de côté, tête tournée, la bouche ne prend que le mamelon, lèvres rentrées."],
    al_position: ['com', 'Corriger la position : ventre contre ventre, bouche grande ouverte, aréole en bouche', "ventre contre ventre;bouche grande|ouverte;areole;levres retroussees|eversees;menton contre sein;nez dégagé;position corriger|changer|ameliorer", "(Elle réessaie.) Oh… ça fait beaucoup moins mal comme ça."],
    al_creme: ['ttt', 'Soins des crevasses (lait maternel, lanoline), alterner les positions', "lanoline|creme;lait maternel mamelon|appliquer;soin|soins crevasses|mamelons;alterner positions", "Je mettrai un peu de lait et de la lanoline."],
    al_rassurer: ['com', 'Rassurer sur la croissance et le lait (prise de poids, couches)', "poids bon|bien|reprend;couches mouillees|suffisant;lait suffisant|nourrissant;grossit bien", "Ah, elle a déjà repris son poids de naissance ? Tant mieux."],
    al_regurg: ['com', 'Régurgitations physiologiques (bébé qui grossit, sans pleurs) : pas de traitement', "regurg|regurgitations normal|normales|physiologiques|frequentes;pas grave|traitement;sphincter immature|immaturite", "Donc ce n'est pas un reflux à traiter ?"],
    al_alerte: ['com', 'Signes d’alerte (vomissements en jet, verts, sang, mauvaise prise de poids, fièvre)', "jet|bilieux|vert|verts|sang;signes alerte|alarme|consulter;perte poids|maigrit;fievre sein|mastite", "D'accord, si ça devient vert ou en jet, je reviens."],
    al_aide: ['ttt', 'Orienter vers une consultante en lactation / sage-femme, suivi', "lactation;consultante;sage femme;association|leche;revoir|suivi", "Une sage-femme peut passer à la maison ? Super."],
  },
  dx: null,
  g: 'motif, ped_alimentation:2, ped_couches:2=Couches (hydratation), ped_comportement, ex_seins:2=Examen des seins (mastite, abcès), al_observer:3!, al_position:3!, al_creme, al_rassurer:2, al_regurg:2!, al_alerte:2, al_aide',
  voir: "La douleur d'allaitement vient presque toujours d'une <b>mauvaise prise du sein</b> : on <b>observe une tétée</b> et on corrige la position. Les <b>régurgitations</b> d'un bébé qui grossit bien et ne pleure pas sont <b>physiologiques</b>.",
  pec: ["Observer une tétée : position ventre contre ventre, bouche grande ouverte, aréole en bouche, lèvres retroussées.", "Crevasses : correction de la position, lait maternel ou lanoline.", "Allaitement efficace : prise de poids (poids de naissance repris à J10-J15), 6 couches mouillées par jour.", "Régurgitations : rassurer, pas de traitement ni d'épaississement si le bébé va bien ; consulter si vomissements bilieux, en jet, sang, cassure de poids.", "Soutien : sage-femme, consultante en lactation, associations."],
  pieges: ["Conseiller d'arrêter l'allaitement ou de compléter au biberon d'emblée.", "Traiter des régurgitations simples par un IPP."],
  refs: "HAS 2006 : allaitement maternel ; SFP / GFHGNP 2022 : RGO du nourrisson.",
});

C({
  id: 'medgen-contage-tb', s: 'medgen', lvl: 'debutant', fmt: 'consultation', sdd: [301, 291, 315],
  short: 'Son collègue de bureau a la tuberculose', title: 'Dépistage après un contage tuberculeux',
  p: ['Romain Chevalier', 35, 'M'],
  ctx: "Vous êtes externe au centre de lutte antituberculeuse (CLAT). M. Chevalier, 35 ans, partage le bureau d'un collègue chez qui une tuberculose pulmonaire bacillifère a été diagnostiquée il y a une semaine. Il vient pour le dépistage.",
  a: {
    motif: "Mon collègue a la tuberculose, on m'a dit de venir me faire dépister.",
    voyage_contage: "On partage le même bureau, 8 heures par jour depuis 6 mois.",
    sg_toux: "Non, je ne tousse pas.",
    sg_fievre: "Pas de fièvre.",
    sg_aeg: "Pas d'amaigrissement, pas de sueurs la nuit.",
    atcd_med: "Rien. Pas de VIH, pas de diabète.",
    traitements: "Rien.",
    vaccins: "J'ai eu le BCG enfant.",
    img_rx_thorax: "Radiographie thoracique normale.",
  },
  ki: {
    tb_exposition: ['interro', 'Évaluer l’exposition (proximité, durée, confinement)', "proximite|proche;combien temps|heures;meme bureau|piece;contact;exposition", "Même bureau, fenêtre fermée l'hiver, 8 heures par jour."],
    tb_igra: ['para', 'Test IGRA (Quantiféron) ou IDR, à 8 semaines du dernier contact', "igra|quantiferon|interferon;idr$|intradermo|tubertest;test tuberculose|tuberculine", "Test IGRA prévu à 8 semaines du dernier contact."],
    tb_8sem: ['com', 'Expliquer le délai de 8 semaines (fenêtre de séroconversion)', "8 semaines|huit semaines;2 mois|deux mois;delai;refaire", "Pourquoi attendre 8 semaines ?"],
    tb_itl: ['com', 'Infection latente : traitement préventif si le test est positif', "infection latente;itl$;traitement preventif|prophylactique;rifampicine|isoniazide;latente", "Donc même sans être malade, je serais traité si le test est positif ?"],
    tb_contagieux: ['com', 'Expliquer qu’il n’est pas contagieux (infection latente non contagieuse)', "pas contagieux|transmettre;contagieux pas;latente pas contagieuse;famille risque|contaminer", "Ouf, je n'ai pas de risque pour ma femme et mes enfants."],
    tb_signes: ['com', 'Signes devant faire consulter (toux > 3 semaines, fièvre, sueurs, amaigrissement)', "toux|tousse 3 semaines|persistante|durable;sueurs nocturnes|nuit;amaigrissement|maigrir;signes consulter|alerte", "D'accord, si je tousse plus de 3 semaines, je reviens."],
  },
  dx: null,
  g: 'motif, tb_exposition:2!, sg_toux:2!=Toux, sg_fievre, sg_aeg:2=Sueurs, amaigrissement, atcd_med:2=Immunodépression, vaccins=BCG, img_rx_thorax:2!, tb_igra:3!, tb_8sem:2, tb_itl:2!, tb_contagieux:2, tb_signes:2',
  voir: "Autour d'un cas de tuberculose contagieuse, le CLAT dépiste les contacts. On cherche une <b>tuberculose maladie</b> (symptômes, radio) et une <b>infection tuberculeuse latente</b> (IGRA ou IDR à <b>8 semaines</b> du dernier contact), qu'on traite pour éviter le passage à la maladie.",
  pec: ["Évaluer l'exposition (cercles de contacts) et le terrain (immunodépression, enfant).", "Symptômes et radiographie thoracique pour éliminer une tuberculose maladie.", "IGRA (ou IDR) à 8 semaines ; d'emblée chez les sujets à risque (enfant < 5 ans, immunodéprimé).", "ITL : traitement (rifampicine + isoniazide 3 mois, ou isoniazide 6-9 mois), non contagieuse.", "La tuberculose maladie est à déclaration obligatoire (déjà faite pour le cas index) ; la maladie professionnelle peut se discuter selon le métier."],
  pieges: ["Faire le test trop tôt.", "Confondre infection latente et maladie contagieuse."],
  refs: "HCSP 2013 : enquête autour d'un cas de tuberculose ; HAS : infection tuberculeuse latente.",
});

C({
  id: 'interne-hypothyroidie', s: 'interne', lvl: 'debutant', fmt: 'education', sdd: [284, 57, 279, 312],
  short: 'Elle commence la Lévothyrox et a des questions', title: 'Éducation d’une patiente hypothyroïdienne (lévothyroxine)',
  p: ['Nadia Belkacem', 38, 'F'],
  ctx: "Vous êtes externe en médecine générale. Mme Belkacem, 38 ans, a une hypothyroïdie par thyroïdite d'Hashimoto (TSH 14 mUI/L, T4L basse, anti-TPO positifs). Le médecin lui a prescrit de la lévothyroxine. Expliquez-lui son traitement.",
  a: {
    motif: "On m'a dit que ma thyroïde ne marchait plus assez. J'ai pris du poids et je suis tout le temps fatiguée.",
    traitements: "Je prends du fer et du calcium pour mes os, le soir avec le repas.",
    gyneco_grossesse: "On aimerait avoir un deuxième enfant l'année prochaine.",
    gyneco_contraception: "Je prends la pilule.",
    com_questions: "C'est pour toute la vie ? Et je vais perdre les kilos ?",
  },
  ki: {
    hy_jeun: ['com', 'Prendre le comprimé le matin à jeun, 30 minutes avant le petit-déjeuner', "jeun;matin;30 minutes|demi heure;avant petit dejeuner|manger|repas", "Le matin à jeun, d'accord."],
    hy_interactions: ['com', 'Interactions : espacer fer et calcium (au moins 4 heures)', "fer|calcium espacer|distance|heures|separer;espacer;interaction|interactions;4 heures|quatre", "J'en prends le soir, ça tombe bien."],
    hy_vie: ['com', 'Traitement à vie, comprimé quotidien', "vie;toute vie;definitif|definitivement;tous jours", "Toute la vie… d'accord, un comprimé par jour."],
    hy_tsh: ['para', 'Contrôle de la TSH 6 à 8 semaines après chaque changement de dose', "tsh controle|6|8|semaines|refaire|doser;6 semaines|8 semaines;controle prise sang|bilan", "Une prise de sang dans 6 à 8 semaines, noté."],
    hy_grossesse: ['com', 'Grossesse : prévenir dès le test positif (augmentation de dose, TSH)', "grossesse|enceinte augmenter|prevenir|dose|tsh|surveiller;projet grossesse;augmenter dose", "Donc dès que je suis enceinte, je vous appelle."],
    hy_surdosage: ['com', 'Signes de surdosage (palpitations, tremblements, insomnie)', "surdosage|surdose|trop dose|forte;palpitations|tremblements|insomnie;signes trop", "Si mon cœur s'emballe, je vous le dis."],
    hy_poids: ['com', 'Poids : amélioration modérée, ne pas attendre une perte importante', "poids|kilos|maigrir|perdre;alimentation|activite", "D'accord, il faudra aussi bouger un peu."],
  },
  dx: null,
  g: 'motif, traitements:2=Médicaments (fer, calcium), gyneco_grossesse:2=Projet de grossesse, hy_jeun:3!, hy_interactions:2!, hy_vie:2, hy_tsh:3!, hy_grossesse:3!, hy_surdosage:2, hy_poids, com_questions',
  voir: "La lévothyroxine se prend <b>le matin à jeun</b>, <b>à distance du fer et du calcium</b>, à vie. La surveillance se fait sur la <b>TSH à 6-8 semaines</b> de chaque modification. En cas de <b>grossesse</b>, les besoins augmentent dès le premier trimestre.",
  pec: ["Comprimé le matin à jeun, même heure, 30 min avant le repas.", "Interactions : fer, calcium, IPP, résines (espacer de 4 h).", "TSH à 6-8 semaines, puis tous les 6-12 mois une fois équilibrée.", "Grossesse : augmenter la dose dès le diagnostic (~ 25-30 %), TSH chaque mois au 1er trimestre.", "Signes de surdosage et de sous-dosage ; amélioration progressive de la fatigue et du poids."],
  pieges: ["Oublier la grossesse chez une femme en âge de procréer.", "Contrôler la TSH trop tôt."],
  refs: "HAS 2019 : hypothyroïdie ; SFE.",
});

C({
  id: 'mg-ecrit-scanner', s: 'gastro', lvl: 'ecos', fmt: 'ecrit', sdd: [230, 231, 232, 178],
  short: 'Rédiger la demande de scanner et l’expliquer à la patiente', title: 'Demande d’examen d’imagerie (scanner injecté) et information du patient',
  p: ['Françoise Lacroix', 62, 'F'], look: { pain: 0.4 },
  ctx: "Vous êtes interne aux urgences. Mme Lacroix, 62 ans, a une douleur de la fosse iliaque gauche depuis 2 jours avec fièvre à 38,6 °C et une CRP à 120 mg/L. Votre senior suspecte une sigmoïdite et vous demande de rédiger la demande de scanner, puis de l'expliquer à la patiente.",
  write: {
    label: 'Rédiger la demande d’imagerie',
    tpl: 'Demande de scanner\n\n',
    model: `Demande de scanner abdomino-pelvien avec injection de produit de contraste iodé
Dr Lucie Bernard, interne des urgences — Le 14/12/2026
Destinataire : service de radiologie

Patiente : Mme Françoise Lacroix, 62 ans
Renseignements cliniques : douleur de la fosse iliaque gauche depuis 2 jours, fièvre 38,6 °C, défense FIG, CRP 120 mg/L.
Antécédents : diabète de type 2 sous metformine. Pas d'allergie connue à l'iode. Ménopausée.
Créatinine 78 µmol/L, DFG 76 mL/min.
Question posée : sigmoïdite diverticulaire ? Complication (abcès, perforation) ?

Signature`,
  },
  a: {
    motif: "J'ai mal en bas à gauche du ventre depuis deux jours, et j'ai de la fièvre.",
    allergies: "Je ne crois pas avoir d'allergie. J'ai déjà eu un scanner il y a 5 ans, ça s'était bien passé.",
    traitements: "De la metformine pour le diabète.",
    atcd_med: "Diabète de type 2. Des diverticules vus sur une coloscopie.",
    gyneco_grossesse: "Non, je suis ménopausée depuis 10 ans.",
    bio_creat: "Créatinine 78 µmol/L, DFG 76 mL/min.",
    com_questions: "C'est dangereux, ce produit qu'on injecte ?",
  },
  ki: {
    si_deroule: ['com', 'Expliquer le déroulement (allongée, injection, quelques minutes, sensation de chaleur)', "deroule|deroulement;allongee|tunnel|anneau;injection|injecter produit;chaleur;quelques minutes;perfusion bras", "D'accord, une sensation de chaleur, c'est normal."],
    si_risques: ['com', 'Expliquer les risques (allergie, rein) et les bénéfices', "risque|risques allergie|allergique|rein|reins|renal;allergie produit|iode;benefice|benefices;irradiation|rayons", "Le risque est faible, et ça vous aide à savoir s'il y a un abcès. D'accord."],
    si_metformine: ['ttt', 'Metformine : arrêt le jour de l’injection, reprise 48 h après', "metformine suspendre|arreter|arret|48|reprendre;48 heures;suspendre metformine", "D'accord, je ne la reprends pas tout de suite."],
    si_question: ['ecrit', 'Question posée clairement (diagnostic recherché, complication)', "re:(question|\\?|recherche|suspicion|sigmoidite|diverticul)", 'Noté.', 'w'],
    si_injection: ['ecrit', 'Type d’examen précis (scanner abdomino-pelvien injecté)', "re:(scanner|tdm|tomodensitom).*(injection|injecte|contraste)|(injection|injecte|contraste).*(scanner|tdm)", 'Noté.', 'w'],
    si_renseign: ['ecrit', 'Renseignements cliniques et biologiques (douleur, fièvre, CRP)', "re:(fievre|crp|douleur|defense|fosse iliaque)", 'Noté.', 'w'],
    si_rein_ecrit: ['ecrit', 'Fonction rénale (créatinine / DFG) et allergie mentionnées', "re:(creat|dfg|clairance).*|.*(allergi)", 'Noté.', 'w'],
  },
  dx: null,
  g: 'motif, allergies:2!=Allergie (iode), traitements:2=Metformine, gyneco_grossesse=Grossesse possible, bio_creat:2!=Créatinine (DFG), doc_prescripteur, doc_date, doc_patient, si_injection:2!, si_renseign:2!, si_question:3!, si_rein_ecrit:2, doc_signature, si_deroule:2, si_risques:2!, si_metformine:2',
  voir: "Une demande d'imagerie est une <b>consultation écrite</b> avec le radiologue : examen précis, <b>renseignements cliniques</b>, <b>question posée</b>, et éléments de sécurité (<b>allergie</b>, <b>fonction rénale</b>, grossesse, metformine). Le patient doit être informé des bénéfices et des risques.",
  pec: ["Avant un scanner injecté : allergie aux produits iodés, grossesse, créatinine/DFG, metformine, hydratation.", "Demande : identité, examen et injection, renseignements cliniques et biologiques, question, antécédents, signature.", "Information : déroulement, sensation de chaleur, risque allergique et rénal faible, irradiation, bénéfice attendu.", "Metformine : arrêt au moment de l'injection, reprise 48 h après, une fois la fonction rénale contrôlée (ANSM). Les recommandations européennes de radiologie ne l'imposent plus si le rein est normal : suivre le protocole local."],
  pieges: ["« Scanner abdo SVP » sans question ni renseignement.", "Oublier la fonction rénale et la metformine."],
  refs: "SFR / G4 : guide du bon usage des examens d'imagerie ; ESUR 2018 : produits de contraste.",
});

C({
  id: 'sens-acne', s: 'sens', lvl: 'debutant', fmt: 'education', sdd: [78, 312, 251],
  short: 'Elle veut « le médicament fort » contre l’acné', title: 'Acné sévère : isotrétinoïne et prévention des risques fœtaux',
  p: ['Emma Laurent', 19, 'F'],
  ctx: "Vous êtes interne en dermatologie. Mme Laurent, 19 ans, a une acné nodulaire résistante à 3 mois de doxycycline associée à un traitement local. Le dermatologue décide de débuter l'isotrétinoïne. Expliquez-lui le traitement et ses précautions.",
  a: {
    motif: "Mon acné ne passe pas, j'en ai marre, j'ai des boutons qui laissent des cicatrices.",
    gyneco_contraception: "Je n'ai pas de contraception, je n'ai pas de copain en ce moment.",
    gyneco_ddr: "Mes dernières règles ont commencé il y a 5 jours.",
    traitements: "Doxycycline et un gel, depuis 3 mois.",
    sg_cognitif: "Le moral, ça va… même si mon acné me déprime parfois.",
    com_questions: "Ça marche vraiment ? Et je peux aller au soleil ?",
  },
  ki: {
    ac_tera: ['com', 'Expliquer le risque tératogène majeur', "teratogene|malformation|malformations;bebe risque|danger;grossesse interdite|danger|contre", "Des malformations ? D'accord, c'est sérieux."],
    ac_contra: ['ttt', 'Contraception efficace 1 mois avant, pendant et 1 mois après', "contraception;pilule|implant|sterilet|diu;1 mois avant|apres;mois avant|apres", "Je vais prendre la pilule, alors."],
    ac_test: ['para', 'Test de grossesse sanguin avant, tous les mois, et 1 mois après', "test grossesse;bhcg|hcg;tous mois|chaque mois|mensuel", "Une prise de sang tous les mois, d'accord."],
    ac_accord: ['com', 'Accord de soins / formulaire signé, délivrance mensuelle', "accord soins|signe|signer|formulaire;carnet suivi;delivrance;7 jours|sept", "Je signe le formulaire."],
    ac_humeur: ['com', 'Surveillance de l’humeur (risque dépressif)', "surveill humeur|moral;humeur|moral|depression|deprime|suicid;idees noires", "Si je me sens mal, je vous le dis."],
    ac_secheresse: ['com', 'Effets indésirables : sécheresse cutanéo-muqueuse, soleil, bilan lipidique et hépatique', "secheresse|seche|levres;hydratant|baume;soleil|photosensib;bilan lipidique|hepatique|transaminases|triglycerides", "Baume pour les lèvres, crème solaire, et prise de sang."],
    ac_doxy: ['ttt', 'Arrêter la doxycycline (association contre-indiquée : hypertension intracrânienne)', "doxycycline|cycline|cyclines arreter|arret|stopper|contre|pas;hypertension intracranienne", "D'accord, j'arrête la doxycycline."],
  },
  dx: null,
  g: 'motif, traitements:2=Traitements en cours (cycline), gyneco_contraception:3!=Contraception actuelle, gyneco_ddr, ac_tera:3!, ac_contra:3!, ac_test:3!, ac_accord:2, ac_doxy:2!, ac_humeur:2, ac_secheresse:2',
  voir: "L'isotrétinoïne est très efficace dans l'acné sévère mais <b>hautement tératogène</b> : chez la femme, <b>contraception efficace</b> 1 mois avant, pendant et 1 mois après, <b>test de grossesse mensuel</b>, accord de soins signé. Jamais associée aux <b>cyclines</b>.",
  pec: ["Indication : acné sévère ou résistante à un traitement bien conduit (cycline + local 3 mois).", "Programme de prévention de la grossesse : contraception, βhCG avant, mensuels et 1 mois après, délivrance dans les 7 jours suivant la prescription.", "Surveillance : bilan hépatique et lipidique, humeur.", "Effets : sécheresse, photosensibilité ; pas de cycline (hypertension intracrânienne)."],
  pieges: ["Oublier la contraception et le test de grossesse.", "Associer une cycline."],
  refs: "ANSM 2023 : isotrétinoïne orale, conditions de prescription ; SFD : acné.",
});

C({
  id: 'psy-somnifere', s: 'psy', lvl: 'debutant', fmt: 'consultation', sdd: [256, 334, 116],
  short: '« Il me faut des somnifères »', title: 'Insomnie : demande d’hypnotique',
  p: ['Patrick Noël', 55, 'M'],
  ctx: "Vous êtes externe en médecine générale. M. Noël, 55 ans, demande « des somnifères » car il dort mal depuis 3 mois. Menez la consultation.",
  a: {
    motif: "Je dors très mal depuis trois mois, il me faut des somnifères, mon collègue en prend et ça marche.",
    debut: "Depuis trois mois, depuis la restructuration au travail.",
    sg_sommeil: "Je mets une heure à m'endormir, je me réveille à 3 h et je rumine. Je ne ronfle pas, d'après ma femme.",
    alcool: "Deux verres de whisky le soir, pour me détendre.",
    tabac: "Non.",
    profession: "Cadre dans une banque, beaucoup de stress en ce moment.",
    mode_vie: "Je travaille sur mon ordinateur jusqu'à 23 h, et je bois 5 cafés par jour.",
    traitements: "Rien.",
  },
  ki: {
    is_humeur: ['interro', 'Rechercher une dépression ou une anxiété', "moral|humeur;plaisir;triste|tristesse;anxieux|anxiete|stress|stresse;idees noires", "Le moral, ça va, mais je suis stressé, tendu tout le temps."],
    is_hygiene: ['com', 'Hygiène du sommeil (écrans, café, alcool, horaires réguliers)', "hygiene sommeil;ecran|ecrans|ordinateur soir;cafe|cafeine;horaires reguliers|fixes;lever heure|meme heure;lit seulement", "Je ne pensais pas que le café jouait autant."],
    is_alcool: ['com', 'Expliquer que l’alcool aggrave le sommeil', "alcool sommeil|aggrave|fragmente|perturbe|reduire|arreter;whisky", "Je pensais que ça m'aidait à dormir…"],
    is_tcc: ['ttt', 'Thérapie cognitive et comportementale de l’insomnie (TCC-I), restriction du temps au lit', "tcc|cognitivo|cognitive comportementale;restriction temps|sommeil;relaxation|coherence cardiaque;psychotherapie", "D'accord pour essayer."],
    is_bzd: ['com', 'Hypnotique seulement en dernier recours, durée courte (≤ 4 semaines), risques (dépendance, chutes, alcool)', "4 semaines|quatre semaines;courte duree;dependance|accoutumance;risque|risques somnifere|hypnotique|benzodiazepine;pas somnifere|hypnotique;pas premiere intention|tout suite", "Donc ce n'est pas la solution miracle."],
    is_agenda: ['ttt', 'Agenda du sommeil et réévaluation', "agenda sommeil;agenda;carnet sommeil;revoir|reevaluer|rendez", "Je noterai mes nuits pendant deux semaines."],
  },
  dx: null,
  g: 'motif, debut:2=Ancienneté et facteur déclenchant, sg_sommeil:2, is_humeur:2!, alcool:2!, mode_vie:2=Habitudes (écrans, café), is_hygiene:3!, is_alcool:2, is_tcc:2!, is_bzd:3!, is_agenda',
  voir: "Avant tout hypnotique : chercher une <b>cause</b> (stress, dépression, alcool, café, écrans, apnées). Le traitement de l'insomnie chronique est d'abord <b>non médicamenteux</b> (hygiène du sommeil, <b>TCC-I</b>). Un hypnotique se prescrit au plus <b>4 semaines</b>, sevrage compris.",
  pec: ["Caractériser l'insomnie (endormissement, réveils, durée, retentissement).", "Rechercher dépression, anxiété, alcool, caféine, écrans, apnées, jambes sans repos.", "Hygiène du sommeil, TCC-I (restriction du temps au lit, contrôle du stimulus).", "Hypnotique : dernier recours, courte durée, jamais avec l'alcool ; risques de dépendance, chutes, troubles de mémoire.", "Agenda du sommeil, réévaluation."],
  pieges: ["Prescrire d'emblée sans chercher la cause.", "Prescrire un hypnotique à un patient qui boit le soir."],
  refs: "HAS 2006 : prise en charge du patient adulte se plaignant d'insomnie ; HAS 2015 : arrêt des benzodiazépines.",
});

C({
  id: 'urg-trauma-rachis', s: 'urgences', lvl: 'ecos', fmt: 'clinique', sdd: [175, 171, 34],
  short: 'Motard tombé à 80 km/h', title: 'Polytraumatisé : rachis et abdomen',
  p: ['Yanis Perret', 26, 'M'], look: { pain: 0.7 },
  ctx: "Vous êtes interne au déchocage. M. Perret, 26 ans, motard, a chuté à 80 km/h il y a 40 minutes. Le SMUR l'amène sur un plan dur, avec un collier cervical. Il est conscient. Prenez-le en charge.",
  a: {
    motif: "J'ai mal au cou et au ventre… j'ai glissé dans un virage.",
    trauma: "Je suis tombé sur le côté gauche, la moto m'est passée dessus.",
    localisation: "Le cou, et le ventre à gauche.",
    sg_neuro: "Je sens bien mes jambes et mes bras. Pas de fourmis.",
    allergies: "Aucune.",
    traitements: "Rien.",
    dernier_repas: "J'ai mangé il y a deux heures.",
    ex_constantes: "FC 118/min, PA 98/60 mmHg, SpO₂ 96 %, FR 22/min, GCS 15.",
    ex_abdo: "Défense de l'hypochondre gauche, ecchymose du flanc gauche.",
    ex_rachis: "Douleur à la palpation des épineuses cervicales C5-C6. Rachis dorso-lombaire indolore.",
    ex_neuro: "Motricité et sensibilité normales aux 4 membres, réflexes présents, tonus anal conservé.",
    bio_groupe: "Groupe et RAI prélevés.",
    bio_nfs: "Hémoglobine 11,2 g/dL.",
    bio_lactates: "Lactates 3,1 mmol/L.",
  },
  ki: {
    rt_collier: ['ttt', 'Maintenir l’immobilisation du rachis (collier, axe tête-cou-tronc)', "collier;immobilis|immobiliser|immobilisation rachis|cou;axe tete|maintenir axe;plan dur;matelas coquille", "Collier et alignement maintenus."],
    rt_fast: ['para', 'Échographie FAST', "fast$;echo fast|abdo|abdominale;epanchement peritoneal|intra", "FAST : épanchement péri-splénique et dans le cul-de-sac de Douglas."],
    rt_bodyscan: ['para', 'Scanner corps entier injecté (body-scanner)', "body scanner|scan;bodyscanner;corps entier;scanner corps|cervical|rachis|abdo|injecte", "Scanner corps entier : fracture non déplacée du corps de C6 sans recul du mur postérieur, lacération splénique grade III avec hémopéritoine modéré, sans fuite active."],
    rt_2vvp: ['ttt', 'Deux voies veineuses de bon calibre', "deux voies|vvp;2 voies;gros calibre;voie veineuse", "Deux voies veineuses 16 G posées."],
    rt_hypota: ['raison', 'Hypotension permissive (PAS 80-90 mmHg), sans traumatisme crânien', "hypotension permissive;pas 80|90;objectif tension|pression;remplissage modere|limite", "Objectif PAS 80-90 mmHg tant que le saignement n'est pas contrôlé."],
    rt_chir: ['ttt', 'Avis chirurgien viscéral (et neurochirurgien / orthopédiste rachis)', "chirurg|chirurgien visceral|digestif;neurochir;rachis chirurgien|avis;orthoped", "Le chirurgien viscéral vient ; la rate est surveillée ou embolisée selon l'évolution. Le chirurgien du rachis donnera son avis pour C6."],
  },
  fx: {
    tt_jambes: { pen: 0.5, why: "On ne mobilise pas un polytraumatisé avec suspicion de lésion du rachis." },
  },
  dx: ['fracture c6|cervicale rate|splenique;polytraumatis', 'fracture rachis|cervicale;rate|splenique', 'Polytraumatisme : fracture cervicale C6 stable sans déficit et lacération splénique avec hémopéritoine'],
  g: 'ex_constantes:2!, rt_collier:3!, tt_o2, rt_2vvp:2!, bio_groupe:2, bio_nfs, bio_lactates, ex_neuro:2!, ex_rachis:2, ex_abdo:2, rt_fast:2!, rt_hypota:2, tt_remplissage, tt_tranexamique:2=Acide tranexamique (< 3 h), rt_bodyscan:3!, rt_chir:2, tt_antalgique|tt_morphine=Analgésie, dx:2',
  voir: "Traumatisme à haute cinétique = <b>polytraumatisé</b> jusqu'à preuve du contraire : rachis <b>immobilisé</b> jusqu'à l'imagerie, recherche d'un <b>choc hémorragique</b> (FC, PA, FAST), puis <b>scanner corps entier</b>. Analgésie dès l'arrivée.",
  pec: ["ABCDE ; immobilisation du rachis maintenue.", "Choc : 2 VVP, bilan (groupe-RAI, NFS, lactates), acide tranexamique < 3 h, hypotension permissive (PAS 80-90) en l'absence de traumatisme crânien grave, transfusion si besoin.", "FAST au déchocage, puis body-scanner si l'état le permet.", "Examen neurologique complet (déficit, niveau, tonus anal).", "Rate : traitement conservateur, embolisation ou splénectomie selon la stabilité."],
  pieges: ["Retirer le collier avant l'imagerie.", "Remplir massivement un choc hémorragique."],
  refs: "SFAR/SFMU 2023 : prise en charge du polytraumatisé ; recommandations européennes sur l'hémorragie traumatique (2023).",
});
