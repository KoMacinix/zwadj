# D369 — règle des rouges, des campagnes, des portes et de l'e2e, commitée AVANT toute passe et avant le premier code

**Sources** : la consigne du rang 71 (`docs/preuves/D369/consigne.md`) ; la table d'ouverture ; la lecture adverse ; les modes de défaillance ; `docs/preuves/D368/regle-portes.md` (§ 2 à § 6, sauf ce qui est écrit ici) ; R-9 de D340 et D290 (batterie) ; R-15 de D343 (deux passes e2e) ; D334, item 5 (les rouges avant le code) ; D304, D305, D312, D316, D323, D352 (une morsure se LIT) ; S-338 (tenir le poste éveillé) ; S-373 (la plage close).

⛔ **Ce que ce document est** : des critères et des prédictions écrits AVANT de mesurer. Une mesure qui contredit une prédiction se lit et s'écrit comme telle (D291).

## 1. Les rouges — contre `84bc3bc`, versés AVANT le premier commit de code

| ce qui est joué | prédiction contre `84bc3bc` |
|---|---|
| **M-15** : le bras (a) de D361, `docs/preuves/D361/me15/jouer-me15.py`, rejoué TEL QUEL (R-2) | **le bras (a) PASSE** (la fenêtre de ME-15 est là : l'application s'ouvre au nom du Manager, sans PIN ; K-17 rend le Manager) ; le bras (b) passe. C'est la PREUVE DU DÉFAUT d'avant le code ; après le code, le bras (a) doit ÉCHOUER par une assertion web-first expirée, et le bras (b) passer |
| `apps/api/test/int/staff-account-logout.int-spec.ts` (neuf) | **rouges par `AssertionError`** pour MD-A3, A4, A6 (côté base), A7, A8, A11, A13, A15 ; **verts avant ET après** pour ce qui garde l'existant (MD-A1 : compte CLIENT, couche éteinte ; MD-A2 : aucun cookie) |
| `apps/api/src/staff/staff-account-logout.spec.ts` (neuf) | rouges par `AssertionError` (la méthode du magasin n'existe pas : chaque test l'exige d'abord par une assertion, jamais par un appel qui plante) |
| `apps/api/src/auth/account-logout.spec.ts` (neuf, module pur) | **fichier tombé à la collecte** (le module n'existe pas) : ce n'est PAS une morsure, c'est écrit comme tel |
| `apps/api/src/staff/staff-pin-rotation.spec.ts` (modifié) | rouges par `AssertionError` (aucune session terminée, ligne sans nombre de sessions, « rien à faire » sur des sessions vivantes) ; ce qui garde l'existant (les arguments, la confirmation, le nom de la base) vert avant ET après |
| `apps/api/src/staff/staff-source-guards.spec.ts` (modifié : la garde de la rotation réorientée) | **un** rouge `AssertionError` : le module ne termine aucune session par la valeur neuve |
| `apps/api/test/int/staff-pin-rotation.int-spec.ts` (modifié) | rouges par `AssertionError` (sessions intactes, ligne sans nombre de sessions) ; l'enveloppe : rouge (sa sortie ne dit pas les sessions) |
| `apps/api/test/int/staff-schema.int-spec.ts` (modifié) | **un** rouge `AssertionError` : la base n'a que cinq valeurs |
| `apps/api/test/int/migration-non-empty.int-spec.ts` (modifié) | rouge `AssertionError` : la migration du lot n'existe pas ; le bloc `staff_layer` re-pointé VERT avant et après |
| `apps/pro/src/staff/staff-lock-secrets.test.tsx` (neuf) | rouges par `AssertionError` pour MD-C1 à C5 et MD-D1 à D4, D8, D10 (le texte neuf lu avec un repli « texte absent », patron de `r64`) ; verts avant ET après pour MD-D5 à D7 |
| `apps/pro/src/staff/staff-layer-unnoted.test.ts` (neuf) | rouges par `AssertionError` (les événements neufs n'existent pas : chaque test lit l'état rendu par une assertion) |
| `apps/pro/src/staff/staff-members-section.test.tsx` (V-1 modifié) | **V-1 VERT avant ET après** : il mesure désormais la SAISIE du formulaire d'ajout sous le verrou — la part de S-386 qui reste (le temporaire, lui, est mesuré par `staff-lock-secrets.test.tsx`) ; c'est ce qui garde les cibles V-1 et V-2 de `neutralize-r70.py` mesurables, titre inchangé (« V-1 ⛔ le MÊME responsable… ») ; les autres tests du fichier verts |
| `apps/pro/src/staff/staff-layer-state.test.ts` (UN test modifié, déclaré par extension : l'énumération des clés de l'état en reçoit deux) | **un** rouge `AssertionError` (les deux clés n'existent pas) ; le reste vert |
| `e2e/specs/r71-fin-de-session.e2e.ts` (neuf) | rouges par une assertion web-first expirée ou `expect(` (D323) |
| tests EXISTANTS non modifiés : `apps/api/test/int/logout.int-spec.ts`, `staff-login.int-spec.ts`, `staff-session-guard.int-spec.ts` ; `apps/pro/src/staff/staff-session-menu.test.tsx`, `staff-team-section.test.tsx`, `staff-members-source-guard.test.ts`, `staff-source-guard.test.ts`, `staff-lock.test.tsx`, `staff-gate.test.tsx`, `staff-layer-context.test.tsx` ; e2e `r61`, `r62`, `r63`, `r70` | **verts avant ET après**, sans modification |

- **Pièces** : la commande, l'empreinte sha256 de CHAQUE fichier de test joué et de ses aides, la sortie brute MASQUÉE, la classification de chaque échec (`AssertionError`, collecte, autre). Commit **ANTÉRIEUR** au premier commit de code (D334, 5).
- **Après le code**, un test modifié n'est jamais affaibli : toute correction après son rouge est **déclarée** (empreinte avant / après, motif) et rejouée contre le code d'avant.

## 2. Préparation, état machine, ce qu'on fait d'un rouge

Repris de `docs/preuves/D368/regle-portes.md`, § 2 : arbre propre ; ports 3100, 3101, 5273 et 5274 libres ; Docker lancé, `zwadj-db` « Up » ; `chrome` et `headless_shell` à 0 ; **sur batterie : AUCUNE commande du lot, découverte du harnais comprise** — l'alimentation se vérifie JUSTE AVANT chaque lancement, les pilotes la revérifient et refusent ; aucun fichier n'est édité pendant qu'une porte, une campagne ou l'audit le lit (D270) ; un rouge dans un fichier du lot est un défaut du lot ; un rouge hors du lot ⇒ **un seul rejeu** de la porte entière, sans changer `retries` ; un rejeu rouge ⇒ rien n'est poussé (D270). Vitest se lance depuis un chemin en `C:` majuscule (D360). Intermittences connues (`r62` : PIN égal au port « 5273 » ; `staff-lock.test.tsx` ; l'amorçage de D355) : un seul rejeu, dit comme tel ; l'amorçage de D355 verse sa trace.

**Le client Prisma** se régénère après la modification de `schema.prisma`, avec une adresse de base JETABLE passée explicitement (`zwadj_test`) : aucun `.env` n'est lu par la session.

**Tenir le poste éveillé** (S-338) : `docs/preuves/D361/neutralisation/construction/tenir-eveille.ps1`, rejoué tel quel, **arrêté et VÉRIFIÉ arrêté** à la fin, déclaré.

## 3. Les mesures sans verdict de porte

1. **M-15 après le code** : le bras (a) de D361 rejoué tel quel — **prédiction : 1 échec (le bras (a), assertion web-first expirée : l'application ne s'ouvre plus au nom du Manager), le bras (b) passe**.
2. **P-PIN au verrou (R-4)** : une SONDE copiée dans `apps/pro/src/staff/` le temps d'une mesure puis retirée (arbre revérifié propre, patron de la sonde LA-6 de D368), sur l'arbre du code : ce que deviennent les quatre écrans qui montrent un PIN (après K-15, après K-14, au changement obligatoire, dans la boîte du menu) quand la session est terminée ailleurs. **Rien n'est changé.** Prédiction (LA-28) : les trois premiers restent affichés jusqu'à l'acquittement ; la boîte du menu se ferme (S-401).
3. **La dérive du schéma** : `prisma migrate diff` de la base migrée vers `schema.prisma`, sur une base JETABLE créée vide (jamais celle de Ko comme modèle) — prédiction : aucune ligne du diff ne concerne `StaffSessionEndReason`.

## 4. Les campagnes après le code

1. En série, sur secteur, sur le MÊME arbre que les portes ; jamais en parallèle d'une porte (D270).
2. **`python3 neutralisation/neutralize-r71.py --int --e2e`** : chaque garde neuve neutralisée, échec LU (`AssertionError` ; dans le navigateur, web-first expirée ou `expect(`) ; empreinte du harnais en tête ; un harnais modifié en cours de campagne ⇒ rejouée EN ENTIER. Les cibles couvrent les modes MD-A, MD-B, MD-C et MD-D qui ont un test. Une **garde de contrôle de périmètre** sur la plage CLOSE du lot (départ → le commit du code, S-373) : aucun fichier d'`apps/client`, de `packages/ui`, de `packages/api-client` ; UNE seule migration, celle du lot ; calibrée à deux bras.
3. **Les campagnes que le lot TOUCHE** : `docs/preuves/D355/neutralisation/lancer-touchees.py 84bc3bc8579cac119c4b4b6374eeefd85d3d5e9c …`, rejouée telle quelle sur le même arbre que les portes. **Prédiction** (table d'ouverture, § C) : 18 sur 84 — `adm2`, `r33`, `r38`, `r39`, `r44`, `r56`, `r57`, `r58`, `r59`, `r61`, `r62`, `r63`, `r64`, `r65`, `r66`, `r67`, `r69`, `r70` — plus `r71`. Ancres et titres périmés attendus dans **`r59`** (T-6, T-7, T-10 ; G-1 réorientée) et **`r70`** (V-1), reportés avant la campagne ; `neutralisation/verifier-mutations.py` passé sur TOUS les harnais désignés avant de jouer (la mutation se prouve POSÉE, D286). Chacune en son mode le plus complet. Un harnais désigné est déclaré par son chemin complet dès sa désignation. **Tout doit mordre.**
4. Les empreintes sha256 de TOUS les harnais avant et après les campagnes : identiques.
5. Une campagne n'est jamais déclarée verte sans que sa ligne de résumé ait été **lue**.

## 5. Les six portes et l'e2e

`bash docs/preuves/D340/portes/passe-secteur.sh <dossier hors dépôt>` (non modifié) après la DERNIÈRE modification de code ; puis une seconde passe `pnpm test:e2e` seule : **deux passes vertes consécutives**. Journaux versés MASQUÉS. **Prédiction** : six portes à 0 à la première passe ; api = 1 797 + les tests neufs et modifiés ; client 583 et api-client 82 inchangés ; Pro = 1 442 + les tests neufs ; intégration = 1 053 + les tests neufs ; e2e : 136 passés + 1 ignoré avant le lot, plus les tests de `r71`.

## 6. Les audits de secrets (D298)

Audit « a » avant le commit des pièces d'avant code ; audit « b » avant le commit des pièces des campagnes et des portes. Sortie scellée par `--sortie` ; chaque alerte ABSENTE de la sortie scellée précédente (« b » de D368) triée au contexte (`docs/preuves/D299/outils/alertes-nouvelles.py`) ; les valeurs réelles de la session cherchées (`docs/preuves/D299/outils/aucune-valeur-reelle.py`). **Le lot fait apparaître des PIN et des mots de passe temporaires** (bases jetables, constantes de test) : le tri dit explicitement qu'**aucun** n'est dans une pièce — mesuré, pas supposé. Aucun fichier de `docs/preuves/` n'est modifié pendant que l'audit le lit.

## 7. Ce que ce lot écrit sur la machine de Ko (règle de D337)

La base de développement de Ko : **aucune lecture, aucune écriture** ; la migration s'y applique par Ko (geste en tête de `scenarios-ko.md`). `zwadj_test`, `zwadj_migration_test`, `zwadj_e2e` et la base de la sonde de dérive, jetables. Aucun `.env` lu ni modifié. La requête d'éveil, limitée à un processus.

## 8. Ce que ce lot n'écrit pas

R-7 : la réactivation et le changement de rôle ; l'écran admin du recours ; la MFA et la relecture du rôle ADMIN ; le message « demande changée ailleurs » ; la liste des visites ; la phrase de « Ma salle » ; les couleurs de la légende ; `r62` comme défaut de spec ; le nom d'utilisateur dans les sorties d'audit ; l'erreur du contrôle des mots de passe temporaires sur sa propre valeur d'essai. Et l'écran du PIN d'un membre au verrou : mesuré, non modifié (R-4).
