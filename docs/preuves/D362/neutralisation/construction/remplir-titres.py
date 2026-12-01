"""D362 — remplace, dans `r64-cibles.py`, chaque `A_DECOUVRIR` par le TITRE RELEVÉ par la découverte (`R64_DECOUVERTE=1`) : une sous-chaîne du titre d'un test qui rougit EN ASSERTION sous la cible, relue dans le
journal ENTIER de cette cible (`.neutralisation-journaux/r64/<cible>-<mesure>.log`) par le lecteur `echecs_de` du harnais lui-même — jamais écrite de mémoire. Choix : le premier test en échec dont la première ligne
est une `AssertionError`, sauf préférence écrite dans PREFERENCES (une sous-chaîne qui doit désigner UN titre en échec) ; la sous-chaîne retenue est la queue du titre (un segment, ou plus si le dernier est court),
rallongée jusqu'à ne désigner que des titres EN ÉCHEC de cette mesure. Le script imprime chaque choix pour relecture et ARRÊTE sans écrire si une mesure n'a aucun échec en assertion.
Usage, depuis la RACINE : python3 -X utf8 remplir-titres.py <r64-cibles.py>   — PIÈCE (D291)."""
import glob
import importlib.util
import io
import json
import os
import re
import sys

for flux in (sys.stdout, sys.stderr):
    flux.reconfigure(encoding="utf-8", errors="replace")

# préférences : (cible, mesure) → sous-chaîne qui désigne le test le plus proche du défaut (remplie après relecture du premier choix)
PREFERENCES: dict[tuple[str, str], str] = {}
if len(sys.argv) > 2:
    PREFERENCES = {(c, m): v for c, m, v in json.load(open(sys.argv[2], encoding="utf-8"))}

spec = importlib.util.spec_from_file_location("h", "neutralisation/neutralize-r64.py")
h = importlib.util.module_from_spec(spec)
spec.loader.exec_module(h)

choix: dict[str, dict[str, str]] = {}
mesures = manques = 0
for c in h.CIBLES:
    cid = c["libelle"].split(".")[0]
    for cle, titre in c["mesures"].items():
        if titre != h.A_DECOUVRIR:
            continue
        mesures += 1
        journal = os.path.join(h.JOURNAUX, f"{cid}-{h._mesure_de(cle)}.log")
        sortie = io.open(journal, encoding="utf-8").read()
        echecs = h.echecs_de(sortie)
        assertions = [t for t, m in echecs if m.startswith("AssertionError")]
        voulu = PREFERENCES.get((cid, cle))
        if voulu:
            assertions = [t for t in assertions if voulu in t]
        if not assertions:
            manques += 1
            print(f"✗ {cid} [{cle}] : aucun échec en assertion ({len(echecs)} échec(s) lu(s))")
            continue
        entier = assertions[0]
        segments = entier.split(" > ")
        # « refus » et « gestes » portent les MÊMES titres de test sous deux bras (« refus » / « panne », « la table refuse » / « la vraie table ») : le bras entre dans la sous-chaîne.
        k = 2 if h._mesure_de(cle) in ("refus", "gestes") else 1
        while k < len(segments) and len(" > ".join(segments[-k:])) < 25:
            k += 1
        retenu = " > ".join(segments[-k:])
        rouges = {t for t, _ in echecs}
        tous = rouges
        verdict, detail = h.lire(h._mesure_de(cle), sortie, retenu)
        if verdict != "MORD":
            manques += 1
            print(f"✗ {cid} [{cle}] : le lecteur du harnais rend {verdict} sur « {retenu} » — {detail}")
            continue
        choix.setdefault(cid, {})[cle] = retenu
        print(f"{cid:5} [{cle:9}] ({len(assertions)}/{len(echecs)}) {retenu[:170]}")

print(f"mesures à remplir : {mesures} · remplies : {sum(len(v) for v in choix.values())} · manques : {manques} (attendu 0)")
if manques:
    raise SystemExit("✗ ARRÊT : rien n'est écrit")

chemin = sys.argv[1]
lignes = open(chemin, "rb").read().decode("utf-8").split("\n")
courant = None
remplies = 0
for i, ligne in enumerate(lignes):
    m = re.match(r'cible\("([A-Z]-\d+)\.', ligne)
    if m:
        courant = m.group(1)
    if "A_DECOUVRIR" in ligne and "{" in ligne and courant in choix:
        nouveau = "{" + ", ".join(f"{json.dumps(k)}: {json.dumps(v, ensure_ascii=False)}" for k, v in choix[courant].items()) + "}"
        lignes[i], n = re.subn(r"\{[^{}]*A_DECOUVRIR[^{}]*\}", lambda _m: nouveau, ligne)
        if n != 1:
            raise SystemExit(f"✗ ARRÊT : {courant}, {n} dictionnaire(s) remplacé(s)")
        remplies += 1
reste = sum(1 for l in lignes if "A_DECOUVRIR" in l and "{" in l)
print(f"cibles remplies : {remplies} (attendu {len(choix)}) · A_DECOUVRIR restants dans une cible : {reste} (attendu 0)")
if remplies != len(choix) or reste:
    raise SystemExit("✗ ARRÊT : rien n'est écrit")
open(chemin, "wb").write("\n".join(lignes).encode("utf-8"))
print("écrit")
