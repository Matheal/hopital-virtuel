// Fabrique compacte de cas cliniques.
// C({ id, s: service, lvl: 'deb'|'ecos', short, title, p: [nom, âge, 'F'|'M', ageLabel?], sp: 'accompagnant (lien)',
//     look, dur, ctx, tasks, v: constantes, course, events, a: réponses, fx, dx: [motifs complets, motifs partiels, libellé],
//     g: 'grille', voir: 'html', pec: [...], pieges: [...], refs,
//     sdd: [n°…]  (situations de départ, la 1re = porte d'entrée),
//     fmt: 'clinique' | 'annonce' | 'education' | 'ecrit' | 'interpretation' | 'consultation',
//     ki: { id: [cat, libellé, mots-clés, réponse, 'w'?] }  actions propres au cas ('w' = repérée seulement dans un écrit),
//     docs: [[titre, html]]  documents fournis (biologie, ECG, compte rendu…),
//     write: { label, tpl }  rédaction demandée (ordonnance, certificat, courrier) : corrigée par mots-clés,
//     dx: null  s'il n'y a pas de diagnostic à annoncer ; v absent = pas de scope })
// Grille : éléments séparés par des virgules → id[:points][!][@secondes][<idAvant+idAvant][=Libellé]
//   a|b = l'un ou l'autre ; ! = critique ; @300 = à faire avant 5:00 ; <x+y = doit précéder x et y.
// Sont ajoutés d'office : présentation, identité, hygiène, accord (début) ; diagnostic et annonce (fin). skip: [ids] pour en retirer.
// Format d'une station : badge affiché, consignes par défaut, éléments de début de grille retirés d'office.
const FORMATS = {
  clinique: { label: 'Prise en charge', icon: '🩺', skip: [] },
  consultation: { label: 'Consultation', icon: '🗓️', skip: [] },
  annonce: { label: 'Annonce / communication', icon: '💬', skip: ['com_hygiene', 'com_consentement'],
    tasks: ['Annoncez la situation au patient en adaptant votre discours.', 'Répondez à ses questions et à ses émotions.', 'Proposez la suite de la prise en charge.'] },
  education: { label: 'Éducation / prévention', icon: '📚', skip: ['com_hygiene', 'com_consentement'],
    tasks: ['Évaluez ce que le patient sait déjà.', 'Expliquez clairement et vérifiez la compréhension.', 'Proposez un plan de suivi.'] },
  ecrit: { label: 'Prescription / rédaction', icon: '📝', skip: ['com_hygiene', 'com_consentement'],
    tasks: ['Recueillez les informations nécessaires.', 'Rédigez le document demandé (bouton 📝).', 'Expliquez-le au patient.'] },
  interpretation: { label: "Interprétation d'examen", icon: '🔬', skip: ['com_presentation', 'com_identite', 'com_hygiene', 'com_consentement', 'com_annonce'],
    tasks: ['Analysez le document de façon structurée (dites ce que vous voyez).', 'Concluez et donnez votre interprétation.', 'Proposez la conduite à tenir.'] },
};
const TASKS = {
  debutant: ["Menez l'interrogatoire et l'examen clinique.", 'Demandez les examens complémentaires utiles.', 'Proposez une prise en charge et expliquez-la.'],
  ecos: ['Évaluez la gravité.', 'Débutez la prise en charge.', 'Expliquez la situation et la suite.'],
};

function parseGrid(str, skip = [], extra = {}, hasDx = true) {
  const items = [];
  // Une virgule sépare deux éléments seulement si elle est suivie d'un identifiant connu (les libellés peuvent contenir des virgules).
  const known = w => w.split('|').every(id => id === 'dx' || INTENT_BY_ID[id] || extra[id]);
  const parts = [];
  for (const piece of str.split(',')) {
    const head = piece.trim().match(/^[a-zA-Z0-9_|]+/);
    const open = parts.length && (parts[parts.length - 1].split('(').length > parts[parts.length - 1].split(')').length);
    if ((head && known(head[0]) && !open) || !parts.length) parts.push(piece.trim());
    else parts[parts.length - 1] += ',' + piece;
  }
  for (let raw of parts.filter(Boolean)) {
    let label = null;
    const eq = raw.indexOf('=');
    if (eq >= 0) { label = raw.slice(eq + 1).trim(); raw = raw.slice(0, eq).trim(); }
    const m = raw.match(/^([a-zA-Z0-9_|]+)(?::([\d.]+))?(!)?(?:@(\d+))?(?:<([a-z0-9_+]+))?$/);
    if (!m) throw new Error('Grille invalide : ' + raw);
    const ids = m[1].split('|');
    const g = ids.length > 1 ? { any: ids } : { id: ids[0] };
    g.pts = m[2] ? +m[2] : 1;
    if (m[3]) g.crit = true;
    if (m[4]) g.before = +m[4];
    if (m[5]) g.beforeIds = m[5].split('+');
    if (label) g.label = label;
    items.push(g);
  }
  const has = id => items.some(g => g.id === id || (g.any || []).includes(id));
  const head = ['com_presentation', 'com_identite', 'com_hygiene', 'com_consentement'].filter(id => !has(id) && !skip.includes(id)).map(id => ({ id, pts: 1 }));
  const tail = [];
  if (hasDx && !has('dx')) tail.push({ id: 'dx', pts: 2 });
  if (!has('com_annonce') && !skip.includes('com_annonce')) tail.push({ id: 'com_annonce', pts: 1 });
  return [...head, ...items, ...tail];
}

function C(d) {
  const level = d.lvl === 'ecos' ? 'ecos' : 'debutant';
  const fmt = FORMATS[d.fmt] ? d.fmt : 'clinique';
  // Actions propres au cas : { id: [cat, libellé, mots-clés, réponse, 'w'] }
  const extra = {};
  for (const [id, [cat, label, kw, def, flags]] of Object.entries(d.ki || {})) {
    const re = kw.startsWith('re:') ? kw.slice(3) : null; // 're:…' = motif précis pour un écrit
    extra[id] = { id, cat, label, kw: re ? '' : kw, re, def: def || 'D’accord.', docOnly: (flags || '').includes('w') || !!re, own: true };
  }
  const hasDx = d.dx !== null && d.dx !== undefined;
  const [name, age, sex, ageLabel] = d.p;
  const li = a => (a || []).map(x => `<li>${x}</li>`).join('');
  const c = {
    id: d.id, service: d.s, level, short: d.short, title: d.title,
    patient: Object.assign({ name, age, sex }, ageLabel ? { ageLabel } : {}),
    look: d.look || {},
    voice: d.voice || (d.sp ? 'f' : sex === 'F' ? 'f' : 'm'),
    duration: d.dur || (level === 'ecos' ? 480 : 720),
    context: d.ctx,
    tasks: d.tasks || FORMATS[fmt].tasks || TASKS[level],
    vitals: d.v || null,
    format: fmt, sdd: d.sdd || [],
    extraIntents: Object.values(extra),
    docs: (d.docs || []).map(([title, html]) => ({ title, html })),
    write: d.write || null,
    answers: Object.fromEntries(Object.entries(d.a || {}).filter(([, v]) => v != null)),
    fx: d.fx || {},
    dx: hasDx ? { full: d.dx[0], partial: d.dx[1] || '', label: d.dx[2] } : null,
    grid: parseGrid(d.g, [...FORMATS[fmt].skip, ...(d.skip || [])], extra, hasDx),
    debrief: `<h3>Ce qu'il fallait voir</h3><p>${d.voir}</p>` +
      (d.pec ? `<h3>Prise en charge attendue</h3><ol>${li(d.pec)}</ol>` : '') +
      (d.pieges ? `<h3>Pièges</h3><ul>${li(d.pieges)}</ul>` : ''),
    refs: d.refs || 'Référentiels des collèges de spécialité (ECOS / EDN) : vérifie la version en vigueur.',
  };
  if (d.sp) c.speaker = { label: d.sp };
  if (d.course) c.course = d.course;
  if (d.events) c.events = d.events;
  CASES.push(c);
}
