# D373 — rang 75 — table d'ouverture

Lot : **OUTILLAGE — l'audit de secrets ne relance plus une recherche par alerte.** Un cache en mémoire dans `contextes_de()` de `neutralisation/audit-secrets.py` (valeur → résultat de la recherche `git grep`, pour la durée d'UNE exécution), un bras de calibration neuf (« contextes ») qui le garde sur ses deux bras, et le harnais qui prouve que ce bras mord. Entrée du backlog : « Report du 06/12/2026 — l'audit de secrets, constaté pendant le rang 74 (D372) ».

## A. Le départ

- **SHA de départ** : `1d9630390b798dc558defc2e63a3ef1d5a80d9a5` (clôture de D372). `HEAD` = `origin/main` après `git fetch` (les deux sur ce SHA), arbre propre (`git status --short` : 0 ligne), 0 stash, branche `main`.
- **Numéro** : D373, pris en lisant le registre de `ZWADJ_CONTINUITE.md` (dernière ligne `^| D[0-9]+ |` : D372).
- **Reprise (consigne, § 0), relevée avant toute écriture** : rang 74 CLOS SUR LE CODE (D372) ; compteur POUR MÉMOIRE CINQUANTE-DEUX ; « RANG 75 : EN ATTENTE DE CADRAGE DU RELECTEUR » ; `origin/main` = `1d96303` ; aucun écart. ⚠ Le fichier `claude/rang75-message.md` que la consigne nomme (le texte de MFA-2) **n'existe ni dans le dépôt ni sur ce disque** : ce lot n'en a pas l'usage (le relecteur le redonnera, consigne 1 c).
- **Poste à l'ouverture** (07/12/2026) : sur secteur (Win32_Battery `BatteryStatus` = 2, charge 100 %), RAM libre 6 477 Mo sur 16 095, `chrome` 0, `headless_shell` 0, `zwadj-db` « Up 8 days », Docker 29.9.3, Node 22.23.5, pnpm 10.34.4, Python 3.15.2, git 2.56.1 ; ports 3100, 3101, 5273, 5274 libres.
- **Ce que la consigne décide** (texte complet dans `consigne.md`) : **1 a** — rang 75 = le cache de `contextes_de()`, lot de code (un fichier de `neutralisation/`), il compte (D283), CINQUANTE-DEUX → CINQUANTE-TROIS ; **1 b** — S-429 à S-440 (D372) ratifiées par adoption ; **1 c** — MFA-2 devient le rang 76 ; **R-1 à R-6**.
- **Base de développement de Ko** : aucune lecture, aucune écriture. Aucun `.env` lu ni écrit.
- **Règle d'arrêt** : un écart à la reprise ⇒ arrêt (aucun) ; **R-1 : les sorties de l'ancienne et de la nouvelle version, sur le MÊME arbre figé, non identiques octet pour octet ⇒ ARRÊT, rapport** ; toute ligne hors de `neutralisation/`, `docs/preuves/D373/` et des trois `.md` d'autorité ⇒ arrêt (R-5) ; poste sur batterie ⇒ aucune mesure de durée ni rejeu de l'outil (consigne, § 0).
- **Ordre des commits de ce lot** (D328, D334) : (1) **ce fichier, SEUL** ; (2) la consigne en pièce, la règle des portes (commitée AVANT toute passe), la lecture adverse, la sonde des rouges ; (3) les pièces des rouges contre `1d96303`, **AVANT le code**, avec l'audit de secrets (a) et son tri ; (4) le code (`neutralisation/audit-secrets.py`) ; (5) le harnais `neutralize-r75.py` ; (6) les pièces de R-1, de R-3, de la campagne et des portes, **l'audit (b) AVANT de les commiter** ; (7) la première écriture d'autorité, SEULE : l'arbitrage de Ko ; (8) les écritures de clôture, la passe D277, le contrôle de fin de lot. Toute extension de cette table : un commit propre, AVANT le fichier qu'elle couvre. Une commande qui commite s'enchaîne par `&&`, jamais par `;`.
- **Écrit pour ne pas se lire comme tenu** : cette table dit ce que le lot **prévoit** de toucher. Elle ne dit pas qu'une garde mord ni qu'une mesure a eu lieu.

## B. Les fichiers de CE lot — chemins COMPLETS

**Le code** (R-5 : un instrument de `neutralisation/` ; rien dans `apps/` ni `packages/`) :

```
neutralisation/audit-secrets.py
neutralisation/neutralize-r75.py
```

**Les pièces d'ouverture** :

```
docs/preuves/D373/table-ouverture.md
docs/preuves/D373/consigne.md
docs/preuves/D373/regle-portes.md
docs/preuves/D373/lecture-adverse/lecture-adverse.md
docs/preuves/D373/outils/sonde-cache.py
docs/preuves/D373/outils/jouer-r1.py
```

**Les rouges contre `1d96303`** (D334, 5) :

```
docs/preuves/D373/rouges/sonde-1d96303.txt
docs/preuves/D373/rouges/empreintes.txt
```

**Les audits de secrets (D298)** :

```
docs/preuves/D373/audit-secrets-d373a.txt
docs/preuves/D373/tri-audit-d373a.txt
docs/preuves/D373/audit-secrets-d373b.txt
docs/preuves/D373/tri-audit-d373b.txt
```

**R-1 (identité des sorties) et R-3 (durées)** :

```
docs/preuves/D373/r1/audit-secrets-cache-seul.py
docs/preuves/D373/r1/arbre-fige.txt
docs/preuves/D373/r1/jouer-r1-sortie.txt
docs/preuves/D373/r1/comparaison.txt
docs/preuves/D373/r1/sonde-apres.txt
```

- `audit-secrets-cache-seul.py` : la version INTERMÉDIAIRE (le cache, sans le bras neuf), PIÈCE, jamais un instrument (D298) — voir la règle des portes, § 1.
- Les trois sorties scellées de R-1 (ancienne, intermédiaire, finale) : **CONDITIONNELLES** — versées seulement si elles diffèrent de `audit-secrets-d373a.txt` ; identiques, seule leur empreinte est versée (dans `comparaison.txt`).

**La campagne et les campagnes touchées** :

```
docs/preuves/D373/neutralisation/campagne-r75.txt
docs/preuves/D373/neutralisation/touchees.txt
```

- Les journaux de la campagne (`.neutralisation-journaux/r75/`) : **CONDITIONNELS**, chemins complets déclarés par extension s'ils sont versés.

**Les portes** :

```
docs/preuves/D373/portes/passe-1.txt
docs/preuves/D373/portes/e2e-passe-2.txt
```

- Les journaux de chaque porte produits par `passe-secteur.sh` : déclarés par extension, chemins complets, dès qu'ils existent (la liste dépend de l'outil).

**Les écritures d'autorité et la clôture** :

```
ZWADJ_CONTINUITE.md
ZWADJ_BACKLOG.md
AGENTS.md
docs/preuves/D373/passe-d277.txt
docs/preuves/D373/controle-fin-de-lot.txt
```

## C. Extensions

**Extension 1** (07/12/2026, après la passe des portes) — les journaux que `passe-secteur.sh` a produits, versés masqués à côté de `passe-1.txt` (qui est son `_index.txt`) ; les journaux de la campagne `r75` ne sont PAS versés (leur lecture est dans `campagne-r75.txt`) :

```
docs/preuves/D373/portes/typecheck.txt
docs/preuves/D373/portes/lint.txt
docs/preuves/D373/portes/test.txt
docs/preuves/D373/portes/build.txt
docs/preuves/D373/portes/test-int.txt
docs/preuves/D373/portes/test-e2e.txt
docs/preuves/D373/portes/etat-machine-pendant.txt
```

**Extension 2** (07/12/2026, à la clôture) — l'outil du contrôle de fin de lot, versé à côté de sa sortie :

```
docs/preuves/D373/outils/controle-fin-de-lot.sh
```
