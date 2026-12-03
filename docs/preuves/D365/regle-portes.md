# D365 — règle de la mesure, des rouges, des portes, de l'e2e et des campagnes, commitée AVANT toute passe et avant le premier code

**Sources** : la consigne du rang 67 (`docs/preuves/D365/consigne.md`) ; la table d'ouverture ; `modes-de-defaillance.md` ; `docs/preuves/D364/regle-portes.md` (reprise, § 3 à § 6, sauf ce qui est écrit ici) ; R-9 de D340 et D290 (batterie) ; R-15 de D343 (deux passes e2e) ; D334, item 5 (les rouges avant le code) ; D304, D305, D312, D316, D323, D352 (une morsure se LIT) ; S-338 (tenir le poste éveillé).

⛔ **Ce que ce document est** : des critères et des prédictions écrits AVANT de mesurer. Une mesure qui contredit une prédiction se lit et s'écrit comme telle (D291).

## 1. La mesure d'avant le code (R-3, R-6)

Instrument : `docs/preuves/D365/mesures/pieces/regle-du-jour.mesure.ts` et sa configuration (hors de la suite : le patron de D364), sur la base jetable `zwadj_e2e`, par les routes existantes, plus UNE lecture SQL de la base jetable (`docker exec zwadj-db psql`) pour le stockage. Salle publiée « plusieurs réservations par jour », « Matin » 10:00–15:00 et « Soirée » 20:00–02:00 ; D = J+12.

| n° | geste | prédiction contre `1c8b190` (l'attente NOUVELLE est entre parenthèses) |
|---|---|---|
| S0 | bloquer D+1 « journée » et relire la ligne | `blocked_from` = D à 23:00 UTC, `blocked_until` = D+1 à 23:00 UTC ; à Alger : D+1 00:00 → D+2 00:00. La soirée de D : `starts_at` D 19:00 UTC |
| M0 | statuts avant tout blocage | tout libre sauf la soirée de D « Demande » (deux demandes en attente) |
| M1 | bloquer D+1 (minuit → minuit) | mesuré : soirée de D BLOQUÉE (attente nouvelle : « Demande » sur D, D+1 bloqué, D+2 libre) — **contredit** |
| M2 | sous ce blocage, accepter une soirée de D | mesuré : 409 `BOOKING_BLOCKED_PERIOD` (attente : accepté) — **contredit** |
| M3 | la soirée de D acceptée, bloquer D+1 | mesuré : 409 `AVAILABILITY_BLOCK_CONFLICT` (attente : 201) — **contredit** |
| M7 | une seconde demande sur la soirée acceptée, sans blocage, acceptée | 409 `BOOKING_SLOT_TAKEN` — **tenu** avant comme après |

**Après le code** : le même instrument rejoué ; prédiction : S0 identique (le stockage ne change pas), M1, M2, M3 conformes à l'attente nouvelle, M7 identique (R-5).

## 2. Les rouges — contre `1c8b190`, versés AVANT le premier commit de code

| fichier | prédiction contre `1c8b190` |
|---|---|
| `availability-day-rule.spec.ts` (neuf) | les cas qui attendent la règle nouvelle, la sentinelle du helper et la garde de source : rouges par **`AssertionError`** ; les cas déjà vrais (journée D, créneau à 00:00, blocage à des heures, forme à Alger) : **verts** |
| `availability-day-rule.int-spec.ts` (neuf) | les tests qui attendent la soirée de la veille libre, la pose ou l'acceptation permises : rouges par **`AssertionError`** ; les refus déjà vrais verts |
| `block-day.spec.ts` (existant : un test réécrit, des tests ajoutés) | la réécriture et les cas « la journée suivante n'est pas listée » : rouges ; le reste vert |
| `calendar-day-blocks.test.tsx` (existant : un test réécrit, le faux serveur apprend la règle, des tests ajoutés) | la réécriture : rouge ; le reste vert |
| `r67-regle-du-jour.e2e.ts` (neuf) | rouge par une assertion web-first expirée (D323) ou une assertion `expect(` |
| tests existants non modifiés (liste de la lecture adverse, LA-15) | **verts avant ET après**, sans modification |

- **Aucun rouge ne doit être un plantage** (`TypeError`, import absent) : les tests du helper passent par une sentinelle d'assertion (patron de D362).
- **Pièces** : la commande, l'empreinte sha256 de CHAQUE fichier de test joué, la sortie brute MASQUÉE, la classification de chaque échec. Commit **ANTÉRIEUR** au premier commit de code (D334, 5).
- **Après le code**, un test modifié n'est jamais affaibli : toute correction après son rouge est **déclarée** (empreinte avant / après, motif).

## 3. Préparation, état machine, ce qu'on fait d'un rouge des portes

Repris de `docs/preuves/D364/regle-portes.md`, § 3 : arbre propre ; ports 3100, 3101, 5273 et 5274 libres ; Docker lancé, `zwadj-db` « Up » ; `chrome` et `headless_shell` à 0 ; **sur batterie : aucune mesure, aucune porte, aucune campagne, aucun audit** (consigne, § 0) ; aucun fichier n'est édité pendant qu'une porte, une campagne ou l'audit le lit (D270) ; un rouge dans un fichier du lot est un défaut du lot ; un rouge hors du lot ⇒ **un seul rejeu** de la porte entière, sans changer `retries` ; un rejeu rouge ⇒ rien n'est poussé (D270). Vitest se lance depuis un chemin en `C:` majuscule (D360). L'intermittence d'amorçage (D355) dort ; si elle revient, sa trace est versée. Les intermittences connues de `r62` (PIN = port) et de `staff-lock.test.tsx` ne sont pas du lot : un seul rejeu, dit comme tel.

**Tenir le poste éveillé** (S-338) : `docs/preuves/D361/neutralisation/construction/tenir-eveille.ps1`, rejoué tel quel, requête limitée à UN processus, aucun réglage d'alimentation modifié, **arrêtée et VÉRIFIÉE arrêtée** à la fin, déclarée.

## 4. Les campagnes

1. En série, sur secteur, sur le MÊME arbre que les portes ; jamais en parallèle d'une porte (D270).
2. **`python3 neutralisation/neutralize-r67.py --int --e2e`** : chaque garde neuve neutralisée, échec LU (`AssertionError` ; dans le navigateur, web-first expirée ou `expect(`) ; empreinte du harnais en tête ; un harnais modifié en cours de campagne ⇒ rejouée EN ENTIER. Cibles : la reconnaissance de la forme (Alger, les deux bouts), la règle du début et ses deux bornes, la branche « à des heures », le moteur, la pose (appel du helper, tous les candidats), l'acceptation (idem), le filtre du panneau du Pro, le navigateur.
3. **Les campagnes que le lot TOUCHE** : `docs/preuves/D355/neutralisation/lancer-touchees.py 1c8b190 …`, rejouée telle quelle. **Prédiction** : celles qui lisent `availability-engine.ts` (`available-on-api`), `booking-locks.prisma.ts` (`solid-s5b`, `rang23`), `block-time.ts` / `calendar-day-blocks.test.tsx` (`r65`), et d'autres qui lisent des fichiers voisins. **Prédiction d'ancre** : aucune ancre de MUTATION périmée (le code garde `if (block) return { outcome: "BLOCKED_PERIOD" };` et `blocks.filter((block) => block.startsAt < end && block.endsAt > start)`) ; **UNE mesure périmée** dans `neutralize-r65.py` (V-5 désigne le titre d'un test réécrit, LA-14) : déclarée en extension, corrigée, la campagne rejouée EN ENTIER. Les campagnes qui demandent `--int` ou `--e2e` sont jouées en mode complet, à part.
4. Les empreintes sha256 de TOUS les harnais avant et après : identiques sauf ceux que le lot modifie.
5. Une campagne n'est jamais déclarée verte sans que sa ligne de résumé ait été **lue**.
6. **Le contrôle d'invariance du harnais** (R-1) : aucun chemin de `packages/types`, de `packages/api-client`, aucune migration, entre `1c8b190` et l'arbre — une comparaison calibrée sur deux bras.

## 5. Les six portes et l'e2e

`bash docs/preuves/D340/portes/passe-secteur.sh <dossier hors dépôt>` (non modifié) après la DERNIÈRE modification de code ; puis une seconde passe `pnpm test:e2e` seule : **deux passes vertes consécutives**. Journaux versés MASQUÉS. **Prédiction** : six portes à 0 à la première passe ; `test:int` mesure ce lot ; e2e : 127 passés + 1 ignoré avant le lot, plus les tests de `r67`.

## 6. Ce que ce lot écrit sur la machine de Ko (règle de D337)

La base de développement de Ko : aucune lecture, aucune écriture. `zwadj_test` et `zwadj_e2e`, jetables. Aucun `.env` lu ni modifié. Aucune migration. La requête d'éveil, limitée à un processus.

## 7. Ce que ce lot n'écrit pas

L36-4e ; L36-3c ; les couleurs de la légende ; le mode lecture de la fiche de salle ; la spec `r62` ; l'outil d'audit et le masqueur ; la montée de Node ; une ligne de `packages/types` ou de `packages/api-client` ; la contradiction préexistante des blocages à des heures dans les salles « une réservation par jour ».
