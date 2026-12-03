#!/usr/bin/env python3
"""Campagne de neutralisation — RANG 67 (D365) : « bloquer le 13 » ne ferme que ce qui COMMENCE le 13 — la règle du jour dans le serveur, sans migration.

Ce que le lot ajoute, et que chaque cible neutralise (une garde neuve dont on n'a pas montré qu'elle mord est une assurance sans mesure) :
  · la FORME d'une journée entière, lue à ALGER sur les deux bouts (`availability-time.ts`, `availability-engine.ts`) (F-*) ;
  · la RÈGLE du début et ses deux bornes ; la branche « à des heures » qui garde le recouvrement (R-*) ;
  · le MOTEUR qui appelle le helper (M-*) ;
  · la POSE d'un blocage : le helper, TOUS les candidats, le refus qui demeure (P-*) ;
  · l'ACCEPTATION d'une demande : le helper, TOUS les blocages, le refus qui demeure (A-*) ;
  · le PANNEAU du jour du Pro (`block-time.ts`) : la journée suivante n'est plus listée, le blocage à des heures et la période qui contient la date le restent (Q-*) ;
  · le navigateur réel (`--e2e`) : la spec `e2e/specs/r67-regle-du-jour.e2e.ts` (X-*).
Usage, depuis la RACINE du monorepo :
    python3 neutralisation/neutralize-r67.py                  # les cibles unitaires (aucune base, aucun navigateur) — les autres sont COMPTÉES « non jouées »
    python3 neutralisation/neutralize-r67.py --int --e2e      # + l'intégration (PostgreSQL `zwadj_test`) et le navigateur réel (Playwright, la pile e2e sur 3100/3101/5273/5274)
    R67_DECOUVERTE=1 python3 neutralisation/neutralize-r67.py --int --e2e   # n'écrit AUCUN verdict : liste les tests qui rougissent, par cible
Codes de sortie : 0 = tout joué, tout a mordu ; 1 = au moins une garde MUETTE ; 2 = pré-vol rouge, ERREUR DE SCRIPT, vitest non attendu, calibration manquée, contrôle R-1 manqué, ou arbre non conforme.

⛔ L'EMPREINTE DU HARNAIS EN TÊTE DE CHAQUE JOURNAL ; un harnais modifié en cours de campagne ⇒ la campagne rejouée EN ENTIER.
⛔ UNE MORSURE SE LIT, ELLE NE SE DÉDUIT PAS D'UN CODE DE SORTIE (D304, D305, D312, D316, D352) : au moins un test en échec, le titre attendu marqué en échec ET la PREMIÈRE ligne du bloc « FAIL … > titre » une
`AssertionError`. Un plantage, un délai, un plafond de console, une collecte à zéro, une erreur de requête de Testing Library, une `Error` de supertest : jamais une morsure. Dans le navigateur, une assertion web-first expirée ou une assertion `expect(` (D323).
⛔ VITEST 3.2.7 : toute autre version ⇒ refus de juger.
⛔ LA MUTATION SE PROUVE POSÉE (D286) : substitution = ancre 1 → 0 ET marqueur n → n + 1. Un remplacement n'est jamais une sous-chaîne de son ancre (D325).
⛔ UNE MUTATION ÉQUIVALENTE SE RETIRE PAR ÉCRIT. Retirée d'avance, avec son motif : « la requête de pré-filtre devient plus large » (retirer `startsAt: { lt: blockedUntil }` de la pose) — le helper juge chaque candidat, un
sur-ensemble ne change aucun verdict.
⛔ SURVIVRE À UN SIGNAL : sauvegarde sur DISQUE avant toute mutation, restaurée au démarrage suivant.
⛔ LES TITRES ATTENDUS SE RELÈVENT (`R67_DECOUVERTE=1`), ils ne s'écrivent pas de mémoire.
⛔ LE CONTRÔLE R-1 (consigne du rang 67) n'est pas une mutation : une COMPARAISON — aucune ligne de `packages/api-client`, de `packages/types`, de `packages/ui`, d'`apps/client`, d'`apps/api/prisma` (donc aucune migration), depuis `1c8b190`.
⛔ CE QUE CETTE CAMPAGNE NE MESURE PAS (écrit, pas tu) : (1) un VRAI NAVIGATEUR hors des cibles `--e2e` ; (2) la contradiction préexistante des blocages à des heures dans les salles « une réservation par jour » ; (3) la
garantie entre deux réservations (la contrainte de la base, non mutée : mesurée par M7, `docs/preuves/D365/mesures/`).

POURQUOI IL EXISTE : CLAUDE.md, « une garde qui ne mord pas n'est pas une garde ». Lecteur, calibration et boucle : COPIÉS de `neutralize-r65.py` par `docs/preuves/D365/neutralisation/construction/assembler-r67.py` ;
changent le jeu de cibles, la table des mesures, le SHA du contrôle d'invariance et son périmètre.
"""
