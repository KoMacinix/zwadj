# D372 — le geste de Ko : donner la clé de la MFA à l'API (`apps/api/.env`)

⛔ **SANS CE GESTE, L'API REFUSE DE DÉMARRER SUR TON POSTE.** Le lot D372 (rang 74, MFA-1) rend la variable `MFA_ENCRYPTION_KEY` **obligatoire partout** (R-1 de la consigne) : c'est la clé maîtresse dont l'API tire deux clés — l'une chiffre le secret TOTP de chaque administrateur (AES-256-GCM), l'autre hache ses codes de secours et son code d'inscription. **La session ne l'a pas fait pour toi** : elle n'a **ni lu ni modifié** aucun de tes fichiers `.env` (consigne, R-1 : « Tu n'écris ni ne lis aucun `.env` de Ko »), pas même pour compter si le nom y est.

Ce que tu vois si tu ne le fais pas, en lançant `pnpm --filter @zwadj/api dev` : l'API s'arrête tout de suite avec un message qui commence par **`Variables d'environnement invalides :`** et qui nomme `MFA_ENCRYPTION_KEY`. Ce n'est pas une panne : c'est le refus voulu. Le message ne répète jamais la valeur reçue.

## La forme exigée

Le **base64 canonique de 32 octets exactement** (44 caractères, finissant par `=`). 31 ou 33 octets, ou un base64 « à peu près », sont refusés. La commande ci-dessous produit exactement cette forme.

## Trois commandes, dans PowerShell, depuis la RACINE du dépôt (`Zwadj`)

⚠ Aucune de ces commandes n'**imprime** la clé. Ne la recopie nulle part : ni dans le dépôt, ni dans un message, ni dans un fichier d'exemple (D200). `apps/api/.env` est ignoré par `git`.

**1. Voir si la variable existe déjà** (n'imprime qu'un NOMBRE : 0 = absente, 1 = présente) :

```powershell
(Select-String -Path apps/api/.env -Pattern '^MFA_ENCRYPTION_KEY=').Count
```

Si le nombre est **1**, **ne fais pas l'étape 2** (une clé déjà posée ne se remplace pas : voir « À savoir »). S'il est **0**, continue.

**2. Ajouter la variable, avec 32 octets tirés au hasard par ta machine** (jamais affichés) :

```powershell
$octets = New-Object byte[] 32
[System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($octets)
$cle = [Convert]::ToBase64String($octets)
$chemin = (Resolve-Path apps/api/.env).Path
[System.IO.File]::AppendAllText($chemin, [Environment]::NewLine + "MFA_ENCRYPTION_KEY=" + $cle + [Environment]::NewLine, (New-Object System.Text.UTF8Encoding $false))
Remove-Variable cle, octets
```

**3. Vérifier — deux nombres seulement** :

```powershell
(Select-String -Path apps/api/.env -Pattern '^MFA_ENCRYPTION_KEY=').Count
((Select-String -Path apps/api/.env -Pattern '^MFA_ENCRYPTION_KEY=').Line.Length - 'MFA_ENCRYPTION_KEY='.Length)
```

Attendu : **`1`**, puis **`44`**.

## Le drapeau `ADMIN_MFA_ENFORCED` : NE PAS l'ajouter

Laisse-le **absent** (ou vide). Aujourd'hui, `ADMIN_MFA_ENFORCED=true` est **refusé au démarrage** : l'imposition de la MFA n'est pas encore codée (MFA-2), et un drapeau qui dirait « imposée » d'une MFA qui ne l'est pas serait un mensonge (LA-3). En **production**, le démarrage EXIGE `true` — donc **la production ne peut pas démarrer** tant que MFA-2 n'est pas livré : « la MFA bloque tout déploiement » (D-7) est désormais mécanique.

## À savoir

- **Changer cette clé rend illisibles tous les secrets MFA déjà enregistrés** et invalide les codes de secours et d'inscription. Aucune rotation n'est codée en MFA-1 ; aujourd'hui aucun administrateur n'a de facteur (l'inscription est MFA-3), donc la changer ne casse rien — **ce ne sera plus vrai après MFA-3**. Le recours, pour un compte dont le secret est devenu illisible : `admin:mfa-reset` (voir `scenarios-ko.md`).
- Les tests (`pnpm test:int`, `pnpm test:e2e`) n'ont **pas** besoin de cette variable dans ton `.env` : ils posent leur propre valeur d'essai.
- En **production**, la variable est exigée **explicitement**, au même titre que les autres de `PROD_REQUIRED_EXPLICIT`.
