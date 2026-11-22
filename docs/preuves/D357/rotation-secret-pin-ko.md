# D357 — le geste de Ko : faire TOURNER le secret du PIN (`STAFF_PIN_HMAC_SECRET`), par EFFACEMENT des PIN

⛔ **Ce document est une PROCÉDURE, pas un geste à faire aujourd'hui.** La session de D357 **ne l'a jouée sur aucune base de Ko** : le script a été joué par les tests d'intégration contre `zwadj_test` (base jetable) **seulement**. Sur ta base de développement, la session a fait **une lecture** (21/11/2026 à 18:30:02 : `SELECT count(*)` sur `pro_staff_members` et `pro_profiles`, résultat **0 membre, 0 couche activée**) : **aucun PIN n'existe chez toi, rien à effacer, aucun geste n'est nécessaire.**

## Quand s'en servir

1. **Le secret change** (il a fuité, ou tu veux le renouveler) : les PIN stockés ne se vérifient plus avec le nouveau secret, et on ne peut pas les « réémettre » — un PIN n'est rendu qu'**une fois**, le serveur n'en garde que le haché.
2. **Une base contient des PIN émis AVANT le lot D357** (le haché de l'ancien format ne lie pas le membre) : ces PIN sont **invérifiables** par le code d'aujourd'hui, mais ils restent « valables » pour la règle d'émission tant qu'ils ne sont ni expirés ni verrouillés — la connexion par mot de passe n'en émet donc **pas** de neuf, et la connexion par PIN les refuse. Le script les remet à zéro. *(Chez toi : 0 membre, sans objet.)*

## Ce que le script fait, et ne fait pas

- **Il efface** `pin_hash`, `pin_generated_at`, `pin_expires_at`, `pin_failed_count` et `pin_locked_at` de **TOUS** les membres du personnel, dans **toutes** les salles — les mêmes colonnes que la réinitialisation du mot de passe par un Manager et la désactivation d'un membre.
- **Il écrit UNE ligne** dans `audit_logs` : action `staff.pin_rotate`, acteur `SCRIPT`, le **nombre** de membres touchés — aucun nom, aucun numéro, aucun PIN, aucun haché. Elle est écrite **dans la même transaction** que l'effacement : si l'une échoue, l'autre n'a pas lieu.
- **Il ne révoque AUCUNE session et AUCUN appareil.** La base ne dit pas comment une session a été ouverte (par mot de passe ou par PIN) : il n'existe pas de notion de « session ouverte par PIN » à révoquer, et en créer une demanderait une migration. Une session déjà ouverte vit jusqu'à **10 minutes d'inactivité** ou **12 heures** ; elle n'a pas besoin du PIN. Les appareils reconnus restent reconnus.
- **`--dry-run` n'écrit rien** : il compte.
- **Sans confirmation, il refuse d'écrire.** La confirmation est **le nom de la base visée, retapé** (`--confirmer <nom>`) : le script imprime d'abord « Base visée : hôte:port/nom », et n'efface que si tu retapes ce nom. C'est le geste le plus coûteux du script — effacer le PIN de tout le personnel sur la mauvaise base — et un nom retapé l'arrête.

## Pas à pas — dans PowerShell, depuis la RACINE du dépôt (`Zwadj`)

⚠ Aucune de ces commandes n'**imprime** le secret. Ne le recopie nulle part (D200).

**1. ARRÊTE l'API** (Ctrl+C dans le terminal où elle tourne). ⚠ C'est **avant** de changer la variable : un PIN émis avec l'**ancien** secret entre l'effacement et le redémarrage serait invérifiable.

**2. Compte, sans rien écrire** :

```powershell
pnpm --filter @zwadj/api run staff:rotate-pins -- --dry-run
```

Tu lis deux lignes : `Base visée : localhost:5432/<nom> (--dry-run : aucune écriture)` — **vérifie que c'est la base que tu veux** —, puis `Le PIN de N membre(s) SERAIT effacé`, ou `Aucun membre n'a d'état de PIN` (alors il n'y a rien à faire : arrête-toi là).

**3. Change la variable** (une valeur neuve tirée par ta machine, jamais affichée ; elle **remplace** la ligne existante — l'ancienne valeur n'a plus d'usage, les PIN qu'elle protégeait vont être effacés) :

```powershell
$octets = New-Object byte[] 48
[System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($octets)
$secret = [Convert]::ToBase64String($octets)
$chemin = (Resolve-Path apps/api/.env).Path
$nouvelles = [System.IO.File]::ReadAllLines($chemin) | ForEach-Object { if ($_ -like 'STAFF_PIN_HMAC_SECRET=*') { 'STAFF_PIN_HMAC_SECRET=' + $secret } else { $_ } }
[System.IO.File]::WriteAllLines($chemin, $nouvelles, (New-Object System.Text.UTF8Encoding $false))
Remove-Variable secret, octets, nouvelles
(Select-String -Path apps/api/.env -Pattern '^STAFF_PIN_HMAC_SECRET=').Count
```

Attendu : **`1`** (une seule ligne). *(Si tu changes le secret d'un déploiement, la variable se change là où il la lit, pas dans ce fichier.)*

**4. Efface** — en retapant **le nom de la base** que le script a imprimé à l'étape 2 (l'exemple ci-dessous écrit `zwadj`, le nom de la base du conteneur `zwadj-db` ; **lis le tien à l'étape 2, ne recopie pas l'exemple**) :

```powershell
pnpm --filter @zwadj/api run staff:rotate-pins -- --confirmer zwadj
```

Attendu : `✓ Le PIN de N membre(s) a été effacé (haché, dates, compteur, verrou). Une ligne a été écrite dans le journal (acteur SCRIPT)…`. Si le nom retapé n'est pas celui de la base, ou s'il manque : `✗ Refusé : … Rien n'a été écrit.` (code de sortie 1).

**5. Relance l'API** :

```powershell
pnpm --filter @zwadj/api dev
```

**6. Vérifie** (facultatif) : relance l'étape 2 — elle doit répondre `Aucun membre n'a d'état de PIN`.

## Ce que voit le personnel ensuite

⚠ **Aucun écran du personnel n'existe encore** (c'est L36-4) : cette partie dit ce que fait l'**API**, et sera complétée avec les écrans.

- Un membre dont la session est ouverte **continue de travailler** (jusqu'à 10 minutes d'inactivité).
- Un membre qui revient sur son poste et tente son **PIN** est **refusé** (le même refus que pour un PIN faux : l'API ne dit pas pourquoi, et son PIN n'existe plus). Il se reconnecte **une fois** par **nom de compte et mot de passe** : l'API lui rend alors un **PIN neuf, une seule fois** — il doit le noter à ce moment-là. Ensuite, il se reconnecte par PIN comme avant.
- Un membre dont le PIN était **verrouillé** (trois échecs) ou **expiré** est dans le même cas : le script a remis son compteur et son verrou à zéro.

## Codes de sortie du script

`0` = effacé, rien à effacer, ou (`--dry-run`) comptage fait · `1` = refusé faute de confirmation (rien n'a été écrit) · `2` = mauvais appel, base injoignable, ou échec (rien n'a été écrit si la transaction n'a pas abouti).

## Ce qui n'est PAS mesuré (écrit pour ne pas se lire comme tenu)

- La rotation **en production** : aucun déploiement n'existe.
- La **durée** du script sur une base de production (une seule requête d'effacement et une écriture de journal).
- Aucun **humain** n'a joué cette procédure sur une base de développement avec des membres : les tests la jouent sur `zwadj_test` par un sous-processus (arguments, confirmation, codes de sortie, effacement, une ligne), pas sur la tienne.
- Les **messages** du script sont en français seul (outil d'exploitation, pas un écran du produit).
