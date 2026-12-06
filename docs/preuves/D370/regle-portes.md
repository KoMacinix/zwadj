# D370 — règle des rouges, des campagnes, des portes et de l'e2e, commitée AVANT toute passe et avant le premier code

**Sources** : la consigne du rang 72 (`docs/preuves/D370/consigne.md`) ; la table d'ouverture ; la lecture adverse ; les modes de défaillance ; `docs/preuves/D369/regle-portes.md` (§ 2 et § 4 à § 8, sauf ce qui est écrit ici) ; R-9 de D340 et D290 (batterie) ; R1 et D323 (lecture d'un échec).

⛔ **Ce que ce document est** : des critères et des prédictions écrits AVANT de mesurer. Une mesure qui contredit une prédiction se lit et s'écrit comme telle (D291).

## 1. Les rouges — contre `d65569f`, versés AVANT le premier commit de code

| ce qui est joué | prédiction contre `d65569f` |
|---|---|
| `apps/api/test/int/admin-live-role.int-spec.ts` (neuf) | **rouges par `AssertionError`** pour MD-1 (rétrogradé CLIENT, rétrogradé PRO), MD-2, MD-3, MD-4, MD-5 (la seconde moitié : l'appel suivant), MD-8, MD-12, MD-13 : l'appel de contrôle d'avant la rétrogradation PASSE (le garde laisse passer), l'appel d'après **n'est pas refusé** (le défaut : 200 ou réponse métier, jamais 403). **Verts avant ET après** : MD-7 (l'ancien jeton d'un compte promu reste refusé ; le nouveau passe), MD-9 (un CLIENT et un PRO restent refusés), MD-10 (une route non ADMIN ne lit rien — l'espion ne s'applique qu'après le code, avant lui le test lit un compteur à zéro et l'exige à zéro : vert), MD-6 côté « jamais admis » (aujourd'hui rien n'est lu : une route ADMIN avec un lecteur qui lève répond 200, **ROUGE** : l'assertion exige « pas de 2xx » ; rouge par `AssertionError`) |
| `apps/api/src/auth/admin-access.spec.ts` (neuf, module pur) | **fichier tombé à la collecte** (le module n'existe pas) : ce n'est **PAS** une morsure, c'est écrit comme tel |
| `apps/api/src/auth/roles.guard.spec.ts` (modifié) | rouges par `AssertionError` pour les cas de lecture (le garde ne lit pas) ; **verts avant ET après** pour : route sans `@Roles`, rôle insuffisant, absence d'identité (la modification n'en change aucun) — **à lire** : le fichier modifié utilise la signature neuve ; contre `d65569f` il **ne compile pas sous `tsc`** mais Vitest transpile sans typer (D262) — la prédiction est donc « rouges par `AssertionError` ET un `typecheck` rouge sur ce fichier, versé séparément » |
| `apps/api/src/auth/admin-routes-source-guard.spec.ts` (neuf) | **rouge** sur la garde « la lecture vit à UN seul endroit » (le garde ne lit pas encore) ; vert sur la liste fermée des contrôleurs |
| `e2e/specs/r72-admin-retrograde.e2e.ts` (neuf) | rouge par une assertion web-first expirée ou `expect(` (D323) : après la rétrogradation en base, au geste suivant l'écran ne montre **pas** « accès refusé » (il montre le résultat du geste) |
| tests EXISTANTS non modifiés : `apps/api/test/int/rbac.int-spec.ts`, `rbac-all-routes.int-spec.ts`, `venues-admin.int-spec.ts`, `admin-moderation.int-spec.ts`, `admin-audit.int-spec.ts`, `first-admin.int-spec.ts`, `apps/api/src/venues/venues-admin.service.spec.ts` ; l'e2e `r52-administration.e2e.ts` | **verts avant ET après** (R-5 : « les e2e existantes restent vertes sans modification ») ; un rouge APRÈS le code est un constat, déclaré par extension avec son motif |

- **Pièces** : la commande, l'empreinte sha256 de CHAQUE fichier de test joué et de ses aides, la sortie brute MASQUÉE, la classification de chaque échec (`AssertionError`, collecte, autre). Commit **ANTÉRIEUR** au premier commit de code (D334, 5).
- **Après le code**, un test modifié n'est jamais affaibli : toute correction après son rouge est **déclarée** (empreinte avant / après, motif) et rejouée contre le code d'avant.
- **Forme des rouges d'intégration** (LA-10) : chaque test fait d'abord un appel de contrôle avec le MÊME jeton, **qui passe** ; puis la ligne change ; puis le même jeton est refusé. Les routes d'écriture exigent « ni 401 ni 403 » avant et « exactement 403 » après (LA-12) ; l'approbation vise un identifiant inexistant (LA-13) : elle n'approuve rien.

## 2. Préparation, état machine, ce qu'on fait d'un rouge

Repris de `docs/preuves/D369/regle-portes.md`, § 2 : arbre propre ; ports 3100, 3101, 5273 et 5274 libres ; Docker lancé, `zwadj-db` « Up » ; `chrome` et `headless_shell` à 0 ; **sur batterie : AUCUNE commande du lot** — l'alimentation se vérifie JUSTE AVANT chaque lancement ; aucun fichier n'est édité pendant qu'une porte, une campagne ou une e2e le lit (D270) ; **vitest se lance depuis `C:/…`** (lettre majuscule, D360). Le client Prisma n'a pas à être régénéré (aucune ligne de `schema.prisma`) ; il l'est si l'arbre ne le porte pas, avec une adresse de base JETABLE passée explicitement. **Tenir le poste éveillé** (S-338) : `docs/preuves/D361/neutralisation/construction/tenir-eveille.ps1`, rejoué tel quel, arrêté et VÉRIFIÉ arrêté à la fin.

## 3. Les mesures sans verdict de porte

1. **M-1 : le coût d'une lecture de plus** — non mesuré par ce lot (MD-16), écrit comme tel. Si la session en prend une mesure à titre d'information, elle est déclarée « information, non certifiante » (D290).
2. **M-2 : le navigateur** (MD-15) est un verdict (l'e2e), pas une mesure sans verdict.

## 4. Les campagnes après le code

1. En série, sur secteur, sur le MÊME arbre que les portes ; jamais en parallèle d'une porte (D270).
2. **`python3 neutralisation/neutralize-r72.py --int --e2e`** : chaque garde neuve neutralisée, échec LU (`AssertionError` ; dans le navigateur, web-first expirée ou `expect(`) ; empreinte du harnais en tête ; un harnais modifié en cours de campagne ⇒ rejouée EN ENTIER. Les cibles couvrent MD-1 à MD-15 qui ont un test : la lecture supprimée ; l'ordre « rôle du jeton d'abord » inversé (MD-9) ; le test `status` ôté ; `status !== "ACTIVE"` devenu `=== "SUSPENDED"` (un anonymisé passerait) ; le rôle lu ignoré au profit du jeton (MD-8, MD-14) ; un `try/catch` qui avale la panne (MD-6) ; la lecture limitée à ADMIN seul (MD-8) ; le corps du refus différent (LA-4) ; un cache (MD-12) ; une lecture ajoutée pour toute route (MD-10) ; la garde de source (MD-11). Une **garde de contrôle de périmètre** compare la plage CLOSE du lot (`d65569f..<dernier commit de code>`), jamais l'arbre d'aujourd'hui (S-373) et refuse une plage vide.
3. **Les campagnes que le lot TOUCHE** : `docs/preuves/D355/neutralisation/lancer-touchees.py d65569f50df22af35f93a6e3c2cf865a8088f991 …`, rejouée telle quelle sur le même arbre que les portes. **Prédiction** : un petit nombre ; `r71` ne lit pas `roles.guard.ts` ; `adm1`, `adm2`, `r44`, `r56`, `rbac`-voisines peuvent l'être — **non certain**, la sortie de l'outil fait foi. Tout harnais désigné est déclaré par son chemin complet dès sa désignation (règle de Ko, rang 62, 1 b), puis rejoué EN ENTIER.
4. Les empreintes sha256 de TOUS les harnais avant et après les campagnes : identiques.
5. Une campagne n'est jamais déclarée verte sans que sa ligne de résumé ait été **lue**.

## 5. Les six portes et l'e2e

`bash docs/preuves/D340/portes/passe-secteur.sh <dossier hors dépôt>` (non modifié) après la DERNIÈRE modification de code ; puis une seconde passe `pnpm test:e2e` seule : **deux passes vertes consécutives**. Journaux versés MASQUÉS. **Prédiction** : six portes à 0 à la première passe ; api = 1 812 + les tests neufs et modifiés ; Pro 1 464, client 583 et api-client 82 **inchangés** (aucune ligne d'`apps/pro`, `apps/client` ni `packages/api-client`) ; intégration = 1 074 + les tests neufs ; e2e = 140 + les tests de `r72`, plus 1 ignoré. **Intermittences connues, à ne pas confondre avec un défaut du lot** : `r62` (un PIN tiré au hasard égal au port, D363) ; `session-switch.test.tsx` (hors lot) ; l'injection de `Reflector` à l'amorçage de l'application d'intégration (D355). Un rouge hors lot : **rejeu unique**, la règle de rejeu est celle de D340 (commitée avant lui).

## 6. Les audits de secrets (D298)

Audit « a » avant le commit des pièces d'avant code ; audit « b » avant le commit des pièces des campagnes et des portes. Sortie scellée par `--sortie` ; chaque alerte ABSENTE de la sortie scellée précédente (« b » de D369) triée au contexte (`docs/preuves/D299/outils/alertes-nouvelles.py`) ; les valeurs réelles de la session cherchées (`docs/preuves/D299/outils/aucune-valeur-reelle.py`). **Les journaux de ce lot sont masqués AVANT versement : mots de passe, PIN et mots de passe temporaires compris** (consigne, § 3). Une commande qui commite s'enchaîne par `&&`, jamais par `;`.

## 7. Ce que ce lot écrit sur la machine de Ko (règle de D337)

La base de développement de Ko : **aucune lecture, aucune écriture**. `zwadj_test`, `zwadj_e2e` et la base de `test:int`, jetables. Aucun `.env` lu ni modifié. La requête d'éveil, limitée à un processus.

## 8. Ce que ce lot n'écrit pas

R-6 : la MFA ; le PIN du changement obligatoire ; la réactivation et le changement de rôle d'un membre ; l'écran admin du recours ; les PIN des pièces de `r58` ; `verifier-mutations.py` et l'ancre double ; l'intermittence de `session-switch.test.tsx` ; le nom d'utilisateur dans les sorties d'audit. Et : **la fenêtre de MD-5** (rétrogradé pendant une action) reste ouverte, écrite.
