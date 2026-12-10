# D380 R-1 — le relevé, LU dans les sources (rien n'est mesuré ici, rien n'est modifié)

**Corpus parcouru** : 42 fichiers de test (`fichiers.txt`) trouvés par la recherche `AppProviders|ProVenuesProvider|AccountSettingsPage|AccountSettingsView|App` dans `apps/pro/src` et `apps/client/src` (fichiers `*.test.ts(x)`), dont **3** montent `DeletionSection` ; recherche de `DeletionSection` hors tests : 2 fichiers de production (`apps/pro/src/account/account-settings-page.tsx`, `apps/client/src/components/account/account-settings-view.tsx`).

## 1. Qui fait la mise à jour tardive (LECTURE du code, pas mesure)
- **`DeletionSection` (Pro)**, `account-settings-page.tsx:416-449` : un `useEffect` appelle `client.getDeletionRequest()` ; au retour il fait `setCurrent(res)` puis `setLoading(false)` — **gardé par `cancelled`**, remis à `true` au démontage. Une mise à jour qui tombe APRÈS la fin d'un test mais AVANT le démontage de RTL n'est donc pas empêchée par la garde : c'est le motif de D378. **Le texte de chargement est `t("common.loading")`** (ligne 471).
- **`ProVenuesProvider`**, `shell/pro-venues-context.tsx` : `useEffect` qui appelle `venuesApi.listMine()` puis `setSnap(...)` (gardé par `cancelled`). Il ne charge que si un PRO est connecté (`isPro`). Dans le test de la page, `authedRequest` rend `user` pour tout chemin : `listMine` rend un objet, la garde de forme (D120) le traite en liste vide et fait quand même un `setSnap`.
- **Pas d'autre fournisseur asynchrone dans ce montage** : `StaffLayerProvider` est remplacé par `test-setup.ts` (valeur « couche éteinte » rendue directement, ligne 61 de ce fichier) ; `AuthProvider` a fini son `bootstrap` quand `RequireProSession` rend la page.
- **Écrit comme une lecture** : que ces deux-là soient les SEULS émetteurs n'est pas établi par ce relevé ; la mesure d'avant (R-2) les attribue un à un par l'en-tête `stderr |` et le nom du composant.

## 2. Les trois fichiers qui montent `DeletionSection`

### `apps/pro/src/account/account-settings-page.test.tsx` (le fichier visé)
Aucun `afterEach`, aucune attente de fin de chargement commune. `renderPage()` monte `AppProviders` + `RequireProSession` + `AccountSettingsPage`. **Dix-huit tests montent la page** ; l'attente finale de chacun, lue au code :

| Bloc | Tests | Attend la fin du chargement de `DeletionSection` ? |
|---|---|---|
| « écran mot de passe — D42 » | 4 | **non** (finissent sur « Mot de passe actuel », un titre, un message de profil) |
| « écran suppression » | 4 | **oui** (finissent sur un texte ou un bouton que la section ne rend qu'APRÈS son chargement) |
| « écran e-mail » | 1 | **non** |
| « écran profil » | 1 | **non** |
| « Canaux de notification — D60 » | 4 | **non** |
| « écran profil — les deux numéros… » (rang 32) | 4 | **non** |

⇒ **14 tests sur 18 ne l'attendent pas**. Ils ne l'attendent pas non plus pour `ProVenuesProvider`. Les deux tests nommés par les entrées du backlog (« décocher LES DEUX annonce le refus… » en D348/D374, « des lettres, un dixième chiffre… » en D379) sont dans ces 14. Les 4 tests de `AccountMenu` et les `initialsOf` ne montent pas la page.

### `apps/pro/src/staff/staff-team-section.test.tsx`
UN test monte la page (« dans la page Compte, l'ancre vise bien la section e-mail », ligne 360) : il attend `elementAttendu(titre)` (un titre de la page) puis lit des titres, dont celui de la suppression, **sans attendre la fin du chargement**. Le fichier a un `afterEach(() => cleanup())` (ligne 30), pas d'attente. Son `getDeletionRequest` est un double `mockResolvedValue(null)`. Ce fichier n'a pas rougi dans les entrées du backlog lues (D338, D348, D374, D377, D378, D379 nomment `account-settings-page` et `account-settings-view`).

### `apps/client/src/components/account/account-settings-view.test.tsx`
Porte, depuis D378, un `afterEach` qui attend la disparition des TROIS textes « chargement » (catalogue). C'est le fichier que R-2 rejoue 200 fois.

## 3. Les 39 autres fichiers
Ils montent `AppProviders` ou `ProVenuesProvider` sans monter `DeletionSection` (colonne 2 de `fichiers.txt`). Pour eux la question de la consigne se pose au seul `ProVenuesProvider`. **Ce relevé ne les a pas lus un à un** (39 fichiers) : aucune entrée du backlog ne les nomme dans cette famille ; ils sont nommés ici et vont au backlog, sauf s'ils rougissent pendant R-2 ou pendant la porte `test` (R-4).

## 4. Ce que ce relevé ne dit pas
Il ne dit pas LA fréquence, ni que la synchronisation du fichier Pro suffira : c'est R-2 et R-5.
