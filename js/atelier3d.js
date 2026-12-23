// Atelier ECG en 3D : la salle (construite avec les outils de js/hopital3d.js), le mannequin pour poser les électrodes, et le cœur transparent où l'on suit le courant.
// Repères du thorax : Thorax (js/atelier.js). Événements électriques : Coeur (js/coeur.js). Tout est modélisé ici, sans fichier 3D.
// window.Atelier3D.pose(boite, { touche, cotes, elec, membres }) → { maj(el, mb), vue(nom), dispose } ; window.Atelier3D.coeur(boite) → { regle(r), maj(t, ev), dispose }
import * as THREE from 'three';
import { RoomEnvironment } from '../vendor/three/jsm/environments/RoomEnvironment.js';
import { roundBox, sweep, loft } from './room3d.js';

const PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z), borne = (x, a, b) => Math.max(a, Math.min(b, x));

// ───────── La salle ─────────
export const ENTREE_ATELIER = { niveau: 'atelier', x: 0.9, z: 0.2, lacet: -PI / 2, tangage: -0.06 };
export function batirAtelier(k, o, on) {
  const { C, H, bloc, met, tube, bille, tache, solide, image, point, batir, mur, sol, plafond, neon, dans, siege, plante, lit, panneau, fenetre, combine } = k, L = 9, Z = 3.5;
  batir('atelier', () => {
    sol(0, -Z, L, Z, '#e9e4da', 1.5); plafond(0, -Z, L, Z); for (const x of [2.4, 6.4]) for (const z of [-1.7, 1.7]) neon(x, z, 1.5, 0.35);
    mur('z', -Z, Z, 0); mur('z', -Z, Z, L); mur('x', 0, L, -Z); mur('x', 0, L, Z);
    dans([0.09, 0, -1.4], [0, PI / 2, 0], () => { bloc(1.0, 2.1, 0.05, C.bois2, [0, 1.06, 0.01], { r: 0.01 }); bloc(0.13, 0.03, 0.04, C.metal, [0.38, 1.02, 0.05]); image(panneau(['Sortie'], '#2f9e5b', '#fff', 256, 80, 50), 0.6, 0.19, [0, 2.3, 0.01]); point('sortie', [0, 1.2, 0.1], () => 'Retourner à l’hôpital', () => on.sortie && on.sortie(), { r: 1.3 }); });
    const titre = (t, x, z, r) => dans([x, 2.46, z], [0, r, 0], () => image(panneau([t], C.vert, '#fff', 512, 90, 46), 1.5, 0.26, [0, 0, 0]));

    // Lire : une table lumineuse sous un grand tracé
    dans([3, 0, -Z + 0.09], [0, 0, 0], () => {
      const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 536; const g = cv.getContext('2d'); g.fillStyle = '#fff8f6'; g.fillRect(0, 0, 1024, 536); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
      bloc(2.32, 1.24, 0.05, C.sombre, [0, 1.68, 0.01], { r: 0.02 }); image(tx, 2.22, 1.14, [0, 1.68, 0.04]); if (o.trace) { const c2 = document.createElement('canvas'); Promise.resolve(o.trace(c2, 1024)).then(() => { if (c2.width > 10) { g.drawImage(c2, 0, 0, 1024, 536); tx.needsUpdate = true; } }); }
      bloc(2.3, 0.05, 0.8, C.blanc, [0, 0.78, 0.5], { r: 0.015 }); bloc(1.5, 0.012, 0.55, '#fffdf2', [0, 0.812, 0.5], { lot: 'lueur' }); for (const s of [-1.05, 1.05]) bloc(0.06, 0.76, 0.7, C.metal, [s, 0.38, 0.5]); solide(-1.2, 0, 1.2, 0.95); siege(-0.4, 1.4, PI, C.ciel); solide(-0.65, 1.15, -0.15, 1.65);
      for (const s of [-1, 1]) met('dur', tube(0.006, 0.24), C.metal, [0.35 + s * 0.045, 0.83, 0.5], { rot: [PI / 2 - 0.05, 0, s * 0.38] }); met('dur', bille(0.018, 10), C.sombre, [0.35, 0.84, 0.39]);
      point('l-lire', [0, 1.1, 0.7], () => 'Lire des tracés au compas', () => on.lieu('lire'), { r: 2.4 });
    });
    titre('Lire', 3, -Z + 0.1, 0);

    // Trier : un bureau, une pile, une horloge et un téléphone
    dans([6.7, 0, -Z + 0.09], [0, 0, 0], () => {
      bloc(1.9, 0.05, 0.8, C.bois, [0, 0.76, 0.5], { r: 0.015 }); for (const s of [-0.88, 0.88]) bloc(0.05, 0.74, 0.7, C.blanc, [s, 0.37, 0.5]); solide(-1, 0, 1, 0.95); siege(0, 1.4, PI, C.sombre); solide(-0.25, 1.15, 0.25, 1.65);
      for (let i = 0; i < 10; i++) bloc(0.42, 0.006, 0.3, i % 2 ? '#fff4f0' : '#fbe3dc', [-0.25 + (i % 3) * 0.012, 0.79 + i * 0.0065, 0.5 + (i % 4) * 0.008], { rot: [0, (i % 5 - 2) * 0.03, 0] }); ['#d8342b', '#e08a1e', '#2a9a4a'].forEach((c, i) => bloc(0.3, 0.05, 0.22, c, [0.55, 0.8 + i * 0.062, 0.45], { r: 0.01 })); combine([-0.72, 0.785, 0.5], 0.2);
      met('dur', tube(0.2, 0.04, 0.2, 40), C.sombre, [0, 1.95, 0.02], { rot: [PI / 2, 0, 0] }); met('dur', tube(0.18, 0.01, 0.18, 40), '#ffffff', [0, 1.95, 0.045], { rot: [PI / 2, 0, 0] }); bloc(0.012, 0.12, 0.006, C.sombre, [0, 2.0, 0.055]); bloc(0.09, 0.012, 0.006, '#d8342b', [0.045, 1.95, 0.056]);
      point('l-pile', [0, 1.0, 0.6], () => 'Trier la pile en cinq minutes', () => on.lieu('pile'), { r: 2.4 });
    });
    titre('Trier', 6.7, -Z + 0.1, 0);

    // Poser : un mannequin sur sa table et l'appareil
    dans([3, 0, Z - 1.35], [0, PI, 0], () => { lit({ peau: '#dcb698', cheveux: '#5b4636', tenue: '#bcd9ea', dort: true }); solide(-0.55, -1.2, 0.55, 1.15); });
    dans([4.15, 0, Z - 1.6], [0, PI - 0.4, 0], () => { met('dur', tube(0.03, 0.9), C.metal, [0, 0.47, 0]); met('dur', tube(0.24, 0.05), C.sombre, [0, 0.05, 0]); bloc(0.46, 0.1, 0.36, C.blanc, [0, 0.96, 0], { r: 0.02 }); bloc(0.4, 0.28, 0.03, C.sombre, [0, 1.17, -0.14], { r: 0.012, rot: [-0.2, 0, 0] }); bloc(0.34, 0.22, 0.006, '#9fe6c4', [0, 1.172, -0.12], { lot: 'lueur', rot: [-0.2, 0, 0] }); ['#d8342b', '#e9b90c', '#2a9a4a', '#22282b'].forEach((c, i) => met('dur', bille(0.026, 10), c, [-0.15 + i * 0.1, 1.03, 0.1])); solide(-0.25, -0.2, 0.25, 0.2); });
    point('l-pose', [3, 1.0, Z - 1.8], () => 'Poser les électrodes', () => on.lieu('pose'), { r: 2.5 }); titre('Poser', 3, Z - 0.1, PI);

    // Dérégler : un grand cœur sur son socle
    dans([6.7, 0, Z - 1.1], [0, PI, 0], () => {
      met('dur', tube(0.42, 0.7, 0.38, 32), C.blanc, [0, 0.35, 0]); met('dur', tube(0.4, 0.04, 0.4, 32), C.vert, [0, 0.72, 0]); met('dur', tube(0.02, 0.25), C.metal, [0, 0.85, 0]); tache(1.3, 1.3, 0, 0); solide(-0.45, -0.45, 0.45, 0.45);
      met('dur', bille(0.2, 24), '#c23b3b', [0.05, 1.17, 0], { s: [0.95, 1.25, 0.9], rot: [0, 0, 0.45] }); met('dur', bille(0.18, 24), '#a8354a', [-0.08, 1.2, 0.05], { s: [0.95, 1.1, 0.9], rot: [0, 0, 0.35] }); met('dur', bille(0.11, 18), '#b34a5e', [-0.17, 1.4, 0]); met('dur', bille(0.11, 18), '#cf5a5a', [0.1, 1.42, -0.06]);
      met('dur', new THREE.TorusGeometry(0.1, 0.038, 14, 26, PI * 1.05), '#d9534f', [0.02, 1.53, -0.02], { rot: [0, 0.5, -0.05] }); met('dur', tube(0.032, 0.24), '#5a78c4', [-0.18, 1.55, -0.02]);
    });
    point('l-coeur', [6.7, 1.3, Z - 1.1], () => 'Dérégler un cœur', () => on.lieu('coeur'), { r: 2.5 }); titre('Dérégler', 6.7, Z - 0.1, PI);
    dans([L - 0.09, 0, 0], [0, -PI / 2, 0], () => fenetre(0, 0.02, 2.2, 1.2)); plante(L - 0.5, -2.9, 1); solide(L - 0.75, -3.2, L - 0.25, -2.6); plante(L - 0.5, 2.9, 0.9); solide(L - 0.75, 2.6, L - 0.25, 3.2);
  });
  return { maj() {}, vit() {} };
}

// ───────── Petite scène commune au mannequin et au cœur ─────────
export function scene3d(boite, { fond, fov = 32, yaw = [-1.9, 2.2], doigt }) {
  if (!(window.Room3D && window.Room3D.supported())) return null; let rendu; try { rendu = new THREE.WebGLRenderer({ antialias: true }); } catch { return null; }
  rendu.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); rendu.toneMapping = THREE.ACESFilmicToneMapping; rendu.toneMappingExposure = 1; const dom = rendu.domElement; dom.style.touchAction = 'none'; dom.style.display = 'block'; boite.appendChild(dom);
  const sc = new THREE.Scene(); sc.background = new THREE.Color(fond); const pm = new THREE.PMREMGenerator(rendu); sc.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; sc.environmentIntensity = 0.4;
  sc.add(new THREE.HemisphereLight('#fff6ea', '#b6c4c8', 0.9)); const s1 = new THREE.DirectionalLight('#fff0dc', 1.7); s1.position.set(1.5, 2.2, 2.4); const s2 = new THREE.DirectionalLight('#cfe4ff', 0.6); s2.position.set(-2, 0.6, 1); sc.add(s1, s2);
  const cam = new THREE.PerspectiveCamera(fov, 1, 0.02, 30), vue = { c: V(0, 0, 0), d: 1, a: 0, h: 0.05 }, but = { c: V(0, 0, 0), d: 1, a: 0, h: 0.05 }; let vivant = true, sale = true, avant = null, raf = 0; const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const place = () => { cam.position.set(vue.c.x + Math.sin(vue.a) * Math.cos(vue.h) * vue.d, vue.c.y + Math.sin(vue.h) * vue.d, vue.c.z + Math.cos(vue.a) * Math.cos(vue.h) * vue.d); cam.lookAt(vue.c); };
  const taille = () => { const w = boite.clientWidth || 1, h = boite.clientHeight || 1; rendu.setSize(w, h, false); dom.style.width = '100%'; dom.style.height = '100%'; cam.aspect = w / h; cam.updateProjectionMatrix(); sale = true; };
  const avance = () => { const q = calme ? 1 : 0.16; let e = 0; for (const n of ['d', 'a', 'h']) { const x = but[n] - vue[n]; vue[n] += x * q; e += Math.abs(x); } e += vue.c.distanceTo(but.c); vue.c.lerp(but.c, q); if (e > 1e-4) sale = true; };
  const image = () => { if (!vivant) return; if (!boite.isConnected) return api.dispose(); raf = requestAnimationFrame(image); if (document.hidden) return; avance(); if (sale) { sale = false; place(); if (api.avant) api.avant(vue.a); rendu.render(sc, cam); } };
  const pts = new Map(); let bouge = 0, ecart0 = 0;
  dom.onpointerdown = e => { dom.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 1) bouge = 0; else bouge = 99; ecart0 = 0; };
  dom.onpointermove = e => { const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; if (pts.size === 2) { pts.set(e.pointerId, [e.clientX, e.clientY]); const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (ecart0) but.d = borne(but.d * ecart0 / d, api.dmin, api.dmax); ecart0 = d; return; } bouge += Math.abs(dx) + Math.abs(dy); if (bouge < 7) return; pts.set(e.pointerId, [e.clientX, e.clientY]); but.a = borne(but.a - dx * 0.008, yaw[0], yaw[1]); but.h = borne(but.h + dy * 0.005, -0.5, 0.9); };
  dom.onpointerup = e => { const seul = pts.size === 1; pts.delete(e.pointerId); if (seul && bouge < 7 && doigt) { const r = dom.getBoundingClientRect(), rc = new THREE.Raycaster(); place(); cam.updateMatrixWorld(); rc.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), cam); doigt(rc); } }; dom.onpointercancel = e => pts.delete(e.pointerId);
  dom.addEventListener('wheel', e => { e.preventDefault(); but.d = borne(but.d * (1 + e.deltaY * 0.001), api.dmin, api.dmax); }, { passive: false });
  const ro = new ResizeObserver(taille); ro.observe(boite);
  const api = { sc, cam, dom, but, vue, dmin: 0.3, dmax: 4, salit: () => { sale = true; }, saute: () => { Object.assign(vue, { d: but.d, a: but.a, h: but.h }); vue.c.copy(but.c); sale = true; }, dessine: () => { place(); rendu.render(sc, cam); },
    dispose() { if (!vivant) return; vivant = false; cancelAnimationFrame(raf); ro.disconnect(); sc.traverse(x => { if (x.geometry) x.geometry.dispose(); if (x.material) [].concat(x.material).forEach(m => { if (m.map) m.map.dispose(); m.dispose(); }); }); sc.environment.dispose(); pm.dispose(); rendu.dispose(); rendu.forceContextLoss(); dom.remove(); } };
  taille(); requestAnimationFrame(image); return api;
}
export const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, ...o });
const etiquette = (t, fond) => { const cv = document.createElement('canvas'); cv.width = cv.height = 96; const g = cv.getContext('2d'); g.fillStyle = fond; g.beginPath(); g.arc(48, 48, 46, 0, 7); g.fill(); g.lineWidth = 5; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = fond === '#e9b90c' ? '#20262c' : '#fff'; g.font = '700 46px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 48, 51); const x = new THREE.CanvasTexture(cv); x.colorSpace = THREE.SRGBColorSpace; return x; };

// ───────── Le mannequin ─────────
export function pose(boite, o) {
  const T = window.Thorax, PEAU = '#d9b598'; let S = null;
  const cibles = [];
  S = scene3d(boite, { fond: '#dfeaea', yaw: o.yaw, doigt: rc => { const h = rc.intersectObjects(cibles, false).find(x => !(x.object.material.opacity < 0.5)); if (!h) return; const q = h.object.userData; if (q.m) return o.touche({ m: q.m }); if (q.thorax) { const p = h.point; o.touche({ a: T.angle(p.x, p.y, p.z), y: p.y }); } } }); if (!S) return null;
  const { sc } = S, peau = mat(PEAU, { roughness: 0.62 }), tissu = mat('#4f7d8c', { roughness: 0.9 }), aj = (g, m, d) => { const x = new THREE.Mesh(g, m); if (d) { x.userData = d; } if (d !== null) cibles.push(x); sc.add(x); return x; };
  // Le torse suit exactement la surface de Thorax.pos : ce que l'on touche est ce que l'on voit
  const N = 96, R = 90, pos = [], idx = []; for (let j = 0; j <= R; j++) { const y = -0.34 + j / R * 0.76; for (let i = 0; i <= N; i++) pos.push(...T.pos(-180 + i / N * 360, y)); } for (let j = 0; j < R; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const gt = new THREE.BufferGeometry(); gt.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gt.setIndex(idx); gt.computeVertexNormals(); aj(gt, new THREE.MeshStandardMaterial({ color: PEAU, roughness: 0.62, side: THREE.DoubleSide }), { thorax: true });
  const surf = (a, y, e = 0) => { const p = V(...T.pos(a, y)), u = V(...T.pos(a + 1, y)).sub(V(...T.pos(a - 1, y))), w = V(...T.pos(a, y + 0.004)).sub(V(...T.pos(a, y - 0.004))), n = u.cross(w).normalize(); return { p: p.addScaledVector(n, e), n }; };
  // Relief visible : clavicules, bord du sternum
  for (const s of [-1, 1]) aj(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([9, 22, 38, 52].map((a, i) => surf(s * a, T.CLAV + [-0.004, 0.004, 0.006, 0][i], -0.001).p)), 24, 0.0075, 10), peau, { thorax: true });
  aj(new THREE.SphereGeometry(0.062, 24, 18).scale(1, 0.55, 0.9).translate(0, 0.42, 0), peau, {}); aj(new THREE.CylinderGeometry(0.052, 0.058, 0.13, 24).translate(0, 0.475, -0.005), peau, {});
  aj(new THREE.SphereGeometry(0.098, 32, 24).scale(0.86, 1.16, 1), peau, {}).position.set(0, 0.625, 0.008); aj(new THREE.SphereGeometry(0.016, 12, 10).scale(0.8, 1.2, 1), peau, {}).position.set(0, 0.615, 0.106); for (const s of [-1, 1]) { aj(new THREE.SphereGeometry(0.02, 12, 10).scale(0.5, 1.1, 0.8), peau, {}).position.set(s * 0.086, 0.62, 0); aj(new THREE.TorusGeometry(0.013, 0.0016, 6, 14, PI), mat('#5a4036'), null).position.set(s * 0.034, 0.638, 0.092); sc.children[sc.children.length - 1].rotation.z = PI; }
  aj(new THREE.SphereGeometry(0.101, 30, 20, 0, PI * 2, 0, PI * 0.42).scale(0.88, 1.16, 1.02), mat('#4a3a30', { roughness: 0.9 }), {}).position.set(0, 0.634, 0.01);
  // Bras un peu écartés pour laisser voir l'aisselle, jambes, short
  const brasG = mat(PEAU, { roughness: 0.62, transparent: true });
  for (const s of [-1, 1]) {
    const peauB = s > 0 ? brasG : peau, cote = s < 0 ? 'RA' : 'LA', ep = V(s * 0.168, 0.332, -0.005), co = V(s * 0.31, 0.10, -0.01), po = V(s * 0.395, -0.125, 0.045);
    aj(new THREE.SphereGeometry(0.058, 24, 18), peauB, {}).position.copy(ep); aj(sweep([ep, ep.clone().lerp(co, 0.5), co], [0.054, 0.046, 0.039], 14, 18), peauB, {}); aj(sweep([co, co.clone().lerp(po, 0.5), po], [0.039, 0.036, 0.025], 14, 18), peauB, { m: cote });
    aj(new THREE.SphereGeometry(0.036, 18, 14).scale(0.72, 1.25, 0.5), peauB, { m: cote }).position.set(s * 0.418, -0.185, 0.058); for (let i = 0; i < 4; i++) aj(new THREE.CapsuleGeometry(0.008, 0.045, 4, 8), peauB, { m: cote }).position.set(s * (0.405 + i * 0.014), -0.245 + Math.abs(i - 1.5) * 0.004, 0.066 - i * 0.004);
    const j = s < 0 ? 'RL' : 'LL', h = V(s * 0.082, -0.36, 0), g = V(s * 0.1, -0.76, 0.012), c = V(s * 0.108, -1.13, -0.008);
    aj(sweep([h, h.clone().lerp(g, 0.5), g], [0.084, 0.072, 0.052], 16, 20), peau, {}); aj(sweep([g, g.clone().lerp(c, 0.4), c], [0.052, 0.05, 0.03], 18, 20), peau, { m: j }); aj(new THREE.SphereGeometry(0.044, 18, 14).scale(0.85, 0.7, 2), peau, { m: j }).position.set(s * 0.112, -1.18, 0.045); aj(sweep([V(s * 0.082, -0.33, 0), V(s * 0.09, -0.46, 0.002), V(s * 0.095, -0.57, 0.006)], [0.095, 0.09, 0.088], 12, 22), tissu, {}); { const o2 = aj(new THREE.TorusGeometry(0.084, 0.0075, 10, 40), tissu, {}); o2.position.set(s * 0.095, -0.572, 0.006); o2.rotation.x = PI / 2; }
  }
  { const y = -0.25; const p = [], ix = []; for (let j = 0; j <= 8; j++) for (let i = 0; i <= 48; i++) { const q = surf(-180 + i * 7.5, y - 0.09 * j / 8 - 0.0, 0.006).p; p.push(q.x, q.y, q.z); } for (let j = 0; j < 8; j++) for (let i = 0; i < 48; i++) { const a = j * 49 + i, b = a + 49; ix.push(a, b, a + 1, a + 1, b, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); const m = tissu.clone(); m.side = THREE.DoubleSide; aj(g, m, {}); aj(new THREE.SphereGeometry(0.16, 28, 16).scale(1, 0.55, 0.64), tissu, {}).position.set(0, -0.34, 0); }
  if (o.cotes) { const os = new THREE.MeshBasicMaterial({ color: '#fffdf5', transparent: true, opacity: 0.55 }), l2 = new THREE.MeshBasicMaterial({ color: '#ffd24a', transparent: true, opacity: 0.8 }); for (let i = 1; i <= 8; i++) for (const s of [-1, 1]) { const p = []; for (let a = 7; a <= 118; a += 6) p.push(surf(s * a, T.cote(i, a), 0.0015).p); aj(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 50, 0.0042, 6), os, null); } aj(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([-6, 0, 6].map(a => surf(a, T.LOUIS, 0.002).p)), 10, 0.0032, 6), l2, null); }
  // De profil, le bras gauche s'efface pour laisser voir l'aisselle
  S.avant = a => { const v = a > 0.55 ? 0.12 : 1; if (brasG.opacity !== v) { brasG.opacity = v; brasG.depthWrite = v === 1; } };
  // Électrodes
  const G = new THREE.Group(); sc.add(G); const MB = { RA: V(-0.386, -0.1, 0.072), LA: V(0.386, -0.1, 0.072), LL: V(0.107, -1.08, 0.036), RL: V(-0.107, -1.08, 0.036) }, disque = (p, n, c, t) => { const g = new THREE.Group(), d = new THREE.Mesh(new THREE.CylinderGeometry(0.0125, 0.0135, 0.004, 26), mat('#f4f6f6')), x = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0095, 0.006, 24), mat(c)); x.position.y = 0.004; const m = new THREE.Mesh(new THREE.CircleGeometry(0.0085, 26), new THREE.MeshBasicMaterial({ map: etiquette(t, c), transparent: true })); m.position.y = 0.0074; m.rotation.x = -PI / 2; g.add(d, x, m); g.position.copy(p); g.quaternion.setFromUnitVectors(V(0, 1, 0), n); return g; };
  // L'étiquette reste droite : on tourne le disque autour de sa normale
  const droit = (g, n) => { const h = V(0, 1, 0).addScaledVector(n, -n.y).normalize(), x = h.clone().cross(n).normalize(); g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, n, h.clone().negate())); };
  const maj = (el, mb) => { while (G.children.length) { const c = G.children.pop(); c.traverse(x => { if (x.geometry) x.geometry.dispose(); if (x.material) { if (x.material.map) x.material.map.dispose(); x.material.dispose(); } }); }
    el.forEach((p, i) => { if (!p) return; const { p: q, n } = surf(p.a, p.y, 0.002), d = disque(q, n, o.elec[i], String(i + 1)); droit(d, n); G.add(d); });
    for (const k in mb) if (mb[k]) { const p = MB[mb[k]], n = V(0, 0.05, 1).normalize(), d = disque(p, n, o.membres[k][2], ''); d.scale.setScalar(2); droit(d, n); G.add(d); } S.salit(); };
  const vues = { thorax: [[0, 0.17, 0], 1.02, 0, 0.04], gauche: [[0.02, 0.16, 0], 1.02, 1.05, 0.04], corps: [[0, -0.28, 0], 3.7, 0, 0.02] };
  const vue = n => { const [c, d, a, h] = vues[n], f = S.cam.aspect < 0.85 ? 1.25 : 1; S.but.c.set(...c); S.but.d = d * f; S.but.a = a; S.but.h = h; }; S.dmin = 0.35; S.dmax = 4.8; vue('thorax'); S.saute();
  return { maj, vue: n => vue(n), dispose: S.dispose, _t: S };
}

// ───────── Le cœur : muscle transparent, réseau du courant en perles qui s'allument ─────────
function coeur(boite) {
  const S = scene3d(boite, { fond: '#10191c', fov: 34, yaw: [-3, 3] }); if (!S) return null; const { sc } = S, g0 = new THREE.Group(); sc.add(g0);
  const chair = (c, op = 0.34) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.45, transparent: true, opacity: op, depthWrite: false, emissive: '#ff8a5c', emissiveIntensity: 0, side: THREE.FrontSide }), bosse = (r, p, s, rot, c, op) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 44, 32), chair(c, op)); m.position.set(...p); m.scale.set(...s); m.rotation.set(...rot); m.userData.s = s; g0.add(m); return m; };
  // Vu de face : la droite du patient est à gauche de l'image
  const VG = bosse(0.3, [0.13, -0.17, -0.03], [0.86, 1.28, 0.86], [0.1, 0, 0.5], '#c8453f'), VD = bosse(0.29, [-0.08, -0.13, 0.09], [0.92, 1.14, 0.74], [0.1, 0.15, 0.42], '#a63c55'), OD = bosse(0.175, [-0.27, 0.2, 0], [0.95, 1.1, 0.95], [0, 0, 0.1], '#b8566a'), OG = bosse(0.165, [0.13, 0.25, -0.14], [1.2, 0.88, 0.85], [0, 0, -0.1], '#cc5f55');
  const vais = (p, r, c, op = 0.55) => { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(q => V(...q))), 40, r, 18), mat(c, { transparent: op < 1, opacity: op, depthWrite: op === 1 })); g0.add(m); return m; };
  vais([[0.0, 0.14, -0.02], [-0.03, 0.36, -0.01], [0.02, 0.52, -0.05], [0.14, 0.53, -0.14], [0.2, 0.4, -0.22], [0.2, 0.1, -0.27]], 0.06, '#d9534f'); vais([[-0.05, 0.12, 0.13], [0.04, 0.3, 0.1], [0.12, 0.42, 0.0], [0.2, 0.44, -0.08]], 0.056, '#5a78c4'); vais([[-0.28, 0.3, -0.02], [-0.27, 0.58, -0.03]], 0.05, '#5a78c4'); vais([[-0.27, 0.08, -0.04], [-0.24, -0.18, -0.12], [-0.22, -0.42, -0.14]], 0.05, '#5a78c4');
  // Artères coronaires, dessinées sur la surface
  const surface = (p, e = 0.004) => { const rc = new THREE.Raycaster(), o = V(p[0], p[1], p[2]).multiplyScalar(3), c = V(0.02, 0, 0); g0.updateMatrixWorld(true); rc.set(o, c.clone().sub(o).normalize()); const h = rc.intersectObjects([VG, VD, OD, OG], false)[0]; return h ? h.point.addScaledVector(rc.ray.direction, -e) : V(...p); };
  const art = pts => { const q = pts.map(p => surface(p)); return new THREE.CatmullRomCurve3(q); }, A = { iva: art([[0.07, 0.17, 0.25], [0.1, 0.02, 0.3], [0.16, -0.14, 0.28], [0.22, -0.3, 0.2], [0.26, -0.45, 0.08]]), cd: art([[-0.09, 0.17, 0.24], [-0.22, 0.05, 0.25], [-0.33, -0.05, 0.12], [-0.28, -0.22, -0.05], [-0.1, -0.35, -0.2]]), cx: art([[0.07, 0.17, 0.25], [0.24, 0.12, 0.18], [0.38, 0.04, 0.02], [0.4, -0.12, -0.12], [0.3, -0.25, -0.22]]) }, tuy = {};
  for (const k in A) { const m = (a, b) => { const p = []; for (let i = 0; i <= 14; i++) p.push(A[k].getPoint(a + (b - a) * i / 14)); const x = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 40, 0.0105, 10), mat('#ff4d43', { roughness: 0.4 })); g0.add(x); return x; }; tuy[k] = [m(0, 0.36), m(0.36, 1)]; const b = new THREE.Mesh(new THREE.SphereGeometry(0.021, 14, 12), mat('#20262c')); b.position.copy(A[k].getPoint(0.36)); b.visible = false; g0.add(b); tuy[k].push(b); }
  const zones = {}; for (const [k, p, r] of [['iva', [0.2, -0.2, 0.16], 0.17], ['cd', [-0.06, -0.36, -0.03], 0.17], ['cx', [0.34, -0.1, -0.12], 0.16]]) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 20), new THREE.MeshBasicMaterial({ color: '#3b2a63', transparent: true, opacity: 0.55, depthWrite: false })); m.position.set(...p); m.visible = false; g0.add(m); zones[k] = m; }
  // Réseau : chaque perle a son retard d'allumage
  const SA = [-0.3, 0.33, 0.06], AV = [-0.05, 0.08, -0.01], HIS = [-0.01, -0.0, 0.0], perles = [], bg = new THREE.SphereGeometry(1, 12, 10);
  const chemin = (nom, pts, n, d0, d1, r = 0.0095) => { const c = new THREE.CatmullRomCurve3(pts.map(p => V(...p))); for (let i = 0; i < n; i++) { const u = n > 1 ? i / (n - 1) : 0, m = new THREE.Mesh(bg, new THREE.MeshBasicMaterial({ color: '#6b7f86', toneMapped: false, depthTest: false, transparent: true })); m.position.copy(c.getPoint(u)); m.scale.setScalar(r); m.renderOrder = 5; g0.add(m); perles.push({ m, nom, d: d0 + (d1 - d0) * u, r, u }); } };
  chemin('sa', [SA, SA], 1, 0, 0, 0.026); chemin('atr', [SA, [-0.24, 0.22, 0.08], AV], 12, 0.005, 0.05); chemin('atr', [SA, [-0.33, 0.16, 0.0], AV], 12, 0.005, 0.055); chemin('atr', [SA, [-0.1, 0.36, -0.06], [0.14, 0.27, -0.1], [0.22, 0.24, -0.1]], 14, 0.01, 0.09); chemin('av', [AV, AV], 1, 0, 0, 0.022); chemin('his', [AV, HIS, [0.02, -0.06, 0.02]], 6, -0.04, -0.025);
  chemin('g', [[0.02, -0.06, 0.02], [0.08, -0.2, 0.05], [0.17, -0.36, 0.05]], 13, -0.024, 0.004); chemin('g', [[0.08, -0.2, 0.05], [0.2, -0.16, 0.08], [0.31, -0.2, 0.02]], 10, -0.01, 0.018); chemin('g', [[0.17, -0.36, 0.05], [0.29, -0.4, -0.02], [0.35, -0.28, -0.06]], 9, 0.006, 0.034);
  chemin('d', [[0.02, -0.06, 0.02], [0.02, -0.2, 0.12], [0.08, -0.37, 0.14]], 13, -0.024, 0.006); chemin('d', [[0.08, -0.37, 0.14], [-0.1, -0.33, 0.17], [-0.24, -0.18, 0.13]], 12, 0.008, 0.036); chemin('kent', [[0.27, 0.19, -0.05], [0.33, 0.09, -0.05], [0.34, -0.04, -0.03]], 8, -0.03, 0.0); { const p = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * PI * 2; p.push([-0.27 + Math.cos(a) * 0.11, 0.19 + Math.sin(a) * 0.13, 0.05]); } chemin('tour', p, 26, 0, 0.2, 0.0085); }
  const coupe = p => { const g = new THREE.Group(); for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.014, 0.014), new THREE.MeshBasicMaterial({ color: '#ff3b30', toneMapped: false, depthTest: false, transparent: true })); m.rotation.z = s * PI / 4; m.renderOrder = 7; g.add(m); } g.position.set(...p); g.visible = false; g0.add(g); return g; }, X = { g: coupe([0.06, -0.15, 0.045]), d: coupe([0.02, -0.17, 0.1]), av: coupe([-0.04, 0.05, 0]) }, foyer = new THREE.Mesh(bg, new THREE.MeshBasicMaterial({ color: '#ff9d3b', toneMapped: false, depthTest: false, transparent: true })); foyer.position.set(0.25, -0.33, 0.05); foyer.renderOrder = 6; foyer.visible = false; g0.add(foyer);
  let R = {}; const froid = new THREE.Color('#5d7178'), chaud = new THREE.Color('#ffe27a'), mort = new THREE.Color('#39464b'), rouge = new THREE.Color('#ff4d43'), bleu = new THREE.Color('#4a3a55');
  const regle = r => { R = r; for (const k in tuy) { const b = r.art === k; tuy[k][1].material.color.copy(b ? bleu : rouge); tuy[k][2].visible = b; zones[k].visible = b; } X.g.visible = r.br === 'g' && r.ryt !== 'tv'; X.d.visible = r.br === 'd' && r.ryt !== 'tv'; X.av.visible = r.bav === '3' && r.ryt !== 'tv' && r.ryt !== 'fv'; S.salit(); };
  const flash = (x, d = 0.07) => (x < 0 ? 0 : Math.exp(-x / d)), serre = x => (x < 0 || x > 0.42 ? 0 : Math.sin(borne(x / 0.42, 0, 1) * PI) ** 1.3);
  function maj(t, ev) {
    const av = (l, q) => { let b = null; for (const e of l) if (e.t <= t + q) b = e; else break; return b; }, P = ev.P.filter(p => !p.cache), p = av(P, 0), q = av(ev.Q, 0.045), suivQ = ev.Q.find(e => e.t > t), xp = p ? t - p.t : 9, xq = q ? t - q.t : 9, forme = q ? q.forme : 'fin', ventr = forme === 'ventr' || forme === 'ventr2', fa = R.ryt === 'fa', fv = R.ryt === 'fv', fl = R.ryt === 'flutter';
    for (const z of perles) { let f = 0, off = false; const k = z.nom;
      if (k === 'sa') f = fa || fl || fv ? 0 : flash(xp, 0.12); else if (k === 'atr') f = fa ? (Math.sin(t * 41 + z.u * 23 + z.d * 900) > 0.55 ? 0.8 : 0) : fl || fv ? 0 : flash(xp - z.d); else if (k === 'tour') { off = !fl; f = fl ? flash((((t + 0.4) - z.d) % 0.2 + 0.2) % 0.2, 0.035) : 0; }
      else if (k === 'av') { const at = suivQ && !['ventr', 'ventr2'].includes(suivQ.forme) && R.bav !== '3'; f = fa ? 0.45 : fv ? 0 : xp > 0.045 && xp < 0.045 + (at ? Math.max(0.05, suivQ.t - p.t - 0.08) : 0.14) ? 1 : 0; } else if (k === 'kent') { off = !R.wpw; f = R.wpw && !ventr ? flash(xq - z.d + 0.02) : 0; }
      else f = ventr || fv ? 0 : (k === 'g' && forme === 'bbg' && z.d > -0.016) || (k === 'd' && forme === 'bbd' && z.d > -0.016) ? 0 : flash(xq - z.d);
      z.m.visible = !off; z.m.material.color.copy(((k === 'g' && R.br === 'g') || (k === 'd' && R.br === 'd')) && z.d > -0.016 ? mort : froid).lerp(chaud, f); z.m.scale.setScalar(z.r * (1 + 0.9 * f)); }
    foyer.visible = ventr && R.ryt !== 'fv'; foyer.scale.setScalar(0.018 + 0.03 * flash(xq, 0.14));
    const rg = forme === 'bbg' ? 0.075 : ventr ? 0.03 : 0.015, rd = forme === 'bbd' ? 0.075 : ventr ? 0.09 : 0.02, eg = fv ? 0 : flash(xq - rg, ventr ? 0.12 : 0.08), ed = fv ? 0 : flash(xq - rd, ventr ? 0.12 : 0.08), ea = fa || fv || fl ? 0 : flash(xp - 0.02, 0.09);
    VG.material.emissiveIntensity = 0.75 * eg; VD.material.emissiveIntensity = 0.75 * ed; OD.material.emissiveIntensity = 0.8 * ea; OG.material.emissiveIntensity = 0.8 * (fa || fv || fl ? 0 : flash(xp - 0.05, 0.09));
    const met = (m, c, tr) => { const s = m.userData.s, k = 1 - c + tr; m.scale.set(s[0] * k, s[1] * (1 - c * 0.6 + tr), s[2] * k); }, tr = a => a * (Math.sin(t * 57) + Math.sin(t * 83 + 1)) * 0.5; met(VG, fv ? 0.02 : 0.1 * serre(xq - rg - 0.03), fv ? tr(0.012) : 0); met(VD, fv ? 0.02 : 0.09 * serre(xq - rd - 0.03), fv ? tr(0.014) : 0); const at = fa || fl || fv ? 0 : 0.09 * serre((xp - 0.04) * 1.8); met(OD, at, fa || fl ? tr(0.012) : 0); met(OG, at, fa || fl ? tr(0.012) : 0);
    S.salit();
  }
  S.but.c.set(0.02, 0.05, 0); S.but.d = 1.95; S.but.a = 0; S.but.h = 0.04; S.dmin = 0.9; S.dmax = 3.2; S.saute();
  return { regle, maj, dispose: S.dispose, _t: S };
}
window.Atelier3D = { pose: (...a) => { try { return pose(...a); } catch (e) { console.error('Mannequin 3D indisponible', e); a[0].innerHTML = ''; return null; } }, coeur: (...a) => { try { return coeur(...a); } catch (e) { console.error('Cœur 3D indisponible', e); a[0].innerHTML = ''; return null; } } };
