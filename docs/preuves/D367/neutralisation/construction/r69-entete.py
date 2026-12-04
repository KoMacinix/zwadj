#!/usr/bin/env python3
"""Campagne de neutralisation — RANG 69 (D367) : un geste refusé sur une demande de réservation garde son message à l'écran, près de la demande (LD-13) ; `apps/pro` seul.

Ce que le lot ajoute, et que chaque cible neutralise (une garde neuve dont on n'a pas montré qu'elle mord est une assurance sans mesure) :
  · le message TIENT à la demande et survit à la relecture (M-1, M-2) ;
  · il s'efface au geste suivant sur ELLE, et sur elle seule (M-3, M-4) ;
  · une demande partie de la liste affichée l'emporte : l'oubli, et la partition de l'écran (M-5, M-6) ;
  · l'annonce au lecteur d'écran, la langue, la ligne estompée (M-7 à M-9) ;
  · le refus de CAPACITÉ garde son bandeau (M-10) ; la partition des deux écrans, réunie en un endroit (P-1) ;
  · le navigateur réel (`--e2e`) : la spec `e2e/specs/r69-refus-visible.e2e.ts` (X-*).
Usage, depuis la RACINE du monorepo :
    python3 neutralisation/neutralize-r69.py                  # les cibles unitaires (aucun navigateur) — les autres sont COMPTÉES « non jouées »
    python3 neutralisation/neutralize-r69.py --e2e            # + le navigateur réel (Playwright, la pile e2e sur 3100/3101/5273/5274)
    R69_DECOUVERTE=1 python3 neutralisation/neutralize-r69.py --e2e   # n'écrit AUCUN verdict : liste les tests qui rougissent, par cible
Codes de sortie : 0 = tout joué, tout a mordu ; 1 = au moins une garde MUETTE ; 2 = pré-vol rouge, ERREUR DE SCRIPT, vitest non attendu, calibration manquée, contrôle R-1 manqué, ou arbre non conforme.

⛔ L'EMPREINTE DU HARNAIS EN TÊTE DE CHAQUE JOURNAL ; un harnais modifié en cours de campagne ⇒ la campagne rejouée EN ENTIER.
⛔ UNE MORSURE SE LIT, ELLE NE SE DÉDUIT PAS D'UN CODE DE SORTIE (D304, D305, D312, D316, D352) : au moins un test en échec, le titre attendu marqué en échec ET la PREMIÈRE ligne du bloc « FAIL … > titre » une
`AssertionError`. Un plantage, un délai, un plafond de console, une collecte à zéro, une erreur de requête de Testing Library : jamais une morsure. Dans le navigateur, une assertion web-first expirée ou une assertion `expect(` (D323).
⛔ VITEST 3.2.7 : toute autre version ⇒ refus de juger.
⛔ LA MUTATION SE PROUVE POSÉE (D286) : substitution = ancre 1 → 0 ET marqueur n → n + 1. Un remplacement n'est jamais une sous-chaîne de son ancre (D325).
⛔ SURVIVRE À UN SIGNAL : sauvegarde sur DISQUE avant toute mutation, restaurée au démarrage suivant.
⛔ LES TITRES ATTENDUS SE RELÈVENT (`R69_DECOUVERTE=1`), ils ne s'écrivent pas de mémoire.
⛔ LE CONTRÔLE R-1 (consigne du rang 69) n'est pas une mutation : une COMPARAISON — dans la plage CLOSE du lot (départ → le commit du code, forme de S-373 : jamais l'arbre d'aujourd'hui), aucune ligne d'`apps/api`, d'`apps/client`,
de `packages/` (types, ui, api-client, textes) ni de migration.
⛔ CE QUE CETTE CAMPAGNE NE MESURE PAS (écrit, pas tu) : (1) un VRAI NAVIGATEUR hors des cibles `--e2e` ; (2) un lecteur d'écran réel ; (3) le regard sur l'écran (gestes de Ko) ; (4) la liste des visites, dont un défaut voisin est au backlog.

POURQUOI IL EXISTE : CLAUDE.md, « une garde qui ne mord pas n'est pas une garde ». Lecteur, calibration et boucle : COPIÉS de `neutralize-r68.py` par `docs/preuves/D367/neutralisation/construction/assembler-r69.py` ;
changent le jeu de cibles, la table des mesures et le contrôle d'invariance.
"""
