// Le hall d'entrée de l'accueil : quatre portes, l'accueil, des bancs, la lumière du matin (ou du soir en thème sombre). Monté par js/perso3d.js (mode « hall »).
// batirHall(K, opts) → { vit(t, dt), cadre(dt, tout), choisit(i), moi(M), fin() } : le personnage marche là où l'on clique, au clavier aussi (flèches), et la porte choisie s'ouvre.
export function batirHall(K, opts) {
  const { THREE, V, scene, cam, boite, dom, sol1, objet, met, bloc, tube, bille, sweep, tableau, canvasTex, parquet, humain, pose, calme } = K, PI = Math.PI, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), nuit = !!opts.nuit, on = opts.on || {};
  const Z = -4.2, HT = 3.5, BOIS = '#c79a62', BOIS2 = '#a87a48', CREME = '#fff7e8', VERT = '#2f6f64', DOUX = '#7fb0a2', CORAIL = '#c9603f', PX = [-4.7, -2.35, 2.35, 4.7], RESTE = [new THREE.Vector2(-0.35, 1.25)];
  scene.background = new THREE.Color(nuit ? '#4a3b2e' : '#f3e4ca');
  Object.assign(sol1.shadow.camera, { left: -8, right: 8, top: 7, bottom: -6, far: 22 }); sol1.shadow.mapSize.set(2048, 2048); sol1.position.set(nuit ? 2.5 : 4.6, nuit ? 5.5 : 7, 8); sol1.color.set(nuit ? '#ffcf96' : '#ffe9c6'); sol1.intensity = nuit ? 1.45 : 2; sol1.shadow.camera.updateProjectionMatrix(); scene.environmentIntensity = nuit ? 0.16 : 0.34; K.ciel.intensity = nuit ? 0.5 : 0.95; K.ciel.groundColor.set(nuit ? '#8a6238' : '#f0d3a0'); K.ciel.color.set(nuit ? '#d8b99a' : '#fff4e0');
  const plan = (w, h, c, p, r = [0, 0, 0]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ color: c, roughness: 0.92, emissive: c, emissiveIntensity: nuit ? 0.02 : 0.24 })); m.position.set(...p); m.rotation.set(...r); m.receiveShadow = true; scene.add(m); return m; };
  const panneau = (t, fond, encre, w = 640, h = 112, s = 60) => canvasTex(w, h, g => { g.fillStyle = fond; g.fillRect(0, 0, w, h); g.fillStyle = encre; g.font = `700 ${s}px "Inter Tight", Inter, system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, w / 2, h / 2 + 3); });

  // Sol, murs, plafond
  { const s = parquet(9, 9, '#ecd2a4', '#e4c593'); s.material.map.wrapS = s.material.map.wrapT = THREE.RepeatWrapping; s.material.map.repeat.set(4, 3); s.material.map.anisotropy = 8; for (const x of [-9, 0, 9]) { const q = x ? new THREE.Mesh(s.geometry, s.material) : s; q.position.x = x; q.position.z = 0.3; q.rotation.x = -PI / 2; q.receiveShadow = true; scene.add(q); } }
  plan(18, HT, '#f9e6c4', [0, HT / 2, Z]); for (const s of [-1, 1]) plan(12, HT, '#f6dfb8', [s * 7.4, HT / 2, 1.5], [0, -s * PI / 2, 0]); plan(18, 12, '#fdf6e9', [0, HT, 1.5], [PI / 2, 0, 0]);
  // Les fenêtres des côtés, avec le ciel du moment
  const ciel = canvasTex(256, 200, (g, w, h) => { const d = g.createLinearGradient(0, 0, 0, h); (nuit ? ['#1d2547', '#5b4a6b', '#d08a5c'] : ['#bfe0ea', '#eaf3e6', '#fff3cf']).forEach((c, i) => d.addColorStop(i / 2, c)); g.fillStyle = d; g.fillRect(0, 0, w, h); g.fillStyle = nuit ? '#2c2b3a' : '#a9c9a0'; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(i * 32, h + 6 - (i * 13) % 17, 32, 0, 7); g.fill(); } });
  const verre = new THREE.MeshBasicMaterial({ map: ciel, toneMapped: false });
  for (const s of [-1, 1]) for (const z of [-2.4, 0.2, 2.8]) { const f = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 2.1), verre); f.position.set(s * 7.38, 1.75, z); f.rotation.y = -s * PI / 2; scene.add(f); }

  scene.add(objet(q => {
    // Soubassement en bois, plinthe, cimaise
    for (const [x, w] of [[-6.4, 2], [-3.52, 0.95], [0, 3.3], [3.52, 0.95], [6.4, 2]]) { bloc(w, 1.0, 0.04, '#ddb987', [x, 0.5, Z + 0.02]); bloc(w, 0.06, 0.08, BOIS, [x, 1.02, Z + 0.04], { r: 0.015 }); for (let i = 0; i < Math.round(w / 0.32); i++) bloc(0.012, 0.9, 0.01, '#c9a26c', [x - w / 2 + 0.16 + i * 0.32, 0.5, Z + 0.045]); }
    for (const s of [-1, 1]) { for (const z of [-2.4, 0.2, 2.8]) { for (const k of [-0.99, 0, 0.99]) bloc(0.07, 2.2, 0.07, CREME, [s * 7.35, 1.75, z + k], { r: 0.01 }); for (const y of [0.68, 1.9, 2.82]) bloc(0.07, 0.07, 2.05, CREME, [s * 7.35, y, z], { r: 0.01 }); bloc(0.3, 0.06, 2.15, BOIS, [s * 7.24, 0.64, z], { r: 0.015 }); } }
    // Les quatre portes : cadre, fronton
    PX.forEach(x => { for (const s of [-1, 1]) bloc(0.13, 2.5, 0.2, BOIS, [x + s * 0.83, 1.25, Z + 0.1], { r: 0.025 }); bloc(1.8, 0.14, 0.24, BOIS, [x, 2.5, Z + 0.12], { r: 0.025 }); bloc(1.8, 0.4, 0.08, VERT, [x, 2.8, Z + 0.08], { r: 0.03 }); bloc(1.66, 0.012, 0.9, DOUX, [x, 0.008, Z + 0.62], { r: 0.005 }); });
    // Le comptoir d'accueil
    bloc(2.0, 1.0, 0.55, BOIS, [0, 0.5, -2.75], { r: 0.09 }); bloc(1.8, 0.5, 0.03, DOUX, [0, 0.52, -2.465], { r: 0.05 }); bloc(2.16, 0.06, 0.7, CREME, [0, 1.02, -2.75], { r: 0.025 }); bloc(0.42, 0.29, 0.03, '#3a2e22', [0.55, 1.25, -2.85], { r: 0.012, rot: [0, 0.35, 0] }); met(tube(0.02, 0.1), '#8c7a63', [0.55, 1.08, -2.86]);
    met(tube(0.05, 0.12, 0.065), CORAIL, [-0.72, 1.11, -2.7]); for (let i = 0; i < 7; i++) { const a = i * 2.4; met(sweep([V(-0.72, 1.15, -2.7), V(-0.72 + Math.cos(a) * 0.05, 1.28, -2.7 + Math.sin(a) * 0.05), V(-0.72 + Math.cos(a) * 0.09, 1.35 + (i % 3) * 0.03, -2.7 + Math.sin(a) * 0.09)], [0.004, 0.004, 0.003], 6, 8), '#4d8a5e'); met(bille(0.03, 10), i % 2 ? '#f3c65b' : '#f0937a', [-0.72 + Math.cos(a) * 0.09, 1.37 + (i % 3) * 0.03, -2.7 + Math.sin(a) * 0.09]); }
    // Horloge
    met(tube(0.25, 0.05, 0.25, 40), BOIS2, [0, 2.95, Z + 0.04], { rot: [PI / 2, 0, 0] }); met(tube(0.215, 0.06, 0.215, 40), CREME, [0, 2.95, Z + 0.045], { rot: [PI / 2, 0, 0] }); { const d = new Date(), h = -(d.getHours() % 12 + d.getMinutes() / 60) * PI / 6, m = -d.getMinutes() * PI / 30; for (const [a, l, e] of [[h, 0.11, 0.018], [m, 0.165, 0.011]]) bloc(e, l, 0.008, '#3a2e22', [-Math.sin(a) * l / 2, 2.95 + Math.cos(a) * l / 2, Z + 0.083], { rot: [0, 0, a] }); }
    // Bancs
    for (const s of [-1, 1]) for (const z of [-1.1, 1.35]) { const x = s * 6.1; bloc(0.62, 0.09, 1.9, BOIS, [x, 0.38, z], { r: 0.03 }); for (const k of [-0.47, 0.47]) { bloc(0.56, 0.12, 0.88, k * s > 0 ? DOUX : '#e6a288', [x, 0.48, z + k], { r: 0.05 }); bloc(0.14, 0.42, 0.88, k * s > 0 ? DOUX : '#e6a288', [x + s * 0.27, 0.74, z + k], { r: 0.06, rot: [0, 0, -s * 0.12] }); } for (const k of [-0.8, 0.8]) for (const d of [-0.22, 0.22]) met(tube(0.022, 0.36), BOIS2, [x + d, 0.18, z + k]); }
    // Plantes, grandes et petites
    for (const [x, z, h] of [[-1.42, -3.75, 1.5], [1.42, -3.75, 1.35], [-6.75, -3.65, 1.75], [6.75, -3.65, 1.65], [6.7, 2.95, 1.5]]) { met(tube(0.17, 0.36, 0.23, 28), CORAIL, [x, 0.18, z]); met(tube(0.21, 0.02, 0.21, 28), '#5b4330', [x, 0.352, z]); for (let i = 0; i < 17; i++) { const a = i * 2.4, r = 0.13 + (i % 4) * 0.075, y = h * (0.62 + (i % 5) * 0.09); met(sweep([V(x, 0.34, z), V(x + Math.cos(a) * r * 0.45, y * 0.72, z + Math.sin(a) * r * 0.45), V(x + Math.cos(a) * r * 1.35, y, z + Math.sin(a) * r * 0.9)], [0.007, 0.036, 0.004], 8, 16), ['#4d8a5e', '#6ba577', '#3f7a55'][i % 3]); } }
    // Suspensions
    for (const x of [-2.77, 2.77]) { met(tube(0.008, 0.3), '#8c7a63', [x, HT - 0.15, -1.6]); met(tube(0.3, 0.2, 0.1, 32), nuit ? '#e8b06a' : CORAIL, [x, HT - 0.38, -1.6]); met(bille(0.085, 16), nuit ? '#ffe3a6' : '#fff4d6', [x, HT - 0.48, -1.6], { lueur: true }); }
  }));
  { const p = objet(() => { for (const x of [-4.8, -1.6, 1.6, 4.8]) bloc(0.16, 0.14, 11, BOIS, [x, HT - 0.07, 1.4], { r: 0.02 }); }); p.traverse(m => { m.castShadow = false; }); scene.add(p); } // poutres
  for (const x of nuit ? [-2.77, 2.77] : []) { const l = new THREE.PointLight('#ffb765', 9, 11, 1.7); l.position.set(x, HT - 0.95, -1.4); scene.add(l); }
  scene.add(tableau(panneau('Accueil', CREME, VERT, 420, 112, 62), 0.9, 0.24, [0, 0.55, -2.446]));

  // Chaque porte : la lumière derrière, deux battants vitrés qui coulissent, son nom, un point rouge si une partie est en cours
  const vitrage = new THREE.MeshStandardMaterial({ color: nuit ? '#8fb0a8' : '#d5ebe4', roughness: 0.12, transparent: true, opacity: 0.5 });
  const portes = (opts.portes || []).map(([nom, actif], i) => {
    const x = PX[i], fond = new THREE.Mesh(new THREE.PlaneGeometry(1.54, 2.42), new THREE.MeshBasicMaterial({ toneMapped: false, map: canvasTex(128, 200, (g, w, h) => { const d = g.createLinearGradient(0, 0, 0, h); d.addColorStop(0, '#fff3d2'); d.addColorStop(0.72, '#fbe0ae'); d.addColorStop(0.73, '#d9b27c'); d.addColorStop(1, '#efd0a0'); g.fillStyle = d; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(150,105,60,.28)'; g.fillRect(w * 0.36, h * 0.42, w * 0.28, h * 0.31); g.fillStyle = 'rgba(150,105,60,.13)'; for (const k of [0, 1]) { g.beginPath(); g.moveTo(k * w, h * 0.2); g.lineTo(w * (k ? 0.76 : 0.24), h * 0.36); g.lineTo(w * (k ? 0.76 : 0.24), h * 0.76); g.lineTo(k * w, h * 0.92); g.fill(); } }) }));
    fond.position.set(x, 1.21, Z + 0.012); scene.add(fond); const bats = [-1, 1].map(s => { const g = objet(q => { for (const k of [-0.35, 0.35]) bloc(0.055, 2.4, 0.045, CREME, [k, 1.2, 0], { r: 0.008 }); for (const y of [0.06, 1.0, 2.36]) bloc(0.75, y === 0.06 ? 0.14 : 0.07, 0.045, CREME, [0, y, 0], { r: 0.008 }); bloc(0.03, 0.42, 0.05, BOIS2, [-s * 0.29, 1.12, 0.04], { r: 0.01 }); }); const v = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 2.3), vitrage); v.position.set(0, 1.2, 0.005); g.add(v); g.position.set(x + s * 0.385, 0, Z + 0.06); scene.add(g); return { g, s }; });
    scene.add(tableau(panneau(nom, VERT, '#fff7e8'), 1.66, 0.29, [x, 2.8, Z + 0.135])); const pt = objet(() => met(bille(0.075, 18), '#ff8a63', [x + 0.86, 3.02, Z + 0.14], { lueur: true })); pt.visible = !!actif; scene.add(pt);
    const boiteP = new THREE.Mesh(new THREE.BoxGeometry(1.9, 3.1, 0.5)); boiteP.position.set(x, 1.55, Z + 0.2); boiteP.updateMatrixWorld(); boiteP.userData.porte = i; return { x, bats, pt, ouvre: 0, veut: 0, boite: boiteP };
  });

  // Les gens : l'accueil, et une personne du service qui traverse
  const accueil = opts.autre ? humain(opts.autre) : null; if (accueil) { accueil.g.position.set(-0.12, 0, -3.3); accueil.g.rotation.y = 0.05; accueil.regard = 0.1; scene.add(accueil.g); }
  const passe = calme || !opts.passant ? null : humain({ ...opts.passant, marche: true }); let sens = 1; if (passe) { passe.g.position.set(-8.5, 0, -1.55); scene.add(passe.g); }

  // Le personnage
  let M = null, P = RESTE[0].clone(), chemin = [], cap = 0.12, vif = 0, choix = -1, premier = true, touches = new Set(), vise = null, dansPorte = -1; const souris = { x: 0, y: 0 };
  const corpsB = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.85, 0.6)), ray = new THREE.Raycaster(), solP = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), REP = [-1.32, 1.32, -3.4, -2.15];
  const pastille = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.22, 40), new THREE.MeshBasicMaterial({ color: CORAIL, transparent: true, opacity: 0, depthWrite: false })); pastille.rotation.x = -PI / 2; pastille.position.y = 0.012; scene.add(pastille);
  const libre = (x, z) => { x = clamp(x, -5.3, 5.3); z = clamp(z, -3.25, 2.1); if (x > REP[0] && x < REP[1] && z < REP[3]) z = REP[3]; return new THREE.Vector2(x, z); };
  const coupe = (a, b) => { for (let i = 1; i < 24; i++) { const x = a.x + (b.x - a.x) * i / 24, z = a.y + (b.y - a.y) * i / 24; if (x > REP[0] && x < REP[1] && z < REP[3]) return true; } return false; };
  function vers(x, z) { const b = libre(x, z); chemin = coupe(P, b) ? [new THREE.Vector2(P.x, Math.max(P.y, -1.9)), new THREE.Vector2(b.x, Math.max(b.y, -1.9)), b] : [b]; if (calme) { P.copy(b); chemin = []; } }
  function choisit(i) { choix = i; portes.forEach((p, k) => { p.veut = k === i ? 1 : 0; }); if (!premier && portes[i]) vers(portes[i].x + (portes[i].x < 0 ? 0.25 : -0.25), -2.75); premier = false; }

  const cible = e => { const b = dom.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), cam); const c = ray.intersectObject(corpsB)[0], p = ray.intersectObjects(portes.map(q => q.boite))[0]; if (c && (!p || c.distance < p.distance)) return { moi: true }; if (p) return { porte: p.object.userData.porte }; const s = ray.ray.intersectPlane(solP, new THREE.Vector3()); return s && s.z > Z && Math.abs(s.x) < 7 ? { sol: s } : null; };
  let bas = null; const ecoute = [
    ['pointerdown', e => { bas = [e.clientX, e.clientY]; }],
    ['pointermove', e => { if (e.pointerType === 'touch') return; const b = dom.getBoundingClientRect(); souris.x = (e.clientX - b.left) / b.width * 2 - 1; souris.y = (e.clientY - b.top) / b.height * 2 - 1; vise = cible(e); dom.style.cursor = vise && (vise.moi || vise.porte !== undefined) ? 'pointer' : 'default'; }],
    ['pointerleave', () => { vise = null; souris.x = souris.y = 0; }],
    ['click', e => { if (bas && Math.hypot(e.clientX - bas[0], e.clientY - bas[1]) > 10) return; const c = cible(e); if (!c) return; if (c.moi) return on.moi && on.moi(); if (c.porte !== undefined) return on.porte && on.porte(c.porte); vers(c.sol.x, c.sol.z); pastille.position.set(chemin.length ? chemin[chemin.length - 1].x : P.x, 0.012, chemin.length ? chemin[chemin.length - 1].y : P.y); pastille.material.opacity = 0.9; }],
    ['keydown', e => { if (!/^Arrow/.test(e.key)) return; e.preventDefault(); touches.add(e.key); chemin = []; }], ['keyup', e => touches.delete(e.key)], ['blur', () => touches.clear()]];
  ecoute.forEach(([n, f]) => dom.addEventListener(n, f)); dom.tabIndex = 0; dom.setAttribute('role', 'img'); dom.setAttribute('aria-label', 'Le hall de l’hôpital en 3D. Flèches du clavier pour marcher ; les mêmes portes sont en dessous.');

  function marche(dt) {
    let dx = 0, dz = 0; if (touches.size) { dx = (touches.has('ArrowRight') ? 1 : 0) - (touches.has('ArrowLeft') ? 1 : 0); dz = (touches.has('ArrowDown') ? 1 : 0) - (touches.has('ArrowUp') ? 1 : 0); } else if (chemin.length) { dx = chemin[0].x - P.x; dz = chemin[0].y - P.y; }
    const n = Math.hypot(dx, dz), pas = 2.5 * dt; let va = false;
    if (n > 0.001) { va = true; const k = touches.size ? pas : Math.min(n, pas), q = P.clone(); q.x += dx / n * k; q.y += dz / n * k; if (touches.size) P.copy(libre(q.x, q.y)); else { P.copy(q); if (n <= pas) chemin.shift(); } }
    else if (chemin.length) chemin.shift();
    const but = va ? Math.atan2(dx, dz) : 0.12 - P.x * 0.05; let e = (but - cap) % (2 * PI); if (e > PI) e -= 2 * PI; if (e < -PI) e += 2 * PI; cap += e * Math.min(1, dt * (va ? 11 : 5)); vif += ((va ? 1 : 0) - vif) * Math.min(1, dt * 9);
    const pr = portes.findIndex(p => Math.abs(p.x - P.x) < 0.7 && P.y < -2.95); if (pr !== dansPorte) { dansPorte = pr; if (pr >= 0 && touches.size && on.porte) { touches.clear(); on.porte(pr); } }
  }
  function vit(t, dt) {
    marche(dt); if (M) { M.g.position.set(P.x, 0, P.y); M.g.rotation.y = cap; M.pas = vif; M.regard = vif > 0.3 ? 0 : clamp(souris.x * 0.45, -0.5, 0.5); corpsB.position.set(P.x, 0.92, P.y); corpsB.updateMatrixWorld(); }
    if (accueil) pose(accueil, t); if (passe) { passe.pas = 0.75; const g = passe.g; g.position.x += sens * dt * 0.95; g.rotation.y = sens * PI / 2; if (Math.abs(g.position.x) > 8.6 && Math.sign(g.position.x) === sens) sens = -sens; g.position.z = -1.55; pose(passe, t); }
    portes.forEach((p, i) => { const v = Math.max(p.veut, vise && vise.porte === i ? 0.4 : 0); p.ouvre += (v - p.ouvre) * (calme ? 1 : Math.min(1, dt * 5)); p.bats.forEach(b => { b.g.position.x = p.x + b.s * (0.385 + p.ouvre * 0.3); b.g.scale.x = 1 - p.ouvre * 0.62; }); if (p.pt.visible && !calme) p.pt.position.y = Math.abs(Math.sin(t * 2 + i)) * 0.03; });
    if (pastille.material.opacity > 0) pastille.material.opacity = Math.max(0, pastille.material.opacity - dt * 0.9);
  }
  const oeil = V(0, 0, 0), regard = V(0, 0, 0);
  function cadre(dt, tout) {
    const r = (boite.clientWidth || 1) / (boite.clientHeight || 1), haut = r < 1.15, k = tout || calme ? 1 : 1 - Math.exp(-dt * 3), sx = P.x * (haut ? 0.85 : 0.32), d = haut ? 6.2 : clamp(5.6 - (r - 1.6) * 0.75, 4.5, 6);
    oeil.lerp(V(sx + (calme ? 0 : souris.x * 0.35), 1.72 - (calme ? 0 : souris.y * 0.1), 1.25 + d + (P.y - 1.25) * 0.42), k); regard.lerp(V(sx + (haut ? 0 : 0.1), haut ? 1.3 : 1.22, P.y * 0.4 - 0.6), k); cam.position.copy(oeil); cam.lookAt(regard);
  }
  return { vit, cadre, choisit, moi(m) { M = m; M.g.position.set(P.x, 0, P.y); M.g.rotation.y = cap; }, fin() { ecoute.forEach(([n, f]) => dom.removeEventListener(n, f)); }, etat: () => ({ x: P.x, z: P.y, marche: chemin.length > 0, choix, ouvre: portes.map(p => p.ouvre) }) };
}
