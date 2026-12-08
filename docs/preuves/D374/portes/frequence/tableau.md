# D374 — tableau des dix passes de `pnpm test` (règle : `../regle-comparaison.md`) — 08/12/2026

Poste sur secteur, `chrome` 0, `headless_shell` 0, aucun autre processus node, RAM libre 7,8 à 8,0 Go à chaque passe (`_index.txt`). Alternance 31c8c3d (départ du lot), 66e07f2 (lot), `pnpm build` entre deux. Sorties : `passe-NN-test.txt` (masquées). Le poste a été tenu éveillé (S-338, une demande limitée à un processus, relâchée et vérifiée relâchée à la fin).

| # | SHA | Heure | Code | Résultat |
|---|---|---|---|---|
| 1 | 31c8c3d | 12:11 | 0 | vert |
| 2 | 66e07f2 | 12:13 | 0 | vert |
| 3 | 31c8c3d | 12:15 | 1 | rouge : `src/account/account-settings-page.test.tsx` > « Canaux de notification — D60 > décocher LES DEUX annonce le refus AVANT d'envoyer » — « Error: 1 avertissement(s) de console dans un fichier NON exempté » (garde des sorties console) |
| 4 | 66e07f2 | 12:17 | 1 | rouge : `src/staff/staff-lock.test.tsx` > « S-297, S-323 … la session a expiré sans qu'aucun appel de l'application ne le dise : la lecture périodique COUVRE l'écran toute seule » — `AssertionError: expected null not to be null` (l.242) |
| 5 | 31c8c3d | 12:19 | 0 | vert |
| 6 | 66e07f2 | 12:22 | 0 | vert |
| 7 | 31c8c3d | 12:24 | 0 | vert |
| 8 | 66e07f2 | 12:26 | 0 | vert |
| 9 | 31c8c3d | 12:28 | 0 | vert |
| 10 | 66e07f2 | 12:30 | 1 | rouge : `src/staff/staff-lock.test.tsx` > « S-299, DR5 … le même membre : sa saisie est là, son brouillon aussi, et le focus revient à l'élément d'où l'on venait (ME-17) » — `AssertionError: expected false to be true` (l.146) |

| Commit | Échecs de `staff-lock` sur 5 | Échecs d'un autre test sur 5 |
|---|---|---|
| 31c8c3d | **0** | 1 (passe 3, `account-settings-page`, garde console) |
| 66e07f2 | **2** (passes 4 et 10, deux tests différents) | 0 |

Les paquets api (2 002 / 2 034 tests), client (583 / 585) et api-client (82 / 86) sont verts à chaque passe ; les échecs sont tous dans `apps/pro`. Aucun test du login, de la MFA, du client d'API ni de `requireSession` n'a rougi.

**Branche de la règle** : 0 sur 5 sur 31c8c3d ET 2 sur 5 sur 66e07f2 → **branche 2** (« effet probable du lot ») : ARRÊT, rien n'est poussé — à cette date. Ce qui a suivi (la réponse du relecteur : lecture, mesure, déterminisme) est dans `../../staff-lock/mesure-et-conclusion.md`.

Les trois passes d'avant la mesure (même commit 66e07f2, arbre propre) : `../test.txt` (passe : `staff-lock` S-322, l.268, `expected 1 to be 2`), `../test-rejeu.txt` (rejeu 1 : `account-settings-view`, garde console) et `avant/test-rejeu-2.txt` (rejeu 2 : `staff-lock` S-322, même message) ; `avant/pro-suite.txt` (suite Pro seule : 91 fichiers, 1 466 tests, verts) et `avant/client-suite.txt` (suite client seule : 48 fichiers, 585 tests, verts).
