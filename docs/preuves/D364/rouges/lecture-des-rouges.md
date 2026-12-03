# D364 — la LECTURE des rouges (contre l'état d'avant, AVANT le premier commit de code)

**Sources** : `avant-existants.txt`, `avant-pro.txt`, `avant-e2e.txt` (sorties brutes MASQUÉES : jetons et nom d'utilisateur), `lecture-rouges.txt` (le lecteur `lire-rouges.py`, calibré sur six bras à chaque lancement), `jouer-rouges.py` (la commande et l'empreinte sha256 de CHAQUE fichier de test joué et de ses aides, en tête de chaque sortie). Arbre joué : aucun fichier de production n'a changé depuis `7cb68e6` (`git diff --name-only 7cb68e6 -- apps packages` ne listait que les deux fichiers de test modifiés) ; le code du lot était préparé HORS de l'arbre. Joué le 03/12/2026, **sur secteur** (`BatteryStatus` = 2), le poste tenu éveillé (S-338).

## Ce qui est prédit, ce qui est mesuré

| famille | prédiction (`regle-portes.md`, § 1) | mesure |
|---|---|---|
| `existants` — les tests qui lisent la grille, dont `walkin-journey` à l'assertion ADAPTÉE (11 fichiers) | verts | **11 fichiers, 355 tests, tous verts** ✓ — l'adaptation `/^Soirée/` est verte AVANT le code |
| `pro` — `calendar-marks.test.tsx` (neuf, 26 tests) | les cas qui attendent des marques, `is-mixed` ou un texte par créneau rouges par `AssertionError` ; « ce qui ne change pas » vert | **22 rouges `AssertionError`**, **4 verts** (les quatre « ce qui NE change pas » : jour sans créneau, jour sans données, détail du jour, légende) ✓ |
| `pro` — `calendar-style.test.ts` (31 tests, dont 5 ajoutés) | les 5 ajoutés rouges par `AssertionError` ; les 26 existants verts | **5 rouges `AssertionError`**, **26 verts** ✓ |
| `e2e` — `r66-marques-calendrier.e2e.ts` (neuf, 2 tests) | rouge par une assertion web-first expirée | **2 rouges sur 2**, chacun « Timed out 30000ms waiting for expect(locator).toHaveCount(expected) », attendu 3, reçu 0 — la case existe, ses marques non — **après** que la préparation (les trois créneaux, la demande, son acceptation par l'écran, le mois) a réussi ✓ (le « 1 passed » est le préchauffage) |

## Ce que cette lecture dit, et ne dit pas

- **Aucun des 27 rouges unitaires n'est une préparation** : 0 occurrence de « PRÉPARATION — » dans `avant-pro.txt` ; les 27 sont des `AssertionError` (ventilation du lecteur).
- **Le rouge qui montre le défaut de Ko** : « un mélange avec un créneau BLOQUÉ » rend `[ 'is-blocked' ]` là où `[ 'is-mixed' ]` est attendu : la règle d'avant peint toute la case de la couleur du plus grave.
- **Les rouges de texte portent la sentinelle** « (séparateur absent)(modèle « créneau : état » absent) » : ils disent à la fois que le texte manque et que les clés n'existent pas ; le harnais (T-1 à T-6, K-1, K-2) mord sur le vrai texte.
- **Les tests de style** sont rouges par absence des règles ; leur capacité à mordre sur une règle MAUVAISE se prouve par le harnais (S-1 à S-5).
