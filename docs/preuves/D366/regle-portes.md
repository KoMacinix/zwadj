# D366 — règle de la mesure, de l'outillage, des rouges, des portes, de l'e2e et des campagnes, commitée AVANT toute passe et avant le premier code

**Sources** : la consigne du rang 68 (`docs/preuves/D366/consigne.md`) ; la table d'ouverture ; la lecture adverse ; `docs/preuves/D365/regle-portes.md` (§ 3 à § 6, sauf ce qui est écrit ici) ; R-9 de D340 et D290 (batterie) ; R-15 de D343 (deux passes e2e) ; D334, item 5 (les rouges avant le code) ; D304, D305, D312, D316, D323, D352 (une morsure se LIT) ; S-338 (tenir le poste éveillé) ; S-368 (la plage close).

⛔ **Ce que ce document est** : des critères et des prédictions écrits AVANT de mesurer. Une mesure qui contredit une prédiction se lit et s'écrit comme telle (D291).

## 1. La mesure de R-1, AVANT les modes de défaillance et avant tout code

Instrument : `docs/preuves/D366/mesures/pieces/accepter-heures.mesure.ts` et sa configuration (hors de la suite), sur la base jetable `zwadj_e2e`, par les routes existantes et des LECTURES SQL de cette base. Montage A = « Matin » 10:00–15:00 + « Soirée » 20:00–02:00 en « une réservation par jour » (par changement de mode, LA-5) ; montage B = la seule « Soirée » ; montage C = à plusieurs réservations (M7).

| ligne | prédiction contre `28dfc0e` |
|---|---|
| Q1, Q2 | la demande porte le créneau « Soirée » et son nom, ses bornes sont la journée `D 00:00 → D+1 00:00` d'Alger, par les deux chemins ; les heures du créneau sont 1200→1560 |
| C1 écran / Accepter | « Soirée » de D `BLOCKED` ; « Accepter » **admis** — le défaut lu |
| C2 écran / Accepter | aucun créneau `BLOCKED` ; « Accepter » **409 `BOOKING_BLOCKED_PERIOD`** — le défaut lu |
| C3 | la pose `[D+1 00:00, 02:00)` sur la soirée acceptée est **admise** ; l'écran montre alors la soirée acceptée « Bloqué » |
| C4 | la pose `[D 08:00, 09:00)` sur la soirée acceptée est **refusée** (409 `AVAILABILITY_BLOCK_CONFLICT`) |
| O1 | la soirée de la veille est montrée `BOOKED` à cause de la réservation du lendemain ; « Accepter » la veille est admis (observation, hors lot) |
| M7 (A, B, C) | 409 `BOOKING_SLOT_TAKEN` |

⛔ **CRITÈRE D'ARRÊT (R-1)** : si, dans l'un des montages A ou B, C1 ne montre pas « écran `BLOCKED` ET « Accepter » admis », ou si C2 ne montre pas « écran sans `BLOCKED` ET « Accepter » refusé en `BOOKING_BLOCKED_PERIOD` », la mesure **contredit le défaut lu** : elle est versée, le lot **s'arrête**, aucun code.

**Après le code** (le même instrument) : Q1, Q2 identiques (le stockage ne change pas) ; C1 « Accepter » → 409 `BOOKING_BLOCKED_PERIOD` ; C2 « Accepter » → admis ; C3 pose → 409 `AVAILABILITY_BLOCK_CONFLICT`, la soirée reste « Réservé » ; C4 pose → admise ; O1 identique (hors lot) ; M7 → 409 `BOOKING_SLOT_TAKEN` (R-3).

## 2. L'outillage (R-6) — après la mesure, avant les rouges, un commit à part

Pour `r61`, `r62`, `r63`, `r64`, `r66`, `r67` : le contrôle de périmètre compare la **plage close** du lot (`git diff --name-only <départ> <clôture>`), refuse une plage vide, imprime le nombre de fichiers examinés ; les mutations se jouent contre le code courant. Plages (LA-19) : `2441c31..56f9f2e`, `56f9f2e..588dfeb`, `588dfeb..1f55363`, `1f55363..28dc35d`, `7cb68e6..1c8b190`, `1c8b190..28dfc0e`. Aucune cible, aucun titre, aucun bras de calibration n'est retiré ni affaibli.

Chaque campagne est rejouée **ENTIÈRE**, en série, sur secteur, après le commit de la correction, avec son mode le plus complet : `r61 --e2e`, `r62 --e2e`, `r63 --e2e`, `r64 --e2e`, `r66 --e2e`, `r67 --int --e2e`. **Prédictions** : contrôle R tenu sur les six ; **99 / 99, 69 / 69, 31 / 31, 72 / 72, 27 / 27, 28 / 28** gardes mordues, 0 muette, 0 non mesurée. ⚠ Les ancres sont posées (LA-20, en mémoire) ; **un TITRE de test périmé par un lot postérieur est possible** et n'a pas été regardé : s'il y en a un, la cible sort muette ou non mesurée, elle est corrigée (extension : l'avant et l'après), et la campagne rejouée EN ENTIER. **« Tout doit mordre »** (consigne, R-6) : une garde qui reste muette sans titre périmé est un fait nouveau : il s'écrit, et le lot ne la fait pas mordre en l'affaiblissant. L'intermittence connue de `r62` (PIN tiré égal au port « 5273 ») n'est pas du lot : un rejeu de la campagne entière, dit comme tel.

## 3. Les rouges — contre `28dfc0e`, versés AVANT le premier commit de code

| fichier | prédiction contre `28dfc0e` |
|---|---|
| `booking-judged-window.spec.ts` (neuf) | le helper n'existe pas : rouges par **`AssertionError`** (sentinelle d'assertion, jamais un plantage) ; la garde de source rouge par `AssertionError` |
| `accept-judged-window.int-spec.ts` (neuf) | les tests qui attendent la règle nouvelle : rouges par **`AssertionError`** ; ceux qui gardent l'existant (journées entières, salle à plusieurs réservations, sans créneau, M7) : verts |
| `r68-accepter-heure-ecran.e2e.ts` (neuf) | rouge par une assertion web-first expirée (D323) ou une assertion `expect(` |
| tests existants non modifiés (LA-15, dont `availability-day-rule.int-spec.ts`, `bookings.int-spec.ts`, `availability-day-rule.spec.ts`, `booking-window.spec.ts`) | **verts avant ET après**, sans modification |

- **Pièces** : la commande, l'empreinte sha256 de CHAQUE fichier de test joué, la sortie brute MASQUÉE, la classification de chaque échec. Commit **ANTÉRIEUR** au premier commit de code (D334, 5).
- **Après le code**, un test modifié n'est jamais affaibli : toute correction après son rouge est **déclarée** (empreinte avant / après, motif).

## 4. Préparation, état machine, ce qu'on fait d'un rouge

Repris de `docs/preuves/D365/regle-portes.md`, § 3 : arbre propre ; ports 3100, 3101, 5273 et 5274 libres ; Docker lancé, `zwadj-db` « Up » ; `chrome` et `headless_shell` à 0 ; **sur batterie : AUCUNE commande du lot, découverte du harnais comprise** (consigne, § 0 ; écart du rang 67) — l'alimentation se vérifie JUSTE AVANT chaque lancement, et les pilotes la revérifient avant chaque campagne et refusent ; aucun fichier n'est édité pendant qu'une porte, une campagne ou l'audit le lit (D270) ; un rouge dans un fichier du lot est un défaut du lot ; un rouge hors du lot ⇒ **un seul rejeu** de la porte entière, sans changer `retries` ; un rejeu rouge ⇒ rien n'est poussé (D270). Vitest se lance depuis un chemin en `C:` majuscule (D360). L'intermittence d'amorçage (D355) dort ; si elle revient, sa trace est versée. Les intermittences connues de `r62` et de `staff-lock.test.tsx` ne sont pas du lot : un seul rejeu, dit comme tel.

**Tenir le poste éveillé** (S-338) : `docs/preuves/D361/neutralisation/construction/tenir-eveille.ps1`, rejoué tel quel (requête de 6 heures limitée à UN processus, relancée si elle expire), aucun réglage d'alimentation modifié, **arrêtée et VÉRIFIÉE arrêtée** à la fin, déclarée.

## 5. Les campagnes après le code

1. En série, sur secteur, sur le MÊME arbre que les portes ; jamais en parallèle d'une porte (D270).
2. **`python3 neutralisation/neutralize-r68.py --int --e2e`** : chaque garde neuve neutralisée, échec LU (`AssertionError` ; dans le navigateur, web-first expirée ou `expect(`) ; empreinte du harnais en tête ; un harnais modifié en cours de campagne ⇒ rejouée EN ENTIER. Cibles : la fenêtre jugée (mode de la salle, créneau absent, heures du créneau, date de l'événement), le chargement des blocages à l'acceptation, le chargement des réservations à la pose (les deux pré-filtres, LA-6 et LA-7), les deux appels, le navigateur. Une **garde de contrôle de périmètre** (R-4) sur la forme close, calibrée à deux bras.
3. **Les campagnes que le lot TOUCHE** : `docs/preuves/D355/neutralisation/lancer-touchees.py 28dfc0e …`, rejouée telle quelle, sur le même arbre que les portes. **Prédiction** : `rang23`, `solid-s5b` (`booking-locks.prisma.ts`), `r67` (`booking-locks.prisma.ts`, `availability-blocks.service.ts`) — **avec une ancre de la POSE de `r67` périmée** (LA-16 : déclarée, corrigée, `r67` rejouée EN ENTIER) —, et celles qui lisent `booking-window.ts` ou les deux fichiers de `packages/api-client`. Les campagnes qui demandent `--int` ou `--e2e` sont jouées en mode complet, à part. Les harnais corrigés par R-6 ne se rejouent pas une troisième fois du seul fait que leur propre fichier a changé : leur rejeu de R-6 les couvre, sauf si le code du lot touche un fichier qu'ils lisent.
4. Les empreintes sha256 de TOUS les harnais avant et après : identiques sauf ceux que le lot modifie.
5. Une campagne n'est jamais déclarée verte sans que sa ligne de résumé ait été **lue**.

## 6. Les six portes et l'e2e

`bash docs/preuves/D340/portes/passe-secteur.sh <dossier hors dépôt>` (non modifié) après la DERNIÈRE modification de code ; puis une seconde passe `pnpm test:e2e` seule : **deux passes vertes consécutives**. Journaux versés MASQUÉS. **Prédiction** : six portes à 0 à la première passe ; `test:int` mesure ce lot ; e2e : 129 passés + 1 ignoré avant le lot, plus les tests de `r68`.

## 7. Les audits de secrets (D298)

Audit « a » avant le commit des pièces d'avant code ; audit « b » avant le commit des pièces des campagnes et des portes. Sortie scellée par `--sortie` ; chaque alerte ABSENTE de la sortie scellée précédente triée au contexte (`docs/preuves/D299/outils/alertes-nouvelles.py`). Aucun fichier du dépôt n'est modifié pendant que l'audit le lit. Sa durée (jusqu'à ~100 minutes à D365) n'entre dans aucune décision (R-7).

## 8. Ce que ce lot écrit sur la machine de Ko (règle de D337)

La base de développement de Ko : aucune lecture, aucune écriture. `zwadj_test` et `zwadj_e2e`, jetables. Aucun `.env` lu ni modifié. Aucune migration. La requête d'éveil, limitée à un processus.

## 9. Ce que ce lot n'écrit pas

L36-4e ; L36-3c ; la phrase de « Ma salle » ; les couleurs de la légende ; le mode lecture de la fiche de salle ; `r62` comme défaut de spec ; l'outil d'audit et le masqueur ; la durée des audits ; une ligne de CODE de `packages/api-client`, de `packages/types` ; l'écart écran / « Accepter » entre deux réservations (LA-14) ; la garde absente au changement de mode d'une salle (LA-5).
