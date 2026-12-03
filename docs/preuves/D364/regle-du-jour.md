# D364, R-6 — la règle « une journée = ses créneaux qui COMMENCENT ce jour-là » : ce qui se passe aujourd'hui, deux façons de la faire, ce que chacune change

**Pour qui** : Ko et le relecteur, pour cadrer le rang 67. **Aucune ligne de la règle n'est écrite** (consigne du rang 66, 1 d). La réponse de Ko (1 d) : bloquer le 13 ne doit fermer que les créneaux qui commencent le 13 ; la soirée du 12 (20:00 → 02:00) appartient au 12.

**Ce qui est MESURÉ** (M0 à M7) l'est par les routes existantes, sur la base jetable `zwadj_e2e`, le 03/12/2026, sur secteur, au code `21d521a` (qui ne touche aucune ligne d'`apps/api`) : instrument `docs/preuves/D364/mesures/pieces/regle-du-jour.mesure.ts`, sortie `docs/preuves/D364/mesures/sortie-mesure.txt`. Prédictions écrites avant (`regle-portes.md`, § 2) : **les sept tiennent**. Salle « plusieurs réservations par jour », « Matin » 10:00–15:00 et « Soirée » 20:00–02:00 ; D = 15/12, D+1 = 16/12.

**Ce qui est LU au code et non mesuré** est écrit comme tel.

## (i) Où cela se décide aujourd'hui, et pourquoi la soirée du 12 refuse le blocage du 13

| geste | où | règle lue |
|---|---|---|
| le statut d'un créneau | `apps/api/src/venues/availability-engine.ts` l. 155 (`intervalsOverlap`, l. 75) | la fenêtre du créneau (minuit du jour + ses minutes) **recouvre** un blocage (intervalles semi-ouverts) ⇒ « bloqué » |
| poser un blocage | `availability-blocks.service.ts` l. 118-129 | refusé (409) s'il **recouvre** une réservation acceptée ou confirmée |
| accepter une demande | `booking-locks.prisma.ts` l. 105-113 | refusé (409 `BOOKING_BLOCKED_PERIOD`) si sa plage **recouvre** un blocage |
| ce que voit le site client | `availability.service.ts` l. 181 et `venues-public.service.ts` l. 427 chargent les blocages, le MÊME moteur juge | identique |

La soirée du 12 va du 12 20:00 au 13 02:00 ; le blocage « le 13 » va du 13 00:00 au 14 00:00 : les deux se recouvrent de minuit à 02:00. D'où : **mesuré M1** — bloquer D+1 ferme AUSSI la soirée de D (statuts : D « Matin disponible, Soirée BLOQUÉE », D+1 tout bloqué, D+2 libre ; le site client rend exactement la même chose) ; **M2** — avec ce blocage, accepter une soirée de D est refusé (409 `BOOKING_BLOCKED_PERIOD`) ; **M3** — la soirée de D acceptée, bloquer D+1 est refusé (409 `AVAILABILITY_BLOCK_CONFLICT`) alors que D+1 est libre à l'écran.

## (ii) Deux façons de faire

### (A) Côté serveur : un blocage de JOURNÉES ENTIÈRES ferme les créneaux qui COMMENCENT ces jours-là

Reconnaître une « journée entière » **par sa forme** (début à 00:00, fin à 00:00 d'un jour suivant : exactement ce qu'envoient « Bloquer cette date » et « Journées entières » de « Ma salle »). Un blocage à des heures garde la règle du recouvrement.

| question | réponse (LUE au code, non mesurée : la mesurer exigerait d'écrire la règle) |
|---|---|
| fichiers | `availability-engine.ts` (et sa spec), `availability-blocks.service.ts` (le refus à la pose), `booking-locks.prisma.ts` (le refus à l'acceptation), un helper partagé de l'API ; tests d'intégration (blocages, acceptation, calendrier et liste publics) ; côté Pro, `block-time.ts` : le panneau du jour listerait encore à tort le blocage du 13 sous le 12 (son filtre d'affichage recouvre la soirée) |
| ⚠ méthode | le refus à l'ACCEPTATION est une garde d'un changement de statut côté serveur : au sens de la décision de D325, **méthode RENFORCÉE** (à classer par le relecteur) |
| migration | **aucune** |
| blocages déjà en base | **réinterprétés aussitôt** : chaque blocage minuit → minuit cesse de fermer la soirée de la veille, qui redevient réservable ; aucune donnée ne change |
| « journée entière » de « Ma salle » | même envoi, même relecture (`isWholeDays` inchangé), nouvel effet |
| affichage relu | « le 13 » comme aujourd'hui |
| site client | suit tout seul (même moteur) |
| créneau ajouté APRÈS | fermé s'il commence un jour bloqué (la règle se juge à la lecture) |
| ce qu'on perd | une fermeture PHYSIQUE à partir de 00:00 (travaux) n'empêche plus une soirée de la veille de finir à 02:00 ; elle se dit alors avec un blocage à des heures |

Variante (A2), reconnaître la « journée entière » par une **colonne** neuve plutôt que par la forme : même code, plus une **migration** (DR8 : décision de Ko), qui permettrait de laisser les anciens blocages à l'ancienne règle.

### (B) Côté application Pro seule : envoyer la plage qui ENVELOPPE les créneaux du jour (13 10:00 → 14 02:00)

| question | réponse |
|---|---|
| fichiers | `apps/pro` : `block-time.ts` (il faudrait connaître les créneaux), `availability-blocks.ts`, `calendar-day-blocks.tsx`, `blocks-section.tsx` (« Ma salle » devrait faire pareil, sinon deux comportements) ; aucune ligne d'API |
| migration | aucune |
| ce que cela donne le jour même | **mesuré M4** : 201 même avec la soirée de D acceptée ; D « Matin disponible, Soirée réservée », D+1 tout bloqué, D+2 libre ; site client identique |
| blocages déjà en base | **inchangés** : ils ferment toujours la soirée de la veille |
| affichage relu (`isWholeDays`) | **mesuré M6** : le Calendrier et « Ma salle » affichent « du 2026-12-16 10:00 au 2026-12-17 02:00 » au lieu de « le 16 », et « Bloquer cette date » reste offert (le blocage ne couvre pas la journée civile) |
| créneau ajouté APRÈS | **mesuré M5** : un créneau « Tôt » 07:00–09:00 ajouté ensuite reste **disponible** le jour pourtant « bloqué » |
| salle sans créneau | pas d'enveloppe possible : retour à minuit → minuit |
| bords (lus) | un créneau du jour suivant commençant avant 02:00 serait fermé ; un créneau du jour bloqué commençant très tôt rouvrirait le problème avec la veille |

## (iii) La garantie qui ne doit PAS tomber

Deux réservations ne peuvent pas occuper la salle au même moment : c'est la contrainte de la BASE `bookings_no_overlap_accepted_confirmed` (migration `20260707000001_booking_constraints`), qui ne regarde pas les blocages. **Mesuré M7** : une seconde demande sur la soirée déjà acceptée, acceptée sans aucun blocage, est refusée (409 `BOOKING_SLOT_TAKEN`). Ni (A) ni (B) ne la touchent ; (A) ne change que ce qu'un BLOCAGE empêche.

## (iv) Recommandation

**Faire (A), dans le serveur et sans migration** — pour vous : « Bloquer le 13 » ne ferme plus la soirée du 12, une soirée du 12 qui finit à 02:00 n'empêche plus de bloquer le 13, un créneau ajouté plus tard le 13 est bien fermé, et les journées déjà bloquées rouvrent aussitôt la soirée de la veille.
