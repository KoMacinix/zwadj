# D376 — rang 78 — table d'ouverture

Lot : **MFA-4, les écrans de la MFA d'un administrateur, et le drapeau qui devient utilisable** — dans l'application Pro : (1) après le mot de passe, sur un défi `VERIFY`, l'écran du code (six chiffres ou un code de secours) qui appelle `POST /auth/mfa/verify` ; (2) sur un défi `ENROLL`, l'inscription (le code d'inscription de `admin:promote`, la clé groupée par quatre et le lien `otpauth://`, le premier code, puis les dix codes de secours montrés UNE fois) ; (3) le message « attendez le code suivant (30 s au plus) » ; (4) `ADMIN_MFA_ENFORCEMENT_AVAILABLE` passe à `true`, et une SECONDE constante `ADMIN_MFA_STEPUP_AVAILABLE = false`, exigée en production seulement, garde la production fermée jusqu'à MFA-5 (R-1). Textes en français seul, dans `admin-texts.ts` (S-421, confirmée par Ko). Aucune route neuve, aucun contrat neuf, aucune migration.

## A. Le départ

- **SHA de départ** : `52a9c7fba182f0782a0fb210df97cd14ab86c51f` (clôture de D375), relevé par `git rev-parse HEAD` et `git rev-parse origin/main` (les deux identiques, après `git fetch`), arbre propre, 0 stash, branche `main`.
- **Numéro** : D376, pris en lisant le registre de `ZWADJ_CONTINUITE.md` (dernière ligne `^| D[0-9]+ |` : D375 ; `grep -c D376` = 0).
- **Reprise (consigne, § 0), relevée avant toute écriture** : rang 77 CLOS SUR LE CODE (D375) ; compteur POUR MÉMOIRE CINQUANTE-CINQ ; « RANG 78 : EN ATTENTE DE CADRAGE DU RELECTEUR » (candidat MFA-4) ; périmètre du rang 77 hors docs relevé par `git diff --name-only` : `apps/api/src/auth` (6), `apps/api/src/mfa` (4), `apps/api/test/int` (4), `neutralisation` (2), `packages/api-client/src` (2), `packages/types/src` (1) ; **0 fichier d'`apps/pro` ou d'`apps/client`, 0 fichier de `apps/api/prisma`** ; `ADMIN_MFA_ENFORCEMENT_AVAILABLE = false` (`env.ts:11`).
- **Poste à l'ouverture** (09/12/2026) : sur secteur (`Win32_Battery.BatteryStatus` = 2, charge 100 %, `PowerLineStatus` Online), RAM libre 7 697 Mo, `chrome` 0, `headless_shell` 0, aucun processus `node` ; Node v22.23.5, pnpm 10.34.4 ; **Docker Desktop absent à l'ouverture** (tube du démon introuvable) — constaté, non démarré par la session ; **lancé ensuite par Ko**, puis `docker ps` : `zwadj-db` « Up About a minute » (00:42). Pour la suite du lot, la session peut démarrer Docker Desktop et `zwadj-db` elle-même quand une porte en a besoin (réponse du relecteur, point 3) et le dit au rapport ; la base de développement de Ko n'est ni lue ni écrite. La session s'ouvre en `c:\…` minuscule : vitest se lance depuis `C:/…` (D360).
- **Ce que la consigne décide** (texte : `consigne.md`) : **1 a** — rang 78 = MFA-4 tel que le cadrage § 6.2 le délimite, lot de code, il compte (D283) : CINQUANTE-CINQ → CINQUANTE-SIX ; **1 b** — S-465 à S-480 ratifiées par adoption ; **1 c** — `r33` : jouée EN ENTIER si désignée, J-9 mesurée sinon, jamais rejouée jusqu'au vert ; **1 d** — l'entrée de backlog « S-421 … À CONFIRMER » est close ; **1 e** — Ko ne verra rien tant que `ADMIN_MFA_ENFORCED` n'est pas `true` dans son `.env` ; **R-1 à R-7** ; et la réponse du relecteur : **S-481 à S-483** (les étapes sont rendues par `LoginPage`, composants sous `apps/pro/src/admin/`, aucune route neuve, le jeton de défi dans l'état local de la page ; le contexte gagne la réponse brute du login et les trois appels MFA, SEUL le contexte adopte une session, `login()` d'un PRO inchangé ; l'étape en français seul, conteneur `lang="fr"` `dir="ltr"` sur la page arabe), **R-8** (les dix codes de secours ne sont pas perdus par l'adoption de la session : la réponse de `enrollConfirm` est rendue à l'APPELANT, la session est adoptée à « Je les ai notés » ou au démontage), et le point 3 (Docker).
- **Aucune migration** : les tables de la MFA existent depuis D372 ; ce lot n'ajoute aucune ligne à `apps/api/prisma/`.
- **Contrats** : ceux de D374 et D375 et RIEN de plus (1 a). `AuthClient` ne change pas ; `AdminMfaAuthClient` n'est pas modifié (ses trois méthodes existent). Un contrat neuf = arrêt.
- **Base de développement de Ko** : aucune lecture, aucune écriture. Aucun `.env` lu ni écrit.
- **Règle d'arrêt** : un écart à la reprise ⇒ arrêt (aucun) ; une migration, un contrat neuf, une ligne d'`apps/client` ⇒ arrêt (R-5) ; poste sur batterie ⇒ aucune commande du lot ; un fichier hors de cette table au diff ⇒ arrêt, extension déclarée AVANT le commit du fichier qu'elle couvre (D328, 4).
- **Ordre des commits de ce lot** (D328, D334) : (1) **ce fichier, SEUL** ; (2) la consigne en pièce, la règle des portes (commitée AVANT toute passe), la lecture adverse, les modes de défaillance ; (3) les tests ; (4) les pièces des rouges (AVANT le premier commit de code) ; (5) le code ; (6) le harnais `neutralize-r78.py` ; (7) l'e2e ; (8) les pièces d'après le code ; (9) l'arbitrage de Ko, PREMIÈRE écriture d'autorité, seule ; (10) les écritures de clôture.
- **Écrit pour ne pas se lire comme tenu** : cette table dit ce que le lot **prévoit** de toucher. Elle ne dit pas qu'une garde mord ni qu'une mesure a eu lieu.

## B. Les fichiers de CE lot — chemins COMPLETS

**Le code de production — l'API (le drapeau et la seconde constante)** :

```
apps/api/src/config/env.ts
```

- `env.ts` : `ADMIN_MFA_ENFORCEMENT_AVAILABLE` passe à `true` ; neuve : `ADMIN_MFA_STEPUP_AVAILABLE = false`, exigée en PRODUCTION seulement (refus au démarrage nommant MFA-5 et D-7, même forme que S-418) ; `validateEnv` reçoit son option jumelle. `apps/api/.env.example` n'est PAS touché (aucune variable neuve, D200).
- Le fournisseur `ADMIN_MFA_ENFORCEMENT` (`apps/api/src/auth/admin-mfa-login.service.ts`) n'est PAS touché : il lit déjà le drapeau validé.

**Le code de production — l'application Pro** :

```
apps/pro/src/auth/auth-context.tsx
apps/pro/src/auth/login-page.tsx
apps/pro/src/lib/auth-client.ts
apps/pro/src/admin/admin-texts.ts
apps/pro/src/admin/admin.css
apps/pro/src/admin/mfa/mfa-flow.tsx
apps/pro/src/admin/mfa/mfa-verify-screen.tsx
apps/pro/src/admin/mfa/mfa-enroll-code-screen.tsx
apps/pro/src/admin/mfa/mfa-enroll-secret-screen.tsx
apps/pro/src/admin/mfa/mfa-backup-codes-screen.tsx
apps/pro/src/admin/mfa/mfa-input.ts
apps/pro/src/admin/mfa/mfa-errors.ts
```

- `auth-context.tsx` (S-482, R-8) : la réponse brute du login et les trois appels MFA ; SEUL le contexte adopte une session ; `login()` d'un PRO (`requireSession`) INCHANGÉ. `apps/pro/src/lib/auth-client.ts` : le type `AdminMfaAuthClient` est ré-exporté. `login-page.tsx` : route sur l'union et rend l'étape ; `lang="fr"` `dir="ltr"` (S-483). `admin.css` : la mise en page des écrans neufs seulement.
- `admin/mfa/*` (neufs) : `mfa-flow.tsx` orchestre (état LOCAL, le jeton de défi n'est ni dans l'adresse, ni dans `history.state`, ni dans un stockage, ni dans le contexte) ; les quatre écrans ne reçoivent leurs textes et leurs secrets qu'en PROPRIÉTÉS ; `mfa-input.ts` (module pur : la règle de saisie d'un code) ; `mfa-errors.ts` (module pur : un 401 `MFA_INVALID` se lit « code refusé », jamais une panne ni une limite de débit).
- `apps/pro/src/routes.ts`, `apps/pro/src/App.tsx` ne sont PAS touchés (aucune route neuve, S-481).
- `apps/client` n'est PAS touché (R-5) ; `packages/types` et `packages/api-client` ne sont PAS touchés (aucun contrat neuf).

**Les tests — neufs** :

```
apps/pro/src/admin/mfa/mfa-input.test.ts
apps/pro/src/admin/mfa/mfa-errors.test.ts
apps/pro/src/admin/mfa/mfa-verify-screen.test.tsx
apps/pro/src/admin/mfa/mfa-enroll-screens.test.tsx
apps/pro/src/admin/mfa/mfa-backup-codes-screen.test.tsx
apps/pro/src/admin/mfa/mfa-flow.test.tsx
apps/pro/src/admin/mfa/mfa-source-guard.test.ts
apps/pro/src/auth/login-page-mfa.test.tsx
```

**Les tests — existants, modifiés (déclarés)** :

```
apps/api/src/config/env.spec.ts
apps/pro/src/auth/auth-context-mfa.test.tsx
apps/pro/src/admin/admin-texts.test.ts
```

- `env.spec.ts` : « AUJOURD'HUI, même tout fourni, la production REFUSE de démarrer en nommant ADMIN_MFA_ENFORCED » (D372) change de cause — la production refuse désormais en nommant la seconde constante (R-1, les deux bras) ; les cas « le drapeau levé est refusé » (D372) se lisent sur l'option `mfaEnforcementAvailable: false`, qui reste le bras fermé. Aucune assertion n'est supprimée sans être déclarée ici.
- `auth-context-mfa.test.tsx` (le test du contexte du Pro, rang 76) : il gagne les cas de S-482 ; son cas « un défi n'ouvre aucune session » est CONSERVÉ tel quel. `admin-texts.test.ts` : il gagne le bloc des textes de la MFA (français seul, aucune clé de catalogue).
- ⚠ **Les tests qui construisent un `AuthProvider` avec un double** (`account-settings-page.test.tsx`, `session-switch.test.tsx`, `App.test.tsx`, `require-admin.test.tsx`, `walkin-draft.test.tsx`, `routes.test.tsx`, `pro-venues-context.test.tsx`, `photos-section.test.tsx`, `venue-form.test.tsx`, `venue-list.test.tsx`, `apps/pro/src/test-setup.ts`, `apps/pro/src/test-support/client-doubles.ts`, `apps/pro/src/test-support/staff-doubles.ts`) : **CONDITIONNELS** — touchés SEULEMENT si le contexte étendu casse leur compilation ou leur exécution ; chacun, le cas échéant, est déclaré par une extension AVANT son commit.
- ⚠ **Les intégrations de l'API ne sont PAS modifiées** (R-4) : drapeau fermé, la connexion est identique.

**L'e2e** :

```
e2e/fixtures/mfa-admin.ts
e2e/fixtures/harness.ts
e2e/playwright.config.ts
e2e/specs/r78-mfa-admin.e2e.ts
e2e/specs/r37-ma-salle.e2e.ts
e2e/specs/r50-salle-publiee.e2e.ts
e2e/specs/r52-administration.e2e.ts
e2e/specs/r72-admin-retrograde.e2e.ts
```

- `mfa-admin.ts` (neuf) : l'assistant PARTAGÉ (R-3) — un compte administrateur neuf par appel (MD-18), le code d'inscription posé comme `admin:promote` le pose, l'inscription par les routes réelles, le code TOTP calculé par le module PUR de MFA-1 (`apps/api/src/mfa/totp.ts`, importé, jamais recopié) ; il calcule le code du pas SUIVANT pour se connecter aussitôt (le pas de l'inscription ne sert pas deux fois, S-467 ; la fenêtre de ±1 le permet).
- `harness.ts` : `accessTokenOf` et `createPublishedVenue` passent par l'assistant quand le compte est un ADMIN ; **aucune assertion de ces fichiers ne change**. `playwright.config.ts` : l'API de l'e2e tourne drapeau LEVÉ (R-3). Les quatre specs existantes qui connectent un ADMIN (`r37`, `r50`, `r52`, `r72`) changent SEULEMENT leur aide de connexion (`compteAdmin`, `connecterAdminParEcran`) ; aucune assertion, aucun test ignoré.
- `r78-mfa-admin.e2e.ts` (neuf) : inscription complète, connexion avec un code, un code faux (le message), un code de secours, le même code de secours refusé la seconde fois, la déconnexion.

**Le harnais** :

```
neutralisation/neutralize-r78.py
```

- **Les campagnes touchées** : leur liste n'existe qu'après la désignation (`lancer-touchees.py`, aveugle aux `.py`, S-448) ; **`neutralisation/neutralize-r33.py`, `neutralisation/neutralize-r62.py`, `neutralisation/neutralize-r72.py`, `neutralisation/neutralize-r74.py`, `neutralisation/neutralize-r76.py`, `neutralisation/neutralize-r77.py` et `neutralisation/neutralize-adm2.py`** sont désignées À LA MAIN par R-6 (jouées EN ENTIER) ; **CONDITIONNEL** : un de ces harnais n'est modifié que si une de ses ancres est périmée par ce lot (précédent S-477 : la faute mutée inchangée), par une extension déclarée AVANT la modification. **Candidat connu** : `neutralisation/neutralize-r74.py` ligne 223 (`if (parsed.data.ADMIN_MFA_ENFORCED && !options.mfaEnforcementAvailable) {`), qu'une signature élargie de `validateEnv` peut périmer.

**Les pièces d'ouverture** :

```
docs/preuves/D376/table-ouverture.md
docs/preuves/D376/consigne.md
docs/preuves/D376/regle-portes.md
docs/preuves/D376/lecture-adverse/lecture-adverse.md
docs/preuves/D376/modes-de-defaillance.md
```

**Les rouges contre `52a9c7f`** (D334, 5) — **CONDITIONNELS** (leurs noms exacts dépendent de ce que les tests neufs produisent) :

```
docs/preuves/D376/rouges/jouer-rouges.py
docs/preuves/D376/rouges/lire-rouges.py
docs/preuves/D376/rouges/avant-api.txt
docs/preuves/D376/rouges/avant-pro.txt
docs/preuves/D376/rouges/lecture-lire-rouges.txt
docs/preuves/D376/rouges/lecture-des-rouges.md
```

**Les audits de secrets (D298)** :

```
docs/preuves/D376/audit-secrets-d376a.txt
docs/preuves/D376/tri-audit-d376a.txt
docs/preuves/D376/audit-secrets-d376b.txt
docs/preuves/D376/tri-audit-d376b.txt
```

**Les mesures et les campagnes** :

```
docs/preuves/D376/neutralisation/campagne-r78.txt
docs/preuves/D376/neutralisation/touchees.txt
docs/preuves/D376/neutralisation/couverture-py.txt
docs/preuves/D376/mesures/connexion-drapeau-ferme.txt
docs/preuves/D376/mesures/etat-machine.txt
```

- Les journaux des campagnes (`.neutralisation-journaux/`) : **CONDITIONNELS**, chemins complets déclarés par extension s'ils sont versés. **J-9 de `r33`** : si `r33` est désignée, jouée EN ENTIER ; si J-9 est encore muette, la mesure (J-9 seule ×5 sous la charge d'une autre suite) est versée par extension, jamais rejouée jusqu'au vert (1 c).
- **Tout journal versé est MASQUÉ** (codes TOTP, codes de secours et d'inscription, clés Base32, `otpauth://`) par l'outil de versement de D375 ; un audit de secrets (a) et (b) AVANT de commiter les pièces.

**Les portes** :

```
docs/preuves/D376/portes/passe-1.txt
docs/preuves/D376/portes/e2e-passe-2.txt
```

- Les journaux de chaque porte produits par la passe : déclarés par extension, chemins complets, dès qu'ils existent. Les portes ne se lancent QUE sur secteur (R-9 de D340).

**Les écritures d'autorité et la clôture** :

```
ZWADJ_CONTINUITE.md
ZWADJ_BACKLOG.md
AGENTS.md
docs/preuves/D376/scenarios-ko.md
docs/preuves/D376/passe-d277.txt
docs/preuves/D376/controle-fin-de-lot.txt
```

- `AGENTS.md` : l'invariant de MFA-4 et les annotations des phrases périmées par ce lot (passe D277 dans les deux sens). `ZWADJ_BACKLOG.md` : l'entrée « S-421 … À CONFIRMER » close ; les trois clés `auth.*` sans catalogue (S-459) si l'écran les affiche (R-7) ; les entrées du lot.

## C. Extensions

*(aucune à l'ouverture)*

**Extension 1** (09/12/2026, AVANT le commit des pièces des rouges qui l'emploie) — `docs/preuves/D376/rouges/avant-api-premiere-passe.txt` : la PREMIÈRE passe de la famille `api` contre `52a9c7f`, versée à côté de la passe gardée. Motif : la lecture de cette première passe a montré qu'un test d'`env.spec.ts` rougissait par une EXCEPTION (`validateEnv` lève avant l'assertion : « Error: ADMIN_MFA_ENFORCED vaut true… »), pas par une `AssertionError` — illisible comme morsure (D304, R1). Le test a été corrigé (verdict écrit en assertion : valeur lue, ou message de refus), commit `test(rang-78): D376 - env.spec : les verdicts s'ecrivent en assertion…`, et la famille a été rejouée : trois `AssertionError` sur trois. `apps/api/src/config/env.spec.ts` est déjà dans cette table ; seule la pièce de la première passe est neuve.

**Extension 2** (09/12/2026, AVANT le commit des pièces d'après le code qu'elle couvre) — les passes des portes et des campagnes ont montré un défaut du lot et ont demandé des pièces que la table ne nommait pas. Chemins COMPLETS :

```
docs/preuves/D376/portes/passe-1-test-e2e-rouge.txt
docs/preuves/D376/portes/passe-apres-correctif/_index.txt
docs/preuves/D376/portes/passe-apres-correctif/typecheck.txt
docs/preuves/D376/portes/passe-apres-correctif/lint.txt
docs/preuves/D376/portes/passe-apres-correctif/test.txt
docs/preuves/D376/portes/passe-apres-correctif/build.txt
docs/preuves/D376/portes/passe-apres-correctif/test-int.txt
docs/preuves/D376/portes/passe-apres-correctif/test-e2e.txt
docs/preuves/D376/portes/passe-apres-correctif/etat-machine-pendant.txt
docs/preuves/D376/mesures/r50-m2-expiration.txt
docs/preuves/D376/neutralisation/touchees-rejeu.txt
```

- `portes/passe-1.txt` (déclaré à la section B) est l'INDEX de la PREMIÈRE passe des six portes, sur `bd75374` : cinq portes à 0, `test:e2e` en code 1 (`r50` M-2 expire à 90 s) ; `portes/passe-1-test-e2e-rouge.txt` en est la sortie e2e, versée MASQUÉE. `portes/passe-apres-correctif/` est la passe COMPLÈTE rejouée sur `56f77a0` (le correctif du harnais) ; `portes/e2e-passe-2.txt` (déclaré) est la seconde passe e2e consécutive. `mesures/r50-m2-expiration.txt` relate le défaut (mesure, cause, correctif, rejeu). `neutralisation/touchees-rejeu.txt` : les quatre campagnes REJOUÉES EN ENTIER après le correctif (`pub1`, `r78`, `r72`, `adm2`).
- **Le correctif lui-même** : `e2e/fixtures/harness.ts` (déjà à la table, section B), commit `56f77a0` — 4 lignes ajoutées, 2 retirées, aucune assertion de spec ne change.
- **Écart d'ORDRE déclaré** (D328, 4) : la section A fixe l'ordre « (6) le harnais `neutralize-r78.py`, (7) l'e2e ». Il a été joué dans l'ordre INVERSE pour l'e2e : les commits `9b3aed1` et `9e4bd4a` (l'e2e et les deux tests des gardes muettes C-2 et E-5) PRÉCÈDENT `bd75374` (le harnais). Motif : les cibles Z-1 à Z-5 du harnais mesurent l'e2e ; elles ne pouvaient pas être posées avant que la spec existe. Aucune règle de D328 ni de D334 n'est touchée (les rouges précèdent toujours le premier commit de code).
- **Campagnes touchées, désignation** : `lancer-touchees.py` désigne `adm2`, `r29`, `r45`, `r58`, `r61`, `r74`, `r76`, `r78` ; `r33`, `r62`, `r72`, `r77` sont ajoutées À LA MAIN (R-6) ; `pub1` est ajoutée à la main APRÈS le correctif du harnais (sa mesure M-2 lit `r50`, une spec dont l'aide de connexion a changé). `r37` n'a pas de campagne (« neutralisés À LA MAIN », en-tête de `neutralize-r37.py`). **Aucun harnais de campagne n'a été modifié** : aucune ancre n'est périmée (les dix campagnes de la première passe autres que `r45` mordent toutes leurs cibles ; `r45`, ci-dessous).
- **`r45` : UN ÉCART ANTÉRIEUR AU LOT, MESURÉ, NON CORRIGÉ** — 1 garde sur 4 mord, code 1, joué deux fois sur le code du lot (le même résultat), puis UNE fois avec `e2e/fixtures/harness.ts` et `e2e/playwright.config.ts` remis à leur version de `52a9c7f` (restaurés ensuite, arbre propre vérifié) : le MÊME résultat, 1 sur 4. Les cibles R45-1, R45-2 (SANS-TITRE) et R45-4 (VERT) ne rougissent pas par le test `postJson` de `d265-socket-perimee.e2e.ts` ; seul le test `apiCall` mord. **La cause n'est pas établie**. Les trois sorties sont versées dans `neutralisation/touchees.txt` (sections « r45 »), pas dans un fichier à part.

**Extension 3** (09/12/2026, AVANT le commit du fichier qu'elle couvre) — le script du contrôle de fin de lot, qui n'était pas à la table. Chemin COMPLET :

```
docs/preuves/D376/outils/controle-fin-de-lot.sh
```

- Pièce, jamais un instrument (D291) : copie de `docs/preuves/D375/outils/controle-fin-de-lot.sh`, conditions adaptées au lot (MFA-4). Sa sortie, `docs/preuves/D376/controle-fin-de-lot.txt`, est déjà à la table (section B).
