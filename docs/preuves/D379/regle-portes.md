# D379 — règle des portes (écrite et commitée AVANT leur passe)

- **Quand** : après la dernière modification, sur secteur (sinon aucune commande : R-9 de D340), poste tenu éveillé (S-338), arbre propre, `chrome` 0, `headless_shell` 0, Docker et `zwadj-db` en marche.
- **Ordre** : `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`, `pnpm test:int`, `pnpm test:e2e` (DEUX passes complètes de suite : R-4).
- **Un rouge** : lu avant tout rejeu (D270). Un rouge de la spec `r62` sur un PIN : le lot n'a pas tenu, on l'écrit. Un rouge d'un test hors lot : un seul rejeu décidé après lecture, déclaré.
- **R-3** : la garde mord toujours — l'écran neutralisé pour laisser le PIN dans le champ après l'envoi et dans l'adresse fait rougir la spec corrigée par un appel `expect` (attendu et reçu lus) ; puis `neutralize-r62.py` joué EN ENTIER (`--int --e2e`), toutes les cibles mordues, 0 muette, 0 non mesurée.
- **Campagnes** : celles que désigne `neutralisation/lancer-campagnes.py` ET `neutralize-r62.py` (qui joue la spec) à la main si elle n'est pas désignée ; dire laquelle a été jouée.
- **Chaque compte s'imprime avec ce qu'il a parcouru et son attendu** (D290).
- **Pièces** : les journaux sont MASQUÉS (PIN et jetons des comptes jetables, nom d'utilisateur du poste) ; audits de secrets (a) et (b) avant de commiter les pièces.
