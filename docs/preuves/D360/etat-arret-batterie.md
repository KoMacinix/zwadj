# D360 — rang 62 — NOTE D'ARRÊT : le lot est INTERROMPU À MI-PARCOURS, le poste est passé sur BATTERIE

Écrite le 26/11/2026 à 21:5x (horloge du poste), **dans un fichier**, parce qu'une décision ou un état qui n'existent que dans le fil disparaissent avec lui (D276). **Ce lot n'est ni clos, ni livré, ni certifié, et aucun `.md` d'autorité n'a été écrit pour lui.**

## 1. Pourquoi l'arrêt

- À l'ouverture (≈ 10:00) le poste était **sur secteur** (`BatteryStatus` = 2). À la reprise de la session, **dix heures plus tard sur l'horloge** (les processus de la sonde affichent un départ à 11:30 et rien ne les avait fait avancer jusqu'à 21:55), le poste est **sur BATTERIE** (`BatteryStatus` = 1, charge 45 %, en décharge). **R-9 de D340** : « une session qui trouve le poste sur batterie au moment des portes de clôture ne les lance pas : elle s'arrête et le dit » ; la règle des portes de ce lot (`regle-portes.md`, § 2.2) l'étend aux campagnes et à toute mesure. **Rien n'a été lancé sur batterie.**
- **La sonde contraire sur la chaîne réelle** (navigateur + API + base jetable) avait été lancée à 11:30 ; elle est restée **bloquée** : seule l'API écoutait (port 3101), ni le client (3100) ni le Pro (5273) n'avaient démarré. **La cause n'est PAS établie** (mise en veille du poste pendant l'attente ? démarrage des serveurs de développement bloqué ?) : c'est une inférence qu'elle tient à l'attente de dix heures, pas une mesure. La pile a été arrêtée à la main (python, playwright, nest, API), le spec temporaire `e2e/specs/zz-r62-sonde-k17-contraire.e2e.ts` **supprimé** (vérifié : absent, absent de `git status`). **Aucune sortie de la sonde n'existe** : `rouges/rouge-sonde.txt` **n'existe pas**.
- Une **seconde** observation de l'état machine, faite à l'ouverture de la reprise : Chrome (le navigateur de Ko) est ouvert (`chrome` > 0). Ce n'est pas une règle de ce lot (elle ne vaut que pour une certification) ; elle est notée parce qu'elle change la RAM libre (2 337 Mo relevés à 21:55).

## 2. Où en est le lot, fait par fait

**Commits (locaux, NON poussés)**, dans l'ordre exigé par `AGENTS.md` :

1. `3076482` — la table d'ouverture, SEULE ;
2. `c49bc15` — extension 1 de la table, SEULE ;
3. `900b2e7` — la consigne, la règle des portes, la lecture adverse, les scénarios de Ko, le premier audit de secrets (6 788 fichiers audités, 7 123 contextes, 75 min) et son tri (8 alertes absentes de la sortie précédente, **toutes** des échos du tri de D359, aucune dans les pièces de ce lot) ;
4. `ad6c72d` — extension 2 de la table, SEULE (annonce les pièces des rouges et de cette note).

**Rouges unitaires : JOUÉS** (famille « pro », vitest 3.2.7, 46 s, code 1) contre l'arbre SANS aucun fichier de production du lot : **7 fichiers en échec, 59 tests en échec sur 157 (98 passés), 1 fichier tombé à la collecte** (`staff-pin-input.test.ts`, import introuvable). Classes de la première ligne de chaque échec (lues par `rouges/lire-rouges.py`, calibré sur les deux sorties connues de D355) : **TypeError 38, AssertionError 15, Error 6** (les 6 `Error` sont ceux de la garde de source, qui lit un fichier de production qui n'existe pas). **Les prédictions de `regle-portes.md` § 1 sont contredites sur trois points, dits ici** : (a) `staff-lock.test.tsx` ne tombe PAS à la collecte, ses tests tournent et lèvent un `TypeError` (le catalogue n'a pas la clé `staff.ui.pin`) ; (b) le test S-310 réécrit de `staff-entry-screen.test.tsx` rougit par `TypeError`, non par `AssertionError`, pour la même raison ; (c) pour le désordre des réponses de `staff-layer-state.test.ts`, 1 test sur 2 du bloc « même état » rougit par `AssertionError` et l'autre par `TypeError` (`isLockedState` n'est pas exporté). Les trois rouges de DÉFAUT annoncés tiennent : ME-4 (l'époque n'avance pas : **2 `AssertionError`**) et « une lecture qui n'apporte rien rend un état NEUF » (**1 `AssertionError`**). Pièces dans l'arbre de travail, **non commitées** : `rouges/rouge-pro.txt` (MASQUÉ : 16 occurrences du nom d'utilisateur remplacées, 7 545 lignes parcourues, 0 restante), `rouges/lecture-rouge-pro.txt`, `rouges/jouer-rouges.py`, `rouges/lire-rouges.py`, `masquage/masquer-utilisateur.py` (calibré à deux bras : 4 positifs, 5 négatifs).

**Rouge de la limite 2 (la sonde contraire de K-17) : NON JOUÉ.** Le fichier `rouges/sonde-k17-contraire.e2e.ts` est écrit (attendu CONTRAIRE : après onze minutes d'inactivité, K-17 rend ENCORE le membre ; rouge attendu par `expect(received).toBe(expected)`). **Tant qu'il n'a pas rougi sur la chaîne réelle, le fait « K-17 ne rend aucun membre après dix minutes » reste LU, pas joué.**

**Écrits, non commités, non mesurés** (empreintes sha256 relevées à 21:56, celles des sept tests qui ont été joués sont **identiques** à celles de l'en-tête de `rouge-pro.txt`) :

| fichier | état | sha256 (octets de l'arbre de travail) |
|---|---|---|
| `apps/pro/src/staff/staff-pin-input.test.ts` | neuf | `f46d430c02811d6099d6e6e7121ff0ac68adf1a6abb900066011e21dd9264a20` |
| `apps/pro/src/staff/staff-pin-screen.test.tsx` | neuf | `e0bcd424f7642606eb6a0bab85821b029426f5897f0141ea503f1da2643d1ec6` |
| `apps/pro/src/staff/staff-lock.test.tsx` | neuf | `f3be462cf4efaff8b9e4244cc9415af09c165e872afa49f3f1b0b311bc827828` |
| `apps/pro/src/staff/staff-layer-state.test.ts` | modifié (cas ajoutés) | `755d1a1dc7e723d78dac031dde92d5c553fac74cecd42682bbfe7eda6dbad609` |
| `apps/pro/src/staff/staff-layer-context.test.tsx` | modifié (cas ajoutés) | `a1d108749b109bd52a1bae95bffb4499b323d5b5400d225427c9eef5300c06a1` |
| `apps/pro/src/staff/staff-entry-screen.test.tsx` | modifié (le test S-310 réécrit) | `6be8c545d3eaaa742016cdf44503186be45e03e702f25106282bc47d6faf9159` |
| `apps/pro/src/staff/staff-source-guard.test.ts` | modifié (la règle de la minuterie, le champ du PIN) | `63f73c900b598c5b14d0fb18758274790663ab515a06e0215f62c2d5ee60596d` |
| `apps/pro/src/test-support/staff-doubles.ts` | modifié (K-23, compteur d'échecs, état copié à l'appel) | `18fb3c5dc298eeed3b3bbe7e9c580b87795fb00104d022820e6b23d8d4b2db6f` |
| `e2e/specs/r62-pin-verrouillage.e2e.ts` | neuf (5 tests) | `34609b671b99887f6dd8824626d7db13f7bc249fa670ad10859f71d79291e4e7` |
| `e2e/specs/r61-portillon-personnel.e2e.ts` | modifié (un poste reconnu passe par « Me connecter avec mon mot de passe ») | `159ef40721a53a573ffaa0cec88c29c6e4fe19c5b7dfabcaf2b67d550e0613c6` |
| `docs/preuves/D360/arabe-a-relire.md` | neuf (13 clés arabes à relire) | non relevée (le fichier peut encore bouger) |

**⚠ Le « sha256 » de `staff-lock.test.tsx` ci-dessus est celui du fichier TEL QU'IL A ÉTÉ JOUÉ** ; deux corrections de son texte (une attente `laisseRepondre` dans le test ME-12, un test « une seule lecture pour visibilité + focus ») ont été faites AVANT le jeu, et aucune depuis (empreinte identique).

**Le code de production : NON ÉCRIT DANS L'ARBRE.** Il est PRÊT hors dépôt, dans le dossier de travail de la session (`…\scratchpad\code\` : `staff-pin-input.ts`, `staff-pin-screen.tsx`, `appliquer-code.py` qui modifie l'état pur, le fournisseur, l'écran d'identification, la garde, la feuille de style et les deux catalogues, `r62-cibles.py` (≈ 70 cibles) et `assembler-r62.py` qui produit `neutralisation/neutralize-r62.py`). **Ce dossier est un dossier temporaire de la session : il peut être vidé** (redémarrage, nettoyage). Il n'est pas versé ici parce que le versement du code avant le commit des rouges briserait l'ordre exigé (D334, item 5) ; **s'il disparaît, le code se réécrit depuis `lecture-adverse.md` (LB-13 à LB-21), les tests ci-dessus et le cadrage D358.**

## 3. Ce qu'il reste à faire, dans l'ordre (une session sur secteur)

1. **Brancher le poste sur secteur** ; vérifier `BatteryStatus` = 2, RAM libre, Docker, ports 3100, 3101, 5273 et 5274 libres.
2. **Jouer la sonde contraire** (`python3 docs/preuves/D360/rouges/jouer-rouges.py <dossier hors dépôt> rouge sonde`) ; la lire (D323 : l'appel `expect` avec l'attendu et le reçu) ; la verser MASQUÉE. **Si elle ne rougit pas : défaut du SERVEUR, arrêt de ce point, rapport (R-2).**
3. **Deuxième audit de secrets** (`audit-secrets-d360b.txt`, ≈ 75 min à la mesure d'aujourd'hui) ; tri ; **commit des pièces des rouges** (celles de la table, extension 2) — **AVANT** tout commit de code.
4. Écrire le code (`appliquer-code.py`), les tests passent ; commit du code et des tests ; puis `neutralize-r62.py` (découverte des titres, puis campagne entière), `lancer-touchees.py 56f9f2e` (déclarer chaque harnais désigné par son chemin complet avant son commit), les **six portes** par le pilote de D340, **deux passes e2e**, troisième audit de secrets, fichiers d'autorité (arbitrage de Ko en première écriture), contrôle de fin de lot, push, fetch.
5. Prévoir l'**ajustement des tests existants du lot a** que le lot b rend faux par construction (un poste reconnu rend le choix du membre, plus le mot de passe) : `staff-gate.test.tsx`, `staff-draft-owner.test.tsx`, `staff-session-menu.test.tsx` et d'autres, relevés aux portes, chacun déclaré (empreinte avant / après) et jamais affaibli.

## 4. Ce que cette note ne dit PAS

Elle ne dit pas que le code marche : **il n'a jamais été exécuté**. Elle ne dit pas que les rouges prouvent une garde : ce sont des rouges d'ABSENCE (sauf trois) ; la morsure vient de `neutralize-r62.py`, qui n'existe pas encore. Elle ne dit pas que la sonde du serveur a rougi : elle ne l'a pas été.

## 5. Ce que cette note a de particulier pour l'audit de secrets (D298, D299)

Elle est commitée **SEULE, avant le deuxième audit scellé**, parce que l'état d'un lot interrompu ne doit pas dormir dans le fil (D276) et que l'audit scellé dure environ 75 minutes sur un poste qui ne doit pas être chargé sur batterie. **Relue à la main avant le commit** : elle ne porte que des empreintes sha256, des SHA de commits, des noms de fichiers, des numéros de ports et des comptes ; **aucune valeur d'un journal, aucun jeton, aucun nom d'utilisateur** (recherche du nom d'utilisateur du poste dans ce fichier : 0 occurrence). Le deuxième audit scellé la couvrira avec les autres pièces ; il n'a pas eu lieu.
