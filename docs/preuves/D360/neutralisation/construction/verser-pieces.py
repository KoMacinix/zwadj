# D360 — pièce « construction/verser-pieces.py » : le NOM D'UTILISATEUR du poste est masqué par `<utilisateur masqué>` (consigne du rang 62, 1 c) ; 0 occurrence(s) remplacée(s) sur 83 ligne(s) parcourue(s) ; brut gardé HORS dépôt, 5509 octets, sha256 f4c24db73bc180a7d4348374a11560f90e37332a7dff1aaab41a6eef2f077d95.
⛔ PIÈCE MASQUÉE — construction/verser-pieces.py. La sortie brute porte 0 occurrence(s) de 0 suite(s) DISTINCTE(S) de 43 caractères base64url mêlant minuscules, majuscules et chiffres : des jetons d'une base jetable
(`zwadj_e2e`, recréée à chaque lancement) mais de la forme exacte de jetons réels, remplacés ci-dessous par `<jeton masqué #N (43 car.)>` (la même suite reçoit le même numéro). Le reste est la sortie telle quelle.
BRUT (gardé HORS dépôt) : 4747 octets, sha256 fd8acaf83531509982b10822d2853cdab88e62925e5ce595e3f5fd7206ab3791. Procédure : `masquer-jetons.py` (archivée à côté, jamais promue en instrument, D291).
Après masquage : 0 suite(s) de forme jeton restante(s) (attendu 0).
═══ DÉBUT DE LA SORTIE ═══
"""D360 — verse les pièces des portes, des campagnes et de la construction du harnais dans `docs/preuves/D360/`, MASQUÉES : d'abord les suites de forme jeton (`docs/preuves/D355/neutralisation/masquer-jetons.py`, rejoué tel quel),
puis le nom d'utilisateur du poste (`docs/preuves/D360/masquage/masquer-utilisateur.py`, consigne 1 c). Les bruts restent HORS dépôt (le dossier de travail de la session) ; chaque pièce porte en tête l'empreinte de son brut.
Les scripts de construction qui ne portent NI jeton NI nom d'utilisateur sont copiés tels quels (octet pour octet), pour rester rejouables. Imprime ce qui a été versé et ce qui a été compté (D290)."""
import hashlib
import os
import re
import shutil
import subprocess
import sys

sys.stdout.reconfigure(encoding="utf-8")
S = sys.argv[1]
RACINE = os.getcwd()
assert os.path.isfile("pnpm-workspace.yaml")
D = "docs/preuves/D360"
NOM = os.environ.get("USERNAME", "")
JETON = re.compile(r"(?<![A-Za-z0-9_-])[A-Za-z0-9_-]{43}(?![A-Za-z0-9_-])")


def porte_quelque_chose(chemin):
    t = open(chemin, encoding="utf-8", errors="replace").read()
    a_jeton = any(any(c.islower() for c in m) and any(c.isupper() for c in m) and any(c.isdigit() for c in m) for m in JETON.findall(t)) or "token=" in t
    a_nom = bool(NOM) and re.search(r"(?<![A-Za-z0-9])" + re.escape(NOM) + r"(?![A-Za-z0-9])", t, re.I) is not None
    return a_jeton, a_nom


def verser(source, cible, libelle):
    os.makedirs(os.path.dirname(cible), exist_ok=True)
    a_jeton, a_nom = porte_quelque_chose(source)
    if not a_jeton and not a_nom:
        shutil.copyfile(source, cible)
        return "copie"
    tmp = cible + ".tmp-jetons"
    subprocess.run([sys.executable, "-I", "-X", "utf8", "docs/preuves/D355/neutralisation/masquer-jetons.py", source, tmp, libelle], check=True, capture_output=True)
    r = subprocess.run([sys.executable, "-I", "-X", "utf8", f"{D}/masquage/masquer-utilisateur.py", tmp, cible, libelle], check=True, capture_output=True, text=True, encoding="utf-8")
    os.remove(tmp)
    return "masquée (" + r.stdout.strip().splitlines()[-1].split(" : ", 1)[-1] + ")"


plan = []
# 1. les portes
for f in ["_index.txt", "typecheck.txt", "lint.txt", "test.txt", "build.txt", "test-int.txt", "test-e2e.txt", "test-e2e-passe-2.txt", "test-e2e-passe-2-etat.txt", "etat-machine-pendant.txt", "FIN"]:
    plan.append((f"{S}/portes/{f}", f"{D}/portes/{f}", f"portes/{f}"))
# 2. la campagne du lot : la finale, la première (muette sur F-4), les découvertes, l'état machine, les journaux de la finale
plan += [
    (f"{S}/campagne-r62.txt", f"{D}/neutralisation/campagne-r62.txt", "campagne-r62"),
    (f"{S}/campagne-r62-premiere.txt", f"{D}/neutralisation/campagne-r62-premiere.txt", "campagne-r62-premiere"),
    (f"{S}/decouverte-unit.txt", f"{D}/neutralisation/construction/decouverte-unit.txt", "decouverte-unit"),
    (f"{S}/decouverte-e2e.txt", f"{D}/neutralisation/construction/decouverte-e2e.txt", "decouverte-e2e"),
    (f"{S}/etat-campagne-r62.txt", f"{D}/neutralisation/etat-campagne-r62.txt", "etat-campagne-r62"),
    (f"{S}/empreintes-avant-campagnes.txt", f"{D}/neutralisation/empreintes-harnais-avant-campagnes.txt", "empreintes-avant"),
    (f"{S}/empreintes-apres-campagnes.txt", f"{D}/neutralisation/empreintes-harnais-apres-campagnes.txt", "empreintes-apres"),
]
for f in sorted(os.listdir(".neutralisation-journaux/r62")):
    plan.append((f".neutralisation-journaux/r62/{f}", f"{D}/neutralisation/r62-journaux/{f}", f"r62-journaux/{f}"))
# 3. les campagnes touchées
for f in sorted(os.listdir(f"{S}/touchees")):
    p = f"{S}/touchees/{f}"
    if os.path.isfile(p):
        plan.append((p, f"{D}/neutralisation/touchees/{f}", f"touchees/{f}"))
    else:
        for g in sorted(os.listdir(p)):
            plan.append((f"{p}/{g}", f"{D}/neutralisation/touchees/{f}/{g}", f"touchees/{f}/{g}"))
# 4. la construction du harnais
for f in ["assembler-r62.py", "r62-entete.py", "r62-cibles.py", "r62-cibles-sans-titres.py", "verifier-ancres.py", "remplir-titres.py", "titres-e2e.py", "lire-decouverte.py", "reancrer-r61.py", "jouer-touchees.sh", "appliquer-code.py", "verser-pieces.py"]:
    plan.append((f"{S}/code/{f}", f"{D}/neutralisation/construction/{f}", f"construction/{f}"))

compte = {}
for source, cible, libelle in plan:
    assert os.path.isfile(source), source
    mode = verser(source, cible, libelle)
    compte[mode.split(" ")[0]] = compte.get(mode.split(" ")[0], 0) + 1
    if mode != "copie":
        print(f"  {cible} : {mode}")
print(f"{len(plan)} pièce(s) versée(s) : {compte}")
reste = [c for _, c, _ in plan if porte_quelque_chose(c)[1]]
print(f"pièces versées qui portent ENCORE le nom d'utilisateur : {len(reste)} (attendu 0) {reste[:5]}")
