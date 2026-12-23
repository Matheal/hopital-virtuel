// Le service d'imagerie en 3D : couloir, deux box, radiographie, scanner, IRM et salle de lecture. Construit avec les outils de js/hopital3d.js (kit).
// Repère : x = de l'entrée (0) à la salle de lecture (21), z négatif = côté nord. L'état de la vacation (js/imagerie.js) décide qui attend et ce que montrent les écrans.
import * as THREE from 'three';
import { canvasTex } from './room3d.js';

const PI = Math.PI;
const LX = 14, FX = 21, ZC = 1.7, ZN = 6.2, ZL = 4; // début et fond de la salle de lecture ; demi-largeurs du couloir, des salles, de la lecture
export const ENTREE_IMG = { niveau: 'imagerie', x: 0.9, z: 0, lacet: -PI / 2, tangage: -0.02 };

export function batirImagerie(k, o, on) {
  const { C, H, bloc, met, tube, solide, image, point, objet, batir, mur, sol, plafond, neon, dans, panneau, siege, ecran, combine, lit, tache, plante, personne, passant, police, niveaux } = k;
  const E = {}, NUIT = '#2b3350', BLEU = '#5b6fa8', T = { pantalon: '#f4f6f5', haut: '#f4f6f5', chaussures: '#dfe5ea' };
  const pose = (n, fn, mat) => { const g = objet(fn); g.applyMatrix4(k.repere().multiply(k.matr(...mat))); niveaux.imagerie.g.add(g); return (E[n] = g); };
  const toile = (n, w, h) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; return (E[n] = { cv, tx }).tx; };

  batir('imagerie', () => {
    // ── Couloir ──
    sol(0, -ZC, LX, ZC, '#e4e7f1'); plafond(0, -ZC, LX, ZC); for (const x of [2, 5, 8, 11]) neon(x, 0); bloc(LX, 0.004, 0.1, BLEU, [LX / 2, 0.004, 0]); mur('z', -ZC, ZC, 0);
    mur('x', 0, LX, -ZC, [{ c: 2.6, w: 2.2, h: 2.3 }, { c: 7, w: 2.4, h: 2.3 }, { c: 11.5, w: 2.4, h: 2.3 }]); mur('x', 0, LX, ZC, [{ c: 5.2, w: 1.7, h: 2.3 }, { c: 8.4, w: 1.7, h: 2.3 }]);
    dans([0.09, 0, 0], [0, PI / 2, 0], () => { bloc(1.0, 2.1, 0.05, C.bois2, [0, 1.06, 0.01], { r: 0.01 }); bloc(0.13, 0.03, 0.04, C.metal, [0.38, 1.02, 0.05]); image(panneau(['Sortie'], '#2f9e5b', '#fff', 256, 80, 50), 0.6, 0.19, [0, 2.3, 0.01]); point('sortie', [0, 1.2, 0.1], () => 'Faire une pause', () => on.sortie && on.sortie(), { r: 1.4 }); });
    for (const [x, t] of [[2.6, 'Radiographie'], [7, 'Scanner'], [11.5, 'IRM']]) dans([x, 0, -ZC + 0.09], [0, 0, 0], () => image(panneau([t], BLEU, '#fff', 512, 90, 50), 1.2, 0.21, [0, 2.55, 0]));
    for (const [x, t] of [[5.2, 'Box 1'], [8.4, 'Box 2']]) dans([x, 0, ZC - 0.09], [0, PI, 0], () => image(panneau([t], BLEU, '#fff', 256, 80, 48), 0.7, 0.22, [0, 2.55, 0]));
    for (let i = 0; i < 3; i++) siege(1.3 + i * 0.72, ZC - 0.45, PI, i % 2 ? C.ciel : C.vert); solide(0.9, ZC - 0.8, 3.1, ZC); plante(3.6, ZC - 0.4, 0.9); solide(3.35, ZC - 0.65, 3.85, ZC); siege(12.6, ZC - 0.45, PI, C.ciel); solide(12.2, ZC - 0.8, 13, ZC);

    // ── Radiographie ──
    const salle = (x0, x1, c) => { sol(x0, -ZN, x1, -ZC, c); plafond(x0, -ZN, x1, -ZC); neon((x0 + x1) / 2, -4, 1.8, 0.5); mur('x', x0, x1, -ZN); };
    salle(0, 4.8, '#e7e2d6'); salle(4.8, 9.3, '#dfe6ec'); salle(9.3, LX, '#e6e0ea'); for (const x of [0, 4.8, 9.3, LX]) mur('z', -ZN, -ZC, x);
    dans([1.4, 0, -ZN + 0.09], [0, 0, 0], () => { bloc(0.62, 2.1, 0.12, '#dfe5ea', [0, 1.1, 0.06], { r: 0.02 }); bloc(0.52, 0.62, 0.05, C.sombre, [0, 1.35, 0.14], { r: 0.015 }); bloc(0.42, 0.012, 0.01, '#ffd75e', [0, 1.35, 0.17]); bloc(0.012, 0.52, 0.01, '#ffd75e', [0, 1.35, 0.17]); solide(-0.35, 0, 0.35, 0.3); });
    dans([1.4, 0, -4.1], [0, 0, 0], () => { met('dur', tube(0.05, 1.3), C.metal, [0, H - 0.65, 0]); bloc(0.4, 0.32, 0.42, '#f2f5f7', [0, 1.5, 0], { r: 0.05 }); bloc(0.24, 0.2, 0.16, C.sombre, [0, 1.42, -0.28], { r: 0.02 }); });
    dans([3.5, 0, -4.4], [0, 0, 0], () => { bloc(0.75, 0.1, 2.1, C.sombre, [0, 0.76, 0], { r: 0.03 }); bloc(0.5, 0.7, 0.9, '#dfe5ea', [0, 0.36, 0], { r: 0.04 }); solide(-0.38, -1.05, 0.38, 1.05); tache(1.3, 2.5, 0, 0); });

    // ── Scanner ──
    dans([7.05, 0, -4.7], [0, 0, 0], () => {
      met('dur', new THREE.TorusGeometry(0.68, 0.3, 22, 44), '#f2f5f7', [0, 1.12, 0], { s: [1, 1, 1.25] }); met('dur', new THREE.TorusGeometry(0.42, 0.03, 10, 40), '#7fd4e0', [0, 1.12, 0.3]); bloc(1.7, 0.4, 0.7, '#dfe5ea', [0, 0.2, 0], { r: 0.05 }); bloc(0.3, 0.12, 0.02, C.sombre, [0, 1.8, 0.37], { r: 0.01 });
      bloc(0.42, 0.07, 2.3, '#2f3f5e', [0, 0.92, 1.0], { r: 0.03 }); bloc(0.36, 0.8, 0.9, '#cfd8e0', [0, 0.45, 1.55], { r: 0.05 }); solide(-0.95, -0.45, 0.95, 0.45); solide(-0.25, 0.4, 0.25, 2.15); tache(2.4, 3.6, 0, 0.6);
    });
    dans([5.3, 0, -3.1], [0, 0, 0], () => { met('dur', tube(0.02, 1.3), C.metal, [0, 0.7, 0]); bloc(0.26, 0.24, 0.16, '#f2f5f7', [0, 1.4, 0], { r: 0.03 }); for (const s of [-0.06, 0.06]) met('dur', tube(0.03, 0.2), s < 0 ? '#ffd75e' : '#9fd0e8', [s, 1.32, 0.12], { rot: [PI / 2, 0, 0] }); met('dur', tube(0.2, 0.04), C.sombre, [0, 0.04, 0]); solide(-0.2, -0.2, 0.2, 0.2); });

    // ── IRM ──
    dans([11.7, 0, -4.9], [0, 0, 0], () => { met('dur', new THREE.TorusGeometry(0.66, 0.34, 22, 44), '#f6f4fa', [0, 1.12, 0.5], { s: [1, 1, 0.8] }); met('dur', new THREE.CylinderGeometry(1.0, 1.0, 1.5, 40, 1, true), '#eceaf3', [0, 1.12, -0.25], { rot: [PI / 2, 0, 0] }); met('dur', new THREE.CylinderGeometry(0.36, 0.36, 1.5, 32, 1, true), '#8f97ad', [0, 1.12, -0.25], { rot: [PI / 2, 0, 0], s: [-1, 1, 1] }); bloc(0.4, 0.07, 2.1, '#5b6fa8', [0, 0.92, 1.35], { r: 0.03 }); bloc(0.34, 0.8, 0.8, '#d6d3e2', [0, 0.45, 1.75], { r: 0.05 }); solide(-1.05, -1.1, 1.05, 0.8); solide(-0.22, 0.7, 0.22, 2.4); tache(2.6, 3.8, 0, 0.4); });
    dans([13.35, 0, -ZC + 0.09], [0, 0, 0], () => { const a = canvasTex(256, 256, g => { g.fillStyle = '#ffd43b'; g.beginPath(); g.moveTo(128, 14); g.lineTo(246, 226); g.lineTo(10, 226); g.fill(); g.strokeStyle = '#20262c'; g.lineWidth = 12; g.lineJoin = 'round'; g.stroke(); g.lineWidth = 26; g.lineCap = 'butt'; g.beginPath(); g.arc(128, 130, 34, PI, 0, true); g.moveTo(94, 132); g.lineTo(94, 96); g.moveTo(162, 132); g.lineTo(162, 96); g.stroke(); }); bloc(0.52, 0.72, 0.02, '#ffffff', [0, 1.6, 0], { r: 0.01 }); image(a, 0.44, 0.44, [0, 1.7, 0.014]); image(panneau(['Aimant toujours actif'], '#fff', '#20262c', 512, 96, 44), 0.48, 0.09, [0, 1.37, 0.014]); });

    // ── Box des patients ──
    sol(3.6, ZC, 10, ZN - 0.6, '#e9ecdf'); plafond(3.6, ZC, 10, ZN - 0.6); for (const x of [5.2, 8.4]) neon(x, 3.6, 1.2, 0.4); mur('x', 3.6, 10, ZN - 0.6); for (const x of [3.6, 6.8, 10]) mur('z', ZC, ZN - 0.6, x);
    o.patients.forEach((p, i) => { const x = 5.2 + i * 3.2, q = { ...p, femme: p.sex === 'F', tenue: '#bcd9ea' };
      dans([x, 0, ZN - 0.6 - 1.32], [0, PI, 0], () => { pose('pat' + i, () => lit(q), [[0, 0, 0]]); pose('vide' + i, () => lit(null), [[0, 0, 0]]); solide(-0.5, -1.2, 0.5, 1.15); });
      dans([x, 0, ZN - 0.69], [0, PI, 0], () => { bloc(1.4, 0.18, 0.05, C.blanc, [0, 1.42, 0.02], { r: 0.018 }); bloc(0.5, 0.36, 0.02, C.blanc, [1.05, 1.6, 0.01]); image(panneau([p.ex.split(' avec')[0]], '#fff', '#20262c', 512, 120, 46), 0.46, 0.11, [1.05, 1.66, 0.022]); });
      point('l-avant' + i, [x, 1.05, ZN - 2.7], () => `Voir ${(q.femme ? 'Mme ' : 'M. ') + p.name.split(' ').slice(-1)[0]}`, () => on.lieu('avant' + i), { r: 2.2, si: () => !o.etat().avant[i] }); });

    // ── Salle de lecture : murs sombres, grands écrans ──
    sol(LX, -ZL, FX, ZL, '#8790aa', 1.6); plafond(LX, -ZL, FX, ZL); neon(17.5, 0, 0.7, 0.2); mur('z', -ZL, ZL, LX, [{ c: 0, w: 1.6, h: 2.3 }]); mur('z', -ZL, ZL, FX); mur('x', LX, FX, -ZL); mur('x', LX, FX, ZL);
    dans([LX - 0.09, 0, 0], [0, -PI / 2, 0], () => image(panneau(['Salle de lecture'], BLEU, '#fff', 512, 90, 50), 1.2, 0.21, [0, 2.55, 0.01]));
    bloc(0.02, H, 2 * ZL - 0.2, NUIT, [FX - 0.095, H / 2, 0]); for (const s of [-1, 1]) bloc(FX - LX - 0.2, H, 0.02, NUIT, [(LX + FX) / 2, H / 2, s * (ZL - 0.095)]);
    dans([FX - 0.12, 0, 0], [0, -PI / 2, 0], () => {
      bloc(1.72, 1.72, 0.05, '#0d1118', [-0.98, 1.72, 0.02], { r: 0.02 }); image(toile('film', 768, 768), 1.62, 1.62, [-0.98, 1.72, 0.052]); bloc(1.72, 1.12, 0.05, '#0d1118', [0.98, 1.92, 0.02], { r: 0.02 }); image(toile('liste', 768, 490), 1.62, 1.03, [0.98, 1.92, 0.052]);
      bloc(4.4, 0.05, 0.75, C.bois, [0, 0.76, 0.55], { r: 0.015 }); for (const s of [-2.1, 2.1]) bloc(0.05, 0.74, 0.7, C.blanc, [s, 0.37, 0.55]); solide(-2.2, 0, 2.2, 0.95);
      for (const x of [-1.2, -0.65]) { bloc(0.5, 0.62, 0.03, '#0d1118', [x, 1.16, 0.42], { r: 0.012 }); bloc(0.06, 0.12, 0.03, C.metal, [x, 0.84, 0.4]); image(E.film.tx, 0.46, 0.46, [x, 1.17, 0.437]); }
      bloc(0.42, 0.02, 0.15, C.sombre, [-0.9, 0.795, 0.75], { r: 0.006 }); siege(-0.9, 1.35, PI, C.sombre); solide(-1.15, 1.1, -0.65, 1.6); combine([0.75, 0.785, 0.62], 0); bloc(0.24, 0.012, 0.32, '#fff', [1.3, 0.79, 0.6]);
      point('l-ecran', [-0.9, 1.15, 0.5], () => (o.etat().reste.films ? 'Lire les clichés' : 'Revoir la liste'), () => on.lieu('ecran'), { r: 2.5 }); point('l-tel', [0.75, 0.9, 0.62], () => { const n = o.etat().reste.appels; return n ? `Téléphoner (${n} appel${n > 1 ? 's' : ''} à passer)` : 'Décrocher le téléphone'; }, () => on.lieu('tel'), { r: 2 });
    });
    dans([15.6, 0, -ZL + 0.55], [0, 0, 0], () => { bloc(1.5, 0.05, 0.6, C.bois, [0, 0.76, 0]); for (const s of [-0.7, 0.7]) bloc(0.05, 0.74, 0.55, C.blanc, [s, 0.37, 0]); ecran([-0.3, 0.785, -0.1], 0, 1.1); solide(-0.75, -0.3, 0.75, 0.3); });
    // Équipe
    personne('valmont', [18.3, 0, 2.6], -PI / 2 - 0.9, { ...T, haut: '#8fa3cf', blouse: true, pantalon: '#3a4668', peau: '#c98f68', cheveux: '#2a1d18', chignon: true, lunettes: true }, ''); point('l-senior', [18.3, 1.35, 2.6], () => (o.etat().reste.films || o.etat().reste.appels || o.etat().reste.avant ? 'Parler à Dr Valmont' : 'Finir la vacation avec Dr Valmont'), () => on.lieu('senior'), { r: 2 });
    personne('manip', [8.75, 0, -2.6], -PI / 2, { ...T, haut: '#e8edf6', peau: '#f0c3a2', cheveux: '#5b3b26', tient: true }, ''); point('l-manip', [8.75, 1.35, -2.6], () => 'Parler à Jo, manip radio', () => on.dit(o.etat().avant.some(x => !x) ? 'Jo, manip radio : « Va voir les patients dans les box avant que je les installe. Je préfère qu’on se pose les bonnes questions maintenant. »' : 'Jo, manip radio : « Les box sont vides, merci. »'), { r: 1.7 });
    passant('brancard', [[1.2, -0.7, 4], [12.8, -0.7, 4], [12.8, 0.6], [4.4, 0.6, 3]], { haut: BLEU, pantalon: BLEU, peau: '#8a5a3c', cheveux: '#1d1613', allure: 1 });
  });
  const L = niveaux.imagerie; L.asc = null; L.pts = L.pts.filter(q => !/^parler-/.test(q.id));

  let vue = '', img = null;
  function dessineFilm() {
    const { cv, tx } = E.film, g = cv.getContext('2d'), w = cv.width, h = cv.height; g.fillStyle = '#05070b'; g.fillRect(0, 0, w, h);
    if (img && img.complete && img.naturalWidth) { const r = Math.min(w / img.naturalWidth, h / img.naturalHeight); g.drawImage(img, (w - img.naturalWidth * r) / 2, (h - img.naturalHeight * r) / 2, img.naturalWidth * r, img.naturalHeight * r); } else { g.fillStyle = '#55617f'; g.textAlign = 'center'; g.textBaseline = 'middle'; police(g, 44); g.fillText('Aucun cliché ouvert', w / 2, h / 2); }
    tx.needsUpdate = true;
  }
  function maj() {
    const e = o.etat(); e.avant.forEach((fait, i) => { E['pat' + i].visible = !fait; E['vide' + i].visible = fait; });
    if (e.img !== vue) { vue = e.img; img = null; if (vue) { img = new Image(); img.onload = dessineFilm; img.src = vue; } dessineFilm(); }
    const { cv, tx } = E.liste, g = cv.getContext('2d'); g.fillStyle = '#121826'; g.fillRect(0, 0, cv.width, cv.height); g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#8fd0ff'; police(g, 40); g.fillText('Clichés à lire', 30, 44); g.textAlign = 'right'; g.fillText(e.heure, cv.width - 30, 44); g.textAlign = 'left';
    e.liste.forEach(([n, t, fait], i) => { const y = 112 + i * 76; g.fillStyle = fait ? '#1b2436' : '#26324c'; g.beginPath(); g.roundRect(20, y - 32, cv.width - 40, 66, 10); g.fill(); g.fillStyle = fait ? '#6f7c98' : '#fff'; police(g, 30); g.fillText(`${fait ? '✓ ' : ''}${n}`, 40, y - 12); let s = 24; police(g, s); while (g.measureText(t).width > cv.width - 90) police(g, --s); g.fillStyle = fait ? '#59657f' : '#a9b8d8'; g.fillText(t, 40, y + 18); }); tx.needsUpdate = true;
  }
  return { maj, vit() {} };
}
