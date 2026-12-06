# D370 — rang 72 — le geste de Ko : un administrateur rétrogradé est refusé au clic suivant

⛔ **Ce que la session n'a PAS fait** : rien n'est écrit dans ta base de développement — ni une donnée, ni une migration. Ce lot n'en porte **aucune**. Tout ce qui suit est ton geste. L'e2e (`e2e/specs/r72-admin-retrograde.e2e.ts`) a joué ce parcours dans un vrai navigateur, sur la base jetable `zwadj_e2e` : ce que tu fais ici le rejoue sur ta base.

## 0. En tête — la migration du rang 71 (geste 0 de D369), si elle n'est pas faite

Ta base doit porter la migration `20261205100000_staff_session_pin_secret_rotated` (rang 71). Le geste est dans `docs/preuves/D369/scenarios-ko.md`, § 0 (l'API arrêtée, puis `pnpm --filter @zwadj/api run prisma:migrate`). **Ce lot n'en ajoute aucune** : si tu as déjà fait ce geste, rien d'autre n'est à appliquer.

## 1. Préparer deux comptes administrateur

Aucun écran du produit ne crée un administrateur : le script du premier admin (`docs/preuves/D349/premier-admin-ko.md`) promeut un compte **existant, vérifié et actif**. Il te faut **deux** comptes administrateur : le tien (celui que tu gardes) et un compte de test (celui que tu rétrograderas). Crée le second par l'inscription normale du site, vérifie son e-mail, puis promeus-le comme le premier. Note leurs adresses : `COMPTE_A_GARDER` et `COMPTE_A_RETROGRADER`.

## 2. Voir le défaut d'AVANT, puis la correction d'APRÈS (le geste)

1. **Avec `COMPTE_A_RETROGRADER`**, connecte-toi à l'application Pro : tu arrives sous `/admin` (la file des salles en attente). **Laisse cette page ouverte, ne la recharge pas.**
2. **Depuis un terminal**, rétrograde ce compte en base — c'est la commande exacte (remplace l'adresse ; la base de développement du dépôt s'appelle `zwadj`, le conteneur `zwadj-db`) :

```powershell
docker exec zwadj-db psql -U zwadj -d zwadj -c "UPDATE users SET role = 'CLIENT' WHERE email = 'COMPTE_A_RETROGRADER' RETURNING email, role, status;"
```

Attendu : **une ligne** rendue (`role` = `CLIENT`). Si « UPDATE 0 », l'adresse est fausse : rien n'a changé.

3. **Dans la page restée ouverte**, fais le geste suivant : clique « **Suppressions de compte** » dans le menu de l'administration.
   - **Attendu (après ce lot)** : l'écran n'affiche **aucune demande** ; il dit « *Votre session a expiré ou vos droits ne permettent plus cette action. Reconnectez-vous.* ». Aucune donnée d'administration n'est visible.
   - *Avant ce lot* : la liste se chargeait normalement, et tu aurais gardé tous les droits d'administrateur **jusqu'à quinze minutes** après la rétrogradation (la durée du jeton).
4. **Variante d'écriture (facultative)** : refais l'expérience avec une salle en brouillon ouverte sur son détail (`/admin/salles/<id>`), rétrograde, puis clique « Publier la salle ». **Attendu** : le même refus des droits ; la salle **reste en brouillon** (le site client ne la montre pas).

## 3. Remettre le compte de test comme avant

```powershell
docker exec zwadj-db psql -U zwadj -d zwadj -c "UPDATE users SET role = 'ADMIN' WHERE email = 'COMPTE_A_RETROGRADER' RETURNING email, role, status;"
```

Le compte retrouve le droit **après sa prochaine connexion** (voir § 4, deuxième ligne). Pour la **suspension**, la même chose avec `SET status = 'SUSPENDED'` puis `SET status = 'ACTIVE'`.

## 4. Ce que ce lot ne change PAS (écrit pour ne pas se lire comme acquis)

- **L'action en cours.** Si tu rétrogrades un administrateur **pendant qu'il valide** (la requête est déjà passée dans le garde), son action en cours se termine ; c'est **la suivante** qui est refusée. La fenêtre d'une requête, plus quinze minutes avant.
- **Une promotion demande une reconnexion.** Un compte promu administrateur alors qu'il est connecté (jeton « client ») reste refusé sous `/admin` tant qu'il ne s'est pas reconnecté : la base ne donne jamais un droit que le jeton refuse.
- **Les routes qui ne sont pas des routes d'administration** gardent leur jeton quinze minutes : un compte client ou pro suspendu garde son jeton jusqu'à son expiration sur ses propres routes.
- **La MFA (D-7) reste à faire** : elle **bloque toujours tout déploiement** (rang 73 : son cadrage).
- Le coût d'une lecture de plus par appel d'administration **n'est pas mesuré** (huit routes à très faible débit).
