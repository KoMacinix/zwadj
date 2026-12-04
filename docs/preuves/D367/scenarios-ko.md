# D367 — rang 69 — les gestes de Ko : un « Accepter » refusé garde son message

**Pour qui** : Ko, devant l'application Pro. **Préparation** : celle de `docs/preuves/D361/scenarios-ko.md`, § 0 (base de développement, comptes), puis `docs/preuves/D366/scenarios-ko.md`, § 0 (une salle **publiée**, « une réservation par jour », un seul créneau « Soirée » 20:00 → 02:00).

Remplacer « 12 » et « 13 » par deux jours qui se suivent, à venir.

## 1. Le geste 7 de D366 : le message reste

1. Créer une demande pour la soirée du **12** (« Nouvelle réservation » jusqu'à la demande, ou le site client).
2. « Ma salle », étape 4 « Réservation » → « Périodes bloquées » → « Bloquer une période » : **décocher « Journées entières »** ; « Du » le **13**, **00:00** ; « Au » le **13**, **02:00** ; « Bloquer ».
3. « Demandes » → **« Accepter »** la demande du 12.
   - Attendu : la demande reste « En attente », et **sous ses boutons** s'affiche « Cette période est bloquée dans votre calendrier. Levez le blocage pour accepter. »
   - Attendre quelques secondes : le message **est toujours là** (avant ce lot, il s'effaçait aussitôt).

## 2. En arabe aussi

4. Sans refaire le geste, passer l'application en **arabe** (bouton de langue en haut) : le même message se lit « هذه الفترة محجوبة في رزنامتك. ارفع الحجب لتتمكن من القبول. », sous la même demande.
5. Revenir en français.

## 3. Le geste suivant l'efface

6. Cliquer de nouveau **« Accepter »** : le message disparaît au clic, puis revient (le blocage est toujours là).
7. Ouvrir un **second onglet** sur le « Calendrier », choisir le **12**, « Débloquer » la période du 13, confirmer. Revenir au premier onglet sans le recharger, cliquer **« Accepter »** : la demande est acceptée, quitte « Demandes » pour « Réservations », et **aucun message** ne reste.

## 4. Ce qui reste comme avant

- Quitter la page « Demandes » et y revenir : le message n'y est plus (il n'est gardé que tant que la page est ouverte).
- Un membre « employé » refusé pour une question de droits lit toujours le message **en haut de la section**, comme avant (D362).

## Ce que ces gestes ne montrent pas

- Si une demande a été acceptée ou refusée **ailleurs** entre-temps et que la relecture la fait **quitter** la liste affichée, elle part **avec** son message (c'est la règle demandée, « ou quand elle quitte la liste »).
- Aucun lecteur d'écran réel n'a été essayé.
- La liste des **rendez-vous de visite**, juste en dessous, a un défaut voisin et différent (une annulation qui échoue remplace toute la liste par le message) : non corrigé, au backlog.
- Le regard sur le **geste 10 des scénarios de D365** (la phrase de « Ma salle ») reste dû.
