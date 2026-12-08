# D375 — la PREMIÈRE passe des rouges, lue (contre `c87e19e`, avec les tests de `64ab6fb`)

⛔ **Pourquoi cette pièce existe** : la première lecture a trouvé un défaut de MES tests, avant tout code. Elle est gardée telle quelle (D295 : une pièce ne se réécrit pas), à côté de la passe qui la remplace (`../avant-*.txt`).

Pièces : `avant-api.txt`, `avant-int.txt`, `avant-clients.txt` (masquées ; chacune porte l'empreinte sha256 des fichiers de test joués). Lecteur : `../lire-rouges.py`, calibré à chaque lancement (dix bras).

## Ce qui a été lu

| famille | résultat | lecture |
|---|---|---|
| `api` | 1 fichier tombé à la collecte (`mfa-enroll.spec.ts`, module absent : **PAS une morsure**, prédit) ; 1 test rouge par `AssertionError` (`mfa-source-guard.spec.ts`, « le dossier existe et porte ses modules purs ») | conforme à la prédiction de `regle-portes.md` § 1 |
| `clients` | 4 tests rouges par `TypeError: client.enrollStart / enrollConfirm is not a function` : **PAS des morsures**, prédit | conforme |
| `int` | **39 tests rouges sur 40** : 25 par `AssertionError` (404 là où 200 ou 401 est attendu : des rouges PAR ABSENCE, prédit) ; **14 par `TypeError: Cannot read properties of undefined (reading 'replace')`** ; 1 test vert (le login d'un administrateur sans facteur, drapeau fermé : le bras de contrôle) | **les 14 `TypeError` NE sont PAS prédits** |

## Le défaut trouvé

Quatorze tests décodaient le secret rendu par `start` (`base32Decode(body.secret)`) **sans asserter d'abord le statut**. Contre une route absente, `body.secret` est `undefined` et le décodage lève un `TypeError` AVANT toute assertion. Contre le code de ce lot, **une mutation qui fait refuser `start`** (la cible « retirer la lecture du code d'inscription », par exemple) aurait donc fait rougir ces tests par un `TypeError` — que le lecteur de R1 (D304, D352) classe « PAS une assertion » : la cible aurait été lue MUETTE alors que le test mord. C'est la famille « un test dont le rouge ne se lit pas ».

## Ce qui est corrigé, et comment

Un assistant `secretDe(res)` (dans `apps/api/test/int/admin-mfa-enroll.int-spec.ts`) asserte `expect(res.status, "`start` doit rendre 200").toBe(200)` AVANT de décoder ; les quatorze décodages directs l'emploient (14 remplacements comptés ; les quatre lectures restantes de `.secret` suivent déjà une assertion de statut). **Aucune valeur attendue n'est changée, aucune assertion retirée.** La correction est un commit de test PROPRE, avant les pièces des rouges rejouées.

## Ce que cette pièce ne prouve pas

Qu'après correction tous les rouges se lisent en `AssertionError` : c'est la passe suivante (`../lecture-des-rouges.md`) qui le dit.
