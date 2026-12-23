// L'histoire de l'hôpital : personnages et scènes. Aucun choix n'est « la bonne réponse » d'une grille : chacun a des suites, parfois bien plus tard.
// Scène : id, ch (chapitre), qui (personnage présent), lieu (décor 3D), t (titre), l (répliques : ['qui' ou '' pour le récit, texte]), c (choix).
// Choix : [ce que tu dis, ce qui se passe, { personnage: ± }, { qualité: ± }]. l et t peuvent être une fonction de f (choix déjà faits : f('scène') = 0, 1, 2 ou undefined).
// si(f, r) : condition (choix passés, relations) ; apres: [scène, n] : au moins n scènes jouées depuis celle-là.
const HISTOIRE_CHAPITRES = [
  { nom: 'Premiers jours', grade: 0 }, { nom: 'Prendre ses marques', grade: 1 }, { nom: 'Les nuits d’interne', grade: 2 }, { nom: 'Celui ou celle qu’on suit', grade: 3 }, { nom: 'Une place à soi', grade: 4 },
];
const HISTOIRE_GENS = {
  ines: { nom: 'Inès', role: 'Arrivée le même jour que toi', voix: 'f', base: 20, look: { peau: 1, cheveux: 1, coiffure: 'chignon', tenue: 3, taille: 0, blouse: true } },
  camille: { nom: 'Camille', role: 'Infirmier·e en médecine interne', voix: 'f', base: 15, look: { peau: 0, cheveux: 4, coiffure: 'court', tenue: 0, taille: 1, lunettes: true } },
  morel: { nom: 'Dr Morel', role: 'Senior du service', voix: 'm', base: 10, look: { peau: 0, cheveux: 6, coiffure: 'court', tenue: 5, taille: 2, blouse: true, barbe: true, lunettes: true } },
  malik: { nom: 'Malik', role: 'Brancardier', voix: 'm', base: 15, look: { peau: 3, cheveux: 0, coiffure: 'rase', tenue: 4, taille: 2, barbe: true } },
  dominique: { nom: 'Dominique', role: 'À l’accueil', voix: 'f', base: 20, look: { peau: 2, cheveux: 0, coiffure: 'boucle', tenue: 2, taille: 0, civil: true } },
  arsene: { nom: 'M. Petit', role: 'Patient, 81 ans, ancien horloger', voix: 'm', base: 10, look: { peau: 0, cheveux: 5, coiffure: 'degarni', tenue: 6, taille: 0, civil: true, lunettes: true } },
  sami: { nom: 'Sami', role: 'Externe', voix: 'm', base: 15, look: { peau: 2, cheveux: 0, coiffure: 'boucle', tenue: 1, taille: 1, blouse: true } },
  castan: { nom: 'Mme Castan', role: 'Directrice de l’hôpital', voix: 'f', base: 5, look: { peau: 1, cheveux: 5, coiffure: 'carre', tenue: 7, taille: 1, civil: true } },
};
const HISTOIRE = [
  // ───────── Chapitre 1 : Premiers jours ─────────
  { id: 'badge', ch: 0, qui: 'dominique', lieu: 'accueil', t: 'Le mauvais badge', l: [
    ['', 'Huit heures moins dix. Ta blouse sort du paquet, les plis sont encore dedans.'],
    ['dominique', 'Bonjour, bienvenue ! Voilà ton badge. Il ouvre tout, sauf ce qui t’intéresse.'],
    ['', 'Sur le badge, il y a le nom de quelqu’un d’autre.']],
    c: [['« Je crois que ce n’est pas le mien. »', 'Dominique rit et t’en imprime un neuf. « Tu regardes ce qu’on te donne. Garde cette habitude. »', { dominique: 6 }, { diag: 1 }],
      ['« Pour aujourd’hui, je peux être cette personne. »', 'Dominique éclate de rire. À midi, tout l’accueil connaît la blague. Le badge, lui, mettra trois jours à être corrigé.', { dominique: 9 }, { equipe: 1 }],
      ['Tu ne dis rien et tu files vers le service', 'Les portes s’ouvrent, mais on t’appelle par le mauvais prénom toute la journée.', { dominique: -2 }, { sang: 1 }]] },
  { id: 'cafet', ch: 0, qui: 'ines', lieu: 'cafet', t: 'La table du fond', l: [
    ['', 'À la cafétéria, une autre blouse froissée. Son plateau tremble un peu.'],
    ['ines', 'C’est ton premier jour aussi ? Moi c’est Inès. J’ai dit « bonjour docteur » à un technicien, et « bonjour monsieur » à la cheffe de service.'],
    ['ines', 'On mange ensemble ? Je préfère être nulle à deux.']],
    c: [['« Moi, on m’a donné le badge de quelqu’un d’autre. »', 'Vous riez trop fort, trois tables se retournent. Vous échangez vos numéros.', { ines: 10 }, { ecoute: 1 }],
      ['« Assieds-toi. On s’en sortira. »', 'Elle souffle enfin. « Marché conclu. Le premier qui comprend quelque chose l’explique à l’autre. »', { ines: 9 }, { equipe: 1 }],
      ['« Pardon, je dois réviser. »', 'Elle hoche la tête et sort son téléphone. Tu relis trois fois la même ligne.', { ines: -3 }, { diag: 1 }]] },
  { id: 'chariot', ch: 0, qui: 'camille', lieu: 'couloir', t: 'Au milieu du passage', l: [
    ['', 'Tu lis un dossier debout dans le couloir. Un chariot s’arrête à dix centimètres de tes chaussures.'],
    ['camille', 'Tu es pile là où tout le monde passe. J’ai seize patients et deux mains.']],
    c: [['« Pardon. Je peux t’aider à quelque chose ? »', 'Camille te regarde autrement. « Tu peux répondre à la sonnette du 8 et me dire ce qu’il veut. » C’était un verre d’eau. Tu en as apporté deux.', { camille: 10 }, { equipe: 2 }],
      ['Tu te décales en t’excusant', '« Merci. Le mur de gauche, c’est le mur des externes. » Tu ne sauras jamais si c’était une blague.', { camille: 3 }, {}],
      ['« J’en ai pour deux secondes. »', 'Le chariot attend. Tout le couloir attend. Camille aussi, bras croisés.', { camille: -6 }, { equipe: -1 }]] },
  { id: 'visite', ch: 0, qui: 'morel', lieu: 'chambre', t: 'La question de la visite', l: [
    ['', 'La visite. Huit personnes autour d’un lit, et le silence qui tombe sur toi.'],
    ['morel', 'Et vous, là. Pourquoi est-ce que cette patiente est essoufflée ?'],
    ['', 'Tu l’as lu hier soir. Tu ne le retrouves plus.']],
    c: [['« Je ne sais pas. Je peux chercher et vous répondre cet après-midi. »', 'Un temps. « Bien. J’attends quinze heures. » À quinze heures, tu réponds, et il t’explique la suite pendant vingt minutes.', { morel: 9 }, { diag: 2 }],
      ['Tu tentes une réponse, à voix haute', 'C’est faux, mais pas absurde. « Le raisonnement tient debout. Il lui manque un examen clinique. Venez. »', { morel: 6 }, { diag: 1, sang: 1 }],
      ['Tu regardes Inès', 'Inès répond à ta place, juste. Morel ne dit rien, et c’est pire. Inès te sourit quand même.', { morel: -4, ines: 2 }, {}]] },
  { id: 'brancard', ch: 0, qui: 'malik', lieu: 'couloir', t: 'Le plan que personne ne donne', l: [
    ['malik', 'Toi, tu cherches la radio depuis dix minutes. C’est la troisième fois que tu passes ici.'],
    ['malik', 'Je monte un patient au troisième. Tu pousses avec moi, et je te montre les raccourcis.'],
    ['', 'Tu as un compte rendu à finir.']],
    c: [['« Je pousse. »', 'Deux couloirs, un monte-charge, une porte que personne n’utilise. Malik parle au patient tout le trajet. Tu retiens surtout ça.', { malik: 10 }, { ecoute: 2 }],
      ['« Demain, promis. Tu me montres la radio ? »', '« Au bout, à gauche, et demain je m’en souviendrai. » Il s’en souviendra.', { malik: 4 }, {}],
      ['« Merci, je vais trouver. »', 'Tu trouves. Vingt-cinq minutes plus tard.', { malik: -2 }, { sang: 1 }]] },
  { id: 'arsene1', ch: 0, qui: 'arsene', lieu: 'chambre', t: 'Cinq minutes avec M. Petit', l: [
    ['', 'Dix-huit heures trente. Ta journée est finie. La lumière du 14 est encore allumée.'],
    ['arsene', 'Vous partez ? Bien sûr. Ici tout le monde court. J’étais horloger, vous savez. Je reconnais les gens qui n’ont pas le temps.'],
    ['arsene', 'Vous auriez cinq minutes ?']],
    c: [['Tu t’assieds', 'Il te raconte sa boutique, sa femme, et une montre jamais réparée. Au bout de vingt minutes, il dit : « Au fait, je n’ai pas osé le dire au docteur, mais j’ai du mal à avaler. » Tu le transmets.', { arsene: 14, morel: 3 }, { ecoute: 3 }],
      ['« Je repasse demain matin, avant la visite. »', 'Tu y es à huit heures. Il t’attendait, coiffé. « Une personne à l’heure. »', { arsene: 9 }, { ecoute: 1 }],
      ['« Je préviens l’équipe de nuit que vous voulez parler. »', 'Il hoche la tête. « C’est gentil. » Il éteint la lumière.', { arsene: 1, camille: 2 }, {}]] },
  { id: 'etiquette', ch: 0, qui: 'camille', lieu: 'couloir', t: 'La mauvaise étiquette', apres: ['chariot', 1], l: [
    ['', 'Tu ranges des bilans. Une feuille porte l’étiquette de la 11, mais ce sont les résultats de la 12. C’est toi qui l’as collée ce matin.'],
    ['', 'Personne n’a encore rien vu. Camille passe à côté de toi.'],
    ['camille', 'Ça va ? Tu as une drôle de tête.']],
    c: [['« J’ai interverti deux étiquettes. Il faut vérifier que rien n’a été fait avec. »', 'Vous vérifiez ensemble, en quatre minutes. Rien n’avait été donné. Camille : « Tout le monde se trompe. Le dire tout de suite, c’est plus rare. » Vous le déclarez.', { camille: 10, morel: 3 }, { equipe: 2, sang: 1 }],
      ['Tu corriges sans rien dire', 'Tu recolles la bonne étiquette. Ton cœur met une heure à ralentir. Tu ne sauras pas si quelqu’un a lu la feuille avant.', {}, { sang: -1 }],
      ['« Rien. Je vais demander un truc à Inès. »', 'Inès blêmit : « Va le dire à Camille, je viens avec toi. » Vous y allez à deux.', { ines: 4, camille: 5 }, { equipe: 1 }]] },
  { id: 'bilan1', ch: 0, qui: 'morel', lieu: 'bureau', t: 'La porte fermée', si: (f, r, n) => n >= 6, l: [
    ['morel', 'Asseyez-vous. Ce n’est pas une convocation, c’est un café.'],
    ['morel', (f) => f('visite') === 2 ? 'Le premier jour, vous avez regardé votre voisine plutôt que moi. J’aimerais entendre ce que vous pensez, même si c’est faux.' : 'Le premier jour, vous avez répondu sans vous cacher. Continuez.'],
    ['morel', 'Qu’est-ce qui vous fait le plus peur, ici ?']],
    c: [['« Faire du mal à quelqu’un. »', '« Moi aussi. Depuis trente et un ans. C’est ce qui me fait relire mes ordonnances. »', { morel: 8 }, { diag: 1 }],
      ['« Ne jamais en savoir assez. »', '« Vous n’en saurez jamais assez. Apprenez plutôt qui appeler. »', { morel: 7 }, { equipe: 1 }],
      ['« Rien de particulier. »', 'Il te regarde un moment. « On en reparlera. »', { morel: -1 }, {}]] },

  // ───────── Chapitre 2 : Prendre ses marques ─────────
  { id: 'etiquette2', ch: 1, qui: 'camille', lieu: 'cafet', t: (f) => f('etiquette') === 1 ? 'Ce que Camille a vu' : 'Un café pour toi', si: f => f('etiquette') !== undefined, apres: ['etiquette', 2], l: (f) => f('etiquette') === 1 ? [
    ['camille', 'L’étiquette de la 11, l’autre jour. Il y en avait une autre dessous.'],
    ['camille', 'Il ne s’est rien passé. Mais si ça avait été une transfusion, je l’aurais découvert en regardant le patient.'],
    ['', 'Le café refroidit entre vous deux.']] : [
    ['camille', 'Une nouvelle a fait une erreur ce matin. Je lui ai raconté la tienne, sans dire que c’était toi. Elle est venue me voir dans la minute.'],
    ['camille', 'Tu vois, ça sert.']],
    c: [['« Tu as raison. J’ai eu peur, et je n’ai rien dit. »', 'Camille pousse le sucre vers toi. « Maintenant tu sais à quoi ressemble la peur. La prochaine fois, tu viens avec. »', { camille: 9 }, { equipe: 2 }],
      ['« Comment tu fais, toi, quand ça t’arrive ? »', 'Camille raconte une erreur vieille de dix ans, avec l’heure exacte et le numéro de la chambre.', { camille: 8 }, { ecoute: 2 }],
      ['« C’est du passé. »', '« Oui », dit Camille. La pause se termine un peu plus tôt que prévu.', { camille: -5 }, {}]] },
  { id: 'ines2', ch: 1, qui: 'ines', lieu: 'vestiaire', t: 'Inès ne remet pas sa blouse', l: [
    ['', 'Le vestiaire, sept heures quarante. Inès est assise, sa blouse sur les genoux.'],
    ['ines', 'Je n’ai pas dormi. Encore. Je me demande si je ne vais pas arrêter.'],
    ['ines', 'Ne le dis à personne.']],
    c: [['Tu t’assieds et tu la laisses parler', 'Ça dure un quart d’heure. Vous arrivez en retard, et personne n’en meurt. « Merci de ne pas m’avoir donné de conseils. »', { ines: 11, morel: -1 }, { ecoute: 3 }],
      ['« Tu en as parlé à quelqu’un dont c’est le métier ? Je peux venir avec toi. »', 'Elle dit non, puis, à midi, « d’accord ». Tu l’attends dans le couloir du service de santé des étudiants.', { ines: 10 }, { ecoute: 2, equipe: 1 }],
      ['« Ça va passer, on est tous fatigués. »', '« Sûrement. » Elle remet sa blouse. Pendant deux semaines, elle te répond par des phrases courtes.', { ines: -6 }, { ecoute: -1 }]] },
  { id: 'arsene2', ch: 1, qui: 'arsene', lieu: 'chambre', t: 'M. Petit revient', apres: ['arsene1', 2], l: [
    ['', (f) => f('arsene1') === 2 ? 'M. Petit est de retour dans le service. Il te reconnaît à peine.' : 'M. Petit est de retour dans le service. En te voyant, il remonte sa montre.'],
    ['arsene', 'Ils ont regardé dans mon œsophage. Depuis, on me parle très gentiment. Trop.'],
    ['arsene', 'Vous, vous me diriez si c’était grave ?'],
    ['', 'Tu as lu le compte rendu ce matin. L’annonce est prévue avec le Dr Morel, demain.']],
    c: [['« Les résultats, c’est le Dr Morel qui vous les donnera. Mais je vois que l’attente est dure. Voulez-vous qu’on lui demande de venir aujourd’hui ? »', 'Morel vient à dix-sept heures. Il s’assoit. M. Petit demande que tu restes.', { arsene: 12, morel: 5 }, { ecoute: 3 }],
      ['« Ne vous inquiétez pas, tout ira bien. »', 'Il te tapote la main. Le lendemain, après l’annonce, il ne te regarde pas.', { arsene: -9 }, { ecoute: -2 }],
      ['« Je ne peux rien dire. »', '« Donc il y a quelque chose. » Il se tourne vers la fenêtre. La nuit sera longue.', { arsene: -3 }, {}]] },
  { id: 'ascenseur', ch: 1, qui: 'malik', lieu: 'ascenseur', t: 'Entre deux étages', l: [
    ['', 'Six personnes dans l’ascenseur, dont deux en vêtements de ville.'],
    ['malik', 'Au fait, la dame du 9, celle qui a fait la crise ce matin, c’est la boulangère de la rue Haute, non ?'],
    ['', 'Une des deux personnes lève les yeux.']],
    c: [['« On en parle là-haut ? »', 'Malik comprend tout de suite. À l’étage : « Merci. Je connais tout le monde ici, j’oublie que tout le monde me connaît. »', { malik: 6 }, { equipe: 2 }],
      ['Tu changes de sujet', '« Il a plu toute la nuit, non ? » Malik fronce les sourcils, puis rougit jusqu’aux oreilles.', { malik: 5 }, { sang: 1 }],
      ['Tu ne dis rien', 'Le lendemain, la fille de la patiente demande pourquoi on le sait déjà au marché. Malik prend le blâme, seul.', { malik: -5 }, { equipe: -1 }]] },
  { id: 'remarque', ch: 1, qui: 'ines', lieu: 'couloir', t: 'Une remarque', l: [
    ['', 'Un médecin de passage s’arrête devant Inès. « Avec ce sourire, vous devriez plutôt faire l’accueil. » Deux personnes rient. Pas elle.'],
    ['', 'Il est déjà en train de s’éloigner.']],
    c: [['« Elle vient de trouver le diagnostic que tout le monde cherchait. »', 'Il se retourne, cherche une réponse, n’en trouve pas. Inès : « Je n’avais pas besoin qu’on me défende. Mais merci. »', { ines: 9 }, { sang: 2 }],
      ['Tu attends qu’il parte, puis tu demandes à Inès ce qu’elle veut faire', 'Elle veut l’écrire, et qu’il y ait une trace. Vous rédigez le signalement à deux, avec la date, l’heure et les témoins.', { ines: 11 }, { ecoute: 2, equipe: 1 }],
      ['Tu regardes ailleurs', 'Le soir, elle dit : « Tu as entendu, pourtant. » Tu n’as rien à répondre.', { ines: -10 }, { equipe: -1 }]] },
  { id: 'deces', ch: 1, qui: 'camille', lieu: 'couloir', t: 'Le lit vide', l: [
    ['', 'Le lit du 6 est fait au carré. Hier, tu y avais passé une demi-heure.'],
    ['camille', 'Elle est partie à quatre heures. C’était calme. Sa fille était là.'],
    ['camille', 'C’est la première fois que tu perds quelqu’un ici ?']],
    c: [['« Oui. Je ne sais pas quoi faire de ça. »', '« Rien, pour l’instant. Viens, on boit quelque chose. » Camille te raconte qui elle était avant d’être le 6.', { camille: 9 }, { ecoute: 2 }],
      ['« Est-ce que j’ai raté quelque chose ? »', 'Vous rouvrez le dossier avec Morel. Non. Il prend quand même le temps de te le montrer, ligne par ligne.', { camille: 4, morel: 5 }, { diag: 2 }],
      ['« Ça va. J’ai du travail. »', 'Tu travailles très bien toute la journée. C’est dans le bus que ça te rattrape.', { camille: 1 }, { sang: 1 }]] },
  { id: 'photo', ch: 1, qui: 'ines', lieu: 'cafet', t: 'La photo du groupe', l: [
    ['ines', 'Regarde le groupe de la promo. Quelqu’un a posté une photo de la salle de soins.'],
    ['', 'Trois sourires, un café, et derrière, le tableau. On y lit onze noms de patients.'],
    ['ines', 'Il y a cent quarante personnes dans ce groupe.']],
    c: [['Tu écris en privé à la personne qui a posté', 'La photo disparaît en deux minutes. « Oh non. Merci de ne pas l’avoir dit devant tout le monde. » Elle prévient elle-même son service.', { ines: 5 }, { equipe: 2 }],
      ['Tu écris dans le groupe : « On voit le tableau, il faut l’enlever. »', 'Elle est retirée, et l’ambiance avec. Mais plus personne ne photographie un tableau.', { ines: 3 }, { sang: 1 }],
      ['« Quelqu’un va bien le voir. »', 'Quelqu’un l’a vu : une patiente dont le neveu était dans le groupe. Mme Castan réunit toute la promotion.', { ines: -3 }, { equipe: -1 }]] },
  { id: 'staff', ch: 1, qui: 'morel', lieu: 'bureau', t: 'Demain, c’est toi', apres: ['bilan1', 3], l: [
    ['morel', 'Demain, au staff, c’est vous qui présentez. Un dossier, cinq minutes, vingt médecins.'],
    ['morel', 'Lequel prenez-vous ?']],
    c: [['Celui que tu maîtrises le mieux', 'Cinq minutes propres. Une question, une bonne réponse. Morel hoche la tête, ce qui équivaut à une ovation.', { morel: 6 }, { diag: 1, sang: 1 }],
      ['Celui que personne ne comprend', 'Tu dis « je bloque ici ». Trois spécialistes se mettent à discuter entre eux. À la fin, il y a une piste.', { morel: 9 }, { diag: 3 }],
      ['« On le prépare ensemble avec Inès ? »', 'Vous répétez jusqu’à vingt-deux heures. Elle présente l’examen, tu présentes la suite. Morel : « Enfin deux personnes qui s’écoutent. »', { morel: 5, ines: 7 }, { equipe: 2 }]] },

  // ───────── Chapitre 3 : Les nuits d'interne ─────────
  { id: 'potassium', ch: 2, qui: 'ines', lieu: 'couloir', t: 'Le potassium de la 12', l: [
    ['', 'Huit heures cinq. Inès, interne comme toi maintenant, te tire par la manche.'],
    ['ines', 'J’ai oublié de prescrire le potassium de la 12. Le bilan est bas depuis hier soir. Morel arrive.'],
    ['ines', 'Tu dis quoi, toi ?']],
    c: [['« On va voir le patient, on fait un ECG, et on le dit ensemble. »', 'Le patient va bien, le traitement est lancé. Morel écoute, corrige, et passe à la suite. Inès respire.', { ines: 9, morel: 4 }, { equipe: 2, sang: 1 }],
      ['« C’est ton patient. À toi de le dire. »', 'Elle le dit seule, la voix blanche. Morel est juste. Elle ne t’attend pas pour déjeuner.', { ines: -6, morel: 2 }, {}],
      ['« Je le prescris maintenant. On n’en parle pas. »', 'Le patient est traité. Personne ne remarque rien. Inès te serre le bras. L’ordonnance, elle, porte l’heure.', { ines: 5 }, { equipe: -1 }]] },
  { id: 'potassium2', ch: 2, qui: (f) => f('potassium') === 2 ? 'morel' : 'ines', lieu: (f) => f('potassium') === 2 ? 'bureau' : 'couloir', t: (f) => f('potassium') === 2 ? 'L’heure sur l’ordonnance' : 'Trois heures du matin', si: f => f('potassium') !== undefined, apres: ['potassium', 2], l: (f) => f('potassium') === 2 ? [
    ['morel', 'Bilan de la 12 à vingt et une heures. Prescription à huit heures sept. Aucun mot dans le dossier.'],
    ['morel', 'L’oubli, je le comprends. Le silence, non. Qui veut commencer ?']] : f('potassium') === 1 ? [
    ['', 'Trois heures. Tu découvres un bilan anormal, rendu à minuit. Inès l’avait vu passer.'],
    ['ines', 'Je pensais que c’était à toi de le dire. C’est ton patient.'],
    ['', 'Le patient va bien. Entre vous deux, moins.']] : [
    ['', 'Trois heures. Deux urgences en même temps, à deux étages. Ton téléphone sonne avant que tu appelles.'],
    ['ines', 'J’ai vu ton nom sur les deux. Je prends le quatrième, tu prends le deuxième. On se rappelle dans vingt minutes ?']],
    c: [['« C’est ma responsabilité aussi. »', 'La phrase tombe juste. On note, on répare, et la nuit suivante est plus simple.', { ines: 7, morel: 5 }, { equipe: 2 }],
      ['« Mettons une règle : on se dit tout, tout de suite. »', 'Elle tient toujours aujourd’hui. Elle est même affichée dans le bureau des internes.', { ines: 9, morel: 4 }, { equipe: 3 }],
      ['Tu hausses les épaules', 'La conversation s’arrête là. Le malaise, un peu plus tard.', { ines: -5, morel: -3 }, {}]] },
  { id: 'appeler', ch: 2, qui: 'morel', lieu: 'garde', t: 'Le numéro sur le papier', l: [
    ['', 'Ta première nuit seul·e. Avant de partir, le Dr Morel a laissé un papier : « Appelez. Même pour rien. »'],
    ['', 'Quatre heures. Une patiente t’inquiète. Rien de précis : elle n’est « pas comme d’habitude ».']],
    c: [['Tu appelles', '« J’arrive. » Il arrive avec son manteau sur son pyjama. C’était un début de sepsis. « Votre inquiétude, c’est un signe clinique. »', { morel: 11 }, { sang: 2, diag: 1 }],
      ['Tu la réexamines d’abord, puis tu appelles avec des chiffres', 'Fréquence, tension, température, marbrures : tu donnes tout en trente secondes. « Parfait. Commencez, je suis en route. »', { morel: 12 }, { sang: 3 }],
      ['Tu attends six heures pour ne pas le réveiller', 'À six heures, elle va plus mal. Elle s’en sort. Morel ne crie pas : « Le papier disait : même pour rien. »', { morel: -7 }, { sang: -1 }]] },
  { id: 'famille', ch: 2, qui: 'camille', lieu: 'couloir', t: 'La fille du 3', l: [
    ['camille', 'La fille du 3 est dans le couloir. Elle crie que personne ne lui dit rien. Elle a raison, d’ailleurs.'],
    ['camille', 'Tu veux que j’y aille avec toi ?']],
    c: [['« Oui. On l’installe dans un bureau, assise. »', 'Une fois assise, elle ne crie plus. Elle a peur. Vous vérifiez avec son père ce qu’on peut lui dire, puis vous lui expliquez.', { camille: 7 }, { ecoute: 3 }],
      ['Tu y vas seul·e, tout de suite', 'Dix minutes debout, à écouter surtout. À la fin elle dit pardon. Tu dis que ce n’est pas nécessaire.', { camille: 3 }, { ecoute: 2, sang: 1 }],
      ['« Dis-lui que les visites sont à quatorze heures. »', 'Camille y va. Tu entends la suite à travers la porte.', { camille: -8 }, { ecoute: -2 }]] },
  { id: 'arsene3', ch: 2, qui: 'arsene', lieu: 'chambre', t: 'Ce que veut M. Petit', apres: ['arsene2', 3], l: [
    ['', 'M. Petit a maigri. La maladie avance malgré les traitements. Sur la table, une boîte à musique démontée.'],
    ['arsene', 'Mon fils veut qu’on continue tout. Le docteur aussi, un peu. Et moi, on ne m’a pas posé la question.'],
    ['arsene', 'J’aimerais voir mon jardin.']],
    c: [['« Alors je vous la pose. Qu’est-ce qui compte le plus, pour vous, maintenant ? »', 'Le jardin. Ne pas avoir mal. Finir la boîte à musique. Tu l’écris mot pour mot dans le dossier, et l’équipe s’organise autour.', { arsene: 14 }, { ecoute: 3 }],
      ['« Je propose qu’on en parle tous ensemble, avec votre fils. »', 'La réunion est difficile, puis belle. Le fils dit : « Je ne savais pas. » L’équipe mobile de soins palliatifs prépare le retour.', { arsene: 12, morel: 4 }, { equipe: 3 }],
      ['« Il faut garder espoir, M. Petit. »', '« J’en ai, dit-il. Il a la taille d’un jardin. » Il remonte une petite roue dentée, et n’en reparle plus.', { arsene: -4 }, {}]] },
  { id: 'dos', ch: 2, qui: 'malik', lieu: 'vestiaire', t: 'Le dos de Malik', l: [
    ['', 'Malik se tient au casier. Il sourit, mais seulement d’un côté.'],
    ['malik', 'Ce n’est rien. Je pousse des gens toute la journée, je ne vais pas en devenir un.'],
    ['malik', 'Tu ne pourrais pas juste me faire une ordonnance, vite fait ?']],
    c: [['« Je te vois comme n’importe quel patient : on s’assoit et je t’examine. »', 'Vingt minutes. Rien d’inquiétant, mais un arrêt et la médecine du travail. Il râle. Il y va.', { malik: 9 }, { ecoute: 1, diag: 2 }],
      ['« Je t’accompagne à la médecine du travail. »', 'Il obtient un lève-malade pour l’étage, qu’on demandait depuis deux ans.', { malik: 10 }, { equipe: 3 }],
      ['Tu lui fais l’ordonnance', 'Il va mieux trois jours. Puis il ne peut plus se lever, et tout l’étage découvre ce qu’il portait.', { malik: -4 }, { diag: -1 }]] },
  { id: 'enveloppe', ch: 2, qui: 'camille', lieu: 'garde', t: 'L’enveloppe', l: [
    ['', 'Le fils d’un patient guéri te serre la main longtemps. Dans la tienne, il reste une enveloppe. Deux cents euros.'],
    ['camille', 'Hum. Je n’ai rien vu. Enfin si.']],
    c: [['Tu le rattrapes et tu la lui rends', '« Je ne peux pas accepter. Mais écrivez à l’équipe, ça, on le garde. » La carte est toujours punaisée en salle de pause.', { camille: 7 }, { equipe: 1 }],
      ['« On pourrait la mettre dans la cagnotte du service ? »', 'Camille grimace. Vous demandez : non plus, ce n’est pas permis. L’enveloppe repart, avec des excuses et un sourire.', { camille: 3 }, {}],
      ['Tu la gardes pour y réfléchir', 'Tu la rends le lendemain, après une nuit à la regarder. Le fils ne comprend pas pourquoi tu as attendu. Toi non plus.', { camille: -3 }, {}]] },

  // ───────── Chapitre 4 : Celui ou celle qu'on suit ─────────
  { id: 'sami1', ch: 3, qui: 'sami', lieu: 'accueil', t: 'Une blouse trop grande', l: [
    ['', 'Huit heures moins dix. Une blouse aux plis encore marqués attend devant l’accueil.'],
    ['sami', 'Bonjour. Je suis Sami, le nouvel externe. On m’a dit de vous trouver. Je crois que ce badge n’est pas le mien.']],
    c: [['« Garde-le, c’est une tradition. Viens, je te montre les raccourcis. »', (f) => f('brancard') === 0 ? 'Tu lui montres le monte-charge et la porte que personne n’utilise. Au passage, tu salues Malik.' : 'Vous vous perdez deux fois. Il ose rire à la deuxième.', { sami: 10, dominique: 3 }, { equipe: 2 }],
      ['« Tutoie-moi. Et pose toutes les questions, surtout les bêtes. »', 'Il en pose quarante et une le premier jour. Une seule était bête, et c’était la meilleure.', { sami: 9 }, { ecoute: 1 }],
      ['« La visite commence dans trois minutes. Suis-moi. »', 'Il court derrière toi toute la matinée, sans oser demander où sont les toilettes.', { sami: -2 }, {}]] },
  { id: 'sami2', ch: 3, qui: 'sami', lieu: 'couloir', t: 'Sami est tout pâle', apres: ['sami1', 2], l: [
    ['sami', 'Je… non, rien.'],
    ['', 'Il tient une feuille contre lui. Tu connais ce visage.'],
    ['', (f) => f('etiquette') === 1 ? 'C’était le tien, un matin, devant une étiquette recollée.' : 'C’était le tien, un matin, dans ce même couloir.']],
    c: [['Tu lui racontes ta propre étiquette', 'Il écoute, puis tend la feuille. Vous corrigez, vous vérifiez, vous déclarez. Il dormira ce soir.', { sami: 12, camille: 4 }, { equipe: 3 }],
      ['« Quoi que ce soit, on va d’abord vérifier que le patient va bien. »', 'Le patient va bien. Le reste suit, dans l’ordre. Il retiendra l’ordre.', { sami: 9 }, { sang: 2 }],
      ['« Quand tu voudras me le dire, je suis là. »', 'Il revient deux heures plus tard. Deux heures, c’est long pour un patient. Vous en parlez aussi.', { sami: 4 }, { ecoute: 1 }]] },
  { id: 'lettre', ch: 3, qui: 'dominique', lieu: 'accueil', t: 'Un paquet à ton nom', si: f => f('arsene3') !== undefined, apres: ['arsene3', 2], l: (f) => f('arsene3') === 2 ? [
    ['dominique', 'Un monsieur a laissé ça pour toi. Le fils de M. Petit.'],
    ['', 'M. Petit est mort à l’hôpital, au printemps. La boîte à musique est restée en morceaux. Un mot : « Il parlait de son jardin. Il m’a dit que vous aviez toujours été d’une grande gentillesse. »'],
    ['', 'De la gentillesse. Tu relis le mot plusieurs fois.']] : [
    ['dominique', 'Un monsieur a laissé ça pour toi. Le fils de M. Petit.'],
    ['', 'M. Petit est mort chez lui, au printemps, la fenêtre ouverte. La boîte à musique fonctionne. Un mot : « Il l’a finie. Il a dit qu’elle était pour la personne qui avait posé la question. »']],
    c: [['Tu écris au fils', 'Trois lignes, recommencées huit fois. Il répond par une photo du jardin.', { dominique: 4 }, { ecoute: 2 }],
      ['Tu en parles à l’équipe à la pause', 'Chacun avait son souvenir de lui. Malik, la montre. Camille, les compliments. On rit, et pas seulement.', { camille: 5, malik: 5 }, { equipe: 2 }],
      ['Tu la poses dans ta chambre de garde', 'Tu ne dis rien à personne. Les nuits calmes, tu la regardes.', {}, { sang: 1 }]] },
  { id: 'dose', ch: 3, qui: 'morel', lieu: 'bureau', t: 'La dose de Morel', l: [
    ['', 'Une ordonnance du Dr Morel. La dose est dix fois trop forte. Tu la recalcules trois fois. Elle est toujours dix fois trop forte.'],
    ['', 'Rien n’a encore été donné. Morel est au téléphone, l’air épuisé.']],
    c: [['Tu bloques la prescription, puis tu entres dans son bureau', 'Il regarde la feuille longtemps. « Merci. » Le lendemain, au staff, il raconte l’erreur lui-même, avec ton nom et le sien.', { morel: 13 }, { sang: 2, diag: 1 }],
      ['« Vous pouvez relire avec moi ? J’ai un doute sur ce chiffre. »', 'Il voit tout de suite, et blêmit. « Vous n’aviez aucun doute. C’était élégant. »', { morel: 12 }, { ecoute: 1, equipe: 2 }],
      ['Tu corriges la dose toi-même, sans le lui dire', 'Le patient est protégé. Mais Morel refera la même confusion le mois suivant, et ce jour-là c’est la pharmacie qui l’arrêtera.', { morel: -4 }, { equipe: -1 }]] },
  { id: 'noel', ch: 3, qui: 'ines', lieu: 'garde', t: 'La garde du 24', l: [
    ['ines', 'Il reste une case dans le planning. Le 24 au soir. Toi ou moi.'],
    ['ines', 'Ma grand-mère fait la route exprès. Mais tu l’as faite l’an dernier, je sais.']],
    c: [['« Vas-y. Tu me garderas de la bûche. »', 'Le 24, à minuit, Inès arrive avec sa grand-mère, une bûche, et assez d’assiettes pour tout l’étage.', { ines: 12 }, { equipe: 2 }],
      ['« On la coupe en deux ? »', 'Minuit pile, vous vous croisez dans le hall. Elle te laisse le bipeur et une clémentine.', { ines: 8 }, { equipe: 1 }],
      ['« Cette année, je ne peux pas. »', '« C’est normal. » C’est normal. Elle appelle sa grand-mère devant toi, et sourit pour elle.', { ines: -3 }, {}]] },
  { id: 'fatigue', ch: 3, qui: 'camille', lieu: 'garde', t: 'Ton tour', l: [
    ['camille', (f) => 'Ça fait trois fois que tu me demandes la tension du 5.'],
    ['camille', 'Quand est-ce que tu as dormi, pour de vrai ?'],
    ['', 'Tu cherches. Tu ne trouves pas.']],
    c: [['« Je ne sais plus. Je crois que j’ai besoin d’aide. »', (f) => f('ines2') === 1 ? 'Inès prend ta fin de garde sans discuter. « Tu m’avais attendue dans le couloir. À moi. »' : 'Camille appelle, quelqu’un vient. Le monde continue sans toi pendant onze heures de sommeil.', { camille: 8, ines: 4 }, { equipe: 2 }],
      ['« Tu peux relire mes prescriptions ce soir ? »', 'À deux, vous trouvez une erreur, une petite. Tu rentres te coucher juste après la relève.', { camille: 9 }, { sang: 1, equipe: 1 }],
      ['« Ça va aller. »', 'Ça va, à peu près. Tu t’endors dans le bus et tu te réveilles au terminus.', { camille: -2 }, { sang: -1 }]] },

  // ───────── Chapitre 5 : Une place à soi ─────────
  { id: 'lits', ch: 4, qui: 'castan', lieu: 'bureau', t: 'Huit lits', l: [
    ['castan', 'Je vais être directe. Je dois fermer huit lits. On me dit que l’équipe vous écoute.'],
    ['castan', 'Dites-moi pourquoi ce ne devrait pas être votre étage.']],
    c: [['Tu viens avec des chiffres', 'Durées de séjour, retours aux urgences, nuits sans lit. Elle garde le dossier. L’étage perd deux lits, pas huit.', { castan: 9 }, { diag: 2 }],
      ['Tu l’invites à passer une nuit dans le service', 'Elle vient. À quatre heures, elle tient la main d’un patient pendant que Camille en rattrape un autre. Le projet est reporté.', { castan: 12, camille: 6 }, { ecoute: 2, sang: 1 }],
      ['« Demandez-le à toute l’équipe, pas seulement à moi. »', 'La réunion dure trois heures. Malik parle le mieux. On trouve quatre lits ailleurs.', { castan: 5, malik: 6 }, { equipe: 3 }]] },
  { id: 'ines4', ch: 4, qui: 'ines', lieu: 'cafet', t: 'La table du fond, encore', l: [
    ['', (f) => f('cafet') === 2 ? 'La table du fond. Le premier jour, tu n’avais pas voulu t’y asseoir.' : 'La même table qu’au premier jour. Le plateau ne tremble plus.'],
    ['ines', 'On me propose un poste. Un beau poste. À six cents kilomètres.'],
    ['ines', 'Dis-moi quelque chose d’utile.']],
    c: [['« Qu’est-ce que tu regretterais le plus ? »', (f, r) => r.ines >= 55 ? 'Elle réfléchit jusqu’à la fin du dessert. Elle dit oui pour un an, et revient au bout de dix mois.' : 'Elle réfléchit, puis elle part. Elle t’écrit tous les premiers lundis du mois.', { ines: 10 }, { ecoute: 3 }],
      ['« Vas-y. Tu seras formidable. »', 'Tu portes ses cartons jusqu’au troisième étage, sans ascenseur. Elle t’appelle à chaque cas bizarre.', { ines: 9 }, { equipe: 1 }],
      ['« Reste. »', (f, r) => r.ines >= 55 ? '« C’est exactement ce que je voulais entendre. » Elle reste, et te le rappelle à chaque garde de week-end.' : '« J’aurais aimé que tu me le dises plus tôt. » Elle part quand même, en t’embrassant fort.', { ines: 6 }, {}]] },
  { id: 'sami3', ch: 4, qui: 'sami', lieu: 'bureau', t: 'La question de Sami', apres: ['sami2', 2], l: [
    ['sami', 'Je passe ma thèse en juin. Il faut quelqu’un pour la diriger.'],
    ['sami', (f) => f('sami2') === 0 ? 'Je l’ai commencée le jour où tu m’as raconté l’étiquette. Ça parle des erreurs qu’on déclare.' : 'Ça parle des erreurs, et de ce qui fait qu’on ose les dire.']],
    c: [['« Avec joie. »', 'Il soutient sans notes. Dans les remerciements, une ligne : « à la personne qui m’a laissé garder le mauvais badge. »', { sami: 12 }, { equipe: 2 }],
      ['« Avec Camille. On ne parle pas d’erreurs sans infirmier·e. »', 'Camille refuse, puis corrige chaque virgule. Le jury applaudit surtout le chapitre trois, qui est le sien.', { sami: 9, camille: 11 }, { equipe: 3 }],
      ['« Je n’ai pas le temps cette année. »', 'Il trouve quelqu’un d’autre. Tu y vas quand même, au dernier rang. Il te voit.', { sami: 1 }, {}]] },
  { id: 'depart', ch: 4, qui: 'morel', lieu: 'bureau', t: 'Le dernier café', apres: ['dose', 3], l: [
    ['', 'Le bureau du Dr Morel est vide. Il reste deux tasses et un carton.'],
    ['morel', 'Trente-huit ans. J’ai retrouvé ça au fond d’un tiroir.'],
    ['', 'Un stéthoscope doré, un peu ridicule. Un cadeau de ses premiers externes.'],
    ['morel', 'Il entend très mal. Il est pour vous.']],
    c: [['« Vous m’avez appris à dire “je ne sais pas”. »', '« C’est la seule chose que je sais enseigner. » Il laisse la porte ouverte en partant.', { morel: 12 }, { diag: 2 }],
      ['« Même numéro, même pour rien ? »', '« Même pour rien. » Il décroche toujours à la première sonnerie.', { morel: 13 }, { sang: 2 }],
      ['Tu le prends dans tes bras', 'Il ne sait pas quoi faire de ses mains, puis il sait.', { morel: 11 }, { ecoute: 2 }]] },
  { id: 'fin', ch: 4, qui: 'dominique', lieu: 'accueil', t: 'Huit heures moins dix', si: (f) => f('depart') !== undefined && f('ines4') !== undefined, apres: ['depart', 2], l: [
    ['', 'Le hall sent le café et la pluie. Devant l’accueil, une blouse aux plis encore marqués.'],
    ['dominique', 'Tiens, regarde qui arrive. Je lui ai donné le mauvais badge.'],
    ['dominique', 'Exprès, cette fois. Pour voir.']],
    c: [['« Et alors ? »', '« Elle l’a vu tout de suite. » Dominique sourit. « Comme quelqu’un que je connais. »', { dominique: 10 }, { equipe: 1 }],
      ['Tu vas à sa rencontre', '« C’est ton premier jour ? Viens. Le premier qui comprend quelque chose l’explique à l’autre. »', { dominique: 8 }, { ecoute: 2 }],
      ['Tu lui montres la table du fond', 'Elle hésite, puis pose son plateau. Il tremble un peu. Tu te souviens de tout.', { dominique: 8, ines: 4 }, { ecoute: 1, equipe: 1 }]] },
];
