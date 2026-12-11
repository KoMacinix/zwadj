# D383 — rapport final du rang 85 (rendu à Ko le 11/12/2026, versé AVANT la poussée : règle 1 d de D382)

**Rang 85 : CLOS SUR LE CODE.** Lot de code (outillage) : `neutralisation/lancer-campagnes.py` retient aussi, pour chaque campagne, les fichiers que citent ses mesures (les tests et specs qu'elle exécute), sur un niveau, par le même rapprochement par suffixe que D382. Sa calibration (`neutralisation/calibrer-lancer-campagnes.py`) passe de 19 à 24 bras. Compteur pour mémoire : SOIXANTE-DEUX → SOIXANTE-TROIS. **Ce que Ko verra : rien.**

## Ce qui a été mesuré (avant le code)
- **`fc6` n'est pas un manque** : aucune de ses cinq mesures ne cite `account-settings-view.test.tsx`, sa garde exclut les tests, et aucune des 92 campagnes n'a une mesure qui le cite. La lecture du relecteur est confirmée ; pas d'arrêt.
- L'outil de `3a627e5` retrouve **14 des 15** désignations (les 16 de D382 moins `fc6`) : il manque `r72`.
- La règle, lue sans rien modifier : **15 sur 15, 4 campagnes en plus** (plafond de la consigne : 15).

## Ce qui a été livré, et mesuré après
- **15 sur 15** retrouvées, **4 en plus** : `r44`, `r56`, `r59`, `r71`, toutes par `apps/api/src/config/env.ts`, que cite une mesure qu'elles exécutent. `r72` est retrouvée par cinq fichiers que cite sa mesure, dont `account/account-admin.controller.ts`.
- Calibration **24 sur 24** ; contre l'outil d'avant : 22 sur 24, les deux bras positifs rouges (lus avant le code). **Six mutations sur six** de l'outil la font rougir.
- **Six portes à 0 dès la première passe**, deux passes e2e vertes : api-client 9 / 93, api 113 / 2 065, client 48 / 585, pro 101 / 1 597, intégration 74 / 1 212, e2e 150 passés + 1 ignoré. La désignation du lot par l'outil corrigé : 0 campagne sur 92, confrontée par la recherche des noms des deux fichiers.
- S-557 vérifiée en lecture seule : volume de la base du 29/11/2026, 0 ligne dans `users`. Aucune écriture sur votre environnement.

## Les décisions de la session (S-559 à S-572, à ratifier)
- **S-559** — mesurer d'abord : `fc6` n'est pas un manque, l'attendu du rang 80 devient « `r32` seul ». *Pour Ko* : aucune règle de voisinage n'est nécessaire pour `fc6`.
- **S-560** — une « mesure » se reconnaît par le nom du fichier que la campagne désigne déjà (`.test.ts(x)`, `.spec.ts(x)`, `.int-spec.ts`, `.e2e.ts`). *Pour Ko* : une campagne qui exécute un fichier sans le citer par une chaîne résolvable reste hors du second niveau.
- **S-561** — seules les chaînes avec un « / » comptent au second niveau ; les noms nus sont écartés (`migration.sql` désignerait toutes les migrations). *Pour Ko* : un test qui cite `package.json` ne désigne plus tout.
- **S-562** — un niveau, les cibles non lues, aucune liste tenue à la main. *Pour Ko* : le coût mesuré est de 4 campagnes en plus, loin du plafond de 15.
- **S-563** — la sortie dit « cité par <la mesure> ». *Pour Ko* : chaque désignation en plus se contrôle d'un coup d'œil.
- **S-564** — écart à la consigne : 3 des 5 bras neufs sont négatifs et ne peuvent pas rougir contre l'outil d'avant (2 rouges, 3 verts par construction). *Pour Ko* : leur preuve est la mutation.
- **S-565** — défaut d'instrument trouvé par la mutation M4 (muette à la première passe), corrigé, tout rejoué. *Pour Ko* : la première calibration aurait laissé passer un outil qui lit `package.json`.
- **S-566** — `r72` retrouvée ; les 4 campagnes en plus sont acceptées comme le coût de « ce que lit la mesure ». *Pour Ko* : après une modification d'`env.ts`, quatre campagnes de plus à jouer.
- **S-567** — limites écrites : parcours de dossier à l'exécution, imports sans extension, `budgets` et `r75` sans mesure vue. *Pour Ko* : un contrôleur neuf dans `apps/api/src` ne désigne rien par l'outil ; la porte `test` le voit.
- **S-568** — la désignation du lot est confrontée à la recherche du nom de ses deux fichiers dans les 92 scripts (4 les nomment en commentaire, aucun ne les lit). *Pour Ko* : le zéro est une mesure.
- **S-569** — S-557 reste vraie (volume du 29/11/2026, 0 ligne dans `users`) ; aucun conteneur recréé. *Pour Ko* : rien à refaire.
- **S-570** — la seconde passe e2e est lancée à la main après relevé (secteur, `node` 0, `chrome` 0, ports libres). *Pour Ko* : mêmes comptes, deux passes vertes.
- **S-571** — `CLAUDE.md` est annoté (extension 6 de la table : la passe D277 l'a trouvé) alors que la table du départ ne le prévoyait pas. *Pour Ko* : la phrase de D382 sur les campagnes voisines ne se lit plus seule.
- **S-572** — la lecture adverse d'ouverture est de la même session, pas à froid ; aucune question à Ko. *Pour Ko* : rien à décider avant le rang 86 que de ratifier.

## Limites restantes
Un parcours de dossier à l'exécution n'est pas suivi ; les imports sans extension ne sont pas lus ; `budgets` et `r75` n'ont aucune mesure vue ; les 15 attendus sont des désignations humaines ; la mesure est de la même session que l'outil ; aucune porte ne lit les deux fichiers du lot (les portes prouvent la non-régression de l'arbre). La MFA (D-7) bloque toujours tout déploiement jusqu'à vos gestes ; la pause du paiement en ligne est inchangée.

## Suite
**RANG 86 : EN ATTENTE DE CADRAGE DU RELECTEUR** (aucun candidat choisi par la session). **Ouvrez une nouvelle session pour la suite : un lot par session.**
