"""Lit la sortie de `R62_DECOUVERTE=1` : par cible et par mesure, les tests en échec et la première ligne de leur bloc. Lecture seule."""
import re
import sys

sys.stdout.reconfigure(encoding="utf-8")
lignes = open(sys.argv[1], encoding="utf-8", errors="replace").read().splitlines()
cible = None
resultat = {}
mesure = None
i = 0
while i < len(lignes):
    l = lignes[i]
    if l.startswith("■ "):
        cible = l[2:].split(".")[0]
        resultat[cible] = {}
    m = re.match(r"\s+\[([\w-]+)\] code (\d+) · (\S+)", l)
    if m and cible:
        mesure = m.group(1)
        resultat[cible][mesure] = {"code": m.group(2), "verdict": m.group(3), "echecs": []}
    m2 = re.match(r"\s{6}(FAIL .+)$", l)
    if m2 and cible and mesure and i + 1 < len(lignes) and "↳" in lignes[i + 1]:
        titre = m2.group(1).split(" > ")[-1]
        msg = lignes[i + 1].split("↳", 1)[1].strip()
        resultat[cible][mesure]["echecs"].append((titre, msg))
    i += 1
for c, mes in resultat.items():
    for nom, r in mes.items():
        assertions = [t for t, msg in r["echecs"] if msg.startswith("AssertionError")]
        autres = [(t, msg[:40]) for t, msg in r["echecs"] if not msg.startswith("AssertionError")]
        print(f"{c} [{nom}] code {r['code']} · {r['verdict']} · échecs {len(r['echecs'])} (AssertionError {len(assertions)})")
        for t in assertions[:3]:
            print(f"     A  {t[:140]}")
        for t, msg in autres[:2]:
            print(f"     X  {t[:100]}  ↳ {msg}")
