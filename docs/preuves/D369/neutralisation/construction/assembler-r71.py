#!/usr/bin/env python3
"""D369 — ASSEMBLE `neutralisation/neutralize-r71.py` : l'en-tête du lot, le PRÉLUDE et le CADRE de `neutralisation/neutralize-r70.py` (lecteur, calibration, boucle — copiés, jamais réécrits), les cibles du lot
(`r71-cibles.py`) et le contrôle de PÉRIMÈTRE du lot, BORNÉ dès sa naissance à une plage CLOSE (départ → le commit du code, passé en argument : forme de S-373). `neutralize-r70.py` est lu AU TEXTE DU DÉPART
(`git show 84bc3bc:…`).
Chaque substitution dans le texte copié COMPTE ses occurrences avant (attendu exact) ; un compte inattendu ARRÊTE tout avant l'écriture.
Usage, depuis la RACINE : python3 assembler-r71.py <r71-entete.py> <r71-cibles.py> <SHA du commit du code>   — PIÈCE (D291). Patron : `docs/preuves/D368/neutralisation/construction/assembler-r70.py`."""
import subprocess
import sys

for flux in (sys.stdout, sys.stderr):
    flux.reconfigure(encoding="utf-8", errors="replace")

CIBLE = "neutralisation/neutralize-r71.py"
DEPART = "84bc3bc8579cac119c4b4b6374eeefd85d3d5e9c"
MIGRATION_DU_LOT = "apps/api/prisma/migrations/20261205100000_staff_session_pin_secret_rotated/migration.sql"
entete = open(sys.argv[1], encoding="utf-8").read()
cibles = open(sys.argv[2], encoding="utf-8").read()
fin_lot = subprocess.run(["git", "rev-parse", sys.argv[3]], capture_output=True, text=True, check=True).stdout.strip()
subprocess.run(["git", "merge-base", "--is-ancestor", DEPART, fin_lot], check=True)
r70 = subprocess.run(["git", "show", f"{DEPART}:neutralisation/neutralize-r70.py"], capture_output=True, check=True).stdout.decode("utf-8").replace("\r\n", "\n")

debut_prelude = r70.index("\nimport hashlib\n") + 1
fin_prelude = r70.index("# ═══ LES CIBLES")
debut_cadre = r70.index("def _est_int(c: dict) -> bool:")
prelude = r70[debut_prelude:fin_prelude]
cadre = r70[debut_cadre:]


def substituer(texte: str, avant: str, apres: str, attendu: int, libelle: str) -> str:
    n = texte.count(avant)
    print(f"  {libelle} : {n} occurrence(s) (attendu {attendu})")
    if n != attendu:
        raise SystemExit(f"✗ ARRÊT : « {libelle} »")
    return texte.replace(avant, apres)


def tranche(texte: str, debut: str, fin: str, apres: str, libelle: str) -> str:
    i, j = texte.index(debut), texte.index(fin)
    print(f"  {libelle} : {j - i} caractères remplacés")
    if not 0 < j - i:
        raise SystemExit(f"✗ ARRÊT : « {libelle} »")
    return texte[:i] + apres + texte[j:]


print("prélude :")
prelude = substituer(prelude, 'SAUVEGARDE = ".neutralisation-r70"', 'SAUVEGARDE = ".neutralisation-r71"', 1, "dossier de sauvegarde")
prelude = substituer(prelude, 'JOURNAUX = os.path.join(".neutralisation-journaux", "r70")', 'JOURNAUX = os.path.join(".neutralisation-journaux", "r71")', 1, "dossier des journaux")
prelude = substituer(prelude, "R70_", "R71_", prelude.count("R70_"), "variables d'environnement")
prelude = tranche(
    prelude,
    "MESURES = {",
    "MESURES_INT: set[str] = set()",
    "MESURES = {\n"
    "    # ── unitaires de l'API : (A) l'ordre et les cookies (module pur), l'instruction du magasin ; (B) le module de rotation ; les gardes de SOURCE du personnel.\n"
    '    "logout-pur": _vitest("@zwadj/api", "src/auth/account-logout.spec.ts"),\n'
    '    "magasin": _vitest("@zwadj/api", "src/staff/staff-account-logout.spec.ts"),\n'
    '    "rotation": _vitest("@zwadj/api", "src/staff/staff-pin-rotation.spec.ts"),\n'
    '    "sources": _vitest("@zwadj/api", "src/staff/staff-source-guards.spec.ts"),\n'
    "    # ── intégration (`--int`, PostgreSQL réel) : (A) la déconnexion ; (B) la rotation, le schéma, la migration sur base non vide.\n"
    '    "int-logout": _vitest_int("test/int/staff-account-logout.int-spec.ts"),\n'
    '    "int-rotation": _vitest_int("test/int/staff-pin-rotation.int-spec.ts"),\n'
    '    "int-schema": _vitest_int("test/int/staff-schema.int-spec.ts"),\n'
    '    "int-migration": _vitest_int("test/int/migration-non-empty.int-spec.ts"),\n'
    "    # ── unitaires du Pro : (C) et (D) à l'écran ; la marque du portillon ; la carte des membres (V-1).\n"
    '    "verrou": _pro("src/staff/staff-lock-secrets.test.tsx"),\n'
    '    "unnoted": _pro("src/staff/staff-layer-unnoted.test.ts"),\n'
    '    "membres": _pro("src/staff/staff-members-section.test.tsx"),\n'
    "    # ── la spec e2e (`--e2e`) : le navigateur réel ; lue par le lecteur Playwright (D323, D347). Les cibles du navigateur mutent le code de l'APPLICATION, jamais la spec.\n"
    '    "e2e-r71": ["pnpm", "--filter", "@zwadj/e2e", "exec", "playwright", "test", "specs/r71-fin-de-session.e2e.ts", "--reporter=list"],\n'
    "}\n",
    "table des mesures",
)
prelude = substituer(prelude, "MESURES_INT: set[str] = set()", 'MESURES_INT = {"int-logout", "int-rotation", "int-schema", "int-migration"}', 1, "mesures d'intégration")
prelude = substituer(prelude, 'MESURES_E2E = {"e2e-r70"}', 'MESURES_E2E = {"e2e-r71"}', 1, "mesure du navigateur")
for attendu in ("def cible(", "A_DECOUVRIR = ", "CIBLES: list[dict] = []", "def _vitest_int(fichier: str)"):
    print(f"  prélude : « {attendu} » présent {prelude.count(attendu)} fois (attendu 1)")
    if prelude.count(attendu) != 1:
        raise SystemExit(f"✗ ARRÊT : « {attendu} »")

print("cadre :")
controle = f'''# ── LE CONTRÔLE DE PÉRIMÈTRE (consigne du rang 71, R-3 ; table d'ouverture, § D : « aucune ligne d'apps/client, de packages/ui, de packages/api-client ; UNE migration, celle du lot ») — pas une mutation : une
# COMPARAISON sur la plage CLOSE du lot (S-373).
SHA_DEPART = "{DEPART}"
SHA_FIN = "{fin_lot}"
PERIMETRE_INTERDIT = ("apps/client/", "packages/ui/", "packages/api-client/")
MIGRATION_DU_LOT = "{MIGRATION_DU_LOT}"


def _interdit(chemin: str) -> bool:
    c = chemin.replace("\\\\", "/")
    return c.startswith(PERIMETRE_INTERDIT) or ("/migrations/" in c and c != MIGRATION_DU_LOT)


def controle_r2() -> bool:
    """Compare la plage CLOSE du rang 71 (`git diff`) : aucun chemin du périmètre interdit, et la migration du lot PRÉSENTE (une, la sienne). Calibration à deux bras, en mémoire. Le contrôle imprime ce qu'il a
    COMPARÉ (D290)."""
    positifs = ["apps/client/src/a.ts", "packages/ui/src/a.tsx", "packages/api-client/src/a.ts", "apps/api/prisma/migrations/20261206000000_autre/migration.sql"]
    negatifs = ["apps/api/src/auth/a.ts", "apps/pro/src/staff/a.tsx", "packages/types/src/staff.ts", "packages/i18n/messages/fr.json", MIGRATION_DU_LOT, "e2e/specs/a.ts", "docs/preuves/D369/a.md", "neutralisation/a.py"]
    cal_pos, cal_neg = all(_interdit(p) for p in positifs), not any(_interdit(n) for n in negatifs)
    if not (cal_pos and cal_neg):
        print(f"  contrôle de périmètre ✗ calibration manquée (positifs {{cal_pos}}, négatifs {{cal_neg}})")
        return False
    r = subprocess.run(["git", "diff", "--name-only", SHA_DEPART, SHA_FIN], capture_output=True, text=True, encoding="utf-8", errors="replace")
    if r.returncode != 0:
        print(f"  contrôle de périmètre ✗ `git` a échoué : {{r.stderr.strip()[:200]}}")
        return False
    fichiers = sorted({{l.strip() for l in r.stdout.splitlines() if l.strip()}})
    if not fichiers:
        print("  contrôle de périmètre ✗ plage vide : 0 fichier examiné — un contrôle qui ne parcourt rien ne dit rien")
        return False
    interdits = [f for f in fichiers if _interdit(f)]
    migration_presente = MIGRATION_DU_LOT in fichiers
    ok = not interdits and migration_presente
    print(f"  contrôle de périmètre {{'✓' if ok else '✗'}} {{len(fichiers)}} fichier(s) du rang 71 (`{{SHA_DEPART[:7]}}..{{SHA_FIN[:7]}}`) examiné(s) · {{len(interdits)}} dans le périmètre interdit (attendu 0) · migration du lot présente : {{migration_presente}} (attendu True) · calibration 2 bras ✓")
    for f in interdits[:10]:
        print(f"      ✗ {{f}}")
    return ok


'''
cadre = tranche(cadre, "# ── LE CONTRÔLE D'INVARIANCE DE R-1", "def _ecrire_manifeste(actions: list) -> None:", controle, "contrôle de périmètre")
cadre = substituer(cadre, "R70_", "R71_", cadre.count("R70_"), "variables d'environnement (cadre)")
cadre = substituer(cadre, 'print("contrôle R-1 (aucune ligne d\'`apps/api`, d\'`apps/client`, de `packages/types`, `ui`, `api-client` ni de migration ; plage close du rang 70) :")',
                   'print("contrôle de périmètre (aucune ligne d\'`apps/client`, de `packages/ui`, `packages/api-client` ; UNE migration, celle du lot ; plage close du rang 71) :")', 1, "annonce du contrôle")
cadre = substituer(cadre, 'print("✗ ABANDON : R-1 n\'est pas tenu (le lot a touché un fichier interdit) — rien n\'est mesuré.")',
                   'print("✗ ABANDON : le périmètre n\'est pas tenu (un fichier interdit, ou la migration du lot absente) — rien n\'est mesuré.")', 1, "abandon du contrôle")
cadre = substituer(cadre, "non jouée(s) (sans --e2e)", "non jouée(s) (sans --int ni --e2e)", 2, "les non jouées (deux messages)")
cadre = substituer(cadre, "{0 if AVEC_INT else non_jouees}", "{0 if (AVEC_INT and AVEC_E2E) else non_jouees}", 1, "l'attendu des non jouées")

texte = entete.rstrip("\n") + "\n\n" + prelude + cibles.rstrip("\n") + "\n\n\n" + cadre
open(CIBLE, "wb").write(texte.replace("\r\n", "\n").replace("\n", "\r\n").encode("utf-8"))
relu = open(CIBLE, "rb").read()
CR, LF = bytes([13]), bytes([10])
print(f"écrit : {CIBLE} ({len(relu)} octets, {relu.count(CR + LF)} CRLF, {relu.count(LF) - relu.count(CR + LF)} LF nus)")
for ancien in ("r70", "R70"):
    print(f"  restes « {ancien} » : {relu.decode('utf-8').count(ancien)} (attendu : les seules mentions de la copie dans l'en-tête)")
