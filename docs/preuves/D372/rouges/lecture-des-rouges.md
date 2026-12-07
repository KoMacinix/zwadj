# D372 — la lecture des rouges, contre le code de `cb1ddb2`, AVANT le premier commit de code

Pièces : `avant-api.txt`, `avant-int.txt`, `avant-existants-int.txt` (sorties MASQUÉES ; chacune porte en tête la commande, le code de sortie et l'empreinte sha256 de CHAQUE fichier de test joué et de ses aides, octets de l'arbre de travail au moment du jeu) ; lecteur : `lire-rouges.py` (calibré à dix bras à chaque lancement), sortie dans `lecture-lire-rouges.txt`. Joué sur secteur (`BatteryStatus` 2), 6 709 Mo libres, `zwadj-db` en service. Aucune ligne de code de production n'était modifiée : `git status` au moment du jeu ne montrait que des fichiers de test, `setup-env.ts` (la valeur de TEST de la clé) et ces pièces.

## Ce que les rouges disent

| famille | rendu | lecture |
|---|---|---|
| unitaire (`api`, 13 fichiers) | 13 fichiers en échec ; **16 tests en échec, 119 réussis** (135) ; **8 fichiers tombés à la collecte** (les sept specs neuves des modules de `src/mfa/` et `first-admin.spec.ts` : le module importé n'existe pas — **PAS des morsures**) + **16 `AssertionError`** | `env.spec.ts` : 9 rouges — la clé absente démarre, « true » du drapeau n'est pas refusé, la production démarre aujourd'hui (D-7 non mécanique). `account-deletion.service.spec.ts` : 1 rouge — les cinq tables ne sont pas effacées à l'approbation (la limite 12 est MESURÉE absente) ; « aucun delete hors des cinq modèles » est vert (le double les expose, le service ne les appelle pas). `admin-routes-source-guard.spec.ts` : 1 rouge — les deux entrées neuves de la liste fermée sont INUTILISÉES (les fichiers n'existent pas). `staff-source-guards.spec.ts` : 1 rouge — les deux sites de `createHmac` attendus n'existent pas. `mfa-source-guard.spec.ts` : 4 rouges (le dossier n'a pas ses modules, le coffre n'existe pas, les trois importeurs n'importent rien, le nom de la clé n'est lu nulle part) ; ses verts : la calibration des six détecteurs, et les règles « aucun X dans le dossier » — vertes sur un dossier qui ne contient que des specs (le premier test, rouge, dit que le parcours est vide). |
| intégration (`int`, 4 fichiers) | **8 tests en échec, 31 réussis** (39) ; **3 fichiers tombés à la collecte** (`admin-mfa.int-spec.ts`, `admin-mfa-reset.int-spec.ts`, `first-admin.int-spec.ts` : modules absents — **PAS des morsures**) + **8 `AssertionError`** | `migration-non-empty.int-spec.ts` : les cinq tests du bloc MFA-1 rougissent (« la migration du lot MFA-1 existe », puis chaque test dépendant par son garde-fou) et les trois listes « ce qui suit » des blocs L35-3, L36-3a-1 et L36-3c (assertions DOUCES) rougissent sur l'absence de `admin_mfa` ; tous les autres tests du fichier sont VERTS. |
| existants (`existants-int`, NON modifiés) | **3 fichiers, 65 tests, 0 échec** | verts AVANT : `staff-pin-rotation`, `admin-moderation`, `refresh` |

## Où la prédiction de `regle-portes.md` est tenue, et où elle ne dit rien

1. **Tenue** : les specs neuves des modules purs tombent à la collecte avant le code, et le premier rouge prévu (les six vecteurs de la RFC 6238, R-3) est dans `totp.spec.ts`, tombé avec son module — il ne se lit comme une MORSURE qu'à la neutralisation, après le code (`neutralize-r74.py`).
2. **Non prédit, dit ici** : `first-admin.spec.ts` et `first-admin.int-spec.ts`, fichiers EXISTANTS modifiés, tombent eux aussi à la collecte (ils importent désormais des modules de `src/mfa/`) : leurs tests d'hier ne sont pas lus comme verts AVANT. Leur comportement d'hier est rejoué après le code, sous la nouvelle forme (« promu » rend aussi un code).

## Ce que ces rouges NE prouvent PAS (écrit pour ne pas se lire comme tenu)

- Que les gardes MORDENT : elles seront mutées par `neutralize-r74.py` après le code ; un rouge d'avant le code dit seulement que la chose n'existe pas.
- Que la concurrence soit tenue (vingt essais ⇒ cinq ; un pas TOTP servi une fois) : ces tests tombent à la collecte ici ; ils se mesurent après le code, sur PostgreSQL réel.
- Que les rouges de collecte soient des rouges de comportement : 11 fichiers sur 17 sont dans ce cas.
