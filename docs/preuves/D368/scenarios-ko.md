# D368 — rang 70 — les gestes de Ko : L36-4e, la gestion des membres

⛔ **Avant les essais — ME-15, la fenêtre toujours ouverte** : la déconnexion du compte de la salle ne ferme pas la session d'un membre ; « Quitter ce poste » la ferme d'abord, mais si cette fermeture échoue, quiconque se reconnecte au même compte sur le même navigateur dans les dix minutes agit en son nom, sans PIN (`docs/preuves/D361/me15/`). **Elle bloque tout déploiement** ; ce lot ne la corrige pas (L36-3c).

⛔ **Ce que la session n'a PAS fait** : rien n'est écrit dans votre base de développement. Tout ce qui suit est votre geste. L'e2e (`e2e/specs/r70-gestion-membres.e2e.ts`) a joué dans un vrai navigateur, sur la base jetable `zwadj_e2e`, le scénario e, le scénario d et l'arabe à 360 px.

## 0. Préparer votre base

Les étapes 1 à 5 du § 0 de `docs/preuves/D361/scenarios-ko.md` (compte de salle, e-mail vérifié par le lien affiché dans la console de l'API, salle). Si l'équipe n'est pas encore en place : le lot c (§ 1, C-1 à C-3) l'allume et vous rend le responsable.

## 1. Scénario e — créer, noter, ne plus revoir, réinitialiser, désactiver

- **E-1** : « Configuration du compte » → « Équipe » : la liste de vos membres. Sur **votre** ligne (« (vous) ») : « Changer mon mot de passe », et **ni** « Réinitialiser » **ni** « Désactiver ».
- **E-2** : « Ajouter un membre » : un nom de compte, puis **Responsable ou Employé** (aucun n'est coché d'avance ; le rôle ne se changera pas). « Créer le membre » → le **mot de passe temporaire**, une seule fois, avec « Zwadj ne l'envoie à personne : transmettez-le vous-même » et sa **date d'expiration** (sept jours). **Le noter** pour la suite, puis « Je l'ai noté ».
- **E-3** : retour arrière, avance, rechargement : **le mot de passe n'est nulle part**. La ligne dit « Mot de passe à changer », « Jamais connecté ».
- **E-4** : créer un second membre avec **le même nom** : refusé (« déjà utilisé dans votre salle »).
- **E-5** : sur sa ligne, « Réinitialiser le mot de passe » : la boîte dit ce que cela fait ; « Annuler » ne change rien ; confirmer → un **nouveau** temporaire, une fois.
- **E-6** : « Désactiver » : la boîte dit que c'est **définitif** et que le nom reste pris ; confirmer → la ligne dit « Désactivé » et n'offre plus rien. Créer ensuite un membre avec ce nom : refusé.
- **E-7** : **« Désactiver le dernier responsable » : vous ne pouvez pas le jouer à la main.** Votre ligne n'a pas de bouton, et le serveur ne le refuse que dans une course (quelqu'un vous désactive à l'instant où vous désactivez l'autre). L'e2e la force en base jetable et lit le refus.
- **E-8** : « Changer mon mot de passe » sur votre ligne : la même boîte que dans le menu.
- **E-9 — en arabe, à 360 px** : la liste, « Ajouter un membre », les deux boîtes, l'écran du mot de passe temporaire (les caractères restent de gauche à droite) : rien de coupé, pas de défilement horizontal.

## 2. Les deux gestes à deux membres (B-8 et B-9 de D361), avec un employé créé par l'écran

Préparer : créer un employé (E-2), **noter** son temporaire. « Verrouiller » (menu du compte) → « Me connecter avec mon mot de passe » → son nom, le temporaire → son **PIN** une fois (le noter) → changer le mot de passe → il entre. Verrouiller, revenir à vous (votre PIN, ou votre mot de passe).

- **B-8 — déverrouiller en tant qu'un autre** : sur « Nouvelle réservation », saisir un client sans l'envoyer ; attendre **onze minutes** sans rien toucher (pas « Verrouiller » : ce geste efface déjà la saisie, il ne prouverait rien) ; l'écran se couvre ; déverrouiller **comme l'employé** : le client saisi a **disparu**.
- **B-9 — deux onglets** : deux onglets ouverts sur votre session ; dans l'un, « Verrouiller » puis identifier l'employé ; revenir sur l'autre : il se **couvre** (au retour sur l'onglet) et ne garde rien de votre saisie.
- ⚠ **Une question à revoir après ces gestes (consigne, 1 c)** : une demande acceptée ou annulée par l'autre personne quitte la liste ; il n'y a pas de message en haut de la section. Dites si cela vous manque.

## 3. Scénario d — l'employé

- Identifié comme l'employé : **ni** « Ma salle », **ni** « Ajouter une salle », **ni** « Paramètres » (donc pas la section « Équipe ») ; tableau de bord, demandes, calendrier et réservations s'ouvrent sans message de refus ; le menu offre « Changer mon mot de passe », « Verrouiller », « Quitter ce poste ».

⚠ **Les textes arabes neufs n'ont été relus par aucun arabophone** : `docs/preuves/D368/arabe-a-relire.md`.
