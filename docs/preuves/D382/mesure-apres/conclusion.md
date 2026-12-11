# D382 — mesure d'après — conclusion (lue dans `plages.txt`, `calibration-verte.txt`, `mutations.txt`, `voisinage.txt`)

Mesuré le 11/12/2026 sur l'outil corrigé (`neutralisation/lancer-campagnes.py`, commit de code `feat(rang-84)`), `python` 3.15.2, secteur. Aucune campagne jouée (`--liste` n'exécute rien, R-4), aucun fichier de l'arbre modifié par la mesure (empreinte de l'outil avant et après les mutations : identique).

## R-3 (1) — les cinq plages : **14 attendues sur 16 retrouvées, 2 NON retrouvées, 0 en plus**
| Rang | Attendu (à la main) | Désigné par l'outil | Manque |
|---|---|---|---|
| 79 (D377) | adm1, adm2, pub1, r33, r58, r72, r74, r76, r77, r78, r79 (11) | 10 : tous sauf r72 | **r72** |
| 80 (D378) | fc6, r32 (2) | r32 | **fc6** |
| 81 (D379) | r62 (1) | r62 | — |
| 82 (D380) | r32 (1) | r32 | — |
| 83 (D381) | r45 (1) | r45 | — |
Avant la correction : 8 sur 16 retrouvées par la seule fonction `fichiers_lus`, et 0 par l'outil réel (arbre propre). **La critique « une désignation de moins est le défaut » s'applique : il reste DEUX manques**, et ce sont les deux seuls cas où la session avait désigné la campagne pour une raison que AUCUNE chaîne citée ne porte :
- **r72 (rang 79)** : sa garde de source (`admin-routes-source-guard.spec.ts`) PARCOURT les contrôleurs d'`apps/api/src` ; le lot a modifié `apps/api/src/account/account-admin.controller.ts`, que `r72` ne cite pas.
- **fc6 (rang 80)** : la campagne cite `account-settings-view.tsx` ; le lot a modifié `account-settings-view.test.tsx`, son test voisin.
Ce sont les « fichiers voisins » que D377 avait déjà nommés (« trois campagnes lisent des fichiers voisins ») ; deux des trois (pub1, r33) sont désormais retrouvées par le rapprochement par suffixe, la troisième (r72) ne l'est pas.
**Rien n'est retouché pour les rattraper** (R-5 : pas de refonte au-delà de R-2). Mesuré, ce que coûteraient deux règles de voisinage (`voisinage.txt`, pièce) : **« même dossier »** retrouve les deux mais retient en plus 49, 1, 27, 4 et 28 campagnes sur les cinq plages ; **« test frère »** (`X.test.tsx` ↔ `X.tsx`) retrouve fc6 mais PAS r72 et retient en plus fc6, r63 et r64 au rang 82. Aucune des deux n'est adoptée : c'est la question due à Ko.

## R-3 (2) — la ligne « AUCUN fichier détecté »
`--liste` à HEAD : **0 ligne** (avant : 1, `neutralize-r75.py`). ⚠ `neutralize-r45.py` n'était pas, à HEAD, une campagne « sans fichier » (lecture adverse LA-1) : elle est désormais **désignée par un changement de sa spec ou de son script** (rang 83 : retrouvée ; calibration : bras « le script de la campagne elle-même »).

## R-3 (3) — la calibration à deux bras (au moins) : **19 bras sur 19 tenus** (`calibration-verte.txt`)
Dépôt git jetable ; plage sans campagne touchée → 0 ; plages avec une campagne → elle ; `.py`, spec relative à `e2e/`, test relatif à une application, script de la campagne ; union sur plusieurs commits ; fichier modifié puis rétabli → 0 (limite écrite) ; leurre jamais désigné ; en-tête ; plage vide dite ; quatre refus (inconnue, `...`, sans `..`, borne vide) ; arbre modifié seul ; arbre ET plage ; campagne qui ne lit rien signalée. Contre l'outil de `117a692` : 2 bras sur 19 tenus, 17 rouges lus (`rouges/`).

## R-3 (4) — les mutations de l'outil (`mutations.txt`) : **6 sur 6 mordent, 1 équivalente retirée par écrit**
M1 la plage ignorée (10 bras manqués) ; M2 `.py` retiré (3) ; M3 suffixe retiré (4) ; M4 script de la campagne retiré (2) ; M5 « un seul `..` » retiré (1) ; M6 l'arbre non lu (3). **E-5 (`A...B` : la garde explicite)** : mutation ÉQUIVALENTE — la calibration tient ses 19 bras sans elle, parce que le contrôle de borne refuse déjà `.B` ; la garde reste pour son message, pas pour son effet.

## Écrit pour ne pas se lire comme tenu
(1) **2 manques sur 16** (ci-dessus) ; (2) la résolution par suffixe peut retenir deux applications qui portent le même suffixe (une passe de trop, jamais une de moins) — aucun cas sur les cinq plages (0 en plus) ; (3) un chemin construit à l'exécution ou jamais cité comme chaîne reste invisible ; (4) `pnpm-workspace.yaml` n'est pas retenu ; (5) les 5 attendus sont des désignations HUMAINES, pas une vérité ; (6) la calibration est de la même session que l'outil (pas à froid) ; (7) les comptes « fichiers examinés » incluent l'arbre non commité du moment (6 fichiers non suivis pendant la mesure) ; la plage seule est imprimée à côté et égale à `git diff` sur les cinq plages.
