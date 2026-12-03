#!/usr/bin/env python3
"""Joue les fichiers de test du lot D364 (les marques des créneaux dans la grille du Calendrier, rang 66) contre l'état d'AVANT l'arbre (aucun fichier de production du lot n'a changé) et verse, pour chaque famille : la commande, l'empreinte sha256 de CHAQUE
fichier de test joué et de ses aides (octets de l'arbre de travail au moment du jeu), le code de sortie, et la sortie BRUTE (sans codes ANSI). Usage, depuis la RACINE :
python3 jouer-rouges.py <dossier de sortie HORS dépôt> <étiquette> [famille ...] — familles : pro (les tests neufs ou augmentés), existants (les tests qui lisent la grille, dont l'assertion adaptée), e2e (Playwright, la spec r66 sur la pile e2e).
Aucune interprétation ici : la LECTURE se fait par `lire-rouges.py`, sur la sortie brute (D275, D304). La sortie brute reste HORS dépôt ; ce qui est versé est sa copie MASQUÉE (jetons puis nom d'utilisateur).
⛔ Note de D360 : vitest lancé depuis un chemin en `c:` MINUSCULE charge React deux fois — ce script REFUSE de jouer si le dossier courant ne commence pas par `C:` majuscule.
Adapté de `docs/preuves/D363/rouges/jouer-rouges.py` (pièce : jamais promue en instrument, D291) : les LISTES de fichiers et l'étiquette du lot changent."""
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
    "apps/pro/src/venues/calendar-marks.test.tsx",
    "apps/pro/src/venues/calendar-style.test.ts",
]
EXISTANTS = [
    "apps/pro/src/dashboard/walkin-journey.test.tsx",
    "apps/pro/src/dashboard/walkin-draft.test.tsx",
    "apps/pro/src/venues/calendar-day-blocks.test.tsx",
    "apps/pro/src/venues/calendar-source.test.tsx",
    "apps/pro/src/venues/calendar-link.test.tsx",
    "apps/pro/src/venues/blocks-section.test.tsx",
    "apps/pro/src/venues/block-day.spec.ts",
    "apps/pro/src/venues/a3-unexpected-responses.test.tsx",
    "apps/pro/src/staff/staff-capabilities-actions.test.tsx",
    "apps/pro/src/staff/staff-capabilities-screens.test.tsx",
    "apps/pro/src/staff/staff-capability-refusal.test.tsx",
]
AIDES_PRO = [
    "apps/pro/src/test-support/staff-capability-harness.tsx",
    "apps/pro/src/test-support/staff-doubles.ts",
    "apps/pro/src/test-support/client-doubles.ts",
    "apps/pro/src/test-support/native-presence.ts",
    "apps/pro/src/test-setup.ts",
]
E2E = ["e2e/specs/r66-marques-calendrier.e2e.ts"]
AIDES_E2E = ["e2e/fixtures/harness.ts", "e2e/playwright.config.ts"]
PLAN = {
    "pro": (PRO, ["--filter", "@zwadj/pro", "exec", "vitest", "run"], lambda f: f.replace("apps/pro/", ""), AIDES_PRO),
    "existants": (EXISTANTS, ["--filter", "@zwadj/pro", "exec", "vitest", "run"], lambda f: f.replace("apps/pro/", ""), AIDES_PRO),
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
        f"# D364 — {etiquette} — famille « {nom} »",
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
