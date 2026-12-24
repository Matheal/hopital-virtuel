// Les urgences en 3D (mode garde) : salle d'attente, accueil et tri, cinq box, poste de soins. Construites avec les outils de js/hopital3d.js (kit).
// Repère : x = de l'entrée (0) vers le fond (21), z négatif = côté nord. Une place d'attente et un box par patient.
import * as THREE from 'three';
import { sweep, loft, canvasTex } from './room3d.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI;
const AT = 9, FOND = 21, ZA = 4.6, ZC = 1.7, ZB = 5.8; // fin de la salle d'attente, fond, demi-largeurs : attente, couloir, box
// Places de la salle d'attente [x, côté] et box [x de départ, côté]
const ATTENTE = [[1.8, -1], [4.3, -1], [6.8, -1], [2.2, 1], [4.8, 1]], BOX = [[9, -1], [13, -1], [17, -1], [13, 1], [17, 1]];
export const ENTREE = { niveau: 'urgences', x: 1.0, z: 0, lacet: -PI / 2, tangage: -0.02 };

// ───────── Quelqu'un d'assis, tourné vers +z, siège à l'origine (sert aussi au SAMU) ─────────
export const assisDe = ({ objet, met, tube, bille, bloc, visage }) => function assis(o, age = 40) {
    const peau = o.peau || '#e3b08c', e = age >= 15 ? 1 : 0.5 + 0.034 * age, g = new THREE.Group();
    const corps = objet(() => {
      met('dur', loft([[0, 0.17, 0.125, 0.125], [0.15, 0.162, 0.115, 0.11], [0.3, 0.155, 0.112, 0.098], [0.48, 0.188, 0.12, 0.1], [0.585, 0.165, 0.085, 0.085], [0.635, 0.062, 0.055, 0.055]], 20, 20), o.haut, [0, 0, 0]); met('dur', tube(0.05, 0.12, 0.047), peau, [0, 0.655, 0]);
      for (const s of [-1, 1]) {
        met('dur', sweep([V(s * 0.085, 0.07, 0), V(s * 0.1, 0.075, 0.25), V(s * 0.1, 0.05, 0.43), V(s * 0.1, -0.15, 0.46), V(s * 0.1, -0.42, 0.44)], [0.095, 0.085, 0.072, 0.06, 0.05], 12, 22), o.pantalon, [0, 0, 0]); bloc(0.095, 0.075, 0.24, o.chaussures || '#4a3a30', [s * 0.1, -0.455, 0.49], { r: 0.03 });
        if (o.mainPoitrine && s < 0) continue;
        met('dur', sweep([V(s * 0.18, 0.545, 0), V(s * 0.24, 0.32, 0.03), V(s * 0.19, 0.21, 0.17), V(s * 0.09, 0.16, 0.29)], [0.06, 0.05, 0.042, 0.032], 10, 18), o.haut, [0, 0, 0]); met('dur', bille(0.04, 12), peau, [s * 0.075, 0.16, 0.31], { s: [0.85, 0.75, 1.1] });
      }
    });
    const tete = visage(o, peau); tete.position.y = 0.662; tete.rotation.x = o.penche || 0.08; tete.scale.setScalar(1 + (1 - e) * 0.5); g.add(corps, tete); g.scale.setScalar(e); g.position.set(0, 0.5, -0.02); const q = new THREE.Group(); q.add(g); return q;
  };

export function batirUrgences(k, gens, on, pedia) {
  const { C, H, bloc, met, tube, bille, rond, tache, solide, image, point, objet, batir, mur, sol, plafond, neon, dans, texte, police, panneau, plante, siege, ecran, combine, drapeau, lit, visage, personne, passant, scope, fresque, niveaux, petit } = k;
  const ROUGE = C.vert, etats = {}; let L;
  const nuit = canvasTex(1024, 384, (g, w, h) => {
    const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#0b1530'); s.addColorStop(1, '#2c3a63'); g.fillStyle = s; g.fillRect(0, 0, w, h);
    g.fillStyle = '#f6edc6'; g.beginPath(); g.arc(800, 70, 26, 0, 7); g.fill(); for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(i * 173 % w, i * 61 % 170, 2, 2); }
    for (let i = 0; i < 15; i++) { const x = i * 72 + 4, t = 150 + i * 47 % 90, b = 54 + i * 13 % 14; g.fillStyle = i % 2 ? '#131d38' : '#1a2646'; g.fillRect(x, t, b, h - t); for (let j = 0; j < 14; j++) if ((j * 7 + i * 3) % 5 < 2) { g.fillStyle = '#ffd98a'; g.fillRect(x + 9 + j % 2 * 22, t + 12 + (j >> 1) * 26, 10, 12); } }
  });

  const assis = assisDe(k);
  const bebe = (o) => objet(() => { met('dur', new THREE.CapsuleGeometry(0.075, 0.2, 6, 14), o.haut, [0.03, 0.75, 0.2], { rot: [0, 0, PI / 2 - 0.35] }); met('dur', bille(0.072, 18), o.peau, [-0.13, 0.84, 0.2]); met('dur', bille(0.074, 16), o.cheveux, [-0.142, 0.853, 0.188], { s: [0.98, 0.98, 0.98] }); for (const s of [-1, 1]) met('dur', bille(0.008, 8), '#2a2a2e', [-0.135 + s * 0.024, 0.85, 0.268]); });
  const chaise = (c = C.ciel) => objet(() => siegeNu(c));
  const siegeNu = c => { bloc(0.52, 0.09, 0.5, c, [0, 0.45, 0], { r: 0.035 }); bloc(0.52, 0.5, 0.08, c, [0, 0.75, -0.24], { r: 0.035, rot: [-0.12, 0, 0] }); for (const a of [-0.2, 0.2]) for (const b of [-0.18, 0.18]) met('dur', tube(0.018, 0.42), C.metal, [a, 0.21, b]); tache(0.8, 0.8, 0, 0); };
  const PARENTS = [{ haut: '#5f8f98', pantalon: '#3b4652', peau: '#e3b08c', cheveux: '#4a3222', longs: true }, { haut: '#a85a78', pantalon: '#4b4f63', peau: '#d9a27c', cheveux: '#2b1d17', longs: true }, { haut: '#d39a3a', pantalon: '#33475a', peau: '#e9bd9b', cheveux: '#6b4a30' }, { haut: '#5a9a72', pantalon: '#3d5166', peau: '#b57a52', cheveux: '#1f1815', longs: true }, { haut: '#6b7686', pantalon: '#2a2d33', peau: '#f0c3a2', cheveux: '#8a5a34' }];

  batir('urgences', () => {
    // ── Salle d'attente ──
    sol(0, -ZA, AT, ZA, '#e6ebee', 1.4); plafond(0, -ZA, AT, ZA); for (const x of [2, 5, 8]) for (const z of [-2.6, 2.6]) neon(x, z, 1.4, 0.5);
    mur('x', 0, AT, -ZA); mur('x', 0, AT, ZA); mur('z', -ZB, ZB, AT, [{ c: 0, w: 2.6, h: 2.3 }]);
    bloc(FOND - 1, 0.004, 0.12, ROUGE, [FOND / 2, 0.004, 0]);
    // Entrée vitrée, rue de nuit et ambulance
    dans([0, 0, 0], [0, PI / 2, 0], () => {
      image(nuit, 17, 6.4, [0, 2.3, -6.4]); bloc(17, 0.02, 6.5, '#3b434d', [0, -0.012, -3.2]);
      for (const x of [-ZA, -2.7, -0.9, 0.9, 2.7, ZA]) bloc(0.09, H, 0.12, C.blanc, [x, H / 2, 0]); for (const y of [0.05, 2.35, H - 0.05]) bloc(2 * ZA, 0.1, 0.13, C.blanc, [0, y, 0]); met('verre', new THREE.PlaneGeometry(2 * ZA, H), '#fff', [0, H / 2, 0]); solide(-ZA, -0.1, ZA, 0.1);
      image(panneau(['URGENCES'], '#c9382f', '#fff', 512, 110, 78), 1.7, 0.36, [0, 2.6, 0.08]); for (const s of [-1, 1]) bloc(0.04, 0.7, 0.05, ROUGE, [s * 0.12, 1.1, 0.08], { r: 0.012 });
      dans([-2.4, 0, -2.7], [0, 0.25, 0], () => { // ambulance
        bloc(3.4, 1.75, 1.75, '#f7f8f8', [0.4, 1.3, 0], { r: 0.12 }); bloc(1.2, 1.15, 1.7, '#f7f8f8', [-1.75, 1.0, 0], { r: 0.16 }); bloc(0.06, 0.55, 1.45, '#22333c', [-2.05, 1.38, 0], { rot: [0, 0, -0.25] }); bloc(0.7, 0.5, 0.02, '#22333c', [-1.72, 1.32, 0.86]);
        bloc(3.4, 0.2, 0.02, '#e2483d', [0.4, 1.05, 0.885]); for (const s of [-1, 1]) bloc(0.5, 0.14, 0.24, '#4aa3ff', [-0.9, 2.24, s * 0.5], { lot: 'lueur', r: 0.03 }); bloc(0.5, 0.15, 0.02, '#2f7fe0', [0.6, 1.62, 0.885]); bloc(0.15, 0.5, 0.02, '#2f7fe0', [0.6, 1.62, 0.886]);
        for (const x of [-1.6, 1.3]) for (const z of [-0.8, 0.8]) met('dur', tube(0.34, 0.2), '#22282c', [x, 0.34, z], { rot: [PI / 2, 0, 0] });
      });
      point('sortie', [0, 1.2, 0.1], () => 'Faire une pause', () => on.sortie && on.sortie(), { r: 1.5 });
    });
    // Accueil et tri
    dans([7.3, 0, 3.0], [0, PI + 0.55, 0], () => {
      tache(2.6, 1.6, 0, 0); bloc(2.0, 1.02, 0.55, ROUGE, [0, 0.51, 0], { r: 0.05, pied: true }); bloc(2.1, 0.06, 0.68, C.bois, [0, 1.05, 0], { r: 0.025 }); image(panneau(['Accueil et tri'], ROUGE, '#fff', 512, 110, 64), 1.3, 0.28, [0, 0.62, 0.283]); ecran([-0.6, 1.08, -0.02], PI, 0.85); combine([0.75, 1.08, 0], 0.2);
      personne('tri', [0.1, 0, -0.62], 0, { haut: '#ffffff', pantalon: '#ffffff', peau: '#c98f68', cheveux: '#2a1d18', chignon: true, badge: '#e2483d', steto: true, loin: 3 }, 'Sam, au tri');
    });
    for (let i = -1; i <= 1; i++) { const x = 7.3 + i * 0.62 * Math.cos(0.55), z = 3.0 + i * 0.62 * Math.sin(0.55); solide(x - 0.34, z - 0.34, x + 0.34, z + 0.34); }
    // Tableau de la salle d'attente et horloge, sur le mur du fond
    const ecranTexte = (w, h, larg, haut, p, rot) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; dans(p, rot, () => { bloc(larg + 0.08, haut + 0.08, 0.05, C.sombre, [0, 0, 0], { r: 0.015 }); image(tx, larg, haut, [0, 0, 0.032]); }); return { cv, tx }; };
    etats.tableau = ecranTexte(1024, 576, 1.9, 1.07, [AT - 0.12, 1.7, -2.75], [0, -PI / 2, 0]); etats.horloge = ecranTexte(256, 96, 0.72, 0.27, [AT - 0.12, 2.58, 0], [0, -PI / 2, 0]);
    dans([AT - 0.09, 0, 0], [0, -PI / 2, 0], () => image(panneau(['Zone de soins  →'], '#eef3f6', C.sombre, 512, 90, 44), 1.0, 0.18, [-2.0, 2.45, 0.02]));
    // Places d'attente : siège libre, patient assis ou allongé, plaque au mur
    ATTENTE.forEach(([x, c], i) => {
      const p = gens[i], z = c * (ZA - 0.5), rot = c < 0 ? 0 : PI, pose = (g, dx = 0, dz = 0) => { g.position.set(x - c * dx, 0, z - c * dz); g.rotation.y = rot; g.visible = false; L.g.add(g); return g; }; L = niveaux.urgences;
      const e = { libre: pose(chaise()), assis: null, couche: null, x, z, c }; if (!p) { e.libre.visible = true; return; }
      const petitE = p.age < 15, bras = p.age < 2, par = PARENTS[i], q = new THREE.Group();
      q.add(chaise()); if (bras) { q.add(assis({ ...par, penche: 0.35 }), bebe({ haut: p.haut, peau: p.peau, cheveux: p.cheveux })); } else { q.add(assis({ haut: p.haut, pantalon: '#3d4f63', peau: p.peau, cheveux: p.cheveux, longs: p.femme, penche: 0.22 }, p.age)); if (petitE) { const a = new THREE.Group(); a.add(chaise(), assis(par)); a.position.x = 0.68; q.add(a); } }
      e.assis = pose(q); const b = new THREE.Group(); b.add(objet(() => lit(p))); if (petitE) { const a = new THREE.Group(); a.add(chaise(), assis(par)); a.position.set(0.95, 0, -0.55); b.add(a); } e.couche = pose(b, 0, 0.72);
      dans([x, 0, c * ZA], [0, rot, 0], () => { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 176; const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; const m = image(tx, 0.96, 0.33, [0, 1.72, 0.095]); bloc(1.02, 0.39, 0.015, C.blanc, [0, 1.72, 0.084], { r: 0.006 }); e.plaque = { cv, tx }; void m;
        const lp = new THREE.Mesh(tube(0.06, 0.05), new THREE.MeshBasicMaterial({ toneMapped: false })); lp.applyMatrix4(k.repere().multiply(k.matr([0, 2.06, 0.11], [PI / 2, 0, 0]))); L.g.add(lp); e.lampe = lp;
        point('fiche-' + p.id, [0, 1.05, 0.62], () => `Aller voir ${etats[p.id].p.nom}`, () => on.fiche && on.fiche(p.id), { r: 2.3, si: () => etats[p.id].p.etat === 'attente' }); });
      etats[p.id] = { ...e, p };
    });
    plante(0.55, -ZA + 0.5, 1.2); plante(AT - 0.5, -ZA + 0.45, 1.1); plante(0.55, ZA - 0.5, 1.2); bloc(0.6, 0.36, 0.9, C.bois, [3.5, 0.2, 4.0], { r: 0.03 }); bloc(0.24, 0.015, 0.32, C.corail, [3.5, 0.39, 3.9], { rot: [0, 0.3, 0] }); solide(3.2, 3.55, 3.8, 4.45);
    if (pedia) [[3.05, -1], [5.55, -1]].forEach(([x, c], i) => dans([x, 1.62, c * ZA], [0, c < 0 ? 0 : PI, 0], () => { bloc(1.06, 0.56, 0.02, C.blanc, [0, 0, 0.09], { r: 0.008 }); image(fresque(i * 2), 1.0, 0.5, [0, 0, 0.102]); }));

    // ── Zone de soins ──
    sol(AT, -ZC, FOND, ZC, '#e3e9ea'); plafond(AT, -ZC, FOND, ZC); for (let x = 10.5; x < FOND; x += 3.4) neon(x, 0);
    const trous = c => BOX.filter(b => b[1] === c).map(([x]) => ({ c: x + 2, w: 2.1, h: 2.35 })); mur('x', AT, FOND, -ZC, trous(-1)); mur('x', 13, FOND, ZC, trous(1));
    mur('x', AT, FOND, -ZB); mur('x', AT, FOND, ZB); for (const x of [13, 17]) mur('z', -ZB, -ZC, x); for (const x of [13, 17]) mur('z', ZC, ZB, x); mur('z', -ZB, ZB, FOND);
    dans([FOND - 0.09, 0, 0], [0, -PI / 2, 0], () => { for (const s of [-1, 1]) { bloc(0.82, 2.1, 0.05, '#d2dcdf', [s * 0.42, 1.06, 0.02], { r: 0.01 }); bloc(0.24, 0.6, 0.01, '#bfe3ea', [s * 0.42, 1.5, 0.05]); bloc(0.7, 0.2, 0.01, C.metal, [s * 0.42, 0.22, 0.05]); } point('bloc', [0, 1.2, 0.1], () => 'Aller au déchocage, à l’imagerie ou au bloc', () => on.bloc && on.bloc(), { r: 1.7 }); image(panneau(['Déchocage · Imagerie · Bloc'], C.sombre, '#fff', 512, 100, 56), 1.3, 0.25, [0, 2.32, 0.05]); });
    BOX.forEach(([x0, c], i) => dans([c < 0 ? x0 : x0 + 4, 0, c * ZC], [0, c < 0 ? 0 : PI, 0], () => {
      const p = gens[i], pr = ZB - ZC; sol(0, -pr, 4, 0, '#dfe8ec'); plafond(0, -pr, 4, 0); neon(2, -2, 1.2, 0.5); drapeau(0.75, String(i + 1));
      met('dur', tube(0.016, 2.3), C.metal, [2, 2.3, -0.16], { rot: [0, 0, PI / 2] }); for (const s of [-1, 1]) for (let j = 0; j < 4; j++) bloc(0.1, 1.95, 0.07, j % 2 ? '#9fc4d6' : '#b5d4e2', [2 + s * (0.98 - j * 0.085), 1.3, -0.16 + (j % 2) * 0.04], { r: 0.03 }); // rideaux ouverts
      dans([0, 0, -pr + 0.08], [0, 0, 0], () => { bloc(1.5, 0.18, 0.05, C.blanc, [2, 1.42, 0.03], { r: 0.018 }); ['#2fbf71', '#f2b441', '#3d8bfd'].forEach((q, j) => met('dur', tube(0.028, 0.03), q, [1.55 + j * 0.13, 1.42, 0.065], { rot: [PI / 2, 0, 0] })); met('dur', tube(0.018, 1.2), C.metal, [3.1, 0.62, 0.4]); met('dur', tube(0.2, 0.05, 0.16), C.sombre, [3.1, 0.03, 0.4]); solide(2.9, 0.2, 3.3, 0.6); dans([3.1, 1.38, 0.42], [0, -0.4, 0], () => { bloc(0.56, 0.4, 0.08, C.blanc, [0, 0, 0], { r: 0.03 }); image(scope, 0.5, 0.34, [0, 0, 0.042]); });
        bloc(0.7, 0.85, 0.42, C.blanc, [0.6, 0.43, 0.3], { r: 0.02 }); for (let j = 0; j < 3; j++) bloc(0.62, 0.02, 0.01, C.sombre, [0.6, 0.25 + j * 0.22, 0.515]); solide(0.2, 0.05, 1.0, 0.55); });
      const lits = [p, null].map(q => { const g = objet(() => lit(q)); g.applyMatrix4(k.repere().multiply(k.matr([2, 0, -pr + 1.3]))); niveaux.urgences.g.add(g); return g; }); solide(1.5, -pr + 0.15, 2.5, -pr + 2.42); if (!p) { lits[0].visible = false; return; }
      const cv = document.createElement('canvas'); cv.width = 512; cv.height = 200; const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; image(tx, 0.62, 0.242, [0.45, 1.55, 0.092]); bloc(0.68, 0.3, 0.015, ROUGE, [0.45, 1.55, 0.08]); Object.assign(etats[p.id], { lits, box: { cv, tx } });
      point('box-' + p.id, [2, 1.0, -pr + 2.0], () => `Box ${i + 1} : ${etats[p.id].p.nom}`, () => on.box && on.box(p.id), { r: 2.2, si: () => etats[p.id].p.etat === 'vu' || etats[p.id].p.etat === 'chef' });
    }));
    // Poste de soins, ouvert sur le couloir
    dans([13, 0, ZC], [0, PI, 0], () => {
      sol(0, -4.1, 4, 0, '#dfe8ec'); plafond(0, -4.1, 4, 0); neon(2, -2.1, 1.6, 0.5); bloc(4, 0.5, 0.16, ROUGE, [2, H - 0.25, 0]); image(panneau(['Poste de soins'], ROUGE, '#fff', 512, 96, 60), 1.8, 0.34, [2, H - 0.25, 0.09]);
      bloc(2.6, 1.0, 0.5, C.bas, [2.5, 0.5, -0.25], { r: 0.03, pied: true }); bloc(2.7, 0.06, 0.62, C.bois, [2.5, 1.03, -0.25], { r: 0.02 }); solide(1.15, -0.55, 4, 0.05); ecran([3.2, 1.06, -0.36], PI, 0.9); combine([1.5, 1.06, -0.2], 0.2);
      bloc(3.4, 0.9, 0.55, C.blanc, [2, 0.45, -3.75], { r: 0.02 }); bloc(3.44, 0.05, 0.6, C.metal, [2, 0.92, -3.74]); solide(0.2, -4.1, 3.8, -3.4); for (let i = 0; i < 4; i++) bloc(0.74, 0.65, 0.32, i % 2 ? C.ciel : C.blanc, [0.8 + i * 0.8, 1.85, -3.86], { r: 0.015 });
      personne('senior', [2.3, 0, -0.95], 0, { haut: '#3f6f8f', pantalon: '#33475a', chaussures: '#2a2d33', blouse: true, steto: true, peau: '#9c6844', cheveux: '#2a211c', badge: '#e2483d', loin: 3 }, 'Dr Nadir, senior');
    });
    passant('aide', [[10.2, 0.7, 4], [19.6, 0.7, 5], [19.6, -0.7], [10.2, -0.7], [7.9, -0.6, 5], [8.2, 0.6]], { haut: '#5db7ad', pantalon: '#ffffff', peau: '#8a5a3c', cheveux: '#1d1613', badge: '#ffd27a', allure: 1.1 });
    if (!petit) passant('brancardier', [[19.0, 1.0, 9], [2.8, 0.9, 5], [2.4, -0.7], [18.6, -0.9]], { haut: '#4f86b8', pantalon: '#4f86b8', peau: '#e9bd9b', cheveux: '#7a4a26', fauteuil: true, badge: '#ffd27a', allure: 0.95 }, 1);
  });
  L = niveaux.urgences; L.asc = null; const fixes = L.murs.slice();

  // ───────── Qui attend, qui est en box ─────────
  const ecrit = (q, t, x, y, larg, taille, coul, poids = 700) => { let n = taille; q.fillStyle = coul; police(q, n, poids); while (q.measureText(t).width > larg && n > 14) police(q, --n, poids); q.fillText(t, x, y); };
  function maj(l, heure) {
    L.murs = fixes.slice();
    for (const p of l) {
      const e = etats[p.id], att = p.etat === 'attente'; e.p = p; e.libre.visible = !att; e.assis.visible = att && !p.couche; e.couche.visible = att && p.couche;
      const f = e.z - e.c * 0.1; L.murs.push(att && p.couche ? [e.x - 0.55, Math.min(e.c * ZA, e.c * (ZA - 2.35)), e.x + 0.55, Math.max(e.c * ZA, e.c * (ZA - 2.35))] : [e.x - 0.33, Math.min(f, e.z - e.c * 0.5), e.x + 0.33, Math.max(e.c * ZA, f)]);
      if (att && p.age < 15 && (p.couche || p.age >= 2)) { const d = e.x - e.c * (p.couche ? 0.95 : 0.68); L.murs.push([d - 0.33, Math.min(e.c * ZA, e.c * (ZA - 1)), d + 0.33, Math.max(e.c * ZA, e.c * (ZA - 1))]); }
      let g = e.plaque.cv.getContext('2d'); g.fillStyle = att && p.aggr ? '#c8402f' : '#ffffff'; g.fillRect(0, 0, 512, 176); g.textBaseline = 'middle'; const n = att && p.aggr ? '#fff' : C.sombre; if (att) { ecrit(g, `${p.nom}, ${p.ageTxt}`, 26, 62, 460, 54, n); ecrit(g, p.aggr ? 'Se dégrade' : p.attend, 26, 126, 460, 40, p.aggr ? '#fff' : '#4f6b6a', 600); } else ecrit(g, 'Place libre', 26, 88, 460, 46, '#9aa9ab', 600); e.plaque.tx.needsUpdate = true;
      e.lampe.material.color.set(att && p.aggr ? '#ff3b2f' : '#dfe9e7'); const pris = p.etat === 'vu' || p.etat === 'chef', la = pris && !p.mort; e.lits[0].visible = la; e.lits[1].visible = !la;
      g = e.box.cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 200); g.textBaseline = 'middle'; ecrit(g, pris ? p.nom : 'Box libre', 28, 74, 456, 62, pris ? C.sombre : '#9aa9ab'); if (pris) ecrit(g, p.etat === 'chef' ? 'Pris par le senior' : 'Prise en charge finie', 28, 142, 456, 40, '#4f6b6a', 600); e.box.tx.needsUpdate = true;
    }
    let g = etats.tableau.cv.getContext('2d'); g.fillStyle = '#10232b'; g.fillRect(0, 0, 1024, 576); g.textBaseline = 'middle'; ecrit(g, 'Salle d’attente', 36, 56, 600, 54, '#fff'); const w = l.filter(p => p.etat === 'attente');
    w.forEach((p, i) => { const y = 142 + i * 86; g.fillStyle = p.aggr ? '#5a1f1a' : '#1b343e'; g.fillRect(24, y - 38, 976, 76); ecrit(g, `${p.nom}, ${p.ageTxt}`, 44, y, 340, 38, '#fff'); ecrit(g, p.motif, 400, y, 390, 32, '#c4dbe0', 500); ecrit(g, p.attendCourt, 830, y, 150, 34, p.aggr ? '#ff9b8f' : '#ffd27a'); }); if (!w.length) ecrit(g, 'Personne n’attend', 44, 160, 900, 40, '#c4dbe0', 500); etats.tableau.tx.needsUpdate = true;
    g = etats.horloge.cv.getContext('2d'); g.fillStyle = '#10232b'; g.fillRect(0, 0, 256, 96); g.textAlign = 'center'; g.textBaseline = 'middle'; police(g, 64); g.fillStyle = '#ff6a55'; g.fillText(heure || '20:00', 128, 50); g.textAlign = 'left'; etats.horloge.tx.needsUpdate = true;
  }
  // Chaque image : les lampes clignotent près de ceux qui se dégradent. bruit(nom, x, z, force)
  let dernier = 0; const degrade = () => Object.values(etats).filter(e => e.p && e.p.etat === 'attente' && e.p.aggr);
  function vit(t, bruit) { const l = degrade(); for (const e of l) e.lampe.material.color.set(Math.sin(t * 6) > 0 ? '#ff3b2f' : '#7a221c'); if (l.length && t - dernier > 6) { dernier = t; bruit('sonnette', l[0].x, l[0].z, 1.4); } }
  return { maj, vit };
}
