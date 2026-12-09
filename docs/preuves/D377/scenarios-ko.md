# D377 — rang 79 — les gestes de Ko (MFA-5, le code avant l'approbation irréversible)

**Ce que Ko verra : la boîte d'approbation d'une suppression demande un code, SEULEMENT drapeau levé dans son `apps/api/.env`** (consigne 1 e ; drapeau fermé, l'approbation est celle d'avant et aucun champ ne paraît). Le lever est SON geste (geste 1) ; le refermer aussi (geste 6).

⛔ **L'approbation d'une suppression de compte est IRRÉVERSIBLE** : elle anonymise le compte et archive ses salles. **Ne jouer ces gestes que sur un compte de TEST créé pour cela** — jamais sur un compte qu'on voudrait garder.

⚠ **Chaque geste dit ce qu'on doit CONSTATER ; si une seule constatation diffère, le dire au relecteur — c'est un écart, pas un comportement à excuser.**

## Geste 0 — avant tout (d'avant ce lot, s'ils ne sont pas faits)

1. **Les gestes de D376** (`docs/preuves/D376/scenarios-ko.md`, gestes 0 à 5) : la migration de D369 et celle de D372 appliquées, `MFA_ENCRYPTION_KEY` dans `apps/api/.env`, un administrateur **promu et inscrit à la MFA avec son téléphone**, ses dix codes de secours notés. Sans administrateur inscrit, ce lot n'a rien à montrer.
2. **Ce lot n'ajoute AUCUNE migration et AUCUNE variable d'environnement.** ⚠ `@zwadj/types` et `@zwadj/api-client` sont lus COMPILÉS au démarrage de l'API : lancer `pnpm dev` à la racine (qui construit), pas l'API seule, après avoir tiré ce lot.
3. Un compte **CLIENT de TEST** : l'inscrire, ouvrir le lien de vérification, puis, dans l'application client, **demander la suppression du compte** (page du compte). Noter son adresse.

## Geste 1 — lever le drapeau (développement)

1. Dans `apps/api/.env`, ajouter la ligne `ADMIN_MFA_ENFORCED=true`. (Ne jamais l'ajouter à un fichier d'exemple.)
2. Redémarrer l'application : `pnpm dev` à la racine.
3. Se connecter en administrateur (adresse, mot de passe, **puis le code** de l'application d'authentification : attendre le code SUIVANT si l'on vient d'en utiliser un, 30 secondes au plus). Ouvrir « Suppressions de compte ».

## Geste 2 — approuver SANS code (refusé, rien n'a changé)

1. Sur la carte du compte de test, cliquer « Approuver ». **Constater** : la boîte s'ouvre et dit que l'action est **IRRÉVERSIBLE**, avec le nombre de salles archivées ; **aucun champ de code** n'est visible.
2. Cliquer « Approuver la suppression ». **Constater** : la boîte **reste ouverte**, un **champ « Code de vérification »** apparaît (avec une phrase qui explique), **aucun message d'erreur rouge** (aucun code n'a été refusé), et le compte de test **est toujours dans la liste**.
3. **Constater, dans l'application client** : le compte de test se connecte encore avec son adresse et son mot de passe (il n'a rien perdu).

## Geste 3 — un code FAUX

1. Dans le champ, saisir `000000` (ou toute autre suite), cliquer « Approuver la suppression ». **Constater** : un message **« Code refusé. Si vous venez d'utiliser ce code, attendez le code suivant (30 secondes au plus), puis réessayez. »** dans la boîte, qui **reste ouverte** ; **le champ est vidé** ; le compte est toujours dans la liste ; le compte de test se connecte encore.
2. ⚠ **Chaque code faux compte** : cinq codes faux de suite mettent le facteur en **pause de 15 minutes** (même refus, aucun message ne distingue la pause d'un code faux — comme à la connexion). Ne pas insister.

## Geste 4 — le BON code (approuvée)

1. Saisir le **code à six chiffres** de l'application — ⚠ **celui qui vient de servir à la connexion ne sert pas deux fois** (S-467) : si la boîte le refuse, **attendre le code suivant** (30 secondes au plus), puis le saisir. (Un code de secours convient aussi : il ne sert qu'une fois.)
2. **Constater** : à la réponse, le message « La suppression du compte … est approuvée » apparaît, la boîte se ferme, **la demande quitte la liste**.
3. **Constater, dans l'application client** : le compte de test **ne se connecte plus**.

## Geste 5 — un code déjà employé (le code brûlé)

1. Préparer une AUTRE demande de suppression (un second compte de test). Ouvrir sa boîte, cliquer « Approuver la suppression » (le champ paraît), puis saisir **le même code** que celui du geste 4 (sans attendre le suivant). **Constater** : « Code refusé… » — un code ne sert qu'une fois.
2. ⚠ À savoir : si deux administrateurs approuvent **la même** demande à une seconde d'écart, le second reçoit « cette demande n'est plus en attente » **après** avoir consommé son code (le code est vérifié avant que l'état de la demande soit lu) ; il doit attendre le code suivant. C'est écrit, mesuré, et voulu (D117 : le statut ne se lit pas avant la transaction).

## Geste 6 — refermer le drapeau

1. Retirer la ligne `ADMIN_MFA_ENFORCED=true` de `apps/api/.env` (ou la mettre à `false`), redémarrer `pnpm dev`.
2. **Constater** : l'administrateur se connecte comme avant D376 (adresse, mot de passe, aucun code) ; ouvrir la boîte d'approbation d'une demande, cliquer « Approuver la suppression » : l'approbation **part sans demander de code** (⚠ irréversible : ne le faire que sur un compte de test).

## Rien d'autre

⛔ **MFA-1 à MFA-5 sont CODÉS ; « la MFA (D-7) bloque tout déploiement » n'est LEVÉE dans aucun fichier** : elle ne l'est qu'à la condition que Ko ait joué les gestes de D376 et ceux-ci (cadrage § 6.3, consigne R-5). La production peut démarrer avec `ADMIN_MFA_ENFORCED=true` (les deux constantes sont levées), mais **les autres blocages du lancement sont inchangés** (fonds de carte, relecture juridique…). ⚠ **Ce que ce lot ne ferme pas** : un administrateur **rétrogradé PENDANT** une approbation en vol la voit se terminer (mesuré, `mesures/fenetre-retrogradation.txt` : D370, Ko avait dit « pas de lot ») ; un porteur du seul mot de passe qui envoie des codes **faux** peut mettre en pause le facteur de l'administrateur (comme à la connexion) ; la saisie sur le téléphone, la lecture d'écran et le focus du champ sont vos constats, pas les nôtres.
