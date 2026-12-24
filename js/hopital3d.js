// L'hôpital en 3D : hall, ascenseur, étage du service en cours (médecine interne, cardiologie, pneumologie, neurologie ou pédiatrie), visités à la première personne. Tout est modélisé ici, sans fichier 3D.
// window.Hopital3D.mount(conteneur, opts) → { maj, aller, dispose, pose }
// Repère : x = le long du couloir (ascenseur en 0), z négatif = côté nord, lacet 0 = regarder vers -z.
import * as THREE from 'three';
import { RoomEnvironment } from '../vendor/three/jsm/environments/RoomEnvironment.js';
import { mergeGeometries } from '../vendor/three/jsm/utils/BufferGeometryUtils.js';
import { roundBox, sweep, loft, canvasTex } from './room3d.js';
import { batirUrgences, ENTREE as ENTREE_URG } from './urgences3d.js';
import { batirBloc, ENTREE_BLOC } from './bloc3d.js';
import { batirImagerie, ENTREE_IMG } from './imagerie3d.js';
import { batirDechoc, ENTREE_DZ } from './dechoc3d.js';
import { batirRea, ENTREE_REA } from './rea3d.js';
import { batirAtelier, ENTREE_ATELIER } from './atelier3d.js';
import { batirMains, ENTREE_MAINS } from './mains3d.js';
import { batirCabinet, entreeCab } from './cabinet3d.js';
import { batirPsy, entreePsy } from './psy3d.js';
import { batirSamu, entreeSamu, NUIT_SM } from './samu3d.js';
import { batirMaternite, ENTREE_MAT } from './maternite3d.js';
import { batirNuit, ENTREE_NUIT } from './nuit3d.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const C = { haut: '#fbf0dc', bas: '#ddb987', trait: '#fffaf0', bois: '#c79a62', bois2: '#dcb585', blanc: '#fbf7ef', vert: '#2f6f64', corail: '#d9694a', metal: '#bdc3c0', sombre: '#33302c', ciel: '#8fbcae' };
const DZ = 1.6, PROF = 4.6, LARG = 5, H = 2.9, RAYON = 0.27, YEUX = 1.62;
// Chambres, dans l'ordre du plan : [abscisse de départ, côté]
const PLACES = [[4, 'n'], [9, 'n'], [14, 'n'], [9, 's'], [14, 's'], [19, 's']];

// Fait reculer un point hors des obstacles [x0, z0, x1, z1] (et du bord, pour glisser le long des murs)
function repousse(p, murs, r = RAYON) {
  for (let n = 0; n < 3; n++) {
    let touche = false;
    for (const m of murs) {
      const cx = clamp(p.x, m[0], m[2]), cz = clamp(p.z, m[1], m[3]), dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
      if (d2 >= r * r - 1e-9) continue;
      touche = true;
      if (d2 > 1e-10) { const d = Math.sqrt(d2); p.x = cx + dx / d * r; p.z = cz + dz / d * r; }
      else { const e = [p.x - m[0], m[2] - p.x, p.z - m[1], m[3] - p.z], i = e.indexOf(Math.min(...e)); if (i === 0) p.x = m[0] - r; else if (i === 1) p.x = m[2] + r; else if (i === 2) p.z = m[1] - r; else p.z = m[3] + r; }
    }
    if (!touche) break;
  }
  return p;
}
// Où se tenir pour être auprès du lit de la chambre i (raccourci du plan)
function placeLit(i) { const [x0, c] = PLACES[i]; return c === 'n' ? { niveau: 'etage', x: x0 + 1.75, z: -DZ - 2.7, lacet: -0.95, tangage: -0.24 } : { niveau: 'etage', x: x0 + LARG - 1.75, z: DZ + 2.7, lacet: PI - 0.95, tangage: -0.24 }; }
const DEPART = { niveau: 'hall', x: 0, z: 4.4, lacet: 0, tangage: 0 };
const ARRIVEE = { hall: { x: -1.6, z: -4.6, lacet: PI, tangage: 0 }, etage: { x: 1.2, z: 0, lacet: -PI / 2, tangage: 0 } };

function supported() { return !!(window.Room3D && window.Room3D.supported()); }

function mount(boite, opts = {}) {
  if (!supported()) return null;
  const svc = opts.service || { id: 'interne', nom: 'Médecine interne', etage: '3', etages: [], equipe: {} }, cardio = svc.id === 'cardio', pneumo = svc.id === 'pneumo', neuro = svc.id === 'neuro', pedia = svc.id === 'pedia', nomDe = (q, d) => ((svc.equipe || {})[q] || {}).nom || d;
  const TON = cardio ? '#1f4f86' : pneumo ? '#4b3684' : neuro ? '#8a4313' : pedia ? '#8d2a55' : '#17695f', TEINTES = { ...C }; if (svc.id === 'interne') Object.assign(C, { bas: '#a9c5b2' }); if (cardio) Object.assign(C, { haut: '#f9efdf', bas: '#a9c4d4', vert: '#2f6fa3', ciel: '#bcd3df' }); if (pneumo) Object.assign(C, { haut: '#faf0e2', bas: '#c5b6d6', vert: '#6a4fa0', ciel: '#d6cae4' }); if (neuro) Object.assign(C, { haut: '#fcefdb', bas: '#e6b98c', vert: '#b8611f', ciel: '#f2d2ae' }); if (pedia) Object.assign(C, { haut: '#fff5de', bas: '#f5d384', vert: '#c23a6e', ciel: '#f7bfcf' }); // chaque étage a sa couleur ; le hall garde celle de l'hôpital
  if (opts.imagerie) Object.assign(C, { haut: '#f8f0e3', bas: '#b4bdd3', vert: '#566a9e', ciel: '#cbd3e2' });
  if (opts.bloc) Object.assign(C, { haut: '#f6f1e5', bas: '#a3c8c5', vert: '#3c8288', ciel: '#c2dcd7' });
  if (opts.nuit) Object.assign(C, { haut: '#a9b4c9', bas: '#66779a', vert: '#4a5f8a', ciel: '#8fa3c4', trait: '#7f8dab' });
  if (opts.maternite) Object.assign(C, { haut: '#fdf1e6', bas: '#ecc2bb', vert: '#b95f78', ciel: '#f6ddd6' });
  if (opts.rea) Object.assign(C, { haut: '#f9f1e2', bas: '#b3ccba', vert: '#2f6f64', ciel: '#cbddcf' });
  if (opts.psy) Object.assign(C, { haut: '#f3ebdf', bas: '#cfc0a2', vert: '#4d7f76', ciel: '#d5e3df' });
  if (opts.cabinet) Object.assign(C, { haut: '#f6eddf', bas: '#d9c3a0', vert: '#3f7f78', ciel: '#d5e3df' });
  if (opts.mains) Object.assign(C, { haut: '#f9f1e1', bas: '#bdd1b4', vert: '#35705a', ciel: '#cfdfc8' });
  if (opts.atelier) Object.assign(C, { haut: '#f6f1e6', bas: '#d9c8a6', vert: '#2f6f73', ciel: '#c9dfe0' });
  if (opts.dechoc) Object.assign(C, { haut: '#fbf2e3', bas: '#dcc3a0', vert: '#b9362d', ciel: '#d6dfd6' });
  if (opts.garde) Object.assign(C, { haut: '#fbf1e0', bas: '#d6bc97', vert: '#b9362d', ciel: '#cfdcd6' });
  const on = opts.on || {}, muets = opts.muets || new Set(), sons = opts.sons || null; let gens = opts.patients || [];
  let rendu; try { rendu = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); } catch { return null; }
  const petit = Math.min(innerWidth, innerHeight) < 700, tactile = matchMedia('(pointer: coarse)').matches, calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let nettete = Math.min(devicePixelRatio || 1, petit ? 1.5 : 1.75);
  rendu.setPixelRatio(nettete);  rendu.toneMappingExposure = 1.02; // de jour, un rendu qui garde les couleurs chaudes au lieu de les griser
  const dom = rendu.domElement; dom.style.touchAction = 'none'; dom.className = 'h3d-toile'; boite.appendChild(dom);
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#cfe8ee');
  const pm = new THREE.PMREMGenerator(rendu); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.45;
  const sombre = opts.nuit || opts.samu && NUIT_SM.includes(opts.samu.lieu); rendu.toneMapping = sombre ? THREE.ACESFilmicToneMapping : THREE.NeutralToneMapping; scene.add(sombre ? new THREE.HemisphereLight('#93a9dd', '#3b4668', 0.95) : new THREE.HemisphereLight('#fff5e4', '#ffe9c8', 1.7));
  const l1 = new THREE.DirectionalLight('#fff0d6', sombre ? 0.5 : 1.15); l1.position.set(0.5, 1, 0.75); const l2 = new THREE.DirectionalLight(sombre ? '#d6ecff' : '#fff0dc', sombre ? 0.25 : 0.55); l2.position.set(-0.8, 0.5, -0.6); scene.add(l1, l2);
  const cam = new THREE.PerspectiveCamera(62, 1, 0.06, 60); cam.rotation.order = 'YXZ';

  // ───────── Assemblage : tout ce qui ne bouge pas est fondu en un seul objet par étage ─────────
  const dur = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72 }), lueur = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  const verre = new THREE.MeshStandardMaterial({ color: '#d8f1f7', roughness: 0.08, transparent: true, opacity: 0.22, depthWrite: false });
  const halo = canvasTex(64, 64, (g, w) => { const d = g.createRadialGradient(32, 32, 4, 32, 32, 32); d.addColorStop(0, 'rgba(0,0,0,.55)'); d.addColorStop(0.6, 'rgba(0,0,0,.28)'); d.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = d; g.fillRect(0, 0, w, w); });
  const ombre = new THREE.MeshBasicMaterial({ map: halo, transparent: true, depthWrite: false, color: '#1d3a38', opacity: 0.55 });
  let N = null, M = new THREE.Matrix4(), lots = null;
  const niveaux = {};
  const nouveauLot = () => ({ dur: [], lueur: [], verre: [], ombre: [] });
  const matr = (p, rot = [0, 0, 0], s = [1, 1, 1]) => new THREE.Matrix4().compose(V(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), V(...s));
  const dans = (p, rot, fn) => { const avant = M; M = avant.clone().multiply(matr(p, rot)); fn(); M = avant; };
  const met = (lot, geo, couleur, p, o = {}) => {
    const g = geo.index ? geo : geo.setIndex([...Array(geo.attributes.position.count).keys()]), n = g.attributes.position.count, k = new THREE.Color(couleur), col = new Float32Array(n * 3), y = g.attributes.position;
    for (let i = 0; i < n; i++) { const f = o.pied ? (y.getY(i) < 0 ? 0.78 : 1) : 1; col.set([k.r * f, k.g * f, k.b * f], i * 3); } // pied assombri : fausse ombre au bas des murs
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); if (lot !== 'ombre') g.deleteAttribute('uv');
    g.applyMatrix4(matr(p, o.rot, o.s)).applyMatrix4(M); lots[lot].push(g);
  };
  const boiteG = (w, h, d) => new THREE.BoxGeometry(w, h, d), rond = (w, h, d, r = 0.02) => roundBox(w, h, d, r, 2), tube = (r, h, r2 = r, n = 14) => new THREE.CylinderGeometry(r2, r, h, n), bille = (r, n = 16) => new THREE.SphereGeometry(r, n, Math.round(n * 0.7));
  const bloc = (w, h, d, c, p, o = {}) => met(o.lot || 'dur', o.r ? rond(w, h, d, o.r) : boiteG(w, h, d), c, p, o);
  const tache = (w, d, x, z) => met('ombre', new THREE.PlaneGeometry(w, d), '#fff', [x, 0.012, z], { rot: [-PI / 2, 0, 0] });
  const solide = (x0, z0, x1, z1) => { const a = V(x0, 0, z0).applyMatrix4(M), b = V(x1, 0, z1).applyMatrix4(M); N.murs.push([Math.min(a.x, b.x), Math.min(a.z, b.z), Math.max(a.x, b.x), Math.max(a.z, b.z)]); };
  const image = (tex, w, h, p, rot = [0, 0, 0], brut = true) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), brut ? new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }) : new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 })); m.applyMatrix4(M.clone().multiply(matr(p, rot))); N.g.add(m); return m; };
  // Un point avec lequel on peut agir : apparaît en bas de l'écran quand on le regarde de près
  const point = (id, p, nom, fn, o = {}) => { const q = V(...p).applyMatrix4(M); N.pts.push({ id, x: q.x, y: q.y, z: q.z, nom, fn, r: o.r || 1.9, ...o }); };
  const fonds = (l, g) => { for (const [nom, m, ordre] of [['dur', dur, 0], ['lueur', lueur, 0], ['ombre', ombre, 1], ['verre', verre, 3]]) if (l[nom].length) { const x = new THREE.Mesh(mergeGeometries(l[nom]), m); x.renderOrder = ordre; g.add(x); l[nom].forEach(q => q.dispose()); } };
  const objet = fn => { const avant = [M, lots], g = new THREE.Group(); M = new THREE.Matrix4(); lots = nouveauLot(); fn(); fonds(lots, g); [M, lots] = avant; return g; };
  const batir = (nom, fn) => { N = niveaux[nom] = { g: new THREE.Group(), murs: [], pts: [], portes: [], asc: null, gens: [], passants: [], lampes: {}, plaques: {}, lits: {} }; lots = nouveauLot(); M = new THREE.Matrix4(); fn(); fonds(lots, N.g); N.g.visible = false; scene.add(N.g); };

  // Mur le long de x ('x') ou de z ('z'), avec ses passages {c centre, w largeur, h hauteur, plein: collision malgré le trou}
  const RAINURE = '#' + new THREE.Color(C.bas).multiplyScalar(0.72).getHexString(); // lames du soubassement
  function mur(axe, a0, a1, c, trous = [], ht = H) {
    const pan = (u0, u1, y0, y1, col, ep, o) => { if (u1 - u0 < 0.01) return; const L = u1 - u0, m = (u0 + u1) / 2; bloc(axe === 'x' ? L : ep, y1 - y0, axe === 'x' ? ep : L, col, axe === 'x' ? [m, (y0 + y1) / 2, c] : [c, (y0 + y1) / 2, m], o); };
    const plein = (u0, u1) => { pan(u0, u1, 0, 1.1, C.bas, 0.16, { pied: true }); for (let u = Math.ceil(u0 / 0.4 + 0.2) * 0.4; u < u1 - 0.06; u += 0.4) pan(u - 0.009, u + 0.009, 0.11, 1.07, RAINURE, 0.166); pan(u0, u1, 1.1, ht, C.haut, 0.16); pan(u0, u1, 1.07, 1.13, C.trait, 0.19); pan(u0, u1, 0, 0.11, C.trait, 0.19); if (u1 - u0 > 0.01) axe === 'x' ? solide(u0, c - 0.08, u1, c + 0.08) : solide(c - 0.08, u0, c + 0.08, u1); };
    let u = a0;
    for (const t of trous.slice().sort((x, y) => x.c - y.c)) {
      const g = t.c - t.w / 2, d = t.c + t.w / 2, h = t.h || 2.1; plein(u, g); pan(g, d, h, ht, C.haut, 0.16);
      if (t.cadre !== false) { pan(g - 0.05, g + 0.02, 0, h + 0.05, C.trait, 0.21); pan(d - 0.02, d + 0.05, 0, h + 0.05, C.trait, 0.21); pan(g - 0.05, d + 0.05, h, h + 0.06, C.trait, 0.215); }
      if (t.plein) axe === 'x' ? solide(g, c - 0.08, d, c + 0.08) : solide(c - 0.08, g, c + 0.08, d);
      u = d;
    }
    plein(u, a1);
  }
  const carreaux = canvasTex(256, 256, (g, w) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, w); g.fillStyle = '#f1ece2'; g.fillRect(0, 0, w / 2, w / 2); g.fillRect(w / 2, w / 2, w / 2, w / 2); }); carreaux.wrapS = carreaux.wrapT = THREE.RepeatWrapping; carreaux.anisotropy = 8;
  // Parquet : lames décalées, pour les pièces où l'on s'assoit ; carrelage ailleurs. De jour, les sols pâles tirent vers le miel.
  const lames = canvasTex(512, 512, (g, w) => { for (let r = 0; r < 8; r++) for (let q = -1; q < 3; q++) { const x = q * 256 + (r * 97) % 256; g.fillStyle = ['#ffffff', '#f3e9da', '#f9f2e6', '#eee2cf'][(r * 5 + q * 3 + 8) % 4]; g.fillRect(x, r * 64, 256, 64); g.fillStyle = 'rgba(96,62,28,.28)'; g.fillRect(x, r * 64, 2, 64); g.fillRect(x, r * 64, 256, 2); } }); lames.wrapS = lames.wrapT = THREE.RepeatWrapping; lames.anisotropy = 8;
  function sol(x0, z0, x1, z1, couleur, pas = 1.2) {
    const k = new THREE.Color(couleur), s = k.getHexString(), rv = parseInt(s.slice(0, 2), 16), bl = parseInt(s.slice(4), 16), bois = !sombre && rv - bl > 24; if (!sombre && rv > 175) k.lerp(new THREE.Color(bois ? '#e6c593' : '#f1dfc0'), bois ? 0.45 : 0.6); if (bois) pas = 1.7;
    const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0), uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, uv.getX(i) * (x1 - x0) / pas, uv.getY(i) * (z1 - z0) / pas);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: bois ? lames : carreaux, color: k, roughness: bois ? 0.62 : 0.5 })); m.applyMatrix4(M.clone().multiply(matr([(x0 + x1) / 2, 0, (z0 + z1) / 2], [-PI / 2, 0, 0]))); N.g.add(m);
  }
  const plafond = (x0, z0, x1, z1, h = H) => met(sombre ? 'dur' : 'lueur', new THREE.PlaneGeometry(x1 - x0, z1 - z0), sombre ? '#f3f7f5' : '#f1e6d0', [(x0 + x1) / 2, h, (z0 + z1) / 2], { rot: [PI / 2, 0, 0] });
  const neon = (x, z, w = 1.2, d = 0.34, h = H) => { bloc(w + 0.08, 0.05, d + 0.08, C.trait, [x, h - 0.02, z]); bloc(w, 0.02, d, '#fff8e6', [x, h - 0.05, z], { lot: 'lueur' }); };
  const texte = (w, h, fn) => canvasTex(w, h, fn);
  const police = (g, t, poids = 700) => { g.font = `${poids} ${t}px system-ui, -apple-system, sans-serif`; };
  const panneau = (lignes, fond = C.vert, encre = '#fff', w = 512, h = 128, t = 60) => texte(w, h, (g) => { g.fillStyle = fond; g.fillRect(0, 0, w, h); g.fillStyle = encre; g.textAlign = 'center'; g.textBaseline = 'middle'; lignes.forEach((l, i) => { police(g, t); while (g.measureText(l).width > w - 30) police(g, --t); g.fillText(l, w / 2, h / 2 + (i - (lignes.length - 1) / 2) * t * 1.2); }); });
  const soir = !!opts.samu && ['cuisine', 'chambre'].includes(opts.samu.lieu), ville = canvasTex(1024, 384, (g, w, h) => {
    const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, soir ? '#0d1730' : '#7cc7f2'); s.addColorStop(0.7, soir ? '#1c2a4c' : '#d8f0f7'); s.addColorStop(1, soir ? '#33406a' : '#ffe9c7'); g.fillStyle = s; g.fillRect(0, 0, w, h);
    g.fillStyle = soir ? '#1f2d50' : '#fff'; for (const [x, y, r] of [[90, 80, 24], [120, 72, 32], [155, 84, 22], [560, 110, 20], [590, 100, 30], [625, 112, 20], [860, 70, 22], [890, 62, 30]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    for (let i = 0; i < 15; i++) { const x = i * 72 + 6, t = 170 + (i * 47 % 80), b = 48 + (i * 13 % 18); g.fillStyle = soir ? (i % 3 ? '#16203c' : '#1d294a') : i % 3 ? '#9db8c9' : '#b3c9d6'; g.fillRect(x, t, b, h - t); g.fillStyle = '#ffe9a8'; for (let k = 0; k < 10; k++) if ((k * 7 + i) % 3) g.fillRect(x + 8 + (k % 2) * 20, t + 14 + Math.floor(k / 2) * 26, 10, 12); }
    g.fillStyle = soir ? '#14263a' : '#5aa86f'; for (let x = 0; x < w; x += 46) { g.beginPath(); g.arc(x, h - 6, 40 + (x * 13 % 17), 0, 7); g.fill(); }
  });
  const fenetre = (x, z, w = 1.5, h = 1.15, y = 1.75) => { image(ville, w, h, [x, y, z]); for (const [a, b, i, j] of [[w + 0.12, 0.07, 0, h / 2], [w + 0.12, 0.07, 0, -h / 2], [0.07, h + 0.1, -w / 2, 0], [0.07, h + 0.1, w / 2, 0], [0.04, h, 0, 0]]) bloc(a, b, 0.07, C.blanc, [x + i, y + j, z + 0.01]); bloc(w + 0.2, 0.04, 0.16, C.bois, [x, y - h / 2 - 0.05, z + 0.07]); };
  const plante = (x, z, t = 1) => { tache(0.7 * t, 0.7 * t, x, z); met('dur', tube(0.13 * t, 0.32 * t, 0.17 * t), C.corail, [x, 0.16 * t, z]); for (let i = 0; i < 11; i++) { const a = i * 2.4, h = (0.55 + (i % 4) * 0.13) * t, e = (0.2 + (i % 3) * 0.06) * t; met('dur', sweep([V(0, 0.3 * t, 0), V(Math.cos(a) * e * 0.35, 0.3 * t + h * 0.6, Math.sin(a) * e * 0.35), V(Math.cos(a) * e, 0.3 * t + h, Math.sin(a) * e)], [0.012 * t, 0.04 * t, 0.004], 6, 6), i % 2 ? '#3f9b62' : '#5bb877', [x, 0, z], { s: [1, 1, 1] }); } solide(x - 0.16 * t, z - 0.16 * t, x + 0.16 * t, z + 0.16 * t); };
  const siege = (x, z, rot, c = C.corail) => dans([x, 0, z], [0, rot, 0], () => { tache(0.8, 0.8, 0, 0); bloc(0.52, 0.09, 0.5, c, [0, 0.45, 0], { r: 0.035 }); bloc(0.52, 0.5, 0.08, c, [0, 0.75, -0.24], { r: 0.035, rot: [-0.12, 0, 0] }); for (const a of [-0.2, 0.2]) for (const b of [-0.18, 0.18]) met('dur', tube(0.018, 0.42), C.metal, [a, 0.21, b]); });
  const ecran = (p, rot, t = 1) => dans(p, [0, rot, 0], () => { bloc(0.52 * t, 0.33 * t, 0.03, C.sombre, [0, 0.27 * t, 0], { r: 0.012 }); bloc(0.06, 0.1, 0.03, C.metal, [0, 0.06, -0.01]); bloc(0.2, 0.015, 0.14, C.metal, [0, 0.008, 0]); image(posteEcran, 0.48 * t, 0.29 * t, [0, 0.27 * t, 0.017]); });
  const posteEcran = canvasTex(256, 154, (g, w, h) => { g.fillStyle = '#eef6f5'; g.fillRect(0, 0, w, h); g.fillStyle = C.vert; g.fillRect(0, 0, w, 22); for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? '#c9dedb' : '#dbeae8'; g.fillRect(12, 34 + i * 23, 150 - i * 12, 14); g.fillStyle = i === 1 ? C.corail : '#8cc9bf'; g.fillRect(190, 34 + i * 23, 50, 14); } });

  // Porte battante qui s'ouvre quand on approche, vers l'intérieur de la pièce
  const porte = (x, couleur = C.bois2, hublot = true) => {
    const g = new THREE.Group(), v = objet(() => { bloc(1.02, 2.06, 0.05, couleur, [0.51, 1.04, 0], { r: 0.012 }); for (const s of [-1, 1]) { bloc(0.96, 0.22, 0.008, C.metal, [0.51, 0.18, s * 0.027]); bloc(0.13, 0.03, 0.03, C.metal, [0.9, 1.02, s * 0.06], { r: 0.01 }); if (hublot) { bloc(0.2, 0.62, 0.01, C.blanc, [0.74, 1.52, s * 0.026]); bloc(0.14, 0.56, 0.01, '#bfe3ea', [0.74, 1.52, s * 0.031]); } } });
    v.position.set(x - 0.51, 0, 0); g.add(v); g.applyMatrix4(M); N.g.add(g); const q = V(x, 0, 0).applyMatrix4(M); N.portes.push({ v, x: q.x, z: q.z, a: 0 });
  };
  // Plaque au mur et petit drapeau perpendiculaire, lisible depuis le bout du couloir
  const drapeau = (x, t, c = C.vert) => { const tx = panneau([t], c, '#fff', 256, 128, 80); for (const s of [-1, 1]) image(tx, 0.44, 0.22, [x + s * 0.022, 2.42, 0.36], [0, s * PI / 2, 0]); bloc(0.04, 0.25, 0.47, C.trait, [x, 2.42, 0.355]); };
  const bientot = (x, t, sous) => { image(panneau([t, sous].filter(Boolean), '#eef4f3', C.sombre, 512, 200, 58), 0.72, 0.28, [x, 1.55, 0.092]); };

  // Ascenseur : façade tournée vers +z local
  const ascenseur = (x, y0, principal) => dans([x, 0, 0], [0, 0, 0], () => {
    for (const s of [-1, 1]) bloc(0.12, 2.24, 0.24, C.metal, [s * 0.68, 1.12, 0]); bloc(1.48, 0.14, 0.24, C.metal, [0, 2.24, 0]);
    bloc(1.3, 2.2, 0.04, '#e8dcc6', [0, 1.1, -0.42]); bloc(1.3, 0.02, 0.4, '#8b9a9e', [0, 0.01, -0.25]); bloc(1.0, 0.02, 0.25, '#fff4d8', [0, 2.15, -0.25], { lot: 'lueur' }); for (const s of [-1, 1]) bloc(0.04, 2.2, 0.4, '#dccfb7', [s * 0.62, 1.1, -0.25]);
    image(panneau([y0], C.sombre, '#ffb35c', 128, 64, 46), 0.26, 0.13, [0, 2.24, 0.125]);
    const g = new THREE.Group(), p = [-1, 1].map(s => { const v = objet(() => { bloc(0.62, 2.16, 0.04, '#d2dcdf', [0, 1.09, 0]); bloc(0.02, 2.1, 0.045, '#93a3a8', [-s * 0.3, 1.09, 0]); }); v.position.set(s * 0.31, 0, -0.02); v.userData.s = s; g.add(v); return v; }); g.applyMatrix4(M); N.g.add(g);
    bloc(0.13, 0.26, 0.03, C.blanc, [0.95, 1.2, 0.09], { r: 0.01 }); met('lueur', tube(0.026, 0.012), '#ffb35c', [0.95, 1.24, 0.108], { rot: [PI / 2, 0, 0] });
    if (principal) { const q = V(0, 0, 0).applyMatrix4(M); N.asc = { p, a: 0, but: 0, x: q.x, z: q.z }; }
    point('ascenseur', [0, 1.2, 0.1], () => 'Prendre l’ascenseur', () => on.ascenseur && on.ascenseur(niveau), { r: 2.2 });
  });

  // ───────── Lit et patient (modèle simple ; l'examen se fait dans la chambre détaillée) ─────────
  // Taille d'un enfant : le corps rétrécit plus que la tête
  const mesure = a => (a == null || a >= 15 ? [1, 1] : a < 1 ? [0.44, 0.68] : [0.42 + 0.036 * a, 0.78 + 0.013 * a]);
  const reduit = (k, piv, fn) => { const avant = M; M = avant.clone().multiply(matr(piv, [0, 0, 0], [k, k, k])).multiply(matr(piv.map(v => -v))); fn(); M = avant; };
  function dormeur(p) {
    const [kc, kt] = mesure(p.age);
    reduit(kc, [0, 0.09, -0.47], () => {
      met('dur', new THREE.CapsuleGeometry(0.165, 0.3, 6, 16), p.tenue, [0, 0.13, -0.2], { rot: [PI / 2, 0, 0], s: [1.15, 1, 0.78] });
      met('dur', tube(0.05, 0.12), p.peau, [0, 0.17, -0.47], { rot: [PI / 2, 0, 0] });
      for (const s of [-1, 1]) met('dur', sweep([V(s * 0.19, 0.17, -0.38), V(s * 0.29, 0.12, -0.12), V(s * 0.25, 0.13, 0.14), V(s * 0.17, 0.2, 0.3)], [0.05, 0.043, 0.035, 0.034], 10, 12), p.peau, [0, 0, 0]);
    });
    reduit(kt, [0, 0.13, -0.5], () => {
      dans([0, 0.245, -0.62], [-0.25, 0, 0], () => { // visage tourné vers le plafond, un peu relevé
        met('dur', bille(0.108, 22), p.peau, [0, 0, 0], { s: [0.92, 1, 1.12] });
        if (p.cheveux) { met('dur', bille(0.116, 20), p.cheveux, [0, -0.026, -0.03], { s: [0.98, 0.98, 1.1] }); if (p.femme) for (const s of [-1, 1]) met('dur', bille(0.055, 12), p.cheveux, [s * 0.095, -0.05, 0.04], { s: [0.7, 0.8, 1.7] }); }
        for (const s of [-1, 1]) { if (p.dort) bloc(0.026, 0.006, 0.004, '#5a4036', [s * 0.036, 0.104, 0]); else met('dur', bille(0.012, 10), '#2a2a2e', [s * 0.036, 0.1, 0]); met('dur', bille(0.02, 10), p.peau, [s * 0.1, 0.01, 0.005]); bloc(0.03, 0.006, 0.007, p.cheveux || '#8c8378', [s * 0.036, 0.1, -0.026]); }
        met('dur', bille(0.017, 10), p.peau, [0, 0.108, 0.026], { s: [0.9, 1, 1.2] }); bloc(0.036, 0.006, 0.008, '#a8564e', [0, 0.099, 0.062]);
      });
    });
  }
  // Lit de bébé à barreaux
  function berceau(p) {
    const y = 0.72; bloc(0.72, 0.06, 1.24, C.blanc, [0, y - 0.1, 0], { r: 0.02 }); bloc(0.64, 0.1, 1.14, '#ffffff', [0, y - 0.02, 0], { r: 0.04 }); tache(1.2, 1.8, 0, 0);
    for (const x of [-0.35, 0.35]) for (const z of [-0.6, 0.6]) { met('dur', tube(0.02, 1.16), C.blanc, [x, 0.66, z]); met('dur', tube(0.05, 0.035), C.sombre, [x, 0.05, z], { rot: [0, 0, PI / 2] }); }
    for (const x of [-0.35, 0.35]) { bloc(0.03, 0.03, 1.2, C.vert, [x, 1.2, 0], { r: 0.012 }); for (let i = 0; i < 11; i++) met('dur', tube(0.008, 0.52, 0.008, 8), C.blanc, [x, 0.94, -0.5 + i * 0.1]); }
    for (const z of [-0.6, 0.6]) bloc(0.7, 0.5, 0.025, z < 0 ? C.ciel : C.bas, [0, 0.95, z], { r: 0.02 });
    if (p) dans([0, y + 0.01, 0.16], [0.12, 0, 0], () => { bloc(0.6, 0.03, 0.4, '#eaf6ff', [0, 0.02, -0.5], { r: 0.012 }); dormeur(p); });
    bloc(p ? 0.46 : 0.6, p ? 0.1 : 0.03, p ? 0.5 : 0.66, C.ciel, [0, y + (p ? 0.08 : 0.04), p ? 0.18 : 0.2], { r: p ? 0.045 : 0.012 });
  }
  function lit(p) {
    bloc(0.95, 0.09, 2.1, '#e9f1ef', [0, 0.48, 0], { r: 0.03 }); bloc(0.9, 0.13, 1.25, '#ffffff', [0, 0.6, 0.42], { r: 0.045 });
    for (const x of [-0.4, 0.4]) for (const z of [-0.85, 0.85]) { met('dur', tube(0.024, 0.36), C.metal, [x, 0.27, z]); met('dur', tube(0.06, 0.04), C.sombre, [x, 0.06, z], { rot: [0, 0, PI / 2] }); }
    bloc(0.97, 0.42, 0.05, C.vert, [0, 0.72, 1.08], { r: 0.022 }); bloc(0.97, 0.6, 0.05, C.vert, [0, 0.78, -1.08], { r: 0.022 });
    for (const s of [-1, 1]) for (const y of [0.74, 0.84]) met('dur', tube(0.012, 0.7), C.metal, [s * 0.49, y, 0.35], { rot: [PI / 2, 0, 0] });
    bloc(0.24, 0.32, 0.02, C.bois, [0.2, 0.76, 1.115], { r: 0.008 }); bloc(0.2, 0.26, 0.01, '#ffffff', [0.2, 0.75, 1.128]);
    tache(1.5, 2.7, 0, 0);
    dans([0, 0.58, -0.16], [p ? 0.52 : 0.03, 0, 0], () => {
      bloc(0.9, 0.12, 0.88, '#ffffff', [0, 0, -0.42], { r: 0.045 }); bloc(0.6, 0.12, 0.34, '#eaf6ff', [0, 0.1, -0.68], { r: 0.055 });
      if (!p) return;
      dormeur(p);
    });
    const kc = p ? mesure(p.age)[0] : 1; if (kc < 1) { const z = -0.57 + 0.37 * kc; bloc(0.9, 0.06, 1.24, C.ciel, [0, 0.69, 0.4], { r: 0.028 }); bloc(0.8 * kc + 0.12, 0.17 * kc + 0.03, 1.15 * kc, C.ciel, [0, 0.72, z + 0.6 * kc], { r: 0.06 }); bloc(0.8 * kc + 0.14, 0.16 * kc + 0.03, 0.14, '#ffffff', [0, 0.735, z + 0.02], { r: 0.05 }); }
    else { bloc(p ? 0.8 : 0.9, p ? 0.2 : 0.06, 1.2, C.ciel, [0, p ? 0.74 : 0.69, 0.42], { r: p ? 0.09 : 0.028 }); bloc(p ? 0.82 : 0.91, p ? 0.17 : 0.05, 0.22, '#ffffff', [0, p ? 0.775 : 0.71, -0.1], { r: p ? 0.07 : 0.02 }); }
  }
  function chambre(i) {
    const c = gens[i] || {}, k = c.k;
    sol(0, -PROF, LARG, 0, '#f0dfc4'); plafond(0, -PROF, LARG, 0); neon(2.5, -2.2, 1.2, 0.5);
    porte(1.2); drapeau(2.0, String(c.ch || ''));
    // Plaque : numéro, nom et état
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
    image(tx, 0.72, 0.36, [2.3, 1.55, 0.092]); bloc(0.78, 0.42, 0.02, C.vert, [2.3, 1.55, 0.077]); N.plaques[k] = { cv, tx };
    const lm = new THREE.Mesh(tube(0.07, 0.05), new THREE.MeshBasicMaterial({ toneMapped: false })); lm.applyMatrix4(M.clone().multiply(matr([1.2, 2.36, 0.11], [PI / 2, 0, 0]))); N.g.add(lm); N.lampes[k] = lm;
    // Isolement respiratoire, une fois prescrit : affiche sur le mur et chariot de masques devant la chambre
    if (pneumo) { const m = M, g = objet(() => { bloc(0.5, 0.8, 0.3, '#f4d35e', [2.3, 0.45, 0.24], { r: 0.02 }); for (let q = 0; q < 3; q++) bloc(0.44, 0.02, 0.01, C.sombre, [2.3, 0.25 + q * 0.22, 0.395]); bloc(0.24, 0.13, 0.16, C.blanc, [2.22, 0.92, 0.24], { r: 0.01 }); }); g.applyMatrix4(m); const f = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.34), new THREE.MeshBasicMaterial({ map: panneau(['Isolement AIR', 'Masque FFP2', 'Porte fermée'], '#f4d35e', '#24363b', 512, 348, 62), toneMapped: false })); f.position.set(2.3, 1.98, 0.095); g.add(f); N.g.add(g); (N.isoles = N.isoles || {})[k] = g; g.visible = false; }
    // Test de déglutition demandé aujourd'hui : panneau « à jeun » à côté de la porte
    if (neuro) { const g = objet(() => bloc(0.54, 0.38, 0.01, C.blanc, [2.3, 1.98, 0.08])); g.applyMatrix4(M); const f = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.34), new THREE.MeshBasicMaterial({ map: panneau(['À JEUN', 'Rien par la bouche', 'avant le test'], '#c8372d', '#ffffff', 512, 348, 58), toneMapped: false })); f.position.set(2.3, 1.98, 0.095); g.add(f); N.g.add(g); (N.isoles = N.isoles || {})[k] = g; g.visible = false; }
    // Lit : la tête contre le mur du fond ; deux versions, occupé ou vide
    dans([3.35, 0, -PROF + 1.25], [0, 0, 0], () => { const m = M; const deux = [true, false].map(plein => { const g = objet(() => (c.age < 1 ? berceau : lit)(plein ? c : null)); g.applyMatrix4(m); N.g.add(g); return g; }); N.lits[k] = deux; solide(-0.5, -1.15, 0.5, 1.12);
      point('lit-' + k, [-0.4, 1.0, -0.5], () => { const x = gens.find(q => q.k === k); return x.la ? (x.ferme ? 'Ouvrir le dossier' : `Examiner ${x.nom}`) : 'Lit vide : lire le dossier'; }, () => on.lit && on.lit(k), { r: 2.0 });
      point('dossier-' + k, [0.2, 0.8, 1.15], () => 'Dossier et prescriptions', () => on.dossier && on.dossier(k), { r: 1.9 });
    });
    // Tête de lit, scope, chevet, fauteuil, fenêtre, rideau
    dans([0, 0, -PROF + 0.08], [0, 0, 0], () => {
      bloc(1.5, 0.18, 0.05, C.blanc, [3.35, 1.42, 0.03], { r: 0.018 }); ['#2fbf71', '#f2b441', '#3d8bfd'].forEach((q, j) => met('dur', tube(0.028, 0.03), q, [2.9 + j * 0.13, 1.42, 0.065], { rot: [PI / 2, 0, 0] })); bloc(0.6, 0.05, 0.09, '#fff3d6', [3.6, 1.6, 0.05], { lot: 'lueur' });
      fenetre(1.25, 0.02); for (const s of [-1, 1]) bloc(0.22, 1.5, 0.06, '#ffb59f', [1.25 + s * 0.88, 1.7, 0.08], { r: 0.025 }); met('dur', tube(0.012, 2.2), C.bois, [1.25, 2.47, 0.09], { rot: [0, 0, PI / 2] });
      bloc(0.44, 0.66, 0.4, C.bois, [2.5, 0.36, 0.3], { r: 0.02 }); bloc(0.38, 0.24, 0.02, C.bois2, [2.5, 0.5, 0.5]); bloc(0.38, 0.24, 0.02, C.bois2, [2.5, 0.22, 0.5]); met('dur', tube(0.03, 0.1, 0.036), '#bfe6ff', [2.6, 0.74, 0.3]); solide(2.27, 0.08, 2.73, 0.52); tache(0.8, 0.8, 2.5, 0.3);
      met('dur', tube(0.018, 1.2), C.metal, [4.25, 0.62, 0.35]); met('dur', tube(0.2, 0.05, 0.16), C.sombre, [4.25, 0.03, 0.35]); solide(4.05, 0.15, 4.45, 0.55);
      point('scope-' + k, [4.25, 1.38, 0.42], () => (muets.has(k) ? 'Remettre le son du scope' : 'Couper le son du scope'), () => { if (!muets.delete(k)) muets.add(k); }, { r: 1.75, si: () => gens.find(q => q.k === k).la });
      dans([4.25, 1.38, 0.37], [0, -0.45, 0], () => { bloc(0.56, 0.4, 0.08, C.blanc, [0, 0, 0], { r: 0.03 }); image(scope, 0.5, 0.34, [0, 0, 0.042]); });
    });
    siege(1.0, -3.6, 0.9); solide(0.72, -3.9, 1.28, -3.32);
  }
  const scope = canvasTex(256, 176, (g, w, h) => { g.fillStyle = '#0d1a1d'; g.fillRect(0, 0, w, h); for (const [y, c, p] of [[48, '#4fe39a', [0, 0, -4, 0, -26, 14, 0, -6, 0, 0]], [98, '#5ec8ff', [0, -14, -18, -8, -6, 0, 0, 0]], [146, '#ffd75e', [0, -6, -14, -16, -10, -3, 0, 0]]]) { g.strokeStyle = c; g.lineWidth = 3; g.beginPath(); for (let x = 6, i = 0; x < 250; x += 8, i++) g[i ? 'lineTo' : 'moveTo'](x, y + p[i % p.length]); g.stroke(); } });

  // ───────── Collègues : un corps debout qui respire, une tête qui suit du regard ─────────
  const visage = (o, peau) => objet(() => {
    met('dur', bille(0.106, 24), peau, [0, 0.12, 0.004], { s: [0.92, 1.16, 1.02] }); met('dur', bille(0.112, 22), o.coiffe || o.cheveux, [0, 0.15, -0.024], { s: [0.99, 1.06, 1.0] }); met('dur', bille(0.1, 20), o.coiffe || o.cheveux, [0.012, 0.212, 0.038], { s: [0.86, 0.3, 0.72], rot: [0.42, 0, -0.1] });
    if (o.chignon) met('dur', bille(0.05, 14), o.cheveux, [0, 0.215, -0.115]); if (o.longs) for (const s of [-1, 1]) met('dur', sweep([V(s * 0.085, 0.2, -0.02), V(s * 0.108, 0.09, -0.02), V(s * 0.095, -0.02, -0.02)], [0.04, 0.036, 0.018], 10, 8), o.cheveux, [0, 0, 0]);
    for (const s of [-1, 1]) { met('dur', bille(0.0165, 12), '#ffffff', [s * 0.037, 0.132, 0.093], { s: [1.15, 0.85, 0.6] }); met('dur', bille(0.0095, 10), '#2c2320', [s * 0.036, 0.132, 0.1015], { s: [1, 1, 0.6] }); bloc(0.034, 0.0065, 0.008, o.sourcils || o.cheveux, [s * 0.038, 0.162, 0.102], { rot: [0, s * 0.3, -s * 0.02] }); if (!o.longs) met('dur', bille(0.02, 10), peau, [s * 0.098, 0.115, 0], { s: [0.5, 1.2, 0.9] }); }
    if (o.bouche === 'neutre') bloc(0.034, 0.0055, 0.007, '#9c4a44', [0, 0.066, 0.1], { rot: [0.2, 0, 0], r: 0.0025 }); else met('dur', new THREE.TorusGeometry(0.026, 0.0034, 6, 16, PI * 0.62), '#9c4a44', [0, o.bouche === 'mal' ? 0.044 : 0.09, o.bouche === 'mal' ? 0.096 : 0.1035], { rot: [0.2, 0, PI * (o.bouche === 'mal' ? 0.19 : 1.19)] });
    met('dur', bille(0.0155, 12), peau, [0, 0.103, 0.111], { s: [0.95, 1.1, 1.1] });
    if (o.coiffe) { met('dur', bille(0.121, 22), o.coiffe, [0, 0.172, -0.022], { s: [1, 0.92, 1.04] }); met('dur', new THREE.TorusGeometry(0.108, 0.012, 8, 26), o.coiffe, [0, 0.182, 0.004], { rot: [PI / 2 - 0.12, 0, 0] }); }
    if (o.masque) { met('dur', bille(0.075, 18), '#a9d3e2', [0, 0.078, 0.05], { s: [1.08, 0.82, 0.98] }); for (const s of [-1, 1]) bloc(0.006, 0.006, 0.1, '#e8f3f6', [s * 0.09, 0.1, 0.03], { rot: [0.1, 0, 0] }); }
    if (o.lunettes) { for (const s of [-1, 1]) met('dur', new THREE.TorusGeometry(0.025, 0.0032, 6, 20), C.sombre, [s * 0.037, 0.131, 0.108]); bloc(0.022, 0.004, 0.004, C.sombre, [0, 0.134, 0.111]); }
    });
  function personne(id, p, rot, o, nom) {
    const g = new THREE.Group(), peau = o.peau || '#e3b08c', bouche = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 8), new THREE.MeshStandardMaterial({ color: '#9c4a44', roughness: 0.7 }));
    const corps = objet(() => {
      for (const s of [-1, 1]) {
        met('dur', sweep([V(s * 0.085, 0.88, 0), V(s * 0.095, 0.48, 0.012), V(s * 0.095, 0.08, 0)], [0.09, 0.072, 0.06], 12, 10), o.pantalon, [0, 0, 0]); bloc(0.1, 0.075, 0.25, o.chaussures || '#f4f6f5', [s * 0.097, 0.04, 0.045], { r: 0.03 });
        const e = V(s * 0.185, 1.345, 0), c = V(s * 0.25, 1.1, -0.015), m = o.tient ? V(s * 0.1, 1.03, 0.235) : V(s * 0.225, 0.86, 0.06);
        met('dur', sweep([e, c.clone().lerp(e, 0.45), c], [0.062, 0.054, 0.047], 10, 8), o.blouse ? o.casaque || '#fbfcfc' : o.haut, [0, 0, 0]); met('dur', sweep([c, c.clone().lerp(m, 0.5), m], o.blouse ? [0.047, 0.043, 0.04] : [0.036, 0.031, 0.025], 10, 8), o.blouse ? o.casaque || '#fbfcfc' : peau, [0, 0, 0]); met('dur', bille(0.04, 12), o.gants || peau, [m.x, m.y - (o.tient ? 0 : 0.035), m.z + 0.012], { s: [0.75, 1.15, 0.9] });
      }
      met('dur', loft([[0.80, 0.165, 0.115, 0.115], [0.95, 0.158, 0.105, 0.105], [1.1, 0.152, 0.11, 0.095], [1.28, 0.188, 0.12, 0.1], [1.385, 0.165, 0.085, 0.085], [1.435, 0.062, 0.055, 0.055]], 24, 24), o.haut, [0, 0, 0]);
      if (o.blouse) { met('dur', loft([[0.5, 0.215, 0.15, 0.145], [0.85, 0.19, 0.135, 0.13], [1.1, 0.17, 0.127, 0.112], [1.28, 0.203, 0.133, 0.115], [1.385, 0.178, 0.095, 0.096], [1.425, 0.09, 0.05, 0.066]], 24, 26), o.casaque || '#fbfcfc', [0, 0, 0]); if (!o.casaque) bloc(0.012, 0.72, 0.012, '#cfd8da', [0, 0.9, 0.137]); if (!o.casaque) for (const s of [-1, 1]) bloc(0.1, 0.09, 0.012, '#eef2f2', [s * 0.1, 0.83, 0.128], { rot: [0, s * 0.35, 0], r: 0.005 }); }
      else bloc(0.075, 0.07, 0.012, '#ffffff', [-0.08, 1.17, 0.108], { rot: [0.08, -0.25, 0], r: 0.004 });
      bloc(0.05, 0.07, 0.01, o.badge || C.corail, [0.085, 1.2, o.blouse ? 0.133 : 0.112], { rot: [0.05, 0.25, 0], r: 0.004 }); bloc(0.036, 0.024, 0.004, '#fff', [0.086, 1.205, o.blouse ? 0.1395 : 0.1185], { rot: [0.05, 0.25, 0] });
      if (o.steto) { met('dur', sweep([V(0.09, 1.2, 0.137), V(0.085, 1.38, 0.09), V(0.03, 1.445, -0.06), V(-0.03, 1.445, -0.06), V(-0.085, 1.38, 0.09), V(-0.07, 1.14, 0.142)], [0.009, 0.009, 0.009, 0.009, 0.009, 0.009], 8, 30), C.sombre, [0, 0, 0]); met('dur', tube(0.024, 0.012), C.metal, [-0.07, 1.125, 0.146], { rot: [PI / 2, 0, 0] }); }
      if (o.tient) { bloc(0.27, 0.35, 0.02, C.vert, [0, 1.1, 0.262], { rot: [-0.5, 0, 0], r: 0.006 }); bloc(0.24, 0.31, 0.006, '#ffffff', [0, 1.107, 0.249], { rot: [-0.5, 0, 0] }); }
      met('dur', tube(0.05, 0.12, 0.047), peau, [0, 1.455, 0]); tache(0.75, 0.6, 0, 0.02);
    });
    const tete = visage(o, peau);
    bouche.position.set(0, 0.064, 0.0935); bouche.scale.set(1.2, 0.28, 0.45); tete.add(bouche); tete.position.y = 1.462; const buste = new THREE.Group(); buste.add(corps, tete); g.add(buste); g.applyMatrix4(M.clone().multiply(matr(p, [0, rot, 0]))); N.g.add(g);
    const q = V(...p).applyMatrix4(M), f = V(0, 0, 1).transformDirection(g.matrixWorld.copy(g.matrix)); N.gens.push({ id, tete, bouche, buste, x: q.x, z: q.z, cap: Math.atan2(f.x, f.z), ph: N.gens.length * 1.7 });
    N.murs.push([q.x - 0.2, q.z - 0.2, q.x + 0.2, q.z + 0.2]); N.pts.push({ id: 'parler-' + id, x: q.x, y: 1.3, z: q.z, nom: () => `Parler à ${nom}`, fn: () => on.parler && on.parler(id), r: o.loin || 2.5 });
  }
  // Passant : bras et jambes articulés, qui suit un trajet [x, z, pause en secondes, 'asc' = disparaît dans l'ascenseur]
  function passant(id, trajet, o, depart = 0) {
    const peau = o.peau || '#e3b08c', g = new THREE.Group(), tete = visage(o, peau), piv = (y, x, fn, parent = g) => { const q = new THREE.Group(); q.position.set(x, y, 0); q.add(objet(fn)); parent.add(q); return q; };
    g.add(objet(() => {
      met('dur', loft([[0.8, 0.165, 0.115, 0.115], [0.95, 0.158, 0.105, 0.105], [1.1, 0.152, 0.11, 0.095], [1.28, 0.188, 0.12, 0.1], [1.385, 0.165, 0.085, 0.085], [1.435, 0.062, 0.055, 0.055]], 20, 18), o.haut, [0, 0, 0]);
      if (o.blouse) met('dur', loft([[0.56, 0.205, 0.145, 0.14], [0.85, 0.19, 0.135, 0.13], [1.1, 0.17, 0.127, 0.112], [1.28, 0.203, 0.133, 0.115], [1.385, 0.178, 0.095, 0.096], [1.425, 0.09, 0.05, 0.066]], 20, 18), '#fbfcfc', [0, 0, 0]);
      if (o.badge) bloc(0.05, 0.07, 0.01, o.badge, [0.085, 1.2, o.blouse ? 0.133 : 0.112], { rot: [0.05, 0.25, 0], r: 0.004 }); met('dur', tube(0.05, 0.12, 0.047), peau, [0, 1.455, 0]); tache(0.75, 0.6, 0, 0.02);
      if (o.fauteuil) dans([0, 0, 0.78], [0, 0, 0], () => { // fauteuil roulant poussé devant soi
        for (const s of [-1, 1]) { met('dur', new THREE.TorusGeometry(0.27, 0.018, 8, 26), C.sombre, [s * 0.27, 0.29, -0.08], { rot: [0, PI / 2, 0] }); for (let i = 0; i < 4; i++) bloc(0.008, 0.5, 0.008, C.metal, [s * 0.27, 0.29, -0.08], { rot: [i * PI / 4, 0, 0] }); met('dur', bille(0.055, 12), C.sombre, [s * 0.2, 0.055, 0.34]); met('dur', sweep([V(s * 0.23, 1.0, -0.42), V(s * 0.23, 0.93, -0.28), V(s * 0.23, 0.5, -0.24)], [0.014, 0.014, 0.014], 8, 8), C.metal, [0, 0, 0]); bloc(0.04, 0.03, 0.4, C.sombre, [s * 0.25, 0.68, -0.02], { r: 0.01 }); met('dur', sweep([V(s * 0.17, 0.46, 0.2), V(s * 0.17, 0.25, 0.4), V(s * 0.14, 0.12, 0.46)], [0.013, 0.013, 0.013], 8, 8), C.metal, [0, 0, 0]); bloc(0.12, 0.015, 0.14, C.sombre, [s * 0.11, 0.11, 0.48], { r: 0.005 }); }
        bloc(0.44, 0.05, 0.44, C.vert, [0, 0.47, 0], { r: 0.02 }); bloc(0.44, 0.46, 0.04, C.vert, [0, 0.72, -0.23], { r: 0.018 }); tache(0.9, 1.1, 0, 0);
      });
    }));
    tete.position.y = 1.462; g.add(tete);
    const jambes = [-1, 1].map(s => { const h = piv(0.88, s * 0.085, () => met('dur', sweep([V(0, 0.02, 0), V(0, -0.2, 0.004), V(0, -0.41, 0)], [0.09, 0.08, 0.068], 12, 8), o.pantalon, [0, 0, 0])), b = piv(-0.41, 0, () => { met('dur', sweep([V(0, 0.01, 0), V(0, -0.2, -0.006), V(0, -0.4, 0)], [0.067, 0.062, 0.052], 12, 8), o.pantalon, [0, 0, 0]); bloc(0.095, 0.075, 0.25, o.chaussures || '#f4f6f5', [0, -0.43, 0.045], { r: 0.03 }); }, h); return { h, b }; });
    const bras = [-1, 1].map(s => { const h = piv(1.345, s * 0.2, () => met('dur', sweep([V(-s * 0.012, 0, 0), V(s * 0.025, -0.13, 0), V(s * 0.04, -0.27, 0)], [0.062, 0.054, 0.046], 10, 8), o.blouse || o.manches ? (o.blouse ? '#fbfcfc' : o.haut) : o.haut, [0, 0, 0])), b = piv(-0.26, s * 0.038, () => { met('dur', sweep([V(0, 0, 0), V(0, -0.12, 0.004), V(-s * 0.008, -0.24, 0.01)], o.blouse || o.manches ? [0.046, 0.042, 0.037] : [0.037, 0.032, 0.026], 10, 8), o.blouse ? '#fbfcfc' : o.manches ? o.haut : peau, [0, 0, 0]); met('dur', bille(0.04, 12), peau, [-s * 0.008, -0.275, 0.014], { s: [0.75, 1.15, 0.9] }); }, h); return { h, b }; });
    if (o.taille) g.scale.setScalar(o.taille); N.g.add(g); const d = trajet[depart % trajet.length];
    N.passants.push({ civil: !o.badge && !o.blouse, id, g, tete, jambes, bras, trajet, i: (depart + 1) % trajet.length, x: d[0], z: d[1], cap: 0, v: 0, allure: o.allure || 1.05, attente: depart * 0.7, pas: 0, fauteuil: !!o.fauteuil, cache: false, bloque: 0 });
  }
  const combine = (p, rot = 0) => dans(p, [0, rot, 0], () => { bloc(0.2, 0.05, 0.22, C.sombre, [0, 0.03, 0], { r: 0.015, rot: [0.12, 0, 0] }); bloc(0.055, 0.045, 0.22, '#33494f', [-0.065, 0.075, 0], { r: 0.018, rot: [0.12, 0, 0] }); for (let i = 0; i < 9; i++) bloc(0.018, 0.01, 0.018, '#e9f1ef', [0.02 + (i % 3) * 0.027, 0.065 - Math.floor(i / 3) * 0.003, -0.03 + Math.floor(i / 3) * 0.028]); });

  // Pédiatrie : fresques d'animaux entre les portes (dessins originaux)
  const ANIMAUX = [['#bfe3f5', '#f2a14a', 'renard'], ['#d9f0c4', '#8a6bbd', 'chouette'], ['#ffd9c2', '#7fa6c9', 'elephant'], ['#e3d9f7', '#f3c33c', 'girafe'], ['#c9f0e6', '#e67a92', 'lapin']];
  const fresque = i => { const [ciel, col, nom] = ANIMAUX[i % 5]; return canvasTex(512, 256, (g, w, h) => {
    const o = (x, y, a, b, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fill(); }, H2 = 256;
    g.fillStyle = ciel; g.fillRect(0, 0, 512, H2); o(430, 52, 30, 30, '#ffe27a'); for (const [x, y] of [[90, 50], [330, 70]]) { o(x, y, 34, 15, '#fff'); o(x + 24, y - 9, 24, 16, '#fff'); } o(110, 270, 230, 70, '#8fcf8a'); o(400, 280, 260, 80, '#74bd78');
    const yeux = (x, y, e, r) => { for (const s of [-1, 1]) { o(x + s * e, y, r, r, '#24363b'); o(x + s * e + 2, y - 2, r * 0.35, r * 0.35, '#fff'); } };
    if (nom === 'elephant') { o(256, 180, 74, 48, col); for (const s of [-1, 1]) o(190 + s * 40, 130, 26, 34, '#a9c6de'); o(190, 134, 38, 36, col); g.strokeStyle = col; g.lineWidth = 16; g.lineCap = 'round'; g.beginPath(); g.moveTo(180, 160); g.quadraticCurveTo(160, 205, 136, 178); g.stroke(); for (const x of [212, 300]) { g.fillStyle = col; g.fillRect(x - 12, 200, 24, 40); } yeux(190, 128, 13, 5); }
    else if (nom === 'girafe') { o(270, 200, 50, 28, col); g.fillStyle = col; g.fillRect(222, 82, 22, 120); for (const x of [238, 300]) g.fillRect(x - 7, 210, 14, 36); o(220, 76, 32, 21, col); for (const s of [-1, 1]) { g.fillRect(226 + s * 9, 42, 5, 20); o(228 + s * 9, 41, 6, 6, '#8a5a2c'); } for (const [x, y] of [[233, 112], [232, 146], [256, 192], [286, 204], [276, 188]]) o(x, y, 7, 7, '#c98a26'); yeux(218, 72, 10, 4); }
    else { o(256, 206, 48, 44, col); if (nom === 'renard') { for (const s of [-1, 1]) { g.fillStyle = col; g.beginPath(); g.moveTo(256 + s * 14, 98); g.lineTo(256 + s * 46, 62); g.lineTo(256 + s * 50, 118); g.fill(); } o(326, 212, 38, 16, col); o(354, 208, 13, 11, '#fff'); } if (nom === 'lapin') for (const s of [-1, 1]) { o(256 + s * 20, 68, 13, 44, col); o(256 + s * 20, 70, 6, 32, '#ffd3dc'); } if (nom === 'chouette') for (const s of [-1, 1]) o(256 + s * 46, 200, 13, 34, '#6d4fa3');
      o(256, 132, 52, 44, col); o(256, 214, 27, 28, '#fff3e2'); if (nom === 'chouette') { for (const s of [-1, 1]) o(256 + s * 20, 128, 20, 20, '#fff'); g.fillStyle = '#f2a93c'; g.beginPath(); g.moveTo(248, 142); g.lineTo(264, 142); g.lineTo(256, 158); g.fill(); } else { o(256, 150, 24, 18, '#fff3e2'); o(256, 142, 6, 5, '#24363b'); } yeux(256, 127, 20, 7); }
  }); };
  // Mode garde : seulement les urgences (js/urgences3d.js)
  const kit = opts.garde || opts.bloc || opts.imagerie || opts.dechoc || opts.maternite || opts.nuit || opts.samu || opts.rea || opts.atelier || opts.mains || opts.cabinet || opts.psy ? { fond: c => { scene.background = new THREE.Color(c); }, C, H, bloc, met, tube, bille, rond, tache, solide, image, point, objet, batir, mur, sol, plafond, neon, dans, texte, police, panneau, fenetre, plante, siege, ecran, combine, drapeau, lit, visage, personne, passant, scope, fresque, niveaux, petit, matr, dormeur, sous: (m, fn) => dans(m[0], m[1], fn), repere: () => M.clone() } : null;
  // Un lieu bâti à part (urgences, bloc) remplace le hall et l'étage
  const urg = opts.garde ? batirUrgences(kit, gens, on, opts.garde.type === 'pedia') : opts.bloc ? batirBloc(kit, opts.bloc, on) : opts.imagerie ? batirImagerie(kit, opts.imagerie, on) : opts.dechoc ? batirDechoc(kit, opts.dechoc, on) : opts.maternite ? batirMaternite(kit, opts.maternite, on) : opts.nuit ? batirNuit(kit, opts.nuit, on) : opts.samu ? batirSamu(kit, opts.samu, on) : opts.rea ? batirRea(kit, opts.rea, on) : opts.atelier ? batirAtelier(kit, opts.atelier, on) : opts.mains ? batirMains(kit, opts.mains, on) : opts.cabinet ? batirCabinet(kit, opts.cabinet, on) : opts.psy ? batirPsy(kit, opts.psy, on) : null, LIEU = opts.bloc ? 'bloc' : opts.imagerie ? 'imagerie' : opts.dechoc ? 'dechoc' : opts.maternite ? 'maternite' : opts.nuit ? 'nuit' : opts.samu ? 'samu' : opts.rea ? 'rea' : opts.atelier ? 'atelier' : opts.mains ? 'mains' : opts.cabinet ? 'cabinet' : opts.psy ? 'psy' : 'urgences', ENTREE = opts.bloc ? ENTREE_BLOC : opts.imagerie ? ENTREE_IMG : opts.dechoc ? ENTREE_DZ : opts.maternite ? ENTREE_MAT : opts.nuit ? ENTREE_NUIT : opts.samu ? entreeSamu(opts.samu.lieu) : opts.rea ? ENTREE_REA : opts.atelier ? ENTREE_ATELIER : opts.mains ? ENTREE_MAINS : opts.cabinet ? entreeCab(opts.cabinet.lieu) : opts.psy ? entreePsy(opts.psy.lieu) : ENTREE_URG;
  if (!urg) {
  // ───────── Étage du service ─────────
  const FIN = 29;
  batir('etage', () => {
    const p = PLACES.map(([x, c]) => ({ c: c === 'n' ? x + 1.2 : x + LARG - 1.2, w: 1.04, cote: c }));
    sol(0, -DZ, FIN, DZ, '#e4eeea'); plafond(0, -DZ, FIN, DZ); for (let x = 2; x < FIN; x += 3.6) neon(x, 0);
    // Bande de couleur au sol, qui mène de l'ascenseur au bout du couloir ; mains courantes
    bloc(FIN - 0.4, 0.004, 0.12, C.vert, [FIN / 2, 0.004, -0.95]); bloc(FIN - 0.4, 0.004, 0.05, C.corail, [FIN / 2, 0.004, -0.82]);
    mur('x', 0, FIN, -DZ, [...p.filter(q => q.cote === 'n'), { c: 20.2, w: 1.04 }, { c: 25.2, w: 1.04 }]);
    mur('x', 0, 4, DZ, [{ c: 2.2, w: 1.04, plein: true }]); mur('x', 9, FIN, DZ, [...p.filter(q => q.cote === 's'), { c: 26.8, w: 1.04, plein: true }]);
    mur('z', -DZ, DZ, 0, [{ c: 0, w: 1.36, h: 2.2, cadre: false, plein: true }]); mur('z', -DZ, DZ, FIN);
    for (const [a, b, z] of [[5.8, 8.7, -DZ], [11, 13.6, -DZ], [16, 18.6, -DZ], [21, 24, -DZ], [9.3, 11.6, DZ], [14.3, 16.6, DZ], [19.3, 21.6, DZ]]) bloc(b - a, 0.09, 0.05, C.bois, [(a + b) / 2, 0.92, z + (z < 0 ? 0.13 : -0.13)], { r: 0.02 });
    if (pedia) [[7.75, -DZ], [12.75, -DZ], [17.75, -DZ], [10.25, DZ], [15.25, DZ], [20.25, DZ], [22.9, -DZ]].forEach(([x, z], i) => dans([x, 1.62, z], [0, z < 0 ? 0 : PI, 0], () => { bloc(1.46, 0.76, 0.02, C.blanc, [0, 0, 0.09], { r: 0.008 }); image(fresque(i), 1.4, 0.7, [0, 0, 0.102]); }));
    // Cloisons et murs du fond
    for (const x of [4, 9, 14, 19, 24, FIN]) mur('z', -DZ - PROF, -DZ, x); mur('x', 4, FIN, -DZ - PROF);
    for (const x of [4, 9, 14, 19, 24]) mur('z', DZ, DZ + PROF, x); mur('x', 4, 24, DZ + PROF);
    dans([0, 0, 0], [0, PI / 2, 0], () => ascenseur(0, svc.etage, true));
    // Bout du couloir : fenêtre, plante, banc
    dans([FIN - 0.09, 0, 0], [0, -PI / 2, 0], () => fenetre(0, 0, 2.2, 1.3, 1.7)); plante(FIN - 0.45, 1.15, 1.1); 
    dans([0, 0, -DZ], [0, 0, 0], () => { image(panneau([`${svc.etage}   ${svc.nom}`], C.vert, '#fff', 640, 110, 58), 1.9, 0.33, [2.0, 1.75, 0.092]); });
    dans([4, 0, DZ], [0, PI, 0], () => { dans([1.8, 0, 0], [0, 0, 0], () => bloc(1.02, 2.06, 0.05, '#9fb7b2', [0, 1.04, 0.0])); bientot(3.05, 'Escalier', ''); });
    PLACES.forEach(([x, c], i) => dans([c === 'n' ? x : x + LARG, 0, c === 'n' ? -DZ : DZ], [0, c === 'n' ? 0 : PI, 0], () => chambre(i)));
    // Poste infirmier, ouvert sur le couloir (x 4 à 9, côté sud)
    dans([9, 0, DZ], [0, PI, 0], () => {
      sol(0, -PROF, LARG, 0, '#dfeae6'); plafond(0, -PROF, LARG, 0); neon(2.5, -2.3, 2, 0.5); bloc(LARG, 0.5, 0.16, C.vert, [2.5, H - 0.25, 0]); image(panneau(['Poste infirmier'], C.vert, '#fff', 512, 96, 60), 1.9, 0.35, [2.5, H - 0.25, 0.09]);
      bloc(3.6, 1.0, 0.5, C.bas, [3.1, 0.5, -0.25], { r: 0.03, pied: true }); bloc(3.7, 0.06, 0.62, C.bois, [3.1, 1.03, -0.25], { r: 0.02 }); solide(1.3, -0.55, 4.92, 0.05); tache(4.4, 1.4, 3.1, -0.25);
      ecran([3.85, 1.06, -0.36], PI, 0.9); bloc(0.42, 0.02, 0.3, C.corail, [4.45, 1.07, -0.2], { rot: [0, 0.2, 0], r: 0.006 }); bloc(0.36, 0.012, 0.26, '#fff', [4.45, 1.087, -0.2], { rot: [0, 0.2, 0] }); combine([1.75, 1.06, -0.2], 0.2);
      point('telephone-poste', [1.75, 1.15, -0.1], () => 'Téléphoner', () => on.telephone && on.telephone(), { r: 1.7 });
      personne('infirmier', [2.95, 0, -0.92], 0, { haut: '#ffffff', pantalon: '#ffffff', peau: '#d9a27c', cheveux: '#4a2f22', chignon: true, badge: '#2f9fe0', steto: true, ...(cardio ? { chignon: false, peau: '#8a5a3c', cheveux: '#1f1815' } : pneumo ? { chignon: false, longs: true, peau: '#f0c8ac', cheveux: '#c98a3c' } : neuro ? { peau: '#a8714c', cheveux: '#241a16' } : pedia ? { haut: '#f7bfcf', peau: '#edbf9f', cheveux: '#8a3f22' } : {}) }, nomDe('infirmier', 'Camille'));
      point('transmissions', [4.45, 1.1, 0.0], () => 'Lire les transmissions', () => on.transmissions && on.transmissions(), { r: 1.9 });
      bloc(3.2, 0.9, 0.55, C.blanc, [2.9, 0.45, -PROF + 0.36], { r: 0.02 }); bloc(3.24, 0.05, 0.6, C.bois, [2.9, 0.92, -PROF + 0.37]); if (cardio) { bloc(3.0, 1.06, 0.06, C.sombre, [2.9, 1.78, -PROF + 0.13], { r: 0.02 }); const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 352; const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; image(tx, 2.9, 0.997, [2.9, 1.78, -PROF + 0.165]); N.centrale = { cv, tx }; } else for (let i = 0; i < 4; i++) { bloc(0.74, 0.6, 0.32, i % 2 ? C.haut : C.blanc, [1.7 + i * 0.8, 1.75, -PROF + 0.25], { r: 0.015 }); bloc(0.12, 0.02, 0.02, C.metal, [1.7 + i * 0.8, 1.52, -PROF + 0.42]); } solide(1.2, -PROF, 4.6, -PROF + 0.7);
      ecran([2.2, 0.95, -PROF + 0.35], 0, 1); point('dossiers', [2.2, 1.2, -PROF + 0.45], () => 'Ordinateur : résultats et dossiers', () => on.ordinateur && on.ordinateur(), { r: 1.9 }); siege(2.3, -PROF + 1.25, PI, C.vert); solide(2.05, -PROF + 1.0, 2.55, -PROF + 1.5); siege(4.3, -1.6, 0.3, C.vert); solide(4.05, -1.85, 4.55, -1.35);
    });
    // Salle de soins
    dans([19, 0, -DZ], [0, 0, 0], () => {
      sol(0, -PROF, LARG, 0, '#e3efec'); plafond(0, -PROF, LARG, 0); neon(2.5, -2.3, 1.6, 0.5); porte(1.2, '#a6ddd3'); image(panneau(['Salle de soins'], '#ffffff', C.sombre, 512, 128, 62), 0.76, 0.19, [2.35, 1.55, 0.092]);
      bloc(4.6, 0.9, 0.6, C.blanc, [2.5, 0.45, -PROF + 0.38], { r: 0.02 }); bloc(4.66, 0.05, 0.64, C.metal, [2.5, 0.92, -PROF + 0.39]); solide(0.1, -PROF, 4.9, -PROF + 0.72); for (let i = 0; i < 5; i++) { bloc(0.8, 0.7, 0.34, i % 2 ? C.ciel : C.blanc, [0.8 + i * 0.85, 1.8, -PROF + 0.25], { r: 0.015 }); bloc(0.36, 0.14, 0.26, ['#ffd27a', '#8cc9f0', C.corail, '#8fd6a4', '#c9b3ee'][i], [0.8 + i * 0.85, 1.02, -PROF + 0.35], { r: 0.012 }); }
      dans([2.8, 0, -2.1], [0, 0.35, 0], () => { tache(1.2, 0.9, 0, 0); for (const y of [0.35, 0.85]) bloc(0.8, 0.04, 0.5, C.metal, [0, y, 0], { r: 0.012 }); for (const a of [-0.37, 0.37]) for (const b of [-0.22, 0.22]) { met('dur', tube(0.014, 0.85), C.metal, [a, 0.48, b]); met('dur', bille(0.035, 10), C.sombre, [a, 0.035, b]); } bloc(0.3, 0.12, 0.2, C.corail, [-0.18, 0.93, 0], { r: 0.012 }); bloc(0.22, 0.06, 0.3, '#fff', [0.2, 0.9, 0], { r: 0.01 }); }); solide(2.35, -2.45, 3.25, -1.75); point('chariot', [2.8, 0.95, -2.1], () => 'Chariot : faire un geste toi-même', () => on.chariot && on.chariot(), { r: 2.0 });
    });
    // Bureau des médecins
    dans([24, 0, -DZ], [0, 0, 0], () => {
      sol(0, -PROF, LARG, 0, '#efe0c8'); plafond(0, -PROF, LARG, 0); neon(2.5, -2.3, 1.6, 0.5); porte(1.2, C.bois); image(panneau(['Bureau des médecins'], '#ffffff', C.sombre, 512, 128, 50), 0.76, 0.19, [2.35, 1.55, 0.092]);
      dans([0, 0, -PROF + 0.08], [0, 0, 0], () => fenetre(3.4, 0.02, 2, 1.2, 1.8)); bloc(2.4, 0.05, 0.8, C.bois, [3.4, 0.76, -PROF + 0.55], { r: 0.015 }); for (const x of [2.26, 4.54]) bloc(0.05, 0.74, 0.74, C.blanc, [x, 0.37, -PROF + 0.55]); solide(2.2, -PROF, 4.6, -PROF + 0.96); tache(3, 1.4, 3.4, -PROF + 0.6);
      ecran([3.1, 0.79, -PROF + 0.42], 0, 1.15); bloc(0.4, 0.02, 0.14, C.blanc, [3.1, 0.8, -PROF + 0.72], { r: 0.006 }); siege(3.1, -PROF + 1.45, PI, C.vert); solide(2.85, -PROF + 1.2, 3.35, -PROF + 1.7);
      point('resultats', [3.1, 1.05, -PROF + 0.5], () => on.nResultats && on.nResultats() ? `Ordinateur (${on.nResultats()} nouveau${on.nResultats() > 1 ? 'x' : ''} résultat${on.nResultats() > 1 ? 's' : ''})` : 'Ordinateur : résultats et dossiers', () => on.ordinateur && on.ordinateur(), { r: 2.1 });
      combine([4.25, 0.79, -PROF + 0.6], -0.3); point('telephone-bureau', [4.25, 0.9, -PROF + 0.6], () => 'Téléphoner', () => on.telephone && on.telephone(), { r: 1.8 });
      personne('senior', [1.15, 0, -3.0], 0.25, { haut: '#6f9fc4', pantalon: '#33475a', chaussures: '#2a2d33', blouse: true, tient: true, steto: true, lunettes: true, peau: '#c98f68', cheveux: '#8b8782', ...(cardio ? { longs: true, peau: '#f0c3a2', cheveux: '#a2572f', haut: '#8d6bb0' } : pneumo ? { peau: '#b98058', cheveux: '#2a211c', haut: '#5b8f86' } : neuro ? { chignon: true, peau: '#e8bb9b', cheveux: '#d8d4cd', haut: '#b0563a' } : pedia ? { peau: '#7a4c33', cheveux: '#1d1613', haut: '#e0a93c' } : {}) }, nomDe('senior', 'Dr Morel'));
      bloc(0.42, 2.0, 2.2, C.bois, [0.32, 1.0, -PROF + 1.4]); ['#ff7a63', '#1f9a8c', '#ffd27a', '#3d8bfd', '#c9b3ee', '#8fd6a4'].forEach((q, i) => { for (let y = 0; y < 3; y++) for (let j = 0; j < 3; j++) bloc(0.3, 0.3, 0.07, ['#ff7a63', '#1f9a8c', '#ffd27a', '#3d8bfd', '#c9b3ee', '#8fd6a4'][(i + y + j) % 6], [0.42, 0.62 + y * 0.55, -PROF + 0.5 + i * 0.32 + j * 0.085]); }); solide(0.08, -PROF + 0.28, 0.56, -PROF + 2.52);
      bloc(0.5, 0.9, 0.9, C.blanc, [LARG - 0.36, 0.45, -1.5], { r: 0.02 }); bloc(0.3, 0.36, 0.26, C.sombre, [LARG - 0.36, 1.09, -1.6], { r: 0.03 }); met('dur', tube(0.04, 0.09), C.corail, [LARG - 0.42, 0.95, -1.25]); solide(LARG - 0.62, -1.97, LARG, -1.03);
      point('cafe', [LARG - 0.4, 1.1, -1.5], () => 'Prendre un café (1 h passe)', () => on.cafe && on.cafe(), { r: 1.9 });
    });
    // Vie du service : aide-soignant·e entre chambres et salle de soins, brancardier et son fauteuil, un médecin qui prend l'ascenseur
    passant('aide', [[20.2, -2.9, 6], [20.2, -0.75], [15.2, -0.75], [15.2, -2.6, 9], [15.2, -0.75], [10.2, -0.75], [10.2, -2.6, 9], [10.2, -0.75], [5.2, -0.75], [5.2, -2.5, 7], [5.2, 0.75], [20.2, 0.75]], { haut: '#5db7ad', pantalon: '#ffffff', peau: '#8a5a3c', cheveux: '#1f1815', chignon: true, badge: C.corail }, 4);
    if (!petit) passant('brancardier', [[26.4, 0.75, 5], [3.0, 0.75, 1], [2.4, 0, 4], [3.0, -0.75], [26.4, -0.75], [27.0, 0]], { haut: '#4f86b8', pantalon: '#4f86b8', peau: '#e9bd9b', cheveux: '#7a4a26', fauteuil: true, badge: '#ffd27a', allure: 0.95 }, 1);
    passant('medecin', [[-0.2, 0, 14, 'asc'], [1.6, 0], [3.0, 0.75], [25.2, 0.75], [25.2, -0.7], [23.0, -1.1, 6], [3.0, -0.75], [1.6, 0]], { haut: '#8fb6d9', pantalon: '#3b4652', blouse: true, chaussures: '#2a2d33', peau: '#d9a27c', cheveux: '#2a211c', longs: true, badge: C.vert, allure: 1.25 }, 0);
    dans([29, 0, DZ], [0, PI, 0], () => { bloc(1.02, 2.06, 0.05, '#9fb7b2', [2.2, 1.04, 0]); bientot(3.4, 'Réserve', ''); });
  });

  Object.assign(C, TEINTES);
  // ───────── Hall d'accueil ─────────
  batir('hall', () => {
    const X = 8, Z = 6, h = 3.7;
    sol(-X, -Z, X, Z, '#f1e6d2', 1.6); plafond(-X, -Z, X, Z, h); for (const x of [-5, 0, 5]) for (const z of [-3.4, 0, 3.4]) neon(x, z, 1.6, 0.5, h);
    mur('x', -X, X, -Z, [{ c: -1.6, w: 1.36, h: 2.2, cadre: false, plein: true }, { c: 1.6, w: 1.36, h: 2.2, cadre: false, plein: true }], h); mur('z', -Z, Z, -X, [], h); mur('z', -Z, Z, X, [], h);
    bloc(1.5, 0.006, 9.6, C.ciel, [0, 0.004, 0.2]); bloc(0.08, 0.008, 9.6, C.vert, [-0.79, 0.005, 0.2]); bloc(0.08, 0.008, 9.6, C.vert, [0.79, 0.005, 0.2]); bloc(4.9, 0.006, 1.2, C.ciel, [0, 0.0035, -5.1]);
    // Façade vitrée et rue
    dans([0, 0, Z], [0, PI, 0], () => {
      image(ville, 19, 7.1, [0, 1.75, -2.6]); bloc(20, 0.02, 3, '#c9cfc9', [0, -0.01, -1.4]);
      for (let x = -X; x <= X; x += 2) bloc(0.09, h, 0.12, C.blanc, [x, h / 2, 0]); bloc(2 * X, 0.12, 0.12, C.blanc, [0, 2.4, 0]); bloc(2 * X, 0.1, 0.14, C.blanc, [0, 0.05, 0]); bloc(2 * X, 0.14, 0.14, C.blanc, [0, h - 0.07, 0]); met('verre', new THREE.PlaneGeometry(2 * X, h), '#fff', [0, h / 2, 0]);
      for (const s of [-1, 1]) bloc(0.04, 0.7, 0.05, C.vert, [s * 0.12, 1.1, 0.08], { r: 0.012 }); image(panneau(['Sortie'], '#2f9e5b', '#fff', 256, 80, 50), 0.8, 0.25, [0, 2.62, 0.08]); solide(-X, -0.1, X, 0.1);
      point('sortie', [0, 1.2, 0.1], () => 'Finir la journée et rentrer', () => on.sortie && on.sortie(), { r: 1.8 });
    });
    dans([0, 0, -Z], [0, 0, 0], () => {
      ascenseur(-1.6, '0', true); const g = N.asc; ascenseur(1.6, '0', false); N.asc = g;
      image(panneau(['Hôpital Virtuel'], '#17695f', '#ffffff', 1024, 160, 120), 4.6, 0.72, [0, 3.1, 0.092], [0, 0, 0]);
      image(texte(512, 640, (c, w, ht) => { c.fillStyle = '#17695f'; c.fillRect(0, 0, w, ht); c.fillStyle = '#fff'; police(c, 46); c.fillText('Étages', 34, 72); svc.etages.forEach(([n, t, o], i) => { const y = 108 + i * 74; c.fillStyle = o ? '#ffffff' : 'rgba(255,255,255,.13)'; c.beginPath(); c.roundRect(24, y, w - 48, 64, 14); c.fill(); c.fillStyle = o ? '#17695f' : '#d3ebe6'; police(c, 40); c.fillText(n, 44, y + 46); police(c, 34, 600); c.fillText(t, 104, y + 44); if (!o) { police(c, 24, 500); c.textAlign = 'right'; c.fillText('bientôt', w - 44, y + 46); c.textAlign = 'left'; } }); }), 1.44, 1.8, [4.4, 1.62, 0.108]);
    });
    // Porte des urgences
    dans([X, 0, -3.1], [0, -PI / 2, 0], () => {
      for (const s of [-1, 1]) { bloc(0.8, 2.1, 0.05, '#d2dcdf', [s * 0.41, 1.06, 0.11], { r: 0.01 }); bloc(0.24, 0.6, 0.01, '#bfe3ea', [s * 0.41, 1.5, 0.14]); bloc(0.04, 0.4, 0.04, '#c9382f', [s * 0.1, 1.1, 0.16], { r: 0.01 }); } bloc(1.8, 0.08, 0.1, C.metal, [0, 2.16, 0.1]); image(panneau(['URGENCES'], '#c9382f', '#fff', 512, 120, 84), 1.7, 0.4, [0, 2.46, 0.1]);
      point('urgences', [0, 1.2, 0.2], () => 'Aller aux urgences', () => on.urgences && on.urgences(), { r: 1.9 });
    });
    // Banque d'accueil
    dans([-5.1, 0, -1.2], [0, 0.5, 0], () => { tache(3.8, 1.9, 0, 0); bloc(3, 1.02, 0.6, C.vert, [0, 0.51, 0], { r: 0.05, pied: true }); bloc(3.12, 0.07, 0.74, C.bois, [0, 1.05, 0], { r: 0.025 }); image(panneau(['Accueil'], C.vert, '#fff', 512, 128, 84), 1.5, 0.375, [0, 0.6, 0.303]); ecran([-0.7, 1.08, 0], PI, 1); bloc(0.3, 0.05, 0.2, C.corail, [0.95, 1.11, 0], { r: 0.01 }); personne('accueil', [0.25, 0, -0.62], 0, { haut: '#ff9b83', pantalon: '#33475a', chaussures: '#2a2d33', peau: '#f0c3a2', cheveux: '#b0703c', longs: true, badge: C.vert, loin: 3.1 }, 'Dominique'); });
    for (let i = -2; i <= 2; i++) { const a = V(i * 0.6, 0, 0).applyMatrix4(matr([-5.1, 0, -1.2], [0, 0.5, 0])); solide(a.x - 0.42, a.z - 0.42, a.x + 0.42, a.z + 0.42); }
    // Salle d'attente, distributeur, plantes
    for (const z of [-0.6, 0.2, 1.0, 1.8]) siege(7.3, z, -PI / 2, z > 0.5 ? C.vert : C.corail); solide(6.95, -0.95, 7.95, 2.15); for (const z of [-0.6, 0.2, 1.0, 1.8]) siege(4.7, z, PI / 2, z < 0.5 ? C.vert : C.corail); solide(4.3, -0.95, 5.05, 2.15); bloc(0.7, 0.36, 1.1, C.bois, [6, 0.2, 0.6], { r: 0.03 }); tache(1.2, 1.7, 6, 0.6); bloc(0.24, 0.015, 0.32, C.corail, [6.05, 0.39, 0.5], { rot: [0, 0.3, 0] }); solide(5.65, 0.05, 6.35, 1.15);
    bloc(0.8, 1.9, 1, C.corail, [-7.5, 0.95, 3.4], { r: 0.04 }); bloc(0.02, 1.2, 0.62, '#17282c', [-7.09, 1.15, 3.3]); for (let y = 0; y < 4; y++) for (let i = 0; i < 4; i++) bloc(0.02, 0.17, 0.09, ['#ffd27a', '#8cc9f0', '#8fd6a4', '#ffffff'][(i + y) % 4], [-7.075, 0.68 + y * 0.29, 3.08 + i * 0.145]); solide(-7.95, 2.88, -7.08, 3.92); tache(1.3, 1.5, -7.5, 3.4);
    for (const x of [-3.4, 3.4]) { met('dur', tube(0.2, h, 0.2, 22), C.blanc, [x, h / 2, 1.6]); met('dur', tube(0.21, 1.1, 0.21, 22), C.bas, [x, 0.55, 1.6]); solide(x - 0.2, 1.4, x + 0.2, 1.8); tache(0.9, 0.9, x, 1.6); }
    passant('visiteur', [[-6.3, 3.4, 8], [-1.2, 3.2], [1.2, -0.6], [3.2, -3.2], [4.4, -4.6, 9], [2.6, -2.6], [-1.2, 1.0], [-2.6, 3.4]], { haut: '#e8a33d', pantalon: '#3d5166', chaussures: '#6b4a34', manches: true, peau: '#f0c3a2', cheveux: '#5b3b26', allure: 0.9 }, 2);
    passant('soignant', [[-1.6, -6.2, 12, 'asc'], [-1.6, -4.2], [2.2, 0.4], [2.6, 3.4], [-0.6, 3.9, 5], [-2.4, 2.2], [-1.6, -4.2]], { haut: '#ffffff', pantalon: '#ffffff', peau: '#b57a52', cheveux: '#241a16', badge: '#2f9fe0', allure: 1.2 }, 2);
    if (!petit) passant('visiteuse', [[7.2, 3.9, 10], [3.2, 3.9], [0.4, 0.4], [-1.9, -1.6], [-2.9, 1.2, 8], [0.6, 2.6], [4.2, 4.2]], { haut: '#b7648c', pantalon: '#4b4f63', chaussures: '#2a2d33', manches: true, peau: '#e3b08c', cheveux: '#c9c6c0', longs: true, allure: 0.75, taille: 0.96 }, 3);
    plante(-7.3, -5.3, 1.6); plante(7.3, -5.3, 1.6); plante(2.2, 5.2, 1.3); plante(-2.2, 5.2, 1.3); plante(-7.3, 5.2, 1.4);
  });

  }
  if (urg) Object.assign(C, TEINTES);

  // ───────── Repère flottant sur le point visé ─────────
  const bouton = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(64, 64, g => { g.fillStyle = 'rgba(23,105,95,.35)'; g.beginPath(); g.arc(32, 32, 30, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(32, 32, 15, 0, 7); g.fill(); }), depthTest: false, transparent: true, toneMapped: false })); bouton.renderOrder = 9; bouton.visible = false; scene.add(bouton);

  // ───────── État des chambres ─────────
  function maj(l) {
    if (l) gens = l; if (urg) return urg.maj(gens, opts.garde && opts.garde.heure ? opts.garde.heure() : ''); const E = niveaux.etage;
    for (const p of gens) {
      const { cv, tx } = E.plaques[p.k], g = cv.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 512, 256); g.fillStyle = p.appel ? '#c8402f' : TON; g.fillRect(0, 0, 150, 256);
      g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.textAlign = 'center'; police(g, 92); g.fillText(p.ch, 75, 132); g.textAlign = 'left'; g.fillStyle = C.sombre; let t = 58; police(g, t); while (g.measureText(p.nom).width > 330) police(g, --t); g.fillText(p.nom, 172, 98); g.fillStyle = p.appel ? '#c8402f' : '#4f6b6a'; t = 38; police(g, t, 600); while (g.measureText(p.etat).width > 330) police(g, --t, 600); g.fillText(p.etat, 172, 168); tx.needsUpdate = true;
      E.lampes[p.k].material.color.set(p.appel ? '#ff3b2f' : '#dfe9e7'); E.lits[p.k][0].visible = !!p.la; E.lits[p.k][1].visible = !p.la; if (E.isoles) E.isoles[p.k].visible = !!p.isole;
    }
    if (E.centrale) { // centrale de surveillance : les six scopes sur un écran, au poste infirmier
      const { cv, tx } = E.centrale, g = cv.getContext('2d'); g.fillStyle = '#0d1a20'; g.fillRect(0, 0, 1024, 352); g.textBaseline = 'middle';
      gens.forEach((p, i) => { const x = 14 + (i % 2) * 505, y = 14 + Math.floor(i / 2) * 110, c = !p.la ? '#50646c' : p.alarme ? '#ff5a4a' : '#4fd6a8'; g.fillStyle = p.la && p.alarme ? '#3a1715' : '#14272f'; g.fillRect(x, y, 491, 102);
        g.fillStyle = '#fff'; police(g, 40); g.fillText(p.ch, x + 14, y + 34); if (!p.la) { g.fillStyle = c; police(g, 26, 600); g.fillText('lit libre', x + 14, y + 74); return; }
        g.fillStyle = c; police(g, 46); g.fillText(p.fc, x + 392, y + 36); g.fillStyle = '#8cc9f0'; police(g, 28, 600); g.fillText(p.spo2 + ' %', x + 392, y + 78);
        g.strokeStyle = c; g.lineWidth = 3; g.beginPath(); g.moveTo(x + 80, y + 58); const pas = clamp(5400 / p.fc, 30, 150); for (let a = x + 84; a < x + 372; a += pas) { g.lineTo(Math.min(a + pas * 0.3, x + 376), y + 58); if (a + pas * 0.6 > x + 374) break; g.lineTo(a + pas * 0.36, y + 66); g.lineTo(a + pas * 0.44, y + 18); g.lineTo(a + pas * 0.52, y + 74); g.lineTo(a + pas * 0.6, y + 58); } g.lineTo(x + 378, y + 58); g.stroke(); }); tx.needsUpdate = true;
    }
  }
  maj();

  // ───────── Commandes à l'écran ─────────
  const hud = document.createElement('div'); hud.className = 'h3d-hud';
  hud.innerHTML = '<div class="h3d-mire" aria-hidden="true"></div><button class="btn primary h3d-agir" hidden></button><div class="h3d-manche" aria-hidden="true"><i></i></div><div class="h3d-noir" aria-hidden="true"></div>'; boite.appendChild(hud);
  const $agir = hud.querySelector('.h3d-agir'), $manche = hud.querySelector('.h3d-manche'), $noir = hud.querySelector('.h3d-noir'); $manche.hidden = !tactile;
  let discute = null, parleJusqua = 0;
  let vivant = true, raf = 0, niveau = urg ? LIEU : 'hall', vise = null, occupe = false; const pose = opts.pose || {}, touches = new Set(), vit = V(0, 0, 0), manche = { id: null, x0: 0, y0: 0, dx: 0, dy: 0 }, regard = { id: null, x: 0, y: 0, bouge: 0 };
  const placer = p => { niveau = niveaux[p.niveau] ? p.niveau : urg ? LIEU : 'hall'; Object.assign(pose, { ...(urg ? ENTREE : DEPART), ...p, niveau }); for (const n in niveaux) niveaux[n].g.visible = n === niveau; repousse(pose, niveaux[niveau].murs); vit.set(0, 0, 0); for (const n in niveaux) for (const q of niveaux[n].portes) q.a = 0; };
  placer(pose.niveau ? pose : urg ? ENTREE : DEPART);
  const bloque = () => occupe || (opts.pause && opts.pause());
  const agir = () => { if (vise && !bloque()) { touches.clear(); if (document.pointerLockElement === dom) document.exitPointerLock(); vise.fn(); } };
  $agir.onclick = agir;
  const COD = { KeyW: 'av', ArrowUp: 'av', KeyS: 'ar', ArrowDown: 'ar', KeyA: 'ga', KeyD: 'dr', ArrowLeft: 'tg', ArrowRight: 'td', ShiftLeft: 'vite', ShiftRight: 'vite' };
  const bas = e => {
    if (!vivant || bloque() || e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    if (COD[e.code]) { touches.add(COD[e.code]); e.preventDefault(); }
    else if (e.code === 'KeyE' || (e.code === 'Enter' && e.target.tagName !== 'BUTTON')) { if (!e.repeat) agir(); e.preventDefault(); }
  }, haut = e => { if (COD[e.code]) touches.delete(COD[e.code]); }, lache = () => touches.clear();
  const reveil = () => sons && sons.reveille(); addEventListener('pointerdown', reveil); addEventListener('keydown', reveil); reveil(); addEventListener('keydown', bas); addEventListener('keyup', haut); addEventListener('blur', lache);
  const tourne = (dx, dy, k) => { pose.lacet -= dx * k; pose.tangage = clamp(pose.tangage - dy * k, -1.2, 1.1); };
  dom.addEventListener('pointerdown', e => {
    if (bloque()) return; const r = dom.getBoundingClientRect();
    if (e.pointerType !== 'mouse' && e.clientX - r.left < r.width * 0.45 && manche.id === null) { Object.assign(manche, { id: e.pointerId, x0: e.clientX, y0: e.clientY, dx: 0, dy: 0 }); $manche.style.left = e.clientX - r.left + 'px'; $manche.style.top = e.clientY - r.top + 'px'; $manche.classList.add('actif'); }
    else if (regard.id === null) Object.assign(regard, { id: e.pointerId, x: e.clientX, y: e.clientY, bouge: 0 });
    try { dom.setPointerCapture(e.pointerId); } catch { /* pointeur déjà relâché */ }
  });
  dom.addEventListener('pointermove', e => {
    if (document.pointerLockElement === dom) return tourne(e.movementX, e.movementY, 0.0024);
    if (e.pointerId === manche.id) { const dx = e.clientX - manche.x0, dy = e.clientY - manche.y0, d = Math.hypot(dx, dy) || 1, m = Math.min(1, d / 48); manche.dx = dx / d * m; manche.dy = dy / d * m; $manche.firstElementChild.style.transform = `translate(${manche.dx * 34}px, ${manche.dy * 34}px)`; }
    else if (e.pointerId === regard.id) { const dx = e.clientX - regard.x, dy = e.clientY - regard.y; regard.x = e.clientX; regard.y = e.clientY; regard.bouge += Math.abs(dx) + Math.abs(dy); tourne(dx, dy, e.pointerType === 'mouse' ? 0.0042 : 0.0062); }
  });
  const fin = e => { if (e.pointerId === manche.id) { manche.id = null; manche.dx = manche.dy = 0; $manche.classList.remove('actif'); $manche.style.left = $manche.style.top = ''; $manche.firstElementChild.style.transform = ''; } if (e.pointerId === regard.id) regard.id = null; };
  dom.addEventListener('pointerup', fin); dom.addEventListener('pointercancel', fin);
  // Cliquer (ou toucher) un objet : on l'utilise s'il est à portée, sinon on marche jusqu'à lui
  let appui = null, trajet = null, survol = 0; const rayon = new THREE.Raycaster(), actif = p => !p.si || p.si(), montre = o => { while (o) { if (!o.visible) return false; o = o.parent; } return true; };
  const sous = e => { // l'objet utilisable le plus proche du point touché dans le décor ; un mur devant l'objet le cache
    const b = dom.getBoundingClientRect(); rayon.setFromCamera(new THREE.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), cam);
    const c = rayon.intersectObject(niveaux[niveau].g, true).find(h => h.object.isMesh && montre(h.object)); if (!c) return null; let mieux = null, note = 1.05;
    for (const p of niveaux[niveau].pts) { if (!actif(p)) continue; const d = Math.hypot(p.x - c.point.x, p.z - c.point.z, (p.y - c.point.y) * 0.5); if (d < note) { note = d; mieux = p; } } return mieux;
  };
  const utilise = p => { trajet = null; touches.clear(); p.fn(); };
  dom.addEventListener('pointerdown', e => { trajet = null; appui = bloque() ? null : { x: e.clientX, y: e.clientY, t: performance.now() }; });
  dom.addEventListener('click', e => {
    const a = appui; appui = null; if (!a || bloque()) return; if (document.pointerLockElement === dom) return agir();
    if (Math.hypot(e.clientX - a.x, e.clientY - a.y) > 10 || performance.now() - a.t > 600) return; const p = sous(e); if (!p) return;
    if (Math.hypot(p.x - pose.x, p.z - pose.z) <= p.r) return utilise(p); trajet = { p, n: niveau, t: 0, fixe: 0 };
  });
  dom.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || e.buttons || document.pointerLockElement === dom || performance.now() - survol < 150) return; survol = performance.now(); dom.style.cursor = !bloque() && sous(e) ? 'pointer' : ''; });
  const viser = () => { try { const p = dom.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch { /* refusé par le navigateur */ } };

  // ───────── Bruits situés : plus faibles de loin et derrière un mur, à gauche ou à droite selon le regard ─────────
  const piece = (x, z) => (niveau !== 'etage' || Math.abs(z) < DZ ? 'couloir' : (z < 0 ? 'n' : 's') + Math.floor((x - 4) / LARG)), chez = (x, z) => { const q = piece(x, z); return q === 's0' ? 'couloir' : q; };
  function entend(x, z, force = 1) {
    const dx = x - pose.x, dz = z - pose.z, d = Math.hypot(dx, dz), a = chez(x, z), b = chez(pose.x, pose.z); let v = force / (1 + (d / 3.2) ** 2);
    if (a !== b) { const o = niveaux[niveau].portes.reduce((m, p) => (chez(p.x, p.z + Math.sign(p.z)) === a || chez(p.x, p.z + Math.sign(p.z)) === b ? Math.max(m, p.a) : m), 0); v *= 0.4 + 0.45 * o; }
    return { v: v * (discute ? 0.35 : 1), pan: d < 0.3 ? 0 : clamp((dx * Math.cos(pose.lacet) - dz * Math.sin(pose.lacet)) / d, -1, 1) * 0.85 };
  }
  const bruit = (nom, x, z, force, plus) => { if (sons) sons.joue(nom, { ...entend(x, z, force), ...plus }); };
  const minuteurs = {}, chaque = (cle, dt, s) => { minuteurs[cle] = (minuteurs[cle] || 0) + dt; if (minuteurs[cle] < s) return false; minuteurs[cle] = 0; return true; };
  function ambiance(dt) {
    if (urg) return urg.vit(t, bruit);
    if (niveau !== 'etage') return;
    PLACES.forEach(([x, c], i) => { const p = gens[i]; if (!p || !p.la) return; const px = c === 'n' ? x + 1.2 : x + LARG - 1.2, s = c === 'n' ? -1 : 1, sx = c === 'n' ? x + 4.25 : x + LARG - 4.25, sz = s * (DZ + PROF - 0.45);
      if (p.appel && chaque('ap' + i, dt, 5.5)) bruit('sonnette', px, s * DZ * 0.9, 1.5); // au-dessus de la porte, côté couloir
      if (muets.has(p.k)) return; const ici = chez(pose.x, pose.z) === chez(sx, sz);
      if (p.alarme && chaque('al' + i, dt, 4)) bruit('alarme', sx, sz, 2.2); if (ici && p.fc && chaque('bip' + i, dt, 60 / p.fc)) bruit('bip', sx, sz, 0.8, { spo2: p.spo2 }); });
  }

  // ───────── Passants : ils suivent leur trajet, laissent passer, tiennent leur droite ─────────
  function anime(L, dt) {
    if (L.asc) L.asc.passe = 0;
    L.passants.forEach((p, n) => {
      if (p.chute) return;
      const c = p.trajet[p.i], dx = c[0] - p.x, dz = c[1] - p.z, d = Math.hypot(dx, dz), quitte = p.trajet[(p.i + p.trajet.length - 1) % p.trajet.length]; let but = 0;
      if (p.attente > 0) { p.attente -= dt; if (quitte[3] === 'asc') { p.cache = p.attente > 1 && p.attente < (quitte[2] || 9) - 1.2; if (p.attente < 1.2 || !p.cache) L.asc.passe = 1; } }
      else if (d < (c[2] || c[3] || Math.abs(c[1]) > DZ && niveau === 'etage' ? 0.08 : 0.3) || (d < 0.8 && !c[3] && L.passants.some(q => q !== p && !q.cache && Math.hypot(q.x - c[0], q.z - c[1]) < 0.45))) { p.i = (p.i + 1) % p.trajet.length; p.attente = c[2] || 0; }
      else {
        // Direction du trajet, déviée pour contourner ce qui se trouve devant (le fauteuil, lui, ne dévie pas : on l'évite)
        const ux = dx / d, uz = dz / d, asc = c[3] === 'asc' || quitte[3] === 'asc'; let vx = ux, vz = uz, stop = false;
        const evite = (x, z, moi) => { const a = x - p.x, b = z - p.z, q = Math.hypot(a, b) || 0.01, av = a * ux + b * uz, cote = a * uz - b * ux, m = p.fauteuil ? 1.75 : moi ? 1.3 : 1.7; if (q > m || av < q * 0.3) return; if (p.fauteuil && !(p.contourne > 0)) { if (q < 1.6 && Math.abs(cote) < 0.62) stop = true; return; } if (moi && q < 0.5) stop = true; const sg = Math.abs(cote) < 0.06 ? 1 : cote > 0 ? -1 : 1, f = (m - q) / m * 2.1; vx += uz * sg * f; vz += -ux * sg * f; };
        evite(pose.x, pose.z, true); for (const q of L.passants) if (q !== p && !q.cache) { evite(q.x, q.z, false); if (q.fauteuil) evite(q.x + Math.sin(q.cap) * 0.8, q.z + Math.cos(q.cap) * 0.8, false); }
        const l = Math.hypot(vx, vz) || 1; vx /= l; vz /= l; const vers = Math.atan2(vx, vz), e = Math.atan2(Math.sin(vers - p.cap), Math.cos(vers - p.cap)); p.cap += clamp(e, -dt * 3.6, dt * 3.6); p.bloque = stop ? p.bloque + dt : 0; p.contourne = p.bloque > 2.5 && p.fauteuil ? 5 : (p.contourne || 0) - dt;
        but = stop || Math.abs(e) > 0.9 ? 0 : p.allure * Math.min(1, 0.35 + d); if (asc) { if (d < 2.2 || quitte[3]) L.asc.passe = 1; if (L.asc.a < 0.6 && (c[3] === 'asc' ? d < 1.3 : d > 1.2)) but = 0; }
        const m = Math.min(d, p.v * dt); p.x += vx * m; p.z += vz * m; if (!asc) repousse(p, L.murs, 0.22);
        if (niveau === 'etage' && Math.abs(c[1]) < DZ && Math.abs(quitte[1]) < DZ) p.z = clamp(p.z, 0.3 - DZ, DZ - 0.3); // on ne se range pas dans une embrasure de porte
      }
      // Deux corps ne se traversent pas
      if (!p.cache && !p.fauteuil) for (const q of L.passants) if (q !== p && !q.cache) for (const k of q.fauteuil ? [0, 0.8] : [0]) { const a = p.x - q.x - Math.sin(q.cap) * k, b = p.z - q.z - Math.cos(q.cap) * k, r = Math.hypot(a, b) || 0.01, z = k ? 0.55 : 0.44; if (r < z) { const f = Math.min(z - r, dt * 1.2); p.x += a / r * f; p.z += b / r * f; repousse(p, L.murs, 0.2); } }
      p.v += (but - p.v) * (1 - Math.exp(-dt * 6)); const avant = p.pas; p.pas += p.v * dt / 0.66; // un pas tous les 66 cm
      if (Math.floor(p.pas) !== Math.floor(avant)) { bruit('pas', p.x, p.z, 0.75); if (p.fauteuil) bruit('roues', p.x, p.z, 1); }
      const w = Math.min(1, p.v / 0.9), ph = p.pas * PI; p.g.visible = !p.cache; p.g.position.set(p.x, Math.abs(Math.sin(ph)) * 0.018 * w, p.z); p.g.rotation.y = p.cap;
      p.jambes.forEach((j, k) => { const f = ph + k * PI; j.h.rotation.x = -Math.sin(f) * 0.46 * w; j.b.rotation.x = Math.max(0, Math.cos(f)) * 0.8 * w; });
      p.bras.forEach((b, k) => { if (p.fauteuil) { b.h.rotation.x = -0.42; b.b.rotation.x = -0.62; return; } b.h.rotation.x = Math.sin(ph + k * PI) * 0.38 * w; b.b.rotation.x = -0.18 - 0.2 * w; });
      const ax = pose.x - p.x, az = pose.z - p.z, q = Math.hypot(ax, az), e = Math.atan2(Math.sin(Math.atan2(ax, az) - p.cap), Math.cos(Math.atan2(ax, az) - p.cap)); p.tete.rotation.y += ((q < 2.6 && Math.abs(e) < 1.3 ? clamp(e, -0.9, 0.9) : 0) - p.tete.rotation.y) * (1 - Math.exp(-dt * 4)); // un regard en te croisant
    });
  }

  function aller(n) {
    if (occupe || !niveaux[n]) return; occupe = true; touches.clear(); niveaux[niveau].asc.but = 1; $noir.classList.add('on'); if (sons) sons.joue('ascenseur', { v: 0.8 });
    setTimeout(() => { if (!vivant) return; niveaux[niveau].asc.but = 0; placer({ niveau: n, ...ARRIVEE[n] }); const a = niveaux[n].asc; a.a = 1; a.but = 0; if (sons) sons.joue('ding', { v: 0.7 }); $noir.classList.remove('on'); occupe = false; if (on.arrivee) on.arrivee(n); }, 1100);
  }

  // ───────── Chaque image ─────────
  let dernier = performance.now(), t = 0, marche = 0, lent = 0, compte = 0, lentDit = false; const dir = V(0, 0, 0);
  function etape(dt) {
    t += dt; const L = niveaux[niveau], gel = bloque(); if (gel) touches.clear();
    if (!gel) {
      const tr = (touches.has('tg') ? 1 : 0) - (touches.has('td') ? 1 : 0); pose.lacet += tr * dt * 2.0;
      let av = (touches.has('av') ? 1 : 0) - (touches.has('ar') ? 1 : 0) - manche.dy, cote = (touches.has('dr') ? 1 : 0) - (touches.has('ga') ? 1 : 0) + manche.dx; if (trajet && (av || cote || tr || trajet.n !== niveau || !actif(trajet.p))) trajet = null;
      if (trajet) {
        const q = trajet.p, dx = q.x - pose.x, dz = q.z - pose.z, e = Math.atan2(Math.sin(Math.atan2(-dx, -dz) - pose.lacet), Math.cos(Math.atan2(-dx, -dz) - pose.lacet)); pose.lacet += e * (1 - Math.exp(-dt * 7)); pose.tangage -= pose.tangage * (1 - Math.exp(-dt * 4)); trajet.t += dt;
        if (Math.hypot(dx, dz) < q.r - 0.35) utilise(q); else if (trajet.t > 12 || trajet.fixe > 1) trajet = null; else if (Math.abs(e) < 0.6) av = 1;
      }
      const n = Math.hypot(av, cote); if (n > 1) { av /= n; cote /= n; }
      const v = touches.has('vite') || trajet ? 4.4 : 2.7, s = Math.sin(pose.lacet), c = Math.cos(pose.lacet); dir.set((-s * av + c * cote) * v, 0, (-c * av - s * cote) * v);
    } else dir.set(0, 0, 0);
    if (discute) { // on se tourne vers la personne, décalée pour laisser la place à l'écran de discussion
      const large = boite.clientWidth > 760, q = 1 - Math.exp(-dt * 5), but = Math.atan2(pose.x - discute.x, pose.z - discute.z) - (large ? 0.36 : 0), e = Math.atan2(Math.sin(but - pose.lacet), Math.cos(but - pose.lacet)); pose.lacet += e * q; pose.tangage += ((large ? -0.1 : -0.42) - pose.tangage) * q; }
    vit.lerp(dir, 1 - Math.exp(-dt * 11));
    // Petits pas : on ne traverse jamais un mur, même si une image a mis longtemps à venir
    const d = vit.length() * dt, pas = Math.max(1, Math.ceil(d / 0.12)), x0 = pose.x, z0 = pose.z; for (let i = 0; i < pas; i++) { pose.x += vit.x * dt / pas; pose.z += vit.z * dt / pas; repousse(pose, L.murs); }
    const fait = Math.hypot(pose.x - x0, pose.z - z0), avant = marche; marche += fait; if (trajet) trajet.fixe = fait < 0.3 * dt ? trajet.fixe + dt : 0; if (marche > 9 && avant <= 9 && on.lance) on.lance(); if (Math.floor(marche / 0.78) !== Math.floor(avant / 0.78) && sons) sons.joue('pas', { v: 0.42 });
    const devantMoi = L.passants.some(p => !p.cache && Math.hypot(p.x - pose.x, p.z - pose.z) < 0.42); if (devantMoi) { L.passants.forEach(p => { if (!p.cache) repousse(pose, [[p.x - 0.14, p.z - 0.14, p.x + 0.14, p.z + 0.14]]); }); repousse(pose, L.murs); }
    anime(L, dt); ambiance(dt);
    cam.position.set(pose.x, YEUX + (calme ? 0 : Math.sin(marche / 0.78 * PI * 2) * 0.014 * Math.min(1, vit.length())), pose.z); cam.rotation.set(pose.tangage, pose.lacet, 0);
    for (const p of L.portes) { let d = Math.hypot(pose.x - p.x, pose.z - p.z); for (const x of L.passants) if (!x.cache) { const e = Math.hypot(x.x - p.x, x.z - p.z); if (e < 1.3 && [x.i, x.i + x.trajet.length - 1].some(i => { const c = x.trajet[i % x.trajet.length]; return Math.abs(c[0] - p.x) < 0.3 && Math.abs(c[1]) > DZ; })) d = Math.min(d, e); } const q = d < 1.3 ? 1 : d > 2.1 ? 0 : p.but || 0; if (q && !p.but) bruit('porte', p.x, p.z, 0.8); else if (!q && p.but) bruit('ferme', p.x, p.z, 0.7); p.but = q; p.a += (q - p.a) * (1 - Math.exp(-dt * 7)); p.v.rotation.y = p.a * 1.5; }
    for (const p of L.gens) {
      const dx = pose.x - p.x, dz = pose.z - p.z, pres = Math.hypot(dx, dz) < 4.5, e = Math.atan2(Math.sin(Math.atan2(dx, dz) - p.cap), Math.cos(Math.atan2(dx, dz) - p.cap)), but = pres && Math.abs(e) < 1.9 ? clamp(e, -1.05, 1.05) : Math.sin(t * 0.3 + p.ph) * 0.25, q = 1 - Math.exp(-dt * 4), parle = discute === p && t < parleJusqua;
      p.tete.rotation.y += (but - p.tete.rotation.y) * q; p.tete.rotation.x = Math.sin(t * 1.1 + p.ph) * 0.02 + (parle ? Math.sin(t * 5.2) * 0.035 : 0); if (!calme) { p.buste.scale.y = 1 + Math.sin(t * 1.5 + p.ph) * 0.0028; p.buste.rotation.z = Math.sin(t * 0.55 + p.ph) * 0.008; }
      p.bouche.visible = parle; p.bouche.scale.y = parle ? 0.35 + Math.abs(Math.sin(t * 11) + Math.sin(t * 17.3)) * 0.38 : 0.28;
    }
    const a = L.asc; if (a) { const ab = Math.max(a.but, a.passe || 0); if (a.passe && !a.av && !a.but) bruit('ding', a.x, a.z, 0.7); if ((a.passe || 0) !== (a.av || 0) && !a.but) bruit('ascenseur', a.x, a.z, 0.8); a.av = a.passe || 0; a.a += (ab - a.a) * (1 - Math.exp(-dt * 3.2)); for (const p of a.p) p.position.x = p.userData.s * (0.31 + 0.56 * a.a) , p.visible = a.a < 0.985; }
    if (niveau === 'etage') for (const p of gens) if (p.appel) L.lampes[p.k].material.color.set(Math.sin(t * 6) > 0 ? '#ff3b2f' : '#7a221c');
    // Ce que je vise : le plus près du centre du regard, à portée
    let mieux = null, note = 0.72; const fx = -Math.sin(pose.lacet), fz = -Math.cos(pose.lacet);
    if (!gel) for (const p of L.pts) { if (p.si && !p.si()) continue; const dx = p.x - pose.x, dz = p.z - pose.z, q = Math.hypot(dx, dz); if (q > p.r) continue; const n = q < 0.25 ? 1 : (dx * fx + dz * fz) / q; if (n > note) { note = n; mieux = p; } }
    if (mieux !== vise || (mieux && $agir.dataset.t !== mieux.nom())) { vise = mieux; $agir.hidden = !mieux; if (mieux) { $agir.dataset.t = mieux.nom(); $agir.textContent = mieux.nom(); if (!tactile) { const k = document.createElement('kbd'); k.textContent = 'E'; $agir.append(' ', k); } } }
    bouton.visible = !!mieux; if (mieux) { bouton.position.set(mieux.x, mieux.y, mieux.z); bouton.scale.setScalar(0.085 + Math.sin(t * 4) * 0.008); }
  }
  function image1() {
    if (!vivant) return; if (!boite.isConnected) return dispose(); // l'écran a changé : on libère tout
    raf = requestAnimationFrame(image1); const m = performance.now(), brut = m - dernier; dernier = m; etape(Math.min(brut / 1000, 0.1)); rendu.render(scene, cam);
    // Si ça rame, on baisse la netteté plutôt que la fluidité
    if (brut < 400) { lent += brut; if (++compte === 45) { const moy = lent / 45; lent = compte = 0; if (moy > 25) { if (nettete > 0.8) { nettete = Math.max(0.75, nettete - 0.25); rendu.setPixelRatio(nettete); taille(); } else if (moy > 45 && !lentDit) { lentDit = true; if (on.lent) on.lent(); } } } }
  }
  function taille() { const w = boite.clientWidth || 1, h = boite.clientHeight || 1; rendu.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 76 : 60; cam.updateProjectionMatrix(); }
  const ro = new ResizeObserver(() => { taille(); if (vivant) rendu.render(scene, cam); }); ro.observe(boite); taille();
  function dispose() {
    if (!vivant) return; vivant = false; cancelAnimationFrame(raf); ro.disconnect(); if (sons) sons.stop(); removeEventListener('pointerdown', reveil); removeEventListener('keydown', reveil); removeEventListener('keydown', bas); removeEventListener('keyup', haut); removeEventListener('blur', lache); if (document.pointerLockElement === dom) document.exitPointerLock();
    scene.traverse(o => { o.geometry && o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => { m.map && m.map.dispose(); m.dispose(); }); }); scene.environment.dispose(); pm.dispose(); rendu.dispose(); rendu.forceContextLoss(); hud.remove(); dom.remove();
  }
  image1();
  // Commencer ou finir une discussion ; bouge(ms) anime la bouche pendant la réponse
  const parle = id => { discute = id ? Object.values(niveaux).flatMap(q => q.gens).find(q => q.id === id) || null : null; if (!id) pose.tangage = clamp(pose.tangage, -0.15, 0.15); }, bouge = ms => { parleJusqua = t + ms / 1000; };
  // Surprises : lumière qui baisse, visiteur qui tombe
  const lumiere = v => { rendu.toneMappingExposure = 1.02 * v; lueur.color.setScalar(v); };
  const tombe = v => { const L = niveaux[niveau]; if (!v) { for (const n in niveaux) for (const p of niveaux[n].passants) if (p.chute) { p.chute = false; p.g.rotation.x = 0; p.g.position.y = 0; p.attente = 2; } return true; } const l = L.passants.filter(p => p.civil && !p.cache).sort((a, b) => Math.hypot(a.x - pose.x, a.z - pose.z) - Math.hypot(b.x - pose.x, b.z - pose.z)), p = l[0]; if (!p) return false; p.chute = true; p.attente = 1e9; p.v = 0; p.g.rotation.x = -PI / 2; p.g.position.y = 0.16; return true; };
  return { lumiere, tombe, maj, aller, dispose, parle, bouge, pose, viser, placer, get niveau() { return niveau; }, get vise() { return vise && vise.id; }, entend, _t: { etape, niveaux, touches, rendu, scene, cam, agir, dessine: () => rendu.render(scene, cam) } };
}

window.Hopital3D = { mount: (...a) => { try { return mount(...a); } catch (e) { console.error('Hôpital 3D indisponible', e); return null; } }, supported, placeLit, DEPART, repousse };
dispatchEvent(new Event('hopital3d-ready'));
