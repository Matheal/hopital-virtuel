// Bibliothèque commune des actions reconnues dans toutes les stations.
// Chaque cas clinique fournit ses propres réponses / résultats ; à défaut, la réponse "def" est utilisée.
const CATS = {
  com: { label: 'Communication', icon: '🤝' },
  interro: { label: 'Interrogatoire', icon: '🗣️' },
  exam: { label: 'Examen clinique', icon: '🩺' },
  para: { label: 'Examens complémentaires', icon: '🧪' },
  raison: { label: 'Raisonnement', icon: '🧠' },
  ttt: { label: 'Prise en charge', icon: '💉' },
  ecrit: { label: 'Rédaction', icon: '📝' },
};

const INTENTS = [];
function I(id, cat, label, kw, def, opts = {}) { INTENTS.push({ id, cat, label, kw, def, ...opts }); }

// ───────── Communication ─────────
I('com_presentation', 'com', 'Se présenter (nom, fonction)', 'bonjour;bonsoir;mappelle$;externe|etudiant|etudiante|interne|stagiaire', 'Bonjour.');
I('com_identite', 'com', "Vérifier l'identité du patient", 'appelez comment|nom|prenom;confirmer|verifier|verifie|decliner|confirmez identite;son|votre identite$;nom$;prenom;naissance;quel age$;age$', "Je m'appelle {name}, j'ai {age}.");
I('com_hygiene', 'com', 'Hygiène des mains (SHA)', 'lave mains;lavage mains;friction;sha$;hydroalcool;solution hydro', '(Vous réalisez une friction hydro-alcoolique des mains.)', { who: 'narrator' });
I('com_consentement', 'com', "Demander l'accord avant l'examen", 'accord$;permet|permettez|autorisez;vais examiner;puis examiner', "Oui, allez-y.");
I('com_annonce', 'com', 'Expliquer / annoncer le diagnostic et la suite', 'explique|expliquer|expliquons;annonce|annoncer;resume|resumer|recapitul;allons traiter|soigner|hospitaliser|operer|surveiller|realiser;allez hospitalise|hospitalisee|opere|operee|traite|traitee|soigne|soignee|rester;va falloir;agit$;diagnostic;resultats montrent|retrouvent|confirment;examens montrent|retrouvent|confirment;souffrez$;atteint$|atteinte$;mauvaise nouvelle;nouvelle annoncer', "D'accord… Merci de m'expliquer.");
I('com_questions', 'com', 'Vérifier la compréhension / laisser poser des questions', 'questions$;compris$;comprenez;clair$', "Non, c'est clair, merci.");
I('com_empathie', 'com', 'Empathie / réassurance', 'comprends$;inquiet|inquiete|inquietude|angoisse|stresse;rassur;occupe vous;occuper vous', "Merci… ça me rassure un peu.");

// ───────── Interrogatoire ─────────
I('motif', 'interro', 'Motif de consultation', 'amene|amenez|amenes;motif;raison venue;passe$;arrive$;consultez|consulter;probleme$;racontez|raconter;aider', "Je ne me sens pas bien.");
I('debut', 'interro', 'Date / heure de début', 'quand$;depuis;debut|debute;commence|commencer|commencee;combien temps;quelle heure;heure$;derniere fois normal|bien', "Depuis ce matin.");
I('mode_debut', 'interro', "Mode d'installation (brutal / progressif)", 'brutal|brutalement|soudain|soudainement;progressif|progressivement;coup$;installe', "Plutôt progressivement.");
I('localisation', 'interro', 'Localisation de la douleur', 'ou$ mal;ou$ douleur;ou$ situe;localis;montrer|montrez;endroit;ou$ exactement', "Je ne saurais pas trop dire.");
I('irradiation', 'interro', 'Irradiation', 'irradi;diffuse;propage;descend;remonte;ailleurs;part quelque', "Non, ça reste au même endroit.");
I('caractere', 'interro', 'Type de douleur', 'type douleur;type mal;comment$ mal|douleur;quel genre|sorte mal|douleur;comme$;ressemble;serre|serrement|etau|oppress|brulure|pique|poignard|crampe;decrire|decrivez|decrire;caracter', "C'est difficile à décrire.");
I('intensite', 'interro', 'Intensité (EVA)', 'intensite;echelle visages|visage|douleur;visages$;eva$;note|noter;fort$|forte$;10$', "Je dirais 5 sur 10.");
I('facteurs', 'interro', 'Facteurs aggravants / calmants', 'soulage|calme|aggrave|augmente|diminue|ameliore;position douleur|mal;effort$;inspir|respirez fort;declenche douleur|mal;bougez|bouger mal', "Rien de particulier.");
I('deja', 'interro', 'Épisodes antérieurs', 'deja$;premiere fois;auparavant;episode precedent;avant ca;deja arrive', "Non, c'est la première fois.");
I('sg_fievre', 'interro', 'Fièvre / frissons', 'fievre;temperature;frisson;febri;chaud$', "Non, pas de fièvre.");
I('sg_toux', 'interro', 'Toux / expectorations', 'toux;tousse|toussez|tousser;cracha|crachez|expector', "Non, je ne tousse pas.");
I('sg_dyspnee', 'interro', 'Dyspnée', 'essouffl;souffle$;dyspn;respirer|respirez;respiration;etouff;mal respir', "Non, je respire normalement.");
I('sg_palpitations', 'interro', 'Palpitations', 'palpit;coeur bat;bat vite;coeur emball', "Non.");
I('sg_malaise', 'interro', 'Malaise / perte de connaissance', 'malaise;evanoui;perte connaissance;connaissance;syncope;tombe$|tombee;tete tourne;vertige', "Non, pas de malaise.");
I('sg_sueurs', 'interro', 'Sueurs', 'sueur;transpir;moite', "Non.");
I('sg_nausees', 'interro', 'Nausées / vomissements', 'nausee|nauseeu;vomi;envie vomir;ecoeur', "Non, pas de nausées.");
I('sg_cephalees', 'interro', 'Céphalées', 'tete$ mal|maux;cephal;migraine;mal|maux tete;douleur tete;plaint tete', "Non, pas de mal de tête.");
I('sg_neuro', 'interro', 'Signes neurologiques', 'faiblesse;paralys;engourd;fourmill;parler|parole;vision|voir$|vue$;bouger bras|jambe;deficit;bouche travers', "Non, rien de ce côté-là.");
I('sg_convuls', 'interro', 'Convulsions', 'convuls;crise$;tremble|tremblement;epilep;morsure langue', "Non.");
I('sg_digestif', 'interro', 'Transit / signes digestifs', 'diarrh;selles;transit;constip;gaz$;melena', "Non, le transit est normal.");
I('sg_urinaire', 'interro', 'Signes fonctionnels urinaires', 'urin;pipi;miction;mictionnel;vessie;brule uriner', "Non, rien de particulier.");
I('sg_hemorragie', 'interro', 'Saignements', 'saign;sang$;metrorr;hemorr', "Non, pas de saignement.");
I('sg_cutane', 'interro', 'Signes cutanés', 'bouton;rougeur;plaque;demange|demangeaison;gratte;urticaire;eruption;tache$|taches$', "Non, rien sur la peau.");
I('sg_oedeme', 'interro', 'Œdèmes / jambes gonflées', 'gonfl jambe|cheville|pied;oedeme;enfle;jambes lourdes', "Non.");
I('sg_aeg', 'interro', 'AEG (poids, appétit, asthénie)', 'poids;maigri;amaigr;fatigue|fatigu;asthenie;appetit;anorexie', "Non, pas de changement de ce côté-là.");
I('sg_gorge', 'interro', 'Gorge / voix / déglutition', 'gorge;avaler|deglut;voix$;levre|levres;langue$', "Non, la gorge ça va.");
I('atcd_med', 'interro', 'Antécédents médicaux', 'antecedent|antecedents|atcd$;maladie|malade|maladies;probleme sante;suivi$|suivie$;chronique', "Non, rien de particulier.");
I('fdr_cv', 'interro', 'Facteurs de risque cardiovasculaire', 'diabete|diabetique;hypertension|tension$;cholesterol;facteur risque;cardiovasc', "Non, pas que je sache.");
I('atcd_chir', 'interro', 'Antécédents chirurgicaux', 'opere|operee|operation;chirurg;intervention;antecedent|antecedents|atcd$ chirurg|operatoire|operation;deja opere|operee|operation|chirurg|intervention', "Non, jamais opéré.");
I('atcd_fam', 'interro', 'Antécédents familiaux', 'famille;familial|familiaux;parents$;pere$;mere$;frere|soeur;hereditaire', "Rien de particulier dans la famille.");
I('traitements', 'interro', 'Traitements en cours', 'traitement|traitements;medicament|medicaments;prenez;cachet', "Non, je ne prends rien.");
I('allergies', 'interro', 'Allergies', 'allerg', "Non, pas d'allergie connue.");
I('tabac', 'interro', 'Tabac', 'fum;tabac|tabagisme;cigarette;clope;paquet', "Non, je ne fume pas.");
I('alcool', 'interro', 'Alcool', 'alcool;bois$|buvez;vin$;biere;verres$', "Rarement.");
I('drogues', 'interro', 'Autres toxiques', 'drogue;cannabis;joint$;cocaine;substance', "Non.");
I('profession', 'interro', 'Profession', 'travail|travaillez;metier;profession;boulot;faites vie', "Je travaille dans un bureau.");
I('mode_vie', 'interro', 'Mode de vie / autonomie', 'vivez;seul$|seule$;habitez;domicile vie;entourage;marie|mariee;enfants;autonome|autonomie', "Je vis en couple, je suis autonome.");
I('gyneco_ddr', 'interro', 'Date des dernières règles', 'regles;ddr$;cycle;menstru', "Il y a environ trois semaines.");
I('gyneco_contraception', 'interro', 'Contraception', 'contracept;pilule;sterilet;diu$;implant;preservatif', "La pilule.");
I('gyneco_grossesse', 'interro', 'Possibilité de grossesse', 'enceinte;grossesse;retard regles', "Non, je ne pense pas.");
I('gyneco_rapports', 'interro', 'Rapports / IST', 'rapport|rapports;sexuel|sexuels;partenaire;ist$;mst$;infection sexuel', "Oui, avec mon partenaire habituel.");
I('vaccins', 'interro', 'Vaccinations', 'vaccin;carnet', "Je crois être à jour.");
I('voyage_contage', 'interro', 'Voyage / contage', 'voyage;etranger;contage;entourage malade;autour malade;creche;ecole;garde$', "Non, rien de particulier.");
I('immobilisation', 'interro', 'Immobilisation récente', 'immobil;alite;platre;long trajet;avion', "Non.");
I('dernier_repas', 'interro', 'Dernier repas', 'dernier repas;mange quand;derniere fois mange;mange$;manger$', "Ce midi, normalement.");
I('ped_alimentation', 'interro', 'Alimentation du nourrisson', 'biberon|biberons;tetee|tetees;alimentation;boit$|boire$;quantite', "Il mange normalement.");
I('ped_couches', 'interro', 'Diurèse (couches)', 'couche|couches;mouille', "Oui, comme d'habitude.");
I('ped_comportement', 'interro', 'Comportement / tonus', 'comportement;tonique;joue$|jouer;sourit;somnolent;grognon|ronchon|geignard;reveille|eveille;habitude comme', "Il est comme d'habitude.");
I('ped_apnee', 'interro', 'Apnées / cyanose', 'apnee;arrete respirer;pause respir;bleu$;cyanos', "Non, jamais.");
I('ped_naissance', 'interro', 'Terme / naissance', 'terme$;prematur;accouchement;naissance passee', "Né à terme, sans problème.");

// ───────── Examen clinique ─────────
I('ex_examen', 'exam', 'Examen clinique', 'examine|examiner|examen clinique', 'Que souhaitez-vous examiner précisément ? (ex. « j\'ausculte les poumons », « je palpe l\'abdomen »)', { clarify: true, who: 'narrator' });
I('ex_constantes', 'exam', 'Constantes / scope', 'constante|constantes;prend|prendre|mesure|mesurer tension;prise tension;scope|scoper;monitor;saturation|spo2;frequence cardiaque|respiratoire;pouls$;prend|prendre temperature;parametres vitaux', '');
I('ex_inspection', 'exam', 'Inspection / aspect général', 'inspect;regarde patient|patiente|enfant;observe;aspect general;teint;paleur|pale$;marbr;cyanose', 'Pas d\'anomalie particulière à l\'inspection.');
I('ex_auscult', 'exam', 'Auscultation', 'ausculte|ausculter|auscultation;stethoscope', '', { alias: ['ex_ac', 'ex_ap'] });
I('ex_ac', 'exam', 'Auscultation cardiaque', 'auscult coeur|cardiaque;ecoute coeur;bruits coeur;souffle cardiaque', 'Bruits du cœur réguliers, pas de souffle.');
I('ex_ap', 'exam', 'Auscultation pulmonaire', 'auscult poumon|poumons|pulmonaire|respiratoire;ecoute poumon|poumons;murmure;crepitant;sibilant;percussion thorax|thoracique', 'Murmure vésiculaire symétrique, pas de bruit surajouté.');
I('ex_abdo', 'exam', 'Examen de l\'abdomen', 'percute|percuter|percussion ventre|abdomen|abdo;palpe|palper|palpation ventre|abdomen|abdo;examine|examiner|examen ventre|abdomen|abdo|abdominal;defense;contracture;mcburney;murphy;blumberg;psoas', 'Abdomen souple, dépressible, indolore.');
I('ex_lombaires', 'exam', 'Fosses lombaires', 'fosse|fosses lombaire|lombaires;giordano;ebranlement;percussion lombaire;lombes', 'Pas de douleur à l\'ébranlement des fosses lombaires.');
I('ex_mollets', 'exam', 'Membres inférieurs (TVP, œdèmes)', 'mollet|mollets;homans;phlebite;tvp$;omi$;godet;membres inferieurs;examine jambes', 'Mollets souples et indolores, pas d\'œdème.');
I('ex_pouls', 'exam', 'Pouls périphériques / TA aux deux bras', 'pouls periph|femoraux|femoral|radial|radiaux|pedieux;palpe pouls;deux bras;bilaterale tension;tension deux bras', 'Pouls périphériques perçus et symétriques.');
I('ex_neuro', 'exam', 'Examen neurologique', 'examen neuro|neurologique;neurologique;force|motricite;sensibilite;reflexe|reflexes;babinski;nihss;deficit examine', 'Examen neurologique sans anomalie.');
I('ex_glasgow', 'exam', 'Conscience (Glasgow)', 'glasgow;gcs$;conscience evalu;vigilance;orient', 'Patient conscient et orienté, GCS 15.');
I('ex_meninge', 'exam', 'Syndrome méningé', 'nuque;meninge|meninges|meningee;raideur;kernig;brudzinski', 'Pas de raideur de nuque.');
I('ex_cutane', 'exam', 'Examen cutané', 'examine|regarde|inspecte peau|cutane|teguments;purpura;vitropression;deshabill;examen cutane', 'Pas de lésion cutanée.');
I('ex_orl', 'exam', 'Examen ORL / bouche', 'examine|regarde gorge|bouche;oropharynx;orl$;tympan|tympans;otoscop', 'Examen ORL sans anomalie.');
I('ex_tv', 'exam', 'Spéculum / toucher vaginal', 'toucher vaginal;tv$;speculum;examen gyneco|gynecologique;pelvien', 'Examen gynécologique sans anomalie.');
I('ex_tr', 'exam', 'Toucher rectal', 'toucher rectal;tr$', 'Toucher rectal sans anomalie.');
I('ex_resp_ped', 'exam', 'Signes de lutte respiratoire', 'signe|signes lutte;tirage;battement ailes;balancement;geignement;lutte respiratoire', 'Pas de signe de lutte respiratoire.');
I('ex_hydratation', 'exam', 'État d\'hydratation', 'deshydrat;pli cutane;fontanelle;muqueuse|muqueuses;hydratation;trc$;recoloration', 'Pas de signe de déshydratation.');
I('ex_jugulaires', 'exam', 'Signes d\'insuffisance cardiaque droite', 'jugulaire|jugulaires;turgescence;reflux hepato', 'Pas de turgescence jugulaire ni de reflux hépato-jugulaire.');

// ───────── Examens complémentaires ─────────
const B = 60, BS = 15, IMG = 75; // délais (s) en temps accéléré
I('bs_glycemie', 'para', 'Glycémie capillaire', 'glycemie;dextro;hgt$', 'Glycémie capillaire : 1,02 g/L.', { delay: 10 });
I('bs_ecg', 'para', 'ECG', 'ecg$;electrocardio;electro$', 'ECG : rythme sinusal, pas d\'anomalie de la repolarisation.', { delay: BS });
I('bs_bu', 'para', 'Bandelette urinaire', 'bandelette;bu$', 'BU négative.', { delay: BS });
I('bio_standard', 'para', 'Bilan biologique standard', 'bilan sanguin|biologique|bio$;prise sang;bilan standard;prelevement sanguin', '', { alias: ['bio_nfs', 'bio_iono', 'bio_creat', 'bio_crp'] });
I('bio_gds', 'para', 'Gaz du sang', 'gaz sang;gazometrie;gds$', 'Gaz du sang dans les normes.', { delay: 30 });
I('bio_lactates', 'para', 'Lactates', 'lactate|lactates', 'Lactates normaux.', { delay: 30 });
I('bio_nfs', 'para', 'NFS', 'nfs$;numeration;hemogramme;globules;plaquette|plaquettes;hemoglobine', 'NFS dans les normes.', { delay: B });
I('bio_iono', 'para', 'Ionogramme', 'iono|ionogramme;kaliemie;natremie;potassium;sodium', 'Ionogramme dans les normes.', { delay: B });
I('bio_creat', 'para', 'Fonction rénale', 'creat|creatinine|creatininemie;uree;fonction renale;dfg$;clairance', 'Fonction rénale normale.', { delay: B });
I('bio_crp', 'para', 'CRP / PCT', 'crp$;proteine reactive;procalcit;pct$', 'CRP < 5 mg/L.', { delay: B });
I('bio_tropo', 'para', 'Troponine', 'tropo;troponine', 'Troponine négative.', { delay: B });
I('bio_bnp', 'para', 'BNP / NT-proBNP', 'bnp$;probnp;natriur', 'BNP normal.', { delay: B });
I('bio_dd', 'para', 'D-dimères', 'dimere|dimeres;ddimere|ddimeres', 'D-dimères négatifs.', { delay: B });
I('bio_hcg', 'para', 'β-hCG', 'hcg$;bhcg$;beta hcg;test grossesse;dosage grossesse', 'β-hCG négatifs.', { delay: 45 });
I('bio_coag', 'para', 'Bilan d\'hémostase', 'tp$;tca$;coag|coagulation;hemostase;inr$;fibrino', 'Hémostase normale.', { delay: B });
I('bio_groupe', 'para', 'Groupe, Rhésus, RAI', 'groupe sanguin;groupage;rai$;rhesus;groupe rh;agglutinines', 'Groupe O Rhésus positif, RAI négatives.', { delay: B });
I('bio_hepat', 'para', 'Bilan hépatique', 'bilan hepatique;hepatique;transaminase|transaminases;asat|alat;bilirubine;ggt$;pal$', 'Bilan hépatique normal.', { delay: B });
I('bio_lipase', 'para', 'Lipasémie', 'lipase|lipasemie', 'Lipasémie normale.', { delay: B });
I('bio_hemoc', 'para', 'Hémocultures', 'hemoc|hemoculture|hemocultures', 'Hémocultures prélevées (résultat différé).', { delay: 20 });
I('bio_ecbu', 'para', 'ECBU', 'ecbu$;examen cytobact;culture urine|urinaire', 'ECBU stérile.', { delay: B });
I('bio_tryptase', 'para', 'Tryptase', 'tryptase', 'Tryptase prélevée (résultat différé).', { delay: 20 });
I('bio_pl', 'para', 'Ponction lombaire', 'ponction lombaire;pl$', 'Ponction lombaire : liquide clair, normal.', { delay: B });
I('img_rx_thorax', 'para', 'Radiographie de thorax', 'radio thorax|thoracique|poumon|poumons|pulmonaire;rx thorax;radiographie thorax|thoracique;radio$;radiographie$', 'Radiographie de thorax normale.', { delay: IMG });
I('img_echo', 'para', 'Échographie', 'echo$;echographie$', 'Quelle échographie souhaitez-vous ? (abdominale, pelvienne, rénale, cardiaque…)', { clarify: true, who: 'nurse' });
I('img_echo_abdo', 'para', 'Échographie abdominale', 'echo|echographie abdo|abdominale|ventre|foie|vesicule|appendice', 'Échographie abdominale normale.', { delay: IMG });
I('img_echo_pelv', 'para', 'Échographie pelvienne', 'echo|echographie pelvienne|pelvis|endovaginale|gyneco|uterus;endovaginal', 'Échographie pelvienne normale.', { delay: IMG });
I('img_echo_renale', 'para', 'Échographie rénale', 'echo|echographie renale|rein|reins|urinaire|voies', 'Échographie rénale normale.', { delay: IMG });
I('img_echo_coeur', 'para', 'Échographie cardiaque', 'echo|echographie coeur|cardiaque;echocardio;ett$', 'Échographie cardiaque normale.', { delay: IMG });
I('img_scanner', 'para', 'Scanner', 'scanner$;tdm$;scan$', 'Quel scanner souhaitez-vous ? (cérébral, thoracique, abdominal…)', { clarify: true, who: 'nurse' });
I('img_tdm_cerebral', 'para', 'Scanner cérébral', 'scanner|tdm|scan cerebral|cerebrale|tete|crane|avc|encephal', 'Scanner cérébral normal.', { delay: IMG });
I('img_irm', 'para', 'IRM', 'irm$', 'IRM normale.', { delay: IMG });
I('img_angiotdm_thorax', 'para', 'Angioscanner thoracique', 'angioscanner;angio scanner|tdm', 'Angioscanner thoracique normal.', { delay: IMG });
I('img_tdm_abdo', 'para', 'Scanner abdomino-pelvien', 'scanner|tdm abdo|abdominal|abdomino|ventre;uroscanner', 'Scanner abdomino-pelvien normal.', { delay: IMG });
I('img_doppler', 'para', 'Écho-doppler veineux', 'doppler', 'Écho-doppler normal.', { delay: IMG });

// ───────── Raisonnement ─────────
I('sc_score', 'raison', 'Score de gravité / de probabilité', 'score;crb|crb65;curb|curb65;wells;geneve;alvarado;criteres gravite;signes gravite', 'Aucun score spécifique n\'est attendu ici.', { who: 'narrator' });

// ───────── Prise en charge ─────────
I('tt_o2', 'ttt', 'Oxygénothérapie', 'oxygen|oxygene|oxygenotherapie;o2$;lunettes;masque haute;mhc$', 'Oxygène posé.');
I('tt_vvp', 'ttt', 'Voie veineuse périphérique', 'vvp$;voie veineuse;cathlon;perfuser;poser perf;perf$', 'Voie veineuse périphérique posée.');
I('tt_remplissage', 'ttt', 'Remplissage vasculaire', 'remplissage;remplir;serum phys|physiologique;nacl$;cristalloide;ringer;soluté|solute;expansion volem', 'Remplissage débuté.', { needsIV: true });
I('tt_jambes', 'ttt', 'Position (allonger, jambes surélevées)', 'jambes surelev|relev;surelever;trendelenburg;allonger|allonge|allongez;decubitus;position assise;demi assise;semi assise', 'Patient installé.');
I('tt_adrenaline', 'ttt', 'Adrénaline', 'adrenaline;epinephrine;anapen;epipen;jext', 'Adrénaline administrée.');
I('tt_vasopresseur', 'ttt', 'Noradrénaline', 'noradrenaline;levophed;vasopress|amines', 'Noradrénaline débutée.', { needsIV: true });
I('tt_antiH1', 'ttt', 'Antihistaminique', 'antihistamin;anti histamin|histaminique;polaramine;dexchlorphen;cetirizine;desloratadine;h1$', 'Antihistaminique administré.');
I('tt_cortico', 'ttt', 'Corticoïdes', 'cortico|corticoide|corticoides|corticotherapie;solumedrol;methylpred;prednis;hydrocortisone;solupred;dexamethasone;celestene', 'Corticoïde administré.');
I('tt_bronchodil', 'ttt', 'Bronchodilatateur', 'salbutamol;ventoline;bronchodilat;aerosol|aerosols;nebulis;beta2|beta;terbutaline;bricanyl', 'Aérosol de bronchodilatateur débuté.');
I('tt_aspirine', 'ttt', 'Aspirine', 'aspirine;aspegic;kardegic;aas$;acide acetylsalicylique', 'Aspirine administrée.');
I('tt_anticoag', 'ttt', 'Anticoagulation', 'anticoag|anticoagulant|anticoagulation;heparine;hnf$;enoxaparine;lovenox;hbpm$;fondaparinux;arixtra', 'Anticoagulant administré.', { needsIV: true });
I('tt_p2y12', 'ttt', 'Inhibiteur de P2Y12', 'ticagrelor;brilique;prasugrel;efient;clopidogrel;plavix;p2y12', 'Inhibiteur de P2Y12 administré.');
I('tt_nitres', 'ttt', 'Dérivés nitrés', 'nitre|nitres;trinitrine;natispray;risordan;isosorbide', 'Dérivé nitré administré.');
I('tt_morphine', 'ttt', 'Morphine (titration)', 'morphin;titration', 'Titration morphinique débutée.', { needsIV: true });
I('tt_antalgique', 'ttt', 'Antalgique / antipyrétique', 'paracetamol;doliprane;dafalgan;efferalgan;antalgi;perfalgan;acupan;nefopam;tramadol;antipyret', 'Antalgique administré.');
I('tt_ains', 'ttt', 'AINS', 'ains$;ibuprofen;advil;nurofen;ketoprofen;profenid;anti inflammatoire;antiinflammatoire', 'AINS administré.');
I('tt_coro', 'ttt', 'Coronarographie / angioplastie', 'coronarographie;coronaro;angioplastie;cardio interv|interventionnel;salle cath;reperfusion;cardiologue', 'Le cardiologue est prévenu.');
I('tt_thrombolyse', 'ttt', 'Thrombolyse IV', 'thrombolys;alteplase;actilyse;tenecteplase;metalyse;fibrinolys', 'Thrombolyse débutée.', { needsIV: true });
I('tt_thrombectomie', 'ttt', 'Thrombectomie', 'thrombectomie;neuroradio|neuroradiologue;neuro interv|interventionnel;radiologie interventionnelle', 'Le neuroradiologue est prévenu.');
I('tt_alerte_avc', 'ttt', 'Alerte thrombolyse / filière AVC', 'alerte thrombolyse|avc;filiere avc;unite neurovasculaire;unv$;neurologue;stroke;neurovasc', 'La filière neurovasculaire est prévenue.');
I('tt_tension_baisse', 'ttt', 'Traitement antihypertenseur', 'baisser tension;baisse tension;antihypertens;nicardipine;loxen;labetalol;trandate;urapidil;eupressyl', 'Antihypertenseur administré.');
I('tt_atb', 'ttt', 'Antibiothérapie', 'antibio|antibiotique|antibiotiques|antibiotherapie;atb$', 'Quelle molécule, quelle posologie et quelle durée ?', { clarify: true, who: 'nurse' });
I('tt_amox', 'ttt', 'Amoxicilline', 'amoxicilline|amoxicillin;clamoxyl', 'Amoxicilline prescrite.');
I('tt_augmentin', 'ttt', 'Amoxicilline–acide clavulanique', 'augmentin;clavulan', 'Amoxicilline–acide clavulanique prescrite.');
I('tt_c3g', 'ttt', 'C3G (ceftriaxone / céfotaxime)', 'ceftriaxone;rocephine;c3g$;cefotaxime;claforan;cephalosporine', 'Céphalosporine de 3e génération prescrite.');
I('tt_fq', 'ttt', 'Fluoroquinolone', 'fluoroquinolone|quinolone;ciprofloxacine|cipro$;ciflox;levofloxacine;tavanic;ofloxacine;oflocet', 'Fluoroquinolone prescrite.');
I('tt_macrolide', 'ttt', 'Macrolide', 'macrolide;azithro|azithromycine;clarithro|clarithromycine;spiramycine;zithromax', 'Macrolide prescrit.');
I('tt_jeun', 'ttt', 'Laisser à jeun', 'jeun$;rien manger;rien bouche', 'Patient laissé à jeun.');
I('tt_chir', 'ttt', 'Avis / prise en charge chirurgicale', 'chirurgien$|chirurgienne$|chirurgiens$;avis chirurgical$|chirurgicale$|chirurgie$;prise charge chirurgical$|chirurgicale$;traitement chirurgical$;chirurgie$ urgence;avis chir$;bloc$|bloc operatoire;operer$;appendicectomie;coelioscopie;laparoscopie', 'Le chirurgien de garde est appelé.');
I('tt_avis_gyneco', 'ttt', 'Avis gynécologique', 'gynecologue|gyneco$;obstetricien;avis gyneco', 'Le gynécologue de garde est appelé.');
I('tt_anti_d', 'ttt', 'Prévention anti-D', 'antid$;rhophylac;immunoglobuline|immunoglobulines;allo immunisation|allo-immunisation;alloimmunisation', 'Immunoglobulines anti-D prescrites.');
I('tt_methotrexate', 'ttt', 'Méthotrexate', 'methotrexate;mtx$', 'Méthotrexate prescrit.');
I('tt_drp', 'ttt', 'Désobstruction rhinopharyngée', 'drp$;desobstru;lavage nez|nasal;serum phys nez|nasal;moucher|mouche', 'Désobstruction rhinopharyngée expliquée et réalisée.');
I('tt_fractionnement', 'ttt', 'Fractionnement de l\'alimentation', 'fractionn;petites quantites;biberons petits|frequents|fractionnes;repas fractionnes', 'Fractionnement de l\'alimentation expliqué.');
I('tt_kine', 'ttt', 'Kinésithérapie respiratoire', 'kine$;kinesi', 'Kinésithérapie prescrite.');
I('tt_retour_domicile', 'ttt', 'Retour à domicile', 'domicile;retour maison;rentrer maison|chez;sortie$;ambulatoire;rentrer$', 'Retour à domicile organisé.');
I('tt_hospit', 'ttt', 'Hospitalisation / surveillance', 'hospitalis;hospit$;garder;surveillance hopital|urgences|scope;rea$|reanimation;usc$;soins intensifs;usic$', 'Hospitalisation organisée.');
I('tt_consignes', 'ttt', 'Consignes de surveillance / réévaluation', 'consigne|consignes;reconsulter;revenir;signes alerte|alarme;reevalu;reevaluation;revoir;controle 48|72;surveiller', 'Consignes de surveillance données.');
I('tt_auto_injecteur', 'ttt', 'Prescription d\'auto-injecteurs d\'adrénaline', 'stylo|stylos;auto injecteur|injecteurs;autoinjecteur', 'Auto-injecteurs prescrits.');
I('tt_allergo', 'ttt', 'Consultation d\'allergologie', 'allergologue|allergologie;bilan allergo|allergologique', 'Consultation d\'allergologie programmée.');
I('tt_ipp', 'ttt', 'IPP', 'ipp$;inexium;esomeprazole;pantoprazole;omeprazole', 'IPP prescrit.');
I('tt_choc_ext', 'ttt', 'Choc électrique externe', 'choc electrique;choquer;defibrill;cee$;defibrillateur', '');
I('tt_mce', 'ttt', 'Massage cardiaque / RCP', 'massage cardiaque;mce$;rcp$;reanimation cardio', '');

// ───────── Bibliothèque étendue (152 cas) ─────────
// Interrogatoire
I('trauma', 'interro', 'Circonstances / traumatisme', 'chute|chut|tombe|tombee|tombe$;cogne;traumat;accident;circonstance;comment arrive|passe', "Je ne me suis pas cogné.");
I('intox_quoi', 'interro', 'Toxique : quoi, combien, quand', 'avale|avalez|avaler combien compr|comprim|medicament;quoi pris|avale;combien compr|comprim|boite|boites|cachets;avale;ingere|ingestion;pris medicament|medicaments;intentionnel|volontaire|expres', "Je n'ai rien pris de particulier.");
I('sg_cognitif', 'interro', 'Mémoire / orientation', 'memoire;oubli|oublie;orient;date aujourd|jour aujourd;confus|confusion', "La mémoire, ça va.");
I('sg_ictere', 'interro', 'Ictère / urines foncées', 'jaune$|jaunisse;ictere;urines foncees|foncee;selles decolorees|claires', "Non, je ne suis pas jaune.");
I('sg_sommeil', 'interro', 'Sommeil / ronflements', 'dormez|dormir|sommeil;dort$|dors$;ronfl;somnolence;endormez;reveil', "Je dors bien.");
I('sg_articulaire', 'interro', 'Articulations / muscles', 'articul;muscle|musculaire;courbature', "Non.");
I('gyneco_terme', 'interro', 'Terme de la grossesse', 'terme grossesse;semaines amenorrhee;combien semaines;mois grossesse;enceinte combien|depuis;sa$', "Je n'ai pas de grossesse en cours.");
I('obs_mvt', 'interro', 'Mouvements fœtaux', 'bouger bebe;bebe bouge;mouvements|mouvement bebe|foetaux|foetal;sentez bebe', "Oui, il bouge bien.");
I('obs_pertes', 'interro', 'Pertes de liquide / contractions', 'perte liquide|eaux;eaux$;liquide amniot;contraction|contractions;ventre durcit|dur', "Non.");
I('gyneco_atcd_obst', 'interro', 'Antécédents obstétricaux', 'grossesses anterieures|precedentes;combien enfants;accouchements;gestite|parite;fausse couche|couches;deja enceinte', "Aucune grossesse auparavant.");
I('ped_carnet', 'interro', 'Carnet de santé / croissance', 'carnet sante;courbe|courbes;croissance;poids naissance;pese|pesee', "Le carnet est normal, il grandit bien.");

// Examen
I('ex_membre', 'exam', 'Examen du membre / de l’articulation', 'examine|palpe|regarde cheville|genou|hanche|poignet|epaule|jambe|bras|membre|main|pied;malleole;deformation;raccourc;rotation externe;mobilise|mobilisation;palpation osseuse', 'Pas de déformation, mobilité normale.');
I('ex_plaie', 'exam', 'Examen de la plaie', 'plaie;exploration plaie;tendon|tendons;examine blessure|morsure', 'Plaie superficielle, propre.');
I('ex_rachis', 'exam', 'Examen du rachis', 'rachis;colonne;dos$;lasegue;percussion epineuse|epineuses;palpe dos', 'Rachis souple, indolore.');
I('ex_testicule', 'exam', 'Examen des bourses', 'testicul;bourse|bourses;scrotum|scrotal;cremaster', 'Bourses normales.');
I('ex_seins', 'exam', 'Examen des seins', 'sein|seins;mammaire;aisselle|aisselles', 'Examen des seins normal.');
I('ex_obst', 'exam', 'Examen obstétrical (hauteur utérine, BDC)', 'hauteur uterine;bruits coeur foetal|bebe;bdc$;palpe uterus;tonus uterin;utérus|uterus palpe', 'Hauteur utérine conforme au terme.');
I('ex_pupilles', 'exam', 'Pupilles', 'pupille|pupilles;myosis;mydriase;photomoteur', 'Pupilles symétriques et réactives.');
I('ex_ganglions', 'exam', 'Aires ganglionnaires', 'ganglion|ganglions|ganglionnaire|ganglionnaires;adenopath', 'Pas d’adénopathie.');
I('ex_foie', 'exam', 'Signes d’hépatopathie', 'ictere|icterique;hepatomegal;circulation collaterale;angiome|angiomes;flapping|asterixis;ascite', 'Pas de signe d’insuffisance hépatocellulaire ni d’hypertension portale.');
I('ex_ips', 'exam', 'Index de pression systolique', 'ips$;index pression|systolique cheville', 'IPS normal (1,05).');
I('ex_fontanelle', 'exam', 'Fontanelle', 'fontanelle;bombe|bombement', 'Fontanelle normotendue.');
I('ex_otoscopie', 'exam', 'Otoscopie', 'otoscop;tympan|tympans;oreille|oreilles', 'Tympans normaux.');

// Examens complémentaires
I('bio_ck', 'para', 'CPK', 'ck$;cpk$;creatine kinase|phosphokinase;cpk', 'CPK normales.', { delay: B });
I('bio_tsh', 'para', 'TSH', 'tsh$;thyroid', 'TSH normale.', { delay: B });
I('bio_cetone', 'para', 'Cétonémie / cétonurie', 'cetone|cetones|cetonemie|cetonurie;corps cetoniques;acetone', 'Pas de cétose.', { delay: 15 });
I('bio_toxiques', 'para', 'Toxiques / alcoolémie', 'toxique|toxiques;alcoolemie;screening tox;recherche toxique;benzodiazepinemie', 'Recherche de toxiques négative.', { delay: B });
I('bio_paracetamol', 'para', 'Paracétamolémie', 'paracetamolemie;dosage paracetamol', 'Paracétamolémie indétectable.', { delay: B });
I('bio_hbco', 'para', 'HbCO (carboxyhémoglobine)', 'hbco$;carboxy;co$ sang', 'HbCO < 3 %.', { delay: 30 });
I('bio_serologies', 'para', 'Sérologies (VIH, hépatites…)', 'serolog;vih$;hiv$;hepatites virales;ag hbs;hbs$;anca$;anti pr3|mpo|mbg;auto anticorps;anticorps anti;antinucleaire', 'Sérologies négatives.', { delay: B });
I('bio_calcemie', 'para', 'Calcémie / phosphore', 'calcemie;calcium sang;phosphore|phosphoremie;pth$;parathormone', 'Calcémie normale.', { delay: B });
I('bio_proteinurie', 'para', 'Protéinurie / albuminémie', 'proteinurie;albuminurie;rapport proteine;proteines urines;albuminemie|albumine sang;protidemie', 'Pas de protéinurie.', { delay: B });
I('bio_pv', 'para', 'Prélèvement vaginal / IST', 'prelevement vaginal|endocol;pcr chlamydia|gonocoque;chlamydia|gonocoque;depistage ist', 'Prélèvements négatifs.', { delay: B });
I('bio_crachats', 'para', 'Examen des crachats (ECBC, BK)', 'crachat|crachats;ecbc$;bk$;ziehl;bacilloscop;tubage', 'Examen des crachats sans particularité.', { delay: B });
I('bio_antigenurie', 'para', 'Antigénuries légionelle / pneumocoque', 'antigenurie|antigenuries;antigene urinaire|urinaires;legionel', 'Antigénuries négatives.', { delay: 45 });
I('bio_tdr', 'para', 'Test rapide / PCR (strepto, grippe, Covid)', 'tdr$;streptotest;test rapide;pcr$;ecouvillon;prelevement naso|nasal|nasopharynge;test covid|grippe', 'Test négatif.', { delay: 20 });
I('bio_hba1c', 'para', 'HbA1c', 'hba1c;hemoglobine glyquee|glyquee', 'HbA1c normale.', { delay: B });
I('bio_psa', 'para', 'PSA', 'psa$;antigene prostat', 'PSA normal.', { delay: B });
I('bio_fer', 'para', 'Bilan martial', 'ferritine;bilan martial;fer$;carence fer', 'Ferritine normale.', { delay: B });
I('bio_hemolyse', 'para', 'Bilan d’hémolyse', 'haptoglobine;schizocyte|schizocytes;hemolyse;ldh$', 'Pas d’hémolyse.', { delay: B });
I('bio_ponction_pleurale', 'para', 'Ponction pleurale', 'ponction pleurale;ponctionner epanchement|plevre;thoracocentese', 'Ponction pleurale réalisée.', { delay: B });
I('bio_ascite', 'para', 'Ponction d’ascite', 'ponction ascite|exploratrice;paracentese;ascite ponction', 'Liquide d’ascite clair, PNN < 250/mm³.', { delay: B });
I('bs_dep', 'para', 'Débit expiratoire de pointe', 'dep$;debit expiratoire|pointe;peak flow;debitmetre', 'DEP normal.', { delay: 10 });
I('bio_efr', 'para', 'EFR / spirométrie', 'efr$;spirometr;explorations fonctionnelles;vems', 'EFR normales.', { delay: B });
I('bs_rcf', 'para', 'Monitoring fœtal (RCF)', 'rcf$;monitoring;cardiotoco|cardiotocographie;rythme cardiaque foetal|bebe;monito', 'RCF normal, réactif.', { delay: 20 });
I('img_rx_os', 'para', 'Radiographie osseuse', 'radio|radiographie|radios cheville|genou|hanche|bassin|poignet|main|pied|jambe|epaule|femur|rachis|colonne|os|membre|crane|doigt', 'Radiographie osseuse normale.', { delay: IMG });
I('img_asp', 'para', 'ASP', 'asp$;abdomen sans preparation', 'ASP sans particularité.', { delay: IMG });
I('img_tdm_thorax', 'para', 'Scanner thoracique', 'scanner|tdm thorax|thoracique|pulmonaire|poumons', 'Scanner thoracique normal.', { delay: IMG });
I('img_eeg', 'para', 'EEG', 'eeg$;electroenceph', 'EEG normal.', { delay: IMG });
I('img_fogd', 'para', 'Endoscopie digestive haute (FOGD)', 'fogd$;gastroscop;fibroscopie gastrique|oeso|digestive;endoscopie haute|digestive|oeso;endoscopie$;fibroscopie$', 'FOGD normale.', { delay: IMG });
I('img_colo', 'para', 'Coloscopie', 'coloscop;rectosigmoid', 'Coloscopie normale.', { delay: IMG });
I('img_bili_irm', 'para', 'Bili-IRM / écho-endoscopie', 'bili irm;biliirm;cholangio irm;echo endoscopie;echoendoscopie;cholangiographie', 'Pas d’obstacle biliaire.', { delay: IMG });
I('img_fibro_bronch', 'para', 'Fibroscopie bronchique', 'fibroscopie bronchique;bronchoscop;endoscopie bronchique;fibro bronchique', 'Fibroscopie bronchique normale.', { delay: IMG });
I('img_mammo', 'para', 'Mammographie + échographie mammaire', 'mammograph;mammo$;echo|echographie sein|seins|mammaire', 'Mammographie normale.', { delay: IMG });
I('img_echo_testi', 'para', 'Échographie-doppler des bourses', 'echo|echographie|doppler testicul|bourse|bourses|scrotal|scrotum', 'Échographie des bourses normale.', { delay: IMG });
I('img_bladder', 'para', 'Bladder scan / échographie vésicale', 'bladder|bladderscan;echo|echographie vesicale|vessie;residu post|mictionnel', 'Pas de rétention.', { delay: 15 });
I('img_irm_medul', 'para', 'IRM médullaire / rachidienne', 'irm medullaire|rachis|rachidienne|lombaire|dorsale|cervicale|moelle', 'IRM médullaire normale.', { delay: IMG });

// Prise en charge
I('tt_glucose', 'ttt', 'Resucrage / glucose', 'glucose|glucosé|glucosee;g30$;g10$;resucr;sucre$|sucres;glucagon;glucagen', 'Resucrage réalisé.');
I('tt_naloxone', 'ttt', 'Naloxone', 'naloxone;narcan;nalscue', 'Naloxone administrée.');
I('tt_nac', 'ttt', 'N-acétylcystéine', 'acetylcysteine;nac$;fluimucil;antidote paracetamol', 'N-acétylcystéine débutée.', { needsIV: true });
I('tt_insuline', 'ttt', 'Insuline IV', 'insuline;insulinotherapie;actrapid;novorapid', 'Insuline débutée.', { needsIV: true });
I('tt_potassium', 'ttt', 'Supplémentation potassique', 'mets|donne|injecte|perfuse|administre|passe|ajoute potassium|kcl;kcl$;chlorure potassium;supplement|supplementation|apport|apports potass|potassium;diffu k', 'Supplémentation en potassium débutée.');
I('tt_calcium', 'ttt', 'Gluconate / chlorure de calcium', 'gluconate calcium;chlorure calcium;calcium iv|intraveineux;gluconate', 'Sel de calcium injecté.', { needsIV: true });
I('tt_kayexalate', 'ttt', 'Résine échangeuse (Kayexalate)', 'kayexalate;resine;lokelma;polystyrene', 'Résine échangeuse de potassium donnée.');
I('tt_bicar', 'ttt', 'Bicarbonate de sodium', 'bicarbonate sodium|perfus|perfusion|donne|injecte|passe|iv$|molaire|isotonique;bicar$;alcalinis', 'Bicarbonate administré.', { needsIV: true });
I('tt_dialyse', 'ttt', 'Épuration extrarénale (dialyse)', 'dialyse|dialyser|hemodialyse;epuration extra|extrarenale;eer$', 'Le néphrologue organise l’épuration extrarénale.');
I('tt_diuretique', 'ttt', 'Diurétique (furosémide)', 'furosemide;lasilix;diuretique|diuretiques', 'Furosémide administré.');
I('tt_vni', 'ttt', 'Ventilation non invasive', 'vni$;ventilation non invasive;cpap$;bipap;oxygenotherapie haut debit;optiflow;ohd$', 'VNI débutée.');
I('tt_intubation', 'ttt', 'Intubation / ventilation invasive', 'intub;ventilation mecanique|invasive;iot$;sequence rapide', 'Le réanimateur intube le patient.');
I('tt_exsufflation', 'ttt', 'Exsufflation à l’aiguille', 'exsuffl;decompression aiguille|thorax|thoracique;aiguille thorax|pleural', 'Exsufflation réalisée.');
I('tt_drain', 'ttt', 'Drainage thoracique', 'drain thoracique;drainage thoracique|pleural;drainer plevre|pneumothorax|epanchement', 'Drain thoracique posé.');
I('tt_transfusion', 'ttt', 'Transfusion', 'transfus;culot|culots;cgr$;plasma frais;pfc$;concentre plaquett|globulaire', 'Transfusion débutée.', { needsIV: true });
I('tt_tranexamique', 'ttt', 'Acide tranexamique', 'exacyl;tranexamique', 'Acide tranexamique administré.', { needsIV: true });
I('tt_ppsb', 'ttt', 'Antagonisation des AVK (PPSB + vitamine K)', 'ppsb$;kanokad;complexe prothrombinique;octaplex;vitamine k;antagonis|antagoniser|antagonisation', 'Antagonisation débutée (PPSB + vitamine K).');
I('tt_benzo', 'ttt', 'Benzodiazépine', 'benzodiazepine|benzo$;valium;diazepam;rivotril;clonazepam;midazolam;buccolam;hypnovel', 'Benzodiazépine administrée.');
I('tt_antiepileptique', 'ttt', 'Antiépileptique de 2e ligne', 'antiepilept;keppra;levetiracetam;fosphenytoine;prodilantin;phenobarbital;depakine;valproate', 'Antiépileptique administré.', { needsIV: true });
I('tt_aciclovir', 'ttt', 'Aciclovir', 'aciclovir|acyclovir;zovirax', 'Aciclovir IV débuté.', { needsIV: true });
I('tt_oseltamivir', 'ttt', 'Oseltamivir', 'oseltamivir;tamiflu', 'Oseltamivir prescrit.');
I('tt_ocytocine', 'ttt', 'Ocytocine', 'ocytocine;syntocinon;uterotonique', 'Ocytocine administrée.');
I('tt_sulprostone', 'ttt', 'Sulprostone (Nalador)', 'sulprostone;nalador;prostaglandine', 'Sulprostone débutée.', { needsIV: true });
I('tt_revision', 'ttt', 'Délivrance artificielle / révision utérine', 'revision uterine;delivrance artificielle;massage uterin|uterus', 'Révision utérine réalisée.');
I('tt_sulfate_mg', 'ttt', 'Sulfate de magnésium', 'sulfate magnesium|mg;magnesium', 'Sulfate de magnésium débuté.', { needsIV: true });
I('tt_extraction', 'ttt', 'Extraction fœtale / césarienne', 'cesarienne;extraction|extraire foetale|foetus|bebe;declench;faire naitre', 'L’extraction fœtale est organisée.');
I('tt_tocolyse', 'ttt', 'Tocolyse', 'tocoly;atosiban;tractocile;nifedipine;adalate', 'Tocolyse débutée.');
I('tt_contraception', 'ttt', 'Prescription d’une contraception', 'propose|proposer|proposons|conseille|debuter|commencer|introduire pilule|contraception|implant|sterilet;oestroprogest;microprogest;pilule combinee;pose|poser implant|sterilet', 'Contraception prescrite.');
I('tt_contra_urgence', 'ttt', 'Contraception d’urgence', 'contraception urgence;pilule lendemain|urgence;norlevo;ellaone;ulipristal;levonorgestrel;diu cuivre urgence', 'Contraception d’urgence délivrée.');
I('tt_ivg', 'ttt', 'Organisation de l’IVG', 'ivg$;interruption grossesse;mifepristone;misoprostol', 'Parcours IVG organisé.');
I('tt_signalement', 'ttt', 'Signalement / protection de l’enfant', 'signalement|signaler;procureur;crip$;information preoccupante;maltraitance protection;protection enfance|enfant', 'Signalement réalisé et enfant mis à l’abri (hospitalisation).');
I('tt_sng', 'ttt', 'Sonde nasogastrique', 'sonde gastrique|nasogastrique|naso;sng$;aspiration digestive|gastrique', 'Sonde nasogastrique en aspiration posée.');
I('tt_sonde_u', 'ttt', 'Sondage urinaire', 'sonde urinaire|vesicale;sondage urinaire|vesical;sonder;cystocath|catheter sus pubien', 'Sondage urinaire réalisé.');
I('tt_terlipressine', 'ttt', 'Vasoactif (terlipressine)', 'terlipressine;glypressine;somatostatine;octreotide;sandostatine;vasoactif', 'Terlipressine débutée.', { needsIV: true });
I('tt_aminoside', 'ttt', 'Aminoside', 'aminoside;gentamicine;amikacine', 'Aminoside administré.');
I('tt_vanco', 'ttt', 'Vancomycine', 'vancomycine;vanco$', 'Vancomycine débutée.');
I('tt_metronidazole', 'ttt', 'Métronidazole', 'metronidazole;flagyl', 'Métronidazole prescrit.');
I('tt_antituberculeux', 'ttt', 'Quadrithérapie antituberculeuse', 'quadritherapie;antituberculeux;rifampicine;isoniazide;rifater', 'Quadrithérapie antituberculeuse débutée.');
I('tt_isolement', 'ttt', 'Isolement / précautions', 'isolement|isoler;masque ffp2|chirurgical;precautions air|gouttelettes|contact;chambre seule', 'Isolement mis en place.');
I('tt_colchicine', 'ttt', 'Colchicine', 'colchicine', 'Colchicine prescrite.');
I('tt_pericardiocentese', 'ttt', 'Drainage péricardique', 'pericardiocentese;ponction pericard|pericardique;drainage pericard|pericardique', 'Drainage péricardique réalisé.');
I('tt_atropine', 'ttt', 'Atropine / isoprénaline', 'atropine;isoprenaline;isuprel', 'Atropine administrée.', { needsIV: true });
I('tt_pacemaker', 'ttt', 'Stimulation cardiaque (pacemaker)', 'pacemaker;stimulateur;entrainement electro|electrosystolique;sonde stimulation;stimulation cardiaque|externe', 'Stimulation cardiaque mise en place.');
I('tt_amiodarone', 'ttt', 'Amiodarone', 'amiodarone;cordarone;antiarythm;anti arythmique', 'Amiodarone administrée.', { needsIV: true });
I('tt_vagal', 'ttt', 'Manœuvres vagales / adénosine', 'manoeuvre|manoeuvres vagale|vagales;valsalva;massage carotid;adenosine;striadyne;krenosin', 'Manœuvre vagale réalisée.');
I('tt_bb', 'ttt', 'Ralentisseur (bêtabloquant…)', 'betabloq|bisoprolol|metoprolol|esmolol|aténolol|atenolol;beta bloquant;digoxine;ralentisseur;ralentir frequence|coeur', 'Bêtabloquant administré.');
I('tt_dobutamine', 'ttt', 'Dobutamine', 'dobutamine;inotrope', 'Dobutamine débutée.', { needsIV: true });
I('tt_sro', 'ttt', 'Soluté de réhydratation orale', 'sro$;solute rehydratation|rehydratation orale;adiaril;fanolyte;rehydrater bouche|orale', 'SRO prescrit, avec explications.');
I('tt_refroidir', 'ttt', 'Refroidissement externe', 'refroid;vessie|vessies glace;glace$;linges humides|mouilles;deshabiller;brumis', 'Refroidissement externe débuté.');
I('tt_tetanos', 'ttt', 'Prévention du tétanos', 'vaccin antitetan|tetanos;tetanos;vat$;antitetanique;revaxis;boostrix;immunoglobulines tetaniques', 'Prévention antitétanique faite.');
I('tt_rage', 'ttt', 'Prévention de la rage', 'rage$;antirabique;centre antirabique', 'Avis du centre antirabique demandé.');
I('tt_immobilisation', 'ttt', 'Immobilisation (attelle, plâtre…)', 'attelle;platre;immobilis;strapping;botte;chevillere;orthese;contention', 'Immobilisation posée.');
I('tt_suture', 'ttt', 'Parage / suture', 'sutur plaie;sutur;parage|parer;nettoy|lavage plaie;exploration chirurgicale;fermer plaie', 'Plaie lavée, parée et prise en charge.');
I('tt_hyperbare', 'ttt', 'Oxygénothérapie hyperbare', 'caisson;hyperbare', 'Avis pour caisson hyperbare demandé.');
I('tt_lavement', 'ttt', 'Lavement / désinvagination', 'lavement;desinvagin;reduction hydrostatique|pneumatique', 'Lavement réalisé sous contrôle échographique.');
I('tt_nimodipine', 'ttt', 'Nimodipine', 'nimodipine;nimotop', 'Nimodipine débutée.');
I('tt_triptan', 'ttt', 'Triptan', 'triptan;sumatriptan;imigrane;zomig;relpax', 'Triptan prescrit.');
I('tt_igiv', 'ttt', 'Immunoglobulines IV / échanges plasmatiques', 'immunoglobulines iv|intraveineuses|polyvalentes;igiv$;echanges plasmatiques;plasmapherese;tegeline', 'Immunoglobulines IV débutées.', { needsIV: true });
I('tt_conseils', 'ttt', 'Règles hygiéno-diététiques / éducation', 'regles hygieno;hygiene dietetique|vie;education therapeutique;conseils;arret tabac;sevrage tabac|tabagique|alcool;activite physique;perdre poids;protege|protection oeil|oculaire;larmes artificielles;pommade oeil|oculaire|ophtalmique;occlusion palpebrale|oeil;agenda crises|migraine;regime sans sel', 'Conseils hygiéno-diététiques et éducation donnés.');
I('tt_stop_med', 'ttt', 'Arrêt d’un médicament en cause', 'arret|arrete|arrets|arreter|stoppe|stopper|suspends|suspendre traitement|medicament|anticoagulant|metformine|iec|diuretique|ains|ibuprofene|aspirine|kardegic|statine|lithium|neuroleptique|antibiotique|pilule', 'Médicament suspendu.');
I('tt_restriction', 'ttt', 'Restriction hydrique', 'restriction hydrique;restreindre|limiter boissons|eau|apports;restriction eau', 'Restriction hydrique prescrite.');
I('tt_nacl_hyper', 'ttt', 'NaCl hypertonique', 'nacl hypertonique;serum sale|phys|physiologique hypertonique;hypertonique;nacl 3', 'NaCl hypertonique en bolus.', { needsIV: true });
I('tt_bisphos', 'ttt', 'Bisphosphonate', 'bisphosphonate;zometa;zoledronique;pamidronate', 'Bisphosphonate administré.', { needsIV: true });
I('tt_alpha', 'ttt', 'Alphabloquant', 'alphabloquant|alpha bloquant;tamsulosine;omix;alfuzosine;xatral', 'Alphabloquant prescrit.');
I('tt_lactulose', 'ttt', 'Lactulose', 'lactulose;duphalac', 'Lactulose prescrit.');
I('tt_albumine', 'ttt', 'Albumine', 'albumine perfusion|iv;perfuser albumine;albumine$', 'Albumine perfusée.', { needsIV: true });
I('tt_vitb1', 'ttt', 'Vitamine B1', 'vitamine b1;thiamine;benerva', 'Vitamine B1 administrée.');
I('tt_antiemetique', 'ttt', 'Antiémétique', 'antiemetique|antiemetiques;ondansetron;zophren;primperan;metoclopramide;vogalene;anti vomissement', 'Antiémétique administré.');
I('tt_antispasmo', 'ttt', 'Antispasmodique', 'spasfon;antispasmod;phloroglucinol', 'Antispasmodique administré.');
I('tt_cpre', 'ttt', 'Drainage biliaire (CPRE)', 'cpre$;sphincterotomie;drainage biliaire|voies biliaires;catheterisme retrograde', 'CPRE avec drainage biliaire programmée en urgence.');
I('tt_drainage_uri', 'ttt', 'Drainage des urines (JJ / néphrostomie)', 'sonde jj;sonde double;jj$;nephrostomie;drainage urinaire;drainage urines;drainer urines|rein|reins;derivation urinaire;deriver urines', 'Drainage des urines organisé en urgence.');
I('tt_avis', 'ttt', 'Appel d’un spécialiste / du senior', 'avis|appel|appelle|appeler|contact|prevenir|previens neuro|neurolog|neurochir|cardio|urolog|uro$|rea$|reanimat|gastro|hepato|pneumo|nephro|pediatr|endocrin|infectio|senior|specialis|vascul|onco|ophtalm|orl$|psychiatr|samu|smur', 'Le spécialiste est prévenu et arrive.');
I('tt_endoscopie', 'ttt', 'Endoscopie thérapeutique en urgence', 'endoscopie urgence|therapeutique|hemostatique;ligature varices|elastique;hemostase endoscopique', 'Endoscopie digestive organisée en urgence.');
I('tt_psy', 'ttt', 'Évaluation psychiatrique / risque suicidaire', 'risque suicidaire;evaluation psy|psychiatrique;psychiatre;idees suicidaires|noires', 'Évaluation psychiatrique prévue.');

// ───────── Rédaction (ordonnance, certificat, courrier) : repérés seulement dans un document écrit ─────────
// re = motif cherché dans le texte (minuscules, sans accents, ponctuation conservée).
function W(id, label, re) { INTENTS.push({ id, cat: 'ecrit', label, kw: '', re, def: 'Noté.', docOnly: true }); }
W('doc_prescripteur', 'Identification du prescripteur (nom, qualité, RPPS)', String.raw`\b(dr|docteur|pr|interne|externe)\b|rpps|adeli|\bmedecin\b`);
W('doc_date', 'Date', String.raw`\b\d{1,2}\s?[/.-]\s?\d{1,2}\s?[/.-]\s?\d{2,4}\b|\b\d{1,2}(er)? (janvier|fevrier|mars|avril|mai|juin|juillet|aout|septembre|octobre|novembre|decembre)\b|\bdate\b|\bfait le\b|aujourd`);
W('doc_patient', 'Identification du patient (nom, prénom)', String.raw`\b(mme|madame|mr|monsieur|mlle|mademoiselle|patient|patiente|enfant)\b\s*:?\s*[a-z]|\bm\.\s*[a-z]|\bnom\b|\bprenom\b`);
W('doc_age_poids', 'Âge et/ou poids du patient', String.raw`\b\d{1,3}\s?(ans|mois|kg|kilos?)\b|\bpoids\b|\bage\b`);
W('doc_posologie', 'Posologie précise (dose, forme, nombre de prises)', String.raw`\b\d+([.,]\d+)?\s?(mg|g|ml|ui|µg|mcg|gouttes?|comprimes?|gelules?|sachets?|bouffees?|cp|cps|inhalations?|stylos?|ampoules?)\b`);
W('doc_rythme', 'Rythme des prises (matin, midi, soir, fois par jour)', String.raw`fois par jour|par jour|\/ ?j\b|\bmatin\b|\bmidi\b|\bsoir\b|au coucher|toutes les \d+|\bx ?\d\b`);
W('doc_duree', 'Durée du traitement', String.raw`pendant\s+\d+|\b\d+\s?(jours?|j|semaines?|sem|mois)\b|\bduree\b|\bqsp\b|a vie|au long cours`);
W('doc_signature', 'Signature', String.raw`\bsignature\b|\bsigne\b|\bcachet\b`);
W('doc_renouvellement', 'Renouvellement précisé', String.raw`renouvel|\bqsp\b|a renouveler|non renouvelable`);
W('doc_constat', 'Description objective de ce qui est constaté (« je constate… »)', String.raw`constate|j ai examine|avoir examine|presente\s*:|l examen (clinique )?(retrouve|montre)|a l examen`);
W('doc_dires', 'Distinguer les dires du patient (« selon ses dires »)', String.raw`selon (ses|les) dires|dit avoir|declare avoir|rapporte avoir|aux dires|selon (lui|elle)`);
W('doc_itt', "Durée d'ITT (incapacité totale de travail)", String.raw`\bitt\b|incapacite totale (de )?travail`);
W('doc_remis', 'Remis en main propre à l’intéressé(e)', String.raw`main(s)? propre|remis a l interesse|a sa demande|a la demande de l interesse|pour servir et valoir`);
W('doc_destinataire', 'Destinataire du courrier (cher confrère…)', String.raw`(cher|chere|tres cher) (confrere|consoeur|collegue)|\bconfrere\b|\bconsoeur\b|\ba l attention\b`);
W('doc_motif', 'Motif du courrier / de la demande', String.raw`\bmotif\b|je vous adresse|pour (avis|prise en charge|bilan)|adresse pour|merci de (bien vouloir|voir|recevoir)`);
W('doc_atcd', 'Antécédents et traitements en cours', String.raw`antecedent|\batcd\b|traitement (en cours|actuel|habituel)|allergi`);
W('doc_question', 'Question posée clairement au correspondant / à l’examen', String.raw`recherche (d|de)|\?|question|eliminer|a la recherche|suspicion|hypothese`);
W('doc_politesse', 'Formule de politesse / remerciements', String.raw`je vous remercie|merci (de|pour)|bien confraternellement|confraternellement|cordialement|salutations`);

const INTENT_BY_ID = Object.fromEntries(INTENTS.map(i => [i.id, i]));
