#!/usr/bin/env python3
"""Campagne de neutralisation — RANG 70 (D368) : L36-4e, la gestion des membres par le Manager (K-19 à K-22) ; `apps/pro` et les catalogues FR et AR.

Ce que le lot ajoute, et que chaque cible neutralise (une garde neuve dont on n'a pas montré qu'elle mord est une assurance sans mesure) :
  · LA RÈGLE DU SECRET (R-2), point par point : le portillon, l'historique, le stockage, l'attribut, l'acquittement, le démontage, la fonction de séparation (S-1 à S-9) ;
  · sous le verrou (S-298, LA-5, LA-6) : la carte reste montée, aucune lecture, les boîtes se ferment (V-1 à V-4) ;
  · la liste : états, dates au fuseau d'Alger, MA ligne sans gestes, réponses mal formées, panne, un employé (L-1 à L-10) ;
  · la création (C-1 à C-6), les gestes derrière leur boîte et la relecture (G-1 à G-5), l'échec près de la ligne (F-1 à F-4), la table d'accès (A-1, A-2) ;
  · le navigateur réel (`--e2e`) : la spec `e2e/specs/r70-gestion-membres.e2e.ts` (X-*).
Usage, depuis la RACINE du monorepo :
    python3 neutralisation/neutralize-r70.py                  # les cibles unitaires (aucun navigateur) — les autres sont COMPTÉES « non jouées »
    python3 neutralisation/neutralize-r70.py --e2e            # + le navigateur réel (Playwright, la pile e2e sur 3100/3101/5273/5274)
    R70_DECOUVERTE=1 python3 neutralisation/neutralize-r70.py --e2e   # n'écrit AUCUN verdict : liste les tests qui rougissent, par cible
Codes de sortie : 0 = tout joué, tout a mordu ; 1 = au moins une garde MUETTE ; 2 = pré-vol rouge, ERREUR DE SCRIPT, vitest non attendu, calibration manquée, contrôle R-1 manqué, ou arbre non conforme.

⛔ L'EMPREINTE DU HARNAIS EN TÊTE DE CHAQUE JOURNAL ; un harnais modifié en cours de campagne ⇒ la campagne rejouée EN ENTIER.
⛔ UNE MORSURE SE LIT, ELLE NE SE DÉDUIT PAS D'UN CODE DE SORTIE (D304, D305, D312, D316, D352) : au moins un test en échec, le titre attendu marqué en échec ET la PREMIÈRE ligne du bloc « FAIL … > titre » une
`AssertionError`. Un plantage, un délai, un plafond de console, une collecte à zéro, une erreur de requête de Testing Library : jamais une morsure. Dans le navigateur, une assertion web-first expirée ou une assertion `expect(` (D323).
⛔ VITEST 3.2.7 : toute autre version ⇒ refus de juger.
⛔ LA MUTATION SE PROUVE POSÉE (D286) : substitution = ancre 1 → 0 ET marqueur n → n + 1. Un remplacement n'est jamais une sous-chaîne de son ancre (D325).
⛔ SURVIVRE À UN SIGNAL : sauvegarde sur DISQUE avant toute mutation, restaurée au démarrage suivant.
⛔ LES TITRES ATTENDUS SE RELÈVENT (`R70_DECOUVERTE=1`), ils ne s'écrivent pas de mémoire.
⛔ LE CONTRÔLE R-1 (consigne du rang 70) n'est pas une mutation : une COMPARAISON — dans la plage CLOSE du lot (départ → le commit du code, forme de S-373 : jamais l'arbre d'aujourd'hui), aucune ligne d'`apps/api`, d'`apps/client`,
de `packages/types`, `packages/ui`, `packages/api-client`, ni de migration (`packages/i18n`, les catalogues, est du lot).
⛔ CE QUE CETTE CAMPAGNE NE MESURE PAS (écrit, pas tu) : (1) un VRAI NAVIGATEUR hors des cibles `--e2e` ; (2) un lecteur d'écran réel ; (3) le regard sur l'écran, dont l'arabe à 360 px (gestes de Ko) ; (4) le serveur des membres
(mesuré par `neutralize-r56.py`).

POURQUOI IL EXISTE : CLAUDE.md, « une garde qui ne mord pas n'est pas une garde ». Lecteur, calibration et boucle : COPIÉS de `neutralize-r69.py` par `docs/preuves/D368/neutralisation/construction/assembler-r70.py` ;
changent le jeu de cibles, la table des mesures et le contrôle d'invariance.
"""
