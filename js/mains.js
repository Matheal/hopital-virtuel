// Atelier de gestes : palper, piquer, coudre, masser. Moteur (Mains, Corps) puis écrans.
// Patients et corrections : js/mains-cas.js. Salle, bras, dos et mannequin en 3D : js/mains3d.js. Repères du thorax : Thorax (js/atelier.js).

// ───────── Le corps : ce qu'il y a sous le doigt et sous la peau (millimètres) ─────────
const Corps = (() => {
  const rad = Math.PI / 180, rayon = u => 26 + 16 * u; // bras : u de 0 (poignet) à 1 (pli du coude), a en degrés (0 = dessus, + = côté du pouce)
  const VEINES = [
    { n: 'droite', a: u => -20 + 9 * Math.sin(3 * u), u0: 0.2, u1: 0.84, q: 1, dit: 'Veine de l’avant-bras, droite et longue.' },
    { n: 'tordue', a: u => 40 + 13 * Math.sin(15 * u), u0: 0.14, u1: 0.72, q: 0.5, dit: 'Veine tortueuse : le cathéter y bute facilement.' },
    { n: 'pli', a: u => -8 + 60 * (u - 0.86), u0: 0.88, u1: 1.06, q: 0.4, dit: 'Pli du coude : le cathéter se coude à chaque mouvement, et l’artère est tout près.' }];
  const ARTERE = { a: u => 27 - 10 * u, u0: 0, u1: 0.62 };
  const lat = (v, u, a) => Math.abs(a - v.a(u)) * rad * rayon(u), dedans = (v, u) => u >= v.u0 && u <= v.u1;
  const procheVeine = (u, a) => VEINES.filter(v => dedans(v, u)).map(v => ({ v, lat: lat(v, u, a) })).sort((x, y) => x.lat - y.lat)[0] || null;
  function palpeBras(u, a, p, { garrot, artere }, aide) {
    if (u < -0.02 || u > 1.08) return 'Ici, on ne pique pas.';
    if (dedans(ARTERE, u)) { const d = lat(ARTERE, u, a), k = (p.pouls || 1) * (1 - u); if (d < 2.6 && k > 0.5) return `Ça bat ${p.pouls < 0.6 ? 'faiblement, juste ' : 'bien '}sous ton doigt.${aide ? ' C’est l’artère radiale.' : ''}`; if (d < 6 && k > 0.35) return `Ça bat un peu, ${a > ARTERE.a(u) ? 'plutôt vers le milieu du poignet' : 'plutôt vers le pouce'}.`; }
    if (!artere) { const c = procheVeine(u, a); if (c && c.lat < p.r + 1.6) { if (!garrot && p.vis < 0.8) return 'Rien de net. Les veines sont vides.'; return `Un cordon souple, qui rebondit${p.roule ? ' et qui roule sous le doigt' : ''}.${aide ? ' ' + c.v.dit : ''}`; } }
    if (u < 0.32 && Math.abs(a - 4) * rad * rayon(u) < 3) return `Dur comme une corde, ça ne s’écrase pas.${aide ? ' C’est un tendon.' : ''}`;
    return 'Rien de particulier : du muscle et de la peau.';
  }
  // Dos : épineuses, crêtes iliaques (mêmes hauteurs que le mannequin)
  const EPI = [['T11', 0.024], ['T12', -0.010], ['L1', -0.044], ['L2', -0.078], ['L3', -0.112], ['L4', -0.146], ['L5', -0.180], ['S1', -0.212]], CRETE = -0.163;
  const latDos = (a, y) => Thorax.pos(a, y)[0] * 1000, espaceDos = y => { for (let i = 0; i < EPI.length - 1; i++) if (y <= EPI[i][1] && y >= EPI[i + 1][1]) return `${EPI[i][0]}-${EPI[i + 1][0]}`; return y > 0 ? 'thorax' : 'sacrum'; };
  function palpeDos(a, y, p, aide) {
    if (Math.abs(a) < 90) return 'Tu es devant. Passe derrière.'; const x = Math.abs(latDos(a, y));
    if (x < 9) { if (y > 0.04) return 'Des bosses en ligne : la colonne du thorax. Bien trop haut.'; if (y < -0.225) return 'De l’os partout : le sacrum.'; const d = Math.min(...EPI.map(e => Math.abs(e[1] - y))), k = EPI.reduce((m, e) => (Math.abs(e[1] - y) < Math.abs(m[1] - y) ? e : m)); if (d < 0.0085) return `${p.flou ? 'En appuyant fort, une bosse dure' : 'Une bosse dure'}, sur la ligne du milieu.${aide ? ` L’épineuse de ${k[0]}.` : ''}`; return `${p.flou ? 'En appuyant, ça s’enfonce un peu' : 'Un creux'} entre deux bosses.${aide ? ` L’espace ${espaceDos(y)}.` : ''}`; }
    if (x > 45 && Math.abs(y - CRETE) < 0.013) return `Un rebord osseux, large.${aide ? ' La crête iliaque : à cette hauteur, au milieu, c’est L4 ou l’espace L4-L5.' : ''}`;
    return 'Du muscle, à côté de la colonne.';
  }
  // Plèvre : liquide sous la peau à cet endroit
  const liquide = (a, y, p) => { if (Math.sign(a) !== p.cote || Math.abs(a) < 70) return 0; if (y >= p.haut || y <= p.dia) return 0; const c = Math.abs(a) < 95 ? 0.4 + (Math.abs(a) - 70) * 0.024 : Math.abs(a) > 165 ? 0.3 : 1; return p.T * Math.min(1, (p.haut - y) / (p.haut - p.dia) * 1.35) * c; };
  return { rad, rayon, VEINES, ARTERE, lat, procheVeine, palpeBras, EPI, CRETE, latDos, espaceDos, palpeDos, liquide };
})();
if (typeof window !== 'undefined') window.Corps = Corps;

const Mains = (() => {
  const MODES = { reel: ['🩺', 'Réel', 'Tu ne vois que la peau. Tout est corrigé à la fin.'], entrainement: ['💡', 'Entraînement', 'Tu vois en coupe où est ta pointe, et chaque étape est corrigée tout de suite.'] };
  const dit = (t, m) => AtelierECG.dit(t, m), virg = n => String(n).replace('.', ','), arr = x => Math.round(x * 10) / 10, borne = (x, a, b) => Math.max(a, Math.min(b, x));
  const etapes = g => (g === 'suture' ? ['av', 'coud', 'apres', 'alea'] : g === 'massage' ? ['av', 'lieu', 'masse', 'apres', 'alea'] : ['av', 'lieu', 'aig', 'apres', 'alea']);
  const PTS = { av: 3, lieu: 4, aig: 7, coud: 11, masse: 8, apres: 3, alea: 3 }, TITRES = { av: 'Avant le geste', lieu: 'Le bon endroit', aig: 'L’aiguille', coud: 'Les points', masse: 'Le massage', apres: 'Après', alea: 'L’imprévu' };
  const melange = (l, al) => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(al() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  function nouveau(g, mode, rec = [], al = Math.random) {
    const c = melange(Object.keys(MAINS_CAS).filter(k => MAINS_CAS[k].g === g), al).sort((x, y) => (rec.indexOf(y) < 0 ? 99 : rec.indexOf(y)) - (rec.indexOf(x) < 0 ? 99 : rec.indexOf(x)))[0], G = MAINS_GESTES[g];
    return { g, mode, cas: c, etape: 0, vu: {}, clos: false, av: '', alea: '', jours: '', lieu: null, garrot: false, essais: 0, a: null, pts: [], serie: null, apres: [], ordre: melange([...G.ap.map((x, i) => i), ...G.leurre.map((x, i) => -1 - i)], al) };
  }
  const P = S => MAINS_CAS[S.cas].p, etape = S => etapes(S.g)[S.etape];

  // ───────── L'aiguille : elle avance par pas d'un demi-millimètre et rencontre ce qu'il y a là ─────────
  const MAXL = { vvp: 35, gds: 25, pl: 95, plevre: 90 }, ANG0 = { vvp: 45, gds: 20, pl: 0, plevre: 0 };
  function pose(S) { const p = P(S); S.a = { ang: ANG0[S.g], L: 0, e: 0, trac: false, asp: false, msg: 'La pointe est sur la peau.', ev: {}, tot: (S.a && S.a.tot) || {}, ok: false };
    if (S.g === 'vvp') { const c = Corps.procheVeine(S.lieu.u, S.lieu.a); S.a.lat = c ? c.lat : 99; S.a.q = c && c.lat < 6 ? c.v.q : 0; }
    if (S.g === 'gds') S.a.lat = S.lieu.u >= 0 && S.lieu.u <= 0.62 ? Corps.lat(Corps.ARTERE, S.lieu.u, S.lieu.a) : 99;
    if (S.g === 'pl') S.a.lat = Math.abs(Corps.latDos(S.lieu.a, S.lieu.y)); }
  const cotes = S => Array.from({ length: 11 }, (x, i) => Thorax.cote(i + 1, Math.abs(S.lieu.a)) * 1000);
  function pointe(S) { const a = S.a, r = a.ang * Corps.rad; return S.g === 'vvp' || S.g === 'gds' ? { x: a.L * Math.cos(r), z: a.L * Math.sin(r) } : S.g === 'pl' ? { x: S.lieu.y * 1000 + a.L * Math.sin(r), z: a.L * Math.cos(r) } : { x: S.lieu.y * 1000 + a.e, z: a.L }; }
  function zone(S) {
    const p = P(S), { x, z } = pointe(S), a = S.a; if (z <= 0) return 'peau';
    if (S.g === 'vvp' || S.g === 'gds') { if (z < 1.2) return 'peau'; const dans = a.lat <= p.r + 1.5; if (dans && Math.abs(z - p.prof) <= p.r) return p.roule && !a.trac ? 'roule' : 'vaisseau'; return z > p.prof + p.r ? 'dessous' : 'tissu'; }
    if (S.g === 'pl') {
      const D = p.d, c = Corps.EPI.map(e => e[1] * 1000 + 0.18 * z);
      if (z > D - 40 && z < D - 14 && a.lat < 6 && c.some(k => Math.abs(x - k) < 9)) return 'os'; if (a.lat >= 6 && z > D - 20) return 'os';
      if (z >= D - 14 && z < D - 4) { const m = c.slice(1).map((k, i) => (k + c[i]) / 2), e = Math.min(...m.map(k => Math.abs(k - x))); if (e > p.w) return 'os'; return 'ligament'; }
      if (z >= D - 4 && z < D) return 'jaune'; if (z >= D && z <= D + 11) return 'lcs'; return z > D + 11 ? 'avant' : 'tissu';
    }
    const W = p.W, r = cotes(S), y = x / 1000; if (z > W - 14 && z < W - 4) { if (r.some(k => Math.abs(x - k) < 7)) return 'os'; if (r.some(k => k - 7 - x >= 0 && k - 7 - x < 4)) return 'pedicule'; }
    if (z < W) return 'tissu'; if (Math.sign(S.lieu.a) === p.cote && y <= p.dia) return 'ventre'; return z <= W + Corps.liquide(S.lieu.a, y, p) ? 'liquide' : 'poumon';
  }
  const coche = (S, k) => { S.a.ev[k] = true; S.a.tot[k] = (S.a.tot[k] || 0) + 1; };
  const niveau = S => Corps.espaceDos(pointe(S).x / 1000 - 0.18 * pointe(S).z / 1000);
  function avanceA(S, but) {
    const a = S.a, sens = Math.sign(but - a.L); but = borne(but, 0, MAXL[S.g]); let avant = zone(S);
    while (Math.abs(but - a.L) > 0.01) {
      const L0 = a.L; a.L = sens > 0 ? Math.min(but, a.L + 0.5) : Math.max(but, a.L - 0.5); const z = zone(S); if (z === avant) continue; const recul = sens < 0;
      if (z === 'os') { a.L = L0; a.msg = 'Ça bute : c’est dur, de l’os. Inutile de forcer.'; if (!recul) coche(S, 'os'); return; }
      if (S.g === 'vvp' || S.g === 'gds') {
        if (z === 'vaisseau') { a.msg = S.g === 'vvp' ? 'Un petit ressaut. Du sang monte dans la chambre.' : P(S).pouls < 0.6 ? 'Du sang monte dans la seringue, tout doucement.' : 'Du sang rouge monte tout seul dans la seringue, par à-coups.'; coche(S, 'flash'); }
        else if (z === 'roule') a.msg = 'La veine se dérobe sous la pointe.';
        else if (z === 'dessous') { if (avant === 'vaisseau') { a.msg = 'Le sang ne monte plus.'; coche(S, 'traverse'); } else if (avant === 'roule') { a.msg = 'La veine a glissé sur le côté. Rien ne vient.'; coche(S, 'rate'); } else { a.msg = 'Tu es profond, et rien ne vient.'; coche(S, 'rate'); } }
        else if (z === 'tissu') a.msg = avant === 'vaisseau' ? 'Le sang ne monte plus.' : 'La peau est passée. Rien ne vient encore.'; else a.msg = 'La pointe est sous la peau.';
      } else if (S.g === 'pl') {
        if (z === 'ligament') a.msg = 'Ça résiste, comme dans du caoutchouc.'; else if (z === 'jaune' && !recul) a.msg = 'La résistance augmente nettement.';
        else if (z === 'lcs') { a.msg = recul ? 'Tu as reculé un peu.' : 'Un ressaut : la résistance lâche d’un coup.'; if (!recul) coche(S, 'ressaut'); if (/^(T|L1|L2-L3)/.test(niveau(S)) || niveau(S) === 'thorax') coche(S, niveau(S) === 'L2-L3' ? 'haut' : 'moelle'); }
        else if (z === 'avant') { a.msg = 'Ça résiste de nouveau. Tu es allé·e loin.'; coche(S, 'sang'); } else a.msg = 'L’aiguille avance sans effort.';
      } else {
        if (z === 'pedicule') { a.msg = 'Douleur vive. Du sang apparaît dans la seringue.'; if (!recul) coche(S, 'pedicule'); } else if (z === 'liquide') { a.msg = a.asp ? 'Un petit ressaut, et du liquide jaune vient dans la seringue.' : 'Un petit ressaut.'; coche(S, 'plevre'); }
        else if (z === 'poumon') { a.msg = a.asp ? 'De l’air vient dans la seringue. La personne tousse.' : 'La personne tousse.'; if (!recul) coche(S, 'poumon'); } else if (z === 'ventre') { a.msg = 'Ça résiste, puis du sang vient. Ce n’est pas la plèvre.'; if (!recul) coche(S, 'ventre'); } else a.msg = avant === 'liquide' ? 'Plus rien ne vient.' : 'L’aiguille avance dans la paroi.';
      }
      avant = z;
    }
  }
  function regle(S, k, v) {
    const a = S.a; if (a.ok) return; if (k === 'L') return avanceA(S, v); if (k === 'trac' || k === 'asp') { a[k] = !!v; const z = zone(S); if (k === 'trac') a.msg = v ? 'La peau est tendue, la veine ne bouge plus.' : 'La peau est relâchée.'; if (k === 'asp') a.msg = !v ? 'Tu n’aspires plus.' : z === 'liquide' ? 'Tu aspires : du liquide jaune vient.' : z === 'poumon' ? 'Tu aspires : c’est de l’air.' : 'Tu aspires : rien ne vient pour l’instant.'; if (k === 'trac' && v && z === 'vaisseau') { a.msg = 'Du sang monte dans la chambre.'; coche(S, 'flash'); } return; }
    if (a.L > 4) { a.msg = 'Reviens presque sous la peau avant de changer de direction.'; return; } a[k] = v; a.L = 0; a.msg = 'La pointe est sur la peau.';
  }
  function agit(S, k) {
    const a = S.a, z = zone(S); if (a.ok) return;
    if (k === 'retirer') { if (a.L > 2) S.essais++; const t = a.tot, o = { ang: a.ang, e: a.e }; pose(S); Object.assign(S.a, o); S.a.tot = t; S.a.msg = t.traverse && S.g === 'vvp' ? 'Tu retires et tu comprimes. Un bleu apparaît : mieux vaut changer d’endroit.' : 'L’aiguille est sortie.'; return; }
    if (k === 'baisser') { if (z !== 'vaisseau') { a.msg = 'Rien ne vient : ce n’est pas le moment.'; return; } if (!a.angP) a.angP = a.ang; a.ang = Math.max(6, Math.min(a.ang, Math.round(a.ang * 0.5))); a.L = Math.min(MAXL.vvp, (P(S).prof) / Math.sin(a.ang * Corps.rad)); a.baisse = true; a.msg = 'Aiguille presque à plat, deux millimètres de plus. Le sang monte toujours.'; return; }
    if (k === 'glisser') { if (z !== 'vaisseau') { a.msg = 'Le cathéter se plie sous la peau. Il n’est pas dans la veine.'; coche(S, 'aveugle'); return; } if (!a.baisse) { a.msg = 'Le cathéter bute, il n’avance pas.'; coche(S, 'bute'); return; } a.ok = true; a.msg = 'Le cathéter glisse sans effort. Il est en place.'; }
    if (k === 'attendre') { if (z !== 'vaisseau') { a.msg = 'Tu attends. Rien ne monte.'; return; } a.ok = true; a.angP = a.ang; a.msg = 'La seringue s’est remplie toute seule : deux millilitres.'; }
    if (k === 'mandrin') { if (z === 'lcs') { a.ok = true; a.niv = niveau(S); a.msg = a.ev.sang ? 'Un liquide rosé coule, goutte à goutte.' : 'Un liquide clair coule, goutte à goutte.'; } else { a.msg = z === 'avant' ? 'Du sang coule.' : 'Rien ne coule. Tu remets le mandrin.'; coche(S, 'sec'); } a.angP = a.ang; }
    if (k === 'recueillir') { if (z === 'liquide' && a.asp) { a.ok = true; a.x = pointe(S).x; a.msg = 'Cinquante millilitres de liquide jaune.'; } else a.msg = 'Rien dans la seringue.'; }
    if (k === 'collegue') { a.passe = true; a.ok = true; a.msg = 'Un collègue prend la suite et réussit. Passer la main était la bonne décision.'; }
  }

  // ───────── La suture ─────────
  const ouvert = (S, x) => { const L = P(S).L; if (x <= 0 || x >= L) return 0; const b = 6 * Math.sin(Math.PI * x / L) ** 0.6, f = S.pts.reduce((s, q) => s + Math.min(1, q.t / 4) * Math.exp(-(((x - (q.x1 + q.x2) / 2) / 6.5) ** 2)), 0); return b * (1 - Math.min(1, f)); };
  function pique(S, x, y) { // rend un message, ou '' si le point est complet
    const c = S.cur; x = Math.round(x * 10) / 10; y = Math.round(y * 10) / 10; if (Math.abs(y) < 0.8) return 'Tu es dans la plaie : il faut entrer dans la peau, à côté.';
    if (!c) { S.cur = [x, y]; return 'L’aiguille est entrée. Fais-la ressortir de l’autre côté.'; } if (Math.sign(y) === Math.sign(c[1])) return 'Il faut ressortir de l’autre côté de la plaie.'; S.pts.push({ x1: c[0], y1: c[1], x2: x, y2: y, t: 0 }); S.cur = null; return '';
  }
  function noteSuture(S) {
    const p = P(S), l = [...S.pts].sort((a, b) => a.x1 + a.x2 - b.x1 - b.x2), n = l.length, moy = f => (n ? l.reduce((s, q) => s + f(q), 0) / n : 0), xs = l.map(q => (q.x1 + q.x2) / 2), dans = (d, [a, b], m) => (d >= a - 0.3 && d <= b + 0.3 ? 1 : d >= a - m && d <= b + m ? 0.5 : 0);
    const ec = n ? [...xs.slice(1).map((x, i) => dans(x - xs[i], p.pas, 2)), xs[0] >= 0.5 && xs[0] <= p.pas[1] ? 1 : 0, p.L - xs[n - 1] >= 0.5 && p.L - xs[n - 1] <= p.pas[1] ? 1 : 0] : [0];
    const f1 = ec.reduce((a, b) => a + b, 0) / ec.length, f2 = moy(q => (dans(Math.abs(q.y1), p.bord, 1.5) + dans(Math.abs(q.y2), p.bord, 1.5)) / 2), f3 = moy(q => (Math.abs(Math.abs(q.y1) - Math.abs(q.y2)) <= 1.6 ? 0.5 : 0) + (Math.abs(q.x1 - q.x2) <= 2.2 ? 0.5 : 0)), f4 = moy(q => (q.t >= 4 && q.t <= 6 ? 1 : q.t >= 3 && q.t <= 7 ? 0.5 : 0));
    let g = 0; for (let x = 1; x < p.L; x++) g = Math.max(g, ouvert(S, x)); const serres = l.filter(q => q.t > 6).length, laches = l.filter(q => q.t < 4).length, un = (k, s, m) => `${k} ${k > 1 ? m : s}`;
    return [{ t: 'Espacement', p: 3, f: f1, toi: un(n, 'point', 'points'), rep: `Un point tous les ${p.pas[0]} à ${p.pas[1]} mm, sans oublier les deux bouts.` }, { t: 'Distance au bord', p: 3, f: f2, toi: n ? `En moyenne ${virg(moy(q => (Math.abs(q.y1) + Math.abs(q.y2)) / 2).toFixed(1))} mm` : '', rep: `Entre ${p.bord[0]} et ${p.bord[1]} mm du bord ici.` },
      { t: 'Points droits et symétriques', p: 2, f: f3, rep: 'Même distance de chaque côté, et le fil perpendiculaire à la plaie : sinon les bords se décalent.' }, { t: 'Tension du fil', p: 2, f: f4, toi: n ? (serres || laches ? [serres && un(serres, 'point trop serré', 'points trop serrés'), laches && un(laches, 'point trop lâche', 'points trop lâches')].filter(Boolean).join(', ') : 'Bonne partout') : '', rep: 'Les bords se touchent sans que la peau blanchisse.' }, { t: 'Plaie fermée', p: 1, f: n && g < 1.6 ? 1 : 0, rep: 'Aucun endroit ne doit bâiller.' }];
  }

  // ───────── Le massage ─────────
  const serie = () => ({ t: 0, d: 0, appui: false, comp: [], cyc: 0, n: 0, souffle: 0, insu: false, ins: [], pauses: [], cycles: [], finC: null, pic: 0, creux: 0, fini: false });
  function presse(M, on) { if (M.fini || M.insu) return; if (on && !M.appui) { if (M.ins.length >= 1 && M.finC !== null) { M.pauses.push(M.t - M.finC); M.cycles.push({ n: M.n, ins: M.ins }); M.n = 0; M.ins = []; M.cyc++; M.finC = null; } M.comp.push({ t: M.t, reste: M.d, c: M.cyc }); M.n++; M.pic = 0; } M.appui = on; }
  function insuffle(M, on) { if (M.fini || !M.n) return; if (on && !M.insu) { if (M.finC === null) M.finC = M.t - (M.comp.length ? Math.min(0.4, M.t - M.comp[M.comp.length - 1].t) : 0); M.appui = false; M.insu = true; M.souffle = 0; } else if (!on && M.insu) { M.insu = false; M.ins.push(M.souffle); if (M.cyc === 2 && M.ins.length === 2) { M.pauses.push(M.t - M.finC); M.cycles.push({ n: M.n, ins: M.ins }); M.fini = true; } } }
  function pasM(M, dt, v) { M.t += dt; if (M.insu) M.souffle += dt; const c = M.comp[M.comp.length - 1]; if (M.appui) { M.d = Math.min(78, M.d + v * dt); if (c) c.pic = Math.max(c.pic || 0, M.d); } else M.d = Math.max(0, M.d - 330 * dt); }
  const cadence = M => { const l = M.comp.filter(c => c.c === M.cyc).slice(-6); return l.length > 1 ? Math.round(60 * (l.length - 1) / (l[l.length - 1].t - l[0].t)) : 0; };
  function noteMassage(M) {
    M = M || serie(); const C = M.comp, n = C.length, part = f => (n ? C.filter(f).length / n : 0), ry = []; for (let c = 0; c < 3; c++) { const l = C.filter(q => q.c === c); if (l.length > 5) ry.push(60 * (l.length - 1) / (l[l.length - 1].t - l[0].t)); }
    const plein = Math.min(1, n / 80), m = ry.length ? ry.reduce((a, b) => a + b, 0) / ry.length : 0, pm = n ? C.reduce((s, c) => s + (c.pic || 0), 0) / n / 10 : 0, rel = part(c => c.reste < 4), ins = M.cycles.flatMap(c => c.ins.slice(0, 2)), pz = M.pauses.length ? Math.max(...M.pauses) : 0, bon = M.cycles.filter(c => Math.abs(c.n - 30) <= 1 && c.ins.length === 2).length;
    return [{ t: 'Rythme', p: 2, f: plein * (ry.length ? ry.reduce((s, r) => s + (r >= 98 && r <= 122 ? 1 : r >= 88 && r <= 135 ? 0.5 : 0), 0) / 3 : 0), toi: m ? `${Math.round(m)} par minute` : '', rep: 'Entre 100 et 120 par minute.' }, { t: 'Profondeur', p: 2, f: plein * Math.min(1, (part(c => c.pic >= 48 && c.pic <= 62) + 0.5 * part(c => (c.pic >= 40 && c.pic < 48) || (c.pic > 62 && c.pic <= 70))) * 1.15), toi: pm ? `${virg(pm.toFixed(1))} cm en moyenne` : '', rep: 'Entre 5 et 6 cm.' },
      { t: 'Relâchement', p: 1.5, f: plein * Math.min(1, rel * 1.1), toi: n ? `Complet ${Math.round(rel * 100)} fois sur 100` : '', rep: 'Le thorax remonte en entier entre deux compressions : c’est là que le cœur se remplit.' }, { t: 'Insufflations', p: 1.25, f: ins.filter(x => x >= 0.65 && x <= 1.5).length / 6, toi: ins.length ? ins.map(x => virg(x.toFixed(1)) + ' s').join(', ') : '', rep: 'Une seconde chacune, juste de quoi voir le thorax se soulever.' },
      { t: 'Trente pour deux, sans traîner', p: 1.25, f: bon / 3 * (pz <= 10 ? 1 : 0.5), toi: M.cycles.length ? `${M.cycles.map(c => `${c.n} pour ${c.ins.length}`).join(', ')}. Plus longue pause : ${virg(pz.toFixed(1))} s` : '', rep: 'Trente compressions, deux insufflations, moins de dix secondes d’arrêt.' }];
  }

  // ───────── Notes ─────────
  const attendus = S => MAINS_CAS[S.cas].av.map(x => (typeof x === 'string' ? [...MAINS_AV[x], 1] : [x[0], x[1], x[2] || 1]));
  function noteLieu(S) {
    const q = S.lieu, p = P(S); if (!q) return { t: 'Endroit choisi', p: S.g === 'massage' ? 3 : 4, f: 0, rep: MAINS_GESTES[S.g].ret[0] };
    if (S.g === 'vvp') { const c = Corps.procheVeine(q.u, q.a), ok = c && c.lat <= p.r + 1.5; return { t: 'Endroit choisi', p: 4, f: (ok ? 0.75 * c.v.q : 0) + (S.garrot ? 0.25 : 0), toi: `${ok ? c.v.dit : 'À côté d’une veine.'} ${S.garrot ? 'Garrot posé.' : 'Pas de garrot.'}`, rep: 'Garrot posé, puis veine droite de l’avant-bras, loin des plis.' }; }
    if (S.g === 'gds') { const d = q.u <= 0.62 && q.u >= 0 ? Corps.lat(Corps.ARTERE, q.u, q.a) : 99; return { t: 'Endroit choisi', p: 4, f: d <= p.r + 1.5 ? (q.u <= 0.24 ? 1 : 0.5) : d < 6 ? 0.25 : 0, toi: d <= p.r + 1.5 ? (q.u <= 0.24 ? 'Sur le pouls radial.' : 'Sur l’artère, mais trop haut : elle est profonde ici.') : `À ${d > 30 ? 'plusieurs centimètres' : Math.round(d) + ' mm'} du pouls.`, rep: 'Au poignet, là où le pouls radial bat le mieux.' }; }
    if (S.g === 'pl') { const x = Math.abs(Corps.latDos(q.a, q.y)), e = Corps.espaceDos(q.y), v = { 'L3-L4': 1, 'L4-L5': 1, 'L5-S1': 0.9, 'L2-L3': 0.3 }[e] || 0; return { t: 'Endroit choisi', p: 4, f: Math.abs(q.a) < 90 ? 0 : v * (x < 6 ? 1 : x < 10 ? 0.5 : 0), toi: `Espace ${e}${x < 6 ? ', bien au milieu.' : `, à ${Math.round(x)} mm de la ligne du milieu.`}`, rep: 'Espace L3-L4, L4-L5 ou L5-S1, sur la ligne du milieu. Au-dessus de L2-L3, la moelle est encore là.' }; }
    if (S.g === 'plevre') { const T = Corps.liquide(q.a, q.y, p), h = q.y - p.dia, bon = Math.sign(q.a) === p.cote; return { t: 'Endroit choisi', p: 4, f: !bon ? 0 : T >= 12 && h >= 0.02 ? 1 : T >= 8 && h > 0.008 ? 0.6 : 0, toi: !bon ? 'Mauvais côté.' : h <= 0 ? 'Sous le diaphragme.' : T < 3 ? 'Il n’y a presque pas de liquide ici.' : `${Math.round(T)} mm de liquide, ${Math.max(0, Math.round(h * 100))} cm au-dessus du diaphragme.`, rep: `À ${p.cote < 0 ? 'droite' : 'gauche'}, là où l’échographie montre une bande de liquide épaisse, au moins un espace au-dessus du diaphragme.` }; }
    const ok = Math.abs(q.a) < 10 && q.y > 0.115 && q.y < 0.195; return { t: 'Position des mains', p: 3, f: ok ? 1 : Math.abs(q.a) < 18 && q.y > 0.09 && q.y < 0.235 ? 0.5 : 0, toi: ok ? 'Au milieu du thorax.' : q.y >= 0.195 ? 'Trop haut.' : q.y <= 0.115 ? 'Trop bas : risque pour le foie.' : 'Trop sur le côté : tu appuies sur les côtes.', rep: 'Talon de la main sur la moitié basse du sternum.' };
  }
  function noteAig(S) {
    const a = S.a || { tot: {}, ev: {} }, t = a.tot, p = P(S), ang = a.angP !== undefined ? a.angP : a.ang, reussi = a.ok && !a.passe, L = [];
    const e = { t: 'Nombre d’essais', p: 1, f: a.passe ? 0.7 : !reussi ? 0 : S.essais === 0 ? 1 : S.essais === 1 ? 0.5 : 0, toi: a.passe ? `Main passée après ${S.essais} échecs.` : S.essais ? `${S.essais + 1} essais` : 'Du premier coup.', rep: 'Deux essais au plus, puis on passe la main.' };
    if (S.g === 'vvp') { L.push({ t: 'Inclinaison', p: 1.5, f: ang === undefined ? 0 : ang >= p.ang[0] && ang <= p.ang[1] ? 1 : Math.abs(ang - (p.ang[0] + p.ang[1]) / 2) < 18 ? 0.5 : 0, toi: ang === undefined ? '' : `${ang}°`, rep: `Entre ${p.ang[0]} et ${p.ang[1]}° ici : ${p.prof < 3.5 ? 'la veine est toute proche de la peau.' : p.prof > 6 ? 'la veine est profonde.' : 'ni trop plat, ni trop raide.'}` }, { t: 'Cathéter dans la veine', p: 2.5, f: reussi ? 1 : 0, rep: p.roule ? 'Tendre la peau vers le bas pour fixer la veine, puis piquer.' : 'Avancer doucement jusqu’au reflux de sang.' }, { t: 'Baisser l’aiguille après le reflux', p: 1, f: reussi ? (t.bute ? 0.4 : 1) : 0, toi: t.bute ? 'Le cathéter a buté.' : '', rep: 'Presque à plat, deux millimètres de plus, et seulement ensuite glisser le cathéter.' }, { t: 'Veine respectée', p: 1, f: t.traverse ? 0 : a.L || reussi ? 1 : 0, toi: t.traverse ? 'Veine traversée.' : '', rep: 'S’arrêter d’avancer dès le reflux.' }); }
    if (S.g === 'gds') L.push({ t: 'Inclinaison', p: 1.5, f: ang === undefined ? 0 : ang >= 30 && ang <= 60 ? 1 : ang >= 20 && ang <= 75 ? 0.5 : 0, toi: ang === undefined ? '' : `${ang}°`, rep: 'Autour de 45°, face au courant.' }, { t: 'Sang artériel recueilli', p: 3, f: reussi ? 1 : 0, rep: 'Dès que le sang monte, on ne bouge plus : la seringue se remplit seule.' }, { t: 'Artère respectée', p: 1.5, f: t.traverse ? 0.4 : a.L || reussi ? 1 : 0, toi: t.traverse ? 'Artère traversée de part en part.' : '', rep: 'Si le sang s’arrête, on recule doucement d’un ou deux millimètres.' });
    if (S.g === 'pl') L.push({ t: 'Direction', p: 1.5, f: ang === undefined ? 0 : ang >= 3 && ang <= 20 ? 1 : ang >= -2 && ang <= 26 ? 0.5 : 0, toi: ang === undefined ? '' : `${ang}° vers ${ang < 0 ? 'les pieds' : 'la tête'}`, rep: 'Un peu vers la tête, en direction de l’ombilic : environ 10°.' }, { t: 'Liquide obtenu', p: 2.5, f: !reussi ? 0 : t.moelle ? 0 : 1, toi: t.moelle ? 'À un niveau dangereux.' : '', rep: 'Retirer le mandrin au ressaut et regarder si ça coule.' }, { t: 'Arrêt au ressaut', p: 1, f: t.sang ? 0 : reussi ? 1 : 0, toi: t.sang ? 'Trop loin : les veines devant ont saigné.' : '', rep: 'Le ressaut franchi, on n’avance plus.' }, { t: 'Os', p: 1, f: !(t.os > 1) ? (a.L || reussi ? 1 : 0) : t.os > 3 ? 0 : 0.5, toi: t.os ? `Touché ${t.os} fois.` : '', rep: 'Au premier contact osseux : revenir sous la peau, changer l’inclinaison.' });
    if (S.g === 'plevre') { const x = a.x !== undefined ? a.x : S.lieu ? S.lieu.y * 1000 + (a.e || 0) : 0, d = S.lieu ? Math.min(...cotes(S).map(k => x - k - 7).filter(v => v >= -14)) : 99; L.push({ t: 'Au ras de la côte du dessous', p: 2, f: t.pedicule ? 0 : !reussi ? 0 : d >= -1 && d <= 9 ? 1 : 0.5, toi: t.pedicule ? 'Vaisseaux touchés, sous la côte du dessus.' : reussi ? `${Math.max(0, Math.round(d))} mm au-dessus de la côte.` : '', rep: 'Au bord supérieur de la côte du dessous. Le paquet de vaisseaux et le nerf passent sous celle du dessus.' }, { t: 'Avancer en aspirant', p: 1, f: reussi ? 1 : a.asp ? 0.5 : 0, rep: 'Sinon, on ne sait pas quand on arrive dans le liquide.' }, { t: 'Liquide recueilli', p: 1.5, f: reussi ? 1 : 0, rep: 'S’arrêter dès qu’il vient.' }, { t: 'Poumon et ventre respectés', p: 1.5, f: t.poumon || t.ventre ? 0 : a.L || reussi ? 1 : 0, toi: t.ventre ? 'Tu étais sous le diaphragme.' : t.poumon ? 'Poumon touché : risque de pneumothorax.' : '', rep: 'Ne pas dépasser la bande de liquide.' }); }
    return [...L, e];
  }
  function noteApres(S) {
    const G = MAINS_GESTES[S.g], ok = S.apres.filter(i => i >= 0), faux = S.apres.filter(i => i < 0), f = ok.length / G.ap.length, paires = G.apO.filter(([a, b]) => ok.includes(a) && ok.includes(b) && ok.indexOf(a) < ok.indexOf(b)).length, o = G.apO.length ? paires / G.apO.length : 1;
    const L = [{ t: 'Ce qu’il faut faire, dans l’ordre', p: S.g === 'suture' ? 2 : 3, f: Math.max(0, (G.apO.length ? 0.55 * f + 0.45 * o * (f > 0 ? 1 : 0) : f) - 0.25 * faux.length), toi: S.apres.length ? S.apres.map(i => (i >= 0 ? G.ap[i] : G.leurre[-1 - i][0])).join(' → ') : '', rep: G.ap.join(' → ') + '.' + faux.map(i => ` « ${G.leurre[-1 - i][0]} » : ${G.leurre[-1 - i][1]}`).join('') }];
    if (G.jours) { const j = P(S).j, v = parseFloat((String(S.jours).match(/\d+/) || [])[0]); L.push({ t: 'Retrait des fils', p: 1, f: v >= j[0] && v <= j[1] ? 1 : v >= j[0] - 2 && v <= j[1] + 3 ? 0.5 : 0, toi: S.jours ? `${S.jours} jours` : '', rep: `Entre ${j[0]} et ${j[1]} jours à cet endroit.` }); } return L;
  }
  function note(S) {
    const c = MAINS_CAS[S.cas], N = {}; { const A = attendus(S), tot = A.reduce((s, x) => s + x[2], 0), eu = A.filter(x => dit(S.av, x[1])); N.av = [{ t: 'Préparation', p: 3, f: Math.min(1, eu.reduce((s, x) => s + x[2], 0) / (tot * 0.8)), toi: S.av, rep: A.map(x => `${eu.includes(x) ? '✓' : '○'} ${x[0]}`).join('\n') }]; }
    if (S.g !== 'suture') N.lieu = [noteLieu(S)]; if (S.g === 'suture') N.coud = noteSuture(S); else if (S.g === 'massage') N.masse = noteMassage(S.serie); else N.aig = noteAig(S);
    N.apres = noteApres(S); N.alea = [{ t: 'Ta réaction', p: 3, f: dit(S.alea, c.al[2]) ? (S.alea.trim().split(/\s+/).length > 0 ? 1 : 0) : dit(S.alea, c.al[3]) ? 0.4 : 0, toi: S.alea, rep: c.al[1] + '.' }];
    const l = Object.values(N).flat(), max = l.reduce((s, x) => s + x.p, 0); return { N, max, total: arr(20 * l.reduce((s, x) => s + x.p * x.f, 0) / max) };
  }
  const idScore = S => `main~${S.g}~${S.mode}`, estMain = id => id.startsWith('main~'), xp = (id, p) => Math.round(p.best * (id.endsWith('~reel') ? 4 : 3)) + (p.best >= 10 ? 15 : 0);
  return { MODES, PTS, TITRES, MAXL, etapes, etape, nouveau, P, pose, pointe, zone, cotes, avanceA, regle, agit, ouvert, pique, noteSuture, serie, presse, insuffle, pasM, cadence, noteMassage, attendus, noteLieu, noteAig, noteApres, note, idScore, estMain, xp };
})();

// ───────── Écrans ─────────
let mainsS = null, m3dG = null, vueG = null, boucleG = 0, poseG = {}, toucheG = null;
const chargeMains = () => { const s = store.get('mains', null); mainsS = s && MAINS_GESTES[s.g] && MAINS_CAS[s.cas] ? s : null; };
const sauveG = () => store.set('mains', mainsS && { ...mainsS, serie: mainsS.serie && mainsS.serie.fini ? mainsS.serie : null });
const mainsEn3d = v => { if (v !== undefined) store.set('mains3d', v); return store.get('mains3d', true); };
const finG = () => { cancelAnimationFrame(boucleG); if (toucheG) { removeEventListener('keydown', toucheG); removeEventListener('keyup', toucheG); toucheG = null; } if (m3dG) { m3dG.dispose(); m3dG = null; } if (vueG) { vueG.dispose(); vueG = null; } };
const objectifG = () => (mainsS ? `${MAINS_GESTES[mainsS.g].t}, ${MAINS_CAS[mainsS.cas].n}` : 'Voie veineuse, gaz du sang, suture, massage, ponctions : avec tes mains');
const nomG = g => `${MAINS_GESTES[g].i} ${MAINS_GESTES[g].t}`;

function renderMains(infos = []) { stopStation(); finG(); if (!(mainsEn3d() && renderMains3d(infos))) renderMainsListe(infos); }
function renderMainsListe(infos = []) {
  const n = g => { const l = ['reel', 'entrainement'].map(m => progress[`main~${g}~${m}`]).filter(Boolean).map(p => p.best); return l.length ? `Meilleure note ${Math.max(...l).toFixed(1).replace('.', ',')}/20` : 'Pas encore fait'; };
  $app.innerHTML = `<div class="debrief garde bloc"><button class="btn ghost" id="home">← Retour à l'hôpital</button>
    <section class="g-hero gx-hero"><h2>🧤 Atelier de gestes</h2><p>Six mannequins t’attendent. Ici, personne n’a mal.</p></section>
    ${peut3d() ? '<div class="actions-row"><button class="btn" id="i-3d">🚶 Entrer dans la salle en 3D</button></div>' : ''}${infos.length ? `<div class="g-infos" role="status">${infos.map(i => `<p>${i}</p>`).join('')}</div>` : ''}
    <div class="g-liste">${Object.entries(MAINS_GESTES).map(([g, G]) => `<button class="card b-lieu" data-t="${g}"><b>${G.i} ${G.t}</b><br><small class="muted">${G.d}</small><br><small>${mainsS && mainsS.g === g ? '<b>En cours : reprendre</b>' : n(g)}</small></button>`).join('')}</div>
    <p class="small muted">Tu travailles ici les repères, les angles, l’ordre et les réactions. Le vrai toucher s’apprend sur le mannequin de ta fac. Contenu écrit par une IA, sans relecture par un médecin : vérifie avec tes cours.</p></div>`;
  document.getElementById('home').onclick = () => renderHome(); if (document.getElementById('i-3d')) document.getElementById('i-3d').onclick = () => { mainsEn3d(true); renderMains(); };
  $app.querySelectorAll('[data-t]').forEach(b => b.onclick = () => lieuG(b.dataset.t)); window.scrollTo(0, 0);
}
function renderMains3d(infos) {
  if (!window.Hopital3D && document.readyState !== 'complete') { addEventListener('load', () => { if (!current && document.querySelector('.i3d-charge')) renderMains(infos); }, { once: true }); $app.innerHTML = '<p class="i3d-charge muted">Ouverture de la salle…</p>'; return true; }
  if (!peut3d()) return false; const tactile = matchMedia('(pointer: coarse)').matches;
  $app.innerHTML = `<div class="h3d"><div class="h3d-vue" id="h3d-vue"></div><div class="h3d-haut"><button class="btn" id="home" aria-label="Sortir de l’atelier">← Sortir</button><b class="g-heure">🧤 Atelier de gestes</b><span class="h3d-dr"><button class="btn" id="h-son"></button><button class="btn" id="i-liste" aria-label="Liste">📋<span class="r-long"> Liste</span></button></span></div>
    <div class="h3d-infos" id="h3d-infos" role="status" hidden></div><div class="b-but">${mainsS ? `En cours : « ${MAINS_GESTES[mainsS.g].t} »` : 'Approche-toi d’un mannequin'}</div><div class="h3d-aide">${tactile ? 'Pouce gauche : marcher. Pouce droit : regarder.' : 'Flèches ou ZQSD : marcher. Glisser : regarder. Maj : courir. <button class="lien" id="h3d-viser">Regarder sans cliquer</button>'}</div></div>`;
  const sons = Sons3D.creer(store.get('hopital3dSons', settings.sfx));
  m3dG = window.Hopital3D.mount(document.getElementById('h3d-vue'), { patients: [], mains: {}, service: { id: 'mains', nom: 'Atelier de gestes', etage: '0', etages: [], equipe: {} }, pose: poseG, sons, pause: () => !$modal.hidden, on: {
    lieu: id => lieuG(id), sortie: () => renderHome(), dit: t => direI([t]), lance() { const a = document.querySelector('.h3d-aide'); if (a && tactile) a.hidden = true; }, lent() { direI(['L’image est lente sur cet appareil. Le bouton « Liste » permet de continuer sans la 3D.']); } } });
  if (!m3dG) return false;
  direI(infos); document.getElementById('home').onclick = () => renderHome(); document.getElementById('i-liste').onclick = () => { mainsEn3d(false); renderMains(); };
  const $s = document.getElementById('h-son'), ui = () => { const a = sons.actif(); $s.textContent = a ? '🔊' : '🔇'; $s.title = a ? 'Couper les sons' : 'Remettre les sons'; $s.setAttribute('aria-label', $s.title); }; ui(); $s.onclick = () => { const a = !sons.actif(); store.set('hopital3dSons', a); sons.actif(a); ui(); $s.blur(); };
  const $v = document.getElementById('h3d-viser'); if ($v) $v.onclick = () => { $v.blur(); m3dG.viser(); }; window.scrollTo(0, 0); return true;
}
function lieuG(g) {
  if (mainsS && mainsS.g === g) return joueG();
  const go = () => { openModal(`<h3>${nomG(g)}</h3><p>${MAINS_GESTES[g].d}</p><div class="b-modes">${Object.entries(Mains.MODES).map(([k, [ic, n, d]]) => `<button class="card" data-mode="${k}"><b>${ic} ${n}</b><small>${g === 'suture' ? (k === 'reel' ? 'Ni règle ni commentaire. Tout est corrigé à la fin.' : 'Une règle s’affiche, et chaque étape est corrigée tout de suite.') : g === 'massage' ? (k === 'reel' ? 'Pas de cadran : tu sens et tu comptes. Tout est corrigé à la fin.' : 'Rythme et profondeur s’affichent en direct.') : d}</small></button>`).join('')}</div><div class="row"><button class="btn" id="m-close">Fermer</button></div>`);
    $mbody.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { closeModal(); const rec = store.get('mainsRecents', []); mainsS = Mains.nouveau(g, b.dataset.mode, rec); store.set('mainsRecents', [mainsS.cas, ...rec.filter(k => k !== mainsS.cas)].slice(0, 18)); mainsS.jours0 = joursJoues(); mainsS.avantP = progress[Mains.idScore(mainsS)] || null; sauveG(); joueG(); }); document.getElementById('m-close').onclick = closeModal; };
  if (mainsS && !mainsS.clos) return confirmModal(`« ${MAINS_GESTES[mainsS.g].t} » est en cours. L’abandonner pour commencer autre chose ?`, 'Abandonner', () => { mainsS = null; sauveG(); go(); });
  go();
}
const ligneG = x => `<div class="b-ver ${x.f >= 0.99 ? 'ok' : x.f > 0 ? 'mi' : 'non'}"><b>${x.f >= 0.99 ? '✅' : x.f > 0 ? '🟠' : '❌'} ${esc(x.t)}</b>${x.toi ? `<p class="small muted">Toi : ${esc(x.toi)}</p>` : ''}<p style="white-space:pre-line">${esc(x.rep)}</p></div>`;
function joueG() {
  stopStation(); finG(); closeModal(); if (!mainsS) return renderMains(); if (mainsS.clos) return renderBilanG(); const S = mainsS, E = Mains.etape(S);
  if (S.vu[E] && S.mode === 'entrainement') return corrigeG(E); ({ av: texteG, alea: texteG, apres: apresG, lieu: lieuCorpsG, aig: aigG, coud: coudG, masse: masseG })[E](E); window.scrollTo(0, 0);
}
const cadreG = (titre, corps, large = true) => { const S = mainsS, l = Mains.etapes(S.g); $app.innerHTML = `<div class="debrief garde bloc ${large ? 'a-large' : ''}"><div class="g-haut"><button class="btn ghost" id="home">← Atelier</button><b class="g-heure">${titre}</b><button class="btn ghost" id="i-stop" aria-label="Abandonner">✕<span class="r-long"> Abandonner</span></button></div><p class="small muted">${nomG(S.g)} · étape ${S.etape + 1} sur ${l.length}</p>${corps}</div>`; document.getElementById('home').onclick = () => { sauveG(); renderMains(); }; document.getElementById('i-stop').onclick = () => confirmModal('Abandonner ce geste ? Il ne sera pas noté.', 'Abandonner', () => { mainsS = null; sauveG(); renderMains(); }); };
const ficheG = S => `<div class="card"><b>${esc(MAINS_CAS[S.cas].n)}</b><p>${esc(MAINS_CAS[S.cas].s)}</p></div>`;
function suiteG() { const S = mainsS, E = Mains.etape(S); S.vu[E] = true; if (S.mode === 'entrainement') { sauveG(); return joueG(); } avanceG(); }
function avanceG() { const S = mainsS; if (S.etape >= Mains.etapes(S.g).length - 1) return cloreG(); S.etape++; sauveG(); joueG(); }
function corrigeG(E) { const l = Mains.note(mainsS).N[E], dern = mainsS.etape === Mains.etapes(mainsS.g).length - 1; cadreG(Mains.TITRES[E], `${l.map(ligneG).join('')}<div class="actions-row"><button class="btn primary big" id="a-ok">${dern ? 'Voir le bilan' : 'Continuer'}</button></div>`, false); document.getElementById('a-ok').onclick = avanceG; window.scrollTo(0, 0); }

// ── Écrire : avant le geste, et l'imprévu ──
function texteG(E) {
  const S = mainsS, c = MAINS_CAS[S.cas]; cadreG(Mains.TITRES[E], `${E === 'av' ? ficheG(S) : `<div class="card"><p>${esc(c.al[0])}</p></div>`}<div class="card"><label><b>${E === 'av' ? esc(MAINS_GESTES[S.g].q) : 'Que se passe-t-il, et que fais-tu ?'}</b><textarea id="i-pq" rows="4">${esc(S[E])}</textarea></label><p class="small" id="a-err" role="status"></p></div><div class="actions-row"><button class="btn primary big" id="a-ok">${E === 'av' ? 'C’est parti' : 'Répondre'}</button></div>`, false);
  const $i = document.getElementById('i-pq'); $i.oninput = () => { S[E] = $i.value; sauveG(); }; document.getElementById('a-ok').onclick = () => { if (!S[E].trim()) { document.getElementById('a-err').textContent = 'Écris au moins une chose que tu fais.'; return $i.focus(); } suiteG(); };
}
// ── Après : toucher les actions dans l'ordre ──
function apresG() {
  const S = mainsS, G = MAINS_GESTES[S.g], nom = i => (i >= 0 ? G.ap[i] : G.leurre[-1 - i][0]);
  cadreG('Après le geste', `<p class="muted">Touche ce que tu fais, dans l’ordre. Tout n’est pas à faire. Touche encore pour enlever.</p><div class="m-actions">${S.ordre.map(i => `<button class="btn" data-i="${i}" aria-pressed="false"><b class="m-n"></b><span>${esc(nom(i))}</span></button>`).join('')}</div>${G.jours ? `<div class="card"><label><b>Dans combien de jours fais-tu retirer les fils ?</b><input type="text" inputmode="numeric" id="g-j" autocomplete="off" value="${esc(S.jours)}"></label></div>` : ''}<p class="small" id="a-err" role="status"></p><div class="actions-row"><button class="btn primary big" id="a-ok">C’est tout</button></div>`, false);
  const ui = () => $app.querySelectorAll('[data-i]').forEach(b => { const k = S.apres.indexOf(+b.dataset.i); b.setAttribute('aria-pressed', k >= 0); b.querySelector('.m-n').textContent = k >= 0 ? k + 1 : ''; });
  $app.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { const i = +b.dataset.i, k = S.apres.indexOf(i); if (k >= 0) S.apres.splice(k, 1); else S.apres.push(i); sauveG(); ui(); }); ui(); const $j = document.getElementById('g-j'); if ($j) $j.oninput = () => { S.jours = $j.value; sauveG(); };
  document.getElementById('a-ok').onclick = () => { const e = !S.apres.length ? 'Choisis au moins une action.' : $j && !$j.value.trim() ? 'Donne un nombre de jours.' : ''; if (e) { document.getElementById('a-err').textContent = e; return; } suiteG(); };
}

// ── Chercher l'endroit : bras, dos ou thorax ──
function lieuCorpsG() {
  const S = mainsS, p = Mains.P(S), aide = S.mode === 'entrainement', bras = S.g === 'vvp' || S.g === 'gds';
  cadreG(Mains.TITRES.lieu, `<div class="a-pose"><div id="a-corps" class="a-corps"></div><div class="a-boite"><p class="a-doigt" id="a-doigt" role="status">${S.g === 'massage' ? 'Touche le thorax pour chercher tes repères.' : 'Touche la peau : tes doigts palpent.'}</p>${S.g === 'vvp' ? '<button class="btn" id="g-gar"></button>' : ''}${S.g === 'plevre' ? '<b>Échographie, à l’endroit touché</b><canvas id="g-echo" class="m-echo" role="img"></canvas>' : ''}<div class="a-elec" id="a-vues"></div><button class="btn primary big" id="a-ok">${S.g === 'massage' ? 'Mes mains vont ici' : 'Je pique ici'}</button><p class="small" id="a-err" role="status"></p></div></div>${S.g === 'massage' ? '' : ficheG(S)}`);
  const $d = document.getElementById('a-doigt'), dis = q => (bras ? Corps.palpeBras(q.u, q.a, p, { garrot: S.garrot, artere: S.g === 'gds' }, aide) : S.g === 'pl' ? Corps.palpeDos(q.a, q.y, p, aide) : S.g === 'plevre' ? (Math.abs(q.a) > 125 && Math.abs(q.a) < 170 ? palpeCoteG(q, aide) : Thorax.palpe(q.a, q.y, aide)) : Thorax.palpe(q.a, q.y, aide));
  const echo = () => { const c = document.getElementById('g-echo'); if (c) dessineEcho(c, S.lieu, p); };
  const touche = q => { if (q.m) return; S.lieu = bras ? { u: Math.round(q.u * 1000) / 1000, a: Math.round(q.a * 10) / 10 } : { a: Math.round(q.a * 10) / 10, y: Math.round(q.y * 1000) / 1000 }; $d.textContent = dis(S.lieu); document.getElementById('a-err').textContent = ''; vueG.marque(S.lieu); echo(); sauveG(); };
  const box = document.getElementById('a-corps'), opt = { touche, aide, p, g: S.g, garrot: S.garrot }; vueG = (mainsEn3d() && window.Mains3D && (bras ? window.Mains3D.bras(box, opt) : window.Mains3D.corps(box, opt))) || schemaG(box, opt);
  if (vueG.vues) { document.getElementById('a-vues').innerHTML = vueG.vues.map(([v, t]) => `<button class="btn small" data-v="${v}">${t}</button>`).join(''); $app.querySelectorAll('[data-v]').forEach(b => b.onclick = () => vueG.vue(b.dataset.v)); }
  const $g = document.getElementById('g-gar'), ui = () => { if ($g) { $g.textContent = S.garrot ? '🪢 Enlever le garrot' : '🪢 Poser le garrot'; $g.setAttribute('aria-pressed', S.garrot); } }; ui(); if ($g) $g.onclick = () => { S.garrot = !S.garrot; ui(); vueG.garrot(S.garrot); $d.textContent = S.garrot ? 'Garrot posé : les veines se remplissent.' : 'Garrot enlevé.'; sauveG(); };
  if (S.lieu) { vueG.marque(S.lieu); $d.textContent = dis(S.lieu); } echo(); document.getElementById('a-ok').onclick = () => { if (!S.lieu) { document.getElementById('a-err').textContent = 'Touche d’abord un endroit.'; return; } if (Mains.etapes(S.g).includes('aig')) { const t = S.a && S.a.tot; S.a = null; Mains.pose(S); if (t) S.a.tot = t; } suiteG(); };
}
const palpeCoteG = (q, aide) => { let k = 0, d = 9; for (let i = 1; i <= 11; i++) { const e = Math.abs(q.y - Thorax.cote(i, Math.abs(q.a))); if (e < d) { d = e; k = i; } } return d > 0.03 ? 'Le flanc : c’est mou, sans côtes.' : d < 0.0095 ? `C’est dur : une côte.${aide ? ` La ${k}ᵉ.` : ''}` : 'C’est mou : un creux entre deux côtes.'; };
// Image d'échographie : la sonde dans le sens de la hauteur, la peau en haut, la tête à gauche
function dessineEcho(cv, q, p) {
  const w = 320, h = 220, g = cv.getContext('2d'); cv.width = w * 2; cv.height = h * 2; g.scale(2, 2); g.fillStyle = '#050708'; g.fillRect(0, 0, w, h); cv.setAttribute('aria-label', q ? 'Image d’échographie à l’endroit touché' : 'Échographe en attente'); if (!q) { g.fillStyle = '#8fa3a8'; g.font = '14px system-ui'; g.textAlign = 'center'; g.fillText('Pose la sonde sur le thorax', w / 2, h / 2); return; }
  const E = 1.9, r = Mains.cotes({ lieu: q }); let s = 7; const al = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let x = 0; x < w; x += 2) { const mm = q.y * 1000 + (w / 2 - x) / w * 90, T = Corps.liquide(q.a, mm / 1000, p), bon = Math.sign(q.a) === p.cote, sous = bon ? mm / 1000 <= p.dia : mm < 0, os = r.some(k => Math.abs(mm - k) < 7);
    for (let y = 0; y < h; y += 2) { const z = y / E; let v = z < p.W ? 70 + 50 * Math.sin(z * 1.4 + x * 0.02) : z < p.W + 1.4 ? 210 : sous ? 105 : T > 1 && z < p.W + T ? 8 : Math.abs(z - p.W - T) < 1.6 ? 235 : 60 * Math.exp(-(z - p.W - T) / 40) * (1 + Math.sin((z - p.W - T) * 0.5)); if (os && z > p.W - 13) v = z < p.W - 10.5 ? 245 : 6; v *= 0.65 + 0.6 * al(); g.fillStyle = `rgb(${v | 0},${v | 0},${Math.min(255, v * 1.05) | 0})`; g.fillRect(x, y, 2, 2); } }
  g.fillStyle = '#dfe9ea'; g.font = '12px system-ui'; g.fillText('Tête', 6, h - 8); g.textAlign = 'right'; g.fillText('Pieds', w - 6, h - 8);
}
// Sans la 3D : la peau déroulée
function schemaG(box, o) {
  const bras = o.g === 'vvp' || o.g === 'gds', dos = o.g === 'pl' || o.g === 'plevre'; box.classList.add('plat'); let svg, X, Y, inv, plus = '';
  if (bras) { X = u => 60 + u * 290; Y = a => 110 + a * 0.95; inv = (x, y) => ({ u: (x - 60) / 290, a: (y - 110) / 0.95 }); const v = o.g === 'vvp' ? Corps.VEINES.map(v => { let d = ''; for (let i = 0; i <= 24; i++) { const u = v.u0 + (v.u1 - v.u0) * i / 24; d += `${d ? 'L' : 'M'}${X(u).toFixed(1)} ${Y(v.a(u)).toFixed(1)}`; } return `<path d="${d}" class="veine" style="opacity:${o.p.vis * (o.garrot ? 0.8 : 0.35)}" data-o="${o.p.vis}"/>`; }).join('') : ''; svg = `<path d="M56 40Q18 58 6 92V128Q18 162 56 180H398V40Z" class="peau"/>${v}<path d="M350 44V176" class="rep"/><rect x="374" y="32" width="14" height="156" rx="5" class="gar" ${o.garrot ? '' : 'hidden'}/><text x="30" y="114">main</text><text x="318" y="56">pli du coude</text><text x="200" y="174">côté du pouce</text>`; }
  else if (dos) { const L = a => (a > 0 ? 180 - a : -180 - a); const bas = o.g === 'pl', kx = bas ? 3.2 : 2, ky = bas ? 850 : 500, h0 = bas ? 0.08 : 0.3; X = a => 200 - L(a) * kx; Y = y => 20 + (h0 - y) * ky; inv = (x, y) => { const l = (200 - x) / kx; return { a: l >= 0 ? 180 - l : -180 - l, y: h0 - (y - 20) / ky }; }; const c = (bas ? [9, 10, 11] : [3, 4, 5, 6, 7, 8, 9, 10]).map(i => [-1, 1].map(s => { let d = ''; for (let l = 12; l <= (bas ? 56 : 84); l += 4) d += `${d ? 'L' : 'M'}${200 + s * l * kx} ${Y(Thorax.cote(i, 180 - l)).toFixed(1)}`; return `<path d="${d}" class="cote"/>`; }).join('')).join(''); svg = `<rect x="16" y="14" width="368" height="292" rx="18" class="peau"/>${o.g === 'plevre' || o.aide ? c : ''}${Corps.EPI.map(([n, y]) => `<circle cx="200" cy="${Y(y)}" r="${(o.p.flou ? 3 : 5) * (bas ? 1.5 : 1)}" class="os"/>${o.aide && o.g === 'pl' ? `<text x="222" y="${Y(y) + 4}">${n}</text>` : ''}`).join('')}<path d="M110 ${Y(Corps.CRETE)}Q70 ${Y(Corps.CRETE) - 6} 40 ${Y(Corps.CRETE) + 20}M290 ${Y(Corps.CRETE)}Q330 ${Y(Corps.CRETE) - 6} 360 ${Y(Corps.CRETE) + 20}" class="clav"/><text x="40" y="34">gauche</text><text x="360" y="34">droite</text>`; plus = '<p class="small muted">Vu de dos. Le milieu est la colonne.</p>'; }
  else { X = a => 200 + a * 2.4; Y = y => 20 + (0.38 - y) * 640; inv = (x, y) => ({ a: (x - 200) / 2.4, y: 0.38 - (y - 20) / 640 }); const c = [2, 3, 4, 5, 6, 7].map(i => [-1, 1].map(s => { let d = ''; for (let a = 8; a <= 70; a += 5) d += `${d ? 'L' : 'M'}${X(s * a)} ${Y(Thorax.cote(i, a)).toFixed(1)}`; return `<path d="${d}" class="cote"/>`; }).join('')).join(''); svg = `<rect x="16" y="14" width="368" height="292" rx="18" class="peau"/>${c}<rect x="${X(-6)}" y="${Y(0.32)}" width="${X(6) - X(-6)}" height="${Y(0.09) - Y(0.32)}" rx="6" class="os"/>`; }
  box.innerHTML = `<svg viewBox="0 0 400 ${bras ? 210 : 320}" role="img" aria-label="Schéma à toucher">${svg}<g id="g-mq"></g></svg>${plus}`; const s = box.querySelector('svg'); s.onclick = ev => { const r = s.getBoundingClientRect(); o.touche(inv((ev.clientX - r.left) / r.width * 400, (ev.clientY - r.top) / r.height * (bras ? 210 : 320))); };
  return { marque(q) { const x = bras ? X(q.u) : X(q.a), y = bras ? Y(q.a) : Y(q.y); box.querySelector('#g-mq').innerHTML = `<circle cx="${x}" cy="${y}" r="7" fill="none" stroke="#1456b8" stroke-width="2"/><circle cx="${x}" cy="${y}" r="1.6" fill="#1456b8"/>`; }, garrot(v) { const r = box.querySelector('.gar'); if (v) r.removeAttribute('hidden'); else r.setAttribute('hidden', ''); box.querySelectorAll('.veine').forEach(q => { q.style.opacity = +q.dataset.o * (v ? 0.8 : 0.35); }); }, dispose() {} };
}

// ── L'aiguille ──
function aigG() {
  const S = mainsS, a0 = S.a || (Mains.pose(S), S.a), g = S.g, voir = S.mode === 'entrainement', but = { vvp: [['baisser', 'Baisser l’aiguille et avancer un peu'], ['glisser', 'Glisser le cathéter']], gds: [['attendre', 'Ne plus bouger, laisser remplir']], pl: [['mandrin', 'Retirer le mandrin et regarder']], plevre: [['recueillir', 'Recueillir le liquide']] }[g];
  const curs = (id, t, min, max, v, u) => `<label class="m-cur"><span>${t} <b data-v="${id}">${v}${u}</b></span><input type="range" data-r="${id}" min="${min}" max="${max}" step="1" value="${v}"></label>`;
  cadreG(Mains.TITRES.aig, `<canvas id="g-coupe" class="m-coupe" role="img" aria-label="${voir ? 'Vue en coupe de l’aiguille sous la peau' : 'L’aiguille sur la peau'}"></canvas><p class="a-doigt" id="a-doigt" aria-live="polite"></p>
    <div class="card m-regl">${g === 'plevre' ? curs('e', 'Monter ou descendre le point d’entrée', -20, 20, a0.e, ' mm') : curs('ang', g === 'pl' ? 'Inclinaison vers la tête' : 'Inclinaison sur la peau', g === 'pl' ? -25 : 5, g === 'pl' ? 35 : 85, a0.ang, '°')}${curs('L', 'Enfoncer', 0, Mains.MAXL[g], Math.round(a0.L), ' mm')}
    <div class="a-elec"><button class="btn small" data-p="-1">− 1 mm</button><button class="btn small" data-p="1">+ 1 mm</button>${g === 'vvp' ? '<button class="btn small" data-b="trac">Tendre la peau</button>' : ''}${g === 'plevre' ? '<button class="btn small" data-b="asp">Aspirer en avançant</button>' : ''}</div></div>
    <div class="actions-row">${but.map(([k, t]) => `<button class="btn" data-k="${k}">${t}</button>`).join('')}<button class="btn" data-k="retirer">Retirer l’aiguille</button><button class="btn" id="g-lieu">Changer d’endroit</button><button class="btn" data-k="collegue" hidden>Passer la main à un collègue</button><button class="btn primary big" id="a-ok" hidden>Continuer</button></div>`);
  const cv = document.getElementById('g-coupe'), $m = document.getElementById('a-doigt');
  const ui = () => { const a = S.a, u = { ang: '°', L: ' mm', e: ' mm' }; $m.textContent = a.msg; $app.querySelectorAll('[data-r]').forEach(r => { const k = r.dataset.r; r.value = Math.round(a[k]); r.disabled = a.ok; $app.querySelector(`[data-v="${k}"]`).textContent = Math.round(a[k]) + u[k]; }); $app.querySelectorAll('[data-b]').forEach(b => b.setAttribute('aria-pressed', !!a[b.dataset.b])); $app.querySelectorAll('[data-k],[data-p],[data-b],#g-lieu').forEach(b => { b.hidden = a.ok || (b.dataset.k === 'collegue' && S.essais < 2) || (b.dataset.k === 'baisser' && a.baisse); }); document.getElementById('a-ok').hidden = !a.ok; dessineCoupe(cv, S, voir); };
  $app.querySelectorAll('[data-r]').forEach(r => r.oninput = () => { Mains.regle(S, r.dataset.r, +r.value); ui(); }); $app.querySelectorAll('[data-r]').forEach(r => r.onchange = sauveG);
  $app.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { Mains.regle(S, 'L', S.a.L + +b.dataset.p); ui(); sauveG(); }); $app.querySelectorAll('[data-b]').forEach(b => b.onclick = () => { Mains.regle(S, b.dataset.b, !S.a[b.dataset.b]); ui(); sauveG(); }); $app.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { Mains.agit(S, b.dataset.k); ui(); sauveG(); });
  document.getElementById('g-lieu').onclick = () => { if (S.a.L > 2) S.essais++; S.etape--; S.vu.lieu = false; sauveG(); joueG(); }; document.getElementById('a-ok').onclick = suiteG; ui();
}
function dessineCoupe(cv, S, voir) {
  const w = cv.clientWidth || 640, h = cv.clientHeight || 300, dpr = Math.min(devicePixelRatio || 1, 2), a = S.a, p = Mains.P(S), g = cv.getContext('2d'); cv.width = w * dpr; cv.height = h * dpr; g.scale(dpr, dpr); const z = Mains.zone(S), R = (x, y, l, k, c) => { g.fillStyle = c; g.fillRect(x, y, l, k); }, txt = (t, x, y, c = '#4a2318') => { g.fillStyle = c; g.font = '600 12px system-ui, sans-serif'; g.fillText(t, x, y); };
  R(0, 0, w, h, '#dfeaea'); const bras = S.g === 'vvp' || S.g === 'gds', plein = !voir; let ox, oy, dx, dy, E; // entrée, direction, échelle
  if (bras) {
    E = Math.min(w / 58, h / 27); oy = 13 * E; ox = w * 0.38; const r = a.ang * Corps.rad; dx = Math.cos(r); dy = Math.sin(r); R(0, oy, w, h, '#f0c2a6');
    if (!plein) { R(0, oy, w, 1.2 * E, '#e09a7a'); const dans = a.lat <= p.r + 1.5; if (dans) { R(0, oy + (p.prof - p.r) * E, w, 2 * p.r * E, S.g === 'vvp' ? '#5d86c9' : '#d0453d'); txt(S.g === 'vvp' ? (p.roule && !a.trac ? 'Veine, qui roule' : 'Veine') : 'Artère', 10, oy + (p.prof + 0.3) * E, '#fff'); } else txt(S.g === 'vvp' ? 'Pas de veine dans cet axe' : 'Pas d’artère dans cet axe', 10, oy + 6 * E); if (a.tot.traverse) { g.fillStyle = 'rgba(110, 20, 60, .35)'; g.beginPath(); g.ellipse(ox + p.prof * 1.6 * E, oy + (p.prof + p.r + 1) * E, 6 * E, 2.4 * E, 0, 0, 7); g.fill(); } }
    else { g.fillStyle = '#e7b296'; g.beginPath(); g.ellipse(ox, oy + 0.6 * E, 3 * E, 0.6 * E, 0, 0, 7); g.fill(); if (a.tot.traverse && S.g === 'vvp') { g.fillStyle = 'rgba(90, 40, 110, .28)'; g.beginPath(); g.ellipse(ox + 5 * E, oy + 1.4 * E, 7 * E, 1.8 * E, 0, 0, 7); g.fill(); } }
  } else if (S.g === 'pl') {
    E = Math.min(w / 125, h / 92); ox = 32 * E; oy = h * 0.52; const r = a.ang * Corps.rad; dx = Math.cos(r); dy = -Math.sin(r); R(ox, 0, w, h, '#f0c2a6'); // la peau à gauche, la tête en haut
    if (!plein) { const Y = (x, zz) => oy - (x - S.lieu.y * 1000 + 0.18 * zz) * E, D = p.d; R(ox, 0, 1.5 * E, h, '#e09a7a'); R(ox + (D - 14) * E, 0, 10 * E, h, '#eadfae'); R(ox + (D - 4) * E, 0, 4 * E, h, '#e3b93a'); R(ox + D * E, 0, 11 * E, h, '#a9d8ea'); R(ox + (D + 11) * E, 0, 3 * E, h, '#b05a74'); R(ox + (D + 14) * E, 0, w, h, '#efe3cf'); g.strokeStyle = '#b89a6e'; const b = 17 - p.w; for (const [n, y] of Corps.EPI) { const c = y * 1000; g.fillStyle = '#fbf3e2'; g.beginPath(); g.moveTo(ox + (D - 40) * E, Y(c + 9, D - 40)); g.lineTo(ox + (D - 14) * E, Y(c + 9, D - 14)); g.lineTo(ox + (D - 14) * E, Y(c + b, D - 14)); g.lineTo(ox + (D - 4) * E, Y(c + b, D - 4)); g.lineTo(ox + (D - 4) * E, Y(c - b, D - 4)); g.lineTo(ox + (D - 14) * E, Y(c - b, D - 14)); g.lineTo(ox + (D - 14) * E, Y(c - 9, D - 14)); g.lineTo(ox + (D - 40) * E, Y(c - 9, D - 40)); g.closePath(); g.fill(); g.stroke(); txt(n, ox + (D - 34) * E, Y(c, D - 30) + 4); } txt('Liquide', ox + D * E + 2, 16, '#0f4a66'); }
    txt('Tête', 8, 18, '#33474b'); txt('Pieds', 8, h - 10, '#33474b');
  } else {
    E = Math.min(w / 120, h / 92); ox = 32 * E; oy = h * 0.5 - a.e * E; dx = 1; dy = 0; R(ox, 0, w, h, '#f0c2a6');
    if (!plein) { const Y = x => h * 0.5 - (x - S.lieu.y * 1000) * E, W = p.W; R(ox, 0, 1.5 * E, h, '#e09a7a'); for (let y = 0; y < h; y += 2) { const x = S.lieu.y * 1000 + (h * 0.5 - y) / E, T = Corps.liquide(S.lieu.a, x / 1000, p); R(ox + W * E, y, w, 2, Math.sign(S.lieu.a) === p.cote && x / 1000 <= p.dia ? '#a4604e' : '#efb9bd'); if (T > 0) R(ox + W * E, y, T * E, 2, '#e8cf6a'); } R(ox + (W - 0.8) * E, 0, 1.2 * E, h, '#8a4a3a'); if (Corps.liquide(S.lieu.a, S.lieu.y, p) > 5) txt('Liquide', ox + W * E + 6, h * 0.5 + 30, '#5c4a08'); txt('Poumon', ox + (W + p.T) * E + 14, 18, '#7a2f38'); for (const k of Mains.cotes(S)) { g.fillStyle = '#fbf3e2'; g.strokeStyle = '#b89a6e'; g.beginPath(); g.ellipse(ox + (W - 9) * E, Y(k), 5 * E, 7 * E, 0, 0, 7); g.fill(); g.stroke(); ['#5d86c9', '#d0453d', '#e3c93a'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(ox + (W - 11.5 + i * 2.6) * E, Y(k - 8.6), 1.15 * E, 0, 7); g.fill(); }); } }
    txt('Tête', 8, 18, '#33474b'); txt('Pieds', 8, h - 10, '#33474b');
  }
  const L = a.L * E, long = bras ? 26 * E : 100 * E, nez = Math.max(0, long - L), li = (x0, y0, x1, y1, l, c) => { g.strokeStyle = c; g.lineWidth = l; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }, vis = bras ? Math.min(nez, 15 * E) : Math.min(nez, 13 * E), sg = z === 'vaisseau' || (a.ok && !a.passe);
  if (!plein && L > 0) li(ox, oy, ox + dx * L, oy + dy * L, bras ? 3 : 2.5, '#59656a'); li(ox - dx * vis, oy - dy * vis, ox, oy, bras ? 3 : 2.5, '#7d8a8f'); const hx = ox - dx * vis, hy = oy - dy * vis, c = S.g === 'vvp' ? (sg ? '#a3202b' : '#e8eef0') : S.g === 'gds' ? (sg ? '#b5202b' : '#f3f6f7') : S.g === 'pl' ? (a.ok ? '#bfe4f2' : '#f3f6f7') : z === 'liquide' && a.asp ? '#ecd36c' : a.tot.pedicule && z === 'pedicule' ? '#a3202b' : '#f3f6f7', le = bras ? 8 * E : S.g === 'plevre' ? 14 * E : 6 * E; li(hx, hy, hx - dx * le, hy - dy * le, bras ? 3 * E : 5 * E, '#6b7a80'); li(hx, hy, hx - dx * le, hy - dy * le, bras ? 2.5 * E : 4.2 * E, c); if (S.g === 'vvp') { li(hx + dx * 1.4 * E, hy + dy * 1.4 * E, hx, hy, 2 * E, '#e06a9a'); li(hx - dx * 1.2 * E - dy * 2.2 * E, hy - dy * 1.2 * E + dx * 2.2 * E, hx - dx * 1.2 * E + dy * 2.2 * E, hy - dy * 1.2 * E - dx * 2.2 * E, 1 * E, '#e06a9a'); };
}

// ── La suture ──
function coudG() {
  const S = mainsS, voir = S.mode === 'entrainement', p = Mains.P(S);
  cadreG(Mains.TITRES.coud, `${ficheG(S)}<p class="muted">Touche la peau d’un côté de la plaie pour entrer, puis de l’autre pour ressortir. Ensuite, serre. Commence où tu veux.</p><div class="a-pose"><div><canvas id="g-peau" class="m-peau" role="img" aria-label="La plaie, vue de dessus"></canvas></div><div class="a-boite"><p class="a-doigt" id="a-doigt" role="status">La plaie est propre et endormie.</p><label class="m-cur"><span>Serrer le dernier point</span><input type="range" id="g-t" min="0" max="10" step="1" value="0"></label><button class="btn" id="g-coupe">✂️ Couper le dernier point</button><button class="btn primary big" id="a-ok">J’ai fini de coudre</button><p class="small" id="a-err" role="status"></p></div></div>`);
  const cv = document.getElementById('g-peau'), $d = document.getElementById('a-doigt'), $t = document.getElementById('g-t'), M = 12, vx = p.L + 2 * M, vy = 36; let E = 8;
  const des = () => {
    const w = cv.clientWidth, dpr = Math.min(devicePixelRatio || 1, 2); E = w / vx; const h = vy * E; cv.style.height = h + 'px'; cv.width = w * dpr; cv.height = h * dpr; const g = cv.getContext('2d'); g.scale(dpr, dpr); g.fillStyle = p.peau; g.fillRect(0, 0, w, h); const X = x => (x + M) * E, Y = y => (y + vy / 2) * E, serre = l => S.pts.filter(q => q.t > 6).forEach(q => { g.fillStyle = `rgba(255, 250, 244, ${0.12 * (q.t - 6) + 0.12})`; g.beginPath(); g.ellipse(X((q.x1 + q.x2) / 2), Y(0), 3.2 * E, (Math.abs(q.y1) + Math.abs(q.y2)) / 2 * 0.9 * E, 0, 0, 7); g.fill(); });
    g.strokeStyle = 'rgba(80, 40, 25, .13)'; g.lineWidth = 1; for (let i = 0; i < 26; i++) { g.beginPath(); const y = (i + 0.5) * h / 26; g.moveTo(0, y); for (let x = 0; x <= w; x += 14) g.lineTo(x, y + Math.sin(x * 0.021 + i * 1.9) * 2.4); g.stroke(); }
    g.fillStyle = 'rgba(200, 60, 45, .22)'; g.beginPath(); g.ellipse(X(p.L / 2), Y(0), (p.L / 2 + 3) * E, 6 * E, 0, 0, 7); g.fill(); serre();
    g.beginPath(); g.moveTo(X(0), Y(0)); for (let x = 0; x <= p.L; x += 0.5) g.lineTo(X(x), Y(-Mains.ouvert(S, x) / 2 - 0.12)); for (let x = p.L; x >= 0; x -= 0.5) g.lineTo(X(x), Y(Mains.ouvert(S, x) / 2 + 0.12)); g.closePath(); g.fillStyle = '#8e1f1f'; g.fill(); g.strokeStyle = '#5f1414'; g.lineWidth = 1.2; g.stroke();
    if (voir) { g.fillStyle = 'rgba(255, 255, 255, .85)'; g.fillRect(0, h - 19, w, 19); g.fillStyle = '#1456b8'; g.font = '11px system-ui'; for (let x = 0; x <= p.L; x += 5) { g.fillRect(X(x), h - (x % 10 ? 6 : 11), 1.5, 11); if (x % 10 === 0) g.fillText(x + ' mm', X(x) + 3, h - 6); } g.setLineDash([4, 5]); g.strokeStyle = 'rgba(255, 255, 255, .7)'; for (const b of p.bord) for (const s of [-1, 1]) { g.beginPath(); g.moveTo(X(0), Y(s * b)); g.lineTo(X(p.L), Y(s * b)); g.stroke(); } g.setLineDash([]); }
    const trou = (x, y) => { g.fillStyle = '#4a1818'; g.beginPath(); g.arc(X(x), Y(y), Math.max(2, 0.45 * E), 0, 7); g.fill(); }; for (const q of S.pts) { trou(q.x1, q.y1); trou(q.x2, q.y2); g.strokeStyle = '#1d2f6f'; g.lineWidth = Math.max(1.6, 0.42 * E); g.beginPath(); g.moveTo(X(q.x1), Y(q.y1)); if (q.t < 3) g.quadraticCurveTo(X((q.x1 + q.x2) / 2 + 2.4 - q.t * 0.7), Y((q.y1 + q.y2) / 2), X(q.x2), Y(q.y2)); else g.lineTo(X(q.x2), Y(q.y2)); g.stroke(); if (q.t >= 3) { g.fillStyle = '#1d2f6f'; g.beginPath(); g.arc(X(q.x1), Y(q.y1 * 0.8), 0.7 * E, 0, 7); g.fill(); g.beginPath(); g.moveTo(X(q.x1), Y(q.y1 * 0.8)); g.lineTo(X(q.x1 + 2), Y(q.y1 * 1.15)); g.moveTo(X(q.x1), Y(q.y1 * 0.8)); g.lineTo(X(q.x1 - 1.6), Y(q.y1 * 1.2)); g.stroke(); } } if (S.cur) trou(...S.cur);
  };
  const ui = () => { const d = S.pts[S.pts.length - 1]; $t.disabled = !d || !!S.cur; $t.value = d ? d.t : 0; document.getElementById('g-coupe').textContent = S.cur ? '↩️ Ressortir l’aiguille' : '✂️ Couper le dernier point'; des(); };
  cv.onclick = ev => { const r = cv.getBoundingClientRect(), m = Mains.pique(S, (ev.clientX - r.left) / E - M, (ev.clientY - r.top) / E - vy / 2); $d.textContent = m || 'Le fil est passé. Serre-le.'; document.getElementById('a-err').textContent = ''; ui(); sauveG(); };
  $t.oninput = () => { const d = S.pts[S.pts.length - 1]; if (!d) return; d.t = +$t.value; $d.textContent = d.t < 3 ? 'Le fil est encore lâche.' : d.t < 4 ? 'Les bords se rapprochent.' : d.t <= 6 ? 'Les bords se touchent.' : 'La peau blanchit autour du fil.'; des(); }; $t.onchange = sauveG;
  document.getElementById('g-coupe').onclick = () => { if (S.cur) S.cur = null; else if (S.pts.length) S.pts.pop(); $d.textContent = 'C’est enlevé.'; ui(); sauveG(); }; document.getElementById('a-ok').onclick = () => { if (!S.pts.length || S.cur) { document.getElementById('a-err').textContent = S.cur ? 'L’aiguille est encore dans la peau.' : 'Aucun point n’est posé.'; return; } suiteG(); }; ui();
}

// ── Le massage ──
function masseG() {
  const S = mainsS, p = Mains.P(S), voir = S.mode === 'entrainement'; let M = Mains.serie();
  cadreG(Mains.TITRES.masse, `<div class="a-pose"><div id="a-corps" class="a-corps m-torse"></div><div class="a-boite"><p class="a-doigt" id="a-doigt" role="status">Trois cycles de trente compressions et deux insufflations.</p><div class="m-compte"><b id="g-n">0</b><span id="g-c">cycle 1 sur 3</span></div>${voir ? '<div class="m-jauge" aria-hidden="true"><i id="g-j"></i><em></em></div><p class="small" id="g-r">0 par minute</p>' : ''}
    <button class="btn primary m-gros" id="g-comp">Comprimer<small>Maintenir enfonce, lâcher relâche. Barre d’espace</small></button><button class="btn m-gros" id="g-ins">Insuffler<small>Maintenir le temps de l’insufflation. Touche I</small></button><button class="btn" id="g-re">Reprendre depuis le début</button><button class="btn primary big" id="a-ok" hidden>Continuer</button></div></div>`);
  const box = document.getElementById('a-corps'); vueG = (mainsEn3d() && window.Mains3D && window.Mains3D.corps(box, { g: 'massage', touche() {}, p, mains: S.lieu })) || torsePlat(box);
  const $n = document.getElementById('g-n'), $c = document.getElementById('g-c'), $j = document.getElementById('g-j'), $r = document.getElementById('g-r'), $d = document.getElementById('a-doigt'), appui = v => { if (v && !M.n && !M.cyc) $d.textContent = 'Bras tendus. Compte.'; temps(); Mains.presse(M, v); }, souf = v => { temps(); Mains.insuffle(M, v); };
  // Le temps avance aussi à chaque appui : la mesure reste juste même si l'image saccade
  let av = performance.now(); const temps = () => { const t = performance.now(); let dt = Math.min(0.5, (t - av) / 1000); av = t; if (document.hidden || !$modal.hidden || !M.comp.length || M.fini) return; for (; dt > 0; dt -= 0.005) Mains.pasM(M, Math.min(dt, 0.005), p.v); };
  const tient = (el, f) => { el.onpointerdown = e => { e.preventDefault(); el.setPointerCapture(e.pointerId); f(true); }; el.onpointerup = el.onpointercancel = () => f(false); el.oncontextmenu = e => e.preventDefault(); }; tient(document.getElementById('g-comp'), appui); tient(document.getElementById('g-ins'), souf);
  toucheG = e => { if (!$modal.hidden || e.target.tagName === 'TEXTAREA') return; const v = e.type === 'keydown'; if (e.repeat) { if (e.code === 'Space') e.preventDefault(); return; } if (e.code === 'Space') { e.preventDefault(); appui(v); } else if (e.code === 'KeyI') souf(v); }; addEventListener('keydown', toucheG); addEventListener('keyup', toucheG); const perdu = () => { appui(false); souf(false); }; addEventListener('blur', perdu, { once: true });
  let dn = ''; const tour = () => {
    if (!document.getElementById('g-comp')) return finG(); boucleG = requestAnimationFrame(tour); temps(); vueG.enfonce(M.d, M.insu ? Math.min(1, M.souffle) : 0);
    const n = String(M.ins.length ? `${M.n} + ${M.ins.length}` : M.n); if (n !== dn) { dn = n; $n.textContent = n; $c.textContent = M.fini ? 'terminé' : `cycle ${M.cyc + 1} sur 3`; if (M.n === 30 && !M.ins.length) $d.textContent = 'Trente. Deux insufflations.'; if (M.ins.length === 2 && !M.fini) $d.textContent = 'Reprends le massage.'; if (M.ins.length === 0 && M.n === 1) $d.textContent = 'Compte.'; } if ($j) { $j.style.height = Math.min(100, M.d / 78 * 100) + '%'; const c = Mains.cadence(M); $r.textContent = `${c} par minute${c && !M.fini ? (c < 98 ? ' : plus vite' : c > 122 ? ' : moins vite' : ' : bon rythme') : ''}`; }
    if (M.fini && !S.serie) { S.serie = M; $d.textContent = 'Le défibrillateur arrive.'; document.getElementById('a-ok').hidden = false; document.getElementById('g-comp').disabled = document.getElementById('g-ins').disabled = true; sauveG(); }
  }; tour();
  document.getElementById('g-re').onclick = () => { S.serie = null; M = Mains.serie(); dn = ''; document.getElementById('a-ok').hidden = true; document.getElementById('g-comp').disabled = document.getElementById('g-ins').disabled = false; $d.textContent = 'On recommence.'; }; document.getElementById('a-ok').onclick = suiteG; if (S.serie && S.serie.fini) { M = S.serie; document.getElementById('a-ok').hidden = false; } else S.serie = null;
}
function torsePlat(box) { box.innerHTML = '<canvas class="m-plat" role="img" aria-label="Thorax vu de profil"></canvas>'; const cv = box.firstChild; return { enfonce(d, s) { const w = cv.clientWidth, h = cv.clientHeight, g = cv.getContext('2d'), k = Math.min(devicePixelRatio || 1, 2); cv.width = w * k; cv.height = h * k; g.scale(k, k); g.fillStyle = '#dfeaea'; g.fillRect(0, 0, w, h); const y = h * 0.5 - s * 16, e = d * 1.1; g.fillStyle = '#d9b598'; g.beginPath(); g.moveTo(0, h * 0.62); g.quadraticCurveTo(w * 0.2, y - 20, w * 0.4, y); g.quadraticCurveTo(w * 0.5, y + e * 1.6, w * 0.6, y); g.quadraticCurveTo(w * 0.8, y - 16, w, h * 0.6); g.lineTo(w, h * 0.86); g.lineTo(0, h * 0.86); g.fill(); g.fillStyle = '#e6c9b0'; g.fillRect(w * 0.455, y + e * 0.8 - 26, w * 0.09, 26); g.fillRect(w * 0.47, 0, w * 0.06, Math.max(0, y + e * 0.8 - 24)); }, dispose() {} }; }

// ── Bilan ──
function cloreG() {
  const S = mainsS; finG(); if (!S.clos) { S.clos = true; const s = Mains.note(S), k = Mains.idScore(S), a = progress[k] || { best: 0, attempts: 0 }; progress[k] = { best: Math.max(a.best, s.total), attempts: a.attempts + 1, last: s.total, date: Date.now() }; store.set('progress', progress); sauveG(); if (Cloud.loggedIn) Cloud.saveResult(k, progress[k], null).catch(e => toast('Note gardée sur l’appareil mais pas envoyée en ligne (' + e.message + ').')); } renderBilanG();
}
function renderBilanG() {
  stopStation(); finG(); closeModal(); const S = mainsS, b = Mains.note(S), k = Mains.idScore(S), avant = { ...progress }, so = SOURCES_MAINS[S.g]; if (S.avantP) avant[k] = S.avantP; else delete avant[k];
  $app.innerHTML = `<div class="debrief garde bloc"><button class="btn ghost" id="home">← Atelier</button>
    <div class="card"><div class="score-hero"><div class="score-ring" style="--p:${Math.round(b.total * 5)};--sc:${b.total >= 14 ? 'var(--green)' : b.total >= 10 ? 'var(--amber)' : 'var(--red)'}"><div><b>${b.total.toFixed(1)}</b><span>/ 20</span></div></div><div><div class="small muted">${nomG(S.g)} · ${Mains.MODES[S.mode][1]} · ${esc(MAINS_CAS[S.cas].n)}</div><div class="verdict">${b.total >= 16 ? 'Des mains très sûres 👏' : b.total >= 12 ? 'Bon travail' : b.total >= 10 ? 'La moyenne, à consolider' : 'À refaire'}</div></div></div></div>
    ${carteGains(Carriere.etat(avant, S.jours0 || []), maCarriere())}
    ${Object.entries(b.N).map(([E, l]) => { const t = l.reduce((s, x) => s + x.p * x.f, 0), m = l.reduce((s, x) => s + x.p, 0); return `<details class="card b-bil" ${t < m * 0.99 ? 'open' : ''}><summary><h3>${Mains.TITRES[E]} · ${t.toFixed(1).replace('.', ',')}/${String(m).replace('.', ',')}</h3></summary>${E === 'alea' ? `<p>${esc(MAINS_CAS[S.cas].al[0])}</p>` : E === 'av' ? `<p>${esc(MAINS_CAS[S.cas].s)}</p>` : ''}${l.map(ligneG).join('')}</details>`; }).join('')}
    <div class="card"><h3>À retenir</h3><ul>${MAINS_GESTES[S.g].ret.map(r => `<li>${esc(r)}</li>`).join('')}</ul></div>
    <div class="card small muted"><p>Écrit par une IA, sans relecture par un médecin : à vérifier avec tes cours et le protocole de ton service.</p><p>Pour vérifier : <a href="${so[1]}" target="_blank" rel="noopener">${esc(so[0])}</a></p></div>
    <div class="actions-row"><button class="btn primary big" id="i-re">🔁 Refaire, autre patient</button><button class="btn big" id="i-new">🧤 Retour à l’atelier</button><button class="btn big" id="home2">🏥 Retour à l'hôpital</button></div></div>`;
  const sortir = () => { mainsS = null; sauveG(); }, g = S.g; document.getElementById('home').onclick = document.getElementById('i-new').onclick = () => { sortir(); renderMains(); }; document.getElementById('i-re').onclick = () => { sortir(); lieuG(g); }; document.getElementById('home2').onclick = () => { sortir(); renderHome(); };
  const $vc = document.getElementById('voir-carriere'); if ($vc) $vc.onclick = () => { sortir(); renderCarriere(); }; window.scrollTo(0, 0);
}
