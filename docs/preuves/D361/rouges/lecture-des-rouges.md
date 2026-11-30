# D361 — lecture des rouges, contre l'état d'AVANT le code (D334, item 5)

**Ce qui a été joué** (`docs/preuves/D361/rouges/jouer-rouges.py`, depuis un chemin en `C:` majuscule — note de D360) : les tests du lot, l'arbre de travail portant les TESTS et le faux serveur étendu, **aucun fichier de production du lot** (ni `staff-team-section.tsx`, ni le fournisseur modifié, ni la page Compte modifiée, ni les catalogues). Sorties versées MASQUÉES (jetons : `docs/preuves/D355/neutralisation/masquer-jetons.py` ; nom d'utilisateur : `docs/preuves/D360/masquage/masquer-utilisateur.py`) ; leurs en-têtes portent la commande, le code de sortie et l'empreinte sha256 de CHAQUE fichier de test joué et de ses aides. **Lecture** : `docs/preuves/D361/rouges/lire-rouges.py`, calibré à chaque lancement sur six bras en mémoire (assertion, collecte, `ENOENT`, web-first expiré, délai de test, sans échec) — sa sortie est `lecture-rouges.txt`.

## 1. Les tests unitaires (`rouge-pro.txt`) — `Test Files 3 failed (3)` · `Tests 8 failed | 58 passed (66)`, code 1

| fichier | ce qui rougit | classe lue (première ligne du bloc) | conforme à la règle des portes ? |
|---|---|---|---|
| `staff-team-section.test.tsx` | le FICHIER (`Failed to resolve import "./staff-team-section"`) | collecte | **oui** : rouge d'ABSENCE prédit |
| `staff-layer-context.test.tsx` | les QUATRE cas de « rang 63 — `activate` » (rendu à l'appelant ; 409 qui relit K-17 ; une lecture pendant le PIN ne rouvre pas la garde ; un autre refus sans relecture) | `AssertionError: expected 'undefined' to be 'function'` ×4 | **oui** : rouge de DÉFAUT par assertion prédit (le fournisseur n'a pas d'`activate`) |
| `staff-source-guard.test.ts` | « le fichier de la section est dans le périmètre » | `AssertionError: expected false to be true` | **oui** |
| | « UN SEUL fichier … appelle K-14 … la section « Équipe » » | `AssertionError: expected [] to deeply equal [ 'staff/staff-layer-context.tsx' ]` | **oui** |
| | « le fournisseur rend la réponse de K-14 telle quelle » | `AssertionError: expected -1 to be greater than -1` | **oui** |
| | « la porte n'est offerte qu'à un e-mail DIT vérifié : `=== true` » | `Error: ENOENT: no such file or directory` (le fichier de la section n'existe pas) | **ÉCART À LA PRÉDICTION, déclaré** : la règle des portes annonçait « rouge de DÉFAUT par `AssertionError` » pour les gardes de la seule porte ; celle-ci LIT le fichier de la section avant d'asserter, et le fichier n'existe pas : c'est un rouge d'**ABSENCE**. Sa morsure se prouvera par `neutralize-r63.py` (mutation `=== true` → `!== false`), lue en `AssertionError`. |

Les **58 tests verts** sont ceux qui existaient avant le lot (la garde de source et le fournisseur du lot a et du lot b) : ils restent verts avec les tests neufs et le faux serveur étendu — ce qui dit que l'extension du faux serveur n'a rien changé pour eux.

## 2. L'e2e (`rouge-e2e.txt`) — `2 failed` · `1 passed` (le préchauffage), code 1, 206 s

| test | ce qui rougit | classe lue | conforme ? |
|---|---|---|---|
| E-1 (le chemin réel, R-3) | `expect(locator).toHaveCount(expected)` sur `main.account-main > section` : **Expected: 5 · Received: 4** | web-first expiré, attendu et reçu lus : **morsure** (D323) | **ÉCART DE FORME, déclaré** : la règle des portes annonçait le rouge « sur le titre de la section « Équipe » » ; la spec commence par COMPTER les sections (cinq attendues, S-333), précisément pour que son premier rouge ne dépende d'aucun texte neuf du catalogue (sans quoi le rouge aurait été un `TypeError` sur une clé absente, pas une assertion). Le fond est conforme : une assertion web-first expirée, dans un vrai navigateur, contre la base jetable. |
| E-2 (le pro à e-mail non vérifié) | la même assertion, **Expected: 5 · Received: 4** | web-first expiré : **morsure** | même écart de forme, même fond |

## 3. Verdict

**Prédiction d'ensemble tenue sur le fond** : un rouge d'absence pour la section (collecte), des rouges de défaut par assertion pour le fournisseur (quatre) et pour trois des quatre gardes de la seule porte, des rouges web-first pour l'e2e (deux). **Deux écarts de forme, déclarés** : une garde de source rougit par `ENOENT` (absence) et non par assertion ; l'e2e rougit sur le compte des sections et non sur le titre. Aucun test n'a passé « à vide » : chaque fichier de test neuf ou modifié a au moins un échec contre l'état d'avant.
