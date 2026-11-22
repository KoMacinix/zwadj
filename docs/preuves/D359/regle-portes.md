# D359 — règle des rouges, des portes, de l'e2e et des campagnes, commitée AVANT toute passe et avant le premier code

**Sources** : la consigne du rang 61 (`docs/preuves/D359/consigne.md`), § 3 ; la table d'ouverture ; `docs/preuves/D357/regle-portes.md` (reprise, § 2 à § 7, telle quelle sauf ce qui est écrit ici) ; R-9 de D340 (batterie) ; R-15 de D343 (deux passes e2e) ; D334, item 5 (les rouges avant le code) ; D304, D305, D312, D316, D323, D352 (une morsure se LIT ; une erreur de requête de Testing Library n'en est pas une).

⛔ **Ce que ce document est** : des critères et des prédictions écrits AVANT de mesurer. Une mesure qui contredit une prédiction se lit et s'écrit comme telle (D291).

## 1. Les rouges — contre l'état d'avant, versés AVANT le premier commit de code

Aucun de ces tests n'est joué à l'écriture de ce document. Ce que « rouge » veut dire, par famille :

- **R-4, le brouillon porte (compte, membre) — LE rouge de DÉFAUT du lot** (`staff-draft-owner.test.tsx`) : le membre A écrit un brouillon, le portillon passe à un autre membre B, le brouillon est **vide** ; contre-épreuve : A revient sans que B soit passé, le brouillon est **là**. **Prédiction : rouge par `AssertionError`** sur le code d'aujourd'hui, pour la seule moitié « B ne retrouve pas le brouillon de A » — **à condition** que le test puisse poser un membre : il importe le fournisseur neuf, qui n'existe pas ⇒ **le fichier tombe à la COLLECTE** (rouge d'ABSENCE), comme tous les tests du lot. **Ce que cela prouve et ne prouve pas est écrit ici** : un rouge d'absence ne prouve pas qu'une garde mord ; pour R-4 la pièce de défaut est donc obtenue **autrement** — une sonde de défaut, versée à côté, qui rejoue l'effacement du brouillon sur `WalkinDraftProvider` d'aujourd'hui avec un faux changement de membre (un `AuthProvider` dont l'utilisateur ne change pas) et montre que **rien ne s'efface** (`AssertionError`). Cette sonde est une pièce de preuve, **jamais promue en test**.
- **LA-14, `ProVenuesProvider` lit au-dessus du portillon** (`pro-venues-context.test.tsx`, ajout d'un cas) : un faux client de personnel qui rend « couche allumée, aucun membre » ; la liste des salles **n'est pas lue** (zéro appel de `listMine`) tant que le portillon est fermé, puis lue une fois ouvert. **Prédiction : rouge de DÉFAUT par `AssertionError`** si le test peut monter le fournisseur d'aujourd'hui avec un faux client de personnel ; sinon rouge d'absence (le fournisseur neuf manque). Dire lequel, avec le nombre.
- **ME-1, ME-6, ME-7, ME-11, ME-12, ME-16 et le reste du lot** : le module testé n'existe pas ⇒ la spec tombe à la **COLLECTE**, comptée à part (« fichiers tombés à la collecte »), jamais comme des tests en échec. **Ce sont des rouges d'ABSENCE : ils prouvent que les tests ne passent pas à vide, pas qu'une garde mord** — la morsure vient de `neutralize-r61.py`.
- **Une garde posée, pas un rouge — la couche éteinte est l'application exacte (ME-7)** : les 30 fichiers de test existants **restent verts sans modification de leurs assertions**. **Prédiction : VERT dès aujourd'hui** (rien n'a changé) ; la garde existe pour que la neutralisation (le défaut de test qui rend « en panne » au lieu de « éteint ») la fasse rougir. **Ce n'est pas un rouge, et le dire est le point.**
- **Prédiction d'ensemble, écrite pour pouvoir être contredite** : les rouges de DÉFAUT par assertion sur le comportement réel sont ceux de R-4 (par la sonde) et de LA-14 ; tout le reste est un rouge d'ABSENCE ou une garde posée. Si la sonde de R-4 ne rougit pas, **le défaut n'existe pas sous cette forme** et le lot le dit.
- **Pièces** : la commande, l'empreinte sha256 de CHAQUE fichier de test joué (les octets de l'arbre au moment du jeu), la sortie lue contre l'état d'avant, la classification de chaque échec (`AssertionError` · `TypeError` · collecte · autre). Elles entrent dans un commit **ANTÉRIEUR au premier commit de code** (D334, point 5).

**Après le code**, un test modifié n'est jamais affaibli : toute correction d'un test après son rouge est **déclarée** (empreinte avant / après).

## 2. Préparation, état machine, ce qu'on fait d'un rouge des portes

1. `git status --short` vide ; `git fetch` puis local = `origin/main` + les commits du lot en début de chaque passe ; ports 3100, 3101, 5273 et 5274 libres ; Docker lancé, `zwadj-db` « Up » ; `headless_shell` à 0.
2. **Sur batterie : aucune porte, aucune campagne, aucune mesure de durée** (R-9 de D340, D290) — la session s'arrête et le dit.
3. Aucun fichier n'est édité pendant qu'une porte, une campagne ou une mesure le lit (D270).
4. **Un rouge dans un fichier du lot est un défaut du lot** : corriger, rejouer les portes EN ENTIER, dire la première passe. **Un rouge hors du lot** (un test d'un fichier que le lot ne touche pas, intermittent) ⇒ **un seul rejeu** de la porte ENTIÈRE, `retries` inchangé (0), le rouge de la première passe versé et nommé ; un rejeu rouge ⇒ **rien n'est poussé** (D270). Un rejeu vert se dit « verte au rejeu », jamais « verte ».
5. **L'intermittence d'amorçage** (« Nest can't resolve dependencies of the JwtAuthGuard … Reflector », D355) **dort** : si elle revient, la session ne relance pas à l'aveugle ; elle verse la trace complète (`docs/preuves/D359/intermittence/`) et rapporte.

## 3. Les six portes — UNE passe, par le pilote de D340, non modifié

`bash docs/preuves/D340/portes/passe-secteur.sh <dossier hors dépôt>` : `typecheck`, `lint`, `test`, `build`, `test:int`, `test:e2e`, en série, **après la DERNIÈRE modification de code**, aucun rejeu automatique. Journaux versés **MASQUÉS** (jetons) par `docs/preuves/D355/neutralisation/masquer-jetons.py` rejoué tel quel. **Prédiction** : six portes à 0 à la première passe ; si l'une est rouge, la cause se cherche dans le lot d'abord. **`test:int` ne mesure pas ce lot** (aucune ligne d'`apps/api`) ; il est joué parce que la règle l'exige et que `contract-api-client.int-spec.ts` lit les chemins des sources du client — **dit pour que « 65 fichiers verts » ne se lise pas comme une preuve du lot**.

## 4. Les campagnes

1. **Jamais en parallèle d'une porte** (une campagne MUTE des fichiers sources, D270). En série, sur secteur, **sur le MÊME arbre** que les portes (attesté par `git status --porcelain` vide ET `git diff --stat <SHA du commit de code> -- apps packages e2e` vide, à l'entrée et à la sortie de chaque campagne et de chaque porte).
2. **`python3 neutralisation/neutralize-r61.py`** (et `--e2e` pour les cibles du navigateur) : chaque garde neuve est neutralisée, son échec LU à la première ligne du bloc d'échec (`AssertionError`, D304 ; un délai, un `TypeError`, une collecte à zéro ou une erreur de requête de Testing Library ne sont jamais une morsure). Empreinte sha256 du harnais en tête de chaque journal ; **un harnais modifié en cours de campagne ⇒ la campagne est rejouée EN ENTIER**. **Une assertion native seulement** (`toBe`, `toEqual`, `not.toBeNull()`…). Les cibles couvrent : la séparation du secret et du membre (ME-1), le propriétaire du brouillon (R-4), la numérotation des lectures (ME-12), le classement des erreurs (ME-6), `loading` sans enfant (ME-16), `unknown` jamais « éteint » (R-5), l'application montée mais masquée et inerte (S-311), l'ordre « K-16 puis déconnexion » (ME-15), la lecture de la liste des salles derrière le portillon (LA-14), l'état `pin` rendu par P2 (S-310), le défaut de test « couche éteinte » (ME-7), les gardes de SOURCE (aucun stockage, aucun setter de contexte dans l'écran du secret, aucun bouton « copier »).
3. **Les campagnes que le lot TOUCHE** : `docs/preuves/D355/neutralisation/lancer-touchees.py` (la plus récente copie versée, rejouée telle quelle, **dérivée de l'arbre du lot**, `<SHA de départ> = 2441c31`). **Prédiction** : le lot touche des fichiers de l'app Pro (`App.tsx`, `auth-context.tsx`, `require-pro.tsx`, `pro-header.tsx`, `walkin-draft-context.tsx`, `pro-venues-context.tsx`) et des catalogues : les campagnes qui les lisent sont désignées par l'outil, jamais par mon souvenir. Une ancre périmée arrête la campagne en « ERREUR DE SCRIPT » et se **révise par écrit** (avant / après), la campagne rejouée EN ENTIER. **Les campagnes qui exigent `--int` ou `--e2e` sont jouées à part, en mode complet** (`--sauf`).
4. Les empreintes sha256 de TOUS les harnais sont relevées avant et après : identiques sauf ceux que le lot modifie (déclarés) et `neutralize-r61.py` (neuf).
5. Une campagne n'est jamais déclarée verte sans que sa ligne de résumé ait été **lue**.

## 5. L'e2e — deux passes complètes, vertes, consécutives (R-15 de D343)

Passe 1 : celle du pilote. Passe 2 : `pnpm test:e2e` seul, juste après. **L'e2e MESURE ce lot** : `e2e/specs/r61-portillon-personnel.e2e.ts` joue, dans un vrai navigateur et sur la base jetable `zwadj_e2e`, l'activation par l'API (le seul moyen d'allumer la couche, R-7), la connexion du personnel par l'écran, le secret rendu une fois (absent du DOM après « Je l'ai noté » et après un rechargement), « Quitter ce poste », et la couche allumée depuis un autre poste pendant une session (ME-13). **La suite existante, inchangée, mesure la couche éteinte** (R-1).

## 6. Ce que ce lot écrit sur la machine de Ko (déclaré ici, repris au rapport — règle de D337)

- **La base de développement de Ko : AUCUNE lecture, AUCUNE écriture.** `test:int` travaille sur `zwadj_test` et l'e2e sur `zwadj_e2e`, jetables.
- **Aucun `.env` n'est lu ni modifié** : le NOM de la variable du secret est COMPTÉ (1 fois à l'ouverture), sans valeur.
- **Aucune migration** n'est écrite ni appliquée.

## 7. Ce que ce lot n'écrit pas

Le PIN et le verrouillage (lot b) ; l'activation (lot c) ; les capacités à l'écran (lot d) ; la gestion des membres (lot e) ; la fermeture des sessions du personnel par `/auth/logout` et par la rotation, et la valeur de plus de `end_reason` (L36-3c) ; une migration ; un contrat d'API.
