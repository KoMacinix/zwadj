#!/usr/bin/env python3
"""Campagne de neutralisation — RANG 64 (D362), lot L36-4d : ce qu'un employé voit à l'écran (la table « entrée ou action → capacité » de l'app Pro, lue par `peut()` ; les entrées et les gestes masqués ; l'écran
fermé ; le rôle retenu sous le verrou ; le refus de capacité lu comme un refus ; la garde de source contre le serveur).

Ce que le lot ajoute, et que chaque cible neutralise (une garde neuve dont on n'a pas montré qu'elle mord est une assurance sans mesure) :
  · la TABLE (`staff-access.ts`) : les entrées, les capacités des actions, les lignes retirées, la couche éteinte, l'identifiant inconnu, le mode (T-*) ;
  · le RÔLE retenu (`staff-layer-state.ts`, `staff-layer-context.tsx`) (L-*) ; le geste masqué et l'écran fermé (`staff-access-view.tsx`) (V-*) ; les routes (`App.tsx`) (R-*) ;
  · la navigation, le menu, le panneau, la portée de salle (N-*) ; les gestes d'écriture (G-*) ; chaque endroit du refus (R-4) (F-*) ; la garde de source (S-*) ; les catalogues (C-*) ;
  · le navigateur réel (`--e2e`) : la spec `e2e/specs/r64-employe-capacites.e2e.ts` (X-*).
Usage, depuis la RACINE du monorepo :
    python3 neutralisation/neutralize-r64.py            # les cibles unitaires (aucune base, aucun navigateur) — les cibles du navigateur sont COMPTÉES « non jouées »
    python3 neutralisation/neutralize-r64.py --e2e      # + les cibles du navigateur réel (Playwright, la pile e2e : serveurs de développement sur 3100/3101/5273/5274)
    R64_DECOUVERTE=1 python3 neutralisation/neutralize-r64.py [--e2e]   # n'écrit AUCUN verdict : liste les tests qui rougissent, par cible
Codes de sortie : 0 = tout joué, tout a mordu ; 1 = au moins une garde MUETTE ; 2 = pré-vol rouge, ERREUR DE SCRIPT, vitest non attendu, calibration manquée, contrôle R-6 manqué, ou arbre non conforme.

⛔ L'EMPREINTE DU HARNAIS EN TÊTE DE CHAQUE JOURNAL ; un harnais modifié en cours de campagne ⇒ la campagne rejouée EN ENTIER.
⛔ UNE MORSURE SE LIT, ELLE NE SE DÉDUIT PAS D'UN CODE DE SORTIE (D304, D305, D312, D316, D352) : au moins un test en échec, le titre attendu marqué en échec ET la PREMIÈRE ligne du bloc « FAIL … > titre » une
`AssertionError`. Un plantage, un délai, un plafond de console, une collecte à zéro, une erreur de requête de Testing Library : jamais une morsure. Dans le navigateur, une assertion web-first expirée (D323).
⛔ VITEST 3.2.7 : toute autre version ⇒ refus de juger.
⛔ LA MUTATION SE PROUVE POSÉE (D286) : substitution = ancre 1 → 0 ET marqueur n → n + 1 ; insertion = ancre 1 → 1 ET marqueur n → n + 1. Un remplacement n'est jamais une sous-chaîne de son ancre (D325).
⛔ UNE MUTATION ÉQUIVALENTE SE RETIRE PAR ÉCRIT : « `sameState` ignore `lastRole` » n'a PAS de cible — le rôle retenu ne change jamais sans que le membre comparé change aussi (le rôle est un champ du membre,
comparé par `sameMember`) : aucun test ne pourrait la voir.
⛔ SURVIVRE À UN SIGNAL : sauvegarde sur DISQUE avant toute mutation, restaurée au démarrage suivant.
⛔ LES TITRES ATTENDUS SE RELÈVENT (`R64_DECOUVERTE=1`), ils ne s'écrivent pas de mémoire.
⛔ LE CONTRÔLE R-6 (consigne du rang 64) n'est pas une mutation : une COMPARAISON — aucune ligne d'`apps/api`, de `packages/api-client`, de `packages/types`, de `packages/ui`, aucune migration, depuis `1f55363`.
(Le cadre copié l'appelle « R-2 », du nom qu'il portait au rang 62 : c'est la même règle, numérotée R-6 par la consigne du rang 64.)
⛔ CE QUE CETTE CAMPAGNE NE MESURE PAS (écrit, pas tu) : (1) un VRAI NAVIGATEUR hors des cibles `--e2e` ; (2) la justesse de l'arabe (`docs/preuves/D362/arabe-a-relire.md`) ; (3) une table du SERVEUR changée en
vrai : les gestes sont mesurés en remplaçant `peut` dans le test ; (4) la couche éteinte à l'échelle des fichiers existants et de la suite e2e : leur garde est de rester verts (portes).

POURQUOI IL EXISTE : CLAUDE.md, « une garde qui ne mord pas n'est pas une garde ». Lecteur, calibration et boucle : COPIÉS de `neutralize-r63.py` (lui-même copié de `neutralize-r62.py`) par
`docs/preuves/D362/neutralisation/construction/assembler-r64.py` ; changent le jeu de cibles, la table des mesures et le SHA du contrôle d'invariance.
"""
