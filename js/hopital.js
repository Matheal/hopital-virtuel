// Hôpital vivant : une semaine d'interne dans un service. Six patients (js/hopital-cas.js) évoluent selon ce que l'étudiant fait ou oublie.
// Le moteur (Hopital) ne touche ni à l'écran ni au stockage ; les écrans sont en dessous.
const Hopital = (() => {
  const OUVERTURE = 8 * 60 + 30, FIN = 600, JOURS = 5; // la journée va de 8 h 30 à 18 h 30
  const MODES = { reel: { nom: 'Réel', ic: '🏥' }, entrainement: { nom: 'Entraînement', ic: '🎓' } };
  const SERVICES_H = { interne: HOPITAL.interne, cardio: HOPITAL.cardio, pneumo: HOPITAL.pneumo, neuro: HOPITAL.neuro, pedia: HOPITAL.pedia };
  const idScore = S => `hopital~${S.service}~${S.mode}`, estStage = id => id.startsWith('hopital~');
  const xp = (id, p) => Math.round(p.best * 15) + (p.best >= 10 ? 30 * Math.min(5, (p.attempts || 1) - 1) : 0);

  // Méthodes des patients, gardées hors de la sauvegarde (elle est en JSON)
  const PROTO = {
    h(j, txt, cause) { this.hist.push({ j, txt, cause: cause || null }); },
    mort(txt, cause) { this.etat = 'mort'; this.fin = txt; this.h(this.auj + 1, txt, cause); },
    rea(txt, cause) { this.etat = 'rea'; this.fin = txt; this.h(this.auj + 1, txt, cause); },
  };
  const relie = S => { for (const p of Object.values(S.p)) Object.setPrototypeOf(p, PROTO); return S; };
  const D = (S, k) => SERVICES_H[S.service].patients[k];
  const abs = S => (S.jour - 1) * 1440 + S.t;
  const present = p => p.etat === 'la';

  function nouveau(service, mode) {
    const S = { service, mode, jour: 1, t: 0, p: {}, saves: {}, soir: false, fini: false };
    // f : ordres faits { id: {j, t} } ; e : erreurs ; c : complications ; q : appels de l'infirmier·e ; v : notes de visite par jour
    for (const k in SERVICES_H[service].patients) S.p[k] = { etat: 'la', auj: 1, f: {}, e: {}, c: {}, q: {}, v: {}, hist: [], log: [], res: [], arr: [], fin: '' };
    relie(S); matin(S); return S;
  }
  const photo = S => JSON.stringify({ ...S, saves: undefined });
  function matin(S) {
    for (const [k, p] of Object.entries(S.p)) {
      p.auj = S.jour; if (!present(p)) continue;
      const auto = D(S, k).auto ? D(S, k).auto(p, S.jour) : [];
      for (const a of auto) { const x = D(S, k).examens.find(e => e.id === a.id); p.res.push({ l: a.l, txt: x.txt(p, S.jour), at: abs(S), j: S.jour, id: a.id }); }
    }
    S.saves[S.jour] = photo(S);
  }
  // Retour au matin d'un jour déjà joué (mode entraînement)
  function revenir(S, j) {
    if (S.mode !== 'entrainement' || !S.saves[j]) return S;
    const saves = {}; for (const d in S.saves) if (+d <= j) saves[d] = S.saves[d];
    return relie({ ...JSON.parse(S.saves[j]), saves });
  }

  const evtDe = (S, k) => { const p = S.p[k]; return present(p) ? D(S, k).jour(p, S.jour).evt || null : null; };
  // Appel de l'infirmier·e : { txt, id, ok } une fois l'heure passée et tant qu'on n'a pas répondu
  const appel = (S, k) => { const e = evtDe(S, k); return e && S.t >= e.t && !S.p[k].q[S.jour] ? e : null; };
  const pretes = (S, k) => S.p[k].res.filter(r => r.at <= abs(S));
  const nonLus = (S, k) => pretes(S, k).filter(r => !r.vu);

  // Fait passer le temps ; renvoie ce qui vient d'arriver
  function avancer(S, min) {
    const t0 = S.t, a0 = abs(S); S.t = Math.min(FIN, S.t + Math.round(min)); const nv = [];
    for (const k in S.p) {
      if (!present(S.p[k])) continue;
      const e = evtDe(S, k); if (e && e.t > t0 && e.t <= S.t && !S.p[k].q[S.jour]) nv.push({ k, appel: e.txt });
      for (const r of S.p[k].res) if (r.at > a0 && r.at <= abs(S)) nv.push({ k, res: r.l });
    }
    return nv;
  }

  // ───────── Comprendre un ordre écrit librement ─────────
  const STOP = /\b(arret\w*|stop\w*|suspen\w*|interromp\w*|retir\w*|enlev\w*|supprim\w*|pas|aucune?|sans|evit\w*|contre indiqu\w*|jamais)\b|^plus (?:de|d) (?!o2|oxygene)/;
  const MOINS = /\b(diminu\w*|baiss\w*|redui\w*|ralenti\w*)\b/;
  const GO = /\b(prescri\w*|(re)?donn\w*|remet\w*|met\w*|mets|debut\w*|commenc\w*|introdui\w*|repren\w*|reprise|demand\w*|fai\w*|continu\w*|poursui\w*|maintien\w*|surveill\w*|control\w*|appel\w*|ajout\w*|pass\w*|relais|relay\w*|remplac\w*|organis\w*|prevo\w*|programm\w*|perfus\w*|rehydrat\w*|hydrat\w*|ponction\w*|dos\w*|lanc\w*|administr\w*|instaur\w*|augment\w*|regl\w*|adapt\w*|vaccin\w*|inject\w*|propos\w*|inform\w*|expliqu\w*|peut|veux|voudrais|je fais)\b/;
  const NE_PAS_ARRETER = /\b(pas|sans) (l |le |la |les |d )?(arret\w*|stop\w*|suspend\w*|interromp\w*)/;
  function clauses(texte) {
    const t = String(texte).replace(/(\d)[.,](\d)/g, '$1 $2')
      .replace(/([^.;,:!?]+?)\s+(à|a) la place (de l['’]|de la |des |du |de |d['’])\s*([^.;,:!?]+)/gi, 'arrête $4. donne $1')
      .replace(/\b(je )?(remplace\w*|relaie\w*|relaye\w*|switch\w*)\s+(.+?)\s+(par|vers|avec|pour)\s+/gi, 'arrête $3. donne ')
      .replace(/\brelais\s+(?:de |du |de l[’'])?(.+?)\s+par\s+/gi, 'arrête $1. donne ');
    const bruts = t.split(/[.;:!?\n,+]|\s-\s|\bet\b|\bpuis\b|\bainsi que\b|\bmais\b/i).map(x => NLP.normalize(x)).filter(Boolean);
    let mode = null;
    const l = bruts.map(n => {
      const propre = NE_PAS_ARRETER.test(n) ? 'go' : STOP.test(n.replace(/\bsans (sel|attendre|delai|urgence|tarder|injection|contraste|iode|produit de contraste)\b|\bpas (a pas|plus)\b/g, '')) ? 'stop' : MOINS.test(n.replace(/\b(pour|afin de) (la |le |l |les |lui )?(faire )?(diminu|baiss|redui|ralenti)\w*/g, '')) ? 'moins' : GO.test(n) ? 'go' : null;
      if (propre) mode = propre;
      return { n, mode: propre || mode, propre: !!propre };
    });
    // « ramipril et furosémide arrêtés » : le verbe vient après
    for (let i = l.length - 1; i >= 0; i--) if (!l[i].mode) l[i].mode = (l[i + 1] || {}).mode === 'stop' && /\b(arretes?|arretees?|stoppes?|suspendus?|a (arreter|suspendre))\b/.test(l[i + 1].n) && !/^(j |je )?(arret|stopp|suspend)/.test(l[i + 1].n) ? 'stop' : 'go';
    return l;
  }
  const test = (re, n) => new RegExp(re).test(n);
  const CURATIF = /\b(curati\w*|efficace|100 ui|175 ui|therapeutique)\b/;
  const convient = (o, m) => o.libre ? true : o.stop ? m === 'stop' || (o.baisse && m === 'moins') : m === 'go' || (o.baisse && m === 'moins');
  const EX_COMMUNS = [['NFS', '\\b(nfs|hemogramme|numeration)\\b'], ['CRP', '\\bcrp\\b'], ['ECG', '\\b(ecg|electrocardio\\w*)\\b'], ['Radiographie', '\\b(radio\\w*|rx)\\b'], ['Hémocultures', '\\bhemoc\\w*\\b'], ['Gaz du sang', '\\b(gds|gaz du sang|gazometrie)\\b'], ['Ionogramme et créatinine', '\\b(iono\\w*|kaliemie|creat\\w*|bilan|bio|prise de sang)\\b'], ['Troponine', '\\btropo\\w*\\b'], ['BNP', '\\b(nt pro ?)?bnp\\b'], ['Bilan hépatique', '\\b(hepatique|transaminases|asat|alat|bilirubine)\\b'], ['Coagulation', '\\b(inr|tp|tca|coagulation|hemostase)\\b'], ['ECBU', '\\b(ecbu|bandelette)\\b'], ['Échographie', '\\becho\\w*\\b'], ['Scanner', '\\b(scanner|tdm)\\b'], ['IRM', '\\birm\\b']];
  const NEUTRE = /\b(paracetamol|doliprane|dafalgan|antalgi\w*|surveill\w*|constantes|scop\w*|perfusion|voie veineuse|vvp|repos|repas|regime|glycemie|bas de contention|bain de bouche|soins|hydratation|boire|position|demi assise|assise|o2|oxygene|consult\w*|avis|appel\w*|famille|traitement|continu\w*|poursui\w*|maintien\w*|laxati\w*|vitamin\w*|senior)\b/;

  // Un ordre dans le dossier d'un patient. Renvoie { dit: [phrases de l'équipe], compris }
  function ordre(S, k, texte, force) {
    const p = S.p[k], d = D(S, k), j = S.jour, dit = [], vus = new Set(), faits = [];
    const dispo = o => (o.de || 1) <= j && (!o.si || o.si(p, j));
    const fais = (o, n) => {
      if (vus.has(o.id)) return; vus.add(o.id); faits.push(o.id);
      if (p.f[o.id]) { if (!o.exam) dit.push(`${o.l} : c’est déjà en place.`); return; }
      p.f[o.id] = { j, t: S.t };
      if (o.id === 'sortie') dit.push('Le senior est d’accord. Je prépare les papiers, départ ce soir.'); else if (!o.exam) dit.push(o.rep || 'C’est fait.');
      if (o.stop || o.baisse) d.ttt.forEach((x, i) => { if (test(o.re, NLP.normalize(x)) || (o.baisse && /oxygene/.test(NLP.normalize(x)) && o.id === 'o2')) p.arr.push(i); });
    };
    const demande = x => {
      if (vus.has('ex:' + (x.gr || x.id))) return; vus.add('ex:' + (x.gr || x.id)); faits.push(x.id);
      if (p.res.some(r => r.id === x.id && r.at > abs(S))) return dit.push(`${x.l} : déjà demandé, le résultat arrive.`);
      p.res.push({ id: x.id, l: x.l, txt: x.txt(p, j), at: abs(S) + x.d, j });
      dit.push(`${x.l} : c’est parti. Résultat ${S.t + x.d <= FIN ? 'vers ' + heure(S.t + x.d) : 'demain matin'}.`);
    };
    const erre = x => { if (vus.has('er:' + x.id)) return; vus.add('er:' + x.id); faits.push(x.id); if (!p.e[x.id]) p.e[x.id] = { j }; dit.push(x.rep || 'C’est fait, docteur.'); if (x.stop) d.ttt.forEach((y, i) => { if (test(x.re, NLP.normalize(y))) p.arr.push(i); }); };

    const ev = appel(S, k), brut = String(texte).trim().toLowerCase();
    let repEv = null;
    if (ev && !force) {
      if (/^(oui|ok|d['’ ]?accord|vas[- ]y|allez[- ]y)\b/.test(brut) && !/\b(mais|non|pas)\b/.test(brut)) { if (ev.id) { erre(d.erreurs.find(x => x.id === ev.id)); repEv = 0; } else return { dit: ['Oui, mais je lui donne quoi exactement ?'], compris: true }; }
      else if (/^(non|surtout pas|refus)/.test(brut) && (ev.garde || /stop/.test(ev.ok))) { repEv = 1; dit.push(ev.garde || 'D’accord, je ne lui donne pas.'); }
    }
    if (force) {
      const o = d.ordres.concat(d.extra || []).find(x => x.id === force && dispo(x)), x = d.examens.find(y => y.id === force && (!y.si || y.si(p, j))), e = d.erreurs.find(y => y.id === force && (!y.si || y.si(p, j)));
      if (o) fais(o, ''); if (x) demande(x); if (e && !o) erre(e);
    } else {
      const entier = NLP.normalize(texte), L = clauses(texte);
      const tout = d.ordres.find(o => o.tout && dispo(o) && test(o.re, entier)); if (tout) fais(tout, entier);
      for (const cl of L) {
        const passe = (m, n) => {
          let ok = false;
          if (repEv !== 1 || cl.propre) for (const x of d.erreurs) if (!!x.stop === (m === 'stop') && m !== 'moins' && (!x.si || x.si(p, j)) && test(x.re, n) && !(tout && test(tout.re, entier) && x.stop)) { erre(x); ok = true; }
          if (ok) return true;
          const l = d.ordres.concat(d.extra || []).filter(o => dispo(o) && !o.tout && convient(o, m) && test(o.re, n) && !(o.id === 'prev' && CURATIF.test(n))), seul = l.find(o => o.seul);
          (seul ? [seul] : l).forEach(o => { fais(o, n); ok = true; });
          if (m !== 'stop' && !seul) {
            const ex = d.examens.filter(x => (!x.si || x.si(p, j)) && test(x.re, n)); ex.forEach(x => { demande(x); ok = true; });
            // Examens courants sans particularité pour ce patient
            for (const [nom, re] of EX_COMMUNS) if (test(re, n) && !d.examens.some(x => test(x.re, n)) && !l.length) { demande({ id: 'x:' + nom, l: nom, d: 60, txt: () => 'Pas de changement par rapport au dossier.' }); ok = true; break; }
          }
          if (m === 'stop' && !ok) for (const x of d.erreurs) if (!x.stop && test(x.re, n)) { ok = true; faits.push('-' + x.id); dit.push('C’est noté, je n’en donne pas.'); break; }
          return ok;
        };
        if (!passe(cl.mode, cl.n) && !cl.propre && cl.mode !== 'go') passe('go', cl.n);
      }
      // Attendu plus tard : l'équipe le dit, sans pénalité
      if (!faits.length) for (const o of d.ordres) if ((o.de || 1) > j && L.some(c => convient(o, c.mode) && test(o.re, c.n))) { dit.push(o.tot || (o.id === 'sortie' ? 'Le senior : « C’est trop tôt pour le laisser sortir. »'.replace('le laisser', Hopital.sexe(S, k) === 'F' ? 'la laisser' : 'le laisser') : 'Le senior : « Attends un peu avant de faire ça. »')); faits.push('tot'); break; }
      if (ev && repEv === null) {
        const arrete = L.some(c => c.mode === 'stop');
        if (ev.id && p.e[ev.id] && p.e[ev.id].j === j) repEv = 0;
        else if (ev.garde && NE_PAS_ARRETER.test(entier)) { repEv = 1; if (!faits.length) dit.push(ev.garde); }
        else if (ev.garde && arrete && !faits.length) { erre(d.erreurs.find(x => x.id === ev.id)); repEv = 0; }
        else if ((/stop/.test(ev.ok) && arrete) || test(`\\b(${ev.ok.replace('|stop', '')})\\w*`, entier)) { repEv = 1; if (!faits.length) dit.push('D’accord, je fais ça.'); }
      }
      // Un traitement du dossier que rien n'attendait de changer : l'ordre est suivi, sans effet sur l'histoire
      if (!faits.length && repEv === null) d.ttt.forEach((x, i) => {
        const mots = NLP.normalize(x).split(' ').filter(w => w.length > 5 && !/^(masque|minute)$/.test(w)), cl = L.find(c => mots.some(w => c.n.includes(w)) || (/ramipril/.test(mots.join(' ')) && /\b(iec|triatec)\b/.test(c.n)));
        if (cl) { faits.push('ttt'); if (cl.mode === 'stop') { p.arr.push(i); dit.push(`J’arrête : ${x.split(/ \d| \(/)[0]}.`); } else dit.push('C’est noté.'); }
      });
      if (!faits.length && repEv === null && (NEUTRE.test(entier) || NE_PAS_ARRETER.test(entier))) { dit.push('C’est noté.'); faits.push('neutre'); }
    }
    if (repEv !== null) p.q[j] = { ok: repEv, txt: ev.txt };
    const compris = faits.length > 0 || repEv !== null;
    if (compris) p.log.push({ j, t: S.t, txt: String(texte).trim(), rep: [...new Set(dit)] });
    return { dit: compris ? [...new Set(dit)] : ['Je n’ai pas compris l’ordre. Précise le médicament, l’examen ou l’avis que tu veux.'], compris };
  }
  // Actions proposées à l'IA de secours quand la phrase n'a pas été comprise
  const actions = (S, k) => { const d = D(S, k), p = S.p[k], j = S.jour, u = new Map(); for (const o of [...d.ordres, ...d.examens, ...d.erreurs]) if ((o.de || 1) <= j && (!o.si || o.si(p, j)) && !u.has(o.id)) u.set(o.id, { id: o.id, label: o.l, cat: 'ordre médical' }); return [...u.values()]; };

  // ───────── Visite : un cas dérivé du cas complet, avec l'état du jour ─────────
  // Questions simples du quotidien, posées seulement aux patients qui ont une réponse du jour (a.q_…)
  const COURANTES = [['q_repas', 'A mangé ou bu', 'mange;mangez;manger;repas;bu$;boire;boit;boivez'], ['q_vue', 'Vue', 'voyez;voit;vue;vision;lire'], ['q_ouie', 'Audition', 'entendez;entend;audition;sourd'], ['q_marche', 'Marche', 'marchez;marche;marcher;lever;levez;debout'], ['q_mal', 'A mal', 'mal$;douleur$;douloureux'], ['q_ecole', 'École', 'ecole;classe;maitresse']].map(([id, label, kw]) => ({ id, cat: 'interro', label, kw, def: '', own: true }));
  // Un parent répond à la place de l'enfant : réponses banales à la troisième personne, remplacées par celles du cas et du jour
  const parParent = ({ patient: { sex, age, ageLabel } }) => { const Il = sex === 'F' ? 'Elle' : 'Il', il = Il.toLowerCase(), e = sex === 'F' ? 'e' : '', petit = age < 3; return {
    sg_sommeil: `${Il} dort mal ici, avec le bruit et les soins.`, irradiation: petit ? `${Il} pleure, mais je ne sais pas où ${il} a mal.` : `${Il} ne me montre pas d’autre endroit.`, localisation: petit ? `${Il} est trop petit${e} pour montrer où ${il} a mal.` : `${Il} dit que ça va.`, intensite: petit ? `${Il} grimace quand on ${sex === 'F' ? 'la' : 'le'} touche.` : `${Il} montre un visage qui sourit.`,
    sg_fievre: 'Non, pas de fièvre.', sg_toux: `Non, ${il} ne tousse pas.`, sg_dyspnee: `Non, ${il} respire bien.`, sg_malaise: `Non, ${il} n’a pas fait de malaise.`, sg_palpitations: `${Il} ne s’en plaint pas.`, sg_cephalees: petit ? `${Il} ne peut pas me le dire.` : `Non, ${il} n’a pas mal à la tête.`, sg_urinaire: petit ? 'Ses couches sont mouillées.' : `Non, ${il} fait pipi normalement.`, sg_digestif: 'Non, ses selles sont normales.', sg_gorge: `${Il} avale bien.`, sg_aeg: `${Il} est fatigué${e} depuis que c’est commencé.`,
    traitements: `Non, ${il} ne prend rien d’habitude.`, atcd_chir: `Non, ${il} n’a jamais été opéré${e}.`, allergies: 'Non, pas d’allergie connue.', profession: age < 6 ? 'Je travaille, une nounou nous aide.' : `${Il} va à l’école, ${il} aime bien.`, mode_vie: `${Il} vit avec nous à la maison.`, alcool: 'Vous parlez de nous ? Un verre de temps en temps, le week-end.', tabac: 'Non, personne ne fume à la maison.', sg_cognitif: `${Il} nous reconnaît bien.`, sg_ictere: `Non, ${il} n’est pas jaune.`, dernier_repas: `${Il} a pris un peu ce matin.`,
    trauma: `Non, ${il} n’est pas tombé${e}.`, gyneco_grossesse: 'La grossesse s’est bien passée.', vaccins: age < 0.15 || /semaines/.test(ageLabel || '') ? `${Il} est trop petit${e}, les premiers vaccins sont à 2 mois.` : `Oui, ${il} est à jour.`, immobilisation: 'Non.', ped_comportement: `${Il} est un peu plus calme que d’habitude.`, ...(age >= 3 ? { ped_couches: `${Il} n’a plus de couches depuis longtemps.` } : {}),
    ...(age >= 6 ? { q_ecole: `Oui, ${il} est en ${age < 7 ? 'CP' : 'CM1'}, ${il} aime bien.` } : {}),
    q_marche: age < 1 ? `${Il} est trop petit${e} pour marcher !` : age < 3 ? `${Il} marche depuis ses 13 mois.` : `Oui, ${il} se lève.`, q_vue: `${Il} nous suit bien des yeux.`, q_ouie: `Oui, ${il} se tourne quand on parle.`,
  }; };
  const nomCas = ({ patient: q }) => q.age < 15 ? q.name.split(' ')[0] : `${q.sex === 'F' ? 'Mme' : 'M.'} ${q.name.split(' ').slice(-1)[0]}`;
  const ageTxt = c => c.patient.ageLabel || c.patient.age + ' ans';
  function visite(S, k, base) {
    const d = D(S, k), p = S.p[k], x = d.jour(p, S.jour), c = { ...base };
    for (const q of ['speaker', 'course', 'events', 'write', 'icono']) if (q !== 'speaker' || !x.proche) delete c[q];
    const rep = { ...(x.proche && base.patient.age < 15 ? parParent(base) : {}), ...base.answers, ...x.a };
    if (x.proche && base.patient.age < 15) rep.q_mal = rep.localisation;
    const j1 = S.jour === 1 && !Object.keys(p.v).length;
    return Object.assign(c, {
      id: `hopital~${S.service}~${k}~${S.jour}`, chambre: d.base, salle: x.salle || {}, look: { ...base.look, sweat: x.alerte ? 0.5 : 0 }, title: d.motif, short: `Chambre ${d.ch}`,
      context: `Vous êtes interne en ${SERVICES_H[S.service].loc}, ${HOPITAL.jourDe(S.jour)} matin. ${nomCas(base)}, ${ageTxt(base)}, chambre ${d.ch} : ${d.motif.toLowerCase()}.<br><b>L’infirmier·e :</b> « ${x.tr} »`,
      tasks: [x.proche && base.patient.age < 15 ? 'Interrogez son parent et examinez l’enfant.' : x.proche ? 'Interrogez son proche et examinez le patient.' : 'Interrogez et examinez le patient.', 'Dites ce que vous trouvez.', `Expliquez-${x.proche && base.patient.age < 15 ? 'leur' : 'lui'} la suite. Les prescriptions se font ensuite, dans son dossier.`],
      vitals: { ...x.v }, answers: rep, duration: 300, docs: [], media: {}, fx: {}, dx: null, format: 'clinique', sdd: base.sdd || [], domain: undefined, stationType: undefined,
      extraIntents: COURANTES.filter(q => q.id in rep), allowCats: ['com', 'interro', 'exam'], horsTxt: '📋 Ça se fait dans son dossier : tu pourras le demander en sortant de la chambre.',
      grid: parseGrid(x.g, j1 ? [] : ['com_identite', 'com_consentement'], {}, false),
    });
  }
  function finVisite(S, k, res, sec) {
    const p = S.p[k]; p.v[S.jour] = Math.max(p.v[S.jour] || 0, res.score20);
    p.cr = p.cr || {}; p.cr[S.jour] = JSON.parse(JSON.stringify({ ...res, notes: [], unrecognized: [] }));
    return avancer(S, 15 + Math.min(300, sec) / 60 * 5);
  }

  // ───────── Soir et nuit ─────────
  function finJournee(S) {
    for (const [k, p] of Object.entries(S.p)) {
      if (!present(p)) continue; const d = D(S, k);
      for (const x of d.erreurs) if (x.soir && p.e[x.id] && !x.soir(p)) delete p.e[x.id];
      const e = d.jour(p, S.jour).evt; if (e && !p.q[S.jour]) p.q[S.jour] = { ok: 0, txt: e.txt, sans: true };
    }
    S.t = FIN; S.soir = true; return S;
  }
  function nuit(S) {
    for (const [k, p] of Object.entries(S.p)) {
      if (!present(p)) continue;
      if (p.f.sortie && p.f.sortie.j === S.jour) { p.etat = 'sorti'; p.fin = `Sortie ${HOPITAL.jourDe(S.jour)}.`; continue; }
      D(S, k).nuit(p, S.jour);
    }
    if (S.jour >= JOURS) { S.fini = true; return S; }
    S.jour++; S.t = 0; S.soir = false; matin(S); return S;
  }

  // ───────── Bilans ─────────
  // Une ligne par décision attendue. jusque = jour du bilan ; on ne montre pas ce qui peut encore être fait à temps.
  function decisions(S, k, jusque = 9) {
    const p = S.p[k], d = D(S, k);
    return d.ordres.filter(o => (!o.si || o.si(p, Math.min(o.lim, 5)) || p.f[o.id]) && (p.f[o.id] || o.lim <= jusque)).map(o => {
      const f = p.f[o.id], tard = f && f.j > o.lim;
      return { id: o.id, l: o.l, pts: o.pts, got: !f ? 0 : tard ? o.pts / 2 : o.pts, crit: !!o.crit, j: f ? f.j : 0, lim: o.lim, tard, pq: o.pq };
    });
  }
  const erreurs = (S, k) => Object.entries(S.p[k].e).map(([id, e]) => { const x = D(S, k).erreurs.find(y => y.id === id); return { id, j: e.j, l: x.l, pen: x.pen, pq: x.pq }; });
  function notePatient(S, k) {
    const p = S.p[k], l = decisions(S, k), max = l.reduce((a, x) => a + x.pts, 0), got = l.reduce((a, x) => a + x.got, 0), pen = erreurs(S, k).reduce((a, x) => a + x.pen, 0);
    const n = Math.max(0, 20 * (got - pen) / max);
    return Math.min(n, p.etat === 'mort' ? 3 : p.etat === 'rea' ? 9 : 20);
  }
  // Jours où le patient était présent au matin (donc à voir)
  const joursDus = p => { const der = p.etat === 'la' ? p.auj : p.auj, l = []; for (let j = 1; j <= der; j++) l.push(j); return l; };
  const moy = l => l.length ? l.reduce((a, b) => a + b, 0) / l.length : 20;
  function score(S) {
    const ks = Object.keys(S.p), r = x => Math.round(x * 10) / 10;
    const decision = moy(ks.map(k => notePatient(S, k))), visites = moy(ks.flatMap(k => joursDus(S.p[k]).map(j => S.p[k].v[j] || 0))), appels = 20 * moy(ks.flatMap(k => Object.values(S.p[k].q).map(q => q.ok)).concat(ks.some(k => Object.keys(S.p[k].q).length) ? [] : [1]));
    return { decision: r(decision), visites: r(visites), appels: r(appels), total: r(decision * 0.65 + visites * 0.25 + appels * 0.1) };
  }
  const heure = t => { const m = OUVERTURE + Math.round(t); return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
  const sexe = (S, k) => byIdSafe(D(S, k).base).patient.sex;
  return { OUVERTURE, FIN, JOURS, MODES, SERVICES: SERVICES_H, D, idScore, estStage, xp, nouveau, relie, revenir, avancer, appel, pretes, nonLus, ordre, actions, clauses, visite, finVisite, finJournee, nuit, decisions, erreurs, notePatient, score, heure, present, sexe };
})();

// ───────── Écrans ─────────
let stage = null; // semaine en cours, relue au démarrage
let autresStages = {}; // semaines en pause dans les autres services { service: semaine }
const sauveStage = () => { try { store.set('hopital', stage); } catch { toast('Mémoire du navigateur pleine : la semaine n’a pas pu être enregistrée.'); } };
function chargeStage() {
  const lis = S => { const svc = S && Hopital.SERVICES[S.service]; return svc && S.p && Object.keys(svc.patients).every(k => S.p[k] && byIdSafe(svc.patients[k].base)) ? Hopital.relie(S) : null; };
  stage = lis(store.get('hopital', null)); autresStages = {};
  for (const [s, x] of Object.entries(store.get('hopitalAutres', null) || {})) { const S = lis(x); if (S && S.service === s && !(stage && stage.service === s)) autresStages[s] = S; }
}
const casH = k => byIdSafe(Hopital.D(stage, k).base);
const nomH = k => esc(shortName(casH(k)));
const majus = s => s.charAt(0).toUpperCase() + s.slice(1);
const phrasesH = nv => nv.map(x => x.appel ? `📟 ${nomH(x.k)} : « ${esc(x.appel)} »` : `🧪 ${nomH(x.k)} : ${esc(x.res)}, résultat arrivé.`);
const ETATS_H = { sorti: ['🏠', 'Sorti·e'], rea: ['🚨', 'En réanimation'], mort: ['🕯️', 'Décédé·e'] };
const etatH = k => { const p = stage.p[k], F = Hopital.sexe(stage, k) === 'F'; return { sorti: F ? 'Rentrée chez elle' : 'Rentré chez lui', rea: 'En réanimation', mort: F ? 'Décédée' : 'Décédé' }[p.etat]; };

function renderHopital() {
  stopStation();
  if (stage) return stage.fini ? renderFinStage() : stage.soir ? renderSoir() : renderService();
  renderChoixService();
}
// Met la semaine en cours en pause et ouvre celle d'un autre service (mode : pour en commencer une nouvelle)
function vaService(svc, mode) {
  if (stage && stage.service !== svc) autresStages[stage.service] = stage;
  if (mode) { stage = Hopital.nouveau(svc, mode); stage.jours0 = joursJoues(); } else if (!stage || stage.service !== svc) stage = autresStages[svc];
  delete autresStages[svc]; pose3d = {}; store.set('hopitalAutres', autresStages); sauveStage(); renderHopital();
}
const semaineDe = svc => (stage && stage.service === svc ? stage : autresStages[svc] || null);
// Étages de l'hôpital, avec les services ouverts
const ETAGES = [['6', 'Maternité', 'mat'], ['5', 'Pédiatrie', 'pedia'], ['4', 'Cardiologie', 'cardio'], ['3', 'Médecine interne', 'interne'], ['2', 'Pneumologie', 'pneumo'], ['1', 'Neurologie', 'neuro'], ['0', 'Hall, urgences', 'hall'], ['-1', 'Bloc, imagerie, ateliers', 'bloc']];
function renderChoixService(svc = 'interne') {
  stopStation();
  const best = m => { const p = progress[`hopital~${svc}~${m}`]; return p ? `Meilleure semaine : ${p.best.toFixed(1).replace('.', ',')}/20` : 'Pas encore faite'; };
  let mode = 'entrainement';
  $app.innerHTML = `<div class="debrief garde hv"><button class="btn ghost" id="home">← Retour à l'hôpital</button>
    <section class="h-hero"><h2>Ta semaine d’interne</h2><p>Du lundi au vendredi, tu suis six patients. Ce que tu fais ou oublies un jour change les jours suivants.</p></section>
    <h3>Le service</h3>
    <div class="h-services">${Object.entries(Hopital.SERVICES).map(([s, x]) => { const w = semaineDe(s); return `<button class="card h-serv" data-svc="${s}"><span>${x.ic}</span><b>${x.nom}</b><small>${w ? (w.fini ? 'Bilan à lire' : `En cours : ${HOPITAL.jourDe(w.jour)}`) : `${Object.keys(x.patients).length} patients`}</small></button>`; }).join('')}</div>
    <div id="h-diff"><h3>La difficulté</h3>
    <div class="g-choix">${[['entrainement', '🎓', 'Entraînement', 'Chaque soir, on te dit ce que tu as oublié. Tu peux revenir au matin d’un jour déjà joué.'], ['reel', '🏥', 'Réel', 'Aucun retour en arrière. Les oublis ne te sont dits qu’à la fin. Un patient peut mourir, sauf en pédiatrie.']].map(([m, i, n, t]) => `<button class="card g-type" data-mode="${m}"><span>${i}</span><b>${n}</b><span class="h-desc">${t}</span><small data-best="${m}"></small></button>`).join('')}</div></div>
    <button class="btn primary big h-go" id="h-go"></button>
    <p class="small muted">Tu peux t’arrêter quand tu veux, tout est enregistré sur cet appareil. Chaque service garde sa propre semaine. Une journée prend environ 20 à 30 minutes.</p>
    <p class="small muted">Patients écrits par une IA à partir des recommandations, et simplifiés : dans la vraie vie, un oubli augmente un risque, il ne provoque pas toujours une complication. Vérifie avec tes cours.</p></div>`;
  const ui = () => { $app.querySelectorAll('[data-mode]').forEach(b => { const on = b.dataset.mode === mode; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); $app.querySelectorAll('[data-svc]').forEach(b => { const on = b.dataset.svc === svc; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); $app.querySelectorAll('[data-best]').forEach(b => { b.textContent = best(b.dataset.best); }); const w = semaineDe(svc); document.getElementById('h-diff').hidden = !!w; document.getElementById('h-go').textContent = w ? (w.fini ? 'Voir le bilan' : `Reprendre ${HOPITAL.jourDe(w.jour)} (mode ${Hopital.MODES[w.mode].nom})`) : 'Commencer lundi matin'; };
  $app.querySelectorAll('[data-svc]').forEach(b => b.onclick = () => { svc = b.dataset.svc; ui(); });
  $app.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { mode = b.dataset.mode; ui(); }); ui();
  document.getElementById('home').onclick = () => renderHome();
  document.getElementById('h-go').onclick = () => vaService(svc, semaineDe(svc) ? null : mode);
  window.scrollTo(0, 0);
}

function litSvg(k) {
  const c = casH(k), p = stage.p[k];
  return `<svg viewBox="0 0 200 120" aria-hidden="true"><rect width="200" height="120" fill="#e4efec"/><rect y="92" width="200" height="28" fill="#cfc7b6"/><rect x="14" y="12" width="46" height="36" rx="3" fill="#a9d0e4" stroke="#fff" stroke-width="4"/><path d="M37 12v36" stroke="#fff" stroke-width="3"/><rect x="160" y="22" width="28" height="22" rx="3" fill="#16282c"/><path d="M163 34h6l3-7 4 12 3-5h6" stroke="#4fd6a8" stroke-width="2" fill="none"/>${Hopital.present(p) ? `<g transform="translate(0 -108)">${silhouette(c, 104, true, false)}</g>` : '<rect x="50" y="68" width="110" height="9" rx="4" fill="#f4f6f5"/><path d="M60 77v19M150 77v19" stroke="#9fb0b5" stroke-width="4"/>'}</svg>`;
}
const barreH = retour => `<div class="g-haut"><button class="btn ghost" id="h-ret">${retour}</button><b class="g-heure">${majus(HOPITAL.jourDe(stage.jour))} ${Hopital.heure(stage.t)}</b><span class="h-mode">${Hopital.MODES[stage.mode].ic} <span>${Hopital.MODES[stage.mode].nom}</span></span></div>`;

function renderPlan(infos = []) {
  stopStation(); const S = stage, ks = Object.keys(S.p), tard = S.t >= Hopital.FIN;
  const chambre = k => {
    const p = S.p[k], d = Hopital.D(S, k), la = Hopital.present(p), ap = la && Hopital.appel(S, k), n = la ? Hopital.nonLus(S, k).length : 0;
    const st = !la ? etatH(k) : ap ? 'Appel' : p.v[S.jour] != null ? 'Vu ce matin'.replace('Vu', Hopital.sexe(S, k) === 'F' ? 'Vue' : 'Vu').replace('ce matin', 'aujourd’hui') : 'À voir';
    return `<button class="h-ch ${la ? '' : 'vide'} ${ap ? 'appel' : ''} ${la && p.v[S.jour] != null ? 'vu' : ''}" data-k="${k}">${litSvg(k)}<span class="h-num">${d.ch}</span><b>${nomH(k)}</b><span class="h-st">${st}${n ? ` · ${n} résultat${n > 1 ? 's' : ''}` : ''}</span></button>`;
  };
  const arr = ks.filter(k => Hopital.present(S.p[k])), nTot = arr.reduce((a, k) => a + Hopital.nonLus(S, k).length, 0);
  $app.innerHTML = `<div class="debrief garde hv h-large">${barreH('← Faire une pause')}
    ${infos.length ? `<div class="g-infos" role="status">${infos.map(i => `<p>${i}</p>`).join('')}</div>` : ''}
    ${peut3d() ? '<button class="btn h-vers3d" id="h-3d">🚶 Se balader dans l’hôpital en 3D</button>' : ''}
    <div class="h-plan"><div class="h-rang">${ks.slice(0, 3).map(chambre).join('')}</div>
      <div class="h-couloir"><span>${Hopital.SERVICES[S.service].nom}</span></div>
      <div class="h-rang">${ks.slice(3).map(chambre).join('')}</div>
      <div class="h-salles"><button data-salle="trans"><span>🗣️</span><b>Transmissions</b><small>L’infirmier·e du matin</small></button><button data-salle="bureau"><span>🧪</span><b>Bureau</b><small>${nTot ? `${nTot} résultat${nTot > 1 ? 's' : ''} à lire` : 'Résultats'}</small></button><button data-salle="attendre" ${tard ? 'disabled' : ''}><span>☕</span><b>Attendre 1 h</b><small>Le temps des résultats</small></button><button data-salle="fin" class="fin"><span>🌙</span><b>Finir la journée</b><small>${tard ? 'Il est 18 h 30' : 'Transmissions du soir'}</small></button></div></div>
    <p class="small muted h-bas">${tard ? 'La journée est finie : tu peux encore écrire dans les dossiers, puis passer aux transmissions du soir.' : 'Touche une chambre pour ouvrir le dossier, voir le patient et prescrire.'} <button class="lien" id="h-autre">Changer de service</button> · <button class="lien" id="h-stop">Abandonner cette semaine</button></p></div>`;
  document.getElementById('h-ret').onclick = () => renderHome();
  document.getElementById('h-autre').onclick = () => renderChoixService(S.service);
  document.getElementById('h-stop').onclick = () => confirmModal('Abandonner cette semaine ? Elle sera effacée et ne sera pas notée.', 'Abandonner', () => { stage = null; sauveStage(); renderHopital(); });
  $app.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { if (peut3d()) pose3d = window.Hopital3D.placeLit(ks.indexOf(b.dataset.k)); renderDossier(b.dataset.k); });
  $app.querySelectorAll('[data-salle]').forEach(b => b.onclick = () => {
    const s = b.dataset.salle;
    if (s === 'trans') return openTransmissions(); if (s === 'bureau') return openResultats();
    if (s === 'attendre') { const nv = Hopital.avancer(S, 60); sauveStage(); return renderPlan(nv.length ? phrasesH(nv) : ['Une heure passe. Rien de nouveau.']); }
    finirJournee();
  });
  const b3 = document.getElementById('h-3d'); if (b3) b3.onclick = () => { vue3d(true); renderService(); };
  window.scrollTo(0, 0);
}
function finirJournee() {
  const S = stage, non = Object.keys(S.p).filter(k => Hopital.present(S.p[k]) && S.p[k].v[S.jour] == null);
  confirmModal(non.length ? `Finir la journée ? Tu n’es pas passé·e voir ${non.map(nomH).join(', ')}.` : 'Finir la journée et passer aux transmissions du soir ?', 'Finir la journée', () => { Hopital.finJournee(S); sauveStage(); pose3d = {}; renderSoir(); });
}

// ───────── L'hôpital en 3D : même semaine, vue à la première personne (js/hopital3d.js) ─────────
let h3d = null, pose3d = {}; // pose3d : où se trouve l'étudiant, gardé quand il ouvre un dossier
const peut3d = () => !!(window.Hopital3D && window.Hopital3D.supported());
const vue3d = v => { if (v !== undefined) store.set('hopital3d', v); return store.get('hopital3d', true); };
const etatChambre = k => { const S = stage, p = S.p[k], F = Hopital.sexe(S, k) === 'F'; return !Hopital.present(p) ? etatH(k) : Hopital.appel(S, k) ? 'Appel' : p.v[S.jour] != null ? (F ? 'Vue aujourd’hui' : 'Vu aujourd’hui') : 'À voir'; };
// Ce que le scope de la chambre fait entendre : le pouls, et une alarme si une mesure est grave
const scopeDe = (v, s = {}) => ({ fc: v.fc, spo2: v.spo2, alarme: v.spo2 < 90 || v.fc >= (s.fc || 115) || v.fc <= (s.fcb || 50) || v.pas <= (s.pas || 92) || v.fr >= (s.fr || 28) }); // s : seuils par âge, en pédiatrie
const muets3d = new Set(); let sons3d = null, muetsJour = 0;
function gens3d() {
  if (muetsJour !== stage.jour) { muetsJour = stage.jour; muets3d.clear(); } // un scope coupé hier resonne aujourd'hui
  const S = stage;
  return Object.keys(S.p).map(k => { const c = casH(k), la = Hopital.present(S.p[k]), a = c.patient.age, F = c.patient.sex === 'F';
    return { k, age: a, ch: Hopital.D(S, k).ch, nom: shortName(c), la, ferme: S.t >= Hopital.FIN, appel: !!(la && Hopital.appel(S, k)), etat: etatChambre(k), femme: F, peau: (c.look || {}).skin || '#e8b897', cheveux: (c.look || {}).hair || (a > 65 ? '#d9d9d6' : '#5b3b26'), tenue: F ? '#cfe3f3' : '#dcebe4', isole: !!(la && (S.service === 'neuro' ? (S.p[k].f.deglut || {}).j === S.jour : S.p[k].f.isol)), ...(la ? scopeDe(Hopital.D(S, k).jour(S.p[k], S.jour).v, Hopital.D(S, k).seuils) : {}) }; });
}
function renderService(infos = []) {
  if (!vue3d()) return renderPlan(infos);
  if (!window.Hopital3D && document.readyState !== 'complete') { addEventListener('load', () => { if (stage && !current && !document.querySelector('.debrief, .h3d')) renderService(infos); }, { once: true }); $app.innerHTML = ''; return; }
  if (!peut3d()) return renderPlan(infos);
  stopStation(); const S = stage; if (h3d) { h3d.dispose(); h3d = null; }
  const tactile = matchMedia('(pointer: coarse)').matches;
  $app.innerHTML = `<div class="h3d"><div class="h3d-vue" id="h3d-vue"></div>
    <div class="h3d-haut"><button class="btn" id="h-ret" aria-label="Faire une pause">← Pause</button><b class="g-heure" id="h3d-heure"></b><span class="h3d-dr"><button class="btn" id="h-son"></button><button class="btn" id="h-plan">🗺️ Plan</button></span></div>
    <div class="h3d-infos" id="h3d-infos" role="status" hidden></div>
    <div class="h3d-aide">${tactile ? 'Pouce gauche : marcher. Pouce droit : regarder.' : 'Flèches ou ZQSD : marcher. Glisser : regarder. Maj : courir. <button class="lien" id="h3d-viser">Regarder sans cliquer</button>'}</div></div>`;
  const heure = () => { document.getElementById('h3d-heure').textContent = `${majus(HOPITAL.jourDe(S.jour))} ${Hopital.heure(S.t)}`; };
  const dire = l => { const $i = document.getElementById('h3d-infos'), $a = document.querySelector('.h3d-aide'); if (!$i || !l.length) return; if ($a) $a.classList.add('attend'); $i.innerHTML = `${l.map(i => `<p>${i}</p>`).join('')}<button class="btn" id="h3d-ok">Fermer</button>`; $i.hidden = false; document.getElementById('h3d-ok').onclick = () => { $i.hidden = true; if ($a) $a.classList.remove('attend'); }; };
  h3d = window.Hopital3D.mount(document.getElementById('h3d-vue'), { patients: gens3d(), service: { ...Hopital.SERVICES[S.service], id: S.service, etages: ETAGES, equipe: Collegues.equipe(S) }, pose: pose3d, muets: muets3d, sons: (sons3d = Sons3D.creer(store.get('hopital3dSons', settings.sfx))), pause: () => !$modal.hidden || !!document.querySelector('.h3d-parle'), on: {
    parler: ouvreDiscussion, telephone: ouvreTelephone, ordinateur: ouvreOrdinateur, chariot: ouvreChariot,
    lit: k => (S.t >= Hopital.FIN || !Hopital.present(S.p[k]) ? renderDossier(k) : visiter(k)), dossier: k => renderDossier(k),
    transmissions: openTransmissions, nResultats: () => Object.keys(S.p).reduce((a, k) => a + (Hopital.present(S.p[k]) ? Hopital.nonLus(S, k).length : 0), 0),
    cafe() { if (S.t >= Hopital.FIN) return dire(['Il est tard. Rentre chez toi : la sortie est dans le hall.']); const nv = Hopital.avancer(S, 60); sauveStage(); heure(); h3d.maj(gens3d()); dire(nv.length ? phrasesH(nv) : ['Une heure passe. Rien de nouveau.']); },
    urgences: () => confirmModal(`${garde ? 'Reprendre ta garde' : 'Prendre une garde'} aux urgences ? Ta semaine est enregistrée, tu la retrouveras où tu en es.`, 'Aller aux urgences', renderGarde),
    sortie: finirJournee, ascenseur: choixEtage, lance() { const a = document.querySelector('.h3d-aide'); if (a && tactile) a.hidden = true; },
    lent() { dire(['L’image est lente sur cet appareil. Le bouton « Plan » permet de jouer sans la 3D.']); },
  } });
  if (!h3d) return renderPlan(infos);
  heure(); dire(infos);
  document.getElementById('h-ret').onclick = () => renderHome();
  document.getElementById('h-plan').onclick = () => { vue3d(false); renderPlan(); };
  const $s = document.getElementById('h-son'), sonUi = () => { const a = sons3d.actif(); $s.textContent = a ? '🔊' : '🔇'; $s.title = a ? 'Couper les sons' : 'Remettre les sons'; $s.setAttribute('aria-label', $s.title); }; sonUi(); $s.onclick = () => { const a = !sons3d.actif(); store.set('hopital3dSons', a); sons3d.actif(a); sonUi(); $s.blur(); };
  const $v = document.getElementById('h3d-viser'); if ($v) $v.onclick = () => { $v.blur(); h3d.viser(); };
  window.scrollTo(0, 0);
}
// ───────── Discussion avec un collègue, ou au téléphone (réponses : js/collegues.js) ─────────
let memoCol = {}; // { jour, qui: { memo, log } } : la conversation reprend où elle en était dans la journée
function memoDe(qui) { const cle = `${stage.jour}:${stage.mode}`; if (memoCol.S !== stage || memoCol.cle !== cle) memoCol = { S: stage, cle, qui: {} }; return memoCol.qui[qui] = memoCol.qui[qui] || { memo: {}, log: [] }; }
function majVue(nv = []) {
  const $h = document.getElementById('h3d-heure'); if ($h) $h.textContent = `${majus(HOPITAL.jourDe(stage.jour))} ${Hopital.heure(stage.t)}`;
  if (h3d) h3d.maj(gens3d()); return nv;
}
function ouvreDiscussion(qui) {
  const S = stage, tel = Collegues.TEL[qui], Q = tel ? { nom: tel.nom, role: 'Au téléphone', ic: '☎️', voix: 'f', accueil: tel.dit, ex: 'Présente-toi, puis dis pour qui et pourquoi.' } : Collegues.equipe(S)[qui], M = memoDe(qui), $h = document.querySelector('.h3d'); if (!$h) return;
  document.querySelector('.h3d-parle')?.remove();
  const $p = document.createElement('section'); $p.className = 'h3d-parle'; $p.setAttribute('aria-label', `Discussion : ${Q.nom}`);
  $p.innerHTML = `<header><div><b>${Q.ic} ${esc(Q.nom)}</b><small>${esc(Q.role)}</small></div><button class="btn" id="p-fin">${tel ? 'Raccrocher' : 'Partir'}</button></header><div class="p-log" aria-live="polite"></div>
    <form class="p-form"><button type="button" class="btn" id="p-mic" title="Parler" aria-label="Parler" ${Voice.canListen() ? '' : 'disabled'}>🎤</button><input id="p-txt" autocomplete="off" aria-label="Ta phrase" placeholder="${esc(Q.ex)}" enterkeyhint="send"><button class="btn primary" type="submit">Dire</button></form>`;
  $h.append($p); $h.classList.add('discute');
  const $l = $p.querySelector('.p-log'), $t = $p.querySelector('#p-txt'), $m = $p.querySelector('#p-mic'), la = () => $p.isConnected && stage === S;
  const bulle = (moi, txt) => { const d = document.createElement('p'); d.className = moi ? 'moi' : ''; d.textContent = txt; $l.append(d); $l.scrollTop = $l.scrollHeight; };
  const repond = l => { l.forEach(x => { M.log.push([0, x]); bulle(0, x); }); const t = l.join(' '); if (h3d) h3d.bouge(Math.min(9000, 600 + t.length * 55)); if (settings.tts) { Voice.hush(); Voice.speak(t, Q.voix); } };
  const ferme = () => { Voice.stop(); Voice.hush(); $p.remove(); $h.classList.remove('discute'); if (h3d) h3d.parle(null); if (tel) delete memoCol.qui[qui]; };
  if (h3d && !tel) h3d.parle(qui); if (tel && sons3d) sons3d.joue('tonalite', { v: 0.8 });
  M.log.forEach(([m, x]) => bulle(m, x)); if (!M.log.length) repond([(!tel && (qui === 'accueil' || S.service === 'interne') && salutPerso(qui)) || Q.accueil]);
  $p.querySelector('#p-fin').onclick = ferme; $p.onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') ferme(); };
  $m.onclick = () => { if (Voice.isListening()) return Voice.stop(); Voice.hush(); $m.classList.add('on'); Voice.listen({ onInterim: x => { $t.value = x; }, onFinal: x => { $t.value = x; if (la() && settings.autoSend) $p.querySelector('form').requestSubmit(); }, onEnd: () => $m.classList.remove('on'), onError: e => { $m.classList.remove('on'); if (e !== 'aborted' && la()) bulle(0, e === 'not-allowed' ? '🎤 Le micro est refusé : autorise-le pour ce site, ou écris.' : '🎤 Je n’ai rien entendu. Réessaie, ou écris.'); } }); };
  $p.querySelector('form').onsubmit = async e => {
    e.preventDefault(); const txt = $t.value.trim(); if (!txt || $p.dataset.occupe) return; $t.value = ''; M.log.push([1, txt]); bulle(1, txt);
    if (S.t >= Hopital.FIN && !/^(infirmier|accueil)$/.test(qui)) return repond(['La journée est finie. On en reparle demain matin.']);
    let r = Collegues.repond(S, qui, txt, M.memo);
    if (r.rate && settings.ai && Cloud.enabled && Cloud.loggedIn && navigator.onLine) { // phrase non comprise : IA de secours, comme dans le dossier
      $p.dataset.occupe = 1; const c = casH(r.k), i = await Cloud.understand(r.rate, Hopital.actions(S, r.k), `ordre médical dit à l’infirmier pour un patient de ${c.patient.ageLabel || c.patient.age + ' ans'} : ${Hopital.D(S, r.k).motif}`).catch(() => null); delete $p.dataset.occupe;
      if (!la()) return; if (i && i.id && i.confiance >= 0.8) { const z = Collegues.donne(S, r.k, r.rate, i.id); if (z.ordre) r = z; }
    }
    const nv = r.min ? Hopital.avancer(S, r.min) : []; sauveStage(); majVue(); repond(r.dit); if (nv.length) phrasesH(nv).forEach(x => { const d = document.createElement('p'); d.className = 'info'; d.innerHTML = x; $l.append(d); $l.scrollTop = $l.scrollHeight; });
    if (r.act === 'transmissions') { ferme(); return openTransmissions(); }
    if (r.fin) setTimeout(() => { if (la()) ferme(); }, 1200); else if (!matchMedia('(pointer: coarse)').matches) $t.focus();
  };
  if (!matchMedia('(pointer: coarse)').matches) setTimeout(() => $t.focus(), 60); // après la touche E, pour ne pas l'écrire dans le champ
}
function ouvreTelephone() {
  openModal(`<h3>☎️ Qui appelles-tu ?</h3><div class="h3d-etages">${Object.entries(Collegues.numeros(stage)).map(([id, t]) => `<button class="btn" data-tel="${id}">${esc(t.nom)}</button>`).join('')}</div><p class="small muted">Prépare ton appel : qui tu es, quel patient, ce qui se passe, ce que tu attends.</p><div class="row"><button class="btn" id="m-close">Reposer le combiné</button></div>`);
  document.getElementById('m-close').onclick = closeModal;
  document.querySelectorAll('[data-tel]').forEach(b => b.onclick = () => { closeModal(); ouvreDiscussion(b.dataset.tel); });
}
function ouvreOrdinateur() {
  const S = stage;
  openModal(`<h3>💻 Ordinateur</h3><button class="btn primary" id="o-res">🧪 Résultats</button><p><b>Dossiers et prescriptions</b></p><div class="h3d-etages">${gens3d().map(g => `<button class="btn" data-dos="${g.k}"><b>${g.ch}</b> ${esc(g.nom)} <small>${esc(g.etat)}${g.la && Hopital.nonLus(S, g.k).length ? ' · nouveau résultat' : ''}</small></button>`).join('')}</div><div class="row"><button class="btn" id="m-close">Fermer</button></div>`);
  document.getElementById('m-close').onclick = closeModal; document.getElementById('o-res').onclick = openResultats;
  document.querySelectorAll('[data-dos]').forEach(b => b.onclick = () => { closeModal(); renderDossier(b.dataset.dos); });
}
const gestesPrets = (S, k) => { const p = S.p[k]; return Hopital.present(p) ? Hopital.D(S, k).ordres.filter(o => o.geste && p.f[o.id] && p.f[o.id].j === S.jour && !(p.g || {})[o.id] && STATION_BY_ID[o.geste]) : []; };
function ouvreChariot() {
  const S = stage, l = S.t >= Hopital.FIN ? [] : Object.keys(S.p).flatMap(k => gestesPrets(S, k).map(o => ({ k, o })));
  openModal(`<h3>🧤 Chariot de soins</h3>${l.length ? `<p>Pour quel geste prépares-tu le matériel ?</p><div class="h3d-etages">${l.map(({ k, o }, i) => `<button class="btn" data-g="${i}">${esc(o.l)} <small>${nomH(k)}, chambre ${Hopital.D(S, k).ch}</small></button>`).join('')}</div>` : '<p>Aucun geste à faire pour l’instant. Prescris-le d’abord, dans le dossier ou auprès de ${Collegues.equipe(S).infirmier.nom} : il apparaîtra ici le jour même.</p>'}<div class="row"><button class="btn" id="m-close">Fermer</button></div>`);
  document.getElementById('m-close').onclick = closeModal;
  document.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { closeModal(); const { k, o } = l[+b.dataset.g]; gesteH(k, o.id); });
}
function choixEtage(ici) {
  const E = ETAGES.map(([n, t, id]) => [n, t, id === stage.service ? 'etage' : id]);
  openModal(`<h3>Ascenseur</h3><div class="h3d-etages">${E.map(([n, t, id]) => `<button class="btn ${id === 'etage' ? 'primary' : ''}" ${!id || id === ici ? 'disabled' : id === 'etage' || id === 'hall' ? `data-etage="${id}"` : `data-svc="${id}"`}><b>${n}</b> ${t}${id ? (id === ici ? ' <small>tu es ici</small>' : id === 'etage' || id === 'hall' ? '' : ` <small>${id === 'mat' ? (maternite ? 'garde en cours' : 'une garde') : id === 'bloc' ? (bloc || imagerie ? 'partie en cours' : 'sous-sol') : semaineDe(id) ? 'semaine en pause' : 'autre semaine'}</small>`) : ' <small>bientôt</small>'}</button>`).join('')}</div><div class="row"><button class="btn" id="m-close">Fermer</button></div>`);
  document.getElementById('m-close').onclick = closeModal;
  document.querySelectorAll('[data-etage]').forEach(b => b.onclick = () => { closeModal(); if (h3d) h3d.aller(b.dataset.etage); });
  document.querySelectorAll('.h3d-etages [data-svc]').forEach(b => b.onclick = () => { closeModal(); const s = b.dataset.svc; if (s === 'bloc') return choixSousSol(); if (s === 'mat') return renderMaterniteAccueil(); if (semaineDe(s)) return vaService(s); renderChoixService(s); });
}
function openTransmissions() {
  const S = stage;
  openModal(`<h3>🗣️ Transmissions du ${HOPITAL.jourDe(S.jour)}</h3><div class="h-trans">${Object.keys(S.p).map(k => { const p = S.p[k], d = Hopital.D(S, k); return `<p><b>${d.ch}. ${nomH(k)}</b> ${Hopital.present(p) ? '« ' + esc(d.jour(p, S.jour).tr) + ' »' : esc(p.fin)}</p>`; }).join('')}</div><div class="row"><button class="btn primary" id="m-close">Fermer</button></div>`);
  document.getElementById('m-close').onclick = closeModal;
}
function openResultats() {
  const S = stage, l = Object.keys(S.p).flatMap(k => Hopital.pretes(S, k).map(r => ({ k, r }))).sort((a, b) => b.r.at - a.r.at);
  openModal(`<h3>🧪 Résultats</h3><div class="h-trans">${l.length ? l.slice(0, 20).map(({ k, r }) => `<p>${r.vu ? '' : '<span class="h-nv">Nouveau</span> '}<b>${nomH(k)}</b>, ${esc(r.l)} (${HOPITAL.jourDe(r.j)}) : ${esc(r.txt)}</p>`).join('') : '<p class="muted">Rien pour l’instant. Demande des examens dans les dossiers.</p>'}</div><div class="row"><button class="btn primary" id="m-close">Fermer</button></div>`);
  l.forEach(x => { x.r.vu = true; }); sauveStage();
  document.getElementById('m-close').onclick = () => { closeModal(); if (!current && document.querySelector('.h-plan')) renderPlan(); else if (h3d) h3d.maj(gens3d()); };
}

function renderDossier(k, infos = []) {
  stopStation(); const S = stage, p = S.p[k], d = Hopital.D(S, k), c = casH(k), la = Hopital.present(p), x = la ? d.jour(p, S.jour) : null, ap = la && Hopital.appel(S, k), vu = p.v[S.jour] != null;
  const res = Hopital.pretes(S, k).slice().reverse(), att = p.res.filter(r => !Hopital.pretes(S, k).includes(r));
  const gestes = gestesPrets(S, k);
  $app.innerHTML = `<div class="debrief garde hv h-large">${barreH('← Retour dans le service')}
    <div class="h-tete"><span class="h-num">${d.ch}</span><div><h2>${nomH(k)}, ${esc(ageDe(c))}</h2><p class="muted">${esc(d.motif)}</p></div></div>
    ${ap ? `<div class="h-appel" role="status">📟 <b>L’infirmier·e t’appelle :</b> « ${esc(ap.txt)} » Réponds-lui ci-dessous.</div>` : ''}
    ${infos.length ? `<div class="g-infos" role="status">${infos.map(i => `<p>${i}</p>`).join('')}</div>` : ''}
    ${!la ? `<div class="card"><h3>${etatH(k)}</h3><p>${esc(p.fin)}</p></div>` : `<div class="h-cols"><div>
      <div class="card"><h3>Ce matin</h3><p>« ${esc(x.tr)} »</p>${constantesHtml(x.v)}
        <button class="btn primary big" id="h-voir" ${S.t >= Hopital.FIN ? 'disabled' : ''}>${vu ? '🚪 Retourner dans la chambre' : '🚪 Entrer dans la chambre'}</button>${vu ? '<p class="small muted">Visite faite. Y retourner prend du temps ; la meilleure visite compte.</p>' : ''}
        ${gestes.map(o => `<button class="btn" data-geste="${o.id}">🧤 Faire le geste toi-même : ${esc(o.l.toLowerCase())}</button>`).join('')}</div></div>
      <div><div class="card h-ordres"><h3>${ap ? 'Ta réponse, tes prescriptions' : 'Tes prescriptions'}</h3>
        <form id="h-form"><label for="h-txt" class="small muted">Écris comme à l’infirmier·e : traitements, arrêts, examens, avis, sortie.</label><textarea id="h-txt" rows="3" placeholder="Ex. : je demande un ECG, j’arrête la perfusion…" enterkeyhint="send"></textarea><button class="btn primary" type="submit">Envoyer</button></form>
        <div class="h-log" aria-live="polite">${p.log.slice().reverse().map(l => `<div class="${l.j === S.jour ? '' : 'vieux'}"><small>${majus(HOPITAL.jourDe(l.j))} ${Hopital.heure(l.t)}</small><p>${esc(l.txt)}</p>${l.rep.map(r => `<p class="h-rep">👩‍⚕️ ${esc(r)}</p>`).join('')}</div>`).join('')}</div></div></div></div>`}
    ${res.length || att.length ? `<div class="card"><h3>Résultats</h3><div class="h-trans">${att.map(r => `<p class="muted">⏳ ${esc(r.l)} : en attente</p>`).join('')}${res.map(r => `<p>${r.vu ? '' : '<span class="h-nv">Nouveau</span> '}<b>${esc(r.l)}</b> (${HOPITAL.jourDe(r.j)}) : ${esc(r.txt)}</p>`).join('')}</div></div>` : ''}
    <div class="card"><h3>Dossier</h3>${d.dossier.map(t => `<p>${esc(t)}</p>`).join('')}<p><b>Traitement à l’arrivée dans le service</b></p><ul class="h-ttt">${d.ttt.map((t, i) => `<li class="${p.arr.includes(i) ? 'arr' : ''}">${esc(t)}${p.arr.includes(i) ? ' <small>modifié ou arrêté</small>' : ''}</li>`).join('')}</ul></div></div>`;
  if (res.some(r => !r.vu)) { res.forEach(r => { r.vu = true; }); sauveStage(); }
  document.getElementById('h-ret').onclick = () => renderService();
  if (la) {
    document.getElementById('h-voir').onclick = () => visiter(k);
    $app.querySelectorAll('[data-geste]').forEach(b => b.onclick = () => gesteH(k, b.dataset.geste));
    const $t = document.getElementById('h-txt'), $f = document.getElementById('h-form');
    $t.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $f.requestSubmit(); } };
    $f.onsubmit = async e => {
      e.preventDefault(); const txt = $t.value.trim(); if (!txt) return;
      let r = Hopital.ordre(S, k, txt);
      if (!r.compris && settings.ai && Cloud.enabled && Cloud.loggedIn && navigator.onLine) {
        $f.querySelector('button').disabled = true; const i = await Cloud.understand(txt, Hopital.actions(S, k), `ordre médical écrit dans le dossier de ${c.patient.ageLabel || c.patient.age + ' ans'} : ${d.motif}`).catch(() => null);
        if (stage !== S || !document.getElementById('h-form')) return;
        if (i && i.id && i.confiance >= 0.8) r = Hopital.ordre(S, k, txt, i.id);
      }
      if (!r.compris) { renderDossier(k, r.dit.map(esc)); const n = document.getElementById('h-txt'); n.value = txt; n.focus(); return; }
      const nv = Hopital.avancer(S, 4); sauveStage(); const y = window.scrollY; renderDossier(k, phrasesH(nv)); window.scrollTo(0, y); if (innerWidth > 900) document.getElementById('h-txt').focus();
    };
  }
  window.scrollTo(0, 0);
}
function visiter(k) {
  const S = stage, c = Hopital.visite(S, k, casH(k));
  startStation(c.id, { cas: c, garde: { hopital: true,
    fini(res, sec) { const nv = Hopital.finVisite(S, k, res, sec); sauveStage(); renderDossier(k, [S.mode === 'entrainement' ? `Visite terminée : ${res.score20.toFixed(1).replace('.', ',')}/20. Correction ce soir.` : 'Visite terminée.', ...phrasesH(nv)]); },
    quitter(sec) { const nv = Hopital.avancer(S, 10 + Math.min(300, sec) / 60 * 5); sauveStage(); renderDossier(k, ['Tu es sorti·e avant la fin : la visite n’est pas comptée.', ...phrasesH(nv)]); },
  } });
}
function gesteH(k, id) {
  const S = stage, o = Hopital.D(S, k).ordres.find(x => x.id === id);
  startStation(o.geste, { garde: { fini(res) { (S.p[k].g = S.p[k].g || {})[id] = res.score20; const nv = Hopital.avancer(S, 30); sauveStage(); renderDossier(k, [`Geste terminé : ${res.score20.toFixed(1).replace('.', ',')}/20.`, ...phrasesH(nv)]); }, quitter() { const nv = Hopital.avancer(S, 15); sauveStage(); renderDossier(k, ['Le senior a terminé le geste à ta place.', ...phrasesH(nv)]); } } });
}

const ligneDec = x => `<li>${x.got === x.pts ? '✅' : x.got ? '🟠' : '❌'} <b>${esc(x.l)}</b>${x.j ? `, ${HOPITAL.jourDe(x.j)}${x.tard ? ` (attendu au plus tard ${HOPITAL.jourDe(x.lim)})` : ''}` : ' : pas fait'}<span class="note">${esc(x.pq)}</span></li>`;
function renderSoir() {
  stopStation(); const S = stage, ent = S.mode === 'entrainement', ks = Object.keys(S.p), j = S.jour;
  const bloc = k => {
    const p = S.p[k]; if (!Hopital.present(p)) return '';
    const l = Hopital.decisions(S, k, j).filter(x => x.j === j || (x.lim === j && !x.j)), er = Hopital.erreurs(S, k).filter(x => x.j === j), hs = p.hist.filter(h => h.j === j), q = p.q[j], v = p.v[j];
    return `<article class="card h-soir"><h3>${nomH(k)} <small>${v != null ? (ent ? `Visite ${v.toFixed(1).replace('.', ',')}/20` : 'Visite faite') : 'Pas vu·e aujourd’hui'.replace('vu·e', Hopital.sexe(S, k) === 'F' ? 'vue' : 'vu')}</small></h3>
      ${ent ? `${hs.map(h => `<p class="h-csq">⚠️ ${esc(h.txt)}</p>`).join('')}${l.length || er.length || q ? `<ul class="g-ch h-dec">${l.map(ligneDec).join('')}${er.map(x => `<li>⛔ <b>${esc(x.l)}</b><span class="note">${esc(x.pq)}</span></li>`).join('')}${q ? `<li>${q.ok ? '✅' : '❌'} <b>Appel de l’infirmier·e</b>${q.sans ? ' : sans réponse' : ''}<span class="note">« ${esc(q.txt)} »</span></li>` : ''}</ul>` : '<p class="muted">Rien à décider aujourd’hui.</p>'}${p.cr && p.cr[j] ? `<button class="btn small" data-cr="${k}">Correction de la visite</button>` : ''}` : `<p>${p.log.filter(x => x.j === j).length} ordre(s) donné(s) aujourd’hui.</p>`}</article>`;
  };
  $app.innerHTML = `<div class="debrief garde hv">${barreH('← Faire une pause')}<h2>🌙 Transmissions du soir</h2>
    ${ent ? '' : '<p class="muted">En mode Réel, les oublis ne te sont dits qu’à la fin de la semaine.</p>'}${ks.map(bloc).join('')}
    <div class="actions-row"><button class="btn primary big" id="h-suite">${j >= Hopital.JOURS ? 'Terminer la semaine' : `Passer à ${HOPITAL.jourDe(j + 1)}`}</button>${ent ? '<button class="btn big" id="h-back">↩️ Revenir en arrière</button>' : ''}</div></div>`;
  document.getElementById('h-ret').onclick = () => renderHome();
  document.getElementById('h-suite').onclick = () => {
    const avant = Object.fromEntries(ks.map(k => [k, S.p[k].hist.length])); Hopital.nuit(S); if (S.fini) return cloreStage(); sauveStage();
    // La nuit : l'infirmier·e décrit seulement, à l'étudiant de trouver ce qui se passe (la cause est dite le soir en entraînement, à la fin en mode Réel)
    const ev = ks.flatMap(k => S.p[k].hist.slice(avant[k]).map(h => !Hopital.present(S.p[k]) ? `⚠️ <b>${nomH(k)}</b> : ${esc(h.txt)}` : `⚠️ <b>${nomH(k)}</b> va moins bien ce matin. Lis les transmissions.`));
    renderService([`☀️ ${majus(HOPITAL.jourDe(S.jour))}, 8 h 30. Commence par les transmissions.`, ...ev]);
  };
  if (ent) document.getElementById('h-back').onclick = ouvreRetour;
  $app.querySelectorAll('[data-cr]').forEach(b => b.onclick = () => correctionVisite(b.dataset.cr, j, renderSoir));
  window.scrollTo(0, 0);
}
function ouvreRetour() {
  openModal(`<h3>↩️ Revenir en arrière</h3><p>Tout ce qui a été fait après sera effacé.</p><div class="h-trans">${Object.keys(stage.saves).map(j => `<button class="btn" data-j="${j}">${majus(HOPITAL.jourDe(+j))} matin</button>`).join(' ')}</div><div class="row"><button class="btn" id="m-close">Annuler</button></div>`);
  document.getElementById('m-close').onclick = closeModal;
  document.querySelectorAll('.h-trans [data-j]').forEach(b => b.onclick = () => { closeModal(); const j0 = stage.jours0; pose3d = {}; stage = Hopital.revenir(stage, +b.dataset.j); stage.jours0 = j0; sauveStage(); renderService([`Tu es revenu·e à ${HOPITAL.jourDe(stage.jour)} matin.`]); });
}
function correctionVisite(k, j, retour) {
  const c = { ...casH(k), title: `${shortName(casH(k))}, visite de ${HOPITAL.jourDe(j)}`, debrief: '', dx: null, write: null };
  renderDebrief(c, stage.p[k].cr[j]);
  for (const i of ['home', 'home2']) { const e = document.getElementById(i); if (e) { e.textContent = '← Retour au bilan'; e.onclick = retour; } }
  // Rejouer, défier et « autres stations » n'ont pas de sens pour une visite de la semaine
  $app.querySelectorAll('.actions-row button').forEach(b => { if (b.id !== 'home2') b.remove(); });
}

function cloreStage() {
  const S = stage, s = Hopital.score(S), id = Hopital.idScore(S), a = progress[id] || { best: 0, attempts: 0 };
  S.avant = progress[id] || null; progress[id] = { best: Math.max(a.best, s.total), attempts: a.attempts + 1, last: s.total, date: Date.now() }; store.set('progress', progress); sauveStage();
  if (Cloud.loggedIn) Cloud.saveResult(id, progress[id], null).catch(e => toast('Semaine gardée sur l’appareil mais pas envoyée en ligne (' + e.message + ').'));
  renderFinStage();
}
function renderFinStage() {
  stopStation(); const S = stage, s = Hopital.score(S), n = x => x.toFixed(1).replace('.', ','), ks = Object.keys(S.p), av = { ...progress }, id = Hopital.idScore(S);
  if (S.avant) av[id] = S.avant; else delete av[id];
  const morts = ks.filter(k => S.p[k].etat === 'mort').length;
  $app.innerHTML = `<div class="debrief garde hv"><button class="btn ghost" id="home">← Retour à l'hôpital</button>
    <div class="card"><div class="score-hero"><div class="score-ring" style="--p:${Math.round(s.total * 5)};--sc:${s.total >= 14 ? 'var(--green)' : s.total >= 10 ? 'var(--amber)' : 'var(--red)'}"><div><b>${s.total.toFixed(1)}</b><span>/ 20</span></div></div>
      <div><div class="small muted">${Hopital.MODES[S.mode].ic} ${Hopital.SERVICES[S.service].nom}, mode ${Hopital.MODES[S.mode].nom}</div><div class="verdict">${morts ? `Semaine terminée, ${morts} décès` : s.total >= 16 ? 'Semaine maîtrisée 👏' : s.total >= 12 ? 'Bonne semaine' : s.total >= 10 ? 'Semaine difficile' : 'Semaine à refaire'}</div></div></div>
      <div class="bars">${[['Décisions', s.decision], ['Visites', s.visites], ['Appels', s.appels]].map(([a, b]) => `<div class="bar-row"><span>${a}</span><div class="bar"><i style="width:${b * 5}%"></i></div><span class="pts">${n(b)}/20</span></div>`).join('')}</div></div>
    ${Surprises.carte(S.surp)}
    ${carteGains(Carriere.etat(av, S.jours0 || []), maCarriere())}
    ${ks.map(k => { const p = S.p[k], er = Hopital.erreurs(S, k); return `<article class="card h-soir"><h3>${nomH(k)} <small>${n(Hopital.notePatient(S, k))}/20</small></h3><p><b>${p.etat === 'la' ? (p.fin ? esc(p.fin) : 'Toujours dans le service') : etatH(k) + (p.etat === 'sorti' ? '' : ' : ' + esc(p.fin))}</b></p>
      ${p.hist.length ? `<h4>Ce qui s’est passé</h4><ul class="g-ch h-dec">${p.hist.map(h => `<li>${h.cause ? '⚠️' : '➡️'} <b>${h.j > 5 ? 'Vendredi soir' : majus(HOPITAL.jourDe(h.j))}</b> : ${esc(h.txt)}</li>`).join('')}</ul>` : ''}
      <details><summary>Tes décisions, une par une</summary><ul class="g-ch h-dec">${Hopital.decisions(S, k).map(ligneDec).join('')}${er.map(x => `<li>⛔ <b>${esc(x.l)}</b>, ${HOPITAL.jourDe(x.j)}<span class="note">${esc(x.pq)}</span></li>`).join('')}</ul></details>
      ${Object.keys(p.cr || {}).length ? `<div class="h-crs">${Object.keys(p.cr).map(j => `<button class="btn small" data-cr="${k}" data-j="${j}">Visite de ${HOPITAL.jourDe(+j)} : ${n(p.v[j])}</button>`).join('')}</div>` : ''}</article>`; }).join('')}
    <div class="card"><h3>Sources</h3><ul>${Hopital.SERVICES[S.service].sources.map(([a, b]) => `<li><b>${a}</b> : ${b}</li>`).join('')}</ul><p class="small muted">Écrit par une IA à partir de ces textes et simplifié pour le jeu. Tes cours et les recommandations en vigueur font foi.</p></div>
    <div class="actions-row"><button class="btn primary big" id="h-new">Nouvelle semaine</button>${S.mode === 'entrainement' ? '<button class="btn big" id="h-back">↩️ Revenir en arrière</button>' : ''}<button class="btn big" id="home2">🏥 Retour à l'hôpital</button></div></div>`;
  document.getElementById('home').onclick = document.getElementById('home2').onclick = () => renderHome();
  document.getElementById('h-new').onclick = () => { const s = S.service; stage = null; sauveStage(); renderChoixService(s); };
  if (document.getElementById('h-back')) document.getElementById('h-back').onclick = ouvreRetour;
  document.getElementById('voir-carriere').onclick = renderCarriere;
  $app.querySelectorAll('[data-cr]').forEach(b => b.onclick = () => correctionVisite(b.dataset.cr, +b.dataset.j, renderFinStage));
  window.scrollTo(0, 0);
}
