# D372 — rang 74 — les gestes de Ko : MFA-1, le moteur et la base de la MFA ADMIN (drapeau fermé, aucune route)

⛔ **Ce que la session n'a PAS fait** : elle n'a **ni lu ni écrit** ta base de développement (`zwadj`), et **ni lu ni écrit** aucun de tes fichiers `.env`. La migration du lot n'est **pas** sur ta base. L'intégration a tout joué sur la base jetable `zwadj_test`, et l'e2e sur `zwadj_e2e`. Tout ce qui suit est ton geste ; chaque écriture sur ta base est la tienne.

## 0. EN TÊTE — sans ce geste, ton API ne démarre plus

Dans cet ordre, depuis la RACINE du dépôt, dans PowerShell :

1. **Arrête l'API** si elle tourne (Ctrl+C dans son terminal).
2. **Ajoute la clé** `MFA_ENCRYPTION_KEY` à `apps/api/.env`, **toi-même** : les trois commandes de `docs/preuves/D372/cle-mfa-ko.md` (elles n'impriment jamais la clé). **N'ajoute pas** `ADMIN_MFA_ENFORCED` (voir ce fichier : `true` est refusé aujourd'hui).
3. **Applique la migration** du lot sur ta base :

   ```powershell
   pnpm --filter @zwadj/api run prisma:migrate
   ```

   Attendu : `20261206120000_admin_mfa` appliquée. Elle **crée** cinq tables vides (`admin_mfa_factors`, `admin_mfa_enrollments`, `admin_mfa_backup_codes`, `admin_mfa_challenges`, `admin_mfa_enrollment_codes`) et **ajoute** une colonne nulle, `refresh_tokens.mfa_verified_at` ; **aucune donnée existante n'est réécrite** (mesuré sur une base non vide par `migration-non-empty.int-spec.ts`). ⚠ `migrate deploy` peut sortir en succès sans rien appliquer (AGENTS.md, « Migrations ») : vérifie qu'une table existe —

   ```powershell
   docker exec zwadj-db psql -U zwadj -d zwadj -c "SELECT count(*) FROM admin_mfa_factors;"
   ```

   Attendu : **`0`** (la table existe, vide). Une erreur « relation does not exist » = la migration n'est pas passée.
4. **Reconstruis et relance** : `pnpm build`, puis `pnpm dev` (à la racine). Attendu : l'API démarre, sans `Variables d'environnement invalides`.

## 1. L'API refuse de démarrer sans la clé (MD-4b, R-1)

Facultatif, et **réversible** : commente la ligne (mets `#` devant `MFA_ENCRYPTION_KEY=` dans `apps/api/.env`), relance `pnpm --filter @zwadj/api dev`. **Attendu** : arrêt immédiat, `Variables d'environnement invalides :` qui nomme `MFA_ENCRYPTION_KEY` — **jamais sa valeur**. Retire le `#`, relance : l'API démarre.

## 2. Drapeau fermé : la connexion d'un administrateur est IDENTIQUE à aujourd'hui (R-6)

Connecte-toi à l'application Pro avec ton compte administrateur. **Attendu** : exactement comme avant ce lot — mot de passe, puis `/admin` ; **aucun écran de code**, aucune question de MFA. MFA-1 n'ouvre aucune route et ne touche pas la connexion.

## 3. `admin:promote` délivre maintenant un code d'inscription, UNE fois (R-5, Q4 (c))

⚠ **Ce geste ÉCRIT dans ta base** (une ligne dans `admin_mfa_enrollment_codes`, une ligne de journal). Il ne sert à rien tant que MFA-3 (l'inscription) n'existe pas : **facultatif**. D'abord sans écrire :

```powershell
pnpm --filter @zwadj/api run admin:promote -- --dry-run TON_ADRESSE_ADMIN
```

**Attendu** : `Base visée : …zwadj (--dry-run : aucune écriture)` puis « déjà ADMIN », **aucun code affiché**. Puis, si tu le veux, sans `--dry-run` : le code (trois groupes de quatre caractères) est affiché **une seule fois**, « il ne sera PLUS JAMAIS affiché » ; seul son **haché** est en base. Relancer la commande délivre un code **neuf** et rend l'ancien inutilisable (un seul vivant par compte, garanti par la base).

## 4. `admin:mfa-reset --dry-run` n'écrit rien (MD-R1)

```powershell
pnpm --filter @zwadj/api run admin:mfa-reset -- --dry-run TON_ADRESSE_ADMIN
```

**Attendu** : `Base visée : …zwadj  (--dry-run : aucune écriture)`, puis — aucun administrateur n'ayant de facteur aujourd'hui — « n'a aucune ligne de MFA : rien à faire, rien n'a été écrit » (si tu as fait le § 3 sans `--dry-run`, il compte UN code d'inscription et dit ce qui SERAIT effacé, sans rien écrire). Sans `--dry-run`, le script **exige le nom de la base retapé** (`--confirmer zwadj`) ; une adresse inconnue ou un compte qui n'est pas ADMIN sont refusés sans rien écrire.

## 5. Ce que ce lot ne change PAS (écrit pour ne pas se lire comme acquis)

- **Aucun administrateur n'a de second facteur** : l'inscription est MFA-3, l'imposition à la connexion MFA-2. ⛔ **La MFA (D-7) bloque toujours tout déploiement** — et désormais mécaniquement : la production refuse de démarrer sans `ADMIN_MFA_ENFORCED=true`, que la configuration refuse tant que MFA-2 n'est pas codé.
- **LA-1 — la question posée à toi** (rapport de fin de lot) : `admin:mfa-reset` SUPPRIME le facteur ; à la réinscription, sa version renaît à 1. La consigne (R-5) dit « version incrémentée » ; MFA-1 ne peut pas le faire sans une colonne ou une table de plus (hors du cadrage, DR8).
