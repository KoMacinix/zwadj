# D379 — règle de la mesure (écrite et commitée AVANT toute passe)

## Ce qu'on mesure (R-1)
La **probabilité de faux rouge par passe** de la spec `r62` : sur l'ensemble EXACT des PIN que `generatePin` peut tirer, combien, s'ils étaient le « PIN neuf » de l'E-1, feraient rougir une assertion alors que le PIN n'a fui nulle part.

## L'ensemble des PIN
Dérivé par `docs/preuves/D379/outils/pins-possibles.ts` (exécuté par `tsx` depuis `apps/api`) : un entier `n` de `[0, 10^4)` est TIRABLE si `generatePin(() => n)` rend sans lever. Jamais recopié. Le compte s'imprime à côté de son attendu (10 000 − 210 = 9 790, tiré de l'en-tête du module).

## La capture (sans rien modifier de la spec ni de l'application)
La sonde `docs/preuves/D379/outils/sonde-r62.e2e.ts`, copiée TEMPORAIREMENT sous `e2e/specs/` le temps de la mesure (jamais commitée à cet endroit, retirée ensuite, arbre vérifié), rejoue le parcours de l'E-1 jusqu'au point de `:168` (application revenue après « Je l'ai noté ») et relève, à deux moments, sur la MÊME page : AVANT (juste après le premier déverrouillage par PIN, `:133`, le PIN neuf n'existe pas encore) et APRÈS (`:168`) :
- `page.content()` (le HTML entier), `page.url()` ;
- le chemin ET la requête de l'adresse, sans hôte ni port ;
- le texte rendu : le corps cloné, sans `script`, `style`, `noscript`, `template`, puis `textContent` ;
- les valeurs de champs (propriété `value` de tout `input`, `textarea`, `select`) et l'attribut `value` ;
- les valeurs de TOUS les attributs de tous les éléments du corps ;
- `localStorage`, `sessionStorage` (clés et valeurs) et `history.length`, relevés seulement pour dire ce qu'ils contiennent (la spec ne les lit pas).
Le PIN réel de la capture est enregistré comme PRÉSENCE (booléen par périmètre) PUIS masqué (« <PIN> ») avant tout versement.

## Les comptes (par périmètre, sur l'ensemble des PIN)
Pour chaque périmètre : le nombre de PIN dont la chaîne figure dans la capture « après » ; pour le texte et les attributs, aussi le nombre de PIN dont le nombre d'occurrences « après » est SUPÉRIEUR à celui d'« avant » (le différentiel). Chaque compte imprime le NOMBRE de chaînes parcourues et l'attendu. **Le faux rouge de la spec d'aujourd'hui** = les PIN présents dans le HTML OU dans l'adresse entière (`:169`, `:170`) OU en `value="…"` (`:134`, sur la capture du PIN du Manager) ; sa probabilité par passe = ce nombre / 9 790.

## Calibration (D286, deux bras, à chaque lancement du compteur)
(+) une chaîne synthétique portant un PIN connu est trouvée ; (−) une chaîne qui n'en porte aucun ne l'est pas ; (+) le différentiel voit une occurrence ajoutée ; (−) il ne voit rien quand les deux textes sont égaux. Un cas manqué abandonne.

## Décision (écrite avant la mesure)
1. La correction retient, pour la page, les périmètres ciblés dont la mesure donne **0** faux rouge ; un périmètre qui en donne > 0 est remplacé par son différentiel, qui doit en donner 0 aussi. Rien n'est retiré sans une assertion qui le remplace (R-2).
2. Si aucun périmètre ciblé n'atteint 0 : ARRÊT et rapport (l'option « le test choisit un PIN » est alors à proposer, pas à prendre).
3. **Après correction**, le MÊME instrument, la MÊME règle de comptes, sur la spec corrigée : la probabilité de faux rouge doit être **0 sur l'ensemble** (R-4). Deux passes qui se comparent comptent la même chose (D290).

## Ce que cette règle ne dit pas
Elle ne prédit aucun résultat. Aucune valeur attendue n'est écrite de mémoire : le seul « attendu » est 0, imprimé à côté du compté (et 9 790 pour la taille de l'ensemble, dérivée de l'en-tête du module).
