// Afficheur de vrais ECG 12 dérivations (base PTB-XL, PhysioNet, licence CC BY 4.0).
// Papier standard : 25 mm/s, 10 mm/mV. Disposition 3 × 4 (2,5 s par dérivation) + bande de rythme DII sur 10 s.
const ECG = (() => {
  const cache = {};
  async function load(id) {
    if (!cache[id]) cache[id] = fetch(`ecg/ptbxl-${id}.json`).then(r => { if (!r.ok) throw new Error('ECG introuvable'); return r.json(); }).then(j => {
      const bin = atob(j.data), buf = new Int16Array(bin.length / 2);
      for (let i = 0; i < buf.length; i++) buf[i] = (bin.charCodeAt(2 * i) | (bin.charCodeAt(2 * i + 1) << 8)) << 16 >> 16;
      j.sig = Object.fromEntries(j.leads.map((l, k) => [l, buf.subarray(k * j.n, (k + 1) * j.n)]));
      return j;
    });
    return cache[id];
  }
  const NAMES = { I: 'DI', II: 'DII', III: 'DIII', AVR: 'aVR', AVL: 'aVL', AVF: 'aVF' };
  const GRID = [['I', 'AVR', 'V1', 'V4'], ['II', 'AVL', 'V2', 'V5'], ['III', 'AVF', 'V3', 'V6']];

  // Dessine sur un canvas de largeur `w` px (la hauteur suit les proportions du papier).
  function draw(canvas, e, w) {
    const mm = w / 262; // 250 mm de tracé + marges
    const rowH = 32 * mm, top = 6 * mm, H = top + rowH * 4 + 6 * mm;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(H * dpr);
    canvas.style.width = w + 'px'; canvas.style.height = H + 'px';
    const g = canvas.getContext('2d'); g.scale(dpr, dpr);
    g.fillStyle = '#fff8f6'; g.fillRect(0, 0, w, H);
    // Quadrillage : 1 mm fin, 5 mm épais
    for (let x = 0, i = 0; x <= w; x += mm, i++) { g.strokeStyle = i % 5 ? '#f6cfc8' : '#ec9f94'; g.lineWidth = i % 5 ? 0.5 : 1; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
    for (let y = 0, i = 0; y <= H; y += mm, i++) { g.strokeStyle = i % 5 ? '#f6cfc8' : '#ec9f94'; g.lineWidth = i % 5 ? 0.5 : 1; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    const x0 = 8 * mm, pxS = 25 * mm / e.fs, pxV = 10 * mm / 1000; // µV → px
    g.strokeStyle = '#111'; g.lineWidth = Math.max(1, mm * 0.28); g.lineJoin = 'round';
    const trace = (lead, from, to, x, yBase) => {
      const s = e.sig[lead]; if (!s) return;
      // ligne de base : médiane du segment, pour centrer le tracé
      const seg = Array.from(s.subarray(from, to)).sort((a, b) => a - b), base = seg[seg.length >> 1];
      g.beginPath();
      for (let i = from; i < to; i++) { const px = x + (i - from) * pxS, py = yBase - (s[i] - base) * pxV; i === from ? g.moveTo(px, py) : g.lineTo(px, py); }
      g.stroke();
    };
    const calib = (x, yBase) => { g.beginPath(); g.moveTo(x - 6 * mm, yBase); g.lineTo(x - 5 * mm, yBase); g.lineTo(x - 5 * mm, yBase - 10 * mm); g.lineTo(x - 2 * mm, yBase - 10 * mm); g.lineTo(x - 2 * mm, yBase); g.lineTo(x - 1 * mm, yBase); g.stroke(); };
    const q = e.n / 4;
    g.font = `600 ${Math.max(10, 3.2 * mm)}px system-ui, sans-serif`; g.fillStyle = '#111';
    GRID.forEach((row, r) => {
      const yb = top + rowH * r + rowH * 0.62;
      calib(x0, yb);
      row.forEach((lead, c) => {
        const x = x0 + c * 62.5 * mm;
        trace(lead, Math.round(c * q), Math.round((c + 1) * q), x, yb);
        g.fillText(NAMES[lead] || lead, x + 1.5 * mm, top + rowH * r + 5 * mm);
        if (c) { g.save(); g.lineWidth = 1; g.beginPath(); g.moveTo(x, yb - 4 * mm); g.lineTo(x, yb + 4 * mm); g.stroke(); g.restore(); }
      });
    });
    const yr = top + rowH * 3 + rowH * 0.62;
    calib(x0, yr); trace('II', 0, e.n, x0, yr); g.fillText('DII', x0 + 1.5 * mm, top + rowH * 3 + 5 * mm);
    g.font = `${Math.max(9, 2.6 * mm)}px system-ui, sans-serif`; g.fillStyle = '#7a4a44';
    g.fillText('25 mm/s · 10 mm/mV', w - 40 * mm, H - 2 * mm);
  }

  // Ouvre la visionneuse dans `box` (élément vide) : zoom, défilement.
  async function view(box, id) {
    box.innerHTML = '<div class="ecg-wrap"><canvas></canvas></div><div class="ecg-bar"><button class="btn small" data-z="-1">−</button><button class="btn small" data-z="1">+</button><span class="small muted ecg-src"></span></div>';
    const wrap = box.querySelector('.ecg-wrap'), cv = box.querySelector('canvas');
    let zoom = 1, e;
    try { e = await load(id); } catch (err) { wrap.innerHTML = `<p class="muted">${err.message}</p>`; return; }
    const redraw = () => draw(cv, e, Math.max(320, wrap.clientWidth - 2) * zoom);
    redraw();
    box.querySelector('.ecg-src').textContent = `Vrai ECG : ${e.src}, PhysioNet (CC BY 4.0)`;
    box.querySelectorAll('[data-z]').forEach(b => b.onclick = () => { zoom = Math.min(4, Math.max(1, zoom + +b.dataset.z)); redraw(); });
  }
  return { load, draw, view };
})();
