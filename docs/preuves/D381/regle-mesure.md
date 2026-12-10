# D381 — règle de la mesure (commitée AVANT la mesure)

Écrite le 10/12/2026 sur `0f011bf` + les trois commits de documentation du lot, avant tout lancement. Elle dit quoi mesurer, comment, et ce qui se conclut de chaque résultat POSSIBLE.

## Conditions
- Secteur (`BatteryStatus` 2) relevé avant et après chaque lancement ; sur batterie : aucune commande du lot. `chrome`, `headless_shell` et `node` à 0 avant ; ports 3100, 3101, 5273, 3000, 3001, 5173 libres ; `zwadj-db` en marche. Poste tenu éveillé (S-338).
- Rien ne s'édite pendant une mesure (D270). Le brut de chaque lancement reste HORS dépôt (il porte des jetons jetables et des lignes `[WebServer]`) ; la pièce versée en est la copie masquée (jetons, nom d'utilisateur, lignes `[WebServer]`), avec l'empreinte sha256 du brut.
- Le code mesuré est celui de `0f011bf` : `git status --short` vide à chaque lancement, rapporté.

## M1 — la campagne telle qu'elle est
`python3 neutralisation/neutralize-r45.py --e2e`, une fois, en entier, sans rien modifier. On relève, par cible, le verdict du lecteur (`MORD`, `SANS-TITRE`, `VERT`, …) et sa sortie brute.
- **Attendu, d'après D376** (une prédiction, pas une mesure) : R45-3 `MORD` ; R45-1 et R45-2 `SANS-TITRE` ; R45-4 `VERT`. Tout autre résultat se rapporte tel quel.
- **Ce qu'on lit dans la sortie brute de R45-1 et R45-2** (LA-5) : le test `postJson` y est-il en `ok` (il passe sous la mutation) ou absent (il n'a pas tourné) ? Le test `apiCall` y est-il en `x` par `ECONNRESET` ?

## M2 — l'épreuve de l'hypothèse (R-1, « pourquoi »)
Hypothèses en concurrence, énoncées AVANT :
- **H0 (D376)** : le test `postJson` ne reproduit pas la condition parce que **la requête poste un corps** (le test `apiCall` n'en poste pas).
- **H1 (lecture adverse LA-1)** : il ne la reproduit pas parce que **le corps de la réponse n'est pas lu** (`createVerifiedAccount` ne lit le corps qu'en cas d'erreur) : la connexion n'est pas rendue au pool, donc le pool n'a aucune connexion libre à reprendre.

Expérience : une matrice 2 × 2, **méthode** (GET `/health` / POST `/auth/register`) × **corps de réponse** (lu / non lu), sur le `fetch` global, SANS aucun en-tête `connection: close` (c'est l'état sous R45-1 et R45-2), dans UN processus Node frais par bras et par répétition, trois répétitions par bras, contre le vrai serveur d'API (celui de la configuration de la suite, `e2e/playwright.config.ts`, lancé par la configuration de reproduction de D343). Chaque bras reproduit la spec de garde : trois appels, mesure de la fermeture serveur sur une socket brute, blocage `Atomics.wait` de cette durée + 1 000 ms, un quatrième appel ; on relève la chaîne des causes du quatrième ou « réussi ».
| Bras | H0 prédit | H1 prédit |
|---|---|---|
| GET, corps lu | `ECONNRESET` (connu : c'est `apiCall` sous mutation) | `ECONNRESET` |
| GET, corps NON lu | `ECONNRESET` | réussi |
| POST, corps lu | réussi | `ECONNRESET` |
| POST, corps NON lu | réussi | réussi |
- **Conclusion permise** : H0 si (GET non lu = `ECONNRESET` ET POST lu = réussi) sur 3 répétitions sur 3 ; H1 si (GET non lu = réussi ET POST lu = `ECONNRESET`) sur 3 sur 3 ; tout autre tableau : **ni l'une ni l'autre n'est établie**, et on le dit (aucune cause écrite comme un fait sans pièce, D291).
- La mesure du délai de fermeture du serveur s'imprime à chaque répétition (D290). Un bras dont la fermeture mesurée est ≤ 1 s, ou dont le serveur ne répond pas, est NON MESURÉ, jamais « réussi ».

## M3 — la condition de D343 sans mutation (R-4)
`pnpm --filter @zwadj/e2e exec playwright test specs/d265-socket-perimee.e2e.ts` sur le code non muté : si un `ECONNRESET` y apparaît, **ARRÊT et rapport** (R-4).

## Ce qui n'est PAS mesuré ici
L'état du pool n'est pas lu directement (aucun accès au pool d'undici) : on ne conclut que sur les issues observables de la matrice et sur la campagne. Le coût en durée d'une garde de plus n'est pas mesuré avant d'être écrite.
