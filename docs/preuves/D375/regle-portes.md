# D375 — règle des rouges, des mesures, des campagnes, des portes et de l'e2e — commitée AVANT toute mesure et avant le premier code

**Sources** : la consigne du rang 77 (`consigne.md`) ; la table d'ouverture ; la lecture adverse et les modes de défaillance ; `docs/preuves/D374/regle-portes.md` (§ 1 à § 7, **sauf ce qui est écrit ici**) ; R-9 de D340 et D290 (batterie) ; la règle de D374 pour la porte `test` (§ 8 de D374 : mesure, jamais rejeu jusqu'au vert).

⛔ Des critères et des prédictions écrits AVANT de mesurer. Une mesure qui les contredit se lit et s'écrit comme telle (D291). Un défaut d'INSTRUMENT découvert à un point d'arrêt arrête la mesure, pas le lot (D298).

## 1. Les rouges — contre `c87e19e`, versés AVANT le commit du code (D334, 5)

- **Quand** : les tests du lot écrits et commités (commit de tests, sans une ligne de production), le code de production encore celui de `c87e19e` (vérifié : `git diff c87e19e -- apps/api/src packages apps/pro/src apps/client/src` ne montre que des fichiers de test).
- **Commande** : depuis la racine `C:/…` (majuscule, note de D360), `python3 docs/preuves/D375/rouges/jouer-rouges.py <hors dépôt> avant api int clients` ; puis `python3 docs/preuves/D375/rouges/lire-rouges.py <hors dépôt>` (lecteur calibré à chaque lancement). Pièces versées MASQUÉES (jetons, codes, secrets, nom d'utilisateur).
- **Familles** : `api` (`mfa-enroll.spec.ts`, `mfa-source-guard.spec.ts`) ; `int` (`admin-mfa-enroll.int-spec.ts`) ; `clients` (`auth-client.test.ts`).
- **Prédictions** :
  - `mfa-enroll.spec.ts` : **tombé à la collecte** (module absent) — PAS une morsure ;
  - `mfa-source-guard.spec.ts` : **rouge par `AssertionError`** (la liste fermée des modules purs exige `mfa-enroll.ts`, absent) ;
  - `admin-mfa-enroll.int-spec.ts` : les tests qui passent par `start` ou `confirm` sont **rouges par `AssertionError`** — un `404` là où un `200` ou un `401 MFA_INVALID` est attendu : des **rouges PAR ABSENCE**, écrits comme tels (lecture adverse § 1) ; les **bras de contrôle** (un défi `ENROLL` présenté à `verify` reste refusé ; le login drapeau fermé et drapeau levé, identique) : **verts**. Un test qui n'est vert que par absence de la route est dit tel ;
  - `auth-client.test.ts` : les tests neufs rouges par `TypeError` (`enrollStart` absent) — PAS une morsure, écrit comme tel.
- **Ce que les rouges ne prouvent PAS** : qu'une garde MORD (c'est la neutralisation, après le code) ; qu'une course est tenue ; qu'une valeur attendue est juste (aucune ne se devine : le secret, les codes et les durées se DÉRIVENT du système).

## 2. Les mesures (après le code)

- **R-4 / MD-14a, MD-14b** : `Cache-Control: no-store` sur les 200 de `start` et de `confirm` (lu sur les réponses RÉELLES) ; sur les 401, dit tel qu'il est. Pièce : `mesures/cache-control.txt`.
- **MD-14c** : le journal RÉEL de l'application (`creerApplicationJournalisee`, `test/int/log-capture.ts`) pendant un parcours complet (login, `start`, `confirm`, un `verify` par code de secours) ; chaque valeur sensible RÉELLEMENT présente est cherchée dans la sortie ; **calibré sur un bras positif** (une valeur qu'on sait présente est trouvée). Pièce : `mesures/journal-reel.txt` (masquée).
- **R-5 / M31** : les consommateurs du login, drapeau fermé — les tests `pro`, `client`, `api-client` dans les portes ; les intégrations et l'e2e existantes NON modifiées.

## 3. La campagne après le code

1. `python3 neutralisation/neutralize-r77.py --int` sur secteur. Cibles : la colonne « cible » de `modes-de-defaillance.md`. Mutation prouvée posée (D286) ; morsure LUE (`AssertionError`, R1, D304, D352) ; **contrôle de périmètre sur la plage CLOSE du lot** (S-373) : `c87e19e` → le commit de code.
2. **Les campagnes que le lot TOUCHE** : `python3 docs/preuves/D355/neutralisation/lancer-touchees.py c87e19ee3828c76b7b91d5beedb803bb197e02ac <hors dépôt>`, sur le MÊME arbre que les portes. ⚠ **L'outil ignore les `.py` (S-448)** : la liste est COMPLÉTÉE À LA MAIN (R-6) — `neutralisation/neutralize-r62.py`, `neutralize-r72.py`, `neutralize-r74.py` et `neutralize-r76.py` en tête (désignées dès maintenant, par leur chemin complet à la table), puis celles que l'outil désigne ; toutes jouées EN ENTIER avec leurs options.
3. **R-6** : vérification à la main de quelles campagnes LISENT un `.py` touché (`grep` des noms dans `neutralisation/neutralize-*.py`) ; le lot touche UN `.py` hors de `docs/preuves/` (le harnais neuf `neutralize-r77.py`), et les pièces `.py` de `docs/preuves/` ne sont lues par aucune campagne (à mesurer). Versé dans `neutralisation/couverture-py.txt`.
4. Empreintes de tous les harnais avant et après : identiques (sauf ceux dont une ancre périmée a été reportée, par extension déclarée AVANT).

## 4. Les six portes et l'e2e

`bash docs/preuves/D340/portes/passe-secteur.sh <dossier hors dépôt>` (non modifié) après la DERNIÈRE modification de code ; puis une seconde passe `pnpm test:e2e` seule : **deux passes vertes consécutives**. Journaux versés MASQUÉS. **Pré-vol e2e** : Docker Desktop ET `zwadj-db` lancés (constatés, pas démarrés par la session sans le dire). **Prédiction** : six portes à 0 ; comptes : API 2 002 + les tests neufs de `mfa-enroll.spec.ts` ; intégration 1 145 + ceux du fichier neuf ; Pro 1 464 (**inchangé**) ; client 583 (**inchangé**) ; api-client 82 + neufs ; **e2e 143 passés + 1 ignoré, INCHANGÉ** (aucune spec e2e neuve : LA-16). Intermittences connues : `r62`, `session-switch.test.tsx`, `staff-lock.test.tsx`, l'injection de `Reflector` (D355), la garde des sorties console (famille D338, D340). **Un rouge hors lot : la règle de D374** — on MESURE (fréquence sur le commit d'avant, lecture du test, cause), on ne rejoue pas jusqu'au vert ; un seul rejeu est permis par la règle de D340, et il se déclare.

## 5. Les audits de secrets (D298, l'outil de D373)

- **(a)** avant le commit des pièces des rouges : `python3 neutralisation/audit-secrets.py --sortie docs/preuves/D375/audit-secrets-d375a.txt` ; tri contre `docs/preuves/D374/audit-secrets-d374d.txt` par `docs/preuves/D299/outils/alertes-nouvelles.py`, chaque alerte nouvelle lue au contexte, versée dans `tri-audit-d375a.txt`.
- **(b)** avant le commit des pièces d'après le code ; tri contre (a).
- ⛔ Le contrôle de fin de lot vérifie par `git` que chaque sortie d'audit est commitée avant, ou avec, les pièces qu'elle couvre. Les bruts vont HORS dépôt.

## 6. Le masquage

Toute pièce versée passe par `docs/preuves/D372/outils/masquer-codes.py` (codes TOTP, de secours, d'inscription, clés) puis `docs/preuves/D372/outils/verser.py` (jetons de 43 caractères — dont les jetons de défi —, nom d'utilisateur). **S'y ajoutent les secrets TOTP en Base32 (32 caractères, avec et sans espaces) et le lien `otpauth://`** : les tests du lot n'impriment NI le secret, NI le lien, NI un code ; si une sortie en porte un, il est masqué avant versement et le masque est vérifié par une recherche des formes (calibrée sur un bras positif).

## 7. Ce que ce lot écrit sur la machine de Ko (règle de D337)

Aucune lecture ni écriture de la base de développement ; aucun `.env` ; les bases jetables de `test:int` et de l'e2e. Docker Desktop et `zwadj-db` : constatés à l'ouverture (lancés) ; si l'un devait être démarré, la session s'arrête et le dit (S-464, consigne 1 b).
