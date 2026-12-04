#!/usr/bin/env python3
"""D365 — joue SEUL le contrôle de périmètre de chaque harnais qui en porte un (r61 à r64, r66, r67), en lecture seule, sans jouer aucune mutation : il établit lesquels arrêteraient leur campagne avant toute mesure sur
l'arbre courant. Imprime, pour chacun, ce que le contrôle a parcouru (D290). Usage, depuis la RACINE : python -I -X utf8 controles-perimetre.py   — PIÈCE (D291)."""
import importlib.util
import re
import subprocess
import sys

for flux in (sys.stdout, sys.stderr):
    flux.reconfigure(encoding="utf-8", errors="replace")
sys.path.insert(0, "neutralisation")
print("HEAD", subprocess.run(["git", "rev-parse", "--short", "HEAD"], capture_output=True, text=True).stdout.strip(),
      "· git status --porcelain :", len(subprocess.run(["git", "status", "--porcelain"], capture_output=True, text=True).stdout.splitlines()), "ligne(s)")
for n in ["r61", "r62", "r63", "r64", "r66", "r67"]:
    chemin = f"neutralisation/neutralize-{n}.py"
    nom = re.search(r"^def (controle_r\d+)\(", open(chemin, encoding="utf-8").read(), re.M)
    spec = importlib.util.spec_from_file_location(n, chemin)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    print(f"== {n} : fonction {nom.group(1) if nom else 'AUCUNE'}", flush=True)
    if nom:
        print("   verdict :", getattr(module, nom.group(1))(), flush=True)
