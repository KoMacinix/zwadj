# D378 — la mesure d'AVANT et sa conclusion (R-1 c), étiquetée (D291)

Poste sur SECTEUR à chaque passe (`_index.txt`), `chrome` 0, `headless_shell` 0, RAM libre 6,9 à 7,5 Go, tenu éveillé. Arbre : `ae8db98` + les seules pièces de ce lot (aucun fichier de test ni de production modifié). Instrument : `docs/preuves/D378/outils/compter-act.py`, calibré à deux bras (cas connu de D377 : 5 = 2 + 2 + 1 ; cas vide : 0). Journaux masqués (nom d'utilisateur → `<utilisateur>`, 0 occurrence restante).

| Série | Passes | Passes avec avertissement dans le fichier | Avertissements |
|---|---|---|---|
| S1 fichier seul, repos | 10 | **0** | 0 |
| S2 suite `apps/client`, repos | 5 | **0** | 0 |
| S3 porte `pnpm test` complète, repos | 3 | **0** | 0 |
| S4 fichier seul, SOUS 12 boucles CPU (diagnostic, non certifiant ; déclenché par la règle) | 20 | **1** (la première, `S4-S1-01`) | 5 = 2 `BookingsSection` + 2 `VisitBookingsSection` + 1 `DeletionSection` |

- **MESURÉ — reproduit** : 1 passe sur 20 sous charge, 0 sur 18 au repos. La passe fautive (`S4-S1-01`, code 1) est **identique à la pièce de D377** : même test (« ⚠ un premier chiffre refusé reste SEUL… »), mêmes cinq avertissements dans le même ordre, même `AssertionError: 5 avertissement(s) de console dans un fichier NON exempté`. Le fichier lu est bien celui qui a tourné (« 10 tests », `S1-01`).
- **MESURÉ — le troisième émetteur** : `DeletionSection` (rectification de la lecture adverse). Aucun composant hors des trois.
- **MESURÉ — l'attribution** : les cinq lignes sont sous l'en-tête `stderr |` du test dont la dernière instruction est synchrone après le formulaire (`lecture-attentes.md`, ligne « un premier chiffre refusé »). **LU** : aucune attente du fichier ne porte sur un des trois chargements.
- **INFÉRÉ** (non mesuré) : la cause est « une mise à jour qui arrive après la fin du test » — c'est la lecture du code (`useEffect` → `load` → `setRows` après `await`) ; aucune sonde n'a fait voir l'ordre entre le dernier `expect` et le `setRows`. Ce que la correction mesurera : si les trois chargements sont attendus, l'avertissement ne peut plus tomber.
- **Limite écrite** : la seule passe fautive est la **première** de la série, juste après le démarrage des boucles ; un effet d'échauffement (cache de transformation froid) n'est PAS séparé de l'effet de charge. Un seul événement sur 20 : la fréquence est **mal connue** (D374 le disait de son propre fichier).
- **Défaut d'instrument, écrit ICI** : `_charge.txt` dit « boucles démarrées : 0 sur 12 » ; **faux** — un relevé à l'instant a montré 13 processus `node` (12 boucles + vitest) et un CPU à ≈ 50 %. Le compte `HasExited` des processus lancés est lu trop tôt ; la pièce est versée telle quelle (D295), la charge a bien eu lieu.

⇒ Règle de décision, point 4 : la conclusion « mise à jour après la fin du test » est **MESURÉE quant à l'attribution** (test, composants) et **INFÉRÉE quant au mécanisme**. R-2 s'applique : correction de synchronisation dans le TEST seul.
