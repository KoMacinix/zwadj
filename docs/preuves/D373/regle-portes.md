# D373 — règle des rouges, de R-1 et R-3, des campagnes, des portes et de l'e2e — commitée AVANT toute mesure et avant le premier code

**Sources** : la consigne du rang 75 (`docs/preuves/D373/consigne.md`) ; la table d'ouverture ; la lecture adverse (`lecture-adverse/lecture-adverse.md`, S-441 à S-443) ; `docs/preuves/D372/regle-portes.md` (§ 2, § 5, § 6, sauf ce qui est écrit ici) ; R-9 de D340 et D290 (batterie).

⛔ Des critères et des prédictions écrits AVANT de mesurer. Une mesure qui les contredit se lit et s'écrit comme telle (D291).

## 1. Le rouge — contre `1d96303`, versé AVANT le commit du code

- **Commande** : `git show 1d96303:neutralisation/audit-secrets.py > <hors dépôt>/audit-1d96303.py`, puis, depuis la racine, `python3 docs/preuves/D373/outils/sonde-cache.py <hors dépôt>/audit-1d96303.py`.
- **La sonde** charge le module donné, remplace `subprocess.run` par une enveloppe qui COMPTE les appels `git grep` (et les laisse passer), appelle `contextes_de()` sur une pièce FICTIVE en mémoire qui porte deux fois la même valeur (`pnpm-workspace.yaml`, après `access_token =`), et rend deux verdicts par `assert` :
  - **bras 1** (R-2, premier bras) : deux lignes de contexte, identiques au numéro de ligne près, et **UNE** recherche lancée ;
  - **bras 2** : la valeur rend **≥ 1** fichier suivi hors `docs/preuves/`.
- **Prédiction contre `1d96303`** : bras 1 **ROUGE par `AssertionError`** (« 2 recherches … attendu 1 ») ; bras 2 **vert** ; code de sortie 1.
- **Pièces** : `rouges/sonde-1d96303.txt` (la sortie brute, la commande, l'exécutable Python) et `rouges/empreintes.txt` (sha256 de la version jouée, de la sonde).

## 2. R-1 et R-3 — l'identité des sorties et la durée (S-441, S-442, S-443)

- **L'arbre figé** : `git worktree add --detach <hors dépôt>/arbre-r1 <commit qui verse ce document>`, puis les deux pièces des rouges copiées dedans, NON suivies. Nommé dans `r1/arbre-fige.txt` par : le commit ; l'identifiant d'arbre (`git write-tree` sur un index TEMPORAIRE) ; l'empreinte de chaque fichier de `docs/preuves/` et de `.gitattributes`, relevée AVANT la première exécution et APRÈS la dernière (identiques exigées) ; `git status --porcelain` du worktree (les deux pièces seules, non suivies).
- **Trois versions, copiées HORS du dépôt, jouées dans cet ordre** depuis la racine du worktree, par `docs/preuves/D373/outils/jouer-r1.py` : (A) `1d96303` ; (B) l'intermédiaire, le cache sans le bras neuf ; (C) la finale. Chacune avec `--sortie <hors dépôt>/<A|B|C>.txt` et `--cas-reel <chemin absolu du journal du rang 15>` (le bras « cas réel » est ainsi rejoué par les trois).
- **Avant chaque exécution** : poste sur SECTEUR, relevé (sinon : refus, rien n'est lancé) ; RAM libre, `chrome`, `headless_shell` relevés. **Pendant** : aucune porte, aucune campagne, aucun audit d'un autre arbre.
- **Prédictions** :
  - code de sortie **1** pour les trois (l'arbre porte des alertes connues) ;
  - **A et B identiques octet pour octet, sceau compris** — sinon **ARRÊT, rapport** (R-1) ;
  - **C contre B** : exactement trois lignes diffèrent — la ligne « ✓ contextes » AJOUTÉE, la ligne de bilan de la calibration, la ligne du sceau ; toutes les autres identiques — sinon **ARRÊT, rapport** (S-441) ;
  - **durées** : aucun chiffre promis (R-3) ; elles se versent telles que mesurées, avec l'état machine.
- **La sortie A est l'audit (a)** (S-442) : versée par copie octet pour octet en `docs/preuves/D373/audit-secrets-d373a.txt` ; B et C ne sont versées que si elles diffèrent de A au-delà de ce que prédit le point précédent (table : conditionnelles) — sinon leurs empreintes seules, dans `r1/comparaison.txt`.
- **Après la preuve** : la version C est celle du commit de code — **empreinte du fichier commité = empreinte de C**, vérifiée au contrôle de fin de lot ; B = C moins le bras, vérifiée par `diff`.

## 3. Le tri de l'audit (a)

`python3 docs/preuves/D299/outils/alertes-nouvelles.py docs/preuves/D372/audit-secrets-d372b.txt docs/preuves/D373/audit-secrets-d373a.txt` ; chaque alerte nouvelle lue au contexte ; tri versé dans `tri-audit-d373a.txt`. Prédiction : les alertes nouvelles viennent des pièces commitées après l'audit (b) de D372 (`tri-audit-d372b.txt`, `controle-fin-de-lot.txt` …) et des pièces de ce lot ; **aucune valeur réelle**.

## 4. La campagne après le code

1. **`python3 neutralisation/neutralize-r75.py`**, sur secteur. Cibles (substitutions dans `neutralisation/audit-secrets.py`, posées par « ancre 1 → 0 ET marqueur n → n + 1 », D286) : **R75-1** le cache retiré (chaque occurrence relance sa recherche) ; **R75-2** la recherche court-circuitée (aucune recherche, aucun fichier) ; **R75-3** le cache non vidé à l'entrée du bras (une recherche d'avant servirait le bras : prédiction — **muette**, puisque rien n'a cherché la valeur avant le bras dans `--calibration-seule` ; si elle est muette, elle est RETIRÉE par écrit, D325, avec sa preuve). Mesure : `python3 neutralisation/audit-secrets.py --calibration-seule`. Morsure LUE : code 2, ligne « ✗ contextes » portant la cause (R75-1 : recherches 2 ; R75-2 : recherches 0, fichiers 0), ligne « ABANDON … (contextes) ». Pré-vol : la même commande, sans mutation, code 0 et « ✓ contextes ».
2. **Les campagnes que le lot TOUCHE** : `python3 docs/preuves/D355/neutralisation/lancer-touchees.py 1d9630390b798dc558defc2e63a3ef1d5a80d9a5 …` (prédiction : aucune autre campagne ne lit `neutralisation/audit-secrets.py` — lu par `grep` : 0 ; la sortie de l'outil fait foi). Toute campagne désignée est déclarée par son chemin complet dès sa désignation, puis jouée EN ENTIER.
3. Empreintes de tous les harnais avant et après : identiques.

## 5. Les six portes et l'e2e

`bash docs/preuves/D340/portes/passe-secteur.sh <dossier hors dépôt>` (non modifié) après la DERNIÈRE modification de code ; puis une seconde passe `pnpm test:e2e` seule : **deux passes vertes consécutives**. Journaux versés MASQUÉS (`docs/preuves/D361/outils/verser-pieces.py`, plus le masquage des PIN de D369 si une pièce en porte). **Prédiction** : six portes à 0 ; **tous les comptes INCHANGÉS** depuis D372 (api 110 / 2 002, Pro 90 / 1 464, client 47 / 583, api-client 9 / 82, intégration 71 / 1 122, e2e 143 passés + 1 ignoré) — le lot ne touche aucun fichier qu'une porte lit. Intermittences connues : `r62`, `session-switch.test.tsx`, `staff-lock.test.tsx`, l'injection de `Reflector` (D355). Un rouge hors lot : **rejeu unique** (règle de D340).

## 6. L'audit (b) — AVANT le commit des pièces d'après le code

Joué par la NOUVELLE version (C, commitée), depuis la racine du dépôt de travail, `--sortie docs/preuves/D373/audit-secrets-d373b.txt` ; tri contre `audit-secrets-d373a.txt`. ⛔ Le contrôle de fin de lot vérifie par `git` que chaque sortie d'audit est commitée avant, ou avec, les pièces qu'elle couvre. Une commande qui commite s'enchaîne par `&&`.

## 7. Ce que ce lot écrit sur la machine de Ko (règle de D337)

Aucune lecture ni écriture de la base de développement ; aucun `.env` ; un worktree temporaire hors du dépôt de travail (retiré à la fin : `git worktree remove`) ; les bases jetables de `test:int` et de l'e2e.
