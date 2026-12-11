# D384 — règle des portes (commitée avant leur passe)
Dans cet ordre, APRÈS la dernière modification, depuis la racine : `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`, `pnpm test:int`, `pnpm test:e2e` (deux passes). Puis `python neutralisation/neutralize-r86.py` (mode complet), puis les campagnes désignées par `python neutralisation/lancer-campagnes.py --plage 8f750ce^..HEAD`, chacune déclarée par son chemin complet dès sa désignation.
- Secteur seulement (R-9) ; lancé depuis `C:/…` (majuscule), jamais `c:\…` (D360).
- Une porte rouge se rapporte telle quelle ; un rejeu unique n'est décidé que pour un fichier HORS du lot, et il s'écrit (D348, D377).
- Rien n'est déclaré vert sans avoir été lancé ; les chiffres sont ceux de la sortie, extracteur vérifié contre la sortie brute (D275).
- Aucune édition de fichier pendant qu'une porte tourne (D270).
