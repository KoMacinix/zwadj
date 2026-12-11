# D383 — mesure d'après — conclusion (lue dans `plages.txt`, `calibration-verte.txt`, `mutations.txt` et `rouges/`)

Mesuré le 11/12/2026 sur l'outil corrigé (`neutralisation/lancer-campagnes.py`, commit de code `feat(rang-85)`, sha256 `f59434d4…`), `python` 3.15.2, secteur. Aucune campagne jouée (`--liste`, R-4), aucun fichier de l'arbre modifié par la mesure (empreinte de l'outil avant et après les mutations : identique).

## R-3 (1) — les cinq plages : **15 attendues sur 15 retrouvées, 4 en plus (plafond : 15)**
| Rang | Attendu (corrigé) | Désigné par l'outil | Manque | En plus |
|---|---|---|---|---|
| 79 (D377) | adm1, adm2, pub1, r33, r58, r72, r74, r76, r77, r78, r79 (11) | ces 11 + r44, r56, r59, r71 | — | r44, r56, r59, r71 |
| 80 (D378) | r32 (1) | r32 | — | — |
| 81 (D379) | r62 (1) | r62 | — | — |
| 82 (D380) | r32 (1) | r32 | — | — |
| 83 (D381) | r45 (1) | r45 | — | — |
Avant : 14 sur 15 (il manquait `r72`). **`r72` est retrouvée** par cinq fichiers que cite sa mesure `admin-routes-source-guard.spec.ts`, dont `account/account-admin.controller.ts`, la cause du manque. **Les quatre en plus** (`r44`, `r56`, `r59`, `r71`) ont UN fichier commun : `apps/api/src/config/env.ts` (modifié au rang 79), cité par la mesure `apps/api/src/staff/staff-source-guards.spec.ts`, que les quatre campagnes exécutent : leurs mesures LISENT bien ce fichier. C'est le coût de la règle « ce que lit la mesure » ; il est mesuré, pas estimé. Rangs 80 à 83 : aucune désignation en plus.
`--liste` à HEAD : 0 ligne « AUCUN fichier détecté ».

## R-3 (2) — la calibration : **24 bras tenus sur 24** (`calibration-verte.txt`)
Les 19 bras de D382 plus **5 bras du second niveau** : une mesure désigne la campagne (le même fichier, cité aussi par la cible de `h`, ne désigne PAS `h`) ; un fichier cité seulement par une cible ne désigne pas ; un seul niveau ; un nom nu de la racine (`package.json` en est un) n'est pas lu ; un autre fichier cité par la même mesure désigne aussi. Contre l'outil de `3a627e5` : **22 tenus, 2 rouges** (`rouges/calibration-corrigee-contre-3a627e5.txt`) — les deux bras POSITIFS. ⚠ Les trois bras NÉGATIFS ne peuvent pas rougir contre un outil qui lit MOINS (écart à la consigne, déclaré dans `mesure-avant/conclusion.md`) : ils sont prouvés par les mutations.

## R-3 (3) — les mutations de l'outil : **6 sur 6 mordent** (`mutations.txt`)
M1 le niveau « mesure » retiré (2 bras manqués) ; M2 la reconnaissance d'une mesure vidée (2) ; M3 ce que cite une cible lu aussi (2) ; M4 les noms nus rapprochés (1) ; M5 le troisième niveau lu (3) ; M6 la sortie qui ne dit plus « cité par » (2). **M4 a été trouvée MUETTE à la première passe** : le bras visait `nu.ts`, un nom que l'outil ne rapproche jamais ; seul un nom nu de la racine l'aurait été. **Défaut d'instrument (D298)**, corrigé (fixture `racine.json`), calibration rejouée contre les deux outils et mutations rejouées en entier : 6 sur 6.

## Écrit pour ne pas se lire comme tenu
(1) Les 15 attendus sont des désignations humaines (`fc6` retiré par décision du relecteur, confirmée par M0) ; (2) les quatre campagnes en plus ne sont pas toutes « nécessaires » ; (3) un parcours de dossier à l'exécution (`readdirSync`) n'est pas suivi : `r72` n'est retrouvée que parce que sa mesure NOMME ses contrôleurs — **un contrôleur NEUF dans `apps/api/src` ne désigne rien** ; (4) les chaînes d'import sans extension ne sont pas lues ; (5) `budgets` et `r75` n'ont aucune mesure vue : le second niveau ne les désigne jamais ; (6) la calibration est de la même session que l'outil (pas à froid) ; (7) les comptes « fichiers examinés » incluent l'arbre non commité du moment.
