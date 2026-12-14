# Activer les comptes (Supabase, gratuit)

Sans configuration, l'app marche sans compte (progression gardée sur l'appareil). Pour activer les comptes, les classements entre amis et les défis, il faut un projet Supabase gratuit. Compte environ 10 minutes.

## 1. Créer le projet

1. Va sur **supabase.com** → *Start your project* → connecte-toi avec ton compte **GitHub**.
2. *New project* :
   - **Name** : `hopital-virtuel`
   - **Database password** : clique sur *Generate a password* et garde-le dans ton gestionnaire de mots de passe. L'app n'en a pas besoin.
   - **Region** : *West EU (Paris)* (ou la plus proche)
   - Offre **Free**
3. Attends 1 à 2 minutes que le projet soit prêt.

## 2. Créer la base de données

1. Menu de gauche → **SQL Editor** → *New query*.
2. Copie **tout** le contenu du fichier `supabase/schema.sql` et colle-le.
3. Clique sur **Run**. Tu dois voir « Success. No rows returned ».

## 3. Régler la connexion

Menu de gauche → **Authentication** :

1. **Sign In / Providers → Email** :
   - **Confirm email : désactivé.** Sans réglage d'e-mail en plus, Supabase n'envoie des e-mails qu'aux membres de ton projet : tes amis ne recevraient jamais le lien de confirmation.
   - **Minimum password length : 8.**
2. **URL Configuration** :
   - **Site URL** : `https://matheal.github.io/hopital-virtuel/`
   - **Redirect URLs** → *Add URL* : `https://matheal.github.io/hopital-virtuel/` (et `http://localhost:8765/` pour les tests en local).

## 4. Brancher l'app

Menu de gauche → **Project Settings → API Keys** (ou bouton *Connect* en haut) :

- **Project URL** : `https://xxxxxxxx.supabase.co`
- la clé **anon** / **publishable** (commence par `eyJ…` ou `sb_publishable_…`)

Mets-les dans `js/config.js` (ou donne-les à Claude). Elles sont faites pour être publiques : ce sont les règles de `schema.sql` qui protègent les données.

⚠️ **Ne donne et ne publie jamais** la clé **service_role / secret**, ni le mot de passe de la base.

## 5. (Optionnel) « Mot de passe oublié » et e-mails de confirmation

Pour que Supabase puisse envoyer des e-mails à tout le monde, branche un service d'envoi gratuit, par exemple **Brevo** (300 e-mails/jour gratuits) :

1. Crée un compte sur brevo.com, puis *SMTP & API* → crée une clé SMTP.
2. Supabase → **Authentication → Emails → SMTP Settings** → *Enable custom SMTP* : hôte `smtp-relay.brevo.com`, port `587`, identifiant et clé SMTP de Brevo, adresse d'envoi validée dans Brevo.
3. Tu peux alors réactiver **Confirm email** si tu veux.

Sans ça, tout marche sauf « Mot de passe oublié » : le lien n'arrive pas.

## 6. (Optionnel) « Continuer avec Google »

1. **console.cloud.google.com** → crée un projet → *APIs & Services* :
   - *OAuth consent screen* : type **External**, nom « Hôpital Virtuel », ton e-mail.
   - *Credentials → Create credentials → OAuth client ID* → **Web application**.
   - **Authorized redirect URIs** : `https://xxxxxxxx.supabase.co/auth/v1/callback` (ton Project URL + `/auth/v1/callback`).
2. Copie le **Client ID** et le **Client secret** dans Supabase → **Authentication → Sign In / Providers → Google** → *Enable*.
3. Dans `js/config.js`, passe `google: true`.

« Continuer avec Apple » demande un compte développeur Apple payant (99 €/an). Il reste désactivé (`apple: false`).

## 7. (Optionnel) L'IA quand l'app ne comprend pas (Gemini, gratuit)

Quand les mots-clés ne comprennent pas une phrase, l'app peut demander à **Gemini** (Google, offre gratuite) laquelle des actions de la station correspond. Gemini ne fait que **choisir parmi les actions existantes** : il n'invente aucune réponse et la notation ne change pas. C'est réservé aux **comptes connectés**. Sans ce réglage, l'app marche comme avant.

**Gratuit pour de bon :** n'active **jamais** la facturation (pas de carte bancaire) sur le projet Google. Si la limite gratuite est atteinte, Gemini refuse simplement pendant un moment et l'app revient aux boutons « Tu voulais dire ».

1. **La clé Gemini**
   - Va sur **aistudio.google.com** et connecte-toi avec ton compte Google.
   - Clique sur **Get API key**, puis **Create API key**, et copie la clé (elle commence par `AIza…`).
   - **Ne la partage avec personne**, et ne la mets pas dans le code du site.
2. **La ranger dans Supabase**
   - Dans le tableau de bord Supabase, va dans **Edge Functions → Secrets** (ou *Project Settings → Edge Functions*).
   - Ajoute un secret nommé `GEMINI_API_KEY`, avec la clé comme valeur, puis **Save**.
3. **Créer la fonction**
   - Va dans **Edge Functions → Deploy a new function → Via Editor**.
   - Nomme-la exactement `comprendre`.
   - Remplace tout le code proposé par le contenu du fichier `supabase/functions/comprendre/index.ts`, puis clique sur **Deploy function**.
4. **Désactiver la vérification automatique du jeton**
   - Dans la fonction, onglet **Details** (ou *Settings*), décoche **Enforce JWT verification** (aussi appelé *Verify JWT*), puis **Save**.
   - La fonction vérifie elle-même que la personne est connectée.
5. **Tester**
   - Connecte-toi sur le site, lance une station et écris une phrase bizarre (ex. « je reluque ses quinquets »).
   - Tu dois voir « 🤖 Je réfléchis… » puis « 🤖 Compris comme : … ».
   - Si rien ne se passe, regarde **Edge Functions → comprendre → Logs**.

Réglages possibles :
- Le secret facultatif `GEMINI_MODEL` permet de forcer un autre modèle. Par défaut, c'est `gemini-flash-lite-latest`, le plus généreux en quota gratuit.
- Chaque utilisateur peut couper l'IA dans **⚙️ Réglages → IA si l'app ne comprend pas**.

Ce qui est envoyé à Google : uniquement la phrase non comprise, la liste des actions de la station et une courte description de la situation. Jamais de nom ni d'e-mail. Sur l'offre gratuite, Google peut utiliser ces textes pour améliorer ses produits.

## Limites de l'offre gratuite

- 50 000 utilisateurs actifs par mois et 500 Mo de données : largement assez.
- **Le projet se met en pause après 7 jours sans aucune activité.** Il suffit alors de cliquer sur *Restore* dans le tableau de bord Supabase. Si l'app sert régulièrement, ça n'arrive pas.

## Ce que l'app enregistre

- **Profil** : pseudo (visible seulement par les membres de tes groupes).
- **Scores** : meilleur score, dernier score et nombre d'essais par cas, plus la grille de la meilleure tentative (pour la comparaison entre amis).
- **Groupes et défis** : visibles seulement par les membres du groupe.
- L'e-mail sert uniquement à se connecter : il n'est jamais montré aux autres.
