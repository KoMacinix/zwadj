#!/usr/bin/env python
"""D382 — PIÈCE (D291), jamais un instrument promu : ce que couteraient DEUX règles de voisinage que la consigne (R-2)
ne demande PAS, mesurées sur les cinq plages closes pour informer la question due à Ko. N'exécute aucune campagne,
ne modifie aucun fichier. Relit les attendus de `mesure-avant.py` (une seule liste).
Règles : « dossier » = une campagne est retenue si un fichier modifié par la plage est dans le MÊME DOSSIER qu'un
fichier qu'elle cite ; « frère » = un fichier modifié `X.test.tsx` / `X.spec.ts` / `X.int-spec.ts` retient les
campagnes qui citent `X.tsx` / `X.ts`. Fichiers `.md` et `docs/` exclus des modifiés (ils ne sont cités par aucune campagne).
Usage : python docs/preuves/D382/outils/mesure-voisinage.py --sortie docs/preuves/D382/mesure-apres/voisinage.txt
"""
import importlib.util, io, os, re, sys, subprocess
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
if not os.path.isfile("pnpm-workspace.yaml"):
    print("✗ À LANCER DEPUIS LA RACINE"); sys.exit(2)
def charger(nom, chemin):
    s = importlib.util.spec_from_file_location(nom, chemin); m = importlib.util.module_from_spec(s); s.loader.exec_module(m); return m
lc = charger("lc", "neutralisation/lancer-campagnes.py")
av = charger("av", "docs/preuves/D382/outils/mesure-avant.py")
def diff(a, b):
    r = subprocess.run(["git", "diff", "--name-only", "--no-renames", a, b], capture_output=True, text=True, encoding="utf-8")
    return {l.replace("\\", "/") for l in r.stdout.splitlines() if l.strip()}
nm = lambda p: os.path.basename(p)[len("neutralize-"):-3]
frere = lambda f: re.sub(r"\.(test|spec|int-spec)\.(tsx?)$", r".\2", f)
camps = lc.campagnes()
lus = {p: lc.fichiers_lus(p) for p in camps}
hs = {p: lc.fichiers_lus_hors_soi(p) for p in camps}
# calibration : le frère de `a.test.tsx` est `a.tsx` ; le frère de `a.tsx` est `a.tsx`
assert frere("x/a.test.tsx") == "x/a.tsx" and frere("x/a.tsx") == "x/a.tsx" and frere("x/a.int-spec.ts") == "x/a.ts", "calibration frère"
sortie = sys.argv[sys.argv.index("--sortie") + 1]
log = []
for l in av.git("log", "--first-parent", "--reverse", "--format=%H%x09%s").splitlines():
    h, _, s = l.partition("\t"); m = re.match(r"^[a-z]+\(rang-(\d+)\):", s)
    if m: log.append((int(m.group(1)), h))
out = ["D382 — ce que coûteraient deux règles de voisinage (NON demandées par R-2, NON adoptées), sur les cinq plages",
       f"campagnes lues : {len(camps)} ; règle exacte = celle de l'outil corrigé (chaînes citées + suffixes + script)", ""]
for rang in (79, 80, 81, 82, 83):
    cs = [h for r, h in log if r == rang]
    a = av.git("rev-parse", cs[0] + "^").strip(); b = cs[-1]
    att = set(av.ATTENDUS[rang][1]) if rang != 80 else {"fc6", "r32"}
    ch = {f for f in diff(a, b) if not f.endswith(".md") and not f.startswith("docs/")}
    dirs = {os.path.dirname(f) for f in ch}
    ex = {nm(p) for p in camps if lus[p] & ch}
    vo = {nm(p) for p in camps if any(os.path.dirname(f) in dirs for f in hs[p])}
    fr = {nm(p) for p in camps if any(frere(c) in {frere(x) for x in lus[p]} for c in ch)}
    out.append(f"== Rang {rang} — {len(ch)} fichiers modifiés hors .md et docs/ ; attendu {sorted(att)}")
    out.append(f"   exacte : {len(ex)} retenue(s) ; manque {sorted(att - ex)} ; en plus {sorted(ex - att)}")
    out.append(f"   exacte + dossier : {len(ex | vo)} retenue(s) ; manque {sorted(att - (ex | vo))} ; en plus {len((ex | vo) - att)}")
    out.append(f"   exacte + frère   : {len(ex | fr)} retenue(s) ; manque {sorted(att - (ex | fr))} ; en plus {sorted((ex | fr) - att)}")
    out.append("")
io.open(sortie, "w", encoding="utf-8", newline="\n").write("\n".join(out) + "\n")
print("\n".join(out[-6:]))
