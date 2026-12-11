# R-1 (1) — le défaut, reproduit sur beab3e0

Pièce brute : `docs/preuves/D384/rouges/integration-sortie.txt` (nom d'utilisateur masqué). Horloge figée au 11/12/2026 13 h 00 à Alger, fuseau du processus `America/Los_Angeles`, PostgreSQL réel (`test:int`).
- création officielle datée du 10/12/2026 : **201** `DEVIS-2026-0001-0001 v1` (attendu 400) ;
- brouillon daté du 10/12/2026 : **201** `BROUILLON-2026-…` (attendu 400) ;
- révision datée du 10/12/2026 : **201** `…-0001 v2` (attendu 400), brouillon compris ;
- minuit : à 23 h 00 UTC le 10/12 (minuit à Alger) et à 23 h 30 UTC, le 10/12 est accepté (201).
Le défaut est celui du backlog `[API][NB-6 / A-13]` : un devis pour une date passée est accepté. ⚠ Une première passe de ce fichier avait un attendu écrit de mémoire (`VENUE_NOT_FOUND` pour la salle d'un autre pro, le code réel est `QUOTE_NOT_FOUND`) : corrigé AVANT la passe versée ; cette correction est dite ici parce que c'est la faute que la règle « aucune valeur attendue de mémoire » vise.
