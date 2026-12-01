"""D362 — contre-mesure INDÉPENDANTE de l'audit : sur les fichiers nommés, aucune suite de forme JWT, aucune suite de 43 caractères base64url mêlant minuscules, majuscules et chiffres (la forme des jetons),
aucune occurrence du nom d'utilisateur du poste. Calibrée sur quatre bras à chaque lancement (ABANDON si un bras manque). N'imprime aucune valeur. Usage : python -I -X utf8 contre-mesure.py <fichier>…"""
import os
import re
import sys

for flux in (sys.stdout, sys.stderr):
    flux.reconfigure(encoding="utf-8", errors="replace")
JWT = re.compile(r"eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}")
SUITE = re.compile(r"(?<![A-Za-z0-9_-])[A-Za-z0-9_-]{43}(?![A-Za-z0-9_-])")


def jetons(texte: str) -> int:
    return sum(1 for s in SUITE.findall(texte) if re.search(r"[a-z]", s) and re.search(r"[A-Z]", s) and re.search(r"\d", s))


nom = os.environ.get("USERNAME", "")
if len(nom) < 3:
    raise SystemExit("✗ ABANDON : nom d'utilisateur illisible")
faux_jeton = "aB3" + "x" * 40
faux_jwt = "eyJ" + "a" * 12 + "." + "b" * 12 + "." + "c" * 12
bras = [
    ("jeton positif", jetons(f"token={faux_jeton} ") == 1),
    ("jeton négatif (44 car.)", jetons(f"token={faux_jeton}z ") == 0),
    ("jwt positif", len(JWT.findall(faux_jwt)) == 1),
    ("utilisateur positif", f"C:/Users/{nom}/x".lower().count(nom.lower()) == 1),
]
for libelle, ok in bras:
    print(f"  calibration {'✓' if ok else '✗'} {libelle}")
if not all(ok for _, ok in bras):
    raise SystemExit("✗ ABANDON : calibration manquée")
total_lignes = total_jwt = total_jetons = total_nom = 0
for chemin in sys.argv[1:]:
    texte = open(chemin, "rb").read().decode("utf-8", errors="replace")
    a, b, c = len(JWT.findall(texte)), jetons(texte), texte.lower().count(nom.lower())
    total_lignes += texte.count("\n")
    total_jwt, total_jetons, total_nom = total_jwt + a, total_jetons + b, total_nom + c
    if a or b or c:
        print(f"  ✗ {chemin} : jwt {a} · jeton {b} · nom {c}")
print(f"parcouru : {len(sys.argv) - 1} fichiers, {total_lignes} lignes · JWT {total_jwt} · jetons {total_jetons} · nom d'utilisateur {total_nom} (attendu 0 · 0 · 0)")
