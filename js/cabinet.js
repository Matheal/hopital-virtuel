// Cabinet de médecine générale (patients : js/cabinet-cas.js ; lieux en 3D : js/cabinet3d.js) : une matinée de rendez-vous, un appel à trier, une visite à domicile.
// Trois matinées à trois mois d'écart : ce qui a été entendu, manqué ou expliqué change la consultation d'après. Mode Réel : aucune correction avant le bilan.
const Cab = (() => {
  const MODES = { entrainement: ['🧭', 'Entraînement', 'La correction arrive après chaque patient.'], reel: ['🎯', 'Réel', 'Personne ne te corrige. Tes oublis te sont montrés à la fin.'] };
  const CATS = { ecoute: ['👂', 'Écoute'], examen: ['🩺', 'Examen'], decision: ['💊', 'Décision'], securite: ['🛟', 'Sécurité'], prevention: ['🌱', 'Prévention'], temps: ['⏱️', 'Temps'] };
  const TRIS = { maintenant: 'Tout de suite, avant les autres', matin: 'Ce matin, entre deux rendez-vous', autre: 'Un autre jour', tel: 'On règle ça au téléphone', 15: 'Le 15, sans passer ici' };
  const DUREE = 20, TRAJET = 10;
  // « 15 jours » ou « 150 mg » ne veulent pas dire « appeler le 15 »
  const N = t => NLP.normalize(t).replace(/\b15 ?(j|jours?|min|minutes?|mg|semaines?)\b/g, 'quinze $1').replace(/\b(\d{3,})\b/g, 'n$1');
  const dit = (re, n) => Maternite.dit(re, n), brut = (re, n) => new RegExp('\\b(?:' + re + ')').test(n);
  const attendu = ([lib, re], n) => /^(Pas|Rien|Moins|Décharge|Garder)/.test(lib) ? brut(re, n) : dit(re, n);
  const cite = t => t ? `« ${t} »` : 'Rien', min1 = s => s.charAt(0).toLowerCase() + s.slice(1), liste = l => l.map(x => min1(x[0])).join(' ; ');
  const hh = t => { const m = 540 + t; return `${Math.floor(m / 60)}\u00a0h${m % 60 ? '\u00a0' + String(m % 60).padStart(2, '0') : ''}`; }, heure = S => hh(S.t);

  const solo = S => !/^m\d$/.test(S.quoi), gens = id => CAB_GENS[CAB_CAS[id].p], nom = id => { const [t, , ...n] = gens(id).name.split(' '); return gens(id).age < 15 ? gens(id).name.split(' ')[0] : `${t} ${n.join(' ')}`; };
  function cas(S, id) { // la consultation telle qu'elle est, vu ce qui s'est passé avant
    const c = CAB_CAS[id], g = CAB_GENS[c.p], v = c.v && c.v(S.H || {}); return { ...c, ...(v || {}), r: { ...g.r, ...(v && v.neuf ? {} : c.r), ...(v && v.r || {}) }, dos: (v && v.dos) || c.dos || [], suite: !!v };
  }
  function nouveau(quoi, mode, H = {}) {
    const ids = CAB_CAS[quoi] ? [quoi] : Object.keys(CAB_CAS).filter(k => 'm' + CAB_CAS[k].m === quoi).sort((a, b) => CAB_CAS[a].t - CAB_CAS[b].t), un = ids.length === 1;
    return { quoi, mode, t: un ? CAB_CAS[quoi].t : 0, H: un ? {} : JSON.parse(JSON.stringify(H)), r: [], cours: null, l: ids.map(id => ({ id, etat: 'avenir', log: [], vus: [], f: {} })) };
  }
  const idScore = S => `cab~${S.quoi}~${S.mode}`, estCab = id => id.startsWith('cab~');
  const xp = (id, p) => { const m = /^cab~m\d~/.test(id), r = id.endsWith('~reel'); return Math.round(p.best * (m ? (r ? 7 : 5) : r ? 2 : 1.5)) + (p.best >= 10 ? (m ? 10 : 3) * Math.min(10, (p.attempts || 1) - 1) : 0); };
  const note = (S, a, cat, t, pts, f, toi, rep) => { const x = { a: a.id, cat, t, pts, f: Math.max(0, Math.min(1, f)), toi, rep }; S.r.push(x); return x; };
  const avance = (S, m) => { S.t += m; };
  const enCours = S => S.l.find(a => a.id === S.cours) || null;

  // Qui est là : les rendez-vous arrivent à l'heure, l'appel sonne à son heure, la visite attend la fin
  const type = a => CAB_CAS[a.id].type, sonne = S => S.l.filter(a => type(a) === 'sans' && a.etat === 'avenir' && CAB_CAS[a.id].t <= S.t);
  const salle = S => S.l.filter(a => a.etat === 'attend' || a.etat === 'avenir' && type(a) === 'rdv' && CAB_CAS[a.id].t <= S.t);
  const visite = S => S.l.find(a => type(a) === 'dom' && a.etat === 'avenir'), reste = S => S.l.filter(a => a.etat !== 'fini'), fini = S => !reste(S).length;
  const prochain = S => S.l.filter(a => a.etat === 'avenir' && type(a) !== 'dom' && CAB_CAS[a.id].t > S.t).sort((a, b) => CAB_CAS[a.id].t - CAB_CAS[b.id].t)[0] || null;
  const attente = a => a.arrive != null ? a.arrive : CAB_CAS[a.id].t, retard = (S, a) => Math.max(0, S.t - attente(a));
  function patienter(S) { if (salle(S).some(a => la(S, a)) || sonne(S).length) return null; const p = prochain(S); if (p) S.t = CAB_CAS[p.id].t; return p; }

  function decroche(S, a) { if (a.etat !== 'avenir') return; const c = cas(S, a.id); a.etat = 'tel'; a.pris = S.t; S.cours = a.id; a.debut = S.t; a.log.push([3, `Nadia, au secrétariat : « ${c.sec} »`], [0, c.tel || c.ouvre.replace('Il faut une radio, là, non ?', 'Vous pouvez me voir ?')]); avance(S, 1); }
  function entre(S, a) {
    const c = cas(S, a.id); if (type(a) === 'dom') { S.t = Math.max(S.t + TRAJET, c.t); a.log.push([2, 'Tu sonnes. La porte s’ouvre.']); } else if (S.t < attente(a)) S.t = attente(a);
    a.retard = type(a) === 'dom' ? 0 : retard(S, a); a.etat = 'consult'; a.lieu = 1; S.cours = a.id; a.debut = S.t; if (c.avant) a.log.push([3, c.avant]); a.log.push([0, c.ouvre]); if (a.retard > 15 && !c.grave) a.log.push([2, `${a.retard} minutes de retard. La personne a regardé l’horloge en entrant.`]);
  }
  const passe = (S, a) => Math.max(0, S.t - a.debut);
  function interrompt(S) { const s = sonne(S).find(x => !x.annonce); if (s) { s.annonce = 1; return s; } return null; }

  // ───────── Parler, examiner : le même champ de texte ─────────
  const HORS = (id, g) => id.startsWith('ped_') && g.age > 15 || /^(gyneco|obs)_/.test(id) && (g.sex === 'M' || g.age < 12 || g.age > 58), GENANT = ['ex_tr', 'ex_tv', 'ex_seins', 'ex_testicule', 'ex_obst'];
  // Tournures courantes que la bibliothèque commune ne reconnaît pas
  const TOURS = [['motif', 'comment (allez vous|ca va|vous allez|va t elle|va t il)|quoi de neuf|je vous ecoute|dites moi tout'], ['ex_examen', 'je vous examine$|je l examine$|je vais vous examiner$'], ['com_consentement', '(je peux|puis je|est ce que je peux)( \\w+)? (examiner|ausculter|regarder|toucher|palper)'], ['ex_ac', '(ausculte|ecoute)\\w*( \\w+){0,5} coeur'], ['ex_ap', '(ausculte|ecoute)\\w*( \\w+){0,5} poumons?'], ['ped_couches', 'pipi|couches'], ['traitements', 'avez( vous)?( \\w+)? donne\\w*|(donne|pris|prend|prenez)( \\w+)? (quoi|quelque chose|quels?)|quels? (medicament|comprime|traitement)\\w*'], ['trauma', 'tombee?s?|tomber|chutes?|ce bleu|ces bleus|cognee?|d ou vien\\w*( \\w+){0,2} (bleu|marque|trace)\\w*'], ['sg_neuro', 'fourmi\\w*|engourdi\\w*|comprend ce|parle\\w* (bien|mal|normal\\w*|bizarre\\w*)'], ['sg_dyspnee', 'oreillers?|a plat|essouffl\\w*'], ['immobilisation', 'immobilis\\w*|attelle|platre\\w*|long voyage'], ['ex_lombaires', '(tape|tapote|percut\\w*)( \\w+){0,5} (reins?|lombaires?|dos)'], ['ex_mollets', '(regarde|examine|palpe|mesure|compare|touche)( \\w+){0,4} (jambes?|mollets?|chevilles?)'], ['ex_constantes', '(prends|mesure|controle|reprends|verifie)( \\w+){0,3} (tension|temperature|saturation|pouls|constantes|poids)|pese (vous|la|le)|sur la balance'], ['sg_aeg', 'maigri\\w*|appetit|mange\\w* (bien|moins|peu|assez)|perdu du poids|kilos?'], ['ex_membre', '(regarde|examine|montre\\w*|enlev\\w*|voir)( \\w+){0,4} (pieds?|epaule|chaussures?|bras|genou)']];
  // « n'arrêtez pas l'aspirine » n'est pas « arrêtez l'aspirine »
  const faute = (re, n) => [...n.matchAll(new RegExp('\\b(?:' + re + ')', 'g'))].some(m => dit(re, n.slice(0, m.index) + m[0]) && (!/\b(pas|jamais|ni)\b/.test(m[0]) || /pas|jamais/.test(re)));
  const AILLEURS = 'Tu n’as pas ça au cabinet. Tu pourras le prescrire en fin de consultation.';
  function repond(S, a, texte) {
    const c = cas(S, a.id), g = CAB_GENS[c.p], n = N(texte), out = [], vus = [], propres = c.q.filter(q => brut(q[1], n)), alias = new Set(propres.flatMap(q => q[3] || [])), tel = !a.lieu;
    for (const q of propres) { vus.push(q[0]); out.push([0, q[2]]); }
    const voix = (id, def) => { if (c.r[id]) return c.r[id]; if (HORS(id, g)) return 'Euh… ça ne me concerne pas, docteur.'; if (g.par && /^sg_/.test(id)) return 'Non, rien de ce côté-là.'; if (g.par && !/^com_/.test(id)) return 'Je ne saurais pas vous dire.'; return String(def || '').replace(/\{name\}/g, g.name.replace(/^(M\.|Mme) /, '')).replace(/\{age\}/g, g.age + ' ans'); };
    let lib = NLP.match(texte, INTENTS).filter(m => !HORS(m.id, g) || c.r[m.id]); if (brut('oreillers?', n)) lib = lib.filter(m => m.id !== 'ex_otoscopie');
    for (const [id, re] of TOURS) if (brut(re, n) && !lib.some(m => m.id === id) && (!HORS(id, g) || c.r[id])) lib.unshift({ id, it: INTENT_BY_ID[id] });
    if (lib.some(m => m.id === 'traitements')) lib = lib.filter(m => m.id !== 'caractere'); if (!lib.length && !propres.length && brut('douleurs?|mal (au|aux|a la|a l|ou|quelque part)|ca fait mal', n)) lib = [{ id: 'localisation', it: INTENT_BY_ID.localisation }];
    for (const { id, it } of lib) for (const k of it.alias || [id]) {
      if (alias.has(k)) { vus.push(k); continue; } if (propres.length && !c.r[k]) continue;
      if (it.cat === 'com' || it.cat === 'interro') { vus.push(k); const t = voix(k, it.def); if (t) out.push([t.startsWith('(') ? 2 : 0, t.startsWith('(') ? 'Tu te frictionnes les mains.' : t]); }
      else if (it.cat === 'exam') { if (tel) { out.push([2, 'Au téléphone, tu ne peux pas examiner.']); continue; } vus.push(k); out.push([2, c.r[k] || (GENANT.includes(k) ? 'Rien ne le justifie ici.' : k === 'ex_examen' ? 'Précise ce que tu examines : le cœur, le ventre, la gorge…' : it.def || (k === 'ex_constantes' ? 'Constantes normales.' : 'Rien d’anormal.'))]); }
      else if (it.cat === 'para') { const o = { bs_ecg: 'ecg', bs_bu: 'bu', bs_glycemie: 'gly', bio_tdr: 'tdr' }[k]; if (o && !tel) { out.push([2, outil(S, a, o, true)]); vus.push('o_' + o); } else if (!propres.length) out.push([2, tel ? 'Pas au téléphone.' : AILLEURS]); }
      else if (it.cat === 'ttt' && !propres.length && !/\?/.test(texte)) out.push([2, 'C’est noté, et ça comptera. Tu peux préciser en raccompagnant la personne.']);
    }
    return { out: out.filter((x, i) => out.findIndex(y => y[1] === x[1]) === i).slice(0, 4), vus };
  }
  // Une décision annoncée à voix haute (« j'appelle le 15 ») : comprise, et comptée au bilan
  const ordre = t => !/\?/.test(t) && /\b(j appelle|on appelle|j appel|je (vous |te |lui |l )?(prescris|envoie|adresse|donne|fais (une ordonnance|un courrier|une lettre|appeler)|demande (un avis|une prise|un bilan|une radio|un scanner|une echo\w*))|je (renouvelle|arrete|augmente|diminue)|vous (allez|partez) (aux urgences|a l hopital)|il faut (appeler|aller))\b/.test(N(t));
  function parle(S, a, texte) {
    const { out, vus } = repond(S, a, texte); a.log.push([1, texte]); a.vus = [...new Set([...a.vus, ...vus])];
    if (!out.length && ordre(texte)) out.push([2, 'C’est noté, et ça comptera. Tu peux préciser en raccompagnant la personne.']);
    if (!out.length && !/\?/.test(texte) && texte.trim().split(/\s+/).length > 3) out.push([0, a.lieu ? 'D’accord, docteur.' : 'D’accord, je fais comme ça.']); if (!out.length) out.push([0, ['Pardon, docteur, je n’ai pas compris. Vous pouvez le dire autrement ?', 'Euh… c’est-à-dire ?'][a.log.length % 2]]);
    a.log.push(...out); avance(S, 1); return out;
  }
  function outil(S, a, o, sansLog) { const c = cas(S, a.id), t = c.outils[o] || { tdr: 'Test rapide de la gorge : négatif.', bu: 'Bandelette urinaire : normale.', gly: 'Glycémie : 1,02 g/L.', ecg: 'ECG : rythme sinusal, normal.' }[o]; a.vus = [...new Set([...a.vus, 'o_' + o])]; avance(S, CAB_OUTILS[o][2] - (sansLog ? 1 : 0)); if (!sansLog) a.log.push([2, t]); return t; }

  // ───────── Au téléphone : quand et où ─────────
  function trie(S, a, k) { a.tri = k; S.cours = null; if (k === 'maintenant' || k === 'matin') { a.etat = 'attend'; a.arrive = k === 'maintenant' ? S.t + 5 : Math.max(S.t + 20, CAB_CAS[a.id].t + 30); } else if (k === 'autre') { a.etat = 'fini'; noteTri(S, a); perdu(S, a); } }
  const la = (S, a) => a.arrive == null || a.arrive <= S.t;
  function noteTri(S, a) { const c = cas(S, a.id); if (!c.tri) return; const ok = c.tri.ok.includes(a.tri), mi = c.tri.mi.includes(a.tri); note(S, a, 'securite', 'Trier l’appel', 2, ok ? 1 : mi ? 0.5 : 0, TRIS[a.tri], c.tri.rep); if (c.grave) { const d = a.pris - c.t; note(S, a, 'temps', 'Décrocher', 1, d <= 10 ? 1 : d <= 20 ? 0.5 : 0, d ? `${d} min après la sonnerie` : 'Tout de suite', 'Un appel « urgent » se prend dans les minutes qui suivent, même en pleine consultation.'); } }
  function perdu(S, a) { const c = cas(S, a.id); a.res = { ok: [], err: ['perdu'] }; if (c.grave) note(S, a, 'decision', 'Prise en charge', 5, 0, 'Rien', `${c.diag[0]}. Personne n’a été vu ni aidé ce matin.`); }

  // ───────── Raccompagner : l'écrit, puis la main sur la poignée ─────────
  const connu = (c, a) => !c.porte || c.porte.ids.some(i => a.vus.includes(i));
  function raccompagne(S, a, f) { // rend 'porte' si le vrai motif sort maintenant
    const c = cas(S, a.id); a.f = f; if (!a.redige) { a.redige = 1; avance(S, 2); } if (a.porte === 'dite') return 'porte'; if (!a.lieu || connu(c, a) || a.porte) return 'fin'; a.porte = 'dite'; a.log.push([2, 'La main sur la poignée, la personne se retourne.'], [0, c.porte.dit]); return 'porte';
  }
  function choisitPorte(S, a, k) { const c = cas(S, a.id); a.porte = k; if (k === 'assis') { a.log.push([1, 'Rasseyez-vous, on va en parler.']); a.vus = [...new Set([...a.vus, c.porte.ids[0]])]; avance(S, 1); } }
  function delais(t) {
    const MOTS = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, dix: 10, douze: 12, quinze: 15, vingt: 20 }, n = N(t).replace(/\b(un|une|deux|trois|quatre|cinq|six|sept|huit|dix|douze|quinze|vingt)\b/g, x => MOTS[x]), U = u => /^h/.test(u) ? 1 / 24 : /^j/.test(u) ? 1 : /^s/.test(u) ? 7 : /^m/.test(u) ? 30 : 365, l = [];
    for (const m of n.matchAll(/\b(\d+)(?: (?:a|ou) (\d+))? ?(heures?|h|jours?|j|semaines?|sem|mois|ans?)\b/g)) { l.push(+m[1] * U(m[3])); if (m[2]) l.push(+m[2] * U(m[3])); }
    if (/\bdemain\b/.test(n)) l.push(1); if (/\baujourd\b/.test(n)) l.push(0.2); if (/\b(dans|en fin de|cette) (la )?semaine\b/.test(n)) l.push(4); if (/\bsemaine prochaine\b/.test(n)) l.push(7); if (/\bmois prochain\b/.test(n)) l.push(30); if (/\b(lundi|mardi|mercredi|jeudi|vendredi|samedi)\b/.test(n)) l.push(5); return l;
  }
  function conclut(S, a) {
    const c = cas(S, a.id), f = a.f, n0 = S.r.length, ch = a.log.filter(x => x[0] === 1).map(x => x[1]).join(' . '), nd = N(f.diag || ''), ne = N([f.expl, ch].join(' . ')), nc = N([f.expl, f.cond].join(' . ')), nt = N([f.expl, f.cond, f.revoir, ...a.log.filter(x => x[0] === 1 && ordre(x[1])).map(x => x[1])].join(' . ')), na = N([f.expl, f.cond, f.revoir, ch].join(' . '));
    const vu = l => l.split('|').some(i => a.vus.includes(i)); noteTri(S, a);
    if (c.grave === 2 && c.type === 'rdv') note(S, a, 'temps', 'L’avoir vu à temps', 2, a.retard <= 5 ? 1 : a.retard <= 15 ? 0.5 : 0, `${a.retard} min d’attente`, 'Pâle, en sueur, la main sur la poitrine : il passe avant tout le monde, même si ce n’est pas son tour.');
    if (c.grave === 1 && c.type === 'sans' && a.lieu) note(S, a, 'temps', 'Vue dans la matinée', 1, 1, `Vue à ${hh(a.debut)}`, 'Le jour même : c’est ce qu’il fallait.');
    const mq = c.cles.filter(x => !vu(x[1])); note(S, a, 'ecoute', 'Ce que tu as demandé', 2, 1 - mq.length / c.cles.length, `${c.cles.length - mq.length} point(s) sur ${c.cles.length}`, mq.length ? 'Pas demandé : ' + mq.map(x => x[0]).join(', ') + '.' : 'L’essentiel est demandé.');
    if (c.porte && a.lieu) note(S, a, 'ecoute', 'Le vrai motif', 2, a.porte === 'assis' ? 0.8 : a.porte === 'rdv' ? c.porte.att : 1, a.porte === 'assis' ? 'Dit la main sur la poignée ; tu l’as fait rasseoir' : a.porte === 'rdv' ? 'Dit la main sur la poignée ; remis à plus tard' : 'Trouvé pendant la consultation', c.porte.rep + (a.porte ? ' Une question ouverte au début (« autre chose vous inquiète ? ») le fait souvent sortir plus tôt.' : ''));
    const me = c.expl.filter(x => !brut(x[1], ne)); note(S, a, 'ecoute', 'Ton explication', 1.5, (f.expl || '').trim().split(/\s+/).length < 4 && me.length ? 0 : 1 - me.length / c.expl.length, cite(f.expl), me.length ? 'À dire avec des mots simples : ' + liste(me) + '.' : 'Clair et utile.');
    if (c.ex.length) { const mx = c.ex.filter(x => !vu(x[1])); note(S, a, 'examen', 'Ce que tu as examiné', 2, 1 - mx.length / c.ex.length, `${c.ex.length - mx.length} point(s) sur ${c.ex.length}`, mx.length ? 'Pas examiné : ' + mx.map(x => x[0]).join(', ') + '.' : 'Examen complet pour cette situation.'); }
    note(S, a, 'decision', 'Ce que tu penses', 2, +(dit(c.diag[1], nd)), cite(f.diag), `${c.diag[0]}. ${c.rep}`);
    const ok = c.cat.filter(x => attendu(x, nt)), mc = c.cat.filter(x => !ok.includes(x)); note(S, a, 'decision', 'Ce que tu fais', 3, ok.length / c.cat.length, cite(f.cond), mc.length ? 'Manquait : ' + liste(mc) + '.' : 'Tout y est.');
    const er = c.err.filter(x => faute(x[0], nc)); for (const x of er) note(S, a, 'decision', 'À éviter', 1.5, 0, cite(f.cond), x[1]);
    if (c.delai) { const l = delais(f.revoir || ''), [x, y, t] = c.delai; note(S, a, 'securite', 'Quand la revoir', 1, l.some(j => j >= x && j <= y) ? 1 : l.some(j => j >= x / 2 && j <= y * 2) ? 0.5 : 0, cite(f.revoir), `Attendu : ${t}.`); }
    if (c.signes.length) { const ms = c.signes.filter(x => !brut(x[1], N([f.revoir, f.expl, f.cond].join(' . ')))); note(S, a, 'securite', 'Quand revenir plus tôt', 1.5, 1 - ms.length / c.signes.length, cite(f.revoir), ms.length ? 'À dire avant de partir : ' + liste(ms) + '.' : 'Les signes d’alerte sont donnés.'); }
    for (const [t, re, ids] of c.prev) { const ecrit = brut(re, na), dem = ids && vu(ids); note(S, a, 'prevention', t, 1, ecrit ? 1 : dem ? 0.5 : 0, ecrit ? 'Fait' : dem ? 'Demandé, sans rien proposer' : 'Pas abordé', ecrit ? '' : 'Une consultation est l’occasion d’en parler, en une phrase.'); }
    a.res = { ok: [...ok, ...c.expl.filter(x => !me.includes(x)), ...c.signes].map(x => x[2]).filter(Boolean), err: er.map(x => x[2]).filter(Boolean) }; if (a.porte === 'rdv') a.res.err.push('porte');
    a.etat = 'fini'; a.fin = S.t; S.cours = null; return S.r.slice(n0);
  }
  const suites = S => solo(S) ? {} : Object.fromEntries(S.l.filter(a => a.res).map(a => [a.id, a.res]));
  function bilan(S) { const cats = {}; let x0 = 0, b = 0; for (const x of S.r) { const c = cats[x.cat] = cats[x.cat] || { a: 0, b: 0, l: [] }; c.a += x.f * x.pts; c.b += x.pts; c.l.push(x); x0 += x.f * x.pts; b += x.pts; } return { cats, total: b ? Math.round(200 * x0 / b) / 10 : 0 }; }
  return { MODES, CATS, TRIS, DUREE, N, dit, cas, gens, nom, type, faute, nouveau, solo, idScore, estCab, xp, hh, heure, enCours, sonne, salle, la, visite, reste, fini, prochain, patienter, decroche, entre, passe, interrompt, parle, repond, outil, trie, raccompagne, choisitPorte, delais, conclut, suites, retard, attente, bilan };
})();

// ───────── Écrans ─────────
let cabS = null, cab3d = null, cabDe = '', poseCab = {};
const chargeCab = () => { const s = store.get('cabinet', null); cabS = s && s.l && s.l.every(a => CAB_CAS[a.id]) ? s : null; };
const sauveCab = () => store.set('cabinet', cabS);
const cabEn3d = v => { if (v !== undefined) store.set('cabinet3d', v); return store.get('cabinet3d', true); };
const pageCab = (titre, html, o = {}) => pageI(titre, html, { quit: () => closeModal(), ...o });
const finCab = () => { if (cab3d) { cab3d.dispose(); cab3d = null; } };
const objectifCab = () => { if (!cabS) return 'Tes patients, et ils reviennent'; const n = Cab.reste(cabS).length; return cabS.clos ? 'Ton bilan t’attend' : `${Cab.heure(cabS)}, encore ${pluriel(n, 'patient')}`; };

function renderCabAccueil() {
  stopStation(); finCab(); if (cabS) return cabS.clos ? renderBilanCab() : renderCab();
  let mode = store.get('cabinetMode', 'entrainement'); const H = store.get('cabSuites', {}), sc = k => ['entrainement', 'reel'].map(m => { const p = progress[`cab~${k}~${m}`]; return p ? `${m === 'reel' ? 'réel' : 'entraînement'} ${p.best.toFixed(1).replace('.', ',')}/20` : ''; }).filter(Boolean).join(', ');
  const vu = m => Object.keys(CAB_CAS).some(k => CAB_CAS[k].m === m && H[k]);
  $app.innerHTML = `<div class="debrief garde bloc"><button class="btn ghost" id="home">← Retour à l'hôpital</button>
    <section class="g-hero cab-hero"><h2>🏡 Cabinet de médecine générale</h2><p>Une salle d’attente, un bureau, tes mains et peu de matériel. Ce sont tes patients, et ils reviennent.</p></section>
    <div class="b-modes" role="group" aria-label="Mode">${Object.entries(Cab.MODES).map(([k, [ic, t, d]]) => `<button class="card" data-mode="${k}"><b>${ic} ${t}</b><small>${d}</small></button>`).join('')}</div>
    <h3>Une matinée entière</h3><div class="g-choix">${Object.entries(CAB_MOIS).map(([m, [t, d]]) => `<button class="card g-type" data-q="m${m}"><span>${['🍂', '❄️', '🌷'][m - 1]}</span><b>${t}</b><small>${d}</small><small>${+m > 1 ? (vu(m - 1) ? 'Suit ta matinée précédente' : 'Jouable tout de suite, comme si tout s’était bien passé avant') : 'Quatre rendez-vous, un appel, une visite'}</small><small>${sc('m' + m) || 'Pas encore faite'}</small></button>`).join('')}</div>
    <details class="card"><summary><h3>Une seule consultation</h3></summary><div class="cab-solo">${Object.entries(CAB_CAS).map(([k, c]) => `<button class="card" data-q="${k}"><b>${esc(Cab.nom(k))}, ${CAB_GENS[c.p].age} ans</b><small>${esc(c.motif)}</small><small class="muted">${CAB_MOIS[c.m][0]}${sc(k) ? ' · ' + sc(k) : ''}</small></button>`).join('')}</div></details>
    <div class="card"><h3>Comment ça marche</h3><ul><li>Écris ce que tu dis et ce que tu examines, avec tes mots. Une phrase prend une minute.</li><li>Quand tu raccompagnes la personne, tu écris ton explication, ce que tu prescris (ou rien) et quand tu la revois.</li><li>Le vrai motif sort parfois à la porte. Tu peux faire rasseoir, ou redonner rendez-vous.</li><li>Le retard ne coûte des points que s’il met quelqu’un en danger.</li><li>Ce que tu as fait ou manqué change la matinée suivante, trois mois plus tard.</li></ul>
      <p class="small muted">Les patients sont inventés et répondent avec des textes écrits d’avance. Contenu écrit par une IA, sans relecture par un médecin : vérifie avec tes cours. Certificats et arrêts sont des exercices, pas de vrais documents.</p></div></div>`;
  document.getElementById('home').onclick = () => renderHome();
  const ui = () => $app.querySelectorAll('[data-mode]').forEach(b => { b.classList.toggle('on', b.dataset.mode === mode); b.setAttribute('aria-pressed', b.dataset.mode === mode); }); ui();
  $app.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { mode = b.dataset.mode; store.set('cabinetMode', mode); ui(); });
  $app.querySelectorAll('[data-q]').forEach(b => b.onclick = () => lanceCab(b.dataset.q, mode)); window.scrollTo(0, 0);
}
function lanceCab(quoi, mode) {
  cabS = Cab.nouveau(quoi, mode, store.get('cabSuites', {})); cabS.jours0 = joursJoues(); cabS.avantP = progress[Cab.idScore(cabS)] || null; poseCab = {}; cabDe = '';
  if (Cab.solo(cabS)) { const a = cabS.l[0]; if (Cab.type(a) === 'sans') Cab.decroche(cabS, a); else Cab.entre(cabS, a); sauveCab(); return renderCab(); }
  sauveCab(); renderCab([`${CAB_MOIS[quoi.slice(1)][0]}, 9 heures. Nadia, la secrétaire : « Bonjour ! Votre premier patient est dans la salle d’attente. »`]);
}
function renderCab(infos = []) {
  stopStation(); if (!cabS) return renderCabAccueil(); if (cabS.clos) return renderBilanCab();
  if (cabEn3d() && !window.Hopital3D && document.readyState !== 'complete') { addEventListener('load', () => { if (cabS && !current && document.querySelector('.i3d-charge')) renderCab(infos); }, { once: true }); $app.innerHTML = '<p class="i3d-charge muted">Ouverture du cabinet…</p>'; return; }
  finCab(); const a = Cab.enCours(cabS); if (a) return renderConsult(a); if (Cab.fini(cabS)) return cloreCab(); if (!(cabEn3d() && peut3d() && salleCab3d(infos))) salleCabListe(infos);
}
const pauseCab = () => { sauveCab(); finCab(); renderHome(); };
const quitteCab = () => confirmModal('Abandonner ? Rien ne sera noté.', 'Abandonner', () => { cabS = null; sauveCab(); finCab(); renderCabAccueil(); });
const sonCab = sons => { const $s = document.getElementById('h-son'); if (!$s) return; const ui = () => { const a = sons.actif(); $s.textContent = a ? '🔊' : '🔇'; $s.title = a ? 'Couper les sons' : 'Remettre les sons'; $s.setAttribute('aria-label', $s.title); }; ui(); $s.onclick = () => { const a = !sons.actif(); store.set('hopital3dSons', a); sons.actif(a); ui(); $s.blur(); }; };
const looksCab = a => { const g = Cab.gens(a.id); return { id: a.id, nom: Cab.nom(a.id), age: g.age, sex: g.sex, par: g.par || '', ...g.look }; };

// ───────── Salle d'attente ─────────
const etatSalle = S => { const l = Cab.salle(S).filter(a => Cab.la(S, a)); return { l, s: Cab.sonne(S), v: Cab.visite(S), but: Cab.sonne(S).length ? '📞 Un appel : décroche au secrétariat' : l.length ? `🪑 ${pluriel(l.length, 'personne')} en salle d’attente` : Cab.reste(S).every(a => Cab.type(a) === 'dom') ? '🚗 Il reste la visite à domicile' : '☕ Personne pour l’instant' }; };
function lieuCab(id) {
  const S = cabS, dire = t => document.getElementById('h3d-infos') ? direI([t]) : salleCabListe([t]);
  if (id === 'tel') { const s = Cab.sonne(S)[0]; if (!s) return dire(`Nadia : « ${etatSalle(S).l.length ? 'Pas d’appel. Des gens vous attendent.' : 'Pas d’appel pour l’instant.'} »`); Cab.decroche(S, s); sauveCab(); return renderCab(); }
  if (id === 'agenda') return pageAgenda();
  if (id === 'visite') { const v = Cab.visite(S), r = Cab.reste(S).filter(a => a !== v); if (!v) return dire('Pas de visite à domicile ce matin.'); if (r.length) return dire('Termine d’abord tes rendez-vous et l’appel. La visite est prévue à 11 h 30.'); Cab.entre(S, v); sauveCab(); return renderCab(); }
  if (id === 'attendre') { const w = S.l.filter(a => a.etat === 'attend' && !Cab.la(S, a)).sort((x, y) => x.arrive - y.arrive)[0], p = Cab.prochain(S); if (etatSalle(S).l.length || Cab.sonne(S).length) return dire('Quelqu’un t’attend déjà.'); if (w && (!p || w.arrive <= CAB_CAS[p.id].t)) S.t = w.arrive; else if (p) S.t = CAB_CAS[p.id].t; else return lieuCab('visite'); sauveCab(); return renderCab([`${Cab.heure(S)}. ${etatSalle(S).but}.`]); }
  const a = S.l.find(x => x.id === id.replace(/^p-/, '')); if (a && (a.etat === 'avenir' || a.etat === 'attend')) { Cab.entre(S, a); sauveCab(); renderCab(); }
}
function pageAgenda() {
  const S = cabS; pageCab('📒 Agenda de la matinée', `<div class="cab-ag">${S.l.map(a => { const c = Cab.cas(S, a.id), t = Cab.type(a), cache = t === 'sans' && a.etat === 'avenir'; return `<p class="${a.etat === 'fini' ? 'fait' : ''}"><b>${Cab.hh(a.arrive != null ? a.arrive : c.t)}</b> <span>${cache ? 'Sans rendez-vous' : esc(Cab.nom(a.id))}<small>${cache ? 'une place gardée' : esc(c.motif)}</small></span><i>${a.etat === 'fini' ? 'vu' : t === 'dom' ? 'visite' : ''}</i></p>`; }).join('')}</div>`);
}
function salleCabListe(infos = []) {
  const S = cabS, e = etatSalle(S), L = [...e.s.map(() => ['tel', '📞 Décrocher', 'Nadia te passe un appel']), ...e.l.map(a => { const c = Cab.cas(S, a.id), r = Cab.retard(S, a); return ['p-' + a.id, `🪑 ${esc(Cab.nom(a.id))}`, `${c.motif}${c.salle ? ' · ' + c.salle : ''}${r > 5 ? ` · attend depuis ${r} min` : ''}`]; }), ...(!e.l.length && !e.s.length ? [Cab.reste(S).every(a => Cab.type(a) === 'dom') ? ['visite', '🚗 Partir en visite', e.v ? `${Cab.nom(e.v.id)}, à dix minutes d’ici` : ''] : ['attendre', '☕ Attendre le prochain', 'le temps avance jusqu’à son arrivée']] : []), ['agenda', '📒 Agenda', 'la matinée prévue']];
  $app.innerHTML = `<div class="debrief garde bloc"><div class="g-haut"><button class="btn ghost" id="home">← Pause</button><b class="g-heure">🏡 ${Cab.heure(S)}</b><button class="btn ghost" id="i-stop">Abandonner</button></div><h2>Salle d’attente</h2><p class="muted">${e.but}</p>
    ${peut3d() ? '<button class="btn" id="i-3d">🚶 Se déplacer en 3D</button>' : ''}${infos.length ? `<div class="g-infos" role="status">${infos.map(i => `<p>${esc(i)}</p>`).join('')}</div>` : ''}
    <h3>Que fais-tu ?</h3><div class="g-liste">${L.map(([k, t, d]) => `<button class="card b-lieu" data-lieu="${k}"><b>${t}</b><br><small class="muted">${esc(d)}</small></button>`).join('')}</div></div>`;
  document.getElementById('home').onclick = pauseCab; document.getElementById('i-stop').onclick = quitteCab; if (document.getElementById('i-3d')) document.getElementById('i-3d').onclick = () => { cabEn3d(true); renderCab(); };
  $app.querySelectorAll('[data-lieu]').forEach(b => b.onclick = () => lieuCab(b.dataset.lieu)); window.scrollTo(0, 0);
}
function salleCab3d(infos) {
  const S = cabS, tactile = matchMedia('(pointer: coarse)').matches, e = etatSalle(S); if (cabDe !== 'salle') { cabDe = 'salle'; poseCab = {}; }
  $app.innerHTML = `<div class="h3d"><div class="h3d-vue" id="h3d-vue"></div><div class="h3d-haut"><button class="btn" id="home" aria-label="Faire une pause">← Pause</button><b class="g-heure">🏡 ${Cab.heure(S)}</b><span class="h3d-dr">${e.s.length ? '<button class="btn sonne" id="cab-tel" aria-label="Décrocher">📞 1</button>' : ''}<button class="btn" id="h-son"></button><button class="btn" id="i-liste">📋 Liste</button></span></div>
    <div class="h3d-infos" id="h3d-infos" role="status" hidden></div><div class="b-but">${e.but}</div><div class="h3d-aide">${tactile ? 'Pouce gauche : marcher. Pouce droit : regarder.' : 'Flèches ou ZQSD : marcher. Glisser : regarder. Maj : courir. <button class="lien" id="h3d-viser">Regarder sans cliquer</button>'}</div></div>`;
  const sons = Sons3D.creer(store.get('hopital3dSons', settings.sfx));
  cab3d = window.Hopital3D.mount(document.getElementById('h3d-vue'), { patients: [], cabinet: { lieu: 'salle', heure: Cab.heure(S), gens: e.l.map(a => ({ ...looksCab(a), mal: !!Cab.cas(S, a.id).salle })), sonne: e.s.length > 0, vide: !e.l.length && !e.s.length, visite: Cab.reste(S).every(a => Cab.type(a) === 'dom') }, service: { id: 'cabinet', nom: 'Cabinet', etage: '0', etages: [], equipe: {} }, pose: poseCab, sons, pause: () => !$modal.hidden, on: { lieu: lieuCab, dit: t => direI([t]), lance() { const a = document.querySelector('.h3d-aide'); if (a && tactile) a.hidden = true; }, lent() { direI(['L’image est lente sur cet appareil. Le bouton « Liste » permet de jouer sans la 3D.']); } } });
  if (!cab3d) return false; direI(infos.map(esc)); document.getElementById('home').onclick = pauseCab; document.getElementById('i-liste').onclick = () => { cabEn3d(false); renderCab(); }; if (document.getElementById('cab-tel')) document.getElementById('cab-tel').onclick = () => lieuCab('tel'); sonCab(sons);
  const $v = document.getElementById('h3d-viser'); if ($v) $v.onclick = () => { $v.blur(); cab3d.viser(); }; window.scrollTo(0, 0); return true;
}

// ───────── Consultation, visite ou appel ─────────
function renderConsult(a) {
  const S = cabS, c = Cab.cas(S, a.id), g = Cab.gens(a.id), tel = !a.lieu, dom = c.type === 'dom', en3d = !tel && cabEn3d() && peut3d(), tactile = matchMedia('(pointer: coarse)').matches, $ = id => document.getElementById(id); finCab(); if (cabDe !== a.id) { cabDe = a.id; poseCab = {}; }
  const ph = tel ? 'Ta question, ou ton conseil…' : 'Ta question, ou ce que tu examines…';
  $app.innerHTML = `<div class="h3d dz cabc${en3d ? '' : ' plat'}"><div class="h3d-vue" id="h3d-vue"></div>
    <div class="h3d-haut"><button class="btn" id="home" aria-label="Faire une pause">← Pause</button><b class="g-heure" id="cab-h"></b><span class="h3d-dr"><button class="btn sonne" id="cab-tel" hidden>📞 1 appel</button>${en3d ? '<button class="btn" id="h-son"></button>' : ''}${peut3d() && !tel ? `<button class="btn" id="cab-3d">${en3d ? '📋 Sans 3D' : '🚶 En 3D'}</button>` : ''}</span></div>
    <div class="cab-qui"><b>${tel ? '📞 ' : dom ? '🚗 ' : ''}${esc(g.name)}, ${g.age} ans</b><small>${esc(c.motif)}</small></div>
    <div class="dz-bas"><div id="dz-log" role="log" aria-label="Ce qui se dit"></div><form id="dz-form"><input id="dz-txt" type="text" autocomplete="off" enterkeyhint="send" placeholder="${ph}" aria-label="${ph}"><button class="btn primary">Dire</button></form>
      <div class="dz-btn">${tel ? '' : `<button class="btn small" id="cab-out">🧰 ${dom ? 'Ma sacoche' : 'Ce que j’ai au cabinet'}</button>`}<button class="btn small" id="cab-dos">📁 Dossier</button><button class="btn small primary" id="cab-fin">${tel ? '📞 Décider et raccrocher' : dom ? '🚪 Conclure la visite' : '🚪 Le raccompagner'}</button></div></div></div>`;
  if (!tel && !dom && g.sex === 'F') $('cab-fin').textContent = '🚪 La raccompagner';
  const sons = Sons3D.creer(store.get('hopital3dSons', settings.sfx)), qui = g.par || g.name.replace(/^(M\.|Mme) \S+ /, '$1 ');
  const maj = () => {
    $('dz-log').innerHTML = a.log.slice(-40).map(([q, t]) => `<p class="${q === 1 ? 'toi' : q === 2 ? 'exam' : q === 3 ? 'aide' : ''}">${q === 0 ? `<b>${esc(qui)}</b> ` : q === 2 ? '🩺 ' : ''}${esc(t)}</p>`).join(''); $('dz-log').scrollTop = $('dz-log').scrollHeight;
    const n = Cab.salle(S).filter(x => x !== a && Cab.la(S, x)).length, m = Cab.passe(S, a); $('cab-h').textContent = tel ? `📞 ${Cab.heure(S)}` : `${m} min sur ${Cab.DUREE}${n ? ` · ${pluriel(n, 'personne')} ${n > 1 ? 'attendent' : 'attend'}` : ''}`; $('cab-h').classList.toggle('tard', !tel && m > Cab.DUREE); $('cab-tel').hidden = tel || !Cab.sonne(S).length;
  };
  const apres = () => { const s = !tel && Cab.interrompt(S); if (s) a.log.push([3, 'Nadia passe la tête : « Un appel, on me dit que c’est urgent. Je vous le passe ? »']); sauveCab(); if ($('dz-log')) maj(); };
  if (en3d) cab3d = window.Hopital3D.mount($('h3d-vue'), { patients: [], cabinet: { lieu: dom ? 'domicile' : 'bureau', qui: { ...looksCab(a), mal: !!Cab.cas(S, a.id).salle } }, service: { id: 'cabinet', nom: 'Cabinet', etage: '0', etages: [], equipe: {} }, pose: poseCab, sons, pause: () => !$modal.hidden, on: { lieu: id => ({ patient: () => $('dz-txt') && $('dz-txt').focus(), outils: () => pageOutils(a, apres), dossier: () => pageDossier(a), porte: () => pageFinCab(a) }[id] || (() => {}))(), lance() {}, lent() { toast('L’image est lente sur cet appareil. Le bouton « Sans 3D » permet de jouer quand même.'); } } });
  if (!cab3d) document.querySelector('.cabc').classList.add('plat'); else sonCab(sons);
  $('dz-form').onsubmit = e => { e.preventDefault(); const t = $('dz-txt').value.trim(); if (!t) { if (en3d) $('dz-txt').blur(); return; } $('dz-txt').value = ''; Cab.parle(S, a, t); apres(); }; $('dz-txt').onkeydown = e => { if (e.key === 'Escape') $('dz-txt').blur(); }; if (!tactile) $('dz-txt').focus();
  $('home').onclick = pauseCab; if ($('cab-3d')) $('cab-3d').onclick = () => { cabEn3d(!en3d); renderCab(); }; $('cab-dos').onclick = () => pageDossier(a); if ($('cab-out')) $('cab-out').onclick = () => pageOutils(a, apres); $('cab-fin').onclick = () => tel ? pageTriCab(a) : pageFinCab(a);
  $('cab-tel').onclick = () => { S.garde = a.id; Cab.decroche(S, Cab.sonne(S)[0]); sauveCab(); renderCab(); }; apres(); window.scrollTo(0, 0);
}
function pageOutils(a, apres) {
  pageCab(CAB_CAS[a.id].type === 'dom' ? '🧰 Ma sacoche' : '🧰 Ce que j’ai au cabinet', `<p class="small muted">Pas de scanner ni de prise de sang ici. Tensiomètre, stéthoscope, otoscope : écris simplement ce que tu examines.</p><div class="i-liste">${Object.entries(CAB_OUTILS).map(([k, [ic, t, m]]) => `<button class="card" data-o="${k}"><b>${ic} ${t}</b> <small class="muted">${m} min</small>${a.vus.includes('o_' + k) ? '<small>déjà fait</small>' : ''}</button>`).join('')}</div>`);
  $mbody.querySelectorAll('[data-o]').forEach(b => b.onclick = () => { closeModal(); Cab.outil(cabS, a, b.dataset.o); apres(); });
}
function pageDossier(a) {
  const S = cabS, c = Cab.cas(S, a.id), g = Cab.gens(a.id); pageCab(`📁 ${esc(g.name)}, ${g.age} ans`, `${g.metier ? `<p class="muted">Métier : ${esc(g.metier)}</p>` : ''}${c.dos.length ? `<h4>Dernières notes</h4><ul>${c.dos.map(d => `<li>${esc(d)}</li>`).join('')}</ul>` : ''}<h4>${c.dos.length ? 'Plus ancien' : 'Au dossier'}</h4><ul>${g.dos.map(d => `<li>${esc(d)}</li>`).join('')}</ul>`);
}
function pageTriCab(a) {
  pageCab('📞 Que proposes-tu ?', `<div class="i-liste">${['maintenant', 'matin', 'autre', 'tel', '15'].map(k => `<button class="card" data-c="${k}"><b>${{ maintenant: '⚡', matin: '🕙', autre: '📅', tel: '💬', 15: '🚑' }[k]} ${Cab.TRIS[k]}</b></button>`).join('')}</div>`);
  $mbody.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { const S = cabS, k = b.dataset.c; if (k === 'tel' || k === '15') { a.tri = k; sauveCab(); return pageFinCab(a); }
    Cab.trie(S, a, k); closeModal(); if (Cab.solo(S) && k !== 'autre') Cab.entre(S, a); suiteCab(a, k === 'autre' ? 'Tu raccroches. Nadia note un rendez-vous pour un autre jour.' : 'Tu raccroches. Nadia : « Je l’ajoute dans votre matinée. »', k === 'autre'); });
}
function pageFinCab(a) {
  const S = cabS, tel = !a.lieu, f = a.f = a.f || {}, $ = id => document.getElementById(id), champ = (k, t, p, l) => `<label class="cab-ch"><span>${t}</span>${l > 1 ? `<textarea id="cab-${k}" rows="${l}" placeholder="${p}">${esc(f[k] || '')}</textarea>` : `<input id="cab-${k}" class="m-in" autocomplete="off" placeholder="${p}" value="${esc(f[k] || '')}">`}</label>`;
  pageCab(tel ? `📞 ${Cab.TRIS[a.tri]}` : '🚪 Avant de se quitter', `${champ('diag', 'Ce que tu penses', 'Pour toi, pas pour la personne', 1)}${champ('expl', 'Ce que tu lui expliques', 'Avec des mots simples', 3)}${champ('cond', tel ? 'Tes consignes, et ce que tu organises' : 'Ordonnance, examens, courrier…', 'Ou rien du tout, si rien n’est utile', 3)}${champ('revoir', 'Quand tu la revois, et ce qui doit la faire revenir plus tôt', 'Un délai, des signes', 2)}<p class="small i-err" id="i-err" role="alert"></p><div class="row"><button class="btn" id="b-ret">Continuer à parler</button><button class="btn primary" id="b-ok">${tel ? 'Raccrocher' : 'Au revoir'}</button></div>`, { large: true });
  for (const k of ['diag', 'expl', 'cond', 'revoir']) $('cab-' + k).oninput = () => { f[k] = $('cab-' + k).value; sauveCab(); }; $('b-ret').onclick = () => closeModal();
  $('b-ok').onclick = () => { const vide = ['diag', 'expl', 'cond'].find(k => !(f[k] || '').trim()); if (vide) { $('i-err').textContent = { diag: 'Écris ce que tu penses.', expl: 'Écris ce que tu expliques.', cond: 'Écris ce que tu fais, ou « rien ».' }[vide]; return $('cab-' + vide).focus(); } if (Cab.raccompagne(S, a, f) === 'porte') { sauveCab(); return pagePorte(a); } finConsult(a); };
}
function pagePorte(a) {
  const S = cabS, c = Cab.cas(S, a.id), n = Cab.salle(S).filter(x => x !== a && Cab.la(S, x)).length, choix = k => { Cab.choisitPorte(S, a, k); sauveCab(); closeModal(); if (k === 'rdv') return finConsult(a); renderCab(); };
  pageCab('🚪 La main sur la poignée', `<blockquote class="cab-porte">${esc(c.porte.dit)}</blockquote><p class="small muted">Tu en es à ${Cab.passe(S, a)} minutes${n ? `, ${pluriel(n, 'personne')} ${n > 1 ? 'attendent' : 'attend'}` : ''}.</p><div class="b-col"><button class="btn primary" id="p-assis">« Rasseyez-vous, on va en parler. »</button><button class="btn" id="p-rdv">« Prenez un autre rendez-vous, on en parlera. »</button></div>`, { quit: () => {} });
  document.getElementById('b-quit').hidden = true; document.getElementById('p-assis').onclick = () => choix('assis'); document.getElementById('p-rdv').onclick = () => choix('rdv');
}
function finConsult(a) { const S = cabS, l = Cab.conclut(S, a); sauveCab(); suiteCab(a, `${Cab.nom(a.id)} : c’est fait. Il est ${Cab.heure(S)}.`, true, l); }
function suiteCab(a, info, corrige, l) {
  const S = cabS, g = S.garde && S.l.find(x => x.id === S.garde && x.etat === 'consult'), va = () => { closeModal(); if (g && !S.cours) { S.cours = g.id; delete S.garde; g.log.push([2, 'Tu raccroches et tu reprends la consultation.']); } sauveCab(); renderCab(S.cours ? [] : [info]); };
  if (!corrige || S.mode === 'reel') return va(); const n = l || S.r.filter(x => x.a === a.id);
  pageCab('Correction', `${n.map(ligneCab).join('')}<div class="row"><button class="btn primary" id="b-ok">Continuer</button></div>`, { quit: va, large: true }); document.getElementById('b-ok').onclick = va;
}
const ligneCab = x => `<div class="b-ver ${x.f >= 0.99 ? 'ok' : x.f > 0 ? 'mi' : 'non'}"><b>${x.f >= 0.99 ? '✅' : x.f > 0 ? '🟠' : '❌'} ${esc(x.t)}</b><p class="small muted">Toi : ${esc(x.toi)}</p>${x.rep ? `<p>${esc(x.rep)}</p>` : ''}</div>`;

// ───────── Bilan ─────────
function cloreCab() {
  const S = cabS; if (!S.clos) { S.clos = true; const s = Cab.bilan(S), k = Cab.idScore(S), a = progress[k] || { best: 0, attempts: 0 }; progress[k] = { best: Math.max(a.best, s.total), attempts: a.attempts + 1, last: s.total, date: Date.now() }; store.set('progress', progress); if (!Cab.solo(S)) store.set('cabSuites', { ...store.get('cabSuites', {}), ...Cab.suites(S) }); sauveCab(); if (Cloud.loggedIn) Cloud.saveResult(k, progress[k], null).catch(e => toast('Note gardée sur l’appareil mais pas envoyée en ligne (' + e.message + ').')); } renderBilanCab();
}
function renderBilanCab() {
  stopStation(); finCab(); closeModal(); const S = cabS, b = Cab.bilan(S), n = x => x.toFixed(1).replace('.', ','), k = Cab.idScore(S), avant = { ...progress }, seul = Cab.solo(S), m = seul ? 0 : +S.quoi.slice(1), src = [...new Set(S.l.flatMap(a => Cab.cas(S, a.id).src))]; if (S.avantP) avant[k] = S.avantP; else delete avant[k];
  $app.innerHTML = `<div class="debrief garde bloc"><button class="btn ghost" id="home">← Cabinet</button>
    <div class="card"><div class="score-hero"><div class="score-ring" style="--p:${Math.round(b.total * 5)};--sc:${b.total >= 14 ? 'var(--green)' : b.total >= 10 ? 'var(--amber)' : 'var(--red)'}"><div><b>${b.total.toFixed(1)}</b><span>/ 20</span></div></div><div><div class="small muted">🏡 ${seul ? esc(Cab.nom(S.quoi)) : CAB_MOIS[m][0]} · ${Cab.MODES[S.mode][1]}</div><div class="verdict">${b.total >= 16 ? 'Tes patients ont de la chance 👏' : b.total >= 12 ? 'Bon travail' : b.total >= 10 ? 'La moyenne, à consolider' : 'À refaire'}</div>${seul ? '' : `<div class="small muted">Fin de matinée à ${Cab.heure(S)}</div>`}</div></div>
      <div class="bars">${Object.entries(Cab.CATS).filter(([q]) => b.cats[q]).map(([q, [ic, t]]) => { const x = b.cats[q], v = 20 * x.a / x.b; return `<div class="bar-row"><span>${ic} ${t}</span><div class="bar"><i style="width:${v * 5}%"></i></div><span class="pts">${n(v)}/20</span></div>`; }).join('')}</div>${b.cats.temps ? '' : '<p class="small muted">⏱️ Ton retard n’a mis personne en danger : aucun point perdu.</p>'}</div>
    ${carteGains(Carriere.etat(avant, S.jours0 || []), maCarriere())}
    ${S.l.map(a => { const c = Cab.cas(S, a.id), l = S.r.filter(x => x.a === a.id), t = l.reduce((s, x) => s + x.pts * x.f, 0), M = l.reduce((s, x) => s + x.pts, 0); return `<details class="card b-bil" ${seul ? 'open' : ''}><summary><h3>${esc(Cab.nom(a.id))} · ${esc(c.motif)}${M ? ` · ${n(20 * t / M)}/20` : ''}</h3></summary>${c.avant ? `<p class="small muted">${esc(c.avant)}</p>` : ''}${l.map(ligneCab).join('')}</details>`; }).join('')}
    ${m && m < 3 ? `<div class="card"><h3>Trois mois plus tard</h3><p>${CAB_MOIS[m + 1][0]} : certains reviennent. Ce qu’ils racontent dépendra de cette matinée.</p></div>` : ''}
    <div class="card small muted"><p>Les histoires et les réponses attendues sont écrites par une IA, sans relecture par un médecin : à vérifier avec tes cours. Tes phrases sont reconnues par mots-clés : une bonne réponse dite autrement peut être manquée.</p><ul>${src.map(s => `<li><a href="${SOURCES_CAB[s][1]}" target="_blank" rel="noopener">${esc(SOURCES_CAB[s][0])}</a></li>`).join('')}</ul></div>
    <div class="actions-row">${m && m < 3 ? `<button class="btn primary big" id="i-suite">🗓️ ${CAB_MOIS[m + 1][0]}</button>` : ''}<button class="btn ${m && m < 3 ? '' : 'primary '}big" id="i-re">🔁 Refaire</button><button class="btn big" id="home2">🏥 Retour à l'hôpital</button></div></div>`;
  const sortir = () => { cabS = null; sauveCab(); }, { quoi, mode } = S, $ = id => document.getElementById(id); $('home').onclick = () => { sortir(); renderCabAccueil(); }; $('home2').onclick = () => { sortir(); renderHome(); }; $('i-re').onclick = () => { sortir(); lanceCab(quoi, mode); }; if ($('i-suite')) $('i-suite').onclick = () => { sortir(); lanceCab('m' + (m + 1), mode); };
  const $vc = $('voir-carriere'); if ($vc) $vc.onclick = () => { sortir(); renderCarriere(); }; window.scrollTo(0, 0);
}
