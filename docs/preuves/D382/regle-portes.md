# D382 — règle des portes (écrite et commitée AVANT leur passe)

- **Quand** : après la dernière modification de code, sur secteur (sinon aucune commande : R-9 de D340), poste tenu éveillé (S-338), arbre propre, répertoire `C:/…`. `chrome`, `headless_shell` et `node` à 0 avant ; ports e2e (3100, 3101, 5273, 3000, 3001, 5173) libres ; Docker Desktop et `zwadj-db` en marche (le démon était éteint à l'ouverture : lancé par la session, déclaré). L'interpréteur est `python` (le raccourci `python3` ne résout pas sur ce poste, S-540).
- **Ordre** : `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`, `pnpm test:int`, `pnpm test:e2e` (deux passes complètes de suite : le lot est un outil du pipeline de preuve ; il ne touche aucun chemin e2e, mais la consigne § 4 exige deux passes).
- **Ce que le lot touche** : un script Python de `neutralisation/` et sa calibration ; aucun fichier sous `apps/` ni `packages/`, aucune configuration. Aucune porte ne lit ces deux fichiers : les six portes sont donc une preuve de NON-RÉGRESSION de l'arbre, pas une mesure du lot ; la mesure du lot est la calibration, les cinq plages et la mutation (R-3). Écrit pour ne pas se lire comme tenu.
- **Preuve du lot (R-3)** :
  1. sur chacune des cinq plages de R-1, l'outil corrigé désigne AU MOINS les campagnes attendues (table de `mesure-avant/`) ; toute campagne de plus est listée avec ses fichiers en commun ;
  2. `--liste` à HEAD : la ligne « AUCUN fichier détecté » n'est plus imprimée pour `neutralize-r75.py` (ni pour aucune autre), et `neutralize-r45.py` est désignée par un changement de sa spec ou de son script ;
  3. `python neutralisation/calibrer-lancer-campagnes.py` (dépôt jetable, deux bras au moins) : sortie 0, chaque bras imprime son mesuré ET son attendu ;
  4. la même calibration sur une COPIE de l'outil où la plage est ignorée : sortie non nulle, lue ;
  5. la même calibration contre l'outil de `117a692` : sortie non nulle (les rouges, versés AVANT le code).
- **La porte `test`** : un rouge est lu AVANT tout rejeu ; un rouge d'un test HORS lot se rapporte, un seul rejeu décidé après lecture, déclaré (règle de D379 et D380). Ce lot ne touche aucun fichier que `pnpm test` joue : un rouge de `test` n'est pas le sien par construction, et se dit tel.
- **Arrêts** : un fichier interdit au diff (table, section C) ; un rouge e2e hors lot se lit avant tout rejeu et se rapporte.
- **Campagnes** : la désignation est faite PAR L'OUTIL CORRIGÉ sur la plage du lot (`--plage <parent de la table>..HEAD --liste`), puis confrontée par la recherche du nom des deux fichiers du lot dans les 92 scripts (S-448). Si une campagne est désignée, elle est JOUÉE EN ENTIER après la dernière modification (R-4) ; sinon le zéro est écrit avec le nombre de scripts lus.
- **Chaque compte s'imprime avec ce qu'il a parcouru et son attendu** (D290).
- **Règle 1 d) de la consigne** : le contrôle de fin de lot compte les `S-n` cités dans le rapport et ceux de la section du lot, et exige l'égalité des deux listes. Le rapport est écrit APRÈS la section ; la liste du rapport est tirée de la section par l'outil de contrôle, puis relue à la main contre le texte du rapport.
