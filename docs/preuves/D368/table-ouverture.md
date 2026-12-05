# D368 — rang 70 — table d'ouverture

Lot : **L36-4e, la gestion des membres (P9 du cadrage de D358)**. Dans la page Compte, section « Équipe », le **Manager seul** voit la liste de ses membres (nom, rôle, état, dernière connexion au fuseau d'Alger), crée un membre (le mot de passe temporaire montré UNE fois, avec son échéance), réinitialise et désactive derrière une boîte de confirmation, et change son propre mot de passe depuis sa ligne ; un échec de geste reste écrit près de la ligne (le patron de D367, porté par un helper partagé). **`apps/pro` et les catalogues FR et AR** (consigne, R-1) ; aucune ligne d'`apps/api`, de `packages/types`, de `packages/api-client`, de `packages/ui` ; aucune migration ; aucun contrat d'API neuf. Lot de **CODE** : il compte (D283), compteur POUR MÉMOIRE **QUARANTE-HUIT → QUARANTE-NEUF**. Méthode **NORMALE** (consigne, R-2), la **règle du secret** traitée comme une garde de sécurité : rouges d'abord et gardes au harnais pour chacun de ses points ; ni session B, ni certification.

## A. Le départ

- **SHA de départ** : `a95519c38164654cfe69f8c39410650d4bea6af0` (clôture de D367). `HEAD` = `origin/main` après `git fetch` (les deux sur ce SHA), arbre propre (`git status --porcelain` : 0 ligne), aucun stash (0), branche `main`.
- **Numéro** : D368, pris en lisant le registre de `ZWADJ_CONTINUITE.md` (lignes `^| D[0-9]+ |` : 322, dernier : D367 ; 34 001 lignes parcourues). Compte sur le texte APLATI des quatre fichiers d'autorité (`ZWADJ_CONTINUITE.md`, `ZWADJ_BACKLOG.md`, `AGENTS.md`, `CLAUDE.md`), calibré sur les cas connus : `D367` rend `[119, 8, 7, 0]` et `D366` rend `[186, 15, 13, 0]` (le motif voit) ; `D368` rend `[0, 0, 0, 0]` ; `S-381` rend `[7, 0, 1, 0]` ; `S-382` rend `[0, 0, 0, 0]` ; `r70` et `R70` rendent `[0, 0, 0, 0]` ; caractères aplatis examinés : 5 495 638. **S-382** est le premier numéro de décision de la session.
- **Reprise (consigne, § 0), relevée avant toute écriture** : rang 69 CLOS SUR LE CODE (D367) ; compteur POUR MÉMOIRE QUARANTE-HUIT ; « RANG 70 : EN ATTENTE DE CADRAGE DU RELECTEUR » ; `origin/main` = `a95519c` ; périmètre de D367 relu dans `git` (`8542546..a95519c`, hors `docs/preuves/` : `booking-requests-section.tsx`, son test neuf, `e2e/specs/r69-refus-visible.e2e.ts` AJOUTÉE, `neutralisation/neutralize-r69.py`, les trois `.md` d'autorité ; aucune e2e existante modifiée) ; portes relues dans la section D367 (API 1 797, Pro 1 379, client 583, api-client 82, intégration 1 053, e2e 133 passés + 1 ignoré, deux passes) : **aucun écart**. Lus : `CLAUDE.md` et `AGENTS.md` (importés), la section D367, son état de clôture, l'ordre des rangs et le registre ; `docs/preuves/D358/cadrage.md` en entier ; `docs/preuves/D361/scenarios-ko.md` ; `apps/pro/src/staff/` (fournisseur, formulaire de mot de passe, section « Équipe », écran du secret, boîte, erreurs, garde, entrée, table d'accès, gardes de source) ; `packages/api-client/src/staff-client.ts` ; en lecture seule, `packages/types/src/staff.ts` et le contrôleur, le service et le magasin des membres.
- **Poste à l'ouverture** (04/12/2026, heure du poste) : sur secteur (100 %), RAM libre 5 724 Mo, `chrome` 0, `headless_shell` 0, aucun processus `node`, Docker 29.9.3, `zwadj-db` « Up 5 days », Node v22.23.5, pnpm 10.34.4, Python 3.15.2, git 2.56.1. **Sur batterie : AUCUNE commande du lot** (consigne, § 0).
- **Veille** : `docs/preuves/D361/neutralisation/construction/tenir-eveille.ps1` rejoué tel quel (requête de 6 heures limitée à UN processus, aucun réglage d'alimentation modifié), permis aux conditions de S-338 ; à arrêter et vérifier arrêté à la fin.
- **Ce que la consigne décide** (texte complet dans `consigne.md`) : **1 a** — rang 70 = L36-4e ; **1 b** — S-375 à S-381 ratifiées par adoption ; **1 c** — la question de D367 : NON pour l'instant (backlog) ; **1 d** — ce que Ko verra ; **R-1** le périmètre, réemploi d'abord ; **R-2** méthode normale, la règle du secret en garde de sécurité ; **R-3** le serveur reste l'autorité, la liste est relue après chaque geste ; **R-4** les messages d'échec suivent D367, par un helper ; **R-5** les rouges d'abord, unitaires et e2e ; **R-6** textes FR et AR ; **R-7** hors lot.
- **Base de développement de Ko** : aucune lecture, aucune écriture. L'e2e travaille sur `zwadj_e2e`, `test:int` sur `zwadj_test`, jetables. **Aucun `.env` n'est lu ni modifié.**
- **Ordre des commits de ce lot** (D328, D334 ; consigne, § 3) : (1) **ce fichier, SEUL** ; (2) la consigne en pièce, la règle des portes (commitée AVANT toute passe), la lecture adverse, l'audit de secrets « a » et son tri — **avant tout `.md` d'autorité** ; (3) **les tests du lot et les pièces de leurs rouges** (empreinte sha256 de chaque fichier de test joué) — AVANT le premier commit de code (D334, 5) ; (4) le code ; (5) le harnais `neutralize-r70.py` et les ancres reportées de `r69` ; (6) les extensions, chacune en commit propre AVANT les fichiers qu'elle couvre ; (7) les pièces des campagnes et des portes ; (8) les gestes de Ko et les trois fichiers d'autorité, **les arbitrages de Ko en première écriture**, la table recopiée à l'identique ; (9) la sortie du contrôle de fin de lot ; push puis fetch, local = `origin/main`.
- **Règle d'arrêt** : un écart à la reprise ⇒ arrêt (aucun) ; **un besoin serveur** (`apps/api`, `packages/types`, `packages/api-client`, `packages/ui`, une migration) ⇒ arrêt, rapport (R-1) ; **poste sur batterie ⇒ aucune commande du lot**.
- **Écrit pour ne pas se lire comme tenu** : cette table dit ce que le lot **prévoit** de toucher. Elle ne dit pas qu'une garde mord ni qu'une mesure a eu lieu : chacun se **mesure** et se rapporte avec ses chiffres.

## B. Les fichiers de CE lot — chemins COMPLETS

**Le code** :

```
apps/pro/src/staff/staff-members.ts
apps/pro/src/staff/staff-members-section.tsx
apps/pro/src/staff/staff-team-section.tsx
apps/pro/src/staff/staff-layer-context.tsx
apps/pro/src/staff/staff-access.ts
apps/pro/src/staff/staff.css
apps/pro/src/lib/row-failures.tsx
apps/pro/src/venues/booking-requests-section.tsx
packages/i18n/messages/fr.json
packages/i18n/messages/ar.json
```

**Les tests du lot** (écrits AVANT le code ; leurs rouges versés avant le premier commit de code), leurs doubles, l'e2e, et la garde de source EXISTANTE dont les trois exemptions des membres tombent avec ce lot :

```
apps/pro/src/staff/staff-members.test.ts
apps/pro/src/staff/staff-members-section.test.tsx
apps/pro/src/staff/staff-members-source-guard.test.ts
apps/pro/src/test-support/staff-doubles.ts
apps/pro/src/staff/staff-access-source-guard.test.ts
e2e/specs/r70-gestion-membres.e2e.ts
```

**Le harnais du lot** (D272) et la campagne du rang 69, dont les ancres suivent le helper extrait de sa section :

```
neutralisation/neutralize-r70.py
neutralisation/neutralize-r69.py
```

**Les pièces de preuve de ce lot** (`docs/preuves/D368/`, exemptées du compteur par D292) :

```
docs/preuves/D368/table-ouverture.md
docs/preuves/D368/consigne.md
docs/preuves/D368/regle-portes.md
docs/preuves/D368/lecture-adverse/lecture-adverse.md
docs/preuves/D368/audit-secrets-d368a.txt
docs/preuves/D368/tri-audit-d368a.txt
docs/preuves/D368/scenarios-ko.md
docs/preuves/D368/arabe-a-relire.md
docs/preuves/D368/passe-d277.txt
docs/preuves/D368/controle-fin-de-lot.txt
```

**Les trois fichiers d'autorité** (écrits en dernier) :

```
ZWADJ_CONTINUITE.md
ZWADJ_BACKLOG.md
AGENTS.md
```

## C. Fichiers CONDITIONNELS — chacun avec sa condition (le rapport dit lesquels existent)

- **Tout test ou spec EXISTANT** que le code rendrait faux (par exemple `apps/pro/src/staff/staff-team-section.test.tsx`, `e2e/specs/r61-portillon-personnel.e2e.ts` à `r64-employe-capacites.e2e.ts`) : **condition** — la correction est déclarée (empreinte avant / après, motif) et le chemin complet ajouté par une extension AVANT son commit. Attendu : aucun.
- **Un harnais EXISTANT désigné par `lancer-touchees.py`**, ou dont une ancre ou un titre est périmé par ce lot : **condition** — il est déclaré par son **chemin complet** dans une extension, **dès sa désignation ou sa découverte** (règle de Ko, rang 62, 1 b) et AVANT son commit, et rejoué EN ENTIER.
- **`docs/preuves/D368/rouges/`**, **`docs/preuves/D368/mesures/`**, **`docs/preuves/D368/construction/`**, **`docs/preuves/D368/neutralisation/`**, **`docs/preuves/D368/portes/`**, **`docs/preuves/D368/outils/`**, les audits de secrets et leurs tris au-delà du premier, **`docs/preuves/D368/corrections-tests-apres-rouges.txt`** : **condition** — ils existent quand la mesure qui les produit a eu lieu ; les noms exacts se relèvent à l'écriture et la table est étendue AVANT leur commit. Journaux **masqués** : les jetons par `docs/preuves/D355/neutralisation/masquer-jetons.py`, le nom d'utilisateur par `docs/preuves/D360/masquage/masquer-utilisateur.py`, rejoués tels quels (via `docs/preuves/D361/outils/verser-pieces.py`). ⛔ **Aucun mot de passe temporaire n'entre dans une pièce** : le tri des audits le dit explicitement.
- **`docs/preuves/D368/intermittence/`** : **condition** — l'intermittence d'amorçage des tests d'intégration (D355) revient ; la trace complète de la première occurrence est versée.

## D. Ce que cette table NE déclare PAS

- **`apps/api/`, `apps/client/`, `packages/types/`, `packages/ui/`, `packages/api-client/`, toute migration** : interdits (R-1).
- **L36-3c** (dont ME-15), **la réactivation et le changement de rôle**, **l'écran admin du recours**, **le message « demande changée ailleurs »** (1 c), **la liste des visites**, **la phrase de « Ma salle »**, **les couleurs de la légende**, **`r62`** (PIN = port), **le nom d'utilisateur dans les sorties d'audit** (R-7).
- **`apps/pro/src/shell/pro-header.tsx`** : « Changer mon mot de passe » est déjà dans le menu (D359) ; le menu n'est pas modifié.
- **La base de développement de Ko**, tout fichier `.env`.

## Extensions de la table

(Aucune à l'ouverture. Chaque extension s'ajoute ici, en commit propre, AVANT les fichiers qu'elle couvre.)

**Extension 1** (04/12/2026) — commitée SEULE, avant les fichiers qu'elle couvre. Les pièces des rouges contre le code d'avant : les deux scripts (jeu et lecture), les quatre sorties masquées, le classement et la lecture.

```
docs/preuves/D368/rouges/jouer-rouges.py
docs/preuves/D368/rouges/lire-rouges.py
docs/preuves/D368/rouges/avant-pro.txt
docs/preuves/D368/rouges/avant-existants.txt
docs/preuves/D368/rouges/avant-e2e.txt
docs/preuves/D368/rouges/avant-e2e-existant.txt
docs/preuves/D368/rouges/lecture-rouges.txt
docs/preuves/D368/rouges/lecture-des-rouges.md
```

**Extension 2** (04/12/2026) — commitée SEULE, avant les fichiers qu'elle couvre. Deux tests du lot corrigés APRÈS leurs rouges (types seuls, vus au `typecheck`) : la note de correction avec les empreintes avant et après, les rouges des tests corrigés rejoués contre le code d'avant et leur lecture.

```
docs/preuves/D368/corrections-tests-apres-rouges.txt
docs/preuves/D368/rouges/corrige-pro.txt
docs/preuves/D368/rouges/corrige-e2e.txt
docs/preuves/D368/rouges/lecture-rouges-corrige.txt
```

**Extension 3** (04/12/2026) — commitée SEULE, avant les fichiers qu'elle couvre. Deux tests du lot corrigés une SECONDE fois, à la découverte du harnais (V-1 ne voyait pas une lecture partie au moment du verrou ; E-2 cherchait des champs que l'application masquée porte aussi) : les rouges des tests corrigés rejoués contre le code d'avant et leur lecture. La note de correction est celle de l'extension 2, complétée.

```
docs/preuves/D368/rouges/corrige2-pro.txt
docs/preuves/D368/rouges/corrige2-e2e.txt
docs/preuves/D368/rouges/lecture-rouges-corrige2.txt
```

**Extension 4** (04/12/2026) — commitée SEULE, avant les fichiers qu'elle couvre. Les campagnes DÉSIGNÉES par `lancer-touchees.py a95519c38164654cfe69f8c39410650d4bea6af0 --liste` sur le commit du harnais `f33bb92` (16 sur 84 : exactement la prédiction de la règle des portes), déclarées dès leur désignation — `r63` porte en plus une ancre périmée vue par `verifier-mutations.py` (S-15 : la carte du Manager tient à `accessRole`), reportée —, avec la construction de `r70` (assembleur, en-tête, cibles avant et après titrage, titrage, les deux reports d'ancres, les deux découvertes masquées) et le pilote des campagnes.

```
neutralisation/neutralize-adm2.py
neutralisation/neutralize-r26.py
neutralisation/neutralize-r33.py
neutralisation/neutralize-r38.py
neutralisation/neutralize-r39.py
neutralisation/neutralize-r42.py
neutralisation/neutralize-r58.py
neutralisation/neutralize-r61.py
neutralisation/neutralize-r62.py
neutralisation/neutralize-r63.py
neutralisation/neutralize-r64.py
neutralisation/neutralize-r65.py
neutralisation/neutralize-r66.py
neutralisation/neutralize-r67.py
docs/preuves/D368/neutralisation/construction/assembler-r70.py
docs/preuves/D368/neutralisation/construction/r70-entete.py
docs/preuves/D368/neutralisation/construction/r70-cibles.avant-titres.py
docs/preuves/D368/neutralisation/construction/r70-cibles.py
docs/preuves/D368/neutralisation/construction/titres-r70.py
docs/preuves/D368/neutralisation/construction/reporter-ancres-r69.py
docs/preuves/D368/neutralisation/construction/reporter-ancre-r63.py
docs/preuves/D368/neutralisation/construction/decouverte-1.txt
docs/preuves/D368/neutralisation/construction/decouverte-2.txt
docs/preuves/D368/neutralisation/construction/jouer-campagnes-r70.sh
```

**Extension 5** (05/12/2026) — commitée SEULE, avant les fichiers qu'elle couvre. Les pièces des seize campagnes d'après le code et de leurs journaux, des six portes avec la seconde passe e2e (toutes masquées), la sonde LA-6 et sa lecture, l'audit de secrets « b » et son tri, le contrôle « aucun mot de passe temporaire » et sa sortie, les scripts de la passe D277 et du contrôle de fin de lot, et les deux pilotes de cette étape.

```
docs/preuves/D368/neutralisation/_index.txt
docs/preuves/D368/neutralisation/r70-e2e.txt
docs/preuves/D368/neutralisation/r69-e2e.txt
docs/preuves/D368/neutralisation/r63-e2e.txt
docs/preuves/D368/neutralisation/r64-e2e.txt
docs/preuves/D368/neutralisation/r61-e2e.txt
docs/preuves/D368/neutralisation/r62-e2e.txt
docs/preuves/D368/neutralisation/r65-e2e.txt
docs/preuves/D368/neutralisation/r66-e2e.txt
docs/preuves/D368/neutralisation/r67-e2e.txt
docs/preuves/D368/neutralisation/r26-e2e.txt
docs/preuves/D368/neutralisation/adm2-e2e.txt
docs/preuves/D368/neutralisation/r33-int.txt
docs/preuves/D368/neutralisation/r38.txt
docs/preuves/D368/neutralisation/r39-int.txt
docs/preuves/D368/neutralisation/r42-int.txt
docs/preuves/D368/neutralisation/r58-int.txt
docs/preuves/D368/neutralisation/designation.txt
docs/preuves/D368/neutralisation/empreintes-harnais-avant.txt
docs/preuves/D368/neutralisation/empreintes-harnais-apres.txt
docs/preuves/D368/neutralisation/r70-journaux/A-1-acces.txt
docs/preuves/D368/neutralisation/r70-journaux/A-2-acces.txt
docs/preuves/D368/neutralisation/r70-journaux/C-1-membres.txt
docs/preuves/D368/neutralisation/r70-journaux/C-2-membres.txt
docs/preuves/D368/neutralisation/r70-journaux/C-3-membres.txt
docs/preuves/D368/neutralisation/r70-journaux/C-4-membres.txt
docs/preuves/D368/neutralisation/r70-journaux/C-5-membres.txt
docs/preuves/D368/neutralisation/r70-journaux/C-6-membres.txt
docs/preuves/D368/neutralisation/r70-journaux/F-1-membres.txt
docs/preuves/D368/neutralisation/r70-journaux/F-2-membres.txt
docs/preuves/D368/neutralisation/r70-journaux/F-3-membres.txt
docs/preuves/D368/neutralisation/r70-journaux/F-4-membres.txt
docs/preuves/D368/neutralisation/r70-journaux/G-1-membres.txt
docs/preuves/D368/neutralisation/r70-journaux/G-2-membres.txt
docs/preuves/D368/neutralisation/r70-journaux/G-3-membres.txt
docs/preuves/D368/neutralisation/r70-journaux/G-4-membres.txt
docs/preuves/D368/neutralisation/r70-journaux/G-5-membres.txt
docs/preuves/D368/neutralisation/r70-journaux/L-1-membres.txt
docs/preuves/D368/neutralisation/r70-journaux/L-10-membres.txt
docs/preuves/D368/neutralisation/r70-journaux/L-2-membres.txt
docs/preuves/D368/neutralisation/r70-journaux/L-3-membres.txt
docs/preuves/D368/neutralisation/r70-journaux/L-4-membres.txt
docs/preuves/D368/neutralisation/r70-journaux/L-4-pur.txt
docs/preuves/D368/neutralisation/r70-journaux/L-5-membres.txt
docs/preuves/D368/neutralisation/r70-journaux/L-5-pur.txt
docs/preuves/D368/neutralisation/r70-journaux/L-6-pur.txt
docs/preuves/D368/neutralisation/r70-journaux/L-7-pur.txt
docs/preuves/D368/neutralisation/r70-journaux/L-8-membres.txt
docs/preuves/D368/neutralisation/r70-journaux/L-9-membres.txt
docs/preuves/D368/neutralisation/r70-journaux/S-1-source.txt
docs/preuves/D368/neutralisation/r70-journaux/S-2-membres.txt
docs/preuves/D368/neutralisation/r70-journaux/S-3-gardes.txt
docs/preuves/D368/neutralisation/r70-journaux/S-3-membres.txt
docs/preuves/D368/neutralisation/r70-journaux/S-4-membres.txt
docs/preuves/D368/neutralisation/r70-journaux/S-4-source.txt
docs/preuves/D368/neutralisation/r70-journaux/S-5-membres.txt
docs/preuves/D368/neutralisation/r70-journaux/S-6-membres.txt
docs/preuves/D368/neutralisation/r70-journaux/S-7-pur.txt
docs/preuves/D368/neutralisation/r70-journaux/S-8-pur.txt
docs/preuves/D368/neutralisation/r70-journaux/S-9-membres.txt
docs/preuves/D368/neutralisation/r70-journaux/V-1-membres.txt
docs/preuves/D368/neutralisation/r70-journaux/V-2-membres.txt
docs/preuves/D368/neutralisation/r70-journaux/V-3-membres.txt
docs/preuves/D368/neutralisation/r70-journaux/V-4-membres.txt
docs/preuves/D368/neutralisation/r70-journaux/X-1-e2e-r70.txt
docs/preuves/D368/neutralisation/r70-journaux/X-2-e2e-r70.txt
docs/preuves/D368/neutralisation/r70-journaux/X-3-e2e-r70.txt
docs/preuves/D368/neutralisation/r70-journaux/X-4-e2e-r70.txt
docs/preuves/D368/neutralisation/r70-journaux/X-5-e2e-r70.txt
docs/preuves/D368/neutralisation/r70-journaux/prevol-acces.txt
docs/preuves/D368/neutralisation/r70-journaux/prevol-e2e-r70.txt
docs/preuves/D368/neutralisation/r70-journaux/prevol-gardes.txt
docs/preuves/D368/neutralisation/r70-journaux/prevol-membres.txt
docs/preuves/D368/neutralisation/r70-journaux/prevol-pur.txt
docs/preuves/D368/neutralisation/r70-journaux/prevol-source.txt
docs/preuves/D368/portes/_index.txt
docs/preuves/D368/portes/typecheck.txt
docs/preuves/D368/portes/lint.txt
docs/preuves/D368/portes/test.txt
docs/preuves/D368/portes/build.txt
docs/preuves/D368/portes/test-int.txt
docs/preuves/D368/portes/test-e2e.txt
docs/preuves/D368/portes/etat-machine-pendant.txt
docs/preuves/D368/portes/FIN.txt
docs/preuves/D368/portes/_index-seconde.txt
docs/preuves/D368/portes/test-e2e-seconde.txt
docs/preuves/D368/portes/etat-machine-seconde.txt
docs/preuves/D368/neutralisation/construction/jouer-portes-r70.sh
docs/preuves/D368/neutralisation/construction/verser-tout-r70.sh
docs/preuves/D368/mesures/sonde-la6.test.tsx
docs/preuves/D368/mesures/sonde-la6.txt
docs/preuves/D368/mesures/lecture-la6.md
docs/preuves/D368/audit-secrets-d368b.txt
docs/preuves/D368/tri-audit-d368b.txt
docs/preuves/D368/outils/chercher-temporaires.py
docs/preuves/D368/outils/chercher-temporaires.txt
docs/preuves/D368/outils/passe-d277.py
docs/preuves/D368/outils/controle-fin-de-lot.py
```
