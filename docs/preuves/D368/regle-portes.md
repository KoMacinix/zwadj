# D368 — règle des rouges, des campagnes, des portes et de l'e2e, commitée AVANT toute passe et avant le premier code

**Sources** : la consigne du rang 70 (`docs/preuves/D368/consigne.md`) ; la table d'ouverture ; la lecture adverse ; `docs/preuves/D367/regle-portes.md` (§ 2 et § 5, sauf ce qui est écrit ici) ; R-9 de D340 et D290 (batterie) ; R-15 de D343 (deux passes e2e) ; D334, item 5 (les rouges avant le code) ; D304, D305, D312, D316, D323, D352 (une morsure se LIT) ; S-338 (tenir le poste éveillé) ; S-373 (la plage close).

⛔ **Ce que ce document est** : des critères et des prédictions écrits AVANT de mesurer. Une mesure qui contredit une prédiction se lit et s'écrit comme telle (D291).

## 1. Les rouges — contre `a95519c`, versés AVANT le premier commit de code

| ce qui est joué | prédiction contre `a95519c` |
|---|---|
| `staff-members-section.test.tsx` (neuf) : les tests qui attendent la liste, la création, les deux gestes, la règle du secret, les refus, la date | **rouges par `AssertionError`** (verdicts natifs, D352 ; les textes neufs sont lus avec un repli « texte absent », patron de `r64`) ; ce qui garde l'existant (un employé ne voit rien ; couche éteinte, aucun appel de membres) **vert avant ET après** |
| `staff-members.test.ts` (neuf, module pur) | **fichier tombé à la collecte** (le module n'existe pas) : ce n'est PAS une morsure, c'est écrit comme tel |
| `staff-members-source-guard.test.ts` (neuf) | rouge par `AssertionError` (le fichier de la section des membres n'existe pas) |
| `staff-access-source-guard.test.ts` (modifié : les trois exemptions retirées) | **un** rouge `AssertionError` : trois écritures sans ligne |
| `r70-gestion-membres.e2e.ts` (neuf) | rouges par une assertion web-first expirée ou `expect(` (D323) |
| tests existants non modifiés : `staff-team-section.test.tsx`, `booking-requests-refusal.test.tsx`, `staff-access.test.ts`, `staff-source-guard.test.ts` (le double étendu) ; `r63`, `r64`, `r69` (e2e) | **verts avant ET après**, sans modification |

- **Pièces** : la commande, l'empreinte sha256 de CHAQUE fichier de test joué et de ses aides, la sortie brute MASQUÉE, la classification de chaque échec. Commit **ANTÉRIEUR** au premier commit de code (D334, 5).
- **Après le code**, un test modifié n'est jamais affaibli : toute correction après son rouge est **déclarée** (empreinte avant / après, motif) et rejouée contre le code d'avant.

## 2. Préparation, état machine, ce qu'on fait d'un rouge

Repris de `docs/preuves/D365/regle-portes.md`, § 3 : arbre propre ; ports 3100, 3101, 5273 et 5274 libres ; Docker lancé, `zwadj-db` « Up » ; `chrome` et `headless_shell` à 0 ; **sur batterie : AUCUNE commande du lot, découverte du harnais comprise** — l'alimentation se vérifie JUSTE AVANT chaque lancement, les pilotes la revérifient et refusent ; aucun fichier n'est édité pendant qu'une porte, une campagne ou l'audit le lit (D270) ; un rouge dans un fichier du lot est un défaut du lot ; un rouge hors du lot ⇒ **un seul rejeu** de la porte entière, sans changer `retries` ; un rejeu rouge ⇒ rien n'est poussé (D270). Vitest se lance depuis un chemin en `C:` majuscule (D360). Intermittences connues (`r62` : PIN égal au port « 5273 » ; `staff-lock.test.tsx` ; l'amorçage de D355) : un seul rejeu, dit comme tel ; l'amorçage de D355 verse sa trace.

**Tenir le poste éveillé** (S-338) : `docs/preuves/D361/neutralisation/construction/tenir-eveille.ps1`, rejoué tel quel, **arrêté et VÉRIFIÉ arrêté** à la fin, déclaré.

## 3. Les campagnes après le code

1. En série, sur secteur, sur le MÊME arbre que les portes ; jamais en parallèle d'une porte (D270).
2. **`python3 neutralisation/neutralize-r70.py --e2e`** : chaque garde neuve neutralisée, échec LU (`AssertionError` ; dans le navigateur, web-first expirée ou `expect(`) ; empreinte du harnais en tête ; un harnais modifié en cours de campagne ⇒ rejouée EN ENTIER. Les cibles couvrent **chaque point de la règle du secret** (contexte du portillon, adresse, historique, stockage, attribut, acquittement, démontage, la fonction de séparation) et les gardes de R-3, R-4, R-5. Une **garde de contrôle de périmètre** (R-1) sur la plage CLOSE du lot (départ → le commit du code, S-373), calibrée à deux bras.
3. **Les campagnes que le lot TOUCHE** : `docs/preuves/D355/neutralisation/lancer-touchees.py a95519c38164654cfe69f8c39410650d4bea6af0 …`, rejouée telle quelle sur le même arbre que les portes. **Prédiction** : `adm2`, `r26`, `r33`, `r38`, `r39`, `r42`, `r58`, `r61` à `r67`, `r69`, et `r70` (LA-19) ; des ancres périmées attendues dans **`r69`** seulement (LA-9), reportées avant la campagne. Chacune en son mode le plus complet. Un harnais désigné est déclaré par son chemin complet dès sa désignation. **Tout doit mordre.**
4. Les empreintes sha256 de TOUS les harnais avant et après les campagnes : identiques.
5. Une campagne n'est jamais déclarée verte sans que sa ligne de résumé ait été **lue**.

## 4. Les six portes et l'e2e

`bash docs/preuves/D340/portes/passe-secteur.sh <dossier hors dépôt>` (non modifié) après la DERNIÈRE modification de code ; puis une seconde passe `pnpm test:e2e` seule : **deux passes vertes consécutives**. Journaux versés MASQUÉS. **Prédiction** : six portes à 0 à la première passe ; api 1 797, client 583, api-client 82 inchangés ; Pro = 1 379 + les tests neufs ; intégration 1 053 inchangée ; e2e : 133 passés + 1 ignoré avant le lot, plus les tests de `r70`.

## 5. Les audits de secrets (D298)

Audit « a » avant le commit des pièces d'avant code ; audit « b » avant le commit des pièces des campagnes et des portes. Sortie scellée par `--sortie` ; chaque alerte ABSENTE de la sortie scellée précédente (« b » de D367) triée au contexte (`docs/preuves/D299/outils/alertes-nouvelles.py`) ; les valeurs réelles de la session cherchées (`docs/preuves/D299/outils/aucune-valeur-reelle.py`). **Le lot affiche des mots de passe temporaires** : le tri dit explicitement qu'**aucun** n'est dans une pièce — mesuré, pas supposé (les mots de passe temporaires de test sont des constantes jetables ou tirées par la base jetable). Aucun fichier de `docs/preuves/` n'est modifié pendant que l'audit le lit.

## 6. Ce que ce lot écrit sur la machine de Ko (règle de D337)

La base de développement de Ko : aucune lecture, aucune écriture. `zwadj_test` et `zwadj_e2e`, jetables. Aucun `.env` lu ni modifié. Aucune migration. La requête d'éveil, limitée à un processus.

## 7. Ce que ce lot n'écrit pas

L36-3c ; la réactivation et le changement de rôle ; l'écran admin du recours ; le message « demande changée ailleurs » ; la liste des visites ; la phrase de « Ma salle » ; les couleurs de la légende ; `r62` comme défaut de spec ; le nom d'utilisateur dans les sorties d'audit ; la boîte « Changer mon mot de passe » du menu sous verrou (LA-6 : mesurée puis au backlog).
