// Sons de l'hôpital 3D, tous calculés ici (aucun fichier). Chaque bruit a une force et une direction : on entend d'où il vient.
// Sons3D.creer(actif) → { joue(nom, { v: volume 0-1, pan: -1 gauche à 1 droite, … }), actif(b), reveille(), stop() }
const Sons3D = (() => {
  const RECETTES = {
    // Deux notes douces, deux fois : la sonnette d'appel
    sonnette: (o, s, t) => { for (const d of [0, 0.62]) { s.note(740, t + d, 0.5, 0.2, 'sine'); s.note(587, t + d + 0.24, 0.6, 0.2, 'sine'); s.note(1480, t + d, 0.22, 0.035, 'sine'); } },
    alarme: (o, s, t) => { for (const d of [0, 0.17, 0.34]) s.note(932, t + d, 0.14, 0.2, 'triangle'); },
    bip: (o, s, t) => s.note(520 + (o.spo2 || 97) * 3.4, t, 0.09, 0.2, 'sine'), // plus grave quand la saturation baisse
    pas: (o, s, t) => { s.bruit(t, 0.075, 260 + Math.random() * 90, 5.5, 'lowpass'); s.bruit(t + 0.012, 0.03, 1700 + Math.random() * 500, 0.3, 'bandpass'); },
    porte: (o, s, t) => { s.bruit(t, 0.035, 1500, 0.9, 'bandpass'); s.bruit(t + 0.07, 0.5, 420, 0.5, 'lowpass', 0.4); },
    ferme: (o, s, t) => { s.bruit(t, 0.11, 210, 6, 'lowpass'); s.bruit(t + 0.02, 0.03, 1200, 0.5, 'bandpass'); },
    ding: (o, s, t) => { s.note(1046, t, 0.9, 0.13, 'sine'); s.note(784, t + 0.28, 1.1, 0.13, 'sine'); },
    ascenseur: (o, s, t) => { s.bruit(t + 0.1, 0.75, 520, 0.28, 'lowpass', 0.35); s.bruit(t + 0.84, 0.08, 240, 3, 'lowpass'); },
    roues: (o, s, t) => s.bruit(t, 0.34, 640 + Math.random() * 160, 0.16, 'bandpass', 0.5),
    tonalite: (o, s, t) => { for (const d of [0, 0.75]) s.note(440, t + d, 0.45, 0.06, 'sine', 1); },
  };
  function creer(actif = true) {
    let ctx = null, sortie = null, souffle = null;
    function reveille() { // les navigateurs n'autorisent le son qu'après un geste
      if (!actif) return; try {
        if (!ctx) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ctx = new A(); const c = ctx.createDynamicsCompressor(); c.threshold.value = -10; c.connect(ctx.destination); sortie = ctx.createGain(); sortie.gain.value = 0.85; sortie.connect(c); souffle = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = souffle.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
        if (ctx.state === 'suspended') ctx.resume();
      } catch { ctx = null; }
    }
    function joue(nom, o = {}) {
      if (!actif || !ctx || ctx.state !== 'running' || !RECETTES[nom]) return false;
      const v = Math.max(0, Math.min(1, o.v === undefined ? 1 : o.v)); if (v < 0.012) return false;
      const g = ctx.createGain(); g.gain.value = v; let fin = g; if (ctx.createStereoPanner) { fin = ctx.createStereoPanner(); fin.pan.value = Math.max(-1, Math.min(1, o.pan || 0)); g.connect(fin); } fin.connect(sortie);
      let dernier = null, max = 0; const garde = (n, f) => { if (f > max) { max = f; dernier = n; } };
      const s = {
        note(f, t, d, a, type, tenu) { const q = ctx.createOscillator(), e = ctx.createGain(); q.type = type; q.frequency.value = f; e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(a, t + 0.012); if (tenu) e.gain.setValueAtTime(a, t + d - 0.03); e.gain.exponentialRampToValueAtTime(0.0001, t + d); q.connect(e).connect(g); q.start(t); q.stop(t + d + 0.02); garde(q, t + d); },
        bruit(t, d, f, a, type, monte = 0.08) { const q = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), e = ctx.createGain(); q.buffer = souffle; fl.type = type; fl.frequency.value = f; fl.Q.value = type === 'bandpass' ? 1.4 : 0.7; e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(a, t + d * monte); e.gain.exponentialRampToValueAtTime(0.0001, t + d); q.connect(fl).connect(e).connect(g); q.start(t, Math.random() * 0.4, d + 0.02); garde(q, t + d); },
      };
      RECETTES[nom](o, s, ctx.currentTime + 0.005); if (dernier) dernier.onended = () => { g.disconnect(); if (fin !== g) fin.disconnect(); };
      return true;
    }
    return { joue, reveille, actif(b) { if (b !== undefined) { actif = b; if (b) reveille(); else if (ctx) ctx.suspend(); } return actif; }, stop() { if (ctx) ctx.close().catch(() => {}); ctx = null; actif = false; } };
  }
  return { creer, RECETTES };
})();
