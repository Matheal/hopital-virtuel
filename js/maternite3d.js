// La maternité en 3D : couloir, salle de naissance, accueil du nouveau-né, deux chambres et poste de soins avec les tracés. Construite avec les outils de js/hopital3d.js (kit).
// Repère : x = de l'entrée (0) au poste de soins (18), z négatif = côté nord. L'état de la garde (js/maternite.js) décide de ce qu'on voit.
import * as THREE from 'three';
import { sweep } from './room3d.js';

const PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z);
const LX = 12.4, FX = 18, ZC = 1.7, ZN = 6.6, ZS = 6, ZP = 3.6; // fin du couloir, fond du poste ; demi-largeur du couloir, salles nord, chambres sud, poste
export const ENTREE_MAT = { niveau: 'maternite', x: 0.9, z: 0, lacet: -PI / 2, tangage: -0.02 };

export function batirMaternite(k, o, on) {
  const { C, bloc, met, tube, bille, tache, solide, image, point, objet, batir, mur, sol, plafond, neon, dans, panneau, siege, plante, combine, lit, fenetre, fresque, personne, passant, police, niveaux } = k;
  const E = {}, PRUNE = '#a34f6b', T = { pantalon: '#f7eef0', haut: '#f7eef0', chaussures: '#e6d8dc' }, SF = { ...T, haut: '#d98fa6', pantalon: '#d98fa6' };
  const pose = (n, fn, mat = [[0, 0, 0]]) => { const g = objet(fn); g.applyMatrix4(k.repere().multiply(k.matr(...mat))); niveaux.maternite.g.add(g); return (E[n] = g); };
  const toile = (n, w, h) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; return (E[n] = { cv, tx }).tx; };
  // Nouveau-né emmailloté : seul le visage dépasse
  const emmaillote = (c, peau, bonnet) => { met('dur', new THREE.CapsuleGeometry(0.075, 0.2, 6, 14), c, [0, 0.07, 0.06], { rot: [PI / 2, 0, 0], s: [1.05, 1, 0.85] }); met('dur', bille(0.062, 16), peau, [0, 0.085, -0.15]); met('dur', bille(0.066, 16), bonnet, [0, 0.083, -0.168], { s: [1.02, 1.02, 0.95] }); for (const s of [-1, 1]) met('dur', bille(0.006, 8), '#33282a', [s * 0.022, 0.143, -0.137]); met('dur', bille(0.009, 8), peau, [0, 0.15, -0.122]); bloc(0.018, 0.004, 0.005, '#a8564e', [0, 0.14, -0.105]); };
  const couffin = (c, peau) => { bloc(0.5, 0.05, 0.82, C.blanc, [0, 0.82, 0], { r: 0.015 }); for (const x of [-0.22, 0.22]) for (const z of [-0.36, 0.36]) { met('dur', tube(0.014, 0.8), C.metal, [x, 0.42, z]); met('dur', bille(0.032, 10), C.sombre, [x, 0.032, z]); } bloc(0.42, 0.05, 0.72, '#fff', [0, 0.87, 0], { r: 0.02 }); dans([0, 0.89, 0.02], [0, 0, 0], () => emmaillote(c, peau, '#fff6e8')); for (const s of [-1, 1]) { bloc(0.012, 0.24, 0.8, '#e8f6fb', [s * 0.24, 0.96, 0], { lot: 'verre' }); bloc(0.48, 0.24, 0.012, '#e8f6fb', [0, 0.96, s * 0.4], { lot: 'verre' }); } tache(0.8, 1.1, 0, 0); solide(-0.25, -0.42, 0.25, 0.42); };

  batir('maternite', () => {
    // ── Couloir ──
    sol(0, -ZC, LX, ZC, '#f3e6e4'); plafond(0, -ZC, LX, ZC); for (const x of [2, 5.2, 8.4, 11.4]) neon(x, 0); bloc(LX, 0.004, 0.1, C.vert, [LX / 2, 0.004, 0]); mur('z', -ZC, ZC, 0);
    mur('x', 0, LX, -ZC, [{ c: 4, w: 2, h: 2.3 }, { c: 9.6, w: 1.8, h: 2.3 }]); mur('x', 0, LX, ZC, [{ c: 5, w: 1.5, h: 2.3 }, { c: 9.8, w: 1.5, h: 2.3 }]);
    dans([0.09, 0, 0], [0, PI / 2, 0], () => { bloc(1.0, 2.1, 0.05, C.bois2, [0, 1.06, 0.01], { r: 0.01 }); bloc(0.13, 0.03, 0.04, C.metal, [0.38, 1.02, 0.05]); image(panneau(['Sortie'], '#2f9e5b', '#fff', 256, 80, 50), 0.6, 0.19, [0, 2.3, 0.01]); point('sortie', [0, 1.2, 0.1], () => 'Faire une pause', () => on.sortie && on.sortie(), { r: 1.4 }); });
    for (const [x, t] of [[4, 'Salle de naissance'], [9.6, 'Nouveau-né']]) dans([x, 0, -ZC + 0.09], [0, 0, 0], () => image(panneau([t], PRUNE, '#fff', 512, 90, 50), 1.3, 0.23, [0, 2.56, 0]));
    for (const [x, t] of [[5, 'Chambre 1'], [9.8, 'Chambre 2']]) dans([x, 0, ZC - 0.09], [0, PI, 0], () => image(panneau([t], PRUNE, '#fff', 320, 80, 46), 0.9, 0.225, [0, 2.56, 0]));
    [[1.7, -ZC, 1], [6.9, -ZC, 2], [7.4, ZC, 0], [2.6, ZC, 4]].forEach(([x, z, f]) => dans([x, 1.62, z], [0, z < 0 ? 0 : PI, 0], () => { bloc(1.46, 0.76, 0.02, C.blanc, [0, 0, 0.09], { r: 0.008 }); image(fresque(f), 1.4, 0.7, [0, 0, 0.102]); }));
    for (let i = 0; i < 2; i++) siege(2.2 + i * 0.75, ZC - 0.45, PI, i ? C.ciel : C.vert); solide(1.9, ZC - 0.8, 3.3, ZC); plante(1.3, ZC - 0.45, 0.9); solide(1.05, ZC - 0.7, 1.55, ZC);

    // ── Salle de naissance ──
    sol(1, -ZN, 7.2, -ZC, '#ecdccb'); plafond(1, -ZN, 7.2, -ZC); for (const x of [2.6, 5.6]) neon(x, -4.2, 1.2, 0.4); mur('x', 1, 7.2, -ZN); for (const x of [1, 7.2]) mur('z', -ZN, -ZC, x);
    fenetre(2.2, -ZN + 0.1, 1.5, 1.1);
    dans([4.6, 0, -5.25], [0, 0, 0], () => {
      lit({ ...o.mere, femme: true, tenue: '#cfe0ea' }); solide(-0.52, -1.2, 0.52, 1.15); bloc(1.5, 0.18, 0.05, C.blanc, [0, 1.5, -1.24], { r: 0.018 });
      pose('sein', () => dans([0.03, 0.9, -0.36], [0.52, 0.25, 0], () => emmaillote('#fff6e8', '#eeb8a2', '#9fd0c8')));
      point('l-nais', [0, 1.1, -0.1], () => (o.etat().ne ? 'Voir la famille' : `Suivre l’accouchement de Mme ${o.mere.name.split(' ').slice(-1)[0]}`), () => on.lieu('nais'), { r: 2.4 });
    });
    dans([5.75, 0, -5.9], [0, -0.55, 0], () => { bloc(0.5, 0.8, 0.42, '#e9e2e6', [0, 0.45, 0], { r: 0.03 }); bloc(0.52, 0.36, 0.1, C.sombre, [0, 1.12, 0], { r: 0.02 }); toile('mon', 512, 320); image(E.mon.tx, 0.46, 0.29, [0, 1.13, 0.055]); bloc(0.3, 0.02, 0.24, '#fffdf6', [0, 0.87, 0.12]); solide(-0.27, -0.24, 0.27, 0.24); tache(0.9, 0.8, 0, 0); });
    dans([1.75, 0, -3.1], [0, 0, 0], () => { met('dur', bille(0.36, 28), '#8fc7bd', [0, 0.36, 0]); tache(0.9, 0.9, 0, 0); solide(-0.34, -0.34, 0.34, 0.34); });
    dans([6.75, 0, -3.4], [0, -PI / 2, 0], () => { bloc(1.6, 0.86, 0.5, '#f7f1ee', [0, 0.43, 0], { r: 0.015 }); bloc(1.64, 0.04, 0.54, C.bois, [0, 0.88, 0]); for (let i = 0; i < 3; i++) bloc(0.34, 0.09, 0.26, ['#fff', '#f4c9d4', '#cfe3ea'][i], [-0.5 + i * 0.45, 0.945, 0], { r: 0.03 }); solide(-0.82, -0.28, 0.82, 0.28); });
    dans([7.1, 2.25, -4.6], [0, -PI / 2, 0], () => { met('dur', tube(0.19, 0.03), C.blanc, [0, 0, 0], { rot: [PI / 2, 0, 0] }); met('dur', tube(0.17, 0.032), '#fffdf6', [0, 0, 0.002], { rot: [PI / 2, 0, 0] }); bloc(0.012, 0.13, 0.006, C.sombre, [0, 0.055, 0.022]); bloc(0.1, 0.012, 0.006, C.sombre, [0.045, 0, 0.022]); });
    personne('sf', [3.55, 0, -4.75], PI / 2 + 0.2, { ...SF, peau: '#e3b08c', cheveux: '#7a3f22', chignon: true, gants: true }, ''); personne('pere', [3.7, 0, -5.95], PI / 2 - 0.3, { pantalon: '#4c5c73', haut: '#7f9d86', peau: '#d3a07c', cheveux: '#33241c', chaussures: '#3a3a3f' }, '');
    point('l-sf', [3.55, 1.35, -4.75], () => 'Parler à Mina, sage-femme', () => on.dit(o.etat().ne ? 'Mina, sage-femme : « Une belle naissance. Je reste avec eux deux heures. »' : 'Mina, sage-femme : « Je suis avec toi. Approche-toi du lit et dis-moi ce qu’on fait. »'), { r: 1.4 });

    // ── Accueil du nouveau-né ──
    sol(7.2, -ZN, LX, -ZC, '#dfeae8'); plafond(7.2, -ZN, LX, -ZC); neon(9.8, -3.2, 1.6, 0.4); mur('x', 7.2, LX, -ZN); mur('z', -ZN, -ZC, LX);
    dans([9.6, 0, -5.15], [0, 0, 0], () => {
      bloc(0.7, 0.16, 0.86, '#dfe6e6', [0, 0.14, 0], { r: 0.04 }); met('dur', tube(0.07, 0.66), C.metal, [0, 0.5, 0]); bloc(0.84, 0.09, 0.78, '#f4f7f6', [0, 0.87, 0], { r: 0.03 }); bloc(0.72, 0.04, 0.66, '#cfe6e2', [0, 0.93, 0], { r: 0.015 }); for (const s of [-1, 1]) bloc(0.014, 0.13, 0.76, '#e8f6fb', [s * 0.41, 0.97, 0], { lot: 'verre' });
      met('dur', tube(0.035, 1.25), C.metal, [0, 1.5, -0.44]); bloc(0.62, 0.1, 0.2, '#f4f7f6', [0, 2.12, -0.2], { r: 0.03 }); bloc(0.5, 0.015, 0.1, '#ff9d5c', [0, 2.064, -0.18], { lot: 'lueur' }); bloc(0.3, 0.2, 0.06, C.sombre, [0.33, 1.5, -0.42], { r: 0.015 }); image(toile('chrono', 256, 160), 0.26, 0.163, [0.33, 1.5, -0.388]);
      met('dur', sweep([V(-0.3, 1.3, -0.44), V(-0.38, 1.1, -0.2), V(-0.3, 1.0, -0.1)], [0.012, 0.012, 0.012], 8, 20), '#9fd0c8', [0, 0, 0]); met('verre', bille(0.05, 12), '#e6fbff', [-0.28, 0.985, -0.08], { s: [1, 0.7, 1] }); solide(-0.44, -0.5, 0.44, 0.42); tache(1.3, 1.3, 0, 0);
      const bebe = (peau, mou) => { met('dur', new THREE.CapsuleGeometry(0.07, 0.13, 6, 14), '#fdfaf2', [0, 0.07, 0.05], { rot: [PI / 2, 0, 0], s: [1.2, 1, 0.85] }); met('dur', bille(0.064, 16), peau, [0, 0.075, -0.13]); met('dur', bille(0.067, 16), '#f6c667', [0, 0.073, -0.147], { s: [1, 1, 0.92] }); for (const s of [-1, 1]) { met('dur', bille(0.006, 8), '#33282a', [s * 0.023, 0.135, -0.118]); met('dur', sweep(mou ? [V(s * 0.07, 0.07, -0.03), V(s * 0.14, 0.03, 0.02), V(s * 0.2, 0.02, 0.06)] : [V(s * 0.07, 0.07, -0.03), V(s * 0.13, 0.1, -0.02), V(s * 0.12, 0.13, -0.09)], [0.02, 0.018, 0.018], 8, 12), peau, [0, 0, 0]); met('dur', sweep(mou ? [V(s * 0.04, 0.05, 0.16), V(s * 0.09, 0.03, 0.24), V(s * 0.1, 0.02, 0.32)] : [V(s * 0.04, 0.06, 0.16), V(s * 0.1, 0.12, 0.2), V(s * 0.06, 0.05, 0.27)], [0.028, 0.024, 0.02], 8, 12), peau, [0, 0, 0]); } bloc(0.02, mou ? 0.004 : 0.012, 0.005, '#a8564e', [0, 0.128, -0.085]); };
      const c = o.bebe.pale ? '#d9d3cf' : o.bebe.bleu > 0.8 ? '#a3a9c9' : o.bebe.bleu > 0.4 ? '#cfb2bd' : '#eab6a4'; pose('bb0', () => bebe(c, o.bebe.tonus < 0.6), [[0, 0.95, 0]]); pose('bb1', () => bebe('#eeb0a0', false), [[0, 0.95, 0]]);
      point('l-bebe', [0, 1.05, 0], () => 'Accueillir le nouveau-né', () => on.lieu('bebe'), { r: 2.2, si: () => !o.etat().bebe });
    });
    dans([11.95, 0, -4.4], [0, -PI / 2, 0], () => { bloc(2.2, 0.88, 0.55, '#eef4f3', [0, 0.44, 0], { r: 0.015 }); bloc(2.24, 0.04, 0.6, C.blanc, [0, 0.9, 0]); bloc(0.5, 0.06, 0.34, '#dfe8e6', [-0.65, 0.95, 0], { r: 0.02 }); bloc(0.3, 0.13, 0.2, '#f4f7f6', [-0.65, 0.99, -0.06], { r: 0.02 }); for (let i = 0; i < 4; i++) met('dur', tube(0.04, 0.14), ['#9fd0c8', '#f4c9d4', '#cfe3ea', '#f6c667'][i], [0.2 + i * 0.16, 0.99, 0]); solide(-1.14, -0.32, 1.14, 0.32); });
    personne('sf2', [8.75, 0, -4.9], PI / 2 - 0.1, { ...SF, haut: '#7fb5ab', pantalon: '#7fb5ab', peau: '#8a5a3c', cheveux: '#1d1613', gants: true }, '');

    // ── Chambres ──
    for (const x of [2.6, 7.4, 12.2]) mur('z', ZC, ZS, x); mur('x', 2.6, 12.2, ZS); sol(2.6, ZC, 12.2, ZS, '#f0dfc4'); plafond(2.6, ZC, 12.2, ZS);
    o.suites.forEach((p, i) => {
      const x = 5 + i * 4.8; neon(x, 3.6, 1.2, 0.4); dans([x + 1.1, 0, ZS - 1.32], [0, PI, 0], () => { lit({ ...p, femme: true, tenue: ['#d9c7e0', '#f0cfc0'][i] }); solide(-0.52, -1.2, 0.52, 1.15); }); dans([x + 1.1, 0, ZS - 0.09], [0, PI, 0], () => bloc(1.4, 0.18, 0.05, C.blanc, [0, 1.42, 0.02], { r: 0.018 }));
      dans([x + 0.05, 0, ZS - 1.2], [0, PI, 0], () => couffin(['#cfe3ea', '#f6dfa8'][i], p.peau)); dans([x - 1.1, 0, ZS], [0, PI, 0], () => fenetre(0, 0.1, 1.4, 1.1)); siege(x - 1.6, ZS - 1.2, PI / 2, C.ciel); solide(x - 1.9, ZS - 1.5, x - 1.3, ZS - 0.9);
      point('l-suite' + i, [x + 1.1, 1.05, ZS - 1.7], () => `Voir Mme ${p.name.split(' ').slice(-1)[0]}`, () => on.lieu('suite' + i), { r: 2.2, si: () => !o.etat().suites[i] });
    });

    // ── Poste de soins ──
    sol(LX, -ZP, FX, ZP, '#efe0dc'); plafond(LX, -ZP, FX, ZP); for (const z of [-1.8, 1.8]) neon(15.2, z, 1.6, 0.4); mur('z', -ZP, ZP, LX, [{ c: 0, w: 2.4, h: 2.45 }]); mur('z', -ZP, ZP, FX); mur('x', LX, FX, -ZP); mur('x', LX, FX, ZP);
    dans([LX - 0.09, 0, 0], [0, -PI / 2, 0], () => image(panneau(['Poste de soins'], PRUNE, '#fff', 512, 90, 50), 1.2, 0.21, [0, 2.62, 0.01]));
    dans([FX - 0.1, 0, 0], [0, -PI / 2, 0], () => {
      for (let i = 0; i < 3; i++) { const x = (i - 1) * 1.55; bloc(1.46, 1.02, 0.05, '#0d1512', [x, 1.85, 0.02], { r: 0.02 }); image(toile('tr' + i, 720, 480), 1.38, 0.92, [x, 1.85, 0.052]); }
      bloc(4.4, 0.05, 0.75, C.bois, [0, 0.76, 0.55], { r: 0.015 }); for (const s of [-2.1, 2.1]) bloc(0.05, 0.74, 0.7, C.blanc, [s, 0.37, 0.55]); solide(-2.2, 0, 2.2, 0.95); bloc(0.42, 0.02, 0.15, C.sombre, [0, 0.795, 0.7], { r: 0.006 }); combine([1.2, 0.785, 0.62], 0); bloc(0.24, 0.012, 0.32, '#fff', [-0.9, 0.79, 0.6]); siege(-1.3, 1.35, PI, C.sombre); solide(-1.55, 1.1, -1.05, 1.6);
      point('l-rcf', [0, 1.45, 0.4], () => (o.etat().reste.rcf ? 'Lire les tracés' : 'Revoir la liste des tracés'), () => on.lieu('rcf'), { r: 2.6 });
    });
    plante(12.95, -ZP + 0.5, 1.1); solide(12.7, -ZP + 0.25, 13.2, -ZP + 0.75); personne('kessler', [15.4, 0, 2.3], -PI / 2 - 0.8, { ...T, haut: '#e9b8c5', blouse: true, pantalon: '#6d3a4c', peau: '#f0c3a2', cheveux: '#c9c3bd', lunettes: true }, '');
    point('l-senior', [15.4, 1.35, 2.3], () => (Object.values(o.etat().reste).some(x => x) ? 'Parler à Dr Kessler' : 'Finir la garde avec Dr Kessler'), () => on.lieu('senior'), { r: 2 });
    passant('promene', [[1.2, 0.75, 3], [11.6, 0.75, 4], [11.6, -0.75], [1.2, -0.75, 3]], { ...SF, peau: '#c98f68', cheveux: '#2a1d18', chignon: true, allure: 1 });
  });
  const L = niveaux.maternite; L.asc = null; L.pts = L.pts.filter(q => !/^parler-/.test(q.id));

  const src = [0, 1, 2].map(i => { const cv = document.createElement('canvas'); cv.width = 720; cv.height = 410; o.rcf(cv, i); return cv; }); let tm = 0;
  function defile(t) { // les tracés avancent, comme sur un vrai moniteur
    const e = o.etat(); for (let i = 0; i < 3; i++) { const { cv, tx } = E['tr' + i], g = cv.getContext('2d'), d = Math.floor((t * 14 + i * 200) % 720); g.fillStyle = '#08120f'; g.fillRect(0, 0, 720, 480); g.drawImage(src[i], 720 - d, 70); g.drawImage(src[i], -d, 70); g.fillStyle = e.rcf[i] ? '#1d2c27' : '#12332a'; g.fillRect(0, 0, 720, 66); g.fillStyle = e.rcf[i] ? '#7d9a90' : '#fff'; g.textAlign = 'left'; g.textBaseline = 'middle'; police(g, 36); g.fillText(`${e.rcf[i] ? '✓ ' : ''}${o.noms[i][0]}`, 22, 34); g.textAlign = 'right'; police(g, 28); g.fillText(o.noms[i][1].replace('Urgences de la maternité', 'Urgences'), 698, 34); tx.needsUpdate = true; }
    const m = E.mon, g = m.cv.getContext('2d'); g.fillStyle = '#08120f'; g.fillRect(0, 0, 512, 320); g.fillStyle = '#66e2a8'; g.textAlign = 'center'; g.textBaseline = 'middle'; police(g, 120); g.fillText(e.ne ? '--' : String(138 + Math.round(5 * Math.sin(t / 3))), 256, 130); police(g, 34); g.fillStyle = '#9cc7b8'; g.fillText(e.ne ? 'Bébé est né' : 'Cœur du bébé', 256, 250); m.tx.needsUpdate = true;
    const c = E.chrono, q = c.cv.getContext('2d'); q.fillStyle = '#101c22'; q.fillRect(0, 0, 256, 160); q.fillStyle = '#ffd27a'; q.textAlign = 'center'; q.textBaseline = 'middle'; police(q, 62); const s = Math.floor(t) % 600; q.fillText(e.bebe ? '--:--' : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, 128, 82); c.tx.needsUpdate = true;
  }
  function maj() { const e = o.etat(); E.sein.visible = e.ne; E.bb0.visible = !e.bebe && !e.rose; E.bb1.visible = !e.bebe && e.rose; }
  return { maj, vit(t) { if (t - tm > 0.12 || t < tm) { tm = t; defile(t); } if (E.bb1.visible) E.bb1.rotation.y = 0.05 * Math.sin(t * 2.4); } };
}
