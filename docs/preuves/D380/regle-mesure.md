# D380 — règle de la mesure (écrite et commitée AVANT toute passe)

## Ce qu'on mesure
Le nombre de passes **rouges** (code de sortie de vitest ≠ 0) du fichier joué SEUL, et, pour chaque rouge, l'avertissement `An update to <Composant> inside a test was not wrapped in act(...)` : composant, test, message de la garde (`src/test-setup.ts`), lus dans la sortie texte brute par `docs/preuves/D380/outils/compter-act.py` (copie de l'instrument de D378, calibré à chaque lancement sur DEUX bras : le journal rouge connu `docs/preuves/D379/portes/test.txt` — attendu : 1 avertissement `DeletionSection` dans `account-settings-page.test.tsx` — et le journal vert connu `docs/preuves/D379/portes/test-rejeu.txt` — attendu : 0 ; il imprime ce qu'il a parcouru et l'attendu à côté du compté, D290). Jamais « rouge / vert » seul.

## Les séries (R-2), sur secteur, poste tenu éveillé (S-338), `chrome` = 0, `headless_shell` = 0, état machine relevé avant et après chaque passe (D270), lancées depuis `C:/…` (lettre majuscule, D360), en SÉRIE (jamais en parallèle)
- **P** : `pnpm --filter @zwadj/pro exec vitest run src/account/account-settings-page.test.tsx` × 100.
- **C** : `pnpm --filter @zwadj/client exec vitest run src/components/account/account-settings-view.test.tsx` × 200.
- La série P est jouée d'abord. Une passe lancée sur batterie n'est pas lancée : la série s'arrête et le dit.

## Règle de décision (écrite avant la mesure)
1. **P rend 0 rouge sur 100** ⇒ ARRÊT et rapport (R-2) : « on ne corrige pas ce qu'on ne sait pas mesurer ». Aucune charge n'est ajoutée pour forcer un rouge dans ce lot ; une série sous charge serait une série DISTINCTE, non certifiante, qui ne serait jouée que sur instruction.
2. **P rend ≥ 1 rouge** ⇒ la fréquence est celle-là (passes rouges / 100), écrite telle quelle, avec la liste des composants émetteurs.
3. **Composants émetteurs hors {`DeletionSection`, `ProVenuesProvider`}** (ou rouge sans avertissement `act`) ⇒ ARRÊT et rapport : la consigne ne couvre pas ce cas.
4. **C rend ≥ 1 rouge** ⇒ la correction de D378 n'a pas tenu (R-4) : le fichier client est rouvert dans ce lot (extension seule avant sa modification). **C rend 0 rouge** ⇒ il n'est pas touché ; l'entrée de D378 reçoit le chiffre mesuré.
5. **Le correctif n'est écrit qu'APRÈS** cette mesure et son commit ; il ne touche que le TEST (R-3). S'il faut modifier un fichier de production ou `test-setup.ts` ⇒ ARRÊT.
6. **Après correctif** (R-5) : mêmes séries, MÊME instrument, MÊMES conditions (P × 100 ; C × 200 si R-4 l'a rouvert), puis la mutation (retrait de la synchronisation) rejouée en fréquence, versée, restaurée par empreinte.
7. **Probabilité d'un 0 sur 100 sans correction** : (1 − p)^100 avec p = rouges avant / 100, écrite comme un CALCUL, jamais comme une preuve.

## Ce que cette règle ne dit pas
Elle ne prédit pas le résultat. Aucune valeur attendue n'est écrite de mémoire : le seul « attendu » est 0, imprimé à côté du compté.
