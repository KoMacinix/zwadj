#!/usr/bin/env python3
"""Campagne de neutralisation — RANG 65 (D363) : bloquer une date depuis le Calendrier (« Bloquer cette date », « Débloquer », pour le Manager ET l'employé ; les mêmes routes, la même règle, les mêmes refus que « Ma salle »).

Ce que le lot ajoute, et que chaque cible neutralise (une garde neuve dont on n'a pas montré qu'elle mord est une assurance sans mesure) :
  · les helpers PURS d'une date (`block-time.ts`) : l'enveloppe jusqu'à la fin du dernier créneau (minuit franchi), les périodes qui touchent la date, celle qui la couvre en entier, celle qui la dépasse (P-*) ;
  · le crochet COMMUN (`availability-blocks.ts`) que « Ma salle » et le Calendrier emploient tous deux : la charge utile, la liste affichée, les rappels, la lecture des refus, la garde de forme d'une liste du réseau (A-*) ;
  · le PANNEAU du jour (`calendar-day-blocks.tsx`) : le geste offert après la lecture seulement, absent d'un jour déjà bloqué en entier, masqué par la table des capacités, la confirmation d'une période plus large, le filtre des périodes du jour (C-*) ;
  · le CALENDRIER (`venue-calendar.tsx`, `calendar-page.tsx`) : le paramètre `blocking` (le parcours « Nouvelle réservation » sans geste), le rechargement qui garde le jour choisi, la clé par jour, la phrase d'invite (V-*) ;
  · le volet de « Ma salle » (`blocks-section.tsx`), que l'extraction ne doit pas avoir changé (S-*) ; les catalogues (K-*) ;
  · le navigateur réel (`--e2e`) : la spec `e2e/specs/r65-blocage-calendrier.e2e.ts` (X-*).
Usage, depuis la RACINE du monorepo :
    python3 neutralisation/neutralize-r65.py            # les cibles unitaires (aucune base, aucun navigateur) — les cibles du navigateur sont COMPTÉES « non jouées »
    python3 neutralisation/neutralize-r65.py --e2e      # + les cibles du navigateur réel (Playwright, la pile e2e : serveurs de développement sur 3100/3101/5273/5274)
    R65_DECOUVERTE=1 python3 neutralisation/neutralize-r65.py [--e2e]   # n'écrit AUCUN verdict : liste les tests qui rougissent, par cible
Codes de sortie : 0 = tout joué, tout a mordu ; 1 = au moins une garde MUETTE ; 2 = pré-vol rouge, ERREUR DE SCRIPT, vitest non attendu, calibration manquée, contrôle R-1 manqué, ou arbre non conforme.

⛔ L'EMPREINTE DU HARNAIS EN TÊTE DE CHAQUE JOURNAL ; un harnais modifié en cours de campagne ⇒ la campagne rejouée EN ENTIER.
⛔ UNE MORSURE SE LIT, ELLE NE SE DÉDUIT PAS D'UN CODE DE SORTIE (D304, D305, D312, D316, D352) : au moins un test en échec, le titre attendu marqué en échec ET la PREMIÈRE ligne du bloc « FAIL … > titre » une
`AssertionError`. Un plantage, un délai, un plafond de console, une collecte à zéro, une erreur de requête de Testing Library : jamais une morsure. Dans le navigateur, une assertion web-first expirée (D323).
⛔ VITEST 3.2.7 : toute autre version ⇒ refus de juger.
⛔ LA MUTATION SE PROUVE POSÉE (D286) : substitution = ancre 1 → 0 ET marqueur n → n + 1 ; insertion = ancre 1 → 1 ET marqueur n → n + 1. Un remplacement n'est jamais une sous-chaîne de son ancre (D325).
⛔ UNE MUTATION ÉQUIVALENTE SE RETIRE PAR ÉCRIT. Retirées d'avance, avec leur motif : « la dépendance `[venues, venueId, from, to]` du crochet perd `to` ou `from` » — dans l'usage du lot le panneau est REMONTÉ à chaque date (clé par
jour, V-6) et « Ma salle » garde une fenêtre figée : aucun test ne peut voir ce changement.
⛔ SURVIVRE À UN SIGNAL : sauvegarde sur DISQUE avant toute mutation, restaurée au démarrage suivant.
⛔ LES TITRES ATTENDUS SE RELÈVENT (`R65_DECOUVERTE=1`), ils ne s'écrivent pas de mémoire.
⛔ LE CONTRÔLE R-1 (consigne du rang 65) n'est pas une mutation : une COMPARAISON — aucune ligne d'`apps/api`, de `packages/api-client`, de `packages/types`, de `packages/ui`, aucune migration, ni `apps/pro/src/staff/staff-access.ts`
(la table des accès : les deux lignes du geste existent déjà), depuis `28dc35d`.
⛔ CE QUE CETTE CAMPAGNE NE MESURE PAS (écrit, pas tu) : (1) un VRAI NAVIGATEUR hors des cibles `--e2e` ; (2) la justesse de l'arabe (`docs/preuves/D363/arabe-a-relire.md`) ; (3) une table du SERVEUR changée en vrai : le geste est
mesuré en remplaçant `peut` dans le test ; (4) l'effet de minuit (une soirée qui finit à 02:00 et le blocage de la journée suivante) : c'est le comportement de l'API, que la spec RELÈVE sans l'imposer ; (5) le COÛT de la lecture
des blocages à chaque jour choisi.

POURQUOI IL EXISTE : CLAUDE.md, « une garde qui ne mord pas n'est pas une garde ». Lecteur, calibration et boucle : COPIÉS de `neutralize-r64.py` (lui-même copié de `neutralize-r63.py`) par
`docs/preuves/D363/neutralisation/construction/assembler-r65.py` ; changent le jeu de cibles, la table des mesures, le SHA du contrôle d'invariance et son périmètre.
"""
