# D362 — rang 64 — les scénarios de Ko du lot d (écrits AVANT le code, forme C)

⛔ **Le scénario d du cadrage (D358, § 9) — « ouvrir l'application comme employé : aucune entrée ne répond 403 » — n'est PAS jouable par un geste du produit avant le lot e** : aucun écran ne crée un employé. La session le joue, dans un vrai navigateur et sur la base jetable, avec un employé créé par l'API (`e2e/specs/r64-employe-capacites.e2e.ts`). **Il est différé à la clôture du lot e.**

## Ce que vous pouvez regarder maintenant (en plus des scénarios a, b et c, `docs/preuves/D361/scenarios-ko.md`)

1. **Couche éteinte** (le compte de salle, sans équipe) : la navigation (cinq entrées), le menu du compte (« Ajouter une salle », « Paramètres », « Se déconnecter ») et chaque écran sont ceux d'avant.
2. **Couche allumée, vous êtes le responsable** (Manager) : tout est là, comme avant ; le menu porte en plus « Changer mon mot de passe », « Verrouiller », « Quitter ce poste ».

## Au lot e (un employé existera)

1. Connecté comme **employé** : la navigation n'a plus « Ma salle / Mes salles » ; le menu n'a plus « Ajouter une salle » ni « Paramètres » ; le panneau du tableau de bord n'a plus « Ma salle ».
2. Le tableau de bord, « Demandes », « Calendrier » et « Réservations » marchent entièrement (calculer un devis, le remettre, bloquer une date, accepter ou refuser une demande, annuler une réservation).
3. Taper l'adresse `/compte` ou `/salles` : un écran dit que votre profil ne permet pas de l'ouvrir, avec le retour au tableau de bord.
4. **À savoir avant** : un employé ne voit plus la fiche de la salle (même en lecture) **et ne peut plus bloquer une date**, parce que les blocages ne se posent que dans « Ma salle ».
