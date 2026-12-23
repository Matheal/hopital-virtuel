// Un cœur calculé : à partir de réglages (sinus, nœud AV, branches, potassium, artère…), il produit un ECG de douze dérivations et la suite des événements électriques.
// Méthode : trois composantes du vecteur cardiaque (X vers la gauche, Y vers les pieds, Z vers le dos, en mV), puis coefficients de Dower pour passer aux dérivations.
// Sert au bac à sable, à la pose des électrodes et aux tracés fabriqués de js/ecg-cas.js. C'est un modèle simplifié, fait pour aller dans le bon sens.
const Coeur = (() => {
  const LEADS = ['I', 'II', 'III', 'AVR', 'AVL', 'AVF', 'V1', 'V2', 'V3', 'V4', 'V5', 'V6'];
  const DOWER = { I: [0.632, -0.235, 0.059], II: [0.235, 1.066, -0.132], V1: [-0.515, 0.157, -0.917], V2: [0.044, 0.164, -1.387], V3: [0.882, 0.098, -1.277], V4: [1.213, 0.127, -0.601], V5: [1.125, 0.127, -0.086], V6: [0.831, 0.076, 0.230] };
  const NORMAL = { f: 75, av: 160, bav: 'non', br: 'non', k: 4, art: 'non', ryt: 'sinus', esv: false, wpw: false, qt: 1, peri: false };
  const hasard = g => () => { g |= 0; g = g + 0x6D2B79F5 | 0; let t = Math.imul(g ^ g >>> 15, 1 | g); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const borne = (x, a, b) => Math.max(a, Math.min(b, x));

  // ───────── Quand le cœur s'active : P (oreillettes), Q (ventricules, avec la forme du QRS) ─────────
  function evenements(R, duree = 11, graine = 7) {
    const r = { ...NORMAL, ...R }, al = hasard(graine), P = [], Q = [], rr = 60 / r.f, pr = r.wpw ? 0.09 : r.av / 1000, forme = r.wpw ? 'wpw' : r.br === 'g' ? 'bbg' : r.br === 'd' ? 'bbd' : 'fin';
    if (r.ryt === 'fv') return { P, Q, r };
    if (r.ryt === 'tv') { for (let t = -0.3; t < duree; t += 60 / 172) Q.push({ t, forme: 'ventr' }); for (let t = 0.11; t < duree; t += rr) P.push({ t, cache: true }); return { P, Q, r }; }
    if (r.ryt === 'fa') { // le nœud AV laisse passer sans régularité ; plus il est lent, moins il passe
      const moy = borne(0.30 + (r.av - 120) / 1000 * 2.4, 0.38, 1.3); let t = -0.4;
      if (r.bav === '3') for (t = -0.5; t < duree; t += 60 / 38) Q.push({ t, forme: 'ventr2' }); else while (t < duree) { Q.push({ t, forme }); t += moy * (0.68 + 0.72 * al()); }
      return { P, Q, r };
    }
    if (r.ryt === 'flutter') { const n = r.bav === 'non' ? (r.av > 220 ? 3 : 2) : 4; for (let i = 0, t = -0.4; t < duree; i++, t += 0.2) { P.push({ t, onde: true }); if (r.bav === '3' ? false : i % n === 0) Q.push({ t: t + 0.16, forme }); } if (r.bav === '3') for (let t = -0.5; t < duree; t += 60 / 38) Q.push({ t, forme: 'ventr2' }); return { P, Q, r }; }
    let t = -rr + 0.25, i = 0, saut = false;
    while (t < duree) {
      P.push({ t });
      if (r.bav === '3') { /* rien ne passe */ }
      else if (r.bav === '1') { const n = i % 4; if (n < 3) Q.push({ t: t + pr + [0, 0.09, 0.14][n], forme }); }
      else if (r.bav === '2') { if (i % 2 === 0) Q.push({ t: t + pr, forme }); }
      else if (!saut) Q.push({ t: t + pr, forme });
      else saut = false;
      if (r.esv && r.bav === 'non' && i % 4 === 2) { Q.push({ t: t + pr + Math.min(0.62 * rr, rr - 0.14), forme: 'ventr' }); saut = true; }
      t += rr; i++;
    }
    if (r.bav === '3') for (let q = -0.5; q < duree; q += 60 / 36) Q.push({ t: q, forme: 'ventr2' });
    return { P, Q, r };
  }

  // ───────── La forme des ondes : [instant, largeur, [X, Y, Z]] ─────────
  const ONDE_P = [[0.034, 0.018, [0.04, 0.10, -0.05]], [0.062, 0.019, [0.09, 0.07, 0.05]]];
  const QRS = {
    fin: { fin: 0.085, o: [[0.013, 0.007, [-0.13, -0.03, -0.2]], [0.040, 0.0105, [1.06, 0.68, 0.36]], [0.060, 0.0105, [-0.12, -0.04, 0.52]]], t: [0.32, 0.19, -0.12] },
    bbg: { fin: 0.15, o: [[0.028, 0.015, [0.45, 0.3, 0.45]], [0.066, 0.019, [0.8, 0.32, 0.75]], [0.108, 0.018, [0.75, 0.12, 0.45]]], t: [-0.32, -0.05, -0.3] },
    bbd: { fin: 0.14, o: [[0.013, 0.007, [-0.13, -0.03, -0.2]], [0.040, 0.0105, [1.06, 0.68, 0.36]], [0.063, 0.010, [0, 0, 0.3]], [0.104, 0.017, [-0.5, -0.05, -0.62]]], t: [0.34, 0.2, 0.12] },
    wpw: { fin: 0.125, o: [[0.034, 0.018, [0.34, 0.2, -0.12]], [0.074, 0.0125, [0.9, 0.7, 0.25]], [0.1, 0.0105, [-0.1, -0.05, 0.4]]], t: [0.04, 0.05, -0.18] },
    ventr: { fin: 0.17, o: [[0.05, 0.025, [-0.7, -0.75, -0.55]], [0.1, 0.026, [-0.65, -0.95, -0.45]]], t: [0.4, 0.42, 0.25] },
    ventr2: { fin: 0.15, o: [[0.04, 0.019, [0.42, 0.42, 0.5]], [0.092, 0.022, [0.62, 0.3, 0.5]]], t: [-0.24, -0.16, -0.22] },
  };
  const ST = { iva: [0.1, -0.1, -0.34], cd: [-0.13, 0.28, 0.06], cx: [0.24, 0.03, 0.24] };
  const g = (x, m, s) => { const u = (x - m) / s; return u > 5 || u < -5 ? 0 : Math.exp(-u * u / 2); };
  const pente = (x, a, b) => { const u = borne((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };

  // Le vecteur à chaque instant, sous forme d'une fonction du temps
  function vecteur(ev, graine = 7) {
    const { P, Q, r } = ev, al = hasard(graine + 99), k = r.k, ph = [0, 1, 2, 3, 4, 5].map(() => al() * 6.28);
    const pa = k > 6 ? borne((8 - k) / 2, 0, 1) : 1, el = 1 + Math.max(0, k - 6.3) * 0.42, tk = 1 + borne(k - 5.3, 0, 3) * 0.75, bas = borne(3.4 - k, 0, 1.4) / 1.4; // P qui s'efface, QRS étalé, T pointue ; potassium bas : T plate, onde U
    const qs = Q.map((q, i) => { const f = QRS[q.forme], rr = i ? q.t - Q[i - 1].t : (Q[1] ? Q[1].t - q.t : 0.8), rq = borne(rr, 0.33, 1.4), qt = Math.max(f.fin * el + 0.13, 0.385 * Math.pow(rq, 0.42) * r.qt + (f.fin - 0.085) * 0.6); return { t: q.t, f, fin: f.fin * el, tT: qt - 0.075, qt }; });
    return t => {
      const v = [0, 0, 0], plus = (a, w) => { v[0] += a * w[0]; v[1] += a * w[1]; v[2] += a * w[2]; };
      if (r.ryt === 'fv') { const e = 0.5 + 0.22 * Math.sin(t * 0.9 + ph[0]) + 0.16 * Math.sin(t * 3.7 + ph[4]); plus(e * (Math.sin(t * 25 + 2.6 * Math.sin(t * 2.7 + ph[1])) + 0.6 * Math.sin(t * 41 + 2.4 * Math.sin(t * 4.3 + ph[2])) + 0.35 * Math.sin(t * 58 + 2 * Math.sin(t * 5.9 + ph[5]))), [0.2, 0.42, -0.2]); plus(e * (Math.sin(t * 32 + 2.8 * Math.sin(t * 3.3 + ph[3])) + 0.5 * Math.sin(t * 49 + ph[0])), [0.35, -0.15, 0.3]); return v; }
      if (r.ryt === 'fa') { plus(Math.sin(t * 38 + 1.6 * Math.sin(t * 3.1 + ph[1])) * (0.7 + 0.3 * Math.sin(t * 1.9 + ph[2])), [0.004, 0.018, -0.034]); plus(Math.sin(t * 46 + 2 * Math.sin(t * 2.3 + ph[3])), [0.008, 0.01, 0.016]); }
      if (r.ryt === 'flutter') { const u = ((t + 0.4) / 0.2 % 1 + 1) % 1; plus(u < 0.68 ? 0.09 - 0.27 * pente(u, 0, 0.68) : -0.18 + 0.27 * pente(u, 0.68, 1), [0.15, 1, -0.35]); }
      for (const p of P) { const x = t - p.t; if (x < -0.15 || x > 0.3) continue; if (!p.onde) for (const [m, s, w] of ONDE_P) plus(g(x, m, s) * pa, w); }
      for (const q of qs) {
        const x = t - q.t; if (x < -0.12 || x > 0.95) continue; const calme = q.f === QRS.fin || q.f === QRS.bbd;
        for (const [m, s, w] of q.f.o) plus(g(x, m * el, s * el), w);
        // Onde T, un peu dissymétrique ; pointue et étroite quand le potassium monte
        const amp = (k > 5.3 ? tk : 1) * (1 - 0.85 * bas), large = k > 5.3 ? borne(1 - (k - 5.3) * 0.22, 0.55, 1) : 1; plus(amp * (0.42 * g(x, q.tT - 0.035 * large, 0.046 * large) + 0.68 * g(x, q.tT, 0.03 * large)), k > 5.3 && calme ? [0.32, 0.24, -0.26] : q.f.t);
        if (bas) { plus(bas * 0.5 * g(x, q.tT + 0.17, 0.035), [0.2, 0.18, -0.24]); plus(bas * (pente(x, q.fin - 0.02, q.fin + 0.02) - pente(x, q.tT - 0.04, q.tT + 0.06)), [-0.07, -0.06, 0.03]); }
        // Artère bouchée : le segment ST se soulève et entraîne l'onde T
        if (ST[r.art] && q.f !== QRS.ventr) { const p = pente(x, q.fin - 0.035, q.fin + 0.005) * (1 - pente(x, q.tT - 0.03, q.tT + 0.075)); plus(p, ST[r.art]); plus(0.75 * g(x, q.tT - 0.02, 0.05), ST[r.art]); }
        if (r.peri) { plus(pente(x, q.fin - 0.02, q.fin + 0.01) * (1 - pente(x, q.tT - 0.02, q.tT + 0.07)), [0.11, 0.13, -0.09]); }
      }
      if (r.peri) for (const p of P) { const x = t - p.t; if (x > 0.07 && x < 0.2) plus(-Math.min(pente(x, 0.07, 0.1), 1 - pente(x, r.av / 1000 - 0.01, r.av / 1000 + 0.02)), [0.04, 0.05, -0.02]); }
      return v;
    };
  }
  const point = (c, v) => c[0] * v[0] + c[1] * v[1] + c[2] * v[2];

  // ───────── Où sont posées les électrodes : angle autour du thorax (degrés, 0 = sternum, vers la gauche du patient) et hauteur (en espaces entre deux côtes) ─────────
  const ANGLES = [-7, 7, 19.5, 32, 62, 90], VS = ['V1', 'V2', 'V3', 'V4', 'V5', 'V6'];
  // Coefficients d'une électrode posée ailleurs qu'à sa place : on glisse entre les six positions connues ; plus haut, elle regarde le cœur du dessus
  function coefs(angle, haut = 0) {
    const a = borne(angle, -40, 110); let i = 0; while (i < 4 && a > ANGLES[i + 1]) i++; const u = borne((a - ANGLES[i]) / (ANGLES[i + 1] - ANGLES[i]), -2.2, 1.6), A = DOWER[VS[i]], B = DOWER[VS[i + 1]];
    const c = A.map((x, j) => x + (B[j] - x) * u); c[1] -= 0.42 * haut; const att = 1 / (1 + 0.06 * haut * haut); return c.map(x => x * att);
  }
  const NORMALE = { RA: 'RA', LA: 'LA', LL: 'LL', RL: 'RL' };
  // Les douze dérivations à partir de trois signaux de base (DI, DII et six précordiales), avec les câbles des membres éventuellement échangés et les précordiales permutées
  function assemble(dI, dII, prec, cables = NORMALE, ordre = VS) {
    const pot = { RA: 0, LA: dI, LL: dII, RL: dII }, w0 = (dI + dII) / 3, ra = pot[cables.RA], la = pot[cables.LA], ll = pot[cables.LL], w = (ra + la + ll) / 3, o = { I: la - ra, II: ll - ra, III: ll - la, AVR: ra - (la + ll) / 2, AVL: la - (ra + ll) / 2, AVF: ll - (ra + la) / 2 };
    VS.forEach((v, i) => { o[v] = prec[VS.indexOf(ordre[i])] + w0 - w; }); return o;
  }
  // ECG complet, au même format que les vrais tracés (µV, 250 par seconde, 10 s)
  function ecg(R = {}, o = {}) {
    const ev = evenements(R, 11, o.graine), f = vecteur(ev, o.graine), n = 2500, fs = 250, sig = Object.fromEntries(LEADS.map(l => [l, new Int16Array(n)])), al = hasard((o.graine || 7) + 5), ph = [al() * 6, al() * 6];
    const C = VS.map((v, i) => (o.pose && o.pose[i] ? coefs(o.pose[i].a, o.pose[i].h) : o.pose ? null : DOWER[v]));
    for (let i = 0; i < n; i++) {
      const t = i / fs, v = f(t); if (o.miroir) v[0] = -v[0]; const br = () => (al() - 0.5) * 0.012, L = assemble(point(DOWER.I, v), point(DOWER.II, v), C.map(c => (c ? point(c, v) : 0)), o.cables, o.ordre), ond = 0.018 * Math.sin(t * 1.5 + ph[0]);
      for (const l of LEADS) sig[l][i] = Math.round(borne(L[l] + br() + ond, -9, 9) * 1000);
      if (o.manque) for (const l of o.manque) sig[l][i] = 0;
    }
    return { src: 'tracé fabriqué', fab: true, fs, n, leads: LEADS, sig, hr: R.f || 75, ev };
  }
  // Même chose avec un vrai tracé : câbles des membres échangés, électrodes du thorax permutées. Le calcul est exact, il n'invente rien.
  function detourne(e, { cables = NORMALE, ordre = VS } = {}) {
    const sig = Object.fromEntries(LEADS.map(l => [l, new Int16Array(e.n)]));
    for (let i = 0; i < e.n; i++) { const L = assemble(e.sig.I[i], e.sig.II[i], VS.map(v => e.sig[v][i]), cables, ordre); for (const l of LEADS) sig[l][i] = Math.round(borne(L[l], -32000, 32000)); }
    return { ...e, sig, src: e.src + ', câbles échangés par calcul' };
  }
  return { LEADS, DOWER, NORMAL, NORMALE, VS, ANGLES, QRS, evenements, vecteur, point, coefs, assemble, ecg, detourne };
})();
