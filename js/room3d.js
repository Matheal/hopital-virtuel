// Chambre d'hôpital 3D stylisée : patient entier, matériel, examen au clic. Tout est modélisé ici, sans fichier 3D.
// window.Room3D.mount(container, opts) → { update, talk, talkFor, setTool, setView, showHints, dispose }
// Repère du patient : +x = SA gauche, +y = vers la tête, +z = devant lui.
import * as THREE from 'three';
import { RoomEnvironment } from '../vendor/three/jsm/environments/RoomEnvironment.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (dt, speed) => 1 - Math.exp(-dt * speed);
const gauss = (d, w) => Math.exp(-(d * d) / (2 * w * w));

// Foyers en coordonnées du tronc (mètres). r = tolérance de placement.
const HEART = {
  aortique: { x: -0.036, y: 0.402 }, pulmonaire: { x: 0.036, y: 0.402 },   // 2e espace intercostal, bord du sternum
  tricuspide: { x: 0.03, y: 0.312 }, mitral: { x: 0.098, y: 0.285 },       // bas du sternum à gauche ; 5e espace, ligne médio-claviculaire
};
const LUNG = {
  sommetD: { x: -0.085, y: 0.41 }, sommetG: { x: 0.085, y: 0.41 }, moyenD: { x: -0.085, y: 0.31 }, moyenG: { x: 0.085, y: 0.31 },
  baseD: { x: -0.085, y: 0.21 }, baseG: { x: 0.085, y: 0.21 },
};
const R_HEART = 0.034, R_LUNG = 0.055, HOLD = 1.6;

const VIEWS = {
  ensemble: { t: [0.02, 1.12, -0.25], th: -0.42, ph: 1.12, r: 2.75 },
  visage: { t: [0, 1.36, -0.40], th: -0.18, ph: 1.12, r: 0.92 },
  thorax: { t: [0, 1.06, -0.13], th: -0.12, ph: 0.92, r: 0.98 },
  dos: { t: [0, 1.10, -0.02], th: -2.98, ph: 1.16, r: 1.18, sit: true },
  ventre: { t: [0, 0.96, 0.03], th: -0.35, ph: 0.82, r: 0.95 },
  bras: { t: [0, 0.98, 0.02], th: -0.02, ph: 0.72, r: 1.35 },
  jambes: { t: [0, 0.85, 0.5], th: -0.55, ph: 0.95, r: 1.55 },
};

function supported() {
  try { const c = document.createElement('canvas'); return !!c.getContext('webgl2'); } catch { return false; }
}

// ───────── Outils de modélisation ─────────
function roundBox(w, h, d, r = 0.02, seg = 4) {
  const g = new THREE.BoxGeometry(w, h, d, seg * 2, seg * 2, seg * 2), p = g.attributes.position, n = g.attributes.normal, v = V(), c = V();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    // on resserre les points sur les bords pour que l'arrondi soit régulier
    for (const [k, s] of [['x', w], ['y', h], ['z', d]]) { const u = v[k] / (s / 2); v[k] = Math.sign(u) * (Math.abs(u) > 0.99 ? s / 2 : Math.max(0, s / 2 - r * (1 - Math.abs(u)) * 2) * (Math.abs(u) < 0.01 ? 0 : 1)); }
    c.set(clamp(v.x, -w / 2 + r, w / 2 - r), clamp(v.y, -h / 2 + r, h / 2 - r), clamp(v.z, -d / 2 + r, d / 2 - r));
    v.sub(c); if (v.lengthSq() < 1e-12) v.fromBufferAttribute(n, i); v.normalize();
    n.setXYZ(i, v.x, v.y, v.z); p.setXYZ(i, c.x + v.x * r, c.y + v.y * r, c.z + v.z * r);
  }
  return g;
}
// Volume tendu entre des sections : [y, demi-largeur, avant, arrière, décalage z]
function loft(rings, seg = 48, rows = 60, deform) {
  const curve = [0, 1, 2, 3, 4].map(k => rings.map(r => r[k] ?? 0));
  const at = (k, u) => { // Catmull-Rom sur la composante k
    const a = curve[k], f = u * (a.length - 1), i = Math.min(a.length - 2, Math.floor(f)), t = f - i;
    const p0 = a[Math.max(0, i - 1)], p1 = a[i], p2 = a[i + 1], p3 = a[Math.min(a.length - 1, i + 2)];
    return 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t);
  };
  const pos = [], idx = [];
  for (let j = 0; j <= rows; j++) {
    const u = j / rows, y = at(0, u), w = Math.max(0.0005, at(1, u)), f = Math.max(0.0005, at(2, u)), b = Math.max(0.0005, at(3, u)), z0 = at(4, u);
    for (let i = 0; i < seg; i++) {
      const a = i / seg * Math.PI * 2, s = Math.sin(a), c = Math.cos(a);
      const q = V(Math.sign(s) * Math.abs(s) ** 0.88 * w, y, Math.sign(c) * Math.abs(c) ** 0.88 * (c > 0 ? f : b) + z0);
      if (deform) deform(q, a);
      pos.push(q.x, q.y, q.z);
      if (j < rows) { const n = (i + 1) % seg, A = j * seg + i, B = j * seg + n; idx.push(A, B, A + seg, B, B + seg, A + seg); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
// Tube à rayon variable, bouts arrondis : bras, jambes, doigts, cordons…
function sweep(points, radii, seg = 16, rows = 28) {
  const c = new THREE.CatmullRomCurve3(points), pos = [], idx = [], N = rows + 8;
  const fr = c.computeFrenetFrames(rows, false);
  const rad = u => { const f = u * (radii.length - 1), i = Math.min(radii.length - 2, Math.floor(f)), t = f - i, k = t * t * (3 - 2 * t); return lerp(radii[i], radii[i + 1], k); };
  const ring = (o, i, r) => { for (let k = 0; k < seg; k++) { const a = k / seg * Math.PI * 2, q = o.clone().addScaledVector(fr.normals[i], Math.cos(a) * r).addScaledVector(fr.binormals[i], Math.sin(a) * r); pos.push(q.x, q.y, q.z); } };
  for (let j = 0; j < 4; j++) { const a = j / 4 * Math.PI / 2, r = radii[0]; ring(c.getPoint(0).addScaledVector(fr.tangents[0], -Math.cos(a) * r), 0, Math.max(0.0004, Math.sin(a) * r)); }
  for (let j = 0; j <= rows; j++) ring(c.getPoint(j / rows), j, rad(j / rows));
  for (let j = 1; j <= 4; j++) { const a = j / 4 * Math.PI / 2, r = radii[radii.length - 1]; ring(c.getPoint(1).addScaledVector(fr.tangents[rows], Math.sin(a) * r), rows, Math.max(0.0004, Math.cos(a) * r)); }
  for (let j = 0; j < N; j++) for (let i = 0; i < seg; i++) { const n = (i + 1) % seg, A = j * seg + i, B = j * seg + n; idx.push(A, B, A + seg, B, B + seg, A + seg); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

function mount(container, opts = {}) {
  if (!supported()) return null;
  const cfg = opts.config || {}, look = opts.look || {}, on = opts.on || {};
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); } catch { return null; }
  const small = Math.min(innerWidth, innerHeight) < 700;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.75 : 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.92;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);
  const dom = renderer.domElement; dom.style.touchAction = 'none';

  const scene = new THREE.Scene(); scene.background = new THREE.Color('#bfe0dc');
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.42;
  const camera = new THREE.PerspectiveCamera(38, 1, 0.05, 30);

  const pick = []; // objets cliquables
  const mat = (color, rough = 0.75, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra });
  const add = (parent, geo, m, p = [0, 0, 0], o = {}) => {
    const x = new THREE.Mesh(geo, m); x.position.set(...p);
    if (o.rot) x.rotation.set(...o.rot); if (o.scale) x.scale.set(...o.scale);
    x.castShadow = o.cast !== false; x.receiveShadow = true;
    if (o.zone) { x.userData.zone = o.zone; pick.push(x); }
    parent.add(x); return x;
  };
  const cyl = (r, h, r2 = r) => new THREE.CylinderGeometry(r2, r, h, 24), ball = (r, a = 24) => new THREE.SphereGeometry(r, a, Math.round(a * 0.7));

  // ───────── Lumières ─────────
  scene.add(new THREE.HemisphereLight('#fdf6e8', '#6fa39b', 0.75));
  const sun = new THREE.DirectionalLight('#ffe2b8', 2.6); sun.position.set(2.6, 3.4, 2.2); sun.target.position.set(0, 0.8, 0); scene.add(sun, sun.target);
  sun.castShadow = true; sun.shadow.mapSize.setScalar(small ? 1024 : 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.012; sun.shadow.radius = 5;
  Object.assign(sun.shadow.camera, { left: -2.2, right: 2.2, top: 2.2, bottom: -2.2, near: 0.5, far: 9 });
  const fill = new THREE.DirectionalLight('#bfe6ff', 0.55); fill.position.set(-3, 2.4, 2); scene.add(fill);
  const alarm = new THREE.PointLight('#ff3b3b', 0, 4); alarm.position.set(0.9, 1.9, -0.9); scene.add(alarm);

  // ───────── La pièce ─────────
  const C = { wall: '#d9efe9', wall2: '#5fb3a6', trim: '#f7fbf9', wood: '#d9a874', white: '#f6f8f7', teal: '#1f9a8c', coral: '#ff7a63', metal: '#c3ced1', dark: '#24363b' };
  const metal = mat(C.metal, 0.3, { metalness: 0.75 }), white = mat(C.white, 0.5), wood = mat(C.wood, 0.6), teal = mat(C.teal, 0.6), dark = mat(C.dark, 0.5), coral = mat(C.coral, 0.6);
  const floorTex = canvasTex(256, 256, (g, w) => { g.fillStyle = '#e8d9bf'; g.fillRect(0, 0, w, w); g.fillStyle = '#e0cfb2'; g.fillRect(0, 0, w / 2, w / 2); g.fillRect(w / 2, w / 2, w / 2, w / 2); });
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping; floorTex.repeat.set(5, 5);
  add(scene, new THREE.PlaneGeometry(6, 6), mat('#ffffff', 0.55, { map: floorTex }), [0, 0, 0.6], { rot: [-Math.PI / 2, 0, 0], cast: false });
  const wall = (w, p, rot) => {
    const g = new THREE.Group(); g.position.set(...p); g.rotation.y = rot; scene.add(g);
    add(g, new THREE.PlaneGeometry(w, 1.8), mat(C.wall, 0.95), [0, 2.0, 0], { cast: false });
    add(g, new THREE.PlaneGeometry(w, 1.1), mat(C.wall2, 0.9), [0, 0.55, 0], { cast: false });
    add(g, new THREE.BoxGeometry(w, 0.06, 0.03), mat(C.trim, 0.6), [0, 1.1, 0.01], { cast: false });
    add(g, new THREE.BoxGeometry(w, 0.12, 0.03), mat(C.trim, 0.6), [0, 0.06, 0.01], { cast: false });
    return g;
  };
  const back = wall(6, [0, 0, -1.55], 0), left = wall(6, [-2.5, 0, 0.6], Math.PI / 2), right = wall(6, [2.5, 0, 0.6], -Math.PI / 2);
  wall(6, [0, 0, 3.4], Math.PI);
  add(scene, new THREE.PlaneGeometry(6, 6), mat('#f3f7f5', 1), [0, 2.9, 0.6], { rot: [Math.PI / 2, 0, 0], cast: false });
  // Fenêtre avec vue
  const view = canvasTex(512, 384, (g, w, h) => {
    const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#7cc7f2'); s.addColorStop(0.7, '#d8f0f7'); s.addColorStop(1, '#ffe9c7'); g.fillStyle = s; g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff'; for (const [x, y, r] of [[90, 80, 24], [120, 72, 32], [155, 84, 22], [360, 120, 20], [386, 112, 28], [416, 122, 18]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    g.fillStyle = '#9db8c9'; for (const [x, t, b] of [[20, 210, 60], [95, 170, 50], [160, 230, 70], [300, 190, 55], [370, 220, 60], [440, 160, 60]]) { g.fillStyle = '#9db8c9'; g.fillRect(x, t, b, h - t); g.fillStyle = '#ffe9a8'; for (let i = 0; i < 12; i++) if ((i * 7 + x) % 3) g.fillRect(x + 8 + (i % 3) * 15, t + 12 + Math.floor(i / 3) * 24, 8, 12); }
    g.fillStyle = '#5aa86f'; for (let x = 0; x < w; x += 46) { g.beginPath(); g.arc(x, h - 10, 40 + (x * 13 % 17), 0, 7); g.fill(); }
  });
  const win = new THREE.Group(); win.position.set(-1.45, 1.75, 0.02); back.add(win);
  add(win, new THREE.PlaneGeometry(1.15, 0.95), new THREE.MeshBasicMaterial({ map: view, toneMapped: false }), [0, 0, 0], { cast: false });
  for (const [w, h, x, y] of [[1.27, 0.07, 0, 0.5], [1.27, 0.07, 0, -0.5], [0.07, 1.05, -0.6, 0], [0.07, 1.05, 0.6, 0], [0.035, 0.95, 0, 0]]) add(win, roundBox(w, h, 0.06, 0.012, 2), white, [x, y, 0.02]);
  add(win, roundBox(1.36, 0.04, 0.16, 0.012, 2), wood, [0, -0.55, 0.07]);
  // Plante sur le rebord
  add(win, cyl(0.045, 0.1, 0.06), coral, [0.42, -0.48, 0.08]);
  for (let i = 0; i < 9; i++) { const a = i * 2.4, h = 0.13 + (i % 3) * 0.04; add(win, sweep([V(0.42, -0.44, 0.08), V(0.42 + Math.cos(a) * 0.03, -0.44 + h * 0.6, 0.08 + Math.sin(a) * 0.03), V(0.42 + Math.cos(a) * 0.09, -0.44 + h, 0.08 + Math.sin(a) * 0.07)], [0.006, 0.02, 0.003], 8, 10), mat(i % 2 ? '#3f9d63' : '#58b877', 0.7)); }
  // Rideaux
  for (const sx of [-0.74, 0.74]) add(win, loft([[-0.62, 0.13, 0.03, 0.03], [0, 0.10, 0.03, 0.03], [0.6, 0.12, 0.03, 0.03]], 72, 14, (q, a) => { q.z += Math.sin(q.x * 95) * 0.016; }), mat('#ffb59f', 0.9, { side: THREE.DoubleSide }), [sx, 0, 0.09]);
  add(win, cyl(0.012, 1.8), wood, [0, 0.62, 0.09], { rot: [0, 0, Math.PI / 2] });
  // Tête de lit : prises, lampe
  add(back, roundBox(1.5, 0.2, 0.05, 0.02, 3), white, [0.12, 1.42, 0.03]);
  [['#2fbf71', -0.45], ['#f2b441', -0.32], ['#3d8bfd', -0.19], ['#ff6b6b', -0.06]].forEach(([c, x]) => add(back, cyl(0.028, 0.03), mat(c, 0.5), [x + 0.12, 1.42, 0.065], { rot: [Math.PI / 2, 0, 0] }));
  add(back, roundBox(0.55, 0.05, 0.09, 0.02, 3), mat('#fff', 0.4, { emissive: '#fff1d0', emissiveIntensity: 0.9 }), [0.45, 1.56, 0.06], { cast: false });
  // Horloge à l'heure réelle
  const clock = new THREE.Group(); clock.position.set(0.12, 2.12, 0.03); back.add(clock);
  add(clock, cyl(0.16, 0.04), teal, [0, 0, 0], { rot: [Math.PI / 2, 0, 0] }); add(clock, cyl(0.14, 0.045), white, [0, 0, 0.002], { rot: [Math.PI / 2, 0, 0] });
  for (let i = 0; i < 12; i++) add(clock, new THREE.BoxGeometry(0.008, 0.02, 0.004), dark, [Math.sin(i * Math.PI / 6) * 0.115, Math.cos(i * Math.PI / 6) * 0.115, 0.027], { rot: [0, 0, -i * Math.PI / 6], cast: false });
  const hand = (l, w, m) => { const g = new THREE.BoxGeometry(w, l, 0.004); g.translate(0, l / 2, 0); return add(clock, g, m, [0, 0, 0.03], { cast: false }); };
  const hH = hand(0.065, 0.012, dark), hM = hand(0.1, 0.008, dark), hS = hand(0.11, 0.004, coral);
  // Affiche
  const poster = canvasTex(256, 340, (g, w, h) => {
    g.fillStyle = '#fff8ea'; g.fillRect(0, 0, w, h); g.fillStyle = '#ff7a63'; g.beginPath(); g.moveTo(128, 220); g.bezierCurveTo(20, 140, 60, 60, 128, 110); g.bezierCurveTo(196, 60, 236, 140, 128, 220); g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = 7; g.lineJoin = 'round'; g.beginPath(); g.moveTo(52, 150); g.lineTo(100, 150); g.lineTo(114, 118); g.lineTo(134, 184); g.lineTo(148, 150); g.lineTo(204, 150); g.stroke();
    g.fillStyle = '#24363b'; g.font = '700 24px sans-serif'; g.textAlign = 'center'; g.fillText('Lavez-vous', 128, 270); g.fillText('les mains !', 128, 300);
  });
  add(left, roundBox(0.62, 0.82, 0.03, 0.01, 2), wood, [0.75, 1.85, 0.02]); add(left, new THREE.PlaneGeometry(0.55, 0.74), mat('#fff', 0.9, { map: poster }), [0.75, 1.85, 0.037], { cast: false });
  // Gel hydroalcoolique, au mur près du lit
  const sha = new THREE.Group(); sha.position.set(-0.22, 1.70, 0.06); back.add(sha);
  add(sha, roundBox(0.13, 0.24, 0.1, 0.025), white, [0, 0, 0], { zone: 'sha' }); add(sha, roundBox(0.115, 0.12, 0.02, 0.01), mat('#2f9fe0', 0.25), [0, 0.02, 0.05], { zone: 'sha' }); add(sha, roundBox(0.09, 0.03, 0.07, 0.01), teal, [0, -0.12, 0.05], { zone: 'sha' });
  const gel = canvasTex(256, 96, (g, w, h) => { g.fillStyle = '#2f9fe0'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = '700 58px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('GEL', w / 2, h / 2 + 4); });
  add(sha, new THREE.PlaneGeometry(0.108, 0.046), new THREE.MeshBasicMaterial({ map: gel }), [0, 0.03, 0.0612], { cast: false, zone: 'sha' });
  // Table de chevet
  const side = new THREE.Group(); side.position.set(-0.98, 0, -1.1); scene.add(side);
  add(side, roundBox(0.46, 0.68, 0.42, 0.025), wood, [0, 0.38, 0]); for (const y of [0.24, 0.52]) { add(side, roundBox(0.4, 0.23, 0.02, 0.01), mat('#e6bd8d', 0.6), [0, y, 0.21]); add(side, roundBox(0.12, 0.02, 0.02, 0.008), metal, [0, y + 0.05, 0.228]); }
  add(side, cyl(0.032, 0.1, 0.038), mat('#bfe6ff', 0.1, { transparent: true, opacity: 0.55 }), [0.1, 0.77, 0.06]); add(side, cyl(0.03, 0.055, 0.035), mat('#7cc7f2', 0.1, { transparent: true, opacity: 0.7 }), [0.1, 0.75, 0.06], { cast: false });
  add(side, roundBox(0.17, 0.03, 0.12, 0.006), coral, [-0.09, 0.735, 0.03], { rot: [0, 0.4, 0] }); add(side, roundBox(0.15, 0.028, 0.11, 0.006), teal, [-0.09, 0.764, 0.03], { rot: [0, 0.15, 0] });
  // Fauteuil visiteur
  const chair = new THREE.Group(); chair.position.set(1.85, 0, 0.45); chair.rotation.y = -1.1; scene.add(chair);
  add(chair, roundBox(0.62, 0.18, 0.6, 0.07), coral, [0, 0.4, 0]); add(chair, roundBox(0.62, 0.62, 0.17, 0.07), coral, [0, 0.72, -0.27], { rot: [-0.15, 0, 0] });
  for (const x of [-0.33, 0.33]) add(chair, roundBox(0.1, 0.3, 0.56, 0.045), mat('#e9644e', 0.7), [x, 0.52, 0]);
  for (const x of [-0.24, 0.24]) for (const z of [-0.22, 0.22]) add(chair, cyl(0.02, 0.32), wood, [x, 0.16, z]);
  // Pied à perfusion
  const iv = new THREE.Group(); iv.position.set(-0.68, 0, -0.62); scene.add(iv);
  add(iv, cyl(0.013, 1.9), metal, [0, 0.98, 0]); for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5; add(iv, sweep([V(0, 0.09, 0), V(Math.cos(a) * 0.12, 0.075, Math.sin(a) * 0.12), V(Math.cos(a) * 0.22, 0.05, Math.sin(a) * 0.22)], [0.012, 0.011, 0.01], 8, 8), metal); add(iv, ball(0.024, 12), dark, [Math.cos(a) * 0.22, 0.026, Math.sin(a) * 0.22]); }
  add(iv, sweep([V(-0.12, 1.9, 0), V(0, 1.94, 0), V(0.12, 1.9, 0)], [0.008, 0.008, 0.008], 8, 10), metal);
  add(iv, roundBox(0.12, 0.2, 0.045, 0.02), mat('#dff4ff', 0.12, { transparent: true, opacity: 0.72 }), [0.11, 1.77, 0]); add(iv, roundBox(0.075, 0.08, 0.048, 0.008), white, [0.11, 1.78, 0]);

  // ───────── Lit ─────────
  const bed = new THREE.Group(); scene.add(bed);
  add(bed, roundBox(0.98, 0.1, 2.1, 0.035), mat('#e9f1ef', 0.5), [0, 0.5, 0.12]);
  add(bed, roundBox(0.92, 0.13, 1.28, 0.055), mat('#ffffff', 0.9), [0, 0.63, 0.5]);
  for (const x of [-0.4, 0.4]) for (const z of [-0.75, 0.98]) { add(bed, cyl(0.025, 0.36), metal, [x, 0.27, z]); add(bed, cyl(0.06, 0.04), dark, [x, 0.06, z], { rot: [0, 0, Math.PI / 2] }); }
  add(bed, roundBox(0.98, 0.46, 0.06, 0.03), teal, [0, 0.74, 1.19]); add(bed, roundBox(0.7, 0.22, 0.03, 0.02), mat('#e6bd8d', 0.6), [0, 0.76, 1.225]);
  add(bed, roundBox(0.98, 0.62, 0.06, 0.03), teal, [0, 0.8, -0.98]);
  for (const sx of [-1, 1]) { for (const y of [0.76, 0.86]) add(bed, sweep([V(sx * 0.5, y, 0.3), V(sx * 0.5, y, 0.6), V(sx * 0.5, y, 0.92)], [0.013, 0.013, 0.013], 10, 6), metal); for (const z of [0.3, 0.6, 0.92]) add(bed, cyl(0.011, 0.32), metal, [sx * 0.5, 0.7, z]); }
  const rest = new THREE.Group(); rest.position.set(0, 0.6, -0.12); bed.add(rest); // dossier inclinable
  add(rest, roundBox(0.92, 0.88, 0.12, 0.05), mat('#ffffff', 0.9), [0, 0.42, -0.05]);
  const pillow = add(rest, roundBox(0.62, 0.36, 0.16, 0.075, 6), mat('#eaf6ff', 0.95), [0, 0.74, 0.04]);
  // Couverture pliée au pied du lit
  add(bed, roundBox(0.9, 0.07, 0.3, 0.035), mat('#7cc9bd', 0.95), [0, 0.725, 1.0]); add(bed, roundBox(0.88, 0.05, 0.26, 0.025), mat('#a6ddd3', 0.95), [0, 0.775, 1.0]);

  // ───────── Scope ─────────
  const scope = new THREE.Group(); scope.position.set(0.92, 0, -0.98); scope.rotation.y = -0.42; scene.add(scope);
  add(scope, cyl(0.02, 1.3), metal, [0, 0.68, -0.05]); add(scope, cyl(0.2, 0.05, 0.16), dark, [0, 0.04, -0.05]);
  add(scope, roundBox(0.62, 0.45, 0.09, 0.035), white, [0, 1.5, 0], { zone: 'scope' });
  const scr = document.createElement('canvas'); scr.width = 512; scr.height = 352;
  const sg = scr.getContext('2d'), scrTex = new THREE.CanvasTexture(scr); scrTex.colorSpace = THREE.SRGBColorSpace;
  add(scope, new THREE.PlaneGeometry(0.55, 0.378), new THREE.MeshBasicMaterial({ map: scrTex, toneMapped: false }), [0, 1.5, 0.047], { cast: false, zone: 'scope' });
  const bell = document.createElement('canvas'); bell.width = bell.height = 128; const bellTex = new THREE.CanvasTexture(bell); bellTex.colorSpace = THREE.SRGBColorSpace;
  const drawBell = off => { const g = bell.getContext('2d'); g.fillStyle = off ? '#7a2f2f' : '#1c3b40'; g.fillRect(0, 0, 128, 128); g.fillStyle = g.strokeStyle = '#fff'; g.lineWidth = 9; g.lineCap = 'round';
    g.beginPath(); g.moveTo(26, 50); g.lineTo(46, 50); g.lineTo(70, 30); g.lineTo(70, 98); g.lineTo(46, 78); g.lineTo(26, 78); g.closePath(); g.fill(); g.beginPath(); if (off) { g.moveTo(84, 50); g.lineTo(108, 78); g.moveTo(108, 50); g.lineTo(84, 78); } else { g.arc(72, 64, 18, -0.9, 0.9); g.moveTo(94, 34); g.arc(72, 64, 36, -0.9, 0.9); } g.stroke(); bellTex.needsUpdate = true; };
  drawBell(false);
  add(scope, roundBox(0.12, 0.12, 0.06, 0.02), dark, [0.22, 1.215, 0.0], { zone: 'mute' }); add(scope, new THREE.PlaneGeometry(0.095, 0.095), new THREE.MeshBasicMaterial({ map: bellTex, toneMapped: false }), [0.22, 1.215, 0.0315], { cast: false, zone: 'mute' });
  const led = add(scope, ball(0.018, 12), mat('#2fbf71', 0.4, { emissive: '#2fbf71', emissiveIntensity: 1 }), [0, 1.745, 0]);

  // Chariot avec le matériel : cliquer sur un outil le prend en main
  const cart = new THREE.Group(); cart.position.set(-1.12, 0, 0.32); cart.rotation.y = 0.5; scene.add(cart);
  for (const y of [0.28, 0.8]) add(cart, roundBox(0.64, 0.03, 0.42, 0.012), white, [0, y, 0]);
  for (const x of [-0.29, 0.29]) for (const z of [-0.18, 0.18]) { add(cart, cyl(0.012, 0.78), metal, [x, 0.44, z]); add(cart, ball(0.028, 12), dark, [x, 0.03, z]); }
  add(cart, roundBox(0.24, 0.13, 0.18, 0.02), coral, [-0.14, 0.365, 0]); add(cart, roundBox(0.1, 0.03, 0.03, 0.008), white, [-0.14, 0.37, 0.09]); add(cart, roundBox(0.03, 0.1, 0.03, 0.008), white, [-0.14, 0.37, 0.09]);
  add(cart, sweep([V(-0.22, 0.83, 0.06), V(-0.27, 0.83, -0.06), V(-0.16, 0.83, -0.12), V(-0.09, 0.83, -0.02), V(-0.13, 0.83, 0.09)], [0.011, 0.011, 0.011, 0.011, 0.011], 10, 36), dark, [0, 0, 0], { zone: 'tool:stetho' }); add(cart, cyl(0.026, 0.018), metal, [-0.12, 0.835, 0.11], { zone: 'tool:stetho' });
  add(cart, roundBox(0.15, 0.045, 0.09, 0.02), mat('#3d6fb5', 0.85), [0.05, 0.84, -0.08], { zone: 'tool:tensio' }); add(cart, cyl(0.04, 0.02), white, [0.05, 0.873, -0.08], { zone: 'tool:tensio' });
  add(cart, cyl(0.011, 0.13), mat('#f2b441', 0.4), [0.04, 0.83, 0.08], { rot: [0, 0.5, Math.PI / 2], zone: 'tool:lampe' });
  add(cart, cyl(0.008, 0.18), metal, [0.2, 0.83, 0.04], { rot: [Math.PI / 2, 0, 0], zone: 'tool:marteau' }); add(cart, cyl(0.02, 0.07), coral, [0.2, 0.835, -0.05], { rot: [0, 0, Math.PI / 2], zone: 'tool:marteau' });

  // ───────── Le patient ─────────
  const baseSkin = new THREE.Color(cfg.skin || look.skin || '#e2a483');
  const skin = new THREE.MeshPhysicalMaterial({ color: baseSkin, roughness: 0.62, sheen: 0.35, sheenRoughness: 0.5, sheenColor: new THREE.Color('#ff9d80') });
  const F = cfg.sexe === 'F', gros = cfg.corpulence || 0, taches = (cfg.taches || []).concat(cfg.escarre ? [[0, 0.115, false, 0.026, [0.86, 0.5, 0.5]]] : []);
  // Peau tachetée : ecchymoses, marbrures… ; [x, y ou z, devant ?, rayon, couleur multipliée]
  const spotted = skin.clone(); spotted.vertexColors = true;
  const paint = (geo, fn) => { const p = geo.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const q = fn(p.getX(i), p.getY(i), p.getZ(i)); c.set(q, i * 3); } geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); return geo; };
  const lipBase = F ? '#c0605c' : '#b8685b';
  const hairM = mat(cfg.hair || '#5b4636', 0.9), lipM = mat('#b8685b', 0.6), cloth = mat('#6aa9c9', 0.9), cloth2 = mat('#5b98b8', 0.9);
  const man = new THREE.Group(); man.position.set(0, 0.8, 0); scene.add(man);
  // Bas du corps
  const hips = add(man, loft([[-0.105, 0.02, 0.02, 0.02], [-0.10, 0.12, 0.1, 0.09], [-0.04, 0.172, 0.135, 0.12], [0.04, 0.172, 0.126, 0.118], [0.075, 0.168, 0.118, 0.112], [0.078, 0.14, 0.09, 0.09]], 40, 24), cloth, [0, 0, 0], { rot: [-0.35, 0, 0], zone: 'hips' });
  const paleM = skin.clone(), kneeLegs = {}, anklets = [];
  const feet = [], bigToes = [], wristAt = {}, legs = {};
  for (const s of [-1, 1]) {
    const k = s < 0 ? 'D' : 'G';
    const L = new THREE.Group(); man.add(L); legs[k] = L; // la jambe pivote à la hanche
    add(L, sweep([V(s * 0.085, 0, 0.04), V(s * 0.105, 0.05, 0.24), V(s * 0.115, 0.075, 0.44), V(s * 0.11, 0.01, 0.64), V(s * 0.10, -0.045, 0.8)], cfg.oedemes ? [0.092, 0.086, 0.07, 0.075, 0.068] : [0.092, 0.086, 0.066, 0.064, 0.05], cfg.jambesNues ? 40 : 22, cfg.jambesNues ? 90 : 40), cfg.jambesNues ? spotted : s < 0 ? cloth : cloth2, [0, 0, 0], { zone: 'leg' + k });
    const legM = L.children[0]; const dip = z => { const u = clamp((z - 0.43) / 0.08); return u * u * (3 - 2 * u); };
    if (cfg.genou) { // genou gonflé, et tibia qui glisse vers l'avant (Lachman)
      const g = legM.geometry, p = g.attributes.position;
      if (cfg.genou === k) { for (let i = 0; i < p.count; i++) { const q = 0.24 * gauss(p.getZ(i) - 0.425, 0.055); p.setX(i, s * 0.115 + (p.getX(i) - s * 0.115) * (1 + q)); p.setY(i, 0.07 + (p.getY(i) - 0.07) * (1 + q)); } g.computeVertexNormals(); }
      const o = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) o.set([p.getX(i), p.getY(i) + 0.048 * dip(p.getZ(i)), p.getZ(i)], i * 3);
      g.morphAttributes.position = [new THREE.BufferAttribute(o, 3)]; g.morphAttributes.normal = [g.attributes.normal]; legM.updateMorphTargets(); legM.morphTargetInfluences = [0]; kneeLegs[k] = legM;
    }
    if (cfg.poulsBas) { const c = add(L, sweep([V(s * 0.107, -0.015, 0.68), V(s * 0.103, -0.03, 0.74), V(s * 0.1, -0.042, 0.79)], [0.069, 0.066, 0.06], 22, 12), mat('#3d6fb5', 0.85)); c.visible = false; anklets.push(c); }
    if (cfg.jambesNues) { // jambes découvertes : short, et marbrures en mailles autour des genoux
      const leg = legM;
      paint(leg.geometry, (x, y, z) => { if (cfg.piedPale === k) { const u = clamp((z - 0.5) / 0.3); return [1 - 0.13 * u, 1 - 0.02 * u, 1 + 0.12 * u]; } if (!cfg.marbrures) return [1, 1, 1]; const n = Math.abs(Math.sin(x * 95 + Math.sin(z * 60) * 1.6) * Math.sin(z * 78 + Math.sin(y * 90 + x * 40) * 1.8)), m = gauss(z - 0.44, 0.095) * clamp((0.5 - n) * 3.2); return [1 - 0.42 * m, 1 - 0.68 * m, 1 - 0.4 * m]; });
      if (cfg.purpura) { // taches violacées en relief léger, réparties toujours de la même façon ; une plaque noire au tibia gauche
        const p = leg.geometry.attributes.position, n = leg.geometry.attributes.normal, spot = (i, r, col) => { const m = add(L, ball(r, 12), mat(col, 0.85), [p.getX(i), p.getY(i), p.getZ(i)], { scale: [1, 1, 0.16], cast: false, zone: 'leg' + k }); m.quaternion.setFromUnitVectors(V(0, 0, 1), V(n.getX(i), n.getY(i), n.getZ(i))); };
        let seed = s < 0 ? 7 : 31, best = -1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
        for (let c = 0, tries = 0; c < 46 && tries < 3000; tries++) { const i = Math.floor(rnd() * p.count); if (n.getY(i) < 0.15 || p.getZ(i) < 0.3 || p.getZ(i) > 0.8) continue; spot(i, 0.0025 + rnd() * 0.005, rnd() < 0.3 ? '#4d1230' : '#7d2342'); c++; }
        if (s > 0) { for (let i = 0; i < p.count; i++) if (n.getY(i) > 0.8 && (best < 0 || Math.abs(p.getZ(i) - 0.57) < Math.abs(p.getZ(best) - 0.57))) best = i; spot(best, 0.021, '#6b1d3d'); spot(best, 0.0135, '#170d12'); }
      }
      add(L, sweep([V(s * 0.085, 0, 0.03), V(s * 0.096, 0.028, 0.14), V(s * 0.106, 0.052, 0.25)], [0.1, 0.099, 0.094], 26, 16), s < 0 ? cloth : cloth2, [0, 0, 0], { zone: 'leg' + k });
    }
    const foot = new THREE.Group(); foot.position.set(s * 0.1, -0.055, 0.83); if (cfg.oedemes) foot.scale.set(1.22, 1.05, 1.25); foot.rotation.set(0, s * 0.16, 0); L.add(foot); feet.push(foot);
    add(foot, sweep([V(0, 0, -0.03), V(0, 0.012, 0.02), V(0, 0.08, 0.045), V(0, 0.15, 0.05)], [0.036, 0.042, 0.04, 0.028], 16, 20), cfg.piedPale === k ? paleM : skin, [0, 0, 0], { zone: 'foot' + k });
    for (let i = 0; i < 5; i++) { const toe = add(foot, ball(i ? 0.0115 - i * 0.0006 : 0.016, 12), cfg.piedPale === k ? paleM : skin, [(-s) * (0.024 - i * 0.0135), 0.178 - i * 0.006, 0.052], { scale: [1, 1.35, 1] }); if (!i) bigToes.push(toe); }
    if (cfg.escarre) add(foot, ball(0.02, 16), mat('#dd8f80', 0.7), [0, 0.004, 0.034], { scale: [1.1, 1.1, 0.75], cast: false, zone: 'foot' + k });
  }
  // Tronc : repères anatomiques visibles (clavicules, mamelons, sternum) pour trouver les foyers
  const torso = new THREE.Group(); man.add(torso); if (F) torso.scale.setScalar(0.94);
  const inhale = (q, a, k) => { const c = Math.cos(a);
    if (cfg.hemi && q.x * (cfg.hemi === 'D' ? -1 : 1) > 0) k *= 0.12; // côté qui ne se soulève plus
    if (cfg.tirage && c > 0) q.z -= k * c * 0.016 * (gauss(q.y - 0.474, 0.011) * (gauss(q.x - 0.06, 0.03) + gauss(q.x + 0.06, 0.03)) + 0.6 * gauss(q.x, 0.012) * gauss(q.y - 0.482, 0.012)); q.z += k * (c > 0 ? 0.013 * c * gauss(q.y - 0.32, 0.12) + 0.012 * c * gauss(q.y - 0.12, 0.08) : 0.004 * c * gauss(q.y - 0.3, 0.12)); q.x *= 1 + k * 0.022 * gauss(q.y - 0.28, 0.12); };
  const M = cfg.masse, chest = (k, bat = 0) => loft([[-0.06, 0.150, 0.110, 0.10], [0.02, 0.163, 0.122, 0.105], [0.10, 0.160, 0.128, 0.098], [0.18, 0.158, 0.118, 0.096], [0.26, 0.168, 0.112, 0.100], [0.33, 0.182, 0.114, 0.104], [0.39, 0.186, 0.104, 0.102], [0.435, 0.172, 0.082, 0.09], [0.468, 0.122, 0.062, 0.074], [0.495, 0.072, 0.054, 0.062], [0.53, 0.057, 0.053, 0.058], [0.60, 0.055, 0.052, 0.056]], 64, 80, (q, a) => {
    if (gros) { const g = gros * gauss(q.y - 0.09, 0.13); q.x *= 1 + 0.2 * g; q.z *= 1 + (q.z > 0 ? 0.42 : 0.12) * g; if (q.y > 0.47) { q.x *= 1 + 0.16 * gros; q.z *= 1 + 0.14 * gros; } }
    if (cfg.hemi && q.x * (cfg.hemi === 'D' ? -1 : 1) > 0) { const g = gauss(q.y - 0.31, 0.11); q.x *= 1 + 0.07 * g; q.z *= 1 + 0.09 * g; }
    if (M && Math.cos(a) > 0) q.z += (M.amp + bat) * Math.min(1, Math.cos(a) * 1.6) * gauss(q.x - M.x, M.w) * gauss(q.y - M.y, M.h);
    if (F && Math.cos(a) > 0) q.z += Math.cos(a) * 0.02 * (gauss(q.x - 0.078, 0.04) + gauss(q.x + 0.078, 0.04)) * gauss(q.y - 0.318, 0.036);
    if (Math.cos(a) > 0) {
      const f = Math.cos(a);
      q.z += f * (0.013 * (gauss(q.x - 0.088, 0.045) + gauss(q.x + 0.088, 0.045)) * gauss(q.y - 0.345, 0.04) - 0.009 * gauss(q.x, 0.011) * gauss(q.y - 0.36, 0.06) - 0.013 * gauss(q.x, 0.011) * gauss(q.y - 0.478, 0.010));
      q.z -= 0.003 * f * gauss(q.x, 0.006) * gauss(q.y - 0.17, 0.05);
    } else q.z += -Math.cos(a) * (0.010 * gauss(q.x, 0.016) * gauss(q.y - 0.26, 0.16)) - 0.008 * -Math.cos(a) * (gauss(q.x - 0.085, 0.035) + gauss(q.x + 0.085, 0.035)) * gauss(q.y - 0.36, 0.05);
    if (k) inhale(q, a, k);
  });
  const chestGeo = chest(0), full = chest(1); chestGeo.morphAttributes.position = [full.attributes.position]; chestGeo.morphAttributes.normal = [full.attributes.normal];
  if (M && M.bat) { const b = chest(0, M.bat); chestGeo.morphAttributes.position.push(b.attributes.position); chestGeo.morphAttributes.normal.push(b.attributes.normal); }
  paint(chestGeo, (x, y, z) => { const c = [1, 1, 1]; for (const [tx, ty, front, r, col] of taches) if (front === z > 0) { const k = clamp(1.25 * gauss(Math.hypot(x - tx, y - ty), r) * (0.8 + 0.35 * Math.sin(x * 140) * Math.sin(y * 170))); for (let i = 0; i < 3; i++) c[i] *= lerp(1, col[i], k); } return c; });
  const trunk = add(torso, chestGeo, taches.length ? spotted : skin, [0, 0, 0], { zone: 'trunk' }); trunk.morphTargetInfluences = [0, 0].slice(0, chestGeo.morphAttributes.position.length);
  const ray = new THREE.Raycaster(); ray.layers.enableAll();
  const surf = (x, y, front = true) => { // point de la peau en (x, y)
    trunk.updateMatrixWorld(true);
    const o = trunk.localToWorld(V(x, y, front ? 0.5 : -0.5)), d = trunk.localToWorld(V(x, y, 0)).sub(o).normalize();
    ray.set(o, d); const h = ray.intersectObject(trunk)[0]; if (!h) return { p: V(x, y, front ? 0.1 : -0.1), n: V(0, 0, front ? 1 : -1) };
    return { p: trunk.worldToLocal(h.point.clone()), n: h.face.normal.clone() };
  };
  const follow = [], delta = (x, y, front, k) => { const f = front ? Math.sqrt(Math.max(0, 1 - (x / 0.18) ** 2)) : -1; const q = V(x, y, 0); inhale(q, front ? Math.acos(clamp(f, 0, 1)) : Math.PI, k); return q; };
  const track = (o, x, y, front = true) => { follow.push({ o, x, y, front, p: o.position.clone() }); return o; };
  // Lésions du dos : une tache irrégulière parmi des grains de beauté banals ; bas du dos rouge
  let lesion = null;
  const poser = (o, x, y, out = 0.0008) => { const q = surf(x, y, false); o.position.copy(q.p).addScaledVector(q.n, out); o.quaternion.setFromUnitVectors(V(0, 0, 1), q.n); return track(o, x, y, false); };
  if (cfg.naevus) {
    const tex = canvasTex(256, 256, (g, w) => {
      const blob = (cx, cy, r, col, w1, w2, ph) => { g.fillStyle = col; g.beginPath(); for (let i = 0; i <= 90; i++) { const a = i / 90 * Math.PI * 2, R = r * (1 + w1 * Math.sin(a * 3 + ph) + w2 * Math.sin(a * 7 + ph * 2)); g.lineTo(cx + Math.cos(a) * R * 1.15, cy + Math.sin(a) * R * 0.9); } g.fill(); };
      blob(124, 130, 84, '#8a5a3a', 0.13, 0.045, 0.6); blob(150, 112, 56, '#5a3220', 0.16, 0.05, 2.1); blob(168, 100, 29, '#17100f', 0.2, 0.12, 0.3); blob(92, 158, 27, '#7d8aa0', 0.16, 0.05, 1.2); blob(108, 96, 15, '#b98a68', 0.2, 0.1, 3);
    });
    lesion = poser(add(torso, new THREE.PlaneGeometry(0.022, 0.022), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.6, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.4, polygonOffset: true, polygonOffsetFactor: -2 }), [0, 0, 0], { cast: false, zone: 'lesion' }), 0.07, 0.3, 0.0018);
    for (const [x, y, r] of [[-0.06, 0.36, 0.0026], [-0.095, 0.29, 0.0022], [0.03, 0.37, 0.0024], [0.105, 0.35, 0.002], [-0.04, 0.22, 0.0026], [0.05, 0.2, 0.0022], [-0.1, 0.17, 0.002], [0.1, 0.24, 0.0024], [0.04, 0.315, 0.002], [-0.02, 0.28, 0.0018]]) poser(add(torso, ball(r, 12), mat('#8b5a3c', 0.7), [0, 0, 0], { scale: [1, 1, 0.25], cast: false, zone: 'trunk' }), x, y, 0);
  }
  if (cfg.escarre) { lesion = poser(add(torso, ball(0.011, 24), new THREE.MeshPhysicalMaterial({ color: '#f0c9b4', roughness: 0.12, clearcoat: 1, transparent: true, opacity: 0.6 }), [0, 0, 0], { scale: [1, 0.85, 0.3], cast: false, zone: 'lesion' }), 0.012, 0.12, 0.001); }
  const nip = mat('#a95f4d', 0.7);
  if (F) { // brassière d'hôpital : suit la respiration, le stéthoscope se pose à travers
    const shell = src => { const p = src.attributes.position, n = src.attributes.normal, o = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) o.set([p.getX(i) + n.getX(i) * 0.0035, p.getY(i), p.getZ(i) + n.getZ(i) * 0.0035], i * 3); return new THREE.BufferAttribute(o, 3); };
    const g = new THREE.BufferGeometry(), y = chestGeo.attributes.position, ix = chestGeo.index.array, keep = [];
    for (let i = 0; i < ix.length; i += 3) { const ok = [0, 1, 2].every(j => { const Y = y.getY(ix[i + j]), Z = y.getZ(ix[i + j]); return Y > 0.212 && Y < (Z > 0 ? 0.388 : 0.355); }); if (ok) keep.push(ix[i], ix[i + 1], ix[i + 2]); }
    g.setAttribute('position', shell(chestGeo)); g.setAttribute('normal', chestGeo.attributes.normal); g.setIndex(keep); g.morphAttributes.position = [shell(full)]; g.morphAttributes.normal = [full.attributes.normal];
    const bra = cloth2.clone(); bra.side = THREE.DoubleSide; const top = add(torso, g, bra); top.morphTargetInfluences = trunk.morphTargetInfluences;
    for (const s of [-1, 1]) { const line = [[0.086, 0.376, 1], [0.09, 0.395, 1], [0.094, 0.413, 1], [0.098, 0.43, 1], [0.1, 0.446, 1], [0.1, 0.46, 1], [0.1, 0.46, 0], [0.1, 0.446, 0], [0.097, 0.425, 0], [0.092, 0.4, 0], [0.086, 0.37, 0], [0.082, 0.345, 0]].map(([x, yy, fr]) => { const q = surf(s * x, yy, !!fr); return q.p.addScaledVector(q.n, 0.0035); }); add(torso, sweep(line, [0.008, 0.008, 0.008], 10, 60), bra); }
  }
  // Cou : pomme d'Adam et trachée (déviée si la station le demande), jugulaires gonflées
  if (!F) { const d = (cfg.trachee || 0), a = surf(d * 0.45, 0.492).p, b = surf(d * 0.8, 0.525).p, c = surf(d, 0.56).p; for (const q of [a, b, c]) q.z -= d ? 0 : 0.004; add(torso, sweep([a, b, c], d ? [0.009, 0.0105, 0.011] : [0.0075, 0.0085, 0.0095], 14, 20), skin, [0, 0, 0], { zone: 'trunk' }); }
  const veinM = skin.clone();
  if (cfg.jugulaires) for (const s of [-1, 1]) { const line = [[0.05, 0.478], [0.041, 0.505], [0.043, 0.54], [0.047, 0.578]].map(([x, y]) => { const q = surf(s * x, y).p; q.z -= 0.0005; return q; }); add(torso, sweep(line, [0.0062, 0.007, 0.0058, 0.0042], 12, 30), veinM, [0, 0, 0], { zone: 'trunk' }); }
  for (const s of [-1, 1]) {
    const q = surf(s * 0.1, 0.333).p; if (!F) track(add(torso, ball(0.0135, 16), nip, [q.x, q.y, q.z], { scale: [1, 1, 0.24], cast: false, rot: [0, s * 0.45, 0] }), q.x, q.y); if (!F) track(add(torso, ball(0.004, 10), nip, [q.x, q.y, q.z + 0.0025], { cast: false }), q.x, q.y);
    const a = surf(s * 0.022, 0.462).p, b = surf(s * 0.08, 0.452).p, c = surf(s * 0.14, 0.44).p; add(torso, sweep([a.setZ(a.z - 0.005), b.setZ(b.z - 0.0015), c.setZ(c.z - 0.007)], [0.007, 0.0075, 0.005], 12, 20), skin, [0, 0, 0], { zone: 'trunk' });
  }
  { const q = surf(0, 0.11).p; track(add(torso, ball(0.008, 12), nip, [0, 0.11, q.z], { scale: [1, 1.2, 0.3], cast: false }), 0, 0.11); }
  // Bras
  const cuffs = {}, wrists = {}, arms = {};
  for (const s of [-1, 1]) {
    const k = s < 0 ? 'D' : 'G';
    const sh = V(s * 0.19, 0.385, -0.004), pivot = new THREE.Group(); pivot.position.copy(sh); torso.add(pivot); const ag = new THREE.Group(); ag.position.copy(sh).negate(); pivot.add(ag); arms[k] = pivot; // bras articulé à l'épaule
    add(ag, sweep([V(s * 0.150, 0.402, -0.008), V(s * 0.205, 0.388, -0.002), V(s * 0.246, 0.29, 0), V(s * 0.272, 0.175, 0.012), V(s * 0.283, 0.07, 0.052), V(s * 0.277, -0.045, 0.105)], [0.048, 0.058, 0.046, 0.0365, 0.037, 0.0245], 24, 56), skin, [0, 0, 0], { zone: 'arm' + k });
    const h = new THREE.Group(); h.position.set(s * 0.277, -0.045, 0.105); h.quaternion.setFromUnitVectors(V(0, -1, 0), V(s * -0.02, -0.80, 0.42).normalize()); ag.add(h); wrists[k] = h; wristAt[k] = h.quaternion.clone();
    if (cfg.piqures) for (const [px, py, r, col] of [[0.262, 0.19, 0.0022, '#7a1f2b'], [0.27, 0.178, 0.0022, '#7a1f2b'], [0.266, 0.165, 0.0026, '#5d2a4c'], [0.274, 0.15, 0.0022, '#7a1f2b']]) add(ag, ball(r, 10), mat(col, 0.7), [s * px, py, 0.0125 + 0.0355 + (0.175 - py) * 0.3], { scale: [1.3, 1.3, 0.5], cast: false, zone: 'arm' + k });
    add(h, roundBox(0.074, 0.085, 0.032, 0.0155, 5), skin, [0, -0.05, 0], { zone: 'hand' + k });
    for (let i = 0; i < 4; i++) { const x = -0.027 + i * 0.018, L = [0.052, 0.062, 0.058, 0.045][s < 0 ? 3 - i : i]; add(h, sweep([V(x, -0.085, 0), V(x * 1.08, -0.085 - L * 0.55, -0.004), V(x * 1.12, -0.085 - L, -0.016)], [0.0098, 0.0092, 0.0078], 10, 10), skin, [0, 0, 0], { zone: 'hand' + k }); if (cfg.osler && (i === 1 || (i === 2 && s > 0))) for (const zz of [-0.024, -0.009]) add(h, ball(0.0042, 12), mat('#9c2f3f', 0.6), [x * 1.12, -0.088 - L, zz], { cast: false, zone: 'hand' + k }); }
    add(h, sweep([V(-s * 0.03, -0.02, 0.004), V(-s * 0.052, -0.05, 0.008), V(-s * 0.056, -0.082, 0.004)], [0.013, 0.012, 0.009], 10, 10), skin, [0, 0, 0], { zone: 'hand' + k });
    const cuff = new THREE.Group(); cuff.visible = false; ag.add(cuff); cuffs[k] = cuff; // brassard
    add(cuff, sweep([V(s * 0.228, 0.345, 0), V(s * 0.246, 0.29, 0.0), V(s * 0.26, 0.23, 0.005)], [0.055, 0.056, 0.05], 22, 12), mat('#3d6fb5', 0.85)); add(cuff, sweep([V(s * 0.256, 0.23, 0.05), V(s * 0.3, 0.1, 0.13), V(s * 0.38, -0.02, 0.12)], [0.005, 0.005, 0.005], 8, 14), dark);
  }
  // Tête
  const neck = new THREE.Group(); neck.position.set(0, 0.565, 0.004); torso.add(neck);
  const head = new THREE.Group(); head.scale.setScalar(1.17); neck.add(head);
  const headShape = (grow, cut) => {
    const g = new THREE.SphereGeometry(1, cut ? 160 : 72, cut ? 120 : 54), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const low = clamp(-y), up = clamp(y);
      let w = 0.081 * (1 - 0.24 * low ** 1.4), d = 0.098, X = x * w, Y = y * 0.114, Z = z * d + (z > 0 ? 0.012 * low * (1 - Math.abs(x)) - 0.004 * low : -0.012 * -z * up);
      if (z > 0) { Z += 0.0055 * gauss(y + 0.72, 0.15) * gauss(x, 0.3); Z -= 0.006 * (gauss(x - 0.4, 0.16) + gauss(x + 0.4, 0.16)) * gauss(y - 0.06, 0.13); Z += 0.004 * gauss(y - 0.3, 0.1) * gauss(x, 0.5); X += Math.sign(x) * 0.004 * gauss(Math.abs(x) - 0.75, 0.2) * gauss(y + 0.2, 0.18); }
      let gr = grow;
      if (cut) { const k = cut(x, y, z); const q = clamp((k + 0.03) / 0.16); gr = lerp(-0.007, grow, q * q * (3 - 2 * q)); X *= 1 + gr / 0.08; Y *= 1 + gr / 0.114; Z *= 1 + gr / 0.098; }
      p.setXYZ(i, X, Y + 0.098, Z);
    }
    g.computeVertexNormals(); return g;
  };
  add(head, headShape(0), skin, [0, 0, 0], { zone: 'head' });
  add(head, headShape(0.011, (x, y, z) => { // implantation des cheveux : tempes dégarnies, pattes, nuque
    const ax = Math.abs(x), sm3 = q => q * q * (3 - 2 * q), front = F ? 0.56 - 0.1 * clamp(ax) : cfg.degarni ? 0.86 : 0.60 + 0.07 * gauss(ax - 0.42, 0.13), side = lerp(front, F ? -0.3 : -0.02, sm3(clamp((ax - 0.62) / 0.26))), line = lerp(-0.42, side, sm3(clamp((z + 0.35) / 0.5)));
    return y - line;
  }), hairM);
  if (F && cfg.coiffure === 'chignon') { add(head, ball(0.036, 22), hairM, [0, 0.165, -0.098], { scale: [1, 0.9, 0.85] }); add(head, new THREE.TorusGeometry(0.023, 0.005, 10, 26), mat('#6b4c8a', 0.8), [0, 0.16, -0.082], { rot: [0.5, 0, 0] }); }
  else if (F && cfg.coiffure === 'queue') { add(head, sweep([V(0, 0.15, -0.1), V(0.012, 0.13, -0.142), V(0.03, 0.06, -0.142), V(0.05, 0.0, -0.118)], [0.018, 0.03, 0.026, 0.009], 16, 26), hairM); add(head, new THREE.TorusGeometry(0.019, 0.005, 10, 26), mat('#e2654f', 0.8), [0.002, 0.148, -0.11], { rot: [0.5, 0, 0] }); }
  else if (F) for (const s of [-1, 1]) add(head, sweep([V(s * 0.06, 0.16, -0.012), V(s * 0.08, 0.11, -0.026), V(s * 0.076, 0.055, -0.034), V(s * 0.06, 0.018, -0.036)], [0.014, 0.019, 0.02, 0.011], 16, 24), hairM); // carré
  if (cfg.barbe) add(head, headShape(0.0045, (x, y, z) => Math.min(-0.30 - 0.12 * gauss(x, 0.28) - y + 0.22 * clamp(Math.abs(x) - 0.55), z + 0.05, 0.6 * (Math.hypot(x / 0.36, (y + 0.47) / 0.13) - 1))), hairM);
  for (const s of [-1, 1]) { add(head, ball(0.021, 18), skin, [s * 0.081, 0.093, -0.004], { scale: [0.42, 1.25, 0.85], rot: [0, s * 0.35, 0] }); add(head, ball(0.012, 14), nip, [s * 0.086, 0.093, 0.0], { scale: [0.3, 1.2, 0.8], rot: [0, s * 0.35, 0], cast: false }); }
  add(head, sweep([V(0, 0.118, 0.092), V(0, 0.098, 0.103), V(0, 0.079, 0.113)], [0.006, 0.0082, 0.0118], 16, 14), skin, [0, 0, 0], { zone: 'head' });
  for (const s of [-1, 1]) add(head, ball(0.0072, 14), skin, [s * 0.0105, 0.0775, 0.1035]);
  const eyes = [], lids = [], lowLids = [], brows = [], pupils = [];
  for (const s of [-1, 1]) {
    const e = new THREE.Group(); e.position.set(s * 0.0315, 0.107, 0.0745); head.add(e);
    const eb = new THREE.Group(); e.add(eb); eyes.push(eb);
    add(eb, ball(0.0178, 28), mat('#fdfdfb', 0.18), [0, 0, 0], { cast: false, zone: 'eye' });
    add(eb, ball(0.0092, 22), mat(cfg.yeux || '#5d7f8c', 0.2), [0, 0, 0.0122], { scale: [1, 1, 0.66], cast: false, zone: 'eye' });
    pupils.push(add(eb, ball(0.0046, 16), mat('#0a0d0f', 0.1), [0, 0, 0.0162], { scale: [1, 1, 0.6], cast: false, zone: 'eye' }));
    add(eb, ball(0.0016, 8), new THREE.MeshBasicMaterial({ color: '#fff' }), [0.003, 0.0036, 0.0187], { cast: false });
    const half = new THREE.SphereGeometry(0.0189, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2);
    lids.push(add(e, half, skin, [0, 0, 0], { cast: false })); const lo = add(e, half, skin, [0, 0, 0], { cast: false }); lowLids.push(lo);
    const b = new THREE.Group(); b.position.set(s * 0.033, 0.1335, 0.0905); head.add(b); brows.push(b);
    add(b, sweep([V(-s * 0.017, -0.001, 0.0035), V(0, 0.003, 0.002), V(s * 0.019, -0.002, -0.009)], F ? [0.0026, 0.003, 0.0016] : [0.0042, 0.0045, 0.0026], 10, 14), cfg.sourcils ? mat(cfg.sourcils, 0.9) : hairM, [0, 0, 0], { cast: false });
  }
  // Bouche : lèvres redessinées selon l'expression
  const mouth = new THREE.Group(); mouth.position.set(0, 0.0445, 0); head.add(mouth);
  const cavity = add(mouth, ball(1, 20), mat('#5a1f20', 0.6), [0, 0, 0.0925], { cast: false }), teeth = add(mouth, roundBox(0.026, 0.006, 0.006, 0.0028, 3), white, [0, 0, 0.0965], { cast: false });
  const MS = 20, lipGeo = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((MS + 1) * 8 * 3), 3)); const ix = []; for (let j = 0; j < MS; j++) for (let i = 0; i < 8; i++) { const n = (i + 1) % 8, A = j * 8 + i, B = j * 8 + n; ix.push(A, B, A + 8, B, B + 8, A + 8); } g.setIndex(ix); return g; };
  const upLip = add(mouth, lipGeo(), lipM, [0, 0, 0], { cast: false }), dnLip = add(mouth, lipGeo(), lipM, [0, 0, 0], { cast: false }); upLip.frustumCulled = dnLip.frustumCulled = false;
  const pal = cfg.paralysie ? (cfg.paralysie === 'D' ? -1 : 1) : 0; let smileT = 0, smileT2 = 0, gazeT = 0, legT = 0; // côté paralysé du visage ; sourire demandé, poursuite du doigt, jambes levées
  function drawLip(m, side, open, curve, wide, thick) {
    const p = m.geometry.attributes.position;
    for (let j = 0; j <= MS; j++) {
      const u = j / MS * 2 - 1, taper = Math.sqrt(Math.max(0.02, 1 - u * u)), x = u * wide - pal * (0.0028 + 0.003 * smileT2), y = curve * (u * u - 0.35) + (pal ? (u * pal < 0 ? u * u * (0.0015 + 0.0105 * smileT2) : -u * u * (0.0058 - 0.001 * smileT2)) : 0) + side * open * taper * 0.5, z = 0.1015 - u * u * 0.017, r = thick * (0.3 + 0.7 * taper);
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; p.setXYZ(j * 8 + i, x, y + Math.cos(a) * r, z + Math.sin(a) * r * 0.8); }
    }
    p.needsUpdate = true; m.geometry.computeVertexNormals();
  }
  if (cfg.bosse) { // hématome du crâne : [x, y, z, rayon, sous les cheveux ?]
    const [bx, by, bz, r, hid] = cfg.bosse; add(head, ball(r, 20), hid ? hairM : mat('#a5788a', 0.6), [bx, by, bz], { scale: [1, 0.9, 0.5], zone: 'head' }).lookAt(head.localToWorld(V(bx * 3, 0.098 + (by - 0.098) * 3, bz * 3)));
    if (hid) add(head, ball(r * 0.55, 16), mat('#7c4a63', 0.7), [bx * 1.13, by + 0.004, bz * 1.1], { scale: [0.5, 1, 1], cast: false, zone: 'head' });
  }
  if (cfg.collier) { const c = add(torso, new THREE.LatheGeometry([[0.066, 0.482], [0.078, 0.486], [0.077, 0.53], [0.073, 0.566], [0.063, 0.57], [0.063, 0.54]].map(([x, y]) => new THREE.Vector2(x, y)), 40), mat('#f0ede4', 0.8, { side: THREE.DoubleSide }), [0, 0, 0.004]); add(torso, roundBox(0.05, 0.03, 0.008, 0.003), mat('#3d6fb5', 0.8), [0, 0.51, 0.081]); }
  // Barbe naissante et sueur
  const dropM = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.05, transparent: true, opacity: 0, envMapIntensity: 2 }), drops = [];
  for (const [x, y, z] of [[-0.045, 0.158, 0.074], [-0.018, 0.166, 0.082], [0.022, 0.161, 0.084], [0.05, 0.152, 0.073], [0.066, 0.12, 0.052], [-0.068, 0.112, 0.05], [0.036, 0.172, 0.072], [-0.03, 0.149, 0.088]]) drops.push(add(head, ball(0.0026, 10), dropM, [x, y, z], { scale: [1, 1.5, 0.8], cast: false }));

  // ───────── Stéthoscope et repères ─────────
  const probe = new THREE.Group(); probe.visible = false; trunk.add(probe);
  add(probe, cyl(0.0185, 0.007), metal, [0, 0, 0.0045], { rot: [Math.PI / 2, 0, 0] }); add(probe, cyl(0.0135, 0.012, 0.009), metal, [0, 0, 0.013], { rot: [Math.PI / 2, 0, 0] }); add(probe, new THREE.TorusGeometry(0.0185, 0.0022, 10, 32), dark, [0, 0, 0.002]);
  const tube = new THREE.Mesh(new THREE.BufferGeometry(), mat('#1c2c31', 0.45)); tube.castShadow = true; tube.frustumCulled = false; tube.visible = false; scene.add(tube);
  const ringM = new THREE.MeshBasicMaterial({ color: '#2fd3b8', transparent: true, opacity: 0.9, depthTest: false }), okRing = new THREE.Mesh(new THREE.BufferGeometry(), ringM); okRing.renderOrder = 5; okRing.visible = false; trunk.add(okRing);
  const face = (o, n) => o.quaternion.setFromUnitVectors(V(0, 0, 1), n);
  const mark = (x, y, front, color, size) => {
    const q = surf(x, y, front), m = new THREE.Mesh(new THREE.RingGeometry(size * 0.72, size, 32), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false }));
    m.position.copy(q.p).addScaledVector(q.n, 0.004); face(m, q.n); m.visible = false; trunk.add(m); return track(m, x, y, front);
  };
  const marks = {};
  for (const [k, f] of Object.entries(HEART)) marks['h' + k] = { hint: mark(f.x, f.y, true, '#ff5d5d', 0.02), ok: mark(f.x, f.y, true, '#28d17c', 0.013) };
  for (const [k, f] of Object.entries(LUNG)) marks['l' + k] = { hint: mark(f.x, f.y, false, '#3d9bff', 0.03), ok: mark(f.x, f.y, false, '#28d17c', 0.016) };
  const ripple = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 40), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthTest: false, side: THREE.DoubleSide })); ripple.visible = false; ripple.renderOrder = 6; scene.add(ripple);
  const torch = new THREE.SpotLight('#fff6d8', 0, 2, 0.16, 0.6); scene.add(torch, torch.target);

  // ───────── État ─────────
  const st = { sev: 'ok', spo2: 98, pas: 120, pad: 75, fr: 16, fc: 80, temp: 37, gcs: 15, arrest: false, relieved: false, stabilized: false, scoped: false, paused: false };
  const sm = { pain: 0, fear: 0, drowsy: 0, cyan: 0, pale: 0, flush: 0, sweat: 0, dysp: 0, dead: 0, sit: 0, open: 0 };
  let tool = 'main', viewName = 'ensemble', hints = false, talking = false, talkUntil = 0, alive = true, raf = 0, auto = true;
  let lastSnd = null, held = null; // { key, heart, t, p, n }
  const got = new Set();
  const cam = { t: V(0, 1, 0), th: -0.9, ph: 0.9, r: 3.6 }, goal = { t: V(), th: 0, ph: 1, r: 2 };
  let gx = 0, nuqueT = 0, nystT = 0, toeT = 0, raise = 0, up2 = 0, holdT = 0, deepT = 0, guided = false; const listened = [false, false];
  let focus = null, lachT = 0, ankT = 0;
  let kick = null, cuffRun = null, torchT = 0;

  function setView(name) {
    const v = VIEWS[name]; if (!v) return;
    if (cfg.couche && v.sit) { on.say && on.say('Rachis non vérifié : on ne l’assoit pas, on ne le retourne pas seul.'); return; } viewName = name; auto = true; focus = null;
    goal.t.set(...(cfg.couche && { visage: [0, 0.93, -0.62], thorax: [0, 0.9, -0.28], bras: [0, 0.88, -0.1], ventre: [0, 0.9, -0.1] }[name] || cfg.assise && { visage: [0, 1.37, -0.12], thorax: [0, 1.12, 0] }[name] || v.t)); goal.th = v.th; goal.ph = cfg.couche && ['visage', 'thorax', 'bras', 'ventre'].includes(name) ? 0.5 : v.ph; goal.r = v.r * fit();
    if (!!v.sit !== !!(held && held.back)) lift();
    on.view && on.view(name);
  }
  // Gros plan : les yeux ou les pieds
  function zoomOn(name) { if (viewName !== name) setView(name); auto = false; if (name === 'visage') { head.updateWorldMatrix(true, false); goal.t.copy(head.localToWorld(V(0, 0.1, 0.05))); goal.r = 0.5 * fit(); } else { goal.t.set(0, 0.86, 0.84); goal.th = 0.02; goal.ph = 0.72; goal.r = 0.72 * fit(); } }
  const genoux = () => { setView('jambes'); auto = false; goal.t.set(-0.02, 0.84, 0.52); goal.th = -0.95; goal.ph = 1.08; goal.r = 1.0 * fit(); };
  const gros2 = r => { setView('dos'); if (!lesion || viewName !== 'dos') return; focus = lesion; auto = false; goal.r = r * fit(); };
  const fit = () => Math.max(1, 1.12 / (camera.aspect || 1)) ** 0.8;
  function setTool(name) { tool = name; if (name !== 'stetho') lift(); on.tool && on.tool(name); if (name === 'stetho' && !['thorax', 'dos'].includes(viewName)) setView('thorax'); }
  function lift() { held = null; probe.visible = tube.visible = okRing.visible = false; on.probe && on.probe(null); }

  // ───────── Pavillon posé : quel foyer, quel son ? ─────────
  function place(point, normal) {
    const back = point.z < 0;
    if (point.y < 0.15 || point.y > 0.47) { lift(); return; }
    probe.visible = tube.visible = true; probe.position.copy(point).addScaledVector(normal, 0.001); face(probe, normal);
    const near = (set, r) => { let b = null; for (const [k, f] of Object.entries(set)) { const d = Math.hypot(point.x - f.x, point.y - f.y); if (d < r && (!b || d < b.d)) b = { k, d }; } return b; };
    probe.userData.rest = probe.position.clone().sub(delta(point.x, point.y, !back, trunk.morphTargetInfluences[0]).sub(V(point.x, point.y, 0))); probe.userData.at = [point.x, point.y, !back];
    const h = !back && near(HEART, R_HEART), l = back && near(LUNG, R_LUNG), key = h ? 'h' + h.k : l ? 'l' + l.k : null;
    if (!held || held.key !== key) held = { key, t: 0 };
    held.back = back;
    // Bruits : le cœur s'entend surtout devant à gauche, les poumons partout ailleurs
    const heart = cfg.coeur || {}, dh = back ? 0.2 : Math.hypot(point.x - 0.045, point.y - 0.34), snd = {};
    snd.heart = { gain: back ? 0.06 : clamp(1.2 - dh / 0.26, 0.05, 1), b1: (heart.force ?? 1) * clamp(1.25 - Math.hypot(point.x - 0.098, point.y - 0.285) / 0.2, 0.4, 1), b2: (heart.force ?? 1) * clamp(1.25 - Math.hypot(point.x, point.y - 0.402) / 0.2, 0.4, 1), murmur: heart.souffle, level: 0 };
    let lv = 0, wt = 0.0001; for (const [k, f] of Object.entries(HEART)) { const w = 1 / (0.0004 + (point.x - f.x) ** 2 + (point.y - f.y) ** 2); lv += w * ((heart.foyers || {})[k] || 0); wt += w; }
    snd.heart.level = back ? 0 : lv / wt;
    const lung = cfg.poumons || {}, lk = near(LUNG, 9).k; // champ le plus proche : une lésion s'entend aussi autour, devant comme derrière
    snd.lung = { gain: (back ? 0.9 : clamp((dh - 0.05) / 0.2, 0.03, 0.45)) * ((lung.force || {})[lk] ?? 1), kind: (lung.champs || {})[lk] || lung.bruit || 'normal' };
    lastSnd = snd; on.probe && on.probe(snd);
  }

  // ───────── Interaction ─────────
  const ptr = new Map(), ndc = new THREE.Vector2(); let mode = null, moved = 0, pinch = 0;
  function cast(e) {
    const b = dom.getBoundingClientRect(); ndc.set((e.clientX - b.left) / b.width * 2 - 1, -(e.clientY - b.top) / b.height * 2 + 1);
    ray.setFromCamera(ndc, camera); return ray.intersectObjects(pick, false)[0] || null;
  }
  const local = h => ({ p: trunk.worldToLocal(h.point.clone()), n: trunk.worldToLocal(h.point.clone().add(h.face.normal.clone().transformDirection(h.object.matrixWorld))).sub(trunk.worldToLocal(h.point.clone())).normalize() });
  function down(e) {
    try { dom.setPointerCapture(e.pointerId); } catch (_) { /* pointeur déjà relâché */ } ptr.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved = 0;
    if (ptr.size === 2) { mode = 'pinch'; const [a, b] = [...ptr.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); return; }
    const h = cast(e);
    if (tool === 'stetho' && h && h.object.userData.zone === 'trunk') { mode = 'probe'; const q = local(h); place(q.p, q.n); on.touch && on.touch('pose'); } else mode = 'orbit';
  }
  function move(e) {
    const o = ptr.get(e.pointerId);
    if (!o) { if (e.pointerType === 'mouse') { const h = cast(e); dom.style.cursor = h ? 'pointer' : 'grab'; } return; }
    const dx = e.clientX - o.x, dy = e.clientY - o.y; o.x = e.clientX; o.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
    if (mode === 'pinch' && ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (d > 0) goal.r = clamp(goal.r * pinch / d, 0.6, 3.4); pinch = d; auto = false; return; }
    if (mode === 'probe') { const h = cast(e); if (h && h.object.userData.zone === 'trunk') { const q = local(h); place(q.p, q.n); } return; }
    if (mode === 'orbit' && moved > 6) { auto = false; const c = VIEWS[viewName].th; goal.th = clamp(goal.th - dx * 0.006, c - 1.1, c + 1.1); goal.ph = clamp(goal.ph - dy * 0.005, 0.35, 1.45); }
  }
  function up(e) {
    if (!ptr.has(e.pointerId)) return; ptr.delete(e.pointerId);
    if (mode === 'orbit' && moved <= 6 && e.type === 'pointerup') tap(cast(e));
    if (!ptr.size) mode = null; else if (mode === 'pinch') mode = 'wait';
  }
  function wheel(e) { e.preventDefault(); goal.r = clamp(goal.r * Math.exp(e.deltaY * 0.0012), focus ? 0.12 : 0.6, 3.4); auto = false; }
  dom.addEventListener('pointerdown', down); dom.addEventListener('pointermove', move); dom.addEventListener('pointerup', up); dom.addEventListener('pointercancel', up); dom.addEventListener('wheel', wheel, { passive: false });

  function tap(h) {
    if (!h) return;
    const z = h.object.userData.zone, sideOf = z.slice(-1);
    ripple.position.copy(h.point); ripple.visible = true; ripple.userData.t = 0;
    if (z.startsWith('tool:')) return setTool(z.slice(5));
    if (z === 'sha') return on.act('com_hygiene', 'spray');
    if (z === 'mute') return on.mute && on.mute();
    if (z === 'scope') return on.act('ex_constantes', 'clic');
    const arm = /^(arm|fore|hand)[DG]$/.test(z), leg = /^(leg|foot)[DG]$/.test(z), y = z === 'trunk' ? trunk.worldToLocal(h.point.clone()).y : 0;
    if (z === 'lesion') return on.act(cfg.escarre ? 'es_peau' : 'km_abcde', 'clic');
    const lz = leg && z.startsWith('leg') ? legs[sideOf].worldToLocal(h.point.clone()).z : 0, hx = z === 'hips' ? man.worldToLocal(h.point.clone()).x : 0;
    const aine = (z === 'hips' && Math.abs(hx) > 0.045) || (leg && z.startsWith('leg') && lz < 0.24), aineK = z === 'hips' ? (hx < 0 ? 'D' : 'G') : sideOf;
    if (tool === 'stetho' && aine && cfg.aine) return on.say('🩺 ' + cfg.aine[aineK]);
    if (tool === 'stetho') return on.say('🩺 Pose le pavillon sur le thorax.');
    if (tool === 'tensio') {
      if (leg && cfg.poulsBas && cfg.percu && cfg.percu.ex_ips) return on.act('ex_ips', 'clic');
      if (!arm) return on.say('Le brassard se met sur un bras.');
      if (cuffRun) return;
      for (const c of Object.values(cuffs)) c.visible = false; cuffs[sideOf].visible = true; cuffRun = { k: sideOf, t: 0 }; on.cuff && on.cuff(3); return;
    }
    if (tool === 'lampe') {
      if (z === 'eye' || z === 'head') { const l = head.worldToLocal(h.point.clone()).y; torch.target.position.copy(h.point); torchT = 2.6; if (viewName !== 'visage') { setView('visage'); torch.target.position.copy(head.getWorldPosition(V())); } return on.act(z === 'eye' || l > 0.075 ? 'ex_pupilles' : 'ex_orl', 'clic'); }
      return on.say('🔦 Éclaire les yeux ou la bouche.');
    }
    if (tool === 'marteau') { if (leg || arm) { if (leg) kick = { i: sideOf === 'D' ? 0 : 1, t: 0 }; return on.act('ex_neuro', 'choc'); } return on.say('🔨 Le marteau s’utilise sur les tendons des membres.'); }
    if (tool === 'oeil' && leg && cfg.oeilJambe) return on.act(cfg.oeilJambe, 'clic');
    if (tool === 'oeil') return on.act(z === 'trunk' && y > 0.46 ? 'ex_jugulaires' : 'ex_inspection', 'clic');
    // Main
    if (z === 'trunk') return y > 0.46 ? on.act('ex_ganglions', 'clic') : y < 0.23 ? on.act('ex_abdo', 'clic') : on.say('✋ ' + (cfg.palpation || 'Tu appuies sur la paroi thoracique : il ne réagit pas.'));
    if (cfg.poulsBas) { if (aine) return on.pulse(aineK, 'femoral'); if (z.startsWith('foot')) return on.pulse(sideOf, 'pedieux'); if (leg && lz > 0.32 && lz < 0.54) return on.pulse(sideOf, 'poplite'); }
    if (cfg.genou && leg && lz < 0.62 && !z.startsWith('foot')) return on.act('ex_membre', 'clic');
    if (cfg.escarre && z.startsWith('foot')) return on.act('es_peau', 'clic');
    if (z === 'hips') return on.act('ex_abdo', 'clic');
    if (arm) return on.pulse(sideOf);
    if (leg) return on.act('ex_mollets', 'clic');
    return on.act('ex_glasgow', 'clic');
  }

  // ───────── Écran du scope ─────────
  let scrT = 0, ecgPhase = 0, ecgRate = 1; const trace = new Float32Array(200).fill(0); let head2 = 0;
  const beat = p => { const g = (c, w, a) => a * Math.exp(-((p - c) ** 2) / (2 * w * w)); return g(.18, .025, .12) - g(.30, .008, .12) + g(.32, .01, 1) - g(.345, .01, .28) + g(.56, .045, .25); };
  function drawScreen(dt) {
    sg.fillStyle = '#06100f'; sg.fillRect(0, 0, 512, 352);
    if (!st.scoped) { sg.fillStyle = '#5fd6c4'; sg.textAlign = 'center'; sg.font = '600 34px sans-serif'; sg.fillText('Toucher l’écran', 256, 165); sg.fillText('pour brancher le scope', 256, 210); scrTex.needsUpdate = true; return; }
    const n = Math.max(1, Math.round(dt * 80));
    for (let i = 0; i < n; i++) { ecgPhase += dt / n * st.fc / 60 * ecgRate; if (ecgPhase >= 1) { ecgPhase %= 1; ecgRate = cfg.irregulier ? 0.68 + Math.random() * 0.75 : 1; } trace[head2] = st.arrest ? Math.sin(head2 * 0.9) * 0.3 + Math.random() * 0.2 : cfg.irregulier ? beat(ecgPhase) - 0.12 * Math.exp(-((ecgPhase - .18) ** 2) / 0.00125) + 0.035 * Math.sin(head2 * 0.75) : beat(ecgPhase); head2 = (head2 + 1) % 200; }
    sg.strokeStyle = st.arrest ? '#ff5d5d' : '#39e07a'; sg.lineWidth = 4; sg.lineJoin = 'round'; sg.beginPath();
    for (let i = 0; i < 200; i++) { const x = i * 1.62 + 12, y = 150 - trace[i] * 105; if (i === 0 || i === head2 || i === head2 + 1) sg.moveTo(x, y); else sg.lineTo(x, y); } sg.stroke();
    const v = (l, t, c, x, y, s) => { sg.textAlign = 'left'; sg.fillStyle = c; sg.font = '600 20px sans-serif'; sg.fillText(l, x, y - s * 0.92); sg.font = `700 ${s}px ui-monospace, Menlo, monospace`; sg.fillText(t, x, y); };
    v('FC', st.arrest ? 'FV' : Math.round(st.fc), '#39e07a', 362, 104, 72); v('SpO₂', Math.round(st.spo2), '#4fd1ff', 362, 212, 62);
    v('PA', st.arrest ? '--/--' : `${Math.round(st.pas)}/${Math.round(st.pad)}`, '#ff6b6b', 16, 318, 58); v('FR', Math.round(st.fr), '#ffd84f', 288, 318, 58); v('T°', st.temp.toFixed(1), '#e7e7e7', 382, 318, 46);
    scrTex.needsUpdate = true;
  }

  function resize() {
    const w = container.clientWidth, h = container.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h; if (w < 520) camera.setViewOffset(w, h, w * 0.11, 0, w, h); else camera.clearViewOffset(); camera.updateProjectionMatrix(); if (auto) goal.r = VIEWS[viewName].r * fit();
  }
  const ro = new ResizeObserver(resize); ro.observe(container); resize(); setView('ensemble');

  // ───────── Animation ─────────
  let last = performance.now(), t = 0, breath = 0, speak = 0, nextBlink = 2, blinkT = -1; const gaze = { x: 0, y: 0, tx: 0, ty: 0, next: 1 }, tmp = V(), look2 = V();
  function frame() {
    if (!alive) return; raf = requestAnimationFrame(frame);
    const now = performance.now(), dt = Math.min((now - last) / 1000, 0.1); last = now; step(dt); renderer.render(scene, camera);
  }
  function step(dt) {
    t += dt; const k = ease(dt, 1.2);
    // Caméra
    if (focus) focus.getWorldPosition(goal.t);
    const kc = ease(dt, 4); cam.t.lerp(goal.t, kc); cam.th = lerp(cam.th, goal.th, kc); cam.ph = lerp(cam.ph, goal.ph, kc); cam.r = lerp(cam.r, goal.r, kc);
    camera.position.set(cam.t.x + Math.sin(cam.th) * Math.sin(cam.ph) * cam.r, cam.t.y + Math.cos(cam.ph) * cam.r, cam.t.z + Math.cos(cam.th) * Math.sin(cam.ph) * cam.r);
    camera.position.x = clamp(camera.position.x, -2.35, 2.35); camera.position.y = clamp(camera.position.y, 0.4, 2.75); camera.position.z = clamp(camera.position.z, -1.4, 3.25); camera.lookAt(cam.t);
    // Horloge
    const d = new Date(); hS.rotation.z = -d.getSeconds() * Math.PI / 30; hM.rotation.z = -(d.getMinutes() + d.getSeconds() / 60) * Math.PI / 30; hH.rotation.z = -(d.getHours() % 12 + d.getMinutes() / 60) * Math.PI / 6;
    // État du patient
    const A = st.arrest;
    sm.pain = lerp(sm.pain, A ? 0 : (look.pain || 0) * (st.relieved ? 0.3 : 1) * (st.stabilized ? 0.7 : 1), k);
    sm.fear = lerp(sm.fear, A ? 0 : st.sev === 'critical' ? 0.9 : st.sev === 'warn' ? 0.5 : 0.1, k);
    sm.drowsy = lerp(sm.drowsy, A ? 0 : (cfg.somnolent || 0) + clamp((14 - st.gcs) / 5) * 0.8 + clamp((75 - st.pas) / 25) * 0.5, k);
    sm.cyan = lerp(sm.cyan, clamp((93 - st.spo2) / 13), k); sm.pale = lerp(sm.pale, A ? 1 : Math.max(clamp((105 - st.pas) / 35), (look.sweat || 0) * 0.45), k);
    sm.flush = lerp(sm.flush, (look.flush || 0) + clamp((st.temp - 38) / 2) * 0.45, k); sm.sweat = lerp(sm.sweat, clamp((100 - st.pas) / 25 + (look.sweat || 0) * (st.stabilized ? 0.2 : 1) + clamp((st.temp - 38.5) / 1.5) * 0.5), k);
    sm.dysp = lerp(sm.dysp, A ? 0 : clamp((st.fr - 20) / 14), k); sm.dead = lerp(sm.dead, A ? 1 : 0, ease(dt, 2)); sm.sit = lerp(sm.sit, VIEWS[viewName].sit ? 1 : 0, ease(dt, 3));
    const wave = sm.pain * (0.75 + 0.25 * Math.sin(t * 0.9));
    // Respiration
    if (!st.paused) { holdT = Math.max(0, holdT - dt); deepT = Math.max(0, deepT - dt); } const still = holdT > 0;
    const ph = st.paused || still ? breath % 1 : ((breath += dt * (A ? 0 : Math.max(5, st.fr) * (deepT > 0 ? 0.6 : 1)) / 60) % 1); const b = ph < 0.4 ? 0.5 - 0.5 * Math.cos(ph / 0.4 * Math.PI) : 0.5 + 0.5 * Math.cos(Math.min(1, (ph - 0.4) / 0.45) * Math.PI);
    trunk.morphTargetInfluences[0] = b * (0.75 + sm.dysp * 0.8 + (deepT > 0 ? 0.7 : 0)); on.breath && on.breath(ph, dt, still, deepT > 0);
    if (M && M.bat && !st.paused) { const p = (t * st.fc / 60) % 1; trunk.morphTargetInfluences[1] = A ? 0 : Math.exp(-(((p - 0.22) / 0.13) ** 2)); }
    if (cfg.genou) { // Lachman : trois tractions à droite, puis trois à gauche
      lachT = Math.max(0, lachT - dt); const u = 9 - lachT; for (const [k, l] of Object.entries(kneeLegs)) { const v = u - (k === 'D' ? 1 : 5), on3 = lachT > 0 && v > 0 && v < 3.6 ? Math.max(0, Math.sin(v / 1.2 * Math.PI * 2 - Math.PI / 2) * 0.5 + 0.5) : 0, w = on3 * (cfg.genou === k ? 1 : 0.2); l.morphTargetInfluences[0] = w; feet[k === 'D' ? 0 : 1].position.y = -0.055 + 0.048 * w; }
    }
    ankT = Math.max(0, ankT - dt); for (const q of anklets) q.visible = ankT > 0;
    for (const f of follow) { const q = delta(f.x, f.y, f.front, trunk.morphTargetInfluences[0]); f.o.position.set(f.p.x + q.x - f.x, f.p.y, f.p.z + q.z + (M && M.bat && f.front ? trunk.morphTargetInfluences[1] * M.bat * gauss(f.x - M.x, M.w) * gauss(f.y - M.y, M.h) : 0)); }
    if (held) { const [x, y, fr] = probe.userData.at, q = delta(x, y, fr, trunk.morphTargetInfluences[0]); probe.position.copy(probe.userData.rest); probe.position.x += q.x - x; probe.position.z += q.z; }
    // Position : semi-assis ou assis penché en avant
    const base = cfg.assise ? 0.55 : 0, up = lerp(base, 1, sm.sit), nq = Math.sin(clamp((3.2 - nuqueT) / 3.2) * Math.PI), tilt = (cfg.couche ? -1.5 : lerp(-0.72, 0.14, up)) + (cfg.nuque && nuqueT > 0 ? nq * 0.1 * cfg.nuque : 0);
    nuqueT = Math.max(0, nuqueT - dt); neck.rotation.x = nuqueT > 0 ? nq * lerp(0.62, 0.07, cfg.nuque || 0) : cfg.trismus ? -0.16 : 0; torso.rotation.x = tilt; torso.position.z = lerp(0, 0.02, sm.sit); rest.rotation.x = cfg.couche ? -1.53 : lerp(lerp(-0.76, -0.3, base), -1.45, sm.sit); pillow.visible = sm.sit < 0.6 && !cfg.couche;
    hips.rotation.x = lerp(-0.35, 0.02, sm.sit); hips.scale.z = lerp(1, 0.96, sm.sit);
    torso.rotation.z = Math.sin(t * 0.9) * 0.012 * sm.pain;
    // Regard : il suit le médecin
    neck.updateWorldMatrix(true, false); tmp.copy(camera.position); neck.worldToLocal(tmp); tmp.y -= 0.11;
    const behind = tmp.z < 0.05, yaw = behind ? 0 : clamp(Math.atan2(tmp.x, tmp.z), -0.75, 0.75), pit = behind ? 0.12 : clamp(-Math.atan2(tmp.y, Math.hypot(tmp.x, tmp.z)), -0.5, 0.6), kh = ease(dt, 2.2), aw = 1 - Math.max(sm.dead, sm.drowsy * 0.8);
    head.rotation.y = lerp(head.rotation.y, yaw * 0.65 * aw + Math.sin(t * 0.4) * 0.03, kh); head.rotation.x = lerp(head.rotation.x, lerp(0.3, 0.05, sm.sit) + pit * 0.35 * aw + sm.drowsy * 0.25 - wave * 0.07, kh); head.rotation.z = lerp(head.rotation.z, sm.dead * 0.35 + Math.sin(t * 0.31) * 0.03 + wave * 0.05, kh);
    gaze.next -= dt; if (gaze.next <= 0) { const away = Math.random() < 0.3; gaze.tx = away ? (Math.random() - 0.5) * 0.7 : 0; gaze.ty = away ? (Math.random() - 0.5) * 0.35 : 0; gaze.next = 0.7 + Math.random() * 2.4; }
    gaze.x = lerp(gaze.x, gaze.tx, ease(dt, 14)); gaze.y = lerp(gaze.y, gaze.ty, ease(dt, 14));
    head.updateWorldMatrix(true, false); look2.copy(camera.position); head.worldToLocal(look2); look2.y -= 0.107;
    const ey = behind ? 0 : clamp(Math.atan2(look2.x, look2.z) * aw + gaze.x, -0.5, 0.5), ex = behind ? 0 : clamp(-Math.atan2(look2.y, look2.z) * aw + gaze.y, -0.35, 0.35); // Nystagmus du Dix-Hallpike : rien pendant 3 s, puis secousses qui s'épuisent
    nystT = Math.max(0, nystT - dt); const ne = 16 - nystT, na = nystT > 0 && ne > 3 ? Math.sin(clamp((ne - 3) / 13) * Math.PI) ** 0.6 : 0, saw = (ne * 2.6) % 1, jerk = na * (saw < 0.75 ? saw / 0.75 : (1 - saw) * 4);
    for (const e of eyes) e.rotation.set(cfg.coma ? 0 : ex - jerk * 0.2, cfg.coma ? 0 : ey - jerk * 0.1, jerk * 0.5);
    if (cfg.regard) { // déviation du regard : au repos vers un côté, ne dépasse pas la ligne médiane de l'autre
      gazeT = Math.max(0, gazeT - dt); const u = 9 - gazeT, want = gazeT > 0 ? (u < 1.5 ? 0.34 : u < 4 ? 0.56 : u < 7.5 ? 0.03 : 0.34) : 0.36; gx = lerp(gx, want * cfg.regard, ease(dt, 5));
      for (const e of eyes) e.rotation.y = gx + gaze.x * 0.06; if (gazeT <= 0) head.rotation.y = lerp(head.rotation.y, 0.3 * cfg.regard, ease(dt, 2.5));
    }
    // Paupières, sourcils
    nextBlink -= dt; if (nextBlink <= 0) { blinkT = 0; nextBlink = 1.8 + Math.random() * 3.5; } let bl = 0; if (blinkT >= 0) { blinkT += dt; bl = Math.sin(clamp(blinkT / 0.17) * Math.PI); if (blinkT > 0.17) blinkT = -1; }
    const shut = clamp(Math.max(bl, sm.drowsy * 0.7, sm.dead * 0.75, wave * 0.38, cfg.coma ? 1 : 0) - sm.fear * (cfg.coma ? 0 : 0.08)) * (torchT > 0 ? 0.25 : 1); // la lampe : tu tiens les paupières ouvertes
    lids.forEach(l => { l.rotation.x = lerp(-0.62, 0.62, shut) + ex * 0.4; }); lowLids.forEach(l => { l.rotation.x = Math.PI + lerp(0.72, 0.38, Math.max(shut * 0.6, wave * 0.8)); });
    smileT = Math.max(0, smileT - dt); const browUp = smileT > 0 && smileT < 3.4 ? Math.sin(clamp((3.4 - smileT) / 3.4) * Math.PI) ** 0.5 : 0; smileT2 = lerp(smileT2, smileT > 3.4 ? 1 : 0, ease(dt, 5));
    brows.forEach((q, i) => { const s = i ? 1 : -1; q.rotation.z = s * (-0.05 - 0.36 * Math.max(sm.fear * 0.6, wave * 0.75)); q.position.y = 0.1335 + (cfg.trismus ? 0.006 : 0) + browUp * 0.0125 - wave * 0.0035 + sm.fear * 0.004; q.position.x = s * (0.033 - wave * 0.003); });
    // Bouche
    const speaking = !A && (talking || now2() < talkUntil); if (speaking) speak += dt;
    const syl = speaking ? 0.35 + 0.65 * Math.abs(Math.sin(speak * 10.5)) * (0.6 + 0.4 * Math.sin(speak * 3.1)) : 0;
    sm.open = lerp(sm.open, Math.max(syl * 0.017, sm.dysp * (0.004 + b * 0.007), sm.dead * 0.012, wave > 0.55 && !speaking ? 0.0045 : 0), ease(dt, 22));
    if (cfg.trismus) sm.open = Math.min(sm.open, 0.0035);
    const wide = 0.0265 + (cfg.trismus ? 0.0075 : 0) + wave * 0.004 - (speaking ? Math.max(0, Math.sin(speak * 4.3)) * 0.006 : 0), curve = -0.0075 * wave - 0.003 * sm.fear + (st.relieved ? 0.006 : 0) + 0.0015 + (cfg.trismus ? 0.011 : 0);
    drawLip(upLip, 1, sm.open, curve, wide, 0.0036); drawLip(dnLip, -1, sm.open, curve, wide, 0.0044); cavity.visible = sm.open > 0.0015; cavity.scale.set(wide * 0.84, Math.max(0.0008, sm.open * 0.55), 0.006); cavity.position.y = -curve * 0.3; teeth.visible = sm.open > 0.006; teeth.position.y = sm.open * 0.32 - curve * 0.3; if (pal) cavity.position.x = teeth.position.x = -pal * (0.003 + 0.004 * smileT2);
    // Peau
    const c = skin.color.copy(baseSkin); c.lerp(tmpC.set('#d9cdbb'), clamp(sm.pale) * 0.5); c.lerp(tmpC.set('#8f93b5'), sm.cyan * 0.45); c.lerp(tmpC.set('#e0705c'), clamp(sm.flush) * 0.3); spotted.color.copy(c); paleM.color.copy(c).multiply(tmpC.setRGB(0.87, 0.98, 1.12)); spotted.roughness = skin.roughness; veinM.color.copy(c).lerp(tmpC.set('#6f6f9a'), 0.3); lipM.color.set(lipBase).lerp(tmpC.set('#c9a79a'), clamp(sm.pale) * 0.6).lerp(tmpC.set('#6b6aa0'), sm.cyan * 0.8);
    skin.roughness = 0.62 - sm.sweat * 0.3; dropM.opacity = clamp(sm.sweat * 1.3); drops.forEach((q, i) => { q.position.y = q.userData.y ??= q.position.y; q.position.y -= ((t * 0.03 + i * 0.37) % 1) * 0.012; });
    // Réflexe rotulien
    if (kick) { kick.t += dt; const s = Math.sin(clamp(kick.t / 0.5) * Math.PI); feet[kick.i].rotation.x = -s * (cfg.reflexes || 0.35); if (kick.t > 0.5) kick = null; }
    // Jambes levées (Mingazzini) : le côté faible retombe sur le lit en moins de 5 secondes
    legT = Math.max(0, legT - dt); for (const [k, l] of Object.entries(legs)) { const on2 = legT > 0 && legT < 6 ? 1 : 0, fall = cfg.mingazzini === k ? clamp((4.9 - legT) / 2.6) : 0; l.rotation.x = lerp(l.rotation.x, -0.42 * on2 * (1 - fall), ease(dt, 5)); }
    toeT = Math.max(0, toeT - dt); bigToes.forEach((q, i) => { if (typeof cfg.babinski === 'string' && cfg.babinski !== 'DG'[i]) return; const y = Math.sin(clamp((5 - toeT) / 5) * Math.PI) * (toeT > 0 ? 1 : 0); q.position.z = 0.052 - y * 0.022; q.position.y = 0.178 + y * 0.004; q.rotation.x = -y * 0.9; q.scale.set(1, 1.35 + y * 0.45, 1); });
    // Bras tendus (Barré) : un côté faible descend peu à peu
    raise = Math.max(0, raise - dt); up2 = lerp(up2, raise > 0 ? 1 : 0, ease(dt, 4)); for (const [k, a] of Object.entries(arms)) { const drop = (cfg.barre || {})[k] || 0, el = clamp((5.2 - raise) / (drop > 1 ? 1.1 : 4)); a.rotation.x = -up2 * (1.15 - drop * el * 0.75); a.rotation.z = (k === 'D' ? 1 : -1) * up2 * 0.16;
      if (cfg.tremble) { a.rotation.x += Math.sin(t * 47 + (k === 'D' ? 0 : 1.3)) * 0.007 * cfg.tremble; a.rotation.z += Math.sin(t * 0.9 + (k === 'D' ? 0 : 2)) * 0.05 * cfg.tremble; }
      // Mains relevées ; astérixis : elles lâchent d'un coup puis se redressent, chacune à son rythme
      const w = wrists[k], beat1 = (t * 1.25 + (k === 'D' ? 0 : 0.43) + 0.2 * Math.sin(t * 0.7)) % 1, drop1 = cfg.flapping ? (beat1 < 0.14 ? beat1 / 0.14 : beat1 < 0.5 ? 1 - (beat1 - 0.14) / 0.36 : 0) : 0;
      w.quaternion.copy(wristAt[k]); if (cfg.flapping) w.rotateX(up2 * (-0.75 + drop1 * 1.0)); }
    // Brassard
    if (cuffRun) { cuffRun.t += dt; const g = 1 + 0.06 * Math.min(1, cuffRun.t); cuffs[cuffRun.k].scale.set(1, 1, g); if (cuffRun.t > 3) { const kk = cuffRun.k; cuffs[kk].scale.set(1, 1, 1); cuffRun = null; on.tension(kk); } }
    // Lampe
    torchT = Math.max(0, torchT - dt); torch.intensity = torchT > 0 ? 5 * clamp((cam.r / 0.92) ** 2.4, 0.12, 1) : 0; torch.position.copy(camera.position); const pu = lerp(pupils[0].scale.x, cfg.myosis ? 0.24 : torchT > 0 ? 0.55 : 1, ease(dt, 6)); pupils.forEach(p => p.scale.set(pu, pu, 0.6));
    // Stéthoscope
    if (held) {
      if (!st.paused) held.t += dt;
      probe.getWorldPosition(tmp); const n = V(0, 0, 1).applyQuaternion(probe.getWorldQuaternion(new THREE.Quaternion())), start = tmp.clone().addScaledVector(n, 0.016), end = camera.position.clone().add(V(0, -0.42, 0).applyQuaternion(camera.quaternion)), mid = start.clone().lerp(end, 0.45).add(V(0.07, -0.04, 0).applyQuaternion(camera.quaternion));
      tube.geometry.dispose(); tube.geometry = sweep([start, start.clone().addScaledVector(n, 0.012).add(V(0.028, -0.012, 0).applyQuaternion(camera.quaternion)), mid, end], [0.0052, 0.0055, 0.0055, 0.0055], 8, 26);
      const done = held.key && got.has(held.key), pr = held.key ? clamp(held.t / HOLD) : 0;
      if (held.t >= HOLD && !listened[+held.back]) { listened[+held.back] = true; on.listen && on.listen(held.back); }
      okRing.visible = guided && !!held.key && !done; if (okRing.visible) { okRing.geometry.dispose(); okRing.geometry = new THREE.RingGeometry(0.024, 0.0285, 40, 1, Math.PI / 2, -Math.PI * 2 * Math.max(0.01, pr)); ringM.side = THREE.DoubleSide; okRing.position.copy(probe.position).addScaledVector(V(0, 0, 1).applyQuaternion(probe.quaternion), 0.012); okRing.quaternion.copy(probe.quaternion); }
      if (held.key && !done && pr >= 1) { got.add(held.key); on.spot(held.key[0] === 'h' ? 'ex_ac' : 'ex_ap', held.key.slice(1)); }
    }
    for (const [key, m] of Object.entries(marks)) { m.ok.visible = guided && got.has(key); m.hint.visible = hints && tool === 'stetho' && !got.has(key); m.hint.material.opacity = 0.5 + 0.35 * Math.sin(t * 4); }
    if (ripple.visible) { ripple.userData.t += dt; const q = ripple.userData.t / 0.45; ripple.quaternion.copy(camera.quaternion); ripple.scale.setScalar(0.01 + q * 0.05); ripple.material.opacity = 0.9 * (1 - q); if (q >= 1) ripple.visible = false; }
    // Alarme lumineuse
    const crit = st.scoped && (st.sev === 'critical' || A), warn = st.scoped && st.sev === 'warn'; alarm.intensity = crit ? 1.2 + Math.sin(t * 7) * 1.2 : 0; led.material.color.set(crit ? '#ff3b3b' : warn ? '#f2b441' : '#2fbf71'); led.material.emissive.copy(led.material.color);
    scrT += dt; if (scrT > 0.045) { drawScreen(st.paused ? 0 : scrT); scrT = 0; }
  }
  const tmpC = new THREE.Color(), now2 = () => performance.now();
  cam.t.copy(goal.t); frame(); container.classList.add('ready');

  return {
    update(s) { const back = st.paused && !s.paused && held; Object.assign(st, s); if (back) setTimeout(() => held && on.probe && on.probe(lastSnd), 0); }, talk(x) { talking = !!x; }, talkFor(ms) { talkUntil = now2() + ms; }, setTool, setView, showHints(x) { hints = guided = !!x; }, setMute: drawBell,
    holdBreath(s) { holdT = s; deepT = 0; }, deepBreath(s) { deepT = s; holdT = 0; }, // Gestes demandés par écrit : la chambre les montre
    geste(id) {
      if (id === 'ex_meninge') { if (!cfg.collier) { nuqueT = 3.2; setView('visage'); } }
      else if (id === 'ex_pupilles') { zoomOn('visage'); torch.target.position.copy(goal.t); torchT = 5; }
      else if (id === 'kv_hallpike') { nystT = 16; zoomOn('visage'); }
      else if (id === 'ex_abdo') setView('ventre');
      else if (id === 'ex_ips') { setView('jambes'); ankT = 12; }
      else if (id === 'ex_membre' && cfg.genou || id === 'lc_lateral') genoux();
      else if (id === 'ex_membre' && cfg.piedPale) zoomOn('jambes');
      else if (id === 'lc_lachman') { genoux(); lachT = 9; }
      else if (id === 'es_peau') gros2(0.5);
      else if (id === 'km_abcde') gros2(0.13);
      else if (id === 'km_vilain') gros2(0.72);
      else if (id === 'km_tegument') setView('dos');
      else if (id === 'av_face') { zoomOn('visage'); smileT = 7.5; }
      else if (id === 'av_regard') { zoomOn('visage'); gazeT = 9; }
      else if (id === 'av_langage' || id === 'av_champ') setView('visage');
      else if (id === 'av_moteur') { this.armsUp(); legT = 12; }
      else if (id === 'av_reflexes') { zoomOn('jambes'); toeT = 5; }
      else if (id === 'ex_neuro') { if (cfg.regard) return; if (cfg.babinski) { zoomOn('jambes'); toeT = 5; kick = { i: 1, t: 0 }; } else if (!cfg.coma && !cfg.confus) this.armsUp(); }
    }, armsUp() { raise = 6; lift(); if (viewName !== 'ensemble') setView('ensemble'); },
    get tool() { return tool; }, get view() { return viewName; },
    // Pour les tests : position à l'écran d'un point du tronc
    screenOf(x, y, front = true) { const q = trunk.localToWorld(surf(x, y, front).p).project(camera), b = dom.getBoundingClientRect(); return { x: b.left + (q.x + 1) / 2 * b.width, y: b.top + (1 - q.y) / 2 * b.height }; },
    _step: s => { for (let i = 0; i < s * 30; i++) step(1 / 30); renderer.render(scene, camera); }, _info: () => renderer.info.render,
    dispose() {
      alive = false; cancelAnimationFrame(raf); ro.disconnect();
      scene.traverse(o => { o.geometry?.dispose?.(); if (o.material) [].concat(o.material).forEach(m => { m.map?.dispose?.(); m.dispose?.(); }); });
      scene.environment?.dispose?.(); pmrem.dispose(); renderer.dispose(); renderer.forceContextLoss(); dom.remove();
    },
  };
}
window.Room3D = { mount: (...a) => { try { return mount(...a); } catch (e) { console.error('Chambre 3D indisponible', e); return null; } }, supported, HEART, LUNG };
window.dispatchEvent(new Event('room3d-ready'));
