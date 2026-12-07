# D372 — règle des rouges, des campagnes, des portes et de l'e2e, commitée AVANT toute passe et avant le premier code

**Sources** : la consigne du rang 74 (`docs/preuves/D372/consigne.md`) ; la table d'ouverture ; la lecture adverse ; les modes de défaillance ; `docs/preuves/D370/regle-portes.md` (§ 2 et § 4 à § 8, sauf ce qui est écrit ici) ; R-9 de D340 et D290 (batterie) ; R1 et D323 (lecture d'un échec).

⛔ **Ce que ce document est** : des critères et des prédictions écrits AVANT de mesurer. Une mesure qui contredit une prédiction se lit et s'écrit comme telle (D291).

## 1. Les rouges — contre `cb1ddb2`, versés AVANT le premier commit de code

| ce qui est joué | prédiction contre `cb1ddb2` |
|---|---|
| `apps/api/src/mfa/totp.spec.ts` (neuf ; **le premier rouge, R-3**) et les six autres specs unitaires neuves de `apps/api/src/mfa/` | **fichiers tombés à la collecte** (les modules n'existent pas) : ce n'est **PAS** une morsure, c'est écrit comme tel. La morsure des vecteurs de la RFC 6238 se prouve APRÈS le code, par neutralisation (T-1, T-2). |
| `apps/api/src/mfa/mfa-source-guard.spec.ts` (neuf) | rouges par `AssertionError` là où il exige un fichier ou un appel qui n'existe pas encore (le coffre, l'effacement dans l'anonymisation, les noms de `.env.example`) ; verts là où il interdit (aucune horloge, aucun `console` : le dossier est vide) |
| `apps/api/src/config/env.spec.ts` (modifié) | rouges par `AssertionError` pour les cas neufs (la clé exigée, le drapeau refusé fermé en production, `true` refusé) ; les cas existants verts (les fixtures gagnent des clés que le schéma d'avant ignore) |
| `apps/api/src/admin/first-admin.spec.ts` (modifié) | rouges par `AssertionError` pour les cas du code d'inscription ; verts pour les refus |
| `apps/api/test/int/admin-mfa.int-spec.ts`, `admin-mfa-reset.int-spec.ts` (neufs) | **fichiers tombés à la collecte** (ils importent les modules du lot) ; s'ils collectent, rouges sur l'absence des tables |
| `apps/api/test/int/first-admin.int-spec.ts` (modifié) | rouges par `AssertionError` pour le code d'inscription ; verts pour les refus ; **un rouge de collecte** est possible s'il importe un module du lot — alors écrit comme tel |
| `apps/api/test/int/migration-non-empty.int-spec.ts` (modifié) | le bloc neuf rouge (la migration n'existe pas : `AssertionError` sur « la migration du lot existe ») ; les blocs re-pointés : **rouges** contre `cb1ddb2` (ils attendent la migration du lot dans la suite) — c'est le re-pointage qui est mesuré |
| l'intégration EXISTANTE non modifiée et l'e2e EXISTANTE | **vertes avant ET après** (R-6) ; un rouge APRÈS le code est un constat, déclaré par extension avec son motif |

- **Pièces** : la commande, l'empreinte sha256 de CHAQUE fichier de test joué, la sortie brute MASQUÉE, la classification de chaque échec (`AssertionError`, collecte, autre). Commit **ANTÉRIEUR** au premier commit de code (D334, 5).
- **Après le code**, un test n'est jamais affaibli : toute correction après son rouge est **déclarée** (empreinte avant / après, motif) et rejouée contre le code d'avant.

## 2. Préparation, état machine, ce qu'on fait d'un rouge

Repris de `docs/preuves/D370/regle-portes.md`, § 2 : arbre propre ; ports 3100, 3101, 5273 et 5274 libres ; Docker lancé, `zwadj-db` « Up » ; `chrome` et `headless_shell` à 0 ; **sur batterie : AUCUNE commande du lot** — l'alimentation se vérifie JUSTE AVANT chaque lancement ; aucun fichier n'est édité pendant qu'une porte, une campagne ou une e2e le lit (D270) ; **vitest se lance depuis `C:/…`** (D360). **Le client Prisma est régénéré** (le lot touche `schema.prisma`) avec une adresse de base JETABLE passée explicitement (`zwadj_test`), jamais celle du `.env` de Ko. **`@zwadj/types` n'est pas touché** : aucune construction de plus.

## 3. Les mesures sans verdict de porte

1. **M-1 : la dérive de `prisma migrate diff`** (patron D339) : ce que Prisma proposerait de supprimer après ce lot — l'index partiel et les `CHECK` attendus ; versée, sans verdict ; elle alimente la liste « Migrations » d'`AGENTS.md`. Si l'outil ne s'exécute pas sur ce poste, son message d'erreur exact est versé (D192).
2. **M-2 : le coût** d'un HMAC et d'une transaction par vérification : **non mesuré** (aucune route).

## 4. Les campagnes après le code

1. En série, sur secteur, sur le MÊME arbre que les portes ; jamais en parallèle d'une porte (D270).
2. **`python3 neutralisation/neutralize-r74.py --int`** : chaque garde neuve neutralisée (les cibles de `modes-de-defaillance.md`), échec LU (`AssertionError`) ; empreinte du harnais en tête ; un harnais modifié en cours de campagne ⇒ rejouée EN ENTIER. **Le contrôle de périmètre** compare la plage CLOSE du lot (`cb1ddb2..<dernier commit de code>`), jamais l'arbre d'aujourd'hui (S-373), et refuse une plage vide : aucune ligne d'`apps/pro`, d'`apps/client`, de `packages/`, aucun contrôleur.
3. **Les campagnes que le lot TOUCHE** : `docs/preuves/D355/neutralisation/lancer-touchees.py cb1ddb223cf0be997e8d2deed841c9226314a22d …`, sur le même arbre que les portes. **Prédiction** : `adm1`, `adm2`, `r58`, `r59` peuvent l'être — **non certain**, la sortie de l'outil fait foi. Tout harnais désigné est déclaré par son chemin complet dès sa désignation (règle de Ko, rang 62, 1 b), puis rejoué EN ENTIER.
4. Les empreintes sha256 de TOUS les harnais avant et après les campagnes : identiques.
5. Une campagne n'est jamais déclarée verte sans que sa ligne de résumé ait été **lue**.

## 5. Les six portes et l'e2e

`bash docs/preuves/D340/portes/passe-secteur.sh <dossier hors dépôt>` (non modifié) après la DERNIÈRE modification de code ; puis une seconde passe `pnpm test:e2e` seule : **deux passes vertes consécutives**. Journaux versés MASQUÉS. **Prédiction** : six portes à 0 à la première passe ; api = 1 846 + les tests neufs et modifiés ; Pro 1 464, client 583 et api-client 82 **inchangés** (aucune ligne d'`apps/pro`, `apps/client` ni `packages/api-client`) ; intégration = 1 088 + les tests neufs ; **e2e = 143 passés + 1 ignoré, INCHANGÉ** (aucune spec neuve : rien n'est visible au navigateur ; R-6 : la preuve est qu'elles restent vertes). **Intermittences connues** : `r62` (un PIN tiré égal au port) ; `session-switch.test.tsx` ; l'injection de `Reflector` à l'amorçage (D355). Un rouge hors lot : **rejeu unique**, la règle de rejeu est celle de D340.

## 6. Les audits de secrets (D298) — L'ORDRE EST VÉRIFIÉ (consigne, § 3)

Audit « a » **avant** le commit des pièces des rouges ; audit « b » **avant** le commit des pièces des campagnes et des portes. Sortie scellée par `--sortie` ; chaque alerte ABSENTE de la sortie scellée précédente (« b » de D371) triée au contexte (`docs/preuves/D299/outils/alertes-nouvelles.py`). ⛔ **Le contrôle de fin de lot vérifie l'ordre par `git`** : le commit qui verse une sortie d'audit précède (ou est) le commit des pièces qu'elle couvre — jamais après. **Masquage** : les codes TOTP, les codes de secours et d'inscription, la clé, les PIN et les mots de passe temporaires — **aucun journal de ce lot ne porte un code ni une clé** ; les valeurs d'essai de la clé ne sont jamais versées (R-1). Une commande qui commite s'enchaîne par `&&`, jamais par `;`.

## 7. Ce que ce lot écrit sur la machine de Ko (règle de D337)

La base de développement de Ko : **aucune lecture, aucune écriture** ; la migration s'y applique par Ko (geste 0). `zwadj_test`, `zwadj_e2e`, `zwadj_migration_test`, jetables. Aucun `.env` lu ni modifié. La requête d'éveil, limitée à un processus.

## 8. Ce que ce lot n'écrit pas

R-7 : MFA-2 à MFA-6 ; le plafond de session d'administrateur ; la fenêtre « pendant une action » ; les jetons client et pro d'un compte suspendu ; le PIN du changement obligatoire ; l'écho du nom d'utilisateur dans les sorties d'audit ; la montée de Node. Et LA-1 (la version qui renaît) : **écrite, posée à Ko, non fermée**.
