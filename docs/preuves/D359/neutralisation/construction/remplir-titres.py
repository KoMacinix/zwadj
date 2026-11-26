#!/usr/bin/env python3
"""D359 — remplit les TITRES attendus de `cibles-r61.py` depuis la DÉCOUVERTE (R61_DECOUVERTE=1) : pour chaque (cible, mesure), le premier test en échec dont la première ligne d'erreur est une `AssertionError`.
Le titre est la dernière partie du nom (« describe > … > test »), tronquée à 80 caractères. Les mesures du navigateur (« e2e-* ») ne sont pas remplies ici (découverte `--e2e` à part).
Usage : remplir-titres.py <dossier> <découverte.json>... (les suivants écrasent les précédents, par cible). PIÈCE (D291), jamais promue en instrument."""
import json
import re
import sys

sys.stdout.reconfigure(encoding="utf-8", errors="replace")
dossier = sys.argv[1]
decouverte = {}
for chemin in sys.argv[2:]:
    for cible, d in json.load(open(chemin, encoding="utf-8")).items():
        decouverte[cible] = d
p = dossier + "/cibles-r61.py"
s = open(p, encoding="utf-8", newline="").read()
parties = re.split(r"(?=^cible\(\")", s, flags=re.M)
sortie = []
remplis = manques = 0
for bloc in parties:
    m = re.match(r'cible\("([A-Z]+-\d+)\.', bloc)
    if not m:
        sortie.append(bloc)
        continue
    ident = m.group(1)
    d = decouverte.get(ident)

    def sub(mm):
        global remplis, manques
        mesure = mm.group(1)
        if mesure.startswith("e2e"):
            return mm.group(0)
        if d is None or mesure not in d["mesures"]:
            manques += 1
            return mm.group(0)
        for e in d["mesures"][mesure]["echecs"]:
            if (e["message"] or "").startswith("AssertionError"):
                titre = e["entete"].split(" > ")[-1].strip()[:80]
                remplis += 1
                return f'"{mesure}": ' + json.dumps(titre, ensure_ascii=False)
        manques += 1
        return mm.group(0)

    sortie.append(re.sub(r'"([a-z0-9-]+)": A_DECOUVRIR', sub, bloc))
open(p, "w", encoding="utf-8", newline="").write("".join(sortie))
print(f"titres remplis : {remplis} ; (cible, mesure) sans titre : {manques}")
