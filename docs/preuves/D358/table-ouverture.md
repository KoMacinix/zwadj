# D358 — rang 60 — table d'ouverture

Lot : **le CADRAGE de L36-4, les écrans du personnel et du PIN — AUCUN CODE.** Livrable : `docs/preuves/D358/cadrage.md` (état des lieux mesuré de l'app Pro, parcours, modes de défaillance des écrans, découpage en lots, questions à Ko, décisions prises seule). Lot **DOCUMENTAIRE** : il ne compte pas (D283, D292) ; compteur POUR MÉMOIRE TRENTE-NEUF, inchangé.

- **SHA de départ** : `1ffd5998adf6f7815b57103c9dce0a00e6f9f52f` (clôture de D357). `HEAD` = `origin/main` après `git fetch`, arbre propre, aucun stash, branche `main`.
- **Numéro** : D358, pris en lisant le registre de `ZWADJ_CONTINUITE.md` (dernier : D357 ; `D358` dans aucun des quatre fichiers d'autorité, texte aplati : 0, 0, 0, 0). **S-294** est le premier numéro de décision de la session (la suite de S-293, D357).
- **Reprise (consigne, § 0)** : rang 59 CLOS (D357), compteur POUR MÉMOIRE TRENTE-NEUF, « RANG 60 : EN ATTENTE DE CADRAGE DU RELECTEUR » (candidat : L36-4), `origin/main` = `1ffd599`, arbre propre, sans stash, sur `main` : **aucun écart**.
- **Ce que la consigne décide** (texte complet dans `consigne.md`) : 1 a — rang 60 = le cadrage, pas le code ; 1 b — S-283 à S-293 ratifiées par adoption, C-1 juste (erreur du relecteur) ; 1 c — fermer les sessions à la rotation : OUI, sans migration, hors lot (entrée de backlog) ; R-1 à R-7.
- **Aucune porte de code n'est due** (aucune ligne d'`apps/`, de `packages/`, d'`e2e/` ou de `neutralisation/`). Le contrôle de fin de lot vérifie que le diff est contenu dans `docs/` et les trois fichiers d'autorité.
- **Base de développement de Ko** : aucune lecture, aucune écriture (R-7).
- **Ordre des commits** : (1) ce fichier, SEUL ; (2) la consigne en pièce, la lecture adverse de la consigne contre le dépôt, les mesures du cadrage, le premier audit de secrets avec son tri — avant tout `.md` d'autorité ; (3) le cadrage ; (4) les trois `.md` d'autorité, l'arbitrage de Ko en première écriture ; (5) contrôle de fin de lot, push puis fetch. Toute extension : un commit propre, avant le fichier qu'elle couvre.

## B. Les fichiers de CE lot — chemins COMPLETS

```
docs/preuves/D358/table-ouverture.md
docs/preuves/D358/consigne.md
docs/preuves/D358/lecture-adverse/lecture-adverse.md
docs/preuves/D358/mesures-cadrage.sh
docs/preuves/D358/mesures-cadrage.txt
docs/preuves/D358/cadrage.md
docs/preuves/D358/audit-secrets-d358a.txt
docs/preuves/D358/tri-audit-d358a.txt
docs/preuves/D358/passe-d277.txt
docs/preuves/D358/controle-fin-de-lot.txt
```

## C. Les fichiers d'autorité — écrits en dernier, les arbitrages de Ko en première écriture

```
ZWADJ_CONTINUITE.md
ZWADJ_BACKLOG.md
AGENTS.md
```

## D. Fichiers CONDITIONNELS

- `docs/preuves/D358/audit-secrets-d358b.txt` et `tri-audit-d358b.txt` : si un second audit de secrets est nécessaire avant un versement.
- `docs/preuves/D358/lecture-adverse/` autres pièces : si la lecture adverse en produit.

## E. Ce que cette table NE déclare PAS

Aucun fichier de `apps/`, `packages/`, `e2e/`, `neutralisation/`. Cette table dit ce que le lot **prévoit** de toucher ; le rapport dit lesquels existent.

## Extensions de la table

### Extension 1 — deux scripts de mesure, SEULS dans leur commit, AVANT le commit de `mesures-cadrage.sh` qui les appelle

`mesures-cadrage.sh` (déjà déclaré) lit la parité des clés i18n et la table des capacités par deux petits scripts Node, nés pendant la mesure (un `node -e` en ligne ne traverse pas l'enveloppe du shell, D289). Chemins complets :

```
docs/preuves/D358/mesure-i18n.cjs
docs/preuves/D358/mesure-capacites.cjs
```
