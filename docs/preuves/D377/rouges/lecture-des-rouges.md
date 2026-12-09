# D377 — les rouges, lus contre `ae25ba0` (avant tout code, D334 point 5)

**Code joué** : celui d'`ae25ba0` — vérifié : `git diff ae25ba0 --name-only -- apps/api/src apps/pro/src packages apps/api/test` ne liste que onze fichiers de test (aucun fichier de production). **Tests joués** : ceux du commit `3d46952`, puis, pour la seule famille `client`, ceux du commit `0a25f34` (une correction de MON test, § 3). **Instrument** : `jouer-rouges.py` (famille par famille, empreinte sha256 de chaque fichier joué en tête de chaque pièce, sortie brute hors dépôt, copie MASQUÉE versée) et `lire-rouges.py` (lecteur calibré à chaque lancement : dix bras, tous ✓ ; sortie : `lecture-lire-rouges.txt`). Poste : secteur, Docker et `zwadj-db` en marche.

## 1. Ce qui a été lu

| famille | résultat | classes lues |
|---|---|---|
| `api` (3 fichiers) | **15 tests en échec**, 95 verts | **6 `AssertionError`** (le service : 4 ; `env.spec.ts` : 2), **9 `TypeError`** (le schéma `deletionApproveSchema` absent : 3 ; `decideStepUp` absent : 6) |
| `client` (2 fichiers) | **1 test en échec**, 36 verts | **1 `AssertionError`** (le corps d'`approve` avec un code) |
| `pro` (4 fichiers) | **10 tests en échec**, 38 verts, 2 fichiers tombés | **2 fichiers tombés à la collecte** (la boîte et le classement : modules absents) ; **10 `TypeError`** (les textes de la boîte absents : 2 ; `approveDialog.code` absent dans la page : 8) — **aucun `AssertionError`** |
| `int` (PostgreSQL réel, 1 fichier) | **21 tests en échec**, 3 verts | **21 `AssertionError`**, aucune autre classe |

## 2. Ce que ces rouges sont — et ne sont pas

- **LE rouge de R-2, lu sur PostgreSQL réel** : `S5-1 / R-3 — sans code, drapeau levé`. Contre `ae25ba0`, `POST /admin/deletion-requests/:id/approve` avec une session ouverte et **aucun code** répond **200** et la demande est **`APPROVED`** : `AssertionError: {"id":"…","status":"APPROVED",…}: expected '{"status":200}' to be '{"status":401,"statusCode":401,"message":{"code":"MFA_INVALID",…}}'`. La session volée sans téléphone approuve la suppression — c'est exactement le défaut de MD-8, **mesuré** et pas supposé. Le second cas de ce bloc (une note de décision sans code) rougit de la même façon.
- **Les autres rouges de l'intégration sont, pour la plupart, PAR ABSENCE du champ** : les tests qui envoient `mfaCode` reçoivent le **400** « Unrecognized key(s) in object: 'mfaCode' » du schéma strict d'avant, et les assertions attendent 401 / 200 / 403 / 500. Ils **ne prouvent pas qu'une garde MORD** : la campagne le fera (`neutralize-r79.py`). Écrit, pas tu.
- **Un rouge qui n'en est pas un** : `S5-10` (la fenêtre de la rétrogradation) rougit par l'assertion de `waitBlocked` (« requêtes bloquées sur le verrou : 0 ») — contre l'ancien code la requête n'attend pas le facteur ; c'est l'instrument de l'entrelacement qui le dit, pas le comportement mesuré.
- **Les 3 verts de l'intégration sont les bras de contrôle** (R-1, le drapeau fermé) : « sans code : 200 » en drapeau fermé, « rejeter sans code : 200 ; une clé `mfaCode` au rejet : 400 ; la liste sans code », « une clé inconnue au corps d'`approve` : 400 ». Ils prouvent l'état d'AVANT, pas une garde neuve.
- **Les rouges de l'unité et de l'écran sont par absence** (module, fonction, clé de texte absents) : aucun n'est une morsure. Les 36 verts du client sont les bras de contrôle — dont **le 401 `MFA_INVALID` n'est ni rafraîchi ni rejoué**, vrai AVANT ce lot : c'est une **garde à conserver**, pas un défaut trouvé.

## 3. Écart à `regle-portes.md` § 1 (écrit AVANT), et un défaut de mon test

- La règle prédisait « `admin-client.test.ts` : rouge par `AssertionError` ». **Faux à la première passe** : le fichier est **tombé à la collecte** (`Unterminated regular expression`, ligne 111) — **un défaut de MON test** : l'échappement `\r\n` d'une expression régulière a été converti en vrais retours à la ligne par la couche qui a transporté mon texte (c'est la classe de D289 : un texte qui traverse un interpréteur est du code qu'on lui donne). Pièce : `avant-client-premiere-passe.txt`. Corrigé par le commit `0a25f34` (le littéral est construit avec le caractère barre oblique inverse), **sans autre changement** ; la famille a été **rejouée en entier** (`avant-client.txt`) : **1 `AssertionError`**, comme prédit. Aucune autre pièce n'est touchée par cette correction (les empreintes des autres fichiers sont celles de `3d46952`).
- Les autres prédictions tiennent : `env.spec.ts` et le service rougissent par `AssertionError` ; `decideStepUp` absent rougit par `TypeError` (écrit « pas une morsure ») ; la boîte et le classement tombent à la collecte ; le cas « sans code » de l'intégration rougit par `AssertionError` ; les modes qui ne peuvent pas rougir par absence sont verts.

## 4. Ce que ces rouges ne prouvent PAS

Qu'une garde mord ; qu'une valeur attendue est juste (les codes se dérivent du module pur de MFA-1, les textes de `ADMIN_TEXTS`, les statuts de l'énumération) ; que l'écran réel se comporte comme son double (`stepUp` du faux serveur : l'e2e le jouera sur un vrai navigateur).
