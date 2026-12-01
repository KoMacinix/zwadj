# D363 — rang 65 — les scénarios de Ko du blocage d'une date depuis le Calendrier (écrits AVANT le code, forme C)

⛔ **Ce que la session n'a PAS fait** : rien n'est écrit dans votre base de développement, rien n'y est lu. Tout ce qui suit est **votre** geste.

⛔ **Ce que l'e2e joue déjà, dans un vrai navigateur et sur la base jetable `zwadj_e2e`** (`e2e/specs/r65-blocage-calendrier.e2e.ts`) : un employé créé par l'API bloque puis débloque une date depuis le Calendrier ; le Manager la voit bloquée dans le Calendrier et dans « Ma salle » ; un jour réservé refuse ; aucune réponse 401 ni 403. Ce qu'elle ne regarde pas — l'œil, l'arabe à 360 px, la lisibilité des mots « Bloqué » et « Débloquer » — reste votre geste.

## 0. Préparer votre base

Comme `docs/preuves/D361/scenarios-ko.md`, § 0 (un compte de salle vérifié, une salle **publiée** avec au moins un créneau : sans créneau, le Calendrier ne montre aucun statut). Pour regarder aussi le Manager de la couche du personnel : la section « Équipe » de « Configuration du compte » (D361). **Le scénario 5 (l'employé) n'est PAS jouable par un geste du produit avant le lot e** (aucun écran ne crée d'employé) : la session l'a joué par l'API.

## 1. Le geste, en Manager (jouable dès maintenant, couche éteinte ou allumée)

1. **Ouvrir « Calendrier »**. Au-dessus de la grille, la phrase dit qu'on peut choisir un jour pour voir ses créneaux, le **bloquer** ou le **débloquer** (plus l'ancienne phrase « vue de lecture »).
2. **Choisir un jour à venir** (un jour passé est grisé). Sous « Créneaux du … », un bloc **« Périodes bloquées »** dit « Aucune période bloquée ce jour. » et offre **« Bloquer cette date »**.
3. **« Bloquer cette date »** : le jour devient **« Bloqué »** dans la grille (le trait de la case, le mot « Bloqué » dans la liste des créneaux), la période apparaît dans le bloc avec son **« Débloquer »**, et le bouton « Bloquer cette date » **disparaît** (le jour est bloqué en entier).
4. **Le même jour dans « Ma salle »** (menu → Ma salle → modifier → étape 4, « Périodes bloquées ») : la période y est, lue « le 18 » et pas « du 18 au 19 ».
5. **« Débloquer »** : une boîte demande « Lever ce blocage ? » (les mots de « Ma salle »), **« Annuler »** ne change rien, **« Lever le blocage »** libère le jour : la grille le redit disponible, le bouton « Bloquer cette date » revient.

## 2. Un jour déjà réservé

6. Choisir un jour où une demande a été **acceptée** (une soirée réservée) puis **« Bloquer cette date »** : un message dit que la période contient une réservation confirmée et ne peut pas être bloquée ; **rien n'est créé**. ⚠ **À savoir** : si une soirée acceptée se termine **après minuit** (20:00 → 02:00), elle empêche aussi de bloquer **la journée d'après** — le message est le même, alors que la journée d'après semble libre. C'est le comportement de « Ma salle » aujourd'hui (le lot ne le change pas) ; la session l'a mesuré (voir le rapport).
7. Un jour avec une **demande en attente** (pas acceptée) : « Bloquer cette date » **réussit** (c'est la façon de dire non à une demande) ; la demande reste affichée dans « Demandes ».

## 3. Une période de plusieurs jours

8. Dans « Ma salle », bloquer **du 20 au 24**. Dans le Calendrier, choisir le 22 : le bloc « Périodes bloquées » liste « du 20 au 24 » avec son « Débloquer », **et pas** « Bloquer cette date ». « Débloquer » : la boîte **dit que toute la période du 20 au 24 sera libérée** ; « Lever le blocage » libère les cinq jours.

## 4. Le parcours « Nouvelle réservation » n'est pas touché

9. Tableau de bord → « Nouvelle réservation » : au choix de la date, le calendrier **ne propose ni « Bloquer cette date » ni « Débloquer »**.

## 5. L'employé (au lot e)

10. Connecté comme **employé** : « Calendrier » offre le même geste ; bloquer puis débloquer une date marche sans aucun message de refus ; le même jour, le Manager le voit bloqué dans « Ma salle ». (Ce que la session a joué par l'API, dans un navigateur : `e2e/specs/r65-blocage-calendrier.e2e.ts`.)

## 6. L'arabe et le petit écran

11. En arabe, à 360 px : le bloc « Périodes bloquées », les deux boutons, la boîte de confirmation et le message de refus — pas de défilement horizontal, rien de coupé, les dates restent de gauche à droite. **Les six textes arabes neufs sont à relire** (`docs/preuves/D363/arabe-a-relire.md`).
