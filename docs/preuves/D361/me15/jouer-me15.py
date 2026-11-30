#!/usr/bin/env python3
"""D361 — JOUE la mesure de ME-15 (consigne du rang 63, R-4) : copie `docs/preuves/D361/me15/me15-deconnexion.e2e.ts` sous `e2e/specs/` (nom en `zz-…` : jamais confondu avec un spec de la suite), lance Playwright
(projet `chromium`, la pile e2e démarrée par Playwright sur la base jetable `zwadj_e2e`), RETIRE la copie dans un `finally` (et vérifie qu'elle n'est plus là), puis écrit la sortie BRUTE (sans codes ANSI) avec la commande,
le code de sortie et l'empreinte sha256 du spec joué. La sortie brute porte des jetons d'une base jetable et des chemins absolus : elle reste HORS dépôt ; ce qui est versé est sa copie MASQUÉE.
Usage, depuis la RACINE : python3 jouer-me15.py <fichier de sortie brute>   — PIÈCE (D291), jamais promue en instrument. Patron : `docs/preuves/D360/rouges/jouer-rouges.py`, famille « sonde »."""
import hashlib
import os
import re
import shutil
import subprocess
import sys
import time

for flux in (sys.stdout, sys.stderr):
    flux.reconfigure(encoding="utf-8", errors="replace")

if not os.path.isfile("pnpm-workspace.yaml"):
    raise SystemExit("✗ à lancer depuis la racine du monorepo")
SOURCE = "docs/preuves/D361/me15/me15-deconnexion.e2e.ts"
COPIE = "e2e/specs/zz-d361-me15-deconnexion.e2e.ts"
sortie = sys.argv[1]
if os.path.exists(COPIE):
    raise SystemExit(f"✗ {COPIE} existe déjà : un jeu précédent ne l'a pas retirée")
PNPM = shutil.which("pnpm") or "pnpm"
ANSI = re.compile(r"\x1b\[[0-9;]*[A-Za-z]")
empreinte = hashlib.sha256(open(SOURCE, "rb").read()).hexdigest()
cmd = [PNPM, "--filter", "@zwadj/e2e", "exec", "playwright", "test", "--project=chromium", "--reporter=list", "specs/zz-d361-me15-deconnexion.e2e.ts"]
env = dict(os.environ, FORCE_COLOR="0", NO_COLOR="1")
shutil.copyfile(SOURCE, COPIE)
debut = time.time()
try:
    r = subprocess.run(cmd, capture_output=True, env=env, encoding="utf-8", errors="replace")
finally:
    os.remove(COPIE)
duree = time.time() - debut
print(f"copie retirée : {not os.path.exists(COPIE)} (attendu True)")
brut = ANSI.sub("", r.stdout + ("\n--- stderr ---\n" + r.stderr if r.stderr.strip() else ""))
entete = [
    "# D361 — mesure de ME-15 dans un navigateur (R-4)",
    f"# commande : {' '.join(cmd)}  (le spec copié depuis {SOURCE}, retiré après le jeu)",
    f"# code de sortie : {r.returncode} ; durée : {duree:.0f} s",
    f"# empreinte sha256 du spec joué : {empreinte}  {SOURCE}",
    "# ---- sortie brute, sans codes ANSI ----",
]
open(sortie, "w", encoding="utf-8", newline="").write("\n".join(entete) + "\n" + brut.replace("\r\n", "\n"))
for l in brut.split("\n"):
    if re.search(r"(✓|✘|ok|x)\s+\d+\s+\[chromium\]|\d+ (passed|failed|flaky|skipped)", l):
        print("   ", l.strip())
print(f"code {r.returncode} en {duree:.0f} s → {sortie}")
