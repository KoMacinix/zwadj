#!/usr/bin/env python3
"""D369 — POSE les titres RELEVÉS par la découverte (`docs/preuves/D369/neutralisation/construction/decouverte-1.txt`) sur chaque cible de `r71-cibles.py` : jamais écrits de mémoire. Chaque cible doit recevoir EXACTEMENT
ses clés de mesure, et toutes doivent être titrées, sinon rien n'est écrit. Copie de `docs/preuves/D368/neutralisation/construction/titres-r70.py` (pièce, D291) : changent la table T, le nombre attendu, et le
marqueur à remplacer (`A_DECOUVRIR`, l'identifiant, au lieu de la chaîne « ? »). Usage : python titres-r71.py <r71-cibles.py>   — PIÈCE (D291)."""
import re
import sys

sys.stdout.reconfigure(encoding="utf-8")
p = sys.argv[1]
t = open(p, encoding="utf-8").read()
T: dict[str, dict[str, str]] = {
    "A-1": {"int-logout": "MD-A3, MD-A8 — la session VIVANTE du Manager"},
    "A-2": {"int-logout": "MD-A3, MD-A13, MD-A15 — LE CHEMIN DE ME-15"},
    "A-3": {"int-logout": "MD-A2 — un cookie de membre MAL FORMÉ"},
    "A-4": {"int-logout": "MD-A1 — un compte CLIENT"},
    "A-5": {"logout-pur": "MD-A5 — une session de membre présentée"},
    "A-6": {"logout-pur": "MD-A4 — la fermeture de la session du membre échoue"},
    "A-7": {"logout-pur": "MD-A6 — la révocation du jeton échoue", "int-logout": "MD-A4 — la base REFUSE la fin de la session"},
    "A-8": {"logout-pur": "les DEUX échouent", "int-logout": "MD-A7 — le JOURNAL refuse la ligne"},
    "A-9": {"magasin": "MD-A3, MD-A9, MD-A13 — la fin `LOGOUT`", "int-logout": "MD-A10, MD-A17 — « Quitter ce poste »"},
    "A-10": {"magasin": "MD-A3, MD-A9, MD-A13 — la fin `LOGOUT`", "int-logout": "MD-A9 — INACTIVE au-delà de la limite"},
    "A-11": {"magasin": "MD-A3, MD-A9, MD-A13 — la fin `LOGOUT`", "int-logout": "MD-A9 — au PLAFOND"},
    "A-12": {"magasin": "MD-A7, MD-A8 — une session terminée", "int-logout": "MD-A3, MD-A8 — la session VIVANTE du Manager"},
    "A-13": {"magasin": "MD-A7, MD-A8 — une session terminée", "int-logout": "MD-A3, MD-A8 — la session VIVANTE du Manager"},
    "A-14": {"int-logout": "MD-A12 — D11"},
    "A-15": {"magasin": "MD-A3, MD-A9, MD-A13 — la fin `LOGOUT`"},
    "B-1": {"rotation": "MD-B1, MD-B2, MD-B11 — UNE instruction termine", "int-rotation": "MD-B1 à MD-B4, MD-B12 (rang 71)"},
    "B-2": {"rotation": "MD-B1, MD-B2, MD-B11 — UNE instruction termine", "sources": "rang 59, R-2 — le module de rotation ne NOMME aucun appareil", "int-rotation": "MD-B1 à MD-B4, MD-B12 (rang 71)"},
    "B-3": {"rotation": "MD-B1, MD-B2, MD-B11 — UNE instruction termine", "int-rotation": "MD-B1 à MD-B4, MD-B12 (rang 71)"},
    "B-4": {"rotation": "MD-B6 — le comptage du `--dry-run` porte les MÊMES", "int-rotation": "le résultat dit combien de membres seraient effacés"},
    "B-5": {"rotation": "MD-B8 — des sessions vivantes mais AUCUN état de PIN", "int-rotation": "MD-B8 (rang 71)"},
    "B-6": {"rotation": "MD-B5 — une fin de session REFUSÉE", "int-rotation": "un journal qui REFUSE la ligne"},
    "B-7": {"rotation": "la ligne de journal est d'acteur `SCRIPT`", "int-rotation": "MD-B8 (rang 71)"},
    "B-8": {"rotation": "`--dry-run` : il COMPTE (les membres ET les sessions vivantes", "int-rotation": "le résultat dit combien de membres seraient effacés"},
    "B-9": {"rotation": "MD-B1, MD-B2, MD-B11 — UNE instruction termine", "int-schema": "trois tables, trois énumérations"},
    "B-10": {"int-schema": "trois tables, trois énumérations", "int-migration": "MD-B14 — la migration passe sur la base NON"},
    "B-11": {"int-rotation": "avec le nom de la base, retapé"},
    "B-12": {"sources": "rang 59, R-2 — le module de rotation ne NOMME aucun appareil"},
    "C-1": {"verrou": "C-1 ⛔ MD-C1 — l'INACTIVITÉ"},
    "C-2": {"verrou": "C-1 ⛔ MD-C1 — l'INACTIVITÉ"},
    "D-1": {"verrou": "D-1 ⛔ MD-D1, MD-D4 — l'INACTIVITÉ"},
    "D-2": {"verrou": "D-2 ⛔ MD-D2 — « Verrouiller »"},
    "D-3": {"verrou": "D-5 ⛔ MD-D6 — le temporaire NOTÉ"},
    "D-4": {"verrou": "D-6 MD-D7 — quitter la page"},
    "D-5": {"verrou": "D-7 ⛔ MD-D8 — la phrase part au geste suivant"},
    "D-6": {"verrou": "D-1 ⛔ MD-D1, MD-D4 — l'INACTIVITÉ"},
    "D-7": {"unnoted": "U-1 ⛔ MD-D2 — « Verrouiller »", "verrou": "D-3 ⛔ MD-D3 — le REFUS de session (401)"},
    "D-8": {"unnoted": "U-8 ⛔ MD-D5 — un AUTRE membre prend le poste", "verrou": "D-4 ⛔ MD-D5 — un AUTRE responsable déverrouille"},
    "D-9": {"unnoted": "U-9 ⛔ MD-D8 — la phrase a servi", "verrou": "D-7 ⛔ MD-D8 — la phrase part au geste suivant"},
    "D-10": {"unnoted": "U-10 — un AUTRE compte, ou la couche ÉTEINTE"},
    "D-11": {"verrou": "D-1 ⛔ MD-D1, MD-D4 — l'INACTIVITÉ"},
    "D-12": {"verrou": "D-2 ⛔ MD-D2 — « Verrouiller »"},
    "X-1": {"e2e-r71": "E-1 — (A) ME-15"},
    "X-2": {"e2e-r71": "E-2 — (C) la boîte"},
    "X-3": {"e2e-r71": "E-3 — (D) « Verrouiller » avant d'avoir noté"},
    "X-4": {"e2e-r71": "E-4 — (D) l'INACTIVITÉ couvre l'écran"},
}
ATTENDU = 45
blocs = re.split(r'(?m)^(?=cible\(")', t)
faits = 0
for i, b in enumerate(blocs):
    m = re.match(r'cible\("([A-Z]-\d+)\.', b)
    if not m:
        continue
    ident = m.group(1)
    d = re.search(r'\{("[a-z0-9\-]+(?:#2)?": A_DECOUVRIR(?:, "[a-z0-9\-]+(?:#2)?": A_DECOUVRIR)*)\}', b)
    if d is None:
        raise SystemExit(f"✗ ARRÊT : {ident} sans mesures à titrer")
    cles = re.findall(r'"([a-z0-9\-]+(?:#2)?)": A_DECOUVRIR', d.group(1))
    if ident not in T or set(cles) != set(T[ident]):
        raise SystemExit(f"✗ ARRÊT : {ident} {cles} != {list(T.get(ident, {}))}")
    neuf = "{" + ", ".join(f'"{k}": {T[ident][k]!r}' for k in cles) + "}"
    blocs[i] = b[: d.start()] + neuf + b[d.end():]
    faits += 1
t = "".join(blocs)
restants = len(re.findall(r'": A_DECOUVRIR', t))
print(f"cibles titrées {faits} (attendu {ATTENDU}) ; marqueurs A_DECOUVRIR restants : {restants} (attendu 0)")
if faits != ATTENDU or restants:
    raise SystemExit("✗ ARRÊT")
open(p, "w", encoding="utf-8", newline="\n").write(t)
