# D376 — les rouges, lus contre `52a9c7f` (avant tout code, D334 point 5)

**Code joué** : celui de `52a9c7f` (vérifié : `git diff 52a9c7f..HEAD -- apps packages e2e neutralisation` ne montre que onze fichiers de test, aucun de production). **Tests joués** : ceux du commit `4cca80d` (le commit de test propre qui suit la correction de la première passe de la famille `api`, voir § 4). Pièces masquées : `avant-api.txt`, `avant-pro.txt`, et `avant-api-premiere-passe.txt` ; chacune porte l'empreinte sha256 de chaque fichier de test joué et de ses aides. Lecteur : `lire-rouges.py` (sa calibration à dix bras passe à chaque lancement : `lecture-lire-rouges.txt`).

## 1. Ce qui a été lu

| famille | résultat | classes lues (ventilation du lecteur) |
|---|---|---|
| `api` (`env.spec.ts`) | 1 fichier en échec, **3 tests en échec**, 38 verts | **3 `AssertionError`**, aucune autre classe (après la correction du § 4) |
| `pro` (dix fichiers) | 10 fichiers en échec, **29 tests en échec**, 30 verts | **6 fichiers tombés à la collecte** (module absent) ; **9 `AssertionError`** (`mfa-source-guard.test.ts` : 6 ; `admin-texts.test.ts` : 2 ; `auth-context-mfa.test.tsx` : 1) ; **20 `TypeError`** (`ctx(...).beginLogin is not a function` ×3, `verifyMfa` ×1, `enrollStart` ×1, `enrollConfirm` ×2, `adoptSession` ×1 — et `ADMIN_TEXTS.mfa` indéfini : « Cannot read properties of undefined » ×12) |

## 2. Ce que ces rouges sont — et ne sont pas

- **Des rouges PAR ABSENCE**, comme `regle-portes.md` § 1 le prédisait : le bloc `ADMIN_TEXTS.mfa`, les cinq composants de `admin/mfa/`, `mfa-input.ts`, `mfa-errors.ts` et les cinq méthodes du contexte n'existent pas. Les `TypeError` et les collectes tombées **ne sont PAS des morsures**. Les gardes de l'écran de la consigne (R-2 : un défi n'ouvre aucune session ; les codes absents du DOM après l'acquittement et au démontage ; aucun secret dans l'adresse, l'historique, un stockage ; un 401 lu « code refusé » ; le message des 30 s) **n'ont donc pas encore rougi par `AssertionError` contre le code d'avant** : elles sont écrites, elles sont rouges par absence, **et c'est `neutralize-r78.py`, après le code, qui prouvera qu'elles mordent**.
- **Les neuf `AssertionError` du Pro** sont des gardes qui comptent ce qu'elles trouvent : la garde de source ne trouve aucun des fichiers attendus, `ADMIN_TEXTS.mfa` n'a aucune feuille, la méthode du contexte n'existe pas (le cas « mfa-client-missing » reçoit un message `TypeError` au lieu du nom attendu). Ils prouvent que ces tests ne passent pas par hasard contre l'ancien code.
- **Les 30 tests verts du Pro** sont de deux sortes. Ceux qui existaient et que le lot n'a pas à changer (les deux cas du contexte du rang 76, les cas existants de `admin-texts.test.ts`) : **le bras de contrôle de R-5** — `login()` d'un PRO et l'union au contexte sont inchangés. Et des gardes de BOUCLE qui passent **à vide** contre l'ancien code, faute de feuille ou de fichier à parcourir (les cas de `ADMIN_TEXTS.mfa` après le test de comptage, les gardes de source sur `admin/mfa/`) : **ce vert-là est creux par construction, et c'est exactement pour cela que chacune est précédée d'une garde de COMPTAGE qui, elle, rougit** (« le bloc porte plusieurs feuilles », « les sources de l'étape sont trouvées », D290). Aucune de ces gardes ne sera crue avant la campagne.

## 3. Écart à la prédiction de `regle-portes.md` § 1 (écrit AVANT)

La règle prédisait pour `env.spec.ts` « **rouge par `AssertionError`** sur les cas neufs ». **Vrai après correction ; FAUX à la première passe** : un des trois tests (MF-20) rougissait par une **exception** (`Error: ADMIN_MFA_ENFORCED vaut true, mais la MFA ADMIN n'est pas encore utilisable…`, jetée par `validateEnv` avant toute assertion) — illisible comme morsure (D304, R1).

## 4. Le défaut de la première passe

**Première passe de la famille `api`** (`avant-api-premiere-passe.txt`) : 3 tests en échec, dont UN par exception (« autre : Error: ADMIN_MFA_ENFORCED vaut true… »). Cause : le verdict appelait `validateEnv(...)` directement dans l'`expect`, et l'appel levait. **Correction** (commit `4cca80d`, déclaré par l'extension 1 de la table) : le verdict se lit par une aide qui rend la valeur ou « refusé : <message> », et l'assertion porte sur ce texte ; deux autres tests de la même forme (MF-19, « les deux bras ») ont reçu la même aide. **Seconde passe** : 3 `AssertionError` sur 3. La famille `pro` n'a eu qu'une passe.

## 5. Ce que ces rouges ne couvrent pas

Qu'une garde MORDE (la neutralisation, après le code) ; qu'un `StrictMode` n'adopte pas trop tôt (c'est le test de `mfa-flow.test.tsx` et l'e2e, sur le code qui n'existe pas) ; qu'une valeur attendue est juste (aucune n'est écrite de mémoire : les textes viennent de `ADMIN_TEXTS`, les bornes des schémas partagés, les libellés du formulaire de `messages`) ; la lecture de `login-page-mfa.test.tsx` dont **aucun cas** n'a rougi par assertion (tous par `TypeError`, `T` indéfini) : son premier jeu est celui du code.
