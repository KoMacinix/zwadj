# D372 — (copie de docs/preuves/D370/outils/classer-d277.py, seule la marque du lot change) PIÈCE (procédure archivée, jamais promue en instrument, D291) : le CLASSEMENT qui lit la sortie de la passe D277 « après »
# (`docs/preuves/D372/outils/passe-d277.py`). Pour chaque occurrence imprimée (« FICHIER:LIGNE : … »), il lit la ligne dans le fichier d'autorité et la
# range : « D372 » si la ligne porte « D372 » (annotée par ce lot, ou texte neuf du lot), sinon « ANCIENNE », avec la section « ## » au-dessus d'elle
# et si elle est inchangée depuis le départ du lot (`git show <départ>:<fichier>`). Pourquoi : la passe « après » compte PLUS d'occurrences qu'« avant »
# — le texte neuf cite les phrases périmées pour les déclarer périmées —, et un compte qui monte ne se lit pas seul (D290) : chaque occurrence
# ancienne doit tomber dans une catégorie « laissée telle quelle » nommée par la passe, et une occurrence neuve doit être une citation déclarée périmée.
# Lecture seule. Imprime ce qu'il a lu (D290). Usage, depuis la RACINE :
#   python -I -X utf8 docs/preuves/D372/outils/classer-d277.py <sortie de passe-d277.py> <SHA de départ>
import re
import subprocess
import sys

sys.stdout.reconfigure(encoding="utf-8")
sortie = open(sys.argv[1], encoding="utf-8").read().split("\n")
depart = sys.argv[2]
cache: dict = {}
avant: dict = {}


def lignes(f):
    if f not in cache:
        cache[f] = open(f, encoding="utf-8").read().replace("\r\n", "\n").split("\n")
        avant[f] = set(subprocess.run(["git", "show", f"{depart}:{f}"], capture_output=True, text=True, encoding="utf-8").stdout.replace("\r\n", "\n").split("\n"))
    return cache[f]


def section(f, k):
    t = lignes(f)
    for j in range(k - 1, -1, -1):
        if t[j].startswith("## "):
            return t[j][:110]
    return "(aucune)"


motif = None
total = {"D372": 0, "ANCIENNE": 0}
anciennes = []
for l in sortie:
    if l.startswith("■ "):
        motif = l[2:].split(" — ")[0]
        continue
    m = re.match(r"^\s+(\S+\.md):(\d+) : ", l)
    if not m:
        continue
    f, k = m.group(1), int(m.group(2))
    texte = lignes(f)[k - 1]
    if "D372" in texte:
        total["D372"] += 1
    else:
        total["ANCIENNE"] += 1
        anciennes.append((motif, f, k, texte in avant[f], section(f, k)))
print(f"occurrences lues : {sum(total.values())} · portant D372 : {total['D372']} · anciennes : {total['ANCIENNE']}")
for mo, f, k, inchangee, sec in anciennes:
    print(f"   [{mo}] {f}:{k} · inchangée depuis {depart} : {inchangee} · section « {sec} »")
