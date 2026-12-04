#!/usr/bin/env python3
"""D367 — ASSEMBLE `neutralisation/neutralize-r69.py` : l'en-tête du lot, le PRÉLUDE et le CADRE de `neutralisation/neutralize-r68.py` (lecteur, calibration, boucle — copiés, jamais réécrits), les cibles du lot
(`r69-cibles.py`) et le contrôle d'invariance R-1 du lot, BORNÉ dès sa naissance à une plage CLOSE (départ → le commit du code, passé en argument : forme de S-373, pour qu'un lot ultérieur ne l'arrête pas).
Chaque substitution dans le texte copié COMPTE ses occurrences avant (attendu exact) ; un compte inattendu ARRÊTE tout avant l'écriture.
Usage, depuis la RACINE : python3 assembler-r69.py <r69-entete.py> <r69-cibles.py> <SHA du commit du code>   — PIÈCE (D291). Patron : `docs/preuves/D366/neutralisation/construction/assembler-r68.py`."""
import subprocess
import sys

for flux in (sys.stdout, sys.stderr):
    flux.reconfigure(encoding="utf-8", errors="replace")

SOURCE = "neutralisation/neutralize-r68.py"
CIBLE = "neutralisation/neutralize-r69.py"
DEPART = "85425465558e203c89907ae3b302a48b7dd81383"
entete = open(sys.argv[1], encoding="utf-8").read()
cibles = open(sys.argv[2], encoding="utf-8").read()
fin_lot = subprocess.run(["git", "rev-parse", sys.argv[3]], capture_output=True, text=True, check=True).stdout.strip()
subprocess.run(["git", "merge-base", "--is-ancestor", DEPART, fin_lot], check=True)
r68 = open(SOURCE, "rb").read().decode("utf-8").replace("\r\n", "\n")

debut_prelude = r68.index("\nimport hashlib\n") + 1
fin_prelude = r68.index('FENETRE = "apps/api/src/venues/booking-window.ts"')
debut_cadre = r68.index("def _est_int(c: dict) -> bool:")
prelude = r68[debut_prelude:fin_prelude]
cadre = r68[debut_cadre:]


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
prelude = substituer(prelude, 'SAUVEGARDE = ".neutralisation-r68"', 'SAUVEGARDE = ".neutralisation-r69"', 1, "dossier de sauvegarde")
prelude = substituer(prelude, 'JOURNAUX = os.path.join(".neutralisation-journaux", "r68")', 'JOURNAUX = os.path.join(".neutralisation-journaux", "r69")', 1, "dossier des journaux")
prelude = substituer(prelude, "R68_", "R69_", prelude.count("R68_"), "variables d'environnement")
prelude = tranche(
    prelude,
    "MESURES = {",
    'MESURES_INT: set[str] = {"int-heure"}',
    "MESURES = {\n"
    "    # ── unitaires : les gardes du lot (le message près de la demande), et la partition des deux écrans (existante, réunie par ce lot).\n"
    '    "pro": _pro("src/venues/booking-requests-refusal.test.tsx"),\n'
    '    "partition": _pro("src/venues/request-scope.test.tsx"),\n'
    "    # ── la spec e2e (`--e2e`) : le navigateur réel ; lue par le lecteur Playwright (D323, D347). Les cibles du navigateur mutent le code de l'APPLICATION, jamais la spec.\n"
    '    "e2e-r69": ["pnpm", "--filter", "@zwadj/e2e", "exec", "playwright", "test", "specs/r69-refus-visible.e2e.ts", "--reporter=list"],\n'
    "}\n",
    "table des mesures",
)
prelude = substituer(prelude, 'MESURES_INT: set[str] = {"int-heure"}', "MESURES_INT: set[str] = set()", 1, "mesure d'intégration")
prelude = substituer(prelude, 'MESURES_E2E = {"e2e-r68"}', 'MESURES_E2E = {"e2e-r69"}', 1, "mesure du navigateur")

print("cadre :")
controle = f'''# ── LE CONTRÔLE D'INVARIANCE DE R-1 (consigne du rang 69 : « apps/pro seul… aucune ligne d'apps/api ni de packages/types, api-client, ui ; aucune migration ») — pas une mutation : une COMPARAISON sur la plage CLOSE du lot (S-373).
SHA_DEPART = "{DEPART}"
SHA_FIN = "{fin_lot}"
PERIMETRE_INTERDIT = ("apps/api/", "apps/client/", "packages/")


def _interdit(chemin: str) -> bool:
    c = chemin.replace("\\\\", "/")
    return c.startswith(PERIMETRE_INTERDIT) or "/migrations/" in c


def controle_r2() -> bool:
    """Compare la plage CLOSE du rang 69 (`git diff`) : aucun chemin du périmètre interdit. Calibration à deux bras, en mémoire. Le contrôle imprime ce qu'il a COMPARÉ (D290)."""
    positifs = ["apps/api/src/a.ts", "apps/client/src/a.ts", "packages/types/src/a.ts", "packages/ui/src/a.tsx", "packages/api-client/src/a.ts", "packages/i18n/messages/fr.json", "apps/api/prisma/migrations/x/migration.sql"]
    negatifs = ["apps/pro/src/venues/a.tsx", "e2e/specs/a.ts", "docs/preuves/D367/a.md", "neutralisation/a.py"]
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
    print(f"  contrôle R-1 {{'✓' if ok else '✗'}} {{len(fichiers)}} fichier(s) du rang 69 (`{{SHA_DEPART[:7]}}..{{SHA_FIN[:7]}}`) examiné(s) · {{len(interdits)}} dans le périmètre interdit (attendu 0) · calibration 2 bras ✓")
    for f in interdits[:10]:
        print(f"      ✗ {{f}}")
    return ok


'''
cadre = tranche(cadre, "# ── LE CONTRÔLE D'INVARIANCE DE R-4", "def _ecrire_manifeste(actions: list) -> None:", controle, "le contrôle d'invariance")
annonce = [l for l in cadre.split("\n") if l.startswith('    print("contrôle R-4 (')]
cadre = substituer(
    cadre,
    annonce[0] if len(annonce) == 1 else "∅ annonce introuvable",
    '    print("contrôle R-1 (aucune ligne d\'`apps/api`, d\'`apps/client`, de `packages/` ni de migration ; plage close du rang 69) :")',
    1,
    "l'annonce du contrôle",
)
cadre = substituer(cadre, "R68_", "R69_", cadre.count("R68_"), "variables d'environnement")
cadre = substituer(cadre, "R-4 n'est pas tenu", "R-1 n'est pas tenu", cadre.count("R-4 n'est pas tenu"), "libellé d'abandon")
cadre = substituer(cadre, "(sans --int)", "(sans --e2e)", cadre.count("(sans --int)"), "libellé des non jouées")
cadre = substituer(cadre, "(sans --int ni --e2e)", "(sans --e2e)", cadre.count("(sans --int ni --e2e)"), "libellé du bilan")

texte = entete.rstrip("\n") + "\n\n" + prelude + cibles.strip("\n") + "\n\n\n" + cadre
reste = [m for m in ("R68_", "neutralisation-r68", '"r68"', "e2e-r68", "int-heure", "28dfc0e", "R-4 (") if m in texte]
print(f"résidus du harnais copié : {reste} (attendu [])")
if reste:
    raise SystemExit("✗ ARRÊT : un résidu de r68")
compile(texte, CIBLE, "exec")
open(CIBLE, "wb").write(texte.replace("\n", "\r\n").encode("utf-8"))
b = open(CIBLE, "rb").read()
crlf = b.count(b"\r\n")
print(f"écrit : {CIBLE} — {len(b)} octets · CRLF {crlf} · LF nus {b.count(bytes([10])) - crlf} · plage close {DEPART[:7]}..{fin_lot[:7]}")
