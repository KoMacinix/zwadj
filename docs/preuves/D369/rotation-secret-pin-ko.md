# D369 — le geste de Ko : faire TOURNER le secret du PIN (`STAFF_PIN_HMAC_SECRET`) — par EFFACEMENT des PIN, et la FERMETURE de toutes les sessions du personnel

⛔ **Ce document REMPLACE, pour la suite, la procédure de D357** (`docs/preuves/D357/rotation-secret-pin-ko.md`), qui reste une pièce d'avant et n'est pas retouchée : depuis le rang 71 (D369, L36-3c, (B)), le script **ferme aussi toutes les sessions ouvertes du personnel**, ce que la procédure de D357 disait ne pas faire.

⛔ **Ce document est une PROCÉDURE, pas un geste à faire aujourd'hui.** La session de D369 ne l'a jouée sur **aucune** base de Ko : le script a été joué par les tests d'intégration contre `zwadj_test` (base jetable) seulement, et la session n'a ni lu ni écrit ta base de développement. ⚠ **Avant toute rotation, ta base doit avoir la migration du rang 71** (`20261205100000_staff_session_pin_secret_rotated`, geste 0 de `docs/preuves/D369/scenarios-ko.md`) : sans elle, la rotation est REFUSÉE par la base, sans rien écrire (une seule transaction).

## Quand s'en servir

1. **Le secret change** (il a fuité, ou tu veux le renouveler) : les PIN stockés ne se vérifient plus avec le nouveau secret, et on ne peut pas les « réémettre » — un PIN n'est rendu qu'**une fois**, le serveur n'en garde que le haché.
2. **Une base contient des PIN émis AVANT le lot D357** (le haché de l'ancien format ne lie pas le membre) : ils sont invérifiables et restent « valables » pour la règle d'émission tant qu'ils ne sont ni expirés ni verrouillés. Le script les remet à zéro.

## Ce que le script fait, et ne fait pas

- **Il efface** `pin_hash`, `pin_generated_at`, `pin_expires_at`, `pin_failed_count` et `pin_locked_at` de **TOUS** les membres du personnel, dans **toutes** les salles (inchangé depuis D357).
- ⛔ **Rang 71 : il FERME toutes les sessions OUVERTES du personnel**, dans toutes les salles, avec la raison de fin **`PIN_SECRET_ROTATED`** (une valeur à elle : Ko, D358 1 d — « un journal qui ment est pire qu'une migration d'une ligne »). Une rotation suppose un secret peut-être fuité : **tout le monde ressort et se reconnecte une fois par son mot de passe** (Ko, D358 1 c). ⚠ Une session déjà morte (dix minutes sans activité, ou douze heures) n'est pas réécrite : elle ne servait déjà plus.
- **Il écrit UNE ligne** dans `audit_logs` : action `staff.pin_rotate`, acteur `SCRIPT`, le **nombre** de membres effacés et le **nombre** de sessions fermées — aucun nom, aucun numéro, aucun PIN, aucun haché. Elle est écrite **dans la même transaction** que l'effacement et la fermeture : si l'une échoue, rien n'a lieu.
- **Il ne révoque AUCUN appareil** : chaque poste reconnaît encore ses membres — l'écran propose le choix du membre et le PIN ; le PIN, effacé, est refusé (sans consommer d'essai) ; « **Me connecter avec mon mot de passe** » rend alors un **PIN neuf, une seule fois**.
- **`--dry-run` n'écrit rien** : il compte les membres ET les sessions ouvertes.
- **Sans confirmation, il refuse d'écrire** : la confirmation est **le nom de la base visée, retapé** (`--confirmer <nom>`).

## Pas à pas — dans PowerShell, depuis la RACINE du dépôt (`Zwadj`)

⚠ Aucune de ces commandes n'**imprime** le secret. Ne le recopie nulle part (D200).

**0. La migration du rang 71 est sur ta base** (sinon : geste 0 de `docs/preuves/D369/scenarios-ko.md`, puis reviens ici).

**0 bis. Construis les types partagés** (le script lit leur version COMPILÉE, `packages/types/dist/`) :

```powershell
pnpm --filter @zwadj/types run build
```

⚠ *Mesuré par la session (D369)* : avec une version compilée d'AVANT ce lot, le script ne connaît pas la raison de fin neuve ; la base refuse alors la fermeture des sessions (`violates check constraint "pro_staff_sessions_ended_coherent"`) et **rien n'est écrit** — un refus sans dégât, mais la rotation n'a pas eu lieu. `pnpm dev` à la racine fait déjà cette construction ; `pnpm --filter @zwadj/api dev` seul, non.

**1. ARRÊTE l'API** (Ctrl+C dans le terminal où elle tourne). ⚠ C'est **avant** de changer la variable : un PIN émis — ou une session ouverte — avec l'**ancien** secret entre la rotation et le redémarrage y échapperait.

**2. Compte, sans rien écrire** :

```powershell
pnpm --filter @zwadj/api run staff:rotate-pins -- --dry-run
```

Tu lis : `Base visée : localhost:5432/<nom> (--dry-run : aucune écriture)` — **vérifie que c'est la base que tu veux** —, puis `Le PIN de N membre(s) SERAIT effacé et S session(s) ouverte(s) du personnel SERAIENT fermées`, ou `Aucun membre n'a d'état de PIN et aucune session du personnel n'est ouverte` (alors il n'y a rien à faire : arrête-toi là).

**3. Change la variable** — exactement comme l'étape 3 de la procédure de D357 (une valeur neuve tirée par ta machine, jamais affichée, qui REMPLACE la ligne `STAFF_PIN_HMAC_SECRET=` de `apps/api/.env` ; attendu : `1`).

**4. Efface et ferme** — en retapant **le nom de la base** que le script a imprimé à l'étape 2 (l'exemple écrit `zwadj` ; **lis le tien à l'étape 2, ne recopie pas l'exemple**) :

```powershell
pnpm --filter @zwadj/api run staff:rotate-pins -- --confirmer zwadj
```

Attendu : `✓ Le PIN de N membre(s) a été effacé (haché, dates, compteur, verrou) et S session(s) ouverte(s) du personnel ont été fermées (raison : rotation du secret). Une ligne a été écrite dans le journal (acteur SCRIPT)…`. Sans confirmation, ou avec un autre nom : `✗ Refusé : … Rien n'a été écrit.` (code de sortie 1).

**5. Relance l'API** :

```powershell
pnpm --filter @zwadj/api dev
```

**6. Vérifie** (facultatif) : relance l'étape 2 — elle doit répondre `Aucun membre n'a d'état de PIN et aucune session du personnel n'est ouverte`.

## Ce que voit le personnel ensuite

- **Chaque poste se couvre** : à son prochain appel (ou à la prochaine lecture de l'état, au plus tard trente secondes après), l'application passe à l'écran de verrouillage — la session ouverte ne sert plus.
- Le membre se choisit et tape son PIN : **refusé** (« Ce PIN n'est pas accepté. ») — son PIN n'existe plus. Il clique « **Me connecter avec mon mot de passe** », se connecte **une fois** par nom de compte et mot de passe, et reçoit un **PIN neuf, une seule fois** : il doit le noter à ce moment-là. Ensuite, il se reconnecte par PIN comme avant.
- Un membre dont le PIN était **verrouillé** ou **expiré** est dans le même cas.

## Codes de sortie du script

`0` = fait, rien à faire, ou (`--dry-run`) comptage fait · `1` = refusé faute de confirmation (rien n'a été écrit) · `2` = mauvais appel, base injoignable, ou échec (rien n'a été écrit si la transaction n'a pas abouti — c'est le cas d'une base sans la migration du rang 71).

## Ce qui n'est PAS mesuré (écrit pour ne pas se lire comme tenu)

- La rotation **en production** : aucun déploiement n'existe ; sa **durée** non plus.
- Aucun **humain** n'a joué cette procédure sur une base avec des membres et des sessions : les tests la jouent sur `zwadj_test` (le module, et l'enveloppe en sous-processus), pas sur la tienne.
- Une connexion qui part **pendant** la rotation, l'API étant restée allumée : sa session, validée avant la fermeture des sessions, est fermée (mesuré par un entrelacement forcé) ; validée APRÈS la rotation, elle reste — c'est pourquoi l'étape 1 arrête l'API.
- Les **messages** du script sont en français seul (outil d'exploitation, pas un écran du produit).
