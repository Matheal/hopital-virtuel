// Pages d'entrée des modes : une vue du lieu en haut (img/lieux, photographiée dans la 3D du site), le titre sur un panneau clair, et les règles repliables.
const Entree = {
  // Le bouton #home est branché par chaque mode, comme avant
  tete: (lieu, titre, texte) => `<header class="en-tete"><img src="img/lieux/${lieu}.webp" alt="" width="1600" height="640"><button class="btn" id="home">← Retour à l'hôpital</button><div class="en-titre"><h2>${titre}</h2><p>${texte}</p></div></header>`,
  // Ouvertes la première fois ; ensuite elles restent comme on les a laissées. L'avertissement, lui, est toujours visible.
  regles: (lieu, liste, note) => `<details class="card en-regles" data-regles="${lieu}" ${store.get('regles', {})[lieu] === 0 ? '' : 'open'} ontoggle="Entree.retient(this)"><summary><h3>Comment ça marche</h3></summary>${liste}</details><p class="small muted en-note">${note}</p>`,
  retient(d) { const l = d.dataset.regles, r = store.get('regles', {}), v = d.open ? 1 : 0; if (d.isConnected && (r[l] ?? 1) !== v) store.set('regles', { ...r, [l]: v }); },
};
