# D367 — rang 69 — table d'ouverture

Lot : **un « Accepter » refusé garde son message à l'écran (LD-13)**. Dans la liste des demandes de l'application Pro, quand un geste sur une demande (accepter, refuser, annuler) échoue, son message reste **près de cette demande** après la relecture de la liste, jusqu'au geste suivant sur elle ou jusqu'à ce qu'elle quitte la liste ; une relecture réussie n'efface plus un échec ; le refus de capacité de D362 garde son comportement. **`apps/pro` seulement** (consigne, R-1). Lot de **CODE** : il compte (D283), compteur POUR MÉMOIRE **QUARANTE-SEPT → QUARANTE-HUIT**. Méthode **NORMALE** (consigne, R-2) : pas de modes de défaillance obligatoires ; les rouges avant le code ; ni session B, ni certification.

## A. Le départ

- **SHA de départ** : `85425465558e203c89907ae3b302a48b7dd81383` (clôture de D366). `HEAD` = `origin/main` après `git fetch` (les deux sur ce SHA), arbre propre (`git status --porcelain` : 0 ligne), aucun stash (0), branche `main`.
- **Numéro** : D367, pris en lisant le registre de `ZWADJ_CONTINUITE.md` (lignes `^| D[0-9]+ |` : 321, dernier : D366 ; 33 732 lignes parcourues). Compte sur le texte APLATI des quatre fichiers d'autorité (`ZWADJ_CONTINUITE.md`, `ZWADJ_BACKLOG.md`, `AGENTS.md`, `CLAUDE.md`), calibré sur les cas connus : `D366` rend `[164, 15, 11, 0]` et `D365` rend `[188, 17, 14, 0]` (le motif voit) ; `D367` rend `[0, 0, 0, 0]` ; `S-374` rend `[7, 0, 1, 0]` ; `S-375` rend `[0, 0, 0, 0]` ; `r69` et `R69` rendent `[0, 0, 0, 0]` ; caractères aplatis examinés : 5 456 629. **S-375** est le premier numéro de décision de la session.
- **Reprise (consigne, § 0), relevée avant toute écriture** : rang 68 CLOS SUR LE CODE (D366) ; compteur POUR MÉMOIRE QUARANTE-SEPT ; « RANG 69 : EN ATTENTE DE CADRAGE DU RELECTEUR » ; `origin/main` = `8542546` ; périmètre de D366 relu dans `git` (`28dfc0e..8542546`, hors `docs/preuves/` : 6 fichiers d'`apps/api`, 2 de `packages/api-client` dont chaque ligne changée est un commentaire, `e2e/specs/r68-accepter-heure-ecran.e2e.ts` ajoutée, `neutralisation/neutralize-r61.py`, `r62`, `r63`, `r64`, `r66`, `r67`, `r68`, les trois `.md` d'autorité ; rien dans `packages/types`, `packages/ui` ni les migrations ; aucune e2e existante modifiée) ; portes relues dans la section D366 et ses index (API 1 797, Pro 1 361, client 583, intégration 1 053, e2e 131 passés + 1 ignoré, deux passes, codes 0) : **aucun écart**. Lus : `CLAUDE.md` et `AGENTS.md` (importés), la section D366 et son état de clôture, l'entrée LD-13 du backlog, `docs/preuves/D366/construction/e1-trace-reseau.txt`, `apps/pro/src/venues/booking-requests-section.tsx` (la fonction `run`).
- **Poste à l'ouverture** (04/12/2026, heure du poste) : sur secteur (100 %), RAM libre 5 831 Mo, `chrome` 0, `headless_shell` 0, aucun processus `node`, Docker 29.9.3, `zwadj-db` « Up 5 days », Node v22.23.5, pnpm 10.34.4, Python 3.15.2. **Sur batterie : AUCUNE commande du lot** (consigne, § 0).
- **Veille** : `docs/preuves/D361/neutralisation/construction/tenir-eveille.ps1` rejoué tel quel (requête limitée à UN processus, aucun réglage d'alimentation modifié), permis aux conditions de S-338 ; à arrêter et vérifier arrêté à la fin.
- **Ce que la consigne décide** (texte complet dans `consigne.md`) : **1 a** — rang 69 = ce lot, avant L36-4e (candidat du rang 70) ; **1 b** — S-369 à S-374 ratifiées par adoption ; **1 c** — ce que Ko verra ; **R-1** `apps/pro` seul, textes réemployés d'abord, un besoin serveur = arrêt ; **R-2** méthode normale ; **R-3** le message tient à la demande, annoncé au lecteur d'écran, le refus de capacité inchangé ; **R-4** les rouges d'abord, unitaires et e2e (la spec `r68` n'est pas modifiée) ; **R-5** hors lot.
- **Base de développement de Ko** : aucune lecture, aucune écriture. L'e2e travaille sur `zwadj_e2e`, `test:int` sur `zwadj_test`, jetables. **Aucun `.env` n'est lu ni modifié.**
- **Ordre des commits de ce lot** (D328, D334 ; consigne, § 3) : (1) **ce fichier, SEUL** ; (2) la consigne en pièce, la règle des portes (commitée AVANT toute passe), la lecture adverse, l'audit de secrets « a » et son tri — **avant tout `.md` d'autorité** ; (3) **les tests du lot et les pièces de leurs rouges** (empreinte sha256 de chaque fichier de test joué) — AVANT le premier commit de code (D334, 5) ; (4) le code ; (5) le harnais `neutralize-r69.py` ; (6) les extensions, chacune en commit propre AVANT les fichiers qu'elle couvre ; (7) les pièces des campagnes et des portes ; (8) les gestes de Ko et les trois fichiers d'autorité, **les arbitrages de Ko en première écriture**, la table recopiée à l'identique ; (9) la sortie du contrôle de fin de lot ; push puis fetch, local = `origin/main`.
- **Règle d'arrêt** : un écart à la reprise ⇒ arrêt (aucun) ; **un besoin serveur** (`apps/api`, `packages/types`, `packages/api-client`, `packages/ui`, une migration) ⇒ arrêt, rapport (R-1) ; **poste sur batterie ⇒ aucune commande du lot**.
- **Écrit pour ne pas se lire comme tenu** : cette table dit ce que le lot **prévoit** de toucher. Elle ne dit pas qu'une garde mord ni qu'une mesure a eu lieu : chacun se **mesure** et se rapporte avec ses chiffres.

## B. Les fichiers de CE lot — chemins COMPLETS

**Le code** :

```
apps/pro/src/venues/booking-requests-section.tsx
```

**Les tests du lot** (neufs, écrits AVANT le code ; leurs rouges versés avant le premier commit de code) et l'e2e :

```
apps/pro/src/venues/booking-requests-refusal.test.tsx
e2e/specs/r69-refus-visible.e2e.ts
```

**Le harnais du lot** (D272) :

```
neutralisation/neutralize-r69.py
```

**Les pièces de preuve de ce lot** (`docs/preuves/D367/`, exemptées du compteur par D292) :

```
docs/preuves/D367/table-ouverture.md
docs/preuves/D367/consigne.md
docs/preuves/D367/regle-portes.md
docs/preuves/D367/lecture-adverse/lecture-adverse.md
docs/preuves/D367/audit-secrets-d367a.txt
docs/preuves/D367/tri-audit-d367a.txt
docs/preuves/D367/scenarios-ko.md
docs/preuves/D367/passe-d277.txt
docs/preuves/D367/controle-fin-de-lot.txt
```

**Les trois fichiers d'autorité** (écrits en dernier) :

```
ZWADJ_CONTINUITE.md
ZWADJ_BACKLOG.md
AGENTS.md
```

## C. Fichiers CONDITIONNELS — chacun avec sa condition (le rapport dit lesquels existent)

- **`packages/i18n/messages/fr.json`** et **`packages/i18n/messages/ar.json`** : **condition** — aucun texte existant ne convient (R-1 : réemploi d'abord). Attendu : aucun.
- **`apps/pro/src/venues/booking-requests-section.test.tsx`**, **`apps/pro/src/venues/request-scope.test.tsx`**, **`apps/pro/src/venues/a3-unexpected-responses.test.tsx`**, **`apps/pro/src/staff/staff-capability-refusal.test.tsx`** et tout autre **test EXISTANT** que le code rendrait faux : **condition** — la correction est déclarée (empreinte avant / après, motif) et le chemin complet ajouté par une extension AVANT son commit. Attendu : aucun.
- **Un harnais EXISTANT désigné par `lancer-touchees.py`**, ou dont une ancre ou un titre est périmé par ce lot : **condition** — il est déclaré par son **chemin complet** dans une extension, **dès sa désignation ou sa découverte** (règle de Ko, rang 62, 1 b) et AVANT son commit, et rejoué EN ENTIER.
- **`docs/preuves/D367/rouges/`**, **`docs/preuves/D367/construction/`**, **`docs/preuves/D367/neutralisation/`**, **`docs/preuves/D367/portes/`**, **`docs/preuves/D367/outils/`**, les audits de secrets et leurs tris au-delà du premier, **`docs/preuves/D367/corrections-tests-apres-rouges.txt`** : **condition** — ils existent quand la mesure qui les produit a eu lieu ; les noms exacts se relèvent à l'écriture et la table est étendue AVANT leur commit. Journaux **masqués** : les jetons par `docs/preuves/D355/neutralisation/masquer-jetons.py`, le nom d'utilisateur par `docs/preuves/D360/masquage/masquer-utilisateur.py`, rejoués tels quels (via `docs/preuves/D361/outils/verser-pieces.py`).
- **`docs/preuves/D367/intermittence/`** : **condition** — l'intermittence d'amorçage des tests d'intégration (D355) revient ; la trace complète de la première occurrence est versée.

## D. Ce que cette table NE déclare PAS

- **`apps/api/`, `apps/client/`, `packages/types/`, `packages/ui/`, `packages/api-client/`, toute migration** : interdits (R-1).
- **`apps/pro/src/venues/visits-section.tsx`** : hors lot (la consigne vise la liste des demandes) ; un défaut croisé se rapporte au backlog.
- **La spec `e2e/specs/r68-accepter-heure-ecran.e2e.ts`** : non modifiée (R-4, S-372 revue).
- **L36-4e** (candidat du rang 70), **L36-3c** (dont ME-15), **la phrase de « Ma salle »** (geste 10 de D365), **les trois limites écrites par D366 au backlog**, **les couleurs de la légende**, **le mode lecture de la fiche de salle**, **`r62`** (PIN = port), **le nom d'utilisateur dans les sorties d'audit** (R-5).
- **La base de développement de Ko**, tout fichier `.env`.

## Extensions de la table

**Extension 1** (04/12/2026) — commitée SEULE, avant les fichiers qu'elle couvre. Les pièces des rouges contre le code d'avant : les deux scripts (jeu et lecture), les quatre sorties masquées, leur classement et la lecture.

```
docs/preuves/D367/rouges/jouer-rouges.py
docs/preuves/D367/rouges/lire-rouges.py
docs/preuves/D367/rouges/avant-pro.txt
docs/preuves/D367/rouges/avant-existants.txt
docs/preuves/D367/rouges/avant-e2e.txt
docs/preuves/D367/rouges/avant-e2e-existant.txt
docs/preuves/D367/rouges/lecture-rouges.txt
docs/preuves/D367/rouges/lecture-des-rouges.md
```

**Extension 2** (04/12/2026) — commitée SEULE, avant les fichiers qu'elle couvre. Les tests unitaires du lot CORRIGÉS après leurs rouges (le faux serveur rendait le même objet liste à chaque lecture : vu à la découverte du harnais) : la note de correction avec les empreintes avant et après, les rouges des tests corrigés rejoués contre le code d'avant et leur lecture.

```
docs/preuves/D367/corrections-tests-apres-rouges.txt
docs/preuves/D367/rouges/avant-corrige-pro.txt
docs/preuves/D367/rouges/lecture-rouges-corrige.txt
```

**Extension 3** (04/12/2026) — commitée SEULE, avant les fichiers qu'elle couvre. La construction de `neutralisation/neutralize-r69.py` : l'assembleur (copie du lecteur et de la boucle de `r68`, contrôle R-1 borné à la plage close `8542546..33683d0`), son en-tête, ses cibles avant et après titrage, le script qui y pose les titres relevés et les sorties des deux découvertes (masquées : la première a montré la faiblesse des tests corrigée par l'extension 2).

```
docs/preuves/D367/neutralisation/construction/assembler-r69.py
docs/preuves/D367/neutralisation/construction/r69-entete.py
docs/preuves/D367/neutralisation/construction/r69-cibles.avant-titres.py
docs/preuves/D367/neutralisation/construction/r69-cibles.py
docs/preuves/D367/neutralisation/construction/titres-r69.py
docs/preuves/D367/neutralisation/construction/decouverte-1.txt
docs/preuves/D367/neutralisation/construction/decouverte.txt
```

**Extension 4** (04/12/2026) — commitée SEULE, avant les fichiers qu'elle couvre. Les campagnes DÉSIGNÉES par `lancer-touchees.py 85425465558e203c89907ae3b302a48b7dd81383 --liste` sur le commit du harnais (4 sur 83 : `r26`, `r42`, `r64`, `r69` ; exactement la prédiction de la règle), déclarées dès leur désignation, avec le pilote qui les joue.

```
neutralisation/neutralize-r26.py
neutralisation/neutralize-r42.py
neutralisation/neutralize-r64.py
docs/preuves/D367/neutralisation/construction/jouer-campagnes-r69.sh
```

**Extension 5** (04/12/2026) — commitée SEULE, avant les fichiers qu'elle couvre. Les pièces des campagnes d'après le code (les journaux de chaque mutation de `r69` compris) et des six portes avec la seconde passe e2e, leurs trois scripts, l'audit de secrets « b » et son tri, et les scripts de la passe D277 et du contrôle de fin de lot.

```
docs/preuves/D367/neutralisation/_index.txt
docs/preuves/D367/neutralisation/r69-e2e.txt
docs/preuves/D367/neutralisation/r64-e2e.txt
docs/preuves/D367/neutralisation/r26-e2e.txt
docs/preuves/D367/neutralisation/r42-int.txt
docs/preuves/D367/neutralisation/designation.txt
docs/preuves/D367/neutralisation/empreintes-harnais-avant.txt
docs/preuves/D367/neutralisation/empreintes-harnais-apres.txt
docs/preuves/D367/neutralisation/r69-journaux/M-1-pro.txt
docs/preuves/D367/neutralisation/r69-journaux/M-10-pro.txt
docs/preuves/D367/neutralisation/r69-journaux/M-2-pro.txt
docs/preuves/D367/neutralisation/r69-journaux/M-3-pro.txt
docs/preuves/D367/neutralisation/r69-journaux/M-4-pro.txt
docs/preuves/D367/neutralisation/r69-journaux/M-5-pro.txt
docs/preuves/D367/neutralisation/r69-journaux/M-6-pro.txt
docs/preuves/D367/neutralisation/r69-journaux/M-7-pro.txt
docs/preuves/D367/neutralisation/r69-journaux/M-8-pro.txt
docs/preuves/D367/neutralisation/r69-journaux/M-9-pro.txt
docs/preuves/D367/neutralisation/r69-journaux/P-1-partition.txt
docs/preuves/D367/neutralisation/r69-journaux/X-1-e2e-r69.txt
docs/preuves/D367/neutralisation/r69-journaux/X-2-e2e-r69.txt
docs/preuves/D367/neutralisation/r69-journaux/prevol-e2e-r69.txt
docs/preuves/D367/neutralisation/r69-journaux/prevol-partition.txt
docs/preuves/D367/neutralisation/r69-journaux/prevol-pro.txt
docs/preuves/D367/portes/_index.txt
docs/preuves/D367/portes/typecheck.txt
docs/preuves/D367/portes/lint.txt
docs/preuves/D367/portes/test.txt
docs/preuves/D367/portes/build.txt
docs/preuves/D367/portes/test-int.txt
docs/preuves/D367/portes/test-e2e.txt
docs/preuves/D367/portes/etat-machine-pendant.txt
docs/preuves/D367/portes/FIN.txt
docs/preuves/D367/portes/_index-seconde.txt
docs/preuves/D367/portes/test-e2e-seconde.txt
docs/preuves/D367/portes/etat-machine-seconde.txt
docs/preuves/D367/neutralisation/construction/jouer-campagnes-r69.sh
docs/preuves/D367/neutralisation/construction/jouer-portes-r69.sh
docs/preuves/D367/neutralisation/construction/verser-tout-r69.sh
docs/preuves/D367/audit-secrets-d367b.txt
docs/preuves/D367/tri-audit-d367b.txt
docs/preuves/D367/outils/passe-d277.py
docs/preuves/D367/outils/controle-fin-de-lot.py
```
