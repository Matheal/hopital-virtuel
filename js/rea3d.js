// La réanimation en 3D : quatre chambres vitrées autour du poste central, des machines à aller régler, le salon des familles. Construite avec les outils de js/hopital3d.js (kit).
// Repère : on entre à l'ouest (x = 0) ; chambres 1 et 2 au nord (z négatif), 3 et 4 au sud ; salon des familles à l'est. L'état vient du moteur (js/rea.js).
import * as THREE from 'three';
import { assisDe } from './urgences3d.js';

const PI = Math.PI, Z = 3.1, ZF = 8.2, X0 = 2.2, LG = 5.8, XS = X0 + 2 * LG + 0.4, FX = XS + 5.4; // demi-couloir, fond des chambres, première chambre, largeur, salon, bout
export const ENTREE_REA = { niveau: 'rea', x: 0.9, z: 1.9, lacet: -PI / 2 - 0.08, tangage: -0.05 };

export function batirRea(k, o, on) {
  const { C, H, bloc, met, tube, bille, tache, solide, image, point, objet, batir, mur, sol, plafond, neon, dans, siege, plante, ecran, combine, lit, personne, police, niveaux, panneau, fenetre } = k;
  const E = {}, assis = assisDe(k), T = { pantalon: '#4f7d8c', haut: '#4f7d8c', chaussures: '#e9eef2', badge: '#e2a23f' };
  const pose = (n, fn, mat = [[0, 0, 0]]) => { const g = objet(fn); g.applyMatrix4(k.repere().multiply(k.matr(...mat))); niveaux.rea.g.add(g); return (E[n] = g); };
  const toile = (n, w, h) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; return (E[n] = { cv, tx }).tx; };
  const chambre = i => ({ cx: X0 + LG * (i % 2) + LG / 2, s: i < 2 ? -1 : 1 }), local = (i, fn) => { const { cx, s } = chambre(i); dans([cx, 0, s * ZF], [0, s < 0 ? 0 : PI, 0], fn); }; // z local : 0 au mur du fond, positif vers la porte
  const tuyau = (l, r, c) => met('dur', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(l.map(p => new THREE.Vector3(...p))), 20, r, 8), c, [0, 0, 0]);
  const ciel = (() => { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 400; const g = cv.getContext('2d'), d = g.createLinearGradient(0, 0, 0, 400); d.addColorStop(0, '#0b1530'); d.addColorStop(1, '#2c3a63'); g.fillStyle = d; g.fillRect(0, 0, 512, 400); g.fillStyle = '#f6edc6'; g.beginPath(); g.arc(410, 80, 24, 0, 7); g.fill(); for (let i = 0; i < 50; i++) { g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect((i * 97) % 512, (i * 53) % 190, 2, 2); } for (let i = 0; i < 9; i++) { const h = 110 + (i * 47) % 100; g.fillStyle = i % 2 ? '#131d38' : '#1a2646'; g.fillRect(i * 58, 400 - h, 52, h); g.fillStyle = '#ffd98a'; for (let j = 0; j < 8; j++) if ((j * 5 + i) % 3 === 0) g.fillRect(i * 58 + 10 + (j % 2) * 20, 414 - h + (j >> 1) * 24, 9, 11); } const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; })();

  const vitreNuit = (n, w, h, p) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: ciel })); m.applyMatrix4(k.repere().multiply(k.matr(p))); m.visible = false; niveaux.rea.g.add(m); E[n] = m; };

  batir('rea', () => {
    sol(0, -Z, XS, Z, '#cfdcdf', 1.5); plafond(0, -Z, XS, Z); for (const x of [3.4, 8, 12.4]) for (const z of [-1.9, 1.9]) neon(x, z, 1.6, 0.3);
    mur('z', -Z, Z, 0); for (const s of [-1, 1]) { mur('x', 0, X0, s * Z); mur('x', X0 + 2 * LG, XS, s * Z); }
    bloc(0.02, 2.2, 1.5, '#8fb0b8', [0.1, 1.1, 0], { r: 0.01 }); bloc(0.03, 2.2, 0.03, C.sombre, [0.11, 1.1, 0]); dans([0.12, 0, 0], [0, PI / 2, 0], () => image(panneau(['Réanimation'], C.vert, '#fff', 512, 110, 66), 1.5, 0.32, [0, 2.46, 0]));

    // ── Chambres vitrées ──
    for (const s of [-1, 1]) for (let j = 0; j < 3; j++) mur('z', s < 0 ? -ZF : Z, s < 0 ? -Z : ZF, X0 + LG * j);
    for (let i = 0; i < 4; i++) {
      const { cx, s } = chambre(i), a = cx - LG / 2, b = cx + LG / 2, p = o.patients[i]; s < 0 ? sol(a, -ZF, b, -Z, '#dfe7e4', 1.5) : sol(a, Z, b, ZF, '#dfe7e4', 1.5); s < 0 ? plafond(a, -ZF, b, -Z) : plafond(a, Z, b, ZF); mur('x', a, b, s * ZF); neon(cx, s * (Z + 2.4), 1.7, 0.45);
      for (const [u, v] of [[a, cx - 0.85], [cx + 0.85, b]]) { const w = v - u, m = (u + v) / 2; bloc(w, 2.05, 0.03, '#d5edf3', [m, 1.22, s * Z], { lot: 'verre' }); bloc(w, 0.2, 0.09, C.vert, [m, 0.1, s * Z]); bloc(w, 0.05, 0.07, C.metal, [m, 2.26, s * Z]); for (const x of [u + 0.03, v - 0.03]) bloc(0.06, 2.26, 0.08, C.metal, [x, 1.13, s * Z]); solide(u, s * Z - 0.06, v, s * Z + 0.06); }
      bloc(LG, H - 2.28, 0.09, C.haut, [cx, (H + 2.28) / 2, s * Z]); dans([cx, 2.5, s * (Z - 0.06)], [0, s < 0 ? 0 : PI, 0], () => image(toile('no' + i, 512, 96), 1.7, 0.32, [0, 0, 0]));
      pose('al' + i, () => met('lueur', bille(0.08, 14), '#ff5a3c', [cx + 1.15, 2.5, s * (Z - 0.1)]));
      local(i, () => {
        dans([0, 0, 0.09], [0, 0, 0], () => { fenetre(-1.75, 0.02, 1.3, 1.1); vitreNuit('nuit' + i, 1.3, 1.1, [-1.75, 1.75, 0.026]); bloc(1.9, 0.2, 0.06, C.blanc, [0.35, 1.5, 0.02], { r: 0.02 }); ['#2fbf71', '#f2b441', '#3d8bfd'].forEach((q, j) => met('dur', tube(0.026, 0.03), q, [0 + j * 0.12, 1.5, 0.06], { rot: [PI / 2, 0, 0] })); });
        solide(-0.17, 0.15, 0.87, 2.5); siege(-1.9, 1.5, 0.9, C.ciel); solide(-2.15, 1.25, -1.65, 1.75);
        // Scope au-dessus du lit
        dans([1.0, 1.98, 0.3], [0.08, -0.35, 0], () => { bloc(0.98, 0.62, 0.05, C.sombre, [0, 0, 0], { r: 0.02 }); image(new THREE.CanvasTexture(o.scopes[i]), 0.92, 0.56, [0, 0, 0.027]); });
        if (p) {
          dans([0.35, 0, 1.3], [0, 0, 0], () => {
            const q = { ...p, femme: p.sex === 'F', tenue: '#bcd9ea' }; pose('dos' + i, () => lit(q)); pose('dort' + i, () => lit({ ...q, dort: true })); pose('vide' + i, () => lit(null));
            pose('sur' + i, () => { lit(null); met('dur', new THREE.CapsuleGeometry(0.17, 0.36, 6, 16), '#bcd9ea', [0, 0.74, -0.32], { rot: [PI / 2, 0, 0], s: [1.15, 1, 0.75] }); met('dur', bille(0.112, 20), p.cheveux || '#8c8378', [0, 0.78, -0.78], { s: [0.95, 0.85, 1.1] }); met('dur', bille(0.075, 14), p.peau, [0.07, 0.75, -0.76], { s: [0.9, 0.9, 1.1] }); for (const s of [-1, 1]) met('dur', new THREE.CapsuleGeometry(0.038, 0.42, 4, 10), p.peau, [s * 0.28, 0.7, -0.55], { rot: [PI / 2, 0, s * 0.35] }); bloc(0.88, 0.1, 1.15, '#ffffff', [0, 0.74, 0.5], { r: 0.045 }); });
            pose('tube' + i, () => tuyau([[0, 1.1, -0.66], [-0.05, 1.22, -0.6], [-0.42, 1.1, -0.5], [-0.8, 1.12, -0.42], [-1.02, 1.05, -0.3]], 0.016, '#e8f4f7')); pose('tubv' + i, () => tuyau([[0.12, 0.78, -0.8], [0.0, 0.74, -0.98], [-0.45, 0.86, -0.8], [-0.8, 1.05, -0.5], [-1.02, 1.05, -0.3]], 0.016, '#e8f4f7')); pose('masq' + i, () => { met('verre', bille(0.06, 12), '#cfeef5', [0, 1.1, -0.68], { s: [1, 0.6, 1.1] }); tuyau([[0, 1.1, -0.66], [0.2, 1.05, -0.8], [0.3, 1.3, -1.12]], 0.008, '#bfe6ff'); });
            tuyau([[0.24, 0.86, -0.25], [0.5, 0.95, -0.3], [0.85, 1.25, -0.5]], 0.006, '#e6d8d8');
            point('l-lit-' + i, [0, 0.95, 0.1], () => (o.etat().lits[i].la ? `Examiner ${o.etat().lits[i].nom}` : 'Lit vide'), () => on.lieu('lit-' + i), { r: 2.3 });
          });
          // Respirateur, seringues, dialyse
          dans([-1.0, 0, 0.75], [0, 0.45, 0], () => { bloc(0.5, 0.1, 0.5, C.sombre, [0, 0.1, 0], { r: 0.03 }); bloc(0.4, 0.75, 0.38, '#e9eff1', [0, 0.52, 0], { r: 0.03 }); bloc(0.52, 0.42, 0.09, C.sombre, [0, 1.17, 0.04], { r: 0.02, rot: [-0.12, 0, 0] }); image(toile('vent' + i, 320, 240), 0.46, 0.35, [0, 1.17, 0.092], [-0.12, 0, 0]); for (const u of [-0.1, 0.02, 0.14]) met('dur', tube(0.022, 0.03), ['#3d8bfd', '#fff', '#2fbf71'][Math.round((u + 0.1) / 0.12)], [u, 0.8, 0.2], { rot: [PI / 2, 0, 0] }); tache(0.8, 0.8, 0, 0); solide(-0.27, -0.27, 0.27, 0.27); point('l-air-' + i, [0, 1.17, 0.15], () => `Régler ${o.etat().lits[i].air === 'tube' ? 'le respirateur' : 'l’oxygène'} (lit ${i + 1})`, () => on.lieu('air-' + i), { r: 1.9, si: () => o.etat().lits[i].la }); });
          dans([1.55, 0, 0.75], [0, -0.45, 0], () => { met('dur', tube(0.016, 1.7), C.metal, [0, 0.87, 0]); met('dur', tube(0.22, 0.05, 0.18), C.sombre, [0, 0.05, 0]); for (let j = 0; j < 3; j++) { bloc(0.38, 0.13, 0.14, '#f2f5f7', [0, 0.95 + j * 0.17, 0.08], { r: 0.015 }); bloc(0.12, 0.05, 0.006, '#173b33', [-0.09, 0.97 + j * 0.17, 0.153]); met('dur', tube(0.02, 0.16), '#dff3fb', [0.06, 0.93 + j * 0.17, 0.165], { rot: [0, 0, PI / 2] }); met('lueur', bille(0.008, 8), '#5bf0a0', [-0.16, 0.92 + j * 0.17, 0.153]); } met('verre', bille(0.075, 12), '#dff3fb', [0, 1.68, 0.05], { s: [0.9, 1.6, 0.45] }); solide(-0.2, -0.2, 0.2, 0.2); point('l-pse-' + i, [0, 1.15, 0.2], () => `Régler les seringues (lit ${i + 1})`, () => on.lieu('pse-' + i), { r: 1.9, si: () => o.etat().lits[i].la }); });
          dans([2.25, 0, 2.0], [0, -PI / 2 + 0.25, 0], () => { bloc(0.52, 0.12, 0.5, C.sombre, [0, 0.09, 0], { r: 0.03 }); bloc(0.46, 1.25, 0.4, '#eef2f5', [0, 0.76, 0], { r: 0.03 }); image(toile('dial' + i, 256, 160), 0.36, 0.23, [0, 1.2, 0.205]); for (let j = 0; j < 3; j++) met('dur', tube(0.055, 0.03), '#4d92d9', [-0.13 + j * 0.13, 0.86, 0.21], { rot: [PI / 2, 0, 0] }); met('verre', tube(0.035, 0.3), '#f0d5d5', [0.27, 0.75, 0.1]); tache(0.8, 0.8, 0, 0); solide(-0.27, -0.27, 0.27, 0.27); point('l-dial-' + i, [0, 1.2, 0.25], () => (o.etat().lits[i].dial ? `Régler la dialyse (lit ${i + 1})` : 'Machine de dialyse, éteinte'), () => on.lieu('dial-' + i), { r: 1.7, si: () => o.etat().lits[i].la }); });
          pose('pdial' + i, () => tuyau([[2.05, 0.9, 1.95], [1.5, 0.62, 1.9], [0.95, 0.8, 1.5], [0.5, 0.82, 1.35]], 0.011, '#a8433c'));
          const v = p.proche; if (v) { pose('proche' + i, () => siege(-0.75, 1.75, PI / 2, C.ciel)); dans([-0.75, 0, 1.75], [0, PI / 2, 0], () => { const g = assis(v, 50); g.applyMatrix4(k.repere()); (E['pr' + i] = g); niveaux.rea.g.add(g); }); }
        }
      });
    }

    // ── Poste central ──
    const PX = X0 + LG; dans([PX, 0, 0], [0, 0, 0], () => {
      bloc(4.2, 0.05, 1.5, C.bois, [0, 1.02, 0]); for (const s of [-1, 1]) { bloc(4.1, 1, 0.06, '#dfe9eb', [0, 0.5, s * 0.68]); bloc(4.1, 0.12, 0.07, C.vert, [0, 0.85, s * 0.68]); bloc(0.06, 1, 1.4, '#dfe9eb', [s * 2.03, 0.5, 0]); } solide(-2.1, -0.76, 2.1, 0.76); tache(4.8, 2, 0, 0);
      ecran([-1.2, 1.045, 0.15], 0, 1); ecran([-0.45, 1.045, 0.15], 0, 1); ecran([0.6, 1.045, -0.15], PI, 1); combine([1.55, 1.045, 0.3], 0.2); met('dur', tube(0.04, 0.09), '#e2733f', [0.15, 1.09, 0.4]); bloc(0.22, 0.012, 0.3, '#fff', [1.1, 1.05, 0.35]);
      bloc(2.6, 0.75, 0.05, C.sombre, [0, 2.35, 0], { r: 0.02 }); for (const x of [-0.9, 0.9]) met('dur', tube(0.02, H - 2.7), C.metal, [x, (H + 2.7) / 2, 0]); const tx = toile('mur', 1024, 288); image(tx, 2.5, 0.7, [0, 2.35, 0.028]); image(tx, 2.5, 0.7, [0, 2.35, -0.028], [0, PI, 0]);
      point('l-poste', [-0.6, 1.25, 0.7], () => (o.etat().fini ? 'Préparer la relève' : 'Laisser passer du temps'), () => on.lieu('poste'), { r: 2 }); point('l-poste2', [-0.6, 1.25, -0.7], () => (o.etat().fini ? 'Préparer la relève' : 'Laisser passer du temps'), () => on.lieu('poste'), { r: 2 }); point('l-tel', [1.55, 1.15, 0.6], () => (o.etat().appel ? 'Répondre aux urgences' : 'Téléphone'), () => on.lieu('tel'), { r: 1.7 }); point('l-tel2', [1.55, 1.15, -0.6], () => (o.etat().appel ? 'Répondre aux urgences' : 'Téléphone'), () => on.lieu('tel'), { r: 1.7 });
    });
    personne('salome', [PX - 2.75, 0, 0.6], -PI / 2 - 0.3, { ...T, peau: '#8a5a3c', cheveux: '#1d1613', chignon: true, tient: true }, 'Salomé'); personne('solal', [PX + 2.9, 0, -0.9], PI / 2 + 0.2, { ...T, blouse: true, peau: '#c98f68', cheveux: '#2a1d18', steto: true }, 'le Dr Solal'); personne('karim', [X0 + 2 * LG - 0.8, 0, Z - 0.7], -PI / 2, { ...T, peau: '#b57a52', cheveux: '#1f1815' }, 'Karim');
    plante(0.6, -2.5, 1); solide(0.35, -2.75, 0.85, -2.25); dans([1.1, 0, -Z + 0.3], [0, 0, 0], () => { bloc(0.24, 0.34, 0.12, C.blanc, [0, 1.25, -0.16], { r: 0.02 }); bloc(0.02, 0.02, 0.1, C.metal, [0, 1.08, -0.1]); });

    // ── Salon des familles ──
    sol(XS, -Z, FX, Z, '#d9c4a3'); plafond(XS, -Z, FX, Z); neon((XS + FX) / 2, 0, 1.3, 0.35); mur('z', -Z, Z, XS, [{ c: 0, w: 1.3, h: 2.15 }]); mur('z', -Z, Z, FX); mur('x', XS, FX, -Z); mur('x', XS, FX, Z);
    dans([XS - 0.09, 0, 0], [0, -PI / 2, 0], () => image(panneau(['Salon des familles'], '#8a6a45', '#fff', 640, 110, 58), 1.5, 0.26, [0, 2.36, 0])); dans([FX - 0.09, 0, 0], [0, -PI / 2, 0], () => { fenetre(0, 0.02, 2.2, 1.2); vitreNuit('nuit4', 2.2, 1.2, [0, 1.75, 0.026]); }); plante(XS + 0.6, Z - 0.55, 1); solide(XS + 0.35, Z - 0.8, XS + 0.85, Z - 0.3);
    const M = [(XS + FX) / 2, 0]; bloc(0.9, 0.05, 0.6, C.bois, [M[0], 0.42, 0], { r: 0.02 }); bloc(0.7, 0.38, 0.4, C.bois2, [M[0], 0.2, 0]); solide(M[0] - 0.45, -0.3, M[0] + 0.45, 0.3); bloc(0.2, 0.08, 0.12, '#cfe3ee', [M[0] + 0.2, 0.48, 0.05], { r: 0.01 }); tache(3.6, 3, M[0], 0);
    const S4 = [[M[0] - 1.1, -Z + 0.6, 0], [M[0] + 1.1, -Z + 0.6, 0], [M[0] - 1.1, Z - 0.6, PI], [M[0] + 1.1, Z - 0.6, PI]]; S4.forEach(([x, z, r], i) => { siege(x, z, r, '#c98f5f'); solide(x - 0.26, z - 0.26, x + 0.26, z + 0.26); const v = (o.patients[i] || {}).proche; if (v) { dans([x, 0, z], [0, r, 0], () => { const g = assis(v, 45); g.applyMatrix4(k.repere()); niveaux.rea.g.add(g); E['fam' + i] = g; }); point('l-fam-' + i, [x, 1.1, z], () => `Parler à ${v.qui}`, () => on.lieu('fam-' + i), { r: 2, si: () => o.etat().lits[i].fam }); } });
  });
  const L = niveaux.rea; L.asc = null; L.pts = L.pts.filter(q => !/^parler-/.test(q.id)); L.pts.push({ id: 'l-solal', x: X0 + LG + 2.9, y: 1.4, z: -0.9, nom: () => 'Parler au Dr Solal', fn: () => on.lieu('solal'), r: 1.6 });
  // Les écrans de scope sont redessinés en continu : on retrouve leurs textures
  const TX = []; L.g.traverse(m => { const t = m.material && m.material.map; if (t && o.scopes.includes(t.image)) { t.colorSpace = THREE.SRGBColorSpace; TX[o.scopes.indexOf(t.image)] = t; } });

  const ecrit = (n, fond, lignes) => { const { cv, tx } = E[n], g = cv.getContext('2d'); g.fillStyle = fond; g.fillRect(0, 0, cv.width, cv.height); g.textBaseline = 'middle'; for (const [t, x, y, taille, encre, al] of lignes) { g.fillStyle = encre || '#fff'; g.textAlign = al || 'left'; police(g, taille); g.fillText(t, x, y); } tx.needsUpdate = true; };
  const vis = (n, v) => { if (E[n] && E[n].isObject3D) E[n].visible = !!v; };
  let e = o.etat();
  function maj() {
    e = o.etat(); e.lits.forEach((q, i) => {
      ecrit('no' + i, q.la ? '#17695f' : '#64757a', [[q.la ? `${i + 1}  ${q.nom}` : `${i + 1}  Lit libre`, 256, 50, 50, '#fff', 'center']]); vis('dos' + i, !q.ventre && q.la && q.eveil); vis('dort' + i, q.mort || !q.ventre && q.la && !q.eveil); vis('sur' + i, q.ventre && q.la); vis('vide' + i, !(q.la || q.mort)); vis('tube' + i, q.la && q.air === 'tube' && !q.ventre); vis('tubv' + i, q.la && q.air === 'tube' && q.ventre); vis('masq' + i, q.la && q.air !== 'tube'); vis('pdial' + i, q.la && q.dial); vis('al' + i, q.alarme); vis('proche' + i, q.chevet); vis('pr' + i, q.chevet); vis('fam' + i, q.fam);
      if (E['vent' + i]) { ecrit('vent' + i, q.la ? '#0c1c20' : '#1b2224', q.la ? q.ecran.map(([a, b], j) => [`${a}  ${b}`, 18, 38 + j * 54, 34, ['#8fe3d0', '#ffd98a', '#9cc9ff', '#f3f6f7'][j]]) : []); ecrit('dial' + i, q.la && q.dial ? '#0f2a3c' : '#1b2224', q.la && q.dial ? [['Dialyse', 18, 40, 34, '#9cc9ff'], [`Eau ${q.uf} mL/h`, 18, 100, 34]] : []); }
    });
    for (let i = 0; i < 5; i++) vis('nuit' + i, e.nuit);
    ecrit('mur', '#101b1e', [[e.heure, 40, 144, 130, '#ffd98a'], ...e.lits.map((q, i) => [q.la ? `${i + 1}  ${q.nom}   ${q.ligne}` : `${i + 1}  libre`, 440, 42 + i * 68, 36, q.alarme ? '#ff8a70' : '#e9f3f1'])]);
  }
  let dA = -9, dB = 0, img = 0;
  return { maj, vit(t, bruit) {
    if (t < dB) dA = dB = -9; if (img++ % 3 === 0) e.lits.forEach((q, i) => { if (TX[i]) { o.dessine(i, t); TX[i].needsUpdate = true; } });
    const al = e.lits.findIndex(q => q.alarme); if (al >= 0 && t - dA > 5) { dA = t; const { cx, s } = chambre(al); bruit('alarme', cx, s * (Z + 1), 1.6); } if (e.appel && t - dB > 6.5) { dB = t; bruit('tonalite', X0 + LG + 1.5, 0, 1.4); }
  } };
}
