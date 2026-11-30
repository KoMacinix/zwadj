#!/usr/bin/env python3
"""Joue les fichiers de test du lot D361 (L36-4c) contre l'état d'AVANT l'arbre (aucun fichier de production du lot n'existe encore) et verse, pour chaque famille : la commande, l'empreinte sha256 de CHAQUE fichier
de test joué et de ses aides (octets de l'arbre de travail au moment du jeu), le code de sortie, et la sortie BRUTE (sans codes ANSI). Usage, depuis la RACINE : python3 jouer-rouges.py <dossier de sortie> <étiquette> [famille ...]
— familles : pro (vitest, `@zwadj/pro`), e2e (Playwright, `e2e/specs/r63-activation-equipe.e2e.ts`, la pile e2e démarrée par Playwright sur la base jetable `zwadj_e2e`).
Aucune interprétation ici : la LECTURE (assertion, web-first expiré, erreur, collecte) se fait par `lire-rouges.py`, sur la sortie brute (D275, D304). La sortie brute porte des chemins absolus et, pour l'e2e, des jetons de
vérification d'une base jetable : elle reste HORS dépôt ; ce qui est versé est sa copie MASQUÉE (jetons : `docs/preuves/D355/neutralisation/masquer-jetons.py` ; nom d'utilisateur : `docs/preuves/D360/masquage/masquer-utilisateur.py`).
⛔ Note de D360 : vitest lancé depuis un chemin en `c:` MINUSCULE charge React deux fois (les rouges seraient sans objet) — ce script REFUSE de jouer si le dossier courant ne commence pas par `C:` majuscule.
Adapté de `docs/preuves/D360/rouges/jouer-rouges.py` (pièce : jamais promue en instrument, D291) : les LISTES de fichiers, la famille « e2e » et l'étiquette du lot changent."""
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
if os.name == "nt" and not os.getcwd().startswith("C:"):
    raise SystemExit(f"✗ REFUS : le dossier courant commence par « {os.getcwd()[:2]} », pas par « C: » majuscule (note de D360 : React chargé deux fois, rouges sans objet)")

sortie, etiquette = sys.argv[1], sys.argv[2]
familles = sys.argv[3:] or ["pro"]
os.makedirs(sortie, exist_ok=True)
PNPM = shutil.which("pnpm") or "pnpm"
ANSI = re.compile(r"\x1b\[[0-9;]*[A-Za-z]")

PRO = [
    "apps/pro/src/staff/staff-team-section.test.tsx",
    "apps/pro/src/staff/staff-layer-context.test.tsx",
    "apps/pro/src/staff/staff-source-guard.test.ts",
]
AIDES_PRO = [
    "apps/pro/src/test-support/staff-doubles.ts",
    "apps/pro/src/test-support/staff-harness.tsx",
    "apps/pro/src/test-support/native-presence.ts",
    "apps/pro/src/test-setup.ts",
]
E2E = ["e2e/specs/r63-activation-equipe.e2e.ts"]
AIDES_E2E = ["e2e/fixtures/harness.ts", "e2e/playwright.config.ts"]
PLAN = {
    "pro": (PRO, ["--filter", "@zwadj/pro", "exec", "vitest", "run"], lambda f: f.replace("apps/pro/", ""), AIDES_PRO),
    "e2e": (E2E, ["--filter", "@zwadj/e2e", "exec", "playwright", "test", "--project=chromium", "--reporter=line"], lambda f: f.replace("e2e/", ""), AIDES_E2E),
}
env = dict(os.environ, FORCE_COLOR="0", NO_COLOR="1")
for nom in familles:
    fichiers, base, rel, aides = PLAN[nom]
    manquants = [f for f in fichiers + aides if not os.path.isfile(f)]
    if manquants:
        print(f"✗ fichiers de test introuvables : {manquants}")
        sys.exit(2)
    empreintes = {f: hashlib.sha256(open(f, "rb").read()).hexdigest() for f in fichiers + aides}
    cmd = [PNPM, *base, *[rel(f) for f in fichiers]]
    debut = time.time()
    r = subprocess.run(cmd, capture_output=True, env=env, encoding="utf-8", errors="replace")
    duree = time.time() - debut
    brut = ANSI.sub("", r.stdout + ("\n--- stderr ---\n" + r.stderr if r.stderr.strip() else ""))
    chemin = os.path.join(sortie, f"{etiquette}-{nom}.txt")
    entete = [
        f"# D361 — {etiquette} — famille « {nom} »",
        f"# commande : {' '.join(cmd)}",
        f"# code de sortie : {r.returncode} ; durée : {duree:.0f} s",
        "# empreintes sha256 des fichiers de test joués et de leurs aides (octets de l'arbre de travail au moment du jeu)",
    ]
    entete += [f"#   {h}  {f}" for f, h in sorted(empreintes.items())]
    entete.append("# ---- sortie brute, sans codes ANSI ----")
    open(chemin, "w", encoding="utf-8", newline="").write("\n".join(entete) + "\n" + brut.replace("\r\n", "\n"))
    resume = [l for l in brut.split("\n") if re.match(r"\s*(Test Files|Tests|\d+ (passed|failed|skipped|flaky))\b", l)]
    print(f"{nom}: code {r.returncode} en {duree:.0f} s → {chemin}")
    for l in resume:
        print("   ", l.strip())
