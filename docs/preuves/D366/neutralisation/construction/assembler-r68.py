#!/usr/bin/env python3
"""D366 — ASSEMBLE `neutralisation/neutralize-r68.py` : l'en-tête du lot, le PRÉLUDE et le CADRE de `neutralisation/neutralize-r67.py` (lecteur, calibration, boucle — copiés, jamais réécrits), les cibles du lot
(`r68-cibles.py`) et le contrôle d'invariance R-4 du lot, BORNÉ dès sa naissance à une plage CLOSE (départ → le commit du code, passé en argument : forme de S-368, pour qu'un lot ultérieur ne l'arrête pas).
Chaque substitution dans le texte copié COMPTE ses occurrences avant (attendu exact) ; un compte inattendu ARRÊTE tout avant l'écriture.
Usage, depuis la RACINE : python3 assembler-r68.py <r68-entete.py> <r68-cibles.py> <SHA du commit du code>   — PIÈCE (D291). Patron : `docs/preuves/D365/neutralisation/construction/assembler-r67.py`."""
import subprocess
import sys

for flux in (sys.stdout, sys.stderr):
    flux.reconfigure(encoding="utf-8", errors="replace")

SOURCE = "neutralisation/neutralize-r67.py"
CIBLE = "neutralisation/neutralize-r68.py"
DEPART = "28dfc0eb39496be0a4d06c71b22f5a92b5e6786f"
entete = open(sys.argv[1], encoding="utf-8").read()
cibles = open(sys.argv[2], encoding="utf-8").read()
fin_lot = subprocess.run(["git", "rev-parse", sys.argv[3]], capture_output=True, text=True, check=True).stdout.strip()
subprocess.run(["git", "merge-base", "--is-ancestor", DEPART, fin_lot], check=True)
r67 = open(SOURCE, "rb").read().decode("utf-8").replace("\r\n", "\n")

debut_prelude = r67.index("\nimport hashlib\n") + 1
fin_prelude = r67.index('TEMPS = "apps/api/src/venues/availability-time.ts"')
debut_cadre = r67.index("def _est_int(c: dict) -> bool:")
prelude = r67[debut_prelude:fin_prelude]
cadre = r67[debut_cadre:]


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
prelude = substituer(prelude, 'SAUVEGARDE = ".neutralisation-r67"', 'SAUVEGARDE = ".neutralisation-r68"', 1, "dossier de sauvegarde")
prelude = substituer(prelude, 'JOURNAUX = os.path.join(".neutralisation-journaux", "r67")', 'JOURNAUX = os.path.join(".neutralisation-journaux", "r68")', 1, "dossier des journaux")
prelude = substituer(prelude, "R67_", "R68_", prelude.count("R67_"), "variables d'environnement")
prelude = tranche(
    prelude,
    "MESURES = {",
    "MESURES_INT: set[str] = {\"int-regle\"}",
    "MESURES = {\n"
    "    # ── unitaires : la fenêtre jugée (pure), la grille moteur / fenêtre, la garde de source.\n"
    '    "regle": _vitest("@zwadj/api", "src/venues/booking-judged-window.spec.ts"),\n'
    "    # ── intégration (`--int`) : l'acceptation et la pose, sur PostgreSQL `zwadj_test`, par le script du paquet.\n"
    '    "int-heure": _vitest_int("test/int/accept-judged-window.int-spec.ts"),\n'
    "    # ── la spec e2e (`--e2e`) : le navigateur réel ; lue par le lecteur Playwright (D323, D347). Les cibles du navigateur mutent le code de l'APPLICATION, jamais la spec.\n"
    '    "e2e-r68": ["pnpm", "--filter", "@zwadj/e2e", "exec", "playwright", "test", "specs/r68-accepter-heure-ecran.e2e.ts", "--reporter=list"],\n'
    "}\n",
    "table des mesures",
)
prelude = substituer(prelude, 'MESURES_INT: set[str] = {"int-regle"}', 'MESURES_INT: set[str] = {"int-heure"}', 1, "mesure d'intégration")
prelude = substituer(prelude, 'MESURES_E2E = {"e2e-r67"}', 'MESURES_E2E = {"e2e-r68"}', 1, "mesure du navigateur")

print("cadre :")
controle = f'''# ── LE CONTRÔLE D'INVARIANCE DE R-4 (« aucune migration, aucun contrat neuf, des commentaires seulement dans le client d'API ») — pas une mutation : une COMPARAISON sur la plage CLOSE du lot (S-368), jamais l'arbre d'aujourd'hui.
SHA_DEPART = "{DEPART}"
SHA_FIN = "{fin_lot}"
PERIMETRE_INTERDIT = ("packages/types/", "packages/ui/", "apps/client/", "apps/pro/", "apps/api/prisma/")
COMMENTAIRES_SEULS = "packages/api-client/"


def _interdit(chemin: str) -> bool:
    c = chemin.replace("\\\\", "/")
    return c.startswith(PERIMETRE_INTERDIT) or "/migrations/" in c


def _ligne_de_code(ligne: str) -> bool:
    """Une ligne ajoutée ou retirée d'un fichier du client d'API qui n'est NI vide NI un commentaire."""
    t = ligne.strip()
    return bool(t) and not t.startswith(("//", "/*", "*"))


def _lignes_du_diff(diff: str) -> list[str]:
    return [l[1:] for l in diff.splitlines() if l[:1] in "+-" and not l.startswith(("+++", "---"))]


def controle_r2() -> bool:
    """Compare la plage CLOSE du rang 68 (`git diff`) : aucun chemin du périmètre interdit, et dans `packages/api-client` aucune ligne de CODE. Calibration à deux bras, en mémoire. Le contrôle imprime ce qu'il a COMPARÉ (D290)."""
    positifs = ["packages/types/src/a.ts", "packages/ui/src/a.tsx", "apps/client/src/a.ts", "apps/pro/src/a.ts", "apps/api/prisma/migrations/x/migration.sql", "apps/api/prisma/schema.prisma"]
    negatifs = ["apps/api/src/a.ts", "apps/api/test/int/a.int-spec.ts", "packages/api-client/src/a.ts", "e2e/specs/a.ts"]
    cal_pos, cal_neg = all(_interdit(p) for p in positifs), not any(_interdit(n) for n in negatifs)
    exemple = "--- a/x\\n+++ b/x\\n-  /** ancien */\\n+  *  neuf\\n+  // aussi\\n+  const x = 1;\\n"
    cal_code = [l for l in _lignes_du_diff(exemple) if _ligne_de_code(l)] == ["  const x = 1;"]
    if not (cal_pos and cal_neg and cal_code):
        print(f"  contrôle R-4 ✗ calibration manquée (positifs {{cal_pos}}, négatifs {{cal_neg}}, ligne de code {{cal_code}})")
        return False
    r = subprocess.run(["git", "diff", "--name-only", SHA_DEPART, SHA_FIN], capture_output=True, text=True, encoding="utf-8", errors="replace")
    d = subprocess.run(["git", "diff", "-U0", SHA_DEPART, SHA_FIN, "--", COMMENTAIRES_SEULS], capture_output=True, text=True, encoding="utf-8", errors="replace")
    if r.returncode != 0 or d.returncode != 0:
        print(f"  contrôle R-4 ✗ `git` a échoué : {{(r.stderr or d.stderr).strip()[:200]}}")
        return False
    fichiers = sorted({{l.strip() for l in r.stdout.splitlines() if l.strip()}})
    if not fichiers:
        print("  contrôle R-4 ✗ plage vide : 0 fichier examiné — un contrôle qui ne parcourt rien ne dit rien")
        return False
    interdits = [f for f in fichiers if _interdit(f)]
    lignes = _lignes_du_diff(d.stdout)
    code = [l for l in lignes if _ligne_de_code(l)]
    ok = not interdits and not code
    print(f"  contrôle R-4 {{'✓' if ok else '✗'}} {{len(fichiers)}} fichier(s) du rang 68 (`{{SHA_DEPART[:7]}}..{{SHA_FIN[:7]}}`) examiné(s) · {{len(interdits)}} dans le périmètre interdit (attendu 0) · "
          f"{{len(lignes)}} ligne(s) changée(s) dans `{{COMMENTAIRES_SEULS}}`, dont {{len(code)}} de code (attendu 0) · calibration 2 bras ✓")
    for f in interdits[:10] + code[:10]:
        print(f"      ✗ {{f}}")
    return ok


'''
cadre = tranche(cadre, "# ── LE CONTRÔLE D'INVARIANCE DE R-1", "def _ecrire_manifeste(actions: list) -> None:", controle, "le contrôle d'invariance")
annonce = [l for l in cadre.split("\n") if l.startswith('    print("contrôle R-1 (')]
cadre = substituer(
    cadre,
    annonce[0] if len(annonce) == 1 else "∅ annonce introuvable",
    '    print("contrôle R-4 (aucune ligne de `packages/types`, de `packages/ui`, d\'`apps/client`, d\'`apps/pro`, d\'`apps/api/prisma` — aucune migration — ; commentaires seuls dans `packages/api-client` ; plage close du rang 68) :")',
    1,
    "l'annonce du contrôle",
)
cadre = substituer(cadre, "R67_", "R68_", cadre.count("R67_"), "variables d'environnement")
cadre = substituer(cadre, "R-1 n'est pas tenu", "R-4 n'est pas tenu", cadre.count("R-1 n'est pas tenu"), "libellé d'abandon")

texte = entete.rstrip("\n") + "\n\n" + prelude + cibles.strip("\n") + "\n\n\n" + cadre
reste = [m for m in ("R67_", "neutralisation-r67", '"r67"', "e2e-r67", "int-regle", "1c8b190", "R-1 (") if m in texte]
print(f"résidus du harnais copié : {reste} (attendu [])")
if reste:
    raise SystemExit("✗ ARRÊT : un résidu de r67")
compile(texte, CIBLE, "exec")
open(CIBLE, "wb").write(texte.replace("\n", "\r\n").encode("utf-8"))
b = open(CIBLE, "rb").read()
crlf = b.count(b"\r\n")
print(f"écrit : {CIBLE} — {len(b)} octets · CRLF {crlf} · LF nus {b.count(bytes([10])) - crlf} · plage close {DEPART[:7]}..{fin_lot[:7]}")
