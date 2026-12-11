# D382 — mesure d'avant — conclusion (lue dans `attendus.txt` et `non-vus-par-campagne.txt`)

Mesuré le 11/12/2026 par `docs/preuves/D382/outils/mesure-avant.py` (calibration : 5 bras tenus ; 92 campagnes lues sur 92 scripts ; 10 171 fichiers suivis lus), l'outil de `117a692` extrait par `git show` (sha256 `23e299c6cd65c1a6dcd84ad88cb68c36f8c187ac7a196fe0f60c709195819ba6`). Aucune campagne jouée, aucun fichier du dépôt modifié.

## Ce que l'outil désigne aujourd'hui
**0 campagne, sur chacune des cinq plages**, par construction : l'arbre est propre, `git diff --name-only HEAD` rend 0 fichier. Ce n'est PAS une mesure de l'aveuglement de `fichiers_lus` — c'est celle du défaut « un lot commité ne se voit pas ». Pour mesurer le second, la fonction `fichiers_lus` de l'ancien outil est appliquée aux fichiers de chaque plage (`attendus.txt`).

## Ce que `fichiers_lus` retrouve des attendus (16 désignations à la main, 5 plages)
- **Rang 79** : 8 sur 11 (adm1, adm2, r58, r74, r76, r77, r78, r79) ; **pub1, r33, r72 manquent** — celles que D377 avait ajoutées « à la main » (la spec e2e de `r50`, des fichiers que d'autres lisent).
- **Rang 80** : 0 sur 2 (fc6, r32) — le seul fichier hors `docs/` est `apps/client/src/components/account/account-settings-view.test.tsx`, donné aux campagnes par un chemin relatif à `apps/client/`.
- **Rangs 81, 82, 83** : 0 sur 1 chacun (r62, r32, r45).
- **TOTAL : 8 attendues sur 16 NON retrouvées.** Aucune campagne désignée en plus (0).

## Ce que `fichiers_lus` ne voit pas, sur les 92 campagnes (`non-vus-par-campagne.txt`)
1 401 chaînes citées examinées ; **467 ne sont pas vues** (un chemin relatif à une application ou à `e2e/`, ou un `.py`) ; **88 campagnes sur 92 en citent au moins une** ; **une seule campagne n'a AUCUN fichier vu : `neutralize-r75.py`** (qui ne cite qu'un `.py`). ⇒ La consigne (R-3 (2)) disait que `neutralize-r45.py` rend « AUCUN fichier détecté » : à HEAD c'est inexact (elle voit `e2e/fixtures/harness.ts`) ; son aveuglement est partiel (sa spec, relative à `e2e/`, et son propre script ne sont pas vus). Lecture adverse LA-1.

## Ce que la mesure commande (et ce qu'elle ne commande pas)
- La plage est nécessaire (rangs 79 à 83 : 0 campagne aujourd'hui) ET insuffisante : sans résolution des chemins relatifs à une application ou à `e2e/`, 3 attendues sur les rangs 80 à 83 ne seraient pas retrouvées par la plage seule.
- ⚠ **Écrit pour ne pas se lire comme tenu** : `pub1`, `r33` et `r72` (rang 79) ont été ajoutées à la main par D377 parce que « trois campagnes lisent des fichiers voisins » ; la mesure ne dit PAS que la résolution par suffixe les retrouvera — ce sera mesuré après le code (R-3 (1)), et si elles ne le sont pas, ce sera écrit comme une limite, pas contourné.
- Les 8 manques sont des mesures sur l'ancien `fichiers_lus` appliqué à la plage ; la désignation réelle de l'ancien outil sur ces plages est 0 par l'arbre propre.
