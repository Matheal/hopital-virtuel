// Le bloc opératoire en 3D : vestiaire, couloir, auge de lavage, accueil des patients, salle 1 et salle de réveil. Construit avec les outils de js/hopital3d.js (kit).
// Repère : x = du vestiaire (0) vers la salle (21), z négatif = côté nord. L'étape en cours (js/bloc.js) décide où se trouve le patient.
import * as THREE from 'three';
import { sweep, canvasTex } from './room3d.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI;
const VX = 5, SX = 13, FX = 21, ZC = 1.7, ZV = 3, ZP = 5.6, ZS = 4, ZL = 3.7, TX = 17.2; // vestiaire, salle, fond ; demi-largeurs ; table d'opération
export const ENTREE_BLOC = { niveau: 'bloc', x: 0.9, z: 0, lacet: -PI / 2, tangage: -0.02 };

export function batirBloc(k, o, on) {
  const { C, H, bloc, met, tube, bille, tache, solide, image, point, objet, batir, mur, sol, plafond, neon, dans, panneau, siege, ecran, combine, lit, personne, passant, scope, niveaux, petit } = k;
  const p = { ...o.patient, femme: o.patient.sex === 'F', tenue: '#bcd9ea', age: o.patient.age }, E = {}, nom = (p.femme ? 'Mme ' : 'M. ') + p.name.split(' ').slice(1).join(' ');
  const BLEU = '#4f93b0', DRAP = '#3f7fa3', VERT = '#3d8f86', T = { pantalon: VERT, haut: VERT, chaussures: '#f4f6f5', masque: true, coiffe: '#7fc3bb' };
  const pose = (nomE, fn, mat) => { const g = objet(fn); g.applyMatrix4(k.repere().multiply(k.matr(...mat))); niveaux.bloc.g.add(g); return (E[nomE] = g); };

  batir('bloc', () => {
    // ── Vestiaire ──
    sol(0, -ZV, VX, ZV, '#e9e2d4', 1.2); plafond(0, -ZV, VX, ZV); neon(2.5, 0, 1.6, 0.5); mur('x', 0, VX, -ZV); mur('x', 0, VX, ZV); mur('z', -ZV, ZV, 0); mur('z', -ZV, ZV, VX, [{ c: 0, w: 1.3, h: 2.2 }]);
    dans([0.09, 0, 0], [0, PI / 2, 0], () => { bloc(1.0, 2.1, 0.05, C.bois2, [0, 1.06, 0.01], { r: 0.01 }); bloc(0.13, 0.03, 0.04, C.metal, [0.38, 1.02, 0.05]); image(panneau(['Sortie'], '#2f9e5b', '#fff', 256, 80, 50), 0.6, 0.19, [0, 2.3, 0.01]); point('sortie', [0, 1.2, 0.1], () => 'Faire une pause', () => on.sortie && on.sortie(), { r: 1.4 }); });
    for (let i = 0; i < 6; i++) { const x = 0.9 + i * 0.62; bloc(0.58, 1.9, 0.45, i % 2 ? '#7fb0c4' : '#93c0d1', [x, 0.98, -ZV + 0.32], { r: 0.015 }); bloc(0.03, 0.14, 0.03, C.metal, [x + 0.2, 1.05, -ZV + 0.56]); for (let j = 0; j < 3; j++) bloc(0.24, 0.012, 0.01, C.sombre, [x, 1.68 + j * 0.05, -ZV + 0.55]); } solide(0.6, -ZV, 4.3, -ZV + 0.58);
    dans([2.5, 0, ZV - 0.3], [0, PI, 0], () => { bloc(3, 0.06, 0.45, C.bois, [0, 1.15, 0]); bloc(3, 0.06, 0.45, C.bois, [0, 1.6, 0]); for (const s of [-1.45, 1.45]) bloc(0.06, 1.7, 0.45, C.bois, [s, 0.85, 0]); for (let i = 0; i < 5; i++) bloc(0.4, 0.18, 0.34, i % 2 ? VERT : BLEU, [-1.1 + i * 0.55, 1.27, 0], { r: 0.03 }); for (let i = 0; i < 4; i++) bloc(0.3, 0.13, 0.22, ['#7fc3bb', '#d9edf2', '#7fc3bb', '#f4f6f5'][i], [-1 + i * 0.66, 1.7, 0], { r: 0.02 }); for (let i = 0; i < 6; i++) bloc(0.12, 0.09, 0.28, '#f4f6f5', [-1.2 + i * 0.45, 0.07, 0.02], { r: 0.03 }); image(panneau(['Pyjamas, coiffes, masques'], BLEU, '#fff', 512, 90, 40), 1.4, 0.25, [0, 2.1, -0.2]); solide(-1.5, -0.25, 1.5, 0.25);
      point('l-vestiaire', [0, 1.3, 0.3], () => 'Te mettre en tenue', () => on.lieu('vestiaire'), { r: 2.1 }); });
    bloc(1.4, 0.45, 0.4, C.bois2, [2.4, 0.23, -0.9], { r: 0.03 }); solide(1.7, -1.1, 3.1, -0.7); tache(1.9, 0.9, 2.4, -0.9);

    // ── Couloir du bloc ──
    sol(VX, -ZC, SX, ZC, '#dfe9ec'); plafond(VX, -ZC, SX, ZC); for (const x of [6.8, 9.2, 11.6]) neon(x, 0); bloc(SX - VX, 0.004, 0.1, BLEU, [(VX + SX) / 2, 0.004, 0]); bloc(0.12, 0.006, 2 * ZC, '#e2483d', [VX + 0.35, 0.005, 0]);
    mur('x', VX, SX, -ZC, [{ c: 7.5, w: 3.4, h: 2.4 }]); mur('x', VX, SX, ZC, [{ c: 7, w: 2, h: 2.3 }, { c: 11, w: 2, h: 2.3 }]); mur('z', -ZL, -ZC, VX); mur('z', -ZL, -ZC, 10); mur('x', VX, 10, -ZL);
    for (const [x, t] of [[7, 'Accueil des patients'], [11, 'Salle de réveil']]) dans([x, 0, ZC - 0.09], [0, PI, 0], () => image(panneau([t], BLEU, '#fff', 512, 84, 44), 1.3, 0.21, [0, 2.55, 0]));
    dans([7.5, 0, -ZC + 0.09], [0, 0, 0], () => image(panneau(['Désinfection des mains'], BLEU, '#fff', 512, 84, 42), 1.4, 0.23, [0, 2.6, 0]));
    dans([11.4, 0, -ZC + 0.09], [0, 0, 0], () => { for (const s of [-1, 1]) { bloc(0.7, 2.1, 0.04, '#cfdadd', [s * 0.36, 1.06, 0.01], { r: 0.01 }); bloc(0.24, 0.4, 0.01, '#bfe3ea', [s * 0.36, 1.55, 0.035]); } image(panneau(['Salle 2 · occupée'], '#c9382f', '#fff', 512, 84, 44), 1.0, 0.17, [0, 2.3, 0.02]); });
    dans([12.62, 0, -ZC + 0.1], [0, 0, 0], () => { bloc(0.2, 0.28, 0.06, C.sombre, [0, 1.4, 0], { r: 0.02 }); bloc(0.06, 0.24, 0.06, '#33494f', [-0.05, 1.4, 0.05], { r: 0.02 }); point('tel', [0, 1.4, 0.05], () => 'Décrocher le téléphone', () => on.tel(), { r: 1.3 }); });
    // Auge
    sol(VX, -ZL, 10, -ZC, '#d5e4e8'); plafond(VX, -ZL, 10, -ZC); neon(7.5, -2.7, 2.2, 0.4);
    dans([7.5, 0, -ZL + 0.09], [0, 0, 0], () => { bloc(3.2, 0.42, 0.55, '#c9d4d8', [0, 0.92, 0.28], { r: 0.06 }); bloc(3.0, 0.04, 0.42, '#8fa0a6', [0, 1.115, 0.29], { r: 0.02 }); bloc(3.2, 0.7, 0.05, '#dfe7ea', [0, 1.5, 0.02]); for (const x of [-1, 0, 1]) { met('dur', sweep([V(x, 1.4, 0.03), V(x, 1.5, 0.2), V(x, 1.34, 0.3)], [0.018, 0.018, 0.016], 8, 14), C.metal, [0, 0, 0]); bloc(0.1, 0.24, 0.1, '#ffffff', [x + 0.32, 1.52, 0.08], { r: 0.02 }); bloc(0.1, 0.24, 0.1, '#7fc3bb', [x + 0.46, 1.52, 0.08], { r: 0.02 }); } for (const x of [-1.2, 1.2]) bloc(0.1, 0.75, 0.3, '#aab8bd', [x, 0.37, 0.2]); solide(-1.6, 0, 1.6, 0.6);
      met('dur', tube(0.2, 0.04), '#ffffff', [0, 2.12, 0.02], { rot: [PI / 2, 0, 0] }); met('dur', new THREE.TorusGeometry(0.2, 0.02, 8, 30), C.sombre, [0, 2.12, 0.04]); bloc(0.02, 0.15, 0.01, C.sombre, [0, 2.18, 0.05]); bloc(0.1, 0.02, 0.01, '#e2483d', [0.05, 2.12, 0.05]);
      point('l-auge', [0, 1.2, 0.4], () => 'Te désinfecter les mains', () => on.lieu('auge'), { r: 2 }); });

    // ── Accueil et salle de réveil ──
    for (const [x0, i] of [[VX, 0], [9, 1]]) dans([x0, 0, ZC], [0, 0, 0], () => {
      const pr = ZP - ZC; sol(0, 0, 4, pr, '#e6e9e0'); plafond(0, 0, 4, pr); neon(2, 2, 1.4, 0.5);
      dans([2, 0, pr - 1.32], [0, PI, 0], () => { pose(i ? 'reveil' : 'accueil', () => lit(p), [[0, 0, 0]]); pose(i ? 'reveilV' : 'accueilV', () => lit(null), [[0, 0, 0]]); solide(-0.5, -1.2, 0.5, 1.15); });
      dans([2, 0, pr - 0.09], [0, PI, 0], () => { bloc(1.6, 0.18, 0.05, C.blanc, [0, 1.42, 0.02], { r: 0.018 }); ['#2fbf71', '#f2b441', '#3d8bfd'].forEach((q, j) => met('dur', tube(0.028, 0.03), q, [-0.45 + j * 0.13, 1.42, 0.06], { rot: [PI / 2, 0, 0] })); if (i) { met('dur', tube(0.018, 1.2), C.metal, [1.05, 0.62, 0.35]); met('dur', tube(0.2, 0.05, 0.16), C.sombre, [1.05, 0.03, 0.35]); dans([1.05, 1.38, 0.38], [0, -0.35, 0], () => { bloc(0.56, 0.4, 0.08, C.blanc, [0, 0, 0], { r: 0.03 }); image(scope, 0.5, 0.34, [0, 0, 0.042]); }); solide(0.85, 0.15, 1.25, 0.55); } else { siege(-1.1, 0.5, 0.3, C.ciel); solide(-1.4, 0.2, -0.8, 0.8); } });
      point(i ? 'l-reveil' : 'l-accueil', [2, 1.05, pr - 2.2], () => (i ? `Aller voir ${nom} au réveil` : `Aller voir ${nom}`), () => on.lieu(i ? 'reveil' : 'accueil'), { r: 2.2, si: () => (i ? o.etat().ph === 8 : o.etat().ph <= 1) });
      personne(i ? 'sspi' : 'brancard', i ? [0.75, 0, 1.6] : [3.3, 0, 2.2], i ? 2.4 : -2.2, i ? { ...T, peau: '#b57a52', cheveux: '#1f1815', tient: true } : { ...T, haut: BLEU, pantalon: BLEU, peau: '#e9bd9b', cheveux: '#6b4a30' }, '');
    });
    mur('x', VX, SX, ZP); mur('z', ZC, ZP, VX); mur('z', ZC, ZP, 9); mur('z', ZC, ZP, SX);

    // ── Salle 1 ──
    sol(SX, -ZS, FX, ZS, '#cfe0e6', 1.6); plafond(SX, -ZS, FX, ZS); for (const z of [-2.9, 2.9]) for (const x of [15, 19]) neon(x, z, 1.6, 0.5); mur('z', -ZS, ZS, SX, [{ c: 0, w: 1.7, h: 2.3 }]); mur('z', -ZS, ZS, FX); mur('x', SX, FX, -ZS); mur('x', SX, FX, ZS);
    dans([SX - 0.09, 0, 0], [0, -PI / 2, 0], () => image(panneau(['Salle 1'], BLEU, '#fff', 256, 80, 50), 0.7, 0.22, [0, 2.55, 0.01]));
    // Table, dans le sens du couloir : la tête du côté de l'anesthésie (x plus grand)
    dans([TX, 0, 0], [0, -PI / 2, 0], () => {
      bloc(0.5, 0.12, 0.7, '#8b999e', [0, 0.06, 0.1], { r: 0.04 }); met('dur', tube(0.13, 0.7), '#b9c6ca', [0, 0.42, 0.1]); bloc(0.6, 0.12, 2.05, '#2f3f47', [0, 0.8, 0.05], { r: 0.04 }); tache(1.8, 3, 0, 0.1); solide(-0.42, -1.05, 0.42, 1.12);
      // Patient couché et champs stériles
      const corps = drape => () => { k.sous([[0, 0.9, -0.12], [0, 0, 0]], () => k.dormeur(p)); if (!drape) { bloc(0.6, 0.2, 1.3, '#ffffff', [0, 0.98, 0.45], { r: 0.08 }); return; } bloc(0.8, 0.36, 1.62, DRAP, [0, 0.99, 0.37], { r: 0.1 }); for (const s of [-1, 1]) bloc(0.03, 0.6, 1.62, DRAP, [s * 0.4, 0.8, 0.37], { r: 0.012 }); bloc(1.25, 0.62, 0.03, DRAP, [0, 1.3, -0.36], { r: 0.012 }); bloc(0.3, 0.012, 0.3, '#e7bb9c', [0, 1.172, 0.32], { r: 0.004 }); for (const s of [-1, 1]) { bloc(0.36, 0.02, 0.05, '#bcd8e4', [0, 1.173, 0.32 + s * 0.17], { r: 0.008 }); bloc(0.05, 0.02, 0.36, '#bcd8e4', [s * 0.17, 1.173, 0.32], { r: 0.008 }); } };
      pose('table', corps(false), [[0, 0, 0]]); pose('champs', corps(true), [[0, 0, 0]]);
      for (const [x, z, s] of [[-0.35, 0.25, 0.42], [0.45, 0.75, 0.32]]) { met('dur', tube(0.03, 0.75), C.metal, [x, 2.5, z]); met('dur', tube(s, 0.1, s * 0.8, 26), '#f4f7f8', [x, 2.12, z]); met('lueur', tube(s * 0.86, 0.02, s * 0.86, 26), '#fffdf2', [x, 2.062, z]); }
    });
    point('l-salle', [TX - 0.2, 1.1, 1.0], () => ({ cl1: 'Participer à la check-list', cl2: 'Participer à la check-list', cl3: 'Participer à la check-list', champ: `Aider ${o.chir}` }[o.etat().phase] || 'Rejoindre l’équipe'), () => on.lieu('salle'), { r: 2.6, si: () => o.etat().phase !== 'habillage' });
    // Table d'habillage : casaques et gants
    dans([14.3, 0, -ZS + 0.5], [0, 0, 0], () => { bloc(1.5, 0.05, 0.6, C.metal, [0, 0.95, 0]); for (const x of [-0.65, 0.65]) for (const z of [-0.22, 0.22]) met('dur', tube(0.018, 0.93), C.metal, [x, 0.47, z]); bloc(1.52, 0.02, 0.62, DRAP, [0, 0.985, 0]); bloc(0.42, 0.1, 0.34, BLEU, [-0.35, 1.05, 0], { r: 0.03 }); bloc(0.26, 0.04, 0.2, '#ffffff', [0.3, 1.02, 0], { r: 0.01 }); solide(-0.75, -0.3, 0.75, 0.3); image(panneau(['Habillage stérile'], BLEU, '#fff', 512, 84, 44), 1.2, 0.2, [0, 1.75, -0.4]); point('l-habillage', [0, 1.1, 0.3], () => 'T’habiller en stérile', () => on.lieu('salle'), { r: 2.2, si: () => o.etat().phase === 'habillage' }); });
    // Anesthésie
    dans([19.7, 0, -1.2], [0, -PI / 2 - 0.3, 0], () => { bloc(0.7, 1.25, 0.55, '#e9eef0', [0, 0.68, 0], { r: 0.04 }); bloc(0.6, 0.2, 0.02, C.ciel, [0, 0.95, 0.28]); for (let i = 0; i < 3; i++) bloc(0.56, 0.02, 0.01, C.sombre, [0, 0.25 + i * 0.18, 0.28]); bloc(0.62, 0.44, 0.06, C.sombre, [0, 1.62, 0.05], { r: 0.02 }); image(scope, 0.56, 0.38, [0, 1.62, 0.085]); met('dur', sweep([V(0.2, 1.1, 0.28), V(0.45, 1.0, 0.6), V(0.2, 1.0, 1.0)], [0.022, 0.022, 0.022], 8, 20), '#a9c9d8', [0, 0, 0]); solide(-0.42, -0.32, 0.42, 0.32); tache(1.1, 1, 0, 0); });
    // Table d'instruments, colonne d'images, poste du coordinateur, réserve
    dans([15.5, 0, 0.95], [0, PI / 2, 0], () => { bloc(0.62, 0.04, 1.1, DRAP, [0, 1.06, 0], { r: 0.01 }); met('dur', tube(0.03, 1.0), C.metal, [0, 0.55, 0.4]); bloc(0.5, 0.05, 0.5, '#8b999e', [0, 0.05, 0.3]); for (let i = 0; i < 8; i++) { bloc(0.24, 0.012, 0.014, '#e8eef0', [-0.08, 1.09, -0.45 + i * 0.12]); met('dur', new THREE.TorusGeometry(0.022, 0.005, 6, 12), '#e8eef0', [0.07, 1.09, -0.45 + i * 0.12], { rot: [PI / 2, 0, 0] }); } for (let i = 0; i < 3; i++) bloc(0.09, 0.03, 0.09, '#ffffff', [0.2, 1.095, -0.35 + i * 0.16]); solide(-0.34, -0.58, 0.34, 0.58); });
    const vue = canvasTex(512, 320, (g, w, h) => { g.fillStyle = '#080b0d'; g.fillRect(0, 0, w, h); if (o.champ === 'coelio') { g.save(); g.beginPath(); g.arc(256, 160, 150, 0, 7); g.clip(); g.fillStyle = '#d79a84'; g.fillRect(0, 0, w, h); g.fillStyle = '#8f3f31'; g.fillRect(0, 0, w, 120); g.fillStyle = '#86ab59'; g.beginPath(); g.ellipse(200, 130, 38, 66, -0.6, 0, 7); g.fill(); g.strokeStyle = '#aeb9bd'; g.lineWidth = 12; g.beginPath(); g.moveTo(420, 300); g.lineTo(290, 200); g.stroke(); g.restore(); } else if (o.champ === 'hanche') { g.fillStyle = '#26313a'; g.fillRect(40, 0, 432, h); g.fillStyle = '#c4ced2'; g.beginPath(); g.ellipse(150, 90, 95, 70, 0.3, 0, 7); g.fill(); g.beginPath(); g.arc(235, 130, 40, 0, 7); g.fill(); g.fillRect(310, 130, 52, 190); g.beginPath(); g.ellipse(330, 110, 40, 52, 0.4, 0, 7); g.fill(); g.strokeStyle = '#05080a'; g.lineWidth = 8; g.beginPath(); g.moveTo(275, 85); g.lineTo(292, 170); g.stroke(); } else { g.fillStyle = '#eef6f5'; g.fillRect(20, 20, w - 40, h - 40); g.fillStyle = BLEU; g.fillRect(20, 20, w - 40, 46); g.fillStyle = '#c9dedb'; for (let i = 0; i < 6; i++) g.fillRect(44, 92 + i * 32, 400 - i * 34, 16); } });
    dans([TX - 0.4, 0, -2.3], [0, 0, 0], () => { bloc(0.6, 0.5, 0.5, '#e9eef0', [0, 0.35, 0], { r: 0.03 }); met('dur', tube(0.03, 1.1), C.metal, [0, 1.0, 0]); bloc(1.04, 0.68, 0.05, C.sombre, [0, 1.72, 0.05], { r: 0.02 }); image(vue, 0.98, 0.61, [0, 1.72, 0.078]); solide(-0.35, -0.3, 0.35, 0.3); tache(1, 0.9, 0, 0); });
    dans([14.1, 0, ZS - 0.55], [0, PI, 0], () => { bloc(1.3, 0.05, 0.6, C.bois, [0, 0.98, 0], { r: 0.015 }); for (const s of [-0.6, 0.6]) bloc(0.05, 0.96, 0.55, C.blanc, [s, 0.48, 0]); ecran([0.1, 1.0, -0.1], 0, 1); bloc(0.4, 0.02, 0.15, C.sombre, [0.1, 1.01, 0.16], { r: 0.006 }); solide(-0.65, -0.3, 0.65, 0.3); point('ordi', [0.1, 1.1, 0.2], () => 'Regarder le programme sur l’ordinateur', () => on.ordi(), { r: 1.4 }); });
    dans([20.3, 0, ZS - 0.5], [0, PI, 0], () => { bloc(0.8, 0.95, 0.5, '#d9e2e5', [0, 0.52, 0], { r: 0.03 }); for (let i = 0; i < 3; i++) { bloc(0.72, 0.24, 0.02, '#eef3f4', [0, 0.25 + i * 0.29, 0.255]); bloc(0.2, 0.02, 0.03, C.metal, [0, 0.31 + i * 0.29, 0.275]); } solide(-0.42, -0.28, 0.42, 0.28); point('chariot', [0, 0.9, 0.3], () => 'Ouvrir le chariot de réserve', () => on.poubelle(), { r: 1.4 }); });
    const tab = document.createElement('canvas'); tab.width = 512; tab.height = 320; const tx = new THREE.CanvasTexture(tab); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; E.tab = { cv: tab, tx }; dans([FX - 0.1, 1.75, 1.5], [0, -PI / 2, 0], () => { bloc(1.68, 1.08, 0.04, C.blanc, [0, 0, 0], { r: 0.012 }); image(tx, 1.6, 1.0, [0, 0, 0.025]); });
    // Équipe : tournée vers la table
    const CAS = { ...T, blouse: true, casaque: BLEU, gants: '#e9e2cf' };
    personne('chir', [TX - 0.55, 0, -0.78], 0, { ...CAS, peau: '#d9a27c', cheveux: '#3b2a1e', lunettes: true }, ''); personne('instru', [TX - 1.1, 0, 0.86], PI - 0.3, { ...CAS, peau: '#8a5a3c', cheveux: '#1d1613' }, '');
    personne('anesth', [19.15, 0, 0.35], -PI / 2, { ...T, haut: '#5b6fa8', pantalon: '#5b6fa8', peau: '#f0c3a2', cheveux: '#5b3b26', steto: true }, ''); personne('coord', [14.9, 0, ZS - 1.15], 2.7, { ...T, peau: '#c98f68', cheveux: '#2a1d18', tient: true }, '');
    passant('circulant', [[6, 0.75, 5], [12, 0.75, 3], [12, -0.75], [6, -0.75, 4]], { haut: VERT, pantalon: VERT, peau: '#e3b08c', cheveux: '#4a3222', masque: true, coiffe: '#7fc3bb', allure: 1 }); void bille; void combine; void petit;
  });
  const L = niveaux.bloc; L.asc = null; L.pts = L.pts.filter(q => !/^parler-/.test(q.id));

  function maj() {
    const { ph, heure } = o.etat(), v = (n, b) => { E[n].visible = b; };
    v('accueil', ph <= 1); v('accueilV', ph > 1); v('reveil', ph >= 8); v('reveilV', ph < 8); v('table', ph >= 2 && ph < 5 || ph === 7); v('champs', ph === 5 || ph === 6);
    const g = E.tab.cv.getContext('2d'), l = [[heure, 58, '#c8402f'], [o.t, 34, C.sombre], [`${nom}, ${p.age} ans`, 34, C.sombre], [o.chir, 30, '#4f6b6a']]; g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 320); g.textBaseline = 'middle'; l.forEach(([t, s, c], i) => { g.fillStyle = c; k.police(g, s); while (g.measureText(t).width > 460) k.police(g, --s); g.fillText(t, 26, 52 + i * 66 + (i ? 10 : 0)); }); E.tab.tx.needsUpdate = true;
  }
  let bip = 0; function vit(t, bruit) { const { ph } = o.etat(), ici = ph >= 2 && ph <= 7 ? [19.7, -1.2] : ph === 8 ? [10, 5] : null; if (ici && t - bip > 0.85) { bip = t; bruit('bip', ici[0], ici[1], 0.7, { spo2: 98 }); } }
  return { maj, vit };
}
