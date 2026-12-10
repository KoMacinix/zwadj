# D380 — règle des portes (écrite et commitée AVANT leur passe)

- **Quand** : après la dernière modification, sur secteur (sinon aucune commande : R-9 de D340), poste tenu éveillé, arbre propre, `C:/…`.
- **Ordre** : `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`, `pnpm test:int`, `pnpm test:e2e` (deux passes : le lot ne touche aucun chemin e2e, mais la règle tient).
- **Preuve d'après (R-5)** : le fichier Pro seul × 100 à 0 rouge ; et × 200 pour le fichier client s'il a été rouvert (R-4). Un rouge de CE fichier ⇒ ARRÊT et rapport.
- **La porte `test`** : un rouge d'un test HORS lot (autre fichier) est lu avant tout rejeu ; un seul rejeu décidé après lecture, déclaré (règle de D379). Un rouge de la famille « DeletionSection / ProVenuesProvider » dans un autre fichier du relevé le rend nommé au backlog (R-4).
- **Neutralisation (R-5)** : la synchronisation ajoutée est retirée (mutation versée), la série P est rejouée, le rouge revient lu en `AssertionError` de la garde console avec le nom du composant ; restauration prouvée par empreinte (arbre identique).
- **Campagnes** : celles que désigne `neutralisation/lancer-campagnes.py` (croisement avec `git diff --name-only`) et, à la main, celles qui jouent `account-settings-page.test.tsx` (`neutralize-r32.py`, `neutralize-adm2.py` si elle le lit) ; dire lesquelles ont été jouées.
- **Chaque compte s'imprime avec ce qu'il a parcouru et son attendu** (D290).
