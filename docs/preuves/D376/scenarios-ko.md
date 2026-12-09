# D376 — rang 78 — les gestes de Ko (MFA-4, les écrans, le drapeau utilisable)

**Ce que Ko verra : RIEN, tant que `ADMIN_MFA_ENFORCED` n'est pas à `true` dans son `apps/api/.env`** (consigne 1 e ; défaut : fermé). Le lever est SON geste (geste 1) ; le refermer aussi (geste 8). **La production reste fermée** : `ADMIN_MFA_STEPUP_AVAILABLE` vaut `false` (R-1) et la production refuse de démarrer tant que MFA-5 ne l'a pas passée à `true` — ces gestes sont des gestes de DÉVELOPPEMENT.

⚠ **Forme C** (cadrage § 10) : lever le drapeau, promouvoir, s'inscrire avec son téléphone, imprimer les dix codes, se reconnecter avec un code, cinq erreurs et la pause, un code de secours, le même refusé, la remise à zéro, puis refermer le drapeau. **Chaque geste dit ce qu'on doit CONSTATER ; si une seule constatation diffère, le dire au relecteur — c'est un écart, pas un comportement voulu.**

## Geste 0 — avant tout (d'avant ce lot, s'ils ne sont pas faits)

1. **D369** : la migration `20261205100000_staff_session_pin_secret_rotated` appliquée sur la base de développement (`docs/preuves/D369/scenarios-ko.md`, geste 0).
2. **D372** : la clé `MFA_ENCRYPTION_KEY` dans `apps/api/.env` (procédure : `docs/preuves/D372/cle-mfa-ko.md`) ET la migration `20261206120000_admin_mfa` appliquée — sans la clé, l'API refuse de démarrer.
3. **Ce lot n'ajoute AUCUNE migration et AUCUNE variable d'environnement** : `ADMIN_MFA_ENFORCED` existe depuis D372, seule sa valeur `true` devient admise. ⚠ `@zwadj/types` et `@zwadj/api-client` sont lus COMPILÉS au démarrage : lancer `pnpm dev` à la racine (qui construit), pas l'API seule, après avoir tiré ce lot.
4. Un compte **CLIENT** dédié, dont l'adresse e-mail est **vérifiée** (il s'est inscrit lui-même et a ouvert le lien reçu) : `admin:promote` refuse un compte PRO et un compte non vérifié. Un téléphone avec une application d'authentification (TOTP, six chiffres, 30 s).

## Geste 1 — lever le drapeau (développement)

1. Dans `apps/api/.env`, ajouter la ligne `ADMIN_MFA_ENFORCED=true`. (Ne jamais l'ajouter à un fichier d'exemple.)
2. Redémarrer l'application : `pnpm dev` à la racine.
3. **Constater** : l'API démarre. (Si elle refuse en nommant `MFA_ENCRYPTION_KEY`, c'est le geste 0 qui manque.)

## Geste 2 — promouvoir (le code d'inscription)

1. `pnpm --filter @zwadj/api run admin:promote -- --dry-run adresse@exemple.dz` : dit ce qui SERAIT fait, n'écrit rien.
2. `pnpm --filter @zwadj/api run admin:promote -- adresse@exemple.dz` : promeut et **imprime le code d'inscription UNE fois** (valable 30 minutes, usage unique). **Le noter tout de suite** : il ne se réaffiche pas.

## Geste 3 — s'inscrire avec son téléphone (tout dans les 5 minutes qui suivent la connexion)

1. Ouvrir l'application Pro, page de connexion ; saisir l'adresse et le mot de passe du compte promu.
2. **Constater** : on n'entre PAS sous `/admin` ; l'écran demande le **code d'inscription**. Le saisir.
3. **Constater** : l'écran suivant montre la **clé** en groupes de quatre caractères et le **lien `otpauth://`** — tous deux en TEXTE (ni lien cliquable, ni code QR : S-489). Dans l'application d'authentification du téléphone, ajouter un compte par saisie manuelle de la clé (ou en collant le lien si l'application le permet). **Constater** : l'application affiche « Zwadj » et l'adresse e-mail du compte (S-470).
4. Saisir le **premier code** à six chiffres que l'application affiche.
5. **Constater** : l'écran des **dix codes de secours**, montrés UNE fois, un seul bouton « Je les ai notés ». **Les imprimer ou les noter MAINTENANT** : un rechargement ou la fermeture de l'onglet avant le clic les perd (S-488) — `admin:mfa-reset` rouvrirait l'inscription (geste 7).
6. Cliquer « Je les ai notés ». **Constater** : on arrive sous `/admin`, et les codes ne sont plus à l'écran.
7. La page de connexion est en arabe (`/ar/…`) ? **Constater** que l'étape du code reste en FRANÇAIS, de gauche à droite (S-483 : le français seul est borné aux écrans `/admin`).

## Geste 4 — se reconnecter avec un code

1. Se déconnecter, puis se reconnecter (adresse, mot de passe).
2. **Constater** : l'écran du **code** (pas celui de l'inscription). **Attendre le code SUIVANT** de l'application (30 secondes au plus) : le code qui a servi à l'inscription ne sert pas deux fois (S-467). Le saisir.
3. **Constater** : on entre sous `/admin`. Ouvrir la file des salles : tout s'affiche.
4. Recharger la page : la session tient.

## Geste 5 — cinq erreurs et la pause

1. Se déconnecter, se reconnecter jusqu'à l'écran du code, saisir un code FAUX (par exemple `000000`).
2. **Constater** : le message « Code refusé. Si vous venez d'utiliser ce code, attendez le code suivant (30 secondes au plus), puis réessayez. » ; la page ne bouge pas, on peut réessayer.
3. Répéter jusqu'à **cinq** erreurs au total, puis saisir le BON code. **Constater** ce qui se passe, et le dire : **la pause de 15 minutes est voulue et aucun message ne la distingue d'un code faux** (le serveur répond le même refus, D372). Un 429 (trop de tentatives de la même adresse IP) a SON message, distinct.
4. Attendre la fin de la pause (ou passer au geste 7, qui efface la MFA) avant de continuer.

## Geste 6 — un code de secours, puis le même refusé

1. À l'écran du code, saisir **un** des dix codes de secours (tel qu'imprimé). **Constater** : on entre sous `/admin`.
2. Se déconnecter, se reconnecter, saisir **le même** code de secours. **Constater** : « Code refusé… » — un code de secours ne sert qu'une fois. Un AUTRE des dix codes passe.

## Geste 7 — la remise à zéro (un administrateur qui a tout perdu)

1. `pnpm --filter @zwadj/api run admin:mfa-reset -- --dry-run adresse@exemple.dz` : compte ce qui SERAIT effacé.
2. `pnpm --filter @zwadj/api run admin:mfa-reset -- --confirmer <nom de la base imprimé> adresse@exemple.dz` : efface le facteur, les codes, les défis ; révoque les sessions vivantes.
3. `admin:promote` sur le même compte : il est déjà ADMIN, seul un **code d'inscription neuf** est délivré. Se reconnecter : l'écran de l'**inscription** revient (geste 3).

## Geste 8 — refermer le drapeau

1. Retirer la ligne `ADMIN_MFA_ENFORCED=true` de `apps/api/.env` (ou la mettre à `false`), redémarrer `pnpm dev`.
2. **Constater** : le compte administrateur se connecte comme avant ce lot — adresse et mot de passe, **aucune demande de code**.

## Rien d'autre

⛔ **La MFA (D-7) bloque toujours tout déploiement** : MFA-5 (le code avant l'approbation irréversible d'une suppression de compte) reste à faire, et la production refuse de démarrer tant que `ADMIN_MFA_STEPUP_AVAILABLE` n'est pas passée à `true` par ce lot-là. Une session déjà ouverte avec un jeton émis drapeau fermé ouvre encore les routes sans `@Roles` jusqu'à son expiration (15 minutes) une fois le drapeau levé (limite de D374).
