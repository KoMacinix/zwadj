# D360 — lecture des rouges unitaires (première passe, 26/11/2026, avant la réinitialisation du poste)

**Joués** le 26/11/2026 vers 11:30 (heure du poste) par `python3 docs/preuves/D360/rouges/jouer-rouges.py <dossier hors dépôt> rouge pro`, sur l'arbre de `900b2e7` (la règle des portes commitée) avec les tests du lot NON commités et AUCUN fichier de production du lot (`git status` du moment : 6 fichiers modifiés, 3 tests neufs, le spec e2e neuf, des pièces). **L'état machine n'a PAS été relevé pendant ce jeu** (l'outil ne le relève pas) : à l'ouverture du lot, ≈ 10:00, le poste était sur secteur ; à 21:55, sur batterie ; entre les deux, rien n'est mesuré — **un verdict de test n'est pas une durée** (D290), mais la condition est dite. Lus par `docs/preuves/D360/rouges/lire-rouges.py` (copie de celui de D359, calibré à chaque lancement sur les deux sorties connues de D355 : les deux bras ont rendu leur verdict). Sortie brute masquée : `rouge-pro.txt` (16 occurrences du nom d'utilisateur remplacées, 0 restante) ; lecture : `lecture-rouge-pro.txt`. Les empreintes sha256 de chaque fichier de test joué sont dans l'en-tête de `rouge-pro.txt` et ont été **re-vérifiées identiques** le 26/11 à 21:56 et le 28/11 (`etat-arret-batterie.md`, § 2).

## Les chiffres

vitest 3.2.7, code 1, 46 s : **7 fichiers en échec sur 7, 59 tests en échec et 98 passés sur 157 ; 1 fichier tombé à la collecte** (`staff-pin-input.test.ts` : l'import `./staff-pin-input` est introuvable). Classe de la PREMIÈRE ligne du bloc d'échec : **`TypeError` 38, `AssertionError` 15, `Error` 6**.

| fichier | tests | en échec | ce qui fait rougir |
|---|---|---|---|
| `staff-pin-input.test.ts` | — | collecte | le module de la règle de saisie n'existe pas (rouge d'ABSENCE) |
| `staff-pin-screen.test.tsx` | 20 | 20 | `TypeError` : le catalogue n'a pas `staff.ui.pin` (rouge d'ABSENCE) |
| `staff-lock.test.tsx` | 18 | 17 | `TypeError` pour la plupart (les clés `staff.ui.pin`) ; `AssertionError` sur l'interrogation (aucune minuterie n'existe) |
| `staff-layer-state.test.ts` | 50 | 7 | **ME-4 : 2 `AssertionError`** (l'époque n'avance pas quand une lecture rend un autre membre) ; **« même état » : 1 `AssertionError`** (une lecture qui n'apporte rien rend un objet neuf) ; le reste, `TypeError` ou `AssertionError` d'exports absents (`STAFF_POLL_INTERVAL_MS`, `shouldPollStaff`, `isLockedState`) |
| `staff-layer-context.test.tsx` | 24 | 4 | `TypeError` : `pinLogin` n'existe pas ; `AssertionError` : `locked` et `lastMember` absents |
| `staff-entry-screen.test.tsx` | 14 | 1 | le test S-310 réécrit : `TypeError` (`T.pin.label`) |
| `staff-source-guard.test.ts` | 31 | 10 | `AssertionError` (le périmètre parcouru, la règle de la minuterie) et `Error` (6 : la lecture d'un fichier de production qui n'existe pas) |

## Ce qui confirme et ce qui contredit la règle des portes (§ 1), écrit pour pouvoir être contredit

- **Confirmé — les trois rouges de DÉFAUT** par `AssertionError` sur du code qui existe : ME-4 (2) et « une lecture qui n'apporte rien rend le même état » (1). Ce sont les défauts LB-14 et LB-15 de la lecture adverse, mesurés.
- **Confirmé — la garde posée, pas un rouge** : « COUCHE ÉTEINTE — aucune minuterie armée, aucune lecture de plus » (`staff-lock.test.tsx`) est **VERTE** sur le code d'avant : il n'y a aucune minuterie aujourd'hui. Elle existe pour que la neutralisation (une minuterie couche éteinte) la fasse rougir.
- **Contredit (a)** : `staff-lock.test.tsx` devait « tomber à la COLLECTE » ; il ne tombe pas — ses imports existent tous (le faux serveur étendu est dans l'arbre de travail) —, ses tests tournent et lèvent un `TypeError` sur `T.pin`.
- **Contredit (b)** : le test S-310 réécrit devait rougir par `AssertionError` ; il rougit par `TypeError`, pour la même raison (le catalogue). Ce n'est donc **pas** une preuve de morsure : la morsure de ce test viendra de `neutralize-r62.py` (cible W-1).
- **Contredit (c)** : sur le bloc « même état » de `staff-layer-state.test.ts`, 1 test sur 2 rougit par `AssertionError` et l'autre par `TypeError` (`isLockedState` n'est pas exporté).
- **Non joué** : le rouge de la limite 2 (la sonde contraire de K-17) ; voir `blocage-sonde-1.md`.

## Ce que ces rouges prouvent, et ce qu'ils ne prouvent pas

Ils prouvent que les tests du lot **ne passent pas à vide** sur le code d'avant, et que trois d'entre eux voient un défaut réel. Ils ne prouvent **pas** qu'une garde mord : sauf ces trois, ce sont des rouges d'ABSENCE (un module, une clé de catalogue, une fonction qui manquent). **La morsure de chaque garde vient de `neutralize-r62.py`.**
