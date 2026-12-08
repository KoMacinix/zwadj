# D374 — rang 76 — table d'ouverture

Lot : **MFA-2, la connexion à deux temps d'un administrateur (drapeau FERMÉ)** — le défi ; `POST /auth/login` en union ; `POST /auth/mfa/verify` ; `mfa_verified_at` copié à chaque rotation ; `refresh()` et `graceResult` qui refusent une ligne d'administrateur sans preuve ; la claim, qui porte la version du facteur ET sa date d'inscription (LA-1 (b), D373) ; `RolesGuard` qui les compare ; les types et le client d'API. Aucun écran (MFA-4). Cadrage : `docs/preuves/D371/cadrage.md` (§ 1.2, § 2.1-2.3, § 4, § 5, § 6.2, § 9).

## A. Le départ

- **SHA de départ** : `31c8c3d08ef43e9d87716ecfb711e57960ec1800` (clôture de D373). `HEAD` = `origin/main` après `git fetch` (les deux sur ce SHA), arbre propre (`git status --porcelain` : 0 ligne), 0 stash, branche `main`.
- **Numéro** : D374, pris en lisant le registre de `ZWADJ_CONTINUITE.md` (dernière ligne `^| D[0-9]+ |` : D373).
- **Reprise (consigne, § 0), relevée avant toute écriture** : rang 75 CLOS SUR LE CODE (D373) ; compteur POUR MÉMOIRE CINQUANTE-TROIS ; « RANG 76 : EN ATTENTE DE CADRAGE DU RELECTEUR » (candidat MFA-2) ; LA-1 répondue (b) ; `origin/main` = `31c8c3d` ; aucun écart.
- **Poste à l'ouverture** (07/12/2026) : sur secteur (`Win32_Battery.BatteryStatus` = 2, `PowerOnline` vrai), RAM libre 6 218 Mo, `chrome` 0, `headless_shell` 0, `zwadj-db` « Up 8 days », Node 22.23.5, pnpm 10.34.4.
- **Ce que la consigne décide** (texte complet dans `consigne.md`) : **1 a** — rang 76 = MFA-2 tel que le cadrage § 6.2 le délimite, lot de code, il compte (D283) : CINQUANTE-TROIS → CINQUANTE-QUATRE ; **1 b** — S-441 à S-448 (D373) ratifiées ; **1 c** — drapeau fermé, rien de visible ; **R-1 à R-7**.
- **Aucune migration** : les cinq tables et `refresh_tokens.mfa_verified_at` existent depuis D372 (`apps/api/prisma/migrations/20261206120000_admin_mfa/migration.sql`, lue). Une migration nécessaire ⇒ ARRÊT (R-5).
- **Contrats** : ceux du cadrage § 5 et RIEN de plus (R-5) — la réponse du login devient une union, `POST /auth/mfa/verify` naît, la claim `mfa` s'ajoute au jeton (interne à l'API). Tout autre contrat ⇒ ARRÊT.
- **Base de développement de Ko** : aucune lecture, aucune écriture. Aucun `.env` lu ni écrit.
- **Règle d'arrêt** : un écart à la reprise ⇒ arrêt (aucun) ; une migration, un contrat hors § 5 ⇒ arrêt ; poste sur batterie ⇒ aucune commande du lot ; un fichier hors de cette table au diff ⇒ arrêt, extension déclarée AVANT le fichier.
- **Ordre des commits de ce lot** (D328, D334) : (1) **ce fichier, SEUL** ; (2) la consigne en pièce, la règle des portes (commitée AVANT toute passe), la lecture adverse, les modes de défaillance ; (3) les tests ; (4) les pièces des rouges contre `31c8c3d`, **AVANT le code**, avec l'audit de secrets (a) et son tri ; (5) le code ; (6) le harnais `neutralize-r76.py` ; (7) les pièces de la campagne, des campagnes touchées, des mesures et des portes, **l'audit (b) AVANT de les commiter** ; (8) la première écriture d'autorité, SEULE : l'arbitrage de Ko ; (9) les écritures de clôture, la passe D277, le contrôle de fin de lot. Toute extension de cette table : un commit propre, AVANT le fichier qu'elle couvre. Une commande qui commite s'enchaîne par `&&`, jamais par `;`.
- **Écrit pour ne pas se lire comme tenu** : cette table dit ce que le lot **prévoit** de toucher. Elle ne dit pas qu'une garde mord ni qu'une mesure a eu lieu.

## B. Les fichiers de CE lot — chemins COMPLETS

**Le code de production — l'API** :

```
apps/api/src/auth/auth.service.ts
apps/api/src/auth/auth.controller.ts
apps/api/src/auth/auth.module.ts
apps/api/src/auth/auth.types.ts
apps/api/src/auth/auth.throttle.ts
apps/api/src/auth/jwt-auth.guard.ts
apps/api/src/auth/roles.guard.ts
apps/api/src/auth/admin-access.ts
apps/api/src/auth/admin-account.prisma.ts
apps/api/src/auth/admin-mfa-login.service.ts
apps/api/src/config/env.ts
apps/api/src/mfa/mfa-store.types.ts
apps/api/src/mfa/admin-mfa-store.prisma.ts
apps/api/src/mfa/mfa-session.ts
apps/api/src/mfa/admin-mfa-challenges.prisma.ts
```

- `admin-mfa-login.service.ts` (neuf) : le service Nest qui câble les ports de la MFA pour `AuthService` (un seul paramètre de plus à son constructeur) ; `mfa-session.ts` (neuf) : le module PUR des décisions de la session d'un administrateur (le défi au login, la vérification, le verdict du renouvellement) ; `admin-mfa-challenges.prisma.ts` (neuf) : l'adaptateur des défis. `env.ts` : la constante `ADMIN_MFA_ENFORCEMENT_AVAILABLE` **reste `false`** (R-1) ; seule s'y ajoute la lecture des clés (le nom de la variable reste lu à UN endroit).

**Le code de production — les types, le client d'API, les deux consommateurs du login** :

```
packages/types/src/auth.ts
packages/api-client/src/auth-client.ts
packages/api-client/src/index.ts
apps/pro/src/auth/auth-context.tsx
apps/client/src/lib/auth/auth-context.tsx
```

- Les deux `auth-context` ne gagnent qu'un refus : un défi reçu n'ouvre aucune session (aucun écran, MFA-4).

**Les tests — neufs** :

```
apps/api/src/mfa/mfa-session.spec.ts
apps/api/src/auth/admin-access-mfa.spec.ts
apps/api/test/int/admin-mfa-login.int-spec.ts
apps/pro/src/auth/auth-context-mfa.test.tsx
apps/client/src/lib/auth/auth-context-mfa.test.tsx
```

**Les tests — existants, modifiés (déclarés)** :

```
apps/api/src/mfa/mfa-verifier.spec.ts
apps/api/src/mfa/mfa-source-guard.spec.ts
apps/api/src/auth/admin-routes-source-guard.spec.ts
apps/api/src/auth/roles.guard.spec.ts
apps/api/src/auth/auth.service.spec.ts
apps/api/src/auth/google-auth.spec.ts
apps/api/src/auth/jwt-auth.guard.spec.ts
apps/api/test/int/helpers.ts
apps/api/test/int/setup-env.ts
packages/api-client/src/auth-client.test.ts
```

- Les gardes de SOURCE de D370 et D372 écrivent des interdits PROPRES À MFA-1 (« aucune route », « deux colonnes », « trois importeurs ») que MFA-2 change par construction : chaque changement est nommé dans la section D374.
- Les constructions directes de `AuthService` et de `RolesGuard` dans les specs unitaires gagnent leur paramètre neuf (mécanique) ; `mfa-verifier.spec.ts` : la réservation porte un champ de plus (`enrolledAtMs`).
- `helpers.ts` : l'option `adminMfaEnforced` de `createTestApp` (R-1 : le drapeau levé par l'option de test, jamais par l'environnement). `setup-env.ts` : le levier de limite de la route neuve (D128).
- ⚠ **Les intégrations et l'e2e EXISTANTES ne sont PAS modifiées** (R-3) — `helpers.ts` et `setup-env.ts` sont leurs aides, modifiées sans changer leur comportement par défaut.

**Le harnais** :

```
neutralisation/neutralize-r76.py
```

**Les pièces d'ouverture** :

```
docs/preuves/D374/table-ouverture.md
docs/preuves/D374/consigne.md
docs/preuves/D374/regle-portes.md
docs/preuves/D374/lecture-adverse/lecture-adverse.md
docs/preuves/D374/modes-de-defaillance.md
```

**Les rouges contre `31c8c3d`** (D334, 5) :

```
docs/preuves/D374/rouges/jouer-rouges.py
docs/preuves/D374/rouges/lire-rouges.py
docs/preuves/D374/rouges/avant-api.txt
docs/preuves/D374/rouges/avant-int.txt
docs/preuves/D374/rouges/avant-clients.txt
docs/preuves/D374/rouges/lecture-lire-rouges.txt
docs/preuves/D374/rouges/lecture-des-rouges.md
```

**Les audits de secrets (D298)** :

```
docs/preuves/D374/audit-secrets-d374a.txt
docs/preuves/D374/tri-audit-d374a.txt
docs/preuves/D374/audit-secrets-d374b.txt
docs/preuves/D374/tri-audit-d374b.txt
```

**Les mesures** (R-4 : la relecture du garde est UNE requête ; R-5 : les consommateurs du login drapeau fermé, cadrage M31 ; R-6 : la couverture des `.py` par l'outil des campagnes touchées) :

```
docs/preuves/D374/mesures/requetes-garde.txt
docs/preuves/D374/mesures/consommateurs-login.txt
docs/preuves/D374/neutralisation/campagne-r76.txt
docs/preuves/D374/neutralisation/touchees.txt
docs/preuves/D374/neutralisation/couverture-py.txt
```

- Les journaux des campagnes (`.neutralisation-journaux/`) : **CONDITIONNELS**, chemins complets déclarés par extension s'ils sont versés.

**Les portes** :

```
docs/preuves/D374/portes/passe-1.txt
docs/preuves/D374/portes/e2e-passe-2.txt
```

- Les journaux de chaque porte produits par `passe-secteur.sh` : déclarés par extension, chemins complets, dès qu'ils existent.

**Les écritures d'autorité et la clôture** :

```
ZWADJ_CONTINUITE.md
ZWADJ_BACKLOG.md
AGENTS.md
docs/preuves/D374/scenarios-ko.md
docs/preuves/D374/passe-d277.txt
docs/preuves/D374/controle-fin-de-lot.txt
docs/preuves/D374/outils/controle-fin-de-lot.sh
```

## C. Extensions

*(aucune à l'ouverture)*

**Extension 1** (07/12/2026, à la désignation, AVANT de les jouer — règle de D360, 1 b) — les campagnes que `docs/preuves/D355/neutralisation/lancer-touchees.py 31c8c3d…` désigne (8 sur 89), jouées EN ENTIER avec leurs options (`--int` pour toutes ; `--e2e` pour `r61`, `r71` et `r72`, qui ont des cibles de navigateur), **NON modifiées** tant qu'aucune ancre n'est périmée ; une ancre périmée par ce lot ⇒ une extension de plus, AVANT la modification du harnais concerné :

```
neutralisation/neutralize-r33.py
neutralisation/neutralize-r44.py
neutralisation/neutralize-r58.py
neutralisation/neutralize-r61.py
neutralisation/neutralize-r71.py
neutralisation/neutralize-r72.py
neutralisation/neutralize-r74.py
neutralisation/neutralize-r76.py
```

Et la pièce qui rend leur bilan, à côté de `touchees.txt` :

```
docs/preuves/D374/neutralisation/bilan-touchees.txt
```

**Extension 2** (07/12/2026, AVANT la modification) — `neutralisation/neutralize-r72.py` (D370) refuse de jouer : trois ancres périmées PAR CE LOT (G-5 : l'appel du verdict dans `roles.guard.ts` porte maintenant l'état de la MFA ; A-1 et A-3 : `admin-account.prisma.ts` est une requête SQL avec jointure, plus un `findUnique`). Les trois cibles sont REPORTÉES sur le code neuf, la faute mutée inchangée ; A-1 perd sa mesure « source » (la garde de source lit la forme de la jointure, plus les colonnes). Rien d'autre ne change dans ce harnais :

```
neutralisation/neutralize-r72.py
```

**Extension 3** (07/12/2026, après la passe des portes) — les journaux que `passe-secteur.sh` a produits, versés masqués à côté de `passe-1.txt` (qui est son `_index.txt`), et le REJEU unique de la porte `test` (règle de D340) :

```
docs/preuves/D374/portes/typecheck.txt
docs/preuves/D374/portes/lint.txt
docs/preuves/D374/portes/test.txt
docs/preuves/D374/portes/build.txt
docs/preuves/D374/portes/test-int.txt
docs/preuves/D374/portes/test-e2e.txt
docs/preuves/D374/portes/etat-machine-pendant.txt
docs/preuves/D374/portes/test-rejeu.txt
```

**Extension 4** (07/12/2026, à la clôture) — l'outil du contrôle de fin de lot est déjà déclaré en B ; s'ajoute la copie de la sortie de l'audit qui le précède, rien d'autre. *(Aucun fichier neuf : cette extension constate que la liste B « écritures d'autorité et clôture » est complète.)*


**Extension 5** (08/12/2026, AVANT les pièces et AVANT la modification — réponse du relecteur du 08/12/2026 à l'arrêt de la porte `test`, branche 2 de `regle-comparaison.md`) — la mesure de fréquence de la porte `test` (dix passes alternées 31c8c3d / 66e07f2), la lecture et la mesure de `staff-lock.test.tsx` (points 1 a, 1 b, 1 c), et le fichier de test dont les attentes seront rendues déterministes SI 1 c conclut « cadence » (point 2) : `apps/pro/src/staff/staff-lock.test.tsx`, **la seule modification de fichier existant de cette extension**. Les pièces d'après la modification (campagne, cinq portes, e2e, sonde) feront l'objet d'une **extension 6, commitée avant elles**.

```
docs/preuves/D374/portes/regle-comparaison.md
docs/preuves/D374/portes/frequence/_index.txt
docs/preuves/D374/portes/frequence/pilote.sh
docs/preuves/D374/portes/frequence/tableau.md
docs/preuves/D374/portes/frequence/passe-01-test.txt
docs/preuves/D374/portes/frequence/passe-02-test.txt
docs/preuves/D374/portes/frequence/passe-03-test.txt
docs/preuves/D374/portes/frequence/passe-04-test.txt
docs/preuves/D374/portes/frequence/passe-05-test.txt
docs/preuves/D374/portes/frequence/passe-06-test.txt
docs/preuves/D374/portes/frequence/passe-07-test.txt
docs/preuves/D374/portes/frequence/passe-08-test.txt
docs/preuves/D374/portes/frequence/passe-09-test.txt
docs/preuves/D374/portes/frequence/passe-10-test.txt
docs/preuves/D374/portes/frequence/avant/pro-suite.txt
docs/preuves/D374/portes/frequence/avant/client-suite.txt
docs/preuves/D374/portes/frequence/avant/test-rejeu-2.txt
docs/preuves/D374/staff-lock/lecture-attentes.md
docs/preuves/D374/staff-lock/mesure-et-conclusion.md
docs/preuves/D374/staff-lock/mesures/_index.txt
docs/preuves/D374/staff-lock/mesures/pilote-1b.sh
docs/preuves/D374/staff-lock/mesures/reporter-temps.mjs
docs/preuves/D374/staff-lock/mesures/temps-suite.jsonl
docs/preuves/D374/staff-lock/mesures/A1-31c8c3d.txt
docs/preuves/D374/staff-lock/mesures/A2-66e07f2.txt
docs/preuves/D374/staff-lock/mesures/A3-31c8c3d.txt
docs/preuves/D374/staff-lock/mesures/A4-66e07f2.txt
docs/preuves/D374/staff-lock/mesures/A5-31c8c3d.txt
docs/preuves/D374/staff-lock/mesures/A6-66e07f2.txt
docs/preuves/D374/staff-lock/mesures/B1-1-31c8c3d.txt
docs/preuves/D374/staff-lock/mesures/B1-2-31c8c3d.txt
docs/preuves/D374/staff-lock/mesures/B1-3-31c8c3d.txt
docs/preuves/D374/staff-lock/mesures/B1-4-31c8c3d.txt
docs/preuves/D374/staff-lock/mesures/B2-1-66e07f2.txt
docs/preuves/D374/staff-lock/mesures/B2-2-66e07f2.txt
docs/preuves/D374/staff-lock/mesures/B2-3-66e07f2.txt
docs/preuves/D374/staff-lock/mesures/B2-4-66e07f2.txt
docs/preuves/D374/staff-lock/mesures/B3-1-31c8c3d.txt
docs/preuves/D374/staff-lock/mesures/B3-2-31c8c3d.txt
docs/preuves/D374/staff-lock/mesures/B3-3-31c8c3d.txt
docs/preuves/D374/staff-lock/mesures/B3-4-31c8c3d.txt
docs/preuves/D374/staff-lock/mesures/B4-1-66e07f2.txt
docs/preuves/D374/staff-lock/mesures/B4-2-66e07f2.txt
docs/preuves/D374/staff-lock/mesures/B4-3-66e07f2.txt
docs/preuves/D374/staff-lock/mesures/B4-4-66e07f2.txt
docs/preuves/D374/staff-lock/mesures/B5-1-31c8c3d.txt
docs/preuves/D374/staff-lock/mesures/B5-2-31c8c3d.txt
docs/preuves/D374/staff-lock/mesures/B5-3-31c8c3d.txt
docs/preuves/D374/staff-lock/mesures/B5-4-31c8c3d.txt
docs/preuves/D374/staff-lock/mesures/B6-1-66e07f2.txt
docs/preuves/D374/staff-lock/mesures/B6-2-66e07f2.txt
docs/preuves/D374/staff-lock/mesures/B6-3-66e07f2.txt
docs/preuves/D374/staff-lock/mesures/B6-4-66e07f2.txt
apps/pro/src/staff/staff-lock.test.tsx
```


**Extension 6** (08/12/2026, AVANT le commit des pièces de la sonde et AVANT la modification de `staff-lock.test.tsx` — D334, 5 : les pièces des rouges précèdent le premier commit de code) — la SONDE de l'étape 2 (fichier de test temporaire, jamais commité ; sa copie en `.txt`), ses sorties brutes MASQUÉES avant toute modification, les empreintes sha256 de la sonde et de `staff-lock.test.tsx` avant elle, et l'audit de secrets (c) qui précède ce commit avec son tri :

```
docs/preuves/D374/staff-lock/sonde/sonde-effets.test.tsx.txt
docs/preuves/D374/staff-lock/sonde/sonde-avant.txt
docs/preuves/D374/staff-lock/sonde/empreintes-avant.txt
docs/preuves/D374/audit-secrets-d374c.txt
docs/preuves/D374/tri-audit-d374c.txt
```


**Extension 7** (08/12/2026, AVANT les pièces d'après la modification de `staff-lock.test.tsx` — point 2 de la réponse du relecteur) — la preuve de la modification (`modification.md`), le fichier modifié rejoué SEUL sous charge sur `main` et sur 31c8c3d (`apres/`), la campagne `neutralize-r62.py` jouée EN ENTIER (`--int --e2e`, 69 sur 69) avec sa découverte et son essai avorté (Docker arrêté), la désignation de `lancer-touchees.py`, les CINQ portes `test` consécutives, les autres portes sur le commit final et leurs deux passes e2e, l'audit de secrets (d) avec son tri, et la sortie rejouée du contrôle de fin de lot (déjà déclarée en B ; **fichier existant, rejoué**) :

```
docs/preuves/D374/staff-lock/modification.md
docs/preuves/D374/staff-lock/apres/_index.txt
docs/preuves/D374/staff-lock/apres/apres.sh
docs/preuves/D374/staff-lock/apres/main-1.txt
docs/preuves/D374/staff-lock/apres/main-2.txt
docs/preuves/D374/staff-lock/apres/main-3.txt
docs/preuves/D374/staff-lock/apres/main-4.txt
docs/preuves/D374/staff-lock/apres/main-5.txt
docs/preuves/D374/staff-lock/apres/main-6.txt
docs/preuves/D374/staff-lock/apres/main-7.txt
docs/preuves/D374/staff-lock/apres/main-8.txt
docs/preuves/D374/staff-lock/apres/main-9.txt
docs/preuves/D374/staff-lock/apres/main-10.txt
docs/preuves/D374/staff-lock/apres/main-11.txt
docs/preuves/D374/staff-lock/apres/main-12.txt
docs/preuves/D374/staff-lock/apres/pre-1.txt
docs/preuves/D374/staff-lock/apres/pre-2.txt
docs/preuves/D374/staff-lock/apres/pre-3.txt
docs/preuves/D374/staff-lock/apres/pre-4.txt
docs/preuves/D374/staff-lock/apres/pre-5.txt
docs/preuves/D374/staff-lock/apres/pre-6.txt
docs/preuves/D374/staff-lock/apres/pre-7.txt
docs/preuves/D374/staff-lock/apres/pre-8.txt
docs/preuves/D374/staff-lock/apres/pre-9.txt
docs/preuves/D374/staff-lock/apres/pre-10.txt
docs/preuves/D374/staff-lock/apres/pre-11.txt
docs/preuves/D374/staff-lock/apres/pre-12.txt
docs/preuves/D374/staff-lock/campagne/r62.txt
docs/preuves/D374/staff-lock/campagne/r62-decouverte.txt
docs/preuves/D374/staff-lock/campagne/r62-essai-sans-docker.txt
docs/preuves/D374/staff-lock/campagne/touchees-apres.txt
docs/preuves/D374/portes/cinq/_index.txt
docs/preuves/D374/portes/cinq/cinq.sh
docs/preuves/D374/portes/cinq/passe-01-test.txt
docs/preuves/D374/portes/cinq/passe-02-test.txt
docs/preuves/D374/portes/cinq/passe-03-test.txt
docs/preuves/D374/portes/cinq/passe-04-test.txt
docs/preuves/D374/portes/cinq/passe-05-test.txt
docs/preuves/D374/portes/final/_index.txt
docs/preuves/D374/portes/final/autres.sh
docs/preuves/D374/portes/final/typecheck.txt
docs/preuves/D374/portes/final/lint.txt
docs/preuves/D374/portes/final/build.txt
docs/preuves/D374/portes/final/test-int.txt
docs/preuves/D374/portes/final/test-e2e.txt
docs/preuves/D374/portes/final/test-e2e-passe-2.txt
docs/preuves/D374/audit-secrets-d374d.txt
docs/preuves/D374/tri-audit-d374d.txt
docs/preuves/D374/controle-fin-de-lot.txt
```
