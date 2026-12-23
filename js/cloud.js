// Comptes et données partagées via Supabase, en appelant directement son API (pas de bibliothèque).
// Auth : /auth/v1 (GoTrue) · Données : /rest/v1 (PostgREST), protégées par les règles de supabase/schema.sql.
const Cloud = (() => {
  const cfg = (typeof CLOUD_CONFIG !== 'undefined' && CLOUD_CONFIG) || {};
  const base = (cfg.url || '').replace(/\/+$/, '');
  const enabled = !!(base && cfg.anonKey);
  const KEY = 'hv.session';
  let session = null;       // { access_token, refresh_token, expires_at, user }
  let profile = null;       // { id, pseudo }
  let refreshing = null;
  const listeners = new Set();

  const redirectUrl = () => location.origin + location.pathname;
  const emit = () => listeners.forEach(f => { try { f(state()); } catch (e) { console.error(e); } });
  const state = () => ({ enabled, user: session && session.user, profile });

  function save(s) {
    session = s;
    if (s) localStorage.setItem(KEY, JSON.stringify(s)); else localStorage.removeItem(KEY);
  }
  function fromTokenResponse(r) {
    return { access_token: r.access_token, refresh_token: r.refresh_token,
      expires_at: r.expires_at || Math.floor(Date.now() / 1000) + (r.expires_in || 3600), user: r.user };
  }

  // Traduit les messages d'erreur de Supabase en français clair.
  function frError(j, status) {
    const raw = (j && (j.error_description || j.msg || j.message || j.error)) || '';
    const code = (j && (j.error_code || j.code)) || '';
    const m = raw.toLowerCase();
    if (m.includes('invalid login credentials')) return 'E-mail ou mot de passe incorrect.';
    if (m.includes('already registered') || code === 'user_already_exists') return 'Un compte existe déjà avec cet e-mail. Connecte-toi plutôt.';
    if (m.includes('email not confirmed')) return 'Confirme d’abord ton e-mail (clique sur le lien reçu par mail).';
    if (m.includes('password should be') || code === 'weak_password') return 'Mot de passe trop faible : au moins 8 caractères.';
    if (m.includes('unable to validate email') || code === 'email_address_invalid') return 'Adresse e-mail invalide.';
    if (status === 429 || m.includes('rate limit')) return 'Trop de tentatives. Réessaie dans quelques minutes.';
    if (code === '23505' || m.includes('duplicate key')) return 'Ce pseudo est déjà pris, choisis-en un autre.';
    if (code === '23514') return 'Valeur refusée (trop longue ou trop courte).';
    if (code === 'P0001' && raw) return raw; // messages écrits dans le SQL, déjà en français
    if (status === 401 || code === 'PGRST301' || m.includes('jwt')) return 'Ta session a expiré. Reconnecte-toi.';
    return raw || 'Erreur du serveur (' + status + ').';
  }

  async function call(path, { method = 'GET', body, auth = true, headers = {} } = {}) {
    if (!enabled) throw new Error('Les comptes ne sont pas encore activés sur ce site.');
    if (auth) await ensureFresh();
    const h = { apikey: cfg.anonKey, 'Content-Type': 'application/json', ...headers };
    if (auth && session) h.Authorization = 'Bearer ' + session.access_token;
    let res;
    try { res = await fetch(base + path, { method, headers: h, body: body == null ? undefined : JSON.stringify(body) }); }
    catch { throw new Error('Pas de connexion Internet (ou serveur injoignable).'); }
    const text = await res.text();
    let j = null; try { j = text ? JSON.parse(text) : null; } catch { }
    if (!res.ok) {
      const err = new Error(frError(j, res.status)); err.status = res.status; err.raw = j; throw err;
    }
    return j;
  }

  async function ensureFresh() {
    if (!session) return;
    if (session.expires_at - 60 > Date.now() / 1000) return;
    if (!refreshing) refreshing = (async () => {
      try {
        const r = await call('/auth/v1/token?grant_type=refresh_token', { method: 'POST', auth: false, body: { refresh_token: session.refresh_token } });
        save(fromTokenResponse(r));
      } catch (e) {
        if (e.status && e.status < 500) { save(null); profile = null; emit(); } // jeton révoqué : on déconnecte
        throw e;
      } finally { refreshing = null; }
    })();
    return refreshing;
  }

  // ───────── Auth ─────────
  async function signUp(email, password, pseudo) {
    const r = await call('/auth/v1/signup?redirect_to=' + encodeURIComponent(redirectUrl()), {
      method: 'POST', auth: false, body: { email, password, data: { pseudo } } });
    if (r && r.access_token) { save(fromTokenResponse(r)); await afterLogin(); return { confirmed: true }; }
    return { confirmed: false }; // confirmation par e-mail activée dans Supabase
  }
  async function signIn(email, password) {
    const r = await call('/auth/v1/token?grant_type=password', { method: 'POST', auth: false, body: { email, password } });
    save(fromTokenResponse(r)); await afterLogin();
  }
  function oauth(provider) {
    if (!enabled) throw new Error('Les comptes ne sont pas encore activés sur ce site.');
    location.href = `${base}/auth/v1/authorize?provider=${encodeURIComponent(provider)}&redirect_to=${encodeURIComponent(redirectUrl())}`;
  }
  async function resetPassword(email) {
    await call('/auth/v1/recover?redirect_to=' + encodeURIComponent(redirectUrl()), { method: 'POST', auth: false, body: { email } });
  }
  async function updatePassword(password) { await call('/auth/v1/user', { method: 'PUT', body: { password } }); }
  async function signOut() {
    try { if (session) await call('/auth/v1/logout', { method: 'POST' }); } catch { }
    save(null); profile = null; emit();
  }

  // Retour d'un lien (connexion Google/Apple, confirmation d'e-mail, mot de passe oublié) : jetons dans l'URL après #.
  function readRedirect() {
    const h = new URLSearchParams(location.hash.slice(1));
    const q = new URLSearchParams(location.search);
    const err = h.get('error_description') || q.get('error_description');
    if (!h.get('access_token') && !err) return null;
    history.replaceState(null, '', location.pathname); // on nettoie l'adresse (les jetons n'y restent pas)
    if (err) return { error: err.replace(/\+/g, ' ') };
    save(fromTokenResponse({ access_token: h.get('access_token'), refresh_token: h.get('refresh_token'),
      expires_in: +h.get('expires_in') || 3600, expires_at: +h.get('expires_at') || 0 }));
    return { type: h.get('type') || 'login' }; // 'recovery' = lien « mot de passe oublié »
  }

  async function loadUser() {
    const u = await call('/auth/v1/user');
    session.user = u; save(session);
    return u;
  }

  // ───────── Profil (pseudo) ─────────
  async function loadProfile() {
    const r = await call(`/rest/v1/profiles?id=eq.${session.user.id}&select=id,pseudo`);
    profile = r && r[0] || null;
    return profile;
  }
  async function setPseudo(pseudo) {
    pseudo = pseudo.trim();
    if (pseudo.length < 2 || pseudo.length > 24) throw new Error('Le pseudo doit faire entre 2 et 24 caractères.');
    const r = await call('/rest/v1/profiles?on_conflict=id', { method: 'POST', body: { id: session.user.id, pseudo },
      headers: { Prefer: 'resolution=merge-duplicates,return=representation' } });
    profile = r[0]; emit(); return profile;
  }
  async function afterLogin() {
    if (!session.user) await loadUser();
    await loadProfile();
    if (!profile) { // pseudo choisi à l'inscription : on crée le profil tout de suite
      const wanted = session.user.user_metadata && session.user.user_metadata.pseudo;
      if (wanted) { try { await setPseudo(wanted); } catch { } }
    }
    emit();
  }

  // ───────── Scores ─────────
  async function myResults() {
    return call(`/rest/v1/results?user_id=eq.${session.user.id}&select=case_id,best,last,attempts,updated_at`);
  }
  async function saveResult(caseId, p, detail) {
    const row = { user_id: session.user.id, case_id: caseId, best: round1(p.best), last: round1(p.last ?? p.best),
      attempts: p.attempts, updated_at: new Date().toISOString() };
    if (detail) row.detail = detail;
    await call('/rest/v1/results?on_conflict=user_id,case_id', { method: 'POST', body: row,
      headers: { Prefer: 'resolution=merge-duplicates,return=minimal' } });
  }
  const PERSO = 'perso~moi'; // ligne du compte qui garde l'apparence, la décoration et l'histoire (jamais le prénom)
  const ZERO = 'remise~zero'; let zero = 0; // ligne du compte qui retient la date de la dernière remise à zéro
  // Fusionne la progression de l'appareil et celle du compte (on garde le meilleur des deux), dans les deux sens.
  async function sync(local) {
    const tout = await myResults() || [], z = tout.find(r => r.case_id === ZERO);
    zero = z ? Date.parse(z.updated_at) : 0;
    const remote = tout.filter(r => r.case_id !== ZERO && r.case_id !== PERSO && Date.parse(r.updated_at) >= zero);
    if (zero) local = Object.fromEntries(Object.entries(local).filter(([, l]) => (l.date || 0) >= zero));
    const merged = { ...local };
    const toPush = [];
    const R = Object.fromEntries(remote.map(r => [r.case_id, r]));
    for (const id of new Set([...Object.keys(local), ...Object.keys(R)])) {
      const l = local[id], r = R[id];
      const m = {
        best: Math.max(l ? l.best : 0, r ? +r.best : 0),
        attempts: Math.max(l ? l.attempts : 0, r ? r.attempts : 0),
        last: l && (!r || (l.date || 0) >= Date.parse(r.updated_at)) ? l.last ?? l.best : r ? +(r.last ?? r.best) : l.last,
        date: Math.max(l && l.date || 0, r ? Date.parse(r.updated_at) : 0),
      };
      merged[id] = m;
      if (!r || +r.best !== round1(m.best) || r.attempts !== m.attempts)
        toPush.push({ user_id: session.user.id, case_id: id, best: round1(m.best), last: round1(m.last ?? m.best), attempts: m.attempts });
    }
    if (toPush.length) await call('/rest/v1/results?on_conflict=user_id,case_id', { method: 'POST', body: toPush,
      headers: { Prefer: 'resolution=merge-duplicates,return=minimal' } });
    return merged;
  }
  // Remise à zéro : on note d'abord sa date sur le compte, puis on efface. Les autres appareils (iPad, iPhone…) voient cette date
  // à leur prochaine synchronisation et abandonnent leurs scores plus anciens au lieu de les renvoyer.
  async function deleteMyResults() {
    const quand = new Date().toISOString();
    await call('/rest/v1/results?on_conflict=user_id,case_id', { method: 'POST',
      body: { user_id: session.user.id, case_id: ZERO, best: 0, last: 0, attempts: 0, updated_at: quand }, headers: { Prefer: 'resolution=merge-duplicates,return=minimal' } });
    await call(`/rest/v1/results?user_id=eq.${session.user.id}&case_id=neq.${ZERO}`, { method: 'DELETE' });
    zero = Date.parse(quand); return zero;
  }
  const lirePerso = async () => { const r = await resultDetail(session.user.id, PERSO); return r && r.detail; };
  const savePerso = ({ look, mur, caches, faits, maj }) => saveResult(PERSO, { best: 0, last: 0, attempts: 0 }, { look, mur, caches, faits, maj });
  const round1 = n => Math.round(n * 10) / 10;

  // ───────── Groupes d'amis ─────────
  async function myGroups() {
    const m = await call(`/rest/v1/group_members?user_id=eq.${session.user.id}&select=group_id`);
    if (!m.length) return [];
    return call(`/rest/v1/groups?id=in.(${m.map(x => x.group_id).join(',')})&select=id,name,code,created_at&order=created_at`);
  }
  const createGroup = name => call('/rest/v1/rpc/create_group', { method: 'POST', body: { p_name: name } });
  const joinGroup = code => call('/rest/v1/rpc/join_group', { method: 'POST', body: { p_code: code } });
  const leaveGroup = gid => call(`/rest/v1/group_members?group_id=eq.${gid}&user_id=eq.${session.user.id}`, { method: 'DELETE' });

  // Tout ce qu'il faut pour la page d'un groupe : membres, pseudos, scores, défis.
  async function groupData(gid) {
    const members = await call(`/rest/v1/group_members?group_id=eq.${gid}&select=user_id,joined_at`);
    const ids = members.map(m => m.user_id);
    const inIds = `in.(${ids.join(',')})`;
    const [profiles, results, challenges] = await Promise.all([
      call(`/rest/v1/profiles?id=${inIds}&select=id,pseudo`),
      call(`/rest/v1/results?user_id=${inIds}&select=user_id,case_id,best,attempts,updated_at`),
      call(`/rest/v1/challenges?group_id=eq.${gid}&select=id,case_id,created_by,message,created_at&order=created_at.desc&limit=30`),
    ]);
    return { members, profiles, results, challenges };
  }
  // Les défis récents de tous mes groupes (pour le badge de l'accueil).
  async function recentChallenges(since) {
    const m = await call(`/rest/v1/group_members?user_id=eq.${session.user.id}&select=group_id`);
    if (!m.length) return [];
    return call(`/rest/v1/challenges?group_id=in.(${m.map(x => x.group_id).join(',')})&created_by=neq.${session.user.id}` +
      `&created_at=gt.${encodeURIComponent(new Date(since || 0).toISOString())}&select=id,case_id,created_at&order=created_at.desc&limit=50`);
  }
  const createChallenge = (gid, caseId, message) => call('/rest/v1/challenges', { method: 'POST',
    body: { group_id: gid, case_id: caseId, message: message || null }, headers: { Prefer: 'return=minimal' } });
  const deleteChallenge = id => call(`/rest/v1/challenges?id=eq.${id}`, { method: 'DELETE' });
  // Grille détaillée d'un membre sur un cas (pour comparer).
  async function resultDetail(userId, caseId) {
    const r = await call(`/rest/v1/results?user_id=eq.${userId}&case_id=eq.${encodeURIComponent(caseId)}&select=best,detail,updated_at`);
    return r[0] || null;
  }

  // ───────── Démarrage ─────────
  async function init() {
    if (!enabled) return { redirect: null };
    try { session = JSON.parse(localStorage.getItem(KEY)); } catch { session = null; }
    let redirect = null;
    try { redirect = readRedirect(); } catch (e) { redirect = { error: e.message }; }
    if (session) {
      try { if (!session.user) await loadUser(); await afterLogin(); }
      catch (e) { if (e.status === 401 || e.status === 403) { save(null); profile = null; } else console.warn('Cloud:', e.message); }
    }
    emit();
    return { redirect };
  }

  // IA de secours (fonction Supabase « comprendre » → Gemini) : seulement si connecté. Renvoie null en cas d'échec.
  let aiDown = 0; // après une erreur durable (fonction absente, clé manquante), on arrête d'essayer pendant 10 min
  async function understand(phrase, actions, contexte) {
    if (!enabled || !session || Date.now() < aiDown || !navigator.onLine) return null;
    try {
      await ensureFresh();
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 9000);
      const res = await fetch(base + '/functions/v1/comprendre', {
        method: 'POST', signal: ctrl.signal,
        headers: { apikey: cfg.anonKey, Authorization: 'Bearer ' + session.access_token, 'Content-Type': 'application/json' },
        body: JSON.stringify({ phrase, actions, contexte }),
      });
      clearTimeout(timer);
      if (res.status === 404 || res.status === 500) aiDown = Date.now() + 10 * 60 * 1000;
      if (!res.ok) return null;
      return await res.json();
    } catch (e) { return null; }
  }

  return {
    understand,
    enabled, providers: cfg.providers || {}, init, state, onChange: f => (listeners.add(f), () => listeners.delete(f)),
    get user() { return session && session.user; }, get profile() { return profile; }, get loggedIn() { return !!(session && session.user); },
    signUp, signIn, signOut, oauth, resetPassword, updatePassword, setPseudo,
    saveResult, sync, lirePerso, savePerso, deleteMyResults, get zero() { return zero; },
    myGroups, createGroup, joinGroup, leaveGroup, groupData, recentChallenges, createChallenge, deleteChallenge, resultDetail,
  };
})();
