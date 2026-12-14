// Voix : reconnaissance vocale + synthèse vocale du navigateur (gratuites, intégrées à Safari/Chrome).
const Voice = (() => {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null, listening = false;

  function canListen() { return !!SR; }
  // Navigateurs qui exposent l'API sans service derrière (le micro ne renvoie jamais rien).
  function unsupportedBrowser() {
    const ua = navigator.userAgent;
    if (/OPR\/|Opera/.test(ua)) return 'Opera';
    if (/Brave/.test(ua) || navigator.brave) return 'Brave';
    if (/Vivaldi/.test(ua)) return 'Vivaldi';
    if (/Firefox\//.test(ua)) return 'Firefox';
    return null;
  }
  function canSpeak() { return 'speechSynthesis' in window; }

  function listen({ onInterim, onFinal, onEnd, onError, keepSpeech }) {
    if (!SR) return false;
    if (listening) { stop(); return false; }
    rec = new SR();
    rec.lang = 'fr-FR';
    rec.interimResults = true;
    rec.continuous = false;
    rec.maxAlternatives = 1;
    let finalText = '';
    rec.onresult = e => {
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) finalText += r[0].transcript; else interim += r[0].transcript;
      }
      onInterim && onInterim((finalText + ' ' + interim).trim());
    };
    rec.onerror = e => { onError && onError(e.error); };
    rec.onend = () => {
      listening = false;
      if (finalText.trim()) onFinal && onFinal(finalText.trim());
      onEnd && onEnd();
    };
    try { if (!keepSpeech && window.speechSynthesis) speechSynthesis.cancel(); rec.start(); listening = true; } catch (e) { onError && onError(e.message); return false; }
    return true;
  }
  function stop() { if (rec && listening) rec.stop(); }
  function isListening() { return listening; }

  let voices = [];
  function loadVoices() { voices = (window.speechSynthesis?.getVoices() || []).filter(v => v.lang && v.lang.toLowerCase().startsWith('fr')); }
  if (canSpeak()) { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }

  const MALE = /thomas|daniel|henri|paul|nicolas|male|homme|guillaume|mathieu|antoine|jacques/i;
  const FEMALE = /am[eé]lie|audrey|marie|aur[eé]lie|female|femme|julie|virginie|c[eé]line|denise|h[eé]l[eè]ne|google français/i;

  function pick(kind) {
    if (!voices.length) loadVoices();
    const want = kind === 'm' ? MALE : FEMALE;
    return voices.find(v => want.test(v.name) && v.lang === 'fr-FR') || voices.find(v => want.test(v.name)) ||
      voices.find(v => v.lang === 'fr-FR') || voices[0] || null;
  }

  function speak(text, kind = 'f', opts = {}) {
    if (!canSpeak()) return;
    const clean = text.replace(/\([^)]*\)/g, '').replace(/[«»"]/g, '').trim();
    if (!clean) return;
    const u = new SpeechSynthesisUtterance(clean);
    u.lang = 'fr-FR';
    const v = pick(kind === 'nurse' ? 'f' : kind);
    if (v) u.voice = v;
    u.rate = opts.rate || 1.02;
    u.pitch = kind === 'm' ? 0.9 : kind === 'nurse' ? 1.1 : 1.0;
    if (opts.weak) { u.rate = 0.9; u.volume = 0.85; }
    if (opts.onstart) u.onstart = opts.onstart;
    if (opts.onend) { u.onend = opts.onend; u.onerror = opts.onend; }
    speechSynthesis.speak(u);
  }
  function hush() { if (canSpeak()) speechSynthesis.cancel(); }
  function isSpeaking() { return canSpeak() && (speechSynthesis.speaking || speechSynthesis.pending); }

  return { unsupportedBrowser, canListen, canSpeak, listen, stop, isListening, speak, hush, isSpeaking };
})();
