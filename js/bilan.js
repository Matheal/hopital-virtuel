// Bilans : même présentation dans tous les modes. Le lieu et la note en haut, puis un tri « réussi, en partie, à revoir » sur les lignes corrigées.
const Bilan = {
  // Ouvre la carte de la note : la page ajoute ensuite le contexte, le verdict et les barres, puis la referme.
  tete: (lieu, note, retour = "← Retour à l'hôpital") => `<header class="en-tete bi-tete"><img src="img/lieux/${lieu}.webp" alt="" width="1600" height="640"><button class="btn" id="home">${retour}</button></header>
    <div class="card bi-note"><div class="score-hero"><div class="score-ring" style="--p:${Math.round(note * 5)};--sc:${note >= 14 ? 'var(--green)' : note >= 10 ? 'var(--amber)' : 'var(--red)'}"><div><b>${note.toFixed(1).replace('.', ',')}</b><span>/ 20</span></div></div>`,
  LIGNES: '.b-ver, [data-r]',
  etat: e => e.dataset.r || (e.classList.contains('ok') ? 'ok' : e.classList.contains('mi') ? 'mi' : 'non'),
  // Boutons de tri, posés juste avant la première ligne corrigée. Rien ne change dans les notes : on montre ou on cache.
  tri() {
    const page = $app.querySelector('.debrief'), l = [...page.querySelectorAll(Bilan.LIGNES)]; if (l.length < 3) return;
    const nb = { ok: 0, mi: 0, non: 0 }; l.forEach(e => nb[Bilan.etat(e)]++); if (Object.values(nb).filter(Boolean).length < 2) return; // tout est pareil : rien à trier
    let avant = l[0]; while (avant.parentElement !== page) avant = avant.parentElement;
    const titre = avant.previousElementSibling; if (titre && titre.tagName === 'H3') avant = titre;
    const blocs = [...page.querySelectorAll('details.b-bil')], ouverts = blocs.map(d => d.open), $t = document.createElement('div');
    $t.className = 'bi-tri'; $t.setAttribute('role', 'group'); $t.setAttribute('aria-label', 'Lignes à montrer');
    $t.innerHTML = [['tout', 'Tout', l.length], ['non', '❌ À revoir', nb.non], ['mi', '🟠 En partie', nb.mi], ['ok', '✅ Réussi', nb.ok]].filter(x => x[2]).map(([k, t, n]) => `<button class="chip ${k === 'tout' ? 'on' : ''}" data-tri="${k}" aria-pressed="${k === 'tout'}">${t} <b>${n}</b></button>`).join('');
    avant.before($t);
    $t.querySelectorAll('[data-tri]').forEach(b => b.onclick = () => {
      const k = b.dataset.tri, tout = k === 'tout'; $t.querySelectorAll('[data-tri]').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
      l.forEach(e => { e.hidden = !tout && Bilan.etat(e) !== k; });
      page.querySelectorAll('tr.cat').forEach(c => { let s = c.nextElementSibling, vu = tout; while (s && !s.classList.contains('cat')) { vu = vu || !s.hidden; s = s.nextElementSibling; } c.hidden = !vu; });
      blocs.forEach((d, i) => { const vu = [...d.querySelectorAll(Bilan.LIGNES)].some(e => !e.hidden); d.hidden = !tout && !vu; d.open = tout ? ouverts[i] : vu; });
    });
  },
};
