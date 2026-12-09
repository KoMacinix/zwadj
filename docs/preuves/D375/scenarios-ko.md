# D375 — rang 77 — les gestes de Ko (MFA-3, drapeau FERMÉ)

**Ce que Ko verra : RIEN** (consigne 1 e). MFA-3 code l'INSCRIPTION d'un administrateur à la MFA côté serveur (deux routes), mais le drapeau reste fermé et **ne peut pas** être levé hors des tests jusqu'à MFA-4 (R-1 : `validateEnv` refuse `ADMIN_MFA_ENFORCED=true`). Aucun écran ne change, **aucune des deux routes n'est atteignable par un navigateur ni par l'application Pro** : elles refusent tout, drapeau fermé, par le même 401.

## Geste 0 — avant tout (d'avant ce lot, s'ils ne sont pas faits)

1. **D369** : la migration `20261205100000_staff_session_pin_secret_rotated` appliquée sur la base de développement (`docs/preuves/D369/scenarios-ko.md`, geste 0).
2. **D372** : la clé `MFA_ENCRYPTION_KEY` dans `apps/api/.env` (procédure : `docs/preuves/D372/cle-mfa-ko.md`) ET la migration `20261206120000_admin_mfa` appliquée — sans la clé, l'API refuse de démarrer.
3. **Ce lot n'ajoute AUCUNE migration et AUCUNE variable d'environnement.** ⚠ `@zwadj/types` est lu COMPILÉ par l'API et les applications au démarrage : lancer `pnpm dev` à la racine (qui construit), pas l'API seule, après avoir tiré ce lot.

## Geste 1 — la connexion d'un administrateur est identique, drapeau fermé (et rien d'autre)

1. Démarrer l'application (`pnpm dev` à la racine).
2. Ouvrir l'application Pro, page de connexion, et se connecter avec le compte administrateur (créé par `admin:promote`).
3. **Constater** : on arrive sous `/admin` comme avant — **aucune demande de code**, aucun écran nouveau.
4. Ouvrir la file des salles, puis une salle : tout s'affiche comme avant.
5. Recharger la page : la session tient (le renouvellement est inchangé, drapeau fermé).
6. Se déconnecter.

Si une seule de ces étapes diffère d'avant ce lot : **le dire au relecteur** — c'est un écart, pas un comportement voulu.

## Rien d'autre

Aucun écran du code ni de l'inscription (MFA-4), aucun code avant l'approbation d'une suppression (MFA-5). **Inutile de relancer `admin:promote` « pour essayer l'inscription »** : le code d'inscription qu'il affiche ne sert qu'à une route que rien n'appelle encore, et il expire en 30 minutes (sur un compte DÉJÀ administrateur, relancer le script n'écrit qu'un code neuf, effaçant l'ancien, et une ligne de journal ; sur un compte qui ne l'est pas, il le PROMEUT — c'est son rôle). ⛔ La MFA **bloque toujours tout déploiement** (D-7) : la production refuse de démarrer tant que le drapeau n'est pas levé, et il ne peut pas l'être avant MFA-4.
