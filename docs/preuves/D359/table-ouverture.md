# D359 — rang 61 — table d'ouverture

Lot : **L36-4a, le portillon du personnel, par mot de passe (les écrans, premier des cinq lots d'écrans du cadrage de D358).** Dans `apps/pro` seulement : un fournisseur d'état de la couche (`StaffLayerProvider`) et une garde (`StaffGate`) posée dans `RequireProSession` pour un PRO ; la lecture de K-17 ; **un seul interrupteur de 401 `STAFF_SESSION_REQUIRED`** autour de `authedRequest` ; un classement unique des erreurs du personnel ; l'écran de connexion du personnel par mot de passe (P2) ; l'écran du **secret rendu une fois** (P-PIN) ; le changement de mot de passe, obligatoire (P3) et volontaire ; les deux sorties du menu de compte (« Verrouiller », « Quitter ce poste », P8) ; la clé du brouillon du parcours sur place devenue (compte, membre) et son effacement ; les textes FR et AR ; le client du personnel injectable, par défaut de test `enabled:false`. **Aucun écran ne permet d'allumer la couche** (M06 du cadrage) : un pro dont la couche n'est pas allumée voit l'application exactement comme aujourd'hui. **Aucune ligne d'`apps/api`, aucune migration, aucun contrat d'API neuf** (consigne, R-2). Lot de **CODE** : il compte (D283), compteur POUR MÉMOIRE **TRENTE-NEUF → QUARANTE**. Méthode **NORMALE**, forme C (les scénarios de Ko écrits AVANT le code).

## A. Le départ

- **SHA de départ** : `2441c316d446256f27331c85e445e8e22a8385ca` (clôture de D358). `HEAD` = `origin/main` après `git fetch` (les deux sur ce SHA), arbre propre (`git status --short` : 0 ligne), aucun stash (0), branche `main`.
- **Numéro** : D359, pris en lisant le registre de `ZWADJ_CONTINUITE.md` (314 lignes `| Dnnn |`, dernier : D358). Compte sur le texte APLATI des quatre fichiers d'autorité, calibré sur le cas connu : `D358` rend `[0, 4, 52, 10]` (donc le motif voit) ; `D359` rend `[0, 0, 0, 0]` ; `S-310` rend `[0, 0, 0, 0]` (`S-309` rend `[0, 1, 9, 2]`) ; caractères aplatis examinés : 4 965 176. **S-310** est le premier numéro de décision de la session (la suite de S-309, D358).
- **Reprise (consigne, § 0), relevée avant toute écriture** : rang 60 CLOS (D358, cadrage) ; compteur POUR MÉMOIRE TRENTE-NEUF ; « RANG 61 : EN ATTENTE DE CADRAGE DU RELECTEUR » (candidat : L36-4a) ; `origin/main` = `2441c31` ; arbre propre, sans stash, sur `main` : **aucun écart**. Lus : `CLAUDE.md` et `AGENTS.md` (importés), `docs/preuves/D358/cadrage.md` **en entier** (§ 0 à § 9), le bloc « ÉTAT À LA CLÔTURE DU RANG 60 » de `ZWADJ_CONTINUITE.md`, le registre (dernier : D358), DR5 (lignes 2105 à 2121), le code Pro concerné (`App.tsx`, `routes.ts`, `auth-context.tsx`, `require-pro.tsx`, `login-page.tsx`, `pro-header.tsx`, `venue-client-context.tsx`, `walkin-draft-context.tsx`, `admin-client-context.tsx`), `packages/api-client/src/staff-client.ts` et `auth-client.ts`, `packages/types/src/staff.ts`.
- **Poste à l'ouverture** (22/11/2026) : **sur secteur** (`BatteryStatus` = 2), RAM libre 4 172 Mo, `chrome` 0, `headless_shell` 0, `node` 0, Docker 29.8.0 lancé (`zwadj-db` « Up 2 days »), ports 3100, 3101, 5273 et 5274 libres. **Le NOM `STAFF_PIN_HMAC_SECRET` figure 1 fois dans `apps/api/.env`** (compte seul, aucune valeur lue) : l'API de l'e2e démarre.
- **Ce que la consigne décide** (texte complet dans `consigne.md`) : **1 a** — rang 61 = L36-4a, tel que le cadrage D358 § 6 le délimite ; ordre des lots a → b → c → d → e puis L36-3c avant tout déploiement ; méthode NORMALE, forme C ; **1 b** — S-294 à S-309 ratifiées par adoption ; **1 c** — réponses de Ko à Q1 à Q5 : (a) pas de réactivation ni de changement de rôle pour le pilote ; (a) un employé ne voit PAS les menus qu'il ne peut pas utiliser ; (a) la couche s'allume dans « Équipe » de la page Compte, sans retour ; (a) le recours d'un Manager seul est Ko, en SQL ; (a) seuls les appels au serveur comptent pour l'inactivité ; **1 d** — la rotation du secret écrira une fin de session par UNE valeur de plus de l'énumération, migration autorisée, **dans L36-3c, pas dans ce lot** ; **R-1 à R-8** (aucune porte ouverte ; aucune ligne d'`apps/api` ; secrets rendus une fois ; brouillon par (compte, membre), rouge d'abord ; un refus n'est jamais une panne ; textes FR et AR ; scénarios de Ko avant le code ; hors lot b, c, d, e, L36-3c).
- **Base de développement de Ko** : aucune lecture, aucune écriture. `test:int` travaille sur `zwadj_test` et l'e2e sur `zwadj_e2e`, jetables. **Aucun `.env` n'est lu ni modifié** (le nom du secret est COMPTÉ, sans valeur).
- **Ordre des commits de ce lot** (règle de `AGENTS.md`, D328 et D334 ; consigne, § 3) : (1) **ce fichier, SEUL** ; (2) extension 1 (les deux pièces du premier audit de secrets), SEULE ; (3) la consigne en pièce, la règle des portes (commitée AVANT toute passe), la sortie de la lecture adverse de la consigne et du cadrage contre le dépôt, les scénarios de Ko (R-7, avant le code), le premier audit de secrets et son tri — **avant tout `.md` d'autorité et avant tout code** ; (4) extension 2 (les pièces des rouges et le deuxième audit), SEULE ; (5) **les pièces des rouges** (sorties lues contre l'état d'avant, empreinte sha256 de chaque fichier de test joué) — **AVANT le premier commit de code** (D334, item 5) ; (6) le code et ses tests ; (7) le harnais `neutralize-r61.py` ; (8) les extensions suivantes, chacune en commit propre AVANT les pièces qu'elle couvre ; (9) les pièces des campagnes et des portes ; (10) les trois fichiers d'autorité, **les arbitrages de Ko en première écriture**, la table recopiée à l'identique ; (11) la sortie du contrôle de fin de lot ; push puis fetch, local = `origin/main`.
- **Règle d'arrêt** : un écart à la reprise ⇒ arrêt, et le dire (aucun écart relevé). **Un besoin serveur découvert ⇒ ARRÊT de ce point**, rapporté (R-2). Une migration devenue nécessaire ⇒ ARRÊT (DR8). Un écran qui permettrait d'allumer la couche ⇒ interdit (R-1, R-8).
- **Écrit pour ne pas se lire comme tenu** : cette table dit ce que le lot **prévoit** de toucher. Elle ne dit pas qu'une garde mord, qu'un écran masque ce qu'il doit masquer, ni que l'application est inchangée quand la couche est éteinte : chacun se **mesure** (rouge d'abord, neutralisation ensuite) et se rapporte avec ses chiffres.

## B. Les fichiers de CE lot — chemins COMPLETS

**Le portillon — logique pure, sans React** (D187 : une garde du chemin d'identité vit dans un module sans dépendance, rejouable en millisecondes) : les états de la couche, les transitions, la numérotation des lectures de K-17 (ME-12), la règle du propriétaire du brouillon, la séparation du secret et du membre (ME-1) ; le classement unique des erreurs du personnel (ME-6) ; l'enveloppeur de `authedRequest` qui observe le 401 `STAFF_SESSION_REQUIRED` (S-296) :

```
apps/pro/src/staff/staff-layer-state.ts
apps/pro/src/staff/staff-errors.ts
apps/pro/src/staff/staff-refusal.ts
```

**Le fournisseur, la garde et les écrans** (`apps/pro/src/staff/`) : le fournisseur de l'état de la couche et son crochet ; le client du personnel construit sur la session (la fabrique que `test-setup.ts` remplace par un client « couche éteinte » — S-309) ; la garde ; la connexion du personnel par mot de passe (P2) ; l'écran du secret rendu une fois (P-PIN) ; le formulaire de changement de mot de passe (P3) et la boîte de dialogue du changement volontaire ; la feuille de style :

```
apps/pro/src/staff/staff-default-client.ts
apps/pro/src/staff/staff-layer-context.tsx
apps/pro/src/staff/staff-gate.tsx
apps/pro/src/staff/staff-entry-screen.tsx
apps/pro/src/staff/staff-secret-screen.tsx
apps/pro/src/staff/staff-password-form.tsx
apps/pro/src/staff/staff-password-dialog.tsx
apps/pro/src/staff/staff.css
```

**Les fichiers EXISTANTS que le lot modifie** : le montage du fournisseur et le client injectable (`App.tsx`) ; l'observateur de refus de la session du compte commun (`auth-context.tsx`) ; la garde de la coquille, qui pose le portillon pour un PRO seulement (`require-pro.tsx`) ; le menu de compte, avec ses deux sorties quand la couche est active (`pro-header.tsx`) ; la clé du brouillon du parcours sur place (`walkin-draft-context.tsx`) ; le fichier de préparation des tests de l'app Pro (le remplacement de la fabrique par défaut) ; les deux catalogues :

```
apps/pro/src/App.tsx
apps/pro/src/auth/auth-context.tsx
apps/pro/src/auth/require-pro.tsx
apps/pro/src/shell/pro-header.tsx
apps/pro/src/dashboard/walkin-draft-context.tsx
apps/pro/src/test-setup.ts
packages/i18n/messages/fr.json
packages/i18n/messages/ar.json
```

**Les tests du lot** (écrits AVANT le code, leurs rouges versés avant le premier commit de code) — la logique pure ; le classement des erreurs ; l'enveloppeur ; le fournisseur ; la garde (`loading` n'affiche aucun enfant, `off` est l'application exacte, `unknown` n'est jamais « éteint », `locked` masque et rend inerte sans démonter) ; la connexion ; le secret rendu une fois (nulle part dans le DOM, le contexte, l'adresse, l'historique ni le stockage) ; le changement de mot de passe ; le menu (P8 : l'ordre des deux appels, K-16 d'abord) ; le brouillon (compte, membre) ; le catalogue (clés présentes en FR et en AR, aucun libellé commun avec la connexion du compte, ME-11) ; la fabrique par défaut ; les gardes de SOURCE ; un faux serveur HONNÊTE du personnel (D331) :

```
apps/pro/src/staff/staff-layer-state.test.ts
apps/pro/src/staff/staff-errors.test.ts
apps/pro/src/staff/staff-refusal.test.ts
apps/pro/src/staff/staff-layer-context.test.tsx
apps/pro/src/staff/staff-gate.test.tsx
apps/pro/src/staff/staff-entry-screen.test.tsx
apps/pro/src/staff/staff-secret-screen.test.tsx
apps/pro/src/staff/staff-password-form.test.tsx
apps/pro/src/staff/staff-session-menu.test.tsx
apps/pro/src/staff/staff-draft-owner.test.tsx
apps/pro/src/staff/staff-catalog.test.ts
apps/pro/src/staff/staff-default-client.test.ts
apps/pro/src/staff/staff-source-guard.test.ts
apps/pro/src/test-support/staff-doubles.ts
```

**L'e2e** (exigée pour ce lot : auth et concurrence, patron de `r49`) et **le harnais de neutralisation** (nommé `neutralize-<lot>.py`, D272) — neufs :

```
e2e/specs/r61-portillon-personnel.e2e.ts
neutralisation/neutralize-r61.py
```

**Les pièces de preuve de ce lot** (`docs/preuves/D359/`, exemptées du compteur par D292) :

```
docs/preuves/D359/table-ouverture.md
docs/preuves/D359/consigne.md
docs/preuves/D359/regle-portes.md
docs/preuves/D359/scenarios-ko.md
docs/preuves/D359/lecture-adverse/lecture-adverse.md
docs/preuves/D359/passe-d277.txt
docs/preuves/D359/controle-fin-de-lot.txt
```

**Les fichiers d'autorité** (écrits APRÈS la lecture adverse, l'arbitrage de Ko en première écriture, la table recopiée à l'identique) :

```
ZWADJ_CONTINUITE.md
ZWADJ_BACKLOG.md
AGENTS.md
```

## C. Fichiers CONDITIONNELS — chacun avec sa condition (le rapport dit lesquels existent)

- **Une extension de cette table** : si un fichier hors de la liste ci-dessus doit être touché, un commit propre l'ajoute ICI, avant le fichier qu'elle couvre. **Un fichier de test ou de production du lot dont le nom précis se fixe à l'écriture** (par exemple un test de plus sous `apps/pro/src/staff/`) entre par cette voie.
- **Tests EXISTANTS de `apps/pro` qui échouent parce que le montage de l'application a changé de forme** (le fournisseur neuf, l'en-tête, la garde) : **condition** — un échec relevé aux portes, déclaré avec l'empreinte avant / après ; un test n'est jamais affaibli. La consigne attend **zéro** modification d'assertion d'un test existant (R-1) : un test existant qui doit changer est un **écart** et se rapporte.
- **`apps/client/src/lib/*-guard.test.ts` et les gardes de source qui lisent les sources du Pro** (adresses, `Intl`, téléphone, couleurs) : **condition** — l'une rougit sur un fichier neuf du lot (précédent de D350 : FC-6) ; le défaut est celui du lot, il se corrige dans le lot.
- **Campagnes que le lot TOUCHE, ancres à réviser** — `neutralisation/neutralize-*.py` désignés par `lancer-touchees.py` (la copie de `docs/preuves/D354/neutralisation/`, rejouée telle quelle) : **condition** — le lanceur en désigne et une ancre est périmée par ce lot ; chaque ancre révisée est déclarée (avant / après) et la campagne rejouée EN ENTIER.
- **`docs/preuves/D359/rouges/`** (sorties brutes, lectures, scripts de jeu), **`docs/preuves/D359/neutralisation/`**, **`docs/preuves/D359/portes/`**, **`docs/preuves/D359/audit-secrets-d359*.txt`** et **`tri-audit-d359*.txt`**, **`docs/preuves/D359/lecture-adverse/`** (autres pièces), **`docs/preuves/D359/arabe-a-relire.md`** (la liste des clés arabes neuves à faire relire, R-6), **`docs/preuves/D359/mesures/`** : **condition** — elles existent quand la mesure qui les produit a eu lieu ; les noms exacts se relèvent à l'écriture et la table est étendue AVANT leur commit.
- **`docs/preuves/D359/intermittence/`** : **condition** — l'intermittence d'amorçage des tests d'intégration (« Nest can't resolve dependencies of the JwtAuthGuard … Reflector », D355) revient ; alors la trace complète de la première occurrence est versée, rien n'est commité dans la configuration.

## D. Ce que cette table NE déclare PAS

Aucun fichier d'`apps/api/`, d'`apps/client/` (sauf la condition ci-dessus : une garde de source du Client qui lit le Pro), de `packages/api-client/`, de `packages/types/`, de `packages/ui/`, aucune migration, aucun `.env`. Si l'un d'eux devient nécessaire : **arrêt**, extension de cette table dans un commit propre, ou rapport.

## Extensions de la table

### Extension 1 — les deux pièces du premier audit de secrets (D298), SEULES dans leur commit, AVANT le commit de la consigne, de la règle des portes, de la lecture adverse et des scénarios qu'il audite

```
docs/preuves/D359/audit-secrets-d359a.txt
docs/preuves/D359/tri-audit-d359a.txt
```

### Extension 2 — les pièces des rouges (sorties brutes, lectures, scripts de jeu et de lecture, la sonde de défaut de R-4) et le deuxième audit de secrets qui les couvre, SEULES dans leur commit de table, AVANT le commit des rouges

```
docs/preuves/D359/rouges/jouer-rouges.py
docs/preuves/D359/rouges/lire-rouges.py
docs/preuves/D359/rouges/sonde-r4.test.tsx
docs/preuves/D359/rouges/rouge-pro.txt
docs/preuves/D359/rouges/rouge-sonde.txt
docs/preuves/D359/rouges/lecture-rouge-pro.txt
docs/preuves/D359/rouges/lecture-des-rouges.md
docs/preuves/D359/audit-secrets-d359b.txt
docs/preuves/D359/tri-audit-d359b.txt
```

### Extension 3 — cinq fichiers que la lecture adverse (LA-14) et l'écriture des tests ont fait apparaître, SEULS dans leur commit de table, AVANT le commit du code et des tests qui les portent

`pro-venues-context.tsx` (S-312, LA-14 : la liste des salles lue au-dessus du portillon, refusée, jamais retentée), `staff-shell.tsx` (la coquille commune des écrans pleine page, sans crochet : l'écran du secret la partage sans rien importer), `staff-harness.tsx` (le montage commun des tests du portillon) et `staff-venues-gate.test.tsx` (les mesures de LA-14), `arabe-a-relire.md` (les clés arabes neuves à faire relire, R-6).

```
apps/pro/src/shell/pro-venues-context.tsx
apps/pro/src/staff/staff-shell.tsx
apps/pro/src/test-support/staff-harness.tsx
apps/pro/src/staff/staff-venues-gate.test.tsx
docs/preuves/D359/arabe-a-relire.md
```

### Extension 4 — une spec e2e EXISTANTE que la première passe des portes a désignée (condition de la section C : « un test existant qui échoue parce que le montage de l'application a changé de forme »), SEULE dans son commit de table, AVANT le commit de la spec

`e2e/specs/a5-cold-reload-vs-spa.e2e.ts` : quatre tests rouges à la première passe (« même empreinte d'appels par les deux chemins ») — K-17 est lu une fois au démarrage à froid et pas à une navigation interne ; la spec a une liste GELÉE faite pour cela (`EMPREINTE_COQUILLE`, « un appel présent à froid et absent en SPA veut dire « la coquille l'a déjà » »), vérifiée présente à froid. La correction y ajoute ce seul appel.

```
e2e/specs/a5-cold-reload-vs-spa.e2e.ts
```

### Extension 5 — les pièces des portes, des campagnes et du harnais (sorties brutes, MASQUÉES quand elles portent une suite de forme jeton), les empreintes des harnais et la déclaration des corrections de tests, SEULES dans leur commit de table, AVANT le commit des pièces ; les quatre dernières lignes sont CONDITIONNELLES (elles existent quand la mesure qui les produit a eu lieu : la passe D277, le contrôle de fin de lot, le troisième audit de secrets et son tri)

`docs/preuves/D359/portes/` : la passe finale des six portes (sur secteur, sur `5db0409`) et la première passe (rouge sur `a5` seulement, spec désignée par l'extension 4) ; `neutralisation/` : la campagne de `neutralize-r61.py` (unitaires seuls, puis complète avec le navigateur), les journaux de ses 99 cibles, les campagnes touchées (`lancer-touchees.py`) et leurs rejeux, les outils de construction du harnais (archivés comme pièces, jamais promus en instruments, D291) ; les trois sorties e2e de `portes/` et dix journaux de `r61-journaux/` portent le préfixe de masquage (en-tête qui dit ce qui a été fait, avec l'empreinte du brut).

```
docs/preuves/D359/corrections-tests-apres-rouges.txt
docs/preuves/D359/neutralisation/campagne-r61-unit.txt
docs/preuves/D359/neutralisation/campagne-r61.txt
docs/preuves/D359/neutralisation/construction/assembler.py
docs/preuves/D359/neutralisation/construction/cibles-r61.avant-titres.py
docs/preuves/D359/neutralisation/construction/cibles-r61.py
docs/preuves/D359/neutralisation/construction/controle-r2.txt
docs/preuves/D359/neutralisation/construction/decouverte-4.json
docs/preuves/D359/neutralisation/construction/decouverte-4.txt
docs/preuves/D359/neutralisation/construction/decouverte-e2e.json
docs/preuves/D359/neutralisation/construction/decouverte-e2e.txt
docs/preuves/D359/neutralisation/construction/decouverte-unit.txt
docs/preuves/D359/neutralisation/construction/decouverte.json
docs/preuves/D359/neutralisation/construction/entete.txt
docs/preuves/D359/neutralisation/construction/lire-decouverte.py
docs/preuves/D359/neutralisation/construction/mesures.txt
docs/preuves/D359/neutralisation/construction/precheck.py
docs/preuves/D359/neutralisation/construction/remplir-titres.py
docs/preuves/D359/neutralisation/empreintes-harnais.txt
docs/preuves/D359/neutralisation/r61-journaux/A-1-contexte.log
docs/preuves/D359/neutralisation/r61-journaux/A-1-garde.log
docs/preuves/D359/neutralisation/r61-journaux/A-2-contexte.log
docs/preuves/D359/neutralisation/r61-journaux/B-1-brouillon.log
docs/preuves/D359/neutralisation/r61-journaux/B-1-propriete.log
docs/preuves/D359/neutralisation/r61-journaux/B-2-propriete.log
docs/preuves/D359/neutralisation/r61-journaux/B-3-brouillon.log
docs/preuves/D359/neutralisation/r61-journaux/B-4-brouillon.log
docs/preuves/D359/neutralisation/r61-journaux/C-1-catalogue.log
docs/preuves/D359/neutralisation/r61-journaux/C-2-catalogue.log
docs/preuves/D359/neutralisation/r61-journaux/D-1-defaut.log
docs/preuves/D359/neutralisation/r61-journaux/D-2-defaut.log
docs/preuves/D359/neutralisation/r61-journaux/E-1-erreurs.log
docs/preuves/D359/neutralisation/r61-journaux/E-2-erreurs.log
docs/preuves/D359/neutralisation/r61-journaux/E-3-erreurs.log
docs/preuves/D359/neutralisation/r61-journaux/E-4-erreurs.log
docs/preuves/D359/neutralisation/r61-journaux/E-5-erreurs.log
docs/preuves/D359/neutralisation/r61-journaux/E-6-erreurs.log
docs/preuves/D359/neutralisation/r61-journaux/E-7-erreurs.log
docs/preuves/D359/neutralisation/r61-journaux/E-8-erreurs.log
docs/preuves/D359/neutralisation/r61-journaux/E-9-erreurs.log
docs/preuves/D359/neutralisation/r61-journaux/G-1-garde.log
docs/preuves/D359/neutralisation/r61-journaux/G-10-garde.log
docs/preuves/D359/neutralisation/r61-journaux/G-10-sources.log
docs/preuves/D359/neutralisation/r61-journaux/G-2-garde.log
docs/preuves/D359/neutralisation/r61-journaux/G-3-garde.log
docs/preuves/D359/neutralisation/r61-journaux/G-4-garde.log
docs/preuves/D359/neutralisation/r61-journaux/G-5-garde.log
docs/preuves/D359/neutralisation/r61-journaux/G-6-garde.log
docs/preuves/D359/neutralisation/r61-journaux/G-7-garde.log
docs/preuves/D359/neutralisation/r61-journaux/G-8-garde.log
docs/preuves/D359/neutralisation/r61-journaux/G-9-garde.log
docs/preuves/D359/neutralisation/r61-journaux/H-1-menu.log
docs/preuves/D359/neutralisation/r61-journaux/H-2-menu.log
docs/preuves/D359/neutralisation/r61-journaux/H-3-menu.log
docs/preuves/D359/neutralisation/r61-journaux/H-4-e2e-r61.log
docs/preuves/D359/neutralisation/r61-journaux/H-4-menu.log
docs/preuves/D359/neutralisation/r61-journaux/H-5-menu.log
docs/preuves/D359/neutralisation/r61-journaux/K-1-garde.log
docs/preuves/D359/neutralisation/r61-journaux/K-2-sources.log
docs/preuves/D359/neutralisation/r61-journaux/M-1-mdp.log
docs/preuves/D359/neutralisation/r61-journaux/M-2-mdp.log
docs/preuves/D359/neutralisation/r61-journaux/M-3-mdp.log
docs/preuves/D359/neutralisation/r61-journaux/M-4-mdp.log
docs/preuves/D359/neutralisation/r61-journaux/M-5-mdp.log
docs/preuves/D359/neutralisation/r61-journaux/M-6-mdp.log
docs/preuves/D359/neutralisation/r61-journaux/M-7-mdp.log
docs/preuves/D359/neutralisation/r61-journaux/M-8-mdp.log
docs/preuves/D359/neutralisation/r61-journaux/N-1-entree.log
docs/preuves/D359/neutralisation/r61-journaux/N-2-entree.log
docs/preuves/D359/neutralisation/r61-journaux/N-2-garde.log
docs/preuves/D359/neutralisation/r61-journaux/N-3-entree.log
docs/preuves/D359/neutralisation/r61-journaux/N-4-entree.log
docs/preuves/D359/neutralisation/r61-journaux/N-5-entree.log
docs/preuves/D359/neutralisation/r61-journaux/N-6-entree.log
docs/preuves/D359/neutralisation/r61-journaux/N-7-entree.log
docs/preuves/D359/neutralisation/r61-journaux/N-8-e2e-r61.log
docs/preuves/D359/neutralisation/r61-journaux/N-8-entree.log
docs/preuves/D359/neutralisation/r61-journaux/P-1-contexte.log
docs/preuves/D359/neutralisation/r61-journaux/P-10-contexte.log
docs/preuves/D359/neutralisation/r61-journaux/P-11-contexte.log
docs/preuves/D359/neutralisation/r61-journaux/P-2-contexte.log
docs/preuves/D359/neutralisation/r61-journaux/P-3-contexte.log
docs/preuves/D359/neutralisation/r61-journaux/P-4-contexte.log
docs/preuves/D359/neutralisation/r61-journaux/P-4-garde.log
docs/preuves/D359/neutralisation/r61-journaux/P-5-contexte.log
docs/preuves/D359/neutralisation/r61-journaux/P-6-contexte.log
docs/preuves/D359/neutralisation/r61-journaux/P-7-contexte.log
docs/preuves/D359/neutralisation/r61-journaux/P-8-contexte.log
docs/preuves/D359/neutralisation/r61-journaux/P-9-contexte.log
docs/preuves/D359/neutralisation/r61-journaux/R-1-refus.log
docs/preuves/D359/neutralisation/r61-journaux/R-2-refus.log
docs/preuves/D359/neutralisation/r61-journaux/R-3-refus.log
docs/preuves/D359/neutralisation/r61-journaux/R-4-refus.log
docs/preuves/D359/neutralisation/r61-journaux/S-1-etat.log
docs/preuves/D359/neutralisation/r61-journaux/S-10-etat.log
docs/preuves/D359/neutralisation/r61-journaux/S-11-etat.log
docs/preuves/D359/neutralisation/r61-journaux/S-12-etat.log
docs/preuves/D359/neutralisation/r61-journaux/S-13-etat.log
docs/preuves/D359/neutralisation/r61-journaux/S-14-etat.log
docs/preuves/D359/neutralisation/r61-journaux/S-15-etat.log
docs/preuves/D359/neutralisation/r61-journaux/S-16-etat.log
docs/preuves/D359/neutralisation/r61-journaux/S-17-etat.log
docs/preuves/D359/neutralisation/r61-journaux/S-18-etat.log
docs/preuves/D359/neutralisation/r61-journaux/S-19-etat.log
docs/preuves/D359/neutralisation/r61-journaux/S-2-etat.log
docs/preuves/D359/neutralisation/r61-journaux/S-20-etat.log
docs/preuves/D359/neutralisation/r61-journaux/S-3-etat.log
docs/preuves/D359/neutralisation/r61-journaux/S-4-etat.log
docs/preuves/D359/neutralisation/r61-journaux/S-5-etat.log
docs/preuves/D359/neutralisation/r61-journaux/S-6-etat.log
docs/preuves/D359/neutralisation/r61-journaux/S-7-etat.log
docs/preuves/D359/neutralisation/r61-journaux/S-8-etat.log
docs/preuves/D359/neutralisation/r61-journaux/S-9-etat.log
docs/preuves/D359/neutralisation/r61-journaux/V-1-e2e-r61.log
docs/preuves/D359/neutralisation/r61-journaux/V-1-liste.log
docs/preuves/D359/neutralisation/r61-journaux/V-2-liste.log
docs/preuves/D359/neutralisation/r61-journaux/V-3-liste.log
docs/preuves/D359/neutralisation/r61-journaux/W-1-secret.log
docs/preuves/D359/neutralisation/r61-journaux/W-2-secret.log
docs/preuves/D359/neutralisation/r61-journaux/W-2-sources.log
docs/preuves/D359/neutralisation/r61-journaux/W-3-secret.log
docs/preuves/D359/neutralisation/r61-journaux/W-4-secret.log
docs/preuves/D359/neutralisation/r61-journaux/W-5-sources.log
docs/preuves/D359/neutralisation/r61-journaux/X-1-e2e-r61.log
docs/preuves/D359/neutralisation/r61-journaux/X-2-e2e-r61.log
docs/preuves/D359/neutralisation/r61-journaux/X-3-e2e-r61.log
docs/preuves/D359/neutralisation/r61-journaux/X-4-e2e-r61.log
docs/preuves/D359/neutralisation/r61-journaux/prevol-brouillon.log
docs/preuves/D359/neutralisation/r61-journaux/prevol-catalogue.log
docs/preuves/D359/neutralisation/r61-journaux/prevol-contexte.log
docs/preuves/D359/neutralisation/r61-journaux/prevol-defaut.log
docs/preuves/D359/neutralisation/r61-journaux/prevol-e2e-r61.log
docs/preuves/D359/neutralisation/r61-journaux/prevol-entree.log
docs/preuves/D359/neutralisation/r61-journaux/prevol-erreurs.log
docs/preuves/D359/neutralisation/r61-journaux/prevol-etat.log
docs/preuves/D359/neutralisation/r61-journaux/prevol-garde.log
docs/preuves/D359/neutralisation/r61-journaux/prevol-liste.log
docs/preuves/D359/neutralisation/r61-journaux/prevol-mdp.log
docs/preuves/D359/neutralisation/r61-journaux/prevol-menu.log
docs/preuves/D359/neutralisation/r61-journaux/prevol-propriete.log
docs/preuves/D359/neutralisation/r61-journaux/prevol-refus.log
docs/preuves/D359/neutralisation/r61-journaux/prevol-secret.log
docs/preuves/D359/neutralisation/r61-journaux/prevol-sources.log
docs/preuves/D359/neutralisation/touchees/adm2-e2e.log
docs/preuves/D359/neutralisation/touchees/neutralize-act-plafonds.py.log
docs/preuves/D359/neutralisation/touchees/neutralize-fc5.py.log
docs/preuves/D359/neutralisation/touchees/neutralize-r29.py.log
docs/preuves/D359/neutralisation/touchees/neutralize-r33.py.log
docs/preuves/D359/neutralisation/touchees/neutralize-r37.py.log
docs/preuves/D359/neutralisation/touchees/neutralize-r38.py.log
docs/preuves/D359/neutralisation/touchees/neutralize-r39.py.log
docs/preuves/D359/neutralisation/touchees/neutralize-r47.py.log
docs/preuves/D359/neutralisation/touchees/neutralize-r58.py.log
docs/preuves/D359/neutralisation/touchees/neutralize-solid-s7.py.log
docs/preuves/D359/neutralisation/touchees/rejeu-r37.log
docs/preuves/D359/neutralisation/touchees/rejeu-r47.log
docs/preuves/D359/portes/FIN
docs/preuves/D359/portes/_index.txt
docs/preuves/D359/portes/build.txt
docs/preuves/D359/portes/code-de-sortie.txt
docs/preuves/D359/portes/etat-machine-pendant.txt
docs/preuves/D359/portes/lint.txt
docs/preuves/D359/portes/passe-1-_index.txt
docs/preuves/D359/portes/passe-1-etat-machine-pendant.txt
docs/preuves/D359/portes/passe-1-test-e2e.txt
docs/preuves/D359/portes/passe-1-test-int.txt
docs/preuves/D359/portes/passe-1-test.txt
docs/preuves/D359/portes/test-e2e-passe-2.txt
docs/preuves/D359/portes/test-e2e.txt
docs/preuves/D359/portes/test-int.txt
docs/preuves/D359/portes/test.txt
docs/preuves/D359/portes/typecheck.txt

# conditionnels (la condition est écrite ci-dessus)
docs/preuves/D359/passe-d277.txt
docs/preuves/D359/controle-fin-de-lot.txt
docs/preuves/D359/audit-secrets-d359c.txt
docs/preuves/D359/tri-audit-d359c.txt
```

### Extension 6 — ⛔ ÉCART DÉCLARÉ : deux harnais EXISTANTS que le lot a ré-ancrés, déclarés APRÈS leur commit (`03c3165`)

La section C de cette table les couvrait par une CONDITION (« campagnes que le lot TOUCHE, ancres à réviser — `neutralisation/neutralize-*.py` désignés par `lancer-touchees.py` »), jamais par un chemin complet ; or la règle de `AGENTS.md` (D328) veut des **chemins COMPLETS**, une extension en commit propre **avant** le fichier qu'elle couvre. Le contrôle de fin de lot l'a relevé : `neutralize-r37.py` et `neutralize-r47.py` ont été commités (`03c3165`) sans extension. Cette extension les déclare **après coup** ; `git` le prouve et le contrôle de fin de lot le rapporte comme un écart (il ne l'efface pas). Les commits poussés ne se réécrivent pas ; ici ils n'étaient pas encore poussés, mais les hachés cités par les fichiers d'autorité l'étaient déjà.

```
neutralisation/neutralize-r37.py
neutralisation/neutralize-r47.py
```
