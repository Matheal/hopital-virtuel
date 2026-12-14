// Vrais documents d'examens complémentaires : ECG de la base PTB-XL (PhysioNet, CC BY 4.0) et imageries libres (Wikimedia Commons).
// Chaque entrée remplace le texte du résultat par sa vraie lecture, et ajoute le document à ouvrir.
// `keys` : ce qu'on attend d'une lecture structurée à voix haute (station « Iconographie ») → [libellé, mots-clés, points].
const K = {
  sinusal: ['Rythme sinusal', 'sinusal|sinusale;sinus$'],
  regulier: ['Rythme régulier', 'regulier|reguliere'],
  irregulier: ['Rythme irrégulier', 'irregulier|irreguliere|irregularite;arythmie'],
  tachy: ['Tachycardie (fréquence > 100/min)', 'tachycard;fc 1|11|12|13|14|15|16|17|18$;rapide'],
  brady: ['Bradycardie (fréquence < 60/min)', 'bradycard;lent|lente'],
  qrsFins: ['QRS fins', 'qrs fin|fins|etroit|etroits|normaux'],
  pasP: ["Absence d'onde P", 'absence onde;onde|ondes p$ absent|absente|absentes|visible|visibles|vue|voit;pas onde|ondes p$'],
  fa: ['Conclusion : fibrillation atriale', 'fibrillation;fa$;acfa;arythmie complete'],
};
const MEDIA_ECG = {
  stemiInf: { ecg: '12899', text: "Rythme sinusal. Sus-décalage du segment ST en DII, DIII et aVF (convexe, maximal en DIII), avec sous-décalage en miroir en aVL. QRS fins : SCA avec sus-décalage du ST inférieur.",
    keys: [K.sinusal, ['Sus-décalage du ST en inférieur (DII, DIII, aVF)', 'sus decal|elev inferieur|diii|dii|avf;sus decal;elevation st', 2],
      ['Miroir en aVL / DI', 'miroir;sous decal avl|lateral|di$|haut;reciproque'], ['Conclusion : SCA ST+ inférieur', 'sca|infarctus|idm|stemi inferieur;st+ inferieur;sca st;sca sus', 2]] },
  necroseAnt: { ecg: '3177', text: "Rythme sinusal. Ondes QS de V1 à V3 et sus-décalage du ST persistant de V2 à V5 : nécrose antérieure étendue constituée (infarctus antérieur récent). Voltages faibles dans les dérivations frontales.",
    keys: [K.sinusal, ['Ondes Q / QS en antérieur (V1-V3)', 'onde|ondes q$|qs$;qs$;necrose', 2], ['Sus-décalage du ST en antérieur (V2-V5)', 'sus decal|elev v2|v3|v4|v5|anterieur;sus decal', 2],
      ['Conclusion : infarctus antérieur étendu', 'infarctus|idm|necrose|sca anterieur|antero', 2]] },
  stLat: { ecg: '593', text: "Rythme sinusal. Sous-décalage du ST en DI, aVL, V5 et V6, ondes T négatives en DI et aVL. Pas de sus-décalage du ST : ischémie latérale (SCA sans sus-décalage du ST).",
    keys: [K.sinusal, ['Sous-décalage du ST en latéral (DI, aVL, V5-V6)', 'sous decal;depression st;sous decalage', 2], ['Ondes T négatives en DI / aVL', 'onde|ondes t$ negativ|inver;t$ negativ'],
      ['Pas de sus-décalage du ST', 'pas sus;sans sus;absence sus;aucun sus'], ['Conclusion : SCA sans sus-décalage / ischémie', 'sca sans sus;sca non st;nstemi;ischemi;st moins;sans sus decal', 2]] },
  bav3: { ecg: '959', fc: 40, text: "Bloc atrioventriculaire complet (3e degré) : ondes P régulières (environ 95/min) totalement dissociées des QRS ; rythme d'échappement ventriculaire lent à environ 40/min.",
    keys: [['Ondes P régulières, plus nombreuses que les QRS', 'onde|ondes p$ regulier|nombreu|plus|dissoci;p$ dissoci'], ['Dissociation atrioventriculaire', 'dissociation;dissocie|dissociees;aucun rapport'],
      ['Échappement lent (~40/min)', 'echappement;bradycard;lent|lente;40$'], ['Conclusion : BAV complet (3e degré)', 'bav|bloc complet|3$|iii$|troisieme;bav 3;bav complet;bloc auriculo complet', 2]] },
  tsv: { ecg: '1919', fc: 170, text: "Tachycardie régulière à QRS fins à environ 170/min, sans onde P visible : tachycardie jonctionnelle (tachycardie supraventriculaire paroxystique).",
    keys: [K.tachy, K.regulier, K.qrsFins, K.pasP, ['Conclusion : tachycardie jonctionnelle / TSV', 'jonctionnel|jonctionnelle;tsv$;supraventricul;bouveret;reentree', 2]] },
  faRapide: { ecg: '4117', fc: 130, text: "Fibrillation atriale rapide à environ 130/min : rythme irrégulier, pas d'onde P (trémulations de la ligne de base), QRS fins.",
    keys: [K.irregulier, K.pasP, K.tachy, K.qrsFins, [...K.fa, 2]] },
  faLente: { ecg: '8215', fc: 80, text: "Fibrillation atriale à environ 80/min : rythme irrégulier, pas d'onde P, QRS fins. Pas de signe d'ischémie aiguë.",
    keys: [K.irregulier, K.pasP, K.qrsFins, [...K.fa, 2]] },
  microvolt: { ecg: '9133', fc: 115, text: "Tachycardie sinusale à environ 115/min, microvoltage dans les dérivations frontales (QRS de faible amplitude).",
    keys: [K.sinusal, K.tachy, ['Microvoltage (QRS de faible amplitude)', 'microvoltage;micro voltage;bas|faible voltage|amplitude;microvolt', 2]] },
  hvg: { ecg: '138', text: "Rythme sinusal. Hypertrophie ventriculaire gauche électrique : très grands voltages précordiaux (indice de Sokolow-Lyon nettement > 35 mm). Pas de sus-décalage du ST.",
    keys: [K.sinusal, ['Grands voltages / indice de Sokolow > 35 mm', 'sokolow;voltage|voltages|amplitude grand|grands|ample|amples|eleve;cornell'], ['Conclusion : hypertrophie ventriculaire gauche', 'hypertrophie ventric|vg$|gauche;hvg$', 2]] },
  hvg2: { ecg: '1451', text: "Rythme sinusal. Signes d'hypertrophie ventriculaire gauche électrique (grands voltages précordiaux, indice de Sokolow-Lyon > 35 mm).",
    keys: [K.sinusal, ['Grands voltages / indice de Sokolow > 35 mm', 'sokolow;voltage|voltages|amplitude grand|grands|ample|amples|eleve'], ['Conclusion : hypertrophie ventriculaire gauche', 'hypertrophie ventric|vg$|gauche;hvg$', 2]] },
  sequelleInf: { ecg: '1577', text: "Rythme sinusal à environ 90/min. Onde Q en DIII et aVF : séquelle de nécrose inférieure ancienne. Pas de sus-décalage du ST.",
    keys: [K.sinusal, ['Ondes Q en inférieur (DIII, aVF)', 'onde|ondes q$;qs$', 2], ['Conclusion : séquelle de nécrose inférieure', 'sequelle|ancien|ancienne|necrose|infarctus inferieur;necrose', 2]] },
  tNeg: { ecg: '1514', text: "Rythme sinusal. Ondes T négatives de V2 à V4 (troubles de la repolarisation), sans sus-décalage du ST.",
    keys: [K.sinusal, ['Ondes T négatives en V2-V4', 'onde|ondes t$ negativ|inver;t$ negativ;trouble repolarisation', 2]] },
  normal: { ecg: '3', text: "ECG normal : rythme sinusal de fréquence normale, PR, QRS et QT normaux, pas de trouble de la repolarisation, pas de pré-excitation ni d'aspect de Brugada.",
    keys: [K.sinusal, ['Fréquence normale (60-100/min)', 'frequence normal;fc normal;60|65|70|75|80$'], ['PR, QRS et QT normaux', 'pr$|qrs|qt normal|normaux|fins'], ['Conclusion : ECG normal', 'ecg normal;normal$', 2]] },
  normal2: { ecg: '10', text: "ECG normal : rythme sinusal de fréquence normale, conduction et repolarisation normales.",
    keys: [K.sinusal, ['Conduction normale (PR, QRS)', 'pr$|qrs|conduction normal|normaux|fins'], ['Conclusion : ECG normal', 'ecg normal;normal$', 2]] },
  normal3: { ecg: '21', text: "ECG normal : rythme sinusal de fréquence normale, sans anomalie de conduction ni de la repolarisation.",
    keys: [K.sinusal, ['Conduction normale (PR, QRS)', 'pr$|qrs|conduction normal|normaux|fins'], ['Conclusion : ECG normal', 'ecg normal;normal$', 2]] },
  tachySin: { ecg: '698', text: "Tachycardie sinusale. Pas d'autre anomalie (pas de trouble de la repolarisation).",
    keys: [K.sinusal, K.tachy, ['Pas de trouble de la repolarisation', 'pas trouble;sans trouble;repolarisation normal;pas anomalie'], ['Conclusion : tachycardie sinusale', 'tachycardie sinusale;tachycard sinus', 2]] },
  tachySin2: { ecg: '887', text: "Tachycardie sinusale, sans autre anomalie.",
    keys: [K.sinusal, K.tachy, ['Conclusion : tachycardie sinusale', 'tachycardie sinusale;tachycard sinus', 2]] },
  bradySin: { ecg: '568', fc: 48, text: "Bradycardie sinusale à environ 48/min, QRS fins, QT normal.",
    keys: [K.sinusal, K.brady, K.qrsFins, ['Conclusion : bradycardie sinusale', 'bradycardie sinusale;bradycard sinus', 2]] },
};
// Imageries libres de Wikimedia Commons (auteur et licence affichés sous l'image ; vérifiées une par une).
const RX = 'Radiographie thoracique de face', TDMC = 'Scanner cérébral sans injection';
const cm = (artist, lic, file) => ({ credit: `${artist}, ${lic}, via Wikimedia Commons`, page: `https://commons.wikimedia.org/wiki/File:${file}` });
const MEDIA_IMG = {
  rxPno: { img: 'img/rx-pneumothorax-gauche.jpg', title: RX, ...cm('Clinical Cases', 'CC BY-SA 2.5', 'Pneumothorax_CXR.jpg'),
    text: "Pneumothorax gauche complet : hyperclarté avasculaire de tout l'hémithorax gauche, ligne pleurale bien visible, poumon gauche rétracté vers le hile. Pas de déviation médiastinale franche.",
    keys: [['Hyperclarté sans trame vasculaire', 'hyperclarte;sans trame|vaisseau|vasculaire;avasculaire;clarte anormal'], ['Poumon rétracté au hile / ligne pleurale', 'ligne pleural|pleurale;retract|collab|collapse|decolle;moignon'],
      ['Côté gauche', 'gauche'], ['Conclusion : pneumothorax complet', 'pneumothorax;pno$', 2]] },
  rxOap: { img: 'img/rx-oap-kerley.jpg', title: RX, ...cm('Mikael Häggström', 'CC0', 'Chest_radiograph_of_a_lung_with_Kerley_B_lines.jpg'),
    text: "Cardiomégalie, syndrome interstitiel avec lignes de Kerley B aux bases, redistribution vasculaire vers les sommets, émoussement des culs-de-sac pleuraux : œdème pulmonaire cardiogénique. Fils de sternotomie (chirurgie cardiaque ancienne).",
    keys: [['Cardiomégalie', 'cardiomegal;gros coeur;index cardio;silhouette cardiaque elargi|augmente'], ['Lignes de Kerley / syndrome interstitiel', 'kerley;ligne|lignes b$;interstitiel;septal'],
      ['Épanchement pleural / culs-de-sac émoussés', 'epanchement;emousse|comble cul|culs'], ['Conclusion : œdème pulmonaire cardiogénique', 'oedeme pulmonaire;oap$;insuffisance cardiaque;surcharge', 2]] },
  rxPneumoperit: { img: 'img/rx-pneumoperitoine.jpg', title: 'Radiographie thoracique (au lit)', ...cm('Bill Rhodes from Asheville', 'CC BY 2.0', 'Pneumoperitoneum_chest_X-ray.jpg'),
    text: 'Radiographie au lit : croissant gazeux clair sous la coupole diaphragmatique droite : pneumopéritoine.',
    keys: [['Croissant gazeux sous une coupole', 'croissant;gaz|gazeux|air|clarte sous|coupole|diaphragm;sous diaphragmatique'], ['Conclusion : pneumopéritoine', 'pneumoperitoine;perforation', 2]] },
  rxCarafe: { img: 'img/rx-coeur-carafe.jpg', title: RX, ...cm('Hellerhoff', 'CC BY-SA 3.0', '29-01-Perikarderguss_20_Jahre_Perimyokarditis_pa_Clostridien.png'),
    text: "Cardiomégalie globuleuse et symétrique « en carafe » (silhouette cardiaque très élargie, bords rectilignes), sans surcharge pulmonaire : évoque un épanchement péricardique abondant.",
    keys: [['Cardiomégalie globuleuse « en carafe »', 'carafe;cardiomegal;globuleu;silhouette|ombre cardiaque elargi|gros'], ['Pas de surcharge pulmonaire', 'pas surcharge|oedeme;poumons clairs|normaux;sans surcharge'],
      ['Conclusion : épanchement péricardique', 'epanchement pericard;pericard', 2]] },
  tdmHsa: { img: 'img/tdm-hsa.jpg', title: TDMC, ...cm('Lipothymia', 'CC BY-SA 3.0', 'Subarachnoid_haemorrhage.jpg'),
    text: "Scanner cérébral sans injection : hyperdensité spontanée des citernes de la base (citerne suprasellaire et citernes périmésencéphaliques) : hémorragie sous-arachnoïdienne. Pas d'hématome intraparenchymateux sur cette coupe.",
    keys: [['Hyperdensité des citernes de la base', 'hyperdens;citerne|citernes;sang espace|citerne'], ['Conclusion : hémorragie sous-arachnoïdienne', 'hemorragie meningee|sous|arachnoid;hsa$;meningee', 2]] },
  rxSarcoidose: { img: 'img/rx-adenopathies-hilaires.jpg', title: RX, ...cm('James Heilman, MD', 'CC BY-SA 4.0', 'HilarAdenopathyNo.png'),
    text: 'Adénopathies hilaires bilatérales et symétriques, parenchyme pulmonaire normal : aspect de sarcoïdose de stade I.',
    keys: [['Adénopathies hilaires bilatérales', 'adenopath;hile|hiles elargi|gros|bilateral;hilaire'], ['Parenchyme normal', 'parenchyme normal;poumons normaux|clairs;pas opacite|infiltrat'],
      ['Conclusion : sarcoïdose (stade I)', 'sarcoidose;stade i$|1$', 2]] },
};
// Quels cas reçoivent quel vrai document (le texte du cas est remplacé par la lecture du vrai tracé).
const MEDIA_USE = {
  bs_ecg: {
    'cardio-sca': 'stemiInf', 'cardio-choc-cardio': 'necroseAnt', 'cardio-nstemi': 'stLat', 'cardio-bav': 'bav3', 'cardio-tsv': 'tsv',
    'cardio-fa': 'faRapide', 'cardio-ischemie-membre': 'faRapide', 'gastro-ischemie-mes': 'faRapide', 'neuro-avc': 'faLente', 'urg-tc-avk': 'faLente',
    'cardio-tamponnade': 'microvolt', 'cardio-dissection': 'hvg', 'cardio-hta': 'hvg2', 'cardio-rac': 'hvg', 'urg-aaa': 'sequelleInf', 'neuro-hsa': 'tNeg',
    'cardio-angor': 'normal', 'cardio-aomi': 'normal2', 'gastro-rgo': 'normal3', 'neuro-crise': 'normal2', 'pneumo-pno': 'normal3', 'pneumo-sarcoidose': 'normal',
    'urg-paracetamol': 'normal2', 'urg-syncope': 'normal', 'neuro-ait': 'normal3', 'urg-globe': 'normal2', 'cardio-endocardite': 'normal', 'urg-col-femur': 'normal3',
    'cardio-oap': 'tachySin', 'nephro-ira': 'tachySin2', 'neuro-gbs': 'tachySin', 'pneumo-bpco': 'tachySin2', 'urg-anaphylaxie': 'tachySin', 'urg-hypoglycemie': 'tachySin2',
    'urg-acidocetose': 'tachySin', 'urg-co': 'tachySin2', 'urg-coup-chaleur': 'tachySin', 'urg-ethylisme': 'tachySin2', 'pneumo-ep': 'tachySin',
    'psy-anorexie': 'bradySin', 'urg-opiaces': 'bradySin',
  },
  img_rx_thorax: { 'pneumo-pno': 'rxPno', 'cardio-oap': 'rxOap', 'gastro-perforation': 'rxPneumoperit', 'cardio-tamponnade': 'rxCarafe', 'pneumo-sarcoidose': 'rxSarcoidose' },
  img_tdm_cerebral: { 'neuro-hsa': 'tdmHsa' },
};
const MEDIA_LIB = { ...MEDIA_ECG, ...MEDIA_IMG };

(function applyMedia() {
  for (const [intent, map] of Object.entries(MEDIA_USE)) {
    for (const [caseId, key] of Object.entries(map)) {
      const c = CASES.find(x => x.id === caseId), m = MEDIA_LIB[key];
      if (!c || !m) { console.warn('média : cas ou document inconnu', caseId, key); continue; }
      c.answers[intent] = m.text;
      if (m.fc && c.vitals && c.vitals.fc != null) c.vitals.fc = m.fc; // le scope affiche la fréquence du vrai tracé
      (c.media = c.media || {})[intent] = Object.assign({ key }, m);
    }
  }
})();
