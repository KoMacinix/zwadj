# D368 — les rouges contre le code d'avant (`a95519c`), AVANT le premier commit de code (D334, 5)

Pièces : `avant-pro.txt`, `avant-existants.txt`, `avant-e2e.txt`, `avant-e2e-existant.txt` (sorties brutes MASQUÉES, avec l'empreinte sha256 de chaque fichier de test joué et de ses aides) ; classement : `lecture-rouges.txt` (lecteur calibré sur sept bras). Joués le 04/12/2026, sur secteur, depuis un chemin en `C:` (la première tentative, depuis `c:` minuscule, a été REFUSÉE par le script avant tout test : note de D360).

| famille | résultat | classement |
|---|---|---|
| pro (4 fichiers) | 39 en échec, 10 passés (49) | **39 `AssertionError`** : 33 dans `staff-members-section.test.tsx` (sur 35), 5 dans `staff-members-source-guard.test.ts`, 1 dans `staff-access-source-guard.test.ts` ; **1 fichier tombé à la collecte** : `staff-members.test.ts` (le module n'existe pas) — ce n'est PAS une morsure |
| les 2 tests verts de la section | L-4 (un employé ne voit rien) et L-5 (couche éteinte) : ce qui ne change pas | prédit |
| existants (9 fichiers, NON modifiés, double étendu) | **183 passés sur 183** | prédit |
| e2e `r70` | **3 en échec sur 3** (+ 1 passé : le projet d'échauffement) | **3 assertions web-first expirées**, attendu et reçu lus (D323) : le bouton « Ajouter un membre » (lu avec le repli « texte absent ») n'est pas trouvé |
| e2e existantes `r63`, `r64`, `r69` (NON modifiées) | **7 passés sur 7** | prédit |

Les prédictions de la règle des portes tiennent. Aucun test n'a été corrigé après ces rouges à cette écriture ; toute correction ultérieure sera déclarée (empreinte avant / après, motif) et rejouée contre le code d'avant.

⛔ **Deux fichiers EXISTANTS modifiés par ces tests**, déclarés à la table : `staff-doubles.ts` (les quatre routes des membres, implémentées honnêtement ; elles levaient « pas utilisé ») et `staff-access-source-guard.test.ts` (les trois exemptions « aucun écran avant le lot e » retirées).
