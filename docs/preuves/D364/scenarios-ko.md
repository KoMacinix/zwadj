# D364 — rang 66 — les scénarios de Ko des marques du Calendrier (écrits AVANT le code, forme C)

⛔ **Ce que la session n'a PAS fait** : rien n'est écrit dans votre base de développement, rien n'y est lu. Tout ce qui suit est **votre** geste.

⛔ **Ce que l'e2e doit jouer, dans un vrai navigateur et sur la base jetable `zwadj_e2e`** (`e2e/specs/r66-marques-calendrier.e2e.ts`) : une demande acceptée sur un créneau d'un jour qui en a deux ; dans le Calendrier du Manager, la marque de ce créneau seul est « réservé » ; la même grille au choix de date de « Nouvelle réservation » ; rien ne déborde à 360 px. **Ce qu'elle ne regarde pas — si les couleurs se distinguent À L'ŒIL, la lisibilité, l'arabe — reste votre regard.**

## 0. Préparer votre base

Comme `docs/preuves/D361/scenarios-ko.md`, § 0 (un compte de salle vérifié, une salle **publiée**). ⚠ Il faut une salle réglée sur **plusieurs réservations par jour**, avec **au moins deux créneaux** (par exemple « Matin » 10:00 → 15:00 et « Soirée » 20:00 → 02:00) ; trois créneaux sont encore plus parlants. Dans une salle « une réservation par jour », une soirée réservée réserve toute la journée : les marques seront alors toutes identiques, c'est normal.

## 1. Le jour en partie réservé

1. Tableau de bord → « Nouvelle réservation » : créer une demande sur **un seul créneau** d'un jour à venir, puis « Demandes » → **Accepter**.
2. Ouvrir **« Calendrier »**, aller au mois de ce jour.
3. **Attendu** : la case du jour porte **une petite marque par créneau**, dans l'ordre des heures ; la marque du créneau réservé est de la couleur « Réservé » de la légende, les autres de la couleur « Disponible » ; **la case entière reste claire** (elle n'est plus peinte en « Réservé »).
4. **Cliquer le jour** : la liste des créneaux sous la grille est **inchangée**.

## 2. Les jours entiers

5. Un jour **entièrement libre** : la case est « Disponible », chaque marque aussi.
6. **« Bloquer cette date »** sur un jour libre : la case devient « Bloqué » (hachurée), **toutes les marques aussi**. « Débloquer » : tout revient.
7. Un **vendredi ou samedi** en partie réservé : la case garde la teinte claire du week-end et sa bordure en tirets, les marques disent l'état.

## 3. Dans « Nouvelle réservation »

8. Tableau de bord → « Nouvelle réservation », jusqu'au choix de la date : la même grille, les mêmes marques.

## 4. Ce que seul votre œil juge

9. **Les couleurs se distinguent-elles assez** à la taille d'une marque ? Les couleurs « Disponible » (blanc), « Demande en cours » (jaune très pâle), « Réservé » (vert pâle) et « Bloqué » (gris, hachuré) sont celles de la légende, **très pâles** (la session l'a calculé : c'est écrit dans la lecture adverse, LA-14). Si elles se confondent, dites-le : c'est la légende qu'il faudra retoucher.
10. **En arabe, à 360 px** (le petit écran d'un téléphone) : les marques sont-elles dans la case, rien ne déborde, l'ordre des marques se lit de droite à gauche ? Les textes arabes neufs sont à relire (`docs/preuves/D364/arabe-a-relire.md`).
11. Avec un **lecteur d'écran** (si vous en avez un) : un jour est annoncé « 15, Matin : Disponible, Soirée : Réservé ».
