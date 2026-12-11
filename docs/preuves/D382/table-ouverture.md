# D382 — rang 84 — table d'ouverture

Lot : **`neutralisation/lancer-campagnes.py` désigne les campagnes touchées par un lot COMMITÉ (une plage de commits) et par tout fichier qu'une campagne exécute ou mute** — y compris un `.py`, une spec e2e, un fichier de test donné relativement à son application, et la campagne elle-même quand son script a changé. Lot de CODE (outillage ; il compte, D283) : compteur POUR MÉMOIRE SOIXANTE ET UN → SOIXANTE-DEUX. Entrées de backlog traitées : « `lancer-campagnes.py` NE DÉSIGNE PAS LES CAMPAGNES D'UN LOT COMMITÉ NI CELLES QUE NOMME UN FICHIER `.py` » (D381, qui prolonge S-448 et S-501), « LE TRI DES CAMPAGNES TOUCHÉES EST AVEUGLE AUX FICHIERS `.py` », et « LE TEXTE DE S-530 N'EST ÉCRIT NULLE PART DANS LE DÉPÔT » (annotation de la section D380, consigne 1 c).

## A. Le départ
- **SHA de départ** : `117a692b963c792c8c193cef96b88d9ef40b4538` ; `origin/main` identique (vérifié après `git fetch`) ; branche `main` ; arbre propre ; 0 stash.
- **Numéro** : D382, pris en LISANT le registre (dernière ligne `^| D[0-9]+ |` : D381 ; dernier numéro de décision de la session précédente : S-543, donc les décisions de cette session commencent à S-544).
- **Poste à l'ouverture** (11/12/2026) : SECTEUR (`BatteryStatus` 2), RAM libre ≈ 8,0 Go, `chrome` 0, `headless_shell` 0 ; Docker Desktop **éteint** à l'ouverture (le démon ne répondait pas), lancé par la session ; `python3` est l'alias du Store et ne lance rien (S-540) : toutes les commandes de ce lot sont jouées par `python` (3.15.2).
- **Périmètre du rang 83 vérifié** (`git diff --name-only 0f011bf..117a692`, hors `docs/preuves/`) : `e2e/specs/d265-socket-perimee.e2e.ts`, `neutralisation/neutralize-r45.py` et les trois `.md` d'autorité ; `e2e/fixtures/harness.ts` et `e2e/playwright.config.ts` intacts : conforme à la consigne.
- **Ce que la consigne décide** (verbatim : `docs/preuves/D382/consigne.md`) : R-1 mesurer d'abord, sans rien modifier, sur les plages closes des rangs 79 à 83 ; R-2 la correction (`--plage <début>..<fin>`, détection des `.py`, des specs e2e et du script de la campagne, comportement sans option inchangé, `--tout` inchangé, compteur de fichiers examinés et plage lue imprimés) ; R-3 la preuve (les campagnes désignées à la main sont toutes retrouvées, calibration à deux bras, mutation de l'outil) ; R-4 les campagnes ne changent pas ; R-5 hors lot.
- **Règle d'arrêt** : un fichier d'`apps/` ou de `packages/` à modifier, une campagne `neutralisation/neutralize-*.py` à modifier, `e2e/fixtures/harness.ts`, `e2e/playwright.config.ts`, une migration, un contrat ⇒ ARRÊT ; sur batterie ⇒ aucune commande du lot ; un fichier hors de cette table au diff ⇒ arrêt, extension déclarée dans un commit SEUL, AVANT le commit du fichier qu'elle couvre.
- **Ordre des commits** : (1) ce fichier, SEUL ; (2) la consigne en pièce ; (3) la lecture adverse ; (4) la règle de la mesure et la règle des portes ; (5) l'instrument de la mesure d'avant et la calibration de l'outil écrite AVANT le code (les rouges) ; (6) la mesure d'avant et les rouges, versés AVANT le premier commit de code ; (7) le code de l'outil ; (8) les pièces d'après ; (9) le contrôle de fin de lot joué une première fois AVANT les écritures de clôture, puis l'arbitrage de Ko en première écriture d'autorité, seul ; (10) les écritures de clôture ; (11) le contrôle final, push, fetch, SHA local = SHA distant.

## B. Les fichiers de CE lot — chemins COMPLETS
```
docs/preuves/D382/table-ouverture.md
docs/preuves/D382/consigne.md
docs/preuves/D382/lecture-adverse/lecture-adverse.md
docs/preuves/D382/regle-mesure.md
docs/preuves/D382/regle-portes.md
neutralisation/lancer-campagnes.py
neutralisation/calibrer-lancer-campagnes.py
ZWADJ_CONTINUITE.md
ZWADJ_BACKLOG.md
AGENTS.md
CLAUDE.md
```
`neutralisation/lancer-campagnes.py` est LE code de l'outillage (lot de CODE) ; `neutralisation/calibrer-lancer-campagnes.py` est sa calibration (le test de l'outil, écrit avant lui) — son nom ne suit pas le motif `neutralize-*.py`, donc `lancer-campagnes.py` ne la prend pas pour une campagne (D272). `CLAUDE.md` et `AGENTS.md` ne reçoivent que l'annotation de R-4 (« sur le poste de Ko, `python` ; `python3` y est l'alias du Store ») et, pour `AGENTS.md`, l'entrée de chaîne du rang 84. Les pièces de mesure, les journaux, les audits, les portes et le contrôle de fin de lot entrent en extensions, chacune nommée par son chemin COMPLET et déclarée AVANT son commit (un préfixe ne compare rien).

## C. Interdits, jamais au diff
`e2e/fixtures/harness.ts`, `e2e/playwright.config.ts`, tout fichier sous `apps/` et `packages/`, tout `neutralisation/neutralize-*.py` (R-4 : les campagnes ne changent pas ; si l'une est touchée par ce lot, elle est JOUÉE, pas modifiée), toute migration.

## D. Écrit pour ne pas se lire comme tenu
Cette table dit ce que le lot **prévoit** de toucher. Elle ne dit ni que l'outil corrigé désigne les bonnes campagnes, ni que la liste « attendue » (celle que cinq sessions ont désignée à la main) est complète : c'est une désignation humaine, elle se confronte (R-1, R-3).

## E. Extension 1 (déclarée AVANT le commit des fichiers qu'elle couvre : l'instrument de la mesure d'avant, ses pièces, les rouges de la calibration, l'audit de secrets « a » et son tri). Chemins COMPLETS :
```
docs/preuves/D382/outils/mesure-avant.py
docs/preuves/D382/mesure-avant/etat-machine.txt
docs/preuves/D382/mesure-avant/attendus.txt
docs/preuves/D382/mesure-avant/non-vus-par-campagne.txt
docs/preuves/D382/mesure-avant/conclusion.md
docs/preuves/D382/rouges/calibration-contre-117a692.txt
docs/preuves/D382/rouges/empreintes.txt
docs/preuves/D382/audit-secrets-d382a.txt
docs/preuves/D382/tri-audit-d382a.txt
```
`docs/preuves/D382/outils/mesure-avant.py` est une PIÈCE (D291), jamais un instrument promu : il extrait l'outil de `117a692` par `git show`, n'exécute aucune campagne et n'écrit que sous `--sortie`. Les rouges sont la calibration `neutralisation/calibrer-lancer-campagnes.py` (section B) jouée contre l'outil de `117a692` : elle doit rougir, par une assertion lue, AVANT le premier commit de code.

## F. Extension 2 (déclarée AVANT le commit des fichiers qu'elle couvre : les instruments et les pièces d'APRÈS le code, l'audit de secrets « b » et son tri). Chemins COMPLETS :
```
docs/preuves/D382/outils/mesure-apres.py
docs/preuves/D382/outils/mesure-voisinage.py
docs/preuves/D382/outils/mutation-outil.py
docs/preuves/D382/mesure-apres/plages.txt
docs/preuves/D382/mesure-apres/voisinage.txt
docs/preuves/D382/mesure-apres/mutations.txt
docs/preuves/D382/mesure-apres/calibration-verte.txt
docs/preuves/D382/mesure-apres/conclusion.md
docs/preuves/D382/audit-secrets-d382b.txt
docs/preuves/D382/tri-audit-d382b.txt
```
Les trois fichiers de `docs/preuves/D382/outils/` sont des PIÈCES (D291), jamais des instruments promus : aucun n'exécute une campagne ni ne modifie l'arbre (la mutation joue des COPIES de l'outil).

## G. Extension 3 (déclarée AVANT le commit des fichiers qu'elle couvre : les journaux des portes et leur préparation, la désignation des campagnes par l'outil corrigé, l'audit de secrets « c » et son tri). Chemins COMPLETS :
```
docs/preuves/D382/outils/filtrer-portes.py
docs/preuves/D382/portes/_index.txt
docs/preuves/D382/portes/campagnes-touchees.txt
docs/preuves/D382/portes/typecheck.txt
docs/preuves/D382/portes/lint.txt
docs/preuves/D382/portes/test.txt
docs/preuves/D382/portes/build.txt
docs/preuves/D382/portes/test-int.txt
docs/preuves/D382/portes/test-e2e.txt
docs/preuves/D382/portes/test-e2e-2.txt
docs/preuves/D382/portes/etat-machine-pendant.txt
docs/preuves/D382/audit-secrets-d382c.txt
docs/preuves/D382/tri-audit-d382c.txt
```
`docs/preuves/D382/outils/filtrer-portes.py` est une PIÈCE (D291) : elle ne rejoue aucune porte. Les journaux sont versés par `docs/preuves/D370/outils/verser.py` (jetons et nom d'utilisateur masqués ; lignes `[WebServer]` retirées et comptées en tête).

## H. Extension 4 (déclarée AVANT le commit des fichiers qu'elle couvre : le script du contrôle de fin de lot, ses deux sorties, l'audit de secrets « d » et son tri, le rapport final dont la règle 1 d) compte les décisions). Chemins COMPLETS :
```
docs/preuves/D382/outils/controle-fin-de-lot.sh
docs/preuves/D382/controle-fin-de-lot-avant-clotures.txt
docs/preuves/D382/controle-fin-de-lot.txt
docs/preuves/D382/audit-secrets-d382d.txt
docs/preuves/D382/tri-audit-d382d.txt
docs/preuves/D382/rapport-final.md
```
`docs/preuves/D382/outils/controle-fin-de-lot.sh` est une PIÈCE (D291) : adaptation de celle de D381 au lot d'outillage, plus la condition de la règle 1 d) (« les S-n de la session, numérotés à partir de S-544, du rapport et de la section D382 sont deux listes égales »). `docs/preuves/D382/rapport-final.md` est le texte du rapport rendu à Ko, versé AVANT la poussée pour que la règle 1 d) soit contrôlable ; il est écrit après la section D382 de `ZWADJ_CONTINUITE.md`, dont il ne cite que les décisions.
