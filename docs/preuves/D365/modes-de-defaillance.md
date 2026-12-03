# D365 — les modes de défaillance de la règle du jour, écrits AVANT les rouges et AVANT le code (consigne, R-2 et R-4)

**La règle (R-3)** : un blocage de **journées entières** — reconnu par sa forme : début à 00:00 et fin à 00:00 d'un jour suivant, **heure d'Alger** — ferme un créneau, empêche une pose et une acceptation **pour ce qui COMMENCE ces jours-là** (début dans `[début du blocage, fin du blocage[`). Un blocage **à des heures** garde le recouvrement (intervalles semi-ouverts). **Un seul helper** pour les trois endroits (moteur, pose, acceptation).

**Notation** : D = un jour, D+1 le lendemain. Salle « plusieurs réservations par jour » sauf mention. « U » = `apps/api/src/venues/availability-day-rule.spec.ts` ; « I » = `apps/api/test/int/availability-day-rule.int-spec.ts` ; « P » = `apps/pro/src/venues/block-day.spec.ts` et `calendar-day-blocks.test.tsx` ; « E » = `e2e/specs/r67-regle-du-jour.e2e.ts`.

| n° | mode de défaillance | ce qui DOIT se passer | le test qui le prouve |
|---|---|---|---|
| MD-1 | la forme lue dans le fuseau du SERVEUR, ou à minuit UTC | « 00:00 » se lit à Alger ; sous un serveur réglé ailleurs, le même verdict ; un blocage de minuit UTC à minuit UTC (01:00 → 01:00 d'Alger) est « à des heures » | U (fuseau épinglé ; minuit UTC) |
| MD-2 | la forme reconnue trop largement (00:00 → 23:59, 23:00 → 00:00, un seul bout à minuit) : une fermeture physique perdue | blocage à des heures : recouvrement | U ; I (iv) |
| MD-3 | l'ancienne règle reste dans le moteur : la journée D+1 ferme la soirée de D | soirée de D disponible, D+1 fermé, D+2 libre ; calendrier public = calendrier pro = « libre ce jour-là » | U ; I (M1) ; E |
| MD-4 | la journée D ne ferme plus la soirée de D qui finit le lendemain, ou son matin | tous les créneaux qui commencent D sont « Bloqué » | U ; I (M1, M2) ; E |
| MD-5 | une période de plusieurs journées (13 → 16) ferme le mauvais ensemble | ferme 13, 14, 15 ; ni la soirée du 12, ni le 16 ; refuse seulement ce qui commence ces jours | U ; I |
| MD-6 | la pose refuse la journée D+1 à cause de la soirée de D acceptée | 201 | I (M3) ; E |
| MD-7 | la pose accepte la journée D alors qu'une réservation ferme commence D | 409 `AVAILABILITY_BLOCK_CONFLICT` | I (M3) |
| MD-8 | la pose ne juge qu'UN candidat : la réservation de la veille en cache une qui commence le jour bloqué | 409 quel que soit l'ordre de saisie | I (pose, plusieurs réservations) |
| MD-9 | l'acceptation refuse une soirée de D à cause de la journée D+1 | acceptée | I (M2) ; E |
| MD-10 | l'acceptation passe alors que la journée où la réservation COMMENCE est bloquée | 409 `BOOKING_BLOCKED_PERIOD`, la demande reste en attente | I (M2) |
| MD-11 | l'acceptation ne juge qu'UN blocage : la journée D+1 cache un blocage à des heures qui recouvre la soirée | 409, dans les deux ordres de saisie | I (acceptation, plusieurs blocages) |
| MD-12 | le blocage à des heures perd le recouvrement (`[D+1 00:00, 02:00)`) | il ferme la soirée de D, refuse son acceptation, refuse sa pose sur une réservation qui l'occupe | U ; I (iv) |
| MD-13 | **(i)** une réservation appartient à un autre jour que son DÉBUT (sur place sans créneau, D 19:00 → D+1 23:00) | pose : D+1 → 201, D → 409 ; acceptation : sous D+1 → passe, sous D → 409 ; une réservation qui commence à D+1 00:00 pile appartient à D+1 | U ; I (i, deux tests) |
| MD-14 | **(ii)** un créneau qui commence à 00:00 (ou 00:30) fermé par la journée de la veille, ou pas par la sienne | fermé par sa journée seulement | U ; I (ii) |
| MD-15 | **(iii)** « une réservation par jour » : la journée D+1 ferme encore la soirée de D à l'écran | D disponible sous la journée D+1 ; la journée D ferme D ; la soirée de D acceptée n'empêche pas de bloquer D+1 | U ; I (iii) |
| MD-16 | **(iv)** un blocage à des heures et une journée sur la même date : l'un efface l'autre | chacun garde sa règle ; lever le blocage à des heures rend la soirée de D (disponible et acceptable), D+1 reste fermé | U ; I (iv) |
| MD-17 | **(v)** bord de mois, d'année, 29 février | 31/12 : la journée du 01/01 ne ferme pas la soirée du 31 ; de même 30/11 → 01/12 et 29/02/2028 ; la journée du 31/12 ferme la soirée du 31 | U ; I (v) |
| MD-18 | un créneau ajouté APRÈS le blocage | fermé s'il commence un jour bloqué (la règle se juge à la lecture) ; la même case de la veille reste libre même s'il finit le lendemain | I |
| MD-19 | une ligne déjà en base (écrite avant la règle) | réinterprétée aussitôt (Ko, 1 a) | I (ligne écrite hors de la route) |
| MD-20 | le panneau du jour du Pro liste la journée D+1 sous D (« Débloquer » lèverait le lendemain) | non listée ; « Aucune période bloquée ce jour. » | P ; E |
| MD-21 | le panneau cache un blocage à des heures qui FERME la soirée de D (`[D+1 00:00, 02:00)`) | listé sous D, « Débloquer » offert | P |
| MD-22 | le panneau cache la journée D, ou une période qui contient D | listée | P |
| MD-23 | le site client voit autre chose que le Pro | mêmes statuts (même moteur) ; à l'écran du site, la soirée réservée du 12 « Réservé », le 13 sans prix, désactivé | I (M1, public) ; E |
| MD-24 | trois copies de la règle qui divergent | la pose et l'acceptation APPELLENT le helper du moteur ; la forme n'est reconnue qu'à un endroit côté serveur | U (garde de SOURCE) |
| MD-25 | l'ordre des refus d'une acceptation change | statut AVANT blocage (MD-F1-8, existant) ; le blocage AVANT l'`EXCLUDE` | `bookings.int-spec.ts` (existant, rejoué) |
| MD-26 | la course acceptation ‖ pose rouvre | le verrou de salle est inchangé ; MD-F1-5 (existant) reste vert | `bookings.int-spec.ts` (existant, rejoué) |
| MD-27 | **la garantie entre deux réservations tombe** | la contrainte `bookings_no_overlap_accepted_confirmed` est intouchée | M7 rejoué après le code (R-5) ; `bookings.int-spec.ts` existant |

**Écrit pour ne pas se lire comme couvert** : la contradiction préexistante des blocages À DES HEURES dans les salles « une réservation par jour » (lecture adverse, LA-13) ; un blocage hors API avec des secondes (LA-9) ; la forme « 00:00 → 00:00 » saisie en mode « à des heures » est lue comme des journées (LA-8, R-3).
