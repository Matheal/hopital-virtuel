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
    return patterns;
  }

  function lev(a, b) {
    if (Math.abs(a.length - b.length) > 1) return 2;
    const m = a.length, n = b.length, d = Array.from({ length: m + 1 }, (_, i) => [i]);
    for (let j = 1; j <= n; j++) d[0][j] = j;
    for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[m][n];
  }

  function altMatches(tok, alt) {
    if (alt.exact) return tok === alt.w;
    if (tok.startsWith(alt.w)) return true;
    if (alt.w.length >= 6 && tok.length >= alt.w.length - 1) {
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

  return { normalize, tokenize, match, test };
})();
