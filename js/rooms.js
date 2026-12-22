// Stations jouables en chambre 3D. Une station absente d'ici garde l'affichage classique.
// coeur : intensité du souffle selon le foyer (0 à 1) ; poumons : bruit par défaut ; pa : tension par bras.
const FOYERS = { aortique: 'aortique', pulmonaire: 'pulmonaire', tricuspide: 'tricuspide', mitral: 'mitral' };
const CHAMPS = { sommetD: 'sommet droit', sommetG: 'sommet gauche', moyenD: 'champ moyen droit', moyenG: 'champ moyen gauche', baseD: 'base droite', baseG: 'base gauche' };
const ROOMS = {
  'cardio-dissection~examen': {
    hair: '#6d6258', skin: '#e2a483',
    coeur: { souffle: 'diastolique', foyers: { aortique: 1, tricuspide: 0.6, pulmonaire: 0.4, mitral: 0.15 } },
    poumons: { bruit: 'normal' },
    pa: { D: [188, 102], G: [142, 80] },
    pouls: { D: 'Pouls radial droit bien frappé.', G: 'Pouls radial gauche nettement diminué.' },
  },
};
// Gestes qui ne rapportent des points que si le pavillon est posé aux bons endroits.
const ROOM_GATES = {
  ex_ac: { total: 4, noms: FOYERS, mot: 'foyers', msg: '🩺 Prends le stéthoscope et pose-le sur le thorax : chaque foyer bien placé rapporte des points.' },
  ex_ap: { total: 6, noms: CHAMPS, mot: 'champs pulmonaires', msg: '🩺 Prends le stéthoscope et pose-le sur le thorax : chaque foyer bien placé rapporte des points.' },
};
