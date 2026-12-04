# D366 — la lecture des rouges, contre le code d'avant (`HEAD` `cb2dba4` : aucune ligne de code du lot ; le code d'`apps/api` est celui de `28dfc0e`)

Joués le 04/12/2026 à 03:57 (heure du poste), sur secteur, aucun port de l'e2e occupé au départ, avant tout fichier de code. Les trois fichiers de test neufs sont déjà passés au typecheck et au lint (0). Empreintes de chaque fichier joué : en tête de chaque sortie. Sorties : `avant-api.txt`, `avant-int.txt`, `avant-existants.txt`, `avant-e2e.txt` (masquées) ; classement : `lecture-rouges.txt` (lecteur calibré sur sept bras).

| famille | résultat | chaque échec |
|---|---|---|
| unitaires (`booking-judged-window.spec.ts`) | 9 échecs, 1 passé (10) | 9 `AssertionError` : les deux fonctions n'existent pas (sentinelle) et la garde de source ne trouve aucun appel ; le test passé est la calibration du fuseau |
| intégration (`accept-judged-window.int-spec.ts`) | 11 échecs, 5 passés (16) | 11 `AssertionError` : « Accepter » admet la nuit qui suit (201), refuse le matin (409 `BOOKING_BLOCKED_PERIOD`) ; la pose admet la nuit sur une soirée acceptée (201), refuse le matin (409 `AVAILABILITY_BLOCK_CONFLICT`) ; les 5 passés sont les comportements qui ne doivent PAS changer (journées entières, salle passée à « plusieurs », sans créneau, sur place de plusieurs jours, salle à plusieurs réservations) |
| existants, NON modifiés (`availability-day-rule.spec`, `booking-window.spec`, `availability-day-rule.int-spec`, `bookings.int-spec`) | 22 / 22 et 80 / 80 | verts |
| e2e (`r68-accepter-heure-ecran.e2e.ts`) | 2 échecs ; « 1 passed » est la mise en chauffe | E-1 : le message de refus n'apparaît jamais (« Accepter » passe) ; E-2 : le bouton « Accepter » reste (refus). Deux assertions web-first expirées, attendu et reçu lus (D323) |

⚠ **Un rouge à lire à part** : « deux réservations restent exclusives » rougit AVANT le code parce qu'elle pose un blocage du matin à côté d'une réservation acceptée, que la pose refuse encore. L'exclusivité elle-même tient avant le code (`bookings.int-spec.ts`, vert) ; après le code, ce test doit refuser la seconde acceptation par `BOOKING_SLOT_TAKEN`.
