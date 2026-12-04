#!/usr/bin/env python3
"""Campagne de neutralisation — RANG 68 (D366) : « Accepter » juge la même heure que l'écran dans une salle « une réservation par jour » — la fenêtre jugée, l'acceptation, la pose ; sans migration.

Ce que le lot ajoute, et que chaque cible neutralise (une garde neuve dont on n'a pas montré qu'elle mord est une assurance sans mesure) :
  · la FENÊTRE JUGÉE (`booking-window.ts`, `judgedWindow`) : le mode de la salle, la réservation sans créneau, le jour de l'événement lu en UTC (F-*) ; les jours d'événement du pré-filtre de la pose (E-*) ;
  · l'ACCEPTATION d'une demande : la fenêtre jugée, le chargement des blocages qui la SUIT, le mode et le créneau lus sous le verrou (A-*) ;
  · la POSE d'un blocage : la fenêtre jugée, les DEUX branches de son pré-filtre, le mode de la salle, toutes les candidates (P-*) ;
  · le navigateur réel (`--e2e`) : la spec `e2e/specs/r68-accepter-heure-ecran.e2e.ts` (X-*).
Usage, depuis la RACINE du monorepo :
    python3 neutralisation/neutralize-r68.py                  # les cibles unitaires (aucune base, aucun navigateur) — les autres sont COMPTÉES « non jouées »
    python3 neutralisation/neutralize-r68.py --int --e2e      # + l'intégration (PostgreSQL `zwadj_test`) et le navigateur réel (Playwright, la pile e2e sur 3100/3101/5273/5274)
    R68_DECOUVERTE=1 python3 neutralisation/neutralize-r68.py --int --e2e   # n'écrit AUCUN verdict : liste les tests qui rougissent, par cible
Codes de sortie : 0 = tout joué, tout a mordu ; 1 = au moins une garde MUETTE ; 2 = pré-vol rouge, ERREUR DE SCRIPT, vitest non attendu, calibration manquée, contrôle R-4 manqué, ou arbre non conforme.

⛔ L'EMPREINTE DU HARNAIS EN TÊTE DE CHAQUE JOURNAL ; un harnais modifié en cours de campagne ⇒ la campagne rejouée EN ENTIER.
⛔ UNE MORSURE SE LIT, ELLE NE SE DÉDUIT PAS D'UN CODE DE SORTIE (D304, D305, D312, D316, D352) : au moins un test en échec, le titre attendu marqué en échec ET la PREMIÈRE ligne du bloc « FAIL … > titre » une
`AssertionError`. Un plantage, un délai, un plafond de console, une collecte à zéro, une erreur de requête de Testing Library, une `Error` de supertest : jamais une morsure. Dans le navigateur, une assertion web-first expirée ou une assertion `expect(` (D323).
⛔ VITEST 3.2.7 : toute autre version ⇒ refus de juger.
⛔ LA MUTATION SE PROUVE POSÉE (D286) : substitution = ancre 1 → 0 ET marqueur n → n + 1. Un remplacement n'est jamais une sous-chaîne de son ancre (D325).
⛔ SURVIVRE À UN SIGNAL : sauvegarde sur DISQUE avant toute mutation, restaurée au démarrage suivant.
⛔ LES TITRES ATTENDUS SE RELÈVENT (`R68_DECOUVERTE=1`), ils ne s'écrivent pas de mémoire.
⛔ LE CONTRÔLE R-4 (consigne du rang 68) n'est pas une mutation : une COMPARAISON — dans la plage CLOSE du lot (départ → le commit du code, forme de S-368 : jamais l'arbre d'aujourd'hui), aucune ligne de `packages/types`, de `packages/ui`,
d'`apps/client`, d'`apps/pro`, d'`apps/api/prisma` (donc aucune migration), et dans `packages/api-client` des lignes de COMMENTAIRE seulement.
⛔ CE QUE CETTE CAMPAGNE NE MESURE PAS (écrit, pas tu) : (1) un VRAI NAVIGATEUR hors des cibles `--e2e` ; (2) l'écart écran / « Accepter » entre deux réservations (hors lot) ; (3) la garantie entre deux réservations (la contrainte de la base,
non mutée : mesurée par M7, `docs/preuves/D366/mesures/`) ; (4) la course d'un créneau modifié pendant une acceptation.

POURQUOI IL EXISTE : CLAUDE.md, « une garde qui ne mord pas n'est pas une garde ». Lecteur, calibration et boucle : COPIÉS de `neutralize-r67.py` par `docs/preuves/D366/neutralisation/construction/assembler-r68.py` ;
changent le jeu de cibles, la table des mesures et le contrôle d'invariance.
"""
