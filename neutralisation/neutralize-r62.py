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
⛔ LE CONTRÔLE R-2 (consigne du rang 62) n'est pas une mutation : une COMPARAISON — aucune ligne d'`apps/api`, de `packages/api-client`, de `packages/types`, de `packages/ui`, aucune migration, dans la plage CLOSE `56f9f2e..588dfeb` du rang 62 (D366, R-6). Il imprime ce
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


def cible(libelle: str, fichier: str, avant: str, apres: str, mesures: dict[str, str], genre: str = "substitution") -> None:
    """`mesures` : {nom de mesure → sous-chaîne du titre du test qui doit rougir}. Chaque mesure doit mordre.
    `genre` (D286 — chaque genre a SON arithmétique) : « substitution » = ancre 1→0 ET marqueur n→n+1 ; « insertion » = le remplacement CONTIENT l'ancre, qui doit
    donc SURVIVRE (1→1) tandis que le marqueur passe de n à n+1."""
    CIBLES.append({"libelle": libelle, "fichier": fichier, "avant": avant, "apres": apres, "mesures": mesures, "genre": genre})


A_DECOUVRIR = "?"

# ═══ LES CIBLES (rang 62, D360) — chaque garde neuve est neutralisée ; les titres se RELÈVENT par `R62_DECOUVERTE=1`, ils ne s'écrivent pas de mémoire ═══════════════════════════════════════════════════════════

# ── I — la RÈGLE DE SAISIE du PIN (`staff-pin-input.ts`).
cible("I-1. ⛔ S-301 — les chiffres ARABO-INDIENS ne sont plus convertis (un PIN juste est refusé sans raison visible)", PIN_REGLE,
      "if (code >= ARABO_INDIEN && code <= ARABO_INDIEN + 9) return String(code - ARABO_INDIEN);", "if (false) return String(code - ARABO_INDIEN);",
      {"regle": "⛔ les chiffres ARABO-INDIENS sont convertis vers l'ASCII (sans quoi un PIN juste"})
cible("I-2. ⛔ S-301 — les chiffres arabo-indiens ÉTENDUS ne sont plus convertis", PIN_REGLE,
      "if (code >= ARABO_INDIEN_ETENDU && code <= ARABO_INDIEN_ETENDU + 9) return String(code - ARABO_INDIEN_ETENDU);", "if (false) return String(code - ARABO_INDIEN_ETENDU);",
      {"regle": "les chiffres arabo-indiens ÉTENDUS (clavier persan, ourdou) sont convertis de mê"})
cible("I-3. ⛔ S-301 — ce qui n'est pas un chiffre est GARDÉ (espaces, lettres, signes)", PIN_REGLE,
      "if (chiffre !== null) sortie += chiffre;", "sortie += chiffre ?? caractere;",
      {"regle": "tout ce qui n'est pas un chiffre est écarté (espaces, tirets, lettres, signes, r"})
cible("I-4. ⛔ S-301 — la saisie n'est plus coupée à la longueur du PIN", PIN_REGLE,
      "return sortie.slice(0, PIN_LENGTH);", "return sortie;",
      {"regle": "⛔ la longueur est celle de `STAFF_LIMITS.PIN_LENGTH` : un collage plus long est "})
cible("I-5. ⛔ S-301 — la saisie est coupée UN chiffre trop tôt", PIN_REGLE,
      "return sortie.slice(0, PIN_LENGTH);", "return sortie.slice(0, PIN_LENGTH - 1);",
      {"regle": "des chiffres ASCII sont gardés tels quels, jusqu'à la longueur du PIN"})
cible("I-6. ⛔ S-301 — une saisie « complète » n'est plus jugée sur ses chiffres ASCII", PIN_REGLE,
      "return saisie.length === PIN_LENGTH && applyPinInput(saisie) === saisie;", "return saisie.length === PIN_LENGTH;",
      {"regle": "faux pour une chaîne de la bonne longueur qui n'est pas faite de chiffres ASCII "})
cible("I-7. ⛔ D325 — la longueur du PIN est écrite en dur (un 4), plus lue de `@zwadj/types`", PIN_REGLE,
      "return sortie.slice(0, PIN_LENGTH);", "return sortie.slice(0, 4);",
      {"sources": "la longueur du PIN vient de `@zwadj/types` : aucun 4 écrit dans la règle de sais"})

# ── N — l'écran du PIN (`staff-pin-screen.tsx`).
cible("N-1. ⛔ ME-9 — le champ du PIN montre les chiffres (`type=\"text\"` au lieu de `password`)", PIN_ECRAN,
      'type="password"', 'type="text"',
      {"pin": "un champ `password` NUMÉRIQUE, sans saisie semi-automatique, de nom distinct, de", "sources": "le champ est un `password` NUMÉRIQUE, `autoComplete=\"off\"`, de nom `staff-pin`, "})
cible("N-2. ⛔ ME-9 — le champ du PIN n'est plus numérique", PIN_ECRAN,
      'inputMode="numeric"', 'inputMode="text"',
      {"pin": "un champ `password` NUMÉRIQUE, sans saisie semi-automatique, de nom distinct, de", "sources": "le champ est un `password` NUMÉRIQUE, `autoComplete=\"off\"`, de nom `staff-pin`, "})
cible("N-3. ⛔ ME-9 — le champ du PIN autorise la saisie semi-automatique du navigateur", PIN_ECRAN,
      '              autoComplete="off"', '              autoComplete="on"',
      {"pin": "un champ `password` NUMÉRIQUE, sans saisie semi-automatique, de nom distinct, de", "sources": "le champ est un `password` NUMÉRIQUE, `autoComplete=\"off\"`, de nom `staff-pin`, "})
cible("N-4. ⛔ ME-9 — le champ du PIN porte le nom du champ « mot de passe »", PIN_ECRAN,
      'name="staff-pin"', 'name="password"',
      {"pin": "un champ `password` NUMÉRIQUE, sans saisie semi-automatique, de nom distinct, de", "sources": "le champ est un `password` NUMÉRIQUE, `autoComplete=\"off\"`, de nom `staff-pin`, "})
cible("N-5. ⛔ ME-8 — le champ du PIN n'est plus de gauche à droite (les chiffres s'inversent en page arabe)", PIN_ECRAN,
      'dir="ltr"', 'dir="rtl"',
      {"pin": "un champ `password` NUMÉRIQUE, sans saisie semi-automatique, de nom distinct, de", "sources": "le champ est un `password` NUMÉRIQUE, `autoComplete=\"off\"`, de nom `staff-pin`, "})
cible("N-6. ⛔ D325 — le champ du PIN reçoit un `maxLength` (un collage long est rogné AVANT la règle de saisie)", PIN_ECRAN,
      'name="staff-pin"', 'name="staff-pin" maxLength={4}',
      {"pin": "un champ `password` NUMÉRIQUE, sans saisie semi-automatique, de nom distinct, de", "sources": "⛔ aucun `maxLength` : un collage long ne doit pas être rogné par le navigateur A"}, "insertion")
cible("N-7. ⛔ ME-10 — l'envoi n'est plus à vol unique (deux déclenchements = deux essais consommés)", PIN_ECRAN,
      "if (inFlight.current) return;", "/* garde retirée */",
      {"pin": "⛔ ME-10 : deux déclenchements dans le même tour, la réponse retenue : UN seul ap", "sources": "⛔ l'envoi est à VOL UNIQUE : un drapeau de référence lu avant tout appel"})
cible("N-8. ⛔ R-4, LB-19 — la saisie n'est plus vidée AVANT l'attente (le PIN tapé reste lisible dans le document)", PIN_ECRAN,
      '    setDigits("");\n    try {', "    /* saisie gardée pendant l'attente */\n    try {",
      {"pin": "⛔ PENDANT l'envoi (réponse retenue) : le champ est vide et le PIN n'est pas dans", "sources": "⛔ l'écran VIDE sa saisie AVANT d'attendre la réponse (le champ contrôlé de React"})
cible("N-9. ⛔ S-301 — l'envoi part à CHAQUE frappe (jamais attendre la dernière)", PIN_ECRAN,
      "if (chosen !== null && isPinComplete(next)) void send(chosen, next);", "if (chosen !== null && next.length > 0) void send(chosen, next);",
      {"pin": "avant la dernière frappe rien ne part ; à la dernière, K-23 reçoit le membre et "})
cible("N-10. ⛔ S-301 — la règle de saisie est ignorée (le champ envoie ce qu'on a tapé, chiffres arabo-indiens compris)", PIN_ECRAN,
      "const next = applyPinInput(event.target.value);", "const next = event.target.value;",
      {"pin": "⛔ des chiffres ARABO-INDIENS sont convertis AVANT l'envoi : K-23 reçoit « 2468 »"})
cible("N-11. ⛔ ME-6 — un PIN refusé, une limite de débit et une panne se lisent comme la même panne", PIN_ECRAN,
      'return problem.kind === "credentials" ? "staff.ui.pin.refused" : staffProblemMessageKey(problem);', 'return staffProblemMessageKey({ kind: "outage" });',
      {"pin": "⛔ trois PIN faux, puis le BON : refusé du MÊME message, à l'oct"})
cible("N-12. ⛔ S-302 — le PIN refusé prend le message GÉNÉRIQUE d'un refus (ni le sien, ni l'aide)", PIN_ECRAN,
      '"staff.ui.pin.refused" : staffProblemMessageKey(problem);', '"staff.ui.errors.refusedGeneric" : staffProblemMessageKey(problem);',
      {"pin": "⛔ trois PIN faux, puis le BON : refusé du MÊME message, à l'oct"})
cible("N-13. ⛔ S-302 — l'aide « trois essais » n'apparaît qu'APRÈS un refus (elle devient un oracle)", PIN_ECRAN,
      '{t("staff.ui.pin.help")}', '{error === null ? "" : t("staff.ui.pin.help")}',
      {"pin": "⛔ l'aide « trois essais au plus » est là AVANT toute saisie, ap"})
cible("N-14. ⛔ P5 — « Me connecter avec mon mot de passe » ne mène plus nulle part (le déblocage est impossible)", PIN_ECRAN,
      'className="link-accent" onClick={onUsePassword}>', 'className="link-accent" onClick={() => undefined}>',
      {"pin": "« Me connecter avec mon mot de passe » est TOUJOURS visible (la"})
cible("N-15. ⛔ DR5 — plusieurs membres reconnus : le premier est choisi d'office (la liste n'est plus offerte)", PIN_ECRAN,
      "(known.length === 1 ? (known[0] ?? null) : null)", "(known[0] ?? null /* le premier, d'office */)",
      {"pin": "un poste reconnu n'offre ni le formulaire du mot de passe ni un membre inconnu d"})
cible("N-16. ⛔ ME-17 — l'écran de verrouillage n'est plus une boîte de dialogue", PIN_ECRAN,
      '<div role="dialog" aria-modal="true" aria-labelledby={titleId}>', '<div aria-modal="true" aria-labelledby={titleId}>',
      {"verrou": "le conteneur est masqué (`display: none` ET `h"})
cible("N-17. ⛔ ME-17 — l'écran de verrouillage n'est plus modal", PIN_ECRAN,
      '<div role="dialog" aria-modal="true"', '<div role="dialog" aria-modal="false"',
      {"verrou": "l'écran de verrouillage est une BOÎTE MODALE n"})
cible("N-18. ⛔ P6 — l'écran de verrouillage ne dit plus QUI était connecté", PIN_ECRAN,
      "{locked && layer.lastMember !== null ?", "{false && layer.lastMember !== null ?",
      {"verrou": "l'écran de verrouillage est une BOÎTE MODALE n"})
cible("N-19. ⛔ S-326 — le membre qui était connecté n'est plus choisi d'office au verrou", PIN_ECRAN,
      "(locked && layer.lastMember !== null ? layer.lastMember.id : null)", "(null as string | null)",
      {"verrou": "le focus entre dans le champ du PIN : le membr"})
cible("N-20. ⛔ ME-17 — le focus n'entre plus dans le champ du PIN", PIN_ECRAN,
      "if (chosenNow !== null) inputRef.current?.focus();", "if (chosenNow !== null) undefined;",
      {"pin": "le focus entre DANS le champ (ME-17), et le membre choisi est nommé", "verrou": "le focus entre dans le champ du PIN : le membr"})
cible("N-21. ⛔ ME-10 — l'écran ne dit plus qu'il vérifie pendant l'envoi", PIN_ECRAN,
      "{submitting ? (", "{false ? (",
      {"pin": "pendant l'envoi le champ est désactivé et dit qu'il vérifie ; il est de nouveau "})
cible("N-22. ⛔ ME-10 — le champ reste saisissable pendant l'envoi", PIN_ECRAN,
      "disabled={submitting}", "disabled={false}",
      {"pin": "pendant l'envoi le champ est désactivé et dit qu'il vérifie ; il est de nouveau "})
cible("N-23. ⛔ DR5 — « Choisir un autre membre » est offert à un membre seul", PIN_ECRAN,
      "{chosen !== null && known.length > 1 ? (", "{chosen !== null ? (",
      {"pin": "un seul membre reconnu : il est choisi d'office, le champ est là, « Choisir un a"})
cible("N-24. ⛔ ME-6 — l'erreur de l'écran du PIN n'est plus affichée", PIN_ECRAN,
      "<FormError message={error} />", "{null}",
      {"pin": "pendant l'envoi le champ est désactivé et dit qu'il vérifie ; il est de nouveau "})
cible("N-25. ⛔ K-23 — l'écran envoie un autre PIN que celui qui a été tapé", PIN_ECRAN,
      "await layer.pinLogin({ memberId: member.id, pin });", 'await layer.pinLogin({ memberId: member.id, pin: "0000" });',
      {"pin": "avant la dernière frappe rien ne part ; à la dernière, K-23 reçoit le membre et "})
cible("N-26. ⛔ R-4 — le PIN tapé est écrit dans un stockage du navigateur", PIN_ECRAN,
      "    inFlight.current = true;", '    inFlight.current = true;\n    window.sessionStorage.setItem("staff-pin", pin);',
      {"sources": "staff/staff-pin-screen.tsx n'écrit dans aucun stockage, aucune adresse, aucun hi"}, "insertion")
cible("N-27. ⛔ R-4 — l'écran lit un PIN dans la réponse de K-23 (qui n'en rend jamais)", PIN_ECRAN,
      "await layer.pinLogin({ memberId: member.id, pin });", "void ((await layer.pinLogin({ memberId: member.id, pin })) as { pin?: string }).pin;",
      {"sources": "l'écran du PIN ne lit pas `.pin` d'une réponse : K-23 n'en rend jamais"})

# ── W — l'AIGUILLAGE (`staff-entry-screen.tsx`).
cible("W-1. ⛔ P4 — un poste reconnu voit TOUJOURS le formulaire du mot de passe (le choix du membre n'est jamais offert)", ENTREE,
      '(() => (layer.entryKind === "pin" ? "pin" : "password"))', '(() => "password" as "pin" | "password")',
      {"entree": "⛔ rang 62 (D360, L36-4b) — un poste RECONNU (des membres déjà vus) voit le CHOIX", "pin": "un poste reconnu n'offre ni le formulaire du mot de passe ni un membre inconnu d"})
cible("W-2. ⛔ P5 — le formulaire du mot de passe n'offre plus le retour au choix du membre", ENTREE,
      'onBackToPin={layer.entryKind === "pin" ? () => setMode("pin") : undefined}', "onBackToPin={undefined}",
      {"pin": "« Me connecter avec mon mot de passe » est TOUJOURS visible"})

# ── F — le FOURNISSEUR (`staff-layer-context.tsx`).
cible("F-1. ⛔ K-23 — la connexion par PIN n'adopte pas le membre (la garde reste fermée sur un PIN juste)", CONTEXTE,
      "      adopt(member);\n      return member;", "      void member; /* adoption retirée */\n      return member;",
      {"contexte": "un PIN juste : K-23 reçoit le membre et le PIN, le", "pin": "avant la dernière frappe rien ne part ; à la dernière, K-23 reçoit le membre et "})
cible("F-2. ⛔ D120 — une réponse de K-23 sans membre ouvre quand même", CONTEXTE,
      'if (!isMember(member)) throw new Error("Réponse inattendue de la connexion par PIN.");', "/* contrôle retiré */",
      {"pin": "une réponse de K-23 mal formée est une"})
cible("F-3. ⛔ R-1, S-323 — K-17 est interrogé aussi COUCHE ÉTEINTE (une minuterie pour tout pro)", CONTEXTE,
      "const polling = shouldPollStaff(state);", 'const polling = state.phase !== "idle";',
      {"verrou": "⛔ R-1, S-323 : COUCHE ÉTEINTE — a"})
cible("F-4. ⛔ S-297 — la période de l'interrogation double", CONTEXTE,
      "const timer = setInterval(lire, STAFF_POLL_INTERVAL_MS);", "const timer = setInterval(lire, STAFF_POLL_INTERVAL_MS * 2);",
      {"verrou": "⛔ rien avant 30 secondes, une lecture à 30 secondes, une de plus à 60"})
cible("F-5. ⛔ S-297 — un onglet MASQUÉ est interrogé", CONTEXTE,
      'if (document.visibilityState === "hidden") return;', "/* visibilité ignorée */",
      {"verrou": "onglet MASQUÉ : aucune lecture ;"})
cible("F-6. ⛔ ME-4 — le retour de focus de la fenêtre n'interroge plus K-17", CONTEXTE,
      'window.addEventListener("focus", lire);', "/* écouteur de focus retiré */",
      {"verrou": "le conteneur est masqué (`display: none` ET `h"})
cible("F-7. ⛔ S-297 — le retour de visibilité de l'onglet n'interroge plus K-17", CONTEXTE,
      'document.addEventListener("visibilitychange", lire);', "/* écouteur de visibilité retiré */",
      {"verrou": "onglet MASQUÉ : aucune lecture ;"})
cible("F-8. ⛔ S-322 — une lecture silencieuse qui lève met la personne dehors (« indisponible »)", CONTEXTE,
      '      if (!quiet) dispatch({ type: "read-failed" });\n    } finally {', '      dispatch({ type: "read-failed" });\n    } finally {',
      {"verrou": "⛔ S-322 : une lecture SILENCIEUSE qui échoue (réseau, réponse mal formée) ne met"})
cible("F-9. ⛔ S-322 — une réponse mal formée à une lecture silencieuse met la personne dehors", CONTEXTE,
      '        if (!quiet) dispatch({ type: "read-failed" });\n        return;', '        dispatch({ type: "read-failed" });\n        return;',
      {"verrou": "⛔ S-322 : une lecture SILENCIEUSE"})
cible("F-10. ⛔ ME-12 — une lecture silencieuse plus ANCIENNE que la dernière opération est appliquée", CONTEXTE,
      "if (!clock.isCurrent(ticket)) return;\n      if (!isSessionState(dto)) {", "if (false) return;\n      if (!isSessionState(dto)) {",
      {"verrou": "⛔ ME-12 : une lecture silencieuse"})
cible("F-11. ⛔ LB-15 — le retour de visibilité et le retour de focus font DEUX requêtes", CONTEXTE,
      "if (readsInFlight.current > 0) return;", "/* garde retirée */",
      {"verrou": "⛔ le retour de visibilité ET le r"})
cible("F-12. ⛔ P6 — le membre qui était connecté n'est plus nommé", CONTEXTE,
      "lastMember: state.knownMembers.find((m) => m.id === state.lastMemberId) ?? null,", "lastMember: null,",
      {"contexte": "`locked` et `lastMember` : verrouillé APRÈS avoir", "verrou": "l'écran de verrouillage est une BOÎTE MODALE n"})
cible("F-13. ⛔ P6 — l'écran n'est jamais « verrouillé »", CONTEXTE,
      "locked: isLockedState(state),", "locked: false,",
      {"contexte": "`locked` et `lastMember` : verrouillé APRÈS avoir", "verrou": "le conteneur est masqué (`display: none` ET `h"})
cible("F-14. ⛔ S-297 — la période est écrite en dur dans le fournisseur (plus lue de LA constante)", CONTEXTE,
      "const timer = setInterval(lire, STAFF_POLL_INTERVAL_MS);", "const timer = setInterval(lire, 30000);",
      {"sources": "le fournisseur arme UN `setI"})

# ── T — la LOGIQUE PURE du lot b (`staff-layer-state.ts`).
cible("T-1. ⛔ ME-4 — une lecture qui rend un AUTRE membre n'efface plus le brouillon du premier (l'époque n'avance pas)", ETAT,
      "knownMembers: dto.knownMembers, sticky: true, epoch: state.epoch + 1 };", "knownMembers: dto.knownMembers, sticky: true };",
      {"etat": "l'époque AVANCE, donc le propri", "verrou": "le serveur a maintenant la session de B : le retour de focus couvre l'onglet, il"})
cible("T-2. ⛔ LB-15 — une lecture qui n'apporte rien rend un état NEUF (la coquille se re-rend toutes les 30 s)", ETAT,
      'return event.type === "read" && sameState(state, next) ? state : next;', "return next;",
      {"etat": "même membre, mêmes membres reconnu"})
cible("T-3. ⛔ LB-15 — deux états qui diffèrent par le MEMBRE sont jugés identiques", ETAT,
      "sameMember(a.member, b.member) &&", "true &&",
      {"etat": "le rôle ou le nom du membre change"})
cible("T-4. ⛔ LB-15 — deux états qui diffèrent par les membres RECONNUS sont jugés identiques", ETAT,
      "sameKnownMembers(a.knownMembers, b.knownMembers) &&", "true &&",
      {"etat": "« retenir » : le membre rendu par K-17 ne rouvre pas la gar"})
cible("T-5. ⛔ S-323 — l'interrogation tourne aussi à l'entrée (un écran verrouillé interroge)", ETAT,
      'return state.phase === "active" || state.phase === "must-change";', 'return state.phase === "active" || state.phase === "must-change" || state.phase === "entry";',
      {"etat": "⛔ seuls les états où UN MEMBRE est identifié interrogent : actif et changement o", "verrou": "une minuterie par membre identifi"})
cible("T-6. ⛔ S-323 — l'interrogation ne tourne pas pendant le changement obligatoire", ETAT,
      'return state.phase === "active" || state.phase === "must-change";', 'return state.phase === "active";',
      {"etat": "⛔ seuls les états où UN MEMBRE est identifié interrogent : actif et changement o", "verrou": "⛔ ME-12 : une lecture silencieuse"})
cible("T-7. ⛔ P6 — une entrée à froid est jugée « verrouillée »", ETAT,
      'return state.phase === "entry" && state.shown;', 'return state.phase === "entry";',
      {"etat": "« verrouillé » = l'application a été montrée, et l'on est à l'entrée ; une entré", "contexte": "`locked` et `lastMember` : verrouillé APRÈS avoir"})
cible("T-8. ⛔ S-297 — la période de l'interrogation n'est plus de 30 secondes", ETAT,
      "export const STAFF_POLL_INTERVAL_MS = 30_000;", "export const STAFF_POLL_INTERVAL_MS = 60_000;",
      {"etat": "la période est de 30 secondes (cadrage D358, S-297) — UNE constante, que la gard", "verrou": "⛔ rien avant 30 secondes, une lec"})

# ── Y — la GARDE (`staff-gate.tsx`) : le focus rendu.
cible("Y-1. ⛔ ME-17 — le focus ne revient plus à l'élément d'où l'on venait quand l'application se rouvre", GARDE,
      "if (element !== null && element.isConnected) element.focus();", "if (element !== null && element.isConnected) undefined;",
      {"verrou": "le même membre : sa saisie est là, son brouillon aussi, et le focus rev"})
cible("Y-2. ⛔ ME-17 — la garde ne retient plus le dernier élément qui a pris le focus", GARDE,
      'document.addEventListener("focusin", retient);', "/* écouteur retiré */",
      {"verrou": "le même membre : sa saisie est là, son brouillon aussi, et le focus rev"})

# ── C — les CATALOGUES.
cible("C-1. ⛔ R-5 — un texte arabe du PIN est la copie du français (non traduit)", CATALOGUE_AR,
      '"usePassword": "الدخول بكلمة المرور",\n        "checking": "جارٍ التحقق…"', '"usePassword": "الدخول بكلمة المرور",\n        "checking": "Vérification…"',
      {"catalogue": "aucun texte vide ; aucun texte arabe identique au français (une copie non tradui"})
cible("C-2. ⛔ R-5 — une clé du PIN est renommée dans le catalogue français (la source écrit une clé qui n'existe plus)", CATALOGUE_FR,
      '"usePassword": "Me connecter avec mon mot de passe"', '"utiliseMotDePasse": "Me connecter avec mon mot de passe"',
      {"catalogue": "chaque clé écrite dans une source existe en FRANÇAIS et en ARABE"})
cible("C-3. ⛔ S-302 — l'aide du PIN annonce un nombre d'essais restants", CATALOGUE_FR,
      '"help": "Trois essais au plus : au-delà, ce PIN est verrouillé. Connectez-vous alors avec votre mot de passe."', '"help": "Il vous reste trois essais : au-delà, ce PIN est verrouillé. Connectez-vous alors avec votre mot de passe."',
      {"catalogue": "aucun texte du portillon ne dit la longueur du PIN ni un nombre d'essais restant"})

# ── E2E — les gardes de la SPEC (`--e2e`) : le navigateur réel. Chaque cible mute le code de l'APPLICATION, jamais la spec.
cible("X-1. ⛔ ME-9 — dans le navigateur, le champ du PIN montre les chiffres", PIN_ECRAN,
      'type="password"', 'type="text"',
      {"e2e-r62": "E-1 — le choix du membre, le PIN, trois PIN faux"})
cible("X-2. ⛔ S-297 — dans le navigateur, la période de l'interrogation passe à une heure : l'écran ne se couvre plus tout seul", CONTEXTE,
      "const timer = setInterval(lire, STAFF_POLL_INTERVAL_MS);", "const timer = setInterval(lire, 3_600_000);",
      {"e2e-r62": "E-2 — dix minutes d'inactivité JOUÉES"})
cible("X-3. ⛔ P4 — dans le navigateur, un poste reconnu voit TOUJOURS le formulaire du mot de passe", ENTREE,
      '(() => (layer.entryKind === "pin" ? "pin" : "password"))', '(() => "password" as "pin" | "password")',
      {"e2e-r62": "E-1 — le choix du membre, le PIN, trois PIN faux"})
cible("X-4. ⛔ K-23 — dans le navigateur, un PIN juste n'ouvre pas l'application", CONTEXTE,
      "      adopt(member);\n      return member;", "      void member; /* adoption retirée */\n      return member;",
      {"e2e-r62": "E-1 — le choix du membre, le PIN, trois PIN faux"})
cible("X-5. ⛔ ME-4 — dans le navigateur, le brouillon du premier onglet survit à un autre membre vu ailleurs", ETAT,
      "knownMembers: dto.knownMembers, sticky: true, epoch: state.epoch + 1 };", "knownMembers: dto.knownMembers, sticky: true };",
      {"e2e-r62": "E-4 — ME-4, deux onglets sur un même navigateur"})
cible("X-6. ⛔ R-1 — dans le navigateur, K-17 est interrogé couche ÉTEINTE", CONTEXTE,
      "const polling = shouldPollStaff(state);", 'const polling = state.phase !== "idle";',
      {"e2e-r62": "E-5 — R-1 : couche ÉTEINTE"})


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
SHA_DEPART = "56f9f2ef8438e06c24e808aeb10e36a147626f70"
# ⛔ D366 (rang 68, R-6) : le contrôle porte sur la plage CLOSE du rang 62, jamais sur l'arbre d'aujourd'hui — un lot ultérieur a le droit de modifier ce que le rang 62 s'interdisait. Les mutations, elles, se jouent contre le code courant.
SHA_FIN = "588dfeb5f873af720f79a6c4d506b3bc9c0a3ff5"
PERIMETRE_INTERDIT = ("apps/api/", "packages/api-client/", "packages/types/", "packages/ui/")


def _interdit(chemin: str) -> bool:
    c = chemin.replace("\\", "/")
    return c.startswith(PERIMETRE_INTERDIT) or "/migrations/" in c


def controle_r2() -> bool:
    """Compare la plage CLOSE du rang 62, `56f9f2e..588dfeb` (`git diff --name-only`) : aucun chemin du périmètre interdit. Calibration à deux bras, en mémoire : un chemin d'`apps/api`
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
    print(f"  contrôle R-2 {'✓' if not interdits else '✗'} {len(fichiers)} fichier(s) du rang 62 (`{SHA_DEPART[:7]}..{SHA_FIN[:7]}`) examiné(s) · {len(interdits)} dans le périmètre interdit (attendu 0) · calibration 2 bras ✓")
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
    print("contrôle R-2 (aucune ligne d'`apps/api`, de `packages/api-client`, de `packages/types`, de `packages/ui`, aucune migration, dans la plage `56f9f2e..588dfeb` du rang 62) :")
    if not controle_r2():
        print("✗ ABANDON : R-2 n'est pas tenu (le lot a touché un fichier interdit) — rien n'est mesuré.")
        return 2
    if FILTRE and not DECOUVERTE:
        print("✗ R62_FILTRE n'est admis qu'avec R62_DECOUVERTE=1 : une campagne filtrée n'est pas une campagne verte, aucun verdict n'est rendu.")
        return 2
    toutes = _jouees()
    sans_titre = [c["libelle"].split(".")[0] for c in toutes for t in c["mesures"].values() if t == A_DECOUVRIR]
    if sans_titre and not DECOUVERTE:
        print(f"✗ TITRE NON RELEVÉ pour {len(sans_titre)} mesure(s) ({', '.join(sorted(set(sans_titre)))}) : relever par R62_DECOUVERTE=1, puis écrire le titre — aucun verdict n'est rendu sur « ? ».")
        return 2
    actives = [c for c in toutes if (not FILTRE or any(c["libelle"].startswith(p) for p in FILTRE))
               and (not SEULEMENT or c["libelle"].split(".")[0] in SEULEMENT)]
    if SEULEMENT:
        print(f"⚠ REPRISE DÉCLARÉE : seules les cibles {', '.join(SEULEMENT)} sont jouées (R62_SEULEMENT) — jamais après une modification du harnais.")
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
