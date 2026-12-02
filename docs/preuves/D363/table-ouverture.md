# D363 — rang 65 — table d'ouverture

Lot : **le blocage d'une date depuis le Calendrier — « Bloquer cette date » et « Débloquer », pour le Manager ET pour l'employé (la réponse de Ko à la question de D362 : AVANT L36-4e).** Dans `apps/pro` seulement (et les deux catalogues) : le Calendrier, quand un jour est choisi, offre le geste de blocage et, pour chaque période qui touche ce jour, le geste de levée — **les MÊMES routes, la MÊME règle, les MÊMES refus que le volet « Périodes bloquées » de « Ma salle »**, qui garde son blocage tel quel. **Aucune ligne d'`apps/api`, de `packages/types`, de `packages/api-client` ni de `packages/ui`, aucune migration, aucun contrat d'API neuf** (consigne, R-1). Lot de **CODE** : il compte (D283), compteur POUR MÉMOIRE **QUARANTE-TROIS → QUARANTE-QUATRE**. Méthode **NORMALE**, forme C (comme D362).

## A. Le départ

- **SHA de départ** : `28dc35dc0671e4de187dfdd981b52636907d3f03` (clôture de D362). `HEAD` = `origin/main` après `git fetch` (les deux sur ce SHA), arbre propre (`git status --porcelain` : 0 ligne), aucun stash (0), branche `main`.
- **Numéro** : D363, pris en lisant le registre de `ZWADJ_CONTINUITE.md` (lignes `^| D[0-9]* |` : 318, dernier : D362). Compte sur le texte APLATI des quatre fichiers d'autorité (`ZWADJ_CONTINUITE.md`, `ZWADJ_BACKLOG.md`, `AGENTS.md`, `CLAUDE.md`), calibré sur le cas connu : `D362` rend `[239, 13, 7, 0]` et `D361` rend `[221, 19, 16, 0]` (donc le motif voit) ; `D363` rend `[0, 0, 0, 0]` ; `S-345` rend `[7, 0, 1, 0]` (le dernier numéro de décision de la session de D362) ; `S-346` rend `[0, 0, 0, 0]` ; `r65` et `R65` rendent `[0, 0, 0, 0]` ; caractères aplatis examinés : 5 231 327. **S-346** est le premier numéro de décision de la session.
- **Reprise (consigne, § 0), relevée avant toute écriture** : rang 64 CLOS (D362) ; compteur POUR MÉMOIRE QUARANTE-TROIS ; « RANG 65 : EN ATTENTE DE CADRAGE DU RELECTEUR » (candidat : L36-4e) ; `origin/main` = `28dc35d` ; arbre propre, sans stash, sur `main` : **aucun écart**. Lus : `CLAUDE.md` et `AGENTS.md` (importés), la section D362 et son état de clôture, l'ordre des rangs, le registre, `docs/preuves/D362/releve-ecritures.md`, `docs/preuves/D362/regle-portes.md` et `docs/preuves/D362/table-ouverture.md` (le patron), `packages/types/src/staff-capabilities.ts` (la ligne `agenda` : `ligne(WRITE, WRITE)`), le contrôleur et le service des blocages d'`apps/api` (`@RequiresStaffCapability("agenda")` à la ligne 34 ; un blocage est une PLAGE de temps `blocked_from` / `blocked_until`, sans clé de créneau), le moteur de disponibilité (`computeDaySlotStatuses`, le recouvrement de chaque créneau), le Calendrier (`venue-calendar.tsx`, `calendar-page.tsx`), le volet « Périodes bloquées » (`blocks-section.tsx`, `block-time.ts`), la table des accès de l'app Pro (`staff-access.ts`), le montage commun des tests de D362 (`staff-capability-harness.tsx`), la spec `r64`, le harnais `neutralize-r64.py` et sa fabrication.
- **Poste à l'ouverture** (01/12/2026, 13 h 52) : **sur secteur** (`BatteryStatus` = 2, charge 100), RAM libre 5 466 Mo, `chrome` 0, `headless_shell` 0, aucun processus `node`, Docker 29.9.3 lancé (`zwadj-db` « Up 2 days »), ports 3001, 3100, 3101, 5173, 5273 et 5274 libres, Node v22.23.5, pnpm 10.34.4, Python 3.15.2.
- **Ce que la consigne décide** (texte complet dans `consigne.md`) : **1 a** — rang 65 = « bloquer une date depuis le Calendrier », AVANT L36-4e (qui devient le candidat du rang 66) ; **1 b** — S-339 à S-345 ratifiées par adoption ; **1 c** — le geste, du point de vue de Ko ; **R-1** aucune ligne d'`apps/api` ni de `packages/types`, `packages/api-client`, `packages/ui`, aucune migration, aucun contrat neuf, un besoin serveur ⇒ ARRÊT ; **R-2** pas de deuxième copie de la règle (le MÊME code d'appel et de lecture d'erreur, extrait si nécessaire, les tests existants de « Ma salle » inchangés) ; **R-3** la table côté Pro reçoit la ligne de ce geste ; **R-4** les rouges d'abord, unitaires et e2e ; **R-5** FR et AR sous la parité, clés arabes listées ; **R-6** hors lot : L36-4e, L36-3c (dont ME-15), le mode lecture de la fiche de salle, `staff-lock.test.tsx`, le nom d'utilisateur dans les rapports d'audit (répondre à la faisabilité).
- **Base de développement de Ko** : aucune lecture, aucune écriture. `test:int` travaille sur `zwadj_test` et l'e2e sur `zwadj_e2e`, jetables. **Aucun `.env` n'est lu ni modifié.**
- **Ordre des commits de ce lot** (D328, D334 ; consigne, § 3) : (1) **ce fichier, SEUL** ; (2) la consigne en pièce, la règle des portes (commitée AVANT toute passe), la sortie de la lecture adverse, les scénarios de Ko (forme C, avant le code), le premier audit de secrets et son tri — **avant tout `.md` d'autorité et avant tout code** ; (3) **les tests du lot et les pièces de leurs rouges** (empreinte sha256 de chaque fichier de test joué) — **AVANT le premier commit de code** ; (4) le code ; (5) le harnais `neutralize-r65.py` ; (6) les extensions, chacune en commit propre AVANT les fichiers qu'elle couvre ; (7) les pièces des campagnes et des portes ; (8) les trois fichiers d'autorité, **les arbitrages de Ko en première écriture**, la table recopiée à l'identique ; (9) la sortie du contrôle de fin de lot ; push puis fetch, local = `origin/main`.
- **Règle d'arrêt** : un écart à la reprise ⇒ arrêt (aucun) ; **un besoin serveur (une ligne d'`apps/api`, une route, un contrat neuf, une migration) ⇒ arrêt, rapport** (R-1) ; **poste sur batterie ⇒ aucune porte, aucune campagne** (R-9 de D340).
- **Écrit pour ne pas se lire comme tenu** : cette table dit ce que le lot **prévoit** de toucher. Elle ne dit pas qu'une garde mord, qu'un employé bloque et débloque sans rencontrer un 403, ni que « Ma salle » se comporte comme hier : chacun se **mesure** (rouge d'abord, neutralisation ensuite) et se rapporte avec ses chiffres.
- **Deux faits de la reprise que la consigne ne dit pas, relevés avant d'écrire (voir la lecture adverse)** : (a) **la table de l'app Pro porte DÉJÀ les deux lignes du geste** (`venue.createAvailabilityBlock` et `venue.deleteAvailabilityBlock`, capacité agenda, écrire — `staff-access.ts`, écrites par D362 pour le volet de « Ma salle ») : R-3 ne demande donc aucune ligne neuve ; le Calendrier les réemploie. (b) **un blocage est une plage de temps, pas un créneau** : le geste du Calendrier est PAR DATE.

## B. Les fichiers de CE lot — chemins COMPLETS

**Le code, fichiers neufs** (le crochet commun des blocages ; le panneau du jour dans le Calendrier) :

```
apps/pro/src/venues/availability-blocks.ts
apps/pro/src/venues/calendar-day-blocks.tsx
```

**Les fichiers EXISTANTS que ce lot modifie** — les helpers purs des blocages (le recouvrement d'une date), le volet de « Ma salle » (il passe par le crochet commun, comportement inchangé), le Calendrier (le panneau du jour, le rechargement), la page du Calendrier (elle l'active), les deux catalogues :

```
apps/pro/src/venues/block-time.ts
apps/pro/src/venues/blocks-section.tsx
apps/pro/src/venues/venue-calendar.tsx
apps/pro/src/venues/calendar-page.tsx
packages/i18n/messages/fr.json
packages/i18n/messages/ar.json
```

**Les tests du lot** (écrits AVANT le code ; leurs rouges versés avant le premier commit de code) — les helpers purs d'une date ; le geste dans le Calendrier pour un Manager, un employé et la couche éteinte, le blocage, la levée, le refus, la table qui refuse d'écrire l'agenda :

```
apps/pro/src/venues/block-day.spec.ts
apps/pro/src/venues/calendar-day-blocks.test.tsx
```

**L'e2e** (R-4) et le harnais de neutralisation (D272), **neufs** :

```
e2e/specs/r65-blocage-calendrier.e2e.ts
neutralisation/neutralize-r65.py
```

**Les pièces de preuve de ce lot** (`docs/preuves/D363/`, exemptées du compteur par D292) :

```
docs/preuves/D363/table-ouverture.md
docs/preuves/D363/consigne.md
docs/preuves/D363/regle-portes.md
docs/preuves/D363/lecture-adverse/lecture-adverse.md
docs/preuves/D363/scenarios-ko.md
docs/preuves/D363/audit-secrets-d363a.txt
docs/preuves/D363/tri-audit-d363a.txt
docs/preuves/D363/arabe-a-relire.md
docs/preuves/D363/faisabilite-masquage-audit.md
docs/preuves/D363/passe-d277.txt
docs/preuves/D363/controle-fin-de-lot.txt
```

**Les trois fichiers d'autorité** (écrits en dernier) :

```
ZWADJ_CONTINUITE.md
ZWADJ_BACKLOG.md
AGENTS.md
```

## C. Fichiers CONDITIONNELS — chacun avec sa condition (le rapport dit lesquels existent)

- **Un harnais EXISTANT désigné par `lancer-touchees.py`** : **condition** — une de ses ancres est périmée par le code du lot ; il est alors déclaré par son **chemin complet** dans une extension, **dès sa désignation** (règle de Ko, rang 62, 1 b) et AVANT son commit, avec l'ancre avant / après, et rejoué EN ENTIER. Estimation écrite AVANT le code : la douzaine de campagnes qui lisent `venue-calendar.tsx`, `blocks-section.tsx` ou `calendar-page.tsx` ; la liste exacte se relèvera sur l'arbre du lot.
- **Un test EXISTANT** que le code rendrait faux : **condition** — la correction est déclarée (empreinte avant / après, motif) et son chemin complet ajouté par une extension AVANT son commit. Attendu : aucun (R-2 : les tests existants de « Ma salle » restent inchangés).
- **`docs/preuves/D363/rouges/`**, **`docs/preuves/D363/outils/`**, **`docs/preuves/D363/construction/`**, **`docs/preuves/D363/neutralisation/`**, **`docs/preuves/D363/portes/`**, les audits de secrets et leurs tris au-delà du premier, **`docs/preuves/D363/corrections-tests-apres-rouges.txt`** : **condition** — ils existent quand la mesure qui les produit a eu lieu ; les noms exacts se relèvent à l'écriture et la table est étendue AVANT leur commit. Journaux **masqués** : les jetons par `docs/preuves/D355/neutralisation/masquer-jetons.py`, le nom d'utilisateur par `docs/preuves/D360/masquage/masquer-utilisateur.py`, rejoués tels quels.
- **`docs/preuves/D363/intermittence/`** : **condition** — l'intermittence d'amorçage des tests d'intégration (D355) revient ; la trace complète de la première occurrence est versée.

## D. Ce que cette table NE déclare PAS

- **`apps/api/`, `packages/types/`, `packages/api-client/`, `packages/ui/`, toute migration** : interdits (R-1). **`apps/pro/src/staff/staff-access.ts`** n'est PAS modifié (les deux lignes du geste existent déjà : voir A).
- **La gestion des membres** (L36-4e, rang 66), **la fermeture des sessions** (L36-3c, dont ME-15), **un mode lecture de la fiche de salle**, **`staff-lock.test.tsx`** (instable sous charge, backlog de D362), **le masquage du nom d'utilisateur dans les sorties d'audit** (backlog ; la faisabilité est une pièce de ce lot, aucun outil n'est modifié), la montée de Node.
- **La base de développement de Ko**, tout fichier `.env`.

## Extensions de la table

**Extension 1** (01/12/2026) — commitée SEULE, avant les fichiers qu'elle couvre. (a) La PIÈCE de faisabilité du masquage (R-6) : le script qui la mesure et sa sortie ; (b) la construction : le script qui liste les clés arabes neuves ou amendées, le script qui a APPLIQUÉ le code, et les sources du harnais (en-tête, cibles, assembleur) avec leurs sorties de découverte ; (c) les pièces des ROUGES (D334, item 5 : elles entrent, avec les tests joués, dans un commit antérieur au premier commit de code) ; (d) le deuxième audit de secrets et son tri.

```
docs/preuves/D363/outils/faisabilite-masquage-audit.py
docs/preuves/D363/outils/sortie-faisabilite-masquage-audit.txt
docs/preuves/D363/construction/generer-arabe.py
docs/preuves/D363/construction/appliquer-code.py
docs/preuves/D363/construction/availability-blocks.ts
docs/preuves/D363/construction/calendar-day-blocks.tsx
docs/preuves/D363/neutralisation/construction/assembler-r65.py
docs/preuves/D363/neutralisation/construction/r65-entete.py
docs/preuves/D363/neutralisation/construction/r65-cibles.py
docs/preuves/D363/neutralisation/construction/decouverte-unit.txt
docs/preuves/D363/rouges/jouer-rouges.py
docs/preuves/D363/rouges/lire-rouges.py
docs/preuves/D363/rouges/avant-existants.txt
docs/preuves/D363/rouges/avant-pro.txt
docs/preuves/D363/rouges/avant-e2e.txt
docs/preuves/D363/rouges/lecture-rouges.txt
docs/preuves/D363/rouges/lecture-des-rouges.md
docs/preuves/D363/audit-secrets-d363b.txt
docs/preuves/D363/tri-audit-d363b.txt
```

**Extension 2** (01/12/2026) — commitée SEULE, avant le fichier qu'elle couvre. Le script qui REMPLIT les titres attendus du harnais à partir de ses sorties de découverte (jamais de mémoire).

```
docs/preuves/D363/neutralisation/construction/remplir-titres.py
```

**Extension 3** (01/12/2026) — commitée SEULE, avant les fichiers qu'elle couvre. Les pièces des CAMPAGNES (celle du lot : 57 gardes sur 57, et les neuf campagnes touchées que `lancer-touchees.py` désigne sur `28dc35d` : 10 sur 79), des PORTES (les six, puis les passes e2e 2, 3 et 4) et la note de l'échec de la passe 2 (`r62`, hors lot), les deux scripts qui les ont produites. Journaux MASQUÉS par `docs/preuves/D361/outils/verser-pieces.py`, rejoué tel quel ; les noms ont été relevés sur l'arbre (`git status --porcelain --untracked-files=all`), pas écrits à la main. 99 fichiers.

```
docs/preuves/D363/neutralisation/campagne-r65.txt
docs/preuves/D363/neutralisation/construction/jouer-campagnes.sh
docs/preuves/D363/neutralisation/construction/verser-tout.sh
docs/preuves/D363/neutralisation/empreintes-harnais-apres-campagnes.txt
docs/preuves/D363/neutralisation/empreintes-harnais-avant-campagnes.txt
docs/preuves/D363/neutralisation/r65-journaux/A-1-panneau.log
docs/preuves/D363/neutralisation/r65-journaux/A-10-panneau.log
docs/preuves/D363/neutralisation/r65-journaux/A-11-panneau.log
docs/preuves/D363/neutralisation/r65-journaux/A-11-section.log
docs/preuves/D363/neutralisation/r65-journaux/A-12-panneau.log
docs/preuves/D363/neutralisation/r65-journaux/A-2-panneau.log
docs/preuves/D363/neutralisation/r65-journaux/A-3-panneau.log
docs/preuves/D363/neutralisation/r65-journaux/A-4-panneau.log
docs/preuves/D363/neutralisation/r65-journaux/A-5-panneau.log
docs/preuves/D363/neutralisation/r65-journaux/A-6-panneau.log
docs/preuves/D363/neutralisation/r65-journaux/A-7-panneau.log
docs/preuves/D363/neutralisation/r65-journaux/A-8-panneau.log
docs/preuves/D363/neutralisation/r65-journaux/A-9-a3.log
docs/preuves/D363/neutralisation/r65-journaux/A-9-panneau.log
docs/preuves/D363/neutralisation/r65-journaux/C-1-panneau.log
docs/preuves/D363/neutralisation/r65-journaux/C-10-panneau.log
docs/preuves/D363/neutralisation/r65-journaux/C-11-panneau.log
docs/preuves/D363/neutralisation/r65-journaux/C-12-panneau.log
docs/preuves/D363/neutralisation/r65-journaux/C-13-panneau.log
docs/preuves/D363/neutralisation/r65-journaux/C-14-panneau.log
docs/preuves/D363/neutralisation/r65-journaux/C-2-panneau.log
docs/preuves/D363/neutralisation/r65-journaux/C-3-panneau.log
docs/preuves/D363/neutralisation/r65-journaux/C-4-panneau.log
docs/preuves/D363/neutralisation/r65-journaux/C-5-panneau.log
docs/preuves/D363/neutralisation/r65-journaux/C-6-panneau.log
docs/preuves/D363/neutralisation/r65-journaux/C-7-panneau.log
docs/preuves/D363/neutralisation/r65-journaux/C-8-panneau.log
docs/preuves/D363/neutralisation/r65-journaux/C-9-panneau.log
docs/preuves/D363/neutralisation/r65-journaux/K-1-panneau.log
docs/preuves/D363/neutralisation/r65-journaux/K-2-panneau.log
docs/preuves/D363/neutralisation/r65-journaux/K-3-panneau.log
docs/preuves/D363/neutralisation/r65-journaux/K-4-panneau.log
docs/preuves/D363/neutralisation/r65-journaux/K-5-panneau.log
docs/preuves/D363/neutralisation/r65-journaux/P-1-pur.log
docs/preuves/D363/neutralisation/r65-journaux/P-10-pur.log
docs/preuves/D363/neutralisation/r65-journaux/P-11-pur.log
docs/preuves/D363/neutralisation/r65-journaux/P-2-pur.log
docs/preuves/D363/neutralisation/r65-journaux/P-3-pur.log
docs/preuves/D363/neutralisation/r65-journaux/P-4-pur.log
docs/preuves/D363/neutralisation/r65-journaux/P-5-pur.log
docs/preuves/D363/neutralisation/r65-journaux/P-6-pur.log
docs/preuves/D363/neutralisation/r65-journaux/P-7-pur.log
docs/preuves/D363/neutralisation/r65-journaux/P-8-pur.log
docs/preuves/D363/neutralisation/r65-journaux/P-9-pur.log
docs/preuves/D363/neutralisation/r65-journaux/S-1-panneau.log
docs/preuves/D363/neutralisation/r65-journaux/S-1-section.log
docs/preuves/D363/neutralisation/r65-journaux/S-2-panneau.log
docs/preuves/D363/neutralisation/r65-journaux/S-2-section.log
docs/preuves/D363/neutralisation/r65-journaux/V-1-panneau.log
docs/preuves/D363/neutralisation/r65-journaux/V-2-panneau.log
docs/preuves/D363/neutralisation/r65-journaux/V-3-panneau.log
docs/preuves/D363/neutralisation/r65-journaux/V-4-panneau.log
docs/preuves/D363/neutralisation/r65-journaux/V-5-panneau.log
docs/preuves/D363/neutralisation/r65-journaux/V-6-panneau.log
docs/preuves/D363/neutralisation/r65-journaux/V-7-panneau.log
docs/preuves/D363/neutralisation/r65-journaux/V-8-panneau.log
docs/preuves/D363/neutralisation/r65-journaux/V-9-panneau.log
docs/preuves/D363/neutralisation/r65-journaux/X-1-e2e-r65.log
docs/preuves/D363/neutralisation/r65-journaux/X-2-e2e-r65.log
docs/preuves/D363/neutralisation/r65-journaux/X-3-e2e-r65.log
docs/preuves/D363/neutralisation/r65-journaux/X-4-e2e-r65.log
docs/preuves/D363/neutralisation/r65-journaux/prevol-a3.log
docs/preuves/D363/neutralisation/r65-journaux/prevol-e2e-r65.log
docs/preuves/D363/neutralisation/r65-journaux/prevol-panneau.log
docs/preuves/D363/neutralisation/r65-journaux/prevol-pur.log
docs/preuves/D363/neutralisation/r65-journaux/prevol-section.log
docs/preuves/D363/neutralisation/touchees/_index.txt
docs/preuves/D363/neutralisation/touchees/adm2-int-e2e.log
docs/preuves/D363/neutralisation/touchees/lanceur.log
docs/preuves/D363/neutralisation/touchees/lanceur/neutralize-r38.py.log
docs/preuves/D363/neutralisation/touchees/r33-int.log
docs/preuves/D363/neutralisation/touchees/r39-int.log
docs/preuves/D363/neutralisation/touchees/r58-int.log
docs/preuves/D363/neutralisation/touchees/r61-e2e.log
docs/preuves/D363/neutralisation/touchees/r62-e2e.log
docs/preuves/D363/neutralisation/touchees/r63-e2e.log
docs/preuves/D363/neutralisation/touchees/r64-e2e.log
docs/preuves/D363/portes/ARRET
docs/preuves/D363/portes/FIN
docs/preuves/D363/portes/_index.txt
docs/preuves/D363/portes/build.txt
docs/preuves/D363/portes/echec-r62-passe-2.md
docs/preuves/D363/portes/etat-machine-pendant.txt
docs/preuves/D363/portes/lint.txt
docs/preuves/D363/portes/test-e2e-passe-2-etat.txt
docs/preuves/D363/portes/test-e2e-passe-2.txt
docs/preuves/D363/portes/test-e2e-passe-3-etat.txt
docs/preuves/D363/portes/test-e2e-passe-3.txt
docs/preuves/D363/portes/test-e2e-passe-4-etat.txt
docs/preuves/D363/portes/test-e2e-passe-4.txt
docs/preuves/D363/portes/test-e2e.txt
docs/preuves/D363/portes/test-int.txt
docs/preuves/D363/portes/test.txt
docs/preuves/D363/portes/typecheck.txt
```

**Extension 4** (01/12/2026) — commitée SEULE, avant le fichier qu'elle couvre. L'outil de la passe D277 (ce que le lot rend FAUX, ce qu'il rend PERMIS, sur le texte aplati des fichiers d'autorité), pour que la pièce `passe-d277.txt` se REJOUE.

```
docs/preuves/D363/neutralisation/construction/passe-d277.py
```

