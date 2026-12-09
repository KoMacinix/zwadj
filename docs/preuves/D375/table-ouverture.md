# D375 — rang 77 — table d'ouverture

Lot : **MFA-3, l'inscription d'un administrateur à la MFA (drapeau FERMÉ)** — `POST /auth/mfa/enroll/start { challengeToken, enrollmentCode }` (le secret tiré, chiffré, gardé NON confirmé, rendu UNE fois en Base32 groupé et en lien `otpauth://`) ; `POST /auth/mfa/enroll/confirm { challengeToken, code }` (le premier code valide confirme : sous le verrou du compte, rôle et statut relus, la ligne du facteur naît, dix codes de secours tirés et rendus UNE fois, le code d'inscription consommé, la session s'ouvre avec sa preuve) ; les types et le client d'API. Aucun écran (MFA-4). Cadrage : `docs/preuves/D371/cadrage.md` (§ 2.4, § 4 MD-7, MD-9, MD-14, § 5, § 6.2).

## A. Le départ

- **SHA de départ** : `c87e19ee3828c76b7b91d5beedb803bb197e02ac` (clôture de D374), relevé par `git rev-parse HEAD` et `git rev-parse origin/main` (les deux identiques, après `git fetch`), arbre propre à l'ouverture (`git status --porcelain` : 0 ligne avant la création de CE fichier), 0 stash, branche `main`.
- **Numéro** : D375, pris en lisant le registre de `ZWADJ_CONTINUITE.md` (dernière ligne `^| D[0-9]+ |` : D374).
- **Reprise (consigne, § 0), relevée avant toute écriture** : rang 76 CLOS SUR LE CODE (D374), POUSSÉ ; compteur POUR MÉMOIRE CINQUANTE-QUATRE ; « RANG 77 : EN ATTENTE DE CADRAGE DU RELECTEUR » (candidat MFA-3) ; `origin/main` = `c87e19e` ; aucun écart.
- **Poste à l'ouverture** (08/12/2026) : sur secteur (`Win32_Battery.BatteryStatus` = 2, charge 100 %), RAM libre 5 938 Mo, `chrome` 0, `headless_shell` 0, Docker Desktop lancé et `zwadj-db` « Up 3 hours » (constatés à l'ouverture : la session ne les a pas démarrés), Node 22.23.5, pnpm 10.34.4.
- **Ce que la consigne décide** (texte complet dans `consigne.md`) : **1 a** — rang 77 = MFA-3 tel que le cadrage § 2.4 et § 6.2 le délimitent, lot de code, il compte (D283) : CINQUANTE-QUATRE → CINQUANTE-CINQ ; **1 b** — S-449 à S-464 (D374) ratifiées par adoption ; **1 c** — la correction de `staff-lock.test.tsx` acceptée ; **1 d** — les deux routes de l'inscription, et rien de plus, autorisées ; **1 e** — Ko ne verra rien ; **R-1 à R-7**.
- **Aucune migration** (R-5) : les tables `admin_mfa_enrollments`, `admin_mfa_enrollment_codes`, `admin_mfa_factors`, `admin_mfa_backup_codes`, `admin_mfa_challenges` et `refresh_tokens.mfa_verified_at` existent depuis D372 (`apps/api/prisma/migrations/20261206120000_admin_mfa/migration.sql`, lue). Un besoin de colonne ⇒ ARRÊT, rapport (DR8).
- **Contrats** : ceux du cadrage § 5 et RIEN de plus (1 d) — deux routes neuves, leurs types, leur client. `AdminMfaAuthClient` reçoit deux méthodes ; `AuthClient` ne change pas (le piège des doubles littéraux, S-449). Tout autre contrat ⇒ ARRÊT.
- **Base de développement de Ko** : aucune lecture, aucune écriture. Aucun `.env` lu ni écrit.
- **Règle d'arrêt** : un écart à la reprise ⇒ arrêt (aucun) ; une migration, un contrat hors § 5 ⇒ arrêt ; poste sur batterie ⇒ aucune commande du lot ; un fichier hors de cette table au diff ⇒ arrêt, extension déclarée AVANT le fichier.
- **Ordre des commits de ce lot** (D328, D334) : (1) **ce fichier, SEUL** ; (2) la consigne en pièce, la règle des portes (commitée AVANT toute passe), la lecture adverse, les modes de défaillance ; (3) les tests ; (4) les pièces des rouges contre `c87e19e`, **AVANT le code**, avec l'audit de secrets (a) et son tri ; (5) le code ; (6) le harnais `neutralize-r77.py` ; (7) les pièces de la campagne, des campagnes touchées, des mesures et des portes, **l'audit (b) AVANT de les commiter** ; (8) la première écriture d'autorité, SEULE : l'arbitrage de Ko ; (9) les écritures de clôture, la passe D277, le contrôle de fin de lot. Toute extension de cette table : un commit propre, AVANT le fichier qu'elle couvre. Une commande qui commite s'enchaîne par `&&`, jamais par `;`.
- **Écrit pour ne pas se lire comme tenu** : cette table dit ce que le lot **prévoit** de toucher. Elle ne dit pas qu'une garde mord ni qu'une mesure a eu lieu.

## B. Les fichiers de CE lot — chemins COMPLETS

**Le code de production — l'API** :

```
apps/api/src/mfa/mfa-enroll.ts
apps/api/src/mfa/admin-mfa-enrollment.prisma.ts
apps/api/src/auth/admin-mfa-login.service.ts
apps/api/src/auth/auth.service.ts
apps/api/src/auth/auth.controller.ts
apps/api/src/auth/auth.module.ts
apps/api/src/auth/auth.throttle.ts
```

- `mfa-enroll.ts` (neuf) : le module PUR des décisions de l'inscription (le tirage du secret, sa mise en forme Base32 groupée et `otpauth://`, l'orchestration de `start` et de `confirm` sur des ports, le compte du calcul payé par issue). `admin-mfa-enrollment.prisma.ts` (neuf) : l'ADAPTATEUR — une classe nue, construite par `AuthModule` (comme `admin-mfa-challenges.prisma.ts`), qui lit et écrit sous le verrou du compte ; il ne décide rien. `admin-mfa-login.service.ts` : deux méthodes de plus et un fournisseur injecté (`ADMIN_MFA_ENROLLMENT`) — aucune construction directe n'existe (relevé : 0). `auth.service.ts` : `enrollStart` et `enrollConfirm`, sur le patron de `verifyMfa` (son constructeur ne change pas). `auth.controller.ts` : les deux routes, `@Public()`, `Cache-Control: no-store`. `auth.throttle.ts` : la clé `mfaEnroll`, sur le MÊME levier de test (D128).
- `env.ts` n'est PAS touché : `ADMIN_MFA_ENFORCEMENT_AVAILABLE` reste `false` (R-1).

**Le code de production — les types et le client d'API** :

```
packages/types/src/auth.ts
packages/api-client/src/auth-client.ts
```

- `packages/api-client/src/index.ts` n'est pas touché : `AdminMfaAuthClient` y est déjà exporté.
- `@zwadj/types` se lit COMPILÉ (note de D369) : une construction avant l'API et les scripts.

**Les tests — neufs** :

```
apps/api/src/mfa/mfa-enroll.spec.ts
apps/api/test/int/admin-mfa-enroll.int-spec.ts
```

**Les tests — existants, modifiés (déclarés)** :

```
apps/api/src/mfa/mfa-source-guard.spec.ts
apps/api/test/int/setup-env.ts
apps/api/test/int/row-lock.ts
packages/api-client/src/auth-client.test.ts
```

- `mfa-source-guard.spec.ts` : la liste FERMÉE des modules purs gagne `mfa-enroll.ts` ; rien d'autre ne change de nature. `setup-env.ts` : le levier de limite de la route neuve (D128). `row-lock.ts` : la table `users` entre dans la liste FERMÉE des tables dont on tient une ligne (le verrou du compte de la course « rétrogradé entre `start` et `confirm` »). `auth-client.test.ts` : les tests des deux méthodes neuves.
- ⚠ **Les intégrations et l'e2e EXISTANTES ne sont PAS modifiées** (R-3) : drapeau fermé, la connexion est identique.

**Le harnais** :

```
neutralisation/neutralize-r77.py
```

**Les pièces d'ouverture** :

```
docs/preuves/D375/table-ouverture.md
docs/preuves/D375/consigne.md
docs/preuves/D375/regle-portes.md
docs/preuves/D375/lecture-adverse/lecture-adverse.md
docs/preuves/D375/modes-de-defaillance.md
```

**Les rouges contre `c87e19e`** (D334, 5) :

```
docs/preuves/D375/rouges/jouer-rouges.py
docs/preuves/D375/rouges/lire-rouges.py
docs/preuves/D375/rouges/avant-api.txt
docs/preuves/D375/rouges/avant-int.txt
docs/preuves/D375/rouges/avant-clients.txt
docs/preuves/D375/rouges/lecture-lire-rouges.txt
docs/preuves/D375/rouges/lecture-des-rouges.md
```

**Les audits de secrets (D298)** :

```
docs/preuves/D375/audit-secrets-d375a.txt
docs/preuves/D375/tri-audit-d375a.txt
docs/preuves/D375/audit-secrets-d375b.txt
docs/preuves/D375/tri-audit-d375b.txt
```

**Les mesures** (R-4 : en-têtes `no-store` ; MD-14 : le journal RÉEL ; R-6 : la couverture des `.py` par l'outil des campagnes touchées) :

```
docs/preuves/D375/mesures/cache-control.txt
docs/preuves/D375/mesures/journal-reel.txt
docs/preuves/D375/neutralisation/campagne-r77.txt
docs/preuves/D375/neutralisation/touchees.txt
docs/preuves/D375/neutralisation/couverture-py.txt
```

- Les journaux des campagnes (`.neutralisation-journaux/`) : **CONDITIONNELS**, chemins complets déclarés par extension s'ils sont versés.
- **Les campagnes touchées** : leur liste n'existe qu'après la désignation (`lancer-touchees.py`, aveugle aux `.py`, S-448) ; **`neutralisation/neutralize-r62.py`, `neutralisation/neutralize-r72.py`, `neutralisation/neutralize-r74.py` et `neutralisation/neutralize-r76.py`** sont désignées À LA MAIN par R-6 (jouées EN ENTIER) ; leurs fichiers ne sont **CONDITIONNELS** à modification que si une ancre est périmée par ce lot (condition : « MUTATION NON POSÉE » ou « ancre introuvable » à leur lancement) — l'extension, AVANT la modification, dit laquelle. Le bilan de ces campagnes entre par extension, chemin complet.

**Les portes** :

```
docs/preuves/D375/portes/passe-1.txt
docs/preuves/D375/portes/e2e-passe-2.txt
```

- Les journaux de chaque porte produits par `passe-secteur.sh` : déclarés par extension, chemins complets, dès qu'ils existent.

**Les écritures d'autorité et la clôture** :

```
ZWADJ_CONTINUITE.md
ZWADJ_BACKLOG.md
AGENTS.md
docs/preuves/D375/scenarios-ko.md
docs/preuves/D375/passe-d277.txt
docs/preuves/D375/controle-fin-de-lot.txt
docs/preuves/D375/outils/controle-fin-de-lot.sh
```

## C. Extensions

*(aucune à l'ouverture)*

**Extension 1** (08/12/2026, AVANT le commit des tests qui l'emploient) — `apps/api/test/int/log-capture.ts` : l'application dont le journal est capturé gagne une option `adminMfaEnforced` (le MÊME mécanisme que `createTestApp`, R-1 : le fournisseur `ADMIN_MFA_ENFORCEMENT` remplacé par son nom, jamais l'environnement). Sans option, le comportement est EXACTEMENT celui d'aujourd'hui (les cinq intégrations qui l'appellent ne sont pas modifiées). Raison : MD-14c mesure le journal RÉEL pendant un parcours d'inscription, qui exige le drapeau levé ; sans cette option la mesure ne verrait que des refus.

```
apps/api/test/int/log-capture.ts
```

**Extension 2** (08/12/2026, AVANT la correction du test et AVANT les pièces des rouges) — la PREMIÈRE passe des rouges a trouvé un défaut de mes tests (14 rouges par `TypeError`, illisibles comme morsures : `rouges/premiere-passe/lecture.md`). Sont déclarés : la première passe, gardée telle quelle à côté de la passe qui la remplace, et les deux outils de versement masqué de ce lot (le versement des pièces passe par eux ; le second cherche les formes du secret TOTP, que le masquage de D372 ne connaît pas). La correction du test elle-même touche un fichier DÉJÀ déclaré (`apps/api/test/int/admin-mfa-enroll.int-spec.ts`).

```
docs/preuves/D375/rouges/premiere-passe/lecture.md
docs/preuves/D375/rouges/premiere-passe/avant-api.txt
docs/preuves/D375/rouges/premiere-passe/avant-int.txt
docs/preuves/D375/rouges/premiere-passe/avant-clients.txt
docs/preuves/D375/outils/chercher-secrets.py
docs/preuves/D375/outils/verser-masque.sh
```

**Extension 3** (08/12/2026, AVANT la modification) — `neutralisation/neutralize-r76.py` (D374) REFUSE de jouer (code 2, 0 s : « ARBRE NON CONFORME AU DÉPART : V-8 : ancre ×3 ») : l'ancre de sa cible V-8 (`this.challenges.reserve(tokenHash, MFA_LIMITS.CHALLENGE_MAX_ATTEMPTS)`, dans `admin-mfa-login.service.ts`) était unique ; le service de ce lot porte deux appels identiques de plus (`enrollStart`, `enrollConfirm`). Le harnais est REPORTÉ sur une ancre qui inclut la ligne suivante (`readAccount:`), propre à la vérification ; la faute mutée (le budget du défi passe de cinq à six) est INCHANGÉE. Condition déclarée à la table : « ancre introuvable ou multiple à son lancement » — remplie.

```
neutralisation/neutralize-r76.py
```

**Extension 4** (08/12/2026, AVANT la modification) — `apps/api/src/auth/admin-routes-source-guard.spec.ts` (garde de D370, liste FERMÉE des fichiers qui nomment `ADMIN` comme valeur) est ROUGE à cause de ce lot : l'adaptateur de l'inscription (`apps/api/src/mfa/admin-mfa-enrollment.prisma.ts`) relit le rôle du compte sous verrou (« ce compte est-il encore un ADMIN ? ») et n'y figure pas. **Trouvé par le pré-vol de la campagne `r72`, PAS par une porte** : ce lot n'avait joué que ses propres tests unitaires, pas toute la suite de l'API — défaut de la session, déclaré. L'entrée porte sa raison écrite, comme les autres : une décision d'ÉLIGIBILITÉ à s'inscrire, aucune route ouverte (patron de `mfa/mfa-session.ts`). Aucune autre garde n'est touchée.

```
apps/api/src/auth/admin-routes-source-guard.spec.ts
```

**Extension 5** (08/12/2026, AVANT les pièces d'après le code) — ce que les passes ont produit et que ce lot verse, MASQUÉ, chemins complets : la console de chacune des campagnes touchées, jouées EN ENTIER (la première tentative de `r76` et de `r72`, refusées au pré-vol, gardées à côté de leur rejeu), les cinq essais de J-9 de `r33` joué seul, les journaux des six portes et l'état machine, et la déclaration de la veille (S-338).

```
docs/preuves/D375/neutralisation/touchees/r74.txt
docs/preuves/D375/neutralisation/touchees/r76-premier-essai.txt
docs/preuves/D375/neutralisation/touchees/r76.txt
docs/preuves/D375/neutralisation/touchees/r72-premier-essai.txt
docs/preuves/D375/neutralisation/touchees/r72.txt
docs/preuves/D375/neutralisation/touchees/r71.txt
docs/preuves/D375/neutralisation/touchees/r58.txt
docs/preuves/D375/neutralisation/touchees/r33.txt
docs/preuves/D375/neutralisation/touchees/r33-j9-essais.txt
docs/preuves/D375/neutralisation/touchees/r62.txt
docs/preuves/D375/neutralisation/touchees/r44.txt
docs/preuves/D375/neutralisation/touchees/index.txt
docs/preuves/D375/portes/typecheck.txt
docs/preuves/D375/portes/lint.txt
docs/preuves/D375/portes/test.txt
docs/preuves/D375/portes/build.txt
docs/preuves/D375/portes/test-int.txt
docs/preuves/D375/portes/test-e2e.txt
docs/preuves/D375/portes/etat-machine-pendant.txt
docs/preuves/D375/portes/veille.txt
```

**Extension 6** (08/12/2026, AVANT les pièces d'après le code) — la pièce qui rend le BILAN des campagnes touchées (comptes, premières tentatives refusées et leurs causes, J-9 de `r33`, la reprise lancée par erreur), à côté de `touchees.txt` ; la table d'ouverture l'avait omise (la liste de D374 la portait par son extension 1).

```
docs/preuves/D375/neutralisation/bilan-touchees.txt
```
