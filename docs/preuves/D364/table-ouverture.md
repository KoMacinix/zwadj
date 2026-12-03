# D364 — rang 66 — table d'ouverture

Lot : **ce qu'une case du Calendrier montre — chaque créneau, pas seulement « le pire » ; et la MESURE, sans code, de la règle « une journée = ses créneaux qui commencent ce jour-là » (R-6).** Dans `apps/pro` seulement (et les deux catalogues) : chaque case de la grille du mois porte une petite marque par créneau du jour, dans l'ordre des créneaux, de la couleur de son état ; la case entière n'est colorée que si tous ses créneaux ont le même état ; le texte pour lecteur d'écran nomme chaque créneau et son état. **Aucune ligne d'`apps/api`, de `packages/types`, de `packages/api-client` ni de `packages/ui`, aucune migration, aucun contrat d'API neuf** (consigne, R-1). Lot de **CODE** : il compte (D283), compteur POUR MÉMOIRE **QUARANTE-QUATRE → QUARANTE-CINQ**. Méthode **NORMALE**, forme C (comme D363).

## A. Le départ

- **SHA de départ** : `7cb68e6b1ee1a6801b7ef345de7cf6cbd9c62d70` (clôture de D363). `HEAD` = `origin/main` après `git fetch` (les deux sur ce SHA), arbre propre (`git status --porcelain` : 0 ligne), aucun stash (0), branche `main`.
- **Numéro** : D364, pris en lisant le registre de `ZWADJ_CONTINUITE.md` (lignes `^| D[0-9]* |` : 318, dernier : D363). Compte sur le texte APLATI des quatre fichiers d'autorité (`ZWADJ_CONTINUITE.md`, `ZWADJ_BACKLOG.md`, `AGENTS.md`, `CLAUDE.md`), calibré sur le cas connu : `D363` rend `[186, 15, 9, 0]` et `D362` rend `[264, 15, 10, 0]` (donc le motif voit) ; `D364` rend `[0, 0, 0, 0]` ; `S-356` rend `[7, 0, 1, 0]` (le dernier numéro de décision de la session de D363) ; `S-357` rend `[0, 0, 0, 0]` ; `r66` et `R66` rendent `[0, 0, 0, 0]` ; caractères aplatis examinés : 5 295 052. **S-357** est le premier numéro de décision de la session.
- **Reprise (consigne, § 0), relevée avant toute écriture** : rang 65 CLOS SUR LE CODE (D363) ; compteur POUR MÉMOIRE QUARANTE-QUATRE ; « RANG 66 : EN ATTENTE DE CADRAGE DU RELECTEUR » (candidat : L36-4e) ; `origin/main` = `7cb68e6` ; arbre propre, sans stash, sur `main` : **aucun écart**. Lus : `CLAUDE.md` et `AGENTS.md` (importés), la section D363 et son état de clôture, l'ordre des rangs, le registre, `apps/pro/src/venues/venue-calendar.tsx`, `calendar-page.tsx`, la grille et ses styles (`apps/pro/src/theme.css`, `packages/ui/styles.css`, `calendar-style.test.ts`), les tests du Calendrier et du parcours « Nouvelle réservation », les specs e2e qui lisent la grille, le patron de D363 (`table-ouverture.md`, `regle-portes.md`), et, pour la mesure R-6, `availability-engine.ts`, `availability-blocks.service.ts`, `booking-locks.prisma.ts`, `availability.service.ts`, `venues-public.service.ts`, la contrainte `bookings_no_overlap_accepted_confirmed` et `block-time.ts`.
- **Poste à l'ouverture** (03/12/2026, 00 h 32) : ⛔ **SUR BATTERIE** (`BatteryStatus` = 1, charge 81 %), RAM libre 6 505 Mo, `chrome` 0, `headless_shell` 0, aucun processus `node`, Docker 29.9.3 lancé (`zwadj-db` « Up 4 days »), ports 3001, 3100, 3101, 5173, 5273 et 5274 libres, Node v22.23.5, pnpm 10.34.4, Python 3.15.2. **Tant que le poste est sur batterie : aucun rouge, aucune mesure, aucune campagne, aucune porte** (R-9 de D340, D290) ; seules des écritures qui ne mesurent rien.
- **Ce que la consigne décide** (texte complet dans `consigne.md`) : **1 a** — rang 66 = ce lot, AVANT L36-4e (candidat du rang 68) ; **1 b** — S-346 à S-356 ratifiées par adoption (⚠ S-347 reste vraie aujourd'hui) ; **1 c** — les marques par créneau, la case colorée seulement si tous les créneaux ont le même état ; **1 d** — la règle « bloquer le 13 ne ferme que les créneaux qui commencent le 13 » est la réponse de Ko, **non mise en œuvre ici** ; **R-1** aucune ligne d'`apps/api` ni de `packages/types`, `packages/api-client`, `packages/ui`, aucune migration, aucun contrat neuf, un besoin serveur ⇒ ARRÊT ; **R-2** l'état d'un créneau vient du serveur ; **R-3** accessibilité (texte pour lecteur d'écran, marques `aria-hidden`, pas de CSS neuf au-delà des marques) ; **R-4** rouges d'abord, unitaires et e2e, les e2e existants verts sans modification ; **R-5** FR et AR sous la parité ; **R-6** la mesure de la règle, versée dans `regle-du-jour.md`, sans code ; **R-7** hors lot.
- **Base de développement de Ko** : aucune lecture, aucune écriture. `test:int` travaille sur `zwadj_test`, l'e2e et la mesure R-6 sur `zwadj_e2e`, jetables. **Aucun `.env` n'est lu ni modifié.**
- **Ordre des commits de ce lot** (D328, D334 ; consigne, § 3) : (1) **ce fichier, SEUL** ; (2) la consigne en pièce, la règle des portes (commitée AVANT toute passe), la sortie de la lecture adverse, les scénarios de Ko (forme C, avant le code), le premier audit de secrets et son tri — **avant tout `.md` d'autorité et avant tout code** ; (3) **les tests du lot et les pièces de leurs rouges** (empreinte sha256 de chaque fichier de test joué) — **AVANT le premier commit de code** ; (4) le code ; (5) la mesure R-6 et le harnais `neutralize-r66.py` ; (6) les extensions, chacune en commit propre AVANT les fichiers qu'elle couvre ; (7) les pièces des campagnes et des portes ; (8) les trois fichiers d'autorité, **les arbitrages de Ko en première écriture**, la table recopiée à l'identique ; (9) la sortie du contrôle de fin de lot ; push puis fetch, local = `origin/main`.
- **Règle d'arrêt** : un écart à la reprise ⇒ arrêt (aucun) ; **un besoin serveur (une ligne d'`apps/api`, une route, un contrat neuf, une migration) ⇒ arrêt, rapport** (R-1) ; **poste sur batterie ⇒ aucune porte, aucune campagne, aucun rouge** (R-9 de D340, D290).
- **Écrit pour ne pas se lire comme tenu** : cette table dit ce que le lot **prévoit** de toucher. Elle ne dit pas qu'une garde mord, que la grille est lisible à l'œil (regard de Ko), ni que la mesure R-6 a eu lieu : chacun se **mesure** et se rapporte avec ses chiffres.

## B. Les fichiers de CE lot — chemins COMPLETS

**Le code** (la grille du Calendrier ; les marques et la case mixte ; les deux catalogues) :

```
apps/pro/src/venues/venue-calendar.tsx
apps/pro/src/theme.css
packages/i18n/messages/fr.json
packages/i18n/messages/ar.json
```

**Les tests du lot** (écrits AVANT le code ; leurs rouges versés avant le premier commit de code) — les marques, la case et le texte pour lecteur d'écran dans les deux usages du composant (neuf) ; les gardes de feuille de style des marques et de la case mixte (ajoutées à un fichier existant, aucune assertion existante touchée) ; **une assertion existante adaptée** (le motif de nom « Soirée » du parcours « Nouvelle réservation », que le texte pour lecteur d'écran de R-3 rend ambigu : voir la lecture adverse) :

```
apps/pro/src/venues/calendar-marks.test.tsx
apps/pro/src/venues/calendar-style.test.ts
apps/pro/src/dashboard/walkin-journey.test.tsx
```

**L'e2e** (R-4) et le harnais de neutralisation (D272), **neufs** :

```
e2e/specs/r66-marques-calendrier.e2e.ts
neutralisation/neutralize-r66.py
```

**Les pièces de preuve de ce lot** (`docs/preuves/D364/`, exemptées du compteur par D292) :

```
docs/preuves/D364/table-ouverture.md
docs/preuves/D364/consigne.md
docs/preuves/D364/regle-portes.md
docs/preuves/D364/lecture-adverse/lecture-adverse.md
docs/preuves/D364/scenarios-ko.md
docs/preuves/D364/audit-secrets-d364a.txt
docs/preuves/D364/tri-audit-d364a.txt
docs/preuves/D364/arabe-a-relire.md
docs/preuves/D364/regle-du-jour.md
docs/preuves/D364/passe-d277.txt
docs/preuves/D364/controle-fin-de-lot.txt
```

**Les trois fichiers d'autorité** (écrits en dernier) :

```
ZWADJ_CONTINUITE.md
ZWADJ_BACKLOG.md
AGENTS.md
```

## C. Fichiers CONDITIONNELS — chacun avec sa condition (le rapport dit lesquels existent)

- **Un harnais EXISTANT désigné par `lancer-touchees.py`** : **condition** — une de ses ancres est périmée par le code du lot ; il est alors déclaré par son **chemin complet** dans une extension, **dès sa désignation** (règle de Ko, rang 62, 1 b) et AVANT son commit, avec l'ancre avant / après, et rejoué EN ENTIER. Estimation écrite AVANT le code : les campagnes qui lisent `venue-calendar.tsx`, `theme.css`, `walkin-journey.test.tsx`, `calendar-style.test.ts` ou les catalogues ; la liste exacte se relèvera sur l'arbre du lot.
- **Un test EXISTANT AUTRE que les deux nommés en B** que le code rendrait faux : **condition** — la correction est déclarée (empreinte avant / après, motif) et son chemin complet ajouté par une extension AVANT son commit. Attendu : aucun.
- **`docs/preuves/D364/mesures/`** (la mesure R-6 : l'instrument et sa sortie), **`docs/preuves/D364/rouges/`**, **`docs/preuves/D364/construction/`**, **`docs/preuves/D364/outils/`**, **`docs/preuves/D364/neutralisation/`**, **`docs/preuves/D364/portes/`**, les audits de secrets et leurs tris au-delà du premier, **`docs/preuves/D364/corrections-tests-apres-rouges.txt`** : **condition** — ils existent quand la mesure qui les produit a eu lieu ; les noms exacts se relèvent à l'écriture et la table est étendue AVANT leur commit. Journaux **masqués** : les jetons par `docs/preuves/D355/neutralisation/masquer-jetons.py`, le nom d'utilisateur par `docs/preuves/D360/masquage/masquer-utilisateur.py`, rejoués tels quels.
- **`docs/preuves/D364/intermittence/`** : **condition** — l'intermittence d'amorçage des tests d'intégration (D355) revient ; la trace complète de la première occurrence est versée.

## D. Ce que cette table NE déclare PAS

- **`apps/api/`, `packages/types/`, `packages/api-client/`, `packages/ui/`, toute migration** : interdits (R-1).
- **La règle « une journée = ses créneaux qui commencent ce jour-là »** : aucune ligne (1 d, R-6) ; **L36-4e** (candidat du rang 68), **L36-3c** (dont ME-15), **le mode lecture de la fiche de salle**, **`staff-lock.test.tsx`**, **le masquage du nom d'utilisateur dans les sorties d'audit** (backlog), **l'intermittence de `r62`** (un PIN tiré égal au port 5273 ; la piste s'écrit au backlog, la spec n'est pas modifiée).
- **La base de développement de Ko**, tout fichier `.env`.

## Extensions de la table

**Extension 1** (03/12/2026) — commitée SEULE, avant les fichiers qu'elle couvre. (a) Les pièces des ROUGES (D334, item 5 : elles entrent, avec les tests joués, dans un commit antérieur au premier commit de code) ; (b) la construction : le script qui APPLIQUE le code, les sources du harnais (en-tête, cibles, assembleur) ; (c) l'instrument de la mesure R-6 (la spec et sa configuration, hors de la suite).

```
docs/preuves/D364/rouges/jouer-rouges.py
docs/preuves/D364/rouges/lire-rouges.py
docs/preuves/D364/rouges/avant-existants.txt
docs/preuves/D364/rouges/avant-pro.txt
docs/preuves/D364/rouges/avant-e2e.txt
docs/preuves/D364/rouges/lecture-rouges.txt
docs/preuves/D364/rouges/lecture-des-rouges.md
docs/preuves/D364/construction/appliquer-code.py
docs/preuves/D364/neutralisation/construction/r66-entete.py
docs/preuves/D364/neutralisation/construction/r66-cibles.py
docs/preuves/D364/neutralisation/construction/assembler-r66.py
docs/preuves/D364/mesures/pieces/playwright.mesure.config.ts
docs/preuves/D364/mesures/pieces/regle-du-jour.mesure.ts
```

**Extension 2** (03/12/2026) — commitée SEULE, avant les fichiers qu'elle couvre. (a) La SORTIE masquée de la mesure R-6 ; (b) les CAPTURES des marques dans un vrai navigateur (une pièce, pas une porte) : l'instrument, sa configuration, sa sortie masquée et les trois images.

```
docs/preuves/D364/mesures/sortie-mesure.txt
docs/preuves/D364/navigateur/playwright.capture.config.ts
docs/preuves/D364/navigateur/marques.capture.ts
docs/preuves/D364/navigateur/sortie-captures.txt
docs/preuves/D364/navigateur/calendrier-fr-1280.png
docs/preuves/D364/navigateur/calendrier-ar-360.png
docs/preuves/D364/navigateur/calendrier-fr-1280-sombre.png
```

**Extension 3** (03/12/2026) — commitée SEULE, avant le fichier qu'elle couvre. La sortie MASQUÉE de la découverte du harnais (27 cibles, d'où les titres attendus sont relevés ; remplis par `docs/preuves/D363/neutralisation/construction/remplir-titres.py` rejoué tel quel, les quatre titres du navigateur lus dans les journaux).

```
docs/preuves/D364/neutralisation/construction/decouverte.txt
```

**Extension 4** (03/12/2026) — commitée SEULE, avant les fichiers qu'elle couvre. Les pièces des CAMPAGNES (celle du lot : 27 gardes sur 27, et les campagnes touchées que `lancer-touchees.py` désigne sur `7cb68e6` : 15 sur 80, la quinzième étant celle du lot — toutes mordues) et des PORTES (les six à 0 dès la première passe, puis la seconde passe e2e verte), les scripts qui les ont produites, le deuxième audit de secrets et son tri, l'outil de la passe D277. Journaux MASQUÉS par `docs/preuves/D361/outils/verser-pieces.py`, rejoué tel quel (le script des portes aussi : il porte le chemin du poste) ; les noms des pièces versées ont été relevés sur l'arbre (`git status --porcelain --untracked-files=all`), pas écrits à la main : 64 fichiers, plus 3 nommés d'avance.

```
docs/preuves/D364/neutralisation/campagne-r66.txt
docs/preuves/D364/neutralisation/construction/jouer-campagnes.sh
docs/preuves/D364/neutralisation/construction/jouer-portes.sh.txt
docs/preuves/D364/neutralisation/construction/verser-tout.sh
docs/preuves/D364/neutralisation/empreintes-harnais-apres-campagnes.txt
docs/preuves/D364/neutralisation/empreintes-harnais-avant-campagnes.txt
docs/preuves/D364/neutralisation/r66-journaux/C-1-marques.log
docs/preuves/D364/neutralisation/r66-journaux/C-2-marques.log
docs/preuves/D364/neutralisation/r66-journaux/C-3-marques.log
docs/preuves/D364/neutralisation/r66-journaux/C-4-marques.log
docs/preuves/D364/neutralisation/r66-journaux/K-1-marques.log
docs/preuves/D364/neutralisation/r66-journaux/K-2-marques.log
docs/preuves/D364/neutralisation/r66-journaux/M-1-marques.log
docs/preuves/D364/neutralisation/r66-journaux/M-2-marques.log
docs/preuves/D364/neutralisation/r66-journaux/M-3-marques.log
docs/preuves/D364/neutralisation/r66-journaux/M-4-marques.log
docs/preuves/D364/neutralisation/r66-journaux/M-5-marques.log
docs/preuves/D364/neutralisation/r66-journaux/M-6-marques.log
docs/preuves/D364/neutralisation/r66-journaux/S-1-style.log
docs/preuves/D364/neutralisation/r66-journaux/S-2-style.log
docs/preuves/D364/neutralisation/r66-journaux/S-3-style.log
docs/preuves/D364/neutralisation/r66-journaux/S-4-style.log
docs/preuves/D364/neutralisation/r66-journaux/S-5-style.log
docs/preuves/D364/neutralisation/r66-journaux/T-1-marques.log
docs/preuves/D364/neutralisation/r66-journaux/T-2-marques.log
docs/preuves/D364/neutralisation/r66-journaux/T-3-marques.log
docs/preuves/D364/neutralisation/r66-journaux/T-4-marques.log
docs/preuves/D364/neutralisation/r66-journaux/T-5-marques.log
docs/preuves/D364/neutralisation/r66-journaux/T-6-marques.log
docs/preuves/D364/neutralisation/r66-journaux/X-1-e2e-r66.log
docs/preuves/D364/neutralisation/r66-journaux/X-2-e2e-r66.log
docs/preuves/D364/neutralisation/r66-journaux/X-3-e2e-r66.log
docs/preuves/D364/neutralisation/r66-journaux/X-4-e2e-r66.log
docs/preuves/D364/neutralisation/r66-journaux/prevol-e2e-r66.log
docs/preuves/D364/neutralisation/r66-journaux/prevol-marques.log
docs/preuves/D364/neutralisation/r66-journaux/prevol-style.log
docs/preuves/D364/neutralisation/touchees/_index.txt
docs/preuves/D364/neutralisation/touchees/adm2-int-e2e.log
docs/preuves/D364/neutralisation/touchees/lanceur.log
docs/preuves/D364/neutralisation/touchees/lanceur/neutralize-act-plafonds.py.log
docs/preuves/D364/neutralisation/touchees/lanceur/neutralize-horloge.py.log
docs/preuves/D364/neutralisation/touchees/lanceur/neutralize-r32.py.log
docs/preuves/D364/neutralisation/touchees/lanceur/neutralize-r38.py.log
docs/preuves/D364/neutralisation/touchees/r33-int.log
docs/preuves/D364/neutralisation/touchees/r39-int.log
docs/preuves/D364/neutralisation/touchees/r49-e2e.log
docs/preuves/D364/neutralisation/touchees/r58-int.log
docs/preuves/D364/neutralisation/touchees/r61-e2e.log
docs/preuves/D364/neutralisation/touchees/r62-e2e.log
docs/preuves/D364/neutralisation/touchees/r63-e2e.log
docs/preuves/D364/neutralisation/touchees/r64-e2e.log
docs/preuves/D364/neutralisation/touchees/r65-e2e.log
docs/preuves/D364/portes/ARRET
docs/preuves/D364/portes/FIN
docs/preuves/D364/portes/_index.txt
docs/preuves/D364/portes/build.txt
docs/preuves/D364/portes/etat-machine-pendant.txt
docs/preuves/D364/portes/lint.txt
docs/preuves/D364/portes/test-e2e-passe-2-etat.txt
docs/preuves/D364/portes/test-e2e-passe-2.txt
docs/preuves/D364/portes/test-e2e.txt
docs/preuves/D364/portes/test-int.txt
docs/preuves/D364/portes/test.txt
docs/preuves/D364/portes/typecheck.txt
docs/preuves/D364/audit-secrets-d364b.txt
docs/preuves/D364/tri-audit-d364b.txt
docs/preuves/D364/neutralisation/construction/passe-d277.py
```
