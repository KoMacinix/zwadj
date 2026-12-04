# D366 — rang 68 — lecture adverse d'ouverture (AVANT tout `.md` d'autorité, avant la mesure et avant le code)

**Ce qu'elle est** : la session lit le dépôt à `28dfc0e` contre la consigne et cherche ce qui ne tient pas. **Rien n'est mesuré ici** (sauf deux comptes en mémoire, dits comme tels) : tout ce qui suit est **LU**. Ce qui doit être mesuré l'est ensuite (`regle-portes.md`).

## La reprise

- **LA-1** — `main`, arbre propre, sans stash, `HEAD` = `origin/main` = `28dfc0e` (après `git fetch`) ; rang 67 CLOS SUR LE CODE (D365) ; compteur QUARANTE-SIX ; « RANG 68 : EN ATTENTE DE CADRAGE DU RELECTEUR » ; registre fini à D365. Le périmètre de D365 relu dans `git` est celui que la consigne dit. **Aucun écart à la reprise.**
- **LA-2** — le poste est sur secteur à l'ouverture.

## Ce que porte une demande d'une salle « une réservation par jour » (R-1, à mesurer)

- **LA-3** — **deux chemins fabriquent les bornes, et tous deux la JOURNÉE entière** : la demande du client (`bookings.service.ts`, `admitOrThrow`, `wholeDay: bookingMode === "SINGLE_SLOT"` → `computeBookingWindow(date, null)`) et la conversion d'un devis (`quotes.service.ts`, `venue.bookingMode === "SINGLE_SLOT" || slot === null ? null : slot`). Résultat : `[D 00:00, D+1 00:00)` heure d'Alger.
- **LA-4** — **le créneau demandé est gardé** (`slot_template_id`, noms copiés), **ses HEURES ne sont pas copiées** sur la réservation. Les « heures réelles du créneau demandé » (R-2) ne peuvent donc se lire que sur la ligne du créneau, **dans son état du jour**. C'est aussi ce que l'écran lit (`availability.service.ts`, créneaux `isActive`, heures courantes).
- **LA-5** — **le montage de R-1 ne s'obtient pas par les routes des créneaux** : une salle « une réservation par jour » refuse un second créneau actif (409 `SLOT_TEMPLATE_SINGLE_MODE`, `slot-templates.service.ts`). Mais `PATCH /venues/:id` change `bookingMode` **sans aucune garde** (`venues.service.ts`, `update`) : en créant « Matin » et « Soirée » dans une salle à plusieurs réservations, puis en changeant le mode, on obtient une salle « une réservation par jour » à DEUX créneaux actifs. Préexistant, hors lot (backlog). La mesure joue **les deux montages** : celui de la consigne (deux créneaux, par le changement de mode) et la salle ordinaire (la seule soirée), pour que le défaut ne dépende pas d'une salle anormale.

## La règle (R-2) — ce qui peut la rendre fausse

- **LA-6** — **le pré-filtre de l'acceptation est le mode de défaillance le plus facile** : elle ne CHARGE aujourd'hui que les blocages qui recouvrent la **journée stockée** (`booking-locks.prisma.ts`, `blockedFrom: { lt: input.endsAt }`). Un blocage `[D+1 00:00, D+1 02:00)` ne la recouvre pas : il n'est **jamais lu**. Changer la seule règle ne suffirait pas : le chargement doit suivre la fenêtre jugée.
- **LA-7** — **le pré-filtre de la pose aussi** : elle ne charge que les réservations dont les bornes STOCKÉES recouvrent le blocage. `[D 00:00, D+1 00:00)` ne recouvre pas `[D+1 00:00, D+1 02:00)`. Le chargement doit s'élargir par la DATE de l'événement : la fenêtre jugée d'un créneau tient dans `[D 00:00, D+2 00:00)` (`startMinutes < 1440`, `endMinutes <= 2880`, CHECK `slot_templates_minutes_valid`).
- **LA-8** — **symétrie** : si l'acceptation juge les heures réelles, la pose aussi (R-2) — sans quoi « poser puis accepter » et « accepter puis poser » répondraient différemment. Conséquence à dire à Ko : une pose `[D 08:00, D 09:00)` sur une soirée D acceptée, refusée aujourd'hui, deviendrait permise (l'écran montre la soirée non bloquée). **Deux réservations restent impossibles** : l'`EXCLUDE` juge les bornes stockées, inchangées (R-3).
- **LA-9** — **la salle qui change de mode après la demande** : (a) plusieurs → une : la demande porte les anciennes heures du créneau en base ; l'écran montre les heures COURANTES ; juger sur les heures courantes du créneau suit l'écran. (b) une → plusieurs : la demande porte la JOURNÉE ; la salle est maintenant « à plusieurs ». Deux lectures de la consigne s'opposent ici — R-2 « jamais la journée stockée » (dite d'une salle « une réservation par jour ») et 1 c « rien ne change dans une salle à plusieurs réservations par jour ». La session suit **1 c** (le mode COURANT de la salle décide) et l'écrit comme limite et comme décision.
- **LA-10** — **un créneau désactivé après la demande** n'est plus à l'écran ; sa ligne et ses heures existent encore (la suppression d'un créneau référencé est refusée, `SLOT_TEMPLATE_IN_USE`). « Les heures réelles du créneau demandé » se lisent alors sur sa ligne.
- **LA-11** — **une réservation sans créneau** : aucune route n'en crée (`bookingCreateSchema` et `quoteCreateSchema` exigent `slotTemplateId`, la suppression d'un créneau référencé est refusée) ; il n'en existe que des lignes écrites hors de l'API (les tests en sèment). Elle garde ses bornes (R-2).
- **LA-12** — **les trois juges d'un blocage restent trois** (moteur, pose, acceptation : LA-3 de D365, recontrôlé par recherche). Le moteur juge déjà les heures des créneaux : **rien à changer dans le moteur**.
- **LA-13** — **course** : l'acceptation lira les heures du créneau et le mode de la salle dans sa transaction, sous le verrou de salle ; la modification d'un créneau et le changement de mode **ne prennent pas ce verrou**. Un créneau modifié pendant une acceptation peut être jugé sur ses anciennes heures — la même fenêtre que celle de l'écran à l'instant d'avant. Non gardé, écrit.

## Ce que le lot ne règle PAS, et que la mesure doit montrer

- **LA-14** — **un écart écran / « Accepter » du même genre existe entre DEUX RÉSERVATIONS**, et il n'est pas dans ce lot : dans une salle « une réservation par jour » dont la soirée franchit minuit, une réservation de D+1 (stockée `[D+1 00:00, D+2 00:00)`) recouvre la soirée de D à l'écran (`[D 20:00, D+1 02:00)`) : la soirée de D s'affiche « Demande en cours » ou « Réservé » à cause du lendemain, et « Accepter » une demande de D passe (les deux journées stockées ne se recouvrent pas). R-2 et R-3 interdisent d'y toucher (aucune autre règle, aucun changement des bornes). La mesure le relève en observation ; backlog.

## L'existant que le lot ne doit pas casser

- **LA-15** — **tests existants qui posent un blocage** : `availability-day-rule.int-spec.ts` (iii) est la seule salle « une réservation par jour » avec des blocages ; ses blocages sont des journées entières, jugées au début : **prédiction : verte sans modification**. `bookings`, `availability-blocks`, `quote-numbering` posent leurs blocages sur des salles « à plusieurs » ; les e2e qui en posent (`r49`, `r65`, `r67`) aussi (`createPublishedVenue` : `MULTI_SLOT`). La garde de source de `availability-day-rule.spec.ts` (la pose et l'acceptation appellent `blockCloses`, la forme « journée » n'est reconnue nulle part ailleurs) doit rester verte. **Aucun test existant ne devrait être modifié.**
- **LA-16** — **les ancres des campagnes existantes** : `rang23` et `solid-s5b` mutent dans `booking-locks.prisma.ts` le verrou, le contrôle de statut, `if (block) return { outcome: "BLOCKED_PERIOD" };`, l'`EXCLUDE` et les deux écritures conditionnées : le lot garde ces lignes. `r67` mute l'appel de la pose (`candidates.some((booking) => blockCloses(block, { startMs: booking.startsAt… }))`) : la fenêtre jugée change cet appel, **une ancre de `r67` sera très probablement périmée** par le code — après sa correction de R-6, qui se rejoue contre le code d'avant. Elle sera alors corrigée, déclarée et `r67` rejouée une seconde fois.
- **LA-17** — **le texte du refus de la pose** (`venue.errors.blockConflict`, « Cette période contient une réservation confirmée : elle ne peut pas être bloquée. ») reste juste : la soirée du 12 contient le 13 de 00:00 à 02:00. Aucun catalogue à changer.

## Besoin serveur hors R-4 ?

- **LA-18** — **aucun** : ni migration (la date de l'événement et les heures du créneau sont déjà en base), ni contrat (mêmes routes, mêmes codes, mêmes DTO), ni changement des bornes stockées.

## L'outillage (R-6)

- **LA-19** — les six plages closes ont été comptées en mémoire avant toute correction : `r61` `2441c31..56f9f2e` (238 fichiers, 0 interdit), `r62` `56f9f2e..588dfeb` (198, 0), `r63` `588dfeb..1f55363` (125, 0), `r64` `1f55363..28dc35d` (225, 0), `r66` `7cb68e6..1c8b190` (111, 0), `r67` `1c8b190..28dfc0e` (126, 0). Chaque départ est le commit de clôture du lot d'avant ; aucun commit ne tombe entre deux plages.
- **LA-20** — `verifier-mutations.py` (en mémoire, rien d'écrit) : toutes les mutations des six harnais sont posées contre `28dfc0e` (99, 69, 31, 72, 27, 28). **Il ne dit rien des TITRES de tests** que chaque cible attend : des lots postérieurs ont pu en réécrire. Seul le rejeu le dit.
- **LA-21** — `r67` interdit `packages/api-client/` jusqu'à l'arbre d'aujourd'hui : sans R-6, la correction de COMMENTAIRES que R-4 autorise le ferait rougir.
