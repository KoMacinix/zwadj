#!/usr/bin/env python3
"""D373 — SONDE DU CACHE de `contextes_de()` : une PIÈCE (le rouge d'avant le code), jamais un instrument.

Usage, depuis la RACINE du monorepo (le module chargé l'exige) :
    python3 docs/preuves/D373/outils/sonde-cache.py <chemin d'une version de audit-secrets.py>

Elle charge la version donnée, remplace `subprocess.run` par une enveloppe qui COMPTE les appels
`git grep` et les laisse passer, puis appelle `contextes_de()` sur une pièce FICTIVE, en mémoire,
qui porte deux fois la même valeur. Deux verdicts, chacun par `assert` (le rouge se LIT : AssertionError) :
  bras 1 : deux lignes de contexte, identiques au numéro de ligne près, et UNE recherche lancée ;
  bras 2 : la valeur rend au moins un fichier suivi hors docs/preuves/ (la recherche a eu lieu).
Rien n'est écrit sur le disque. Code de sortie : 0 = les deux bras passent, 1 = au moins un rouge.
"""
import importlib.util
import re
import subprocess
import sys
import traceback

chemin = sys.argv[1]
spec = importlib.util.spec_from_file_location("audit_sonde", chemin)
mod = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)
print(f"version chargée : {chemin}")
print(f"python : {sys.executable} {sys.version.split()[0]}")

vrai_run = subprocess.run
appels = []


def run_compte(cmd, *a, **k):
    if list(cmd[:2]) == ["git", "grep"]:
        appels.append(cmd[-1])
    return vrai_run(cmd, *a, **k)


subprocess.run = run_compte
if hasattr(mod, "_RECHERCHES"):
    mod._RECHERCHES.clear()

VALEUR = "pnpm-workspace.yaml"
texte = "\n".join(["access_" + "tok" + "en = " + VALEUR] * 2)
lignes = mod.contextes_de("docs/preuves/D000-sonde/piece.txt", texte, "jeton", mod.MOTIFS["jeton"])
print(f"lignes de contexte : {len(lignes)} · recherches git grep lancées : {len(appels)}")
for l in lignes:
    print("  " + l.replace("\n", "\n  "))

rouges = 0
sans_numero = {re.sub(r":\d+ : ", ": ", l) for l in lignes}
try:
    assert len(lignes) == 2, f"{len(lignes)} ligne(s) de contexte (attendu 2)"
    assert len(sans_numero) == 1, f"les deux lignes diffèrent au-delà du numéro de ligne ({len(sans_numero)} formes)"
    assert len(appels) == 1, f"{len(appels)} recherches lancées pour une même valeur présente deux fois (attendu 1)"
    print("bras 1 : VERT")
except AssertionError:
    rouges += 1
    print("bras 1 : ROUGE")
    traceback.print_exc(limit=0, file=sys.stdout)

m = re.search(r"presente dans (\d+) fichier", lignes[0]) if lignes else None
try:
    assert m is not None, "aucune ligne « valeur deja presente dans N fichier(s) »"
    assert int(m.group(1)) >= 1, f"{m.group(1)} fichier suivi hors preuves (attendu ≥ 1)"
    print(f"bras 2 : VERT ({m.group(1)} fichier(s))")
except AssertionError:
    rouges += 1
    print("bras 2 : ROUGE")
    traceback.print_exc(limit=0, file=sys.stdout)

print(f"bilan : {rouges} bras rouge(s) sur 2")
sys.exit(1 if rouges else 0)
