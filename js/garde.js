// Mode garde : plusieurs patients aux urgences, l'étudiant choisit qui voir en premier.
// Chaque patient est un « cas complet » du site. Pendant qu'on en voit un, les autres attendent et peuvent s'aggraver.
// Priorité de tri inspirée de l'échelle FRENCH (1 = immédiat … 5 = peut attendre) : [priorité, justification montrée au bilan].
const TRI = {
  adultes: {
    'urg-anaphylaxie': [1, 'Choc anaphylactique : tension effondrée et gêne respiratoire, l’adrénaline ne peut pas attendre.'],
    'pneumo-pno-compressif': [1, 'Détresse respiratoire et tension basse après un traumatisme du thorax.'],
    'urg-opiaces': [1, 'Coma avec 6 respirations par minute : arrêt respiratoire imminent.'],
    'neuro-eme': [1, 'Convulsions sans reprise de conscience : urgence immédiate.'],
    'cardio-choc-cardio': [1, 'Tension basse et marbrures : état de choc.'],
    'cardio-oap': [1, 'Détresse respiratoire, saturation à 84 %.'],
    'cardio-tamponnade': [1, 'Tension effondrée, cœur rapide, essoufflement : état de choc.'],
    'cardio-tv': [1, 'Tachycardie à 172 mal tolérée chez un ancien infarctus : risque d’arrêt cardiaque.'],
    'cardio-dissection': [1, 'Douleur thoracique déchirante et brutale chez un hypertendu : dissection aortique à éliminer tout de suite.'],
    'gastro-varices': [1, 'Vomissement de sang abondant avec tension basse : choc hémorragique.'],
    'nephro-choc-septique': [1, 'Fièvre, confusion, tension à 78 : choc septique probable.'],
    'neuro-avc': [1, 'Déficit neurologique brutal : chaque minute compte pour désobstruer l’artère.'],
    'pneumo-aag': [1, 'Asthme avec impossibilité de parler : signe de gravité immédiate.'],
    'pneumo-hemoptysie': [1, 'Hémoptysie abondante avec saturation à 89 % : risque d’asphyxie.'],
    'urg-purpura': [1, 'Fièvre et taches qui font craindre un purpura fulminant : antibiotique immédiat.'],
    'urg-polytrauma': [1, 'Traumatisme à forte énergie avec tension basse : choc hémorragique à craindre.'],
    'urg-coup-chaleur': [1, 'Température à 41,2 °C avec confusion : refroidir sans délai.'],
    'urg-aaa': [1, 'Douleur lombaire brutale et tension basse à 72 ans : rupture d’anévrisme jusqu’à preuve du contraire.'],
    'cardio-sca': [2, 'Douleur thoracique : ECG dans les 10 minutes.'],
    'cardio-bav': [2, 'Malaises répétés avec un pouls à 40 : risque d’arrêt cardiaque, scope et ECG rapides.'],
    'cardio-nstemi': [2, 'Douleurs thoraciques répétées : ECG dans les 10 minutes, même si la douleur a cédé.'],
    'cardio-tsv': [2, 'Pouls à 170 : ECG rapide, même si la tension est correcte.'],
    'cardio-ischemie-membre': [2, 'Jambe froide et douloureuse : quelques heures seulement pour la sauver.'],
    'gastro-hdh': [2, 'Hémorragie digestive avec tension limite et cœur rapide.'],
    'gastro-angiocholite': [2, 'Fièvre, jaunisse et tension limite : infection grave possible.'],
    'gastro-perforation': [2, 'Douleur abdominale en coup de poignard : urgence chirurgicale possible.'],
    'gastro-ischemie-mes': [2, 'Douleur atroce avec ventre souple : cette discordance doit alerter.'],
    'gastro-hernie': [2, 'Boule de l’aine douloureuse avec vomissements : étranglement à craindre.'],
    'nephro-cn-febrile': [2, 'Colique néphrétique avec fièvre et tension limite : urgence à drainer.'],
    'nephro-hyperk': [2, 'Dialyse manquée, faiblesse, pouls lent : hyperkaliémie à craindre, ECG tout de suite.'],
    'nephro-hypona': [2, 'Confusion récente : trouble de la conscience à explorer vite.'],
    'neuro-hsa': [2, 'Céphalée en coup de tonnerre : hémorragie méningée jusqu’à preuve du contraire.'],
    'neuro-meningite': [2, 'Fièvre, céphalée et raideur de nuque : antibiotique dans l’heure.'],
    'neuro-encephalite': [2, 'Fièvre et trouble du comportement : traitement urgent.'],
    'neuro-gbs': [2, 'Faiblesse qui monte : risque d’atteinte respiratoire.'],
    'neuro-ait': [2, 'Déficit régressif : risque d’AVC dans les heures qui suivent.'],
    'neuro-compression': [2, 'Faiblesse des jambes et cancer connu : moelle épinière menacée.'],
    'neuro-queue-cheval': [2, 'Sciatique des deux côtés et périnée insensible : urgence chirurgicale.'],
    'pneumo-ep': [2, 'Essoufflement brutal après une opération, saturation à 89 %.'],
    'pneumo-bpco': [2, 'Saturation à 82 % et somnolence chez un insuffisant respiratoire.'],
    'pneumo-legionellose': [2, 'Pneumonie avec confusion, saturation à 87 % et tension limite.'],
    'pneumo-covid': [2, 'Saturation à 86 % : oxygène sans attendre.'],
    'pneumo-inhalation': [2, 'Saturation à 91 % et confusion à 88 ans.'],
    'urg-hypoglycemie': [2, 'Diabétique confus : glycémie capillaire immédiate.'],
    'urg-acidocetose': [2, 'Diabétique de type 1 qui vomit et respire vite : acidocétose à craindre.'],
    'urg-tc-avk': [2, 'Traumatisme crânien sous anticoagulant : scanner rapide.'],
    'urg-brulure': [2, 'Brûlure étendue récente : douleur, voies aériennes et remplissage.'],
    'cardio-fa': [3, 'Pouls rapide mais tension correcte, sans signe de gravité.'],
    'gastro-pancreatite': [3, 'Douleur intense à calmer vite, constantes peu altérées.'],
    'gastro-cholecystite': [3, 'Fièvre et douleur, sans signe de choc.'],
    'gastro-sigmoidite': [3, 'Fièvre et douleur, constantes stables.'],
    'gastro-appendicite': [3, 'Douleur abdominale fébrile, constantes stables : à voir dans l’heure.'],
    'gastro-occlusion': [3, 'Occlusion probable, constantes correctes : à voir dans l’heure et à surveiller.'],
    'nephro-cn': [3, 'Très douloureux : l’antalgique doit venir vite, mais il n’y a pas de fièvre.'],
    'nephro-rau': [3, 'Rétention douloureuse à soulager dans l’heure.'],
    'nephro-prostatite': [3, 'Fièvre élevée, constantes stables.'],
    'nephro-pna': [3, 'Fièvre et douleur lombaire, sans signe de gravité.'],
    'nephro-rhabdo': [3, 'Longue immobilisation au sol : bilan et ECG dans l’heure.'],
    'neuro-crise': [3, 'Première crise, patient réveillé : à voir dans l’heure.'],
    'neuro-hsd-chronique': [3, 'Ralentissement sur 3 semaines : scanner nécessaire, pas dans la minute.'],
    'pneumo-pno': [3, 'Douleur thoracique brutale, mais saturation et tension bien tolérées.'],
    'pneumo-pac': [3, 'Pneumonie probable, saturation à 94 % et tension correcte.'],
    'urg-col-femur': [3, 'Douleur importante à 84 ans : antalgique rapide, constantes stables.'],
    'urg-globe': [3, 'Agitation récente du sujet âgé : cause à chercher dans l’heure.'],
    'cardio-tvp': [4, 'Mollet gonflé sans essoufflement ni douleur thoracique.'],
    'gastro-colique-hep': [4, 'Douleur en train de céder, pas de fièvre.'],
    'gastro-hepatite': [4, 'Jaunisse sans confusion ni saignement, constantes normales.'],
    'gastro-gea-adulte': [4, 'Diarrhée et vomissements depuis la nuit, bien tolérés.'],
    'neuro-pfp': [4, 'Paralysie faciale isolée, constantes normales : à voir, sans urgence immédiate.'],
    'urg-plaie-main': [4, 'Plaie à explorer dans les heures qui suivent, saignement contrôlé.'],
    'urg-syncope': [4, 'Malaise pendant une prise de sang, patiente déjà remise.'],
    'urg-morsure': [4, 'Plaie à laver et à explorer, constantes normales.'],
    'urg-entorse': [5, 'Cheville tordue, constantes normales : peut attendre.'],
  },
  pedia: {
    'pedia-purpura': [1, 'Fièvre et taches violettes chez l’enfant : purpura fulminant à craindre, antibiotique immédiat.'],
    'pedia-meningite': [1, 'Nourrisson fébrile et geignard, cœur très rapide : infection grave possible.'],
    'pedia-secoue': [1, 'Nourrisson qui ne se réveille pas bien : trouble de la conscience.'],
    'pedia-iia': [2, 'Crises de pleurs avec pâleur chez un nourrisson : invagination à craindre.'],
    'pedia-acidocetose': [2, 'Soif, amaigrissement et respiration rapide : acidocétose à craindre.'],
    'pedia-fievre-nn': [2, 'Fièvre avant 3 mois : infection grave jusqu’à preuve du contraire.'],
    'pedia-corps-etranger': [2, 'Étouffement en mangeant : le corps étranger peut se déplacer.'],
    'pedia-pile': [2, 'Pile peut-être avalée : brûlure de l’œsophage en quelques heures.'],
    'pedia-torsion': [2, 'Douleur brutale d’une bourse : 6 heures pour sauver le testicule.'],
    'pedia-asthme': [3, 'Crise d’asthme, saturation à 93 % : à traiter vite, l’enfant parle encore.'],
    'pedia-gea': [3, 'Diarrhée et vomissements à 11 mois : déshydratation à évaluer dans l’heure.'],
    'pedia-convulsion': [3, 'Convulsion fébrile terminée : à voir dans l’heure.'],
    'pedia-laryngite': [3, 'Toux aboyante et respiration bruyante, saturation à 96 %.'],
    'pedia-pylore': [3, 'Vomissements répétés à 5 semaines : hydratation à évaluer.'],
    'pedia-bronchiolite': [3, 'Gêne respiratoire à 5 mois, saturation à 96 %.'],
    'pedia-kawasaki': [4, 'Fièvre prolongée à explorer aujourd’hui, constantes stables.'],
    'pedia-pna': [4, 'Fièvre bien tolérée depuis 2 jours, constantes stables.'],
    'pedia-oma': [4, 'Fièvre et douleur d’oreille, constantes stables.'],
    'pedia-angine': [4, 'Mal de gorge et fièvre, constantes stables.'],
  },
};

const Garde = (() => {
  const TYPES = { adultes: { nom: 'Urgences adultes', ic: '🚑' }, pedia: { nom: 'Urgences pédiatriques', ic: '🧸' } };
  const DUREES = { courte: { nom: 'Garde courte', n: 3 }, longue: { nom: 'Garde longue', n: 5 } };
  const RYTHME = 2; // 1 minute de station = 2 minutes de garde
  // Attente (en minutes de garde) avant aggravation, puis avant que le senior ne prenne le patient
  const LIMITES = { 1: [5, 30], 2: [20, 45], 3: [90, Infinity], 4: [120, Infinity], 5: [240, Infinity] };
  const idScore = g => `garde~${g.type}~${g.duree}`;
  const tri = (g, id) => TRI[g.type][id][0];

  // Tirage : un très urgent, des urgents et un patient qui peut attendre ; les cas vus récemment passent en dernier.
  function nouvelle(type, duree, recents = [], hasard = Math.random) {
    const pris = new Set(), T = TRI[type];
    const tire = niveaux => {
      const l = Object.keys(T).filter(id => niveaux.includes(T[id][0]) && !pris.has(id)), neufs = l.filter(id => !recents.includes(id)), m = neufs.length ? neufs : l;
      const id = m[Math.floor(hasard() * m.length)]; pris.add(id); return id;
    };
    // [niveaux possibles, nombre de patients vus avant son arrivée]
    const plans = {
      courte: [[[[1], 0], [[3], 0], [[4, 5], 0]], [[[2], 0], [[3], 0], [[4, 5], 0]], [[[3], 0], [[4, 5], 0], [[1], 1]], [[[2], 0], [[4, 5], 0], [[1], 1]]],
      longue: [[[[2], 0], [[3], 0], [[4, 5], 0], [[1], 1], [[3], 2]], [[[3], 0], [[3], 0], [[4, 5], 0], [[2], 1], [[1], 2]], [[[1], 0], [[3], 0], [[4, 5], 0], [[2], 1], [[4], 2]]],
    }[duree];
    const plan = plans[Math.floor(hasard() * plans.length)];
    const tous = plan.map(([niv, apres]) => ({ id: tire(niv), apres, etat: 'route' }));
    for (let i = tous.length - 1; i > 0; i--) { const j = Math.floor(hasard() * (i + 1)); [tous[i], tous[j]] = [tous[j], tous[i]]; } // l'ordre affiché ne dit rien
    const g = { type, duree, t: 0, vus: 0, patients: tous, choix: [], journal: [] };
    arrivees(g); return g;
  }
  const attente = g => g.patients.filter(p => p.etat === 'attente');
  function arrivees(g) {
    const entre = p => { p.etat = 'attente'; p.t0 = g.t; };
    const nv = g.patients.filter(p => p.etat === 'route' && p.apres <= g.vus); nv.forEach(entre);
    if (!attente(g).length) { const n = g.patients.filter(p => p.etat === 'route').sort((a, b) => a.apres - b.apres)[0]; if (n) { entre(n); nv.push(n); } }
    return nv;
  }
  const finie = g => g.patients.every(p => p.etat === 'vu' || p.etat === 'chef');

  // On ne juge que le premier choix de chaque patient, et seulement s'il y avait vraiment un choix.
  function prendre(g, id) {
    const l = attente(g), p = l.find(x => x.id === id); if (!p) return null;
    if (l.length > 1 && !p.choisi) {
      const mini = Math.min(...l.map(x => tri(g, x.id))), d = tri(g, id) - mini;
      g.choix.push({ id, mieux: d ? l.find(x => tri(g, x.id) === mini).id : null, pts: d === 0 ? 1 : d === 1 ? 0.5 : 0 });
    }
    p.choisi = true; p.attendu = g.t - p.t0; return p;
  }
  const minutes = (sec, max) => Math.max(2, Math.round(Math.min(sec, max) / 60 * RYTHME));
  // Le temps passe pour ceux qui attendent. Renvoie ce que l'infirmière signale.
  function avancer(g, min, sauf) {
    g.t += min; const ev = [];
    for (const p of attente(g)) {
      if (p.id === sauf) continue;
      const a = g.t - p.t0, [l1, l2] = LIMITES[tri(g, p.id)];
      if (a > l2) { p.etat = 'chef'; p.aggr = true; p.attendu = a; ev.push({ id: p.id, chef: true }); }
      else if (a > l1 && !p.aggr) { p.aggr = true; ev.push({ id: p.id }); }
    }
    return ev;
  }
  function terminer(g, id, res, min) {
    const p = g.patients.find(x => x.id === id); p.etat = 'vu'; p.note = res.score20; p.mort = !!res.dead; p.res = res; g.vus++;
    const ev = avancer(g, min); return { ev, nv: arrivees(g) };
  }
  // Constantes d'un patient aggravé : la pente propre au cas, sans jamais atteindre le seuil de décès.
  function constantes(c, aggr) {
    const v = { ...c.vitals }; if (!aggr || !c.course) return v;
    const D = c.course.dead || {}, lim = { gcs: [3, 15], spo2: [(D.minSpo2 || 55) + 8, 100], pas: [(D.minPas || 45) + 12, 230], fr: [4, 60], fc: [30, 200] };
    for (const [k, r] of Object.entries(c.course.rate || {})) if (v[k] != null) { const [a, b] = lim[k] || [-Infinity, Infinity], x = v[k] + r * 2.5; v[k] = r < 0 ? Math.min(v[k], Math.max(a, x)) : Math.max(v[k], Math.min(b, x)); }
    if (v.pad != null && v.pas < v.pad + 15) v.pad = Math.max(20, v.pas - 25);
    return v;
  }
  function score(g) {
    const moy = l => l.length ? l.reduce((a, b) => a + b, 0) / l.length : 1;
    const choix = 20 * moy(g.choix.map(c => c.pts)), delais = 20 * moy(g.patients.map(p => p.etat === 'chef' ? 0 : p.aggr ? 0.3 : 1)), soins = moy(g.patients.map(p => p.etat === 'chef' ? 0 : p.note));
    const r = x => Math.round(x * 10) / 10;
    return { choix: r(choix), delais: r(delais), soins: r(soins), total: r(choix * 0.25 + delais * 0.15 + soins * 0.6) };
  }
  // XP d'une garde, calculée depuis la progression (clé « garde~type~durée »)
  const estGarde = id => id.startsWith('garde~');
  const xp = (id, p) => Math.round(p.best * (id.endsWith('longue') ? 8 : 5)) + (p.best >= 10 ? 15 * Math.min(10, (p.attempts || 1) - 1) : 0);
  return { TYPES, DUREES, RYTHME, LIMITES, idScore, tri, nouvelle, attente, finie, prendre, minutes, avancer, terminer, constantes, score, estGarde, xp };
})();

// ───────── Écrans ─────────
const HEURE_GARDE = 20 * 60;
const heureGarde = t => { const m = (HEURE_GARDE + Math.round(t)) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
const ageDe = c => c.patient.ageLabel || c.patient.age + ' ans';
const nomDe = c => c.patient.age < 15 ? c.patient.name.split(' ')[0] : shortName(c);
// Ce que dit l'infirmière d'accueil : la vignette sans sa première phrase de décor
const accueilDe = c => c.context.replace(/<[^>]+>/g, '').replace(/^Vous êtes externe.*?\.\s+(?=[A-ZÉÈ])/, '').replace(/Il est \d+ h( \d+)?\.\s*/, '');
let garde = null; // garde en cours, relue au démarrage (app.js)
function chargeGarde() {
  const g = store.get('garde', null);
  garde = g && Array.isArray(g.patients) && g.patients.every(p => TRI[g.type]?.[p.id] && byIdSafe(p.id)) ? g : null; // sinon : cas retiré du site depuis
}
function byIdSafe(id) { return CASES.find(c => c.id === id); }
const sauveGarde = () => store.set('garde', garde);

const TENUES = ['#c65f4a', '#4f7fb5', '#5a9a72', '#8a6bb0', '#d39a3a', '#5f8f98', '#a85a78', '#6b7686'];
function silhouette(c, x, couche, alerte) {
  let h = 0; for (const ch of c.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const a = c.patient.age, peau = (c.look || {}).skin || '#e8b897', chev = (c.look || {}).hair || (a > 65 ? '#d9d9d6' : ['#3b2a1e', '#5b3b26', '#8a5a34', '#2b1d17'][h % 4]), T = TENUES[h % 8], F = c.patient.sex === 'F', k = a < 2 ? 0.5 : a < 6 ? 0.62 : a < 13 ? 0.78 : 1;
  const tete = `<circle cx="0" cy="-74" r="17" fill="${chev}"/>${F && a > 3 ? `<path d="M-17-76q-3 26 3 32h28q6-6 3-32z" fill="${chev}"/>` : ''}<ellipse cx="0" cy="-70" rx="13.5" ry="15" fill="${peau}"/><path d="M-14-76q4-13 14-13t14 13q-13-7-28 0z" fill="${chev}"/><circle cx="-5" cy="-70" r="1.7" fill="#23303a"/><circle cx="5" cy="-70" r="1.7" fill="#23303a"/><path d="M-4-61.5q4-2.5 8 0" stroke="#8a4a40" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
  const al = alerte ? '<g class="g-alerte"><circle cx="24" cy="-98" r="11" fill="#e2483d"/><path d="M24-104v7M24-93v.5" stroke="#fff" stroke-width="3" stroke-linecap="round"/></g>' : '';
  if (couche) return `<g transform="translate(${x} 214)"><rect x="-56" y="-34" width="112" height="9" rx="4" fill="#f4f6f5"/><path d="M-44-25v20M44-25v20" stroke="#9fb0b5" stroke-width="4"/><circle cx="-44" cy="-3" r="5" fill="#3a4a52"/><circle cx="44" cy="-3" r="5" fill="#3a4a52"/><rect x="-54" y="-46" width="30" height="13" rx="6" fill="#dfe8ea"/><g transform="translate(${-42 * k - 0} ${-50 + 4 * (1 - k)}) rotate(-90) scale(${k * 0.9}) translate(0 74)">${tete}</g><path d="M${-26 * k - 4}-34q4-${22 * k} 30-${18 * k}h${36 * k}q10 2 10 ${18 * k}z" fill="${T}"/><g transform="translate(-24 4)">${al}</g></g>`;
  return `<g transform="translate(${x} 214)"><path d="M-25-52h50v26h-50z" fill="#2f6f77"/><rect x="-29" y="-29" width="58" height="8" rx="3" fill="#3a8791"/><path d="M-22-21v21M22-21v21" stroke="#9fb0b5" stroke-width="4"/><g transform="translate(0 ${-26 * (1 - k)}) scale(${k})"><path d="M-12-24l-2 22M12-24l2 22" stroke="#33465a" stroke-width="11" stroke-linecap="round"/><path d="M-19-24v-20q0-13 19-13t19 13v20z" fill="${T}"/><path d="M-17-42l-3 15 12 5M17-42l3 15-12 5" stroke="${T}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill="none" style="filter:brightness(.88)"/>${tete}</g>${al}</g>`;
}
function scenePatients(g) {
  const l = Garde.attente(g), n = l.length, m = HEURE_GARDE + g.t, ah = (m / 60 % 12) * 30, am = (m % 60) * 6;
  return `<svg class="g-scene" viewBox="0 0 720 250" role="img" aria-label="Salle d’attente : ${n} patient${n > 1 ? 's' : ''}">
    <rect width="720" height="250" fill="#cfe3df"/><rect y="150" width="720" height="10" fill="#9cc4bd"/><rect y="200" width="720" height="50" fill="#e3ded2"/><path d="M0 224h720M120 200l-40 50M300 200l-14 50M480 200l14 50M640 200l40 50" stroke="#d0c9ba" stroke-width="1.5"/>
    <g><rect x="28" y="26" width="150" height="92" rx="6" fill="#15253f" stroke="#fff" stroke-width="7"/><circle cx="142" cy="52" r="12" fill="#f7edc4"/><path d="M34 114V84h18V70h20v24h16V78h22v20h18V86h20v28z" fill="#0c1729"/><path d="M58 78h5M58 87h5M94 86h5M94 96h5M134 94h5" stroke="#f2c55c" stroke-width="4"/><path d="M103 26v92" stroke="#fff" stroke-width="5"/></g>
    <g transform="translate(360 56)"><circle r="32" fill="#fff" stroke="#33505a" stroke-width="5"/>${Array.from({ length: 12 }, (_, i) => `<path d="M0-26v4" stroke="#33505a" stroke-width="2" transform="rotate(${i * 30})"/>`).join('')}<path d="M0 0v-15" stroke="#22303a" stroke-width="4" stroke-linecap="round" transform="rotate(${ah})"/><path d="M0 0v-23" stroke="#22303a" stroke-width="2.6" stroke-linecap="round" transform="rotate(${am})"/><circle r="3" fill="#e2483d"/></g>
    <g><rect x="530" y="24" width="162" height="136" rx="4" fill="#3f8f86"/><rect x="540" y="34" width="68" height="126" fill="#e9f3f1"/><rect x="614" y="34" width="68" height="126" fill="#e9f3f1"/><rect x="552" y="50" width="44" height="46" rx="4" fill="#9fc9d6"/><rect x="626" y="50" width="44" height="46" rx="4" fill="#9fc9d6"/><rect x="546" y="4" width="130" height="24" rx="5" fill="#c9382f"/><text x="611" y="21" text-anchor="middle" font-size="14" font-weight="800" fill="#fff" font-family="inherit" letter-spacing="1.5">URGENCES</text></g>
    ${l.map((p, i) => { const c = byIdSafe(p.id), v = Garde.constantes(c, p.aggr); return silhouette(c, 720 * (i + 1) / (n + 1), couche(c, v), p.aggr); }).join('')}
  </svg>`;
}
function constantesHtml(v) {
  const r = Math.round, L = [['FC', r(v.fc)], ['PA', `${r(v.pas)}/${r(v.pad)}`], ['SpO₂', r(v.spo2) + ' %'], ['FR', r(v.fr)], ['T°', v.temp != null ? v.temp.toFixed(1).replace('.', ',') : '–']];
  if (v.gcs != null) L.push(['Glasgow', r(v.gcs)]);
  return `<dl class="g-const">${L.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`;
}

function renderGarde() {
  stopStation();
  if (garde && Garde.finie(garde)) return renderBilanGarde();
  if (garde) return renderSalle();
  const meilleur = k => progress[k] ? `Meilleure garde : ${progress[k].best.toFixed(1).replace('.', ',')}/20` : 'Pas encore faite';
  $app.innerHTML = `<div class="debrief garde"><button class="btn ghost" id="home">← Retour à l'hôpital</button>
    <section class="g-hero"><h2>🌙 Mode garde</h2><p>Il est 20 h, tu prends la garde aux urgences. Plusieurs patients attendent : à toi de choisir qui voir en premier.</p></section>
    <div class="g-choix">${Object.entries(Garde.TYPES).flatMap(([t, T]) => Object.entries(Garde.DUREES).map(([d, D]) => `<button class="card g-type" data-t="${t}" data-d="${d}"><span>${T.ic}</span><b>${T.nom}</b><span class="g-dur">${D.nom} · ${D.n} patients</span><small>Jusqu’à ${d === 'courte' ? 35 : 60} min, tu peux t’arrêter entre deux patients</small><small>${meilleur(`garde~${t}~${d}`)}</small></button>`)).join('')}</div>
    <div class="card"><h3>Comment ça marche</h3><ul>
      <li>Tu te déplaces dans les urgences en 3D : va voir chaque patient en salle d’attente, ou demande les fiches à Sam, au tri. Le bouton « Liste » permet de jouer sans la 3D.</li>
      <li>Lis le motif et les constantes de chacun, puis choisis. Aucune indication de priorité ne t’est donnée.</li>
      <li>Tu mènes la prise en charge complète : interrogatoire, examen, examens complémentaires, traitement.</li>
      <li>Pendant ce temps, les autres attendent. Un patient grave qu’on laisse attendre s’aggrave, puis le senior finit par le prendre à ta place.</li>
      <li>De nouveaux patients peuvent arriver.</li><li>Les corrections arrivent à la fin, au bilan de garde : 60 % pour les soins, 25 % pour tes choix, 15 % pour les délais.</li></ul>
      <p class="small muted">Les priorités s’inspirent de l’échelle de tri FRENCH, mais ont été attribuées par une IA : vérifie avec tes cours.</p></div></div>`;
  document.getElementById('home').onclick = () => renderHome();
  $app.querySelectorAll('.g-type').forEach(b => b.onclick = () => {
    const rec = store.get('gardeRecents', []);
    garde = Garde.nouvelle(b.dataset.t, b.dataset.d, rec); store.set('gardeRecents', [...garde.patients.map(p => p.id), ...rec].slice(0, 24));
    garde.jours0 = joursJoues(); garde.avant = Object.fromEntries([...garde.patients.map(p => p.id), Garde.idScore(garde)].map(k => [k, progress[k] || null]));
    sauveGarde(); renderSalle();
  });
  window.scrollTo(0, 0);
}

// Fiche de tri d'un patient : ce que l'infirmier·e a noté à son arrivée
const ficheTri = (p, bas) => { const c = byIdSafe(p.id), a = garde.t - p.t0; return `<article class="card g-pat ${p.aggr ? 'aggr' : ''}">
      <div class="g-nom"><b>${esc(nomDe(c))}, ${esc(ageDe(c))}</b><span>${a ? `Attend depuis ${Math.round(a)} min` : 'Vient d’arriver'}</span></div>
      <p class="g-motif">${esc(c.short)}</p><p class="small">${esc(accueilDe(c))}</p>
      ${p.aggr ? '<p class="g-deg">⚠️ L’infirmière te signale que son état se dégrade.</p>' : ''}
      ${constantesHtml(Garde.constantes(c, p.aggr))}${bas}</article>`; };

// ───────── Les urgences en 3D (js/urgences3d.js) ─────────
let u3d = null, poseU = {}, gardeU = null; // poseU : où se trouve l'étudiant, gardé pendant qu'il voit un patient
const gardeEn3d = v => { if (v !== undefined) store.set('garde3d', v); return store.get('garde3d', true); };
const couche = (c, v) => (v.gcs != null && v.gcs < 14) || (c.patient.age > 12 && v.pas < 95);
function gensGarde(g) {
  return g.patients.map(p => { const c = byIdSafe(p.id), v = Garde.constantes(c, p.aggr), a = c.patient.age, F = c.patient.sex === 'F', m = Math.round(g.t - (p.t0 || 0)); let h = 0; for (const ch of p.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return { id: p.id, nom: nomDe(c), age: a, ageTxt: ageDe(c), femme: F, motif: c.short, etat: p.etat, aggr: !!p.aggr, mort: !!p.mort, couche: couche(c, v), attend: m ? `Attend depuis ${m} min` : 'Vient d’arriver', attendCourt: m ? `${m} min` : '0 min', peau: (c.look || {}).skin || '#e8b897', cheveux: (c.look || {}).hair || (a > 65 ? '#d9d9d6' : ['#3b2a1e', '#5b3b26', '#8a5a34', '#2b1d17'][h % 4]), haut: TENUES[h % 8], tenue: F ? '#cfe3f3' : '#dcebe4' }; });
}
function ouvreFiche(id) {
  const p = Garde.attente(garde).find(x => x.id === id); if (!p) return;
  openModal(`<div class="garde g-fiche">${ficheTri(p, '')}</div><div class="row"><button class="btn" id="m-close">Retour en salle d’attente</button><button class="btn primary" id="m-voir">L’installer en box et le voir</button></div>`.replace('et le voir', byIdSafe(id).patient.sex === 'F' ? 'et la voir' : 'et le voir'));
  document.getElementById('m-close').onclick = closeModal; document.getElementById('m-voir').onclick = () => { closeModal(); voirPatient(id); };
}
function renderUrgences(infos = []) {
  if (!window.Hopital3D && document.readyState !== 'complete') { addEventListener('load', () => { if (garde && !current && document.querySelector('.u3d-charge')) renderSalle(infos); }, { once: true }); $app.innerHTML = '<p class="u3d-charge muted">Ouverture des urgences…</p>'; return true; }
  if (!peut3d()) return false;
  stopStation(); const g = garde, tactile = matchMedia('(pointer: coarse)').matches; if (u3d) { u3d.dispose(); u3d = null; } if (gardeU !== g) { gardeU = g; poseU = {}; }
  $app.innerHTML = `<div class="h3d"><div class="h3d-vue" id="h3d-vue"></div>
    <div class="h3d-haut"><button class="btn" id="home" aria-label="Faire une pause">← Pause</button><b class="g-heure">🌙 ${heureGarde(g.t)}</b><span class="h3d-dr"><button class="btn" id="h-son"></button><button class="btn" id="g-liste">📋 Liste</button></span></div>
    <div class="h3d-infos" id="h3d-infos" role="status" hidden></div>
    <div class="h3d-aide">${tactile ? 'Pouce gauche : marcher. Pouce droit : regarder.' : 'Flèches ou ZQSD : marcher. Glisser : regarder. Maj : courir. <button class="lien" id="h3d-viser">Regarder sans cliquer</button>'}</div></div>`;
  const dire = l => { const $i = document.getElementById('h3d-infos'), $a = document.querySelector('.h3d-aide'); if (!$i || !l.length) return; $a.classList.add('attend'); $i.innerHTML = `${l.map(i => `<p>${i}</p>`).join('')}<button class="btn" id="h3d-ok">Fermer</button>`; $i.hidden = false; document.getElementById('h3d-ok').onclick = () => { $i.hidden = true; $a.classList.remove('attend'); }; };
  const sons = Sons3D.creer(store.get('hopital3dSons', settings.sfx)), l = () => Garde.attente(g);
  u3d = window.Hopital3D.mount(document.getElementById('h3d-vue'), { patients: gensGarde(g), garde: { type: g.type, heure: () => heureGarde(g.t) }, service: { id: 'urgences', nom: 'Urgences', etage: '0', etages: [], equipe: {} }, pose: poseU, sons, pause: () => !$modal.hidden, on: {
    fiche: ouvreFiche,
    box(id) { const p = g.patients.find(x => x.id === id), n = esc(nomDe(byIdSafe(id))); dire([p.etat === 'chef' ? `👨‍⚕️ Dr Nadir s’occupe de ${n}.` : p.mort ? `${n} est décédé·e pendant la prise en charge. On en reparlera au bilan de garde.` : `Tu as fini avec ${n}. La correction t’attend au bilan de garde.`]); },
    parler(q) {
      if (q === 'senior') return dire([g.vus ? '👨‍⚕️ Dr Nadir : « Bien. Relis les constantes avant de choisir le suivant. »' : '👨‍⚕️ Dr Nadir : « C’est toi qui décides de l’ordre. Si quelqu’un attend trop, je le prendrai à ta place. »']);
      openModal(`<h3>📋 Fiches de tri</h3><p>Sam : « ${l().length > 1 ? `${l().length} personnes attendent. Je te laisse choisir.` : 'Il ne reste que cette personne.'} »</p><div class="h3d-etages">${l().map(p => { const c = byIdSafe(p.id), m = Math.round(g.t - p.t0); return `<button class="btn" data-fiche="${p.id}">${p.aggr ? '⚠️ ' : ''}<b>${esc(nomDe(c))}</b>, ${esc(ageDe(c))} <small>${esc(c.short)}${m ? `, ${m} min` : ''}</small></button>`; }).join('')}</div><div class="row"><button class="btn" id="m-close">Fermer</button></div>`);
      document.getElementById('m-close').onclick = closeModal; document.querySelectorAll('[data-fiche]').forEach(b => b.onclick = () => ouvreFiche(b.dataset.fiche));
    },
    bloc: () => confirmModal('Aller au bloc opératoire ? Ta garde est enregistrée, tu la retrouveras où tu en es.', 'Aller au bloc', renderBlocAccueil),
    sortie: () => renderHome(), lance() { const a = document.querySelector('.h3d-aide'); if (a && tactile) a.hidden = true; }, lent() { dire(['L’image est lente sur cet appareil. Le bouton « Liste » permet de jouer sans la 3D.']); },
  } });
  if (!u3d) return false;
  dire(infos.length ? infos : g.t || g.choix.length ? [] : ['🌙 Il est 20 h, ta garde commence. Va voir les patients qui attendent, ou demande les fiches à Sam, au tri.']);
  document.getElementById('home').onclick = () => renderHome(); document.getElementById('g-liste').onclick = () => { gardeEn3d(false); renderSalle(); };
  const $s = document.getElementById('h-son'), ui = () => { const a = sons.actif(); $s.textContent = a ? '🔊' : '🔇'; $s.title = a ? 'Couper les sons' : 'Remettre les sons'; $s.setAttribute('aria-label', $s.title); }; ui(); $s.onclick = () => { const a = !sons.actif(); store.set('hopital3dSons', a); sons.actif(a); ui(); $s.blur(); };
  const $v = document.getElementById('h3d-viser'); if ($v) $v.onclick = () => { $v.blur(); u3d.viser(); };
  window.scrollTo(0, 0); return true;
}

function renderSalle(infos = []) {
  stopStation();
  if (gardeEn3d() && renderUrgences(infos)) return;
  const l = Garde.attente(garde), vus = garde.patients.filter(p => p.etat === 'vu' || p.etat === 'chef'), T = Garde.TYPES[garde.type];
  $app.innerHTML = `<div class="debrief garde"><div class="g-haut"><button class="btn ghost" id="home">← Faire une pause</button><b class="g-heure">🌙 ${heureGarde(garde.t)}</b><button class="btn ghost" id="g-stop">Abandonner</button></div>
    <h2>${T.nom}</h2>${peut3d() ? '<button class="btn" id="g-3d">🚶 Se balader aux urgences en 3D</button>' : ''}${scenePatients(garde)}
    ${infos.length ? `<div class="g-infos" role="status">${infos.map(i => `<p>${i}</p>`).join('')}</div>` : ''}
    <h3>${l.length > 1 ? 'Qui vois-tu maintenant ?' : 'Dernier patient en attente'} <small class="muted">${vus.length}/${garde.patients.length} vus</small></h3>
    <div class="g-liste">${l.map(p => ficheTri(p, `<button class="btn primary" data-prendre="${p.id}">Voir ce patient</button>`)).join('')}</div>
    ${vus.length ? `<p class="small muted">Déjà vus : ${vus.map(p => esc(nomDe(byIdSafe(p.id))) + (p.etat === 'chef' ? ' (pris par le senior)' : '')).join(', ')}. Les corrections t’attendent au bilan.</p>` : ''}</div>`;
  document.getElementById('home').onclick = () => renderHome();
  const $3 = document.getElementById('g-3d'); if ($3) $3.onclick = () => { gardeEn3d(true); renderSalle(); };
  document.getElementById('g-stop').onclick = () => confirmModal('Abandonner cette garde ? Les patients déjà vus gardent leur score, mais la garde ne sera pas notée.', 'Abandonner', () => { garde = null; sauveGarde(); renderGarde(); });
  $app.querySelectorAll('[data-prendre]').forEach(b => b.onclick = () => voirPatient(b.dataset.prendre));
  window.scrollTo(0, 0);
}

const infosGarde = (ev, nv = []) => [
  ...ev.map(e => { const c = byIdSafe(e.id), n = esc(nomDe(c)); return e.chef ? `👨‍⚕️ Le senior a pris ${n} en charge à ta place : l’attente était trop longue.` : `⚠️ L’infirmière : « ${n} se dégrade. »`; }),
  ...nv.map(p => { const c = byIdSafe(p.id); return `🚪 Nouveau patient : ${esc(nomDe(c))}, ${esc(ageDe(c))}.`; })];

function voirPatient(id) {
  const g = garde, p = Garde.prendre(g, id), c = byIdSafe(id); if (!p) return;
  sauveGarde();
  startStation(id, { vitals: Garde.constantes(c, p.aggr), garde: {
    fini(res, sec) {
      const { ev, nv } = Garde.terminer(g, id, JSON.parse(JSON.stringify(res)), Garde.minutes(sec, c.duration)); sauveGarde();
      if (Garde.finie(g)) return cloreGarde();
      renderSalle([`✅ ${esc(nomDe(c))} : prise en charge terminée.`, ...infosGarde(ev, nv)]);
    },
    quitter(sec) { const ev = Garde.avancer(g, Garde.minutes(sec, c.duration), id); sauveGarde(); renderSalle([`${esc(nomDe(c))} attend toujours : tu es sorti·e avant la fin.`, ...infosGarde(ev)]); },
  } });
  // Pendant la station, l'infirmière prévient quand un autre patient se dégrade
  const st = current && current.station, dit = new Set(); if (!st) return;
  const veille = setInterval(() => {
    if (!current || current.station !== st) return clearInterval(veille);
    const t = g.t + Math.min(st.t, c.duration) / 60 * Garde.RYTHME;
    for (const x of Garde.attente(g)) if (x.id !== id && !x.aggr && !dit.has(x.id) && t - x.t0 > Garde.LIMITES[Garde.tri(g, x.id)][0]) { dit.add(x.id); toast(`📟 L’infirmière : « ${nomDe(byIdSafe(x.id))} se dégrade en salle d’attente. »`, 6000); }
  }, 2000);
}

// Garde terminée : le score rejoint la progression (et le compte), comme une station
function cloreGarde() {
  const s = Garde.score(garde), k = Garde.idScore(garde), a = progress[k] || { best: 0, attempts: 0 };
  progress[k] = { best: Math.max(a.best, s.total), attempts: a.attempts + 1, last: s.total, date: Date.now() }; store.set('progress', progress);
  if (Cloud.loggedIn) Cloud.saveResult(k, progress[k], null).catch(e => toast('Garde gardée sur l’appareil mais pas envoyée en ligne (' + e.message + ').'));
  renderBilanGarde();
}

function renderBilanGarde() {
  stopStation();
  const g = garde, s = Garde.score(g), n = x => x.toFixed(1).replace('.', ','), avantP = { ...progress };
  for (const k in g.avant || {}) if (g.avant[k]) avantP[k] = g.avant[k]; else delete avantP[k];
  const ordre = g.patients.slice().sort((a, b) => Garde.tri(g, a.id) - Garde.tri(g, b.id));
  const mots = s.total >= 16 ? 'Garde maîtrisée 👏' : s.total >= 12 ? 'Bonne garde' : s.total >= 10 ? 'Garde difficile' : 'Garde à refaire';
  $app.innerHTML = `<div class="debrief garde"><button class="btn ghost" id="home">← Retour à l'hôpital</button>
    <div class="card"><div class="score-hero"><div class="score-ring" style="--p:${Math.round(s.total * 5)};--sc:${s.total >= 14 ? 'var(--green)' : s.total >= 10 ? 'var(--amber)' : 'var(--red)'}"><div><b>${s.total.toFixed(1)}</b><span>/ 20</span></div></div>
      <div><div class="small muted">${Garde.TYPES[g.type].ic} ${Garde.TYPES[g.type].nom} · 20:00 – ${heureGarde(g.t)}</div><div class="verdict">${mots}</div></div></div>
      <div class="bars">${[['Soins', s.soins], ['Choix', s.choix], ['Délais', s.delais]].map(([a, b]) => `<div class="bar-row"><span>${a}</span><div class="bar"><i style="width:${b * 5}%"></i></div><span class="pts">${n(b)}/20</span></div>`).join('')}</div></div>
    ${carteGains(Carriere.etat(avantP, g.jours0 || []), maCarriere())}
    ${g.choix.length ? `<div class="card"><h3>Tes choix</h3><ul class="g-ch">${g.choix.map(c => `<li>${c.pts === 1 ? '✅' : c.pts ? '🟠' : '❌'} Tu as vu <b>${esc(nomDe(byIdSafe(c.id)))}</b>${c.mieux ? `, mais <b>${esc(nomDe(byIdSafe(c.mieux)))}</b> passait avant.` : ' : le bon choix à ce moment-là.'}</li>`).join('')}</ul></div>` : ''}
    <h3>Tes patients, par ordre de priorité</h3>
    ${ordre.map(p => { const c = byIdSafe(p.id), [t, why] = TRI[g.type][p.id]; return `<article class="card g-bil"><span class="g-tri t${t}">Tri ${t}</span><div><b>${esc(nomDe(c))}, ${esc(ageDe(c))}</b> : ${esc(c.title)}<p>${esc(why)}</p>
      <p class="small muted">${p.etat === 'chef' ? 'Pris en charge par le senior' : p.attendu ? `A attendu ${Math.round(p.attendu)} min` : 'Vu dès son arrivée'}${p.aggr && p.etat !== 'chef' ? ', état aggravé par l’attente' : ''}${p.mort ? ' · décédé·e pendant la prise en charge' : ''}</p></div>
      <div class="g-note">${p.etat === 'chef' ? '–' : `<span><b>${n(p.note)}</b>/20</span><button class="btn small" data-cor="${p.id}">Correction</button>`}</div></article>`; }).join('')}
    <p class="small muted">Priorités inspirées de l’échelle FRENCH et attribuées par une IA : vérifie avec tes cours.</p>
    <div class="actions-row"><button class="btn primary big" id="g-new">🌙 Nouvelle garde</button><button class="btn big" id="home2">🏥 Retour à l'hôpital</button></div></div>`;
  const sortir = () => { garde = null; sauveGarde(); };
  document.getElementById('home').onclick = document.getElementById('home2').onclick = () => { sortir(); renderHome(); };
  document.getElementById('g-new').onclick = () => { sortir(); renderGarde(); };
  document.getElementById('voir-carriere').onclick = () => { sortir(); renderCarriere(); };
  $app.querySelectorAll('[data-cor]').forEach(b => b.onclick = () => {
    const p = g.patients.find(x => x.id === b.dataset.cor); renderDebrief(byIdSafe(p.id), p.res);
    for (const i of ['home', 'home2']) { const e = document.getElementById(i); e.textContent = '← Retour au bilan de garde'; e.onclick = renderBilanGarde; }
  });
  window.scrollTo(0, 0);
}
