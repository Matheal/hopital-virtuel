// Signes visibles sur la peau du patient 3D : dessinés ici, posés sur le corps par js/room3d.js.
// cfg.signes = [{ t: type, sur: 'legD'|'armG'|'trunk'|'head'|'handD'|…, en: [position], w, h, g: geste qui le montre, touche }]
// Position : jambe [z, angle], bras [y, angle] (angle 0 = devant, + = côté externe) ; tronc [x, y, devant ?] ; autres [x, y, z, nx, ny, nz].
// touche : 'blanc' (pâlit sous le doigt), 'creux' (garde l'empreinte), 'rien'. L'app ne nomme jamais le signe.
import * as THREE from 'three';

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const hasard = g => { let s = g || 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const PX = 2600; // pixels par mètre de peau (bornés plus bas)

// Une rougeur se voit moins, et plus sombre, sur une peau foncée
export function teintes(peau) {
  const c = new THREE.Color(peau), hsl = {}; c.getHSL(hsl, THREE.SRGBColorSpace);
  const f = clamp((0.68 - hsl.l) / 0.4), mix = (a, b) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), f).getHexString();
  const peauF = (k, q = 0) => '#' + new THREE.Color(peau).multiplyScalar(k).lerp(new THREE.Color('#ffffff'), q).getHexString();
  return { f, rouge: mix('#c23a34', '#43161c'), rose: mix('#dc6a60', '#5a2428'), violet: mix('#6a2048', '#220a19'), vif: mix('#a82a2c', '#8a2f33'), brun: peauF(0.42), pale: peauF(1.08, 0.38), creux: peauF(0.62), croute: '#4a1c18' };
}

function toile(w, h, dessin) {
  const W = Math.round(clamp(w * PX, 128, 1024)), H = Math.round(clamp(h * PX, 128, 1024)), c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'); g.scale(W / w, H / h); g.translate(w / 2, h / 2); dessin(g); // dessin en mètres, origine au centre
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}
// Contour irrégulier, toujours le même pour une même graine
function forme(g, x, y, rx, ry, irr, R) {
  const p = [R() * 6.3, R() * 6.3, R() * 6.3, R() * 6.3], n = 96; g.beginPath();
  for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, k = 1 + irr * (0.45 * Math.sin(a * 2 + p[0]) + 0.35 * Math.sin(a * 5 + p[1]) + 0.22 * Math.sin(a * 11 + p[2]) + 0.12 * Math.sin(a * 23 + p[3])); g.lineTo(x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k); }
  g.closePath();
}
const doux = (g, x, y, rx, ry, col, a = 1) => { g.save(); g.translate(x, y); g.scale(rx, ry); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1), rgb = new THREE.Color(col).getStyle().replace('rgb(', 'rgba('); for (const [s, k] of [[0, 1], [0.45, 0.85], [0.75, 0.4], [1, 0]]) q.addColorStop(s, rgb.replace(')', `,${k * a})`)); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); };
const plein = (g, x, y, rx, ry, irr, R, col, a) => { g.globalAlpha = a; g.fillStyle = col; forme(g, x, y, rx, ry, irr, R); g.fill(); g.globalAlpha = 1; };

// Chaque type : couleur(g, w, h, T, R), relief éventuel (blanc = en relief sur fond noir), et bulles [u, v, rayon, aplatie ?]
const TYPES = {
  placard: { touche: 'blanc', brillance: 0.45,
    couleur(g, w, h, T, R) { plein(g, 0, 0, w * 0.41, h * 0.41, 0.09, R, T.rouge, 0.74); for (let i = 0; i < 26; i++) doux(g, (R() - 0.5) * w * 0.7, (R() - 0.5) * h * 0.7, w * (0.04 + R() * 0.07), h * (0.03 + R() * 0.05), T.vif, 0.16); },
    relief(g, w, h, R) { plein(g, 0, 0, w * 0.41, h * 0.41, 0.09, R, '#fff', 0.7); } },
  rougeur: { touche: 'blanc', brillance: 0.36, couleur(g, w, h, T) { doux(g, 0, 0, w / 2, h / 2, T.rouge, 0.82); doux(g, 0, 0, w * 0.3, h * 0.3, T.vif, 0.45); } },
  anneau: { touche: 'blanc',
    couleur(g, w, h, T, R) { doux(g, 0, 0, w * 0.4, h * 0.4, T.rose, 0.28); g.lineWidth = w * 0.09; g.strokeStyle = T.rouge; g.globalAlpha = 0.3; forme(g, 0, 0, w * 0.385, h * 0.385, 0.035, hasard(5)); g.stroke(); g.lineWidth = w * 0.06; g.globalAlpha = 0.62; forme(g, 0, 0, w * 0.39, h * 0.39, 0.035, hasard(5)); g.stroke(); plein(g, 0, 0, 0.0016, 0.0016, 0.2, R, T.croute, 0.95); } },
  vesicules: { touche: 'rien',
    couleur(g, w, h, T, R) { for (let i = 0; i < 5; i++) doux(g, (R() - 0.5) * w * 0.45, (R() - 0.5) * h * 0.55, w * 0.3, h * 0.25, T.rouge, 0.6); },
    bulles(w, h, R) { const l = []; for (let k = 0; k < Math.max(1, Math.round(w * h * 2700)); k++) { const x = (R() - 0.5) * w * 0.44, y = (R() - 0.5) * h * 0.55; for (let i = 0; i < 7; i++) { const a = i * 1.05 + R(), d = i ? 0.0037 + R() * 0.0012 : 0; l.push([x + Math.cos(a) * d, y + Math.sin(a) * d, 0.0014 + R() * 0.0007]); } } return l; } },
  bulles: { touche: 'rien', force: 0.62,
    couleur(g, w, h, T, R) { for (let i = 0; i < 4; i++) plein(g, (R() - 0.5) * w * 0.4, (i / 3 - 0.5) * h * 0.55, w * (0.2 + R() * 0.08), h * 0.14, 0.12, R, T.rouge, 1); },
    relief(g, w, h, R) { for (let i = 0; i < 4; i++) plein(g, (R() - 0.5) * w * 0.4, (i / 3 - 0.5) * h * 0.55, w * (0.2 + R() * 0.08), h * 0.14, 0.12, R, '#fff', 0.6); },
    bulles(w, h, R) { const l = []; for (let e = 0; e < 200 && l.length < 8; e++) { const r = 0.0058 + R() * 0.0072, x = (R() - 0.5) * w * 0.6, y = (R() - 0.5) * h * 0.72; if (l.every(q => Math.hypot(q[0] - x, q[1] - y) > q[2] + r + 0.002)) l.push([x, y, r]); } return l; } },
  decollement: { touche: 'rien', brillance: 0.25,
    couleur(g, w, h, T, R) { for (let i = 0; i < w * h * 2300; i++) plein(g, (R() - 0.5) * w * 0.84, (R() - 0.5) * h * 0.84, 0.004 + R() * 0.006, 0.004 + R() * 0.006, 0.3, R, T.violet, 0.62); const n = Math.max(1, Math.round(w * h * 90)); for (let i = 0; i < n; i++) { const x = (R() - 0.5) * w * 0.45, y = (R() - 0.5) * h * 0.5, r = 0.015 + R() * 0.01, q = Math.round(R() * 9e5) + 3; plein(g, x, y, r * 1.12, r * 0.86, 0.22, hasard(q), T.pale, 0.9); plein(g, x, y, r, r * 0.74, 0.22, hasard(q), T.vif, 0.92); } },
    bulles(w, h, R) { return Array.from({ length: Math.max(2, Math.round(w * h * 160)) }, () => [(R() - 0.5) * w * 0.65, (R() - 0.5) * h * 0.7, 0.006 + R() * 0.005, 0.28]); } },
  papillon: { touche: 'blanc',
    couleur(g, w, h, T, R) { for (const s of [-1, 1]) for (let i = 0; i < 7; i++) doux(g, s * w * (0.2 + 0.035 * i), h * (0.02 - 0.02 * i + (R() - 0.5) * 0.06), w * 0.15, h * (0.25 - 0.012 * i), T.rouge, 0.34); doux(g, 0, -h * 0.02, w * 0.16, h * 0.2, T.rouge, 0.6); } },
  vergetures: { touche: 'rien',
    couleur(g, w, h, T, R) { g.lineCap = 'round'; for (let i = 0; i < 6; i++) { const x = (i / 5 - 0.5) * w * 0.7, q = (R() - 0.5) * 0.01; for (const [l, a] of [[0.0068, 0.34], [0.0042, 0.6]]) { g.lineWidth = l; g.globalAlpha = a; g.strokeStyle = T.violet; g.beginPath(); g.moveTo(x - 0.006, -h * (0.28 + 0.12 * Math.sin(i * 2))); g.quadraticCurveTo(x + q, 0, x + 0.008, h * (0.3 + 0.1 * Math.cos(i * 3))); g.stroke(); } } g.globalAlpha = 1; } },
  griffures: { touche: 'blanc',
    couleur(g, w, h, T, R) { g.lineCap = 'round'; g.strokeStyle = T.rouge; for (let k = 0; k < 4; k++) { const x = (R() - 0.5) * w * 0.4, y = (R() - 0.5) * h * 0.6, a = 0.5 + R(); for (let i = 0; i < 3; i++) { g.globalAlpha = 0.55 + R() * 0.3; g.lineWidth = 0.0009; const X = x + i * 0.0045, L = 0.011 + R() * 0.008; g.beginPath(); g.moveTo(X, y - L * a); g.lineTo(X + 0.004, y + L); g.stroke(); } } g.globalAlpha = 1; } },
  decolore: { touche: 'rien', couleur(g, w, h, T, R) { plein(g, -w * 0.13, -h * 0.05, w * 0.2, h * 0.24, 0.16, R, '#fbeee4', 0.88); plein(g, w * 0.2, h * 0.16, w * 0.13, h * 0.12, 0.18, R, '#fbeee4', 0.88); plein(g, w * 0.17, -h * 0.24, w * 0.09, h * 0.08, 0.15, R, '#fbeee4', 0.85); } },
  pigment: { touche: 'rien', couleur(g, w, h, T, R) { doux(g, 0, 0, w / 2, h / 2, T.brun, 0.62); for (let i = 0; i < 50; i++) doux(g, (R() - 0.5) * w * 0.6, (R() - 0.5) * h * 0.6, 0.003, 0.003, T.brun, 0.3); } },
  plis: { touche: 'rien', couleur(g, w, h, T) { doux(g, 0, 0, w / 2, h / 2, T.brun, 0.3); g.strokeStyle = T.brun; g.lineCap = 'round'; g.globalAlpha = 0.85; g.lineWidth = 0.0019; for (const [a, b, c, d, e, f] of [[-0.38, -0.12, 0, -0.26, 0.36, -0.2], [-0.36, 0.02, 0, -0.06, 0.3, 0.12], [-0.3, -0.08, -0.08, 0.12, -0.1, 0.4]]) { g.beginPath(); g.moveTo(a * w, b * h); g.quadraticCurveTo(c * w, d * h, e * w, f * h); g.stroke(); } g.globalAlpha = 1; } },
  cicatrice: { touche: 'rien', couleur(g, w, h, T) { g.strokeStyle = T.brun; g.lineCap = 'round'; g.lineWidth = 0.0032; g.globalAlpha = 0.85; g.beginPath(); g.moveTo(-w * 0.38, -h * 0.2); g.lineTo(w * 0.38, h * 0.2); g.stroke(); g.lineWidth = 0.0012; for (let i = -3; i <= 3; i++) { const x = i / 8.5 * w, y = x * h * 0.4 / (w * 0.76); g.beginPath(); g.moveTo(x - 0.001, y - 0.004); g.lineTo(x + 0.001, y + 0.004); g.stroke(); } g.globalAlpha = 1; } },
  urticaire: { touche: 'blanc',
    couleur(g, w, h, T, R) { plaques(w, h, R, (x, y, rx, ry, q) => { plein(g, x, y, rx * 1.12, ry * 1.12, 0.16, hasard(q), T.rose, 0.4); plein(g, x, y, rx, ry, 0.16, hasard(q), T.rose, 0.72); doux(g, x, y, rx * 0.7, ry * 0.7, T.pale, 0.4); }); },
    relief(g, w, h, R) { plaques(w, h, R, (x, y, rx, ry, q) => { plein(g, x, y, rx, ry, 0.16, hasard(q), '#fff', 0.85); }); } },
  etoiles: { touche: 'blanc', couleur(g, w, h, T, R) { g.strokeStyle = T.vif; for (const [x, y, r] of [[-0.3, 0.1, 0.0085], [0.05, -0.22, 0.01], [0.27, 0.12, 0.0075], [-0.05, 0.27, 0.006], [0.33, -0.25, 0.0065]]) { const X = x * w, Y = y * h; doux(g, X, Y, r, r, T.rouge, 0.35); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + R() * 0.4, l = r * (0.65 + R() * 0.4); g.lineWidth = 0.0005; g.globalAlpha = 0.85; g.beginPath(); g.moveTo(X, Y); g.quadraticCurveTo(X + Math.cos(a + 0.35) * l * 0.5, Y + Math.sin(a + 0.35) * l * 0.5, X + Math.cos(a) * l, Y + Math.sin(a) * l); g.stroke(); } plein(g, X, Y, 0.0013, 0.0013, 0.1, R, T.vif, 1); } } },
  boutons: { touche: 'blanc', couleur(g, w, h, T, R) { for (let i = 0; i < 24; i++) { const x = (R() - 0.5) * w * 0.8, y = (R() - 0.5) * h * 0.8; doux(g, x, y, 0.004, 0.004, T.rouge, 0.8); plein(g, x, y, 0.0013, 0.0013, 0.15, R, T.vif, 0.9); } g.strokeStyle = T.rouge; g.lineWidth = 0.0008; g.globalAlpha = 0.6; for (let i = 0; i < 6; i++) { const x = (R() - 0.5) * w * 0.6, y = (R() - 0.5) * h * 0.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 0.006, y + 0.018); g.stroke(); } g.globalAlpha = 1; } },
  ocre: { touche: 'rien', couleur(g, w, h, T, R) { for (let i = 0; i < 12; i++) doux(g, (R() - 0.5) * w * 0.4, (R() - 0.5) * h * 0.5, w * 0.24, h * 0.2, '#6b3a20', 0.26); for (let i = 0; i < 160; i++) doux(g, (R() - 0.5) * w * 0.7, (R() - 0.5) * h * 0.75, 0.0016, 0.0016, '#5a2a14', 0.5); } },
  reseau: { touche: 'rien', couleur(g, w, h, T, R) { g.lineCap = 'round'; for (let i = 0; i < 9; i++) { const a = -2.7 + i * 0.63 + R() * 0.2, l = w * (0.3 + R() * 0.14); let x = Math.cos(a) * w * 0.07, y = Math.sin(a) * h * 0.07; g.beginPath(); g.moveTo(x, y); for (let k = 1; k < 7; k++) { const b = a + Math.sin(k * 1.9 + i) * 0.3; x += Math.cos(b) * l / 6; y += Math.sin(b) * l / 6 * h / w; g.lineTo(x, y); } g.strokeStyle = '#54607f'; g.lineJoin = 'round'; for (const [e, o] of [[0.0052, 0.2], [0.0026, 0.4]]) { g.lineWidth = e; g.globalAlpha = o; g.stroke(); } } g.globalAlpha = 1; } },
  sillons: { touche: 'rien', couleur(g, w, h, T, R) { g.lineCap = 'round'; g.lineJoin = 'round'; for (let i = 0; i < 6; i++) { let x = (i / 5 - 0.5) * w * 0.72, y = (R() - 0.5) * h * 0.4; doux(g, x, y, 0.004, 0.005, T.rouge, 0.45); g.strokeStyle = '#6d6059'; g.lineWidth = 0.0007; g.globalAlpha = 0.9; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += k % 2 ? -0.0009 : 0.0014; y += 0.0011; g.lineTo(x, y); } g.stroke(); plein(g, x, y, 0.0008, 0.0008, 0.1, R, '#f4ead8', 1); } } },
  empreinte: { couleur(g, w, h, T) { doux(g, 0, 0, w / 2, h / 2, T.pale, 1); doux(g, 0, 0, w * 0.35, h * 0.35, T.pale, 1); } },
  godet: { couleur(g, w, h, T) { doux(g, 0, 0, w * 0.46, h * 0.46, T.creux, 1); doux(g, w * 0.07, h * 0.09, w * 0.27, h * 0.25, T.pale, 0.55); }, relief(g, w, h) { g.fillStyle = '#fff'; g.fillRect(-w, -h, 2 * w, 2 * h); doux(g, 0, 0, w * 0.44, h * 0.44, '#000', 1); } },
};
function plaques(w, h, R, f) { const l = []; for (let e = 0; e < 90 && l.length < 9; e++) { const rx = 0.011 + R() * 0.017, ry = rx * (0.65 + R() * 0.4), x = (R() - 0.5) * (w - 2.6 * rx), y = (R() - 0.5) * (h - 2.6 * ry), q = 3 + Math.round(R() * 9e5); if (l.every(k => Math.hypot(k[0] - x, k[1] - y) > (k[2] + rx) * 0.95)) { l.push([x, y, rx]); f(x, y, rx, ry, q); } } }

// Morceau de peau repris du maillage hôte, avec sa propre texture : il suit donc le corps et la respiration.
// repere(p, n) → [u, v] en mètres, ou null si ce point de peau est hors sujet.
function morceau(hote, repere, w, h, ecart) {
  const G = hote.geometry, P = G.attributes.position, N = G.attributes.normal, ix = G.index ? G.index.array : null, nt = (ix ? ix.length : P.count) / 3, uv = [], p = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) uv.push(repere(p.fromBufferAttribute(P, i), n.fromBufferAttribute(N, i)));
  const pos = [], nor = [], tex = [], tri = [], M = (G.morphAttributes.position || []).map(() => []), W = w / 2, H = h / 2;
  for (let t = 0; t < nt; t++) {
    const v = [0, 1, 2].map(j => (ix ? ix[t * 3 + j] : t * 3 + j)), q = v.map(i => uv[i]); if (q.some(x => !x)) continue;
    const U = q.map(x => x[0]), Y = q.map(x => x[1]); if (Math.min(...U) > W || Math.max(...U) < -W || Math.min(...Y) > H || Math.max(...Y) < -H || Math.max(...U) - Math.min(...U) > (q[0][2] || 9)) continue;
    for (const i of v) { p.fromBufferAttribute(P, i); n.fromBufferAttribute(N, i); pos.push(p.x + n.x * ecart, p.y + n.y * ecart, p.z + n.z * ecart); nor.push(n.x, n.y, n.z); tex.push(uv[i][0] / w + 0.5, uv[i][1] / h + 0.5); (G.morphAttributes.position || []).forEach((a, k) => M[k].push(a.getX(i) + n.x * ecart, a.getY(i) + n.y * ecart, a.getZ(i) + n.z * ecart)); }
    tri.push([...v, ...U, ...Y]);
  }
  const g = new THREE.BufferGeometry(), f = a => new THREE.Float32BufferAttribute(a, 3); g.setAttribute('position', f(pos)); g.setAttribute('normal', f(nor)); g.setAttribute('uv', new THREE.Float32BufferAttribute(tex, 2));
  if (M.length) { g.morphAttributes.position = M.map(f); g.morphAttributes.normal = M.map(() => f(nor)); }
  // Point de la peau aux coordonnées (u, v)
  const point = (u, v) => { for (const [a, b, c, u0, u1, u2, v0, v1, v2] of tri) { const d = (v1 - v2) * (u0 - u2) + (u2 - u1) * (v0 - v2); if (Math.abs(d) < 1e-12) continue; const x = ((v1 - v2) * (u - u2) + (u2 - u1) * (v - v2)) / d, y = ((v2 - v0) * (u - u2) + (u0 - u2) * (v - v2)) / d, z = 1 - x - y; if (x < -1e-4 || y < -1e-4 || z < -1e-4) continue; const m = A => new THREE.Vector3(A.getX(a) * x + A.getX(b) * y + A.getX(c) * z, A.getY(a) * x + A.getY(b) * y + A.getY(c) * z, A.getZ(a) * x + A.getZ(b) * y + A.getZ(c) * z); return { p: m(P), n: m(N).normalize() }; } return null; };
  return { g, point, vide: !tri.length };
}
// Repère à plat autour d'un point c, vu selon la direction d
function plat(c, d, haut) {
  const n = d.clone().normalize(), U = new THREE.Vector3().crossVectors(haut || (Math.abs(n.y) > 0.9 ? new THREE.Vector3(0, 0, -1) : new THREE.Vector3(0, 1, 0)), n).normalize(), W = new THREE.Vector3().crossVectors(n, U), q = new THREE.Vector3();
  return (p, m) => (m.dot(n) < 0.12 ? null : [q.subVectors(p, c).dot(U), q.dot(W)]);
}
// Repère enroulé autour d'un membre : axe(t) donne son centre, t = z (jambe) ou y (bras)
const enroule = (axe, long, s, t0, a, R) => p => { const c = axe(long === 'z' ? p.z : p.y); let th = Math.atan2((p.x - c.x) * s, long === 'z' ? p.y - c.y : p.z - c.z) - a; th = Math.atan2(Math.sin(th), Math.cos(th)); return [th * R, long === 'z' ? t0 - p.z : p.y - t0, R * 2]; };

export function poserSignes(liste, { hotes, axes, peau, suivre }) {
  const T = teintes(peau), poses = [];
  const habille = (hote, type, m, w, h, graine, force) => {
    const D = TYPES[type], relief = D.relief && toile(w, h, g => { g.fillStyle = '#000'; g.fillRect(-w, -h, 2 * w, 2 * h); D.relief(g, w, h, hasard(graine)); }), map = toile(w, h, g => D.couleur(g, w, h, T, hasard(graine))); map.colorSpace = THREE.SRGBColorSpace;
    const x = new THREE.Mesh(m.g, new THREE.MeshStandardMaterial({ map, bumpMap: relief || null, bumpScale: type === 'godet' ? 3 : 1.6, transparent: true, opacity: force || D.force || 1, depthWrite: false, roughness: D.brillance || 0.62, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    x.receiveShadow = true; x.renderOrder = 1; if (hote.morphTargetInfluences) x.morphTargetInfluences = hote.morphTargetInfluences; hote.add(x); return x;
  };
  const cloque = new THREE.MeshPhysicalMaterial({ color: new THREE.Color('#f6e3bd').lerp(new THREE.Color(peau), 0.32), roughness: 0.16, clearcoat: 0.9, clearcoatRoughness: 0.1 }), boule = new THREE.SphereGeometry(1, 20, 14);
  liste.forEach((s, k) => {
    const hote = hotes[s.sur], D = TYPES[s.t] || {}; if (!hote) return;
    const cote = s.sur.endsWith('D') ? -1 : 1, graine = 11 + k * 977, w = s.w || 0.06, h = s.h || s.w || 0.06; let rep, dir;
    if (/^(leg|arm)/.test(s.sur)) { const z = s.sur[0] === 'l', axe = t => axes[z ? 'jambe' : 'bras'](cote, t), a = s.en[1] || 0; rep = enroule(axe, z ? 'z' : 'y', cote, s.en[0], a, s.R || (z ? 0.06 : 0.038)); dir = z ? new THREE.Vector3(cote * Math.sin(a), Math.cos(a), 0) : new THREE.Vector3(cote * Math.sin(a), 0, Math.cos(a)); }
    else if (s.sur === 'trunk') { const [x, y, f = true, lat = 0] = s.en; dir = new THREE.Vector3(lat, 0, f ? 1 : -1).normalize(); rep = plat(new THREE.Vector3(x, y, 0), dir); }
    else { const [x, y, z, a, b, c] = s.en; dir = new THREE.Vector3(a, b, c).normalize(); rep = plat(new THREE.Vector3(x, y, z), dir); }
    const m = morceau(hote, rep, w, h, 0.0009); if (m.vide) { console.warn('Signe hors du corps', s.t, s.sur); return; }
    const c0 = m.point(0, 0) || { p: new THREE.Vector3(...(s.en.length > 3 ? s.en.slice(0, 3) : [0, 0, 0])), n: dir }, ancre = new THREE.Object3D(); ancre.position.copy(c0.p); hote.add(ancre);
    if (D.couleur) habille(hote, s.t, m, w, h, graine, s.force);
    if (D.bulles) for (const [u, v, r, plate] of D.bulles(w, h, hasard(graine + 5))) { const q = m.point(u, v); if (!q) continue; const b = new THREE.Mesh(boule, cloque); b.scale.set(r, r, r * (plate || 0.72)); b.position.copy(q.p); b.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), q.n); b.castShadow = !plate; b.receiveShadow = true; hote.add(b); if (s.sur === 'trunk' && s.en[2] !== false) suivre(b, q.p.x, q.p.y); }
    poses.push({ ...s, hote, rep, w, h, ancre, n: dir, touche: s.touche || D.touche || 'rien', graine });
  });
  const tmp = new THREE.Vector3(), up = new THREE.Vector3(0, 0, 1);
  return {
    poses,
    // Signe touché ? (point en coordonnées du monde, sur l'objet hote)
    en(objet, monde) { return poses.find(s => { if (s.hote !== objet) return false; objet.worldToLocal(tmp.copy(monde)); const q = s.rep(tmp, s.n); return q && Math.abs(q[0]) < s.w * 0.46 && Math.abs(q[1]) < s.h * 0.46; }) || null; },
    // Trace du doigt : pâleur passagère ou creux qui reste
    presser(s, monde) {
      if (s.touche === 'rien') return null; const p = s.hote.worldToLocal(monde.clone()), n = s.n.clone(); let b = 9; const P = s.hote.geometry.attributes.position, N = s.hote.geometry.attributes.normal;
      for (let i = 0; i < P.count; i++) { const d = tmp.fromBufferAttribute(P, i).distanceTo(p); if (d < b) { b = d; n.fromBufferAttribute(N, i); } }
      const l = s.touche === 'creux' ? 0.042 : 0.03, m = morceau(s.hote, plat(p, n, Math.abs(n.y) > 0.9 ? up : null), l, l, 0.0013); if (m.vide) return null;
      const x = habille(s.hote, s.touche === 'creux' ? 'godet' : 'empreinte', m, l, l, 3); x.renderOrder = 2;
      return { x, t: 0, dure: s.touche === 'creux' ? 16 : 2.4, jeter() { s.hote.remove(x); x.geometry.dispose(); x.material.map.dispose(); x.material.bumpMap?.dispose(); x.material.dispose(); } };
    },
  };
}
