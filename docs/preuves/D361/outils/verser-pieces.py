#!/usr/bin/env python3
"""D361 — VERSE une sortie brute (gardée hors dépôt) dans `docs/preuves/D361/` : d'abord les jetons (`docs/preuves/D355/neutralisation/masquer-jetons.py`, rejoué tel quel), puis le nom d'utilisateur du poste
(`docs/preuves/D360/masquage/masquer-utilisateur.py`, rejoué tel quel) ; chacun écrit son en-tête (ce qui a été fait, l'empreinte et la taille de ce qu'il a reçu) et se calibre sur ses deux bras. Puis RELIT la pièce
versée : 0 suite de forme jeton (43 caractères base64url mêlant minuscules, majuscules et chiffres) et 0 occurrence du nom d'utilisateur, comptés et imprimés à côté du nombre de lignes parcourues (D290).
Usage, depuis la RACINE : python3 verser-pieces.py <brut> <pièce versée> <libellé>   — PIÈCE (D291), jamais promue en instrument."""
import os
import re
import subprocess
import sys
import tempfile

for flux in (sys.stdout, sys.stderr):
    flux.reconfigure(encoding="utf-8", errors="replace")

brut, verse, libelle = sys.argv[1], sys.argv[2], sys.argv[3]
os.makedirs(os.path.dirname(verse), exist_ok=True)
with tempfile.TemporaryDirectory() as tmp:
    milieu = os.path.join(tmp, "sans-jetons.txt")
    for cmd in (["docs/preuves/D355/neutralisation/masquer-jetons.py", brut, milieu, libelle], ["docs/preuves/D360/masquage/masquer-utilisateur.py", milieu, verse, libelle]):
        r = subprocess.run([sys.executable, "-I", "-X", "utf8", *cmd], capture_output=True, text=True, encoding="utf-8", errors="replace")
        print(f"  {os.path.basename(cmd[0])} : code {r.returncode}")
        for l in (r.stdout + r.stderr).strip().splitlines():
            print(f"    {l}")
        if r.returncode != 0:
            raise SystemExit(f"✗ ARRÊT : {cmd[0]} a échoué")
texte = open(verse, encoding="utf-8").read()
jeton = re.compile(r"(?<![A-Za-z0-9_-])[A-Za-z0-9_-]{43}(?![A-Za-z0-9_-])")
reste_jetons = [m for m in jeton.findall(texte) if any(c.islower() for c in m) and any(c.isupper() for c in m) and any(c.isdigit() for c in m)]
nom = os.environ.get("USERNAME", "")
reste_nom = len(re.findall(r"(?<![A-Za-z0-9])" + re.escape(nom) + r"(?![A-Za-z0-9])", texte, re.I)) if len(nom) >= 3 else -1
print(f"  relecture de {verse} : {len(texte.splitlines())} lignes parcourues · suites de forme jeton {len(reste_jetons)} (attendu 0) · nom d'utilisateur {reste_nom} (attendu 0)")
if reste_jetons or reste_nom != 0:
    raise SystemExit("✗ ARRÊT : la pièce versée porte encore un jeton ou le nom d'utilisateur")
