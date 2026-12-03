# D365 — la lecture des rouges, contre l'état d'AVANT (aucun fichier de production du lot modifié, `HEAD` = pièces d'avant code)

**Instrument** : `jouer-rouges.py` (commandes, empreintes sha256 de chaque fichier de test et de ses aides, sorties brutes) puis `lire-rouges.py` (`lecture-rouges.txt`, sept bras de calibration). Sorties versées MASQUÉES.

| famille | résultat | prédit (`regle-portes.md`, § 2) | verdict |
|---|---|---|---|
| `api` — `availability-day-rule.spec.ts` (neuf) | **11 échecs, 11 `AssertionError`**, 4 réussis (la journée D ferme D ; créneaux à 00:00 et 00:30 ; blocage à des heures ; la forme exige deux minuits d'Alger) | idem | **tenu** |
| `int` — `availability-day-rule.int-spec.ts` (neuf), passe 2 | **11 échecs, 11 `AssertionError`** à une ligne de comportement, 9 réussis (les refus déjà vrais : journée D, tous les candidats, créneau à 00:00, SINGLE_SLOT journée D, blocage à des heures sur une soirée acceptée) | rouges par `AssertionError` | **tenu après correction** ; la passe 1 le contredisait pour trois tests (échec au montage), voir `../corrections-tests-apres-rouges.txt` |
| `pro` — `block-day.spec.ts` et `calendar-day-blocks.test.tsx` (existants, modifiés) | **3 échecs, 3 `AssertionError`** (les deux « la journée suivante n'est pas listée » et la réécriture du panneau), 54 réussis | la réécriture et les cas nouveaux rouges, le reste vert | **tenu** |
| `existants` — 14 fichiers NON modifiés (API unitaire 3, intégration 6, Pro 5) | **335 réussis sur 335** (87, 179, 69) | verts avant | **tenu** |
| `e2e` — `r67-regle-du-jour.e2e.ts` (neuf) | **2 échecs, 2 assertions web-first expirées** (attendu et reçu lus) : E-1 sur « Débloquer » absent (la pose de la journée suivante est refusée), E-2 sur la marque de la soirée (`cal-chip is-blocked` au lieu de « Demande ») ; l'échauffement réussi | idem | **tenu** |

**La mesure d'avant** (`../mesures/sortie-mesure-avant.txt`) : le stockage est celui prédit (bloc de D+1 : D 23:00 → D+1 23:00 UTC, soit D+1 00:00 → D+2 00:00 à Alger ; soirée de D : D 19:00 → D+1 01:00 UTC) ; M1, M2, M3 contredisent l'attente nouvelle (soirée de D « Bloqué » ; acceptation 409 `BOOKING_BLOCKED_PERIOD` ; pose 409 `AVAILABILITY_BLOCK_CONFLICT`) ; M7 tient (409 `BOOKING_SLOT_TAKEN`) ; M7 bis rend le refus de pose d'avant.

**Écrit pour ne pas se lire comme couvert** : la garde de source et la sentinelle du helper rougissent parce que le helper n'existe pas encore — elles ne mordent qu'après le code, sous le harnais.
