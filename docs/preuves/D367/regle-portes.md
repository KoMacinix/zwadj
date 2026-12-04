# D367 — règle des rouges, des campagnes, des portes et de l'e2e, commitée AVANT toute passe et avant le premier code

**Sources** : la consigne du rang 69 (`docs/preuves/D367/consigne.md`) ; la table d'ouverture ; la lecture adverse ; `docs/preuves/D366/regle-portes.md` (§ 3 à § 8, sauf ce qui est écrit ici) ; R-9 de D340 et D290 (batterie) ; R-15 de D343 (deux passes e2e) ; D334, item 5 (les rouges avant le code) ; D304, D305, D312, D316, D323, D352 (une morsure se LIT) ; S-338 (tenir le poste éveillé) ; S-373 (la plage close).

⛔ **Ce que ce document est** : des critères et des prédictions écrits AVANT de mesurer. Une mesure qui contredit une prédiction se lit et s'écrit comme telle (D291).

## 1. Les rouges — contre `8542546`, versés AVANT le premier commit de code

| ce qui est joué | prédiction contre `8542546` |
|---|---|
| `booking-requests-refusal.test.tsx` (neuf) : les tests qui attendent la règle nouvelle (le message reste près de la demande après la relecture pour `BOOKING_BLOCKED_PERIOD`, `BOOKING_SLOT_TAKEN`, « Refuser » et « Annuler » ; il part au geste suivant sur elle ; un geste sur une autre demande le laisse ; il ne revient pas ; il suit la langue ; une ligne estompée qui porte un message ne l'est plus ; un échec de relecture ne l'écrase pas) | **rouges par `AssertionError`** (verdicts natifs, jamais une erreur de requête de Testing Library, D352) |
| même fichier : ce qui garde l'existant (le refus de capacité dans le bandeau de la section ; un geste réussi ne laisse aucun message ; aucun message sans geste) | **verts avant ET après** |
| `r69-refus-visible.e2e.ts` (neuf) | rouge par une assertion web-first expirée ou une assertion `expect(` (D323), **après** que la relecture est appliquée à l'écran (LA-15) |
| tests existants non modifiés : `booking-requests-section.test.tsx`, `request-scope.test.tsx`, `a3-unexpected-responses.test.tsx`, `staff-capability-refusal.test.tsx`, `staff-capabilities-actions.test.tsx` ; `e2e/specs/r68-accepter-heure-ecran.e2e.ts` | **verts avant ET après**, sans modification |

- **Pièces** : la commande, l'empreinte sha256 de CHAQUE fichier de test joué et de ses aides, la sortie brute MASQUÉE, la classification de chaque échec. Commit **ANTÉRIEUR** au premier commit de code (D334, 5).
- **Après le code**, un test modifié n'est jamais affaibli : toute correction après son rouge est **déclarée** (empreinte avant / après, motif).

## 2. Préparation, état machine, ce qu'on fait d'un rouge

Repris de `docs/preuves/D365/regle-portes.md`, § 3 : arbre propre ; ports 3100, 3101, 5273 et 5274 libres ; Docker lancé, `zwadj-db` « Up » ; `chrome` et `headless_shell` à 0 ; **sur batterie : AUCUNE commande du lot, découverte du harnais comprise** — l'alimentation se vérifie JUSTE AVANT chaque lancement, et les pilotes la revérifient avant chaque campagne et refusent ; aucun fichier n'est édité pendant qu'une porte, une campagne ou l'audit le lit (D270 ; l'audit lit `docs/preuves/` et les fichiers suivis) ; un rouge dans un fichier du lot est un défaut du lot ; un rouge hors du lot ⇒ **un seul rejeu** de la porte entière, sans changer `retries` ; un rejeu rouge ⇒ rien n'est poussé (D270). Vitest se lance depuis un chemin en `C:` majuscule (D360). Les intermittences connues (`r62` : PIN tiré égal au port « 5273 » ; `staff-lock.test.tsx` ; l'amorçage de D355) ne sont pas du lot : un seul rejeu, dit comme tel ; l'amorçage de D355 verse sa trace.

**Tenir le poste éveillé** (S-338) : `docs/preuves/D361/neutralisation/construction/tenir-eveille.ps1`, rejoué tel quel (requête de 6 heures limitée à UN processus, relancée si elle expire), aucun réglage d'alimentation modifié, **arrêtée et VÉRIFIÉE arrêtée** à la fin, déclarée.

## 3. Les campagnes après le code

1. En série, sur secteur, sur le MÊME arbre que les portes ; jamais en parallèle d'une porte (D270).
2. **`python3 neutralisation/neutralize-r69.py --e2e`** : chaque garde neuve neutralisée, échec LU (`AssertionError` ; dans le navigateur, web-first expirée ou `expect(`) ; empreinte du harnais en tête ; un harnais modifié en cours de campagne ⇒ rejouée EN ENTIER. Cibles : le message posé sur la demande, la relecture qui ne l'efface pas, l'effacement au geste suivant sur ELLE seule, l'oubli d'une demande partie, l'annonce (`role="alert"`), la langue, l'estompage, le refus de capacité, le navigateur. Une **garde de contrôle de périmètre** (R-1) sur la plage CLOSE du lot (départ → le commit du code, S-373), calibrée à deux bras.
3. **Les campagnes que le lot TOUCHE** : `docs/preuves/D355/neutralisation/lancer-touchees.py 85425465558e203c89907ae3b302a48b7dd81383 …`, rejouée telle quelle, sur le même arbre que les portes. **Prédiction** : `r26`, `r42`, `r64` (et `r69`) ; **aucune ancre périmée** (LA-18). Chacune en son mode le plus complet, à part : `r26 --e2e`, `r42 --int`, `r64 --e2e`. Un harnais désigné est déclaré par son chemin complet dès sa désignation (règle de Ko, rang 62, 1 b). **Tout doit mordre.**
4. Les empreintes sha256 de TOUS les harnais avant et après les campagnes : identiques.
5. Une campagne n'est jamais déclarée verte sans que sa ligne de résumé ait été **lue**.

## 4. Les six portes et l'e2e

`bash docs/preuves/D340/portes/passe-secteur.sh <dossier hors dépôt>` (non modifié) après la DERNIÈRE modification de code ; puis une seconde passe `pnpm test:e2e` seule : **deux passes vertes consécutives**. Journaux versés MASQUÉS. **Prédiction** : six portes à 0 à la première passe ; api 1 797, client 583, api-client 82 inchangés ; Pro = 1 361 + les tests neufs ; intégration 1 053 inchangée ; e2e : 131 passés + 1 ignoré avant le lot, plus les tests de `r69`.

## 5. Les audits de secrets (D298)

Audit « a » avant le commit des pièces d'avant code ; audit « b » avant le commit des pièces des campagnes et des portes. Sortie scellée par `--sortie` ; chaque alerte ABSENTE de la sortie scellée précédente (« b » de D366) triée au contexte (`docs/preuves/D299/outils/alertes-nouvelles.py`). Aucun fichier de `docs/preuves/` n'est modifié pendant que l'audit le lit. Sa durée n'entre dans aucune décision.

## 6. Ce que ce lot écrit sur la machine de Ko (règle de D337)

La base de développement de Ko : aucune lecture, aucune écriture. `zwadj_test` et `zwadj_e2e`, jetables. Aucun `.env` lu ni modifié. Aucune migration. La requête d'éveil, limitée à un processus.

## 7. Ce que ce lot n'écrit pas

L36-4e ; L36-3c ; la phrase de « Ma salle » ; les trois limites de D366 ; les couleurs de la légende ; le mode lecture de la fiche de salle ; `r62` comme défaut de spec ; le nom d'utilisateur dans les sorties d'audit ; le défaut voisin de la liste des visites (LA-19).
