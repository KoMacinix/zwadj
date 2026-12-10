# D380 — rang 82 — table d'ouverture

Lot : **la garde des sorties console ne fait plus rougir la porte `test` à cause d'une mise à jour de `DeletionSection` (et de `ProVenuesProvider`) qui tombe après la fin d'un test**, d'abord dans `apps/pro/src/account/account-settings-page.test.tsx` (la porte a rougi par cette famille à D338, D348, D374, D377, D378 et D379). Lot de CODE DE TEST (il compte, D283) : compteur POUR MÉMOIRE CINQUANTE-NEUF → SOIXANTE.

## A. Le départ
- **SHA de départ** : `257e5f076d9805a3e8866d63b4e36c0ba19d5b73` ; `origin/main` identique (vérifié après `git fetch`) ; branche `main` ; arbre propre ; 0 stash.
- **Numéro** : D380, pris en LISANT le registre (dernière ligne `^| D[0-9]+ |` : D379).
- **Poste à l'ouverture** (10/12/2026) : SECTEUR (`BatteryStatus` 2, charge 100 %), RAM libre ≈ 6,5 Go, `chrome` 0, `headless_shell` 0, `node` 0 ; Docker Desktop et `zwadj-db` en marche (« Up 39 hours »), non démarrés par la session.
- **Ce que la consigne décide** (verbatim : `docs/preuves/D380/consigne.md`) : R-1 relever d'abord, sans rien modifier, tous les fichiers de test d'`apps/pro` et d'`apps/client` qui montent `DeletionSection` ou `ProVenuesProvider`, et dire pour chacun s'il attend la fin des chargements ; R-2 mesurer d'avant PAR LA FRÉQUENCE (fichier Pro seul × 100, fichier client de D378 seul × 200), compteur calibré sur deux bras, rouges lus ; zéro rouge sur 100 côté Pro ⇒ ARRÊT ; R-3 correction = synchronisation dans le TEST seul, textes tirés du catalogue, aucune exemption, plafond relevé, délai allongé, test ignoré ni `act` vide ; une mise à jour tardive qui vient du code de production ⇒ ARRÊT ; R-4 fichier client rouvert seulement si R-2 y trouve un rouge ; R-5 preuve d'après au même protocole + calcul de probabilité + la garde mord en fréquence (mutation versée, restaurée, prouvée) ; R-6 hors lot : `r45`, tout code de production, `test-setup.ts`.
- **Règle d'arrêt** : un fichier de production ou `test-setup.ts` à modifier, une migration, un contrat ⇒ ARRÊT ; sur batterie ⇒ aucune commande du lot ; un fichier hors de cette table au diff ⇒ arrêt, extension déclarée dans un commit SEUL, AVANT le commit du fichier qu'elle couvre (règle de D328, item 4).
- **Ordre des commits** : (1) ce fichier, SEUL ; (2) la consigne en pièce ; (3) la lecture adverse ; (4) le relevé R-1 (lecture) ; (5) la règle de la mesure et la règle des portes ; (6) l'instrument et la mesure d'avant ; (7) le test modifié ; (8) les pièces d'après ; (9) les écritures d'autorité (l'arbitrage de Ko en première écriture, seule) ; (10) le contrôle de fin de lot.

## B. Les fichiers de CE lot — chemins COMPLETS
```
apps/pro/src/account/account-settings-page.test.tsx
docs/preuves/D380/table-ouverture.md
docs/preuves/D380/consigne.md
docs/preuves/D380/lecture-adverse/lecture-adverse.md
docs/preuves/D380/regle-mesure.md
docs/preuves/D380/regle-portes.md
ZWADJ_CONTINUITE.md
ZWADJ_BACKLOG.md
AGENTS.md
```
Le dossier `docs/preuves/D380/` recevra aussi le relevé R-1, l'instrument de mesure, les mesures, les journaux de neutralisation et des portes : leurs chemins COMPLETS sont déclarés en extension AVANT leur commit (un préfixe ne compare rien).

## C. Conditionnels
- `apps/client/src/components/account/account-settings-view.test.tsx` : modifié SEULEMENT si la mesure d'avant (R-2, 200 passes) y trouve au moins un rouge (R-4). Extension seule, AVANT la modification, le cas échéant.
- Un autre fichier de test du relevé R-1 : modifié SEULEMENT s'il a rougi pendant R-2 (R-4), nommé en extension seule avant sa modification ; sinon il va au backlog, nommé.
- Aucun fichier de production, aucun `test-setup.ts`, aucune migration, aucun contrat ne figure à cette table (R-3, R-6).

## D. Écrit pour ne pas se lire comme tenu
Cette table dit ce que le lot **prévoit** de toucher. Elle ne dit pas qu'une garde mord ni qu'une mesure a eu lieu.

## E. Extension 1 (déclarée AVANT le commit des fichiers qu'elle couvre : le relevé R-1). Chemins COMPLETS :
```
docs/preuves/D380/releve/fichiers.txt
docs/preuves/D380/releve/lecture.md
```

## F. Extension 2 (déclarée AVANT le commit des fichiers qu'elle couvre : l'instrument, les mesures, la neutralisation, les audits, les portes, le contrôle). Chemins COMPLETS :
```
docs/preuves/D380/outils/compter-act.py
docs/preuves/D380/outils/mesure.ps1
docs/preuves/D380/outils/mutation-synchronisation.py
docs/preuves/D380/outils/controle-fin-de-lot.sh
docs/preuves/D380/mesure-avant/_index.txt
docs/preuves/D380/mesure-avant/etat-machine.txt
docs/preuves/D380/mesure-avant/rouges-P.txt
docs/preuves/D380/mesure-avant/rouges-C.txt
docs/preuves/D380/mesure-avant/comptes.txt
docs/preuves/D380/mesure-avant/conclusion.md
docs/preuves/D380/mesure-apres/_index.txt
docs/preuves/D380/mesure-apres/rouges-P.txt
docs/preuves/D380/mesure-apres/comptes.txt
docs/preuves/D380/mesure-apres/conclusion.md
docs/preuves/D380/neutralisation/mutation-frequence.txt
docs/preuves/D380/audit-secrets-d380a.txt
docs/preuves/D380/audit-secrets-d380b.txt
docs/preuves/D380/audit-secrets-d380c.txt
docs/preuves/D380/audit-secrets-d380d.txt
docs/preuves/D380/tri-audit-d380a.txt
docs/preuves/D380/tri-audit-d380b.txt
docs/preuves/D380/tri-audit-d380c.txt
docs/preuves/D380/tri-audit-d380d.txt
docs/preuves/D380/portes/_index.txt
docs/preuves/D380/portes/etat-machine-pendant.txt
docs/preuves/D380/portes/typecheck.txt
docs/preuves/D380/portes/lint.txt
docs/preuves/D380/portes/test.txt
docs/preuves/D380/portes/build.txt
docs/preuves/D380/portes/test-int.txt
docs/preuves/D380/portes/test-e2e.txt
docs/preuves/D380/portes/test-e2e-2.txt
docs/preuves/D380/controle-fin-de-lot.txt
```
Conditionnels (existent seulement si leur condition est remplie ; le rapport dit lesquels) : `mesure-avant/rouges-C.txt` (seulement si C rend un rouge ; sinon `comptes.txt` le dit), `mesure-apres/rouges-P.txt` (seulement si la série d'après rend un rouge), `docs/preuves/D380/portes/test-rejeu.txt` et `docs/preuves/D380/portes/lecture-test-rouge.md` (seulement si la porte `test` rougit), `docs/preuves/D380/mesure-apres/rouges-C.txt` et `mesure-apres/_index-C.txt` (seulement si R-4 rouvre le fichier client). Les sorties brutes des passes VERTES restent hors dépôt (une seule ligne d'index par passe) : déclaré.

## G. Extension 3 (déclarée AVANT le commit du fichier qu'elle couvre : les empreintes des fichiers de test à l'état d'avant, D334 item 5). Chemin COMPLET :
```
docs/preuves/D380/mesure-avant/empreintes.txt
```

## H. Extension 4 (R-4 DÉCLENCHÉE : la mesure d'avant a trouvé 1 rouge sur 200 côté client, `docs/preuves/D380/mesure-avant/conclusion.md`). Déclarée AVANT la modification du fichier qu'elle couvre. Chemin COMPLET :
```
apps/client/src/components/account/account-settings-view.test.tsx
```

## I. Extension 5 (déclarée AVANT le commit des fichiers qu'elle couvre : le témoin à serveur lent, tenté pour R-5). Chemins COMPLETS :
```
docs/preuves/D380/outils/temoin-lent.py
docs/preuves/D380/neutralisation/temoin-lent.txt
```

## J. Extension 6 (déclarée AVANT le commit du fichier qu'elle couvre : la campagne `r32`, qui joue `account-settings-page.test.tsx`, jouée à la main). Chemin COMPLET :
```
docs/preuves/D380/neutralisation/campagne-r32.txt
```

## K. Extension 7 (déclarée APRÈS le commit du fichier qu'elle couvre — ÉCART DE FORME, nommé ici et dans la section D380 de `ZWADJ_CONTINUITE.md`, § 8 : le contrôle de fin de lot a trouvé que l'extension 2 nommait ce fichier par un chemin abrégé (« `mesure-apres/_index-C.txt` ») et non COMPLET ; il est entré dans le commit `bafff90`, avant cette déclaration). Chemin COMPLET :
```
docs/preuves/D380/mesure-apres/_index-C.txt
```
