// Interface : hôpital → porte de la station → station → débrief.
const SERVICES = [
  { id: 'urgences', name: 'Urgences', icon: '🚑', color: '#d93a3a' },
  { id: 'cardio', name: 'Cardiologie', icon: '❤️', color: '#c2307f' },
  { id: 'pneumo', name: 'Pneumologie', icon: '🫁', color: '#3e63dd' },
  { id: 'pedia', name: 'Pédiatrie', icon: '🧸', color: '#e0861a' },
  { id: 'gyneco', name: 'Gynéco-obstétrique', icon: '🤰', color: '#8e4ec6' },
  { id: 'neuro', name: 'Neurologie', icon: '🧠', color: '#12a594' },
  { id: 'gastro', name: 'Digestif', icon: '🩻', color: '#a0703f' },
  { id: 'nephro', name: 'Néphro-urologie', icon: '💧', color: '#0a84c6' },
];
const SVC = Object.fromEntries(SERVICES.map(s => [s.id, s]));
const LEVELS = { debutant: 'Débutant', ecos: 'Niveau ECOS' };

const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('hv.' + k)) ?? d; } catch { return d; } },
  set(k, v) { localStorage.setItem('hv.' + k, JSON.stringify(v)); },
};
const settings = Object.assign({ p3d: true, tts: true, autoSend: true, help: false, timed: true }, store.get('settings', {}));
const saveSettings = () => store.set('settings', settings);
let progress = store.get('progress', {});
let filter = store.get('filter', 'all');

const $app = document.getElementById('app');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const byId = id => CASES.find(c => c.id === id);
const shortName = c => c.patient.age < 15 ? c.patient.name.split(' ')[0] : `${c.patient.sex === 'F' ? 'Mme' : 'M.'} ${c.patient.name.split(' ').slice(-1)[0]}`;
let current = null; // { station, timer, anim }
const openRooms = new Set(); // services dépliés sur l'accueil
const BEDS_SHOWN = 4;

// ───────────────────────── Accueil ─────────────────────────
function renderHome() {
  stopStation();
  const done = Object.values(progress);
  const avg = done.length ? (done.reduce((s, p) => s + p.best, 0) / done.length).toFixed(1) : '–';
  const list = CASES.filter(c => filter === 'all' || c.level === filter);
  const rooms = SERVICES.map(s => {
    const beds = list.filter(c => c.service === s.id);
    return `
      <section class="room" style="--c:${s.color}">
        <div class="room-head"><span class="room-icon">${s.icon}</span><span class="room-name">${s.name}</span>
          <span class="room-count">${beds.length} patient${beds.length > 1 ? 's' : ''}</span></div>
        ${beds.map((c, i) => {
          const p = progress[c.id];
          const hide = i >= BEDS_SHOWN && !openRooms.has(s.id);
          return `<button class="bed ${p ? 'done' : ''}" data-case="${c.id}"${hide ? ' hidden' : ''}>
            <span class="bed-top"><span class="badge ${c.level}">${LEVELS[c.level]}</span>
              ${p ? `<span class="score">${p.best.toFixed(1)}/20</span>` : '<span class="score muted">nouveau</span>'}</span>
            <span class="bed-title">${esc(c.short)}</span>
            <span class="small muted">${esc(shortName(c))}, ${esc(c.patient.ageLabel || c.patient.age + ' ans')}</span>
          </button>`;
        }).join('') || '<div class="room-empty">Aucun patient pour l’instant</div>'}
        ${beds.length > BEDS_SHOWN ? `<button class="room-more" data-room="${s.id}">${openRooms.has(s.id) ? 'Réduire ▲' : `Voir les ${beds.length} patients ▼`}</button>` : ''}
      </section>`;
  });
  $app.innerHTML = `
  <div class="home">
    <header class="topbar">
      <div class="brand"><div class="brand-logo">+</div>
        <div><h1>Hôpital Virtuel</h1><p>Patients virtuels façon ECOS</p></div></div>
      <div class="stats">
        <div class="stat"><b>${done.length}/${CASES.length}</b><span>stations faites</span></div>
        <div class="stat"><b>${avg}</b><span>moyenne /20</span></div>
        ${accountButtons()}
        <button class="btn" id="btn-settings" title="Réglages">⚙️</button>
      </div>
    </header>
    ${Cloud.loggedIn && !Cloud.profile ? '<button class="banner" id="btn-pseudo">👤 Choisis ton pseudo pour apparaître dans le classement de tes amis →</button>' : ''}
    <div class="filters">
      ${[['all', 'Tous les patients'], ['debutant', 'Débutant'], ['ecos', 'Niveau ECOS']].map(([k, l]) =>
        `<button class="chip ${filter === k ? 'on' : ''}" data-filter="${k}">${l}</button>`).join('')}
      <span class="spacer"></span>
      <button class="btn" id="btn-random">🎲 Patient au hasard</button>
    </div>
    <div class="hospital">
      ${rooms.slice(0, 4).join('')}
      <div class="corridor">Couloir</div>
      ${rooms.slice(4).join('')}
      <div class="entrance">🚪 Entrée de l'hôpital</div>
    </div>
    <details class="info">
      <summary>Comment ça marche ?</summary>
      <ul>
        <li>Choisis un patient dans un service. Lis la consigne sur la porte, puis entre dans la salle.</li>
        <li>Parle (🎤) ou écris comme à un vrai patient : « Bonjour, je suis l'externe… », « Depuis quand avez-vous mal ? », « J'ausculte les poumons », « Je prescris un ECG », « Je pose une voie veineuse »…</li>
        <li>Le patient <b>évolue en temps réel</b> : il peut s'aggraver si tu tardes ou si tu fais un mauvais choix.</li>
        <li>Annonce ton diagnostic avec le bouton 🧠, puis termine la station pour voir ta grille de correction.</li>
        <li>${Cloud.enabled ? 'Sans compte, ta progression reste sur cet appareil. Avec un compte (👤), tu la retrouves partout et tu peux te mesurer à tes amis (👥).' : 'Ta progression reste enregistrée sur cet appareil.'}</li>
      </ul>
      <div class="warn-box">⚠️ Ces cas ont été rédigés par une IA à partir des référentiels. Ils servent à <b>s'entraîner au raisonnement</b>, pas à remplacer tes collèges et les recommandations officielles, qui font foi. Si tu repères une erreur, signale-la depuis le débrief.</div>
    </details>
  </div>`;
  $app.querySelectorAll('[data-case]').forEach(b => b.onclick = () => renderBrief(b.dataset.case));
  $app.querySelectorAll('[data-room]').forEach(b => b.onclick = () => {
    const id = b.dataset.room;
    openRooms.has(id) ? openRooms.delete(id) : openRooms.add(id);
    const y = scrollY; renderHome(); scrollTo(0, y);
  });
  $app.querySelectorAll('[data-filter]').forEach(b => b.onclick = () => { filter = b.dataset.filter; store.set('filter', filter); renderHome(); });
  document.getElementById('btn-random').onclick = () => {
    const pool = list.filter(c => !progress[c.id]).length ? list.filter(c => !progress[c.id]) : list;
    if (pool.length) renderBrief(pool[Math.floor(Math.random() * pool.length)].id);
  };
  document.getElementById('btn-settings').onclick = openSettings;
  wireAccountButtons();
  window.scrollTo(0, 0);
}

// ───────────────────────── Porte de la station ─────────────────────────
function renderBrief(id) {
  const c = byId(id), s = SVC[c.service];
  $app.innerHTML = `
  <div class="brief">
    <button class="btn ghost" id="back">← Retour à l'hôpital</button>
    <article class="door" style="--c:${s.color}">
      <div class="door-head"><small>${s.icon} Service ${esc(s.name)} · Station</small><h2>${esc(c.short)}</h2></div>
      <div class="door-body">
        <div class="door-meta">
          <span class="badge ${c.level}">${LEVELS[c.level]}</span>
          <span class="chip">⏱️ ${Math.round(c.duration / 60)} min</span>
          ${c.course || c.events ? '<span class="chip">⚠️ Patient instable possible</span>' : ''}
          ${progress[c.id] ? `<span class="chip">Meilleur score : ${progress[c.id].best.toFixed(1)}/20 (${progress[c.id].attempts} essai${progress[c.id].attempts > 1 ? 's' : ''})</span>` : ''}
        </div>
        <h3>Contexte</h3>
        <p>${esc(c.context)}</p>
        <h3>Votre mission</h3>
        <ol>${c.tasks.map(t => `<li>${esc(t)}</li>`).join('')}</ol>
        <div class="tips">💬 Parle ou écris comme en vrai : interroge, examine (« j'ausculte… »), prescris (« je demande une NFS »), traite (« je donne… »). Rien n'est proposé, comme le jour J.
          ${Voice.canListen() ? '' : '<br>🎤 La dictée vocale n’est pas disponible dans ce navigateur (utilise Safari ou Chrome).'}</div>
      </div>
      <div class="door-foot">
        <label class="toggle"><input type="checkbox" id="opt-timed" ${settings.timed ? 'checked' : ''}> Chronomètre</label>
        <label class="toggle"><input type="checkbox" id="opt-tts" ${settings.tts ? 'checked' : ''}> Le patient parle à voix haute</label>
        <span style="flex:1"></span>
        <button class="btn primary big" id="enter">Entrer dans la salle →</button>
      </div>
    </article>
  </div>`;
  document.getElementById('back').onclick = renderHome;
  document.getElementById('opt-timed').onchange = e => { settings.timed = e.target.checked; saveSettings(); };
  document.getElementById('opt-tts').onchange = e => { settings.tts = e.target.checked; saveSettings(); };
  document.getElementById('enter').onclick = () => startStation(id);
  window.scrollTo(0, 0);
}

// ───────────────────────── Station ─────────────────────────
function startStation(id) {
  const c = byId(id), s = SVC[c.service];
  const st = new Station(c, { timed: settings.timed });
  const speakerLabel = c.speaker ? c.speaker.label : shortName(c);
  const use3d = settings.p3d && c.patient.age >= 15 && !!(window.Patient3D ? Patient3D.supported() : true);
  $app.innerHTML = `
  <div class="station${use3d ? ' has3d' : ''}">
    <header class="st-top">
      <button class="btn" id="quit" title="Quitter">✕</button>
      <div class="grow title">${s.icon} ${esc(c.short)}<small>${esc(s.name)} · ${LEVELS[c.level]}</small></div>
      <button class="btn" id="pause" title="Pause">⏸</button>
      <div class="timer" id="timer">--:--</div>
      <button class="btn end" id="finish">Terminer</button>
    </header>
    <div class="st-body">
      <aside class="st-side">
        ${use3d ? '<div class="face3d" id="face3d"><span class="face3d-msg">Le patient arrive…</span></div>' : ''}
        <div class="monitor"><div id="mon-wave"></div><div class="vitals" id="vitals"></div></div>
        <div class="pcard"><div class="avatar" id="avatar">${c.patient.age < 3 ? '👶' : c.patient.sex === 'F' ? '👩' : c.patient.age > 65 ? '👴' : '👨'}</div>
          <div><b>${esc(c.patient.name)}</b><span class="mood">${esc(c.patient.ageLabel || c.patient.age + ' ans')}${c.speaker ? ' · accompagné(e) : ' + esc(c.speaker.label) : ''}</span><div class="mood" id="mood"></div></div></div>
        <details class="consignes" open><summary>Consignes</summary><p>${esc(c.context)}</p><ol>${c.tasks.map(t => `<li>${esc(t)}</li>`).join('')}</ol></details>
      </aside>
      <main class="st-main">
        <div class="log" id="log"></div>
        <div class="pending" id="pending" hidden></div>
        <div class="help" id="help" ${settings.help ? '' : 'hidden'}></div>
        <div class="composer-wrap">
          <form class="composer" id="composer" autocomplete="off">
            <button type="button" class="mic" id="mic" title="Parler" ${Voice.canListen() ? '' : 'disabled'}>🎤</button>
            <input id="input" type="text" placeholder="Parlez ou écrivez… (ex. « Depuis quand avez-vous mal ? »)" enterkeyhint="send">
            <button class="btn primary send" type="submit">➤</button>
          </form>
          <div class="st-actions">
            <button class="btn" id="btn-dx">🧠 <span class="hide-mobile">Annoncer mon</span> diagnostic</button>
            <button class="btn" id="btn-help">💡 ${settings.help ? 'Masquer l’aide' : 'Aide'}</button>
            <button class="btn" id="btn-tts">${settings.tts ? '🔊' : '🔇'} Voix</button>
          </div>
        </div>
      </main>
    </div>
  </div>`;

  const $log = document.getElementById('log');
  const $input = document.getElementById('input');
  const $mic = document.getElementById('mic');

  let p3d = null;
  if (use3d) whenPatient3D(api => {
    if (!current || current.station !== st) return;
    p3d = api.mount(document.getElementById('face3d'), c.look || {});
    current.p3d = p3d;
    if (!p3d) document.getElementById('face3d')?.remove();
    refresh();
  });

  function push(m) {
    const el = document.createElement('div');
    const cls = m.who + (m.alert ? ' alert' : '');
    el.className = 'msg ' + cls;
    const label = { you: 'Vous', patient: speakerLabel, companion: speakerLabel, nurse: 'Infirmier·e', result: '📋 Résultat' + (m.title ? ' — ' + m.title : '') }[m.who];
    el.innerHTML = (label ? `<span class="who">${esc(label)}<span class="time">${fmt(st.t)}</span></span>` : '') + esc(m.text);
    $log.appendChild(el);
    $log.scrollTop = $log.scrollHeight;
    if (settings.tts && (m.who === 'patient' || m.who === 'companion')) {
      current && current.micPause && current.micPause();
      const self = m.who === 'patient' && p3d;
      Voice.speak(m.text, c.voice, { weak: st.severity() === 'critical',
        onstart: self ? () => p3d.talk(true) : null, onend: self ? () => p3d.talk(false) : null });
      if (self) p3d.talkFor(Math.min(15000, 900 + m.text.length * 70) * 1.6); // filet si la synthèse ne signale pas sa fin
    } else if (m.who === 'patient' && p3d) {
      p3d.talkFor(Math.min(12000, 700 + m.text.length * 55));
    }
  }

  st.on(msgs => { msgs.forEach(push); refresh(); if (st.over) endStation(); });

  const subj = c.patient.age < 15 ? "L'enfant" : c.patient.sex === 'F' ? 'La patiente' : 'Le patient';
  push({ who: 'narrator', text: `Vous entrez dans la salle. ${subj} ${c.speaker ? 'est accompagné' + (c.patient.sex === 'F' && c.patient.age >= 15 ? 'e' : '') + ' de ' + c.speaker.label + '.' : 'vous attend.'}` });

  // Moniteur
  const canvas = document.createElement('canvas');
  document.getElementById('mon-wave').appendChild(canvas);
  const anim = startEcg(canvas, st);

  function refresh() {
    const r = st.remaining, $t = document.getElementById('timer');
    if (!$t) return;
    $t.textContent = st.timed ? fmt(r) : fmt(st.t);
    $t.classList.toggle('low', st.timed && r <= 60);
    const v = st.v, rd = Math.round;
    const show = st.scoped, kid = c.patient.age < 3;
    const cell = (k, label, val, alarm) => `<div class="vital ${k} ${show && alarm ? 'alarm' : ''}"><span>${label}</span><b>${show ? val : '--'}</b></div>`;
    document.getElementById('vitals').innerHTML =
      cell('fc', 'FC', st.arrest ? 'FV' : rd(v.fc), st.arrest || (kid ? v.fc > 180 || v.fc < 90 : v.fc > 120 || v.fc < 50)) +
      cell('pa', 'PA', st.arrest ? '--' : `${rd(v.pas)}/${rd(v.pad)}`, st.arrest || (kid ? v.pas < 65 : v.pas < 90 || v.pas > 180)) +
      cell('spo2', 'SpO₂', rd(v.spo2), v.spo2 < 92) +
      cell('fr', 'FR', rd(v.fr), kid ? v.fr > 60 : v.fr > 25) +
      cell('temp', 'T°', v.temp != null ? v.temp.toFixed(1) : '--', v.temp >= 38.5) +
      cell('gcs', 'GCS', v.gcs != null ? rd(v.gcs) : '--', v.gcs != null && v.gcs < 13);
    const $p = document.getElementById('pending');
    const pend = st.pending.slice().sort((a, b) => a.at - b.at);
    $p.hidden = !pend.length;
    $p.innerHTML = pend.length ? `<b>⏳ En cours${paused ? ' (suspendu)' : ''} :</b> ` + pend.map(p => `<span class="pend-item">${esc(p.label)} <em>${fmt(Math.max(0, p.at - st.t))}</em></span>`).join('') : '';
    const sev = st.severity();
    if (p3d) {
      const relief = ['tt_morphine', 'tt_antalgique', 'tt_ains', 'tt_nitres', ...((c.look && c.look.reliefBy) || [])];
      p3d.update({ sev, arrest: !!st.arrest, spo2: v.spo2, pas: v.pas, fr: v.fr, fc: v.fc, temp: v.temp ?? 37, gcs: v.gcs ?? 15,
        relieved: relief.some(id => st.done.has(id)), stabilized: st.factor <= 0 });
    }
    document.getElementById('avatar').className = 'avatar ' + sev;
    document.getElementById('mood').textContent = { ok: '', warn: 'Semble inconfortable', critical: '⚠️ État préoccupant', arrest: '⛔ ARRÊT CARDIAQUE' }[sev];
  }
  let paused = false;
  refresh();

  const timer = setInterval(() => { if (!paused) st.tick(); refresh(); }, 1000);
  current = { station: st, timer, anim, p3d };

  document.getElementById('composer').onsubmit = e => {
    e.preventDefault();
    const text = $input.value.trim();
    if (!text || st.over) return;
    $input.value = '';
    push({ who: 'you', text });
    st.input(text);
  };
  const MIC_BROWSERS = 'Ouvre l’app dans Chrome ou Safari (sur iPhone/iPad : Safari). En attendant, tu peux écrire.';
  const micMsg = text => push({ who: 'system', text: '🎤 ' + text });
  // Micro en mode conversation : il reste allumé d'une phrase à l'autre jusqu'à ce qu'on reclique dessus.
  // Il se coupe juste pendant que le patient parle (sinon il s'entendrait lui-même), puis se rallume.
  let micOn = false, micTimer = null;
  const alive = () => current && current.station === st && !st.over;
  function micOff() { micOn = false; clearTimeout(micTimer); $mic.classList.remove('on', 'wait'); $mic.title = 'Parler'; Voice.stop(); }
  function micAgain(delay = 250) {
    clearTimeout(micTimer);
    if (!micOn || !alive()) { if (!alive()) micOff(); return; }
    micTimer = setTimeout(() => {
      if (!micOn || !alive()) return;
      if (Voice.isSpeaking && Voice.isSpeaking()) { $mic.classList.add('wait'); return micAgain(300); } // on attend que le patient ait fini
      $mic.classList.remove('wait');
      if (!Voice.isListening()) listenOnce(false);
    }, delay);
  }
  current.micPause = () => { if (micOn && Voice.isListening()) Voice.stop(); }; // appelé quand le patient se met à parler
  function listenOnce(first) {
    let heard = false, failed = false;
    const ok = Voice.listen({
      keepSpeech: !first,
      onInterim: t => { heard = true; $input.value = t; },
      onFinal: t => { heard = true; $input.value = t; if (settings.autoSend) document.getElementById('composer').requestSubmit(); },
      onEnd: () => {
        if (failed) return;
        // Sans envoi automatique, on garde l'ancien fonctionnement (une phrase, puis on relit avant d'envoyer).
        if (!settings.autoSend) { micOff(); if (!heard) micMsg('Je n’ai rien entendu. Vérifie que le bon micro est choisi, puis réessaie en parlant juste après avoir appuyé.'); return; }
        micAgain(heard ? 400 : 150);
      },
      onError: err => {
        if (err === 'no-speech' || err === 'aborted') return; // silence ou coupure volontaire : on relance simplement
        failed = true; micOff();
        if (err === 'not-allowed' || err === 'service-not-allowed') micMsg('Le micro est refusé. Autorise-le pour ce site (icône du cadenas à côté de l’adresse), puis recharge la page. Sur Safari Mac, il faut aussi que Siri / la dictée soit activée dans les Réglages. ' + MIC_BROWSERS);
        else if (err === 'network') micMsg('La reconnaissance vocale a besoin d’Internet et n’a pas pu joindre son service. ' + MIC_BROWSERS);
        else if (err === 'audio-capture') micMsg('Aucun micro détecté. Branche ou choisis un micro dans les réglages du Mac.');
        else micMsg('La dictée a échoué (' + err + '). ' + MIC_BROWSERS);
      },
    });
    if (!ok && first) micOff();
  }
  $mic.onclick = () => {
    if (micOn) { micOff(); return; }
    if (Voice.unsupportedBrowser()) { micMsg(`La dictée vocale ne marche pas dans ${Voice.unsupportedBrowser()} (le navigateur n’a pas accès au service de reconnaissance vocale). ${MIC_BROWSERS}`); return; }
    Voice.hush();
    micOn = true;
    $mic.classList.add('on');
    $mic.title = settings.autoSend ? 'Micro allumé : reclique pour le couper' : 'Parler';
    listenOnce(true);
  };
  document.getElementById('pause').onclick = e => {
    paused = !paused;
    e.currentTarget.textContent = paused ? '▶️' : '⏸';
    if (paused) push({ who: 'system', text: '⏸ Pause : le temps, le patient et les résultats d’examens sont suspendus. (Le jour de l’examen, pas de pause !)' });
    refresh();
  };
  document.getElementById('finish').onclick = () => confirmModal('Terminer la station maintenant et voir la correction ?', 'Terminer', () => { st.over = true; endStation(); });
  document.getElementById('quit').onclick = () => confirmModal('Quitter la station sans correction ?', 'Quitter', renderHome);
  document.getElementById('btn-dx').onclick = () => openDx(st);
  document.getElementById('btn-help').onclick = e => {
    settings.help = !settings.help; saveSettings();
    const h = document.getElementById('help'); h.hidden = !settings.help;
    e.currentTarget.textContent = settings.help ? '💡 Masquer l’aide' : '💡 Aide';
    if (settings.help) renderHelp(h, st);
  };
  document.getElementById('btn-tts').onclick = e => {
    settings.tts = !settings.tts; saveSettings(); if (!settings.tts) Voice.hush();
    e.currentTarget.textContent = (settings.tts ? '🔊' : '🔇') + ' Voix';
  };
  if (settings.help) renderHelp(document.getElementById('help'), st);
  if (matchMedia('(pointer: fine)').matches) $input.focus();
}

function renderHelp(el, st) {
  const groups = {};
  st.intents.filter(i => !i.clarify).forEach(i => (groups[i.cat] = groups[i.cat] || []).push(i));
  el.innerHTML = '<div class="small muted">Ce que l’app sait reconnaître (formule-le avec tes mots) :</div>' +
    Object.entries(groups).map(([cat, list]) => `<h4>${CATS[cat].icon} ${CATS[cat].label}</h4>${list.map(i => `<span class="chip">${esc(i.label)}</span>`).join('')}`).join('');
}

function startEcg(canvas, st) {
  const ctx = canvas.getContext('2d');
  let x = 0, last = performance.now(), phase = 0, raf, prevY = null;
  function size() {
    const dpr = devicePixelRatio || 1;
    canvas.width = canvas.clientWidth * dpr; canvas.height = canvas.clientHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = '#05090b'; ctx.fillRect(0, 0, canvas.clientWidth, canvas.clientHeight);
  }
  size(); addEventListener('resize', size);
  function wave(p) { // p ∈ [0,1) : un battement
    const g = (c, w, a) => a * Math.exp(-((p - c) ** 2) / (2 * w * w));
    return g(.18, .025, .12) - g(.30, .008, .12) + g(.32, .01, 1) - g(.345, .01, .28) + g(.56, .045, .25);
  }
  function frame(now) {
    const W = canvas.clientWidth, H = canvas.clientHeight, dt = Math.min(64, now - last); last = now;
    const speed = 70; // px/s
    const steps = Math.max(1, Math.round(dt / 8));
    for (let s = 0; s < steps; s++) {
      const ddt = dt / steps / 1000;
      x += speed * ddt;
      if (x > W) { x = 0; prevY = null; }
      let y;
      if (!st.scoped) y = H / 2;
      else if (st.arrest) { phase += ddt; y = H / 2 - (Math.sin(phase * 31) * .3 + Math.sin(phase * 47 + 1) * .25 + Math.sin(phase * 13) * .2) * H * .45; }
      else { phase = (phase + ddt * (st.v.fc / 60)) % 1; y = H * .72 - wave(phase) * H * .6; }
      ctx.fillStyle = '#05090b'; ctx.fillRect(x, 0, 14, H);
      ctx.strokeStyle = st.scoped ? (st.arrest ? '#ff4d4d' : '#39e07a') : '#2a3b40'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(x - speed * ddt, prevY ?? y); ctx.lineTo(x, y); ctx.stroke();
      prevY = y;
    }
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
  return () => { cancelAnimationFrame(raf); removeEventListener('resize', size); };
}

function whenPatient3D(fn) {
  if (window.Patient3D) return setTimeout(() => fn(window.Patient3D), 0);
  addEventListener('patient3d-ready', () => fn(window.Patient3D), { once: true });
}

function stopStation() {
  if (!current) return;
  clearInterval(current.timer); current.anim && current.anim(); current.p3d && current.p3d.dispose(); Voice.hush(); Voice.stop();
  current = null;
}

function endStation() {
  if (!current) return;
  const st = current.station;
  stopStation();
  const res = st.result();
  const p = progress[st.c.id] || { best: 0, attempts: 0 };
  const isBest = !p.attempts || res.score20 >= p.best;
  p.attempts++; p.best = Math.max(p.best, res.score20); p.last = res.score20; p.date = Date.now();
  progress[st.c.id] = p; store.set('progress', progress);
  if (Cloud.loggedIn) Cloud.saveResult(st.c.id, p, isBest ? resultDetail(res) : null)
    .catch(e => toast('Score gardé sur l’appareil mais pas envoyé en ligne (' + e.message + '). Il sera renvoyé à la prochaine ouverture.'));
  setTimeout(() => renderDebrief(st.c, res), st.dead ? 1500 : 400);
}

// ───────────────────────── Débrief ─────────────────────────
function renderDebrief(c, r) {
  const s = SVC[c.service];
  const pct = Math.round(r.score20 * 5);
  const color = r.score20 >= 14 ? 'var(--green)' : r.score20 >= 10 ? 'var(--amber)' : 'var(--red)';
  const verdict = r.dead ? 'Patient décédé' : r.score20 >= 16 ? 'Excellent 👏' : r.score20 >= 12 ? 'Station validée' : r.score20 >= 10 ? 'Juste' : 'À retravailler';
  const order = ['com', 'interro', 'exam', 'para', 'raison', 'ttt'];
  const rows = order.filter(k => r.cats[k]).map(k => {
    const items = r.items.filter(i => i.cat === k);
    return `<tr class="cat"><td colspan="2">${CATS[k].icon} ${CATS[k].label}</td><td class="pts">${fmtPts(r.cats[k].earned)}/${fmtPts(r.cats[k].max)}</td></tr>` +
      items.map(i => `<tr><td>${i.got === i.pts ? '<span class="ok">✓</span>' : i.got > 0 ? '<span class="half">½</span>' : '<span class="ko">✗</span>'}</td>
        <td>${esc(i.label)}${i.crit ? ' <span class="badge ecos">clé</span>' : ''}<span class="note">${esc(i.note)}</span></td>
        <td class="pts">${fmtPts(i.got)}/${fmtPts(i.pts)}</td></tr>`).join('');
  }).join('');
  $app.innerHTML = `
  <div class="debrief">
    <button class="btn ghost" id="home">← Retour à l'hôpital</button>
    ${r.dead ? '<div class="dead-banner">💀 Le patient est décédé pendant la station. Dans la vraie vie, cette erreur aurait été fatale : c’est exactement pour ça qu’on s’entraîne ici.</div>' : ''}
    <div class="card">
      <div class="score-hero">
        <div class="score-ring" style="--p:${pct};--sc:${color}"><div><b>${r.score20.toFixed(1)}</b><span>/ 20</span></div></div>
        <div>
          <div class="small muted">${s.icon} ${esc(s.name)} · ${LEVELS[c.level]} · durée ${fmt(r.time)}</div>
          <div class="verdict">${verdict}</div>
          <div class="muted">Diagnostic : <b>${esc(c.title)}</b></div>
          ${r.penTotal ? `<div class="small" style="color:var(--red)">Pénalités : −${fmtPts(r.penTotal)} point(s)</div>` : ''}
        </div>
      </div>
      ${r.missedCrit.length ? `<div class="crit-box"><b>Éléments clés manqués :</b><ul>${r.missedCrit.map(i => `<li>${esc(i.label)}</li>`).join('')}</ul></div>` : ''}
    </div>

    <div class="card">
      <h3>Par compétence</h3>
      <div class="bars">${order.filter(k => r.cats[k]).map(k => {
        const v = r.cats[k], pc = v.max ? Math.round(v.earned / v.max * 100) : 0;
        return `<div class="bar-row"><span>${CATS[k].icon} ${CATS[k].label}</span><div class="bar"><i style="width:${pc}%"></i></div><span class="pts">${pc} %</span></div>`;
      }).join('')}</div>
    </div>

    <div class="card">
      <h3>Diagnostic</h3>
      <div class="dx-compare">
        <div><small>Ta réponse</small>${r.dx ? esc(r.dx.text) + (r.dx.level === 'full' ? ' ✅' : r.dx.level === 'partial' ? ' 🟠' : ' ❌') : '<i>Aucun diagnostic annoncé</i>'}</div>
        <div><small>Attendu</small>${esc(c.dx.label)}</div>
      </div>
    </div>

    <div class="card">
      <h3>Grille de correction</h3>
      <table class="grid-table">${rows}</table>
    </div>

    ${r.pens.length ? `<div class="card"><h3>⚠️ Actions inappropriées ou dangereuses</h3><ul class="pen-list">${r.pens.map(p =>
      `<li><b>${esc(p.label)}</b> (−${fmtPts(p.pen)}) : ${esc(p.why)}</li>`).join('')}</ul></div>` : ''}

    <div class="card correction"><h2>Correction</h2>${c.debrief}
      <p class="small muted" style="margin-top:1.2em">📚 Références : ${esc(c.refs)}</p></div>

    <div class="card">
      <h3>Signaler une erreur / améliorer le cas</h3>
      ${r.unrecognized.length ? `<p class="small">Phrases que l’app n’a pas comprises pendant ta station :</p><ul class="small">${r.unrecognized.map(u => `<li>« ${esc(u)} »</li>`).join('')}</ul>` : '<p class="small muted">Toutes tes phrases ont été comprises.</p>'}
      <textarea id="report" placeholder="Une erreur médicale, une réponse bizarre, une question mal comprise ? Note-la ici."></textarea>
      <div class="actions-row" style="margin-top:8px"><button class="btn" id="copy-report">📋 Copier le signalement</button><span class="small muted" id="copied"></span></div>
    </div>

    <div class="actions-row">
      <button class="btn primary big" id="retry">↻ Refaire cette station</button>
      ${Cloud.enabled ? '<button class="btn big" id="challenge">🎯 Défier mes amis</button>' : ''}
      <button class="btn big" id="home2">🏥 Retour à l'hôpital</button>
    </div>
  </div>`;
  document.getElementById('home').onclick = renderHome;
  document.getElementById('home2').onclick = renderHome;
  document.getElementById('retry').onclick = () => renderBrief(c.id);
  const $ch = document.getElementById('challenge');
  if ($ch) $ch.onclick = () => openChallenge(c);
  document.getElementById('copy-report').onclick = async () => {
    const txt = `Signalement — cas « ${c.id} » (${c.title})\nScore : ${r.score20}/20\n` +
      (r.unrecognized.length ? `Phrases non comprises :\n${r.unrecognized.map(u => '- ' + u).join('\n')}\n` : '') +
      `Remarque : ${document.getElementById('report').value || '(aucune)'}`;
    try { await navigator.clipboard.writeText(txt); document.getElementById('copied').textContent = 'Copié ✔'; }
    catch { document.getElementById('report').value = txt; document.getElementById('copied').textContent = 'Sélectionne et copie le texte ci-dessus.'; }
  };
  window.scrollTo(0, 0);
}
const fmtPts = n => (Math.round(n * 10) / 10).toString().replace('.', ',');

// ───────────────────────── Modales ─────────────────────────
const $modal = document.getElementById('modal'), $mbody = document.getElementById('modal-body');
function openModal(html) { $mbody.innerHTML = html; $modal.hidden = false; }
function closeModal() { $modal.hidden = true; $mbody.innerHTML = ''; }
$modal.addEventListener('click', e => { if (e.target === $modal) closeModal(); });

function confirmModal(text, okLabel, onOk) {
  openModal(`<p>${esc(text)}</p><div class="row"><button class="btn" id="m-cancel">Annuler</button><button class="btn primary" id="m-ok">${esc(okLabel)}</button></div>`);
  document.getElementById('m-cancel').onclick = closeModal;
  document.getElementById('m-ok').onclick = () => { closeModal(); onOk(); };
}

function openDx(st) {
  openModal(`<h3>🧠 Ton hypothèse diagnostique principale</h3>
    <p class="small muted">Sois précis (ex. « pneumopathie aiguë communautaire » plutôt que « infection »). Tu peux la modifier jusqu’à la fin : seule la dernière compte.</p>
    <form id="dx-form"><input type="text" id="dx-input" placeholder="Mon diagnostic…" value="${st.dx ? esc(st.dx.text) : ''}" autocomplete="off">
    <div class="row"><button type="button" class="btn" id="m-cancel">Annuler</button><button class="btn primary">Valider</button></div></form>`);
  const inp = document.getElementById('dx-input'); inp.focus();
  document.getElementById('m-cancel').onclick = closeModal;
  document.getElementById('dx-form').onsubmit = e => { e.preventDefault(); if (inp.value.trim()) st.setDx(inp.value.trim()); closeModal(); };
}

function openSettings() {
  const row = (k, label, sub) => `<label class="setting"><span>${label}<small>${sub}</small></span><input type="checkbox" data-k="${k}" ${settings[k] ? 'checked' : ''}></label>`;
  openModal(`<h3>⚙️ Réglages</h3>
    ${row('p3d', 'Patient en 3D', 'Visage réaliste animé (désactive-le si ton appareil rame).')}
    ${row('tts', 'Voix du patient', 'Le patient répond à voix haute (synthèse vocale de l’appareil).')}
    ${row('autoSend', 'Envoi automatique après dictée', 'Ta phrase dictée est envoyée dès que tu as fini de parler.')}
    ${row('timed', 'Chronomètre', 'Stations chronométrées comme à l’ECOS.')}
    ${row('help', 'Aide pendant la station', 'Affiche la liste de ce que l’app reconnaît (désactivé = conditions réelles).')}
    <div class="row" style="justify-content:space-between;margin-top:12px">
      <button class="btn danger" id="reset">Effacer ma progression</button>
      <button class="btn primary" id="m-close">Fermer</button></div>`);
  $mbody.querySelectorAll('[data-k]').forEach(i => i.onchange = () => { settings[i.dataset.k] = i.checked; saveSettings(); });
  document.getElementById('m-close').onclick = () => { closeModal(); renderHome(); };
  document.getElementById('reset').onclick = () => confirmModal(Cloud.loggedIn ? 'Effacer tous tes scores, sur cet appareil ET sur ton compte ? Tes amis ne les verront plus.' : 'Effacer tous tes scores sur cet appareil ?', 'Effacer', async () => {
    if (Cloud.loggedIn) { try { await Cloud.deleteMyResults(); } catch (e) { toast('Scores en ligne non effacés : ' + e.message); return; } }
    progress = {}; store.set('progress', progress); renderHome();
  });
}

// ───────────────────────── Démarrage ─────────────────────────
renderHome();
startCloud();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
