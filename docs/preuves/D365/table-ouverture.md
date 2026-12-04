# D365 — rang 67 — table d'ouverture

Lot : **« bloquer le 13 » ne ferme que les créneaux qui COMMENCENT le 13** — la règle du jour, dans le SERVEUR, façon (A) de `docs/preuves/D364/regle-du-jour.md`, **sans migration**, y compris pour les journées déjà bloquées. Un blocage de JOURNÉES ENTIÈRES (reconnu par sa forme : début à 00:00 et fin à 00:00 d'un jour suivant, heure d'Alger) ferme les créneaux — et fait refuser la pose et l'acceptation — pour ce qui COMMENCE ces jours-là ; un blocage « à des heures » garde la règle du recouvrement. Côté Pro, le panneau du jour ne liste plus sous le 12 le blocage de la journée du 13. **Aucune migration, aucune ligne de `packages/types` ni de `packages/api-client`, aucun contrat d'API neuf** (consigne, R-1). Lot de **CODE** : il compte (D283), compteur POUR MÉMOIRE **QUARANTE-CINQ → QUARANTE-SIX**. Méthode **RENFORCÉE sous la pause** (consigne, R-2 : le refus à l'ACCEPTATION est une garde d'un changement de statut côté serveur) : les modes de défaillance écrits AVANT le code, puis les rouges ; ni session B, ni certification (pause).

## A. Le départ

- **SHA de départ** : `1c8b190aba7368063ce5c3cbac133ed4adbb5b7e` (clôture de D364). `HEAD` = `origin/main` après `git fetch` (les deux sur ce SHA), arbre propre (`git status --porcelain` : 0 ligne), aucun stash (0), branche `main`.
- **Numéro** : D365, pris en lisant le registre de `ZWADJ_CONTINUITE.md` (lignes `^| D[0-9]+ |` : 319, dernier : D364). Compte sur le texte APLATI des quatre fichiers d'autorité (`ZWADJ_CONTINUITE.md`, `ZWADJ_BACKLOG.md`, `AGENTS.md`, `CLAUDE.md`), calibré sur le cas connu : `D364` rend `[160, 15, 10, 0]` et `D363` rend `[203, 17, 11, 0]` (donc le motif voit) ; `D365` rend `[0, 0, 0, 0]` ; `S-361` rend `[7, 0, 1, 0]` (le dernier numéro de décision de la session de D364) ; `S-362` rend `[0, 0, 0, 0]` ; `r67` et `R67` rendent `[0, 0, 0, 0]` ; caractères aplatis examinés : 5 348 205. **S-362** est le premier numéro de décision de la session.
- **Reprise (consigne, § 0), relevée avant toute écriture** : rang 66 CLOS SUR LE CODE (D364) ; compteur POUR MÉMOIRE QUARANTE-CINQ ; « RANG 67 : EN ATTENTE DE CADRAGE DU RELECTEUR » ; `origin/main` = `1c8b190` ; périmètre de D364 relu dans `git` (hors `docs/preuves/` : `apps/pro`, `e2e/specs/r66-marques-calendrier.e2e.ts` (ajoutée), `neutralisation/neutralize-r66.py`, les deux catalogues, les trois `.md` ; aucune e2e existante modifiée) ; portes relues dans la section D364 (Pro 84 / 1 358, intégration 65 / 1 017, e2e 127 + 1 ignoré, deux passes) ; arbre propre, sans stash, sur `main` : **aucun écart**. Lus : `CLAUDE.md` et `AGENTS.md` (importés), la section D364 et son état de clôture, l'ordre des rangs (bloc du rang 66 et « RANG 67 »), le registre, `docs/preuves/D364/regle-du-jour.md`, et le code qui juge un blocage (`availability-engine.ts`, `availability-time.ts`, `availability-blocks.service.ts`, `booking-locks.prisma.ts`, `availability.service.ts`, `venues-public.service.ts`, `booking-window.ts`, la contrainte `slot_templates_minutes_valid`), côté Pro `block-time.ts`, `availability-blocks.ts`, `calendar-day-blocks.tsx`, le calendrier public du site, et les tests et e2e qui posent un blocage.
- **Poste à l'ouverture** (03/12/2026) : sur secteur (100 %), RAM libre 6 731 Mo, `chrome` 0, `headless_shell` 0, aucun processus `node`, Docker 29.9.3 (client et serveur), `zwadj-db` (postgres:18) « Up 4 days », compteur `PercentProcessorPerformance` `_Total` à 112 (relevé unique, aucun verdict n'en dépend), Node v22.23.5, pnpm 10.34.4, Python 3.15.2. **Sur batterie : aucune mesure, aucune porte, aucune campagne, aucun audit** (consigne, § 0 ; R-9 de D340, D290).
- **Ce que la consigne décide** (texte complet dans `consigne.md`) : **1 a** — rang 67 = la règle du jour, façon (A), sans migration ; L36-4e candidat du rang 68 ; **1 b** — S-357 à S-361 ratifiées par adoption ; S-347 devient FAUSSE à la clôture (annotée par renvoi à D365) ; **1 c** — ce que Ko verra ; **R-1** périmètre (apps/api, apps/pro, tests, e2e, harnais, catalogues si un texte change ; aucune migration, aucun contrat neuf, un besoin de l'un ou de l'autre ⇒ ARRÊT) ; **R-2** méthode renforcée sous la pause ; **R-3** la journée entière reconnue par sa forme, UN helper pour les trois endroits, la mesure du stockage avant ; **R-4** les modes de défaillance (i) à (v) au moins ; **R-5** la garantie entre deux réservations, M7 rejoué après ; **R-6** les rouges d'abord, lus contre `1c8b190` ; **R-7** hors lot.
- **Base de développement de Ko** : aucune lecture, aucune écriture. `test:int` travaille sur `zwadj_test`, l'e2e et les mesures sur `zwadj_e2e`, jetables. **Aucun `.env` n'est lu ni modifié.**
- **Ordre des commits de ce lot** (D328, D334 ; consigne, § 3) : (1) **ce fichier, SEUL** ; (2) la consigne en pièce, la règle des portes (commitée AVANT toute passe), la sortie de la lecture adverse, les modes de défaillance (AVANT les rouges), les scénarios de Ko, le premier audit de secrets et son tri — **avant tout `.md` d'autorité et avant tout code** ; (3) **les tests du lot et les pièces de leurs rouges** (empreinte sha256 de chaque fichier de test joué), avec la mesure d'avant (le stockage des bornes, M1 à M3 avec l'attente nouvelle) — **AVANT le premier commit de code** ; (4) le code ; (5) la mesure d'après (M7 rejoué) et le harnais `neutralize-r67.py` ; (6) les extensions, chacune en commit propre AVANT les fichiers qu'elle couvre ; (7) les pièces des campagnes et des portes ; (8) les trois fichiers d'autorité, **les arbitrages de Ko en première écriture**, la table recopiée à l'identique ; (9) la sortie du contrôle de fin de lot ; push puis fetch, local = `origin/main`.
- **Règle d'arrêt** : un écart à la reprise ⇒ arrêt (aucun) ; **un besoin d'une migration ou d'un contrat neuf (`packages/types`, `packages/api-client`) ⇒ arrêt, rapport** (R-1) ; **poste sur batterie ⇒ aucune porte, aucune campagne, aucun rouge, aucune mesure, aucun audit** (consigne, § 0).
- **Écrit pour ne pas se lire comme tenu** : cette table dit ce que le lot **prévoit** de toucher. Elle ne dit pas qu'une garde mord, que la règle est juste, ni qu'une mesure a eu lieu : chacun se **mesure** et se rapporte avec ses chiffres.

## B. Les fichiers de CE lot — chemins COMPLETS

**Le code** (la reconnaissance d'une journée entière ; le helper unique ; le moteur, la pose, l'acceptation ; la description de la route ; le panneau du jour du Pro) :

```
apps/api/src/venues/availability-time.ts
apps/api/src/venues/availability-engine.ts
apps/api/src/venues/availability-blocks.service.ts
apps/api/src/venues/booking-locks.prisma.ts
apps/api/src/venues/availability-blocks.controller.ts
apps/pro/src/venues/block-time.ts
```

**Les tests du lot** (écrits AVANT le code ; leurs rouges versés avant le premier commit de code). Deux fichiers neufs côté API ; deux fichiers EXISTANTS côté Pro, dont chacun porte UNE assertion que la règle de Ko rend fausse par construction (« le blocage de la journée suivante est listé sous la date dont la soirée finit à 02:00 ») : elle est réécrite, et le faux serveur de `calendar-day-blocks.test.tsx`, qui répète la règle du moteur, apprend la règle nouvelle (D331) :

```
apps/api/src/venues/availability-day-rule.spec.ts
apps/api/test/int/availability-day-rule.int-spec.ts
apps/pro/src/venues/block-day.spec.ts
apps/pro/src/venues/calendar-day-blocks.test.tsx
```

**L'e2e** (R-6) et le harnais de neutralisation (D272), **neufs** :

```
e2e/specs/r67-regle-du-jour.e2e.ts
neutralisation/neutralize-r67.py
```

**Les pièces de preuve de ce lot** (`docs/preuves/D365/`, exemptées du compteur par D292) :

```
docs/preuves/D365/table-ouverture.md
docs/preuves/D365/consigne.md
docs/preuves/D365/regle-portes.md
docs/preuves/D365/lecture-adverse/lecture-adverse.md
docs/preuves/D365/modes-de-defaillance.md
docs/preuves/D365/scenarios-ko.md
docs/preuves/D365/audit-secrets-d365a.txt
docs/preuves/D365/tri-audit-d365a.txt
docs/preuves/D365/mesures/pieces/playwright.mesure.config.ts
docs/preuves/D365/mesures/pieces/regle-du-jour.mesure.ts
docs/preuves/D365/passe-d277.txt
docs/preuves/D365/controle-fin-de-lot.txt
```

**Les trois fichiers d'autorité** (écrits en dernier) :

```
ZWADJ_CONTINUITE.md
ZWADJ_BACKLOG.md
AGENTS.md
```

## C. Fichiers CONDITIONNELS — chacun avec sa condition (le rapport dit lesquels existent)

- **Un harnais EXISTANT désigné par `lancer-touchees.py`** : **condition** — une de ses ancres est périmée par le code du lot (le moteur, la pose et l'acceptation sont mutés par des campagnes existantes) ; il est alors déclaré par son **chemin complet** dans une extension, **dès sa désignation** (règle de Ko, rang 62, 1 b) et AVANT son commit, avec l'ancre avant / après, et rejoué EN ENTIER.
- **Un test EXISTANT AUTRE que les deux nommés en B** (dont une spec e2e existante, `r65` la première à relire) que le code rendrait faux : **condition** — la correction est déclarée (empreinte avant / après, motif) et son chemin complet ajouté par une extension AVANT son commit. Attendu : aucun.
- **`apps/pro/src/venues/calendar-day-blocks.tsx`** et **les deux catalogues `packages/i18n/messages/`** : **condition** — un texte ou un rendu du panneau doit changer. Attendu : aucun (le panneau emploie le filtre de `block-time.ts`).
- **`docs/preuves/D365/mesures/`** (sorties de la mesure avant et après), **`docs/preuves/D365/rouges/`**, **`docs/preuves/D365/construction/`**, **`docs/preuves/D365/neutralisation/`**, **`docs/preuves/D365/portes/`**, **`docs/preuves/D365/outils/`**, les audits de secrets et leurs tris au-delà du premier, **`docs/preuves/D365/corrections-tests-apres-rouges.txt`** : **condition** — ils existent quand la mesure qui les produit a eu lieu ; les noms exacts se relèvent à l'écriture et la table est étendue AVANT leur commit. Journaux **masqués** : les jetons par `docs/preuves/D355/neutralisation/masquer-jetons.py`, le nom d'utilisateur par `docs/preuves/D360/masquage/masquer-utilisateur.py`, rejoués tels quels (via `docs/preuves/D361/outils/verser-pieces.py`).
- **`docs/preuves/D365/intermittence/`** : **condition** — l'intermittence d'amorçage des tests d'intégration (D355) revient ; la trace complète de la première occurrence est versée.

## D. Ce que cette table NE déclare PAS

- **`packages/types/`, `packages/api-client/`, `packages/ui/`, `apps/client/`, toute migration** : interdits (R-1) pour les deux premiers et les migrations ; non prévus pour les deux autres (le site client emploie la même route). Leurs commentaires qui décrivent l'ancienne règle se RAPPORTENT au backlog.
- **L36-4e** (candidat du rang 68), **L36-3c** (dont ME-15), **les couleurs de la légende et la marque « réservé » en thème sombre**, **le mode lecture de la fiche de salle**, **`r62`** (PIN = port), **le masquage du nom d'utilisateur dans les sorties d'audit** (R-7).
- **La base de développement de Ko**, tout fichier `.env`.

## Extensions de la table

**Extension 1** (03/12/2026) — commitée SEULE, avant les fichiers qu'elle couvre. (a) Les pièces des ROUGES (D334, item 5 : elles entrent, avec les tests joués, dans un commit antérieur au premier commit de code) ; (b) la construction : le script qui modifie les deux fichiers de test EXISTANTS nommés en B, et celui qui APPLIQUE le code ; (c) la sortie masquée de la mesure d'avant le code (le stockage des bornes, M1 à M3 avec l'attente nouvelle, M7).

```
docs/preuves/D365/rouges/jouer-rouges.py
docs/preuves/D365/rouges/lire-rouges.py
docs/preuves/D365/rouges/avant-api.txt
docs/preuves/D365/rouges/avant-int.txt
docs/preuves/D365/rouges/avant-pro.txt
docs/preuves/D365/rouges/avant-existants.txt
docs/preuves/D365/rouges/avant-e2e.txt
docs/preuves/D365/rouges/lecture-rouges.txt
docs/preuves/D365/rouges/lecture-des-rouges.md
docs/preuves/D365/construction/tests-pro.py
docs/preuves/D365/construction/appliquer-code.py
docs/preuves/D365/mesures/sortie-mesure-avant.txt
```

**Extension 2** (03/12/2026) — commitée SEULE, avant les fichiers qu'elle couvre. La première passe des rouges d'intégration (trois tests y échouaient au MONTAGE, sur deux règles existantes des créneaux, sans rien mesurer) et sa lecture, gardées comme pièces ; la déclaration des corrections faites après cette passe.

```
docs/preuves/D365/rouges/avant-int-passe-1.txt
docs/preuves/D365/rouges/lecture-rouges-passe-1.txt
docs/preuves/D365/corrections-tests-apres-rouges.txt
```

**Extension 3** (03/12/2026) — commitée SEULE, avant les fichiers qu'elle couvre. (a) La sortie de la mesure d'APRÈS le code ; (b) la construction du harnais du lot et sa découverte masquée ; (c) **un harnais EXISTANT, `neutralisation/neutralize-r65.py`**, désigné par `lancer-touchees.py` sur `1c8b190` : **deux lignes périmées par le code ou les tests du lot** — la cible **P-7**, une ancre de MUTATION absente (avant : `blocks.filter((block) => block.startsAt < end && block.endsAt > start)` → `blocks.filter(() => end > start)` ; après : `.filter((block) => block.startsAt < end && block.endsAt > start)` → `.filter(() => end > start)`, le code du lot ayant passé l'enchaînement sur plusieurs lignes) — **la règle des portes prédisait « aucune ancre de mutation périmée » : contredit** ; et la mesure de **V-5**, le TITRE d'un test réécrit (avant : `⛔ minuit franchi : le blocage de la JOURNÉE SUIVANTE est lis` ; après : `⛔ minuit franchi : un blocage À DES HEURES de la nuit`). La campagne est rejouée EN ENTIER.

```
docs/preuves/D365/mesures/sortie-mesure-apres.txt
docs/preuves/D365/neutralisation/construction/r67-entete.py
docs/preuves/D365/neutralisation/construction/r67-cibles.py
docs/preuves/D365/neutralisation/construction/assembler-r67.py
docs/preuves/D365/neutralisation/construction/decouverte.txt
neutralisation/neutralize-r65.py
```

**Extension 4** (03/12/2026) — commitée SEULE, avant les fichiers qu'elle couvre. **`neutralisation/neutralize-r65.py`, une seconde correction, découverte en jouant la campagne** (03/12/2026, 21:45) : elle s'est arrêtée **avant toute mesure** (code 2) sur son **contrôle R-1**, qui n'est pas une mutation mais une comparaison — « le rang 65 n'a touché aucune ligne d'`apps/api`, etc. » — faite entre `28dc35d` et **l'arbre d'aujourd'hui** : le lot D365 modifie légitimement 7 fichiers d'`apps/api`, et le contrôle les a comptés contre le rang 65. **Avant** : `git diff --name-only 28dc35d` plus les fichiers non suivis. **Après** : `git diff --name-only 28dc35d 7cb68e6` (la plage close du rang 65, du départ à sa clôture D363) — la promesse du rang 65 reste vérifiée telle qu'elle a été faite (146 fichiers, 0 dans le périmètre interdit, relevé avant la correction) ; les mutations, elles, se jouent contre le code d'aujourd'hui. Calibration inchangée. La campagne est rejouée EN ENTIER (`--e2e`). ⚠ Le même contrôle, de la même forme, existe dans `neutralize-r61.py`, `r62`, `r63`, `r64` et `r66` : **non désignés** par ce lot, non touchés, **rapportés au backlog**.

```
docs/preuves/D365/neutralisation/construction/borner-controle-r65.py
neutralisation/neutralize-r65.py
```

**Extension 5** (03/12/2026) — commitée SEULE, avant les fichiers qu'elle couvre. Les pièces des campagnes (la campagne du lot et ses 42 journaux ; les campagnes touchées, dont l'arrêt de `r65` avant toute mesure et sa reprise en entier ; le premier lancement arrêté sur batterie ; les empreintes des harnais ; les contrôles de périmètre des harnais voisins joués seuls), les pièces des six portes et de la seconde passe e2e, les scripts qui les ont produites, et l'audit de secrets « b » avec son tri. Les journaux sont MASQUÉS (jetons, puis nom d'utilisateur) par `docs/preuves/D361/outils/verser-pieces.py`.

```
docs/preuves/D365/neutralisation/campagne-r67.txt
docs/preuves/D365/neutralisation/r67-journaux/A-1-int-regle.log
docs/preuves/D365/neutralisation/r67-journaux/A-1-regle.log
docs/preuves/D365/neutralisation/r67-journaux/A-2-int-regle.log
docs/preuves/D365/neutralisation/r67-journaux/A-3-int-regle.log
docs/preuves/D365/neutralisation/r67-journaux/A-4-int-regle.log
docs/preuves/D365/neutralisation/r67-journaux/F-1-int-regle.log
docs/preuves/D365/neutralisation/r67-journaux/F-1-regle.log
docs/preuves/D365/neutralisation/r67-journaux/F-2-regle.log
docs/preuves/D365/neutralisation/r67-journaux/F-3-regle.log
docs/preuves/D365/neutralisation/r67-journaux/F-4-regle.log
docs/preuves/D365/neutralisation/r67-journaux/F-5-regle.log
docs/preuves/D365/neutralisation/r67-journaux/F-6-regle.log
docs/preuves/D365/neutralisation/r67-journaux/M-1-int-regle.log
docs/preuves/D365/neutralisation/r67-journaux/M-1-regle.log
docs/preuves/D365/neutralisation/r67-journaux/P-1-int-regle.log
docs/preuves/D365/neutralisation/r67-journaux/P-1-regle.log
docs/preuves/D365/neutralisation/r67-journaux/P-2-int-regle.log
docs/preuves/D365/neutralisation/r67-journaux/P-3-int-regle.log
docs/preuves/D365/neutralisation/r67-journaux/P-4-int-regle.log
docs/preuves/D365/neutralisation/r67-journaux/Q-1-panneau.log
docs/preuves/D365/neutralisation/r67-journaux/Q-1-pur.log
docs/preuves/D365/neutralisation/r67-journaux/Q-2-panneau.log
docs/preuves/D365/neutralisation/r67-journaux/Q-2-pur.log
docs/preuves/D365/neutralisation/r67-journaux/Q-3-pur.log
docs/preuves/D365/neutralisation/r67-journaux/R-1-int-regle.log
docs/preuves/D365/neutralisation/r67-journaux/R-1-regle.log
docs/preuves/D365/neutralisation/r67-journaux/R-2-int-regle.log
docs/preuves/D365/neutralisation/r67-journaux/R-2-regle.log
docs/preuves/D365/neutralisation/r67-journaux/R-3-regle.log
docs/preuves/D365/neutralisation/r67-journaux/R-4-regle.log
docs/preuves/D365/neutralisation/r67-journaux/R-5-int-regle.log
docs/preuves/D365/neutralisation/r67-journaux/R-5-regle.log
docs/preuves/D365/neutralisation/r67-journaux/R-6-regle.log
docs/preuves/D365/neutralisation/r67-journaux/X-1-e2e-r67.log
docs/preuves/D365/neutralisation/r67-journaux/X-2-e2e-r67.log
docs/preuves/D365/neutralisation/r67-journaux/X-3-e2e-r67.log
docs/preuves/D365/neutralisation/r67-journaux/X-4-e2e-r67.log
docs/preuves/D365/neutralisation/r67-journaux/prevol-e2e-r67.log
docs/preuves/D365/neutralisation/r67-journaux/prevol-int-regle.log
docs/preuves/D365/neutralisation/r67-journaux/prevol-panneau.log
docs/preuves/D365/neutralisation/r67-journaux/prevol-pur.log
docs/preuves/D365/neutralisation/r67-journaux/prevol-regle.log
docs/preuves/D365/neutralisation/campagnes-arret-batterie.txt
docs/preuves/D365/neutralisation/touchees/_index.txt
docs/preuves/D365/neutralisation/touchees/lanceur.log
docs/preuves/D365/neutralisation/touchees/lanceur/neutralize-available-on-api.py.log
docs/preuves/D365/neutralisation/touchees/lanceur/neutralize-rang23.py.log
docs/preuves/D365/neutralisation/touchees/lanceur/neutralize-s11a.py.log
docs/preuves/D365/neutralisation/touchees/lanceur/neutralize-solid-s5b.py.log
docs/preuves/D365/neutralisation/touchees/r65-e2e-arret.log
docs/preuves/D365/neutralisation/touchees/_index-reprise-r65.txt
docs/preuves/D365/neutralisation/touchees/r65-e2e.log
docs/preuves/D365/neutralisation/empreintes-harnais-avant-campagnes.txt
docs/preuves/D365/neutralisation/empreintes-harnais-apres-campagnes.txt
docs/preuves/D365/neutralisation/empreintes-harnais-avant-reprise.txt
docs/preuves/D365/neutralisation/empreintes-harnais-apres-reprise.txt
docs/preuves/D365/neutralisation/controles-perimetre.txt
docs/preuves/D365/portes/ARRET
docs/preuves/D365/portes/FIN
docs/preuves/D365/portes/_index.txt
docs/preuves/D365/portes/build.txt
docs/preuves/D365/portes/etat-machine-pendant.txt
docs/preuves/D365/portes/lint.txt
docs/preuves/D365/portes/test-e2e-passe-2-etat.txt
docs/preuves/D365/portes/test-e2e-passe-2.txt
docs/preuves/D365/portes/test-e2e.txt
docs/preuves/D365/portes/test-int.txt
docs/preuves/D365/portes/test.txt
docs/preuves/D365/portes/typecheck.txt
docs/preuves/D365/neutralisation/construction/jouer-campagnes.sh
docs/preuves/D365/neutralisation/construction/jouer-portes.sh
docs/preuves/D365/neutralisation/construction/verser-tout.sh
docs/preuves/D365/neutralisation/construction/controles-perimetre.py
docs/preuves/D365/neutralisation/construction/passe-d277.py
docs/preuves/D365/audit-secrets-d365b.txt
docs/preuves/D365/tri-audit-d365b.txt
```
