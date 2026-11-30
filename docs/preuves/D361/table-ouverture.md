# D361 — rang 63 — table d'ouverture

Lot : **L36-4c, l'activation par le propriétaire — la seule porte de la couche du personnel (troisième des cinq lots d'écrans du cadrage de D358).** Dans `apps/pro` seulement : la section « Équipe » de la page Compte (P1) — ce que la couche change, l'avertissement « cela ne se défait pas » AVANT la confirmation (Q3 (a), adoptée au rang 61), le formulaire du Manager (nom de compte, mot de passe de son choix, confirmation), la boîte de confirmation, K-14, la précondition « e-mail vérifié » (sinon une carte qui renvoie vers la section e-mail), le PIN du Manager montré UNE fois (P-PIN), puis l'application ouverte comme Manager. **Après ce lot, un pro peut allumer la couche** ; il n'existe alors que le Manager (aucun écran ne crée un employé : lot e). **Aucune ligne d'`apps/api`, de `packages/api-client`, de `packages/types` ni de `packages/ui`, aucune migration, aucun contrat d'API neuf** (consigne, R-1 ; K-14 existe). Lot de **CODE** : il compte (D283), compteur POUR MÉMOIRE **QUARANTE ET UN → QUARANTE-DEUX**. Méthode **NORMALE**, forme C (les scénarios de Ko écrits AVANT le code).

## A. Le départ

- **SHA de départ** : `588dfeb5f873af720f79a6c4d506b3bc9c0a3ff5` (clôture de D360). `HEAD` = `origin/main` après `git fetch` (les deux sur ce SHA), arbre propre (`git status --short` : 0 ligne), aucun stash (0), branche `main`.
- **Numéro** : D361, pris en lisant le registre de `ZWADJ_CONTINUITE.md` (315 lignes `| Dnnn |`, dernier : D360). Compte sur le texte APLATI des quatre fichiers d'autorité (`ZWADJ_CONTINUITE.md`, `ZWADJ_BACKLOG.md`, `AGENTS.md`, `CLAUDE.md`), calibré sur le cas connu : `D360` rend `[236, 16, 9, 0]` (donc le motif voit) ; `D361` rend `[0, 0, 0, 0]` ; `S-332` rend `[8, 0, 1, 0]` ; `S-333` rend `[0, 0, 0, 0]` ; `r63` rend `[0, 0, 0, 0]` ; caractères aplatis examinés : 5 103 696. **S-333** est le premier numéro de décision de la session (la suite de S-332, D360).
- **Reprise (consigne, § 0), relevée avant toute écriture** : rang 62 CLOS (D360) ; compteur POUR MÉMOIRE QUARANTE ET UN ; « RANG 63 : EN ATTENTE DE CADRAGE DU RELECTEUR » (candidat : L36-4c) ; `origin/main` = `588dfeb` ; arbre propre, sans stash, sur `main` : **aucun écart**. Lus : `CLAUDE.md` et `AGENTS.md` (importés, dont la note de D360 sur vitest lancé depuis `c:\` minuscule), le bloc d'ordre des rangs du rang 62 et l'état du rang 63 de `ZWADJ_CONTINUITE.md`, le registre (dernier : D360), `docs/preuves/D358/cadrage.md` **en entier** (§ 6 : L36-4c ; P1, P-PIN ; ME-7, ME-13, ME-15 ; § 8 : Q3 ; § 9 : scénarios des lots a, b, c), les pièces de D360 qui donnent la forme (`table-ouverture.md`, `consigne.md`, `regle-portes.md`, `scenarios-ko.md`, `lecture-adverse/lecture-adverse.md`, `rouges/jouer-rouges.py`, `tri-audit-d360d.txt`), `docs/preuves/D359/scenarios-ko.md`, le code du personnel de l'app Pro (`apps/pro/src/staff/` : la logique pure, le fournisseur, la garde, l'écran d'entrée, l'écran du secret, le formulaire du mot de passe, le classement des erreurs, la garde de source), la page Compte (`apps/pro/src/account/account-settings-page.tsx` et son test), `apps/pro/src/test-support/staff-doubles.ts` et `staff-harness.tsx`, `e2e/specs/r62-pin-verrouillage.e2e.ts`, `e2e/fixtures/harness.ts`, `packages/types/src/staff.ts` (K-14 : `staffActivateSchema`, `StaffActivationDTO`), `packages/api-client/src/staff-client.ts` (`activate`), `apps/api/src/auth/auth.service.ts` (la connexion refuse un PRO dont l'e-mail n'est pas vérifié ; le rafraîchissement ne le relit pas).
- **Poste à l'ouverture** (30/11/2026) : **sur secteur** (`BatteryStatus` = 2, charge 93), RAM libre 5 524 Mo, `chrome` 0, `headless_shell` 0, Docker 29.9.3 lancé (`zwadj-db` « Up 35 hours »), ports 3100, 3101, 5273 et 5274 libres, Node v22.23.5, pnpm 10.34.4, Python 3.15.2. **Le NOM `STAFF_PIN_HMAC_SECRET` figure 1 fois dans `apps/api/.env`** (compte seul, aucune valeur lue) : l'API de l'e2e démarre.
- **Ce que la consigne décide** (texte complet dans `consigne.md`) : **1 a** — rang 63 = L36-4c, l'activation (la carte « Équipe », l'avertissement AVANT la confirmation, K-14, la précondition « e-mail vérifié », le PIN du Manager montré une fois) ; **1 b** — S-321 à S-332 ratifiées par adoption, S-331 vérifiée par le relecteur ; **1 c** — la porte s'ouvre AVANT les lots d et e ; **R-1** aucune ligne d'`apps/api`, de `packages/api-client`, de `packages/types`, de `packages/ui`, aucune migration, aucun contrat neuf — un besoin serveur : ARRÊT de ce point ; **R-2** un pro qui n'allume pas la couche voit l'application comme aujourd'hui, mesuré par la suite e2e entière, deux passes vertes de suite ; **R-3** l'e2e du chemin réel de bout en bout et le pro à e-mail non vérifié, rouges d'abord ; **R-4** ME-15 mesurée dans un navigateur, versée, NON corrigée, écrite en tête des scénarios de Ko ; **R-5** FR et AR sous la parité, clés arabes neuves listées ; **R-6** les scénarios de Ko des lots a, b et c réunis, en commençant par ce que Ko prépare sur SA base, vide ; **R-7** hors lot : d, e, L36-3c (dont ME-15), la montée de Node, la relecture arabe.
- **Base de développement de Ko** : aucune lecture, aucune écriture. `test:int` travaille sur `zwadj_test` et l'e2e sur `zwadj_e2e`, jetables. **Aucun `.env` n'est lu ni modifié** (le nom du secret est COMPTÉ, sans valeur).
- **Ordre des commits de ce lot** (règle de `AGENTS.md`, D328 et D334 ; consigne, § 3) : (1) **ce fichier, SEUL** ; (2) la consigne en pièce, la règle des portes (commitée AVANT toute passe), la sortie de la lecture adverse contre le dépôt, les scénarios de Ko (R-6, avant le code), le premier audit de secrets et son tri — **avant tout `.md` d'autorité et avant tout code** ; (3) **les tests du lot et les pièces de leurs rouges** (sorties lues contre l'état d'avant, empreinte sha256 de chaque fichier de test joué) — **AVANT le premier commit de code** (D334, item 5) ; (4) le code ; (5) la mesure de ME-15 dans un navigateur (R-4) ; (6) le harnais `neutralize-r63.py` ; (7) les extensions, chacune en commit propre AVANT les pièces ou les fichiers qu'elle couvre ; (8) les pièces des campagnes et des portes ; (9) les trois fichiers d'autorité, **les arbitrages de Ko en première écriture**, la table recopiée à l'identique ; (10) la sortie du contrôle de fin de lot ; push puis fetch, local = `origin/main`.
- **Règle d'arrêt** : un écart à la reprise ⇒ arrêt, et le dire (aucun écart relevé). **Un besoin serveur découvert ⇒ ARRÊT de ce point**, rapporté (R-1). Une migration devenue nécessaire ⇒ ARRÊT (DR8). **Poste sur batterie ⇒ aucune porte, aucune campagne, aucune mesure de durée** (R-9 de D340) : arrêt propre, rien de poussé.
- **Écrit pour ne pas se lire comme tenu** : cette table dit ce que le lot **prévoit** de toucher. Elle ne dit pas qu'une garde mord, que l'activation n'est offerte qu'à un e-mail vérifié, que le PIN n'est lisible nulle part après l'acquittement, ni qu'un pro qui n'allume pas la couche voit l'application d'hier : chacun se **mesure** (rouge d'abord, neutralisation ensuite) et se rapporte avec ses chiffres.

## B. Les fichiers de CE lot — chemins COMPLETS

**La section « Équipe »** (P1, P-PIN) : la carte couche éteinte (ce que la couche change, l'avertissement irréversible, le formulaire du Manager, la boîte de confirmation, K-14, le PIN rendu une fois, l'adoption du Manager à l'acquittement), la carte « e-mail à vérifier » qui renvoie vers la section e-mail, la carte « équipe activée » pour le Manager. Fichier **neuf** :

```
apps/pro/src/staff/staff-team-section.tsx
```

**Les fichiers EXISTANTS que ce lot modifie** : le fournisseur (K-14 rendu À L'APPELANT, comme K-15 : aucun état changé, aucun secret reçu ; un 409 « déjà activée » relit K-17) ; la page Compte (la section « Équipe » montée ; la section e-mail reçoit un identifiant d'ancre) ; les deux catalogues :

```
apps/pro/src/staff/staff-layer-context.tsx
apps/pro/src/account/account-settings-page.tsx
packages/i18n/messages/fr.json
packages/i18n/messages/ar.json
```

**Les tests du lot** (écrits AVANT le code, leurs rouges versés avant le premier commit de code) — la section « Équipe » (l'avertissement avant la confirmation, la confirmation avant K-14, la précondition e-mail, le PIN une fois et nulle part après l'acquittement, le vol unique, les refus distingués d'une limite et d'une panne, le Manager adopté, l'employé qui ne voit rien) ; le fournisseur (K-14 rendu à l'appelant, 409 qui relit K-17) ; la garde de source (la SEULE porte : un seul appelant de K-14 dans l'app Pro ; le fichier neuf dans le périmètre des gardes du personnel) ; le faux serveur du personnel (K-14 honnête : couche déjà allumée, e-mail non vérifié, session et appareil ouverts à la réponse) :

```
apps/pro/src/staff/staff-team-section.test.tsx
apps/pro/src/staff/staff-layer-context.test.tsx
apps/pro/src/staff/staff-source-guard.test.ts
apps/pro/src/test-support/staff-doubles.ts
```

**L'e2e** (exigée pour ce lot, R-3 : le chemin réel de bout en bout et le pro à e-mail non vérifié) — un spec **neuf** ; le harnais de neutralisation (nommé `neutralize-<lot>.py`, D272), **neuf** :

```
e2e/specs/r63-activation-equipe.e2e.ts
neutralisation/neutralize-r63.py
```

**La mesure de ME-15 dans un navigateur** (R-4 : « un test qui le montre, versé » — une pièce, jamais promue en test : copiée sous `e2e/specs/` le temps d'un jeu, puis retirée, patron de la sonde de D360) — le spec, son script de jeu, sa sortie brute masquée, sa lecture :

```
docs/preuves/D361/me15/me15-deconnexion.e2e.ts
docs/preuves/D361/me15/jouer-me15.py
docs/preuves/D361/me15/sortie-me15.txt
docs/preuves/D361/me15/lecture-me15.md
```

**Les pièces de preuve de ce lot** (`docs/preuves/D361/`, exemptées du compteur par D292) :

```
docs/preuves/D361/table-ouverture.md
docs/preuves/D361/consigne.md
docs/preuves/D361/regle-portes.md
docs/preuves/D361/scenarios-ko.md
docs/preuves/D361/lecture-adverse/lecture-adverse.md
docs/preuves/D361/audit-secrets-d361a.txt
docs/preuves/D361/tri-audit-d361a.txt
docs/preuves/D361/arabe-a-relire.md
docs/preuves/D361/passe-d277.txt
docs/preuves/D361/controle-fin-de-lot.txt
```

**Les fichiers d'autorité** (écrits APRÈS la lecture adverse, l'arbitrage de Ko en première écriture, la table recopiée à l'identique) :

```
ZWADJ_CONTINUITE.md
ZWADJ_BACKLOG.md
AGENTS.md
```

## C. Fichiers CONDITIONNELS — chacun avec sa condition (le rapport dit lesquels existent)

- **Une extension de cette table** : si un fichier hors de la liste ci-dessus doit être touché, un commit propre l'ajoute ICI, avant le fichier qu'elle couvre. **Un fichier de test ou de production du lot dont le nom précis se fixe à l'écriture** entre par cette voie.
- **Règle permanente (consigne du rang 62, 1 b)** : **tout harnais désigné par `docs/preuves/D355/neutralisation/lancer-touchees.py` est déclaré par son CHEMIN COMPLET, par une extension, dès sa désignation, AVANT le commit de ses ancres révisées.**
- **`neutralisation/neutralize-r61.py`** et **`neutralisation/neutralize-r62.py`** (chemins complets, déclarés dès l'ouverture) : **condition** — ils mutent le fournisseur (`staff-layer-context.tsx`) et les catalogues, que ce lot modifie ; une ancre périmée arrête la campagne en « ERREUR DE SCRIPT » ; chaque ancre révisée est déclarée (avant / après) et la campagne rejouée EN ENTIER.
- **`apps/pro/src/staff/staff.css`** : **condition** — la section « Équipe » a besoin d'une règle de mise en page que les classes existantes (`account-section`, `account-hint`, `state-panel`, `btn`, `alert`) ne donnent pas ; aucune couleur en dur (D26).
- **`apps/pro/src/test-support/staff-harness.tsx`** : **condition** — le banc d'essai commun ne sait pas monter la page Compte telle quelle (une option manque).
- **Tests EXISTANTS de `apps/pro` qui échouent parce que la page Compte porte une section de plus** : **condition** — un échec relevé aux portes, déclaré avec l'empreinte avant / après ; **un test n'est jamais affaibli**. Les trente-deux fichiers de test qui montent `AppProviders` restent **sans modification de leurs assertions** (R-2).
- **Specs e2e EXISTANTES** (`b8-accessibility`, `fc2-debordement-360`, `a2-mount-effects`, `a5-cold-reload-vs-spa`, `r25-suppression-compte` visitent `/compte`) : **condition** — l'une rougit sur la section neuve ; le défaut est celui du lot, il se corrige dans l'APPLICATION, jamais en retouchant la spec (R-2).
- **`apps/client/src/lib/*-guard.test.ts` et les gardes de source qui lisent les sources du Pro** (adresses, `Intl`, téléphone, couleurs) : **condition** — l'une rougit sur un fichier neuf du lot (précédent de D350 : FC-6) ; le défaut est celui du lot, il se corrige dans le lot.
- **Campagnes que le lot TOUCHE, ancres à réviser** — les `neutralisation/neutralize-*.py` désignés par `lancer-touchees.py` (la copie de `docs/preuves/D355/neutralisation/`, rejouée telle quelle sur le diff du lot, `<SHA de départ> = 588dfeb`) : **condition** — le lanceur en désigne ; chacun entre dans cette table par une extension, par son chemin complet, avant le commit de ses ancres.
- **`docs/preuves/D361/rouges/`**, **`docs/preuves/D361/neutralisation/`**, **`docs/preuves/D361/portes/`**, **`docs/preuves/D361/audit-secrets-d361*.txt`** et **`tri-audit-d361*.txt`** (au-delà du premier), **`docs/preuves/D361/corrections-tests-apres-rouges.txt`** : **condition** — elles existent quand la mesure qui les produit a eu lieu ; les noms exacts se relèvent à l'écriture et la table est étendue AVANT leur commit. Le nom d'utilisateur y est masqué par l'outil versé de D360 (`docs/preuves/D360/masquage/masquer-utilisateur.py`, rejoué tel quel), les jetons par `docs/preuves/D355/neutralisation/masquer-jetons.py`, rejoué tel quel.
- **`docs/preuves/D361/intermittence/`** : **condition** — l'intermittence d'amorçage des tests d'intégration (« Nest can't resolve dependencies of the JwtAuthGuard … Reflector », D355) revient ; alors la trace complète de la première occurrence est versée, rien n'est commité dans la configuration.

## D. Ce que cette table NE déclare PAS

Aucun fichier d'`apps/api/`, d'`apps/client/` (sauf la condition ci-dessus : une garde de source du Client qui lit le Pro), de `packages/api-client/`, de `packages/types/`, de `packages/ui/`, aucune migration, aucun `.env`, aucun écran qui crée un employé (lot e), aucun écran qui cache une entrée de navigation selon le rôle (lot d), aucune correction de ME-15 (L36-3c, côté serveur). Si l'un d'eux devient nécessaire : **arrêt**, extension de cette table dans un commit propre, ou rapport.

## Extensions de la table

### Extension 1 — les pièces des ROUGES (sorties brutes MASQUÉES, scripts de jeu et de lecture, lecture versée et lecture écrite), l'outil qui verse une sortie brute masquée, et le deuxième audit de secrets qui couvrira ces pièces avant leur commit ; SEULE dans son commit, AVANT les pièces qu'elle couvre

Les tests du lot (section B) entrent dans LE MÊME commit que ces pièces, ANTÉRIEUR au premier commit de code (D334, item 5).

```
docs/preuves/D361/rouges/jouer-rouges.py
docs/preuves/D361/rouges/lire-rouges.py
docs/preuves/D361/rouges/rouge-pro.txt
docs/preuves/D361/rouges/rouge-e2e.txt
docs/preuves/D361/rouges/lecture-rouges.txt
docs/preuves/D361/rouges/lecture-des-rouges.md
docs/preuves/D361/outils/verser-pieces.py
docs/preuves/D361/audit-secrets-d361b.txt
docs/preuves/D361/tri-audit-d361b.txt
```

### Extension 2 — la CORRECTION DÉCLARÉE d'un test après son rouge, et les pièces de CONSTRUCTION (le script qui a appliqué le code après les rouges, celui de la correction, le générateur de la liste arabe, la construction du harnais et sa découverte) ; SEULE dans son commit, AVANT le commit du code qui porte la correction

`apps/pro/src/staff/staff-team-section.test.tsx` (déjà en section B) est CORRIGÉ après son rouge : `tsc` refusait quatre sites (TS2739, TS2345 : des utilisateurs de test de type `AuthenticatedProUser` passés au banc d'essai, qui attend un `AuthUserDTO`) ; vitest ne type pas. La correction est un TRANSTYPAGE (`as never`, patron de `staff-layer-context.test.tsx:49`) et un paramètre rendu facultatif : aucune assertion, aucune valeur ne change. Empreintes avant (celle que porte `rouges/rouge-pro.txt`) et après : dans `corrections-tests-apres-rouges.txt`. Les pièces ci-dessous entrent dans le commit final des pièces, couvertes par le dernier audit de secrets.

```
docs/preuves/D361/corrections-tests-apres-rouges.txt
docs/preuves/D361/construction/appliquer-code.py
docs/preuves/D361/construction/corriger-types-test.py
docs/preuves/D361/arabe/generer-arabe.py
docs/preuves/D361/neutralisation/construction/assembler-r63.py
docs/preuves/D361/neutralisation/construction/r63-entete.py
docs/preuves/D361/neutralisation/construction/r63-cibles.py
docs/preuves/D361/neutralisation/construction/r63-cibles-sans-titres.py
docs/preuves/D361/neutralisation/construction/remplir-titres.py
docs/preuves/D361/neutralisation/construction/decouverte-unit.txt
```

### Extension 3 — une SECONDE correction déclarée après le rouge (la spec e2e du lot, `e2e/specs/r63-activation-equipe.e2e.ts`, déjà en section B : un libellé cherché en sous-chaîne qui trouvait un champ de la page Compte, et la portée du compte des refus) ; SEULE dans son commit, AVANT le commit de la spec corrigée

Aucun fichier neuf : la correction est déclarée, empreintes avant / après et motif mesuré, dans `docs/preuves/D361/corrections-tests-apres-rouges.txt` (déjà déclaré par l'extension 2). La spec lit désormais `LOGIN_PATH` dans `apps/pro/src/routes.ts` (import d'une constante, aucune ligne de ce fichier ne change).

### Extension 4 — les harnais EXISTANTS désignés par `lancer-touchees.py` (règle permanente de la consigne du rang 62, 1 b : déclarés par leur chemin complet DÈS leur désignation), et les pièces des campagnes, des portes et de la clôture ; SEULE dans son commit, AVANT tout commit de ces fichiers

`python3 docs/preuves/D355/neutralisation/lancer-touchees.py 588dfeb5f873af720f79a6c4d506b3bc9c0a3ff5 <dossier> --liste` sur l'arbre de `63a7964` : 27 fichiers modifiés depuis `588dfeb`, **9 campagnes concernées sur 77** — `neutralize-r63.py` (le harnais du lot, section B), `neutralize-r61.py` et `neutralize-r62.py` (section C, déclarés dès l'ouverture) et les six ci-dessous. **Condition** : chacun n'est MODIFIÉ que si une de ses ancres est périmée par ce lot (alors : ancre révisée déclarée avant / après, campagne rejouée EN ENTIER) ; sinon il est seulement JOUÉ (`r32` et `r38` par le lanceur ; `adm2` en `--int --e2e`, `r33`, `r39` et `r58` en `--int`, `r61`, `r62` et `r63` en `--e2e`, à part).

```
neutralisation/neutralize-adm2.py
neutralisation/neutralize-r32.py
neutralisation/neutralize-r33.py
neutralisation/neutralize-r38.py
neutralisation/neutralize-r39.py
neutralisation/neutralize-r58.py
```

Les pièces que ces campagnes, les six portes et la clôture produiront (sorties brutes MASQUÉES : jetons et nom d'utilisateur), dont les noms exacts se fixent à l'écriture sous ces dossiers — chacune entre dans le commit final des pièces, couvert par le dernier audit de secrets et son tri :

```
docs/preuves/D361/neutralisation/
docs/preuves/D361/portes/
docs/preuves/D361/audit-secrets-d361c.txt
docs/preuves/D361/tri-audit-d361c.txt
```

⚠ **Écrit pour ne pas se lire comme un préfixe qui couvre tout** (règle de D328) : sous `neutralisation/`, ce sont les journaux de `neutralize-r63.py` (première passe et finale), sa découverte `--e2e`, la lecture de la trace du pré-vol rouge (`construction/trace-e1-premiere-lecture.txt`) et le journal de ce pré-vol, les journaux des campagnes touchées et leur index, le script qui les joue, et les empreintes de TOUS les harnais avant et après ; sous `portes/`, les journaux des six portes du pilote de D340, la seconde passe e2e et l'état machine pendant. La liste EXACTE est dérivée des fichiers présents et recopiée dans la copie de cette table au fichier d'autorité, à la clôture.

### Extension 5 — la liste EXACTE des pièces du commit final des pièces (les dossiers de l'extension 4, détaillés, et les pièces des sections B et des extensions 2 et 3 qui existent maintenant), plus le troisième audit de secrets et son tri ; SEULE dans son commit, AVANT les pièces

Liste DÉRIVÉE des fichiers présents (`git ls-files --others --exclude-standard`, 92 fichiers, tous sous `docs/preuves/D361/`), plus les deux pièces du troisième audit. `neutralisation/` : la campagne `neutralize-r63.py --e2e` (31 sur 31) et ses journaux, les campagnes touchées et leur index (dont la première passe de `r61`, arrêtée par le harnais sur une mesure NON DÉMARRÉE — le poste en veille moderne, `veille-poste.txt` —, et son rejeu entier), les empreintes de tous les harnais, la construction (assembleur, en-tête, cibles, titres, découvertes, le pré-vol rouge et la lecture de sa trace, les scripts de jeu, la passe D277, la requête d'éveil) ; `portes/` : les six portes du pilote de D340 et la seconde passe e2e ; `me15/` : la mesure de ME-15 (R-4) ; `construction/`, `arabe/` : le code appliqué après les rouges, la correction des types, le générateur de la liste arabe.

```
docs/preuves/D361/arabe-a-relire.md
docs/preuves/D361/arabe/generer-arabe.py
docs/preuves/D361/construction/appliquer-code.py
docs/preuves/D361/construction/corriger-types-test.py
docs/preuves/D361/corrections-tests-apres-rouges.txt
docs/preuves/D361/me15/jouer-me15.py
docs/preuves/D361/me15/lecture-me15.md
docs/preuves/D361/me15/me15-deconnexion.e2e.ts
docs/preuves/D361/me15/sortie-me15.txt
docs/preuves/D361/neutralisation/campagne-r63.txt
docs/preuves/D361/neutralisation/construction/assembler-r63.py
docs/preuves/D361/neutralisation/construction/decouverte-e2e.txt
docs/preuves/D361/neutralisation/construction/decouverte-unit.txt
docs/preuves/D361/neutralisation/construction/jouer-campagnes.sh
docs/preuves/D361/neutralisation/construction/jouer-r61-rejeu.sh
docs/preuves/D361/neutralisation/construction/passe-d277.py
docs/preuves/D361/neutralisation/construction/prevol-e2e-r63-premiere.log
docs/preuves/D361/neutralisation/construction/r63-cibles-sans-titres.py
docs/preuves/D361/neutralisation/construction/r63-cibles.py
docs/preuves/D361/neutralisation/construction/r63-entete.py
docs/preuves/D361/neutralisation/construction/remplir-titres.py
docs/preuves/D361/neutralisation/construction/tenir-eveille.ps1
docs/preuves/D361/neutralisation/construction/trace-e1-premiere-lecture.txt
docs/preuves/D361/neutralisation/construction/verser-tout.sh
docs/preuves/D361/neutralisation/empreintes-harnais-apres-campagnes.txt
docs/preuves/D361/neutralisation/empreintes-harnais-apres-rejeu-r61.txt
docs/preuves/D361/neutralisation/empreintes-harnais-avant-campagnes.txt
docs/preuves/D361/neutralisation/r63-journaux/C-1-catalogue.log
docs/preuves/D361/neutralisation/r63-journaux/C-2-catalogue.log
docs/preuves/D361/neutralisation/r63-journaux/C-3-catalogue.log
docs/preuves/D361/neutralisation/r63-journaux/C-4-equipe.log
docs/preuves/D361/neutralisation/r63-journaux/F-1-contexte.log
docs/preuves/D361/neutralisation/r63-journaux/F-1-sources.log
docs/preuves/D361/neutralisation/r63-journaux/F-2-sources.log
docs/preuves/D361/neutralisation/r63-journaux/F-3-contexte.log
docs/preuves/D361/neutralisation/r63-journaux/F-3-equipe.log
docs/preuves/D361/neutralisation/r63-journaux/F-4-contexte.log
docs/preuves/D361/neutralisation/r63-journaux/F-4-equipe.log
docs/preuves/D361/neutralisation/r63-journaux/F-5-contexte.log
docs/preuves/D361/neutralisation/r63-journaux/P-1-equipe.log
docs/preuves/D361/neutralisation/r63-journaux/S-1-equipe.log
docs/preuves/D361/neutralisation/r63-journaux/S-10-equipe.log
docs/preuves/D361/neutralisation/r63-journaux/S-11-equipe.log
docs/preuves/D361/neutralisation/r63-journaux/S-12-equipe.log
docs/preuves/D361/neutralisation/r63-journaux/S-13-equipe.log
docs/preuves/D361/neutralisation/r63-journaux/S-14-equipe.log
docs/preuves/D361/neutralisation/r63-journaux/S-15-equipe.log
docs/preuves/D361/neutralisation/r63-journaux/S-16-equipe.log
docs/preuves/D361/neutralisation/r63-journaux/S-17-equipe.log
docs/preuves/D361/neutralisation/r63-journaux/S-2-equipe.log
docs/preuves/D361/neutralisation/r63-journaux/S-3-equipe.log
docs/preuves/D361/neutralisation/r63-journaux/S-4-equipe.log
docs/preuves/D361/neutralisation/r63-journaux/S-5-equipe.log
docs/preuves/D361/neutralisation/r63-journaux/S-5-sources.log
docs/preuves/D361/neutralisation/r63-journaux/S-6-equipe.log
docs/preuves/D361/neutralisation/r63-journaux/S-7-equipe.log
docs/preuves/D361/neutralisation/r63-journaux/S-8-equipe.log
docs/preuves/D361/neutralisation/r63-journaux/S-9-equipe.log
docs/preuves/D361/neutralisation/r63-journaux/X-1-e2e-r63.log
docs/preuves/D361/neutralisation/r63-journaux/X-2-e2e-r63.log
docs/preuves/D361/neutralisation/r63-journaux/X-3-e2e-r63.log
docs/preuves/D361/neutralisation/r63-journaux/X-4-e2e-r63.log
docs/preuves/D361/neutralisation/r63-journaux/prevol-catalogue.log
docs/preuves/D361/neutralisation/r63-journaux/prevol-contexte.log
docs/preuves/D361/neutralisation/r63-journaux/prevol-e2e-r63.log
docs/preuves/D361/neutralisation/r63-journaux/prevol-equipe.log
docs/preuves/D361/neutralisation/r63-journaux/prevol-sources.log
docs/preuves/D361/neutralisation/touchees/_index.txt
docs/preuves/D361/neutralisation/touchees/adm2-int-e2e.log
docs/preuves/D361/neutralisation/touchees/lanceur.log
docs/preuves/D361/neutralisation/touchees/lanceur/neutralize-r32.py.log
docs/preuves/D361/neutralisation/touchees/lanceur/neutralize-r38.py.log
docs/preuves/D361/neutralisation/touchees/r33-int.log
docs/preuves/D361/neutralisation/touchees/r39-int.log
docs/preuves/D361/neutralisation/touchees/r58-int.log
docs/preuves/D361/neutralisation/touchees/r61-e2e-rejeu.log
docs/preuves/D361/neutralisation/touchees/r61-e2e.log
docs/preuves/D361/neutralisation/touchees/r61-rejeu-index.txt
docs/preuves/D361/neutralisation/touchees/r62-e2e.log
docs/preuves/D361/neutralisation/veille-poste.txt
docs/preuves/D361/passe-d277.txt
docs/preuves/D361/portes/FIN
docs/preuves/D361/portes/_index.txt
docs/preuves/D361/portes/build.txt
docs/preuves/D361/portes/etat-machine-pendant.txt
docs/preuves/D361/portes/lint.txt
docs/preuves/D361/portes/test-e2e-passe-2-etat.txt
docs/preuves/D361/portes/test-e2e-passe-2.txt
docs/preuves/D361/portes/test-e2e.txt
docs/preuves/D361/portes/test-int.txt
docs/preuves/D361/portes/test.txt
docs/preuves/D361/portes/typecheck.txt
docs/preuves/D361/audit-secrets-d361c.txt
docs/preuves/D361/tri-audit-d361c.txt
```
