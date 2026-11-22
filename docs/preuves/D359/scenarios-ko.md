# D359 — rang 61 — scénarios de Ko du lot L36-4a (forme C : écrits AVANT le code, R-7 de la consigne)

⛔ **Aucun écran ne permet d'allumer la couche du personnel dans ce lot** (R-1, R-8 : l'écran d'activation est du lot c). **Ces scénarios ne peuvent donc pas être joués par Ko dans son application tant que le lot c n'existe pas** : ils sont **différés à la clôture du lot c**, et ce lot n'invente aucun moyen de les rendre jouables (R-7). Ils sont écrits maintenant pour que le code se mesure contre eux.

⛔ **Ce qui, de ces scénarios, EST joué dans ce lot** : `e2e/specs/r61-portillon-personnel.e2e.ts` les rejoue dans un vrai navigateur, sur la base jetable de l'e2e, en allumant la couche **par l'API** (c'est un moyen du test, pas du produit). Ce que l'e2e ne regarde pas — l'œil, l'arabe à 360 px, le gestionnaire de mots de passe — reste le geste de Ko.

**Pour que ces gestes tiennent en une session de Ko, au lot c** (rappel : un pro avec e-mail vérifié, la couche allumée par l'écran du lot c, un Manager créé) :

1. **Se connecter** : ouvrir l'application sur un poste neuf ; l'écran « Profil du personnel » (distinct de la connexion du compte : titre et libellés différents) demande un **nom de compte** — pas une adresse e-mail — et un mot de passe. Saisir un faux mot de passe : un seul message, le même que pour un compte inconnu ; il n'explique rien. Saisir le bon.
2. **Le PIN rendu une fois** : si un PIN est émis, un écran le montre en chiffres, avec « il ne sera plus affiché » et **un seul bouton**, « Je l'ai noté ». **Il n'y a ni bouton copier ni impression.** Cliquer le bouton : l'application s'ouvre. Recharger la page : le PIN n'est plus nulle part.
3. **Changer son mot de passe** : avec un mot de passe temporaire (ou depuis le menu), mot de passe actuel, nouveau, confirmation ; un nouveau mot de passe identique à l'ancien est refusé avec son message ; un mot de passe trop courant aussi.
4. **Verrouiller** puis **Quitter ce poste** (menu de compte) : « Verrouiller » ramène à l'écran d'identification **et efface** un client en cours de saisie dans « Nouvelle réservation » ; « Quitter ce poste » déconnecte aussi le compte commun.
5. **En arabe, à 360 px** : l'écran d'identification, l'écran du PIN (les chiffres restent dans l'ordre latin, de gauche à droite), le changement de mot de passe — pas de défilement horizontal, rien de coupé.
6. **Un pro dont la couche n'est pas allumée** : l'application est celle d'hier, sans aucun écran de plus.

⚠ **Ce que ces gestes ne couvrent pas** : le choix du membre et le clavier du PIN (lot b), l'écran de verrouillage après inactivité (lot b), la liste des membres (lot e), ce qu'un employé voit (lot d). ⚠ **Les textes arabes neufs n'ont été relus par aucun arabophone** (R-6) : le geste 5 les LIT mais ne les VALIDE pas — la relecture humaine est une entrée du backlog.
