// Lot 2 : SDD sans station (psychiatrie, prévention, violences, certificats, interprétation de biologie).
const NOTE2 = '(L’examinateur prend note.)';

C({
  id: 'psy-depression', s: 'psy', lvl: 'ecos', fmt: 'consultation', sdd: [123, 309, 288, 117],
  short: '« Je n’ai plus goût à rien »', title: 'Épisode dépressif caractérisé : évaluer le risque suicidaire',
  p: ['Claire Dumont', 34, 'F'], look: { pain: 0.1 },
  ctx: "Vous êtes interne en médecine générale. Mme Dumont, 34 ans, consulte car elle « n'y arrive plus » depuis environ deux mois. Menez l'entretien, évaluez le risque suicidaire et proposez une prise en charge.",
  a: {
    motif: "Je n'y arrive plus… Je suis tout le temps fatiguée, je pleure pour un rien.",
    debut: "Ça a commencé il y a deux mois, à peu près depuis ma séparation. Ça ne fait qu'empirer.",
    sg_sommeil: "Je me réveille à 4 heures du matin et je n'arrive plus à me rendormir. Je rumine.",
    alcool: "Un ou deux verres de vin le soir, un peu plus qu'avant… pour dormir.",
    drogues: "Non, rien.",
    atcd_med: "Rien de particulier. Pas de problème psychiatrique avant.",
    traitements: "Rien. Juste un peu de Doliprane.",
    atcd_fam: "Ma mère a fait une dépression après ma naissance.",
    profession: "Je suis comptable. Je suis en arrêt depuis une semaine, je n'arrivais plus à me concentrer.",
    mode_vie: "Je vis seule avec mon fils de 6 ans depuis la séparation.",
  },
  ki: {
    kd_anhedonie: ['interro', 'Perte d’intérêt et de plaisir (anhédonie)', "plaisir;interet|interesse;envie;gout$|gout faire;activites aimez|aimiez|loisirs", "Plus rien ne me fait plaisir. Même jouer avec mon fils, je me force."],
    kd_appetit: ['interro', 'Appétit et poids', "appetit;mangez|manger;poids;maigri|grossi", "Je mange à peine. J'ai perdu 4 kilos."],
    kd_culpa: ['interro', 'Culpabilité, dévalorisation', "culpabil;coupable;nulle|nul$|valeur|devaloris;inutile;reproch", "Je me dis que je suis une mauvaise mère. Que c'est de ma faute s'il est parti."],
    kd_ralenti: ['interro', 'Ralentissement, concentration', "concentr;ralenti|lente|lenteur;memoire;fatigue|fatiguee|epuise", "J'ai du mal à lire une page. Tout me demande un effort énorme."],
    kd_idees: ['interro', 'Rechercher des idées suicidaires (question directe)', "suicid;mourir;mort$;en finir;idees noires;vie pas vaut|interet;disparaitre;faire du mal|mal vous|vous tuer;tuer;envie vivre;plus vivre", "(Elle baisse les yeux.) … Oui. Je me dis parfois que ce serait plus simple de ne plus être là."],
    kd_scenario: ['interro', 'Scénario, moyens, date (urgence suicidaire)', "scenario;plan$ suicide|precis;moyen|moyens;facon|maniere feriez|faire|passer;comment feriez|faire|passer;medicaments maison|chez;prevu|prevue|date;passer acte", "Non, je n'ai rien prévu… je n'ai pas de médicaments chez moi. Je ne ferais jamais ça à mon fils."],
    kd_ts: ['interro', 'Antécédent de tentative de suicide', "tentative|tentatives|ts$;deja essaye|tente;passage acte", "Non, jamais."],
    kd_protect: ['interro', 'Facteurs protecteurs, entourage', "entourage;famille|amis|proches soutien|aide|parler;soutient|soutenir;seule;personne parler;protege|protecteur;fils", "Mon fils… c'est lui qui me fait tenir. Ma sœur passe me voir."],
    kd_manie: ['interro', 'Rechercher des antécédents d’hypomanie / manie', "exaltation|exaltee|euphor|excitee;manie|hypomanie|maniaque;energie debordante|beaucoup|enorme;dormir pas besoin|besoin peu;bipolaire;periode inverse", "Non, je n'ai jamais eu de période comme ça. Plutôt calme de nature."],
    kd_antidep: ['ttt', 'Proposer un antidépresseur (ISRS) en expliquant le délai d’action', "antidepresseur|antidepresseurs;isrs$;sertraline;escitalopram;fluoxetine;paroxetine", "D'accord… ça marche tout de suite ?"],
    kd_delai: ['com', 'Expliquer le délai d’action (2-4 semaines) et la durée du traitement', "semaines agi|effet|action|marcher|fonctionner;delai;pas tout suite;plusieurs mois|6 mois|six mois;ne pas arreter seul|brutalement", "Donc il faut patienter quelques semaines, et ne pas arrêter d'un coup."],
    kd_psychot: ['ttt', 'Proposer une psychothérapie', "psychotherap;psychologue;tcc$;therapie;suivi psy|psychologique|parler", "Oui, je veux bien parler à quelqu'un."],
    kd_suivi: ['ttt', 'Revoir rapidement (≤ 1 semaine) et donner un recours (3114)', "3114;numero|ligne urgence|ecoute;revoir semaine|jours|rapidement;rendez semaine;appeler si|appelez si;urgences si", "D'accord, je reviens la semaine prochaine. Et j'ai ce numéro si ça ne va pas."],
  },
  fx: {
    tt_benzo: { pen: 0.5, why: "Les benzodiazépines ne traitent pas la dépression ; si besoin, prescription courte et limitée." },
  },
  dx: ['episode depressif|depression caracterise|caracterisee;depression risque suicidaire|moyen|modere', 'depression;depressif', 'Épisode dépressif caractérisé d’intensité modérée, avec idées suicidaires sans scénario (risque suicidaire moyen, urgence faible)'],
  g: 'motif, debut, kd_anhedonie:2!, sg_sommeil, kd_appetit, kd_culpa, kd_ralenti, alcool:2=Consommation d’alcool, kd_idees:3!, kd_scenario:2!, kd_ts, kd_protect:2, kd_manie:2!, kd_antidep:2, kd_delai, kd_psychot, kd_suivi:2!, tt_benzo|tt_conseils=Évoquer l’alcool, le sommeil, l’arrêt de travail',
  voir: "Humeur triste + anhédonie ≥ 2 semaines avec retentissement = <b>épisode dépressif caractérisé</b>. La question des <b>idées suicidaires</b> se pose toujours, directement : la poser ne « donne » pas l'idée. On évalue ensuite le <b>risque</b> (facteurs de risque et de protection), l'<b>urgence</b> (scénario, date, moyens) et la <b>dangerosité</b> (létalité et accès au moyen).",
  pec: ["Critères DSM-5 : humeur triste et/ou anhédonie + au moins 5 symptômes au total, ≥ 2 semaines.", "Risque suicidaire (RUD) : ici idées passives, pas de scénario, facteurs protecteurs (fils) → urgence faible, prise en charge ambulatoire.", "Rechercher un trouble bipolaire (antécédents d'hypomanie) avant tout antidépresseur.", "ISRS en première intention, efficace en 2 à 4 semaines, à poursuivre 6 mois à 1 an après la rémission ; risque de levée d'inhibition en début de traitement.", "Psychothérapie, réduction de l'alcool, revoir dans la semaine, numéro national 3114.", "Hospitalisation si urgence élevée (scénario précis, moyens, date)."],
  pieges: ["Ne pas oser poser la question du suicide.", "Prescrire un antidépresseur sans chercher d'antécédent d'hypomanie.", "Laisser partir sans rendez-vous proche ni recours."],
  refs: "HAS 2017 : épisode dépressif caractérisé de l'adulte ; HAS : idées et conduites suicidaires (RUD) ; 3114.",
});

C({
  id: 'mg-violences', s: 'medgen', lvl: 'ecos', fmt: 'consultation', sdd: [317, 344, 116],
  short: 'Des maux de tête et des bleus sur les bras', title: 'Repérage des violences conjugales',
  p: ['Sarah Lemoine', 29, 'F'], look: { pain: 0.2 },
  ctx: "Vous êtes interne en médecine générale. Mme Lemoine, 29 ans, consulte pour des maux de tête et des insomnies depuis plusieurs mois. Elle paraît tendue. En prenant sa tension, vous remarquez des ecchymoses d'âges différents sur ses avant-bras.",
  a: {
    motif: "J'ai souvent mal à la tête, et je dors très mal.",
    debut: "Depuis quelques mois… depuis qu'on a emménagé ensemble, en fait.",
    sg_cephalees: "Des maux de tête serrés, tous les jours ou presque. Pas de vomissements.",
    sg_sommeil: "Je dors mal, je me réveille au moindre bruit.",
    mode_vie: "Je vis avec mon compagnon. On a une petite fille de 2 ans.",
    alcool: "Moi, non. Lui boit pas mal.",
    gyneco_grossesse: "Non, je ne suis pas enceinte.",
    profession: "J'étais vendeuse, j'ai arrêté. Il préfère que je reste à la maison.",
    ex_cutane: "Ecchymoses des deux avant-bras, d'âges différents (jaunes et violacées), évocatrices de saisies.",
  },
  ki: {
    kv_ouvert: ['com', 'Question ouverte sur le climat à la maison', "comment passe|passent maison|couple;ambiance|climat maison|foyer;relation compagnon|conjoint;ca va maison|couple;tensions|disputes", "(Silence.) C'est… compliqué. Il est souvent énervé."],
    kv_bleus: ['interro', 'Interroger sur les ecchymoses, sans jugement', "bleus|bleu|ecchymose|ecchymoses|hematomes|marques;bras comment;fait comment|ca;tombee|cogne", "(Elle tire sur ses manches.) Je me suis cognée… Je suis maladroite."],
    kv_direct: ['com', 'Poser directement la question des violences', "violence|violences|violent|violente;frappe|frappee|frapper;mal fait|fait mal;peur compagnon|lui|maison;force|forcee;insulte|rabaisse|humilie|menace|menaces", "(Elle fond en larmes.) … Il me pousse, il me serre les bras. Une fois il m'a giflée. Je n'ai jamais osé le dire."],
    kv_croire: ['com', 'Dire qu’on la croit, que ce n’est pas sa faute, que la loi l’interdit', "crois;pas faute;pas normal;inacceptable;interdit|interdite loi;loi interdit;victime;rien merite|merite rien", "Merci… Je pensais que c'était moi qui le provoquais."],
    kv_danger: ['interro', 'Évaluer le danger (enfant, escalade, menaces de mort, armes)', "danger|dangereux;fille|enfant temoin|frappe|securite;armes|arme;menace mort|tuer;escalade|aggrave|plus frequent|frequemment;etrangl;securite", "Ma fille n'a jamais été touchée, mais elle voit tout. C'est de plus en plus souvent. Il n'a pas d'arme."],
    kv_certif: ['ttt', 'Proposer un certificat médical (constatations, ITT)', "certificat;constater|constatations;itt$;garder trace|preuve", "Un certificat… oui, je veux bien que ce soit écrit quelque part."],
    kv_ressources: ['ttt', 'Donner les ressources (3919, associations, 17, plainte)', "3919;association|associations;17$;police|gendarmerie;plainte;main courante;hebergement;mise abri;foyer;victimes", "Je ne connaissais pas ce numéro. Je vais le garder, mais caché."],
    kv_plan: ['ttt', 'Plan de sécurité (sac prêt, personne de confiance, quitter en urgence)', "plan securite;sac pret|documents;personne confiance;partir urgence;code$;voisin|voisine;quitter", "Je pourrais laisser des papiers chez ma sœur."],
    kv_signal: ['com', 'Expliquer le signalement : avec son accord (ou sans, si danger immédiat et emprise)', "signal|signalement|signaler;procureur;secret medical|professionnel;accord votre|consentement;sans accord", "Je ne veux pas qu'il le sache… Mais si ça devient grave, je comprends."],
    kv_revoir: ['ttt', 'Fixer un nouveau rendez-vous rapproché', "revoir;rendez vous|rendez;nouvelle consultation;revenir semaine|jours", "Oui, je reviendrai. Je dirai que c'est pour mes maux de tête."],
  },
  dx: null,
  g: 'motif, sg_cephalees, sg_sommeil, ex_cutane:2=Examen des lésions cutanées, kv_bleus:2, kv_ouvert, kv_direct:3!, kv_croire:2!, kv_danger:3!, kv_certif:2, kv_ressources:2!, kv_plan, kv_signal:2, kv_revoir',
  voir: "Symptômes répétés et peu spécifiques (céphalées, insomnie), ecchymoses d'âges différents, explications peu cohérentes, isolement (« il préfère que je reste à la maison ») : il faut <b>poser la question directement</b>. La HAS recommande un repérage systématique.",
  pec: ["Entretien seule à seule, question directe et sans jugement.", "Dire qu'on la croit, que les violences sont interdites, qu'elle n'en est pas responsable.", "Évaluer le danger : escalade, enfant exposé (l'enfant est aussi victime), menaces de mort, strangulation, armes.", "Certificat médical (constatations, ITT), remis à elle seule ; dossier médical détaillé.", "Ressources : 3919, associations, 17 en cas d'urgence, dépôt de plainte, hébergement.", "Plan de sécurité ; signalement au procureur avec son accord, ou sans accord si danger immédiat et emprise (loi du 30 juillet 2020).", "Revoir rapidement."],
  pieges: ["Interroger en présence du conjoint.", "Ne pas poser la question par peur de gêner.", "Oublier l'enfant exposé."],
  refs: "HAS 2019 : repérage des femmes victimes de violences au sein du couple ; 3919 ; loi n° 2020-936 (signalement).",
});

C({
  id: 'interne-interp-anemie', s: 'interne', lvl: 'ecos', fmt: 'interpretation', sdd: [223, 214, 207, 216],
  short: 'Hémogramme d’une femme de 58 ans essoufflée', title: 'Interprétation : anémie microcytaire par carence martiale',
  p: ['Monique Bernard', 58, 'F'], sp: 'Examinateur',
  ctx: "Station d'interprétation. Mme Bernard, 58 ans, ménopausée depuis 6 ans, consulte pour une fatigue et un essoufflement à l'effort depuis 3 mois. Elle prend de l'ibuprofène régulièrement pour une arthrose. Voici son hémogramme et son bilan martial. Analysez-les à voix haute, concluez, puis proposez la conduite à tenir.",
  docs: [['Hémogramme et bilan martial', `<table>
    <tr><th>Hémogramme</th><th></th><th>Normes</th></tr>
    <tr><td>Hémoglobine</td><td class="ab">8,9 g/dL</td><td>12 – 16</td></tr>
    <tr><td>VGM</td><td class="ab">71 fL</td><td>80 – 100</td></tr>
    <tr><td>TCMH</td><td class="ab">22 pg</td><td>27 – 32</td></tr>
    <tr><td>Réticulocytes</td><td>45 G/L</td><td>20 – 120 (arégénératif &lt; 120)</td></tr>
    <tr><td>Leucocytes</td><td>6,8 G/L</td><td>4 – 10</td></tr>
    <tr><td>Plaquettes</td><td class="ab">480 G/L</td><td>150 – 400</td></tr>
    <tr><th>Bilan martial</th><th></th><th></th></tr>
    <tr><td>Ferritine</td><td class="ab">5 µg/L</td><td>15 – 150</td></tr>
    <tr><td>CRP</td><td>3 mg/L</td><td>&lt; 5</td></tr>
  </table>`]],
  a: { com_annonce: NOTE2 },
  ki: {
    ia_anemie: ['raison', 'Anémie (Hb < 12 g/dL chez la femme)', "anemie;hemoglobine|hb basse|bas|abaissee|diminuee|8", NOTE2],
    ia_micro: ['raison', 'Microcytaire et hypochrome (VGM et TCMH bas)', "microcyt;hypochrom;vgm bas|diminue|abaisse|71;tcmh basse|bas|diminuee", NOTE2],
    ia_areg: ['raison', 'Arégénérative (réticulocytes < 120 G/L)', "aregenerat;reticulocytes|reticulo bas|normaux|basse|insuffisants|45;pas regenerat", NOTE2],
    ia_ferritine: ['raison', 'Ferritine effondrée = carence martiale (CRP normale)', "ferritine basse|effondree|diminuee|5$;carence martiale|fer;ferriprive;crp normale", NOTE2],
    ia_plaq: ['raison', 'Thrombocytose réactionnelle à la carence', "thrombocytose;plaquettes elevees|hautes|augmentees|480;reactionnelle", NOTE2],
    ia_cause: ['raison', 'Chercher un saignement digestif (femme ménopausée, AINS)', "saignement digestif;perte|pertes sang|digestive|digestives;cause digestive;ains|ibuprofene saigne|saignement;ulcere;cancer colique|colon|colorectal;origine digestive|saignement", NOTE2],
    ia_fer: ['ttt', 'Supplémentation en fer (oral, plusieurs mois)', "fer per|oral|orale|supplement|supplementation|traitement|sulfate|comprimes|injectable;fer$ os;sulfate ferreux;tardyferon;ferinject;supplementer fer", NOTE2],
  },
  fx: {
    tt_transfusion: { pen: 1, why: "Anémie chronique bien tolérée à 8,9 g/dL : pas d'indication à transfuser." },
  },
  dx: ['anemie ferriprive|carence martiale;anemie microcytaire carence|fer|martiale', 'anemie microcytaire;carence fer|martiale', 'Anémie microcytaire hypochrome arégénérative par carence martiale (saignement digestif à rechercher)'],
  g: 'ia_anemie:2, ia_micro:2!, ia_areg, ia_ferritine:2!, ia_plaq, ia_cause:2!, img_fogd:2!=Fibroscopie œso-gastro-duodénale, img_colo:2!=Coloscopie, tt_stop_med:2=Arrêter l’AINS, ia_fer:2, dx:3',
  voir: "Microcytose + ferritine basse = <b>carence martiale</b>. Chez l'homme et la femme ménopausée, la cause est <b>digestive jusqu'à preuve du contraire</b> : FOGD et coloscopie, même s'il existe une cause évidente (AINS).",
  pec: ["Démarche : anémie → VGM (micro/normo/macrocytaire) → réticulocytes (régénératif ou non) → bilan martial.", "Ferritine basse (avec CRP normale) = carence martiale certaine ; si la ferritine est normale ou haute, penser à l'inflammation ou à la thalassémie.", "Ménopausée + AINS : FOGD et coloscopie ; arrêt de l'AINS.", "Fer per os 3 mois au moins (jusqu'à reconstitution des réserves), fer IV si intolérance ou malabsorption.", "Transfusion seulement si mauvaise tolérance."],
  pieges: ["Traiter par fer sans chercher la cause.", "S'arrêter à la FOGD (lésions associées colon).", "Transfuser une anémie chronique bien tolérée."],
  refs: "HAS 2011 : choix des examens du métabolisme du fer ; Collège d'hématologie : anémies.",
});

C({
  id: 'mg-certif-sport', s: 'medgen', lvl: 'debutant', fmt: 'ecrit', sdd: [335, 302],
  short: 'Un certificat pour courir son premier marathon', title: 'Certificat de non contre-indication à la course à pied en compétition',
  p: ['Julie Martin', 38, 'F'],
  ctx: "Vous êtes externe en médecine générale. Mme Martin, 38 ans, s'est inscrite à un marathon à l'étranger, dont le règlement exige un certificat médical. Faites l'interrogatoire et l'examen utiles, puis rédigez le certificat si rien ne s'y oppose.",
  write: {
    label: 'Rédiger le certificat',
    tpl: '',
    model: `Je soussigné, Dr Paul Girard, médecin généraliste,
certifie avoir examiné ce jour, 14/12/2026, Mme Julie Martin, née le 12/05/1988,
et n'avoir pas constaté de contre-indication cliniquement décelable
à la pratique de la course à pied en compétition.

Certificat établi à la demande de l'intéressée et remis en main propre.
Signature`,
  },
  a: {
    motif: "Je me suis inscrite à un marathon en Italie en avril, leur règlement demande un certificat.",
    sg_malaise: "Jamais de malaise, ni à l'effort ni ailleurs.",
    sg_palpitations: "Non, jamais.",
    sg_dyspnee: "Non, juste essoufflée normalement quand je cours vite.",
    atcd_fam: "Personne n'est mort jeune dans ma famille, pas de maladie du cœur connue.",
    atcd_med: "Rien. Je cours 3 fois par semaine depuis 2 ans.",
    fdr_cv: "Pas de tension, pas de cholestérol, pas de diabète.",
    tabac: "Je n'ai jamais fumé.",
    traitements: "Une pilule contraceptive.",
    ex_constantes: "PA 118/72 mmHg, FC 58/min, IMC 21.",
    ex_ac: "Bruits du cœur réguliers, pas de souffle.",
    ex_ap: "Murmure vésiculaire symétrique.",
    ex_pouls: "Pouls fémoraux présents et symétriques.",
    com_annonce: "Merci, je vais pouvoir m'entraîner tranquille !",
  },
  ki: {
    ks_douleur: ['interro', 'Douleur thoracique à l’effort', "douleur poitrine|thoracique|thorax;mal poitrine;serrement;oppression", "Non, jamais de douleur dans la poitrine."],
    ks_mention: ['ecrit', 'Mention « pas de contre-indication (cliniquement décelable) »', "re:contre[- ]?indication", 'Noté.', 'w'],
    ks_sport: ['ecrit', 'Sport précisé, en compétition', "re:(course|marathon|athletisme|running).*competition|competition.*(course|marathon|athletisme|running)", 'Noté.', 'w'],
  },
  dx: null,
  g: 'motif, ks_douleur:2!, sg_malaise:2!=Malaise / perte de connaissance à l’effort, sg_palpitations, sg_dyspnee, atcd_fam:2!=Mort subite familiale avant 50 ans, fdr_cv, tabac, ex_constantes:2=TA, FC, IMC, ex_ac:2, ex_pouls, doc_prescripteur, doc_date, doc_patient, ks_mention:2!, ks_sport:2, doc_signature',
  voir: "Avant de signer, on cherche ce qui exposerait à une <b>mort subite à l'effort</b> : douleur thoracique, malaise, palpitations, essoufflement anormal, mort subite familiale avant 50 ans. L'ECG de repos est recommandé chez le jeune compétiteur ; après 35 ans, on évalue le risque cardiovasculaire (épreuve d'effort si risque élevé).",
  pec: ["Interrogatoire ciblé : symptômes à l'effort, antécédents familiaux, facteurs de risque.", "Examen : TA, auscultation cardiaque (souffle), pouls fémoraux.", "Certificat : identité du médecin et du patient, date, « pas de contre-indication cliniquement décelable à la pratique de [sport] en compétition », signature.", "Ne pas signer si un signe d'alerte : avis cardiologique d'abord.", "En France, pour les courses à pied, les majeurs non licenciés ne fournissent plus de certificat : ils suivent en ligne le Parcours prévention santé de la Fédération d'athlétisme (seule voie depuis septembre 2024). La demande de certificat reste possible pour d'autres sports ou à l'étranger."],
  pieges: ["Signer sans examen.", "Écrire « apte » de façon générale sans préciser le sport.", "Oublier les antécédents familiaux de mort subite."],
  refs: "Code du sport (art. L231-2) ; SFC : recommandations de dépistage cardiovasculaire chez le sportif.",
});

C({
  id: 'mg-lombalgie-arret', s: 'locomoteur', lvl: 'debutant', fmt: 'ecrit', sdd: [339, 277, 259, 69],
  short: 'Bloqué du dos en soulevant un carton', title: 'Lombalgie aiguë commune : examen, conseils et arrêt de travail',
  p: ['Mehdi Rahmani', 41, 'M'], look: { pain: 0.5 },
  ctx: "Vous êtes externe en médecine générale. M. Rahmani, 41 ans, magasinier, s'est bloqué le dos hier en soulevant un carton au travail. Il ne peut pas travailler. Faites l'interrogatoire et l'examen, proposez une prise en charge et rédigez son avis d'arrêt de travail si nécessaire.",
  write: {
    label: 'Rédiger l’avis d’arrêt de travail',
    tpl: 'AVIS D’ARRÊT DE TRAVAIL\n\n',
    model: `AVIS D'ARRÊT DE TRAVAIL — Accident du travail (certificat médical AT/MP)
Dr Paul Girard, médecin généraliste, RPPS 10009876543
Le 14/12/2026

M. Mehdi Rahmani, 41 ans

Constatations : lombalgie aiguë commune suite à un effort de soulèvement au travail le 13/12/2026.
Arrêt de travail initial du 14/12/2026 au 17/12/2026 inclus (4 jours).
Sorties autorisées sans restriction d'horaire.

Signature`,
  },
  a: {
    motif: "Je me suis bloqué le dos hier au boulot en soulevant un carton. J'ai trop mal pour travailler.",
    debut: "Hier, vers 15 h, d'un coup en me relevant avec le carton.",
    localisation: "En bas du dos, au milieu. Ça ne descend pas dans les jambes.",
    irradiation: "Non, ça reste dans le bas du dos.",
    facteurs: "Ça fait mal quand je bouge, ça se calme allongé.",
    sg_fievre: "Non, pas de fièvre.",
    sg_urinaire: "Non, j'urine normalement, je n'ai pas de fuite.",
    sg_aeg: "Non, pas de perte de poids, je suis en forme d'habitude.",
    atcd_med: "Une lombalgie il y a 3 ans, passée en une semaine.",
    traitements: "Rien.",
    profession: "Magasinier, je porte des charges toute la journée.",
    ex_rachis: "Raideur lombaire, contracture paravertébrale, douleur à la mobilisation. Pas de douleur à la percussion des épineuses.",
    ex_neuro: "Lasègue négatif des deux côtés. Force, sensibilité et réflexes normaux aux membres inférieurs. Pas d'anesthésie en selle.",
    ex_constantes: "T 36,8 °C, PA 128/80 mmHg.",
    com_annonce: "D'accord. Donc ce n'est pas grave ?",
  },
  ki: {
    kl_drapeaux: ['interro', 'Rechercher les drapeaux rouges (cancer, infection, fracture, cauda equina)', "drapeaux|drapeau rouges|rouge;cancer;anesthesie selle|perinee;sphincter|sphincters;nuit douleur|reveille;perte poids;traumatisme violent|chute", "Non, rien de tout ça. Pas de douleur la nuit sauf en me retournant."],
    kl_pas_img: ['raison', 'Pas d’imagerie (lombalgie commune < 6 semaines)', "pas imagerie|radio|irm|scanner;inutile radio|imagerie|irm;imagerie pas|inutile|necessaire", "D'accord, pas besoin de radio alors."],
    kl_activite: ['com', 'Expliquer le bon pronostic et le maintien de l’activité', "rester actif|bouger|mouvement;maintien activite;eviter repos|lit;pas repos|lit;bon pronostic;guerit|passe semaines|quelques jours|jours", "Ah, je pensais qu'il fallait rester allongé."],
    kl_at: ['com', 'Reconnaître un accident du travail (déclaration employeur)', "accident travail;at$;declaration employeur|declarer;employeur declarer|prevenir", "Ah oui, je dois prévenir mon patron."],
  },
  fx: {
    img_rx_os: { pen: 1, why: "Pas d'imagerie dans une lombalgie aiguë commune sans drapeau rouge." },
    img_irm: { pen: 1, why: "Pas d'IRM dans une lombalgie aiguë commune sans drapeau rouge." },
    img_scanner: { pen: 1, why: "Pas de scanner dans une lombalgie aiguë commune sans drapeau rouge." },
    tt_morphine: { pen: 0.5, why: "Les opioïdes forts ne sont pas indiqués en première intention." },
  },
  dx: ['lombalgie aigue|commune;lumbago', 'lombalgie', 'Lombalgie aiguë commune (accident du travail)'],
  g: 'motif, debut, irradiation:2=Irradiation (sciatique), kl_drapeaux:3!, sg_fievre, sg_urinaire=Troubles sphinctériens, ex_rachis, ex_neuro:2!=Examen neurologique (Lasègue, déficit, selle), kl_pas_img:2, tt_antalgique:2=Antalgique (paracétamol, AINS courte durée), kl_activite:2!, kl_at:2, doc_prescripteur, doc_date, doc_patient, doc_duree:2=Durée de l’arrêt (dates), doc_signature, dx:2',
  voir: "Lombalgie aiguë <b>commune</b> : pas de drapeau rouge, examen neurologique normal. Pas d'imagerie, antalgiques, <b>maintien de l'activité</b> (le repos au lit retarde la guérison) ; un arrêt court est possible pour un métier physique. Survenue au travail = <b>accident du travail</b>.",
  pec: ["Drapeaux rouges : âge > 50 ans, cancer, fièvre, AEG, douleur nocturne, traumatisme, déficit neurologique, troubles sphinctériens / anesthésie en selle.", "Pas d'imagerie avant 6 semaines si lombalgie commune.", "Paracétamol, AINS courte durée ; éviter le repos au lit.", "Arrêt de travail court si métier physique, reprise précoce encouragée.", "Certificat médical initial AT/MP ; le patient prévient son employeur sous 24 h."],
  pieges: ["Demander une radio ou une IRM.", "Prescrire du repos au lit.", "Oublier le cadre d'accident du travail."],
  refs: "HAS 2019 : prise en charge du patient présentant une lombalgie commune.",
});

C({
  id: 'urg-aes', s: 'urgences', lvl: 'ecos', fmt: 'clinique', sdd: [336, 235, 326],
  short: 'Une infirmière s’est piquée avec une aiguille', title: 'Accident d’exposition au sang (AES)',
  p: ['Laura Petit', 27, 'F'],
  ctx: "Vous êtes interne aux urgences. Il est 22 h. Mme Petit, 27 ans, infirmière, vient de se piquer au doigt avec l'aiguille d'un prélèvement veineux, il y a 30 minutes. Le patient source est hospitalisé dans son service ; son statut sérologique n'est pas connu. Prenez-la en charge.",
  a: {
    motif: "Je me suis piquée avec l'aiguille du prélèvement en recapuchonnant… je sais, il ne faut pas.",
    debut: "Il y a une demi-heure, vers 21 h 30.",
    trauma: "Une aiguille creuse, pleine de sang, ça a traversé le gant. J'ai saigné un peu.",
    vaccins: "Je suis vaccinée contre l'hépatite B, j'ai eu un dosage d'anticorps positif à l'école d'infirmière.",
    gyneco_grossesse: "Non, je ne suis pas enceinte. J'ai un stérilet.",
    traitements: "Rien.",
    allergies: "Pas d'allergie.",
    ex_plaie: "Petite piqûre de la pulpe de l'index gauche, saignement minime.",
    com_annonce: "D'accord… j'ai peur d'avoir attrapé quelque chose.",
  },
  ki: {
    kh_lavage: ['ttt', 'Nettoyer à l’eau et au savon, puis antiseptique (Dakin) 5 minutes, sans faire saigner', "laver|lavage|nettoyer eau|savon;eau savon;dakin;antisept;javel;alcool 70;tremper|trempage;5 minutes;ne pas faire saigner|pas presser", "Je l'ai passé sous l'eau tout de suite. Je n'ai rien mis d'autre."],
    kh_source: ['ttt', 'Statut du patient source : sérologies VIH (test rapide), VHB, VHC avec son accord', "patient source;source;statut patient;serologie|serologies|test patient;test rapide|trod;vih patient;accord patient", "Le service peut lui demander son accord et faire les tests en urgence."],
    kh_risque: ['interro', 'Évaluer le risque (aiguille creuse, sang, profondeur)', "aiguille creuse|pleine;profonde|profond;type aiguille;sang visible|aiguille;quelle aiguille|aiguille comment|piqure comment", "Aiguille creuse, intraveineuse, pleine de sang. La piqûre a saigné."],
    kh_tpe: ['ttt', 'Discuter un traitement post-exposition VIH (au mieux < 4 h, au plus tard 48 h)', "tpe$;traitement post exposition|prophylaxie;antiretrovir;trithérapie|trithérapie|trithe;post exposition;prophylaxie vih", "On le commence tout de suite ? J'ai lu que c'est dur à supporter."],
    kh_vhb: ['interro', 'Vérifier la protection contre l’hépatite B', "hepatite b vaccin|vaccinee|protegee;vhb vaccin|anticorps;anti hbs;vaccinee hepatite;statut vaccinal", "Oui, vaccinée, et j'avais des anticorps."],
    kh_sero: ['para', 'Sérologies de la victime à J0 (VIH, VHB, VHC) et suivi', "serologie|serologies vous|vos|victime|j0|initiale;bilan initial;suivi serologique|sanguin;controle 6 semaines|3 mois", "D'accord pour la prise de sang."],
    kh_at: ['ttt', 'Déclaration d’accident du travail (sous 48 h) et suivi par la médecine du travail', "accident travail;declaration|declarer;medecine travail|medecin travail;at$", "Je dois le déclarer à la DRH ?"],
    kh_prev: ['com', 'Conseils : préservatifs, pas de don du sang pendant le suivi', "preservatif|preservatifs;rapports proteges|protege;don sang;pas donner sang", "D'accord, préservatifs jusqu'à la fin du suivi."],
  },
  fx: {
    tt_atb: { pen: 0.5, why: "Pas d'antibiotique dans un AES." },
  },
  dx: ['accident exposition sang|sang;aes$', 'piqure;exposition', 'Accident d’exposition au sang par piqûre (aiguille creuse), patient source de statut inconnu'],
  g: 'motif, debut:2=Heure de l’accident, kh_risque:2, kh_lavage:3!, kh_source:3!, kh_vhb:2, kh_tpe:3!, kh_sero|bio_serologies:2=Sérologies de la victime à J0 et suivi, gyneco_grossesse, kh_prev, kh_at:2, dx:2',
  voir: "AES = <b>urgence</b> : nettoyage immédiat, puis évaluation du risque selon la blessure et le <b>statut du patient source</b>. Le traitement post-exposition VIH se commence au mieux <b>dans les 4 heures</b> (au plus tard 48 h) si le risque le justifie.",
  pec: ["Ne pas faire saigner ; laver à l'eau et au savon, rincer, puis antiseptique (Dakin ou eau de Javel diluée, alcool 70°) au moins 5 minutes.", "Patient source : sérologies VIH (test rapide), VHB, VHC avec son accord.", "Victime : statut VHB (vaccinée et anti-HBs protecteurs = pas de risque VHB), sérologies à J0.", "TPE VIH discuté avec le médecin référent : si source VIH+ ou de statut inconnu avec facteurs de risque ; à arrêter si le test de la source revient négatif.", "Déclaration d'accident du travail, suivi par la médecine du travail ; préservatifs pendant le suivi."],
  pieges: ["Presser le doigt pour faire saigner.", "Attendre le lendemain pour prendre en charge.", "Oublier de tester le patient source."],
  refs: "HAS / CNS / ANRS 2024 : traitement préventif post-exposition au VIH ; INRS : accidents d'exposition au sang.",
});

C({
  id: 'mg-voyageur', s: 'medgen', lvl: 'debutant', fmt: 'education', sdd: [302, 234, 262],
  short: 'Départ au Mali dans un mois', title: 'Consultation du voyageur (Afrique subsaharienne)',
  p: ['Antoine Morel', 32, 'M'],
  ctx: "Vous êtes externe en médecine générale. M. Morel, 32 ans, sans antécédent, part dans un mois pour 3 semaines au Mali (Bamako puis villages), en séjour humanitaire. Il vient pour « les vaccins et les médicaments ». Conseillez-le.",
  a: {
    motif: "Je pars au Mali dans un mois, je voudrais savoir quels vaccins faire et ce qu'il faut emporter.",
    voyage_contage: "Trois semaines, d'abord Bamako puis des villages, en saison des pluies. Je dormirai chez l'habitant.",
    vaccins: "J'ai mon carnet : DTP fait il y a 8 ans, ROR deux doses. C'est tout.",
    atcd_med: "Rien.",
    allergies: "Aucune.",
    traitements: "Rien.",
    com_questions: "Et si j'ai de la fièvre là-bas ?",
  },
  ki: {
    kt_dest: ['interro', 'Destination, durée, conditions de séjour', "partez|partir|destination|sejour|voyage", "Trois semaines, d'abord Bamako puis des villages, en saison des pluies. Je dormirai chez l'habitant."],
    kt_fj: ['ttt', 'Vaccin contre la fièvre jaune (obligatoire, centre agréé, ≥ 10 jours avant)', "fievre jaune;amaril;stamaril", "Il faut aller dans un centre spécial pour celui-là ?"],
    kt_vaccins: ['ttt', 'Autres vaccins : hépatite A, typhoïde, méningocoque ACYW', "hepatite a;typhoide;typhim|typherix;meningocoque|meningite;rage", "Ça fait beaucoup de piqûres… mais d'accord."],
    kt_palu: ['ttt', 'Chimioprophylaxie du paludisme (atovaquone-proguanil ou doxycycline)', "paludisme|palu traitement|prevent|comprime|chimioprophylaxie;chimioprophylaxie;atovaquone;malarone;doxycycline;antipaludique", "Je dois le prendre tous les jours ?"],
    kt_palu_duree: ['com', 'Expliquer la prise (pendant le repas, jusqu’à 7 j après le retour pour Malarone, 4 semaines pour la doxycycline)', "apres retour;jours apres;semaines apres;7 jours;4 semaines;quatre semaines;pendant repas;meme heure", "D'accord, je le prends au repas et je continue après le retour."],
    kt_moustiques: ['com', 'Protection contre les moustiques (répulsifs, moustiquaire imprégnée, vêtements longs)', "moustique|moustiques;repulsif|repulsifs;moustiquaire;deet;manches longues|vetements|couvrants;impregne|impregnee", "Je n'avais pas pensé à la moustiquaire."],
    kt_hygiene: ['com', 'Hygiène alimentaire et de l’eau (eau en bouteille, « cuit, bouilli, pelé »)', "eau bouteille|capsulee|bouillie|potable;cuit|bouilli|pele;crudites;glacons;lavage mains;hygiene alimentaire|mains", "Bouteilles capsulées et pas de glaçons, compris."],
    kt_fievre: ['com', 'Toute fièvre pendant ou après le retour = paludisme jusqu’à preuve du contraire (consulter en urgence)', "fievre retour|pendant|apres|consulter|urgence;consulter fievre|urgence;palu fievre;fievre palu|paludisme;3 mois", "Même au retour ? Même si j'ai pris le traitement ?"],
    kt_trousse: ['com', 'Trousse de pharmacie (paracétamol, SRO, antiseptique, préservatifs)', "trousse;pharmacie;sro$;rehydratation;paracetamol;preservatif|preservatifs;diarrhee", "Je vais faire une petite trousse."],
  },
  dx: null,
  g: 'motif, voyage_contage|kt_dest:2=Destination, durée, conditions de séjour, vaccins:2=Vaccinations à jour (DTP, ROR), allergies, kt_fj:3!, kt_vaccins:2, kt_palu:3!, kt_palu_duree:2, kt_moustiques:2!, kt_hygiene:2, kt_fievre:3!, kt_trousse',
  voir: "Afrique subsaharienne = zone de paludisme à <i>P. falciparum</i> et de fièvre jaune. Trois piliers : <b>vaccins</b> (fièvre jaune obligatoire), <b>prévention du paludisme</b> (moustiques + chimioprophylaxie), <b>hygiène</b>. Et un message clé : <b>toute fièvre au retour = paludisme jusqu'à preuve du contraire</b>.",
  pec: ["Vaccins : mise à jour du calendrier (DTP), fièvre jaune (centre agréé, au moins 10 jours avant le départ, protection à vie), hépatite A, typhoïde, méningocoque ACYW si saison sèche, rage selon le séjour.", "Paludisme : répulsifs, moustiquaire imprégnée, vêtements couvrants ; atovaquone-proguanil (pendant le séjour + 7 jours) ou doxycycline (+ 4 semaines, photosensibilisante).", "Hygiène de l'eau et des aliments ; SRO pour la diarrhée.", "Fièvre pendant ou dans les 3 mois après le retour : consulter en urgence pour frottis / goutte épaisse."],
  pieges: ["Oublier que la chimioprophylaxie se poursuit après le retour.", "Croire que la chimioprophylaxie protège à 100 %."],
  refs: "Recommandations sanitaires aux voyageurs 2025 (HCSP / BEH) ; Institut Pasteur.",
});

C({
  id: 'annonce-erreur', s: 'medgen', lvl: 'ecos', fmt: 'annonce', sdd: [331, 329, 264],
  short: 'Le traitement prescrit n’était pas le bon dosage', title: 'Annonce d’un dommage associé aux soins (erreur médicamenteuse)',
  p: ['Robert Lambert', 72, 'M'], look: { pain: 0.2 },
  ctx: "Vous êtes interne en médecine polyvalente. M. Lambert, 72 ans, insuffisant rénal (DFG 25 mL/min), est hospitalisé pour une pneumonie. Il a reçu pendant 3 jours une dose d'énoxaparine non adaptée à sa fonction rénale. Il a fait un hématome de la cuisse, sans gravité, qui est surveillé. Votre chef vous demande de lui expliquer ce qui s'est passé.",
  a: {
    com_presentation: "Bonjour docteur. Vous venez pour ma cuisse ? Elle est toute bleue.",
    motif: "J'ai cette énorme tache bleue sur la cuisse, ça me fait peur.",
    com_questions: "Et ça peut se reproduire ? Qu'est-ce que je dois faire maintenant ?",
    com_empathie: "(Il soupire.) Merci de me parler franchement.",
  },
  ki: {
    ke_fait: ['com', 'Expliquer les faits clairement (dose non adaptée au rein)', "dose|dosage pas adapte|adaptee|trop|trop forte|elevee;rein|reins|renal|renale;anticoagulant trop;erreur|erreurs;surdosage;pas bonne dose", "(Il se redresse.) Une erreur ? Comment c'est possible à l'hôpital ?"],
    ke_excuse: ['com', 'Présenter des excuses au nom de l’équipe', "excuse|excuses|desole|desolee;regrette|regrettons;pardon", "(Un temps.) … Au moins vous le reconnaissez."],
    ke_consequence: ['com', 'Expliquer les conséquences et la prise en charge (dose corrigée, surveillance)', "corrige|corrigee|modifie|adapte dose|traitement;surveill|controle prise sang|hemoglobine;hematome resorber|guerir|disparaitre;sans gravite|grave pas;pas danger", "D'accord… donc ça va se résorber."],
    ke_pas_specul: ['com', 'S’en tenir aux faits connus, sans accuser personne', "analyse|analyser;comprendre comment|pourquoi;pas accuser|reproche|chercher coupable;faits connus;enquete;equipe analyser|chercher", "Vous allez chercher pourquoi c'est arrivé ?"],
    ke_declarer: ['ttt', 'Déclarer l’événement indésirable (amélioration des pratiques)', "declarer|declaration|signaler|signalement evenement|indesirable;evenement indesirable;ei$|eig$;qualite|gestion risques;eviter recommence|reproduise", "Bien. Que ça n'arrive pas à quelqu'un d'autre."],
    ke_interloc: ['com', 'Proposer un interlocuteur et un nouvel entretien', "revoir|reviendrai|repasse|repasser;interlocuteur;chef|senior|medecin responsable;questions plus tard|autre moment;famille|fille|fils parler", "Ma fille vient ce soir, vous pourrez lui expliquer ?"],
    ke_droits: ['com', 'Informer de ses droits (dossier médical, médiation, CCI)', "dossier medical;droit|droits;mediat|mediateur|mediation;cci|commission conciliation;usagers;recours;plainte", "D'accord. Je ne pense pas porter plainte, mais c'est bon à savoir."],
  },
  fx: {
    tt_retour_domicile: { pen: 1, why: "Il est hospitalisé ; la station est une annonce, pas une sortie." },
  },
  dx: null,
  g: 'com_presentation, com_identite, motif=Partir de ce que le patient a constaté, ke_fait:3!, ke_excuse:2!, com_empathie:2=Accueillir l’émotion (colère, inquiétude), ke_consequence:2!, ke_pas_specul:2, ke_declarer:2, ke_interloc:2, ke_droits:2, com_questions:2',
  voir: "L'annonce d'un dommage associé aux soins est un <b>devoir</b> (loi du 4 mars 2002) : dans les 15 jours, dire <b>ce qui s'est passé</b>, présenter des <b>excuses</b>, expliquer les <b>conséquences</b> et la prise en charge, sans accuser ni spéculer.",
  pec: ["Préparer l'entretien avec le senior, lieu calme, proposer un proche.", "Faits clairs et compréhensibles, excuses de l'équipe, conséquences et prise en charge (dose adaptée au DFG, surveillance de l'hémoglobine et de l'hématome).", "Pas d'accusation ni de spéculation : une analyse sera faite.", "Déclaration de l'événement indésirable ; EIG grave → ARS.", "Proposer un nouvel entretien, un interlocuteur, informer des droits (dossier médical, médiateur, commission des usagers, CCI)."],
  pieges: ["Minimiser ou cacher l'erreur.", "Accuser un collègue.", "Promettre une indemnisation."],
  refs: "HAS 2011 : annonce d'un dommage associé aux soins ; loi n° 2002-303 (art. L1142-4 CSP).",
});

C({
  id: 'pedia-educ-nourrisson', s: 'pedia', lvl: 'debutant', fmt: 'education', sdd: [318, 265, 323, 296],
  short: 'Consultation des 2 mois d’un premier bébé', title: 'Prévention de la mort inattendue du nourrisson et conseils des 2 mois',
  p: ['Léa', 0, 'F', '2 mois'], sp: 'Mère',
  ctx: "Vous êtes interne en pédiatrie de ville. Léa, 2 mois, vient avec sa mère pour la consultation systématique des 2 mois. L'examen clinique est normal, la croissance aussi. La maman a quelques questions. Donnez-lui les conseils de prévention adaptés.",
  a: {
    motif: "C'est le rendez-vous des 2 mois. Tout va bien, mais j'ai plein de questions !",
    ped_alimentation: "Je l'allaite, toutes les 3 heures environ. Elle prend bien.",
    sg_sommeil: "Elle dort dans notre lit, sur le ventre, c'est là qu'elle dort le mieux. Avec un petit coussin pour la caler.",
    tabac: "Mon conjoint fume, mais sur le balcon.",
    vaccins: "Rien encore. On doit faire les vaccins aujourd'hui ?",
    mode_vie: "On vit en appartement. Il fait chaud chez nous, on chauffe à 23.",
    ped_comportement: "Elle pleure beaucoup le soir, parfois une heure… Mon conjoint s'énerve un peu.",
    com_questions: "Et elle peut regarder la télé avec nous le soir ? Ça la calme.",
  },
  ki: {
    kn_couchage: ['interro', 'Conditions de couchage', "dort|dorment|dormir|couchez|couche|couchee;sommeil", "Elle dort dans notre lit, sur le ventre, c'est là qu'elle dort le mieux. Avec un petit coussin pour la caler."],
    kn_dos: ['com', 'Coucher sur le dos, toujours', "dos coucher|couchee|dormir|toujours;sur dos;position dos;pas ventre|cote", "Sur le dos ? Mais elle va s'étouffer si elle régurgite ?"],
    kn_lit: ['com', 'Dans son propre lit, dans la chambre des parents (≥ 6 mois), pas dans le lit parental', "propre lit;son lit;berceau|lit bebe;pas lit parents|parental;chambre parents|votre chambre;cododo;partage lit", "D'accord, on va remettre le berceau dans notre chambre."],
    kn_literie: ['com', 'Matelas ferme, pas d’oreiller, de couette, de tour de lit ni de cale-bébé : gigoteuse', "oreiller;coussin;couette;couverture;peluche|peluches;tour lit;cale bebe;gigoteuse|turbulette;sac couchage;matelas ferme;rien lit", "Même pas le petit coussin ?"],
    kn_temp: ['com', 'Chambre à 18-20 °C, ne pas trop couvrir', "temperature|chauffe|chambre 18|19|20;18 20|19 degres|20 degres;trop couvrir|chaud|couvert", "On chauffe trop alors."],
    kn_tabac: ['com', 'Pas de tabac dans l’environnement (aide au sevrage pour le conjoint)', "tabac|fumer|fume|cigarette;fumee;sevrage|arret tabac", "Je lui en parlerai, il essaie d'arrêter."],
    kn_rgo: ['com', 'Rassurer : les régurgitations ne justifient pas le couchage sur le ventre', "regurg|regurgitations|regurgite;etouffer pas|risque pas;reflexe protection|deglutition", "Ah, elle sait se protéger toute seule ?"],
    kn_secoue: ['com', 'Pleurs : ne jamais secouer, la poser en sécurité et s’éloigner', "secouer|secoue|secoues;bebe secoue;poser|coucher lit sortir;s eloigner|sortir piece|chambre;craquer|enerve|enerver;pleurs", "C'est important que mon conjoint entende ça."],
    kn_ecrans: ['com', 'Pas d’écran avant 3 ans', "ecran|ecrans|television|tele|tablette|telephone;3 ans;trois ans", "D'accord, pas de télé pour elle."],
    kn_vaccins: ['ttt', 'Vaccins des 2 mois (hexavalent, pneumocoque, ± méningocoque, rotavirus) et vitamine D', "vaccin|vaccins|vacciner;hexavalent;pneumocoque;meningocoque;rotavirus;vitamine d", "D'accord, on les fait aujourd'hui."],
  },
  dx: null,
  g: 'motif, sg_sommeil|kn_couchage:2=Conditions de couchage, tabac:2=Tabagisme dans l’entourage, ped_comportement, kn_dos:3!, kn_lit:2!, kn_literie:2!, kn_temp, kn_tabac:2, kn_rgo, kn_secoue:3!, kn_ecrans, kn_vaccins:2',
  voir: "La mort inattendue du nourrisson est maximale entre 1 et 6 mois. Le message clé : <b>sur le dos, dans son lit, dans la chambre des parents, sans rien autour</b>. Et devant des pleurs : <b>ne jamais secouer</b>.",
  pec: ["Couchage sur le dos, dans un lit à barreaux, matelas ferme, gigoteuse ; sans oreiller, couette, tour de lit ni cale-bébé.", "Dans la chambre des parents, idéalement jusqu'à 6 mois, mais pas dans leur lit.", "Chambre à 18-20 °C, pas de tabac.", "Pleurs : les poser en sécurité et s'éloigner si l'on est à bout ; ne jamais secouer.", "Vaccins des 2 mois, vitamine D, pas d'écran avant 3 ans."],
  pieges: ["Accepter le couchage sur le ventre « parce qu'elle régurgite ».", "Oublier de parler du bébé secoué alors qu'il y a des pleurs."],
  refs: "HAS 2007 : mort inattendue du nourrisson ; Santé publique France ; calendrier vaccinal 2025.",
});

C({
  id: 'psy-sdt', s: 'psy', lvl: 'ecos', fmt: 'annonce', sdd: [240, 114, 124],
  short: 'Sa mère ne comprend pas pourquoi il doit rester', title: 'Expliquer des soins psychiatriques à la demande d’un tiers (SDT)',
  p: ['Martine Faure', 56, 'F'],
  ctx: "Vous êtes interne en psychiatrie. Le fils de Mme Faure, Hugo, 24 ans, a été amené aux urgences : il ne dort plus depuis 5 jours, se dit poursuivi par des voisins qui « veulent le tuer » et a cassé la porte d'un appartement. Il refuse les soins. Le psychiatre estime qu'une hospitalisation sans son consentement est nécessaire. Expliquez la situation et la procédure à sa mère, Mme Faure.",
  a: {
    com_presentation: "Bonjour docteur. Où est mon fils ? Qu'est-ce qui se passe ?",
    motif: "Il dit que les voisins veulent le tuer… Il n'est plus lui-même depuis des jours.",
    atcd_med: "Il n'a jamais été suivi en psychiatrie. Il fume beaucoup de cannabis depuis le lycée.",
    drogues: "Du cannabis, tous les jours, depuis des années.",
    com_questions: "Mais… s'il ne veut pas, vous n'avez pas le droit de le garder, non ?",
    com_empathie: "(Elle pleure.) Je n'aurais jamais imaginé ça…",
  },
  ki: {
    kp_etat: ['com', 'Expliquer l’état de son fils (trouble psychotique, danger) avec des mots simples', "delire|delirant|delirante;psychotique|psychose;malade|maladie psychiatrique;persuade|croit;realite;danger|dangereux", "Donc il est vraiment malade… ce n'est pas juste la fatigue."],
    kp_conditions: ['com', 'Conditions : troubles empêchant de consentir + soins immédiats nécessaires', "consentir|consentement;pas capable|capacite accepter|decider;soins immediats|urgents;besoin soins;refuse soins|soigner", "Je comprends… il ne se rend pas compte qu'il est malade."],
    kp_tiers: ['com', 'Rôle du tiers : une demande écrite manuscrite, datée et signée', "demande ecrite|manuscrite|signee;ecrire demande;tiers;vous demander|signer;lettre", "C'est moi qui dois signer ? Il va m'en vouloir…"],
    kp_certif: ['com', 'Deux certificats médicaux (ou un seul en urgence)', "certificat|certificats;deux medecins;deux certificats;urgence seul certificat", "D'accord, ce n'est pas qu'une décision de moi."],
    kp_obs: ['com', 'Période d’observation de 72 h, certificats à 24 h et 72 h', "72;observation;24 heures|h;trois jours", "Donc on refait le point dans trois jours."],
    kp_jld: ['com', 'Contrôle par le juge des libertés (avant 12 jours) et droits du patient', "juge|jld;liberte|libertes;12 jours;droits|droit;avocat;recours", "Il y a un juge ? Ça me rassure un peu, qu'il y ait un contrôle."],
    kp_culpa: ['com', 'Déculpabiliser : demander des soins, c’est le protéger', "proteger|protege;pas trahir|trahison;aider|aidez;pas faute;bonne decision;soigner", "Merci de me dire ça."],
    kp_levee: ['com', 'Expliquer que les soins peuvent évoluer (programme de soins, levée)', "levee|lever;sortie|sortir;programme soins;ambulatoire;mesure arreter|fin;durera|temps", "Donc ce n'est pas pour toujours."],
  },
  dx: null,
  g: 'com_presentation, motif=Écouter ce que la mère a observé, drogues=Consommation de cannabis, kp_etat:2!, kp_conditions:3!, kp_tiers:3!, kp_certif:2, kp_obs:2, kp_jld:2, kp_culpa:2, com_empathie:2, kp_levee, com_questions:2',
  voir: "Les soins psychiatriques à la demande d'un tiers (SDT) supposent deux conditions : des <b>troubles mentaux rendant impossible le consentement</b> et un état imposant des <b>soins immédiats</b> avec une surveillance. Le tiers écrit une demande manuscrite ; deux certificats (un seul en cas d'urgence avec risque grave pour l'intégrité du patient).",
  pec: ["Écouter la mère et accueillir son émotion.", "Expliquer la maladie (épisode psychotique aigu probable, cannabis), le danger, le besoin de soins.", "Procédure : demande manuscrite du tiers, 2 certificats circonstanciés (le 1er par un médecin extérieur à l'établissement) ; en urgence, 1 seul certificat (SDT-U).", "72 h d'observation (certificats à 24 h et 72 h), puis décision du psychiatre ; contrôle systématique par le juge des libertés avant 12 jours.", "Droits du patient (information, recours, avocat) ; le tiers peut demander la levée ; évolution possible vers un programme de soins."],
  pieges: ["Promettre que son fils sortira vite.", "Ne pas expliquer le contrôle du juge.", "Laisser la mère culpabiliser."],
  refs: "Loi du 5 juillet 2011, modifiée en 2013 (art. L3212-1 CSP) ; HAS 2018 : soins sans consentement.",
});

C({
  id: 'interne-educ-dt1', s: 'interne', lvl: 'ecos', fmt: 'education', sdd: [280, 49, 208],
  short: 'Il vient d’apprendre qu’il a un diabète de type 1', title: 'Éducation d’un jeune diabétique de type 1 (insuline, hypoglycémie)',
  p: ['Nathan Roussel', 20, 'M'],
  ctx: "Vous êtes interne en endocrinologie. Nathan, 20 ans, étudiant, a été hospitalisé il y a 3 jours pour une acidocétose révélant un diabète de type 1. Il sort demain sous insuline (schéma basal-bolus, stylos). Faites avec lui la séance d'éducation avant sa sortie.",
  a: {
    motif: "On m'a dit que j'allais devoir me piquer toute ma vie… je ne sais pas trop par où commencer.",
    mode_vie: "Je suis en licence, je fais du foot deux fois par semaine, je sors le week-end.",
    alcool: "Je bois en soirée, le week-end.",
    profession: "Étudiant. J'ai le permis.",
    com_questions: "Et le foot, je peux continuer ?",
  },
  ki: {
    ki_savoir: ['com', 'Partir de ce qu’il sait / ressent', "savez;compris;ressentez|ressenti;inquiete|inquiet;comment vivez|prenez", "J'ai compris que mon pancréas ne fait plus d'insuline. C'est tout."],
    ki_schema: ['com', 'Expliquer basal (lente, 1 fois/j) et bolus (rapide avant chaque repas)', "lente;rapide;basale|basal;bolus;avant repas|chaque repas;une fois jour", "La lente pour le fond, la rapide pour les repas. D'accord."],
    ki_glucides: ['com', 'Adapter la dose rapide aux glucides du repas', "glucides;sucres lents|rapides;quantite manger|repas;adapter dose|doses;insulinotherapie fonctionnelle;ratio", "Donc si je mange plus de pâtes, je fais un peu plus de rapide."],
    ki_auto: ['com', 'Autosurveillance : capteur ou glycémies capillaires, objectifs', "capteur|freestyle|dexcom|mesure continue;glycemie capillaire|doigt;surveill glycemie;objectif|objectifs;carnet", "Le capteur sur le bras, je le scanne c'est ça ?"],
    ki_hypo_signes: ['com', 'Signes d’hypoglycémie (sueurs, tremblements, faim, palpitations, troubles du comportement)', "signes hypo|hypoglycemie;sueurs;trembl;faim;palpitations;malaise hypo", "Je l'ai eu hier : je tremblais et j'avais super faim."],
    ki_resucrage: ['com', 'Resucrage : 15 g de sucre rapide (3 morceaux), recontrôle à 15 min', "resucr;sucre|sucres morceaux|rapide;15 g|15 grammes;3 morceaux|trois morceaux;jus fruit;coca|soda", "Trois morceaux de sucre, puis je recontrôle."],
    ki_glucagon: ['com', 'Glucagon pour l’entourage en cas d’hypoglycémie sévère', "glucagon|baqsimi;entourage|amis|colocataires injecter|savoir;inconscient|perte connaissance", "Je montrerai à mes colocs."],
    ki_cetose: ['com', 'Cétonémie si glycémie > 2,5 g/L, et ne jamais arrêter la lente', "cetone|cetonemie|cetose;2 5|250;jamais arreter|sauter lente|basale;malade|vomissements insuline", "Même si je vomis, je garde la lente, compris."],
    ki_sport: ['com', 'Sport et alcool : risque d’hypoglycémie, adapter', "sport|foot|effort;alcool hypo|hypoglycemie;soiree|soirees;collation;baisser dose", "Je baisse la rapide avant le match et je prends une collation."],
    ki_permis: ['com', 'Conduite : contrôler la glycémie avant de conduire', "conduire|conduite|volant|permis|voiture", "D'accord, je vérifie avant de prendre la voiture."],
  },
  dx: null,
  g: 'motif, ki_savoir:2, mode_vie:2=Mode de vie (sport, alcool, repas), ki_schema:2!, ki_glucides:2, ki_auto:2, ki_hypo_signes:2!, ki_resucrage:3!, ki_glucagon:2, ki_cetose:2!, ki_sport:2, ki_permis, com_questions',
  voir: "L'éducation thérapeutique d'un diabétique de type 1 tient en quelques messages vitaux : <b>insuline basale + bolus</b> adaptés aux glucides, <b>reconnaître et resucrer une hypoglycémie</b>, <b>glucagon</b> pour l'entourage, et <b>ne jamais arrêter l'insuline lente</b> (risque d'acidocétose).",
  pec: ["Partir du vécu et des connaissances du patient.", "Schéma basal-bolus, technique d'injection (rotation des sites), insulinothérapie fonctionnelle.", "Autosurveillance (capteur), objectifs glycémiques, HbA1c < 7 %.", "Hypoglycémie : signes, resucrage 15 g, recontrôle 15 min ; glucagon pour l'entourage.", "Hyperglycémie > 2,5 g/L : cétonémie ; ne jamais arrêter la basale.", "Sport, alcool, conduite, voyages ; suivi diabétologique, dépistage des complications."],
  pieges: ["Faire un cours magistral.", "Oublier l'hypoglycémie et le glucagon.", "Dire d'arrêter l'insuline quand il ne mange pas."],
  refs: "SFD 2023 : diabète de type 1 ; HAS : éducation thérapeutique du patient.",
});

C({
  id: 'interne-interp-lipides', s: 'interne', lvl: 'ecos', fmt: 'interpretation', sdd: [195, 252, 324],
  short: 'Bilan lipidique d’un homme hypertendu et fumeur', title: 'Interprétation : hypercholestérolémie et risque cardiovasculaire',
  p: ['Jean-Pierre Collin', 58, 'M'], sp: 'Examinateur',
  ctx: "Station d'interprétation. M. Collin, 58 ans, fumeur (30 paquets-années), hypertendu traité, sans antécédent cardiovasculaire, vous apporte son bilan lipidique à jeun. Analysez-le à voix haute, concluez et proposez la conduite à tenir.",
  docs: [['Bilan lipidique (à jeun)', `<table>
    <tr><th>Paramètre</th><th></th><th>Repère</th></tr>
    <tr><td>Cholestérol total</td><td class="ab">2,80 g/L</td><td></td></tr>
    <tr><td>HDL-cholestérol</td><td>0,45 g/L</td><td>&gt; 0,40</td></tr>
    <tr><td>Triglycérides</td><td>1,50 g/L</td><td>&lt; 1,50</td></tr>
    <tr><td>LDL-cholestérol (calculé)</td><td class="ab">2,05 g/L</td><td>selon le risque</td></tr>
    <tr><td>Glycémie à jeun</td><td>0,98 g/L</td><td>&lt; 1,10</td></tr>
    <tr><td>Créatinine</td><td>82 µmol/L</td><td></td></tr>
  </table>`]],
  a: { com_annonce: NOTE2 },
  ki: {
    il_ldl: ['raison', 'LDL élevé (2,05 g/L)', "ldl eleve|haut|augmente|2|2 05;hypercholesterol;cholesterol eleve|haut", NOTE2],
    il_friedewald: ['raison', 'Vérifier le calcul de Friedewald (TG < 3,4 g/L : calcul valide)', "friedewald;calcul|calcule ldl|valide;ct moins hdl|tg 5;triglycerides 5", NOTE2],
    il_hdl_tg: ['raison', 'HDL et triglycérides normaux', "hdl normal|correct|bon;triglycerides normaux|normal|limite", NOTE2],
    il_secondaire: ['para', 'Éliminer une cause secondaire (TSH, glycémie, fonction rénale, bilan hépatique)', "cause secondaire|secondaires;tsh|hypothyroidie;hepatique|transaminases;proteinurie|syndrome nephrotique;medicament cause", NOTE2],
    il_risque: ['raison', 'Évaluer le risque cardiovasculaire global (SCORE2 : tabac, HTA, âge)', "risque cardiovasculaire|global;score2|score;facteurs risque;tabac hta|hypertension;risque eleve|tres eleve|intermediaire", NOTE2],
    il_cible: ['raison', 'Fixer une cible de LDL (< 0,70 g/L si risque élevé, < 0,55 si très élevé)', "cible|objectif ldl|ldl inferieur|0 7|0 70|0 55;ldl cible|objectif", NOTE2],
    il_mhd: ['ttt', 'Règles hygiéno-diététiques et arrêt du tabac', "arret tabac;tabac arreter|sevrage;regime|alimentation|diet;activite physique;mode vie;mediterraneen", NOTE2],
    il_statine: ['ttt', 'Statine (atorvastatine ou rosuvastatine)', "statine|statines;atorvastatine|tahor;rosuvastatine|crestor;simvastatine;pravastatine", NOTE2],
    il_suivi: ['ttt', 'Contrôle du bilan lipidique et des transaminases à 6-12 semaines (CPK si douleurs musculaires)', "controle|recontroler bilan|ldl|lipidique;6 semaines|8 semaines|12 semaines|3 mois|2 mois;transaminases controle|surveillance;cpk|ck$;douleurs musculaires|myalgies", NOTE2],
  },
  dx: ['hypercholesterolemie|dyslipidemie;hypercholesterolemie risque', 'cholesterol|dyslipidemie', 'Hypercholestérolémie isolée (LDL 2,05 g/L) chez un patient à risque cardiovasculaire élevé'],
  g: 'il_ldl:2!, il_friedewald:2, il_hdl_tg, il_secondaire:2, il_risque:3!, il_cible:2!, il_mhd:2!, il_statine:2!, il_suivi:2, dx:2',
  voir: "On n'interprète pas un LDL seul : on le rapporte au <b>risque cardiovasculaire global</b> (SCORE2 en prévention primaire). Fumeur hypertendu de 58 ans avec un LDL > 1,9 g/L = risque au moins élevé → cible <b>LDL < 0,70 g/L</b> et baisse d'au moins 50 % (< 0,55 g/L si très élevé) : règles hygiéno-diététiques + statine.",
  pec: ["LDL calculé par Friedewald (CT – HDL – TG/5), valide si TG < 3,4 g/L.", "Éliminer une cause secondaire : hypothyroïdie, cholestase, syndrome néphrotique, médicaments.", "Estimer le risque (SCORE2), fixer la cible de LDL : < 1,16 g/L si risque faible, < 1,0 si modéré, < 0,70 si élevé, < 0,55 si très élevé.", "LDL > 1,9 g/L : penser à l'hypercholestérolémie familiale (antécédents familiaux, xanthomes, arc cornéen).", "Arrêt du tabac, alimentation de type méditerranéen, activité physique.", "Statine d'intensité adaptée ; contrôle du LDL et des transaminases à 6-12 semaines, CPK si symptômes musculaires."],
  pieges: ["Interpréter le LDL sans évaluer le risque global.", "Oublier le sevrage tabagique, levier majeur.", "Doser les CPK systématiquement sans symptôme."],
  refs: "ESC/EAS 2019 (mise à jour 2025) : dyslipidémies (la fiche HAS de 2017 a été retirée en 2018).",
});
