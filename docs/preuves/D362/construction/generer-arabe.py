#!/usr/bin/env python3
"""D362 — liste les clés ARABES NEUVES du lot (R-7), « à relire par un humain » : chaque clé du catalogue d'aujourd'hui absente du catalogue du commit de départ `1f55363`, avec son texte français et son texte arabe.
Usage, depuis la RACINE : python3 generer-arabe.py <sortie.md>   — PIÈCE (D291)."""
import json
import subprocess
import sys

for flux in (sys.stdout, sys.stderr):
    flux.reconfigure(encoding="utf-8", errors="replace")
DEPART = "1f55363141a641daa9ee4bda08974c008d2492e1"


def aplatir(noeud, prefixe=""):
    if isinstance(noeud, dict):
        for k, v in noeud.items():
            yield from aplatir(v, f"{prefixe}{k}.")
    else:
        yield prefixe[:-1], noeud


def lire(langue, rev=None):
    chemin = f"packages/i18n/messages/{langue}.json"
    if rev:
        texte = subprocess.run(["git", "show", f"{rev}:{chemin}"], capture_output=True, check=True).stdout.decode("utf-8")
    else:
        texte = open(chemin, encoding="utf-8").read()
    return dict(aplatir(json.loads(texte)))


avant, apres_fr, apres_ar = lire("ar", DEPART), lire("fr"), lire("ar")
avant_fr = lire("fr", DEPART)
neuves = sorted(set(apres_ar) - set(avant))
retirees = sorted(set(avant) - set(apres_ar))
modifiees = sorted(k for k in set(avant) & set(apres_ar) if avant[k] != apres_ar[k] or avant_fr.get(k) != apres_fr.get(k))
lignes = [
    "# D362 — les clés ARABES NEUVES du rang 64, à relire par un humain (R-7)",
    "",
    f"Dérivé des catalogues (`packages/i18n/messages/`) contre le commit de départ `{DEPART[:7]}` : **{len(neuves)} clé(s) neuve(s)**, {len(retirees)} retirée(s), {len(modifiees)} modifiée(s) ; {len(apres_ar)} clés arabes parcourues.",
    "**Aucun arabophone ne les a relues.**",
    "",
    "| clé | français | arabe |",
    "|---|---|---|",
]
lignes += [f"| `{k}` | {apres_fr[k]} | <span dir=\"rtl\" lang=\"ar\">{apres_ar[k]}</span> |" for k in neuves]
open(sys.argv[1], "w", encoding="utf-8", newline="\n").write("\n".join(lignes) + "\n")
print(f"{len(neuves)} neuves · {len(retirees)} retirées · {len(modifiees)} modifiées (attendu 4 · 0 · 0) → {sys.argv[1]}")
