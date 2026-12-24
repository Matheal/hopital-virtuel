// Page « Bruits d'auscultation » : chaque bruit en boucle, avec sa définition et son tracé.
function renderEcoute() {
  stopStation();
  let joue = null, raf = 0, lent = false;
  const carte = (genre, k, x) => `<article class="card son" data-genre="${genre}" data-son="${k}">
    <div class="son-head"><button class="btn primary son-play" aria-label="Écouter : ${esc(x.nom)}">▶</button><h3>${esc(x.nom)}</h3></div>
    <canvas class="son-trace" height="84" role="img" aria-label="Tracé du bruit : ${esc(x.nom)}"></canvas><p>${esc(x.def)}</p></article>`;
  $app.innerHTML = `<div class="debrief ecoute entree">${Entree.tete('ecoute', `🎧 Bruits d’auscultation`, `Chaque souffle et chaque bruit, avec son tracé et sa définition.`)}
    <p class="muted">Mets un casque : les bruits du cœur sont graves, un haut-parleur de téléphone les rend mal. Ce sont des imitations calculées d’après les définitions, pas des enregistrements de patients.</p>
    <label class="toggle"><input type="checkbox" id="lent"> 🐢 Au ralenti, pour bien repérer B1, B2 et le souffle</label>
    <h3 class="son-titre">❤️ Cœur</h3><div class="sons">${Object.entries(Auscult.COEUR).map(([k, x]) => carte('coeur', k, x)).join('')}</div>
    <h3 class="son-titre">🫁 Poumons</h3><div class="sons">${Object.entries(Auscult.POUMON).map(([k, x]) => carte('poumon', k, x)).join('')}</div>
  </div>`;
  const rythme = g => (g === 'coeur' ? (lent ? 45 : 72) : (lent ? 12 : 18));
  const cards = [...$app.querySelectorAll('.son')];
  function trace(el) {
    const { genre, son } = el.dataset, T = 60 / rythme(genre), cv = el.querySelector('canvas'), W = cv.clientWidth, H = 84, dpr = devicePixelRatio || 1;
    if (!W) return;
    const d = genre === 'coeur' ? Auscult.battement(son, { rr: T, insp: 0.6 }) : Auscult.respiration(son, T), css = getComputedStyle(document.documentElement);
    const img = document.createElement('canvas'); img.width = cv.width = W * dpr; img.height = cv.height = H * dpr;
    const g = img.getContext('2d'); g.scale(dpr, dpr); g.fillStyle = css.getPropertyValue('--muted') || '#888'; g.font = '600 11px sans-serif';
    const reps = genre === 'coeur' ? [['B1', 0], ['B2', Auscult.systole(T) / T]] : [['Inspiration', 0], ['Expiration', 0.41], ['Pause', 0.78]];
    for (const [l, u] of reps) { g.globalAlpha = 1; g.fillText(l, u * W + 3, 11); g.globalAlpha = 0.35; g.fillRect(u * W, 0, 1, H); }
    g.globalAlpha = 1; g.fillStyle = genre === 'coeur' ? '#ff7f6b' : '#4fb3e8'; const n = Math.min(d.length, T * Auscult.SR | 0), m = 50;
    for (let x = 0; x < W; x++) { let a = 0; for (let i = x / W * n | 0, e = Math.min(n, (x + 1) / W * n | 0); i < e; i++) a = Math.max(a, Math.abs(d[i])); const h = Math.max(0.6, a * 34); g.fillRect(x, m - h, 1, h * 2); }
    el._img = img; dessine(el, null);
  }
  function dessine(el, u) { const cv = el.querySelector('canvas'), g = cv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height); if (el._img) g.drawImage(el._img, 0, 0); if (u !== null) { g.fillStyle = '#2bb3a3'; g.fillRect(u * cv.width, 0, 2 * (devicePixelRatio || 1), cv.height); } }
  function boucle() { if (!joue || !joue.isConnected) { Sfx.stop(); return; } const u = Sfx.demoPos(); if (u !== null) dessine(joue, u); raf = requestAnimationFrame(boucle); }
  function stop() { cancelAnimationFrame(raf); if (joue) { joue.classList.remove('on'); joue.querySelector('.son-play').textContent = '▶'; dessine(joue, null); } joue = null; Sfx.stop(); }
  function lance(el) { stop(); Sfx.enable(true); joue = el; el.classList.add('on'); el.querySelector('.son-play').textContent = '■'; Sfx.demo(el.dataset.genre, el.dataset.son, rythme(el.dataset.genre)); boucle(); }
  cards.forEach(el => { trace(el); el.querySelector('.son-play').onclick = () => (joue === el ? stop() : lance(el)); });
  document.getElementById('lent').onchange = e => { lent = e.target.checked; const el = joue; stop(); cards.forEach(trace); if (el) lance(el); };
  document.getElementById('home').onclick = () => { stop(); renderHome(); };
  window.scrollTo(0, 0);
}
