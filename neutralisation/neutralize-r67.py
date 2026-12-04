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
⛔ LE CONTRÔLE R-1 (consigne du rang 67) n'est pas une mutation : une COMPARAISON — aucune ligne de `packages/api-client`, de `packages/types`, de `packages/ui`, d'`apps/client`, d'`apps/api/prisma` (donc aucune migration), dans la plage CLOSE `1c8b190..28dfc0e` du rang 67 (D366, R-6).
⛔ CE QUE CETTE CAMPAGNE NE MESURE PAS (écrit, pas tu) : (1) un VRAI NAVIGATEUR hors des cibles `--e2e` ; (2) la contradiction préexistante des blocages à des heures dans les salles « une réservation par jour » ; (3) la
garantie entre deux réservations (la contrainte de la base, non mutée : mesurée par M7, `docs/preuves/D365/mesures/`).

POURQUOI IL EXISTE : CLAUDE.md, « une garde qui ne mord pas n'est pas une garde ». Lecteur, calibration et boucle : COPIÉS de `neutralize-r65.py` par `docs/preuves/D365/neutralisation/construction/assembler-r67.py` ;
changent le jeu de cibles, la table des mesures, le SHA du contrôle d'invariance et son périmètre.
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

SAUVEGARDE = ".neutralisation-r67"
MANIFESTE = os.path.join(SAUVEGARDE, "manifeste.json")
JOURNAUX = os.path.join(".neutralisation-journaux", "r67")  # ignoré par git ; ce qu'une décision cite se COPIE (D291), MASQUÉ
ANSI = re.compile(r"\x1b\[[0-9;]*m")
VITEST_ATTENDU = "v3.2.7"
DECOUVERTE = os.environ.get("R67_DECOUVERTE") == "1"
# `R67_FILTRE="N-,F-"` ne joue que les cibles dont l'identifiant commence par l'un de ces préfixes — POUR LA DÉCOUVERTE SEULEMENT : une campagne filtrée n'est pas une campagne verte.
FILTRE = [p for p in os.environ.get("R67_FILTRE", "").split(",") if p]
# `R67_SEULEMENT="N-3,N-4"` rejoue certaines cibles (reprise après un arrêt externe) : DÉCLARÉE, jamais après une modification du harnais (alors : EN ENTIER).
SEULEMENT = [p for p in os.environ.get("R67_SEULEMENT", "").split(",") if p]


def _vitest(paquet: str, fichier: str) -> list[str]:
    return ["pnpm", "--filter", paquet, "exec", "vitest", "run", fichier]


def _vitest_int(fichier: str) -> list[str]:
    # ⚠ `pnpm exec vitest run -c vitest.config.int.ts` échoue sur TOUT fichier d'intégration (« Nest can't resolve dependencies of the JwtAuthGuard »), mesuré à D349 ; la porte passe par le script du paquet.
    return ["pnpm", "--filter", "@zwadj/api", "run", "test:int", fichier]


def _pro(fichier: str) -> list[str]:
    return _vitest("@zwadj/pro", fichier)


MESURES = {
    # ── unitaires : l'API (le moteur pur et la garde de source) et l'app Pro (jsdom).
    "regle": _vitest("@zwadj/api", "src/venues/availability-day-rule.spec.ts"),
    "pur": _pro("src/venues/block-day.spec.ts"),
    "panneau": _pro("src/venues/calendar-day-blocks.test.tsx"),
    # ── intégration (`--int`) : la pose et l'acceptation, sur PostgreSQL `zwadj_test`, par le script du paquet.
    "int-regle": _vitest_int("test/int/availability-day-rule.int-spec.ts"),
    # ── la spec e2e (`--e2e`) : le navigateur réel ; lue par le lecteur Playwright (D323, D347). Les cibles du navigateur mutent le code de l'APPLICATION, jamais la spec.
    "e2e-r67": ["pnpm", "--filter", "@zwadj/e2e", "exec", "playwright", "test", "specs/r67-regle-du-jour.e2e.ts", "--reporter=list"],
}
MESURES_INT: set[str] = {"int-regle"}
MESURES_E2E = {"e2e-r67"}
MODE = {nom: ("e2e" if nom in MESURES_E2E else "vitest") for nom in MESURES}
AVEC_INT = "--int" in sys.argv
AVEC_E2E = "--e2e" in sys.argv

TEMPS = "apps/api/src/venues/availability-time.ts"
MOTEUR = "apps/api/src/venues/availability-engine.ts"
POSE = "apps/api/src/venues/availability-blocks.service.ts"
ACCEPT = "apps/api/src/venues/booking-locks.prisma.ts"
PURS = "apps/pro/src/venues/block-time.ts"

CIBLES: list[dict] = []


def cible(libelle: str, fichier: str, avant: str, apres: str, mesures: dict[str, str], genre: str = "substitution") -> None:
    """`mesures` : {nom de mesure → sous-chaîne du titre du test qui doit rougir}. Chaque mesure doit mordre.
    `genre` (D286 — chaque genre a SON arithmétique) : « substitution » = ancre 1→0 ET marqueur n→n+1 ; « insertion » = le remplacement CONTIENT l'ancre, qui doit
    donc SURVIVRE (1→1) tandis que le marqueur passe de n à n+1."""
    CIBLES.append({"libelle": libelle, "fichier": fichier, "avant": avant, "apres": apres, "mesures": mesures, "genre": genre})


A_DECOUVRIR = "?"

# ═══ LES CIBLES (rang 67, D365) — chaque garde neuve est neutralisée ; les titres se RELÈVENT par `R67_DECOUVERTE=1`, ils ne s'écrivent pas de mémoire ═══════════════════════════════════════════════════════════

FORME = "return isCivilMidnight(block.startMs) && isCivilMidnight(block.endMs);"
BORNES = "window.startMs >= block.startMs && window.startMs < block.endMs"
APPEL_POSE = "blockCloses(block, { startMs: booking.startsAt.getTime(), endMs: booking.endsAt.getTime() })"
APPEL_ACCEPT = "const block = candidates.find((row) => blockCloses({ startMs: row.blockedFrom.getTime(), endMs: row.blockedUntil.getTime() }, window));"
MOTEUR_APPEL = "blocks.some((block) => blockCloses(block, window))"
FILTRE_PRO = ".filter((block) => !isWholeDays(block.startsAt, block.endsAt) || block.startsAt <= start);"

# ── F — la forme d'une journée entière.
cible("F-1. ⛔ minuit lu en UTC, plus à Alger", TEMPS,
      "return (ms + OFFSET_MS) % DAY_MS === 0;", "return ms % DAY_MS === 0;", {"regle": "⛔ la journée de D+1 ne ferme PAS la soirée de D (20:00 → 02:", "int-regle": "⛔ M1 — bloquer la journée D+1 laisse la soirée de D disponib"})
cible("F-2. ⛔ le fuseau du SERVEUR décide de minuit", TEMPS,
      "return (ms + OFFSET_MS) % DAY_MS === 0;", "return new Date(ms).getHours() === 0 && new Date(ms).getMinutes() === 0;", {"regle": "⛔ la journée de D+1 ne ferme PAS la soirée de D (20:00 → 02:"})
cible("F-3. ⛔ seul le DÉBUT doit être à minuit", MOTEUR,
      FORME, "return isCivilMidnight(block.startMs);", {"regle": "un blocage À DES HEURES garde le recouvrement : le lendemain"})
cible("F-4. ⛔ seule la FIN doit être à minuit", MOTEUR,
      FORME, "return isCivilMidnight(block.endMs);", {"regle": "la forme exige DEUX minuits d'ALGER : minuit UTC, 00:00 → 23"})
cible("F-5. ⛔ un seul des deux bouts à minuit suffit", MOTEUR,
      FORME, "return isCivilMidnight(block.startMs) || isCivilMidnight(block.endMs);", {"regle": "un blocage À DES HEURES garde le recouvrement : le lendemain"})
cible("F-6. ⛔ toute heure pile passe pour minuit", TEMPS,
      "return (ms + OFFSET_MS) % DAY_MS === 0;", "return (ms + OFFSET_MS) % 3_600_000 === 0;", {"regle": "un blocage À DES HEURES garde le recouvrement : le lendemain"})

# ── R — la règle du début et la branche « à des heures ».
cible("R-1. ⛔ la journée entière reprend le recouvrement (la règle d'avant)", MOTEUR,
      "if (isWholeDayBlock(block)) return " + BORNES + ";", "if (isWholeDayBlock(block)) return intervalsOverlap(window, block);", {"regle": "⛔ la journée de D+1 ne ferme PAS la soirée de D (20:00 → 02:", "int-regle": "⛔ M1 — bloquer la journée D+1 laisse la soirée de D disponib"})
cible("R-2. ⛔ ce qui commence à 00:00 pile le jour bloqué n'est plus fermé", MOTEUR,
      BORNES, "window.startMs > block.startMs && window.startMs < block.endMs", {"regle": "un créneau qui commence à 00:00 ou à 00:30 : fermé par SA jo", "int-regle": "la même : la journée D ne se bloque pas ; et une réservation"})
cible("R-3. ⛔ la fin du blocage est incluse : ce qui commence à minuit le lendemain est fermé", MOTEUR,
      BORNES, "window.startMs >= block.startMs && window.startMs <= block.endMs", {"regle": "un créneau qui commence à 00:00 ou à 00:30 : fermé par SA jo"})
cible("R-4. ⛔ la fin du blocage est ignorée : tout ce qui commence après est fermé", MOTEUR,
      BORNES, "window.startMs >= block.startMs && true", {"regle": "⛔ la journée de D+1 ne ferme PAS la soirée de D (20:00 → 02:"})
cible("R-5. ⛔ un blocage à des heures perd le recouvrement", MOTEUR,
      "return intervalsOverlap(window, block);", "return " + BORNES + ";", {"regle": "un blocage À DES HEURES garde le recouvrement : le lendemain", "int-regle": "l'acceptation d'une soirée de D est refusée si UN blocage la"})
cible("R-6. ⛔ la journée entière juge la FIN de la plage au lieu de son début", MOTEUR,
      BORNES, "window.endMs > block.startMs && window.endMs <= block.endMs", {"regle": "⛔ la journée de D+1 ne ferme PAS la soirée de D (20:00 → 02:"})

# ── M — le moteur.
cible("M-1. ⛔ le moteur n'appelle plus le helper (recouvrement direct)", MOTEUR,
      MOTEUR_APPEL, "blocks.some((block) => intervalsOverlap(window, block))", {"regle": "⛔ la journée de D+1 ne ferme PAS la soirée de D (20:00 → 02:", "int-regle": "⛔ M1 — bloquer la journée D+1 laisse la soirée de D disponib"})

# ── P — la pose d'un blocage.
cible("P-1. ⛔ la pose refuse sur n'importe quel candidat recouvert (la règle d'avant)", POSE,
      "candidates.some((booking) => " + APPEL_POSE + ")", "candidates.length > 0", {"int-regle": "⛔ M3 — la soirée de D acceptée, bloquer la journée D+1 passe", "regle": "⛔ le moteur, la pose et l'acceptation APPELLENT `blockCloses"})
cible("P-2. ⛔ la pose ne juge qu'UN candidat", POSE,
      "candidates.some(", "candidates.slice(0, 1).some(", {"int-regle": "la pose d'une journée D+1 est refusée si UNE réservation y c"})
cible("P-3. ⛔ la pose ne refuse plus jamais", POSE,
      "if (candidates.some(", "if (false && candidates.some(", {"int-regle": "M3 bis — la soirée de D acceptée, bloquer la journée D reste"})
cible("P-4. ⛔ la pose juge la réservation comme si elle était le blocage (arguments inversés)", POSE,
      APPEL_POSE, "blockCloses({ startMs: booking.startsAt.getTime(), endMs: booking.endsAt.getTime() }, block)", {"int-regle": "⛔ M3 — la soirée de D acceptée, bloquer la journée D+1 passe"})

# ── A — l'acceptation d'une demande.
cible("A-1. ⛔ l'acceptation refuse sur le premier blocage recouvrant (la règle d'avant)", ACCEPT,
      APPEL_ACCEPT, "const block = candidates[0];", {"int-regle": "⛔ M2 — sous un blocage de la journée D+1, accepter une soiré", "regle": "⛔ le moteur, la pose et l'acceptation APPELLENT `blockCloses"})
cible("A-2. ⛔ l'acceptation ne juge qu'UN blocage", ACCEPT,
      "candidates.find(", "candidates.slice(0, 1).find(", {"int-regle": "l'acceptation d'une soirée de D est refusée si UN blocage la"})
cible("A-3. ⛔ l'acceptation juge le blocage comme si c'était la réservation (arguments inversés)", ACCEPT,
      "blockCloses({ startMs: row.blockedFrom.getTime(), endMs: row.blockedUntil.getTime() }, window)",
      "blockCloses(window, { startMs: row.blockedFrom.getTime(), endMs: row.blockedUntil.getTime() })", {"int-regle": "⛔ M2 — sous un blocage de la journée D+1, accepter une soiré"})
cible("A-4. ⛔ l'acceptation ne refuse plus aucun blocage", ACCEPT,
      'if (block) return { outcome: "BLOCKED_PERIOD" };', 'if (block && false) return { outcome: "BLOCKED_PERIOD" };', {"int-regle": "M2 bis — sous un blocage de la journée D, accepter une soiré"})

# ── Q — le panneau du jour du Pro.
cible("Q-1. ⛔ le panneau liste de nouveau la journée du lendemain", PURS,
      FILTRE_PRO, ".filter((block) => block !== undefined);", {"pur": "⛔ une soirée qui FINIT À 02:00 : la JOURNÉE suivante ne touc", "panneau": "⛔ minuit franchi : la JOURNÉE SUIVANTE n'est plus listée sur"})
cible("Q-2. ⛔ le panneau applique la règle des journées aux blocages à des heures", PURS,
      "!isWholeDays(block.startsAt, block.endsAt) || block.startsAt <= start", "(block.startsAt <= start)", {"pur": "une journée entière de la date, une plage horaire de la date", "panneau": "une plage HORAIRE du jour : « Bloquer cette date » ET « Débl"})
cible("Q-3. ⛔ le panneau n'admet que la journée qui COMMENCE le jour (une période qui le contient disparaît)", PURS,
      "block.startsAt <= start);", "block.startsAt === start);", {"pur": "une journée entière de la date, une plage horaire de la date"})

# ── X — le navigateur réel (`--e2e`) : la spec `e2e/specs/r67-regle-du-jour.e2e.ts`.
cible("X-1. ⛔ (navigateur) le moteur reprend le recouvrement", MOTEUR,
      MOTEUR_APPEL, "blocks.some((block) => intervalsOverlap(window, block))", {"e2e-r67": "⛔ E-1 — la soirée du 12 acceptée, le 13 se bloque", "e2e-r67#2": "⛔ E-2 — le 13 bloqué depuis le Calendrier"})
cible("X-2. ⛔ (navigateur) la pose refuse sur n'importe quel candidat recouvert", POSE,
      "candidates.some((booking) => " + APPEL_POSE + ")", "candidates.length > 0", {"e2e-r67": "⛔ E-1 — la soirée du 12 acceptée, le 13 se bloque"})
cible("X-3. ⛔ (navigateur) l'acceptation refuse sur le premier blocage recouvrant", ACCEPT,
      APPEL_ACCEPT, "const block = candidates[0];", {"e2e-r67": "⛔ E-2 — le 13 bloqué depuis le Calendrier"})
cible("X-4. ⛔ (navigateur) le panneau liste de nouveau la journée du lendemain", PURS,
      FILTRE_PRO, ".filter((block) => block !== undefined);", {"e2e-r67": "⛔ E-1 — la soirée du 12 acceptée, le 13 se bloque"})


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


# ── LE CONTRÔLE D'INVARIANCE DE R-1 (« aucune migration, aucun contrat neuf ») — pas une mutation : une COMPARAISON à l'état de départ du lot.
SHA_DEPART = "1c8b190aba7368063ce5c3cbac133ed4adbb5b7e"
# ⛔ D366 (rang 68, R-6) : le contrôle porte sur la plage CLOSE du rang 67, jamais sur l'arbre d'aujourd'hui — un lot ultérieur a le droit de modifier ce que le rang 67 s'interdisait. Les mutations, elles, se jouent contre le code courant.
SHA_FIN = "28dfc0eb39496be0a4d06c71b22f5a92b5e6786f"
PERIMETRE_INTERDIT = ("packages/api-client/", "packages/types/", "packages/ui/", "apps/client/", "apps/api/prisma/")


def _interdit(chemin: str) -> bool:
    c = chemin.replace("\\", "/")
    return c.startswith(PERIMETRE_INTERDIT) or "/migrations/" in c


def controle_r2() -> bool:
    """Compare la plage CLOSE du rang 67, `1c8b190..28dfc0e` (`git diff --name-only`) : aucun chemin du périmètre interdit. Calibration à deux bras, en mémoire. Le contrôle imprime ce qu'il a COMPARÉ (D290)."""
    positifs = ["packages/api-client/src/a.ts", "packages/types/src/a.ts", "packages/ui/src/a.tsx", "apps/client/src/a.ts", "apps/api/prisma/migrations/x/migration.sql", "apps/api/prisma/schema.prisma"]
    negatifs = ["apps/api/src/a.ts", "apps/api/test/int/a.int-spec.ts", "apps/pro/src/a.ts", "e2e/specs/a.ts", "packages/i18n/messages/fr.json"]
    cal_pos, cal_neg = all(_interdit(p) for p in positifs), not any(_interdit(n) for n in negatifs)
    if not (cal_pos and cal_neg):
        print(f"  contrôle R-1 ✗ calibration manquée (positifs {cal_pos}, négatifs {cal_neg})")
        return False
    r = subprocess.run(["git", "diff", "--name-only", SHA_DEPART, SHA_FIN], capture_output=True, text=True, encoding="utf-8", errors="replace")
    if r.returncode != 0:
        print(f"  contrôle R-1 ✗ `git` a échoué : {r.stderr.strip()[:200]}")
        return False
    fichiers = sorted({l.strip() for l in r.stdout.splitlines() if l.strip()})
    if not fichiers:
        print("  contrôle R-1 ✗ plage vide : 0 fichier examiné — un contrôle qui ne parcourt rien ne dit rien")
        return False
    interdits = [f for f in fichiers if _interdit(f)]
    print(f"  contrôle R-1 {'✓' if not interdits else '✗'} {len(fichiers)} fichier(s) du rang 67 (`{SHA_DEPART[:7]}..{SHA_FIN[:7]}`) examiné(s) · {len(interdits)} dans le périmètre interdit (attendu 0) · calibration 2 bras ✓")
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
    print("contrôle R-1 (aucune ligne de `packages/api-client`, de `packages/types`, de `packages/ui`, d'`apps/client`, d'`apps/api/prisma` — aucune migration — dans la plage `1c8b190..28dfc0e` du rang 67) :")
    if not controle_r2():
        print("✗ ABANDON : R-1 n'est pas tenu (le lot a touché un fichier interdit) — rien n'est mesuré.")
        return 2
    if FILTRE and not DECOUVERTE:
        print("✗ R67_FILTRE n'est admis qu'avec R67_DECOUVERTE=1 : une campagne filtrée n'est pas une campagne verte, aucun verdict n'est rendu.")
        return 2
    toutes = _jouees()
    sans_titre = [c["libelle"].split(".")[0] for c in toutes for t in c["mesures"].values() if t == A_DECOUVRIR]
    if sans_titre and not DECOUVERTE:
        print(f"✗ TITRE NON RELEVÉ pour {len(sans_titre)} mesure(s) ({', '.join(sorted(set(sans_titre)))}) : relever par R67_DECOUVERTE=1, puis écrire le titre — aucun verdict n'est rendu sur « ? ».")
        return 2
    actives = [c for c in toutes if (not FILTRE or any(c["libelle"].startswith(p) for p in FILTRE))
               and (not SEULEMENT or c["libelle"].split(".")[0] in SEULEMENT)]
    if SEULEMENT:
        print(f"⚠ REPRISE DÉCLARÉE : seules les cibles {', '.join(SEULEMENT)} sont jouées (R67_SEULEMENT) — jamais après une modification du harnais.")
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
