#!/usr/bin/env python3
"""D369 — (copie de `docs/preuves/D368/outils/chercher-temporaires.py` ; changent : cette phrase et le dossier parcouru, `docs/preuves/D369/` ; rien d'autre — l'erreur sur sa propre valeur d'essai reste, R-7 la met au backlog) AUCUN mot de passe temporaire dans une pièce (consigne, § 3). Un temporaire du serveur : EXACTEMENT douze caractères de l'alphabet public `ABCDEFGHJKMNPQRSTUVWXYZ23456789` (`staff-temporary-password.ts`),
avec au moins une lettre ET un chiffre. Cherche cette forme, isolée, dans chaque fichier de `docs/preuves/D369/` et dans les journaux passés en arguments ; liste les valeurs DISTINCTES trouvées, masquées sauf les
constantes de test du dépôt (`FAKE_TEMPORARIES`, publiques). Calibré à deux bras. Usage, depuis la RACINE : python -I -X utf8 chercher-temporaires.py [autres fichiers...]   — PIÈCE (D291)."""
import os
import re
import sys

sys.stdout.reconfigure(encoding="utf-8")
ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"
FORME = re.compile(rf"(?<![A-Za-z0-9])[{ALPHABET}]{{12}}(?![A-Za-z0-9])")
CONSTANTES = {"KQ7WM3HPZT4C", "NB5RD8JYQF2M", "VX3GH6SMAE9U"}


def chercher(texte: str) -> list[str]:
    return [m for m in FORME.findall(texte) if any(c.isdigit() for c in m) and any(c.isalpha() for c in m)]


positif = chercher("x HJ7KMNPQ2RST y")
negatif = chercher("ABCDEFGHJKMN 234567892345 abc123def456 HJ7KMNPQ2RSTU")
print(f"calibration : positif {len(positif)} (attendu 1) ; négatif {len(negatif)} (attendu 0)")
if len(positif) != 1 or negatif:
    raise SystemExit("✗ ABANDON : calibration manquée")
fichiers = [os.path.join(r, f) for r, _, fs in os.walk("docs/preuves/D369") for f in fs] + sys.argv[1:]
lus = octets = 0
trouves: dict[str, list[str]] = {}
for f in fichiers:
    if os.path.basename(f).startswith("audit-secrets-"):
        continue
    t = open(f, encoding="utf-8", errors="replace").read()
    lus += 1
    octets += len(t)
    for v in chercher(t):
        trouves.setdefault(v, []).append(f)
inconnus = {v: fs for v, fs in trouves.items() if v not in CONSTANTES}
print(f"parcouru : {lus} fichiers, {octets} caractères (les sorties d'audit scellées exclues, elles ne recopient que des lignes déjà lues)")
print(f"constantes de TEST du dépôt vues : {sorted(set(trouves) & CONSTANTES)}")
print(f"autres valeurs de la forme : {len(inconnus)} (attendu 0)")
for v, fs in inconnus.items():
    print(f"  <{v[:2]}…{v[-1]}> dans {sorted(set(fs))[:4]}")
sys.exit(1 if inconnus else 0)
