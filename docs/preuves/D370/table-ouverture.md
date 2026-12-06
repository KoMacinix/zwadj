# D370 — rang 72 — table d'ouverture

Lot : **e3-c (D-9) — sur toute route qui exige le rôle ADMIN, le rôle et le statut du compte sont RELUS EN BASE à chaque appel, au lieu d'être crus sur le jeton.** Aujourd'hui un administrateur rétrogradé ou suspendu garde ses droits jusqu'à l'expiration de son jeton d'accès (`JWT_ACCESS_TTL`, quinze minutes par défaut) ; après ce lot, plus aucune seconde. La MFA (D-7) n'est PAS ce lot : le rang 73 la cadrera.

## A. Le départ

- **SHA de départ** : `d65569f50df22af35f93a6e3c2cf865a8088f991` (clôture de D369). `HEAD` = `origin/main` après `git fetch` (les deux sur ce SHA), arbre propre (`git status --porcelain` : 0 ligne), 0 stash, branche `main`.
- **Numéro** : D370, pris en lisant le registre de `ZWADJ_CONTINUITE.md` (dernière ligne `^| D[0-9]+ |` : D369).
- **Reprise (consigne, § 0), relevée avant toute écriture** : rang 71 CLOS SUR LE CODE (D369) ; compteur POUR MÉMOIRE CINQUANTE ; « RANG 72 : EN ATTENTE DE CADRAGE DU RELECTEUR » ; `origin/main` = `d65569f` ; aucun écart.
- **Poste à l'ouverture** (05/12/2026, 23:28 heure du poste) : sur secteur (charge 100 %), RAM libre 4 839 Mo, `chrome` 0, `headless_shell` 0, aucun processus `node`, Docker 29.9.3, `zwadj-db` « Up 7 days », Node 22.23.5, pnpm 10.34.4, Python 3.15.2.
- **Ce que la consigne décide** (texte complet dans `consigne.md`) : **1 a** — rang 72 = e3-c, lot de code, il compte (D283), CINQUANTE → CINQUANTE ET UN ; **1 b** — la MFA n'est pas ce lot ; **1 c** — S-393 à S-403 ratifiées par adoption ; **1 d** — la question de D369 répondue OUI (entrée de backlog `[PRO][IDENTITÉ]`, hors lot) ; **R-1 à R-6**.
- **Base de développement de Ko** : **aucune lecture, aucune écriture** par ce lot ; ce lot ne porte AUCUNE migration. L'e2e travaille sur sa base jetable.
- **Règle d'arrêt** : un écart à la reprise ⇒ arrêt (aucun) ; **un besoin de colonne, de migration, de contrat d'API neuf, ou un changement dans `packages/types` ou `packages/api-client`** ⇒ arrêt, rapport (R-1, R-4, DR8) ; **poste sur batterie ⇒ aucune commande du lot** (R-9 de D340).
- **Mesure déjà relevée à l'ouverture, en lecture seule** (elle oriente la table, elle ne se substitue pas à la mesure de R-1, qui sera versée) : `User.status` existe (`ACTIVE`, `SUSPENDED`, `ANONYMIZED`) — donc « suspendu » a un champ et **aucune migration** n'est prévue ; `RolesGuard` est synchrone et juge `request.user.role`, posé par `JwtAuthGuard` depuis le jeton sans relire la base ; deux contrôleurs portent `@Roles(UserRole.ADMIN)` au niveau classe (`venues-admin.controller.ts`, `account-admin.controller.ts`) ; `PrismaModule` est `@Global()`.
- **Ordre des commits de ce lot** (D328, D334) : (1) **ce fichier, SEUL** ; (2) la consigne en pièce, la règle des portes (commitée AVANT toute passe), la lecture adverse, la mesure de R-1 et les modes de défaillance ; (3) les tests et les pièces de leurs rouges, AVANT le code ; (4) le code ; (5) le harnais, les pièces des campagnes, les audits de secrets AVANT de commiter les pièces ; (6) la première écriture d'autorité, SEULE : l'arbitrage de Ko ; (7) les écritures de clôture, la passe D277, le contrôle de fin de lot. Toute extension de cette table : un commit propre, AVANT le fichier qu'elle couvre. Une commande qui commite s'enchaîne par `&&`, jamais par `;`.
- **Écrit pour ne pas se lire comme tenu** : cette table dit ce que le lot **prévoit** de toucher. Elle ne dit pas qu'une garde mord ni qu'une mesure a eu lieu : chacun se **mesure** et se rapporte avec son chiffre.

## B. Les fichiers de CE lot — chemins COMPLETS

**Le code du serveur — la relecture du rôle et du statut sur les routes ADMIN** (R-2 : une seule lecture par appel, à un seul endroit, jamais une copie par contrôleur) :

```
apps/api/src/auth/roles.guard.ts
apps/api/src/auth/admin-access.ts
```

**Les tests du lot** (écrits AVANT le code ; leurs rouges versés avant le premier commit de code) — NEUFS :

```
apps/api/src/auth/admin-access.spec.ts
apps/api/src/auth/admin-routes-source-guard.spec.ts
apps/api/test/int/admin-live-role.int-spec.ts
e2e/specs/r72-admin-retrograde.e2e.ts
```

**Les tests EXISTANTS que le lot modifie**, avec leur motif (déclarés dès l'ouverture : ils affirment l'ancien comportement ou l'ancienne signature) :

```
apps/api/src/auth/roles.guard.spec.ts
```

- `roles.guard.spec.ts` : il construit `new RolesGuard(new Reflector())` et appelle `canActivate` en synchrone ; le garde gagne une dépendance (la lecture du compte) et une réponse asynchrone. Les cas du rôle insuffisant, de l'absence d'identité et de la route sans `@Roles` doivent rester vrais SANS lecture de la base — c'est ce que la modification doit prouver.

**Le harnais du lot** (D272), nommé par son chemin complet :

```
neutralisation/neutralize-r72.py
```

**Les pièces de preuve de ce lot** (`docs/preuves/D370/`, exemptées du compteur par D292) :

```
docs/preuves/D370/table-ouverture.md
docs/preuves/D370/consigne.md
docs/preuves/D370/regle-portes.md
docs/preuves/D370/lecture-adverse/lecture-adverse.md
docs/preuves/D370/mesures/routes-admin.md
docs/preuves/D370/modes-de-defaillance.md
docs/preuves/D370/scenarios-ko.md
docs/preuves/D370/passe-d277.txt
docs/preuves/D370/controle-fin-de-lot.txt
```

**Les trois fichiers d'autorité** (écrits en dernier ; l'arbitrage de Ko en PREMIÈRE écriture) :

```
ZWADJ_CONTINUITE.md
ZWADJ_BACKLOG.md
AGENTS.md
```

## C. Fichiers CONDITIONNELS — chacun avec sa condition (le rapport dit lesquels existent)

- **Tout autre test ou spec EXISTANT** que le code rendrait faux (par exemple `apps/api/test/int/rbac.int-spec.ts`, `apps/api/test/int/rbac-all-routes.int-spec.ts`, `apps/api/test/int/venues-admin.int-spec.ts`, `apps/api/test/int/admin-moderation.int-spec.ts`, `apps/api/test/int/admin-audit.int-spec.ts`, `apps/api/test/int/first-admin.int-spec.ts`, les doubles de garde d'autres specs) : **condition** — un test existant devient faux ; il est déclaré par son chemin complet, par extension, AVANT son commit, avec son motif. **Prédiction** : aucun (les routes ADMIN testées créent leur admin en base ; le rouge d'un test existant serait lui-même un constat).
- **`apps/api/src/app.module.ts` ou `apps/api/src/auth/auth.module.ts`** : **condition** — l'injection de la lecture du compte dans `RolesGuard` exige une déclaration de fournisseur (R-4 : « les contrôleurs seulement si R-2 l'exige »). **Prédiction** : aucun (`PrismaModule` est global).
- **`apps/api/src/auth/auth.types.ts` ou `apps/api/src/auth/auth.decorators.ts`** : **condition** — le type de l'utilisateur authentifié ou un décorateur doit changer. **Prédiction** : aucun.
- **Un contrôleur** (`apps/api/src/venues/venues-admin.controller.ts`, `apps/api/src/account/account-admin.controller.ts`, ou un autre) : **condition** — la mesure de R-1 trouve une route ADMIN qui échappe à la garde (marquée autrement) ; elle est alors fermée dans ce lot, avec une garde de source. **Prédiction** : aucun (les deux contrôleurs sont `@Roles(UserRole.ADMIN)` au niveau classe).
- **`apps/pro/src/admin/*` et leurs tests** (`admin-texts.ts`, `venue-queue-page.tsx`, `venue-review-page.tsx`, `deletion-requests-page.tsx`) : **condition** — la mesure de R-4 montre que l'écran `/admin` ne sait pas lire le 403 neuf (il planterait au lieu de dire « accès refusé »). **Prédiction** : aucun (`classifyAdminError` lit déjà 401 et 403 comme « droits »).
- **`e2e/fixtures/harness.ts`** : **condition** — l'e2e a besoin d'une aide neuve (rétrograder un compte en base jetable). **Prédiction** : l'aide vit dans la spec ; aucun.
- **Un harnais EXISTANT désigné par l'outil de désignation des campagnes touchées**, ou dont une ancre ou un titre est périmé par ce lot : **condition** — il est déclaré par son **chemin complet** dans une extension, **dès sa désignation ou sa découverte** (règle de Ko, rang 62, 1 b) et AVANT son commit, et rejoué EN ENTIER. **Prédiction** : `neutralisation/neutralize-r44.py`, `neutralize-r56.py` ou `neutralize-adm1.py`/`neutralize-adm2.py` peuvent être désignés par le croisement de `git diff --name-only HEAD` avec les fichiers qu'ils lisent ; on ne l'écrit pas comme certain.
- **`docs/preuves/D370/rouges/`**, **`docs/preuves/D370/neutralisation/`**, **`docs/preuves/D370/portes/`**, **`docs/preuves/D370/outils/`**, les audits de secrets et leurs tris (`docs/preuves/D370/audit-secrets-*.txt`, `docs/preuves/D370/tri-audit-*.txt`), `docs/preuves/D370/mesures/` autres que la liste des routes : **condition** — la pièce existe parce que la mesure a eu lieu ; chaque fichier versé est ajouté à cette table par extension AVANT son commit.
- **`docs/preuves/D370/intermittence/`** : **condition** — l'intermittence d'amorçage des tests d'intégration (D355) revient ; la trace complète est versée.

## D. Ce que cette table NE déclare PAS

- **`apps/client/`, `packages/ui/`, `packages/api-client/`, `packages/types/`, `packages/i18n/`** ; **toute migration** ; **tout contrat d'API neuf** (R-4 : arrêt).
- **La base de développement de Ko** (aucune lecture, aucune écriture), tout fichier `.env`.
- **R-6, hors lot** : la MFA (rang 73, cadrage) ; le PIN du changement obligatoire (entrée de backlog `[PRO][IDENTITÉ]`) ; la réactivation et le changement de rôle d'un membre ; l'écran admin du recours ; les PIN des pièces de `r58` (l'outil de versement doit les masquer) ; `verifier-mutations.py` et l'ancre double ; l'intermittence de `session-switch.test.tsx` ; le nom d'utilisateur dans les sorties d'audit.
- **Les routes qui n'exigent pas ADMIN** : elles ne gagnent aucune lecture (D-9 dit « sur les routes ADMIN »).

## Extensions de la table

(Aucune à l'ouverture. Chaque extension s'ajoute ici, en commit propre, AVANT les fichiers qu'elle couvre.)

**Extension 1** (06/12/2026) — commitée SEULE, avant les fichiers qu'elle couvre. La lecture adverse (LA-1, `docs/preuves/D370/lecture-adverse/lecture-adverse.md`) a conclu que la lecture du compte passe par un **port étroit** et son adaptateur Prisma (le garde ne connaît pas Prisma, D187 ; patron de `STAFF_STORE`), fournis dans `AppModule` (un `APP_GUARD` se résout dans le contexte d'`AppModule`). Elle remplit la condition de la table, § C : « l'injection de la lecture du compte dans `RolesGuard` exige une déclaration de fournisseur ». Le port et le verdict vivent dans `admin-access.ts` (déjà déclaré) ; les deux fichiers de plus :

```
apps/api/src/auth/admin-account.prisma.ts
apps/api/src/app.module.ts
```

**Extension 2** (06/12/2026) — commitée SEULE, avant les fichiers qu'elle couvre : **les pièces des rouges contre `d65569f`** (le commit des pièces de rouge précède le premier commit de code, D334 item 5) et l'outil qui les verse. Les cinq familles jouées (unitaire, intégration, existants de l'API, e2e neuve, e2e existante) et le `typecheck` de l'API ; la lecture et ses contradictions avec la règle (D291). Les fichiers de test sont ceux de l'arbre, normalisés en CRLF AVANT le jeu. L'audit de secrets « a » (D298) est joué avant le commit de ces pièces, et sa sortie scellée entre avec elles :

```
docs/preuves/D370/outils/verser.py
docs/preuves/D370/rouges/jouer-rouges.py
docs/preuves/D370/rouges/lire-rouges.py
docs/preuves/D370/rouges/avant-api.txt
docs/preuves/D370/rouges/avant-int.txt
docs/preuves/D370/rouges/avant-existants-api.txt
docs/preuves/D370/rouges/avant-e2e.txt
docs/preuves/D370/rouges/avant-e2e-existant.txt
docs/preuves/D370/rouges/avant-typecheck.txt
docs/preuves/D370/rouges/lecture-lire-rouges.txt
docs/preuves/D370/rouges/lecture-des-rouges.md
docs/preuves/D370/audit-secrets-d370a.txt
```

**Extension 3** (06/12/2026) — commitée SEULE, avant le fichier qu'elle couvre : **le tri de l'audit de secrets « a »** (30 alertes absentes de la sortie scellée précédente, chacune lue au contexte ; contrôle « 0 valeur réelle »). La sortie scellée `audit-secrets-d370a.txt` est déjà déclarée par l'extension 2 :

```
docs/preuves/D370/tri-audit-d370a.txt
```

**Extension 4** (06/12/2026) — commitée SEULE, avant les fichiers qu'elle couvre. **La déclaration du fournisseur se déplace d'`AppModule` à `AuthModule`** (première exécution du code, rouge de DI mesuré : « Nest can't resolve dependencies of the RolesGuard (Reflector, ?) … ADMIN_ACCOUNT_READER … in the AuthModule module ») : `AuthModule` déclare AUSSI `RolesGuard` dans ses `providers` (une instance sans usage de garde, préexistante) et lui aurait donné SA propre instance du lecteur ; la déclarer dans `AuthModule` et l'EXPORTER (le patron déjà écrit pour `JwtModule`, « les APP_GUARD déclarés dans app.module doivent pouvoir résoudre… ») donne **une seule instance** que l'`APP_GUARD` d'`AppModule` résout par l'import. `apps/api/src/app.module.ts` (extension 1) n'est donc **PAS modifié** (le fichier reste cité par la table, jamais commité ; le rapport le dit) ; `apps/api/src/auth/auth.module.ts` (condition de la table, § C) est modifié. **Correction d'un test NEUF après son rouge** (`admin-routes-source-guard.spec.ts`, la liste des fichiers qui nomment le port : `app.module.ts` → `auth/auth.module.ts`) et **correction d'un test modifié** (`roles.guard.spec.ts` : le garde met à jour `request.user.role` sur l'objet reçu, les cas de la première famille partageaient deux objets `client` et `pro` entre tests — une fuite d'état que le code rend visible ; chaque cas reçoit sa copie) — déclarées avec empreinte avant et après, rejouées contre le code d'avant, dans `docs/preuves/D370/corrections-tests-apres-rouges.txt` :

```
apps/api/src/auth/auth.module.ts
docs/preuves/D370/corrections-tests-apres-rouges.txt
```

**Extension 5** (06/12/2026) — commitée SEULE, avant les fichiers qu'elle couvre : **la construction du harnais** `neutralisation/neutralize-r72.py` (déjà déclaré, § B) : l'assembleur (copie de l'infrastructure calibrée de `neutralize-r69.py`, jamais promu en instrument, D291) et les titres relevés par la découverte (`R72_DECOUVERTE=1`, deux passes : la première a abandonné sur la cible S-2 dont la mutation contenait son ancre deux fois, corrigée ; la seconde, filtrée sur S-/X-). Les titres sont un littéral du harnais :

```
docs/preuves/D370/neutralisation/construction/assembler-r72.py
docs/preuves/D370/neutralisation/construction/titres.json
```

**Extension 6** (06/12/2026) — commitée SEULE, avant les fichiers qu'elle couvre : **les pièces d'après le code** (campagne `neutralize-r72.py` 19 sur 19, sa découverte, la désignation des campagnes touchées par `lancer-touchees.py` — une seule, `r72` —, les empreintes des harnais, les six portes et la seconde passe e2e, les premières mesures d'après le code, le rejeu des tests corrigés contre le code d'avant), versées MASQUÉES par `docs/preuves/D370/outils/verser.py` (déclaré à l'extension 2), et l'audit de secrets « b » avec son tri :

```
docs/preuves/D370/neutralisation/campagne-r72.txt
docs/preuves/D370/neutralisation/decouverte-r72.txt
docs/preuves/D370/neutralisation/decouverte-r72-bis.txt
docs/preuves/D370/neutralisation/designation.txt
docs/preuves/D370/neutralisation/empreintes-harnais-apres.txt
docs/preuves/D370/neutralisation/r72-journaux/A-1-int.log
docs/preuves/D370/neutralisation/r72-journaux/A-1-source.log
docs/preuves/D370/neutralisation/r72-journaux/A-3-source.log
docs/preuves/D370/neutralisation/r72-journaux/G-1-garde.log
docs/preuves/D370/neutralisation/r72-journaux/G-1-int.log
docs/preuves/D370/neutralisation/r72-journaux/G-2-garde.log
docs/preuves/D370/neutralisation/r72-journaux/G-2-int.log
docs/preuves/D370/neutralisation/r72-journaux/G-3-garde.log
docs/preuves/D370/neutralisation/r72-journaux/G-3-int.log
docs/preuves/D370/neutralisation/r72-journaux/G-4-garde.log
docs/preuves/D370/neutralisation/r72-journaux/G-4-int.log
docs/preuves/D370/neutralisation/r72-journaux/G-5-garde.log
docs/preuves/D370/neutralisation/r72-journaux/G-5-int.log
docs/preuves/D370/neutralisation/r72-journaux/G-5-source.log
docs/preuves/D370/neutralisation/r72-journaux/G-6-garde.log
docs/preuves/D370/neutralisation/r72-journaux/G-6-int.log
docs/preuves/D370/neutralisation/r72-journaux/G-7-garde.log
docs/preuves/D370/neutralisation/r72-journaux/G-7-int.log
docs/preuves/D370/neutralisation/r72-journaux/S-1-source.log
docs/preuves/D370/neutralisation/r72-journaux/S-2-garde.log
docs/preuves/D370/neutralisation/r72-journaux/S-2-source.log
docs/preuves/D370/neutralisation/r72-journaux/S-4-source.log
docs/preuves/D370/neutralisation/r72-journaux/V-1-garde.log
docs/preuves/D370/neutralisation/r72-journaux/V-1-int.log
docs/preuves/D370/neutralisation/r72-journaux/V-1-verdict.log
docs/preuves/D370/neutralisation/r72-journaux/V-2-garde.log
docs/preuves/D370/neutralisation/r72-journaux/V-2-int.log
docs/preuves/D370/neutralisation/r72-journaux/V-2-verdict.log
docs/preuves/D370/neutralisation/r72-journaux/V-3-garde.log
docs/preuves/D370/neutralisation/r72-journaux/V-3-int.log
docs/preuves/D370/neutralisation/r72-journaux/V-3-verdict.log
docs/preuves/D370/neutralisation/r72-journaux/V-4-garde.log
docs/preuves/D370/neutralisation/r72-journaux/V-4-int.log
docs/preuves/D370/neutralisation/r72-journaux/V-4-verdict.log
docs/preuves/D370/neutralisation/r72-journaux/V-5-garde.log
docs/preuves/D370/neutralisation/r72-journaux/V-5-int.log
docs/preuves/D370/neutralisation/r72-journaux/V-5-verdict.log
docs/preuves/D370/neutralisation/r72-journaux/X-1-e2e-r72.log
docs/preuves/D370/neutralisation/r72-journaux/X-2-e2e-r72.log
docs/preuves/D370/neutralisation/r72-journaux/prevol-e2e-r72.log
docs/preuves/D370/neutralisation/r72-journaux/prevol-garde.log
docs/preuves/D370/neutralisation/r72-journaux/prevol-int.log
docs/preuves/D370/neutralisation/r72-journaux/prevol-source.log
docs/preuves/D370/neutralisation/r72-journaux/prevol-verdict.log
docs/preuves/D370/portes/_index.txt
docs/preuves/D370/portes/typecheck.txt
docs/preuves/D370/portes/lint.txt
docs/preuves/D370/portes/test.txt
docs/preuves/D370/portes/build.txt
docs/preuves/D370/portes/test-int.txt
docs/preuves/D370/portes/test-e2e.txt
docs/preuves/D370/portes/etat-machine-pendant.txt
docs/preuves/D370/portes/FIN
docs/preuves/D370/portes/test-e2e-passe-2.txt
docs/preuves/D370/portes/test-e2e-passe-2-etat.txt
docs/preuves/D370/rouges/apres-api.txt
docs/preuves/D370/rouges/apres-int.txt
docs/preuves/D370/rouges/apres-existants-api.txt
docs/preuves/D370/rouges/apres-e2e.txt
docs/preuves/D370/rouges/apres-e2e-existant.txt
docs/preuves/D370/rouges/apres-typecheck.txt
docs/preuves/D370/rouges/avant-corrige-api.txt
docs/preuves/D370/rouges/avant-corrige-int.txt
docs/preuves/D370/audit-secrets-d370b.txt
docs/preuves/D370/tri-audit-d370b.txt
```

**Extension 7** (06/12/2026) — commitée SEULE, avant les fichiers qu'elle couvre : **les trois outils de la clôture**, copies adaptées des outils de D369 (pièces, jamais promues en instruments, D291) — la passe D277 dans les deux sens (motifs de ce lot), le classement qui lit la passe « après », le contrôle de fin de lot (calibré sur deux bras, il imprime ce qu'il a examiné) :

```
docs/preuves/D370/outils/passe-d277.py
docs/preuves/D370/outils/classer-d277.py
docs/preuves/D370/outils/controle-fin-de-lot.py
```
