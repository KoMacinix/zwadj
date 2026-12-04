# D366 — rang 68 — table d'ouverture

Lot : **« Accepter » juge la même heure que l'écran dans une salle « une réservation par jour »** ; et **les campagnes `r61` à `r64`, `r66` et `r67` redeviennent jouables** (leurs contrôles de périmètre bornés à la plage CLOSE de leur lot, forme de S-368). L'acceptation d'une demande juge un blocage avec `blockCloses` (rang 67) sur les heures réelles du créneau demandé, jamais sur la journée stockée ; la pose d'un blocage suit la même fenêtre, par le même helper (consigne, R-2). **Aucune migration, aucun contrat d'API neuf, aucun changement des bornes stockées** (R-4) ; dans `packages/api-client`, des COMMENTAIRES seulement. Lot de **CODE** : il compte (D283), compteur POUR MÉMOIRE **QUARANTE-SIX → QUARANTE-SEPT**. Méthode **RENFORCÉE sous la pause** (DR1 ; consigne, R-5) : les modes de défaillance écrits avant les rouges, les rouges avant le code ; ni session B, ni certification.

## A. Le départ

- **SHA de départ** : `28dfc0eb39496be0a4d06c71b22f5a92b5e6786f` (clôture de D365). `HEAD` = `origin/main` après `git fetch` (les deux sur ce SHA), arbre propre (`git status --porcelain` : 0 ligne), aucun stash (0), branche `main`.
- **Numéro** : D366, pris en lisant le registre de `ZWADJ_CONTINUITE.md` (lignes `^| D[0-9]+ |` : 320, dernier : D365). Compte sur le texte APLATI des quatre fichiers d'autorité (`ZWADJ_CONTINUITE.md`, `ZWADJ_BACKLOG.md`, `AGENTS.md`, `CLAUDE.md`), calibré sur le cas connu : `D365` rend `[170, 13, 11, 0]` et `D364` rend `[176, 19, 12, 0]` (le motif voit) ; `D366` rend `[0, 0, 0, 0]` ; `S-368` rend `[7, 0, 1, 0]` ; `S-369` rend `[0, 0, 0, 0]` ; `r68` et `R68` rendent `[0, 0, 0, 0]` ; caractères aplatis examinés : 5 403 620. **S-369** est le premier numéro de décision de la session.
- **Reprise (consigne, § 0), relevée avant toute écriture** : rang 67 CLOS SUR LE CODE (D365) ; compteur POUR MÉMOIRE QUARANTE-SIX ; « RANG 68 : EN ATTENTE DE CADRAGE DU RELECTEUR » ; `origin/main` = `28dfc0e` ; périmètre de D365 relu dans `git` (`1c8b190..28dfc0e`, hors `docs/preuves/` : 7 fichiers d'`apps/api`, 3 d'`apps/pro`, `e2e/specs/r67-regle-du-jour.e2e.ts` ajoutée, `neutralisation/neutralize-r65.py` et `neutralize-r67.py`, les trois `.md` d'autorité ; aucune ligne de `packages/` ni de `apps/api/prisma` ; aucune e2e existante modifiée) ; portes relues dans les journaux de D365 (api 97 fichiers / 1 787 tests, Pro 84 / 1 361, intégration 66 / 1 037, e2e 129 passés + 1 ignoré, deux passes) ; M7 relu dans `mesures/sortie-mesure-apres.txt` (409 `BOOKING_SLOT_TAKEN`) : **aucun écart**. Lus : `CLAUDE.md` et `AGENTS.md` (importés), la section D365 et son état de clôture, l'ordre des rangs (blocs des rangs 67 et 68), le registre, les deux entrées de backlog « À ORDONNER PAR KO » de D365 (les contrôles de périmètre, la salle « une réservation par jour »), `docs/preuves/D365/modes-de-defaillance.md` (MD-15) et sa lecture adverse (LA-13), et le code qui juge un blocage ou fabrique les bornes d'une demande (`availability-engine.ts`, `availability-time.ts`, `availability.service.ts`, `availability-blocks.service.ts`, `booking-locks.prisma.ts`, `booking-locks.types.ts`, `booking-window.ts`, `booking-admission.ts`, `bookings.service.ts`, `quotes.service.ts`, `quote-store.prisma.ts`, `slot-templates.service.ts`, `venues.service.ts`, le schéma Prisma).
- **Poste à l'ouverture** (04/12/2026, 01:22, heure du poste) : sur secteur (100 %), RAM libre 5 693 Mo, `chrome` 0, `headless_shell` 0, aucun processus `node`, Docker 29.9.3, `zwadj-db` « Up 5 days », Node v22.23.5, pnpm 10.34.4, Python 3.15.2. **Sur batterie : AUCUNE commande du lot, découverte du harnais comprise** (consigne, § 0).
- **Veille** : `docs/preuves/D361/neutralisation/construction/tenir-eveille.ps1` rejoué tel quel (requête limitée à UN processus, aucun réglage d'alimentation modifié), autorisé par S-338 ; à arrêter et vérifier arrêté à la fin.
- **Ce que la consigne décide** (texte complet dans `consigne.md`) : **1 a** — rang 68 = ce lot, avant L36-4e (candidat du rang 69) ; **1 b** — S-362 à S-368 ratifiées par adoption ; **1 c** — ce que Ko verra ; **R-1** mesure d'abord, arrêt si elle contredit le défaut lu ; **R-2** la fenêtre de l'écran, la réservation sans créneau garde ses bornes, la pose suit la même fenêtre dans le même helper ; **R-3** la garantie entre deux réservations et les bornes stockées inchangées, M7 rejoué ; **R-4** périmètre ; **R-5** méthode renforcée, modes de défaillance, rouges contre `28dfc0e` ; **R-6** l'outillage des six campagnes, un commit à part avant le code ; **R-7** hors lot.
- **Base de développement de Ko** : aucune lecture, aucune écriture. `test:int` travaille sur `zwadj_test`, l'e2e et les mesures sur `zwadj_e2e`, jetables. **Aucun `.env` n'est lu ni modifié.**
- **Ordre des commits de ce lot** (D328, D334 ; consigne, § 3) : (1) **ce fichier, SEUL** ; (2) la consigne en pièce, la règle des portes (commitée AVANT toute passe), la lecture adverse, l'instrument de la mesure de R-1, l'audit de secrets « a » et son tri — **avant tout `.md` d'autorité** ; (3) la sortie de la mesure de R-1 (**arrêt ici si elle contredit le défaut lu**) ; (4) **l'outillage de R-6 dans un commit À PART**, avant le code, puis les pièces de ses six campagnes rejouées ; (5) les modes de défaillance et les scénarios de Ko, AVANT les rouges ; (6) **les tests du lot et les pièces de leurs rouges** (empreinte sha256 de chaque fichier de test joué) — AVANT le premier commit de code (D334, 5) ; (7) le code ; (8) la mesure d'après (M7 rejoué) et le harnais `neutralize-r68.py` ; (9) les extensions, chacune en commit propre AVANT les fichiers qu'elle couvre ; (10) les pièces des campagnes et des portes ; (11) les trois fichiers d'autorité, **les arbitrages de Ko en première écriture**, la table recopiée à l'identique ; (12) la sortie du contrôle de fin de lot ; push puis fetch, local = `origin/main`.
- **Règle d'arrêt** : un écart à la reprise ⇒ arrêt (aucun) ; **la mesure de R-1 contredit le défaut lu ⇒ arrêt après l'avoir versée, aucun code** ; un besoin d'une migration, d'un contrat neuf ou d'un changement des bornes stockées ⇒ arrêt, rapport (R-4) ; **poste sur batterie ⇒ aucune commande du lot**.
- **Écrit pour ne pas se lire comme tenu** : cette table dit ce que le lot **prévoit** de toucher. Elle ne dit pas qu'une garde mord, que la règle est juste, ni qu'une mesure a eu lieu : chacun se **mesure** et se rapporte avec ses chiffres.

## B. Les fichiers de CE lot — chemins COMPLETS

**Le code** (la fenêtre jugée, UNE fois ; l'acceptation et la pose qui l'appellent) :

```
apps/api/src/venues/booking-window.ts
apps/api/src/venues/booking-locks.prisma.ts
apps/api/src/venues/availability-blocks.service.ts
```

**Les commentaires de `packages/api-client`** (R-4 : en commentaire seulement, aucune ligne de code) :

```
packages/api-client/src/bookings-client.ts
packages/api-client/src/venue-client.ts
```

**Les tests du lot** (neufs, écrits AVANT le code ; leurs rouges versés avant le premier commit de code) et l'e2e :

```
apps/api/src/venues/booking-judged-window.spec.ts
apps/api/test/int/accept-judged-window.int-spec.ts
e2e/specs/r68-accepter-heure-ecran.e2e.ts
```

**Les harnais** — le lot en neuf (D272) et les six dont le contrôle de périmètre se corrige (R-6) :

```
neutralisation/neutralize-r68.py
neutralisation/neutralize-r61.py
neutralisation/neutralize-r62.py
neutralisation/neutralize-r63.py
neutralisation/neutralize-r64.py
neutralisation/neutralize-r66.py
neutralisation/neutralize-r67.py
```

**Les pièces de preuve de ce lot** (`docs/preuves/D366/`, exemptées du compteur par D292) :

```
docs/preuves/D366/table-ouverture.md
docs/preuves/D366/consigne.md
docs/preuves/D366/regle-portes.md
docs/preuves/D366/lecture-adverse/lecture-adverse.md
docs/preuves/D366/audit-secrets-d366a.txt
docs/preuves/D366/tri-audit-d366a.txt
docs/preuves/D366/mesures/pieces/playwright.mesure.config.ts
docs/preuves/D366/mesures/pieces/accepter-heures.mesure.ts
docs/preuves/D366/mesures/sortie-mesure-avant.txt
docs/preuves/D366/mesures/sortie-mesure-apres.txt
docs/preuves/D366/outillage/borner-controles.py
docs/preuves/D366/modes-de-defaillance.md
docs/preuves/D366/scenarios-ko.md
docs/preuves/D366/passe-d277.txt
docs/preuves/D366/controle-fin-de-lot.txt
```

**Les trois fichiers d'autorité** (écrits en dernier) :

```
ZWADJ_CONTINUITE.md
ZWADJ_BACKLOG.md
AGENTS.md
```

## C. Fichiers CONDITIONNELS — chacun avec sa condition (le rapport dit lesquels existent)

- **`apps/api/src/venues/booking-locks.types.ts`** et **`apps/api/src/venues/availability-blocks.controller.ts`** : **condition** — un commentaire ou une description d'API y devient inexact avec la règle du lot (aucun contrat ne change).
- **`apps/api/src/venues/availability-engine.ts`** et **`apps/api/src/venues/availability.service.ts`** : **condition** — le helper doit y vivre ou l'écran doit l'appeler pour que la règle soit UNE. Attendu : aucun changement de comportement du moteur.
- **Un harnais EXISTANT autre que les sept nommés en B** désigné par `lancer-touchees.py`, ou **un harnais nommé en B dont une ANCRE ou un TITRE est périmé** (révélé par son rejeu de R-6) : **condition** — il est déclaré par son **chemin complet** dans une extension, **dès sa désignation ou sa découverte** (règle de Ko, rang 62, 1 b) et AVANT son commit, avec l'avant et l'après, et rejoué EN ENTIER.
- **Un test EXISTANT** que le code rendrait faux : **condition** — la correction est déclarée (empreinte avant / après, motif) et son chemin complet ajouté par une extension AVANT son commit. Attendu : aucun.
- **`docs/preuves/D366/outillage/`**, **`docs/preuves/D366/rouges/`**, **`docs/preuves/D366/construction/`**, **`docs/preuves/D366/neutralisation/`**, **`docs/preuves/D366/portes/`**, **`docs/preuves/D366/outils/`**, les audits de secrets et leurs tris au-delà du premier, **`docs/preuves/D366/corrections-tests-apres-rouges.txt`** : **condition** — ils existent quand la mesure qui les produit a eu lieu ; les noms exacts se relèvent à l'écriture et la table est étendue AVANT leur commit. Journaux **masqués** : les jetons par `docs/preuves/D355/neutralisation/masquer-jetons.py`, le nom d'utilisateur par `docs/preuves/D360/masquage/masquer-utilisateur.py`, rejoués tels quels (via `docs/preuves/D361/outils/verser-pieces.py`).
- **`docs/preuves/D366/intermittence/`** : **condition** — l'intermittence d'amorçage des tests d'intégration (D355) revient ; la trace complète de la première occurrence est versée.

## D. Ce que cette table NE déclare PAS

- **`packages/types/`, `packages/ui/`, `apps/client/`, `apps/pro/`, toute migration, `apps/api/prisma/`** : interdits (R-4 : aucune migration, aucun contrat neuf) ou non prévus. Une ligne de CODE de `packages/api-client` : interdite.
- **L36-4e** (candidat du rang 69), **L36-3c** (dont ME-15), **la phrase de « Ma salle » sur les réservations confirmées** (elle attend le geste 10 de Ko, D365), **les couleurs de la légende**, **le mode lecture de la fiche de salle**, **`r62`** (PIN = port, comme défaut de spec), **le masquage du nom d'utilisateur dans les sorties d'audit**, **la durée des audits** (R-7).
- **La base de développement de Ko**, tout fichier `.env`.

## Extensions de la table

**Extension 1** (04/12/2026) — commitée SEULE, avant le fichier qu'elle couvre. La sortie du script de correction des six contrôles (R-6), qui part dans le MÊME commit que la correction.

```
docs/preuves/D366/outillage/sortie-borner.txt
```

**Extension 2** (04/12/2026) — commitée SEULE, avant les fichiers qu'elle couvre. Les pièces des six campagnes rejouées en entier après R-6 (`HEAD` `cfd8cfb`, arbre propre à chaque départ et arrivée, sur secteur) : le pilote, son index (état machine et arbre avant et après chaque campagne), les six journaux masqués et les empreintes de tous les harnais avant et après.

```
docs/preuves/D366/outillage/campagnes-r6/jouer-campagnes-r6.sh
docs/preuves/D366/outillage/campagnes-r6/_index.txt
docs/preuves/D366/outillage/campagnes-r6/r61-e2e.txt
docs/preuves/D366/outillage/campagnes-r6/r62-e2e.txt
docs/preuves/D366/outillage/campagnes-r6/r63-e2e.txt
docs/preuves/D366/outillage/campagnes-r6/r64-e2e.txt
docs/preuves/D366/outillage/campagnes-r6/r66-e2e.txt
docs/preuves/D366/outillage/campagnes-r6/r67-int-e2e.txt
docs/preuves/D366/outillage/campagnes-r6/empreintes-harnais-avant.txt
docs/preuves/D366/outillage/campagnes-r6/empreintes-harnais-apres.txt
```

**Extension 3** (04/12/2026) — commitée SEULE, avant les fichiers qu'elle couvre. Les pièces des rouges contre le code d'avant : les deux scripts (jeu et lecture), les quatre sorties masquées, leur classement et la lecture.

```
docs/preuves/D366/rouges/jouer-rouges.py
docs/preuves/D366/rouges/lire-rouges.py
docs/preuves/D366/rouges/avant-api.txt
docs/preuves/D366/rouges/avant-int.txt
docs/preuves/D366/rouges/avant-existants.txt
docs/preuves/D366/rouges/avant-e2e.txt
docs/preuves/D366/rouges/lecture-rouges.txt
docs/preuves/D366/rouges/lecture-des-rouges.md
```

**Extension 4** (04/12/2026) — commitée SEULE, avant les fichiers qu'elle couvre. (a) La spec `e2e/specs/r68-accepter-heure-ecran.e2e.ts` corrigée APRÈS ses rouges (la relecture de la liste efface le message d'un refus, LD-13) : la note de correction, les rouges de la spec corrigée contre le code d'avant et leur lecture, les passes avec le code avant et après la correction, la trace réseau, la copie d'écran (données de la base jetable) et les deux petits scripts. (b) Les deux fichiers CONDITIONNELS dont le commentaire devenait inexact existent : `apps/api/src/venues/availability-blocks.controller.ts` et `apps/api/src/venues/booking-locks.types.ts` (commentaire et description d'API seulement, aucun contrat).

```
apps/api/src/venues/availability-blocks.controller.ts
apps/api/src/venues/booking-locks.types.ts
docs/preuves/D366/corrections-tests-apres-rouges.txt
docs/preuves/D366/rouges/avant-corrige-e2e.txt
docs/preuves/D366/rouges/lecture-rouges-corrige.txt
docs/preuves/D366/construction/apres-code-avant-correction-e2e.txt
docs/preuves/D366/construction/apres-code-corrige-e2e.txt
docs/preuves/D366/construction/e1-trace-reseau.txt
docs/preuves/D366/construction/e1-ecran-apres-refus.png
docs/preuves/D366/construction/lire-trace.py
docs/preuves/D366/construction/corriger-r68.py
```

**Extension 5** (04/12/2026) — commitée SEULE, avant les fichiers qu'elle couvre. La construction de `neutralisation/neutralize-r68.py` : l'assembleur (copie du lecteur et de la boucle de `r67`, contrôle R-4 borné à la plage close `28dfc0e..c133bcd`), son en-tête, ses cibles, le script qui y pose les titres relevés et la sortie de la découverte (masquée).

```
docs/preuves/D366/neutralisation/construction/assembler-r68.py
docs/preuves/D366/neutralisation/construction/r68-entete.py
docs/preuves/D366/neutralisation/construction/r68-cibles.py
docs/preuves/D366/neutralisation/construction/titres-r68.py
docs/preuves/D366/neutralisation/construction/decouverte.txt
```

**Extension 6** (04/12/2026) — commitée SEULE, avant les fichiers qu'elle couvre. (a) Les campagnes DÉSIGNÉES par `lancer-touchees.py 28dfc0e` sur `3b9de5b` (5 sur 82 : `r67`, `r68`, `rang23`, `s9`, `solid-s5b`), déclarées dès leur désignation. (b) `neutralisation/neutralize-r67.py` : TROIS cibles de la pose ont perdu leur ancre (`verifier-mutations` : 25 posées, 3 NON posées — `P-1`, `P-4`, `X-2`), attendu par la lecture adverse (LA-16, qui n'en annonçait qu'une). AVANT : `APPEL_POSE = "blockCloses(block, { startMs: booking.startsAt.getTime(), endMs: booking.endsAt.getTime() })"`, et `P-4` remplace par `blockCloses({ startMs: …, endMs: … }, block)`. APRÈS : `APPEL_POSE = "blockCloses(block, judgedWindow(booking, bookingMode))"`, et `P-4` remplace par `blockCloses(judgedWindow(booking, bookingMode), block)` — les mêmes mutations (la règle d'avant ; la réservation jugée comme si elle était le blocage), titres et mesures inchangés. `r67` est rejouée EN ENTIER (`--int --e2e`). (c) Les pièces des campagnes après le code.

```
neutralisation/neutralize-rang23.py
neutralisation/neutralize-s9.py
neutralisation/neutralize-solid-s5b.py
neutralisation/neutralize-r67.py
docs/preuves/D366/neutralisation/construction/corriger-r67.py
docs/preuves/D366/neutralisation/construction/verifier-r67.txt
```

**Extension 7** (04/12/2026) — commitée SEULE, avant les fichiers qu'elle couvre. DÉFAUT D'INSTRUMENT : le premier lancement de `neutralize-r68.py --int --e2e` (04:21:58, `b00ca66`) s'est arrêté après 1 s, AVANT toute mutation (`NameError: A_DECOUVRIR`) — `titres-r68.py` avait retiré la constante que le cadre relit en mode verdict ; la découverte ne passe pas par cette ligne. Corrigé : la constante rendue dans les cibles, le harnais réassemblé (plage inchangée `28dfc0e..c133bcd`), un contrôle statique des noms jamais définis (calibré : la constante retirée est vue). La campagne se rejoue EN ENTIER. Le harnais et sa pièce `r68-cibles.py` se corrigent ensemble (D295).

```
docs/preuves/D366/neutralisation/r68-premier-lancement.txt
docs/preuves/D366/neutralisation/construction/rendre-a-decouvrir.py
docs/preuves/D366/neutralisation/construction/noms-libres.py
docs/preuves/D366/neutralisation/construction/jouer-campagnes-r68.sh
```

**Extension 8** (04/12/2026) — commitée SEULE, avant les fichiers qu'elle couvre. Les pièces des campagnes d'après le code (la reprise de `r68` comprise) et des six portes avec la seconde passe e2e, leurs deux scripts, l'audit de secrets « b » et son tri, et les scripts de la passe D277 et du contrôle de fin de lot.

```
docs/preuves/D366/neutralisation/_index.txt
docs/preuves/D366/neutralisation/r67-int-e2e.txt
docs/preuves/D366/neutralisation/lanceur.txt
docs/preuves/D366/neutralisation/lanceur/neutralize-rang23.txt
docs/preuves/D366/neutralisation/lanceur/neutralize-s9.txt
docs/preuves/D366/neutralisation/lanceur/neutralize-solid-s5b.txt
docs/preuves/D366/neutralisation/empreintes-harnais-avant.txt
docs/preuves/D366/neutralisation/empreintes-harnais-apres.txt
docs/preuves/D366/neutralisation/_index-reprise-r68.txt
docs/preuves/D366/neutralisation/r68-int-e2e.txt
docs/preuves/D366/neutralisation/empreintes-harnais-avant-reprise.txt
docs/preuves/D366/neutralisation/empreintes-harnais-apres-reprise.txt
docs/preuves/D366/neutralisation/r68-journaux/A-1-int-heure.txt
docs/preuves/D366/neutralisation/r68-journaux/A-1-regle.txt
docs/preuves/D366/neutralisation/r68-journaux/A-2-int-heure.txt
docs/preuves/D366/neutralisation/r68-journaux/A-3-int-heure.txt
docs/preuves/D366/neutralisation/r68-journaux/A-4-int-heure.txt
docs/preuves/D366/neutralisation/r68-journaux/E-1-int-heure.txt
docs/preuves/D366/neutralisation/r68-journaux/E-1-regle.txt
docs/preuves/D366/neutralisation/r68-journaux/E-2-int-heure.txt
docs/preuves/D366/neutralisation/r68-journaux/E-2-regle.txt
docs/preuves/D366/neutralisation/r68-journaux/F-1-int-heure.txt
docs/preuves/D366/neutralisation/r68-journaux/F-1-regle.txt
docs/preuves/D366/neutralisation/r68-journaux/F-2-int-heure.txt
docs/preuves/D366/neutralisation/r68-journaux/F-2-regle.txt
docs/preuves/D366/neutralisation/r68-journaux/F-3-int-heure.txt
docs/preuves/D366/neutralisation/r68-journaux/F-3-regle.txt
docs/preuves/D366/neutralisation/r68-journaux/F-4-regle.txt
docs/preuves/D366/neutralisation/r68-journaux/F-5-int-heure.txt
docs/preuves/D366/neutralisation/r68-journaux/F-5-regle.txt
docs/preuves/D366/neutralisation/r68-journaux/P-1-int-heure.txt
docs/preuves/D366/neutralisation/r68-journaux/P-1-regle.txt
docs/preuves/D366/neutralisation/r68-journaux/P-2-int-heure.txt
docs/preuves/D366/neutralisation/r68-journaux/P-3-int-heure.txt
docs/preuves/D366/neutralisation/r68-journaux/P-4-int-heure.txt
docs/preuves/D366/neutralisation/r68-journaux/P-5-int-heure.txt
docs/preuves/D366/neutralisation/r68-journaux/X-1-e2e-r68.txt
docs/preuves/D366/neutralisation/r68-journaux/X-2-e2e-r68.txt
docs/preuves/D366/neutralisation/r68-journaux/prevol-e2e-r68.txt
docs/preuves/D366/neutralisation/r68-journaux/prevol-int-heure.txt
docs/preuves/D366/neutralisation/r68-journaux/prevol-regle.txt
docs/preuves/D366/portes/_index.txt
docs/preuves/D366/portes/typecheck.txt
docs/preuves/D366/portes/lint.txt
docs/preuves/D366/portes/test.txt
docs/preuves/D366/portes/build.txt
docs/preuves/D366/portes/test-int.txt
docs/preuves/D366/portes/test-e2e.txt
docs/preuves/D366/portes/etat-machine-pendant.txt
docs/preuves/D366/portes/FIN.txt
docs/preuves/D366/portes/_index-seconde.txt
docs/preuves/D366/portes/test-e2e-seconde.txt
docs/preuves/D366/portes/etat-machine-seconde.txt
docs/preuves/D366/neutralisation/construction/jouer-portes-r68.sh
docs/preuves/D366/neutralisation/construction/verser-tout-r68.sh
docs/preuves/D366/audit-secrets-d366b.txt
docs/preuves/D366/tri-audit-d366b.txt
docs/preuves/D366/outils/passe-d277.py
docs/preuves/D366/outils/controle-fin-de-lot.py
```
