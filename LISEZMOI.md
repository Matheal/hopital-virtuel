# Hôpital Virtuel · ECOS

Simulateur gratuit de patients virtuels façon ECOS. Il fonctionne dans le navigateur (Mac, iPhone, iPad, PC) et s'installe comme une application.

## Tester sur le Mac

Dans le Terminal, depuis ce dossier :

```bash
python3 -m http.server 8765
```

Puis ouvre http://localhost:8765 dans Safari ou Chrome.

## Mettre en ligne gratuitement (pour l'iPhone, l'iPad et les amis)

1. Crée un compte gratuit sur https://github.com.
2. Crée un nouveau dépôt **public** (par exemple `hopital-ecos`).
3. « Add file → Upload files » : glisse tout le contenu de ce dossier (index.html, css, js, icons, manifest.webmanifest, sw.js).
4. Settings → Pages → Source : « Deploy from a branch », branche `main`, dossier `/ (root)`.
5. Au bout d'une minute, le site est en ligne à l'adresse `https://<ton-pseudo>.github.io/hopital-ecos/`.

**Installer sur iPhone / iPad** : ouvre le lien dans Safari → bouton Partager → « Sur l'écran d'accueil ».

La reconnaissance vocale demande une connexion HTTPS : elle marche sur GitHub Pages et sur localhost.

## Structure

| Fichier | Rôle |
|---|---|
| `js/nlp.js` | Compréhension du texte libre (mots-clés, tolérance aux fautes, phrases apprises, « tu voulais dire ») |
| `supabase/functions/comprendre/` | IA de secours (Gemini gratuit) quand les mots-clés ne comprennent pas : voir COMPTES.md § 7 |
| `js/intents.js` | Toutes les actions reconnues (questions, examens, traitements) avec leurs mots-clés |
| `js/engine.js` | Moteur de station : chrono, constantes qui évoluent, arrêt cardiaque, score |
| `js/room3d.js` | Chambre 3D : décor, patient, caméra, outils (stéthoscope, tensiomètre, lampe, marteau) |
| `js/signes3d.js` | Signes visibles sur la peau du patient 3D : éruptions, bulles, œdèmes, et leur réaction au doigt et à la lampe |
| `js/rooms.js` | Les 48 stations jouables en chambre 3D : apparence du patient, signes visibles, ce qu'on y entend ou mesure, et comment juger les conclusions dites par l'étudiant (`Constat`) |
| `js/auscult.js` | Calcul de chaque bruit du cœur et des poumons d'après sa définition (aucun fichier audio) |
| `js/sounds.js` | Lecture des sons : auscultation, scope, matériel |
| `js/carriere.js` | Carrière : XP, grades, services éclairés, badges, série de jours (tout est recalculé à partir des scores) |
| `js/garde.js` | Mode garde : priorités de tri des patients (`TRI`), déroulé, salle d'attente et bilan |
| `js/hopital-cas.js` | Hôpital vivant : les 6 patients de médecine interne, jour par jour (décisions attendues, erreurs, résultats, conséquences) |
| `js/hopital-cardio.js` | Hôpital vivant : les 6 patients de cardiologie, même format |
| `js/hopital-pneumo.js` | Hôpital vivant : les 6 patients de pneumologie, même format |
| `js/hopital-neuro.js` | Hôpital vivant : les 6 patients de neurologie, même format |
| `js/hopital-pedia.js` | Hôpital vivant : les 6 enfants de pédiatrie, même format, avec des seuils d'alerte par âge |
| `js/collegues.js` | Hôpital vivant : ce que comprennent et répondent l'infirmier·e, le senior, l'accueil et les correspondants au téléphone |
| `js/sons3d.js` | Sons de l'hôpital 3D, calculés et situés dans l'espace (sonnette, scope, pas, portes, ascenseur) |
| `js/hopital3d.js` | Hôpital en 3D à la première personne : hall, ascenseur, étage, marche, collisions, points d'action |
| `js/urgences3d.js` | Les urgences en 3D pour le mode garde : salle d'attente, tri, cinq box, poste de soins |
| `js/bloc-cas.js` | Bloc opératoire : les trois interventions (patient, check-list avec ses pièges, questions, prescriptions attendues) et leurs sources |
| `js/bloc.js` | Bloc opératoire : déroulé, notation, dessins du champ opératoire et écrans |
| `js/bloc3d.js` | Le bloc en 3D : vestiaire, auge, accueil des patients, salle 1, salle de réveil |
| `js/imagerie-cas.js` | Imagerie : les dossiers des clichés (zones à montrer, délai, conduite) et les patients à voir avant leur examen, avec les sources |
| `js/imagerie.js` | Imagerie : tirage d'une vacation, notation, visionneuse et écrans |
| `js/imagerie3d.js` | Le service d'imagerie en 3D : radiographie, scanner, IRM, box, salle de lecture |
| `js/dechoc-cas.js` | Déchocage : les ordres compris par l'équipe et les sept patients (évolution, résultats, attendus, erreurs, sources) |
| `js/dechoc.js` | Déchocage : lecture des ordres, temps réel, arrêt cardiaque, notation, scope et écrans |
| `js/dechoc3d.js` | La salle de déchocage en 3D |
| `js/samu-cas.js` | SAMU : gestes du terrain, sacs, questions et conseils de l'appel, les huit sorties |
| `js/samu.js` | SAMU : appel, route, soins sur place, transport, bilan et écrans (avec le moteur du déchocage) |
| `js/samu3d.js` | SAMU : la régulation, l'ambulance et les huit lieux en 3D |
| `js/rea-cas.js` | Réanimation : ordres, réglages des machines, les huit patients et leurs familles |
| `js/rea.js` | Réanimation : le corps qui réagit, le temps, les lits, les familles, bilan et écrans |
| `js/rea3d.js` | Réanimation : le service en 3D (chambres vitrées, machines, salon des familles) |
| `js/coeur.js` | Un cœur calculé : activation dans l'espace, douze dérivations, troubles réglables, câbles inversés |
| `js/ecg-cas.js` | Atelier ECG : 38 tracés (27 vrais, 11 calculés) avec situation et correction, 8 poses ratées, sources |
| `js/atelier.js` | Atelier ECG : lecture au compas, pile à trier, pose des électrodes, cœur à dérégler, notation et écrans |
| `js/atelier3d.js` | Atelier ECG en 3D : la salle, le mannequin et le cœur transparent |
| `js/mains-cas.js` | Atelier de gestes : six gestes, dix-huit patients, attendus, imprévus, corrections, sources |
| `js/mains.js` | Atelier de gestes : corps à palper, aiguille, suture, massage, notation et écrans |
| `js/mains3d.js` | Atelier de gestes en 3D : la salle, l’avant-bras, le dos et le massage |
| `js/cabinet-cas.js` | Cabinet de médecine générale : onze patients, dix-huit consultations sur trois matinées, ce qui change d’une fois à l’autre, sources |
| `js/cabinet.js` | Cabinet : agenda, consultation écrite, tri au téléphone, motif dit à la porte, notation et écrans |
| `js/cabinet3d.js` | Cabinet en 3D : la salle d’attente, le bureau, le domicile |
| `js/psy-cas.js` | Psychiatrie : dix patients inventés, dix-huit entretiens dont quatre suivis sur trois rendez-vous, sources |
| `js/psy.js` | Psychiatrie : entretien écrit, silences, lien, décision, notation et écrans |
| `js/psy3d.js` | Psychiatrie en 3D : bureau d’entretien, chambre, box calme ; la posture suit le lien |
| `js/surprises.js` | Les événements surprises : contenu, fréquence (Aucune, Rares, Fréquentes) et affichage ; jamais pendant une station |
| `js/maternite-cas.js` | Maternité : tracés du cœur fœtal, accouchements, nouveau-nés, suites de couches, sources |
| `js/maternite.js` | Maternité : dessin des tracés, notation et écrans |
| `js/maternite3d.js` | La maternité en 3D : salle de naissance, accueil du nouveau-né, chambres, poste de soins |
| `js/nuit-cas.js` | Garde de nuit : les dix-huit appels possibles (réponses, consignes, conduite, sources) |
| `js/nuit.js` | Garde de nuit : téléphone, tri, heure, notation et écrans |
| `js/nuit3d.js` | Les étages la nuit en 3D |
| `js/hopital.js` | Hôpital vivant : temps, ordres écrits librement, nuits, sauvegarde, note, et écrans (plan, dossier, soir, bilan) |
| `js/rooms-garde.js` | Chambres 3D des cas complets, en garde ou lancés seuls (les autres patients reprennent `js/rooms.js`) |
| `js/rooms-cas.js` | Chambres 3D des 85 autres cas complets avec un examen (45 cas sans examen physique noté restent en écran classique) |
| `js/histoire-cas.js` | L'histoire de l'hôpital : personnages, cinq chapitres, 34 scènes à choix |
| `js/histoire.js` | Mon personnage : apparence, chambre de garde, qualités, relations, écrans de l'histoire (le prénom reste sur l'appareil) |
| `js/perso3d.js` | Le personnage, sa chambre de garde et les décors des scènes en 3D |
| `js/rooms-cas2.js` | Chambres 3D de 38 patients ajoutés en décembre (`js/cases/sdd-8.js` à `sdd-11.js`) |
| `js/appels.js` | Les 31 stations d'appel téléphonique entre soignants (méthode SAED) : correspondant, éléments attendus, questions posées, consignes à redire, exemple d'appel, et déroulé de la conversation |
| `js/gestes.js` | Les 32 stations Procédure : matériel à choisir (et intrus), étapes dans l'ordre, erreurs dangereuses, imprévu, et déroulé du geste |
| `js/ecoute.js` | Page « Bruits d'auscultation » : écouter chaque bruit avec son tracé |
| `js/voice.js` | Dictée vocale et voix du patient (gratuites, intégrées au navigateur) |
| `js/accueil.js` | Accueil : personnage, bouton « Reprendre », quatre portes ; page des stations ECOS (recherche, filtres, services) |
| `js/entree.js` | Pages d'entrée des modes : vue du lieu, titre, règles repliables (images dans `img/lieux`, photographiées dans la 3D du site) |
| `js/bilan.js` | Bilans : en-tête commun (lieu, note) et tri des lignes « à revoir, en partie, réussi » (ne change aucune note) |
| `js/hall3d.js` | Le hall de l'accueil en 3D : décor, portes, déplacement du personnage |
| `js/app.js` | Interface : patients, situations, porte de station, station, débrief |
| `js/config.js` | Adresse et clé publique du projet Supabase (vides = pas de comptes) |
| `js/cloud.js` | Comptes et données en ligne (API Supabase, sans bibliothèque) |
| `js/social.js` | Écrans de connexion, pseudo, amis, classement, défis |
| `supabase/schema.sql` | Base de données et règles de sécurité, à coller dans Supabase |
| `js/casekit.js` | Format compact `C({...})` pour écrire un cas (grille, débrief générés) |
| `js/cases/*.js` | Les cas cliniques : 19 par service, 152 au total |
| `sw.js` | Fonctionnement hors ligne (à chaque mise à jour, change `VERSION`) |

## Ajouter un cas

Copie un bloc `C({...})` d'un fichier de `js/cases/` (ex. `neuro-1.js`), change l'`id` et le contenu, puis ajoute le fichier s'il est nouveau : une ligne `<script>` dans `index.html` et son chemin dans `sw.js`. Les identifiants utilisables (`motif`, `ex_abdo`, `tt_c3g`…) sont dans `js/intents.js`.

## Patient 3D

- Visage animé avec [Three.js](https://threejs.org) (licence MIT, copie locale dans `vendor/three/`).
- Modèle de tête « Face Cap » de Bannaflak (bannaflak.com/face-cap), fourni avec les exemples de Three.js : `models/facecap.glb`.
- Réglage par cas avec le champ `look` : `{ skin: '#f0c2a6', pain: 0–1, flush: 0–1, sweat: 0–1, palsy: 'R', reliefBy: ['tt_…'] }`.
  Cyanose, pâleur, somnolence, dyspnée et arrêt sont calculés automatiquement à partir des constantes.
- Les enfants de moins de 15 ans ont un modèle 3D à leur âge dans la chambre 3D (stations d'examen, cas complets, gardes) ; dans les autres stations et en mode « Rapide », l'icône classique reste affichée.
- Désactivable dans ⚙️ Réglages → « Patient en 3D ».

## Comptes, amis et défis

Voir **COMPTES.md** pour activer les comptes (Supabase, gratuit) : progression synchronisée entre appareils, groupes d'amis avec code d'invitation, classement, défis sur un cas et comparaison des grilles.

## Sources des vrais documents

- **ECG** : vrais tracés 12 dérivations de la base PTB-XL (Wagner et al., PhysioNet, licence CC BY 4.0), dans `ecg/`. Le numéro du tracé est affiché sous chaque ECG.
- **Imageries** : images libres de Wikimedia Commons, dans `img/`. L'auteur, la licence et le lien vers la source sont affichés sous chaque image.
- Chaque document a été vérifié à l'œil avant d'être associé à un cas ; le texte du cas a été adapté au vrai document.
