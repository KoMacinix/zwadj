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

---

## Addendum 1 — écrit AVANT la matrice (la campagne M1 avait déjà démarré, la matrice jamais)

**Pourquoi** : en écrivant les bras, une troisième différence entre les deux tests est apparue à la lecture du code, que la règle ci-dessus ne séparait pas. `createVerifiedAccount` n'enchaîne pas ses appels HTTP : entre deux inscriptions, il ouvre une connexion PostgreSQL, fait un `UPDATE`, la ferme (quelques millisecondes à dizaines de millisecondes de boucle libre) ; la boucle `apiCall` de l'autre test enchaîne ses trois appels sans pause. D343 a mesuré que l'état du pool après trois appels dépend de la façon dont ils s'enchaînent. Une matrice 2 × 2 qui ne varie pas cet écart ne distingue pas H0/H1 d'une troisième explication.

- **H2** : le test `postJson` ne reproduit pas la condition parce que **ses appels sont espacés** (la connexion est déjà rendue au pool quand l'appel suivant part : le pool ne garde qu'UNE connexion, que D343 a mesurée comme non reprise) ; le test `apiCall`, sans espace, en laisse DEUX.
- **Facteur ajouté** : écart entre les appels, **0 ms / 25 ms** (`setTimeout`). C'est un **substitut** de l'`UPDATE` PostgreSQL : il ne reproduit pas le travail d'E/S réel du fixture, et la conclusion ne dépasse pas ce qu'il mesure. La matrice devient 2 × 2 × 2 = 8 bras, 3 répétitions chacun (24 processus), séquentiels.
- **Prédictions (écrites avant)** — échec = `ECONNRESET` au quatrième appel :
  | | H0 (corps posté) | H1 (corps de réponse non lu) | H2 (écart entre appels) |
  |---|---|---|---|
  | échoue | GET, quels que soient corps lu et écart | corps lu, quels que soient méthode et écart | écart 0, quels que soient méthode et corps |
  | réussit | POST, quels que soient corps lu et écart | corps non lu, quels que soient méthode et écart | écart 25, quels que soient méthode et corps |
- **Conclusion permise** : une hypothèse n'est retenue que si SES prédictions (échoue ET réussit) tiennent sur les 8 bras, 3 répétitions sur 3 ; un tableau qui ne correspond à aucune est rapporté tel quel, sans cause écrite (D291) ; un tableau qui correspond à une combinaison est dit comme tel.
- **Ce que la mesure de l'écart ne dit pas** : si un pool à une connexion non reprise vient d'une règle d'undici ou du hasard du ramasse-miettes ; seule l'issue observable est établie.

---

## Addendum 2 — écrit AVANT l'épreuve sur le fixture réel (la campagne M4 sur la spec modifiée était jouée, le fixture réel jamais mesuré)

**Pourquoi** : la spec modifiée (trois inscriptions SIMULTANÉES, commit `test(e2e): D381 …`) a été rejouée par `neutralize-r45.py --e2e` (M4) : **R45-1 et R45-2 restent `SANS-TITRE`, R45-4 reste `VERT`** — le test `postJson` passe encore sous la mutation. La piste « trois connexions ouvertes ensemble sont libres ensemble » (conclusion de la mesure d'avant, point 1, marquée NON ÉTABLIE) est donc FAUSSE ou incomplète. La matrice portait sur le `fetch` global brut, avec un écart simulé par `setTimeout` : elle n'explique pas ce que le vrai `createVerifiedAccount` laisse dans le pool.

**Ce qu'on mesure** : sur le VRAI harnais (`e2e/fixtures/harness.ts`, importé, jamais recopié), trois armes — (S) `createVerifiedAccount` ×3 SIMULTANÉS, (E) `createVerifiedAccount` ×3 SUCCESSIFS, (A) `apiCall("GET", "/health")` ×3 sans pause (le témoin, connu pour échouer sous keep-alive) — chacune suivie de : le NOMBRE de sockets TCP établies du processus du worker vers le port de l'API (relevé par `Get-NetTCPConnection`, avant le blocage), le blocage (fermeture serveur mesurée + 1 000 ms), un quatrième appel de la même fonction, et son issue. Mutation (la même que R45-2, posée par le lanceur, restaurée et prouvée par empreinte et `git diff`) : `connection: "keep-alive"` ; témoin sans mutation : l'arme (S) sur le harnais intact.
- **Prédictions (écrites avant)** — aucune hypothèse nouvelle n'est avancée ; on lit :
  | | issue du 4ᵉ appel sous keep-alive | sockets établies avant le blocage |
  |---|---|---|
  | (A) témoin | `ECONNRESET` (connu : R45-3 et la spec, D343) | ≥ 1 |
  | (E), (S) | ce que la mesure dit | ce que la mesure dit |
  | (S) sans mutation | réussi (la réparation tient, R-4) | 0 (chaque appel ferme sa connexion) |
- **Conclusions permises** : une arme qui échoue (`ECONNRESET`) prouve que le fixture réel PEUT reproduire la condition sous cette forme d'appel ; une arme qui réussit avec ≥ 1 socket établie dit que la socket n'est pas reprise (la cause reste à chercher) ; une arme qui réussit avec 0 socket dit que rien n'est resté dans le pool. **Aucune cause n'est écrite sans pièce** (D291). Deux répétitions par arme sous keep-alive, une pour le témoin sans mutation.
- **Ce qui ne se mesure pas ici** : l'état interne du pool d'undici ; seuls le nombre de sockets de l'OS et l'issue d'un appel sont lus.
