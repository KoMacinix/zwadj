"""D372 — (copie de `docs/preuves/D370/outils/verser.py`, logique inchangée) verse une pièce MASQUÉE dans `docs/preuves/D372/` : d'abord les suites de forme jeton (`docs/preuves/D355/neutralisation/masquer-jetons.py`, rejoué tel quel),
puis le nom d'utilisateur du poste (`docs/preuves/D360/masquage/masquer-utilisateur.py`, consigne du rang 62, 1 c). Le brut reste HORS dépôt ; chaque pièce porte en tête l'empreinte de son brut.
Usage, depuis la RACINE : python3 docs/preuves/D370/outils/verser.py <source> <cible> <libellé>  [<source> <cible> <libellé> …]
Imprime ce qui a été versé et ce qui a été compté (D290). PIÈCE (D291) : copie du schéma de `docs/preuves/D360/neutralisation/construction/verser-pieces.py`, jamais promue en instrument."""
import os
import re
import shutil
import subprocess
import sys

sys.stdout.reconfigure(encoding="utf-8")
assert os.path.isfile("pnpm-workspace.yaml"), "à lancer depuis la racine du monorepo"
args = sys.argv[1:]
assert args and len(args) % 3 == 0, "usage : <source> <cible> <libellé> (par triplets)"
NOM = os.environ.get("USERNAME", "")
JETON = re.compile(r"(?<![A-Za-z0-9_-])[A-Za-z0-9_-]{43}(?![A-Za-z0-9_-])")

for i in range(0, len(args), 3):
    source, cible, libelle = args[i : i + 3]
    os.makedirs(os.path.dirname(cible), exist_ok=True)
    t = open(source, encoding="utf-8", errors="replace").read()
    a_jeton = any(any(c.islower() for c in m) and any(c.isupper() for c in m) and any(c.isdigit() for c in m) for m in JETON.findall(t)) or "token=" in t
    a_nom = bool(NOM) and re.search(r"(?<![A-Za-z0-9])" + re.escape(NOM) + r"(?![A-Za-z0-9])", t, re.I) is not None
    if not a_jeton and not a_nom:
        shutil.copyfile(source, cible)
        print(f"copie    {cible}  ({len(t.splitlines())} lignes parcourues)")
        continue
    tmp = cible + ".tmp-jetons"
    subprocess.run([sys.executable, "-I", "-X", "utf8", "docs/preuves/D355/neutralisation/masquer-jetons.py", source, tmp, libelle], check=True, capture_output=True)
    r = subprocess.run([sys.executable, "-I", "-X", "utf8", "docs/preuves/D360/masquage/masquer-utilisateur.py", tmp, cible, libelle], check=True, capture_output=True, text=True, encoding="utf-8")
    os.remove(tmp)
    print(f"masquée  {cible}  ({r.stdout.strip().splitlines()[-1].split(' : ', 1)[-1]})")
    out = open(cible, encoding="utf-8").read()
    assert NOM == "" or re.search(r"(?<![A-Za-z0-9])" + re.escape(NOM) + r"(?![A-Za-z0-9])", out.split("═══ DÉBUT DE LA SORTIE ═══", 1)[-1], re.I) is None, "le nom d'utilisateur subsiste après masquage"
