#!/usr/bin/env python3
"""D363 — liste les clés ARABES NEUVES du lot (R-5), « à relire par un humain » : chaque clé du catalogue d'aujourd'hui absente du catalogue du commit de départ `28dc35d`, avec son texte français et son texte arabe.
Usage, depuis la RACINE : python3 generer-arabe.py <sortie.md>   — PIÈCE (D291)."""
import json
import subprocess
import sys

for flux in (sys.stdout, sys.stderr):
    flux.reconfigure(encoding="utf-8", errors="replace")
DEPART = "28dc35dc0671e4de187dfdd981b52636907d3f03"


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
    "# D363 — les clés ARABES NEUVES du rang 65, à relire par un humain (R-5)",
    "",
    f"Dérivé des catalogues (`packages/i18n/messages/`) contre le commit de départ `{DEPART[:7]}` : **{len(neuves)} clé(s) neuve(s)**, {len(retirees)} retirée(s), {len(modifiees)} modifiée(s) ; {len(apres_ar)} clés arabes parcourues.",
    "**Aucun arabophone ne les a relues.**",
    "",
    "| clé | français | arabe |",
    "|---|---|---|",
]
lignes += [f"| `{k}` | {apres_fr[k]} | <span dir=\"rtl\" lang=\"ar\">{apres_ar[k]}</span> |" for k in neuves]
lignes += ["", f"**{len(modifiees)} clé(s) AMENDÉE(S)** — une phrase qui change de sens est à relire autant qu'une phrase neuve (S-348) :", "", "| clé | français | arabe | arabe AVANT |", "|---|---|---|---|"]
lignes += [f"| `{k}` | {apres_fr[k]} | <span dir=\"rtl\" lang=\"ar\">{apres_ar[k]}</span> | <span dir=\"rtl\" lang=\"ar\">{avant[k]}</span> |" for k in modifiees]
open(sys.argv[1], "w", encoding="utf-8", newline="\n").write("\n".join(lignes) + "\n")
print(f"{len(neuves)} neuves · {len(retirees)} retirées · {len(modifiees)} modifiées (attendu 5 · 0 · 1 : la phrase de lecture du Calendrier est AMENDÉE) → {sys.argv[1]}")
