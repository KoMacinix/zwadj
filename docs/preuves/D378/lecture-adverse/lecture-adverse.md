# D378 — lecture adverse d'ouverture (lecture seule, AVANT toute mesure et toute écriture d'autorité)

Statut de chaque affirmation : **LU** (au code, ligne citée) ou **INFÉRÉ**. Rien n'est MESURÉ ici : la mesure est `regle-mesure.md`.

## 1. Ce qui est lu
- **LU** `bookings-section.tsx` : `useEffect(() => { void load(); }, [load])` ; `load` fait `await bookings.listMine()` puis `setRows(...)` et `setError(null)`. La section ne rend rien tant que `status !== "authenticated"`. Elle construit son client par `createBookingsClient(api.authedRequest)` — le VRAI client d'API, branché sur le double `authedRequest` du test.
- **LU** `visit-bookings-section.tsx` : même forme (`load` dans un effet, `setRows` après l'attente) ; son client est `createVisitBookingsClient(api.authedRequest)`.
- **LU** `account-settings-view.tsx:509-510` : les DEUX sections sont montées dans la page compte, toujours.
- **LU** `account-settings-view.test.tsx` : `makeAuth` donne `authedRequest: vi.fn().mockResolvedValue(user)` — une réponse qui n'est PAS un tableau ⇒ les deux sections finissent par `setRows([])` (la garde de forme). Le test ne dit nulle part que ces deux sections existent : **aucune attente, aucun double dédié**.
- **LU** les tests de la vue qui se terminent SANS attente postérieure à l'apparition du formulaire (dernière instruction = une assertion synchrone après un `findBy…` du formulaire) : « affiche prénom/nom/téléphone… », « hasPassword=false… », « les conséquences sont affichées… », « un numéro enregistré s'affiche… », « ⚠ un premier chiffre refusé reste SEUL… » (le test nommé par le rouge de D377). Les autres finissent par un `waitFor`/`findBy` sur un autre objet (appel du client de compte, texte), qui ne porte pas sur les sections.
- **LU** `test-setup.ts` : la garde console collecte `console.error`/`warn` pendant chaque test et JUGE dans un `afterEach` (`expect(captures.length).toBe(0)`) pour un fichier non exempté ; `account-settings-view.test.tsx` n'est pas exempté (D377 : « fichier NON exempté »). `globals: true` ⇒ le nettoyage automatique de RTL est un `afterEach`.

## 2. Ce qui est INFÉRÉ (à confronter à la mesure)
- **INFÉRÉ** : `authedRequest` résout en un tour de microtâches ; le formulaire (donc le `findBy…`) apparaît à l'authentification, au MÊME rendu que le montage des deux sections, dont les effets lancent leurs `load`. Un test dont la dernière instruction est synchrone peut donc se terminer — ou être interrompu par le nettoyage — **avant** que ces deux `setRows` n'aient eu lieu ; selon l'ordonnancement (charge du poste), le `setRows` tombe avant le démontage (⇒ avertissement `act`, attribué au test en cours) ou après (⇒ rien). C'est une course sur la cadence, pas sur un comportement : cela explique « 5 contre 0 » et « vert au rejeu ».
- **INFÉRÉ** : cinq avertissements = deux sections × plusieurs mises à jour (`setRows`, `setError`) ou plusieurs tests voisins touchés.
- **INFÉRÉ** : la correction est d'attendre, dans le test, l'état final des deux sections (le texte « chargement » des deux a disparu) — un ÉVÉNEMENT, pas un délai.

## 3. Pièges relevés AVANT d'écrire la règle
1. **Mesure confondue (D209-1)** : compter « rouge/vert » ne distingue pas un avertissement venu des sections d'un avertissement venu d'ailleurs ⇒ la règle compte les lignes `An update to <Section> … not wrapped in act` PAR NOM de composant.
2. **Attente trop tôt** : `waitFor(() => expect(queryByText(loading)).toBeNull())` passe aussitôt si les sections ne sont pas encore montées (statut non authentifié) ⇒ l'attente doit suivre le `findBy…` du formulaire (qui implique l'authentification).
3. **Attente qui masque** : elle doit s'exprimer sur les DEUX textes « chargement » (réservations et rendez-vous) ; attendre un seul laisse l'autre tomber.
4. **Garde qui ne mord plus** : l'attente ne doit pas absorber le bruit — la garde console reste jugée à `afterEach` ; R-3 la neutralise.
5. **Hors périmètre** : `bookings-section.test.tsx` et `visit-bookings-section.test.tsx` ont leurs propres tests ; non touchés ; `account-settings-page.test.tsx` (Pro) hors lot (R-5).
6. **Ordre des crochets** : si l'attente vit dans un `afterEach`, son ordre face au nettoyage de RTL compte ⇒ préférer une attente DANS le corps du test (via une aide), qui ne dépend d'aucun ordre de crochets.

## 4. Verdict d'ouverture
Aucun fichier de production à modifier à la lecture (R-2 tient). Un arrêt s'imposerait si la mesure montrait que l'avertissement vient d'un composant autre que ces deux sections ou d'une mise à jour qu'aucune attente du test ne peut couvrir.
