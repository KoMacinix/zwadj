# D378 — règle de la mesure (écrite et commitée AVANT toute passe)

## Ce qu'on mesure
Le nombre d'avertissements `An update to <Composant> inside a test was not wrapped in act(...)` émis **par `account-settings-view.test.tsx`**, par passe, PAR COMPOSANT et PAR TEST, lu dans la sortie texte brute par `docs/preuves/D378/outils/compter-act.py` (calibré sur la pièce de D377 : deux bras ; il imprime ce qu'il a parcouru et l'attendu `0` à côté du compté). Jamais « rouge / vert » seul.

## Les séries (R-1 a), au repos, sur secteur, poste tenu éveillé (S-338), `chrome` = 0, `headless_shell` = 0, état machine relevé avant et après chaque série
- **S1** : le fichier seul × 10 (`pnpm --filter @zwadj/client exec vitest run src/components/account/account-settings-view.test.tsx`).
- **S2** : la suite `apps/client` entière × 5.
- **S3** : la porte `pnpm test` complète × 3.
- **S4 (CONDITIONNELLE)** : décidée par la règle ci-dessous, jamais choisie après coup.

## Règle de décision (écrite avant la mesure)
1. **Reproduction** : au moins UNE passe de S1 à S3 avec ≥ 1 avertissement dans ce fichier ⇒ « MESURÉ : l'intermittence est reproduite au repos », avec la fréquence (passes avec avertissement / passes).
2. **Non reproduite au repos** (0 sur toutes les passes de S1 à S3) ⇒ on joue **S4** : le fichier seul × 20 sous 12 boucles CPU occupées (méthode de D374 : `node -e` de 90 s par exécution, relâchées après), sur le MÊME arbre. Diagnostic, **non certifiant** (déclaré tel quel). S4 reproduit ⇒ « MESURÉ sous charge, non reproduit au repos ». S4 ne reproduit pas ⇒ la conclusion reste **INFÉRÉE** (par la lecture et par la pièce unique de D377), et le dit en toutes lettres.
3. **Composants émetteurs** : tout composant émetteur hors {`BookingsSection`, `VisitBookingsSection`, `DeletionSection`} ⇒ ARRÊT et rapport (la consigne ne couvre pas ce cas).
4. **Conclusion (c)** : « une mise à jour qui arrive après la fin du test » est **MESURÉE** si les avertissements sont attribués par l'en-tête `stderr |` à un test dont la dernière instruction n'attend aucun des chargements des composants nommés (lecture au code, une ligne par attente : `lecture-attentes.md`) ; sinon INFÉRÉE.
5. **Le correctif n'est écrit qu'APRÈS** cette mesure d'avant et son commit ; il ne touche que le TEST (R-2). Si la lecture montre qu'il faudrait modifier un fichier de production ⇒ ARRÊT.
6. **Après correctif** : mêmes séries, MÊME instrument, à l'identique (S1 × 20 au lieu de 10 : R-4 ; porte `test` × 5), plus S4 si elle avait reproduit — sous la même charge, pour que l'avant et l'après se comparent (D290 : deux passes qui se comparent comptent la même chose).

## Ce que cette règle ne dit pas
Elle ne prédit pas le résultat. Aucune valeur attendue n'est écrite de mémoire : le seul « attendu » est 0, imprimé à côté du compté.
