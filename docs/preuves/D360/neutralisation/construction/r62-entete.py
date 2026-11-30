#!/usr/bin/env python3
"""Campagne de neutralisation — RANG 62 (D360), lot L36-4b : le PIN et le verrouillage, à l'écran (le choix du membre, le champ du PIN, l'envoi à vol unique, le PIN nulle part, l'écran de verrouillage modal, l'interrogation de K-17
toutes les 30 secondes et au retour de focus, l'effacement du brouillon quand une autre personne déverrouille, le focus rendu).

Ce que le lot ajoute, et que chaque cible neutralise (une garde neuve dont on n'a pas montré qu'elle mord est une assurance sans mesure) :
  · la RÈGLE DE SAISIE du PIN (`staff-pin-input.ts`) : chiffres arabo-indiens convertis, le reste écarté, la longueur de `STAFF_LIMITS.PIN_LENGTH` (I-*) ;
  · l'ÉCRAN du PIN (`staff-pin-screen.tsx`) : le champ (`type`, `inputMode`, `autoComplete`, `name`, `dir`, aucun `maxLength`), l'envoi à vol unique et à la dernière frappe, la saisie VIDÉE avant l'attente, trois sortes d'échec,
    l'aide permanente sans décompte, le déblocage par le mot de passe, la boîte modale de verrouillage, le focus (N-*) ;
  · l'AIGUILLAGE (`staff-entry-screen.tsx`) entre le choix du membre et le mot de passe (W-*) ;
  · le FOURNISSEUR (`staff-layer-context.tsx`) : `pinLogin` qui adopte, une seule minuterie de 30 s armée seulement tant qu'un membre est identifié, la visibilité et le focus, une lecture SILENCIEUSE, la réponse la plus
    ancienne jetée, le membre verrouillé nommé (F-*) ;
  · la LOGIQUE PURE (`staff-layer-state.ts`) : un autre membre vu par une lecture efface le brouillon, une lecture qui n'apporte rien rend le même état, qui interroge (T-*) ;
  · la GARDE (`staff-gate.tsx`) : le focus rendu à la réouverture (Y-*) ;
  · les CATALOGUES (C-*) ;
  · le navigateur réel (`--e2e`) : la spec `e2e/specs/r62-pin-verrouillage.e2e.ts` (X-*).
Usage, depuis la RACINE du monorepo :
    python3 neutralisation/neutralize-r62.py            # les cibles unitaires (aucune base, aucun navigateur) — les cibles du navigateur sont COMPTÉES « non jouées »
    python3 neutralisation/neutralize-r62.py --e2e      # + les cibles du navigateur réel (Playwright, la pile e2e : serveurs de développement sur 3100/3101/5273/5274)
    R62_DECOUVERTE=1 python3 neutralisation/neutralize-r62.py [--e2e]   # n'écrit AUCUN verdict : liste les tests qui rougissent, par cible
Codes de sortie : 0 = tout joué, tout a mordu ; 1 = au moins une garde MUETTE ; 2 = pré-vol rouge, ERREUR DE SCRIPT, vitest non attendu, calibration manquée, contrôle R-2 manqué, ou arbre non conforme.

⛔ L'EMPREINTE DU HARNAIS EN TÊTE DE CHAQUE JOURNAL : première ligne de la sortie et de CHAQUE journal de mesure ; un harnais modifié en cours de campagne ⇒ la campagne rejouée EN ENTIER.
⛔ UNE MORSURE SE LIT, ELLE NE SE DÉDUIT PAS D'UN CODE DE SORTIE (D304, D305, D312, D316) : la ligne « Tests » compte au moins un test en échec ; le titre attendu y est marqué en échec ET la PREMIÈRE ligne du bloc
« FAIL … > titre » — en-têtes regroupés sautés — est une `AssertionError`. Un plantage (`TypeError`), un délai, un plafond de console, une collecte à zéro, une ERREUR DE REQUÊTE de Testing Library (D352) : jamais une morsure.
Une garde ne rougit que par une assertion NATIVE (`toBe`, `toEqual`, `not.toBeNull()`…).
⛔ VITEST 3.2.7 : la lecture est calibrée sur SA sortie ; toute autre version ⇒ refus de juger.
⛔ LA MUTATION SE PROUVE POSÉE (D286) : ancre 1 → 0 ET marqueur n → n + 1 pour une SUBSTITUTION ; ancre 1 → 1 ET marqueur n → n + 1 pour une INSERTION. ⚠ Le remplacement d'une substitution ne doit jamais être une
SOUS-CHAÎNE de son ancre (D325). ⛔ UNE MUTATION ÉQUIVALENTE SE RETIRE PAR ÉCRIT, avec sa mesure, à la place de la cible retirée.
⛔ SURVIVRE À UN SIGNAL : sauvegarde sur DISQUE avant toute mutation, restaurée au démarrage suivant.
⛔ LES TITRES ATTENDUS SE RELÈVENT, ILS NE S'ÉCRIVENT PAS DE MÉMOIRE : `R62_DECOUVERTE=1` liste, par cible, ce qui rougit.
⛔ LE CONTRÔLE R-2 (consigne du rang 62) n'est pas une mutation : une COMPARAISON — aucune ligne d'`apps/api`, de `packages/api-client`, de `packages/types`, de `packages/ui`, aucune migration, depuis `56f9f2e`. Il imprime ce
qu'il a COMPARÉ à côté de son verdict (D290) et se calibre sur deux bras, en mémoire.
⛔ CE QUE CETTE CAMPAGNE NE MESURE PAS (écrit, pas tu) : (1) un VRAI NAVIGATEUR pour les écrans, hors des cibles `--e2e` : les tests d'écran tournent sous jsdom, qui ne calcule ni la mise en page ni les animations ;
(2) l'ARABE : sa parité est mesurée, sa justesse de traduction ne l'est pas (`docs/preuves/D360/arabe-a-relire.md`) ; (3) le gestionnaire de mots de passe du navigateur et le rendu réel à 360 px (gestes de Ko, `scenarios-ko.md`) ;
(4) la couche éteinte à l'échelle des TRENTE fichiers de test existants : leur garde est de rester verts sans modification (relevé aux portes) ; (5) la fenêtre de ME-4 entre le retour de focus et la réponse (non fermée).

POURQUOI IL EXISTE : CLAUDE.md, « une garde qui ne mord pas n'est pas une garde ». Lecteur, calibration et boucle : COPIÉS de `neutralize-r61.py` (lui-même copié de `neutralize-adm2.py`, calibré D316 / D325 / D332 / D333 /
D347 / D352) par `docs/preuves/D360/neutralisation/assembler-r62.py` ; changent le jeu de cibles et le contrôle d'invariance.
"""

import hashlib
import io
import json
import os
import re
import shutil
import subprocess
import sys

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    sys.stderr.reconfigure(encoding="utf-8", errors="replace")

if not os.path.isfile("pnpm-workspace.yaml"):
    print("✗ À LANCER DEPUIS LA RACINE DU MONOREPO (pnpm-workspace.yaml introuvable).")
    print(f"  dossier courant : {os.getcwd()}")
    print(f"  → python3 neutralisation/{os.path.basename(__file__)}")
    sys.exit(2)

# ⛔ LA PREMIÈRE LIGNE DE LA SORTIE : l'empreinte du fichier qui joue la passe.
EMPREINTE_HARNAIS = hashlib.sha256(open(__file__, "rb").read()).hexdigest()
print(f"empreinte du harnais (sha256) : {EMPREINTE_HARNAIS}  ({os.path.basename(__file__)})")

SAUVEGARDE = ".neutralisation-r62"
MANIFESTE = os.path.join(SAUVEGARDE, "manifeste.json")
JOURNAUX = os.path.join(".neutralisation-journaux", "r62")  # ignoré par git ; ce qu'une décision cite se COPIE (D291), MASQUÉ
ANSI = re.compile(r"\x1b\[[0-9;]*m")
VITEST_ATTENDU = "v3.2.7"
DECOUVERTE = os.environ.get("R62_DECOUVERTE") == "1"
# `R62_FILTRE="N-,F-"` ne joue que les cibles dont l'identifiant commence par l'un de ces préfixes — POUR LA DÉCOUVERTE SEULEMENT : une campagne filtrée n'est pas une campagne verte.
FILTRE = [p for p in os.environ.get("R62_FILTRE", "").split(",") if p]
# `R62_SEULEMENT="N-3,N-4"` rejoue certaines cibles (reprise après un arrêt externe) : DÉCLARÉE, jamais après une modification du harnais (alors : EN ENTIER).
SEULEMENT = [p for p in os.environ.get("R62_SEULEMENT", "").split(",") if p]


def _vitest(paquet: str, fichier: str) -> list[str]:
    return ["pnpm", "--filter", paquet, "exec", "vitest", "run", fichier]


def _vitest_int(fichier: str) -> list[str]:
    # ⚠ `pnpm exec vitest run -c vitest.config.int.ts` échoue sur TOUT fichier d'intégration (« Nest can't resolve dependencies of the JwtAuthGuard »), mesuré à D349 ; la porte passe par le script du paquet.
    return ["pnpm", "--filter", "@zwadj/api", "run", "test:int", fichier]


def _pro(fichier: str) -> list[str]:
    return _vitest("@zwadj/pro", fichier)


MESURES = {
    # ── unitaires : l'app Pro (`@zwadj/pro`, jsdom).
    "regle": _pro("src/staff/staff-pin-input.test.ts"),
    "pin": _pro("src/staff/staff-pin-screen.test.tsx"),
    "verrou": _pro("src/staff/staff-lock.test.tsx"),
    "etat": _pro("src/staff/staff-layer-state.test.ts"),
    "contexte": _pro("src/staff/staff-layer-context.test.tsx"),
    "entree": _pro("src/staff/staff-entry-screen.test.tsx"),
    "catalogue": _pro("src/staff/staff-catalog.test.ts"),
    "sources": _pro("src/staff/staff-source-guard.test.ts"),
    # ── la spec e2e (`--e2e`) : le navigateur réel ; lue par le lecteur Playwright (D323, D347). Les cibles du navigateur mutent le code de l'APPLICATION, jamais la spec.
    "e2e-r62": ["pnpm", "--filter", "@zwadj/e2e", "exec", "playwright", "test", "specs/r62-pin-verrouillage.e2e.ts", "--reporter=list"],
}
MESURES_INT: set[str] = set()
MESURES_E2E = {"e2e-r62"}
MODE = {nom: ("e2e" if nom in MESURES_E2E else "vitest") for nom in MESURES}
AVEC_INT = "--int" in sys.argv
AVEC_E2E = "--e2e" in sys.argv

ETAT = "apps/pro/src/staff/staff-layer-state.ts"
CONTEXTE = "apps/pro/src/staff/staff-layer-context.tsx"
GARDE = "apps/pro/src/staff/staff-gate.tsx"
ENTREE = "apps/pro/src/staff/staff-entry-screen.tsx"
PIN_ECRAN = "apps/pro/src/staff/staff-pin-screen.tsx"
PIN_REGLE = "apps/pro/src/staff/staff-pin-input.ts"
CATALOGUE_FR = "packages/i18n/messages/fr.json"
CATALOGUE_AR = "packages/i18n/messages/ar.json"

CIBLES: list[dict] = []
