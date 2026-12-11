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
