# D371 — rang 73 — table d'ouverture

Lot : **le CADRAGE de la MFA des comptes ADMIN (D-7 : « repoussée, pas annulée ; elle BLOQUE tout déploiement »).** Lot **DOCUMENTAIRE** : aucune ligne de code, aucune migration, aucun contrat d'API, aucun harnais ; il ne compte pas (D283, D292) ; compteur POUR MÉMOIRE **CINQUANTE ET UN, inchangé**. Livrable : `docs/preuves/D371/cadrage.md`, sur le modèle de D358.

## A. Le départ

- **SHA de départ** : `f37204b68a85dc61b74552b4dadf6f0b5f626caf` (clôture de D370). `HEAD` = `origin/main` après `git fetch` (les deux sur ce SHA), arbre propre (`git status --porcelain` : 0 ligne), 0 stash, branche `main`.
- **Numéro** : D371, pris en lisant le registre de `ZWADJ_CONTINUITE.md` (dernier numéro attribué : D370).
- **Reprise (consigne, § 0), relevée avant toute écriture** : rang 72 CLOS SUR LE CODE (D370) ; compteur POUR MÉMOIRE CINQUANTE ET UN ; « RANG 73 : EN ATTENTE DE CADRAGE DU RELECTEUR » ; `origin/main` = `f37204b` ; arbre propre, sans stash, sur `main`. Aucun écart.
- **Poste à l'ouverture** (06/12/2026) : **sur secteur** (`PowerOnline` vrai), Windows 11, Node 22.23.5, pnpm 10.34.4. Ce lot n'exécute aucune porte (il ne touche aucun code) ; ni l'API ni la base ne sont lancées.
- **Ce que la consigne décide** (texte complet dans `consigne.md`) : **1 a** — rang 73 = le cadrage de la MFA, lot documentaire, D371 ; **1 b** — S-404 à S-413 ratifiées par adoption ; **1 c** — la question de D370 répondue : NON, pas de lot pour la fenêtre « rétrogradé pendant une action » ; **R-1 à R-6**.
- **Base de développement de Ko** : **aucune lecture, aucune écriture** par ce lot. Aucun `.env` lu ni modifié.
- **Règle d'arrêt** : un écart à la reprise ⇒ arrêt (aucun) ; un besoin de modifier un fichier hors de la liste ci-dessous ⇒ arrêt, rapport. **Une mesure qui exigerait de lancer l'API ou la base** : sur secteur seulement (la consigne, § 0).
- **Ordre des commits de ce lot** (D328) : (1) **ce fichier, SEUL** ; (2) la consigne en pièce, l'instrument de mesure et sa sortie brute ; (3) le cadrage et la sortie de la lecture adverse, **avant toute écriture d'autorité** ; (4) les `.md` d'autorité, **les arbitrages de Ko en PREMIÈRE écriture** ; (5) toute extension de cette table : un commit propre, **avant** le commit du fichier qu'elle couvre ; (6) la passe D277, les audits de secrets, le contrôle de fin de lot. **Aucun commit de code ne précède rien : il n'y en a aucun** (le point 5 de D334 est sans objet pour un lot documentaire).
- **Écrit pour ne pas se lire comme tenu** : cette table dit ce que le lot **prévoit** de toucher. Elle ne dit pas qu'une mesure a eu lieu : chacune se **mesure** et se rapporte avec son chiffre.

## B. Les fichiers de CE lot — chemins COMPLETS

**Les `.md` d'autorité** (les trois que la consigne autorise, § 3) :

```
AGENTS.md
ZWADJ_CONTINUITE.md
ZWADJ_BACKLOG.md
```

**Les pièces de preuve de ce lot** (`docs/preuves/D371/`, exemptées du compteur par D292) :

```
docs/preuves/D371/table-ouverture.md
docs/preuves/D371/consigne.md
docs/preuves/D371/mesures-cadrage.sh
docs/preuves/D371/mesures-cadrage.txt
docs/preuves/D371/mesure-rfc6238.cjs
docs/preuves/D371/cadrage.md
docs/preuves/D371/lecture-adverse/lecture-adverse.md
docs/preuves/D371/outils/passe-d277.py
docs/preuves/D371/outils/classer-d277.py
docs/preuves/D371/outils/controle-fin-de-lot.py
docs/preuves/D371/passe-d277.txt
docs/preuves/D371/audit-secrets-d371a.txt
docs/preuves/D371/audit-secrets-d371b.txt
docs/preuves/D371/tri-audit-d371a.txt
docs/preuves/D371/tri-audit-d371b.txt
docs/preuves/D371/controle-fin-de-lot.txt
```

**Fichiers CONDITIONNELS** (D328 : leur existence dépend d'un fait à constater ; le rapport dit lesquels existent) :

- `docs/preuves/D371/tri-audit-d371a.txt` et `tri-audit-d371b.txt` : **existent seulement si** l'audit de secrets rend des alertes absentes de la sortie scellée précédente (D299) ; sinon la sortie scellée suffit et ces deux fichiers n'existent pas.
- `docs/preuves/D371/mesure-rfc6238.cjs` : existe **si** la mesure de faisabilité d'un TOTP sans dépendance est jouée (elle l'est, sauf empêchement relevé) ; instrument **archivé comme preuve, jamais promu** (D291).

## C. Ce que ce lot NE touche PAS (périmètre, contrôlé en fin de lot)

Aucun fichier hors `docs/preuves/D371/` et des trois `.md` d'autorité ci-dessus : **aucune ligne d'`apps/`, de `packages/`, de `neutralisation/`, d'`e2e/`, de `prisma/`**, aucune migration, aucun `.gitattributes`, aucun `docker-compose.yml`, aucun `.env`. Le contrôle de fin de lot le prouve par la liste des fichiers du diff.
