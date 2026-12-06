# D370 — R-1 : la mesure d'abord (lue contre `d65569f`, avant tout code)

⚠ **Statut de chaque ligne** : *lu* = lu dans le fichier cité, au SHA de départ ; *mesuré* = rendu par une exécution dont la sortie est versée. Cette pièce ne porte, à son commit, que du **lu** ; le rouge (§ 4) est *mesuré* par `rouges/avant-int.txt`.

## 1. Les routes qui exigent ADMIN — comment

Préfixe global : `api/v1` (`apps/api/src/app.setup.ts:12`). Exigence : `@Roles(UserRole.ADMIN)` au niveau de la **classe** de chacun des deux contrôleurs — *lu* dans `venues-admin.controller.ts:32` et `account-admin.controller.ts:25`. Aucune autre exigence (ni garde de route, ni test du rôle dans un service : `grep` des `.role`, `role ===`, `role !==` de `apps/api/src` hors specs ne trouve aucun jugement de rôle d'un appelant ailleurs que dans `RolesGuard`, `first-admin.ts` (le script de promotion, qui lit la base), `account.service.ts:89` (le rôle de l'acteur relu en base par `requireActiveActor`, pour choisir les champs d'un profil — pas un contrôle d'accès) et les envois d'e-mails (rôle du DESTINATAIRE)).

| contrôleur | méthode et chemin | exigence |
|---|---|---|
| `VenuesAdminController` | `GET /api/v1/admin/venues/pending-publication` | `@Roles(ADMIN)` de classe |
| `VenuesAdminController` | `GET /api/v1/admin/venues/:id` | idem |
| `VenuesAdminController` | `POST /api/v1/admin/venues/:id/publish` | idem |
| `VenuesAdminController` | `POST /api/v1/admin/venues/:id/reject` | idem |
| `VenuesAdminController` | `PATCH /api/v1/admin/venues/:id/commission-rate` | idem |
| `AccountAdminController` | `GET /api/v1/admin/deletion-requests` | `@Roles(ADMIN)` de classe |
| `AccountAdminController` | `POST /api/v1/admin/deletion-requests/:id/approve` | idem — **irréversible** (anonymise le compte, archive ses salles) |
| `AccountAdminController` | `POST /api/v1/admin/deletion-requests/:id/reject` | idem |

**Huit routes**, `rbac-all-routes.int-spec.ts:135` exige déjà un plancher de huit. Aucune route ADMIN n'est `@Public()`. Aucune route ne liste `ADMIN` avec un autre rôle en production (les seules combinaisons `@Roles("ADMIN", "PRO")` sont des sondes de `roles.guard.spec.ts`).

## 2. Ce que le jeton porte, et où il est cru

- Claims : `sub` et `role`, rien d'autre (`apps/api/src/auth/auth.types.ts`, `AccessTokenPayload`) ; durée `JWT_ACCESS_TTL` (`15m` par défaut).
- `JwtAuthGuard` (`jwt-auth.guard.ts:45`) pose `request.user = { userId: payload.sub, role: payload.role }` après la seule vérification de signature : **aucune lecture de la base**.
- `RolesGuard` (`roles.guard.ts:43`) juge `requiredRoles.includes(user.role)` : **le rôle du jeton**, synchrone. Ordre des gardes globaux : Throttler, Jwt, Roles, StaffSession (`app.module.ts:82-85`).

## 3. Les champs du compte qui disent « rétrogradé » et « suspendu »

*Lu* dans `apps/api/prisma/schema.prisma`, `model User` : `role UserRole` (`CLIENT`, `PRO`, `ADMIN`) et `status UserStatus` (`ACTIVE`, `SUSPENDED`, `ANONYMIZED`). **Les deux champs existent** : « rétrogradé » = `role` ≠ `ADMIN` ; « suspendu » = `status` = `SUSPENDED` ; « supprimé » = `status` = `ANONYMIZED` (effacement loi 18-07 : anonymisation, pas suppression de ligne) ou ligne absente. ⇒ **AUCUNE migration, aucune colonne** (R-1). Les chemins de connexion et de rafraîchissement lisent déjà `status` (`auth.service.ts` : `user.status !== "ACTIVE"` aux lignes 271, 405, 470, 538) : une suspension empêche donc de **renouveler** un jeton, mais pas d'**utiliser** celui qui est déjà émis — c'est la fenêtre que D-9 ferme.

## 4. Le test qui prouve le défaut aujourd'hui (le rouge du lot)

À mesurer par `apps/api/test/int/admin-live-role.int-spec.ts` contre `d65569f` : un compte ADMIN connecté, sa ligne `users` passée à `CLIENT` (puis à `PRO`, puis `status = SUSPENDED`, puis `ANONYMIZED`, puis la ligne supprimée), son jeton d'accès encore valable, **chaque route de la liste du § 1 dérivée du routeur** (jamais recopiée) : la prédiction est une réponse **non 403** (200 ou 404 selon la route et la donnée — jamais le refus) — voir `regle-portes.md`, § 1. La sortie brute sera versée dans `docs/preuves/D370/rouges/`.

## 5. Comment l'écran `/admin` du Pro lit un 403

*Lu* : `apps/pro/src/admin/admin-texts.ts:135-137` — `classifyAdminError` classe 401 et 403 en `{ kind: "rights", text: ADMIN_TEXTS.errors.rights }` ; `venue-queue-page.tsx:45`, `venue-review-page.tsx:56`, `deletion-requests-page.tsx:43` s'en servent. Le texte « droits » existe déjà. **À mesurer dans un vrai navigateur** (e2e `r72`) ; si l'écran plante ou affiche autre chose, `apps/pro/src/admin/*` entre dans le lot par extension (condition de la table, § C).
