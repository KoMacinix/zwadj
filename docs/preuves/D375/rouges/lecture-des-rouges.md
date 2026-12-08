# D375 — les rouges, lus contre `c87e19e` (avant tout code, D334 point 5)

**Code joué** : celui de `c87e19e` (vérifié : `git diff c87e19e -- apps packages` ne montre que sept fichiers de test, aucun de production). **Tests joués** : ceux de `d7f79f3` (le commit de test propre qui suit la correction de la première passe : `premiere-passe/lecture.md`). Pièces masquées : `avant-api.txt`, `avant-int.txt`, `avant-clients.txt` ; chacune porte l'empreinte sha256 des fichiers de test joués et de leurs aides. Lecteur : `lire-rouges.py`, calibré à chaque lancement (dix bras, tous ✓) ; sa sortie : `lecture-lire-rouges.txt`.

## 1. Ce qui a été lu

| famille | résultat | classes lues (ventilation du lecteur) |
|---|---|---|
| `api` | 2 fichiers en échec, 1 test en échec, 15 verts | 1 fichier tombé à la collecte (`mfa-enroll.spec.ts` : module absent) ; 1 `AssertionError` (`mfa-source-guard.spec.ts` : « le dossier existe et porte ses modules purs ») |
| `int` | 39 tests en échec, **1 vert**, sur 40 | **39 `AssertionError`**, aucune autre classe |
| `clients` | 4 tests en échec, 21 verts | 4 `TypeError` (`client.enrollStart` / `client.enrollConfirm` « is not a function ») |

## 2. Ce que ces rouges sont — et ne sont pas

- **Des rouges PAR ABSENCE.** Les 39 `AssertionError` de l'intégration sont des `404` (ou un corps sans `secret`) là où un `200` ou le `401 MFA_INVALID` est attendu : **les deux routes n'existent pas**. Ils prouvent que le test ne passe pas par hasard contre l'ancien code ; ils **ne prouvent PAS qu'une garde mord** — c'est la neutralisation de chaque garde, après le code (`neutralize-r77.py`), qui le dit.
- **Les rouges d'un module absent ou d'une méthode absente (`api` : collecte ; `clients` : `TypeError`) ne sont PAS des morsures** : prédit par `regle-portes.md` § 1, écrit comme tel.
- **Le seul test vert de l'intégration** est le login d'un administrateur sans facteur, drapeau FERMÉ (« une SESSION, jamais un défi — inchangé ») : le bras de contrôle de MD-B2, vrai aujourd'hui et qui doit le rester.

## 3. Écart à la prédiction de `regle-portes.md` § 1 (écrit AVANT)

La règle prédisait « les bras de contrôle (un défi `ENROLL` présenté à `verify` reste refusé ; le login drapeau fermé et drapeau levé) : **verts** ». **Vrai pour le login drapeau fermé ; FAUX pour « un défi ENROLL à `verify` »** : ce bras vit DANS le test « MD-9g », qui appelle aussi `start` et `confirm` : il est rouge en bloc. Le comportement de `verify` n'est donc pas mesuré par un test vert isolé contre `c87e19e`. **Ce qui le couvre malgré tout** : `admin-mfa-login.int-spec.ts` (D374, non modifié : « sans facteur, le défi est d'INSCRIPTION (ENROLL) — et il n'ouvre aucune session à la vérification », ligne 159, et le test qui force la finalité `ENROLL` en base, ligne 227) joue déjà ce refus, et il fait partie des portes. Écrit, pas corrigé : séparer ce bras en un test propre serait une modification des tests APRÈS les rouges, sans objet pour une assertion que le code d'aujourd'hui tient déjà.

## 4. Le défaut de la première passe

14 tests rougissaient par `TypeError` (décodage d'un secret absent) : corrigés par un assistant qui asserte le statut d'abord, **avant** cette passe. Détail : `premiere-passe/lecture.md`. Résultat : zéro rouge d'intégration hors `AssertionError`.

## 5. Ce que ces rouges ne couvrent pas

Un défaut du code qui n'existe pas encore ; une course (elle ne se mesure qu'avec les routes) ; le journal réel et les en-têtes (même raison) ; les 13 tests unitaires de `mfa-enroll.spec.ts` (tombés à la collecte : leur premier jeu est celui du code).
