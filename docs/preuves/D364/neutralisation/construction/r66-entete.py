#!/usr/bin/env python3
"""Campagne de neutralisation — RANG 66 (D364) : ce qu'une case du Calendrier montre — une marque par créneau, la case colorée seulement quand tous ses créneaux sont dans le même état, le texte pour lecteur d'écran.

Ce que le lot ajoute, et que chaque cible neutralise (une garde neuve dont on n'a pas montré qu'elle mord est une assurance sans mesure) :
  · les MARQUES (`venue-calendar.tsx`) : une par créneau, à l'état de CE créneau, dans l'ordre de la réponse, aux classes de la légende, décoratives (M-*) ;
  · la CASE : colorée quand tous les créneaux ont le même état, `is-mixed` sinon, `is-empty` sans créneau (C-*) ;
  · le TEXTE pour lecteur d'écran : chaque créneau, son état, la langue, les séparateurs (T-*) ;
  · la FEUILLE du Pro (`theme.css`) : la rangée qui passe à la ligne, le contour des marques, aucun remplissage propre, la case mixte d'un week-end, les propriétés logiques (S-*) ; les catalogues (K-*) ;
  · le navigateur réel (`--e2e`) : la spec `e2e/specs/r66-marques-calendrier.e2e.ts` (X-*).
Usage, depuis la RACINE du monorepo :
    python3 neutralisation/neutralize-r66.py            # les cibles unitaires (aucune base, aucun navigateur) — les cibles du navigateur sont COMPTÉES « non jouées »
    python3 neutralisation/neutralize-r66.py --e2e      # + les cibles du navigateur réel (Playwright, la pile e2e : serveurs de développement sur 3100/3101/5273/5274)
    R66_DECOUVERTE=1 python3 neutralisation/neutralize-r66.py [--e2e]   # n'écrit AUCUN verdict : liste les tests qui rougissent, par cible
Codes de sortie : 0 = tout joué, tout a mordu ; 1 = au moins une garde MUETTE ; 2 = pré-vol rouge, ERREUR DE SCRIPT, vitest non attendu, calibration manquée, contrôle R-1 manqué, ou arbre non conforme.

⛔ L'EMPREINTE DU HARNAIS EN TÊTE DE CHAQUE JOURNAL ; un harnais modifié en cours de campagne ⇒ la campagne rejouée EN ENTIER.
⛔ UNE MORSURE SE LIT, ELLE NE SE DÉDUIT PAS D'UN CODE DE SORTIE (D304, D305, D312, D316, D352) : au moins un test en échec, le titre attendu marqué en échec ET la PREMIÈRE ligne du bloc « FAIL … > titre » une
`AssertionError`. Un plantage, un délai, un plafond de console, une collecte à zéro, une erreur de requête de Testing Library : jamais une morsure. Dans le navigateur, une assertion web-first expirée ou une assertion `expect(` (D323).
⛔ VITEST 3.2.7 : toute autre version ⇒ refus de juger.
⛔ LA MUTATION SE PROUVE POSÉE (D286) : substitution = ancre 1 → 0 ET marqueur n → n + 1 ; insertion = ancre 1 → 1 ET marqueur n → n + 1. Un remplacement n'est jamais une sous-chaîne de son ancre (D325).
⛔ UNE MUTATION ÉQUIVALENTE SE RETIRE PAR ÉCRIT. Retirée d'avance, avec son motif : « un bouton de créneau apparaît à l'étape DATE du parcours » (l'assertion adaptée de `walkin-journey`, `/^Soirée/`) — aucune mutation SIMPLE
ne le produit (à l'étape date aucun jour n'est choisi, donc la liste des créneaux n'a rien à rendre) : l'adaptation est mesurée verte avant et après le code, elle n'est pas une garde neuve.
⛔ SURVIVRE À UN SIGNAL : sauvegarde sur DISQUE avant toute mutation, restaurée au démarrage suivant.
⛔ LES TITRES ATTENDUS SE RELÈVENT (`R66_DECOUVERTE=1`), ils ne s'écrivent pas de mémoire.
⛔ LE CONTRÔLE R-1 (consigne du rang 66) n'est pas une mutation : une COMPARAISON — aucune ligne d'`apps/api`, de `packages/api-client`, de `packages/types`, de `packages/ui`, aucune migration, depuis `7cb68e6`.
⛔ CE QUE CETTE CAMPAGNE NE MESURE PAS (écrit, pas tu) : (1) un VRAI NAVIGATEUR hors des cibles `--e2e` ; (2) la justesse de l'arabe (`docs/preuves/D364/arabe-a-relire.md`) ; (3) la lisibilité À L'ŒIL des couleurs
des marques (très pâles, celles de la légende : regard de Ko) ; (4) la règle « une journée = ses créneaux » (non codée, `docs/preuves/D364/regle-du-jour.md`).

POURQUOI IL EXISTE : CLAUDE.md, « une garde qui ne mord pas n'est pas une garde ». Lecteur, calibration et boucle : COPIÉS de `neutralize-r65.py` (lui-même copié de `neutralize-r64.py`) par
`docs/preuves/D364/neutralisation/construction/assembler-r66.py` ; changent le jeu de cibles, la table des mesures, le SHA du contrôle d'invariance et son périmètre.
"""
