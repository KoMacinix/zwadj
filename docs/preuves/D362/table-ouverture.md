# D362 — rang 64 — table d'ouverture

Lot : **L36-4d, les capacités à l'écran — ce qu'un employé voit (quatrième des cinq lots d'écrans du cadrage de D358, § P10 et § 6).** Dans `apps/pro` seulement (et les deux catalogues) : UNE table « entrée ou action → capacité, mode » côté Pro, lue par `peut()` de `@zwadj/types` ; un employé ne VOIT PAS les entrées et les actions qu'il ne peut pas utiliser (Q2 (a)) ; l'adresse tapée d'un écran qui lui est fermé montre un refus sans monter la page ; un 403 de capacité se lit comme un REFUS, jamais comme une panne ni comme une action faite (R-4) ; le relevé des actions d'écriture par écran (R-1), versé AVANT tout code. **Aucune ligne d'`apps/api`, de `packages/types`, de `packages/api-client` ni de `packages/ui`, aucune migration, aucun contrat d'API neuf** (consigne, R-6 : la table du serveur est l'autorité, on la LIT). Lot de **CODE** : il compte (D283), compteur POUR MÉMOIRE **QUARANTE-DEUX → QUARANTE-TROIS**. Méthode **NORMALE**, forme C.

## A. Le départ

- **SHA de départ** : `1f55363141a641daa9ee4bda08974c008d2492e1` (clôture de D361). `HEAD` = `origin/main` après `git fetch` (les deux sur ce SHA), arbre propre (`git status --porcelain` : 0 ligne), aucun stash (0), branche `main`.
- **Numéro** : D362, pris en lisant le registre de `ZWADJ_CONTINUITE.md` (316 lignes `| Dnnn |`, dernier : D361). Compte sur le texte APLATI des quatre fichiers d'autorité (`ZWADJ_CONTINUITE.md`, `ZWADJ_BACKLOG.md`, `AGENTS.md`, `CLAUDE.md`), calibré sur le cas connu : `D361` rend `[204, 18, 13, 0]` (donc le motif voit) ; `D362` rend `[0, 0, 0, 0]` ; `S-338` rend `[9, 0, 1, 0]` ; `S-339` rend `[0, 0, 0, 0]` ; `r64` rend `[0, 0, 0, 0]` ; caractères aplatis examinés : 5 170 056. **S-339** est le premier numéro de décision de la session (la suite de S-338, D361).
- **Reprise (consigne, § 0), relevée avant toute écriture** : rang 63 CLOS (D361) ; compteur POUR MÉMOIRE QUARANTE-DEUX ; « RANG 64 : EN ATTENTE DE CADRAGE DU RELECTEUR » (candidat : L36-4d) ; `origin/main` = `1f55363` ; arbre propre, sans stash, sur `main` : **aucun écart**. Lus : `CLAUDE.md` et `AGENTS.md` (importés), l'état de clôture du rang 63, la section D361, l'ordre des rangs du rang 63, DR5 et DR8, la section D354 et la table des capacités (`packages/types/src/staff-capabilities.ts`), `docs/preuves/D358/cadrage.md` **en entier** (§ 6 : L36-4d ; P10 ; ME-5, ME-6 ; § 8 : Q2 ; § 9 : scénario d ; § 9-4), le garde global et ses décorateurs côté serveur, la liste des déclarations de capacité des contrôleurs, le code de l'app Pro (routes, garde d'entrée, navigation, en-tête, panneau, portée de salle, chaque écran et chaque section qui appelle un client d'API, le portillon du personnel), les doubles et le montage de test, les specs e2e `r49` et `r63`.
- **Poste à l'ouverture** (30/11/2026, 21 h 15) : **sur secteur** (`BatteryStatus` = 2, charge 93), RAM libre 5 125 Mo, `chrome` 0, `headless_shell` 0, Docker 29.9.3 lancé (`zwadj-db` « Up 46 hours »), ports 3001, 3100, 3101, 5173, 5273 et 5274 libres, Node v22.23.5, pnpm 10.34.4, Python 3.15.2. **Le NOM `STAFF_PIN_HMAC_SECRET` figure 1 fois dans `apps/api/.env`** (compte seul, aucune valeur lue).
- **Ce que la consigne décide** (texte complet dans `consigne.md`) : **1 a** — rang 64 = L36-4d ; **1 b** — S-333 à S-338 ratifiées par adoption ; **1 c** — une session PEUT tenir le poste éveillé aux conditions de S-338 (réponse de Ko) ; **R-1** le relevé des actions d'écriture, avant tout code, une capacité introuvable ⇒ arrêt de ce point ; **R-2** UNE table côté Pro et une garde de source qui la confronte au serveur ; **R-3** Q2 (a), un Manager voit tout, la couche éteinte ne change rien ; **R-4** un 403 se lit comme un refus ; **R-5** preuve dans un navigateur avec un employé créé par l'API (K-20), rouges d'abord ; **R-6** aucune ligne d'`apps/api`, de `packages/types`, de `packages/api-client`, de `packages/ui` ; **R-7** FR et AR, clés arabes listées ; **R-8** hors lot : e, L36-3c, le mode lecture de l'assistant, la montée de Node.
- **Base de développement de Ko** : aucune lecture, aucune écriture. `test:int` travaille sur `zwadj_test` et l'e2e sur `zwadj_e2e`, jetables. **Aucun `.env` n'est lu ni modifié** (le nom du secret est COMPTÉ, sans valeur).
- **Ordre des commits de ce lot** (D328, D334 ; consigne, § 3) : (1) **ce fichier, SEUL** ; (2) la consigne en pièce, le **relevé des écritures** (R-1), la règle des portes (commitée AVANT toute passe), la sortie de la lecture adverse, les scénarios de Ko (forme C, avant le code), le premier audit de secrets et son tri — **avant tout `.md` d'autorité et avant tout code** ; (3) **les tests du lot et les pièces de leurs rouges** (empreinte sha256 de chaque fichier de test joué) — **AVANT le premier commit de code** ; (4) le code ; (5) le harnais `neutralize-r64.py` ; (6) les extensions, chacune en commit propre AVANT les fichiers qu'elle couvre ; (7) les pièces des campagnes et des portes ; (8) les trois fichiers d'autorité, **les arbitrages de Ko en première écriture**, la table recopiée à l'identique ; (9) la sortie du contrôle de fin de lot ; push puis fetch, local = `origin/main`.
- **Règle d'arrêt** : un écart à la reprise ⇒ arrêt (aucun) ; **une action d'écriture sans capacité serveur ⇒ arrêt de ce point** (R-1) ; **un besoin de changer la table du serveur, ou une ligne d'`apps/api` ⇒ arrêt** (R-6) ; une migration devenue nécessaire ⇒ arrêt (DR8) ; **poste sur batterie ⇒ aucune porte, aucune campagne** (R-9 de D340).
- **Écrit pour ne pas se lire comme tenu** : cette table dit ce que le lot **prévoit** de toucher. Elle ne dit pas qu'une garde mord, qu'un employé ne rencontre aucun 403, ni qu'un Manager voit l'application d'hier : chacun se **mesure** (rouge d'abord, neutralisation ensuite) et se rapporte avec ses chiffres.

## B. Les fichiers de CE lot — chemins COMPLETS

**La table, son crochet et l'écran de refus** (fichiers **neufs**) :

```
apps/pro/src/staff/staff-access.ts
apps/pro/src/staff/staff-access-view.tsx
```

**Les fichiers EXISTANTS que ce lot modifie** — le portillon (le rôle retenu sous le verrou, la reconnaissance d'un refus de capacité), les routes, la navigation, le menu, le panneau, la portée de salle, la liste des salles, les écrans et sections qui écrivent ou qui lisent une panne, les deux catalogues :

```
apps/pro/src/staff/staff-layer-state.ts
apps/pro/src/staff/staff-layer-context.tsx
apps/pro/src/staff/staff-errors.ts
apps/pro/src/App.tsx
apps/pro/src/shell/pro-nav.tsx
apps/pro/src/shell/pro-header.tsx
apps/pro/src/shell/venue-scope.tsx
apps/pro/src/shell/pro-venues-context.tsx
apps/pro/src/dashboard/dashboard-aside.tsx
apps/pro/src/dashboard/walkin-journey.tsx
apps/pro/src/venues/venue-list-page.tsx
apps/pro/src/venues/edit-venue-page.tsx
apps/pro/src/venues/slots-section.tsx
apps/pro/src/venues/booking-requests-section.tsx
apps/pro/src/venues/visits-section.tsx
apps/pro/src/venues/photos-section.tsx
apps/pro/src/venues/venue-calendar.tsx
apps/pro/src/venues/publication-review.tsx
apps/pro/src/account/account-settings-page.tsx
packages/i18n/messages/fr.json
packages/i18n/messages/ar.json
```

**Les tests du lot** (écrits AVANT le code ; leurs rouges versés avant le premier commit de code) — la table et ses décisions ; la garde de source contre le serveur ; ce qu'un employé, un Manager et la couche éteinte voient ; les actions masquées quand la table les refuse ; le refus lu comme un refus, site par site ; le rôle retenu sous le verrou (fichier existant) ; le montage commun :

```
apps/pro/src/staff/staff-access.test.ts
apps/pro/src/staff/staff-access-source-guard.test.ts
apps/pro/src/staff/staff-capabilities-screens.test.tsx
apps/pro/src/staff/staff-capabilities-actions.test.tsx
apps/pro/src/staff/staff-capability-refusal.test.tsx
apps/pro/src/staff/staff-layer-state.test.ts
apps/pro/src/test-support/staff-capability-harness.tsx
```

**L'e2e** (R-5, scénario d) et le harnais de neutralisation (D272), **neufs** :

```
e2e/specs/r64-employe-capacites.e2e.ts
neutralisation/neutralize-r64.py
```

**Les pièces de preuve de ce lot** (`docs/preuves/D362/`, exemptées du compteur par D292) :

```
docs/preuves/D362/table-ouverture.md
docs/preuves/D362/consigne.md
docs/preuves/D362/releve-ecritures.md
docs/preuves/D362/regle-portes.md
docs/preuves/D362/lecture-adverse/lecture-adverse.md
docs/preuves/D362/scenarios-ko.md
docs/preuves/D362/audit-secrets-d362a.txt
docs/preuves/D362/tri-audit-d362a.txt
docs/preuves/D362/arabe-a-relire.md
docs/preuves/D362/passe-d277.txt
docs/preuves/D362/controle-fin-de-lot.txt
```

**Les trois fichiers d'autorité** (écrits en dernier) :

```
ZWADJ_CONTINUITE.md
ZWADJ_BACKLOG.md
AGENTS.md
```

## C. Fichiers CONDITIONNELS — chacun avec sa condition (le rapport dit lesquels existent)

- **Un harnais EXISTANT désigné par `lancer-touchees.py`** : **condition** — une de ses ancres est périmée par le code du lot ; il est alors déclaré par son **chemin complet** dans une extension, **dès sa désignation** (règle de Ko, rang 62, 1 b) et AVANT son commit, avec l'ancre avant / après, et rejoué EN ENTIER. Estimation écrite AVANT le code : **26 campagnes sur 77** lisent un des fichiers du § B (relevé par `fichiers_lus()` de `neutralisation/lancer-campagnes.py`) ; la liste exacte se relèvera sur l'arbre du lot.
- **Un test EXISTANT** que le code rendrait faux : **condition** — la correction est déclarée (empreinte avant / après, motif) et son chemin complet ajouté par une extension AVANT son commit.
- **`docs/preuves/D362/rouges/`**, **`docs/preuves/D362/outils/`**, **`docs/preuves/D362/construction/`**, **`docs/preuves/D362/neutralisation/`**, **`docs/preuves/D362/portes/`**, les audits de secrets et leurs tris au-delà du premier, **`docs/preuves/D362/corrections-tests-apres-rouges.txt`** : **condition** — ils existent quand la mesure qui les produit a eu lieu ; les noms exacts se relèvent à l'écriture et la table est étendue AVANT leur commit. Journaux **masqués** : les jetons par `docs/preuves/D355/neutralisation/masquer-jetons.py`, le nom d'utilisateur par `docs/preuves/D360/masquage/masquer-utilisateur.py`, rejoués tels quels.
- **`docs/preuves/D362/intermittence/`** : **condition** — l'intermittence d'amorçage des tests d'intégration (D355) revient ; la trace complète de la première occurrence est versée.

## D. Ce que cette table NE déclare PAS

- **`apps/api/`, `packages/types/`, `packages/api-client/`, `packages/ui/`, toute migration** : interdits (R-6). La garde de source LIT les contrôleurs d'`apps/api` et les sources d'`api-client` ; elle n'en modifie aucune ligne.
- **La création et la gestion des membres** (lot e), **la fermeture des sessions** (L36-3c, dont ME-15), **un mode lecture de l'assistant de salle**, **le déplacement des blocages de dates hors de « Ma salle »**, la montée de Node (R-8).
- **La base de développement de Ko**, tout fichier `.env`.

## Extensions de la table

**Extension 1** (30/11/2026) — commitée SEULE, avant les fichiers qu'elle couvre. L'instrument du relevé des écritures (R-1) : il lit les contrôleurs d'`apps/api` et les sources d'`packages/api-client` (aucune ligne n'y change) et rend, pour chaque méthode de client que l'app Pro peut appeler, la route et la capacité que le serveur exige ; sa sortie brute est versée à côté.

```
docs/preuves/D362/outils/relever-routes.py
docs/preuves/D362/outils/sortie-relever-routes.txt
```

**Extension 2** (30/11/2026) — commitée SEULE, avant les fichiers qu'elle couvre. Les pièces des ROUGES (D334, item 5 : elles entrent, avec les tests joués, dans un commit antérieur au premier commit de code) et le deuxième audit de secrets avec son tri. Le versement des pièces masquées rejoue, tel quel, `docs/preuves/D361/outils/verser-pieces.py` (aucun fichier neuf pour cela).

```
docs/preuves/D362/rouges/jouer-rouges.py
docs/preuves/D362/rouges/lire-rouges.py
docs/preuves/D362/rouges/rouge-pro.txt
docs/preuves/D362/rouges/rouge-e2e.txt
docs/preuves/D362/rouges/lecture-rouges.txt
docs/preuves/D362/rouges/lecture-des-rouges.md
docs/preuves/D362/audit-secrets-d362b.txt
docs/preuves/D362/tri-audit-d362b.txt
```

**Extension 3** (30/11/2026) — commitée SEULE, avant les fichiers qu'elle couvre. La première passe de la suite entière de `@zwadj/pro` après l'entrée du code a montré deux tests à corriger APRÈS leurs rouges : un test EXISTANT que le code rendait faux (§ C : la clé `staff.ui.denied.short` est écrite hors de ses sources), et un test neuf du lot (déjà au § B) dont le motif prenait la déclaration d'un type pour une entrée. La déclaration (empreinte avant / après, motif) est versée à côté.

```
apps/pro/src/staff/staff-catalog.test.ts
docs/preuves/D362/corrections-tests-apres-rouges.txt
```

**Extension 4** (01/12/2026) — commitée SEULE, avant les fichiers qu'elle couvre. **(a) Les harnais DÉSIGNÉS**, dès leur désignation (règle de Ko, rang 62, 1 b) : `lancer-touchees.py 1f55363… --liste` (arbre `9572213`, `neutralize-r64.py` présent et non encore commité) rend **51 fichiers modifiés, 28 campagnes concernées sur 78, 0 campagne sans fichier détecté** — `neutralize-r64.py` (déjà au § B) et les vingt-sept ci-dessous. **Trois seulement sont MODIFIÉS** par ce lot, parce que le code a périmé une ancre (relevé : `verifier-mutations.py --tout`, 1 630 mutations posées, 3 non posées) : `neutralize-adm2.py` (cible R-3), `neutralize-r37.py` (cible P-4), `neutralize-r54.py` (cible L-4) ; l'ancre avant et après est dans `construction/maj-ancres.py` et dans le diff. Les vingt-quatre autres sont rejoués sans modification. **(b) Les pièces de construction** du code, du harnais et des reprises.

```
neutralisation/neutralize-adm2.py
neutralisation/neutralize-fc5.py
neutralisation/neutralize-fc6.py
neutralisation/neutralize-fp1.py
neutralisation/neutralize-fp2.py
neutralisation/neutralize-fp3.py
neutralisation/neutralize-journey.py
neutralisation/neutralize-pub1.py
neutralisation/neutralize-r26.py
neutralisation/neutralize-r29.py
neutralisation/neutralize-r30.py
neutralisation/neutralize-r32.py
neutralisation/neutralize-r33.py
neutralisation/neutralize-r37.py
neutralisation/neutralize-r38.py
neutralisation/neutralize-r39.py
neutralisation/neutralize-r41.py
neutralisation/neutralize-r42.py
neutralisation/neutralize-r43.py
neutralisation/neutralize-r47.py
neutralisation/neutralize-r49.py
neutralisation/neutralize-r54.py
neutralisation/neutralize-r58.py
neutralisation/neutralize-r61.py
neutralisation/neutralize-r62.py
neutralisation/neutralize-r63.py
neutralisation/neutralize-s9.py
docs/preuves/D362/construction/appliquer-code.py
docs/preuves/D362/construction/maj-ancres.py
docs/preuves/D362/construction/generer-arabe.py
docs/preuves/D362/construction/contre-mesure.py
docs/preuves/D362/construction/suite-pro-premiere-apres-code.txt
docs/preuves/D362/construction/reprises-sans-charge.py
docs/preuves/D362/construction/reprises-sans-charge.txt
docs/preuves/D362/neutralisation/construction/assembler-r64.py
docs/preuves/D362/neutralisation/construction/r64-entete.py
docs/preuves/D362/neutralisation/construction/r64-cibles-sans-titres.py
docs/preuves/D362/neutralisation/construction/r64-cibles.py
docs/preuves/D362/neutralisation/construction/corriger-cibles.py
docs/preuves/D362/neutralisation/construction/verif-pose.py
docs/preuves/D362/neutralisation/construction/remplir-titres.py
docs/preuves/D362/neutralisation/construction/decouverte-unit.txt
```

**Extension 5** (01/12/2026) — commitée SEULE, avant les fichiers qu'elle couvre. Les pièces des CAMPAGNES (celle du lot et les vingt-sept touchées, la première passe arrêtée au pré-vol, le rejeu de `r62`), de l'ENQUÊTE sur l'instabilité de `staff-lock.test.tsx`, des PORTES (les six et la seconde passe e2e), les scripts qui les ont produites, et le troisième audit de secrets avec son tri. Journaux MASQUÉS par `docs/preuves/D361/outils/verser-pieces.py`, rejoué tel quel ; les noms ont été relevés sur l'arbre (`git ls-files --others --exclude-standard`), pas écrits à la main. 149 fichiers ; `arabe-a-relire.md`, `passe-d277.txt` et `controle-fin-de-lot.txt` sont déjà au § B.

```
docs/preuves/D362/construction/charge.ps1
docs/preuves/D362/construction/enquete-charge.txt
docs/preuves/D362/construction/enquete-index.txt
docs/preuves/D362/construction/enquete-lecture.md
docs/preuves/D362/construction/enquete-lock.sh
docs/preuves/D362/construction/enquete-rouge-avant-charge-18.txt
docs/preuves/D362/construction/enquete-rouge-avant-charge-19.txt
docs/preuves/D362/construction/enquete-rouge-avant-charge-8.txt
docs/preuves/D362/construction/enquete-rouge-lot-charge-5.txt
docs/preuves/D362/neutralisation/campagne-r64.txt
docs/preuves/D362/neutralisation/construction/jouer-campagnes.sh
docs/preuves/D362/neutralisation/construction/passe-d277.py
docs/preuves/D362/neutralisation/construction/verser-tout.sh
docs/preuves/D362/neutralisation/empreintes-harnais-apres-campagnes.txt
docs/preuves/D362/neutralisation/empreintes-harnais-apres-rejeu-r62.txt
docs/preuves/D362/neutralisation/empreintes-harnais-avant-campagnes.txt
docs/preuves/D362/neutralisation/r64-journaux/C-1-catalogue.log
docs/preuves/D362/neutralisation/r64-journaux/C-2-catalogue.log
docs/preuves/D362/neutralisation/r64-journaux/F-1-refus.log
docs/preuves/D362/neutralisation/r64-journaux/F-10-refus.log
docs/preuves/D362/neutralisation/r64-journaux/F-11-refus.log
docs/preuves/D362/neutralisation/r64-journaux/F-12-refus.log
docs/preuves/D362/neutralisation/r64-journaux/F-13-refus.log
docs/preuves/D362/neutralisation/r64-journaux/F-14-refus.log
docs/preuves/D362/neutralisation/r64-journaux/F-15-refus.log
docs/preuves/D362/neutralisation/r64-journaux/F-16-refus.log
docs/preuves/D362/neutralisation/r64-journaux/F-17-refus.log
docs/preuves/D362/neutralisation/r64-journaux/F-18-refus.log
docs/preuves/D362/neutralisation/r64-journaux/F-19-refus.log
docs/preuves/D362/neutralisation/r64-journaux/F-2-refus.log
docs/preuves/D362/neutralisation/r64-journaux/F-20-refus.log
docs/preuves/D362/neutralisation/r64-journaux/F-21-refus.log
docs/preuves/D362/neutralisation/r64-journaux/F-22-refus.log
docs/preuves/D362/neutralisation/r64-journaux/F-23-refus.log
docs/preuves/D362/neutralisation/r64-journaux/F-3-refus.log
docs/preuves/D362/neutralisation/r64-journaux/F-4-refus.log
docs/preuves/D362/neutralisation/r64-journaux/F-5-refus.log
docs/preuves/D362/neutralisation/r64-journaux/F-6-refus.log
docs/preuves/D362/neutralisation/r64-journaux/F-7-refus.log
docs/preuves/D362/neutralisation/r64-journaux/F-8-refus.log
docs/preuves/D362/neutralisation/r64-journaux/F-9-refus.log
docs/preuves/D362/neutralisation/r64-journaux/G-1-gestes.log
docs/preuves/D362/neutralisation/r64-journaux/G-10-gestes.log
docs/preuves/D362/neutralisation/r64-journaux/G-2-gestes.log
docs/preuves/D362/neutralisation/r64-journaux/G-3-gestes.log
docs/preuves/D362/neutralisation/r64-journaux/G-4-gestes.log
docs/preuves/D362/neutralisation/r64-journaux/G-5-gestes.log
docs/preuves/D362/neutralisation/r64-journaux/G-6-gestes.log
docs/preuves/D362/neutralisation/r64-journaux/G-7-gestes.log
docs/preuves/D362/neutralisation/r64-journaux/G-8-gestes.log
docs/preuves/D362/neutralisation/r64-journaux/G-9-gestes.log
docs/preuves/D362/neutralisation/r64-journaux/L-1-ecrans.log
docs/preuves/D362/neutralisation/r64-journaux/L-1-etat.log
docs/preuves/D362/neutralisation/r64-journaux/L-2-etat.log
docs/preuves/D362/neutralisation/r64-journaux/L-3-ecrans.log
docs/preuves/D362/neutralisation/r64-journaux/N-1-ecrans.log
docs/preuves/D362/neutralisation/r64-journaux/N-2-ecrans.log
docs/preuves/D362/neutralisation/r64-journaux/N-3-ecrans.log
docs/preuves/D362/neutralisation/r64-journaux/N-4-ecrans.log
docs/preuves/D362/neutralisation/r64-journaux/N-5-ecrans.log
docs/preuves/D362/neutralisation/r64-journaux/N-6-ecrans.log
docs/preuves/D362/neutralisation/r64-journaux/N-7-ecrans.log
docs/preuves/D362/neutralisation/r64-journaux/R-1-ecrans.log
docs/preuves/D362/neutralisation/r64-journaux/R-1-garde.log
docs/preuves/D362/neutralisation/r64-journaux/R-2-ecrans.log
docs/preuves/D362/neutralisation/r64-journaux/R-3-ecrans.log
docs/preuves/D362/neutralisation/r64-journaux/R-4-ecrans.log
docs/preuves/D362/neutralisation/r64-journaux/R-5-ecrans.log
docs/preuves/D362/neutralisation/r64-journaux/S-1-garde.log
docs/preuves/D362/neutralisation/r64-journaux/S-2-garde.log
docs/preuves/D362/neutralisation/r64-journaux/T-1-ecrans.log
docs/preuves/D362/neutralisation/r64-journaux/T-1-table.log
docs/preuves/D362/neutralisation/r64-journaux/T-10-ecrans.log
docs/preuves/D362/neutralisation/r64-journaux/T-10-table.log
docs/preuves/D362/neutralisation/r64-journaux/T-11-table.log
docs/preuves/D362/neutralisation/r64-journaux/T-12-ecrans.log
docs/preuves/D362/neutralisation/r64-journaux/T-12-table.log
docs/preuves/D362/neutralisation/r64-journaux/T-2-garde.log
docs/preuves/D362/neutralisation/r64-journaux/T-2-table.log
docs/preuves/D362/neutralisation/r64-journaux/T-3-ecrans.log
docs/preuves/D362/neutralisation/r64-journaux/T-3-table.log
docs/preuves/D362/neutralisation/r64-journaux/T-4-ecrans.log
docs/preuves/D362/neutralisation/r64-journaux/T-4-table.log
docs/preuves/D362/neutralisation/r64-journaux/T-5-garde.log
docs/preuves/D362/neutralisation/r64-journaux/T-6-garde.log
docs/preuves/D362/neutralisation/r64-journaux/T-7-garde.log
docs/preuves/D362/neutralisation/r64-journaux/T-8-garde.log
docs/preuves/D362/neutralisation/r64-journaux/T-9-garde.log
docs/preuves/D362/neutralisation/r64-journaux/V-1-gestes.log
docs/preuves/D362/neutralisation/r64-journaux/V-2-ecrans.log
docs/preuves/D362/neutralisation/r64-journaux/V-3-gestes.log
docs/preuves/D362/neutralisation/r64-journaux/V-4-ecrans.log
docs/preuves/D362/neutralisation/r64-journaux/X-1-e2e-r64.log
docs/preuves/D362/neutralisation/r64-journaux/X-2-e2e-r64.log
docs/preuves/D362/neutralisation/r64-journaux/X-3-e2e-r64.log
docs/preuves/D362/neutralisation/r64-journaux/X-4-e2e-r64.log
docs/preuves/D362/neutralisation/r64-journaux/prevol-catalogue.log
docs/preuves/D362/neutralisation/r64-journaux/prevol-e2e-r64.log
docs/preuves/D362/neutralisation/r64-journaux/prevol-ecrans.log
docs/preuves/D362/neutralisation/r64-journaux/prevol-etat.log
docs/preuves/D362/neutralisation/r64-journaux/prevol-garde.log
docs/preuves/D362/neutralisation/r64-journaux/prevol-gestes.log
docs/preuves/D362/neutralisation/r64-journaux/prevol-refus.log
docs/preuves/D362/neutralisation/r64-journaux/prevol-table.log
docs/preuves/D362/neutralisation/touchees/_index.txt
docs/preuves/D362/neutralisation/touchees/adm2-int-e2e.log
docs/preuves/D362/neutralisation/touchees/lanceur.log
docs/preuves/D362/neutralisation/touchees/lanceur/neutralize-fc5.py.log
docs/preuves/D362/neutralisation/touchees/lanceur/neutralize-fc6.py.log
docs/preuves/D362/neutralisation/touchees/lanceur/neutralize-fp1.py.log
docs/preuves/D362/neutralisation/touchees/lanceur/neutralize-fp2.py.log
docs/preuves/D362/neutralisation/touchees/lanceur/neutralize-fp3.py.log
docs/preuves/D362/neutralisation/touchees/lanceur/neutralize-journey.py.log
docs/preuves/D362/neutralisation/touchees/lanceur/neutralize-r29.py.log
docs/preuves/D362/neutralisation/touchees/lanceur/neutralize-r30.py.log
docs/preuves/D362/neutralisation/touchees/lanceur/neutralize-r32.py.log
docs/preuves/D362/neutralisation/touchees/lanceur/neutralize-r37.py.log
docs/preuves/D362/neutralisation/touchees/lanceur/neutralize-r38.py.log
docs/preuves/D362/neutralisation/touchees/lanceur/neutralize-r47.py.log
docs/preuves/D362/neutralisation/touchees/lanceur/neutralize-r54.py.log
docs/preuves/D362/neutralisation/touchees/lanceur/neutralize-s9.py.log
docs/preuves/D362/neutralisation/touchees/premiere-passe-arretee-index.txt
docs/preuves/D362/neutralisation/touchees/pub1-e2e.log
docs/preuves/D362/neutralisation/touchees/r26-e2e.log
docs/preuves/D362/neutralisation/touchees/r33-int.log
docs/preuves/D362/neutralisation/touchees/r39-int.log
docs/preuves/D362/neutralisation/touchees/r41-int.log
docs/preuves/D362/neutralisation/touchees/r42-int.log
docs/preuves/D362/neutralisation/touchees/r43-int.log
docs/preuves/D362/neutralisation/touchees/r49-e2e.log
docs/preuves/D362/neutralisation/touchees/r58-int.log
docs/preuves/D362/neutralisation/touchees/r61-e2e.log
docs/preuves/D362/neutralisation/touchees/r62-e2e-rejeu.log
docs/preuves/D362/neutralisation/touchees/r62-e2e.log
docs/preuves/D362/neutralisation/touchees/r62-rejeu-index.txt
docs/preuves/D362/neutralisation/touchees/r63-e2e.log
docs/preuves/D362/portes/FIN
docs/preuves/D362/portes/_index.txt
docs/preuves/D362/portes/build.txt
docs/preuves/D362/portes/etat-machine-pendant.txt
docs/preuves/D362/portes/lint.txt
docs/preuves/D362/portes/test-e2e-passe-2-etat.txt
docs/preuves/D362/portes/test-e2e-passe-2.txt
docs/preuves/D362/portes/test-e2e.txt
docs/preuves/D362/portes/test-int.txt
docs/preuves/D362/portes/test.txt
docs/preuves/D362/portes/typecheck.txt
docs/preuves/D362/audit-secrets-d362c.txt
docs/preuves/D362/tri-audit-d362c.txt
```
