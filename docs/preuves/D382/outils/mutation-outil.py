#!/usr/bin/env python
"""D382 — PIÈCE (D291), jamais un instrument promu : R-3 (4) du rang 84 — « une mutation de l'outil (la plage ignorée)
fait échouer la calibration ». Joue la calibration (`neutralisation/calibrer-lancer-campagnes.py`) sur des COPIES
mutées de l'outil, jamais sur l'arbre : AUCUN fichier du dépôt n'est modifié, donc rien à restaurer — la preuve de
non-modification est l'empreinte de l'outil de l'arbre avant et après (imprimée).
Chaque mutation assure son nombre d'occurrences AVANT de remplacer et relit son marqueur APRÈS (exigence des harnais) ;
la forme de la preuve est « ancre 1 → 0 ET marqueur 0 → 1 » (D286) : ici la mutation est une SUBSTITUTION.
Chaque mutation est jouée et LUE : la calibration doit sortir 1 (jamais 2, qui serait une calibration qui ne se monte pas),
et la ligne `✗` des bras manqués est imprimée. Un témoin non muté (sortie 0, 19 bras tenus) est joué d'abord.
Usage : python docs/preuves/D382/outils/mutation-outil.py --sortie docs/preuves/D382/mesure-apres/mutations.txt
"""
import hashlib, io, os, re, subprocess, sys, tempfile
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
if not os.path.isfile("pnpm-workspace.yaml"):
    print("✗ À LANCER DEPUIS LA RACINE"); sys.exit(2)
OUTIL = "neutralisation/lancer-campagnes.py"
MUTATIONS = [
    ("M1 la plage est ignorée (R-3 (4))", "        dans_plage = fichiers_plage(plage) if plage else set()\n", "        dans_plage = set()\n"),
    ("M2 les `.py` ne sont plus retenus", "mjs|py))['\"]", "mjs))['\"]"),
    ("M3 le rapprochement par suffixe est retiré", "            res |= set(suffixes().get(c, ()))\n", "            pass\n"),
    ("M4 le script de la campagne n'est plus compté parmi ses fichiers lus", "    res.add(norm(script))\n", "    pass\n"),
    ("M5 « exactement un `..` est attendu » n'est plus vérifié (`--plage` sans `..`)", "    if valeur.count(\"..\") != 1:\n", "    if False:\n"),
    ("M6 l'arbre n'est plus lu (sans option, plus rien)", "        arbre = modifies()\n", "        arbre = set()\n"),
]
# MUTATION ÉQUIVALENTE, retirée par écrit : la garde explicite `A...B` est REDONDANTE avec le contrôle de borne. Posée à
# `if False:`, `A...B` se coupe en `A` et `.B` ; `.B` n'est jamais un commit (un nom de référence ne commence pas par « . »),
# donc le refus (sortie 2) subsiste. La preuve est le témoin ci-dessous : la calibration tient ses 19 bras, y compris celui des
# trois points. La garde reste dans l'outil pour son MESSAGE (« ce n'est pas le diff des deux bouts »), pas pour son effet.
EQUIVALENTE = ("E-5 `A...B` : la garde explicite retirée", "    if \"...\" in valeur:\n", "    if False:\n")
def sha(p): return hashlib.sha256(io.open(p, "rb").read()).hexdigest()
def jouer(chemin):
    r = subprocess.run([sys.executable, "neutralisation/calibrer-lancer-campagnes.py", chemin], capture_output=True, text=True, encoding="utf-8", errors="replace")
    s = (r.stdout or "") + (r.stderr or "")
    manques = [l.strip() for l in s.splitlines() if l.startswith("  ✗")]
    bilan = [l for l in s.splitlines() if l.startswith("CALIBRATION")]
    return r.returncode, manques, (bilan[0] if bilan else "(aucun bilan imprimé)")
src = io.open(OUTIL, encoding="utf-8", newline="").read().replace("\r\n", "\n")
avant = sha(OUTIL)
d = tempfile.mkdtemp(prefix="d382-mut-")
out = ["D382 — R-3 (4) : la calibration jouée sur des COPIES mutées de l'outil (l'arbre n'est jamais modifié)",
       f"outil de l'arbre, sha256 avant : {avant}", ""]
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
    for l in m[:4]: out.append("     " + l[:150])
nom, ancre, rempl = EQUIVALENTE
assert src.count(ancre) == 1, "équivalente : ancre"
chemin = os.path.join(d, "e5.py"); io.open(chemin, "w", encoding="utf-8", newline="\n").write(src.replace(ancre, rempl))
c, m, b = jouer(chemin)
out.append(f"{nom} : ancre 1 → 0 · sortie {c} (attendu 0 : ÉQUIVALENTE) · {b} · {'ÉQUIVALENCE PROUVÉE (le refus subsiste par le contrôle de borne) — mutation RETIRÉE' if c == 0 else 'N EST PAS ÉQUIVALENTE : à traiter'}")
equiv_ok = (c == 0)
out += ["", f"outil de l'arbre, sha256 après : {sha(OUTIL)} ({'identique' if sha(OUTIL) == avant else 'DIFFÉRENT'})",
        f"BILAN : {morsures} mutation(s) sur {len(MUTATIONS)} font rougir la calibration (attendu {len(MUTATIONS)} sur {len(MUTATIONS)})"]
sortie = sys.argv[sys.argv.index("--sortie") + 1]
io.open(sortie, "w", encoding="utf-8", newline="\n").write("\n".join(out) + "\n")
print("\n".join(out[-3:]))
sys.exit(0 if morsures == len(MUTATIONS) and equiv_ok and sha(OUTIL) == avant else 1)
