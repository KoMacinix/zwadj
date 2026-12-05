#!/usr/bin/env python3
"""Campagne de neutralisation — RANG 71 (D369) : L36-3c, la fin de session côté serveur — (A) la déconnexion du compte de la salle ferme la session du membre (ME-15), (B) la rotation du secret ferme toutes les sessions
avec la valeur NEUVE `PIN_SECRET_ROTATED` (une migration) ; et deux trous du verrou dans le Pro — (C) la boîte « Changer mon mot de passe » du menu, (D) le mot de passe temporaire d'un membre.

Ce que le lot ajoute, et que chaque cible neutralise (une garde neuve dont on n'a pas montré qu'elle mord est une assurance sans mesure) — les modes de défaillance de `docs/preuves/D369/modes-de-defaillance.md` :
  · (A) l'ordre et les cookies (module pur `account-logout.ts`), l'instruction du magasin (session VIVANTE, ligne de journal, acteur lu en base), le contrôleur (haché, cookie du membre effacé s'il est présenté) (A-*) ;
  · (B) la fin des sessions vivantes par la valeur neuve, dans la transaction, comptée à l'identique par le `--dry-run`, la ligne de journal, l'enveloppe, la migration, le type partagé (B-*) ;
  · (C) la boîte du menu fermée au verrou (C-*) ; (D) le temporaire effacé au verrou, la marque du portillon, la phrase au même responsable (D-*) ;
  · le navigateur réel (`--e2e`) : la spec `e2e/specs/r71-fin-de-session.e2e.ts` (X-*).
Usage, depuis la RACINE du monorepo :
    python3 neutralisation/neutralize-r71.py                  # les cibles unitaires — celles d'intégration et du navigateur sont COMPTÉES « non jouées »
    python3 neutralisation/neutralize-r71.py --int --e2e      # + PostgreSQL réel (`test:int`) et le navigateur réel (la pile e2e sur 3100/3101/5273/5274)
    R71_DECOUVERTE=1 python3 neutralisation/neutralize-r71.py --int --e2e   # n'écrit AUCUN verdict : liste les tests qui rougissent, par cible
Codes de sortie : 0 = tout joué, tout a mordu ; 1 = au moins une garde MUETTE ; 2 = pré-vol rouge, ERREUR DE SCRIPT, vitest non attendu, calibration manquée, contrôle de périmètre manqué, ou arbre non conforme.

⛔ L'EMPREINTE DU HARNAIS EN TÊTE DE CHAQUE JOURNAL ; un harnais modifié en cours de campagne ⇒ la campagne rejouée EN ENTIER.
⛔ UNE MORSURE SE LIT, ELLE NE SE DÉDUIT PAS D'UN CODE DE SORTIE (D304, D305, D312, D316, D352) : au moins un test en échec, le titre attendu marqué en échec ET la PREMIÈRE ligne du bloc « FAIL … > titre » une
`AssertionError`. Un plantage, un délai, un plafond de console, une collecte à zéro, une erreur de requête de Testing Library : jamais une morsure. Dans le navigateur, une assertion web-first expirée ou une assertion `expect(` (D323).
⛔ VITEST 3.2.7 : toute autre version ⇒ refus de juger.
⛔ LA MUTATION SE PROUVE POSÉE (D286) : substitution = ancre 1 → 0 ET marqueur n → n + 1. Un remplacement n'est jamais une sous-chaîne de son ancre (D325).
⛔ SURVIVRE À UN SIGNAL : sauvegarde sur DISQUE avant toute mutation, restaurée au démarrage suivant.
⛔ LES TITRES ATTENDUS SE RELÈVENT (`R71_DECOUVERTE=1`), ils ne s'écrivent pas de mémoire.
⛔ LE CONTRÔLE DE PÉRIMÈTRE (consigne du rang 71, R-3 et table d'ouverture § D) n'est pas une mutation : une COMPARAISON — dans la plage CLOSE du lot (départ → le commit du code, forme de S-373 : jamais l'arbre
d'aujourd'hui), aucune ligne d'`apps/client`, de `packages/ui`, de `packages/api-client`, et UNE seule migration : celle du lot.
⛔ CE QUE CETTE CAMPAGNE NE MESURE PAS (écrit, pas tu) : (1) qu'aucune IMAGE de la boîte du menu ou du temporaire ne soit peinte entre le rendu verrouillé et l'effet qui ferme (MD-C5, MD-D10 : la condition AU RENDU
est une défense en profondeur ; retirer seule cette condition laisse jsdom vert — mutation ÉQUIVALENTE dans jsdom, sans cible) ; (2) une requête TIERCE sans `SameSite` (raisonnement) ; (3) une réponse perdue sur le
réseau ; (4) un lecteur d'écran réel et le regard sur l'écran (gestes de Ko).

POURQUOI IL EXISTE : CLAUDE.md, « une garde qui ne mord pas n'est pas une garde ». Lecteur, calibration et boucle : COPIÉS de `neutralize-r70.py` ; changent le jeu de cibles, la table des mesures et le contrôle de
périmètre.
"""
