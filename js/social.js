// Comptes et amis : connexion, pseudo, groupes, classement, défis.
// Chargé avant app.js : n'utilise les fonctions d'app.js (esc, openModal, renderHome…) qu'au moment des clics.

let newChallenges = 0, lastChallengeCheck = 0;

// ───────── Petits outils ─────────
function toast(msg, ms = 4500) {
  let t = document.getElementById('toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; document.body.appendChild(t); }
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toast.timer); toast.timer = setTimeout(() => t.classList.remove('show'), ms);
}
async function busy(btn, $err, fn) {
  const label = btn.textContent; btn.disabled = true; btn.textContent = '…';
  if ($err) $err.textContent = '';
  try { return await fn(); }
  catch (e) { if ($err) $err.textContent = e.message; else toast(e.message); }
  finally { if (btn.isConnected) { btn.disabled = false; btn.textContent = label; } }
}
const onHome = () => !!document.querySelector('.home');
const dateFr = d => new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
const caseLabel = id => { const c = byId(id); return c ? `${SVC[c.service].icon} ${c.short}${c.domain ? ' · ' + DOMAINS[c.domain].short : ' · cas complet'}` : id; };

// Ce qu'on garde de la grille pour pouvoir comparer avec ses amis.
function resultDetail(r) {
  return { items: r.items.map(i => [i.label, Math.round(i.got * 10) / 10, i.pts, i.cat]), dx: r.dx ? r.dx.text : null,
    time: Math.round(r.time), dead: !!r.dead, score: r.score20 };
}

// ───────── Boutons de l'accueil ─────────
function accountButtons() {
  if (!Cloud.enabled) return '';
  const p = Cloud.profile;
  return `<button class="btn" id="btn-friends" title="Mes amis">👥<span class="hide-mobile"> Amis</span><span class="dot" id="ch-dot" ${newChallenges ? '' : 'hidden'}>${newChallenges}</span></button>
    <button class="btn" id="btn-account" title="Mon compte">👤<span class="hide-mobile"> ${Cloud.loggedIn ? esc(p ? p.pseudo : 'Mon compte') : 'Connexion'}</span></button>`;
}
function wireAccountButtons() {
  if (!Cloud.enabled) return;
  document.getElementById('btn-account').onclick = () => openAccount();
  document.getElementById('btn-friends').onclick = () => Cloud.loggedIn ? renderFriends() : openAccount('Connecte-toi pour créer un groupe avec tes amis, voir le classement et lancer des défis.');
  const bp = document.getElementById('btn-pseudo'); if (bp) bp.onclick = () => askPseudo();
  checkChallenges();
}
// Nombre de nouveaux défis depuis la dernière visite de la page Amis (au plus une requête par minute).
async function checkChallenges(force) {
  if (!Cloud.loggedIn || (!force && Date.now() - lastChallengeCheck < 60000)) return showDot();
  lastChallengeCheck = Date.now();
  try {
    const list = await Cloud.recentChallenges(store.get('seenChallenges', 0));
    newChallenges = list.filter(x => byId(x.case_id)).length;
  } catch { }
  showDot();
}
function showDot() { const d = document.getElementById('ch-dot'); if (d) { d.hidden = !newChallenges; d.textContent = newChallenges; } }

// ───────── Démarrage ─────────
async function startCloud() {
  if (!Cloud.enabled) return;
  Cloud.onChange(() => { if (onHome()) { const y = scrollY; renderHome(); scrollTo(0, y); } });
  const { redirect } = await Cloud.init();
  if (redirect && redirect.error) toast('Connexion impossible : ' + redirect.error, 8000);
  if (Cloud.loggedIn) await syncNow();
  if (redirect && redirect.type === 'recovery') return openNewPassword();
  if (Cloud.loggedIn && !Cloud.profile) return askPseudo();
  if (redirect && !redirect.error && Cloud.loggedIn) toast(redirect.type === 'signup' ? 'Adresse e-mail confirmée, bienvenue ' + Cloud.profile.pseudo + ' !' : 'Connecté·e : ' + Cloud.profile.pseudo);
}
async function syncNow(silent = true) {
  try {
    progress = await Cloud.sync(progress); store.set('progress', progress);
    if (Cloud.zero > store.get('zero', 0)) { store.set('zero', Cloud.zero); effaceSuivi(); } // remis à zéro depuis un autre appareil
    await syncPerso();
    if (onHome()) { const y = scrollY; renderHome(); scrollTo(0, y); }
  } catch (e) { if (!silent) toast('Synchronisation impossible : ' + e.message); else console.warn('Sync:', e.message); }
}
async function afterAuth() {
  closeModal();
  if (!Cloud.profile) return askPseudo(true);
  await syncNow(false);
  toast('Connecté·e : ' + Cloud.profile.pseudo + '. Ta progression est synchronisée.');
}

// ───────── Connexion / inscription ─────────
function openAccount(note = '', tab = 'login') {
  if (!Cloud.enabled) return toast('Les comptes ne sont pas encore activés sur ce site.');
  if (Cloud.loggedIn) return openProfile();
  const signup = tab === 'signup';
  const social = ['google', 'apple'].filter(p => Cloud.providers[p]);
  openModal(`<h3>👤 ${signup ? 'Créer un compte' : 'Se connecter'}</h3>
    ${note ? `<p class="small">${esc(note)}</p>` : ''}
    <div class="tabs"><button type="button" class="chip ${signup ? '' : 'on'}" data-tab="login">J’ai déjà un compte</button><button type="button" class="chip ${signup ? 'on' : ''}" data-tab="signup">Créer un compte</button></div>
    ${social.length ? `<div class="social">${social.map(p => `<button type="button" class="btn social-btn ${p}" data-oauth="${p}">${p === 'google' ? '<b class="g">G</b> Continuer avec Google' : 'Continuer avec Apple'}</button>`).join('')}</div>
      <div class="or"><span>ou avec ton e-mail</span></div>` : ''}
    <form id="auth-form" class="form" novalidate>
      ${signup ? '<label>Pseudo <small>visible par tes amis</small><input id="f-pseudo" maxlength="24" autocomplete="nickname" placeholder="ex. Léa_D4"></label>' : ''}
      <label>E-mail<input id="f-email" type="email" autocomplete="email" inputmode="email" placeholder="toi@exemple.fr"></label>
      <label>Mot de passe ${signup ? '<small>8 caractères minimum</small>' : ''}<input id="f-pass" type="password" autocomplete="${signup ? 'new-password' : 'current-password'}"></label>
      ${signup ? '' : '<button type="button" class="linkbtn" id="forgot">Mot de passe oublié ?</button>'}
      <p class="form-err" id="f-err" role="alert"></p>
      <div class="row"><button type="button" class="btn" id="m-cancel">Plus tard</button><button class="btn primary" id="f-ok">${signup ? 'Créer mon compte' : 'Se connecter'}</button></div>
    </form>
    <p class="small muted">Sans compte, l’app marche quand même : ta progression reste sur cet appareil. Si tu crées un compte, elle y sera ajoutée automatiquement.</p>`);
  const $err = document.getElementById('f-err');
  $mbody.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => openAccount(note, b.dataset.tab));
  $mbody.querySelectorAll('[data-oauth]').forEach(b => b.onclick = () => { try { Cloud.oauth(b.dataset.oauth); } catch (e) { $err.textContent = e.message; } });
  document.getElementById('m-cancel').onclick = closeModal;
  const forgot = document.getElementById('forgot');
  if (forgot) forgot.onclick = () => openForgot(document.getElementById('f-email').value.trim());
  document.getElementById('auth-form').onsubmit = e => {
    e.preventDefault();
    const email = document.getElementById('f-email').value.trim(), pass = document.getElementById('f-pass').value;
    const pseudo = signup ? document.getElementById('f-pseudo').value.trim() : '';
    if (signup && (pseudo.length < 2 || pseudo.length > 24)) return $err.textContent = 'Choisis un pseudo de 2 à 24 caractères.';
    if (!/^\S+@\S+\.\S+$/.test(email)) return $err.textContent = 'Adresse e-mail invalide.';
    if (signup && pass.length < 8) return $err.textContent = 'Mot de passe trop court : au moins 8 caractères.';
    if (!pass) return $err.textContent = 'Entre ton mot de passe.';
    busy(document.getElementById('f-ok'), $err, async () => {
      if (!signup) { await Cloud.signIn(email, pass); return afterAuth(); }
      const r = await Cloud.signUp(email, pass, pseudo);
      if (r.confirmed) return afterAuth();
      openModal(`<h3>📬 Vérifie ta boîte mail</h3><p>On t’a envoyé un lien de confirmation à <b>${esc(email)}</b>. Clique dessus pour activer ton compte (pense aux spams).</p>
        <div class="row"><button class="btn primary" id="m-close">OK</button></div>`);
      document.getElementById('m-close').onclick = closeModal;
    });
  };
  setTimeout(() => document.getElementById(signup ? 'f-pseudo' : 'f-email')?.focus(), 50);
}

function openForgot(email = '') {
  openModal(`<h3>🔑 Mot de passe oublié</h3>
    <p class="small">Entre l’adresse de ton compte : tu recevras un lien pour choisir un nouveau mot de passe.</p>
    <form id="fg-form" class="form" novalidate><label>E-mail<input id="fg-email" type="email" autocomplete="email" value="${esc(email)}"></label>
      <p class="form-err" id="f-err" role="alert"></p>
      <div class="row"><button type="button" class="btn" id="m-back">← Retour</button><button class="btn primary" id="f-ok">Envoyer le lien</button></div></form>`);
  const $err = document.getElementById('f-err');
  document.getElementById('m-back').onclick = () => openAccount();
  document.getElementById('fg-form').onsubmit = e => {
    e.preventDefault();
    const em = document.getElementById('fg-email').value.trim();
    if (!/^\S+@\S+\.\S+$/.test(em)) return $err.textContent = 'Adresse e-mail invalide.';
    busy(document.getElementById('f-ok'), $err, async () => {
      await Cloud.resetPassword(em);
      openModal(`<h3>📬 C’est envoyé</h3><p>Si un compte existe pour <b>${esc(em)}</b>, un e-mail avec un lien vient de partir (pense aux spams). Le lien te ramène ici pour choisir un nouveau mot de passe.</p>
        <div class="row"><button class="btn primary" id="m-close">OK</button></div>`);
      document.getElementById('m-close').onclick = closeModal;
    });
  };
}

function openNewPassword() {
  openModal(`<h3>🔑 Nouveau mot de passe</h3>
    <form id="np-form" class="form" novalidate><label>Nouveau mot de passe <small>8 caractères minimum</small><input id="np-pass" type="password" autocomplete="new-password"></label>
      <p class="form-err" id="f-err" role="alert"></p>
      <div class="row"><button class="btn primary" id="f-ok">Enregistrer</button></div></form>`);
  const $err = document.getElementById('f-err');
  document.getElementById('np-form').onsubmit = e => {
    e.preventDefault();
    const pw = document.getElementById('np-pass').value;
    if (pw.length < 8) return $err.textContent = 'Au moins 8 caractères.';
    busy(document.getElementById('f-ok'), $err, async () => {
      await Cloud.updatePassword(pw); closeModal(); toast('Mot de passe changé ✔');
      if (!Cloud.profile) askPseudo();
    });
  };
}

function askPseudo(first) {
  openModal(`<h3>👋 ${first ? 'Bienvenue !' : 'Ton pseudo'}</h3>
    <p class="small">Choisis le pseudo que verront tes amis dans le classement.</p>
    <form id="ps-form" class="form" novalidate><label>Pseudo<input id="ps-in" maxlength="24" autocomplete="nickname" value="${esc(Cloud.profile ? Cloud.profile.pseudo : '')}"></label>
      <p class="form-err" id="f-err" role="alert"></p>
      <div class="row"><button type="button" class="btn" id="m-cancel">Plus tard</button><button class="btn primary" id="f-ok">Valider</button></div></form>`);
  const $err = document.getElementById('f-err');
  document.getElementById('m-cancel').onclick = closeModal;
  document.getElementById('ps-form').onsubmit = e => {
    e.preventDefault();
    busy(document.getElementById('f-ok'), $err, async () => {
      await Cloud.setPseudo(document.getElementById('ps-in').value);
      closeModal();
      if (first) await syncNow(false);
      toast('Pseudo enregistré : ' + Cloud.profile.pseudo);
    });
  };
  setTimeout(() => document.getElementById('ps-in')?.focus(), 50);
}

function openProfile() {
  const u = Cloud.user || {}, p = Cloud.profile;
  const via = (u.app_metadata && u.app_metadata.provider) || 'email';
  openModal(`<h3>👤 Mon compte</h3>
    <div class="profile-box"><div class="avatar-big">${esc((p ? p.pseudo : '?').slice(0, 1).toUpperCase())}</div>
      <div><b>${esc(p ? p.pseudo : 'Pas encore de pseudo')}</b><div class="small muted">${esc(u.email || '')}${via !== 'email' ? ' · via ' + esc(via[0].toUpperCase() + via.slice(1)) : ''}</div></div></div>
    <p class="small muted">☁️ Ta progression est enregistrée sur ton compte : connecte-toi sur un autre appareil pour la retrouver.</p>
    <div class="stack">
      <button class="btn" id="pr-pseudo">✏️ Changer de pseudo</button>
      ${via === 'email' ? '<button class="btn" id="pr-pass">🔑 Changer de mot de passe</button>' : ''}
      <button class="btn" id="pr-friends">👥 Mes amis et classements</button>
      <button class="btn danger" id="pr-out">Se déconnecter</button>
    </div>
    <div class="row"><button class="btn primary" id="m-close">Fermer</button></div>`);
  document.getElementById('m-close').onclick = closeModal;
  document.getElementById('pr-pseudo').onclick = () => askPseudo();
  const pp = document.getElementById('pr-pass'); if (pp) pp.onclick = openNewPassword;
  document.getElementById('pr-friends').onclick = () => { closeModal(); renderFriends(); };
  document.getElementById('pr-out').onclick = () => confirmModal('Te déconnecter ? Ta progression reste sur cet appareil et sur ton compte.', 'Se déconnecter', async () => {
    await Cloud.signOut(); newChallenges = 0; toast('Déconnecté·e.');
  });
}

// ───────── Page Amis ─────────
async function renderFriends(gid, svc = 'all') {
  stopStation();
  $app.innerHTML = `<div class="friends">
    <button class="btn ghost" id="back">← Retour à l'hôpital</button>
    <h2>👥 Mes amis</h2>
    <div id="fr-body"><p class="muted">Chargement…</p></div></div>`;
  document.getElementById('back').onclick = renderHome;
  window.scrollTo(0, 0);
  const $b = document.getElementById('fr-body');
  if (!Cloud.profile) { $b.innerHTML = '<p>Choisis d’abord un pseudo pour rejoindre tes amis.</p><button class="btn primary" id="go-pseudo">Choisir mon pseudo</button>'; document.getElementById('go-pseudo').onclick = () => askPseudo(); return; }
  let groups;
  try { groups = await Cloud.myGroups(); }
  catch (e) { $b.innerHTML = `<p class="form-err">${esc(e.message)}</p><button class="btn" id="retry">Réessayer</button>`; document.getElementById('retry').onclick = () => renderFriends(gid, svc); return; }
  store.set('seenChallenges', Date.now()); newChallenges = 0;

  const joinCreate = `<div class="join-create">
      <div class="card"><h3>🔑 Rejoindre un groupe</h3><p class="small muted">Demande le code à un ami.</p>
        <form id="join-form" class="inline-form"><input id="join-code" maxlength="8" placeholder="CODE" autocapitalize="characters" autocomplete="off"><button class="btn primary" id="join-ok">Rejoindre</button></form></div>
      <div class="card"><h3>➕ Créer un groupe</h3><p class="small muted">Ta promo, ta sous-colle, tes coloc'…</p>
        <form id="create-form" class="inline-form"><input id="create-name" maxlength="40" placeholder="Nom du groupe"><button class="btn primary" id="create-ok">Créer</button></form></div>
      <p class="form-err" id="jc-err" role="alert"></p>
    </div>`;
  if (!groups.length) {
    $b.innerHTML = `<p>Crée un groupe et partage son code à tes amis, ou rejoins le leur. Dans un groupe, vous voyez le <b>classement</b> et vous pouvez vous lancer des <b>défis</b> sur un cas.</p>${joinCreate}`;
    wireJoinCreate(); return;
  }
  const g = groups.find(x => x.id === gid) || groups[0];
  $b.innerHTML = `
    <div class="tabs group-tabs">${groups.map(x => `<button class="chip ${x.id === g.id ? 'on' : ''}" data-g="${x.id}">${esc(x.name)}</button>`).join('')}
      <button class="chip" id="add-group">＋ Groupe</button></div>
    <div class="card">
      <div class="group-head"><div><h3>${esc(g.name)}</h3><div class="small muted">Code d’invitation : <b class="code">${esc(g.code)}</b></div></div>
        <button class="btn" id="invite">📨 Inviter des amis</button></div>
      <div id="g-body"><p class="muted">Chargement du classement…</p></div>
    </div>
    <div id="jc-wrap" hidden>${joinCreate}</div>
    <button class="btn ghost small" id="leave">Quitter ce groupe</button>`;
  $b.querySelectorAll('[data-g]').forEach(b => b.onclick = () => renderFriends(b.dataset.g, svc));
  document.getElementById('add-group').onclick = () => { const w = document.getElementById('jc-wrap'); w.hidden = !w.hidden; if (!w.hidden) w.scrollIntoView({ behavior: 'smooth' }); };
  wireJoinCreate();
  document.getElementById('invite').onclick = () => invite(g);
  document.getElementById('leave').onclick = () => confirmModal(`Quitter le groupe « ${g.name} » ? Tu pourras revenir avec le code ${g.code}.`, 'Quitter', async () => {
    try { await Cloud.leaveGroup(g.id); toast('Tu as quitté « ' + g.name + ' ».'); renderFriends(); } catch (e) { toast(e.message); }
  });

  let data;
  try { data = await Cloud.groupData(g.id); }
  catch (e) { document.getElementById('g-body').innerHTML = `<p class="form-err">${esc(e.message)}</p>`; return; }
  if (!document.getElementById('g-body')) return; // on a changé de page entre-temps
  renderGroupBody(g, data, svc);
}

function wireJoinCreate() {
  const $err = document.getElementById('jc-err');
  document.getElementById('join-form').onsubmit = e => {
    e.preventDefault();
    const code = document.getElementById('join-code').value.trim();
    if (code.length < 4) return $err.textContent = 'Entre le code reçu de ton ami.';
    busy(document.getElementById('join-ok'), $err, async () => { const g = await Cloud.joinGroup(code); toast('Bienvenue dans « ' + g.name + ' » !'); renderFriends(g.id); });
  };
  document.getElementById('create-form').onsubmit = e => {
    e.preventDefault();
    const name = document.getElementById('create-name').value.trim();
    if (!name) return $err.textContent = 'Donne un nom au groupe.';
    busy(document.getElementById('create-ok'), $err, async () => { const g = await Cloud.createGroup(name); renderFriends(g.id); setTimeout(() => invite(g), 300); });
  };
}

function invite(g) {
  const link = location.origin + location.pathname;
  const text = `Rejoins mon groupe « ${g.name} » sur Hôpital Virtuel (patients virtuels façon ECOS) : crée ton compte sur ${link} puis va dans 👥 Amis et entre le code ${g.code}`;
  openModal(`<h3>📨 Inviter des amis</h3>
    <p>Envoie-leur ce message (WhatsApp, Messenger, SMS…) :</p>
    <div class="invite-text" id="inv-text">${esc(text)}</div>
    <div class="row">
      ${navigator.share ? '<button class="btn" id="inv-share">📤 Partager</button>' : ''}
      <button class="btn" id="inv-copy">📋 Copier</button>
      <button class="btn primary" id="m-close">Fermer</button></div>`);
  document.getElementById('m-close').onclick = closeModal;
  const sh = document.getElementById('inv-share'); if (sh) sh.onclick = () => navigator.share({ title: 'Hôpital Virtuel', text }).catch(() => { });
  document.getElementById('inv-copy').onclick = async () => {
    try { await navigator.clipboard.writeText(text); toast('Message copié ✔'); }
    catch { const r = document.createRange(); r.selectNodeContents(document.getElementById('inv-text')); getSelection().removeAllRanges(); getSelection().addRange(r); toast('Sélectionné : copie-le avec ⌘C / Ctrl+C'); }
  };
}

function renderGroupBody(g, data, svc) {
  const me = Cloud.user.id;
  const name = Object.fromEntries(data.profiles.map(p => [p.id, p.pseudo]));
  const keep = id => { const c = byId(id); return c && (svc === 'all' || c.service === svc); };
  const rows = data.members.map(m => {
    const rs = data.results.filter(r => r.user_id === m.user_id && keep(r.case_id));
    const pts = rs.reduce((s, r) => s + +r.best, 0);
    const last = rs.reduce((d, r) => Math.max(d, Date.parse(r.updated_at)), 0);
    const e = Carriere.etat(Object.fromEntries(data.results.filter(r => r.user_id === m.user_id).map(r => [r.case_id, { best: +r.best, attempts: r.attempts }])));
    return { grade: `${e.grade.ic} ${e.grade.nom} · niveau ${e.niveau}`, id: m.user_id, pseudo: name[m.user_id] || '?', n: rs.length, pts, avg: rs.length ? pts / rs.length : 0, last };
  }).sort((a, b) => b.pts - a.pts || b.avg - a.avg);
  const medal = i => ['🥇', '🥈', '🥉'][i] || (i + 1);
  const total = STATIONS.filter(c => svc === 'all' || c.service === svc).length;
  const best = {}; // meilleur score de chacun, par cas (pour les défis)
  data.results.forEach(r => { (best[r.case_id] = best[r.case_id] || {})[r.user_id] = +r.best; });

  const chal = data.challenges.filter(ch => byId(ch.case_id));
  document.getElementById('g-body').innerHTML = `
    <div class="lb-head"><h4>🏆 Classement</h4>
      <select id="svc-filter"><option value="all">Tous les services</option>${SERVICES.map(s => `<option value="${s.id}" ${svc === s.id ? 'selected' : ''}>${s.icon} ${esc(s.name)}</option>`).join('')}</select></div>
    <ol class="lb">
      ${rows.map((r, i) => `<li class="${r.id === me ? 'me' : ''}"><span class="lb-rg">${medal(i)}</span><span class="avatar">${esc(r.pseudo.slice(0, 1).toUpperCase())}</span>
        <span class="lb-qui"><b>${esc(r.pseudo)}${r.id === me ? ' <small>(toi)</small>' : ''}</b><small>${esc(r.grade)}</small><small>${r.n}/${total} stations${r.n ? ` · moyenne ${r.avg.toFixed(1).replace('.', ',')}` : ''}${r.last ? ` · actif le ${dateFr(r.last)}` : ''}</small></span>
        <span class="lb-pts"><b>${Math.round(r.pts)}</b><small>point${Math.round(r.pts) > 1 ? 's' : ''}</small></span></li>`).join('')}
    </ol>
    <p class="small muted">Points = somme des meilleurs scores de chaque station. Plus tu fais de stations et mieux tu les réussis, plus tu montes.</p>
    <h4>🎯 Défis ${chal.length ? '' : '<small class="muted">(aucun pour l’instant : lance-en un depuis la correction d’une station)</small>'}</h4>
    <div class="chal-list">${chal.map(ch => {
      const scores = Object.entries(best[ch.case_id] || {}).filter(([u]) => name[u]).sort((a, b) => b[1] - a[1]);
      const mine = best[ch.case_id] && best[ch.case_id][me];
      return `<div class="chal">
        <div class="chal-top"><b>${esc(caseLabel(ch.case_id))}</b><span class="small muted">${esc(name[ch.created_by] || '?')} · ${dateFr(ch.created_at)}</span></div>
        ${ch.message ? `<div class="chal-msg">« ${esc(ch.message)} »</div>` : ''}
        <div class="chal-scores">${scores.length ? scores.map(([u, b]) => `<span class="pill ${u === me ? 'me' : ''}">${esc(name[u])} <b>${b.toFixed(1).replace('.', ',')}</b></span>`).join('') : '<span class="small muted">Personne n’a encore fait ce cas.</span>'}</div>
        <div class="row">
          ${ch.created_by === me ? `<button class="btn ghost small" data-del="${ch.id}">Supprimer</button>` : ''}
          ${mine != null && scores.length > 1 ? `<button class="btn small" data-cmp="${ch.case_id}">🔍 Comparer les grilles</button>` : ''}
          <button class="btn primary small" data-go="${ch.case_id}">${mine != null ? '↻ Retenter' : '🎯 Relever le défi'}</button>
        </div></div>`;
    }).join('')}</div>`;
  document.getElementById('svc-filter').onchange = e => renderGroupBody(g, data, e.target.value);
  const $gb = document.getElementById('g-body');
  $gb.querySelectorAll('[data-go]').forEach(b => b.onclick = () => renderBrief(b.dataset.go));
  $gb.querySelectorAll('[data-del]').forEach(b => b.onclick = () => confirmModal('Supprimer ce défi ?', 'Supprimer', async () => {
    try { await Cloud.deleteChallenge(b.dataset.del); renderFriends(g.id, svc); } catch (e) { toast(e.message); }
  }));
  $gb.querySelectorAll('[data-cmp]').forEach(b => b.onclick = () => openCompare(b.dataset.cmp, Object.keys(best[b.dataset.cmp]).filter(u => name[u]).map(u => ({ id: u, pseudo: name[u] }))));
}

// Compare ta grille avec celle d'un ami sur un même cas (ligne par ligne).
async function openCompare(caseId, people) {
  const me = Cloud.user.id;
  const others = people.filter(p => p.id !== me);
  openModal(`<h3>🔍 ${esc(caseLabel(caseId))}</h3><p class="muted">Chargement…</p>`);
  const show = async otherId => {
    const other = others.find(p => p.id === otherId);
    let a, b;
    try { [a, b] = await Promise.all([Cloud.resultDetail(me, caseId), Cloud.resultDetail(otherId, caseId)]); }
    catch (e) { $mbody.innerHTML = `<p class="form-err">${esc(e.message)}</p><div class="row"><button class="btn primary" id="m-close">Fermer</button></div>`; document.getElementById('m-close').onclick = closeModal; return; }
    const da = a && a.detail, db = b && b.detail;
    const mark = (it, pts) => it == null ? '<span class="muted">?</span>' : it >= pts ? '<span class="ok">✓</span>' : it > 0 ? '<span class="half">½</span>' : '<span class="ko">✗</span>';
    const labels = [...new Set([...(da ? da.items : []), ...(db ? db.items : [])].map(i => i[0]))];
    const get = (d, l) => d && d.items.find(i => i[0] === l);
    $mbody.innerHTML = `<h3>🔍 ${esc(caseLabel(caseId))}</h3>
      ${others.length > 1 ? `<select id="cmp-who">${others.map(p => `<option value="${p.id}" ${p.id === otherId ? 'selected' : ''}>${esc(p.pseudo)}</option>`).join('')}</select>` : ''}
      <table class="cmp"><thead><tr><th>Élément de la grille</th><th>Toi<br><b>${a ? (+a.best).toFixed(1) : '–'}</b></th><th>${esc(other.pseudo)}<br><b>${b ? (+b.best).toFixed(1) : '–'}</b></th></tr></thead><tbody>
        ${labels.map(l => { const x = get(da, l), y = get(db, l); const pts = (x || y)[2];
          return `<tr><td>${esc(l)}</td><td>${mark(x && x[1], pts)}</td><td>${mark(y && y[1], pts)}</td></tr>`; }).join('') ||
          '<tr><td colspan="3" class="muted">Pas de grille détaillée enregistrée (station faite avant la création du compte).</td></tr>'}
        ${da || db ? `<tr><td>Diagnostic annoncé</td><td class="small">${esc(da && da.dx || '–')}</td><td class="small">${esc(db && db.dx || '–')}</td></tr>` : ''}
      </tbody></table>
      <p class="small muted">Grille de la meilleure tentative de chacun.</p>
      <div class="row"><button class="btn primary" id="m-close">Fermer</button></div>`;
    document.getElementById('m-close').onclick = closeModal;
    const sel = document.getElementById('cmp-who'); if (sel) sel.onchange = () => show(sel.value);
  };
  if (!others.length) return closeModal();
  show(others[0].id);
}

// ───────── Lancer un défi depuis la correction ─────────
async function openChallenge(c) {
  if (!Cloud.loggedIn) return openAccount('Connecte-toi pour défier tes amis sur ce cas.');
  if (!Cloud.profile) return askPseudo();
  openModal(`<h3>🎯 Défier mes amis</h3><p class="muted">Chargement de tes groupes…</p>`);
  let groups;
  try { groups = await Cloud.myGroups(); } catch (e) { $mbody.innerHTML = `<p class="form-err">${esc(e.message)}</p>`; return; }
  if (!groups.length) {
    $mbody.innerHTML = `<h3>🎯 Défier mes amis</h3><p>Tu n’es dans aucun groupe. Crée-en un (ou rejoins celui d’un ami), puis reviens lancer le défi.</p>
      <div class="row"><button class="btn" id="m-cancel">Annuler</button><button class="btn primary" id="go-fr">👥 Mes amis</button></div>`;
    document.getElementById('m-cancel').onclick = closeModal;
    document.getElementById('go-fr').onclick = () => { closeModal(); renderFriends(); };
    return;
  }
  const mine = progress[c.id];
  $mbody.innerHTML = `<h3>🎯 Défier mes amis</h3>
    <p><b>${esc(caseLabel(c.id))}</b>${mine ? ` · ton meilleur score : <b>${mine.best.toFixed(1)}/20</b>` : ''}</p>
    <form id="ch-form" class="form" novalidate>
      <label>Groupe<select id="ch-group">${groups.map(g => `<option value="${g.id}">${esc(g.name)}</option>`).join('')}</select></label>
      <label>Petit mot <small>facultatif</small><input id="ch-msg" maxlength="140" placeholder="Qui fait mieux que moi ? 😏"></label>
      <p class="form-err" id="f-err" role="alert"></p>
      <div class="row"><button type="button" class="btn" id="m-cancel">Annuler</button><button class="btn primary" id="f-ok">Lancer le défi</button></div>
    </form>
    <p class="small muted">Le diagnostic n’est pas révélé : tes amis voient seulement le titre court du cas et ton score.</p>`;
  document.getElementById('m-cancel').onclick = closeModal;
  document.getElementById('ch-form').onsubmit = e => {
    e.preventDefault();
    busy(document.getElementById('f-ok'), document.getElementById('f-err'), async () => {
      await Cloud.createChallenge(document.getElementById('ch-group').value, c.id, document.getElementById('ch-msg').value.trim());
      closeModal(); toast('Défi envoyé 🎯');
    });
  };
}
