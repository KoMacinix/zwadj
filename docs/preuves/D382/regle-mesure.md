# D382 — règle de la mesure (commitée AVANT la mesure)

Écrite le 11/12/2026 sur `117a692` + les quatre commits de documentation du lot (table, consigne, lecture adverse), avant tout lancement. Elle dit quoi mesurer, comment, et ce qui se conclut de chaque résultat POSSIBLE. Aucune valeur attendue ci-dessous n'est écrite de mémoire : chacune se dérive du dépôt (les `git log`, les pièces citées), et l'instrument imprime l'attendu à côté du mesuré (D290).

## Conditions
- Secteur (`BatteryStatus` 2) relevé avant et après chaque lancement ; sur batterie : aucune commande du lot. Poste tenu éveillé (S-338). `python` (3.15.2), jamais `python3` (S-540).
- Rien ne s'édite pendant une mesure (D270). La mesure d'avant ne modifie AUCUN fichier du dépôt : l'instrument vit dans `docs/preuves/D382/outils/`, importe l'outil de `117a692` extrait par `git show` dans un dossier temporaire, et n'exécute aucune campagne (R-4).
- Le code mesuré est celui de `117a692` pour l'outil ; `git status --short` rapporté à chaque lancement (il porte les fichiers non suivis de la mesure elle-même, déclarés).

## M1 — les plages closes des rangs 79 à 83
Une plage = `<parent du premier commit du lot>..<dernier commit du lot>`, lue dans `git log` (commits `docs(rang-N): D3xx - table d'ouverture, seule` pour le premier ; le dernier est le contrôle de fin de lot). Les cinq plages, dérivées par l'instrument de la sortie de `git log --grep` (les SHA ne sont pas écrits ici de mémoire) :

| Rang | Lot | Premier commit (table) | Dernier commit |
|---|---|---|---|
| 79 | D377 | `d6bd6d6` | `ae8db98` |
| 80 | D378 | `db8684c` | `7bab89d` |
| 81 | D379 | `1f13929` | `257e5f0` |
| 82 | D380 | `4f0ef71` | `0f011bf` |
| 83 | D381 | `9e4b80f` | `117a692` |

Pour chacune, l'instrument relève : (a) les fichiers modifiés (`git diff --name-only --no-renames <parent>..<dernier>`) et leur nombre ; (b) **ce que l'outil désigne AUJOURD'HUI** — la désignation réelle, `git diff --name-only HEAD` (arbre propre : 0 fichier) ⇒ 0 campagne, et, pour mesurer l'aveuglement indépendamment de l'arbre propre, la même fonction `fichiers_lus & plage` de l'ancien outil appliquée aux fichiers de la plage ; (c) **les campagnes que la session a désignées à la main**, lues dans ses pièces (table « attendus ») ; (d) l'écart : attendues non désignées, désignées en plus.

### Les attendus (lus dans les pièces, jamais de mémoire)
- **Rang 79 (D377)** : `docs/preuves/D377/neutralisation/touchees.txt` — adm1, adm2, r58, r74, r76, r77, r78, r79 (par `lancer-touchees.py` de D355), plus pub1, r33, r72 « à la main » ; le fichier nomme aussi r75 (« campagnes sans fichier détecté ») sans la jouer.
- **Rang 80 (D378)** : `docs/preuves/D378/neutralisation/campagnes/` — fc6, r32.
- **Rang 81 (D379)** : `docs/preuves/D379/neutralisation/campagne-r62.txt` — r62.
- **Rang 82 (D380)** : `docs/preuves/D380/neutralisation/campagne-r32.txt` — r32.
- **Rang 83 (D381)** : `docs/preuves/D381/portes/campagnes-touchees.txt` — r45.
L'instrument vérifie qu'une pièce citée existe avant de s'en servir ; une pièce absente est une erreur, pas un zéro.

## M2 — ce que `fichiers_lus` ne voit pas (R-1, deuxième phrase)
Pour chacune des 92 campagnes `neutralisation/neutralize-*.py`, l'instrument relève les chaînes citées qui désignent un fichier du dépôt, par DEUX définitions écrites à côté l'une de l'autre :
- **vu** : ce que `fichiers_lus` de `117a692` rend (chaîne citée, extension `ts|tsx|css|json|sql|mjs`, fichier existant depuis la racine) ;
- **non vu** : toute chaîne citée à extension (`ts tsx css json sql mjs py`) qui contient un `/` et dont un fichier SUIVI par git se termine par ce chemin (rapprochement par suffixe), et qui n'est pas déjà « vu » ; plus le script lui-même.
Le compte rend, par campagne : chaînes examinées, vus, non vus. Total imprimé avec le nombre de campagnes lues (attendu : 92, le nombre de scripts du motif) et le nombre de fichiers suivis lus (D290).

## Ce qui se conclut de chaque résultat possible
- **Si l'ancien outil, appliqué aux fichiers d'une plage, retrouve toutes les campagnes attendues** : le défaut n'est que « l'arbre propre ne voit rien » ; la correction se réduit à `--plage` ; on l'écrit et la détection étendue n'est justifiée que par M2.
- **Si une campagne attendue manque** : la détection est aveugle, et la plage + la détection étendue sont nécessaires ; on écrit lesquelles et par quels fichiers.
- **Si M2 rend 0 « non vu » partout** : la détection étendue n'a pas d'objet, on s'arrête (règle d'arrêt : hors R-2).
- **Dans tous les cas** : aucune campagne n'est jouée ; aucun fichier de l'arbre n'est modifié.
