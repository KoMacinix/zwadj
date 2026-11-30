# D360 — rang 62 — table d'ouverture

Lot : **L36-4b, le PIN et le verrouillage, à l'écran (deuxième des cinq lots d'écrans du cadrage de D358).** Dans `apps/pro` seulement : le choix du membre parmi ceux reconnus sur ce poste (P4), le champ du PIN (chiffres arabo-indiens convertis, saisie masquée, un seul envoi par saisie, K-23), l'aide permanente sans décompte (P5), la connexion par mot de passe sur un poste reconnu (le déblocage, puis le PIN neuf rendu une fois), l'écran de verrouillage par-dessus l'application montée mais invisible et inerte (P6, P7, ME-3), l'interrogation de K-17 toutes les 30 secondes (onglet visible) et au retour de focus (S-297, ME-4), l'effacement de la saisie et du brouillon quand une AUTRE personne déverrouille (S-299), le retour du focus à l'élément d'où l'on vient (ME-17), les textes FR et AR. **Aucun écran ne permet d'allumer la couche** (M06 du cadrage) : un pro dont la couche n'est pas allumée voit l'application exactement comme aujourd'hui, et K-17 n'est pas interrogé en boucle quand elle est éteinte (R-1). **Aucune ligne d'`apps/api`, de `packages/api-client`, de `packages/types` ni de `packages/ui`, aucune migration, aucun contrat d'API neuf** (consigne, R-2 ; K-17 et K-23 existent). Lot de **CODE** : il compte (D283), compteur POUR MÉMOIRE **QUARANTE → QUARANTE ET UN**. Méthode **NORMALE**, forme C (les scénarios de Ko écrits AVANT le code).

## A. Le départ

- **SHA de départ** : `56f9f2ef8438e06c24e808aeb10e36a147626f70` (clôture de D359). `HEAD` = `origin/main` après `git fetch` (les deux sur ce SHA), arbre propre (`git status --short` : 0 ligne), aucun stash (0), branche `main`.
- **Numéro** : D360, pris en lisant le registre de `ZWADJ_CONTINUITE.md` (314 lignes `| Dnnn |`, dernier : D359). Compte sur le texte APLATI des quatre fichiers d'autorité, calibré sur le cas connu : `D359` rend `[7, 0, 243, 11]` (donc le motif voit) ; `D360` rend `[0, 0, 0, 0]` ; `S-320` rend `[1, 0, 8, 0]` ; `S-321` rend `[0, 0, 0, 0]` ; caractères aplatis examinés : 5 026 313. **S-321** est le premier numéro de décision de la session (la suite de S-320, D359).
- **Reprise (consigne, § 0), relevée avant toute écriture** : rang 61 CLOS (D359) ; compteur POUR MÉMOIRE QUARANTE ; « RANG 62 : EN ATTENTE DE CADRAGE DU RELECTEUR » (candidat : L36-4b) ; `origin/main` = `56f9f2e` ; arbre propre, sans stash, sur `main` : **aucun écart**. Lus : `CLAUDE.md` et `AGENTS.md` (importés), `docs/preuves/D358/cadrage.md` **en entier** (§ 0 à § 9 : § 6 L36-4b ; P4, P5, P6, P7, P11 ; ME-3, ME-4 ; scénarios du lot b), le bloc « ÉTAT À LA CLÔTURE DU RANG 61 » de `ZWADJ_CONTINUITE.md`, le registre (dernier : D359), DR5 (lignes 2105 à 2121), le code du lot a (`apps/pro/src/staff/` : la logique pure, le fournisseur, la garde, l'écran d'identification, l'écran du secret, le classement des erreurs, l'interrupteur de 401, la coquille, la feuille de style, la garde de source, le catalogue), `apps/pro/src/test-support/staff-doubles.ts` et `staff-harness.tsx`, `e2e/specs/r61-portillon-personnel.e2e.ts`, `packages/types/src/staff.ts` (K-23, `PIN_LENGTH`).
- **Poste à l'ouverture** (26/11/2026) : **sur secteur** (`BatteryStatus` = 2, charge 100), RAM libre 4 310 Mo, `chrome` 0, `headless_shell` 0, Docker 29.8.0 lancé (`zwadj-db` « Up 5 days »), ports 3100, 3101, 5273 et 5274 libres, Node 22.14.0, pnpm 10.34.4. **Le NOM `STAFF_PIN_HMAC_SECRET` figure 1 fois dans `apps/api/.env`** (compte seul, aucune valeur lue) : l'API de l'e2e démarre.
- **Ce que la consigne décide** (texte complet dans `consigne.md`) : **1 a** — rang 62 = L36-4b ; **1 b** — S-310 à S-320 ratifiées par adoption ; l'écart de forme de l'extension 6 de D359 est accepté ; **règle devenue permanente : tout harnais désigné par `lancer-touchees.py` est déclaré par son chemin complet dès sa désignation** (voir C) ; **1 c** — le nom d'utilisateur Windows est masqué dans toute pièce NEUVE à partir de ce lot (les pièces déjà versées ne sont pas retouchées, D295, et l'historique n'est pas réécrit) ; **R-1 à R-7** (aucune porte ouverte ; aucune ligne d'`apps/api`, de `packages/api-client`, de `packages/types` ni de `packages/ui`, aucune migration, aucun contrat neuf ; rouges d'abord dont la limite 2 du cadrage ; le PIN ne s'écrit nulle part ; textes FR et AR ; scénarios de Ko avant le code, joués à la clôture du lot c ; hors lot : c, d, e, L36-3c).
- **Base de développement de Ko** : aucune lecture, aucune écriture. `test:int` travaille sur `zwadj_test` et l'e2e sur `zwadj_e2e`, jetables. **Aucun `.env` n'est lu ni modifié** (le nom du secret est COMPTÉ, sans valeur).
- **Ordre des commits de ce lot** (règle de `AGENTS.md`, D328 et D334 ; consigne, § 3) : (1) **ce fichier, SEUL** ; (2) extension 1 (les deux pièces du premier audit de secrets), SEULE ; (3) la consigne en pièce, la règle des portes (commitée AVANT toute passe), la sortie de la lecture adverse contre le dépôt, les scénarios de Ko (R-6, avant le code), le premier audit de secrets et son tri — **avant tout `.md` d'autorité et avant tout code** ; (4) extension 2 (les pièces des rouges et le deuxième audit), SEULE ; (5) **les pièces des rouges** (sorties lues contre l'état d'avant, empreinte sha256 de chaque fichier de test joué) — **AVANT le premier commit de code** (D334, item 5) ; (6) le code et ses tests ; (7) le harnais `neutralize-r62.py` ; (8) les extensions suivantes, chacune en commit propre AVANT les pièces ou les fichiers qu'elle couvre ; (9) les pièces des campagnes et des portes ; (10) les trois fichiers d'autorité, **les arbitrages de Ko en première écriture**, la table recopiée à l'identique ; (11) la sortie du contrôle de fin de lot ; push puis fetch, local = `origin/main`.
- **Règle d'arrêt** : un écart à la reprise ⇒ arrêt, et le dire (aucun écart relevé). **Un besoin serveur découvert ⇒ ARRÊT de ce point**, rapporté (R-2). Une migration devenue nécessaire ⇒ ARRÊT (DR8). Un écran qui permettrait d'allumer la couche ⇒ interdit (R-1, M06).
- **Écrit pour ne pas se lire comme tenu** : cette table dit ce que le lot **prévoit** de toucher. Elle ne dit pas qu'une garde mord, qu'un écran masque ce qu'il doit masquer, que K-17 se tait quand la couche est éteinte ni que le PIN n'est lisible nulle part : chacun se **mesure** (rouge d'abord, neutralisation ensuite) et se rapporte avec ses chiffres.

## B. Les fichiers de CE lot — chemins COMPLETS

**La logique pure du PIN, sans React** (D187 : une règle du chemin d'identité vit dans un module sans dépendance, rejouable en millisecondes) : la règle de SAISIE du champ du PIN — chiffres arabo-indiens et arabo-indiens étendus convertis vers l'ASCII, tout caractère qui n'est pas un chiffre écarté, au plus `PIN_LENGTH` chiffres, saisie complète ou non (ME-8, S-301 ; patron de `applyPhoneInput`, D325). Fichier **neuf** :

```
apps/pro/src/staff/staff-pin-input.ts
```

**L'écran du choix du membre et du PIN** (P4, P5, P6) : fichier **neuf** :

```
apps/pro/src/staff/staff-pin-screen.tsx
```

**Les fichiers EXISTANTS du lot a que ce lot modifie** : la logique pure du portillon (le verrou d'un autre membre efface le brouillon, une lecture qui ne change rien rend le même état, le membre dont la session s'est arrêtée) ; le fournisseur (la connexion par PIN, l'interrogation toutes les 30 s et au retour de focus, le membre verrouillé) ; l'écran d'identification (il devient l'aiguillage entre le choix du membre et le mot de passe) ; la garde (le focus rendu à l'élément d'où l'on vient, l'écran de verrouillage en boîte modale) ; la feuille de style ; les deux catalogues :

```
apps/pro/src/staff/staff-layer-state.ts
apps/pro/src/staff/staff-layer-context.tsx
apps/pro/src/staff/staff-entry-screen.tsx
apps/pro/src/staff/staff-gate.tsx
apps/pro/src/staff/staff.css
packages/i18n/messages/fr.json
packages/i18n/messages/ar.json
```

**Les tests du lot** (écrits AVANT le code, leurs rouges versés avant le premier commit de code) — la règle de saisie ; l'écran du PIN (attributs du champ, un seul envoi, trois sortes d'échec, aide permanente sans décompte, le PIN nulle part) ; le verrouillage (l'application invisible, inerte et exposée à personne ; la saisie masquée jamais copiée dans l'écran de verrouillage ; la même personne reprend ; une autre personne trouve un brouillon vide ; deux onglets ; les réponses dans le désordre ; l'interrogation et ce qu'elle ne fait pas quand la couche est éteinte) — et trois fichiers **existants** que le lot fait évoluer (l'état pur, le fournisseur, l'écran d'identification dont le test S-310 « un poste reconnu voit l'écran du mot de passe » devient faux par construction), plus la garde de source du lot a (la règle sur la minuterie) et le faux serveur du personnel (la connexion par PIN, le compteur d'échecs, l'inactivité) :

```
apps/pro/src/staff/staff-pin-input.test.ts
apps/pro/src/staff/staff-pin-screen.test.tsx
apps/pro/src/staff/staff-lock.test.tsx
apps/pro/src/staff/staff-layer-state.test.ts
apps/pro/src/staff/staff-layer-context.test.tsx
apps/pro/src/staff/staff-entry-screen.test.tsx
apps/pro/src/staff/staff-source-guard.test.ts
apps/pro/src/test-support/staff-doubles.ts
```

**L'e2e** (exigée pour ce lot : auth et concurrence, patron de `r61`) — un spec **neuf** qui rejoue, dans un vrai navigateur et sur la base jetable, le PIN, les trois échecs, le déblocage, **le verdict de K-17 après dix minutes d'inactivité (limite 2 du cadrage, lue jusqu'ici et jamais jouée)** et deux onglets ; et le spec du lot a, **existant**, dont le parcours « poste reconnu » change d'écran par construction ; le harnais de neutralisation (nommé `neutralize-<lot>.py`, D272), **neuf** :

```
e2e/specs/r62-pin-verrouillage.e2e.ts
e2e/specs/r61-portillon-personnel.e2e.ts
neutralisation/neutralize-r62.py
```

**Les pièces de preuve de ce lot** (`docs/preuves/D360/`, exemptées du compteur par D292) :

```
docs/preuves/D360/table-ouverture.md
docs/preuves/D360/consigne.md
docs/preuves/D360/regle-portes.md
docs/preuves/D360/scenarios-ko.md
docs/preuves/D360/lecture-adverse/lecture-adverse.md
docs/preuves/D360/arabe-a-relire.md
docs/preuves/D360/passe-d277.txt
docs/preuves/D360/controle-fin-de-lot.txt
```

**Les fichiers d'autorité** (écrits APRÈS la lecture adverse, l'arbitrage de Ko en première écriture, la table recopiée à l'identique) :

```
ZWADJ_CONTINUITE.md
ZWADJ_BACKLOG.md
AGENTS.md
```

## C. Fichiers CONDITIONNELS — chacun avec sa condition (le rapport dit lesquels existent)

- **Une extension de cette table** : si un fichier hors de la liste ci-dessus doit être touché, un commit propre l'ajoute ICI, avant le fichier qu'elle couvre. **Un fichier de test ou de production du lot dont le nom précis se fixe à l'écriture** entre par cette voie.
- **Règle permanente de ce lot (consigne, 1 b — l'écart de l'extension 6 de D359 devient la règle)** : **tout harnais désigné par `neutralisation/lancer-touchees.py` est déclaré par son CHEMIN COMPLET, par une extension, dès sa désignation, AVANT le commit de ses ancres révisées.** Un harnais désigné et non déclaré est un écart de forme, et se rapporte comme tel.
- **`neutralisation/neutralize-r61.py`** (chemin complet, déclaré dès l'ouverture) : **condition** — il mute des fichiers que ce lot modifie (`staff-layer-state.ts`, `staff-layer-context.tsx`, `staff-entry-screen.tsx`, `staff-gate.tsx`, les catalogues) ; une ancre périmée arrête la campagne en « ERREUR DE SCRIPT » ; chaque ancre révisée est déclarée (avant / après) et la campagne rejouée EN ENTIER (empreinte du harnais en tête, un harnais modifié en cours de campagne ⇒ rejeu entier).
- **Tests EXISTANTS de `apps/pro` qui échouent parce que le comportement du portillon sur un poste reconnu a changé** (le lot a rendait l'écran du mot de passe à un poste reconnu, S-310 ; le lot b rend le choix du membre) : **condition** — un échec relevé aux portes, déclaré avec l'empreinte avant / après ; **un test n'est jamais affaibli** ; ce qui est changé est la valeur attendue qui décrivait l'ancien comportement, et le motif s'écrit. Les trente fichiers de test qui montent `AppProviders` restent **sans modification de leurs assertions** (R-1).
- **`apps/client/src/lib/*-guard.test.ts` et les gardes de source qui lisent les sources du Pro** (adresses, `Intl`, téléphone, couleurs) : **condition** — l'une rougit sur un fichier neuf du lot (précédent de D350 : FC-6) ; le défaut est celui du lot, il se corrige dans le lot.
- **Campagnes que le lot TOUCHE, ancres à réviser** — les `neutralisation/neutralize-*.py` désignés par `lancer-touchees.py` (la copie de `docs/preuves/D355/neutralisation/`, rejouée telle quelle sur le diff du lot, `<SHA de départ> = 56f9f2e`) : **condition** — le lanceur en désigne ; chacun entre dans cette table par une extension, par son chemin complet, avant le commit de ses ancres.
- **`docs/preuves/D360/rouges/`**, **`docs/preuves/D360/neutralisation/`**, **`docs/preuves/D360/portes/`**, **`docs/preuves/D360/audit-secrets-d360*.txt`** et **`tri-audit-d360*.txt`**, **`docs/preuves/D360/lecture-adverse/`** (autres pièces), **`docs/preuves/D360/mesures/`**, **`docs/preuves/D360/masquage/`** (l'outil qui masque le nom d'utilisateur dans les pièces neuves, 1 c, avec sa calibration à deux bras et l'empreinte du brut gardé HORS dépôt) : **condition** — elles existent quand la mesure qui les produit a eu lieu ; les noms exacts se relèvent à l'écriture et la table est étendue AVANT leur commit.
- **`docs/preuves/D360/intermittence/`** : **condition** — l'intermittence d'amorçage des tests d'intégration (« Nest can't resolve dependencies of the JwtAuthGuard … Reflector », D355) revient ; alors la trace complète de la première occurrence est versée, rien n'est commité dans la configuration.

## D. Ce que cette table NE déclare PAS

Aucun fichier d'`apps/api/`, d'`apps/client/` (sauf la condition ci-dessus : une garde de source du Client qui lit le Pro), de `packages/api-client/`, de `packages/types/`, de `packages/ui/`, aucune migration, aucun `.env`, aucun écran qui allume la couche, ni `apps/pro/src/dashboard/walkin-draft-context.tsx` (le brouillon est déjà porté par le propriétaire (compte, membre, époque) depuis D359 : ce lot change la **valeur** de l'époque, pas le mécanisme). Si l'un d'eux devient nécessaire : **arrêt**, extension de cette table dans un commit propre, ou rapport.

## Extensions de la table

### Extension 1 — les deux pièces du premier audit de secrets (D298), SEULES dans leur commit, AVANT le commit de la consigne, de la règle des portes, de la lecture adverse et des scénarios qu'il audite

```
docs/preuves/D360/audit-secrets-d360a.txt
docs/preuves/D360/tri-audit-d360a.txt
```

### Extension 2 — les pièces des rouges (sorties brutes MASQUÉES, lectures, scripts de jeu et de lecture, la sonde contraire de la limite 2), l'outil qui masque le nom d'utilisateur (consigne, 1 c) et la note d'arrêt sur batterie ; le deuxième audit de secrets qui couvrira les pièces est ENCORE À FAIRE (voir la note)

```
docs/preuves/D360/rouges/jouer-rouges.py
docs/preuves/D360/rouges/lire-rouges.py
docs/preuves/D360/rouges/sonde-k17-contraire.e2e.ts
docs/preuves/D360/rouges/rouge-pro.txt
docs/preuves/D360/rouges/rouge-sonde.txt
docs/preuves/D360/rouges/lecture-rouge-pro.txt
docs/preuves/D360/rouges/lecture-des-rouges.md
docs/preuves/D360/masquage/masquer-utilisateur.py
docs/preuves/D360/audit-secrets-d360b.txt
docs/preuves/D360/tri-audit-d360b.txt
docs/preuves/D360/etat-arret-batterie.md
```

### Extension 3 — les pièces de la REPRISE après la réinitialisation du poste (consigne de reprise de Ko du 28/11/2026) : la cause du blocage de la première sonde, le rejeu des rouges unitaires sur le poste réinstallé et sa comparaison, la lecture de la sonde, l'incident machine, et les deux audits de secrets qui couvriront ces pièces avant leurs commits

```
docs/preuves/D360/rouges/blocage-sonde-1.md
docs/preuves/D360/rouges/rouge-pro-reprise.txt
docs/preuves/D360/rouges/lecture-rouge-pro-reprise.txt
docs/preuves/D360/rouges/comparaison-rouges.md
docs/preuves/D360/rouges/lecture-rouge-sonde.txt
docs/preuves/D360/incident-machine.md
docs/preuves/D360/audit-secrets-d360c.txt
docs/preuves/D360/tri-audit-d360c.txt
```

⚠ **Écrit pour ne pas se lire comme tenu** : le code de production préparé hors dépôt le 26/11/2026 a été PERDU avec le dossier temporaire de la session (réinitialisation de Windows, consigne de reprise, point 1) ; il est RÉÉCRIT depuis la lecture adverse (LB-13 à LB-21), les tests et le cadrage de D358, et n'entre dans l'arbre qu'APRÈS le commit des rouges. Les fichiers qu'il touche sont ceux de la section B, inchangés.

### Extension 4 — les tests EXISTANTS du lot a que le lot b rend faux par construction (relevés par le jeu des tests du personnel après l'entrée du code, depuis un chemin en `C:` majuscule) et la pièce qui déclare les corrections de tests après leurs rouges

Sur un poste RECONNU, l'écran d'identification n'est plus le formulaire du mot de passe (S-310) mais le choix du membre ou l'écran de verrouillage : ces tests attendaient `staff.ui.entry.title` après un refus ou un « Verrouiller ». Leur mesure ne change pas ; ce qui change est la reconnaissance de l'écran d'identification et un clic sur « Me connecter avec mon mot de passe » avant de remplir le formulaire. Chaque fichier est déclaré avec son empreinte avant / après, aucun n'est affaibli.

```
apps/pro/src/staff/staff-gate.test.tsx
apps/pro/src/staff/staff-draft-owner.test.tsx
apps/pro/src/staff/staff-session-menu.test.tsx
docs/preuves/D360/corrections-tests-apres-rouges.txt
```

### Extension 5 — la configuration de l'e2e : les trois limites de débit du personnel passent par le levier EXISTANT `THROTTLE_*` (D128)

Relevé par le premier jeu des specs `r61` et `r62` après l'entrée du code (29/11/2026) : trois tests de `r62` rougissent en **429** (`ThrottlerException`) sur `POST /pro/staff/activate` et `POST /pro/staff/login` — chaque test active la couche pour un compte neuf, et la limite d'activation est de 5 par fenêtre et par adresse. `THROTTLE_OFF` relâche déjà toutes les autres limites de l'e2e, et `apps/api/test/int/setup-env.ts` relâche déjà ces trois-là pour l'intégration : la configuration de l'e2e reçoit les trois mêmes variables (`THROTTLE_STAFF_ACTIVATE_LIMIT`, `THROTTLE_STAFF_LOGIN_LIMIT`, `THROTTLE_STAFF_PIN_LIMIT`), **aucun mécanisme neuf**, aucune ligne d'`apps/api`. En production rien ne change (les variables sont hors du schéma d'environnement validé).

```
e2e/playwright.config.ts
```

### Extension 6 — les harnais EXISTANTS désignés par `lancer-touchees.py` (règle permanente de la consigne, 1 b : déclarés par leur chemin complet DÈS leur désignation)

`python3 docs/preuves/D355/neutralisation/lancer-touchees.py 56f9f2ef8438e06c24e808aeb10e36a147626f70 <dossier> --liste` sur l'arbre de `b9d10c0` : 51 fichiers modifiés depuis `56f9f2e`, **8 campagnes concernées sur 76** — `neutralize-r62.py` (le harnais du lot, déjà en section B) et les sept ci-dessous. **Condition** : chacun n'est MODIFIÉ que si une de ses ancres est périmée par ce lot (alors : ancre révisée déclarée avant / après, campagne rejouée EN ENTIER) ; sinon il est seulement JOUÉ.

```
neutralisation/neutralize-adm2.py
neutralisation/neutralize-r29.py
neutralisation/neutralize-r33.py
neutralisation/neutralize-r38.py
neutralisation/neutralize-r39.py
neutralisation/neutralize-r58.py
neutralisation/neutralize-r61.py
```

### Extension 7 — les pièces des portes, des campagnes et de la construction du harnais (sorties brutes MASQUÉES : jetons et nom d'utilisateur, consigne 1 c), la déclaration des corrections de tests, la passe D277 et le quatrième audit de secrets qui les couvre

Liste DÉRIVÉE des fichiers présents (`git ls-files --others --exclude-standard docs/preuves/D360`, 140 fichiers), plus les deux pièces du quatrième audit. `portes/` : la passe des six portes du pilote de D340 sur `a96edc5` (sur secteur, 0 échantillon sur batterie sur 33) et la seconde passe e2e ; `neutralisation/` : les deux campagnes de `neutralize-r62.py` (la première, muette sur F-4 par un titre mal relevé ; la finale, 69 sur 69), leurs journaux, les campagnes touchées (`r29`, `r38`, `adm2`, `r33`, `r39`, `r58`, `r61` avant et après la révision de ses ancres), les empreintes des harnais avant et après, la construction du harnais (en-tête, cibles, assembleur, vérificateur d'ancres, lecteurs de découverte, scripts d'échafaudage).

```
docs/preuves/D360/corrections-tests-apres-rouges.txt
docs/preuves/D360/neutralisation/campagne-r62-premiere.txt
docs/preuves/D360/neutralisation/campagne-r62.txt
docs/preuves/D360/neutralisation/construction/appliquer-code.py
docs/preuves/D360/neutralisation/construction/assembler-r62.py
docs/preuves/D360/neutralisation/construction/decouverte-e2e.txt
docs/preuves/D360/neutralisation/construction/decouverte-unit.txt
docs/preuves/D360/neutralisation/construction/jouer-touchees.sh
docs/preuves/D360/neutralisation/construction/lire-decouverte.py
docs/preuves/D360/neutralisation/construction/passe-d277.py
docs/preuves/D360/neutralisation/construction/r62-cibles-sans-titres.py
docs/preuves/D360/neutralisation/construction/r62-cibles.py
docs/preuves/D360/neutralisation/construction/r62-entete.py
docs/preuves/D360/neutralisation/construction/reancrer-r61.py
docs/preuves/D360/neutralisation/construction/remplir-titres.py
docs/preuves/D360/neutralisation/construction/titres-e2e.py
docs/preuves/D360/neutralisation/construction/verifier-ancres.py
docs/preuves/D360/neutralisation/construction/verser-pieces.py
docs/preuves/D360/neutralisation/empreintes-harnais-apres-campagnes.txt
docs/preuves/D360/neutralisation/empreintes-harnais-avant-campagnes.txt
docs/preuves/D360/neutralisation/etat-campagne-r62.txt
docs/preuves/D360/neutralisation/r62-journaux/C-1-catalogue.log
docs/preuves/D360/neutralisation/r62-journaux/C-2-catalogue.log
docs/preuves/D360/neutralisation/r62-journaux/C-3-catalogue.log
docs/preuves/D360/neutralisation/r62-journaux/F-1-contexte.log
docs/preuves/D360/neutralisation/r62-journaux/F-1-pin.log
docs/preuves/D360/neutralisation/r62-journaux/F-10-verrou.log
docs/preuves/D360/neutralisation/r62-journaux/F-11-verrou.log
docs/preuves/D360/neutralisation/r62-journaux/F-12-contexte.log
docs/preuves/D360/neutralisation/r62-journaux/F-12-verrou.log
docs/preuves/D360/neutralisation/r62-journaux/F-13-contexte.log
docs/preuves/D360/neutralisation/r62-journaux/F-13-verrou.log
docs/preuves/D360/neutralisation/r62-journaux/F-14-sources.log
docs/preuves/D360/neutralisation/r62-journaux/F-2-contexte.log
docs/preuves/D360/neutralisation/r62-journaux/F-2-pin.log
docs/preuves/D360/neutralisation/r62-journaux/F-3-verrou.log
docs/preuves/D360/neutralisation/r62-journaux/F-4-verrou.log
docs/preuves/D360/neutralisation/r62-journaux/F-5-verrou.log
docs/preuves/D360/neutralisation/r62-journaux/F-6-verrou.log
docs/preuves/D360/neutralisation/r62-journaux/F-7-verrou.log
docs/preuves/D360/neutralisation/r62-journaux/F-8-verrou.log
docs/preuves/D360/neutralisation/r62-journaux/F-9-verrou.log
docs/preuves/D360/neutralisation/r62-journaux/I-1-regle.log
docs/preuves/D360/neutralisation/r62-journaux/I-2-regle.log
docs/preuves/D360/neutralisation/r62-journaux/I-3-regle.log
docs/preuves/D360/neutralisation/r62-journaux/I-4-regle.log
docs/preuves/D360/neutralisation/r62-journaux/I-5-regle.log
docs/preuves/D360/neutralisation/r62-journaux/I-6-regle.log
docs/preuves/D360/neutralisation/r62-journaux/I-7-sources.log
docs/preuves/D360/neutralisation/r62-journaux/N-1-pin.log
docs/preuves/D360/neutralisation/r62-journaux/N-1-sources.log
docs/preuves/D360/neutralisation/r62-journaux/N-10-pin.log
docs/preuves/D360/neutralisation/r62-journaux/N-11-pin.log
docs/preuves/D360/neutralisation/r62-journaux/N-12-pin.log
docs/preuves/D360/neutralisation/r62-journaux/N-13-pin.log
docs/preuves/D360/neutralisation/r62-journaux/N-14-pin.log
docs/preuves/D360/neutralisation/r62-journaux/N-15-pin.log
docs/preuves/D360/neutralisation/r62-journaux/N-16-verrou.log
docs/preuves/D360/neutralisation/r62-journaux/N-17-verrou.log
docs/preuves/D360/neutralisation/r62-journaux/N-18-verrou.log
docs/preuves/D360/neutralisation/r62-journaux/N-19-verrou.log
docs/preuves/D360/neutralisation/r62-journaux/N-2-pin.log
docs/preuves/D360/neutralisation/r62-journaux/N-2-sources.log
docs/preuves/D360/neutralisation/r62-journaux/N-20-pin.log
docs/preuves/D360/neutralisation/r62-journaux/N-20-verrou.log
docs/preuves/D360/neutralisation/r62-journaux/N-21-pin.log
docs/preuves/D360/neutralisation/r62-journaux/N-22-pin.log
docs/preuves/D360/neutralisation/r62-journaux/N-23-pin.log
docs/preuves/D360/neutralisation/r62-journaux/N-24-pin.log
docs/preuves/D360/neutralisation/r62-journaux/N-25-pin.log
docs/preuves/D360/neutralisation/r62-journaux/N-26-sources.log
docs/preuves/D360/neutralisation/r62-journaux/N-27-sources.log
docs/preuves/D360/neutralisation/r62-journaux/N-3-pin.log
docs/preuves/D360/neutralisation/r62-journaux/N-3-sources.log
docs/preuves/D360/neutralisation/r62-journaux/N-4-pin.log
docs/preuves/D360/neutralisation/r62-journaux/N-4-sources.log
docs/preuves/D360/neutralisation/r62-journaux/N-5-pin.log
docs/preuves/D360/neutralisation/r62-journaux/N-5-sources.log
docs/preuves/D360/neutralisation/r62-journaux/N-6-pin.log
docs/preuves/D360/neutralisation/r62-journaux/N-6-sources.log
docs/preuves/D360/neutralisation/r62-journaux/N-7-pin.log
docs/preuves/D360/neutralisation/r62-journaux/N-7-sources.log
docs/preuves/D360/neutralisation/r62-journaux/N-8-pin.log
docs/preuves/D360/neutralisation/r62-journaux/N-8-sources.log
docs/preuves/D360/neutralisation/r62-journaux/N-9-pin.log
docs/preuves/D360/neutralisation/r62-journaux/T-1-etat.log
docs/preuves/D360/neutralisation/r62-journaux/T-1-verrou.log
docs/preuves/D360/neutralisation/r62-journaux/T-2-etat.log
docs/preuves/D360/neutralisation/r62-journaux/T-3-etat.log
docs/preuves/D360/neutralisation/r62-journaux/T-4-etat.log
docs/preuves/D360/neutralisation/r62-journaux/T-5-etat.log
docs/preuves/D360/neutralisation/r62-journaux/T-5-verrou.log
docs/preuves/D360/neutralisation/r62-journaux/T-6-etat.log
docs/preuves/D360/neutralisation/r62-journaux/T-6-verrou.log
docs/preuves/D360/neutralisation/r62-journaux/T-7-contexte.log
docs/preuves/D360/neutralisation/r62-journaux/T-7-etat.log
docs/preuves/D360/neutralisation/r62-journaux/T-8-etat.log
docs/preuves/D360/neutralisation/r62-journaux/T-8-verrou.log
docs/preuves/D360/neutralisation/r62-journaux/W-1-entree.log
docs/preuves/D360/neutralisation/r62-journaux/W-1-pin.log
docs/preuves/D360/neutralisation/r62-journaux/W-2-pin.log
docs/preuves/D360/neutralisation/r62-journaux/X-1-e2e-r62.log
docs/preuves/D360/neutralisation/r62-journaux/X-2-e2e-r62.log
docs/preuves/D360/neutralisation/r62-journaux/X-3-e2e-r62.log
docs/preuves/D360/neutralisation/r62-journaux/X-4-e2e-r62.log
docs/preuves/D360/neutralisation/r62-journaux/X-5-e2e-r62.log
docs/preuves/D360/neutralisation/r62-journaux/X-6-e2e-r62.log
docs/preuves/D360/neutralisation/r62-journaux/Y-1-verrou.log
docs/preuves/D360/neutralisation/r62-journaux/Y-2-verrou.log
docs/preuves/D360/neutralisation/r62-journaux/prevol-catalogue.log
docs/preuves/D360/neutralisation/r62-journaux/prevol-contexte.log
docs/preuves/D360/neutralisation/r62-journaux/prevol-e2e-r62.log
docs/preuves/D360/neutralisation/r62-journaux/prevol-entree.log
docs/preuves/D360/neutralisation/r62-journaux/prevol-etat.log
docs/preuves/D360/neutralisation/r62-journaux/prevol-pin.log
docs/preuves/D360/neutralisation/r62-journaux/prevol-regle.log
docs/preuves/D360/neutralisation/r62-journaux/prevol-sources.log
docs/preuves/D360/neutralisation/r62-journaux/prevol-verrou.log
docs/preuves/D360/neutralisation/touchees/_index.txt
docs/preuves/D360/neutralisation/touchees/adm2-int-e2e.log
docs/preuves/D360/neutralisation/touchees/lanceur.log
docs/preuves/D360/neutralisation/touchees/lanceur/neutralize-r29.py.log
docs/preuves/D360/neutralisation/touchees/lanceur/neutralize-r38.py.log
docs/preuves/D360/neutralisation/touchees/r33-int.log
docs/preuves/D360/neutralisation/touchees/r39-int.log
docs/preuves/D360/neutralisation/touchees/r58-int.log
docs/preuves/D360/neutralisation/touchees/r61-e2e-reancre.log
docs/preuves/D360/neutralisation/touchees/r61-e2e.log
docs/preuves/D360/passe-d277.txt
docs/preuves/D360/portes/FIN
docs/preuves/D360/portes/_index.txt
docs/preuves/D360/portes/build.txt
docs/preuves/D360/portes/etat-machine-pendant.txt
docs/preuves/D360/portes/lint.txt
docs/preuves/D360/portes/test-e2e-passe-2-etat.txt
docs/preuves/D360/portes/test-e2e-passe-2.txt
docs/preuves/D360/portes/test-e2e.txt
docs/preuves/D360/portes/test-int.txt
docs/preuves/D360/portes/test.txt
docs/preuves/D360/portes/typecheck.txt
docs/preuves/D360/audit-secrets-d360d.txt
docs/preuves/D360/tri-audit-d360d.txt
```
