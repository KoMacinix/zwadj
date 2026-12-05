#!/usr/bin/env python3
"""D368 — ASSEMBLE `neutralisation/neutralize-r70.py` : l'en-tête du lot, le PRÉLUDE et le CADRE de `neutralisation/neutralize-r69.py` (lecteur, calibration, boucle — copiés, jamais réécrits), les cibles du lot
(`r70-cibles.py`) et le contrôle d'invariance R-1 du lot, BORNÉ dès sa naissance à une plage CLOSE (départ → le commit du code, passé en argument : forme de S-373). ⚠ `neutralize-r69.py` est lu AU TEXTE DU DÉPART
(`git show a95519c:…`) : ses ancres sont reportées par ce lot, son cadre ne change pas.
Chaque substitution dans le texte copié COMPTE ses occurrences avant (attendu exact) ; un compte inattendu ARRÊTE tout avant l'écriture.
Usage, depuis la RACINE : python3 assembler-r70.py <r70-entete.py> <r70-cibles.py> <SHA du commit du code>   — PIÈCE (D291). Patron : `docs/preuves/D367/neutralisation/construction/assembler-r69.py`."""
import subprocess
import sys

for flux in (sys.stdout, sys.stderr):
    flux.reconfigure(encoding="utf-8", errors="replace")

CIBLE = "neutralisation/neutralize-r70.py"
DEPART = "a95519c38164654cfe69f8c39410650d4bea6af0"
entete = open(sys.argv[1], encoding="utf-8").read()
cibles = open(sys.argv[2], encoding="utf-8").read()
fin_lot = subprocess.run(["git", "rev-parse", sys.argv[3]], capture_output=True, text=True, check=True).stdout.strip()
subprocess.run(["git", "merge-base", "--is-ancestor", DEPART, fin_lot], check=True)
r69 = subprocess.run(["git", "show", f"{DEPART}:neutralisation/neutralize-r69.py"], capture_output=True, check=True).stdout.decode("utf-8").replace("\r\n", "\n")

debut_prelude = r69.index("\nimport hashlib\n") + 1
fin_prelude = r69.index("# ═══ LES CIBLES")
debut_cadre = r69.index("def _est_int(c: dict) -> bool:")
prelude = r69[debut_prelude:fin_prelude]
cadre = r69[debut_cadre:]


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
prelude = substituer(prelude, 'SAUVEGARDE = ".neutralisation-r69"', 'SAUVEGARDE = ".neutralisation-r70"', 1, "dossier de sauvegarde")
prelude = substituer(prelude, 'JOURNAUX = os.path.join(".neutralisation-journaux", "r69")', 'JOURNAUX = os.path.join(".neutralisation-journaux", "r70")', 1, "dossier des journaux")
prelude = substituer(prelude, "R69_", "R70_", prelude.count("R69_"), "variables d'environnement")
prelude = tranche(
    prelude,
    "MESURES = {",
    "MESURES_INT: set[str] = set()",
    "MESURES = {\n"
    "    # ── unitaires : la section des membres, sa logique pure, ses gardes de source, les gardes générales du personnel, la table d'accès.\n"
    '    "membres": _pro("src/staff/staff-members-section.test.tsx"),\n'
    '    "pur": _pro("src/staff/staff-members.test.ts"),\n'
    '    "source": _pro("src/staff/staff-members-source-guard.test.ts"),\n'
    '    "gardes": _pro("src/staff/staff-source-guard.test.ts"),\n'
    '    "acces": _pro("src/staff/staff-access-source-guard.test.ts"),\n'
    "    # ── la spec e2e (`--e2e`) : le navigateur réel ; lue par le lecteur Playwright (D323, D347). Les cibles du navigateur mutent le code de l'APPLICATION, jamais la spec.\n"
    '    "e2e-r70": ["pnpm", "--filter", "@zwadj/e2e", "exec", "playwright", "test", "specs/r70-gestion-membres.e2e.ts", "--reporter=list"],\n'
    "}\n",
    "table des mesures",
)
prelude = substituer(prelude, 'MESURES_E2E = {"e2e-r69"}', 'MESURES_E2E = {"e2e-r70"}', 1, "mesure du navigateur")

prelude = substituer(prelude, 'DEMANDES = "apps/pro/src/venues/booking-requests-section.tsx"\n\n', "", 1, "constante du rang 69")
for attendu in ("def cible(", "A_DECOUVRIR = ", "CIBLES: list[dict] = []"):
    print(f"  prélude : « {attendu} » présent {prelude.count(attendu)} fois (attendu 1)")
    if prelude.count(attendu) != 1:
        raise SystemExit(f"✗ ARRÊT : « {attendu} »")

print("cadre :")
controle = f'''# ── LE CONTRÔLE D'INVARIANCE DE R-1 (consigne du rang 70 : « AUCUNE ligne d'apps/api ni de packages/types, api-client, ui ; aucune migration ») — pas une mutation : une COMPARAISON sur la plage CLOSE du lot (S-373).
SHA_DEPART = "{DEPART}"
SHA_FIN = "{fin_lot}"
PERIMETRE_INTERDIT = ("apps/api/", "apps/client/", "packages/types/", "packages/ui/", "packages/api-client/")


def _interdit(chemin: str) -> bool:
    c = chemin.replace("\\\\", "/")
    return c.startswith(PERIMETRE_INTERDIT) or "/migrations/" in c


def controle_r2() -> bool:
    """Compare la plage CLOSE du rang 70 (`git diff`) : aucun chemin du périmètre interdit. Calibration à deux bras, en mémoire. Le contrôle imprime ce qu'il a COMPARÉ (D290)."""
    positifs = ["apps/api/src/a.ts", "apps/client/src/a.ts", "packages/types/src/a.ts", "packages/ui/src/a.tsx", "packages/api-client/src/a.ts", "apps/api/prisma/migrations/x/migration.sql"]
    negatifs = ["apps/pro/src/staff/a.tsx", "packages/i18n/messages/fr.json", "e2e/specs/a.ts", "docs/preuves/D368/a.md", "neutralisation/a.py"]
    cal_pos, cal_neg = all(_interdit(p) for p in positifs), not any(_interdit(n) for n in negatifs)
    if not (cal_pos and cal_neg):
        print(f"  contrôle R-1 ✗ calibration manquée (positifs {{cal_pos}}, négatifs {{cal_neg}})")
        return False
    r = subprocess.run(["git", "diff", "--name-only", SHA_DEPART, SHA_FIN], capture_output=True, text=True, encoding="utf-8", errors="replace")
    if r.returncode != 0:
        print(f"  contrôle R-1 ✗ `git` a échoué : {{r.stderr.strip()[:200]}}")
        return False
    fichiers = sorted({{l.strip() for l in r.stdout.splitlines() if l.strip()}})
    if not fichiers:
        print("  contrôle R-1 ✗ plage vide : 0 fichier examiné — un contrôle qui ne parcourt rien ne dit rien")
        return False
    interdits = [f for f in fichiers if _interdit(f)]
    ok = not interdits
    print(f"  contrôle R-1 {{'✓' if ok else '✗'}} {{len(fichiers)}} fichier(s) du rang 70 (`{{SHA_DEPART[:7]}}..{{SHA_FIN[:7]}}`) examiné(s) · {{len(interdits)}} dans le périmètre interdit (attendu 0) · calibration 2 bras ✓")
    for f in interdits[:10]:
        print(f"      ✗ {{f}}")
    return ok


'''
cadre = tranche(cadre, "# ── LE CONTRÔLE D'INVARIANCE DE R-1", "def _ecrire_manifeste(actions: list) -> None:", controle, "contrôle R-1")
cadre = substituer(cadre, "R69_", "R70_", cadre.count("R69_"), "variables d'environnement (cadre)")
cadre = substituer(cadre, 'print("contrôle R-1 (aucune ligne d\'`apps/api`, d\'`apps/client`, de `packages/` ni de migration ; plage close du rang 69) :")',
                   'print("contrôle R-1 (aucune ligne d\'`apps/api`, d\'`apps/client`, de `packages/types`, `ui`, `api-client` ni de migration ; plage close du rang 70) :")', 1, "annonce du contrôle")

texte = entete.rstrip("\n") + "\n\n" + prelude + cibles.rstrip("\n") + "\n\n\n" + cadre
open(CIBLE, "wb").write(texte.replace("\r\n", "\n").replace("\n", "\r\n").encode("utf-8"))
relu = open(CIBLE, "rb").read()
CR, LF = bytes([13]), bytes([10])
print(f"écrit : {CIBLE} ({len(relu)} octets, {relu.count(CR + LF)} CRLF, {relu.count(LF) - relu.count(CR + LF)} LF nus)")
for ancien in ("r69", "R69"):
    print(f"  restes « {ancien} » : {relu.decode('utf-8').count(ancien)} (attendu : les seules mentions de la copie dans l'en-tête)")
