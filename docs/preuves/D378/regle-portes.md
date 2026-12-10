# D378 — règle des portes (écrite et commitée AVANT leur passe)

- **Quand** : après la dernière modification, sur secteur (sinon aucune commande : R-9 de D340), poste tenu éveillé, arbre propre.
- **Ordre** : `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`, `pnpm test:int`, `pnpm test:e2e` (deux passes : le lot ne touche aucun chemin e2e, mais la règle tient).
- **Preuve de fiabilité (R-4)** : le fichier seul × 20 ET la porte `test` complète × 5 de suite, toutes vertes, 0 avertissement compté dans ce fichier à chaque passe. Un rouge de CE fichier ⇒ ARRÊT et rapport. Un rouge d'un AUTRE test connu (p. ex. `apps/pro/src/account/account-settings-page.test.tsx`) : noté, il ne compte pas, mais une SIXIÈME passe est alors jouée.
- **Un rouge inconnu** : D270 — le lot ne part pas ; rejeu unique décidé après lecture, jamais avant.
- **Neutralisation (R-3)** : un avertissement `act` provoqué volontairement dans CE fichier de test fait rougir la garde console, par `AssertionError` lue ; restauration prouvée (arbre identique).
- **Campagnes** : celles que désigne `neutralisation/lancer-campagnes.py` (croisement avec `git diff --name-only`) ET, à la main, `neutralize-r32.py` (qui joue ce fichier de test) et `neutralize-fc6.py` ; dire laquelle a été jouée.
- **Chaque compte s'imprime avec ce qu'il a parcouru et son attendu** (D290).
