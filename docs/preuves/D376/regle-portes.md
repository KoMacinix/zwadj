# D376 — règle des rouges, des mesures, des campagnes, des portes et de l'e2e — commitée AVANT toute mesure et avant le premier code

**Sources** : la consigne du rang 78 (`consigne.md`) ; la table d'ouverture ; la lecture adverse et les modes de défaillance ; `docs/preuves/D375/regle-portes.md` (§ 1 à § 5, **sauf ce qui est écrit ici**) ; R-9 de D340 et D290 (batterie).

⛔ Des critères et des prédictions écrits AVANT de mesurer. Une mesure qui les contredit se lit et s'écrit comme telle (D291). Un défaut d'INSTRUMENT découvert à un point d'arrêt arrête la mesure, pas le lot (D298).

## 1. Les rouges — contre `52a9c7f`, versés AVANT le commit du code (D334, 5)

- **Quand** : les tests du lot écrits et commités (commit de tests, sans une ligne de production), le code de production encore celui de `52a9c7f` (vérifié : `git diff 52a9c7f -- apps/api/src apps/pro/src apps/client/src packages` ne montre que des fichiers de test).
- **Commande** : depuis la racine `C:/…` (majuscule, D360), `python3 docs/preuves/D376/rouges/jouer-rouges.py <hors dépôt> avant api pro` ; puis `python3 docs/preuves/D376/rouges/lire-rouges.py <hors dépôt>` (lecteur calibré à chaque lancement : un cas `AssertionError`, un cas `TypeError`, un cas collecte tombée). Pièces versées MASQUÉES.
- **Familles** : `api` (`env.spec.ts`) ; `pro` (les huit fichiers neufs et les deux modifiés).
- **Prédictions** :
  - les fichiers qui IMPORTENT un module absent (`mfa-flow`, `mfa-input`, `mfa-errors`, les écrans) : **tombés à la collecte** — PAS une morsure, écrit comme tel ;
  - `env.spec.ts` : **rouge par `AssertionError`** sur les cas neufs (la seconde constante, `true` admissible par défaut) ;
  - `auth-context-mfa.test.tsx` : les cas de la nouvelle méthode **rouges par `TypeError`** (méthode absente) — PAS une morsure ;
  - **les gardes de l'écran de la consigne (R-2)** — un défi n'ouvre aucune session ; les codes absents du DOM après l'acquittement ; aucun secret dans l'adresse, l'historique ni un stockage ; `MFA_INVALID` lu « code refusé » ; le message des 30 s — **ne peuvent rougir par `AssertionError` que si l'écran existe** : contre `52a9c7f` elles tombent à la collecte ou en `TypeError`. **Écrit comme tel : ces rouges ne prouvent PAS qu'une garde mord ; c'est la neutralisation après le code qui le prouve.** Pour que les rouges d'AVANT aient quand même un sens, chaque garde est écrite contre une **forme minimale injectée** (un écran-bouchon d'essai, déclaré) seulement si cela se justifie ; sinon elle est déclarée « rouge par absence ».
- **Ce que les rouges ne prouvent PAS** : qu'une garde MORD ; qu'une valeur attendue est juste (aucune ne se devine : les textes viennent de `ADMIN_TEXTS`, les longueurs de `STAFF_LIMITS`/des types, les codes se DÉRIVENT).

## 2. Les mesures (après le code)

- **R-4 / MF-21** : drapeau FERMÉ, la connexion d'un administrateur est identique — mesurée par un test et par les intégrations existantes, NON modifiées, jouées. Pièce : `mesures/connexion-drapeau-ferme.txt`.
- **MF-26** : la valeur de `THROTTLE_MFA_*` lue dans `auth.throttle.ts` avant ; l'e2e sans 429.
- **LA-7** : l'e2e mesure que le code du pas SUIVANT est accepté à l'instant courant.
- **État machine** : `mesures/etat-machine.txt` (secteur, RAM, `chrome`, `headless_shell`, Docker, `zwadj-db`) à l'ouverture, avant les portes lourdes et à la clôture.

## 3. La campagne après le code

1. `python3 neutralisation/neutralize-r78.py` (puis `--int`/`--e2e` si le harnais en a le besoin) sur secteur. Cibles : la colonne « cible » de `modes-de-defaillance.md`. Mutation prouvée posée (D286) ; morsure LUE (`AssertionError`, R1, D304, D352) ; **contrôle de périmètre sur la plage CLOSE du lot** (S-373) : `52a9c7f` → le commit du code ; refus d'une plage vide ; une garde dont la seule morsure est un matcher Testing Library est **muette** (D352).
2. **Les campagnes que le lot TOUCHE** : `python3 docs/preuves/D355/neutralisation/lancer-touchees.py 52a9c7fba182f0782a0fb210df97cd14ab86c51f <hors dépôt>`, sur le MÊME arbre que les portes. ⚠ **L'outil ignore les `.py` (S-448)** : la liste est COMPLÉTÉE À LA MAIN (R-6) — `r33`, `r62`, `r72`, `r74`, `r76`, `r77`, `adm2` — jouées EN ENTIER. **J-9 de `r33`** : jouée en entier si désignée et mordue en `AssertionError` ; si muette, **mesurée** (J-9 seule ×5 sous la charge d'une autre suite, rien modifié) et rapportée, jamais rejouée jusqu'au vert (1 c).
3. **R-6** : vérification à la main de quelles campagnes LISENT un `.py` touché (`grep` des noms dans `neutralisation/neutralize-*.py`).
4. Empreintes de tous les harnais avant et après : identiques (sauf ceux dont une ancre périmée a été reportée, par extension déclarée AVANT, faute mutée inchangée).

## 4. Les six portes et l'e2e

`bash docs/preuves/D340/portes/passe-secteur.sh <dossier hors dépôt>` (non modifié) après la DERNIÈRE modification de code ; puis une seconde passe `pnpm test:e2e` seule : **deux passes e2e vertes consécutives** (R-3). Journaux versés MASQUÉS. **Pré-vol** : sur secteur ; Docker Desktop ET `zwadj-db` lancés (si la session les démarre : heure et ce qui a été démarré au rapport) ; ports d'e2e libres ; arbre propre ; base de développement de Ko ni lue ni écrite. **Batterie : aucune porte** (R-9). Prédiction des comptes : api inchangé en fichiers (113) avec `env.spec.ts` plus long ; pro 91 fichiers → +8 neufs ; e2e 143 passés + 1 ignoré → + les tests de `r78` ; ces chiffres sont des PRÉVISIONS, relevées après.

## 5. Les audits de secrets (D298, l'outil de D373)

- **(a)** avant le commit des pièces des rouges ; **(b)** avant le commit des pièces d'après le code ; tri contre la sortie scellée précédente par `docs/preuves/D299/outils/alertes-nouvelles.py`, chaque alerte nouvelle lue au contexte. ⛔ Le contrôle de fin de lot vérifie par `git` que chaque sortie d'audit est commitée avant, ou avec, les pièces qu'elle couvre.
- **Les journaux e2e et d'intégration** portent des codes TOTP, des codes de secours, des clés Base32 et des `otpauth://` : l'outil de versement masqué de D375 (`verser-masque.sh`) est employé, et le masque est COMPTÉ.

## 6. Ce que cette règle ne dit pas

Qu'une garde mord : la campagne le dit. Qu'un humain lira les messages : Ko, en français.
