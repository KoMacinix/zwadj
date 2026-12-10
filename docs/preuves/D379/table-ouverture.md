# D379 — rang 81 — table d'ouverture

Lot : **la spec `e2e/specs/r62-pin-verrouillage.e2e.ts` ne rougit plus parce qu'un PIN tiré au hasard s'écrit comme un nombre déjà présent dans la page ou dans l'adresse** (« 5273 », le port, D363 ; « 0600 », `unicode-range: U+0600-06FF`, D378), **sans affaiblir ce qu'elle garde** : le PIN n'est ni dans le DOM rendu après l'envoi, ni dans l'adresse, ni dans l'historique, ni dans un stockage (D360). Lot de CODE DE TEST (il compte, D283) : compteur POUR MÉMOIRE CINQUANTE-HUIT → CINQUANTE-NEUF.

## A. Le départ
- **SHA de départ** : `7bab89d150093e6008fa6f7c58bd37fad5d65af6` ; `origin/main` identique (vérifié) ; branche `main` ; arbre propre ; 0 stash.
- **Numéro** : D379, pris en LISANT le registre (dernière ligne `^| D[0-9]+ |` : D378 ; « D379 » : 0 occurrence dans les trois fichiers d'autorité).
- **Poste à l'ouverture** (10/12/2026) : SECTEUR (`BatteryStatus` 2, charge 100 %), RAM libre ≈ 6,9 Go, `chrome` 0, `headless_shell` 0 ; Docker Desktop et `zwadj-db` en marche (« Up 35 hours »), non démarrés par la session.
- **Ce que la consigne décide** (verbatim : `docs/preuves/D379/consigne.md`) : R-1 mesurer d'abord, sur l'ensemble EXACT des PIN que `generatePin` peut tirer, la probabilité de faux rouge ; R-2 chercher le PIN là où il pourrait fuir, jamais dans les balises style/script ni le port, aucune assertion retirée sans une plus ciblée, aucun délai allongé, aucun test ignoré ; R-3 la garde mord toujours (l'écran neutralisé laisse le PIN dans le champ et dans l'adresse), `neutralize-r62.py` joué EN ENTIER ; R-4 probabilité de faux rouge 0 (pas « faible »), puis deux passes e2e vertes ; R-5 hors lot : `r45`, la garde console d'`apps/client`, tout code de production (ARRÊT et rapport si la correction l'exige).
- **Règle d'arrêt** : un fichier de production à modifier, une migration, un contrat ⇒ ARRÊT ; sur batterie ⇒ aucune commande du lot ; un fichier hors de cette table au diff ⇒ arrêt, extension déclarée dans un commit SEUL, AVANT le commit du fichier qu'elle couvre (règle de D328, item 4).
- **Ordre des commits** : (1) ce fichier, SEUL ; (2) la consigne en pièce ; (3) la lecture adverse ; (4) la règle de la mesure et la règle des portes ; (5) l'instrument de mesure (extension) ; (6) la mesure d'avant ; (7) la spec modifiée ; (8) les pièces d'après ; (9) les écritures d'autorité (l'arbitrage de Ko en première écriture, seule) ; (10) le contrôle de fin de lot.

## B. Les fichiers de CE lot — chemins COMPLETS
```
e2e/specs/r62-pin-verrouillage.e2e.ts
docs/preuves/D379/table-ouverture.md
docs/preuves/D379/consigne.md
docs/preuves/D379/lecture-adverse/lecture-adverse.md
docs/preuves/D379/regle-mesure.md
docs/preuves/D379/regle-portes.md
ZWADJ_CONTINUITE.md
ZWADJ_BACKLOG.md
AGENTS.md
```
Le dossier `docs/preuves/D379/` recevra aussi l'instrument de mesure, les mesures, les journaux de neutralisation et des portes : leurs chemins COMPLETS sont déclarés en extension AVANT leur commit (un préfixe ne compare rien).

## C. Conditionnels
- `neutralisation/neutralize-r62.py` : modifié SEULEMENT si une ancre de cible est périmée par la correction de la spec (la spec n'est mutée par aucune cible : elles mutent le code de l'application ; la prévision est donc « non modifié »). Extension seule, AVANT la modification, le cas échéant.
- Une cible neuve de `neutralize-r62.py` pour R-3 : conditionnelle, seulement si la neutralisation de R-3 ne peut pas se jouer par une cible existante ; sinon R-3 se joue par un script d'outils versé sous `docs/preuves/D379/`.
- Aucun fichier de `apps/`, `packages/`, aucune migration, aucun contrat ne figure à cette table.

## D. Écrit pour ne pas se lire comme tenu
Cette table dit ce que le lot **prévoit** de toucher. Elle ne dit pas qu'une garde mord ni qu'une mesure a eu lieu.

## E. Extension 1 (déclarée AVANT le commit des fichiers qu'elle couvre : l'instrument de la mesure d'avant et les pièces de cette mesure). Chemins COMPLETS :
```
docs/preuves/D379/outils/pins-possibles.ts
docs/preuves/D379/outils/sonde-r62.e2e.ts
docs/preuves/D379/outils/compter-pins.py
docs/preuves/D379/mesure-avant/etat-machine.txt
docs/preuves/D379/mesure-avant/pins-possibles.txt
docs/preuves/D379/mesure-avant/capture-1.json
docs/preuves/D379/mesure-avant/capture-2.json
docs/preuves/D379/mesure-avant/capture-3.json
docs/preuves/D379/mesure-avant/comptes.txt
docs/preuves/D379/mesure-avant/conclusion.md
```
La sonde est copiée temporairement sous `e2e/specs/` le temps de la mesure et RETIRÉE ensuite (jamais commitée à cet endroit : `git status` le vérifie).

## F. Extension 2 (déclarée AVANT le commit des fichiers qu'elle couvre : l'assistant de la spec, l'instrument de la mesure d'après, les audits, les pièces d'après, les portes, le contrôle). Chemins COMPLETS :
```
e2e/fixtures/pin-fuite.ts
docs/preuves/D379/outils/sonde-r62-apres.e2e.ts
docs/preuves/D379/outils/mesure-apres.ts
docs/preuves/D379/outils/neutraliser-r3.py
docs/preuves/D379/outils/controle-fin-de-lot.sh
docs/preuves/D379/audit-secrets-d379a.txt
docs/preuves/D379/audit-secrets-d379b.txt
docs/preuves/D379/audit-secrets-d379c.txt
docs/preuves/D379/audit-secrets-d379d.txt
docs/preuves/D379/tri-audit-d379a.txt
docs/preuves/D379/tri-audit-d379b.txt
docs/preuves/D379/tri-audit-d379c.txt
docs/preuves/D379/tri-audit-d379d.txt
docs/preuves/D379/mesure-apres/capture-1.json
docs/preuves/D379/mesure-apres/capture-2.json
docs/preuves/D379/mesure-apres/capture-3.json
docs/preuves/D379/mesure-apres/comptes.txt
docs/preuves/D379/mesure-apres/conclusion.md
docs/preuves/D379/neutralisation/r3-garde-mord.txt
docs/preuves/D379/neutralisation/campagne-r62.txt
docs/preuves/D379/portes/_index.txt
docs/preuves/D379/portes/etat-machine-pendant.txt
docs/preuves/D379/portes/typecheck.txt
docs/preuves/D379/portes/lint.txt
docs/preuves/D379/portes/test.txt
docs/preuves/D379/portes/build.txt
docs/preuves/D379/portes/test-int.txt
docs/preuves/D379/portes/test-e2e.txt
docs/preuves/D379/portes/test-e2e-2.txt
docs/preuves/D379/controle-fin-de-lot.txt
```
`e2e/fixtures/pin-fuite.ts` est un fichier de SUPPORT de test (e2e), nouveau : la décision « où le PIN pourrait fuir » vit dans une fonction pure, appelée par la spec ET par la mesure d'après (D205 : une garde qui vit dans un test seul n'est pas mesurable). Il compte comme code de test (D283), au même titre que la spec.

## G. Extension 3 (déclarée AVANT le commit des fichiers qu'elle couvre : le PIN forcé, les pièces des rouges JOUÉS contre l'ancienne spec). Chemins COMPLETS :
```
docs/preuves/D379/outils/forcer-pin.py
docs/preuves/D379/neutralisation/pin-force.txt
```
Les rouges (la mesure d'avant, déjà commitée, et le PIN forcé joué contre l'ancienne spec `7bab89d`) entrent dans un commit ANTÉRIEUR au premier commit de code (D334, item 5).

## H. Extension 4 (déclarée AVANT le commit des fichiers qu'elle couvre : le rejeu unique de la porte `test` et la lecture de son rouge). Chemins COMPLETS :
```
docs/preuves/D379/portes/test-rejeu.txt
docs/preuves/D379/portes/lecture-test-rouge.md
```
La première passe de `test` est rouge sur un test hors lot (`apps/pro/src/account/account-settings-page.test.tsx`) ; elle est versée telle quelle (`portes/test.txt`), lue, puis rejouée UNE fois (règle des portes, « un rouge d'un test hors lot »).
