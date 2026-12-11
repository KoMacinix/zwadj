# D381 — conclusion de la mesure d'après (R-3), sur le code de HEAD au lancement, 10/12/2026, secteur

Pièces : `campagne-r45-apres.txt`, `campagne-r45-apres-empreintes.txt`, `non-mute-x3-apres.txt`, `essai-1-simultane.txt` (l'essai qui n'a pas tenu). Règle : `docs/preuves/D381/regle-mesure.md` (addendums 1 et 2) et `regle-portes.md`.

## Ce que le lot change (deux fichiers de code de test, rien d'autre)
1. `e2e/specs/d265-socket-perimee.e2e.ts` : le test `postJson` réchauffe le pool par trois `apiCall("GET", "/health")` sans pause AVANT le blocage, puis appelle `createVerifiedAccount` (son titre est inchangé) ; un test neuf, « source », lit le code de `e2e/fixtures/harness.ts` (commentaires retirés) et exige UN seul site d'appel du `fetch` global — l'appel commun — que `postJson` et `apiCall` appellent ; l'en-tête de la spec dit ce que D381 a mesuré (et retire l'affirmation « trois appels successifs laissent deux connexions libres », fausse pour `createVerifiedAccount`).
2. `neutralisation/neutralize-r45.py` : le lecteur lit une CAUSE PAR TITRE (la garde de source rougit par sa propre phrase, pas par `ECONNRESET`) ; sa calibration passe de 7 à 9 bras ; R45-3 exige en plus le titre « source » ; R45-4 est lue par la garde de source.
`e2e/fixtures/harness.ts` et `e2e/playwright.config.ts` : **empreintes identiques à celles d'avant** (`campagne-r45-avant-empreintes.txt` contre `campagne-r45-apres-empreintes.txt`), aucune ligne d'`apps/` ni de `packages/`.

## Résultat
- **`neutralize-r45.py --e2e` : 4 gardes mordues sur 4, 0 muette, 0 non mesurée, code 0** (avant : 1 sur 4). R45-1 et R45-2 : le test `postJson` rougit par `POST …/auth/register a échoué … ECONNRESET` et le test `apiCall` par `GET …/health … ECONNRESET`. R45-3 : `apiCall` et la garde de source rougissent, et le test `postJson` aussi (un `apiCall` sans correction réchauffe le pool de tout le processus). R45-4 : seule la garde de source rougit, par `expect(received).toBe(expected)`, attendu 1, reçu 2.
- **La spec non mutée : verte trois fois de suite** (4 passés chacune, 0 `ECONNRESET`, fermeture serveur 6 003, 6 003 et 6 021 ms).
- Tous les verdicts sont lus à l'appel `expect` avec l'attendu et le reçu : le lecteur exige `expect(` ET la cause attendue du titre dans son bloc d'erreur.

## Ce que cela ne dit PAS (écrit pour ne pas se lire comme tenu)
1. **La CAUSE pour laquelle un quatrième `createVerifiedAccount` ne reprend pas une connexion morte du pool n'est PAS établie** (`mesure-avant/conclusion.md`, « Suite »). La garde en dépend si peu qu'elle est bâtie sur ce qui se reproduit — l'échauffement par `apiCall` — et non sur une explication.
2. **R45-4 n'a toujours AUCUNE issue observable de comportement** : un `postJson` qui contourne l'appel commun ne fait rien échouer dans la suite d'aujourd'hui. Il est gardé par une lecture de SOURCE (un seul `fetch(` hors commentaires, deux fonctions qui appellent `appelHttp(`), qui ne sait rien de ce que fait le réseau : elle ne voit pas un contournement par un autre client HTTP, ni une correction retirée d'ailleurs que de `appelHttp` (R45-1 et R45-2 couvrent ces cas par comportement).
3. Le test `postJson` mord quand la correction manque à `apiCall` ET à `postJson` ; si seule `postJson` perdait `connection: close` (via une copie de `appelHttp`, par exemple), seule la garde de source le verrait.
4. La spec ajoute une garde de source qui s'exécute aussi sous le `beforeAll` du fichier (une mesure de fermeture serveur d'environ 6 s par worker) : le coût d'une garde de plus est ≈ 0 (13 ms), mais la durée du fichier n'a pas été comparée avant/après à l'état machine.
5. `loginContext` (`context.request`, le client HTTP de Playwright) n'est toujours pas couvert (D343).
