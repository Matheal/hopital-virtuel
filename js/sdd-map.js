// Situations de départ (SDD) de chaque station écrite avant l'ajout du champ `sdd` dans les cas.
// La première SDD est la porte d'entrée principale (celle du motif de venue).
// Les nouveaux cas déclarent directement `sdd: [...]` dans C({...}) ; cette table ne sert qu'aux anciens.
const SDD_MAP = {
  // Cardiologie
  'cardio-dissection': [161, 42, 19], 'cardio-oap': [162, 160, 20, 287], 'cardio-fa': [165, 166, 185, 248],
  'cardio-pericardite': [161, 18, 185, 249], 'cardio-tamponnade': [162, 43, 166], 'cardio-endocardite': [44, 18, 190],
  'cardio-bav': [159, 50, 185], 'cardio-hta': [42, 118, 282], 'cardio-ischemie-membre': [71, 15, 248],
  'cardio-tvp': [87, 54, 248], 'cardio-nstemi': [161, 204, 185], 'cardio-angor': [161, 285, 320],
  'cardio-rac': [18, 50, 162], 'cardio-myocardite': [161, 204, 44], 'cardio-tsv': [165, 166, 185],
  'cardio-choc-cardio': [43, 162, 204], 'cardio-tv': [165, 166, 50, 185], 'cardio-aomi': [69, 19, 320],
  'cardio-sca': [161, 185, 204, 248],
  // Digestif
  'gastro-hdh': [14, 10, 60, 249], 'gastro-pancreatite': [4, 205, 13], 'gastro-cholecystite': [4, 44, 186],
  'gastro-angiocholite': [47, 44, 198], 'gastro-occlusion': [3, 13, 1, 224], 'gastro-perforation': [4, 224],
  'gastro-sigmoidite': [4, 44, 203], 'gastro-colique-hep': [4, 12], 'gastro-cirrhose': [3, 47, 6],
  'gastro-hepatite': [47, 206, 236], 'gastro-varices': [14, 60, 218], 'gastro-ischemie-mes': [4, 10],
  'gastro-hernie': [9, 13, 4], 'gastro-ccr': [10, 217, 17, 303], 'gastro-gea-adulte': [2, 13, 191],
  'gastro-rgo': [161, 52], 'gastro-crohn': [2, 4, 17], 'gastro-cdiff': [2, 348, 311], 'gastro-appendicite': [4, 44],
  // Gynéco-obstétrique
  'gyneco-preeclampsie': [53, 118, 54], 'gyneco-hpp': [110, 60], 'gyneco-torsion-annexe': [99, 13, 106],
  'gyneco-fcs': [111, 99], 'gyneco-salpingite': [99, 44, 104], 'gyneco-map': [98], 'gyneco-contraception': [257, 294],
  'gyneco-contra-urgence': [257], 'gyneco-hrp': [111, 98, 60], 'gyneco-praevia': [111, 60],
  'gyneco-pna-gravidique': [44, 36, 189], 'gyneco-diabete-gesta': [304, 208, 268], 'gyneco-rpm': [109, 44],
  'gyneco-endometre': [112, 229], 'gyneco-endometriose': [99, 33, 35], 'gyneco-sein': [164, 303],
  'gyneco-hyperemese': [13, 12], 'gyneco-ivg': [332], 'gyneco-geu': [99, 112, 43, 60],
  // Néphro-urologie
  'nephro-cn': [36, 4, 102], 'nephro-cn-febrile': [36, 44], 'nephro-hyperk': [201, 74, 185], 'nephro-ira': [199, 22, 32],
  'nephro-rau': [97, 23], 'nephro-hypona': [202, 119], 'nephro-hypercalcemie': [200, 61, 193],
  'nephro-nephrotique': [54, 212, 211], 'nephro-prostatite': [96, 44, 23], 'nephro-cystite': [96, 182],
  'nephro-vessie': [102, 314], 'nephro-irc': [290, 199, 281], 'nephro-gnrp': [199, 102, 14],
  'nephro-rhabdo': [199, 27, 201], 'nephro-choc-septique': [44, 43, 119], 'nephro-hypok': [201, 74, 253],
  'nephro-hbp': [23, 95], 'nephro-orchiepididymite': [100, 108, 101, 305], 'nephro-pna': [44, 36, 189],
  // Neurologie
  'neuro-hsa': [118, 226], 'neuro-eme': [120, 28], 'neuro-crise': [120, 289], 'neuro-meningite': [118, 44, 183],
  'neuro-encephalite': [119, 44, 183], 'neuro-ait': [121, 138], 'neuro-migraine': [118, 257],
  'neuro-gbs': [74, 66, 73], 'neuro-sep': [138, 121], 'neuro-myasthenie': [143, 139, 74],
  'neuro-hsd-chronique': [119, 121, 27], 'neuro-compression': [72, 74, 227], 'neuro-queue-cheval': [36, 97, 121],
  'neuro-parkinson': [128, 126], 'neuro-tumeur': [118, 13, 226], 'neuro-pfp': [127], 'neuro-avf': [118, 144],
  'neuro-alzheimer': [131, 298, 330], 'neuro-avc': [121, 134],
  // Pédiatrie
  'pedia-gea': [32, 2, 13], 'pedia-convulsion': [120, 44], 'pedia-meningite': [44, 46, 183], 'pedia-purpura': [89, 44, 37],
  'pedia-laryngite': [160, 146], 'pedia-iia': [13, 4, 10], 'pedia-pylore': [13, 26], 'pedia-fievre-nn': [44, 182],
  'pedia-asthme': [160, 283], 'pedia-acidocetose': [61, 208, 32], 'pedia-oma': [153, 44], 'pedia-angine': [145, 44],
  'pedia-secoue': [321, 46, 120], 'pedia-corps-etranger': [149, 160], 'pedia-pna': [44, 189], 'pedia-kawasaki': [44, 37, 91],
  'pedia-pile': [149, 325], 'pedia-torsion': [100], 'pedia-bronchiolite': [160, 167],
  // Pneumologie
  'pneumo-ep': [162, 161, 248], 'pneumo-pno': [161, 162], 'pneumo-pno-compressif': [160, 177],
  'pneumo-aag': [160, 283], 'pneumo-bpco': [162, 192, 286], 'pneumo-pleuresie': [162, 20],
  'pneumo-cancer': [167, 17, 314], 'pneumo-tuberculose': [167, 188, 274, 310], 'pneumo-legionellose': [44, 162, 20],
  'pneumo-hemoptysie': [14, 163], 'pneumo-grippe': [44, 167, 322], 'pneumo-saos': [156, 135, 21],
  'pneumo-asthme': [283, 167], 'pneumo-sarcoidose': [16, 67, 85], 'pneumo-inhalation': [62, 44, 162],
  'pneumo-fpi': [162, 20], 'pneumo-covid': [162, 44, 160], 'pneumo-coqueluche': [167, 322], 'pneumo-pac': [44, 167, 255],
  // Urgences
  'urg-anaphylaxie': [169, 151, 43, 299], 'urg-hypoglycemie': [209, 28], 'urg-opiaces': [340, 28],
  'urg-paracetamol': [340, 125], 'urg-acidocetose': [208, 13, 192], 'urg-purpura': [89, 44], 'urg-tc-avk': [172, 248, 218],
  'urg-co': [118, 12, 340], 'urg-entorse': [173, 243], 'urg-col-femur': [27, 173], 'urg-plaie-main': [170],
  'urg-polytrauma': [176, 60, 43], 'urg-syncope': [50], 'urg-coup-chaleur': [44, 119], 'urg-ethylisme': [49, 313],
  'urg-globe': [97, 119], 'urg-brulure': [168], 'urg-morsure': [169, 170], 'urg-aaa': [36, 43, 8],
};
for (const c of CASES) {
  if (!c.sdd || !c.sdd.length) c.sdd = SDD_MAP[c.id] || [];
  // Les premiers cas, écrits avant les formats, n'ont pas ces champs.
  c.format = c.format || 'clinique'; c.docs = c.docs || []; c.write = c.write || null;
}
