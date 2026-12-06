#!/usr/bin/env python3
"""Campagne de neutralisation — RANG 61 (D359), lot L36-4a : le portillon du personnel par mot de passe (les écrans de l'app Pro : l'état de la couche, la garde, l'identification, le secret rendu une fois, le changement
de mot de passe, le menu, le brouillon qui porte son propriétaire, la liste des salles derrière le portillon).

Ce que le lot ajoute, et que chaque cible neutralise (une garde neuve dont on n'a pas montré qu'elle mord est une assurance sans mesure) :
  · la LOGIQUE PURE (`staff-layer-state.ts`) : « inconnu » n'est jamais « éteint », la garde ouverte seulement couche éteinte ou membre actif, le refus de session, l'époque, le verrou voulu, les lectures retenues,
    le propriétaire du brouillon, l'horloge des opérations (S-*) ;
  · le CLASSEMENT des erreurs (`staff-errors.ts`) : refus ≠ limite de débit ≠ panne (E-*) ;
  · l'INTERRUPTEUR unique du 401 (`staff-refusal.ts`, `auth-context.tsx`) (R-*, A-*) ;
  · la FABRIQUE par défaut et son remplacement de test (`staff-default-client.ts`, `test-setup.ts`) (D-*) ;
  · le FOURNISSEUR (`staff-layer-context.tsx`) : K-17 lu, une panne, l'ordre des réponses, le secret qui n'y entre jamais, « Verrouiller » et « Quitter ce poste » (P-*) ;
  · la GARDE (`staff-gate.tsx`, `require-pro.tsx`) : aucun enfant pendant le chargement, l'application d'hier couche éteinte, l'application masquée et inerte sous un verrou (G-*) ;
  · l'IDENTIFICATION, le SECRET, le CHANGEMENT de mot de passe, le MENU (N-*, W-*, M-*, H-*) ;
  · le BROUILLON (`walkin-draft-context.tsx`) et la LISTE des salles (`pro-venues-context.tsx`) (B-*, V-*) ;
  · le MONTAGE (`App.tsx`) et les CATALOGUES (K-*, C-*) ;
  · le navigateur réel (`--e2e`) : la spec `e2e/specs/r61-portillon-personnel.e2e.ts` (X-*, N-8, H-4, V-1).
Usage, depuis la RACINE du monorepo :
    python3 neutralisation/neutralize-r61.py            # les cibles unitaires (aucune base, aucun navigateur) — les cibles du navigateur sont COMPTÉES « non jouées »
    python3 neutralisation/neutralize-r61.py --e2e      # + les cibles du navigateur réel (Playwright, la pile e2e : serveurs de développement sur 3100/3101/5273/5274)
    R61_DECOUVERTE=1 python3 neutralisation/neutralize-r61.py [--e2e]   # n'écrit AUCUN verdict : liste les tests qui rougissent, par cible
Codes de sortie : 0 = tout joué, tout a mordu ; 1 = au moins une garde MUETTE ; 2 = pré-vol rouge, ERREUR DE SCRIPT, vitest non attendu, calibration manquée, contrôle R-2 manqué, ou arbre non conforme.

⛔ L'EMPREINTE DU HARNAIS EN TÊTE DE CHAQUE JOURNAL (consigne, § 3) : première ligne de la sortie et de CHAQUE journal de mesure ; un harnais modifié en cours de campagne ⇒ la campagne rejouée EN ENTIER.
⛔ UNE MORSURE SE LIT, ELLE NE SE DÉDUIT PAS D'UN CODE DE SORTIE (D304, D305, D312, D316) : la ligne « Tests » compte au moins un test en échec ; le titre attendu y est marqué en échec ET la PREMIÈRE ligne du bloc
« FAIL … > titre » — en-têtes regroupés sautés — est une `AssertionError`. Un plantage (`TypeError`), un délai, un plafond de console, une collecte à zéro, une ERREUR DE REQUÊTE de Testing Library (D352, S-192 refusée) :
jamais une morsure. Une garde ne rougit que par une assertion NATIVE (`toBe`, `toEqual`, `not.toBeNull()`…).
⛔ VITEST 3.2.7 : la lecture est calibrée sur SA sortie ; toute autre version ⇒ refus de juger.
⛔ LA MUTATION SE PROUVE POSÉE (D286) : ancre 1 → 0 ET marqueur n → n + 1 pour une SUBSTITUTION ; ancre 1 → 1 ET marqueur n → n + 1 pour une INSERTION. ⚠ Le remplacement d'une substitution ne doit jamais être une
SOUS-CHAÎNE de son ancre (D325). ⛔ UNE MUTATION ÉQUIVALENTE SE RETIRE PAR ÉCRIT, avec sa mesure, à la place de la cible retirée.
⛔ SURVIVRE À UN SIGNAL : sauvegarde sur DISQUE avant toute mutation, restaurée au démarrage suivant.
⛔ LES TITRES ATTENDUS SE RELÈVENT, ILS NE S'ÉCRIVENT PAS DE MÉMOIRE : `R61_DECOUVERTE=1` liste, par cible, ce qui rougit.
⛔ LE CONTRÔLE R-2 (consigne du rang 61) n'est pas une mutation : une COMPARAISON — aucune ligne d'`apps/api`, de `packages/api-client`, de `packages/types`, de `packages/ui`, aucune migration, dans la plage CLOSE `2441c31..56f9f2e` du rang 61 (D366, R-6). Il imprime ce
qu'il a COMPARÉ à côté de son verdict (D290) et se calibre sur deux bras, en mémoire.
⛔ CE QUE CETTE CAMPAGNE NE MESURE PAS (écrit, pas tu) : (1) un VRAI NAVIGATEUR pour les écrans, hors des cibles `--e2e` : les tests d'écran tournent sous jsdom, qui ne calcule ni la mise en page ni les animations ;
(2) l'ARABE : sa parité est mesurée, sa justesse de traduction ne l'est pas (`docs/preuves/D359/arabe-a-relire.md`) ; (3) le gestionnaire de mots de passe du navigateur et le rendu réel à 360 px (gestes de Ko, `scenarios-ko.md`) ;
(4) la couche éteinte à l'échelle des TRENTE fichiers de test existants : leur garde est de rester verts sans modification (relevé aux portes, `--tout`).

POURQUOI IL EXISTE : CLAUDE.md, « une garde qui ne mord pas n'est pas une garde ». Lecteur, calibration et boucle : COPIÉS de `neutralize-adm2.py` (lui-même copié de `neutralize-adm1.py`, de `neutralize-r43.py`, calibré
D316 / D325 / D332 / D333 / D347 / D352) par `docs/preuves/D359/neutralisation/assembler.py` ; changent le jeu de cibles et le contrôle d'invariance.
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

SAUVEGARDE = ".neutralisation-r61"
MANIFESTE = os.path.join(SAUVEGARDE, "manifeste.json")
JOURNAUX = os.path.join(".neutralisation-journaux", "r61")  # ignoré par git ; ce qu'une décision cite se COPIE (D291), MASQUÉ
ANSI = re.compile(r"\x1b\[[0-9;]*m")
VITEST_ATTENDU = "v3.2.7"
DECOUVERTE = os.environ.get("R61_DECOUVERTE") == "1"
# `R61_FILTRE="S-,Q-"` ne joue que les cibles dont l'identifiant commence par l'un de ces préfixes — POUR LA DÉCOUVERTE SEULEMENT : une campagne filtrée n'est pas une campagne verte.
FILTRE = [p for p in os.environ.get("R61_FILTRE", "").split(",") if p]
# `R61_SEULEMENT="S-3,S-4"` rejoue certaines cibles (reprise après un arrêt externe) : DÉCLARÉE, jamais après une modification du harnais (alors : EN ENTIER).
SEULEMENT = [p for p in os.environ.get("R61_SEULEMENT", "").split(",") if p]


def _vitest(paquet: str, fichier: str) -> list[str]:
    return ["pnpm", "--filter", paquet, "exec", "vitest", "run", fichier]


def _vitest_int(fichier: str) -> list[str]:
    # ⚠ `pnpm exec vitest run -c vitest.config.int.ts` échoue sur TOUT fichier d'intégration (« Nest can't resolve dependencies of the JwtAuthGuard »), mesuré à D349 ; la porte passe par le script du paquet.
    return ["pnpm", "--filter", "@zwadj/api", "run", "test:int", fichier]


def _pro(fichier: str) -> list[str]:
    return _vitest("@zwadj/pro", fichier)


MESURES = {
    # ── unitaires : l'app Pro (`@zwadj/pro`, jsdom).
    "etat": _pro("src/staff/staff-layer-state.test.ts"),
    "erreurs": _pro("src/staff/staff-errors.test.ts"),
    "refus": _pro("src/staff/staff-refusal.test.ts"),
    "defaut": _pro("src/staff/staff-default-client.test.ts"),
    "contexte": _pro("src/staff/staff-layer-context.test.tsx"),
    "garde": _pro("src/staff/staff-gate.test.tsx"),
    "entree": _pro("src/staff/staff-entry-screen.test.tsx"),
    "secret": _pro("src/staff/staff-secret-screen.test.tsx"),
    "mdp": _pro("src/staff/staff-password-form.test.tsx"),
    "menu": _pro("src/staff/staff-session-menu.test.tsx"),
    "propriete": _pro("src/staff/staff-draft-owner.test.tsx"),
    "liste": _pro("src/staff/staff-venues-gate.test.tsx"),
    "catalogue": _pro("src/staff/staff-catalog.test.ts"),
    "sources": _pro("src/staff/staff-source-guard.test.ts"),
    # ── un test EXISTANT : le brouillon du parcours sur place (D345) — le lot en change le fournisseur.
    "brouillon": _pro("src/dashboard/walkin-draft.test.tsx"),
    # ── la spec e2e (`--e2e`) : le navigateur réel ; lue par le lecteur Playwright (D323, D347). Les cibles du navigateur mutent le code de l'APPLICATION, jamais la spec.
    "e2e-r61": ["pnpm", "--filter", "@zwadj/e2e", "exec", "playwright", "test", "specs/r61-portillon-personnel.e2e.ts", "--reporter=list"],
}
MESURES_INT: set[str] = set()
MESURES_E2E = {"e2e-r61"}
MODE = {nom: ("e2e" if nom in MESURES_E2E else "vitest") for nom in MESURES}
AVEC_INT = "--int" in sys.argv
AVEC_E2E = "--e2e" in sys.argv

ETAT = "apps/pro/src/staff/staff-layer-state.ts"
ERREURS = "apps/pro/src/staff/staff-errors.ts"
REFUS = "apps/pro/src/staff/staff-refusal.ts"
DEFAUT = "apps/pro/src/staff/staff-default-client.ts"
SETUP = "apps/pro/src/test-setup.ts"
CONTEXTE = "apps/pro/src/staff/staff-layer-context.tsx"
GARDE = "apps/pro/src/staff/staff-gate.tsx"
ENTREE = "apps/pro/src/staff/staff-entry-screen.tsx"
SECRET = "apps/pro/src/staff/staff-secret-screen.tsx"
MDP = "apps/pro/src/staff/staff-password-form.tsx"
DIALOGUE = "apps/pro/src/staff/staff-password-dialog.tsx"
REQUIRE_PRO = "apps/pro/src/auth/require-pro.tsx"
AUTH = "apps/pro/src/auth/auth-context.tsx"
ENTETE = "apps/pro/src/shell/pro-header.tsx"
BROUILLON = "apps/pro/src/dashboard/walkin-draft-context.tsx"
FOURNISSEUR = "apps/pro/src/shell/pro-venues-context.tsx"
APP = "apps/pro/src/App.tsx"
CATALOGUE_FR = "packages/i18n/messages/fr.json"
CATALOGUE_AR = "packages/i18n/messages/ar.json"

CIBLES: list[dict] = []


def cible(libelle: str, fichier: str, avant: str, apres: str, mesures: dict[str, str], genre: str = "substitution") -> None:
    """`mesures` : {nom de mesure → sous-chaîne du titre du test qui doit rougir}. Chaque mesure doit mordre.
    `genre` (D286 — chaque genre a SON arithmétique) : « substitution » = ancre 1→0 ET marqueur n→n+1 ; « insertion » = le remplacement CONTIENT l'ancre, qui doit
    donc SURVIVRE (1→1) tandis que le marqueur passe de n à n+1."""
    CIBLES.append({"libelle": libelle, "fichier": fichier, "avant": avant, "apres": apres, "mesures": mesures, "genre": genre})


A_DECOUVRIR = "?"

# ═══ LES CIBLES (rang 61, D359) — chaque garde neuve est neutralisée ; les titres se RELÈVENT par `R61_DECOUVERTE=1`, ils ne s'écrivent pas de mémoire ═══════════════════════════════════════════════════════════

# ── S — la LOGIQUE PURE du portillon (`staff-layer-state.ts`).
cible("S-1. ⛔ S-295 — une PANNE de K-17 est lue « couche éteinte » (la garde s'ouvre sur une panne)", ETAT,
      'return state.phase === "idle" ? state : { ...state, phase: "unknown", member: null };', 'return state.phase === "idle" ? state : { ...state, phase: "off", member: null };',
      {"etat": "⛔ UNE PANNE DE K-17 N'EST JAMAIS LUE « ÉTEINT » : l'état « inconnu », la garde r"})
cible("S-2. ⛔ S-295 — la garde est ouverte pendant l'état « inconnu »", ETAT,
      'return state.phase === "off" || state.phase === "active";', 'return state.phase === "off" || state.phase === "active" || state.phase === "unknown";',
      {"etat": "⛔ UNE PANNE DE K-17 N'EST JAMAIS LUE « ÉTEINT » : l'état « inconnu », la garde r"})
cible("S-3. ⛔ ME-13 — un refus de session n'est pas lu quand la couche est « éteinte » (allumée depuis un autre poste, rien ne met dehors)", ETAT,
      'state.phase === "off" || state.phase === "active" || state.phase === "must-change" ? { ...state, phase: "entry", member: null, sticky: false } : state;',
      'state.phase === "autre" || state.phase === "active" || state.phase === "must-change" ? { ...state, phase: "entry", member: null, sticky: false } : state;',
      {"etat": "couche éteinte puis allumée depuis un autre poste : le refus fait passer à « ent"})
cible("S-4. ⛔ R-4, S-313 — un AUTRE membre qui prend la place ne fait pas avancer l'époque (l'application n'est pas remontée)", ETAT,
      "epoch: changed ? state.epoch + 1 : state.epoch,", "epoch: state.epoch,",
      {"etat": "⛔ UN AUTRE MEMBRE prend la place : l'époque AVANCE (l'application est remontée, "})
cible("S-5. ⛔ DR5 — LE MÊME membre qui revient fait avancer l'époque (sa saisie serait perdue)", ETAT,
      "epoch: changed ? state.epoch + 1 : state.epoch,", "epoch: state.epoch + 1,",
      {"etat": "la lecture qui suit rend le MÊME membre : on retrouve l'application (le 401 étai"})
cible("S-6. ⛔ S-313 — « Verrouiller » ne fait pas avancer l'époque (le brouillon et la saisie survivent au geste voulu)", ETAT,
      "member: null, sticky: true, epoch: state.epoch + 1 }", "member: null, sticky: true, epoch: state.epoch }",
      {"etat": "met dehors, remonte l'application à la prochaine ouverture (l'époque avance) et "})
cible("S-7. ⛔ P8 — « Verrouiller » ne pose pas le verrou voulu (une lecture qui voit encore la session rend l'accès)", ETAT,
      "member: null, sticky: true, epoch: state.epoch + 1 }", "member: null, sticky: false, epoch: state.epoch + 1 }",
      {"etat": "met dehors, remonte l'application à la prochaine ouverture (l'époque avance) et "})
cible("S-8. ⛔ P8 — le verrou voulu est ignoré à la lecture", ETAT,
      "if (state.sticky) return {", "if (false) return {",
      {"etat": "met dehors, remonte l'application à la prochaine ouverture (l'époque avance) et "})
cible("S-9. ⛔ LA-19, ME-1 — un secret à l'écran n'empêche plus une lecture d'adopter le membre (la garde démonte l'écran du PIN)", ETAT,
      "if (event.hold) return {", "if (false) return {",
      {"etat": "« retenir » : le membre rendu par K-17 ne rouvre pas la gar"})
cible("S-10. ⛔ ME-4 — une lecture qui rend un AUTRE membre l'adopte sans identification", ETAT,
      "if (state.shown && state.lastMemberId !== null && dto.member.id !== state.lastMemberId) return {", "if (false && state.lastMemberId !== null && dto.member.id !== state.lastMemberId) return {",
      {"etat": "la lecture qui suit rend un AUTRE membre (une autre fenêtre) : on n'adopte PAS, "})
cible("S-11. ⛔ R-4 — le propriétaire du brouillon ne dépend plus de l'époque", ETAT,
      '`${state.ownerId ?? ""}|${state.lastMemberId ?? ""}|${state.epoch}`', '`${state.ownerId ?? ""}|${state.lastMemberId ?? ""}|0`',
      {"etat": "le propriétaire DÉPEND du compte, du membre et de l'époque — et"})
cible("S-12. ⛔ R-4 — le propriétaire du brouillon ne dépend plus du membre", ETAT,
      '`${state.ownerId ?? ""}|${state.lastMemberId ?? ""}|${state.epoch}`', '`${state.ownerId ?? ""}||${state.epoch}`',
      {"etat": "le propriétaire DÉPEND du compte, du membre et de l'époque — et"})
cible("S-13. ⛔ D345 — le propriétaire du brouillon ne dépend plus du compte", ETAT,
      '`${state.ownerId ?? ""}|${state.lastMemberId ?? ""}|${state.epoch}`', '`|${state.lastMemberId ?? ""}|${state.epoch}`',
      {"etat": "⛔ deux comptes communs, le MÊME membre et la même époque : deux"})
cible("S-14. ⛔ S-311 — avant d'avoir jamais montré l'application, une entrée en garde déjà les enfants montés", ETAT,
      'return state.shown && (state.phase === "entry" || state.phase === "must-change" || state.phase === "unknown");', 'return (state.phase === "entry" || state.phase === "must-change" || state.phase === "unknown");',
      {"etat": "avant d'avoir jamais montré l'application, une entrée ou un changement obligatoi"})
cible("S-15. ⛔ famille D115 — sans compte PRO, le portillon part de « chargement » (il lirait K-17 pour personne)", ETAT,
      'phase: ownerId === null ? "idle" : "loading"', 'phase: "loading"',
      {"etat": "sans compte PRO, le portillon est « inactif » : il ne lit rien et ne s'ouvre pas"})
cible("S-16. ⛔ MD-ADM-10 — le même compte relu remet tout à zéro", ETAT,
      "return event.ownerId === state.ownerId ? state : initialStaffState(event.ownerId);", "return initialStaffState(event.ownerId);",
      {"etat": "le MÊME compte relu ne remet rien à zéro"})
cible("S-17. ⛔ ME-12 — l'horloge des opérations juge toute réponse « courante » (une réponse plus ancienne l'emporte)", ETAT,
      "isCurrent: (ticket) => ticket === courant", "isCurrent: () => true",
      {"etat": "une opération démarrée plus tard rend la précédente"})
cible("S-18. ⛔ S-310 — le choix « mot de passe » / « PIN » est inversé", ETAT,
      'return state.knownMembers.length === 0 ? "password" : "pin";', 'return state.knownMembers.length === 0 ? "pin" : "password";',
      {"etat": "couche allumée, aucun membre, aucun poste reconnu : l'écran du mot de passe"})
cible("S-19. ⛔ P8 — l'adoption ne lève pas le verrou voulu", ETAT,
      "shown: state.shown || phase === \"active\", sticky: false };", "shown: state.shown || phase === \"active\", sticky: state.sticky };",
      {"etat": "l'identification de nouveau (adoption) lève le verrou"})
cible("S-20. ⛔ P3 — un mot de passe à changer n'est pas reconnu (le membre entre dans l'application)", ETAT,
      'member.mustChangePassword ? "must-change" : "active"', 'member.mustChangePassword && false ? "must-change" : "active"',
      {"etat": "un membre dont le mot de passe est à changer : « changement obligatoire », la ga"})

# ── E — le CLASSEMENT des erreurs (`staff-errors.ts`).
cible("E-1. ⛔ ME-6 — la limite de débit (429) est lue comme une panne", ERREURS,
      'if (error.status === 429 || error.code === "RATE_LIMITED") return { kind: "rate-limit" };', 'if (false) return { kind: "rate-limit" };',
      {"erreurs": "le 429 est la classe « limite de débit » : ni refus d'identifiants ni panne, ave"})
cible("E-2. ⛔ S-296 — le 401 de session du personnel n'est plus reconnu (il s'afficherait comme un refus)", ERREURS,
      "error.status === 401 && error.code === StaffErrorCode.STAFF_SESSION_REQUIRED", 'error.status === 401 && error.code === "AUTRE"',
      {"erreurs": "le 401 `STAFF_SESSION_REQUIRED` est la classe « session », pas un message"})
cible("E-3. ⛔ ME-6 — une panne serveur (5xx) est lue comme un REFUS", ERREURS,
      "if (error.status >= 400 && error.status < 500) {", "if (error.status >= 400) {",
      {"erreurs": "le réseau coupé et les 5xx sont des PANNES : un message qui invite à réessayer"})
cible("E-4. ⛔ ME-5 — le 403 `STAFF_CAPABILITY_DENIED` n'est plus la classe « droits »", ERREURS,
      "error.status === 403 && error.code === StaffErrorCode.STAFF_CAPABILITY_DENIED", 'error.status === 403 && error.code === "AUTRE"',
      {"erreurs": "le 403 `STAFF_CAPABILITY_DENIED` est « droits » : « votre profil ne le permet pa"})
cible("E-5. ⛔ MD-ADM-15 — une erreur d'API n'est plus reconnue (tout devient « panne »)", ERREURS,
      'e.name === "ApiError"', 'e.name !== "ApiError"',
      {"erreurs": "le 401 `STAFF_SESSION_REQUIRED` est la classe « session », pas un message"})
cible("E-6. ⛔ D217 — un refus de code inconnu est lu comme une panne", ERREURS,
      'error.issues as StaffIssue[] };\n    return { kind: "refused", messageKey: "staff.ui.errors.refusedGeneric" };\n  }', 'error.issues as StaffIssue[] };\n    return { kind: "outage" };\n  }',
      {"erreurs": "une erreur d'API qui n'est pas du personnel (4xx inconnu) est un refus GÉNÉRIQUE"})
cible("E-7. ⛔ ME-6 — le message d'une panne est celui d'un refus générique", ERREURS,
      'return "staff.ui.errors.outage";', 'return "staff.ui.errors.refusedGeneric";',
      {"erreurs": "le réseau coupé et les 5xx sont des PANNES : un message qui invite à réessayer"})
cible("E-8. ⛔ ME-6 — le message de la limite de débit est celui d'une panne", ERREURS,
      'return "staff.ui.errors.rateLimited";', 'return "staff.ui.errors.outage";',
      {"erreurs": "le 429 est la classe « limite de débit » : ni refus d'identifiants ni panne, ave"})
cible("E-9. ⛔ R-3 de D341 — le refus d'identifiants n'a plus son message du catalogue", ERREURS,
      "return STAFF_ERROR_MESSAGE_KEYS.STAFF_INVALID_CREDENTIALS;", 'return "staff.ui.errors.refusedGeneric";',
      {"erreurs": "le 401 `STAFF_INVALID_CREDENTIALS` est « identifiants » : un seul message, celui"})

# ── R — l'INTERRUPTEUR UNIQUE du 401 (`staff-refusal.ts`).
cible("R-1. ⛔ S-296 — l'enveloppeur ne signale plus le refus de session", REFUS,
      "if (isStaffSessionRefusal(error)) onRefusal();", "/* signal retiré */",
      {"refus": "signale UNE fois un refus de session et RELANCE la MÊME erreur (jamais une autre"})
cible("R-2. ⛔ S-296 — l'enveloppeur signale TOUT 401, y compris celui du compte commun", REFUS,
      "e.status === 401 && e.code === StaffErrorCode.STAFF_SESSION_REQUIRED", 'e.status === 401 && typeof e.code === "string"',
      {"refus": "le 401 portant `STAFF_SESSION_REQUIRED`, et rien d'autre"})
cible("R-3. ⛔ S-296 — l'enveloppeur AVALE le refus (l'appelant croit à un succès)", REFUS,
      "if (isStaffSessionRefusal(error)) onRefusal();\n        throw error;", "if (isStaffSessionRefusal(error)) { onRefusal(); return undefined as T; }\n        throw error;",
      {"refus": "signale UNE fois un refus de session et RELANCE la MÊME erreur (jamais une autre"})
cible("R-4. ⛔ LA-21 — l'enveloppeur ne transmet plus les arguments tels quels (le second est perdu)", REFUS,
      "return await api.authedRequest<T>(...args);", "return await api.authedRequest<T>(args[0]);",
      {"refus": "transmet les arguments TELS QUELS : un appel à un seul argument reste un appel à"})

# ── D — la FABRIQUE par défaut (`staff-default-client.ts`) et son remplacement de test (`test-setup.ts`).
cible("D-1. ⛔ S-309 — la valeur de PRODUCTION n'est plus le vrai client", DEFAUT,
      "return createStaffClient(request);", "return createStaffClient((async () => ({ enabled: false, member: null, knownMembers: [] })) as never);",
      {"defaut": "rend un client dont K-17 appelle la route RÉELLE du serveur"})
cible("D-2. ⛔ S-309 — `test-setup.ts` remplace un AUTRE module que la seule fabrique du personnel", SETUP,
      'vi.mock("./staff/staff-default-client", () => {', 'vi.mock("./auth/require-pro", () => ({}));\nvi.mock("./staff/staff-default-client", () => {',
      {"defaut": "`test-setup.ts` mocke UN module du personnel, `./staff/staff-default-client`,"}, "insertion")

# ── P — le FOURNISSEUR de l'état (`staff-layer-context.tsx`).
cible("P-1. ⛔ S-295, D120 — une réponse de K-17 mal formée est lue « couche éteinte »", CONTEXTE,
      '        if (!quiet) dispatch({ type: "read-failed" });\n        return;', '        if (!quiet) dispatch({ type: "read", dto: { enabled: false, member: null, knownMembers: [] } });\n        return;',
      {"contexte": "une réponse MAL FORMÉE (un faux client qui rend `undefined`) est une panne, jama"})
cible("P-2. ⛔ S-295 — une PANNE de K-17 (la requête échoue) est lue « couche éteinte »", CONTEXTE,
      '      if (!clock.isCurrent(ticket)) return;\n      if (!quiet) dispatch({ type: "read-failed" });\n    } finally {', '      if (!clock.isCurrent(ticket)) return;\n      if (!quiet) dispatch({ type: "read", dto: { enabled: false, member: null, knownMembers: [] } });\n    } finally {',
      {"contexte": "l'état est « inconnu », pas « éteint » ; la garde reste fermée ; « réessayer » r"})
cible("P-3. ⛔ ME-12 — une réponse de K-17 plus ancienne est appliquée", CONTEXTE,
      "if (!clock.isCurrent(ticket)) return;\n      if (!isSessionState(dto)) {", "if (false) return;\n      if (!isSessionState(dto)) {",
      {"contexte": "la première lecture de K-17, retenue, revient APRÈS la connexion : elle est"})
cible("P-4. ⛔ ME-1, LA-19 — la connexion adopte le membre AVANT l'acquittement (la garde démonte l'écran du secret)", CONTEXTE,
      "return await staff.login(input);", "{ const r = await staff.login(input); dispatch({ type: \"adopt\", member: r.member }); return r; }",
      {"contexte": "la connexion rend le PIN à l'APPELANT et ne change aucun état ; l'adoption s", "garde": "⛔ le MÊME membre qui s'identifie de nouveau retrouve SA saisie : le même nœud, l"})
cible("P-5. ⛔ LA-19 — une lecture n'est plus « retenue » pendant qu'un secret est à l'écran", CONTEXTE,
      "dispatch({ type: \"read\", dto, hold: pendingRef.current });", "dispatch({ type: \"read\", dto, hold: false });",
      {"contexte": "une lecture de K-17 qui arrive pendant que le secret est à l'écran ne rouvre"})
cible("P-6. ⛔ S-296 — un refus qui arrive pendant une lecture en déclenche une autre (boucle)", CONTEXTE,
      "if (readsInFlight.current === 0) void read();", "{ void read(); }",
      {"contexte": "jamais une boucle : un refus qui arrive PENDANT"})
cible("P-7. ⛔ ME-13 — un refus de session ne relit pas K-17", CONTEXTE,
      "if (readsInFlight.current === 0) void read();", "/* relecture retirée */",
      {"contexte": "une lecture de K-17 qui arrive pendant que le secret est à l'écran ne rouvre"})
cible("P-8. ⛔ P8 — un K-16 en échec empêche le verrou (l'erreur remonte)", CONTEXTE,
      "    } catch {\n      // Un K-16 en échec n'empêche PAS le verrou", "    } catch (e) {\n      throw e;\n      // Un K-16 en échec n'empêche PAS le verrou",
      {"contexte": "⛔ même si K-16 ÉCHOUE, l'application est verrouillée : une lecture qui voit enco"})
cible("P-9. ⛔ ME-15 — « Quitter ce poste » ne tente plus K-16 avant la déconnexion du compte", CONTEXTE,
      "      await staff.logout();\n    } catch {\n      // ME-15", "      /* K-16 retiré */\n    } catch {\n      // ME-15",
      {"contexte": "⛔ « Quitter ce poste » : K-16 d'ABORD, la déconnexion du compte ENSUITE (ME-15)"})
cible("P-10. ⛔ famille D115 — le portillon lit K-17 pour tout compte (un ADMIN, un CLIENT)", CONTEXTE,
      'const ownerId = user?.role === "PRO" ? user.id : null;', "const ownerId = user?.id ?? null;",
      {"contexte": "il ne lit RIEN avant qu'un PRO soit connecté : personne, ou un ADMIN, n'appelle "})
cible("P-11. ⛔ ME-6 — « Verrouiller » ne met pas l'application dehors", CONTEXTE,
      'dispatch({ type: "lock" });', "/* verrou retiré */",
      {"contexte": "⛔ même si K-16 ÉCHOUE, l'application est verrouillée : une lecture qui voit enco"})

# ── G — la GARDE (`staff-gate.tsx`).
cible("G-1. ⛔ R-1, ME-7 — couche éteinte, la garde ne rend plus les enfants tels quels (le portillon masque l'application)", GARDE,
      'if (phase === "off" || phase === "idle") return <>{children}</>;', 'if (phase === "idle") return <>{children}</>;',
      {"garde": "le DOM rendu est celui de l'application SEULE : aucun élément de plus, aucun con"})
cible("G-2. ⛔ ME-16 — pendant le chargement de K-17, les enfants sont montés", GARDE,
      "{keepMounted ? (", '{(keepMounted || phase === "loading") ? (',
      {"garde": "avant la réponse : le loader de marque, aucun élément de l'application ; après :"})
cible("G-3. ⛔ S-295 — pendant une panne de K-17, les enfants sont montés", GARDE,
      "{keepMounted ? (", '{(keepMounted || phase === "unknown") ? (',
      {"garde": "aucun enfant, un message et « Réessayer » ; l'application ne se montre qu'une fo"})
cible("G-4. ⛔ ME-3 — l'application verrouillée n'est plus masquée (`display: none` et `hidden` retirés)", GARDE,
      'style={{ display: open ? "contents" : "none" }} hidden={!open} inert={!open}>', 'style={{ display: "contents" }} inert={!open}>',
      {"garde": "l'application reste dans l'arbre mais n'est NI visible NI exposée : conteneur ma"})
cible("G-5. ⛔ ME-3 — l'application verrouillée n'est plus INERTE (au clavier, au lecteur d'écran)", GARDE,
      'style={{ display: open ? "contents" : "none" }} hidden={!open} inert={!open}>', 'style={{ display: open ? "contents" : "none" }} hidden={!open}>',
      {"garde": "l'application reste dans l'arbre mais n'est NI visible NI exposée : conteneur ma"})
cible("G-6. ⛔ R-4, S-313 — l'époque n'est plus la clé du conteneur (un autre membre trouve la saisie du précédent)", GARDE,
      '<div key={epoch} ref={conteneur} className="staff-app"', '<div ref={conteneur} className="staff-app"',
      {"garde": "⛔ UN AUTRE membre qui s'identifie trouve l'application NEUVE : la saisie du préc"})
cible("G-7. ⛔ S-311 — un refus DÉMONTE l'application (sa saisie est perdue)", GARDE,
      "{keepMounted ? (", "{open ? (",
      {"garde": "l'application reste dans l'arbre mais n'est NI visible NI exposée : conteneur ma"})
cible("G-8. ⛔ P3 — le changement obligatoire n'affiche plus son écran", GARDE,
      '<StaffPasswordForm mandatory />', 'null',
      {"garde": "un membre dont le mot de passe est à changer atteint l'écran de changement, jama"})
cible("G-9. ⛔ S-295 — « Réessayer » ne relit rien", GARDE,
      "onClick={retry}", "onClick={() => undefined}",
      {"garde": "aucun enfant, un message et « Réessayer » ; l'application ne se montre qu'une fo"})
cible("G-10. ⛔ S-294 — le portillon n'est plus posé dans la garde du PRO", REQUIRE_PRO,
      "return <StaffGate>{children}</StaffGate>;", "return <>{children}</>;",
      {"garde": "avant la réponse : le loader de marque, aucun élément de l'application ; après :", "sources": "le portillon se pose dans `RequireProSession`, APRÈS le refus d'un autre rôle : "})

# ── N — l'écran d'IDENTIFICATION (`staff-entry-screen.tsx`).
cible("N-1. ⛔ ME-10 — un second envoi part pendant le premier (deux essais consommés)", ENTREE,
      "if (inFlight.current) return;", "/* envoi unique retiré */",
      {"entree": "deux clics rapprochés, la réponse retenue : UN appel de K-15 ; le bouton est dés"})
cible("N-2. ⛔ ME-1 — le membre est adopté avant le PIN (l'application s'ouvre, le PIN n'est jamais montré)", ENTREE,
      "if (result.pin === null) layer.adopt(result.member);", "if (true) layer.adopt(result.member);",
      {"entree": "deux clics rapprochés, la réponse retenue : UN appel de K-15 ; le bouton est dés", "garde": "⛔ le MÊME membre qui s'identifie de nouveau retrouve SA saisie : le même nœud, l"})
cible("N-3. ⛔ ME-6 — toute erreur de connexion est lue comme une panne", ENTREE,
      "setFormError(t(staffProblemMessageKey(classifyStaffError(error))));", 'setFormError(t("staff.ui.errors.outage"));',
      {"entree": "l'aide « demandez à votre responsable » est là AVANT toute réponse, et après un "})
cible("N-4. ⛔ S-302 — l'aide « demandez à votre responsable » n'apparaît qu'après un refus (un oracle)", ENTREE,
      '<p className="staff-help">{t("staff.ui.entry.help")}</p>', '{formError ? <p className="staff-help">{t("staff.ui.entry.help")}</p> : null}',
      {"entree": "l'aide « demandez à votre responsable » est là AVANT toute réponse, et après un "}, "insertion")
cible("N-5. ⛔ ME-11 — le nom de compte est un champ « e-mail »", ENTREE,
      'type="text"', 'type="email"',
      {"entree": "demande un NOM DE COMPTE et un mot de passe — jamais une adresse e-mail (ME-11)"})
cible("N-6. ⛔ D32 — la validation partagée n'est plus rejouée avant l'envoi (un champ vide part au serveur)", ENTREE,
      "const checked = validate(staffLoginSchema, { accountName, password });", "const checked = { errors: null as null, data: { accountName, password } };",
      {"entree": "sans nom ni mot de passe : les messages du catalogue, AUCUN appel du serveur (D3"})
cible("N-7. ⛔ P8 — « Quitter ce poste » de l'écran d'identification ne fait rien", ENTREE,
      "onClick={() => void layer.leave()}", "onClick={() => undefined}",
      {"entree": "K-16 est tenté, puis le compte commun est déconnecté"})
cible("N-8. ⛔ R-3 — le PIN part dans l'adresse (`#`) — il survit à l'écran qui le montre", ENTREE,
      "else setIssued({ member: result.member, pin: result.pin });", "else { window.location.hash = result.pin; setIssued({ member: result.member, pin: result.pin }); }",
      {"entree": "« Je l'ai noté » : le PIN n'est NULLE PART dans le document, ni dans l'adresse, ", "e2e-r61": "E-1 — couche allumée"})

# ── W — l'écran du SECRET (`staff-secret-screen.tsx`).
cible("W-1. ⛔ ME-8 — les chiffres du secret ne sont plus de gauche à droite en page arabe", SECRET,
      '<p className="staff-secret-value" dir="ltr">', '<p className="staff-secret-value">',
      {"secret": "montre le titre, l'avertissement et le secret, ce dernier en chiffres de gauche "})
cible("W-2. ⛔ S-300 — un bouton « copier » apparaît à côté de « Je l'ai noté »", SECRET,
      '<button type="button" className="btn btn-accent" onClick={onAcknowledge}>', '<button type="button" onClick={() => undefined}>copier</button>\n      <button type="button" className="btn btn-accent" onClick={onAcknowledge}>',
      {"secret": "⛔ UN SEUL bouton : « Je l'ai noté » — ni copier, ni imprimer, ni afficher (S-300", "sources": "aucun bouton « copier » ou « imprimer » : aucun libellé de ce genre dans les tex"}, "insertion")
cible("W-3. ⛔ R-3 — « Je l'ai noté » ne fait rien", SECRET,
      "onClick={onAcknowledge}>", "onClick={() => undefined}>",
      {"secret": "« Je l'ai noté » appelle l'acquittement UNE fois ; l'écran ne se ferme pas tout "})
cible("W-4. ⛔ ME-1 — le secret est copié dans un attribut du document", SECRET,
      '<p className="staff-secret-value" dir="ltr">', '<p className="staff-secret-value" dir="ltr" title={secret}>',
      {"secret": "le secret n'est ni dans un champ, ni dans un attribut, ni dans un lien : une seu"})
cible("W-5. ⛔ ME-1 — l'écran du secret importe un crochet d'état", SECRET,
      'import { StaffShell } from "./staff-shell";', 'import { StaffShell } from "./staff-shell";\nimport { useState } from "react";\nvoid useState;',
      {"sources": "l'écran du secret n'importe AUCUN fournisseur, AUCUN crochet d'état ni de routag"}, "insertion")

# ── M — le CHANGEMENT de mot de passe (`staff-password-form.tsx`, `staff-password-dialog.tsx`).
cible("M-1. ⛔ P3 — la confirmation n'est plus vérifiée à l'écran", MDP,
      'if (confirmation !== next) errors.confirmation = "staff.ui.password.mismatch";', "/* confirmation retirée */",
      {"mdp": "la confirmation qui ne correspond pas est refusée à l'écran, SANS appel du serve"})
cible("M-2. ⛔ D147 — la politique du nouveau mot de passe n'est plus rejouée à l'écran", MDP,
      "const checked = validate(staffPasswordChangeSchema, { currentPassword: current, newPassword: next });", "const checked = { errors: null as null, data: { currentPassword: current, newPassword: next } };",
      {"mdp": "un nouveau mot de passe qui ne suit pas la politique est refusé à l'écran avec l"})
cible("M-3. ⛔ ME-6 — tout refus du changement est lu comme une panne", MDP,
      "setFormError(t(staffProblemMessageKey(classifyStaffError(error))));", 'setFormError(t("staff.ui.errors.outage"));',
      {"mdp": "⛔ le mot de passe actuel faux, un mot de passe identique à l'ancien : des REFUS "})
cible("M-4. ⛔ ME-1 — le PIN neuf rendu par K-18 n'est jamais montré", MDP,
      "if (result.pin === null) finish(result.member);", "if (true) finish(result.member);",
      {"mdp": "réussi, le serveur rend un PIN neuf : l'écran du secret d'abord, l'application A"})
cible("M-5. ⛔ ME-10 — un second envoi du changement part pendant le premier", MDP,
      "if (inFlight.current) return;", "/* envoi unique retiré */",
      {"mdp": "un double envoi ne part qu'UNE fois (le mot de passe actuel n'est pas consommé d"})
cible("M-6. ⛔ S-305 — le changement volontaire n'annonce pas son succès", MDP,
      '<p role="status">{t("staff.ui.password.done")}</p>', '<p role="status">{""}</p>',
      {"mdp": "réussi : le message de succès, puis « Fermer » ; le mot de passe a changé côté s"})
cible("M-7. ⛔ S-305 — « Annuler » ne ferme pas la boîte de dialogue", MDP,
      '<button type="button" className="btn btn-ghost" onClick={onClose}>', '<button type="button" className="btn btn-ghost" onClick={() => undefined}>',
      {"mdp": "« Annuler » ferme sans rien envoyer"})
cible("M-8. ⛔ ME-17 — la boîte de dialogue n'est plus annoncée modale", DIALOGUE,
      'aria-modal="true"', 'data-modale="non"',
      {"mdp": "c'est une boîte de dialogue modale, nommée, avec les mêmes champs"})

# ── H — le MENU de compte (`pro-header.tsx`).
cible("H-1. ⛔ P8 — couche active, le menu garde « Se déconnecter » (ni « Verrouiller » ni « Quitter ce poste »)", ENTETE,
      'const sessionItems: AccountMenuItem[] =\n    staff.phase === "active"', 'const sessionItems: AccountMenuItem[] =\n    staff.phase === "jamais"',  # ⛔ rang 71 (D369) : ancre étendue, le site du menu seul
      {"menu": "cinq entrées : les trois d'hier, « Changer mon mot de passe », « Verrouiller », "})
cible("H-2. ⛔ R-1, ME-7 — couche éteinte, le menu porte les entrées du personnel", ENTETE,
      'const sessionItems: AccountMenuItem[] =\n    staff.phase === "active"', 'const sessionItems: AccountMenuItem[] =\n    true',  # ⛔ rang 71 (D369) : ancre étendue, le site du menu seul
      {"menu": "trois entrées, dans l'ordre : « Ajouter une salle », « Paramètres », « Se déconn"})
cible("H-3. ⛔ P8 — « Verrouiller » ne verrouille pas : il quitte le poste", ENTETE,
      "onSelect: () => void staff.lock() }", "onSelect: () => void staff.leave() }",
      {"menu": "« Verrouiller » : K-16 est appelé, l'écran d'identification s'affiche, le compte"})
cible("H-4. ⛔ ME-15 — « Quitter ce poste » ne passe plus par K-16 (déconnexion du compte seule)", ENTETE,
      "onSelect: () => void staff.leave(), destructive: true }", "onSelect: () => void logout(), destructive: true }",
      # ⛔ rang 71 (D369) : la mesure du navigateur (`e2e-r61`, E-1) est RETIRÉE — depuis (A), `/auth/logout` termine lui-même la session du membre par `LOGOUT`, la mutation y est ÉQUIVALENTE (mesuré : la
      # reprise de r61, H-4 muette par elle seule) ; « K-16 d'abord » reste gardé par la mesure unitaire (S-303, R-5 : redondant pour la sécurité, gardé).
      {"menu": "« Quitter ce poste » : K-16 PUIS la déconnexion du compte (ME-15)"})
cible("H-5. ⛔ S-305 — « Changer mon mot de passe » n'ouvre rien", ENTETE,
      "onSelect: () => setPasswordOpen(true) }", "onSelect: () => undefined }",
      {"menu": "« Changer mon mot de passe » ouvre la boîte de dialogue du changement volontaire"})

# ── B — le BROUILLON (`walkin-draft-context.tsx`).
cible("B-1. ⛔ R-4 — la boîte du brouillon ne change plus avec le propriétaire (un autre membre retrouve le brouillon du précédent)", BROUILLON,
      "if (boite.proprietaire !== draftOwner) {", "if (false) {",
      {"propriete": "A écrit un brouillon, la session expire, B s'identifie : le parcours remonté pou", "brouillon": "à la déconnexion : le même compte qui se reconnecte retrouve un parcours vide"})
cible("B-2. ⛔ R-4, D345 — le propriétaire du brouillon se réduit au COMPTE (le membre et l'époque sont ignorés)", BROUILLON,
      "const { draftOwner } = useStaffLayer();", 'const { draftOwner: proprietaireComplet } = useStaffLayer();\n  const draftOwner = proprietaireComplet.split("|")[0] ?? "";',
      {"propriete": "A écrit un brouillon, la session expire, B s'identifie : le parcours remonté pou"})
cible("B-3. ⛔ R-5 de D345 — le brouillon d'une AUTRE salle est rendu", BROUILLON,
      "if (garde.venueId !== venueId) {", "if (false) {",
      {"brouillon": "le brouillon de la salle 1 n'apparaît pas sur la salle 2, et"})
cible("B-4. ⛔ D345 — « effacer » n'efface plus", BROUILLON,
      "effacer: () => {\n        courante.garde = null;", "effacer: () => {\n        /* effacer retiré */",
      {"brouillon": "à la fin du parcours (réservation créée) : revenir ne rouvre PAS le devis conclu"})

# ── V — la LISTE des salles derrière le portillon (`pro-venues-context.tsx`).
cible("V-1. ⛔ LA-14 — la lecture refusée n'est plus retentée à l'ouverture du portillon (la liste reste « indisponible »)", FOURNISSEUR,
      "    refusedRef.current = false;\n    silentRef.current = false;\n    idleRef.current = false;\n    setAttempt((n) => n + 1);\n  }, [gateOpen, isPro]);", "    refusedRef.current = false;\n  }, [gateOpen, isPro]);",
      {"liste": "la liste passe par « erreur » (le refus), puis, le", "e2e-r61": "E-1 — couche allumée"})
cible("V-2. ⛔ ME-7 — la liste est relue à CHAQUE ouverture du portillon (couche éteinte : une lecture de trop)", FOURNISSEUR,
      "if (!opened || !isPro || !refusedRef.current) return;", "if (!opened || !isPro) return;",
      {"liste": "un seul appel de `listMine`, et la liste est prête"})
cible("V-3. ⛔ LA-14 — le refus de session n'est plus retenu (rien à retenter)", FOURNISSEUR,
      "if (isStaffSessionRefusal(error)) refusedRef.current = true;", "/* refus non retenu */",
      {"liste": "la liste passe par « erreur » (le refus), puis, le"})

# ── A — l'OBSERVATEUR dans la session du compte (`auth-context.tsx`) et le MONTAGE (`App.tsx`).
cible("A-1. ⛔ D128 — `api.authedRequest` n'est plus enveloppé (aucun refus de session n'est observé)", AUTH,
      "const api = useMemo(() => observeStaffRefusals(rawApi, () => refusalListeners.current.forEach((listener) => listener())), [rawApi]);", "const api = rawApi;",
      {"contexte": "une lecture de K-17 qui arrive pendant que le secret est à l'écran ne rouvre", "garde": "l'application reste dans l'arbre mais n'est NI visible NI exposée : conteneur ma"})
cible("A-2. ⛔ S-296 — l'enveloppeur signale à PERSONNE (aucun abonné n'est appelé)", AUTH,
      "refusalListeners.current.forEach((listener) => listener())", "undefined",
      {"contexte": "une lecture de K-17 qui arrive pendant que le secret est à l'écran ne rouvre"})
cible("K-1. ⛔ S-309 — le client du personnel injecté est ignoré par le montage", APP,
      "<StaffLayerProvider client={staffClient}>", "<StaffLayerProvider>",
      {"garde": "avant la réponse : le loader de marque, aucun élément de l'application ; après :"})
cible("K-2. ⛔ S-294 — le brouillon du parcours sur place est monté AU-DESSUS du fournisseur du personnel (il ne peut plus lire le propriétaire)", APP,
      "<StaffLayerProvider client={staffClient}>", "<WalkinDraftProvider><StaffLayerProvider client={staffClient}>",
      {"sources": "`StaffLayerProvider` est monté sous `AuthProvider` et AU-DESSUS de `VenueProvide"}, "insertion")

# ── C — les CATALOGUES.
cible("C-1. ⛔ R-6 — un texte arabe est la copie du français (non traduit)", CATALOGUE_AR,
      '"title": "حالة الموظفين غير متاحة"', '"title": "État du personnel indisponible"',
      {"catalogue": "aucun texte vide ; aucun texte arabe identique au français (une copie non tradui"})
cible("C-2. ⛔ R-6 — une clé du catalogue français est renommée (la source écrit une clé qui n'existe plus)", CATALOGUE_FR,
      '"refusedGeneric": "Cette demande a été refusée."', '"refuseGenerique": "Cette demande a été refusée."',
      {"catalogue": "chaque clé écrite dans une source existe en FRANÇAIS et en ARABE"})

# ── E2E — les gardes de la SPEC (`--e2e`) : le navigateur réel. Chaque cible mute le code de l'APPLICATION, jamais la spec.
cible("X-1. ⛔ R-1 — le portillon est retiré de la garde du PRO : l'application est montée sous une couche allumée (dans le vrai navigateur)", REQUIRE_PRO,
      "return <StaffGate>{children}</StaffGate>;", "return <>{children}</>;",
      {"e2e-r61": "E-1 — couche allumée"})
cible("X-2. ⛔ ME-13 — l'enveloppeur ne signale plus le refus : la couche allumée ailleurs ne met personne dehors (dans le vrai navigateur)", AUTH,
      "refusalListeners.current.forEach((listener) => listener())", "undefined",
      {"e2e-r61": "E-2 — ME-13"})
cible("X-3. ⛔ S-311 — l'application verrouillée n'est plus masquée NI inerte dans le vrai navigateur", GARDE,
      'style={{ display: open ? "contents" : "none" }} hidden={!open} inert={!open}>', 'style={{ display: "contents" }}>',
      {"e2e-r61": "E-1 — couche allumée"})
cible("X-4. ⛔ S-309 — le vrai client du personnel est remplacé par un client « couche éteinte » : K-17 n'est jamais lu (dans le vrai navigateur)", DEFAUT,
      "return createStaffClient(request);", "return createStaffClient((async () => ({ enabled: false, member: null, knownMembers: [] })) as never);",
      {"e2e-r61": "E-1 — couche allumée"})


def _est_int(c: dict) -> bool:
    return any(_mesure_de(m) in MESURES_INT for m in c["mesures"])


def _est_e2e(c: dict) -> bool:
    return any(_mesure_de(m) in MESURES_E2E for m in c["mesures"])


def _jouees() -> list[dict]:
    """Les cibles jouées. Sans `--int`, les cibles d'INTÉGRATION (PostgreSQL réel) ne sont pas jouées : elles sont COMPTÉES comme telles, jamais comme mordues.
    ⚠ Une cible qui a une mesure d'intégration ET une mesure unitaire n'est jouée qu'avec `--int` : ses deux mesures se jugent ensemble."""
    return [{**c, "mesures": dict(c["mesures"])} for c in CIBLES if (AVEC_INT or not _est_int(c)) and (AVEC_E2E or not _est_e2e(c))]


def _mesure_de(cle: str) -> str:
    return cle.split("#")[0]


def _binaire(nom: str) -> str:
    """Résout l'exécutable AVANT `subprocess.run` (Windows : `pnpm.cmd`)."""
    return shutil.which(nom) or nom


def lancer(mesure: str) -> tuple[int, str]:
    cmd = MESURES[_mesure_de(mesure)]
    r = subprocess.run([_binaire(cmd[0]), *cmd[1:]], capture_output=True, text=True, encoding="utf-8", errors="replace", env={**os.environ, "NO_COLOR": "1", "FORCE_COLOR": "0"})
    return r.returncode, ANSI.sub("", (r.stdout or "") + "\n" + (r.stderr or ""))


def lire_vitest(sortie: str, titre: str | None) -> tuple[str, str]:
    """Rend (verdict, détail). Verdicts : VERT, ROUGE, MORD, SANS-TITRE, PAS-ASSERTION, NON-DÉMARRÉE, VERSION.
    Copie du lecteur de `neutralize-r43.py` (calibré par D316 et D325) — mêmes verdicts, mêmes bras de calibration ci-dessous."""
    if f"RUN  {VITEST_ATTENDU}" not in sortie:
        m = re.search(r"RUN\s+(v\S+)", sortie)
        return "VERSION", f"vitest {m.group(1) if m else 'introuvable'}, {VITEST_ATTENDU} attendu"
    ligne = re.search(r"^\s*Tests\s+(.*)$", sortie, re.M)
    if not ligne:
        return "NON-DÉMARRÉE", "aucune ligne « Tests »"
    echecs = int(m.group(1)) if (m := re.search(r"(\d+) failed", ligne.group(1))) else 0
    passes = int(m.group(1)) if (m := re.search(r"(\d+) passed", ligne.group(1))) else 0
    if passes + echecs == 0:
        return "NON-DÉMARRÉE", f"exécutés 0 ({ligne.group(0).strip()})"
    if titre is None or echecs == 0:
        return ("VERT" if echecs == 0 else "ROUGE"), f"passés {passes} · en échec {echecs}"
    if not any("×" in l and titre in l for l in sortie.splitlines()):
        return "SANS-TITRE", f"en échec {echecs}, aucun « × » ne porte « {titre} »"
    lignes = sortie.splitlines()
    premiere = "—"
    for i, l in enumerate(lignes):
        if l.strip().startswith("FAIL ") and titre in l:
            premiere = next((x.strip() for x in lignes[i + 1:] if x.strip() and not x.strip().startswith("FAIL ")), "—")
            break
    if premiere.startswith("AssertionError"):
        return "MORD", f"passés {passes} · en échec {echecs} · {premiere[:140]}"
    # ⛔ (D352, S-192 REFUSÉE) : une erreur de REQUÊTE de Testing Library (`TestingLibraryElementError`, « Unable to find an element… ») n'est PLUS une morsure — comme un plantage (`TypeError`, délai dépassé,
    # plafond de console) elle tombe ici en PAS-ASSERTION, et la cible est MUETTE : la garde doit recevoir une assertion NATIVE dans son test (`apps/pro/src/test-support/native-presence.ts`).
    return "PAS-ASSERTION", f"première ligne du bloc : {premiere[:140]}"


def echecs_de(sortie: str) -> list[tuple[str, str]]:
    """Mode DÉCOUVERTE : (titre, première ligne de son bloc) pour chaque test en échec. Les en-têtes REGROUPÉS partagent le message qui les suit."""
    lignes = sortie.splitlines()
    rendus: list[tuple[str, str]] = []
    i = 0
    while i < len(lignes):
        if lignes[i].strip().startswith("FAIL ") and ">" in lignes[i]:
            titres = []
            while i < len(lignes) and (lignes[i].strip().startswith("FAIL ") or not lignes[i].strip()):
                if lignes[i].strip():
                    titres.append(lignes[i].strip())
                i += 1
            message = lignes[i].strip() if i < len(lignes) else "—"
            rendus += [(t, message) for t in titres]
        else:
            i += 1
    return rendus


def lire_playwright(sortie: str, titre: str | None) -> tuple[str, str]:
    """Copie du lecteur de `neutralize-r49.py` (calibré D323, D347) : une assertion web-first de Playwright qui expire EST un échec d'assertion si le bloc d'erreur porte l'appel `expect(` (décision du relecteur de D323)."""
    echecs = [l for l in sortie.splitlines() if re.match(r"^\s+x\s+\d+ \[chromium\]", l)]
    oks = [l for l in sortie.splitlines() if re.match(r"^\s+ok\s+\d+ \[chromium\]", l)]
    if not echecs and not oks:
        return "NON-DÉMARRÉE", "aucune ligne de test [chromium] (serveurs ? base ?)"
    if titre is None or not echecs:
        return ("VERT" if not echecs else "ROUGE"), f"ok {len(oks)} · x {len(echecs)}"
    if not any(titre in l for l in echecs):
        return "SANS-TITRE", f"x {len(echecs)}, aucun ne porte « {titre} »"
    # Un `beforeAll` en échec marque le test « x … (0ms) » : son CORPS n'a jamais tourné — mesure NON DÉMARRÉE, le harnais refuse de juger (D298, D312).
    if any(titre in l and l.rstrip().endswith("(0ms)") for l in echecs):
        return "NON-DÉMARRÉE", "le test visé a échoué en 0 ms : son corps n'a pas tourné (crochet en échec)"
    bloc = re.search(rf"\d+\) \[chromium\] .*{re.escape(titre)}.*?\n(.*?)attachment #1", sortie, re.S)
    texte = bloc.group(1) if bloc else ""
    if "expect(" not in texte:
        return "PAS-ASSERTION", "le bloc d'erreur ne porte pas « expect( »"
    premiere = next((l.strip() for l in texte.splitlines() if l.strip().startswith("Error:")), "—")
    return "MORD", f"ok {len(oks)} · x {len(echecs)} · {premiere[:140]}"


def lire(mesure: str, sortie: str, titre: str | None) -> tuple[str, str]:
    return lire_playwright(sortie, titre) if MODE[mesure] == "e2e" else lire_vitest(sortie, titre)


CALIBRATION_E2E = [
    ("playwright, assertion", "  x  2 [chromium] › specs\\a.e2e.ts:1:1 › titre (1.0s)\n\n  1) [chromium] › specs\\a.e2e.ts:1:1 › titre \n\n    Error: message\n\n    Timed out 7000ms waiting for expect(locator).toHaveCount(expected)\n\n    attachment #1: screenshot\n", "titre", "MORD"),
    ("playwright, plantage sans expect(", "  x  2 [chromium] › specs\\a.e2e.ts:1:1 › titre (1.0s)\n\n  1) [chromium] › specs\\a.e2e.ts:1:1 › titre \n\n    TypeError: x is not a function\n\n    attachment #1: screenshot\n", "titre", "PAS-ASSERTION"),
    ("playwright, rien d'exécuté", "Error: Timed out waiting 180000ms from config.webServer.\n", "titre", "NON-DÉMARRÉE"),
    ("playwright, crochet en échec (0 ms)", "  x  2 [chromium] › specs\\a.e2e.ts:1:1 › titre (0ms)\n", "titre", "NON-DÉMARRÉE"),
]


# ── CALIBRATION DU LECTEUR, à chaque lancement (D286) — les bras de `neutralize-r43.py`, formes réelles versées sous `docs/preuves/D316/` et `docs/preuves/D304/`.
_V = " RUN  v3.2.7 C:/x\n"
CALIBRATION = [
    ("en-têtes REGROUPÉS puis AssertionError", _V
     + "   × d > 93 jour(s) : t 8ms\n   × d > 182 jour(s) : t 1ms\n"
       " FAIL  a.test.ts > d > 93 jour(s) : t\n FAIL  a.test.ts > d > 182 jour(s) : t\n"
       "AssertionError: expected false to be true // Object.is equality\n      Tests  7 failed | 9 passed (16)\n",
     "182 jour(s) : t", "MORD"),
    ("plantage (TypeError)", _V
     + "   × d > t 219ms\n FAIL  a.test.ts > d > t\nTypeError: .toMatch() expects to receive a string, but got undefined\n"
       "      Tests  1 failed | 18 passed (19)\n", "t", "PAS-ASSERTION"),
    ("erreur de REQUÊTE Testing Library : PAS une morsure (S-192 refusée, D352)", _V
     + "   × d > t 1105ms\n FAIL  a.test.ts > d > t\nTestingLibraryElementError: Unable to find an element with the text: x\n"
       "      Tests  1 failed | 13 passed (14)\n", "t", "PAS-ASSERTION"),
    ("plantage à l'intérieur du rendu (TypeError), même si le DOM est vide ensuite", _V
     + "   × d > t 40ms\n FAIL  a.test.ts > d > t\nTypeError: Cannot read properties of undefined (reading 'x')\n"
       "      Tests  1 failed | 13 passed (14)\n", "t", "PAS-ASSERTION"),
    ("rien d'exécuté sous filtre", _V + "      Tests  25 skipped (25)\n", "t", "NON-DÉMARRÉE"),
    ("autre version", " RUN  v3.2.6 C:/x\n      Tests  1 failed (1)\n", "t", "VERSION"),
    ("crochet en échec (bloc de FICHIER, 1 skipped)", _V
     + " Test Files  1 failed (1)\n      Tests  1 skipped (1)\n FAIL  cas/crochet.cas.ts [ cas/crochet.cas.ts ]\n"
       "Error: crochet en panne\n", "t", "NON-DÉMARRÉE"),
    ("le titre attendu n'échoue pas (un autre, si)", _V
     + "   × d > une autre garde 3ms\n FAIL  a.test.ts > d > une autre garde\nAssertionError: expected 1 to be 2\n"
       "      Tests  1 failed | 4 passed (5)\n", "garde visée par la cible", "SANS-TITRE"),
    ("délai dépassé (jamais une morsure)", _V
     + "   × d > t 5001ms\n FAIL  a.test.ts > d > t\nError: Test timed out in 5000ms.\n      Tests  1 failed | 7 passed (8)\n", "t", "PAS-ASSERTION"),
    ("plafond de console (Error de test-setup, pas une assertion)", _V
     + "   × d > t 30ms\n FAIL  a.test.ts > d > t\nError: 3 avertissement(s) de console dans un fichier NON exempté.\n      Tests  1 failed | 3 passed (4)\n", "t", "PAS-ASSERTION"),
]


def calibrer() -> bool:
    manques = 0
    for nom, texte, titre, attendu in CALIBRATION:
        verdict, _ = lire_vitest(texte, titre)
        manques += verdict != attendu
        print(f"  calibration {'✓' if verdict == attendu else '✗'} {nom} : {verdict} (attendu {attendu})")
    for nom, texte, titre, attendu in CALIBRATION_E2E:
        verdict, _ = lire_playwright(texte, titre)
        manques += verdict != attendu
        print(f"  calibration {'✓' if verdict == attendu else '✗'} {nom} : {verdict} (attendu {attendu})")
    decouverte = echecs_de(_V + " FAIL  a.test.ts > d > un\n FAIL  a.test.ts > d > deux\nAssertionError: m1\n\n FAIL  a.test.ts > d > trois\nTypeError: m2\n")
    attendu_decouverte = [("FAIL  a.test.ts > d > un", "AssertionError: m1"), ("FAIL  a.test.ts > d > deux", "AssertionError: m1"),
                          ("FAIL  a.test.ts > d > trois", "TypeError: m2")]
    ok = decouverte == attendu_decouverte
    manques += not ok
    print(f"  calibration {'✓' if ok else '✗'} découverte : {len(decouverte)} échec(s) lu(s) (attendu 3)")
    print(f"  calibration : {len(CALIBRATION) + len(CALIBRATION_E2E) + 1} bras · {manques} manqué(s) (attendu 0)")
    return manques == 0


# ── LE CONTRÔLE D'INVARIANCE DE R-2 (« AUCUNE ligne d'apps/api, aucune migration, aucun contrat d'API neuf ») — pas une mutation : une COMPARAISON à l'état de départ du lot.
SHA_DEPART = "2441c316d446256f27331c85e445e8e22a8385ca"
# ⛔ D366 (rang 68, R-6) : le contrôle porte sur la plage CLOSE du rang 61, jamais sur l'arbre d'aujourd'hui — un lot ultérieur a le droit de modifier ce que le rang 61 s'interdisait. Les mutations, elles, se jouent contre le code courant.
SHA_FIN = "56f9f2ef8438e06c24e808aeb10e36a147626f70"
PERIMETRE_INTERDIT = ("apps/api/", "packages/api-client/", "packages/types/", "packages/ui/")


def _interdit(chemin: str) -> bool:
    c = chemin.replace("\\", "/")
    return c.startswith(PERIMETRE_INTERDIT) or "/migrations/" in c


def controle_r2() -> bool:
    """Compare la plage CLOSE du rang 61, `2441c31..56f9f2e` (`git diff --name-only`) : aucun chemin du périmètre interdit. Calibration à deux bras, en mémoire : un chemin d'`apps/api`
    ou une migration est reconnu interdit, un fichier de `apps/pro` ne l'est pas. Le contrôle imprime ce qu'il a COMPARÉ (le nombre de fichiers examinés) à côté du verdict (D290)."""
    positifs = ["apps/api/src/a.ts", "packages/api-client/src/a.ts", "packages/types/src/a.ts", "packages/ui/src/a.tsx", "apps/api/prisma/migrations/x/migration.sql"]
    negatifs = ["apps/pro/src/staff/a.ts", "apps/client/src/a.ts", "e2e/specs/a.ts", "packages/i18n/messages/fr.json"]
    cal_pos, cal_neg = all(_interdit(p) for p in positifs), not any(_interdit(n) for n in negatifs)
    if not (cal_pos and cal_neg):
        print(f"  contrôle R-2 ✗ calibration manquée (positifs {cal_pos}, négatifs {cal_neg})")
        return False
    r = subprocess.run(["git", "diff", "--name-only", SHA_DEPART, SHA_FIN], capture_output=True, text=True, encoding="utf-8", errors="replace")
    if r.returncode != 0:
        print(f"  contrôle R-2 ✗ `git` a échoué : {r.stderr.strip()[:200]}")
        return False
    fichiers = sorted({l.strip() for l in r.stdout.splitlines() if l.strip()})
    if not fichiers:
        print("  contrôle R-2 ✗ plage vide : 0 fichier examiné — un contrôle qui ne parcourt rien ne dit rien")
        return False
    interdits = [f for f in fichiers if _interdit(f)]
    print(f"  contrôle R-2 {'✓' if not interdits else '✗'} {len(fichiers)} fichier(s) du rang 61 (`{SHA_DEPART[:7]}..{SHA_FIN[:7]}`) examiné(s) · {len(interdits)} dans le périmètre interdit (attendu 0) · calibration 2 bras ✓")
    for f in interdits[:10]:
        print(f"      ✗ {f}")
    return not interdits


def _ecrire_manifeste(actions: list) -> None:
    os.makedirs(SAUVEGARDE, exist_ok=True)
    io.open(MANIFESTE, "w", encoding="utf-8", newline="").write(json.dumps(actions, ensure_ascii=False))


def _defaire(actions: list) -> None:
    for action in reversed(actions):
        io.open(action["chemin"], "w", encoding="utf-8", newline="").write(action["contenu"])


def restaurer_si_interrompu() -> None:
    if os.path.isfile(MANIFESTE):
        actions = json.load(io.open(MANIFESTE, encoding="utf-8"))
        _defaire(actions)
        print(f"↺ arbre restauré après une exécution interrompue ({len(actions)} fichier(s)).")
    shutil.rmtree(SAUVEGARDE, ignore_errors=True)


def empreintes() -> dict[str, str]:
    return {f: hashlib.sha256(open(f, "rb").read()).hexdigest() for f in sorted({c["fichier"] for c in CIBLES})}


def _adapter(texte: str, source: str) -> str:
    """Les ancres multi-lignes sont écrites en `\\n` : un fichier en CRLF les porte en `\\r\\n` (D325 : « un motif multi-lignes doit porter `\\r\\n` »)."""
    return texte.replace("\n", "\r\n") if "\r\n" in source else texte


def verifier_arbre(moment: str, depart: dict[str, str] | None = None) -> bool:
    """Chaque ancre est là, UNE fois ; à l'arrivée, chaque fichier ciblé a l'EMPREINTE du départ (restauration prouvée à l'octet)."""
    ecarts = []
    for c in CIBLES:
        src = io.open(c["fichier"], encoding="utf-8", newline="").read()
        n = src.count(_adapter(c["avant"], src))
        if n != 1:
            ecarts.append(f"{c['libelle'][:5]} : ancre ×{n}")
    if depart is not None:
        maintenant = empreintes()
        ecarts += [f"{f} : empreinte changée" for f in depart if depart[f] != maintenant[f]]
        print(f"  empreintes : {len(depart)} fichier(s) ciblé(s) comparé(s) au départ · {sum(depart[f] != maintenant[f] for f in depart)} différent(s) (attendu 0)")
    if ecarts:
        print(f"✗ ARBRE NON CONFORME {moment} : " + " ; ".join(ecarts))
        return False
    return True


def _entete_journal() -> str:
    """⛔ R-9 : la PREMIÈRE ligne de chaque journal est l'empreinte du harnais."""
    return f"empreinte du harnais (sha256) : {EMPREINTE_HARNAIS}  ({os.path.basename(__file__)})\n"


def main() -> int:
    restaurer_si_interrompu()
    if not calibrer():
        print("✗ ABANDON : le lecteur manque un bras de sa calibration — rien n'est mesuré.")
        return 2
    if not verifier_arbre("AU DÉPART"):
        return 2
    print("contrôle R-2 (aucune ligne d'`apps/api`, de `packages/api-client`, de `packages/types`, de `packages/ui`, aucune migration, dans la plage `2441c31..56f9f2e` du rang 61) :")
    if not controle_r2():
        print("✗ ABANDON : R-2 n'est pas tenu (le lot a touché un fichier interdit) — rien n'est mesuré.")
        return 2
    if FILTRE and not DECOUVERTE:
        print("✗ R61_FILTRE n'est admis qu'avec R61_DECOUVERTE=1 : une campagne filtrée n'est pas une campagne verte, aucun verdict n'est rendu.")
        return 2
    toutes = _jouees()
    sans_titre = [c["libelle"].split(".")[0] for c in toutes for t in c["mesures"].values() if t == A_DECOUVRIR]
    if sans_titre and not DECOUVERTE:
        print(f"✗ TITRE NON RELEVÉ pour {len(sans_titre)} mesure(s) ({', '.join(sorted(set(sans_titre)))}) : relever par R61_DECOUVERTE=1, puis écrire le titre — aucun verdict n'est rendu sur « ? ».")
        return 2
    actives = [c for c in toutes if (not FILTRE or any(c["libelle"].startswith(p) for p in FILTRE))
               and (not SEULEMENT or c["libelle"].split(".")[0] in SEULEMENT)]
    if SEULEMENT:
        print(f"⚠ REPRISE DÉCLARÉE : seules les cibles {', '.join(SEULEMENT)} sont jouées (R61_SEULEMENT) — jamais après une modification du harnais.")
    depart = empreintes()
    os.makedirs(JOURNAUX, exist_ok=True)
    mesures_utilisees = sorted({_mesure_de(m) for c in actives for m in c["mesures"]})
    non_jouees = sum(1 for c in CIBLES if (_est_int(c) and not AVEC_INT) or (_est_e2e(c) and not AVEC_E2E))
    print(f"cibles : {len(CIBLES)} déclarées · {len(actives)} jouées · {non_jouees} non jouée(s) (sans --int) · {len(mesures_utilisees)} mesure(s) distincte(s) · {len({c['fichier'] for c in actives})} fichier(s) muté(s)")

    # ── PRÉ-VOL : chaque mesure, SANS mutation, doit être verte et avoir DÉMARRÉ.
    for mesure in mesures_utilisees:
        code, sortie = lancer(mesure)
        io.open(os.path.join(JOURNAUX, f"prevol-{mesure}.log"), "w", encoding="utf-8").write(_entete_journal() + sortie)
        verdict, detail = lire(mesure, sortie, None)
        if code != 0 or verdict != "VERT":
            print(f"✗ PRÉ-VOL {mesure} : code {code}, {verdict} — {detail}")
            print(sortie[-3000:])
            return 2
        print(f"  pré-vol {mesure} : code 0 · {detail}")

    mordu, muettes, erreurs = 0, [], []
    for cible_ in actives:
        chemin = cible_["fichier"]
        source = io.open(chemin, encoding="utf-8", newline="").read()
        avant, apres = _adapter(cible_["avant"], source), _adapter(cible_["apres"], source)
        ancre_avant, marque_avant = source.count(avant), source.count(apres)
        if ancre_avant != 1:
            print(f"✗ {cible_['libelle']}\n   ERREUR DE SCRIPT : {ancre_avant} occurrence(s), 1 attendue dans {chemin}")
            erreurs.append(cible_["libelle"])
            break
        mute = source.replace(avant, apres)
        ancre_apres, marque_apres = mute.count(avant), mute.count(apres)
        ancre_attendue = 1 if cible_["genre"] == "insertion" else 0
        if (ancre_apres, marque_apres) != (ancre_attendue, marque_avant + 1):
            print(f"✗ {cible_['libelle']}\n   MUTATION NON POSÉE : ancre {ancre_avant}→{ancre_apres}, "
                  f"marqueur {marque_avant}→{marque_apres} (attendu 1→{ancre_attendue} et {marque_avant}→{marque_avant + 1}, genre {cible_['genre']})")
            erreurs.append(cible_["libelle"])
            break
        annuler = [{"chemin": chemin, "contenu": source}]
        _ecrire_manifeste(annuler)
        io.open(chemin, "w", encoding="utf-8", newline="").write(mute)
        sorties: dict[str, tuple[int, str]] = {}
        try:
            for mesure in {_mesure_de(m) for m in cible_["mesures"]}:
                sorties[mesure] = lancer(mesure)
        finally:
            _defaire(annuler)
            shutil.rmtree(SAUVEGARDE, ignore_errors=True)
        ident = cible_["libelle"].split(".")[0]
        posee = f"ancre 1→{ancre_attendue} · marqueur {marque_avant}→{marque_avant + 1} · genre {cible_['genre']}"
        # La sortie ENTIÈRE se journalise, après l'empreinte du harnais (R-9) : un rouge qu'on ne peut plus relire se relance sans être lu (D270).
        for mesure, (code, sortie) in sorties.items():
            io.open(os.path.join(JOURNAUX, f"{ident}-{mesure}.log"), "w", encoding="utf-8").write(_entete_journal() + sortie)
        if DECOUVERTE:
            print(f"■ {cible_['libelle']}\n   {posee}")
            for mesure, (code, sortie) in sorties.items():
                verdict, detail = lire(mesure, sortie, None)
                print(f"   [{mesure}] code {code} · {verdict} — {detail}")
                for titre, message in echecs_de(sortie):
                    print(f"      {titre[:200]}\n         ↳ {message[:150]}")
            continue
        verdicts = []
        for cle, titre in cible_["mesures"].items():
            code, sortie = sorties[_mesure_de(cle)]
            verdict, detail = lire(_mesure_de(cle), sortie, titre)
            verdicts.append((cle, code, verdict, detail))
        if any(v in ("NON-DÉMARRÉE", "VERSION") for _, _, v, _ in verdicts):
            for mesure, code, verdict, detail in verdicts:
                print(f"✗ {cible_['libelle']}\n   [{mesure}] MESURE NON DÉMARRÉE ({verdict}) : {detail}")
            erreurs.append(cible_["libelle"])
            break
        if all(v == "MORD" and code != 0 for _, code, v, _ in verdicts):
            mordu += 1
            print(f"✓ {cible_['libelle']}\n   {posee}")
            for mesure, code, verdict, detail in verdicts:
                print(f"   [{mesure}] code {code} · {detail}")
        else:
            muettes.append(cible_["libelle"])
            print(f"✗ {cible_['libelle']}\n   {posee}")
            for mesure, code, verdict, detail in verdicts:
                print(f"   [{mesure}] code {code} · {verdict} — {detail}")

    conforme = verifier_arbre("À L'ARRIVÉE", depart)
    if DECOUVERTE:
        print(f"\nDÉCOUVERTE : {len(actives)} cible(s) jouée(s) sur {len(CIBLES)}, aucun verdict écrit.")
    else:
        print(f"\n{mordu} garde(s) mordue(s) sur {len(actives)} cible(s) jouée(s) · toutes lues en AssertionError (S-192 refusée) · {len(muettes)} muette(s) · {len(erreurs)} non mesurée(s) · {non_jouees} non jouée(s) (sans --int ni --e2e) "
              f"(attendu : {len(actives)} sur {len(actives)}, 0, 0, {0 if AVEC_INT else non_jouees})")
    if conforme:
        print("arbre rendu à son état de départ : vérifié.")
    if erreurs or not conforme:
        return 2
    return 1 if muettes else 0


if __name__ == "__main__":
    sys.exit(main())
