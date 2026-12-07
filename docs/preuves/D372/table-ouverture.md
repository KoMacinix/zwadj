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

**Extension 3** (07/12/2026) — commitée SEULE, avant les fichiers qu'elle couvre : **les harnais EXISTANTS désignés et rejoués**, **les pièces des campagnes, des portes, des mesures et des corrections de tests**, **l'audit de secrets « b » avec son tri** (consigne, § 3 : l'audit AVANT de commiter les pièces), et **une entrée du backlog écrite par une AUTRE session**. Conditions du § C : la désignation a eu lieu, les mesures aussi.

**(a) Les harnais existants**, désignés par `docs/preuves/D355/neutralisation/lancer-touchees.py cb1ddb223cf0be997e8d2deed841c9226314a22d … --liste` (53 fichiers modifiés depuis `cb1ddb2` → 5 campagnes sur 87, `neutralize-r74.py` compris ; **exactement la prédiction de la règle des portes**, § 4.3, plus `r29` qu'elle n'avait pas nommée : elle lit `e2e/playwright.config.ts`, où le lot ajoute la valeur d'essai de la clé MFA), déclarés par leur chemin complet dès leur désignation (règle de Ko, rang 62, 1 b), chacun rejoué EN ENTIER :

```
neutralisation/neutralize-adm1.py
neutralisation/neutralize-adm2.py
neutralisation/neutralize-r29.py
neutralisation/neutralize-r58.py
```

- `neutralize-adm2.py --int --e2e` (84 sur 84) et `neutralize-r29.py` (15 sur 15) : **joués, non modifiés**.
- `neutralize-adm1.py` et `neutralize-r58.py` : **MODIFIÉS — un REPORT**. Joués une première fois, tous deux se sont ARRÊTÉS AU DÉPART (code 2, « ARBRE NON CONFORME AU DÉPART », aucune cible jouée) : une ancre périmée par un changement VOULU du lot. `neutralisation/verifier-mutations.py` en a trouvé UNE par harnais (adm1 : 71 posées sur 72, F-10 non posée ; r58 : 105 sur 106, V-3), et la confrontation des titres attendus aux tests (`construction/titres.py`, calibré sur `cb1ddb2`) deux titres absents sur 18 pour adm1, aucun sur 3 pour r58. **MÊME DÉFAUT, ancre et titre reportés** (patron de D369, extension 6 ; module : `construction/reporter-adm1-r58.py`) : adm1 F-10 — la ligne `ALREADY_ADMIN` délivre maintenant un code d'inscription (R-5), le titre unitaire suit le test renommé ; adm1 F-6 — le titre unitaire suit le test renommé ; r58 V-3 — `PROD_REQUIRED_EXPLICIT` ne finit plus par le secret du PIN (la clé MFA le suit, R-1). Après le report : 72 sur 72 et 106 sur 106 posées ; rejoués EN ENTIER : `adm1 --int` **72 sur 72**, `r58 --int` **106 sur 106**, 0 muette, 0 non mesurée.

**(b) Les pièces** (`docs/preuves/D372/`, exemptées du compteur par D292), versées MASQUÉES :

```
docs/preuves/D372/neutralisation/campagne-r74.txt
docs/preuves/D372/neutralisation/decouverte-r74.txt
docs/preuves/D372/neutralisation/decouverte-r74-bis.txt
docs/preuves/D372/neutralisation/designation.txt
docs/preuves/D372/neutralisation/empreintes-harnais-avant.txt
docs/preuves/D372/neutralisation/empreintes-harnais-apres.txt
docs/preuves/D372/neutralisation/empreintes-harnais-reprise-avant.txt
docs/preuves/D372/neutralisation/empreintes-harnais-reprise-apres.txt
docs/preuves/D372/neutralisation/bilan-touchees.txt
docs/preuves/D372/neutralisation/adm1-int.txt
docs/preuves/D372/neutralisation/adm1-int-reprise.txt
docs/preuves/D372/neutralisation/adm2-int-e2e.txt
docs/preuves/D372/neutralisation/r29.txt
docs/preuves/D372/neutralisation/r58-int.txt
docs/preuves/D372/neutralisation/r58-int-reprise.txt
docs/preuves/D372/neutralisation/verifier-mutations-avant-report.txt
docs/preuves/D372/neutralisation/verifier-mutations-apres-report.txt
docs/preuves/D372/neutralisation/r74-journaux/A-1-int-mfa.log
docs/preuves/D372/neutralisation/r74-journaux/A-2-int-mfa.log
docs/preuves/D372/neutralisation/r74-journaux/A-3-int-mfa.log
docs/preuves/D372/neutralisation/r74-journaux/C-1-codes.log
docs/preuves/D372/neutralisation/r74-journaux/D-1-int-mfa.log
docs/preuves/D372/neutralisation/r74-journaux/E-1-coffre.log
docs/preuves/D372/neutralisation/r74-journaux/E-1-env.log
docs/preuves/D372/neutralisation/r74-journaux/E-2-env.log
docs/preuves/D372/neutralisation/r74-journaux/E-3-env.log
docs/preuves/D372/neutralisation/r74-journaux/E-4-env.log
docs/preuves/D372/neutralisation/r74-journaux/L-1-effacement.log
docs/preuves/D372/neutralisation/r74-journaux/L-1-int-mfa.log
docs/preuves/D372/neutralisation/r74-journaux/P-1-essais.log
docs/preuves/D372/neutralisation/r74-journaux/P-1-int-mfa.log
docs/preuves/D372/neutralisation/r74-journaux/P-2-essais.log
docs/preuves/D372/neutralisation/r74-journaux/P-2-int-mfa.log
docs/preuves/D372/neutralisation/r74-journaux/P-3-essais.log
docs/preuves/D372/neutralisation/r74-journaux/P-3-int-mfa.log
docs/preuves/D372/neutralisation/r74-journaux/R-1-int-reset.log
docs/preuves/D372/neutralisation/r74-journaux/R-2-int-promotion.log
docs/preuves/D372/neutralisation/r74-journaux/R-3-int-reset.log
docs/preuves/D372/neutralisation/r74-journaux/R-3-reset.log
docs/preuves/D372/neutralisation/r74-journaux/R-4-int-promotion.log
docs/preuves/D372/neutralisation/r74-journaux/R-4-promotion.log
docs/preuves/D372/neutralisation/r74-journaux/S-1-source.log
docs/preuves/D372/neutralisation/r74-journaux/S-2-source.log
docs/preuves/D372/neutralisation/r74-journaux/S-3-source.log
docs/preuves/D372/neutralisation/r74-journaux/S-4-source.log
docs/preuves/D372/neutralisation/r74-journaux/T-1-totp.log
docs/preuves/D372/neutralisation/r74-journaux/T-2-totp.log
docs/preuves/D372/neutralisation/r74-journaux/T-3-totp.log
docs/preuves/D372/neutralisation/r74-journaux/T-4-totp.log
docs/preuves/D372/neutralisation/r74-journaux/T-5-totp.log
docs/preuves/D372/neutralisation/r74-journaux/T-6-totp.log
docs/preuves/D372/neutralisation/r74-journaux/V-1-coffre.log
docs/preuves/D372/neutralisation/r74-journaux/V-2-coffre.log
docs/preuves/D372/neutralisation/r74-journaux/V-3-verif.log
docs/preuves/D372/neutralisation/r74-journaux/prevol-codes.log
docs/preuves/D372/neutralisation/r74-journaux/prevol-coffre.log
docs/preuves/D372/neutralisation/r74-journaux/prevol-effacement.log
docs/preuves/D372/neutralisation/r74-journaux/prevol-env.log
docs/preuves/D372/neutralisation/r74-journaux/prevol-essais.log
docs/preuves/D372/neutralisation/r74-journaux/prevol-int-mfa.log
docs/preuves/D372/neutralisation/r74-journaux/prevol-int-promotion.log
docs/preuves/D372/neutralisation/r74-journaux/prevol-int-reset.log
docs/preuves/D372/neutralisation/r74-journaux/prevol-promotion.log
docs/preuves/D372/neutralisation/r74-journaux/prevol-reset.log
docs/preuves/D372/neutralisation/r74-journaux/prevol-source.log
docs/preuves/D372/neutralisation/r74-journaux/prevol-totp.log
docs/preuves/D372/neutralisation/r74-journaux/prevol-verif.log
docs/preuves/D372/neutralisation/construction/assembler.py
docs/preuves/D372/neutralisation/construction/cibles.py
docs/preuves/D372/neutralisation/construction/doc.txt
docs/preuves/D372/neutralisation/construction/perim.txt
docs/preuves/D372/neutralisation/construction/titres.py
docs/preuves/D372/neutralisation/construction/jouer-campagnes.sh
docs/preuves/D372/neutralisation/construction/reporter-adm1-r58.py
docs/preuves/D372/portes/FIN
docs/preuves/D372/portes/_index.txt
docs/preuves/D372/portes/build.txt
docs/preuves/D372/portes/etat-machine-pendant.txt
docs/preuves/D372/portes/lint.txt
docs/preuves/D372/portes/test-e2e.txt
docs/preuves/D372/portes/test-int.txt
docs/preuves/D372/portes/test.txt
docs/preuves/D372/portes/typecheck.txt
docs/preuves/D372/portes/test-e2e-passe-2.txt
docs/preuves/D372/portes/test-e2e-passe-2-etat.txt
docs/preuves/D372/rouges/apres-api.txt
docs/preuves/D372/rouges/apres-int.txt
docs/preuves/D372/rouges/apres-existants-int.txt
docs/preuves/D372/rejeu/avant-api.txt
docs/preuves/D372/rejeu/avant-int.txt
docs/preuves/D372/outils/chercher-codes.py
docs/preuves/D372/outils/masquer-codes.py
docs/preuves/D372/outils/controle-fin-de-lot.py
docs/preuves/D372/outils/passe-d277.py
docs/preuves/D372/outils/classer-d277.py
docs/preuves/D372/mesures/derive-prisma.txt
docs/preuves/D372/corrections-tests-apres-rouges.txt
docs/preuves/D372/audit-secrets-d372b.txt
docs/preuves/D372/tri-audit-d372b.txt
```

- **Le masquage des codes** (consigne, § 3 et R-1) : `verser.py` (copie de D370) ne masque que les jetons de 43 caractères et le nom d'utilisateur ; or les journaux de la campagne r74 CITENT des codes d'inscription tirés sur la base jetable et des codes TOTP (dont les vecteurs de la RFC 6238). `outils/chercher-codes.py` (calibré sur ses deux bras à chaque lancement) les cherche dans les BRUTS ; `outils/masquer-codes.py` les remplace dans une copie, qui passe ENSUITE par `verser.py`. Sept bruts concernés (la campagne, la découverte, cinq journaux), tous les autres à 0. ⚠ Le chercheur a été corrigé DEUX fois avant tout versement, chaque fois par la confrontation à la sortie brute (D275, D295) : un code cité `expected '…'` lui échappait ; puis, élargi sans borne, il comptait 2 404 « codes » dans le journal e2e — des compteurs de limite de débit — et il est borné aux citations d'une assertion.
- **Les journaux de la campagne r74** : 50 sur les 52 de `.neutralisation-journaux/r74/`. `T-4-int-mfa.log` et `C-1-int-mfa.log` NE SONT PAS versés : ils datent de la découverte (22:33 et 22:34) et la campagne finale (22:38 → 22:43) ne mesure T-4 et C-1 que par `[totp]` et `[codes]` — ce ne sont pas ses pièces.
- **Les portes** : la passe `passe-secteur.sh` sur `4e31166` (six portes à 0, 0 échantillon sur batterie sur 40) et la seconde passe e2e seule sur le même arbre (code 0). **`rouges/apres-*.txt`** : les commandes des rouges rejouées contre le CODE, avant les corrections de tests ; **`rejeu/avant-*.txt`** : le rejeu des tests corrigés contre le code d'avant (`corrections-tests-apres-rouges.txt`).
- **`outils/controle-fin-de-lot.py`, `outils/passe-d277.py`, `outils/classer-d277.py`** : copies des outils de D370 (pièces, D291), adaptées au lot ; le rapport dit lesquels existent.

**(c) `ZWADJ_BACKLOG.md` reçoit une entrée qu'une AUTRE session a écrite** pendant ce lot (session de diagnostic, lecture seule de ce dépôt hors cette écriture) : « Report du 06/12/2026 — l'audit de secrets, constaté pendant le rang 74 (D372) » (onze lignes : `audit-secrets.py` lance un `git grep` par alerte ; la correction proposée est une mémoire en processus). **Elle n'est pas de cette session** ; elle est gardée telle quelle et commitée avec les écritures d'autorité, et ce lot la déclare.
