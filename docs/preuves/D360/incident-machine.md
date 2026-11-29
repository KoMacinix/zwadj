# D360 — rang 62 — l'INCIDENT MACHINE : le poste de Ko réinitialisé entre l'arrêt sur batterie (26/11/2026) et la reprise (28/11/2026)

## 1. Ce qui s'est passé (déclaration de Ko, consigne de reprise du 28/11/2026, consignée telle quelle)

Après l'arrêt sur batterie, « Docker/WSL ne répondait plus » ; Ko a **réinitialisé Windows** (fichiers gardés, programmes retirés), puis réinstallé l'outillage et relancé la base : `docker compose up -d` (le conteneur `zwadj-db`, `postgres:18`, **sur un volume `zwadj_zwadj_pgdata` NEUF**), `pnpm install --frozen-lockfile`, `pnpm --filter @zwadj/e2e install:browsers`, puis, **sur SA base**, `pnpm --filter @zwadj/api prisma:deploy` et `db:seed`, sans erreur. Les fichiers `.env` d'`apps/api`, `apps/pro` et `apps/client` sont présents.

**Cette session n'a rien écrit sur la base de développement de Ko** (ni lecture, ni écriture). `test:int` travaille sur `zwadj_test` et l'e2e sur `zwadj_e2e`, jetables.

## 2. Ce qui a été réinstallé — RELEVÉ par la session le 28/11/2026 à 23:41 (heure du poste), avant toute écriture

| outil | avant (relevé le 26/11/2026 à l'ouverture du lot) | après la réinstallation |
|---|---|---|
| Node | 22.14.0 | **22.23.5** (`.nvmrc` = `22`) |
| pnpm | 10.34.4 (installé par npm, `AppData\Roaming\npm`) | 10.34.4 (par corepack, `C:\Program Files\nodejs`) |
| Python | 3.14.3 | **3.15.2** (Python Install Manager) |
| Git | 2.5x (non relevé à l'ouverture) | **2.56.1** ; `core.autocrlf` = `true` |
| Docker | 29.8.0 | **29.9.3** ; `zwadj-db` « Up », `postgres:18` |
| Playwright (`@playwright/test`) | 1.50.1 | 1.50.1 (le fichier de verrouillage ne change pas) |
| vitest | 3.2.7 | 3.2.7 |

**État machine à la reprise** : SECTEUR (`BatteryStatus` = 2, charge 100 %), RAM libre 5 826 Mo, `chrome` 0, `headless_shell` 0, `node` 0, ports 3100, 3101, 5273 et 5274 libres. **Le NOM `STAFF_PIN_HMAC_SECRET` figure 1 fois dans `apps/api/.env`** (compté, sans valeur).

**État du dépôt à la reprise, conforme à l'attendu** : `HEAD` = `6f821bf`, 5 commits en avance sur `origin/main` = `56f9f2e` ; modifiés non commités : 4 tests d'`apps/pro/src/staff/`, `test-support/staff-doubles.ts` (5 fichiers sous `apps/pro/src`, la lecture que la session fait du « 5 » de la consigne) et `e2e/specs/r61-portillon-personnel.e2e.ts` ; non suivis : `staff-lock.test.tsx`, `staff-pin-input.test.ts`, `staff-pin-screen.test.tsx`, `e2e/specs/r62-pin-verrouillage.e2e.ts`, `docs/preuves/D360/{arabe-a-relire.md, masquage/, rouges/}` ; aucun stash ; **aucun autre fichier suivi n'apparaît modifié** (`git status`), ni avec des fins de ligne changées (git ne voit aucun changement de contenu) ; les empreintes sha256 des 10 fichiers de test et d'aide joués le 26/11 sont **identiques** (10 sur 10).

## 3. Ce qui a été perdu

1. **Le code de production du lot, préparé hors dépôt le 26/11/2026** (dossier temporaire de la session : la règle de saisie du PIN, l'écran du PIN, le script d'application des modifications, le jeu de cibles du harnais et son assembleur) : le dossier était **vide** à la reprise (relevé). Il est **réécrit** depuis la lecture adverse (LB-13 à LB-21), les tests et le cadrage de D358, et n'entre dans l'arbre qu'APRÈS le commit des rouges (consigne de reprise, point 1).
2. **La base de développement de Ko** : le volume de l'ancienne installation n'est plus attaché ; la base actuelle est neuve, migrée et semée par Ko (déclaration de Ko — la session ne l'a pas lue).
3. **Le journal système de l'ancienne installation de Windows** (événements de mise en veille, de reprise et d'alimentation) : `C:\Windows.old` ne garde que `Users` ; le journal `System` actuel commence le 28/11/2026 à 10:34. C'est la pièce qui aurait départagé les deux pistes du blocage de la première sonde (`rouges/blocage-sonde-1.md` : cause **non établie**).
4. **Ce qui a survécu et a servi** : les journaux de Docker de l'ancienne installation (`C:\Windows.old\Users\<utilisateur masqué>\AppData\Local\Docker\log\host\`), qui montrent l'arrêt de son battement à 11:31:13 le 26/11.

## 4. Les différences MESURÉES dues au poste neuf

- **Les rouges unitaires** : rejoués sur le poste réinstallé, **les 59 mêmes échecs, de la même classe, sur les mêmes 10 empreintes** (`rouges/comparaison-rouges.md`). Seul écart : une occurrence masquée de moins (le chemin de `pnpm` ne passe plus par le profil de l'utilisateur).
- **Les durées** (audit de secrets 75 min puis 37 min ; rouges 46 s puis 28 s) : **non comparables** (D290 — la première passe n'a pas d'état machine relevé, l'outillage diffère) ; elles ne sont **pas** des mesures et n'entrent dans aucune décision.
- **La sonde de K-17** : sur le poste neuf, les trois serveurs de l'e2e ont démarré en 50 s environ (surveillés), la sonde a ROUGI comme attendu (`rouges/lecture-rouge-sonde.txt`).
- **Les fins de ligne de l'arbre de travail** : 608 fichiers sous `apps/` en CRLF, 67 en LF (relevé `git ls-files --eol`) ; **pas de relevé d'avant à comparer** — c'est un état, pas une différence.

## 5. Ce qui reste à faire à cause de l'incident (backlog)

- **La montée de Node 22 vers une version plus récente** : un lot DÉDIÉ, avant le lancement, pas maintenant (consigne de reprise, point 5).
