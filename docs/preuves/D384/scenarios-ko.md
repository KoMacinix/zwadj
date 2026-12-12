# D384 — rang 86 — les gestes de Ko pour NB-6 (un devis daté avant aujourd'hui est refusé)

Ces gestes sont les VÔTRES : aucune session de code ne les a joués dans un navigateur. Les portes (dont deux passes e2e) ne regardent pas ce que l'écran affiche à un humain.

**Rien n'a été écrit sur votre base de développement par ce lot** (aucune migration, aucun semis, aucune commande de base). Les tests d'intégration travaillent sur leur propre base jetable. Le serveur de développement doit être redémarré pour lire le code neuf (l'API ET le paquet `@zwadj/types`, construit par `pnpm dev` à la racine).

## Préparation
1. Une salle à vous, connecté en tant que pro, l'écran « Demandes / Devis » (la section Devis du tableau de bord) ouvert.
2. Notez la date d'aujourd'hui à Alger (le fuseau est fixe : UTC+1).

## Gestes
1. **Créer un devis daté d'hier** : saisissez la date d'hier, remplissez le reste, cliquez « Créer le devis ». *Attendu* : aucun devis créé ; un message de refus lisible : « La date de l'événement est déjà passée. Choisissez aujourd'hui ou une date à venir. » ; **pas** le texte de panne (« Une erreur est survenue… ») ; **pas** de bouton « Réessayer ». La liste des devis ne change pas.
2. **Créer un devis daté d'AUJOURD'HUI** (la même date que la vôtre à Alger). *Attendu* : le devis est créé (le jour même passe).
3. **Créer un devis daté de demain**. *Attendu* : créé.
4. **Réviser un devis existant en mettant une date passée** : sur un devis non clos, utilisez « Créer une version avec le formulaire ci-dessous », mettez la date d'hier, validez. *Attendu* : le même refus, la même phrase, aucune nouvelle version.
5. **Un brouillon** (devis non officiel) : même refus pour une date passée.
6. **Le même geste en arabe** (basculez la langue) : le message arabe s'affiche comme un refus. ⚠ Le texte arabe de cette clé n'a été relu par PERSONNE : dites-moi s'il est incorrect.
7. **Un devis déjà en base dont la date est passée** (un ancien devis) : il reste visible, se convertit en réservation et se télécharge en PDF comme avant — la règle ne vaut qu'à la création et à la révision.
8. **La demande de réservation d'un client** (le site client) : elle refuse toujours AUJOURD'HUI ; ce n'est volontairement PAS aligné sur le devis (consigne R-1).

## Ce que vous me rapportez
Pour chaque geste : le message vu (copié) ou « conforme ». Un message de panne là où un refus est attendu, ou un bouton « Réessayer », sont des défauts du lot.
