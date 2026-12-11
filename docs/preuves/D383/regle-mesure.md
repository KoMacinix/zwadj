# D383 — règle de la mesure (commitée AVANT la mesure)

Écrite le 11/12/2026 sur `3a627e5` + les commits de documentation du lot, avant tout lancement. Aucune valeur attendue n'est écrite de mémoire : les 15 attendus se lisent dans `docs/preuves/D382/mesure-apres/plages.txt` (16 moins `fc6` du rang 80, décision du relecteur 1 c) ; l'instrument imprime l'attendu à côté du mesuré (D290).

## Conditions
Secteur (`BatteryStatus` 2) avant et après chaque lancement ; sinon aucune commande. `python`. Rien ne s'édite pendant une mesure (D270). **Aucun fichier du dépôt n'est modifié** par la mesure d'avant ; aucune campagne n'est jouée (`--liste` seul). L'instrument est une PIÈCE (D291) dans `docs/preuves/D383/outils/`, qui importe l'outil de `3a627e5`.

## M0 — `fc6` (R-1, première phrase) : arrêt si la lecture du relecteur est fausse
Relever (a) les fichiers que `neutralize-fc6.py` exécute (ses cinq mesures) ; (b) pour chacun, les chaînes qui désignent `account-settings-view.test.tsx` (par suffixe) ; (c) si `intl-locale-guard.test.ts` écarte les fichiers de test (`HORS_GARDE`) et par quel motif ; (d) la liste des campagnes dont une mesure cite ce fichier. **Si (b) n'est pas vide : ARRÊT.**

## M1 — la liste des mesures de chaque campagne, et ce qu'elles citent
Pour les 92 campagnes : les fichiers de mesure (définition de LA-1), les chaînes qu'ils citent qui se résolvent (avec « / » ; puis avec noms nus, pour mesurer le coût du choix), imprimés par campagne avec leur nombre, le total, et le nombre de campagnes lues (attendu 92).

## M2 — les cinq plages avec les attendus corrigés
Plages des cinq rangs (79 à 83 : `ae25ba0..ae8db98`, `ae8db98..7bab89d`, `7bab89d..257e5f0`, `257e5f0..0f011bf`, `0f011bf..117a692`). Attendu (15) : rang 79 adm1, adm2, pub1, r33, r58, r72, r74, r76, r77, r78, r79 ; rang 80 r32 ; rang 81 r62 ; rang 82 r32 ; rang 83 r45. **Mesuré** : ce que l'outil de `3a627e5` désigne (`--plage … --liste`). Attendu de la consigne : 14 sur 15, `r72` manque.

## M3 — le coût de la règle (avant tout code)
La règle R-2 appliquée en lecture sur les cinq plages, par un instrument-pièce, SANS toucher l'outil : combien d'attendues, combien de campagnes en plus, chacune avec le fichier commun. **Si les campagnes en plus dépassent 15 au total : ARRÊT avant le commit du code, rapport à Ko (R-3 (1)).** Variante avec noms nus mesurée à côté.

## Conclusions possibles
M0 réfutée ⇒ arrêt, la lecture du relecteur est fausse. M2 ≠ 14 sur 15 ⇒ on le dit (la consigne l'attend). M3 : 15 sur 15 retrouvées et ≤ 15 en plus ⇒ le code part ; sinon arrêt.
