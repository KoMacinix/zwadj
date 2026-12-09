# D377 — règle des rouges, des mesures, des campagnes, des portes et de l'e2e — commitée AVANT toute mesure et avant le premier code

**Sources** : la consigne du rang 79 (`consigne.md`) ; la table d'ouverture ; la lecture adverse et les modes de défaillance ; `docs/preuves/D376/regle-portes.md` (§ 1 à § 6, **sauf ce qui est écrit ici**) ; R-9 de D340 et D290 (batterie).

⛔ Des critères et des prédictions écrits AVANT de mesurer. Une mesure qui les contredit se lit et s'écrit comme telle (D291). Un défaut d'INSTRUMENT découvert à un point d'arrêt arrête la mesure, pas le lot (D298).

## 1. Les rouges — contre `ae25ba0`, versés AVANT le commit du code (D334, 5)

- **Quand** : les tests du lot écrits et commités (commit de tests, sans une ligne de production), le code de production encore celui d'`ae25ba0` (vérifié : `git diff ae25ba0 -- apps/api/src apps/pro/src packages` ne montre que des fichiers de test).
- **Commande** : depuis la racine `C:/…` (majuscule, D360), le pilote `docs/preuves/D377/rouges/jouer-rouges.py <hors dépôt> avant api pro` (copie de celui de D376, familles adaptées) puis `lire-rouges.py` (lecteur calibré à chaque lancement). Les intégrations sur PostgreSQL réel (`admin-mfa-stepup.int-spec.ts`) sont jouées par la famille `int` contre `zwadj_test`. Pièces versées MASQUÉES.
- **Prédictions** :
  - `mfa-session.spec.ts`, `account-deletion.service.spec.ts`, `env.spec.ts`, `admin-client.test.ts` : **rouges par `AssertionError`** sur les cas neufs (fonction absente ⇒ `TypeError` pour la fonction nouvelle : **PAS une morsure**, écrit comme tel) ;
  - les deux fichiers de l'écran qui IMPORTENT un module absent (`approve-deletion-dialog`, `stepup-errors`) : **tombés à la collecte** — pas une morsure ;
  - **`admin-mfa-stepup.int-spec.ts`** : le cas « sans code, drapeau levé ⇒ la demande est quand même approuvée » (R-2, S5-1) est **rouge par `AssertionError`** contre `ae25ba0` — la route répond 200 et anonymise le compte : **c'est LE rouge qui compte**, mesuré sur PostgreSQL réel (compte non anonymisé attendu, sessions non révoquées attendues) ; les cas de refus de code (faux, rejoué, d'un autre compte, en pause) rougissent de même (200 là où 401 est attendu) ;
  - **les modes qui ne peuvent rougir par absence** (aucune ligne `mfa.stepup`, drapeau fermé inchangé) **sont verts contre `ae25ba0`** : écrit comme tel, ils prouvent l'état d'avant, pas une garde.
- **Ce que les rouges ne prouvent PAS** : qu'une garde MORD ; qu'une valeur attendue est juste (aucune ne se devine : les textes viennent de `ADMIN_TEXTS`, les codes se DÉRIVENT du module pur de MFA-1, les statuts d'une demande de l'énumération).

## 2. Les mesures (après le code)

- **S5-11** : drapeau FERMÉ, l'approbation est identique ; les intégrations d'avant (`account-deletion-race`, `admin-audit`, `admin-moderation`, `admin-live-role`), **non modifiées**, sont jouées. Pièce : `mesures/drapeau-ferme.txt`.
- **S5-10** : la fenêtre de la rétrogradation, mesurée par un entrelacement forcé ; pièce : `mesures/fenetre-retrogradation.txt`.
- **État machine** : `mesures/etat-machine.txt` (secteur, RAM, `chrome`, `headless_shell`, Docker, `zwadj-db`) à l'ouverture, avant les portes lourdes et à la clôture.

## 3. La campagne après le code

1. `python3 neutralisation/neutralize-r79.py` (puis `--int` et `--e2e`), sur secteur. Cibles : la colonne « cible » de `modes-de-defaillance.md`, précisée dans le harnais. Mutation prouvée posée (D286) ; morsure LUE (`AssertionError`, R1, D304, D352) ; **contrôle de périmètre sur la plage CLOSE du lot** (`ae25ba0` → le commit du code, S-373) ; refus d'une plage vide ; vitest 3.2.7.
2. **Les campagnes que le lot TOUCHE** : `python3 docs/preuves/D355/neutralisation/lancer-touchees.py ae25ba04ecf34bb447487518021943c24afd655d <hors dépôt>`, sur le MÊME arbre que les portes ; **complétée à la main** (R-6, l'outil est aveugle aux `.py`) : `adm1`, `adm2`, `r72`, `r74`, `r76`, `r77`, `r78` en tête, plus `pub1` si une cible la lit, jouées EN ENTIER. Vérification à la main de quelles campagnes LISENT un `.py` touché.
3. Empreintes de tous les harnais avant et après : identiques (sauf ceux dont une ancre périmée a été reportée, par extension déclarée AVANT, faute mutée inchangée).

## 4. Les six portes et l'e2e

`bash docs/preuves/D340/portes/passe-secteur.sh <dossier hors dépôt>` (non modifié) après la DERNIÈRE modification de code ; puis une seconde passe `pnpm test:e2e` seule : **deux passes e2e vertes consécutives** (R-4). Journaux versés MASQUÉS. **Pré-vol** : sur secteur ; Docker Desktop ET `zwadj-db` lancés ; ports 3100/3101/5273 libres ; arbre propre. Les portes ne se lancent QUE sur secteur (R-9 de D340).

## 5. Les audits de secrets (D298, l'outil de D373)

- **(a)** avant le commit des pièces des rouges ; **(b)** avant le commit des pièces d'après le code ; tri contre la sortie scellée précédente par `docs/preuves/D299/outils/alertes-nouvelles.py`, chaque alerte nouvelle lue au contexte. Le contrôle de fin de lot vérifie par `git` que chaque sortie d'audit est commitée avant, ou avec, les pièces qu'elle couvre.
- **Les journaux e2e et d'intégration** portent des codes TOTP, des codes de secours et des clés Base32 : l'outil de versement masqué de D375 est employé, le masque COMPTÉ.

## 6. Ce que cette règle ne dit pas

Qu'une garde mord : la campagne le dit. Qu'un humain lira les messages : Ko, en français. Que D-7 est levée : R-5 — elle ne l'est qu'à la condition des gestes de Ko.
