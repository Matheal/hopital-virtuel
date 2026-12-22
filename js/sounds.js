// Sons fabriqués dans le navigateur (Web Audio) : aucun fichier à télécharger, marche hors ligne.
// Auscultation (cœur, souffles, poumons), bips du scope, brassard, petits sons d'interface.
const Sfx = (() => {
  let ctx = null, out = null, noise = null, heart = null, lungs = null, cycle = null;
  let enabled = true, timer = null, nextBeat = 0;
  const s = { fc: 80, fr: 16, deep: false, spo2: 98, scoped: false, arrest: false, paused: false, probe: null, mute: false };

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
    heart = c.createGain(); heart.gain.value = 0; heart.connect(out);
    lungs = c.createGain(); lungs.gain.value = 0; lungs.connect(out);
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
  // Les bruits d'auscultation sont calculés dans js/auscult.js ; ici on les joue au bon moment.
  function play(data, t, dest, offset = 0) {
    const b = ctx.createBuffer(1, data.length, Auscult.SR); b.getChannelData(0).set(data);
    const src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = b;
    if (offset) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 0.05); }
    src.connect(g).connect(dest); src.start(t, offset); return { src, g };
  }
  const fade = c => { if (!c) return; c.g.gain.cancelScheduledValues(ctx.currentTime); c.g.gain.setTargetAtTime(0, ctx.currentTime, 0.03); try { c.src.stop(ctx.currentTime + 0.2); } catch (e) { /* déjà fini */ } };
  let insp = 0; // 0 à 1 : certains bruits du cœur changent à l'inspiration
  function heartBeat(t, p, rr = 60 / Math.max(30, s.fc)) { play(Auscult.battement(p.murmur || 'normal', { rr, b1: p.b1, b2: p.b2, niveau: p.level || 0, insp }), t, heart); }
  function schedule() {
    if (!ctx || s.paused || !enabled) { if (ctx) nextBeat = Math.max(nextBeat, ctx.currentTime + 0.1); return; }
    while (nextBeat < ctx.currentTime + 0.15) {
      const t = Math.max(nextBeat, ctx.currentTime + 0.01);
      const rr = 60 / Math.max(30, s.fc) * (s.irreg ? 0.68 + Math.random() * 0.7 : 1);
      if (!s.arrest && s.fc > 0) {
        if (s.probe && s.probe.heart) heartBeat(t, s.probe.heart, rr);
        // Bip du scope : plus grave quand la saturation baisse, discret pendant l'auscultation
        if (s.scoped && !s.mute) tone(t, 620 + Math.max(0, s.spo2 - 70) * 12, s.probe ? 0.008 : 0.045, 0.09);
      } else if (s.arrest && !s.mute) tone(t, 760, 0.07, 0.35, out, 'square');
      nextBeat = t + (s.arrest ? 0.5 : rr);
    }
  }
  // Pavillon posé : { heart: {gain, b1, b2, murmur, level}, lung: {gain, kind} } ; null = retiré
  function probe(p) {
    s.probe = p;
    if (!ctx) return;
    heart.gain.setTargetAtTime(p && p.heart ? p.heart.gain : 0, ctx.currentTime, 0.04);
    if (!p || !p.lung) hush();
  }
  // Appelé à chaque image : phase = 0→1 (inspiration jusqu'à 0,4 puis expiration). Le bruit suit le thorax du patient.
  const duree = () => 60 / (Math.max(5, s.fr) * (s.deep ? 0.6 : 1));
  function breathe(phase) {
    insp = phase < 0.4 ? Math.sin(phase / 0.4 * Math.PI) : 0;
    if (!ctx || !s.probe || !s.probe.lung || s.paused || !enabled) return;
    const L = s.probe.lung, T = duree();
    if (!cycle || cycle.kind !== L.kind || phase < cycle.phase - 0.02) {
      fade(cycle); const c = play(Auscult.respiration(L.kind, T), ctx.currentTime, lungs, phase * T); cycle = { ...c, kind: L.kind };
    }
    cycle.phase = phase;
    lungs.gain.setTargetAtTime(L.gain * (s.deep ? 1.5 : 1), ctx.currentTime, 0.04);
  }
  // Pouls sous les doigts : un petit choc sourd à chaque battement, plus ou moins fort
  function pulse(force, sec) { if (!ready()) return; const rr = 60 / Math.max(30, s.fc); for (let t = 0.05; t < sec; t += rr * (s.irreg ? 0.68 + Math.random() * 0.7 : 1)) { tone(ctx.currentTime + t, 95, 0.5 * force, 0.12); tone(ctx.currentTime + t, 190, 0.2 * force, 0.08); } }
  // Respiration bloquée : silence dans les poumons, le cœur reste seul
  function hush() { insp = 0; if (!ctx || !cycle) return; fade(cycle); cycle = null; }

  // ───────── Page d'écoute : un bruit en boucle ─────────
  let dem = null;
  function demo(genre, type, bpm) { // genre : 'coeur' ou 'poumon'
    demoStop(); start(); if (!ctx) return false;
    const T = genre === 'coeur' ? 60 / bpm : 60 / bpm, g = ctx.createGain(); g.gain.value = 1; g.connect(out);
    dem = { g, T, t0: ctx.currentTime + 0.12, n: 0, list: [] };
    const pump = () => { while (dem && dem.t0 + dem.n * T < ctx.currentTime + 0.4) { const t = dem.t0 + dem.n * T; dem.list = dem.list.slice(-3).concat(play(genre === 'coeur' ? Auscult.battement(type, { rr: T, insp: Math.max(0, Math.sin(t * PI2 / 4.5)) }) : Auscult.respiration(type, T), t, g)); dem.n++; } };
    pump(); dem.timer = setInterval(pump, 100); return true;
  }
  const PI2 = Math.PI * 2;
  function demoStop() { if (!dem) return; clearInterval(dem.timer); dem.list.forEach(fade); dem = null; }
  const demoPos = () => { if (!dem) return null; const x = (ctx.currentTime - dem.t0) / dem.T; return x < 0 ? 0 : x % 1; };
  function ready() { return ctx && enabled; }
  return {
    start, build, probe, breathe, pulse, hush, demo, demoStop, demoPos, _heartBeat: heartBeat, _state: s, _heart: () => heart,
    set(o) { Object.assign(s, o); if (o.paused && ctx) probe(null); },
    enable(v) { enabled = v; if (!v) probe(null); },
    click() { if (ready()) tone(ctx.currentTime, 520, 0.05, 0.05, out, 'triangle'); },
    good() { if (ready()) { tone(ctx.currentTime, 660, 0.07, 0.14); tone(ctx.currentTime + 0.09, 990, 0.07, 0.22); } },
    spray() { if (ready()) hiss(ctx.currentTime, 0.35, 3200, 0.7, [[0.1, 0.16], [1, 0]]); },
    tap() { if (ready()) { tone(ctx.currentTime, 150, 0.35, 0.07); } },
    cuff(sec) { if (!ready()) return; for (let i = 0; i < 5; i++) hiss(ctx.currentTime + i * 0.2, 0.15, 900, 0.8, [[0.3, 0.14], [1, 0]]); hiss(ctx.currentTime + 1.1, sec - 1.1, 2400, 0.8, [[0.05, 0.05], [1, 0]]); },
    stop() { demoStop(); clearInterval(timer); timer = null; if (ctx) { probe(null); ctx.suspend && ctx.suspend(); } },
  };
})();
