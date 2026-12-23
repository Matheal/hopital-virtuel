// Moteur d'une station : temps, constantes qui évoluent, actions, score.
const CASES = [];

class Station {
  constructor(c, opts = {}) {
    this.c = c;
    this.t = 0;
    this.timed = opts.timed !== false;
    this.v = { ...(c.vitals || {}) };
    this.v0 = { ...(c.vitals || {}) };
    this.docText = null;        // document rédigé (ordonnance, certificat…)
    this.factor = 1;            // vitesse d'aggravation (1 = pas traité, ≤ 0 = stabilisé)
    this.scoped = false;
    this.done = new Map();      // id -> temps (s)
    this.pending = [];          // résultats en attente
    this.penalties = new Map(); // id -> {pen, why, label}
    this.firedEvents = new Set();
    this.dx = null;
    this.arrest = null;
    this.dead = false;
    this.over = false;
    this.unrecognized = [];
    this.gates = null;          // chambre 3D : id -> { total, noms, mot, msg } (gestes à réaliser vraiment, avec le bon placement)
    this.spots = {};            // id -> Set des endroits bien placés
    this.onGate = null;
    this.strict = null;         // chambre 3D : { constats, percu } — l'examen ne donne plus la réponse, l'étudiant conclut lui-même
    this.guided = false;        // aide activée (niveau débutant) : les résultats sont redonnés en plus
    this.onExam = null;         // la chambre montre le geste (bras tendus…)
    this.said = {};             // id d'examen -> { text, note, pourquoi, tot, t, textes }
    this.notes = [];            // tous les constats dits, dans l'ordre
    this.ai = opts.ai || null;  // IA de secours : (phrase, actions, contexte) => Promise<{id, confiance, autres} | null>
    this.aiReady = opts.aiReady || (() => true); // l'IA est-elle utilisable maintenant (connecté, en ligne, activée) ?
    this.aiSeq = 0;
    this.listeners = [];
    this.intents = INTENTS.concat(c.extraIntents || []);
    this.chatIntents = this.intents.filter(i => !i.docOnly); // les éléments « écrit seulement » ne se disent pas à l'oral
    // En interprétation, on parle à l'examinateur : pas d'interrogatoire ni d'examen d'un patient.
    if (c.appel || c.geste) { this.intents = c.extraIntents; this.chatIntents = this.intents.filter(i => !i.muet); } // js/appels.js et js/gestes.js mènent la conversation
    this.part = new Map();      // geste : id -> { f: part des points obtenue, note }
    this.demi = new Map();      // appel : id -> pourquoi l'élément ne vaut que la moitié
    this.occupe = null;         // appel : l'étudiant est-il en train d'écrire ou de parler ?
    if (c.format === 'interpretation') this.chatIntents = this.chatIntents.filter(i => i.own || ['raison', 'para', 'ttt'].includes(i.cat));
  }

  on(fn) { this.listeners.push(fn); }
  emit(msgs) { if (msgs.length) this.listeners.forEach(fn => fn(msgs)); }

  get remaining() { return Math.max(0, this.c.duration - this.t); }

  tpl(s) {
    const p = this.c.patient;
    return s.replace('{name}', p.name).replace('{age}', p.ageLabel || `${p.age} ans`);
  }

  // ───────── Horloge ─────────
  tick() {
    if (this.over) return;
    this.t++;
    if (this.c.appel) Appel.tick(this);
    if (this.over) return;
    const out = [];
    const course = this.c.course;

    if (this.arrest) {
      this.v.pas = 0; this.v.pad = 0; this.v.spo2 = Math.max(40, this.v.spo2 - 1.5);
      if (this.t - this.arrest.since > this.arrest.limit) {
        this.dead = true;
        out.push({ who: 'system', text: '💀 Malgré la réanimation, le patient est décédé (arrêt cardiaque non choqué à temps).' });
      }
    } else if (course) {
      if (this.factor > 0 && course.rate) {
        for (const [k, r] of Object.entries(course.rate)) if (this.v[k] != null) this.v[k] += (r / 60) * this.factor;
      } else if (this.factor <= 0 && course.target) {
        for (const [k, tgt] of Object.entries(course.target)) {
          if (this.v[k] == null) continue;
          const d = tgt - this.v[k];
          this.v[k] += Math.sign(d) * Math.min(Math.abs(d), Math.max(0.4, Math.abs(d) * 0.04));
        }
      }
      const dead = course.dead || {};
      if ((dead.minPas && this.v.pas < dead.minPas) || (dead.minSpo2 && this.v.spo2 < dead.minSpo2)) {
        this.dead = true;
        out.push({ who: 'system', text: '💀 Le patient fait un arrêt cardio-respiratoire et décède. La prise en charge a été trop tardive ou inadaptée.' });
      }
    }
    this.clamp();

    for (const ev of this.c.events || []) {
      if (this.firedEvents.has(ev)) continue;
      if (this.t < ev.at) continue;
      this.firedEvents.add(ev);
      if ((ev.unless || []).some(id => this.done.has(id))) continue;
      if (ev.eff) this.applyEff(ev.eff);
      if (ev.arrest) {
        this.arrest = { since: this.t, limit: 75, before: { ...this.v } };
        this.scoped = true;
      }
      out.push({ who: ev.who || 'narrator', text: ev.text, alert: !!ev.alert || !!ev.arrest });
    }

    for (const p of this.pending.filter(p => p.at <= this.t)) {
      out.push({ who: 'result', text: p.text, title: p.label, media: p.media });
    }
    this.pending = this.pending.filter(p => p.at > this.t);

    if (this.dead) this.over = true;
    else if (this.timed && this.t >= this.c.duration) {
      this.over = true;
      out.push({ who: 'system', text: '⏱️ Temps écoulé : fin de la station.' });
    }
    this.emit(out);
  }

  clamp() {
    const v = this.v;
    const lim = { fc: [0, 220], pas: [0, 240], pad: [0, 140], fr: [4, 70], spo2: [40, 100], gcs: [3, 15] };
    for (const [k, [a, b]] of Object.entries(lim)) if (v[k] != null) v[k] = Math.min(b, Math.max(a, v[k]));
  }

  applyEff(eff) { for (const [k, d] of Object.entries(eff)) if (this.v[k] != null) this.v[k] += d; this.clamp(); }

  severity() {
    if (this.arrest) return 'arrest';
    if (!this.c.vitals) return 'ok';
    const v = this.v;
    if (this.c.patient.age < 3) {
      if (v.spo2 < 90 || v.fc > 200 || v.pas < 60) return 'critical';
      if (v.spo2 < 93 || v.fc > 180 || v.fr > 60) return 'warn';
      return 'ok';
    }
    if (v.pas < 85 || v.spo2 < 90 || v.fc > 130 || (v.gcs != null && v.gcs < 13)) return 'critical';
    if (v.pas < 100 || v.spo2 < 94 || v.fc > 110 || v.fr > 24) return 'warn';
    return 'ok';
  }

  // ───────── Saisie libre ─────────
  input(text, opts = {}) {
    if (this.over) return;
    if (this.c.appel) return Appel.input(this, text, opts);
    if (this.c.geste) return Geste.input(this, text, opts);
    if (this.strict && !opts.force) {
      // Gestes demandés avec le nom du signe (« je cherche un astérixis ») : la chambre sait lequel faire
      const n = NLP.normalize(text), g = /^(maintenant |ensuite |puis |alors )?(je|j) (re)?(cherche|teste|verifie|examine|evalue|regarde|explore|controle|apprecie|inspecte|fais)\b/.test(n) && ROOM_GESTES.find(([re, id]) => re.test(n) && (PERCU[id] || (this.strict.percu || {})[id]));
      if (this.constat(text)) return;
      // Gestes propres à la station (« montrez-moi vos dents »), sauf si c'est une question à l'entourage
      const own = (this.strict.gestes || []).filter(([re]) => re.test(n)).map(x => x[1]);
      if (own.length && !/\?\s*$/.test(text) && !/^(est ce|avait|a t il|avez vous|depuis|quand|il (a|avait))\b/.test(n)) return this.emit([...new Set(own)].flatMap(id => this.act(id)));
      if (g) return this.emit(this.act(g[1]));
    }
    let matches;
    if (opts.force) {
      // L'étudiant a choisi une action proposée pour une phrase non comprise : on la joue et on retient la formulation.
      const it = this.chatIntents.find(i => i.id === opts.force);
      if (!it) return;
      matches = [{ id: it.id, it, score: 99, toks: new Set() }];
      const k = this.unrecognized.lastIndexOf(text);
      if (k >= 0) this.unrecognized.splice(k, 1);
      NLP.learn(text, it.id);
    } else matches = NLP.match(text, this.chatIntents);
    // Visite du matin (hôpital vivant) : « comment allez-vous ? », « vous avez bien dormi ? » ouvrent l'interrogatoire
    if (this.c.horsTxt && !opts.force && /\b(comment (vous )?(vous |te )?(sentez|sens|allez|vas|va|ca va)|vous (vous )?sentez (vous )?(mieux|bien|comment)|ca va( mieux| bien)?|allez vous (mieux|bien)|vous allez (mieux|bien)|(bien|mal) dormi|passee? (la|une bonne|votre) nuit|quoi de neuf)\b/.test(NLP.normalize(text)) && !matches.some(m => m.id === 'motif'))
      matches.push({ id: 'motif', it: this.intents.find(i => i.id === 'motif'), score: 1, toks: new Set() });
    // Examen détaillé (AVC) : « je teste la force » vaut le geste précis, pas « examen neurologique » en bloc
    if (matches.some(m => m.it.detail)) matches = matches.filter(m => m.it.detail || !['ex_neuro', 'ex_inspection', 'ex_glasgow', 'ex_pupilles', 'ex_membre'].includes(m.id));
    const out = [];
    const said = opts.force ? null : this.saidDx(text, matches);
    if (said) {
      if (!this.dx || this.dx.level !== 'full') {
        this.dx = { text, level: said.level, t: this.t };
        out.push({ who: 'system', text: '🧠 Diagnostic énoncé : retenu comme ton hypothèse principale.' });
      }
      // En annonçant, on n'examine pas : « vous avez un purpura » ne vaut pas inspection de la peau.
      if (said.annonce) matches.splice(0, matches.length, ...matches.filter(m => m.it.own || !['exam', 'interro'].includes(m.it.cat)));
      // « Vous avez un AVC » : c'est aussi l'annonce au patient.
      const ann = this.chatIntents.find(i => i.id === 'com_annonce');
      if (said.annonce && ann && !matches.some(m => m.id === 'com_annonce') && (!this.c.allowCats || this.c.allowCats.includes('com')))
        matches.push({ id: ann.id, it: ann, score: 1, toks: new Set() });
    }
    if (!matches.length && !said) {
      this.unrecognized.push(text);
      const allowed = this.c.allowCats ? this.chatIntents.filter(i => this.c.allowCats.includes(i.cat)) : this.chatIntents;
      if (this.ai && !opts.force && this.aiReady()) { this.askAI(text, allowed); return; }
      out.push(...this.notUnderstood(text, allowed));
    }
    // Une question générique sans réponse prévue pour ce cas ne s'ajoute pas à une phrase déjà comprise
    // (évite les « Je ne saurais pas trop dire » parasites).
    if (matches.length > 1) {
      const ans = this.c.answers || {};
      const noise = m => !m.it.own && ['interro', 'exam'].includes(m.it.cat) && !(m.id in ans);
      if (matches.some(m => !noise(m))) matches.splice(0, matches.length, ...matches.filter(m => !noise(m)));
      // Hors prise en charge clinique, un traitement ou examen générique absent de la grille n'accompagne pas une phrase déjà comprise.
      if (this.c.format && this.c.format !== 'clinique') {
        const inGrid = new Set(this.c.grid.flatMap(g => g.any || [g.id]));
        const stray = m => !m.it.own && ['ttt', 'para'].includes(m.it.cat) && !inGrid.has(m.id) && !(this.c.fx || {})[m.id];
        if (matches.some(m => !stray(m))) matches.splice(0, matches.length, ...matches.filter(m => !stray(m)));
      }
    }
    // « Je demande un scanner pour éliminer une hémorragie » : une prescription, pas une question au patient.
    if (!/\?\s*$/.test(text) && matches.some(m => ['para', 'ttt'].includes(m.it.cat)))
      matches.splice(0, matches.length, ...matches.filter(m => m.it.own || m.it.cat !== 'interro'));
    // Une question (« êtes-vous vacciné ? ») interroge : elle ne déclenche pas de traitement générique.
    if (/\?\s*$/.test(text) && matches.some(m => ['interro', 'com'].includes(m.it.cat))) {
      matches.splice(0, matches.length, ...matches.filter(m => m.it.own || m.it.cat !== 'ttt'));
    }
    // Négation (« je ne donne pas de… », « sans… », « surtout pas… ») : on ne déclenche ni traitement ni examen.
    const toks = NLP.tokenize(text);
    if (toks.some(w => ['pas', 'jamais', 'aucun', 'aucune', 'sans', 'eviter', 'evite', 'contre', 'arrete', 'arreter', 'arret', 'stoppe', 'stopper', 'suspends', 'suspendre'].includes(w))) {
      const neg = matches.filter(m => ['ttt', 'para'].includes(m.it.cat) && !m.it.own && m.id !== 'tt_stop_med');
      if (neg.length) {
        matches.splice(0, matches.length, ...matches.filter(m => !neg.includes(m)));
        if (!matches.length) out.push({ who: 'system', text: '(Noté.)' });
      }
    }
    // Station d'un seul domaine : ce que la vignette exclut n'est ni joué ni compté.
    if (this.c.allowCats) {
      const off = matches.filter(m => !this.c.allowCats.includes(m.it.cat));
      if (off.length) {
        matches.splice(0, matches.length, ...matches.filter(m => !off.includes(m)));
        // Une phrase déjà comprise dans le domaine de la station : on ignore le reste sans le signaler.
        if (matches.length) off.length = 0;
      }
      if (off.length) {
        const noPatient = this.c.stationType === 'SANS' && off.some(m => ['interro', 'exam'].includes(m.it.cat));
        out.push({ who: 'system', text: this.c.horsTxt && !noPatient ? this.c.horsTxt : noPatient
          ? '🚫 Pas de patient dans cette station : les données cliniques sont sur la vignette (📋).'
          : `🚫 Hors consigne (${off.map(m => m.it.label).join(', ')}) : la vignette dit que vous ne devez pas le faire ici. Non compté.` });
      }
    }
    // La voie veineuse d'abord, si elle est dans la même phrase qu'un traitement IV
    matches.sort((a, b) => (b.id === 'tt_vvp') - (a.id === 'tt_vvp'));
    for (const m of matches) out.push(...this.act(m.id));
    // Pas de doublons (« (Noté.) » répété quand une phrase coche plusieurs éléments)
    this.emit(out.filter((o, i) => !out.slice(0, i).some(p => p.who === o.who && p.text === o.text)));
  }

  // Réponse quand rien n'a été compris : « Pardon ? » si c'était une question, puis « Tu voulais dire » (boutons).
  notUnderstood(text, allowed, first = []) {
    if (this.c.geste) return Geste.pasCompris();
    if (this.c.appel) return Appel.pasCompris(); // pas de suggestions : elles diraient ce qu'il faut transmettre
    const isQuestion = /\?\s*$/.test(text) || /^(est-ce|avez|êtes|etes|vous|quel|quand|comment|où|ou |depuis|pourquoi|combien|as-tu|tu )/i.test(text.trim());
    const suggest = first.map(id => allowed.find(i => i.id === id)).filter(Boolean).map(i => ({ id: i.id, label: i.label }));
    for (const sg of NLP.suggest(text, allowed, 4)) if (suggest.length < 3 && !suggest.some(x => x.id === sg.id || x.label === sg.label)) suggest.push(sg);
    const out = [];
    if (isQuestion) out.push({ who: this.speakerWho(), text: "Pardon ? Je n'ai pas bien compris votre question…" });
    out.push(suggest.length
      ? { who: 'system', text: isQuestion ? 'Tu voulais dire :' : 'Pas compris. Tu voulais dire :', suggest, src: text }
      : { who: 'system', text: isQuestion ? 'Reformule avec des mots simples.' : 'Action non reconnue. Reformulez plus simplement (ex. « je prescris un ECG », « j\'ausculte les poumons »).' });
    return out;
  }

  // Les mots-clés n'ont rien trouvé : on demande à l'IA laquelle des actions de la station correspond.
  // Sûre d'elle → l'action est jouée (et la phrase apprise) ; sinon → boutons triés par l'IA ; en panne → comme sans IA.
  askAI(text, allowed) {
    const key = 'ai' + (++this.aiSeq);
    this.emit([{ who: 'system', text: '🤖 Je réfléchis…', mid: key }]);
    // Toutes les actions sont proposées à l'IA : un geste interdit par la vignette est ainsi reconnu,
    // puis signalé « Hors consigne » (non compté) au lieu d'un simple « non reconnu ».
    const all = this.chatIntents;
    const actions = all.map(i => ({ id: i.id, label: i.label, cat: (CATS[i.cat] || {}).label || i.cat }));
    const p = this.c.patient || {};
    const contexte = [this.c.format && this.c.format !== 'clinique' ? 'format ' + this.c.format : '', this.c.stationType === 'SANS' ? 'station sans patient (on parle à l’examinateur)' : '',
      p.age != null ? `patient de ${p.ageLabel || p.age + ' ans'}` : '', this.c.geste ? 'l’étudiant décrit les étapes de ce geste technique : ' + this.c.geste.t : this.c.appel ? 'l’étudiant transmet ce patient par téléphone à : ' + this.c.appel.qui : this.c.speaker ? 'accompagné de ' + this.c.speaker.label : '',
      this.c.short ? 'situation : ' + this.c.short : ''].filter(Boolean).join(' ; ');
    const done = res => {
      if (this.over) return this.emit([{ who: 'system', text: '', replace: key }]);
      if (res && res.id && res.confiance >= 0.8) {
        const it = all.find(i => i.id === res.id);
        this.emit([{ who: 'system', text: `🤖 Compris comme : ${it.label}`, replace: key }]);
        this.input(text, { force: res.id });
      } else {
        const first = res ? [res.id, ...(res.autres || [])].filter(Boolean) : [];
        const out = this.notUnderstood(text, allowed, first);
        out[0].replace = key;
        this.emit(out);
      }
    };
    Promise.resolve().then(() => this.ai(text, actions, contexte)).then(done, () => done(null));
  }

  // Le diagnostic du cas est-il énoncé dans la phrase (« vous avez un AVC », « je pense à une appendicite ») ?
  // Pas dans une question ni quand on cherche à l'éliminer (« avez-vous déjà eu un AVC ? », « pour éliminer une EP »).
  saidDx(text, matches = []) {
    const d = this.c.dx;
    if (!d) return null;
    const level = NLP.test(text, d.full) ? 'full' : d.partial && NLP.test(text, d.partial) ? 'partial' : null;
    if (!level) return null;
    const n = ' ' + NLP.normalize(text) + ' ';
    if (/\?\s*$/.test(text) || /^\s*(est ce|avez vous|as tu|etes vous|a t il|a t elle|y a t il|vous avez deja|avez)\b/.test(n.trim())) return null;
    if (/ (deja|antecedent|antecedents|famille|familial|eliminer|elimine|exclure|exclu|ecarter|rechercher|recherche|cherche|risque|eviter|prevenir|prevention|pas|aucun|aucune|sans|si) /.test(n)) return null;
    const annonce = / (vous avez|vous faites|vous presentez|vous souffrez|souffrez|atteint|atteinte|votre enfant a|votre fils a|votre fille a|il a|elle a|il fait|elle fait|il s agit|s agit|c est|ca ressemble|ressemble|on pense|je pense|nous pensons|on suspecte|je suspecte|suspicion|probablement|probable|evoque|evoquons|evocateur|diagnostic|compatible|en faveur|on a trouve|montre|montrent|retrouve|confirme|confirment|malheureusement) /.test(n);
    // « Vous avez fait un malaise », « je prends la tension » : une question ou un geste ordinaire qui contient
    // un mot du diagnostic. Sans formule d'annonce explicite, on ne le compte pas comme diagnostic.
    const strong = / (il s agit|s agit|c est|ca ressemble|on pense|je pense|nous pensons|on suspecte|je suspecte|suspicion|probablement|probable|evoque|evoquons|evocateur|diagnostic|compatible|en faveur|on a trouve|montre|montrent|confirme|confirment|malheureusement|souffrez|atteint|atteinte) /.test(n);
    // On ne l'écarte que si ces mots-là sont entièrement expliqués par la question ou le geste.
    const dxToks = NLP.hit(text, level === 'full' ? d.full : d.partial);
    if (!strong && dxToks && matches.some(m => !m.it.own && ['interro', 'exam', 'para'].includes(m.it.cat) && [...dxToks].every(i => m.toks.has(i)))) return null;
    return { level, annonce };
  }

  speakerWho() { return this.c.speaker ? 'companion' : 'patient'; }

  // Geste fait dans la chambre 3D (clic sur le patient ou un objet)
  gesture(id) { if (!this.over) this.emit(this.act(id)); }
  say(text) { if (!this.over) this.emit([{ who: 'narrator', text }]); }
  mark(id) { if (!this.over && !this.done.has(id)) this.done.set(id, this.t); }
  // Pavillon posé assez longtemps, bien placé ou non : le geste est fait, sans dire si l'endroit est bon.
  listen(id) {
    if (this.over || this.done.has(id)) return;
    this.done.set(id, this.t);
    this.say(id === 'ex_ap' ? '🩺 Auscultation du dos réalisée.' : '🩺 Auscultation de la face avant du thorax réalisée.');
  }

  // L'étudiant dit ce qu'il a trouvé (« souffle diastolique au foyer aortique », « pas de déficit »).
  // Réponse neutre : la justesse n'est révélée qu'au débrief. Renvoie false si la phrase ne conclut rien.
  constat(text) {
    const n = NLP.normalize(text);
    if (/\?\s*$/.test(text) || /^(est ce|avez|as tu|etes|vous avez (deja|eu)|pouvez|sentez|y a t il)\b/.test(n) || /\b(je (re)?cherche|a la recherche|rechercher|eliminer|je vais)\b/.test(n)) return false;
    // « je teste la raideur de nuque » annonce un geste ; « je palpe et je trouve une raideur » conclut
    if (/^(maintenant |ensuite |puis |alors )?(je|j) (teste|verifie|examine|evalue|regarde|palpe|calcule|fais|mesure|percute|ausculte|prends|explore|controle|apprecie|inspecte|realise|observe si|compare|demande)\b/.test(n) && !/\b(entends|trouve|retrouve|constate|note|vois|sens|percois|il a|elle a|il y a|qui est|qui sont|est|sont|positi\w*|negati\w*|normale?s?|normaux|pas de|sans|\d+)\b/.test(n.replace(/\bs (il|elle) (y )?(a|est)\b/g, ''))) return false;
    let found = false;
    for (const [id, k] of Object.entries(this.strict.constats || {})) {
      const seul = this.jugeGlasgow(id, n) || k.juge(n);
      const old = this.said[id];
      // « souffle diastolique »… puis « il est au foyer aortique » : les deux phrases se complètent
      const r = !old || (seul && seul.note === 0) ? seul : [seul, /\b(foyer|gauche|droite?|diastolique|temps)\b/.test(n) || seul ? k.juge(old.textes.concat(n).join(' ')) : null].filter(Boolean).sort((a, b) => b.note - a.note)[0];
      if (!r || (!seul && old && r.note <= old.note)) continue;
      found = true;
      const garde = old && !(seul && seul.note === 0) && old.note !== 0;
      this.said[id] = { text: garde && !(seul && seul.note === 1) ? old.text + ' … ' + text : text, note: r.note, pourquoi: r.pourquoi || '', tot: !this.done.has(id), t: this.t, textes: garde ? old.textes.concat(n) : [n] };
    }
    const libre = /\b(normale?s?|normaux|souples?|indolores?|sans (anomalie|particularite)|ras|reacti\w*|intacte?s?|pas d|pas de|absence d|aucune?|(je|on) (re)?(trouve|constate|note|entends?|percois|observe|vois|sens)|j entends|il (est|y a|a)|presence)\b/.test(n)
      && /\b(abdomen|ventre|pupilles?|mollets?|oedemes?|ganglions?|adenopathies?|nuque|raideur|jugulaires?|turgescence|conscient|glasgow|gorge|sueurs?|transpire|pale|paleur|cyanose|marbrures?|constantes|hypertendu|hypertension|tachycard\w*|polypn\w*|peau|orient\w*|defense|contracture|douloureux|souffrant|algique)\b/.test(n);
    if (!found && !libre) return false;
    this.notes.push({ text, t: this.t });
    this.emit([{ who: 'system', text: '📝 Constat noté.' }]);
    // La politesse dite dans la même phrase compte quand même
    const com = NLP.match(text, this.chatIntents).filter(m => m.it.cat === 'com' && m.id !== 'com_annonce');
    this.emit(com.flatMap(m => this.act(m.id)));
    return true;
  }

  // Garde : la conscience peut changer (attente trop longue, traitement efficace). On décrit et on juge alors l'état actuel.
  get eveilChange() { return !!(this.strict && this.strict.garde && this.c.vitals && this.c.vitals.gcs != null && Math.abs(this.v.gcs - this.c.vitals.gcs) >= 2); }
  eveil(id) {
    if (id !== 'ex_glasgow' || !this.eveilChange) return null;
    const g = Math.round(this.v.gcs), x = this.c.patient.sex === 'F' ? 'Elle' : 'Il', l = x.toLowerCase();
    return g >= 15 ? `${x} a les yeux ouverts, te dit son nom, où ${l} est et la date, et serre ta main quand tu le demandes.`
      : g === 14 ? `${x} a les yeux ouverts et serre ta main quand tu le demandes. ${x} fait des phrases, mais se trompe de jour.`
      : g === 13 ? `${x} ouvre les yeux quand tu lui parles et serre ta main. ${x} fait des phrases, mais se trompe de jour.`
      : g >= 11 ? `${x} ouvre les yeux quand tu lui parles, ${g === 12 ? 'fait des phrases sans savoir où ' + l + ' est' : 'lâche des mots sans rapport'}, et repousse ta main quand tu lui pinces le trapèze.`
      : g >= 9 ? `${x} ouvre les yeux quand tu lui pinces le trapèze, ${g === 10 ? 'lâche des mots sans rapport' : 'gémit'}, et repousse ta main.`
      : g >= 6 ? `Même quand tu lui pinces le trapèze, ses yeux restent fermés. ${x} ${g === 6 ? 'ne fait aucun son' : 'gémit'} et ${g === 8 ? 'repousse ta main' : 'retire son bras'}.`
      : `Même quand tu lui pinces le trapèze, ses yeux restent fermés. ${x} ne répond presque plus.`;
  }
  jugeGlasgow(id, n) {
    if (id !== 'ex_glasgow' || !this.eveilChange) return null;
    const m = n.match(/\b(?:glasgow|gcs)\D{0,14}(\d+)\b/); if (!m) return null;
    return Math.abs(m[1] - Math.round(this.v.gcs)) <= 1 ? { note: 1 } : { note: 0, pourquoi: `Son état avait changé : à ce moment-là, le Glasgow était à ${Math.round(this.v.gcs)}.` };
  }

  // Pavillon bien placé : renvoie le nombre d'endroits faits ; au dernier, le résultat de l'examen est donné.
  spot(id, key) {
    const gate = this.gates && this.gates[id];
    if (this.over || !gate) return 0;
    const set = this.spots[id] = this.spots[id] || new Set();
    if (!set.has(key)) { set.add(key); if (set.size === gate.total && !this.strict) this.gesture(id); }
    return set.size;
  }

  act(id) {
    const it = this.intents.find(i => i.id === id);
    if (!it) return [];
    if (it.alias) return it.alias.flatMap(a => this.act(a));
    const gate = this.gates && this.gates[id];
    if (gate && (this.strict || !this.done.has(id)) && ((this.spots[id] || { size: 0 }).size < gate.total || this.strict)) {
      this.onGate && this.onGate(id);
      return [{ who: 'narrator', text: gate.msg }];
    }
    if (this.strict && id === 'ex_pouls' && !(this.strict.percu || {}).ex_pouls) {
      this.onGate && this.onGate(id);
      return [{ who: 'narrator', text: this.strict.poulsBas ? '✋ À toi : touche l’endroit où tu veux prendre le pouls, des deux côtés, ou écris lequel (« je palpe le pouls… »).' : '💪 À toi : brassard ou main, sur le patient.' }];
    }
    const fx = (this.c.fx || {})[id] || {};
    // « J'examine le patient » : on demande de préciser, sauf si ce cas donne un examen d'ensemble (et, en chambre, s'il est décrit)
    if (it.clarify && !fx.say && !(this.strict ? (this.strict.percu || {})[id] : (this.c.answers || {})[id])) return [{ who: it.who || 'nurse', text: it.def }];

    // Prérequis (ex. voie veineuse)
    const needs = fx.needs || (it.needsIV ? { any: ['tt_vvp'], msg: "Docteur, ce patient n'a pas de voie veineuse : je ne peux pas passer ça en IV." } : null);
    // Sans patient, on énonce une stratégie : pas de prérequis pratique (voie veineuse…).
    if (needs && this.c.stationType !== 'SANS' && !needs.any.some(n => this.done.has(n))) {
      if (needs.pen && !this.penalties.has(id + ':needs')) this.penalties.set(id + ':needs', { pen: needs.pen, why: needs.why || needs.msg, label: it.label });
      return [{ who: 'nurse', text: needs.msg }];
    }

    const first = !this.done.has(id);
    if (first) this.done.set(id, this.t);
    if (fx.pen && first) this.penalties.set(id, { pen: fx.pen, why: fx.why || '', label: it.label });
    const ans = this.c.answers || {};

    switch (it.cat) {
      case 'com':
      case 'interro': {
        if (this.c.stationType === 'SANS') return [{ who: 'system', text: `✓ ${it.label}` }];
        const text = this.tpl(ans[id] ?? it.def);
        const who = it.who || this.speakerWho();
        return [{ who, text }];
      }
      case 'exam': {
        if (id === 'ex_constantes' && this.strict && this.strict.v) this.scoped = true;
        if (id === 'ex_constantes' && this.c.vitals) { this.scoped = true; return [{ who: 'narrator', text: '📟 Patient scopé : ' + this.vitalsText() }]; }
        if (this.strict) {
          this.onExam && this.onExam(id);
          const brut = this.eveil(id) ?? (this.strict.percu || {})[id] ?? accord(PERCU[id], this.c.patient.sex);
          if (id === 'ex_constantes' && this.strict.v && !brut) return [{ who: 'narrator', text: '📟 Le scope est branché, regarde l’écran.' + (ans[id] ? ' ' + ans[id] : '') }];
          // Un geste que la chambre ne sait pas montrer : on ne peut pas le deviner, le résultat reste donné.
          if (!brut) return [{ who: 'narrator', text: `🩺 ${it.label} (pas encore visible dans la chambre, résultat donné) : ${ans[id] ?? it.def}` }];
          return [{ who: 'narrator', text: '✋ ' + brut }].concat(this.guided ? [{ who: 'narrator', text: '💡 ' + (ans[id] ?? it.def) }] : []);
        }
        return [{ who: 'narrator', text: '🩺 ' + (ans[id] ?? it.def), title: it.label }];
      }
      case 'para': {
        if (!first) return [{ who: 'nurse', text: `${it.label} : déjà demandé${this.pending.some(p => p.id === id) ? ', le résultat arrive.' : '.'}` }];
        const delay = fx.delay ?? it.delay ?? 60;
        this.pending.push({ id, at: this.t + delay, label: it.label, text: ans[id] ?? it.def, media: (this.c.media || {})[id] });
        return [{ who: 'nurse', text: `${it.label} : c'est demandé. Résultat dans ~${delay < 60 ? delay + ' s' : Math.round(delay / 60) + ' min'} (temps accéléré).` }];
      }
      case 'raison':
        return [{ who: 'narrator', text: '🧠 ' + (ans[id] ?? it.def) }];
      case 'ecrit':
        return [{ who: 'nurse', text: ans[id] ?? it.def }];
      case 'ttt': {
        if (id === 'tt_choc_ext' || id === 'tt_mce') return this.resus(id, first);
        if (!first && !fx.repeat) return [{ who: 'nurse', text: `${it.label} : c'est déjà fait.` }];
        if (fx.eff) this.applyEff(fx.eff);
        if (fx.stab) this.factor -= fx.stab;
        // Hors prise en charge clinique (annonce, éducation, rédaction…), on explique ou on prescrit : rien n'est « administré ».
        const talkOnly = this.c.stationType === 'SANS' || ['annonce', 'education', 'ecrit', 'consultation'].includes(this.c.format);
        const msgs = [fx.say ? { who: 'nurse', text: fx.say } : talkOnly ? { who: 'system', text: `📝 Noté : ${it.label}.` } : { who: 'nurse', text: it.def }];
        if (fx.react) msgs.push({ who: this.speakerWho(), text: fx.react });
        return msgs;
      }
    }
    return [];
  }

  resus(id, first) {
    if (!this.arrest) {
      if (!this.penalties.has(id)) this.penalties.set(id, { pen: 3, why: "Geste de réanimation sur un patient qui n'est pas en arrêt cardiaque : faute grave.", label: INTENT_BY_ID[id].label });
      return [{ who: 'nurse', text: "Docteur… le patient est conscient et a un pouls !" }];
    }
    if (id === 'tt_mce') {
      this.arrest.limit += 45;
      return [{ who: 'nurse', text: 'Massage cardiaque externe débuté (30:2). Le défibrillateur arrive. Le rythme est toujours choquable !' }];
    }
    const before = this.arrest.before;
    this.arrest = null;
    Object.assign(this.v, before, { pas: Math.max(95, before.pas - 20), spo2: Math.max(92, before.spo2 - 2), fc: 105 });
    this.factor = Math.min(this.factor, 0.3);
    return [{ who: 'nurse', text: '⚡ Choc électrique délivré (150-200 J biphasique) : retour en rythme sinusal, le patient reprend un pouls. Ouf.' }];
  }

  vitalsText() {
    const v = this.v, r = Math.round;
    const parts = [];
    if (v.fc != null) parts.push(`FC ${r(v.fc)}/min`);
    if (v.pas != null) parts.push(`PA ${r(v.pas)}/${r(v.pad)} mmHg`);
    if (v.fr != null) parts.push(`FR ${r(v.fr)}/min`);
    if (v.spo2 != null) parts.push(`SpO₂ ${r(v.spo2)} %`);
    if (v.temp != null) parts.push(`T° ${v.temp.toFixed(1)} °C`);
    if (v.gcs != null) parts.push(`GCS ${r(v.gcs)}`);
    return parts.join(' · ');
  }

  // ───────── Document rédigé ─────────
  // Le texte entier est analysé : chaque élément attendu présent est compté (sans limite de nombre, contrairement à l'oral).
  writeDoc(text) {
    if (this.over || !text.trim()) return;
    this.docText = text;
    const fx = this.c.fx || {};
    // On retire ce que la version précédente du document avait apporté (ce qui a été fait à l'oral reste acquis).
    for (const id of this.docDone || []) { this.done.delete(id); this.penalties.delete(id); }
    this.docDone = new Set();
    const flat = text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe');
    const found = i => i.re ? new RegExp(i.re, 'i').test(flat) : !!i.kw && NLP.test(text, i.kw);
    const hits = this.intents.filter(i => (i.docOnly || i.cat === 'ttt' || i.cat === 'para' || i.cat === 'ecrit' || i.own) && found(i));
    for (const it of hits) {
      if (this.done.has(it.id)) continue;
      this.done.set(it.id, this.t);
      this.docDone.add(it.id);
      const f = fx[it.id] || {};
      if (f.pen) this.penalties.set(it.id, { pen: f.pen, why: f.why || '', label: it.label });
    }
    const label = (this.c.write && this.c.write.label) || 'Document';
    this.emit([{ who: 'system', text: `📝 ${label} remis(e) à l'examinateur. Tu peux encore le modifier jusqu'à la fin : seule la dernière version compte.` }]);
  }

  // ───────── Diagnostic ─────────
  setDx(text) {
    const d = this.c.dx;
    if (!d) return;
    let level = 'none';
    if (NLP.test(text, d.full)) level = 'full';
    else if (d.partial && NLP.test(text, d.partial)) level = 'partial';
    this.dx = { text, level, t: this.t };
    this.emit([{ who: 'system', text: `🧠 Hypothèse diagnostique notée : « ${text} »` }]);
  }

  // ───────── Score ─────────
  result() {
    const items = [], cats = {};
    let earned = 0, max = 0;
    for (const g of this.c.grid) {
      const ids = g.any || [g.id];
      const first = ids[0];
      const it = INTENT_BY_ID[first] || (this.c.extraIntents || []).find(i => i.id === first);
      const cat = g.cat || (first === 'dx' ? 'raison' : it?.cat || 'raison');
      const label = g.label || (first === 'dx' ? 'Diagnostic principal' : it?.label || first);
      let got = 0, note = '';
      if (first === 'dx') {
        if (this.dx?.level === 'full') got = g.pts;
        else if (this.dx?.level === 'partial') { got = g.pts / 2; note = 'Diagnostic incomplet ou imprécis'; }
        else note = this.dx ? `Vous avez proposé « ${this.dx.text} »` : 'Aucun diagnostic annoncé';
      } else {
        const times = ids.filter(i => this.done.has(i)).map(i => this.done.get(i));
        if (times.length) {
          const at = Math.min(...times);
          got = g.pts;
          if (g.before && at > g.before) { got = g.pts / 2; note = `Fait trop tard (${fmt(at)} au lieu de < ${fmt(g.before)})`; }
          if (g.beforeIds) {
            const tooLate = g.beforeIds.filter(b => this.done.has(b) && this.done.get(b) < at);
            if (tooLate.length) { got = g.pts / 2; note = 'Aurait dû être fait AVANT : ' + tooLate.map(b => INTENT_BY_ID[b]?.label || b).join(', '); }
          }
          if (this.demi.has(first)) { got = g.pts / 2; note = this.demi.get(first); }
          if (!note) note = `Fait à ${fmt(at)}`;
        } else note = 'Non fait';
        const part = this.part.get(first);
        if (part) { got = Math.round(g.pts * part.f * 4) / 4; note = part.note; }
        // Auscultation en 3D : points au prorata des endroits bien placés
        const gid = ids.find(i => this.gates && this.gates[i]);
        if (gid) {
          const gate = this.gates[gid], set = this.spots[gid] || new Set();
          if (set.size && !times.length) got = Math.round(g.pts * set.size / gate.total * 4) / 4;
          const missing = Object.keys(gate.noms).filter(k => !set.has(k)).map(k => gate.noms[k]);
          if (set.size || !times.length) note = `${set.size}/${gate.total} ${gate.mot} bien placés` + (missing.length ? ` (manque : ${missing.join(', ')})` : '');
        }
        // Mode strict : moitié des points pour le geste, moitié pour la conclusion dite par l'étudiant
        const val = i => { const G = this.gates && this.gates[i], x = this.said[i]; return (!this.done.has(i) ? 0 : G ? (this.spots[i] || { size: 0 }).size / G.total : 1) + (x && !x.tot ? x.note : 0); };
        const cid = this.strict && ids.filter(i => (this.strict.constats || {})[i]).sort((a, b) => val(b) - val(a))[0]; // « cœur ou poumons » : le mieux réussi des deux
        if (cid) {
          const gate = this.gates && this.gates[cid], part = !this.done.has(cid) ? 0 : gate ? (this.spots[cid] || { size: 0 }).size / gate.total : 1;
          const x = this.said[cid], ok = x && !x.tot ? x.note : 0;
          got = Math.round(g.pts * (part + ok) / 2 * 100) / 100;
          note = `Geste : ${gate ? `${(this.spots[cid] || { size: 0 }).size}/${gate.total} ${gate.mot} bien placés` + (cid === gid && /\(manque/.test(note) ? ' ' + note.slice(note.indexOf('(manque')) : '') : part ? 'fait' : 'non fait'} · Conclusion : ${!x ? 'non dite' : x.tot ? 'dite sans avoir examiné avant' : ok === 1 ? 'juste' : ok ? 'incomplète' : 'fausse'}`;
        }
      }
      earned += got; max += g.pts;
      cats[cat] = cats[cat] || { earned: 0, max: 0 };
      cats[cat].earned += got; cats[cat].max += g.pts;
      items.push({ label, cat, pts: g.pts, got, note, crit: !!g.crit });
    }
    // Récapitulatif de l'examen (mode strict) : ce que tu as fait, dit, et ce qu'il fallait trouver
    const examen = this.strict ? Object.entries(this.strict.constats || {}).map(([id, k]) => {
      const gate = this.gates && this.gates[id], set = this.spots[id] || new Set(), x = this.said[id];
      return { nom: k.nom, fait: this.done.has(id), places: gate ? Object.keys(gate.noms).map(e => ({ nom: gate.noms[e], ok: set.has(e) })) : null, dit: x ? x.text : '', note: x && !x.tot ? x.note : x ? 0 : null, pourquoi: x ? (!x.tot ? '' : this.done.has(id) ? 'Dit avant d’avoir examiné : il fallait le redire après le geste. ' : 'Dit sans avoir examiné : ça ne compte pas. ') + x.pourquoi : '', attendu: k.attendu };
    }).concat([...this.done.keys()].filter(id => PERCU[id] && !(this.strict.constats || {})[id]).map(id => ({ nom: INTENT_BY_ID[id].label, fait: true, places: null, dit: '', note: null, pourquoi: '', attendu: (this.c.answers || {})[id] ?? INTENT_BY_ID[id].def }))) : null;
    const pens = [...this.penalties.values()];
    const penTotal = pens.reduce((s, p) => s + p.pen, 0);
    const net = Math.max(0, earned - penTotal);
    let score20 = Math.round((net / max) * 200) / 10;
    const missedCrit = items.filter(i => i.crit && i.got === 0);
    if (this.dead) score20 = Math.min(score20, 5);
    return { score20, earned, max, penTotal, pens, cats, items, missedCrit, dead: this.dead, dx: this.dx, doc: this.docText, examen, notes: this.notes, unrecognized: this.unrecognized, time: this.t };
  }
}

function fmt(s) { s = Math.round(s); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }
