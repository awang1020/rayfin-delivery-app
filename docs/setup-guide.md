# Zava Deliveries — Guide de mise en place (setup)

Étapes précises pour déployer l'application sur **votre propre** workspace
Microsoft Fabric et autoriser des utilisateurs à s'y connecter.

> Pour la vue d'ensemble technique, voir [app-documentation.md](app-documentation.md).
> Pour présenter l'app, voir [demo-guide.md](demo-guide.md).

---

## 0. Prérequis

### Comptes & droits
- Un **compte Microsoft Entra** avec accès à **Microsoft Fabric**.
- Un **workspace Fabric** rattaché à une **capacité Fabric** (Trial ou payante).
- Le workload **Fabric Apps (preview)** activé par un **administrateur de tenant**
  (voir §1). Sans cela, `rayfin up` ne peut pas créer l'item.

### Outils locaux
- **Node.js 20+** (voir [.nvmrc](../.nvmrc)) et npm.
- **Git**.
- Aucun besoin d'installer la CLI Rayfin globalement : elle est utilisée via
  `npx` (déjà en devDependency).

---

## 1. Activer le workload Fabric Apps (admin tenant, une seule fois)

1. Aller sur le [portail d'administration Fabric](https://app.fabric.microsoft.com/admin-portal).
2. **Tenant settings**.
3. Sous **Fabric Apps (preview)**, basculer sur **Enabled**.
4. Choisir *toute l'organisation* ou des **groupes de sécurité** précis.
5. **Apply** (la propagation peut prendre quelques minutes).

> Si vous n'êtes pas admin, demandez à votre administrateur Fabric d'activer ce
> paramètre.

---

## 2. Récupérer le code et installer

```bash
git clone <url-de-votre-fork>
cd delivery-app
npm install
```

---

## 3. Déployer le backend sur Fabric

```bash
npx rayfin up
```

- **Première exécution** : un navigateur s'ouvre pour la **connexion Microsoft**.
  Sélectionnez le tenant/compte ayant accès au workspace.
- Par défaut, le déploiement cible le workspace **« My Workspace »**. Pour cibler
  un autre workspace :
  ```bash
  npx rayfin up --workspace "Nom du workspace"
  # ou
  npx rayfin up --workspace-id <guid-du-workspace>
  ```
- Prévisualiser sans rien créer :
  ```bash
  npx rayfin up --dry-run
  ```

### Ce que `rayfin up` met en place
1. Crée l'item **Fabric data app** `delivery-app` dans le workspace (ou s'y
   reconnecte aux déploiements suivants).
2. Récupère une **publishable key** et l'écrit dans `rayfin/.env`.
3. Pousse la **config d'auth** (Entra/Fabric + password) depuis
   [rayfin.yml](../rayfin/rayfin.yml).
4. Applique le **schéma MSSQL** généré depuis les entités TypeScript
   ([rayfin/data/](../rayfin/data/)).
5. Build + publie le **front statique**.
6. Écrit les identifiants de déploiement dans `rayfin/.deployments.json` et les
   valeurs `RAYFIN_PUBLIC_*` dans `rayfin/.env`.

> ⚠️ `rayfin/.env`, `rayfin/.deployments.json` et `.env.local` contiennent des
> valeurs propres à votre déploiement et sont **git-ignorés**. Ne les committez
> jamais.

### Mises à jour ultérieures
Relancez simplement `npx rayfin up` après toute modification :
- du **code front** (re-build + redéploiement statique) ;
- des **entités** dans `rayfin/data/` (changement de schéma — ajouts non
  destructifs ; `--force` requis pour un changement destructif) ;
- de **rayfin.yml** (auth, services).

---

## 4. Lancer en local

```bash
npm run dev
```

- Déploie/rafraîchit les services backend sur Fabric puis lance Vite sur
  **http://localhost:5173**.
- En local, vous êtes connecté via un utilisateur **mock** (`dev@contoso.com`,
  [MockAuthService.ts](../src/services/MockAuthService.ts)) — pratique pour jouer
  chauffeur **et** client avec le bouton « Use my email » du formulaire.

L'URL publique de l'app déployée est affichée par `rayfin up` (et dans les
propriétés de l'item Fabric) : `https://<id>.webapp.fabricapps.net`.

---

## 5. Autoriser des utilisateurs à se connecter

Deux mécanismes, tous deux activés dans [rayfin.yml](../rayfin/rayfin.yml).

### Option A — SSO Entra via Fabric (recommandé en interne)
Les utilisateurs se connectent avec leur **compte Microsoft Entra** (pas de
formulaire). C'est ce qu'utilise [RayfinAuthService.ts](../src/services/RayfinAuthService.ts).

Pour donner accès à une personne :
1. **Partager l'item** « Fabric data app » déployé et lui accorder la permission
   **« Run and interact » (= Read + Execute)**. 
   > Les rôles de workspace ne remplacent pas les permissions d'item : il suffit
   > de partager **l'app**, pas tout le workspace.
2. La personne doit avoir une **identité Entra** (en général le même tenant ; les
   invités/cross-tenant demandent une config supplémentaire).
3. Vérifier que `allowedRedirectUris` contient l'origine de l'app (localhost +
   l'URL `*.webapp.fabricapps.net`). `rayfin up` enregistre l'URL déployée
   automatiquement.

### Option B — Email + mot de passe (utilisateurs hors Entra)
Rayfin gère son propre annuaire (`client.auth.signUp` / `signIn`), stocké dans la
table **Users** de la base. Aucun compte Entra ni accès Fabric requis.

> Dans l'app actuelle, ce chemin n'est pas encore branché côté UI (seul le SSO
> Fabric est utilisé en prod). Pour l'activer, ajoutez un formulaire
> email/mot de passe appelant `client.auth.signUp/signIn`.

### Rappel — filtrage des données (row-level)
Quel que soit le mode, la policy d'accès filtre les lignes :
- **chauffeur** : voit ses livraisons (`claims.sub` = `driver_id`) ;
- **client** : voit une livraison si **l'email de connexion** = `customer_email`.

---

## 6. Vérification (smoke test)

1. Ouvrir l'app (locale ou déployée) et **se connecter**.
2. Onglet **Driver** → **+ New** → créer une livraison (articles + photo) →
   **Create**.
3. **Mark delivered**.
4. Onglet **Customer** → **Confirm receipt** (note + étoiles).
5. Tester le litige : **Report a problem** → côté Driver **Resolve & request
   re-confirmation** → côté Customer **Confirm & validate**.

---

## 7. Dépannage

| Symptôme | Piste |
|---|---|
| `rayfin up` échoue à la création d'item | Le workload **Fabric Apps (preview)** n'est pas activé (voir §1), ou pas de capacité sur le workspace. |
| Connexion impossible en prod | L'utilisateur n'a pas la permission **Run and interact** sur l'item, ou l'URL n'est pas dans `allowedRedirectUris`. |
| Le client ne voit pas sa livraison | L'email de connexion ne correspond pas au `customer_email` saisi. |
| Erreur de clé publiable manquante | `VITE_RAYFIN_PUBLISHABLE_KEY` absent — relancer `rayfin up` pour régénérer `rayfin/.env` / `.env.local`. |
| Changement de schéma non appliqué | Relancer `npx rayfin up` après modification des entités. |

---

## 8. Référence rapide

| Commande | Rôle |
|---|---|
| `npm install` | Installer les dépendances |
| `npx rayfin up` | Déployer le backend + front sur Fabric |
| `npx rayfin up --dry-run` | Prévisualiser le déploiement |
| `npm run dev` | Dev local (backend Fabric + Vite) |
| `npm run build` | Type-check + build de prod |
| `npm run lint` / `npm run test` | Qualité / tests |

Variables d'environnement : voir [.env.example](../.env.example) (générées
automatiquement par `rayfin env` dans `.env.local`).
