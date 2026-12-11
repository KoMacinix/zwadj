# D381 — rang 83 — table d'ouverture

Lot : **la campagne `neutralisation/neutralize-r45.py` mord ses quatre gardes** : retirer la réparation de D343 (`connection: close` de l'appel commun `appelHttp`) ou faire contourner l'appel commun par `postJson` fait rougir une spec, lue par l'appel `expect` (D323). Lot de CODE DE TEST (il compte, D283) : compteur POUR MÉMOIRE SOIXANTE → SOIXANTE ET UN. Entrée de backlog traitée : « `r45` MORD 1 GARDE SUR 4 » (D376, annotée D377).

## A. Le départ
- **SHA de départ** : `0f011bf4f9b7b6ba102f2368851fa471821a5838` ; `origin/main` identique (vérifié après `git fetch`) ; branche `main` ; arbre propre ; 0 stash.
- **Numéro** : D381, pris en LISANT le registre (dernière ligne `^| D[0-9]+ |` : D380).
- **Poste à l'ouverture** (10/12/2026) : SECTEUR (`BatteryStatus` 2), RAM libre ≈ 6,3 Go, `chrome` 0, `headless_shell` 0, `node` 0 ; Docker Desktop et `zwadj-db` en marche (« Up 42 hours »), non démarrés par la session ; ports 3100, 3101, 5273, 3000, 3001, 5173 libres.
- **Périmètre du rang 82 vérifié** (`git diff --name-only 257e5f0..0f011bf`, hors `docs/preuves/`) : les trois `.md` d'autorité, `apps/pro/src/account/account-settings-page.test.tsx`, `apps/client/src/components/account/account-settings-view.test.tsx` — aucune ligne de production, `test-setup.ts` intact : conforme à la consigne.
- **Ce que la consigne décide** (verbatim : `docs/preuves/D381/consigne.md`) : R-1 mesurer d'abord (la campagne rejouée en entier, puis POURQUOI par la mesure), R-2 la correction est dans la spec de garde ou dans les cibles du harnais, jamais dans `e2e/fixtures/harness.ts` ni `e2e/playwright.config.ts` ; aucune nouvelle tentative, aucun délai allongé, aucun test ignoré ; R-3 la preuve ; R-4 arrêt si la réparation de D343 ne tient pas pour `postJson` sans mutation ; R-5 hors lot.
- **Règle d'arrêt** : un fichier de production, `e2e/fixtures/harness.ts`, `e2e/playwright.config.ts`, `apps/` ou `packages/` à modifier, une migration, un contrat ⇒ ARRÊT ; un `ECONNRESET` sans mutation ⇒ ARRÊT (R-4) ; sur batterie ⇒ aucune commande du lot ; un fichier hors de cette table au diff ⇒ arrêt, extension déclarée dans un commit SEUL, AVANT le commit du fichier qu'elle couvre (D328, item 4).
- **Ordre des commits** : (1) ce fichier, SEUL ; (2) la consigne en pièce ; (3) la lecture adverse ; (4) la règle de la mesure ; (5) la mesure d'avant (R-1), versée AVANT tout commit de test modifié ; (6) la règle des portes ; (7) le ou les fichiers de test/harnais modifiés ; (8) les pièces d'après ; (9) le contrôle de fin de lot, JOUÉ UNE PREMIÈRE FOIS avant les écritures de clôture ; (10) les écritures d'autorité (l'arbitrage de Ko en première écriture) ; (11) le contrôle de fin de lot, rendu avec ses résultats.

## B. Les fichiers de CE lot — chemins COMPLETS
```
docs/preuves/D381/table-ouverture.md
docs/preuves/D381/consigne.md
docs/preuves/D381/lecture-adverse/lecture-adverse.md
docs/preuves/D381/regle-mesure.md
docs/preuves/D381/regle-portes.md
ZWADJ_CONTINUITE.md
ZWADJ_BACKLOG.md
AGENTS.md
```
Les pièces de mesure, les journaux de neutralisation et des portes, les audits et le contrôle de fin de lot entrent en extensions, chacune nommée par son chemin COMPLET et déclarée AVANT son commit (un préfixe ne compare rien).

## C. Conditionnels — modifiés SEULEMENT si la mesure R-1 le commande, chacun nommé en extension seule avant sa modification
- `e2e/specs/d265-socket-perimee.e2e.ts` : la spec de garde (le test `postJson`).
- `neutralisation/neutralize-r45.py` : les cibles et le lecteur du harnais.
- Un fichier de spec neuf sous `e2e/specs/` (garde de SOURCE, R-2) : son chemin complet sera déclaré en extension avant sa création.
- Interdits, jamais au diff : `e2e/fixtures/harness.ts`, `e2e/playwright.config.ts`, tout fichier sous `apps/` et `packages/`, `test-setup.ts`, toute migration.

## D. Écrit pour ne pas se lire comme tenu
Cette table dit ce que le lot **prévoit** de toucher. Elle ne dit ni qu'une garde mord ni qu'une mesure a eu lieu, ni que l'hypothèse de D376 (« le test `postJson` poste un corps, le test `apiCall` non ») est la cause : elle se met à l'épreuve (R-1).

## E. Extension 1 (déclarée AVANT le commit des fichiers qu'elle couvre : la mesure d'avant, R-1). Chemins COMPLETS :
```
docs/preuves/D381/mesure-avant/etat-machine.txt
docs/preuves/D381/mesure-avant/campagne-r45-avant.txt
docs/preuves/D381/mesure-avant/campagne-r45-avant-empreintes.txt
docs/preuves/D381/mesure-avant/non-mute-x3.txt
docs/preuves/D381/mesure-avant/matrice/bras.mjs
docs/preuves/D381/mesure-avant/matrice/matrice.repro.ts
docs/preuves/D381/mesure-avant/matrice/repro.config.ts
docs/preuves/D381/mesure-avant/matrice/lancer.sh
docs/preuves/D381/mesure-avant/matrice/matrice-sortie.txt
docs/preuves/D381/mesure-avant/matrice/matrice-empreintes.txt
docs/preuves/D381/mesure-avant/conclusion.md
```
Les pièces `matrice/` sont archivées comme preuve, jamais promues en instrument (D291).

## F. Extension 2 (déclarée AVANT le commit des fichiers qu'elle couvre : l'audit de secrets « a » et son tri, sortis après l'extension 1). Chemins COMPLETS :
```
docs/preuves/D381/audit-secrets-d381a.txt
docs/preuves/D381/tri-audit-d381a.txt
```

## G. Extension 3 (déclarée AVANT la modification du fichier qu'elle couvre : la spec de garde, condition C de la section C, la mesure d'avant l'a commandée). Chemin COMPLET :
```
e2e/specs/d265-socket-perimee.e2e.ts
```

## H. Extension 4 (déclarée AVANT le commit des fichiers qu'elle couvre : l'épreuve sur le vrai harnais et l'essai « simultané » de la spec). Chemins COMPLETS :
```
docs/preuves/D381/mesure-avant/reel/reel.repro.ts
docs/preuves/D381/mesure-avant/reel/repro.config.ts
docs/preuves/D381/mesure-avant/reel/lancer-reel.py
docs/preuves/D381/mesure-avant/reel/reel-sortie.txt
docs/preuves/D381/mesure-avant/reel/reel-empreintes.txt
docs/preuves/D381/mesure-apres/essai-1-simultane.txt
docs/preuves/D381/mesure-apres/essai-1-simultane-empreintes.txt
```
Les pièces `reel/` sont archivées comme preuve, jamais promues en instrument (D291). `mesure-apres/essai-1-simultane.txt` est la campagne M4 jouée sur le premier essai de la spec modifiée (R45-1, R45-2 `SANS-TITRE`, R45-4 `VERT` : l'essai n'a pas tenu).

## I. Extension 5 (déclarée AVANT la modification du fichier qu'elle couvre : le harnais de la campagne, condition C de la section C — la cible R45-4 doit être lue par une garde de SOURCE, dont la cause n'est pas `ECONNRESET`, et le lecteur doit lire une cause PAR titre). Chemin COMPLET :
```
neutralisation/neutralize-r45.py
```

## J. Extension 6 (déclarée AVANT le commit des fichiers qu'elle couvre : les pièces d'après, les audits (b) à (d), les portes, le contrôle de fin de lot et l'outil qui le joue). Chemins COMPLETS :
```
docs/preuves/D381/mesure-apres/campagne-r45-apres.txt
docs/preuves/D381/mesure-apres/campagne-r45-apres-empreintes.txt
docs/preuves/D381/mesure-apres/non-mute-x3-apres.txt
docs/preuves/D381/mesure-apres/conclusion.md
docs/preuves/D381/outils/controle-fin-de-lot.sh
docs/preuves/D381/audit-secrets-d381b.txt
docs/preuves/D381/tri-audit-d381b.txt
docs/preuves/D381/audit-secrets-d381c.txt
docs/preuves/D381/tri-audit-d381c.txt
docs/preuves/D381/audit-secrets-d381d.txt
docs/preuves/D381/tri-audit-d381d.txt
docs/preuves/D381/portes/_index.txt
docs/preuves/D381/portes/etat-machine-pendant.txt
docs/preuves/D381/portes/typecheck.txt
docs/preuves/D381/portes/lint.txt
docs/preuves/D381/portes/test.txt
docs/preuves/D381/portes/build.txt
docs/preuves/D381/portes/test-int.txt
docs/preuves/D381/portes/test-e2e.txt
docs/preuves/D381/portes/test-e2e-2.txt
docs/preuves/D381/portes/campagnes-touchees.txt
docs/preuves/D381/controle-fin-de-lot-avant-clotures.txt
docs/preuves/D381/controle-fin-de-lot.txt
```
Conditionnels (existent seulement si leur condition est remplie ; le rapport dit lesquels) : `docs/preuves/D381/portes/test-rejeu.txt` et `docs/preuves/D381/portes/lecture-test-rouge.md` (seulement si une porte rougit).
