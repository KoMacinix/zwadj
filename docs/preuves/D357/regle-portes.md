# D357 — règle des rouges, des portes, de l'e2e et des campagnes, commitée AVANT toute passe et avant le premier code

**Sources** : la consigne du rang 59 (`docs/preuves/D357/consigne.md`), R-1 à R-4 et § 3 ; la table d'ouverture ; `docs/preuves/D356/regle-portes.md` (reprise, § 2 à § 7, telle quelle sauf ce qui est écrit ici) ; R-9 de D340 (batterie) ; R-15 de D343 (deux passes e2e) ; D334, item 5 (les rouges avant le code) ; D304, D305, D312, D316, D323, D352 (une morsure se LIT).

⛔ **Ce que ce document est** : des critères et des prédictions écrits AVANT de mesurer. Une mesure qui contredit une prédiction se lit et s'écrit comme telle (D291).

## 1. Les rouges — contre l'état d'avant, versés AVANT le premier commit de code

Ce que « rouge » veut dire, par famille (aucun de ces tests n'est joué à l'écriture de ce document) :

- **R-1, le lien au membre — LE rouge de DÉFAUT du lot** : (a) `staff-pin-hasher.spec.ts` : deux membres, même PIN ⇒ **hachés DIFFÉRENTS** ; un membre, deux PIN ⇒ différents ; le haché d'un membre ne se vérifie pas avec l'identifiant d'un autre ; l'entrée du HMAC est celle écrite (l'oracle du test est INDÉPENDANT du hacheur). **Prédiction : rouge par `AssertionError`** pour « deux membres, même PIN » (aujourd'hui ils sont ÉGAUX : l'argument en trop est ignoré à l'exécution, vitest ne type pas) ; les cas qui appellent la nouvelle signature sur l'ancien code peuvent aussi rougir en `AssertionError` (valeur de l'oracle) — **comptés un à un**, jamais en bloc. (b) `staff-pin-binding.int-spec.ts` : par les **vraies routes** sur PostgreSQL, deux Managers de deux salles reçoivent le MÊME PIN (le générateur est forcé), leurs `pin_hash` en base sont **différents**, et chacun se connecte par son PIN. **Prédiction : rouge par `AssertionError`** (« expected '…' not to be '…' »). ⚠ C'est un rouge sur le comportement RÉEL d'une route qui existe.
- **Les chemins qui passent l'identifiant** (`staff-session.service.spec.ts`, `staff-store.prisma.spec.ts`) : l'activation demande un identifiant au magasin et le passe à l'`INSERT` ET au hacheur ; la connexion, le changement de mot de passe et K-23 le passent ; le refus factice le passe ; K-23 hache avec l'identifiant LU en base. **Prédiction : rouge par `AssertionError`** (l'espion du hacheur est appelé sans identifiant) ou par **`TypeError`** (« store.allocateMemberId is not a function ») — les deux classes sont comptées à part ; **un `TypeError` n'est jamais une morsure**.
- **Une garde posée, pas un rouge — l'identifiant en majuscules (C-5)** : K-23 accepte l'identifiant en majuscules. **Prédiction : VERT dès aujourd'hui** (le hacheur actuel ignore l'identifiant) ; la garde existe pour que la neutralisation (hacher `input.memberId`) la fasse rougir. **Ce n'est pas un rouge, et le dire est le point.**
- **R-2, le module de rotation** (`staff-pin-rotation.spec.ts`) : le module **n'existe pas** ⇒ la spec tombe à la **COLLECTE**, comptée à part (« fichiers tombés à la collecte »), jamais comme des tests en échec. **`staff-pin-rotation.int-spec.ts`** : idem (le module manque). **Ce sont des rouges d'ABSENCE : ils prouvent que les tests ne passent pas à vide, pas qu'une garde mord** — la morsure vient de `neutralize-r59.py`.
- **Prédiction d'ensemble, écrite pour pouvoir être contredite** : le seul rouge de DÉFAUT par assertion sur le comportement réel est celui de R-1 (a) et (b) ; tout le reste est un rouge d'ABSENCE (collecte, `TypeError`) ou une garde posée.
- **Pièces** : la commande, l'empreinte sha256 de CHAQUE fichier de test joué (les octets de l'arbre au moment du jeu), la sortie lue contre l'état d'avant, la classification de chaque échec (`AssertionError` · `TypeError` · collecte · autre). Elles entrent dans un commit **ANTÉRIEUR au premier commit de code** (D334, point 5).

**Après le code**, un test modifié n'est jamais affaibli : toute correction d'un test après son rouge est **déclarée** (empreinte avant / après).

## 2. Préparation, état machine, ce qu'on fait d'un rouge des portes

1. `git status --short` vide ; `git fetch` puis local = `origin/main` + les commits du lot en début de chaque passe ; ports 3100, 3101, 5273 et 5274 libres ; Docker lancé, `zwadj-db` « Up » ; `headless_shell` à 0.
2. **Sur batterie : aucune porte, aucune campagne, aucune mesure de durée** (R-9 de D340, D290) — la session s'arrête et le dit.
3. Aucun fichier n'est édité pendant qu'une porte, une campagne ou une mesure le lit (D270).
4. Les cas 1 à 3 de `docs/preuves/D352/regle-portes.md`, § 4, **s'appliquent tels quels** : un rouge dans un fichier du lot est un défaut du lot (corriger, rejouer les portes EN ENTIER, dire la première passe) ; un rouge hors du lot ⇒ **un seul rejeu** de la porte entière, `retries` inchangé (0) ; un rejeu rouge ⇒ rien n'est poussé.
5. **L'intermittence d'amorçage** (« Nest can't resolve dependencies of the JwtAuthGuard … Reflector ») **dort** : si elle revient, la session ne relance pas à l'aveugle ; elle verse la trace complète (`docs/preuves/D357/intermittence/`) et rapporte ; rien n'est commité dans la configuration.

## 3. Les six portes — UNE passe, par le pilote de D340, non modifié

`bash docs/preuves/D340/portes/passe-secteur.sh <dossier hors dépôt>` : `typecheck`, `lint`, `test`, `build`, `test:int`, `test:e2e`, en série, **après la DERNIÈRE modification de code**, aucun rejeu automatique. Journaux versés **MASQUÉS** (PIN de test, jetons) par l'outil de D354 rejoué tel quel. **Prédiction** : six portes à 0 à la première passe ; si l'une est rouge, la cause se cherche dans le lot d'abord.

## 4. Les campagnes

1. **Jamais en parallèle d'une porte** (une campagne MUTE des fichiers sources, D270). En série, sur secteur, **sur le MÊME arbre** que les portes (attesté par `git status --porcelain` vide ET `git diff --stat <SHA du commit de code> -- apps packages e2e` vide, à l'entrée et à la sortie de chaque campagne et de chaque porte).
2. **`python3 neutralisation/neutralize-r59.py --int`** : chaque garde neuve est neutralisée, son échec LU à la première ligne du bloc d'échec (`AssertionError`, D304 ; un délai, un `TypeError` ou une collecte à zéro ne sont jamais une morsure ; une erreur de requête de Testing Library non plus). Empreinte sha256 du harnais en tête de chaque journal ; **un harnais modifié en cours de campagne ⇒ la campagne est rejouée EN ENTIER**. **Une assertion native seulement** (`toBe`, `toEqual`…), jamais `.expect(<statut>)` de supertest. Les cibles couvrent : la liaison au membre (retirer l'identifiant de l'entrée du HMAC, le placer sans séparation, l'omettre sur chaque chemin : activation, connexion, changement de mot de passe, K-23, factice), l'identifiant lu en base, le temps constant et le compteur atomique (inchangés mais re-mesurés par r58), et le script (l'effacement des cinq colonnes, la confirmation, le dry-run, la transaction, la ligne de journal, l'absence de session touchée).
3. **Les campagnes que le lot TOUCHE** : `lancer-touchees.py` (la copie de `docs/preuves/D354/neutralisation/` ou la plus récente versée, rejouée telle quelle) ; la liste attendue : `r58` au moins (**hypothèse, à relever par l'outil**). **Prédiction** : au moins une ancre de `neutralize-r58.py` est périmée (le hacheur, le port et le service changent de forme) ; une ancre périmée arrête la campagne en « ERREUR DE SCRIPT » et se **révise par écrit** (avant / après), la campagne rejouée EN ENTIER.
4. Les empreintes sha256 de TOUS les harnais sont relevées avant et après : identiques sauf ceux que le lot modifie (déclarés) et `neutralize-r59.py` (neuf).
5. Une campagne n'est jamais déclarée verte sans que sa ligne de résumé ait été **lue**.

## 5. L'e2e — deux passes complètes, vertes, consécutives (R-15 de D343)

Passe 1 : celle du pilote. Passe 2 : `pnpm test:e2e` seul, juste après. Le lot ne touche aucun écran : l'e2e ne MESURE pas ce lot ; elle garde le démarrage du serveur d'API avec le secret et le parcours existant. Dit pour que « 109 passés » ne se lise pas comme une preuve du lot.

## 6. Ce que ce lot écrit sur la machine de Ko (déclaré ici, repris au rapport — règle de D337)

- **La base de développement de Ko : UNE lecture, aucune écriture.** La lecture (`SELECT count(*)` sur `pro_staff_members` et `pro_profiles`, 21/11/2026 à 18:30:02, résultat `0|0|0`) a servi à mesurer la portée de C-1 ; **le script de rotation n'est JAMAIS joué dessus**. `test:int` travaille sur `zwadj_test` et l'e2e sur `zwadj_e2e`, jetables.
- **Aucun `.env` n'est lu ni modifié** : le NOM de la variable du secret est COMPTÉ (1 fois à l'ouverture), sans valeur.
- **Aucune migration** n'est écrite ni appliquée.

## 7. Ce que ce lot n'écrit pas

Les écrans (L36-4) ; le recours d'un Manager seul ; la réactivation et le changement de rôle ; l'évaluation de PIN faibles hors de la liste fermée ; le coût d'un HMAC de plus par connexion ; une notion de « session ouverte par PIN » (elle demande une colonne) ; une migration.
