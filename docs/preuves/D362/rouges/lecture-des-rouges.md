# D362 — lecture des rouges (contre l'état d'avant : aucun fichier de production du lot n'existe ni n'a changé)

Joués le 30/11/2026 à 23 h 07 (heure du poste), sur secteur, depuis `C:/…`, après le commit `ea46091` : l'arbre portait la table, les pièces d'avant-code et les seuls fichiers de test du lot. Commande et empreinte sha256 de chaque fichier de test et de ses aides : en tête de `rouge-pro.txt` et `rouge-e2e.txt` (masqués). Lecture mécanique : `lecture-rouges.txt` (`lire-rouges.py`, calibré sur cinq bras à chaque lancement).

## Ce qui a été lu

| famille | résumé de l'outil | classement des échecs |
|---|---|---|
| unitaires (`@zwadj/pro`) | fichiers : 6 en échec sur 6 · tests : 39 en échec, 97 passés (136) ; 6 899 lignes parcourues | **39 `AssertionError`** + **2 fichiers tombés à la collecte** ; 0 autre |
| e2e `r64` | `1 failed` · `2 passed` (le préchauffage et D-2) ; 671 lignes parcourues | **1 web-first expiré** (D-1 : « Ma salle » attendue 0 fois, reçue 2) — une morsure (D323) |

## Contre les prédictions de la règle des portes (§ 1) — toutes tenues

- `staff-access.test.ts` et `staff-access-source-guard.test.ts` : **tombés à la collecte** (module absent) — rouges d'ABSENCE : ils ne prouvent pas qu'une garde mord ; la morsure vient de `neutralize-r64.py`.
- `staff-capabilities-screens.test.tsx` : les cas de l'EMPLOYÉ (navigation, panneau, menu, portée sans salle, quatre adresses fermées, navigation sous le voile) rouges par assertion ; les cas Manager, couche éteinte, « la saisie d'un Manager survit » et « un autre membre donne ses entrées » **VERTS** (gardes posées, pas des rouges).
- `staff-capabilities-actions.test.tsx` : chaque cas « la table refuse » rouge par assertion ; chaque cas « la vraie table » vert (le détecteur voit le geste).
- `staff-capability-refusal.test.tsx` : **tous les bras « refus » rouges** par assertion (dont « le refus d'« Accepter » ne s'efface pas ») ; **tous les bras « panne » verts** et le contrôle d'une action acceptée vert.
- `staff-layer-state.test.ts` : les quatre cas de `lastRole` et la liste des clés rouges par assertion ; les autres verts.
- `r64` : D-1 rouge à sa PREMIÈRE assertion ; la préparation (couche allumée par l'API, employé créé, deux demandes, un rendez-vous de visite) avait donc réussi jusque-là. D-2 vert.

## Défauts de MES tests, trouvés à un essai et corrigés AVANT cette passe versée

Un premier essai (sorties hors dépôt, non versées) a montré trois défauts de test qui auraient rendu des rouges sans objet : un titre « Prestations » présent deux fois (le titre d'une étape) ; « Supprimer » ambigu entre le bouton de la page et celui de la boîte (une erreur de requête n'est pas une morsure, D352) ; des mises à jour tombées hors `act` après une relecture à l'entrée de « Ma salle ». Corrigés dans les tests seuls, avant la passe versée ici ; aucune correction n'a suivi cette passe.
