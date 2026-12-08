# D374 — règle des rouges, des mesures, des campagnes, des portes et de l'e2e — commitée AVANT toute mesure et avant le premier code

**Sources** : la consigne du rang 76 (`consigne.md`) ; la table d'ouverture ; la lecture adverse et les modes de défaillance ; `docs/preuves/D372/regle-portes.md` et `docs/preuves/D373/regle-portes.md` (§ 5, § 6), sauf ce qui est écrit ici ; R-9 de D340 et D290 (batterie).

⛔ Des critères et des prédictions écrits AVANT de mesurer. Une mesure qui les contredit se lit et s'écrit comme telle (D291). Un défaut d'INSTRUMENT découvert à un point d'arrêt arrête la mesure, pas le lot (D298).

## 1. Les rouges — contre `31c8c3d`, versés AVANT le commit du code (D334, 5)

- **Quand** : les tests du lot écrits et commités (commit de tests, sans une ligne de production), le code de production encore celui de `31c8c3d` (vérifié : `git diff 31c8c3d -- apps/api/src packages apps/pro/src apps/client/src` ne montre que des fichiers de test).
- **Commande** : depuis la racine `C:/…` (majuscule, note de D360), `python3 docs/preuves/D374/rouges/jouer-rouges.py <hors dépôt> avant api int clients` ; puis `python3 docs/preuves/D374/rouges/lire-rouges.py <hors dépôt>` (lecteur calibré à chaque lancement). Pièces versées MASQUÉES (jetons, codes, nom d'utilisateur).
- **Familles** : `api` (les specs unitaires neuves et modifiées de l'API) ; `int` (`admin-mfa-login.int-spec.ts`) ; `clients` (`auth-client.test.ts`, les deux `auth-context-mfa.test.tsx`).
- **Prédictions** :
  - `mfa-session.spec.ts` et `admin-access-mfa.spec.ts` : **tombés à la collecte** (modules ou exports absents) — PAS des morsures ;
  - les specs existantes modifiées mécaniquement (`roles.guard.spec.ts`, `auth.service.spec.ts`, `google-auth.spec.ts`, `jwt-auth.guard.spec.ts`, `mfa-verifier.spec.ts`) : **vertes** à l'exécution (vitest ne type pas ; un paramètre de plus est ignoré par JavaScript) — sauf les tests NEUFS qui y sont ajoutés, rouges par `AssertionError` ;
  - les gardes de source modifiées : **rouges par `AssertionError`** (fichiers absents, importeurs absents) ;
  - `admin-mfa-login.int-spec.ts` : **rouge par `AssertionError`** sur le cœur de R-3 — un ADMIN, drapeau « levé » par l'option (ignorée par `31c8c3d`, qui ne connaît pas le fournisseur), **reçoit un jeton et un cookie** ; `POST /auth/mfa/verify` rend **404** (route absente) là où 401 `MFA_INVALID` est attendu ; le compte promu reçoit un jeton ADMIN au renouvellement (MD-6 a). Les bras « drapeau fermé » et « un CLIENT ne voit jamais de défi » : **verts** (comportement d'aujourd'hui) ;
  - `auth-client.test.ts` : les tests neufs rouges (`verifyMfa` absent : `TypeError` — PAS une morsure, écrit comme tel ; le jeton d'un défi gardé : `AssertionError`) ;
  - `auth-context-mfa.test.tsx` (Pro, client) : **rouges par `AssertionError`** (un défi ouvre aujourd'hui une session « authentifiée » sans utilisateur).
- **Ce que les rouges ne prouvent PAS** : qu'une garde MORD (c'est la neutralisation, après le code) ; qu'une course est tenue.

## 2. Les mesures (après le code)

- **R-4** : `admin-mfa-login.int-spec.ts` compte, par l'événement `query` du client Prisma de l'application de test, les requêtes émises PENDANT le garde sur une route ADMIN (attendu **1**, la jointure) et sur une route sans ADMIN (attendu **0**). La sortie du test est versée dans `mesures/requetes-garde.txt`. Si deux requêtes : la jointure est réécrite AVANT de conclure.
- **R-5 / M31** : les consommateurs du login, drapeau fermé — `pnpm --filter @zwadj/pro test`, `pnpm --filter @zwadj/client test`, `pnpm --filter @zwadj/api-client test` dans les portes ; le relevé des sites qui appellent `login(` hors tests (avant, après) dans `mesures/consommateurs-login.txt`.

## 3. La campagne après le code

1. `python3 neutralisation/neutralize-r76.py --int` sur secteur. Cibles : les modes de `modes-de-defaillance.md` (colonne « cible »). Mutation prouvée posée (D286) ; morsure LUE (`AssertionError`, R1, D304, D352) ; titres relevés (`R76_DECOUVERTE=1`). **Contrôle de périmètre sur la plage CLOSE du lot** (S-373) : `31c8c3d` → le commit de code ; aucun fichier hors de la table.
2. **Les campagnes que le lot TOUCHE** : `python3 docs/preuves/D355/neutralisation/lancer-touchees.py 31c8c3d08ef43e9d87716ecfb711e57960ec1800 <hors dépôt>`, sur le MÊME arbre que les portes. Toute campagne désignée est déclarée par son chemin complet dès sa désignation (règle D360, 1 b), puis jouée EN ENTIER (avec `--int` si elle en a).
3. **R-6 (S-448)** : l'outil ignore les fichiers `.py`. Le lot touche UN `.py` hors de `docs/preuves/` : `neutralisation/neutralize-r76.py` (le harnais neuf). Vérification à la main : quelles campagnes LISENT un `.py` touché (`grep` des noms dans `neutralisation/neutralize-*.py`) ; attendu **0**. Versé dans `neutralisation/couverture-py.txt`.
4. Empreintes de tous les harnais avant et après : identiques.

## 4. Les six portes et l'e2e

`bash docs/preuves/D340/portes/passe-secteur.sh <dossier hors dépôt>` (non modifié) après la DERNIÈRE modification de code ; puis une seconde passe `pnpm test:e2e` seule : **deux passes vertes consécutives**. Journaux versés MASQUÉS. **Prédiction** : six portes à 0 ; comptes : API 2 002 + les tests neufs ; intégration 1 122 + ceux du fichier neuf ; Pro 1 464 + neufs ; client 583 + neufs ; api-client 82 + neufs ; **e2e 143 passés + 1 ignoré, INCHANGÉ** (aucune spec e2e neuve : LA-18). Intermittences connues : `r62`, `session-switch.test.tsx`, `staff-lock.test.tsx`, l'injection de `Reflector` (D355). Un rouge hors lot : **rejeu unique** (règle de D340).

## 5. Les audits de secrets (D298, l'outil de D373)

- **(a)** avant le commit des pièces des rouges : `python3 neutralisation/audit-secrets.py --sortie docs/preuves/D374/audit-secrets-d374a.txt` ; tri contre `docs/preuves/D373/audit-secrets-d373b.txt` par `docs/preuves/D299/outils/alertes-nouvelles.py`, chaque alerte nouvelle lue au contexte, versée dans `tri-audit-d374a.txt`.
- **(b)** avant le commit des pièces d'après le code ; tri contre (a).
- ⛔ Le contrôle de fin de lot vérifie par `git` que chaque sortie d'audit est commitée avant, ou avec, les pièces qu'elle couvre. Une redirection de sortie ne crée jamais une pièce dans l'arbre avant le contrôle : les bruts vont HORS dépôt.

## 6. Le masquage

Toute pièce versée passe par `docs/preuves/D372/outils/masquer-codes.py` (codes TOTP, de secours, d'inscription, clés) puis `docs/preuves/D372/outils/verser.py` (jetons de 43 caractères — dont les jetons de défi —, nom d'utilisateur). Les tests du lot n'impriment ni code, ni jeton, ni clé.

## 7. Ce que ce lot écrit sur la machine de Ko (règle de D337)

Aucune lecture ni écriture de la base de développement ; aucun `.env` ; les bases jetables de `test:int` et de l'e2e.

## 8. Les deux échecs de la porte `test` de ce lot, et ce qu'ils sont devenus (08/12/2026) — écrit APRÈS la mesure, pas avant

| Passe | Pièce | Fichier de test | Test | Message exact |
|---|---|---|---|---|
| passe du 07/12 (sur `c577cf5`) | `portes/test.txt` | `apps/pro/src/staff/staff-lock.test.tsx` (ligne 268) | « S-297, S-323 — l'interrogation de K-17 … > ⛔ S-322 : une lecture SILENCIEUSE qui échoue (réseau, réponse mal formée) ne met PERSONNE dehors — l'application reste là » | `AssertionError: expected 1 to be 2 // Object.is equality` |
| rejeu unique du 07/12 | `portes/test-rejeu.txt` | `apps/client/src/components/account/account-settings-view.test.tsx` | « profil CLIENT — le téléphone (facultatif) est le champ partagé : mobile seulement > ⚠ un premier chiffre refusé reste SEUL avec son message — un fixe ne se tape pas » | `AssertionError: 5 avertissement(s) de console dans un fichier NON exempté.` (`src/test-setup.ts:168:5`, `An update to BookingsSection inside a test was not wrapped in act(...)`) |
| rejeu 2 du 08/12 (arrêt de la session, avant la mesure) | `portes/frequence/avant/test-rejeu-2.txt` | `apps/pro/src/staff/staff-lock.test.tsx` (ligne 268) | le MÊME test que la passe | `AssertionError: expected 1 to be 2 // Object.is equality` |

**Ce qu'ils sont — MESURÉ** (`portes/frequence/`, `staff-lock/mesure-et-conclusion.md`) :
- `staff-lock.test.tsx` : l'intermittence existe sur `31c8c3d`, le commit d'AVANT le lot (suite Pro seule : S-297 rouge, 1 sur 3 ; sous charge CPU : 1 sur 12 ; la porte complète : 0 sur 5), et sur `66e07f2` (la porte complète : 2 sur 5 ; sous charge CPU : 5 sur 12). **Cause MESURÉE** par une sonde : à la sortie de `monteActif`, les effets passifs de la garde (minuterie d'interrogation, écouteur `focusin`) n'avaient pas tourné dans 11 montages sur 1 000, et dans aucun sur 1 000 avec un vidage explicite. **Corrigée** (`813a753`, synchronisation seule, `staff-lock/modification.md`) : 24 exécutions sous charge vertes sur 24 (12 sur chaque commit), puis CINQ portes `test` consécutives vertes sur 5 (`portes/cinq/`).
- `account-settings-view.test.tsx` (client) : la garde des sorties console, famille connue du backlog (D338, D340, D348) ; **non touchée** (consigne du relecteur, point 4) ; une occurrence sur 66e07f2 ; et `account-settings-page.test.tsx` (Pro, même famille) a rougi UNE fois sur 5 sur `31c8c3d` (`portes/frequence/passe-03-test.txt`). Entrée du backlog : « LA PORTE `test` ROUGE À LA PASSE ET AU REJEU UNIQUE DE D374 », annotée.
- ⚠ **Écrit pour ne pas se lire comme tenu** : la modification supprime une cause MESURÉE ; **elle ne prouve pas une fréquence nulle**, et la fréquence plus élevée observée sur `66e07f2` (7 sur 20 contre 2 sur 20, p ≈ 0,13) n'est ni expliquée ni exclue.
