# D381 — conclusion de la mesure d'avant (R-1), sur `0f011bf`, 10/12/2026, secteur

Pièces : `campagne-r45-avant.txt` (M1), `matrice/matrice-sortie.txt` (M2), `non-mute-x3.txt` (M3), `etat-machine.txt`, empreintes. Règle : `docs/preuves/D381/regle-mesure.md` (addendum 1 compris), commitée avant.

## M1 — la campagne telle qu'elle est : EXACTEMENT l'attendu de D376
`neutralize-r45.py --e2e`, code 1 : **1 garde mordue sur 4**. R45-3 MORD (le test `apiCall` rougit par `ECONNRESET`, lu en `expect`). R45-1 et R45-2 : `SANS-TITRE` ; R45-4 : `VERT`.
Lecture de la sortie brute (LA-5) : sous R45-1 et R45-2, le test `postJson` est **`ok`** (il tourne et il PASSE : la mutation n'a aucun effet sur lui) et le test `apiCall` est `x` par `ECONNRESET` ; sous R45-4, les deux sont `ok`. Ce n'est donc ni une collecte ratée ni un crochet : la garde `postJson` ne reproduit pas la condition.

## M2 — pourquoi : la matrice (24 bras sur 24, 3 répétitions chacun, fermeture serveur mesurée à 6 016 ms)
| écart entre les appels | GET lu | GET non lu | POST lu | POST non lu |
|---|---|---|---|---|
| 0 ms | `ECONNRESET` ×3 | `ECONNRESET` ×3 | `ECONNRESET` ×3 | `ECONNRESET` ×3 |
| 25 ms | réussi ×3 | réussi ×3 | réussi ×3 | réussi ×3 |
- **H0 (D376 : le corps posté) est RÉFUTÉE** : POST échoue à écart 0, GET réussit à écart 25.
- **H1 (le corps de réponse non lu) est RÉFUTÉE** : « non lu » échoue à écart 0 et « lu » réussit à écart 25.
- **H2 (l'écart entre les appels) tient sur les 8 bras, 3 sur 3** : l'échec ne dépend QUE de l'écart. Trois appels sans pause laissent des connexions libres, qui meurent pendant le blocage ; trois appels espacés n'en laissent aucune de reprenable.
- ⚠ **Ce que la matrice n'établit PAS** : elle mesure le `fetch` global brut, pas le fixture réel ; l'écart de 25 ms est un SUBSTITUT de l'`UPDATE` PostgreSQL de `createVerifiedAccount` (sa durée réelle n'est pas mesurée, ni le seuil d'écart à partir duquel le pool cesse de garder une connexion reprenable) ; le mécanisme d'undici n'est pas lu. Le lien « le fixture réel est espacé, donc son test ne reproduit pas » est une **inférence** appuyée par M1 (le test `postJson` passe sous keep-alive), pas une mesure directe.

## M3 — R-4 : la réparation tient (spec non mutée ×3)
Trois passes, **3 passés chacune, 0 `ECONNRESET`** (la fermeture serveur mesurée : 6 004, 6 016, 6 008 ms). R-4 ne s'applique pas.

## Ce que cela commande (à prouver ensuite, pas encore mesuré)
1. R45-1 et R45-2 : le test `postJson` doit être rendu capable de reproduire la condition — sans toucher au harnais, sans nouvelle tentative, sans délai allongé. Piste (NON ÉTABLIE) : l'appeler avec trois inscriptions SIMULTANÉES (trois connexions ouvertes ensemble, donc libres ensemble), au lieu de trois inscriptions successives espacées.
2. R45-4 : si ce test reproduit la condition quand `postJson` contourne l'appel commun, la cible mord ; sinon elle est une mutation équivalente à retirer par écrit ou à couvrir par une garde de SOURCE (R-2).
3. La spec de garde et son en-tête de commentaire disent « trois appels successifs … deux connexions libres » : faux pour `createVerifiedAccount` d'après M2 ; le commentaire se corrige avec le test.

---

## Suite — l'essai 1 (« trois inscriptions simultanées ») N'A PAS TENU, et l'épreuve sur le vrai harnais dit pourquoi on ne le sait pas encore
Pièces : `docs/preuves/D381/mesure-apres/essai-1-simultane.txt` (M4, la campagne sur l'essai : R45-1 et R45-2 `SANS-TITRE`, R45-4 `VERT`, 1 garde sur 4) ; `reel/reel-sortie.txt` (l'épreuve de l'addendum 2, 7 exécutions, harnais restauré et prouvé à chacune). Sous la mutation `connection: keep-alive` (celle de R45-2), sur le vrai fixture :

| arme (trois appels, puis blocage de 7 s, puis un quatrième de la même fonction) | sockets établies avant le blocage | 4ᵉ appel |
|---|---|---|
| `apiCall("GET", "/health")` sans pause (témoin) | 2, 2 | `ECONNRESET` ×2 |
| `createVerifiedAccount` successifs | 1, 1 | réussi ×2 |
| `createVerifiedAccount` simultanés | 3, 3 | réussi ×2 |
| `createVerifiedAccount` simultanés, harnais INTACT (la correction) | 0 | réussi ×1 |

- **Mesuré** : sous keep-alive, trois inscriptions simultanées laissent TROIS sockets établies et le quatrième appel `createVerifiedAccount` **réussit quand même**. L'idée « des connexions libres, donc reprises » (conclusion ci-dessus, point 1) est **fausse pour le fixture réel**.
- **Mesuré aussi** : le correctif de D343 tient (0 socket, réussi) : R-4 ne s'applique pas.
- **NON ÉTABLI — la cause** : pourquoi un quatrième appel `createVerifiedAccount` ne reprend pas une des trois sockets alors qu'un quatrième `apiCall` en reprend une des deux. La matrice sur le `fetch` brut (POST, écart 0 : `ECONNRESET`) et le fixture réel (POST, simultané : réussi) ne s'accordent pas ; les différences restantes (le travail PostgreSQL du fixture, le corps de réponse jamais lu, la simultanéité) ne sont pas séparées. Écrit tel quel : aucune cause n'est avancée sans pièce (D291).
- **Ce qui est utilisable sans connaître la cause** : le témoin (`apiCall`, GET) échoue de façon reproductible sous keep-alive, 2 sur 2 sur le vrai harnais et 6 sur 6 dans la matrice à écart 0. Un échauffement par `apiCall` laisse donc des connexions mortes dans le pool de TOUT le processus ; reste à mesurer, par la campagne sur le vrai test, si le premier appel `createVerifiedAccount` qui suit en reprend une.
