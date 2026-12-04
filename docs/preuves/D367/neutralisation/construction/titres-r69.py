# D367 — pose dans r69-cibles.py les titres RELEVÉS à la découverte ; chaque dictionnaire « ? » est remplacé, dans l'ordre des cibles, avec compte asserté.
import re, sys
S = sys.argv[1]
R1 = "R-1 « Accepter » refusé (période bloquée)"
R2 = "R-2 « Accepter » refusé (créneau déjà pris)"
R5 = "R-5 le message est ANNONCÉ"
R7 = "R-7 le geste suivant sur la demande efface son message AU CLIC"
R8 = "R-8 un geste RÉUSSI ensuite"
R9 = "R-9 un geste sur une AUTRE demande"
R10 = "R-10 deux demandes refusées"
R11 = "R-11 une demande qui QUITTE la liste"
R12 = "R-12 le message suit la LANGUE"
R13 = "R-13 une ligne estompée"
R14 = "R-14 une relecture qui ÉCHOUE"
R15 = "R-15 sur « Demandes »"
G1 = "G-1 le refus de CAPACITÉ (D362) garde son comportement"
E1 = "⛔ E-1 — « Accepter » refusé"
E2 = "⛔ E-2 — le geste suivant"
T = {
 "M-1": {"pro": R1, "pro#2": R14}, "M-2": {"pro": R2}, "M-3": {"pro": R7, "pro#2": R8}, "M-4": {"pro": R9, "pro#2": R10},
 "M-5": {"pro": R11, "pro#2": R15}, "M-6": {"pro": R15}, "M-7": {"pro": R5}, "M-8": {"pro": R12}, "M-9": {"pro": R13}, "M-10": {"pro": G1},
 "P-1": {"partition": "la partition est ÉTANCHE"},
 "X-1": {"e2e-r69": E1, "e2e-r69#2": E2}, "X-2": {"e2e-r69": E2},
}
p = S + "/r69-cibles.py"
t = open(p, encoding="utf-8").read()
blocs = re.split(r'(?m)^(?=cible\(")', t)
vus = []
for i, b in enumerate(blocs):
    m = re.match(r'cible\("([A-Z]-\d+)\.', b)
    if not m: continue
    nom = m.group(1); vus.append(nom)
    d = re.findall(r'\{"[a-z0-9#-]+": "\?"(?:, "[a-z0-9#-]+": "\?")*\}', b)
    assert len(d) == 1, (nom, d)
    cles = re.findall(r'"([a-z0-9#-]+)": "\?"', d[0])
    assert cles == list(T[nom]), (nom, cles, list(T[nom]))
    neuf = "{" + ", ".join(f'"{k}": {v!r}' if '"' in v else f'"{k}": "{v}"' for k, v in T[nom].items()) + "}"
    blocs[i] = b.replace(d[0], neuf)
assert sorted(vus) == sorted(T), (vus,)
t = "".join(blocs)
reste = len(re.findall(r'": "\?"', t))
open(p, "w", encoding="utf-8", newline="").write(t)
print(f"{len(vus)} cibles titrées (attendu {len(T)}) · titres « ? » restants {reste} (attendu 0)")
