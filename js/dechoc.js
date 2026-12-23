// Déchocage (patients et ordres : js/dechoc-cas.js ; salle en 3D : js/dechoc3d.js) : une urgence vitale en temps réel. Tu diriges l'équipe en écrivant tes ordres,
// les constantes réagissent, l'équipe demande les doses qui manquent. Mode Réel : aucune aide avant le bilan. Mode Entraînement : le temps s'arrête quand tu écris, et le senior te relance.
const Dechoc = (() => {
  const MODES = { entrainement: ['🧭', 'Entraînement', 'Le temps s’arrête pendant que tu écris. Le senior te relance si tu oublies l’essentiel.'], reel: ['🎯', 'Réel', 'Le temps ne s’arrête jamais. Personne ne t’aide. Tout est repris au bilan.'] };
  const CATS = { reflexe: ['🫀', 'Gestes qui sauvent'], trait: ['💉', 'Traitements'], bilan: ['🔬', 'Examens et appels'], trans: ['🗣️', 'Diriger et transmettre'] };
  const PLACES_EQ = { ide: 2, med: 1, as: 1 }, QUI = { ide: ['Salomé', 'Karim'], med: ['Dr Solal'], as: ['Théo'] }, TERRAIN = { Salomé: 'Karim', Théo: 'Manon' }, REFAIRE = ['gluc', 'antalg', 'assis', 'jambes', 'va', 'o2'], PREVENUS = ['rea', 'cardio', 'chir', 'nephro'], NOM = id => ACTES[id][0];
  const cas = S => DECHOC_CAS[S.cas] || SAMU_CAS[S.cas], fait = (S, id) => S.faits[id] !== undefined, voie = S => fait(S, 'vvp') || fait(S, 'dio');

  // ── Lecture d'un ordre ──
  const MOTS = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, dix: 10, quinze: 15, vingt: 20, trente: 30, cent: 100, mille: 1000, demi: 0.5 };
  const norme = t => String(t).toLowerCase().replace(/œ/g, 'oe').replace(/[µμ]g/g, 'ug').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/(\d) (\d{3})(?!\d)/g, '$1$2').replace(/(\d)[,.](\d)/g, '$1.$2')
    .replace(/\?/g, ' ? . ').replace(/[;!\n]|\bpuis\b|\bensuite\b/g, ' . ').replace(/,(?!\d)|\.(?!\d)/g, ' . ').replace(/[^a-z0-9.%/+:?]+/g, ' ')
    .replace(/\bmilligrammes?\b/g, 'mg').replace(/\bmicrogrammes?\b/g, 'ug').replace(/\bgrammes?\b/g, 'g').replace(/\bmillilitres?\b/g, 'ml').replace(/\blitres?\b/g, 'l').replace(/\b(unites?|ui|u)\b/g, 'ui').replace(/\bjoules?\b/g, 'j').replace(/\bpar (kilo|kg)\b/g, '/kg').replace(/ ?\/ ?(kilos?|kg)\b/g, '/kg')
    .replace(new RegExp(`\\b(${Object.keys(MOTS).join('|')})(?= (mg|g|ml|l|ui|ug|j|ampoules?|culots?|cgr|pfc|poches?)\\b)`, 'g'), m => MOTS[m]).replace(/\bdemi (mg|g|l)\b/g, '0.5 $1').replace(/(\d)(mg|g|ml|l|ug|ui|j|cc)\b/g, '$1 $2').replace(/\bcc\b/g, 'ml').replace(/\s+/g, ' ').trim();
  const NEG = /\b(pas|jamais|aucune?|sans|inutile|evite\w*|surtout pas|contre indique\w*)\b( \w+){0,3} $/;
  const RE = Object.fromEntries(Object.entries(ACTES).map(([id, a]) => [id, new RegExp(a[1], 'g')]));
  function lire(n, sm) { // sm : ordre donné sur le terrain, avec l'équipe du SAMU // actes d'un morceau de phrase, dans l'ordre, chacun avec son bout de texte
    const l = []; for (const id in RE) { if (ACTES[id][4].sm && !sm) continue; RE[id].lastIndex = 0; const m = RE[id].exec(n); if (m) l.push({ id, a: m.index, b: m.index + m[0].length }); }
    l.sort((x, y) => x.a - y.a || y.b - x.b); const a = q => l.some(x => x.id === q), ote = q => { const i = l.findIndex(x => x.id === q); if (i >= 0) l.splice(i, 1); };
    if (a('o2') || a('bavu')) ote('isol'); if (a('gds')) { if (!/\b(culots?|transfu\w*|o neg)/.test(n)) ote('cgr'); } if (a('pl')) ote('exsu'); if (a('insu') && !/gluc|g ?(10|30)|resucr/.test(n)) ote('gluc'); if (a('dio') && !/\bou\b|\bveineuse/.test(n)) ote('vvp'); if (a('salbu') && !/oxygene|o2/.test(n) && a('adre')) ote('salbu'); if (a('sng') || a('sonde')) { ote('va'); }
    if (sm) { if (a('coupe')) ote('chauffe'); if (a('aerer') || a('vni')) ote('bavu'); if (a('dasri')) ote('exsu'); if (a('renfort')) { ote('rea'); ote('histo'); } if (a('proche')) ote('histo'); if (a('coq') || a('garrot')) ote('attelle'); if (a('glucagon') || a('boire')) ote('gluc'); if (a('co') && !/oxygene|o2|masque/.test(n)) ote('o2'); if (a('refroid')) ote('rempl'); if (a('comp') && /pas|sans/.test(n) === false && a('garrot')) ote('comp'); }
    return l.filter(x => !NEG.test(n.slice(0, x.a))).map((x, i, t) => ({ id: x.id, apres: n.slice(x.a, t[i + 1] ? t[i + 1].a : n.length), avant: n.slice(i ? t[i - 1].b : 0, x.a), tout: n }));
  }
  function dose(x) { // { v en mg, ml, ui ou nombre ; u ; kg ; voie }
    const cherche = t => { const m = /(\d+(?:\.\d+)?) ?(mg|g|ug|ml|l|ui|j|ampoules?|culots?|cgr|pfc|poches?)\b(?! ?\/ ?(?:min|h))( ?\/kg)?/.exec(t); if (!m) return null; let v = +m[1], u = m[2]; if (u === 'g') { v *= 1000; u = 'mg'; } if (u === 'ug') { v /= 1000; u = 'mg'; } if (u === 'l') { v *= 1000; u = 'ml'; } if (/^(culot|cgr|pfc|poche|ampoule)/.test(u)) u = 'n'; return { v, u, kg: !!m[3] }; };
    const d = cherche(x.apres) || cherche(x.avant) || {}, t = x.apres + ' ' + x.avant;
    if (d.v === undefined && (x.id === 'cgr' || x.id === 'pfc')) { const q = /(\d+) $/.exec(x.avant); if (q) { d.v = +q[1]; d.u = 'n'; } }
    d.voie = /\b(aerosol\w*|nebulis\w*)\b/.test(t) ? 'AER' : /\b(im|intra ?musculaire|muscle|cuisse|deltoide)\b/.test(t) ? 'IM' : /\b(sc|sous cutane\w*)\b/.test(t) ? 'SC' : /\b(iv|ivd|ivl|ivse|intra ?veineu\w*|bolus|io|veine)\b/.test(t) ? 'IV' : null; d.cont = /\b(seringue|pse|ivse|continu\w*|mg ?\/ ?h|ug ?\/|gamma)/.test(t); return d;
  }
  const BZD = [[/clonazepam|rivotril/, 'Clonazépam', 0.5, 1.5, 'IV'], [/midazolam|hypnovel|buccolam/, 'Midazolam', 5, 10, 'IM'], [/diazepam|valium/, 'Diazépam', 5, 10, 'IV'], [/lorazepam/, 'Lorazépam', 2, 4, 'IV']];
  const joli = (d, u) => `${String(+d.v.toFixed(3)).replace('.', ',')} ${u || d.u}${d.kg ? ' par kilo' : ''}`;

  // Ce qui manque à une prescription : { q: question } ou { confirme: phrase, faute } ou rien
  function verifie(S, id, d, txt) {
    const p = cas(S).p.poids, tot = d.kg ? d.v * p : d.v, tour = v => ({ IM: 'dans le muscle', IV: 'dans la veine', AER: 'en aérosol', SC: 'sous la peau' }[v]), faute = (l, pq) => ({ faute: [l, 1.5, pq] });
    if (id === 'adre') {
      if (d.voie === 'AER' || d.cont) return null; if (d.v === undefined || d.u !== 'mg') return { q: S.arret ? 'Quelle dose d’adrénaline ?' : 'Quelle dose d’adrénaline, et par quelle voie ?' };
      if (!S.arret && !d.voie) return { q: 'Par quelle voie, l’adrénaline ?' }; if (S.arret && !d.voie) d.voie = 'IV';
      const ok = S.arret ? d.voie === 'IV' && tot >= 0.9 && tot <= 1.1 : d.voie === 'IM' ? tot >= 0.25 && tot <= 0.65 : true;
      return ok ? null : { confirme: `${joli(d)} d’adrénaline ${tour(d.voie)}, tu confirmes ?`, ...faute(`Adrénaline ${joli(d)} ${tour(d.voie)}`, S.arret ? 'Pendant l’arrêt : 1 mg dans la veine ou en intra-osseux.' : 'Dans le muscle : 0,01 mg/kg, 0,5 mg au plus.') };
    }
    if (id === 'bzd') { const b = BZD.find(q => q[0].test(txt)); if (!b) return { q: 'Laquelle, quelle dose, et par quelle voie ?' }; d.nom = b[1]; if (d.v === undefined || d.u !== 'mg') return { q: `Quelle dose de ${b[1].toLowerCase()} ?` }; if (!d.voie) { if (b[1] === 'Midazolam') return { q: 'Le midazolam, par quelle voie ?' }; d.voie = b[4]; } return tot >= b[2] * 0.95 && tot <= b[3] * 1.05 ? null : { confirme: `${joli(d)} de ${b[1].toLowerCase()}, tu confirmes ?`, ...faute(`${b[1]} ${joli(d)}`, 'Clonazépam 1 mg (0,015 mg/kg), midazolam 10 mg dans le muscle, diazépam 10 mg.') }; }
    const r = ACTES[id][4].dose; if (!r) return null; if (id === 'ame' && d.v !== undefined && d.u === 'mg' && !d.kg) return tot >= 10 * p && tot <= 4600 ? null : { confirme: `${joli(d)}, tu confirmes ?`, ...faute(`${NOM(id)} : ${joli(d)}`, 'Dose de charge selon le poids : lévétiracétam 30 à 60 mg/kg, fosphénytoïne 20 mg/kg, valproate 40 mg/kg, phénobarbital 15 mg/kg.') };
    if (id === 'amio' && /xylo|lido/.test(txt)) d.nom = 'Lidocaïne';
    if (d.v === undefined || d.u !== r.u) return { q: r.q || `Quelle dose${id === 'ame' ? ' ? Il pèse ' + p + ' kilos' : ''} ?`.replace('kilos ?', 'kilos.') };
    const bon = d.kg && r.kg ? d.v >= r.kg[0] && d.v <= r.kg[1] : r.min === undefined || (tot >= r.min && tot <= r.max); d.tot = tot;
    return bon ? null : { confirme: `${joli(d)}, tu confirmes ?`, ...faute(`${NOM(id)} : ${joli(d)}`, r.dit ? r.dit : r.min === undefined ? 'Dose de charge selon le poids.' : r.u === 'ml' ? 'Par 250 à 500 mL, à renouveler après avoir regardé le patient.' : `Dose attendue : ${r.min === r.max ? r.min / 1000 + ' g' : r.min >= 1000 ? r.min / 1000 + ' g' : r.max + ' mg'}.`) };
  }

  // ── Journal ──
  const dit = (S, qui, txt, plus = {}) => { if (S.sm && TERRAIN[qui]) qui = TERRAIN[qui]; S.log.push({ t: Math.round(S.t), qui, txt, ...plus }); if (S.log.length > 160) S.log.splice(0, S.log.length - 160); };
  const inf = S => S.sm ? 'Karim' : QUI.ide[S.log.length % 2];
  const faute = (S, l) => { if (!S.fautes.some(x => x[0] === l[0])) S.fautes.push(l); };

  function nouveau(id, mode, sm) {
    const c = DECHOC_CAS[id] || SAMU_CAS[id], S = { cas: id, mode, t: 0, v: { ...c.v }, rythme: c.rythme || 'SINUS', faits: { ...(c.faits || {}) }, nb: {}, der: {}, file: [], attente: null, log: [], x: { ...(c.x || {}) }, une: {}, texte: '', arret: null, mce: null, mceTot: 0, sansMce: c.noflow0 || 0, chocs: [], chocsOk: 0, reprises: [], adres: [], adresIM: [], adreIVpouls: 0, bzds: [], volume: 0, atbOk: false, atbT: null, racsT: null, apresRacs: {}, fautes: [], tr: null, clos: false };
    if (c.arret) S.arret = { rythme: c.arret, t0: 0 }; if (sm) S.sm = sm; else dit(S, 'Transmission', c.dit); return S;
  }

  // ── Ordres ──
  const demande = (S, id, d, q, plus = {}) => { S.attente = { id, d, ...plus }; dit(S, inf(S), q); };
  function lancer(S, id, d = {}) {
    const a = ACTES[id], c = cas(S), o = a[4]; if (S.sm && !Samu.dispo(S, id)) return; if (!o.rep && fait(S, id) && !(S.sm && REFAIRE.includes(id))) return dit(S, inf(S), `${NOM(id)} : c’est déjà fait.`); if (S.file.some(x => x.id === id && !o.rep)) return dit(S, inf(S), `${NOM(id)} : c’est en cours.`); if (S.file.filter(x => x.id === id).length > 1) return;
    if (c.ordre) c.ordre(S, id); const iv = (o.iv || (id === 'atb' && !d.voie) || (d.voie === 'IV' && ACTES[id][4].dose)) && d.voie !== 'IM' && d.voie !== 'AER' && d.voie !== 'SC', bloque = iv && !voie(S);
    S.file.push({ id, d, reste: a[2], iv: !!iv, actif: false }); const acc = { ide: 'D’accord', med: 'Je m’en occupe', as: 'Ça marche' }[a[3]];
    dit(S, a[3] === 'ide' ? inf(S) : QUI[a[3]][0], bloque ? (S.file.some(x => x.id === 'vvp' || x.id === 'dio') ? `${NOM(id)} : je le passe dès que la voie est posée.` : `${NOM(id)} : c’est prêt, mais je n’ai pas de voie.`) : `${acc}. ${d.nom || NOM(id)}${d.v !== undefined && d.u !== 'n' ? ', ' + joli(d) : ''}.`);
  }
  function traite(S, x) {
    const d = x.d || dose(x), dem = (cas(S).demande || {})[x.id];
    if (dem) { const oui = new RegExp(dem[1]).test(x.tout || ''), non = new RegExp(dem[2]).test(x.tout || ''); if (!oui && !non) return demande(S, x.id, d, dem[0], { cote: true }); if (non) { faute(S, [NOM(x.id) + ' : mauvais côté', 2.5, dem[3]]); if (x.id !== 'vvp') return dit(S, QUI.med[0], `${NOM(x.id)} à gauche… rien ne change. Ce n’est pas le bon côté.`); } }
    const v = verifie(S, x.id, d, x.apres + ' ' + x.avant + ' ' + (d.txt || '')); if (v && v.q) { d.txt = x.apres + ' ' + x.avant; return demande(S, x.id, d, v.q); } if (v && v.confirme) return demande(S, x.id, d, v.confirme, { faute: v.faute }); lancer(S, x.id, d);
  }
  const OUI = /\b(oui|ouais|confirme\w*|c est ca|vas y|allez y|go|ok|exact\w*|affirmatif)\b/, NON = /\b(non|annule\w*|stop|attends?|laisse|plutot)\b/, HABITUEL = /\b(protocole|habituel\w*|sais pas|normale?|adulte|standard)\b/;
  function repond(S, n) { // l'équipe attend une réponse
    const w = S.attente, id = w.id; if (id === 'choc') { S.attente = null; if (OUI.test(n) || /ecart|recul|choque|personne ne touche/.test(n)) { choc(S, { j: w.d.j, sync: false, ecarte: true }); return true; } return false; }
    const l = lire(n, !!S.sm); if (l.length && !l.some(x => x.id === id) && !dose({ apres: n, avant: '' }).voie && !/\d/.test(n)) return false;
    if (w.faute) { const neuf = dose({ apres: n, avant: '' }); if (neuf.v !== undefined || (neuf.voie && neuf.voie !== w.d.voie)) { S.attente = null; traite(S, { id, d: { ...w.d, ...Object.fromEntries(Object.entries(neuf).filter(([, q]) => q !== undefined && q !== null)) }, apres: w.d.txt || '', avant: '', tout: '' }); return true; } if (NON.test(n)) { S.attente = null; dit(S, inf(S), 'D’accord, j’attends la bonne dose.'); return true; } if (OUI.test(n)) { S.attente = null; faute(S, w.faute); lancer(S, id, w.d); return true; } return false; }
    if (w.cote) { const dem = cas(S).demande[id], ok = new RegExp(dem[1]).test(n) || new RegExp(dem[2]).test(n); if (!ok) return false; S.attente = null; traite(S, { id, d: w.d, apres: '', avant: '', tout: n }); return true; }
    const neuf = dose({ apres: n, avant: '' }), num = /^\D{0,14}(\d+(?:\.\d+)?)\D{0,12}$/.exec(n); if (neuf.v === undefined && num && w.d.v === undefined) { neuf.v = +num[1]; neuf.u = (ACTES[id][4].dose || {}).u; } const bz = id === 'bzd' && BZD.some(b => b[0].test(n));
    if (neuf.v === undefined && !neuf.voie && !bz) { if (HABITUEL.test(n)) { S.attente = null; S.fautes.push([`${NOM(id)} : dose choisie par l’infirmière`, 1, 'C’est à toi de donner la dose et la voie.']); const defaut = { adre: S.arret ? { v: 1, u: 'mg', voie: 'IV' } : { v: 0.5, u: 'mg', voie: 'IM' }, bzd: { v: 1, u: 'mg', voie: 'IV', nom: 'Clonazépam' }, amio: { v: 300, u: 'mg' }, txa: { v: 1000, u: 'mg' }, atb: { v: 2000, u: 'mg' }, rempl: { v: 500, u: 'ml', tot: 500 }, ame: { v: 40 * cas(S).p.poids, u: 'mg' } }[id]; dit(S, inf(S), 'Je prends la dose du protocole.'); lancer(S, id, defaut); return true; } return false; }
    S.attente = null; const d = { ...w.d }; for (const k in neuf) if (neuf[k] !== undefined && neuf[k] !== null && neuf[k] !== false) d[k] = neuf[k]; traite(S, { id, d, apres: (w.d.txt || '') + ' ' + n, avant: '', tout: '' }); return true;
  }
  const MASSE = /\bmass(e|es|er|ez|age|ons)\b|\bmce\b|\brcp\b|\bcompressions?\b|\breanimation cardio\w*|\b(on )?reprend\w*\b|\bcontinue\w*\b/, ARRETE = /\b(stop|arrete\w*|arret|pause|suspend\w*|interromp\w*)( \w+){0,3} (mass\w*|mce|rcp|compressions?)\b|\banalys\w*|\b(verifi\w*|regard\w*|quel|voir)( \w+){0,3} (rythme|scope|trace)\b|^stop$/, CHOC = /\bchoqu\w*|\bdefibrill(e|er|ez|ons|ation)\b|\bcharge\w*\b(?! (virale|en))|\bchoc\b(?! (hemo|sept|ana|cardio|hypo|disti))|\bdelivre\w*/, RELAIS = /\brelai\w*|\brelaye\w*|\b(change\w*|remplace\w*)( \w+){0,3} masseur/;
  function ordre(S, brut) {
    if (S.clos) return; dit(S, 'toi', brut); const n = norme(brut); S.texte += ' ' + n; const c = cas(S);
    if (!S.annonce && new RegExp(c.tr.d[1]).test(n) && !/\?/.test(n)) S.annonce = S.t || 1;
    if (S.attente && repond(S, n)) return; const anc = S.attente; S.attente = null; let compris = false;
    // « adrénaline, 1 mg, dans la veine » : un morceau sans ordre complète le précédent ; un même acte n'est lancé qu'une fois par phrase
    const segs = [], dits = new Set(); for (const x of n.split(' . ').map(q => q.trim()).filter(Boolean)) { if (segs.length && !lire(x, !!S.sm).length && !MASSE.test(x) && !CHOC.test(x) && !ARRETE.test(x)) segs[segs.length - 1] += ' ' + x; else segs.push(x); }
    for (const seg of segs) {
      if (ARRETE.test(seg)) { compris = true; stopMce(S); } else if (RELAIS.test(seg)) { compris = true; if (S.mce) { S.mce.depuis = S.t; dit(S, QUI.as[0], 'Relais pris, on continue.'); } else masser(S); } else if (MASSE.test(seg) && !(S.sm && !S.arret && lire(seg, true).length) && !NEG.test(seg.slice(0, seg.search(MASSE)))) { compris = true; masser(S); }
      if (CHOC.test(seg) && !NEG.test(seg.slice(0, seg.search(CHOC)))) { compris = true; const j = /(\d{2,3}) ?j?\b/.exec(seg); if (/ecart|recul|personne ne touche/.test(n)) choc(S, { j: j ? +j[1] : 200, sync: /(?<!non )\bsynchro/.test(seg), ecarte: true }); else { S.attente = { id: 'choc', d: { j: j ? +j[1] : 200 } }; dit(S, inf(S), `Chargé à ${j ? j[1] : 200} joules. J’envoie ?`); } }
      for (const x of lire(seg, !!S.sm)) { compris = true; if (dits.has(x.id) || (x.id === 'plaq' && dits.has('bio'))) continue; dits.add(x.id); traite(S, x); }
    }
    if (!compris && (S.annonce !== undefined && new RegExp(c.tr.d[1]).test(n))) { dit(S, inf(S), 'Entendu. On fait quoi ?'); compris = true; }
    if (!compris) { if (anc) S.attente = anc; dit(S, inf(S), /\b(merci|bravo|super)\b/.test(n) ? 'De rien.' : S.sm && /\brassur\w*|\bexplique\w*|\bcalme\w*/.test(n) ? 'Je lui parle, je lui explique ce qu’on fait.' : anc ? 'Je n’ai pas compris. Redis-moi la dose et la voie.' : 'Je n’ai pas compris. Tu veux quoi exactement ?'); }
  }

  // ── Arrêt cardiaque ──
  function masser(S) {
    if (!S.arret) return dit(S, QUI.as[0], S.racsT ? 'Il a un pouls, on ne masse plus.' : 'Il a un pouls. Je ne masse pas.'); if (S.mce) return dit(S, QUI.as[0], 'Je continue, 110 par minute.');
    S.mce = { depuis: S.t }; if (S.mce1 === undefined) S.mce1 = S.t; if (S.apresChoc !== undefined && S.apresChoc !== null) { S.reprises.push(S.t - S.apresChoc); S.apresChoc = null; } dit(S, QUI.as[0], 'Je masse.');
  }
  const NOMR = { FV: 'le tracé tremble, sans aucun complexe', ASYS: 'le tracé est plat', AESP: 'des complexes réguliers, mais pas de pouls' };
  function stopMce(S) { if (!S.arret) return dit(S, inf(S), 'Il n’est pas massé.'); if (S.mce) { S.mceTot += S.t - S.mce.depuis; S.mce = null; S.pause0 = S.t; dit(S, QUI.as[0], 'J’arrête de masser.'); } dit(S, inf(S), fait(S, 'mon') ? `Sur le scope : ${NOMR[S.arret.rythme]}.` : 'Je ne vois rien, il n’est pas scopé.'); }
  function choc(S, { j = 200, sync = false, ecarte = true }) {
    if (!fait(S, 'mon')) { if (S.sm && !Samu.dispo(S, 'mon')) return false; dit(S, inf(S), S.sm ? 'Notre scope n’est pas encore branché. Je le branche.' : 'Les électrodes ne sont pas collées. Je les pose.'); if (!S.file.some(x => x.id === 'mon')) S.file.push({ id: 'mon', d: {}, reste: ACTES.mon[2], actif: false }); return false; }
    if (!ecarte) faute(S, ['Choc sans écarter l’équipe', 1.5, 'On annonce le choc, on regarde autour de soi, puis on appuie. L’oxygène est éloigné.']);
    if (!S.arret) { faute(S, ['Choc chez un patient qui a un pouls', 3, 'Ce rythme ne se choque pas.']); dit(S, inf(S), 'Le choc est parti. Il avait un pouls !'); return true; }
    if (S.arret.rythme !== 'FV') { faute(S, ['Choc sur un rythme non choquable', 1.5, 'Asystolie ou activité sans pouls : on masse, on donne l’adrénaline, on cherche la cause.']); dit(S, inf(S), 'Choc délivré. Rien ne change.'); if (S.mce) { S.mceTot += S.t - S.mce.depuis; S.mce = null; } S.apresChoc = S.t; return true; }
    if (sync) { faute(S, ['Défibrillateur en mode synchronisé', 1, 'En fibrillation ventriculaire, l’appareil cherche un QRS et n’envoie rien.']); dit(S, inf(S), 'L’appareil ne part pas : il est en mode synchronisé.'); return false; }
    if (S.apresChoc !== undefined && S.apresChoc !== null) S.reprises.push(99); const d = S.chocs.length ? S.t - S.chocs[S.chocs.length - 1] : 999, faible = j < 120; if (S.mce) { S.mceTot += S.t - S.mce.depuis; S.mce = null; }
    S.chocs.push(S.t); S.apresChoc = S.t; if (faible) faute(S, [`Choc à ${j} joules`, 1, 'Chez l’adulte, en biphasique : 150 à 200 J pour le premier choc, puis au moins autant.']); if (d < 80) faute(S, ['Chocs trop rapprochés', 1, 'Deux minutes de massage entre deux chocs.']); if (!faible && d >= 80) S.chocsOk++;
    dit(S, inf(S), `Choc délivré, ${j} joules.`, { choc: true }); if (cas(S).racs(S)) S.racsPret = 35; return true;
  }
  function arret(S, r) { S.arret = { rythme: r, t0: S.t }; S.arret0 = S.arret0 || S.t; S.racsPret = null; dit(S, 'Karim', 'Je n’ai plus de pouls !', { grave: true }); faute(S, ['Arrêt cardiaque pendant la prise en charge', 3, 'Le geste qui sauve est arrivé trop tard.']); }

  // ── Fin d'un acte ──
  function termine(S, e) {
    const { id, d } = e, a = ACTES[id], c = cas(S), qui = a[3] === 'ide' ? inf(S) : QUI[a[3]][0]; S.nb[id] = (S.nb[id] || 0) + 1; if (!fait(S, id)) S.faits[id] = S.t; S.der[id] = S.t; S.info = null;
    if (id === 'rempl') { S.volume += d.tot || (d.kg ? d.v * c.p.poids : d.v) || 500; if (S.racsT) S.apresRacs.rempl = S.apresRacs.rempl || S.t; }
    if (id === 'adre') { if (d.voie === 'AER') { S.nb.adre--; } else if (d.voie === 'IM') S.adresIM.push(S.t); else if (S.arret) S.adres.push(S.t); else if (!d.cont) { S.adreIVpouls++; dit(S, inf(S), 'La tension monte d’un coup, il y a des extrasystoles partout.'); } dit(S, qui, `Adrénaline ${d.voie === 'AER' ? 'en aérosol' : joli(d)}${d.voie === 'IM' ? ', dans la cuisse' : ''} : c’est fait, il est ${heure(S)}.`); }
    else if (id === 'bzd') { S.bzds.push(S.t); dit(S, qui, `${d.nom || 'Benzodiazépine'} ${joli(d)} : c’est fait.`); } else if (id === 'amio') dit(S, qui, `${d.nom || 'Amiodarone'} ${joli(d)} : c’est passé.`);
    if (id === 'atb') { S.atbOk = true; if (S.atbT === null) S.atbT = S.t; } if (id === 'cgr' || id === 'pfc') d.q = d.v && d.u === 'n' ? d.v : 2; if (id === 'mon' && S.arret) S.montre = true;
    if (c.effet) c.effet(S, id, d.q, d);
    if (a[4].ex) { let r = (c.ex || {})[id]; if (typeof r === 'function') r = r(S); r = r || 'Rien de particulier.'; if (typeof r === 'object') dit(S, qui, r.t, { ecg: r.ecg, exam: NOM(id) }); else dit(S, qui, r, { exam: NOM(id) }); } else if (S.info) dit(S, qui, S.info); else if (S.sm && PREVENUS.includes(id)) dit(S, qui, 'C’est transmis à la régulation, l’équipe de l’hôpital est prévenue.'); else if (a[4].fait && !['adre', 'bzd', 'amio'].includes(id)) dit(S, qui, a[4].fait);
    if (['atrop'].includes(id) && S.cas === 'hyperk') dit(S, inf(S), 'La fréquence ne bouge pas.');
  }

  // ── Le temps passe ──
  const O = S => ({ arret: r => arret(S, r), une: (k, txt) => { if (S.une[k]) return; S.une[k] = 1; const m = /^(\S+) : « (.*) »$/.exec(txt); dit(S, m ? m[1] : 'Salomé', m ? m[2] : txt, { grave: true }); }, dit: txt => { const m = /^(\S+) : « (.*) »$/.exec(txt); dit(S, m ? m[1] : 'Salomé', m ? m[2] : txt); } });
  function tick(S, dt) {
    if (S.clos) return; S.t += dt; const c = cas(S), pris = { ide: 0, med: 0, as: 0 }; for (const e of S.file) if (e.actif) pris[ACTES[e.id][3]]++;
    for (const e of S.file) { const q = ACTES[e.id][3]; if (!e.actif && pris[q] < (S.sm ? 1 : PLACES_EQ[q]) && !(e.iv && !voie(S)) && !(S.sm && Samu.manque(S, e.id))) { e.actif = true; pris[q]++; } if (e.actif) e.reste -= dt; } const finis = S.file.filter(e => e.reste <= 0); S.file = S.file.filter(e => e.reste > 0); finis.forEach(e => termine(S, e));
    if (S.sm) Samu.tick(S, dt, O(S)); if (c.pas) c.pas(S, dt, O(S));
    if (S.arret) {
      if (!S.mce) { S.sansMce += dt; if (S.arret.rythme !== 'FV' || S.chocs.length) { if (S.t - (S.pause0 || S.arret.t0) > 25 && S.apresChoc == null) S.pauseLongue = true; } } else S.pause0 = null;
      if (S.racsPret === undefined || S.racsPret === null) { if (S.arret.rythme !== 'FV' && S.adres.some(x => x >= S.arret.t0) && S.mceTot + (S.mce ? S.t - S.mce.depuis : 0) > 90 && c.racs(S)) S.racsPret = 20; } else if (S.mce) { S.racsPret -= dt; if (S.racsPret <= 0) { S.mceTot += S.t - S.mce.depuis; S.mce = null; S.arret = null; S.racsT = S.t; S.rythme = 'SINUS'; Object.assign(S.v, c.vit(S)); dit(S, 'Salomé', 'Le CO2 remonte d’un coup. J’ai un pouls !'); } }
      if (S.arret) { Object.assign(S.v, { fc: 0, pas: 0, pad: 0, fr: 0, spo2: 0 }); if (S.t - S.arret.t0 > 960 || S.sansMce > 330) { dit(S, 'Dr Solal', 'Je reprends la main. Va écrire tes transmissions.', { grave: true }); S.releve = true; } }
    } else { const b = c.vit(S), k = 1 - Math.exp(-dt / 25); for (const q in b) S.v[q] += (b[q] - S.v[q]) * (c.freine && c.freine[q] ? 1 - Math.exp(-dt / c.freine[q]) : k); }
    if (S.t > c.duree + (S.racsT ? 420 : 0) && !(S.sm && S.sm.phase !== 'lieu')) { if (!S.releve) dit(S, 'Dr Solal', S.sm ? 'On ne peut plus attendre ici. On part.' : 'La réanimation est là. Fais tes transmissions.'); S.releve = true; }
    if (S.mode === 'entrainement') for (const [id, , lib, lim, pts] of c.att) if (pts >= 2 && !S.une['aide' + id]) { const A = att(S, id), tard = lim ? S.t > lim * 1.3 && (S.racsT || !['ecg', 'cardio', 'tension'].includes(id) || !c.arret) && !(c.arret && ['cardio'].includes(id) && S.t - S.racsT < 240) : (id === 'adre' || id === 'amio') && S.chocs.length > 2 && S.t - S.chocs[2] > 70; if (A === null && tard && !S.file.some(e => e.id === id || (id === 'adreim' && e.id === 'adre'))) { S.une['aide' + id] = 1; dit(S, 'Dr Solal', `Il manque quelque chose d’important. Pense à : ${lib.charAt(0).toLowerCase() + lib.slice(1)}.`, { aide: true }); } }
  }
  const heure = S => { const m = (S.sm ? cas(S).h + Math.floor((S.sm.avant + S.t) / 60) : 20 * 60 + 12 + Math.floor(S.t / 60)) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')} h ${String(m % 60).padStart(2, '0')}`; };
  function att(S, id) { const a = cas(S).att.find(x => x[0] === id); return a[6] ? a[6](S) ?? null : S.faits[id] ?? null; }

  // ── Transmission et bilan ──
  function transmettre(S, { diag = '', soins = '', suite = '' }) { S.tr = { diag, soins, suite }; clore(S); }
  function clore(S) { S.clos = true; S.fin = S.t; }
  function bilan(S) {
    const c = cas(S), l = [], min = t => t < 60 ? `${Math.round(t)} s` : `${Math.floor(t / 60)} min${Math.round(t % 60) ? ' ' + String(Math.round(t % 60)).padStart(2, '0') : ''}`;
    for (const [id, cat, lib, lim, pts, pq] of c.att) { const x = att(S, id), f = x === null ? 0 : typeof x === 'object' ? x.f : !lim || x <= lim ? 1 : x <= lim * 2 ? 0.6 : 0.3; l.push({ cat, t: lib, pts, f, toi: x === null ? 'Pas fait' : typeof x === 'object' ? (f >= 0.99 ? 'Fait au bon moment' : 'Fait, pas au bon moment') : `Fait à ${min(x)}${lim ? ` (attendu avant ${min(lim)})` : ''}`, rep: pq }); }
    if (c.arret || S.arret0) { const tot = S.mceTot + S.sansMce - (c.noflow0 || 0), r = tot > 0 ? S.mceTot / tot : 0; l.push({ cat: 'reflexe', t: 'Massage presque sans interruption', pts: 1.5, f: r >= 0.8 ? 1 : r >= 0.6 ? 0.6 : r >= 0.4 ? 0.3 : 0, toi: `Massage pendant ${Math.round(100 * r)} % du temps`, rep: 'On vise plus de 80 % : pauses de moins de 5 secondes pour choquer ou lire le rythme.' }); }
    const T = S.tr || {}, d = c.tr.d, re = s => new RegExp(s), nd = norme(T.diag || ''), k = d.slice(1).filter(r => re(r).test(nd)).length / (d.length - 1), ns = norme(T.suite || ''), ds = new Set(lire(norme(T.soins || '').replace(/ \. /g, ' '), !!S.sm).map(x => x.id)); if (MASSE.test(norme(T.soins || ''))) ds.add('mce'); if (CHOC.test(norme(T.soins || ''))) ds.add('choc'); const vrais = [...ds].filter(x => x === 'mce' ? S.mce1 !== undefined : x === 'choc' ? S.chocs.length : fait(S, x)).length;
    const dite = t => t && t.trim() ? `« ${t.trim()} »` : 'Rien';
    l.push({ cat: 'trans', t: 'Problème annoncé à l’équipe', pts: 1, f: S.annonce ? 1 : 0, toi: S.annonce ? `Dit à ${min(S.annonce)}` : 'Pas dit à voix haute', rep: 'Une phrase suffit : toute l’équipe sait alors où elle va.' }); if (S.sm) l.push(...Samu.lignes(S));
    l.push({ cat: 'trans', t: 'Diagnostic transmis', pts: 2, f: k, toi: dite(T.diag), rep: d[0] + '.' }, { cat: 'trans', t: 'Soins transmis', pts: 1.5, f: Math.min(1, vrais / 3), toi: dite(T.soins), rep: 'Au moins trois soins faits, avec les doses et les heures.' }, ...S.sm ? [] : [{ cat: 'trans', t: 'Suite proposée', pts: 1.5, f: re(c.tr.s[1]).test(ns) ? 1 : 0, toi: dite(T.suite), rep: c.tr.s[0] + '.' }]);
    const err = [...c.err.filter(e => e[3](S)).map(e => [e[0], e[1], e[2]]), ...S.fautes, ...(S.pauseLongue ? [['Massage arrêté trop longtemps', 1, 'Plus de 10 secondes sans massage : le cerveau et les coronaires ne reçoivent plus rien.']] : [])];
    const cats = {}; let a = 0, b = 0; for (const x of l) { const q = cats[x.cat] = cats[x.cat] || { a: 0, b: 0, l: [] }; q.a += x.f * x.pts; q.b += x.pts; q.l.push(x); a += x.f * x.pts; b += x.pts; }
    const perdu = err.reduce((s, e) => s + e[1], 0); return { cats, err, total: Math.max(0, Math.round(200 * Math.max(0, a - perdu) / b) / 10) };
  }
  const idScore = S => `${S.sm ? 'sm' : 'dz'}~${S.cas}~${S.mode}`, estDz = id => id.startsWith('dz~'), estSm = id => id.startsWith('sm~'), xp = (id, p) => Math.round(p.best * (id.endsWith('~reel') ? 6 : 4)) + (p.best >= 10 ? 10 * Math.min(10, (p.attempts || 1) - 1) : 0);
  return { MODES, CATS, NOM, norme, lire, dose, nouveau, ordre, choc, masser, stopMce, tick, heure, att, voie, fait, transmettre, clore, bilan, idScore, estDz, estSm, dit, inf, fauteDe: faute, xp };
})();

// ───────── Scope : la même image sert à l'écran et dans la salle ─────────
function dessineScopeDz(cv, S, h) { // h : horloge de l'écran, en secondes
  const g = cv.getContext('2d'), W = cv.width, H = cv.height, on = Dechoc.fait(S, 'mon'), a = S.arret, m = !!S.mce, v = S.v, G = W * 0.7; g.fillStyle = '#071012'; g.fillRect(0, 0, W, H);
  const police = (t, w = 700) => { g.font = `${w} ${t}px system-ui, sans-serif`; }; g.textBaseline = 'middle'; g.textAlign = 'left';
  if (!on) { g.fillStyle = '#5d7a7d'; police(H * 0.09, 600); g.textAlign = 'center'; g.fillText('Patient non branché', W / 2, H / 2); return; }
  const bosse = (x, c, l, y) => y * Math.exp(-(((x - c) / l) ** 2)), per = 60 / Math.max(20, v.fc || 60);
  const ecg = t => { // tracé selon le rythme ; le massage le brouille
    if (m) return 0.55 * Math.sin(t * 11.5) + 0.16 * Math.sin(t * 23 + 1); if (a && a.rythme === 'FV') return 0.34 * Math.sin(t * 31 + 2 * Math.sin(t * 2.3)) + 0.24 * Math.sin(t * 43 + 1.7 * Math.sin(t * 3.1)) + 0.12 * Math.sin(t * 19); if (a && a.rythme === 'ASYS') return 0.02 * Math.sin(t * 1.7);
    const p = a ? 60 / 42 : per, x = (t % p + p) % p; if (S.rythme === 'HYPERK' && !a) return bosse(x, 0.16, 0.055, 0.75) - bosse(x, 0.27, 0.05, 0.35) + bosse(x, 0.52, 0.075, 0.72); return bosse(x, 0.1, 0.022, 0.12) - bosse(x, 0.2, 0.008, 0.12) + bosse(x, 0.22, 0.011, 1) - bosse(x, 0.245, 0.01, 0.25) + bosse(x, 0.42, 0.04, 0.22); };
  const pouls = t => { if (a) return m ? 0.35 * Math.max(0, Math.sin(t * 11.5)) : 0; const x = (t % per + per) % per; return bosse(x, 0.34, 0.09, 0.8) + bosse(x, 0.54, 0.09, 0.3); }, iot = Dechoc.fait(S, 'iot') || Dechoc.fait(S, 'bavu'), rr = a ? 6 : 60 / Math.max(8, v.fr || 14), co2 = t => { if (!iot && a) return 0; const x = (t % rr + rr) % rr / rr; return x > 0.45 && x < 0.9 ? (a ? (m ? 0.35 : 0.15) : 0.85) : 0; };
  const vitesse = 4, bal = h % vitesse / vitesse; // balayage sur 4 secondes
  for (const [y, amp, col, fn] of [[0.27, 0.2, '#4fe39a', ecg], [0.62, 0.16, '#5ec8ff', pouls], [0.93, 0.12, '#ffd75e', co2]]) { g.strokeStyle = col; g.lineWidth = Math.max(1.5, H / 130); g.beginPath(); let leve = true; for (let i = 0; i <= 240; i++) { const x = i / 240, dt = x <= bal ? bal - x : bal - x + 1; if (dt > 0.96) { leve = true; continue; } const Y = H * (y - amp * fn(h - dt * vitesse)); g[leve ? 'moveTo' : 'lineTo'](x * G, Y); leve = false; } g.stroke(); }
  const val = (y, col, nom, t, gros = 0.19) => { g.fillStyle = col; police(H * 0.062, 600); g.fillText(nom, G + W * 0.02, H * (y - 0.115)); police(H * gros); let s = H * gros; while (g.measureText(t).width > W * 0.27) police(s *= 0.93); g.fillText(t, G + W * 0.02, H * y); }, r = x => String(Math.round(x));
  val(0.2, '#4fe39a', 'FC', a ? (a.rythme === 'AESP' && !m ? '42' : m ? '110' : '--') : r(v.fc)); val(0.44, '#ff7b6b', 'TA', a ? '-- / --' : `${r(v.pas)}/${r(v.pad)}`, 0.14); val(0.69, '#5ec8ff', 'SpO2', a ? '--' : r(v.spo2) + ' %'); val(0.92, '#ffd75e', iot ? 'CO2 expiré' : 'FR', iot ? (a ? (m ? '15' : '6') : v.pco2 ? r(v.pco2 - 4) : '36') : a ? '0' : r(v.fr), 0.13);
  const alarme = a || v.pas < 90 || v.spo2 < 90 || v.fc > 130 || v.fc < 45; if (alarme && h % 1 < 0.5) { g.strokeStyle = '#ff3b2f'; g.lineWidth = H / 32; g.strokeRect(0, 0, W, H); }
}

// ───────── Écrans ─────────
let dechoc = null, dz3d = null, poseDz = {}, dzDe = null, dzT = null; // dechoc : prise en charge en cours, relue au démarrage
const chargeDechoc = () => { const s = store.get('dechoc', null); dechoc = s && DECHOC_CAS[s.cas] && s.v && s.log ? s : null; };
const sauveDz = () => store.set('dechoc', dechoc);
const dzEn3d = v => { if (v !== undefined) store.set('dechoc3d', v); return store.get('dechoc3d', true); };
const arreteDz = () => { clearInterval(dzT); dzT = null; };

function renderDechocAccueil() {
  stopStation(); arreteDz(); if (dechoc) return dechoc.clos ? renderBilanDz() : renderDechoc();
  let mode = store.get('dzMode', 'entrainement'); const m = (c, k) => { const p = progress[`dz~${c}~${k}`]; return p ? `${k === 'reel' ? 'réel' : 'entraînement'} ${p.best.toFixed(1).replace('.', ',')}/20` : ''; };
  $app.innerHTML = `<div class="debrief garde bloc"><button class="btn ghost" id="home">← Retour à l'hôpital</button>
    <section class="g-hero dz-hero"><h2>🚨 Déchocage</h2><p>Un patient en danger, une équipe qui attend tes ordres, et le temps qui passe.</p></section>
    <div class="b-modes" role="group" aria-label="Mode">${Object.entries(Dechoc.MODES).map(([k, [ic, t, d]]) => `<button class="card" data-mode="${k}"><b>${ic} ${t}</b><small>${d}</small></button>`).join('')}</div>
    <div class="g-choix"><button class="card g-type" data-c=""><span>🎲</span><b>Au hasard</b><small>Le téléphone rouge sonne</small></button>${Object.entries(DECHOC_CAS).map(([k, c]) => `<button class="card g-type" data-c="${k}"><span>${c.ic}</span><b>${c.t}</b><small>${c.p.sex === 'F' ? 'Femme' : 'Homme'}, ${c.p.age} ans</small><small>${[m(k, 'entrainement'), m(k, 'reel')].filter(Boolean).join(', ') || 'Pas encore fait'}</small></button>`).join('')}</div>
    <div class="card"><h3>Comment ça marche</h3><ul><li>Écris tes ordres comme tu les dirais : « Scope, oxygène, deux voies veineuses ». Tu peux en donner plusieurs à la fois.</li><li>Pour un médicament, donne la dose et la voie. L’infirmière te redemande ce qui manque.</li><li>Chaque geste prend du temps, et l’équipe a quatre personnes : commence par l’essentiel.</li><li>Dans un arrêt cardiaque, c’est toi qui dis de masser, d’arrêter, de choquer et de reprendre.</li><li>Dis ton diagnostic à voix haute, puis fais tes transmissions à la fin.</li></ul>
      <p class="small muted">Deux secondes passent dans la salle pour une seconde chez toi. Contenu écrit par une IA, sans relecture par un médecin : vérifie avec tes cours et les protocoles de ton hôpital.</p></div></div>`;
  document.getElementById('home').onclick = () => renderHome(); const ui = () => $app.querySelectorAll('[data-mode]').forEach(b => { b.classList.toggle('on', b.dataset.mode === mode); b.setAttribute('aria-pressed', b.dataset.mode === mode); }); ui();
  $app.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { mode = b.dataset.mode; store.set('dzMode', mode); ui(); });
  $app.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { let k = b.dataset.c; if (!k) { const vus = store.get('dzVus', []), l = Object.keys(DECHOC_CAS), neufs = l.filter(x => !vus.includes(x)); k = (neufs.length ? neufs : l)[Math.floor(Math.random() * (neufs.length || l.length))]; store.set('dzVus', neufs.length ? [...vus, k] : [k]); } dechoc = Dechoc.nouveau(k, mode); dechoc.jours0 = joursJoues(); dechoc.avantP = progress[Dechoc.idScore(dechoc)] || null; sauveDz(); renderDechoc(true); });
  window.scrollTo(0, 0);
}

function renderDechoc(neuf = false) {
  stopStation(); arreteDz(); if (!dechoc) return renderDechocAccueil(); if (dechoc.clos) return renderBilanDz();
  if (dzEn3d() && !window.Hopital3D && document.readyState !== 'complete') { addEventListener('load', () => { if (dechoc && !current && document.querySelector('.i3d-charge')) renderDechoc(neuf); }, { once: true }); $app.innerHTML = '<p class="i3d-charge muted">Ouverture de la salle…</p>'; return; }
  const S = dechoc, en3d = dzEn3d() && peut3d(), tactile = matchMedia('(pointer: coarse)').matches; if (dz3d) { dz3d.dispose(); dz3d = null; } if (dzDe !== S) { dzDe = S; poseDz = {}; }
  $app.innerHTML = `<div class="h3d dz${en3d ? '' : ' plat'}"><div class="h3d-vue" id="h3d-vue"></div>
    <div class="h3d-haut"><button class="btn" id="dz-pause">← Pause</button><b class="g-heure" id="dz-heure" aria-live="off"></b><span class="h3d-dr"><button class="btn" id="h-son"></button>${peut3d() ? `<button class="btn" id="dz-3d">${en3d ? '📋 Sans 3D' : '🚶 En 3D'}</button>` : ''}</span></div>
    <canvas id="dz-scope" width="520" height="300" role="img" aria-label="Scope du patient"></canvas>
    <div class="dz-bas"><div id="dz-log" role="log" aria-label="Ce qui se dit dans la salle"></div><div id="dz-file" aria-label="Gestes en cours"></div>
      <form id="dz-form"><input id="dz-txt" type="text" autocomplete="off" enterkeyhint="send" placeholder="Ton ordre à l’équipe…" aria-label="Ton ordre à l’équipe"><button class="btn primary">Dire</button></form>
      <div class="dz-btn"><button class="btn small" id="dz-defib">⚡ Défibrillateur</button><button class="btn small" id="dz-mass">🫀 Masser</button><button class="btn small" id="dz-plus">⏩ 30 s</button><button class="btn small" id="dz-fin">📞 Transmettre</button></div></div></div>`;
  const $ = id => document.getElementById(id), sons = Sons3D.creer(store.get('hopital3dSons', settings.sfx)), sc = $('dz-scope'), fige = () => $modal.dataset.dz === '1' && !$modal.hidden; delete $modal.dataset.dz;
  if (en3d) dz3d = window.Hopital3D.mount($('h3d-vue'), { patients: [], dechoc: { patient: S && DECHOC_CAS[S.cas].p, cas: S.cas, scope: sc, S: () => S }, service: { id: 'dechoc', nom: 'Déchocage', etage: '0', etages: [], equipe: {} }, pose: poseDz, sons, pause: () => !$modal.hidden, on: {
    lieu: id => ({ defib: () => pageDefib(), tel: () => finDz(), patient: () => { $('dz-txt').focus(); }, ecg: () => { Dechoc.ordre(S, 'ECG'); }, sortie: pauseDz }[id] || (() => {}))(), lance() {}, lent() { toast('L’image est lente sur cet appareil. Le bouton « Sans 3D » permet de jouer quand même.'); } } });
  if (!en3d || !dz3d) { document.querySelector('.dz').classList.add('plat'); const r = () => sons.reveille(); addEventListener('pointerdown', r, { once: true }); }
  let vu = -1, der = performance.now(), garde = 0, bip = 0, al = 0, h = 0, t3 = 0; const $log = $('dz-log');
  const ligne = l => `<p class="${l.qui === 'toi' ? 'toi' : l.grave ? 'grave' : l.aide ? 'aide' : l.exam ? 'exam' : ''}">${l.qui === 'toi' ? '' : `<b>${esc(l.qui)}</b> `}${l.exam ? `<i>${esc(l.exam)}.</i> ` : ''}${esc(l.txt)}${l.ecg ? ` <button class="btn small" data-ecg="${l.ecg}">Voir l’ECG</button>` : ''}</p>`;
  const maj = () => {
    const cle = S.log.length ? S.log[S.log.length - 1].t + '|' + S.log.length + '|' + S.log[S.log.length - 1].txt : ''; if (cle !== vu) { vu = cle; $log.innerHTML = S.log.slice(-40).map(ligne).join(''); $log.scrollTop = $log.scrollHeight; $log.querySelectorAll('[data-ecg]').forEach(b => b.onclick = () => voirEcgDz(b.dataset.ecg)); }
    $('dz-heure').textContent = `🚨 ${Dechoc.heure(S)}`; const l = S.file.map(e => `<span class="${e.actif ? 'on' : ''}">${e.actif ? '⏳' : '🕓'} ${esc(e.d.nom || Dechoc.NOM(e.id))}</span>`).join(''); if ($('dz-file').innerHTML !== l) $('dz-file').innerHTML = l;
    $('dz-mass').textContent = S.mce ? `✋ Arrêter (${Math.floor((S.t - S.mce.depuis) / 60)}:${String(Math.floor((S.t - S.mce.depuis) % 60)).padStart(2, '0')})` : '🫀 Masser'; $('dz-mass').classList.toggle('primary', !!S.mce);
  };
  const boucle = () => {
    const m = performance.now(), dt = Math.min(0.4, (m - der) / 1000); der = m; if (!document.getElementById('dz-log') || dechoc !== S) { arreteDz(); if (dz3d) { dz3d.dispose(); dz3d = null; } sons.stop(); return; }
    const ecrit = S.mode === 'entrainement' && document.activeElement === $('dz-txt') && $('dz-txt').value.trim(), arrete = fige() || document.hidden || (S.mode === 'entrainement' && !$modal.hidden) || ecrit; document.querySelector('.dz').classList.toggle('stop', !!arrete);
    h += dt; if (!arrete) { Dechoc.tick(S, dt * 2); garde += dt; if (garde > 4) { garde = 0; sauveDz(); } }
    dessineScopeDz(sc, S, h); maj(); if (Dechoc.fait(S, 'mon') && !arrete) { bip += dt; al += dt; if (!S.arret && bip > 60 / Math.max(25, S.v.fc)) { bip = 0; sons.joue('bip', { v: 0.45, spo2: S.v.spo2 }); } if ((S.arret && !S.mce || S.v.pas < 70 && !S.arret) && al > 4) { al = 0; sons.joue('alarme', { v: 0.4 }); } }
    if (dz3d && (t3 += dt) > 0.3) { t3 = 0; dz3d.maj(); } if (S.releve && $modal.hidden) finDz(true);
  };
  dzT = setInterval(boucle, 60); if (en3d) maj();
  $('dz-form').onsubmit = e => { e.preventDefault(); const t = $('dz-txt').value.trim(); if (!t) { if (en3d) $('dz-txt').blur(); return; } $('dz-txt').value = ''; Dechoc.ordre(S, t); maj(); sauveDz(); };
  $('dz-txt').onkeydown = e => { if (e.key === 'Escape') $('dz-txt').blur(); }; if (!tactile) $('dz-txt').focus();
  $('dz-defib').onclick = () => pageDefib(); $('dz-mass').onclick = () => { if (S.mce) Dechoc.ordre(S, 'Arrête de masser'); else Dechoc.ordre(S, 'Masse'); maj(); }; $('dz-plus').onclick = () => { for (let i = 0; i < 30 && !S.releve; i++) Dechoc.tick(S, 1); maj(); $('dz-plus').blur(); }; $('dz-fin').onclick = () => finDz(); $('dz-pause').onclick = pauseDz;
  if ($('dz-3d')) $('dz-3d').onclick = () => { dzEn3d(!en3d); renderDechoc(); }; const $s = $('h-son'), ui = () => { const a = sons.actif(); $s.textContent = a ? '🔊' : '🔇'; $s.title = a ? 'Couper les sons' : 'Remettre les sons'; $s.setAttribute('aria-label', $s.title); }; ui(); $s.onclick = () => { const a = !sons.actif(); store.set('hopital3dSons', a); sons.actif(a); ui(); $s.blur(); };
  window.scrollTo(0, 0); if (!neuf && S.t > 0) pauseDz();
}
const figeDz = html => { openModal(html); $modal.dataset.dz = '1'; }, libereDz = () => { delete $modal.dataset.dz; closeModal(); };
function pauseDz() { sauveDz(); figeDz(`<h3>⏸ En pause</h3><p>Le temps est arrêté dans la salle.</p><div class="row"><button class="btn primary" id="dz-re">Reprendre</button><button class="btn" id="dz-home">Continuer plus tard</button><button class="btn ghost" id="dz-stop">Abandonner</button></div>`); document.getElementById('dz-re').onclick = libereDz; document.getElementById('dz-home').onclick = () => { libereDz(); renderHome(); }; document.getElementById('dz-stop').onclick = () => { libereDz(); arreteDz(); dechoc = null; sauveDz(); renderDechocAccueil(); }; }
function voirEcgDz(k) { const m = MEDIA_ECG[k]; openModal(`<h3>ECG</h3><div id="dz-ecg"></div><div class="row"><button class="btn primary" id="m-close">Fermer</button></div>`); $modal.querySelector('.modal-card').classList.add('wide'); document.getElementById('m-close').onclick = closeModal; ECG.view(document.getElementById('dz-ecg'), m.ecg); }
function pageDefib(S = dechoc, garde = sauveDz) {
  let j = 100, sync = false, charge = false, ecart = false; openModal('<h3>⚡ Défibrillateur</h3><div id="dz-d"></div>');
  const dess = () => { document.getElementById('dz-d').innerHTML = `<div class="dz-j"><button class="btn" data-j="-">−</button><b>${j} J</b><button class="btn" data-j="+">+</button></div><div class="b-puces"><button class="chip ${sync ? 'on' : ''}" id="d-sync" aria-pressed="${sync}">Synchronisé</button><button class="chip ${ecart ? 'on' : ''}" id="d-ec" aria-pressed="${ecart}">« Tout le monde s’écarte ! »</button></div><div class="row"><button class="btn" id="d-ch">${charge ? '🔋 Chargé' : 'Charger'}</button><button class="btn danger" id="d-go" ${charge ? '' : 'disabled'}>⚡ Choquer</button><button class="btn ghost" id="m-close">Fermer</button></div>`;
    document.querySelectorAll('#dz-d [data-j]').forEach(b => b.onclick = () => { const l = [50, 70, 100, 120, 150, 200, 250, 300, 360], i = l.indexOf(j); j = l[Math.max(0, Math.min(l.length - 1, i + (b.dataset.j === '+' ? 1 : -1)))]; charge = false; dess(); }); document.getElementById('d-sync').onclick = () => { sync = !sync; dess(); }; document.getElementById('d-ec').onclick = () => { ecart = !ecart; dess(); }; document.getElementById('d-ch').onclick = () => { charge = true; dess(); }; document.getElementById('m-close').onclick = closeModal; document.getElementById('d-go').onclick = () => { closeModal(); Dechoc.choc(S, { j, sync, ecarte: ecart }); garde(); }; }; dess();
}
function finDz(force = false) {
  const S = dechoc; if (S.arret && !S.releve) return toast('Il est en arrêt : on continue la réanimation.'); const c = DECHOC_CAS[S.cas], b = S.brouillon = S.brouillon || {};
  figeDz(`<h3>📞 Transmissions</h3><p>« Réanimation, bonsoir. Je t’écoute. » ${esc(c.p.name)}, ${c.p.age} ans.</p><form id="dz-tr" class="b-col"><label>Ce qu’il a<textarea id="tr-diag" rows="2" placeholder="Ton diagnostic, et sa cause">${esc(b.diag || '')}</textarea></label><label>Ce que vous avez fait<textarea id="tr-soins" rows="3" placeholder="Gestes et médicaments, avec les doses">${esc(b.soins || '')}</textarea></label><label>La suite<textarea id="tr-suite" rows="2" placeholder="Où il va, et ce qu’il lui faut">${esc(b.suite || '')}</textarea></label><div class="row"><button class="btn primary">Raccrocher et finir</button>${force ? '' : '<button type="button" class="btn" id="tr-non">Retourner au patient</button>'}</div></form>`);
  for (const k of ['diag', 'soins', 'suite']) document.getElementById('tr-' + k).oninput = e => { b[k] = e.target.value; sauveDz(); }; if (!force) document.getElementById('tr-non').onclick = libereDz;
  document.getElementById('dz-tr').onsubmit = e => { e.preventDefault(); libereDz(); arreteDz(); delete S.brouillon; Dechoc.transmettre(S, { diag: b.diag || '', soins: b.soins || '', suite: b.suite || '' });
    const s = Dechoc.bilan(S), k = Dechoc.idScore(S), a = progress[k] || { best: 0, attempts: 0 }; progress[k] = { best: Math.max(a.best, s.total), attempts: a.attempts + 1, last: s.total, date: Date.now() }; store.set('progress', progress); sauveDz(); if (Cloud.loggedIn) Cloud.saveResult(k, progress[k], null).catch(x => toast('Note gardée sur l’appareil mais pas envoyée en ligne (' + x.message + ').')); renderBilanDz(); };
}
function renderBilanDz(S = dechoc, o = {}) { // o : { ic, cats, avant, nouveau, neuf } quand le bilan est celui d'une sortie du SAMU
  stopStation(); arreteDz(); const c = DECHOC_CAS[S.cas] || SAMU_CAS[S.cas], CATS = o.cats || Dechoc.CATS, b = Dechoc.bilan(S), n = x => x.toFixed(1).replace('.', ','), k = Dechoc.idScore(S), avant = { ...progress }; if (S.avantP) avant[k] = S.avantP; else delete avant[k];
  const mot = b.total >= 16 ? 'Chef d’équipe 👏' : b.total >= 12 ? 'Bonne prise en charge' : b.total >= 10 ? 'Le patient s’en sort de justesse' : 'À refaire', mm = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`, ligne = x => `<div class="b-ver ${x.f >= 0.99 ? 'ok' : x.f > 0 ? 'mi' : 'non'}"><b>${x.f >= 0.99 ? '✅' : x.f > 0 ? '🟠' : '❌'} ${esc(x.t)}</b><p class="small muted">${esc(x.toi)}</p><p>${esc(x.rep)}</p></div>`;
  $app.innerHTML = `<div class="debrief garde bloc"><button class="btn ghost" id="home">← Retour à l'hôpital</button>
    <div class="card"><div class="score-hero"><div class="score-ring" style="--p:${Math.round(b.total * 5)};--sc:${b.total >= 14 ? 'var(--green)' : b.total >= 10 ? 'var(--amber)' : 'var(--red)'}"><div><b>${b.total.toFixed(1)}</b><span>/ 20</span></div></div><div><div class="small muted">${o.ic || '🚨'} ${esc(c.t)} · ${Dechoc.MODES[S.mode][1]}</div><div class="verdict">${mot}</div><p>${esc(c.tr.d[0])}.</p></div></div>
      <div class="bars">${Object.entries(CATS).filter(([q]) => b.cats[q]).map(([q, [, t]]) => { const x = b.cats[q], v = 20 * x.a / x.b; return `<div class="bar-row"><span>${t}</span><div class="bar"><i style="width:${v * 5}%"></i></div><span class="pts">${n(v)}/20</span></div>`; }).join('')}</div></div>
    ${carteGains(Carriere.etat(avant, S.jours0 || []), maCarriere())}
    ${b.err.length ? `<div class="card"><h3>⚠️ Erreurs</h3>${b.err.map(e => `<div class="b-ver non"><b>${esc(e[0])} <small>−${n(e[1])}</small></b><p>${esc(e[2])}</p></div>`).join('')}</div>` : ''}
    ${Object.entries(CATS).filter(([q]) => b.cats[q]).map(([q, [ic, t]], i) => `<details class="card b-bil" ${i ? '' : 'open'}><summary><h3>${ic} ${t}</h3></summary>${b.cats[q].l.map(ligne).join('')}</details>`).join('')}
    ${o.plus || ''}<div class="card"><h3>Pour la suite</h3><p>${esc(c.plus)}</p></div>
    <details class="card b-bil"><summary><h3>🕓 Déroulé</h3></summary><div class="dz-fil">${S.log.map(l => `<p><time>${mm(l.t)}</time> <b>${l.qui === 'toi' ? 'Toi' : esc(l.qui)}</b> ${esc(l.txt)}</p>`).join('')}</div></details>
    <div class="card small muted"><p>Délais, doses et réponses attendues sont écrits par une IA, sans relecture par un médecin : à vérifier avec tes cours et les protocoles de ton hôpital.</p><ul>${c.src.map(s => `<li><a href="${SOURCES_DECHOC[s][1]}" target="_blank" rel="noopener">${esc(SOURCES_DECHOC[s][0])}</a></li>`).join('')}</ul></div>
    <div class="actions-row"><button class="btn primary big" id="dz-new">${o.neuf || '🚨 Autre patient'}</button><button class="btn big" id="home2">🏥 Retour à l'hôpital</button></div></div>`;
  const sortir = o.sortir || (() => { dechoc = null; sauveDz(); }); document.getElementById('home').onclick = document.getElementById('home2').onclick = () => { sortir(); renderHome(); }; document.getElementById('dz-new').onclick = () => { sortir(); (o.accueil || renderDechocAccueil)(); }; const $vc = document.getElementById('voir-carriere'); if ($vc) $vc.onclick = () => { sortir(); renderCarriere(); }; window.scrollTo(0, 0);
}
