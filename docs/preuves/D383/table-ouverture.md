# D383 — rang 85 — table d'ouverture

Lot : **`neutralisation/lancer-campagnes.py` retient aussi, pour chaque campagne, les fichiers que citent ses MESURES** (les fichiers de test et les specs qu'elle exécute), par le même rapprochement par suffixe que D382, sur UN niveau. Lot de CODE (outillage ; il compte, D283) : compteur POUR MÉMOIRE SOIXANTE-DEUX → SOIXANTE-TROIS. Numéro D383, pris en LISANT le registre (dernière ligne `^| D[0-9]+ |` : D382) ; les décisions de la session commencent à S-559 (dernier numéro du lot précédent : S-558).

## A. Le départ
- **SHA de départ** : `3a627e5c6f92315367921f0a53993f294c93d924` ; `origin/main` identique ; branche `main` ; arbre propre ; 0 stash.
- **Poste à l'ouverture** (11/12/2026) : SECTEUR (`BatteryStatus` 2), RAM libre ≈ 6,4 Go, `chrome` 0, `headless_shell` 0, Docker Desktop et `zwadj-db` en marche ; `python` (jamais `python3`, S-540).
- **S-557 vérifiée en lecture seule** : volume `zwadj_zwadj_pgdata` créé le 29/11/2026 (avant le 11/12/2026) ; conteneur `zwadj-db` créé le 11/12/2026 15:36 UTC ; table `users` de la base `zwadj` : 0 ligne. Aucune écriture.
- **Ce que la consigne décide** (texte reçu le 11/12/2026, adopté par Ko) : 1 a) le rang ; 1 b) S-544 à S-558 ratifiées ; 1 c) aucune des quatre règles de voisinage ; `fc6` n'est pas un manque, `r72` en est un (« ce que lit la mesure ») ; R-1 mesurer d'abord ; R-2 la correction (un niveau, suffixe, pas de liste tenue à la main, aucune campagne modifiée) ; R-3 la preuve (15 sur 15, au plus 15 en plus, deux bras de calibration neufs, une mutation) ; R-4 hors lot ; R-5 désignation par l'outil corrigé.
- **Règle d'arrêt** : un fichier d'`apps/` ou de `packages/`, une campagne `neutralisation/neutralize-*.py`, `e2e/fixtures/harness.ts`, `e2e/playwright.config.ts`, une migration, un contrat à modifier ⇒ ARRÊT ; sur batterie ⇒ aucune commande du lot ; une mesure de `fc6` qui exécute ou lit `account-settings-view.test.tsx` ⇒ ARRÊT (la lecture du relecteur est fausse) ; au total des cinq plages, plus de 15 campagnes en plus ⇒ ARRÊT avant le commit du code ; un fichier hors de cette table au diff ⇒ arrêt, extension déclarée dans un commit SEUL, AVANT le commit du fichier qu'elle couvre.
- **Ordre des commits** : (1) ce fichier, SEUL ; (2) la consigne en pièce ; (3) la lecture adverse ; (4) règle de la mesure et règle des portes ; (5) l'instrument de la mesure d'avant et la calibration étendue (les rouges) ; (6) la mesure d'avant et les rouges, versés AVANT le premier commit de code ; (7) le code ; (8) les pièces d'après ; (9) le contrôle de fin de lot joué une première fois AVANT les écritures de clôture, puis l'arbitrage de Ko en première écriture d'autorité, seul ; (10) les écritures de clôture ; (11) le contrôle final, push, fetch, SHA local = SHA distant.

## B. Les fichiers de CE lot — chemins COMPLETS
```
docs/preuves/D383/table-ouverture.md
docs/preuves/D383/consigne.md
docs/preuves/D383/lecture-adverse/lecture-adverse.md
docs/preuves/D383/regle-mesure.md
docs/preuves/D383/regle-portes.md
neutralisation/lancer-campagnes.py
neutralisation/calibrer-lancer-campagnes.py
ZWADJ_CONTINUITE.md
ZWADJ_BACKLOG.md
AGENTS.md
```
`neutralisation/lancer-campagnes.py` est LE code ; `neutralisation/calibrer-lancer-campagnes.py` est sa calibration (le test de l'outil, étendue AVANT le code : les bras neufs doivent rougir contre l'outil de `3a627e5`). `CLAUDE.md` n'est pas prévu. Les pièces de mesure, journaux, audits, portes et le contrôle de fin de lot entrent en extensions, chacune nommée par son chemin COMPLET et déclarée AVANT son commit.

## C. Interdits, jamais au diff
`e2e/fixtures/harness.ts`, `e2e/playwright.config.ts`, tout fichier sous `apps/` et `packages/`, tout `neutralisation/neutralize-*.py` (R-4), toute migration.

## D. Écrit pour ne pas se lire comme tenu
Cette table dit ce que le lot **prévoit** de toucher. Elle ne dit pas que l'outil corrigé désigne les bonnes campagnes, ni que la liste « attendue » (désignations humaines, corrigées : `fc6` retiré au rang 80) est complète : elle se confronte (R-1, R-3).

## E. Extension 1 (déclarée AVANT le commit des fichiers qu'elle couvre : l'instrument de la mesure d'avant, ses pièces, les rouges de la calibration, l'audit de secrets « a » et son tri). Chemins COMPLETS :
```
docs/preuves/D383/outils/mesure-avant.py
docs/preuves/D383/mesure-avant/etat-machine.txt
docs/preuves/D383/mesure-avant/fc6.txt
docs/preuves/D383/mesure-avant/mesures-par-campagne.txt
docs/preuves/D383/mesure-avant/plages.txt
docs/preuves/D383/mesure-avant/cout.txt
docs/preuves/D383/mesure-avant/conclusion.md
docs/preuves/D383/rouges/calibration-contre-3a627e5.txt
docs/preuves/D383/rouges/empreintes.txt
docs/preuves/D383/audit-secrets-d383a.txt
docs/preuves/D383/tri-audit-d383a.txt
```
`docs/preuves/D383/outils/mesure-avant.py` est une PIÈCE (D291), jamais un instrument promu : il extrait l'outil de `3a627e5` par `git show`, n'exécute aucune campagne et n'écrit que sous `--sortie`. Les rouges sont la calibration étendue jouée contre l'outil de `3a627e5` : les bras neufs doivent rougir par une assertion lue, AVANT le premier commit de code.

## F. Extension 2 (déclarée AVANT le commit des fichiers qu'elle couvre : les instruments et les pièces d'APRÈS le code, l'audit de secrets « b » et son tri). Chemins COMPLETS :
```
docs/preuves/D383/outils/mesure-apres.py
docs/preuves/D383/outils/mutation-outil.py
docs/preuves/D383/mesure-apres/plages.txt
docs/preuves/D383/mesure-apres/mutations.txt
docs/preuves/D383/mesure-apres/calibration-verte.txt
docs/preuves/D383/mesure-apres/conclusion.md
docs/preuves/D383/audit-secrets-d383b.txt
docs/preuves/D383/tri-audit-d383b.txt
```
Les deux fichiers de `docs/preuves/D383/outils/` sont des PIÈCES (D291), jamais des instruments promus : aucun n'exécute une campagne ni ne modifie l'arbre (la mutation joue des COPIES de l'outil).

## G. Extension 3 (déclarée AVANT le commit du fichier qu'elle couvre : la calibration CORRIGÉE rejouée contre l'outil de `3a627e5`). Chemin COMPLET :
```
docs/preuves/D383/rouges/calibration-corrigee-contre-3a627e5.txt
```
Motif : la mutation M4 (les noms nus rapprochés au second niveau) a été trouvée MUETTE à la première passe des mutations : le bras « nom nu » de la calibration visait `nu.ts`, un nom que `resoudre` ne rapproche de toute façon jamais (il ne rapproche par suffixe que les chaînes qui contiennent un « / »). Seul un nom nu présent À LA RACINE (`package.json`) aurait été désigné. Défaut d'INSTRUMENT (D298) : le bras est corrigé (fixture `racine.json`), la calibration rejouée contre l'outil de `3a627e5` (les mêmes 2 bras rouges) et contre l'outil corrigé (24 sur 24), et les mutations rejouées en entier (6 sur 6). Le fichier de calibration (déjà dans la section B) est commité APRÈS cette extension, séparément.

## H. Extension 4 (déclarée AVANT le commit des fichiers qu'elle couvre : les journaux des portes et leur préparation, la désignation des campagnes par l'outil corrigé, l'audit de secrets « c » et son tri). Chemins COMPLETS :
```
docs/preuves/D383/outils/filtrer-portes.py
docs/preuves/D383/portes/_index.txt
docs/preuves/D383/portes/campagnes-touchees.txt
docs/preuves/D383/portes/typecheck.txt
docs/preuves/D383/portes/lint.txt
docs/preuves/D383/portes/test.txt
docs/preuves/D383/portes/build.txt
docs/preuves/D383/portes/test-int.txt
docs/preuves/D383/portes/test-e2e.txt
docs/preuves/D383/portes/test-e2e-2.txt
docs/preuves/D383/portes/etat-machine-pendant.txt
docs/preuves/D383/audit-secrets-d383c.txt
docs/preuves/D383/tri-audit-d383c.txt
```
`docs/preuves/D383/outils/filtrer-portes.py` est une PIÈCE (D291) : copie de celle de D382 (seul le numéro change) ; elle ne rejoue aucune porte. Les journaux sont versés par `docs/preuves/D370/outils/verser.py` (jetons et nom d'utilisateur masqués ; lignes `[WebServer]` retirées et comptées en tête).

## I. Extension 5 (déclarée AVANT le commit des fichiers qu'elle couvre : le script du contrôle de fin de lot, ses deux sorties, l'audit de secrets « d » et son tri, le rapport final dont la règle 1 d) compte les décisions). Chemins COMPLETS :
```
docs/preuves/D383/outils/controle-fin-de-lot.sh
docs/preuves/D383/controle-fin-de-lot-avant-clotures.txt
docs/preuves/D383/controle-fin-de-lot.txt
docs/preuves/D383/audit-secrets-d383d.txt
docs/preuves/D383/tri-audit-d383d.txt
docs/preuves/D383/rapport-final.md
```
`docs/preuves/D383/outils/controle-fin-de-lot.sh` est une PIÈCE (D291) : adaptation de celle de D382 au lot D383 (départ `3a627e5`, S-n à partir de S-559, pièces D383). `docs/preuves/D383/rapport-final.md` est le texte du rapport rendu à Ko, versé AVANT la poussée pour que la règle 1 d) soit contrôlable ; il est écrit après la section D383 de `ZWADJ_CONTINUITE.md`.

## J. Extension 6 (déclarée AVANT le commit du fichier qu'elle couvre : la passe D277 des écritures de clôture). Chemin COMPLET :
```
CLAUDE.md
```
Motif : `CLAUDE.md` porte une phrase de D382 que ce lot invalide (« **Il ne voit toujours pas** une campagne choisie pour un fichier VOISIN que nulle chaîne citée ne désigne (mesuré : 2 désignations sur 16) ») : `r72` est retrouvée par ce lot et `fc6` n'était pas un manque. La table du départ ne le prévoyait pas (« CLAUDE.md n'est pas prévu ») ; la recherche D277 l'a trouvé. Annotation seule (ajout), la phrase n'est pas réécrite.
