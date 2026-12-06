# D371 — rang 73 — CADRAGE de la MFA des comptes ADMIN (D-7)

SHA de départ `f37204b`. Les mesures citées (« M01 » à « M72 ») sont celles de `docs/preuves/D371/mesures-cadrage.sh`, dont la sortie brute est `mesures-cadrage.txt` ; les constats de la lecture du cadrage par la session (« LA-1 » à « LA-16 ») sont ceux de `lecture-adverse/lecture-adverse.md`. Les décisions de la session portent des numéros **S-414 et suivants** (la suite de S-413, D370) : elles sont **à ratifier**, aucune n'est une parole de Ko. Les questions à Ko sont numérotées **Q1 à Q5** (§ 8). **Aucun code, aucune migration, aucun contrat écrit, aucun harnais** : lot DOCUMENTAIRE (il ne compte pas, D283, D292). **Aucune lecture de la base de développement de Ko, aucun `.env` lu.**

---

## RÉSUMÉ POUR KO (une page, en langage simple)

**De quoi il s'agit.** Aujourd'hui, un administrateur Zwadj entre avec son e-mail et son mot de passe, rien d'autre. Qui vole ce mot de passe peut **publier ou rejeter une salle, et approuver la suppression d'un compte — ce dernier geste ne se défait pas**. La MFA ajoute une seconde preuve : en plus du mot de passe, **un code à six chiffres que seul le téléphone de l'administrateur peut produire**. Vous avez écrit (D-7) qu'elle est repoussée, pas annulée, et qu'**elle bloque tout déploiement**. Ce document dit comment la faire, ce qu'elle coûte, et ce qu'il faut que vous décidiez.

**Ce que j'ai trouvé en regardant le code (rien n'est supposé).**
1. **Il n'existe rien** : ni bibliothèque, ni table, ni ligne de code de MFA (M43, M44 : 0 sur 10 fichiers de dépendances et 807 fichiers de code).
2. **Un code reçu par e-mail ne marche pas aujourd'hui** : Zwadj n'envoie aucun vrai e-mail — l'« envoi » écrit le message dans la console de l'API (M40) et la configuration du domaine d'envoi est une entrée de backlog ouverte (M42). Et même une fois réel : celui qui détient la boîte e-mail peut déjà réinitialiser le mot de passe par e-mail ; un code par e-mail ne ferait alors que **doubler la même preuve**.
3. **Un trou que personne n'avait relevé** (constaté **à la lecture du code, non rejoué**) : quand un compte est promu administrateur, **son ancien jeton de session, renouvelé, lui donnerait le rôle administrateur sans second facteur** (le renouvellement lit le rôle frais dans la base, M04). La MFA doit donc être attachée **aussi au renouvellement de session**, pas seulement à la connexion.
4. **« À chaque connexion » veut dire, en pratique, « une fois par navigateur et par mois »** : la session dure 30 jours et se renouvelle à chaque usage (M07). Un administrateur qui se sert de son navigateur chaque jour ne retaperait pas son code pendant des mois.
5. **Le code à six chiffres a un point faible, calculé** : si quelqu'un connaît déjà le mot de passe et qu'on se contente d'une pause de 15 minutes après cinq erreurs, il **finit par deviner en un an dans 41 % des cas** (calcul, `mesures-cadrage.txt`, fin). Avec un **verrou dur** après dix erreurs (levé par vous), c'est **0,003 % par déverrouillage** (dix essais de plus à chaque fois que vous débloquez). Le prix : celui qui connaît le mot de passe peut aussi **enfermer** l'administrateur dehors — vous le débloquez.

**Ce que je recommande** (détail et raisons : § 8). **Le facteur** : une application d'authentification sur le téléphone (Google Authenticator, Aegis, Microsoft Authenticator… : un standard public, **sans nouvelle dépendance à installer** — je l'ai calculé avec Node seul et il retrouve les valeurs de référence publiées, M72). **Quand** : à la connexion, **et en plus** un code frais juste avant d'approuver une suppression de compte. **Si le téléphone est perdu** : dix codes de secours imprimés à l'inscription **et** un script versionné de votre côté (pas du SQL à la main). **L'inscription** : obligatoire au premier accès, protégée par un **code d'inscription à usage unique que le script de promotion vous affiche** — sinon, entre la promotion et l'inscription, celui qui connaît le mot de passe pourrait s'inscrire **le premier**. **Le périmètre** : administrateurs seulement.

**Ce que cela représente.** Quatre lots obligatoires (le moteur et la base, la connexion à deux temps, l'inscription, les écrans), plus un cinquième pour le code avant l'approbation : **environ 2,4 à 3,3 fois la taille d'ADM-2** (estimation, pas une mesure). Chaque lot reste livrable seul ; **un drapeau** garde tout éteint tant que tout n'est pas là, et **la production refusera de démarrer sans lui** — c'est ce qui fait tenir « bloque tout déploiement » par la machine, pas par la mémoire.

**Ce dont vous aurez besoin.** Un téléphone avec une application d'authentification ; une imprimante (ou du papier) pour les codes de secours ; une nouvelle variable secrète dans votre `.env` (une clé, comme celle du PIN). **Ce que vous devez faire maintenant : répondre à Q1 à Q5 (§ 8).** Aucun écran à regarder.

**Votre réponse du rang précédent** (la fenêtre « rétrogradé pendant une action ») : je n'ai trouvé **aucune raison de la fermer** — l'approbation d'une suppression est une seule transaction courte (lue, non chronométrée, § 1.9).

---

## 0. VERDICT

**La MFA des administrateurs se livre en quatre lots obligatoires et un cinquième recommandé, tous côté serveur d'abord, derrière un drapeau fermé, et elle ne peut pas se réduire à « un code à la connexion » : trois défauts de dessin se voient dans le code actuel.**

1. **Le renouvellement de session contourne tout second facteur posé seulement à la connexion** (M02, M04, § 1.2) : `refresh()` et son chemin de grâce signent le rôle lu dans la ligne fraîche de l'utilisateur. Un compte promu administrateur, ou un jeton de rafraîchissement d'avant, obtient un jeton ADMIN sans code. **La preuve du second facteur doit voyager avec la session** (une colonne sur la ligne de rafraîchissement, une marque dans le jeton d'accès) et être **exigée à chaque émission** (§ 2).
2. **La relecture D370 doit rester UNE lecture** (M20) : le garde lit déjà le rôle et le statut ; il devra aussi comparer la **version du facteur** (pour qu'une remise à zéro par vous coupe les jetons déjà émis à l'instant, comme D370 coupe un rétrogradé). Cela doit rester **une** requête SQL, pas deux (LA-4).
3. **Aucun second facteur n'est utilisable avant l'inscription** : celui qui a le mot de passe d'un administrateur **non encore inscrit** s'inscrirait en premier et le posséderait. L'inscription doit exiger quelque chose que le mot de passe ne donne pas (§ 2.4, Q4).

**Rien de ce qu'il faut n'existe** (M43, M44) ; **rien ne coûte une dépendance** si le facteur est un TOTP (M71, M72). L'e-mail réel n'existe pas (M40, M41, M42) : le facteur par e-mail **ne peut pas précéder le lot de l'e-mail réel**.

⇒ Rien n'est codé. Le rang 73 se **clôt** par ce cadrage ; le rang 74 attend les réponses de Ko (§ 8).

---

## 1. ÉTAT DES LIEUX, MESURÉ (consigne, R-1)

### 1.1 La connexion d'un compte, pas à pas (comme elle est)

1. **Page** : `LoginPage` du Pro (`/auth/connexion`), **la même pour un PRO et un ADMIN** ; après succès, la destination suit le rôle (`/admin` pour un ADMIN, M30). Le Pro n'envoie pas « se souvenir de moi » : le serveur applique le défaut `true` (`loginSchema`).
2. **Requête** : `POST /api/v1/auth/login { email, password, rememberMe }`, limitée à **10 par 15 minutes et par adresse IP** (M08) ; **aucun verrouillage par compte** (M09 : « le lockout PAR COMPTE reste consciemment différé »).
3. **Contrôles, dans cet ordre** (D5) : compte inconnu ou sans mot de passe → coût argon2 factice puis 401 `INVALID_CREDENTIALS` ; mauvais mot de passe → même 401 ; compte non `ACTIVE` → même 401 ; **PRO ou ADMIN dont l'e-mail n'est pas vérifié → 403** (M11, D1) ; puis `issueSession`.
4. **`issueSession`** (M02, M03) : un jeton d'accès signé **HS256** à charge utile **`{ sub, role }`** et rien d'autre (M05, D4), durée **15 minutes** par défaut ; un jeton de rafraîchissement opaque (256 bits d'aléa, **seul son SHA-256 est en base**), durée **30 jours** par défaut, ligne `refresh_tokens` (M06 : `id, user_id, token_hash, expires_at, revoked_at, rotated_at, persistent, created_at`). La réponse porte le jeton d'accès **dans le corps** ; le jeton de rafraîchissement ne sort **que** dans un cookie `zwadj_rt`, `HttpOnly`, `SameSite=Lax`, chemin `/api/v1/auth` (M12), persistant ou « de session » selon `persistent`.
5. **Renouvellement** : `POST /auth/refresh` (30 par 15 min par IP) lit le cookie, **fait tourner** la ligne (consomme l'ancienne, crée la neuve, atomiquement, 30 jours **glissants**), relit l'utilisateur **frais** et **signe le rôle de cette ligne** (M04, lignes 580 et 621). Un jeton consommé qui resert hors de la fenêtre de grâce de 30 s révoque **toutes** les sessions du compte (D10). Le **chemin de grâce** (`graceResult`) signe lui aussi un jeton d'accès sans rotation.
6. **Google** : refuse tout compte non CLIENT (`GOOGLE_ACCOUNT_NOT_CLIENT`, M10) : **un administrateur ne se connecte jamais par Google**. ⚠ Un compte CLIENT lié à Google, **puis promu**, perd cette voie (le refus est lu à chaque tentative).
7. **Réinitialisation du mot de passe** : un lien envoyé **par e-mail** (30 min) change le mot de passe et révoque toutes les sessions ; **elle ne connecte pas** (D17). L'adresse e-mail est donc **déjà** un moyen de reprendre le compte.
8. **Garde de rôle** (D370) : sur toute route dont `@Roles` contient ADMIN, **une** lecture du compte (rôle, statut ; `findUnique` par clé primaire, deux colonnes, M20), verdict pur, un seul refus.

### 1.2 Où un second facteur s'insérerait — et ce qui le contournerait

| point | fichier (M) | ce qu'il fait aujourd'hui | ce qu'il devrait faire |
|---|---|---|---|
| **A. le login** | `auth.service.ts` entre le contrôle D1 et `issueSession` (M03, ligne 289) | émet une session | pour un ADMIN : **ne jamais émettre de session**, rendre un **défi** (§ 2.1) |
| **B. `issueSession`** | M02, ligne 297 | signe `{ sub, role }` | signer aussi la **version du facteur** si la preuve a été faite |
| **C. `refresh()`** | M04, ligne 580 | signe le rôle de la ligne fraîche | **refuser** un ADMIN dont la ligne de rafraîchissement ne porte pas la preuve |
| **D. `graceResult`** | M04, ligne 621 | idem, sans rotation | **même refus** que C |
| **E. `RolesGuard`** | M20 | rôle et statut | + la version du facteur (une seule requête) |
| **F. le script du premier admin** | M23 | `UPDATE users SET role = ADMIN` sur un **CLIENT** vérifié et actif ; aucun mot de passe manipulé | + délivrer un **code d'inscription** (§ 2.4) |
| **G. Google** | M10 | refuse les non-CLIENT | **inchangé** ; une garde le mesure (MD-6) |

⛔ **C et D sont le trou** : ce sont deux des trois endroits qui signent un jeton d'accès (M02 : 3 sites). Le seul qui ne soit pas atteignable sans mot de passe est A.

### 1.3 Ce que le jeton porte

`{ sub, role }` (M05). **Aucune marque de preuve.** Le jeton est opaque pour les fronts. Ajouter une claim ne casse pas les anciens jetons (les 15 minutes d'avant : sans la marque, ils seraient refusés sur les routes ADMIN une fois le drapeau levé : c'est le comportement voulu).

### 1.4 Ce que `first-admin.ts` crée

**Rien** : il **promeut** un compte `CLIENT` existant, `ACTIVE`, à e-mail vérifié (`UPDATE … SET role = ADMIN … WHERE role = CLIENT AND status = ACTIVE AND email_verified_at IS NOT NULL`, compte = 1 exigé, M23), et écrit une ligne de journal `user.promote_admin` (M24). Aucun mot de passe, aucun secret. ⚠ Un administrateur est donc **toujours** un compte qui s'est inscrit lui-même comme client : **sa session d'avant la promotion existe encore** (§ 1.2, C).

### 1.5 Les routes ADMIN

**Huit** (M21 : trois dans `account-admin.controller.ts`, cinq dans `venues-admin.controller.ts`), toutes sous `@Roles(ADMIN)` au niveau classe. **Une seule est irréversible** : `POST /admin/deletion-requests/:id/approve` (anonymise le compte, archive ses salles, révoque toutes les sessions). Une est de l'argent mais **n'est appelée par aucun écran** (`PATCH …/commission-rate`, D320).

### 1.6 L'envoi d'e-mails — mesuré, pas cru

Le port `EMAIL_SENDER` n'a **qu'une** liaison (M40) : `DevLoggerEmailSender`, qui **écrit le message dans la console de l'API** et ne l'envoie pas. **Aucune** dépendance d'envoi dans les 10 `package.json` suivis (M41 : 0 ; calibration `google-auth-library` : 1). L'entrée de backlog « configurer SPF / DKIM / DMARC » est **ouverte, deux fois** (M42). **Le backlog disait vrai.** ⇒ Un code envoyé par e-mail est **inutilisable aujourd'hui**, et dépendrait du lot « e-mail réel » (une dépendance, un domaine, une configuration DNS que le code ne peut pas faire).

### 1.7 Les dépendances

Aucune bibliothèque de MFA (M43 : 0 sur 10 ; M44 : 0 sur 807 fichiers ; calibrations 1 et 14). `node:crypto` expose `HMAC-SHA1`, `AES-256-GCM`, `randomInt`, `timingSafeEqual` (M71). **Un TOTP sans dépendance reproduit les six vecteurs publiés de la RFC 6238 et l'encodage Base32 de la RFC 4648** (M72 : 6 sur 6 positifs, 12 sur 12 négatifs). **Bibliothèques nommées, non installées** (M70, registre npm, lu le 06/12/2026) :

| paquet | version | licence | dernière publication | taille décompressée | dépendances directes |
|---|---|---|---|---|---|
| `otpauth` | 9.6.0 | MIT | 02/11/2026 | 1 021 255 o | 1 (`@noble/hashes`) |
| `otplib` | 13.6.0 | MIT | 31/10/2026 | 561 365 o | 6 paquets `@otplib/*` |
| `@simplewebauthn/server` | 14.1.0 | MIT | 06/11/2026 | 869 933 o | 10 (`@peculiar/*`, …) |
| `qrcode` | 1.5.4 | MIT | 13/11/2025 | 135 364 o | 3 (`pngjs`, `yargs` 15, `dijkstrajs`) |

### 1.8 Ce que le changement coûte aux tests

**Borne haute, pas un compte exact** (M50, M50b) : 28 fichiers d'intégration et d'e2e **nomment ADMIN et se connectent par l'API** (dont 5 specs e2e) ; **tous** n'agissent pas en tant qu'administrateur (certains testent un refus). L'e2e (`harness.ts`) **fabrique un administrateur par `UPDATE users SET role = 'ADMIN'`** puis se connecte par `POST /auth/login` pour **publier ses salles** (M52) : toute spec qui publie une salle passerait par la connexion à deux temps **si le drapeau était levé**. ⇒ **Le drapeau fermé par défaut est ce qui garde ces 28 fichiers verts** ; seuls les tests des lots MFA le lèvent (§ 2.6). ⚠ **La protection contre le rejeu rend deux connexions du MÊME compte dans la même fenêtre de 30 s impossibles** : chaque test d'administrateur crée **son** compte (MD-18).

### 1.9 La fenêtre « rétrogradé pendant une action » (réponse de Ko, 1 c)

L'approbation d'une suppression est **une seule transaction** (`account-deletion.service.ts`, lue : décision par check-and-set, archivage des salles — un `updateMany` et un `createMany` —, anonymisation, révocation des sessions, invalidation des liens) ; l'e-mail part **après** le commit. **Aucune étape longue, aucun appel réseau dans la transaction** : lu, **non chronométré** (ni l'API ni la base n'ont été lancées). **Aucune raison mesurée de fermer la fenêtre.** Ce que le code ferme déjà : l'**exécutant** légitime n'est pas celui que la MFA protège — c'est l'**autre** (S-428).

---

## 2. LE DESSIN PROPOSÉ (recommandations de § 8 supposées adoptées ; ce qui change si Ko répond autrement est dit à chaque question)

### 2.1 La connexion à deux temps

⛔ **Un ADMIN ne reçoit jamais une session du seul mot de passe** (S-415) : ni jeton d'accès, ni cookie de rafraîchissement, pas même restreint. Un jeton « à portée réduite » aurait fait de chaque route sans `@Roles` une route ouverte à qui n'a que le mot de passe : **lu** dans `account.controller.ts`, les sept routes de `/me` (profil, changement d'e-mail, changement de mot de passe, demande de suppression…) n'en portent aucune, et `rbac-all-routes.int-spec.ts` ne les tient que par une liste blanche.

1. `POST /auth/login` : mêmes contrôles qu'aujourd'hui (§ 1.1, 3) ; **pour un ADMIN, drapeau levé** : au lieu de `issueSession`, **un défi** — ligne `admin_mfa_challenges`, jeton opaque de 256 bits dont **seul le haché est stocké**, **5 minutes**, **usage unique**, lié au compte, à une finalité (`VERIFY` si le compte a un facteur, `ENROLL` sinon) et au « se souvenir de moi ». La réponse est `{ mfaRequired: true, purpose, challengeToken }` : **le contrat du login devient une union** (§ 5).
2. `POST /auth/mfa/verify { challengeToken, code }` : `code` est un TOTP à six chiffres **ou** un code de secours. **La tentative se réserve avant d'être vérifiée** (une instruction atomique, patron de D341 et D356), le temps est **celui de la base**, le défi est consommé par **check-and-set** à la réussite, et **la session s'émet** (`issueSession`, avec la preuve).
3. Une erreur de code rend **toujours le même 401** (`MFA_INVALID`), que le défi soit inconnu, expiré, consommé, ou le code faux : aucune cause ne fuit (patron R-3 de D341). Un compte inconnu ou un non-ADMIN **ne voit jamais** de défi.

### 2.2 La preuve voyage avec la session

- **Ligne de rafraîchissement** : une colonne `mfa_verified_at` (nulle pour tout non-ADMIN), **copiée à chaque rotation** comme `persistent` (D27).
- **Jeton d'accès** : une claim `mfa` = la **version du facteur** à l'émission.
- **`refresh()` et `graceResult`** : pour un ADMIN, drapeau levé, **une ligne sans `mfa_verified_at` est refusée** (401, le même `UNAUTHENTICATED`) : le compte promu, ou l'administrateur d'avant le lot, **se reconnecte**. Aucun cookie ne se pose.
- **`RolesGuard`** (D370) : en plus de ce qu'il lit, **compare la claim à la version actuelle du facteur** : absente, ou différente (remise à zéro, nouvelle inscription), ⇒ le **même 403 `FORBIDDEN`**. **Une seule requête SQL** (une jointure dans l'adaptateur existant ; **l'objet imbriqué de Prisma n'est pas utilisé** : il peut émettre deux requêtes, **inférence non vérifiée**, LA-4).

### 2.3 Quand le code est demandé

À la **connexion** (§ 2.1) — et **pas au renouvellement** (la preuve est héritée de la ligne). **En plus**, avant l'approbation irréversible (**Q2 (c), lot MFA-5**) : le corps de `POST /admin/deletion-requests/:id/approve` gagne un `mfaCode` qui passe par **le même vérificateur et la même protection contre le rejeu**. ⚠ **Conséquence à connaître** : le code qui vient d'ouvrir la session **ne sert pas deux fois** — l'écran dira « attendez le prochain code » (au plus 30 s).

### 2.4 L'inscription

- **Qui** : tout ADMIN sans facteur, **à sa première connexion** drapeau levé ; le défi est de finalité `ENROLL`.
- **Preuve exigée** : **un code d'inscription à usage unique** — `admin:promote` le **génère** et l'**affiche une seule fois** dans le terminal de Ko ; seul son **haché** est stocké, **durée de vie courte** (30 minutes proposées), **un seul vivant par compte** (index unique partiel). Sans lui, **le mot de passe seul n'ouvre pas l'inscription** (MD-9).
- **Déroulé** : (1) `POST /auth/mfa/enroll/start { challengeToken, enrollmentCode }` → le serveur tire un secret de **20 octets**, le **chiffre** (AES-256-GCM) et le garde **non confirmé**, puis le rend **une fois** (Base32 en groupes de quatre, et un lien `otpauth://`) ; (2) `POST /auth/mfa/enroll/confirm { challengeToken, code }` → **le premier code valide** confirme : sous le verrou du compte, **le rôle et le statut sont relus** (MD-7), la ligne du facteur naît, **dix codes de secours** sont tirés et rendus **une fois**, le code d'inscription est consommé, et la session s'ouvre.
- **Qui était déjà administrateur** : sans facteur. **Il ne peut plus entrer** (drapeau levé) tant que `admin:promote` ne lui a pas délivré un code d'inscription (le script accepte un compte déjà ADMIN pour cela). **À ma connaissance, aucun déploiement n'a eu lieu** (D-7 : la MFA les bloque tous), donc la production n'a pas d'administrateur — **non mesuré** (aucune base lue).

### 2.5 La perte du facteur

**Codes de secours** (dix, **à usage unique**, `HMAC-SHA-256` d'une clé dérivée, jamais en clair) — **et** un **script versionné `admin:mfa-reset`** sur le patron de `staff:rotate-pins` (`--dry-run`, **retaper le nom de la base**, une ligne d'audit d'acteur `SCRIPT`, M23) : il **supprime le facteur**, **incrémente la version** (donc coupe les jetons déjà émis, § 2.2) et **révoque les jetons de rafraîchissement** du compte ; l'administrateur repasse par l'inscription (§ 2.4), avec un nouveau code. **Pas de SQL à la main** : D358 avait relevé que le recours du Manager seul n'a **aucune procédure écrite** (0 fichier).

### 2.6 Le drapeau, et ce qu'il fait tenir

`ADMIN_MFA_ENFORCED` (chaîne, **défaut `false`**, transformation `v === "true"` comme `AUTH_COOKIE_SECURE` — jamais `Boolean("false")` ; `env.ts`, lu). ⛔ **En production : exigé explicitement ET refusé s'il n'est pas `true`** (le schéma refuse de démarrer) : c'est la **traduction mécanique** de « elle BLOQUE tout déploiement » (D-7). Drapeau fermé : **rien ne change**, ni le login, ni le garde, ni les 28 fichiers de tests. Les tests des lots MFA démarrent l'application avec le drapeau levé.

### 2.7 Ce que le dessin ne fait PAS

Pas de « faire confiance à cet appareil » (**Q2 (b) écartée**, § 8) ; pas de désactivation par l'utilisateur lui-même (seul le script) ; pas de rotation de la clé de chiffrement (la version de clé est **écrite**, la ré-encryption est un lot à part) ; pas de clé d'accès (**Q1 (c)**, lot MFA-6 conditionnel) ; pas de QR code en v1 (S-422).

---

## 3. LA MIGRATION — DÉCRITE, PAS ÉCRITE (consigne R-3 ; DR8 : Ko l'autorise en adoptant le lot qui la porte)

Écrite **à la main** (D186 ; `migrate dev` interdit), testée sur base **non vide** (D123). **Aucun `@@index` nu pour un index partiel.**

| objet | colonnes et garanties |
|---|---|
| `admin_mfa_factors` (une ligne = un facteur **confirmé**) | `user_id` PK, FK `users` `ON DELETE CASCADE` ; `secret_ciphertext bytea NOT NULL` ; `secret_nonce bytea NOT NULL` avec `CHECK (octet_length(secret_nonce) = 12)` ; `key_version smallint NOT NULL` ; **`version integer NOT NULL DEFAULT 1`** (la claim du jeton, § 2.2) ; `enrolled_at timestamptz NOT NULL DEFAULT now()` ; `last_used_step bigint NULL` (le rejeu) ; `failed_count smallint NOT NULL DEFAULT 0` avec `CHECK` de borne ; `paused_until` et `locked_at timestamptz NULL` ; `CHECK` de cohérence (un verrou dur n'a pas de pause en cours) |
| `admin_mfa_enrollments` (secret **non confirmé**) | `user_id` PK ; mêmes colonnes chiffrées ; `expires_at` ; supprimée à la confirmation |
| `admin_mfa_backup_codes` | `id uuidv7` ; `user_id` FK cascade ; `code_hash text NOT NULL` ; `used_at timestamptz NULL` ; `UNIQUE (user_id, code_hash)` |
| `admin_mfa_challenges` | `id` ; `user_id` FK cascade ; `token_hash text UNIQUE` ; `purpose` (énumération `VERIFY`, `ENROLL`) ; `persistent boolean` ; `expires_at` ; `consumed_at` ; `attempts smallint` avec `CHECK` de borne |
| `admin_mfa_enrollment_codes` | `user_id` FK cascade ; `code_hash` ; `expires_at` ; `consumed_at` ; **unique PARTIEL** « un seul vivant par compte » (`WHERE consumed_at IS NULL`) |
| `refresh_tokens` | + `mfa_verified_at timestamptz NULL` (aucune donnée réécrite ; **les lignes d'administrateurs d'avant restent nulles et seront refusées** — c'est le comportement voulu, à mesurer sur base non vide) |
| `audit_logs` | **aucune colonne** : lignes `mfa.enroll`, `mfa.verify_failed`, `mfa.lock`, `mfa.backup_used`, `mfa.reset`, `mfa.stepup` écrites **dans la transaction de l'acte**, sans secret, sans code, sans haché |

⇒ `ALTER TYPE … ADD VALUE` n'est **pas** nécessaire (les énumérations sont neuves). Seule contrainte à relire : **les objets créés en SQL que `prisma migrate diff` propose de supprimer** (index partiel, `CHECK`) — la liste de `AGENTS.md` (« Migrations ») est à **compléter au lot qui les écrit**.

**Variable d'environnement** : `MFA_ENCRYPTION_KEY` — **une clé maîtresse** de 32 octets en base64, **de laquelle sont dérivées** (HKDF) la clé de chiffrement des secrets et celle des hachés de codes de secours et d'inscription (S-419) ; le schéma refuse de démarrer sans elle **partout**, elle est dans `PROD_REQUIRED_EXPLICIT` (M45, patron `STAFF_PIN_HMAC_SECRET`), `.env.example` n'en porte que le **nom** (D200), **lue à UN seul endroit**. Chiffrement : **AES-256-GCM**, nonce aléatoire de 12 octets, **donnée authentifiée = l'identifiant du compte et la version de clé** (un secret ne se **transplante** pas d'un compte à un autre : patron de D357, R-1). Procédure de génération pour Ko : pièce du lot MFA-1, sur le patron de `docs/preuves/D356/secret-pin-ko.md`.

---

## 4. MODES DE DÉFAILLANCE DU FUTUR CODE (consigne R-4) — « un mode qui n'y est pas ne se code pas » (D126)

Pour chacun : ce que le dessin fait, et le test qui le **prouvera** (il s'écrit **rouge d'abord**, puis sa garde est **neutralisée** dans le harnais du lot, lecture R1 : `AssertionError`).

| id | scénario | ce que le dessin fait | le test qui le prouvera |
|---|---|---|---|
| **MD-1** | **rejeu** d'un code dans la même fenêtre de 30 s | `last_used_step` ne peut qu'augmenter : `UPDATE … WHERE last_used_step IS NULL OR last_used_step < $pas`, **compte = 1 exigé** (D305) | unitaire : le verdict pur refuse un pas ≤ au dernier ; **intégration : le MÊME code envoyé 2 fois, puis 20 fois en parallèle sur le vrai Postgres ⇒ exactement 1 session** ; cible : retirer la condition |
| **MD-2** | **horloge du serveur décalée** | fenêtre **±1 pas** ; l'instant est un **paramètre** du module pur ; le temps vient **de la base** (D341) ; **aucun `Date.now()` dans le module** | unitaire : le code du pas **précédent** et du pas **suivant** acceptés, celui d'il y a **deux pas** (ou dans deux pas) **refusé** — les tests se placent sur des **bornes de pas**, jamais sur un nombre de secondes, la tolérance réelle variant de 0 à 60 s selon la position dans le pas ; garde de SOURCE : aucune lecture d'horloge du processus ; intégration : un code calculé sur l'instant de la base **+ 90 s** est refusé ; ⚠ **le décalage réel de l'hôte ne se simule pas** : diagnostic écrit pour Ko (comparer `SELECT now()` à l'heure du téléphone) |
| **MD-3** | **force brute** sur six chiffres | tentative **réservée avant d'être vérifiée**, **par compte**, atomique ; pause de 15 min après 5 échecs ; **verrou dur** après 10 échecs consécutifs (S-417) levé par `admin:mfa-reset` ; + budget par défi (5) ; + limite par IP sur le MÊME levier de test (D128) | **intégration : 20 vérifications parallèles d'un faux code ⇒ exactement 5 comptées** (entrelacement forcé par `row-lock.ts`, pas un décalage de millisecondes) ; chiffres du calcul (`mesures-cadrage.txt` : 40,88 % par an sans verrou dur, 0,003 % par déverrouillage avec) |
| **MD-4** | **secret volé dans une sauvegarde** de la base | AES-256-GCM, **clé hors base**, donnée authentifiée = compte + version ; **jamais** de secret en clair | unitaire : mauvaise clé ⇒ échec d'authentification ; **secret transplanté sur un autre compte ⇒ échec** ; intégration : `SELECT *` des tables ne contient **ni** le secret Base32 **ni** les octets en clair ; garde de SOURCE : un seul fichier appelle `createCipheriv`, un seul lit la clé |
| **MD-5** | **code de secours réutilisé** | `UPDATE … SET used_at = now() WHERE code_hash = … AND used_at IS NULL`, **compte = 1** ; haché lié au compte | intégration : le même code deux fois ⇒ la seconde refusée ; **20 en parallèle ⇒ 1 seul succès** ; une remise à zéro (`admin:mfa-reset`) **invalide** les anciens (aucune route de régénération en v1, S-420) |
| **MD-6** | **jeton de rafraîchissement qui contourne** le second facteur | `mfa_verified_at` exigé à `refresh()` **et** à `graceResult` pour un ADMIN ; copié à la rotation ; Google refuse les non-CLIENT | intégration, **quatre bras** : (a) un CLIENT connecté, **promu**, renouvelle ⇒ refusé ; (b) un ADMIN **inscrit** renouvelle ⇒ accepté, la marque est copiée ; (c) le renouvellement **gracié** d'un ADMIN sans marque ⇒ refusé ; (d) un ADMIN lié à Google ⇒ `GOOGLE_ACCOUNT_NOT_CLIENT` ; cible : chaque garde ; **le cas (a) se prouvera rouge contre le code d'aujourd'hui** (c'est le défaut § 1.2 C — **lu, pas encore joué**) |
| **MD-7** | **admin rétrogradé pendant l'inscription** | la confirmation **relit rôle et statut sous le verrou du compte**, dans la transaction qui crée le facteur ; sinon **rien n'est écrit** | intégration : rétrogradation (ou suspension) **entre `start` et `confirm`**, entrelacement forcé ⇒ aucun facteur, le même refus neutre ; cible : retirer la relecture |
| **MD-8** | **la route d'approbation irréversible** | lot MFA-5 : `mfaCode` exigé, **même vérificateur**, rejeu refusé ; la ligne d'audit ne porte **aucun** code ; **session volée sans téléphone ⇒ refusée** | intégration : sans code ⇒ refus, **aucune** anonymisation ; code rejoué ⇒ refus ; code valide ⇒ approbation **et** une ligne `mfa.stepup` ; cible : retirer l'exigence ⇒ la garde rougit |
| **MD-9** | **course d'inscription** : qui s'inscrit le premier | le défi `ENROLL` exige le **code d'inscription** ; usage unique, bref, **compté par compte** | intégration : mot de passe seul ⇒ `start` refusé ; mauvais code d'inscription ⇒ refusé et compté ; code expiré ou consommé ⇒ refusé ; **deux `start` simultanés avec le bon code ⇒ un seul secret** |
| **MD-10** | **défi** rejoué, volé, expiré, d'un autre compte | haché, 256 bits, **usage unique par check-and-set**, 5 min **à l'heure de la base**, lié au compte et à la finalité | intégration : défi consommé ⇒ refusé ; expiré ⇒ refusé ; défi `ENROLL` présenté à `verify` ⇒ refusé ; défi du compte A avec le code du compte B ⇒ refusé |
| **MD-11** | **oracle** d'énumération ou de minutage | même 401 pour défi inconnu, expiré, code faux ; le calcul se **paie** dans tous les cas (comptable par un espion, patron D356) | unitaire : même nombre d'appels de calcul sur chaque issue ; intégration : corps identiques **à l'octet** |
| **MD-12** | **double vérification** simultanée du même défi | consommation du défi par check-and-set, **compte = 1** | intégration : 20 `verify` parallèles du même couple ⇒ **1 seule ligne `refresh_tokens`** créée |
| **MD-13** | **remise à zéro** par le script alors que des jetons vivent | `version` incrémentée, jetons de rafraîchissement révoqués ; le garde compare la claim | intégration : jeton d'accès valable avant la remise à zéro ⇒ **403 au geste suivant** (immédiat, comme D370) |
| **MD-14** | **le secret ou un code fuit** (réponse, journal, cache) | seule `enroll/start` rend le secret, **une fois**, `Cache-Control: no-store` ; codes de secours rendus une fois ; `GET /auth/me` ne dit rien du facteur | garde de SOURCE (un seul site de réponse) ; **mesure du journal RÉEL** de l'API pendant les parcours (patron D341, D349) : aucun secret, aucun code, aucun haché |
| **MD-15** | **panne de la base** pendant la vérification | aucun `try/catch` : l'erreur remonte, **aucune session** | intégration : échec forcé ⇒ 500, **zéro** ligne `refresh_tokens`, défi non consommé |
| **MD-16** | action **sans trace** ou trace **sans action** | la ligne d'audit s'écrit **dans la transaction** de l'acte | échec forcé par déclencheur d'insertion puis par déclencheur **différé** (patron D349) |
| **MD-17** | **drapeau** mal lu ou oublié | `v === "true"` ; **en production, refus de démarrer s'il n'est pas `true`** | unitaire d'environnement : `"false"`, `"0"`, `""`, absent ⇒ fermé ; `NODE_ENV=production` sans lui ou à `false` ⇒ **refus** ; garde de source : aucune autre lecture de la variable |
| **MD-18** | **tests** qui se marchent dessus (rejeu, 28 fichiers) | drapeau fermé par défaut ; **un compte administrateur neuf par test** ; l'assistant de test crée le facteur **en base** | les 28 fichiers restent verts **drapeau fermé** (mesuré avant/après) ; les tests MFA lèvent le drapeau |
| **MD-19** | **clé remplacée par erreur** : tous les administrateurs enfermés | le refus est neutre, **mais une erreur d'authentification de déchiffrement est journalisée** (sans secret) ; `admin:mfa-reset` rouvre | unitaire : mauvaise clé ⇒ refus + ligne de journal sans donnée ; procédure de Ko écrite |
| **MD-20** | **contrat du login** devenu une union : un consommateur l'ignore | `LoginResponse` reste ; un type distinct pour le défi ; les deux applications le gèrent | `contract-api-client.int-spec.ts` (D182 : les chemins littéraux **dans** l'appel) ; assertions de type `Identiques<…>` portées par `tsc` ; le client de salle (`apps/client`) ne reçoit jamais de défi (test) |

⇒ **Aucun de ces vingt modes n'est testé aujourd'hui** (M44 : 0 fichier). **MD-6 (a) est le seul qui devrait se prouver rouge contre le dépôt actuel** (défaut **lu** à `auth.service.ts:580`, **non rejoué**) — le premier lot qui touche `refresh()` le **joue** avant d'y écrire une ligne.

---

## 5. CONTRATS D'API — ce que le dessin exige (CLAUDE.md : « s'arrêter et demander » avant un nouveau contrat)

| contrat | changement | lot |
|---|---|---|
| `POST /auth/login` | la réponse devient **`LoginResponse` ou `{ mfaRequired, purpose, challengeToken }`** (union) ; **un CLIENT et un PRO ne reçoivent jamais le second** | MFA-2 |
| `POST /auth/mfa/verify` | **neuf** : `{ challengeToken, code }` → `LoginResponse` + cookie de rafraîchissement | MFA-2 |
| `POST /auth/mfa/enroll/start`, `…/confirm` | **neufs** (§ 2.4) ; `confirm` rend les codes de secours **une fois** | MFA-3 |
| `POST /admin/deletion-requests/:id/approve` | le corps gagne `mfaCode` (obligatoire drapeau levé) | MFA-5 |
| `AccessTokenPayload` | + `mfa?: number` (interne à l'API) | MFA-2 |
| `refresh_tokens` | + `mfa_verified_at` (§ 3) | MFA-1 |
| `@zwadj/types`, `@zwadj/api-client`, `apps/pro` (`auth-context`), `apps/client` (`auth-context`) | l'union est **gérée** ; `apps/client` la lit pour **ne jamais** s'en servir (M31 : 4 consommateurs hors tests, `packages/api-client/src/auth-client.ts` compris) | MFA-2, MFA-4 |

⚠ **Un contrat neuf se fait ratifier AVANT son lot** (CLAUDE.md) : adopter le lot MFA-2 vaut adopter son contrat, **sur la forme ci-dessus**.

---

## 6. LE DÉCOUPAGE (consigne R-3 ; patron § 6 de D358)

### 6.1 Ce qui est mesuré, ce qui est estimé

**Mesuré** : le nombre de routes (M21), de sites d'émission (M02), de consommateurs du login (M31), de fichiers de tests concernés (M50b), la référence **ADM-2 = 1 556 lignes de production** (relevé de D358, § 1.6, **non refait ici**). **Estimé — dit comme estimé** : les tailles ci-dessous sont **relatives à ADM-2**, écrites pour que Ko compare les lots entre eux, **pas pour les promettre**.

### 6.2 Les lots

| lot | périmètre | migration | contrat | méthode | taille (× ADM-2) | ce qu'il ferme | remarque |
|---|---|---|---|---|---|---|---|
| **MFA-1 — le moteur et la base** | modules **purs** (TOTP et Base32 sur `node:crypto`, coffre AES-GCM, codes de secours et d'inscription, décision de pause et de verrou, entrées d'audit) ; la variable `MFA_ENCRYPTION_KEY` ; le drapeau ; la migration ; le port et l'adaptateur (réservation atomique de la tentative, rejeu, consommation) ; `admin:mfa-reset` ; `admin:promote` qui délivre le code d'inscription (⚠ **touche `first-admin.ts` et son test d'intégration EXISTANT `first-admin.int-spec.ts`**, à déclarer à la table d'ouverture du lot, LA-13) | **oui, la seule** | aucun | **RENFORCÉE** (chemin d'identité, DR1) | **0,5 à 0,7** | MD-1 à MD-5, MD-14 (la moitié), MD-16, MD-17, MD-19 | **aucune route, aucun comportement ne change** |
| **MFA-2 — la connexion à deux temps** | le défi ; `POST /auth/login` en union ; `POST /auth/mfa/verify` ; `mfa_verified_at` copié à la rotation ; `refresh()` et `graceResult` ; la claim ; `RolesGuard` ; les types et le client d'API | non (MFA-1) | **oui** (login, verify) | **RENFORCÉE** | **0,7 à 0,9** | MD-6, MD-10 à MD-13, MD-15, MD-20 | le trou du renouvellement (§ 1.2 C, D) |
| **MFA-3 — l'inscription** | `enroll/start`, `enroll/confirm` ; codes de secours rendus une fois ; relecture du rôle sous verrou | non | **oui** (deux routes) | **RENFORCÉE** | **0,5 à 0,7** | MD-7, MD-9, MD-14 (le reste) | la course à l'inscription |
| **MFA-4 — les écrans** | l'étape du code sous `/admin` ; l'écran d'inscription (clé, lien, saisie, **codes de secours montrés une fois**, patron de D359) ; le portillon qui route sur l'union ; textes **en français seul** (D-2) | non | non | **NORMALE** + scénarios de Ko (forme C) | **0,5 à 0,7** | **la MFA est utilisable de bout en bout** | **lève « bloque tout déploiement » avec MFA-1 à 3** |
| **MFA-5 — le code avant l'approbation** *(recommandé, Q2 c)* | `mfaCode` ; la boîte de confirmation ; la ligne `mfa.stepup` | non | **oui** (un champ) | **RENFORCÉE** (route irréversible) | **0,2 à 0,3** | MD-8 | l'approbation volée |
| *(conditionnel)* **MFA-6 — la clé d'accès** | seulement si **Q1 (c)** : `@simplewebauthn/server`, deux cérémonies, une table de clés | oui (une table) | oui | **RENFORCÉE** | **≥ 1,0** | — | hors v1 recommandée |

**Total recommandé (MFA-1 à MFA-5) : ≈ 2,4 à 3,3 × ADM-2.** Chaque lot de code **compte** (D283) : le compteur POUR MÉMOIRE passerait de 51 à **56** (cinq lots), la limite de cinq restant **suspendue** par Ko (D336).

### 6.3 Ordre

**MFA-1 → MFA-2 → MFA-3 → MFA-4 → MFA-5.** Aucun lot n'a de rang (D302) : **Ko arbitre chacun**. **MFA-1 à MFA-3 restent invisibles** (drapeau fermé, aucun écran) ; **le drapeau ne se lève en production qu'une fois MFA-1 à MFA-4 faits** (et MFA-5 si Q2 (c)) **et la procédure de Ko jouée** (inscription, codes de secours, remise à zéro). Le lot MFA-1 est livrable **sans aucun risque pour l'existant**.

### 6.4 Ce que la découpe change pour la méthode

- **Chemin d'identité côté serveur = méthode RENFORCÉE** (DR1) : cadrage des modes (celui de § 4 en tient lieu **au départ**, à rouvrir par la lecture adverse du lot), **rouges d'abord** (commit antérieur au code, D334), **neutralisation de chaque garde**, lecture R1, **une lecture adverse à froid** (c'est la session B qui est en pause, D336 — **à rouvrir quand les certifications reprennent**).
- ⚠ **Rappel de D332** : un lot à méthode renforcée **ou d'un chemin d'identité** est suivi d'une **certification immédiate**. Les certifications sont **en pause** (D336) : cette condition **s'applique à leur reprise**, pas aujourd'hui ; elle ne se perd pas.
- **L'e2e est exigée** pour MFA-2, MFA-3, MFA-4 et MFA-5 (auth) ; le test calcule le code **avec le module pur de MFA-1** (importé, pas recopié) ; le décalage de 30 s entre deux connexions du même compte est géré par **un compte par test** (MD-18).
- **Les harnais** : `neutralize-r<N>.py`, désigné **par son chemin complet** dès sa désignation (règle D360, 1 b) ; **les modes du § 4 sont les cibles**.
- **`@zwadj/types` se lit compilé** (note de D369) : chaque lot qui y touche exige une construction avant l'API et les scripts.

---

## 7. DÉCISIONS DE LA SESSION (S-414 à S-428) — aucune n'est une parole de Ko

Chaque décision découle des règles ou des mesures déjà écrites ; Ko peut les défaire. *« Pour Ko »* dit ce qu'elle change pour lui.

- **S-414 — Le TOTP se calcule avec `node:crypto`, sans bibliothèque.** Motif : M71, M72 (six vecteurs publiés reproduits) ; AGENTS.md (« pas de dépendance lourde sans justification ») ; M70 (`otpauth` 1 021 255 o, `otplib` 6 paquets). *Pour Ko :* rien de plus à installer ni à surveiller. *Contre-argument noté :* un code d'authentification « maison » ; il est borné par les vecteurs de la RFC (le test des vecteurs est dans le lot), et le chiffrement et le hachage restent ceux de Node.
- **S-415 — Un ADMIN ne reçoit jamais de session du seul mot de passe : un défi, puis la session.** Motif : un jeton « à portée réduite » ouvrirait toute route sans `@Roles` (§ 2.1). *Pour Ko :* après le mot de passe, **un deuxième écran**.
- **S-416 — La preuve voyage dans la ligne de rafraîchissement et dans une claim portant la VERSION du facteur.** Motif : § 1.2 (C, D), D370 (« aucune seconde de droits »). *Pour Ko :* remettre un facteur à zéro **coupe** les sessions de l'administrateur à l'instant.
- **S-417 — Pause de 15 min après 5 échecs, et verrou DUR après 10 échecs consécutifs (levé par `admin:mfa-reset`).** Motif : calcul de `mesures-cadrage.txt` (40,88 % par an contre 0,003 %). *Pour Ko :* **vous** débloquez ; et quelqu'un qui connaît le mot de passe peut enfermer l'administrateur dehors — **compromis assumé, écrit** ; le chiffre de 0,003 % vaut **par déverrouillage** (dix essais de plus à chaque fois).
- **S-418 — Un drapeau `ADMIN_MFA_ENFORCED`, fermé par défaut, exigé et refusé s'il n'est pas `true` en production.** Motif : D-7 (« BLOQUE tout déploiement ») ; invariant « un défaut de configuration sur le chemin de l'argent ne fait rien » ; M50b (28 fichiers de tests). *Pour Ko :* rien ne change en développement tant que vous ne le levez pas ; **la production ne démarre pas sans lui**.
- **S-419 — Une seule clé maîtresse `MFA_ENCRYPTION_KEY`, dont on dérive les clés de chiffrement et de hachage ; une version de clé écrite.** Motif : M45 (patron de la variable du PIN). *Pour Ko :* **une** variable à ajouter dans votre `.env`.
- **S-420 — Dix codes de secours à usage unique, montrés une fois à l'inscription, hachés.** Motif : Q3 (a) ; patron D359 (secret rendu une fois). *Pour Ko :* à imprimer ; **non réaffichables**.
- **S-421 — L'étape du code et l'inscription vivent SOUS `/admin`, en français seul ; la page de connexion partagée ne fait que router.** Motif : D-2 (exemption **bornée aux écrans `/admin`**) — **c'est une lecture de la borne de Ko, pas une parole de lui : À CONFIRMER** ; sinon ces écrans exigent le français **et** l'arabe sous la porte de parité. *Pour Ko :* si vous préférez des écrans bilingues, dites-le (coût : textes arabes à faire relire).
- **S-422 — Pas de QR code en v1 : clé en groupes de quatre et lien `otpauth://`.** Motif : `qrcode` 1.5.4 = 135 364 o et `yargs` 15 (M70) pour un confort ; trois administrateurs au plus. *Pour Ko :* vous tapez une clé de 32 caractères dans l'application — ou ouvrez le lien sur le téléphone.
- **S-423 — La remise à zéro est un SCRIPT versionné, pas du SQL.** Motif : D358 (0 procédure SQL écrite pour le Manager seul). *Pour Ko :* une commande, un nom de base à retaper, une ligne de journal.
- **S-424 — L'ordre MFA-1 → MFA-5 et la condition de levée du drapeau (§ 6.3).** Motif : « la porte s'ouvre en dernier » (S-307 de D358).
- **S-425 — Le code qui ouvre la session ne sert pas pour l'approbation de la même fenêtre de 30 s.** Motif : une seule protection contre le rejeu (D128). *Pour Ko :* un clic d'approbation peut demander d'attendre le prochain code.
- **S-426 — Un compte administrateur neuf par test, le facteur créé en base par l'assistant de test.** Motif : MD-18 (le rejeu empêche deux connexions du même compte dans 30 s).
- **S-427 — La lecture adverse est faite par la session elle-même, pas à froid.** Motif : R-5 (« par toi »). *Pour Ko :* elle cherche, elle ne prouve pas l'absence de défaut (limite 4, § 9).
- **S-428 — Pas de lot pour la fenêtre « pendant une action ».** Motif : réponse de Ko (1 c) et § 1.9 (une transaction, lue, non chronométrée). *Pour Ko :* rien à faire ; la fenêtre reste écrite (D370).

---

## 8. QUESTIONS À KO (consigne R-2) — cinq, chacune avec ses options

**Q1. Quel second facteur ?**
- **(a) Une application d'authentification (TOTP)** — un code à six chiffres qui change toutes les 30 secondes, sur le téléphone. *Ce que cela exige de l'administrateur* : un **smartphone** avec une application (Google Authenticator, Microsoft Authenticator, Aegis…) ; **aucun réseau ni SMS au moment de se connecter** (le téléphone calcule le code seul) ; **l'heure du téléphone réglée automatiquement**. *Coût* : lots MFA-1 à MFA-4, **sans dépendance**.
- **(b) Un code envoyé par e-mail.** *Ce que cela exige* : que **l'e-mail arrive** — **il n'arrive pas aujourd'hui** (M40 à M42 : l'envoi écrit dans la console, le domaine d'envoi n'est pas configuré). *Coût* : **dépend du lot « e-mail réel »** (une dépendance, une configuration DNS que le code ne fait pas). ⚠ **Faiblesse de fond** : la boîte e-mail est **déjà** le moyen de réinitialiser le mot de passe (§ 1.1, 7) : le second facteur serait **le même** que le premier.
- **(c) Une clé d'accès (passkey, WebAuthn)** — empreinte, visage ou code du téléphone ou de l'ordinateur. *Ce que cela exige* : **HTTPS et un nom de domaine fixe** (ce que l'environnement de développement n'a pas partout), **un appareil capable** ; la plus résistante à l'hameçonnage. *Coût* : `@simplewebauthn/server` (870 ko, 10 dépendances, M70), deux cérémonies, une table de clés : **lot MFA-6, ≥ 1,0 × ADM-2**.
- **Ni SMS ni WhatsApp** : le transport WhatsApp est un logueur de développement (invariant de D328) et un numéro se détourne (SIM).
- **Recommandation : (a).** Seul facteur **réalisable aujourd'hui sans dépendance ni infrastructure**, qui fonctionne sans réseau, et qui **ne double pas** le canal de récupération. (c) est un **ajout** possible plus tard, pas un remplacement. *Ce que cela change pour vous* : **un téléphone avec une application**, et vous tapez six chiffres à chaque connexion.

**Q2. Quand demande-t-on le code ?**
- **(a) À chaque connexion** — ⚠ **en pratique « une fois par navigateur et par mois »** : la session dure 30 jours glissants (M07) et le renouvellement n'en demande pas.
- **(b) Une fois par appareil pendant N jours** (un cookie « appareil de confiance »). *Coût* : une table, un cookie, **un contournement de plus** (cookie volé + mot de passe = pas de second facteur). Avec trois administrateurs au plus, le gain de confort est nul : **écartée**.
- **(c) En plus : un code frais juste avant les gestes irréversibles** — **un seul geste l'est** (§ 1.5 : l'approbation d'une suppression). *Coût* : lot MFA-5, 0,2 à 0,3.
- **Recommandation : (a) + (c).** (a) ne protège **pas** un poste volé **déjà connecté** ; (c) protège exactement le geste qui ne se défait pas. *Ce que cela change pour vous* : un code à la connexion, **un second juste avant d'approuver une suppression**. ⚠ *Entrée de backlog proposée, non décidée* : **plafonner la durée d'une session d'administrateur** (une colonne de plus) — à ordonner par Ko.

**Q3. Si le téléphone est perdu ?**
- **(a) Dix codes de secours imprimés** à l'inscription (à usage unique).
- **(b) Un recours par vous.** Je recommande **un script versionné** (`admin:mfa-reset`) plutôt que du SQL à la main.
- **(c) Les deux.**
- **Recommandation : (c).** (a) évite de dépendre de vous pour une simple perte de téléphone ; (b) couvre **les deux** perdus (téléphone **et** papier). *Ce que cela change pour vous* : **vous êtes le recours ultime**, par une commande ; **si vous perdez à la fois le téléphone, le papier et l'accès au serveur, il n'y a pas d'autre recours** (écrit, § 9).

**Q4. Comment s'inscrit-on ?**
- **(a) Au premier accès à `/admin`, sans autre preuve** que le mot de passe. *Défaut* : **dans la fenêtre entre la promotion et l'inscription, celui qui connaît le mot de passe s'inscrit le premier** (MD-9).
- **(b) Par le script de promotion** : le script **génère** le secret et vous l'affiche dans le terminal. *Défaut* : le script **manipule un secret** (D-3 : « aucun mot de passe manipulé »), qui reste dans l'historique du terminal.
- **(c) Au premier accès, avec un code d'inscription à usage unique que le script affiche.** Le script ne manipule **qu'un code qui s'éteint** (30 min, un usage), jamais le secret.
- **Un administrateur déjà existant** : **il n'a pas de facteur**, donc **il ne peut plus entrer** (drapeau levé) tant qu'on ne lui a pas délivré un code d'inscription (le script le fait pour un compte déjà ADMIN). Aucun administrateur n'existe en production ; **votre compte de développement** passe par là le jour où **vous** levez le drapeau (base de développement **non lue**).
- **Recommandation : (c).** Ferme la course d'inscription **sans** faire manipuler un secret au script. *Ce que cela change pour vous* : à chaque promotion, **un code de 30 minutes à transmettre** à l'administrateur par un canal sûr.

**Q5. Qui est concerné ?**
- **(a) Les administrateurs seulement** (D-7).
- **(b) Aussi les propriétaires de salle, en option, plus tard** (l'entrée de backlog « Optional 2FA for pro accounts » existe, `[PRO][P1]`).
- **(c) Tous les comptes pro, obligatoire.**
- **Recommandation : (a), et rien de plus dans cette v1.** Les salles ont déjà leur propre couche (mot de passe + PIN par membre, D341 à D369). *Ce que cela change pour vous* : rien pour les pros ; (b) devient un lot à part, avec ses propres questions, **hors v1**.

---

## 9. LIMITES — écrites pour ne pas se lire comme tenues

1. **Aucune exécution** : ni l'API, ni la base, ni les écrans. Tout « le code fait » du § 1 est **lu**, M02 à M12 et M20 à M24 sont des **lectures de texte** ; seul M72 **exécute** quelque chose (un calcul, sans dépôt).
2. **Les tailles du § 6** sont relatives à **un seul** lot de référence (ADM-2, 1 556 lignes, relevé de D358 **non refait**), **estimées**, jamais mesurées.
3. **Le comportement d'une application d'authentification réelle** (saisie manuelle d'une clé de 32 caractères ; ouverture d'un lien `otpauth://` sur un téléphone ; réglage de l'heure) **n'est pas mesuré** : ce sont des **gestes de Ko**, au lot MFA-4 (forme C, § 10).
4. **La lecture adverse n'est pas à froid** (S-427) : elle cherche, elle ne prouve pas l'absence de défaut. **Une session B à froid sur les lots d'identité est en pause** (D336) et **reste due à la reprise des certifications** (D332).
5. **L'unicité de la requête de relecture** (§ 2.2) repose sur une **inférence** non vérifiée (Prisma et ses objets imbriqués) ; le lot MFA-2 la **mesure** (journal des requêtes) avant de conclure.
6. **Aucun chiffre sur le coût** de la couche (une jointure de plus par appel ADMIN, une table, un HMAC par vérification) : **non mesuré**.
7. **Le décalage d'horloge réel de l'hôte** ne se simule pas (MD-2) ; **le diagnostic écrit** pour Ko est le seul recours.
8. **Si Ko perd le téléphone, le papier et l'accès au serveur, il n'y a aucun recours** (Q3) ; **un administrateur seul** n'a pas de second administrateur pour le rétablir. **Deux administrateurs sont conseillés** (comme deux Managers, DR5).
9. **La rotation de la clé de chiffrement n'est pas dessinée** (une version de clé est écrite pour qu'elle reste possible **sans migration**) : lot à part, hors v1.
10. **Les textes** (français seul sous `/admin`, S-421) ne seront relus par aucun arabophone — **si Ko répond que ces écrans doivent être bilingues, ils doivent l'être et être relus**.
11. **Ce lot n'a pas lu la base de développement de Ko** : le nombre d'administrateurs qu'elle porte est **inconnu** de ce cadrage.
12. **L'anonymisation d'un administrateur** (la route `/me/deletion-request` existe pour tout compte, l'approbation passe par un autre administrateur) **n'efface pas ses lignes de facteur** : `anonymize` fait un `UPDATE`, pas un `DELETE`, donc `ON DELETE CASCADE` ne joue pas ; le garde refuse un compte non `ACTIVE`, mais **un secret chiffré resterait en base** (LA-16 d). **Mode ouvert, non dessiné** : le lot MFA-1 décide si l'anonymisation efface les facteurs (recommandé).
13. ⛔ **Rien de ce qui est décrit ici n'est codé : la MFA bloque toujours tout déploiement** (D-7). **Les jetons CLIENT et PRO d'un compte suspendu** (quinze minutes sur leurs routes, D370), **le PIN du changement obligatoire** (D369), **le coût de la lecture admin**, **l'écho du nom d'utilisateur dans les sorties d'audit** et **la montée de Node** restent **hors de ce lot** (consigne, R-6).

---

## 10. SCÉNARIOS DE KO PROPOSÉS (forme C : écrits AVANT le code, joués à la clôture de chaque lot)

- **MFA-1** : lancer `admin:mfa-reset --dry-run` (rien n'est écrit) ; constater que **l'application ne démarre pas** si `MFA_ENCRYPTION_KEY` manque ; constater que, **drapeau fermé**, la connexion d'un administrateur est **identique à aujourd'hui**.
- **MFA-2 + MFA-3 + MFA-4** (joués ensemble à la clôture de MFA-4) : promouvoir un compte avec `admin:promote` et **recevoir un code d'inscription** ; se connecter ; **s'inscrire** avec l'application du téléphone ; **imprimer** les dix codes ; se déconnecter ; se reconnecter avec **un code** ; se tromper **cinq fois** et voir la pause ; **se connecter avec un code de secours** ; constater que **le même code de secours ne sert pas deux fois** ; **remettre à zéro** avec le script et voir que **la session ouverte ailleurs tombe au clic suivant**.
- **MFA-5** : approuver une suppression de compte **sans** code (refusé), **avec** un code (accepté) ; constater qu'**aucune anonymisation** n'a eu lieu sans.
- *Gestes de Ko exclusivement* : l'application d'authentification sur le téléphone, l'impression des codes, l'heure du téléphone, la lecture à 360 px.
