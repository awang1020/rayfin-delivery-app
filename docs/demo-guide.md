# Zava Deliveries — Guide de démo live

Runbook pour présenter l'application de bout en bout en ~8–10 minutes. Le fil
rouge : **un même utilisateur joue le chauffeur puis le client**, jusqu'au
**parcours de litige et de re-confirmation** (le moment fort).

---

## 1. Objectif & public

- **Public** : parties prenantes métier / techniques évaluant une app de preuve
  de livraison sur Microsoft Fabric.
- **Message clé** : logger une livraison avec preuves, confirmer la réception,
  et **résoudre un litige avec re-confirmation** — le tout authentifié et
  sécurisé au niveau ligne.

---

## 2. Prérequis

- Node installé, dépendances présentes (`npm install` déjà fait dans
  `delivery-app/`).
- Accès Microsoft Fabric (pour `rayfin up` et le SSO en production).
- Navigateur prêt, fenêtre propre (zoom ~110 % pour la lisibilité).
- **Schéma à jour déployé** : le statut `resolving` et les champs
  `resolutionNote` / `resolvedAt` doivent être appliqués.
  ```powershell
  npx rayfin up
  ```

### Deux options d'exécution

| Option | Commande | Quand |
|---|---|---|
| **Local** (recommandé pour la démo) | `npm run dev` → http://localhost:5173 | Itération rapide, connecté en `dev@contoso.com` |
| **Live Fabric** | App déployée (voir l'URL renvoyée par `rayfin up`, ex. `https://…webapp.fabricapps.net`) | Montrer l'hébergement Fabric réel |

> En local, le mock vous connecte en `dev@contoso.com`. C'est **voulu** : ce
> même email sert d'email client dans la démo, ce qui permet de jouer les deux
> rôles.

---

## 3. Mise en route (2 min avant le public)

1. Lancer la démo :
   ```powershell
   npm run dev
   ```
2. Ouvrir http://localhost:5173 et se connecter.
3. **Optionnel — pré-remplir des données** : si un loader d'exemples est
   présent, l'utiliser ; sinon créer 1 livraison « propre » en avance pour
   gagner du temps, et garder le parcours litige pour le live.
4. Vérifier que les onglets **Driver** et **Customer** s'affichent dans l'en-tête.

---

## 4. Déroulé de la démo (scènes)

### Scène 0 — Contexte (30 s)
- « Zava livre du matériel ; les chauffeurs doivent prouver la livraison, les
  clients doivent pouvoir confirmer ou contester. »
- Montrer l'en-tête : marque Zava + bascule **Driver / Customer** + utilisateur
  connecté.

### Scène 1 — Le chauffeur logge une livraison (2 min)
1. Onglet **Driver** → bouton **+ New**.
2. Remplir le destinataire. **Cliquer « Use my email (demo) »** pour mettre votre
   propre email comme email client.
   - 🗣️ « Cet email détermine qui pourra confirmer côté client — ici, moi. »
3. Adresse + instruction (ex. « Leave at front desk »).
4. **Articles** : ajouter 2 articles, choisir des **états** différents (ex.
   *Good* et *Damaged* avec une note).
   - 🗣️ « Le chauffeur consigne l'état à la livraison — traçabilité immédiate. »
5. **Photos** : ajouter une photo de preuve (caméra sur mobile, fichier sinon).
   - 🗣️ « Les photos sont compressées côté client pour tenir dans la base. »
6. Laisser **« Mark as out for delivery now »** coché → **Create delivery**.
7. On arrive sur le **détail** : référence `ZAVA-…`, statut **Out for delivery**.

### Scène 2 — Le chauffeur marque livré (30 s)
1. Sur le détail, cliquer **Mark delivered**.
2. Le statut passe à **Delivered** ; l'horodatage « Delivered » apparaît.
   - 🗣️ « La livraison attend maintenant la confirmation du client. »

### Scène 3 — Le client confirme (parcours heureux) (1,5 min)
1. Basculer sur l'onglet **Customer**.
2. La livraison est dans **« Needs your confirmation »** (CTA **Confirm**).
3. Ouvrir → **Confirm receipt** : saisir le nom du destinataire, donner **5
   étoiles**, un mot, puis **Confirm receipt**.
4. Statut → **Confirmed** ; la section **Feedback & resolution** montre la note.
   - 🗣️ « Boucle fermée : preuve côté chauffeur, validation côté client. »

> Vous pouvez garder cette livraison comme exemple « heureux » et enchaîner sur
> une **nouvelle** livraison pour le litige, ou réutiliser le même flux.

### Scène 4 — ⭐ Litige & résolution (le moment fort) (3 min)
Préparer une livraison au statut **Delivered** (refaire Scènes 1–2 rapidement,
ou en avoir une prête).

**4a. Le client signale un problème**
1. Onglet **Customer** → ouvrir la livraison **Delivered**.
2. **Report a problem** → décrire (« One chair arrived with a cracked armrest »)
   + ajouter une **photo du problème** → **Submit report**.
3. Statut → **Issue reported** (badge rouge). Message : le chauffeur va suivre.

**4b. Le chauffeur résout**
1. Onglet **Driver** → bannière rouge **« 1 delivery needs your attention »**.
2. Ouvrir la livraison → panneau **« Reported issue »** rappelant la plainte.
3. Renseigner **« How did you resolve it? »** (« Replaced the chair and
   re-delivered »), ajouter une **preuve mise à jour**, puis
   **Resolve & request re-confirmation**.
4. Statut → **Re-confirmation** (badge indigo) ; bannière « en attente du client ».
   - 🗣️ « Le chauffeur ne ferme pas le litige unilatéralement : il **renvoie au
     client** pour validation. »

**4c. Le client revalide**
1. Onglet **Customer** → la livraison est de retour dans **« Needs your
   confirmation »** (CTA **Re-confirm**).
2. Ouvrir → encart **indigo** affichant **la résolution du chauffeur**.
3. Deux choix :
   - **Confirm & validate** → statut **Confirmed** ✓ (fin heureuse).
   - **Still not resolved** → repart en **Issue reported** (montrer que la
     **boucle** peut continuer).
   - 🗣️ « Le client garde le dernier mot ; la boucle protège les deux parties. »

### Scène 5 — Synthèse (1 min)
- Rappeler la **timeline** dans le détail : Logged → Delivered → Re-sent for
  review → Confirmed.
- Points d'architecture (voir §6).

---

## 5. Parcours condensé (anti-sèche)

```text
Driver  : + New → (Use my email) → articles+états → photo → Create → Mark delivered
Customer: Confirm receipt (5★)                         ← parcours heureux
--- Litige ---
Customer: Report a problem (+photo)        → Issue reported
Driver  : Reported issue → résolution+preuve → Resolve & request re-confirmation → Re-confirmation
Customer: Re-confirm → Confirm & validate  → Confirmed ✓   (ou Still not resolved → boucle)
```

---

## 6. Points de discussion (valeur)

- **Sécurité au niveau ligne** : une livraison n'est visible que par son
  chauffeur (`claims.sub`) ou son client (`claims.email`) — aucun accès anonyme.
- **Preuve & responsabilité** : photos + état des articles horodatés.
- **Résolution équitable** : le litige n'est jamais clos sans **revalidation
  client** ; boucle possible jusqu'à accord.
- **Plateforme** : React + Rayfin sur Microsoft Fabric, données MSSQL via DAB,
  schéma déployé par `rayfin up`.

---

## 7. FAQ probable

| Question | Réponse courte |
|---|---|
| Où sont stockées les photos ? | En base64 dans une colonne `text(4000)`, compressées côté client (Storage Fabric désactivé). |
| Un même compte peut-il être chauffeur **et** client ? | Oui, par conception de démo (« Use my email ») ; en prod, ce seraient des comptes distincts. |
| Le client peut-il contester plusieurs fois ? | Oui — `Re-confirm` ↔ `Still not resolved` forme une boucle jusqu'à validation. |
| Que se passe-t-il au déploiement d'un nouveau statut ? | `rayfin up` applique le changement (ajout non destructif). |

---

## 8. Reset entre deux démos

- **Local** : les données vivent dans la base Fabric déployée. Pour repartir
  propre, supprimer les livraisons via l'UI, ou re-seeder un jeu d'exemples si
  disponible.
- Garder une **livraison `Delivered` prête** avant de présenter pour enchaîner
  directement sur le litige sans ressaisie.

---

## 9. Dépannage

| Symptôme | Piste |
|---|---|
| Page blanche / non connecté | Vérifier la connexion ; en local, le mock connecte `dev@contoso.com`. |
| Le client ne voit pas la livraison | L'`email client` doit correspondre à l'utilisateur connecté (« Use my email »). |
| Erreur au `rayfin up` | Relancer après `npx rayfin up --dry-run` ; vérifier l'accès Fabric. |
| Photo refusée / trop grande | La compression réduit jusqu'à ~3800 caractères ; réessayer avec une image plus simple. |
| Le statut `Re-confirmation` n'apparaît pas | Le schéma n'est pas à jour : relancer `npx rayfin up`. |

---

## 10. Référence commandes

```powershell
npm run dev              # démo locale (backend Fabric + Vite)
npm run build            # build + typecheck
npm run lint             # ESLint
npm run test             # tests Vitest
npx rayfin up            # déploiement complet
npx rayfin up --dry-run  # prévisualisation
```

Voir [app-documentation.md](app-documentation.md) pour la doc technique complète.
