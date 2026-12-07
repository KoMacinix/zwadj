# D373 — lecture adverse de la consigne et de l'entrée du backlog, AVANT toute écriture d'autorité et avant le code

⚠ **Pas à froid** : faite par la session qui code (comme D370 à D372). Elle cherche ce qui, dans la consigne et dans l'entrée du backlog du 06/12/2026, ne tient pas une fois lu contre l'outil réel (`neutralisation/audit-secrets.py` à `1d96303`, 431 lignes).

## LA-1 — R-1 et R-2 se contredisent à la lettre : OUVERT, décidé par la session (S-441), à confirmer

- **Constat (lu dans l'outil)** : la sortie de l'audit commence par le bloc de calibration — une ligne par bras, puis la ligne de bilan « calibration : N bras passent sur M imprimés ». Le bras neuf qu'exige R-2 (« contextes ») est un bras de plus : **la sortie de la version finale a nécessairement UNE ligne de plus, et sa ligne de bilan change (N+1, M+1)**. Le sceau couvre tout : il change donc aussi.
- ⇒ R-1 (« l'ancienne et la nouvelle version … sorties IDENTIQUES octet pour octet ») est **inatteignable par construction** pour la version qui porte le bras de R-2. Ce n'est pas un horodatage (l'outil n'en imprime aucun : lu, aucun appel à `time` ni `datetime`).
- **Pistes écartées** : (i) faire tourner le bras sans l'imprimer — un bras muet est une exclusion silencieuse (D200, en-tête de l'outil : « une exclusion silencieuse est un audit tronqué ») ; (ii) ne l'imprimer qu'avec `--calibration-seule` — même défaut pour l'audit ordinaire.
- **Ce que la session fait (S-441)**, écrit AVANT toute mesure : la preuve se joue en DEUX comparaisons, sur le même arbre figé :
  1. **l'ancienne version (`1d96303`) contre la version INTERMÉDIAIRE** — le cache seul, sans le bras neuf, c'est-à-dire exactement la correction de 1 a : **identiques octet pour octet, sceau compris**. Sinon : ARRÊT (R-1, à la lettre).
  2. **la version intermédiaire contre la version FINALE** : seules diffèrent la ligne ajoutée « ✓ contextes … », la ligne de bilan de la calibration et la ligne du sceau ; **toutes les autres lignes identiques**, de « == EXCLUSIONS » à la fin. Une autre différence : ARRÊT.
  La version intermédiaire est versée comme PIÈCE (`docs/preuves/D373/r1/audit-secrets-cache-seul.py`), jamais comme instrument (D298) : elle est la version finale moins le bras, et le contrôle de fin de lot le vérifie par un `diff`.
- **Ce que cela change pour Ko** : rien, si le relecteur accepte cette lecture ; s'il la refuse, la preuve se refait (un rejeu de l'ancienne version, ≈ la durée d'un audit d'aujourd'hui).

## LA-2 — « audits joués avec la NOUVELLE version une fois sa preuve R-1 versée » contre « rouge, puis code » : OUVERT, décidé par la session (S-442)

- **Constat** : D334 exige les pièces des rouges dans un commit ANTÉRIEUR au code, et D298 un audit AVANT tout commit de pièces. L'audit (a) précède donc le code, donc la preuve R-1 : aucune version neuve n'est prouvée à ce moment-là.
- **S-442** : l'audit (a) est joué par l'outil EN PLACE (`1d96303`), et ce passage **est** l'exécution « ancienne version » de R-1 (même arbre figé, voir LA-3) : il ne coûte rien de plus. L'audit (b), après la preuve versée, est joué par la NOUVELLE version. Lecture retenue de la consigne : « une fois sa preuve R-1 versée » dit quand la nouvelle version devient l'outil des audits, pas qu'un audit attend le code.

## LA-3 — « un commit nommé » et l'audit avant commit : décidé par la session (S-443)

- **Constat** : l'arbre de R-1 doit contenir les pièces des rouges (sinon l'exécution « ancienne » ne vaut pas audit (a)), et ces pièces ne peuvent pas être commitées avant leur audit.
- **S-443** : l'arbre figé est un **worktree hors du dépôt de travail**, au commit qui verse cette lecture (nommé dans `r1/arbre-fige.txt`), **plus** les pièces des rouges copiées non commitées ; il est NOMMÉ par l'identifiant d'arbre git que donne `git write-tree` sur un index TEMPORAIRE (`GIT_INDEX_FILE`, ni l'index du worktree ni celui du dépôt ne bougent), et par l'empreinte de chaque fichier de `docs/preuves/` relevée avant la première exécution et après la dernière (identiques exigées). ⚠ Les pièces des rouges restent NON SUIVIES dans ce worktree, comme elles le seraient dans le dépôt de travail au moment de l'audit (a) : `git grep` ne les voit pas, et de toute façon il jette `docs/preuves/`.

## LA-4 — le cache est-il équivalent ? TENU (par lecture), à mesurer

- `git grep -l -F -- <valeur>` ne dépend que de la valeur et de l'arbre suivi. La valeur est une chaîne sans fin de ligne (les motifs et l'extraction `[^\s\"',}]*` n'en produisent pas). Clé du cache = la chaîne exacte ; résultat mis en cache = la liste DÉJÀ filtrée hors `docs/preuves/`, calculée par la même ligne qu'avant. ⇒ identique tant que l'arbre ne bouge pas pendant l'exécution (D270 l'exige déjà). Un `git grep` qui échoue (code 2) rendait `stdout` vide : le cache garde la même liste vide.

## LA-5 — la calibration peut-elle « tricher » par le cache ? TENU par construction

- Le bras neuf vide le cache AVANT et APRÈS lui : l'audit part à froid, et le bras ne profite d'aucune recherche antérieure. Le bras compte les recherches réellement lancées par un compteur de l'instrument, incrémenté à l'endroit même où `subprocess.run` est appelé — pas supposé.
- Il appelle `contextes_de()`, la fonction de l'audit, pas une copie (« une calibration qui passerait par un autre chemin ne calibrerait rien », commentaire de `classer()`).

## LA-6 — la valeur du bras doit être présente hors `docs/preuves/` partout où l'outil tourne : TENU

- Valeur choisie : `pnpm-workspace.yaml`. L'outil lui-même la porte (sa garde de départ : `os.path.isfile("pnpm-workspace.yaml")`), comme chaque harnais de `neutralisation/` : présente dans tout clone. Dans un dossier qui n'est pas un dépôt git, la recherche rend 0 : le bras manque et l'outil ABANDONNE — c'est le comportement voulu (il ne saurait plus dire ce qu'il prétend dire).

## LA-7 — « deux lignes de contexte identiques » (entrée du backlog) : PRÉCISÉ

- Deux occurrences sur deux lignes donnent deux lignes de contexte qui ne diffèrent QUE par le numéro de ligne (`:1`, `:2`) ; tout le reste, dont « -> valeur deja presente dans N fichier(s) … », est identique. Deux occurrences sur UNE ligne masqueraient chacune un endroit différent. Le bras exige : deux lignes, même texte une fois le numéro retiré, une seule recherche, N ≥ 1.

## LA-8 — l'entrée du backlog demande aussi « les deux bras mordus par neutralisation (cache retiré, recherche court-circuitée), échec LU » : RETENU

- Fait par `neutralisation/neutralize-r75.py` (convention de nom, D272 : sinon jamais rejoué). La mesure est `audit-secrets.py --calibration-seule` ; une morsure se LIT : code 2, ligne « ✗ contextes » portant la cause attendue (recherches = 2 ; fichiers = 0), ligne « ABANDON … (contextes) ». Un autre bras qui manque, un code 0 ou 1 : pas une morsure. Lecteur calibré à chaque lancement (D286).

## LA-9 — R-3, la durée « avant et après » : TENU, avec une limite écrite

- Les trois exécutions de R-1 sont chronométrées (mur, en secondes) sur le même arbre, à la suite, sur secteur (vérifié juste avant chacune). **Aucun chiffre n'est promis.** ⚠ Limite : pendant ces exécutions la session continue d'écrire des fichiers HORS de l'arbre figé (dans le dépôt de travail) — une charge légère, déclarée ; aucune porte, aucune campagne ne tourne en même temps.

## LA-10 — ce que le lot ne touche pas : TENU

- Aucune ligne d'`apps/` ni de `packages/` ; les sorties scellées déjà versées ne bougent pas (D295 : la nouvelle version rend les mêmes octets d'audit sur le même arbre, rien n'est à rectifier) ; l'outil de D293 reste une pièce. Le motif `jeton`, l'écho du nom d'utilisateur, la montée de Node, MFA-2 : hors lot (R-4, R-6).

## Bilan

10 constats : **3 ouverts et décidés par la session avant toute mesure (LA-1 → S-441, LA-2 → S-442, LA-3 → S-443), à confirmer par le relecteur** ; 7 tenus ou précisés. Aucun ne conduit à l'arrêt **avant** la mesure ; LA-1 en définit la condition.
