# D359 — lecture des rouges (D334, item 5 : versés AVANT le premier commit de code)

**Ce que c'est** : les quatorze fichiers de test du lot, joués contre l'état d'AVANT — aucun fichier de production du lot n'existe encore (`apps/pro/src/staff/` ne contient que des tests), les fichiers existants ne sont pas modifiés. Pièces brutes : `rouge-pro.txt` (famille « pro », 14 fichiers) et `rouge-sonde.txt` (la sonde de défaut de R-4), **copiées octet pour octet** de la sortie du jeu ; l'en-tête de chacune porte la commande et l'empreinte sha256 de **chaque** fichier de test joué (octets de l'arbre au moment du jeu) et de leurs aides (`staff-doubles.ts`, `staff-harness.tsx`, `test-setup.ts`). Lecture mécanique : `lecture-rouge-pro.txt` (le lecteur `lire-rouges.py`, copie de D357, **calibré à chaque lancement** sur les deux sorties connues de D355 : « 19 AssertionError + 1 fichier tombé » et « 20 AssertionError, aucun fichier tombé » — les deux cas rendent leur verdict). Poste : sur secteur, `chrome` et `headless_shell` à 0 ; rien ne s'est écrit dans l'arbre pendant les jeux (la copie de la sonde sous `apps/pro/src/` est posée puis retirée par le script ; `git status` après : seuls les fichiers du lot, non suivis).

## Le relevé

| famille | fichiers | échecs | classes de la PREMIÈRE ligne du bloc d'échec | fichiers tombés à la collecte | passés |
|---|---|---|---|---|---|
| `pro` | 14 | **46** | `AssertionError` **15** · `TypeError` **28** · `Error` **3** | **9** (`import introuvable`) | **4** |
| `sonde` | 1 | **1** | `AssertionError` **1** | 0 | **1** (le bras de contrôle) |

⚠ Les neuf fichiers tombés à la collecte (`staff-default-client`, `staff-draft-owner`, `staff-errors`, `staff-layer-context`, `staff-layer-state`, `staff-password-form`, `staff-refusal`, `staff-secret-screen`, `staff-venues-gate`) **ne comptent pas leurs tests** dans « 50 » : le chiffre est celui des tests des cinq fichiers qui se sont collectés.

## Classement de chaque échec (aucun n'est une morsure par lui-même, D304)

- **`AssertionError` — 15, tous des rouges d'ABSENCE vus par une assertion** : les huit gardes du catalogue (`staff-catalog.test.ts` : « les sources écrivent des clés », puis chaque garde qui commence par `nonVide()` — sans cette ligne, **sept d'entre elles passaient À VIDE** avant le catalogue, mesuré à la première passe : « 39 échecs, 11 passés » ; la ligne a été ajoutée AVANT le jeu versé, voir « Trois jeux, une seule pièce versée ») ; la garde ME-16 (« avant la réponse de K-17 : le loader de marque, aucun élément de l'application » : `staff.count("session")` reste à 0, personne ne lit K-17) ; les six gardes de SOURCE (`staff-source-guard.test.ts` : périmètre, aucune durée de `STAFF_LIMITS`, montage sous `AuthProvider`, portillon dans `RequireProSession`, menu qui lit l'état, un seul endroit pour l'interrupteur de 401).
- **`TypeError` — 28** : `Cannot read properties of undefined (reading 'entry' | 'menu' | 'password' | 'unknown')` — les tests lisent `messages.fr.staff.ui.…`, le bloc de catalogue n'existe pas. **Rouge d'absence ; jamais une morsure.**
- **`Error` — 3** : les gardes de SOURCE qui LISENT un fichier de production absent (`ENOENT`). Rouge d'absence.
- **9 fichiers tombés à la collecte** : ils importent un module du lot (`staff-layer-state`, `staff-errors`, `staff-refusal`, `staff-default-client`, `staff-layer-context`, `staff-secret-screen`, `staff-password-form`) qui n'existe pas. **Un rouge d'absence ne prouve pas qu'une garde mord, seulement que le test ne passe pas à vide** : la morsure vient de `neutralisation/neutralize-r61.py`.
- **4 passés — des GARDES POSÉES, pas des rouges, et le dire est le point** : (1) `staff-gate.test.tsx` « couche éteinte : le DOM rendu est celui de l'application SEULE » (aujourd'hui vrai : il n'y a pas de portillon) ; (2) et (3) `staff-session-menu.test.tsx` « couche éteinte : le menu d'aujourd'hui, à l'identique » et « Se déconnecter déconnecte le compte et n'appelle JAMAIS le personnel » ; (4) `staff-source-guard.test.ts` « `RequireAdminSession` ne passe PAS par le portillon ». Ils existent pour que les neutralisations (poser le portillon sur la garde de l'ADMIN, ajouter un conteneur ou un attribut quand la couche est éteinte, changer le menu d'aujourd'hui) les fassent rougir.

## La sonde de défaut de R-4 (`sonde-r4.test.tsx`, pièce jamais promue en test)

Le VRAI `AppProviders` d'aujourd'hui, le brouillon du parcours sur place. **Bras 1 (ATTENDU) : ROUGE par `AssertionError`** — « un autre membre prend le poste, le compte commun ne change pas : le brouillon de A n'est plus lisible » ; sur le code d'avant le brouillon de A **est lu** : la clé est le compte seul, **rien ne peut distinguer deux personnes du même compte**. **Bras 2 (CONTRÔLE) : VERT** — un changement de COMPTE efface déjà le brouillon (D345) : la sonde ne rougit pas partout. ⚠ **Limite écrite** : sur le code d'avant il n'existe aucune notion de membre ; « un autre membre qui prend le poste » y est modélisé par le seul événement qu'un compte connaisse sans changer d'identifiant (`applyUser`). La sonde montre l'**ABSENCE** de propriétaire, pas le comportement d'un vrai second membre — c'est `staff-draft-owner.test.tsx` qui le mesure, sur le code d'après.

## Les prédictions de la règle des portes (§ 1), confrontées

- *« R-4 : rouge de DÉFAUT par la sonde »* — **tenue** (bras 1 rouge `AssertionError`, bras 2 vert).
- *« LA-14 : rouge de DÉFAUT si le test peut monter le fournisseur d'aujourd'hui avec un faux client de personnel ; sinon rouge d'ABSENCE »* — **rouge d'ABSENCE** : `staff-venues-gate.test.tsx` importe le fournisseur neuf, il tombe à la collecte. Le défaut LA-14 (la liste lue au-dessus du portillon, refusée, jamais retentée) n'a donc **pas** de pièce de défaut propre ; il sera mesuré par la neutralisation (retirer la relecture à l'ouverture du portillon) et par l'e2e.
- *« ME-7 : garde posée, VERT dès aujourd'hui »* — **tenue** (quatre gardes posées, énumérées plus haut).
- *« le reste est un rouge d'absence »* — **tenue** : 28 `TypeError` + 3 `Error` + 9 collectes ; les 15 `AssertionError` sont des absences vues par une assertion (catalogue, K-17 jamais lu, fichiers absents).
- **Écart avec la règle, relevé à la lecture** : la règle ne prévoyait pas que **sept gardes du catalogue passeraient à vide**. Corrigé avant ce jeu (voir ci-dessous).

## Trois jeux, une seule pièce versée — la correction après la première passe (déclarée, un test n'est jamais affaibli)

Les trois jeux ont la même commande et le même arbre, à UN fichier près : `staff-catalog.test.ts`. Les **treize autres fichiers de test et les trois aides ont la même empreinte aux trois jeux** (comparaison des en-têtes).

| jeu | empreinte sha256 de `staff-catalog.test.ts` | résultat | ce que le fichier contenait |
|---|---|---|---|
| 1 | `65d15f79eae5477e055eaeb2f6b1e671816071d5eb14f9297d2cd139ba2503a1` | 39 échecs, **11** passés | première version |
| 2 | `176722306a0a68c3441e575a87cfe6d335436c91fb1484d0136d5e56925a1fe3` | 39 échecs, **11** passés | une assertion de taille dans la SEULE première garde |
| 3 (**versé**) | `95b8ab36f475ac5d0345399b163bf4f3477772223ee8e50ef6fb1a9e3158eba1` | **46 échecs, 4 passés** | `nonVide()` en tête de chacune des huit gardes |

**Pourquoi** : sept gardes du catalogue passaient sur un catalogue VIDE (une itération sur zéro clé ne mesure rien, D290) ; leur seule protection était la première garde du fichier. Le jeu 2 n'a rien changé aux comptes (il protégeait la première garde seulement, déjà rouge) ; le jeu 3 a renforcé les sept autres. **Un test renforcé, jamais affaibli.** Seul le jeu 3 est versé (`rouge-pro.txt` : empreinte `95b8ab36…` dans son en-tête) ; les deux premiers sont décrits ici, leurs sorties brutes sont restées hors dépôt (D270 : aucune écriture dans l'arbre pendant un jeu).

## Ce que ces rouges ne disent PAS

Ils ne disent pas qu'une garde mord (la morsure est la campagne). Ils ne couvrent **pas l'e2e** (`r61-portillon-personnel.e2e.ts`, non jouée contre l'état d'avant : elle suppose l'écran du personnel) : ses gardes se mesurent par les cibles `--e2e` de la campagne. Ils ne couvrent pas non plus les **trente fichiers existants** : leur garde est qu'ils restent verts sans modification de leurs assertions (R-1), relevé aux portes.
