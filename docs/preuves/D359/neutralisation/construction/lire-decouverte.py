import json
import re
import sys

sys.stdout.reconfigure(encoding="utf-8", errors="replace")
texte = open(sys.argv[1], encoding="utf-8").read().replace("\r\n", "\n")
lignes = texte.split("\n")
cibles = {}
courant = None
mesure = None
dernier = None
for l in lignes:
    m = re.match(r"^■ ([A-Z]+-\d+)\.", l)
    if m:
        courant = m.group(1)
        cibles[courant] = {"libelle": l[2:], "mesures": {}}
        mesure = None
        continue
    m = re.match(r"^   \[([a-z0-9-]+)\] code (\d+) · (\w[\w-]*) — (.*)$", l)
    if m and courant:
        mesure = m.group(1)
        cibles[courant]["mesures"][mesure] = {"verdict": m.group(3), "detail": m.group(4), "echecs": []}
        continue
    m = re.match(r"^      (FAIL  .*)$", l)
    if m and courant and mesure:
        dernier = {"entete": m.group(1), "message": None}
        cibles[courant]["mesures"][mesure]["echecs"].append(dernier)
        continue
    m = re.match(r"^         ↳ (.*)$", l)
    if m and dernier is not None and courant and mesure:
        dernier["message"] = m.group(1)
        dernier = None
json.dump(cibles, open(sys.argv[2], "w", encoding="utf-8"), ensure_ascii=False, indent=1)
sans, partiels = [], []
for c, d in cibles.items():
    for mes, v in d["mesures"].items():
        n = len(v["echecs"])
        a = sum(1 for e in v["echecs"] if (e["message"] or "").startswith("AssertionError"))
        if a == 0:
            sans.append((c, mes, n, [ (e["message"] or "?")[:60] for e in v["echecs"][:3]]))
print(f"{len(cibles)} cibles lues ; (cible, mesure) SANS aucun test en AssertionError : {len(sans)}")
for s in sans:
    print("  ", s)
