# D378 — rang 80 — table d'ouverture

Lot : **rendre FIABLE la garde des sorties console sur `apps/client/src/components/account/account-settings-view.test.tsx`**, qui a fait rougir la porte `test` à D377 (5 avertissements `act(...)` de `BookingsSection` / `VisitBookingsSection`, contre 0) et dont D374 notait déjà l'intermittence. Lot de CODE DE TEST (il compte, D283) : compteur POUR MÉMOIRE CINQUANTE-SEPT → CINQUANTE-HUIT.

## A. Le départ
- **SHA de départ** : `ae8db98632a26bad671fecfec73b5eecf7ca13cb` ; `origin/main` identique après `git fetch` ; branche `main` ; arbre propre ; 0 stash.
- **Numéro** : D378, pris en LISANT le registre (dernière ligne `^| D[0-9]+ |` : D377).
- **Poste à l'ouverture** (09/12/2026) : SECTEUR (`PowerLineStatus` Online ; une première lecture, sur batterie, a arrêté la session avant toute écriture), RAM libre ≈ 7,5 Go, `chrome` 0, `headless_shell` 0 ; Docker Desktop et `zwadj-db` en marche, non démarrés par la session.
- **Ce que la consigne décide** : R-1 mesurer avant de toucher ; R-2 synchronisation seule, dans le TEST, aucun fichier de production, aucune exemption, aucun plafond relevé ; R-3 la garde mord toujours ; R-4 fichier seul ×20 et porte `test` ×5 vertes ; R-5 hors lot : `account-settings-page.test.tsx` (Pro), `r45`, tout code de production.
- **Règle d'arrêt** : un fichier de production à modifier, une migration, un contrat ⇒ ARRÊT ; un rouge de CE fichier à la preuve de fiabilité ⇒ ARRÊT ; sur batterie ⇒ aucune commande du lot ; un fichier hors de cette table au diff ⇒ arrêt, extension déclarée AVANT le commit du fichier qu'elle couvre.
- **Ordre des commits** : (1) ce fichier, SEUL ; (2) la lecture adverse ; (3) la règle de la mesure et la règle des portes ; (4) la mesure d'avant ; (5) le test modifié ; (6) les pièces d'après ; (7) les écritures d'autorité ; (8) le contrôle de fin de lot.

## B. Les fichiers de CE lot — chemins COMPLETS
```
apps/client/src/components/account/account-settings-view.test.tsx
docs/preuves/D378/table-ouverture.md
docs/preuves/D378/lecture-adverse/lecture-adverse.md
docs/preuves/D378/regle-mesure.md
docs/preuves/D378/regle-portes.md
ZWADJ_CONTINUITE.md
ZWADJ_BACKLOG.md
AGENTS.md
```
Le dossier `docs/preuves/D378/` recevra aussi les journaux de mesure, de neutralisation et des portes : leurs chemins COMPLETS sont déclarés en extension AVANT leur commit (un préfixe ne compare rien).

## C. Conditionnels
- Une cible de neutralisation du lot (la provocation d'un avertissement `act` dans ce fichier) : sa pièce n'existe que si la mesure conclut à un correctif ; déclarée en extension le cas échéant.
- Aucun fichier de `src/` de production, aucune migration, aucun harnais existant n'est modifié par la prévision de ce lot.

## D. Écrit pour ne pas se lire comme tenu
Cette table dit ce que le lot **prévoit** de toucher. Elle ne dit pas qu'une garde mord ni qu'une mesure a eu lieu.

## E. Extension 1 (déclarée APRÈS coup pour trois fichiers déjà commités, et AVANT le commit de tout le reste ; `git` montre l'ordre)
Trois fichiers sont entrés au commit de la règle sans figurer à la table B : l'honnêteté est de le dire. Chemins COMPLETS :
```
docs/preuves/D378/lecture-adverse/rectification-deletion.md
docs/preuves/D378/outils/compter-act.py
docs/preuves/D378/outils/mesure.ps1
docs/preuves/D378/mesures/avant/_index.txt
docs/preuves/D378/mesures/avant/S1-01.txt
docs/preuves/D378/mesures/avant/S1-02.txt
docs/preuves/D378/mesures/avant/S1-03.txt
docs/preuves/D378/mesures/avant/S1-04.txt
docs/preuves/D378/mesures/avant/S1-05.txt
docs/preuves/D378/mesures/avant/S1-06.txt
docs/preuves/D378/mesures/avant/S1-07.txt
docs/preuves/D378/mesures/avant/S1-08.txt
docs/preuves/D378/mesures/avant/S1-09.txt
docs/preuves/D378/mesures/avant/S1-10.txt
docs/preuves/D378/mesures/avant/S2-01.txt
docs/preuves/D378/mesures/avant/S2-02.txt
docs/preuves/D378/mesures/avant/S2-03.txt
docs/preuves/D378/mesures/avant/S2-04.txt
docs/preuves/D378/mesures/avant/S2-05.txt
docs/preuves/D378/mesures/avant/S3-01.txt
docs/preuves/D378/mesures/avant/S3-02.txt
docs/preuves/D378/mesures/avant/S3-03.txt
docs/preuves/D378/mesures/avant/resume.txt
docs/preuves/D378/lecture-adverse/lecture-attentes.md
```
(Les journaux S4 éventuels, d'après-correctif et de neutralisation seront déclarés en extension 2, avant leur commit.)

## F. Extension 2 (déclarée AVANT le commit des fichiers qu'elle couvre)
La règle de la mesure (point 2) a été DÉCLENCHÉE : S1 à S3, 0 avertissement sur 18 passes au repos ⇒ S4. Chemins COMPLETS :
```
docs/preuves/D378/outils/charge.ps1
docs/preuves/D378/mesures/avant/_charge.txt
docs/preuves/D378/mesures/avant/S4-S1-01.txt
docs/preuves/D378/mesures/avant/S4-S1-02.txt
docs/preuves/D378/mesures/avant/S4-S1-03.txt
docs/preuves/D378/mesures/avant/S4-S1-04.txt
docs/preuves/D378/mesures/avant/S4-S1-05.txt
docs/preuves/D378/mesures/avant/S4-S1-06.txt
docs/preuves/D378/mesures/avant/S4-S1-07.txt
docs/preuves/D378/mesures/avant/S4-S1-08.txt
docs/preuves/D378/mesures/avant/S4-S1-09.txt
docs/preuves/D378/mesures/avant/S4-S1-10.txt
docs/preuves/D378/mesures/avant/S4-S1-11.txt
docs/preuves/D378/mesures/avant/S4-S1-12.txt
docs/preuves/D378/mesures/avant/S4-S1-13.txt
docs/preuves/D378/mesures/avant/S4-S1-14.txt
docs/preuves/D378/mesures/avant/S4-S1-15.txt
docs/preuves/D378/mesures/avant/S4-S1-16.txt
docs/preuves/D378/mesures/avant/S4-S1-17.txt
docs/preuves/D378/mesures/avant/S4-S1-18.txt
docs/preuves/D378/mesures/avant/S4-S1-19.txt
docs/preuves/D378/mesures/avant/S4-S1-20.txt
```

## G. Extension 3 (déclarée AVANT le commit des pièces qu'elle couvre)
```
docs/preuves/D378/mesures/avant/conclusion.md
docs/preuves/D378/audit-secrets-d378a.txt
docs/preuves/D378/tri-audit-d378a.txt
```

## H. Extension 4 (déclarée AVANT le commit des fichiers qu'elle couvre)
La mesure d'avant a trouvé 0 reproduction au repos (S1 à S3) et 1 sur 20 sous charge (S4) ; le mécanisme n'étant pas discriminé, des mesures complémentaires ont été jouées (cycles de charge, balayage d'un double à N tours de microtâches, provocation). Chemins COMPLETS :
```
docs/preuves/D378/outils/cycles.ps1
docs/preuves/D378/outils/mordre.py
docs/preuves/D378/outils/repeter.py
docs/preuves/D378/outils/provoquer.py
docs/preuves/D378/mesures/avant-cycles/_index.txt
docs/preuves/D378/mesures/avant-cycles/S5avant-01.txt
docs/preuves/D378/mesures/avant-cycles/S5avant-02.txt
docs/preuves/D378/mesures/avant-cycles/S5avant-03.txt
docs/preuves/D378/mesures/avant-cycles/S5avant-04.txt
docs/preuves/D378/mesures/avant-cycles/S5avant-05.txt
docs/preuves/D378/mesures/avant-cycles/S5avant-06.txt
docs/preuves/D378/mesures/avant-cycles/S5avant-07.txt
docs/preuves/D378/mesures/avant-cycles/S5avant-08.txt
docs/preuves/D378/mesures/avant-cycles/S5avant-09.txt
docs/preuves/D378/mesures/avant-cycles/S5avant-10.txt
docs/preuves/D378/mesures/avant-cycles/S5avant-11.txt
docs/preuves/D378/mesures/avant-cycles/S5avant-12.txt
docs/preuves/D378/mesures/avant-cycles/S5avant-13.txt
docs/preuves/D378/mesures/avant-cycles/S5avant-14.txt
docs/preuves/D378/mesures/avant-cycles/S5avant-15.txt
docs/preuves/D378/mesures/avant-cycles/S5avant-16.txt
docs/preuves/D378/mesures/avant-cycles/S5avant-17.txt
docs/preuves/D378/mesures/avant-cycles/S5avant-18.txt
docs/preuves/D378/mesures/avant-cycles/S5avant-19.txt
docs/preuves/D378/mesures/avant-cycles/S5avant-20.txt
docs/preuves/D378/neutralisation/mordre-sortie.txt
docs/preuves/D378/neutralisation/repeter-N3.txt
docs/preuves/D378/neutralisation/G0.txt
docs/preuves/D378/neutralisation/G1.txt
docs/preuves/D378/audit-secrets-d378b.txt
docs/preuves/D378/tri-audit-d378b.txt
docs/preuves/D378/mesures/apres/_index.txt
```
Les journaux de l'APRÈS (fichier seul ×20, porte `test` ×5 ou ×6, e2e, portes) seront déclarés en extension 5, chemins complets, avant leur commit.

## I. Extension 5 (déclarée AVANT le commit des fichiers qu'elle couvre)
```
docs/preuves/D378/audit-secrets-d378c.txt
docs/preuves/D378/tri-audit-d378c.txt
docs/preuves/D378/mesures/apres/conclusion.md
docs/preuves/D378/neutralisation/campagnes/r32.txt
docs/preuves/D378/neutralisation/campagnes/fc6.txt
docs/preuves/D378/portes/_index.txt
docs/preuves/D378/portes/typecheck.txt
docs/preuves/D378/portes/lint.txt
docs/preuves/D378/portes/build.txt
docs/preuves/D378/portes/test-int.txt
docs/preuves/D378/portes/test-e2e.txt
docs/preuves/D378/portes/test-e2e-2.txt
docs/preuves/D378/controle-fin-de-lot.txt
```
et les 25 journaux `docs/preuves/D378/mesures/apres/S1-01.txt` à `S1-20.txt` et `S3-01.txt` à `S3-05.txt`, plus `docs/preuves/D378/mesures/apres/_index.txt` (déjà déclaré en extension 4).

Liste explicite des 25 journaux de l'apres (chemins COMPLETS) :
```
docs/preuves/D378/mesures/apres/S1-01.txt
docs/preuves/D378/mesures/apres/S1-02.txt
docs/preuves/D378/mesures/apres/S1-03.txt
docs/preuves/D378/mesures/apres/S1-04.txt
docs/preuves/D378/mesures/apres/S1-05.txt
docs/preuves/D378/mesures/apres/S1-06.txt
docs/preuves/D378/mesures/apres/S1-07.txt
docs/preuves/D378/mesures/apres/S1-08.txt
docs/preuves/D378/mesures/apres/S1-09.txt
docs/preuves/D378/mesures/apres/S1-10.txt
docs/preuves/D378/mesures/apres/S1-11.txt
docs/preuves/D378/mesures/apres/S1-12.txt
docs/preuves/D378/mesures/apres/S1-13.txt
docs/preuves/D378/mesures/apres/S1-14.txt
docs/preuves/D378/mesures/apres/S1-15.txt
docs/preuves/D378/mesures/apres/S1-16.txt
docs/preuves/D378/mesures/apres/S1-17.txt
docs/preuves/D378/mesures/apres/S1-18.txt
docs/preuves/D378/mesures/apres/S1-19.txt
docs/preuves/D378/mesures/apres/S1-20.txt
docs/preuves/D378/mesures/apres/S3-01.txt
docs/preuves/D378/mesures/apres/S3-02.txt
docs/preuves/D378/mesures/apres/S3-03.txt
docs/preuves/D378/mesures/apres/S3-04.txt
docs/preuves/D378/mesures/apres/S3-05.txt
```

## J. Extension 6 (déclarée AVANT le commit des fichiers qu'elle couvre)
La seconde passe e2e a rougi sur `r62` (hors lot, famille d'intermittence connue) : une troisième passe a été jouée, d'où un journal de plus. Chemins COMPLETS :
```
docs/preuves/D378/portes/test-e2e-3.txt
docs/preuves/D378/portes/etat-machine-pendant.txt
docs/preuves/D378/audit-secrets-d378d.txt
docs/preuves/D378/tri-audit-d378d.txt
docs/preuves/D378/outils/controle-fin-de-lot.sh
```
(`docs/preuves/D378/portes/etat-machine-pendant.txt` figure aussi à la liste de l'extension 5 par son dossier ; il est déclaré ici par son chemin complet.)

## K. Extension 7 (déclarée AVANT le commit du fichier qu'elle couvre)
La consigne du relecteur, versée en pièce comme à D377 (`docs/preuves/D377/consigne.md`) — elle aurait dû figurer à la table B :
```
docs/preuves/D378/consigne.md
```

## L. Extension 8 (déclarée APRÈS coup — constat du contrôle de fin de lot, qui l'a trouvé)
Le journal de la porte `test` (`docs/preuves/D378/portes/test.txt`) a été commité avec les autres journaux de portes sans figurer aux extensions 5 et 6, qui listaient les autres. Chemin COMPLET :
```
docs/preuves/D378/portes/test.txt
```
