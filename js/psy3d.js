// La psychiatrie en 3D : le bureau d'entretien, la chambre du service et le box calme des urgences. La personne assise change de posture selon le lien (o.vie.att, écrit par js/psy.js), sans commentaire à l'écran.
import * as THREE from 'three';
import { sweep, loft } from './room3d.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI;
export const entreePsy = l => { const e = { niveau: 'psy', lacet: innerWidth < innerHeight ? 0.04 : 0.15, tangage: -0.23, ...({ entretien: { x: 0.1, z: 1.35 }, chambre: { x: 0.15, z: 1.45 }, box: { x: 0.1, z: 1.35 } }[l] || {}) }; return innerWidth < innerHeight ? { ...e, tangage: -0.4 } : e; };
// Posture : [bras, buste penché, tête baissée, tête tournée, agitation]. Les bras : poses toutes prêtes, une seule visible.
const POSE = { fuite: ['cuisses', 0.1, 0.12, 0.75, 0.2], bas: ['cuisses', 0.17, 0.42, 0, 0.15], triste: ['cuisses', 0.12, 0.2, 0.1, 0.2], croises: ['croises', -0.03, 0.06, 0.3, 0.2], ouvert: ['ouverts', 0.03, 0, 0, 0.35], visage: ['visage', 0.36, 0.42, 0, 0.3], agite: ['gestes', 0.05, -0.03, 0.25, 2.6], gestes: ['gestes', 0.03, -0.04, 0, 1.9], guet: ['croises', 0.06, 0.03, 0.85, 0.5], ecoute: ['cuisses', 0.08, 0, 0.5, 0.4], jambes: ['cuisses', 0.1, 0.08, 0.2, 1], poitrine: ['poitrine', 0.13, 0.1, 0.1, 0.6], tremble: ['cuisses', 0.13, 0.16, 0.15, 0.6], bouche: ['ouverts', 0.04, 0.05, 0.4, 0.7] };

export function batirPsy(k, o, on) {
  const { C, bloc, met, tube, bille, tache, solide, image, point, objet, batir, mur, sol, plafond, neon, dans, panneau, siege, ecran, plante, fenetre, visage, niveaux } = k, vie = o.vie || {}, p = o.qui; let H = null;
  // ───────── La personne ─────────
  function assise(x, z, rot, haut = 0.5) {
    const peau = p.peau, g = new THREE.Group(), manche = (e, c, m) => met('dur', sweep([e, c, c.clone().lerp(m, 0.5), m], [0.06, 0.05, 0.042, 0.032], 10, 18), p.haut, [0, 0, 0]), main = (m, s = [0.85, 0.8, 1.1]) => met('dur', bille(0.04, 12), peau, [m.x, m.y, m.z], { s });
    const jambe = s => { const q = new THREE.Group(); q.add(objet(() => { met('dur', sweep([V(s * 0.085, 0.07, 0), V(s * 0.1, 0.075, 0.25), V(s * 0.1, 0.05, 0.43), V(s * 0.1, -0.15, 0.46), V(s * 0.1, -0.42, 0.44)], [0.095, 0.085, 0.072, 0.06, 0.05], 12, 22), p.pantalon, [0, 0, 0]); bloc(0.095, 0.075, 0.24, '#4a3a30', [s * 0.1, -0.455, 0.49], { r: 0.03 }); })); g.add(q); return q; }, J = [jambe(-1), jambe(1)];
    const buste = new THREE.Group(); buste.add(objet(() => { met('dur', loft([[0, 0.17, 0.125, 0.125], [0.15, 0.162, 0.115, 0.11], [0.3, 0.155, 0.112, 0.098], [0.48, 0.188, 0.12, 0.1], [0.585, 0.165, 0.085, 0.085], [0.635, 0.062, 0.055, 0.055]], 20, 20), p.haut, [0, 0, 0]); met('dur', tube(0.05, 0.12, 0.047), peau, [0, 0.655, 0]); }));
    const E = s => V(s * 0.18, 0.545, 0), bras = {}, pose = (n, fn) => { bras[n] = objet(fn); bras[n].visible = false; buste.add(bras[n]); };
    pose('cuisses', () => { for (const s of [-1, 1]) { const m = V(s * 0.06, 0.17, 0.3); manche(E(s), V(s * 0.24, 0.32, 0.03), m); main(m); } });
    pose('ouverts', () => { for (const s of [-1, 1]) { const m = V(s * 0.15, 0.19, 0.31); manche(E(s), V(s * 0.27, 0.31, 0.02), m); main(m, [1, 0.6, 1.2]); } });
    pose('croises', () => { for (const s of [-1, 1]) { const m = V(-s * 0.1, 0.335 + s * 0.025, 0.17 + s * 0.016); manche(E(s), V(s * 0.25, 0.3, 0.08), m); main(m, [1.1, 0.7, 0.8]); } });
    pose('visage', () => { for (const s of [-1, 1]) { const m = V(s * 0.062, 0.765, 0.165); manche(E(s), V(s * 0.17, 0.42, 0.27), m); main(m, [0.9, 1.5, 0.6]); } });
    pose('poitrine', () => { const a = V(-0.02, 0.44, 0.15), b = V(0.1, 0.17, 0.3); manche(E(-1), V(-0.26, 0.33, 0.1), a); main(a, [1.15, 1, 0.6]); manche(E(1), V(0.24, 0.32, 0.03), b); main(b); });
    const vol = new THREE.Group(), avant = [-1, 1].map(s => { const q = new THREE.Group(); q.position.copy(E(s)); q.add(objet(() => { const m = V(s * 0.03, -0.1, 0.33); manche(V(0, 0, 0), V(s * 0.08, -0.22, 0.09), m); main(m, [0.8, 1.2, 1]); })); vol.add(q); return q; }); bras.gestes = vol; vol.visible = false; buste.add(vol);
    const tete = new THREE.Group(), VIS = {}; for (const b of ['neutre', 'mal', 'doux']) { VIS[b] = visage({ ...p, bouche: b === 'doux' ? '' : b }, peau); VIS[b].visible = false; tete.add(VIS[b]); }
    const bouche = objet(() => met('dur', bille(0.017, 12), '#8c3f3b', [0, 0, 0], { s: [1.1, 0.7, 0.5] })); bouche.position.set(0, 0.066, 0.094); bouche.visible = false; tete.add(bouche); tete.position.y = 0.662; buste.add(tete); g.add(buste); const m0 = k.repere().multiply(k.matr([x, haut, z - 0.02], [0, rot, 0])); g.applyMatrix4(m0); niveaux.psy.g.add(g); solide(x - 0.3, z - 0.3, x + 0.3, z + 0.35);
    H = { g, J, buste, bras, avant, tete, VIS, bouche, y: g.position.y, c: { b: 0.1, t: 0.1, l: 0 } };
  }
  const piece = (l, q, t) => { sol(-l, -q, l, q, t, 1.4); plafond(-l, -q, l, q); mur('x', -l, l, -q); mur('x', -l, l, q); mur('z', -q, q, -l); mur('z', -q, q, l); };
  const porte = (x, titre) => { bloc(1.0, 2.1, 0.05, C.bois2, [x, 1.06, 0.01], { r: 0.01 }); bloc(0.13, 0.03, 0.05, C.metal, [x + 0.38, 1.02, 0.05]); if (titre) image(panneau([titre], C.vert, '#fff', 420, 84, 40), 0.95, 0.19, [x, 2.3, 0.02]); };
  const tableau = (x, y, w, h, c) => { bloc(w, h, 0.025, C.bois, [x, y, 0.01], { r: 0.006 }); bloc(w - 0.06, h - 0.06, 0.006, '#f7f3ea', [x, y, 0.026]); bloc(w * 0.62, h * 0.2, 0.006, c[0], [x, y + h * 0.12, 0.031], { r: 0.002 }); bloc(w * 0.62, h * 0.14, 0.006, c[1], [x, y - h * 0.1, 0.031], { r: 0.002 }); };
  const fauteuil = (x, z, rot, c) => dans([x, 0, z], [0, rot, 0], () => { tache(1.1, 1.1, 0, 0); bloc(0.6, 0.17, 0.6, c, [0, 0.36, 0.03], { r: 0.055 }); bloc(0.6, 0.72, 0.15, c, [0, 0.72, -0.3], { r: 0.06, rot: [-0.12, 0, 0] }); for (const s of [-1, 1]) { bloc(0.09, 0.05, 0.56, C.bois, [s * 0.35, 0.6, 0], { r: 0.02 }); for (const f of [-0.22, 0.24]) met('dur', tube(0.018, 0.6), C.bois, [s * 0.35, 0.3, f]); } });
  const mouchoirs = (x, y, z) => { bloc(0.22, 0.08, 0.12, '#8fb7ae', [x, y + 0.04, z], { r: 0.012 }); bloc(0.07, 0.06, 0.02, '#fff', [x, y + 0.1, z], { rot: [0.2, 0.3, 0.3], r: 0.006 }); };
  const eau = (x, y, z) => { met('dur', tube(0.03, 0.1, 0.026), '#d6ecf2', [x, y + 0.05, z]); met('dur', tube(0.05, 0.2, 0.055), '#c5e2ea', [x + 0.15, y + 0.1, z - 0.04]); };
  const poussette = (x, z) => dans([x, 0, z], [0, -0.5, 0], () => { tache(0.9, 0.9, 0, 0); bloc(0.4, 0.2, 0.66, '#4d6a7f', [0, 0.62, 0], { r: 0.08 }); met('dur', bille(0.24, 20), '#3f5869', [0, 0.72, -0.18], { s: [0.86, 0.9, 0.75] }); bloc(0.34, 0.07, 0.42, '#f0dcc0', [0, 0.73, 0.1], { r: 0.03 }); for (const s of [-1, 1]) { met('dur', sweep([V(s * 0.18, 0.55, 0.25), V(s * 0.19, 0.12, -0.25)], [0.012, 0.012], 8, 8), C.metal, [0, 0, 0]); met('dur', sweep([V(s * 0.18, 0.55, -0.25), V(s * 0.19, 0.12, 0.25)], [0.012, 0.012], 8, 8), C.metal, [0, 0, 0]); for (const f of [-0.27, 0.27]) met('dur', tube(0.1, 0.03, 0.1, 20), C.sombre, [s * 0.2, 0.1, f], { rot: [0, 0, PI / 2] }); } bloc(0.4, 0.03, 0.03, C.sombre, [0, 1.0, 0.42], { r: 0.012 }); for (const s of [-1, 1]) met('dur', sweep([V(s * 0.18, 0.62, 0.3), V(s * 0.18, 1.0, 0.42)], [0.011, 0.011], 8, 8), C.metal, [0, 0, 0]); solide(-0.3, -0.4, 0.3, 0.45); });
  const parler = (x, z) => point('l-patient', [x, 1.1, z], () => `Parler à ${p.nom}`, () => on.lieu('patient'), { r: 2.8 });

  const SCENES = {
    entretien() {
      const L = 2.9, P = 2.4; piece(L, P, '#dcc39c'); neon(0, 0.1, 1.2, 0.34); bloc(2.7, 0.012, 1.9, '#7f9a91', [0, 0.01, -0.1]); bloc(2.45, 0.004, 1.65, '#a9beb2', [0, 0.018, -0.1]);
      fauteuil(0, -0.85, 0.06, '#5f8f86'); assise(0, -0.8, 0.06, 0.5); parler(0, -0.75); if (!o.bebe) { fauteuil(1.15, -0.55, -0.7, '#c98a63'); solide(0.8, -0.9, 1.5, -0.2); }
      dans([-0.85, 0, -0.35], [0, 0.15, 0], () => { met('dur', tube(0.28, 0.03, 0.28, 28), C.bois, [0, 0.46, 0]); met('dur', tube(0.03, 0.45), C.bois2, [0, 0.23, 0]); met('dur', tube(0.17, 0.025), C.bois2, [0, 0.02, 0]); mouchoirs(-0.07, 0.475, 0.08); eau(0.02, 0.475, -0.08); solide(-0.28, -0.28, 0.28, 0.28); point('l-geste', [0, 0.65, 0], () => 'L’eau, les mouchoirs', () => on.lieu('geste'), { r: 2 }); });
      dans([0, 0, -P + 0.09], [0, 0, 0], () => { fenetre(-1.35, 0, 1.7, 1.2); for (const s of [-1, 1]) bloc(0.3, 1.85, 0.05, '#e3cda6', [-1.35 + s * 0.98, 1.6, 0.09], { r: 0.02 }); tableau(0.35, 1.75, 0.7, 0.5, ['#e4a36f', '#5f8f86']); bloc(1.2, 1.7, 0.34, C.bois2, [1.95, 0.86, 0.2], { r: 0.015 }); for (let i = 0; i < 4; i++) { bloc(1.1, 0.35, 0.02, '#6b4f39', [1.95, 0.26 + i * 0.4, 0.365]); for (let j = 0; j < 9 - i; j++) bloc(0.05, 0.22 + (j * 7 % 5) * 0.016, 0.16, ['#b5653f', '#3f7f78', '#e4c35e', '#7d8f98', '#8f7fa0'][(i + j) % 5], [1.48 + j * 0.075, 0.23 + i * 0.4, 0.42], { r: 0.004 }); } solide(1.3, 0, 2.6, 0.6); });
      dans([-L + 0.09, 0, 0.9], [0, PI / 2, 0], () => { porte(0, 'Entretien'); point('l-porte', [0, 1.2, 0.1], () => 'Mettre fin à l’entretien', () => on.lieu('porte'), { r: 1.9 }); });
      dans([2.3, 0, 0.75], [0, -PI / 2, 0], () => { bloc(1.3, 0.05, 0.62, C.bois, [0, 0.74, 0], { r: 0.015 }); for (const s of [-0.6, 0.6]) bloc(0.05, 0.72, 0.56, C.bois2, [s, 0.36, 0]); ecran([0.3, 0.77, -0.1], 0.2, 0.85); bloc(0.24, 0.012, 0.32, '#dfeef0', [-0.3, 0.772, 0.05], { rot: [0, 0.2, 0] }); solide(-0.65, -0.32, 0.65, 0.32); point('l-dossier', [-0.3, 0.95, 0.05], () => 'Relire le courrier', () => on.lieu('dossier'), { r: 2 }); });
      plante(-2.4, -1.85, 1.05); if (o.bebe) poussette(0.95, -0.7); k.fond('#cfe3ea');
    },
    chambre() {
      const L = 2.8, P = 2.4; piece(L, P, '#d6c4a4'); neon(0, 0.3, 1.2, 0.34);
      dans([0, 0, -1.0], [0, 0, 0], () => { tache(2.6, 1.6, 0, 0); bloc(2.1, 0.22, 0.92, C.bois, [0, 0.2, 0], { r: 0.03 }); bloc(2.06, 0.17, 0.9, '#f4f1ea', [0, 0.4, 0], { r: 0.05 }); bloc(1.45, 0.035, 0.94, '#7fa39b', [0.28, 0.485, 0], { r: 0.015 }); bloc(0.42, 0.11, 0.6, '#ffffff', [-0.78, 0.53, 0], { r: 0.045 }); bloc(0.05, 0.75, 0.94, C.bois2, [-1.07, 0.5, 0], { r: 0.02 }); solide(-1.1, -0.48, 1.1, 0.48); });
      assise(0.1, -0.72, 0.05, 0.53); parler(0.1, -0.65);
      dans([0, 0, -P + 0.09], [0, 0, 0], () => { fenetre(0.2, 0, 1.8, 1.2); tableau(-1.5, 1.75, 0.55, 0.42, ['#e4c35e', '#7fa8b8']); });
      dans([-1.5, 0, -1.55], [0, 0, 0], () => { bloc(0.44, 0.52, 0.4, C.bois, [0, 0.27, 0], { r: 0.02 }); bloc(0.4, 0.2, 0.012, C.bois2, [0, 0.36, 0.205], { r: 0.006 }); bloc(0.16, 0.035, 0.22, '#b5653f', [0.05, 0.55, 0.03], { rot: [0, 0.3, 0], r: 0.004 }); });
      dans([1.95, 0, -0.55], [0, -0.5, 0], () => { met('dur', tube(0.25, 0.03, 0.25, 24), C.bois, [0, 0.6, 0]); met('dur', tube(0.03, 0.58), C.bois2, [0, 0.3, 0]); met('dur', tube(0.16, 0.025), C.bois2, [0, 0.02, 0]); eau(-0.05, 0.615, 0.05); mouchoirs(0.02, 0.615, -0.12); solide(-0.25, -0.25, 0.25, 0.25); point('l-geste', [0, 0.8, 0], () => 'L’eau, les mouchoirs', () => on.lieu('geste'), { r: 2 }); });
      siege(-1.35, 0.15, 0.7, '#c98a63'); solide(-1.65, -0.15, -1.05, 0.45);
      dans([L - 0.09, 0, 0.8], [0, -PI / 2, 0], () => { bloc(1.0, 1.95, 0.4, C.bois, [0, 0.98, 0.22], { r: 0.015 }); for (const s of [-0.25, 0.25]) { bloc(0.47, 1.85, 0.014, '#e8d3ae', [s, 0.98, 0.425], { r: 0.006 }); met('dur', bille(0.016, 10), C.metal, [s * 0.2, 1.0, 0.445]); } solide(-0.5, 0, 0.5, 0.45); });
      dans([-L + 0.09, 0, 1.2], [0, PI / 2, 0], () => { porte(0, ''); point('l-porte', [0, 1.2, 0.1], () => 'Mettre fin à l’entretien', () => on.lieu('porte'), { r: 1.9 }); }); dans([0, 0, P - 0.09], [0, PI, 0], () => { bloc(0.24, 0.32, 0.03, '#dfeef0', [-1.1, 1.4, 0.02], { r: 0.006 }); point('l-dossier', [-1.1, 1.4, 0.05], () => 'Relire le courrier', () => on.lieu('dossier'), { r: 2 }); }); k.fond('#cfe3ea');
    },
    box() {
      const L = 2.7, P = 2.3; piece(L, P, '#cfd8d3'); neon(-0.2, 0.2, 1.2, 0.34);
      siege(0, -0.8, 0.05, '#4f8f8a'); assise(0, -0.78, 0.05, 0.5); parler(0, -0.7); siege(0.85, -0.85, -0.3, '#4f8f8a'); solide(0.55, -1.15, 1.15, -0.55);
      dans([-1.75, 0, -0.9], [0, 0, 0], () => { tache(1.2, 2.3, 0, 0); bloc(0.7, 0.14, 1.85, '#f4f7f7', [0, 0.62, 0], { r: 0.05 }); bloc(0.62, 0.3, 1.6, '#dfe6e8', [0, 0.38, 0], { r: 0.04 }); bloc(0.5, 0.09, 0.36, '#ffffff', [0, 0.73, -0.68], { r: 0.04 }); bloc(0.72, 0.04, 0.9, '#8fbfb8', [0, 0.7, 0.35], { r: 0.015 }); for (const s of [-1, 1]) for (const f of [-0.75, 0.75]) { met('dur', bille(0.055, 12), C.sombre, [s * 0.24, 0.06, f]); met('dur', tube(0.02, 0.22), C.metal, [s * 0.24, 0.19, f]); } solide(-0.4, -0.95, 0.4, 0.95); });
      dans([0, 0, -P + 0.09], [0, 0, 0], () => { image(panneau(['Box calme'], C.vert, '#fff', 420, 84, 44), 0.95, 0.19, [0.1, 2.3, 0]); tableau(0.1, 1.65, 0.6, 0.44, ['#7fa8b8', '#e4a36f']); bloc(1.1, 0.86, 0.45, C.blanc, [1.8, 0.43, 0.25], { r: 0.02 }); bloc(1.14, 0.04, 0.5, C.bois, [1.8, 0.88, 0.26]); for (const s of [-0.27, 0.27]) bloc(0.5, 0.74, 0.014, '#e9f0ef', [1.8 + s, 0.43, 0.485], { r: 0.008 }); eau(1.5, 0.9, 0.3); mouchoirs(1.95, 0.9, 0.3); solide(1.2, 0, 2.4, 0.52); point('l-geste', [1.75, 1.1, 0.4], () => 'L’eau, les mouchoirs', () => on.lieu('geste'), { r: 2.4 }); });
      dans([L - 0.09, 0, 0.4], [0, -PI / 2, 0], () => { bloc(0.9, 0.05, 0.42, C.bois, [0, 0.95, 0.22], { r: 0.012 }); ecran([0.15, 0.975, 0.18], 0.1, 0.8); bloc(0.22, 0.012, 0.3, '#fff', [-0.25, 0.982, 0.24], { rot: [0, 0.2, 0] }); point('l-dossier', [-0.2, 1.15, 0.25], () => 'Relire le courrier', () => on.lieu('dossier'), { r: 2 }); solide(-0.45, 0, 0.45, 0.45); });
      dans([-L + 0.09, 0, 1.1], [0, PI / 2, 0], () => { porte(0, ''); point('l-porte', [0, 1.2, 0.1], () => 'Mettre fin à l’entretien', () => on.lieu('porte'), { r: 1.9 }); }); k.fond('#dfe8ea');
    },
  };
  batir('psy', SCENES[o.lieu] || SCENES.entretien);
  // ───────── Le corps parle ─────────
  let t0 = 0, vu = '';
  function vit(t) {
    if (!H) return; const dt = Math.min(0.1, Math.max(0, t - t0)), att = POSE[vie.att] ? vie.att : 'bas', [bras, b, h, l, a] = POSE[att], q = 1 - Math.exp(-dt * 2.2), c = H.c, dit = vie.parle && performance.now() - vie.parle < 2600; t0 = t;
    if (vu !== att) { vu = att; for (const n in H.bras) H.bras[n].visible = n === bras; const m = ['ouvert', 'gestes', 'agite'].includes(att) ? 'doux' : ['triste', 'visage', 'bas'].includes(att) ? 'mal' : 'neutre'; for (const n in H.VIS) H.VIS[n].visible = n === m; }
    // Un regard qui revient vers toi par moments, sauf quand il fuit
    const retour = Math.max(0, Math.sin(t * 0.42 + 1)) ** 3, guet = att === 'guet' || att === 'ecoute' ? Math.sin(t * 0.5) > -0.2 ? 1 : 0.1 : 1; c.b += (b - c.b) * q; c.t += (h - (dit ? 0.08 : 0) - h * 0.4 * retour - c.t) * q; c.l += (l * guet * (1 - 0.6 * retour) - c.l) * q;
    H.buste.rotation.x = c.b + Math.sin(t * (att === 'poitrine' ? 3.4 : 1.5)) * (att === 'poitrine' ? 0.014 : 0.006) + (att === 'visage' ? Math.sin(t * 5) * 0.006 : 0); H.buste.rotation.z = att === 'agite' ? Math.sin(t * 1.7) * 0.05 : 0;
    H.tete.rotation.set(c.t - c.b * 0.35, c.l + Math.sin(t * 0.7) * 0.03 * (1 + a), 0);
    if (bras === 'gestes') H.avant.forEach((g, i) => { g.rotation.x = -0.25 + Math.sin(t * (1.5 + a * 0.55) + i * 1.9) * 0.24; g.rotation.y = Math.sin(t * (1.1 + a * 0.4) + i) * 0.2; });
    const tr = att === 'tremble' ? Math.sin(t * 46) * 0.0035 : 0; H.bras.cuisses.position.set(tr, Math.abs(tr) * 0.7, 0);
    H.J.forEach((j, i) => { j.position.y = att === 'jambes' || att === 'agite' ? Math.max(0, Math.sin(t * 11 + i * PI)) * 0.022 : 0; j.rotation.y = att === 'jambes' ? Math.sin(t * 1.3 + i) * 0.06 : 0; });
    H.bouche.visible = att === 'bouche' || dit; if (H.bouche.visible) { const m = att === 'bouche' ? Math.abs(Math.sin(t * 3.1) + Math.sin(t * 5.3) * 0.5) : Math.abs(Math.sin(t * 9)); H.bouche.scale.set(1, 0.35 + m * 0.6, 1); H.bouche.position.x = att === 'bouche' ? Math.sin(t * 2.3) * 0.008 : 0; }
  }
  vit(0.001); return { maj() {}, vit };
}
