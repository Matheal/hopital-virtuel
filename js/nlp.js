// Compréhension du texte libre par mots-clés (100 % local, gratuit, hors ligne).
// Un motif = une suite de "racines" séparées par des espaces ; toutes doivent être présentes
// dans la phrase (dans n'importe quel ordre). "a|b" = alternatives. "mot$" = mot exact.
// Les motifs d'une même intention sont séparés par ";".
const NLP = (() => {
  const STOP = new Set(('le la les l de d du des un une et en dans sur pour par avec ce c cet cette ces se s sa son ses ' +
    'mon ma mes ton ta tes votre vos leur leurs je j tu il elle on nous vous ils elles me m te t lui y que qu qui quoi ' +
    'est sont suis es etes etre avez as ai avons ont avoir ne n plus tres bien alors donc si oui euh bon ok okay ' +
    'demande demander demandons prescris prescrire prescrit prescription fais faire realise realiser veux voudrais aimerais ' +
    'a au aux est-ce peu un petit petite peut pouvez pourriez pourrais dire dites madame monsieur mr mme docteur').split(' '));

  function normalize(text) {
    return String(text).toLowerCase()
      .replace(/œ/g, 'oe').replace(/æ/g, 'ae')
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, ' ').replace(/\banti d\b/g, 'antid').replace(/\bm appelle\b/g, 'mappelle')
      .replace(/\bmots de\b/g, 'maux de')
      // Mots familiers → mots attendus par les motifs
      .replace(/\b(bide|bidon)\b/g, 'ventre').replace(/\bclopes?\b/g, 'cigarette').replace(/\btoubib\b/g, 'medecin')
      // « avez-vous bu », « j'ai bu » : le verbe boire, pas la bandelette urinaire (BU)
      .replace(/\b(vous|tu|il|elle|j ai|ai|as|a|avez|avons|ont|on|deja|jamais|rien|trop|pas) bu\b/g, '$1 boire')
      .replace(/^\s*(d accord|ok|okay|tres bien|bien|merci|alors|euh|bon)( madame| monsieur)?\b/, '').trim();
  }
  function tokenize(text) {
    return normalize(text).split(' ').filter(w => w && !STOP.has(w));
  }

  const cache = new Map();
  function compile(kw) {
    if (cache.has(kw)) return cache.get(kw);
    // Les mots vides (« qu », « vos », « on »…) sont retirés des phrases : on les retire donc aussi des motifs,
    // sinon un motif qui en contient ne pourrait jamais être reconnu.
    const patterns = kw.split(';').map(p => p.trim()).filter(Boolean).map(p =>
      p.split(/\s+/).filter(Boolean).map(stem => stem.split('|').filter(Boolean).map(a => {
        const exact = a.endsWith('$');
        return { w: normalize(exact ? a.slice(0, -1) : a).replace(/ /g, ''), exact };
      }).filter(a => a.w && !STOP.has(a.w))).filter(alts => alts.length)).filter(p => p.length);
    cache.set(kw, patterns);
    for (const pat of patterns) for (const alts of pat) for (const a of alts) if (a.w.length >= 4) (a.exact ? vocabExact : vocab).add(a.w);
    return patterns;
  }

  // Vocabulaire connu : tout mot qui commence par une racine d'un motif est un vrai mot, pas une faute de frappe.
  // Sans ça, « chirurgicaux » passait pour une faute de « chirurgical(e) », « douleur » pour « double »…
  const vocab = new Set(), vocabExact = new Set(), knownCache = new Map();
  function known(tok) {
    if (knownCache.has(tok)) return knownCache.get(tok);
    let k = vocabExact.has(tok);
    for (let n = 4; !k && n <= tok.length; n++) if (vocab.has(tok.slice(0, n))) k = true;
    knownCache.set(tok, k);
    return k;
  }
  function prime(intents) {
    if (intents.length === primed.n && intents[0] === primed.first) return;
    for (const it of intents) compile(it.kw || '');
    knownCache.clear();
    primed.n = intents.length; primed.first = intents[0];
  }
  const primed = { n: 0, first: null };

  function lev(a, b) {
    if (Math.abs(a.length - b.length) > 1) return 2;
    const m = a.length, n = b.length, d = Array.from({ length: m + 1 }, (_, i) => [i]);
    for (let j = 1; j <= n; j++) d[0][j] = j;
    for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      // deux lettres inversées (« ausclute ») = une seule faute
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
    return d[m][n];
  }

  function altMatches(tok, alt) {
    if (alt.exact) return tok === alt.w;
    if (tok.startsWith(alt.w)) return true;
    if (alt.w.length >= 6 && tok.length >= alt.w.length - 1 && !known(tok)) {
      // tolérance d'une faute de frappe sur la racine
      return lev(tok.slice(0, alt.w.length), alt.w) <= 1 || lev(tok.slice(0, alt.w.length + 1), alt.w) <= 1 ||
        lev(tok.slice(0, alt.w.length - 1), alt.w) <= 1;
    }
    return false;
  }

  function matchPattern(tokens, stems) {
    const used = new Set();
    let score = 0;
    for (const alts of stems) {
      let found = -1, len = 0;
      for (let i = 0; i < tokens.length && found < 0; i++) {
        if (used.has(i)) continue;
        for (const a of alts) if (altMatches(tokens[i], a)) { found = i; len = a.w.length; break; }
      }
      if (found < 0) return null;
      used.add(found);
      score += len;
    }
    return { score: score + (stems.length - 1) * 3, toks: used };
  }

  function best(tokens, kw) {
    let top = null;
    for (const stems of compile(kw)) {
      const m = matchPattern(tokens, stems);
      if (m && (!top || m.score > top.score)) top = m;
    }
    return top;
  }

  // Renvoie les intentions reconnues (sans chevauchement de mots), les plus spécifiques d'abord.
  function match(text, intents, max = 3) {
    const tokens = tokenize(text);
    if (!tokens.length) return [];
    prime(intents);
    const mem = recall(tokens, intents);
    if (mem) return [mem];
    const cands = [];
    for (const it of intents) {
      const m = best(tokens, it.kw);
      if (m && m.score >= 2) cands.push({ id: it.id, score: m.score, toks: m.toks, it });
    }
    // À score égal, l'action propre au cas passe avant l'action générique.
    cands.sort((a, b) => b.score - a.score || (b.it.own ? 1 : 0) - (a.it.own ? 1 : 0));
    const taken = new Set(), out = [];
    for (const c of cands) {
      if ([...c.toks].some(i => taken.has(i))) continue;
      c.toks.forEach(i => taken.add(i));
      out.push(c);
      if (out.length >= max) break;
    }
    if (out.some(c => !c.it.clarify)) return out.filter(c => !c.it.clarify);
    return out;
  }

  function test(text, kw) { return !!best(tokenize(text), kw); }
  // Positions des mots de la phrase qui ont servi à reconnaître le motif (ou null).
  function hit(text, kw) { const m = best(tokenize(text), kw); return m ? m.toks : null; }

  // ───────── Phrases apprises ─────────
  // Quand l'app ne comprend pas et que l'étudiant choisit « tu voulais dire… », la phrase est retenue
  // sur l'appareil : la prochaine fois, la même formulation (ou presque) est reconnue directement.
  const LKEY = 'hv-learned';
  let learned = null;
  function loadLearned() {
    if (learned) return learned;
    try { learned = JSON.parse(localStorage.getItem(LKEY) || '[]'); } catch (e) { learned = []; }
    return learned;
  }
  function learn(text, id) {
    const toks = tokenize(text);
    if (!toks.length) return;
    const key = toks.join(' ');
    const L = loadLearned().filter(l => l.k !== key);
    L.unshift({ k: key, id });
    learned = L.slice(0, 500);
    try { localStorage.setItem(LKEY, JSON.stringify(learned)); } catch (e) { /* stockage plein ou privé */ }
  }
  function recall(tokens, intents) {
    const L = loadLearned();
    if (!L.length || !tokens.length) return null;
    const set = new Set(tokens);
    let top = null;
    for (const l of L) {
      const lt = l.k.split(' ');
      const inter = lt.filter(w => set.has(w)).length;
      const sim = inter / (set.size + lt.length - inter);
      if (sim >= 0.75 && (!top || sim > top.sim)) top = { sim, id: l.id };
    }
    if (!top) return null;
    const it = intents.find(i => i.id === top.id);
    return it ? { id: it.id, score: 99, toks: new Set(tokens.map((_, i) => i)), it } : null;
  }

  // ───────── « Tu voulais dire… ? » ─────────
  // Pour une phrase non comprise : les actions les plus proches (motif reconnu en partie, ou mots du libellé).
  const LABEL_STOP = new Set('avec sans pour dans les des une aux par sur son ses leur'.split(' '));
  function near(tok, w) {
    if (tok.length < 4 || w.length < 4) return tok === w;
    const n = Math.min(tok.length, w.length, 6);
    return tok.slice(0, n) === w.slice(0, n) || (n >= 6 && !known(tok) && lev(tok.slice(0, n), w.slice(0, n)) <= 1);
  }
  function suggest(text, intents, max = 3) {
    const tokens = tokenize(text);
    if (!tokens.length) return [];
    prime(intents);
    const out = [];
    for (const it of intents) {
      let s = 0;
      for (const stems of compile(it.kw || '')) {
        if (stems.length < 2) continue;
        let hit = 0, len = 0;
        for (const alts of stems) {
          const a = alts.find(a => tokens.some(t => altMatches(t, a)));
          if (a) { hit++; len += a.w.length; }
        }
        if (hit && len >= 4) s = Math.max(s, hit / stems.length + len / 100);
      }
      const lw = tokenize(it.label || '').filter(w => w.length >= 4 && !LABEL_STOP.has(w));
      const lh = lw.filter(w => tokens.some(t => near(t, w))).length;
      if (lh) s = Math.max(s, 0.45 + 0.2 * lh);
      if (s >= 0.5) out.push({ id: it.id, label: it.label, s, own: !!it.own });
    }
    out.sort((a, b) => b.s - a.s || b.own - a.own);
    const seen = new Set();
    return out.filter(o => !seen.has(o.label) && seen.add(o.label)).slice(0, max);
  }

  return { normalize, tokenize, match, test, hit, learn, recall, suggest };
})();
