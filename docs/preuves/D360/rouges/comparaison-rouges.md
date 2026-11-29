# D360 — les rouges unitaires, joués DEUX fois : avant et après la réinitialisation du poste (consigne de reprise de Ko, 28/11/2026, point 2)

| | première passe | rejeu |
|---|---|---|
| pièce brute (masquée) | `rouge-pro.txt` | `rouge-pro-reprise.txt` |
| lecture | `lecture-rouge-pro.txt` | `lecture-rouge-pro-reprise.txt` |
| quand | 26/11/2026, ≈ 11:30 (heure du poste) | 29/11/2026, 00:23:54 → 00:24:24 |
| sur quel arbre | `900b2e7` + les tests du lot NON commités (empreintes de l'en-tête) | `77dd30a` (les mêmes tests, COMMITÉS), arbre propre (`git status --short` : 0 ligne) |
| état machine | **non relevé** pendant le jeu (secteur à l'ouverture, ≈ 10:00) | relevé avant et après : **SECTEUR**, RAM libre 6 919 puis 6 842 Mo, `chrome` 0, `headless_shell` 0, `node` 0 |
| outillage | Node 22.14.0, pnpm 10.34.4 (installé par npm, `AppData\Roaming\npm\pnpm.CMD`), Python 3.14.3, Git 2.5x, Docker 29.8.0 | Node 22.23.5, pnpm 10.34.4 (par corepack, `Program Files\nodejs\pnpm.CMD`), Python 3.15.2, Git 2.56.1, Docker 29.9.3 |
| vitest | 3.2.7 | 3.2.7 |
| code de sortie | 1 | 1 |
| fichiers | 7 en échec sur 7, 1 tombé à la collecte (`staff-pin-input.test.ts`) | **identique** |
| tests | 59 en échec, 98 passés sur 157 | **identique** |
| classes de la première ligne | `TypeError` 38, `AssertionError` 15, `Error` 6 | **identique** |
| (classe, titre) de chaque échec | 59 couples | **les 59 mêmes** (comparaison d'ensembles : 0 seulement dans la première, 0 seulement dans le rejeu) |
| empreintes sha256 des 10 fichiers joués (tests et aides) | en-tête de `rouge-pro.txt` | **identiques une à une** (10 sur 10) |
| occurrences du nom d'utilisateur masquées | 16 | 15 |
| durée | 46 s | 28 s |

## Les deux écarts, et ce qu'ils sont

1. **15 occurrences masquées au lieu de 16** : l'en-tête « commande » de la première passe portait le chemin de `pnpm` installé par npm dans le profil de l'utilisateur (`C:\Users\<utilisateur masqué>\AppData\Roaming\npm\pnpm.CMD`) ; sur le poste réinstallé, `pnpm` vient de corepack, sous `C:\Program Files\nodejs\` — un chemin qui ne contient pas le nom. Les 15 autres occurrences (les chemins de l'arbre dans la sortie de vitest) sont les mêmes. **Écart d'outillage, expliqué ligne à ligne** (diff des occurrences masquées : une seule ligne diffère).
2. **28 s au lieu de 46 s** : **ce n'est pas une mesure** (D290 : la première passe n'a pas d'état machine relevé, les deux postes n'ont pas le même outillage, aucune durée n'entre dans une décision de ce lot). Écrit pour ne pas être lu comme un gain.

## Ce que la comparaison établit

Le poste réinstallé et son outillage neuf **ne changent aucun verdict** des rouges unitaires : les tests du lot, joués contre l'arbre sans code de production, rougissent des mêmes 59 façons. Ce n'est pas une preuve que la suite entière se comporte de même : les six portes, sur ce poste, le diront.
