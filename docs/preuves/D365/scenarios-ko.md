# D365 — rang 67 — les scénarios de Ko de la règle du jour (écrits AVANT le code, forme C)

⛔ **Ce que la session n'a PAS fait** : rien n'est écrit dans votre base de développement, rien n'y est lu. Tout ce qui suit est **votre** geste.

⛔ **Ce que l'e2e doit jouer, dans un vrai navigateur et sur la base jetable `zwadj_e2e`** (`e2e/specs/r67-regle-du-jour.e2e.ts`) : une soirée acceptée qui finit après minuit ; le lendemain bloqué depuis le Calendrier ; la soirée reste réservée et le lendemain est bloqué, dans le Calendrier du Pro et sur la fiche du site client. **Ce qu'elle ne regarde pas — votre compréhension de l'écran, l'arabe — reste votre regard.**

## 0. Préparer votre base

Comme `docs/preuves/D361/scenarios-ko.md`, § 0 (un compte de salle vérifié, une salle **publiée**). ⚠ Il faut une salle réglée sur **plusieurs réservations par jour**, avec au moins deux créneaux, dont **une soirée qui finit après minuit** (par exemple « Matin » 10:00 → 15:00 et « Soirée » 20:00 → 02:00).

## 1. La soirée du 12, le blocage du 13

Prenez deux jours qui se suivent, à venir (ici « le 12 » et « le 13 »).

1. Tableau de bord → « Nouvelle réservation » : créer une demande sur **la soirée du 12**, puis « Demandes » → **Accepter**.
2. « Calendrier » → cliquer **le 13** → **« Bloquer cette date »**.
   **Attendu** : le blocage est posé (avant ce lot, il était refusé : « Cette période contient une réservation confirmée »).
3. **Attendu dans le Calendrier** : le 13 est « Bloqué » (toutes ses marques) ; le 12 garde sa soirée « Réservé » et son matin « Disponible ».
4. Cliquer **le 12** : sous « Périodes bloquées », **« Aucune période bloquée ce jour. »** (le blocage du 13 n'y apparaît plus).
5. **Sur le site client** : la fiche de la salle → « Disponibilités et prix » → le 12 : « Soirée » « Réservé » ; le 13 : le jour n'a plus de prix et ne se choisit pas.

## 2. Ce qui suit la même règle

6. Une soirée **du 12** encore en attente, avec le 13 bloqué : « Accepter » **réussit**. Une soirée **du 13** en attente, avec le 13 bloqué : « Accepter » est **refusé** (« Cette période est bloquée dans votre calendrier… »).
7. Ajouter **après** le blocage un créneau à la salle (par exemple « Après-midi » 15:00 → 18:00) : le 13, il est « Bloqué » aussi.
8. « Ma salle » → étape des disponibilités → « Journées entières », du 13 au 15 : la soirée du 12 reste libre ; le 13, le 14 et le 15 sont bloqués, y compris leurs soirées qui finissent le lendemain.

## 3. Fermer la salle à partir de minuit (travaux)

9. « Ma salle » → bloquer une période **sans** cocher « Journées entières » : du 13 à 00:00 au 13 à 02:00. **Attendu** : la soirée du 12 devient « Bloqué » (c'est la règle des heures, inchangée). ⚠ Attention : « du 13 à 00:00 au 14 à 00:00 » saisi à des heures est lu comme une **journée entière** (le 13).

## 4. Ce que seul votre œil juge

10. La phrase de « Ma salle » (« Une période contenant une réservation confirmée ne peut pas être bloquée. ») vous paraît-elle encore juste, sachant qu'on peut bloquer le 13 alors que la soirée du 12 occupe la salle jusqu'à 02:00 ? Si non, dites-le (backlog).
11. Aucun texte n'a changé dans ce lot ; rien d'arabe neuf à relire.
