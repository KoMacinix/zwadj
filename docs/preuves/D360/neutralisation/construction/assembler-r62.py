#!/usr/bin/env python3
"""D360 — assemble `neutralisation/neutralize-r62.py` : l'en-tête et les constantes ÉCRITS ICI, le MOTEUR COPIÉ de `neutralize-r61.py` (la fonction `cible`, le lecteur Vitest et Playwright, la calibration, la boucle, le manifeste,
le contrôle d'invariance R-2, les empreintes), et le jeu de cibles lu de `r62-cibles.py`. PIÈCE de construction (D291) : seul le HARNAIS produit est un instrument ; ce script se rejoue pour montrer d'où il vient.
Chaque substitution dans le moteur est COMPTÉE et le reste de « r61 » est cherché après coup (il doit être nul hors des mentions de la provenance).
Usage, depuis la RACINE : python3 docs/preuves/D360/neutralisation/assembler-r62.py docs/preuves/D360/neutralisation/r62-cibles.py
Écrit `neutralisation/neutralize-r62.py` en CRLF (comme les autres harnais de l'arbre de travail)."""
import os
import re
import sys

for flux in (sys.stdout, sys.stderr):
    flux.reconfigure(encoding="utf-8", errors="replace")

assert os.path.isfile("pnpm-workspace.yaml"), "à lancer depuis la racine du dépôt"
cibles = open(sys.argv[1], encoding="utf-8", newline="").read().replace("\r\n", "\n")
src = open("neutralisation/neutralize-r61.py", encoding="utf-8", newline="").read().replace("\r\n", "\n")

i_cible = src.index("def cible(")
i_cibles = src.index("# ═══ LES CIBLES (rang 61")
i_moteur2 = src.index("def _est_int(")
moteur1 = src[i_cible:i_cibles]
moteur2 = src[i_moteur2:]

ENTETE = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "r62-entete.py"), encoding="utf-8", newline="").read().replace("\r\n", "\n")

REMPLACEMENTS = [
    ("R61_", "R62_"),
    ("rang 61", "rang 62"),
    ("D359", "D360"),
    ("2441c316d446256f27331c85e445e8e22a8385ca", "56f9f2ef8438e06c24e808aeb10e36a147626f70"),
    ("2441c31", "56f9f2e"),
]
for avant, apres in REMPLACEMENTS:
    n1, n2 = moteur1.count(avant), moteur2.count(avant)
    moteur1, moteur2 = moteur1.replace(avant, apres), moteur2.replace(avant, apres)
    print(f"  « {avant} » → « {apres} » : {n1} dans le moteur 1, {n2} dans le moteur 2")
restes = re.findall(r"[Rr]61", moteur1 + moteur2)
print(f"  restes de « r61 » / « R61 » dans le moteur après substitution : {len(restes)} (attendu 0)")
assert not restes, "un reste de r61 dans le moteur"

texte = ENTETE.rstrip("\n") + "\n\n\n" + moteur1 + cibles.rstrip("\n") + "\n\n\n" + moteur2
open("neutralisation/neutralize-r62.py", "w", encoding="utf-8", newline="").write(texte.replace("\n", "\r\n"))
nb = len(re.findall(r"^cible\(", cibles, re.M))
print(f"neutralisation/neutralize-r62.py écrit : {texte.count(chr(10)) + 1} lignes ; cibles déclarées : {nb}")
