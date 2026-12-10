# D381 — lecture adverse d'ouverture (rang 83)

Écrite par la session de code, AVANT toute mesure et avant tout `.md` d'autorité. Ce n'est PAS une session à froid : c'est la liste des façons dont le plan peut se tromper, relevée en relisant `e2e/fixtures/harness.ts`, `e2e/specs/d265-socket-perimee.e2e.ts` et `neutralisation/neutralize-r45.py` à l'état `0f011bf`. Rien ici n'est une mesure ; chaque point se range en « à mesurer ».

## LA-1 — l'hypothèse de D376 est peut-être la mauvaise (corps posté / pas de corps)
D376 : « le test `postJson` poste un corps, le test `apiCall` n'en poste pas ». Une autre lecture du code, sans mesure : `createVerifiedAccount` appelle `postJson(…/auth/register)` et, quand le statut est 201, **ne lit jamais le corps de la réponse** (`res.text()` n'est appelé que dans la branche d'erreur). Avec le `fetch` global (undici), une réponse dont le corps n'est pas consommé ne rend pas sa connexion au pool tant que le corps n'est pas lu ou ramassé : trois appels successifs ne laisseraient alors **aucune** connexion libre pour le quatrième. Si c'est la cause, la condition de D343 (« deux connexions libres dans le pool ») **ne peut pas être produite** par ce test, quelle que soit la mutation. À distinguer par la mesure : corps lu contre corps non lu, tout le reste égal.
- Ce que cela rendrait faux : écrire « le corps posté est la cause » sans avoir mesuré ; corriger le test en lui faisant poster un corps à `apiCall`.

## LA-2 — R45-4 est peut-être une mutation équivalente AUJOURD'HUI
Si LA-1 tient, un `postJson` qui contourne l'appel commun ne change aucun comportement observable de la suite : ses connexions ne sont jamais réutilisables (corps non lus). La cible « VERT » n'est alors pas une garde muette : c'est une mutation sans effet **tant que le corps n'est pas lu** — elle deviendrait réelle le jour où `createVerifiedAccount` lit le corps. R-2 ordonne alors : retirer par écrit OU ajouter la garde de SOURCE qui manque. Risque : retirer sans preuve, ou ajouter une garde de SOURCE qui rougit sur un commentaire (le dépôt a déjà payé cette faute : D187, D205).

## LA-3 — réchauffer le pool par un appel `fetch` direct de la spec fausserait la baseline
Pour faire reproduire la condition par le test `postJson`, une tentation : peupler le pool depuis la spec par des `fetch` bruts en keep-alive. **Mauvaise idée à mesurer avant de l'écarter ou de la retenir** : une requête portant `connection: close` peut, selon undici, partir sur une socket inactive déjà dans le pool ; la spec lèverait alors `ECONNRESET` **sans mutation**, ce qui est le cas d'ARRÊT de R-4 vu à l'envers (un rouge qui ne vient pas de la réparation retirée). Le seul réchauffage neutre est celui qui passe par l'appel commun lui-même (`apiCall`) : sous la correction il n'y laisse rien dans le pool.

## LA-4 — le lecteur du harnais ne sait lire qu'une cause (`ECONNRESET`)
`lire_playwright` exige `ECONNRESET` dans le bloc d'erreur de chaque titre. Une garde de SOURCE rougirait par une autre cause (un `expect` sur du texte de source) : avec le lecteur tel quel, elle serait classée `AUTRE-CAUSE`, donc « muette », alors qu'elle mord. Toute cible qui change de cause change le lecteur, **et sa calibration à deux bras** (un cas qui mord par la bonne cause, un qui rougit par une autre) — sinon on déclare mordue une cible lue par un lecteur qui n'a jamais vu ce cas.

## LA-5 — « SANS-TITRE » couvre des causes opposées
`SANS-TITRE` dit « un titre attendu n'est pas en échec ». Il ne dit pas si le test a **passé** (la mutation n'a pas d'effet sur lui) ou **n'a pas tourné** (collecte, crochet). La sortie brute des deux cibles R45-1 et R45-2 se lit AVANT de conclure : le test `postJson` y est-il « ok » ou absent ?

## LA-6 — le montage de D343 est sensible à la durée de blocage et à la fermeture serveur
La spec mesure la fermeture serveur à chaque lancement (≈ 6 s) puis bloque plus longtemps. Une mesure faite sur un poste chargé, ou le serveur d'API relancé par `nest start` sans surveillance, change cette durée : toute comparaison avant/après se fait sur secteur, serveurs neufs, et la valeur mesurée s'imprime à côté du verdict (D290).

## LA-7 — « la spec non mutée verte trois fois » ne suffit pas à prouver qu'elle mord
Trois verts sans mutation ne disent rien d'une garde. Seule la campagne (ancre 1 → 0 ET marqueur n → n + 1, D286), lue par l'appel `expect`, le dit. Le plan garde les deux : trois verts non mutés ET la campagne.

## LA-8 — périmètre : le harnais e2e ne doit pas bouger
`e2e/fixtures/harness.ts` est la réparation ; le toucher, même pour l'exporter, change le fichier que la campagne mute (ancres) et fait un second sujet. Si une garde ne peut s'écrire sans lui, c'est un ARRÊT de rapport, pas une extension silencieuse.

## LA-9 — comptage
Le compteur POUR MÉMOIRE passe de SOIXANTE à SOIXANTE ET UN : ce lot écrit du code de test (spec, harnais de neutralisation), il compte (D283). Aucune certification, aucune marque.

## Ce que cette lecture n'a PAS fait
Elle n'a rien exécuté. Elle n'est pas à froid. Aucune de LA-1 à LA-6 n'est établie : ce sont des hypothèses à mettre à l'épreuve par la règle de la mesure (`regle-mesure.md`).
