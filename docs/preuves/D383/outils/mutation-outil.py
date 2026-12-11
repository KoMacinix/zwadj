#!/usr/bin/env python
"""D383 — PIÈCE (D291), jamais un instrument promu : R-3 (3) du rang 85 — « une mutation de l'outil (le niveau « mesure »
retiré) fait échouer la calibration ». Joue la calibration (`neutralisation/calibrer-lancer-campagnes.py`) sur des COPIES
mutées de l'outil, jamais sur l'arbre : AUCUN fichier du dépôt n'est modifié (empreinte avant/après imprimée).
Chaque mutation assure son nombre d'occurrences AVANT de remplacer et relit son marqueur APRÈS ; la forme de la preuve est
« ancre 1 → 0 ET marqueur 0 → 1 » (D286 : substitutions). La calibration doit sortir 1 (jamais 2 : calibration non montée) et
la ligne `✗` des bras manqués est imprimée. Un témoin non muté (sortie 0, 24 bras) est joué d'abord.
Usage : python docs/preuves/D383/outils/mutation-outil.py --sortie docs/preuves/D383/mesure-apres/mutations.txt"""
import hashlib, io, os, subprocess, sys, tempfile
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
if not os.path.isfile("pnpm-workspace.yaml"):
    print("✗ À LANCER DEPUIS LA RACINE"); sys.exit(2)
OUTIL = "neutralisation/lancer-campagnes.py"
MUTATIONS = [
    ("M1 le niveau « mesure » est retiré (R-3 (3))", "    res = fichiers_directs(script) | set(cites_par_les_mesures(script))\n", "    res = fichiers_directs(script)\n"),
    ("M2 la reconnaissance d'une mesure ne reconnaît plus rien", 'MESURE = re.compile(r"(?:\\.test\\.tsx?|', 'MESURE = re.compile(r"(?:\\.zzz\\.tsx?|'),
    ("M3 ce que cite une CIBLE (un fichier qui n'est pas une mesure) est lu aussi", "if MESURE.search(f)):\n", "if f):\n"),
    ("M4 les noms nus sont rapprochés au second niveau", '                if "/" not in norm(c):\n                    continue\n', "                if False:\n                    continue\n"),
    ("M5 le troisième niveau est lu (les fichiers cités sont lus à leur tour)",
     "sorted(f for f in fichiers_directs(script) if MESURE.search(f))",
     "sorted(f for f in (fichiers_directs(script) | {t for d in fichiers_directs(script) if MESURE.search(d) for c in CHEMIN.findall(io.open(d, encoding='utf-8', errors='replace').read()) if '/' in c for t in resoudre(c)}))"),
    ("M6 la sortie ne dit plus « cité par <la mesure> »", '                print(f"      {c}  (cité par {via[c]})")\n', '                print(f"      {c}")\n'),
]
def sha(p): return hashlib.sha256(io.open(p, "rb").read()).hexdigest()
def jouer(chemin):
    r = subprocess.run([sys.executable, "neutralisation/calibrer-lancer-campagnes.py", chemin], capture_output=True, text=True, encoding="utf-8", errors="replace")
    s = (r.stdout or "") + (r.stderr or "")
    manques = [l.strip() for l in s.splitlines() if l.startswith("  ✗")]
    bilan = [l for l in s.splitlines() if l.startswith("CALIBRATION")]
    return r.returncode, manques, (bilan[0] if bilan else "(aucun bilan imprimé)")
src = io.open(OUTIL, encoding="utf-8", newline="").read().replace("\r\n", "\n")
avant = sha(OUTIL)
d = tempfile.mkdtemp(prefix="d383-mut-")
out = ["D383 — R-3 (3) : la calibration jouée sur des COPIES mutées de l'outil (l'arbre n'est jamais modifié)", f"outil de l'arbre, sha256 avant : {avant}", ""]
tem = os.path.join(d, "temoin.py"); io.open(tem, "w", encoding="utf-8", newline="\n").write(src)
c, m, b = jouer(tem)
out.append(f"TÉMOIN non muté : sortie {c} (attendu 0) · {b}")
assert c == 0, "le témoin non muté doit tenir tous ses bras"
morsures = 0
for nom, ancre, rempl in MUTATIONS:
    n = src.count(ancre)
    assert n == 1, f"{nom} : {n} occurrence(s) de l'ancre (attendu 1)"
    mute = src.replace(ancre, rempl)
    assert mute.count(ancre) == 0 and mute != src and mute.count(rempl) >= 1, f"{nom} : mutation non posée"
    chemin = os.path.join(d, nom.split()[0].lower() + ".py")
    io.open(chemin, "w", encoding="utf-8", newline="\n").write(mute)
    c, m, b = jouer(chemin)
    mord = (c == 1 and len(m) > 0)
    morsures += 1 if mord else 0
    out.append(f"{nom} : ancre 1 → 0 · sortie {c} (attendu 1) · {len(m)} bras manqué(s) · {'MORD' if mord else 'MUETTE OU CALIBRATION NON MONTÉE'}")
    for l in m[:4]: out.append("     " + l[:170])
out += ["", f"outil de l'arbre, sha256 après : {sha(OUTIL)} ({'identique' if sha(OUTIL) == avant else 'DIFFÉRENT'})",
        f"BILAN : {morsures} mutation(s) sur {len(MUTATIONS)} font rougir la calibration (attendu {len(MUTATIONS)} sur {len(MUTATIONS)})"]
sortie = sys.argv[sys.argv.index("--sortie") + 1]
io.open(sortie, "w", encoding="utf-8", newline="\n").write("\n".join(out) + "\n")
print("\n".join(out[-3:]))
sys.exit(0 if morsures == len(MUTATIONS) and sha(OUTIL) == avant else 1)
