#!/usr/bin/env python3
"""D363 — REMPLIT les titres attendus de `r65-cibles.py` à partir des sorties de DÉCOUVERTE (`R65_DECOUVERTE=1`) : aucun titre ne s'écrit de mémoire (D312). Pour chaque cible et chaque mesure, il prend le PREMIER test en échec dont la ligne d'erreur
(la ligne « ↳ ») est une `AssertionError` (vitest) ou une assertion web-first expirée (Playwright, « Timed out … waiting for expect »), et en écrit le dernier segment du titre (60 caractères : une sous-chaîne du titre complet, donc cherchable).
Une cible dont aucun test n'a rougi par assertion reste « ? » et le dit : le harnais refuse de juger sur « ? ».
Usage, depuis la RACINE : python3 remplir-titres.py <r65-cibles.py> <découverte 1> [<découverte 2> …]   — une découverte plus RÉCENTE (plus tard dans la liste) remplace la précédente pour la même cible. PIÈCE (D291)."""
import json
import re
import sys

for flux in (sys.stdout, sys.stderr):
    flux.reconfigure(encoding="utf-8", errors="replace")

chemin, sources = sys.argv[1], sys.argv[2:]
choix: dict[tuple[str, str], str] = {}
examines = 0
for src in sources:
    lignes = open(src, encoding="utf-8").read().split("\n")
    ident = mesure = None
    remplaces: set[tuple[str, str]] = set()
    for i, l in enumerate(lignes):
        examines += 1
        m = re.match(r"^■ ([A-Z]-\d+)\.", l)
        if m:
            ident, mesure = m.group(1), None
            continue
        m = re.match(r"^\s+\[([a-z0-9-]+)\] code \d+ · ", l)
        if m and ident:
            mesure = m.group(1)
            choix.pop((ident, mesure), None)
            remplaces.add((ident, mesure))
            continue
        if ident and mesure and re.match(r"^      (FAIL|\[)", l) and (ident, mesure) not in choix:
            suite = lignes[i + 1].strip() if i + 1 < len(lignes) else ""
            if suite.startswith("↳ AssertionError") or re.search(r"Timed out \d+ms waiting for expect", suite):
                titre = re.sub(r"^\s*FAIL\s+\S+\s+>\s+", "", l.strip())
                choix[(ident, mesure)] = titre.split(" > ")[-1][:60].rstrip()

texte = open(chemin, encoding="utf-8", newline="").read()
poses = 0
for (ident, mesure), titre in sorted(choix.items()):
    i = texte.index(f'cible("{ident}.')
    j = texte.find('\ncible("', i + 5)
    j = len(texte) if j < 0 else j
    bloc = texte[i:j]
    ancien = f'"{mesure}": A_DECOUVRIR'
    if bloc.count(ancien) == 1:
        texte = texte[:i] + bloc.replace(ancien, f'"{mesure}": {json.dumps(titre, ensure_ascii=False)}') + texte[j:]
        poses += 1
open(chemin, "w", encoding="utf-8", newline="").write(texte)
restants = [m.group(1) for m in re.finditer(r'cible\("([A-Z]-\d+)\.(?:.|\n)*?(?=\ncible\(|\Z)', texte) if "A_DECOUVRIR}" in m.group(0) or "A_DECOUVRIR," in m.group(0)]
print(f"{examines} ligne(s) de découverte examinée(s) · {len(choix)} titre(s) relevé(s) · {poses} posé(s) · cibles encore à « ? » : {restants or 'aucune'}")
