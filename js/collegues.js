// Les collègues de l'hôpital vivant : ce qu'ils comprennent et ce qu'ils répondent, d'après l'état réel des patients (moteur Hopital).
// Aucun accès à l'écran ici. memo = mémoire de la conversation { k: patient dont on parle, attente: ordre sans patient, ind: indices donnés }.
const Collegues = (() => {
  const QUI = {
    infirmier: { nom: 'Camille', role: 'Infirmier·e du service', ic: '👩‍⚕️', voix: 'f', accueil: 'Bonjour ! Je suis là toute la journée. Tu veux des nouvelles de quelqu’un, ou me demander quelque chose ?', ex: 'Ex. : comment va M. Roux ? / Pour Mme Robin, je voudrais…' },
    senior: { nom: 'Dr Morel', role: 'Senior du service', ic: '🩺', voix: 'm', accueil: 'Entre. De quel patient veux-tu me parler ? Dis-moi ce que tu proposes, on en discute.', ex: 'Ex. : pour M. Vidal, je propose de…' },
    accueil: { nom: 'Dominique', role: 'Accueil', ic: '🛎️', voix: 'f', accueil: 'Bonjour, bienvenue à l’Hôpital Virtuel. Je peux t’aider ?', ex: 'Ex. : où est la médecine interne ?' },
  };
  // L'équipe change selon le service ; l'accueil est commun
  const PAR_SERVICE = {
    cardio: { infirmier: { nom: 'Nour', voix: 'm', ex: 'Ex. : comment va M. Rousseau ? / Pour Mme Blanc, je voudrais…' }, senior: { nom: 'Dr Keller', voix: 'f', ex: 'Ex. : pour M. Dumont, je propose de…' }, accueil: { ex: 'Ex. : où est la cardiologie ?' } },
    pneumo: { infirmier: { nom: 'Lou', ex: 'Ex. : comment va M. Leclerc ? / Pour Mme Robert, je voudrais…' }, senior: { nom: 'Dr Benali', ex: 'Ex. : pour M. Diallo, je propose de…' }, accueil: { ex: 'Ex. : où est la pneumologie ?' } },
    neuro: { infirmier: { nom: 'Alix', ex: 'Ex. : comment va M. Collin ? / Pour Mme Hubert, je voudrais…' }, senior: { nom: 'Dr Sorel', voix: 'f', ex: 'Ex. : pour M. Saïdi, je propose de…' }, accueil: { ex: 'Ex. : où est la neurologie ?' } },
    pedia: { infirmier: { nom: 'Charlie', role: 'Infirmier·e puériculteur·rice', ex: 'Ex. : comment va Léo ? / Pour Zoé, je voudrais…' }, senior: { nom: 'Dr Vasseur', ex: 'Ex. : pour Noah, je propose de…' }, accueil: { ex: 'Ex. : où est la pédiatrie ?' } },
  };
  const etage = s => `${Hopital.SERVICES[s].etage}${Hopital.SERVICES[s].etage === '1' ? 'er' : 'e'} étage`;
  const equipe = S => { const E = PAR_SERVICE[S.service] || {}, l = {}; for (const q in QUI) l[q] = { ...QUI[q], ...E[q] }; return l; };
  // Correspondants au téléphone. svc : service(s) d'où on peut les appeler (partout si absent). avis : décision que l'appel déclenche, par patient (la première par défaut, les autres si le texte en parle)
  const TEL = {
    cardio: { nom: 'Cardiologie', svc: 'interne', dit: 'Cardiologie, j’écoute.', avis: { lemaire: ['rdv'] } },
    chircar: { nom: 'Chirurgie cardiaque', svc: 'interne cardio', dit: 'Chirurgie cardiaque, bonjour.', avis: { vidal: ['chir'], fournier: ['valve'], belkacem: ['drain'] } },
    rythmo: { nom: 'Rythmologie', svc: 'cardio', dit: 'Rythmologie, j’écoute.', avis: { rousseau: ['rythmo', 'sonde', 'pm'], dumont: ['dai'], blanc: ['rdv'] } },
    interv: { nom: 'Salle de coronarographie', svc: 'cardio', dit: 'Salle de coro, bonjour.', avis: { perrin: ['coro'], dumont: ['coro'], fournier: ['coro'] } },
    neuro: { nom: 'Neurologie vasculaire', svc: 'cardio', dit: 'Neurovasculaire, vite, dis-moi tout.', avis: { blanc: ['avc'] } },
    geri: { nom: 'Gériatrie', svc: 'cardio', dit: 'Équipe mobile de gériatrie, bonjour.', avis: { fournier: ['geri'] } },
    ophta: { nom: 'Ophtalmologie', svc: 'cardio', dit: 'Ophtalmologie, bonjour.', avis: { rousseau: ['ophta'] } },
    infectio: { nom: 'Infectiologie', svc: 'pneumo neuro pedia', dit: 'Infectiologie, j’écoute.', avis: { prevost: ['atyp'], diallo: ['quadri'], marchand: ['amox', 'duree'], jade: ['atb', 'adapt', 'duree'] } },
    ars: { nom: 'ARS et centre antituberculeux', svc: 'pneumo', dit: 'Veille sanitaire, bonjour.', avis: { prevost: ['do'], diallo: ['do', 'clat'] } },
    endo: { nom: 'Endoscopie bronchique', svc: 'pneumo', dit: 'Salle d’endoscopie, bonjour.', avis: { noel: ['fibro'] } },
    onco: { nom: 'Oncologie', svc: 'pneumo', dit: 'Oncologie, bonjour.', avis: { noel: ['rcp'] } },
    ortho: { nom: 'Chirurgie orthopédique', svc: 'pneumo', dit: 'Orthopédie, oui ?', avis: { mathieu: ['ortho'] } },
    ophtap: { nom: 'Ophtalmologie', svc: 'pneumo neuro', dit: 'Ophtalmologie, bonjour.', avis: { diallo: ['yeux'], saidi: ['yeux'] } },
    neurochir: { nom: 'Neurochirurgie', svc: 'neuro', dit: 'Neurochirurgie, je t’écoute.', avis: { roussel: ['sauve'], marchand: ['breche'] } },
    orl: { nom: 'ORL', svc: 'neuro', dit: 'ORL, bonjour.', avis: { marchand: ['orl', 'audio', 'breche'] } },
    orthoph: { nom: 'Orthophonie', svc: 'neuro', dit: 'Orthophonie, bonjour.', avis: { roussel: ['deglut', 'ortho'], saidi: ['deglut'], hubert: ['deglut'], collin: ['deglut'] } },
    smr: { nom: 'Centre de rééducation', svc: 'neuro', dit: 'Admissions du centre de rééducation, bonjour.', avis: { roussel: ['ssr'], saidi: ['smr'] } },
    csep: { nom: 'Centre expert de la SEP', svc: 'neuro', dit: 'Centre de ressources et de compétences, bonjour.', avis: { chevalier: ['fond'] } },
    chirth: { nom: 'Chirurgie thoracique', svc: 'neuro', dit: 'Chirurgie thoracique, oui ?', avis: { hubert: ['fond'] } },
    uro: { nom: 'Urologie', svc: 'neuro', dit: 'Urologie, bonjour.', avis: { chevalier: ['uro'] } },
    chirped: { nom: 'Chirurgie pédiatrique', svc: 'pedia', dit: 'Chirurgie pédiatrique, bonjour.', avis: { raphael: ['bloc', 'report'], noah: ['fendre', 'apon', 'rdv'] } },
    anesth: { nom: 'Anesthésie', svc: 'pedia', dit: 'Anesthésie, je t’écoute.', avis: { raphael: ['report', 'surv'], noah: ['antalg'] } },
    cardped: { nom: 'Cardiologie pédiatrique', svc: 'pedia', dit: 'Cardiopédiatrie, bonjour.', avis: { sacha: ['echo', 'ig2', 'suivi'] } },
    diabped: { nom: 'Diabétologie pédiatrique', svc: 'pedia', dit: 'Équipe de diabétologie, bonjour.', avis: { zoe: ['educ', 'sc', 'capteur'] } },
    hepato: { nom: 'Hépatologie', svc: 'interne', dit: 'Hépatologie, je t’écoute.', avis: { roux: ['hepato'] } },
    pneumo: { nom: 'Pneumologie', svc: 'interne', dit: 'Pneumologie, bonjour.', avis: { gauthier: ['pneumo', 'thoraco'], lambert: ['rehab'] } },
    rea: { nom: 'Réanimation', dit: 'Réanimation, dis-moi tout.', avis: { roux: ['reachoc'], lambert: ['vni'], rousseau: ['sonde'], fournier: ['oapttt'], belkacem: ['drain'], dumont: ['choc'], robert: ['grave'], mathieu: ['reper'], leclerc: ['urg'], prevost: ['reatr', 'dt', 'surv'], diallo: ['hemo'], noel: ['crise'], roussel: ['sauve'], saidi: ['intub', 'surv'], marchand: ['coma'], hubert: ['intub', 'surv'], collin: ['urg'], leo: ['ohd', 'surv'], jade: ['urg'], zoe: ['osmo', 'kurg'], noah: ['apon'] } },
    social: { nom: 'Assistante sociale', dit: 'Service social, bonjour.', avis: { robin: ['aides'], gauthier: ['pro'], diallo: ['social'], noel: ['amiante'], roussel: ['info'], saidi: ['smr'], zoe: ['pai'] } },
    labo: { nom: 'Laboratoire', dit: 'Laboratoire, bonjour. Tu cherches quel résultat ?' },
    imagerie: { nom: 'Imagerie', dit: 'Imagerie, bonjour. Quel patient, quel examen ?' },
  };
  const numeros = S => Object.fromEntries(Object.entries(TEL).filter(([, t]) => !t.svc || t.svc.split(' ').includes(S.service)));
  const ALIAS = { leo: 'leo|moreau', raphael: 'raphael|rafael|dubois', jade: 'jade|lambert', sacha: 'sacha|sasha|bonnet', zoe: 'zoe|perrin', noah: 'noah|noa|bernard', roussel: 'roussel|roussell?e?|rousselle', saidi: 'saidi|said', marchand: 'marchand|marchant', hubert: 'hubert|huber', chevalier: 'chevalier|chevallier', collin: 'collin|colin', robert: 'robert|rober', mathieu: 'mathieu|matthieu|mattieu', leclerc: 'leclerc|le clerc|leclair|leclere?', prevost: 'prevost|prevot|prevo', diallo: 'diallo|dialo|djallo', noel: 'noel', perrin: 'perrin|perin|perain', rousseau: 'rousseau|rousso|rouseau', blanc: 'blanc|blanche?', fournier: 'fournier|fournie', belkacem: 'belkacem|belkasem|belkassem|belcacem', dumont: 'dumont|dumon', roux: 'roux|roue?s?|rou', lemaire: 'lemaire|le maire|lemere', gauthier: 'gauthier|gautier|gotier|gauthiez', lambert: 'lambert|lamber', vidal: 'vidal|vidale', robin: 'robin|robins' };
  const IMAGES = /scanner|radio|echo|imagerie|irm/, N = x => NLP.normalize(x);
  const nom = (S, k) => shortName(byIdSafe(Hopital.D(S, k).base)), F = (S, k) => Hopital.sexe(S, k) === 'F', il = (S, k) => (F(S, k) ? 'elle' : 'il'), Il = (S, k) => (F(S, k) ? 'Elle' : 'Il');

  // Patients cités : par le nom ou par la chambre
  function cites(S, texte) {
    const n = N(texte), l = [];
    for (const k in S.p) { const ch = Hopital.D(S, k).ch; if (new RegExp(`\\b(${ALIAS[k] || k})\\b`).test(n) || new RegExp(`\\b(chambre|lit|la|le|au) ${ch}\\b(?! ?(mg|g|l|ui|litres?|h|heures?|jours?|ans)\\b)|^${ch}$`).test(n)) l.push(k); }
    return l;
  }
  // Retire « pour M. Roux » d'une phrase pour ne garder que l'ordre
  function sansNom(S, k, texte) {
    const ch = Hopital.D(S, k).ch, noms = (ALIAS[k] || k).split('|').sort((a, b) => b.length - a.length).join('|').replace(/[eiaco]/g, l => ({ e: '[eéèêë]', i: '[iï]', a: '[aà]', c: '[cç]', o: '[oô]' }[l])); // le texte a encore ses accents
    return String(texte).replace(new RegExp(`(^|[\\s,;:(])((pour|de|à|a|chez|concernant|au sujet de)\\s+)?((m|mr|mme)\\.?|monsieur|madame)?\\s*\\b(${noms})(?![\\p{L}])\\s*[,:]?`, 'giu'), '$1 ').replace(new RegExp(`((pour|dans|de|à)\\s+)?(la |le |au )?(chambre|lit)\\s+${ch}\\b\\s*[,:]?`, 'gi'), ' ').replace(/\s+/g, ' ').replace(/^[\s,;:.]+/, '').trim();
  }
  const POLI = /\b(bonjour|salut|bonsoir|coucou|hello|s il te plait|s il vous plait|stp|svp|merci( beaucoup| bien)?|camille|nour|docteur|morel|keller|lou|benali|alix|sorel|charlie|vasseur|dominique)\b/g;
  const DEMANDE = /^(et |alors |dis moi |tu sais |donne moi |rappelle moi |je voudrais savoir |je veux savoir )*(quels?|quelles?|combien|est ce|comment|c est quoi|qu est ce|qui|ou|quand|pourquoi|a t|as tu|tu as|y a t|il a|elle a|il est|elle est|les?|la|ses?|sa|des nouvelles|donne moi|dis moi|rappelle)\b/;
  const AGIR = /\b(surveill\w*|control\w*|prend(s|re)?|pren\w*|met\w*|mets|objectif\w*|baiss\w*|augment\w*|donn(e|er|es|ez) (lui|du|de|un|une)|prescri\w*|arret\w*|demand\w*|fai(s|re)|commenc\w*|debut\w*|introdui\w*)\b/;
  const constantes = v => `tension ${Math.round(v.pas / 10)}/${Math.round(v.pad / 10)}, pouls ${v.fc}, saturation ${v.spo2} %, fréquence respiratoire ${v.fr}, température ${String(v.temp).replace('.', ',')}${v.gcs < 15 ? `, Glasgow ${v.gcs}` : ''}`;
  const attendus = (S, k) => S.p[k].res.filter(r => !Hopital.pretes(S, k).includes(r));
  const quand = (S, r) => { const t = r.at - (S.jour - 1) * 1440; return t <= Hopital.FIN ? `vers ${Hopital.heure(t)}` : 'demain matin'; };
  const FAIT = /\b(as|a|ont|avez) (tu |il |elle |t il |t elle |on )?(bien |deja |enfin )?(ete )?(faite?s?|eue?s?|recue?s?|passee?s?|donnee?|commencee?|lancee?|branchee?)\b|\b(a|ont) ete \w+ee?s?\b/;
  const VEUT = /\b(peux|pourrais|pouvez|peut on|on peut|on pourrait|pourrait on|voudrais|veux|faudrait|faut)\b/;
  const inquiete = ({ v, alerte }, s) => alerte || v.spo2 < (s ? 92 : 90) || v.fr >= (s ? s.fr : 25) || v.pas < (s ? s.pas : 100) || v.fc >= (s ? s.fc : 110) || v.temp >= 38.5 || v.gcs < 15; // ce qu'un·e infirmier·e signale d'après les constantes
  const parti = (S, k) => `${nom(S, k)} n’est plus dans le service. ${S.p[k].fin}`;

  // Point sur les examens d'un patient
  function examens(S, k) {
    const nv = Hopital.nonLus(S, k), at = attendus(S, k), l = [];
    if (nv.length) l.push(`${nv.map(r => r.l).join(', ')} : c’est arrivé, tu peux le lire sur l’ordinateur.`);
    if (at.length) l.push(`En attente : ${at.map(r => `${r.l.toLowerCase()} (${quand(S, r)})`).join(', ')}.`);
    if (!l.length) l.push(Hopital.pretes(S, k).length ? 'Rien de nouveau. Tu as déjà tout lu.' : 'Aucun examen en cours pour l’instant.');
    return l;
  }

  function infirmier(S, texte, memo) {
    const n = N(texte), l = cites(S, texte), nu = n.replace(POLI, ' ').replace(/\s+/g, ' ').trim(), R = (...dit) => ({ dit: dit.flat() });
    if (l.length === 1) memo.k = l[0];
    if (!nu) return R(/merci/i.test(texte) ? 'Avec plaisir.' : 'Bonjour ! De qui veux-tu parler ?');
    if (/^(au revoir|a plus tard|a tout a l heure|bonne journee|c est tout|rien)/.test(nu)) return { dit: ['À tout à l’heure.'], fin: true };
    const appels = Object.keys(S.p).filter(k => Hopital.appel(S, k));
    // Questions sur tout le service
    if (!l.length || l.length > 1) {
      if (/\b(qui|lequel|laquelle)\b.*\b(appel\w*|sonn\w*|bip\w*)\b|\bappels?\b.*\b(en cours|attente|manque)|pourquoi.*\bappel/.test(nu)) { if (appels.length === 1) memo.k = appels[0]; return R(appels.length ? appels.map(k => `${nom(S, k)}, chambre ${Hopital.D(S, k).ch} : « ${Hopital.appel(S, k).txt} »`) : 'Personne pour l’instant, tout est calme.'); }
      if (/\b(en premier|priorit\w*|urgent\w*|va mal|vont mal|le plus grave|t inquiet\w*|commence\w* par)\b/.test(nu)) {
        if (S.mode === 'reel') return R('C’est à toi de décider. Je peux te donner les transmissions ou les constantes de chacun, si tu veux.');
        const g = Object.keys(S.p).filter(k => Hopital.present(S.p[k]) && (Hopital.appel(S, k) || inquiete(Hopital.D(S, k).jour(S.p[k], S.jour), Hopital.D(S, k).seuils)));
        return R(g.length ? `Je passerais d’abord voir ${g.map(k => nom(S, k)).join(', ').replace(/, ([^,]*)$/, ' et $1')}. Je ne ${g.length > 1 ? 'les' : F(S, g[0]) ? 'la' : 'le'} trouve pas bien.` : 'Personne d’instable d’après les constantes. Ça ne dispense pas de passer voir tout le monde.');
      }
      if (/\b(transmissions?|nouvelles|quoi de neuf|cette nuit|la nuit|tour|tout le monde|tous les patients|les patients)\b/.test(nu)) return { dit: ['Je te fais les transmissions de tout le monde.'], act: 'transmissions' };
      if (/\bresultats?\b|\bbilans?\b/.test(nu) && !AGIR.test(nu) && !memo.k) { const a = Object.keys(S.p).filter(k => Hopital.present(S.p[k]) && Hopital.nonLus(S, k).length); return R(a.length ? `Des résultats sont arrivés pour ${a.map(k => nom(S, k)).join(', ')}.` : 'Pas de nouveau résultat.'); }
      if (l.length > 1) return R('Un patient à la fois, s’il te plaît : je ne veux pas me tromper. Par qui on commence ?');
    }
    // Réponse à un appel en cours, sans redire le nom
    if (!memo.k && appels.length === 1 && /^(oui|non|ok|d accord|vas y)\b/.test(nu)) memo.k = appels[0];
    const k = memo.k;
    if (!k) { memo.attente = texte; return R('Pour quel patient ?'); }
    const p = S.p[k], d = Hopital.D(S, k), reste = sansNom(S, k, texte), r = N(reste).replace(POLI, ' ').replace(/\s+/g, ' ').trim();
    if (!Hopital.present(p)) { memo.k = null; memo.attente = null; return R(parti(S, k)); }
    if (!r || /^(pour|c est pour|c est|de|a) ?(elle|lui)?$/.test(r)) { if (memo.attente) { const t = memo.attente; memo.attente = null; return donne(S, k, t); } return R(`Oui, ${nom(S, k)}. Tu veux ses nouvelles, ou que je lui fasse quelque chose ?`); }
    memo.attente = null;
    const x = d.jour(p, S.jour), question = DEMANDE.test(r) || /\?\s*$/.test(texte), ordre = AGIR.test(r);
    if (/\b(que faire|quoi faire|je fais quoi|qu est ce que je (fais|dois)|tu en penses quoi|ton avis|quel (est le )?diagnostic|tu ferais quoi|qu est ce qu (il|elle) a\b)/.test(r)) return R(`Ça, c’est à toi de voir. ${equipe(S).senior.voix === 'f' ? 'La' : 'Le'} ${equipe(S).senior.nom} est dans le bureau des médecins si tu veux en discuter.`);
    if (/\b(pourquoi|tu)\b.*\bappel\w*/.test(r) && question) return R(Hopital.appel(S, k) ? `« ${Hopital.appel(S, k).txt} »` : `Je ne t’ai pas appelé·e pour ${F(S, k) ? 'elle' : 'lui'}.`);
    if (!ordre && /\b(constantes|parametres|tension|pouls|frequence|saturation|satur\w*|temperature|fievre|glasgow|scope)\b/.test(r) && (question || r.split(' ').length <= 3)) return R(`Ce matin : ${constantes(x.v)}.`);
    if (question && FAIT.test(r)) return R(examens(S, k), faits(S, k));
    if (question && !/\best ce qu on (peut|pourrait)\b/.test(r) && /\b(deja|(est|sont|a|ont) (elles? |ils? |bien |ete |t (il|elle) (ete )?)*(faite?s?|pretes?|arrivee?s?|partie?s?|revenue?s?|lancee?s?|commencee?s?|donnee?s?|en place|recue?s?))\b/.test(r) || (/\b(resultats?|bilans?|examens?|prise de sang)\b/.test(r) && !ordre)) return R(examens(S, k), faits(S, k));
    if (!ordre && /\b(traitements?|medicaments?|ordonnance|prend|pris|recoit|en cours)\b/.test(r)) return R(`À l’arrivée : ${d.ttt.filter((_, i) => !p.arr.includes(i)).map(t => t.replace(/\.$/, '')).join(' ; ') || 'plus rien'}.`, faits(S, k));
    if (/\b(comment (va|vont|ca va|il va|elle va|s est|a t)|nouvelles|transmissions?|cette nuit|la nuit|dormi|quoi de neuf|va comment|parle moi|raconte)\b/.test(r) || /^(comment|ca) (va|se sent)/.test(r)) return R(x.tr, S.p[k].v[S.jour] == null ? 'Tu n’es pas encore passé·e à son chevet aujourd’hui.' : []);
    if (question && /\b(allergi\w*|poids|pese|taille|antecedents?|age|motif|pourquoi (il|elle) est|dossier)\b/.test(r)) return R('Tout est dans son dossier, au pied du lit ou sur l’ordinateur.');
    // Une question ne prescrit jamais, sauf si elle demande vraiment (« tu peux… ? », « on pourrait… ? »)
    if (question && !VEUT.test(r) && !(ordre && !/\?\s*$/.test(texte))) {
      if (/\b(va|vont|mieux|bien|mal|mang\w*|boi\w*|respir\w*|confus\w*|parl\w*|conscien\w*|reveill\w*|dor\w*|doul\w*|etat|comment)\b/.test(r)) return R(x.tr);
      const z = essai(S, k, reste); if (z.bien.length || z.mal.length || z.ex || /\b(oxygene|o2|litres?|prend|sous|poids|anticoagul\w*|antibio\w*)\b/.test(r)) return R(`À l’arrivée : ${d.ttt.filter((_, i) => !p.arr.includes(i)).map(t => t.replace(/\.$/, '')).join(' ; ') || 'aucun traitement'}.`, faits(S, k), z.bien.length || z.ex ? 'Si tu veux que je le fasse, dis-le-moi clairement.' : []);
      return R('Là, je ne sais pas te répondre. Regarde dans son dossier, ou va voir directement à son chevet.');
    }
    return donne(S, k, reste);
  }
  const faits = (S, k) => { const l = Hopital.D(S, k).ordres.filter(o => S.p[k].f[o.id] && !o.exam).map(o => o.l.toLowerCase()); return l.length ? [`Déjà en place : ${l.join(', ')}.`] : []; };
  function donne(S, k, t, force) {
    const r = Hopital.ordre(S, k, t, force);
    if (r.compris) return { dit: r.dit, k, ordre: true, min: 4 };
    return { dit: [`Pour ${nom(S, k)}, je n’ai pas compris. Précise le médicament, l’examen ou l’avis que tu veux.`], k, rate: t };
  }

  // Le senior discute une proposition sans rien prescrire : on l'essaie sur une copie de la semaine
  function essai(S, k, t) {
    const Z = Hopital.relie(JSON.parse(JSON.stringify({ ...S, saves: {} }))), a = S.p[k], r = Hopital.ordre(Z, k, t), b = Z.p[k];
    return { dit: r.dit, bien: Object.keys(b.f).filter(i => !a.f[i]), mal: Object.keys(b.e).filter(i => !a.e[i]), ex: b.res.length - a.res.length };
  }
  const manque = (S, k) => Hopital.D(S, k).ordres.filter(o => (o.de || 1) <= S.jour && o.lim <= S.jour && !S.p[k].f[o.id] && (!o.si || o.si(S.p[k], S.jour))).sort((a, b) => (b.crit ? 1 : 0) - (a.crit ? 1 : 0) || b.pts - a.pts);
  function senior(S, texte, memo) {
    const n = N(texte), l = cites(S, texte), nu = n.replace(POLI, ' ').replace(/\s+/g, ' ').trim(), R = (...dit) => ({ dit: dit.flat() });
    if (l.length > 1) return R('Un patient à la fois. Lequel t’inquiète le plus ?');
    if (l.length) memo.k = l[0];
    if (/^(au revoir|a plus tard|bonne journee|c est tout)/.test(nu) || (!nu && /merci/i.test(texte))) return { dit: ['Tiens-moi au courant.'], fin: true };
    if (!nu && !memo.k) return R('Bonjour. De quel patient veux-tu me parler ?');
    const k = memo.k; if (!k) return R('De quel patient me parles-tu ?');
    if (!Hopital.present(S.p[k])) { memo.k = null; return R(parti(S, k)); }
    const t = sansNom(S, k, texte), r = N(t).replace(POLI, ' ').replace(/\s+/g, ' ').trim(), d = Hopital.D(S, k), nv = memo.vu !== k; memo.vu = k; const min = nv ? 5 : 2;
    if (!r) return { dit: [`${nom(S, k)}, chambre ${d.ch}. Résume-moi la situation, puis dis-moi ce que tu proposes.`], min };
    // Demande d'aide : en Réel il fait réfléchir ; en Entraînement, des indices de plus en plus précis
    if (/\b(que faire|quoi faire|je fais quoi|qu est ce que (je|tu|on|vous)|qu est ce qu (il|elle|on)|aide\w*|indices?|oubli\w*|manque\w*|conseil\w*|ton avis|votre avis|t en penses|en penses tu|en pensez vous|tu ferais|bloque\w*|perdue?|je ne sais pas|je sais pas|autre chose|c est (bon|suffisant|complet))\b/.test(r) && !AGIR.test(r.replace(/qu est ce que je (fais|dois faire)|je fais quoi|que faire|quoi faire|dois je faire/g, ''))) {
      if (S.mode === 'reel') return { dit: ['Je ne vais pas le faire à ta place. Reprends trois choses : ses constantes, son traitement d’arrivée, et les examens qui manquent. Puis propose-moi un plan.'], min };
      const o = manque(S, k)[0]; if (!o) return { dit: ['Pour aujourd’hui, je n’ai rien à ajouter. Continue de surveiller.'], min };
      memo.ind = memo.ind || {}; const c = `${k}:${o.id}`, niv = memo.ind[c] = (memo.ind[c] || 0) + 1;
      if (niv === 1) return { dit: [o.stop ? 'Relis son traitement d’arrivée : quelque chose ne va plus avec la situation d’aujourd’hui.' : o.exam ? 'Il te manque un examen. Qu’est-ce qui changerait ta prise en charge ?' : 'Il te manque un traitement ou une mesure simple. Pense à ce qui peut lui arriver dans les prochains jours.', 'Si tu bloques, redemande-moi.'], min };
      return { dit: niv === 2 ? [o.pq, 'Donc ?'] : [`${o.l}. ${o.pq}`], min };
    }
    const z = essai(S, k, t), dit = [], lib = i => d.ordres.concat(d.extra || []).find(o => o.id === i);
    for (const i of z.mal) { const e = d.erreurs.find(q => q.id === i); dit.push(S.mode === 'reel' ? `${e.l} : non, là je ne te suis pas. Reprends le dossier avant de prescrire ça.` : `${e.l} : attention. ${e.pq}`); }
    const bons = z.bien.map(lib).filter(Boolean); if (bons.length) dit.push(`${bons.map(o => o.l).join(', ')} : oui, je suis d’accord.`);
    if (!bons.length && !z.mal.length) {
      const s = z.dit.map(q => (q.match(/^Le senior : « (.+) »$/) || [])[1]).filter(Boolean), deja = z.dit.filter(q => /déjà/.test(q));
      if (s.length) dit.push(...s); else if (deja.length) dit.push('C’est déjà fait, très bien. Et ensuite ?'); else if (z.ex > 0) dit.push('Tu peux le demander. Dis-moi surtout ce que tu en attends.');
      else dit.push('D’accord. Et concrètement, qu’est-ce que tu proposes aujourd’hui : un examen, un traitement, quelque chose à arrêter ?');
    } else if (bons.length) dit.push('Rien n’est encore prescrit : écris-le dans le dossier ou dis-le à ' + equipe(S).infirmier.nom + '.');
    return { dit, min, k };
  }

  function accueil(S, texte) {
    const n = N(texte), l = cites(S, texte), R = (...dit) => ({ dit });
    if (l.length) { const k = l[0]; return R(Hopital.present(S.p[k]) ? `${nom(S, k)} : ${Hopital.SERVICES[S.service].loc}, ${etage(S.service)}, chambre ${Hopital.D(S, k).ch}.` : 'Cette personne n’est plus dans le service.'); }
    const autre = Object.entries(Hopital.SERVICES).find(([s, x]) => s !== S.service && n.includes({ cardio: 'cardio', pneumo: 'pneumo', neuro: 'neuro', pedia: 'pediatr' }[s] || N(x.nom))); if (autre) return R(`La ${autre[1].loc} est au ${etage(autre[0])}, mais cette semaine tu es en ${Hopital.SERVICES[S.service].loc}. L’ascenseur te propose de changer : ta semaine ici sera gardée.`);
    if (/\b(bloc|operatoire|chirurgie)\b/.test(n)) return R('Le bloc opératoire est au sous-sol, étage -1. Prends l’ascenseur. Ta semaine reste enregistrée.');
    if (/\b(imagerie|radio\w*|scanners?|irm)\b/.test(n)) return R('L’imagerie est au sous-sol, étage -1. Prends l’ascenseur. Ta semaine reste enregistrée.');
    if (/\b(maternite|accouch\w*|naissance|obstetri\w*|sage femme)\b/.test(n)) return R('La maternité est au 6e étage. Prends l’ascenseur. Ta semaine reste enregistrée.');
    if (/\bdechoc\w*/.test(n)) return R('Le déchocage est au rez-de-chaussée, derrière les urgences. L’ascenseur te le propose avec le bloc et l’imagerie. Ta semaine reste enregistrée.');
    if (/\burgences?\b/.test(n)) return R('Les urgences sont ici, au rez-de-chaussée : la double porte sous le panneau rouge, au fond du hall à droite. Tu y prends une garde, et ta semaine reste enregistrée.');
    if (/\b(medecine interne|cardio\w*|pneumo\w*|neuro\w*|pediatr\w*|service|mes patients|ou (est|sont|je|dois)|etage|ascenseur|bureau|aller|perdue?)\b/.test(n)) return R(`La ${Hopital.SERVICES[S.service].loc} est au ${etage(S.service)}. L’ascenseur est au fond du hall. En sortant, le poste infirmier est tout de suite à droite, et le bureau des médecins au bout du couloir, à gauche.`);
    if (/\b(sortie|sortir|rentrer|partir|fini\w*)\b/.test(n)) return R('La sortie est juste derrière toi. Ta journée se termine quand tu passes les portes.');
    if (/\b(cafe|manger|distributeur|pause|toilettes?)\b/.test(n)) return R('Il y a un distributeur dans le hall, et une machine à café dans le bureau des médecins.');
    if (/\b(merci|au revoir|bonne journ|a plus)/i.test(texte)) return { dit: ['Bonne journée !'], fin: true };
    return R(/\b(bonjour|salut|bonsoir)\b/.test(n) ? 'Bonjour ! Tu cherches un service ou un patient ?' : 'Je ne sais pas te répondre. Je peux t’indiquer un service ou la chambre d’un patient.');
  }

  function telephone(S, qui, texte, memo) {
    const T = TEL[qui], l = cites(S, texte), n = N(texte), R = (...dit) => ({ dit: dit.flat() });
    if (l.length > 1) return R('Un patient à la fois, s’il te plaît.');
    if (l.length) memo.k = l[0];
    if (/^\s*(merci|au revoir|bonne journ|c.est tout)/i.test(texte) && texte.trim().split(/\s+/).length < 6) return { dit: ['Au revoir.'], fin: true };
    const k = memo.k; memo.txt = [memo.txt, texte].filter(Boolean).join('. ');
    if (!k) return R('C’est pour quel patient ?');
    if (!Hopital.present(S.p[k])) { memo.k = null; return R('Je ne le trouve plus dans le service.'); }
    const t = sansNom(S, k, memo.txt), nt = N(t).replace(POLI, ' '), d = Hopital.D(S, k);
    if (qui === 'labo') { const a = attendus(S, k).filter(r => !IMAGES.test(N(r.l))), pr = Hopital.nonLus(S, k).filter(r => !IMAGES.test(N(r.l))); return { dit: [pr.length ? `${pr.map(r => r.l).join(', ')} : c’est validé, tu peux le lire sur l’ordinateur.` : '', a.length ? `En cours : ${a.map(r => `${r.l.toLowerCase()}, ${quand(S, r)}`).join(' ; ')}.` : '', !a.length && !pr.length ? 'Je n’ai aucune demande en cours pour ce patient.' : ''].filter(Boolean), min: 2 }; }
    if (qui === 'imagerie') {
      if (IMAGES.test(nt) || /\btdm\b|\brx\b/.test(nt)) { const z = essai(S, k, N(sansNom(S, k, texte)) ? sansNom(S, k, texte) : t); if (z.ex > 0 && !z.mal.length) { memo.txt = ''; const r = Hopital.ordre(S, k, sansNom(S, k, texte)); if (r.compris) return { dit: r.dit, k, ordre: true, min: 4 }; } }
      const a = attendus(S, k).filter(r => IMAGES.test(N(r.l))); return a.length ? { dit: [`J’ai ${a.map(r => `${r.l.toLowerCase()}, ${quand(S, r)}`).join(' ; ')}.`], min: 2 } : R('Quel examen veux-tu pour ce patient, et pour chercher quoi ?');
    }
    // Un avis se demande avec un contexte : qui, ce qui se passe, ce qu'on attend
    const mots = nt.split(/\s+/).filter(w => w.length > 3 && !/^(pour|patient\w*|avis|bonjour|suis|interne|medecine|cardiologie|rythmologie|appelle|voudrais|veux|avoir|cest|chambre)$/.test(w));
    if (mots.length < 3) return R('Donne-moi le contexte : qui est ce patient, ce qui se passe, et ce que tu attends de moi.');
    const ids = (T.avis || {})[k] || [], dit = []; let ok = false;
    ids.forEach((id, i) => { const o = d.ordres.concat(d.extra || []).find(q => q.id === id); if (!o || S.p[k].f[id]) { if (o && !i) dit.push('Oui, je suis déjà au courant pour ce patient.'); return; } if (i && !new RegExp(o.re).test(nt)) return; if ((o.de || 1) > S.jour || (o.si && !o.si(S.p[k], S.jour))) return; const r = Hopital.ordre(S, k, `Appel, ${T.nom.toLowerCase()} : ${t}`, id); if (r.compris) { ok = true; dit.push(...r.dit); } });
    memo.txt = '';
    if (!dit.length) dit.push(qui === 'rea' ? 'D’après ce que tu me dis, sa place n’est pas chez nous pour le moment. Rappelle tout de suite si ça se dégrade.' : 'Merci pour l’appel. Je n’ai rien à ajouter à ce stade ; rappelle-moi si la situation change.');
    return { dit, k, ordre: ok, min: 5 };
  }

  const repond = (S, qui, texte, memo = {}) => (TEL[qui] ? telephone(S, qui, texte, memo) : { infirmier, senior, accueil }[qui](S, texte, memo));
  return { QUI, TEL, equipe, numeros, repond, donne, cites, sansNom, manque };
})();
