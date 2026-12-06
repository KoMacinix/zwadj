# D369 — rang 71 — table d'ouverture

Lot : **L36-3c, la fin de session côté serveur (ME-15, la rotation du secret), et deux trous du verrou dans le Pro (la boîte du menu, le mot de passe temporaire)**. (A) `POST /auth/logout` du compte de la salle ferme AUSSI la session du membre que ce navigateur présente et efface son cookie (ME-15, mesurée réelle en D361 ; `end_reason = LOGOUT` existe) ; (B) la rotation du secret (`staff:rotate-pins`) ferme toutes les sessions du personnel avec une valeur NEUVE de `end_reason` (Ko, D358 1 c et 1 d ; UNE migration, une valeur ajoutée, rien d'autre) ; (C) la boîte « Changer mon mot de passe » du MENU se ferme au verrou ; (D) le mot de passe temporaire d'un membre ne survit pas au verrou (effacé du DOM, et une phrase dit au même responsable revenu qu'il n'a pas été noté et qu'il faut réinitialiser). Lot de **CODE** : il compte (D283), compteur POUR MÉMOIRE **QUARANTE-NEUF → CINQUANTE**. Méthode **RENFORCÉE** pour (A) et (B) (chemin d'identité côté serveur, consigne R-1) : les modes de défaillance écrits AVANT les rouges ; ni session B, ni certification (pause, DR1).

## A. Le départ

- **SHA de départ** : `84bc3bc8579cac119c4b4b6374eeefd85d3d5e9c` (clôture de D368). `HEAD` = `origin/main` après `git fetch` (les deux sur ce SHA), arbre propre (`git status --porcelain` : 0 ligne), aucun stash (0), branche `main`.
- **Numéro** : D369, pris en lisant le registre de `ZWADJ_CONTINUITE.md` (lignes `^| D[0-9]+ |` : 323, dernier : D368). Compte sur le texte APLATI des quatre fichiers d'autorité (`ZWADJ_CONTINUITE.md`, `ZWADJ_BACKLOG.md`, `AGENTS.md`, `CLAUDE.md`), calibré sur les cas connus : `D368` rend `[179, 11, 11, 0]` et `D367` rend `[140, 8, 10, 0]` (le motif voit) ; `D369` rend `[0, 0, 0, 0]` ; `S-392` rend `[7, 0, 1, 0]` ; `S-393` rend `[0, 0, 0, 0]` ; `r71` et `R71` rendent `[0, 0, 0, 0]` ; caractères aplatis examinés : 5 547 051. **S-393** est le premier numéro de décision de la session.
- **Reprise (consigne, § 0), relevée avant toute écriture** : rang 70 CLOS SUR LE CODE (D368) ; compteur POUR MÉMOIRE QUARANTE-NEUF ; « RANG 71 : EN ATTENTE DE CADRAGE DU RELECTEUR » ; `origin/main` = `84bc3bc` ; périmètre de D368 relu dans `git` (`a95519c..84bc3bc`, hors `docs/preuves/` : 22 fichiers — `apps/pro`, les deux catalogues, `e2e/specs/r70-gestion-membres.e2e.ts` AJOUTÉE, les harnais `r63`, `r69`, `r70`, les trois `.md` d'autorité ; aucune ligne d'`apps/api` ni de `packages/types`, `ui`, `api-client`, aucune migration ; aucune e2e existante modifiée) ; portes relues dans la section D368 (API 1 797, Pro 1 442, client 583, api-client 82, intégration 1 053, e2e 136 passés + 1 ignoré, deux passes) : **aucun écart**. Lus : `CLAUDE.md` et `AGENTS.md` (importés), la section D368, son état de clôture, l'ordre des rangs et le registre ; les arbitrages de D357 (1 c) et de D358 (1 c), la réponse de Ko à LA-13 (D359, 1 d) ; `docs/preuves/D358/cadrage.md` (§ 1.1, ME-15, § 5, § 6) ; `docs/preuves/D361/me15/` (lecture, `jouer-me15.py`, `me15-deconnexion.e2e.ts`) ; les entrées de backlog ME-15, L36-3c et LA-6 ; `apps/api/src/staff/staff-pin-rotation.ts`, `apps/api/prisma/rotate-staff-pins.ts`, le contrôleur, le service, le garde, les cookies, le port et l'adaptateur du personnel, `apps/api/src/auth/auth.controller.ts`, `auth.service.ts` (`logout`), `auth.module.ts`, `staff.module.ts` ; dans `apps/pro/src/staff/` : la section des membres, la boîte du mot de passe, l'écran du secret, la section « Équipe », le fournisseur, la logique pure, la garde ; `apps/pro/src/shell/pro-header.tsx` ; la sonde LA-6 de D368.
- **Poste à l'ouverture** (05/12/2026, 09:10, heure du poste) : sur secteur (100 %), RAM libre 5 657 Mo, `chrome` 0, `headless_shell` 0, aucun processus `node`, Docker 29.9.3, `zwadj-db` « Up 6 days », Node v22.23.5, pnpm 10.34.4, Python 3.15.2, git 2.56.1. **Sur batterie : AUCUNE commande du lot** (consigne, § 0).
- **Veille** : `docs/preuves/D361/neutralisation/construction/tenir-eveille.ps1` rejoué tel quel (requête limitée à UN processus, aucun réglage d'alimentation modifié), permis aux conditions de S-338 ; à arrêter et vérifier arrêté à la fin.
- **Ce que la consigne décide** (texte complet dans `consigne.md`) : **1 a** — rang 71 = L36-3c, (A), (B), (C), (D) ; **1 b** — S-382 à S-385 et S-387 à S-392 ratifiées par adoption, **S-386 remplacée par (D)** ; **1 c** — le motif de (D) pour Ko ; **1 d** — ce que Ko verra ; **R-1** méthode RENFORCÉE pour (A) et (B), les modes de défaillance avant les rouges ; **R-2** les rouges (le bras (a) de D361 LU contre `84bc3bc`, l'intégration) ; **R-3** la migration : UNE valeur, son nom proposé avec son motif, rien d'autre ; **R-4** (C) et (D) dans `apps/pro`, et la MESURE de P-PIN au verrou, sans rien changer ; **R-5** le serveur reste l'autorité, « K-16 puis `/auth/logout` » reste ; **R-6** les e2e existantes vertes sans modification, textes FR et AR ; **R-7** hors lot.
- **Base de développement de Ko** : **aucune lecture, aucune écriture**. La migration s'y applique par **Ko lui-même** (geste en tête de ses scénarios, précédent NB-5 de D335). L'e2e travaille sur `zwadj_e2e`, `test:int` sur `zwadj_test` (et `zwadj_migration_test` pour la base non vide), jetables. **Aucun `.env` n'est lu ni modifié** (la génération du client Prisma reçoit une adresse jetable explicite).
- **Ordre des commits de ce lot** (D328, D334 ; consigne, § 3) : (1) **ce fichier, SEUL** ; (2) la consigne en pièce, la règle des portes (commitée AVANT toute passe), la lecture adverse, les modes de défaillance (R-1 : avant les rouges), l'audit de secrets « a » et son tri — **avant tout `.md` d'autorité** ; (3) **les tests du lot et les pièces de leurs rouges** (empreinte sha256 de chaque fichier de test joué), dont le bras (a) de D361 rejoué contre `84bc3bc` — AVANT le premier commit de code (D334, 5) ; (4) le code ; (5) le harnais `neutralize-r71.py` et les ancres reportées des harnais existants ; (6) les extensions, chacune en commit propre AVANT les fichiers qu'elle couvre ; (7) les pièces des campagnes et des portes ; (8) les gestes de Ko et les trois fichiers d'autorité, **les arbitrages de Ko en première écriture**, la table recopiée à l'identique ; (9) la sortie du contrôle de fin de lot ; push puis fetch, local = `origin/main`.
- **Règle d'arrêt** : un écart à la reprise ⇒ arrêt (aucun) ; **toute autre migration, ou un contrat d'API neuf** ⇒ arrêt, rapport (R-3) ; **poste sur batterie ⇒ aucune commande du lot**.
- **Écrit pour ne pas se lire comme tenu** : cette table dit ce que le lot **prévoit** de toucher. Elle ne dit pas qu'une garde mord ni qu'une mesure a eu lieu : chacun se **mesure** et se rapporte avec ses chiffres.

## B. Les fichiers de CE lot — chemins COMPLETS

**Le code du serveur — (A) la déconnexion du compte, (B) la rotation et la migration** :

```
apps/api/prisma/migrations/20261205100000_staff_session_pin_secret_rotated/migration.sql
apps/api/prisma/schema.prisma
packages/types/src/staff.ts
apps/api/src/staff/staff-store.types.ts
apps/api/src/staff/staff-store.prisma.ts
apps/api/src/staff/staff-pin-rotation.ts
apps/api/prisma/rotate-staff-pins.ts
apps/api/src/config/env.ts
apps/api/src/auth/account-logout.ts
apps/api/src/auth/auth.controller.ts
apps/api/src/auth/auth.module.ts
```

**Le code du Pro — (C) la boîte du menu, (D) le mot de passe temporaire** :

```
apps/pro/src/shell/pro-header.tsx
apps/pro/src/staff/staff-members-section.tsx
apps/pro/src/staff/staff-layer-state.ts
apps/pro/src/staff/staff-layer-context.tsx
packages/i18n/messages/fr.json
packages/i18n/messages/ar.json
```

**Les tests du lot** (écrits AVANT le code ; leurs rouges versés avant le premier commit de code) — NEUFS :

```
apps/api/src/auth/account-logout.spec.ts
apps/api/src/staff/staff-account-logout.spec.ts
apps/api/test/int/staff-account-logout.int-spec.ts
apps/pro/src/staff/staff-lock-secrets.test.tsx
apps/pro/src/staff/staff-layer-unnoted.test.ts
e2e/specs/r71-fin-de-session.e2e.ts
```

**Les tests EXISTANTS que le lot modifie**, chacun avec son motif (déclarés dès l'ouverture : ils affirment l'ancien comportement que la consigne change) :

```
apps/api/src/staff/staff-pin-rotation.spec.ts
apps/api/src/staff/staff-source-guards.spec.ts
apps/api/test/int/staff-pin-rotation.int-spec.ts
apps/api/test/int/staff-schema.int-spec.ts
apps/api/test/int/migration-non-empty.int-spec.ts
apps/pro/src/staff/staff-members-section.test.tsx
```

- `staff-pin-rotation.spec.ts` et `staff-pin-rotation.int-spec.ts` : ils affirment que la rotation ne touche **aucune session** (D357, C-3) ; (B) le change.
- `staff-source-guards.spec.ts` : sa garde « le module de rotation ne NOMME ni session ni appareil » (rang 59, R-2) devient « il ne nomme pas les appareils, et il ne termine les sessions que par la valeur neuve ».
- `staff-schema.int-spec.ts` : il confronte l'énumération `StaffSessionEndReason` de la base à ses CINQ valeurs ; (B) en ajoute une.
- `migration-non-empty.int-spec.ts` : son bloc `staff_layer` exige d'être la DERNIÈRE migration, son bloc L35-3 liste les migrations qui suivent D282 ; la migration du lot s'ajoute, et elle reçoit son propre bloc sur une base NON VIDE (D123).
- `staff-members-section.test.tsx` : son test V-1 affirme S-386 (« le MÊME responsable retrouve le temporaire qu'il n'a pas noté ») ; la consigne remplace S-386 par (D).

**Le harnais du lot** (D272) et les harnais EXISTANTS dont des ancres ou des titres sont périmés par ce lot (prédits à la lecture ; d'autres se déclareront par extension dès leur découverte) :

```
neutralisation/neutralize-r71.py
neutralisation/neutralize-r59.py
neutralisation/neutralize-r70.py
```

- `neutralize-r59.py` : ses cibles T-6, T-7 et T-10 ont pour ancres des lignes de `staff-pin-rotation.ts` que (B) réécrit (même défaut, même titre, ancre reportée) ; sa cible G-1 (« le module de rotation se met à NOMMER les sessions ») devient sans objet et se **réoriente par écrit** ; les titres des tests de la rotation qui changent sont reportés.
- `neutralize-r70.py` : le titre de V-1 change avec (D).

**Les pièces de preuve de ce lot** (`docs/preuves/D369/`, exemptées du compteur par D292) :

```
docs/preuves/D369/table-ouverture.md
docs/preuves/D369/consigne.md
docs/preuves/D369/regle-portes.md
docs/preuves/D369/lecture-adverse/lecture-adverse.md
docs/preuves/D369/modes-de-defaillance.md
docs/preuves/D369/audit-secrets-d369a.txt
docs/preuves/D369/tri-audit-d369a.txt
docs/preuves/D369/rotation-secret-pin-ko.md
docs/preuves/D369/scenarios-ko.md
docs/preuves/D369/arabe-a-relire.md
docs/preuves/D369/passe-d277.txt
docs/preuves/D369/controle-fin-de-lot.txt
```

- `rotation-secret-pin-ko.md` : la procédure de rotation pour Ko, mise à jour pour (B) — la procédure de D357 (`docs/preuves/D357/rotation-secret-pin-ko.md`) est une pièce d'avant et n'est PAS retouchée ; le commentaire d'`env.ts` et l'en-tête du script renvoient à la nouvelle.

**Les trois fichiers d'autorité** (écrits en dernier) :

```
ZWADJ_CONTINUITE.md
ZWADJ_BACKLOG.md
AGENTS.md
```

## C. Fichiers CONDITIONNELS — chacun avec sa condition (le rapport dit lesquels existent)

- **Tout autre test ou spec EXISTANT** que le code rendrait faux (par exemple `apps/api/test/int/logout.int-spec.ts`, `apps/api/test/int/staff-login.int-spec.ts`, `apps/pro/src/staff/staff-layer-state.test.ts`, `apps/pro/src/staff/staff-session-menu.test.tsx`, `apps/pro/src/test-support/staff-doubles.ts`, les e2e `r61` à `r64` et `r70`) : **condition** — la correction est déclarée (empreinte avant / après, motif) et le chemin complet ajouté par une extension AVANT son commit. Attendu : aucun au-delà de la liste B ; **les e2e existantes restent vertes sans modification** (R-6), sinon c'est dit avec la raison.
- **Un harnais EXISTANT désigné par `lancer-touchees.py`**, ou dont une ancre ou un titre est périmé par ce lot : **condition** — il est déclaré par son **chemin complet** dans une extension, **dès sa désignation ou sa découverte** (règle de Ko, rang 62, 1 b) et AVANT son commit, et rejoué EN ENTIER. **Prédiction** (la fonction de tri du lanceur appliquée à la liste des fichiers prévus, avant le code) : 18 campagnes sur 84 — `adm2`, `r33`, `r38`, `r39`, `r44`, `r56`, `r57`, `r58`, `r59`, `r61`, `r62`, `r63`, `r64`, `r65`, `r66`, `r67`, `r69`, `r70` — plus `r71`.
- **`docs/preuves/D369/rouges/`**, **`docs/preuves/D369/mesures/`** (dont le bras (a) de D361 rejoué, la mesure de P-PIN au verrou, la dérive du schéma), **`docs/preuves/D369/construction/`**, **`docs/preuves/D369/neutralisation/`**, **`docs/preuves/D369/portes/`**, **`docs/preuves/D369/outils/`**, les audits de secrets et leurs tris au-delà du premier, **`docs/preuves/D369/corrections-tests-apres-rouges.txt`** : **condition** — ils existent quand la mesure qui les produit a eu lieu ; les noms exacts se relèvent à l'écriture et la table est étendue AVANT leur commit. Journaux **masqués** : les jetons par `docs/preuves/D355/neutralisation/masquer-jetons.py`, le nom d'utilisateur par `docs/preuves/D360/masquage/masquer-utilisateur.py`, rejoués tels quels (via `docs/preuves/D361/outils/verser-pieces.py`). ⛔ **Aucun mot de passe temporaire ni aucun PIN n'entre dans une pièce** : le tri des audits le dit explicitement.
- **`docs/preuves/D369/intermittence/`** : **condition** — l'intermittence d'amorçage des tests d'intégration (D355) revient ; la trace complète de la première occurrence est versée.

## D. Ce que cette table NE déclare PAS

- **`apps/client/`, `packages/ui/`, `packages/api-client/`** ; **toute autre migration** ; **tout contrat d'API neuf** (R-3 : arrêt).
- **La base de développement de Ko** (aucune lecture, aucune écriture : Ko applique la migration lui-même), tout fichier `.env`.
- **R-7, hors lot** : la réactivation et le changement de rôle ; l'écran admin du recours ; la MFA et la relecture du rôle ADMIN ; le message « demande changée ailleurs » ; la liste des visites ; la phrase de « Ma salle » ; les couleurs de la légende ; `r62` (PIN = port) ; le nom d'utilisateur dans les sorties d'audit ; l'erreur du contrôle des mots de passe temporaires sur sa propre valeur d'essai (une ligne de backlog).
- **L'écran du PIN d'un membre (P-PIN) au verrou** : MESURÉ et rapporté, **non modifié** (R-4).

## Extensions de la table

(Aucune à l'ouverture. Chaque extension s'ajoute ici, en commit propre, AVANT les fichiers qu'elle couvre.)

**Extension 1** (05/12/2026) — commitée SEULE, avant les fichiers qu'elle couvre. (a) **Un test EXISTANT modifié** (§ C, première ligne : sa condition est tenue ici) : `apps/pro/src/staff/staff-layer-state.test.ts` — le test « ce n'est PAS un message : le refus ne laisse aucun texte d'erreur dans l'état » énumère les clés de l'état du portillon ; (D) en ajoute deux (`temporaryOnScreen`, `unnotedTemporary`, S-402), qui portent le NOM d'un membre, jamais un texte d'erreur ni un secret ; empreinte sha256 avant `c8d6077f7d1dec9303a61af30f625ae084144803a8fbf590dca83ec5648eae04`, après `2ab4cbfca9d84e833c414beb43083624b9c4efa1b8308599a289c9d105f71e79` (la modification appliquée à une copie, mesurée). (b) **Les pièces des rouges contre le code d'avant** (`84bc3bc`) : les deux scripts (jeu et lecture), les sept sorties MASQUÉES (une par famille), la sortie du lecteur, la lecture ; et **le bras (a) de D361 rejoué tel quel** (R-2), sa sortie masquée dans `mesures/`.

```
apps/pro/src/staff/staff-layer-state.test.ts
docs/preuves/D369/rouges/jouer-rouges.py
docs/preuves/D369/rouges/lire-rouges.py
docs/preuves/D369/rouges/avant-api.txt
docs/preuves/D369/rouges/avant-int.txt
docs/preuves/D369/rouges/avant-pro.txt
docs/preuves/D369/rouges/avant-existants-api.txt
docs/preuves/D369/rouges/avant-existants-pro.txt
docs/preuves/D369/rouges/avant-e2e.txt
docs/preuves/D369/rouges/avant-e2e-existant.txt
docs/preuves/D369/rouges/lecture-rouges.txt
docs/preuves/D369/rouges/lecture-des-rouges.md
docs/preuves/D369/mesures/me15-avant.txt
```

**Extension 2** (05/12/2026) — commitée SEULE, avant le fichier qu'elle couvre. **Le rejeu unique** de la famille « existants-pro » contre le code d'avant : à la première passe, un test NON modifié de `apps/pro/src/staff/staff-lock.test.tsx` a rougi (l'intermittence connue de ce fichier, règle des portes, § 2 — le code est celui de `84bc3bc`, inchangé) ; la règle donne UN rejeu, dit comme tel ; sa sortie masquée est versée à côté de la première, qui reste.

```
docs/preuves/D369/rouges/rejeu-existants-pro.txt
```

**Extension 3** (05/12/2026) — commitée SEULE, avant les fichiers qu'elle couvre. **Deux tests du lot corrigés APRÈS leurs rouges**, vus en jouant les familles contre le code neuf (avant tout commit de code) : `apps/api/test/int/migration-non-empty.int-spec.ts` (le semis du bloc L36-3c : deux sessions avaient le même identifiant) et `apps/api/test/int/staff-pin-rotation.int-spec.ts` (l'enveloppe : la ligne de journal exigée sans le nombre de sessions) — deux fichiers DÉJÀ déclarés (liste B) ; la note avec les empreintes avant et après et le motif, leur rejeu contre le code d'avant et sa lecture. Et **M-15 après le code** (règle des portes, § 3, 1) : le bras (a) de D361 rejoué tel quel sur l'arbre du code.

```
docs/preuves/D369/corrections-tests-apres-rouges.txt
docs/preuves/D369/rouges/corrige-int.txt
docs/preuves/D369/rouges/lecture-rouges-corrige.txt
docs/preuves/D369/mesures/me15-apres.txt
```

**Extension 4** (05/12/2026) — commitée SEULE, avant les fichiers qu'elle couvre. (a) **Un test EXISTANT que le code rend faux** (§ C, première ligne : sa condition est tenue ici), vu par la suite unitaire ENTIÈRE sur l'arbre du code avant son commit : `apps/api/src/common/staff-contract.spec.ts` — il énumère les raisons de fin du TYPE PARTAGÉ (cinq) ; la valeur neuve y entre (liste et titre) ; empreinte sha256 avant `8cad17b5f5d8cc84fe68178716ff7ac08a6e483279434a800785238bd9e1a500`, après `d5085a2555e25a14de5f1a7fdaf5c35fad6c2621e4f5c25c47c1baa1e066fb87` ; la table ne le nommait pas (relevé incomplet, dit dans la note). (b) Sa note, son rejeu contre le code d'avant et sa lecture. (c) **Une intermittence observée une fois** dans la même passe (`apps/pro/src/admin/session-switch.test.tsx`, fichier non touché) : son bloc d'échec, versé.

```
apps/api/src/common/staff-contract.spec.ts
docs/preuves/D369/corrections-tests-apres-rouges-2.txt
docs/preuves/D369/rouges/corrige2-api.txt
docs/preuves/D369/rouges/lecture-rouges-corrige2.txt
docs/preuves/D369/mesures/session-switch-une-fois.txt
```

**Extension 5** (05/12/2026) — commitée SEULE, avant les fichiers qu'elle couvre. (a) **Un test du lot corrigé APRÈS son rouge**, vu à la découverte du harnais, après le commit du code : D-7 de `apps/pro/src/staff/staff-lock-secrets.test.tsx` (déjà déclaré, liste B) lisait l'absence de la phrase pendant que l'écran du secret la masque — mesure confondue ; la note avec les empreintes avant et après et le motif, son rejeu contre le code d'avant et sa lecture. (b) **La construction du harnais `neutralisation/neutralize-r71.py`** (déclaré, liste B) : l'assembleur, l'en-tête, les cibles avant et après les titres, l'outil qui pose les titres, les deux découvertes masquées, et le pilote des campagnes.

```
docs/preuves/D369/corrections-tests-apres-rouges-3.txt
docs/preuves/D369/rouges/corrige3-pro.txt
docs/preuves/D369/rouges/lecture-rouges-corrige3.txt
docs/preuves/D369/neutralisation/construction/assembler-r71.py
docs/preuves/D369/neutralisation/construction/r71-entete.py
docs/preuves/D369/neutralisation/construction/r71-cibles.avant-titres.py
docs/preuves/D369/neutralisation/construction/r71-cibles.py
docs/preuves/D369/neutralisation/construction/titres-r71.py
docs/preuves/D369/neutralisation/construction/decouverte-1.txt
docs/preuves/D369/neutralisation/construction/decouverte-2.txt
docs/preuves/D369/neutralisation/construction/jouer-campagnes-r71.sh
```

**Extension 6** (05/12/2026) — commitée SEULE, avant les fichiers qu'elle couvre. (a) **Les campagnes DÉSIGNÉES** par `docs/preuves/D355/neutralisation/lancer-touchees.py 84bc3bc8579cac119c4b4b6374eeefd85d3d5e9c … --liste`, jouée sur le commit du harnais `7905ba0` : **19 sur 85, exactement la prédiction** (§ C) — déclarées ici par leur chemin complet dès leur désignation (règle de Ko, rang 62, 1 b) ; `neutralize-r59.py`, `neutralize-r70.py` et `neutralize-r71.py` le sont déjà (liste B). (b) **`neutralize-r59.py` reçoit le report** que le lot rend nécessaire, vu par `neutralisation/verifier-mutations.py` (3 mutations NON POSÉES sur 34 : T-6, T-7, T-10) et par la confrontation de ses titres aux tests (G-1 et T-9 périmés) : ancres reportées sur le code neuf, même défaut ; le titre de T-9 relevé ; **G-1 réorientée** (le module de rotation nomme désormais les sessions à bon droit : la faute possible devient « il nomme les APPAREILS »). (c) Les pièces : la désignation, les sorties du vérificateur pour les 19 harnais, le module du report.

```
neutralisation/neutralize-adm2.py
neutralisation/neutralize-r33.py
neutralisation/neutralize-r38.py
neutralisation/neutralize-r39.py
neutralisation/neutralize-r44.py
neutralisation/neutralize-r56.py
neutralisation/neutralize-r57.py
neutralisation/neutralize-r58.py
neutralisation/neutralize-r61.py
neutralisation/neutralize-r62.py
neutralisation/neutralize-r63.py
neutralisation/neutralize-r64.py
neutralisation/neutralize-r65.py
neutralisation/neutralize-r66.py
neutralisation/neutralize-r67.py
neutralisation/neutralize-r69.py
docs/preuves/D369/neutralisation/designation.txt
docs/preuves/D369/neutralisation/verifier-mutations-avant-report.txt
docs/preuves/D369/neutralisation/verifier-mutations-apres-report.txt
docs/preuves/D369/neutralisation/construction/reporter-r59.py
```

**Extension 7** (05/12/2026) — commitée SEULE, avant les fichiers qu'elle couvre. **Les mesures sans verdict de porte** (règle des portes, § 3), jouées sur l'arbre du code : la sonde P-PIN (R-4) telle qu'elle a tourné et sa sortie — et, parce qu'un DÉFAUT D'INSTRUMENT a été trouvé à son premier jeu (D298 : réparé, rejoué entièrement, écrit avec la sortie qui l'a montré), la sonde du premier jeu et sa sortie ; la sonde de la dérive du schéma (base jetable créée VIDE) et sa sortie ; la lecture des trois mesures (M-15, P-PIN, dérive).

```
docs/preuves/D369/mesures/sonde-ppin.test.tsx
docs/preuves/D369/mesures/sonde-ppin.txt
docs/preuves/D369/mesures/sonde-ppin-premier-jeu.test.tsx
docs/preuves/D369/mesures/sonde-ppin-premier-jeu.txt
docs/preuves/D369/mesures/sonde-derive.py
docs/preuves/D369/mesures/derive-schema.txt
docs/preuves/D369/mesures/lecture-mesures.md
```


**Extension 8** (05/12/2026) — commitée SEULE, avant les fichiers qu'elle couvre. (a) **Les pièces de la série des 19 campagnes** jouées sur `4a95d71` (de 16:34 à 20:22, sur secteur) : l'index, les 19 sorties, les empreintes des 85 harnais avant et après (identiques), la désignation relue, et les 77 journaux de `r71` — toutes MASQUÉES. (b) **`neutralize-r61.py` reçoit un report** : le code du lot a DOUBLÉ l'ancre `staff.phase === "active"` de H-1 et H-2 (`pro-header.tsx`, la ligne `sessionActive`) ; le harnais a refusé de jouer (« ancre ×2 », code 2, 0 s) ; ⚠ `verifier-mutations.py` ne l'avait pas signalé. L'ancre est étendue au seul site du menu, même défaut, même titre ; le module du report, la vérification de `r61` après lui, et sa REPRISE (jouée seule, en entier) : son index, sa sortie, les empreintes des harnais avant et après la reprise.

```
docs/preuves/D369/neutralisation/_index.txt
docs/preuves/D369/neutralisation/empreintes-harnais-avant.txt
docs/preuves/D369/neutralisation/empreintes-harnais-apres.txt
docs/preuves/D369/neutralisation/designation-relue.txt
docs/preuves/D369/neutralisation/adm2-e2e.txt
docs/preuves/D369/neutralisation/r33-int.txt
docs/preuves/D369/neutralisation/r38.txt
docs/preuves/D369/neutralisation/r39-int.txt
docs/preuves/D369/neutralisation/r44-int.txt
docs/preuves/D369/neutralisation/r56-int.txt
docs/preuves/D369/neutralisation/r57-int.txt
docs/preuves/D369/neutralisation/r58-int.txt
docs/preuves/D369/neutralisation/r59-int.txt
docs/preuves/D369/neutralisation/r61-e2e.txt
docs/preuves/D369/neutralisation/r62-e2e.txt
docs/preuves/D369/neutralisation/r63-e2e.txt
docs/preuves/D369/neutralisation/r64-e2e.txt
docs/preuves/D369/neutralisation/r65-e2e.txt
docs/preuves/D369/neutralisation/r66-e2e.txt
docs/preuves/D369/neutralisation/r67-e2e.txt
docs/preuves/D369/neutralisation/r69-e2e.txt
docs/preuves/D369/neutralisation/r70-e2e.txt
docs/preuves/D369/neutralisation/r71-e2e.txt
docs/preuves/D369/neutralisation/r71-journaux/A-1-int-logout.txt
docs/preuves/D369/neutralisation/r71-journaux/A-10-int-logout.txt
docs/preuves/D369/neutralisation/r71-journaux/A-10-magasin.txt
docs/preuves/D369/neutralisation/r71-journaux/A-11-int-logout.txt
docs/preuves/D369/neutralisation/r71-journaux/A-11-magasin.txt
docs/preuves/D369/neutralisation/r71-journaux/A-12-int-logout.txt
docs/preuves/D369/neutralisation/r71-journaux/A-12-magasin.txt
docs/preuves/D369/neutralisation/r71-journaux/A-13-int-logout.txt
docs/preuves/D369/neutralisation/r71-journaux/A-13-magasin.txt
docs/preuves/D369/neutralisation/r71-journaux/A-14-int-logout.txt
docs/preuves/D369/neutralisation/r71-journaux/A-15-magasin.txt
docs/preuves/D369/neutralisation/r71-journaux/A-2-int-logout.txt
docs/preuves/D369/neutralisation/r71-journaux/A-3-int-logout.txt
docs/preuves/D369/neutralisation/r71-journaux/A-4-int-logout.txt
docs/preuves/D369/neutralisation/r71-journaux/A-5-logout-pur.txt
docs/preuves/D369/neutralisation/r71-journaux/A-6-logout-pur.txt
docs/preuves/D369/neutralisation/r71-journaux/A-7-int-logout.txt
docs/preuves/D369/neutralisation/r71-journaux/A-7-logout-pur.txt
docs/preuves/D369/neutralisation/r71-journaux/A-8-int-logout.txt
docs/preuves/D369/neutralisation/r71-journaux/A-8-logout-pur.txt
docs/preuves/D369/neutralisation/r71-journaux/A-9-int-logout.txt
docs/preuves/D369/neutralisation/r71-journaux/A-9-magasin.txt
docs/preuves/D369/neutralisation/r71-journaux/B-1-int-rotation.txt
docs/preuves/D369/neutralisation/r71-journaux/B-1-rotation.txt
docs/preuves/D369/neutralisation/r71-journaux/B-10-int-migration.txt
docs/preuves/D369/neutralisation/r71-journaux/B-10-int-schema.txt
docs/preuves/D369/neutralisation/r71-journaux/B-11-int-rotation.txt
docs/preuves/D369/neutralisation/r71-journaux/B-12-sources.txt
docs/preuves/D369/neutralisation/r71-journaux/B-2-int-rotation.txt
docs/preuves/D369/neutralisation/r71-journaux/B-2-rotation.txt
docs/preuves/D369/neutralisation/r71-journaux/B-2-sources.txt
docs/preuves/D369/neutralisation/r71-journaux/B-3-int-rotation.txt
docs/preuves/D369/neutralisation/r71-journaux/B-3-rotation.txt
docs/preuves/D369/neutralisation/r71-journaux/B-4-int-rotation.txt
docs/preuves/D369/neutralisation/r71-journaux/B-4-rotation.txt
docs/preuves/D369/neutralisation/r71-journaux/B-5-int-rotation.txt
docs/preuves/D369/neutralisation/r71-journaux/B-5-rotation.txt
docs/preuves/D369/neutralisation/r71-journaux/B-6-int-rotation.txt
docs/preuves/D369/neutralisation/r71-journaux/B-6-rotation.txt
docs/preuves/D369/neutralisation/r71-journaux/B-7-int-rotation.txt
docs/preuves/D369/neutralisation/r71-journaux/B-7-rotation.txt
docs/preuves/D369/neutralisation/r71-journaux/B-8-int-rotation.txt
docs/preuves/D369/neutralisation/r71-journaux/B-8-rotation.txt
docs/preuves/D369/neutralisation/r71-journaux/B-9-int-schema.txt
docs/preuves/D369/neutralisation/r71-journaux/B-9-rotation.txt
docs/preuves/D369/neutralisation/r71-journaux/C-1-verrou.txt
docs/preuves/D369/neutralisation/r71-journaux/C-2-verrou.txt
docs/preuves/D369/neutralisation/r71-journaux/D-1-verrou.txt
docs/preuves/D369/neutralisation/r71-journaux/D-10-unnoted.txt
docs/preuves/D369/neutralisation/r71-journaux/D-11-verrou.txt
docs/preuves/D369/neutralisation/r71-journaux/D-12-verrou.txt
docs/preuves/D369/neutralisation/r71-journaux/D-2-verrou.txt
docs/preuves/D369/neutralisation/r71-journaux/D-3-verrou.txt
docs/preuves/D369/neutralisation/r71-journaux/D-4-verrou.txt
docs/preuves/D369/neutralisation/r71-journaux/D-5-verrou.txt
docs/preuves/D369/neutralisation/r71-journaux/D-6-verrou.txt
docs/preuves/D369/neutralisation/r71-journaux/D-7-unnoted.txt
docs/preuves/D369/neutralisation/r71-journaux/D-7-verrou.txt
docs/preuves/D369/neutralisation/r71-journaux/D-8-unnoted.txt
docs/preuves/D369/neutralisation/r71-journaux/D-8-verrou.txt
docs/preuves/D369/neutralisation/r71-journaux/D-9-unnoted.txt
docs/preuves/D369/neutralisation/r71-journaux/D-9-verrou.txt
docs/preuves/D369/neutralisation/r71-journaux/X-1-e2e-r71.txt
docs/preuves/D369/neutralisation/r71-journaux/X-2-e2e-r71.txt
docs/preuves/D369/neutralisation/r71-journaux/X-3-e2e-r71.txt
docs/preuves/D369/neutralisation/r71-journaux/X-4-e2e-r71.txt
docs/preuves/D369/neutralisation/r71-journaux/prevol-e2e-r71.txt
docs/preuves/D369/neutralisation/r71-journaux/prevol-int-logout.txt
docs/preuves/D369/neutralisation/r71-journaux/prevol-int-migration.txt
docs/preuves/D369/neutralisation/r71-journaux/prevol-int-rotation.txt
docs/preuves/D369/neutralisation/r71-journaux/prevol-int-schema.txt
docs/preuves/D369/neutralisation/r71-journaux/prevol-logout-pur.txt
docs/preuves/D369/neutralisation/r71-journaux/prevol-magasin.txt
docs/preuves/D369/neutralisation/r71-journaux/prevol-rotation.txt
docs/preuves/D369/neutralisation/r71-journaux/prevol-sources.txt
docs/preuves/D369/neutralisation/r71-journaux/prevol-unnoted.txt
docs/preuves/D369/neutralisation/r71-journaux/prevol-verrou.txt
docs/preuves/D369/neutralisation/construction/reporter-r61.py
docs/preuves/D369/neutralisation/verifier-mutations-r61-apres-report.txt
docs/preuves/D369/neutralisation/reprise-r61/_index.txt
docs/preuves/D369/neutralisation/reprise-r61/r61-e2e.txt
docs/preuves/D369/neutralisation/reprise-r61/empreintes-harnais-avant.txt
docs/preuves/D369/neutralisation/reprise-r61/empreintes-harnais-apres.txt
```


**Extension 9** (05/12/2026) — commitée SEULE, avant les fichiers qu'elle couvre. (a) **Un second report dans `neutralize-r61.py`** : à la reprise de `r61`, **98 sur 99, H-4 MUETTE** par sa seule mesure du navigateur — depuis (A), `/auth/logout` termine lui-même la session du membre par `LOGOUT`, et sauter K-16 ne change plus rien que E-1 voie : la mutation y est ÉQUIVALENTE ; la mesure est RETIRÉE par écrit (D325), la mesure unitaire de H-4 reste et mord. C'est la mesure de R-5 (« K-16 d'abord », redondant pour la sécurité, gardé). Le module du report et la SECONDE reprise de `r61`, jouée seule, en entier. (b) **La clôture** : le pilote des portes (copie de celui de D368), les pièces des six portes et de la seconde passe e2e, l'audit de secrets « b » et son tri, le contrôle « aucun mot de passe temporaire » (copie de l'outil de D368) et sa sortie, le contrôle « 0 valeur réelle » (D299) et sa sortie, les scripts de la passe D277 et du contrôle de fin de lot.

```
docs/preuves/D369/neutralisation/construction/reporter-r61-h4.py
docs/preuves/D369/neutralisation/reprise-r61-2/_index.txt
docs/preuves/D369/neutralisation/reprise-r61-2/r61-e2e.txt
docs/preuves/D369/neutralisation/reprise-r61-2/empreintes-harnais-avant.txt
docs/preuves/D369/neutralisation/reprise-r61-2/empreintes-harnais-apres.txt
docs/preuves/D369/neutralisation/construction/jouer-portes-r71.sh
docs/preuves/D369/portes/_index.txt
docs/preuves/D369/portes/typecheck.txt
docs/preuves/D369/portes/lint.txt
docs/preuves/D369/portes/test.txt
docs/preuves/D369/portes/build.txt
docs/preuves/D369/portes/test-int.txt
docs/preuves/D369/portes/test-e2e.txt
docs/preuves/D369/portes/etat-machine-pendant.txt
docs/preuves/D369/portes/FIN.txt
docs/preuves/D369/portes/_index-seconde.txt
docs/preuves/D369/portes/etat-machine-seconde.txt
docs/preuves/D369/portes/test-e2e-seconde.txt
docs/preuves/D369/audit-secrets-d369b.txt
docs/preuves/D369/tri-audit-d369b.txt
docs/preuves/D369/outils/chercher-temporaires.py
docs/preuves/D369/outils/chercher-temporaires.txt
docs/preuves/D369/outils/aucune-valeur-reelle.txt
docs/preuves/D369/outils/passe-d277.py
docs/preuves/D369/outils/controle-fin-de-lot.py
```


**Extension 10** (05/12/2026) — commitée SEULE, avant les fichiers qu'elle couvre. (a) **Trois PIN tirés par l'API de test sur la base jetable `zwadj_test` sont dans une pièce déjà commitée** : `docs/preuves/D369/neutralisation/r58-int.txt` (commit `7fbbf68`, NON poussé), imprimés par la mesure `[int-emission]` de `neutralize-r58.py` sous mutation (« … expected '<PIN>' to be null ») — MESURÉ au tri de l'audit « b », contre la règle de cette table (« Aucun mot de passe temporaire ni aucun PIN n'entre dans une pièce ») ; `verser-pieces.py` (D361) masque les jetons et le nom d'utilisateur, pas les PIN. ⚠ Écart de plus, du même commit : la règle des portes plaçait l'audit « b » AVANT le commit des pièces des campagnes, et `7fbbf68` (20:58:45) l'a précédé (21:26:03). La pièce est **remplacée par sa version masquée** (précédent : D348, S-171) par un outil archivé, `masquer-pin-serveur.py` : une ligne d'en-tête dit ce qui a été masqué, par quoi, et l'empreinte d'avant. Son premier jeu a montré un défaut d'INSTRUMENT (il comptait comme un marqueur la description du format dans son propre en-tête, et il écrivait avant de vérifier) : la pièce a été remise octet pour octet depuis le commit, l'outil réparé et l'étape rejouée en entier (D298) ; la sortie du premier jeu est versée. ⚠ **L'historique de `7fbbf68` garde les trois valeurs** : le réécrire laisserait les pièces des portes citer un commit absent du dépôt (elles nomment `7fbbf68`, l'arbre où les six portes ont tourné), et le dépôt corrige à vue plutôt qu'il n'efface (D276). (b) **Le relevé des PIN dans les pièces**, `pin-dans-pieces.py` — les formes qui impriment un PIN, chaque valeur confrontée aux constantes et aux littéraux publics du dépôt, la même forme cherchée dans les pièces des autres lots — et sa sortie.

```
docs/preuves/D369/neutralisation/r58-int.txt
docs/preuves/D369/outils/masquer-pin-serveur.py
docs/preuves/D369/outils/masquer-pin-serveur.txt
docs/preuves/D369/outils/masquer-pin-serveur-premier-jeu.txt
docs/preuves/D369/outils/pin-dans-pieces.py
docs/preuves/D369/outils/pin-dans-pieces.txt
```


**Extension 11** (05/12/2026) — commitée SEULE, avant le fichier qu'elle couvre. La passe D277 « après » est lue par un **classement de session** — pour chaque occurrence imprimée par `passe-d277.py` : la ligne porte-t-elle « D369 » (annotée par ce lot, ou texte neuf), sa section « ## », et si elle est inchangée depuis le départ du lot (`84bc3bc`) ; `docs/preuves/D369/passe-d277.txt` en cite la sortie, l'outil est donc archivé comme pièce (D291).

```
docs/preuves/D369/outils/classer-d277.py
```
