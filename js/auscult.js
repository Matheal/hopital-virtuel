// Bruits d'auscultation calculés échantillon par échantillon, d'après la définition clinique de chacun :
// moment dans le cycle, forme (plateau, losange, decrescendo), hauteur (grave / aigu) et timbre (doux, râpeux, musical).
// Aucun fichier audio. Ce sont des imitations pédagogiques, pas des enregistrements de patients.
const Auscult = (() => {
  const SR = 22050, PI2 = Math.PI * 2, R = Math.random, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };

  // ───────── Briques ─────────
  function filtre(d, type, f, q = 0.707) { // biquad
    const w = PI2 * f / SR, c = Math.cos(w), al = Math.sin(w) / (2 * q), a0 = 1 + al, k = type === 'lp' ? (1 - c) / 2 : (1 + c) / 2;
    const b0 = k / a0, b1 = (type === 'lp' ? 1 - c : -(1 + c)) / a0, b2 = k / a0, a1 = -2 * c / a0, a2 = (1 - al) / a0;
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < d.length; i++) { const x = d[i], y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; d[i] = y; }
    return d;
  }
  // Turbulence : bruit limité à une bande, de volume moyen 1. Calculé une fois, relu à un endroit au hasard.
  const bandes = {};
  function bande(lo, hi) {
    const k = lo + '-' + hi; if (bandes[k]) return bandes[k];
    const d = new Float32Array(SR * 4); for (let i = 0; i < d.length; i++) d[i] = R() * 2 - 1;
    filtre(d, 'hp', lo); filtre(d, 'hp', lo); filtre(d, 'lp', hi); filtre(d, 'lp', hi);
    let s = 0; for (const v of d) s += v * v; s = Math.sqrt(s / d.length); for (let i = 0; i < d.length; i++) d[i] /= s;
    return bandes[k] = d;
  }
  // Ajoute un souffle entre t0 et t1 ; forme(u) avec u de 0 à 1 ; rude : 0 = doux, 1 = râpeux
  function souffle(out, t0, t1, lo, hi, amp, forme, rude = 0) {
    const n = bande(lo, hi), g = rude ? bande(35, 110) : null, a = Math.max(0, t0 * SR | 0), b = Math.min(out.length, t1 * SR | 0), o = R() * n.length | 0;
    for (let i = a; i < b; i++) out[i] += amp * forme((i - a) / (b - a)) * n[(i + o) % n.length] * (g ? Math.max(0.1, 1 + rude * 0.45 * g[(i + o * 3) % g.length]) : 1);
  }
  // Bruit bref (fermeture de valve) : vibration amortie qui descend un peu + un soupçon de choc
  function choc(out, t0, f, tau, amp, claque = 0.2) {
    const n = bande(90, 420), a = Math.max(0, t0 * SR | 0), L = tau * 7 * SR | 0, o = R() * n.length | 0, part = [[1, 1], [1.53, 0.7], [2.2, 0.55], [3.1, 0.32]], ph = part.map(() => R() * 0.6);
    for (let i = 0; i < L && a + i < out.length; i++) {
      const t = i / SR, e = smooth(t / Math.min(0.009, tau * 0.5)) * Math.exp(-t / tau), ff = f * (1 + 0.18 * Math.exp(-t / tau)); let y = 0;
      for (let k = 0; k < 4; k++) y += part[k][1] * Math.sin(PI2 * ff * part[k][0] * t + ph[k]);
      out[a + i] += amp * e * (y * 0.62 + claque * n[(i + o) % n.length]);
    }
  }
  // Craquement : petite bulle ou alvéole qui s'ouvre d'un coup
  function craque(out, t0, f, tau, amp) {
    const a = t0 * SR | 0, L = tau * 7 * SR | 0;
    for (let i = 0; i < L && a + i < out.length; i++) { const t = i / SR; out[a + i] += amp * Math.exp(-t / tau) * Math.sin(PI2 * f * (1 + 0.5 * Math.exp(-t / tau)) * t); }
  }
  function note(out, t0, t1, f, amp, harm, forme) { // son musical (sibilant, stridor, ronchi)
    const a = t0 * SR | 0, b = Math.min(out.length, t1 * SR | 0), n = bande(3, 12); let ph = R() * 6; const o = R() * n.length | 0;
    for (let i = a; i < b; i++) { const u = (i - a) / (b - a), v = n[(i + o) % n.length]; ph += PI2 * f * (1 + 0.012 * v - 0.05 * u) / SR; let y = 0; harm.forEach((h, k) => { y += h * Math.sin(ph * (k + 1)); }); out[i] += amp * forme(u) * (1 + 0.15 * v) * y; }
  }
  const sature = out => { for (let i = 0; i < out.length; i++) out[i] = Math.tanh(out[i] * 1.15); return out; };

  // ───────── Un battement ─────────
  // o : rr (durée du cycle, s), b1, b2 (force des bruits), niveau (force du souffle au point écouté), insp (0 à 1)
  const systole = rr => Math.min(0.33, 0.16 + rr * 0.17);
  const COEUR = {
    normal: { nom: 'Bruits du cœur normaux', def: 'B1 (« toum ») sourd et long, B2 (« ta ») plus sec et plus aigu. Deux silences : le petit (systole), puis le grand (diastole).' },
    ia: { nom: 'Insuffisance aortique', def: 'Souffle diastolique. Commence dès B2, maximal tout de suite, puis decrescendo. Doux, humé, aspiratif. Foyer aortique et bord gauche du sternum.',
      joue(o, d) { souffle(o, d.s + 0.012, d.rr - 0.015, 190, 720, 0.2 * d.v, u => smooth(u / 0.05) * Math.pow(1 - u, 1.35)); } },
    ra: { nom: 'Rétrécissement aortique', def: 'Souffle systolique éjectionnel. Commence après B1, maximal au milieu de la systole (losange), finit avant B2. Rude, râpeux. B2 diminué. Foyer aortique, irradie aux carotides.', b2: 0.35,
      joue(o, d) { souffle(o, 0.055, d.s - 0.018, 95, 400, 0.22 * d.v, u => Math.pow(Math.sin(Math.PI * u), 1.4), 0.8); } },
    im: { nom: 'Insuffisance mitrale', def: 'Souffle holosystolique. Même intensité de B1 à B2, sans silence. Doux, en « jet de vapeur ». Foyer mitral (apex), irradie vers l’aisselle.', b1: 0.6, b2: 0.8,
      joue(o, d) { souffle(o, 0.018, d.s + 0.004, 260, 900, 0.125 * d.v, u => smooth(u / 0.08) * smooth((1 - u) / 0.07)); } },
    rm: { nom: 'Rétrécissement mitral', def: 'B1 claqué (éclat de B1), claquement d’ouverture juste après B2, puis roulement diastolique grave, renforcé juste avant le B1 suivant. Foyer mitral.', b1: 1.5,
      joue(o, d) { choc(o, d.s + 0.075, 150, 0.007, 0.5 * d.v, 0.4); souffle(o, d.s + 0.1, d.rr, 55, 190, 0.2 * d.v, u => smooth(u / 0.08) * (0.85 - 0.6 * u + (u > 0.72 ? 1.5 * smooth((u - 0.72) / 0.26) : 0)), 0.75); } },
    it: { nom: 'Insuffisance tricuspide', def: 'Souffle holosystolique doux, au foyer tricuspide. Augmente à l’inspiration (signe de Carvallo).',
      joue(o, d) { souffle(o, 0.018, d.s + 0.01, 170, 520, 0.135 * d.v * (0.45 + 1.0 * d.insp), u => smooth(u / 0.1) * smooth((1 - u) / 0.1)); } },
    civ: { nom: 'Communication interventriculaire', def: 'Souffle holosystolique intense et rude, « en rayon de roue », maximal au milieu du sternum à gauche.', b1: 0.8, b2: 0.8,
      joue(o, d) { souffle(o, 0.012, d.s + 0.01, 130, 560, 0.23 * d.v, u => (0.8 + 0.2 * Math.sin(Math.PI * u)) * smooth(u / 0.07) * smooth((1 - u) / 0.07), 0.6); } },
    frottement: { nom: 'Frottement péricardique', def: 'Superficiel, râpeux (« cuir neuf »), en systole et en diastole, en va-et-vient. Persiste quand le patient bloque sa respiration.',
      joue(o, d) {
        for (const [a, b, g] of [[0.05, d.s - 0.02, 1], [d.s + 0.07, d.s + 0.07 + (d.rr - d.s) * 0.3, 0.75], [d.rr - 0.1, d.rr - 0.01, 0.6]]) {
          souffle(o, a, b, 220, 900, 0.1 * d.v * g, u => Math.sin(Math.PI * u), 1);
          for (let t = a; t < b; t += 0.007 + R() * 0.011) craque(o, t, 260 + R() * 420, 0.0028, d.v * g * (0.15 + 0.4 * R()) * Math.sin(Math.PI * (t - a) / (b - a)));
        }
      } },
    b3: { nom: 'Galop B3', def: 'Troisième bruit sourd et grave juste après B2 (début de diastole) : « toum-ta-ta ». Évoque une insuffisance cardiaque chez l’adulte.',
      joue(o, d) { choc(o, d.s + 0.13, 48, 0.026, 0.62 * d.v, 0.08); } },
    b4: { nom: 'Galop B4', def: 'Bruit sourd et grave juste avant B1 (fin de diastole) : « ta-toum-ta ». Ventricule peu souple. Absent en fibrillation atriale.',
      joue(o, d) { choc(o, d.rr - 0.115, 50, 0.02, 0.62 * d.v, 0.08); } },
  };
  function battement(type, { rr, b1 = 1, b2 = 1, niveau = 1, insp = 0 }) {
    const T = COEUR[type] || COEUR.normal, s = systole(rr), out = new Float32Array((rr + 0.03) * SR | 0), j = 0.94 + R() * 0.12;
    const p = niveau, f1 = b1 * (1 + ((T.b1 || 1) - 1) * p) * j, f2 = b2 * (1 + ((T.b2 || 1) - 1) * p) * j;
    // B1 : mitrale puis tricuspide, long et sourd. B2 : aortique puis pulmonaire, sec ; il se dédouble un peu à l'inspiration.
    choc(out, 0.002, 52, 0.028, 0.95 * f1, 0.2); choc(out, 0.026, 61, 0.02, 0.45 * f1, 0.14);
    choc(out, s, 78, 0.0145, 0.95 * f2, 0.28); choc(out, s + 0.014 + 0.026 * insp, 70, 0.013, 0.42 * f2, 0.18);
    if (T.joue && p > 0.01) T.joue(out, { rr, s, v: p, insp });
    const L = out.length, q = 0.012 * SR | 0; for (let i = 0; i < q; i++) out[L - 1 - i] *= i / q;
    return sature(out);
  }

  // ───────── Un cycle respiratoire ─────────
  // Inspiration : 0 → 0,4 de la durée ; expiration : 0,4 → 0,75 ; puis pause (mêmes repères que le thorax en 3D).
  const cloche = u => Math.pow(Math.sin(Math.PI * clamp(u)), 0.8);
  const vesic = (o, T, g) => {
    souffle(o, 0.015 * T, 0.405 * T, 95, 340, 0.13 * g, u => cloche(Math.pow(u, 0.85)), 0.2);        // inspiration : douce, humée, longue
    souffle(o, 0.42 * T, 0.66 * T, 80, 230, 0.065 * g, u => smooth(u / 0.15) * Math.pow(1 - u, 1.2), 0.2); // expiration : plus grave, faible, courte
  };
  const POUMON = {
    normal: { nom: 'Murmure vésiculaire normal', def: 'Doux et grave, comme une brise. S’entend pendant toute l’inspiration et seulement au début de l’expiration.', joue(o, T) { vesic(o, T, 1); } },
    crepitants: { nom: 'Crépitants (fins)', def: 'Petits bruits secs, fins et égaux, en fin d’inspiration, comme des cheveux froissés près de l’oreille. Pneumopathie, œdème pulmonaire, fibrose.',
      joue(o, T) { vesic(o, T, 0.55); for (let u = 0.19; u < 0.405; u += (0.0135 - 0.03 * (u - 0.19)) * (0.4 + R() * 1.2) * 2.7 / T) craque(o, u * T, 620 + R() * 380, 0.0016 + R() * 0.0007, (0.4 + 0.45 * R()) * smooth((u - 0.17) / 0.12)); } },
    gros: { nom: 'Râles bulleux (gros crépitants)', def: 'Bulles plus grosses, plus graves et inégales, aux deux temps. Modifiés par la toux : ce sont des sécrétions.',
      joue(o, T) { vesic(o, T, 0.7); for (const [a, b] of [[0.04, 0.36], [0.43, 0.66]]) for (let u = a; u < b; u += (0.012 + R() * 0.05) * 2.7 / T) craque(o, u * T, 210 + R() * 210, 0.0045 + R() * 0.004, 0.25 + 0.4 * R()); } },
    sibilants: { nom: 'Sibilants', def: 'Sifflements aigus et musicaux, surtout à l’expiration, qui est allongée. Asthme, BPCO.',
      joue(o, T) { vesic(o, T, 0.45); for (const [f, a, b, g] of [[415, 0.43, 0.76, 1], [548, 0.46, 0.74, 0.7], [690, 0.5, 0.70, 0.45], [470, 0.22, 0.38, 0.3]]) note(o, a * T, b * T, f * (0.985 + R() * 0.03), 0.13 * g, [1, 0.28, 0.1], u => smooth(u / 0.18) * smooth((1 - u) / 0.3)); } },
    ronchi: { nom: 'Ronchi', def: 'Ronflement grave et continu, aux deux temps, surtout expiratoire. Sécrétions dans les grosses bronches, modifié par la toux.',
      joue(o, T) { vesic(o, T, 0.5); for (const [a, b, g] of [[0.08, 0.36, 0.5], [0.43, 0.73, 1]]) { note(o, a * T, b * T, 118 + R() * 14, 0.13 * g, [1, 0.8, 0.6, 0.45, 0.3, 0.2], u => smooth(u / 0.15) * smooth((1 - u) / 0.25)); souffle(o, a * T, b * T, 110, 420, 0.07 * g, u => Math.sin(Math.PI * u), 1); } } },
    tubaire: { nom: 'Souffle tubaire', def: 'Rude et assez aigu, comme souffler dans un tube. Aussi fort à l’expiration qu’à l’inspiration, avec un court silence entre les deux. Condensation (pneumonie).',
      joue(o, T) { souffle(o, 0.02 * T, 0.37 * T, 330, 1050, 0.13, cloche, 0.25); souffle(o, 0.42 * T, 0.78 * T, 300, 950, 0.155, u => cloche(Math.pow(u, 0.8)), 0.25); } },
    frottement: { nom: 'Frottement pleural', def: 'Sec, râpeux et superficiel (« pas dans la neige »), aux deux temps. Pas modifié par la toux, disparaît quand le patient bloque sa respiration.',
      joue(o, T) { vesic(o, T, 0.55); for (const [a, b] of [[0.12, 0.38], [0.44, 0.68]]) for (let u = a; u < b;) { const n = 3 + R() * 6 | 0; for (let k = 0; k < n; k++) craque(o, u * T + k * (0.009 + R() * 0.007), 190 + R() * 260, 0.004, (0.2 + 0.35 * R()) * Math.sin(Math.PI * (u - a) / (b - a) * 0.9 + 0.15)); u += (n * 0.013 + 0.03 + R() * 0.07) / T; } } },
    stridor: { nom: 'Stridor', def: 'Bruit aigu et intense à l’inspiration, entendu même sans stéthoscope. Obstacle haut (larynx, trachée) : urgence.',
      joue(o, T) { note(o, 0.03 * T, 0.4 * T, 640, 0.17, [1, 0.6, 0.35, 0.2], cloche); souffle(o, 0.02 * T, 0.4 * T, 400, 1500, 0.07, cloche, 0.5); vesic(o, T, 0.4); } },
    aboli: { nom: 'Murmure vésiculaire aboli', def: 'Silence du côté atteint alors que l’autre côté respire. Épanchement pleural ou pneumothorax.', joue() {} },
  };
  function respiration(type, T) { const out = new Float32Array(T * SR | 0); for (const k of [].concat(type)) (POUMON[k] || POUMON.normal).joue(out, T); return sature(out); }

  return { SR, COEUR, POUMON, battement, respiration, systole };
})();
