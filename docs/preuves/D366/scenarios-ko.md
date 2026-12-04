# D366 — rang 68 — les gestes de Ko : « Accepter » juge la même heure que l'écran

**Pour qui** : Ko, devant l'application Pro. **Préparation** : celle de `docs/preuves/D361/scenarios-ko.md`, § 0 (base de développement, comptes). Une salle **publiée**.

## 0. Une salle « une réservation par jour » avec une soirée qui finit après minuit

1. Ouvrir « Ma salle », choisir la salle, étape 4 « Réservation ».
2. Un seul créneau actif : **« Soirée », 20:00 → 02:00** (s'il y en a un autre, le désactiver d'abord).
3. « Mode de réservation » : **« Un seul créneau par jour »**, puis enregistrer. C'est ce que ces gestes appellent « une réservation par jour ».

## 1. La soirée du 12, une fermeture du 13 de 00:00 à 02:00

Remplacer « 12 » et « 13 » par deux jours qui se suivent, à venir.

4. Créer une demande pour la soirée du **12** (« Nouvelle réservation » jusqu'à la demande, ou le site client).
5. « Ma salle », étape 4 « Réservation » → « Périodes bloquées » → « Bloquer une période » : **décocher « Journées entières »** ; « Du » le **13**, « Heure de début » **00:00** ; « Au » le **13**, « Heure de fin » **02:00** ; « Bloquer ».
6. « Calendrier » : la soirée du **12** doit s'afficher **« Bloqué »**.
7. « Demandes » → **« Accepter »** la demande du 12 : l'application doit **refuser** — la demande **reste « En attente »**.
   ⚠ Le message « Cette période est bloquée… » **s'efface aussitôt** quand la liste se relit (défaut connu, au backlog depuis D362, LD-13, hors de ce lot) : le signe du refus est que la demande ne change pas.

## 2. Lever, puis accepter

8. « Calendrier » → choisir le **12** → « Débloquer » la période du 13 (la boîte la nomme) → confirmer.
9. La soirée du 12 redevient **« Demande en cours »**.
10. « Demandes » → « Accepter » : la demande est acceptée ; au « Calendrier », la soirée du 12 est **« Réservé »**.

## 3. L'autre sens : le matin du jour ne bloque plus

11. Sur un autre jour, créer une demande de soirée, puis bloquer ce jour **de 08:00 à 09:00** (même formulaire, « Journées entières » décoché).
12. « Calendrier » : la soirée ne s'affiche pas « Bloqué ». « Accepter » : la demande est acceptée.
13. Essayer de bloquer le **13 de 00:00 à 02:00** alors que la soirée du 12 (étape 10) est acceptée : l'application doit **refuser** (la soirée du 12 occupe la salle à cette heure).

## Ce que ces gestes ne montrent pas

- Rien ne change dans une salle « à plusieurs réservations par jour ».
- Le regard sur le **geste 10 des scénarios de D365** (la phrase de « Ma salle » sur les réservations confirmées) reste dû : ce lot ne la change pas.
