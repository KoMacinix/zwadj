# D372 — rang 74 — table d'ouverture

Lot : **MFA-1 — le moteur et la base de la MFA des comptes ADMIN (D-7), drapeau fermé, AUCUNE route.** Les modules purs (TOTP et Base32 sur `node:crypto`, coffre AES-256-GCM, codes de secours et d'inscription, décision de pause et de verrou, entrées d'audit), la variable `MFA_ENCRYPTION_KEY`, le drapeau `ADMIN_MFA_ENFORCED`, LA migration (cinq tables neuves et une colonne nulle `refresh_tokens.mfa_verified_at`), le port et l'adaptateur, le script `admin:mfa-reset`, et `admin:promote` qui délivre le code d'inscription ; l'anonymisation d'un compte EFFACE ses lignes de MFA (limite 12 du cadrage, réponse de Ko). La connexion ne change pas.

## A. Le départ

- **SHA de départ** : `cb1ddb223cf0be997e8d2deed841c9226314a22d` (clôture de D371). `HEAD` = `origin/main` après `git fetch` (les deux sur ce SHA), arbre propre (`git status --porcelain` : 0 ligne), 0 stash, branche `main`.
- **Numéro** : D372, pris en lisant le registre de `ZWADJ_CONTINUITE.md` (dernière ligne `^| D[0-9]+ |` : D371).
- **Reprise (consigne, § 0), relevée avant toute écriture** : rang 73 CLOS (cadrage, D371) ; compteur POUR MÉMOIRE CINQUANTE ET UN ; « RANG 74 : EN ATTENTE DE CADRAGE DU RELECTEUR » ; `origin/main` = `cb1ddb2` ; aucun écart.
- **Poste à l'ouverture** (06/12/2026) : sur secteur (Win32_Battery `BatteryStatus` = 2, charge 100 %), RAM libre 6 698 Mo, `chrome` 0, `headless_shell` 0, `zwadj-db` « Up 7 days », Node 22.23.5, pnpm 10.34.4.
- **Ce que la consigne décide** (texte complet dans `consigne.md`) : **1 a** — Q1 (a), Q2 (a) + (c), Q3 (c), Q4 (c), Q5 (a), S-421 confirmée ; **1 b** — S-414 à S-428 ratifiées par adoption ; **1 c** — rang 74 = MFA-1 (cadrage § 6.2), lot de code, il compte (D283), CINQUANTE ET UN → CINQUANTE-DEUX ; **1 d** — LA migration autorisée par Ko (DR8), telle que le cadrage § 3 la décrit et rien de plus ; **1 e** — l'anonymisation d'un administrateur efface ses lignes de MFA ; **R-1 à R-7**.
- **Base de développement de Ko** : **aucune lecture, aucune écriture** par ce lot ; la migration s'y applique par **Ko lui-même** (geste 0 de `scenarios-ko.md`). L'intégration et l'e2e travaillent sur leurs bases jetables. **Aucun `.env` lu ni écrit.**
- **Règle d'arrêt** : un écart à la reprise ⇒ arrêt (aucun) ; **toute colonne ou table hors du cadrage § 3** ⇒ arrêt, rapport (R-4, DR8) ; **une route, un contrat d'API, une ligne de `packages/api-client` ou d'`apps/pro`** ⇒ arrêt (R-6) ; **poste sur batterie ⇒ aucune commande du lot** (R-9 de D340).
- **Ordre des commits de ce lot** (D328, D334) : (1) **ce fichier, SEUL** ; (2) la consigne en pièce, la règle des portes (commitée AVANT toute passe), la lecture adverse et les modes de défaillance relus ; (3) les tests et les pièces de leurs rouges, AVANT le code (le premier rouge : les six vecteurs de la RFC 6238, R-3) ; (4) le code ; (5) le harnais, les pièces des campagnes et des portes, **les audits de secrets AVANT de commiter les pièces** (consigne, § 3 : l'ordre est vérifié par le contrôle de fin de lot) ; (6) la première écriture d'autorité, SEULE : l'arbitrage de Ko ; (7) les écritures de clôture, la passe D277, le contrôle de fin de lot. Toute extension de cette table : un commit propre, AVANT le fichier qu'elle couvre. Une commande qui commite s'enchaîne par `&&`, jamais par `;`.
- **Écrit pour ne pas se lire comme tenu** : cette table dit ce que le lot **prévoit** de toucher. Elle ne dit pas qu'une garde mord ni qu'une mesure a eu lieu : chacun se **mesure** et se rapporte avec son chiffre.

## B. Les fichiers de CE lot — chemins COMPLETS

**La migration et le schéma** (R-4 : écrite à la main, D186 ; mesurée sur base NON VIDE, D123) :

```
apps/api/prisma/migrations/20261206120000_admin_mfa/migration.sql
apps/api/prisma/schema.prisma
```

**La configuration** (R-1 : la clé exigée PARTOUT ; le drapeau fermé par défaut et refusé fermé en production, S-418) :

```
apps/api/src/config/env.ts
apps/api/.env.example
```

**Le moteur — modules purs, port, adaptateur, vérificateur** (`apps/api/src/mfa/`, neuf) :

```
apps/api/src/mfa/totp.ts
apps/api/src/mfa/mfa-vault.ts
apps/api/src/mfa/mfa-codes.ts
apps/api/src/mfa/mfa-attempts.ts
apps/api/src/mfa/mfa-audit.ts
apps/api/src/mfa/mfa-store.types.ts
apps/api/src/mfa/admin-mfa-store.prisma.ts
apps/api/src/mfa/mfa-verifier.ts
apps/api/src/mfa/admin-mfa-reset.ts
```

**Les scripts** (R-5) :

```
apps/api/prisma/reset-admin-mfa.ts
apps/api/prisma/promote-first-admin.ts
apps/api/src/admin/first-admin.ts
apps/api/package.json
```

- `first-admin.ts` et `promote-first-admin.ts` (LA-13 du cadrage) : `admin:promote` accepte un compte déjà ADMIN et délivre le code d'inscription UNE fois, seul son haché en base, un seul vivant par compte (R-5).
- `package.json` : la ligne du script `admin:mfa-reset`, et rien d'autre (aucune dépendance : S-414).

**L'anonymisation** (1 e, limite 12 du cadrage) :

```
apps/api/src/account/account-deletion.service.ts
```

**La valeur d'essai de la clé pour les tests et l'e2e** (R-1 : comme `STAFF_PIN_HMAC_SECRET` — jamais une valeur réelle, jamais versée dans une pièce) :

```
apps/api/test/int/setup-env.ts
e2e/playwright.config.ts
```

**Les tests du lot** (écrits AVANT le code ; leurs rouges versés avant le premier commit de code) — NEUFS :

```
apps/api/src/mfa/totp.spec.ts
apps/api/src/mfa/mfa-vault.spec.ts
apps/api/src/mfa/mfa-codes.spec.ts
apps/api/src/mfa/mfa-attempts.spec.ts
apps/api/src/mfa/mfa-audit.spec.ts
apps/api/src/mfa/mfa-verifier.spec.ts
apps/api/src/mfa/admin-mfa-reset.spec.ts
apps/api/src/mfa/mfa-source-guard.spec.ts
apps/api/test/int/admin-mfa.int-spec.ts
apps/api/test/int/admin-mfa-reset.int-spec.ts
```

**Les tests EXISTANTS que le lot modifie**, avec leur motif (déclarés dès l'ouverture) :

```
apps/api/src/config/env.spec.ts
apps/api/src/admin/first-admin.spec.ts
apps/api/test/int/first-admin.int-spec.ts
apps/api/test/int/migration-non-empty.int-spec.ts
```

- `env.spec.ts` : la variable `MFA_ENCRYPTION_KEY` devient obligatoire partout — ses fixtures `baseEnv` et `prodEnv` n'ont pas la clé et ne démarreraient plus ; le drapeau est exigé `true` en production — `prodEnv` doit le porter. Les cas neufs (MD-17) s'ajoutent ; aucun cas existant n'est affaibli.
- `first-admin.spec.ts` : la transaction abstraite du script gagne les opérations du code d'inscription ; les doubles du test doivent les porter. Les cas de refus restent vrais sans code délivré.
- `first-admin.int-spec.ts` (LA-13 du cadrage, R-5) : la promotion délivre maintenant un code d'inscription ; le cas « déjà ADMIN = rien n'est écrit » devient « déjà ADMIN = un code neuf, l'ancien invalidé, aucune ligne de promotion ».
- `migration-non-empty.int-spec.ts` : il se re-pointe à chaque migration ajoutée (AGENTS.md) ; le bloc L36-3c exige d'être la DERNIÈRE migration, les blocs L35-3 et L36-3a-1 nomment la suite — ils rougiraient ; un bloc neuf mesure la migration du lot sur une base NON VIDE.

**Le harnais du lot** (D272), nommé par son chemin complet :

```
neutralisation/neutralize-r74.py
```

**Les pièces de preuve de ce lot** (`docs/preuves/D372/`, exemptées du compteur par D292) :

```
docs/preuves/D372/table-ouverture.md
docs/preuves/D372/consigne.md
docs/preuves/D372/regle-portes.md
docs/preuves/D372/lecture-adverse/lecture-adverse.md
docs/preuves/D372/modes-de-defaillance.md
docs/preuves/D372/scenarios-ko.md
docs/preuves/D372/cle-mfa-ko.md
docs/preuves/D372/passe-d277.txt
docs/preuves/D372/controle-fin-de-lot.txt
```

**Les trois fichiers d'autorité** (écrits en dernier ; l'arbitrage de Ko en PREMIÈRE écriture) :

```
ZWADJ_CONTINUITE.md
ZWADJ_BACKLOG.md
AGENTS.md
```

- `AGENTS.md` : la liste « Migrations » reçoit l'index partiel et les `CHECK` de la migration du lot (R-4) ; l'invariant du lot ; la ligne de la chaîne des rangs.

## C. Fichiers CONDITIONNELS — chacun avec sa condition (le rapport dit lesquels existent)

- **Tout autre test ou spec EXISTANT** que le code rendrait faux (par exemple `apps/api/src/staff/staff-source-guards.spec.ts`, `apps/api/test/int/account-deletion.int-spec.ts`, les tests qui comptent les tables de la base) : **condition** — un test existant devient faux ; il est déclaré par son chemin complet, par extension, AVANT son commit, avec son motif. **Prédiction** : aucun hors la liste du § B.
- **`apps/api/src/app.module.ts`, un module Nest** : **condition** — le lot a besoin d'un fournisseur. **Prédiction** : aucun (aucune route, aucun consommateur de l'API en MFA-1 ; le fournisseur de la clé naîtra avec MFA-2).
- **`packages/types/`** : **condition** — un lot suivant LIT un type de la MFA (R-4). **Prédiction** : aucun ; les constantes vivent dans `apps/api/src/mfa/`.
- **Un harnais EXISTANT désigné par l'outil de désignation des campagnes touchées**, ou dont une ancre ou un titre est périmé par ce lot : **condition** — il est déclaré par son **chemin complet** dans une extension, **dès sa désignation ou sa découverte** (règle de Ko, rang 62, 1 b) et AVANT son commit, et rejoué EN ENTIER. **Prédiction** : `neutralisation/neutralize-adm1.py` (il lit `first-admin.ts`), `neutralize-adm2.py` (il lit `account-deletion.service.ts`), `neutralize-r58.py` ou `neutralize-r59.py` (ils lisent `env.ts` ou les scripts) peuvent être désignés ; on ne l'écrit pas comme certain.
- **`docs/preuves/D372/rouges/`**, **`docs/preuves/D372/neutralisation/`**, **`docs/preuves/D372/portes/`**, **`docs/preuves/D372/outils/`**, **`docs/preuves/D372/mesures/`**, les audits de secrets et leurs tris (`docs/preuves/D372/audit-secrets-*.txt`, `docs/preuves/D372/tri-audit-*.txt`) : **condition** — la pièce existe parce que la mesure a eu lieu ; chaque fichier versé est ajouté à cette table par extension AVANT son commit.

## D. Ce que cette table NE déclare PAS

- **Toute route, tout contrat d'API, `packages/api-client/`, `apps/pro/`, `apps/client/`, `packages/ui/`, `packages/i18n/`** (R-6).
- **La base de développement de Ko** (aucune lecture, aucune écriture), tout fichier `.env`.
- **R-7, hors lot** : MFA-2 à MFA-6 ; le plafond de session d'administrateur ; la fenêtre « pendant une action » ; les jetons client et pro d'un compte suspendu ; le PIN du changement obligatoire ; l'écho du nom d'utilisateur dans les sorties d'audit ; la montée de Node.

## Extensions de la table

(Aucune à l'ouverture. Chaque extension s'ajoute ici, en commit propre, AVANT les fichiers qu'elle couvre.)

**Extension 1** (06/12/2026) — commitée SEULE, avant les fichiers qu'elle couvre : **trois tests EXISTANTS que le code du lot rendrait faux**, découverts en lisant les gardes de source qui balaient tout `apps/api/src` (condition du § C : « tout autre test existant que le code rendrait faux ») ; chacun avec son motif. Aucun n'est affaibli au-delà de ce que la décision de Ko exige ; chacun garde sa règle pour tout ce qui n'est pas la MFA.

```
apps/api/src/staff/staff-source-guards.spec.ts
apps/api/src/auth/admin-routes-source-guard.spec.ts
apps/api/src/account/account-deletion.service.spec.ts
```

- `staff-source-guards.spec.ts` (MP-11) : « `createHmac` n'est appelé que dans le hacheur du PIN » balaie TOUT `src`. Le TOTP (HMAC-SHA-1, RFC 4226, S-414) et le haché des codes de secours et d'inscription (HMAC-SHA-256 de la clé DÉRIVÉE, S-419) en appellent un. La liste fermée gagne DEUX fichiers nommés (`mfa/totp.ts`, `mfa/mfa-codes.ts`) ; tout autre site reste rouge (patron de D357 : « un site » devient « des sites NOMMÉS »).
- `admin-routes-source-guard.spec.ts` (MD-11 de D370) : la liste fermée des fichiers qui nomment ADMIN comme valeur. Deux fichiers neufs le nomment SANS ouvrir aucune route : `mfa/mfa-audit.ts` (le rôle de l'ACTEUR écrit dans une ligne de journal — le patron de `common/admin-audit.ts`, déjà autorisé) et `mfa/admin-mfa-reset.ts` (le script refuse un compte qui n'est pas ADMIN : LA-8). Chacun reçoit sa raison écrite.
- `account-deletion.service.spec.ts` (« aucun `delete` n'est appelé sur QUOI QUE CE SOIT », règle 1 du service) : **Ko a décidé (1 e) que l'approbation EFFACE les lignes de MFA** du compte anonymisé. Le double expose `deleteMany` sur les CINQ modèles de la MFA, et SEULEMENT eux ; l'assertion devient « aucun `delete` hors des cinq modèles NOMMÉS de la MFA » ; un cas neuf exige les cinq effacements par compte, dans la transaction, avant la ligne de journal.

**Extension 2** (06/12/2026) — commitée SEULE, avant les fichiers qu'elle couvre : **les pièces des ROUGES et leurs outils**, et **l'audit de secrets « a » avec son tri** (consigne, § 3 : l'audit AVANT de commiter les pièces). Condition du § C : la mesure a eu lieu (les rouges, contre le code de `cb1ddb2`, sur secteur).

```
docs/preuves/D372/rouges/jouer-rouges.py
docs/preuves/D372/rouges/lire-rouges.py
docs/preuves/D372/rouges/avant-api.txt
docs/preuves/D372/rouges/avant-int.txt
docs/preuves/D372/rouges/avant-existants-int.txt
docs/preuves/D372/rouges/lecture-lire-rouges.txt
docs/preuves/D372/rouges/lecture-des-rouges.md
docs/preuves/D372/outils/verser.py
docs/preuves/D372/audit-secrets-d372a.txt
docs/preuves/D372/tri-audit-d372a.txt
```

- `jouer-rouges.py` et `lire-rouges.py` : COPIES de ceux de D370 (pièces, jamais promues en instrument, D291) ; seules les listes de fichiers et l'étiquette du lot changent dans le premier, seule la phrase d'en-tête dans le second.
- `verser.py` : COPIE de celui de D370, logique inchangée (masque les jetons puis le nom d'utilisateur du poste ; le brut reste hors dépôt).
