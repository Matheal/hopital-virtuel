// Les étages la nuit, en 3D : un couloir dans la pénombre, six chambres, le poste de soins et l'ascenseur. Un seul décor pour les quatre étages : le nom, la couleur, l'infirmier·e et les patients changent.
// Repère : x = de l'ascenseur (0) au poste de soins (21), z négatif = côté nord. L'état de la garde (js/nuit.js) décide de l'étage et des lampes allumées.
import * as THREE from 'three';

const PI = Math.PI, LX = 16.2, FX = 21, ZC = 1.5, ZP = 5.6, PL = 5.1, X0 = 0.9; // fin du couloir, fond du poste, demi-couloir, fond des chambres, largeur d'une chambre, début
export const ENTREE_NUIT = { niveau: 'nuit', x: 1.3, z: 0, lacet: -PI / 2, tangage: -0.03 };

export function batirNuit(k, o, on) {
  const { C, H, bloc, met, tube, bille, solide, image, point, objet, batir, mur, sol, plafond, neon, dans, siege, plante, ecran, combine, lit, personne, police, niveaux } = k;
  const E = {}, TON = { neuro: '#d98a4a', pneumo: '#8d75d6', interne: '#3fae9b', cardio: '#4d92d9' }, S = Object.keys(o.services), VU = ['appel', 'attente'];
  const pose = (n, fn, mat = [[0, 0, 0]]) => { const g = objet(fn); g.applyMatrix4(k.repere().multiply(k.matr(...mat))); niveaux.nuit.g.add(g); return (E[n] = g); };
  const toile = (n, w, h) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; return (E[n] = { cv, tx }).tx; };
  const ciel = (() => { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 384; const g = cv.getContext('2d'), d = g.createLinearGradient(0, 0, 0, 384); d.addColorStop(0, '#0a1430'); d.addColorStop(1, '#2b3a66'); g.fillStyle = d; g.fillRect(0, 0, 512, 384); g.fillStyle = '#fff'; for (let i = 0; i < 60; i++) { const r = i % 7 ? 1.2 : 2.2; g.fillRect((i * 97) % 512, (i * 53) % 200, r, r); } g.fillStyle = '#f6efd0'; g.beginPath(); g.arc(400, 80, 30, 0, 7); g.fill(); g.fillStyle = '#0e1a38'; g.beginPath(); g.arc(388, 74, 27, 0, 7); g.fill(); for (let i = 0; i < 11; i++) { const h = 90 + (i * 47) % 90; g.fillStyle = '#121b33'; g.fillRect(i * 48, 384 - h, 44, h); g.fillStyle = '#ffd98a'; for (let j = 0; j < 8; j++) if ((j * 5 + i) % 3 === 0) g.fillRect(i * 48 + 8 + (j % 2) * 17, 394 - h + Math.floor(j / 2) * 20, 8, 9); } const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const chambre = i => ({ x: X0 + PL * (i % 3) + PL / 2, s: i < 3 ? -1 : 1 }); // 0 à 2 au nord, 3 à 5 au sud

  batir('nuit', () => {
    // ── Couloir : un néon sur deux reste allumé ──
    sol(0, -ZC, LX, ZC, '#8c9bb0'); plafond(0, -ZC, FX, ZC); for (const x of [2.4, 9]) neon(x, 0, 0.7, 0.16); const trous = [0, 1, 2].map(i => ({ c: X0 + PL * i + 1.35, w: 1.2, h: 2.15 })); mur('x', 0, LX, -ZC, trous); mur('x', 0, LX, ZC, trous); mur('z', -ZC, ZC, 0);
    for (let i = 0; i < 7; i++) for (const s of [-1, 1]) bloc(0.24, 0.06, 0.02, '#ffcf8a', [2 + i * 2.2, 0.3, s * (ZC - 0.095)], { lot: 'lueur' }); // veilleuses au ras du sol
    for (const s of S) pose('bande-' + s, () => { bloc(LX, 0.006, 0.14, TON[s], [LX / 2, 0.005, 0]); bloc(0.02, 0.3, 2.6, TON[s], [FX - 0.09, 2.3, 0]); });
    // Ascenseur
    dans([0.09, 0, 0], [0, PI / 2, 0], () => { for (const s of [-1, 1]) { bloc(0.6, 2.12, 0.04, '#b9c4d2', [s * 0.305, 1.08, 0.01]); bloc(0.13, 2.25, 0.09, C.metal, [s * 0.68, 1.12, 0.02]); } bloc(1.49, 0.13, 0.09, C.metal, [0, 2.24, 0.02]); bloc(0.11, 0.2, 0.02, C.sombre, [0.9, 1.15, 0.02], { r: 0.01 }); met('lueur', bille(0.018, 10), '#ffb35c', [0.9, 1.18, 0.035]); image(toile('asc', 256, 128), 0.5, 0.25, [0, 2.5, 0.02]); point('l-asc', [0, 1.2, 0.1], () => 'Prendre l’ascenseur', () => on.lieu('asc'), { r: 2.2 }); });

    // ── Chambres ──
    for (const s of [-1, 1]) { for (let i = 0; i <= 3; i++) mur('z', s < 0 ? -ZP : ZC, s < 0 ? -ZC : ZP, X0 + PL * i); mur('x', X0, X0 + PL * 3, s * ZP); s < 0 ? sol(X0, -ZP, X0 + PL * 3, -ZC, '#a39a8c') : sol(X0, ZC, X0 + PL * 3, ZP, '#a39a8c'); s < 0 ? plafond(X0, -ZP, X0 + PL * 3, -ZC) : plafond(X0, ZC, X0 + PL * 3, ZP); }
    for (let i = 0; i < 6; i++) {
      const { x, s } = chambre(i), px = x - PL / 2 + 1.35, rot = s < 0 ? 0 : PI, bx = x + 1.15;
      dans([px, 0, s * (ZC - 0.09)], [0, rot, 0], () => { image(toile('no' + i, 256, 96), 0.5, 0.19, [0, 2.36, 0.005]); });
      pose('la' + i, () => { met('lueur', bille(0.075, 14), '#ff9a3c', [px, 2.6, s * (ZC - 0.12)]); bloc(0.9, 0.03, 0.16, '#ffe6b0', [bx, 1.72, s * (ZP - 0.18)], { lot: 'lueur' }); }); // appel : voyant du couloir et lampe du lit
      dans([bx, 0, s * (ZP - 1.32)], [0, rot, 0], () => { pose('vide' + i, () => lit(null)); solide(-0.52, -1.2, 0.52, 1.15); bloc(1.5, 0.18, 0.05, C.blanc, [0, 1.5, -1.24], { r: 0.018 }); });
      dans([x - 0.9, 1.75, s * (ZP - 0.1)], [0, rot, 0], () => { image(ciel, 1.4, 1.05, [0, 0, 0]); for (const [a, b, q, r] of [[1.52, 0.07, 0, 0.54], [1.52, 0.07, 0, -0.54], [0.07, 1.1, -0.72, 0], [0.07, 1.1, 0.72, 0], [0.04, 1.05, 0, 0]]) bloc(a, b, 0.06, C.blanc, [q, r, 0.01]); });
      siege(x - 0.75, s * (ZP - 1.1), rot + 0.4, C.ciel); solide(x - 1.0, Math.min(s * (ZP - 0.85), s * (ZP - 1.35)), x - 0.5, Math.max(s * (ZP - 0.85), s * (ZP - 1.35)));
    }
    o.patients.forEach(p => {
      const { x, s } = chambre(p.place), bx = x + 1.15; dans([bx, 0, s * (ZP - 1.32)], [0, s < 0 ? 0 : PI, 0], () => {
        pose('pat-' + p.k, () => { lit({ ...p, femme: p.sex === 'F', tenue: '#bcd9ea' }); if (!p.mort) { met('dur', tube(0.013, 1.75), C.metal, [-0.66, 0.95, -0.7]); met('dur', tube(0.16, 0.04, 0.14), C.sombre, [-0.66, 0.04, -0.7]); met('verre', bille(0.07, 12), '#dff3fb', [-0.66, 1.68, -0.7], { s: [0.9, 1.6, 0.45] }); } });
      });
      point('l-ch-' + p.k, [bx, 1.05, s * (ZP - 1.7)], () => `Voir ${p.nom}`, () => on.lieu('ch-' + p.k), { r: 2.2, si: () => { const e = o.etat(); return e.etage === p.s && VU.includes(e.appels[p.k]); } });
    });

    // ── Poste de soins ──
    sol(LX, -ZP + 1.6, FX, ZP - 1.6, '#97a5b6'); plafond(LX, -ZP + 1.6, FX, -ZC); plafond(LX, ZC, FX, ZP - 1.6); neon(18.7, -2, 1.4, 0.35); neon(18.7, 2, 1.4, 0.35); mur('z', -ZP + 1.6, ZP - 1.6, FX); mur('x', LX, FX, -ZP + 1.6); mur('x', LX, FX, ZP - 1.6); mur('z', -ZP + 1.6, -ZC, LX); mur('z', ZC, ZP - 1.6, LX);
    dans([FX - 0.1, 0, 0], [0, -PI / 2, 0], () => image(toile('nom', 768, 128), 2.4, 0.4, [0, 2.3, 0.03]));
    dans([19.6, 0, 0], [0, -PI / 2, 0], () => { bloc(3, 0.05, 0.75, C.bois, [0, 0.76, 0]); bloc(3, 0.74, 0.05, '#d7dee8', [0, 0.38, 0.33]); for (const s of [-1.45, 1.45]) bloc(0.05, 0.74, 0.7, '#d7dee8', [s, 0.37, 0]); ecran([-0.75, 0.785, -0.08], PI, 1); combine([0.55, 0.785, 0.05], 0); bloc(0.24, 0.012, 0.32, '#fff', [0.05, 0.79, 0.1]); met('dur', tube(0.04, 0.09), '#e2733f', [1.05, 0.83, 0.05]); solide(-1.52, -0.4, 1.52, 0.4); point('l-tel', [0.55, 0.95, 0.2], () => { const n = o.etat().sonne; return n ? `Décrocher (${n} appel${n > 1 ? 's' : ''})` : 'Regarder les appels'; }, () => on.lieu('tel'), { r: 2 }); });
    dans([18.2, 0, 3.35], [0, PI, 0], () => { bloc(1.9, 0.36, 0.78, '#5c6f8f', [0, 0.26, 0], { r: 0.06 }); bloc(1.9, 0.55, 0.2, '#5c6f8f', [0, 0.62, -0.32], { r: 0.07 }); for (const s of [-1, 1]) bloc(0.2, 0.5, 0.78, '#536583', [s * 0.92, 0.36, 0], { r: 0.06 }); bloc(1.1, 0.08, 0.62, '#e8d6b0', [0.2, 0.48, 0.05], { r: 0.035 }); solide(-1.05, -0.45, 1.05, 0.42); point('l-repos', [0, 0.8, 0.2], () => (o.etat().fini ? 'Préparer la relève' : 'Se reposer jusqu’au prochain appel'), () => on.lieu('repos'), { r: 2 }); });
    dans([18.2, 0, -3.7], [0, 0, 0], () => { bloc(1.8, 0.88, 0.5, '#d7dee8', [0, 0.44, 0], { r: 0.015 }); bloc(1.84, 0.04, 0.54, C.bois, [0, 0.9, 0]); bloc(0.26, 0.34, 0.26, C.sombre, [-0.5, 1.09, -0.04], { r: 0.03 }); met('lueur', bille(0.014, 8), '#ff5a3c', [-0.42, 1.18, 0.095]); for (let i = 0; i < 3; i++) met('dur', tube(0.036, 0.085), ['#fff', '#f2c14e', '#7fb5ab'][i], [0 + i * 0.14, 0.96, 0.05]); solide(-0.94, -0.3, 0.94, 0.3); }); plante(20.3, -3.4, 1); solide(20.05, -3.65, 20.55, -3.15);
    const look = { neuro: { peau: '#e3b08c', cheveux: '#7a4a28' }, pneumo: { peau: '#8a5a3c', cheveux: '#1d1613', chignon: true }, interne: { peau: '#c98f68', cheveux: '#231815' }, cardio: { peau: '#f0c3a2', cheveux: '#a8733c', chignon: true } };
    for (const s of S) { personne('ide-' + s, [17.3, 0, -1.75], -PI / 2 + 0.35, { pantalon: '#eef2f6', haut: '#eef2f6', chaussures: '#dfe5ea', badge: TON[s], tient: true, ...look[s] }, ''); E['ide-' + s] = niveaux.nuit.g.children[niveaux.nuit.g.children.length - 1]; }
    point('l-ide', [17.3, 1.35, -1.75], () => `Parler à ${o.ide[o.etat().etage]}`, () => { const e = o.etat(), n = o.patients.filter(p => p.s === e.etage && VU.includes(e.appels[p.k])); on.dit(`${o.ide[e.etage]} : « ${n.length ? `On t’attend pour ${n.map(p => p.nom).join(' et ')}. La lampe orange est allumée au-dessus de la porte.` : 'Ici tout est calme. Il reste du café.'} »`); }, { r: 1.7 });
  });
  const L = niveaux.nuit; L.asc = null; L.pts = L.pts.filter(q => !/^parler-/.test(q.id));

  const plaque = (n, fond, t, encre = '#fff', taille = 54) => { const { cv, tx } = E[n], g = cv.getContext('2d'); g.fillStyle = fond; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = encre; g.textAlign = 'center'; g.textBaseline = 'middle'; police(g, taille); g.fillText(t, cv.width / 2, cv.height / 2); tx.needsUpdate = true; };
  let vu = '', sonne = 0;
  function maj() {
    const e = o.etat(), n = o.services[e.etage]; sonne = e.sonne; if (vu !== e.etage) { vu = e.etage; for (const s of S) { E['bande-' + s].visible = E['ide-' + s].visible = s === vu; } plaque('nom', TON[vu], n[1], '#10182a', 76); plaque('asc', '#141c2e', n[0], '#ffb35c', 96); for (let i = 0; i < 6; i++) plaque('no' + i, TON[vu], `${n[0]}0${i + 1}`, '#10182a', 64); }
    const ici = o.patients.filter(p => p.s === vu); for (const p of o.patients) E['pat-' + p.k].visible = p.s === vu; for (let i = 0; i < 6; i++) { const p = ici.find(q => q.place === i); E['vide' + i].visible = !p; E['la' + i].visible = !!p && VU.includes(e.appels[p.k]); }
  }
  let dern = -9;
  return { maj, vit(t, bruit) { if (sonne && (t - dern > 6 || t < dern)) { dern = t; bruit('tonalite', 19.6, 0, 1.6); } } };
}
