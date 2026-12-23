// Découpage officiel des ECOS-N : 1 station = 1 situation de départ + 1 domaine de compétence
// (Guide du candidat aux ECOS nationaux, CNG). Chaque patient (cas complet) donne une ou plusieurs stations :
// interrogatoire, examen clinique, stratégie diagnostique, prise en charge… Le cas complet reste jouable en entraînement.
const DOMAINS = {
  interro: { label: 'Entretien / interrogatoire', short: 'Interrogatoire', icon: '🗣️', type: 'PS' },
  examen: { label: 'Examen clinique', short: 'Examen', icon: '🩺', type: 'PS' },
  strat_dx: { label: 'Stratégie diagnostique', short: 'Diagnostic', icon: '🧠', type: 'SANS' },
  pec: { label: 'Stratégie pertinente de prise en charge', short: 'Prise en charge', icon: '💊', type: 'SANS' },
  urgence: { label: 'Urgence', short: 'Urgence', icon: '🚨', type: 'PSS' },
  annonce: { label: 'Annonce', short: 'Annonce', icon: '💬', type: 'PS' },
  education: { label: 'Éducation / prévention', short: 'Éducation', icon: '📚', type: 'PS' },
  synthese: { label: "Synthèse des résultats d'examens paracliniques", short: 'Synthèse paraclinique', icon: '🔬', type: 'SANS' },
  iconographie: { label: 'Iconographie', short: 'Iconographie', icon: '🩻', type: 'SANS' },
  interpro: { label: 'Communication interprofessionnelle', short: 'Interprofessionnel', icon: '📞', type: 'PSS' },
  procedure: { label: 'Procédure', short: 'Procédure', icon: '🧤', type: 'SANS' },
};
const STATION_TYPES = {
  PS: 'Il s’agit d’une station AVEC PS (patient, parent ou proche).',
  PSS: 'Il s’agit d’une station AVEC PSS (personnel de santé : infirmier·e).',
  GES: 'Il s’agit d’une station de PROCÉDURE : dites à voix haute chaque étape de votre geste.',
  TEL: 'Il s’agit d’une station AVEC PSS, au téléphone.',
  SANS: 'Il s’agit d’une station SANS PS ni PSS : exprimez à voix haute votre raisonnement.',
};
// Ce que chaque domaine note, et ce qu'on a le droit d'y faire (le reste est « hors consigne »).
const DOMAIN_RULES = {
  interro: { score: ['interro'], allow: ['com', 'interro'], com: true,
    devez: sdd => [`Mener l'interrogatoire de ce patient${sdd ? ` (situation : ${sdd.toLowerCase()})` : ''}.`, 'Rechercher les antécédents, les traitements et les signes de gravité utiles.'],
    nepas: ["Réaliser l'examen clinique.", 'Prescrire des examens complémentaires ou un traitement.'] },
  examen: { score: ['exam'], allow: ['com', 'exam', 'interro'], com: true, exam: true,
    devez: () => ["Réaliser l'examen clinique orienté en décrivant chaque geste à voix haute (« j'ausculte le cœur… »).", 'Énoncer vos constatations au fur et à mesure.'],
    nepas: ["Mener l'interrogatoire complet (il a été fait, voir ci-dessus).", 'Prescrire des examens complémentaires ou un traitement.'] },
  strat_dx: { score: ['para', 'raison'], allow: ['com', 'para', 'raison'], dx: true,
    devez: () => ['Énoncer votre hypothèse diagnostique principale (bouton 🧠) et les diagnostics à éliminer.', 'Demander les examens complémentaires pertinents en les justifiant.'],
    nepas: ['Interroger ou examiner le patient : les données cliniques sont ci-dessus.', 'Détailler le traitement.'] },
  pec: { score: ['ttt', 'ecrit'], allow: ['com', 'ttt', 'ecrit', 'raison'], giveDx: true,
    devez: () => ['Énoncer à voix haute votre prise en charge thérapeutique (immédiate puis suite), avec posologies si vous les connaissez.', 'Préciser la surveillance et l’orientation du patient.'],
    nepas: ['Interroger ou examiner le patient : les données cliniques sont ci-dessus.', 'Redemander les examens diagnostiques.'] },
};
const STATION_DURATION = 480; // 8 minutes (ECOS-N 2026)

// Famille de SDD préférée selon le domaine (la 1re SDD du cas qui convient est retenue).
const SDD_PREF = {
  interro: ['clinique', 'divers', 'pec', 'prevention', 'paraclinique'],
  examen: ['clinique', 'divers', 'pec', 'prevention', 'paraclinique'],
  strat_dx: ['paraclinique', 'clinique', 'divers', 'pec', 'prevention'],
  pec: ['pec', 'divers', 'clinique', 'prevention', 'paraclinique'],
  urgence: ['clinique', 'pec', 'divers', 'paraclinique', 'prevention'],
};

const STATIONS = [];
const STATION_BY_ID = {};
const STATIONS_OF = {}; // id du cas → ses stations

(function buildStations() {
  const catOf = (c, g) => {
    if (g.cat) return g.cat;
    const first = (g.any || [g.id])[0];
    if (first === 'dx') return 'raison';
    const it = INTENT_BY_ID[first] || (c.extraIntents || []).find(i => i.id === first);
    return it ? it.cat : 'raison';
  };
  const ownCat = (c, id) => (INTENT_BY_ID[id] || (c.extraIntents || []).find(i => i.id === id) || {}).cat;
  const used = {}; // nombre de stations par SDD : on varie les SDD pour en couvrir le plus possible

  const pickSdd = (c, dom, taken) => {
    const fam = n => (SDD_BY_N[n] || {}).f;
    const pref = SDD_PREF[dom];
    if (!pref) return c.sdd[0];
    const lex = (x, y) => { for (let j = 0; j < x.length; j++) if (x[j] !== y[j]) return x[j] - y[j]; return 0; };
    let best = null, bestKey = null;
    c.sdd.forEach((n, i) => {
      const r = pref.indexOf(fam(n));
      // famille adaptée d'abord, puis SDD pas encore prise par une autre station de ce patient, puis la moins couverte
      const key = [r < 0 ? 9 : r, taken.has(n) ? 1 : 0, used[n] || 0, i];
      if (!bestKey || lex(key, bestKey) < 0) { best = n; bestKey = key; }
    });
    return best;
  };

  // Dossier clinique résumé (pour les stations sans patient)
  const dossier = c => {
    const ans = c.answers || {}, seen = new Set();
    const pick = cat => c.grid.flatMap(g => g.any || [g.id]).filter(id => !seen.has(id) && ownCat(c, id) === cat && ans[id] && seen.add(id))
      .map(id => [(INTENT_BY_ID[id] || (c.extraIntents || []).find(i => i.id === id)).label, String(ans[id])]);
    return { interro: pick('interro'), exam: pick('exam') };
  };

  const constantesTexte = c => (c.vitals ? Object.entries({ FC: c.vitals.fc && c.vitals.fc + '/min', PA: c.vitals.pas && `${c.vitals.pas}/${c.vitals.pad} mmHg`, FR: c.vitals.fr && c.vitals.fr + '/min', 'SpO₂': c.vitals.spo2 && c.vitals.spo2 + ' %', 'T°': c.vitals.temp && c.vitals.temp + ' °C', GCS: c.vitals.gcs }).filter(([, v]) => v).map(([k, v]) => `${k} ${v}`).join(' · ') : '');

  const make = (c, dom, grid, extra = {}) => {
    const s = Object.assign(Object.create(null), c, {
      id: `${c.id}~${dom}`, caseId: c.id, domain: dom, allSdd: c.sdd,
      grid, duration: STATION_DURATION,
    }, extra);
    s.stationType = extra.stationType || DOMAINS[dom].type;
    return s;
  };

  for (const c of CASES) {
    const list = [];
    const whole = { annonce: 'annonce', education: 'education', ecrit: 'pec', interpretation: 'synthese' }[c.format];
    if (whole) {
      // Stations déjà construites sur un seul domaine : on les garde telles quelles.
      const talks = !!(c.speaker || Object.keys(c.answers || {}).some(id => ownCat(c, id) === 'interro'));
      list.push(make(c, whole, c.grid, { sdd: [c.sdd[0]].filter(Boolean), vignette: { devez: c.tasks, nepas: [] },
        stationType: c.format === 'interpretation' || !talks ? 'SANS' : 'PS' }));
    } else {
      const n = cat => c.grid.filter(g => catOf(c, g) === cat).length;
      const unstable = !!(c.course || (c.events || []).length);
      const doms = [];
      if (n('interro') >= 4) doms.push('interro');
      if (n('exam') >= 3) doms.push('examen');
      if (c.dx && n('para') >= 2) doms.push('strat_dx');
      if (unstable) doms.push('urgence');
      else if (n('ttt') >= 3) doms.push('pec');
      if (c.examStation && !doms.includes('examen')) doms.push('examen'); // examen détaillé écrit à part (AVC)
      if (!doms.length) doms.push(unstable ? 'urgence' : 'pec');
      const taken = new Set();
      const dos = dossier(c);
      for (const dom of doms) {
        const sdd = pickSdd(c, dom, taken);
        taken.add(sdd);
        if (dom === 'urgence') {
          // Situation d'urgence : le cas complet, avec une infirmière, patient qui évolue.
          list.push(make(c, dom, c.grid, { sdd: [sdd], vignette: { devez: c.tasks, nepas: [] } }));
          continue;
        }
        const R = DOMAIN_RULES[dom];
        const grid = c.grid.filter(g => {
          const id = g.id, cat = catOf(c, g);
          if (id === 'com_presentation') return true;
          if (id === 'com_identite') return R.com;
          if (id === 'com_hygiene' || id === 'com_consentement') return !!R.exam;
          if (id === 'com_annonce') return false;
          if (id === 'dx') return !!R.dx;
          if (cat === 'com') return !!R.com;
          return R.score.includes(cat);
        });
        // Savoir-être (écoute, reformulation, vérification de la compréhension) : noté dans les stations avec patient.
        if (R.com) for (const id of ['com_empathie', 'com_questions']) if (!grid.some(g => g.id === id || (g.any || []).includes(id))) grid.push({ id, pts: 1 });
        const sddT = sdd && SDD_BY_N[sdd] ? SDD_BY_N[sdd].t : '';
        const extra = {
          sdd: [sdd].filter(Boolean), allowCats: R.allow,
          course: undefined, events: undefined,
          vitals: R.exam ? c.vitals : null,
          vitalsText: constantesTexte(c),
          dx: R.dx ? c.dx : null,
          write: null,
          vignette: {
            devez: R.devez(sddT), nepas: R.nepas,
            dossier: dom === 'interro' ? null : { interro: dos.interro, exam: dom === 'examen' ? [] : dos.exam },
            dxGiven: R.giveDx && c.dx ? c.dx.label : null,
          },
        };
        const X = dom === 'examen' && c.examStation;
        if (X) {
          Object.assign(extra, { context: X.context || c.context, answers: { ...c.answers, ...X.answers }, debrief: X.debrief || c.debrief,
            extraIntents: (c.extraIntents || []).concat(X.extraIntents.map(([id, label, kw, def]) => ({ id, cat: 'exam', label, kw, re: null, def, docOnly: false, own: true, detail: true }))) });
          extra.vignette.devez = X.devez;
        }
        list.push(make(c, dom, X ? X.grid : grid, extra));
      }
    }
    // Iconographie : un vrai document (ECG, imagerie) à analyser à voix haute, sans patient.
    for (const [intent, m] of Object.entries(c.media || {})) {
      if (!m.keys || !m.keys.length) continue;
      const extra = [...(c.extraIntents || [])];
      const grid = [{ id: 'com_presentation', pts: 1 }];
      m.keys.forEach(([label, kw, pts], i) => {
        const id = `ic_${m.key}_${i}`;
        if (!extra.some(x => x.id === id)) extra.push({ id, cat: 'raison', label, kw, def: '(Noté.)', own: true });
        grid.push({ id, pts: pts || 1 });
      });
      const fam = n => (SDD_BY_N[n] || {}).f;
      const sdd = c.sdd.find(n => fam(n) === 'paraclinique') || c.sdd[0];
      const what = m.ecg ? 'ECG 12 dérivations' : (m.title || 'document');
      const nIc = list.filter(x => x.domain === 'iconographie').length;
      list.push(make(c, 'iconographie', grid, {
        ...(nIc ? { id: `${c.id}~iconographie-${nIc + 1}` } : {}),
        sdd: [sdd].filter(Boolean), allowCats: ['com', 'raison'], extraIntents: extra, icono: { intent, media: m, what },
        course: undefined, events: undefined, vitals: null, dx: null, write: null, docs: [],
        vignette: { devez: [`Analyser ce ${what} de façon structurée, à voix haute${m.ecg ? ' (rythme, fréquence, conduction, QRS, repolarisation)' : ''}.`, 'Conclure par votre interprétation.'],
          nepas: ['Interroger ou examiner le patient.', 'Proposer le traitement.'] },
      }));
    }
    // Appel à un autre soignant (js/appels.js). Il ne compte pas dans la répartition des SDD des autres stations.
    if (APPELS[c.id]) {
      const vt = (list.find(s => s.vitalsText) || {}).vitalsText || constantesTexte(c);
      list.push(make(c, 'interpro', [], { ...Appel.station(c), vitalsText: vt }));
    }
    if (GESTES[c.id]) list.push(make(c, 'procedure', [], Geste.station(c))); // geste technique (js/gestes.js)
    for (const s of list) { if (s.domain !== 'interpro' && s.domain !== 'procedure') for (const n of s.sdd) used[n] = (used[n] || 0) + 1; STATIONS.push(s); STATION_BY_ID[s.id] = s; }
    STATIONS_OF[c.id] = list;
  }
})();
