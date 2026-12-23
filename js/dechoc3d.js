// La salle de déchocage en 3D : brancard, scope, défibrillateur, équipe qui masse, tableau des heures, sas des ambulances. Construite avec les outils de js/hopital3d.js (kit).
// Repère : on entre par le sud (z positif) et on regarde vers la tête du patient (z négatif). L'état vient du moteur (js/dechoc.js).
import * as THREE from 'three';
import { sweep } from './room3d.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI;
const LX = 8.8, Z0 = -3.4, Z1 = 3.8, PX = 4.4, PZ = -0.95, FX = 15; // salle, brancard, fond du sas des ambulances
export const ENTREE_DZ = { niveau: 'dechoc', x: 4.15, z: 2.15, lacet: -0.06, tangage: -0.13 };

export function batirDechoc(k, o, on) {
  const { C, bloc, met, tube, bille, tache, solide, image, point, objet, batir, mur, sol, plafond, neon, dans, panneau, siege, combine, personne, passant, niveaux } = k;
  const p = { ...o.patient, femme: o.patient.sex === 'F', tenue: '#d3e2e8' }, E = {}, ROUGE = '#b9362d', T = { pantalon: '#e9eef2', haut: '#e9eef2', chaussures: '#4a5a60' };
  const pose = (nom, fn, mat = [[0, 0, 0]]) => { const g = objet(fn); g.applyMatrix4(k.repere().multiply(k.matr(...mat))); niveaux.dechoc.g.add(g); return (E[nom] = g); };
  const tx = new THREE.CanvasTexture(o.scope); tx.colorSpace = THREE.SRGBColorSpace; const tab = document.createElement('canvas'); tab.width = 640; tab.height = 420; const tt = new THREE.CanvasTexture(tab); tt.colorSpace = THREE.SRGBColorSpace; tt.anisotropy = 4;

  batir('dechoc', () => {
    sol(0, Z0, LX, Z1, '#dbe5e8', 1.5); plafond(0, Z0, LX, Z1); for (const x of [2, 6.8]) for (const z of [-1.9, 1.6]) neon(x, z, 1.7, 0.5);
    mur('x', 0, LX, Z0); mur('x', 0, LX, Z1, [{ c: PX, w: 1.8, h: 2.35, plein: true }]); mur('z', Z0, Z1, 0); mur('z', Z0, Z1, LX, [{ c: 1.2, w: 2.6, h: 2.5 }]);
    for (const [w, d, x, z] of [[3.4, 0.07, PX, 0.95], [3.4, 0.07, PX, -2.75], [0.07, 3.77, PX - 1.7, -0.9], [0.07, 3.77, PX + 1.7, -0.9]]) bloc(w, 0.006, d, ROUGE, [x, 0.004, z]); // zone de travail au sol
    // Porte par laquelle on entre
    dans([PX, 0, Z1 - 0.09], [0, PI, 0], () => { for (const s of [-1, 1]) { bloc(0.86, 2.2, 0.05, '#d2dcdf', [s * 0.44, 1.11, 0.02], { r: 0.01 }); bloc(0.26, 0.6, 0.01, '#bfe3ea', [s * 0.44, 1.55, 0.05]); bloc(0.72, 0.2, 0.01, C.metal, [s * 0.44, 0.24, 0.05]); } image(panneau(['Déchocage'], ROUGE, '#fff', 512, 100, 60), 1.3, 0.25, [0, 2.5, 0.03]); point('sortie', [0, 1.2, 0.1], () => 'Faire une pause', () => on.lieu('sortie'), { r: 1.2 }); });

    // Tête du brancard : bandeau de fluides, grand écran, respirateur
    dans([PX, 0, Z0 + 0.09], [0, 0, 0], () => {
      bloc(3.2, 0.2, 0.06, C.blanc, [0, 1.36, 0.02], { r: 0.02 }); ['#2fbf71', '#f2b441', '#3d8bfd', '#2fbf71'].forEach((q, j) => met('dur', tube(0.028, 0.03), q, [-0.9 + j * 0.16, 1.36, 0.065], { rot: [PI / 2, 0, 0] })); for (let i = 0; i < 6; i++) bloc(0.07, 0.07, 0.01, '#3a4a50', [0.2 + i * 0.12, 1.36, 0.055]);
      bloc(1.68, 1.02, 0.07, C.sombre, [0, 2.06, 0.06], { r: 0.02 }); image(tx, 1.6, 0.923, [0, 2.06, 0.1]);
    });
    dans([2.95, 0, -2.75], [0, 0.35, 0], () => { bloc(0.5, 0.75, 0.45, '#e9eef0', [0, 0.45, 0], { r: 0.03 }); bloc(0.44, 0.36, 0.1, C.sombre, [0, 1.12, 0], { r: 0.02 }); bloc(0.38, 0.28, 0.01, '#17333a', [0, 1.13, 0.055]); for (let i = 0; i < 3; i++) bloc(0.3 - i * 0.07, 0.012, 0.006, ['#5ec8ff', '#ffd75e', '#4fe39a'][i], [-0.02, 1.2 - i * 0.07, 0.062]); for (const x of [-0.2, 0.2]) for (const z of [-0.18, 0.18]) met('dur', bille(0.045, 10), C.sombre, [x, 0.045, z]); solide(-0.28, -0.26, 0.28, 0.26); tache(0.9, 0.8, 0, 0); });
    // Bras au plafond : scialytique
    met('dur', tube(0.035, 0.9), C.metal, [PX - 0.55, 2.55, PZ + 0.1]); met('dur', tube(0.36, 0.1, 0.29, 28), '#f4f7f8', [PX - 0.3, 2.28, PZ + 0.1]); met('lueur', tube(0.3, 0.02, 0.3, 28), '#fffdf2', [PX - 0.3, 2.222, PZ + 0.1]); bloc(0.3, 0.05, 0.05, C.metal, [PX - 0.45, 2.36, PZ + 0.1]);

    // ── Brancard et patient ──
    dans([PX, 0, PZ], [0, 0, 0], () => {
      bloc(0.5, 0.2, 1.3, '#8b999e', [0, 0.24, 0.05], { r: 0.04 }); met('dur', tube(0.09, 0.3), '#b9c6ca', [0, 0.42, -0.4]); met('dur', tube(0.09, 0.3), '#b9c6ca', [0, 0.42, 0.5]); for (const x of [-0.27, 0.27]) for (const z of [-0.75, 0.8]) met('dur', tube(0.08, 0.05), C.sombre, [x, 0.08, z], { rot: [0, 0, PI / 2] });
      bloc(0.74, 0.07, 2.05, '#5b6d74', [0, 0.57, 0.02], { r: 0.03 }); bloc(0.7, 0.09, 2.0, '#2f3f47', [0, 0.645, 0.02], { r: 0.035 }); bloc(0.66, 0.012, 1.9, '#ffffff', [0, 0.693, 0.03]); for (const s of [-1, 1]) for (const y of [0.74, 0.84]) met('dur', tube(0.011, 0.75), C.metal, [s * 0.38, y, 0.55], { rot: [PI / 2, 0, 0] }); tache(1.5, 2.8, 0, 0); solide(-0.42, -1.05, 0.42, 1.1);
      const jambes = l => { for (const s of [-1, 1]) { const e = [0.095, 0.082, 0.062]; met('dur', l ? sweep([V(s * 0.1, 0.8, 0.1), V(s * 0.11, 1.02, 0.5), V(s * 0.11, 1.14, 0.95)], e, 12, 12) : sweep([V(s * 0.1, 0.8, 0.1), V(s * 0.12, 0.79, 0.52), V(s * 0.12, 0.775, 0.93)], e, 12, 12), '#7d93a0', [0, 0, 0]); met('dur', bille(0.062, 12), p.peau, [s * 0.12, l ? 1.22 : 0.82, l ? 0.98 : 0.97], { s: [0.75, 1.5, 0.8] }); } if (l) bloc(0.5, 0.34, 0.42, '#c7d6da', [0, 0.86, 0.72], { r: 0.05 }); };
      pose('corps', () => { k.sous([[0, 0.705, -0.12], [0, 0, 0]], () => k.dormeur(p)); bloc(0.32, 0.17, 0.3, p.tenue, [0, 0.8, 0.06], { r: 0.07 }); });
      pose('jambesB', () => jambes(false)); pose('jambesH', () => jambes(true));
      pose('masque', () => { met('verre', bille(0.062, 16), '#e6fbff', [0, 1.075, -0.69], { s: [0.95, 0.75, 1.15] }); met('dur', sweep([V(0, 1.1, -0.66), V(0.16, 0.98, -0.6), V(0.32, 0.9, -0.95), V(0.5, 1.25, -2.2)], [0.008, 0.008, 0.008, 0.008], 6, 30), '#7fd6a4', [0, 0, 0]); met('verre', bille(0.06, 12), '#dff6ee', [0.1, 0.98, -0.58], { s: [0.8, 0.6, 1.5] }); });
      pose('tube', () => { met('dur', sweep([V(0, 1.06, -0.68), V(0, 1.17, -0.68), V(0.02, 1.22, -0.8), V(-0.35, 1.05, -1.3), V(-1.2, 1.1, -1.65)], [0.011, 0.011, 0.02, 0.02, 0.02], 8, 40), '#a9d5e8', [0, 0, 0]); });
      pose('elec', () => { for (const [x, z, q] of [[0.1, -0.42, '#e2483d'], [-0.1, -0.42, '#f2d23c'], [0.12, -0.12, '#2fbf71']]) met('dur', tube(0.016, 0.012), q, [x, 0.955, z]); bloc(0.1, 0.012, 0.13, '#ffffff', [-0.1, 0.96, -0.36], { r: 0.004, rot: [0, 0, 0.2] }); bloc(0.1, 0.012, 0.13, '#ffffff', [0.16, 0.925, -0.18], { r: 0.004, rot: [0, 0, -0.7] }); met('dur', sweep([V(-0.1, 0.965, -0.36), V(0.3, 0.98, -0.1), V(0.75, 0.8, 0.5), V(1.42, 1.0, 1.15)], [0.006, 0.006, 0.006, 0.006], 6, 30), '#30454c', [0, 0, 0]); });
      pose('perf', () => { met('dur', tube(0.013, 1.7), C.metal, [-0.62, 0.95, -0.75]); met('dur', tube(0.17, 0.04, 0.15), C.sombre, [-0.62, 0.04, -0.75]); bloc(0.26, 0.015, 0.015, C.metal, [-0.62, 1.78, -0.75]); met('verre', bille(0.07, 12), '#dff3fb', [-0.72, 1.58, -0.75], { s: [0.9, 1.6, 0.45] }); met('dur', sweep([V(-0.72, 1.46, -0.75), V(-0.68, 1.1, -0.6), V(-0.42, 0.86, -0.2), V(-0.27, 0.84, 0.06)], [0.005, 0.005, 0.005, 0.005], 6, 26), '#cfe6ee', [0, 0, 0]); });
      pose('sang', () => { met('dur', bille(0.065, 12), '#8e1f1f', [-0.52, 1.6, -0.75], { s: [0.95, 1.5, 0.5] }); met('dur', sweep([V(-0.52, 1.48, -0.75), V(-0.55, 1.1, -0.55), V(-0.4, 0.88, -0.2), V(-0.27, 0.85, 0.06)], [0.006, 0.006, 0.006, 0.006], 6, 26), '#9c2323', [0, 0, 0]); });
      pose('ceint', () => { bloc(0.46, 0.17, 0.17, '#1f3f66', [0, 0.805, 0.13], { r: 0.06 }); bloc(0.1, 0.03, 0.12, '#f08a2c', [0, 0.9, 0.13], { r: 0.008 }); });
      pose('couv', () => { bloc(0.62, 0.2, 1.25, '#e9b84a', [0, 0.84, 0.5], { r: 0.09 }); });
      pose('drain', () => { met('dur', sweep([V(-0.2, 0.86, -0.3), V(-0.42, 0.82, -0.2), V(-0.5, 0.5, 0.1), V(-0.58, 0.3, 0.3)], [0.012, 0.012, 0.012, 0.012], 8, 24), '#e8d9c8', [0, 0, 0]); bloc(0.12, 0.3, 0.26, '#dfeef2', [-0.6, 0.2, 0.32], { r: 0.02 }); bloc(0.122, 0.08, 0.262, '#5aa7c9', [-0.6, 0.1, 0.32], { r: 0.02 }); });
      point('patient', [0, 1.0, 0.7], () => 'Donner un ordre à l’équipe', () => on.lieu('patient'), { r: 2.3 });
    });
    // Marchepied du masseur
    bloc(0.42, 0.2, 0.5, '#6f8087', [PX - 0.68, 0.1, PZ - 0.32], { r: 0.02 });

    // Défibrillateur sur son chariot
    dans([PX + 1.45, 0, PZ + 1.2], [0, -0.75, 0], () => { bloc(0.52, 0.82, 0.42, ROUGE, [0, 0.45, 0], { r: 0.03 }); for (let i = 0; i < 4; i++) { bloc(0.46, 0.15, 0.015, '#d9544a', [0, 0.17 + i * 0.18, 0.212]); bloc(0.14, 0.018, 0.02, C.metal, [0, 0.21 + i * 0.18, 0.226]); } bloc(0.44, 0.3, 0.26, '#2b3b41', [0, 1.02, -0.02], { r: 0.03 }); image(tx, 0.26, 0.15, [-0.06, 1.06, 0.115]); met('lueur', tube(0.016, 0.01), '#ff5a3c', [0.15, 1.08, 0.112], { rot: [PI / 2, 0, 0] }); met('lueur', tube(0.016, 0.01), '#ffd23c', [0.15, 1.02, 0.112], { rot: [PI / 2, 0, 0] }); solide(-0.3, -0.26, 0.3, 0.26); tache(0.9, 0.8, 0, 0); point('defib', [0, 1.05, 0.15], () => 'Utiliser le défibrillateur', () => on.lieu('defib'), { r: 1.7 }); });
    // Échographe
    dans([1.35, 0, -1.5], [0, 1.15, 0], () => { bloc(0.42, 0.6, 0.45, '#dfe6e9', [0, 0.42, 0], { r: 0.04 }); bloc(0.46, 0.05, 0.36, '#c7d1d5', [0, 0.92, 0.06], { r: 0.015, rot: [0.15, 0, 0] }); bloc(0.42, 0.32, 0.05, C.sombre, [0, 1.28, -0.05], { r: 0.015 }); bloc(0.36, 0.26, 0.01, '#101c22', [0, 1.28, -0.02]); met('lueur', bille(0.09, 14), '#7f97a1', [0, 1.27, -0.012], { s: [1, 0.8, 0.02] }); solide(-0.27, -0.26, 0.27, 0.28); tache(0.9, 0.9, 0, 0); });
    // Réserve de médicaments, réfrigérateur à sang
    dans([0.32, 0, 1.1], [0, PI / 2, 0], () => { bloc(2.4, 0.9, 0.5, '#e6ecee', [0, 0.45, 0], { r: 0.015 }); bloc(2.44, 0.05, 0.54, '#b8c6cb', [0, 0.92, 0]); bloc(2.4, 0.8, 0.32, '#eef3f4', [0, 1.85, -0.08], { r: 0.015 }); for (let r = 0; r < 2; r++) for (let i = 0; i < 9; i++) bloc(0.2, 0.26, 0.02, ['#f2b441', '#3d8bfd', '#e2483d', '#2fbf71', '#9b7fd1'][(i * 2 + r) % 5], [-1.02 + i * 0.255, 1.66 + r * 0.38, 0.085], { r: 0.01 }); for (let i = 0; i < 5; i++) bloc(0.24, 0.06, 0.16, ['#cfe3ea', '#f3dfae'][i % 2], [-0.9 + i * 0.36, 0.975, 0.05], { r: 0.012 }); solide(-1.22, -0.28, 1.22, 0.28); });
    dans([0.4, 0, 3.1], [0, PI / 2, 0], () => { bloc(0.7, 1.7, 0.6, '#f3f6f7', [0, 0.86, 0], { r: 0.02 }); bloc(0.56, 1.1, 0.01, '#bcd6e0', [0, 1.05, 0.305]); for (let i = 0; i < 9; i++) bloc(0.13, 0.17, 0.01, '#8e1f1f', [-0.17 + (i % 3) * 0.17, 0.72 + Math.floor(i / 3) * 0.32, 0.312], { r: 0.004 }); image(panneau(['Sang O négatif'], ROUGE, '#fff', 512, 90, 50), 0.6, 0.11, [0, 1.78, 0.3]); solide(-0.36, -0.32, 0.36, 0.32); });
    // Tableau des heures et téléphone
    dans([0.1, 1.75, -2.35], [0, PI / 2, 0], () => { bloc(1.62, 1.08, 0.04, C.blanc, [0, 0, 0], { r: 0.012 }); image(tt, 1.54, 1.01, [0, 0, 0.025]); });
    dans([7.7, 0, -2.95], [0, 0, 0], () => { bloc(1.5, 0.05, 0.6, C.bois, [0, 0.92, 0], { r: 0.015 }); for (const s of [-0.7, 0.7]) bloc(0.05, 0.9, 0.55, C.blanc, [s, 0.45, 0]); combine([0.35, 0.95, 0.05]); bloc(0.5, 0.33, 0.03, C.sombre, [-0.25, 1.2, -0.1], { r: 0.012 }); bloc(0.44, 0.27, 0.01, '#bfe0ea', [-0.25, 1.2, -0.08]); solide(-0.75, -0.3, 0.75, 0.3); siege(-0.2, 0.75, PI, C.ciel); solide(-0.45, 0.5, 0.05, 1.0); point('tel', [0.35, 1.0, 0.1], () => 'Faire tes transmissions à la réanimation', () => on.lieu('tel'), { r: 1.6 }); });

    // ── Sas des ambulances ──
    sol(LX, -1.8, FX, Z1, '#b9c1c4', 2); plafond(LX, -1.8, FX, Z1); neon(10.4, 1, 1.4, 0.5); neon(13.4, 1, 1.4, 0.5); mur('x', LX, FX, -1.8); mur('x', LX, FX, Z1); mur('z', -1.8, Z1, FX);
    dans([LX + 0.1, 0, 1.2], [0, PI / 2, 0], () => image(panneau(['Arrivée SAMU'], ROUGE, '#fff', 512, 90, 52), 1.5, 0.26, [0, 2.72, 0])); dans([LX - 0.1, 0, 1.2], [0, -PI / 2, 0], () => image(panneau(['Sas ambulances'], C.sombre, '#fff', 512, 90, 52), 1.5, 0.26, [0, 2.72, 0]));
    dans([12.7, 0, 1.1], [0, 0, 0], () => { bloc(3.6, 1.75, 1.9, '#f7f9fa', [0, 1.25, 0], { r: 0.12 }); bloc(3.62, 0.22, 1.92, '#f2d23c', [0, 1.05, 0], { r: 0.02 }); bloc(3.63, 0.09, 1.93, ROUGE, [0, 0.88, 0], { r: 0.02 }); for (const x of [-1.15, 1.2]) for (const z of [-0.86, 0.86]) met('dur', tube(0.34, 0.2, 0.34, 22), '#2a3236', [x, 0.34, z], { rot: [PI / 2, 0, 0] }); bloc(0.02, 1.35, 1.5, '#51626a', [-1.81, 1.25, 0]); for (const s of [-1, 1]) bloc(0.03, 0.5, 0.55, '#bfe3ea', [-1.825, 1.65, s * 0.38]); bloc(0.03, 1.36, 0.03, '#2a3236', [-1.83, 1.25, 0]); bloc(0.4, 0.1, 1.2, '#dfe6e9', [-1.4, 2.16, 0], { r: 0.03 }); solide(-1.85, -1.0, 1.85, 1.0); tache(4.4, 2.8, 0, 0); });
    pose('gyro', () => { for (const s of [-1, 1]) met('lueur', bille(0.09, 14), '#3f8cff', [11.3, 2.26, 1.1 + s * 0.42], { s: [1, 0.8, 1.4] }); });

    // ── Équipe ──
    personne('solal', [PX, 0, PZ - 1.42], 0, { ...T, peau: '#c98f68', cheveux: '#2a1d18', steto: true, badge: ROUGE, masque: false }, ''); personne('ines', [PX + 0.86, 0, PZ - 0.35], -PI / 2, { ...T, peau: '#e9bd9b', cheveux: '#6b4a30', chignon: true, gants: '#8fb7d8' }, ''); personne('karim', [1.0, 0, 0.35], 0.9, { ...T, peau: '#b57a52', cheveux: '#1f1815', tient: true, gants: '#8fb7d8' }, '');
    passant('theo', [[PX - 0.72, PZ - 0.32, 1e9]], { ...T, haut: '#6fa3c4', pantalon: '#6fa3c4', peau: '#e3b08c', cheveux: '#4a3222', badge: '#2f9e5b' });
  });
  const L = niveaux.dechoc; L.asc = null; L.pts = L.pts.filter(q => !/^parler-/.test(q.id));
  const theo = L.passants.pop(); L.murs.push([PX - 1.0, PZ - 0.6, PX - 0.5, PZ - 0.05]);

  let cle = '';
  function maj() {
    const S = o.S(), f = id => S.faits[id] !== undefined, v = (n, b) => { E[n].visible = b; };
    v('masque', (f('o2') || f('bavu')) && !f('iot')); v('tube', f('iot')); v('elec', f('mon')); v('perf', f('vvp') || f('dio')); v('sang', f('cgr')); v('ceint', f('ceint')); v('couv', f('chauffe')); v('drain', f('drain')); v('jambesH', f('jambes')); v('jambesB', !f('jambes'));
    const heure = Dechoc.heure(S), l = Object.entries(S.der).filter(([id]) => !/^x|histo/.test(id)).sort((a, b) => b[1] - a[1]).slice(0, 7), c = heure + l.map(x => x.join('')).join('') + S.chocs.length; if (c === cle) return; cle = c;
    const g = tab.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 640, 420); g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = ROUGE; k.police(g, 44); g.fillText(heure, 24, 38); g.textAlign = 'right'; g.fillStyle = C.sombre; k.police(g, 28); g.fillText(`${o.patient.name}, ${o.patient.age} ans`, 616, 38); g.textAlign = 'left'; g.fillStyle = '#d7e1e4'; g.fillRect(24, 70, 592, 3);
    l.forEach(([id, t], i) => { g.fillStyle = '#4f6b6a'; k.police(g, 25); g.fillText('+' + Math.floor(t / 60) + ' min', 24, 104 + i * 44); g.fillStyle = C.sombre; k.police(g, 27); let s = 27, n = Dechoc.NOM(id) + (S.nb[id] > 1 ? ` ×${S.nb[id]}` : ''); while (g.measureText(n).width > 470) k.police(g, --s); g.fillText(n, 140, 104 + i * 44); }); if (!l.length) { g.fillStyle = '#8fa1a5'; k.police(g, 27); g.fillText('Rien de noté pour l’instant', 24, 110); } tt.needsUpdate = true;
  }
  let der = 0, y0 = E.corps.position.y; const x0 = E.corps.position.x, z0 = E.corps.position.z;
  function vit(t) {
    const S = o.S(), m = !!S.mce; if (t - der > 0.08) { der = t; tx.needsUpdate = true; }
    // Le massage : 110 compressions par minute, bras tendus au-dessus du sternum
    const q = m ? (1 - Math.cos(t * 11.5)) / 2 : 0, lean = m ? 0.42 + q * 0.05 : 0.04; theo.g.position.set(PX - (m ? 0.63 : 0.72), 0.2, PZ - 0.32); theo.g.rotation.set(lean, PI / 2, 0, 'YXZ'); theo.bras.forEach((b, i) => { b.h.rotation.set(m ? -0.5 : -0.12, 0, (i ? -1 : 1) * (m ? 0.3 : 0)); b.b.rotation.x = m ? -0.02 : -0.35; }); theo.tete.rotation.x = m ? 0.25 : 0.1;
    const cr = S.x.crise && !S.clos; E.corps.position.set(x0 + (cr ? Math.sin(t * 34) * 0.009 : 0), y0 - q * 0.022 + (cr ? Math.abs(Math.sin(t * 27)) * 0.012 : 0), z0); for (const n of ['jambesB', 'jambesH']) { E[n].position.x = x0 + (cr ? Math.sin(t * 31 + 1) * 0.014 : 0); E[n].position.y = y0 + (cr ? Math.abs(Math.sin(t * 29)) * 0.016 : 0); }
    E.gyro.visible = Math.sin(t * 7) > -0.2;
  }
  return { maj, vit };
}
