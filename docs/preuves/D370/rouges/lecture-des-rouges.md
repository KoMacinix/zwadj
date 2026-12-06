# D370 — la lecture des rouges, contre `d65569f`, AVANT le premier commit de code

Pièces : `avant-api.txt`, `avant-int.txt`, `avant-existants-api.txt`, `avant-e2e.txt`, `avant-e2e-existant.txt`, `avant-typecheck.txt` (sorties MASQUÉES ; chacune porte en tête la commande, le code de sortie et l'empreinte sha256 de CHAQUE fichier de test joué et de ses aides) ; lecteur : `lire-rouges.py` (calibré à dix bras à chaque lancement), sortie dans `lecture-lire-rouges.txt`. Les fichiers de test sont ceux de l'arbre au moment du jeu, **normalisés en CRLF comme le reste du dépôt AVANT le jeu** (une première passe sur la version LF avait rendu les mêmes comptes, jetée : ses empreintes n'auraient pas été celles des fichiers commités).

## Ce que les rouges disent

| famille | rendu | lecture |
|---|---|---|
| unitaire (`api`) | 3 fichiers en échec, **17 tests en échec, 13 réussis** (30) ; **1 fichier tombé à la collecte** (`admin-access.spec.ts`, le module n'existe pas : **PAS une morsure**) + **17 `AssertionError`** | `roles.guard.spec.ts` : 12 rouges sur 19 (toutes les lectures, tous les refus de compte, la base en panne, le rôle lu) ; les 7 verts sont ce que la modification ne change pas (sans `@Roles`, `@Roles('PRO')`, rôle du jeton insuffisant, 401 sans identité, surcharge de méthode, niveau classe, liste de rôles) — **et ils comptent les lectures à ZÉRO**, donc ils restent verts. `admin-routes-source-guard.spec.ts` : 5 rouges sur 11 (le module n'existe pas, le garde ne lit pas, l'adaptateur n'existe pas) ; les 6 verts : calibration des trois détecteurs, le parcours (156 fichiers de production), les deux contrôleurs en `@Roles` de classe, « le garde ne capture aucune erreur et ne connaît pas Prisma ». |
| intégration (`int`) | **11 tests en échec, 3 réussis** (14), **11 `AssertionError`** | **Le défaut est MESURÉ** : sous un jeton valable dont la ligne `users` est rétrogradée (CLIENT, PRO), suspendue, anonymisée ou supprimée, `GET /admin/deletion-requests` rend **200**, `GET /admin/venues/pending-publication` rend **200**, les routes à identifiant **404** (la ressource, pas le garde), les écritures **400** (la validation, pas le garde) — **jamais 403**. Les trois verts : les deux garde-fous (au moins huit routes ADMIN, aucune publique ; un ADMIN actif passe partout) et **MD-7** (le jeton émis avant la promotion reste refusé). |
| existants (`existants-api`) | **6 fichiers, 77 tests, 0 échec** | verts AVANT, comme prédit (`rbac`, `rbac-all-routes`, `venues-admin`, `admin-moderation`, `admin-audit`, `first-admin`) |
| e2e (`e2e`) | **2 échecs, 2 réussis** (le projet de préchauffage compte pour un) | E-1 (lecture) et E-2 (écriture) : **assertions web-first expirées, attendu et reçu lus** (« Expected: visible / Received: element(s) not found » sur le texte du refus des droits) ; **E-3 (contrôle) PASSE** : le parcours sans rétrogradation publie — le rouge ne vient donc que de la ligne changée |
| e2e existante (`e2e-existant`) | `r52-administration.e2e.ts` : **6 réussis** | verte AVANT, non modifiée (R-5) |
| `typecheck` de l'API | **19 erreurs TS, toutes dans `admin-access.spec.ts` et `roles.guard.spec.ts`** (module introuvable, `RolesGuard` attend un argument) | prédit : « un rouge de `typecheck` sur ce fichier, versé séparément » (Vitest transpile sans typer, D262) |

## Où la prédiction de `regle-portes.md` § 1 est CONTREDITE (D291)

1. **MD-9 et MD-10 dans l'intégration** : la règle prédisait « verts avant ET après ». Ils sont **ROUGES** : ils retrouvent le lecteur par son nom (`ADMIN_ACCOUNT_READER`) pour compter ses appels, et le lecteur n'existe pas — le test le dit par une assertion (« le lecteur du compte … n'existe pas : expected null not to be null »). Le mécanisme est le bon (un rouge d'assertion, pas de collecte) ; la prédiction était fausse, parce qu'un compteur de lectures exige qu'il y ait quelque chose à compter. Leur moitié « une route non ADMIN ne lit rien » est mesurée DANS L'UNITAIRE, où elle est verte avant et après.
2. **MD-6 « côté jamais admis »** : prédit rouge — il l'est, mais **par l'absence du lecteur**, pas par un 2xx. Le défaut du jeton (réponse 2xx sur une base en panne) est sans objet avant le code : aucune lecture n'a lieu. La mesure de MD-6 qui compte se fait APRÈS le code.
3. **Le fichier de l'unitaire du module pur est tombé à la collecte**, comme prédit ; ses 9 cas ne sont pas lus comme des rouges.

## Ce que ces rouges NE prouvent PAS (écrit pour ne pas se lire comme tenu)

- Que la **garde de source** morde : elle sera mutée par `neutralize-r72.py` après le code.
- Que **la mesure de MD-5 (rétrogradé pendant l'action)** soit un entrelacement forcé sans fenêtre de course : le test attend un signal posé par le handler ; elle rougit ici par la 403 attendue après la rétrogradation, mais « l'action en cours se termine » (200) passe aujourd'hui aussi — la moitié de la limite écrite est donc **verte avant ET après**, la moitié « le geste suivant est refusé » est rouge.
- Le **coût** d'une lecture de plus (MD-16, non mesuré).
