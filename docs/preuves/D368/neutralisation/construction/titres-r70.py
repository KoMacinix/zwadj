#!/usr/bin/env python3
"""D368 — POSE les titres RELEVÉS par la découverte sur chaque cible de `r70-cibles.py` (jamais écrits de mémoire : `docs/preuves/D368/neutralisation/construction/decouverte.txt`). Chaque cible doit recevoir exactement ses
clés de mesure, et les 45 doivent être titrées, sinon rien n'est écrit. Usage : python titres-r70.py <r70-cibles.py>   — PIÈCE (D291)."""
import re
import sys

sys.stdout.reconfigure(encoding="utf-8")
p = sys.argv[1]
t = open(p, encoding="utf-8").read()
T = {
    "S-1": {"source": "UN SEUL fichier de production lit `.temporaryPassword`", "source#2": "ni le fournisseur, ni la logique pure"},
    "S-2": {"membres": "C-5 ⛔ R-2 : tant qu'il est affiché"},
    "S-3": {"membres": "C-3 ⛔ après « Je l'ai noté »", "gardes": "staff/staff-members-section.tsx n'écrit dans aucun stockage"},
    "S-4": {"membres": "C-5 ⛔ R-2 : tant qu'il est affiché", "source": "la section ne journalise rien"},
    "S-5": {"membres": "C-3 ⛔ après « Je l'ai noté »"},
    "S-6": {"membres": "C-4 ⛔ la page quittée"},
    "S-7": {"pur": "même si le serveur glissait le secret DANS le membre"},
    "S-8": {"pur": "un mot de passe vide : refusée"},
    "S-9": {"membres": "I-2 ⛔ confirmer"},
    "V-1": {"membres": "V-1 ⛔ le MÊME responsable"},
    "V-2": {"membres": "V-1 ⛔ le MÊME responsable"},
    "V-3": {"membres": "V-3 ⛔ la boîte de confirmation"},
    "V-4": {"membres": "V-4 « Changer mon mot de passe »"},
    "L-1": {"membres": "L-1 ⛔ les QUATRE états"},
    "L-2": {"membres": "L-2 ⛔ la dernière connexion"},
    "L-3": {"membres": "C-2 ⛔ créer"},
    "L-4": {"membres": "L-3 ⛔ sur MA ligne", "pur": "MA ligne : le changement de mot de passe"},
    "L-5": {"membres": "L-3 ⛔ sur MA ligne", "pur": "un autre membre : les gestes"},
    "L-6": {"pur": "sans identifiant de soi"},
    "L-7": {"pur": "une ligne nulle parmi des bonnes"},
    "L-8": {"membres": "L-8 ⛔ une liste MAL FORMÉE"},
    "L-9": {"membres": "L-6 ⛔ une PANNE de lecture", "membres#2": "L-7 ⛔ un 403 de CAPACITÉ à la lecture"},
    "L-10": {"membres": "L-4 un EMPLOYÉ ne voit rien"},
    "C-1": {"membres": "C-1 le formulaire n'apparaît"},
    "C-2": {"membres": "C-1 le formulaire n'apparaît"},
    "C-3": {"membres": "C-2 ⛔ créer"},
    "C-4": {"membres": "C-7 ⛔ un second envoi"},
    "C-5": {"membres": "C-6 ⛔ nom déjà pris"},
    "C-6": {"membres": "C-9 ⛔ un 403 de capacité à la création"},
    "G-1": {"membres": "I-1 ⛔ « Réinitialiser » ouvre"},
    "G-2": {"membres": "D-1 ⛔ la boîte dit"},
    "G-3": {"membres": "D-1 ⛔ la boîte dit"},
    "G-4": {"membres": "F-6 ⛔ pendant qu'un geste"},
    "G-5": {"membres": "I-3 ⛔ un membre désactivé AILLEURS"},
    "F-1": {"membres": "F-1 ⛔ il survit à la relecture"},
    "F-2": {"membres": "F-2 ⛔ un geste sur une AUTRE ligne"},
    "F-3": {"membres": "F-3 ⛔ 429"},
    "F-4": {"membres": "F-4 ⛔ un 403 de CAPACITÉ reste"},
    "A-1": {"acces": "TOUTE écriture d'un client"},
    "A-2": {"acces": "chaque ligne d'ACTION"},
    "X-1": {"e2e-r70": "E-1 — scénario e"},
    "X-2": {"e2e-r70": "E-1 — scénario e"},
    "X-3": {"e2e-r70": "E-1 — scénario e"},
    "X-4": {"e2e-r70": "E-1 — scénario e", "e2e-r70#2": "E-2 — scénario d"},
    "X-5": {"e2e-r70": "E-1 — scénario e"},
}
blocs = re.split(r'(?m)^(?=cible\(")', t)
faits = 0
for i, b in enumerate(blocs):
    m = re.match(r'cible\("([A-Z]-\d+)\.', b)
    if not m:
        continue
    ident = m.group(1)
    d = re.search(r'\{("[a-z0-9\-]+(?:#2)?": "\?"(?:, "[a-z0-9\-]+(?:#2)?": "\?")*)\}\)', b)
    if d is None:
        raise SystemExit(f"✗ ARRÊT : {ident} sans mesures à titrer")
    cles = re.findall(r'"([a-z0-9\-]+(?:#2)?)": "\?"', d.group(1))
    if set(cles) != set(T[ident]):
        raise SystemExit(f"✗ ARRÊT : {ident} {cles} != {list(T[ident])}")
    neuf = "{" + ", ".join(f'"{k}": {T[ident][k]!r}' for k in cles) + "})"
    blocs[i] = b[: d.start()] + neuf + b[d.end():]
    faits += 1
t = "".join(blocs)
restants = len(re.findall(r'": "\?"', t))
print(f"cibles titrées {faits} (attendu 45) ; points d'interrogation restants : {restants} (attendu 0)")
if faits != 45 or restants:
    raise SystemExit("✗ ARRÊT")
open(p, "w", encoding="utf-8", newline="\n").write(t)
