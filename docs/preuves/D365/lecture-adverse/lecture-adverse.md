# D365 — rang 67 — lecture adverse d'ouverture (AVANT tout `.md` d'autorité et avant le code)

**Ce qu'elle est** : la session lit le dépôt à `1c8b190` contre la consigne et cherche ce qui ne tient pas. **Rien n'est mesuré ici** : tout ce qui suit est **LU**. Ce qui doit être mesuré l'est ensuite (`regle-portes.md`).

## La reprise

- **LA-1** — `main`, arbre propre, sans stash, `HEAD` = `origin/main` = `1c8b190` (après `git fetch`) ; rang 66 CLOS SUR LE CODE (D364) ; compteur QUARANTE-CINQ ; « RANG 67 : EN ATTENTE DE CADRAGE DU RELECTEUR » ; registre fini à D364. Périmètre de D364 relu dans `git` : conforme à ce que la consigne dit. **Aucun écart à la reprise.**
- **LA-2** — le poste est sur secteur à l'ouverture.

## Où un blocage est jugé (R-3 : « les trois endroits »)

- **LA-3** — **il y en a bien trois, et trois seulement** : (1) le moteur (`availability-engine.ts`, `computeDaySlotStatuses`, `blocks.some(… intervalsOverlap …)`), qui sert le calendrier public ET le calendrier pro (`availability.service.ts`, une seule `compute`) ET l'annotation « libre ce jour-là » de la liste publique (`venues-public.service.ts`, `annotatePage`) ; (2) la pose (`availability-blocks.service.ts`, `create` : la recherche d'une réservation ferme sous verrou) ; (3) l'acceptation (`booking-locks.prisma.ts`, `acceptUnderVenueLock`). Les autres lecteurs des blocages (`list`, `remove`, les chargements de fenêtre) ne JUGENT rien. Les visites ne lisent pas les blocages. La création d'une demande (client ou conversion d'un devis) ne les lit pas non plus : une demande EN ATTENTE peut naître un jour bloqué, et l'acceptation la refuse (comportement inchangé).
- **LA-4** — **l'acceptation est la seule entrée dans un statut ferme** : les deux créations écrivent `PENDING` (`bookings.service.ts` `create`, `quote-store.prisma.ts` `convertirEnDemande`) ; seul `accept` écrit `ACCEPTED`. Les visites ont leur propre table.
- **LA-5** — la requête par RECOUVREMENT reste juste comme **pré-filtre** : une réservation qui commence dans un blocage le recouvre forcément (`bookings_range_valid` : fin > début), et un blocage qui ferme une réservation la recouvre forcément. ⛔ Mais la pose et l'acceptation doivent examiner **TOUS** les candidats : garder `findFirst` ferait juger un seul candidat, qui peut ne rien fermer (la soirée de la veille) pendant qu'un autre ferme. C'est le mode de défaillance le plus facile à écrire (MD-8, MD-11).

## La forme « journée entière » (R-3)

- **LA-6** — les bornes sont des instants (`timestamptz`) ; `civilDateTimeToMs` retire 60 minutes : « 13 à 00:00 » d'Alger se stocke « 12 à 23:00 UTC ». **LU, à mesurer avant le code** (`regle-portes.md`, § 1). Une reconnaissance à minuit UTC, ou dans le fuseau du serveur (`getHours()`), serait fausse.
- **LA-7** — `slot_templates_minutes_valid` : `0 <= start_minutes < 1440`. Tout créneau commence donc le jour civil de sa case : « commence ce jour-là » = `minuit du jour + startMinutes` tombe dans les journées du blocage.
- **LA-8** — la forme « 00:00 → 00:00 d'un jour suivant » est aussi atteignable par « Ma salle » en mode « à des heures » (deux listes d'heures à 00:00) : elle est alors lue comme des journées entières — c'est la lettre de R-3 (« par sa forme »). Écrit, pas corrigé.
- **LA-9** — un blocage écrit HORS de l'API avec des secondes à 00:00:30 s'afficherait « 00:00 » dans le Pro (le DTO tronque à la minute) et serait jugé « à des heures » par le serveur. L'API n'écrit que la minute : hors d'atteinte par les écrans.

## L'appartenance d'une réservation à un jour (R-4, i)

- **LA-10** — une réservation d'une salle « une réservation par jour » est stockée `[D 00:00, D+1 00:00)` (`booking-window.ts`), et la conversion d'un devis sans créneau aussi : son début est D à 00:00. Par l'API, une réservation « sans créneau » ne peut donc pas commencer à D 19:00 ; mais un **créneau** peut finir jusqu'à 48 h (18:00 → 23:00 le lendemain), et une ligne « sur place » peut exister en base sans créneau avec n'importe quelles bornes (les tests d'intégration en sèment). La règle se juge sur son DÉBUT dans les deux cas.
- **LA-11** — conséquence de la règle, à dire à Ko : une journée D+1 peut désormais être bloquée alors qu'une réservation de D occupe encore la salle à D+1 (jusqu'à 02:00, ou jusqu'à 23:00 avec un créneau long) ; les créneaux de D+1 que cette réservation recouvre s'affichent « Bloqué » (plus grave que « Réservé ») ; une seconde réservation à D+1 qui la recouvre reste refusée par la base (`bookings_no_overlap_accepted_confirmed`) et par le blocage. C'est la garantie de R-5, et elle ne dépend pas du blocage.

## La salle « une réservation par jour » (R-4, iii)

- **LA-12** — aujourd'hui, l'écran et le serveur **se contredisent** dans ces salles : le calendrier affiche la soirée de D « Bloqué » sous un blocage de la journée D+1 (recouvrement du créneau), alors que l'acceptation d'une demande de D passe (la réservation `[D 00:00, D+1 00:00)` ne fait que toucher le blocage). La règle nouvelle les accorde.
- **LA-13** — **une contradiction du même genre RESTE avec les blocages À DES HEURES** (R-3 les laisse inchangés) : `[D+1 00:00, D+1 02:00)` affiche la soirée de D « Bloqué » mais l'acceptation d'une demande de D passe ; `[D 08:00, D 09:00)` refuse l'acceptation de la journée D alors que la soirée s'affiche libre. Préexistant, non corrigé : backlog.

## Ce que le lot rend faux dans l'existant

- **LA-14** — **deux assertions existantes affirment l'ancienne règle** : `block-day.spec.ts` (« le blocage de la journée SUIVANTE touche la date ») et `calendar-day-blocks.test.tsx` (« minuit franchi : le blocage de la JOURNÉE SUIVANTE est listé sur la date dont la soirée finit à 02:00 ») ; le faux serveur du second répète l'ancien recouvrement. Elles sont réécrites AVANT le code (rouges), le faux serveur apprend la règle (D331). ⚠ La campagne `neutralize-r65.py` mesure sa cible V-5 par le TITRE du second test : ce titre devient faux, la cible devra suivre (conditionnel, § C de la table).
- **LA-15** — les autres tests existants qui posent un blocage resteraient verts SANS modification — **prédiction, à mesurer** : `availability-engine.spec.ts` (ses « minuits » sont des minuits UTC, donc 01:00 à Alger : blocages à des heures) ; `venues-public.service.spec.ts` (journées d'Alger qui contiennent le début du créneau interrogé) ; `availability.int-spec.ts` (minuits UTC) ; `availability-blocks.int-spec.ts`, `bookings.int-spec.ts`, `quote-numbering.int-spec.ts` (blocages à des heures ; le rival de MD-F1-5 pose exactement la plage de la demande) ; e2e `r49` (T5 : une journée un vendredi, seule la case de ce vendredi est lue) ; e2e `r65` : sa mesure « effet de minuit » n'est PAS assertée — sous la règle nouvelle, « Bloquer » le lendemain d'une soirée acceptée réussit, la spec prend sa branche « non refusé » (elle attend 8 s avant) et reste verte ; D-1 ne fait qu'écrire les statuts.
- **LA-16** — la description OpenAPI de la pose (`availability-blocks.controller.ts`, « la plage recouvre une réservation ») devient inexacte pour des journées : elle se corrige dans ce lot.
- **LA-17** — **hors périmètre (R-1), devenus inexacts** : les commentaires de `packages/api-client` (`bookings-client.ts`, « un blocage recouvre la plage » ; `venue-client.ts`, « 409 si la plage recouvre une réservation »). Aucun contrat ne change ; ils se rapportent au backlog.
- **LA-18** — la phrase de « Ma salle » (`venue.ui.blocks.hint`) « Une période contenant une réservation confirmée ne peut pas être bloquée » : selon la règle de Ko, une journée ne « contient » pas la soirée de la veille ; le texte reste inchangé, sa précision est rapportée au backlog (pas de besoin d'écrire de catalogue, R-1).

## Le Pro

- **LA-19** — le panneau du jour emploie `blocksTouchingDay` (`block-time.ts`) sur la liste que le serveur rend pour `[D, D]` (qui contient les blocages des 48 h suivantes) : le filtre suffit. `isWholeDays` reconnaît déjà la forme sur les chaînes civiles ; `coversWholeDay` et `exceedsDay` ne changent pas. Le Pro garde **sa** reconnaissance de la forme (filtre d'affichage) : la partager avec le serveur demanderait `packages/types`, interdit (R-1).
- **LA-20** — le site client n'a aucune règle de blocage : il rend les statuts du serveur ; une journée dont tous les créneaux sont bloqués y est un jour sans prix, désactivé ; un jour partiellement libre liste « Indisponible » par créneau.

## Besoin serveur hors R-1 ?

- **LA-21** — **aucun** : ni migration (la forme se lit sur les colonnes existantes), ni contrat (mêmes routes, mêmes codes d'erreur, mêmes DTO).
