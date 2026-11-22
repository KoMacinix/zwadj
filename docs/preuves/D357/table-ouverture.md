# D357 — rang 59 — table d'ouverture

Lot : **deux finitions de L36-3b, avant les écrans — (R-1) le haché du PIN LIÉ AU MEMBRE : le HMAC ne porte plus sur le PIN seul mais sur une entrée qui contient l'identifiant du membre et le PIN, dans un encodage sans ambiguïté ; (R-2) la rotation du secret du PIN PAR EFFACEMENT : un script (patron `admin:promote`, D349 : `--dry-run`, refus sans confirmation, UNE ligne de journal d'acteur `SCRIPT`) qui efface `pin_hash`, `pin_generated_at`, `pin_expires_at`, `pin_failed_count` et `pin_locked_at` de TOUS les membres, la procédure pas à pas pour Ko, le commentaire d'`env.ts` mis à jour** — consigne du relecteur « RANG 59 — DEUX FINITIONS DU PIN AVANT LES ÉCRANS » du 21/11/2026, adoptée par Ko telle quelle (`docs/preuves/D357/consigne.md`, versée dans le commit suivant). Lot de **CODE**, **chemin d'identité**, méthode **RENFORCÉE** (R-3 de D340), sous la pause de certification (Ko, 22/10/2026) ; il **compte** (D283) : compteur POUR MÉMOIRE TRENTE-HUIT → TRENTE-NEUF à la clôture.

- **SHA de départ** : `d842d348e5e057bee1ac7e91f10c9d0c8d261e51` (clôture de D356). `HEAD` = `origin/main` après `git fetch` (les deux sur ce SHA), arbre propre (`git status --porcelain` : 0 ligne), aucun stash (0 ligne), branche `main`.
- **Numéro** : D357 — pris en lisant le registre de `ZWADJ_CONTINUITE.md` : 311 lignes `| Dnnn |` (expression `^\| D(\d+) \|`), dernier numéro **356** ; `D357` ne figure dans aucun des quatre fichiers d'autorité (compte sur le texte APLATI : 0, 0, 0, 0 ; caractères aplatis examinés : 4 879 225 ; calibré sur `D356`, qui rend 0, 9, 324 et 13). **S-283** est le premier numéro de décision de la session (le plus grand `S-nnn` relevé est S-282, 1 440 occurrences examinées ; S-283 : 0, 0, 0, 0 ; calibré sur `S-282`, qui rend 0, 1, 6 et 0). **S-269 à S-282 (D356) sont ratifiées par adoption, SAUF S-271, REFUSÉE** (consigne, § 1 b et R-1).
- **Reprise (consigne, § 0), relevée avant toute écriture** : rang 58 CLOS (D356) ; compteur POUR MÉMOIRE TRENTE-HUIT ; « RANG 59 : EN ATTENTE DE CADRAGE DU RELECTEUR » ; `origin/main` = `d842d34` ; arbre propre, sans stash, sur `main` ; **aucun écart**. Lus : `CLAUDE.md` et `AGENTS.md` (importés, en entier), `ZWADJ_CONTINUITE.md` (le bloc « ÉTAT À LA CLÔTURE DU RANG 58 », l'ordre des rangs, le registre), et, dans le code, `staff-pin-hasher.ts`, `staff-session.service.ts`, `staff-store.types.ts`, `promote-first-admin.ts`, `first-admin.ts`, `admin-audit.ts`, `env.ts`.
- **Poste à l'ouverture** (21/11/2026, 18:28) : **sur secteur** (`BatteryStatus` = 2, charge 100 %), RAM libre 7 499 Mo, `chrome` 0, `headless_shell` 0, `node` 0, Docker 29.8.0 lancé (`zwadj-db` « Up 29 hours »), ports 3100, 3101, 5273 et 5274 libres. **Le NOM `STAFF_PIN_HMAC_SECRET` figure 1 fois dans `apps/api/.env`** (compte seul, aucune valeur lue) : le geste de D356 est FAIT, aucun geste de Ko n'est nécessaire de ce côté.
- **Ce que la consigne décide** (texte complet dans `consigne.md`) : **1 a** — rang 59 = deux finitions de L36-3b, AVANT L36-4 ; lot de code, chemin d'identité, méthode RENFORCÉE ; **1 b** — S-269 à S-282 ratifiées par adoption sauf S-271 ; **1 c** — la rotation du secret se fait par EFFACEMENT (on ne réémet pas un PIN que personne n'a vu : chaque membre se reconnecte une fois par mot de passe, et K-15 lui donne un PIN neuf — comportement déjà codé : « PIN neuf si absent ») ; **R-1** — S-271 REFUSÉE : `staff-pin-hasher.ts`, ligne 29, `createHmac("sha256", this.secret).update(pin)` ne dépend que du PIN, donc deux membres de même PIN ont le même haché ; le correctif lie le membre (identifiant et PIN, encodage sans ambiguïté, motif écrit) ; rouge d'abord ; le temps constant et le compteur atomique de D356 restent entiers ; **aucune migration** (les PIN de développement existants deviennent invérifiables, ce qui équivaut à un effacement : à dire) ; **R-2** — le script de rotation (patron `admin:promote`), la procédure pour Ko, jamais joué sur la base de Ko, le commentaire d'`env.ts` ; **R-3** — aucun écran, rien dans `apps/pro` ni `apps/client`, aucun contrat d'API neuf, aucun montant ; **R-4** — hors lot : L36-4 (candidat du rang 60), le recours d'un Manager seul, la réactivation et le changement de rôle, l'évaluation de PIN faibles hors de la liste fermée, le coût d'un HMAC de plus par connexion.
- **Relevé du code, par lecture, avant d'écrire** : **(a) le défaut de R-1 est celui que la consigne cite** : `staff-pin-hasher.ts:29` ne passe que `pin` à `update` ; les trois chemins (`hash`, `verify`, `verifyAgainstDummy`) passent par `digest(pin)`. **(b) l'identifiant du membre n'existe PAS encore quand l'activation hache le PIN** : `PrismaStaffStore.activate` insère le membre avec `id` par défaut `uuidv7()` de la base (`schema.prisma`, `ProStaffMember.id`), et `StaffSessionService.activate` calcule `pinHash` AVANT l'appel. La connexion (K-15) et le changement de mot de passe (K-18) connaissent `member.id` / `staff.memberId`. Le correctif de l'activation est donc une **décision de la session** (S-283) : le port reçoit une méthode qui rend un identifiant frais tiré par la base (`SELECT uuidv7()`), et `ActivateInput` reçoit `memberId` que l'`INSERT` écrit — l'identifiant reste un UUIDv7 produit par la base. **(c) K-23 vérifie avec l'identifiant lu EN BASE** (`member.id`), pas avec la chaîne du corps de la requête (un UUID en majuscules est accepté par le schéma et par `::uuid` : hacher la chaîne reçue refuserait le bon PIN) — **garde posée**, pas un rouge. **(d) le refus factice** (`refuserLePin`) doit payer le MÊME calcul : il reçoit l'identifiant demandé. **(e) la notion de « session ouverte par PIN » n'existe pas** : `pro_staff_sessions` ne porte ni mode d'ouverture ni raison d'ouverture (`id`, `member_id`, `device_id`, `token_hash`, dates, `end_reason` de FIN) : le script ne révoque **aucune** session et le dit (R-2, « sinon, dis-le »). **(f) les aides d'intégration calculent le haché à la main** (`hacherPin` de `staff-helpers.ts`, l'ORACLE, indépendant du hacheur, D356) : elles prennent l'identifiant. **(g) fins de ligne**, relevées en OCTETS : `apps/api/src/staff/*`, `apps/api/test/int/*`, `apps/api/package.json` en LF ; `apps/api/src/config/env.ts`, `apps/api/prisma/*.ts`, `apps/api/src/admin/*`, `neutralisation/*.py` et les trois `.md` d'autorité en CRLF ; chaque fichier garde la sienne (vérifiée en octets après chaque édition) ; un fichier neuf prend celle de son voisin.
- **Ordre des commits de ce lot** (règle de `AGENTS.md`, D328 et D334 ; consigne, § 3) : (1) **ce fichier, SEUL** ; (2) la consigne en pièce, la règle des portes (commitée AVANT les passes), la sortie de la lecture adverse de la consigne contre le dépôt, le premier audit de secrets avec son tri — **avant tout `.md` d'autorité et avant tout code** ; (3) **les pièces des rouges** (sorties lues contre l'état d'avant, avec l'empreinte sha256 de chaque fichier de test joué) dans un commit **ANTÉRIEUR au premier commit de code** (D334, item 5) ; (4) le code et ses tests ; (5) le harnais, les campagnes, les portes ; (6) les trois `.md` d'autorité, **l'arbitrage de Ko en première écriture** ; (7) le contrôle de fin de lot, push puis fetch. Toute extension de cette table : un commit propre, **avant** le commit du fichier qu'elle couvre.
- **Règle d'arrêt** : un écart à la reprise ⇒ arrêt, et le dire. Une colonne qui manquerait ⇒ ARRÊT (DR8). Une migration devenue nécessaire ⇒ ARRÊT (R-1).
- **Écrit pour ne pas se lire comme tenu** : cette table dit ce que le lot **prévoit** de toucher. Elle ne dit pas que deux membres de même PIN ont des hachés différents, ni qu'une garde mord, ni que la rotation efface quoi que ce soit : chacun se **mesure** (rouge d'abord, neutralisation ensuite) et se rapporte avec ses chiffres. Les choix que la consigne ne fixe pas — l'encodage, la façon dont l'activation obtient l'identifiant, la forme de la confirmation du script, le nom de l'action du journal — sont des **décisions de la session** (S-283 et suivantes), à ratifier, avec ce qu'elles changent pour Ko.

## A. Le départ

Voir les puces ci-dessus. Aucun fichier n'est modifié à l'ouverture : ce fichier est le premier commit du lot.

## B. Les fichiers de CE lot — chemins COMPLETS

**Le hacheur et la rotation — modules purs et leurs specs** (D187 : une garde du chemin d'identité vit dans un module sans dépendance) — le haché lié au membre ; la décision et l'écriture de la rotation sur une base abstraite :

```
apps/api/src/staff/staff-pin-hasher.ts
apps/api/src/staff/staff-pin-hasher.spec.ts
apps/api/src/staff/staff-pin-rotation.ts
apps/api/src/staff/staff-pin-rotation.spec.ts
```

**Le port, l'adaptateur, le service** — l'identifiant frais de l'activation, l'identifiant passé au hacheur sur les cinq chemins (activation, connexion, changement de mot de passe, connexion par PIN, refus factice), le garde de SOURCE :

```
apps/api/src/staff/staff-store.types.ts
apps/api/src/staff/staff-store.prisma.ts
apps/api/src/staff/staff-store.prisma.spec.ts
apps/api/src/staff/staff-session.service.ts
apps/api/src/staff/staff-session.service.spec.ts
apps/api/src/staff/staff-source-guards.spec.ts
```

**Le script de rotation et sa commande, le commentaire de l'environnement** :

```
apps/api/prisma/rotate-staff-pins.ts
apps/api/package.json
apps/api/src/config/env.ts
```

**Les tests d'intégration** (PostgreSQL réel) — l'oracle du haché (l'aide), les suites existantes qui l'appellent, la suite neuve du lien au membre (deux membres, même PIN, par les vraies routes), la suite neuve de la rotation (la base réelle : tout est effacé, une ligne, le dry-run n'écrit rien, un échec forcé n'efface rien, le membre se reconnecte par mot de passe et reçoit un PIN neuf) :

```
apps/api/test/int/staff-helpers.ts
apps/api/test/int/staff-pin.int-spec.ts
apps/api/test/int/staff-pin-issue.int-spec.ts
apps/api/test/int/staff-pin-race.int-spec.ts
apps/api/test/int/staff-pin-audit.int-spec.ts
apps/api/test/int/staff-pin-binding.int-spec.ts
apps/api/test/int/staff-pin-rotation.int-spec.ts
```

**Le harnais de neutralisation** (nommé `neutralize-<lot>.py`, D272) — neuf :

```
neutralisation/neutralize-r59.py
```

**Les pièces de preuve de ce lot** (`docs/preuves/D357/`, exemptées du compteur par D292) :

```
docs/preuves/D357/table-ouverture.md
docs/preuves/D357/consigne.md
docs/preuves/D357/regle-portes.md
docs/preuves/D357/lecture-adverse/lecture-adverse.md
docs/preuves/D357/lecture-adverse/confronter-consigne.py
docs/preuves/D357/lecture-adverse/confronter-sortie.txt
docs/preuves/D357/rouges/jouer-rouges.py
docs/preuves/D357/rouges/lire-rouges.py
docs/preuves/D357/rouges/lecture-des-rouges.md
docs/preuves/D357/rotation-secret-pin-ko.md
docs/preuves/D357/passe-d277.txt
docs/preuves/D357/controle-fin-de-lot.txt
```

**Les fichiers d'autorité** (écrits APRÈS la lecture adverse, l'arbitrage de Ko en première écriture, la table recopiée à l'identique) :

```
ZWADJ_CONTINUITE.md
ZWADJ_BACKLOG.md
AGENTS.md
```

## C. Fichiers CONDITIONNELS — chacun avec sa condition (le rapport dit lesquels existent)

- **Une extension de cette table** : si un fichier hors de la liste ci-dessus doit être touché, un commit propre l'ajoute ICI, avant le fichier qu'elle couvre.
- **Campagnes que le lot TOUCHE, ancres à réviser** — `neutralisation/neutralize-r58.py`, `neutralisation/neutralize-r44.py`, `neutralisation/neutralize-r56.py`, `neutralisation/neutralize-r57.py` : **condition** — `lancer-touchees.py` les désigne ET une ancre est périmée par ce lot (le hacheur, le port et le service changent de forme). Chaque ancre révisée est déclarée (avant / après), la campagne rejouée EN ENTIER. Les autres campagnes que l'outil désigne se jouent sans modification.
- **`apps/api/test/int/staff-activation.int-spec.ts`, `apps/api/test/int/staff-login-race.int-spec.ts`, `apps/api/test/int/staff-members.int-spec.ts`** et tout autre test EXISTANT qui échoue parce que le port ou l'aide a changé de forme : **condition** — un échec relevé aux portes, déclaré avec l'empreinte avant / après ; un test n'est jamais affaibli.
- **`docs/preuves/D357/rouges/rouge-unit.txt`, `rouge-int.txt` et leurs lectures** (pièces des rouges), **`docs/preuves/D357/neutralisation/`**, **`docs/preuves/D357/portes/`**, **`docs/preuves/D357/audit-secrets-d357*.txt`** et **`tri-audit-d357*.txt`** : **condition** — elles existent quand la mesure qui les produit a eu lieu ; les noms exacts se relèvent à l'écriture et la table est étendue avant leur commit.
- **`docs/preuves/D357/intermittence/`** : **condition** — l'intermittence d'amorçage des tests d'intégration (« Nest can't resolve dependencies of the JwtAuthGuard … Reflector », D355) revient ; alors la trace complète de la première occurrence est versée, rien n'est commité dans la configuration.

## D. Extensions de la table (chacune : un commit propre, AVANT le fichier qu'elle couvre)

**Extension 1** — les deux pièces du premier audit de secrets (D298), avant le commit de la consigne, de la règle des portes et de la lecture adverse qu'il audite :

```
docs/preuves/D357/audit-secrets-d357a.txt
docs/preuves/D357/tri-audit-d357a.txt
```

**Extension 2** — les pièces des rouges (sorties brutes et lectures) et le deuxième audit de secrets qui les couvre, avant le commit des rouges :

```
docs/preuves/D357/rouges/rouge-unit.txt
docs/preuves/D357/rouges/rouge-int.txt
docs/preuves/D357/rouges/lecture-rouge-unit.txt
docs/preuves/D357/rouges/lecture-rouge-int.txt
docs/preuves/D357/audit-secrets-d357b.txt
docs/preuves/D357/tri-audit-d357b.txt
```

**Extension 3** — la déclaration des corrections de tests après les rouges, le harnais r58 aux ancres révisées (condition de la section C remplie : `verifier-mutations.py r58` rend 95 posées sur 106, onze ancres périmées par ce lot), et les pièces de la fabrication et de la découverte de `neutralize-r59.py`, avant leur commit :

```
neutralisation/neutralize-r58.py
docs/preuves/D357/corrections-tests-apres-rouges.txt
docs/preuves/D357/neutralisation/construire-r59.py
docs/preuves/D357/neutralisation/cibles-r59.txt
docs/preuves/D357/neutralisation/remplir-titres.py
docs/preuves/D357/neutralisation/titres.json
docs/preuves/D357/neutralisation/decouverte-complete.txt
docs/preuves/D357/neutralisation/decouverte-t7.txt
docs/preuves/D357/neutralisation/reancrer-r58.py
```

**Extension 4** — les pièces des campagnes (sorties masquées de `neutralize-r59.py`, `r58`, `r44`, `r56`, `r57` et de `lancer-touchees.py`, journaux de `r59` masqués, empreintes des harnais, titre de `r58`), des six portes (journaux masqués, dont les deux passes e2e), la passe D277 et le troisième audit de secrets qui couvre le tout, avant leur commit (82 chemins ; `docs/preuves/D357/rotation-secret-pin-ko.md`, `passe-d277.txt` et `controle-fin-de-lot.txt` sont déjà déclarés en section B) :

```
docs/preuves/D357/neutralisation/campagne-r44.txt
docs/preuves/D357/neutralisation/campagne-r56.txt
docs/preuves/D357/neutralisation/campagne-r57.txt
docs/preuves/D357/neutralisation/campagne-r58-passe-1.txt
docs/preuves/D357/neutralisation/campagne-r58.txt
docs/preuves/D357/neutralisation/campagne-r59.txt
docs/preuves/D357/neutralisation/empreintes-harnais.txt
docs/preuves/D357/neutralisation/r59-journaux/E-1-int-rotation.log
docs/preuves/D357/neutralisation/r59-journaux/E-2-int-rotation.log
docs/preuves/D357/neutralisation/r59-journaux/G-1-sources.log
docs/preuves/D357/neutralisation/r59-journaux/G-2-sources.log
docs/preuves/D357/neutralisation/r59-journaux/G-3-sources.log
docs/preuves/D357/neutralisation/r59-journaux/L-1-hacheur.log
docs/preuves/D357/neutralisation/r59-journaux/L-1-int-binding.log
docs/preuves/D357/neutralisation/r59-journaux/L-1-sources.log
docs/preuves/D357/neutralisation/r59-journaux/L-2-hacheur.log
docs/preuves/D357/neutralisation/r59-journaux/L-3-hacheur.log
docs/preuves/D357/neutralisation/r59-journaux/L-4-hacheur.log
docs/preuves/D357/neutralisation/r59-journaux/L-5-hacheur.log
docs/preuves/D357/neutralisation/r59-journaux/L-6-hacheur.log
docs/preuves/D357/neutralisation/r59-journaux/L-6-int-binding.log
docs/preuves/D357/neutralisation/r59-journaux/M-1-magasin.log
docs/preuves/D357/neutralisation/r59-journaux/M-2-int-binding.log
docs/preuves/D357/neutralisation/r59-journaux/M-2-magasin.log
docs/preuves/D357/neutralisation/r59-journaux/M-3-magasin.log
docs/preuves/D357/neutralisation/r59-journaux/S-1-int-binding.log
docs/preuves/D357/neutralisation/r59-journaux/S-1-service.log
docs/preuves/D357/neutralisation/r59-journaux/S-2-service.log
docs/preuves/D357/neutralisation/r59-journaux/S-3-int-emission.log
docs/preuves/D357/neutralisation/r59-journaux/S-3-service.log
docs/preuves/D357/neutralisation/r59-journaux/S-4-int-emission.log
docs/preuves/D357/neutralisation/r59-journaux/S-4-service.log
docs/preuves/D357/neutralisation/r59-journaux/S-5-int-binding.log
docs/preuves/D357/neutralisation/r59-journaux/S-5-service.log
docs/preuves/D357/neutralisation/r59-journaux/S-6-service.log
docs/preuves/D357/neutralisation/r59-journaux/T-1-int-rotation.log
docs/preuves/D357/neutralisation/r59-journaux/T-1-rotation.log
docs/preuves/D357/neutralisation/r59-journaux/T-10-int-rotation.log
docs/preuves/D357/neutralisation/r59-journaux/T-10-rotation.log
docs/preuves/D357/neutralisation/r59-journaux/T-11-int-rotation.log
docs/preuves/D357/neutralisation/r59-journaux/T-11-rotation.log
docs/preuves/D357/neutralisation/r59-journaux/T-12-int-rotation.log
docs/preuves/D357/neutralisation/r59-journaux/T-12-rotation.log
docs/preuves/D357/neutralisation/r59-journaux/T-13-rotation.log
docs/preuves/D357/neutralisation/r59-journaux/T-14-rotation.log
docs/preuves/D357/neutralisation/r59-journaux/T-2-int-rotation.log
docs/preuves/D357/neutralisation/r59-journaux/T-2-rotation.log
docs/preuves/D357/neutralisation/r59-journaux/T-3-int-rotation.log
docs/preuves/D357/neutralisation/r59-journaux/T-3-rotation.log
docs/preuves/D357/neutralisation/r59-journaux/T-4-int-rotation.log
docs/preuves/D357/neutralisation/r59-journaux/T-4-rotation.log
docs/preuves/D357/neutralisation/r59-journaux/T-5-rotation.log
docs/preuves/D357/neutralisation/r59-journaux/T-6-int-rotation.log
docs/preuves/D357/neutralisation/r59-journaux/T-6-rotation.log
docs/preuves/D357/neutralisation/r59-journaux/T-7-int-rotation.log
docs/preuves/D357/neutralisation/r59-journaux/T-7-rotation.log
docs/preuves/D357/neutralisation/r59-journaux/T-8-int-rotation.log
docs/preuves/D357/neutralisation/r59-journaux/T-8-rotation.log
docs/preuves/D357/neutralisation/r59-journaux/T-9-int-rotation.log
docs/preuves/D357/neutralisation/r59-journaux/T-9-rotation.log
docs/preuves/D357/neutralisation/r59-journaux/prevol-hacheur.log
docs/preuves/D357/neutralisation/r59-journaux/prevol-int-binding.log
docs/preuves/D357/neutralisation/r59-journaux/prevol-int-emission.log
docs/preuves/D357/neutralisation/r59-journaux/prevol-int-rotation.log
docs/preuves/D357/neutralisation/r59-journaux/prevol-magasin.log
docs/preuves/D357/neutralisation/r59-journaux/prevol-rotation.log
docs/preuves/D357/neutralisation/r59-journaux/prevol-service.log
docs/preuves/D357/neutralisation/r59-journaux/prevol-sources.log
docs/preuves/D357/neutralisation/titres-r58.py
docs/preuves/D357/neutralisation/touchees-sans-int.txt
docs/preuves/D357/portes/FIN
docs/preuves/D357/portes/_index.txt
docs/preuves/D357/portes/build.txt
docs/preuves/D357/portes/etat-machine-pendant.txt
docs/preuves/D357/portes/lint.txt
docs/preuves/D357/portes/test-e2e-passe-2.txt
docs/preuves/D357/portes/test-e2e.txt
docs/preuves/D357/portes/test-int.txt
docs/preuves/D357/portes/test.txt
docs/preuves/D357/portes/typecheck.txt
docs/preuves/D357/audit-secrets-d357c.txt
docs/preuves/D357/tri-audit-d357c.txt
```
