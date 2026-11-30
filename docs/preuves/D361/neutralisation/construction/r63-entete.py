#!/usr/bin/env python3
"""Campagne de neutralisation — RANG 63 (D361), lot L36-4c : l'activation par le propriétaire, la SEULE PORTE de la couche du personnel (la section « Équipe » de la page Compte, l'avertissement avant la confirmation,
K-14, la précondition « e-mail vérifié », le PIN du Manager montré une fois, le Manager adopté).

Ce que le lot ajoute, et que chaque cible neutralise (une garde neuve dont on n'a pas montré qu'elle mord est une assurance sans mesure) :
  · la SECTION (`staff-team-section.tsx`) : l'avertissement avant tout geste et redit dans la boîte, la boîte avant K-14, « Annuler » qui n'appelle rien, la précondition `emailVerified === true`, la carte qui renvoie vers la
    section e-mail, le formulaire fermé d'office, la confirmation du mot de passe, le contrat importé, le vol unique, l'adoption à l'acquittement et au démontage, les refus distingués, le Manager seul (S-*) ;
  · la PAGE Compte (`account-settings-page.tsx`) : l'ancre de la section e-mail (P-*) ;
  · le FOURNISSEUR (`staff-layer-context.tsx`) : K-14 rendu À L'APPELANT sans état changé ni secret lu, la retenue des lectures pendant le PIN, le 409 qui relit K-17 et lui seul (F-*) ;
  · les CATALOGUES (C-*) ;
  · le navigateur réel (`--e2e`) : la spec `e2e/specs/r63-activation-equipe.e2e.ts` (X-*).
Usage, depuis la RACINE du monorepo :
    python3 neutralisation/neutralize-r63.py            # les cibles unitaires (aucune base, aucun navigateur) — les cibles du navigateur sont COMPTÉES « non jouées »
    python3 neutralisation/neutralize-r63.py --e2e      # + les cibles du navigateur réel (Playwright, la pile e2e : serveurs de développement sur 3100/3101/5273/5274)
    R63_DECOUVERTE=1 python3 neutralisation/neutralize-r63.py [--e2e]   # n'écrit AUCUN verdict : liste les tests qui rougissent, par cible
Codes de sortie : 0 = tout joué, tout a mordu ; 1 = au moins une garde MUETTE ; 2 = pré-vol rouge, ERREUR DE SCRIPT, vitest non attendu, calibration manquée, contrôle R-1 manqué, ou arbre non conforme.

⛔ L'EMPREINTE DU HARNAIS EN TÊTE DE CHAQUE JOURNAL : première ligne de la sortie et de CHAQUE journal de mesure ; un harnais modifié en cours de campagne ⇒ la campagne rejouée EN ENTIER.
⛔ UNE MORSURE SE LIT, ELLE NE SE DÉDUIT PAS D'UN CODE DE SORTIE (D304, D305, D312, D316) : la ligne « Tests » compte au moins un test en échec ; le titre attendu y est marqué en échec ET la PREMIÈRE ligne du bloc
« FAIL … > titre » — en-têtes regroupés sautés — est une `AssertionError`. Un plantage (`TypeError`), un délai, un plafond de console, une collecte à zéro, une ERREUR DE REQUÊTE de Testing Library (D352) : jamais une morsure.
Une garde ne rougit que par une assertion NATIVE (`toBe`, `toEqual`, `not.toBeNull()`…). Dans le navigateur, une assertion web-first expirée qui porte l'appel `expect(` est une morsure (D323).
⛔ VITEST 3.2.7 : la lecture est calibrée sur SA sortie ; toute autre version ⇒ refus de juger.
⛔ LA MUTATION SE PROUVE POSÉE (D286) : ancre 1 → 0 ET marqueur n → n + 1 pour une SUBSTITUTION ; ancre 1 → 1 ET marqueur n → n + 1 pour une INSERTION. ⚠ Le remplacement d'une substitution n'est jamais une
SOUS-CHAÎNE de son ancre (D325). ⛔ UNE MUTATION ÉQUIVALENTE SE RETIRE PAR ÉCRIT, avec sa mesure, à la place de la cible retirée.
⛔ SURVIVRE À UN SIGNAL : sauvegarde sur DISQUE avant toute mutation, restaurée au démarrage suivant.
⛔ LES TITRES ATTENDUS SE RELÈVENT, ILS NE S'ÉCRIVENT PAS DE MÉMOIRE : `R63_DECOUVERTE=1` liste, par cible, ce qui rougit.
⛔ LE CONTRÔLE R-1 (consigne du rang 63) n'est pas une mutation : une COMPARAISON — aucune ligne d'`apps/api`, de `packages/api-client`, de `packages/types`, de `packages/ui`, aucune migration, depuis `588dfeb`. Il imprime
ce qu'il a COMPARÉ à côté de son verdict (D290) et se calibre sur deux bras, en mémoire. (Le cadre copié l'appelle « R-2 », du nom qu'il portait au rang 62 : c'est la même règle, numérotée R-1 par la consigne du rang 63.)
⛔ CE QUE CETTE CAMPAGNE NE MESURE PAS (écrit, pas tu) : (1) un VRAI NAVIGATEUR pour les écrans, hors des cibles `--e2e` : les tests d'écran tournent sous jsdom ; (2) l'ARABE : sa parité est mesurée, sa justesse de
traduction ne l'est pas (`docs/preuves/D361/arabe-a-relire.md`) ; (3) le rendu réel à 360 px et le gestionnaire de mots de passe (gestes de Ko, `docs/preuves/D361/scenarios-ko.md`) ; (4) la couche éteinte à l'échelle des
trente-deux fichiers de test existants et de la suite e2e : leur garde est de rester verts sans modification (relevé aux portes) ; (5) ME-15, la fenêtre de la déconnexion du compte : MESURÉE à part, dans un navigateur
(`docs/preuves/D361/me15/`), NON corrigée (L36-3c).

POURQUOI IL EXISTE : CLAUDE.md, « une garde qui ne mord pas n'est pas une garde ». Lecteur, calibration et boucle : COPIÉS de `neutralize-r62.py` (lui-même copié de `neutralize-r61.py`, calibré D316 / D325 / D332 / D333 /
D347 / D352 / D360) par `docs/preuves/D361/neutralisation/construction/assembler-r63.py` ; changent le jeu de cibles, la table des mesures et le SHA du contrôle d'invariance.
"""
