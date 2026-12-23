// Atelier ECG : lire de vrais tracés au compas, trier une pile en cinq minutes, poser les électrodes, dérégler un cœur.
// Moteur (AtelierECG, Thorax) puis écrans. Situations et corrections : js/ecg-cas.js. Cœur calculé : js/coeur.js. Salle, mannequin et cœur en 3D : js/atelier3d.js.

// ───────── Le thorax : repères communs à la 3D et au schéma ─────────
// a : angle autour du thorax en degrés (0 = milieu du sternum, positif vers la gauche du patient) ; y : hauteur en mètres
const Thorax = (() => {
  const PAS = 0.036, LOUIS = 0.27, CLAV = 0.335, MCL = 32;
  const cote = (i, a) => { const b = Math.min(Math.abs(a), 130); return LOUIS - (i - 2) * PAS - (0.008 + 0.004 * Math.max(0, i - 2)) * Math.sin(Math.min(b, 80) / 80 * Math.PI) + (b > 80 ? (b - 80) * 0.0009 : 0); };
  const espace = (i, a) => (cote(i, a) + cote(i + 1, a)) / 2; // i-ème espace : sous la i-ème côte
  const V4Y = espace(5, MCL), V12Y = espace(4, 8);
  const CIBLES = [[-8, V12Y], [8, V12Y], [(8 + MCL) / 2, (V12Y + V4Y) / 2], [MCL, V4Y], [62, V4Y], [90, V4Y]];
  // Largeur et épaisseur du corps selon la hauteur, puis position dans l'espace
  const larg = y => { const p = [[-0.34, 0.165, 0.105], [-0.2, 0.15, 0.1], [-0.06, 0.143, 0.1], [0.08, 0.158, 0.112], [0.2, 0.172, 0.118], [0.3, 0.178, 0.104], [0.37, 0.15, 0.082], [0.42, 0.085, 0.066]]; if (y <= p[0][0]) return p[0].slice(1); for (let i = 1; i < p.length; i++) if (y <= p[i][0]) { const u = (y - p[i - 1][0]) / (p[i][0] - p[i - 1][0]), s = u * u * (3 - 2 * u); return [p[i - 1][1] + (p[i][1] - p[i - 1][1]) * s, p[i - 1][2] + (p[i][2] - p[i - 1][2]) * s]; } return p[p.length - 1].slice(1); };
  const pos = (a, y) => { const [w, d] = larg(y), r = a * Math.PI / 180, c = Math.cos(r), s = Math.sin(r), e = 0.86; return [w * Math.sign(s) * Math.abs(s) ** e, y, d * Math.sign(c) * Math.abs(c) ** e]; };
  const angle = (x, y, z) => { const [w, d] = larg(y), e = 1 / 0.86; return Math.atan2(Math.sign(x) * Math.abs(x / w) ** e, Math.sign(z) * Math.abs(z / d) ** e) * 180 / Math.PI; };
  const dist = (p, q) => { const A = pos(...p), B = pos(...q); return Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]) * 100; }; // en cm
  // Ce que sentent les doigts. aide : dit aussi de quel espace il s'agit
  function palpe(a, y, aide) {
    if (y > CLAV + 0.03) return 'Tu es au-dessus des clavicules.';
    if (Math.abs(y - CLAV) < 0.012 && Math.abs(a) > 8 && Math.abs(a) < 62) return `Un os allongé : la clavicule.${aide && Math.abs(Math.abs(a) - MCL) < 6 ? ' Tu es à peu près en son milieu.' : ''}`;
    if (Math.abs(a) <= 6.5 && y > 0.09) return Math.abs(y - LOUIS) < 0.011 ? `Une petite barre en travers du sternum.${aide ? ' C’est l’angle de Louis : la deuxième côte s’attache ici, et le deuxième espace est juste dessous.' : ''}` : 'Le sternum, dur et plat.';
    if (Math.abs(a) > 125) return 'Tu es dans le dos.';
    let best = 0, d = 9; for (let i = 1; i <= 9; i++) { const e = Math.abs(y - cote(i, a)); if (e < d) { d = e; best = i; } }
    if (y < cote(9, a) - 0.02) return 'Le ventre : c’est mou, sans côtes.';
    if (d < 0.0095) return `C’est dur : une côte.${aide ? ` La ${best}ᵉ.` : ''}`; const n = y < cote(best, a) ? best : best - 1; return `C’est mou : un creux entre deux côtes.${aide && n > 0 ? ` Le ${n}ᵉ espace.` : ''}`;
  }
  const hauteur = (a, y) => { const A = Coeur.ANGLES, Y = CIBLES.map(c => c[1]); let i = 0; while (i < 4 && a > A[i + 1]) i++; const u = Math.max(0, Math.min(1, (a - A[i]) / (A[i + 1] - A[i]))); return (y - (Y[i] + (Y[i + 1] - Y[i]) * u)) / PAS; }; // en espaces au-dessus de la bonne hauteur
  return { PAS, LOUIS, CLAV, MCL, CIBLES, cote, espace, larg, pos, angle, dist, palpe, hauteur };
})();
if (typeof window !== 'undefined') window.Thorax = Thorax;

const AtelierECG = (() => {
  const MODES = { reel: ['🩺', 'Réel', 'Le compas ne compte que les petits carreaux. Tout est corrigé à la fin.'], entrainement: ['💡', 'Entraînement', 'Le compas convertit, et chaque réponse est corrigée tout de suite.'] };
  const TRI = { urg: ['🔴', 'J’appelle tout de suite'], heure: ['🟠', 'Je revois dans l’heure'], rien: ['🟢', 'Rien d’urgent'] };
  const CHAMPS = [['ry', 'Rythme', 1.5], ['fr', 'Fréquence (par minute)', 1.5], ['pr', 'Espace PR', 1.5], ['qr', 'Durée du QRS', 1.5], ['ax', 'Axe', 1.5], ['st', 'Repolarisation (ST, ondes T)', 3], ['co', 'Ta conclusion', 5], ['ac', 'Ce que tu fais', 4.5]];
  const N_LIRE = 4, N_PILE = 10, T_PILE = 300;
  const COULEURS = { RA: ['Rouge', 'bras droit', '#d8342b'], LA: ['Jaune', 'bras gauche', '#e9b90c'], LL: ['Vert', 'jambe gauche', '#2a9a4a'], RL: ['Noir', 'jambe droite', '#22282b'] };
  const V_COUL = ['#d8342b', '#e9b90c', '#2a9a4a', '#8a5a2b', '#22282b', '#7a3fa0'];

  // ───────── Comprendre une réponse écrite ─────────
  const norme = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').replace(/[’'`]/g, ' ').replace(/(\d),(\d)/g, '$1.$2').replace(/[–—]/g, '-').replace(/[^a-z0-9+./°<>=;:!?\n-]+/g, ' ').replace(/ +/g, ' ').trim();
  const NIE = /\b(pas|non|sans|aucune?|absence|ni|jamais|exclu\w*|elimine\w*|contre indique\w*|eviter?|plutot que)\b[^.;:!?\n]{0,22}$/;
  // Le motif est-il affirmé quelque part ? « pas de sus-décalage » ne compte pas comme un sus-décalage.
  function dit(txt, motif, nie = true) {
    if (!motif) return false; const t = norme(txt).replace(/([a-z])-([a-z])/g, '$1 $2'), re = new RegExp(motif, 'g'); let m;
    while ((m = re.exec(t))) { if (!nie || !NIE.test(t.slice(Math.max(0, m.index - 34), m.index))) return true; if (!m[0].length) re.lastIndex++; }
    return false;
  }
  function nombre(txt, unite) {
    const t = norme(txt), q = t.match(/(\d+(?:\.\d+)?) ?\/ ?(\d+(?:\.\d+)?)(?! ?min)/), m = t.match(/-?\d+(?:\.\d+)?/); if (!m) return NaN;
    if (unite === 'fr') return q && +q[1] >= 300 ? +q[1] / +q[2] : Math.abs(+m[0]);
    if (unite === 'deg') return +m[0]; const n = Math.abs(+m[0]); // durée en ms, en secondes ou en carreaux
    if (/grands? carreau/.test(t) && n < 6) return n * 200; if (/carreau|\bmm\b/.test(t) && n < 20) return n * 40; return n < 1.5 ? n * 1000 : n;
  }
  const ABSENT = '\\b(pas|non|aucun\\w*|absen\\w*|sans|impossible|variable|na|0|inexistant\\w*|dissoci\\w*|rien)\\b|^ ?-+ ?$';
  const virg = n => String(n).replace('.', ',');

  // ───────── Correction d'une lecture ─────────
  function corrige(k, rep) {
    const c = ECG_CAS[k], [ry, fr, pr, qr, ax] = c.l, R = [], met = (id, f, txt) => { const [, t, p] = CHAMPS.find(x => x[0] === id); R.push({ id, t, p, f, toi: (rep[id] || '').trim(), rep: txt }); };
    if (ry !== 'x') met('ry', dit(rep.ry, ECG_RYTHMES[ry][1]) ? 1 : 0, ECG_RYTHMES[ry][0] + '.');
    { const v = nombre(rep.fr, 'fr'), e = Math.abs(v - fr) / fr, tol = ry === 'fa' ? 0.2 : 0.12; met('fr', e <= tol ? 1 : e <= tol * 2 ? 0.5 : 0, `Environ ${fr} par minute.${ry === 'fa' ? ' Rythme irrégulier : on compte les QRS sur dix secondes et on multiplie par six.' : ` Entre deux QRS : ${virg((1500 / fr).toFixed(0))} petits carreaux, et 1 500 divisé par ce nombre donne la fréquence.`}`); }
    if (pr !== 'x') { if (pr === 'non') met('pr', dit(rep.pr, ABSENT, false) ? 1 : 0, 'Il ne se mesure pas : aucune onde P ne commande les QRS.'); else { const v = nombre(rep.pr), mot = pr > 200 ? 'long|allonge|augment' : pr < 120 ? 'court|raccourci|diminu' : 'normal|physio'; met('pr', !isNaN(v) ? (Math.abs(v - pr) <= 40 ? 1 : Math.abs(v - pr) <= 60 ? 0.5 : 0) : dit(rep.pr, mot) ? 1 : 0, `Environ ${pr} ms, soit ${virg((pr / 40).toFixed(1))} petits carreaux. ${pr > 200 ? 'Trop long : la limite est à 200 ms.' : pr < 120 ? 'Trop court : la limite basse est à 120 ms.' : 'Normal entre 120 et 200 ms.'}`); } }
    if (qr !== 'x') { const v = nombre(rep.qr), l = qr >= 120, mot = l ? 'larg|elargi|long|allonge' : '\\bfins?\\b|normal|etroit|physio'; met('qr', !isNaN(v) ? (l ? (v >= 115 && v <= qr + 50 ? 1 : v > 105 ? 0.5 : 0) : v <= 115 && v >= 40 ? 1 : v <= 125 && v >= 40 ? 0.5 : 0) : dit(rep.qr, mot) ? 1 : 0, `Environ ${qr} ms : ${l ? 'large (à partir de 120 ms).' : 'fin (moins de 120 ms).'}`); }
    if (ax !== 'x') { const v = nombre(rep.ax, 'deg'), z = dit(rep.ax, 'normal|physio') ? 'n' : dit(rep.ax, 'gauche|hypergauche') ? 'g' : dit(rep.ax, 'droit') ? 'd' : isNaN(v) ? '' : v < -30 ? 'g' : v > 90 ? 'd' : 'n'; met('ax', z === ax ? 1 : 0, ax === 'n' ? 'Normal, entre −30° et +90°.' : ax === 'g' ? 'Dévié à gauche : QRS positif en DI, négatif en DII et aVF.' : 'Dévié à droite : QRS négatif en DI.'); }
    if (c.st[1] !== '.') met('st', dit(rep.st, c.st[1]) ? 1 : 0, c.st[0] + '.');
    met('co', dit(rep.co, c.co[1]) ? 1 : dit(rep.co, c.co[2]) ? 0.5 : 0, c.co[0] + '.');
    met('ac', dit(rep.ac, c.ac[1]) ? 1 : dit(rep.ac, c.ac[2]) ? 0.5 : 0, c.ac[0] + '.');
    const non = c.non && dit(rep.ac, c.non[0]) ? c.non[1] : null, tot = R.reduce((a, x) => a + x.p, 0), brut = 20 * R.reduce((a, x) => a + x.p * x.f, 0) / tot;
    return { l: R, non, total: Math.max(0, brut - (non ? 4 : 0)) };
  }
  const moyenne = l => (l.length ? l.reduce((a, x) => a + x, 0) / l.length : 0), arr = x => Math.round(x * 10) / 10;

  // ───────── Tirages ─────────
  const melange = (l, al = Math.random) => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(al() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  const frais = (l, rec, al) => { const m = melange(l, al), a = new Set(rec); return [...m.filter(k => !a.has(k)), ...m.filter(k => a.has(k)).sort((x, y) => rec.indexOf(y) - rec.indexOf(x))]; }; // les plus anciens d'abord
  function nouveau(type, mode, rec = [], al = Math.random) {
    const S = { type, mode, clos: false, i: 0 }, tous = Object.keys(ECG_CAS), par = t => frais(tous.filter(k => ECG_CAS[k].tri === t), rec, al);
    if (type === 'lire') { const l = [par('urg')[0], par('heure')[0], par('rien')[0]], r = frais(tous.filter(k => !l.includes(k)), rec, al)[0]; S.ids = melange([...l, r], al); S.rep = S.ids.map(() => ({})); S.vu = S.ids.map(() => false); }
    if (type === 'pile') { S.ids = melange([...par('urg').slice(0, 4), ...par('heure').slice(0, 3), ...par('rien').slice(0, 3)], al); S.rep = []; S.reste = T_PILE; }
    if (type === 'pose') { const l = Object.keys(POSE_CAS); S.ids = frais(l, rec, al).slice(0, 2); S.rep = ['', '']; S.vu = [false, false]; S.el = Array(6).fill(null); S.mb = { RA: null, LA: null, LL: null, RL: null }; S.etape = 'pose'; }
    return S;
  }

  // ───────── Pile et pose ─────────
  const ORDRE = ['urg', 'heure', 'rien'];
  function noteTri(k, r) { if (!r) return 0; const d = ORDRE.indexOf(r) - ORDRE.indexOf(ECG_CAS[k].tri); return d === 0 ? 2 : d === -1 ? 1 : d === 1 ? 0.5 : d === -2 ? 0.5 : 0; }
  function notePose(S) {
    const l = S.el.map((p, i) => { const n = `V${i + 1}`; if (!p) return { t: n, f: 0, toi: 'Pas posée.' }; const c = Thorax.CIBLES[i], d = Thorax.dist([p.a, p.y], c), dy = (p.y - c[1]) * 100, da = p.a - c[0], ou = []; if (Math.abs(p.y - c[1]) > 0.012) ou.push(`${dy > 0 ? 'trop haut' : 'trop bas'} de ${virg(Math.abs(dy).toFixed(1))} cm`); if (Thorax.dist([p.a, c[1]], c) > 1.2) ou.push(`trop vers ${da > 0 ? 'la gauche' : 'la droite'} du patient`); return { t: n, f: d <= 1.7 ? 1 : d <= 3.2 ? 0.5 : 0, toi: d <= 1.7 ? 'Bien placée.' : `À ${virg(d.toFixed(1))} cm de sa place${ou.length ? ' : ' + ou.join(', ') : ''}.` }; });
    const m = Object.entries(COULEURS).map(([k, [c, o]]) => ({ t: `${c}, ${o}`, f: S.mb[k] === k ? 1 : 0, toi: !S.mb[k] ? 'Pas posée.' : S.mb[k] === k ? 'Bien placée.' : `Posée sur ${{ RA: 'le bras droit', LA: 'le bras gauche', LL: 'la jambe gauche', RL: 'la jambe droite' }[S.mb[k]]}.` }));
    return { v: l, m, pts: l.reduce((a, x) => a + 1.4 * x.f, 0) + m.reduce((a, x) => a + 0.9 * x.f, 0) }; // sur 12
  }
  function noteBizarre(k, txt) { const c = POSE_CAS[k], a = dit(txt, c.ok, false) ? 1 : dit(txt, c.mi, false) ? 0.4 : 0, b = dit(txt, c.geste2 || REFAIRE, false) ? 1 : 0; return { a, b, pts: 3 * a + b }; } // sur 4
  const complete = S => S.el.every(Boolean) && Object.values(S.mb).every(Boolean);
  // Tracé obtenu avec la pose de l'étudiant (cœur normal calculé)
  function tracePose(S) { const inv = {}; for (const k in S.mb) inv[k] = S.mb[k] || k; return Coeur.ecg({ f: 72 }, { cables: { ...Coeur.NORMALE, ...inv }, pose: S.el.map(p => (p ? { a: p.a, h: Thorax.hauteur(p.a, p.y) } : null)) }); }

  function bilan(S) {
    if (S.type === 'lire') { const l = S.ids.map((k, i) => ({ k, ...corrige(k, S.rep[i]) })); return { l, total: arr(moyenne(l.map(x => x.total))) }; }
    if (S.type === 'pile') { const l = S.ids.map((k, i) => ({ k, r: S.rep[i], n: noteTri(k, S.rep[i]) })); return { l, total: arr(l.reduce((a, x) => a + x.n, 0)), rates: l.filter(x => ECG_CAS[x.k].tri === 'urg' && x.r !== 'urg').length }; }
    const p = notePose(S), l = S.ids.map((k, i) => ({ k, txt: S.rep[i], ...noteBizarre(k, S.rep[i]) })); return { p, l, total: arr(p.pts + l.reduce((a, x) => a + x.pts, 0)) };
  }
  async function trace(c) { const src = c.e || c, e = src.ecg ? await ECG.load(src.ecg) : Coeur.ecg(src.fab, { miroir: c.d && c.d.miroir, pose: c.d && c.d.pose ? Coeur.ANGLES.map((a, i) => ({ a, h: c.d.pose[i] || 0 })) : null }); return c.d && (c.d.cables || c.d.ordre) ? Coeur.detourne(e, c.d) : e; }

  const idScore = S => `ecg~${S.type}~${S.mode}`, estEcg = id => id.startsWith('ecg~'), xp = (id, p) => Math.round(p.best * (id.endsWith('~reel') ? 5 : 4)) + (p.best >= 10 ? 20 : 0);
  return { MODES, TRI, CHAMPS, N_LIRE, N_PILE, T_PILE, COULEURS, V_COUL, norme, dit, nombre, corrige, nouveau, noteTri, notePose, noteBizarre, complete, tracePose, bilan, trace, idScore, estEcg, xp };
})();

// ───────── Écrans ─────────
let atel = null, a3d = null, poseA = {}, tA = null, m3dA = null, boucleA = 0;
const chargeAtelier = () => { const s = store.get('atelier', null); atel = s && s.type && s.ids && s.ids.every(k => (s.type === 'pose' ? POSE_CAS : ECG_CAS)[k]) ? s : null; };
const sauveA = () => store.set('atelier', atel);
const atelEn3d = v => { if (v !== undefined) store.set('atelier3d', v); return store.get('atelier3d', true); };
const NOM_A = { lire: ['📈', 'Lire des tracés'], pile: ['🗂️', 'La pile d’ECG'], pose: ['🔴', 'Poser les électrodes'], coeur: ['🫀', 'Dérégler un cœur'] };
const finA = () => { clearInterval(tA); tA = null; if (a3d) { a3d.dispose(); a3d = null; } cancelAnimationFrame(boucleA); if (m3dA) { m3dA.dispose(); m3dA = null; } };
const objectifA = () => (atel ? `${NOM_A[atel.type][1]}${atel.type === 'lire' ? `, tracé ${atel.i + 1} sur ${atel.ids.length}` : ''}` : 'Lis de vrais tracés au compas, pose les électrodes, dérègle un cœur');
const teteA = (t, droite = '') => `<div class="g-haut"><button class="btn ghost" id="home">← Atelier</button><b class="g-heure">${t}</b>${droite || '<span></span>'}</div>`;
const sourceA = e => (e.fab ? 'Tracé fabriqué par calcul' : `Vrai ECG : ${e.src}, PhysioNet (CC BY 4.0). Situation inventée`);

// ── Entrée : la salle en 3D, ou la liste ──
function renderAtelier(infos = []) { stopStation(); finA(); if (!(atelEn3d() && renderAtelier3d(infos))) renderAtelierListe(infos); }
function renderAtelierListe(infos = []) {
  const n = t => { const l = ['reel', 'entrainement'].map(m => progress[`ecg~${t}~${m}`]).filter(Boolean).map(p => p.best); return l.length ? `Meilleure note ${Math.max(...l).toFixed(1).replace('.', ',')}/20` : 'Pas encore fait'; };
  $app.innerHTML = `<div class="debrief garde bloc"><button class="btn ghost" id="home">← Retour à l'hôpital</button>
    <section class="g-hero a-hero"><h2>📈 Atelier ECG</h2><p>Un compas, du papier millimétré, un mannequin et un cœur à dérégler. Prends ton temps, ou pas.</p></section>
    ${peut3d() ? '<div class="actions-row"><button class="btn" id="i-3d">🚶 Entrer dans la salle en 3D</button></div>' : ''}${infos.length ? `<div class="g-infos" role="status">${infos.map(i => `<p>${i}</p>`).join('')}</div>` : ''}
    <div class="g-liste">${[['lire', 'Quatre tracés avec leur situation. Mesure, écris ta lecture et ce que tu fais.'], ['pile', 'Dix ECG, cinq minutes : lequel ne peut pas attendre ?'], ['pose', 'Dix électrodes à placer sur le mannequin, puis deux tracés bizarres à expliquer.'], ['coeur', 'Fréquence, nœud AV, branches, potassium, artère bouchée. Sans note.']].map(([t, d]) => `<button class="card b-lieu" data-t="${t}"><b>${NOM_A[t].join(' ')}</b><br><small class="muted">${d}</small><br><small>${t === 'coeur' ? 'Bac à sable' : atel && atel.type === t ? '<b>En cours : reprendre</b>' : n(t)}</small></button>`).join('')}</div>
    <p class="small muted">Vingt-sept vrais ECG (base PTB-XL) et onze tracés fabriqués par calcul, signalés comme tels à la correction. Situations et corrections écrites par une IA, sans relecture par un médecin : vérifie avec tes cours.</p></div>`;
  document.getElementById('home').onclick = () => renderHome(); if (document.getElementById('i-3d')) document.getElementById('i-3d').onclick = () => { atelEn3d(true); renderAtelier(); };
  $app.querySelectorAll('[data-t]').forEach(b => b.onclick = () => lieuA(b.dataset.t)); window.scrollTo(0, 0);
}
function renderAtelier3d(infos) {
  if (!window.Hopital3D && document.readyState !== 'complete') { addEventListener('load', () => { if (!current && document.querySelector('.i3d-charge')) renderAtelier(infos); }, { once: true }); $app.innerHTML = '<p class="i3d-charge muted">Ouverture de la salle…</p>'; return true; }
  if (!peut3d()) return false;
  const tactile = matchMedia('(pointer: coarse)').matches; if (a3d) { a3d.dispose(); a3d = null; }
  $app.innerHTML = `<div class="h3d"><div class="h3d-vue" id="h3d-vue"></div><div class="h3d-haut"><button class="btn" id="home" aria-label="Sortir de l’atelier">← Sortir</button><b class="g-heure">📈 Atelier ECG</b><span class="h3d-dr"><button class="btn" id="h-son"></button><button class="btn" id="i-liste" aria-label="Liste">📋<span class="r-long"> Liste</span></button></span></div>
    <div class="h3d-infos" id="h3d-infos" role="status" hidden></div><div class="b-but">${atel ? `En cours : « ${NOM_A[atel.type][1]} »` : 'Approche-toi d’un poste'}</div><div class="h3d-aide">${tactile ? 'Pouce gauche : marcher. Pouce droit : regarder.' : 'Flèches ou ZQSD : marcher. Glisser : regarder. Maj : courir. <button class="lien" id="h3d-viser">Regarder sans cliquer</button>'}</div></div>`;
  const sons = Sons3D.creer(store.get('hopital3dSons', settings.sfx));
  a3d = window.Hopital3D.mount(document.getElementById('h3d-vue'), { patients: [], atelier: { trace: (cv, w) => ECG.load('3').then(e => ECG.draw(cv, e, w)).catch(() => {}) }, service: { id: 'atelier', nom: 'Atelier ECG', etage: '0', etages: [], equipe: {} }, pose: poseA, sons, pause: () => !$modal.hidden, on: {
    lieu: id => lieuA(id), sortie: () => renderHome(), dit: t => direI([t]), lance() { const a = document.querySelector('.h3d-aide'); if (a && tactile) a.hidden = true; }, lent() { direI(['L’image est lente sur cet appareil. Le bouton « Liste » permet de continuer sans la 3D.']); } } });
  if (!a3d) return false;
  direI(infos); document.getElementById('home').onclick = () => renderHome(); document.getElementById('i-liste').onclick = () => { atelEn3d(false); renderAtelier(); };
  const $s = document.getElementById('h-son'), ui = () => { const a = sons.actif(); $s.textContent = a ? '🔊' : '🔇'; $s.title = a ? 'Couper les sons' : 'Remettre les sons'; $s.setAttribute('aria-label', $s.title); }; ui(); $s.onclick = () => { const a = !sons.actif(); store.set('hopital3dSons', a); sons.actif(a); ui(); $s.blur(); };
  const $v = document.getElementById('h3d-viser'); if ($v) $v.onclick = () => { $v.blur(); a3d.viser(); }; window.scrollTo(0, 0); return true;
}
function lieuA(t) {
  if (t === 'coeur') return renderCoeurA();
  if (atel && atel.type === t) return joueA();
  const go = () => { openModal(`<h3>${NOM_A[t].join(' ')}</h3>${t === 'pile' ? '<p>Dix ECG posés sur ton bureau pendant une garde. Tu as cinq minutes. Pour chacun : appeler tout de suite, revoir dans l’heure, ou rien d’urgent.</p>' : ''}<div class="b-modes">${Object.entries(AtelierECG.MODES).map(([k, [ic, n, d]]) => `<button class="card" data-mode="${k}"><b>${ic} ${n}</b><small>${t === 'pile' ? (k === 'reel' ? 'Tout est corrigé à la fin.' : 'Chaque choix est corrigé tout de suite, le temps s’arrête pendant que tu lis.') : t === 'pose' ? (k === 'reel' ? 'Tes doigts sentent les côtes, à toi de les compter.' : 'Les côtes se voient, et on te dit lequel des espaces tu touches.') : d}</small></button>`).join('')}</div><div class="row"><button class="btn" id="m-close">Fermer</button></div>`);
    $mbody.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { closeModal(); const rec = store.get('atelierRecents', {}), l = rec[t] || []; atel = AtelierECG.nouveau(t, b.dataset.mode, l); rec[t] = [...atel.ids, ...l].slice(0, t === 'pose' ? 6 : 24); store.set('atelierRecents', rec); atel.jours0 = joursJoues(); atel.avantP = progress[AtelierECG.idScore(atel)] || null; sauveA(); joueA(); }); document.getElementById('m-close').onclick = closeModal; };
  if (atel && !atel.clos) return confirmModal(`« ${NOM_A[atel.type][1]} » est en cours. L’abandonner pour commencer autre chose ?`, 'Abandonner', () => { atel = null; sauveA(); go(); });
  go();
}
function joueA() { stopStation(); finA(); closeModal(); if (!atel) return renderAtelier(); if (atel.clos) return renderBilanA(); ({ lire: renderLireA, pile: renderPileA, pose: renderPoseA })[atel.type](); window.scrollTo(0, 0); }

// ── Le compas : une dérivation agrandie et deux branches à faire glisser ──
function compasA(box, e, reel) {
  const st = { lead: 'II', sens: 'x', p: [25, 45], y: null }, etroit = innerWidth < 760, px = etroit ? 6 : 7.5;
  box.innerHTML = `<div class="a-derivs" role="group" aria-label="Dérivation à agrandir">${Coeur.LEADS.map(l => `<button class="btn small" data-l="${l}">${ECG.NAMES[l] || l}</button>`).join('')}</div>
    <div class="a-bande"><div class="a-feuille"><canvas role="img"></canvas><button class="a-br" role="slider" aria-label="Première branche du compas"></button><button class="a-br" role="slider" aria-label="Seconde branche du compas"></button></div></div>
    <div class="a-mesure"><button class="btn small" data-s="x">↔ Durée</button><button class="btn small" data-s="y">↕ Hauteur</button><b aria-live="polite" id="a-lu"></b></div>`;
  const cv = box.querySelector('canvas'), wrap = box.querySelector('.a-bande'), f = box.querySelector('.a-feuille'), br = [...box.querySelectorAll('.a-br')], $lu = box.querySelector('#a-lu'); let dim;
  const max = () => (st.sens === 'x' ? 250 : dim.h), val = () => (st.sens === 'x' ? st.p : st.y);
  const pose = () => { const v = val(); br.forEach((b, i) => { b.classList.toggle('h', st.sens === 'y'); b.style.left = st.sens === 'x' ? v[i] * px + 'px' : ''; b.style.top = st.sens === 'y' ? v[i] * px + 'px' : ''; b.setAttribute('aria-valuemin', 0); b.setAttribute('aria-valuemax', max()); b.setAttribute('aria-valuenow', v[i].toFixed(1)); });
    const d = Math.abs(v[1] - v[0]), n = d.toFixed(1).replace('.', ','); $lu.textContent = `${n} petit${d >= 2 ? 's' : ''} carreau${d >= 2 ? 'x' : ''}${reel ? '' : st.sens === 'x' ? ` = ${Math.round(d * 40)} ms${d >= 6 ? `, soit ${Math.round(1500 / d)} par minute si c’est l’écart entre deux QRS` : ''}` : ` = ${(d / 10).toFixed(2).replace('.', ',')} mV`}`; box.querySelectorAll('[data-s]').forEach(b => b.setAttribute('aria-pressed', b.dataset.s === st.sens)); };
  const montre = () => { dim = ECG.bande(cv, e, st.lead, px); f.style.width = 250 * px + 'px'; f.style.height = dim.h * px + 'px'; cv.setAttribute('aria-label', `Dérivation ${ECG.NAMES[st.lead] || st.lead}, dix secondes`); if (!st.y || Math.max(...st.y) > dim.h) st.y = [dim.base, dim.base - 5]; box.querySelectorAll('[data-l]').forEach(b => b.setAttribute('aria-pressed', b.dataset.l === st.lead)); pose(); };
  br.forEach((b, i) => { const mets = v => { val()[i] = Math.max(0, Math.min(max(), v)); pose(); };
    b.onpointerdown = ev => { ev.preventDefault(); b.focus(); b.setPointerCapture(ev.pointerId); b.onpointermove = m => { const r = f.getBoundingClientRect(); mets(st.sens === 'x' ? (m.clientX - r.left) / px : (m.clientY - r.top) / px); }; }; b.onpointerup = b.onpointercancel = () => { b.onpointermove = null; };
    b.onkeydown = ev => { const q = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[ev.key]; if (q) { ev.preventDefault(); mets(val()[i] + q * (ev.shiftKey ? 1 : 0.2)); } }; });
  // Un clic sur le papier amène la branche la plus proche
  cv.onclick = ev => { const r = f.getBoundingClientRect(), v = st.sens === 'x' ? (ev.clientX - r.left) / px : (ev.clientY - r.top) / px, a = val(), i = Math.abs(a[0] - v) < Math.abs(a[1] - v) ? 0 : 1; a[i] = v; pose(); };
  box.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { st.lead = b.dataset.l; montre(); }); box.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { st.sens = b.dataset.s; pose(); });
  montre(); return { choisit: l => { st.lead = l; montre(); wrap.scrollIntoView({ block: 'nearest' }); } };
}
// Le tracé entier ; toucher une dérivation l'agrandit sous le compas
function feuilleA(box, e, marques, choisit) {
  box.innerHTML = '<div class="ecg-wrap"><canvas role="img" aria-label="ECG de douze dérivations"></canvas></div><div class="ecg-bar"><button class="btn small" data-z="-1" aria-label="Réduire">−</button><button class="btn small" data-z="1" aria-label="Agrandir">+</button></div>';
  const wrap = box.querySelector('.ecg-wrap'), cv = box.querySelector('canvas'); let zoom = innerWidth < 760 ? 2 : 1; const des = () => ECG.draw(cv, e, Math.max(320, wrap.clientWidth - 2) * zoom, marques); des();
  box.querySelectorAll('[data-z]').forEach(b => b.onclick = () => { zoom = Math.min(4, Math.max(1, zoom + +b.dataset.z)); des(); });
  if (choisit) { cv.style.cursor = 'pointer'; cv.onclick = ev => { const r = cv.getBoundingClientRect(), mm = r.width / 262, c = Math.max(0, Math.min(3, Math.floor(((ev.clientX - r.left) / mm - 8) / 62.5))), l = Math.floor(((ev.clientY - r.top) / mm - 6) / 32); choisit(l >= 3 ? 'II' : [['I', 'AVR', 'V1', 'V4'], ['II', 'AVL', 'V2', 'V5'], ['III', 'AVF', 'V3', 'V6']][Math.max(0, l)][c]); }; }
}
const ligneA = x => `<div class="b-ver ${x.f >= 0.99 ? 'ok' : x.f > 0 ? 'mi' : 'non'}"><b>${x.f >= 0.99 ? '✅' : x.f > 0 ? '🟠' : '❌'} ${esc(x.t)}</b><p class="small muted">${x.toi ? `Toi : ${esc(x.toi)}` : 'Pas de réponse'}</p><p>${esc(x.rep)}</p></div>`;
const corrigeA = (k, r) => `<h3>${esc(ECG_CAS[k].ti)}</h3><p class="small muted">${r.total.toFixed(1).replace('.', ',')} / 20</p>${r.non ? `<div class="b-ver non"><b>⚠️ Dangereux ici</b><p>${esc(r.non)}</p></div>` : ''}${r.l.map(ligneA).join('')}`;

// ── 1. Lire ──
async function renderLireA() {
  const S = atel, k = S.ids[S.i], c = ECG_CAS[k], reel = S.mode === 'reel', vu = S.vu[S.i], dern = S.i === S.ids.length - 1;
  $app.innerHTML = `<div class="debrief garde bloc a-large">${teteA(`Tracé ${S.i + 1} sur ${S.ids.length}`, '<button class="btn ghost" id="i-stop" aria-label="Abandonner">✕<span class="r-long"> Abandonner</span></button>')}
    <div class="card"><p>${esc(c.s)}</p></div><div id="a-tout"><p class="muted">Le tracé arrive…</p></div>${vu ? '' : '<h3>Compas</h3><p class="small muted">Touche une dérivation sur le tracé pour l’agrandir ici. 25 mm/s, 10 mm/mV.</p><div id="a-compas"></div>'}
    ${vu ? `<div class="card">${corrigeA(k, AtelierECG.corrige(k, S.rep[S.i]))}</div>` : `<form class="a-form card" id="a-form">${AtelierECG.CHAMPS.map(([id, t]) => `<label class="${['st', 'co', 'ac'].includes(id) ? 'plein' : ''}"><span>${t}</span>${['st', 'co', 'ac'].includes(id) ? `<textarea name="${id}" rows="2">${esc(S.rep[S.i][id] || '')}</textarea>` : `<input type="text" name="${id}" autocomplete="off" value="${esc(S.rep[S.i][id] || '')}">`}</label>`).join('')}</form><p class="small" id="a-err" role="status"></p>`}
    <div class="actions-row"><button class="btn primary big" id="a-ok">${vu ? (dern ? 'Voir le bilan' : 'Tracé suivant') : 'Rendre ma lecture'}</button></div></div>`;
  document.getElementById('home').onclick = () => renderAtelier(); document.getElementById('i-stop').onclick = () => confirmModal('Abandonner cette série ? Elle ne sera pas notée.', 'Abandonner', () => { atel = null; sauveA(); renderAtelier(); });
  const suite = () => { if (dern) return cloreA(); S.i++; sauveA(); joueA(); }; let prevenu = false;
  const $f = document.getElementById('a-form'); if ($f) { $f.oninput = () => { for (const [id] of AtelierECG.CHAMPS) S.rep[S.i][id] = $f.elements[id].value; sauveA(); prevenu = false; document.getElementById('a-err').textContent = ''; }; $f.onsubmit = ev => ev.preventDefault(); }
  document.getElementById('a-ok').onclick = () => { if (vu) return suite(); const v = AtelierECG.CHAMPS.filter(([id]) => !(S.rep[S.i][id] || '').trim()); if (v.length && !prevenu) { prevenu = true; document.getElementById('a-err').textContent = `Il manque : ${v.map(x => x[1].toLowerCase()).join(', ')}. Touche encore le bouton pour rendre quand même.`; return; } S.vu[S.i] = true; sauveA(); if (reel) suite(); else joueA(); };
  let e; try { e = await AtelierECG.trace(c); } catch (err) { const $t = document.getElementById('a-tout'); if ($t) $t.innerHTML = `<p class="muted">${esc(err.message)}. Vérifie ta connexion, puis reviens.</p>`; return; }
  const $t = document.getElementById('a-tout'); if (!$t || atel !== S || S.ids[S.i] !== k) return; const $c = document.getElementById('a-compas'), cp = $c && compasA($c, e, reel); feuilleA($t, e, vu ? c.m : [], cp && cp.choisit); if (vu) $t.insertAdjacentHTML('beforeend', `<p class="small muted">${sourceA(e)}.</p>`);
}

// ── 2. La pile ──
async function renderPileA() {
  const S = atel, i = S.rep.length; if (i >= S.ids.length || S.reste <= 0) return cloreA(); const k = S.ids[i], c = ECG_CAS[k], mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  $app.innerHTML = `<div class="debrief garde bloc a-large">${teteA(`<span id="a-temps">⏱️ ${mmss(S.reste)}</span>`, `<span class="muted">${i + 1} / ${S.ids.length}</span>`)}<div class="card"><p>${esc(c.s)}</p></div><div id="a-tout"><p class="muted">Le tracé arrive…</p></div>
    <div class="a-tri" id="a-tri">${Object.entries(AtelierECG.TRI).map(([t, [ic, n]]) => `<button class="btn big" data-tri="${t}">${ic} ${n}</button>`).join('')}</div><div id="a-cor" aria-live="polite"></div></div>`;
  document.getElementById('home').onclick = () => { sauveA(); renderAtelier(); };
  let e; try { e = await AtelierECG.trace(c); } catch (err) { const $t = document.getElementById('a-tout'); if ($t) $t.innerHTML = `<p class="muted">${esc(err.message)}. Vérifie ta connexion : le temps ne tourne pas.</p>`; return; }
  const $t = document.getElementById('a-tout'); if (!$t || atel !== S || S.rep.length !== i || $t.querySelector('canvas')) return; feuilleA($t, e, []);
  const suivant = S.ids[i + 1]; if (suivant) AtelierECG.trace(ECG_CAS[suivant]).catch(() => {}); // le prochain arrive sans attente
  let av = performance.now(); clearInterval(tA); tA = setInterval(() => { const $h = document.getElementById('a-temps'); if (!$h) return finA(); const m = performance.now(); if (!document.hidden && $modal.hidden) S.reste = Math.max(0, S.reste - Math.min(2, (m - av) / 1000)); av = m; $h.textContent = `⏱️ ${mmss(S.reste)}`; $h.classList.toggle('presse', S.reste < 60); if (Math.round(S.reste) % 5 === 0) sauveA(); if (S.reste <= 0) { clearInterval(tA); cloreA(); } }, 500);
  $app.querySelectorAll('[data-tri]').forEach(b => b.onclick = () => { const r = b.dataset.tri; S.rep.push(r); clearInterval(tA); sauveA(); if (S.mode === 'reel') return joueA();
    const n = AtelierECG.noteTri(k, r); document.getElementById('a-tri').remove(); feuilleA($t, e, c.m); document.getElementById('a-cor').innerHTML = `<div class="b-ver ${n === 2 ? 'ok' : n >= 1 ? 'mi' : 'non'}"><b>${n === 2 ? '✅' : n >= 1 ? '🟠' : '❌'} ${esc(c.ti)}</b><p>${AtelierECG.TRI[c.tri].join(' ')}. ${esc(c.pq)}</p></div><div class="actions-row"><button class="btn primary big" id="a-ok">Suivant</button></div>`; const $o = document.getElementById('a-ok'); $o.onclick = () => joueA(); $o.focus(); });
}

// ── 3. La pose ──
function renderPoseA() {
  const S = atel; if (S.etape === 'bizarre') return renderBizarreA(); const A = AtelierECG, aide = S.mode === 'entrainement', V = [...Array(6).keys()], lieux = { RA: 'Poignet droit', LA: 'Poignet gauche', LL: 'Cheville gauche', RL: 'Cheville droite' }; let main = null;
  $app.innerHTML = `<div class="debrief garde bloc a-large">${teteA('Pose des électrodes', '<button class="btn ghost" id="i-stop" aria-label="Abandonner">✕<span class="r-long"> Abandonner</span></button>')}<p class="muted">Choisis une électrode, puis touche l’endroit où tu la poses. Sans électrode en main, tes doigts palpent. La droite du patient est à ta gauche.</p>
    <div class="a-pose"><div id="a-corps" class="a-corps"></div><div class="a-boite"><p id="a-doigt" role="status" class="a-doigt">Touche le thorax pour chercher tes repères.</p>
      <b>Thorax</b><div class="a-elec">${V.map(i => `<button class="btn" data-e="${i}"><i style="background:${A.V_COUL[i]}"></i>V${i + 1}</button>`).join('')}</div><b>Membres</b><div class="a-elec">${Object.entries(A.COULEURS).map(([k, [c, , h]]) => `<button class="btn" data-e="${k}"><i style="background:${h}"></i>${c}</button>`).join('')}</div>
      <div class="a-elec" id="a-vues"></div><button class="btn primary big" id="a-ok">Enregistrer le tracé</button><p class="small" id="a-err" role="status"></p></div></div></div>`;
  document.getElementById('home').onclick = () => renderAtelier(); document.getElementById('i-stop').onclick = () => confirmModal('Abandonner cette pose ? Elle ne sera pas notée.', 'Abandonner', () => { atel = null; sauveA(); renderAtelier(); });
  const $d = document.getElementById('a-doigt'), ui = () => { $app.querySelectorAll('[data-e]').forEach(b => { const e = b.dataset.e, p = e.length === 1 ? S.el[+e] : S.mb[e]; b.setAttribute('aria-pressed', main === e); b.classList.toggle('mis', !!p); }); if (corps) corps.maj(S.el, S.mb); };
  const touche = q => { // q : { a, y } sur le thorax, ou { m: 'RA'… } sur un membre
    document.getElementById('a-err').textContent = '';
    if (main === null) $d.textContent = q.m ? `${lieux[q.m]}.` : Thorax.palpe(q.a, q.y, aide);
    else if (main.length === 1) { if (q.m) { $d.textContent = 'V1 à V6 se posent sur le thorax.'; return; } S.el[+main] = { a: Math.round(q.a * 10) / 10, y: Math.round(q.y * 1000) / 1000 }; $d.textContent = `V${+main + 1} posée.${aide ? ' ' + Thorax.palpe(q.a, q.y, true) : ''}`; const n = S.el.findIndex((p, i) => !p && i > +main); main = n >= 0 ? String(n) : null; }
    else { if (!q.m) { $d.textContent = 'Cette couleur va sur un bras ou une jambe.'; return; } for (const k in S.mb) if (S.mb[k] === q.m) S.mb[k] = null; S.mb[main] = q.m; $d.textContent = `${A.COULEURS[main][0]} : ${lieux[q.m].toLowerCase()}.`; main = null; }
    sauveA(); ui();
  };
  $app.querySelectorAll('[data-e]').forEach(b => b.onclick = () => { main = main === b.dataset.e ? null : b.dataset.e; if (main !== null) { $d.textContent = `${b.textContent.trim()} en main.`; if (corps && corps.vue) corps.vue(main.length === 1 ? 'thorax' : 'corps'); } else $d.textContent = 'Tes doigts sont libres : palpe.'; ui(); });
  const $c = document.getElementById('a-corps'); let corps = atelEn3d() && window.Atelier3D ? window.Atelier3D.pose($c, { touche, cotes: aide, elec: A.V_COUL, membres: A.COULEURS }) : null; m3dA = corps;
  if (corps) { document.getElementById('a-vues').innerHTML = [['thorax', 'Thorax'], ['gauche', 'Côté gauche'], ['corps', 'Corps entier']].map(([v, t]) => `<button class="btn small" data-v="${v}">${t}</button>`).join(''); $app.querySelectorAll('[data-v]').forEach(b => b.onclick = () => corps.vue(b.dataset.v)); } else corps = schemaA($c, touche, lieux);
  document.getElementById('a-ok').onclick = () => { if (!A.complete(S)) { document.getElementById('a-err').textContent = 'Il manque des électrodes : les dix doivent être posées.'; return; } const e = A.tracePose(S); openModal('<h3>Le tracé sort de la machine</h3><div id="a-sorti"></div><p>Relis-le avant de le ranger : est-ce que tu ferais confiance à cette pose ?</p><div class="row"><button class="btn" id="m-rep">Reprendre la pose</button><button class="btn primary" id="m-close">Garder ce tracé</button></div>'); $modal.querySelector('.modal-card').classList.add('wide'); feuilleA(document.getElementById('a-sorti'), e, []);
    const ferme = () => { closeModal(); $modal.querySelector('.modal-card').classList.remove('wide'); }; document.getElementById('m-rep').onclick = ferme; document.getElementById('m-close').onclick = () => { S.etape = 'bizarre'; S.i = 0; sauveA(); ferme(); joueA(); }; };
  ui();
}
// Sans la 3D : le thorax déroulé, côtes visibles
function schemaA(box, touche, lieux) {
  const X = a => 160 + a * 2.1, Y = y => 20 + (0.42 - y) * 560, ligne = i => { let d = ''; for (let a = -62; a <= 112; a += 4) if (Math.abs(a) > 7) d += `${d && a !== 10 ? 'L' : 'M'}${X(a).toFixed(1)} ${Y(Thorax.cote(i, a)).toFixed(1)}`; return d; };
  box.classList.add('plat'); box.innerHTML = `<svg viewBox="0 0 400 330" role="img" aria-label="Thorax déroulé, du côté droit jusqu’à l’aisselle gauche"><rect x="22" y="18" width="376" height="300" rx="16" class="peau"/><rect x="${X(-6)}" y="${Y(0.32)}" width="${X(6) - X(-6)}" height="${Y(0.09) - Y(0.32)}" rx="5" class="os"/><path d="M${X(-6)} ${Y(Thorax.LOUIS)}H${X(6)}" class="louis"/>${[1, 2, 3, 4, 5, 6, 7, 8].map(i => `<path d="${ligne(i)}" class="cote"/>`).join('')}<path d="M${X(-8)} ${Y(0.325)}Q${X(-35)} ${Y(0.36)} ${X(-60)} ${Y(0.335)}M${X(8)} ${Y(0.325)}Q${X(35)} ${Y(0.36)} ${X(60)} ${Y(0.335)}" class="clav"/><path d="M${X(32)} ${Y(0.33)}V286M${X(62)} ${Y(0.3)}V286M${X(90)} ${Y(0.3)}V286" class="rep"/><text x="${X(32)}" y="298">milieu de la clavicule</text><text x="${X(76)}" y="312">aisselle : avant, milieu</text><g id="a-pts"></g></svg><div class="a-elec">${Object.entries(lieux).map(([k, t]) => `<button class="btn" data-m="${k}">${t}</button>`).join('')}</div>`;
  const svg = box.querySelector('svg'); svg.onclick = ev => { const r = svg.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width * 400, y = (ev.clientY - r.top) / r.height * 330; touche({ a: Math.max(-62, Math.min(112, (x - 160) / 2.1)), y: 0.42 - (y - 20) / 560 }); }; box.querySelectorAll('[data-m]').forEach(b => b.onclick = () => touche({ m: b.dataset.m }));
  return { maj(el, mb) { box.querySelector('#a-pts').innerHTML = el.map((p, i) => (p ? `<circle cx="${X(p.a)}" cy="${Y(p.y)}" r="9" fill="${AtelierECG.V_COUL[i]}"/><text x="${X(p.a)}" y="${Y(p.y) + 3.5}" class="n">${i + 1}</text>` : '')).join(''); box.querySelectorAll('[data-m]').forEach(b => { const k = Object.keys(mb).find(q => mb[q] === b.dataset.m); b.style.boxShadow = k ? `inset 0 -4px 0 ${AtelierECG.COULEURS[k][2]}` : ''; }); }, dispose() {} };
}
async function renderBizarreA() {
  const S = atel, k = S.ids[S.i], c = POSE_CAS[k], vu = S.vu[S.i], dern = S.i === S.ids.length - 1, r = AtelierECG.noteBizarre(k, S.rep[S.i]);
  $app.innerHTML = `<div class="debrief garde bloc a-large">${teteA(`Tracé d’un collègue, ${S.i + 1} sur ${S.ids.length}`)}<div class="card"><p>${esc(c.s)}</p><p><b>Est-ce que la pose est bonne ? Sinon, qu’est-ce qui cloche, et que fais-tu ?</b></p></div><div id="a-tout"><p class="muted">Le tracé arrive…</p></div>
    ${vu ? `<div class="b-ver ${r.pts >= 3.9 ? 'ok' : r.pts > 0 ? 'mi' : 'non'}"><b>${esc(c.ti)}</b><p>${esc(c.x)}</p><p>${esc(c.geste)}</p></div>` : `<div class="card"><textarea id="i-pq" rows="3" placeholder="Ce que tu vois, ce que tu en penses, ce que tu fais">${esc(S.rep[S.i])}</textarea><p class="small" id="a-err" role="status"></p></div>`}<div class="actions-row"><button class="btn primary big" id="a-ok">${vu ? (dern ? 'Voir le bilan' : 'Tracé suivant') : 'Répondre'}</button></div></div>`;
  document.getElementById('home').onclick = () => renderAtelier(); const $i = document.getElementById('i-pq'); if ($i) $i.oninput = () => { S.rep[S.i] = $i.value; sauveA(); };
  const suite = () => { if (dern) return cloreA(); S.i++; sauveA(); joueA(); }; document.getElementById('a-ok').onclick = () => { if (vu) return suite(); if (!S.rep[S.i].trim()) { document.getElementById('a-err').textContent = 'Écris au moins ce que tu vois.'; return $i.focus(); } S.vu[S.i] = true; sauveA(); if (S.mode === 'reel') suite(); else joueA(); };
  let e; try { e = await AtelierECG.trace(c); } catch (err) { const $t = document.getElementById('a-tout'); if ($t) $t.innerHTML = `<p class="muted">${esc(err.message)}. Vérifie ta connexion, puis reviens.</p>`; return; } const $t = document.getElementById('a-tout'); if ($t && atel === S && S.ids[S.i] === k) feuilleA($t, e, vu ? c.m : []);
}

// ── Bilan ──
function cloreA() {
  const S = atel; finA(); if (!S.clos) { S.clos = true; const s = AtelierECG.bilan(S), k = AtelierECG.idScore(S), a = progress[k] || { best: 0, attempts: 0 }; progress[k] = { best: Math.max(a.best, s.total), attempts: a.attempts + 1, last: s.total, date: Date.now() }; store.set('progress', progress); sauveA();
    if (Cloud.loggedIn) Cloud.saveResult(k, progress[k], null).catch(e => toast('Note gardée sur l’appareil mais pas envoyée en ligne (' + e.message + ').')); }
  renderBilanA();
}
function renderBilanA() {
  stopStation(); finA(); closeModal(); const S = atel, b = AtelierECG.bilan(S), k = AtelierECG.idScore(S), avant = { ...progress }; if (S.avantP) avant[k] = S.avantP; else delete avant[k]; const T = AtelierECG.TRI;
  const carte = (id, titre, corps, i) => `<details class="card b-bil" data-ecg="${i}"><summary><h3>${titre}</h3></summary><p>${esc(id.s)}</p><div class="a-trace"></div>${corps}</details>`;
  const corps = S.type === 'lire' ? b.l.map((x, i) => carte(ECG_CAS[x.k], `${esc(ECG_CAS[x.k].ti)} · ${x.total.toFixed(1).replace('.', ',')}/20`, corrigeA(x.k, x).replace(/<h3>.*?<\/h3>/, ''), i)).join('')
    : S.type === 'pile' ? (b.rates ? `<div class="b-ver non"><b>⚠️ ${b.rates} tracé${b.rates > 1 ? 's' : ''} qui ne pouvai${b.rates > 1 ? 'ent' : 't'} pas attendre</b><p>Regarde d’abord ceux-là.</p></div>` : '') + b.l.map((x, i) => ({ x, i })).sort((p, q) => p.x.n - q.x.n).map(({ x, i }) => carte(ECG_CAS[x.k], `${x.n === 2 ? '✅' : x.n >= 1 ? '🟠' : '❌'} ${esc(ECG_CAS[x.k].ti)}`, `<p>Toi : ${x.r ? T[x.r].join(' ') : 'pas eu le temps'}.<br>Attendu : ${T[ECG_CAS[x.k].tri].join(' ')}. ${esc(ECG_CAS[x.k].pq)}</p>`, i)).join('')
      : `<details class="card b-bil" open><summary><h3>Ta pose · ${b.p.pts.toFixed(1).replace('.', ',')}/12</h3></summary>${[...b.p.v, ...b.p.m].map(x => `<div class="b-ver ${x.f === 1 ? 'ok' : x.f ? 'mi' : 'non'}"><b>${x.f === 1 ? '✅' : x.f ? '🟠' : '❌'} ${x.t}</b><p>${x.toi}</p></div>`).join('')}<p class="small">Repères : angle de Louis, deuxième espace juste dessous, puis on compte jusqu’au quatrième. V1 au bord droit du sternum, V2 au bord gauche. V4 au cinquième espace, sur la ligne du milieu de la clavicule. V3 entre V2 et V4. V5 et V6 à la même hauteur que V4, à l’avant puis au milieu de l’aisselle. Chez une femme, V4 à V6 se posent sous le sein.</p></details>` + b.l.map((x, i) => carte(POSE_CAS[x.k], `${esc(POSE_CAS[x.k].ti)} · ${x.pts.toFixed(1).replace('.', ',')}/4`, `<p class="small muted">Toi : ${esc(x.txt || 'pas de réponse')}</p><p>${esc(POSE_CAS[x.k].x)}</p><p>${esc(POSE_CAS[x.k].geste)}</p>`, i)).join('');
  $app.innerHTML = `<div class="debrief garde bloc a-large"><button class="btn ghost" id="home">← Atelier</button>
    <div class="card"><div class="score-hero"><div class="score-ring" style="--p:${Math.round(b.total * 5)};--sc:${b.total >= 14 ? 'var(--green)' : b.total >= 10 ? 'var(--amber)' : 'var(--red)'}"><div><b>${b.total.toFixed(1)}</b><span>/ 20</span></div></div><div><div class="small muted">${NOM_A[S.type].join(' ')} · ${AtelierECG.MODES[S.mode][1]}</div><div class="verdict">${b.total >= 16 ? 'Un œil très sûr 👏' : b.total >= 12 ? 'Bon travail' : b.total >= 10 ? 'La moyenne, à consolider' : 'À refaire'}</div></div></div></div>
    ${carteGains(Carriere.etat(avant, S.jours0 || []), maCarriere())}${corps}
    <div class="card small muted"><p>Situations et réponses attendues écrites par une IA, sans relecture par un médecin : à vérifier avec tes cours. Les vrais tracés viennent de la base PTB-XL ; leur lecture ici est la nôtre.</p><ul>${Object.values(SOURCES_ECG).map(s => `<li><a href="${s[1]}" target="_blank" rel="noopener">${s[0]}</a></li>`).join('')}</ul></div>
    <div class="actions-row"><button class="btn primary big" id="i-new">📈 Continuer à l’atelier</button><button class="btn big" id="home2">🏥 Retour à l'hôpital</button></div></div>`;
  $app.querySelectorAll('[data-ecg]').forEach(d => d.ontoggle = async () => { const $t = d.querySelector('.a-trace'); if (!d.open || $t.firstChild) return; const id = S.ids[+d.dataset.ecg], c = (S.type === 'pose' ? POSE_CAS : ECG_CAS)[id]; try { const e = await AtelierECG.trace(c); if ($t.firstChild) return; feuilleA($t, e, c.m); $t.insertAdjacentHTML('beforeend', `<p class="small muted">${sourceA(e)}.</p>`); } catch (err) { $t.textContent = err.message; } });
  const sortir = () => { atel = null; sauveA(); }; document.getElementById('home').onclick = document.getElementById('i-new').onclick = () => { sortir(); renderAtelier(); }; document.getElementById('home2').onclick = () => { sortir(); renderHome(); };
  const $vc = document.getElementById('voir-carriere'); if ($vc) $vc.onclick = () => { sortir(); renderCarriere(); }; window.scrollTo(0, 0);
}

// ── 4. Le bac à sable ──
let reglC = null;
const EXPL_C = r => { const l = [];
  if (r.ryt === 'fv') return ['Fibrillation ventriculaire : les ventricules tremblent, plus aucun QRS, plus aucun pouls. Massage et choc tout de suite.'];
  if (r.ryt === 'tv') l.push('Tachycardie ventriculaire : un foyer dans un ventricule commande. Le courant avance de cellule en cellule, hors des branches : QRS larges.');
  if (r.ryt === 'fa') l.push('Fibrillation atriale : les oreillettes tremblent. Le nœud AV laisse passer au hasard : plus d’onde P, QRS irréguliers.');
  if (r.ryt === 'flutter') l.push('Flutter : un circuit tourne dans l’oreillette droite, 300 fois par minute. Le nœud AV n’en laisse passer qu’une partie.');
  if (r.ryt === 'sinus') { if (r.f > 100) l.push('Le sinus bat vite : tachycardie sinusale.'); if (r.f < 60) l.push('Le sinus bat lentement : bradycardie sinusale.'); if (r.bav === 'non' && !r.wpw && r.av > 200) l.push('Le nœud AV traîne : PR au-dessus de 200 ms, bloc du premier degré.'); if (r.wpw) l.push('Une voie accessoire court-circuite le nœud AV : PR court, début du QRS empâté (onde delta).'); }
  if (r.ryt !== 'tv') { if (r.bav === '1' && r.ryt === 'sinus') l.push('Mobitz 1 : le PR s’allonge à chaque battement, puis une P ne passe pas.'); if (r.bav === '2' && r.ryt === 'sinus') l.push('Une P sur deux est bloquée.'); if (r.bav === '3') l.push('Bloc complet : rien ne passe. Un foyer de secours, lent, fait battre les ventricules.');
    if (r.bav !== '3' && r.br === 'g') l.push('Branche gauche coupée : le ventricule gauche s’active en dernier, par la droite. QRS large, négatif en V1.'); if (r.bav !== '3' && r.br === 'd') l.push('Branche droite coupée : le ventricule droit s’active en retard. Deux bosses en V1, S large en V6.');
    if (r.art === 'iva') l.push('Artère interventriculaire antérieure bouchée : ST soulevé de V1 à V4.'); if (r.art === 'cd') l.push('Coronaire droite bouchée : ST soulevé en DII, DIII et aVF, miroir en aVL.'); if (r.art === 'cx') l.push('Circonflexe bouchée : ST soulevé en DI, V5, V6 et miroir de V1 à V3.'); }
  if (r.k >= 5.5) l.push(r.k >= 7 ? 'Potassium très haut : T pointues, P qui disparaît, QRS qui s’étale. L’arrêt n’est pas loin.' : 'Potassium haut : les ondes T deviennent pointues.'); if (r.k <= 3) l.push('Potassium bas : T plate, onde U après la T, ST un peu abaissé.'); if (r.esv && r.ryt === 'sinus' && r.bav === 'non') l.push('Extrasystoles : un battement large, trop tôt, suivi d’une pause.');
  return l.length ? l : ['Tout est normal : le sinus commande, le courant passe par le nœud AV, puis descend dans les deux branches.']; };
function renderCoeurA() {
  stopStation(); finA(); closeModal(); const r = reglC = { ...Coeur.NORMAL, ...reglC }, choix = (id, t, o) => `<label><span>${t}</span><select data-r="${id}">${o.map(([v, n]) => `<option value="${v}" ${r[id] === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`, curs = (id, t, a, b, p) => `<label><span>${t} : <b data-v="${id}"></b></span><input type="range" data-r="${id}" min="${a}" max="${b}" step="${p}" value="${r[id]}"></label>`, coche = (id, t) => `<label class="a-coche"><input type="checkbox" data-r="${id}" ${r[id] ? 'checked' : ''}> ${t}</label>`;
  $app.innerHTML = `<div class="debrief garde bloc a-large">${teteA('🫀 Dérégler un cœur')}<div class="a-coeur"><div id="a-c3d" class="a-c3d"></div><div class="a-droite"><canvas id="a-scope" class="a-scope" role="img" aria-label="Dérivation DII en direct"></canvas><div class="a-dit" id="a-dit" aria-live="polite"></div><div class="actions-row"><button class="btn" id="c-lent" aria-pressed="false">🐌 Au ralenti</button><button class="btn" id="c-pause" aria-pressed="false">⏸ Figer</button><button class="btn primary" id="c-12">🖨️ Les douze dérivations</button><button class="btn" id="c-norm">Remettre normal</button></div></div></div>
    <form class="a-form card a-regl" id="c-form">${choix('ryt', 'Qui commande ?', [['sinus', 'Le sinus'], ['fa', 'Fibrillation atriale'], ['flutter', 'Flutter atrial'], ['tv', 'Tachycardie ventriculaire'], ['fv', 'Fibrillation ventriculaire']])}${curs('f', 'Fréquence du sinus', 35, 160, 5)}${curs('av', 'Passage dans le nœud AV', 120, 360, 20)}${choix('bav', 'Bloc du nœud AV', [['non', 'Aucun'], ['1', 'Mobitz 1'], ['2', 'Une P sur deux'], ['3', 'Complet']])}${choix('br', 'Branches', [['non', 'Intactes'], ['g', 'Gauche coupée'], ['d', 'Droite coupée']])}${choix('art', 'Artère bouchée', [['non', 'Aucune'], ['iva', 'Interventriculaire antérieure'], ['cd', 'Coronaire droite'], ['cx', 'Circonflexe']])}${curs('k', 'Potassium', 2, 9, 0.5)}${coche('esv', 'Extrasystoles ventriculaires')}${coche('wpw', 'Voie accessoire')}</form>
    <p class="small muted">Tracé calculé par un modèle simplifié : il va dans le bon sens, il ne remplace pas un vrai ECG.</p></div>`;
  document.getElementById('home').onclick = () => renderAtelier();
  const D = 24, $f = document.getElementById('c-form'), cv = document.getElementById('a-scope'); let ev, vec, t = 0.2, lent = false, fige = matchMedia('(prefers-reduced-motion: reduce)').matches, pts = [], larg = 0;
  const calc = () => { ev = Coeur.evenements(r, D + 1, 11); vec = Coeur.vecteur(ev, 11); const u = { f: r.f + ' par minute', av: r.wpw ? 'court-circuité' : r.av + ' ms', k: r.k.toFixed(1).replace('.', ',') + ' mmol/L' }; for (const k in u) $f.querySelector(`[data-v="${k}"]`).textContent = u[k]; document.getElementById('a-dit').innerHTML = EXPL_C(r).map(x => `<p>${x}</p>`).join(''); if (m3dA) m3dA.regle(r); if (fige) remplir(); };
  const dessine = () => { const w = cv.clientWidth, h = cv.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2); if (!w) return; if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); pts = []; } larg = w; const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#071012'; g.fillRect(0, 0, w, h); g.strokeStyle = '#5ff0a0'; g.lineWidth = 2; g.lineJoin = 'round'; g.beginPath(); const VX = w / 4; let avx = -1; for (const [q, v] of pts) { const x = (q * VX) % w, y = h * 0.62 - v * h * 0.26; if (x < avx || avx < 0) g.moveTo(x, y); else g.lineTo(x, y); avx = x; } g.stroke(); g.fillStyle = '#5ff0a0'; g.font = '600 13px system-ui'; g.fillText('DII', 10, 18); if (pts.length) { const [q, v] = pts[pts.length - 1]; g.beginPath(); g.arc((q * VX) % w, h * 0.62 - v * h * 0.26, 4, 0, 7); g.fill(); } };
  const val = q => Coeur.point(Coeur.DOWER.II, vec(q % D)), ajoute = q => pts.push([q, val(q)]), remplir = () => { pts = []; for (let q = Math.max(0, t - 3.7); q <= t; q += 0.005) ajoute(q); dessine(); if (m3dA) m3dA.maj(t % D, ev); };
  let der = performance.now(), suiv = t; const tour = () => { if (!document.getElementById('a-scope')) return finA(); boucleA = requestAnimationFrame(tour); const m = performance.now(), dt = Math.min(0.1, (m - der) / 1000); der = m; if (fige || document.hidden || !$modal.hidden) return; t += dt * (lent ? 0.2 : 1); for (; suiv < t; suiv += 0.005) ajoute(suiv); while (pts.length && pts[0][0] < t - 3.7) pts.shift(); dessine(); if (m3dA) m3dA.maj(t % D, ev); };
  if (atelEn3d() && window.Atelier3D) m3dA = window.Atelier3D.coeur(document.getElementById('a-c3d')); if (!m3dA) document.getElementById('a-c3d').hidden = true;
  $f.oninput = $f.onchange = x => { const el = x.target, k = el.dataset.r; r[k] = el.type === 'checkbox' ? el.checked : el.type === 'range' ? +el.value : el.value; calc(); }; $f.onsubmit = x => x.preventDefault();
  const press = (id, v) => document.getElementById(id).setAttribute('aria-pressed', v); document.getElementById('c-lent').onclick = () => { lent = !lent; press('c-lent', lent); }; document.getElementById('c-pause').onclick = () => { fige = !fige; press('c-pause', fige); suiv = t; if (fige) remplir(); }; press('c-pause', fige);
  document.getElementById('c-norm').onclick = () => { reglC = null; renderCoeurA(); };
  document.getElementById('c-12').onclick = () => { openModal('<h3>Tracé de ce cœur</h3><div id="a-sorti"></div><div class="row"><button class="btn primary" id="m-close">Fermer</button></div>'); const $m = $modal.querySelector('.modal-card'); $m.classList.add('wide'); feuilleA(document.getElementById('a-sorti'), Coeur.ecg(r, { graine: 11 }), []); document.getElementById('m-close').onclick = () => { closeModal(); $m.classList.remove('wide'); }; };
  calc(); tour(); if (fige) requestAnimationFrame(remplir); window.scrollTo(0, 0);
}
