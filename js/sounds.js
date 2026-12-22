// Sons fabriqués dans le navigateur (Web Audio) : aucun fichier à télécharger, marche hors ligne.
// Auscultation (cœur, souffles, poumons), bips du scope, brassard, petits sons d'interface.
const Sfx = (() => {
  let ctx = null, out = null, noise = null, soft = null, lungLow = null, heart = null, lungs = null, lungBand = null, wheeze = null;
  let enabled = true, timer = null, nextBeat = 0;
  const s = { fc: 80, spo2: 98, scoped: false, arrest: false, paused: false, probe: null, mute: false };

  function start() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      build(ctx);
    }
    ctx.resume && ctx.resume();
    s.probe = null; s.paused = false; s.scoped = false;
    nextBeat = ctx.currentTime + 0.2;
    clearInterval(timer);
    timer = setInterval(schedule, 60);
  }
  function build(c) {
    ctx = c;
    out = c.createDynamicsCompressor(); out.threshold.value = -4; out.knee.value = 4; out.ratio.value = 12; out.release.value = 0.06; // simple garde-fou : par défaut il écrasait le souffle juste après B2
    out.connect(c.destination);
    noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // Bruit « rose » (moins d'aigus) pour la respiration : le bruit blanc brut donnait un « chhh » de radio
    soft = c.createBuffer(1, c.sampleRate * 4, c.sampleRate);
    const p = soft.getChannelData(0); let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < p.length; i++) { const w = Math.random() * 2 - 1; b0 = 0.99765 * b0 + w * 0.099046; b1 = 0.963 * b1 + w * 0.2965164; b2 = 0.57 * b2 + w * 1.0526913; p[i] = (b0 + b1 + b2 + w * 0.1848) * 0.25; }
    heart = c.createGain(); heart.gain.value = 0; heart.connect(out);
    // Murmure respiratoire : bruit filtré, dont le volume suit la respiration visible du patient
    lungs = c.createGain(); lungs.gain.value = 0; lungs.connect(out);
    const src = c.createBufferSource(); src.buffer = soft; src.loop = true;
    const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 110; hp.Q.value = 0.5;
    lungBand = c.createBiquadFilter(); lungLow = c.createBiquadFilter();
    for (const f of [lungBand, lungLow]) { f.type = 'lowpass'; f.frequency.value = 380; f.Q.value = 0.5; }
    src.connect(hp).connect(lungBand).connect(lungLow).connect(lungs); src.start();
    const w = c.createOscillator(); w.type = 'triangle'; w.frequency.value = 430;
    wheeze = c.createGain(); wheeze.gain.value = 0; w.connect(wheeze).connect(out); w.start();
  }
  function env(g, t, peak, attack, dur) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  }
  function tone(t, freq, peak, dur, dest = out, type = 'sine') {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t); env(g, t, peak, Math.min(0.012, dur / 4), dur);
    o.connect(g).connect(dest); o.start(t); o.stop(t + dur + 0.02);
  }
  function hiss(t, dur, freq, q, points, dest = out, top = 0) { // top : coupe les aigus au-dessus de cette fréquence
    // points : [[temps relatif 0-1, volume]]
    const b = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    b.buffer = noise; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(0, t);
    for (const [p, v] of points) g.gain.linearRampToValueAtTime(v, t + p * dur);
    let node = b.connect(f);
    if (top) for (let i = 0; i < 2; i++) { const l = ctx.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = top; l.Q.value = 0.5; node = node.connect(l); }
    node.connect(g).connect(dest); b.start(t, Math.random()); b.stop(t + dur + 0.02);
  }
  // « Toum » : fondamentale grave + harmoniques, pour rester audible sur le haut-parleur d'un téléphone
  function thump(t, f, vol, dur) {
    tone(t, f, vol, dur, heart); tone(t, f * 2.1, vol * 0.55, dur * 0.8, heart); tone(t, f * 3.4, vol * 0.22, dur * 0.5, heart);
  }
  function heartBeat(t, p) {
    const rr = 60 / s.fc, sys = Math.min(0.34, rr * 0.42);
    thump(t, 58, 0.62 * p.b1, 0.13);
    thump(t + sys, 78, 0.55 * p.b2, 0.09);
    const m = p.murmur, v = p.level || 0;
    if (!v) return;
    if (m === 'diastolique') hiss(t + sys + 0.04, Math.min(rr - sys - 0.06, 0.5), 400, 0.8, [[0.08, 2.6 * v], [0.45, 1.5 * v], [1, 0]], heart, 800);       // décroissant, doux, aspiratif
    if (m === 'systolique') hiss(t + 0.07, sys - 0.09, 260, 1.3, [[0.5, 2.4 * v], [1, 0.02]], heart, 500);                                                     // éjectionnel, en losange
  }
  function schedule() {
    if (!ctx || s.paused || !enabled) { if (ctx) nextBeat = Math.max(nextBeat, ctx.currentTime + 0.1); return; }
    while (nextBeat < ctx.currentTime + 0.15) {
      const t = Math.max(nextBeat, ctx.currentTime + 0.01);
      if (!s.arrest && s.fc > 0) {
        if (s.probe && s.probe.heart) heartBeat(t, s.probe.heart);
        // Bip du scope : plus grave quand la saturation baisse, discret pendant l'auscultation
        if (s.scoped && !s.mute) tone(t, 620 + Math.max(0, s.spo2 - 70) * 12, s.probe ? 0.008 : 0.045, 0.09);
      } else if (s.arrest && !s.mute) tone(t, 760, 0.07, 0.35, out, 'square');
      nextBeat = t + (s.arrest ? 0.5 : 60 / Math.max(30, s.fc));
    }
  }
  // Pavillon posé : { heart: {gain, b1, b2, murmur, level}, lung: {gain, kind} } ; null = retiré
  function probe(p) {
    s.probe = p;
    if (!ctx) return;
    heart.gain.setTargetAtTime(p && p.heart ? p.heart.gain : 0, ctx.currentTime, 0.04);
    if (!p || !p.lung) { lungs.gain.setTargetAtTime(0, ctx.currentTime, 0.04); wheeze.gain.setTargetAtTime(0, ctx.currentTime, 0.04); }
  }
  // Appelé à chaque image : phase = 0→1 (inspiration jusqu'à 0,4 puis expiration)
  function breathe(phase, dt) {
    if (!ctx || !s.probe || !s.probe.lung || s.paused || !enabled) return;
    const L = s.probe.lung, insp = phase < 0.4;
    const e = insp ? Math.sin(phase / 0.4 * Math.PI) : 0.4 * Math.sin(Math.min(1, (phase - 0.4) / 0.35) * Math.PI);
    for (const f of [lungBand, lungLow]) f.frequency.setTargetAtTime(insp ? 420 : 270, ctx.currentTime, 0.08);
    lungs.gain.setTargetAtTime(L.gain * (s.deep ? 1.6 : 1) * 0.45 * Math.max(0, e), ctx.currentTime, 0.03);
    wheeze.gain.setTargetAtTime(L.kind === 'sibilants' && !insp ? L.gain * 0.09 * Math.max(0, e) * 2 : 0, ctx.currentTime, 0.05);
    if (L.kind === 'crepitants' && phase > 0.18 && phase < 0.4 && Math.random() < dt * 45) hiss(ctx.currentTime, 0.012, 900 + Math.random() * 500, 3, [[0.1, L.gain * 1.1], [1, 0]]);
  }
  // Pouls sous les doigts : un petit choc sourd à chaque battement, plus ou moins fort
  function pulse(force, sec) { if (!ready()) return; const rr = 60 / Math.max(30, s.fc); for (let t = 0.05; t < sec; t += rr) { tone(ctx.currentTime + t, 95, 0.5 * force, 0.12); tone(ctx.currentTime + t, 190, 0.2 * force, 0.08); } }
  // Respiration bloquée : silence dans les poumons, le cœur reste seul
  function hush() { if (!ctx) return; lungs.gain.setTargetAtTime(0, ctx.currentTime, 0.05); wheeze.gain.setTargetAtTime(0, ctx.currentTime, 0.05); }
  function ready() { return ctx && enabled; }
  return {
    start, build, probe, breathe, pulse, hush, _heartBeat: heartBeat, _state: s, _heart: () => heart,
    set(o) { Object.assign(s, o); if (o.paused && ctx) probe(null); },
    enable(v) { enabled = v; if (!v) probe(null); },
    click() { if (ready()) tone(ctx.currentTime, 520, 0.05, 0.05, out, 'triangle'); },
    good() { if (ready()) { tone(ctx.currentTime, 660, 0.07, 0.14); tone(ctx.currentTime + 0.09, 990, 0.07, 0.22); } },
    spray() { if (ready()) hiss(ctx.currentTime, 0.35, 3200, 0.7, [[0.1, 0.16], [1, 0]]); },
    tap() { if (ready()) { tone(ctx.currentTime, 150, 0.35, 0.07); } },
    cuff(sec) { if (!ready()) return; for (let i = 0; i < 5; i++) hiss(ctx.currentTime + i * 0.2, 0.15, 900, 0.8, [[0.3, 0.14], [1, 0]]); hiss(ctx.currentTime + 1.1, sec - 1.1, 2400, 0.8, [[0.05, 0.05], [1, 0]]); },
    stop() { clearInterval(timer); timer = null; if (ctx) { probe(null); ctx.suspend && ctx.suspend(); } },
  };
})();
