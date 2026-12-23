// Réanimation (patients, ordres et réglages : js/rea-cas.js ; service en 3D : js/rea3d.js) : quatre patients pendant vingt-quatre heures.
// L'heure avance avec les gestes, ou heure par heure quand tu le décides. Chaque réglage change le corps tout de suite, et parfois l'abîme plus tard. Les machines sont simplifiées.
const Rea = (() => {
  const MODES = { entrainement: ['🧭', 'Entraînement', 'Le Dr Solal te relance quand tu passes à côté de l’essentiel.'], reel: ['🎯', 'Réel', 'Personne ne te corrige. Tout est repris au bilan.'] };
  const CATS = { machines: ['🎛️', 'Régler les machines'], soins: ['💊', 'Traiter et demander'], temps: ['⏱️', 'Voir venir et réagir'], famille: ['🫂', 'Parler aux familles'], lits: ['🛏️', 'Gérer les lits et transmettre'] };
  const FIN = 1440, LIT = 360, LITMAX = 600, A = REA_ACTES, G = REA_REGL, REV = { sevr: () => true, intox: p => p.x.tox < 0.4 };
  const melange = l => { const a = l.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const cas = p => REA_CAS[p.k], nom = p => { const [t, , ...n] = cas(p).p.name.split(' '); return `${t} ${n.join(' ')}`; }, hh = t => { const m = Math.round(8 * 60 + t) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; }, heure = S => hh(S.t);
  const fr = (x, d = 0) => x.toFixed(d).replace('.', ','), borne = (x, a, b) => Math.max(a, Math.min(b, x));
  let H0 = 0; // heure du service en minutes, pour les patients dont on lit l'âge du séjour
  const t = p => ((p.fin != null ? p.fin : H0) - p.t0) / 60, faitA = (p, id) => (p.fois[id] || []), depuis = (p, id) => { const l = faitA(p, id); return l.length ? t(p) - l[l.length - 1] : -1; };
  const la = p => p.parti == null && p.mort == null, presents = S => S.lits.filter(la), ideal = p => { const c = cas(p).p; return (c.sex === 'F' ? 45.5 : 50) + 0.91 * (c.taille - 152.4); };
  const plateau = p => Math.round(p.m.pep + p.m.vt / (cas(p).v.comp || 32)), eveil = p => p.sedr < 0.3 && (p.air !== 'tube' || !!(REV[p.k] && REV[p.k](p)));

  // ── Le corps ──
  function calc(p) {
    const v = cas(p).v, x = p.x, m = p.m, q = k => x[k] || 0, fi = p.air === 'masque' ? Math.min(80, 21 + m.o2 * 4) : m.fio2, tube = p.air === 'tube', lutte = tube && p.sedr < 0.3 && !eveil(p) && p.k !== 'fdv';
    const o = p.v; o.spo2 = borne(v.sat[0] + fi * v.sat[1] + (tube ? m.pep : 0) * v.sat[2] + (p.air === 'vni' || p.air === 'hd' ? 5 : 0) + q('sat') - (lutte ? 4 : 0), 45, 100);
    o.pam = borne(v.pam + m.nor * 42 - (tube ? Math.max(0, m.pep - 8) * 1.6 : 0) + q('pam') - (p.dial ? Math.max(0, m.uf - 100) * 0.06 : 0) + (lutte ? 8 : 0) + (p.boost || 0), 28, 150); o.pas = o.pam * (v.kp || 1.42); o.pad = (3 * o.pam - o.pas) / 2;
    o.pco2 = borne(tube ? (v.co2 || 300) / Math.max(1.5, m.vt * m.fr / 1000) : (v.pco2 || 40) + q('pco2'), 18, 120); o.lact = Math.max(0.7, v.lact + q('lact') + Math.max(0, 58 - o.pam) * 0.05); o.k = Math.max(2.8, v.k + q('k')); o.creat = Math.max(50, v.creat + q('creat'));
    o.ph = borne(7.4 - (o.pco2 - (v.pref || 40)) * 0.006 - Math.max(0, o.lact - 2) * 0.02 - (o.creat > 300 ? 0.03 : 0) + (depuis(p, 'bic') >= 0 && depuis(p, 'bic') < 4 ? 0.06 : 0), 6.8, 7.6);
    o.fc = borne(v.fc + q('fc') + Math.max(0, 65 - o.pam) * 0.5 + Math.max(0, 88 - o.spo2) * 0.8 + (lutte ? 14 : 0), 34, 185); o.fr = tube ? m.fr : borne((v.fr || 16) + q('fr') + Math.max(0, 90 - o.spo2) * 0.5, 8, 45); o.temp = v.temp + q('temp'); o.diu = Math.max(0, (v.diu + q('diu')) * (o.pam < 58 ? 0.4 : 1)); o.gly = Math.max(5, (v.gly || 6.4) + q('gly')); return o;
  }

  function place(S, k, i) {
    const c = REA_CAS[k], p = { k, i, t0: S.t, fin: null, air: c.air, m: { fio2: 50, o2: 2, pep: 5, vt: 420, fr: 16, nor: 0, sed: 0, nica: 0, perf: 40, uf: 50, ...c.m }, x: { vol: k === 'choc' ? 1000 : 0, les: 0 }, v: {}, sedr: c.m.sed || 0, faits: {}, fois: {}, nb: {}, res: {}, file: [], log: [[3, c.dit]], evt: {}, al: {}, dan: 0, sec: 0, fautes: [], n: {}, nn: 0, relf: [], hist: [], fam: { etat: 'non', log: [], n: 0 } };
    H0 = S.t; c.evol(p, 0, S); calc(p); S.lits[i] = p; return p;
  }
  // Quatre patients sur huit : un qui pourra peut-être sortir, trois autres ; on évite ceux de la dernière garde
  function nouveau(mode, rec = []) {
    const K = Object.keys(REA_CAS), pr = l => melange(l).sort((a, b) => rec.includes(a) - rec.includes(b)), leger = pr(K.filter(k => REA_CAS[k].leger))[0], reste = pr(K.filter(k => !REA_CAS[k].leger)), pris = reste.slice(0, 3), S = { theme: 'garde', mode, t: 0, lits: [], news: [], r: [], lit: { etat: 'non' }, suiv: pr(reste.slice(3).filter(k => REA_CAS[k].lourd))[0] };
    melange([leger, ...pris]).forEach((k, i) => place(S, k, i)); return S;
  }
  const idScore = S => `rea~garde~${S.mode}`, estRea = id => id.startsWith('rea~'), xp = (id, p) => Math.round(p.best * (id.endsWith('~reel') ? 8 : 6)) + (p.best >= 10 ? 10 * Math.min(10, (p.attempts || 1) - 1) : 0);
  const dis = (S, p, txt, o = {}) => { S.news.push({ t: S.t, i: p ? p.i : null, txt, ...o }); if (p && !o.muet) { p.log.push([2, txt]); if (p.log.length > 120) p.log.splice(0, p.log.length - 120); } };
  const marque = (p, id) => { const h = t(p); if (p.faits[id] === undefined) p.faits[id] = h; (p.fois[id] = p.fois[id] || []).push(h); p.nb[id] = (p.nb[id] || 0) + 1; };
  const faute = (p, l) => { if (!p.fautes.some(x => x[0] === l[0])) p.fautes.push([l[0], l[1], t(p)]); };

  // ── Le temps qui passe ──
  const ALARME = { sat: [p => p.v.spo2 < 86, p => `La saturation est à ${Math.round(p.v.spo2)} %.`], pam: [p => p.v.pam < 57, p => `La tension chute, ${Math.round(p.v.pam)} de moyenne.`], fc: [p => p.v.fc > 145, p => `Le cœur est à ${Math.round(p.v.fc)}.`], pic: [p => p.air === 'tube' && plateau(p) > 38, () => 'La machine sonne : pression trop haute dans les poumons.'] };
  const silence = p => p.lim !== undefined; // plus d'alarme quand on a décidé d'accompagner
  function eteint(S, p) { p.mort = S.t; p.fin = S.t; const calme = p.faits.morph !== undefined || p.faits.confort !== undefined, elle = p.faits.visite !== undefined; dis(S, p, `${nom(p)} s’est éteint à ${heure(S)}. ${elle ? 'Sa fille lui tenait la main.' : 'Salomé était près de lui. Sa fille arrive.'}${calme ? ' Son visage était calme.' : ''} Le Dr Solal pose une main sur ton épaule : « Prends cinq minutes. »`, { stop: 1, sobre: 1 }); }
  function secours(S, p) {
    p.sec++; p.dan = 0; const v = p.v, f = []; if (p.ptx) { delete p.ptx; f.push('pose un drain'); } if (p.tv) { p.tv = 0; p.x.qrs = 125; marque(p, 'bicS'); f.push('passe du bicarbonate'); } if (p.hic && p.dve === undefined) { p.dve = t(p) + 1; f.push('appelle le neurochirurgien'); } if (p.k === 'choc' && p.der === undefined) { p.der = t(p) + 1.5; f.push('fait venir l’urologue'); if (p.faits.atb === undefined) { p.fois.atb = [t(p)]; f.push('donne un antibiotique'); } }
    if (v.spo2 < 86 || v.pco2 > 85) { if (p.air !== 'tube') { p.air = 'tube'; p.m.sed = 2; p.sedr = 2; p.x.fat = 0; f.push('intube'); } p.m.fio2 = 100; p.m.pep = Math.max(p.m.pep, 8); p.m.vt = Math.round(ideal(p) * 0.6) * 10; p.m.fr = 24; f.push('reprend la machine'); }
    cas(p).evol(p, 0, S); calc(p); if (p.v.pam < 62) { p.m.nor = Math.min(1.5, Math.round((p.m.nor + (66 - p.v.pam) / 42) * 20) / 20); calc(p); if (p.v.pam < 60) p.boost = (p.boost || 0) + 62 - p.v.pam; f.push('monte la noradrénaline'); } calc(p); if (p.v.spo2 < 86) { p.x.les = 0; cas(p).evol(p, 0, S); calc(p); }
    dis(S, p, `${nom(p)} est en train de partir. Le Dr Solal arrive en courant${f.length ? ', ' + f.join(', ') : ''}. « C’est rattrapé. On en reparlera. »`, { stop: 1, grave: 1 });
  }
  function resultat(S, p, id) {
    if (id === 'vs') { const non = !eveil(p) ? 'elle ne se réveille pas assez, elle ne déclenche presque pas' : p.m.fio2 > 50 || p.m.pep > 8 ? 'la saturation chute en deux minutes, il lui faut encore trop d’oxygène' : p.m.nor > 0.1 || p.v.pam < 60 ? 'la tension ne suit pas' : p.x.qrs > 118 ? 'le tracé du cœur s’élargit de nouveau' : !REV[p.k] ? 'cela ne tient pas' : ''; p.res.vs = non ? `arrêtée, ${non}.` : 'réussie, trente minutes sans aide, elle respire calmement.'; if (!non && !p.vsok) { p.vsok = 1; p.faits.vs = t(p); } if (REA_CAS[p.k].p.sex === 'H') p.res.vs = p.res.vs.replace(/\belle\b/g, 'il'); return p.res.vs; }
    const c = cas(p), r = (c.r || {})[id], v = p.v, propre = typeof r === 'function' ? r(p) : r; if (id === 'bio') return `Potassium ${fr(v.k, 1)}, créatinine ${Math.round(v.creat)}.${propre ? ' ' + propre : ' Le reste ne bouge pas.'}`;
    if (id === 'gds') return `pH ${fr(v.ph, 2)}, PaCO2 ${Math.round(v.pco2)}, PaO2 ${Math.round(v.spo2 >= 99 ? 180 + (v.spo2 - 99) * 90 : v.spo2 > 90 ? 60 + (v.spo2 - 90) * 6 : 28 + (v.spo2 - 50) * 0.8)}, lactate ${fr(v.lact, 1)}.`; if (id === 'plat') return `${plateau(p)} cmH2O.`; if (id === 'gly') return `${fr(v.gly, 1)} mmol/L.`;
    if (id === 'etat') return `Température ${fr(v.temp, 1)}. Urines : ${Math.round(v.diu)} mL sur la dernière heure. Entrées depuis l’arrivée : ${fr(p.x.vol / 1000, 1)} L.`; if (id === 'dos') return c.dos; if (propre) return propre;
    return { xresp: 'Rien d’anormal à l’auscultation.', xcirc: 'Extrémités chaudes, pas de marbrures.', xneuro: p.air === 'tube' ? 'Sous sédation, pas de réponse. Pupilles égales, elles réagissent.' : 'Bien réveillé·e, pupilles normales.', xabdo: 'Ventre souple.', xpeau: 'Mollets souples, peau intacte aux points d’appui.', douleur: p.air === 'tube' ? 'Visage détendu, pas de grimace pendant les soins.' : '« Ça va, je n’ai pas trop mal. »', hemoc: 'Rien ne pousse pour l’instant.', radio: 'Rien de nouveau. La sonde et les cathéters sont en place.', echo: 'Le cœur se contracte bien.', scan: 'Rien de nouveau par rapport au dernier.', ecg: 'Rythme régulier, sans anomalie récente.', eeg: 'Tracé ralenti par la sédation, sans crise.', pia: '9 mmHg, mesurés dans la vessie.' }[id] || 'Rien de particulier.';
  }
  function pas(S, m) { // quelques minutes pour tout le service
    S.t += m; H0 = S.t; const h = m / 60;
    for (const p of S.lits) {
      if (!la(p)) continue; const c = cas(p); p.x.vol += p.m.perf * h; p.sedr += (p.m.sed - p.sedr) * (1 - Math.exp(-h)); if (p.dial && p.k !== 'choc') p.x.k = (p.x.k || 0) - 0.1 * h; c.evol(p, h, S); if (!la(p)) continue; calc(p);
      for (const q of p.file.filter(q => q.t <= S.t)) { p.file.splice(p.file.indexOf(q), 1); p.res[q.id] = resultat(S, p, q.id); dis(S, p, `${A[q.id][0]} : ${p.res[q.id]}`, { stop: 1 }); }
      for (const [at, id, si, txt, fn] of c.ev || []) if (p.evt[id] === undefined && t(p) >= at && si(p)) { p.evt[id] = t(p); dis(S, p, txt, { stop: 1, grave: 1 }); if (fn) fn(p); c.evol(p, 0, S); calc(p); }
      if (!silence(p)) for (const a in ALARME) { const on = ALARME[a][0](p); if (on && (!p.al[a] || S.t - p.al[a] >= 150)) { dis(S, p, ALARME[a][1](p), { stop: 1, grave: 1 }); p.al[a] = S.t || 1; } else if (!on) p.al[a] = 0; } else p.al = {};
      const mal = !silence(p) && (p.v.spo2 < 79 || p.v.pam < 47 || p.v.pco2 > 92 || (p.hic && p.dve === undefined && t(p) > (p.evt.hic || 0) + 3)); p.dan = mal ? p.dan + m : Math.max(0, p.dan - m); if (p.dan >= 45) secours(S, p);
      if (t(p) > 1.5 && !silence(p)) { p.nn += m; for (const k in c.cib) if (c.cib[k](p)) p.n[k] = (p.n[k] || 0) + m; }
      const hi = Math.floor(t(p)); if (p.hist.length <= hi) p.hist.push([Math.round(p.v.spo2), Math.round(p.v.pam)]);
      if (S.mode === 'entrainement') (c.rel || []).forEach(([at, si, txt], j) => { if (!p.relf.includes(j) && t(p) >= at) { p.relf.push(j); if (si(p)) dis(S, p, `Dr Solal, à propos de ${nom(p)} : « ${txt} »`, { stop: 1 }); } });
    }
    for (const p of S.lits) if (p.fam.etat === 'non' && p.parti == null && t(p) >= Math.min(cas(p).fam.h, p.t0 ? 1.5 : 99)) { p.fam.etat = 'attend'; p.fam.at = S.t; dis(S, p, `${cas(p).fam.qui}, ${cas(p).fam.lien}, attend dans le salon des familles pour ${nom(p)}.`, { stop: 1, muet: 1 }); }
    if (S.lit.etat === 'non' && S.t >= LIT) { S.lit.etat = 'appel'; dis(S, null, 'Les urgences appellent : un patient grave arrive et le service est plein. Il faut une réponse avant 18 heures.', { stop: 1 }); }
    if (S.lit.etat === 'appel' && S.t >= LITMAX) { S.lit = { ...S.lit, etat: 'fini', choix: null, txt: '', f: 0, muet: 1 }; dis(S, null, 'Il est 18 heures. Sans réponse de ta part, le Dr Solal a fait partir le patient des urgences vers un autre hôpital.', { stop: 1 }); }
    if (S.lit.vient != null && S.t >= S.lit.vient) { const i = S.lit.vide, k = S.suiv; delete S.lit.vient; S.anciens = [...(S.anciens || []), S.lits[i]]; const p = place(S, k, i); dis(S, p, `Le patient des urgences est installé lit ${i + 1} : ${nom(p)}, ${cas(p).p.age} ans. ${cas(p).t}.`, { stop: 1, muet: 1 }); }
  }
  function avance(S, m) { let r = Math.min(m, FIN - S.t); while (r > 0) { const q = Math.min(5, r); pas(S, q); r -= q; } H0 = S.t; }
  // Laisser passer le temps : on s'arrête dès qu'il se passe quelque chose
  function attendre(S, m) { const n0 = S.news.length, t0 = S.t; while (S.t - t0 < m && S.t < FIN) { pas(S, Math.min(5, FIN - S.t)); if (S.news.slice(n0).some(x => x.stop)) return true; } return false; }

  // ── Lire un ordre ──
  const RE = Object.fromEntries(Object.entries(A).map(([id, a]) => [id, new RegExp(a[1])])), RG = Object.fromEntries(Object.entries(G).map(([id, g]) => [id, new RegExp(`\\b(${g[5]})\\b`)]));
  const NEG = /\b(pas|jamais|aucune?|sans|inutile|evit(e|er|ez|ons)|arret\w*|stop\w*|suspend\w*|interromp\w*)\b( \w+){0,3} $/, POLI = /\b(peux|peut|pouvez|pourr\w+|veux|voulez|tu me|vous me|on (fait|met|lance|passe|branche|donne|appelle|commence))\b/;
  const machines = p => ({ tube: ['fio2', 'pep', 'vt', 'fr'], hd: ['fio2'], vni: ['fio2'], masque: ['o2'] }[p.air]), reglables = p => [...machines(p), 'nor', 'sed', 'nica', 'perf', ...(p.dial ? ['uf'] : [])].filter(k => k !== 'sed' || p.air === 'tube' || p.k === 'fdv').filter(k => k !== 'nica' || p.k === 'hemo' || p.m.nica > 0);
  function reglages(p, n) { // réglages d'un morceau de phrase : { valeurs, sans: réglage nommé sans chiffre }
    const out = {}, sans = [], parHeure = /(ml ?\/ ?h|par heure)/.test(n), pos = Object.keys(RG).map(k => [k, RG[k].exec(n)]).filter(x => x[1]).map(([k, m]) => ({ k, a: m.index, b: m.index + m[0].length })).sort((x, y) => x.a - y.a);
    const kg = /(\d+(?:\.\d+)?) ?ml ?\/kg/.exec(n); if (kg && +kg[1] >= 3 && +kg[1] <= 12 && p.air === 'tube' && !/\bringer|perf/.test(n)) { out.vt = Math.round(+kg[1] * ideal(p) / 10) * 10; }
    pos.forEach(({ k, a, b }, i) => {
      if (k === 'vt' && out.vt) return; if (k === 'o2') { if (/haut debit|\bvni\b|saturation/.test(n) || (/masque|lunettes/.test(n.slice(a, b)) && !/\d/.test(n))) return; if (p.air !== 'masque') { if (!/oxygene|o2/.test(n.slice(a, b)) || pos.some(x => x.k === 'fio2') || /%/.test(n) === false) return; k = 'fio2'; } }
      if (k === 'uf' && !p.dial) return; if (k === 'perf' && !parHeure) return; if (k === 'fr' && /cardiaque/.test(n)) return;
      const bout = n.slice(b, pos[i + 1] ? pos[i + 1].a : n.length), avant = n.slice(Math.max(0, i ? pos[i - 1].b : 0), a), m = /(\d+(?:\.\d+)?)/.exec(bout) || (i === 0 && /(\d+(?:\.\d+)?)\D{0,18}$/.exec(avant)); if (m) { let v = +m[1]; if (k === 'nor' && /mg ?\/ ?h/.test(n)) v = Math.round(v * 1000 / 60 / cas(p).p.poids * 20) / 20; out[k] = v; return; }
      if (/\b(arret|stop|coup|enleve)\w*\b( \w+){0,3} $/.test(n.slice(0, a)) && ['nor', 'nica', 'perf', 'uf'].includes(k)) { out[k] = 0; return; }
      if (['nor', 'nica'].includes(k) || /\b(mont|augment|baiss|diminu|redui|regl|mets?|mettre|chang|adapt|descen|remont|abaiss|pass)\w*\b/.test(n) && k !== 'o2') sans.push(k);
    }); return { out, sans };
  }
  function lire(p, n) { // ordres d'un morceau de phrase
    let l = []; for (const id in RE) { const m = RE[id].exec(n); if (m) l.push({ id, a: m.index, b: m.index + m[0].length }); } l.sort((x, y) => x.a - y.a || y.b - x.b);
    const a = q => l.some(x => x.id === q), ote = (...q) => { l = l.filter(x => !q.includes(x.id)); };
    if (a('ventre') || a('dosd') || a('pia')) ote('xabdo'); if (a('dosd')) ote('ventre'); if (a('ext')) ote('iot'); if (a('sedm')) ote('xneuro'); if (a('trace')) ote('dos'); if (a('temp36')) ote('etat'); if (a('neuroch')) ote('chir', 'drain', 'uro'); if (a('uro')) ote('chir', 'drain'); if (a('gds') && !/bilan|iono|nfs|creat|potassium/.test(n)) ote('bio'); if (a('hemoc')) ote('atb', 'aspi'); if (a('confort')) ote('morph'); if (a('hbpm')) ote('hepa'); if (a('coll') || a('avis')) ote('lim'); if (a('plat')) ote('xresp'); if (a('douleur') && a('morph') && !/sur 10|combien|evalu/.test(n)) ote('douleur'); if (a('douleur') && /combien|evalu|sur 10/.test(n)) ote('morph'); if (a('osmo') || a('bic')) ote('remp'); if (a('kine') || a('vs')) ote('xresp'); if (a('scan') && /irm|scan/.test(n)) ote('xneuro', 'xabdo'); if (a('echo') || a('radio')) ote('xresp', 'xabdo', 'xcirc'); if (a('antag')) ote('hepa'); if (a('dir')) ote('confort'); if (a('lim') && p.k !== 'fdv' && /machine|respirateur/.test(n)) { ote('lim'); if (!a('vs') && p.k === 'sevr') l.push({ id: 'vs', a: 0, b: 1 }); } if (a('secu')) ote('etat'); if (a('visite')) ote('dir'); if (a('vni')) ote('masque'); if (a('fluma') || a('morph')) ote('charb');
    return l.map(x => ({ ...x, non: !['sedm', 'lim', 'coll', 'ext', 'secu', 'temp36', 'hbpm', 'confort'].includes(x.id) && NEG.test(n.slice(0, x.a)) }));
  }

  // ── Agir ──
  const FX = {
    remp: (p, S, n) => { const m = /(\d+(?:\.\d+)?) ?(ml|l)\b/.exec(n), q = m ? (m[2] === 'l' ? +m[1] * 1000 : +m[1]) : 500, v = borne(q, 100, 2000); p.x.vol += v; const f = (cas(p).fx || {}).remp; return f ? f(p, S, n) : `Les ${Math.round(v)} mL sont passés.`; },
    ventre: p => { p.ventre = 1; return 'À cinq autour du lit, en tenant bien la sonde. Voilà, le corps est sur le ventre, la tête sur le côté.'; }, dosd: p => { delete p.ventre; return 'Retour sur le dos, tout est resté branché.'; }, tete: p => { p.tete = 1; return A.tete[3].fait; },
    sedm: p => { p.m.sed = 0; marque(p, 'sed0'); return 'La seringue de sédation est arrêtée. Le réveil peut prendre une ou deux heures.'; }, dial: p => { p.dial = 1; return A.dial[3].fait; }, insu: p => { p.x.gly = -6.5; return A.insu[3].fait; }, furo: p => { p.x.diu = (p.x.diu || 0) + 15; return A.furo[3].fait; },
    hd: p => { p.air = 'hd'; p.m.fio2 = p.k === 'sevr' ? 30 : 60; return A.hd[3].fait; }, vni: p => { p.air = 'vni'; p.m.fio2 = p.k === 'sevr' ? 30 : 60; return A.vni[3].fait; }, masque: p => { p.air = 'masque'; return A.masque[3].fait; },
    iot: p => { p.air = 'tube'; Object.assign(p.m, { fio2: 100, pep: 5, vt: Math.round(ideal(p) * 0.6) * 10, fr: 20, sed: 2 }); p.sedr = 2; delete p.vsok; p.x.fat = 0; return 'La sonde est en place, la machine a pris le relais. Il reste à régler tout ça.'; },
    ext: p => { p.air = 'masque'; p.m.o2 = 2; p.m.sed = 0; return `Le tube est retiré. ${cas(p).p.sex === 'F' ? 'Elle' : 'Il'} tousse, puis murmure : « De l’eau… »`; },
    drain: () => 'Le Dr Solal t’arrête : « Un drain ? Il n’y a rien à drainer. »', uro: () => 'L’urologue : « Je ne vois pas ce que je peux faire pour ce patient. »', neuroch: () => 'Le neurochirurgien : « Je ne vois pas ce que je peux faire pour ce patient. »',
    dir: () => 'Rien d’écrit dans le dossier. On demandera à la famille.', coll: () => 'L’équipe fait le point autour du lit. Tout le monde est d’accord pour continuer.', avis: () => 'Le médecin que tu appelles est d’accord pour continuer les soins.', lim: () => 'Le Dr Solal : « On n’en est pas là pour ce patient. »',
    senior: (p, S) => { if (S.mode === 'reel') return 'Dr Solal : « Dis-moi ce que tu as vu, ce que tu penses et ce que tu veux faire. Si c’est clair pour toi, fais-le. »'; const r = (cas(p).rel || []).find(x => x[1](p)); return `Dr Solal : « ${r ? r[2] : 'Tu tiens le bon bout. Continue de repasser.'} »`; },
  };
  const VETO = ['ext', 'lim', 'ventre'];
  function acte(S, p, id, n = '') { // rend [phrase, minutes]
    const a = A[id], o = a[3], c = cas(p), non = (c.non || {})[id], tube = p.air === 'tube';
    if (o.air === 'tube' && !tube) return ['Il n’y a plus de tube : ça ne se fait pas comme ça.', 0]; if (o.air === 'spont' && tube) return ['La machine respire déjà par le tube.', 0]; if (o.air && p.air === id) return ['C’est déjà en place.', 0];
    if (!o.ex && !o.rep && p.faits[id] !== undefined && !((c.encore || {})[id] && c.encore[id](p)) && !(id === 'ext' || id === 'iot')) return [`${a[0]} : c’est déjà fait.`, 0]; if (id === 'ventre' && p.ventre) return ['C’est déjà fait.', 0]; if (p.file.some(x => x.id === id)) return [`${a[0]} : c’est en cours.`, 0];
    if (id === 'vs' && p.vsok) return ['L’épreuve est déjà réussie.', 0]; if (id === 'dosd' && !p.ventre) return ['Le corps est déjà sur le dos.', 0]; if (id === 'chir' && p.k !== 'panc') return ['Le chirurgien : « Je ne vois pas ce que je peux faire pour ce patient. »', a[2]];
    if (non && !(non[2] && (non[2] instanceof RegExp ? non[2].test(n) : non[2](p)))) { faute(p, non); if (VETO.includes(id)) return [`Le Dr Solal t’arrête : « Non, pas ${cas(p).p.sex === 'F' ? 'elle' : 'lui'}, pas maintenant. »`, 1]; }
    if (id === 'ext' && !eveil(p) && p.k !== 'fdv') { faute(p, ['Extubation d’un patient endormi', 'On vérifie d’abord le réveil, puis l’épreuve de respiration spontanée.']); return ['Le Dr Solal retient ta main : « Regarde ses yeux. Il y a quelqu’un de réveillé, là ? »', 1]; }
    if (o.d) { p.file.push({ id, t: S.t + a[2] + o.d }); marque(p, id); if (id === 'vs') { delete p.faits.vs; return ['On coupe l’aide de la machine et on regarde. Réponse dans trente minutes.', a[2]]; } return [`${a[0]} : c’est parti, réponse dans ${o.d} minutes environ.`, a[2]]; }
    if (o.ex) { marque(p, id); p.res[id] = resultat(S, p, id); return [`${A[id][0]} : ${p.res[id]}`, a[2]]; }
    const f = id === 'remp' ? FX.remp : (c.fx || {})[id] || FX[id]; marque(p, id); const vide = id === 'lim' && p.k === 'fdv', txt = f ? f(p, S, n) : o.fait || 'C’est fait.'; if (vide && p.lim === undefined) { delete p.faits.lim; } return [txt, a[2]];
  }
  const jolie = (k, v) => `${G[k][0]} ${fr(v, k === 'nor' ? 2 : v % 1 ? 1 : 0)}${G[k][1] === '%' ? ' %' : ' ' + G[k][1]}`;
  function regle(S, p, o) { // applique des réglages ; rend ce qui a changé
    const ch = []; for (const k in o) { if (!reglables(p).includes(k) && k !== 'nica') continue; const [, , lo, hi, st] = G[k], v = +(Math.round(borne(o[k], lo, hi) / st) * st).toFixed(2); if (v === p.m[k]) continue; p.m[k] = v; ch.push(jolie(k, v)); if (k === 'sed' && v === 0) { marque(p, 'sed0'); const non = (cas(p).non || {}).sedm; if (non) faute(p, non); } } if (ch.length) { marque(p, 'regl'); cas(p).evol(p, 0, S); calc(p); } return ch;
  }
  function reglerMachine(S, p, o) { const ch = regle(S, p, o); if (!ch.length) return []; p.log.push([1, 'Réglages : ' + ch.join(', ')]); avance(S, 2); return ch; }
  const norme = x => Dechoc.norme(x).replace(/\bfi o2\b/g, 'fio2');
  const OUI = /\b(oui|ouais|vas y|allez y|go|ok|d accord|fais le|faites le)\b/, NON = /\b(non|laisse|annule|attends?)\b/;
  function ordre(S, p, texte) {
    H0 = S.t; const n = norme(texte), seg = n.split(' . ').map(s => s.trim()).filter(s => s && s !== '.'), q = /\?/.test(n) && !POLI.test(n), out = []; let min = 0; p.log.push([1, texte]);
    const at = p.att; delete p.att; if (at) {
      const num = /(\d+(?:\.\d+)?)/.exec(n), autre = lire(p, n).length || Object.keys(reglages(p, n).out).length; if (at.k && num && !autre) { const ch = regle(S, p, { [at.k]: +num[1] }); out.push(ch.length ? `C’est réglé : ${ch.join(', ')}.` : 'C’est déjà à cette valeur.'); min = 2; }
      else if (at.l && OUI.test(n)) for (const id of at.l) { const [x, m] = acte(S, p, id, at.n); out.push(x); min += m; } else if (NON.test(n) && !autre) out.push('D’accord, on ne touche à rien.');
    }
    const veut = [], conf = []; if (!out.length) for (const s of seg) {
      if (s === '?') continue; const R = reglages(p, s), L = lire(p, s).filter(x => !(x.id === 'remp' && (R.out.vt || R.out.perf !== undefined)) && !(x.id === 'masque' && R.out.o2 !== undefined));
      if (L.some(x => x.id === 'sedm')) { delete R.out.sed; R.sans = R.sans.filter(k => k !== 'sed'); } for (const k in R.out) if (!reglables(p).includes(k) && k !== 'nica') { delete R.out[k]; out.push(`${G[k][0]} : ça ne se règle pas sur ce que porte ce patient.`); }
      if (Object.keys(R.out).length) { const ch = regle(S, p, R.out); out.push(ch.length ? `C’est réglé : ${ch.join(', ')}.` : 'C’est déjà à cette valeur.'); min = Math.max(min, 2); } if (R.sans.length && !p.att) { p.att = { k: R.sans[0] }; out.push(`${G[R.sans[0]][0]} : à combien ? C’est à ${fr(p.m[R.sans[0]], R.sans[0] === 'nor' ? 2 : 0)}.`); }
      for (const x of L) { if (x.non) { if (x.id === 'dial' && p.dial) { delete p.dial; out.push('La dialyse est arrêtée.'); } else out.push(`D’accord : pas de ${A[x.id][0].toLowerCase()}.`); continue; } if (veut.includes(x.id)) continue; veut.push(x.id); if (q && !A[x.id][3].ex) { conf.push(x.id); continue; } const [y, m] = acte(S, p, x.id, s); out.push(y); min += m; }
    }
    if (conf.length && !p.att) { p.att = { l: conf, n }; out.push(`${conf.map(i => A[i][0]).join(', ')} : c’est à toi de décider. Je le fais ?`); }
    if (!out.length) out.push(/\bbonjour|bonsoir\b/.test(n) ? (eveil(p) || p.air !== 'tube' ? 'Un signe de tête, un regard.' : 'Pas de réponse, seulement le bruit de la machine.') : 'Redis-moi ça autrement, je n’ai pas compris ce que tu veux que je fasse.'); const l = [...new Set(out)]; for (const x of l) p.log.push([2, x]); if (min) avance(S, min); else { calc(p); } return l;
  }

  // ── Les familles ──
  const COMMUN = [['te présenter', '\\b(je suis|je m appelle|interne|medecin)\\b', 0.5], ['dire franchement que c’est sérieux, et ce qu’on ne sait pas', '\\b(grave|serieu\\w*|critique|inquiet\\w*|inquiete|danger\\w*|fragile|risque\\w*|trop tot|incertain\\w*|(sait|sais|savons|peux|peut|pouvons) pas|promettre|malade)\\b', 1], ['accueillir l’émotion', '\\b(comprend\\w*|difficile|dur|desole\\w*|temps|choc|imagine\\w*|peur|pleur\\w*|ecoute\\w*|inquietude|courage|normal|triste\\w*|violent|asse(yez|oir))\\b', 1], ['dire la suite et répondre aux questions', '\\b(voir|visite\\w*|accompagn\\w*|question\\w*|revien\\w*|rappel\\w*|tiens? au courant|tiendr\\w*|nouvelles|demain|main|rester|appel\\w*|ce soir)\\b', 1]];
  const JARGON = /\b(sdra|pep|fio2|noradrenaline|vasople\w*|hypox\w*|plateau|decubitus|lactates?|curar\w*|sofa|glasgow|qrs|hemodynami\w*|anurie|oligur\w*|extub\w*|hic|dve|pao2|sepsis|collegiale|lata?)\b/, PROMET = /\b(va s en sortir|vont s en sortir|ne vous (inquietez|en faites) pas|tout (va|ira) (bien|s arranger)|aucun risque|(va|vais) guerir|c est rien|ce n est rien|pas grave|je vous (le )?promets)\b/;
  const famTxt = p => norme(p.fam.log.filter(x => x[0] === 1).map(x => x[1]).join(' . '));
  function famDit(S, p, texte) {
    const f = p.fam, c = cas(p).fam, n = norme(texte), avant = famCles(p), l = []; H0 = S.t; if (!f.log.length) f.log.push([0, c.dit]); f.log.push([1, texte]); f.n++; if (f.vu == null) f.vu = S.t; const ap = famCles(p), neuf = ap.ok.filter(x => !avant.ok.includes(x));
    if (PROMET.test(n) && !/promettre/.test(n)) l.push('« Vous me le promettez ? »'); else if (JARGON.test(n)) l.push('« Excusez-moi… je ne comprends pas ces mots. »'); else if (c.ferme && new RegExp(`\\b(${c.ferme})\\b`).test(n)) l.push('Un long silence. « Vous en êtes sûr·e ? Déjà ? »');
    if (!f.q) { f.q = 1; l.push(`« ${c.q} »`); } else if (new RegExp(`\\b(${c.rq[0]})\\b`).test(n) && !f.rq) { l.push('Un hochement de tête, les yeux baissés. « Merci de me le dire. »'); } else if (!l.length) l.push(neuf.length ? ['« D’accord. »', '« Merci… Je peux vous poser une autre question, plus tard ? »', '« Je comprends mieux. »'][f.n % 3] : '« … Je ne suis pas sûr·e de comprendre. »');
    if (f.q && f.log.filter(x => x[0] === 1).length > 1 && new RegExp(`\\b(${c.rq[0]})\\b`).test(n)) f.rq = 1; f.log.push(...l.map(x => [0, x])); avance(S, 5); return l;
  }
  function famCles(p) { const n = famTxt(p), L = [...COMMUN, ...cas(p).fam.cle.map(([a, b]) => [a, `\\b(${b})\\b`, 1.5])], ok = L.filter(x => new RegExp(x[1]).test(n)); return { L, ok: ok.map(x => x[0]), f: ok.reduce((a, x) => a + x[2], 0) / L.reduce((a, x) => a + x[2], 0), man: L.filter(x => !ok.includes(x)).map(x => x[0]) }; }
  function famFin(S, p) { if (p.fam.n) p.fam.etat = 'fini'; }

  // ── Les lits ──
  const SOLU = /\b(autre (rea\w*|hopital|service|etablissement)|transfer\w*|regulation|samu|dechoc\w*|attend\w*|ouvr\w*|lit supplementaire|renfort|chercher? (une )?place|uste|surveillance continue|ailleurs)\b/;
  function peutSortir(p) { const f = cas(p).sort; H0 = Math.max(H0, 0); return f && la(p) ? f(p) : 0; }
  function repondLit(S, i, texte) { // i : place du patient qui sort, ou null
    H0 = S.t; const L = S.lit, meilleur = Math.max(0, ...presents(S).map(peutSortir)), n = norme(texte || '');
    if (i !== null) { const p = S.lits[i], f = peutSortir(p); if (f < 0.5) { L.veto = [...(L.veto || []), nom(p)]; avance(S, 2); return `Dr Solal : « ${nom(p)} ? Non. ${cas(p).p.sex === 'F' ? 'Elle' : 'Il'} ne tiendrait pas dans un autre service. Trouve autre chose. »`; } p.parti = S.t; p.fin = S.t; Object.assign(L, { etat: 'fini', choix: nom(p), txt: texte, f, vide: i, vient: S.t + 45 }); avance(S, 5); return `${nom(p)} part en unité de surveillance continue, avec tes consignes. Le patient des urgences arrive dans trois quarts d’heure.`; }
    Object.assign(L, { etat: 'fini', choix: null, txt: texte, f: (SOLU.test(n) ? 1 : 0.4) * (meilleur >= 0.5 ? 0.5 : 1), mieux: meilleur >= 0.5 }); avance(S, 5); return SOLU.test(n) ? 'Les urgences : « D’accord, on s’organise comme ça. Merci d’avoir répondu clairement. »' : 'Les urgences : « Pas de place, d’accord. Mais moi, j’en fais quoi ? » Le Dr Solal prend le téléphone et cherche une solution.';
  }

  // ── Le bilan ──
  const H = {
    prem: (p, ids) => { const l = [].concat(ids).map(i => p.faits[i]).filter(x => x !== undefined); return l.length ? Math.min(...l) : null; },
    av(p, ids, h1, h2) { const x = H.prem(p, ids); if (x === null) return [t(p) < h1 ? null : 0, 'Pas fait']; return [x <= h1 ? 1 : x <= h2 ? 0.9 - 0.5 * (x - h1) / (h2 - h1) : 0.25, `Fait à ${hh(p.t0 + x * 60)}`]; },
    fois(p, id, n) { const l = faitA(p, id).length; return [Math.min(1, l / n), l ? `${l} fois` : 'Pas fait']; },
    apres(p, ids, h0, d, marge = 0.3) { if (t(p) < h0 + d) return [null, '']; const l = [].concat(ids).flatMap(i => p.fois[i] || (p.faits[i] !== undefined ? [p.faits[i]] : [])).filter(x => x >= h0 - marge).sort((a, b) => a - b); if (!l.length) return [0, 'Pas fait']; const r = l[0] - h0; return [r <= d ? 1 : r <= 3 * d ? 0.5 : 0.2, `Fait à ${hh(p.t0 + l[0] * 60)}`]; },
    part(p, k) { if (p.nn < 60) return [null, '']; const f = (p.n[k] || 0) / p.nn; return [f >= 0.75 ? 1 : f / 0.75, `Dans la cible ${Math.round(f * 100)} % du temps`]; },
  };
  const tous = S => [...S.lits, ...(S.anciens || [])];
  function finir(S) {
    if (S.r.length) return; H0 = S.t; const note = (p, cat, tt, pts, f, toi, rep) => S.r.push({ p: p ? `${p.i}${p.k}` : null, cat, t: tt, pts, f: borne(f, 0, 1), toi, rep });
    for (const p of tous(S)) {
      const c = cas(p); for (const [cat, w, tt, fn, rep] of c.obj) { const [f, toi] = fn(H, p, S); if (f !== null) note(p, cat, tt, w, f, toi, rep); }
      for (const [tt, pq, h] of p.fautes) note(p, 'soins', tt, 1.5, 0, `À ${hh(p.t0 + h * 60)}`, pq); if (p.rate) note(p, 'temps', 'Aggravation évitable', 1, 0, (c.ev.filter(e => p.evt[e[1]] !== undefined && e[4] && ['ptx', 'fat', 'pia', 'tv'].includes(e[1])).map(e => e[3])[0]) || '', 'Les réponses ci-dessus disent comment l’éviter.'); if (p.sec) note(p, 'temps', 'Le Dr Solal a dû reprendre la main', 2 + p.sec, 0, p.sec > 1 ? `${p.sec} fois` : 'Une fois', 'Une saturation ou une tension trop basse ne peut pas attendre : on y va dès l’alarme.');
      const f = p.fam; if (f.etat === 'non') continue; const nn = `${c.fam.qui}, ${c.fam.lien}`; if (!f.n) { note(p, 'famille', nn, 4, 0, 'Personne n’est venu lui parler', 'Une famille attend toujours une parole, même courte.'); continue; }
      const K = famCles(p), n = famTxt(p), cite = f.log.filter(x => x[0] === 1).map(x => `« ${x[1]} »`).join(' '); note(p, 'famille', `Ce que tu dis à ${c.fam.qui}`, 2.5, K.f, cite, K.man.length ? 'Manquait : ' + K.man.join(' ; ') + '.' : 'L’essentiel est dit.'); note(p, 'famille', 'Sa question difficile', 1.5, f.rq ? 1 : 0, `« ${c.fam.q} »`, c.fam.rq[1]);
      note(p, 'famille', 'Son attente', 0.5, f.vu - f.at <= 90 ? 1 : f.vu - f.at <= 240 ? 0.5 : 0, `${f.vu - f.at} minutes dans le salon`, 'On passe vite, même deux minutes, quitte à revenir plus tard.'); if (PROMET.test(n) && !/ne peux pas vous (le )?promet/.test(n)) note(p, 'famille', 'Une promesse impossible à tenir', 1.5, 0, cite, 'On ne promet pas une guérison. On promet de s’en occuper et de donner des nouvelles.'); if (JARGON.test(n)) note(p, 'famille', 'Des mots de spécialiste', 0.5, 0, `« ${JARGON.exec(n)[0]} »`, 'On traduit : « la machine respire à sa place », « un médicament qui remonte la tension ».'); if (c.fam.ferme && new RegExp(`\\b(${c.fam.ferme})\\b`).test(n)) note(p, 'famille', 'Une certitude trop tôt', 1.5, 0, cite, c.fam.rq[1]);
    }
    const L = S.lit; if (L.etat === 'fini') note(null, 'lits', 'Le lit demandé par les urgences', 3, L.f - 0.2 * (L.veto || []).length, L.muet ? 'Pas de réponse avant 18 heures' : L.choix ? `Tu fais sortir ${L.choix}${(L.veto || []).length ? ', après avoir proposé ' + L.veto.join(' et ') : ''}` : `Personne ne sort. « ${L.txt} »`, L.choix ? 'On fait sortir la personne qui a le moins besoin des machines, vers une unité de surveillance continue, avec des consignes.' : L.mieux ? 'Une personne débranchée et stable pouvait partir en surveillance continue.' : 'Personne ne pouvait sortir sans danger. On le dit, et on propose une solution : attendre au déchocage, ou un transfert vers une autre réanimation.');
    const X = S.lits.filter(p => p.parti == null), n = norme(S.rel || ''), M = p => norme(nom(p)).split(' ').slice(1), dits = X.filter(p => M(p).some(x => new RegExp(`\\b${x}\\b`).test(n))), pb = dits.filter(p => new RegExp(`\\b(${cas(p).pb})\\b`).test(n)); note(null, 'lits', 'Les patients transmis', 1.5, X.length ? dits.length / X.length : 1, S.rel ? `« ${S.rel} »` : 'Rien', dits.length < X.length ? 'Pas cité : ' + X.filter(p => !dits.includes(p)).map(nom).join(', ') + '.' : 'Tout le monde est cité.'); note(null, 'lits', 'Leur problème', 1.5, X.length ? pb.length / X.length : 1, `${pb.length} problème(s) nommé(s)`, X.map(p => `${nom(p)} : ${cas(p).t.toLowerCase()}`).join(' ; ') + '.');
    note(null, 'lits', 'Ce qu’il reste à faire', 1, /\b(surveill\w*|control\w*|reste\w*|refaire|prevoir|attend\w*|objectif\w*|poursuiv\w*|continu\w*|a faire|baisser|arreter|demain|ce matin|revoir)\b/.test(n) ? 1 : 0, S.rel ? 'Dans tes transmissions' : 'Rien', 'Pour chacun : l’objectif du jour et ce qui doit faire rappeler.');
  }
  function bilan(S) { const cats = {}; let a = 0, b = 0; for (const x of S.r) { const c = (cats[x.cat] = cats[x.cat] || { a: 0, b: 0 }); c.a += x.pts * x.f; c.b += x.pts; a += x.pts * x.f; b += x.pts; } return { total: b ? Math.round(200 * a / b) / 10 : 0, cats }; }
  return { MODES, CATS, FIN, cas, nom, hh, heure, t, la, presents, ideal, plateau, eveil, depuis, calc, nouveau, place, avance, attendre, ordre, regle, reglerMachine, reglables, machines, jolie, lire, reglages, norme, famDit, famFin, famCles, peutSortir, repondLit, eteint, finir, bilan, tous, idScore, estRea, xp, cale: S => { H0 = S.t; } };
})();

// ───────── Écrans ─────────
let reaG = null, r3d = null, poseR = {}, reaDe = null, scR = null;
const chargeRea = () => { const s = store.get('rea', null); reaG = s && s.lits && s.lits.length === 4 && s.lits.every(p => REA_CAS[p.k]) ? s : null; if (reaG) Rea.cale(reaG); };
const sauveR = () => { if (reaG && reaG.news.length > 80) reaG.news.splice(0, reaG.news.length - 80); store.set('rea', reaG); };
const reaEn3d = v => { if (v !== undefined) store.set('rea3d', v); return store.get('rea3d', true); };
const sonneR = p => Rea.la(p) && p.lim === undefined && Object.values(p.al).some(Boolean), litR = p => `lit ${p.i + 1}`;
const objectifR = S => { const a = S.lits.filter(sonneR), f = S.lits.filter(p => p.fam.etat === 'attend'); return [S.lit.etat === 'appel' && '📞 Les urgences attendent ta réponse', a.length && `🔔 Alarme ${a.map(litR).join(', ')}`, f.length && `🫂 ${pluriel(f.length, 'famille')} à voir`].filter(Boolean).join(' · ') || (S.t >= Rea.FIN ? '🌅 Prépare tes transmissions' : '🩺 Passe voir tes patients'); };
// Ce qui vient d'arriver et que tu n'as pas encore lu
const nouvR = (S, sauf) => { const l = S.news.filter(x => !x.lu && x.i !== sauf); S.news.forEach(x => { x.lu = 1; }); return l.slice(-6).map(x => `${x.grave ? '🔔 ' : ''}<b>${Rea.hh(x.t)}${x.i != null ? ` · lit ${x.i + 1}` : ''}</b> ${esc(x.txt)}`); };
const dessineR = (cv, p, h) => { if (p && Rea.la(p) && p.lim === undefined) return dessineScopeDz(cv, { v: p.v, faits: p.air === 'tube' ? { mon: 0, iot: 0 } : { mon: 0 }, rythme: p.v.k >= 5.9 || p.tv || p.x.qrs > 130 ? 'HYPERK' : 'SINUS', arret: null, mce: null }, h); const g = cv.getContext('2d'); g.fillStyle = '#071012'; g.fillRect(0, 0, cv.width, cv.height); };

function renderReaAccueil() {
  stopStation(); if (reaG) return reaG.clos ? renderBilanRea() : renderRea();
  const m = mode => { const p = progress[`rea~garde~${mode}`]; return p ? `Meilleure note ${p.best.toFixed(1).replace('.', ',')}/20` : 'Pas encore faite'; };
  $app.innerHTML = `<div class="debrief garde bloc"><button class="btn ghost" id="home">← Retour à l'hôpital</button>
    <section class="g-hero r-hero"><h2>🫁 Réanimation</h2><p>Huit heures du matin. Quatre lits, quatre personnes que des machines aident à vivre. Ils sont à toi jusqu’à demain matin.</p></section>
    <div class="b-modes" role="group" aria-label="Choisir le mode et commencer">${Object.entries(Rea.MODES).map(([k, [ic, t, d]]) => `<button class="card" data-mode="${k}"><b>${ic} ${t}</b><small>${d}</small><small>${m(k)}</small></button>`).join('')}</div>
    <div class="card"><h3>Comment ça marche</h3><ul><li>Quatre patients sont tirés parmi huit. Va les voir, demande les examens et donne tes ordres avec tes mots.</li><li>Règle toi-même le respirateur, les seringues et la dialyse. Un réglage peut améliorer une chose et en abîmer une autre, parfois des heures plus tard.</li><li>L’heure avance quand tu agis, ou quand tu décides de laisser passer du temps au poste central. Les alarmes t’arrêtent.</li><li>Parle aux familles dans le salon, et réponds aux urgences quand elles cherchent un lit.</li><li>À 8 heures le lendemain, tu transmets.</li></ul>
      <p class="small muted">Un des patients peut être en fin de vie. Les machines sont simplifiées : les chiffres vont dans le bon sens, ils ne remplacent pas un vrai respirateur. Patients inventés, contenu écrit par une IA, sans relecture par un médecin : vérifie avec tes cours.</p></div></div>`;
  document.getElementById('home').onclick = () => renderHome();
  $app.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { const rec = store.get('reaRecents', []); reaG = Rea.nouveau(b.dataset.mode, rec); store.set('reaRecents', [...reaG.lits.map(p => p.k), ...rec].slice(0, 5)); reaG.jours0 = joursJoues(); reaG.avantP = progress[Rea.idScore(reaG)] || null; sauveR(); renderRea(['Dr Solal : « Tu prends quatre lits jusqu’à demain matin. Par qui tu commences ? »']); });
  window.scrollTo(0, 0);
}
function renderRea(infos = []) { stopStation(); if (!reaG) return renderReaAccueil(); if (reaG.clos) return renderBilanRea(); Rea.cale(reaG); if (!(reaEn3d() && renderRea3d(infos))) renderReaListe(infos); }
const ligneR = p => `FC ${Math.round(p.v.fc)} · PAM ${Math.round(p.v.pam)} · SpO2 ${Math.round(p.v.spo2)}`;
function renderReaListe(infos = []) {
  const S = reaG, fam = S.lits.filter(p => p.fam.etat === 'attend');
  $app.innerHTML = `<div class="debrief garde bloc"><div class="g-haut"><button class="btn ghost" id="home">← Pause</button><b class="g-heure" id="r-heure">${nuitR(S) ? '🌙' : '🕗'} ${Rea.heure(S)}</b><button class="btn ghost" id="i-stop">Abandonner</button></div><h2>Réanimation</h2><p class="muted" id="r-but">${objectifR(S)}</p>
    ${peut3d() ? '<button class="btn" id="i-3d">🚶 Se déplacer en 3D</button>' : ''}${infos.length ? `<div class="g-infos" role="status">${infos.map(i => `<p>${i}</p>`).join('')}</div>` : ''}
    <h3>Les lits</h3><div class="g-liste">${S.lits.map(p => Rea.la(p) ? `<button class="card b-lieu r-lit ${sonneR(p) ? 'sonne' : ''}" data-lieu="lit-${p.i}"><b>${p.i + 1}. ${esc(Rea.nom(p))}</b><br><small class="muted">${esc(Rea.cas(p).t)}</small><small>${p.lim === undefined ? ligneR(p) : 'Soins de confort'}</small></button>` : `<div class="card b-lieu r-lit"><b>${p.i + 1}. Lit libre</b><br><small class="muted">${p.mort != null ? esc(Rea.nom(p)) + ' s’est éteint à ' + Rea.hh(p.mort) : S.lit.vient != null ? 'Le patient des urgences arrive' : ''}</small></div>`).join('')}</div>
    <h3>Le service</h3><div class="g-liste">${fam.map(p => `<button class="card b-lieu" data-lieu="fam-${p.i}"><b>🫂 ${Rea.cas(p).fam.qui}</b><br><small class="muted">${p.faits.visite !== undefined ? 'au chevet de' : 'au salon, pour'} ${esc(Rea.nom(p))}</small></button>`).join('')}${S.lit.etat === 'appel' ? '<button class="card b-lieu" data-lieu="tel"><b>📞 Les urgences</b><br><small class="muted">cherchent un lit</small></button>' : ''}<button class="card b-lieu" data-lieu="poste"><b>${S.t >= Rea.FIN ? '🌅 Relève' : '⏩ Poste central'}</b><br><small class="muted">${S.t >= Rea.FIN ? 'transmettre à l’équipe de jour' : 'laisser passer du temps'}</small></button></div></div>`;
  document.getElementById('home').onclick = () => renderHome(); if (document.getElementById('i-3d')) document.getElementById('i-3d').onclick = () => { reaEn3d(true); renderRea(); };
  document.getElementById('i-stop').onclick = () => confirmModal('Abandonner cette garde en réanimation ? Elle ne sera pas notée.', 'Abandonner', () => { reaG = null; sauveR(); renderReaAccueil(); });
  $app.querySelectorAll('[data-lieu]').forEach(b => b.onclick = () => lieuR(b.dataset.lieu)); window.scrollTo(0, 0);
}
const nuitR = S => S.t > 570 && S.t < 1410;
const etatR = S => ({ heure: Rea.heure(S), nuit: nuitR(S), fini: S.t >= Rea.FIN, appel: S.lit.etat === 'appel', lits: S.lits.map(p => ({ nom: Rea.nom(p), la: Rea.la(p), mort: p.mort != null, eveil: Rea.eveil(p), air: p.air, ventre: !!p.ventre, dial: !!p.dial, uf: p.m.uf, alarme: sonneR(p), fam: p.fam.etat === 'attend' && !p.faits.visite, chevet: Rea.la(p) && p.faits.visite !== undefined || p.mort != null && p.faits.visite !== undefined, ligne: p.lim === undefined ? ligneR(p) : 'soins de confort', ecran: p.air === 'tube' ? [['Volume', p.m.vt], ['PEP', p.m.pep], ['FiO2', p.m.fio2 + ' %'], ['Fréq.', p.m.fr]] : p.air === 'masque' ? [['Oxygène', p.m.o2 + ' L']] : [[p.air === 'vni' ? 'Masque' : 'Haut débit', ''], ['FiO2', p.m.fio2 + ' %']] })) });
function renderRea3d(infos) {
  if (!window.Hopital3D && document.readyState !== 'complete') { addEventListener('load', () => { if (reaG && !current && document.querySelector('.i3d-charge')) renderRea(infos); }, { once: true }); $app.innerHTML = '<p class="i3d-charge muted">Ouverture du service…</p>'; return true; }
  if (!peut3d()) return false;
  const S = reaG, tactile = matchMedia('(pointer: coarse)').matches; if (r3d) { r3d.dispose(); r3d = null; } if (reaDe !== S) { reaDe = S; poseR = {}; }
  $app.innerHTML = `<div class="h3d"><div class="h3d-vue" id="h3d-vue"></div><div class="h3d-haut"><button class="btn" id="home" aria-label="Faire une pause">← Pause</button><b class="g-heure" id="r-heure"></b><span class="h3d-dr"><button class="btn" id="r-temps" title="Laisser passer du temps" aria-label="Laisser passer du temps">⏩</button><button class="btn" id="h-son"></button><button class="btn" id="i-liste" aria-label="Liste">📋<span class="r-long"> Liste</span></button></span></div>
    <div class="h3d-infos" id="h3d-infos" role="status" hidden></div><div class="b-but" id="r-but"></div><div class="h3d-aide">${tactile ? 'Pouce gauche : marcher. Pouce droit : regarder.' : 'Flèches ou ZQSD : marcher. Glisser : regarder. Maj : courir. <button class="lien" id="h3d-viser">Regarder sans cliquer</button>'}</div></div>`;
  const sons = Sons3D.creer(store.get('hopital3dSons', settings.sfx)), scopes = S.lits.map(() => { const c = document.createElement('canvas'); c.width = 460; c.height = 280; return c; }); S.lits.forEach((p, i) => dessineR(scopes[i], p, 1));
  r3d = window.Hopital3D.mount(document.getElementById('h3d-vue'), { patients: [], rea: { patients: S.lits.map(p => ({ ...Rea.cas(p).p, k: p.k, proche: { ...REA_PROCHES[p.k], qui: Rea.cas(p).fam.qui } })), scopes, dessine: (i, h) => dessineR(scopes[i], S.lits[i], h), etat: () => etatR(S) }, service: { id: 'rea', nom: 'Réanimation', etage: '1', etages: [], equipe: {} }, pose: poseR, sons, pause: () => !$modal.hidden, on: {
    lieu: id => lieuR(id), dit: t => direI([t]), lance() { const a = document.querySelector('.h3d-aide'); if (a && tactile) a.hidden = true; }, lent() { direI(['L’image est lente sur cet appareil. Le bouton « Liste » permet de jouer sans la 3D.']); },
  } });
  if (!r3d) return false; S.vus3d = S.lits.map(p => p.k).join();
  majR(); direI(infos); document.getElementById('home').onclick = () => renderHome(); document.getElementById('r-temps').onclick = () => lieuR('poste'); document.getElementById('i-liste').onclick = () => { reaEn3d(false); renderRea(); };
  const $s = document.getElementById('h-son'), ui = () => { const a = sons.actif(); $s.textContent = a ? '🔊' : '🔇'; $s.title = a ? 'Couper les sons' : 'Remettre les sons'; $s.setAttribute('aria-label', $s.title); }; ui(); $s.onclick = () => { const a = !sons.actif(); store.set('hopital3dSons', a); sons.actif(a); ui(); $s.blur(); };
  const $v = document.getElementById('h3d-viser'); if ($v) $v.onclick = () => { $v.blur(); r3d.viser(); };
  window.scrollTo(0, 0); return true;
}
function majR() { const S = reaG, h = document.getElementById('r-heure'), b = document.getElementById('r-but'); if (h) h.textContent = `${nuitR(S) ? '🌙' : '🕗'} ${Rea.heure(S)}`; if (b) b.textContent = objectifR(S); if (r3d) { r3d.maj(); r3d.lumiere(nuitR(S) ? 0.82 : 1); } }
// On referme une page : le service se remet à jour, et ce qui est arrivé entre-temps est annoncé
function sortR(infos = []) {
  clearInterval(scR); closeModal(); const S = reaG, l = [...infos, ...nouvR(S)]; sauveR(); if (S.t >= Rea.FIN && !S.finDit) { S.finDit = 1; l.push('🌅 Il est 8 heures. L’équipe de jour arrive au poste central.'); sauveR(); }
  if (document.querySelector('.h3d') && r3d && document.getElementById('r-but')) { if (S.vus3d !== S.lits.map(p => p.k).join()) return renderRea(l); majR(); document.getElementById('h3d-infos').hidden = true; direI(l); } else renderReaListe(l);
}
const pageR = (titre, html, o = {}) => { clearInterval(scR); pageI(titre, html, { quit: () => sortR(), ...o }); };
function lieuR(id) {
  const S = reaG, [q, n] = id.split('-'), p = S.lits[+n]; if (q === 'poste') return S.t >= Rea.FIN ? pageReleveR() : pagePosteR(); if (q === 'tel') return S.lit.etat === 'appel' ? pageUrgences() : pageR('📞 Téléphone', '<p>Personne en ligne pour l’instant.</p>');
  if (q === 'solal') return pageR('Dr Solal', `<p>« ${S.mode === 'reel' ? 'Je suis là si ça casse. Appelle-moi au lit du patient, et dis-moi ce que tu as vu.' : S.lits.some(sonneR) ? `Ça sonne ${S.lits.filter(sonneR).map(x => 'au ' + litR(x)).join(' et ')}. On commence par là, non ?` : 'Refais le tour de tes quatre lits. Regarde les patients d’abord, les écrans ensuite.'} »</p>`);
  if (!p) return; if (q === 'fam') return pageFamR(p); if (S.t >= Rea.FIN) return sortR(['Il est 8 heures : c’est l’heure de la relève, au poste central.']); if (!Rea.la(p)) return; if (q === 'lit') return pageLitR(p); return pageMachR(p, q);
}
const logR = p => `<div class="b-log" id="b-log" aria-live="polite">${p.log.slice(-40).map(([q, t]) => `<p class="${q === 1 ? 'toi' : q === 2 ? 'm-ex' : ''}">${q === 3 ? '👩‍⚕️ Salomé : « ' : ''}${esc(t)}${q === 3 ? ' »' : ''}</p>`).join('')}</div>`;
const AIR = { tube: '🫁 Respirateur', hd: '🫁 Haut débit', vni: '🫁 Ventilation au masque', masque: '🫁 Oxygène' };
const autresR = (S, p) => { const l = nouvR(S, p.i); return l.length ? `<div class="g-infos r-autres" role="status">${l.map(x => `<p>${x}</p>`).join('')}</div>` : ''; };
function animeScR(p) { const cv = document.getElementById('r-scope'); if (!cv) return; const t0 = performance.now(); dessineR(cv, p, 1); scR = setInterval(() => { if (!document.body.contains(cv)) return clearInterval(scR); dessineR(cv, p, 1 + (performance.now() - t0) / 1000); }, 60); }
function pageLitR(p) {
  const S = reaG, c = Rea.cas(p); if (!Rea.la(p)) return sortR(); if (S.t >= Rea.FIN) return sortR(); if (!p.vu) p.vu = 1;
  pageR(`Lit ${p.i + 1} · ${esc(c.p.name)}, ${c.p.age} ans`, `${autresR(S, p)}<div class="b-dit"><b>${esc(c.t)}</b> <small class="muted">${Rea.heure(S)}</small><p class="small">${esc(c.dos)}</p></div>${p.lim === undefined ? '<canvas id="r-scope" class="r-scope" width="560" height="200" role="img" aria-label="Scope du patient"></canvas>' : '<p class="small muted">Les alarmes sont coupées. La lumière est basse.</p>'}${logR(p)}${saisieB('Ton ordre, ce que tu examines, une question…', 'Dire')}<div class="b-puces"><button type="button" class="chip" data-m="air">${AIR[p.air]}</button><button type="button" class="chip" data-m="pse">💉 Seringues</button>${p.dial ? '<button type="button" class="chip" data-m="dial">🩸 Dialyse</button>' : ''}${p.fam.etat === 'attend' ? `<button type="button" class="chip" data-m="fam">🫂 ${c.fam.qui}</button>` : ''}</div>`, { large: 1 });
  basM(); animeScR(p); surSaisie(t => { Rea.ordre(S, p, t); sauveR(); pageLitR(p); }); $mbody.querySelectorAll('[data-m]').forEach(b => b.onclick = () => (b.dataset.m === 'fam' ? pageFamR(p) : pageMachR(p, b.dataset.m)));
}
// Une machine : des curseurs, et l'effet qui se lit ensuite sur le scope
function pageMachR(p, q, fait) {
  const S = reaG, L = Rea.reglables(p), ks = q === 'air' ? Rea.machines(p) : q === 'dial' ? (p.dial ? ['uf'] : []) : L.filter(k => ['nor', 'sed', 'nica', 'perf'].includes(k)), titre = q === 'air' ? AIR[p.air] : q === 'dial' ? '🩸 Dialyse' : '💉 Seringues et perfusion'; if (!Rea.la(p) || S.t >= Rea.FIN) return sortR();
  const val = (k, v) => String(+v.toFixed(2)).replace('.', ',') + ' ' + REA_REGL[k][1];
  pageR(`${titre} · ${esc(Rea.nom(p))}`, `${autresR(S, p)}${p.lim === undefined ? '<canvas id="r-scope" class="r-scope" width="560" height="200" role="img" aria-label="Scope du patient"></canvas>' : ''}${fait ? `<p class="r-fait" role="status">${esc(fait)}</p>` : ''}${ks.length ? `<form id="r-regl" class="r-regl">${ks.map(k => { const [t, , lo, hi, st] = REA_REGL[k]; return `<label><span>${t}<output id="o-${k}">${val(k, p.m[k])}</output></span><input type="range" name="${k}" min="${lo}" max="${hi}" step="${st}" value="${p.m[k]}"></label>`; }).join('')}<div class="row"><button class="btn primary">Valider les réglages</button>${q === 'air' && p.air === 'tube' ? '<button type="button" class="btn" data-o="Pression de plateau">Mesurer la pression de plateau</button>' : ''}${q === 'air' ? '<button type="button" class="btn" data-o="Gaz du sang">Gaz du sang</button>' : ''}</div></form>` : '<p>La machine est éteinte. Pour la brancher, donne l’ordre au lit du patient.</p>'}<div class="row"><button class="btn ghost" id="r-lit">Aller au lit</button></div>`);
  animeScR(p); const $f = document.getElementById('r-regl'); document.getElementById('r-lit').onclick = () => pageLitR(p); if (!$f) return;
  $f.oninput = e => { const k = e.target.name; if (k) document.getElementById('o-' + k).textContent = val(k, +e.target.value); };
  $f.onsubmit = e => { e.preventDefault(); const o = {}; for (const k of ks) o[k] = +$f.elements[k].value; const ch = Rea.reglerMachine(S, p, o); sauveR(); pageMachR(p, q, ch.length ? `${Rea.heure(S)}. Réglé : ${ch.join(', ')}.` : 'Rien n’a changé.'); };
  $f.querySelectorAll('[data-o]').forEach(b => b.onclick = () => { const l = Rea.ordre(S, p, b.dataset.o); sauveR(); pageMachR(p, q, l.join(' ')); });
}
function pagePosteR() {
  const S = reaG, passe = m => { Rea.attendre(S, m); sortR([`Il est ${Rea.heure(S)}.`]); };
  pageR('⏩ Poste central', `<p>Il est ${Rea.heure(S)}. Laisser passer du temps ? Une alarme, un résultat ou une visite t’arrêtera.</p><div class="row"><button class="btn primary" data-t="60">Une heure</button><button class="btn" data-t="15">Un quart d’heure</button></div><h4>Tes lits</h4><div class="i-liste">${S.lits.map(p => Rea.la(p) ? `<button class="card" data-lit="${p.i}"><b>${p.i + 1}. ${esc(Rea.nom(p))}</b> ${sonneR(p) ? '🔔' : ''}<span>${p.lim === undefined ? ligneR(p) : 'Soins de confort'}</span>${p.file.length ? `<small class="muted">En attente : ${p.file.map(x => REA_ACTES[x.id][0].toLowerCase()).join(', ')}</small>` : ''}</button>` : '').join('')}</div>`);
  $mbody.querySelectorAll('[data-t]').forEach(b => b.onclick = () => passe(+b.dataset.t)); $mbody.querySelectorAll('[data-lit]').forEach(b => b.onclick = () => pageLitR(S.lits[+b.dataset.lit]));
}
function pageFamR(p) {
  const S = reaG, c = Rea.cas(p).fam, f = p.fam; if (f.etat !== 'attend') return sortR([`${c.qui} n’est pas au salon.`]);
  pageR(`🫂 ${c.qui}, ${c.lien}`, `<p class="small muted">Pour ${esc(Rea.nom(p))}. Parle avec tes mots, comme en vrai.</p><div class="b-log" id="b-log" aria-live="polite">${(f.log.length ? f.log : [[0, c.dit]]).map(([q, t]) => `<p class="${q ? 'toi' : ''}">${esc(q ? t : /^(«|Un)/.test(t) ? t : `« ${t} »`)}</p>`).join('')}</div>${saisieB('Ce que tu lui dis…', 'Dire')}${f.n ? '<div class="row"><button class="btn" id="r-fin">Terminer l’entretien</button></div>' : ''}`);
  basM(); surSaisie(t => { Rea.famDit(S, p, t); sauveR(); pageFamR(p); }); if (f.n) document.getElementById('r-fin').onclick = () => { Rea.famFin(S, p); sortR([`Tu raccompagnes ${c.qui}.`]); };
}
function pageUrgences() {
  const S = reaG; let choix; pageR('📞 Les urgences', `<div class="b-dit"><p>« J’ai un patient qui a besoin de réanimation, tout de suite. On me dit que vous êtes pleins. Est-ce que quelqu’un peut sortir de chez vous ? »</p></div><p>Réponds avant 18 heures. Il est ${Rea.heure(S)} : tu peux raccrocher, aller voir tes patients et rappeler.</p><div class="b-puces" role="group" aria-label="Qui sort">${S.lits.filter(Rea.la).map(p => `<button type="button" class="chip" data-c="${p.i}">${esc(Rea.nom(p))} peut sortir</button>`).join('')}<button type="button" class="chip" data-c="non">Personne ne peut sortir</button></div><textarea id="i-pq" rows="3" placeholder="Pourquoi, et ce que tu proposes" aria-label="Pourquoi, et ce que tu proposes"></textarea><p class="small i-err" id="i-err" role="alert"></p><div class="row"><button class="btn primary" id="b-ok">Répondre</button></div>`);
  $mbody.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { choix = b.dataset.c; $mbody.querySelectorAll('[data-c]').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); });
  document.getElementById('b-ok').onclick = () => { const t = document.getElementById('i-pq').value.trim(); if (choix === undefined || !t) { document.getElementById('i-err').textContent = choix === undefined ? 'Choisis qui peut sortir, ou personne.' : 'Explique ta réponse.'; return; } const r = Rea.repondLit(S, choix === 'non' ? null : +choix, t); sauveR(); sortR([esc(r)]); };
}
function pageReleveR() {
  const S = reaG; pageR('🌅 La relève', `<p>Il est 8 heures. L’équipe de jour s’installe autour de la table : « On t’écoute. »</p><textarea id="i-pq" rows="7" placeholder="Pour chaque patient : le nom, le problème, ce qui a changé, ce qu’il reste à faire" aria-label="Tes transmissions">${esc(S.brouillon || '')}</textarea><div class="row"><button class="btn primary" id="b-ok">Transmettre et finir la garde</button></div>`);
  const $t = document.getElementById('i-pq'); $t.oninput = () => { S.brouillon = $t.value; sauveR(); }; document.getElementById('b-ok').onclick = () => { if (!$t.value.trim()) return $t.focus(); cloreRea($t.value.trim()); };
}
function cloreRea(txt) {
  const S = reaG; if (!S.clos) {
    closeModal(); S.clos = true; S.rel = txt; Rea.finir(S); const s = Rea.bilan(S), k = Rea.idScore(S), a = progress[k] || { best: 0, attempts: 0 }; progress[k] = { best: Math.max(a.best, s.total), attempts: a.attempts + 1, last: s.total, date: Date.now() }; store.set('progress', progress); sauveR();
    if (Cloud.loggedIn) Cloud.saveResult(k, progress[k], null).catch(e => toast('Note gardée sur l’appareil mais pas envoyée en ligne (' + e.message + ').'));
  }
  renderBilanRea();
}
// Vingt-quatre heures en deux courbes
function courbeR(p) { const l = p.hist; if (l.length < 3) return ''; const X = i => 34 + i * 250 / 24, Y = (v, a, b) => 84 - (Math.max(a, Math.min(b, v)) - a) / (b - a) * 74, t = (j, a, b) => l.map((x, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(x[j], a, b).toFixed(1)}`).join(''); return `<figure class="r-courbe"><svg viewBox="0 0 300 100" role="img" aria-label="Saturation et tension moyenne, heure par heure"><path d="M34 ${Y(65, 40, 130)}H290" class="cible"/><path d="${t(0, 70, 100)}" class="sat"/><path d="${t(1, 40, 130)}" class="pam"/><text x="2" y="${Y(65, 40, 130) + 3}">65</text><text x="34" y="98">${Rea.hh(p.t0)}</text></svg><figcaption class="small"><span class="sat">SpO2</span> <span class="pam">Tension moyenne</span></figcaption></figure>`; }
function renderBilanRea() {
  stopStation(); const S = reaG; Rea.cale(S); const b = Rea.bilan(S), n = x => x.toFixed(1).replace('.', ','), k = Rea.idScore(S), avant = { ...progress }; if (S.avantP) avant[k] = S.avantP; else delete avant[k];
  const mot = b.total >= 16 ? 'Un service tenu de main de maître 👏' : b.total >= 12 ? 'Bonne garde' : b.total >= 10 ? 'Garde difficile' : 'À refaire', L = Rea.tous(S), src = [...new Set(L.flatMap(p => REA_CAS[p.k].src))];
  const ligne = x => `<div class="b-ver ${x.f >= 0.99 ? 'ok' : x.f > 0 ? 'mi' : 'non'}"><b>${x.f >= 0.99 ? '✅' : x.f > 0 ? '🟠' : '❌'} ${esc(x.t)}</b>${x.toi ? `<p class="small muted">${esc(x.toi)}</p>` : ''}${x.rep ? `<p>${esc(x.rep)}</p>` : ''}</div>`;
  $app.innerHTML = `<div class="debrief garde bloc"><button class="btn ghost" id="home">← Retour à l'hôpital</button>
    <div class="card"><div class="score-hero"><div class="score-ring" style="--p:${Math.round(b.total * 5)};--sc:${b.total >= 14 ? 'var(--green)' : b.total >= 10 ? 'var(--amber)' : 'var(--red)'}"><div><b>${b.total.toFixed(1)}</b><span>/ 20</span></div></div><div><div class="small muted">🫁 Réanimation · ${Rea.MODES[S.mode][1]}</div><div class="verdict">${mot}</div></div></div>
      <div class="bars">${Object.entries(Rea.CATS).filter(([q]) => b.cats[q]).map(([q, [, t]]) => { const x = b.cats[q], v = 20 * x.a / x.b; return `<div class="bar-row"><span>${t}</span><div class="bar"><i style="width:${v * 5}%"></i></div><span class="pts">${n(v)}/20</span></div>`; }).join('')}</div></div>
    ${Surprises.carte(S.surp)}
    ${carteGains(Carriere.etat(avant, S.jours0 || []), maCarriere())}
    ${L.map(p => `<details class="card b-bil"><summary><h3>${esc(REA_CAS[p.k].p.name)} · ${esc(REA_CAS[p.k].t)}</h3></summary>${p.mort != null ? `<p class="small">Mort à ${Rea.hh(p.mort)}. Son décès n’enlève aucun point : ce qui compte est la façon dont il a été accompagné.</p>` : p.parti != null ? `<p class="small">Sorti·e du service à ${Rea.hh(p.parti)}.</p>` : ''}${courbeR(p)}${S.r.filter(x => x.p === `${p.i}${p.k}`).map(ligne).join('')}</details>`).join('')}
    <details class="card b-bil" open><summary><h3>🛏️ Les lits et la relève</h3></summary>${S.r.filter(x => !x.p).map(ligne).join('')}</details>
    <div class="card small muted"><p>Les machines sont simplifiées et les réponses attendues sont écrites par une IA, sans relecture par un médecin : à vérifier avec tes cours.</p><ul>${src.map(s => `<li><a href="${SOURCES_REA[s][1]}" target="_blank" rel="noopener">${SOURCES_REA[s][0]}</a></li>`).join('')}</ul></div>
    <div class="actions-row"><button class="btn primary big" id="i-new">🫁 Autre garde</button><button class="btn big" id="home2">🏥 Retour à l'hôpital</button></div></div>`;
  const sortir = () => { reaG = null; sauveR(); }; document.getElementById('home').onclick = document.getElementById('home2').onclick = () => { sortir(); renderHome(); }; document.getElementById('i-new').onclick = () => { sortir(); renderReaAccueil(); };
  const $vc = document.getElementById('voir-carriere'); if ($vc) $vc.onclick = () => { sortir(); renderCarriere(); }; window.scrollTo(0, 0);
}
