# Zava Deliveries — Documentation

Application de **preuve de livraison** pour l'enseigne Zava. Les chauffeurs
enregistrent leurs livraisons (photos, état des articles), et les clients
confirment la réception ou signalent un problème — avec un véritable processus
de **résolution de litige** et de **re-confirmation**.

---

## 1. Vue d'ensemble

| | |
|---|---|
| **Nom** | Zava Deliveries (`delivery-app`) |
| **Type** | Single-Page App React authentifiée, hébergée sur Microsoft Fabric via Rayfin |
| **Rôles** | Chauffeur (logge les livraisons) et Client (confirme / conteste) |
| **Plateforme** | Microsoft Fabric (auth + données MSSQL) |

Deux parcours principaux :

- **Chauffeur** : crée une livraison, ajoute les articles et leur état, prend
  des photos de preuve, fait évoluer le statut (en route → livré), et **traite
  les litiges**.
- **Client** : suit ses commandes, **confirme la réception** (avec note et
  évaluation) ou **signale un problème**, puis **revalide** après résolution.

---

## 2. Stack technique

| Couche | Technologie |
|---|---|
| UI | React 19, React Router 7, Tailwind CSS 4 |
| Build / Dev | Vite 7, TypeScript 5.8 (cible ES2022) |
| Backend / Données | Rayfin 1.33 sur Microsoft Fabric, Data API Builder (DAB) → **MSSQL** |
| Auth | Rayfin Auth Provider Fabric (SSO) + mock local |
| Tests / Qualité | Vitest, ESLint, Testing Library |

Packages clés : `@microsoft/rayfin-core`, `@microsoft/rayfin-client`,
`@microsoft/rayfin-data`, `@microsoft/rayfin-auth-provider-fabric`,
`@microsoft/rayfin-cli`.

---

## 3. Architecture

```mermaid
flowchart TB
    subgraph Browser["Navigateur — React SPA"]
      UI["Pages & composants"]
      SVC["deliveryService.ts<br/>(couche d'accès)"]
      RC["Client Rayfin typé"]
    end
    subgraph Fabric["Microsoft Fabric"]
      AUTH["Auth (SSO Fabric)"]
      DAB["Data API Builder<br/>(GraphQL)"]
      DB[("MSSQL")]
    end
    UI --> SVC --> RC
    RC -->|GraphQL| DAB --> DB
    RC -.->|auth courtée| AUTH
```

- L'UI ne parle **jamais** directement au client Rayfin : tout passe par
  [deliveryService.ts](../src/services/deliveryService.ts), qui mappe les
  entités brutes (snake_case, `Date`) vers des DTO camelCase.
- Le client Rayfin est un singleton initialisé au démarrage
  ([rayfinClient.ts](../src/services/rayfinClient.ts)).
- L'authentification choisit l'implémentation selon l'environnement
  ([bootstrap.ts](../src/services/bootstrap.ts)) : mock en local,
  Fabric en production.

---

## 4. Authentification & modèle d'accès

- **Aucun accès anonyme** : sur Fabric, chauffeur **et** client doivent être
  authentifiés.
- En local, un utilisateur de démo (`dev@contoso.com`) est connecté via
  [MockAuthService.ts](../src/services/MockAuthService.ts).
- En production, [RayfinAuthService.ts](../src/services/RayfinAuthService.ts)
  utilise le SSO Fabric.

### Politique au niveau ligne (row-level)

Chaque entité porte la même règle :

```ts
@authenticated('*', {
  policy: (claims, item) =>
    claims.sub.eq(item.driver_id).or(claims.email.eq(item.customer_email)),
})
```

Une livraison est donc visible par **son chauffeur** (`claims.sub === driver_id`)
**ou** par **son client** (`claims.email === customer_email`). Les champs
`driver_id` et `customer_email` sont **dénormalisés** sur `DeliveryItem` et
`DeliveryPhoto` pour que la même règle s'applique aux enfants.

> 💡 **Astuce démo** : le formulaire de création propose « Use my email » afin
> qu'un **même compte** joue à la fois le chauffeur et le client de bout en bout.

---

## 5. Modèle de données

Trois entités ([rayfin/data/](../rayfin/data/)) :

### `Delivery`

| Champ | Type | Notes |
|---|---|---|
| `id` | uuid | Clé primaire (UUID auto) |
| `reference` | text(40) | Référence lisible, ex. `ZAVA-7F3A9C` |
| `customerName` | text(120) | |
| `customer_email` | text(255) | Accès côté client (minuscules) |
| `address` | text(300) | |
| `notes` | text(600)? | Instructions de livraison |
| `status` | set | `pending`, `out_for_delivery`, `delivered`, `confirmed`, `disputed`, `resolving` |
| `driver_id` | text(255) | Issu de `claims.sub` |
| `driverName` | text(120) | |
| `createdAt` | date | |
| `deliveredAt` | date? | |
| `confirmedAt` | date? | |
| `recipientName` | text(120)? | Saisi par le client |
| `customerNote` | text(600)? | Note de confirmation / litige |
| `rating` | int? | 1–5 |
| `resolutionNote` | text(600)? | Explication du chauffeur après litige |
| `resolvedAt` | date? | Date de renvoi pour re-confirmation |
| `items` | → many `DeliveryItem` | |
| `photos` | → many `DeliveryPhoto` | |

### `DeliveryItem`

| Champ | Type | Notes |
|---|---|---|
| `id` | uuid | |
| `delivery_id` | uuid | Clé étrangère vers `Delivery` |
| `name` | text(160) | |
| `quantity` | int | |
| `condition` | set | `good`, `damaged`, `missing`, `partial` |
| `notes` | text(400)? | |
| `driver_id` / `customer_email` | text(255) | Dénormalisés pour la policy |

### `DeliveryPhoto`

| Champ | Type | Notes |
|---|---|---|
| `id` | uuid | |
| `delivery_id` | uuid | Clé étrangère vers `Delivery` |
| `image` | text(4000) | **Data URL JPEG compressée** (voir §8) |
| `kind` | set | `proof`, `item`, `issue` |
| `caption` | text(160)? | |
| `createdAt` | date | |
| `driver_id` / `customer_email` | text(255) | Dénormalisés pour la policy |

---

## 6. Cycle de vie d'une livraison

```mermaid
stateDiagram-v2
    [*] --> pending: Chauffeur logge la livraison
    pending --> out_for_delivery: Dispatch
    pending --> delivered: Marquer livré
    out_for_delivery --> delivered: Marquer livré
    delivered --> confirmed: Client confirme ✓
    delivered --> disputed: Client signale un problème
    disputed --> resolving: Chauffeur résout & renvoie
    resolving --> confirmed: Client valide ✓
    resolving --> disputed: Toujours pas résolu
    confirmed --> [*]
```

| Statut | Libellé UI | Signification |
|---|---|---|
| `pending` | Pending | Loggé, en attente d'expédition |
| `out_for_delivery` | Out for delivery | En route vers le client |
| `delivered` | Delivered | Déposé — en attente de confirmation client |
| `confirmed` | Confirmed | Réception confirmée ✓ (état final) |
| `disputed` | Issue reported | Le client a signalé un problème |
| `resolving` | Re-confirmation | Problème traité — en attente de revalidation client |

Le **processus de résolution de litige** est une boucle : un client insatisfait
peut renvoyer en `disputed`, et le chauffeur peut résoudre à nouveau, jusqu'à
la validation finale.

---

## 7. Fonctionnalités

### Côté chauffeur

- **Tableau de bord** ([DriverDashboard.tsx](../src/pages/DriverDashboard.tsx)) :
  statistiques (actives / à confirmer / confirmées), bannière rouge
  « à traiter » lorsqu'un litige existe, liste des livraisons.
- **Nouvelle livraison** ([NewDeliveryPage.tsx](../src/pages/NewDeliveryPage.tsx)) :
  destinataire, adresse, articles avec état, photos de preuve, bascule
  « out for delivery ».
- **Détail / actions** ([DriverDeliveryDetailPage.tsx](../src/pages/DriverDeliveryDetailPage.tsx)) :
  transitions de statut, ajout d'articles / photos, **panneau de résolution**
  d'un litige (note + nouvelle preuve → re-confirmation).

### Côté client

- **Mes commandes** ([CustomerDashboard.tsx](../src/pages/CustomerDashboard.tsx)) :
  section « Needs your confirmation » (inclut les `resolving`), CTA
  « Confirm » / « Re-confirm ».
- **Confirmation** ([CustomerConfirmPage.tsx](../src/pages/CustomerConfirmPage.tsx)) :
  confirmer (nom du destinataire, **note 5 étoiles**, commentaire) ou
  **signaler un problème** (description + photo). Après résolution, encart
  indigo affichant la réponse du chauffeur + boutons
  « Confirm & validate » / « Still not resolved ».

### Composants partagés

[AppShell](../src/components/AppShell.tsx) (chrome + onglets Driver/Customer),
[Badges](../src/components/Badges.tsx), [DeliveryCard](../src/components/DeliveryCard.tsx),
[DeliveryDetail](../src/components/DeliveryDetail.tsx),
[PhotoInput](../src/components/PhotoInput.tsx),
[StarRating](../src/components/StarRating.tsx).

### Routes

| Route | Page |
|---|---|
| `/auth` | Connexion |
| `/` → `/driver` | Redirection |
| `/driver` | Tableau de bord chauffeur |
| `/driver/new` | Nouvelle livraison |
| `/driver/:id` | Détail livraison (chauffeur) |
| `/customer` | Mes commandes (client) |
| `/customer/:id` | Confirmation / litige (client) |

---

## 8. Photos & état des articles

- Le service de **stockage Fabric est désactivé** ; les photos sont donc
  stockées en **base64 (data URL)** dans une colonne `text(4000)`.
- [imageCompression.ts](../src/services/imageCompression.ts) réduit
  itérativement qualité puis dimensions jusqu'à tenir sous ~3800 caractères
  (plafond NVARCHAR(4000) de MSSQL).
- Trois types de photos : `proof` (preuve), `item` (article), `issue` (problème).
- Quatre états d'article : `good`, `damaged`, `missing`, `partial` — chacun
  avec libellé, couleur et icône ([deliveryTypes.ts](../src/services/deliveryTypes.ts)).

---

## 9. Structure du projet

```text
delivery-app/
├── rayfin/
│   ├── rayfin.yml              # Config services Fabric (auth + data + hosting)
│   └── data/
│       ├── schema.ts           # Enregistre les entités (type + array `schema`)
│       ├── Delivery.ts
│       ├── DeliveryItem.ts
│       └── DeliveryPhoto.ts
├── src/
│   ├── App.tsx                 # Routes + AuthGuard
│   ├── components/             # AppShell, Badges, PhotoInput, StarRating, …
│   ├── pages/                  # Driver*/Customer* + NewDeliveryPage
│   ├── hooks/AuthContext.tsx   # useAuth()
│   └── services/
│       ├── deliveryService.ts  # Accès données (CRUD + transitions)
│       ├── deliveryTypes.ts    # DTO + métadonnées d'affichage
│       ├── imageCompression.ts # Compression photo
│       ├── rayfinClient.ts     # Singleton client
│       └── *AuthService.ts     # Mock / Fabric
└── docs/                       # Cette documentation
```

---

## 10. Développement local

```powershell
# Depuis le dossier delivery-app/
npm install
npm run dev
```

- `npm run dev` déploie les services backend (auth + data) sur Fabric puis lance
  Vite sur http://localhost:5173 (le hosting statique est exclu en local).
- En local, vous êtes connecté en tant que `dev@contoso.com` (mock).
- Le front local consomme l'endpoint **données Fabric** déployé.

### Scripts

| Commande | Description |
|---|---|
| `npm run dev` | Déploie le backend sur Fabric + serveur de dev Vite |
| `npm run build` | Build de production (`tsc -b && vite build`) |
| `npm run lint` | ESLint |
| `npm run test` | Tests unitaires Vitest |
| `npm run rayfin:up` | Déploiement complet sur Fabric |

---

## 11. Déploiement

```powershell
npx rayfin up            # déploiement complet (app statique + schéma)
npx rayfin up --dry-run  # prévisualise les opérations sans appel API
```

- `rayfin up` compile `rayfin/data/*.ts`, génère la config DAB, applique le
  schéma MSSQL, build et publie l'app statique.
- **Changement de schéma** : ajouter une valeur d'enum ou des colonnes (comme le
  statut `resolving` et `resolutionNote` / `resolvedAt`) nécessite un nouveau
  `rayfin up`. Ces ajouts sont **non destructifs** (pas besoin de `--force`).
- `--force` n'est requis que pour des changements destructifs (perte de données
  potentielle).

---

## 12. Décisions de conception & contraintes Rayfin

- **Décorateurs TC39** (pas `experimentalDecorators`) ; `lib` inclut
  `ESNext.Decorators`.
- Chaque champ porte **exactement un** décorateur ; `@text` exige toujours `max`
  (NVARCHAR(MAX) casse GraphQL → plafond 4000).
- Clé étrangère vers une PK d'entité = `@uuid {prop}_id` ; un champ d'auth
  (ex. `driver_id` issu de `claims.sub`) = `@text`.
- Relations via fonctions fléchées `@one(() => T)` / `@many(() => T)` ; imports
  des classes d'entités en **valeur** avec extension `.js`.
- **Pas de many-to-many**, pas de `count()` côté client (utiliser
  `results.length`).
- `id` est une PK UUID auto, optionnelle à la création.
- `schema.ts` doit exporter le **type** `DeliverySchema` **et** le tableau
  `schema`.

---

## 13. Pistes d'évolution

- Stockage des photos via le service Storage Fabric (au lieu du base64).
- Notifications (email / push) au client quand une livraison passe `delivered`
  ou `resolving`.
- Rôles distincts (un vrai annuaire chauffeurs vs clients) plutôt qu'un même
  compte de démo.
- Historique d'audit complet des transitions de statut.
- Recherche / filtres et pagination sur les tableaux de bord.
