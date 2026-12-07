#!/usr/bin/env python3
"""Campagne de neutralisation — RANG 72 (D370) : e3-c (D-9), sur toute route qui exige ADMIN le rôle et le statut du compte sont RELUS EN BASE à chaque appel ; `apps/api/src/auth` seul.

Ce que le lot ajoute, et que chaque cible neutralise (une garde neuve dont on n'a pas montré qu'elle mord est une assurance sans mesure) :
  · le garde LIT le compte, une fois, sur une route qui exige ADMIN (G-1, G-7, S-2) et ne lit RIEN ailleurs (G-3) ni pour un jeton CLIENT/PRO (G-2) ;
  · le rôle LU, jamais celui du jeton, est ce que le handler voit (G-4, V-5) ; deux rôles dont ADMIN (V-4) ;
  · le statut : seul « ACTIVE » passe (V-1) ; le rôle lu doit figurer dans la liste (V-2) ; un compte absent est refusé (V-3) ;
  · le refus est UN seul, au corps du refus de rôle (G-6) ; une panne de la base REFUSE, elle n'admet jamais (G-5) ; aucune mémoire entre deux appels (G-7) ;
  · l'adaptateur : deux colonnes, une requête par clé primaire (A-1, A-3) ; les gardes de SOURCE : un fichier qui nomme ADMIN hors de la liste fermée (S-1), le module pur sans dépendance (S-4) ;
  · le navigateur réel (`--e2e`) : la spec `e2e/specs/r72-admin-retrograde.e2e.ts` (X-*).
Usage, depuis la RACINE du monorepo :
    python3 neutralisation/neutralize-r72.py                  # les cibles unitaires (aucune base, aucun navigateur) — les autres sont COMPTÉES « non jouées »
    python3 neutralisation/neutralize-r72.py --int            # + l'intégration (PostgreSQL réel, la base de test)
    python3 neutralisation/neutralize-r72.py --int --e2e      # + le navigateur réel (Playwright, la pile e2e sur 3100/3101/5273/5274)
    R72_DECOUVERTE=1 python3 neutralisation/neutralize-r72.py --int --e2e   # n'écrit AUCUN verdict : liste les tests qui rougissent, par cible
Codes de sortie : 0 = tout joué, tout a mordu ; 1 = au moins une garde MUETTE ; 2 = pré-vol rouge, ERREUR DE SCRIPT, vitest non attendu, calibration manquée, contrôle de périmètre manqué, ou arbre non conforme.

⛔ L'EMPREINTE DU HARNAIS EN TÊTE DE CHAQUE JOURNAL ; un harnais modifié en cours de campagne ⇒ la campagne rejouée EN ENTIER.
⛔ UNE MORSURE SE LIT, ELLE NE SE DÉDUIT PAS D'UN CODE DE SORTIE (D304, D305, D312, D316, D352) : au moins un test en échec, le titre attendu marqué en échec ET la PREMIÈRE ligne du bloc « FAIL … > titre » une
`AssertionError`. Un plantage, un délai, une collecte à zéro, une erreur de requête de Testing Library : jamais une morsure. Dans le navigateur, une assertion web-first expirée ou un `expect(` avec son attendu et son reçu.
⛔ VITEST 3.2.7 : toute autre version ⇒ refus de juger.
⛔ LA MUTATION SE PROUVE POSÉE (D286) : substitution = ancre 1 → 0 ET marqueur n → n + 1 ; insertion = ancre 1 → 1 ET marqueur n → n + 1. Un remplacement n'est jamais une sous-chaîne de son ancre (D325).
⛔ SURVIVRE À UN SIGNAL : sauvegarde sur DISQUE avant toute mutation, restaurée au démarrage suivant.
⛔ LES TITRES ATTENDUS SE RELÈVENT (`R72_DECOUVERTE=1`), ils ne s'écrivent pas de mémoire.
⛔ LE CONTRÔLE DE PÉRIMÈTRE n'est pas une mutation : une COMPARAISON — sur la plage CLOSE du lot (`d65569f` → le dernier commit de code, forme de S-373 : jamais l'arbre d'aujourd'hui), aucune ligne d'`apps/client`, d'`apps/pro`,
de `packages/`, de `apps/api/prisma` ni de migration, et dans `apps/api/src` AUCUN fichier hors de `auth/` (R-4 : « les contrôleurs seulement si R-2 l'exige » — aucun n'est touché).
⛔ CE QUE CETTE CAMPAGNE NE MESURE PAS (écrit, pas tu) : (1) l'amorçage de l'injection du lecteur (le fournisseur et son export : une erreur d'injection est un plantage à l'amorçage, jamais une assertion — mesurée par
la première exécution du lot, versée dans `docs/preuves/D370/`) ; (2) le coût d'une lecture de plus par appel ADMIN (MD-16) ; (3) la fenêtre de MD-5 (rétrogradé pendant une action), écrite comme limite.

POURQUOI IL EXISTE : CLAUDE.md, « une garde qui ne mord pas n'est pas une garde ». Lecteur, calibration et boucle : COPIÉS de `neutralize-r69.py` par `docs/preuves/D370/neutralisation/construction/assembler-r72.py` ; changent le jeu de cibles,
la table des mesures et le contrôle de périmètre.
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

SAUVEGARDE = ".neutralisation-r72"
MANIFESTE = os.path.join(SAUVEGARDE, "manifeste.json")
JOURNAUX = os.path.join(".neutralisation-journaux", "r72")  # ignoré par git ; ce qu'une décision cite se COPIE (D291), MASQUÉ
ANSI = re.compile(r"\x1b\[[0-9;]*m")
VITEST_ATTENDU = "v3.2.7"
DECOUVERTE = os.environ.get("R72_DECOUVERTE") == "1"
# `R72_FILTRE="N-,F-"` ne joue que les cibles dont l'identifiant commence par l'un de ces préfixes — POUR LA DÉCOUVERTE SEULEMENT : une campagne filtrée n'est pas une campagne verte.
FILTRE = [p for p in os.environ.get("R72_FILTRE", "").split(",") if p]
# `R72_SEULEMENT="N-3,N-4"` rejoue certaines cibles (reprise après un arrêt externe) : DÉCLARÉE, jamais après une modification du harnais (alors : EN ENTIER).
SEULEMENT = [p for p in os.environ.get("R72_SEULEMENT", "").split(",") if p]


def _vitest(paquet: str, fichier: str) -> list[str]:
    return ["pnpm", "--filter", paquet, "exec", "vitest", "run", fichier]


def _vitest_int(fichier: str) -> list[str]:
    # ⚠ `pnpm exec vitest run -c vitest.config.int.ts` échoue sur TOUT fichier d'intégration (« Nest can't resolve dependencies of the JwtAuthGuard »), mesuré à D349 ; la porte passe par le script du paquet.
    return ["pnpm", "--filter", "@zwadj/api", "run", "test:int", fichier]


MESURES = {
    # ── unitaires : le garde (la lecture, le rôle lu, le refus), le module pur (le verdict), les gardes de SOURCE.
    "garde": _vitest("@zwadj/api", "src/auth/roles.guard.spec.ts"),
    "verdict": _vitest("@zwadj/api", "src/auth/admin-access.spec.ts"),
    "source": _vitest("@zwadj/api", "src/auth/admin-routes-source-guard.spec.ts"),
    # ── l'intégration (`--int`) : PostgreSQL réel, la vraie application, les huit routes dérivées du routeur.
    "int": _vitest_int("test/int/admin-live-role.int-spec.ts"),
    # ── la spec e2e (`--e2e`) : le navigateur réel ; lue par le lecteur Playwright (D323, D347). Les cibles du navigateur mutent le code de l'APPLICATION, jamais la spec.
    "e2e-r72": ["pnpm", "--filter", "@zwadj/e2e", "exec", "playwright", "test", "specs/r72-admin-retrograde.e2e.ts", "--reporter=list"],
}
MESURES_INT = {"int"}
MESURES_E2E = {"e2e-r72"}
MODE = {nom: ("e2e" if nom in MESURES_E2E else "vitest") for nom in MESURES}
AVEC_INT = "--int" in sys.argv
AVEC_E2E = "--e2e" in sys.argv

GARDE = "apps/api/src/auth/roles.guard.ts"
VERDICT = "apps/api/src/auth/admin-access.ts"
ADAPTATEUR = "apps/api/src/auth/admin-account.prisma.ts"
CONTROLEUR_AUTH = "apps/api/src/auth/auth.controller.ts"

CIBLES: list[dict] = []


def cible(libelle: str, fichier: str, avant: str, apres: str, mesures: dict[str, str], genre: str = "substitution") -> None:
    """`mesures` : {nom de mesure → sous-chaîne du titre du test qui doit rougir}. Chaque mesure doit mordre.
    `genre` (D286 — chaque genre a SON arithmétique) : « substitution » = ancre 1→0 ET marqueur n→n+1 ; « insertion » = le remplacement CONTIENT l'ancre, qui doit
    donc SURVIVRE (1→1) tandis que le marqueur passe de n à n+1."""
    CIBLES.append({"libelle": libelle, "fichier": fichier, "avant": avant, "apres": apres, "mesures": mesures, "genre": genre})


A_DECOUVRIR = "?"
# Les titres RELEVÉS (R72_DECOUVERTE=1) : un littéral du harnais, jamais un fichier à côté.
TITRES_RELEVES: dict[str, str] = {
    "G-1:garde": "un ADMIN actif : passe, avec UNE seule lecture",
    "G-1:int": "MD-1 rétrogradé CLIENT : contrôle",
    "G-2:garde": "rôle du JETON insuffisant sur une route ADMIN",
    "G-2:int": "un appel ADMIN actif lit EXACTEMENT une fois",
    "G-3:garde": "route @Roles('PRO') : un PRO passe SANS lecture",
    "G-3:int": "un appel ADMIN actif lit EXACTEMENT une fois",
    "G-4:garde": "deux rôles dont ADMIN (MD-8, MD-14)",
    "G-4:int": "le handler voit ADMIN ; rétrogradé PRO",
    "G-5:garde": "la base en panne (MD-6)",
    "G-5:int": "le lecteur lève",
    "G-5:source": "le garde ne CAPTURE aucune erreur",
    "G-6:garde": "rétrogradé CLIENT (MD-1) : 403 FORBIDDEN",
    "G-7:garde": "aucune mémoire entre deux appels (MD-12)",
    "G-7:int": "MD-12 : aucune mémoire",
    "V-1:verdict": "on énumère le permis, pas l'interdit",
    "V-1:garde": "anonymisé (MD-3) : 403 FORBIDDEN",
    "V-1:int": "MD-3 anonymisé : contrôle",
    "V-2:verdict": "un rôle lu hors de l'énumération",
    "V-2:garde": "rétrogradé PRO (MD-1) : 403 FORBIDDEN",
    "V-2:int": "MD-1 rétrogradé PRO : contrôle",
    "V-3:garde": "compte absent (MD-4) : 403 FORBIDDEN",
    "V-3:int": "MD-4 / MD-13 ligne supprimée",
    "V-4:verdict": "une liste qui CONTIENT ADMIN l'exige",
    "V-5:verdict": "deux rôles (MD-8) : un ADMIN rétrogradé PRO est admis COMME PRO",
    "V-5:garde": "un PRO sur une route ADMIN-ou-PRO",
    "V-5:int": "le handler voit ADMIN ; rétrogradé PRO",
    "A-1:int": "un ADMIN ACTIF passe sur CHAQUE route ADMIN",
    "A-1:source": "la lecture du compte est UNE requête par clé primaire",
    "A-3:source": "la lecture du compte est UNE requête par clé primaire",
    "S-1:source": "SEULS les fichiers de la liste fermée nomment ADMIN",
    "S-2:garde": "un ADMIN actif : passe, avec UNE seule lecture",
    "S-2:source": "le garde appelle `.read(` EXACTEMENT une fois",
    "S-4:source": "le module pur ne dépend de rien",
    "X-1:a": "E-1 (lecture)",
    "X-1:b": "E-2 (écriture)",
    "X-2:b": "E-2 (écriture)"
}


def T(cle: str) -> str:
    """Le titre relevé d'une mesure pour une cible (R72_DECOUVERTE=1) : `?` tant qu'il n'est pas relevé."""
    return TITRES_RELEVES.get(cle, A_DECOUVRIR)


# ═══ LES CIBLES (rang 72, D370) — chaque garde neuve est neutralisée ; les titres se RELÈVENT par `R72_DECOUVERTE=1`, ils ne s'écrivent pas de mémoire ═══════════════

LIRE = "await this.accounts.read(user.userId)"
PORTE_JETON = "if (!requiredRoles.includes(user.role)) throw this.forbidden();"
PORTE_ADMIN = "if (!requiresAdmin(requiredRoles)) return true;"
ROLE_LU = "user.role = verdict.role;"
CORPS_DU_REFUS = 'message: "auth.errors.forbidden"'
# ⚠ D374 (rang 76) — ANCRE REPORTÉE : l'appel porte maintenant l'état de la MFA (troisième argument) ; la faute mutée (G-5) est inchangée.
VERDICT_LECTURE = "const verdict = adminAccessVerdict(requiredRoles, await this.accounts.read(user.userId), { enforced: this.mfaEnforced, claim: user.mfa });"

# ── G — le garde.
cible("G-1. ⛔ la lecture du compte est supprimée : le jeton est cru de nouveau (le défaut d'origine, D-9)", GARDE,
      PORTE_ADMIN, "if (requiredRoles.length > 0) return true;", {"garde": T("G-1:garde"), "int": T("G-1:int")})
cible("G-2. ⛔ le rôle du JETON n'est plus la première porte : un CLIENT qui martèle une route ADMIN coûte une lecture", GARDE,
      PORTE_JETON, "if (user.role === undefined) throw this.forbidden();", {"garde": T("G-2:garde"), "int": T("G-2:int")})
cible("G-3. ⛔ la lecture a lieu sur TOUTE route à @Roles, pas seulement sur celles qui exigent ADMIN", GARDE,
      PORTE_ADMIN, "if (requiredRoles.length === 0) return true;", {"garde": T("G-3:garde"), "int": T("G-3:int")})
cible("G-4. ⛔ le rôle LU n'est plus posé sur la requête : le handler voit celui du jeton", GARDE,
      ROLE_LU, "user.role = user.role;", {"garde": T("G-4:garde"), "int": T("G-4:int")})
cible("G-5. ⛔ une panne de la base est AVALÉE et se lit « ADMIN actif » : la requête passe sur une panne (MD-6)", GARDE,
      VERDICT_LECTURE,
      "const verdict = adminAccessVerdict(requiredRoles, await this.accounts.read(user.userId).catch(() => ({ role: \"ADMIN\", status: \"ACTIVE\" })), { enforced: this.mfaEnforced, claim: user.mfa });",
      {"garde": T("G-5:garde"), "int": T("G-5:int"), "source": T("G-5:source")})
cible("G-6. ⛔ le refus du compte n'a plus le corps du refus de rôle (une clé i18n différente)", GARDE,
      CORPS_DU_REFUS, 'message: "auth.errors.forbidden.admin"', {"garde": T("G-6:garde")})
cible("G-7. ⛔ le compte est MÉMORISÉ entre deux appels : la fenêtre de quinze minutes se rouvre (MD-12)", GARDE,
      LIRE,
      "await ((((globalThis as Record<string, unknown>).__d370 ??= {}) as Record<string, Promise<AdminAccountRow | null>>)[user.userId] ??= this.accounts.read(user.userId))",
      {"garde": T("G-7:garde"), "int": T("G-7:int")})

# ── V — le verdict pur.
cible("V-1. ⛔ seul « SUSPENDED » est refusé : un compte ANONYMIZED, ou un statut inconnu, passe (on n'énumère plus le permis)", VERDICT,
      'if (fresh.status !== "ACTIVE") return { ok: false };', 'if (fresh.status === "SUSPENDED") return { ok: false };', {"verdict": T("V-1:verdict"), "garde": T("V-1:garde"), "int": T("V-1:int")})
cible("V-2. ⛔ le rôle LU n'est plus jugé contre la liste de la route : un ADMIN rétrogradé passe", VERDICT,
      "if (!isRoleOf(requiredRoles, fresh.role)) return { ok: false };", 'if (fresh.role === "") return { ok: false };', {"verdict": T("V-2:verdict"), "garde": T("V-2:garde"), "int": T("V-2:int")})
cible("V-3. ⛔ un compte ABSENT n'est plus refusé proprement : le verdict plante (une erreur 500, pas un 403)", VERDICT,
      "if (fresh === null) return { ok: false };", "if (fresh === undefined) return { ok: false };", {"garde": T("V-3:garde"), "int": T("V-3:int")})
cible("V-4. ⛔ « exige ADMIN » ne regarde que le PREMIER rôle de la liste (deux rôles dont ADMIN, MD-8)", VERDICT,
      'return requiredRoles.includes("ADMIN");', 'return requiredRoles[0] === "ADMIN";', {"verdict": T("V-4:verdict")})
cible("V-5. ⛔ le verdict rend le premier rôle de la LISTE au lieu du rôle LU (un PRO passe « comme ADMIN »)", VERDICT,
      "return { ok: true, role: fresh.role };", "return { ok: true, role: requiredRoles[0] as UserRole };", {"verdict": T("V-5:verdict"), "garde": T("V-5:garde"), "int": T("V-5:int")})

# ── A — l'adaptateur.
cible("A-1. ⛔ la lecture ne rend plus le statut : tout compte se lit « non actif » (aucun ADMIN n'entre)", ADAPTATEUR,
      # ⚠ D374 — ANCRE REPORTÉE sur la jointure écrite à la main ; la mesure « source » est RETIRÉE : la garde de source lit la forme de la jointure, plus les colonnes (le statut perdu se mesure par l'intégration).
      "u.role::text AS role, u.status::text AS status", "u.role::text AS role, NULL::text AS status", {"int": T("A-1:int")})
cible("A-3. ⛔ la lecture n'est plus par clé primaire (`findFirst` au lieu de `findUnique`)", ADAPTATEUR,
      # ⚠ D374 — ANCRE REPORTÉE : la clé primaire est maintenant `WHERE u.id = …::uuid` dans la requête SQL ; la faute mutée (une lecture qui n'est plus par clé primaire) est inchangée.
      "WHERE u.id = ${userId}::uuid`", "WHERE u.id::text = ${userId}`", {"source": T("A-3:source")})

# ── S — les gardes de SOURCE.
cible("S-1. ⛔ un contrôleur qui n'est pas dans la liste fermée nomme ADMIN comme valeur (une route « marquée autrement »)", CONTROLEUR_AUTH,
      '@Controller("auth")', 'export const D370_MUETTE = "ADMIN";\n@Controller("auth")', {"source": T("S-1:source")}, "insertion")
cible("S-2. ⛔ le garde lit le compte DEUX fois par appel", GARDE,
      LIRE, "(void this.accounts.read(user.userId), await this.accounts.read(user.userId))", {"garde": T("S-2:garde"), "source": T("S-2:source")}, "insertion")
cible("S-4. ⛔ le module pur importe une dépendance (de la base)", VERDICT,
      'import type { UserRole } from "@zwadj/types";', 'import type { UserRole } from "@zwadj/types";\nimport type { Prisma } from "@prisma/client";', {"source": T("S-4:source")}, "insertion")

# ── X — le navigateur réel (`--e2e`) : la spec `e2e/specs/r72-admin-retrograde.e2e.ts`.
cible("X-1. ⛔ (navigateur) la lecture est supprimée : l'admin rétrogradé garde ses droits au geste suivant", GARDE,
      PORTE_ADMIN, "if (requiredRoles.length > 0) return true;", {"e2e-r72": T("X-1:a"), "e2e-r72#2": T("X-1:b")})
cible("X-2. ⛔ (navigateur) un compte SUSPENDU n'est plus refusé : « Publier » réussit", VERDICT,
      'if (fresh.status !== "ACTIVE") return { ok: false };', 'if (fresh.status === "ANONYMIZED") return { ok: false };', {"e2e-r72": T("X-2:b")})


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


# ── LE CONTRÔLE DE PÉRIMÈTRE (consigne du rang 72, R-4 : « apps/api (auth, et les contrôleurs seulement si R-2 l'exige) … AUCUN contrat neuf, aucune migration, rien dans packages/types ni api-client ») — pas une mutation : une COMPARAISON sur la plage CLOSE.
SHA_DEPART = "d65569f50df22af35f93a6e3c2cf865a8088f991"
SHA_FIN = "8bed76d"
PERIMETRE_INTERDIT = ("apps/client/", "apps/pro/", "packages/", "apps/api/prisma/")


def _interdit(chemin: str) -> bool:
    c = chemin.replace("\\", "/")
    return c.startswith(PERIMETRE_INTERDIT) or "/migrations/" in c or (c.startswith("apps/api/src/") and not c.startswith("apps/api/src/auth/"))


def controle_r2() -> bool:
    """Compare la plage CLOSE du rang 72 (`git diff`) : aucun chemin du périmètre interdit. Calibration à deux bras, en mémoire. Le contrôle imprime ce qu'il a COMPARÉ (D290)."""
    positifs = ["apps/api/src/venues/venues-admin.controller.ts", "apps/api/src/app.module.ts", "apps/client/src/a.ts", "apps/pro/src/admin/a.tsx", "packages/types/src/a.ts", "packages/api-client/src/a.ts", "packages/i18n/messages/fr.json", "apps/api/prisma/migrations/x/migration.sql", "apps/api/prisma/schema.prisma"]
    negatifs = ["apps/api/src/auth/roles.guard.ts", "apps/api/src/auth/admin-access.ts", "apps/api/test/int/a.int-spec.ts", "e2e/specs/a.ts", "docs/preuves/D370/a.md", "neutralisation/a.py"]
    cal_pos, cal_neg = all(_interdit(p) for p in positifs), not any(_interdit(n) for n in negatifs)
    if not (cal_pos and cal_neg):
        print(f"  contrôle de périmètre ✗ calibration manquée (positifs {cal_pos}, négatifs {cal_neg})")
        return False
    r = subprocess.run(["git", "diff", "--name-only", SHA_DEPART, SHA_FIN], capture_output=True, text=True, encoding="utf-8", errors="replace")
    if r.returncode != 0:
        print(f"  contrôle de périmètre ✗ `git` a échoué : {r.stderr.strip()[:200]}")
        return False
    fichiers = sorted({l.strip() for l in r.stdout.splitlines() if l.strip()})
    if not fichiers:
        print("  contrôle de périmètre ✗ plage vide : 0 fichier examiné — un contrôle qui ne parcourt rien ne dit rien")
        return False
    interdits = [f for f in fichiers if _interdit(f)]
    ok = not interdits
    print(f"  contrôle de périmètre {'✓' if ok else '✗'} {len(fichiers)} fichier(s) du rang 72 (`{SHA_DEPART[:7]}..{SHA_FIN[:7]}`) examiné(s) · {len(interdits)} dans le périmètre interdit (attendu 0) · calibration 2 bras ✓")
    for f in interdits[:10]:
        print(f"      ✗ {f}")
    return ok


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
    print("contrôle de périmètre (apps/api/src/auth seul ; aucune ligne d'`apps/client`, `apps/pro`, `packages/`, `apps/api/prisma` ni de migration ; plage close du rang 72) :")
    if not controle_r2():
        print("✗ ABANDON : le périmètre n'est pas tenu (le lot a touché un fichier interdit) — rien n'est mesuré.")
        return 2
    if FILTRE and not DECOUVERTE:
        print("✗ R72_FILTRE n'est admis qu'avec R72_DECOUVERTE=1 : une campagne filtrée n'est pas une campagne verte, aucun verdict n'est rendu.")
        return 2
    toutes = _jouees()
    sans_titre = [c["libelle"].split(".")[0] for c in toutes for t in c["mesures"].values() if t == A_DECOUVRIR]
    if sans_titre and not DECOUVERTE:
        print(f"✗ TITRE NON RELEVÉ pour {len(sans_titre)} mesure(s) ({', '.join(sorted(set(sans_titre)))}) : relever par R72_DECOUVERTE=1, puis écrire le titre — aucun verdict n'est rendu sur « ? ».")
        return 2
    actives = [c for c in toutes if (not FILTRE or any(c["libelle"].startswith(p) for p in FILTRE))
               and (not SEULEMENT or c["libelle"].split(".")[0] in SEULEMENT)]
    if SEULEMENT:
        print(f"⚠ REPRISE DÉCLARÉE : seules les cibles {', '.join(SEULEMENT)} sont jouées (R72_SEULEMENT) — jamais après une modification du harnais.")
    depart = empreintes()
    os.makedirs(JOURNAUX, exist_ok=True)
    mesures_utilisees = sorted({_mesure_de(m) for c in actives for m in c["mesures"]})
    non_jouees = sum(1 for c in CIBLES if (_est_int(c) and not AVEC_INT) or (_est_e2e(c) and not AVEC_E2E))
    print(f"cibles : {len(CIBLES)} déclarées · {len(actives)} jouées · {non_jouees} non jouée(s) (sans --e2e) · {len(mesures_utilisees)} mesure(s) distincte(s) · {len({c['fichier'] for c in actives})} fichier(s) muté(s)")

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
        print(f"\n{mordu} garde(s) mordue(s) sur {len(actives)} cible(s) jouée(s) · toutes lues en AssertionError (S-192 refusée) · {len(muettes)} muette(s) · {len(erreurs)} non mesurée(s) · {non_jouees} non jouée(s) (sans --e2e) "
              f"(attendu : {len(actives)} sur {len(actives)}, 0, 0, {0 if AVEC_INT else non_jouees})")
    if conforme:
        print("arbre rendu à son état de départ : vérifié.")
    if erreurs or not conforme:
        return 2
    return 1 if muettes else 0


if __name__ == "__main__":
    sys.exit(main())
